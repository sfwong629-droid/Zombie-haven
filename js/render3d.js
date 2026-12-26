/* Zombie Haven: real-time 3D renderer (?3d=1). The game runs exactly as before: its simulation, UI, taps and camera
   are unchanged. This module draws the world (ground, roads, walls, buildings, trees, survivors, zombies) with three.js
   on a canvas UNDER the game canvas, with an orthographic camera that reproduces the game's own 2:1 projection
   pixel for pixel, so every 2D overlay (labels, health bars, selection, build grid, alerts) still lines up.
   Models: assets/characters/ai3d_male/realtime/*.glb (tools/art/b3d/export3d.py), the tent (export_prop3d.py);
   everything else is built here from simple shapes as stand-ins. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';   /* look study (17 Dec) */
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';   /* 3D.126 the character models are stored compressed */

const G = window.ZHG;
/* speed study (20 Dec): render savings that keep the picture identical. ?speed=0 turns them off (a before/after on the phone); ZH3D.speed is the live switch. */
const SPEED = { on: (() => { try { return new URLSearchParams(location.search).get('speed') !== '0'; } catch (e) { return true; } })() };
/* WORLD LOOK (study 17 Dec; owner made it the game's look 21 Dec): on unless ?look=1 or localStorage zhLook=1. It turns on the study's world look: smooth round shapes, softer edges,
   a softer light ramp, fuller trees, shaped cars and a live fire (shader flames, embers, smoke and real firelight). On for everyone since 3D.605. */
const NEWFIRE = (() => { try { return new URLSearchParams(location.search).get('fire') !== 'old' && localStorage.getItem('zhFire') !== 'old'; } catch (e) { return true; } })();   /* world look step 1 (owner, 17 Dec: "A: code only"): the live fire everywhere; ?fire=old shows the old one */
const LOOK2 = (() => { try { const q = new URLSearchParams(location.search).get('look'); return q ? q !== '1' : localStorage.getItem('zhLook') !== '1'; } catch (e) { return true; } })();   /* 3D.605 (owner 21 Dec: "Yes, new look for everyone"): the new world look is the game's look; ?look=1 (or localStorage zhLook=1) shows the old one */
const T = 2.4;                                                    // world units per tile; the survivor is 1.09 tall. V3D.3: 1.6 -> 2.4 (buildings 1.5x vs survivors, the ink-town mockup proportions)
const SQ2 = Math.SQRT2, ELEV = Math.asin(.5);
const DIR = new THREE.Vector3(Math.cos(ELEV) / SQ2, Math.sin(ELEV), Math.cos(ELEV) / SQ2);   // toward the camera: 30° up, from the +x +y corner

// ---------------------------------------------------------------- renderer + camera matched to the game projection
const worldEl = document.getElementById('world'), gameCv = document.getElementById('game');
let INK = (() => { const q = new URLSearchParams(location.search).get('ink'); if (q === '0' || q === '1') return q === '1'; try { return localStorage.getItem('zh3d_ink') !== '0'; } catch (e) { return true; } })();
const renderer = new THREE.WebGLRenderer({ antialias: !INK });   /* with the ink outlines the town is smoothed in its own buffer (inkRT) and the screen only gets the finished picture: smoothing the screen as well cost some 20 MB and changed nothing */
const canvas = renderer.domElement;
Object.assign(canvas.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '0' });
worldEl.insertBefore(canvas, gameCv);
Object.assign(gameCv.style, { position: 'relative', zIndex: '1' });
// phones drop the WebGL context when graphics memory runs short or the tab is backgrounded: the world goes black while
// the 2D UI keeps drawing. Save, then reload (the most reliable way back on iOS Safari).
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault(); console.warn('WebGL context lost');
  const b = document.getElementById('crash'); if (b) { b.style.display = 'block'; b.textContent = 'Graphics paused by the phone — restoring…'; }
  try { window.ZH && ZH.saveGame && ZH.saveGame(); } catch (err) { /* saving is best effort */ }
  const back = () => location.reload();
  canvas.addEventListener('webglcontextrestored', back, { once: true }); setTimeout(back, 2500);
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const DPR_MAX = Math.min(1.5, devicePixelRatio || 1); let dpr = DPR_MAX; renderer.setPixelRatio(dpr);
const scene = new THREE.Scene();
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
let size = [0, 0];
function placeCamera() {
  const VW = G.VW(), VH = G.VH(), c = G.cam;
  if (size[0] !== VW || size[1] !== VH) { size = [VW, VH]; renderer.setSize(VW, VH, false); }
  const ppu = (G.BASE_TW / 2 * (G.S.sh && G.S.sh.view ? G.S.sh.cz * Math.min(1.3, Math.max(.75, VW / 700)) : c.z)) / (T / SQ2);                     // screen px per world unit
  const H = G.S.sh && G.S.sh.view ? G.S.sh : null;   /* 3D.108 watching the stronghold: the camera follows the squad in the arena */
  const ctr = H ? { x: H.cx, y: H.cy } : G.unproject(VW / 2, VH / 2);                          // tile under the screen centre (ground level)
  const tgt = new THREE.Vector3(ctr.x * T, 0, ctr.y * T);
  cam.left = -VW / 2 / ppu; cam.right = VW / 2 / ppu; cam.top = VH / 2 / ppu; cam.bottom = -VH / 2 / ppu;
  cam.position.copy(tgt).addScaledVector(DIR, 120); cam.up.set(0, 1, 0); cam.lookAt(tgt);
  { const TD = window.ZH3D && window.ZH3D.topDown;   // 3D.436 a picture-taking view straight down (the QA pictures of the whole map): ZH3D.topDown = { x, y, ppu } in tiles and pixels per tile
    if (TD) { const u = TD.ppu / T; cam.left = -VW / 2 / u; cam.right = VW / 2 / u; cam.top = VH / 2 / u; cam.bottom = -VH / 2 / u; cam.position.set(TD.x * T, 120, TD.y * T); cam.up.set(0, 0, -1); cam.lookAt(TD.x * T, 0, TD.y * T); } }
  cam.updateProjectionMatrix();
}

const GLOW = { value: 0 };   // 0 by day, 1 at night: the outline pass lights people by it
// ---------------------------------------------------------------- light
const hemi = new THREE.HemisphereLight(0xfff4dc, 0x5a5236, 1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 1.9); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const MC = new THREE.Vector3(G.COLS * T / 2, 0, G.ROWS * T / 2);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 160 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
sun.position.copy(MC).add(new THREE.Vector3(-30, 52, 18)); sun.target.position.copy(MC); scene.add(sun, sun.target);
const KEYS = [   // hour: sky, hemi colour, hemi intensity, sun colour, sun intensity, window glow 0..1
  /* 3D.564 owner, 17 Dec: "the day light and night change is too sudden. they should be gradual like real day and night time change".
     Dusk now runs from the afternoon softening (16:00) through golden hour, sunset, the afterglow and the blue hour to full night at 22:30;
     dawn from the first grey at 04:00 through the blue hour, sunrise and the golden morning to full day at 10:00. light() also smooths the
     corners between these steps, so the light never speeds up or slows down with a jolt. (Was 3D.100: 17:00 to 21:36 and 04:00 to 08:48.) */
  /* 3D.612 owner, 21 Dec: "Gradual night change is also not shown in the game". 3D.564 kept the old colours, so it looked the same: a strong orange sunset that
     flipped to blue within an hour. Now the light only dims and cools, one small step at a time: day, a soft warm late afternoon, a muted gold at sunset, dusky mauve,
     the blue hour, night (17:00 to 23:00); dawn is the same steps the other way (04:00 to 10:00). The light never gets brighter on the way into the night. */
  [0, 0x33405c, 0x8494c4, 1.18, 0xaabfe6, .72, 1], [3.8, 0x33405c, 0x8494c4, 1.18, 0xaabfe6, .72, 1],
  [4.6, 0x3a4460, 0x8a96c2, 1.17, 0xaebce0, .74, .98], [5.3, 0x4c5068, 0x9aa0c4, 1.16, 0xb4b8d8, .78, .9], [6, 0x6a6478, 0xb4adc4, 1.15, 0xc4b4c4, .86, .76], [6.7, 0x8a7c84, 0xd2bcc0, 1.14, 0xd8b0b0, .98, .58], [7.4, 0xa8928a, 0xeccab8, 1.14, 0xecb498, 1.18, .38], [8.2, 0xb8a898, 0xfadcc0, 1.15, 0xf8c8a0, 1.4, .2], [9, 0xb0b0aa, 0xffe8cc, 1.18, 0xffdab0, 1.6, .08],   // pre-dawn, blue hour, mauve, first sun, gold, warm morning
  [10, 0x9fb2bc, 0xfff0d8, 1.18, 0xffe8c4, 1.75, 0], [11, 0x9db8c6, 0xfff4dc, 1.24, 0xfff0d6, 1.92, 0], [13, 0x9cbac9, 0xfff6e2, 1.3, 0xfff4e0, 2.05, 0], [15, 0x9fb7c2, 0xfff2da, 1.24, 0xfff0d0, 1.85, 0],   /* 3D.58: the light climbs to noon and eases off through the afternoon */
  [16.5, 0xa8b4b8, 0xffefd6, 1.21, 0xffe6c4, 1.75, .02], [17.5, 0xb0b0aa, 0xffe8cc, 1.18, 0xffdab0, 1.6, .08], [18.5, 0xb8a898, 0xfadcc0, 1.15, 0xf8c8a0, 1.4, .2], [19.3, 0xa8928a, 0xeccab8, 1.14, 0xecb498, 1.18, .38], [20, 0x8a7c84, 0xd2bcc0, 1.14, 0xd8b0b0, .98, .58], [20.7, 0x6a6478, 0xb4adc4, 1.15, 0xc4b4c4, .86, .76], [21.4, 0x4c5068, 0x9aa0c4, 1.16, 0xb4b8d8, .78, .9], [22.2, 0x3a4460, 0x8a96c2, 1.17, 0xaebce0, .74, .98],   // late afternoon, gold, sunset, mauve, blue hour
  [23, 0x33405c, 0x8494c4, 1.18, 0xaabfe6, .72, 1], [24, 0x33405c, 0x8494c4, 1.18, 0xaabfe6, .72, 1]];   // V3D.15: nights brighter again (.95 / .55 -> 1.18 / .72)   // V3D.12: nights brighter (were .7 / .35)
const CUTKEYS = [   // 3D.499 the opening, 04:40 to sunrise: deep blue night (the four's torches are the main light), grey-blue by 05:45, the warm sunrise only at the very end (6.0 = the game's own 06:00)
  [4.5, 0x070c1c, 0x34447a, .46, 0x5068a8, .2, 1], [4.67, 0x070c1c, 0x34447a, .46, 0x5068a8, .2, 1], [5.2, 0x0e1730, 0x40507e, .56, 0x6072a8, .3, 1], [5.55, 0x222e4a, 0x66769c, .62, 0x8094bc, .38, 1],
  [5.8, 0x445068, 0x8a9abc, .8, 0x9aa8c8, .55, .9], [5.93, 0x8a7a84, 0xc8b0b4, 1.02, 0xe0b0a0, .92, .75], [6, 0x8b7070, 0xcca8a2, 1.06, 0xdeb09c, .99, .75], [6.6, 0xb98a72, 0xf0bc9a, 1.02, 0xf4a070, 1.12, .6]];
const GLOOMKEYS = [   // 3D.578 a sealed place with no power (owner, 19 Dec: "dangerous... a little bit gloomy"): darker than any night in the town; the squad's flashlights and a few failing lamps are the light
  [0, 0x050608, 0x46506a, .62, 0x5a6684, .2, 1], [24, 0x050608, 0x46506a, .62, 0x5a6684, .2, 1]];
const cA = new THREE.Color(), cB = new THREE.Color();
let glowNow = -1, sunH = -1, wasGloom = false;
const keyAt = (h, K, out) => {   // the plain straight-line value between two steps: [sky r g b, hemi r g b, hemi I, sun r g b, sun I, glow]
  let i = 0; while (i < K.length - 2 && h >= K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], u = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0] || 1)));
  cA.set(a[1]).lerp(cB.set(b[1]), u); out[0] = cA.r; out[1] = cA.g; out[2] = cA.b; cA.set(a[2]).lerp(cB.set(b[2]), u); out[3] = cA.r; out[4] = cA.g; out[5] = cA.b;
  out[6] = a[3] + (b[3] - a[3]) * u; cA.set(a[4]).lerp(cB.set(b[4]), u); out[7] = cA.r; out[8] = cA.g; out[9] = cA.b; out[10] = a[5] + (b[5] - a[5]) * u; out[11] = a[6] + (b[6] - a[6]) * u; return out;
};
const LV = new Array(12).fill(0), LT = new Array(12).fill(0), SMOOTH = [-.6, -.3, 0, .3, .6], SMOOTH_W = [1, 2, 3, 2, 1];
function light(h, K = KEYS) {
  /* 3D.564: on the town's own clock, the light is the average of the steps over the 1.2 hours around now (weights 1 2 3 2 1), so the
     corners between steps are rounded off and dusk and dawn change at an even, gentle pace. The opening keeps its own straight steps. */
  if (K === KEYS) { LV.fill(0); for (let j = 0; j < 5; j++) { keyAt(((h + SMOOTH[j]) % 24 + 24) % 24, K, LT); for (let k = 0; k < 12; k++) LV[k] += LT[k] * SMOOTH_W[j] / 9; } }
  else keyAt(h, K, LV);
  const mix = (k) => new THREE.Color(LV[k], LV[k + 1], LV[k + 2]);
  const a = [0, 1, 2, 6, 3, 10, 11], num = (k) => LV[a[k]], mixK = (k) => mix(k === 1 ? 0 : k === 2 ? 3 : 7);
  scene.background = mixK(1); hemi.color.copy(mixK(2)); hemi.intensity = num(3); sun.color.copy(mixK(4)); sun.intensity = num(5);
  { const ss = (a, b) => { const x = Math.max(0, Math.min(1, (h - a) / (b - a))); return x * x * (3 - 2 * x); }, dw = ss(4.4, 9) * (1 - ss(17.5, 22.2));   /* 3D.100: the sun slides into the night light (was a jump at 5:30 and 20:30); 3D.564 over a longer dusk and dawn (was 4.5 to 7, 19.5 to 21.6) */
    const f = Math.max(0, Math.min(1, (h - 6) / 14)), el = .75 + (Math.max(.12, Math.sin(Math.PI * f)) - .75) * dw, az = (f - .5) * 1.7 * dw, bx = -30, bz = 18, L = Math.hypot(bx, bz) * (1.25 - .45 * el);   /* 3D.58 the sun crosses the sky: long shadows morning and evening */
    const k = Math.round(h * 10) / 10; if (k !== sunH) { sunH = k; sun.position.set(MC.x + (bx * Math.cos(az) - bz * Math.sin(az)) / Math.hypot(bx, bz) * L, 22 + 34 * el, MC.z + (bx * Math.sin(az) + bz * Math.cos(az)) / Math.hypot(bx, bz) * L); renderer.shadowMap.needsUpdate = true; } }
  const g = Math.round(num(6) * 50) / 50;
  if (g !== glowNow) { glowNow = g; winMat.color.set(0x4a3a28).lerp(new THREE.Color(0xffc864), g); poolMat.opacity = .62 * g; beamMat.opacity = .45 * g; haloMat.opacity = .5 * g; GLOW.value = g; for (const m of charMats) m.emissive.setScalar(m.userData.nightGlow * g); }
}

// ---------------------------------------------------------------- materials, ink outline
const grad = LOOK2 ? new THREE.DataTexture(new Uint8Array([78, 78, 78, 255, 128, 128, 128, 255, 178, 178, 178, 255, 222, 222, 222, 255, 255, 255, 255, 255]), 5, 1) : new THREE.DataTexture(new Uint8Array([95, 95, 95, 255, 180, 180, 180, 255, 255, 255, 255, 255]), 3, 1);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const MATS = {};

/* LOOK STUDY (17 Dec): surface detail on every painted shape, so flat colours stop reading as plastic. Worked out in world space per pixel
   (no textures to load): a soft mottle and grain on everything; wood-brown faces get plank lines and grain; sloped faces get rows of
   shingles; dark grey ground (asphalt, concrete) gets aggregate speck, tar patches and wear; walls darken toward the ground (grounding). */
/* WEATHER (owner 24 Dec on the mockup: "weathered roof is good. Muddy ground no. more natural trees and patchy snow yes. try to make it faster"):
   roofs get smudges running down the slope, rust on metal and moss on wood; trees get sunlit crowns and cool shade; snow lies on roofs with holes.
   ?wx=0 (or localStorage zhWx=0) shows the old look. Cheap: two noise reads on roofs only, one on trees, two on snow only while it snows. */
const WX = (() => { try { const v = new URLSearchParams(location.search).get('wx') ?? localStorage.getItem('zhWx'); return v === '0' ? 0 : 1; } catch (e) { return 1; } })();
const WXT = WX && LOOK2;   /* trees: only with the new look (?look=1 stays the old look) */
const DETAIL_GLSL = `
  float dh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float dn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(dh(i), dh(i + vec3(1,0,0)), f.x), mix(dh(i + vec3(0,1,0)), dh(i + vec3(1,1,0)), f.x), f.y), mix(mix(dh(i + vec3(0,0,1)), dh(i + vec3(1,0,1)), f.x), mix(dh(i + vec3(0,1,1)), dh(i + vec3(1,1,1)), f.x), f.y), f.z); }
  vec3 surfDetail(vec3 c, vec3 P, vec3 N, float soft) {
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = mx > 0. ? (mx - mn) / mx : 0.;
    float big = dn(P * .9), mid = dn(P * 3.3 + 7.);
    c *= .92 + .12 * big + .06 * (mid - .5);   /* owner 18 Dec: "a lot of noise" (was .86 + .22 big + .14 mid + .08 fine speckle) */
    float hard = 1. - soft; float wood = hard * step(c.b * 1.25, c.r) * step(c.b, c.g) * smoothstep(.25, .45, sat) * step(mx, .55);   /* browns */
    float up = abs(N.y), vert = 1. - smoothstep(.25, .5, up), slope = smoothstep(.25, .4, up) * (1. - smoothstep(.93, .99, up));
    /* planks: lines across vertical faces (horizontal boards), grain along them */
    float pl = fract(P.y * 5.2 + floor(dn(P * 1.7) * 2.) * .5); float seam = 1. - smoothstep(.0, .07, min(pl, 1. - pl));
    float grain = dn(vec3(P.x * 1.5 + P.z * 1.5, P.y * 12., 0.));
    c = mix(c, c * .72, wood * vert * seam); c *= 1. - wood * .08 * (grain - .5);
    /* shingles / sheets on sloped roofs */
    float row = fract((P.y * 1.4 + (P.x + P.z) * .0) * 4.5), col = fract((P.x - P.z) * 2.6 + floor(P.y * 1.4 * 4.5) * .5);
    float sh = (1. - smoothstep(.0, .09, row)) + (1. - smoothstep(.0, .05, min(col, 1. - col))) * .6;
    float roofy = step(mx, .5) * hard; c = mix(c, c * .74, clamp(sh, 0., 1.) * slope * roofy);   /* not on pale canvas */ c *= 1. - slope * roofy * .1 * (dn(vec3(floor((P.x - P.z) * 2.6), floor(P.y * 6.3), 0.)) - .5);
    /* asphalt and concrete lying flat: aggregate, tar patches, wear */
    float grey = (1. - smoothstep(.08, .2, sat)) * smoothstep(.97, 1., up) * step(mx, .5);
    if (grey > .01) { vec2 q = P.xz;
      float spk = step(.7, dn(P * 26.)), spk2 = step(.8, dn(P * 51. + 3.)); c = mix(c, c * 1.2, grey * spk * .4); c = mix(c, c * .8, grey * spk2 * .3);   /* aggregate: pale and dark chips */
      c *= 1. - grey * .25 * (dn(P * 1.3 + 5.) - .5);                                                                   /* sun-bleached and damp areas */
      { vec2 ci = floor(q / vec2(1.7, 1.1)), cf = fract(q / vec2(1.7, 1.1)); float on = step(.8, dh(vec3(ci, 3.))), bx = step(.12, cf.x) * step(cf.x, .88) * step(.15, cf.y) * step(cf.y, .85);
        c = mix(c, c * .62, grey * on * bx); c = mix(c, c * .45, grey * on * bx * (1. - step(.16, cf.x) * step(cf.x, .84) * step(.19, cf.y) * step(cf.y, .81))); }   /* tar patch repairs with a darker seam */
      { vec2 g2 = q * .8, i2 = floor(g2), f2 = fract(g2); float d1 = 9., d2 = 9.; for (int yy = -1; yy <= 1; yy++) for (int xx = -1; xx <= 1; xx++) { vec2 o = vec2(xx, yy), cc = o + vec2(dh(vec3(i2 + o, 1.)), dh(vec3(i2 + o, 2.))) * .8 + .1; float dd = length(cc - f2); if (dd < d1) { d2 = d1; d1 = dd; } else if (dd < d2) d2 = dd; }
        float crack = (1. - smoothstep(.0, .03, d2 - d1)) * smoothstep(.45, .6, dn(P * .7 + 9.)); c = mix(c, c * .6, grey * crack); }   /* cracks */
      c = mix(c, c * .75, grey * smoothstep(.72, .78, dn(P * 1.9 + 21.)) * .5);                                           /* oil stains */
    }
    /* grounding: the foot of every wall is a little darker */
    /* weathering on plain walls: rain streaks down from the top, damp and dirt at the foot */
    float streak = dn(vec3((P.x + P.z) * 6., P.y * .6, 0.)) * dn(vec3((P.x + P.z) * 2.3, P.y * 1.5, 5.));
    c *= 1. - hard * vert * (1. - wood) * .1 * smoothstep(.25, .6, streak);
    c *= mix(1., .78 + .22 * smoothstep(.0, 1.1, P.y), vert);
    #ifdef WX
    { float rf = slope * hard;
      if (rf > .01) { vec2 dw = normalize(N.xz + 1e-4), tg = vec2(-dw.y, dw.x); float acr = dot(P.xz, tg), dwn = dot(P.xz, dw) - P.y * .6;   /* across and down the roof */
        float bl = smoothstep(.38, .72, dn(P * .45 + 11.)), st = smoothstep(.45, .8, dn(vec3(acr * 3.2, dwn * .45, 3.)));
        c = mix(c, c * vec3(.55, .53, .5), rf * clamp(bl * .5 + st * (.3 + .4 * big), 0., .85));      /* soot and rain smudges running down the roof */
        float gy = 1. - smoothstep(.1, .25, sat);                                                       /* grey metal or slate */
        c = mix(c, vec3(.42, .23, .12), rf * gy * smoothstep(.6, .85, big) * st * .7);                  /* rust running down metal roofs */
        c = mix(c, c * vec3(.78, .95, .62), rf * (1. - gy) * smoothstep(.62, .85, 1. - big) * .55);     /* moss on wood roofs */
        c = mix(c, c * 1.14 + .03, rf * (1. - bl) * smoothstep(.55, .8, big) * .45); }                  /* sun-faded sheets */
    }
    #endif
    return c; }`;
function matDetail(m, soft = false) {
  if (!LOOK2 || m.userData.det) return m; m.userData.det = 1; const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r);
    if (!/vDP;/.test(sh.vertexShader)) sh.vertexShader = 'varying vec3 vDP; varying vec3 vDN;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  { vec4 wp = vec4(transformed, 1.);\nvec3 on = objectNormal;\n  #ifdef USE_INSTANCING\n  wp = instanceMatrix * wp; on = mat3(instanceMatrix) * on;\n  #endif\n  vDP = (modelMatrix * wp).xyz; vDN = normalize(mat3(modelMatrix) * on); }');
    sh.fragmentShader = (WX ? '#define WX 1\n' : '') + 'varying vec3 vDP; varying vec3 vDN;\n' + DETAIL_GLSL + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = surfDetail(diffuseColor.rgb, vDP, normalize(vDN), ' + (soft ? '1.' : '0.') + ');'); };
  m.customProgramCacheKey = () => (soft ? 'det1s' : 'det1') + (WX ? 'w' : ''); return m; }
const toon = (c) => MATS[c] ||= matDetail(new THREE.MeshToonMaterial({ color: new THREE.Color(c), gradientMap: grad }));
let VCMAT = null; const toonVC = () => VCMAT ||= matDetail(new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: grad }));   // one material for every merged building
const winMat = new THREE.MeshBasicMaterial({ color: 0x4a3a28 });
const hullMats = new Map();
function hullMat(th) {
  if (hullMats.has(th)) return hullMats.get(th);
  const m = new THREE.MeshBasicMaterial({ color: 0x1e140f, side: THREE.BackSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${th.toFixed(4)};`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position.z += 0.0004 * gl_Position.w;');
  };
  hullMats.set(th, m); return m;
}
function addHull(mesh, th) {
  let h;
  if (mesh.isSkinnedMesh) { h = new THREE.SkinnedMesh(mesh.geometry, hullMat(th)); h.bind(mesh.skeleton, mesh.bindMatrix); h.position.copy(mesh.position); h.quaternion.copy(mesh.quaternion); h.scale.copy(mesh.scale); mesh.parent.add(h); }
  else if (mesh.isInstancedMesh) { h = new THREE.InstancedMesh(mesh.geometry, hullMat(th), mesh.count); h.instanceMatrix = mesh.instanceMatrix; mesh.add(h); }
  else { h = new THREE.Mesh(mesh.geometry, hullMat(th)); mesh.add(h); }
  h.userData.hull = true; h.castShadow = false; h.frustumCulled = !!mesh.isSkinnedMesh; return h;
}

// ---------------------------------------------------------------- shape builder: geometry collected per colour, merged at the end
const M4 = (x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const box = (w, h, d) => { if (!LOOK2) return new THREE.BoxGeometry(w, h, d); const m = Math.min(w, h, d); return m < .06 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(.045, m * .18)); };
const cyl = (r0, r1, h, s = 8) => new THREE.CylinderGeometry(r0, r1, h, LOOK2 ? Math.max(s, Math.max(r0, r1) > .14 ? 28 : Math.max(r0, r1) > .05 ? 16 : 10) : s);
function dode(r, d) { return LOOK2 ? lump(r, r * 97, .18) : new THREE.DodecahedronGeometry(r, d); }
/* look study: a smooth lumpy stone or bush in place of the 12- and 20-sided ones */
function lump(r, seed = 1, k = .16) { const g = new THREE.IcosahedronGeometry(r, LOOK2 ? (r < .12 ? 1 : r < .45 ? 2 : 3) : 0);   /* owner 18 Dec (lag): small lumps need fewer faces (1280 -> 80 or 320 triangles) */ if (!LOOK2) return g; const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = Math.sin(v.x * 7.1 / r + seed) * Math.sin(v.y * 6.3 / r + seed * 2.1) * Math.sin(v.z * 5.7 / r + seed * 1.3); v.multiplyScalar(1 + n * k); p.setXYZ(i, v.x, v.y, v.z); }
  const m = mergeVertices(g.deleteAttribute('normal').deleteAttribute('uv')); m.computeVertexNormals(); return m; }
const glassMat = new THREE.MeshLambertMaterial({ color: 0xf4f6f2, transparent: true, opacity: .68, depthWrite: false, side: THREE.DoubleSide });
let bRuin = 0, bStage = -1, bKeep = false, bPlain = false, bRoof = '';   /* what is being drawn: 1 wrecked, 2 burnt; the building stage 0..3; bKeep: pieces the ruin and stage passes leave alone */
class Parts {
  constructor() { this.p = {}; this.glow = []; this.gls = []; }
  glass(geo, m) { const g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.applyMatrix4(m); this.gls.push(g); }   /* owner 19 Dec (greenhouse "white semi-transparent"): see-through film or glass, one mesh */
  addGlass(group) { if (this.gls.length) { const m = new THREE.Mesh(mergeGeometries(this.gls), glassMat); m.renderOrder = 3; group.add(m); } }
  put(geo, col, m) { const g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (bKeep) g.keep = 1; else if ((bRuin || bStage >= 0) && /Box/.test(geo.type)) { g.computeBoundingBox(); g.bx = [g.boundingBox.clone(), m.clone()]; } g.applyMatrix4(m); (this.p[col] ||= []).push(g); return this; }
  win(geo, m) { const g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.applyMatrix4(m); this.glow.push(g); }
  build(group, th = .03, shadows = true, cell = 0) {
    /* owner 18 Dec ("super laggy" with many buildings): every colour of a building used to be its own mesh (about 10 draw calls a
       building, twice with the ink pass). Now the colours ride along as vertex colours and the whole building is one mesh.
       cell > 0 (farm, road, walls: things that stretch over the map): one mesh per cell of that size, so what is off screen is skipped. */
    const cols = Object.keys(this.p);
    if (cols.length > 1 || cell) { const buckets = new Map();
      for (const c of cols) { const col = new THREE.Color(c); for (const g of this.p[c]) { if (!g.attributes.normal) g.computeVertexNormals(); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) { a[i] = col.r; a[i + 1] = col.g; a[i + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3));
        let key = 0; if (cell) { const P = g.attributes.position.array; key = Math.floor(P[0] / cell) + ',' + Math.floor(P[2] / cell); }
        if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(g); } }
      const made = []; let ok = true;
      for (const list of buckets.values()) { const g = mergeGeometries(list); if (!g) { ok = false; break; } if (!LOOK2) g.computeVertexNormals(); made.push(g); }
      if (ok) { for (const g of made) { const m = new THREE.Mesh(g, toonVC()); m.castShadow = shadows; m.receiveShadow = true; group.add(m); if (th > 0) addHull(m, th); }
        if (this.glow.length) group.add(new THREE.Mesh(mergeGeometries(this.glow), winMat)); this.addGlass(group); return group; }
      for (const g of made) g.dispose(); for (const c of cols) for (const g of this.p[c]) g.deleteAttribute('color'); }
    for (const [c, list] of Object.entries(this.p)) {
      const g = mergeGeometries(list); if (!LOOK2) g.computeVertexNormals();   /* look study: keep each shape's own smooth normals (merged copies were flat-shaded) */
      const m = new THREE.Mesh(g, toon(c)); m.castShadow = shadows; m.receiveShadow = true; group.add(m); if (th > 0) addHull(m, th);
    }
    if (this.glow.length) { const g = mergeGeometries(this.glow); group.add(new THREE.Mesh(g, winMat)); }
    this.addGlass(group); return group;
  }
}

// ---------------------------------------------------------------- ground (one colour per tile), forest and wreckage
const PAD = 14;
let groundMesh = null, groundKey = '';
// V3D.21 rolling ground: gentle rises and dips (also under the roads), flat wherever something is built (buildings, walls)
// so their bases stay on the ground. Heights live on a half-tile grid; groundH() samples it for everything placed on the ground.
const GH = { a: null, x0: 0, y0: 0, nx: 0, ny: 0, amp: .45 };
function groundH(wx, wz) {
  if (!GH.a) return 0; const u = (wx / T - GH.x0) * 2, v = (wz / T - GH.y0) * 2, i = Math.floor(u), j = Math.floor(v);
  if (i < 0 || j < 0 || i >= GH.nx || j >= GH.ny) return 0; const fu = u - i, fv = v - j, N = GH.nx + 1, A = GH.a;
  return (A[j * N + i] * (1 - fu) + A[j * N + i + 1] * fu) * (1 - fv) + (A[(j + 1) * N + i] * (1 - fu) + A[(j + 1) * N + i + 1] * fu) * fv;
}
function buildHeights(X0, Y0, NX, NY) {
  const W = G.world, blk = (x, y) => G.Wd.buildingAt(W, x, y) || G.Wd.wallAt(W, x, y) || (G.Wd.hwyAt && G.Wd.hwyAt(x, y)) || (G.Wd.farmIsOn() && ((x >= 19 && x <= 25 && y >= 8 && y <= 9) || (x >= 24 && x <= 25 && y >= 8) || (G.Wd.farmAt(x, y) && G.Wd.farmAt(x, y) !== 'field')));   // 3D.101: the highway lies on flat ground
  const D = new Float32Array(NX * NY).fill(9);   // distance (tiles) to the nearest built tile, up to 3
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (blk(x + X0, y + Y0)) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= NX || yy >= NY) continue; const d = Math.hypot(dx, dy); if (d < D[yy * NX + xx]) D[yy * NX + xx] = d; }
  const sm = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  const gx = NX * 2, gy = NY * 2, A = new Float32Array((gx + 1) * (gy + 1));
  for (let j = 0; j <= gy; j++) for (let i = 0; i <= gx; i++) {
    const u = X0 + i / 2, v = Y0 + j / 2;   // tile coordinates of this grid point
    // distance to built ground, from the four tiles around this point (tile centres are at +.5)
    let d = 9; for (const tx of [Math.floor(u - .01), Math.floor(u + .01)]) for (const ty of [Math.floor(v - .01), Math.floor(v + .01)]) { const xx = tx - X0, yy = ty - Y0; if (xx >= 0 && yy >= 0 && xx < NX && yy < NY) d = Math.min(d, D[yy * NX + xx]); }
    const flat = sm(.9, 2.2, d), n = .5 * Math.sin(u * 1.35 + 1.3) * Math.cos(v * 1.1 + .4) + .32 * Math.sin(u * 2.3 - v * 1.9 + 2.1) + .18 * Math.cos(u * 3.7 + v * 3.1 + .7);
    A[j * (gx + 1) + i] = GH.amp * flat * n;
  }
  Object.assign(GH, { a: A, x0: X0, y0: Y0, nx: gx, ny: gy });
}
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const regrow = (x, y) => {   // town tiles where grass creeps back: near the town edge and in a few clumps
  const B = G.Wd.BUILD, d = Math.min(x - B.x0, B.x1 - x, y - B.y0, B.y1 - y), c = hash(Math.floor(x / 3) * 7 + 1, Math.floor(y / 3) * 5 + 3);
  return (d === 0 && hash(x * 5, y * 3) < .6) || (d === 1 && hash(x * 3, y * 7) < .3) || (c < .22 && hash(x, y * 11) < .55);
};
/* the town's road (owner, 25 Dec: "Yes, build all three roads"): packed dirt, then gravel, then concrete, for the whole town at once (S.roadLv, 1 to 3).
   The surface is painted once per kind onto a small picture that repeats without a seam (roadPaint); where the road runs is a picture of the distance
   to its edge (roadMask), so the edge stays sharp at any zoom and laying a tile repaints nothing. groundMat puts the two together. */
const ROAD_W = .42, ROAD_REP = 6, ROAD_PX = 128, ROAD_SD = 16;   // half the road's width in tiles; tiles before the surface repeats; its pixels a tile; distance samples a tile
const roadLv = () => Math.max(1, Math.min(3, G.S.roadLv | 0 || 1));
const RU = { uRoad: { value: null }, uRO: { value: new THREE.Vector2() }, uRN: { value: new THREE.Vector2(1, 1) }, uT: { value: T }, uRS: { value: 0 }, uRTex: { value: null } };
function roadPaint(lv) {   // colour: the surface; alpha: loose stones, each with its own rank, so fewer and fewer lie further from the road
  const N = ROAD_REP * ROAD_PX, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(ROAD_PX, ROAD_PX); return g; }, g = mk(), a = mk();
  let sd = lv * 977 + 13; const rnd = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; }, rr = (u, v) => u + (v - u) * rnd(), pick = (l) => l[(rnd() * l.length) | 0], R = ROAD_REP;
  const each = (den, fn) => { for (let k = Math.round(den * R * R); k > 0; k--) fn(rnd() * R, rnd() * R); };
  const wrap = (c, x, y, r, col, P) => { c.fillStyle = col; for (const ox of x < r ? [0, R] : x > R - r ? [0, -R] : [0]) for (const oy of y < r ? [0, R] : y > R - r ? [0, -R] : [0]) { c.beginPath(); for (let i = 0; i < P.length; i += 2) c.lineTo(P[i] + ox, P[i + 1] + oy); c.fill(); } };
  const ring = (x, y, rx, ry, an, k, j) => { const P = [], ca = Math.cos(an), sa = Math.sin(an); for (let i = 0; i < k; i++) { const t = i / k * 6.283, q = 1 + rr(-j, j), u = Math.cos(t) * rx * q, v = Math.sin(t) * ry * q; P.push(x + u * ca - v * sa, y + u * sa + v * ca); } return P; };
  const blot = (x, y, rx, ry, col) => wrap(g, x, y, rx * 1.3, col, ring(x, y, rx, ry, rnd() * 3.14, 16, .1));
  const speck = (x, y, r, col) => wrap(g, x, y, r * 1.3, col, ring(x, y, r, r * .8, rnd() * 3, 5, .2));
  const stone = (x, y, r, col, loose) => { const an = rnd() * 3.14, B = ring(x, y, r, r * .82, an, 6, .2); wrap(g, x, y, r * 2, 'rgba(66,50,32,.42)', ring(x + r * .3, y + r * .32, r, r * .85, an, 7, .12)); wrap(g, x, y, r * 2, col, B); wrap(g, x, y, r * 2, 'rgba(255,246,222,.2)', ring(x - r * .18, y - r * .2, r * .55, r * .4, an, 5, .2));
    if (loose) { const v = 110 + Math.round(rnd() * 145); wrap(a, x, y, r * 2, `rgb(${v},${v},${v})`, B); } };
  const fog = (x, y, r, col, al) => { for (const ox of x < r ? [0, R] : x > R - r ? [0, -R] : [0]) for (const oy of y < r ? [0, R] : y > R - r ? [0, -R] : [0]) { const z = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); z.addColorStop(0, `rgba(${col},${al})`); z.addColorStop(.55, `rgba(${col},${al * .6})`); z.addColorStop(1, `rgba(${col},0)`); g.fillStyle = z; g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } };
  const PEB = ['#8f8878', '#b5ad9a', '#7f7868', '#a59c88', '#c4bca8', '#98876c'], EAR = ['#a08a66', '#c3ad86', '#94805e', '#b8a27c', '#8f7f66'];
  a.fillStyle = '#000'; a.fillRect(0, 0, R, R); g.fillStyle = ['#b49b72', '#a39a86', '#ada59e'][lv - 1]; g.fillRect(0, 0, R, R);
  if (lv === 1) {   // packed dirt: soft light and dark patches, grit, a few stones
    each(6.5, (x, y) => blot(x, y, rr(.14, .34), rr(.08, .16), pick(['rgba(196,176,138,.34)', 'rgba(166,140,98,.32)', 'rgba(192,170,130,.3)'])));
    each(140, (x, y) => speck(x, y, rr(.006, .013), pick(['rgba(122,98,64,.6)', 'rgba(210,190,152,.7)', 'rgba(142,118,82,.6)'])));
    each(14, (x, y) => stone(x, y, rnd() < .12 ? rr(.022, .034) : rr(.009, .02), pick(rnd() < .5 ? PEB : EAR))); each(28, (x, y) => stone(x, y, rr(.009, .025), pick(rnd() < .5 ? PEB : EAR), 1));
  } else if (lv === 2) {   // gravel: small stones all over, the earth showing where they have thinned
    each(5.5, (x, y) => blot(x, y, rr(.2, .4), rr(.08, .16), pick(['rgba(176,168,148,.55)', 'rgba(140,130,110,.4)'])));
    const thin = []; each(1, (x, y) => { const rx = rr(.14, .26), ry = rr(.07, .12); thin.push([x, y, (rx + ry) / 2]); blot(x, y, rx * 1.2, ry * 1.25, 'rgba(172,146,106,.5)'); blot(x, y, rx, ry, 'rgba(172,144,103,.75)'); blot(x + .03, y + .02, rx * .5, ry * .45, 'rgba(140,112,74,.35)'); });
    const C = ['#8f8878', '#b5ad9a', '#7f7868', '#a59c88', '#c4bca8', '#98876c'], put = (loose) => (x, y) => { if (thin.some((q) => Math.hypot(x - q[0], y - q[1]) < q[2] * .8) && rnd() < .68) return; stone(x, y, rnd() < .15 ? rr(.027, .04) : rr(.012, .026), pick(C), loose); };
    each(130, put(0)); each(80, put(1));
  } else {   // concrete: one plain pour, softly mottled, fine grain
    each(10, (x, y) => fog(x, y, rr(.12, .3), pick(['98,90,84', '104,96,90', '202,192,183']), rr(.1, .2))); each(17, (x, y) => fog(x, y, rr(.035, .1), pick(['92,84,78', '100,92,85', '196,186,176']), rr(.12, .22)));
    each(250, (x, y) => speck(x, y, rr(.004, .0095), pick(['rgba(88,80,74,.36)', 'rgba(212,203,194,.42)', 'rgba(112,103,96,.34)'])));
  }
  const im = g.getImageData(0, 0, N, N), al = a.getImageData(0, 0, N, N).data; for (let i = 0; i < al.length; i += 4) im.data[i + 3] = al[i];
  const t = new THREE.DataTexture(new Uint8Array(im.data.buffer), N, N); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
let roadPainted = 0;   // the kind the surface picture shows
function roadMask() {   // the distance to the road's edge in tiles (below 0 on the road, .5 or more away from it: 255), for the part of the map that has roads
  const W = G.world, lv = roadLv(); if (RU.uRoad.value) { RU.uRoad.value.dispose(); RU.uRoad.value = null; }
  if (!W.roads.size) { RU.uRS.value = 0; return; }
  RU.uRS.value = lv; if (roadPainted !== lv) { if (RU.uRTex.value) RU.uRTex.value.dispose(); RU.uRTex.value = roadPaint(lv); roadPainted = lv; }
  const L = [...W.roads].map((k) => k.split(',').map(Number)), on = (x, y) => W.roads.has(x + ',' + y), ends = (i, f) => L.reduce((m, q) => f(m, q[i]), L[0][i]);
  const x0 = ends(0, Math.min) - 1, y0 = ends(1, Math.min) - 1, w = ends(0, Math.max) + 2 - x0, h = ends(1, Math.max) + 2 - y0, NX = w * ROAD_SD, NY = h * ROAD_SD, D = new Uint8Array(NX * NY).fill(255);
  const put = (ax, ay, bx, by, hw) => {   // a straight piece from one point to another: round ends, or square ones for concrete
    const cx = (ax + bx) / 2, cy = (ay + by) / 2, ex = Math.abs(bx - ax) / 2, ey = Math.abs(by - ay) / 2, m = hw + .5;
    for (let j = Math.max(0, Math.floor((cy - ey - m - y0) * ROAD_SD)); j < Math.min(NY, (cy + ey + m - y0) * ROAD_SD); j++) for (let i = Math.max(0, Math.floor((cx - ex - m - x0) * ROAD_SD)); i < Math.min(NX, (cx + ex + m - x0) * ROAD_SD); i++) {
      let u = Math.abs(x0 + (i + .5) / ROAD_SD - cx) - ex, v = Math.abs(y0 + (j + .5) / ROAD_SD - cy) - ey, d;
      if (lv === 3) { u -= hw; v -= hw; d = Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0); } else d = Math.hypot(Math.max(u, 0), Math.max(v, 0)) - hw;
      const q = Math.max(0, Math.min(255, Math.round((d + .5) * 255))), k = j * NX + i; if (q < D[k]) D[k] = q; } };
  for (const [x, y] of L) { const r = on(x + 1, y), d = on(x, y + 1), all = r && d && on(x + 1, y + 1), cx = x + .5, cy = y + .5;
    if (all) put(cx, cy, cx + 1, cy + 1, ROAD_W); else { if (r) put(cx, cy, cx + 1, cy, ROAD_W); if (d) put(cx, cy, cx, cy + 1, ROAD_W); if (!r && !d) put(cx, cy, cx, cy, ROAD_W); } }
  for (const b of W.buildings) { const t = G.Wd.approachTile(b); if (!t || !on(t.x, t.y)) continue; const p = G.Wd.doorPoint(b), dx = p.x - t.x - .5, dy = p.y - t.y - .5; if (Math.abs(dx) > Math.abs(dy)) put(t.x + .5, p.y, p.x, p.y, .3); else put(p.x, t.y + .5, p.x, p.y, .3); }   // and up to the door of a building it passes
  const t = new THREE.DataTexture(D, NX, NY, THREE.RedFormat); t.unpackAlignment = 1; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; RU.uRoad.value = t; RU.uRO.value.set(x0, y0); RU.uRN.value.set(w, h);
}
let _gmat = null;
// ---------------------------------------------------------------- night lights (V3D.12): warm light pools at every
// door and a flashlight beam ahead of each survivor outside. Additive ground decals, so they
// cost nothing like real lights do on a phone.
function lightTex(cone) {
  const S2 = 128, c = document.createElement('canvas'); c.width = c.height = S2; const g = c.getContext('2d');
  if (!cone) { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, S2, S2); }
  else {   // a beam from the bottom centre widening upwards, brightest along its axis, gone by its far end (it used to stop at a hard line)
    const img = g.createImageData(S2, S2);
    for (let y = 0; y < S2; y++) for (let x = 0; x < S2; x++) { const v = 1 - y / S2, half = .08 + .42 * v, dx = Math.abs(x / S2 - .5) / half;
      const a = dx < 1 ? (1 - dx * dx) * Math.min(1, v * 6) * (1 - v * v) : 0, i = (y * S2 + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = a * 255; }
    g.putImageData(img, 0, 0);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const addM = (map, col) => new THREE.MeshBasicMaterial({ map, color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
const glowT = lightTex(false), poolMat = addM(glowT, 0xffb860), beamMat = addM(lightTex(true), 0xfff0c8);
const poolG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), beamG = new THREE.PlaneGeometry(1.5, 2.6).rotateX(-Math.PI / 2).translate(0, 0, -1.3);
function doorLight(b) {   // world group: a pool of light on the ground at the door (the glow that hung in the air above it, with no lamp under it, cut through roofs and is gone)
  const d = G.Wd.doorPoint(b), g = new THREE.Group(), pool = new THREE.Mesh(poolG, poolMat);
  pool.scale.set(4.2, 1, 4.2); pool.position.y = .03; pool.renderOrder = 2; g.add(pool);
  g.position.set(d.x * T, 0, d.y * T); return g;
}
const haloMat = addM(glowT, 0xffe2b0);   // the light a survivor's lamp throws around them
function groundMat() {   // V3D.5: painted ground. World-space noise: big yellow/green patches, darker clumps, light flecks (grass), pebbles and ruts (dirt)
  if (_gmat) return _gmat;
  const gs = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 165, 165, 165, 255, 205, 205, 205, 255, 235, 235, 235, 255, 255, 255, 255, 255]), 5, 1); gs.needsUpdate = true;   /* 3D.30: softer light steps on the ground (the 3-step toon ramp banded the slopes) */
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gs });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, RU);
    sh.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWP = (modelMatrix * vec4(position, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * normal);');
    sh.fragmentShader = `varying vec3 vWP; varying vec3 vWN; uniform sampler2D uRoad, uRTex; uniform vec2 uRO, uRN; uniform float uT; uniform int uRS;
      float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(gh(i), gh(i + vec2(1., 0.)), f.x), mix(gh(i + vec2(0., 1.)), gh(i + 1.), f.x), f.y); }
      float gf(vec2 p){ return .5 * gn(p) + .25 * gn(p * 2.03 + 7.1) + .125 * gn(p * 4.1 + 3.3) + .125 * gn(p * 8.3 + 1.7); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec2 p = vWP.xz;
        float grass = smoothstep(-.10, .0, diffuseColor.g - diffuseColor.r);           // 1 on grass, 0 on dirt and roads
        grass *= 1. - smoothstep(.70, .86, min(diffuseColor.r, diffuseColor.b));        // 3D.318 not on snow (near white, blue as high as red): it took the grass's yellow and green patches
        float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)), grey = 1. - smoothstep(.25, .62, (hi - lo) / max(hi, .001));   // asphalt, concrete, paving and snow keep their own colour: no grass or dirt tint
        grass *= 1. - grey;
        float big = gf(p * .09), mid = gf(p * .45), fine = gn(p * 7.), fleck = gn(p * 19. + 3.);
        vec3 patchTint = mix(vec3(1.06, 1.03, .80), vec3(.88, 1.04, .90), smoothstep(.35, .65, big));   // dry yellow vs fresh green
        vec3 g = diffuseColor.rgb * mix(vec3(1.), patchTint, grass);
        g *= .86 + .26 * mid;                                                            // soft light and dark clumps
        g *= 1. - .16 * smoothstep(.58, .78, gn(p * 3.1 + 9.)) * grass;                   // dark grass clumps
        g = mix(g, g * vec3(1.08, 1.06, .97), smoothstep(.72, .90, fleck) * grass);      // sunlit blades (subtle)
        g *= 1. - .08 * (gn(p * 2.2 + 4.) - .5) * (1. - grass);                       // dirt: soft mottling, no specks
        g = mix(g, g * .80, smoothstep(.66, .80, gn(vec2(p.x * 1.6, p.y * 5.) + 11.)) * (1. - grass) * .7);   // ruts
        {   /* calm ground (owner 24 Dec, art review: "All of them"): a few big soft shapes and no small specks, cracks or stones; dirt paler and less orange, grass a cooler green, so roofs and people stand out */
          vec3 q = g * mix(1., .84 + .3 * gn(vec2(p.x * 9. + p.y * 3., p.y * 14. - p.x * 5.)), grass); float L = dot(q, vec3(.3, .59, .11));
          vec3 dt = mix(q, L * vec3(1.20, .99, .66), .5) * 1.03; dt = mix(dt, dt * vec3(.86, .87, .9), smoothstep(.42, .62, gf(p * .16 + 41.)) * .55);
          vec3 gt = mix(q, L * vec3(.70, 1.14, .34), .5) * .92; gt = mix(gt, gt * vec3(.8, .9, .82), smoothstep(.45, .6, gf(p * .3 + 9.)) * .5);
          g = mix(mix(dt, gt, grass), g * mix(.84, 1., smoothstep(.6, .8, lo)), grey); }
        if (uRS > 0) {   // the town's road
          vec2 q = p / uT, qr = (q - uRO) / uRN; float d = texture2D(uRoad, qr).r - .5, aa = clamp(fwidth(q.x) + fwidth(q.y), .001, .2); vec4 rt = texture2D(uRTex, q / ${ROAD_REP}.);
          if (qr.x > 0. && qr.y > 0. && qr.x < 1. && qr.y < 1. && d < .3) {
            vec3 turf = vec3(.24, .30, .055);
            if (uRS == 3) {   // concrete: a straight edge, a thin dark gap where the earth meets it, short grass here and there, a joint across at every tile
              float e = d + (gn(q * 34.) - .5) * .014, on = 1. - smoothstep(-.5 * aa, .5 * aa, e);
              g = mix(g, turf, .5 * smoothstep(.34, .56, gn(q * .9 + 5.)) * (1. - smoothstep(.03, .2, d + (gn(q * 8.) - .5) * .1)));
              g = mix(g, vec3(.069, .042, .018), .6 * (1. - smoothstep(.012, .024 + .5 * aa, e)));
              {   /* a little depth (owner, 25 Dec: "give it a very little depth"): the slab stands a hand above the ground, so its two sides towards the camera show, and it throws a thin shadow away from the sun */
                float h = .062, sx = texture2D(uRoad, (q - vec2(h, 0.) - uRO) / uRN).r - .5, sd = min(texture2D(uRoad, (q - h * .5 - uRO) / uRN).r, texture2D(uRoad, (q - h - uRO) / uRN).r) - .5, sh = texture2D(uRoad, (q - vec2(h * 2.3, h * 1.3) - uRO) / uRN).r - .5;
                g = mix(g, g * .45, .8 * (1. - smoothstep(-.01, .03, sh)));
                g = mix(g, rt.rgb * mix(.34, .52, smoothstep(-.5 * aa, .5 * aa, sx)), 1. - smoothstep(-.5 * aa, .5 * aa, sd)); }
              vec3 slab = rt.rgb; float v = gh(floor(q) + 3.); slab *= v < .35 ? .955 : v < .6 ? 1.035 : 1.;
              slab = mix(slab, vec3(.216, .162, .07), .3 * (1. - smoothstep(.0, .13, -d)) * smoothstep(.45, .75, gn(q * 3. + 8.)));   // dust at the sides
              vec2 jv = abs(fract(q + .5) - .5); float j = min(jv.x, jv.y);
              slab = mix(slab, vec3(.09, .073, .062), .16 * (1. - smoothstep(.012, .024 + aa, j)) + .62 * (1. - smoothstep(.0065 - .5 * aa, .0065 + .5 * aa, j)) * min(1., .016 / aa));
              slab *= 1. + .24 * (1. - smoothstep(.0, .026 + .5 * aa, -e));   // the worn edge catches the light
              g = mix(g, slab, on);
            } else {   // dirt and gravel: an uneven edge that runs out into the ground, with loose stones beside it
              float e = d + (gn(q * 2.1 + 3.) - .5) * .2 + (gn(q * 5.3 + 9.) - .5) * .1;
              g = mix(g, turf, .3 * smoothstep(.5, .72, gn(q * 3.3 + 21.)) * (1. - smoothstep(.0, .13, abs(e - .02))));
              float on = uRS == 1 ? 1. - smoothstep(-.03, .09, e) : max(.4 * (1. - smoothstep(.03, .06, e)), 1. - smoothstep(-.02, .004, e));
              float th = .4 + .6 * smoothstep(-.02, .26, d); on = max(on, smoothstep(th, th + .12, rt.a));
              g = mix(g, rt.rgb, on);
            }
          }
        }
        float hs = dot(normalize(vWN), normalize(vec3(-.55, 1., .35)));                    // V3D.21 hill shading: sunny slopes lighter, the far sides darker,
        g *= mix(1., clamp(.55 + .62 * hs, .7, 1.25), .9) * (.93 + .14 * smoothstep(-.4, .4, vWP.y));   // hollows a touch darker than the tops
        diffuseColor.rgb = g;
      }`);
  };
  return (_gmat = m);
}
// V3D.17 seasons: grass, tufts, bushes and tree crowns follow the season (winter crowns are bare twigs)
const season = () => (G.season ? G.season() : 'autumn');
const SEASON_PAL = {
  spring: { grass: ['#7aa846', '#80ae4a', '#76a242', '#86b24c', '#8db650', '#78a444'], tuft: ['#7ea83a', '#8fb446', '#a3c050', '#6f9a34'], bush: ['#e8a8c0', '#8fc25a', '#7fb04a', '#f2c8d8', '#a8c86a'], crown: ['#8fc25a', '#7fb04a', '#e8a8c0', '#a8c86a', '#9ac860', '#f2c8d8'] },
  summer: { grass: ['#6f9e3e', '#74a442', '#6a983a', '#79a845', '#80ac48', '#6c9a3c'], tuft: ['#6a9a34', '#7aa83c', '#88b044', '#5e8c30'], bush: ['#4f8a3a', '#5a9a42', '#3f7a34', '#68a048', '#4a8238'], crown: ['#4f8a3a', '#5a9a42', '#3f7a34', '#68a048', '#4a8238', '#5c9440'] },
  autumn: { grass: ['#7c9e42', '#80a245', '#78993f', '#85a547', '#8ba649', '#7a9b40'], tuft: ['#7d8a34', '#8f9a3c', '#a39a40', '#6f7d30'], bush: ['#c96a28', '#d9963a', '#8a9636', '#b8562a', '#a8a03a'], crown: ['#d06a2a', '#e39a35', '#c9541f', '#b8a03a', '#8a9a3a', '#d98a2c'] },
  winter: { grass: ['#8a9a6a', '#8e9e6e', '#869666', '#92a272', '#96a474', '#889868'], tuft: ['#9a9a78', '#a6a482', '#8e8e6e', '#b0ac8a'], bush: ['#7a6a58', '#86765e', '#6e6252', '#8e7e66', '#7a7060'], crown: ['#7a6a5a', '#86745e', '#6e6050', '#8e7c66', '#76685a', '#827260'] },
};
// snow settles on whatever faces up (ground, roofs, tree tops): a shader hook on the scenery's toon materials
const SNOW = { uSnow: { value: 0 } };
function snowPatch(m) {
  if (!m || !m.isMeshToonMaterial || m.userData.snowP) return; m.userData.snowP = true;
  const prev = m.onBeforeCompile, pk = m.customProgramCacheKey && m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : (() => { const t = String(prev); return () => t; })();   /* keep materials with different hooks on different programs */
  m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); sh.uniforms.uSnow = SNOW.uSnow;
    const wxs = WX && /varying vec3 vDP;/.test(sh.fragmentShader);   /* weather: roofs mostly covered with holes where the roof shows, a grey lip at each hole, blue on slopes facing away */
    const leaf = m.map && /varying vec3 vTP;/.test(sh.fragmentShader);   /* leaves and needles are flat cards seen from both sides: from behind, their normal is turned to face the camera and points down, so no snow lay on them. They take their own normal, and snow in clumps */
    sh.fragmentShader = 'uniform float uSnow;\n' + sh.fragmentShader.replace('#include <lights_toon_fragment>', leaf
      ? '{ vec3 un = normalize(vNormal), wn = normalize((vec4(un, 0.0) * viewMatrix).xyz); float h = dn(vTP * 2.1) * .65 + dn(vTP * 5.5 + 3.) * .35, cv = smoothstep(.1, .55, wn.y) * smoothstep(.0, .06, h - mix(.8, .42, min(uSnow, 1.))); if (cv > 0.) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .93, 1.), cv * .92); normal = normalize(mix(normal, un, cv)); } }\n#include <lights_toon_fragment>'
      : wxs
      ? '{ vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz); float up = smoothstep(0.22, 0.6, wn.y); if (uSnow * up > 0.001) { float fl = smoothstep(0.9, 0.99, wn.y), th = .25 - fl * .4 - (uSnow - 1.) * .6, cv = 1., lip = 0.; if (th > -.03) { float h = dn(vDP * 1.25) * .72 + dn(vDP * 3.4 + 5.) * .28; cv = smoothstep(th, th + .025, h); lip = cv - smoothstep(th + .025, th + .07, h); } vec3 sc = mix(vec3(.76, .82, .94), vec3(.98, .99, 1.), smoothstep(.3, .95, wn.y)) * (1. - lip * .18); diffuseColor.rgb = mix(diffuseColor.rgb, sc, uSnow * up * cv * mix(1., .88, fl)); } }\n#include <lights_toon_fragment>'
      : '{ vec3 wn = normalize((vec4(normal, 0.0) * viewMatrix).xyz); float sn = uSnow * smoothstep(0.22, 0.7, wn.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.95, 1.0), sn * 0.88); }\n#include <lights_toon_fragment>'); };
  m.customProgramCacheKey = () => (pk ? pk() : '') + '|snow' + (WX ? 'w' : '') + (m.map ? 'c' : ''); m.needsUpdate = true;
}
let snowScan = 0, snowIn = false; const SNOW_SKY = new THREE.Color(0xdfe9f8), SNOW_SUN = new THREE.Color(0xfff8ee);
function snowWalk(o) { if (o.userData.actor || o.userData.hull) return; if (o.isMesh && !o.isSkinnedMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(snowPatch); for (const c of o.children) snowWalk(c); }
const SNOW_N = 700, snowPos = new Float32Array(SNOW_N * 3), snowG = new THREE.BufferGeometry(); snowG.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snowPts = new THREE.Points(snowG, new THREE.PointsMaterial({ color: 0xffffff, size: .16, transparent: true, opacity: .9, depthWrite: false })); snowPts.frustumCulled = false; snowPts.visible = false; scene.add(snowPts);
const snowSeed = Array.from({ length: SNOW_N }, () => [Math.random(), Math.random(), Math.random(), Math.random() * 6]); let snowFallK = 0;
// where rain and snow fall: the ground the screen shows, plus the strip below it whose drops are still in the air on screen (9 up shifts a drop 15.6 up the ground)
function fallAt() { const c = cam.position.clone().addScaledVector(DIR, -120), W = (cam.right - cam.left) * 1.05, H = (cam.top - cam.bottom) * 2;
  return (u, v) => { const a = (u - .5) * W, t = v * (H + 15.6) - H / 2; return [c.x + (a + t) / SQ2, c.z + (t - a) / SQ2]; }; }   // a runs along the screen, t towards the camera
const snowing = () => { const w = G.S.weather; return w && w.kind && w.kind.startsWith('snow') ? (w.kind === 'snow-heavy' ? 1 : .55) : 0; };   // how thick it falls now
function syncSnow(dt) {
  const target = G.S.snowK || 0;
  if (indoors()) { SNOW.uSnow.value = 0; snowIn = true; snowPts.visible = false; return; }   // no snow on a stronghold's floors and beds
  if (snowIn) { snowIn = false; SNOW.uSnow.value = target; snowFallK = snowing(); }   // back in town it lies there at once
  SNOW.uSnow.value += (target - SNOW.uSnow.value) * Math.min(1, dt * .5);
  if (SNOW.uSnow.value > .01 && (snowScan -= dt) <= 0) { snowScan = 2; snowWalk(scene); }
  { const k = SNOW.uSnow.value * (1 - glowNow); if (k > .01) { hemi.color.lerp(SNOW_SKY, .7 * k); sun.color.lerp(SNOW_SUN, .6 * k); } }   // by day the warm light made snow look like sand (also under a clear sky, while it lies)
  snowFallK += (snowing() - snowFallK) * Math.min(1, dt * .8); const was = snowPts.visible; snowPts.visible = snowFallK > .02; if (!snowPts.visible) return; if (!was) nrmSkipT = 0;   /* as for rain (syncRain) */
  const n = Math.round(SNOW_N * snowFallK), at = fallAt();
  for (let i = 0; i < n; i++) { const sd = snowSeed[i]; sd[1] = (sd[1] - dt * (.12 + sd[2] * .06)) % 1; if (sd[1] < 0) { sd[1] += 1; sd[0] = Math.random(); sd[2] = Math.random(); } sd[3] += dt;
    const [x, z] = at(sd[0], sd[2]); snowPos.set([x + Math.sin(sd[3] * 1.3) * .3, sd[1] * 9, z + Math.cos(sd[3]) * .2], i * 3); }
  snowG.setDrawRange(0, n); snowG.attributes.position.needsUpdate = true;
  hemi.intensity *= 1 - .08 * snowFallK; sun.intensity *= 1 - .3 * snowFallK;
}
/* What the ground, the farm and the woods are drawn round: roads, buildings, sites and tile walls. W.ver also moves when a gate swings, a wall breaks or a
   trap goes off, and each of those used to rebuild all three (0.7 s on a computer, some seconds on a phone, several times in a night's fight). */
let landMemo = null, landId = 0, landStr = '';
function landKey() {
  const W = G.world, st = G.S.sites || [], m = landMemo; if (m && m.W === W && m.ver === W.ver && m.r === W.roads.size && m.b === W.buildings.length && m.w === W.walls.size && m.s === st.length) return landId;
  landMemo = { W, ver: W.ver, r: W.roads.size, b: W.buildings.length, w: W.walls.size, s: st.length };
  const door = (b) => { if (!W.roads.size) return ''; const t = G.Wd.approachTile(b); if (!G.Wd.isRoad(W, t.x, t.y)) return ''; const p = G.Wd.doorPoint(b); return '>' + p.x + ',' + p.y; };   /* the road runs up to a door it passes: turned on the same spot, a building takes that piece with it */
  const at = (b) => b.x + ',' + b.y + ',' + b.w + ',' + b.h, str = [...W.roads].join(';') + '|' + W.buildings.map((b) => at(b) + door(b)).join(';') + '|' + st.map(at).join(';') + '|' + [...W.walls.values()].map((w) => w.x + ',' + w.y).join(';');
  if (str !== landStr) { landStr = str; landId++; } return landId;
}
function buildGround() {
  const W = G.world, B = G.Wd.BUILD, WZ = G.Wd.WALLZONE;
  const key = [B.x0, B.y0, B.x1, B.y1, landKey(), roadLv(), season(), G.Wd.farmIsOn() ? 'f' : ''].join(',');
  if (key === groundKey) return false; groundKey = key;
  if (groundMesh) { scene.remove(groundMesh); groundMesh.geometry.dispose(); }
  const pos = [], col = [], c = new THREE.Color();
  const GR = SEASON_PAL[season()].grass   /* V3D.12: greener, so the town and people stand out; V3D.17: by season */, DIRT = ['#b08a52', '#ad874f', '#b38d55', '#a9854d'];
  const X0 = -PAD, Y0 = -PAD, NX = G.COLS + 2 * PAD, NY = G.ROWS + 2 * PAD, tc = new Float32Array(NX * NY * 3);
  for (let y = Y0; y < Y0 + NY; y++) for (let x = X0; x < X0 + NX; x++) {   // one colour per tile ...
    const r = hash(x, y), inB = x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1;
    const edge = Math.max(0, B.x0 - x, x - B.x1, B.y0 - y, y - B.y1);
    let k; const fa = G.Wd.farmIsOn() ? G.Wd.farmAt(x, y) : null, farmRoadOut = G.Wd.farmIsOn() && x >= 24 && x <= 25 && y >= G.ROWS;
    if (fa && fa !== 'field' || farmRoadOut) k = fa === 'road' || farmRoadOut ? '#4a4843' : fa === 'drive' ? '#8fa045' : fa === 'yard' ? DIRT[(r * 4) | 0] : '#463e35';   // 3D.436 the county road, the driveway, the yard; what stands on the burnt footprints
    else if (fa === 'field' && !inB) k = r < .5 ? '#7a6a42' : '#80703f';   // ploughed ground under the crop rows
    else if (inB && regrow(x, y) && !G.Wd.isRoad(W, x, y)) k = r < .5 ? '#90a046' : '#97a44a';   // V3D.6: grass growing back into the town dirt
    else if (inB || (edge === 1 && r < .55)) k = DIRT[(r * 4) | 0];
    else if (G.Wd.hwyAt && G.Wd.hwyAt(x, y)) k = DIRT[(r * 4) | 0];   // 3D.101: packed dirt under the highway (shows in the potholes)
    else if (x >= WZ.x0 && x <= WZ.x1 && y >= WZ.y0 && y <= WZ.y1 && r < .4) k = '#a39150';
    else if (x < 0 || y < 0 || x >= G.COLS || y >= G.ROWS) k = r < .5 ? '#73923a' : '#6f8d38';
    else k = GR[(r * 6) | 0];
    c.set(k); const i = ((y - Y0) * NX + (x - X0)) * 3; tc[i] = c.r; tc[i + 1] = c.g; tc[i + 2] = c.b;
  }
  const corner = (x, y) => {   // ... and every tile corner takes the average of the tiles around it: soft painted edges, no checkerboard
    let r = 0, g = 0, b = 0, n = 0;
    for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const xx = x + dx - X0, yy = y + dy - Y0; if (xx < 0 || yy < 0 || xx >= NX || yy >= NY) continue; const i = (yy * NX + xx) * 3; r += tc[i]; g += tc[i + 1]; b += tc[i + 2]; n++; }
    return [r / n, g / n, b / n];
  };
  roadMask();
  buildHeights(X0, Y0, NX, NY);
  const ccol = (x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, a = corner(x0, y0), b = corner(x0 + 1, y0), c2 = corner(x0, y0 + 1), d2 = corner(x0 + 1, y0 + 1); return [0, 1, 2].map((k) => (a[k] * (1 - fx) + b[k] * fx) * (1 - fy) + (c2[k] * (1 - fx) + d2[k] * fx) * fy); };
  for (let y = Y0; y < Y0 + NY; y++) for (let x = X0; x < X0 + NX; x++) for (let sy = 0; sy < 2; sy++) for (let sx = 0; sx < 2; sx++)   // two by two quads per tile, so the rises are smooth
    for (const [dx, dz] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) { const u = x + (sx + dx) / 2, v = y + (sy + dz) / 2; pos.push(u * T, groundH(u * T, v * T), v * T); col.push(...(sx + dx === 0 || sx + dx === 2) && (sy + dz === 0 || sy + dz === 2) ? corner(u, v) : ccol(u, v)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  { const nr = new Float32Array(pos.length), e = 1.4; for (let i = 0; i < pos.length; i += 3) { const x = pos[i], z = pos[i + 2], dx = (groundH(x + e, z) - groundH(x - e, z)) * .7, dz = (groundH(x, z + e) - groundH(x, z - e)) * .7, n = new THREE.Vector3(-dx, 2 * e, -dz).normalize();   /* 3D.30: wider, softer slope sample: no diamond banding when zoomed out or at dusk */ nr[i] = n.x; nr[i + 1] = n.y; nr[i + 2] = n.z; }
    g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); }   // V3D.21 smooth normals from the height field (face normals showed the tile seams)
  groundMesh = new THREE.Mesh(g, groundMat()); groundMesh.receiveShadow = true; scene.add(groundMesh);
  return true;
}
const ni = (g, keep) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && !(keep && k === 'color')) n.deleteAttribute(k); return n; };
const merge = (list) => { const keep = list.every((g) => g.attributes.color); return mergeGeometries(list.map((g) => ni(g, keep))); };
// V3D.8 trees: layered pines, lumpy leaf crowns, bare dead trees; they sway in the wind (vertex shader, phase from position)
const pineG = merge([0, 1, 2, 3, 4].map((i) => new THREE.ConeGeometry([.95, .8, .64, .48, .3][i], [1.1, 1.0, .9, .8, .7][i], 9).rotateY(i * .41).translate(Math.sin(i * 2.1) * .04, [.75, 1.2, 1.6, 1.98, 2.32][i], Math.cos(i * 1.7) * .04)));
const pineTrunkG = cyl(.09, .13, .8, 6).translate(0, .4, 0);
const branch = (len, r0, r1, tilt, yaw, y, s = 5) => cyl(r1, r0, len, s).translate(0, len / 2, 0).rotateZ(-tilt).rotateY(yaw).translate(0, y, 0);   // grows out of the trunk at height y
const trunkG = merge([cyl(.1, .15, 1.4, 7).translate(0, .7, 0), branch(.6, .06, .035, .8, 0, 1.0), branch(.55, .05, .03, .75, 2.3, 1.1)]);
const crownG = merge([new THREE.IcosahedronGeometry(.62, 1).translate(0, 1.78, 0), new THREE.IcosahedronGeometry(.48, 0).translate(.44, 1.52, .16), new THREE.IcosahedronGeometry(.46, 0).translate(-.4, 1.56, -.2),
  new THREE.IcosahedronGeometry(.42, 0).translate(.08, 1.46, -.44), new THREE.IcosahedronGeometry(.4, 0).translate(-.12, 2.16, .14), new THREE.IcosahedronGeometry(.36, 0).translate(.28, 2.0, .32), new THREE.IcosahedronGeometry(.38, 0).translate(-.3, 1.42, .34)]);
const deadG = merge([cyl(.07, .13, 1.7, 6).translate(0, .85, 0), branch(.8, .055, .03, .85, .3, 1.05), branch(.7, .05, .025, .8, 2.6, .95), branch(.6, .04, .02, .6, 4.4, 1.3), branch(.45, .03, .015, .5, 1.4, 1.55, 4), branch(.35, .025, .012, .9, 5.3, 1.45, 4)]);

// V3D.9 foliage made of leaf cards: painted leaf clusters / pine-needle sprays with cut-out gaps, laid around each crown.
// Cards lean toward the (fixed) camera so few are seen edge-on; normals point out from the crown centre for soft round shading.
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function leafTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), R = rng(7);
  for (let i = 0; i < 70; i++) {
    const x = 30 + R() * 196, y = 30 + R() * 196, a = R() * 6.28, L = 26 + R() * 22, W = L * .42, v = 150 + R() * 105 | 0;
    if (Math.hypot(x - 128, y - 128) > 108) continue;
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-L / 2, 0); g.quadraticCurveTo(0, -W, L / 2, 0); g.quadraticCurveTo(0, W, -L / 2, 0); g.fill();
    g.strokeStyle = `rgba(0,0,0,.25)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2, 0); g.stroke();
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function needleTexture() {   // a fluffy pine spray: soft body + thick needle strokes along a stem, tip at the right
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), R = rng(11);
  g.fillStyle = 'rgb(150,150,150)'; g.beginPath(); g.moveTo(2, 64); g.quadraticCurveTo(110, 4, 252, 60); g.quadraticCurveTo(110, 124, 2, 64); g.fill();
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const u = R(), x = 4 + u * 240, half = (1 - u * .75) * 54, y = 64 + (R() * 2 - 1) * half * .55, len = (1 - u * .6) * (16 + R() * 14), s = y < 64 ? -1 : 1, v = 165 + R() * 90 | 0;
    g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 3.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len * .6, y + s * len * .8); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const LEAF_TEX = leafTexture(), NEEDLE_TEX = needleTexture();
function cardGeometry(cards) {   // cards: [centre(Vector3), normal-for-light(Vector3), u-axis, v-axis] -> one BufferGeometry with uvs
  const P = [], N = [], U = [], I = [];
  cards.forEach(([c, n, ua, va], k) => {
    const corners = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]];
    for (const [a, b, u, v] of corners) { const q = c.clone().addScaledVector(ua, a).addScaledVector(va, b); P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); U.push(u, v); }
    const o = k * 4; I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
const CAM_DIR = new THREE.Vector3(Math.cos(Math.PI / 6) / Math.SQRT2, Math.sin(Math.PI / 6), Math.cos(Math.PI / 6) / Math.SQRT2);
const BLOBS = [[0, 1.8, 0, .66], [.46, 1.54, .16, .5], [-.42, 1.58, -.2, .48], [.08, 1.46, -.46, .44], [-.12, 2.2, .14, .44], [.3, 2.04, .32, .4], [-.32, 1.44, .36, .4]];
function leafBall(blobs, ctr, seed, count, size, round) {   /* round: leaves face all four sides, so it looks full however it is turned */   // leaf cards all round a few balls (a tree's crown, a bush)
  const R = rng(seed), cards = [];
  for (const [x, y, z, r] of blobs) {
    const n = count(r);
    for (let i = 0; i < n; i++) {
      const d = new THREE.Vector3(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); if (d.lengthSq() < .01) continue; d.normalize();
      const c = new THREE.Vector3(x, y, z).addScaledVector(d, r * (.55 + R() * .4));
      const face = d.clone().multiplyScalar(.45).addScaledVector(round ? CAM_DIR.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), i * Math.PI / 2) : CAM_DIR, .55).normalize();
      const t1 = new THREE.Vector3(0, 1, 0).cross(face).normalize(), t2 = face.clone().cross(t1).normalize(), a = R() * 6.28, sz = size + R() * size * .54;
      const ua = t1.clone().multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a)).multiplyScalar(sz), va = t2.clone().multiplyScalar(Math.cos(a)).addScaledVector(t1, -Math.sin(a)).multiplyScalar(sz);
      cards.push([c, c.clone().sub(ctr).normalize(), ua, va]);
    }
  }
  return cardGeometry(cards);
}
const crownCardsG = leafBall(BLOBS, new THREE.Vector3(0, 1.75, 0), 3, (r) => Math.round(22 * (r / .45) ** 2 * (LOOK2 ? 1.7 : 1)), .26);
const BUSH = [[0, .24, 0, .27], [.23, .17, .08, .2], [-.2, .16, -.1, .19], [-.02, .15, .22, .17]];
const bushCardsG = leafBall(BUSH, new THREE.Vector3(0, .08, 0), 11, (r) => Math.round(34 * (r / .2)), .115, true);   /* 25 Dec: bushes have leaves too (they were smooth balls) */
const crownCoreG = merge(BLOBS.map(([x, y, z, r], i) => (LOOK2 ? lump(r * .66, i, .08) : new THREE.IcosahedronGeometry(r * .62, 0)).translate(x, y, z)));
const TIERS = [[.75, .98], [1.2, .82], [1.6, .66], [1.98, .5], [2.32, .34]];
const pineCardsG = (() => {
  const R = rng(5), cards = [];
  TIERS.forEach(([y, rad], ti) => {
    const nb = (11 + (ti < 2 ? 4 : 0)) * (LOOK2 ? 2 : 1);
    for (let i = 0; i < nb; i++) {
      const a = i / nb * 6.28 + ti * .5 + R() * .3, out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const base = new THREE.Vector3(0, y + .3, 0), tip = new THREE.Vector3(out.x * rad * 1.05, y - .28, out.z * rad * 1.05);
      const along = tip.clone().sub(base), c = base.clone().add(tip).multiplyScalar(.5), half = along.clone().multiplyScalar(.5);
      const side = along.clone().cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar((.24 + rad * .26) * (LOOK2 ? .8 + R() * .4 : 1));
      if (LOOK2) { const sag = R() * .12; c.y -= sag; }
      const n = out.clone().multiplyScalar(.7).add(new THREE.Vector3(0, .7, 0)).normalize();
      cards.push([c, n, half, side]);
    }
  });
  return cardGeometry(cards);
})();
const pineCoreG = merge(TIERS.map(([y, rad]) => new THREE.ConeGeometry(rad * .62, .75, LOOK2 ? 20 : 7).translate(0, y + .02, 0)));

const SWAY = { uTime: { value: 0 } };
const swayCode = (lo, hi) => `
  { vec3 ip = instanceMatrix[3].xyz; float ph = ip.x * .37 + ip.z * .53, h = max(transformed.y - .5, 0.);
    float w = sin(uTime * 1.3 + ph) * .7 + sin(uTime * 2.3 + ph * 1.7) * .3;
    transformed.x += w * h * h * .03; transformed.z += w * h * h * .018; vShade = clamp((position.y - ${lo.toFixed(2)}) / ${(hi - lo).toFixed(2)}, 0., 1.); }`;
function swayMats(lo, hi, th, map) {   // the toon material and its outline both bend the same way
  const m = new THREE.MeshToonMaterial(map ? { color: 0xffffff, gradientMap: grad, map, alphaTest: .45, side: THREE.DoubleSide } : { color: 0xffffff, gradientMap: grad });
  m.onBeforeCompile = (sh) => { sh.uniforms.uTime = SWAY.uTime;
    sh.vertexShader = 'uniform float uTime; varying float vShade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + swayCode(lo, hi));
    if (WXT) sh.vertexShader = 'varying vec3 vTP; varying vec3 vTI;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vTP = (instanceMatrix * vec4(position, 1.)).xyz; vTI = instanceMatrix[3].xyz;');
    sh.fragmentShader = (WXT ? 'varying vec3 vTP; varying vec3 vTI;\n' + DETAIL_GLSL.split('vec3 surfDetail')[0] : '') + 'varying float vShade;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  ' + (!map && LOOK2 && lo >= .3 ? 'diffuseColor.rgb *= .5;   /* the crown under the leaves is in shade */\n' : '') + (WXT
      ? `{ float sh = smoothstep(.0, 1., vShade), cl = dn(vTP * 4.5), id = dh(floor(vTI * 3.) + 7.);   /* weather: sunlit crowns, cool shade underneath, leaf clumps, each tree its own green */
          diffuseColor.rgb *= mix(vec3(.92, 1.04, .86), vec3(1.12, 1.02, .78), id) * mix(vec3(.6, .66, .76), vec3(1.25, 1.2, 1.04), sh) * (.84 + .32 * smoothstep(.35, .75, cl)); }`
      : 'diffuseColor.rgb *= mix(.7, 1.12, vShade);')); };
  const hm = new THREE.MeshBasicMaterial({ color: 0x1e140f, side: THREE.BackSide });
  hm.onBeforeCompile = (sh) => { sh.uniforms.uTime = SWAY.uTime;
    sh.vertexShader = 'uniform float uTime; varying float vShade;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${th.toFixed(4)};` + swayCode(lo, hi))
      .replace('#include <project_vertex>', '#include <project_vertex>\n  gl_Position.z += 0.0004 * gl_Position.w;'); };
  const key = lo.toFixed(2) + '_' + hi.toFixed(2) + '_' + th.toFixed(4) + (WXT ? 'w' : '');   /* lo/hi/th are baked into the shader: one program per range (all trees shared the first one) */
  m.customProgramCacheKey = () => 'sway' + key + (map ? 'm' : ''); hm.customProgramCacheKey = () => 'swayh' + key;
  return [m, hm];
}
function instSway(geo, list, colorFn, th, lo, hi, map) {
  const [mat, hm] = swayMats(lo, hi, th, map), im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), m = new THREE.Matrix4();
  im.count = list.length;
  list.forEach(([x, z, s, r], i) => { m.compose(new THREE.Vector3(x, groundH(x, z), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r * 6, 0)), new THREE.Vector3(s, s * (.9 + r * .25), s)); im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(colorFn(r))); });
  im.castShadow = true; im.receiveShadow = true; scene.add(im);
  if (map) { im.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .45, side: THREE.DoubleSide });
    if (LOOK2) { im.userData.cardNrm = new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(.5, .5, 1), alphaMap: map, alphaTest: .22, opacity: .5, side: THREE.DoubleSide }); im.userData.cardNrm.onBeforeCompile = (sh) => {   /* it sways with the leaves (the outline sat beside a swaying pine), and alpha .25 marks leaves: the ink draws no lines between leaf and leaf */
      sh.uniforms.uTime = SWAY.uTime; sh.vertexShader = 'uniform float uTime; varying float vShade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + swayCode(lo, hi)); sh.fragmentShader = sh.fragmentShader.replace(/}\s*$/, 'gl_FragColor.a = .25;\n}'); };
      im.userData.cardNrm.customProgramCacheKey = () => 'leafn' + lo.toFixed(2) + '_' + hi.toFixed(2); im.layers.enable(5); }   /* look study: the leaves hide the ink lines of what stands behind them */
    return im; }
  const h = new THREE.InstancedMesh(geo, hm, im.count); h.instanceMatrix = im.instanceMatrix; h.userData.hull = true; h.castShadow = false; h.frustumCulled = false; im.add(h);
  return im;
}
/* 25 Dec (owner: "There are so much more art"): the small things on the ground, made of real pieces. pc() gives a piece its own shade, multiplied with
   the colour of the whole thing, so one draw call still shows light boards, dark gaps, iron bands and nail heads */
const pc = (geo, c = 1, topLight = 0) => { const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, a = new Float32Array(n * 3), k = Array.isArray(c) ? c : [c, c, c], N = g.attributes.normal; for (let i = 0; i < n; i++) { const l = 1 + topLight * Math.max(0, N.getY(i)); a[i * 3] = k[0] * l; a[i * 3 + 1] = k[1] * l; a[i * 3 + 2] = k[2] * l; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const bb = (w, h, d, x, y, z, c, ry = 0, rx = 0, rz = 0) => pc(new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z), c);
const boardG = (L, w, seed = 0, c = 1) => {   // a board with one split end, a paler sawn end and two nail heads
  const s = new THREE.Shape(), h = L / 2, q = w / 2, j = (i) => hash(seed * 7 + i, 3) * .09; s.moveTo(-h, -q); s.lineTo(h - j(1), -q); s.lineTo(h - .1 - j(2), -q * .4); s.lineTo(h + .02 - j(3), -q * .1); s.lineTo(h - .13 - j(4), q * .35); s.lineTo(h - j(5) * .6, q); s.lineTo(-h, q); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }).rotateX(-Math.PI / 2); return merge([pc(g, c), bb(.02, .044, w * .94, -h - .004, .025, 0, c * 1.45), ...[-1, 1].map((k) => bb(.035, .012, .035, -h + .09, .054, k * w * .24, [.32, .36, .44])), bb(L * .5, .006, .012, -.05, .052, w * .12 * (seed % 2 ? 1 : -1), c * .6)]); };
const crateOf = (w, h) => { const p = [bb(w * .88, h * .9, w * .88, 0, h * .47, 0, .42)], n = 3, sh = h / n;   // a nailed crate: dark inside, three boards a side, corner posts, a lid of boards
  for (const [dx, dz, ry] of [[0, 1, 0], [0, -1, 0], [1, 0, Math.PI / 2], [-1, 0, Math.PI / 2]]) for (let i = 0; i < n; i++) p.push(bb(w * .94, sh * .84, .026, dx * w * .46, sh * (i + .5), dz * w * .46, .9 + .16 * ((i * 2 + (dx > 0 ? 1 : 0)) % 3) - .1, ry));
  for (const a of [-1, 1]) for (const b of [-1, 1]) { p.push(bb(w * .15, h * 1.02, w * .15, a * w * .44, h * .51, b * w * .44, 1.12)); }
  for (let i = 0; i < 4; i++) p.push(bb(w * .98, .03, w * .21, 0, h + .012, (i - 1.5) * w * .245, [1.18, 1.02, 1.12, .96][i])); for (const a of [-1, 1]) p.push(bb(w * .1, .024, w * .94, a * w * .34, h + .036, 0, .86)); return merge(p); };
const cartonG = (w, h, d) => merge([bb(w, h, d, 0, h / 2, 0, [1.5, 1.42, 1.3]), bb(w * .9, .012, d * .9, 0, h + .002, 0, [.55, .5, .45]), bb(w, .012, d * .42, 0, h + .05, d * .62, [1.7, 1.6, 1.45], 0, .5), bb(w, .012, d * .42, 0, h + .05, -d * .62, [1.6, 1.5, 1.38], 0, -.5), bb(.05, h * .55, .006, 0, h * .7, d / 2 + .003, [1.9, 1.8, 1.5]), bb(w * .3, h * .22, .006, w * .24, h * .3, d / 2 + .003, [2.1, 2.1, 2.1])]);
const rubbleG = merge([   // a heap of car parts and scrap: an engine block with its pipes, a bent door, a wheel, a beam, broken stones underneath
  pc(dode(.24, 0).scale(1.5, .4, 1.15).translate(0, .05, 0), .8), pc(dode(.13, 0).scale(1.2, .7, 1).translate(.34, .06, .2), 1.05), pc(dode(.12, 0).scale(1, .7, 1.2).translate(-.34, .05, -.2), .95),
  bb(.26, .19, .2, -.06, .2, -.06, [.72, .78, .86], .4), ...[-1, 0, 1].map((k) => pc(new THREE.CylinderGeometry(.026, .026, .1, 8).translate(k * .075, .33, 0).rotateY(.4).translate(-.06, 0, -.06), [1.05, 1.1, 1.2])), pc(new THREE.TorusGeometry(.09, .022, 6, 12, Math.PI).rotateY(.4).translate(-.14, .2, .08), [.95, .6, .42]),
  bb(.42, .3, .035, .2, .17, .13, [1.35, .62, .46], .5, -.75), bb(.26, .1, .04, .2, .245, .1, [.35, .45, .52], .5, -.75), bb(.09, .02, .05, .3, .17, .17, [1.4, 1.4, 1.4], .5, -.75),
  pc(new THREE.TorusGeometry(.115, .045, 8, 16).rotateX(1.25).rotateZ(.3).translate(-.27, .13, .18), [.32, .31, .3]), pc(new THREE.CylinderGeometry(.07, .07, .05, 12).rotateZ(.3).rotateX(-.3).translate(-.27, .13, .18), [1.2, 1.2, 1.2]),
  bb(.62, .045, .06, .02, .3, -.2, [1.05, .66, .46], -.5, 0, .28), pc(new THREE.CylinderGeometry(.024, .024, .46, 8).rotateZ(1.2).rotateY(.9).translate(.1, .22, -.12), [1.15, 1.2, 1.25])]);
const crateG = crateOf(.38, .34);
let forest = [], forestKey = '';
function inst(geo, list, colorFn, th) {
  const im = new THREE.InstancedMesh(geo, matDetail(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad, vertexColors: !!geo.attributes.color }), true), Math.max(1, list.length)), m = new THREE.Matrix4();
  im.count = list.length;
  list.forEach(([x, z, s, r], i) => { m.compose(new THREE.Vector3(x, groundH(x, z), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r * 6, 0)), new THREE.Vector3(s, s * (.9 + r * .25), s)); im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(colorFn(r))); });
  im.castShadow = true; im.receiveShadow = true; scene.add(im); addHull(im, th); return im;
}
const tuftG = merge([0, 1, 2, 3, 4].map((i) => new THREE.ConeGeometry(.035, .3 + (i % 3) * .07, 3, 1, true).translate(0, .15, 0).rotateZ((i - 2) * .22).rotateY(i * 1.3).translate(Math.cos(i * 2.4) * .06, 0, Math.sin(i * 2.4) * .06)));
const bushG = merge([lump(.3, 1, .1).scale(1, .95, 1).translate(0, .2, 0), lump(.22, 2, .1).scale(1, .75, 1).translate(.24, .14, .08), lump(.2, 3, .1).scale(1, .7, 1).translate(-.2, .13, -.1)]);
const bushCoreG = merge(BUSH.map(([x, y, z, r], i) => lump(r * .7, i + 1, .1).translate(x, y, z)));
const bushesOf = (list, pal) => { const c = (r) => pal[(r * 5) | 0]; return LOOK2 ? [instSway(bushCoreG, list, (r) => '#' + new THREE.Color(c(r)).multiplyScalar(.62).getHexString(), .012, -.1, .5), instSway(bushCardsG, list, c, 0, -.1, .5, LEAF_TEX)] : [instD(bushG, list, c, true)]; };
const plankG = boardG(.92, .15, 1);
const planksG = merge([boardG(.98, .15, 2, 1.06), boardG(.85, .15, 3, .86).rotateY(.18).translate(.05, .052, .2), boardG(.7, .13, 4, 1.2).rotateY(-.3 + Math.PI).translate(-.1, .004, -.24)]);
const smallCrateG = merge([crateOf(.33, .28), cartonG(.25, .19, .2).rotateY(.5).translate(.37, 0, .12)]);
const barrelG = merge([pc(cyl(.148, .148, .42, 20).translate(0, .21, 0), 1), ...[.015, .15, .28, .412].map((y, i) => pc(new THREE.TorusGeometry(.15, i % 3 ? .009 : .013, 6, 24).rotateX(Math.PI / 2).translate(0, y, 0), i % 3 ? .82 : 1.25)), pc(new THREE.CircleGeometry(.136, 22).rotateX(-Math.PI / 2).translate(0, .4215, 0), .62), pc(new THREE.CylinderGeometry(.026, .026, .02, 10).translate(.075, .43, .03), 1.5), pc(new THREE.CylinderGeometry(.1495, .1495, .1, 20, 1, true, .4, 1.5).translate(0, .215, 0), [1.55, 1.5, 1.35]), pc(new THREE.CylinderGeometry(.1492, .1492, .16, 16, 1, true, 3.6, .7).translate(0, .1, 0), [1.15, .62, .4])]);
const tyreG = merge([pc(new THREE.TorusGeometry(.17, .068, 10, 28).rotateX(Math.PI / 2).translate(0, .07, 0), 1, .5), ...Array.from({ length: 22 }, (_, i) => bb(.016, .1, .026, .232, .07, 0, .66).rotateY(i / 22 * Math.PI * 2)), pc(new THREE.TorusGeometry(.115, .012, 6, 24).rotateX(Math.PI / 2).translate(0, .115, 0), 1.9), pc(new THREE.CircleGeometry(.11, 20).rotateX(-Math.PI / 2).translate(0, .012, 0), [1.6, 1.2, .8])]);
/* V3D.22 chopped trees: a stump; marked trees: an orange ribbon round the trunk */
const mossy = (g) => { const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal, a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) {   /* a rock: pale worn top, darker foot, a little moss on the shady side */
  const x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = N.getY(i), l = .72 + .34 * Math.min(1, Math.max(0, y / .5)) + .16 * Math.max(0, u), m = Math.max(0, Math.min(1, (Math.sin(x * 9 + 1) + Math.sin(z * 11 + y * 7) - .55) * 1.6)) * Math.max(0, u * .8 + .2) * (N.getX(i) < .35 ? 1 : .2); a[i * 3] = l * (1 - .34 * m); a[i * 3 + 1] = l * (1 - .04 * m); a[i * 3 + 2] = l * (1 - .52 * m); } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; };
const rockG = merge([mossy((LOOK2 ? lump(.42, 4, .2) : dode(.42, 0)).scale(1.25, .8, 1).translate(0, .2, 0)), mossy(dode(.13, 0).scale(1.2, .7, 1).translate(-.42, .05, .26)), mossy(dode(.09, 0).scale(1.1, .7, 1).translate(-.2, .04, .46))]), rockG2 = mossy((LOOK2 ? lump(.26, 5, .2) : dode(.26, 0)).scale(1, .9, 1.2).translate(.38, .14, .2)), rubbleFlatG = merge([dode(.16, 0).scale(1.3, .4, 1).translate(0, .04, 0), dode(.12, 0).scale(1, .4, 1.2).translate(.22, .03, .12), dode(.1, 0).scale(1.2, .4, 1).translate(-.18, .03, -.1)]);
const binG = merge([bb(.62, .56, .42, 0, .34, 0, 1), bb(.655, .05, .455, 0, .09, 0, .6), bb(.655, .035, .455, 0, .6, 0, .8), bb(.44, .1, .02, 0, .5, .212, .22), bb(.48, .025, .05, 0, .445, .225, 1.35), bb(.3, .19, .012, -.08, .29, .212, [2.6, 2.4, 2.1]), bb(.2, .025, .016, -.08, .33, .215, .7), bb(.14, .025, .016, -.08, .28, .215, .7), bb(.05, .09, .03, .24, .29, .215, .45), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => bb(.07, .08, .07, a * .24, .04, b * .15, .35))), bb(.014, .4, .3, .312, .34, 0, .86), bb(.014, .4, .3, -.312, .34, 0, .86)]), binLidG = new THREE.BoxGeometry(.66, .06, .46).translate(0, .65, 0), binLidOpenG = new THREE.BoxGeometry(.66, .06, .46).rotateX(-1.1).translate(0, .82, -.3);   // V3D.25 clothes bins
const stumpG = merge([pc(cyl(.15, .19, .26, 14).translate(0, .13, 0), 1), ...[0, 1, 2, 3, 4].map((i) => pc(new THREE.ConeGeometry(.055, .24, 5).rotateZ(-1.25).translate(.2, .035, 0).rotateY(i * 1.26 + (i % 2) * .3), .86)), ...Array.from({ length: 9 }, (_, i) => bb(.012, .22, .03, .172, .13, 0, i % 2 ? .62 : 1.3, 0, 0, .15).rotateY(i * .7))]), stumpTopG = merge([pc(cyl(.135, .135, .03, 14).translate(0, .275, 0), 1), ...[.045, .085, .118].map((q) => pc(new THREE.RingGeometry(q - .007, q, 18).rotateX(-Math.PI / 2).translate(0, .2915, 0), .62))]), ribbonG = cyl(.16, .16, .1, 10).translate(0, .42, 0), flagG = merge([cyl(.02, .02, .9, 5).translate(0, .45, 0), new THREE.BoxGeometry(.28, .17, .015).translate(.15, .8, 0)]);
const pebbleG = merge([new THREE.OctahedronGeometry(.07, 0).scale(1.2, .55, 1).translate(0, .03, 0), new THREE.OctahedronGeometry(.05, 0).scale(1, .55, 1.2).translate(.11, .02, .05)]);
function instD(geo, list, colorFn, shadow) {   // small scatter: no outline, one draw call each
  const im = new THREE.InstancedMesh(geo, matDetail(new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad, vertexColors: !!geo.attributes.color }), true), Math.max(1, list.length)), m = new THREE.Matrix4();
  im.count = list.length;
  list.forEach(([x, z, s, r], i) => { m.compose(new THREE.Vector3(x, groundH(x, z), z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r * 9, 0)), new THREE.Vector3(s, s * (.8 + r * .4), s)); im.setMatrixAt(i, m); im.setColorAt(i, new THREE.Color(colorFn(r))); });
  im.castShadow = !!shadow; im.receiveShadow = true; scene.add(im); return im;
}
function buildForest() {
  const W = G.world, wr = G.wreckSpots(), key = groundKey + '|' + G.FARM_SALV.length + '|' + W.buildings.length + '|' + W.walls.size + '|' + wr.length + '|' + season() + '|' + (G.nodeVer ? G.nodeVer() : 0) + '|' + (G.S.sites || []).length + '|' + (G.S.stageOpen ? 1 : 0) + '|' + (G.S.posts || []).filter((p) => p.op).map((p) => p.x + ',' + p.y + p.op.s).join(' ');
  if (key === forestKey) return false; forestKey = key;
  for (const o of forest) { scene.remove(o); } forest = [];
  const pines = [], rounds = [], rubble = [], crates = [];
  const blocked = (x, y) => G.Wd.buildingAt(W, x, y) || G.opClear(x, y) || G.Wd.wallAt(W, x, y) || G.Wd.isRoad(W, x, y) || (G.Wd.farmIsOn() && ((G.Wd.farmAt(x, y) && G.Wd.farmAt(x, y) !== 'field') || (x >= 24 && x <= 25 && y >= 8) || G.Wd.farmShoulder(x, y)));
  const stumps = [], marks = [];   // marks: orange ribbons (trees) / flags (rocks, wrecks)
  for (const [x, y] of G.TREE_SPOTS) { const st = G.treeState ? G.treeState(x, y) : (blocked(x, y) ? null : 'tree'); if (!st) continue; const r = hash(x, y), t = [(x + .5) * T, (y + .5) * T, .8 + r * .5, r];
    if (st === 'stump') { stumps.push([t[0], t[1], 1.2 + r * .4, r]); continue; } (r < .55 ? pines : rounds).push(t); if (st === 'marked') marks.push(t); }
  for (let y = -PAD + 1; y < G.ROWS + PAD - 1; y++) for (let x = -PAD + 1; x < G.COLS + PAD - 1; x++) {
    const out = Math.max(-x, x - G.COLS + 1, -y, y - G.ROWS + 1); if (out < 1) continue; if (y >= G.ROWS && x >= 22 && x <= 27 && G.Wd.farmIsOn()) continue;   // the county road runs on off the map
    const r = hash(x * 7 + 3, y * 5 + 1); if (r > Math.min(.55, .12 + out * .06)) continue;
    const q = hash(x, y * 3); (q < .55 ? pines : rounds).push([(x + hash(x, y + 9)) * T, (y + hash(x + 9, y)) * T, .75 + q * .6, q]);
  }
  const rocks = [], rubbleE = [];
  for (const [x, y] of [...wr, ...(G.CAR_SPOTS || [])]) { const st = G.nodeState ? G.nodeState(x, y) : (blocked(x, y) ? null : 'full'); if (!st) continue; const t = [(x + .5) * T, (y + .5) * T, 1 + hash(x, y) * .6, hash(y, x)]; if (st === 'empty') rubbleE.push([t[0], t[1], .7, t[3]]); else { rubble.push(t); if (st === 'marked') marks.push([t[0], t[1], 1.6, 0]); } }
  const bins = [], binsE = [];
  for (const [x, y] of G.BIN_SPOTS || []) { const st = G.nodeState(x, y); if (!st) continue; const r = hash(x * 5, y * 3), t = [(x + .5) * T, (y + .5) * T, 1, r]; if (st === 'empty') binsE.push(t); else { bins.push(t); if (st === 'marked') marks.push([t[0], t[1], 1.6, 0]); } }
  for (const [x, y] of G.ROCK_SPOTS || []) { const st = G.nodeState(x, y); if (!st) continue; const r = hash(x * 3, y * 7), t = [(x + .5) * T, (y + .5) * T, 1.2 + r * .5, r]; if (st === 'empty') rubbleE.push([t[0], t[1], 1, r]); else { rocks.push(t); if (st === 'marked') marks.push([t[0], t[1], 1.9, 0]); } }
  const piles = [];   // 3D.436 the farm's loose boards (wood) and old machines (scrap): stripped once, they stay as flat rubble
  for (const [x, y, k] of G.FARM_SALV || []) { const st = G.nodeState(x, y); if (!st) continue; const t = [(x + .5) * T, (y + .5) * T, 1.5, hash(x, y)]; if (st === 'empty') rubbleE.push([t[0], t[1], .9, t[3]]); else { (k === 'plank' ? piles : rubble).push(t); if (st === 'marked') marks.push([t[0], t[1], 1.7, 0]); } }
  for (const [x, y] of G.CRATE_SPOTS) if (!blocked(x, y)) crates.push([(x + .5) * T, (y + .5) * T, 1, hash(x, y)]);
  const tufts = [], bushes = [], pebbles = [], planks = [], junk = [], barrels = [], tyres = [], lone = [], B = G.Wd.BUILD;
  for (let y = -PAD + 1; y < G.ROWS + PAD - 1; y++) for (let x = -PAD + 1; x < G.COLS + PAD - 1; x++) {   // V3D.5: grass tufts, autumn bushes, pebbles
    if (G.Wd.isRoad(W, x, y)) {   // short grass along the road's open sides
      const lv = roadLv(), n = [1, 2, 4][lv - 1];
      for (const [i, dx, dy] of [[0, 1, 0], [1, -1, 0], [2, 0, 1], [3, 0, -1]]) { if (G.Wd.isRoad(W, x + dx, y + dy) || blocked(x + dx, y + dy)) continue;
        for (let k = 0; k < n; k++) { const r = hash(x * 19 + i * 5 + k * 7, y * 23 + k * 11), o = hash(x * 3 + k * 13, y * 29 + i * 17), u = hash(x * 31 + k, y * 7 + i + k * 3); if (r > (lv === 1 ? .6 : lv === 2 ? .7 : .62)) continue;
          const c = ROAD_W + .02 + .1 * o, s = u - .5; tufts.push([(x + .5 + dx * c + dy * s) * T, (y + .5 + dy * c + dx * s) * T, lv === 3 ? .4 + .25 * o : .55 + .4 * o, r]); } } }
    if (blocked(x, y)) continue;
    const inB = x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1, h1 = hash(x * 13 + 5, y * 7 + 2), h2 = hash(x * 3 + 11, y * 17 + 4), h3 = hash(x * 29 + 1, y * 11 + 9);
    const at = (a, b) => [(x + a) * T, (y + b) * T];
    const rg = inB && regrow(x, y);
    const nt = inB ? (rg ? (h1 < .7 ? 2 : 1) : h1 < .1 ? 1 : 0) : (h1 < .55 ? 2 : h1 < .85 ? 1 : 0);
    if (inB && !rg) {   // V3D.6: survivor clutter on the town dirt
      const h4 = hash(x * 41 + 7, y * 23 + 5);
      if (h4 < .09) planks.push([...at(.2 + .6 * h2, .2 + .6 * h3), 1, h1]);
      else if (h4 < .14) junk.push([...at(.25 + .5 * h3, .25 + .5 * h1), 1, h2]);
      else if (h4 < .175) barrels.push([...at(.3 + .4 * h1, .3 + .4 * h2), 1 + h3 * .15, h3]);
      else if (h4 < .205) tyres.push([...at(.3 + .4 * h2, .3 + .4 * h1), 1, h1]);
      else if (h4 < .26) lone.push([...at(.2 + .6 * h1, .2 + .6 * h3), 1, h2]);
    }
    for (let k = 0; k < nt; k++) { const a = hash(x + k * 31, y - k * 7), b = hash(x - k * 5, y + k * 19); tufts.push([...at(.1 + .8 * a, .1 + .8 * b), 1.1 + a * .9, b]); }
    if (!inB && h2 < .10) bushes.push([...at(.2 + .6 * h3, .2 + .6 * h1), 1 + h2 * 6, h3]);
    if (h3 < (inB ? .3 : .12)) pebbles.push([...at(.15 + .7 * h2, .15 + .7 * h1), 1.5 + h1 * 1.4, h2]);
  }
  for (const t of [...planks, ...junk, ...barrels, ...tyres, ...lone]) t[2] *= 1.45;   // sized against the survivors
  forest.push(instD(planksG, planks, (r) => ['#8a6a44', '#7a6248', '#9a7a52', '#6e5a44'][(r * 4) | 0], true));
  forest.push(instD(planksG, piles.map((t) => [t[0], t[1], 2.2, t[3]]), (r) => ['#8a6a44', '#9a7a52', '#6e5a44'][(r * 3) | 0], true)); forest.push(instD(planksG, piles.map((t) => [t[0] + .15, t[1] - .1, 1.8, t[3] + .3]), () => '#7a6248'));
  forest.push(instD(plankG, lone, (r) => ['#8a6a44', '#9a7a52', '#7a6248'][(r * 3) | 0]));
  forest.push(instD(smallCrateG, junk, (r) => ['#9a6d3e', '#8a6038', '#a57a48'][(r * 3) | 0], true));
  forest.push(instD(barrelG, barrels, (r) => ['#5a6e7a', '#7a4a32', '#6a6e58'][(r * 3) | 0], true));
  forest.push(instD(tyreG, tyres, () => '#2e2c2a', true));
  const SP = SEASON_PAL[season()];
  { const t = instD(tuftG, tufts, (r) => SP.tuft[(r * 4) | 0]); t.userData.noInk = true; forest.push(t); }   // grass tufts are too thin to ink
  forest.push(...bushesOf(bushes, SP.bush));
  { const t = instD(pebbleG, pebbles, (r) => ['#8c8478', '#9a9080', '#7c7468'][(r * 3) | 0]); t.userData.noInk = true; forest.push(t); }
  for (const t of [...pines, ...rounds]) t[2] *= 1.35;   // V3D.5: bigger trees for the 2.4-unit tiles (mockup proportions)
  const dead = rounds.filter((t) => hash(t[0] * 3.1, t[1] * 7.7) < .2), leafy = rounds.filter((t) => !dead.includes(t));
  { const pt = instSway(pineTrunkG, pines, () => '#5a3b23', .03, 0, .8); if (LOOK2) { pt.userData.noInk = true; pt.children.forEach((h) => { h.visible = false; h.userData.hull = false; }); } forest.push(pt); }   /* look study: no trunk lines through the needles */
  const PINE = ['#3d7048', '#386a44', '#447a4e', '#33613f', '#4a7f50'], CROWN = SP.crown;
  const dk = (c) => '#' + new THREE.Color(c).multiplyScalar(.7).getHexString();
  { const pc = instSway(pineCoreG, pines, (r) => LOOK2 ? dk(dk(PINE[(r * 5) | 0])) : dk(PINE[(r * 5) | 0]), LOOK2 ? 0.0001 : .03, .3, 2.7); if (LOOK2) { pc.userData.noInk = true; pc.children.forEach((h) => { h.visible = false; h.userData.hull = false; }); } forest.push(pc); }   /* look study: the pine's inner cones get no ink, so the tiers stop showing as lines */
  forest.push(instSway(pineCardsG, pines, (r) => PINE[(r * 5) | 0], 0, .3, 2.7, NEEDLE_TEX));
  forest.push(instSway(trunkG, leafy, () => '#5a3b23', .03, 0, 1.4));
  forest.push(instSway(crownCoreG, leafy, (r) => dk(CROWN[(r * 6) | 0]), .03, 1.0, 2.5));
  forest.push(instSway(crownCardsG, leafy, (r) => CROWN[(r * 6) | 0], 0, 1.0, 2.6, LEAF_TEX));
  forest.push(instSway(deadG, dead, (r) => ['#5e4a3a', '#6a5544', '#54443a'][(r * 3) | 0], .03, 0, 2.0));
  forest.push(instD(stumpG, stumps, () => '#6a4a30', true)); forest.push(instD(stumpTopG, stumps, () => '#d9b07a'));
  { const tr = marks.filter((t) => pines.includes(t) || rounds.includes(t)), fl = marks.filter((t) => !tr.includes(t)); const rb = tr.map((t) => [t[0], t[1], t[2] * 1.35 * (pines.includes(t) ? .8 : 1.05), 0]); forest.push(instD(ribbonG, rb, () => '#ff7a2e')); forest.push(instD(flagG, fl.map((t) => [t[0] + .35, t[1] - .2, 1, 0]), () => '#ff7a2e')); }
  forest.push(instD(rockG, rocks, (r) => ['#8c8478', '#9a9080', '#7c7468'][(r * 3) | 0], true)); forest.push(instD(rockG2, rocks, (r) => ['#a39b8e', '#8f887c'][(r * 2) | 0], true));
  forest.push(instD(rubbleFlatG, rubbleE, () => '#7a7266'));
  forest.push(instD(binG, bins, (r) => ['#3f7a5a', '#4a6a8a', '#7a5a3a'][(r * 3) | 0], true)); forest.push(instD(binLidG, bins, () => '#2e4a3a')); forest.push(instD(binG, binsE, () => '#5a5a52', true)); forest.push(instD(binLidOpenG, binsE, () => '#3a3a34'));
  forest.push(inst(rubbleG, rubble, (r) => r < .5 ? '#6f675c' : '#7a6a58', .025));
  forest.push(inst(crateG, crates, () => '#9a6d3e', .025));
  cullKey = ''; return true;
}
/* owner 18 Dec ("super laggy"): the trees, bushes, grass and junk of the whole map were drawn every frame, on screen or not.
   Each scatter keeps its full list and shows only the ones near the view; the list is redone when the camera moves a few steps. */
let cullKey = ''; const _cs = new THREE.Sphere();
function cullForest() {
  const k = Math.round(cam.position.x / 3) + ',' + Math.round(cam.position.z / 3) + ',' + cam.zoom.toFixed(2) + ',' + cam.right.toFixed(1) + ',' + cam.top.toFixed(1);
  if (k === cullKey) return false; cullKey = k; let ch = false;
  for (const im of arena && arena.inst ? forest.concat(arena.inst) : forest) {   /* a stronghold's or camp's own trees and grass too: all of its forest was drawn all the time */
    if (!im || !im.isInstancedMesh) continue; let F = im.userData.full;
    if (!F) { if (im.count < 40) continue; if (!im.geometry.boundingSphere) im.geometry.computeBoundingSphere(); const bs = im.geometry.boundingSphere;
      F = im.userData.full = { m: im.instanceMatrix.array.slice(0, im.count * 16), c: im.instanceColor ? im.instanceColor.array.slice(0, im.count * 3) : null, n: im.count, cy: bs.center.y, r: bs.radius };
      if (!im.boundingSphere) im.computeBoundingSphere(); }
    const M = F.m, C = F.c, dm = im.instanceMatrix.array, dc = im.instanceColor && im.instanceColor.array; let n = 0;
    for (let i = 0; i < F.n; i++) { const o = i * 16, sc = Math.hypot(M[o], M[o + 1], M[o + 2]) || 1;
      _cs.center.set(M[o + 12], M[o + 13] + F.cy * sc, M[o + 14]); _cs.radius = F.r * sc * 1.3 + 4;
      if (!_fr.intersectsSphere(_cs)) continue;
      if (n !== i) { for (let j = 0; j < 16; j++) dm[n * 16 + j] = M[o + j]; if (C) { dc[n * 3] = C[i * 3]; dc[n * 3 + 1] = C[i * 3 + 1]; dc[n * 3 + 2] = C[i * 3 + 2]; } }
      n++; }
    { ch = ch || n !== im.count; im.count = n; im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; for (const h of im.children) if (h.isInstancedMesh) h.count = n; }
  }
  return ch;
}

// ---------------------------------------------------------------- 3D.76 traps (outside the wall ring; a spent trap lies flat and dull)
const LOG_Y = 1.78;   /* the height of the bar the Swinging Log hangs from */
function logBody(P, q, ropes) {   // the log itself, hanging 1 below the bar (q: x, y from the bar, z, rx, rz)
  P.put(cyl(.19, .2, 1.3, 12), '#8a5a34', q(0, -1, 0, 0, Math.PI / 2)); for (const k of [-1, 1]) { P.put(cyl(.175, .175, .03, 12), '#d8b684', q(k * .66, -1, 0, 0, Math.PI / 2)); P.put(cyl(.205, .205, .07, 12), '#5f666e', q(k * .42, -1, 0, 0, Math.PI / 2)); }
  for (let i = -2; i <= 2; i++) for (const m of [-1, 1]) P.put(new THREE.ConeGeometry(.045, .24, 6), '#e6cfa0', q(i * .22, -1, m * .28, m * Math.PI / 2));
  if (ropes) for (const k of [-1, 1]) P.put(cyl(.02, .02, 1.0, 5), '#c9b48a', q(k * .42, -.5, 0));
}
function trapTurn(t) {   /* owner, 24 Dec: the Spike Strip "is very angled, shouldn't it be parallel to the tile grid": traps lie along the grid, across the way in: along the side of town they are on */
  const B = G.Wd && G.Wd.BUILD; if (!B) return 0; const out = (v, a, b) => Math.max(a - v, v - b), dx = out(t.x, B.x0, B.x1), dy = out(t.y, B.y0, B.y1); return dx > dy ? Math.PI / 2 : 0; }
function trapPiece(P, t, cx, cz, y0, swing) {   // 3D.103 one trap (also used for the Build menu picture); swing: a live Swinging Log's log is drawn apart (buildTraps)
  const s = ['spikes', 'wire', 'trench', 'log'].includes(t.type) ? trapTurn(t) : hash(t.x, t.y), live = t.ch > 0;
  if (t.type === 'spikes') {   // a plank with a row of stakes
    P.put(box(1.2, .08, .34), '#6f4a2c', M4(cx, y0 + .04, cz, s));
    for (let k = -2; k <= 2; k++) { const h = live ? .45 + hash(t.x + k, t.y) * .12 : .12; P.put(new THREE.ConeGeometry(.06, h, 5), live ? '#c9a46a' : '#7a6650', M4(cx + Math.cos(s) * k * .22, y0 + .08 + h / 2, cz - Math.sin(s) * k * .22, 0, live ? .25 : 1.2)); }
  } else if (t.type === 'wire') {   // two stakes and a coil between them
    const q = (x, y, ry = 0) => M4(cx, y0, cz, s).multiply(M4(x, y, 0, ry)); for (const k of [-1, 1]) P.put(cyl(.04, .05, .7, 5), '#6a4528', q(k * .5, .35));
    if (live) for (let k = -2; k <= 2; k++) P.put(new THREE.TorusGeometry(.17, .015, 4, 10), '#9aa0a6', q(k * .18, .3, Math.PI / 2));
    else P.put(new THREE.TorusGeometry(.2, .015, 4, 10), '#7d7466', M4(cx, y0 + .03, cz, 0, Math.PI / 2));
  } else if (t.type === 'trench') {   // 3D.104 Fire Trench: a dark ditch of brush, glowing when armed
    P.put(box(1.4, .05, .5), '#3a2a1e', M4(cx, y0 + .02, cz, s)); for (let k = -2; k <= 2; k++) P.put(new THREE.ConeGeometry(.12, .22, 5), live ? '#8a5a2a' : '#4a3a2a', M4(cx + Math.cos(s) * k * .26, y0 + .1, cz - Math.sin(s) * k * .26));
    if (live) P.put(box(1.3, .02, .3), '#a8401a', M4(cx, y0 + .06, cz, s));
  } else if (t.type === 'mine') {   // 3D.104 Land Mine: a buried disc with a pressure cap
    P.put(cyl(.24, .26, .06, 12), live ? '#5f6b3e' : '#4a4038', M4(cx, y0 + .03, cz)); if (live) P.put(cyl(.06, .06, .05, 8), '#c8a040', M4(cx, y0 + .08, cz)); else P.put(dode(.25, 0).scale(1.4, .3, 1.2), '#3a3028', M4(cx, y0 + .02, cz));
  } else if (t.type === 'lure') {   // a pole with a bell and hanging cans
    P.put(cyl(.05, .06, 1.4, 6), '#6a4528', M4(cx, y0 + .7, cz)); P.put(box(.5, .05, .05), '#6a4528', M4(cx, y0 + 1.35, cz, s));
    P.put(new THREE.ConeGeometry(.13, .2, 8), live ? '#d8b04a' : '#7a6a4a', M4(cx, y0 + 1.2, cz));
    for (const k of [-1, 1]) P.put(cyl(.06, .06, .14, 8), live ? '#b8bec4' : '#6f6a62', M4(cx + Math.cos(s) * k * .22, y0 + 1.15, cz - Math.sin(s) * k * .22));
   } else if (t.type === 'decoy') {   // Scarecrow: a survivor's old shirt on a cross of sticks, a sack for a head; in rags it hangs on the bare pole
    const q = (x, y, z, ry = 0, rx = 0, rz = 0) => M4(cx, y0, cz, .5).multiply(M4(x, y, z, ry, rx, rz)), WD = '#6a4528', SK = '#d9c08a';
    P.put(cyl(.05, .06, live ? 1.45 : 1.0, 6), WD, q(0, live ? .72 : .5, 0, 0, 0, live ? 0 : .22)); P.put(dode(.2, 0).scale(1.4, .5, 1.4), '#7a5a3a', q(0, .05, 0));
    if (live) {
      P.put(cyl(.035, .035, 1.3, 6), WD, q(0, 1.0, 0, 0, 0, Math.PI / 2 + .06)); P.put(box(.46, .56, .24), '#a4453a', q(0, .86, 0)); P.put(box(.47, .1, .25), '#d8a83e', q(0, .84, 0));
      for (const k of [-1, 1]) { P.put(box(.34, .17, .18), '#a4453a', q(k * .37, 1.01, 0, 0, 0, k * -.1)); for (let i = -1; i <= 1; i++) P.put(new THREE.ConeGeometry(.03, .2, 4), '#e0c46a', q(k * .62, .97 + i * .03, i * .05, 0, 0, k * -1.5 + i * .3)); }
      P.put(box(.42, .3, .2), '#4a5f80', q(0, .48, 0)); for (let i = -2; i <= 2; i++) P.put(new THREE.ConeGeometry(.035, .2, 4), '#e0c46a', q(i * .08, .3, 0, 0, Math.PI, i * .12));
      P.put(new THREE.SphereGeometry(.19, 12, 9), SK, q(0, 1.32, 0)); for (const k of [-1, 1]) P.put(box(.055, .055, .03), '#2e2622', q(k * .07, 1.36, .18, 0, 0, .7)); P.put(box(.16, .025, .03), '#2e2622', q(0, 1.25, .18, 0, 0, .08));
      P.put(cyl(.3, .33, .035, 14), '#8a6a3a', q(0, 1.44, 0, 0, .06)); P.put(cyl(.14, .19, .2, 12), '#94733f', q(0, 1.54, 0, 0, .06)); P.put(cyl(.185, .195, .05, 12), '#a4453a', q(0, 1.47, 0, 0, .06));
    } else { P.put(box(.5, .05, .4), '#7d3a32', q(.3, .05, .2, .5)); P.put(new THREE.SphereGeometry(.16, 10, 7).scale(1, .6, 1), '#b8a274', q(-.4, .1, .3)); for (let i = 0; i < 6; i++) P.put(box(.26, .02, .03), '#c9ae5c', q(-.3 + i * .13, .03, -.2 + (i % 3) * .2, i * 1.1)); }
  } else if (t.type === 'log') {   // Swinging Log: an A-frame with a big log on ropes (logBody, which swings); spent, the log lies on the ground
    const q = (x, y, z, ry = 0, rx = 0, rz = 0) => M4(cx, y0, cz, s).multiply(M4(x, y, z, ry, rx, rz)), WD = '#6a4528';
    for (const k of [-1, 1]) for (const m of [-1, 1]) P.put(cyl(.05, .065, 1.95, 6), WD, q(k * .85, .92, m * .3, 0, m * -.32));
    P.put(cyl(.055, .055, 1.95, 7), '#7a5230', q(0, LOG_Y, 0, 0, 0, Math.PI / 2)); for (const k of [-1, 1]) P.put(cyl(.1, .1, .16, 8), '#c9b48a', q(k * .85, LOG_Y, 0, 0, 0, Math.PI / 2));
    if (!live) { logBody(P, (x, y, z, rx = 0, rz = 0) => q(x, y + .19 + 1, z + .3, 0, rx, rz), false); for (const k of [-1, 1]) P.put(cyl(.02, .02, .45, 5), '#a8946c', q(k * .42, 1.57, 0)); }
    else if (!swing) logBody(P, (x, y, z, rx = 0, rz = 0) => q(x, y + LOG_Y, z, 0, rx, rz), true);
  }
}
let trapGroup = null, trapKey = '', logList = [];
function buildTraps() {
  const W = G.world, list = W.traps ? [...W.traps.values()] : [];
  const key = list.map((t) => `${t.x},${t.y},${t.type},${t.ch > 0 ? 1 : 0}`).join(';');
  if (key === trapKey) return false; trapKey = key;
  if (trapGroup) { scene.remove(trapGroup); freeTree(trapGroup); }
  trapGroup = new THREE.Group(); scene.add(trapGroup);
  const P = new Parts();
  logList = []; for (const t of list) { const cx = (t.x + .5) * T, cz = (t.y + .5) * T, y0 = groundH(cx, cz); trapPiece(P, t, cx, cz, y0, true); if (t.type !== 'log' || !(t.ch > 0)) continue;
    const g = new THREE.Group(), L = new Parts(); logBody(L, (x, y, z, rx = 0, rz = 0) => M4(x, y, z, 0, rx, rz), true); L.build(g, .02); g.position.set(cx, y0 + LOG_Y, cz); g.rotation.order = 'YXZ'; g.rotation.y = trapTurn(t); trapGroup.add(g); logList.push({ t, g, n: t.swings || 0, at: -1e9 }); }
  P.build(trapGroup, .02, true, 24);
  return true;
}
const LOG_SW = { len: 2.4, wide: 1.25, turn: 5.2 };   /* seconds until it hangs still, radians, swings a second x 2 pi */
function swingLogs(now) {   /* every frame: a log that has just struck swings out and settles; true while one moves */
  let on = false; for (const o of logList) { const n = o.t.swings || 0; if (n !== o.n) { o.n = n; o.at = now; } const s = (now - o.at) / 1000, k = s >= 0 && s < LOG_SW.len ? 1 - s / LOG_SW.len : 0, a = k ? Math.sin(s * LOG_SW.turn) * LOG_SW.wide * k * k : 0; if (o.g.rotation.x !== a) { o.g.rotation.x = a; on = true; } }
  return on; }
// ---------------------------------------------------------------- 3D.101 the broken-down highway along the north-east edge
// Two cracked asphalt lanes the width of the map with a ramp down towards the town: potholes where the asphalt is gone, a faded
// yellow centre line, broken edge lines, concrete barriers (some knocked over) and a bent road sign. The cars on it are salvage nodes.
let hwyGroup = null;
function buildHighway() {
  if (hwyGroup || !G.Wd.HWY) return false; hwyGroup = new THREE.Group(); scene.add(hwyGroup);
  const P = new Parts(), Y = G.Wd.HWY_Y, at = (x, y) => G.Wd.hwyAt(x, y);
  for (const [k, st] of G.Wd.HWY) {
    const [x, y] = k.split(',').map(Number), cx = (x + .5) * T, cz = (y + .5) * T, r = hash(x * 3 + 1, y * 5 + 2);
    if (st === 'hole') {   // asphalt gone: a few broken slabs tilted at the edges of the hole
      for (let i = 0; i < 3; i++) { const a = hash(x + i, y * 7) * 6.28, d = .7 + hash(x * 2 + i, y) * .3; P.put(box(.5 + hash(i, x) * .4, .05, .35 + hash(y, i) * .3), '#4a4845', M4(cx + Math.cos(a) * d, .03, cz + Math.sin(a) * d, a, (hash(x, i) - .5) * .25, (hash(i, y) - .5) * .25)); }
      continue;
    }
    P.put(box(T, .04, T), r < .5 ? '#4f4d4a' : '#55524e', M4(cx, .02, cz));
    if (st === 'crack') for (let i = 0; i < 3; i++) { const a = hash(x * 7 + i, y * 3) * 3.14; P.put(box(.05, .012, .7 + hash(i, x * 3) * .9), '#2c2a28', M4(cx + (hash(x + i, y + 9) - .5) * 1.2, .045, cz + (hash(x + 9, y + i) - .5) * 1.2, a)); }
  }
  for (let x = 0; x < G.COLS; x++) {   // faded yellow dashes between the lanes, white edge lines with gaps
    if (at(x, Y) !== 'hole' && at(x, Y + 1) !== 'hole' && x % 2 === 0) P.put(box(1.2, .012, .1), '#c9a640', M4((x + .5) * T, .045, (Y + 1) * T));
    for (const [z, yy] of [[Y * T + .18, Y], [(Y + 2) * T - .18, Y + 1]]) if (at(x, yy) !== 'hole' && hash(x, yy * 11) > .3) P.put(box(T * .9, .012, .07), '#bdb8ac', M4((x + .5) * T, .045, z));
  }
  for (let x = 0; x < G.COLS; x += 2) {   // jersey barriers along the outer edge; some knocked over, some missing
    const r = hash(x * 13, 77); if (r < .3) continue; const fell = r > .82, z = Y * T - .3;
    P.put(box(1.7, .5, .3), '#bab5aa', M4((x + 1) * T, fell ? .15 : .25, z + (fell ? .25 : 0), (hash(x, 5) - .5) * .3, fell ? 1.4 : 0));
    if (!fell) P.put(box(1.7, .12, .42), '#aaa59a', M4((x + 1) * T, .06, z));
  }
  { const sx = (G.Wd.HWY_RAMP_X + 2.3) * T, sz = (Y + 2.4) * T;   // a bent exit sign by the ramp
    P.put(cyl(.05, .05, 2.2, 6), '#8a8f94', M4(sx, 1.0, sz, 0, 0, .18)); P.put(box(1.3, .7, .05), '#2f6b45', M4(sx + .2, 2.05, sz, .3, 0, .18)); P.put(box(1.1, .08, .06), '#e6e2d6', M4(sx + .2, 2.12, sz + .03, .3, 0, .18)); }
  P.build(hwyGroup, .02, true, 24); return true;
}
// ---------------------------------------------------------------- 3D.436 the farm: county road, mailbox, driveway, farmyard, fields
// Everything is built from Wd.FARM (js/world.js): the two-lane county road with its faded centre line, gravel shoulders, telephone poles and the stop
// sign at the ramp's foot; the mailbox and gravel driveway; the burned farmhouse, the collapsed red barn with its gutter, the windmill over
// the dry well, the shed with a rusted tractor, broken post-and-wire fences, the cold fire pit; and the fields (crop rows gone to seed, round bales).
// Stand-in shapes (toon boxes and cylinders) like the rest of the map until real models come.
let farmGroup = null, farmKey = '';
function stopTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#b8322a'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); } g.closePath(); g.fill();
  g.strokeStyle = '#efe9dc'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54); } g.closePath(); g.stroke();
  g.fillStyle = '#efe9dc'; g.font = 'bold 36px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 64, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function farmHouse(P, F) {   // 3D.542: the burned farmhouse is a 2x2 ruin (about a Camp): scorched footprint, a chimney, a few charred wall stubs, a heap of fallen rafters, no roof
  const h = F.house, cx = (h.x + h.w / 2) * T, cz = (h.y + h.h / 2) * T, W = h.w * T * .86, D = h.h * T * .86, L = (g, c, x, y, z, r = 0, rx = 0, rz = 0) => P.put(g, c, M4(cx, 0, cz).multiply(M4(x, y, z, r, rx, rz))), b = (w, hh, d, c, x, y, z, r, rx, rz) => L(box(w, hh, d), c, x, y, z, r, rx, rz);
  const CH = '#2c2825', CH2 = '#3a342f', SID = '#b7b09f';
  b(W + .9, .05, D + .9, '#2a2622', 0, .03, 0);   // scorched ground
  b(W, .22, D, '#6f6a63', 0, .11, 0); b(W * .94, .03, D * .9, '#1f1c1a', 0, .24, 0);   // the foundation and the burnt floor
  b(W * .62, 1.5, .18, CH, -W * .17, .97, -D / 2 + .09); b(W * .25, .7, .2, CH2, W * .36, .6, -D / 2 + .09); b(W * .22, .9, .2, SID, -W * .3, .7, -D / 2 + .1);   // north wall: a stub with a gap
  b(.18, 1.1, D * .55, CH2, -W / 2 + .09, .8, -D * .12); b(.2, .5, D * .3, CH, W / 2 - .1, .5, D * .2);   // west wall stub, a low piece of the east
  b(W * .3, .45, .18, CH2, -W * .3, .45, D / 2 - .09); b(.16, 1.5, .16, CH, W * .05, .97, D / 2 - .09);   // the front: a low stub and a post of the door
  b(.7, 3.6, .7, '#8a4a3a', W * .3, 2.0, -D * .18); b(.8, .16, .8, '#2a2522', W * .3, 3.85, -D * .18); b(.45, 1.1, .05, '#1f1a18', W * .3, 1.0, -D * .18 + .36);   // the chimney still stands
  L(box(W * .4, .08, D * .3), '#3d342d', -W * .12, .5, .1, .2, .3, .1); L(box(W * .3, .08, D * .25), '#463b33', W * .05, .45, .3, -.3, -.25, -.1);   // two fallen roof boards
  for (let i = 0; i < 4; i++) { const a = hash(i, 91) * 3.1, x = (hash(i * 3, 17) - .5) * W * .7, z = (hash(i, 5) - .5) * D * .6; b(.12, .14, 1.6 + hash(i, 9) * 1.0, i % 3 ? '#1d1a18' : '#2c2622', x, .4 + hash(i, 3) * .4, z, a, (hash(i, 6) - .5) * .7, (hash(i, 8) - .5) * .7); }   // charred rafters
  b(.4, .6, .45, '#5a2f22', -W * .3, .5, D * .22); L(cyl(.24, .26, .5, 8), '#4a4a4c', W * .05, .45, D * .15);   // a rusted stove and a drum
}
function farmBarn(P, F) {   // 3D.544: the barn is a collapsed ruin nobody can shelter in: the front wall still stands with its doors hanging and the gutter on its eave, the roof lies in the rooms, a side wall is down, weeds grow through it
  const k = F.barn, cx = (k.x + k.w / 2) * T, cz = (k.y + k.h / 2) * T + .6, S = .52,   /* 16 Dec (owner: "the barn still look too big compare to the camp"): .72 -> .52 */ M = (x, y, z, r = 0, rx = 0, rz = 0) => M4(cx, 0, cz).multiply(M4(x * S, y * S, z * S, r, rx, rz, 1)), b = (w, h, d, c, x, y, z, r, rx, rz) => P.put(box(w * S, h * S, d * S), c, M(x, y, z, r, rx, rz));
  const RED = '#8f3a30', RED2 = '#7a3128', WHITE = '#cfc7b0', WOOD = '#6a5240', CHAR = '#2f2824', ROT = '#52443a', TIN = '#7d6f66';
  b(6.8, .05, 4.6, '#2c2824', 0, .03, 0);   // the scorched, rotten floor
  b(6.6, .1, 4.2, '#3a2f28', 0, .1, 0.05);
  // the front (south) wall: still standing, a gap where the big doors were, the eave and gutter still on it
  b(2.2, 2.4, .2, RED, -2.25, 1.2, 2.12); b(2.0, 2.0, .2, RED2, 2.3, 1.0, 2.12); b(6.6, .32, .2, RED, 0, 2.5, 2.12, 0, 0, -.012); b(.2, 2.4, .2, WHITE, -1.15, 1.2, 2.12); b(.2, 2.4, .2, WHITE, 1.2, 1.2, 2.12, 0, 0, .04);
  b(1.4, .9, .06, '#3a2a22', -2.25, 1.55, 2.24); b(.8, .6, .06, WOOD, 2.3, 1.45, 2.24); b(.5, 1.0, .06, WOOD, 3.15, 1.4, 2.24, 0, 0, .05);   // bare boards where the paint is gone; the hayloft window is a black hole
  b(6.9, .1, .12, '#8a8f94', 0, 2.75, 2.28, 0, 0, -.02); b(.1, 2.7, .1, '#8a8f94', 3.35, 1.4, 2.3, 0, 0, .03);   // THE GUTTER along the eave, solid, and its downspout
  for (const x of [-3.3, 0, 3.3]) b(.1, .1, .5, '#8a8f94', x, 2.75, 2.1);
  b(.9, 2.2, .08, RED2, -1.0, 1.0, 2.27, .0, 0, .03); b(.8, 1.6, .08, RED, 1.05, .75, 2.33, .7, .12, 0);   // the two door leaves: one hanging by a hinge, one fallen outward off its rail
  b(.08, .1, .8, '#6f7478', -1.05, 2.0, 2.2);
  // a side wall stub (east) and a leaning post; the west side and the back are down
  b(.2, 1.3, 1.7, ROT, 3.3, .75, 1.0); b(.2, .8, 1.0, CHAR, 3.3, .5, -.5); b(.16, 2.1, .16, CHAR, 3.3, 1.1, -1.7, 0, .0, .18); b(.16, 1.2, .16, ROT, -3.3, .7, 1.2, 0, 0, -.2);
  b(2.0, .14, .22, ROT, -.6, .12, -2.0, .1); b(1.4, .14, .2, CHAR, 1.6, .12, -2.1, -.2); b(1.8, .18, .24, ROT, -3.5, .14, -.2, 1.55);   // fallen wall boards on the ground
  // the roof: a sheet still hangs from the front eave to the floor, the rest lies in the rooms
  b(6.5, .1, 2.8, TIN, 0, 1.4, 1.0, 0, -.78, 0); b(3.3, .1, 2.2, '#6a5b52', -1.7, .55, -.5, .2, .28, .22); b(2.6, .1, 2.0, '#74645a', 1.7, .4, -.6, -.3, -.22, -.18); b(1.8, .08, 1.3, '#5a4a40', .2, .8, -1.5, .6, .35, .1);
  for (let i = 0; i < 6; i++) { const x = -2.6 + i * 1.05, r = hash(i, 71); b(.16, .2, 3.4 + r, i % 2 ? CHAR : '#4a3a2e', x, .55 + r * .8, -.1 + (r - .5) * .6, (r - .5) * .5, -.5 - r * .4, (r - .5) * .4); }   // the rafters, down in the rubble
  b(.16, .2, 2.6, ROT, -2.0, 1.6, .9, 0, -.9, .1);   // a rafter still hanging from the front wall
  b(1.0, .5, 1.0, '#4a3a2e', -.4, .3, .5); b(.8, .3, .7, CHAR, 1.3, .2, -.2, .4);   // collapsed beams
  for (const [x, z, h] of [[-2.2, -1.2, .8], [-.3, .0, .6], [1.1, -1.4, .9], [2.3, .6, .7], [-3.0, 1.4, .6], [.3, 1.5, .5], [-1.5, -.2, .7], [3.0, -1.7, .5]]) P.put(new THREE.ConeGeometry(.2 * S * 1.4, h * S * 1.3, 5), hash(x * 7, z * 5) > .5 ? '#6f8a36' : '#7d8a34', M(x, h / 2 + .1, z));   // weeds through the floor
  for (const s2 of [-1, 1]) { P.put(box(.2 * S, .44 * S, .2 * S), '#6a4528', M(1.9 + s2 * .15, .22, 2.65, .25 * s2)); P.put(box(.22 * S, .14 * S, .44 * S), '#4a2e1c', M(1.9 + s2 * .15, .07, 2.77, .25 * s2)); }   // the uncle's boots, just outside the doors
}
function farmWell(P, F) { if (LOOK2) return farmWell2(P, F); const k = F.well, cx = (k.x + .5) * T, cz = (k.y + .5) * T, S = .7;
  P.put(cyl(.62, .66, .5, 10), '#8a857a', M4(cx, .25, cz)); P.put(cyl(.42, .42, .06, 10), '#1c1a18', M4(cx, .5, cz));   // the dry well: a stone ring and a black hole
  P.put(cyl(.07 * S, .5 * S, 5.0 * S, 4), '#8a9499', M4(cx - .45, 2.5 * S, cz)); for (const y of [1.2, 2.4, 3.6]) P.put(box((.9 - y * .15) * S, .05, (.9 - y * .15) * S), '#6f7780', M4(cx - .45, y * S, cz, .785));
  P.put(cyl(.9 * S, .9 * S, .03, 12), '#c9ced0', M4(cx - .45, 5.1 * S, cz + .32, 0, Math.PI / 2)); for (let i = 0; i < 4; i++) P.put(box(1.9 * S, .1, .04), '#9aa3a8', M4(cx - .45, 5.1 * S, cz + .36, 0, 0, i * .785 + .2));   // the wheel; a blade is missing at the top
  P.put(box(.05, .5 * S, .9 * S), '#a33a2e', M4(cx - .45, 5.1 * S, cz - .75 * S)); P.put(box(.05, .05, .6 * S), '#5d6570', M4(cx - .45, 5.1 * S, cz - .1));   // the tail vane
  P.put(box(.06, .06, 1.0), '#6a4528', M4(cx - .45, 1.05, cz, 0, 0, 0)); P.put(cyl(.15, .17, .26, 8), '#5a6e7a', M4(cx + .05, .7, cz + .1));   // a bucket
}

/* LOOK STUDY: the dry well and its windmill, redrawn. The well: a ring of fieldstones two courses high with a mortar cap, boards
   laid half over the hole, a winch frame. The windmill: a steel lattice tower on four splayed legs with cross bracing, a ladder and
   a small platform, an 18-blade wheel in two rims (two blades gone), the gearbox and the red tail vane; its pump rod comes down to a
   pump head with a spout over a wooden trough. */
function farmWell2(P, F) {
  const k = F.well, cx = (k.x + .5) * T, cz = (k.y + .5) * T, ST = ['#8c8478', '#9a9080', '#7c7468', '#a39b8e'];
  for (let c = 0; c < 2; c++) for (let i = 0; i < 14; i++) { const a = (i + c * .5) / 14 * 6.283, h = hash(i, c * 7); P.put(lump(.15 + h * .03, i + c * 20, .18).scale(1.2, .8, 1), ST[(i + c) % 4], M4(cx + Math.cos(a) * .6, .1 + c * .2, cz + Math.sin(a) * .6, -a)); }
  P.put(cyl(.68, .68, .06, 28), '#a8a196', M4(cx, .42, cz)); P.put(cyl(.46, .46, .07, 28), '#151311', M4(cx, .43, cz));
  for (let i = 0; i < 3; i++) P.put(box(1.1, .04, .2), ['#7a6248', '#8a6a44', '#6e5a44'][i], M4(cx + .1, .48 + i * .005, cz - .25 + i * .22, .08 * (i - 1)));
  for (const s of [-1, 1]) P.put(box(.08, 1.2, .08), '#5a4630', M4(cx + s * .62, 1.0, cz - .55)); P.put(cyl(.05, .05, 1.4, 10), '#5a4630', M4(cx, 1.45, cz - .55, 0, 0, Math.PI / 2)); P.put(cyl(.09, .09, .3, 12), '#4a3a28', M4(cx, 1.45, cz - .55, 0, 0, Math.PI / 2));
  // the windmill, standing beside the well
  const wx = cx - 1.25, wz = cz + .3, Ht = 4.6, B = .55, Tp = .14, STL = '#8a949a', STD = '#6f7880', leg = (sx, sz) => { const bx = wx + sx * B, bz = wz + sz * B, tx = wx + sx * Tp, tz = wz + sz * Tp; return [bx, bz, tx, tz]; };
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => leg(a, b));
  const rod = (x0, y0, z0, x1, y1, z1, r, col) => { const v = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), L = v.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
    P.put(cyl(r, r, L, 6), col, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, new THREE.Vector3(1, 1, 1))); };
  for (const [bx, bz, tx, tz] of legs) { rod(bx, 0, bz, tx, Ht, tz, .045, STL); P.put(box(.2, .12, .2), '#8a857a', M4(bx, .06, bz)); }
  const at = (l, y) => { const [bx, bz, tx, tz] = legs[l], u = y / Ht; return [bx + (tx - bx) * u, bz + (tz - bz) * u]; };
  for (let lv = 0; lv < 4; lv++) { const y0 = lv * Ht / 4.4 + .3, y1 = (lv + 1) * Ht / 4.4 + .3; for (let l = 0; l < 4; l++) { const m = (l + 1) % 4, [a0x, a0z] = at(l, y0), [b1x, b1z] = at(m, y1), [a1x, a1z] = at(l, y1), [b0x, b0z] = at(m, y0);
      rod(a0x, y0, a0z, b1x, y1, b1z, .015, STD); rod(b0x, y0, b0z, a1x, y1, a1z, .015, STD); rod(a0x, y0, a0z, b0x, y0, b0z, .022, STL); } }
  for (let i = 0; i < 13; i++) { const y = .3 + i * .3, [ax, az] = at(0, y), [bx2, bz2] = at(1, y); rod(ax + .06, y, az - .02, bx2 - .06, y, bz2 - .02, .012, STD); }   // ladder rungs on one face
  P.put(box(.7, .05, .7), '#6a5238', M4(wx, Ht - .35, wz)); for (const [dx, dz] of [[-.35, 0], [.35, 0], [0, -.35], [0, .35]]) P.put(box(dx ? .03 : .7, .3, dx ? .7 : .03), STD, M4(wx + dx, Ht - .18, wz + dz));
  const hy = Ht + .25, hz = wz + .28; P.put(box(.36, .26, .5), '#5d6570', M4(wx, hy, wz)); P.put(cyl(.1, .1, .14, 14), '#4a5058', M4(wx, hy, hz, 0, Math.PI / 2));
  const R0 = .32, R1 = 1.05; P.put(new THREE.TorusGeometry(R1, .022, 6, 40), STL, M4(wx, hy, hz + .05)); P.put(new THREE.TorusGeometry(R0 + .25, .018, 6, 32), STL, M4(wx, hy, hz + .05));
  for (let i = 0; i < 18; i++) { if (i === 2 || i === 9) continue; const a = i / 18 * 6.283, r = (R0 + R1) / 2; P.put(box(R1 - R0, .022, .2), '#c9ced0', M4(wx + Math.cos(a) * r, hy + Math.sin(a) * r, hz + .05, 0, .35, a).multiply(new THREE.Matrix4())); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .2; rod(wx, hy, hz, wx + Math.cos(a) * R1, hy + Math.sin(a) * R1, hz + .05, .012, STD); }
  P.put(box(.04, .04, 1.3), STD, M4(wx, hy, wz - .7)); P.put(box(.03, .62, .9), '#a33a2e', M4(wx, hy + .05, wz - 1.25)); P.put(box(.032, .08, .7), '#f2ead8', M4(wx, hy + .05, wz - 1.25));
  rod(wx, hy - .15, wz, wx, .9, wz, .02, '#4a5058');   // pump rod
  P.put(cyl(.09, .11, .7, 12), '#5d6570', M4(wx, .55, wz)); P.put(cyl(.035, .035, .45, 8), '#5d6570', M4(wx + .22, .78, wz, 0, 0, Math.PI / 2 - .25));
  P.put(box(1.1, .28, .42), '#6a4a2e', M4(wx + .75, .16, wz + .05)); P.put(box(1.0, .04, .34), '#2a3a40', M4(wx + .75, .27, wz + .05));
}
function farmFence(P, pts, seed) {   // a broken post-and-wire fence: posts every ~1.3 units, some gone or leaning, the wire sagging and missing in places
  for (let s = 0; s + 1 < pts.length; s++) { const [x0, y0] = pts[s], [x1, y1] = pts[s + 1], len = Math.hypot(x1 - x0, y1 - y0) * T, n = Math.max(1, Math.round(len / 1.3)), ax = (x1 - x0) * T / n, az = (y1 - y0) * T / n, yaw = Math.atan2(-(y1 - y0), x1 - x0), alive = [];
    for (let i = 0; i <= n; i++) { const r = hash(seed + s * 13 + i, seed * 7 + i * 3), x = x0 * T + ax * i, z = y0 * T + az * i, gone = r < .14; alive.push(!gone);
      if (!gone) P.put(cyl(.05, .065, 1.15, 5), '#6a5a48', M4(x, .55, z, 0, r > .85 ? .25 : 0, r > .8 ? .22 : 0)); }
    for (let i = 0; i < n; i++) { if (!alive[i] || !alive[i + 1]) { if (hash(seed + i, s + 4) < .5) continue; }
      for (const [y, h] of [[.95, 1], [.55, .9]]) { if (hash(seed * 3 + i, s * 5 + y * 10) < .22) continue; const sag = hash(i, s + 8) * .18; P.put(box(len / n, .018, .018), '#3a3836', M4(x0 * T + ax * (i + .5), y * h - sag, y0 * T + az * (i + .5), yaw, 0, (hash(i, 2) - .5) * .2)); } } }
}

/* LOOK STUDY: crops gone to seed, as plants: corn stalks with drooping dry leaves and a cob, wheat in clumps of stalks with heavy heads,
   and weeds as low leafy lumps (in place of the cones) */
function cropPlant(Q, crop, x, z, h0) {
  if (crop === 'corn') { const ht = .9 + h0 * .5, lean = (h0 - .5) * .25, col = h0 > .55 ? '#cdb35c' : '#b09a50';
    Q.put(cyl(.022, .035, ht, 6), '#b8a45c', M4(x, ht / 2, z, 0, 0, lean));
    for (let i = 0; i < 4; i++) { const y = ht * (.3 + i * .17), a = i * 2.2 + h0 * 6; Q.put(box(.4, .012, .07), col, M4(x + Math.cos(a) * .17 - lean * y, y - .06, z - Math.sin(a) * .17, a, 0, -.5)); }
    if (h0 > .45) Q.put(cyl(.035, .045, .2, 8), '#c9b06a', M4(x + .05, ht * .55, z, 0, 0, .35));
    Q.put(box(.012, .2, .012), '#c9a84c', M4(x - lean * ht, ht + .08, z)); }
  else if (crop === 'wheat') { for (let i = 0; i < 6; i++) { const a = i * 1.05 + h0 * 5, r = .05 + (i % 3) * .03, ht = .45 + hash(i, h0 * 9) * .25, lx = Math.cos(a) * .18, lz = Math.sin(a) * .18;
      Q.put(cyl(.008, .01, ht, 4), '#b39440', M4(x + Math.cos(a) * r, ht / 2, z + Math.sin(a) * r, 0, lz, -lx)); Q.put(box(.035, .12, .035), h0 > .5 ? '#d4b257' : '#c3a04a', M4(x + Math.cos(a) * r - lx * ht * .9, ht + .02, z + Math.sin(a) * r + lz * ht * .9, a, lz * 1.6, -lx * 1.6)); } }
  else { const s = .14 + h0 * .12; Q.put(lump(s, h0 * 9, .25).scale(1.3, .7, 1.1), h0 > .6 ? '#7a8a3a' : h0 > .25 ? '#5f7a34' : '#6e7432', M4(x, s * .45, z));
    if (h0 > .7) Q.put(cyl(.01, .012, .5, 4), '#8a8f3e', M4(x + .05, .3, z, 0, .2, .2)); }
}
let farmUn = null;
function farmUnder(Wd, W, B) {   /* the field tiles a building stands on: all the farm needs to know about the town's buildings */
  const id = landKey() + ',' + B.x0 + ',' + B.y0 + ',' + B.x1 + ',' + B.y1; if (farmUn && farmUn.id === id) return farmUn.s; const l = [];
  Wd.FARM.fields.forEach((f, i) => { for (const q of W.buildings) for (let y = Math.max(f.y, q.y); y < Math.min(f.y + f.h, q.y + q.h); y++) for (let x = Math.max(f.x, q.x); x < Math.min(f.x + f.w, q.x + q.w); x++) if (!(x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1)) l.push(i + ':' + x + ':' + y); });
  farmUn = { id, s: l.sort().join(' ') }; return farmUn.s;
}
function buildFarm() {
  const Wd = G.Wd, on = Wd.farmIsOn(), W = G.world, B = Wd.BUILD, hq = W.buildings.some((b) => b.type === 'hq' && !b.cut);
  const cutPit = !!(G.S.cut && G.S.cut.props && G.S.cut.props.pit);   /* 16 Dec: while the opening shows its own fire pit there, the farm's cold one stays hidden */
  const key = on ? [B.x0, B.y0, B.x1, B.y1, hq ? 1 : 0, season(), cutPit ? 1 : 0, farmUnder(Wd, W, B)].join(',') : 'off';
  if (key === farmKey) return false; farmKey = key;
  if (farmGroup) { scene.remove(farmGroup); freeTree(farmGroup); farmGroup = null; }
  if (!on) return true;
  const F = Wd.FARM; farmGroup = new THREE.Group(); farmGroup.name = 'farm'; scene.add(farmGroup);
  const P = new Parts(), PF = new Parts();   // P: outlined things; PF: flat ground bits (no outline)
  const isRoad = (x, y) => Wd.farmAt(x, y) === 'road' || (x >= F.road.ns.x0 && x <= F.road.ns.x1 && y >= F.road.ns.y0), ROWS_X = G.ROWS + 5;
  // ---- the county road: worn asphalt, gravel shoulders, a faded yellow line, cracks and weeds
  const tiles = []; for (let y = F.road.feeder.y0; y <= ROWS_X; y++) for (let x = F.road.feeder.x0; x <= F.road.feeder.x1; x++) if (isRoad(x, y) && !(y >= G.ROWS && (x < F.road.ns.x0 || x > F.road.ns.x1))) tiles.push([x, y]);
  for (const [x, y] of tiles) { const cx = (x + .5) * T, cz = (y + .5) * T, r = hash(x * 3 + 7, y * 5 + 1);
    PF.put(box(T, .04, T), r < .3 ? '#5b5954' : r < .65 ? '#55534e' : '#605e58', M4(cx, .02, cz));
    if (r > .75) for (let i = 0; i < 1; i++) { const a = hash(x * 7 + i, y * 3) * 3.14; PF.put(box(.035, .012, .5 + hash(i, x * 3 + y) * .8), '#403e3a', M4(cx + (hash(x + i, y + 9) - .5) * 1.4, .045, cz + (hash(x + 9, y + i) - .5) * 1.4, a)); }
    if (r < .05) PF.put(box(.8 + r * 4, .012, .6), '#47453f', M4(cx + (r - .05) * 6, .045, cz + .3, r * 20));   // a patched pothole
    // gravel shoulders on the open sides, weeds in them
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (isRoad(nx, ny) || Wd.hwyAt(nx, ny)) continue;
      const sw = dx ? .6 : T, sd = dx ? T : .6;
      if (LOOK2) { const n = 3, along = dx ? [0, 1] : [1, 0];   /* a concrete curb in short lengths (rounded top, chipped, one now and then broken and tipped), a gutter line, gravel beyond */
        for (let i = 0; i < n; i++) { const h1 = hash(x * 11 + i + dx * 3, y * 13 + dy * 5 + i), t = (i + .5) / n - .5, L = T / n - .04, px = cx + dx * (T / 2 + .1) + along[0] * t * T, pz = cz + dy * (T / 2 + .1) + along[1] * t * T;
          if (h1 < .07) { PF.put(lump(.09, h1 * 99, .3), '#a8a49a', M4(px + .2, .05, pz + .1)); continue; }
          const tip = h1 > .93 ? .35 : 0, col = h1 < .4 ? '#b5b1a6' : h1 < .75 ? '#a9a59a' : '#c0bcb0';
          P.put(new RoundedBoxGeometry(dx ? .2 : L, .2, dx ? L : .2, 2, .05), col, M4(px, .1 - tip * .1, pz, (h1 - .5) * .04, dy ? tip : 0, dx ? tip : 0));
          if (h1 > .6 && h1 < .7) P.put(box(dx ? .21 : .12, .06, dx ? .12 : .21), '#8a867c', M4(px + along[0] * .1, .17, pz + along[1] * .1)); }
        PF.put(box(dx ? .08 : T, .012, dx ? T : .08), '#3e3c38', M4(cx + dx * (T / 2 - .06), .045, cz + dy * (T / 2 - .06)));
        PF.put(box(sw, .02, sd), hash(x + nx, y + ny) < .5 ? '#8e8676' : '#857d6e', M4(cx + dx * (T / 2 + .5), .01, cz + dy * (T / 2 + .5)));
        for (let i = 0; i < 7; i++) { const a = hash(x * 3 + i, y + dx * 9 + dy * 4), b2 = hash(y * 7 + i, x + dy * 9); PF.put(dode(.04 + a * .04, 0), ['#9a9488', '#7e786c', '#b0aa9c'][i % 3], M4(cx + dx * (T / 2 + .35 + a * .45) + along[0] * (b2 - .5) * T, .03, cz + dy * (T / 2 + .35 + a * .45) + along[1] * (b2 - .5) * T)); }
      } else PF.put(box(sw, .03, sd), hash(x + nx, y + ny) < .5 ? '#a39a86' : '#968d7a', M4(cx + dx * (T / 2 + .3), .015, cz + dy * (T / 2 + .3)));
      if (hash(x * 5 + dx, y * 7 + dy) < .35) PF.put(new THREE.ConeGeometry(.1, .32, 4), '#7d8a34', M4(cx + dx * (T / 2 + .2) + (hash(x, y) - .5) * .6 * (dy ? 1 : 0), .16, cz + dy * (T / 2 + .2) + (hash(y, x) - .5) * .6 * (dx ? 1 : 0))); }
  }
  // lane lines: dashed faded yellow along the middle (between the road's two tiles), faded white edge lines
  { const fy = F.road.feeder; for (let x = fy.x0; x <= F.road.ns.x0; x++) if (x % 2 === 0 && hash(x, 41) > .15) PF.put(box(1.2, .012, .1), '#bda24a', M4((x + .5) * T, .047, (fy.y0 + 1) * T));
    const ns = F.road.ns; for (let y = fy.y1; y <= ROWS_X; y++) { if (y % 2 === 0 && hash(y, 43) > .15) PF.put(box(.1, .012, 1.2), '#bda24a', M4((ns.x0 + 1) * T, .047, (y + .5) * T));
      for (const x of [ns.x0 * T + .2, (ns.x1 + 1) * T - .2]) if (hash(y * 3, x) > .3) PF.put(box(.07, .012, T * .9), '#b4afa2', M4(x, .047, (y + .5) * T)); }
    for (let x = fy.x0 + 2; x < ns.x0; x++) if (hash(x, 47) > .3) PF.put(box(T * .9, .012, .07), '#b4afa2', M4((x + .5) * T, .047, fy.y0 * T + .2)); }
  // ---- the driveway: 16 Dec (owner: "there is a lot of concrete pad"): two worn dirt wheel ruts with grass between, no paving; the farmyard is bare packed earth (the ground itself)
  { const d = F.drive, cz = (d.y0 + .5) * T; for (let x = d.x0; x <= d.x1 + 1; x++) { const cx = (x + .5) * T, r = hash(x * 5, 3);
      for (const o of [-.55, .55]) PF.put(box(T * 1.02, .02, .42), r < .5 ? '#8f7650' : '#86704c', M4(cx, .012, cz + o + (hash(x, 7) - .5) * .08));
      for (let i = 0; i < 2; i++) PF.put(dode(.06, 0), '#8c8474', M4(cx + (hash(x + i, 8) - .5) * 2, .05, cz + (hash(i, x) > .5 ? .55 : -.55)));
      if (hash(x, 21) < .6) PF.put(new THREE.ConeGeometry(.1, .3, 4), '#8a9040', M4(cx + hash(x, 3) * 1.4 - .7, .15, cz + (hash(x, 5) - .5) * .3)); } }
  // ---- the buildings
  farmHouse(P, F); farmBarn(P, F); farmWell(P, F);
  // ---- the cold fire pit (the Camp is built over it)
  if (!hq && !cutPit) { const px = (F.pit.x + 1) * T, pz = (F.pit.y + 1) * T; PF.put(cyl(.75, .75, .03, 12), '#2a2622', M4(px, .03, pz)); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .2; P.put(dode(.2 + hash(i, 4) * .06, 0), '#8c8478', M4(px + Math.cos(a) * .72, .12, pz + Math.sin(a) * .72, a)); }
    P.put(cyl(.06, .08, .7, 5), '#2a2420', M4(px, .1, pz, .5, 0, 1.3)); P.put(cyl(.06, .08, .6, 5), '#332a24', M4(px + .1, .1, pz - .1, 2.1, 0, 1.4)); P.put(cyl(.13, .15, .2, 8), '#3a3a3c', M4(px + 1.15, .1, pz + .4)); }
  // ---- the mailbox and the stop sign
  { const m = F.mailbox, mx = m.x * T, mz = m.y * T; P.put(cyl(.05, .06, 1.15, 5), '#6a5238', M4(mx, .57, mz, 0, 0, .06)); P.put(box(.7, .08, .1), '#6a5238', M4(mx, .95, mz));
    P.put(box(.62, .24, .3), '#4a5058', M4(mx, 1.15, mz)); P.put(cyl(.15, .15, .62, 8, 1, false), '#4a5058', M4(mx, 1.27, mz, 0, 0, Math.PI / 2)); P.put(box(.05, .28, .04), '#b8322a', M4(mx + .27, 1.34, mz + .17)); P.put(box(.1, .06, .05), '#b8322a', M4(mx + .27, 1.5, mz + .17)); }
  { const s = F.stop, sx = s.x * T, sz = s.y * T; P.put(cyl(.045, .05, 2.3, 6), '#7d8388', M4(sx, 1.15, sz));
    for (const f of [1, -1]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: stopTexture(), side: THREE.FrontSide, alphaTest: .5 })); sg.position.set(sx, 2.3, sz + f * .068); sg.rotation.y = f > 0 ? 0 : Math.PI; farmGroup.add(sg); }
    P.put(cyl(.47, .47, .12, 8), '#8a8f94', M4(sx, 2.3, sz, Math.PI / 8, Math.PI / 2));   /* 25 Dec: the plate is thick enough to cover the pole; the picture has no black corners */ }
  // ---- the telephone poles and wires
  { const ps = F.poles, top = (p) => [p[0] * T, p[1] * T]; for (const p of ps) { const [x, z] = top(p); P.put(cyl(.09, .13, 5.2, 6), '#5a4630', M4(x, 2.6, z, 0, 0, (hash(p[0], p[1]) - .5) * .06)); P.put(box(1.5, .09, .12), '#4a3a28', M4(x, 4.75, z)); P.put(box(1.1, .08, .11), '#4a3a28', M4(x, 4.25, z));
      for (const dx of [-.65, 0, .65]) P.put(cyl(.04, .04, .14, 6), '#cfd6d4', M4(x + dx, 4.88, z)); }
    for (let i = 0; i + 1 < ps.length; i++) { const [x0, z0] = top(ps[i]), [x1, z1] = top(ps[i + 1]), n = 5, len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(-(z1 - z0), x1 - x0);
      for (const o of [-.6, 0, .6]) { const off = ((z1 - z0) !== 0 && Math.abs(z1 - z0) > Math.abs(x1 - x0)) ? [o, 0] : [0, o]; for (let k = 0; k < n; k++) { const u0 = k / n, u1 = (k + 1) / n, sag = (u) => 4.9 - Math.sin(u * Math.PI) * .45, ya = sag(u0), yb = sag(u1), dy = yb - ya, sl = Math.hypot(len / n, dy);
          P.put(box(sl, .02, .02), '#222426', M4(x0 + (x1 - x0) * (u0 + u1) / 2 + off[0], (ya + yb) / 2, z0 + (z1 - z0) * (u0 + u1) / 2 + off[1], yaw, 0, Math.atan2(dy, len / n))); } } } }
  // ---- the fences, the hay bales
  farmFence(P, [[1.5, 5.6], [1.5, 9.2], [2.6, 12.2]], 3); farmFence(P, [[17.6, 5.1], [17.6, 7.9]], 9); farmFence(P, [[6.2, 10.2], [6.2, 11.9]], 21);
  { const bale = (x, z, ry = 0, up = 0) => { P.put(cyl(.6, .6, 1.0, 12), up ? '#a8903c' : '#c4a34c', M4(x, .6, z, ry, 0, Math.PI / 2)); P.put(cyl(.605, .605, .02, 12), '#8a7430', M4(x, .6, z, ry, 0, Math.PI / 2)); };
    for (const [x, y, r] of F.bales) bale(x * T, y * T, r, hash(x, y) > .6 ? 1 : 0); }
  P.build(farmGroup, .02, true, 24); PF.build(farmGroup, 0, false, 24);
  // ---- the fields: square plots in a grid, crop rows gone to seed. They stop at the town's edge as the territory grows.
  { const Q = new Parts(), inTown = (x, y) => x >= B.x0 - 0 && x <= B.x1 && y >= B.y0 && y <= B.y1;
    F.fields.forEach((f, fi) => { const soil = f.crop === 'corn' ? '#7a6540' : f.crop === 'wheat' ? '#80693f' : '#72683d';
      for (let yy = f.y; yy < f.y + f.h; yy++) for (let xx = f.x; xx < f.x + f.w; xx++) { if (inTown(xx, yy) || W.buildings.some((q) => xx >= q.x && xx < q.x + q.w && yy >= q.y && yy < q.y + q.h)) continue;
        const cx = (xx + .5) * T, cz = (yy + .5) * T; Q.put(box(T * 1.0, .03, T * 1.0), soil, M4(cx, .012, cz));
        for (let r = 0; r < 3; r++) { const z = cz - T / 3 + r * T / 3; if (LOOK2) { Q.put(new THREE.BoxGeometry(T, .035, .46), '#77623f', M4(cx, .03, z)); Q.put(new THREE.BoxGeometry(T, .012, .14), '#4e3d28', M4(cx, .02, z + T / 6)); } else Q.put(box(T, .08, .5), '#6a5538', M4(cx, .06, z));   // the ridge
          for (let j = 0; j < 4; j++) { const h0 = hash(xx * 13 + r * 5 + j, yy * 7 + fi * 3 + r); if (h0 < (f.crop === 'wheat' ? .62 : f.crop === 'weeds' ? .45 : .58)) continue; const x = cx - T / 2 + (j + .5) * T / 4 + (h0 - .5) * .3;
            if (LOOK2) { cropPlant(Q, f.crop, x, z + (h0 - .5) * .2, h0); continue; }
            if (f.crop === 'corn') { const ht = .5 + h0 * .4; Q.put(new THREE.ConeGeometry(.2, ht, 5), h0 > .55 ? '#b8a050' : '#9c8a45', M4(x, ht / 2 + .08, z + (h0 - .5) * .2, 0, (h0 - .5) * .5, (h0 - .5) * .5)); if (h0 > .5) Q.put(box(.08, .3, .08), '#8a7436', M4(x + .05, ht * .6, z, 0, 0, .3)); }
            else if (f.crop === 'wheat') { const ht = .35 + h0 * .25; Q.put(new THREE.ConeGeometry(.17, ht, 4), h0 > .5 ? '#c9a84c' : '#b39440', M4(x, ht / 2 + .08, z, h0 * 6, (h0 - .5) * .4)); }
            else { const ht = .3 + h0 * .6; Q.put(new THREE.ConeGeometry(.24, ht, 5), h0 > .6 ? '#8a8f3e' : h0 > .25 ? '#6f8a36' : '#7a7a32', M4(x, ht / 2 + .08, z + (h0 - .5) * .3, h0 * 6, (h0 - .5) * .5, (h0 - .5) * .4)); } } } } });
    Q.build(farmGroup, 0, false, 24); }
  return true;
}

// ---------------------------------------------------------------- 3D.100 guard posts (owner: the old flat pixel sprite looked terrible)
// A low sandbag nest open at the back, a sloped canvas lean-to over it, an ammo crate, a lantern and a flag on a pole coloured by the watch
// (blue night, gold day, red both). Low detail, same toon parts as the traps.
/* The Outpost (owner, 22 Dec: the Governor's wall in The Walking Dead): a timber deck on posts behind one piece of a Stone Wall or Electric
   Fence, a ladder up the back, and a breastwork over the wall: scrap sheet metal and tyres with a gap to shoot through. Everything is laid out
   along the wall line (u) and in towards the town (n). side: which way the town is. */
const OP_DECK = 1.05;
const opKind = (op) => { const e = G.Wd.edgeAt(G.world, op.s, op.x, op.y); return e ? e.type : 'metal'; };
function outpostPiece(P, op, y0, col, kind = 'metal') {
  const v = op.s === 'v', x0 = (v ? op.x : op.x + .5) * T, z0 = (v ? op.y + .5 : op.y) * T, sd = op.side, ry = v ? Math.PI / 2 : 0, h = hash(op.x * 5 + 1, op.y * 3 + (v ? 2 : 0));
  const put = (g, c, u, y, n, rx = 0, rz = 0, ty = 0) => P.put(g, c, M4(v ? x0 + n * sd : x0 + u, y0 + y, v ? z0 + u : z0 + n * sd, ry + ty, rx, rz));
  const D = OP_DECK, L = T * .98, N0 = .16, N1 = 1.12, nm = (N0 + N1) / 2;
  for (const u of [-L / 2 + .08, L / 2 - .08]) { for (const n of [N0 + .08, N1 - .06]) put(box(.12, D + .4, .12), '#5a3b23', u, D / 2 - .2, n);   /* the walls stand at height 0 whatever the ground does, so the deck does too; the legs go on down */ put(box(.08, .08, N1 - N0), '#6f4a2c', u, D - .13, nm); }   /* four legs and the bearers */
  const bl = Math.hypot(L - .16, D - .3), ba = Math.atan2(D - .3, L - .16); for (const k of [-1, 1]) put(box(bl, .07, .05), '#6f4a2c', 0, D / 2 - .05, N1 - .06 + k * .03, 0, k * ba);   /* the cross brace on the back */
  for (let i = 0; i < 5; i++) put(box(L, .06, (N1 - N0) / 5 - .015), i % 2 ? '#a0744a' : '#8f653e', (hash(i, h * 9) - .5) * .05, D, N0 + (i + .5) * (N1 - N0) / 5);   /* the deck */
  for (const u of [-L / 2 + .06, L / 2 - .06]) put(box(.08, .62, .08), '#5a3b23', u, D + .31, N1 - .05);   /* the back rail, open where the ladder comes up */
  put(box(L * .52, .07, .06), '#6f4a2c', -L * .24, D + .58, N1 - .05); put(box(L * .52, .06, .05), '#6f4a2c', -L * .24, D + .32, N1 - .05);
  const lu = L * .27; for (const k of [-.17, .17]) put(box(.06, D + .5, .06), '#7a5232', lu + k, (D + .3) / 2, N1 + .17); for (let i = 0; i < 5; i++) put(box(.36, .05, .05), '#8a6038', lu, .18 + i * .24, N1 + .17);   /* the ladder */
  const wire = kind === 'efence', top = wire ? 1.42 : 1.58, bn = wire ? N0 + .06 : .02;   /* the breastwork stands on the wall's cap; an Electric Fence has none, so the platform gets a boarded front of its own, just inside the wires */
  if (wire) { for (const u of [-L / 2 + .08, 0, L / 2 - .08]) put(box(.1, top - D + .1, .1), '#5a3b23', u, (top + D) / 2 - .03, bn); for (let i = 0; i < 2; i++) put(box(L, .15, .05), i ? '#a0744a' : '#8f653e', 0, D + .13 + i * .17, bn - .05); put(box(L, .06, .3), '#6f4a2c', 0, top - .02, bn); }
  for (const [u, w, hh, c] of [[-L * .36, L * .27, .42, '#8b9298'], [L * .37, L * .25, .36, '#a4643c']]) { put(box(w, hh, .05), c, u, top + hh / 2, bn, 0, (h - .5) * .05); for (let i = 0; i < 4; i++) put(box(.03, hh * .96, .07), c === '#8b9298' ? '#737a80' : '#8a5030', u - w / 2 + (i + .5) * w / 4, top + hh / 2, bn, 0, (h - .5) * .05); }   /* two sheets of scrap metal */
  for (let i = 0; i < 2; i++) put(new THREE.TorusGeometry(.17, .075, 7, 12), '#2f3033', -L * .1 + i * .4, top + .1, bn, Math.PI / 2);   /* tyres on the wall in the shooting gap */
  put(box(.3, .2, .22), '#5f6b3e', -L * .33, D + .13, N1 - .24, 0, 0, .2); put(box(.31, .04, .23), '#4a5430', -L * .33, D + .24, N1 - .24, 0, 0, .2);   /* the ammo box */
  put(cyl(.03, .035, 1.35, 6), '#5a3c22', -L / 2 + .06, D + .68, N1 - .05); put(box(.44, .27, .02), col, -L / 2 + .3, D + 1.2, N1 - .05, 0, -.04);   /* the flag: blue night, gold day, red both, as on a guard post */
  put(cyl(.055, .065, .13, 8), '#3a3a36', L / 2 - .06, D + .7, N1 - .05); put(new THREE.SphereGeometry(.05, 8, 6), '#ffd27a', L / 2 - .06, D + .66, N1 - .05);   /* the lantern */
}
function outpostFallen(P, op, y0) {   /* the wall under it broke: a heap of boards */
  const v = op.s === 'v', x0 = (v ? op.x : op.x + .5) * T, z0 = (v ? op.y + .5 : op.y) * T, h = hash(op.x, op.y);
  for (let i = 0; i < 7; i++) { const a = hash(i * 3 + op.x, op.y + i) * 6.28, u = (hash(i, op.x) - .5) * 1.3, n = (.35 + hash(i + 4, op.y) * .7) * op.side; P.put(box(.9 + h * .3, .06, .15), i % 2 ? '#a0744a' : '#6f4a2c', M4(v ? x0 + n : x0 + u, y0 + .06 + i * .035, v ? z0 + u : z0 + n, a, 0, (hash(i, 7) - .5) * .25)); }
}
function postPiece(P, p, cx, cz, y0, bagG) {   // 3D.103 one guard post (also the Build menu picture)
  const r = .78, N = 11;
  for (let i = 0; i < N; i++) {   // a horseshoe of sandbags, two rows, open towards the back (north)
    const a = Math.PI * (.12 + 1.76 * i / (N - 1)), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, ry = -a + Math.PI / 2;
    for (let row = 0; row < 2; row++) { const o = row ? .5 / N * Math.PI : 0, aa = a + o * (i < N - 1 ? 1 : 0); P.put(bagG, row ? '#b9a06a' : '#a68d58', M4(cx + Math.cos(aa) * (r - row * .03), y0 + .11 + row * .19, cz + Math.sin(aa) * (r - row * .03), ry, 0, 0, .42, .2, .24)); }
  }
  for (const [dx, dz, h] of [[-.78, -.62, 1.5], [.78, -.62, 1.5], [-.78, .48, 1.12], [.78, .48, 1.12]]) P.put(cyl(.045, .055, h, 6), '#6f4a2c', M4(cx + dx, y0 + h / 2, cz + dz));
  P.put(box(1.86, .035, 1.3), '#c8b48a', M4(cx, y0 + 1.33, cz - .07, 0, .33));   // the canvas roof, sloping down to the front
  P.put(box(1.7, .05, .06), '#8a6a44', M4(cx, y0 + 1.5, cz - .62)); P.put(box(1.7, .05, .06), '#8a6a44', M4(cx, y0 + 1.12, cz + .48));
  P.put(box(.36, .24, .24), '#5f6b3e', M4(cx + .35, y0 + .12, cz - .3, .3)); P.put(box(.37, .04, .25), '#4a5430', M4(cx + .35, y0 + .25, cz - .3, .3));   // ammo crate
  P.put(cyl(.035, .045, 2.3, 6), '#5a3c22', M4(cx - .78, y0 + 1.15, cz - .62));   // flag pole
  P.put(box(.62, .38, .02), POST_COL[p.sched] || POST_COL.night, M4(cx - .45, y0 + 2.02, cz - .62, 0, 0, -.05));
  P.put(cyl(.06, .07, .13, 8), '#3a3a36', M4(cx + .7, y0 + .98, cz + .48)); P.put(new THREE.SphereGeometry(.05, 8, 6), '#ffd27a', M4(cx + .7, y0 + .92, cz + .48));   // lantern
}
let postGroup = null, postKey = '';
const POST_COL = { night: '#4f7fd0', day: '#e8b73a', all: '#d0503c' };
function buildPosts() {
  const list = G.S.posts || [], key = list.map((p) => `${p.x},${p.y},${p.sched}${p.op ? p.op.s + p.op.side + (G.opLive(p) ? opKind(p.op) : 0) : ''}`).join(';');
  if (key === postKey) return false; postKey = key;
  if (postGroup) { scene.remove(postGroup); freeTree(postGroup); } postGroup = new THREE.Group(); scene.add(postGroup);
  const P = new Parts(), bagG = new THREE.SphereGeometry(.5, 8, 5);
  for (const p of list) { const cx = (p.x + .5) * T, cz = (p.y + .5) * T; if (p.op) { if (G.opLive(p)) outpostPiece(P, p.op, 0, POST_COL[p.sched] || POST_COL.night, opKind(p.op)); else outpostFallen(P, p.op, groundH(cx, cz)); continue; } postPiece(P, p, cx, cz, groundH(cx, cz), bagG); }
  P.build(postGroup, .02, true, 24); return true;
}
// ---------------------------------------------------------------- walls
/* Electric Fence (owner, 22 Dec: "can we add some graphic to show the electric wall better?"): white insulators on every wire, a yellow
   stripe and a glass lamp on each post, and a yellow warning sign on every third piece. The current itself is efLive, below. */
const EF_WIRES = [.35, .7, 1.05, 1.4], EF_LAMP = 1.76, efBox = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const EF_BOLT = [[.05, .27], [-.14, -.04], [-.02, -.04], [-.06, -.25], [.14, .07], [.02, .07]];
const efTri = (r) => new THREE.CylinderGeometry(r, r, .03, 3).rotateX(Math.PI / 2).rotateZ(Math.PI);   /* a triangle standing on its flat side */
function efSign(P0, x, z, ry) {   /* P.fine: thin parts that get no ink outline (it would paint wires and the sign's bolt solid black) */
  const P = P0.fine || P0;
  const nx = Math.sin(ry), nz = Math.cos(ry), tri = efTri(1); tri.computeBoundingBox(); const up = tri.boundingBox.max.y > .9 ? 0 : Math.PI;
  P.put(efTri(.6), '#1d1f22', M4(x, .95, z, ry, 0, up));
  for (const k of [1, -1]) { P.put(efTri(.47), '#ffc91f', M4(x + nx * .012 * k, .95, z + nz * .012 * k, ry, 0, up));
    P.put(new THREE.ShapeGeometry(new THREE.Shape(EF_BOLT.map(([u, v]) => new THREE.Vector2(u, v)))), '#1d1f22', M4(x + nx * .034 * k, .92, z + nz * .034 * k, ry + (k < 0 ? Math.PI : 0))); }
}
function wallPiece(P, w, has, cx, cz) {   // one wall tile; has(x, y) = a standing wall there (arms join to it)
  const s = hash(w.x, w.y);
  if (w.broken) { P.put(dode(.3, 0).scale(1.6, .45, 1.3), '#6a5a48', M4(cx, .1, cz, s * 6)); P.put(cyl(.08, .09, .7, 6), '#6f4a2c', M4(cx + .2, .12, cz - .1, s, 0, Math.PI / 2)); return; }
  const arms = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => has(w.x + dx, w.y + dy));
  const dmg = w.hp < w.max * .6;
  if (w.type === 'gate') {   // 3D.103 a person-high plank gate between two posts (sits in any wall tier)
    const alongX = has(w.x - 1, w.y) || has(w.x + 1, w.y) || !(has(w.x, w.y - 1) || has(w.x, w.y + 1));
    for (const k of [-1, 1]) P.put(cyl(.1, .11, 1.55, 7), '#5a3b23', M4(cx + (alongX ? k * .62 : 0), .78, cz + (alongX ? 0 : k * .62)));
    P.put(box(1.5, .12, .12), '#6f4a2c', M4(cx, 1.42, cz, alongX ? 0 : Math.PI / 2));
    for (const k of [-.36, 0, .36]) P.put(box(.34, 1.0, .07), '#8a6038', M4(cx + (alongX ? k : 0), .58, cz + (alongX ? 0 : k), alongX ? 0 : Math.PI / 2));
    P.put(box(1.1, .1, .08), '#6f4a2c', M4(cx, .58, cz, alongX ? 0 : Math.PI / 2, 0, alongX ? .62 : 0));
    return;
  }
  if (w.type === 'efence') {   // 3D.104 Electric Fence: the same post, wires and sign as on the lines
    linePost(P, 'efence', cx, cz, s);
    for (const [dx, dy] of (arms.length ? arms : [[1, 0], [-1, 0]])) for (const y of EF_WIRES) (P.fine || P).put(box(dx ? T / 2 : .035, .035, dy ? T / 2 : .035), dmg ? '#6b6257' : '#59646c', M4(cx + dx * T / 4, y, cz + dy * T / 4));
    if ((w.x + w.y) % 3 === 1) efSign(P, cx + (has(w.x, w.y + 1) ? 0 : T / 2), cz + (has(w.x, w.y + 1) ? T / 2 : 0), has(w.x, w.y + 1) ? Math.PI / 2 : 0);
    return;
  }
  if (w.type === 'metal') {
    P.put(box(.18, 1.7, .18), '#5f666e', M4(cx, .85, cz));
    for (const [dx, dy] of arms) P.put(box(dx ? T / 2 : .12, 1.5 - (dmg ? .4 * s : 0), dy ? T / 2 : .12), dmg ? '#7d7466' : '#8f9aa6', M4(cx + dx * T / 4, .75, cz + dy * T / 4));
    if (!arms.length) P.put(box(.6, 1.4, .12), '#8f9aa6', M4(cx, .7, cz));
    return;
  }
  const segs = arms.length ? arms : [[1, 0], [-1, 0]];
  if (w.type === 'palisade') {   // Log Palisade (Lodge tier): a post in the middle, tall pointed stakes along each joined side
    P.put(cyl(.12, .13, 2.1, 7), '#6a4528', M4(cx, 1.05, cz));
    for (const [dx, dy] of segs) for (let k = 1; k <= 2; k++) {
      const o = k * T / 5, h = 1.8 + hash(w.x * 3 + k, w.y + dx * 5 + dy) * .35 - (dmg && k === 2 ? .7 : 0);
      P.put(cyl(.11, .12, h, 7), '#7a5232', M4(cx + dx * o, h / 2, cz + dy * o, k));
      P.put(new THREE.ConeGeometry(.12, .3, 7), '#7a5232', M4(cx + dx * o, h + .15, cz + dy * o));
    }
    return;
  }
  // 3D.103 Wood Fence (camp tier, owner: about a person high): a post, two rails and upright planks along each joined side
  P.put(cyl(.07, .08, 1.3, 6), '#5e3e24', M4(cx, .65, cz));
  P.put(new THREE.ConeGeometry(.08, .12, 6), '#5e3e24', M4(cx, 1.36, cz));
  for (const [dx, dy] of segs) {
    for (const y of [.36, .9]) P.put(box(dx ? T / 2 : .06, .08, dy ? T / 2 : .06), '#6f4a2c', M4(cx + dx * T / 4, y, cz + dy * T / 4));
    for (let k = 0; k < 4; k++) {
      if (dmg && k === 2) continue;   // a plank knocked out
      const o = .2 + k * .27, h = 1.0 + hash(w.x * 5 + k, w.y * 3 + dx + dy * 2) * .16 - (dmg && k === 3 ? .35 : 0), px = cx + dx * o + (dy ? .05 : 0), pz = cz + dy * o + (dx ? .05 : 0);
      P.put(box(dx ? .2 : .045, h, dy ? .2 : .045), k % 2 ? '#8a6038' : '#7e5634', M4(px, h / 2, pz, 0, 0, (hash(k, w.x + w.y) - .5) * .06));
    }
  }
}
/* 3D.375 W269 step 4: a wall on the lines is drawn as a real fence: one post at every corner where pieces meet (the strongest kind there
   sets its look) and each piece's panel running from post to post along its line. A broken piece leaves rubble and a fallen plank. */
const LINE_RANK = { metal: 5, efence: 4, palisade: 3, gate: 2, wood: 1 };
function linePost(P, type, x, z, sd) {
  if (type === 'metal') { P.put(box(.46, 1.78, .46), '#8a8e92', M4(x, .89, z)); P.put(box(.54, .14, .54), '#6f7478', M4(x, 1.83, z)); return; }
  if (type === 'efence') {
    P.put(box(.14, 1.62, .14), '#4d555d', M4(x, .81, z)); P.put(efBox(.165, .13, .165), '#ffc91f', M4(x, 1.225, z)); P.put(efBox(.3, .08, .3), '#7d8186', M4(x, .04, z));
    const F = P.fine || P; for (const y of EF_WIRES) F.put(efBox(.25, .1, .25), '#f2efe8', M4(x, y, z));
    P.put(efBox(.17, .05, .17), '#2b3036', M4(x, 1.64, z)); F.put(new THREE.SphereGeometry(.1, 8, 6), '#6f8791', M4(x, EF_LAMP - .03, z)); return;
  }
  if (type === 'palisade') { P.put(cyl(.15, .16, 2.25, 7), '#6a4528', M4(x, 1.12, z, sd * 6)); P.put(new THREE.ConeGeometry(.16, .34, 7), '#6a4528', M4(x, 2.4, z)); return; }
  if (type === 'gate') { P.put(cyl(.11, .12, 1.62, 7), '#5a3b23', M4(x, .81, z)); P.put(new THREE.ConeGeometry(.12, .14, 7), '#5a3b23', M4(x, 1.69, z)); return; }
  P.put(cyl(.08, .09, 1.32, 6), '#5e3e24', M4(x, .66, z, sd * 6)); P.put(new THREE.ConeGeometry(.09, .13, 6), '#5e3e24', M4(x, 1.385, z));
}
function linePanel(P, e) {
  const v = e.s === 'v', cx = (v ? e.x : e.x + .5) * T, cz = (v ? e.y + .5 : e.y) * T, ry = v ? Math.PI / 2 : 0, L = T, sd = hash(e.x * 2 + (v ? 1 : 0), e.y * 3 + 1);
  const at = (u, n = 0) => (v ? [cx + n, cz + u] : [cx + u, cz + n]), put = (g, col, u, y, n = 0, rx = 0, rz = 0) => { const [x, z] = at(u, n); P.put(g, col, M4(x, y, z, ry, rx, rz)); };
  const dmg = e.hp < e.max * .6;
  if (e.spk && !e.broken) {   /* Wall Spikes: a row of big sharpened stakes, leaning out from the town */
    const B = G.Wd && G.Wd.BUILD, o = !B || e.side ? 1 : Math.sign(v ? e.x - (B.x0 + B.x1 + 1) / 2 : e.y - (B.y0 + B.y1 + 1) / 2) || 1, off = e.type === 'metal' ? .16 : e.type === 'palisade' ? .13 : .07, tilt = .6, len = .85;
    for (let i = 0; i < 4; i++) put(new THREE.ConeGeometry(.1, len, 7).translate(0, len / 2 - .1, 0).rotateX(o * tilt), i % 2 ? '#f0d6a2' : '#e2c48e', (i - 1.5) * L / 4, .5 + (i % 2) * .08, o * (off + .05));
    put(box(L * .96, .1, .07), '#8a5a34', 0, .66, o * (off + .02));
  }
  if (e.broken) {   /* rubble where it stood, one plank or stake knocked flat across the gap */
    put(dode(.32, 0).scale(1.7, .45, 1.2), '#6a5a48', -.15 + sd * .3, .1); put(box(L * .6, .07, .2), '#6f4a2c', .1, .07, .25, 0, .12);
    if (e.type === 'metal') put(dode(.26, 0).scale(1.2, .6, 1), '#8a8e92', .6, .14, -.2); return;
  }
  if (e.type === 'gate') { put(box(L - .1, .12, .12), '#6f4a2c', 0, 1.42); return; }   /* the top beam; the two leaves swing (buildGates) */
  if (e.type === 'efence') { for (const y of EF_WIRES) (P.fine || P).put(box(L, .035, .035), dmg ? '#6b6257' : '#59646c', M4(cx, y, cz, ry)); if ((e.x + e.y) % 3 === 1) efSign(P, cx, cz, ry); return; }
  if (e.type === 'metal') {   /* a stone wall with a darker cap; damaged: a bite out of the top */
    if (dmg) { put(box(L * .55, 1.5, .3), '#9a9a94', -L * .225, .75); put(box(L * .45, 1.0, .3), '#9a9a94', L * .275, .5); put(box(L * .55, .12, .36), '#7c7f80', -L * .225, 1.54); }
    else { put(box(L, 1.5, .3), '#9a9a94', 0, .75); put(box(L, .12, .36), '#7c7f80', 0, 1.54); for (let i = 0; i < 3; i++) put(box(.5, .04, .31), '#868682', -L / 3 + i * L / 3 + (sd - .5) * .2, .45 + (i % 2) * .5); }
    return;
  }
  if (e.type === 'palisade') {   /* tall pointed stakes, one knocked short when damaged */
    for (let k = 0; k < 7; k++) { const u = -L / 2 + (k + .5) * L / 7, h = 1.8 + hash(k * 7 + e.x, e.y * 5 + (v ? 3 : 0)) * .35 - (dmg && k === 3 ? .8 : 0);
      put(cyl(.11, .12, h, 7), '#7a5232', u, h / 2); put(new THREE.ConeGeometry(.12, .3, 7), '#7a5232', u, h + .15); }
    put(box(L, .1, .08), '#5e3e24', 0, 1.2, .12); return;
  }
  for (const y of [.36, .9]) put(box(L, .08, .06), '#6f4a2c', 0, y);   /* Wood Fence: two rails and upright planks */
  for (let k = 0; k < 8; k++) { if (dmg && (k === 2 || k === 5)) continue; const u = -L / 2 + (k + .5) * L / 8, h = 1.0 + hash(k * 5 + e.x, e.y * 3 + (v ? 7 : 0)) * .16 - (dmg && k === 6 ? .35 : 0);
    put(box(.25, h, .045), k % 2 ? '#8a6038' : '#7e5634', u, h / 2, .05, 0, (hash(k, e.x + e.y) - .5) * .06); }
}
function lineWalls(P, elist) {
  const vx = new Map(), add = (x, y, e) => { const k = x + ',' + y, o = vx.get(k); if (!o) vx.set(k, { x, y, best: e.broken ? null : e.type, any: true }); else if (!e.broken && (!o.best || LINE_RANK[e.type] > LINE_RANK[o.best])) o.best = e.type; };
  for (const e of elist) { linePanel(P, e); if (e.s === 'v') { add(e.x, e.y, e); add(e.x, e.y + 1, e); } else { add(e.x, e.y, e); add(e.x + 1, e.y, e); } }
  for (const o of vx.values()) { const x = o.x * T, z = o.y * T, sd = hash(o.x * 13, o.y * 7);
    if (o.best) linePost(P, o.best, x, z, sd); else P.put(cyl(.08, .1, .35, 6), '#5e3e24', M4(x, .17, z, sd * 6)); }   /* a stump where only broken pieces meet */
}
/* Gates that swing (owner, 23 Dec: "gate type building should swing open when someone is going through it. The swing will depend on the direction
   of the survivior going through it"). Each gate has two plank leaves hinged at its posts. They open away from whoever is about to walk through,
   stay open while anyone is in the way, and close behind them. Only the look: the town's rules still count a gate as open to people and shut to
   zombies. Our people, the trader, Greenwater's medics, pets and a vehicle being driven all open it; a zombie or a raider does not. */
const GATE = { open: 1.35, hinge: 1.08, ahead: .75, near: .3, far: 1.4, kOpen: 16, kShut: 7 };   /* radians; units from the middle; seconds before the line, tiles from it (always, at most); how fast it follows */
let gateList = [], gateShT = 0, gateShWant = false; const gateMem = new Map(), gateGo = new WeakMap();   /* gateMem: a gate keeps its swing when the walls are redrawn; gateGo: each walker's last place and speed */
function leafGeo(k) {   /* one leaf from its hinge at 0: k -1 reaches along +x, k 1 along -x */
  const P = new Parts(), g = new THREE.Group(), h = -k * GATE.hinge;
  for (let i = 0; i < 3; i++) P.put(box(.34, 1.05, .07), i % 2 ? '#8a6038' : '#7e5634', M4(k * (.2 + i * .34) + h, .6, 0));
  for (const n of [-.05, .05]) P.put(box(1.02, .09, .08), '#6f4a2c', M4(k * .54 + h, .6, n, 0, 0, k * .62));   /* a brace on both faces: an open leaf shows its back */
  P.build(g, .03); return g;
}
function buildGates(elist) {   /* into wallGroup, each time the walls are redrawn */
  const list = elist.filter((e) => e.type === 'gate' && !e.broken), keep = new Set(); gateList = [];
  if (list.length) { const L = leafGeo(-1), R = leafGeo(1);
    for (const e of list) { const v = e.s === 'v', key = e.s + e.x + ',' + e.y, m = gateMem.get(key) || { a: 0, f: 0, q: 0, dir: 1, hold: 0, rest: true }; gateMem.set(key, m); keep.add(key);
      const leaves = [-1, 1].map((k) => { const g = (k < 0 ? L : R).clone(), u = ((v ? e.y : e.x) + .5) * T + k * GATE.hinge, n = (v ? e.x : e.y) * T; g.position.set(v ? n : u, 0, v ? u : n); wallGroup.add(g); return { g, k }; });
      const o = { e, v, x: e.x, y: e.y, n: v ? e.x : e.y, u: v ? e.y : e.x, m, leaves }; gateList.push(o); poseGate(o); } }
  for (const k of gateMem.keys()) if (!keep.has(k)) gateMem.delete(k);
}
function poseGate(o) { for (const { g, k } of o.leaves) g.rotation.y = o.v ? -Math.PI / 2 - k * o.m.a : k * o.m.a; }   /* m.a > 0: swung towards +x (a gate on a north-south line) or +y */
/* How far (tiles) until p crosses the gate's line inside the opening, and which way (1 or -1): along the route they are walking, or straight on when
   there is none. A route that does not use this gate counts only close up (a fighter after a zombie can leave their old route). */
function gateCross(o, p, s) {
  let far = GATE.far;
  const N = o.v ? 'x' : 'y', U = o.v ? 'y' : 'x', seg = (a, b) => { const da = a[N] - o.n, db = b[N] - o.n; if ((da < 0) === (db < 0)) return -1; const f = da / (da - db), u = a[U] + (b[U] - a[U]) * f - o.u; return u > -.05 && u < 1.05 ? f : -1; };
  if (s && s.path && s.path.length) { let a = p, d = 0; far = GATE.near + p.v * .15; for (const b of s.path) { const l = Math.hypot(b.x - a.x, b.y - a.y), f = seg(a, b); if (f >= 0) return { d: d + l * f, dir: b[N] > a[N] ? 1 : -1 }; d += l; if (d > GATE.far) break; a = b; } }
  if (p.v < .1) return null; const k = far / p.v, b = { x: p.x + p.vx * k, y: p.y + p.vy * k }, f = seg(p, b); return f >= 0 ? { d: far * f, dir: b[N] > p[N] ? 1 : -1 } : null;
}
function gateWalkers(dt) {   /* everyone who opens gates, in tiles, with a smoothed speed */
  const out = [], add = (key, x, y, s, r) => { let p = gateGo.get(key); if (!p) gateGo.set(key, p = { x, y, vx: 0, vy: 0, v: 0 }); const jump = Math.hypot(x - p.x, y - p.y) > 1.5, k = Math.min(1, dt * 12);
    p.vx = jump ? 0 : p.vx + ((x - p.x) / dt - p.vx) * k; p.vy = jump ? 0 : p.vy + ((y - p.y) / dt - p.vy) * k; p.x = x; p.y = y; p.v = Math.hypot(p.vx, p.vy); p.s = s; p.r = r; out.push(p); };
  const units = G.S.sh && G.S.sh.units;
  for (const [s, a] of people) if (a.o.visible && !(a.upY > .3) && !(units && units.includes(s))) add(a, a.o.position.x / T, a.o.position.z / T, s, .1);
  for (const a of pets.values()) if (a.o.visible) add(a, a.o.position.x / T, a.o.position.z / T, null, .1);
  for (const [k, m] of vehShown) if (k === 'gwtruck' || (G.S.drive && G.S.drive.k === k)) add(m, m.position.x / T, m.position.z / T, null, .6);   /* long: it needs the gate open until its tail is through */
  return out;
}
function syncGates(dt) {
  gateShT -= dt;
  if (!gateList.length || !(dt > 0) || (G.S.sh && G.S.sh.view)) return; const W = gateWalkers(dt);
  for (const o of gateList) { const m = o.m; let dir = 0, best = 1e9, stay = false;
    for (const p of W) { const n = (o.v ? p.x : p.y) - o.n, u = (o.v ? p.y : p.x) - o.u; if (Math.abs(n) > GATE.far + p.r || u < -1.5 || u > 2.5) continue;
      const c = gateCross(o, p, p.s); if (c && p.v > .05 && (c.d < GATE.near + p.r || c.d < p.v * GATE.ahead + p.r) && c.d < best) { best = c.d; dir = c.dir; }
      if (u > -.1 && u < 1.1 && n * m.dir > -.15 - p.r && n * m.dir < .55 + p.r) stay = true; }   /* in the opening, or where the leaves stand */
    const busy = stay && m.q > .2;
    if (o.e.open) { m.dir = o.e.openDir || 1; dir = m.dir; }   /* a swarm pushed it (src/game/10l-gates.js): it stands wide until somebody shuts it */
    if (dir && !busy) m.dir = dir;   /* nobody in the way: it swings the way this one is walking, through shut if it was still closing */
    m.hold = dir || busy ? .25 : Math.max(0, m.hold - dt);
    const want = m.hold > 0 ? GATE.open * m.dir : 0, was = m.a, k = want ? GATE.kOpen : GATE.kShut; m.q = Math.abs(want); m.f += (want - m.f) * (1 - Math.exp(-dt * k)); m.a += (m.f - m.a) * (1 - Math.exp(-dt * k));
    if (Math.abs(want - m.a) < .012 && Math.abs(want - m.f) < .012) m.a = m.f = want;
    if (m.a !== was) poseGate(o);
    const rest = Math.abs(want - m.a) < .1; if (rest && !m.rest) gateShWant = true; m.rest = rest; }
  if (gateShWant && gateShT <= 0) { gateShWant = false; gateShT = 1; renderer.shadowMap.needsUpdate = true; }   /* the shadow follows once the leaves have all but come to rest, at most once a second */
}
/* The current in the Electric Fence, shown only while the town has power (S.power, the same test the zap uses): the wires glow blue with
   pulses running along them, the post lamps light up, now and then a small spark jumps between two wires, and a piece that shocks a zombie
   flashes with bolts. At night it also lights the grass. All pieces share one mesh and one draw call, and the movement is in the shader, so a
   town with over 100 pieces costs about the same as one. kind: 0 the wires, 1 a post lamp (faces the camera), 2 the light on the ground. */
const EF_U = { uT: SWAY.uTime, uOn: { value: 0 }, uNight: { value: 0 } };
const efMat = new THREE.ShaderMaterial({ uniforms: EF_U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: `attribute vec4 aUv; attribute float aZap; varying vec4 vU; varying float vZap;   /* aUv: along, height, seed, kind */
  void main() { vU = aUv; vZap = aZap; vec4 q = modelViewMatrix * vec4(position, 1.); if (aUv.w > .5 && aUv.w < 1.5) { q.xy += aUv.xy * .42; q.z += .2; } if (aUv.w > 1.5) q.z += .7; gl_Position = projectionMatrix * q; }`,
  fragmentShader: `precision highp float; uniform float uT, uOn, uNight; varying vec4 vU; varying float vZap;
  float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
  float zig(float y, float k) { float c = y * 7., i = floor(c); return mix(h1(i + k), h1(i + 1. + k), fract(c)) - .5; }   /* a jagged line up the fence */
  float bolt(float u, float y, float u0, float k, float w) { float d = abs(u - u0 - zig(y, k) * .42); return smoothstep(w, w * .3, d) + .35 * smoothstep(w * 5., 0., d); }
  void main() {
    float u = vU.x, y = vU.y, sd = vU.z, age = uT - vZap, zap = age >= 0. && age < .7 ? 1. - age / .7 : 0., g = 0., core = 0.;
    vec3 blue = vec3(.05, .42, 1.), hot = vec3(.72, .95, 1.);
    if (vU.w > 1.5) { float a = max(0., 1. - abs(y)); g = a * a * (.07 * uNight + .4 * zap) * uOn; gl_FragColor = vec4(blue * g, 0.); return; }
    if (vU.w > .5) { float r = length(vU.xy), b = .85 + .15 * sin(uT * 3. + sd * 6.3); g = smoothstep(1., 0., r); g = g * g * b * (.75 - .4 * uNight); core = smoothstep(.3, .16, r) * (1. - .4 * uNight); }
    else {
      for (int i = 0; i < 4; i++) { float fi = float(i), d = abs(y - .35 - .35 * fi), p = fract(u * .2 - uT * (.55 + .08 * fi) + fi * .37), pu = smoothstep(.72, .97, p) * smoothstep(1., .98, p);
        g += smoothstep(.13, 0., d) * smoothstep(.13, 0., d) * (.6 + .4 * pu); core += smoothstep(.04, .015, d) * (.45 + .55 * pu); }
      g *= 1. - .6 * uNight; core *= 1. - .45 * uNight;   /* owner, 22 Dec: "a little too bright at night time. Dim it a bit"; the shocks below keep their full flash */
      float sl = uT * 1.1 + sd * 17., n = floor(sl), f = fract(sl);   /* a spark between two wires: about one piece in six, a fifth of a second */
      if (h1(n + sd * 91.) < .2 && f < .22) { float lo = .35 + .35 * floor(h1(n + sd * 7.) * 3.), b = bolt(vU.x - floor(vU.x / 2.4) * 2.4, y, .4 + 1.6 * h1(n * 1.7 + sd), floor(uT * 22.) + sd * 50., .03) * step(lo, y) * step(y, lo + .35); core += b; g += b; }
      if (zap > 0.) { float k = floor(uT * 26.), l = vU.x - floor(vU.x / 2.4) * 2.4; for (int i = 0; i < 3; i++) { float fi = float(i), b = bolt(l, y, .5 + .7 * fi, k + fi * 13. + sd * 50., .045) * step(y, 1.6); core += b * zap; g += b * zap; } g += .35 * zap * smoothstep(1.75, 1.2, y); }
    }
    g = min(g, 1.) * uOn; core = min(core, 1.) * uOn; float a = max(core, g * .55);
    gl_FragColor = vec4(mix(blue, hot, core) * max(core, g), a);
  }` });
let efMesh = null, efPcs = [];   /* efPcs: each live piece, its first vertex and the zap count last seen */
function buildEfLive(elist, tiles) {
  if (efMesh) { scene.remove(efMesh); efMesh.geometry.dispose(); efMesh = null; } efPcs = [];
  const pos = [], uv = [], idx = [], lamps = new Set(), quad = (c, q) => { const n = pos.length / 3; for (const v of c) pos.push(...v); for (const v of q) uv.push(...v); idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const lamp = (x, z) => { const k = x + ',' + z; if (lamps.has(k)) return; lamps.add(k); const sd = hash(x * 5 | 0, z * 3 | 0); quad([0, 1, 2, 3].map(() => [x, EF_LAMP - .03, z]), [[-1, -1, sd, 1], [1, -1, sd, 1], [1, 1, sd, 1], [-1, 1, sd, 1]]); };
  const run = (o, x0, z0, x1, z1, sd) => { const at = pos.length / 3, v = x0 === x1, a = v ? z0 : x0, b = v ? z1 : x1, y0 = .12, y1 = 1.7, w = 1.25, ox = v ? w : 0, oz = v ? 0 : w;
    quad([[x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0]], [[a, y0, sd, 0], [b, y0, sd, 0], [b, y1, sd, 0], [a, y1, sd, 0]]);
    quad([[x0 - ox, .07, z0 - oz], [x1 - ox, .07, z1 - oz], [x1 + ox, .07, z1 + oz], [x0 + ox, .07, z0 + oz]], [[a, -1, sd, 2], [b, -1, sd, 2], [b, 1, sd, 2], [a, 1, sd, 2]]);
    efPcs.push({ o, at, n: o.zapN || 0 }); };
  for (const e of elist) { if (e.type !== 'efence' || e.broken) continue; const v = e.s === 'v', x0 = e.x * T, z0 = e.y * T, x1 = v ? x0 : x0 + T, z1 = v ? z0 + T : z0;
    run(e, x0, z0, x1, z1, hash(e.x * 2 + (v ? 1 : 0), e.y * 3 + 1)); lamp(x0, z0); lamp(x1, z1); }
  for (const w of tiles) { if (w.type !== 'efence' || w.broken) continue; const x = (w.x + .5) * T, z = (w.y + .5) * T, on = (dx, dy) => { const q = G.Wd.wallAt(G.world, w.x + dx, w.y + dy); return !!q && !q.broken; }, L = on(-1, 0), R = on(1, 0), U = on(0, -1), D = on(0, 1), none = !(L || R || U || D), sd = hash(w.x, w.y);   /* a town still on the old tile walls */
    if (L || R || none) run(w, x - (L || none ? T / 2 : 0), z, x + (R || none ? T / 2 : 0), z, sd); if (U || D) run(w, x, z - (U ? T / 2 : 0), x, z + (D ? T / 2 : 0), sd); lamp(x, z); }
  if (!idx.length) return;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(uv, 4)); g.setAttribute('aZap', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(-99), 1)); g.setIndex(idx);
  efMesh = new THREE.Mesh(g, efMat); efMesh.frustumCulled = false; efMesh.renderOrder = 3; efMesh.userData.noInk = true; efMesh.visible = false; scene.add(efMesh);
}
function syncEfence(dt) {
  if (!efMesh) return; const on = G.S.power ? 1 : 0, u = EF_U.uOn; u.value = on > u.value ? Math.min(1, u.value + dt * 2.5) : on < u.value ? Math.max(0, u.value - dt * 2.5) : on; EF_U.uNight.value = Math.max(0, glowNow);
  if (efMesh.visible !== u.value > 0) { efMesh.visible = u.value > 0; nrmSkipT = 0; }   /* left out of the ink pass at once, or its edges get outlined for up to 20 frames */
  const A = efMesh.geometry.attributes.aZap; let ch = false;
  for (const p of efPcs) { const n = p.o.zapN || 0; if (n === p.n) continue; p.n = n; for (let i = 0; i < 8; i++) A.array[p.at + i] = EF_U.uT.value; ch = true; }   /* the wires and the ground light of the piece that shocked a zombie */
  if (ch) A.needsUpdate = true;
}
let wallGroup = null, wallKey = '';
function buildWalls() {
  const W = G.world, list = [...W.walls.values()], elist = W.edges ? [...W.edges.values()] : [];
  const key = list.map((w) => `${w.x},${w.y},${w.type},${w.broken ? 1 : 0},${w.hp < w.max * .6 ? 1 : 0}`).join(';') + '|' + elist.map((e) => `${e.s}${e.x},${e.y},${e.type}${e.spk ? '+' : ''},${e.broken ? 1 : 0},${e.hp < e.max * .6 ? 1 : 0}`).join(';');
  if (key === wallKey) return false; wallKey = key;
  if (wallGroup) { scene.remove(wallGroup); freeTree(wallGroup); }
  wallGroup = new THREE.Group(); scene.add(wallGroup);
  const P = new Parts(), F = P.fine = new Parts();
  const has = (x, y) => { const o = G.Wd.wallAt(W, x, y); return !!o && !o.broken; };
  for (const w of list) wallPiece(P, w, has, (w.x + .5) * T, (w.y + .5) * T);
  lineWalls(P, elist);   /* 3D.375 W269 step 4: walls on the lines, posts at the corners */
  P.build(wallGroup, .03, true, 24); if (Object.keys(F.p).length) { const g = new THREE.Group(); F.build(g, 0, false, 24); g.traverse((o) => { if (o.isMesh) o.userData.noInk = true; }); wallGroup.add(g); } buildGates(elist); buildEfLive(elist, list);
  return true;
}

// ---------------------------------------------------------------- buildings: one stand-in per type, built for its footprint
/* owner 19 Dec ("double check the portion and scale of these building in relation to the survivor ... a miniature"): with the new look, walls are 1.3x taller and doors and windows are sized for a survivor 1.1 tall (a door 1.3, windows at chest height) */
const CAB_K = 1.3, DOOR_H = LOOK2 ? 1.3 : .76, DOOR_W = LOOK2 ? .52 : .4, WIN_Y = LOOK2 ? 1.0 : .72;
/* one roof colour per job, so the town can be read from far away (owner 24 Dec, art review): homes red, work and storage blue, medical teal, learning and
   rest plum. The Mess Hall's steel roof is mustard and the Workshop's flat roof blue in their own models; the Armory and Barracks were green already. */
const ROOF_OF = {}; for (const [c, l] of [['#94523a', 'cabin stonehouse house inn hq2'], ['#4a817c', 'clinic hospital'], ['#4d5f70', 'storage warehouse hq3'], ['#7a4f72', 'school library lounge']]) for (const k of l.split(' ')) ROOF_OF[k] = c;
let roofFor = '';   // the building being made (set round every BUILD call below)
function cabin(P, w, d, roof, o = {}) {
  roof = ROOF_OF[roofFor] || roof; bRoof = roof;
  if (bRuin || bStage >= 0) return cabinShell(P, w, d, roof, o);
  const H = (o.h || 1.2) * (LOOK2 ? CAB_K : 1), r = .08, n = Math.round(H / (2 * r)), wall = o.wall || ['#7b5232', '#6f4a2c'];
  if (o.plank) P.put(box(w, H, d), wall[0], M4(0, H / 2, 0));
  else for (let i = 0; i < n; i++) {
    const y = r + i * 2 * r, c = wall[i % 2];
    P.put(cyl(r, r, w + .2, 7), c, M4(0, y, d / 2, 0, 0, Math.PI / 2)); P.put(cyl(r, r, w + .2, 7), c, M4(0, y, -d / 2, 0, 0, Math.PI / 2));
    P.put(cyl(r, r, d + .2, 7), c, M4(w / 2, y + r * .5, 0, 0, Math.PI / 2)); P.put(cyl(r, r, d + .2, 7), c, M4(-w / 2, y + r * .5, 0, 0, Math.PI / 2));
  }
  P.put(box(w - .02, H, d - .02), '#5a3b23', M4(0, H / 2, 0));
  const rise = o.rise || .7, half = d / 2 + .22, len = Math.hypot(half, rise), ang = Math.atan2(rise, half);
  P.put(box(w + .4, .09, len), roof, M4(0, H + rise / 2, half / 2, 0, ang)); P.put(box(w + .4, .09, len), roof, M4(0, H + rise / 2, -half / 2, 0, -ang));
  const gv = [];
  for (const sx of [w / 2, -w / 2]) gv.push(sx, H, -d / 2, sx, H, d / 2, sx, H + rise, 0, sx, H, d / 2, sx, H, -d / 2, sx, H + rise, 0);
  const gable = new THREE.BufferGeometry(); gable.setAttribute('position', new THREE.Float32BufferAttribute(gv, 3)); gable.computeVertexNormals();
  P.put(gable, o.plank ? wall[0] : wall[1], M4(0, 0, 0));
  if (P.doorX === undefined) P.doorX = -w * .2;   /* 3D.28: remember where the door is so survivors walk in through it */
  P.put(box(DOOR_W, DOOR_H, .06), '#3d2817', M4(-w * .2, DOOR_H / 2, d / 2 + .08)); P.put(box(DOOR_W + .16, .1, .4), '#6a5a48', M4(-w * .2, .05, d / 2 + .26));
  for (const wx of o.windows || [w * .22]) { P.put(box(.4, .34, .06), '#3b2a1a', M4(wx, WIN_Y, d / 2 + .08)); P.win(box(.3, .24, .04), M4(wx, WIN_Y, d / 2 + .105)); }
  if (o.chimney) P.put(box(.3, .8, .3), '#8c8478', M4(w * .3, H + .5, -d * .2));
  if (o.sign) P.put(box(.5, .3, .05), o.sign, M4(w * .2, H - .15, d / 2 + .09));
  if (o.cross) { P.put(box(.32, .1, .04), '#c83a32', M4(w * .2, H - .15, d / 2 + .12)); P.put(box(.1, .32, .04), '#c83a32', M4(w * .2, H - .15, d / 2 + .12)); }
  if (LOOK2) cabinDetail(P, w, d, roof, H, rise, half, len, ang, o, wall);
  if (LOOK2 && !bPlain) cabinBack(P, w, d, H, rise, o, wall);
}
/* LOOK STUDY: the details every cabin-built building gets: rows of shingles and a ridge cap, fascia boards and a gutter with a downpipe,
   a stone footing, framed windows with sills, shutters and a cross bar, a framed plank door with a handle, corner posts, a chimney cap */
function cabinDetail(P, w, d, roof, H, rise, half, len, ang, o, wall) {
  const rc = new THREE.Color(roof), dk = '#' + rc.clone().multiplyScalar(.72).getHexString(), lt = '#' + rc.clone().multiplyScalar(1.1).getHexString(), N = Math.max(4, Math.round(len / .22));
  for (const sd of [1, -1]) { const dir = new THREE.Vector3(0, -Math.sin(ang), Math.cos(ang) * sd), nrm = new THREE.Vector3(0, Math.cos(ang), Math.sin(ang) * sd), ridge = new THREE.Vector3(0, H + rise / 2, half / 2 * sd).addScaledVector(dir, -len / 2);
    for (let k = 0; k < N; k++) { const c = ridge.clone().addScaledVector(dir, len * (k + .6) / N).addScaledVector(nrm, .065); P.put(box(w + .42, .035, len / N * 1.05), k % 2 ? dk : roof, M4(c.x, c.y, c.z, 0, sd * (ang + .07))); }
    const e = ridge.clone().addScaledVector(dir, len); P.put(box(w + .46, .12, .05), '#4a3220', M4(0, e.y - .02, e.z + .02 * sd));   // fascia
    if (sd > 0) { P.put(cyl(.05, .05, w + .3, 10), '#7d8388', M4(0, e.y - .08, e.z + .08, 0, 0, Math.PI / 2)); P.put(cyl(.03, .03, e.y - .1, 8), '#7d8388', M4(w / 2 + .1, (e.y - .1) / 2, e.z + .08)); } }
  P.put(box(w + .5, .1, .14), lt, M4(0, H + rise + .04, 0));   // ridge cap
  for (const [sx, sz, L, rot] of [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, Math.PI / 2], [-w / 2, 0, d, Math.PI / 2]]) { const n = Math.max(2, Math.round(L / .36));
    for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5, hh = hash(i * 3 + sx * 7, sz * 5 + i); P.put(box(L / n * .94, .16 + hh * .05, .16), hh > .5 ? '#8c8478' : '#7c7468', M4(sx + (rot ? 0 : t * L), .07, sz + (rot ? t * L : 0), rot)); } }
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.put(box(.11, H, .11), wall[1] || wall[0], M4(x * (w / 2 + .02), H / 2, z * (d / 2 + .02)));
  const F = o.woodTrim ? '#5a3b23' : '#c8b48a', SH = o.woodTrim ? '#6f4a2c' : '#5f7a6a', fz = d / 2 + .11;   // woodTrim (owner 19 Dec, the Cabin): dark wood frames and shutters
  for (const wx of o.windows || [w * .22]) { for (const [dx, dy, ww, hh] of [[0, .2, .5, .05], [0, -.2, .5, .05], [-.23, 0, .05, .42], [.23, 0, .05, .42]]) P.put(box(ww, hh, .05), F, M4(wx + dx, WIN_Y + dy, fz));
    P.put(box(.03, .3, .03), F, M4(wx, WIN_Y, fz + .01)); P.put(box(.38, .03, .03), F, M4(wx, WIN_Y, fz + .01)); P.put(box(.58, .05, .12), F, M4(wx, WIN_Y - .22, fz + .04));
    for (const k of [-1, 1]) P.put(box(.17, .42, .04), SH, M4(wx + k * .36, WIN_Y, fz - .01)); }
  const dx0 = -w * .2; for (const [dx, dy, ww, hh] of [[0, DOOR_H / 2 + .02, DOOR_W + .1, .06], [-DOOR_W / 2 - .03, 0, .05, DOOR_H + .04], [DOOR_W / 2 + .03, 0, .05, DOOR_H + .04]]) P.put(box(ww, hh, .05), F, M4(dx0 + dx, DOOR_H / 2 + dy, fz));
  for (const k of [-.1, .1]) P.put(box(.02, DOOR_H - .06, .02), '#2a1b10', M4(dx0 + k, DOOR_H / 2, d / 2 + .115)); P.put(box(.05, .05, .05), '#c9a640', M4(dx0 + DOOR_W / 2 - .07, DOOR_H * .5, d / 2 + .13));
  if (o.chimney) { P.put(box(.38, .08, .38), '#6a645a', M4(w * .3, H + .92, -d * .2)); for (let i = 0; i < 3; i++) P.put(box(.32, .025, .32), '#7a7268', M4(w * .3, H + .3 + i * .2, -d * .2)); }
}
function crates(P, x, z, n = 3) { for (let i = 0; i < n; i++) P.put(box(.3, .3, .3), '#9a6d3e', M4(x + (i % 2) * .34, .15 + (i > 1 ? .3 : 0), z + (i === 1 ? .05 : 0), i * .3)); }
function beds(P, w, d, rows) {
  const bw = w - .3, bd = (d - .3) / rows - .15;
  for (let j = 0; j < rows; j++) {
    const z = -d / 2 + .15 + bd / 2 + j * (bd + .15);
    P.put(box(bw, .16, bd), '#5a3e25', M4(0, .08, z));
    const n = Math.max(2, Math.round(bw / .4));
    for (let i = 0; i < n; i++) {
      const x = -bw / 2 + .2 + i * (bw - .4) / Math.max(1, n - 1);
      if (j % 2) P.put(new THREE.IcosahedronGeometry(.13, 0), i % 2 ? '#7fae4a' : '#6f9e3f', M4(x, .26, z));
      else for (let k = -1; k <= 1; k += 2) P.put(new THREE.ConeGeometry(.04, .24, 4), '#5f8f38', M4(x + k * .06, .28, z));
    }
  }
}
function fenceRing(P, w, d, h = .55, gapFront = true) {
  const posts = [];
  for (let i = 0; i <= 4; i++) { const x = -w / 2 + i * w / 4; posts.push([x, -d / 2], [x, d / 2]); }
  for (let i = 1; i < 4; i++) { const z = -d / 2 + i * d / 4; posts.push([-w / 2, z], [w / 2, z]); }
  for (const [x, z] of posts) P.put(cyl(.04, .05, h, 6), '#6f4a2c', M4(x, h / 2, z));
  for (const y of [h * .45, h * .85]) {
    P.put(box(w, .05, .05), '#7b5232', M4(0, y, -d / 2)); P.put(box(.05, .05, d), '#7b5232', M4(-w / 2, y, 0)); P.put(box(.05, .05, d), '#7b5232', M4(w / 2, y, 0));
    if (gapFront) { P.put(box(w * .35, .05, .05), '#7b5232', M4(-w * .325, y, d / 2)); P.put(box(w * .35, .05, .05), '#7b5232', M4(w * .325, y, d / 2)); }
    else P.put(box(w, .05, .05), '#7b5232', M4(0, y, d / 2));
  }
}
/* V3D.23 tier looks: canvas tents (camp), log cabins (timber), stone walls (stone) */
/* a tent that came down: the canvas lies over what was inside, torn, one broken pole still holding a corner up */
function tentDown(P, w, d, col, H) {
  const nx = 16, nz = 16, v = [], at = (i, k) => { const u = i / nx, t = k / nz, e = Math.min(u, 1 - u, t, 1 - t), x = (u - .5) * w * 1.08 + (hash(i, k + 5) - .5) * .09, z = (t - .5) * d * 1.08 + (hash(i + 7, k) - .5) * .09, q = Math.hypot(u - .3, t - .25); return [x, .03 + Math.min(1, e * 6) * (.07 + .12 * hash(i >> 1, k >> 1) + .05 * Math.sin(i * 1.7 + k)) + H * .62 * Math.max(0, 1 - q * 3.4) + H * .2 * Math.max(0, 1 - Math.hypot(u - .72, t - .62) * 4.5), z]; };
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { if (hash(i >> 1, (k >> 1) + 21) < .16 || Math.abs(i - 8 - Math.round(Math.sin(k) * .8)) < 1 && k > 8) continue; const a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), e = at(i, k + 1); v.push(...a, ...e, ...b, ...b, ...e, ...c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); const k0 = bKeep; bKeep = true;
  P.put(g, bRuin === 2 ? '#4a3d30' : '#' + new THREE.Color(col).multiplyScalar(.72).getHexString(), M4(0, 0, 0)); rodP(P, -w * .2, 0, -d * .25, -w * .24, H * .82, -d * .28, .035, '#5a3a24'); rodP(P, w * .05, .12, d * .1, w * .5, .3, d * .42, .03, '#5a3a24'); bKeep = k0;
}
function tentG(P, w, d, col = '#c9b48a', o = {}) {
  if (bRuin) return tentDown(P, w, d, col, o.h || 1.05);
  const H = o.h || 1.05, half = w / 2, len = Math.hypot(half, H), ang = Math.atan2(H, half);
  P.put(box(len, .05, d), col, M4(-half / 2, H / 2, 0, 0, 0, ang)); P.put(box(len, .05, d), o.col2 || col, M4(half / 2, H / 2, 0, 0, 0, -ang));
  P.put(cyl(.03, .03, d + .3, 6), '#6f4a2c', M4(0, H, 0, 0, Math.PI / 2));
  const tv = [-half, 0, d / 2, half, 0, d / 2, 0, H, d / 2, half, 0, -d / 2, -half, 0, -d / 2, 0, H, -d / 2], tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tv, 3)); tg.computeVertexNormals();
  P.put(tg, o.col2 || col, M4(0, 0, 0)); P.put(new THREE.ConeGeometry(.22, H * .62, 3).rotateY(Math.PI / 6), '#3a2c20', M4(0, H * .31, d / 2 + .01));
  for (const k of [-1, 1]) P.put(cyl(.02, .02, .5, 4), '#6f4a2c', M4(k * (half + .2), .16, d / 2 + .1, 0, 0, k * .6));
}
function stoneHall(P, w, d, roof, o = {}) {
  const H = o.h || 1.3; cabin(P, w, d, roof, { ...o, h: H, plank: true, wall: ['#a8a196', '#9a948a'] });
  P.put(box(w + .12, .22, d + .12), '#7d776d', M4(0, .11, 0));
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let i = 0; i < 3; i++) P.put(box(.2, .18, .2), i % 2 ? '#b8b2a6' : '#8f8a80', M4(x * w / 2, .3 + i * H * (LOOK2 ? CAB_K : 1) * .3, z * d / 2));
  for (let i = 0; i < 4; i++) P.put(box(w * (.18 + hash(i, 3) * .1), .1, .03), '#8a847a', M4(-w * .3 + i * w * .2, .45 + (i % 2) * .4, d / 2 + .02));
}
function flag(P, x, z, h = 2.4, c = '#c83a32') { P.put(cyl(.035, .04, h, 6), '#5a3b23', M4(x, h / 2, z)); P.put(box(.5, .3, .02), c, M4(x + .26, h - .2, z)); }
function logPile(P, x, z, n = 3) { for (let r = 0; r < n; r++) for (let i = 0; i < n - r; i++) P.put(cyl(.1, .1, .9, 7), i % 2 ? '#8a5a32' : '#7a4f2c', M4(x - (n - r - 1) * .1 + i * .2, .1 + r * .18, z, 0, 0, Math.PI / 2)); }
function rockPile(P, x, z, n = 4, s0 = 1) { for (let i = 0; i < n; i++) P.put(dode(.18 * s0 * (.7 + hash(i, 5) * .6), 0).scale(1.2, .8, 1), i % 2 ? '#8c8478' : '#a39b8e', M4(x + (hash(i, 9) - .5) * .5, .12, z + (hash(i, 2) - .5) * .4, i)); }
const BUILD = {
  /* 3D.109 Garage: a corrugated shed with the roller door up (the vehicle shows inside), a lean-to on the left for the Hand Cart */
  garage: (P, w, d) => { const sx = w * .14, sw = w * .7, h = 1.75;
    P.put(box(sw + .3, .08, d * .86), '#8c8478', M4(sx, .04, 0)); P.put(box(sw, h, .12), '#8a8f86', M4(sx, h / 2, -d * .41));
    for (const k of [-1, 1]) P.put(box(.12, h, d * .84), '#7d8279', M4(sx + k * sw / 2, h / 2, 0));
    for (let i = 0; i < 7; i++) P.put(box(sw + .4, .05, d * .92 / 7 + .02), i % 2 ? '#9a9f96' : '#8a8f86', M4(sx, h + .1 + (3 - i) * .045, -d * .46 + (i + .5) * d * .92 / 7, 0, .09));
    P.put(cyl(.14, .14, sw - .1, 10), '#6d6a62', M4(sx, h - .12, d * .4, 0, 0, Math.PI / 2)); P.put(box(sw - .1, .06, .1), '#c8a23a', M4(sx, .03, d * .43));
    P.put(box(w * .24, .05, d * .26), '#6a4528', M4(-w * .35, 1.1, -d * .33, 0, .35)); for (const k of [-1, 1]) P.put(cyl(.04, .04, 1.1, 5), '#5e3e24', M4(-w * .35 + k * w * .1, .55, -d * .22));
    P.put(box(.5, .35, .3), '#b2493f', M4(sx + sw / 2 - .4, .18, -d * .3)); P.put(box(.3, .5, .25), '#5a5f66', M4(sx - sw / 2 + .3, .25, -d * .3)); },
  /* 3D.104 the building study: Trading Post, Kennel, School, Floodlight, Wind Turbine, Solar Array, Power Pole */
  /* 3D.113 the City: Town Hall (stone, columns, clock tower), Market Square (stalls under awnings), Water Tower (tank on legs) */
  townhall: (P, w, d) => { P.put(box(w * .86, .2, d * .8), '#a39b8e', M4(0, .1, 0)); P.put(box(w * .74, 1.7, d * .52), '#d8cfbf', M4(0, 1.05, -d * .08)); P.put(box(w * .8, .14, d * .58), '#8c8478', M4(0, 1.95, -d * .08));
    P.put(new THREE.ConeGeometry(w * .5, .6, 4).rotateY(Math.PI / 4).scale(1, 1, .7), '#7a3a2e', M4(0, 2.3, -d * .08)); for (let i = -2; i <= 2; i++) P.put(cyl(.09, .1, 1.6, 8), '#efe8da', M4(i * w * .14, 1.0, d * .2));
    P.put(box(w * .78, .1, .5), '#cfc6b6', M4(0, 1.85, d * .22)); P.put(box(.7, 1.4, .7), '#d8cfbf', M4(0, 2.9, -d * .1)); P.put(cyl(.24, .24, .06, 16), '#f6f1e6', M4(0, 3.1, -d * .1 + .36, 0, Math.PI / 2, 0)); P.put(box(.03, .18, .02), '#2e2a26', M4(0, 3.15, -d * .1 + .4));
    P.put(new THREE.ConeGeometry(.55, .6, 4).rotateY(Math.PI / 4), '#7a3a2e', M4(0, 3.9, -d * .1)); P.put(cyl(.025, .025, .7, 5), '#5a3b23', M4(0, 4.5, -d * .1)); P.put(box(.4, .26, .02), '#2f5f8a', M4(.21, 4.7, -d * .1));
    for (let i = 0; i < 3; i++) P.put(box(w * .5 - i * .3, .1, .3), '#b8afa0', M4(0, .25 + i * .1, d * .38 - i * .12)); },
  market: (P, w, d) => { P.put(box(w * .9, .06, d * .9), '#b8a68a', M4(0, .03, 0)); const cols = ['#c8603a', '#3f7a9c', '#d8b04a', '#5f8a4a'];
    for (let i = 0; i < 4; i++) { const x = (i % 2 ? .22 : -.22) * w, z = (i < 2 ? -.22 : .22) * d; P.put(box(w * .28, .5, d * .16), '#8a6038', M4(x, .25, z)); for (const k of [-1, 1]) P.put(cyl(.03, .03, 1.2, 5), '#5e3e24', M4(x + k * w * .13, .6, z - d * .08));
      P.put(box(w * .32, .04, d * .26), cols[i], M4(x, 1.2, z, 0, .25)); P.put(box(.18, .14, .14), i % 2 ? '#d8b04a' : '#7aa84f', M4(x - .15, .57, z)); P.put(box(.16, .12, .14), '#c8603a', M4(x + .12, .56, z)); }
    P.put(cyl(.32, .36, .3, 12), '#8c8478', M4(0, .15, 0)); P.put(cyl(.06, .06, .5, 6), '#8c8478', M4(0, .5, 0)); },
  watertower: (P, w, d) => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.put(cyl(.05, .07, 2.6, 6), '#5f666e', M4(x * w * .26, 1.3, z * d * .26, 0, x * .06, -z * .06));
    P.put(cyl(w * .38, w * .38, 1.0, 14), '#8fa6b2', M4(0, 3.0, 0)); P.put(new THREE.ConeGeometry(w * .4, .4, 14), '#5f7682', M4(0, 3.7, 0)); for (let i = 0; i < 3; i++) P.put(cyl(w * .385, w * .385, .04, 14), '#6f8692', M4(0, 2.6 + i * .4, 0));
    P.put(cyl(.06, .06, 2.4, 6), '#4a5560', M4(w * .1, 1.3, 0)); P.put(box(.3, .3, .3), '#4a5560', M4(w * .1, .15, 0)); },
  tradepost: (P, w, d) => { P.put(box(w * .8, .12, d * .7), '#7a5232', M4(0, .06, 0)); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.put(cyl(.06, .07, 1.5, 6), '#5e3e24', M4(x * w * .36, .75, z * d * .3)); P.put(box(w * .86, .06, d * .78), '#c8603a', M4(0, 1.55, 0, 0, .12)); P.put(box(w * .6, .5, .3), '#8a6038', M4(0, .35, d * .18)); crates(P, -w * .28, -d * .15, 3); P.put(box(.6, .3, .04), '#e8d8a8', M4(0, 1.3, d * .36)); for (let i = 0; i < 3; i++) P.put(cyl(.08, .08, .2, 8), ['#c8a040', '#6f8a3a', '#a04a3a'][i], M4(-w * .15 + i * .18, .7, d * .18)); },
  kennel: (P, w, d) => { P.put(box(w * .5, .55, d * .45), '#8a6038', M4(-w * .08, .28, -d * .08)); P.put(box(w * .56, .06, d * .5), '#6a4528', M4(-w * .08, .66, -d * .08, 0, 0, .3)); P.put(box(w * .56, .06, d * .5), '#6a4528', M4(-w * .08, .66, -d * .08, 0, 0, -.3)); P.put(box(.26, .3, .02), '#2e1f14', M4(-w * .08, .2, d * .15)); P.put(cyl(.13, .1, .06, 10), '#9aa0a6', M4(w * .28, .03, d * .25)); P.put(box(.3, .06, .06), '#e8e2d4', M4(w * .22, .05, -d * .25, .5)); fenceRing(P, w * .9, d * .9, .35); },
  school: (P, w, d) => { cabin(P, w * .82, d * .7, '#9a3a2a', { plank: true, wall: ['#d8c49a', '#cdb88e'], h: 1.25, windows: [-w * .1, w * .25] }); P.put(cyl(.03, .03, 1.1, 6), '#6a6a6a', M4(w * .32, 1.9, -d * .1)); P.put(cyl(.12, .1, .14, 8), '#d8b04a', M4(w * .32, 2.45, -d * .1)); },
  floodlight: (P, w, d) => { P.put(box(.5, .12, .5), '#8c8478', M4(0, .06, 0)); P.put(cyl(.05, .07, 2.4, 6), '#5f666e', M4(0, 1.2, 0)); P.put(box(.7, .08, .08), '#5f666e', M4(0, 2.35, 0)); for (const k of [-1, 1]) { P.put(box(.26, .2, .16), '#3a3a36', M4(k * .26, 2.25, .06, 0, -.4)); P.win(box(.2, .14, .02), M4(k * .26, 2.23, .15, 0, -.4)); } },
  turbine: (P, w, d) => { P.put(cyl(.24, .3, .2, 8), '#8c8478', M4(0, .1, 0)); P.put(cyl(.06, .1, 3, 8), '#e8e2d4', M4(0, 1.6, 0)); P.put(box(.18, .16, .4), '#d4d0c8', M4(0, 3.1, 0)); for (let i = 0; i < 3; i++) P.put(box(.08, 1.3, .03), '#f2efe8', M4(0, 3.1, .22, 0, 0, i * 2.094).multiply(new THREE.Matrix4().makeTranslation(0, .62, 0))); },
  solar: (P, w, d) => { for (let i = 0; i < 2; i++) { const x = -w * .22 + i * w * .44; for (const k of [-1, 1]) P.put(cyl(.03, .03, .55, 5), '#6a6a6a', M4(x + k * w * .14, .28, 0)); P.put(box(w * .38, .04, d * .55), '#2c3e6a', M4(x, .62, 0, 0, -.45)); for (let j = 1; j < 3; j++) P.put(box(w * .38, .045, .015), '#b8c4d8', M4(x, .62, -d * .27 + j * d * .18, 0, -.45)); } P.put(box(.3, .25, .2), '#5f666e', M4(w * .38, .12, d * .3)); },
  pole: (P, w, d) => { P.put(cyl(.06, .08, 2.6, 6), '#6a4528', M4(0, 1.3, 0)); P.put(box(.9, .07, .07), '#5e3e24', M4(0, 2.45, 0)); for (const k of [-.36, 0, .36]) P.put(cyl(.035, .035, .12, 6), '#e8e2d4', M4(k, 2.55, 0)); },
  /* 3D.77 power, fuel and ammo buildings (low detail toon parts) */
  pump: (P, w, d) => { P.put(box(w * .5, .14, d * .5), '#7d776d', M4(0, .07, 0)); P.put(cyl(.2, .22, .55, 10), '#5d7a8c', M4(-w * .1, .42, 0)); P.put(box(.34, .3, .26), '#4e6a4e', M4(w * .16, .3, -d * .05)); P.put(cyl(.05, .05, .7, 6), '#8f9aa6', M4(-w * .1, .9, 0)); P.put(cyl(.05, .05, w * .5, 6), '#8f9aa6', M4(0, 1.22, 0, 0, 0, Math.PI / 2)); P.put(cyl(.03, .03, .3, 6), '#2e2e2e', M4(w * .16, .5, -d * .05)); P.put(box(.12, .1, .02), '#e8c83a', M4(w * .16, .32, d * .085)); },
  greenhouse: (P, w, d) => { P.put(box(w * .86, .12, d * .8), '#8a847a', M4(0, .06, 0)); const H = 1.3; for (let i = 0; i < 5; i++) { const x = -w * .4 + i * w * .2; P.put(box(.05, H, .05), '#e8e2d4', M4(x, H / 2, -d * .38)); P.put(box(.05, H, .05), '#e8e2d4', M4(x, H / 2, d * .38)); } for (const k of [-1, 1]) P.put(box(w * .84, .04, d * .42), '#bfe3d8', M4(0, H + .15, k * d * .19, 0, k * .45)); P.put(box(w * .82, H * .9, .03), '#cfeee4', M4(0, H * .45, d * .38)); beds(P, w * .7, d * .5, 2); },
  coldstore: (P, w, d) => { cabin(P, w * .8, d * .74, '#8fa6b8', { plank: true, wall: ['#dfe7ec', '#d4dde3'], h: 1.2 }); P.put(box(.3, .3, .2), '#9aa0a6', M4(w * .3, 1.4, -d * .1)); for (let i = 0; i < 3; i++) P.put(box(.26, .02, .2), '#6f7a84', M4(w * .3, 1.3 + i * .08, -d * .1)); },
  fuelstill: (P, w, d) => { P.put(cyl(.3, .32, .7, 12), '#b0773e', M4(-w * .12, .35, 0)); P.put(new THREE.SphereGeometry(.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#c4884a', M4(-w * .12, .7, 0)); P.put(cyl(.03, .03, .6, 6), '#b0773e', M4(w * .1, .95, 0, 0, 0, 1.2)); P.put(cyl(.16, .16, .44, 10), '#8a3a2a', M4(w * .28, .22, d * .15)); P.put(dode(.12, 0), '#3a2a20', M4(-w * .12, .08, d * .3)); logPile(P, w * .2, -d * .3, 2); },
  ammobench: (P, w, d) => { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.put(cyl(.04, .05, .8, 6), '#6f4a2c', M4(x * w * .34, .4, z * d * .26)); P.put(box(w * .8, .08, d * .6), '#7a6a4e', M4(0, .82, 0)); P.put(box(.26, .3, .2), '#5d6b44', M4(-w * .2, 1.0, 0)); for (let i = 0; i < 4; i++) P.put(cyl(.025, .025, .1, 6), '#d8b04a', M4(w * .05 + i * .07, .91, d * .1)); P.put(box(.3, .2, .24), '#5d6b44', M4(w * .25, .1, d * .3)); },
  ammofactory: (P, w, d) => { stoneHall(P, w * .82, d * .72, '#4e555c', { h: 1.5, windows: [w * .2] }); P.put(cyl(.12, .14, 1.2, 8), '#5f666e', M4(-w * .3, 2.1, -d * .15)); P.put(box(.5, .3, .3), '#5d6b44', M4(w * .3, .15, d * .45)); P.put(box(.12, .1, .02), '#e8c83a', M4(-w * .1, 1.1, d * .37 + .02)); },
  generator: (P, w, d) => { P.put(box(w * .55, .5, d * .4), '#4e6a4e', M4(0, .32, 0)); P.put(box(w * .6, .08, d * .45), '#3a4a3a', M4(0, .6, 0)); for (const k of [-1, 1]) P.put(cyl(.09, .09, .06, 10), '#2e2e2e', M4(k * w * .2, .09, d * .22, 0, Math.PI / 2)); P.put(cyl(.04, .05, .5, 6), '#5f666e', M4(w * .18, .85, -d * .1)); P.put(cyl(.06, .06, .05, 8), '#2a2a2a', M4(w * .18, 1.1, -d * .1)); P.put(cyl(.025, .03, 1.5, 6), '#5a3b23', M4(-w * .36, .75, d * .3)); P.put(box(.16, .1, .16), '#ffe08a', M4(-w * .36, 1.52, d * .3)); for (let i = 0; i < 3; i++) P.put(box(.08, .12, .02), '#e8c36a', M4(-w * .1 + i * .1, .4, d * .2 + .01)); },
  radio: (P, w, d) => { const H = 4.2; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.put(cyl(.025, .035, Math.hypot(H, w * .3), 5), '#8f9aa6', M4(x * w * .15, H / 2, z * d * .15, 0, -z * .07, x * .07)); for (let i = 1; i < 6; i++) { const y = i * H / 6, k = 1 - y / H * .7; P.put(box(w * .3 * k + .05, .03, .03), '#c83a32', M4(0, y, d * .15 * k)); P.put(box(.03, .03, d * .3 * k + .05), '#c83a32', M4(w * .15 * k, y, 0)); }
    P.put(cyl(.2, .02, .12, 12).rotateX(Math.PI / 2), '#e8e2d4', M4(.1, H * .75, .12, .6)); P.put(box(.04, .04, .04), '#ff4a3a', M4(0, H + .05, 0)); P.put(box(w * .5, .55, d * .4), '#7a6a58', M4(-w * .1, .28, d * .25)); P.put(box(.2, .2, .04), '#3b2a1a', M4(-w * .1, .3, d * .45 + .02)); },
  hq: (P, w, d) => { tentG(P, w * .62, d * .55, '#b9a37a', { h: 1.4, col2: '#a8926a' }); flag(P, -w * .38, -d * .3); crates(P, w * .3, d * .3, 3); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; P.put(dode(.09, 0), '#8c8478', M4(-w * .3 + Math.cos(a) * .22, .06, d * .32 + Math.sin(a) * .22)); } },
  hq2: (P, w, d) => { cabin(P, w * .78, d * .6, '#7a4a2e', { h: 1.6, chimney: true, sign: '#e8c36a', windows: [w * .05, w * .25] }); flag(P, -w * .42, -d * .36, 2.8); P.put(box(w * .7, .08, .5), '#8a6038', M4(0, .32, d * .3 + .3)); logPile(P, w * .38, d * .38); },
  hq3: (P, w, d) => { stoneHall(P, w * .76, d * .66, '#4e555c', { h: 2.1, windows: [w * .05, w * .25] }); for (let i = 0; i < 7; i++) P.put(box(.18, .2, .18), '#9a948a', M4(-w * .38 + i * w * .76 / 6, 2.2, d * .33)); flag(P, 0, -d * .2, 3.4); },
  tent: (P, w, d) => { tentG(P, w * .78, d * .72, '#c9b48a'); },
  cabin: (P, w, d) => cabin(P, w * .82, d * .78, '#7a4a2e', { chimney: true }),
  stonehouse: (P, w, d) => stoneHall(P, w * .8, d * .76, '#6a4a3a', { chimney: true }),
  barrel: (P, w, d) => { P.put(cyl(.28, .26, .62, 12), '#7a5232', M4(0, .31, 0)); for (const y of [.12, .5]) P.put(cyl(.29, .29, .05, 12), '#4e555c', M4(0, y, 0)); P.put(new THREE.ConeGeometry(.42, .22, 12).rotateX(Math.PI), '#5d7a8c', M4(0, .74, 0)); },
  irrig: (P, w, d) => { beds(P, w * .86, d * .86, 4); P.put(box(w * .9, .1, d * .92), '#8a847a', M4(0, .03, 0)); for (const z of [-d * .2, d * .2]) P.put(box(w * .8, .04, .08), '#5d8aa8', M4(0, .07, z)); P.put(cyl(.25, .28, .4, 10), '#9a948a', M4(w * .4, .2, -d * .38)); },
  mess: (P, w, d) => { stoneHall(P, w * .8, d * .7, '#c47a2e', { chimney: true, windows: [w * .05, w * .28] }); P.put(box(w * .5, .05, .45), '#c8a46a', M4(w * .1, 1.25, d * .35 + .25, 0, -.35)); },
  crates: (P, w, d) => { crates(P, -w * .15, -d * .1, 3); crates(P, w * .12, d * .12, 2); P.put(box(.7, .04, .6), '#5d7a5a', M4(-w * .05, .63, -d * .05, .2, .1)); },
  warehouse: (P, w, d) => { stoneHall(P, w * .82, d * .76, '#4e555c', { h: 1.5, windows: [] }); crates(P, w * .25, d * .45, 3); },
  bench: (P, w, d) => { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.put(cyl(.04, .05, 1.3, 6), '#6f4a2c', M4(x * w * .36, .65, z * d * .3)); P.put(box(w * .82, .06, d * .72), '#7a6a4e', M4(0, 1.32, 0, 0, .12)); P.put(box(w * .5, .08, .4), '#8a6038', M4(0, .5, 0)); for (const k of [-1, 1]) P.put(box(.06, .5, .34), '#6f4a2c', M4(k * w * .22, .25, 0)); P.put(cyl(.12, .12, .05, 10), '#8f9aa6', M4(w * .12, .58, 0, 0, Math.PI / 2)); crates(P, -w * .3, d * .32, 1); },
  pallet: (P, w, d) => {   /* 3D.169 Pallet Yard: pallet stacks, a plank pile and a saw bench */
    const pal = (x, z, n) => { for (let i = 0; i < n; i++) { const y = i * .13; P.put(box(.62, .035, .46), i % 2 ? '#a8834f' : '#b08a55', M4(x, y + .1, z, i * .08)); for (const o of [-.2, 0, .2]) P.put(box(.62, .07, .07), '#7a5a3a', M4(x, y + .04, z + o, i * .08)); } };
    pal(-w * .24, d * .18, 4); pal(w * .02, -d * .24, 2);
    for (let i = 0; i < 4; i++) P.put(box(.8, .05, .12), i % 2 ? '#c49a62' : '#b8905a', M4(w * .26, .03 + i * .055, d * .2 + (i % 2) * .04, 0, .05 * i));
    P.put(box(.6, .06, .32), '#8a6a44', M4(w * .27, .48, -d * .2)); for (const [x, z] of [[-.25, -.12], [.25, -.12], [-.25, .12], [.25, .12]]) P.put(box(.05, .45, .05), '#5a3b23', M4(w * .27 + x, .23, -d * .2 + z));
    P.put(cyl(.13, .13, .02, 14), '#c8ccd0', M4(w * .27, .6, -d * .2, 0, 0, Math.PI / 2)); crates(P, -w * .3, -d * .3, 2); },
  lumber: (P, w, d) => { logPile(P, -w * .18, d * .1, 3); logPile(P, w * .22, -d * .15, 2); P.put(cyl(.2, .22, .3, 10), '#8a6038', M4(w * .3, .15, d * .3)); P.put(cyl(.02, .02, .5, 4), '#5a3b23', M4(w * .3, .45, d * .3, 0, 0, .4)); for (const [x, z] of [[-1, -1], [1, -1]]) P.put(cyl(.04, .05, 1.1, 6), '#6f4a2c', M4(x * w * .4, .55, z * d * .32)); P.put(box(w * .9, .05, .6), '#7a5a3a', M4(0, 1.1, -d * .28, 0, -.2)); },
  quarry: (P, w, d) => { rockPile(P, -w * .15, -d * .05, 6, 1.4); rockPile(P, w * .25, d * .2, 3, 1); P.put(box(.5, .22, .34), '#6f4a2c', M4(w * .3, .2, -d * .25)); for (const k of [-1, 1]) P.put(cyl(.1, .1, .04, 10), '#3a3a3a', M4(w * .3 + k * .18, .1, -d * .25 + .2, 0, Math.PI / 2)); P.put(dode(.4, 0).scale(1.6, .4, 1.2), '#6a6358', M4(0, .02, 0)); },
  house: (P, w, d) => cabin(P, w * .82, d * .78, '#b5532e', { chimney: true }),
  bonfire: (P, w, d) => {   // V3D.13: stone ring and a log pyre (the flames are fire FX, lit at night)
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; P.put(dode(.13, 0), i % 2 ? '#8c8478' : '#7a7368', M4(Math.cos(a) * .42, .08, Math.sin(a) * .42, a)); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI + .3; P.put(cyl(.06, .07, .62, 6), i % 2 ? '#6f4a2c' : '#5a3b23', M4(Math.cos(a) * .05, .2, Math.sin(a) * .05, a, 0, .9)); }
    P.put(new THREE.CircleGeometry(.36, 12).rotateX(-Math.PI / 2), '#3a2a20', M4(0, .02, 0)); },
  inn: (P, w, d) => { cabin(P, w * .84, d * .74, '#3f6e8a', { h: 1.85, chimney: true, sign: '#e8c36a', windows: [w * .02, w * .2, w * .34] });   // V3D.12: everyone's beds
    for (const wx of [-w * .28, w * .02, w * .3]) { P.put(box(.36, .3, .06), '#3b2a1a', M4(wx, 1.45, d * .37 + .08)); P.win(box(.26, .2, .04), M4(wx, 1.45, d * .37 + .105)); }
    P.put(box(.7, .08, .22), '#7b5232', M4(w * .25, .28, d * .37 + .38)); for (const k of [-1, 1]) P.put(box(.06, .26, .2), '#6f4a2c', M4(w * .25 + k * .3, .13, d * .37 + .38)); },
  water: (P, w, d) => { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.put(cyl(.05, .06, 1.1, 6), '#6f4a2c', M4(x * w * .25, .55, z * d * .25)); P.put(box(w * .6, .08, d * .6), '#7d5534', M4(0, 1.1, 0)); P.put(cyl(.38, .38, .7, 12), '#5d7a8c', M4(0, 1.5, 0)); P.put(new THREE.ConeGeometry(.5, .3, 12, 1, true), '#8f9aa6', M4(0, 2.0, 0, 0, Math.PI)); P.put(cyl(.04, .04, .9, 6), '#6f6a62', M4(.3, .5, .3)); },
  well: (P, w, d) => { P.put(cyl(.42, .46, .5, 12), '#8f8a80', M4(0, .25, 0)); P.put(cyl(.32, .32, .52, 12), '#2a3a44', M4(0, .26, 0)); for (const k of [-1, 1]) P.put(box(.08, 1.2, .08), '#6f4a2c', M4(k * .42, .85, 0)); P.put(box(1.1, .07, .07), '#6f4a2c', M4(0, 1.42, 0)); P.put(new THREE.ConeGeometry(.75, .45, 4), '#8a4a2a', M4(0, 1.7, 0, Math.PI / 4)); P.put(cyl(.09, .07, .16, 8), '#7a5232', M4(.1, .9, 0)); },
  farm: (P, w, d) => { beds(P, w * .9, d * .9, 2); },
  field: (P, w, d) => { beds(P, w * .86, d * .86, 4); fenceRing(P, w * .96, d * .96, .5); P.put(box(.06, 1.1, .06), '#6f4a2c', M4(w * .3, .55, -d * .3)); P.put(box(.6, .06, .06), '#6f4a2c', M4(w * .3, .85, -d * .3)); P.put(new THREE.IcosahedronGeometry(.12, 0), '#d9b45a', M4(w * .3, 1.18, -d * .3)); },
  medic: (P, w, d, o = {}) => {   /* 3D.41 Medical Tent (1x1), toon parts: white canvas field tent with red crosses, a cot, a supply crate and an IV stand */
    const tw = w * .74, td = d * .62, H = 1.0, gz = -d * .06; P.put(box(w * .86, .04, d * .82), '#8f8a7e', M4(0, .02, 0));   // canvas ground sheet
    { const P2 = { put: (g, c, m) => P.put(g, c, new THREE.Matrix4().makeTranslation(0, 0, gz).multiply(m)) }; tentG(P2, tw, td, '#ece7da', { h: H, col2: '#d8d1c0' }); }
    const fz = gz + td / 2 + .012; P.put(box(.26, .07, .02), '#c8352c', M4(0, H * .66, fz)); P.put(box(.07, .26, .02), '#c8352c', M4(0, H * .66, fz));   // cross over the door
    for (const k of [-1, 1]) { const ang = Math.atan2(H, tw / 2); P.put(box(.22, .02, .06), '#c8352c', M4(k * tw * .25, H * .52, gz, 0, 0, -k * ang)); P.put(box(.06, .02, .22), '#c8352c', M4(k * tw * .25, H * .52, gz, 0, 0, -k * ang)); }   // crosses on both roof sides
    P.put(cyl(.025, .025, 1.5, 6), '#6f4a2c', M4(-w * .38, .75, -d * .3)); P.put(box(.34, .22, .02), '#f4f1e8', M4(-w * .38 + .18, 1.36, -d * .3)); P.put(box(.16, .05, .025), '#c8352c', M4(-w * .38 + .18, 1.36, -d * .3)); P.put(box(.05, .16, .025), '#c8352c', M4(-w * .38 + .18, 1.36, -d * .3));   // red-cross flag
    const cx = w * .3, cz = d * .3; if (o.cotOut) { const qx = w * .12, qz = d * .43; P.put(box(.62, .05, .3), '#d9d4c6', M4(qx, .26, qz)); P.put(box(.14, .04, .26), '#f4f1e8', M4(qx - .22, .3, qz)); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.put(box(.03, .24, .03), '#5a5650', M4(qx + x * .28, .12, qz + z * .13)); }   /* owner 19 Dec: the cot clear of the tent */
    else { P.put(box(.3, .05, .62), '#d9d4c6', M4(cx, .26, cz)); P.put(box(.26, .04, .14), '#f4f1e8', M4(cx, .3, cz - .22)); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.put(box(.03, .24, .03), '#5a5650', M4(cx + x * .13, .12, cz + z * .28)); }   // cot with a pillow
    P.put(box(.3, .24, .24), '#f2efe6', M4(-w * .3, .12, d * .3)); P.put(box(.16, .05, .01), '#c8352c', M4(-w * .3, .14, d * .3 + .125)); P.put(box(.05, .16, .01), '#c8352c', M4(-w * .3, .14, d * .3 + .125));   // supply crate
    P.put(cyl(.012, .012, .9, 5), '#9aa0a6', M4(cx + .26, .45, cz - .3)); P.put(box(.12, .02, .02), '#9aa0a6', M4(cx + .26, .9, cz - .3)); P.put(box(.07, .12, .04), '#bfe3f2', M4(cx + .3, .8, cz - .3));   // IV stand
  },
  clinic: (P, w, d) => cabin(P, w * .86, d * .72, '#d9d2c2', { plank: true, wall: ['#e8e2d4', '#e8e2d4'], cross: true, windows: [w * .1, w * .32] }),
  hospital: (P, w, d) => { cabin(P, w * .84, d * .8, '#c83a32', { plank: true, wall: ['#ece6d8', '#ece6d8'], h: 2.1, cross: true, windows: [w * .05, w * .3] }); },
  canteen: (P, w, d) => { cabin(P, w * .8, d * .7, '#c47a2e', { chimney: true, windows: [w * .05, w * .28] }); P.put(box(w * .5, .05, .45), '#c8a46a', M4(w * .1, 1.15, d * .35 + .25, 0, -.35)); },
  armory: (P, w, d) => { cabin(P, w * .82, d * .74, '#4e555c', { plank: true, wall: ['#6c6f70', '#6c6f70'], sign: '#3d4a52', windows: [w * .3] }); crates(P, w * .32, d * .45, 2); },
  workshop: (P, w, d) => { cabin(P, w * .82, d * .72, '#7a6a4e', { sign: '#c47a2e', windows: [w * .3] }); P.put(box(.8, .45, .35), '#8a6038', M4(w * .05, .22, d * .45)); P.put(cyl(.16, .16, .06, 10), '#8f9aa6', M4(w * .05 + .3, .5, d * .45, 0, Math.PI / 2)); },
  storage: (P, w, d) => { cabin(P, w * .8, d * .74, '#7a4a2e', { windows: [] }); crates(P, w * .22, d * .45, 3); },
  scrapyard: (P, w, d) => { fenceRing(P, w * .94, d * .9, .7); for (let i = 0; i < 5; i++) { const x = -w * .3 + i * w * .15, s = .6 + hash(i, 7) * .5; P.put(dode(.28 * s, 0).scale(1.3, .7, 1), i % 2 ? '#6c6f70' : '#7d5f48', M4(x, .15 * s, (hash(i, 3) - .5) * d * .4, i)); } P.put(cyl(.2, .2, .1, 12), '#2a2a2a', M4(w * .3, .05, d * .2)); P.put(cyl(.2, .2, .1, 12), '#2a2a2a', M4(w * .3, .15, d * .2)); },
  gym: (P, w, d) => { P.put(box(w * .9, .12, d * .9), '#8a6a48', M4(0, .06, 0)); P.put(cyl(.03, .03, .9, 6), '#5f666e', M4(0, .45, -.1, 0, 0, Math.PI / 2)); for (const k of [-.42, .42]) P.put(cyl(.16, .16, .08, 12), '#2a2a2a', M4(k, .45, -.1, 0, 0, Math.PI / 2)); for (const k of [-1, 1]) P.put(box(.06, .5, .06), '#5f666e', M4(k * .35, .25, -.1)); P.put(box(.5, .12, .25), '#7a3a32', M4(0, .18, .3)); },
  library: (P, w, d) => cabin(P, w * .8, d * .76, '#3e5a8a', { sign: '#e8e2d4' }),
  lounge: (P, w, d) => { cabin(P, w * .8, d * .7, '#4f7a4a', {}); P.put(box(.7, .1, .25), '#7b5232', M4(w * .15, .25, d * .45)); },
  range: (P, w, d) => { P.put(box(w * .9, .05, .3), '#7b5232', M4(0, .5, d * .32)); for (const k of [-1, 0, 1]) { P.put(box(.05, .7, .05), '#6f4a2c', M4(k * w * .3, .35, -d * .3)); P.put(cyl(.2, .2, .04, 14), '#e8e2d4', M4(k * w * .3, .75, -d * .3, 0, Math.PI / 2)); P.put(cyl(.1, .1, .05, 14), '#c83a32', M4(k * w * .3, .75, -d * .3 + .01, 0, Math.PI / 2)); } },
  track: (P, w, d) => { for (let i = 0; i < 3; i++) { const x = -w * .3 + i * w * .3; for (const k of [-1, 1]) P.put(box(.05, .45, .05), '#6f4a2c', M4(x, .22, k * .3)); P.put(box(.06, .06, .7), '#c47a2e', M4(x, .42, 0)); } P.put(cyl(.1, .1, w * .7, 7), '#7b5232', M4(0, .1, d * .3, 0, 0, Math.PI / 2)); },
  sparring: (P, w, d) => { P.put(box(w * .8, .2, d * .8), '#7a6a58', M4(0, .1, 0)); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.put(cyl(.05, .05, .8, 6), '#c83a32', M4(x * w * .38, .5, z * d * .38)); for (const y of [.5, .75]) { P.put(box(w * .76, .03, .03), '#e8e2d4', M4(0, y, -d * .38)); P.put(box(w * .76, .03, .03), '#e8e2d4', M4(0, y, d * .38)); P.put(box(.03, .03, d * .76), '#e8e2d4', M4(-w * .38, y, 0)); P.put(box(.03, .03, d * .76), '#e8e2d4', M4(w * .38, y, 0)); } },
  barracks: (P, w, d) => { cabin(P, w * .86, d * .62, '#3e5a3e', { windows: [w * .05, w * .25, w * .4] }); crates(P, -w * .36, d * .38, 2); },
};

/* LOOK STUDY (owner, 17 Dec: "Some of them are too bland. Like the scrap yard doesn't look like anything. The gym is just showing a chest
   dress rack"): the open-air workplaces redrawn as real places. Only with ?look=2. */
const bx = (P, w, h, d, col, x, y, z, ry = 0, rx = 0, rz = 0) => P.put(box(w, h, d), col, M4(x, y, z, ry, rx, rz));
const cy = (P, r0, r1, h, col, x, y, z, ry = 0, rx = 0, rz = 0) => P.put(cyl(r0, r1, h, 14), col, M4(x, y, z, ry, rx, rz));
function rodP(P, x0, y0, z0, x1, y1, z1, r, col) { const v = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0), L = v.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  P.put(cyl(r, r, L, 8), col, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, new THREE.Vector3(1, 1, 1))); }
const RUST = ['#7a4a2a', '#6a3f26', '#8a5a32', '#5a3a28'], STEEL = ['#6c6f70', '#7d858e', '#5d6570', '#8a9499'];
function tyreP(P, x, y, z, rx = Math.PI / 2, ry = 0) { P.put(new THREE.TorusGeometry(.2, .085, 10, 24), '#232325', M4(x, y, z, ry, rx)); P.put(cyl(.11, .11, .1, 12), '#6a6e72', M4(x, y, z, ry, rx)); }
function drumP(P, x, z, col, tip = 0) { cy(P, .22, .22, .66, col, x, tip ? .22 : .33, z, 0, 0, tip ? Math.PI / 2 : 0); for (const k of [-.2, .2]) cy(P, .23, .23, .03, '#2a2a2a', x + (tip ? k : 0), tip ? .22 : .33 + k, z, 0, 0, tip ? Math.PI / 2 : 0); }
function leanTo(P, w, d, H, col, post = '#5a3b23', ox = 0, oz = 0) { for (const [x, z] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) bx(P, .12, H - (z > 0 ? .3 : 0), .12, post, ox + x, (H - (z > 0 ? .3 : 0)) / 2, oz + z);
  const ang = Math.atan2(.3, d); bx(P, w + .3, .07, Math.hypot(d, .3) + .3, col, ox, H - .15, oz, 0, ang); }
const BUILD2 = {
  scrapyard: (P, w, d) => { fenceRing(P, w * .94, d * .9, .7);
    // a crushed car on its side, a stack of tyres, sheet metal leaning on the fence, drums, an engine block, scrap heaps, and an A-frame hoist with a chain and hook
    bx(P, 1.9, .55, .9, '#7a4a3a', -w * .18, .3, -d * .2, .25, 0, .08); bx(P, 1.2, .3, .8, '#5a3a32', -w * .18 - .1, .7, -d * .2, .25, 0, .1); bx(P, 1.0, .25, .05, '#2a3238', -w * .18, .5, -d * .2 + .47, .25);
    for (let i = 0; i < 4; i++) tyreP(P, w * .3 + (i % 2) * .05, .1 + i * .17, -d * .28, Math.PI / 2 + (i % 2) * .08);
    tyreP(P, w * .3 + .5, .25, -d * .28 + .1, 0, .3);
    for (let i = 0; i < 4; i++) bx(P, .8, 1.0, .03, STEEL[i], -w * .35 + i * .3, .45, d * .38, (hash(i, 2) - .5) * .4, -.3);
    drumP(P, w * .1, d * .2, RUST[0]); drumP(P, w * .1 + .45, d * .2 + .1, '#3d5a78'); drumP(P, w * .1 + .2, d * .2 + .55, RUST[2], 1);
    bx(P, .6, .4, .45, '#4a4e54', w * .32, .2, d * .1); for (let i = 0; i < 3; i++) cy(P, .07, .07, .5, '#3d4046', w * .32 - .18 + i * .18, .45, d * .1, 0, 0, 0);
    for (let i = 0; i < 9; i++) { const a = i * 1.7, r = .3 + hash(i, 5) * .5; P.put(lump(.18 + hash(i, 9) * .14, i, .3).scale(1.3, .6, 1), (i % 3 ? RUST : STEEL)[i % 4], M4(-w * .05 + Math.cos(a) * r, .08, d * .02 + Math.sin(a) * r * .7)); }
    for (let i = 0; i < 6; i++) bx(P, .5 + hash(i, 3) * .4, .03, .06, STEEL[i % 4], -w * .05 + (hash(i, 7) - .5), .25 + i * .03, d * .02 + (hash(i, 1) - .5) * .6, i * 1.1, 0, .3);
    const hx = w * .05, hz = -d * .05; rodP(P, hx - .7, 0, hz - .4, hx, 2.2, hz, .05, '#8a5a32'); rodP(P, hx + .7, 0, hz - .4, hx, 2.2, hz, .05, '#8a5a32'); rodP(P, hx, 0, hz + .7, hx, 2.2, hz, .05, '#8a5a32');
    for (let i = 0; i < 6; i++) bx(P, .04, .1, .02, '#3a3a3a', hx, 2.05 - i * .1, hz + .05); bx(P, .14, .06, .06, '#c9a640', hx, 1.42, hz + .05); bx(P, .05, .14, .05, '#3a3a3a', hx + .04, 1.33, hz + .05);
    bx(P, .9, .4, .04, '#c9a640', 0, .9, d * .46); bx(P, .7, .06, .045, '#3a3a3a', 0, .95, d * .462); },
  gym: (P, w, d) => { // a rubber floor under a lean-to: a bench press, a squat rack with plates, a dumbbell rack, a hanging bag, kettlebells and a flip tyre
    bx(P, w * .92, .06, d * .9, '#3a3c40', 0, .03, 0); for (let i = 0; i < 4; i++) bx(P, w * .92, .005, .02, '#2a2c30', 0, .062, -d * .45 + (i + 1) * d * .18);
    const bz = -d * .18;   /* owner 19 Dec: no roof over the gym, so the weights, the bag and the rack show */
    bx(P, 1.1, .08, .3, '#2a2a2e', -w * .12, .42, bz); for (const k of [-.45, .45]) bx(P, .06, .42, .06, '#5d6570', -w * .12 + k, .21, bz); bx(P, .3, .08, .3, '#7a1f1c', -w * .12 + .4, .47, bz);
    for (const k of [-.3, .3]) bx(P, .05, .9, .05, '#5d6570', -w * .12 - .45, .45, bz + k); cy(P, .025, .025, 1.6, '#b9c2c8', -w * .12 - .45, .82, bz, 0, Math.PI / 2); for (const k of [-.7, .7]) { cy(P, .2, .2, .06, '#22252a', -w * .12 - .45, .82, bz + k, 0, Math.PI / 2); cy(P, .15, .15, .05, '#c83a32', -w * .12 - .45, .82, bz + k * 1.08, 0, Math.PI / 2); }
    const sx = w * .22; for (const k of [-.45, .45]) { bx(P, .08, 1.7, .08, '#4a5058', sx + k, .85, bz); bx(P, .08, .08, .5, '#4a5058', sx + k, .03, bz); } bx(P, 1.0, .06, .06, '#4a5058', sx, 1.7, bz);
    cy(P, .025, .025, 1.5, '#b9c2c8', sx, 1.25, bz + .05, 0, 0, Math.PI / 2); for (const k of [-.6, .6]) cy(P, .2, .2, .07, '#22252a', sx + k, 1.25, bz + .05, 0, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) cy(P, .2 - i * .02, .2 - i * .02, .06, '#2a2a2e', sx + .75, .2 + i * .065, bz + .35);
    const rx = -w * .32, rz = d * .25; bx(P, 1.0, .06, .3, '#4a5058', rx, .5, rz); bx(P, 1.0, .06, .3, '#4a5058', rx, .25, rz); for (const k of [-.45, .45]) bx(P, .05, .55, .05, '#4a5058', rx + k, .27, rz);
    for (let i = 0; i < 4; i++) for (const y of [.56, .31]) { cy(P, .03, .03, .22, '#8a9499', rx - .36 + i * .24, y + .04, rz, Math.PI / 2, 0, Math.PI / 2); for (const k of [-.09, .09]) cy(P, .05, .05, .05, '#22252a', rx - .36 + i * .24 + k, y + .04, rz, 0, 0, Math.PI / 2); }
    const px = w * .32, pz = d * .25; rodP(P, px - .4, 0, pz - .4, px, 2.0, pz, .04, '#4a5058'); rodP(P, px + .4, 0, pz - .4, px, 2.0, pz, .04, '#4a5058'); rodP(P, px, 0, pz + .5, px, 2.0, pz, .04, '#4a5058');
    bx(P, .02, .35, .02, '#3a3a3a', px, 1.82, pz); cy(P, .18, .18, .75, '#7a1f1c', px, 1.25, pz); cy(P, .19, .19, .05, '#2a2a2a', px, 1.62, pz);
    for (let i = 0; i < 3; i++) { P.put(new THREE.SphereGeometry(.1, 14, 10), '#2a2a2e', M4(-w * .05 + i * .28, .1, d * .38)); P.put(new THREE.TorusGeometry(.06, .018, 6, 14), '#2a2a2e', M4(-w * .05 + i * .28, .2, d * .38)); }
    P.put(new THREE.TorusGeometry(.42, .17, 10, 26), '#232325', M4(w * .05, .17, d * .14, .3, Math.PI / 2)); },
  lumber: (P, w, d) => { // long logs on bearers, a sawhorse with a log and a bucksaw, a chopping block with an axe in it, firewood stacked under a little roof, chips on the ground
    for (const k of [-.5, .5]) bx(P, .2, .14, 1.6, '#5a3b23', -w * .2 + k * 1.2, .07, -d * .25);
    for (let i = 0; i < 5; i++) cy(P, .17, .19, 2.4, i % 2 ? '#7a5230' : '#8a6038', -w * .2, .28 + (i > 2 ? .3 : 0), -d * .25 - .55 + (i % 3) * .37 + (i > 2 ? .18 : 0), 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) P.put(cyl(.175, .175, .01, 14), '#d9b07a', M4(-w * .2 + 1.205, .28 + (i > 2 ? .3 : 0), -d * .25 - .55 + (i % 3) * .37 + (i > 2 ? .18 : 0), 0, 0, Math.PI / 2));
    const sx = w * .15, sz = d * .05; for (const k of [-.35, .35]) { rodP(P, sx + k - .2, 0, sz - .2, sx + k, .6, sz, .03, '#6a4528'); rodP(P, sx + k + .2, 0, sz + .2, sx + k, .6, sz, .03, '#6a4528'); }
    cy(P, .14, .15, 1.3, '#8a6038', sx, .72, sz, 0, 0, Math.PI / 2); bx(P, .7, .1, .015, '#b9c2c8', sx + .1, .9, sz + .15, 0, 0, .1); P.put(new THREE.TorusGeometry(.25, .015, 6, 18, Math.PI), '#7a5230', M4(sx + .1, .95, sz + .15));
    const cx2 = -w * .25, cz2 = d * .25; cy(P, .26, .28, .45, '#7a5230', cx2, .23, cz2); P.put(cyl(.26, .26, .01, 14), '#d9b07a', M4(cx2, .455, cz2)); bx(P, .04, .5, .04, '#6a4528', cx2 + .05, .62, cz2, 0, 0, -.4); bx(P, .2, .12, .03, '#8a9499', cx2 - .05, .45, cz2);
    for (let i = 0; i < 5; i++) { const x = cx2 + .2 + (hash(i, 3) - .3) * .8, z = cz2 + .1 + (hash(i, 6) - .5) * .5; bx(P, .3, .08, .1, '#c8a46a', x, .04, z, hash(i, 1) * 3); }
    const fx = w * .25, fz = d * .32; leanTo(P, 1.5, .7, 1.4, '#6a5238', '#5a3b23', fx, fz); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { cy(P, .08, .08, .55, (r + i) % 2 ? '#7a5230' : '#8a6038', fx - .55 + i * .2 + (r % 2) * .1, .09 + r * .15, fz, 0, Math.PI / 2); P.put(cyl(.075, .075, .01, 10), '#d9b07a', M4(fx - .55 + i * .2 + (r % 2) * .1, .09 + r * .15, fz + .28, 0, Math.PI / 2)); } },
  quarry: (P, w, d) => { // a stepped cut in the rock, cut blocks stacked on pallets, a hand winch on a tripod, a barrow and a pick, rubble
    bKeep = true;   /* the rock itself is never wrecked */
    for (let k = 0; k < 3; k++) bx(P, w * (.7 - k * .18), .3, d * (.6 - k * .14), ['#8c8478', '#9a9080', '#a39b8e'][k], -w * .05, .15 + k * .3, -d * .1); bKeep = false;
    for (let k = 0; k < 3; k++) for (let i = 0; i < 9 - k * 2; i++) { const W = w * (.7 - k * .18), D = d * (.6 - k * .14); P.put(dode(.12 + hash(i, k + 7) * .07, 0).scale(1.3, .7, 1), ['#7c7468', '#8c8478', '#968e82'][(i + k) % 3], M4(-w * .05 - W / 2 + (i + .5) * W / (9 - k * 2), .3 * (k + 1) - .02, -d * .1 + D / 2 - .02, i)); }   /* owner 19 Dec ("make it look like they're like actual stones"): rough rock along each step edge */
    const rb = (x, y, z, sx, sy, sz, i) => { const c = ['#b5ad9e', '#a8a092', '#bdb5a6'][i % 3]; P.put(new RoundedBoxGeometry(sx, sy, sz, 2, .03), c, M4(x, y + sy / 2, z, (hash(i, 3) - .5) * .25)); P.put(new RoundedBoxGeometry(sx * .9, .012, sz * .9, 1, .005), '#9a9284', M4(x, y + sy * .55, z, (hash(i, 3) - .5) * .25)); };
    for (let i = 0; i < 4; i++) rb(-w * .05 - .45 + i * .3, .9, -d * .12, .26, .15, .18, i);
    bx(P, 1.0, .1, .7, '#8a6a44', w * .28, .05, d * .25); for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++) rb(w * .28 - .32 + i * .32 + r * .16, .1 + r * .2, d * .25, .3, .2, .3, i + r * 3);
    const tx = w * .3, tz = -d * .2; for (const [ax, az] of [[-.5, -.3], [.5, -.3], [0, .5]]) rodP(P, tx + ax, 0, tz + az, tx, 2.0, tz, .045, '#6a4528'); cy(P, .06, .06, .4, '#4a4e54', tx, 1.8, tz, 0, 0, Math.PI / 2); cy(P, .012, .012, .75, '#3a3a3a', tx, 1.42, tz); P.put(new THREE.TorusGeometry(.05, .012, 6, 12, Math.PI * 1.5), '#5a5f66', M4(tx, 1.02, tz)); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rodP(P, tx, 1.0, tz, tx + a * .11, .72, tz + b * .08, .008, '#3a3a3a'); rb(tx, .5, tz, .26, .22, .2, 4);   /* the block hangs on a hook and slings, clearly */
    bx(P, .6, .25, .4, '#4d7a52', -w * .3, .35, d * .3, 0, 0, -.12); cy(P, .14, .14, .06, '#22252a', -w * .3 + .35, .14, d * .3, 0, Math.PI / 2); for (const k of [-.15, .15]) bx(P, .8, .04, .04, '#6a4528', -w * .3 - .4, .35, d * .3 + k, 0, 0, .15);
    bx(P, .04, .7, .04, '#6a4528', -w * .05, .35, d * .38, 0, 0, .6); bx(P, .5, .05, .05, '#5d6570', -w * .05 - .2, .65, d * .38, 0, 0, .6);
    for (let i = 0; i < 10; i++) P.put(lump(.08 + hash(i, 2) * .1, i * 3, .3), ['#8c8478', '#9a9080', '#7c7468'][i % 3], M4((hash(i, 5) - .5) * w * .8, .05, d * .1 + (hash(i, 8) - .5) * d * .5)); },
  range: (P, w, d) => {   // owner 19 Dec ("make it look like a real gun range, with shooting lanes, sandbags and paper targets": "Yeah"): a sandbag berm, three lanes of paper silhouette targets on frames, lane lines, a firing line of booths under a flat cover, a rifle on the counter, ammo boxes
    const L = w * .86, fz = d * .3, bz = -d * .42;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 11 - (r % 2); i++) bx(P, L / 10.5, .17, .32, r % 2 ? '#b5a47a' : '#c9b98a', -L / 2 + L / 21 + i * L / 10.5 + (r % 2) * L / 21, .09 + r * .16, bz + r * .02, (hash(i, r) - .5) * .1);
    for (let k = 0; k < 3; k++) { const x = (k - 1) * L / 3, tz = -d * .22; for (const j of [-1, 1]) bx(P, .04, 1.1, .04, '#8a6038', x + j * .22, .55, tz); bx(P, .48, .04, .04, '#8a6038', x, 1.08, tz);
      bx(P, .4, .55, .01, '#f2ede0', x, .78, tz + .02); bx(P, .2, .32, .012, '#2a2a2a', x, .7, tz + .025); P.put(new THREE.CircleGeometry(.08, 12), '#2a2a2a', M4(x, .93, tz + .025)); bx(P, .06, .06, .014, '#c83a32', x, .72, tz + .03); for (let h = 0; h < 3; h++) bx(P, .02, .02, .016, '#f2ede0', x - .05 + h * .05, .65 + (h % 2) * .08, tz + .03);
      bx(P, .3, .12, .01, '#e8e2d4', x, .06, tz + .4); }
    for (let k = 0; k <= 3; k++) bx(P, .03, .01, d * .58, '#e8e2d4', -L / 2 + k * L / 3, .01, 0);
    bx(P, L, .07, .28, '#7b5232', 0, .7, fz); for (let k = 0; k <= 3; k++) { const x = -L / 2 + k * L / 3; bx(P, .05, 1.6, .05, '#5a6066', x, .8, fz + .25); bx(P, .04, .9, .45, '#8a8f8a', x, .45, fz + .05); }
    bx(P, L + .1, .06, .7, '#6a7076', 0, 1.62, fz + .1); bx(P, L + .1, .1, .04, '#e8c33a', 0, 1.57, fz - .24);
    bx(P, .9, .05, .06, '#3a2a1e', -L / 3, .76, fz, .1); bx(P, .25, .07, .07, '#2a2a2a', -L / 3 + .3, .76, fz, .1); bx(P, .1, .08, .1, '#5a3b23', -L / 3 - .15, .78, fz - .05);
    for (let i = 0; i < 3; i++) { bx(P, .26, .14, .16, '#5d6b44', L / 3 - .2 + i * .14, .07 + (i === 2 ? .14 : 0), fz + .5 - (i === 2 ? .04 : 0)); bx(P, .1, .04, .005, '#e8c33a', L / 3 - .2 + i * .14, .08 + (i === 2 ? .14 : 0), fz + .58 - (i === 2 ? .04 : 0)); }
    for (let i = 0; i < 3; i++) bx(P, .08, .03, .03, '#e8c33a', (i - 1) * L / 3, 1.53, fz - .24); },
  track: (P, w, d) => { // an oval cinder track with lane lines, hurdles, start blocks and a finish post with a stopwatch board
    const a = w * .46, c = d * .4; for (let i = 0; i < 40; i++) { const t = i / 40 * 6.283, t2 = (i + 1) / 40 * 6.283; for (const [rr, col, h] of [[1, '#a0553a', .03], [.82, '#b06040', .031]]) { const x0 = Math.cos(t) * a * rr, z0 = Math.sin(t) * c * rr, x1 = Math.cos(t2) * a * rr, z1 = Math.sin(t2) * c * rr, L = Math.hypot(x1 - x0, z1 - z0); P.put(new THREE.BoxGeometry(L + .02, h, .55 * (rr === 1 ? 1 : .9)), col, M4((x0 + x1) / 2, h / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0))); }
      for (const rr of [1.12, .91, .7]) { const x0 = Math.cos(t) * a * rr, z0 = Math.sin(t) * c * rr, x1 = Math.cos(t2) * a * rr, z1 = Math.sin(t2) * c * rr, L = Math.hypot(x1 - x0, z1 - z0); P.put(new THREE.BoxGeometry(L, .034, .03), '#ece6d8', M4((x0 + x1) / 2, .02, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0))); } }
    for (const [x, z] of [[-.2, -c * .92], [.6, -c * .92]]) { for (const k of [-.25, .25]) bx(P, .04, .45, .04, '#ece6d8', x, .22, z + k); bx(P, .04, .1, .55, '#c83a32', x, .44, z); }
    for (const k of [-.2, .2]) bx(P, .2, .1, .14, '#4a5058', -a * .5, .06, c * .9 + k, 0, 0, .3); bx(P, .06, 1.4, .06, '#ece6d8', a * .3, .7, c * 1.1); bx(P, .5, .35, .04, '#2a2a2a', a * .3, 1.35, c * 1.1); bx(P, .3, .08, .045, '#c9a640', a * .3, 1.38, c * 1.1); },
  ammobench: (P, w, d) => { // a reloading bench: a heavy top, a press bolted to it, trays of brass, shelves of tins behind, a hanging lamp, a stool
    bx(P, w * .7, .08, .7, '#7a5a3a', 0, .82, 0); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(P, .08, .82, .08, '#5a3b23', x * w * .32, .41, z * .3); bx(P, w * .66, .05, .6, '#6a4a2e', 0, .3, 0);
    bx(P, .12, .06, .2, '#4a5058', -.3, .89, 0); bx(P, .06, .4, .06, '#4a5058', -.3, 1.1, -.05); bx(P, .14, .1, .14, '#4a5058', -.3, 1.3, 0); bx(P, .4, .03, .03, '#8a9499', -.12, 1.3, 0, 0, 0, -.3);
    for (let i = 0; i < 2; i++) { bx(P, .3, .04, .2, '#3a3a3a', .15 + i * .35, .88, .1); for (let j = 0; j < 8; j++) cy(P, .015, .015, .05, '#c9a640', .07 + i * .35 + (j % 4) * .05, .92, .05 + Math.floor(j / 4) * .07); }
    for (let r = 0; r < 3; r++) { bx(P, w * .66, .04, .25, '#6a4a2e', 0, 1.2 + r * .35, -.42); for (let i = 0; i < 5; i++) bx(P, .2, .16, .16, ['#5f6b3e', '#4a5a3a', '#6a6a4a'][(i + r) % 3], -w * .28 + i * w * .14, 1.3 + r * .35, -.42); }
    for (const k of [-1, 1]) bx(P, .05, 1.3, .05, '#5a3b23', k * w * .33, 1.35, -.5); cy(P, .01, .01, .5, '#2a2a2a', .3, 1.95, 0); P.put(new THREE.ConeGeometry(.16, .14, 14, 1, true), '#3d5a40', M4(.3, 1.65, 0)); cy(P, .05, .05, .04, '#ffe9a0', .3, 1.58, 0);
    cy(P, .17, .17, .05, '#6a4a2e', -.1, .55, .55); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; rodP(P, -.1 + Math.cos(a) * .2, 0, .55 + Math.sin(a) * .2, -.1, .53, .55, .025, '#5a3b23'); } },
  bench: (P, w, d) => { // a carpenter's bench with a vice, a pegboard of tools, a sawhorse with a plank, a red toolbox, sawdust
    bx(P, w * .7, .1, .65, '#9a7a52', 0, .8, -d * .1); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(P, .09, .8, .09, '#6a4a2e', x * w * .32, .4, -d * .1 + z * .27); bx(P, w * .66, .05, .55, '#7a5a3a', 0, .28, -d * .1);
    bx(P, .22, .18, .16, '#3d5a78', w * .3, .9, -d * .1 + .33); bx(P, .05, .05, .3, '#8a9499', w * .3, .9, -d * .1 + .45);
    bx(P, w * .66, 1.0, .05, '#b8946a', 0, 1.45, -d * .1 - .36); for (let i = 0; i < 14; i++) { const x = -w * .3 + (i % 7) * w * .1, y = 1.25 + Math.floor(i / 7) * .4; bx(P, i % 3 ? .04 : .25, i % 3 ? .28 : .05, .04, ['#5d6570', '#8a5a32', '#c83a32', '#3a3a3a'][i % 4], x, y, -d * .1 - .32, 0, 0, (hash(i, 3) - .5) * .4); }
    const sx = -w * .15, sz = d * .3; for (const k of [-.4, .4]) { rodP(P, sx + k, 0, sz - .2, sx + k, .55, sz, .03, '#6a4528'); rodP(P, sx + k, 0, sz + .2, sx + k, .55, sz, .03, '#6a4528'); bx(P, .1, .06, .1, '#6a4528', sx + k, .56, sz); }
    bx(P, 1.3, .04, .25, '#c8a46a', sx, .6, sz, .1); bx(P, .5, .25, .22, '#b8322a', w * .25, .13, d * .3); bx(P, .3, .04, .04, '#2a2a2a', w * .25, .28, d * .3);
    for (let i = 0; i < 8; i++) bx(P, .12, .01, .06, '#d9b07a', (hash(i, 1) - .5) * w * .6, .006, (hash(i, 4) - .2) * d * .4, i); },
  crates: (P, w, d) => { // crates stacked under a tarp roof, one open with tins, barrels, a hand truck
    leanTo(P, w * .75, d * .6, 1.9, '#4f6b4a'); for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) { const x = -w * .25 + i * .55, z = -d * .1; bx(P, .5, .45, .5, ['#9a6d3e', '#8a6038', '#a57a48'][(i + r) % 3], x, .23 + r * .46, z + (r ? .03 : 0), r * .1); bx(P, .52, .04, .52, '#6a4528', x, .45 + r * .46, z); }
    bx(P, .5, .3, .4, '#a57a48', w * .25, .15, d * .3); bx(P, .5, .04, .4, '#6a4528', w * .25 + .2, .4, d * .3 + .1, 0, 0, .6); for (let i = 0; i < 4; i++) cy(P, .06, .06, .1, '#b9c2c8', w * .25 - .12 + (i % 2) * .15, .32, d * .3 - .06 + Math.floor(i / 2) * .13);
    drumP(P, -w * .17, d * .3, '#5a6e7a'); drumP(P, -w * .17 + .46, d * .34, '#7a4a32');   /* owner 19 Dec: clear of the post */
    rodP(P, w * .35, .1, -d * .3, w * .35 + .1, 1.1, -d * .3 + .1, .025, '#4a5058'); rodP(P, w * .35 + .35, .1, -d * .3, w * .35 + .45, 1.1, -d * .3 + .1, .025, '#4a5058'); bx(P, .4, .03, .25, '#4a5058', w * .35 + .17, .05, -d * .3 - .05); },
  pallet: (P, w, d) => { // stacks of pallets, one half broken up, a pile of boards, a cut-down table, nails in a tin
    const pal = (x, y, z, ry = 0) => { for (let i = 0; i < 5; i++) bx(P, .9, .03, .14, '#b08a5a', x, y + .12, z - .32 + i * .16, ry); for (const k of [-.38, 0, .38]) bx(P, .12, .09, .8, '#8a6a44', x + k, y + .05, z, ry); };
    for (let i = 0; i < 4; i++) pal(-w * .22, i * .16, -d * .15); for (let i = 0; i < 2; i++) pal(w * .05, i * .16, -d * .25, .3);
    for (let i = 0; i < 3; i++) bx(P, .9, .03, .14, '#b08a5a', w * .25, .02 + i * .03, d * .2 + i * .05, .4 + i * .3); for (const k of [-.1, .2]) bx(P, .12, .09, .8, '#8a6a44', w * .3 + k, .05, d * .05, 1.3);
    for (let i = 0; i < 7; i++) bx(P, 1.1, .04, .12, ['#9a7a52', '#b08a5a', '#8a6a44'][i % 3], -w * .2 + (i % 2) * .05, .02 + i * .04, d * .3, (hash(i, 3) - .5) * .2);
    bx(P, .8, .05, .5, '#7a5a3a', w * .28, .55, -d * .3); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(P, .05, .55, .05, '#5a3b23', w * .28 + x * .35, .27, -d * .3 + z * .2); cy(P, .07, .07, .12, '#8a9499', w * .28 + .2, .64, -d * .3); },
  garage: (P, w, d) => {   // owner 19 Dec ("you don't really need a roll down door. Just just the metal shed", "it has to reflect what ... the player has"): an open steel car shed with a flat roof; the bay is empty on the model, the player's own vehicle is parked in it live (syncVehicles); a workbench, tyres, a jack and a drum at the side
    const H = 1.75, x0 = -w * .44, x1 = w * .44, z0 = -d * .4, z1 = d * .4; bx(P, x1 - x0, .04, z1 - z0, '#6a6e70', 0, .02, 0);
    for (const x of [x0, -w * .12, w * .16, x1]) for (const z of [z0, z1]) if (z === z0 || x === x0 || x === x1) bx(P, .1, H, .1, '#5a6066', x, H / 2, z);   /* an open front: no post in front of the bay */
    bx(P, x1 - x0, H * .85, .04, '#8a8f8a', 0, H * .43, z0); for (let i = 0; i < 26; i++) bx(P, .03, H * .85, .02, '#a8ada8', x0 + .1 + i * (x1 - x0 - .2) / 25, H * .43, z0 + .03);
    bx(P, .04, H * .85, z1 - z0, '#8a8f8a', x0, H * .43, 0); for (let i = 0; i < 12; i++) bx(P, .02, H * .85, .03, '#a8ada8', x0 + .03, H * .43, z0 + .1 + i * (z1 - z0 - .2) / 11);
    bx(P, x1 - x0 + .3, .08, z1 - z0 + .3, '#8a8f8a', 0, H + .04, 0); for (let i = 0; i < 22; i++) bx(P, .03, .03, z1 - z0 + .32, '#a8ada8', x0 - .1 + i * (x1 - x0 + .2) / 21, H + .09, 0); bx(P, x1 - x0 + .32, .1, .04, '#5a6066', 0, H, z1 + .15);
    for (const z of [z0, z1]) bx(P, x1 - x0, .08, .08, '#5a6066', 0, H - .05, z);
    bx(P, .9, .06, .45, '#6a4a2e', -w * .3, .62, z0 + .3); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(P, .05, .6, .05, '#5a3b23', -w * .3 + x * .4, .3, z0 + .3 + z * .18); bx(P, .25, .15, .12, '#c83a32', -w * .3 + .2, .72, z0 + .3);
    bx(P, .8, .5, .02, '#7a6a4e', -w * .3, 1.05, z0 + .05); for (let i = 0; i < 6; i++) bx(P, .03, .16, .02, '#3a3e42', -w * .3 - .3 + i * .12, 1.05, z0 + .07, 0, 0, (i % 2 - .5) * .4);
    for (let i = 0; i < 3; i++) tyreP(P, -w * .38, .1 + i * .17, z1 - .35); drumP(P, -w * .22, z1 - .3, '#3d5a78'); bx(P, .35, .1, .14, '#c83a32', -w * .05, .05, z1 - .2);
    P.put(new THREE.CircleGeometry(.4, 20).rotateX(-Math.PI / 2), '#3a3c3e', M4(w * .14, .045, 0)); },
};
/* LOOK STUDY (owner, 17 Dec: "show me every building and their looks"): the look-alike cabins each get a face of their own: a painted
   sign on the side wall with a picture of what happens inside, and their own things out front. Only with ?look=2. */
const xformP = (P, ox, oz, ry = 0, k = 1) => { const T0 = new THREE.Matrix4().compose(new THREE.Vector3(ox, 0, oz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(k, k, k)); return { put: (g, c, m) => P.put(g, c, T0.clone().multiply(m)), win: (g, m) => P.win(g, T0.clone().multiply(m)), glass: (g, m) => P.glass(g, T0.clone().multiply(m)) }; };   /* owner 19 Dec: move, turn and scale a whole model (pump beside the well, benches at human size) */
const shiftP = (P, ox, oz) => { const T0 = new THREE.Matrix4().makeTranslation(ox, 0, oz); return { put: (g, c, m) => P.put(g, c, T0.clone().multiply(m)), win: (g, m) => P.win(g, T0.clone().multiply(m)), glass: (g, m) => P.glass(g, T0.clone().multiply(m)),
  get doorX() { return P.doorX === undefined ? undefined : P.doorX - ox; }, set doorX(v) { P.doorX = v + ox; } }; };
function icon(P, kind, Mb) {
  const q = (geo, col, u, v, rz = 0, dz = .02) => P.put(geo, col, Mb.clone().multiply(M4(u, v, dz, 0, 0, rz)));
  const disc = (r, col, u, v, dz = .02) => P.put(cyl(r, r, .015, 24), col, Mb.clone().multiply(M4(u, v, dz, 0, Math.PI / 2)));
  const W = '#f2ecd8', R = '#c8352c', D = '#2e2a26';
  switch (kind) {
    case 'book': for (const k of [-1, 1]) { q(box(.16, .22, .015), W, k * .085, 0, -k * .1); for (let i = 0; i < 4; i++) q(box(.1, .012, .01), '#7a7468', k * .085, .06 - i * .04, -k * .1, .03); } q(box(.025, .24, .02), '#8a2a20', 0, 0); break;
    case 'meal': disc(.14, W, 0, 0); disc(.095, '#d8cfb8', 0, 0, .03); q(box(.025, .2, .015), '#c8ccd0', -.21, -.02); for (const k of [-1, 0, 1]) q(box(.012, .07, .015), '#c8ccd0', -.21 + k * .02, .1); q(box(.035, .26, .015), '#c8ccd0', .21, 0); break;
    case 'mug': q(box(.15, .18, .015), W, -.02, -.04); q(box(.15, .03, .02), '#8a5a32', -.02, .045); P.put(new THREE.TorusGeometry(.05, .016, 6, 14), W, Mb.clone().multiply(M4(.07, -.04, .02))); for (const k of [-1, 1]) q(box(.015, .08, .01), '#e8e2d4', -.02 + k * .04, .13, k * .3); break;
    case 'bed': q(box(.36, .07, .015), '#8a5a32', 0, -.06); q(box(.04, .2, .015), '#6a4528', -.17, 0); q(box(.08, .05, .02), W, -.11, .0); q(box(.24, .07, .02), '#c8603a', .05, 0); for (const k of [-1, 1]) q(box(.03, .06, .015), '#6a4528', k * .16, -.11); break;
    case 'cross': disc(.18, W, 0, 0); q(box(.24, .08, .015), R, 0, 0, 0, .035); q(box(.08, .24, .015), R, 0, 0, 0, .035); break;
    case 'gear': disc(.12, '#b8bcc0', 0, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; q(box(.06, .06, .015), '#b8bcc0', Math.cos(a) * .135, Math.sin(a) * .135, a); } disc(.045, D, 0, 0, .035); break;
    case 'ammo': for (const k of [-1, 0, 1]) { q(box(.07, .15, .015), '#d8b04a', k * .1, -.05); P.put(new THREE.ConeGeometry(.035, .08, 10), '#b0703a', Mb.clone().multiply(M4(k * .1, .065, .02))); q(box(.075, .02, .02), '#8a7020', k * .1, -.12); } break;
    case 'rifles': for (const k of [-1, 1]) { q(box(.035, .38, .015), '#8a5a32', 0, 0, k * .65); q(box(.025, .16, .02), '#c8ccd0', -k * .085, .11, k * .65, .03); q(box(.07, .08, .02), '#6a4528', k * .11, -.13, k * .65, .03); } break;
    case 'crate': q(box(.3, .26, .015), '#c49a62', 0, 0); for (const v of [-.11, .11]) q(box(.3, .035, .01), '#6a4528', 0, v, 0, .03); for (const k of [-1, 1]) q(box(.035, .36, .01), '#6a4528', 0, 0, k * .86, .03); break;
    case 'snow': for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; q(box(.03, .34, .015), '#e8f6fc', 0, 0, a); for (const s of [-1, 1]) { const ex = -Math.sin(a) * .12 * s, ey = Math.cos(a) * .12 * s; q(box(.022, .08, .015), '#e8f6fc', ex, ey, a + .7, .025); q(box(.022, .08, .015), '#e8f6fc', ex, ey, a - .7, .025); } } break;
    case 'chev': for (let i = 0; i < 3; i++) for (const k of [-1, 1]) q(box(.17, .045, .015), '#e8c83a', k * .065, .08 - i * .08, -k * .5); break;
    case 'talk': q(box(.22, .14, .015), W, -.06, .05); q(box(.05, .05, .015), W, -.1, -.03, .7); q(box(.18, .12, .015), '#e8c83a', .08, -.05, 0, .03); q(box(.04, .04, .015), '#e8c83a', .12, -.12, .7, .03); for (const k of [-1, 0, 1]) q(box(.025, .025, .01), D, -.06 + k * .05, .05, 0, .03); break;
    case 'apple': P.put(new THREE.SphereGeometry(.12, 16, 12).scale(1, .9, .4), R, Mb.clone().multiply(M4(0, -.02, .03))); q(box(.02, .07, .015), '#5a3b23', 0, .12, .2); q(box(.08, .04, .015), '#5f8a4a', .05, .13, -.4); break;
  }
}
function sideSign(P, x, y, z, bg, kind, s = 1) { const Mb = M4(x, y, z, Math.PI / 2).multiply(new THREE.Matrix4().makeScale(s, s, s));
  P.put(box(.66, .5, .04), '#4a3220', Mb.clone()); P.put(box(.58, .42, .02), bg, Mb.clone().multiply(M4(0, 0, .025))); icon(P, kind, Mb.clone().multiply(M4(0, 0, .03))); }
function lampPost(P, x, z, h = 1.4) { cy(P, .03, .04, h, '#3a3e42', x, h / 2, z); bx(P, .2, .03, .03, '#3a3e42', x + .08, h, z); bx(P, .12, .05, .12, '#2e3236', x + .16, h + .02, z); P.win(box(.08, .12, .08), M4(x + .16, h - .07, z)); bx(P, .16, .04, .16, '#2e3236', x + .16, h - .15, z); }
function benchP(P, x, z, L = .7, ry = 0, col = '#8a6038') { const m = (a, b, c) => M4(x + Math.cos(ry) * a + Math.sin(ry) * c, b, z - Math.sin(ry) * a + Math.cos(ry) * c, ry);
  P.put(box(L, .05, .22), col, m(0, .3, 0)); P.put(box(L, .16, .04), col, m(0, .46, -.1)); for (const k of [-1, 1]) P.put(box(.05, .3, .2), '#5a3b23', m(k * (L / 2 - .06), .15, 0)); }
function chairP(P, x, z, ry, col) { const m = (a, b, c) => M4(x + Math.cos(ry) * a + Math.sin(ry) * c, b, z - Math.sin(ry) * a + Math.cos(ry) * c, ry);
  P.put(box(.26, .05, .26), col, m(0, .28, 0)); P.put(box(.26, .3, .05), col, m(0, .45, -.11)); for (const [a, c] of [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]]) P.put(box(.035, .28, .035), '#5a3b23', m(a, .14, c)); }
function wrapP(P, x, y, z, ry = 0) { const c = Math.cos(ry), n = Math.sin(ry), at = (k) => M4(x + c * k, y, z - n * k, ry), SH = '#a9a695', cap = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 14).rotateZ(Math.PI / 2); P.put(cap(.125, .2).scale(1, .85, 1.1), SH, at(.12)); P.put(cap(.085, .34).scale(1, .85, 1.1), SH, at(-.2)); P.put(new THREE.SphereGeometry(.09, 12, 8), SH, at(.4)); P.put(new THREE.SphereGeometry(.07, 10, 8).scale(.7, 1.25, 1.2), SH, at(-.45));
  for (const [k, r] of [[.31, .088], [.08, .13], [-.16, .1], [-.36, .09]]) P.put(new THREE.CylinderGeometry(r, r, .025, 14).rotateZ(Math.PI / 2).scale(1, .88, 1.12), '#6a4a2c', at(k)); }   /* a body wrapped in a sheet, tied */
function sandbags(P, x, z, n, ry = 0, rows = 2) { for (let r = 0; r < rows; r++) for (let i = 0; i < n - r; i++) { const a = (i - (n - r - 1) / 2) * .3;
  P.put(lump(.12, i * 7 + r * 3 + 1, .08).scale(1.32, .62, .82), (i + r) % 2 ? '#b0996c' : '#9a8860', M4(x + Math.cos(ry) * a, .07 + r * .12, z - Math.sin(ry) * a, ry + (hash(i, r) - .5) * .15)); } }
function sackP(P, x, z, ry = 0, col = '#c8b48a') { P.put(box(.24, .26, .16), col, M4(x, .13, z, ry)); bx(P, .1, .05, .08, '#8a7a5a', x, .28, z, ry); }
function awningP(P, x0, x1, zw, zf, yw, yf, cols) { const n = Math.max(3, Math.round((x1 - x0) / .2)), L = Math.hypot(zf - zw, yw - yf), a = Math.atan2(yw - yf, zf - zw);
  for (let i = 0; i < n; i++) bx(P, (x1 - x0) / n + .005, .03, L, cols[i % cols.length], x0 + (i + .5) * (x1 - x0) / n, (yw + yf) / 2, (zw + zf) / 2, 0, a);
  for (let i = 0; i < n; i++) bx(P, (x1 - x0) / n * .9, .12, .02, cols[i % cols.length], x0 + (i + .5) * (x1 - x0) / n, yf - .06, zf + .01);
  for (const x of [x0 + .05, x1 - .05]) cy(P, .025, .025, yf, '#5a3b23', x, yf / 2, zf); }
const BUILD3 = {
  library: (P, w, d) => {   /* owner 19 Dec ("still look like every other house ... Has some characteristic to it"; then "The building seems to be a miniture of what it should looks like"): a classical library at full size against a survivor (1.1 tall): a 2.3-tall cream stone hall,
       a portico of four 2-tall columns on steps under a pediment, a door a person fits (1.4), tall arched windows, a book cart and a return box at human height */
    const cw = w * .8, cd = d * .55, oz = -.3, H = 2.3, fz = oz + cd / 2; bx(P, cw + .1, .1, cd + .1, '#a39b8e', 0, .05, oz);
    bx(P, cw, H, cd, '#e2d6bc', 0, H / 2 + .1, oz); for (let i = 0; i < 8; i++) bx(P, cw + .01, .015, cd + .01, '#cfc2a6', 0, .35 + i * .28, oz); bx(P, cw + .16, .16, cd + .16, '#c9bca0', 0, H + .18, oz); bx(P, cw + .08, .1, cd + .08, '#e2d6bc', 0, H + .31, oz);
    for (const k of [-1, 1]) { const x = k * cw * .34; bx(P, .3, 1.1, .02, '#2c3e5a', x, 1.05, fz + .01); P.put(new THREE.CircleGeometry(.15, 12, 0, Math.PI), '#2c3e5a', M4(x, 1.6, fz + .012)); P.win(box(.22, 1.0, .01), M4(x, 1.03, fz + .02)); bx(P, .38, .05, .06, '#cfc2a6', x, .48, fz + .03); }
    for (const k of [-1, 1]) for (const z of [-.15, .15]) { bx(P, .02, 1.1, .26, '#2c3e5a', k * (cw / 2 + .01), 1.1, oz + z * cd * 1.6); P.win(box(.01, 1.0, .18), M4(k * (cw / 2 + .015), 1.08, oz + z * cd * 1.6)); }
    const pz = fz + .38, pw = cw * .62; for (let i = 0; i < 3; i++) bx(P, pw + .36 - i * .1, .07, .7 - i * .12, '#c9bca0', 0, .035 + i * .07, pz - .02 + i * .06);
    for (let i = 0; i < 4; i++) { const x = -pw / 2 + i * pw / 3; cy(P, .07, .085, 1.95, '#f4efe4', x, 1.2, pz + .12); bx(P, .2, .06, .2, '#e8e2d4', x, 2.2, pz + .12); bx(P, .2, .05, .2, '#e8e2d4', x, .23, pz + .12); }
    bx(P, pw + .36, .16, .56, '#ece6d8', 0, 2.3, pz + .02); { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-pw / 2 - .18, 0, 0), new THREE.Vector3(pw / 2 + .18, 0, 0), new THREE.Vector3(0, .5, 0)]); g.computeVertexNormals(); P.put(g, '#f4efe4', M4(0, 2.38, pz + .3)); P.put(g.clone(), '#f4efe4', M4(0, 2.38, pz + .3, Math.PI)); for (const k of [-1, 1]) { const L = Math.hypot(pw / 2 + .18, .5); bx(P, L, .06, .6, '#d8d0c0', k * (pw / 4 + .09), 2.63, pz + .02, 0, 0, -k * Math.atan2(.5, pw / 2 + .18)); } }
    bx(P, .5, 1.4, .03, '#5a3b23', 0, .8, fz + .02); bx(P, .02, 1.36, .035, '#3a2614', 0, .8, fz + .035); cy(P, .02, .02, .04, '#d8b04a', .08, .8, fz + .05, 0, Math.PI / 2); bx(P, .7, .16, .02, '#2f4a72', 0, 1.75, fz + .02); for (let i = 0; i < 3; i++) bx(P, .08, .1, .01, ['#e8c33a', '#c83a32', '#e8e2d4'][i], -.12 + i * .12, 1.75, fz + .035);
    const tx = cw / 2 + .02, tz = fz + .62; bx(P, .55, .05, .28, '#8a6038', tx, .62, tz); bx(P, .55, .05, .28, '#8a6038', tx, .25, tz); for (const k of [-1, 1]) bx(P, .04, .65, .28, '#6a4528', tx + k * .26, .35, tz); for (let i = 0; i < 8; i++) bx(P, .05, .15 + hash(i, 4) * .05, .18, ['#8a2a20', '#2f5a72', '#c8a23a', '#4f7a4a', '#6a3a6a'][i % 5], tx - .2 + i * .055, .73, tz, 0, 0, i === 7 ? .35 : 0); for (const k of [-1, 1]) cy(P, .05, .05, .03, '#2e2a26', tx + k * .22, .05, tz + .13, 0, Math.PI / 2);
    bx(P, .38, .75, .34, '#3f5a8a', -cw / 2 + .05, .375, fz + .62); bx(P, .26, .05, .02, '#1e2a3a', -cw / 2 + .05, .6, fz + .795); P.put(new THREE.CylinderGeometry(.17, .17, .34, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), '#3f5a8a', M4(-cw / 2 + .05, .75, fz + .62)); },
  lounge: (P, w, d) => {   // owner 19 Dec ("just have no characteristic ... looks like something distinct"): an open deck under a pergola strung with lights: a big sofa and an armchair round a rug and coffee table, a pool table, a jukebox, a dartboard
    const D = w * .88, E = d * .84; bx(P, D, .12, E, '#9a6a3e', 0, .06, 0); for (let i = 0; i < 12; i++) bx(P, D, .005, .015, '#7a4f2c', 0, .123, -E / 2 + (i + .5) * E / 12);
    const H = 1.9; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(P, .1, H, .1, '#6a4528', x * (D / 2 - .06), H / 2 + .1, z * (E / 2 - .06)); for (const z of [-1, 1]) bx(P, D, .1, .08, '#6a4528', 0, H + .1, z * (E / 2 - .06)); for (let i = 0; i < 6; i++) bx(P, .06, .08, E + .1, '#7a5232', -D / 2 + .1 + i * (D - .2) / 5, H + .19, 0);
    for (const z of [-1, 1]) for (let i = 0; i < 9; i++) { const t = i / 8, x = -D / 2 + .08 + t * (D - .16), y = H + .02 - Math.sin(t * Math.PI) * .18; P.put(new THREE.SphereGeometry(.03, 6, 4), '#ffe9a0', M4(x, y, z * (E / 2 - .06))); P.win(new THREE.SphereGeometry(.025, 6, 4), M4(x, y, z * (E / 2 - .06))); }
    const sx = -.45, sz = -.6; bx(P, 1.0, .2, .4, '#8a2f3a', sx, .3, sz); bx(P, 1.0, .35, .12, '#7a2832', sx, .5, sz - .18); for (const k of [-1, 1]) bx(P, .12, .3, .4, '#7a2832', sx + k * .5, .4, sz); for (let i = 0; i < 3; i++) bx(P, .3, .05, .34, '#a03a46', sx - .32 + i * .32, .43, sz + .02); bx(P, .22, .16, .06, '#e8c33a', sx - .25, .5, sz - .08, .2);
    bx(P, .4, .2, .4, '#3f6e5a', -.95, .3, .05, .5); bx(P, .4, .3, .1, '#355d4c', -1.05, .5, -.05, .5); P.put(new THREE.CircleGeometry(.5, 20).rotateX(-Math.PI / 2), '#c8a23a', M4(-.45, .13, -.15)); P.put(new THREE.CircleGeometry(.4, 20).rotateX(-Math.PI / 2), '#a8603a', M4(-.45, .132, -.15)); bx(P, .5, .05, .3, '#5a3b23', -.45, .32, -.12); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(P, .04, .2, .04, '#5a3b23', -.45 + x * .2, .21, -.12 + z * .11); cy(P, .04, .035, .1, '#e8e2d4', -.38, .4, -.1);
    const px = .5, pz = .25; bx(P, 1.0, .1, .56, '#5a3b23', px, .62, pz); bx(P, .9, .02, .46, '#2f7a4a', px, .675, pz); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(P, .08, .52, .08, '#4a2f1c', px + x * .42, .36, pz + z * .2); for (let i = 0; i < 5; i++) P.put(new THREE.SphereGeometry(.03, 8, 6), ['#e8e2d4', '#c83a32', '#e8c33a', '#3f6e9a', '#2a2a2a'][i], M4(px - .2 + i * .09, .71, pz + (i % 2) * .08)); cy(P, .01, .012, .9, '#c8a07a', px + .1, .7, pz + .32, 0, 0, Math.PI / 2 - .05);
    const jx = .85, jz = -.65; bx(P, .36, .6, .26, '#8a3a2a', jx, .42, jz); cy(P, .18, .18, .26, '#8a3a2a', jx, .72, jz, 0, Math.PI / 2); P.win(box(.26, .14, .01), M4(jx, .62, jz + .135)); for (let i = 0; i < 3; i++) bx(P, .26, .02, .01, ['#e8c33a', '#c83a32', '#3f8ab0'][i], jx, .38 + i * .06, jz + .135);
    cy(P, .14, .14, .03, '#2a2a2a', D / 2 - .07, 1.2, -.25, 0, 0, Math.PI / 2); cy(P, .1, .1, .032, '#c83a32', D / 2 - .07, 1.2, -.25, 0, 0, Math.PI / 2); cy(P, .04, .04, .034, '#2f7a4a', D / 2 - .07, 1.2, -.25, 0, 0, Math.PI / 2); },
  canteen: (P, w, d) => { const oz = -.14, S = shiftP(P, 0, oz), cw = w * .78, cd = d * .62, fz = oz + cd / 2;
    cabin(S, cw, cd, '#c47a2e', { chimney: true, windows: [] }); sideSign(S, cw / 2 + .15, .78, 0, '#8a4a1e', 'mug');
    bx(P, .62, .3, .04, '#2a1e14', .36, .82, fz + .1); bx(P, .74, .5, .24, '#8a6038', .36, .25, fz + .14); bx(P, .82, .05, .3, '#c8a46a', .36, .52, fz + .15);
    awningP(P, .0, .72, fz + .1, fz + .45, 1.15, 1.0, ['#c83a32', '#efe6d0']);
    cy(P, .1, .09, .14, '#3a3e42', .22, .62, fz + .16); cy(P, .1, .1, .02, '#5a5f66', .22, .7, fz + .16); for (const k of [0, 1]) cy(P, .04, .035, .08, '#e8e2d4', .46 + k * .1, .58, fz + .18);
    for (const x of [.15, .55]) { cy(P, .1, .1, .04, '#8a6038', x, .4, fz + .45); cy(P, .025, .03, .4, '#5a3b23', x, .2, fz + .45); }
    drumP(P, .95, fz + .3, '#5d7a8c'); },
  mess: (P, w, d) => { const oz = -.14, S = shiftP(P, 0, oz), cw = w * .8, cd = d * .6, fz = oz + cd / 2;
    stoneHall(S, cw, cd, '#c47a2e', { chimney: true, windows: [cw * .05, cw * .28] }); sideSign(S, cw / 2 + .16, .85, 0, '#7a3a1e', 'meal', 1.15);
    const tx = .75; bx(P, 1.5, .05, .36, '#9a7048', tx, .5, fz + .34); for (const k of [-1, 1]) bx(P, .05, .48, .3, '#6a4528', tx + k * .65, .25, fz + .34);
    for (const j of [.12, .56]) { bx(P, 1.5, .04, .14, '#8a6038', tx, .3, fz + j); for (const k of [-1, 1]) bx(P, .04, .3, .1, '#5a3b23', tx + k * .65, .15, fz + j); }
    for (let i = 0; i < 4; i++) { cy(P, .07, .07, .012, '#e8e2d4', tx - .5 + i * .33, .53, fz + .34); cy(P, .03, .025, .07, '#8a6a4a', tx - .4 + i * .33, .56, fz + .3); }
    const cx = -1.55, cz = fz + .38; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; rodP(P, cx + Math.cos(a) * .3, 0, cz + Math.sin(a) * .22, cx, .85, cz, .025, '#5a3b23'); }
    P.put(new THREE.SphereGeometry(.2, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#2e3236', M4(cx, .52, cz)); cy(P, .2, .2, .03, '#3a3e42', cx, .52, cz); cy(P, .19, .19, .01, '#c89a4a', cx, .5, cz); cy(P, .005, .005, .3, '#3a3e42', cx, .68, cz);
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.28; cy(P, .04, .04, .3, '#4a3220', cx + Math.cos(a) * .1, .05, cz + Math.sin(a) * .1, a, 0, Math.PI / 2); }
    sackP(P, 1.95, fz + .25, .2); sackP(P, 1.75, fz + .3, -.3, '#b8a47a'); },
  barracks: (P, w, d) => { const oz = -.5, S = shiftP(P, 0, oz), cw = w * .86, cd = d * .5, fz = oz + cd / 2;
    cabin(S, cw, cd, '#3e5a3e', { windows: [cw * .05, cw * .25, cw * .4] }); sideSign(S, cw / 2 + .15, .82, 0, '#2e3a2e', 'chev', 1.15);
    sandbags(P, -1.25, 1.95, 5, 0, 2); sandbags(P, 1.25, 1.95, 5, 0, 2); sandbags(P, -2.05, 1.6, 3, Math.PI / 2, 2); sandbags(P, 2.05, 1.6, 3, Math.PI / 2, 2);
    flag(P, -1.6, 1.25, 2.8, '#4e6a3e'); P.put(cyl(.2, .24, .12, 16), '#8c8478', M4(-1.6, .06, 1.25));
    for (let i = 0; i < 3; i++) { bx(P, .4, .2, .24, '#4e5a3e', .3 + i * .5, .1, fz + .35); bx(P, .42, .03, .26, '#3a4430', .3 + i * .5, .21, fz + .35); bx(P, .06, .05, .02, '#c8a23a', .3 + i * .5, .14, fz + .48); }
    const rx = 1.6, rz = fz + .4; bx(P, .7, .05, .1, '#6a4528', rx, .7, rz); bx(P, .7, .05, .1, '#6a4528', rx, .15, rz); for (const k of [-1, 1]) bx(P, .05, .8, .1, '#5a3b23', rx + k * .33, .4, rz);
    for (let i = 0; i < 4; i++) { bx(P, .035, .62, .04, '#3a3e42', rx - .24 + i * .16, .42, rz + .03, 0, -.12); bx(P, .05, .16, .05, '#7a4f2c', rx - .24 + i * .16, .18, rz + .06, 0, -.12); }
    P.put(dode(.16, 0), '#c8b48a', M4(.8, .88, 1.3)); cy(P, .03, .03, .85, '#5a3b23', .8, .42, 1.3); bx(P, .4, .04, .04, '#5a3b23', .8, .7, 1.3); },
  storage: (P, w, d) => { const oz = -.14, S = shiftP(P, 0, oz), cw = w * .78, cd = d * .62, fz = oz + cd / 2;
    cabin(S, cw, cd, '#7a4a2e', { windows: [] }); sideSign(S, cw / 2 + .15, .78, 0, '#5a3b23', 'crate');
    bx(P, .82, .08, .04, '#6a4528', .35, .9, fz + .1); for (const k of [-1, 1]) { bx(P, .38, .76, .05, '#8a5a32', .35 + k * .2, .42, fz + .08); bx(P, .32, .05, .03, '#5a3b23', .35 + k * .2, .42, fz + .12, 0, 0, k * .9); }
    const hx = .45, hz = fz + .42; bx(P, .5, .06, .34, '#8a6038', hx, .3, hz); for (const k of [-1, 1]) { bx(P, .5, .12, .03, '#7a5232', hx, .38, hz + k * .16); cy(P, .14, .14, .05, '#4a3220', hx + .08, .14, hz + k * .2, 0, Math.PI / 2); rodP(P, hx - .25, .32, hz + k * .12, hx - .6, .15, hz + k * .12, .02, '#5a3b23'); }
    sackP(P, hx - .05, hz, .2); sackP(P, hx + .14, hz - .02, -.3, '#b8a47a');
    for (const [x, z, r] of [[-.95, fz + .3, 0], [-.75, fz + .45, .4], [-.92, fz + .52, -.2]]) sackP(P, x, z, r); crates(P, .95, fz + .52, 1); },
  warehouse: (P, w, d) => { const oz = -.14, S = shiftP(P, 0, oz), cw = w * .8, cd = d * .62, fz = oz + cd / 2;
    stoneHall(S, cw, cd, '#4e555c', { h: 1.5, windows: [] }); sideSign(S, cw / 2 + .17, .9, 0, '#3a4048', 'crate');
    bx(P, .82, .95, .04, '#8a8f86', .38, .5, fz + .08); for (let i = 0; i < 9; i++) bx(P, .82, .012, .05, '#6a6f68', .38, .1 + i * .1, fz + .1); bx(P, .9, .08, .08, '#c8a23a', .38, 1.0, fz + .1);
    for (let i = 0; i < 5; i++) bx(P, .16, .03, .05, i % 2 ? '#2a2a2a' : '#d8b04a', .38 - .32 + i * .16, 1.07, fz + .1);
    bx(P, 1.0, .24, .44, '#9a948a', .38, .12, fz + .24); for (let i = 0; i < 3; i++) bx(P, .3, .05, .12, '#8a847a', -.25, .02 + i * .05, fz + .26 + i * .0, 0, 0, 0);
    bx(P, .5, .04, .36, '#b08a55', .38, .27, fz + .32); crates(P, .27, fz + .28, 2); P.put(box(.3, .3, .3), '#5d6b44', M4(.9, .15, fz + .5, .3)); drumP(P, -.9, fz + .4, '#8a3a2e'); },
  workshop: (P, w, d) => { const oz = -.14, S = shiftP(P, 0, oz), cw = w * .82, cd = d * .62, fz = oz + cd / 2;
    cabin(S, cw, cd, '#7a6a4e', { windows: [cw * .3] }); sideSign(S, cw / 2 + .15, .8, 0, '#4a4e52', 'gear', 1.1);
    awningP(P, -.15, 1.7, fz + .02, fz + .55, 1.1, .95, ['#8a8f86', '#7d827d']);
    bx(P, .9, .06, .32, '#8a6038', .35, .55, fz + .26); for (const k of [-1, 1]) bx(P, .06, .52, .28, '#5a3b23', .35 + k * .4, .27, fz + .26);
    bx(P, .1, .1, .14, '#3a3e42', .7, .63, fz + .26); bx(P, .06, .03, .16, '#3a3e42', .7, .7, fz + .26); for (let i = 0; i < 5; i++) bx(P, .04, .1 + hash(i, 2) * .1, .04, ['#c8ccd0', '#8a5a32', '#c83a32'][i % 3], .1 + i * .08, .63, fz + .2);
    bx(P, .3, .2, .2, '#3a3e42', 1.3, .35, fz + .3); bx(P, .14, .2, .14, '#5a3b23', 1.3, .12, fz + .3); bx(P, .46, .1, .14, '#3a3e42', 1.3, .48, fz + .3); P.put(new THREE.ConeGeometry(.07, .22, 10).rotateZ(-Math.PI / 2), '#3a3e42', M4(1.62, .48, fz + .3));
    cy(P, .17, .17, .06, '#9aa0a6', 1.85, .45, fz + .3, 0, Math.PI / 2); bx(P, .2, .3, .12, '#6a4528', 1.85, .15, fz + .3);
    for (const k of [-1, 1]) { rodP(P, -1.3 + k * .3, 0, fz + .22, -1.3 + k * .3, .42, fz + .32, .025, '#8a6038'); rodP(P, -1.3 + k * .3, 0, fz + .42, -1.3 + k * .3, .42, fz + .32, .025, '#8a6038'); }
    bx(P, .9, .06, .2, '#c49a62', -1.3, .44, fz + .32, 0, 0, .05); P.put(dode(.12, 0), '#7d827d', M4(-1.85, .08, fz + .4)); P.put(dode(.1, 0), '#8a5a3a', M4(-1.7, .07, fz + .5)); },
  armory: (P, w, d) => { const oz = -.14, S = shiftP(P, 0, oz), cw = w * .82, cd = d * .62, fz = oz + cd / 2;
    cabin(S, cw, cd, '#4e555c', { plank: true, wall: ['#6c6f70', '#6c6f70'], windows: [cw * .3] }); sideSign(S, cw / 2 + .15, .85, 0, '#3d4a52', 'rifles', 1.1);
    for (let i = 0; i < 4; i++) cy(P, .012, .012, .36, '#2e3236', cw * .3 - .12 + i * .08, .72, fz + .16); bx(P, .44, .8, .03, '#5a6066', -cw * .2, .4, fz + .13);
    for (const y of [.15, .4, .65]) bx(P, .44, .05, .02, '#3a3e42', -cw * .2, y, fz + .15); bx(P, .06, .04, .03, '#c8a23a', -cw * .2 + .14, .4, fz + .17);
    for (let i = 0; i < 5; i++) bx(P, .12, .05, .02, i % 2 ? '#2a2a2a' : '#d8b04a', -cw * .2 - .24 + i * .12, .86, fz + .15);
    sandbags(P, .8, fz + .5, 5, 0, 2);
    const rx = -1.45, rz = fz + .3; bx(P, .7, .05, .1, '#6a4528', rx, .7, rz); bx(P, .7, .05, .1, '#6a4528', rx, .15, rz); for (const k of [-1, 1]) bx(P, .05, .8, .1, '#5a3b23', rx + k * .33, .4, rz);
    for (let i = 0; i < 4; i++) { bx(P, .035, .62, .04, '#3a3e42', rx - .24 + i * .16, .42, rz + .03, 0, -.12); bx(P, .05, .16, .05, '#7a4f2c', rx - .24 + i * .16, .18, rz + .06, 0, -.12); }
    for (const [x, y, z] of [[1.85, .15, fz + .25], [1.85, .45, fz + .25], [1.85, .15, fz + .55]]) { bx(P, .42, .3, .28, '#5d6b44', x, y, z); bx(P, .2, .06, .02, '#e8e2d4', x, y, z + .15); } },
  inn: (P, w, d) => { const oz = -.14, S = shiftP(P, 0, oz), cw = w * .84, cd = d * .62, fz = oz + cd / 2;
    cabin(S, cw, cd, '#3f6e8a', { h: 1.85, chimney: true, windows: [cw * .02, cw * .2, cw * .34] }); sideSign(S, cw / 2 + .15, 1.2, 0, '#2f5a72', 'bed', 1.15);
    for (const wx of [-cw * .28, cw * .02, cw * .3]) { bx(P, .36, .3, .06, '#3b2a1a', wx, 1.45, fz + .08); P.win(box(.26, .2, .04), M4(wx, 1.45, fz + .105)); }
    const l0 = .45, l1 = 1.9, lz = fz + .48; for (const x of [l0, l1]) cy(P, .03, .03, 1.2, '#6a4528', x, .6, lz); cy(P, .006, .006, l1 - l0, '#e8e2d4', (l0 + l1) / 2, 1.12, lz, 0, 0, Math.PI / 2);
    const cl = ['#c8603a', '#e8e2d4', '#3f6e8a', '#d8b04a', '#5f8a4a']; for (let i = 0; i < 5; i++) bx(P, .16 + hash(i, 1) * .08, .24 + hash(i, 2) * .14, .02, cl[i], l0 + .2 + i * .26, 1.0 - hash(i, 2) * .07, lz, 0, 0, (hash(i, 5) - .5) * .1);
    for (let i = 0; i < 3; i++) { cy(P, .09, .09, .5, ['#6a5a3e', '#4e6a4e', '#7a4a3a'][i], -1.6 + i * .06, .09 + (i === 2 ? .17 : 0), fz + .3 + (i % 2) * .18, .1, Math.PI / 2); }
    lampPost(P, -1.05, fz + .45, 1.3); benchP(P, .0, fz + .45, .7, Math.PI); },
  ammofactory: (P, w, d) => { const oz = -.14, S = shiftP(P, 0, oz), cw = w * .82, cd = d * .62, fz = oz + cd / 2;
    stoneHall(S, cw, cd, '#4e555c', { h: 1.5, windows: [cw * .2] }); sideSign(S, cw / 2 + .17, .95, 0, '#4a4e2e', 'ammo', 1.15);
    cy(P, .14, .16, 1.4, '#5f666e', -cw * .3, 2.2, oz - cd * .15); cy(P, .17, .17, .08, '#3a3e42', -cw * .3, 2.9, oz - cd * .15);
    for (let i = 0; i < 6; i++) bx(P, .1, .05, .03, i % 2 ? '#2a2a2a' : '#d8b04a', -cw * .2 - .25 + i * .1, .86, fz + .14); for (const k of [-1, 1]) for (let i = 0; i < 5; i++) bx(P, .05, .1, .03, i % 2 ? '#2a2a2a' : '#d8b04a', -cw * .2 + k * .25, .1 + i * .16, fz + .14);
    const cx0 = .1, cx1 = 1.4, cz = fz + .3; bx(P, cx1 - cx0, .05, .3, '#3a3e42', (cx0 + cx1) / 2, .5, cz); for (let i = 0; i < 8; i++) cy(P, .03, .03, .3, '#8f9aa6', cx0 + .08 + i * (cx1 - cx0 - .16) / 7, .53, cz, 0, Math.PI / 2);
    for (const x of [cx0 + .1, cx1 - .1]) for (const k of [-1, 1]) bx(P, .05, .5, .05, '#2e3236', x, .25, cz + k * .12); for (let i = 0; i < 3; i++) bx(P, .2, .14, .18, '#5d6b44', cx0 + .3 + i * .4, .62, cz);
    bx(P, .3, .5, .2, '#8a8f86', cx1 + .25, .25, cz); bx(P, .06, .06, .02, '#c83a32', cx1 + .25, .4, cz + .11); drumP(P, 1.95, fz + .3, '#b2493f'); drumP(P, -1.65, fz + .35, '#b2493f'); },
  clinic: (P, w, d) => { const oz = -.14, S = shiftP(P, 0, oz), cw = w * .84, cd = d * .62, fz = oz + cd / 2;
    cabin(S, cw, cd, '#d9d2c2', { plank: true, wall: ['#e8e2d4', '#e8e2d4'], windows: [cw * .1, cw * .32] }); sideSign(S, cw / 2 + .15, .8, 0, '#3f6e8a', 'cross', 1.1);
    awningP(P, -.95, .05, fz + .02, fz + .48, 1.05, .92, ['#efe6d0', '#efe6d0']); bx(P, .3, .1, .02, '#c8352c', -.45, .86, fz + .5); bx(P, .1, .3, .02, '#c8352c', -.45, .86, fz + .5);
    const sx = .9, sz = fz + .35; bx(P, .9, .04, .3, '#d9d4c6', sx, .34, sz); for (const k of [-1, 1]) { cy(P, .02, .02, 1.0, '#9aa0a6', sx, .32, sz + k * .15, 0, 0, Math.PI / 2); for (const j of [-1, 1]) bx(P, .03, .3, .03, '#5a5650', sx + j * .4, .15, sz + k * .13); }
    bx(P, .22, .06, .2, '#f4f1e8', sx - .32, .38, sz); cy(P, .012, .012, 1.0, '#9aa0a6', sx + .55, .5, sz - .1); bx(P, .14, .02, .02, '#9aa0a6', sx + .55, 1.0, sz - .1); bx(P, .08, .14, .05, '#bfe3f2', sx + .6, .88, sz - .1);
    bx(P, .3, .24, .24, '#f2efe6', 1.85, .12, fz + .45); bx(P, .16, .05, .01, '#c8352c', 1.85, .14, fz + .575); bx(P, .05, .16, .01, '#c8352c', 1.85, .14, fz + .575); },
  hospital: (P, w, d) => { const oz = -.14, S = shiftP(P, 0, oz), cw = w * .84, cd = d * .62, fz = oz + cd / 2;
    cabin(S, cw, cd, '#c83a32', { plank: true, wall: ['#ece6d8', '#ece6d8'], h: 2.1, windows: [cw * .05, cw * .3] }); sideSign(S, cw / 2 + .15, 1.35, 0, '#c83a32', 'cross', 1.5);
    for (const wx of [-cw * .3, cw * .05, cw * .3]) { bx(P, .4, .32, .06, '#3b2a1a', wx, 1.55, fz + .08); P.win(box(.3, .22, .04), M4(wx, 1.55, fz + .105)); }
    flag(P, -1.85, fz + .4, 2.6, '#f2efe6'); bx(P, .2, .06, .03, '#c8352c', -1.59, 2.4, fz + .41); bx(P, .06, .2, .03, '#c8352c', -1.59, 2.4, fz + .41);
    for (const [sx, sz] of [[.55, fz + .3], [1.45, fz + .42]]) { bx(P, .8, .04, .28, '#d9d4c6', sx, .3, sz, .1); bx(P, .2, .06, .2, '#f4f1e8', sx - .28, .34, sz + .03, .1); for (const k of [-1, 1]) for (const j of [-1, 1]) bx(P, .03, .28, .03, '#5a5650', sx + j * .35, .14, sz + k * .12, .1); }
    for (let i = 0; i < 3; i++) { cy(P, .07, .07, .5, '#4e7a5a', 2.0 - i * .16, .25, fz + .2); P.put(new THREE.SphereGeometry(.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#4e7a5a', M4(2.0 - i * .16, .5, fz + .2)); cy(P, .02, .02, .06, '#c8ccd0', 2.0 - i * .16, .58, fz + .2); } },
  school: (P, w, d) => {   // owner 19 Dec ("doesn't need to take up both tiles ... do like a playground next to the house ... monkey bar or swing"): a one-tile schoolhouse with a bell, and a playground on the other tile: swings, monkey bars, a slide, a sandbox
    const ox = -w * .25, oz = -.14, S = shiftP(P, ox, oz), cw = w * .42, cd = d * .62, fz = oz + cd / 2;
    cabin(S, cw, cd, '#9a3a2a', { plank: true, wall: ['#d8c49a', '#cdb88e'], h: 1.25, windows: [0] }); sideSign(S, -cw / 2 - .15, .82, 0, '#2f4a3a', 'apple', 1.1);
    bx(P, .3, .3, .3, '#cdb88e', ox, 1.75, oz - cd * .15); cy(P, .03, .03, .5, '#6a6a6a', ox, 2.0, oz - cd * .15); cy(P, .12, .1, .14, '#d8b04a', ox, 1.98, oz - cd * .15); flag(P, ox - cw / 2 - .2, fz + .45, 2.2, '#3f6e8a');
    const px = w * .25; bx(P, w * .46, .02, d * .82, '#c9a873', px, .01, 0);
    const sx = px - .35, sz = -.45; for (const k of [-1, 1]) for (const j of [-1, 1]) rodP(P, sx + k * .55, 0, sz + j * .22, sx + k * .55, 1.1, sz, .03, '#3f6e8a'); cy(P, .03, .03, 1.12, '#3f6e8a', sx, 1.1, sz, 0, 0, Math.PI / 2);
    for (const k of [-1, 1]) { for (const j of [-1, 1]) cy(P, .006, .006, .72, '#3a3e42', sx + k * .25 + j * .1, .74, sz); bx(P, .26, .04, .12, '#c8603a', sx + k * .25, .38, sz); }
    const mz = .35, mx = px - .45; for (const k of [-1, 1]) for (const j of [-1, 1]) rodP(P, mx + k * .5, 0, mz + j * .2, mx + k * .5, 1.0, mz + j * .2, .025, '#c83a32'); for (const j of [-1, 1]) rodP(P, mx - .5, 1.0, mz + j * .2, mx + .5, 1.0, mz + j * .2, .025, '#c83a32'); for (let i = 0; i < 7; i++) cy(P, .015, .015, .4, '#e8c33a', mx - .42 + i * .14, 1.0, mz, 0, Math.PI / 2);
    const lx = px + .6, lz = .1; for (const k of [-1, 1]) cy(P, .025, .025, .8, '#3f6e8a', lx - .1, .4, lz + k * .18); bx(P, .28, .04, .4, '#3f6e8a', lx - .1, .8, lz); for (let i = 0; i < 4; i++) bx(P, .03, .03, .36, '#9aa0a6', lx - .24, .15 + i * .18, lz, 0, 0, 0); bx(P, .9, .03, .36, '#e8c33a', lx + .3, .42, lz, 0, 0, -.72); for (const k of [-1, 1]) bx(P, .9, .08, .03, '#d8b030', lx + .3, .46, lz + k * .18, 0, 0, -.72);
    const bxz = -.45, bxx = px + .65; for (const k of [-1, 1]) { bx(P, .7, .1, .06, '#8a6038', bxx, .05, bxz + k * .3); bx(P, .06, .1, .66, '#8a6038', bxx + k * .35, .05, bxz); } bx(P, .64, .04, .56, '#e8d8a8', bxx, .06, bxz); bx(P, .12, .08, .1, '#c83a32', bxx + .1, .1, bxz + .05); P.put(new THREE.ConeGeometry(.08, .1, 8), '#3f6e8a', M4(bxx - .12, .13, bxz - .05)); },
  coldstore: (P, w, d) => {   // owner 19 Dec ("even more like a refrigerator", "not a slope top"): a walk-in cooler of white insulated panels with a flat roof, a big cooler door with a latch handle, a condenser with a fan on the roof, a frost line, ice blocks
    const cw = w * .74, cd = d * .6, oz = -.16, H = 1.8, fz = oz + cd / 2; bx(P, cw + .14, .08, cd + .14, '#9a958a', 0, .04, oz);   /* survivor scale: 1.8 tall, a 1.4 door */
    bx(P, cw, H, cd, '#eef2f3', 0, H / 2 + .08, oz); for (let i = 1; i < 6; i++) { bx(P, .015, H - .04, .01, '#c9d2d6', -cw / 2 + i * cw / 6, H / 2 + .08, fz + .003); } for (let i = 1; i < 4; i++) bx(P, .01, H - .04, .015, '#c9d2d6', cw / 2 + .003, H / 2 + .08, oz - cd / 2 + i * cd / 4);
    bx(P, cw + .08, .1, cd + .08, '#b8c4cc', 0, H + .13, oz); bx(P, cw + .02, .06, cd + .02, '#dfe7ec', 0, H + .21, oz); bx(P, cw, .04, .02, '#d8f0fa', 0, H + .02, fz + .01);
    bx(P, .66, 1.4, .06, '#c8d0d6', -.15, .8, fz + .03); bx(P, .7, .04, .07, '#9aa4ac', -.15, 1.52, fz + .03); for (const y of [.35, 1.25]) bx(P, .1, .1, .06, '#6a7076', -.15 - .35, y, fz + .07); bx(P, .08, .24, .08, '#3a3e42', -.15 + .24, .78, fz + .1); bx(P, .2, .04, .05, '#3a3e42', -.15 + .17, .78, fz + .15); bx(P, .66, .1, .01, '#9aa4ac', -.15, .14, fz + .065);
    bx(P, .16, .1, .02, '#2a3036', .38, 1.15, fz + .01); P.win(box(.12, .06, .01), M4(.38, 1.15, fz + .022)); sideSign(P, cw / 2 + .02, 1.25, oz + .1, '#3f7fb0', 'snow');
    bx(P, .62, .38, .42, '#9aa0a6', .12, H + .43, oz - .05); cy(P, .15, .15, .02, '#2e3236', .12, H + .63, oz - .05); for (let i = 0; i < 3; i++) bx(P, .26, .02, .02, '#6a7076', .12, H + .645, oz - .05, i * 1.05); for (let i = 0; i < 6; i++) bx(P, .015, .3, .01, '#6a7076', -.12 + i * .1, H + .43, oz + .165); rodP(P, -.18, H + .3, oz - .05, -.4, H + .25, oz - .05, .025, '#5f666e');
    for (let i = 0; i < 8; i++) bx(P, .04, .05 + hash(i, 4) * .08, .04, '#e8f6fc', -cw / 2 + .12 + i * cw / 8, H + .03 - hash(i, 4) * .04, fz + .04);
    const ix = .62, iz = fz + .38; for (let r = 0; r < 2; r++) for (let i = 0; i < 2 - r; i++) bx(P, .26, .2, .26, r % 2 ? '#cfe8f2' : '#bfe0ee', ix - .14 * (1 - r) + i * .28, .1 + r * .2, iz, (hash(i, r) - .5) * .2); },
};
/* LOOK STUDY (owner, 17 Dec: "The 17 rest one doesn't seem to change much the rain collector, well fire pit etc still look the same. Do you
   have other design for them or make them better?"): the rest of the buildings redrawn. Only with ?look=2. */
function jerry(P, x, z, ry = 0, col = '#4e6a3e') { bx(P, .18, .26, .1, col, x, .13, z, ry); bx(P, .1, .04, .03, '#2e3236', x - Math.cos(ry) * .02, .28, z + Math.sin(ry) * .02, ry); cy(P, .02, .02, .05, '#2e3236', x + Math.cos(ry) * .06, .29, z - Math.sin(ry) * .06); }
function bucketP(P, x, y, z, col = '#8f9aa6') { cy(P, .09, .07, .15, col, x, y + .075, z); P.put(new THREE.TorusGeometry(.085, .008, 4, 16, Math.PI), '#3a3e42', M4(x, y + .15, z)); }
function gableRoof(P, x, y, z, w, d, rise, col, ry = 0) { const half = d / 2 + .12, len = Math.hypot(half, rise), a = Math.atan2(rise, half), R = M4(x, y, z, ry);
  for (const s of [1, -1]) P.put(box(w + .2, .06, len), col, R.clone().multiply(M4(0, rise / 2, s * half / 2, 0, s * a)));
  P.put(box(w + .24, .07, .1), '#4a3220', R.clone().multiply(M4(0, rise + .02, 0))); }
function guy(P, x0, y0, z0, x1, z1) { rodP(P, x0, y0, z0, x1, .02, z1, .008, '#d8d0b8'); bx(P, .03, .12, .03, '#6a4528', x1, .04, z1, 0, 0, .3); }
function dogP(P, x, z, ry = 0, col = '#a8743a', sit = false) { const R = M4(x, 0, z, ry), q = (g, c, m) => P.put(g, c, R.clone().multiply(m));
  q(lump(.12, 3, .05).scale(1.6, .85, .9), col, M4(0, sit ? .26 : .3, 0, 0, 0, sit ? .5 : 0)); q(lump(.08, 5, .05).scale(1.1, 1, 1), col, M4(.2, sit ? .46 : .42, 0));
  q(box(.08, .05, .06), '#3a2a1c', M4(.29, sit ? .44 : .4, 0)); for (const k of [-1, 1]) q(box(.03, .07, .04), '#6a4a2a', M4(.18, sit ? .53 : .49, k * .05, 0, k * .3));
  for (const [a, c] of [[.12, -.06], [.12, .06], [-.12, -.06], [-.12, .06]]) q(cyl(.025, .025, sit && a < 0 ? .12 : .24, 6), col, M4(a, sit && a < 0 ? .06 : .12, c));
  q(cyl(.015, .02, .18, 6), col, M4(-.22, .38, 0, 0, 0, .9)); }
const B0 = { townhall: BUILD.townhall, sparring: BUILD.sparring, medic: BUILD.medic };
/* owner 19 Dec ("nothing looked like plant", "just a bunch of green dots"): a plant that reads as one from the game camera,
   a ring of broad leaves tipped up and out round a heart, with an optional crop (tomato, carrot top, cabbage head) */
function ghRows(P, L, D) { for (const z of [-D * .3, D * .3]) { bx(P, L, .16, D * .3, '#6a4528', 0, .08, z); bx(P, L - .04, .02, D * .3 - .04, '#4a3424', 0, .17, z); for (let i = 0; i < Math.floor(L / .28); i++) leafPlant(P, -L / 2 + .16 + i * .28, .17, z, 1.1, i % 3 ? '#5f9a3a' : '#7fae4a', { n: 6, head: i % 4 === 1 ? '#c83a32' : null }); } }
function ghHoop(P, w, d, o) {   // owner 19 Dec: a hoop house; white film you can half see through, hoops, wooden end walls, a door
  const L = w * .84, R = o.R, sy = o.sy; bx(P, L + .1, .06, 2 * R + .1, '#8a847a', 0, .03, 0); ghRows(P, L - .3, 2 * R - .2);
  const top = (r, a0 = 0, a1 = Math.PI) => new THREE.CylinderGeometry(r, r, L, 28, 1, true, a0, a1 - a0).rotateZ(Math.PI / 2).scale(1, sy, 1);
  const lo = o.roll ? Math.asin(.42 / (R * sy)) : 0; P.glass(top(R, lo, Math.PI - lo), M4(0, .05, 0)); if (o.peak) P.put(box(L, .05, .05), '#d8d4c8', M4(0, .05 + R * sy, 0));
  for (let i = 0; i <= 6; i++) P.put(new THREE.TorusGeometry(R, .022, 4, 24, Math.PI).scale(1, sy, 1).rotateY(Math.PI / 2), '#d8d4c8', M4(-L / 2 + i * L / 6, .05, 0));
  if (o.roll) for (const s of [-1, 1]) { cy(P, .06, .06, L, '#e8e6de', 0, .47, s * (R - .01), 0, 0, Math.PI / 2); bx(P, L, .04, .04, '#8a6038', 0, .3, s * R); }
  for (const s of [-1, 1]) { const x = s * L / 2; P.glass(new THREE.CircleGeometry(R, 24, 0, Math.PI).scale(1, sy, 1).rotateY(Math.PI / 2), M4(x, .05, 0)); for (const z of [-.6, -.25, .25, .6]) bx(P, .07, Math.sqrt(Math.max(0, R * R - z * z)) * sy, .07, '#8a6038', x, Math.sqrt(Math.max(0, R * R - z * z)) * sy / 2 + .05, z); bx(P, .07, .07, 1.0, '#8a6038', x, 1.4, 0); }
  bx(P, .05, 1.3, .55, '#9a6a3e', L / 2 + .04, .7, 0); for (const y of [.3, 1.05]) bx(P, .02, .06, .53, '#6f4a2c', L / 2 + .07, y, 0); bx(P, .02, .05, .1, '#2e2e2e', L / 2 + .08, .65, .2);
  cy(P, .07, .07, .3, '#3f7f4a', L / 2 + .3, .15, -.55); bx(P, .4, .25, .3, '#8a6038', L / 2 + .3, .125, .6); }
const PICK = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
function turbineRotor(P, x, y, z) {   /* the Wind Turbine's spinner and three white blades, round (x, y, z) */
  P.put(new THREE.ConeGeometry(.1, .22, 14).rotateX(Math.PI / 2), '#e8e8e2', M4(x, y, z + .08));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .35; P.put(new THREE.CylinderGeometry(.015, .07, 1.5, 6).scale(1, 1, .35).translate(0, .78, 0), '#f6f6f2', M4(x, y, z, 0, 0, -a)); }
}
function leafPlant(P, x, y, z, s = 1, col = '#5f9a3a', o = {}) {
  const n = o.n || 6, lc = ['#' + new THREE.Color(col).getHexString(), '#' + new THREE.Color(col).multiplyScalar(.82).getHexString()];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + x * 3.1 + z * 1.7, L = (o.len || .2) * s;
    P.put(new THREE.SphereGeometry(1, 6, 4).scale(L * .5, .012 * s + .006, L * .22).translate(L * .45, 0, 0), lc[i % 2], M4(x, y + .02 * s, z, a, 0, o.up || .55)); }
  if (o.head) P.put(new THREE.SphereGeometry(.07 * s, 10, 8), o.head, M4(x, y + .07 * s, z));
  if (o.fruit) for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; P.put(new THREE.SphereGeometry(.035 * s, 8, 6), o.fruit, M4(x + Math.cos(a) * .07 * s, y + .1 * s + i * .03, z + Math.sin(a) * .07 * s)); }
}
const BUILD4 = {
  canteen: (P, w, d) => {   // owner 19 Dec: "a cookout area ... an overhanging tent above it ... chairs and tables, and ... a grill": a striped canopy on poles over a barrel grill, a picnic table with benches, camp chairs, a cooler and a menu board
    const cx = 0, cz = -.1, cw = w * .8, cd = d * .7; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cy(P, .04, .04, 1.55, '#6a4528', cx + x * cw / 2, .78, cz + z * cd / 2);
    for (let i = 0; i < 8; i++) { const x0 = cx - cw / 2 + i * cw / 8; bx(P, cw / 8 + .01, .03, cd + .3, i % 2 ? '#efe6d0' : '#c8603a', x0 + cw / 16, 1.6, cz, 0, .12); }
    for (const k of [-1, 1]) for (let i = 0; i < 8; i++) P.put(new THREE.ConeGeometry(.08, .12, 3).rotateX(Math.PI), i % 2 ? '#efe6d0' : '#c8603a', M4(cx - cw / 2 + (i + .5) * cw / 8, 1.53 + k * .02, cz + k * (cd / 2 + .12) - k * .02));
    const gx = -cw * .3, gz = cz - cd * .2; for (const k of [-1, 1]) for (const j of [-1, 1]) rodP(P, gx + k * .22, 0, gz + j * .12, gx + k * .18, .42, gz + j * .1, .018, '#2e3236');
    P.put(new THREE.CylinderGeometry(.2, .2, .62, 14, 1, false, 0, Math.PI), '#2e3236', M4(gx, .5, gz, 0, 0, Math.PI / 2)); bx(P, .6, .02, .36, '#4a4e54', gx, .5, gz); for (let i = 0; i < 4; i++) bx(P, .1, .03, .06, '#8a3a24', gx - .2 + i * .13, .53, gz + (i % 2) * .08 - .04);
    P.win(box(.5, .01, .3), M4(gx, .49, gz)); cy(P, .02, .02, .12, '#2e3236', gx + .3, .62, gz); bx(P, .2, .02, .12, '#8a6038', gx + .45, .48, gz);
    const tx = cw * .12, tz = cz + cd * .12; bx(P, .9, .04, .4, '#a57a48', tx, .45, tz); for (const k of [-1, 1]) { rodP(P, tx + k * .35, 0, tz - .2, tx + k * .35, .44, tz + .2, .025, '#6a4528'); rodP(P, tx + k * .35, 0, tz + .2, tx + k * .35, .44, tz - .2, .025, '#6a4528'); bx(P, .9, .035, .14, '#8a6038', tx, .26, tz + k * .36); }
    for (let i = 0; i < 3; i++) { cy(P, .06, .06, .01, '#e8e2d4', tx - .3 + i * .3, .475, tz); cy(P, .025, .022, .07, '#c8352c', tx - .25 + i * .3, .5, tz + .1); }
    for (const [x, z, r] of [[cw * .42, cz + cd * .4, -.6], [-cw * .05, cz + cd * .48, .3]]) { for (const k of [-1, 1]) rodP(P, x + k * .12, 0, z - .1, x - k * .12, .25, z + .1, .015, '#3a3e42'); bx(P, .26, .02, .24, '#3f6e8a', x, .26, z, r); bx(P, .26, .24, .02, '#3f6e8a', x, .38, z - .12, r, -.2); }
    bx(P, .4, .26, .26, '#3f8ac8', cw * .38, .13, cz - cd * .3); bx(P, .42, .04, .28, '#e8e2d4', cw * .38, .28, cz - cd * .3);
    cy(P, .02, .02, .9, '#5a3b23', -cw / 2 - .15, .45, cz + cd / 2 + .1); bx(P, .4, .3, .03, '#2a1e14', -cw / 2 - .15, .85, cz + cd / 2 + .12); for (let i = 0; i < 3; i++) bx(P, .26, .02, .01, '#e8e2d4', -cw / 2 - .15, .93 - i * .07, cz + cd / 2 + .14); },
  mess: (P, w, d) => {   // owner 19 Dec, round 2: "you can be one tile empty with the kitchen showing. The seating area can be below the cover": an open-air kitchen on the left tile (no roof, so you see it), the long tables under a steel roof on the right tile
    const t = w / 2, kx = -t / 2, sx = t / 2; bx(P, w * .94, .08, d * .86, '#9a948a', 0, .04, 0);
    /* kitchen: a steel back counter with a big flat-top grill and pots on burners, a fridge, a prep table with a chopping board, a sink, sacks and a veg crate, a stovepipe */
    const kz = -d * .43 + .3, c0 = kx - t * .42; bx(P, 1.5, .5, .4, '#b9c2c8', kx - .25, .33, kz); bx(P, 1.5, .03, .42, '#d4dade', kx - .25, .59, kz);
    bx(P, .8, .04, .36, '#2e3236', kx - .6, .62, kz); P.win(box(.7, .005, .28), M4(kx - .6, .645, kz)); for (let i = 0; i < 3; i++) bx(P, .1, .03, .07, '#8a3a24', kx - .8 + i * .2, .65, kz + .06); for (let i = 0; i < 4; i++) cy(P, .06, .06, .02, '#e8c33a', kx - .85 + i * .17, .655, kz - .08);
    cy(P, .05, .05, 1.3, '#5f666e', kx - .6, 1.3, kz - .15); cy(P, .07, .07, .06, '#2a2a2a', kx - .6, 1.97, kz - .15);
    for (let i = 0; i < 2; i++) { cy(P, .15, .13, .26, '#9aa0a6', kx - .05 + i * .36, .74, kz); cy(P, .155, .155, .02, '#7d8388', kx - .05 + i * .36, .87, kz); } cy(P, .012, .012, .3, '#6a4528', kx, .95, kz, 0, 0, .4);
    bx(P, .5, 1.15, .45, '#d4dade', kx + .78, .62, kz); bx(P, .02, .9, .01, '#7d8388', kx + .58, .67, kz + .23); bx(P, .5, .02, .4, '#7d8388', kx + .78, .66, kz + .02);
    const pz = d * .05; bx(P, .9, .04, .45, '#b9c2c8', kx - .1, .55, pz); for (const [a, b2] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(P, .04, .53, .04, '#8f9aa6', kx - .1 + a * .4, .27, pz + b2 * .18); bx(P, .9, .02, .4, '#8f9aa6', kx - .1, .15, pz);
    bx(P, .3, .03, .22, '#c8a46a', kx - .25, .585, pz); for (let i = 0; i < 3; i++) P.put(new THREE.SphereGeometry(.055, 8, 6), ['#d8352c', '#e8c33a', '#7fae4a'][i], M4(kx + .05 + i * .12, .62, pz)); for (let i = 0; i < 3; i++) cy(P, .08, .07, .1, '#c8ccd0', kx - .1 + i * .18, .2, pz);
    bx(P, .45, .5, .4, '#c8ccd0', c0 + .25, .25, d * .2); bx(P, .32, .06, .26, '#8fb0c0', c0 + .25, .48, d * .2); cy(P, .015, .015, .2, '#8f9aa6', c0 + .25, .6, d * .2 - .14);
    for (let i = 0; i < 2; i++) P.put(new THREE.SphereGeometry(.16, 8, 6).scale(1, 1.2, .8), '#c8b48a', M4(kx + .35 + i * .3, .17, d * .36)); bx(P, .4, .2, .3, '#9a6d3e', kx - .3, .14, d * .36); for (let i = 0; i < 4; i++) P.put(new THREE.SphereGeometry(.06, 8, 6), '#e07a2a', M4(kx - .42 + i * .08, .27, d * .36));
    /* seating: a steel roof on four posts, two long tables with benches and plates, a sign */
    const cw = t * .84, cd = d * .76; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(P, .1, 1.9, .1, '#5d6570', sx + x * cw / 2, 1.0, z * cd / 2);
    bx(P, cw + .3, .06, cd + .3, '#a8843c', sx, 1.98, 0, 0, .06); for (let i = 0; i < 7; i++) bx(P, .02, .07, cd + .32, '#93732f', sx - cw / 2 - .1 + i * (cw + .2) / 6, 2.02, 0, 0, .06); bx(P, cw + .4, .1, .06, '#c47a2e', sx, 1.92, cd / 2 + .17);
    for (let r = 0; r < 2; r++) { const z = -cd * .22 + r * cd * .46; bx(P, cw * .82, .04, .34, '#a57a48', sx, .45, z); for (const k of [-1, 1]) { bx(P, .04, .43, .28, '#6a4528', sx + k * cw * .36, .22, z); bx(P, cw * .82, .03, .12, '#8a6038', sx, .26, z + k * .3); }
      for (let i = 0; i < 4; i++) cy(P, .06, .06, .01, '#e8e2d4', sx - cw * .3 + i * cw * .2, .475, z); }
    sideSign(P, w * .47, 1.5, 0, '#7a3a1e', 'meal', 1.1); },
  clinic: (P, w, d) => {   // owner 19 Dec: "too sophisticated for a level two building ... add some wood": a plank cabin with a tin roof, a canvas awning with a red cross, a cot under it, a crate of supplies
    const oz = -.14, S = shiftP(P, 0, oz), cw = w * .8, cd = d * .6, fz = oz + cd / 2;
    cabin(S, cw, cd, '#8a8f86', { plank: true, wall: ['#9a7a52', '#8a6a44'], windows: [cw * .1, cw * .32], woodTrim: true }); for (let i = 0; i < 9; i++) bx(P, .015, 1.1, .02, '#6a4a2c', -cw / 2 + (i + .5) * cw / 9, .6, fz + .015);
    sideSign(S, cw / 2 + .15, .8, 0, '#efe6d0', 'cross', 1.1);
    awningP(P, -.95, .05, fz + .02, fz + .48, 1.05, .92, ['#efe6d0', '#e2dac6']); bx(P, .3, .1, .02, '#c8352c', -.45, .86, fz + .5); bx(P, .1, .3, .02, '#c8352c', -.45, .86, fz + .5);
    const sx = .9, sz = fz + .35; bx(P, .9, .04, .3, '#d9d4c6', sx, .3, sz); for (const k of [-1, 1]) for (const j of [-1, 1]) bx(P, .04, .28, .04, '#6a4528', sx + j * .4, .14, sz + k * .12); bx(P, .22, .06, .2, '#f4f1e8', sx - .32, .35, sz);
    bx(P, .34, .26, .26, '#9a6d3e', 1.75, .13, fz + .4); bx(P, .16, .05, .01, '#c8352c', 1.75, .15, fz + .535); bx(P, .05, .16, .01, '#c8352c', 1.75, .15, fz + .535); },
  barrel: (P, w, d) => {   // rain barrel fed by a little shed roof and a gutter, a tap with a bucket, a second barrel, a puddle
    bx(P, .9, .05, .7, '#5a3b23', -.3, 1.25, -.45, 0, -.25); for (const [x, z, h] of [[-.72, -.75, 1.3], [.12, -.75, 1.3], [-.72, -.15, 1.15], [.12, -.15, 1.15]]) bx(P, .07, h, .07, '#6a4528', x, h / 2, z);
    P.put(new THREE.CylinderGeometry(.05, .05, .9, 12, 1, true, 0, Math.PI), '#7d8388', M4(-.3, 1.12, -.08, 0, 0, Math.PI / 2)); rodP(P, .1, 1.1, -.06, .3, .9, .1, .03, '#7d8388'); rodP(P, .3, .9, .1, .3, .75, .1, .03, '#7d8388');
    for (const [x, z] of [[.3, .1]]) { bx(P, .62, .12, .62, '#8c8478', x, .06, z); bx(P, .62, .12, .62, '#9a948a', x, .18, z, .1); P.put(cyl(.27, .24, .62, 18), '#7a5232', M4(x, .55, z)); for (const y of [.33, .55, .78]) P.put(cyl(.28, .28, .04, 18), '#4e555c', M4(x, y, z)); P.put(cyl(.27, .27, .02, 18), '#2a3a44', M4(x, .85, z)); }
    cy(P, .025, .025, .1, '#8f9aa6', .3, .38, .4, 0, Math.PI / 2); bucketP(P, .3, .0, .55); P.put(new THREE.CircleGeometry(.3, 18).rotateX(-Math.PI / 2).scale(1.4, 1, .8), '#3f5a6a', M4(.45, .012, .62));
    P.put(cyl(.18, .17, .44, 14), '#7a5232', M4(-.55, .22, .35)); for (const y of [.08, .36]) P.put(cyl(.19, .19, .03, 14), '#4e555c', M4(-.55, y, .35)); P.put(cyl(.19, .19, .03, 14), '#6a4528', M4(-.55, .45, .35)); },
  water: (P, w, d) => {   // rain collector (owner 19 Dec: "let's do the funnel roof"): a round tank with a wide funnel right on top catching the rain, a tap, a bucket and jerrycans
    bx(P, 1.2, .12, 1.2, '#8c8478', 0, .06, 0); P.put(cyl(.5, .5, 1.0, 22), '#4e7a8c', M4(0, .62, 0)); for (const y of [.3, .62, .94]) P.put(cyl(.515, .515, .05, 22), '#3e6272', M4(0, y, 0));
    P.put(new THREE.CylinderGeometry(.78, .5, .38, 22, 1, true), '#5d8aa8', M4(0, 1.31, 0)); P.put(new THREE.CylinderGeometry(.77, .49, .37, 22, 1, true).scale(-1, 1, 1), '#2f4a5a', M4(0, 1.31, 0));
    P.put(new THREE.TorusGeometry(.78, .03, 6, 28).rotateX(Math.PI / 2), '#3e6272', M4(0, 1.5, 0)); P.put(new THREE.CircleGeometry(.48, 20).rotateX(-Math.PI / 2), '#26404c', M4(0, 1.13, 0)); P.put(new THREE.CircleGeometry(.12, 12).rotateX(-Math.PI / 2), '#7fb0d0', M4(0, 1.14, 0));
    cy(P, .035, .035, .16, '#3a3e42', .28, .25, .48, 0, Math.PI / 2); bucketP(P, .3, 0, .72, '#5d7a8c'); jerry(P, -.75, .5, .3); jerry(P, -.55, .72, -.2, '#3f6e9a'); },
  well: (P, w, d) => {   // a well of neat cut-stone blocks, open in the middle down to dark water, a shingled roof on log posts, a crank winch with a rope and bucket, a trough
    const R = .48; for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) { const a = (i + (r % 2) * .5) / 14 * Math.PI * 2; bx(P, .2, .13, .14, ['#8c8478', '#9a948a', '#847c70', '#968e82'][(i + r) % 4], Math.cos(a) * R, .075 + r * .14, Math.sin(a) * R, -a + Math.PI / 2); }
    P.put(new THREE.TorusGeometry(R, .085, 6, 28).rotateX(Math.PI / 2).scale(1, .6, 1), '#a39b8e', M4(0, .62, 0)); P.put(new THREE.CylinderGeometry(R - .08, R - .08, .5, 22, 1, true).scale(-1, 1, 1), '#2a2622', M4(0, .38, 0)); P.put(new THREE.CircleGeometry(R - .08, 22).rotateX(-Math.PI / 2), '#1c2a32', M4(0, .2, 0));
    for (const k of [-1, 1]) { cy(P, .06, .07, 1.5, '#6a4528', k * .58, .9, 0); bx(P, .1, .1, .1, '#5a3b23', k * .58, .62, 0); }
    gableRoof(P, 0, 1.6, 0, 1.3, .9, .4, '#7a4a2e');
    cy(P, .07, .07, 1.2, '#8a6038', 0, 1.22, 0, 0, 0, Math.PI / 2); bx(P, .05, .25, .05, '#5a3b23', .66, 1.12, 0); bx(P, .16, .04, .04, '#5a3b23', .72, 1.0, 0); for (let i = 0; i < 5; i++) cy(P, .075, .075, .02, '#c8b48a', -.15 + i * .06, 1.22, 0, 0, 0, Math.PI / 2);
    cy(P, .007, .007, .4, '#c8b48a', .05, 1.0, .07); bucketP(P, .05, .66, .07, '#7a5232');
    bx(P, .8, .2, .3, '#8c8478', .2, .1, .9); bx(P, .7, .04, .2, '#3f5a6a', .2, .19, .9); },
  bonfire: (P, w, d) => {   // fire pit: two rings of stones, a log teepee over embers
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P.put(lump(.12 + hash(i, 2) * .04, i + 3, .16).scale(1.2, .8, 1), ['#8c8478', '#7a7368', '#a39b8e'][i % 3], M4(Math.cos(a) * .46, .08, Math.sin(a) * .46, -a)); }
    for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI * 2; P.put(lump(.08, i + 20, .16), '#6e675c', M4(Math.cos(a) * .44, .2, Math.sin(a) * .44)); }
    P.put(new THREE.CircleGeometry(.4, 20).rotateX(-Math.PI / 2), '#2a2420', M4(0, .02, 0)); for (let i = 0; i < 7; i++) { const a = i * 2.3; P.put(lump(.05, i, .2), i % 2 ? '#8a2a10' : '#3a2a20', M4(Math.cos(a) * .15, .04, Math.sin(a) * .15)); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; rodP(P, Math.cos(a) * .3, .03, Math.sin(a) * .3, Math.cos(a) * .03, .55, Math.sin(a) * .03, .04, i % 2 ? '#6f4a2c' : '#5a3b23'); }
  },   /* owner 19 Dec ("I like the previous one better ... The stone and the stuff in the middle is fine. What's the point of the log"): back to just the stone ring and the fire, no log seats, spit or wood stack */
  hq: (P, w, d) => {   // the Camp (owner 19 Dec: "very busy", the table "way too huge", no campfire): a big canvas tent, a small map table with a radio, supplies and the flag
    const S = shiftP(P, -.4, -.5); tentG(S, w * .55, d * .48, '#b9a37a', { h: 1.5, col2: '#a8926a' }); for (const k of [-1, 1]) for (const j of [-1, 1]) guy(P, -.4 + k * w * .23, .9, -.5 + j * d * .2, -.4 + k * w * .36, -.5 + j * d * .29);
    const tx = 1.35, tz = .9; bx(P, .6, .04, .4, '#8a6038', tx, .5, tz); for (const k of [-1, 1]) for (const j of [-1, 1]) bx(P, .04, .5, .04, '#5a3b23', tx + k * .26, .25, tz + j * .16); bx(P, .34, .01, .24, '#e8dcb8', tx - .08, .525, tz, .2); bx(P, .14, .1, .1, '#3a3e42', tx + .18, .57, tz - .06); cy(P, .005, .005, .3, '#3a3e42', tx + .22, .75, tz - .06);
    crates(P, -1.7, 1.3, 2); jerry(P, -1.1, 1.5, .3); flag(P, 1.9, -.9, 2.6); P.put(cyl(.16, .2, .1, 14), '#8c8478', M4(1.9, .05, -.9)); },
  hq2: (P, w, d) => {   // the Lodge: a big log house with a roofed porch, rocking chair, lanterns, woodpile, barrels, flag and a split-rail fence
    const S = shiftP(P, 0, -.45), cw = w * .76, cd = d * .5, fz = -.45 + cd / 2; cabin(S, cw, cd, '#7a4a2e', { h: 1.6, chimney: true, windows: [cw * .05, cw * .28] }); sideSign(S, cw / 2 + .15, 1.0, 0, '#5a3b23', 'bed', 1.2);
    bx(P, cw + .1, .14, .7, '#8a6a44', 0, .07, fz + .35); for (let i = 0; i < 9; i++) bx(P, .015, .145, .7, '#6a4a2c', -cw / 2 + i * cw / 8, .075, fz + .35);
    awningP(P, -cw / 2, cw / 2, fz + .02, fz + .7, 1.55, 1.35, ['#6a4528', '#5a3b23']); for (let i = 0; i < 12; i++) bx(P, .03, .3, .03, '#6a4528', -cw / 2 + .2 + i * (cw - .4) / 11, .3, fz + .68); bx(P, cw, .04, .05, '#6a4528', 0, .45, fz + .68);
    chairP(P, .9, fz + .35, -.3, '#7a5232'); lampPost(P, -cw / 2 + .2, fz + .68, 1.1); lampPost(P, cw / 2 - .4, fz + .68, 1.1);
    logPile(P, 1.6, 1.6, 3); logPile(P, 1.8, .9, 2); drumP(P, -1.85, 1.25, '#7a5232'); drumP(P, -1.5, 1.45, '#7a5232'); flag(P, -1.95, 2.0, 2.8);
    for (let i = 0; i < 4; i++) { bx(P, .06, .5, .06, '#6f4a2c', -1.2 + i * .45, .25, 2.2); if (i < 3) for (const y of [.2, .42]) rodP(P, -1.2 + i * .45, y, 2.2, -.75 + i * .45, y + .02, 2.2, .025, '#8a6038'); } },
  hq3: (P, w, d) => {   // the Fort (owner 19 Dec: at least as big as the Lodge, no watchtower, no fence): a big stone keep with battlements, banners, sandbags and the flag
    const S = shiftP(P, 0, -.3), cw = w * .84, cd = d * .62, fz = -.3 + cd / 2; stoneHall(S, cw, cd, '#4e555c', { h: 2.3, chimney: true, windows: [cw * .1, cw * .32] });
    for (let i = 0; i < 9; i++) bx(P, .2, .24, .2, '#9a948a', -cw / 2 + i * cw / 8, 2.42, fz + .05); for (const k of [-.75, .75]) { bx(P, .42, 1.0, .02, '#8a2a20', k * cw * .3, 1.45, fz + .12); bx(P, .18, .18, .025, '#d8b04a', k * cw * .3, 1.62, fz + .13); }
    sandbags(P, .9, fz + .75, 3, 0, 2); flag(P, -cw / 2 - .2, fz + .3, 3.4); },
  tent: (P, w, d) => {   // a small tent with guy ropes and pegs, a backpack and a lantern on a stick (owner 19 Dec: no green roll at the door, no campfire)
    const S = shiftP(P, -.15, -.2); tentG(S, w * .62, d * .56, '#c9b48a'); for (const k of [-1, 1]) for (const j of [-1, 1]) guy(P, -.15 + k * .3, .7, -.2 + j * .6, -.15 + k * .95, -.2 + j * .75);
    bx(P, .26, .34, .16, '#7a4a3a', .7, .17, .5, .4); bx(P, .2, .14, .06, '#6a3a2e', .73, .14, .6, .4);
    cy(P, .015, .015, 1.1, '#6a4528', .9, .55, -.4, 0, .1); bx(P, .1, .14, .1, '#2e3236', .9, 1.0, -.32); P.win(box(.06, .08, .06), M4(.9, .99, -.32)); },
  stonehouse: (P, w, d) => {   // a stone cottage with a flower box, a woodpile by the side and a bench (owner 19 Dec: less busy in front, no green on the side)
    const S = shiftP(P, 0, -.18), cw = w * .74, cd = d * .62, fz = -.18 + cd / 2; stoneHall(S, cw, cd, '#6a4a3a', { chimney: true });
    bx(P, .48, .1, .14, '#6a4528', cw * .22, .5, fz + .16); for (let i = 0; i < 5; i++) P.put(lump(.05, i, .2), ['#c8352c', '#e8c83a', '#e8e2d4', '#c8603a', '#c8352c'][i], M4(cw * .22 - .18 + i * .09, .6, fz + .17));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) cy(P, .07, .07, .5, i % 2 ? '#8a5a32' : '#7a4f2c', cw / 2 + .2, .07 + r * .13, -.1 + i * .15 + (r % 2) * .07, 0, Math.PI / 2);
    benchP(P, -.6, fz + .45, .6, Math.PI); },
  cabin: (P, w, d) => {   // a log cabin with a porch lantern, a woodpile and chopping block with an axe, a rain barrel (owner 19 Dec: the front in wood too)
    const S = shiftP(P, 0, -.18), cw = w * .74, cd = d * .62, fz = -.18 + cd / 2; cabin(S, cw, cd, '#7a4a2e', { chimney: true, woodTrim: true });
    lampPost(P, -cw / 2 - .05, fz + .3, 1.0); logPile(P, .55, fz + .45, 2); cy(P, .15, .17, .3, '#8a6038', 1.0, .15, fz + .35); cy(P, .15, .15, .01, '#c8a06a', 1.0, .3, fz + .35);
    rodP(P, .95, .3, fz + .35, 1.05, .62, fz + .3, .015, '#6a4528'); bx(P, .12, .08, .02, '#9aa0a6', .98, .34, fz + .35, 0, 0, .3);
    P.put(cyl(.17, .15, .42, 14), '#7a5232', M4(cw / 2 + .2, .21, -.5)); P.put(cyl(.18, .18, .03, 14), '#4e555c', M4(cw / 2 + .2, .38, -.5)); },
  farm: (P, w, d) => {   // garden plot (owner 19 Dec: plants that look like plants): raised timber beds of brown soil with cabbages, tomatoes on stakes and leafy carrots, a bean teepee
    for (const [z, crop] of [[-.6, 'cab'], [.0, 'tom'], [.6, 'car']]) { bx(P, w * .82, .2, .44, '#6a4528', -.05, .1, z); bx(P, w * .82 - .1, .02, .36, '#5a3e26', -.05, .2, z);
      for (let i = 0; i < 5; i++) { const x = -.05 - w * .33 + i * w * .66 / 4;
        if (crop === 'cab') leafPlant(P, x, .21, z, 1.3, '#7fae4a', { n: 7, head: '#a8d06a', up: .35 });
        else if (crop === 'car') leafPlant(P, x, .21, z, 1.1, '#5f9a38', { n: 6, up: 1.0, len: .24 });
        else { cy(P, .01, .01, .6, '#8a6038', x, .5, z); leafPlant(P, x, .21, z, 1.3, '#4f8a3a', { n: 6, up: .9, fruit: '#d8352c' }); } } }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; rodP(P, .95 + Math.cos(a) * .18, 0, 1.0 + Math.sin(a) * .18, .95, 1.0, 1.0, .012, '#8a6038'); } for (let i = 0; i < 5; i++) leafPlant(P, .95, .15 + i * .17, 1.0, .7, '#5f9a3a', { n: 4, up: .2 }); },
  field: (P, w, d) => {   // fenced farm (owner 19 Dec: less yellow and busy, crops you can see): green corn and cabbage rows on brown soil, a scarecrow in a hat, a gate
    fenceRing(P, w * .94, d * .94, .6);
    for (let r = 0; r < 4; r++) { const z = -.75 + r * .5; bx(P, w * .82, .05, .34, '#5a3e26', 0, .025, z); for (let i = 0; i < 5; i++) { const x = -.85 + i * .38 + (r % 2) * .1;
      if (r < 2) { cy(P, .02, .03, .8, '#6f8a3a', x, .4, z); for (let k = 0; k < 4; k++) P.put(new THREE.SphereGeometry(1, 6, 4).scale(.22, .015, .05).translate(.2, 0, 0), k % 2 ? '#5f8a34' : '#6f9e3f', M4(x, .25 + k * .14, z, k * 1.9 + i, 0, -.5)); P.put(cyl(.035, .04, .16, 8), '#e0c860', M4(x + .04, .5, z, 0, 0, .3)); }
      else leafPlant(P, x, .05, z, 1.3, '#7fae4a', { n: 7, head: '#a8d06a', up: .35 }); } }
    const sx = .6, sz = -.05; cy(P, .03, .03, 1.5, '#6a4528', sx, .75, sz); cy(P, .025, .025, .8, '#6a4528', sx, 1.2, sz, 0, 0, Math.PI / 2); bx(P, .4, .36, .14, '#3f6e8a', sx, 1.05, sz); bx(P, .3, .2, .14, '#5a3b23', sx, .78, sz);
    P.put(new THREE.SphereGeometry(.11, 12, 8), '#d8c08a', M4(sx, 1.38, sz)); cy(P, .18, .18, .02, '#7a5232', sx, 1.46, sz); cy(P, .1, .11, .12, '#7a5232', sx, 1.52, sz); for (const k of [-1, 1]) bx(P, .12, .08, .08, '#d8c08a', sx + k * .45, 1.18, sz); },
  irrig: (P, w, d) => {   // irrigated farm (owner 19 Dec: brown soil, plants you can see): leafy beds, a raised tank on a stand with a pipe and sprinkler heads, a channel and a hose reel
    bx(P, w * .92, .06, d * .92, '#6a5236', 0, .03, 0);
    for (let r = 0; r < 3; r++) { const z = -.65 + r * .6; bx(P, w * .62, .16, .42, '#4a3220', -.25, .1, z);   /* owner 19 Dec: "the crop in irrigated farm looks smaller than the fence farm": corn, staked tomatoes and cabbages at the fenced farm's size or bigger */
      for (let i = 0; i < 4; i++) { const x = -.85 + i * .4;
        if (r === 0) { cy(P, .022, .032, .95, '#6f8a3a', x, .66, z); for (let k = 0; k < 4; k++) P.put(new THREE.SphereGeometry(1, 6, 4).scale(.25, .016, .055).translate(.22, 0, 0), k % 2 ? '#5f8a34' : '#6f9e3f', M4(x, .45 + k * .16, z, k * 1.9 + i, 0, -.5)); P.put(cyl(.04, .045, .18, 8), '#e0c860', M4(x + .045, .8, z, 0, 0, .3)); }
        else if (r === 1) { cy(P, .015, .015, .85, '#8a6a44', x + .1, .6, z); leafPlant(P, x, .18, z, 1.7, '#5f9a38', { n: 6, up: .9, fruit: '#d8352c' }); leafPlant(P, x, .45, z, 1.3, '#6aa040', { n: 5, up: .8, fruit: '#e0442c' }); }
        else leafPlant(P, x, .18, z, 1.75, '#6f9e3f', { n: 8, head: '#a8d06a', up: .35 }); } }
    bx(P, .08, .05, d * .8, '#5d8aa8', .45, .07, 0); P.put(box(.06, .01, d * .78), '#7fb0d0', M4(.45, .1, 0));
    for (const [x, z] of [[-.2, -.2], [.0, -.2], [-.2, .2], [.0, .2]]) cy(P, .04, .04, .9, '#6a6a6a', .85 + x, .45, -.7 + z); cy(P, .3, .3, .5, '#4e7a8c', .75, 1.15, -.8); P.put(new THREE.SphereGeometry(.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#4e7a8c', M4(.75, 1.4, -.8));
    rodP(P, .75, .9, -.8, .75, .25, -.8, .03, '#8f9aa6'); cy(P, .02, .02, 1.6, '#8f9aa6', -.3, .3, -.95, 0, 0, Math.PI / 2); for (let i = 0; i < 3; i++) { const x = -.9 + i * .55; cy(P, .015, .015, .3, '#8f9aa6', x, .45, -.95); P.put(new THREE.ConeGeometry(.05, .06, 8).rotateX(Math.PI), '#c8ccd0', M4(x, .6, -.95)); }
    cy(P, .14, .14, .1, '#c8603a', .85, .2, .8, 0, 0, Math.PI / 2); P.put(new THREE.TorusGeometry(.12, .025, 6, 16), '#3f8a4a', M4(.85, .2, .8, Math.PI / 2)); for (const k of [-1, 1]) bx(P, .03, .3, .03, '#6a4528', .85 + k * .07, .15, .8); },
  generator: (P, w, d) => {   // owner 19 Dec ("take out the cover ... outdoor generators ... the generator itself looks fine"): an open-air diesel generator on a skid, with a tall exhaust (it smokes only while it runs: exhaustSmoke), a fuel tank and cans, a hazard sign and a cable drum
    bx(P, 1.3, .08, .8, '#3a3e42', 0, .04, -.1); bx(P, 1.15, .55, .62, '#4e6a4e', 0, .38, -.1); bx(P, 1.18, .06, .65, '#3a4a3a', 0, .68, -.1); for (let i = 0; i < 6; i++) bx(P, .04, .3, .01, '#3a4a3a', -.45 + i * .12, .4, .22);
    bx(P, .3, .26, .02, '#2e3236', .35, .42, .215); for (let i = 0; i < 3; i++) P.win(box(.04, .04, .01), M4(.27 + i * .08, .5, .23)); cy(P, .04, .04, .02, '#c8a23a', .35, .36, .23, 0, Math.PI / 2);
    bx(P, .2, .2, .01, '#e8c33a', -.2, .45, .215, 0, 0, Math.PI / 4); bx(P, .12, .12, .012, '#2e2e2e', -.2, .45, .217, 0, 0, Math.PI / 4);
    cy(P, .09, .09, .3, '#6a6f75', -.4, .85, -.25); cy(P, .05, .05, 1.0, '#5f666e', -.4, 1.45, -.25); cy(P, .075, .075, .08, '#2a2a2a', -.4, 1.98, -.25); rodP(P, -.4, 2.0, -.25, -.4, 2.12, -.12, .05, '#2a2a2a');
    cy(P, .2, .2, .55, '#b2493f', .82, .3, -.55, 0, 0, Math.PI / 2); for (const k of [-1, 1]) bx(P, .06, .12, .3, '#3a3e42', .82 + k * .22, .06, -.55); cy(P, .04, .04, .05, '#2e2e2e', .82, .52, -.55); rodP(P, .55, .3, -.55, .5, .3, -.35, .025, '#2e2e2e');
    jerry(P, .9, .6, .2, '#b2493f'); jerry(P, 1.05, .45, -.05, '#c8a23a');
    cy(P, .22, .22, .25, '#8a6038', -.85, .22, .65, 0, 0, Math.PI / 2); cy(P, .16, .16, .26, '#2e2e2e', -.85, .22, .65, 0, 0, Math.PI / 2); rodP(P, -.6, .2, .6, -.4, .2, .22, .02, '#2e2e2e'); },
  radio: (P, w, d) => {   // radio tower: the lattice mast with guy wires to anchors, two dish antennas, a hut with a solar panel and a whip aerial
    const H = 4.2; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rodP(P, x * .24, 0, z * .24, x * .06, H, z * .06, .025, '#8f9aa6');
    for (let i = 1; i < 9; i++) { const y = i * H / 9, k = .24 - .18 * y / H; for (const [a, b, c, e] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) rodP(P, a * k, y, b * k, c * k, y, e * k, .012, i % 2 ? '#c83a32' : '#e8e2d4'); }
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { rodP(P, 0, H * .75, 0, x * 1.05, .02, z * 1.05, .006, '#5a5f66'); P.put(box(.12, .1, .12), '#8c8478', M4(x * 1.05, .05, z * 1.05)); }
    for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + .4; bx(P, .1, .5, .04, '#d8d4c8', Math.sin(a) * .13, H * .86, Math.cos(a) * .13, a); }   /* owner 19 Dec ("this white stuff in the middle ... I don't know what that is"): panel antennas round the top, a beacon and a whip aerial */
    bx(P, .12, .04, .12, '#5a5f66', 0, H + .02, 0); cy(P, .012, .012, 1.0, '#3a3e42', 0, H + .55, 0); P.put(new THREE.SphereGeometry(.07, 10, 6), '#ff3a2a', M4(0, H + 1.08, 0)); P.win(new THREE.SphereGeometry(.05, 10, 6), M4(0, H + 1.08, 0)); P.put(new THREE.SphereGeometry(.05, 10, 6), '#ff3a2a', M4(0, H * .5, .1));
    { const A = -.9, y = H * .58, at = (r) => [Math.sin(A) * r, Math.cos(A) * r]; let [x, z] = at(.36); cy(P, .62, .16, .2, '#e8e2d4', x, y, z, A, Math.PI / 2); [x, z] = at(.47); cy(P, .5, .5, .01, '#c9c3b6', x, y, z, A, Math.PI / 2); [x, z] = at(.2); cy(P, .05, .05, .3, '#5a5f66', x, y, z, A, Math.PI / 2);
      for (const k of [-1, 1]) { const [x1, z1] = at(.47); rodP(P, x1 + Math.cos(A) * .45 * k, y, z1 - Math.sin(A) * .45 * k, ...(() => { const [x2, z2] = at(.95); return [x2, y, z2]; })(), .012, '#5a5f66'); } { const [x2, z2] = at(.97); bx(P, .1, .1, .1, '#3a3e42', x2, y, z2, A); } }   /* owner 19 Dec: "a huge dish so that ... player would know"; no hut ("Do we even need that little house") */
    bx(P, .5, .5, .35, '#5a5f66', .55, .25, -.55); P.win(box(.08, .06, .01), M4(.45, .38, -.37)); rodP(P, .55, .45, -.55, .08, .6, -.08, .02, '#2e2e2e'); },
  ammofactory: (P, w, d) => {   // owner 19 Dec ("No slope top building, please", "two barrels on each corner", ammo boxes and a gun rack): a flat-roofed corrugated steel works with a roll-up door onto a press line, roof vents and a stack, a loading pallet of ammo crates, a rifle rack
    const cw = w * .66, cd = d * .6, oz = -.18, H = 2.0, fz = oz + cd / 2, x0 = -w * .1;   /* survivor scale (owner 19 Dec): 2.0 walls, a 1.45 roll-up door */ bx(P, cw + .2, .1, cd + .2, '#8a857a', x0, .05, oz);
    bx(P, cw, H, cd, '#7d868c', x0, H / 2 + .1, oz); for (let i = 0; i < 22; i++) bx(P, .03, H - .05, .01, '#6a7278', x0 - cw / 2 + .1 + i * (cw - .2) / 21, H / 2 + .1, fz + .006); bx(P, cw + .1, .14, cd + .1, '#5a6066', x0, H + .17, oz); bx(P, cw + .1, .04, cd + .1, '#c8a23a', x0, H + .03, oz);
    const dx = x0 + cw * .12; bx(P, 1.0, 1.45, .02, '#2a2d30', dx, .83, fz + .01); bx(P, 1.0, .35, .03, '#a8aeb2', dx, 1.4, fz + .02); for (let i = 0; i < 5; i++) bx(P, 1.0, .015, .035, '#8a9196', dx, 1.26 + i * .06, fz + .02); for (const k of [-1, 1]) bx(P, .08, 1.6, .06, '#c8a23a', dx + k * .54, .85, fz + .03);
    bx(P, .8, .05, .25, '#3a3e42', dx, .45, fz - .2); for (let i = 0; i < 5; i++) cy(P, .025, .025, .25, '#8f9aa6', dx - .32 + i * .16, .48, fz - .2, 0, Math.PI / 2); for (let i = 0; i < 3; i++) bx(P, .12, .08, .1, '#5d6b44', dx - .25 + i * .25, .52, fz - .2);
    P.win(box(.5, .2, .01), M4(x0 - cw * .3, 1.45, fz + .012)); bx(P, .55, .03, .03, '#3a3e42', x0 - cw * .3, 1.34, fz + .02); sideSign(P, x0 - cw * .3, .7, fz + .04, '#4a4e2e', 'ammo', 1.1);
    for (const x of [-.6, .2]) { cy(P, .14, .14, .2, '#9aa0a6', x0 + x, H + .34, oz - .1); cy(P, .18, .14, .06, '#6a7076', x0 + x, H + .47, oz - .1); }
    cy(P, .12, .14, 1.3, '#5f666e', x0 + cw / 2 - .3, H + .8, oz - .15); cy(P, .15, .15, .06, '#3a3e42', x0 + cw / 2 - .3, H + 1.45, oz - .15);
    const px = w * .36, pz = fz + .2; bx(P, .9, .1, .7, '#a87a4a', px, .05, pz); for (let i = 0; i < 4; i++) bx(P, .9, .02, .1, '#8a5f3a', px, .11, pz - .3 + i * .2);
    const ab = (x, y, z, r = 0) => { bx(P, .3, .16, .18, '#5d6b44', x, y + .08, z, r); bx(P, .32, .03, .2, '#4a5636', x, y + .17, z, r); bx(P, .12, .05, .005, '#e8c33a', x, y + .09, z + .092, r); };
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - r; i++) for (let j = 0; j < 2; j++) ab(px - .3 + i * .3 + r * .15, .12 + r * .19, pz - .12 + j * .26);
    const rx = -w * .43, rz = fz + .3; for (const k of [-1, 1]) bx(P, .05, .75, .05, '#6f4a2c', rx, .375, rz + k * .32); bx(P, .05, .05, .7, '#6f4a2c', rx, .72, rz); bx(P, .14, .05, .7, '#6f4a2c', rx + .04, .06, rz);
    for (let i = 0; i < 3; i++) { const z = rz - .2 + i * .2; bx(P, .04, .55, .04, '#2e3236', rx + .1, .45, z, 0, 0, -.18); bx(P, .06, .22, .05, '#6a4528', rx + .07, .12, z, 0, 0, -.18); }
    drumP(P, x0 + cw / 2 + .3, oz - .2, '#b2493f'); },
  track: (P, w, d) => {   // owner 19 Dec ("Don't do the track ... Maybe like a military type ... obstacle course"): a dirt course: a tyre run, a low crawl net, a plank wall with a climbing rope, a balance log, a rope swing frame, sandbags
    bx(P, w * .9, .02, d * .8, '#9a7a52', 0, .01, 0); const z = 0;
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) tyreP(P, -w * .4 + i * .26, .06, z + k * .25 + (i % 2) * .06);
    const cx = -w * .13; for (const [x, k] of [[cx - .4, -1], [cx - .4, 1], [cx + .4, -1], [cx + .4, 1]]) bx(P, .05, .35, .05, '#6f4a2c', x, .17, z + k * .35); for (let i = 0; i <= 6; i++) { bx(P, .8, .012, .012, '#4a5a3a', cx, .33, z - .35 + i * .7 / 6); } for (let i = 0; i <= 6; i++) bx(P, .012, .012, .7, '#4a5a3a', cx - .4 + i * .8 / 6, .33, z);
    const wx = w * .1; for (let i = 0; i < 6; i++) bx(P, .08, .16, .9, i % 2 ? '#8a6038' : '#9a6a3e', wx, .08 + i * .16, z); for (const k of [-1, 1]) { bx(P, .1, 1.1, .08, '#6a4528', wx, .55, z + k * .47); rodP(P, wx - .45, 0, z + k * .47, wx, .9, z + k * .47, .03, '#6a4528'); } cy(P, .018, .018, .9, '#c8b48a', wx + .07, .52, z, 0, 0, .05);
    const bxx = w * .27; rodP(P, bxx - .45, .35, z - .1, bxx + .45, .35, z - .1, .06, '#8a5a32'); for (const k of [-1, 1]) bx(P, .08, .32, .08, '#6a4528', bxx + k * .4, .16, z - .1);
    const fx = w * .41; for (const k of [-1, 1]) rodP(P, fx, 0, z + k * .4, fx, 1.6, z + k * .4, .04, '#6a4528'); bx(P, .08, .08, .88, '#6a4528', fx, 1.6, z); for (const k of [-.15, .15]) cy(P, .015, .015, 1.0, '#c8b48a', fx, 1.08, z + k);
    sandbags(P, -w * .1, -d * .38, 5, 0, 1); bx(P, .04, .9, .04, '#5a3b23', -w * .44, .45, -d * .35); bx(P, .45, .28, .02, '#4a5636', -w * .44 + .22, .76, -d * .35); bx(P, .24, .05, .01, '#e8c33a', -w * .44 + .22, .76, -d * .34); },
  pallet: (P, w, d) => {   // owner 19 Dec (pallets broken into planks: "Yes"): a stack of whole pallets, one on sawhorses being pried apart with a crowbar, a pile of loose planks, a nail bucket
    const pal = (x, y, z, r = 0) => { for (let i = 0; i < 5; i++) bx(P, .7, .025, .1, i % 2 ? '#b08a5a' : '#c09a66', x, y + .1, z - .26 + i * .13, r); for (const k of [-1, 0, 1]) bx(P, .7, .08, .07, '#9a7448', x, y + .05, z + k * .25, r); };
    for (let i = 0; i < 4; i++) pal(-.55, i * .12, -.5, (hash(i, 2) - .5) * .15);
    for (const k of [-1, 1]) { const x = .4 + k * .35, z = -.15; rodP(P, x - .1, 0, z - .18, x, .42, z - .05, .025, '#6a4528'); rodP(P, x + .1, 0, z - .18, x, .42, z - .05, .025, '#6a4528'); rodP(P, x - .1, 0, z + .08, x, .42, z - .05, .025, '#6a4528'); rodP(P, x + .1, 0, z + .08, x, .42, z - .05, .025, '#6a4528'); bx(P, .05, .05, .3, '#6a4528', x, .43, z - .05); }
    for (let i = 0; i < 3; i++) bx(P, .7, .025, .1, '#c09a66', .4, .58, -.3 + i * .13); for (const k of [-1, 0, 1]) bx(P, .08, .08, .7, '#9a7448', .4 + k * .3, .52, -.1); bx(P, .7, .025, .1, '#c09a66', .45, .62, .12, .15, 0, .35); rodP(P, .3, .62, .12, .05, .95, .2, .018, '#c83a32');
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) bx(P, .7, .025, .1, i % 2 ? '#b08a5a' : '#c9a470', -.2 + (hash(i, r) - .5) * .1, .02 + r * .03, .55 + i * .11 - r * .05, (hash(i, r + 4) - .5) * .4);
    cy(P, .09, .08, .16, '#5f666e', .85, .08, .55); for (let i = 0; i < 5; i++) cy(P, .005, .005, .08, '#9aa0a6', .82 + i * .015, .18, .55, 0, 0, (i - 2) * .2); },
  workshop: (P, w, d) => {   // owner 19 Dec ("doesn't have much characteristic ... hard to tell that it's a workshop"): a flat-roofed block workshop with its whole front open: a lathe, a drill press, a welding bench with gas bottles and a mask, an anvil, a pegboard of tools, a big gear sign
    const cw = w * .8, cd = d * .62, oz = -.2, H = 1.95, fz = oz + cd / 2; bx(P, cw + .1, .08, cd + .1, '#8a857a', 0, .04, oz);
    bx(P, cw, H, .12, '#9a948a', 0, H / 2 + .08, oz - cd / 2); for (const k of [-1, 1]) bx(P, .12, H, cd, '#9a948a', k * cw / 2, H / 2 + .08, oz); for (let r = 0; r < 6; r++) bx(P, cw + .01, .012, .13, '#857f74', 0, .3 + r * .25, oz - cd / 2);
    bx(P, cw + .2, .12, cd + .3, '#4d5f70', 0, H + .14, oz + .1); bx(P, cw + .2, .04, .04, '#e8c33a', 0, H + .08, fz + .25); for (const k of [-1, 1]) bx(P, .1, H, .1, '#5a6066', k * (cw / 2 + .05), H / 2 + .08, fz + .22);
    bx(P, cw * .8, .7, .03, '#c8b48a', 0, 1.05, oz - cd / 2 + .08); for (let i = 0; i < 14; i++) bx(P, .03, .18 + hash(i, 1) * .1, .02, ['#3a3e42', '#c83a32', '#3f6e8a', '#5a3b23'][i % 4], -cw * .36 + i * cw * .055, 1.05 + (i % 2) * .15, oz - cd / 2 + .1, 0, 0, (hash(i, 6) - .5) * .5);
    const lx = -cw * .3, lz = oz + .05; bx(P, 1.0, .08, .3, '#4a5a4a', lx, .7, lz); for (const k of [-1, 1]) bx(P, .12, .6, .25, '#3f4e40', lx + k * .42, .35, lz); bx(P, .24, .26, .26, '#4a5a4a', lx - .36, .88, lz); cy(P, .03, .03, .55, '#9aa0a6', lx, .85, lz, 0, 0, Math.PI / 2); bx(P, .15, .2, .2, '#4a5a4a', lx + .38, .86, lz);
    const dx = -cw * .02; cy(P, .05, .05, 1.2, '#4a5058', dx, .65, lz - .05); bx(P, .3, .05, .3, '#3a3e42', dx, .05, lz); bx(P, .2, .2, .35, '#c83a32', dx, 1.25, lz - .02); bx(P, .25, .03, .25, '#5a6066', dx, .65, lz + .08); cy(P, .012, .012, .25, '#9aa0a6', dx, 1.05, lz + .08);
    const wx = cw * .24; bx(P, .8, .06, .4, '#5a5f66', wx, .7, lz + .05); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(P, .05, .68, .05, '#3a3e42', wx + x * .36, .34, lz + .05 + z * .16); bx(P, .16, .2, .02, '#2a2a2a', wx + .2, .85, lz + .1, 0, -.6); P.win(box(.1, .05, .01), M4(wx + .2, .86, lz + .11, 0, -.6));
    for (const [x, c] of [[wx - .5, '#c83a32'], [wx - .32, '#3f7f4a']]) { cy(P, .08, .08, .9, c, x, .45, lz - .1); cy(P, .04, .05, .08, '#9aa0a6', x, .94, lz - .1); }
    const ax = cw * .42, az = fz + .45; cy(P, .1, .13, .4, '#6a4528', ax, .2, az); bx(P, .35, .12, .14, '#2e3236', ax, .46, az); P.put(new THREE.ConeGeometry(.07, .15, 8).rotateZ(Math.PI / 2), '#2e3236', M4(ax + .24, .46, az));
    { const gx = -cw / 2 - .07, gy = 1.15; cy(P, .26, .26, .05, '#e8c33a', gx, gy, oz + .1, 0, 0, Math.PI / 2); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; bx(P, .05, .1, .1, '#e8c33a', gx, gy + Math.sin(a) * .3, oz + .1 + Math.cos(a) * .3, 0, -a); } cy(P, .09, .09, .06, '#3a3e42', gx, gy, oz + .1, 0, 0, Math.PI / 2); } },
  scrapyard: (P, w, d) => {   // owner 19 Dec ("add something that shows ... it's disassembling the scrap. Maybe like a table ... stuff that they're disassembling"): junk piles, a teardown table with an engine block and a car door being stripped, tools, sorting bins for metal, wire and parts
    for (let i = 0; i < 14; i++) P.put(lump(.1 + hash(i, 2) * .12, i * 5, .35), ['#6a6f75', '#8a5a3a', '#5a5f66', '#9a6a4a', '#7a7f85'][i % 5], M4(-.55 + (hash(i, 3) - .5) * .7, .08 + hash(i, 4) * .15, -.5 + (hash(i, 5) - .5) * .5, i));
    tyreP(P, -.85, .1, -.05); tyreP(P, -.85, .27, -.05); bx(P, .5, .3, .04, '#4a6a82', -.3, .2, -.15, .5, .3, .2);
    const tx = .35, tz = -.15; bx(P, 1.0, .06, .55, '#5a5f66', tx, .65, tz); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(P, .05, .63, .05, '#3a3e42', tx + x * .45, .32, tz + z * .23);
    bx(P, .34, .22, .26, '#4a4e54', tx - .2, .79, tz); for (let i = 0; i < 4; i++) cy(P, .045, .045, .04, '#2e3236', tx - .32 + i * .08, .92, tz); bx(P, .4, .03, .3, '#7a3a2a', tx + .25, .7, tz + .02, .3); for (let i = 0; i < 6; i++) bx(P, .06, .03, .04, ['#9aa0a6', '#c8a23a', '#5a5f66'][i % 3], tx + .15 + (i % 3) * .08, .72, tz + .18 + Math.floor(i / 3) * .05, i); bx(P, .22, .03, .04, '#c83a32', tx + .4, .7, tz - .18, .8);
    for (const [i, c, x] of [[0, '#3f6e8a', -.25], [1, '#c8a23a', .1], [2, '#4f7a4a', .45]]) { bx(P, .3, .25, .25, c, x, .125, .55); for (let j = 0; j < 3; j++) P.put(lump(.05, j + i * 3, .3), ['#9aa0a6', '#c8732a', '#5a5f66'][i], M4(x + (j - 1) * .07, .27, .55)); bx(P, .12, .06, .01, '#e8e2d4', x, .15, .68); } },
  armory: (P, w, d) => {   // owner 19 Dec ("show more guns or weapons ... take out the walls"): an olive shipping container with its doors swung open on a rack of rifles, an open-sided weapon rack under a canvas, crates of ammo, a mannequin in a helmet and vest, sandbags
    const cx = -w * .18, cz = -.25, L = 2.2, D = 1.0, H = 1.6;   /* survivor scale: a container is about 1.5 people tall */ bx(P, L, H, D, '#5d6b44', cx, H / 2, cz); for (let i = 0; i < 22; i++) bx(P, .03, H - .04, .01, '#4f5c3a', cx - L / 2 + .05 + i * (L - .1) / 21, H / 2, cz + D / 2 + .005); for (const k of [-1, 1]) bx(P, .06, H, D, '#4f5c3a', cx + k * L / 2, H / 2, cz); bx(P, .5, .12, .01, '#e8e2d4', cx - .5, .85, cz + D / 2 + .01);
    bx(P, .02, H - .05, D * .95, '#2e3236', cx + L / 2 + .02, H / 2, cz); for (const k of [-1, 1]) bx(P, .04, H - .05, D / 2, '#5d6b44', cx + L / 2 + .3, H / 2, cz + k * (D / 2 + .22), k * -1.1);
    for (let i = 0; i < 5; i++) { const z = cz - .35 + i * .17; bx(P, .03, .6, .04, '#2e3236', cx + L / 2 - .08, .55, z, 0, 0, .1); bx(P, .05, .2, .05, '#6a4528', cx + L / 2 - .07, .2, z, 0, 0, .1); }
    const rx = w * .22, rz = -.1; for (const k of [-1, 1]) for (const j of [-1, 1]) bx(P, .06, 1.8, .06, '#6a4528', rx + k * .7, .9, rz + j * .35); bx(P, 1.5, .03, .85, '#7a7a52', rx, 1.8, rz); bx(P, 1.4, .06, .06, '#6a4528', rx, .7, rz - .2);
    for (let i = 0; i < 6; i++) { const x = rx - .55 + i * .22; bx(P, .04, .7, .04, i % 3 === 2 ? '#3a3e42' : '#2e3236', x, .38, rz - .15, 0, -.25); bx(P, .07, .22, .05, '#6a4528', x, .12, rz - .07, 0, -.25); if (i % 2) bx(P, .03, .12, .06, '#2a2a2a', x, .55, rz - .2, 0, -.25); }
    for (const [x, z, h] of [[rx - .3, .55, 0], [rx, .6, 0], [rx - .15, .58, .17]]) { bx(P, .3, .16, .18, '#5d6b44', x, h + .08, z); bx(P, .1, .05, .005, '#e8c33a', x, h + .09, z + .092); }
    const mx = w * .44, mz = .45; cy(P, .02, .02, .7, '#3a3e42', mx, .35, mz); bx(P, .26, .34, .16, '#4a5636', mx, .82, mz); P.put(new THREE.SphereGeometry(.1, 10, 8), '#d8c8a8', M4(mx, 1.08, mz)); P.put(new THREE.SphereGeometry(.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#4a5636', M4(mx, 1.1, mz)); bx(P, .3, .03, .3, '#3a3e42', mx, .02, mz);
    sandbags(P, cx, .55, 4, 0, 1); },
  barracks: (P, w, d) => {   // owner 19 Dec ("do something to add more characteristic"): a corrugated Quonset hut with its end open on bunk beds and lockers, a flagpole, a sandbag wall, a parade ground with a training dummy and a rifle stand
    const L = w * .62, R = 1.2, hx = -w * .12, hz = -d * .2;   /* survivor scale: a hut you stand up in */ bx(P, L + .2, .06, 2 * R + .2, '#8a857a', hx, .03, hz);
    P.put(new THREE.CylinderGeometry(R, R, L, 24, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 1.05, 1), '#7d8a6a', M4(hx, .06, hz)); for (let i = 0; i <= 10; i++) P.put(new THREE.TorusGeometry(R + .01, .015, 4, 24, Math.PI).scale(1, 1.05, 1).rotateY(Math.PI / 2), '#6a7558', M4(hx - L / 2 + i * L / 10, .06, hz));
    { const x = hx - L / 2; P.put(new THREE.CircleGeometry(R, 24, 0, Math.PI).scale(1, 1.05, 1).rotateY(-Math.PI / 2), '#6a7558', M4(x, .06, hz)); bx(P, .04, .9, .45, '#4a5040', x - .02, .5, hz); P.win(box(.02, .16, .3), M4(x - .03, .7, hz - .5)); }
    { const x = hx + L / 2; P.put(new THREE.RingGeometry(R * .72, R, 24, 1, 0, Math.PI).scale(1, 1.05, 1).rotateY(Math.PI / 2), '#6a7558', M4(x, .06, hz)); bx(P, .05, .05, R * 1.5, '#5a6048', x, .06 + R * .72 * 1.05, hz);
      for (const k of [-1, 1]) { const z = hz + k * .4; for (const y of [.25, .62]) { bx(P, .9, .05, .32, '#5a5f66', x - .55, y, z); bx(P, .85, .06, .28, '#5d6b44', x - .55, y + .05, z); bx(P, .14, .05, .2, '#e8e2d4', x - .2, y + .1, z); } for (const j of [-1, 1]) bx(P, .03, .75, .03, '#3a3e42', x - .55 + j * .44, .4, z + .15); } }
    for (let i = 0; i < 3; i++) bx(P, .22, .8, .2, '#5a6066', hx - L / 2 + .4 + i * .23, .46, hz - R + .2);
    const fx = w * .34, fz = -d * .32; cy(P, .03, .04, 3.0, '#c8ccd0', fx, 1.5, fz); bx(P, .6, .38, .02, '#3f6e8a', fx + .31, 2.75, fz); bx(P, .2, .14, .025, '#c83a32', fx + .17, 2.85, fz); P.put(new THREE.SphereGeometry(.05, 8, 6), '#d8b04a', M4(fx, 3.02, fz)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; P.put(lump(.07, i, .3), '#e8e2d4', M4(fx + Math.cos(a) * .2, .05, fz + Math.sin(a) * .2)); }
    const px = w * .2, pz = d * .25; bx(P, w * .5, .02, d * .35, '#b5a47a', px, .01, pz); cy(P, .05, .05, 1.0, '#6a4528', px - .3, .5, pz); cy(P, .15, .13, .6, '#c8b48a', px - .3, .95, pz); P.put(new THREE.SphereGeometry(.12, 10, 8), '#c8b48a', M4(px - .3, 1.38, pz)); bx(P, .5, .06, .06, '#6a4528', px - .3, 1.05, pz);
    for (let i = 0; i < 3; i++) { bx(P, .04, .62, .04, '#2e3236', px + .4 + i * .1, .31, pz + .1, 0, 0, (i - 1) * .2); } cy(P, .1, .1, .03, '#5a5f66', px + .5, .02, pz + .1);
    sandbags(P, -w * .25, d * .42, 7, 0, 2); },
  bench: (P, w, d) => BUILD2.bench(xformP(P, 0, 0, 0, .66), w, d),   // owner 19 Dec ("It looks huge ... compared to everything else"; "Just take out the cover"): the carpenter's bench at the survivors' size, no cover
  ammobench: (P, w, d) => {   // owner 19 Dec ("it just looks huge", "maybe add some ammo box. next to it. Or like gun rack"): the reloading bench at the survivors' size, ammo boxes and a rifle rack
    BUILD2.ammobench(xformP(P, -.15, -.2, 0, .66), w, d);
    const ab = (x, y, z, r = 0) => { bx(P, .3, .16, .18, '#5d6b44', x, y + .08, z, r); bx(P, .32, .03, .2, '#4a5636', x, y + .17, z, r); bx(P, .12, .05, .005, '#e8c33a', x, y + .09, z + .092, r); };
    ab(.55, 0, .45); ab(.9, 0, .5, .1); ab(.7, .18, .47, -.05); ab(.35, 0, .72, .3);
    const rx = -.85, rz = .35; for (const k of [-1, 1]) bx(P, .05, .75, .05, '#6f4a2c', rx, .375, rz + k * .32); bx(P, .05, .05, .7, '#6f4a2c', rx, .72, rz); bx(P, .14, .05, .7, '#6f4a2c', rx + .04, .06, rz);
    for (let i = 0; i < 3; i++) { const z = rz - .2 + i * .2; bx(P, .04, .55, .04, '#2e3236', rx + .1, .45, z, 0, 0, -.18); bx(P, .06, .22, .05, '#6a4528', rx + .07, .12, z, 0, 0, -.18); } },
  pump: (P, w, d) => {   // owner 19 Dec ("We need a well ... use the well size that we got from the level before ... add the pump to it next next to it"): the Stone Well at full size, the pump set beside it
    BUILD4.well(xformP(P, -.5, -.35), w, d); BUILD4.pumpSet(xformP(P, .62, .2, Math.PI / 2, .78), w, d); rodP(P, -.02, .2, -.35, .62 + .2 * .78, .2, -.35, .05, '#8f9aa6'); },
  pumpSet: (P, w, d) => {   // owner 19 Dec ("base mounted ... end suction pump", "make it look like a VFD"): motor, coupling guard and volute on a steel base on a concrete pad; suction and discharge pipes with valves; a VFD cabinet
    bx(P, 1.8, .12, 1.3, '#9a958a', 0, .06, .05); bx(P, 1.2, .06, .4, '#3a3e42', .05, .15, .2);
    cy(P, .2, .2, .55, '#3f6e9a', .4, .4, .2, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) cy(P, .215, .215, .02, '#355d84', .2 + i * .1, .4, .2, 0, 0, Math.PI / 2); cy(P, .19, .17, .12, '#2e4f70', .72, .4, .2, 0, 0, Math.PI / 2); bx(P, .14, .08, .14, '#355d84', .4, .64, .2); for (const k of [-1, 1]) bx(P, .4, .08, .06, '#2e4f70', .4, .21, .2 + k * .14);
    bx(P, .22, .2, .2, '#e08a2a', .02, .4, .2); cy(P, .06, .06, .1, '#5f666e', -.12, .4, .2, 0, 0, Math.PI / 2);
    cy(P, .27, .27, .18, '#3f6e9a', -.3, .4, .2, 0, 0, Math.PI / 2); cy(P, .1, .1, .24, '#2e4f70', -.3, .4, .2, 0, 0, Math.PI / 2); bx(P, .2, .14, .2, '#3f6e9a', -.3, .2, .2);
    cy(P, .08, .08, .55, '#8f9aa6', -.65, .4, .2, 0, 0, Math.PI / 2); cy(P, .11, .11, .04, '#5f666e', -.42, .4, .2, 0, 0, Math.PI / 2); cy(P, .08, .08, .35, '#8f9aa6', -.92, .25, .2); cy(P, .11, .11, .04, '#5f666e', -.92, .1, .2);
    cy(P, .065, .065, .5, '#8f9aa6', -.3, .9, .2); cy(P, .1, .1, .04, '#5f666e', -.3, .7, .2); cy(P, .09, .09, .14, '#c83a32', -.3, .95, .2); cy(P, .11, .11, .02, '#c83a32', -.3, 1.08, .2); rodP(P, -.3, 1.15, .2, -.3, 1.15, .7, .065, '#8f9aa6'); cy(P, .065, .065, 1.15, '#8f9aa6', -.3, .58, .7); cy(P, .06, .06, .02, '#e8e2d4', -.22, .85, .2, 0, 0, Math.PI / 2);
    bx(P, .5, .85, .28, '#9aa0a6', .45, .55, -.45); bx(P, .52, .04, .3, '#6a7076', .45, .99, -.45); bx(P, .22, .12, .01, '#1e2a22', .45, .78, -.305); P.win(box(.18, .08, .01), M4(.45, .78, -.3)); for (let i = 0; i < 6; i++) bx(P, .05, .04, .012, i === 0 ? '#3aa84a' : i === 1 ? '#c83a32' : '#3a3e42', .34 + (i % 3) * .11, .62 - Math.floor(i / 3) * .07, -.303); bx(P, .14, .03, .012, '#e8c33a', .45, .42, -.303);
    rodP(P, .45, .14, -.31, .45, .14, .02, .025, '#3a3e42'); rodP(P, .45, .14, .02, .4, .5, .14, .025, '#3a3e42'); },
  greenhouse: (P, w, d) => { const k = +(PICK.get('gh') || 1); BUILD4['greenhouse' + (k >= 0 && k <= 3 ? k : 1)](P, w, d); },   /* owner 19 Dec ("all white ... semi-transparent ... round top"): styles to pick from (?gh=1..3); picked 1 ("use one for greenhouse") */
  greenhouse1: (P, w, d) => ghHoop(P, w, d, { R: 1.05, sy: 1.45 }),   // survivor scale: 1.5 tall at the ridge   // a round-top hoop house of white film, wooden ends with a door
  greenhouse2: (P, w, d) => ghHoop(P, w, d, { R: 1.05, sy: 1.6, roll: 1, peak: 1 }),   // a taller, peaked hoop house with the sides rolled up
  greenhouse3: (P, w, d) => {   // a glass house: white frames, clear glass on a low wall, a ridge vent
    const W2 = w * .82, D2 = d * .66, H = .95, R = .5; bx(P, W2 + .12, .1, D2 + .12, '#8a847a', 0, .05, 0); for (const s of [-1, 1]) bx(P, W2, .3, .08, '#d8d4c8', 0, .25, s * D2 / 2); for (const s of [-1, 1]) bx(P, .08, .3, D2, '#d8d4c8', s * W2 / 2, .25, 0);
    const n = 8; for (let i = 0; i <= n; i++) { const x = -W2 / 2 + i * W2 / n; for (const s of [-1, 1]) bx(P, .035, H - .4, .035, '#ffffff', x, .4 + (H - .4) / 2, s * D2 / 2); rodP(P, x, H, -D2 / 2, x, H + R, 0, .018, '#ffffff'); rodP(P, x, H, D2 / 2, x, H + R, 0, .018, '#ffffff'); }
    for (const s of [-1, 1]) bx(P, W2, .035, .035, '#ffffff', 0, H, s * D2 / 2); bx(P, W2, .04, .04, '#ffffff', 0, H + R, 0);
    for (const s of [-1, 1]) { P.glass(box(W2, H - .4, .01), M4(0, .4 + (H - .4) / 2, s * D2 / 2)); const L = Math.hypot(D2 / 2, R), a = Math.atan2(R, D2 / 2); P.glass(box(W2, .01, L), M4(0, H + R / 2, s * D2 / 4, 0, s * a)); P.glass(box(.01, H - .4, D2), M4(s * W2 / 2, .4 + (H - .4) / 2, 0)); { const tg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, H, -D2 / 2), new THREE.Vector3(0, H + R, 0), new THREE.Vector3(0, H, D2 / 2)]); tg.computeVertexNormals(); P.glass(tg, M4(s * W2 / 2, 0, 0)); } }
    bx(P, .4, .7, .03, '#ffffff', W2 / 2 + .02, .45, .1); ghRows(P, W2 - .3, D2 - .2); },
  greenhouse0: (P, w, d) => {   // a glass house: a brick knee wall, white frames, glass panes with roof vents propped open, plant tables inside, pots and a watering can by the door
    const W2 = w * .86, D2 = d * .72, H = 1.0, R = .55; bx(P, W2 + .1, .1, D2 + .1, '#8a847a', 0, .05, 0);
    for (const s of [-1, 1]) bx(P, W2, .35, .1, '#a8604a', 0, .27, s * D2 / 2); bx(P, .1, .35, D2, '#a8604a', -W2 / 2, .27, 0);
    const n = 8; for (let i = 0; i <= n; i++) { const x = -W2 / 2 + i * W2 / n; for (const s of [-1, 1]) bx(P, .04, H, .04, '#efebe2', x, .45 + H / 2 - .2, s * D2 / 2); rodP(P, x, H + .25, -D2 / 2, x, H + .25 + R, 0, .02, '#efebe2'); rodP(P, x, H + .25, D2 / 2, x, H + .25 + R, 0, .02, '#efebe2'); }
    for (const s of [-1, 1]) { bx(P, W2, .04, .04, '#efebe2', 0, H + .25, s * D2 / 2); bx(P, W2, .03, .02, '#efebe2', 0, .8, s * D2 / 2); }
    for (let i = 0; i < n; i++) { const x = -W2 / 2 + (i + .5) * W2 / n; bx(P, W2 / n - .05, H - .45, .015, '#bfe0d4', x, .73, -D2 / 2); if (i % 3 !== 1) bx(P, W2 / n - .05, H - .45, .015, '#bfe0d4', x, .73, D2 / 2);
      const L = Math.hypot(D2 / 2, R), a = Math.atan2(R, D2 / 2); bx(P, W2 / n - .05, .015, L, '#cfe8dc', x, H + .25 + R / 2, -D2 / 4, 0, -a); bx(P, W2 / n - .05, .015, L, '#cfe8dc', x, H + .25 + R / 2 + (i % 3 === 0 ? .08 : 0), D2 / 4, 0, a + (i % 3 === 0 ? .25 : 0)); }
    bx(P, .015, H, D2, '#bfe0d4', W2 / 2, .45 + H / 2 - .2, 0); bx(P, .4, H - .05, .02, '#efebe2', W2 / 2 + .01, .5, .2);
    for (const s of [-1, 1]) { bx(P, W2 - .4, .05, .35, '#8a6038', -.1, .55, s * .4); for (let i = 0; i < 9; i++) { cy(P, .06, .05, .1, '#b2593a', -W2 / 2 + .35 + i * (W2 - .7) / 8, .63, s * .4); P.put(lump(.08, i, .3), i % 3 ? '#5f9a3a' : '#7fae4a', M4(-W2 / 2 + .35 + i * (W2 - .7) / 8, .76, s * .4)); } }
    for (let i = 0; i < 4; i++) { cy(P, .08, .06, .14, '#b2593a', W2 / 2 + .3, .07, -.6 + i * .22); P.put(lump(.08, i + 9, .3), '#e8a8c0', M4(W2 / 2 + .3, .2, -.6 + i * .22)); } cy(P, .08, .1, .18, '#5d8a6a', W2 / 2 + .35, .09, .55); },
  fuelstill: (P, w, d) => { const k = +(PICK.get('fs') || 3); BUILD4['fuelstill' + (k >= 1 && k <= 3 ? k : 3)](P, w, d); },   /* owner 19 Dec: styles to pick from (?fs=1..3); picked 3 ("three for the fuel still") */
  fuelburn: (P, w, d) => { BUILD4.fuelstill3(xformP(P, -1.27, 0), w, d); const Q = xformP(P, 1.2, 0), BR = '#a8604a', BD = '#8c4c3a', IR = '#2e3236';   // owner, 23 Dec ("add a burning station for the fuel still ... 2x1"; picked "1 Brick furnace"): the tanks he picked on the left tile; on the right a brick furnace, its iron door open, a chimney, a loading tray on rails, a pipe for the fat. The fire, the smoke and the body on the tray: ovenLit
    bx(Q, 2.1, .06, 2.2, '#8a857a', 0, .03, 0); bx(Q, 1.4, 1.0, 1.15, BR, 0, .56, -.5); for (let r = 0; r < 5; r++) bx(Q, 1.415, .018, 1.165, BD, 0, .2 + r * .19, -.5);
    Q.put(new THREE.CylinderGeometry(.7, .7, 1.15, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, .55, 1), '#b86c54', M4(0, 1.06, -.5)); for (const z of [-.95, -.1]) Q.put(new THREE.CylinderGeometry(.715, .715, .07, 24, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).scale(1, .555, 1), IR, M4(0, 1.06, z));
    bx(Q, .8, .72, .05, IR, 0, .62, .09); bx(Q, .66, .58, .05, '#1a120c', 0, .62, .1); bx(Q, .05, .66, .62, IR, .43, .62, .42, .35); for (const y of [.42, .82]) bx(Q, .07, .05, .64, '#5a6066', .43, y, .42, .35);
    bx(Q, .42, 2.5, .42, BR, .3, 1.25, -.9); for (let r = 0; r < 9; r++) bx(Q, .43, .018, .43, BD, .3, .4 + r * .24, -.9); bx(Q, .54, .1, .54, '#8a857a', .3, 2.52, -.9); cy(Q, .13, .13, .16, IR, .3, 2.63, -.9);
    for (const k of [-1, 1]) { rodP(Q, k * .24, .36, .12, k * .24, .36, 1.08, .025, '#8f9aa6'); bx(Q, .05, .34, .05, '#5a6066', k * .24, .18, 1.02); bx(Q, .05, .34, .05, '#5a6066', k * .24, .18, .5); } bx(Q, .58, .04, .8, '#6a7076', 0, .4, .66);
    for (let i = 0; i < 6; i++) cy(Q, .06, .06, .5, i % 2 ? '#7a5232' : '#8a6038', .86, .1 + Math.floor(i / 3) * .11, -.4 + (i % 3) * .13 + Math.floor(i / 3) * .05, 0, 0, Math.PI / 2);
    rodP(P, .5, .2, -.1, -1.25, .2, -.1, .05, '#c8732a'); cy(P, .09, .09, .05, '#5f666e', .46, .2, -.1, 0, 0, Math.PI / 2); cy(P, .07, .07, .12, '#c83a32', -.1, .3, -.1); },
  fuelstill2: (P, w, d) => {   // a reflux column still: a steel drum boiler on a brick firebox, a tall copper column with bands, a condenser to a jug
    bx(P, .9, .35, .6, '#a8604a', -.2, .175, -.2); P.win(box(.3, .12, .01), M4(-.2, .14, .105)); cy(P, .28, .28, .75, '#6a7076', -.2, .55, -.2, 0, 0, Math.PI / 2); for (const x of [-.48, .08]) cy(P, .3, .3, .04, '#4e555c', x, .55, -.2, 0, 0, Math.PI / 2);
    cy(P, .09, .09, 1.6, '#c4884a', -.2, 1.6, -.2); for (let i = 0; i < 6; i++) cy(P, .11, .11, .04, '#a8703a', -.2, .95 + i * .26, -.2); cy(P, .13, .1, .12, '#c4884a', -.2, 2.45, -.2); cy(P, .03, .03, .14, '#e8e2d4', -.1, 2.3, -.1, 0, Math.PI / 2);
    rodP(P, -.2, 2.35, -.2, .35, 2.1, -.2, .03, '#c4884a'); cy(P, .07, .07, .9, '#d49a5a', .55, 1.7, -.2, 0, 0, .45); rodP(P, .72, 1.3, -.2, .72, .3, -.2, .02, '#c4884a'); for (const y of [1.1, 2.2]) { rodP(P, .3, y - .1, -.32, .62, y - .25, -.32, .015, '#3a6a8a'); }
    cy(P, .08, .06, .2, '#e8e2d4', .72, .1, -.2); for (const [x, z] of [[-.75, .5], [-.4, .62]]) drumP(P, x, z, '#b2493f'); drumP(P, .55, .55, '#3f6e9a', 1); },
  fuelstill3: (P, w, d) => {   // a biodiesel rig: two white cone-bottom tanks on a steel frame, pipes, a pump, a white tote in a cage, drums
    for (const x of [-.45, .25]) { for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bx(P, .04, .75, .04, '#5f666e', x + a * .22, .375, -.25 + c * .22); cy(P, .3, .3, .7, '#f0eee6', x, 1.1, -.25); cy(P, .3, .05, .3, '#e4e0d4', x, .6, -.25); cy(P, .1, .1, .06, '#3a3e42', x, 1.48, -.25); rodP(P, x, .45, -.25, x, .3, -.25, .03, '#3a3e42'); bx(P, .03, .5, .02, '#9a958a', x + .3, 1.1, -.25); }
    rodP(P, -.45, .3, -.25, .25, .3, -.25, .03, '#3a3e42'); bx(P, .25, .18, .18, '#3f6e9a', -.1, .2, .05); rodP(P, -.1, .3, .05, -.1, 1.6, -.25, .025, '#3a3e42'); rodP(P, -.1, 1.6, -.25, .25, 1.5, -.25, .025, '#3a3e42');
    bx(P, .6, .6, .55, '#f4f2ea', .75, .32, .45); for (let i = 0; i < 4; i++) { bx(P, .62, .02, .02, '#8f9aa6', .75, .08 + i * .18, .73); bx(P, .02, .6, .02, '#8f9aa6', .45 + i * .2, .32, .73); } bx(P, .62, .05, .57, '#5f666e', .75, .02, .45);
    drumP(P, -.7, .5, '#c8a23a'); drumP(P, -.3, .62, '#c8a23a', 1); },
  fuelstill1: (P, w, d) => {   // fuel still: a copper pot on a brick firebox, a swan neck to a coil in a water barrel, a jug at the spout, drums and firewood
    bx(P, .6, .4, .6, '#a8604a', -.4, .2, -.2); bx(P, .25, .2, .02, '#2a1e14', -.4, .15, .105); P.win(box(.18, .1, .01), M4(-.4, .12, .11));
    P.put(cyl(.27, .3, .45, 20), '#c4884a', M4(-.4, .62, -.2)); P.put(new THREE.SphereGeometry(.27, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#b0773e', M4(-.4, .84, -.2)); cy(P, .06, .09, .2, '#c4884a', -.4, 1.15, -.2);
    rodP(P, -.4, 1.24, -.2, .0, 1.3, -.2, .03, '#c4884a'); rodP(P, .0, 1.3, -.2, .4, .85, -.2, .03, '#c4884a');
    P.put(cyl(.25, .23, .7, 18), '#7a5232', M4(.45, .35, -.2)); for (const y of [.12, .58]) P.put(cyl(.26, .26, .04, 18), '#4e555c', M4(.45, y, -.2)); cy(P, .24, .24, .02, '#3f5a6a', .45, .69, -.2);
    for (let i = 0; i < 3; i++) P.put(new THREE.TorusGeometry(.16, .02, 6, 20), '#c4884a', M4(.45, .75 + i * .05, -.2, 0, Math.PI / 2));
    rodP(P, .7, .25, -.2, .85, .2, -.2, .015, '#c4884a'); cy(P, .08, .06, .2, '#e8e2d4', .9, .1, -.2); cy(P, .02, .02, .06, '#e8e2d4', .9, .23, -.2);
    drumP(P, .3, .65, '#b2493f'); drumP(P, .78, .55, '#b2493f', 1); for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++) cy(P, .06, .06, .5, i % 2 ? '#8a5a32' : '#7a4f2c', -.75 + i * .13 + r * .06, .06 + r * .11, .6, .2, Math.PI / 2); },
  tradepost: (P, w, d) => {   // trading post: a timber stall with a striped awning, a hanging sign, shelves of jars, a counter with scales, sacks, barrels and a cart
    bx(P, w * .84, .1, d * .7, '#7a5232', 0, .05, -.1); for (let i = 0; i < 12; i++) bx(P, .015, .105, d * .7, '#5a3b23', -w * .42 + i * w * .84 / 11, .055, -.1);
    bx(P, w * .8, 1.1, .08, '#8a6038', 0, .6, -.8); for (let r = 0; r < 3; r++) { bx(P, w * .7, .04, .22, '#6a4528', 0, .45 + r * .3, -.68); for (let i = 0; i < 12; i++) cy(P, .05, .05, .12 + hash(i, r) * .06, ['#c8a23a', '#8a3a2e', '#5d8a6a', '#e8e2d4'][(i + r) % 4], -w * .32 + i * w * .64 / 11, .53 + r * .3, -.66); }
    for (const [x, z, h] of [[-1, -.85, 1.8], [1, -.85, 1.8], [-1, .55, 1.5], [1, .55, 1.5]]) cy(P, .06, .07, h, '#5e3e24', x * w * .4, h / 2, z);
    awningP(P, -w * .43, w * .43, -.85, .62, 1.8, 1.5, ['#c8603a', '#efe6d0']);
    bx(P, w * .6, .55, .3, '#8a6038', 0, .38, .25); bx(P, w * .64, .05, .36, '#c8a46a', 0, .68, .25); cy(P, .02, .02, .3, '#c8a23a', .4, .85, .25); bx(P, .3, .02, .02, '#c8a23a', .4, 1.0, .25); for (const k of [-1, 1]) cy(P, .07, .06, .02, '#c8a23a', .4 + k * .14, .86, .25);
    for (let i = 0; i < 5; i++) P.put(lump(.06, i, .2), ['#d8352c', '#e8c83a', '#7aa84f'][i % 3], M4(-.5 + i * .1, .74, .25));
    rodP(P, -w * .4, 1.45, .62, -w * .4 - .4, 1.45, .62, .02, '#5a3b23'); bx(P, .4, .3, .03, '#e8c36a', -w * .4 - .25, 1.22, .62); icon(P, 'crate', M4(-w * .4 - .25, 1.22, .64).multiply(new THREE.Matrix4().makeScale(.7, .7, .7)));
    sackP(P, 1.5, .85, .2); sackP(P, 1.7, .9, -.3, '#b8a47a'); drumP(P, -1.6, .9, '#7a5232');
    bx(P, .7, .2, .45, '#8a6038', 1.8, .4, -.2, .3); for (const k of [-1, 1]) cy(P, .2, .2, .05, '#5a3b23', 1.8 + k * .05, .2, -.2 + k * .25, .3, Math.PI / 2); rodP(P, 1.5, .4, .0, 1.2, .1, .2, .02, '#6a4528'); },
  townhall: (P, w, d) => {   // town hall: the stone hall with columns and clock tower, plus flower beds, lamp posts, a notice board and benches
    B0.townhall(P, w, d);
    for (const k of [-1, 1]) { bx(P, .9, .14, .35, '#6a4528', k * 1.35, .07, 1.7); for (let i = 0; i < 6; i++) P.put(lump(.07, i + k * 9, .25), ['#c8352c', '#e8c83a', '#e8a8c0', '#5f8a4a'][i % 4], M4(k * 1.35 - .35 + i * .14, .18, 1.7)); lampPost(P, k * .85, 1.95, 1.5); }
    for (const k of [-1, 1]) cy(P, .04, .04, 1.0, '#6a4528', -2.0, .5, 1.0 + k * .3); bx(P, .06, .6, .8, '#8a6038', -2.0, .9, 1.0); for (let i = 0; i < 4; i++) bx(P, .065, .16, .16, ['#e8e2d4', '#e8dcb8', '#f2ecd8', '#e8e2d4'][i], -2.0, .8 + (i % 2) * .22, .75 + i * .14, 0, (hash(i, 1) - .5) * .3);
    benchP(P, 1.95, 1.0, .7, -Math.PI / 2); },
  market: (P, w, d) => {   // market square: four stalls with striped awnings and piles of goods, a fountain in the middle, a string of lanterns, crates and a cart
    bx(P, w * .92, .05, d * .92, '#b8a68a', 0, .025, 0); const cols = [['#c8603a', '#efe6d0'], ['#3f7a9c', '#efe6d0'], ['#d8b04a', '#8a3a2e'], ['#5f8a4a', '#efe6d0']];
    for (let i = 0; i < 4; i++) { const x = (i % 2 ? .25 : -.25) * w, z = (i < 2 ? -.25 : .25) * d; bx(P, 1.2, .5, .45, '#8a6038', x, .25, z); bx(P, 1.26, .04, .5, '#c8a46a', x, .52, z);
      for (const k of [-1, 1]) { cy(P, .03, .03, 1.4, '#5e3e24', x + k * .6, .7, z - .25); cy(P, .03, .03, 1.15, '#5e3e24', x + k * .6, .57, z + .3); } awningP(P, x - .65, x + .65, z - .28, z + .45, 1.4, 1.15, cols[i]);
      for (let j = 0; j < 10; j++) P.put(lump(.06, j + i * 10, .2), [['#d8352c', '#e8c83a', '#7aa84f'], ['#e8e2d4', '#c8a23a'], ['#7a4a3a', '#5f8a4a'], ['#e07a2a', '#8a3a6a']][i][j % (i === 0 ? 3 : 2)], M4(x - .45 + (j % 5) * .22, .6 + (j > 4 ? .08 : 0), z - .05 + (j > 4 ? .1 : 0))); crates(P, x + .3, z - .55, 2); }
    P.put(cyl(.5, .55, .3, 20), '#9a948a', M4(0, .15, 0)); P.put(cyl(.44, .44, .02, 20), '#5d8aa8', M4(0, .28, 0)); cy(P, .08, .1, .6, '#9a948a', 0, .5, 0); P.put(cyl(.2, .08, .1, 14), '#9a948a', M4(0, .82, 0)); P.put(cyl(.17, .17, .01, 14), '#5d8aa8', M4(0, .87, 0));
    for (const k of [-1, 1]) { cy(P, .03, .03, 1.9, '#5a3b23', k * 2.1, .95, 0); rodP(P, k * 2.1, 1.85, 0, 0, 1.6, k * .02, .006, '#2e2a26'); for (let i = 1; i < 5; i++) { const t = i / 5; P.win(box(.06, .08, .06), M4(k * 2.1 * (1 - t), 1.85 - .25 * t - .05, 0)); } }
    bx(P, .6, .2, .4, '#8a6038', 1.9, .4, 1.9, .5); for (const k of [-1, 1]) cy(P, .2, .2, .05, '#5a3b23', 1.9 + k * .1, .2, 1.9 + k * .17, .5, Math.PI / 2); },
  watertower: (P, w, d) => {   /* owner 19 Dec ("show the pump and the well underneath it ... Because it's storing the water"): the tower stands back, the well and pump in front feed it */
    BUILD4.towerBody(xformP(P, -.32, -.32, 0, .82), w, d); BUILD4.well(xformP(P, .62, .42, 0, .6), w, d); BUILD4.pumpSet(xformP(P, -.45, .78, 0, .5), w, d);
    rodP(P, .3, .12, .5, -.05, .12, .78, .035, '#8f9aa6'); rodP(P, -.84, .12, .78, -.84, .12, -.2, .035, '#8f9aa6'); },
  towerBody: (P, w, d) => {   // water tower: braced steel legs, a ladder, a catwalk with railing round a banded tank, a pointed roof and a pipe down to a valve
    const L = w * .28, H = 2.4; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rodP(P, x * L * 1.1, 0, z * L * 1.1, x * L * .8, H, z * L * .8, .05, '#5f666e');
    for (const y of [.8, 1.6]) for (const [a, b, c, e] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const k = L * (1.1 - .3 * y / H); rodP(P, a * k, y, b * k, c * k, y, e * k, .02, '#5f666e'); }
    for (const [a, b, c, e] of [[-1, 1, 1, 1], [1, 1, -1, 1]]) rodP(P, a * L * 1.1, 0, b * L * 1.1, c * L * .85, 1.6, e * L * .85, .015, '#5f666e');
    P.put(cyl(w * .42, w * .42, .05, 24), '#5f666e', M4(0, H, 0)); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cy(P, .012, .012, .3, '#5f666e', Math.cos(a) * w * .41, H + .15, Math.sin(a) * w * .41); }
    P.put(new THREE.TorusGeometry(w * .41, .012, 4, 32), '#5f666e', M4(0, H + .3, 0, 0, Math.PI / 2));
    P.put(cyl(w * .34, w * .34, 1.0, 24), '#8fa6b2', M4(0, H + .55, 0)); for (let i = 0; i < 4; i++) P.put(cyl(w * .345, w * .345, .04, 24), '#5f7682', M4(0, H + .1 + i * .3, 0));
    P.put(new THREE.ConeGeometry(w * .37, .45, 24), '#5f7682', M4(0, H + 1.27, 0)); cy(P, .05, .05, .1, '#4a5560', 0, H + 1.53, 0);
    for (const k of [-1, 1]) rodP(P, k * .12, 0, L * 1.2, k * .12, H, w * .41, .015, '#3a3e42'); for (let i = 1; i < 12; i++) { const t = i / 12; bx(P, .24, .015, .015, '#3a3e42', 0, t * H, L * 1.2 + (w * .41 - L * 1.2) * t); }
    cy(P, .06, .06, H, '#4a5560', -L * .3, H / 2, -L * .3); },
  kennel: (P, w, d) => {   // kennel: a dog house with a pitched roof and a name board, a fenced run, two dogs, bowls, a bone and a straw bale
    bx(P, .8, .55, .6, '#8a6038', -.3, .28, -.35); for (let i = 0; i < 5; i++) bx(P, .81, .02, .61, '#6a4528', -.3, .08 + i * .11, -.35); gableRoof(P, -.3, .55, -.35, .8, .6, .3, '#6a3a2e');
    bx(P, .26, .32, .02, '#2a1e14', -.3, .2, -.04); bx(P, .3, .08, .02, '#e8c36a', -.3, .45, -.03);
    fenceRing(P, w * .9, d * .9, .32); dogP(P, .35, .4, -.6, '#a8743a');   /* owner 19 Dec: "lower the fence a little bit" and things a dog or cat would play with */
    P.put(new THREE.SphereGeometry(.07, 12, 8), '#e8d03a', M4(.15, .07, .55)); P.put(new THREE.SphereGeometry(.06, 12, 8), '#c83a32', M4(-.75, .06, .1)); cy(P, .025, .025, .4, '#c8b48a', .55, .03, .55, .6, 0, Math.PI / 2); for (const k of [-1, 1]) P.put(new THREE.SphereGeometry(.05, 8, 6), '#3f6e8a', M4(.55 + Math.cos(.6) * .2 * k, .04, .55 - Math.sin(.6) * .2 * k)); tyreP(P, -.75, .08, .55); P.put(new THREE.TorusGeometry(.12, .035, 6, 14).rotateX(Math.PI / 2), '#e08a2a', M4(.85, .04, -.15)); dogP(P, -.5, .5, .9, '#3a3430', true);
    for (const [x, c] of [[.2, '#c83a32'], [.45, '#3f6e8a']]) { cy(P, .1, .08, .05, c, x, .025, -.1); cy(P, .08, .08, .01, '#8a5a32', x, .05, -.1); }
    bx(P, .2, .03, .03, '#f2ecd8', .7, .02, .1, .5); for (const k of [-1, 1]) P.put(new THREE.SphereGeometry(.025, 8, 6), '#f2ecd8', M4(.7 + k * .09, .02, .1 - k * .05));
    bx(P, .5, .3, .35, '#d4b257', .6, .15, -.6, .2); },
  floodlight: (P, w, d) => {   // floodlight: a lattice mast with a ladder, a bar of four lamps, a cable down to a small generator box
    bx(P, .7, .14, .7, '#8c8478', 0, .07, 0); const H = 2.8; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) rodP(P, x * .2, .1, z * .2, x * .07, H, z * .07, .025, '#5f666e');
    for (let i = 1; i < 7; i++) { const y = i * H / 7, k = .2 - .13 * y / H; for (const [a, b, c, e] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) rodP(P, a * k, y, b * k, c * k, y, e * k, .01, '#5f666e'); }
    bx(P, .6, .07, .07, '#5f666e', 0, H, 0); bx(P, .07, .07, .6, '#5f666e', 0, H, 0);   /* owner 19 Dec ("it needs to be all direction, like within five tiles"): a lamp head on each of the four sides */
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.sin(a), e = Math.cos(a); for (const k of [-1, 1]) { const x = c * .3 + e * k * .13, z = e * .3 - c * k * .13; bx(P, .22, .18, .14, '#2e3236', x, H - .1, z, a, -.4); P.win(box(.17, .13, .02), M4(x + c * .07, H - .12, z + e * .07, a, -.4)); } }
    for (let i = 0; i < 10; i++) bx(P, .14, .012, .012, '#3a3e42', 0, .3 + i * .25, .22 - i * .012);
    bx(P, .45, .35, .3, '#4e6a4e', .65, .17, .55); cy(P, .02, .02, .2, '#3a3e42', .55, .43, .5); rodP(P, .1, .2, .15, .45, .2, .5, .012, '#2e2e2e'); },
  turbine: (P, w, d) => {   // owner 19 Dec ("Why does it look like that radio tower? ... like the wind turbine you see in real life ... Make it white ... the blade"): a smooth tapered white tower on a round concrete base with a door, a white nacelle, a spinner and three long white blades, a transformer box
    const H = 3.6; cy(P, .55, .6, .16, '#a39b8e', 0, .08, 0); cy(P, .2, .2, .1, '#c9c3b6', 0, .2, 0); cy(P, .07, .17, H, '#f2f2ee', 0, .2 + H / 2, 0); cy(P, .175, .175, .04, '#9aa0a6', 0, .45, 0);
    bx(P, .12, .3, .02, '#8a9196', 0, .4, .17); bx(P, .14, .06, .2, '#9aa0a6', 0, .22, .26);
    const y = H + .3; P.put(new THREE.CapsuleGeometry(.13, .42, 4, 10).rotateX(Math.PI / 2), '#f2f2ee', M4(0, y, -.04));
    if (!LOOK2) turbineRotor(P, 0, y, .3);   /* with the new look the rotor is its own spinning part (makeBuilding) */
    bx(P, .4, .45, .3, '#7a8a6e', .75, .23, -.35); bx(P, .44, .04, .34, '#5a6a50', .75, .47, -.35); P.win(box(.06, .04, .01), M4(.68, .32, -.195)); bx(P, .14, .1, .01, '#e8c33a', .83, .3, -.195); rodP(P, .15, .2, -.1, .55, .2, -.3, .02, '#2e2e2e'); },
  solar: (P, w, d) => {   // solar array: two tilted panels with a grid of cells and silver frames on steel legs, a battery bank and an inverter box with cables
    { const L = w * .84, pd = .62, t = .42, zr = -.15, yr = 1.0, n = 6, mw = L / n;   /* owner 19 Dec ("it looks like it's just facing one direction ... When you rotate the building, it doesn't look right"): an A-frame rack, half the panels tilted each way, so it reads the same from any turn */
      for (let i = 0; i <= 3; i++) { const x = -L / 2 + i * L / 3; rodP(P, x, 0, zr - pd * .9, x, yr, zr, .025, '#8f9aa6'); rodP(P, x, 0, zr + pd * .9, x, yr, zr, .025, '#8f9aa6'); bx(P, .05, .05, pd * 1.8, '#8f9aa6', x, .3, zr); }
      for (const s of [-1, 1]) { const R = M4(0, yr - Math.sin(t) * pd / 2 - .02, zr + s * Math.cos(t) * pd / 2, 0, s * t); P.put(box(L + .04, .04, pd + .04), '#c8ccd0', R.clone());
        for (let i = 0; i < n; i++) { P.put(box(mw - .05, .02, pd - .04), '#1e2c52', R.clone().multiply(M4(-L / 2 + (i + .5) * mw, .025, 0))); for (let j = 1; j < 3; j++) P.put(box(mw - .05, .01, .012), '#5a6a9a', R.clone().multiply(M4(-L / 2 + (i + .5) * mw, .037, -pd / 2 + j * pd / 3))); P.put(box(.012, .01, pd - .04), '#5a6a9a', R.clone().multiply(M4(-L / 2 + (i + .5) * mw, .037, 0))); } }
      bx(P, L + .06, .05, .05, '#c8ccd0', 0, yr + .01, zr); }
    for (let i = 0; i < 4; i++) { bx(P, .22, .3, .2, '#2e3236', -.9 + i * .26, .15, .85); bx(P, .04, .03, .04, '#c83a32', -.95 + i * .26, .32, .85); bx(P, .04, .03, .04, '#2a2a2a', -.85 + i * .26, .32, .85); }
    bx(P, .4, .5, .2, '#e8e2d4', .9, .45, .85); P.win(box(.06, .04, .01), M4(.85, .6, .955)); bx(P, .14, .04, .01, '#3f8a4a', .95, .5, .955); cy(P, .03, .03, .4, '#8f9aa6', .9, .2, .85);
    rodP(P, -.5, .3, .85, .7, .3, .85, .01, '#2e2e2e'); rodP(P, .9, .5, .75, .5, .5, .1, .01, '#2e2e2e'); },
  pole: (P, w, d) => {   // power pole: a tall wooden pole with step pegs, two braced crossarms with glass insulators, a transformer can and wire stubs
    cy(P, .07, .09, 3.2, '#6a4528', 0, 1.6, 0); for (let i = 0; i < 8; i++) cy(P, .012, .012, .2, '#8f9aa6', 0, 1.0 + i * .22, 0, i % 2 ? 0 : Math.PI / 2, 0, Math.PI / 2);
    for (const y of [3.0, 2.6]) { bx(P, 1.2, .08, .08, '#5e3e24', 0, y, .08); for (const k of [-1, 1]) rodP(P, 0, y - .35, .06, k * .35, y - .02, .08, .015, '#3a3e42'); for (const x of [-.5, -.2, .2, .5]) { cy(P, .03, .04, .1, '#7fb8c8', x, y + .1, .08); } }   /* owner 19 Dec: no wire stubs ("sticking out, but it's going nowhere") */
    cy(P, .16, .16, .45, '#8f9aa6', 0, 2.1, .25); P.put(cyl(.17, .17, .03, 16), '#6a6e72', M4(0, 2.34, .25)); for (const k of [-1, 1]) cy(P, .02, .02, .08, '#e8e2d4', k * .08, 2.4, .25);
    bx(P, .2, .28, .01, '#e8e2d4', 0, 1.3, .09); bx(P, .14, .04, .012, '#c83a32', 0, 1.36, .095); P.put(new THREE.CircleGeometry(.35, 16).rotateX(-Math.PI / 2), '#5a4a34', M4(0, .01, 0)); },
  medic: (P, w, d) => {   // medical tent, plus sandbags behind, a water jug on a crate, a lantern and a basin
    B0.medic(P, w, d, { cotOut: true }); sandbags(P, 0, -1.05, 5, 0, 1); bx(P, .3, .3, .3, '#9a6d3e', -.9, .15, -.65); cy(P, .1, .1, .22, '#5d8aa8', -.9, .41, -.65); cy(P, .03, .03, .05, '#3a3e42', -.9, .54, -.65);
    cy(P, .015, .015, 1.1, '#6a4528', .95, .55, -.75); bx(P, .1, .14, .1, '#2e3236', .95, 1.0, -.67); P.win(box(.06, .08, .06), M4(.95, .99, -.67)); cy(P, .14, .1, .08, '#e8e2d4', .95, .04, .95); },
  sparring: (P, w, d) => {   // sparring ring: a raised canvas ring with corner pads, ropes, steps, stools and buckets in two corners, a punch bag stand and gloves
    B0.sparring(P, w, d); const W2 = w * .38, D2 = d * .38;
    for (const [x, z, c] of [[-1, -1, '#c83a32'], [1, 1, '#3f6e8a'], [1, -1, '#e8e2d4'], [-1, 1, '#e8e2d4']]) bx(P, .12, .5, .12, c, x * W2, .5, z * D2);
    P.put(new THREE.CircleGeometry(.4, 24).rotateX(-Math.PI / 2), '#c83a32', M4(0, .205, 0)); P.put(new THREE.CircleGeometry(.32, 24).rotateX(-Math.PI / 2), '#e8e2d4', M4(0, .207, 0));
    for (const [x, z] of [[-1, -1], [1, 1]]) { cy(P, .1, .1, .03, '#5a3b23', x * (W2 - .25), .36, z * (D2 - .25)); for (let i = 0; i < 3; i++) cy(P, .012, .012, .16, '#5a3b23', x * (W2 - .25) + Math.cos(i * 2) * .07, .28, z * (D2 - .25) + Math.sin(i * 2) * .07); bucketP(P, x * (W2 - .45), .2, z * (D2 - .2)); }
    for (let i = 0; i < 3; i++) bx(P, .4, .08, .14, '#6a4528', W2 + .2, .04 + i * .07, .2 - i * .12); },
};
if (LOOK2) Object.assign(BUILD, BUILD2, BUILD3, BUILD4);
if (LOOK2) for (const k in ROOF_OF) { const f = BUILD[k]; if (f) BUILD[k] = (P, w, d) => { roofFor = k; try { return f(P, w, d); } finally { roofFor = ''; } }; }
// ---------------------------------------------------------------- wrecks, building stages, backs and the 24 Dec buildings
/* walls standing to hf(t, side) (t 0..1 along the wall): log rows cut to length, or board and stone strips of uneven height */
function raggedWalls(P, w, d, H, wall, plank, hf) {
  for (const [side, L, ox, oz, ry] of [[0, w, 0, d / 2, 0], [1, d, w / 2, 0, Math.PI / 2], [2, w, 0, -d / 2, 0], [3, d, -w / 2, 0, Math.PI / 2]]) {
    const n = Math.max(3, Math.round(L / (plank && wall[0] === '#a8a196' ? .42 : .22))), at = (t) => [ox + (ry ? 0 : (t - .5) * L), oz + (ry ? (t - .5) * L : 0)];
    if (plank) for (let i = 0; i < n; i++) { const t = (i + .5) / n, h = Math.min(H, hf(t, side)), [x, z] = at(t); if (h > .08) P.put(box(L / n * 1.01, h, .12), wall[i % wall.length], M4(x, h / 2, z, ry)); }
    else { const r = .08, rows = Math.round(H / (2 * r));
      for (let k = 0; k < rows; k++) { const y = r + k * 2 * r; let a = -1; for (let i = 0; i <= n; i++) { const on = i < n && hf((i + .5) / n, side) > y; if (on && a < 0) a = i; if (!on && a >= 0) { const l = (i - a) / n * L + (i === n || a === 0 ? .1 : 0), [x, z] = at((a + i) / 2 / n); P.put(cyl(r, r, l, 7), wall[k % 2], M4(x, y + (ry ? r * .5 : 0), z, ry, 0, Math.PI / 2)); a = -1; } } } }
  }
}
/* a cabin-built house as a ruin, or part-way through being built */
function cabinShell(P, w, d, roof, o) {
  const H = (o.h || 1.2) * CAB_K, wall = o.wall || ['#7b5232', '#6f4a2c'], rise = o.rise || .7, half = d / 2 + .22, len = Math.hypot(half, rise), ang = Math.atan2(rise, half), was = bKeep; bKeep = true;
  if (P.doorX === undefined) P.doorX = -w * .2;
  const dk = '#' + new THREE.Color(roof).multiplyScalar(.72).getHexString(), foot = () => { for (const [L, x, z, ry] of [[w, 0, d / 2, 0], [w, 0, -d / 2, 0], [d, w / 2, 0, Math.PI / 2], [d, -w / 2, 0, Math.PI / 2]]) P.put(box(L + .16, .18, .2), '#8c8478', M4(x, .09, z, ry)); };
  try {
    foot();
    if (bRuin) {
      const S = w * 13 + d * 7, hf = (t, sd) => { const c = Math.abs(t - .5) * 2, n = hash(Math.floor(t * 9) + sd * 11, Math.round(S)); return H * ((sd === 0 ? .16 : sd === 1 ? .3 : .55) + (sd === 0 ? .5 : .45) * c * c + (n - .5) * (wall[0] === '#a8a196' ? .16 : .28)); };
      P.put(box(w - .1, .06, d - .1), '#1f1a17', M4(0, .06, 0)); raggedWalls(P, w, d, H, wall, o.plank, hf);
      /* a slab of the roof hangs off the back wall into the room, the rest is rafters and shards */
      for (let k = 0; k < 5; k++) P.put(box(w * .52, .05, .24), k % 2 ? dk : roof, M4(w * .16, H * .74 - k * .17, -d * .36 + k * .17, 0, .78, .1));
      for (let i = 0; i < 4; i++) P.put(box(.07, .07, d * (.7 + hash(i, 4) * .3)), i % 2 ? '#2b211b' : '#3a2a20', M4(-w * .36 + i * w * .2, H * (.3 + .12 * (i % 2)), (hash(i, 8) - .5) * .3, (hash(i, 6) - .5) * .9, .45 + hash(i, 2) * .35));
      if (o.chimney) { P.put(box(.3, H * .95, .3), '#8c8478', M4(w * .3, H * .47, -d * .3)); P.put(box(.2, .18, .3), '#7a7268', M4(w * .3 + .05, H * .98, -d * .3)); }
      for (let i = 0; i < 9; i++) P.put(lump(.08 + hash(i, 3) * .1, i * 7, .3).scale(1.2, .7, 1), o.plank ? wall[i % 2] : ['#5a4a3e', '#6b5a4a'][i % 2], M4((hash(i, 1) - .5) * w * .8, .12, (hash(i, 5) - .5) * d * .8, i));
    } else {
      const q = bStage, wood = '#c09a66', post = '#a8794a';
      P.put(box(w - .1, .05, d - .1), '#b98a56', M4(0, .16, 0)); for (let i = 1; i < 8; i++) P.put(box(.015, .055, d - .1), '#8a6038', M4(-w / 2 + i * w / 8, .16, 0));
      raggedWalls(P, w, d, H, wall, o.plank, (t, sd) => { if (sd === 0 && Math.abs((t - .5) * w + w * .2) < DOOR_W * .62) return 0; return q === 0 ? .18 : q === 1 ? H * (sd === 2 || sd === 3 ? .62 : .34) : H; });
      const n = Math.max(3, Math.round(w / .5)); if (q < 3) for (const z of [-d / 2, d / 2]) for (let i = 0; i <= n; i++) if (q > 0 || i === 0 || i === n) P.put(box(.08, H, .08), post, M4(-w / 2 + i * w / n, H / 2, z));
      if (q > 0) { for (const z of [-d / 2, d / 2]) P.put(box(w + .1, .08, .1), wood, M4(0, H, z)); for (const x of [-w / 2, w / 2]) P.put(box(.1, .08, d), wood, M4(x, H, 0)); }
      if (q >= 2) { P.put(box(w + .3, .09, .08), wood, M4(0, H + rise, 0)); for (let i = 0; i <= n; i++) for (const sd of [1, -1]) P.put(box(.06, .08, len), i % 2 ? wood : post, M4(-w / 2 + i * w / n, H + rise / 2, half / 2 * sd, 0, ang * sd)); }
      if (q === 3) for (const sd of [1, -1]) { const N = Math.max(4, Math.round(len / .22)); for (let k = 0; k < N; k++) { if (sd > 0 && k < N * .5) continue; const u = (k + .5) / N; P.put(box(w + .42, .04, len / N * 1.05), k % 2 ? dk : roof, M4(0, H + rise * (1 - u) + .07, half * u * sd, 0, ang * sd)); } }
      if (q === 3 && o.chimney) P.put(box(.3, .8, .3), '#8c8478', M4(w * .3, H + .5, -d * .2));
    }
  } finally { bKeep = was; }
}
const pieceBox = (g) => { g.computeBoundingBox(); return g.boundingBox; };
/* a curved shell or a tank, torn: its long faces are cut small, then everything above the ragged line is dropped */
function tornShell(g, line) {
  const a = g.attributes.position.array, out = [], st = [], mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  for (let i = 0; i < a.length; i += 9) st.push([[a[i], a[i + 1], a[i + 2]], [a[i + 3], a[i + 4], a[i + 5]], [a[i + 6], a[i + 7], a[i + 8]]]);
  while (st.length) { const [p, q, r] = st.pop(), A = len(p, q), B = len(q, r), C = len(r, p), m = Math.max(A, B, C); if (Math.min(p[1], q[1], r[1]) > 2.3) continue;
    if (m > .3) { if (m === A) { const k = mid(p, q); st.push([p, k, r], [k, q, r]); } else if (m === B) { const k = mid(q, r); st.push([p, q, k], [p, k, r]); } else { const k = mid(r, p); st.push([p, q, k], [k, q, r]); } continue; }
    const x = (p[0] + q[0] + r[0]) / 3, y = (p[1] + q[1] + r[1]) / 3, z = (p[2] + q[2] + r[2]) / 3; if (y < line(x, z) * 1.05) out.push(...p, ...q, ...r); }
  if (!out.length) return null; const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); h.computeVertexNormals(); return h;
}
/* any building, broken up. Every box remembers its own size and place: a solid block becomes torn walls round a burnt floor, a wall keeps a ragged stump, a flat roof falls
   in as loose sheets, a long beam snaps and drops; what hung on the walls is gone and what stood inside is knocked over */
function ruinParts(P, w, d) {
  let top = .2, n = 0; for (const c in P.p) for (const g of P.p[c]) if (!g.keep) top = Math.max(top, pieceBox(g).max.y);
  const old = P.p, out = {}, soot = new THREE.Color('#241d19'), dark = bRuin === 2 ? .74 : .3, shade = (c, k = dark) => '#' + new THREE.Color(c).lerp(soot, k).getHexString(), cabinBuilt = Object.values(old).some((l) => l.some((g) => g.keep));
  const add = (c, g) => (out[c] ||= []).push(g), put = (geo, c, m) => { const g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.applyMatrix4(m); add(c, g); }, V = new THREE.Vector3();
  /* the height a broken wall still has at a point: low in front, higher at the back and in one corner */
  const stump = (x, z) => { const u = x / w + .5, v = z / d + .5; return top > 1.1 ? Math.min(top, 2.3) * (.12 + .34 * (1 - v) * (1 - v) + .3 * Math.pow(Math.abs(u - .5) * 2, 2) * (1 - v * .7) + .22 * hash(Math.round(x * 4.5) + 40, Math.round(z * 4.5) + 40)) : top; };
  const strips = (c, M, L, h, th, x0, y0, z0, along) => { const k = Math.max(2, Math.round(L / .24)); for (let i = 0; i < k; i++) { const u = -L / 2 + (i + .5) * L / k; V.set(x0 + (along ? 0 : u), y0, z0 + (along ? u : 0)).applyMatrix4(M); const hh = Math.min(h, stump(V.x, V.z) - V.y); if (hh > .06) put(box(along ? th : L / k * 1.01, hh, along ? L / k * 1.01 : th), c, M.clone().multiply(new THREE.Matrix4().makeTranslation(x0 + (along ? 0 : u), y0 + hh / 2, z0 + (along ? u : 0)))); } };
  const flat = (x, z, k, y = .06) => M4(Math.max(-w * .42, Math.min(w * .42, x)), y, Math.max(-d * .42, Math.min(d * .42, z)), k * 2.3, (hash(k, 61) - .5) * .5, (hash(k, 62) - .5) * .5);
  for (const c0 in old) { const c = shade(c0); for (const g of old[c0]) { n++; const b = pieceBox(g), r = hash(n, 71), mx = (b.min.x + b.max.x) / 2, mz = (b.min.z + b.max.z) / 2, lx = b.max.x - b.min.x, ly = b.max.y - b.min.y, lz = b.max.z - b.min.z;
    if (g.keep) { add(c, g); continue; }
    if (top <= 1.1) {   /* a low thing (a ring, a garden, benches): the deck breaks into tilted pieces, what stood on it is snapped, scattered or gone */
      if (g.bx && ly > .1 && lx > 1.2 && lz > .8 && b.min.y < .1) { const a = Math.round(lx / .45), e = Math.round(lz / .5); for (let i = 0; i < a; i++) for (let k = 0; k < e; k++) { const h = hash(n + i * 5, k * 7 + i); if (h > .3) put(box(lx / a * .96, .07, lz / e * .96), c, M4(b.min.x + (i + .5) * lx / a, .05 + ly * h * .7, b.min.z + (k + .5) * lz / e, 0, (h - .65) * .9, (hash(i, k + 9) - .5) * .8)); } continue; }
      if (b.max.y < .16) { add(c, g); continue; } if (r < .45) continue;
      g.translate(-mx, -b.min.y, -mz); if (Math.max(lx, lz) > .9) g.scale(.6, 1, .6); g.applyMatrix4(M4(mx, r > .75 ? .06 : b.min.y * .5 + .04, mz, r * 5, (r - .7) * 1.6, r > .6 ? 1.2 * (r > .8 ? 1 : -1) : .3)); add(c, g); continue; }
    if (b.max.y < .24) { add(c, g); continue; }   /* floors and footings stay */
    if (g.bx) { const [q, M] = g.bx, X = q.max.x - q.min.x, Y = q.max.y - q.min.y, Z = q.max.z - q.min.z, cx = (q.max.x + q.min.x) / 2, cz = (q.max.z + q.min.z) / 2, up = Math.abs(M.elements[5]) > .9 * Math.hypot(M.elements[4], M.elements[5], M.elements[6]);
      if (up && Y > .7 && X > .7 && Z > .5) {   /* a solid block */
        if (b.min.y > .8) { if (r < .5) put(box(X * .8, Y * .7, Z * .8), c, M4(mx * .5, Y * .3, d * .28, .6, .3, .5)); continue; }   /* a tower that stood on top lies in front */
        for (const s of [-1, 1]) { strips(c, M, X, Y, .12, cx, q.min.y, cz + s * (Z / 2 - .06), false); strips(c, M, Z, Y, .12, cx + s * (X / 2 - .06), q.min.y, cz, true); } put(box(X - .1, .04, Z - .1), '#1f1a17', M.clone().multiply(new THREE.Matrix4().makeTranslation(cx, q.min.y + .06 + .02 * r, cz))); continue; }
      if (up && Y > .5 && Math.max(X, Z) > .6 && Math.min(X, Z) < .5) { if (b.min.y < .7) strips(c, M, Math.max(X, Z), Y, Math.max(.05, Math.min(X, Z)), cx, q.min.y, cz, Z > X); continue; }   /* a wall */
      if (b.min.y > .75 && ly < Math.max(lx, lz) && lx > .8 && lz > .5) {   /* a roof: loose sheets, most of them on the floor, some leaning on the back wall */
        if (lx * lz < w * d * .12 && r < .5) continue; const a = Math.max(2, Math.round(lx / .55)), e = Math.max(1, Math.round(lz / .6)), t = Math.min(.07, Math.max(.03, ly));
        for (let i = 0; i < a; i++) for (let j = 0; j < e; j++) { const h = hash(n * 7 + i * 3, j * 5 + i + 11); if (h < .4) continue; const x = b.min.x + (i + .5) * lx / a, z = b.min.z + (j + .5) * lz / e, back = z < 0 && h > .62; put(box(lx / a * .96, t, lz / e * .96), c, back ? M4(x, Math.max(.3, stump(x, -d * .3) * .62), z + .1, (h - .8) * .8, .85 + (h - .8), (h - .8) * 1.4) : flat(x + (h - .7) * .5, z + (hash(i, j) - .5) * .4, n + i * 5 + j, .12 + .16 * hash(j, i + 3))); } continue; }
      if (Math.max(lx, ly, lz) > .9 && b.max.y > .6) { const L = Math.max(X, Y, Z), th = Math.max(.04, Math.min(.12, Math.min(X, Y, Z))); if (ly > .9 && b.min.y < .4 && Math.max(lx, lz) < .5) { const h = Math.max(.12, Math.min(ly, stump(mx, mz) * (.7 + r * .8))); put(box(Math.max(.04, lx), h, Math.max(.04, lz)), c, M4(mx, b.min.y + h / 2, mz)); } else if (r < .5) put(box(L * .55, th, th), c, flat(mx, mz, n, .1)); continue; }
    }
    if (ly > .7 && Math.max(lx, lz) < .9 && b.min.y < .5) { const lim = b.min.y + ly * (.18 + .5 * r), p = g.attributes.position; for (let k = 0; k < p.count; k++) if (p.getY(k) > lim) p.setY(k, lim - .08 * hash(Math.round(p.getX(k) * 20), Math.round(p.getZ(k) * 20))); g.computeVertexNormals(); add(c, g); continue; }   /* a column, a post, a tank leg: snapped */
    if (Math.max(lx, lz) > .95 && ly > .5 && b.min.y < .6) {   /* a round roof or a big tank: torn open */
const h = tornShell(g, stump); if (h) add(c, h); continue; }
    if (cabinBuilt ? b.min.y > .55 : b.min.y > .5) { const sz = Math.max(lx, ly, lz); if (r < .72 || sz > 1.6 || sz < .08) { if (sz > .9 && r > .3 && !cabinBuilt) { g.translate(-mx, -(b.min.y + b.max.y) / 2, -mz); g.applyMatrix4(M4(mx * .6, Math.min(.5, sz * .28), Math.min(d * .25, mz * .5 + .2), r * 3, .9, .5)); add(c, g); } continue; } g.translate(-mx, -b.min.y, -mz); g.applyMatrix4(flat(mx, mz, n, .06)); add(c, g); continue; }
    if (r < .22) continue; if (r > .66 && Math.max(lx, ly, lz) < 1.2 && ly > .2) { g.translate(-mx, -b.min.y, -mz); g.applyMatrix4(M4(mx, b.min.y + .05, mz, r * 4, .5 * (r - .4), .9 * (r > .83 ? 1 : -1))); }
    add(c, g); } }
  P.p = out; P.glow = []; P.gls = [];
  const dim = (c) => shade(c, bRuin === 2 ? .7 : .25), roof = bRoof || '#7d858e';
  for (let k = 0; k < 5; k++) P.put(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2).scale(w * (.2 + hash(k, 9) * .16), 1, d * (.2 + hash(k, 5) * .16)), '#3a2f28', M4((hash(k, 1) - .5) * w * .42, .012 + k * .002, (hash(k, 2) - .5) * d * .42));
  const m = Math.round(9 + w * d * 1.1); for (let k = 0; k < m; k++) { const a = hash(k, 21) * 6.283, q = .22 + hash(k, 22) * .22, x = Math.cos(a) * w * q, z = Math.sin(a) * d * q;
    if (k % 3 === 0) P.put(lump(.08 + hash(k, 24) * .12, k, .3).scale(1.2, .75, 1), dim('#8c8478'), M4(x, .07, z, k)); else if (k % 3 === 1) P.put(box(.3, .03, .2), dim(roof), M4(x, .07, z, k * 1.7, .25, .2)); else P.put(box(.08, .07, .6 + hash(k, 25) * .5), k % 2 ? '#2b211b' : dim('#7a5232'), M4(x, .1, z, k * 2.1, .12)); }
}
/* any building, part-way: pieces arrive from the ground up, with the materials for the rest lying beside it */
function stageParts(P) {
  let top = .2; for (const c in P.p) for (const g of P.p[c]) if (!g.keep) top = Math.max(top, pieceBox(g).max.y);
  let main = 0, area = 1.2; for (const c in P.p) for (const g of P.p[c]) if (g.bx && !g.keep) { const b = pieceBox(g), A = (b.max.x - b.min.x) * (b.max.z - b.min.z); if (b.max.y - b.min.y > .9 && b.min.y < .4 && A > area) { area = A; main = b.max.y; } }   /* the building's own solid block: a clock tower or an aerial on top must not hurry the walls */
  const cabinBuilt = Object.values(P.p).some((l) => l.some((g) => g.keep)), lim = cabinBuilt ? (bStage === 3 ? .5 : .06) : main && bStage < 3 ? main * [.12, .45, .97][bStage] : top * [.12, .4, .7, .92][bStage];
  /* a flat-roofed building has no log rows to stack: its solid walls are cut at today's height and left open on top */
  const grow = []; if (!cabinBuilt) for (const c in P.p) for (const g of P.p[c]) { if (!g.bx || g.keep) continue; const [q, M] = g.bx, X = q.max.x - q.min.x, Y = q.max.y - q.min.y, Z = q.max.z - q.min.z, b = pieceBox(g); if (Y < .7 || b.min.y > lim - .1 || b.max.y <= lim || Math.max(X, Z) < .4 || Math.abs(M.elements[5]) < .9 * Math.hypot(M.elements[4], M.elements[5], M.elements[6])) continue;
    const h = lim - b.min.y, cx = (q.min.x + q.max.x) / 2, cz = (q.min.z + q.max.z) / 2, wall = (a, e, x, z) => grow.push([box(a, h, e), c, M.clone().multiply(new THREE.Matrix4().makeTranslation(x, q.min.y + h / 2, z))]);
    if (Math.min(X, Z) > .5) { for (const k of [-1, 1]) { wall(X, .12, cx, cz + k * (Z / 2 - .06)); wall(.12, Z - .24, cx + k * (X / 2 - .06), cz); } grow.push([box(X - .2, .04, Z - .2), '#9a8f7c', M.clone().multiply(new THREE.Matrix4().makeTranslation(cx, q.min.y + .06, cz))]); } else wall(X, Z, cx, cz); }
  for (const c in P.p) { P.p[c] = P.p[c].filter((g) => g.keep || pieceBox(g).max.y <= lim + .001 || (!cabinBuilt && bStage > 0 && g.boundingBox.min.y < .3 && g.boundingBox.max.y > top * .7 && g.boundingBox.max.x - g.boundingBox.min.x < .4)); if (!P.p[c].length) delete P.p[c]; }
  for (const [g, c, m] of grow) P.put(g, c, m);
  if (bStage < 3) { P.glow = []; P.gls = []; }
  const n = 4 - bStage; for (let r = 0; r < n; r++) for (let i = 0; i < 3; i++) P.put(box(.8, .05, .13), (i + r) % 2 ? '#c09a66' : '#a8794a', M4(-.55, .04 + r * .055, .72 + i * .15, r % 2 * .06)); for (let i = 0; i < n * 2; i++) P.put(box(.16, .1, .1), i % 2 ? '#9a948a' : '#8c8478', M4(.35 + (i % 3) * .18, .06 + Math.floor(i / 3) * .11, .85));
}
/* the sides nobody drew: windows with frames, boards or stone courses, a vent in each gable */
function cabinBack(P, w, d, H, rise, o, wall) {
  const F = o.woodTrim ? '#5a3b23' : '#c8b48a', dk = '#' + new THREE.Color(wall[0]).multiplyScalar(.84).getHexString(), stone = wall[0] === '#a8a196', faces = [[0, -d / 2, Math.PI, w], [w / 2, 0, Math.PI / 2, d], [-w / 2, 0, -Math.PI / 2, d]], out = o.plank ? 0 : .08;
  faces.forEach(([fx, fz, ry, L], n) => { const p = (u, y, k, a, b, c, col) => P.put(box(a, b, c), col, M4(fx + Math.cos(ry) * u + Math.sin(ry) * (k + out), y, fz - Math.sin(ry) * u + Math.cos(ry) * (k + out), ry));
    if (stone) { const rows = Math.floor((H - .3) / .26); for (let r = 0; r < rows; r++) for (let i = 0; i < Math.round(L / .5); i++) if (hash(i + n * 9, r * 3 + 1) > .5) p(-L / 2 + (i + .25 + (r % 2) * .5) * L / Math.round(L / .5), .36 + r * .26, .002, .36, .17, .03, hash(i, r) > .5 ? '#938d82' : '#b4aea2'); }
    else if (o.plank) for (let i = 1; i < Math.round(L / .28); i++) p(-L / 2 + i * L / Math.round(L / .28), H / 2 + .05, .001, .025, H - .1, .014, dk);
    const win = (u, y = WIN_Y) => { p(u, y, .02, .42, .36, .04, '#3b2a1a'); P.win(box(.32, .26, .02), M4(fx + Math.cos(ry) * u + Math.sin(ry) * (.045 + out), y, fz - Math.sin(ry) * u + Math.cos(ry) * (.045 + out), ry)); for (const [a, b, c, e] of [[0, .2, .5, .05], [0, -.2, .56, .05], [-.23, 0, .05, .42], [.23, 0, .05, .42], [0, 0, .03, .34], [0, 0, .4, .03]]) p(u + a, y + b, .06, c, e, .05, F); };
    if (n === 0) { const k = Math.max(1, Math.round(w / 1.3)); for (let i = 0; i < k; i++) win(-w / 2 + (i + .5) * w / k);   /* windows only: a building has one entrance, at the front (owner, 24 Dec) */
      if (H > 2.4) for (let i = 0; i < k; i++) win(-w / 2 + (i + .5) * w / k, WIN_Y + 1.05); }
    else { if (n === 2 && d > 1.2) win(0); if (H > 2.4) for (const u of [-d * .22, d * .22]) win(u, WIN_Y + 1.05); p(0, H + rise * .36, .01, .3, .24, .04, F); for (let i = 0; i < 3; i++) p(0, H + rise * .36 - .07 + i * .07, .03, .22, .03, .03, '#3b2a1a'); } });
}
/* the flat-walled buildings' backs: windows, pipes and vents, never a door */
const backWin = (P, x, y, z, w, h, F) => { const m = (a, b, c) => M4(x + a, y + b, z - c); P.put(box(w + .1, h + .1, .04), F, m(0, 0, .01)); P.put(box(w, h, .03), '#3b2a1a', m(0, 0, .03)); P.win(box(w - .06, h - .06, .02), m(0, 0, .045)); P.put(box(.03, h, .03), F, m(0, 0, .055)); };
const BACKS = {
  workshop: (P, w, d) => { const z = -.2 - d * .31 - .06; for (const k of [-1, 0, 1]) backWin(P, k * w * .24, 1.4, z, .62, .34, '#5a6066'); cy(P, .05, .05, 1.9, '#7d8388', w * .37, .95, z - .06); bx(P, .34, .5, .16, '#7a8a6e', -w * .34, .55, z - .08); rodP(P, -w * .34, .8, z - .08, -w * .34, 1.95, z - .08, .02, '#3a3e42'); },
  ammofactory: (P, w, d) => { const z = -.18 - d * .3, cw = w * .66, x0 = -w * .1; for (let i = 0; i < 22; i++) bx(P, .03, 1.95, .01, '#6a7278', x0 - cw / 2 + .1 + i * (cw - .2) / 21, 1.1, z - .006); for (const k of [-1, 1]) { bx(P, .5, .36, .05, '#4a5056', x0 + k * cw * .24, 1.5, z - .03); for (let i = 0; i < 4; i++) bx(P, .44, .03, .05, '#9aa0a6', x0 + k * cw * .24, 1.38 + i * .08, z - .06, 0, .5); } cy(P, .07, .07, 2.1, '#5f666e', x0, 1.05, z - .09); bx(P, .3, .2, .2, '#5f666e', x0, .14, z - .1); },
  coldstore: (P, w, d) => { const z = -.16 - d * .3, cw = w * .74; for (let i = 1; i < 6; i++) bx(P, .015, 1.76, .01, '#c9d2d6', -cw / 2 + i * cw / 6, .98, z - .003); for (let i = 1; i < 4; i++) bx(P, .01, 1.76, .015, '#c9d2d6', -cw / 2 - .003, .98, -.16 - d * .3 + i * d * .6 / 4); bx(P, .7, .5, .16, '#9aa0a6', -.2, .42, z - .1); for (let i = 0; i < 6; i++) bx(P, .62, .02, .02, '#6a7076', -.2, .26 + i * .065, z - .19); for (const k of [-.05, .05]) rodP(P, .3 + k, .3, z - .05, .3 + k, 2.0, z - .05, .02, '#b0703a'); },
  townhall: (P, w, d) => { const z = -d * .08 - d * .26; for (const k of [-1.5, -.5, .5, 1.5]) backWin(P, k * w * .17, 1.05, z, .34, .72, '#a39b8e'); },
};
/* the last headquarters: Headquarters, an old fire station taken over (owner, 24 Dec: the Fort was "way too old looking. Its like a castle", picked look A); one entrance, at the front */
const LETTERS = { H: [[-.09, 0, .05, .3], [.09, 0, .05, .3], [0, 0, .18, .05]], Q: [[-.09, 0, .05, .28], [.09, 0, .05, .28], [0, .125, .2, .05], [0, -.125, .2, .05], [.1, -.13, .05, .12, .7]] };
const hqSign = (P, x, y, z, s = 1, bg = '#2e3f4c', c = '#f2ecd8') => { bx(P, .72 * s, .46 * s, .05, bg, x, y, z); ['H', 'Q'].forEach((l, i) => { for (const [u, v, a, b, r] of LETTERS[l]) bx(P, a * s, b * s, .03, c, x + (i ? .16 : -.17) * s + u * s, y + v * s, z + .035, 0, 0, r || 0); }); };
const faceP = (P, ox, oz, ry) => (u, y, k, a, b, c, col, rz = 0) => P.put(box(a, b, c), col, M4(ox + Math.cos(ry) * u + Math.sin(ry) * k, y, oz - Math.sin(ry) * u + Math.cos(ry) * k, ry, 0, rz));
const hqWin = (P, f, ox, oz, ry, u, y, a, b, F, boards) => { f(u, y, .02, a + .1, b + .1, .05, F); f(u, y, .04, a, b, .04, '#26323a'); P.win(box(a - .06, b - .06, .02), M4(ox + Math.cos(ry) * u + Math.sin(ry) * .062, y, oz - Math.sin(ry) * u + Math.cos(ry) * .062, ry)); if (boards) { f(u, y - .02, .08, a + .2, .13, .03, '#8a6038', .12); f(u, y + b * .3, .08, a + .2, .11, .03, '#9a6d3e', -.08); } else f(u, y, .07, .03, b, .03, F); };
const aerial = (P, x, y, z, h) => { cy(P, .025, .035, h, '#8f9aa6', x, y + h / 2, z); for (let i = 0; i < 3; i++) bx(P, .5 - i * .12, .02, .02, '#8f9aa6', x, y + h * (.6 + i * .14), z); P.win(new THREE.SphereGeometry(.05, 10, 6), M4(x, y + h + .04, z)); };
const hqStation = (P, w, d) => {   // an old fire station taken over: two storeys of red brick, one wide bay door with steel plates, boarded windows, a siren, sandbags on the roof
    const oz = -.3, cw = w * .84, cd = d * .64, H = 2.75, fz = oz + cd / 2, BR = '#9a4a38', TR = '#d8cfbf'; P.doorX = -.45; bRoof = '#6a6f75';
    bx(P, cw + .16, .16, cd + .16, '#8a857a', 0, .08, oz); bx(P, cw, H, cd, BR, 0, H / 2, oz); bx(P, cw + .06, .1, cd + .06, TR, 0, 1.62, oz); bx(P, cw + .14, .16, cd + .14, TR, 0, H, oz); bx(P, cw - .1, .05, cd - .1, '#6a6f75', 0, H + .09, oz); for (const [x, z, a, c] of [[0, fz, cw + .14, .14], [0, oz - cd / 2, cw + .14, .14], [cw / 2, oz, .14, cd], [-cw / 2, oz, .14, cd]]) bx(P, a, .26, c, BR, x, H + .2, z); 
    const sides = [[0, fz, 0, cw], [cw / 2, oz, Math.PI / 2, cd], [0, oz - cd / 2, Math.PI, cw], [-cw / 2, oz, -Math.PI / 2, cd]].map(([x, z, ry, L]) => ({ f: faceP(P, x, z, ry), x, z, ry, L }));
    for (const { f, L } of sides) for (let r = 0; r < 12; r++) for (let i = 0; i < Math.round(L / .34); i++) if (hash(i * 5 + r, r * 3 + Math.round(L * 9)) > .62) f(-L / 2 + (i + .5 + (r % 2) * .4 - .2) * L / Math.round(L / .34), .28 + r * .2, .001, .24, .1, .02, r % 3 ? '#a85642' : '#87402f');
    const [F, R, B, L] = sides, W = (q, u, y, a, b, bo) => hqWin(P, q.f, q.x, q.z, q.ry, u, y, a, b, TR, bo);
    F.f(-.45, .8, .03, 1.86, 1.6, .08, TR); F.f(-.45, .76, .06, 1.66, 1.5, .06, '#b8322a'); for (let i = 0; i < 5; i++) F.f(-.45, .2 + i * .3, .095, 1.66, .025, .02, '#7f221c'); F.f(-.45, 1.12, .1, 1.3, .16, .02, '#2c3a42'); for (const k of [-1, 1]) { F.f(-.45 + k * .5, .46, .11, .56, .6, .03, '#6a7076'); for (const [a, b] of [[-.22, -.24], [.22, -.24], [-.22, .24], [.22, .24]]) F.f(-.45 + k * .5 + a, .46 + b, .13, .05, .05, .02, '#3a3e42'); }
    F.f(-.45, .02, .5, 1.8, .05, .9, '#9a958a'); for (const k of [-1, 1]) F.f(-.45 + k * 1.02, .3, .55, .1, .6, .1, '#e8c33a');
    W(F, 1.2, .95, .62, .6, 1); for (const u of [-1.35, -.55, .25]) W(F, u, 2.15, .5, .62, 0); hqSign(P, 1.28, 2.16, fz + .05, 1.25);
    for (const u of [-.75, .1]) W(R, u, 2.15, .5, .62, 0); W(R, -.75, .95, .5, .6, 1); R.f(.62, .85, .06, .5, .34, .1, '#b8322a'); R.f(.62, .85, .12, .3, .05, .02, TR); for (const u of [-1.2, 0, 1.2]) { W(B, u, 2.15, .5, .62, 0); W(B, u, .95, .5, .6, 1); } for (const u of [-.6, .6]) { W(L, u, 2.15, .5, .62, 0); W(L, u, .95, .5, .6, 1); }
    /* roof: a siren on a post, an aerial, a hatch and a low sandbag nest */ const y = H + .12; cy(P, .04, .05, .7, '#5f666e', 1.2, y + .35, oz + .5); P.put(new THREE.CylinderGeometry(.2, .06, .26, 18).rotateZ(Math.PI / 2), '#d8362c', M4(1.36, y + .78, oz + .5)); P.put(new THREE.CylinderGeometry(.06, .2, .26, 18).rotateZ(Math.PI / 2), '#d8362c', M4(1.04, y + .78, oz + .5)); aerial(P, -1.5, y, oz - .5, 1.5); bx(P, .6, .3, .5, '#8a9298', .1, y + .15, oz - .55); const S = { put: (g, c, m) => P.put(g, c, new THREE.Matrix4().makeTranslation(0, y, 0).multiply(m)) }; sandbags(S, -.55, fz - .3, 4, 0, 2);
    sandbags(P, 1.35, fz + .42, 3, 0, 2); flag(P, -cw / 2 - .1, fz + .45, 3.0); };
const B1 = { ...BUILD };
const NEWB = {   /* owner, 24 Dec: Headquarters, the Scrapyard, the Camp, the Gym and the Floodlight */
  hq3: hqStation,
  scrapyard: (P, w, d) => {   // owner, 24 Dec ("maybe do other things for scrap other than car?"): no car; crushed metal cubes, a stack of tyres, a washing machine and a fridge, rusty barrels, pipes and roof sheets, and the teardown table in front
    P.put(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2).scale(w * .46, 1, d * .46), '#6e5a45', M4(0, .012, 0));
    /* bales from the crusher: dented blocks in old paint colours, strapped */
    [[-.72, .24, -.78, '#a8452e', .06], [-.2, .24, -.82, '#3f6e8a', -.08], [-.48, .7, -.8, '#c8a23a', .12]].forEach(([x, y, z, c, r], n) => { bx(P, .46, .44, .44, c, x, y, z, r); const dk = '#' + new THREE.Color(c).multiplyScalar(.72).getHexString(); const cols = [dk, c, dk, '#9aa0a6', dk, '#8a5a3a']; for (let q = 0; q < 4; q++) for (let i = 0; i < 9; i++) { const a = r + q * Math.PI / 2, u = (hash(i + q * 11, n + 4) - .5) * .32, k = .215 + hash(i, q) * .02; P.put(box(.09 + hash(i, n + q) * .17, .04 + hash(n + q, i) * .08, .04), cols[i % 6], M4(x + Math.cos(a) * u + Math.sin(a) * k, y + (hash(i + q, n + 9) - .5) * .36, z - Math.sin(a) * u + Math.cos(a) * k, a + (hash(i, q + 3) - .5) * .3, 0, (hash(i + q, n + 2) - .5) * 1.6)); }
      for (let i = 0; i < 6; i++) bx(P, .1 + hash(i, n) * .15, .04, .05 + hash(n, i) * .08, cols[(i + 2) % 6], x + (hash(i, n + 6) - .5) * .28, y + .21, z + (hash(i, n + 7) - .5) * .28, i, (hash(i, 8) - .5) * .3); for (const k of [-.13, .13]) bx(P, .03, .46, .46, '#3a3e42', x + k, y, z, r); });
    /* roof sheets leaning on the bales, a bundle of pipes */
    for (let i = 0; i < 3; i++) { const c = ['#8f9aa0', '#9a5a38', '#7d8a90'][i]; bx(P, .5, .95, .02, c, .2 + i * .1, .46, -.78 + i * .07, .1 * i, -.18, .06 * i); for (let k = -2; k < 3; k++) bx(P, .03, .95, .035, c, .2 + i * .1 + k * .1, .46, -.77 + i * .07, .1 * i, -.18, .06 * i); }
    for (const [x, y] of [[0, .07], [.13, .07], [.26, .07], [.065, .18], [.195, .18]]) { cy(P, .06, .06, .95, y > .1 ? '#b0703a' : '#8a9298', -1.02 + x, y, -.02, 0, Math.PI / 2); cy(P, .035, .035, .02, '#26282b', -1.02 + x, y, .46, 0, Math.PI / 2); }
    /* a stack of tyres, one more leaning on it */ for (let i = 0; i < 4; i++) tyreP(P, .85 + (hash(i, 3) - .5) * .06, .09 + i * .16, -.72 + (hash(i, 5) - .5) * .06); tyreP(P, .84, .27, -.38, .22);
    /* a washing machine, and a fridge on its back with the door off */
    { const x = -.42, z = -.12; bx(P, .42, .54, .4, '#e4e6e2', x, .29, z, .15); const m = (u, v, k) => M4(x + Math.cos(.15) * u + Math.sin(.15) * k, .29 + v, z - Math.sin(.15) * u + Math.cos(.15) * k, .15); P.put(box(.38, .08, .02), '#9ab0bc', m(0, .2, .2)); P.put(cyl(.13, .13, .03, 20).rotateX(Math.PI / 2), '#8a9298', m(0, -.04, .205)); P.put(cyl(.095, .095, .035, 20).rotateX(Math.PI / 2), '#26323a', m(0, -.04, .21)); P.put(cyl(.025, .025, .03, 10).rotateX(Math.PI / 2), '#3a3e42', m(.12, .2, .21)); }
    { const x = .3, z = -.2; bx(P, .86, .3, .42, '#7fa89a', x, .17, z, -.1); bx(P, .76, .03, .33, '#dfe8e4', x, .325, z, -.1); bx(P, .03, .02, .33, '#a9b8b2', x + .12, .345, z, -.1); bx(P, .03, .12, .03, '#c8ccd0', x - .4, .38, z + .12, -.1, .4); }
    drumP(P, .92, .16, '#9a4a2e'); drumP(P, .82, .72, '#3f6e8a', 1);
    /* the teardown table */ B1.scrapyard({ put: (g, c, m) => { const e = m.elements; if (e[13] > .3 && e[14] < .2 && e[12] > -.16) P.put(g, c, new THREE.Matrix4().compose(new THREE.Vector3(-.42, 0, .74), new THREE.Quaternion(), new THREE.Vector3(.84, .82, .8)).multiply(m)); }, win: () => 0 }, w, d); jerry(P, -.9, .82, .3); for (let i = 0; i < 9; i++) P.put(lump(.05 + hash(i, 2) * .05, i * 5, .35), ['#6a6f75', '#8a5a3a', '#9a6a4a'][i % 3], M4((hash(i, 3) - .5) * 1.9, .05, .1 + hash(i, 5) * .85, i)); },
  hq: (P, w, d) => {   // the Camp: the big tent is a real command tent now, with the same small table, crates and flag
    const x0 = -.35, z0 = -.55, tw = w * .66, td = d * .52, H = 1.95, S = shiftP(P, x0, z0); tentG(S, tw, td, '#c4ae84', { h: H, col2: '#b39c70' });
    for (const k of [-1, 1]) for (const j of [-1, 1]) guy(P, x0 + k * tw * .3, H * .4, z0 + j * td * .42, x0 + k * (tw * .5 + .22), z0 + j * td * .56);
    for (let i = 1; i < 5; i++) for (const k of [-1, 1]) P.put(box(.02, .035, td), '#9a8458', M4(x0 + k * tw * .5 * i / 5, H * (1 - i / 5) + .03, z0, 0, 0, -k * Math.atan2(H, tw / 2)));
    const Q = shiftP(P, 0, 0); const tx = 1.35, tz = 1.0; bx(Q, .6, .04, .4, '#8a6038', tx, .5, tz); for (const k of [-1, 1]) for (const j of [-1, 1]) bx(Q, .04, .5, .04, '#5a3b23', tx + k * .26, .25, tz + j * .16); bx(Q, .34, .01, .24, '#e8dcb8', tx - .08, .525, tz, .2); bx(Q, .14, .1, .1, '#3a3e42', tx + .18, .57, tz - .06); cy(Q, .005, .005, .3, '#3a3e42', tx + .22, .75, tz - .06);
    crates(P, -1.75, 1.35, 2); jerry(P, -1.15, 1.6, .3); flag(P, 1.95, -.9, 3.0); P.put(cyl(.16, .2, .1, 14), '#8c8478', M4(1.95, .05, -.9)); },
  gym: (P, w, d) => {   // the same gear on a pale boarded floor with a blue mat; plates and the bag in colour, so each thing can be told apart
    const RE = { '#3a3c40': '#c2a070', '#2a2c30': '#9a7a4e', '#2a2a2e': '#4b5058', '#22252a': '#3f6e8a', '#4a5058': '#8a9298', '#5d6570': '#a4acb2', '#7a1f1c': '#c83a32', '#232325': '#33363a' };
    B1.gym({ put: (g, c, m) => P.put(g, RE[c] || c, m), win: (g, m) => P.win(g, m) }, w, d); bx(P, w * .5, .012, d * .34, '#4f7f9a', -w * .16, .068, -d * .18); },
  floodlight: (P, w, d) => {   // bigger lamp heads with a pale lens and a hood, so it reads as a light by day too
    B1.floodlight(P, w, d); const H = 2.8; bx(P, .5, .06, .5, '#8a9298', 0, H + .06, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.sin(a), e = Math.cos(a); bx(P, .52, .4, .14, '#c8a23a', c * .36, H + .12, e * .36, a, .12); bx(P, .44, .32, .03, '#fbf4d2', c * .44, H + .11, e * .44, a, .12); for (const k of [-.11, .11]) bx(P, .02, .32, .035, '#a89a68', c * .445 + e * k, H + .11, e * .445 - c * k, a, .12); } },
};
{ const old = BUILD.hq3; BUILD.oldfort = (P, w, d) => { bPlain = true; try { old(P, w, d); } finally { bPlain = false; } }; }   /* the stone Fort stays in the raid camps (campB): an enemy camp must not show the player's own Headquarters */
if (LOOK2) Object.assign(BUILD, NEWB);
if (LOOK2) for (const k in BACKS) { const old = BUILD[k]; BUILD[k] = (P, w, d) => { old(P, w, d); BACKS[k](P, w, d); }; }
let tentScene = null;
const BGLB = { house: 'assets/buildings/ai3d/house/house_realtime.glb' }, glbB = {};   // V3D.3: Hunyuan models from export_prop3d.py (origin = footprint centre, door faces +Z = front-left); scaled to fill the footprint
const bGroups = new Map();
function buildingKey(b) { return [b.type, b.x, b.y, b.w, b.h, (b.rot | 0) & 3, b.burnt ? 1 : 0, b.wrecked ? 1 : 0].join(','); }
function syncDoors() {   /* 3D.28: the game's door point (where survivors enter) follows the door drawn on each 3D building */
  const def = (P2, w2, d2) => cabin(P2, w2 * .8, d2 * .75, '#8a4a2a', {});
  for (const [k, D] of Object.entries(G.DEFS)) {
    if (!D || D.door || glbB[k]) continue; const f = BUILD[k] || def, P = new Parts();
    try { f(P, D.w * T, D.h * T); } catch (e) { continue; }
    if (P.doorX !== undefined) D.door = [D.w / 2 + P.doorX / T, D.h - .35];
  }
}
/* a wreck keeps the building's real size: a piece that fell over the edge is pushed back inside the building's own squares, instead of the whole wreck being shrunk */
function keepIn(P, w, d) {
  const hw = w / 2 - .05, hd = d / 2 - .05; for (const c in P.p) for (const g of P.p[c]) { const b = pieceBox(g), lx = b.max.x - b.min.x, lz = b.max.z - b.min.z, kx = Math.min(1, 2 * hw / lx), kz = Math.min(1, 2 * hd / lz); if (kx < 1 || kz < 1) { g.scale(kx, 1, kz); g.computeBoundingBox(); }
    const q = g.boundingBox, dx = Math.max(0, -hw - q.min.x) - Math.max(0, q.max.x - hw), dz = Math.max(0, -hd - q.min.z) - Math.max(0, q.max.z - hd); if (dx || dz) g.translate(dx, 0, dz); }
}
function makeBuilding(b, stage = -1) {
  bRuin = b.burnt && LOOK2 ? (b.wrecked ? 1 : 2) : 0; bStage = stage; bRoof = '';
  try { return makeBuilding0(b); } finally { bRuin = 0; bStage = -1; }
}
function makeBuilding0(b) {
  const g = new THREE.Group(), odd = (b.rot | 0) & 1, w = (odd ? b.h : b.w) * T, d = (odd ? b.w : b.h) * T;
  if (false && b.type === 'medic' && tentScene) {   /* 3D.41: the old Hunyuan tent is retired; the Medical Tent is built from toon parts */
    const t = tentScene.clone(); const s = Math.min(w / 2.2, d / 2.4) * .95; t.scale.setScalar(s); g.add(t);
  } else if (glbB[b.type] && !bRuin && bStage < 0) {   /* (a ruin or a building site is put together from parts, which can be broken up; a loaded model can't) */
    const m = glbB[b.type], t = m.scene.clone(); t.scale.setScalar(Math.min(w / m.sx, d / m.sz) * .95); g.add(t);
  } else {
    const P = new Parts(); (BUILD[b.type] || ((P2, w2, d2) => cabin(P2, w2 * .8, d2 * .75, '#8a4a2a', {})))(P, w, d); if (bRuin) { ruinParts(P, w, d); keepIn(P, w, d); } else if (bStage >= 0) stageParts(P); P.build(g, .028);
    if (LOOK2 && b.type === 'turbine' && !bRuin && bStage < 0) { const R = new Parts(), rg = new THREE.Group(); turbineRotor(R, 0, 0, 0); R.build(rg, .02); rg.position.set(0, 3.9, .3); rg.userData.a0 = Math.random() * 6; g.add(rg); g.userData.rotor = rg; }   /* owner 19 Dec: "For the Wind Turbine, it should be swinging" */
    if (LOOK2) { const bb = new THREE.Box3().setFromObject(g), k = Math.min(1, (w / 2) / Math.max(-bb.min.x, bb.max.x), (d / 2) / Math.max(-bb.min.z, bb.max.z), g.userData.rotor ? Math.min(w, d) / 2 / 1.56 : 1); if (k < .995) g.scale.setScalar(k); }   /* owner 19 Dec ("they are still within the tile set correct?"): nothing hangs over its own tiles; a model that would is scaled down to fit */
  }
  if (b.type === 'fuelburn' && !b.burnt) ovenLit(g);
  if (b.burnt && !bRuin) g.traverse((o) => { if (o.isMesh && !o.userData.hull && o.material.color) { o.material = o.material.clone(); o.material.color.multiplyScalar(b.wrecked ? .55 : .35); } });
  g.position.set((b.x + b.w / 2) * T, 0, (b.y + b.h / 2) * T); g.rotation.y = ((b.rot | 0) & 3) * Math.PI / 2;   // V3D.15: four entrance directions
  return g;
}
/* the furnace of a Fuel Still (G.S.oven, src/game/10l-cleanup.js): while bodies burn, flames behind the door, smoke from the chimney and a wrapped body on the
   tray; a glow behind the door as long as the still runs on their fat */
function ovenLit(g) {
  const P = new Parts(), on = new THREE.Group(), glow = new THREE.Mesh(box(.56, .4, .02), winMat); wrapP(P, 1.2, .52, .66, -Math.PI / 2); P.build(on, .02); glow.position.set(1.2, .55, .125);
  const f = fire2(1.2, .3, .16, .42, { embers: 5 }), s = fire2(1.5, 1.75, -.9, .75, { light: false, embers: 1 }); f.userData.f2.lk = .5; s.userData.f2.lvl = 0; s.userData.f2.smk = 2; on.add(f, s); on.visible = glow.visible = false; g.add(on, glow); g.userData.oven = { on, glow }; nrmSkipT = 0;
}
function syncOvens() { const S = G.S, lit = !!S.oven && G.tick() < S.oven.until, B = S.burn;
  for (const [b, v] of bGroups) { const o = v.g.userData.oven; if (!o) continue; const here = !!B && !!B.st && B.x >= b.x && B.x < b.x + b.w && B.y >= b.y && B.y < b.y + b.h; o.on.visible = lit && here; o.glow.visible = o.on.visible || S.fat > 0; } }
function syncBuildings() {
  let changed = false; const seen = new Set();
  for (const b of G.world.buildings) {
    seen.add(b); const k = buildingKey(b), cur = bGroups.get(b);
    if (cur && cur.key === k) continue;
    if (cur) { scene.remove(cur.g); if (cur.lit) scene.remove(cur.lit); freeTree(cur.g); }
    const g = makeBuilding(b); scene.add(g); let lit = null; try { if (!b.burnt) { lit = doorLight(b); scene.add(lit); } } catch (e) { lit = null; }
    bGroups.set(b, { g, key: k, lit }); changed = true;
  }
  for (const [b, v] of bGroups) if (!seen.has(b)) { scene.remove(v.g); if (v.lit) scene.remove(v.lit); freeTree(v.g); bGroups.delete(b); changed = true; }
  for (const [b, v] of bGroups) { const bx = (b.x + b.w / 2) * T, bz = (b.y + b.h / 2) * T; if (b.hitT > 0) { b.hitT--; v.g.position.set(bx + Math.sin(b.hitT * 2.3) * .06 * b.hitT / 12, 0, bz + Math.cos(b.hitT * 1.7) * .04 * b.hitT / 12); } else if (v.g.position.x !== bx) v.g.position.set(bx, 0, bz); }   // V3D.17: a hit building shudders
  return changed;
}

// ---------------------------------------------------------------- construction sites (V3D.12): the building rises out of
// the ground inside wooden scaffolding on a dug plot with a plank stack; dust and wood chips fly at each hammer beat
const siteMeshes = new Map();
function makeSite(st, upg) {
  const W = st.w * T, D = st.h * T, cx = (st.x + st.w / 2) * T, cz = (st.y + st.h / 2) * T, g = new THREE.Group(), wood = toon('#b98a56'), dark = toon('#8a5f36');
  const plot = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), toon('#9c7444')); plot.position.y = .015; plot.receiveShadow = true; g.add(plot);
  const pole = new THREE.CylinderGeometry(.045, .05, 2.3, 6).translate(0, 1.15, 0), H = 2.3;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const m = new THREE.Mesh(pole, wood); m.position.set(sx * (W / 2 - .08), 0, sz * (D / 2 - .08)); m.castShadow = true; g.add(m); addHull(m, .018); }
  for (const y of [.85, 1.7]) for (const [len, rx, px, pz] of [[W - .06, 0, 0, -D / 2 + .08], [W - .06, 0, 0, D / 2 - .08], [D - .06, 1, -W / 2 + .08, 0], [D - .06, 1, W / 2 - .08, 0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(len, .07, .09), y > 1 ? wood : dark); b.position.set(px, y, pz); if (rx) b.rotation.y = Math.PI / 2; b.castShadow = true; g.add(b); addHull(b, .015); }
  const diag = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(W, .85) - .1, .05, .06), dark); diag.position.set(0, .43, D / 2 - .08); diag.rotation.z = Math.atan2(.85, W); g.add(diag);
  for (let i = 0; i < 3; i++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(.9, .07, .22), i % 2 ? dark : wood); pl.position.set(W / 2 - .62, .04 + i * .075, D / 2 - .3 - i * .03);   /* on the plot, not beside it (owner, 24 Dec: "are all the building still within the grid?") */ pl.rotation.y = .2 * i; pl.castShadow = true; g.add(pl); addHull(pl, .012); }
  g.position.set(cx, 0, cz); scene.add(g);
  if (upg) { plot.visible = false; return { g, model: null, next: 0, upg: true }; }   // V3D.23: an upgrade gets scaffolding round the working building
  const model = makeBuilding(st, 0); scene.add(model);
  return { g, model, next: 0 };
}
const confetti = [], CONF_COL = [0xffd45c, 0xff8a5c, 0x9be2ff, 0xffb0d0, 0x8fe07a, 0xfff6c2];
function syncSites(dt) {
  const seen = new Set(), ready = G.jobReady || (() => true);
  const jobs = [...(G.S.sites || []).map((st) => [st, st, false]), ...G.world.buildings.filter((b) => b.upg).map((b) => [b.upg, b, true])];
  for (const [j, at, upg] of jobs) {
    seen.add(j); let e = siteMeshes.get(j); if (!e) { e = makeSite(at, upg); siteMeshes.set(j, e); }
    const on = ready(j), k = on ? 1 - j.cons / j.dur : 0; if (e.model) {   /* owner 24 Dec ("building going up in stage is good"): footings, part walls, full walls, roof, instead of the finished model rising out of the ground */ const q = Math.min(3, Math.floor(k * 4)); if (q !== (e.q || 0)) { e.q = q; scene.remove(e.model); freeTree(e.model); e.model = makeBuilding(at, q); scene.add(e.model); nrmSkipT = 0; } }
    e.next -= dt; if (on && e.next <= 0) { e.next = .5 + Math.random() * .3; fxWork(at); }
  }
  for (const [st, e] of siteMeshes) if (!seen.has(st)) { scene.remove(e.g); if (e.model) scene.remove(e.model); siteMeshes.delete(st); }
  // V3D.23 completion confetti: paper bits shoot up and flutter down, and dust rolls out from its foot
  { const X = window.ZH_BOOMS; while (X && X.length) { const b = X.shift(); fxBoom(b.x * T, b.y * T, b.r * T * .55, b.burn); } }   /* 3D.104 explosions */
  const B = window.ZH_BURSTS; while (B && B.length) { const b = B.shift(), x = b.x * T, z = b.y * T;
    for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.11, .07), new THREE.MeshBasicMaterial({ color: CONF_COL[i % CONF_COL.length], side: THREE.DoubleSide, transparent: true })); m.position.set(x, 1.2, z); scene.add(m);
      const a = Math.random() * 6.283, sp = 1.2 + Math.random() * 2.2; confetti.push({ m, v: new THREE.Vector3(Math.cos(a) * sp, 4 + Math.random() * 3, Math.sin(a) * sp), r: new THREE.Vector3(Math.random() * 9, Math.random() * 9, 0), t: 0 }); }
    { const q = G.world.buildings.find((o) => b.x >= o.x && b.x <= o.x + o.w && b.y >= o.y && b.y <= o.y + o.h); fxDone(x, z, (q ? q.w : 1) * T, (q ? q.h : 1) * T); } }
  for (let i = confetti.length - 1; i >= 0; i--) { const c = confetti[i]; c.t += dt;
    { c.v.y -= 9 * dt; c.v.multiplyScalar(c.v.y < 0 ? .94 : 1); if (c.v.y < -1.6) c.v.y = -1.6; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.r.x * dt; c.m.rotation.y += c.r.y * dt; if (c.m.position.y < .03) { c.m.position.y = .03; c.v.set(0, 0, 0); } c.m.material.opacity = Math.max(0, Math.min(1, (3.2 - c.t) * 1.5)); }
    if (c.t > 3.2) { scene.remove(c.m); c.m.material.dispose(); c.m.geometry.dispose(); confetti.splice(i, 1); } }
}

// ---------------------------------------------------------------- characters
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const parse = (buf) => new Promise((ok, bad) => loader.parse(buf, '', ok, bad));
const LP = { started: 0, done: 0 };   /* 3D.250 bug A13: model files started and finished, for the loading screen */
const PRE = new Map();   /* files the start asks for all at once, picked up in order below (they used to be asked for one after another) */
const early = (url) => { const p = load(url); p.catch(() => {}); PRE.set(url, p); };
async function load(url) { const p = PRE.get(url); if (p) { PRE.delete(url); return p; } LP.started++; try { return texCap(await load0(url)); } finally { LP.done++; } }
/* 3D.595 (owner, 20 Dec: "I can't run the level 20 test town also": iOS killed the page, "A problem repeatedly occurred"): every outfit, head and armour
   model carries its own 2048 x 2048 colour picture, and a level 20 town shows about 18 of them: some 77 million pixels, about 400 MB of graphics memory
   with mipmaps, more than an iPhone lets one page have. On a touch screen each picture is redrawn at 1024 x 1024 (a quarter of the memory; the
   characters are a few hundred pixels tall on a phone, so nothing is lost). A computer keeps 2048. ?tex=full keeps them too. */
const TEX_CAP = /[?&]tex=full/.test(location.search) || !(window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 0 : 1024, texDone = new WeakMap();   /* (weak: the full-size picture and an unused small one can go) */
function texCap(g) { if (!TEX_CAP || !g || !g.scene) return g;
  g.scene.traverse((o) => { if (!o.isMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m) continue;
    for (const k of ['map', 'normalMap', 'emissiveMap', 'roughnessMap', 'metalnessMap', 'aoMap']) { const t = m[k], im = t && t.image; if (!im || !(im.width > TEX_CAP || im.height > TEX_CAP)) continue;
      let c = texDone.get(im); if (!c) { const f = TEX_CAP / Math.max(im.width, im.height); c = document.createElement('canvas'); c.width = Math.round(im.width * f); c.height = Math.round(im.height * f); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); texDone.set(im, c); if (im.close) try { im.close(); } catch (e) { /* */ } }
      t.image = c; t.needsUpdate = true; } } });
  return g; }
async function load0(url) {   // hosts that can't serve .glb get a base64 copy next to it (<name>.glb.txt)
  if (!window.ZH_GLB_TXT) return new Promise((ok, bad) => loader.load(url, ok, undefined, bad));
  const t = await (await fetch(url + '.txt')).text(), bin = atob(t.trim()), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return parse(u.buffer);
}
async function applySwingFix(models) {   /* corrected right-arm keys for melee_swing_a/c/d, from assets/characters/ai3d_v2/swing_fix.json (tools/art/outfit/swingfix.py); every survivor and outfit shares these clips */
  try {
    const fx = await (await fetch('assets/characters/ai3d_v2/swing_fix.json')).json(); window.ZH_SWINGFIX = { applied: 0, skipped: 0 };
    for (const [src, key] of models) { if (!src || !src.animations || !fx.tracks[key]) continue;
      for (const [cn, bones] of Object.entries(fx.tracks[key])) { const clip = src.animations.find((c) => c.name === cn); if (!clip) { console.warn('swing fix: no clip', key, cn); continue; }
        for (const [bn, kf] of Object.entries(bones)) { const want = THREE.PropertyBinding.sanitizeNodeName(bn) + '.quaternion', tr = clip.tracks.find((t) => t.name === want);
          if (!tr || tr.times.length !== kf.times.length || tr.values.length !== kf.quats.length * 4 || kf.times.some((t, i) => Math.abs(t - tr.times[i]) > 1e-4)) { window.ZH_SWINGFIX.skipped++; console.warn('swing fix: skipped', key, cn, bn); continue; }
          (window.ZH_SWINGFIX.orig = window.ZH_SWINGFIX.orig || {})[key + '|' + cn + '|' + bn] = { tr, o: tr.values.slice(), n: Float32Array.from(kf.quats.flat()) }; tr.values.set(kf.quats.flat()); window.ZH_SWINGFIX.applied++; } } }
  } catch (e) { console.warn('swing fix', e); }
}
/* 3D.535 (owner, 15 Dec: "whats with the imbalance should also?"): the survivors' shoulders were uneven (left up to 3.5 cm below the right in the idle-type clips: the chest is rolled 7 degrees).
   assets/characters/ai3d_v2/shoulder_fix.json (tools/art/outfit/shoulderfix.py) has, per clip and chest key, the roll that levels them. chest' = Rz(roll) * chest; the neck (and, in "keep" clips, both upper arms) keep their own world
   orientation: child' = chest'^-1 * chest * child, then a small constant turn of both upper arms (armRoll) so the two arms hang equally far out. "follow" clips (the crate and the rifle sit on the chest) leave the arms to turn with it.
   Runs after the swing fix (that one only touches the right arm in the swing clips, which are not in this list). The tracks get new key lists (the child tracks the union with the chest's), so it must run before any Actor is built. */
async function applyShoulderFix(models) {
  try {
    const fx = await (await fetch('assets/characters/ai3d_v2/shoulder_fix.json')).json(); const S = window.ZH_SHOULDERFIX = { applied: 0, skipped: 0, orig: {} };
    const rz = (a) => new THREE.Quaternion(0, 0, Math.sin(a / 2), Math.cos(a / 2)), nm = (b) => THREE.PropertyBinding.sanitizeNodeName(b) + '.quaternion';
    for (const [src, key] of models) { if (!src || !src.animations || !fx.tracks[key]) continue;
      for (const [cn, f] of Object.entries(fx.tracks[key])) { const clip = src.animations.find((c) => c.name === cn); if (!clip) { console.warn('shoulder fix: no clip', key, cn); continue; }
        const tc = clip.tracks.find((t) => t.name === nm('chest')), kids = ['neck', ...(f.arms === 'keep' ? ['upperarm.L', 'upperarm.R'] : [])].map((b) => [b, clip.tracks.find((t) => t.name === nm(b))]);
        if (!tc || tc.times.length !== f.times.length || tc.values.length !== f.roll.length * 4 || tc.times.some((t, i) => Math.abs(t - f.times[i]) > 1e-4) || kids.some(([, t]) => !t)) { S.skipped++; console.warn('shoulder fix: skipped', key, cn); continue; }
        const itp = tc.createInterpolant(), c0 = (t) => { const r = itp.evaluate(t); return new THREE.Quaternion(r[0], r[1], r[2], r[3]); };
        const roll = (t) => { const T = f.times, n = T.length; if (t <= T[0]) return f.roll[0]; if (t >= T[n - 1]) return f.roll[n - 1]; let i = 0; while (T[i + 1] < t) i++; return f.roll[i] + (f.roll[i + 1] - f.roll[i]) * (t - T[i]) / (T[i + 1] - T[i]); };
        const newC = (t) => rz(roll(t)).multiply(c0(t)), keep = (t) => newC(t).invert().multiply(c0(t)), ar = f.armRoll || 0;
        const nv = new Float32Array(tc.values.length); for (let i = 0; i < tc.times.length; i++) { const q = newC(tc.times[i]); nv[i * 4] = q.x; nv[i * 4 + 1] = q.y; nv[i * 4 + 2] = q.z; nv[i * 4 + 3] = q.w; }
        S.orig[key + '|' + cn + '|chest'] = { tr: tc, t0: tc.times, v0: tc.values, t1: tc.times, v1: nv };
        for (const [bn, tr] of kids) { const ci = tr.createInterpolant(), U = [...new Set([...tr.times, ...tc.times].map((x) => Math.round(x * 1e5) / 1e5))].sort((a, b) => a - b), out = new Float32Array(U.length * 4), arm = bn !== 'neck';
          for (let i = 0; i < U.length; i++) { const r = ci.evaluate(U[i]); let q = keep(U[i]).multiply(new THREE.Quaternion(r[0], r[1], r[2], r[3])); if (arm && ar) q = rz(ar).multiply(q); out[i * 4] = q.x; out[i * 4 + 1] = q.y; out[i * 4 + 2] = q.z; out[i * 4 + 3] = q.w; }
          S.orig[key + '|' + cn + '|' + bn] = { tr, t0: tr.times, v0: tr.values, t1: Float32Array.from(U), v1: out }; }
        for (const v of Object.values(S.orig)) if (v.tr === tc || kids.some(([, t]) => t === v.tr)) { v.tr.times = v.t1; v.tr.values = v.v1; } S.applied++; } }
  } catch (e) { console.warn('shoulder fix', e); }
}
/* 25 Dec (owner, after playing the opening: "Also there is still the head tiling issues"): the shoulder fix above levelled the shoulders but kept the neck's own lean, so the
   head still tipped up to 13 degrees to the side standing still and stayed about 8 degrees over all through a run; sitting by a fire, everybody looked up at the sky.
   headLevel takes most of the sideways lean out of the head (HEAD_LEAN of it stays, so it is not stiff) and turns a sitting face down to the fire. It works on the
   head bone's own keys, for every survivor and outfit, whatever the clip's chest and neck do; it must run after the shoulder fix and before any Actor is built. */
const HEAD_LEAN = .2, HEAD_LOW = { sit: .3, sit_f: .3 }, HEAD_CLIPS = /^(idle|talk|wave|sit|sit_f|eat|walk|walk_f|run|jog|limp_walk|carry_idle|carry_walk|(melee|gun|melee2h|spear)_hold_(idle|walk|jog))$/;
function headLevel(srcs) {
  const S = window.ZH_HEADLEVEL = { applied: 0, was: {}, now: {} }, Q = () => new THREE.Quaternion(), X = new THREE.Vector3(), Z = new THREE.Vector3(), E = new THREE.Euler();
  for (const [src, key] of srcs) { if (!src || !src.animations) continue; let head = null; src.scene.traverse((n) => { if (n.isBone && n.name === 'head') head = n; }); if (!head) continue;
    const up = []; for (let n = head.parent; n && n !== src.scene; n = n.parent) up.unshift(n); const r0 = Q(); for (const n of up) r0.multiply(n.quaternion); r0.multiply(head.quaternion); const ri = r0.clone().invert();   /* the head as it stands at rest: straight */
    for (const clip of src.animations) { if (!HEAD_CLIPS.test(clip.name)) continue; const tk = (n) => clip.tracks.find((t) => t.name === n.name + '.quaternion'), th = tk(head); if (!th) continue;
      const ch = up.map((n) => { const t = tk(n); return t ? t.createInterpolant() : n.quaternion.clone(); }), ih = th.createInterpolant(), U = [...new Set([th, ...up.map(tk)].filter(Boolean).flatMap((t) => [...t.times]).map((x) => Math.round(x * 1e4) / 1e4))].sort((a, b) => a - b), out = new Float32Array(U.length * 4), low = HEAD_LOW[clip.name] || 0; let w0 = 0, w1 = 0;
      const last = Q(); for (let i = 0; i < U.length; i++) { const P = Q(), q = Q(); for (const c of ch) P.multiply(c.isQuaternion ? c : q.fromArray(c.evaluate(U[i]))); const W = P.clone().multiply(q.fromArray(ih.evaluate(U[i]))), d = W.multiply(ri);   /* d: how the head is turned from standing straight, in the figure's own space */
        E.setFromQuaternion(d, 'YXZ'); w0 = Math.max(w0, Math.abs(E.z)); E.z *= HEAD_LEAN; E.x += low; w1 = Math.max(w1, Math.abs(E.z)); const L = P.invert().multiply(Q().setFromEuler(E)).multiply(r0); if (i && L.dot(last) < 0) L.set(-L.x, -L.y, -L.z, -L.w); last.copy(L); L.toArray(out, i * 4); }
      th.times = Float32Array.from(U); th.values = out; S.applied++; S.was[key + '|' + clip.name] = Math.round(w0 * 573) / 10; S.now[key + '|' + clip.name] = Math.round(w1 * 573) / 10; } }
}
let MALE = null, LITE = null, ZMALE = null;   /* 3D.107 ZMALE: the V-pose male, kept for reskinned zombies (their textures fit its UVs) */
const JOB_SHIRT = { Mechanic: '#3f5f7f', Civilian: null, Farmer: '#6f8a3a', Medic: '#8fc4d8', Engineer: '#d9822e', Cook: '#f2eadb', Scavenger: '#8a6a48', Guard: '#5d6b44', 'Police Officer': '#2f4a7a', SWAT: '#2a2f36', Raider: '#7a2e28', Trader: '#6b4f8c' };
const JOB_PANTS = { Guard: '#4a5236', 'Police Officer': '#1f2a44', SWAT: '#1d2126', Raider: '#3a2a22', Cook: '#3a3a3a', Trader: '#3b3346' };
const ZTINT = { walker: [.62, .86, .55], runner: [.75, .8, .5], crawler: [.6, .7, .55], bloated: [.7, .85, .45], spitter: [.8, .9, .4], brute: [.55, .7, .5], boss: [.7, .5, .8] };
const ZSC = { bloated: 1.18, brute: 1.32, crawler: 1, boss: 1.6, alpha: 1.75, screamer: 1, riot: 1, dog: 1.15,
  walker: 1.156,   /* 3D.185 owner: the same height as a survivor (the Walker models are 1.0 tall, a survivor 1.156) */
  leaper: 1.2,   /* 3D.453 its model's own size (ZMODEL.leaper.sc): taller than a survivor */
  lasher: 1.6 };   /* 3D.185 owner: its chest where the top of a survivor's head is (chest 0.72 up the model) */
function toonScene(root, map, clean = false) {   // clean (the #v2 models): mipmapped texture and no hull outline (it poked through the AI mesh as dark specks)
  root.traverse((o) => {
    if (!o.isMesh || o.userData.hull) return;
    const m = o.material; const tex = map || m.map || null;
    if (tex) { tex.colorSpace = THREE.SRGBColorSpace; if (clean) { tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4; tex.needsUpdate = true; } else { tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; } }
    o.material = new THREE.MeshToonMaterial({ color: m.color, map: tex, gradientMap: grad });
    o.castShadow = false; o.receiveShadow = true;
    if (o.isSkinnedMesh) { o.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .6, 0), 1.2); }
  });
  if (clean) return;
  const ms = []; root.traverse((o) => { if (o.isMesh && !o.userData.hull) ms.push(o); }); for (const o of ms) addHull(o, o.isSkinnedMesh ? .022 : .018);
}
function recolor(img, shirt, pants) {   // the flat-colour body texture: shirt pixels are exactly (240,240,240), trousers two blues
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data, S = shirt && new THREE.Color(shirt), Pn = pants && new THREE.Color(pants);
  for (let i = 0; i < a.length; i += 4) {
    const r = a[i], gg = a[i + 1], b = a[i + 2];
    if (S && Math.abs(r - 240) < 5 && Math.abs(gg - 240) < 5 && Math.abs(b - 240) < 5) { a[i] = S.r * 255; a[i + 1] = S.g * 255; a[i + 2] = S.b * 255; }
    else if (Pn && ((Math.abs(r - 21) < 6 && Math.abs(gg - 51) < 6 && Math.abs(b - 85) < 6) || (Math.abs(r - 57) < 6 && Math.abs(gg - 75) < 6 && Math.abs(b - 112) < 6))) { const k = r < 40 ? .8 : 1.1; a[i] = Math.min(255, Pn.r * 255 * k); a[i + 1] = Math.min(255, Pn.g * 255 * k); a[i + 2] = Math.min(255, Pn.b * 255 * k); }
  }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
// facial expressions: the GLB texture has the neutral face; <model>_face_<expr>.webp are the same texture with another
// face painted on (tools/art/b3d/facepaint.py). Each clip shows one of them.
const EXPR_OF_CLIP = { punch: 'angry', melee_swing_a: 'angry', melee_swing_b: 'angry', melee_swing_c: 'angry', gun_fire: 'angry', pistol_fire: 'angry',
  hurt: 'hurt', melee_hold_hurt: 'hurt', gun_hold_hurt: 'hurt', collapse: 'ko', fall_front: 'ko', fall_side: 'ko', fall_spin: 'ko', fall_back: 'ko', cheer: 'happy' };
// The faces ship as face-only overlays (<model>_face_<expr>.png, transparent elsewhere) laid over the outfit's texture
// in the shader, so every job shares one small texture per expression (full recoloured copies ran phones out of memory).
const FACE_OVL = {};       // expr -> THREE.Texture
function imgTex(img) { const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
const jobTex = {}, jobMats = {};
const charMats = [];   // characters glow faintly from their own texture at night (lit by their lamps), so they don't turn to silhouettes
function nightLit(m, k) { m.emissiveMap = m.map; m.emissive = new THREE.Color(0, 0, 0); m.userData.nightGlow = k; charMats.push(m); if (glowNow > 0) m.emissive.setScalar(k * glowNow); return m; }
function jobBase(job) {
  if (jobTex[job]) return jobTex[job]; const img = MALE.bodyImage;
  return (jobTex[job] = img && (JOB_SHIRT[job] || JOB_PANTS[job]) ? recolor(img, JOB_SHIRT[job], JOB_PANTS[job]) : MALE.body.material.map);
}
// V3D.15 looks: skin tone and hair colour recoloured in the shader (the texture stays shared). Skin and hair are found by
// colour: skin by its chromaticity, hair as dark brown (the darker eyes are left alone). Multipliers keep the shading.
const lin = (h) => new THREE.Color(h);   // THREE.Color stores linear values
const SKIN_REF = lin('#fac39f'), HAIR_REF = lin('#34251f');
const SKINS = ['#fac9a8', '#e0ac82', '#c68c64', '#966446', '#69462f'], HAIRS = ['#34251f', '#1c1818', '#78341e', '#c4964f', '#82807c'];
const mulOf = (h, ref) => { const c = lin(h); return new THREE.Vector3(c.r / ref.r, c.g / ref.g, c.b / ref.b); };
const SKIN_MUL = SKINS.map((h) => mulOf(h, SKIN_REF)), HAIR_MUL = HAIRS.map((h) => mulOf(h, HAIR_REF));
const SN = (() => { const t = SKIN_REF.r + SKIN_REF.g + SKIN_REF.b; return [SKIN_REF.r / t, SKIN_REF.g / t, SKIN_REF.b / t].map((v) => v.toFixed(4)).join(', '); })();
const LOOK_GLSL = `{ vec3 c = diffuseColor.rgb; vec3 n = c / max(1e-4, c.r + c.g + c.b); float lum = dot(c, vec3(.3, .59, .11)); vec3 sn = vec3(${SN});
    float isSkin = (1. - smoothstep(.022, .04, distance(n, sn))) * smoothstep(.12, .2, lum);
    float isHair = (1. - smoothstep(.06, .11, distance(n, sn))) * smoothstep(.011, .016, lum) * (1. - smoothstep(.07, .1, lum));
    diffuseColor.rgb = mix(c, min(c * skinMul, vec3(1.)), isSkin); diffuseColor.rgb = mix(diffuseColor.rgb, min(c * hairMul, vec3(1.)), isHair); }`;
const CHAR_V2 = (() => {   // #v2 turns the new survivor on and remembers it; #v1 turns it off
  /* 3D.27: the simple 1:6 survivor is now the default for everyone (it used to need #v2 on each device, so a fresh browser showed the old chibi one). #v1 or ?char=v1 brings the old one back for testing. */
  try { if (location.hash === '#v1') localStorage.setItem('zh_char', 'v1'); if (location.hash === '#v2') localStorage.removeItem('zh_char'); } catch (e) {}
  let ls = false; try { ls = localStorage.getItem('zh_char') === 'v1'; } catch (e) {}
  return !(new URLSearchParams(location.search).get('char') === 'v1' || location.hash === '#v1' || ls); })();   // V3D.19 test: the new simple 1:6 survivor (Hunyuan) for everyone
let v2Mat = null; const v2MatF = { m: null };
let FEMALE3D = null, ZFEMALE = null;   /* 3D.124 FEMALE3D = the owner's original female survivor; ZFEMALE = the old female, kept for reskinned zombies (their skins fit its UVs) */
let _fem0 = null;   // V3D.19 test: the female survivor model (only with #v2)
function isFemale(s) { try { return !!(window.ZHChars && ZHChars.look(s).sex === 'f'); } catch (e) { return false; } }
function newPerson(s) {   // a survivor's 3D actor: with #v2 women get the female model, each model keeps its own texture
  if (MALE && MALE.v2 && FEMALE3D && isFemale(s)) { const m = (v2MatF.m ||= nightLit(new THREE.MeshToonMaterial({ map: FEMALE3D.body.material.map, gradientMap: grad }), .32)); const a = new Actor(FEMALE3D, m, false, () => m); founderHead(a, s); return a; }
  const a = new Actor(MALE, jobMaterial(s.job, 'neutral', lookOf(s)), false, (e) => jobMaterial(s.job, e, lookOf(s))); founderHead(a, s); return a;
}
function jobMaterial(job, expr = 'neutral', look = null) {
  if (MALE && MALE.v2) return (v2Mat ||= nightLit(new THREE.MeshToonMaterial({ map: MALE.body.material.map, gradientMap: grad }), .32));
  if (!FACE_OVL[expr]) expr = 'neutral';
  const sk = look ? look.sk % SKINS.length : 0, hr = look ? look.hr % HAIRS.length : 0, key = job + '|' + expr + '|' + sk + hr; if (jobMats[key]) return jobMats[key];
  const m = new THREE.MeshToonMaterial({ map: jobBase(job), gradientMap: grad }), ovl = expr !== 'neutral' && FACE_OVL[expr];
  m.onBeforeCompile = (sh) => { sh.uniforms.skinMul = { value: SKIN_MUL[sk] }; sh.uniforms.hairMul = { value: HAIR_MUL[hr] }; if (ovl) sh.uniforms.faceMap = { value: ovl };
    sh.fragmentShader = 'uniform vec3 skinMul; uniform vec3 hairMul;\n' + (ovl ? 'uniform sampler2D faceMap;\n' : '') + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + LOOK_GLSL + (ovl ? '\n{ vec4 fo = texture2D(faceMap, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb, fo.rgb, fo.a); }' : '')); };
  m.customProgramCacheKey = () => (ovl ? 'face+look' : 'look');
  return (jobMats[key] = nightLit(m, .32));
}
function lookOf(s) { if (!s.look3) { const r = Math.imul(s.id || 1, 2654435761) >>> 0; s.look3 = { sk: r % SKINS.length, hr: (r >>> 8) % HAIRS.length }; } return s.look3; }
// zombie skins (tools/art/b3d/zombie_tex.py): grey-green skin, milky eyes, four dirty bloody outfits. Each zombie
// picks one at random; a few types keep a light tint on top so they still read apart.
const ZSKIN_TINT = { spitter: [.88, 1, .72], bloated: [.95, 1, .85], boss: [.85, .7, .95], brute: [.9, .9, .9], screamer: [1, .96, 1], burnt: [.42, .34, .3], riot: [.82, .86, .95], alpha: [1, .58, .52] };   /* 3D.32 new types */
const ZALIAS = { alpha: 'brute', screamer: 'walker', burnt: 'walker', stalker: 'runner', lasher: 'runner', rotbomb: 'bloated' };   /* 3D.80 fallbacks if a new model fails to load */
const zMats = {};
// V3D.20 (#v2): zombies wear the new male / female bodies with zombie skins (tools/art/b3d/zombie_tex_v2.py)
function v2Tex(img) { const t = imgTex(img); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
// V3D.21: each zombie type gets its own Hunyuan model when there is one (ZMODEL); the rest wear reskinned survivor bodies
/* 3D.147 strides re-measured from the current models: planted-foot speed at timeScale 1, model size, walks x.91 / runs x1 to match the survivor table */
const ZMODEL = { walker: { url: 'assets/characters/ai3d_v2/zombie_walker.glb', stride: { zombie_walk: 0.413, zombie_run: 1.049 } },
  runner: { url: 'assets/characters/ai3d_v2/zombie_runner.glb', stride: { zombie_walk: 0.469, zombie_run: 1.197 } },
  brute: { url: 'assets/characters/ai3d_v2/zombie_brute.glb', stride: { zombie_walk: 0.398, zombie_run: 1.059 } },
  bloated: { url: 'assets/characters/ai3d_v2/zombie_bloated.glb', stride: { bloated_walk: 0.232 } },
  crawler: { url: 'assets/characters/ai3d_v2/zombie_crawler.glb', stride: { crawl: .24 }, crawl: true },
  spitter: { url: 'assets/characters/ai3d_v2/zombie_spitter.glb', stride: { zombie_walk: 0.469, zombie_run: 1.211 } },
  sporehead: { url: 'assets/characters/ai3d_v2/zombie_sporehead.glb', stride: { zombie_walk: 0.374, zombie_run: 0.991 } },
  screamer: { url: 'assets/characters/ai3d_v2/zombie_screamer.glb', stride: { zombie_walk: 0.365, zombie_run: 1.018 } },
  riot: { url: 'assets/characters/ai3d_v2/zombie_riot.glb', stride: { zombie_walk: 0.489, zombie_run: 1.241 } },
  lasher: { url: 'assets/characters/ai3d_v2/zombie_lasher.glb', stride: { creepy_walk: 0.412, walk: 1.389, naruto_run: 2.576, zombie_walk: 0.635, zombie_run: 1.752 }, human: true, walkClip: 'creepy_walk', runClip: 'naruto_run' },   /* 3D.82 owner: ninja run; 3D.84 creepy walk */   /* 3D.80 the user's gaunt model */
  rotbomb: { url: 'assets/characters/ai3d_v2/zombie_rotbomb.glb', stride: { zombie_walk: 0.26, zombie_run: 0.666 } },   /* 3D.80 the user's clown */
  stalker: { url: 'assets/characters/ai3d_v2/zombie_stalker.glb', stride: { walk: 0.895, heavy_walk: 0.633, run: 1.536, heavy_run: 1.186, zombie_walk: 0.353, zombie_run: 1.049 }, human: true, walkClip: 'heavy_walk', runClip: 'heavy_run', atkClip: 'haymaker_kick' },   /* 3D.87 owner: heavy walk (small arm swing), hulk smash; 3D.88 fingers bone: fists in the haymaker, palm-to-palm smash */   /* 3D.82 owner: walks and runs like a human, wide slow haymaker */   /* 3D.86 new Stalker model from the owner's Gemini sheet (no coat), 1.5x scale in BOSS_KINDS */
  dog: { url: 'assets/characters/ai3d_v2/zombie_dog.glb', stride: { zombie_walk: .3, zombie_run: .62 }, dog: true },
  /* 3D.126 the owner's new zombie set: female / male variants, the Burnt, and a model each for the Alpha and the bosses */
  walker_f: { url: 'assets/characters/ai3d_v2/zombie_walker_f.glb', stride: { zombie_walk: 0.408, zombie_run: 1.073 }, kind: 'walker' },
  runner_f: { url: 'assets/characters/ai3d_v2/zombie_runner_f.glb', stride: { zombie_walk: 0.453, zombie_run: 1.293 }, kind: 'runner' },
  burnt: { url: 'assets/characters/ai3d_v2/zombie_burnt.glb', stride: { zombie_walk: 0.487, zombie_run: 1.265 } },
  burnt_f: { url: 'assets/characters/ai3d_v2/zombie_burnt_f.glb', stride: { zombie_walk: 0.489, zombie_run: 1.292 }, kind: 'burnt' },
  crawler_m: { url: 'assets/characters/ai3d_v2/zombie_crawler_m.glb', stride: { crawl: .24 }, crawl: true, kind: 'crawler' },
  alpha: { url: 'assets/characters/ai3d_v2/zombie_alpha.glb', stride: { zombie_walk: 0.428, zombie_run: 1.225 }, kind: 'brute' },
  queen: { url: 'assets/characters/ai3d_v2/zombie_queen.glb', stride: { bloated_walk: 0.157 }, kind: 'bloated' },
  butcher: { url: 'assets/characters/ai3d_v2/zombie_butcher.glb', stride: { zombie_walk: 0.276, zombie_run: 0.716 }, kind: 'brute' },
  mutant: { url: 'assets/characters/ai3d_v2/zombie_mutant.glb', stride: { zombie_walk: 0.481, zombie_run: 1.306 }, kind: 'mutant' },
  thrower: { url: 'assets/characters/ai3d_v2/zombie_thrower.glb', stride: { zombie_walk: 0.353, zombie_run: 0.92 }, atkClip: 'melee_swing_a' },
  /* 3D.182 the owner's 11 new models (16 Nov). Looks only for now: no zombie type uses them yet. A zombie with z.mk = one of these keys wears that model
     and keeps the behaviour of its own type (the Zombie test page lines them up). four: the Dog's four-legged rig (tools/art/b3d/ai_stag.py). */
  digger: { url: 'assets/characters/ai3d_v2/zombie_digger.glb', stride: { zombie_walk: 0.414, zombie_run: 1.096 } },
  lineman: { url: 'assets/characters/ai3d_v2/zombie_lineman.glb', stride: { zombie_walk: 0.434, zombie_run: 1.136 } },
  splitter: { url: 'assets/characters/ai3d_v2/zombie_splitter.glb', stride: { zombie_walk: 0.445, zombie_run: 1.203 } },
  bilespewer: { url: 'assets/characters/ai3d_v2/zombie_bilespewer.glb', stride: { zombie_walk: 0.455, zombie_run: 1.217 } },
  hazmat: { url: 'assets/characters/ai3d_v2/zombie_hazmat.glb', stride: { zombie_walk: 0.442, zombie_run: 1.163 } },
  leaper: { url: 'assets/characters/ai3d_v2/zombie_leaper.glb', stride: { zombie_walk: 0.556, zombie_run: 1.476 }, sc: 1.2 },   /* 3D.185 owner: taller. sc = the size a z.mk model is drawn at (1 if not given) */
  listener: { url: 'assets/characters/ai3d_v2/zombie_listener.glb', stride: { zombie_walk: 0.442, zombie_run: 1.18 } },
  nurse: { url: 'assets/characters/ai3d_v2/zombie_nurse.glb', stride: { zombie_walk: 0.567, zombie_run: 1.494 }, atkClip: 'nurse_scratch' },   /* 3D.548 her weak scratch */
  soldier_m: { url: 'assets/characters/ai3d_v2/zombie_soldier_m.glb', stride: { zombie_walk: 0.417, zombie_run: 1.104 } },
  soldier_f: { url: 'assets/characters/ai3d_v2/zombie_soldier_f.glb', stride: { zombie_walk: 0.444, zombie_run: 1.174 } },
  stag: { url: 'assets/characters/ai3d_v2/zombie_stag.glb', stride: { zombie_walk: .44, zombie_run: .9 }, four: true },
  gatling: { url: 'assets/characters/ai3d_v2/zombie_gatling.glb', stride: { walk: 1.111, gun_hold_walk: 1.026, run: 1.709 }, human: true, kind: 'gatling' } }, ZSRC = {};
const ZVAR = { walker: ['walker', 'walker_f'], runner: ['runner', 'runner_f'], burnt: ['burnt', 'burnt_f'], crawler: ['crawler', 'crawler_m'] };   /* a type's models; one is picked per zombie */
const ZBOSS = { stalker: 'stalker', mutant: 'mutant', bloater: 'queen', butcher: 'butcher', gatling: 'gatling' };   /* boss kind -> its model */
const ZFIRST = ['walker', 'walker_f', 'runner', 'runner_f', 'crawler', 'crawler_m'];   /* loaded at the start; every other type loads the first time one shows up */
const ZLOAD = {}, ZFAIL = {};
function zLoad(k) { const d = ZMODEL[k]; if (!d || ZSRC[k] || ZLOAD[k] || ZFAIL[k]) return ZLOAD[k] || null;
  return (ZLOAD[k] = load(d.url).then((g) => { g.scene.traverse((o) => { if (o.isSkinnedMesh && !g.body) g.body = o; }); toonScene(g.scene, null, true); g.stride = d.stride; g.v2 = true; g.crawl = !!d.crawl; g.human = !!d.human; g.runClip = d.runClip; g.walkClip = d.walkClip; g.atkClip = d.atkClip; g.kind = d.kind || k; g.zkey = k; zMoves(g); ZSRC[k] = g; }).catch((e) => { console.warn('zombie model', k, e); ZFAIL[k] = true; }).finally(() => { delete ZLOAD[k]; })); }
const zGat = (z) => false;   /* 3D.143 owner: the Gatling Boss is a zombie, not a Toll King. He is a boss kind now (BOSS_KINDS.gatling); the Toll Collector is a man in the Toll Kings' kit */
function zKeys(z) {   /* the models this zombie needs */
  if (z.mk && ZMODEL[z.mk]) return [z.mk];   /* 3D.182 a zombie told which model to wear */
  if (z.type === 'raider') return zGat(z) ? ['gatling'] : []; if (z.type === 'boss') return [ZBOSS[z.bk] || 'mutant'];
  return (ZVAR[z.type] || [z.type]).filter((k) => ZMODEL[k]); }
function zWaiting(z) { let w = raidLate(z); for (const k of zKeys(z)) if (!ZSRC[k] && !ZFAIL[k]) { zLoad(k); w = true; } return w; }   /* 3D.80 the user's dog (four-legged rig, tools/art/b3d/ai_dog.py) */   /* 3D.39 the user's riot zombie (helmet, pads and vest are part of the model) */   /* 3D.38 the user's screamer */   /* 3D.37 the user's sporehead */   /* 3D.35 the user's spitter */   /* 3D.34 the user's legless crawler: lies face down, pulls itself on its arms */
function zombieOwn(type, fem, mix) {   /* 3D.126 every zombie wears the owner's model for its type, in its own colours; fem picks the female / male variant */
  const keys = (ZVAR[type] || [type]).filter((k) => ZSRC[k]); for (const k of ZVAR[type] || [type]) if (!ZSRC[k]) zLoad(k);
  let k = keys.length ? keys[(Math.random() * keys.length) | 0] : null; if (keys.length > 1 && fem !== undefined) k = keys.find((q) => /_f$/.test(q) === !!fem) || k;
  const src = k ? ZSRC[k] : ZSRC[ZALIAS[type]]; if (!src) return null; const key = 'own|' + (k || 'alias|' + type);   /* 3D.179 bug A7: the stand-in model (a Runner for the Stalker, while its own file loads) saved its skin under the Stalker's name, so the real Stalker then wore the Runner's skin for the rest of the session */
  const zv = mix && ZCLOTH[k] ? mix % 7 : 0;
  const m = zMats[key + (zv ? '|c' + zv : '')] ||= nightLit(zv ? hordeMat(src, k, zv) : new THREE.MeshToonMaterial({ map: src.body.material.map, gradientMap: grad }), .2);
  const za = new Actor(src, m, true); if (mix && ZCLOTH[k]) za.vs = .93 + ((mix / 7) | 0) % 7 * .14 / 6; return za;   /* a horde is not a line of copies: seven sets of clothes, and up to 7% taller or shorter */
}
const OWN_SHARE = {};   /* 3D.126 was walker .7: no more repainted survivors among the walkers */
function zombieV2(type, female, v, noOwn = false) {
  const own = !noOwn && Math.random() < (OWN_SHARE[type] ?? 1) && zombieOwn(type); if (own) return own;   // 3D.33: runners, brutes and bloated always wear their own model; walkers 70% (the rest a reskinned survivor for variety)
  const src = female ? (ZFEMALE || FEMALE3D) : (ZMALE || MALE), tx = src && src.zTex2; if (!tx || !tx.length) return null;
  const key = 'v2|' + type + '|' + (female ? 'f' : 'm') + v, t = ZSKIN_TINT[type] || [1, 1, 1];
  const m = zMats[key] ||= nightLit(new THREE.MeshToonMaterial({ map: tx[v % tx.length], color: new THREE.Color(...t), gradientMap: grad }), .2);
  return new Actor(src, m, true);
}
/* 3D.571 owner, 17 Dec: "the mutant zombie card is still using the old zombie from long ago... There shouldn't be any of those left in the game".
   A zombie whose own model is missing (its file failed to load) wears a Walker's model of the matching sex, never the old lite body in the
   repainted zombie skins (male_lite_zombie_*.webp, which the game no longer loads). Only the old #v1 test survivor still uses that body. */
function zStandBy(type, v = 0, fem) { if (MALE.v2) { const own = zombieOwn(type, fem) || (ZSRC.walker || ZSRC.walker_f ? zombieOwn('walker', fem) : null); if (own) return own; } return new Actor(LITE, zombieMaterial(type, v), true); }
function zombieMaterial(type, v = 0) {
  const key = type + '|' + v; if (zMats[key]) return zMats[key];
  if (LITE.zTex && LITE.zTex.length) {
    const t = ZSKIN_TINT[type] || [1, 1, 1];
    return (zMats[key] = nightLit(new THREE.MeshToonMaterial({ map: LITE.zTex[v % LITE.zTex.length], color: new THREE.Color(...t), gradientMap: grad }), .2));
  }
  const t = ZTINT[type] || ZTINT.walker; return (zMats[key] = new THREE.MeshToonMaterial({ map: LITE.zombieMap || LITE.body.material.map, color: new THREE.Color(...t), gradientMap: grad }));
}
const WMODEL = { pipe: 'bat', bat: 'bat', crowbar: 'bat', nailbat: 'bat', sledge: 'bat', spear: 'bat', knife: 'axe', machete: 'axe', axe: 'axe', katana: 'axe',
  pistol: 'pistol', revolver: 'pistol', shotgun: 'rifle', rifle: 'rifle', bow: 'rifle', crossbow: 'rifle', smg: 'ak47', assault: 'ak47',
  golf: 'bat', shovel: 'bat', roadsign: 'bat', spiked: 'bat', hatchet: 'axe', cleaver: 'axe', magnum: 'pistol' };   // 3D.28 new gear
let WCLASS = { bat: 'melee', axe: 'melee', pistol: 'pistol', rifle: 'gun', ak47: 'gun' };
/* 3D.207 owner (18 Nov): the big weapons are swung with both hands, copied from real people (a baseball swing, a golf swing, chopping wood), and the spear stabs.
   Before the weapon models have loaded these weapons still borrow the bat, and swing as one-handed weapons. */
const TWO_H = new Set(['sledge', 'axe', 'shovel', 'roadsign', 'spear']);
const twoKind = (a, m) => (m === 'spear' && a.acts.spear_stab ? 'spear' : TWO_H.has(m) && a.acts.melee2h_swing_a ? '2h' : null);
const twoIdle = (a, m) => { const k = twoKind(a, m); return k === 'spear' ? 'spear_hold_idle' : k === '2h' ? 'melee2h_hold_idle' : 'melee_hold_idle'; };
const twoSwing = (a, m, n) => { const k = twoKind(a, m); return k === 'spear' ? 'spear_stab' : k === '2h' ? ['melee2h_swing_a', 'melee2h_swing_b', 'melee2h_swing_c'][((n % 3) + 3) % 3] : null; };
const STAND_OF = { walk: 'idle', walk_f: 'idle', jog: 'idle', run: 'idle', carry_walk: 'carry_idle', melee_hold_walk: 'melee_hold_idle', gun_hold_walk: 'gun_hold_idle', melee_hold_jog: 'melee_hold_idle', gun_hold_jog: 'gun_hold_idle', zombie_walk: 'idle', zombie_walk_m: 'idle', zombie_drag: 'idle', zombie_drag_m: 'idle', zombie_run: 'idle', bloated_walk: 'idle', crawl: 'crawl_idle' };
/* 3D.94 own models for the weapons that used to borrow the bat, axe, pistol or rifle (tools/art/b3d/gear3d.py builds them in
   the survivor's rest pose). Each is fitted next to the weapon it borrowed: same bone, same grip, so every clip still lines up. */
const GEAR_REF = { pipe: 'bat', crowbar: 'bat', nailbat: 'bat', sledge: 'bat', spear: 'bat', golf: 'bat', shovel: 'bat', roadsign: 'bat', spiked: 'bat',
  knife: 'axe', machete: 'axe', katana: 'axe', hatchet: 'axe', cleaver: 'axe', revolver: 'pistol', magnum: 'pistol', shotgun: 'rifle', bow: 'rifle', crossbow: 'rifle', smg: 'ak47', axe: 'axe' };   // 3D.95: axe last, it replaces the old fire axe in place
const SPEAR_SHIFT = new THREE.Matrix4().makeTranslation(0, 0, .04);   /* along the bat's own line, towards its tip (the bat's local +Z in the file; -Y once Blender has turned it upright) */
function fitGear(gear, srcs) {
  gear.scene.updateMatrixWorld(true); const inv = new THREE.Matrix4(), R = new THREE.Matrix4();
  for (const [k, ref] of Object.entries(GEAR_REF)) {
    const gw = gear.scene.getObjectByName('gw_' + k); if (!gw) continue; let ok = false;
    for (const src of srcs) { if (!src) continue; src.scene.updateMatrixWorld(true); const rn = src.scene.getObjectByName('weapon_' + ref); if (!rn || !rn.parent) continue;
      R.copy(inv.copy(rn.matrixWorld).invert()).multiply(gw.matrixWorld);   // the new weapon relative to the one it borrowed (both in the male rest pose)
      const o = gw.clone(); o.name = 'weapon_' + k; o.matrix.copy(rn.matrix); if (k === 'spear') o.matrix.multiply(SPEAR_SHIFT); o.matrix.multiply(R);   /* 3D.213 owner: the hands closer to the spear's middle (the rear hand about 0.30 from the end, the front hand 0.28 further up); 3D.212 had it near the end */ o.matrix.decompose(o.position, o.quaternion, o.scale); o.visible = false; rn.parent.add(o); ok = true;
      if (k === ref) { rn.name = 'weapon_old_' + ref; rn.visible = false; } }
    if (ok) { WMODEL[k] = k; WCLASS[k] = WCLASS[ref]; }
  }
}
/* 3D.571 owner, 17 Dec ("The 4 character are also sitting in the air when doing the seating post"): the sit, sit_f and eat clips are a
   stool sit (the seat of the trousers about 17 cm up, feet on the ground) and nothing was under them. Anyone playing one now sits on a short
   log, made once per person, a child of the body so it turns and scales with them; it shows only while that clip plays. */
const SEATED = new Set(['sit', 'sit_f', 'eat']);
const seatLogG = cyl(.088, .088, .38, 9).rotateZ(Math.PI / 2).translate(0, .084, -.015), seatEndG = merge([-.192, .192].map((x) => cyl(.074, .074, .012, 9).rotateZ(Math.PI / 2).translate(x, .084, -.015)));
function seatLog() { const g = new THREE.Group(); g.name = 'seatLog'; const m = new THREE.Mesh(seatLogG, toon('#6a4a30')); m.castShadow = true; addHull(m, .012); g.add(m); g.add(new THREE.Mesh(seatEndG, toon('#d9b07a'))); g.visible = false; return g; }
const FISTFUL = new Set(['win', 'angry', 'proud', 'toast', 'point']);
const FISTY = (c) => /^(punch|melee_|gun_|pistol|work_|carry_|rescue|zombie_attack|shove|grabbed)/.test(c || ''), HQX = new THREE.Quaternion(), HEX = new THREE.Euler();
/* speed study: every body carries all ~35 weapon and armour models, hidden (half the scene's 6,600 objects), and three.js re-derived each one's
   world matrix on every render pass. A hidden part now skips that; the first render where it shows recomputes it from its parent as before.
   Only inside the renderer's own scene-wide update: a direct a.o.updateMatrixWorld(true) (the fit and measuring code) still updates every part. */
let sceneUp = false; { const su = scene.updateMatrixWorld; scene.updateMatrixWorld = function (f) { sceneUp = SPEED.on; try { su.call(this, f); } finally { sceneUp = false; } }; }
function upShown(force) { if (this.visible || !sceneUp) this.umw0(force); }
function skipHidden(o) { o.traverse((n) => { if (!n.umw0) { n.umw0 = n.updateMatrixWorld; n.updateMatrixWorld = upShown; } }); }
/* ---------------------------------------------------------------- how bodies move (24 Dec, owner: "Build all six"; docs/project/14-ZOMBIE-MOVES.md)
   A jolt when hit, five ways to fall, each zombie's own approved attack, crowds out of step, softer changes of move, and each job its own move.
   The clips are in the model files (tools/art/b3d/moves24.py and zmove_*.py, put in by tools/art/add_moves.mjs). Looks only: no rule of the game changes. */
const FALLS = ['collapse', 'fall_front', 'fall_side', 'fall_spin', 'fall_back'], DOWNED = /^(fall_|collapse|crawl_die|knockdown)/;
const LAYBONES = ['pelvis', 'chest', 'neck', 'head', 'upperarmL', 'upperarmR', 'forearmL', 'forearmR'], AXX = new THREE.Vector3(1, 0, 0), AXY = new THREE.Vector3(0, 1, 0), AXZ = new THREE.Vector3(0, 0, 1);
const _mq = Array.from({ length: 8 }, () => new THREE.Quaternion()), _mv = new THREE.Vector3(), _mw = new THREE.Vector3(), QID = new THREE.Quaternion(), _mr = new THREE.Quaternion();
const seedOf = (n) => ((Math.imul((n | 0) + 71, 2654435761) >>> 8) % 1000) / 1000;
let mvDice = 0; const mvRnd = () => seedOf(++mvDice * 31 + 5);   /* its own dice: the game's (Math.random) stay in the same order as before */
function layBones(a) {   /* the bones a pose is added to, found once: n the bone, q the clip's own pose, c the next bone down a limb */
  if (a.lb) return a.lb; const L = a.lb = {}; a.o.traverse((n) => { if (n.isBone && LAYBONES.includes(n.name)) L[n.name] = { n, q: new THREE.Quaternion(), c: n.children.find((k) => k.isBone) }; });
  a.lbs = Object.values(L); a.lbUp = []; if (L.pelvis) for (let p = L.pelvis.n.parent; p && p !== a.o; p = p.parent) a.lbUp.unshift(p); a.lbOk = LAYBONES.every((k) => L[k]) && L.chest.n.parent === L.pelvis.n && L.upperarmL.c === L.forearmL.n && L.upperarmR.c === L.forearmR.n; return L;
}
function layOff(a) { if (!a.layOn) return; a.layOn = false; for (const b of a.lbs) b.n.quaternion.copy(b.q); }   /* the clip's own pose back before the mixer steps (it only writes what changed) */
function turnIn(b, up, d) { b.n.quaternion.premultiply(_mr.copy(up).conjugate().multiply(d).multiply(up)); }   /* turn a bone by d, given in the figure's own space; up = how its parent stands there */
function aimIn(b, up, x, y, z, w) {   /* point a limb bone along a direction in the figure's own space; w = how much of the way (the rest is the clip's own swing) */
  _mv.copy(b.c.position).applyQuaternion(b.n.quaternion).applyQuaternion(up).normalize(); const t = _mq[5].setFromUnitVectors(_mv, _mw.set(x, y, z).normalize()); turnIn(b, up, _mq[6].copy(QID).slerp(t, w)); }
const POSED = /^(zombie_(walk|run|drag)|idle)/, ease = (v, to, e) => (Math.abs(to - v) < .02 ? to : v + (to - v) * e);
const posture = (full, less, w, m) => (w === 1 && m === 1 ? full : _mq[4].copy(QID).slerp(_mq[7].copy(less).slerp(full, w), m));   /* the whole of it walking or standing, a third in an attack */
function layPut(a, dt) {   /* what goes on top of the clip: a zombie's own crooked posture, and the jolt of a hit */
  const loco = POSED.test(a.name), e = Math.min(1, dt * 9), f = a.flinch; if (f && (f.t += dt) > .6) a.flinch = null;
  let P = DOWNED.test(a.name) ? null : a.post, m = 1, w = 1; if (P) { a.pm = m = ease(a.pm ?? 1, loco || a.attacking ? 1 : 0, e); a.pw = w = ease(a.pw ?? 1, loco && !a.attacking ? 1 : 0, e); if (!m) P = null; }   /* m: how much of the posture; w: how much of its arms. A move of its own (a dig, a perch, a pulse) is left as it was made */
  const g = a.glance; if (g) { g.t += dt; g.w = ease(g.w, /idle$/.test(a.name) ? 1 : 0, e); if (g.t > g.d || (!g.w && g.t > .3)) a.glance = null; }
  if (!P && !a.flinch && !a.glance) return;
  const L = layBones(a); if (!a.lbOk) return; for (const b of a.lbs) b.q.copy(b.n.quaternion); a.layOn = true;
  let k = 0, late = 0; if (a.flinch) { const t = f.t; k = (t < .06 ? t / .06 : Math.exp(-(t - .06) / .15) * Math.cos((t - .06) * 9)) * f.p; late = (t < .11 ? t / .11 : Math.exp(-(t - .11) / .15) * Math.cos((t - .11) * 9)) * f.p; }
  const root = _mq[0].identity(); for (const p of a.lbUp) root.multiply(p.quaternion); if (k) turnIn(L.pelvis, root, _mq[4].setFromAxisAngle(f.ax, -.1 * k));
  const hip = _mq[1].copy(root).multiply(L.pelvis.n.quaternion);
  if (P) turnIn(L.chest, hip, posture(P.chest, P.chest3, w, m)); if (k) { turnIn(L.chest, hip, _mq[4].setFromAxisAngle(f.ax, .46 * k)); turnIn(L.chest, hip, _mq[4].setFromAxisAngle(AXY, f.tw * k)); }
  const chest = _mq[2].copy(hip).multiply(L.chest.n.quaternion), neck = _mq[3].copy(chest).multiply(L.neck.n.quaternion);
  if (P) turnIn(L.head, neck, posture(P.head, P.head3, w, m)); if (a.glance) turnIn(L.head, neck, _mq[4].setFromAxisAngle(AXY, g.s * g.w * .85 * Math.sin(g.t / g.d * Math.PI * 2) * Math.min(1, g.t * 3, (g.d - g.t) * 3))); if (k || late) turnIn(L.head, neck, _mq[4].setFromAxisAngle(f.ax, -.3 * k + .55 * late));
  if (P && w) { if (P.armL) armOut(L.upperarmL, L.forearmL, chest, P.armL, 1, w); if (P.armR) armOut(L.upperarmR, L.forearmR, chest, P.armR, -1, w); }
  if (late) { const d = _mq[4].setFromAxisAngle(f.ax, .55 * late); turnIn(L.upperarmL, chest, d); turnIn(L.upperarmR, chest, d); }
}
function armOut(u, l, chest, drop, sx, w) { aimIn(u, chest, sx * .22, -drop, 1, .88 * w); aimIn(l, _mq[4].copy(chest).multiply(u.n.quaternion), -sx * .1, -drop * .55, 1, .85 * w); }   /* an arm held out in front, reaching */
function hitWatch(a, o, from, big) {   /* health gone with the hit flash on: the body jolts away from whoever did it */
  const h = o.hp, p = a.hp0; a.hp0 = h; if (p == null || h >= p || h <= 0 || !(o.hitT > 0) || (a.flinch && a.flinch.t < .22)) return;
  let wx = -Math.sin(a.yaw), wz = -Math.cos(a.yaw); if (from) { const dx = o.w.x - from.x, dz = o.w.y - from.y, l = Math.hypot(dx, dz); if (l > .05) { wx = dx / l; wz = dz / l; } }
  const c = Math.cos(a.yaw), s = Math.sin(a.yaw), mx = wx * c - wz * s, mz = wx * s + wz * c; a.flinch = { t: 0, p: big ? .35 : 1, ax: new THREE.Vector3(mz, 0, -mx).normalize(), tw: mvRnd() < .5 ? -.3 : .3, wx, wz };
}
const foes = () => (G.S.sh ? G.S.sh.zs : G.S.z);   /* in a stronghold or a camp the enemies are its own */
function hitFrom(o, list, r) { let w = null; for (const q of list) if (q.target === o && q.w && q.hp > 0) { const d = Math.hypot(q.w.x - o.w.x, q.w.y - o.w.y); if (d < r) { r = d; w = q.w; } } return w; }   /* the nearest one fighting it */
function jolt(a) {   /* the whole body: pushed back a little by a hit; leaning into a start, a stop and a turn */
  const o = a.o, f = a.flinch; if (f) { const k = Math.sin(Math.min(1, f.t / .45) * Math.PI) * .09 * f.p; o.position.x += f.wx * k; o.position.z += f.wz * k; }
  if ((a.lp || a.lr || o.rotation.x || o.rotation.z)) { const up = DOWNED.test(a.name) ? 0 : 1; o.rotation.set(a.lp * up, a.yaw, a.lr * up, 'YXZ'); }
}
function level(a, dt) { const k = Math.max(0, 1 - dt * 8), r = a.o.rotation; r.x = Math.abs(r.x * k) < .002 ? 0 : r.x * k; r.z = Math.abs(r.z * k) < .002 ? 0 : r.z * k; a.lp = a.lr = 0; }   /* a body that falls while leaning comes to lie flat */
const ZGAIT = ['zombie_walk', 'zombie_walk_m', 'zombie_drag', 'zombie_drag_m'];
function crowdMake(a, seed) {   /* a zombie's own way of walking: which walk, where in the step it starts, how it holds itself */
  const r = (n) => seedOf(seed * 13 + n * 101), pm = (n, k) => (r(n) * 2 - 1) * k, two = (x, z, w) => new THREE.Quaternion().setFromAxisAngle(AXZ, z * w).multiply(new THREE.Quaternion().setFromAxisAngle(AXX, x * w));
  a.ph = r(1); if (a.src.crawl || a.src.kind === 'bloated') return;   /* they keep their one walk and their arms: only the step differs */
  a.gait = ZGAIT[(r(2) * 4) | 0]; const lean = .06 + pm(3, .16), nod = pm(4, .22), side = pm(5, .16), tilt = pm(6, .38), k = r(7), dn = .1 + r(8) * .5;
  a.post = { chest: two(lean, side, 1), chest3: two(lean, side, .3), head: two(nod, tilt, 1), head3: two(nod, tilt, .3), armL: k < .5 ? dn : 0, armR: k < .3 ? dn + .05 + r(9) * .35 : k >= .5 && k < .7 ? dn : 0 };   /* some reach out with both arms, some with one, some let them hang */
}
function mirrorClip(g, name) {   /* the same walk with left and right swapped: name_m */
  const c = g.animations.find((x) => x.name === name), B = {}; if (!c || g.animations.some((x) => x.name === name + '_m')) return; g.scene.traverse((n) => { if (n.isBone) B[n.name] = n; }); const other = (n) => (/L$/.test(n) ? n.slice(0, -1) + 'R' : /R$/.test(n) ? n.slice(0, -1) + 'L' : n), q = _mq[4], ri = _mq[5];
  const tr = []; for (const t of c.tracks) { const [bn, pr] = t.name.split('.'), on = other(bn), n = B[bn], m = B[on]; if (!n || !m) continue; const v = Float32Array.from(t.values);
    if (pr === 'quaternion') { ri.copy(n.quaternion).invert(); for (let i = 0; i < v.length; i += 4) { q.set(v[i], v[i + 1], v[i + 2], v[i + 3]).premultiply(ri); q.set(q.x, -q.y, -q.z, q.w).premultiply(m.quaternion); v[i] = q.x; v[i + 1] = q.y; v[i + 2] = q.z; v[i + 3] = q.w; } } else if (pr === 'position') for (let i = 0; i < v.length; i += 3) v[i] = -v[i];
    tr.push(new t.constructor(on + '.' + pr, t.times, v)); }
  g.animations.push(new THREE.AnimationClip(name + '_m', c.duration, tr)); if (g.stride && g.stride[name]) g.stride[name + '_m'] = g.stride[name];
}
function zMoves(g) { if (!g.stride || !g.stride.zombie_walk || g.human) return; if (g.animations.some((c) => c.name === 'zombie_drag')) g.stride.zombie_drag = .4; mirrorClip(g, 'zombie_walk'); mirrorClip(g, 'zombie_drag'); }   /* a zombie model just loaded: its walks, both ways round */
/* the approved attacks (W216): [clip, when the blow lands in it, when the game takes the health (s after the attack starts), only in a real attack (not at a wall)] */
const ATK_OWN = { runner: ['runner_tackle', .5, .43], runner_f: ['runner_tackle', .5, .43], burnt: ['burnt_rush', .45, .43], burnt_f: ['burnt_rush', .45, .43], brute: ['brute_hammer', .65, .63], alpha: ['alpha_attack', 1.1, .63], butcher: ['butcher_chop', .45, .43], riot: ['riot_charge', .93, .43], dog: ['dog_lunge', .5, .43],
  crawler: ['crawler_grab', .84, .43], crawler_m: ['crawler_grab', .84, .43], spitter: ['spitter_spit', .95, .33, 1], thrower: ['thrower_pitch', 1.09, .57, 1], sporehead: ['souphead_claws', .93, .85], screamer: ['screamer_scream', .55, .52, 1], mutant: ['smash', 1.1, .43], gatling: ['gatling_melee', .5, .43], lasher: ['lasher_swipe', .6, .43] };
const OWN_CLIPS = new Set([...Object.values(ATK_OWN).map((d) => d[0]), 'smash']);
function swingNow(a, hit, fresh, show) {   /* does a swing start now? A new attack always swings. A swing that ends before its attack does is not done again if it is the zombie's own; an old clip goes round again, as it always did (and so does any on the Zombie test page), but is not then played out after the attack */
  if (!a.attacking || fresh || !hit) { const go = !a.attacking || fresh || !a.cur.isRunning(); if (go) a.again = false; return go; }
  if (a.cur.isRunning() || (OWN_CLIPS.has(a.name) && !show)) return false; a.again = true; return true;
}
function atkOwn(a, z) {   /* its own attack, played so that the blow lands with the damage (the 2x and 3x speeds are already in the mixer's time); false if it has none here */
  const d = a.src && ATK_OWN[a.src.zkey]; if (!d || !a.acts[d[0]] || (d[3] && z.mode !== 'zattack')) return false;
  const at = z.lash ? .54 : d[2], ts = Math.max(.8, Math.min(1.45, d[1] / at)); a.play(d[0], true, true); a.cur.time = Math.max(0, d[1] - at * ts); a.cur.timeScale = ts; a.attacking = true; return true;
}
/* jobs: what each post looks like at work: [clip, tool], or a list changed every few seconds, each person in their own time */
const JOB_MOVES = { well: [['work_haul']], water: [['work_haul']], barrel: [['work_haul'], ['work_tinker', 'wrench']], radio: [['work_radio']], bonfire: [['work_warm']], scrapyard: [['work_pry', 'crowbar'], ['work_tinker', 'wrench'], ['work_pry', 'crowbar']], farm: [['work_dig', 'hoe'], ['work_sow']], field: [['work_sow'], ['work_dig', 'hoe']], irrig: [['work_sow'], ['work_tinker', 'wrench']],
  track: [['train_jacks'], ['idle_stretch'], ['train_jacks']], range: [['gun_fire', 'rifle'], ['gun_hold_idle', 'rifle'], ['gun_fire', 'rifle'], ['gun_reload', 'rifle']] };
function jobMove(a, s) {
  const b = s.mode === 'work' ? s.post : s.mode === 'useFacility' ? s.facility : null, J = b && JOB_MOVES[b.type]; if (!J || a.isMov()) return false;
  const slot = Math.floor(((G.tick ? G.tick() : 0) / 60 + (s.id || 0) * 3.7) / 7), [c, tool] = J[(slot + (s.id || 0)) % J.length]; if (!a.acts[c]) return false;
  a.attacking = false; a.setWeapon(tool && a.w[tool] ? tool : null); if (a.w.plank) a.w.plank.visible = false; a.play(c); a.onJob = true; return true;
}
const HABITS = ['idle_look', 'idle_scratch', 'idle_look', 'idle_stretch'];
function habit(a, s, dt) {   /* standing about: now and then a look round, a stretch or a scratch */
  if (a.onJob || a.fe || a.md) { a.habT = 0; if (a.fe && !a.onJob && HABITS.includes(a.name)) a.play('idle'); return; }
  if (HABITS.includes(a.name)) { if (s.act || (a.cur && !a.cur.isRunning())) { a.habT = 0; a.play('idle'); } return; }
  const armed = /_hold_idle$/.test(a.name); if ((a.name !== 'idle' && !armed) || s.act) { a.habT = 0; return; } a.habN ??= 2 + mvRnd() * 5; a.habT = (a.habT || 0) + dt; if (a.habT < a.habN) return; a.habT = 0; if (s.target || foes().some((z) => z.hp > 0 && z.w && Math.abs(z.w.x - s.w.x) + Math.abs(z.w.y - s.w.y) < 12)) return;   /* not with a zombie about */
  a.habN = 4 + mvRnd() * 6; if (armed) { a.glance = { t: 0, d: 2.6 + mvRnd() * 1.4, s: mvRnd() < .5 ? -1 : 1, w: 1 }; return; }   /* with a weapon in the hands: they look about over it */
  if (mvRnd() < .55) { feelGo(a, !G.S.sh && G.S.weather && /rain|snow|cold|storm/.test(G.S.weather.kind) && !dryGear(s) ? (/rain|storm/.test(G.S.weather.kind) && mvRnd() < .5 ? 'rain' : 'chill') : PASTIME[(mvRnd() * (PASTIME.length - (G.S.sh ? 2 : G.S.hour > 9 && G.S.hour < 17 ? 0 : 1))) | 0]); return; } a.habK = ((a.habK ?? (mvRnd() * 4) | 0) + 1) % 4; if (a.acts[HABITS[a.habK]]) a.play(HABITS[a.habK], true, true);
}
/* how long one move takes to become the next: a blow starts at once, a walk melts into a run */
const LOCO2 = /walk|jog|run|drag/, HITTY = /attack|swing|punch|fire|tackle|rush|hammer|charge|lunge|grab$|chop|claws|smash|stab|swipe|melee$/;
const fadeOf = (from, to) => HITTY.test(to) ? .09 : DOWNED.test(to) ? .1 : LOCO2.test(from) && LOCO2.test(to) ? .28 : HITTY.test(from) ? .26 : .24;
const noEuler = () => {};   /* 24 Dec: a bone's turn no longer works out its Euler angles (bone.rotation) as well at every write: nothing reads them, and it was an eighth of a crowd's cost */
class Actor {
  constructor(src, mat, lite, faces = null) {
    this.o = SkeletonUtils.clone(src.scene); this.o.userData.actor = true; this.src = src; scene.add(this.o); skipHidden(this.o);
    this.w = {}; this.arm = []; this.skin = []; this.faces = faces; this.expr = 'neutral';   // faces: expr -> material (people only)
    this.o.traverse((n) => { if (n.isBone) n.quaternion._onChange(noEuler); if (n.name.startsWith('weapon_')) this.w[n.name.slice(7)] = n; if (n.name.startsWith('armor_')) this.arm.push(n); if (n.isSkinnedMesh && !n.userData.hull) { this.skin.push(n); if (mat) n.material = mat; } });
    this.mixer = new THREE.AnimationMixer(this.o); this.acts = {}; for (const c of src.animations) this.acts[c.name] = this.mixer.clipAction(c);
    this.fing = []; if (src.m3) this.o.traverse((n) => { if (n.isBone && /^fingers\.?[LR]$/.test(n.name)) this.fing.push([n, n.quaternion.clone()]); });   /* 3D.107 the original male's finger bones */
    this.cur = null; this.name = ''; this.weapon = undefined; this.armor = undefined; this.yaw = 0; this.last = null; this.acc = 0; this.lite = lite; this.spd = 0;
    this.sh = new THREE.Mesh(blobG, blobM); scene.add(this.sh); nrmSkipT = 0;   /* a new body's foot shadow is left out of the ink pass at once (it had a ring drawn round it for up to 20 frames) */
    if (faces) { this.beam = new THREE.Mesh(beamG, beamMat); this.beam.renderOrder = 2; this.halo = new THREE.Mesh(poolG, haloMat); this.halo.scale.set(1.7, 1, 1.7); this.halo.renderOrder = 2; this.beam.add(this.halo); this.halo.position.z = -.25; scene.add(this.beam); }   // survivors carry a flashlight at night
  }
  play(name, once = false, restart = false) {
    if (this.src && this.src.crawl && name === 'collapse') name = 'crawl_die';   /* 3D.34 */
    { const st0 = STAND_OF[name]; if (st0 && this.last && this.acts[st0] && !this.isMov() && this.spd < (this.name === name ? .05 : .1)) name = st0; }   /* 3D.28: blocked or waiting = standing, never walking on the spot (a little hysteresis so it doesn't flicker) */
    if (!this.acts[name]) name = this.acts['idle'] ? 'idle' : Object.keys(this.acts)[0];
    if (this.name === name && !restart) return;
    const n = this.acts[name];
    const fd = fadeOf(this.name, name), old = this.cur, sync = old && old !== n && LOCO2.test(this.name) && LOCO2.test(name) ? (old.time % old.getClip().duration) / old.getClip().duration : this.ph != null && !once ? this.ph : 0;
    if (this.cur && this.cur !== n) this.cur.fadeOut(fd);
    n.reset(); n.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); n.clampWhenFinished = true; n.fadeIn(this.cur && this.cur !== n ? fd : 0).play(); if (sync) n.time = sync * n.getClip().duration;   /* walk to jog: the same foot stays in front */
    this.cur = n; this.name = name;
    { const sit = SEATED.has(name); if (sit && !this.seat) { this.seat = seatLog(); this.o.add(this.seat); } if (this.seat) this.seat.visible = sit; }   /* 3D.571 the log under anyone sitting */
    this.setExpr(EXPR_OF_CLIP[name] || this.mood || 'neutral');
  }
  hands() { if (!this.fing.length) return; const fist = FISTY(this.name) || (this.fe && FISTFUL.has(this.fe.k)) || (this.weapon && /hold|walk|idle|run/.test(this.name)); const ang = fist ? 2.007 : .14; HQX.setFromEuler(HEX.set(ang, 0, 0)); for (const [b, q0] of this.fing) b.quaternion.copy(q0).multiply(HQX); }   /* 3D.107 fist when fighting, holding a tool or carrying; open otherwise (as on the Animation Board) */
  setExpr(e) { if (this.faces && e !== this.expr) { this.expr = e; const m = this.faces(e); for (const k of this.skin) k.material = m; } }
  setMood(e) { this.mood = e; if (!EXPR_OF_CLIP[this.name]) this.setExpr(e || 'neutral'); }   // V3D.14: the face follows the survivor's emote between moves
  setWeapon(kind) { if (kind === this.weapon) return; this.weapon = kind; for (const k in this.w) this.w[k].visible = k === kind; }
  setArmor(on) { if (on === this.armor) return; this.armor = on; for (const a of this.arm) a.visible = on; }
  place(wx, wy, faceTo, dt, scale = 1) {
    const x = wx * T, z = wy * T;
    let dx, dz; const mv = this.last ? Math.hypot(x - this.last.x, z - this.last.z) / Math.max(dt, 1e-3) / scale : 0;   /* 3D.57 audit: a body that is really moving faces where it goes, even with a target (no sideways or backwards walking) */
    if (faceTo && !(mv > .12 && this.spd > .12)) {   /* 3D.100 owner's log (Lena, Marcus SIDEWAYS): a body drifting at .12+ faces where it goes (was .3) */
      dx = faceTo.x * T - x; dz = faceTo.y * T - z; } else if (this.last) { dx = x - this.last.x; dz = z - this.last.z; }
    if (dx !== undefined && Math.abs(dx) + Math.abs(dz) > 1e-4) { const want = Math.atan2(dx, dz); let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); if (dt > 0) { const go = mv > .12, top = go ? 22 : 7, w = Math.max(-top, Math.min(top, d * (go ? 14 : 12))); this.yv = (this.yv || 0) + (w - (this.yv || 0)) * Math.min(1, dt * (go ? 30 : 14)); let st = this.yv * dt; if (Math.abs(st) > Math.abs(d)) st = d; this.yaw += st; } }   /* standing, the turn itself speeds up and slows down; on the move it is quick, so nobody walks backwards or sideways */
    if (dt > 0) { const acc = (this.spd - (this.sp0 ?? this.spd)) / dt; this.sp0 = this.spd; const e = Math.min(1, dt * 7), run = Math.min(1, this.spd / 2); this.lp = (this.lp || 0) + (Math.max(-.12, Math.min(.16, acc * .055)) + .05 * run - (this.lp || 0)) * e; const still = !(dx !== undefined && Math.abs(dx) + Math.abs(dz) > 1e-4); if (still) this.yv = 0; this.lr = (this.lr || 0) + (-Math.max(-.16, Math.min(.16, (this.yv || 0) * run * .04)) - (this.lr || 0)) * e; }
    if (this.last && dt > 0) {   /* 3D.100 owner's log (Maya sliding, FEET TOO FAST / WALK IN PLACE): 'moving' is the body's NET travel over the last .15 s, so a body
       jostled back and forth on the spot counts as standing (per-frame speed saw that jitter as walking); the feet still follow the per-frame speed */
      const h = this.hist || (this.hist = []); this.ht = (this.ht || 0) + dt; h.push([this.ht, x, z]); while (h.length > 2 && this.ht - h[0][0] > .15) h.shift();
      const v = Math.min(8, Math.hypot(x - this.last.x, z - this.last.z) / dt / scale), span = this.ht - h[0][0], vn = span > .04 ? Math.hypot(x - h[0][1], z - h[0][2]) / span / scale : v;
      this.spd += (v - this.spd) * Math.min(1, dt * 5); this.movT = vn > .07 ? 0 : (this.movT ?? 9) + dt; }   /* 3D.57: slow drifts (.07+) walk too, never glide in the idle pose */   /* 3D.41 movT: time since the body last really moved (raw, no smoothing lag) */   // V3D.20 ground speed (model units / s) for stride matching
    const gy = groundH(x, z); this.o.position.set(x, gy, z); this.o.rotation.y = this.yaw; this.o.scale.setScalar(scale * (this.vs || 1)); this.last = { x, z }; jolt(this);
    this.sh.position.set(x, gy + .02, z); this.sh.scale.setScalar(scale);
    if (this.beam) { this.beam.position.set(x + Math.sin(this.yaw) * .25, gy + .05, z + Math.cos(this.yaw) * .25); this.beam.rotation.y = this.yaw + Math.PI; this.beam.visible = this.o.visible && glowNow > .05;   /* 3D.564: the flashlight fades in with the dusk (was on at once at .3) */ }
  }
  isMov() { return !!this.last && (this.movT ?? 9) < .25; }   /* 3D.100: unknown = not moving (paused at the start, they all walked on the spot) */   /* 3D.41: moving right now, measured from the body itself */
  show(v) { if (!v) { this.spd = 0; this.last = null; this.movT = 9; this.hist = null; } this.o.visible = v; this.sh.visible = v; if (this.beam) this.beam.visible = v && glowNow > .05;   /* 3D.564: the flashlight fades in with the dusk (was on at once at .3) */ }
  dispose() { scene.remove(this.o); scene.remove(this.sh); if (this.beam) scene.remove(this.beam); const sk = new Set(); this.o.traverse((n) => { if (n.skeleton) sk.add(n.skeleton); }); for (const k of sk) k.dispose(); accFree(this); }   /* 3D.169: each skinned model owns a bone texture; never freed, it piled up with every zombie killed (play-test crashes) */
}
// ---------------------------------------------------------------- job hats (V3D.12): simple toon shapes parented to the head
// bone, sized from the rig's head (bone at y .73, hair top 1.14, about .47 wide, centred slightly back)
/* 24 Dec (owner: "All of them"): the figures. Own clothes, hats made for the real heads, heads up, clearer weapons, mixed hordes, soft foot shadows */
/* own clothes: each job has its colours (the same family as the new roof colours), each person their own mix of shirt, sleeves, trousers and boots */
const OWN_TOPS = { Farmer: [['#d3a32f', 'short'], ['#b8622c', 'long'], ['#d8c07a', 'short', 'hoop', '#a8752c']], Cook: [['#eee8da', 'short'], ['#eee8da', 'long'], ['#e3b23c', 'short']], Medic: [['#2fa197', 'short'], ['#e9ece8', 'short'], ['#5cbdb0', 'long']],
  Guard: [['#66763f', 'long'], ['#7d8a55', 'short'], ['#566238', 'long']], Engineer: [['#3f73ab', 'long'], ['#d5752c', 'short'], ['#5d8fc4', 'short']], Mechanic: [['#3f73ab', 'long'], ['#5d8fc4', 'short']], Scavenger: [['#8d5b3b', 'long'], ['#a98a63', 'short', 'hoop', '#6b4a33'], ['#7a6a55', 'long']],
  'Police Officer': [['#35558c', 'long'], ['#4a6fae', 'short']], SWAT: [['#30353d', 'long']], Raider: [['#4b3a35', 'none'], ['#3b3b40', 'none'], ['#5a3c2c', 'none']], Civilian: [['#b5443a', 'short'], ['#7a5a94', 'long'], ['#e6e0d2', 'short', 'hoop', '#3f6a94'], ['#c9698a', 'short'], ['#4f8f6a', 'long'], ['#d8d2c4', 'long']] };
const OWN_LEGS = { Guard: ['#3d4231', '#4b4534'], Medic: ['#2b7f79', '#4a5a66'], Cook: ['#46464e', '#5a4a3e'], Raider: ['#2b292c', '#3a3029'], SWAT: ['#22262c'], 'Police Officer': ['#222d47'] }, LEGS_ANY = ['#3f5d80', '#5b4a38', '#7a6c4e', '#39424e'], FEET_ANY = ['#6b4327', '#3a3230', '#8a6238'];
const OWN_FOUNDER = { Marcus: { top: '#2f7d3f', sleeve: 'short', legs: '#3f5d80', foot: '#6b4327', waist: .53 }, Lena: { top: '#e8b84a', sleeve: 'short', legs: '#3f5d80', foot: '#6b4327', waist: .53 }, Ben: { top: '#e6e0d2', sleeve: 'long', pat: 'hoop', pat2: '#3f73ab', legs: '#5b4a38', foot: '#3a3230', waist: .53 }, Amy: { top: '#a8405a', sleeve: 'long', legs: '#39424e', foot: '#6b4327', waist: .53 } };
function ownClothes(s) {   /* the painted clothes of a person who wears no outfit: an id in PAINT3D */
  const r = Math.imul((s.id || 1) + 71, 2654435761) >>> 0, fk = founderOf(s), job = OWN_TOPS[s.job] ? s.job : 'Civilian', T = OWN_TOPS[job], L = OWN_LEGS[job] || LEGS_ANY, i = r % T.length, j = (r >>> 6) % L.length, k = (r >>> 12) % FEET_ANY.length, id = fk ? 'own_' + fk : 'own_' + job + i + j + k;
  if (!PAINT3D[id]) { const t = T[i]; PAINT3D[id] = fk ? OWN_FOUNDER[fk] : { top: t[0], sleeve: t[1], pat: t[2], pat2: t[3], legs: L[j], foot: FEET_ANY[k], waist: .53 }; } return id; }
const HATS_ON = false;
const HEAD = { x: .004, z: -.02, top: 1.14, r: .245 };
function hatFor(job) {
  const g = new THREE.Group(), M = (c) => toon(c), add = (geo, c, x, y, z, hull = .012) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); if (hull) addHull(m, hull); return m; };
  const dome = (r, sy) => new THREE.SphereGeometry(r, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, sy, 1), cyl = (r1, r2, h) => new THREE.CylinderGeometry(r1, r2, h, 22);
  const T0 = HEAD.top;
  switch (job) {
    case 'Farmer': add(cyl(.37, .37, .018), '#e3c472', 0, T0 - .13, 0); add(cyl(.18, .205, .13), '#e8cc7c', 0, T0 - .06, 0); add(cyl(.207, .207, .035), '#8a5a2a', 0, T0 - .105, 0, 0); break;
    case 'Engineer': add(dome(.262, .82), '#f2b632', 0, T0 - .14, 0); add(cyl(.3, .3, .02), '#e8a822', 0, T0 - .14, .02); add(new THREE.BoxGeometry(.05, .2, .04).translate(0, .08, 0), '#ffd25a', 0, T0 - .14, .19, 0); break;
    case 'Cook': add(cyl(.235, .235, .1), '#f7f3ea', 0, T0 - .08, 0); add(new THREE.SphereGeometry(.24, 16, 12).scale(1, .75, 1), '#ffffff', 0, T0 + .07, 0); break;
    case 'Scavenger': add(dome(.258, .92), '#6b6a3a', 0, T0 - .15, 0); add(new THREE.TorusGeometry(.252, .03, 8, 24).rotateX(Math.PI / 2), '#5a5930', 0, T0 - .15, 0, 0); add(new THREE.SphereGeometry(.05, 8, 6), '#7d7c45', 0, T0 + .08, 0); break;
    case 'Guard': add(dome(.27, .85), '#5d6b44', 0, T0 - .15, 0); add(cyl(.29, .29, .025), '#4e5a39', 0, T0 - .15, 0); break;
    case 'Police Officer': add(cyl(.245, .225, .11), '#2f4a7a', 0, T0 - .07, 0); add(cyl(.255, .255, .03), '#1f2f50', 0, T0 - .12, 0, 0); add(new THREE.CylinderGeometry(.2, .2, .015, 18, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, .7), '#141c30', 0, T0 - .13, .17, 0); add(new THREE.CircleGeometry(.035, 6), '#ffd45c', 0, T0 - .06, .245, 0); break;
    case 'SWAT': add(dome(.275, .9), '#2a2f36', 0, T0 - .155, 0); add(cyl(.285, .285, .03), '#20242a', 0, T0 - .155, 0); break;
    case 'Medic': add(new THREE.TorusGeometry(.243, .028, 8, 26).rotateX(Math.PI / 2), '#f7f7f2', 0, T0 - .17, 0, 0); { const c1 = add(new THREE.BoxGeometry(.07, .022, .02), '#d9443a', 0, T0 - .17, .27, 0), c2 = add(new THREE.BoxGeometry(.022, .07, .02), '#d9443a', 0, T0 - .17, .27, 0); } break;
    case 'Raider': add(new THREE.TorusGeometry(.243, .034, 8, 26).rotateX(Math.PI / 2), '#a8322a', 0, T0 - .16, 0, 0); add(new THREE.SphereGeometry(.05, 8, 6), '#8a2a22', 0, T0 - .16, -.26, 0); break;
    /* 3D.28 new hats */
    case 'Headlamp': add(new THREE.TorusGeometry(.25, .025, 8, 26).rotateX(Math.PI / 2), '#2b2b2b', 0, T0 - .17, 0, 0); add(new THREE.BoxGeometry(.11, .08, .06), '#3a3f45', 0, T0 - .17, .26); { const l = new THREE.Mesh(new THREE.CircleGeometry(.032, 14), new THREE.MeshBasicMaterial({ color: 0xfff2a8 })); l.position.set(0, T0 - .17, .292); g.add(l); } break;
    case 'GasMask': add(new THREE.SphereGeometry(.17, 16, 12).scale(1.1, .85, .7), '#3d4248', 0, T0 - .34, .17); for (const sx of [-1, 1]) { add(new THREE.TorusGeometry(.05, .014, 6, 16), '#22262b', sx * .085, T0 - .28, .275, 0); const l = new THREE.Mesh(new THREE.CircleGeometry(.045, 14), new THREE.MeshToonMaterial({ color: 0x9fd6e0, gradientMap: grad })); l.position.set(sx * .085, T0 - .28, .277); g.add(l); } add(cyl(.06, .07, .08).rotateX(Math.PI / 2), '#5c6670', 0, T0 - .41, .3); add(new THREE.TorusGeometry(.25, .02, 6, 26).rotateX(Math.PI / 2), '#22262b', 0, T0 - .27, 0, 0); break;
    case 'TactCap': add(dome(.255, .55), '#4b5540', 0, T0 - .12, 0); add(new THREE.CylinderGeometry(.2, .2, .015, 18, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, .75), '#3b4432', 0, T0 - .12, .18, 0); add(new THREE.BoxGeometry(.07, .045, .01), '#c9b98a', 0, T0 - .05, .245, 0); break;
    case 'SwatHelm': add(dome(.285, .92), '#1e2228', 0, T0 - .16, 0); add(cyl(.295, .295, .03), '#15181c', 0, T0 - .16, 0); { const v = new THREE.Mesh(new THREE.CylinderGeometry(.29, .29, .17, 22, 1, true, -Math.PI / 2.6, Math.PI / 1.3), new THREE.MeshToonMaterial({ color: 0x8fb4c8, gradientMap: grad, transparent: true, opacity: .45, side: THREE.DoubleSide })); v.position.set(0, T0 - .25, .005); g.add(v); } break;
    default: return null;
  }
  g.position.set(HEAD.x, 0, HEAD.z); g.rotation.x = -.06; return g;
}
/* ---- hats drawn for the real heads. Each is one mesh (vertex colours), made to the size of the head at the eyebrows; hair above the rim is tucked inside ---- */
const HAT_SHAPE = { bandana: 'N_bandana', cap: 'N_cap', beanie: 'N_beanie', straw: 'N_straw', hard: 'N_hard', bike: 'N_bike', football: 'N_football', army: 'N_army', riot: 'N_riot', headlamp: 'N_headlamp', gasmask: 'N_gasmask', tactcap: 'N_tactcap', swathelm: 'N_swathelm' }, HAT_OLD = { N_bandana: 'Raider', N_cap: 'Police Officer', N_beanie: 'Scavenger', N_straw: 'Farmer', N_hard: 'Engineer', N_bike: 'SWAT', N_football: 'SWAT', N_army: 'Guard', N_riot: 'SWAT', N_headlamp: 'Headlamp', N_gasmask: 'GasMask', N_tactcap: 'TactCap', N_swathelm: 'SwatHelm' },   /* the simple hats, for a figure without its own head model (it failed to load) */
  figHeads = new Map(), figHatG = new Map(), tuckG = new Map();
let figHatM = null, figGlassM = null;
function figHeadBox(a) {   /* the head at the eyebrows: centre, half width, half depth (skull, not big hair), front of the face, top */
  const k = a.fhKey; if (!k || !a.fhead) return null; if (figHeads.has(k)) return figHeads.get(k); const m = a.fhead, P = m.geometry.attributes.position, v = new THREE.Vector3(), b = HEADS[k].brow, sl = (lo, hi) => { const q = [9, -9, 9, -9]; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix); if (v.y < lo || v.y > hi) continue; q[0] = Math.min(q[0], v.x); q[1] = Math.max(q[1], v.x); q[2] = Math.min(q[2], v.z); q[3] = Math.max(q[3], v.z); } return q; };
  let top = -9; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix); top = Math.max(top, v.y); }
  const w = sl(b, b + .05), j = sl(b - .12, b - .06), rx = Math.min(.122, Math.max(.106, (w[1] - w[0]) / 2)), rz = Math.min(.132, Math.max(.115, (w[3] - w[2]) / 2)), cx = (j[0] + j[1]) / 2, cz = Math.min(w[3], .125) + .004 - rz, f = { b, rx, rz, cx, cz, top, face: j[3], hx: (w[1] - w[0]) / 2, hz: (w[3] - w[2]) / 2, hcx: (w[0] + w[1]) / 2, hcz: (w[2] + w[3]) / 2, jx: (j[1] - j[0]) / 2 };
  figHeads.set(k, f); return f;
}
function figHair(a, o) {   /* the head with its hair pressed in under the hat: { rim, H, rx, rz }; null puts the hair back */
  const m = a.fhead; if (!m) return; const full = m.userData.fullHead || m.geometry; if (!o) { m.geometry = full; return; } m.userData.fullHead = full; const key = a.fhKey + '|' + o.key; let g = tuckG.get(key);
  if (!g) { const f = figHeadBox(a), P = full.attributes.position, Q = P.clone(), v = new THREE.Vector3(), inv = m.bindMatrix.clone().invert(); g = new THREE.BufferGeometry(); for (const n in full.attributes) if (n !== 'position') g.setAttribute(n, full.attributes[n]); g.setIndex(full.index); g.boundingSphere = full.boundingSphere;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix); const t = (v.y - o.rim) / o.H; if (t < -.25) continue; const dx = (v.x - f.cx) / o.rx, dz = (v.z - f.cz) / o.rz, d = Math.hypot(dx, dz), tt = Math.max(0, t), s = Math.hypot(d, o.flat ? tt * .8 : tt), lim = .93; if (s <= lim) continue; const k = lim / s, w = Math.min(1, (t + .25) / .25); const e = 1 + (k - 1) * w; v.x = f.cx + dx * o.rx * e; v.z = f.cz + dz * o.rz * e; if (t > 0) v.y = o.rim + t * o.H * k; v.applyMatrix4(inv); Q.setXYZ(i, v.x, v.y, v.z); }
    g.setAttribute('position', Q); tuckG.set(key, g); }
  m.geometry = g;
}
function figHat(a, job) {
  if (!/^N_/.test(job)) job = job === 'Raider' ? 'N_bandana' : job; if (!/^N_/.test(job)) return false; const f = figHeadBox(a); if (!f) return false; const head = boneOf(a, 'head'); if (!head) return false;
  const kind = job.slice(2), key = a.fhKey + '|' + kind; let H = figHatG.get(key);
  if (!H) { const parts = [], glass = [], C = new THREE.Color(), put = (g, c, x = 0, y = 0, z = 0, o = {}) => { g = g.index ? g.toNonIndexed() : g; if (o.s) g.scale(...o.s); if (o.rx) g.rotateX(o.rx); if (o.ry) g.rotateY(o.ry); if (o.rz) g.rotateZ(o.rz); g.translate(f.cx + x, y, f.cz + z); C.set(c); const n = g.attributes.position.count, q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { q[i * 3] = C.r; q[i * 3 + 1] = C.g; q[i * 3 + 2] = C.b; } g.setAttribute('color', new THREE.BufferAttribute(q, 3)); (o.glass ? glass : parts).push(g); };
    const rim = f.b + .022, X = f.rx + .012, Z = f.rz + .012, S = THREE.SphereGeometry, B = THREE.BoxGeometry, K = THREE.CylinderGeometry, R = THREE.TorusGeometry, PI = Math.PI;
    const dome = (c, h, y = rim, k = 1, e = PI / 2) => put(new S(1, 26, 12, 0, PI * 2, 0, e), c, 0, y, 0, { s: [X * k, h, Z * k] }), band = (c, y, h, k = 1.02, k2 = k) => put(new K(1, 1, 1, 30, 1, true).toNonIndexed(), c, 0, y, 0, { s: [X * k, h, Z * k] }), peak = (c, y, len, tilt = .28, w = .86) => { const g = new K(1, 1, .012, 22, 1, false, -PI / 2, PI); g.scale(X * w, 1, len); g.rotateX(tilt); put(g, c, 0, y - Math.sin(tilt) * .01, Z * .72); };
    const curve = (r, y, z0, ry, c) => put(new R(r, .006, 5, 20, ry), c, 0, y, z0);
    let tuck = { rim, H: .15, rx: X, rz: Z };
    switch (kind) {
      case 'bandana': dome('#b8352c', .135); band('#8f241f', rim + .006, .034, 1.03); for (const [x, y, z] of [[.05, .1, .085], [-.045, .105, .08], [0, .13, .03], [.085, .085, .02], [-.085, .085, .02], [.05, .11, -.05], [-.05, .11, -.05]]) put(new S(.011, 6, 5), '#f0e2cf', x, rim + y - .005, z); put(new S(.024, 8, 6), '#8f241f', 0, rim + .005, -Z - .012); put(new B(.022, .085, .01), '#b8352c', .022, rim - .045, -Z - .016, { rz: .35 }); put(new B(.022, .07, .01), '#b8352c', -.02, rim - .038, -Z - .016, { rz: -.4 }); break;
      case 'cap': dome('#34568f', .14); band('#28447a', rim + .006, .036, 1.03); peak('#34568f', rim + .004, .115, .30, .84); put(new S(.018, 10, 6), '#b8352c', 0, rim + .138, 0); break;   /* the blue ball cap with the red button, as in its picture */
      case 'beanie': dome('#b4532f', .16); band('#d98a4a', rim + .012, .05, 1.07); put(new R(1, .16, 6, 30), '#d98a4a', 0, rim + .036, 0, { rx: PI / 2, s: null }); parts.pop(); put(new S(.032, 10, 8), '#efe3cc', 0, rim + .172, 0); break;
      case 'straw': { const prof = [[1.0, 0], [1.35, -.004], [1.75, -.016], [2.0, -.03]], pts = prof.map(([r, y]) => new THREE.Vector2(r, y)); put(new THREE.LatheGeometry(pts, 32), '#e6c76e', 0, rim + .012, 0, { s: [X, 1, Z] }); const pt2 = prof.map(([r, y]) => new THREE.Vector2(r, y - .012)).reverse(); put(new THREE.LatheGeometry(pt2, 32), '#b8924a', 0, rim + .012, 0, { s: [X, 1, Z] }); put(new K(.84, 1.02, .095, 30, 1, true), '#ecd07c', 0, rim + .055, 0, { s: [X, 1, Z] }); put(new S(1, 30, 6, 0, PI * 2, 0, PI / 2), '#f0d88c', 0, rim + .102, 0, { s: [X * .84, .022, Z * .84] }); band('#a5402f', rim + .024, .03, 1.03); tuck = { rim, H: .105, rx: X, rz: Z, flat: 1 }; break; }
      case 'hard': { dome('#f2b01e', .15, rim, 1.05); const g = new K(1, 1, .012, 30); g.scale(X * 1.16, 1, Z * 1.16); put(g, '#d9920f', 0, rim, .006); peak('#d9920f', rim + .002, .07, .16, .95); for (const x of [-.045, 0, .045]) put(new R(1, .1, 5, 18, PI), '#ffd05a', x, rim + .004, 0, { ry: PI / 2, s: null }); parts.splice(-3); for (const x of [-.042, 0, .042]) { const q = Math.sqrt(1 - (x / (X * 1.05)) ** 2), t = new R(1, .012 / .14, 5, 20, PI); t.rotateY(PI / 2); t.scale(.14, .152 * q, Z * 1.055 * q); put(t, '#ffd05a', x, rim, 0); } break; }
      case 'bike': { dome('#2e78b8', .15, rim - .004, 1.06); for (const x of [-.055, 0, .055]) { const q = Math.sqrt(1 - (x / (X * 1.06)) ** 2), t = new R(1, .1, 4, 18, PI * .8); t.rotateZ(PI * .1); t.rotateY(PI / 2); t.scale(.14, .15 * q, Z * 1.05 * q); put(t, '#16324e', x, rim - .002, 0); } band('#e9edf0', rim + .002, .02, 1.075); for (const s of [-1, 1]) put(new B(.008, .13, .012), '#22262b', s * (f.jx + .004), rim - .07, .01, { rz: s * .06 }); break; }
      case 'football': { put(new S(1, 28, 16, 0, PI * 2, 0, PI * .56), '#8c2f39', 0, rim, -.004, { s: [X * 1.12, .16, Z * 1.1] }); for (const s of [-1, 1]) { put(new S(1, 14, 12), '#8c2f39', s * X * 1.0, rim - .055, -.022, { s: [.028, .085, .085] }); put(new K(.02, .02, .012, 10), '#efe9dc', s * (X * 1.0 + .026), rim - .055, -.015, { rz: PI / 2 }); } put(new S(1, 18, 10, PI * .15, PI * .7, PI * .5, PI * .28), '#8c2f39', 0, rim, -.01, { s: [X * 1.1, .16, Z * 1.08], ry: PI }); { const t = new R(1, .13, 4, 24, PI); t.rotateY(PI / 2); t.scale(.12, .165, Z * 1.115); put(t, '#efe9dc', 0, rim, -.004); } for (const y of [-.06, -.1]) { const t = new R(1, .07, 5, 20, PI); t.rotateX(PI / 2); t.scale(X * 1.08, .1, Z * 1.22); put(t, '#d9dde0', 0, rim + y, .0); } put(new B(.012, .05, .012), '#d9dde0', 0, rim - .08, Z * 1.22); break; }
      case 'army': dome('#66733f', .155, rim - .012, 1.08); { const g = new K(1.13, 1.17, .02, 30, 1, true); put(g, '#525d33', 0, rim - .014, 0, { s: [X, 1, Z] }); } band('#434c2b', rim + .02, .018, 1.085); put(new B(.03, .03, .012), '#cdbf92', .05, rim + .03, Z * 1.02); for (const s of [-1, 1]) put(new B(.008, .14, .014), '#3b3526', s * (f.jx + .004), rim - .08, .01, { rz: s * .06 }); break;
      case 'riot': dome('#27303d', .16, rim - .006, 1.1); for (const s of [-1, 1]) put(new S(1, 12, 10), '#27303d', s * X * 1.0, rim - .05, -.02, { s: [.026, .075, .075] }); band('#e8ecef', rim + .024, .016, 1.1); { const g = new K(1.2, 1.16, .15, 24, 1, true, -PI / 2.7, PI / 1.35); put(g, '#a9d3e6', 0, rim - .062, .004, { s: [X, 1, Z], glass: 1 }); const t = new R(1, .045, 5, 24, PI / 1.35); t.rotateX(PI / 2); t.rotateY(-PI / 2 + PI / 2.7 - 0); t.scale(X * 1.2, .1, Z * 1.2); } break;
      case 'headlamp': case 'gasmask': { const hx = f.hx + .004, hz = f.hz + .004, ox = f.hcx - f.cx, oz = f.hcz - f.cz; const strap = (y, c, h, k = 1) => put(new K(1, 1, h, 30, 1, true), c, ox, y, oz, { s: [hx * k, 1, hz * k] });
        if (kind === 'headlamp') { strap(rim + .014, '#2d3138', .028); put(new B(.062, .05, .035), '#d8482f', ox, rim + .016, oz + hz + .014); put(new K(.021, .024, .014, 14), '#fff3b0', ox, rim + .016, oz + hz + .036, { rx: PI / 2 }); tuck = null; }
        else { const fz = f.face - f.cz; put(new S(1, 20, 14), '#3b4248', 0, f.b - .055, fz - .055, { s: [f.jx * .92, .083, .078] }); for (const s of [-1, 1]) { put(new K(.036, .04, .02, 16), '#20252a', s * .044, f.b - .03, fz + .012, { rx: PI / 2 - .1, rz: 0, ry: 0 }); put(new K(.029, .029, .006, 16), '#a7dbe6', s * .044, f.b - .029, fz + .024, { rx: PI / 2 - .1 }); put(new K(.021, .024, .04, 12), '#6b7680', s * .042, f.b - .105, fz + .012, { rx: PI / 2 + .5, ry: s * .5 }); } put(new K(.026, .03, .03, 14), '#565f68', 0, f.b - .092, fz + .024, { rx: PI / 2 + .1 }); strap(f.b - .02, '#20252a', .018, 1.0); tuck = null; } break; }
      case 'tactcap': dome('#b39a68', .13, rim, 1.02); band('#927c50', rim + .008, .026, 1.035); peak('#927c50', rim + .004, .095, .3, .84); put(new B(.05, .032, .01), '#4d5638', 0, rim + .058, Z * .93, { rx: -.42 }); put(new S(.01, 6, 5), '#927c50', 0, rim + .13, 0); tuck = { rim, H: .13, rx: X, rz: Z }; break;
      case 'swathelm': dome('#2b3038', .155, rim - .004, 1.08); band('#1c2026', rim + .004, .03, 1.09); for (const s of [-1, 1]) { put(new K(.036, .036, .03, 14), '#4a525c', s * (X * 1.0 + .006), rim - .055, -.012, { rz: PI / 2 }); put(new B(.012, .05, .02), '#1c2026', s * (X * 1.05), rim - .015, -.012); } put(new B(.13, .05, .03), '#1c2026', 0, rim + .052, Z * 1.02, { rx: -.3 }); for (const s of [-1, 1]) put(new S(1, 12, 8), '#63c7b4', s * .031, rim + .054, Z * 1.02 + .014, { s: [.026, .019, .01] }); break;
      default: return false; }
    const join = (L) => { if (!L.length) return null; const g = new THREE.BufferGeometry(); for (const [n, w] of [['position', 3], ['normal', 3], ['color', 3]]) { let c = 0; for (const p of L) c += p.attributes[n].array.length; const q = new Float32Array(c); let o = 0; for (const p of L) { q.set(p.attributes[n].array, o); o += p.attributes[n].array.length; } g.setAttribute(n, new THREE.BufferAttribute(q, w)); } return g; };
    H = { g: join(parts), glass: join(glass), tuck: tuck && { ...tuck, key: kind } }; figHatG.set(key, H); }
  figHatM ||= new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad, side: THREE.DoubleSide }); figGlassM ||= new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad, transparent: true, opacity: .38, side: THREE.DoubleSide, depthWrite: false });
  const h = new THREE.Group(); h.userData.fig = kind; h.add(new THREE.Mesh(H.g, figHatM)); if (H.glass) h.add(new THREE.Mesh(H.glass, figGlassM));
  /* the hat is built in the head file's rest space, so it goes on the head bone through that file's own bone inverse */
  const sk = a.fhead.skeleton, bi = sk.bones.indexOf(head), im = sk.boneInverses[bi]; h.matrix.copy(im); h.matrixAutoUpdate = false; h.matrixWorldNeedsUpdate = true; head.add(h); a.hat = h; figHair(a, H.tuck); return true;
}
/* heads up: people who stand, talk, walk or hold a weapon look ahead instead of at their feet. The turn is added to the clip's own head keys once, so it costs nothing while playing */
const LOOK_AHEAD = { idle: 17, talk: 15, wave: 15, cheer: 15, walk: 8, walk_f: 8, jog: 4, melee_hold_idle: 10, melee_hold_walk: 6, gun_hold_idle: 10, gun_hold_walk: 6, carry_idle: 10, carry_walk: 6, melee2h_hold_idle: 10, spear_hold_idle: 8, melee_hold_jog: 2, gun_hold_jog: 2 };
function headUp() {
  if (!MALE || !MALE.v2) return; { for (const src of [MALE, FEMALE3D]) { if (!src) continue; const o = SkeletonUtils.clone(src.scene), mx = new THREE.AnimationMixer(o), B = {}; o.traverse((n) => { if (n.isBone) B[n.name] = n; }); o.updateMatrixWorld(true); const q0 = B.head.getWorldQuaternion(new THREE.Quaternion()), fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(q0.clone().invert());
    for (const c of src.animations) { const want = LOOK_AHEAD[c.name]; if (want === undefined) continue; const tr = c.tracks.find((t) => t.name === 'head.quaternion'); if (!tr) continue; const ac = mx.clipAction(c); mx.stopAllAction(); ac.reset().play(); let pit = 0; const N = 8, Ps = []; for (let i = 0; i < N; i++) { ac.time = c.duration * i / N; mx.update(0); o.updateMatrixWorld(true); const f = fwd.clone().applyQuaternion(B.head.getWorldQuaternion(new THREE.Quaternion())); pit += Math.atan2(f.y, Math.hypot(f.x, f.z)) / N; if (i === 0) { Ps.push(B.head.parent.getWorldQuaternion(new THREE.Quaternion())); Ps.push(f); } }
      const d = want * Math.PI / 180 - pit; if (d < .03) continue; const f = Ps[1], ax = new THREE.Vector3(-f.z, 0, f.x).normalize(), W = new THREE.Quaternion().setFromAxisAngle(ax, Math.min(d, .75)), Pw = Ps[0], D = Pw.clone().invert().multiply(W).multiply(Pw), v1 = new Float32Array(tr.values.length), q = new THREE.Quaternion(); for (let i = 0; i < v1.length; i += 4) { q.fromArray(tr.values, i).premultiply(D).toArray(v1, i); } tr.values.set(v1); } mx.uncacheRoot(o); } }
}
/* clearer weapons: thin blades, clubs and handguns thicker and a little longer about the grip */
const GUNS = new Set(['pistol', 'revolver', 'magnum', 'smg', 'bow']), FAT = { knife: [2, 1.9, 1.35], machete: [2, 1.6, 1.12], katana: [1.9, 1.35, 1], golf: [1.9, 1.5, 1], cleaver: [2, 1.5, 1.25], hatchet: [1.6, 1.4, 1.2], crowbar: [1.7, 1.6, 1.05], pipe: [1.4, 1.4, 1.05], pistol: [1.35, 1.3, 1.35], revolver: [1.35, 1.3, 1.35], magnum: [1.3, 1.25, 1.3], smg: [1.35, 1.2, 1.2], spear: [1.4, 1.4, 1], bow: [1.8, 1, 1], sledge: [1.25, 1.25, 1], axe: [1.35, 1.25, 1], roadsign: [1.2, 1.2, 1], shovel: [1.35, 1.35, 1] };
function fatWeapons() { const each = (root) => root.traverse((n) => { if (!n.name || !n.name.startsWith('weapon_')) return; const k = FAT[n.name.slice(7)]; if (!k) return; n.updateMatrix(); const w = new THREE.Matrix4(), bb = new THREE.Box3(), v = new THREE.Vector3(); n.updateWorldMatrix(true, true); w.copy(n.matrixWorld).invert(); n.traverse((q) => { if (!q.isMesh || q.userData.hull) return; const P = q.geometry.attributes.position; for (let i = 0; i < P.count; i++) bb.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(q.matrixWorld).applyMatrix4(w)); }); const c = bb.getCenter(new THREE.Vector3()); const G0 = GUNS.has(n.name.slice(7)) ? c : new THREE.Vector3(c.x, .434, 0), m = n.matrix.clone(); m.multiply(new THREE.Matrix4().makeTranslation(G0.x, G0.y, G0.z)).multiply(new THREE.Matrix4().makeScale(...k)).multiply(new THREE.Matrix4().makeTranslation(-G0.x, -G0.y, -G0.z)); m.decompose(n.position, n.quaternion, n.scale); });
  for (const s of [MALE, FEMALE3D]) if (s) each(s.scene); }
/* mixed hordes: the common zombies wear one of seven sets of clothes. Same model and texture, the cloth recoloured in the shader (not hands, head or blood) */
const ZCLOTH = { walker: 1, walker_f: 1, runner: 2, runner_f: 2 }, ZC_TOP = { 1: ['', '#a07c34', '#74486a', '#94503c', '#aaa392', '#4f6e48', '#50545e'], 2: ['', '#46688c', '#8d8d90', '#b5743c', '#3c3e46', '#4f7359', '#6d5274'] }, ZC_LEG = ['', '#5a4a3a', '#3b4252', '#6e6248', '#4a4a50', '#5b3f38', '#3f5470'];
function hordeMat(src, k, v) { const m = new THREE.MeshToonMaterial({ map: src.body.material.map, gradientMap: grad }), kind = ZCLOTH[k], T = new THREE.Color(ZC_TOP[kind][v]), L = new THREE.Color(ZC_LEG[(v * 3 + (/_f$/.test(k) ? 2 : 0)) % 6 + 1]);
  m.onBeforeCompile = (sh) => { sh.uniforms.zcT = { value: new THREE.Vector3(T.r, T.g, T.b) }; sh.uniforms.zcL = { value: new THREE.Vector3(L.r, L.g, L.b) };
    sh.vertexShader = LIE_GLSL + 'varying vec3 vZc;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvZc = vec3(0.);\n#ifdef USE_SKINNING\nfor (int i = 0; i < 4; i++) { float w = skinWeight[i]; int b = int(skinIndex[i] + .5); if (b == 3 || b == 4 || b == 7 || b == 8 || b == 11 || b == 12) vZc.x += w; else if (b >= 13) vZc.y += w; }\n#else\n{ int b = int(lieR.w + .5); if (b == 3 || b == 4 || b == 7 || b == 8 || b == 11 || b == 12) vZc.x = 1.; else if (b >= 13) vZc.y = 1.; }\n#endif\n');
    sh.fragmentShader = 'uniform vec3 zcT; uniform vec3 zcL; varying vec3 vZc;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 g = pow(max(diffuseColor.rgb, vec3(0.)), vec3(.4545)); float mx = max(g.r, max(g.g, g.b)), mn = min(g.r, min(g.g, g.b)), sat = (mx - mn) / max(mx, .01), body = 1. - smoothstep(.3, .6, vZc.x);
  float leg = step(.5, vZc.y);
  float cloth = ${kind === 1 ? 'mix(smoothstep(.0, .035, g.b - g.g) * smoothstep(.0, .04, g.b - g.r), smoothstep(-.03, .0, g.b - g.g) * smoothstep(.0, .03, g.b - g.r), leg)' : 'mix(smoothstep(.45, .6, sat) * smoothstep(.3, .42, g.r) * step(g.g, g.r * .5), (1. - smoothstep(.32, .42, mx)) , leg)'};
  vec3 c = mix(zcT, zcL, leg) * clamp(mx / ${kind === 1 ? '.48' : 'mix(.72, .27, leg)'}, .45, 1.35); diffuseColor.rgb = mix(diffuseColor.rgb, c, cloth * body); }`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;'); };
  m.customProgramCacheKey = () => 'horde' + kind; return m; }

const headFits = new Map();
function headFit(a) {   // 3D.28: measure this model's head (top of the hair, centre, width) so hats fit any rig, not just the old one
  const hk = a.fhKey || a.src; if (headFits.has(hk)) return headFits.get(hk);   /* 3D.523 a founder's own head is measured on its own mesh */
  let head = null; a.o.traverse((n) => { if (n.isBone && n.name === 'head') head = n; }); const m = a.fhead || a.skin[0]; if (!head || !m) return null;
  a.o.position.set(0, 0, 0); a.o.rotation.set(0, 0, 0); a.o.updateMatrixWorld(true); const hb = new THREE.Vector3(); head.getWorldPosition(hb);
  const v = new THREE.Vector3(), n = m.geometry.attributes.position.count; let top = -1e9, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); if (v.y < hb.y + .02) continue; if (v.y > top) top = v.y; if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.z < z0) z0 = v.z; if (v.z > z1) z1 = v.z; }
  if (top < -1e8) return null; const f = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, top, r: Math.max(x1 - x0, z1 - z0) / 2, hb: hb.y, front: z1, hw: (x1 - x0) / 2 }; headFits.set(hk, f); return f;
}
function addHat(a, job, equipped = false) {   // parent to the head bone, placed at the rest pose
  figHair(a, null);
  if (!HATS_ON && !equipped) { if (a.hat) { a.hat.parent && a.hat.parent.remove(a.hat); a.hat = null; } return; }   // V3D.16: no job hats; equipped hats (the Hat slot) do show
  if (a.hat) { a.hat.parent && a.hat.parent.remove(a.hat); a.hat = null; }
  if (MALE && MALE.v2 && equipped && figHat(a, job)) return;
  const h0 = hatFor(HAT_OLD[job] || job); if (!h0) return; let h = h0;
  if (MALE && MALE.v2) { const f = headFit(a); if (!f) return; const k = f.r / HEAD.r * 1.13; h = new THREE.Group(); h0.position.set(h0.position.x - HEAD.x, -HEAD.top, h0.position.z - HEAD.z); h.add(h0); h.scale.setScalar(k); h.position.set(f.x, f.top + .015 * k, f.z); if (a.fhKey) { const fd = HEADS[a.fhKey], want = fd.brow + HAT_ABOVE_BROW; if (HELM_SHAPES.has(job)) {   /* 3D.529 a full helmet: as wide and deep as the head (not the old hair-sized hat), rim at the eyebrows, crown just over the top of the hair */
        h.scale.set(1, 1, 1); h.position.set(0, 0, 0); h.updateMatrixWorld(true); const b0 = new THREE.Box3().setFromObject(h, true), kx = (f.r + .004) / (Math.max(b0.max.x - b0.min.x, b0.max.z - b0.min.z) / 2); h.scale.set(kx, Math.max(.2, (f.top + .02 - want) / (b0.max.y - b0.min.y)), kx); h.position.set(f.x - (b0.min.x + b0.max.x) / 2 * kx, 0, f.z - (b0.min.z + b0.max.z) / 2 * kx); }
      h.updateMatrixWorld(true); const lo = new THREE.Box3().setFromObject(h, true).min.y; h.position.y += want - lo; } }   /* 3D.28: refit the old hats to the new head; 3D.525 a founder's hat starts above the eyebrows, not at the top of the hair volume */
  let head = null; a.o.traverse((n) => { if (n.isBone && n.name === 'head') head = n; }); if (!head) return;
  a.o.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(a.o.matrixWorld).invert(), m = new THREE.Matrix4().multiplyMatrices(inv, head.matrixWorld).invert();
  h.updateMatrix(); h.applyMatrix4(m); head.add(h); a.hat = h;
}
/* ---------------- 3D.28 gear looks: accessories as small toon pieces on the bones; clothing recolours the shirt ----------------
   Accessories: glasses, goggles, dog tags, lucky charm (neck), lifting gloves (hands), running shoes (feet), back brace (waist).
   Clothing: light pieces swap the shirt colour (shader hue window, so shading and folds stay); heavy armour adds the plate parts. */
const sliceFits = new Map();
function sliceFit(a, key, test) {   // extents of the skinned rest-pose vertices that pass test(v) (model space)
  const k = key + '|' + (a.src === FEMALE3D ? 'f' : 'm'); if (sliceFits.has(k)) return sliceFits.get(k); const m = a.skin[0]; if (!m) return null;
  a.o.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(a.o.matrixWorld).invert(), v = new THREE.Vector3(), n = m.geometry.attributes.position.count;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, c = 0;
  for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (!test(v)) continue; c++; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); }
  const f = c ? { x0, x1, y0, y1, z0, z1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, cz: (z0 + z1) / 2 } : null; sliceFits.set(k, f); return f;
}
function boneOf(a, name) { let b = null; a.o.traverse((n) => { if (n.isBone && n.name === name) b = n; }); return b; }
function attachTo(a, bone, g) {   // g is built in model space at the rest pose; keep its world placement once parented to the bone
  a.o.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(a.o.matrixWorld).invert(), m = new THREE.Matrix4().multiplyMatrices(inv, bone.matrixWorld).invert();
  g.updateMatrix(); g.applyMatrix4(m); bone.add(g); return g;
}
function bonePos(a, name) { const b = boneOf(a, name); if (!b) return null; a.o.updateMatrixWorld(true); const v = new THREE.Vector3(); b.getWorldPosition(v); return v.applyMatrix4(new THREE.Matrix4().copy(a.o.matrixWorld).invert()); }
/* An accessory's pieces joined into one mesh per colour and one outline per width: a town in packs costs a few draws a person, not twenty */
function accMerge(g) {
  const inv = new THREE.Matrix4(), list = []; g.updateMatrixWorld(true); inv.copy(g.matrixWorld).invert(); g.traverse((m) => { if (m.isMesh && !m.userData.hull) list.push(m); }); if (!list.length) return g;
  const by = new Map(), hulls = new Map(), put = (map, k, geo) => { if (!map.has(k)) map.set(k, []); map.get(k).push(geo); }, res = new THREE.Group();
  for (const m of list) { const geo = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrixWorld).applyMatrix4(inv), h = m.children.find((c) => c.userData.hull); put(by, m.material, geo); if (h) put(hulls, h.material, geo); }
  const one = (list, mat) => { const q = mergeGeometries(list); return q && new THREE.Mesh(q, mat); }, made = [...by].map(([mat, l]) => one(l, mat)), outl = [...hulls].map(([mat, l]) => { const h = one(l, mat); if (h) { h.userData.hull = true; h.castShadow = false; h.frustumCulled = false; } return h; });
  if ([...made, ...outl].some((m) => !m)) return g; res.add(...made, ...outl); res.position.copy(g.position); res.quaternion.copy(g.quaternion); res.scale.copy(g.scale); return res;
}
function accFor(a, id) {   // -> [[bone, group], ...]
  const f = headFit(a); if (!f) return []; const M = (c) => toon(c), out = [];
  const mesh = (geo, c, x, y, z, hull = .006) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); if (hull) addHull(m, hull); return m; };
  /* 25 Dec, art polish: soft-edged pieces and curved straps in place of plain boxes and straight rods */
  const soft = (w, h, d, k = .3) => new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * k), tube = (pts, rad, c, hull = .004) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 18, rad, 6), c, 0, 0, 0, hull);
  const r = f.r, eyeY = f.hb + (f.top - f.hb) * .3, fz = f.front;
  if (id === 'glasses' || id === 'goggles') {
    const g = new THREE.Group(), gog = id === 'goggles', lr = r * (gog ? .25 : .19), dx = r * (gog ? .36 : .33), y = gog ? eyeY + r * .42 : eyeY;
    for (const sx of [-1, 1]) {
      g.add(mesh(new THREE.TorusGeometry(lr, r * (gog ? .06 : .028), 8, 20), gog ? '#4a4f55' : '#4a2f1c', f.x + sx * dx, y, fz - r * (gog ? .1 : .17), gog ? .006 : .003));
      const lens = mesh(new THREE.CircleGeometry(lr * .9, 20), gog ? '#7fd3e8' : '#d8eef5', f.x + sx * dx, y, fz - r * (gog ? .095 : .165), 0); lens.material = new THREE.MeshToonMaterial({ color: gog ? 0x7fd3e8 : 0xe6f4f8, gradientMap: grad, transparent: true, opacity: gog ? .85 : .45 }); g.add(lens);
    }
    g.add(mesh(new THREE.BoxGeometry(dx * .7, r * .05, r * .05), gog ? '#3a3a3a' : '#2a1d14', f.x, y + (gog ? 0 : r * .04), fz - r * (gog ? .1 : .17), 0));
    if (gog) { const band = mesh(new THREE.TorusGeometry(f.hw * 1.02, r * .06, 6, 30).rotateX(Math.PI / 2), '#5b3a22', f.x, y, f.z, 0); band.scale.set(1, 1, (fz - f.z) / f.hw * 1.02); g.add(band); }
    out.push(['head', g]);
  }
  if (id === 'dogtags' || id === 'charm') {
    const n = bonePos(a, 'neck'), c = bonePos(a, 'chest'); if (n && c) {
      const yb = c.y + (n.y - c.y) * .45, ch = sliceFit(a, 'chestband', (v) => Math.abs(v.y - yb) < .03 && Math.abs(v.x - n.x) < f.hw * .9), nk = sliceFit(a, 'neckband', (v) => Math.abs(v.y - (n.y + .01)) < .02 && Math.abs(v.x - n.x) < f.hw);
      if (ch && nk) { const g = new THREE.Group(), col = id === 'charm' ? '#c9a24a' : '#b9c0c4', fz2 = ch.z1 + r * .15, top = n.y + .01;
        const zAt = (y) => { const q = sliceFit(a, 'neckl' + Math.round((y - yb) * 200), (v) => Math.abs(v.y - y) < .025 && Math.abs(v.x - n.x) < f.hw * .5); return (q ? q.z1 + r * .16 : fz2); }, hx = (nk.x1 - nk.x0) * .46;
        for (const sx of [-1, 1]) g.add(tube([[n.x + sx * hx, top, nk.cz], [n.x + sx * hx * .92, top - (top - yb) * .22, zAt(top - (top - yb) * .22) - r * .05], [n.x + sx * hx * .55, top - (top - yb) * .62, zAt(top - (top - yb) * .62)], [n.x, yb + r * .06, fz2 + r * .02]], r * .026, col, 0));
        if (id === 'dogtags') for (const k of [0, 1]) { const t = mesh(soft(r * .2, r * .3, r * .05, .45), '#d5dadd', n.x + (k - .5) * r * .12, yb - r * .06 - k * r * .05, fz2 + r * .04 + k * r * .04, .004); t.rotation.z = (k - .5) * .5; g.add(t); }
        else { const hs = mesh(new THREE.TorusGeometry(r * .13, r * .045, 8, 16, Math.PI * 1.45), '#d6a93f', n.x, yb - r * .12, fz2 + r * .05, .004); hs.rotation.z = Math.PI * .775 - Math.PI / 2 - Math.PI * .5 + Math.PI * .5; g.add(hs); g.add(mesh(new THREE.SphereGeometry(r * .055, 8, 6), '#4f9a3d', n.x + r * .16, yb - r * .02, fz2 + r * .06, .003)); }
        out.push(['chest', g]); } }
  }
  if (id === 'gloves') for (const side of ['L', 'R']) { const h = bonePos(a, 'hand' + side); if (!h) continue; const hf = sliceFit(a, 'hand' + side, (v) => v.distanceTo(h) < r * .55 && v.y < h.y + r * .05);
    if (hf) { const g = new THREE.Group(), w = (hf.x1 - hf.x0) * .64, h2 = (hf.y1 - hf.y0) * .56, d = (hf.z1 - hf.z0) * .62, s = mesh(new THREE.SphereGeometry(1, 14, 10), '#3b3f45', hf.cx, hf.cy + h2 * .18, hf.cz, 0); s.scale.set(w, h2 * .92, d); g.add(s);
      const cuff = mesh(new THREE.CylinderGeometry(1, .94, r * .2, 14), '#c23b32', hf.cx, hf.y1 + r * .02, hf.cz, 0); cuff.scale.set(w * .92, 1, d * .92); g.add(cuff); out.push(['hand' + side, g]); } }
  if (id === 'shoes') for (const side of ['L', 'R']) { const ft = bonePos(a, 'foot' + side); if (!ft) continue; const sf = sliceFit(a, 'foot' + side, (v) => v.y < ft.y + r * .15 && Math.sign(v.x - f.x) === Math.sign(ft.x - f.x) && Math.abs(v.x - ft.x) < r * .7);
    if (sf) { const g = new THREE.Group(), w = (sf.x1 - sf.x0) * 1.14, d = (sf.z1 - sf.z0) * 1.18, hgt = (sf.y1 - sf.y0) * .92; g.add(mesh(soft(w, hgt, d, .42), '#a9c23a', sf.cx, sf.y0 + hgt / 2, sf.cz)); g.add(mesh(soft(w * 1.04, hgt * .26, d * 1.03, .4), '#ece7dc', sf.cx, sf.y0 + hgt * .11, sf.cz, 0)); out.push(['foot' + side, g]); } }
  if (id === 'belt') { const p = bonePos(a, 'pelvis'), c = bonePos(a, 'chest'); if (p && c) { const y = p.y + (c.y - p.y) * .3, wf = sliceFit(a, 'waist', (v) => Math.abs(v.y - y) < r * .08 && Math.abs(v.x - p.x) < f.hw * 1.05);
    if (wf) { const g = new THREE.Group(), rx = (wf.x1 - wf.x0) / 2 * 1.13, rz = (wf.z1 - wf.z0) / 2 * 1.16, hoop = (c, h, dy, k) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, h, 28, 1, true), new THREE.MeshToonMaterial({ color: c, gradientMap: grad, side: THREE.DoubleSide })); b.scale.set(rx * k, 1, rz * k); b.position.set(wf.cx, y + dy, wf.cz); g.add(b); };
      hoop(0x35302d, r * .56, 0, 1); hoop(0xc9742e, r * .03, r * .20, 1.012); hoop(0xc9742e, r * .03, -r * .20, 1.012); g.add(mesh(soft(r * .62, r * .46, r * .10), '#4a443f', wf.cx, y, wf.cz + rz)); out.push(['pelvis', g]); } } }
  /* 3D.28 new accessories (low detail, one or two boxes each) */
  const torso = () => { const p = bonePos(a, 'pelvis'), n = bonePos(a, 'neck'); if (!p || !n) return null; const y = p.y + (n.y - p.y) * .55, t = sliceFit(a, 'torso', (v) => Math.abs(v.y - y) < r * .1 && Math.abs(v.x - p.x) < f.hw * 1.1); return t && { p, n, y, t }; };
  if (id === 'backpack' || id === 'hikerpack') { const T = torso(); if (T) { const g = new THREE.Group(), big = id === 'hikerpack', w = (T.t.x1 - T.t.x0) * (big ? .82 : .72), h = (T.n.y - T.p.y) * (big ? .95 : .7), d = r * (big ? .55 : .42), z = T.t.z0 - d / 2 + r * .04, y = T.y - h * .08;
    const c1 = big ? '#3f6b4a' : '#d2503a', c2 = big ? '#2f5038' : '#2f6fb0', c3 = big ? '#8a5a30' : '#7c2a20', zb = z - d / 2;
    g.add(mesh(soft(w, h, d, big ? .32 : .46), c1, T.p.x, y, z, .008));
    g.add(mesh(soft(w * .98, h * .34, d * 1.06, .42), big ? '#4c7d58' : '#e0654c', T.p.x, y + h * .34, z - d * .02, .006));   /* the lid */
    g.add(mesh(soft(w * .7, h * .36, d * .4, .4), c2, T.p.x, y - h * .2, zb - d * .06, .006)); g.add(mesh(soft(w * .5, r * .05, r * .05), '#e3b04b', T.p.x, y - h * .1, zb - d * .26, 0));   /* the front pocket and its zip */
    for (const sx of [-1, 1]) { if (big) g.add(mesh(soft(r * .24, h * .42, d * .62, .42), c2, T.p.x + sx * (w / 2 + r * .06), y - h * .16, z, .006));   /* side pockets */
      g.add(mesh(soft(r * .09, h * .34, r * .06), c3, T.p.x + sx * w * .24, y + h * .16, zb - d * .06, 0)); g.add(mesh(soft(r * .13, r * .11, r * .08), '#e3b04b', T.p.x + sx * w * .24, y + h * .02, zb - d * .08, 0)); }   /* the lid's straps and buckles */
    if (big) { g.add(mesh(new THREE.CylinderGeometry(d * .3, d * .3, w * 1.12, 14).rotateZ(Math.PI / 2), '#c08a4e', T.p.x, y + h * .6, z, .008)); for (const sx of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(d * .325, d * .325, r * .1, 14).rotateZ(Math.PI / 2), c3, T.p.x + sx * w * .32, y + h * .6, z, 0)); }
    else g.add(tube([[T.p.x - w * .14, y + h * .49, z], [T.p.x, y + h * .62, z], [T.p.x + w * .14, y + h * .49, z]], r * .04, c3));   /* the carry loop */
    for (const sx of [-1, 1]) { const sxp = T.p.x + sx * (T.t.x1 - T.t.x0) * .3, at = (yy, k) => sliceFit(a, 'strap' + id + k + sx, (v) => Math.abs(v.y - yy) < r * .12 && Math.abs(v.x - sxp) < r * .12), sh = sliceFit(a, 'strapT' + id + sx, (v) => Math.abs(v.x - sxp) < r * .1 && v.y > T.y && v.y < f.hb + r * .2), y1 = T.y + (T.n.y - T.y) * .55, y2 = T.y - h * .2, q1 = at(y1, 1), q2 = at(y2, 2), top = sh ? Math.min(sh.y1, T.n.y + r * .1) : T.n.y;
      const o = r * .05; g.add(tube([[sxp, y + h * .36, z + d * .4], [sxp, top + o, (T.t.z0 + T.t.z1) / 2 - r * .1], [sxp, top - r * .1, (T.t.z0 + T.t.z1) / 2 + (T.t.z1 - T.t.z0) * .3 + o], [sxp, y1, (q1 ? q1.z1 : T.t.z1) + o], [sxp + sx * r * .06, y2, (q2 ? q2.z1 : T.t.z1) + o], [sxp + sx * r * .1, y2 - r * .14, (q2 ? q2.z1 : T.t.z1) - r * .16]], r * .075, c3, .004)); }
    out.push(['chest', g]); } }
  if (id === 'toolbelt' || id === 'medpouch') { const p = bonePos(a, 'pelvis'), c = bonePos(a, 'chest'); if (p && c) { const y = p.y + (c.y - p.y) * .3, wf = sliceFit(a, 'waist', (v) => Math.abs(v.y - y) < r * .08 && Math.abs(v.x - p.x) < f.hw * 1.05);
    if (wf) { const g = new THREE.Group(), rx = (wf.x1 - wf.x0) / 2 * 1.1, rz = (wf.z1 - wf.z0) / 2 * 1.12, med = id === 'medpouch';
      const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, r * .26, 28, 1, true), new THREE.MeshToonMaterial({ color: med ? 0x2b2b2b : 0x8a5a2a, gradientMap: grad, side: THREE.DoubleSide })); b.scale.set(rx, 1, rz); b.position.set(wf.cx, y, wf.cz); g.add(b);
      g.add(mesh(soft(r * .24, r * .24, r * .08), '#c9a24a', wf.cx, y, wf.cz + rz, .004));
      const at = (deg, out2) => { const A = deg * Math.PI / 180, h = new THREE.Group(); h.position.set(wf.cx + Math.sin(A) * (rx + out2), y, wf.cz + Math.cos(A) * (rz + out2)); h.rotation.y = Math.atan2(Math.sin(A) / rx, Math.cos(A) / rz); g.add(h); return h; };   /* a spot round the belt, facing out */
      if (med) for (const [dg, k] of [[142, 1], [38, .74]]) { const h = at(dg, r * .1); h.add(mesh(soft(r * .62 * k, r * .52 * k, r * .3, .3), '#c9402f', 0, -r * .14, 0)); h.add(mesh(soft(r * .64 * k, r * .2 * k, r * .33, .3), '#a83226', 0, r * .04, 0, 0)); h.add(mesh(new THREE.CylinderGeometry(r * .15 * k, r * .15 * k, r * .02, 16).rotateX(Math.PI / 2), '#f6f2e8', 0, -r * .2 * k, r * .155, 0)); for (const [bw, bh] of [[.2, .07], [.07, .2]]) h.add(mesh(new THREE.BoxGeometry(r * bw * k, r * bh * k, r * .02), '#d9443a', 0, -r * .2 * k, r * .17, 0)); }
      else { for (const dg of [44, -44, 150]) { const h = at(dg, r * .08); h.add(mesh(soft(r * .38, r * .42, r * .24, .3), '#6b4226', 0, -r * .16, 0)); h.add(mesh(soft(r * .4, r * .16, r * .27, .35), '#8a5a30', 0, -r * .02, 0, 0)); }
        { const h = at(-150, r * .1); h.add(mesh(new THREE.CylinderGeometry(r * .045, r * .055, r * .75, 8), '#c68a4d', 0, -r * .3, 0, .004)); h.add(mesh(soft(r * .4, r * .16, r * .16, .25), '#9aa5ad', 0, r * .1, 0, .005)); } }   /* a hammer in its loop */
      out.push(['pelvis', g]); } } }
  if (id === 'watch') { const h = bonePos(a, 'handL'), fa = bonePos(a, 'forearmL'); if (h && fa) { const wp = h.clone().lerp(fa, .2), ax = fa.clone().sub(h).normalize(), wf = sliceFit(a, 'wrist', (v) => v.distanceTo(wp) < r * .3 && Math.abs(v.clone().sub(wp).dot(ax)) < r * .06);
    if (wf) { const g = new THREE.Group(), rr = Math.max(wf.z1 - wf.z0, wf.x1 - wf.x0) * .5 + r * .025, in2 = new THREE.Group(); in2.position.set(wf.cx, wf.cy, wf.cz); in2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax);
      in2.add(mesh(new THREE.CylinderGeometry(rr, rr, r * .12, 16), '#7b4a28', 0, 0, 0, .004)); const sx = Math.sign(wf.cx - f.x) || 1, face = new THREE.Group(); face.rotation.y = sx * .9; in2.add(face);
      face.add(mesh(new THREE.CylinderGeometry(r * .14, r * .14, r * .06, 16).rotateX(Math.PI / 2), '#d6a93f', 0, 0, rr + r * .02, .004)); face.add(mesh(new THREE.CylinderGeometry(r * .1, r * .1, r * .02, 16).rotateX(Math.PI / 2), '#f6f2e8', 0, 0, rr + r * .055, 0)); g.add(in2); out.push(['forearmL', g]); } } }
  if (id === 'kneepads') for (const side of ['L', 'R']) { const k = bonePos(a, 'shin' + side); if (!k) continue; const kf = sliceFit(a, 'knee' + side, (v) => Math.abs(v.y - k.y) < r * .1 && v.distanceTo(k) < r * .6);
    if (kf) { const g = new THREE.Group(); const w = kf.x1 - kf.x0, d = kf.z1 - kf.z0; g.add(mesh(soft(w * .86, r * .5, r * .16, .45), '#4a5058', kf.cx, k.y, kf.z1 + r * .01)); g.add(mesh(soft(w * .56, r * .32, r * .12, .45), '#7f8a94', kf.cx, k.y + r * .02, kf.z1 + r * .08, .004)); for (const dy of [-.16, .16]) { const st = mesh(new THREE.CylinderGeometry(1, 1, r * .07, 16), '#8a5a30', kf.cx, k.y + dy * r, kf.cz, 0); st.scale.set(w * .5, 1, d * .52); g.add(st); } out.push(['shin' + side, g]); } }
  if (id === 'walkie') { const T = torso(); if (T) { const g = new THREE.Group(), x = T.p.x + (T.t.x1 - T.t.x0) * .26, y = T.y + (T.n.y - T.y) * .35, z = T.t.z1 + r * .08; g.add(mesh(soft(r * .28, r * .44, r * .16, .25), '#4a5058', x, y, z)); g.add(mesh(new THREE.CylinderGeometry(r * .03, r * .03, r * .32, 6), '#23272c', x + r * .07, y + r * .36, z, 0)); g.add(mesh(soft(r * .18, r * .1, r * .02), '#9be08a', x, y + r * .11, z + r * .08, 0)); out.push(['chest', g]); } }
  return out.map(([bn, g]) => [bn, accMerge(g)]);
}
/* 3D.560 Denny Marsh as a Walker (45-STORY-OPENING-SLOWER.md §9, Path A): a hairnet, a lunch-cook's apron and a name tag, DENNY, on the
   ordinary Walker model. Low detail like the accessories: a net cap over the hair, the apron's bib on the chest and its skirt on the hips, the tag pinned on the bib. */
let DN_TAG = null;
function dennyTagMat() { if (DN_TAG) return DN_TAG; const c = document.createElement('canvas'); c.width = 128; c.height = 48; const x = c.getContext('2d');
  x.fillStyle = '#f4f1e6'; x.fillRect(0, 0, 128, 48); x.fillStyle = '#c0392b'; x.fillRect(0, 0, 128, 10); x.fillStyle = '#222'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DENNY', 64, 30);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (DN_TAG = new THREE.MeshBasicMaterial({ map: t })); }
function dennyLook(a) {
  if (a.dennyOn || !MALE || !MALE.v2) return; const keep = [a.o.position.clone(), a.o.rotation.clone(), a.o.scale.clone()]; a.o.position.set(0, 0, 0); a.o.rotation.set(0, 0, 0); a.o.scale.set(1, 1, 1); a.o.updateMatrixWorld(true);   /* measured at size 1: a Walker is drawn 1.156 big, and headFit is in world units */
  const f = headFit(a); if (!f) { a.o.position.copy(keep[0]); a.o.rotation.copy(keep[1]); a.o.scale.copy(keep[2]); return; } a.dennyOn = true; const r = f.r, K = 'dn_' + ((a.src && a.src.zkey) || 'z') + '_';
  const parts = [], mesh = (geo, c, x, y, z, hull = .005) => { const m = new THREE.Mesh(geo, toon(c)); m.position.set(x, y, z); if (hull) addHull(m, hull); return m; };
  { const g = new THREE.Group(), net = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * .5), new THREE.MeshToonMaterial({ color: 0xece8dc, gradientMap: grad, transparent: true, opacity: .7 }));
    net.scale.set(f.hw * 1.04, (f.top - f.hb) * .44, r * 1.02); net.position.set(f.x, f.hb + (f.top - f.hb) * .62, f.z - r * .1); g.add(net);
    const band = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 6, 24), toon('#f2efe6')); band.rotation.x = Math.PI / 2; band.scale.set(f.hw * 1.04, r * 1.02, 1); band.position.set(f.x, f.hb + (f.top - f.hb) * .62, f.z - r * .1); g.add(band); parts.push(['head', g]); }
  const p = bonePos(a, 'pelvis'), n = bonePos(a, 'neck');
  if (p && n) { const yc = p.y + (n.y - p.y) * .55, t = sliceFit(a, K + 'torso', (v) => Math.abs(v.y - yc) < r * .1 && Math.abs(v.x - p.x) < f.hw * 1.1), yw = p.y + (n.y - p.y) * .12, w = sliceFit(a, K + 'hips', (v) => Math.abs(v.y - yw) < r * .1 && Math.abs(v.x - p.x) < f.hw * 1.2);
    if (t) { const g = new THREE.Group(), bw = (t.x1 - t.x0) * .62, top = p.y + (n.y - p.y) * .86, bot = p.y + (n.y - p.y) * .28, fz = t.z1 + r * .02;
      g.add(mesh(new THREE.BoxGeometry(bw, top - bot, r * .05), '#e6e0cf', t.cx, (top + bot) / 2, fz));
      g.add(mesh(new THREE.BoxGeometry(bw * .34, (top - bot) * .22, r * .02), '#cfc6ad', t.cx + bw * .16, bot + (top - bot) * .25, fz + r * .03, 0));   /* a pocket */
      g.add(mesh(new THREE.BoxGeometry(bw * .18, (top - bot) * .12, r * .02), '#8d6b45', t.cx - bw * .2, bot + (top - bot) * .55, fz + r * .03, 0));   /* an old gravy stain */
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(bw * .66, bw * .25), dennyTagMat()); tag.position.set(t.cx - bw * .1, bot + (top - bot) * .8, fz + r * .035); g.add(tag);
      for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(r * .07, n.y - top + r * .1, r * .04), '#d9d2bd', t.cx + sx * bw * .42, (n.y + top) / 2 + r * .04, fz - r * .02, 0));   /* the neck straps */
      parts.push(['chest', g]); }
    if (w) { const g = new THREE.Group(), sw = (w.x1 - w.x0) * .9, top = yw + r * .2, bot = yw - r * 1.3, fz = w.z1 + r * .1;
      const sk = mesh(new THREE.BoxGeometry(sw, top - bot, r * .05), '#e6e0cf', w.cx, (top + bot) / 2, fz); sk.rotation.x = -.14; g.add(sk);
      g.add(mesh(new THREE.BoxGeometry((w.x1 - w.x0) * 1.08, r * .12, (w.z1 - w.z0) * 1.08), '#d9d2bd', w.cx, top, w.cz, 0)); parts.push(['pelvis', g]); } }
  a.dennyParts = []; for (const [bn, g] of parts) { const b = boneOf(a, bn); if (b) a.dennyParts.push(attachTo(a, b, g)); }
  a.o.position.copy(keep[0]); a.o.rotation.copy(keep[1]); a.o.scale.copy(keep[2]); a.o.updateMatrixWorld(true);
}
/* 24 Dec, the boss that comes back (src/game/10m-comes-back.js): what the last fight left in it. Once away: a stitched cut over the face and an arrow in the shoulder;
   twice: a length of rebar through the back; three times or more: a second arrow and a rope still tied round it. Fixed to the bones as Denny's things are (dennyLook). */
function nemLook(a, n) {
  if (a.nemN === n || !MALE || !MALE.v2) return; const keep = [a.o.position.clone(), a.o.rotation.clone(), a.o.scale.clone()]; a.o.position.set(0, 0, 0); a.o.rotation.set(0, 0, 0); a.o.scale.set(1, 1, 1); a.o.updateMatrixWorld(true);
  const back = () => { a.o.position.copy(keep[0]); a.o.rotation.copy(keep[1]); a.o.scale.copy(keep[2]); a.o.updateMatrixWorld(true); }, f = headFit(a), p = bonePos(a, 'pelvis'), nk = bonePos(a, 'neck'); if (!f || !p || !nk) return back(); a.nemN = n;
  const r = f.r, parts = [], K = 'nm_' + ((a.src && a.src.zkey) || 'z') + '_', mesh = (geo, c, hull = .006) => { const m = new THREE.Mesh(geo, toon(c)); if (hull) addHull(m, hull); return m; };
  const arrow = (x, y, z, rx, rz) => { const g = new THREE.Group(), L = r * 2.1, sh = mesh(new THREE.CylinderGeometry(r * .07, r * .07, L, 6), '#a9793f'); sh.position.y = L / 2 - r * .4; g.add(sh);
    for (const t of [0, Math.PI / 2]) { const v = mesh(new THREE.BoxGeometry(r * .42, r * .5, r * .04), '#e0523f', .004); v.position.y = L - r * .55; v.rotation.y = t; g.add(v); } g.rotation.set(rx, 0, rz); g.position.set(x, y, z); const h = new THREE.Group(); h.add(g); return h; };
  { const g = new THREE.Group(), y0 = f.hb + (f.top - f.hb) * .5, fz = f.front + r * .02, cut = mesh(new THREE.BoxGeometry(r * .12, r * 1.05, r * .1), '#b3202a', 0); cut.position.set(f.x + r * .34, y0, fz - r * .1); cut.rotation.z = -.35; g.add(cut);
    for (let i = -1; i <= 1; i++) { const st = mesh(new THREE.BoxGeometry(r * .42, r * .07, r * .12), '#1d1a18', 0); st.position.set(f.x + r * .34 + i * r * .11, y0 + i * r * .3, fz - r * .08); st.rotation.z = -.35; g.add(st); } parts.push(['head', g]); }
  const yc = p.y + (nk.y - p.y) * .72, t = sliceFit(a, K + 'chest', (v) => Math.abs(v.y - yc) < r * .14 && Math.abs(v.x - p.x) < f.hw * 1.6);
  if (t) { parts.push(['chest', arrow(t.cx + (t.x1 - t.x0) * .3, yc + r * .5, t.cz - r * .1, -.5, -.55)]);
    if (n >= 2) { const g = new THREE.Group(), L = (t.z1 - t.z0) + r * 2.6, bar = mesh(new THREE.CylinderGeometry(r * .1, r * .1, L, 7), '#8d8f94'); bar.rotation.x = Math.PI / 2 - .3; bar.position.set(t.cx - (t.x1 - t.x0) * .2, yc - r * .1, t.cz); g.add(bar); parts.push(['chest', g]); }
    if (n >= 3) { parts.push(['chest', arrow(t.cx - (t.x1 - t.x0) * .34, yc + r * .4, t.cz - r * .1, -.75, .4)]); const yw = p.y + (nk.y - p.y) * .3, w = sliceFit(a, K + 'waist', (v) => Math.abs(v.y - yw) < r * .12 && Math.abs(v.x - p.x) < f.hw * 1.6);
      if (w) { const g = new THREE.Group(); for (const dy of [-.1, .12]) { const rp = mesh(new THREE.TorusGeometry(1, .06, 6, 26), '#d9c08a', 0); rp.rotation.x = Math.PI / 2; rp.scale.set((w.x1 - w.x0) * .54, (w.z1 - w.z0) * .56, r); rp.position.set(w.cx, yw + dy * r, w.cz); g.add(rp); } parts.push(['pelvis', g]); } } }
  for (const [bn, g] of parts) { const b = boneOf(a, bn); if (b) attachTo(a, b, g); } back();
}
function accFree(a) { for (const g of a.accParts || []) { g.parent && g.parent.remove(g); g.traverse((m) => m.geometry && m.geometry.dispose()); } a.accParts = []; }   /* the shapes are this person's own: freed when it comes off, and with the person or the picture */
function setAccessory(a, id) {   // add / swap the accessory pieces
  { const od = a.outKey && OUTFIT3D[a.outKey]; if (od && ((id === 'gloves' && od.gloves) || (id === 'shoes' && od.boots))) id = null; }   /* 3D.509 */
  if (a.accId === (id || null)) return; accFree(a); a.accId = id || null;   /* 3D.176 bug A1: this list was called a.acc, the same name as the animation clock in tickMixer; it turned the clock into text, and anyone off screen at that moment (or wearing an accessory) never animated again */ if (!id || !MALE || !MALE.v2) return;
  const keep = [a.o.position.clone(), a.o.rotation.clone()]; a.o.position.set(0, 0, 0); a.o.rotation.set(0, 0, 0);
  for (const [bn, g] of accFor(a, id)) { const b = boneOf(a, bn); if (b) a.accParts.push(attachTo(a, b, g)); }
  a.o.position.copy(keep[0]); a.o.rotation.copy(keep[1]); a.o.updateMatrixWorld(true);
}
/* 3D.94 clothing shapes, two ways to compare (owner: "show me both"):
   rigid = add-on pieces fixed to bones (vest panels on the chest, pads on the shoulders, a collar), sized from the body;
   shell = a whole outfit: the body's own torso skin pushed out a little, skinned to the same bones, so it bends with the body. */
function clothShell(a, col, off = .026) {
  const m = a.skin[0]; if (!m || !m.skeleton) return null; const B = m.skeleton.bones, bi = (n) => B.findIndex((b) => b.name === n);
  const keep = new Set(['chest', 'neck', 'pelvis'].map(bi).filter((i) => i >= 0)), g0 = m.geometry, P = g0.attributes.position, N = g0.attributes.normal, SI = g0.attributes.skinIndex, SW = g0.attributes.skinWeight;
  const f = headFit(a), p = bonePos(a, 'pelvis'), n = bonePos(a, 'neck'); if (!f || !p || !n) return null;
  a.o.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(a.o.matrixWorld).invert(), v = new THREE.Vector3(), yLo = p.y + (n.y - p.y) * .02, yHi = n.y - (n.y - p.y) * .02;
  const ok = new Uint8Array(P.count);
  for (let i = 0; i < P.count; i++) { let best = -1, bw = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (w > bw) { bw = w; best = SI.getComponent(i, k); } }
    if (!keep.has(best)) continue; m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (v.y < yLo || v.y > yHi) continue; ok[i] = 1; }
  const idx = g0.index ? g0.index.array : Array.from({ length: P.count }, (_, i) => i), map = new Int32Array(P.count).fill(-1), tri = [], pos = [], nor = [], si = [], sw = [];
  for (let t = 0; t < idx.length; t += 3) { const a0 = idx[t], a1 = idx[t + 1], a2 = idx[t + 2]; if (!(ok[a0] && ok[a1] && ok[a2])) continue;
    for (const q of [a0, a1, a2]) { if (map[q] < 0) { map[q] = pos.length / 3; pos.push(P.getX(q) + N.getX(q) * off, P.getY(q) + N.getY(q) * off, P.getZ(q) + N.getZ(q) * off); nor.push(N.getX(q), N.getY(q), N.getZ(q)); for (let k = 0; k < 4; k++) { si.push(SI.getComponent(q, k)); sw.push(SW.getComponent(q, k)); } } tri.push(map[q]); } }
  if (!tri.length) return null;
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); geo.setIndex(tri);
  const sm = new THREE.SkinnedMesh(geo, new THREE.MeshToonMaterial({ color: new THREE.Color(col), gradientMap: grad })); sm.bind(m.skeleton, m.bindMatrix); sm.frustumCulled = false; m.parent.add(sm); return sm;
}
function clothRigid(a, col) {   // vest panels front and back on the chest, shoulder pads, a collar
  const f = headFit(a), p = bonePos(a, 'pelvis'), n = bonePos(a, 'neck'); if (!f || !p || !n) return [];
  const r = f.r, out = [], M = (c) => toon(c), mesh = (geo, c, x, y, z) => { const o = new THREE.Mesh(geo, M(c)); o.position.set(x, y, z); addHull(o, .006); return o; };
  const yc = p.y + (n.y - p.y) * .55, t = sliceFit(a, 'torso', (v) => Math.abs(v.y - yc) < r * .1 && Math.abs(v.x - p.x) < f.hw * 1.1); if (!t) return [];
  const w = (t.x1 - t.x0) * 1.04, h = (n.y - p.y) * .72, y = p.y + (n.y - p.y) * .5, g = new THREE.Group(), dark = new THREE.Color(col).multiplyScalar(.75).getStyle();
  g.add(mesh(new THREE.BoxGeometry(w, h, r * .14), col, t.cx, y, t.z1 + r * .03)); g.add(mesh(new THREE.BoxGeometry(w, h, r * .14), col, t.cx, y, t.z0 - r * .03));
  for (const sx of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(r * .14, h * .8, (t.z1 - t.z0) * .9), dark, t.cx + sx * (w / 2 - r * .02), y - h * .05, t.cz));
  g.add(mesh(new THREE.BoxGeometry(w * .55, h * .28, r * .06), dark, t.cx, y + h * .08, t.z1 + r * .12));   // chest plate
  out.push(['chest', g]);
  const nk = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(f.hw * .78, f.hw * .9, r * .28, 16, 1, true), new THREE.MeshToonMaterial({ color: new THREE.Color(dark), gradientMap: grad, side: THREE.DoubleSide })); c.position.set(n.x, n.y - r * .05, (t.z0 + t.z1) / 2); nk.add(c); out.push(['chest', nk]);
  for (const sd of ['L', 'R']) { const u = bonePos(a, 'upperarm' + sd); if (!u) continue; const sg = new THREE.Group(), pad = mesh(new THREE.SphereGeometry(r * .36, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark, u.x, u.y + r * .05, u.z); pad.scale.set(1.1, .8, 1.1); sg.add(pad); out.push(['upperarm' + sd, sg]); }
  return out;
}
function setOutfit(a, id, mode) {   // 3D.94 compare: mode 'rigid' | 'shell' | '' (off)
  if (a.outKey === id + '|' + mode) return; for (const g of a.outfit || []) g.parent && g.parent.remove(g); a.outfit = []; a.outKey = id + '|' + mode; if (!id || !mode || !MALE || !MALE.v2) return;
  const col = CLOTHES[id] || '#556'; const keep = [a.o.position.clone(), a.o.rotation.clone()]; a.o.position.set(0, 0, 0); a.o.rotation.set(0, 0, 0); a.o.updateMatrixWorld(true);
  if (mode === 'shell') { const sm = clothShell(a, col); if (sm) a.outfit.push(sm); }
  else for (const [bn, g] of clothRigid(a, col)) { const b = boneOf(a, bn); if (b) a.outfit.push(attachTo(a, b, g)); }
  a.o.position.copy(keep[0]); a.o.rotation.copy(keep[1]); a.o.updateMatrixWorld(true);
}
const CLOTHES = { foundry: '#a4553a', toll: '#3a3a40', quar: '#5d6b44', helix: '#e6eaec', green: '#d8c9a0', hollow: '#4a3f52', jacket: '#3d5f91', leather: '#6b4226', hockey: '#e6e1d4', biker: '#2c2c31', riot: '#3b4a5a', kevlar: '#4b5540', military: '#5d6b44', plate: '#5a5a55',
  hoodie: '#8a8f96', raincoat: '#f2c230', firecoat: '#b8432f', hazmat: '#c9d34a', ghillie: '#6b7a3a', tactical: '#3f4636', swatarmor: '#262a30' };   // 3D.28 new clothing
/* 3D.31 looks: skin tone, hair colour and hairstyle per survivor (v2 models), together with the Clothing shirt colour.
   One shader on the v2 texture: skin = the peach areas scaled to the new tone (shading kept), hair = the near-black brown
   areas recoloured by brightness, shirt = the hue window from 3D.28. Hairstyles are low-detail toon pieces on the head bone. */
const SKIN2 = ['#f8d8c0', '#efc09e', '#d9a077', '#b07a52', '#85553a', '#5a3826'];
const HAIR2 = ['#1d1817', '#3d2616', '#6e4528', '#8e3c1f', '#c4642f', '#dcb974', '#a9a59d'];
const STYLES = { m: ['short', 'short', 'mohawk', 'afro', 'spiky', 'bun', 'long'], f: ['base', 'long', 'ponytail', 'bun', 'afro', 'long', 'ponytail'] };
function look2(s) { const L = lookOf(s); if (L.v !== 2) { const r = Math.imul((s.id || 1) + 977, 2654435761) >>> 0; L.sk = r % SKIN2.length; L.hr = (r >>> 7) % HAIR2.length; L.hs = (r >>> 13) % 7; L.v = 2; } { const fk = headOf(s); if (fk && HEADS[fk]) { if (HEADS[fk].sk != null) L.sk = HEADS[fk].sk; L.skc = HEADS[fk].skc || null; } } return L; }   /* 3D.523 a founder's arms and hands match the skin of the head */
const clothMats = {}, SKIN_REF2 = { m: new THREE.Color('#efc09e'), f: new THREE.Color('#e6b587') }, HAIR_REF_LUM = .016;
const headZones = new Map();
function headZone(a) {   // 3D.31: where the face is, in the model's rest space, so hair recolouring skips the eyes
  if (headZones.has(a.src)) return headZones.get(a.src); const f = headFit(a), m = a.skin[0]; if (!f || !m) return null;
  a.o.updateMatrixWorld(true); const M = new THREE.Matrix4().copy(a.o.matrixWorld).invert().multiply(m.matrixWorld);
  const z = { M, brow: f.hb + (f.top - f.hb) * .46, cz: f.z, cx: f.x, hw: f.hw }; headZones.set(a.src, z); return z;
}
const LIE_GLSL = '#ifndef USE_SKINNING\nattribute vec4 lieR;\n#endif\n';   /* a frozen body (lieLighter) */
const SHORTS3D = {}, SLEEVE3D = {},   /* short sleeves painted on the upper arm, down to this height */
   FLORAL3D = {};   /* 3D.148 soft clothes are painted on the survivor's own clothes: shorts turn the legs below this height to skin, a floral shirt gets flowers */
/* 3D.154 the painted layer. Cloth (shirt, sleeves, trousers, gloves, boots) is painted on the survivor's own body by body part
   (read from the skin weights), so it cannot tear and follows every clip; only the chunky hard pieces stay a 3D model.
   top/legs/hand/foot: colours. sleeve: 'long' | 'short' | 'none' (bare arms). shorts: bare shins. pat: 'check' | 'stripe' on the legs, 'flower' | 'hoop' on the top (pat2 = its second colour). arm: sleeve colour when not the top's. */
const PAINT3D = {
  hivis: { top: '#adaba6', sleeve: 'short', legs: '#e3c88f', hand: '#e8c97f', foot: '#b98d4c' },
  chef: { top: '#f4f2ee', sleeve: 'short', waist: .5, legs: '#f0f0f0', pat: 'check', pat2: '#55555a', hand: '#d9444a', foot: '#3c3c40' },
  garden: { top: '#f5d51f', sleeve: 'short', legs: '#adb26f', hand: '#bd9e6e', foot: '#9a7b52' },
  medic: { top: '#57bdb0', sleeve: 'short', legs: '#57bdb0', hand: '#1fcff7', foot: '#e3e3e3' },
  mechanic: { top: '#7587ad', sleeve: 'short', legs: '#7587ad', hand: '#fabd12', foot: '#9a744a' },
};
const PANTS3D = { toll: '#1d1f24', foundry: '#3b3836', quar: '#5d6b44', green: '#7a5a3c', hollow: '#2e2833' }, CAMO3D = { quar: 1 };   /* 3D.144 owner: a shirt and a trouser colour per faction; Quarantine Command in green-and-brown camouflage; the Toll Kings dark */
function clothMaterial(fem, id, lk, zone, suit = null) {   // the v2 texture with skin, hair and (Clothing) shirt recoloured; suit: everything below the neck that isn't skin in one colour (under a 3D armour set)
  const col = CLOTHES[id], sk = lk ? lk.sk : -1, skc = lk && lk.skc || '', hr = lk ? lk.hr : -1, pt = PANTS3D[id] || null, cm = CAMO3D[id] ? 1 : FLORAL3D[id] ? 2 : 0, shy = SHORTS3D[id] || 0, sly = SLEEVE3D[id] || 0, pn = (suit === 'paint' && PAINT3D[id]) || null, key = (pn ? 'P' + id + '|' : '') + skc + (fem ? 'f' : 'm') + (col || '') + '|' + sk + '|' + hr + (zone ? zone === NOHAIR ? 'n' : 'z' : '') + (suit || '') + (suit && SUITSKIN3D[id] ? 'k' : '') + (pt || '') + cm + (shy ? 'h' : '') + (sly ? 'v' + sly : ''); if (clothMats[key]) return clothMats[key];
  const src = fem ? FEMALE3D : MALE, m = new THREE.MeshToonMaterial({ map: src.body.material.map, gradientMap: grad });
  const c = new THREE.Color(col || '#000'), su = suit && !pn ? new THREE.Color(suit) : null, ref = SKIN_REF2[fem ? 'f' : 'm'], st = skc ? new THREE.Color(skc) : sk >= 0 ? new THREE.Color(SKIN2[sk]) : ref, ht = hr >= 0 ? new THREE.Color(HAIR2[hr]) : null;
  m.onBeforeCompile = (sh) => { { const V = (c, on = 1) => { if (!c) return new THREE.Vector4(0, 0, 0, 0); if (c === 'skin') return new THREE.Vector4(0, 0, 0, 2); const k = new THREE.Color(c); return new THREE.Vector4(k.r, k.g, k.b, on); }, q = pn || {}, armC = q.arm || q.top;
      sh.uniforms.pTop = { value: V(q.top) }; sh.uniforms.pUp = { value: q.sleeve === 'none' ? V('skin') : V(armC) }; sh.uniforms.pFore = { value: q.sleeve === 'long' ? V(armC) : pn ? V('skin') : V(null) }; sh.uniforms.pHand = { value: V(q.hand) }; sh.uniforms.pLeg = { value: V(q.legs) }; sh.uniforms.pShin = { value: q.shorts ? V('skin') : V(q.shin || q.legs) }; sh.uniforms.pFoot = { value: V(q.foot) };
      sh.uniforms.pPat = { value: new THREE.Vector4(q.pat === 'check' ? 1 : q.pat === 'stripe' ? 2 : 0, q.pat === 'flower' ? 1 : q.pat === 'hoop' ? 2 : 0, q.waist || .47, pn ? 1 : 0) }; sh.uniforms.pPat2 = { value: V(q.pat2 || '#111') }; }
    sh.uniforms.shirt = { value: new THREE.Vector3(c.r, c.g, c.b) }; sh.uniforms.suit = { value: su ? new THREE.Vector3(su.r, su.g, su.b) : new THREE.Vector3(-1, 0, 0) }; sh.uniforms.suitSk = { value: su && SUITSKIN3D[id] ? 1 : 0 }; { const pc = pt ? new THREE.Color(pt) : null; sh.uniforms.pants = { value: pc ? new THREE.Vector3(pc.r, pc.g, pc.b) : new THREE.Vector3(-1, 0, 0) }; sh.uniforms.camo = { value: cm }; sh.uniforms.shortsY = { value: shy }; sh.uniforms.sleeveY = { value: sly || 9 }; sh.uniforms.skinC = { value: new THREE.Vector3(st.r, st.g, st.b) }; } sh.uniforms.skinK = { value: new THREE.Vector3(st.r / ref.r, st.g / ref.g, st.b / ref.b) }; sh.uniforms.hairT = { value: ht ? new THREE.Vector3(ht.r, ht.g, ht.b) : new THREE.Vector3(-1, 0, 0) }; sh.uniforms.zhM = { value: zone ? zone.M : new THREE.Matrix4() }; sh.uniforms.zhZ = { value: new THREE.Vector4(zone ? zone.brow : -1e9, zone ? zone.cz : 1e9, zone ? zone.cx : 0, zone ? zone.hw * .5 : 0) };
    sh.vertexShader = LIE_GLSL + 'uniform mat4 zhM; varying vec3 vZh; varying float vPy; varying float vPx; varying vec4 vPa; varying vec4 vPb; varying vec3 vPp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvZh = (zhM * vec4(position, 1.)).xyz; vPy = position.y; vPx = abs(position.x); vPp = position; vPa = vec4(0.); vPb = vec4(0.);\n#ifdef USE_SKINNING\nfor (int i = 0; i < 4; i++) { float w = skinWeight[i]; int b = int(skinIndex[i] + .5); if (b == 5 || b == 9) vPa.x += w; else if (b == 6 || b == 10) vPa.y += w; else if (b == 7 || b == 8 || b == 11 || b == 12) vPa.z += w; else if (b == 3 || b == 4) vPa.w += w; else if (b == 13 || b == 16) vPb.x += w; else if (b == 14 || b == 17) vPb.y += w; else if (b == 15 || b == 18) vPb.z += w; }\n#else\nif (dot(lieR.xyz, lieR.xyz) > 0.) { int b = int(lieR.w + .5); vPp = lieR.xyz; vPy = vPp.y; vPx = abs(vPp.x); if (b == 5 || b == 9) vPa.x = 1.; else if (b == 6 || b == 10) vPa.y = 1.; else if (b == 7 || b == 8 || b == 11 || b == 12) vPa.z = 1.; else if (b == 3 || b == 4) vPa.w = 1.; else if (b == 13 || b == 16) vPb.x = 1.; else if (b == 14 || b == 17) vPb.y = 1.; else if (b == 15 || b == 18) vPb.z = 1.; }\n#endif\n');   /* 3D.154 vPa = upper arm, forearm, hand, head; vPb = thigh, shin, foot (how much of this vertex each body part owns) */
    sh.fragmentShader = 'uniform vec4 pTop, pUp, pFore, pHand, pLeg, pShin, pFoot, pPat, pPat2; varying vec4 vPa; varying vec4 vPb; varying vec3 vPp;\nuniform vec3 shirt; uniform vec3 suit; uniform float suitSk; uniform vec3 pants; uniform float camo; uniform float shortsY; uniform float sleeveY; varying float vPx; uniform vec3 skinC; varying float vPy; uniform vec3 skinK; uniform vec3 hairT; uniform vec4 zhZ; varying vec3 vZh;\nvec3 zhHsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-10)),d/(q.x+1e-10),q.x);}\n' +
      sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 lin = diffuseColor.rgb, h = zhHsv(lin), sc = zhHsv(pow(max(lin, vec3(0.)), vec3(.4545)));
  float skinM = step(.03, sc.x) * step(sc.x, .115) * step(.18, sc.y) * (1. - step(.53, sc.y)) * step(.55, sc.z);
  float hairM = step(.02, sc.x) * step(sc.x, .15) * step(${fem ? '.38' : '.5'}, sc.y) * (1. - step(${fem ? '.36' : '.29'}, sc.z)) * max(max(step(zhZ.x, vZh.y), step(vZh.z, zhZ.y)), step(zhZ.w, abs(vZh.x - zhZ.z)));   /* not the eyes: above the brow or behind the head's middle */
  ${fem ? 'float headY = step(zhZ.x - .07, vZh.y); hairM = max(hairM, step(.085, sc.x) * step(sc.x, .17) * step(.6, sc.y) * step(.55, sc.z) * headY);   /* 3D.124 her yellow hair streaks and ponytail (the same yellow as her shirt) count as hair on the head */' : 'float headY = 0.;'}
  float shirtM = ${col ? (fem ? 'step(.052, h.x) * step(h.x, .16) * step(.72, h.y) * step(.28, h.z) * (1. - headY)' : 'step(.24, h.x) * step(h.x, .42) * step(.3, h.y) * step(.08, h.z)') : '0.'} * (1. - skinM);
  vec3 o = mix(lin, min(lin * skinK, vec3(1.)), skinM);
  if (hairT.x >= 0.) { float l = clamp(dot(lin, vec3(.3, .59, .11)) / ${fem ? (HAIR_REF_LUM * 1.9).toFixed(3) : HAIR_REF_LUM.toFixed(3)}, .55, ${fem ? '1.1' : '1.7'}); o = mix(o, hairT * l, hairM); }
  float pantsM = step(.52, h.x) * step(h.x, .70) * step(.25, h.y) * (1. - skinM) * (1. - hairM) * step(vPy, .9);   /* the blue jeans */
  vec3 sC = shirt, pC = pants;
  if (camo > 1.5) { vec3 q = vZh * 30.; float n = sin(q.x * 1.9 + sin(q.y * 1.4) * 1.5) * sin(q.y * 2.1 + sin(q.z * 1.2 + q.x * .8) * 1.5); if (n > .62) sC = n > .86 ? vec3(.9, .3, .05) : vec3(1., .78, .1); }   /* a Hawaiian shirt: yellow flowers with orange hearts */
  else if (camo > .5) { vec3 q = vZh * 26.; float n = sin(q.x * 1.7 + sin(q.y * 1.3) * 1.6) * sin(q.y * 1.9 + sin(q.z * 1.1 + q.x * .7) * 1.6) + .55 * sin(q.z * 2.3 + q.x * .9 + q.y * .6);
    vec3 cc = n > .42 ? vec3(.078, .058, .035) : n < -.38 ? vec3(.028, .045, .02) : n > .05 ? vec3(.115, .14, .058) : vec3(.07, .095, .04); sC = cc; pC = cc; }
  o = mix(o, sC * min(1.25, h.z / ${fem ? '.72' : '.25'}), shirtM);
  o = mix(o, sC * clamp(sc.z / .8, .6, 1.15), skinM * step(sleeveY, vPy) * step(vPy, .86) * step(.105, vPx));
  if (pants.x >= 0.) o = mix(o, (vPy < shortsY ? skinC * .9 : pC) * clamp(h.z / .22, .6, 1.3), pantsM);
  if (suit.x >= 0.) o = mix(o, suit * mix(clamp(h.z / .3, .55, 1.3), .92, skinM), (1. - skinM * (1. - suitSk * step(vPy, .86))) * (1. - hairM) * step(vPy, .9));   /* 3D.148 a full suit (beekeeper) covers the arms too: no bare skin shows through a gap in the sleeve */
  if (pPat.w > .5) {   /* 3D.154 the painted layer, by body part */
    float limb = vPa.x + vPa.y + vPa.z + vPb.x + vPb.y + vPb.z, part = max(max(max(vPa.x, vPa.y), max(vPa.z, vPb.x)), max(max(vPb.y, vPb.z), max(vPa.w, 1. - limb - vPa.w)));
    vec4 pc = vec4(0.); float isLeg = 0., isTop = 0.;
    if (vPa.w >= part) pc = vec4(0.); else if (vPa.z >= part) pc = pHand; else if (vPa.y >= part) pc = pFore; else if (vPa.x >= part) pc = pUp; else if (vPb.z >= part) pc = pFoot; else if (vPb.y >= part) { pc = pShin; isLeg = 1.; } else if (vPb.x >= part) { pc = pLeg; isLeg = 1.; } else if (vPy < pPat.z) { pc = pLeg; isLeg = 1.; } else { pc = pTop; isTop = 1.; pc.w *= (1. - skinM); }
    if (pUp.w > .5 && pUp.w < 1.5 && (vPa.x >= part || vPa.y >= part)) isTop = 1.;
    vec3 k = pc.w > 1.5 ? skinC * .92 : pc.rgb;
    if (pc.w > .5 && pc.w < 1.5) {
      if (isLeg > .5 && pPat.x > .5 && pPat.x < 1.5) { vec3 g = floor(vPp * 34.); if (mod(g.x + g.y + g.z, 2.) < .5) k = pPat2.rgb; }
      if (isLeg > .5 && pPat.x > 1.5) { if (fract(vPp.x * 26.) < .3) k = pPat2.rgb; }
      if (isTop > .5 && pPat.y > .5 && pPat.y < 1.5) { vec3 q = vPp * 30.; float n = sin(q.x * 1.9 + sin(q.y * 1.4) * 1.5) * sin(q.y * 2.1 + sin(q.z * 1.2 + q.x * .8) * 1.5); if (n > .62) k = n > .86 ? vec3(.9, .3, .05) : pPat2.rgb; }
      if (isTop > .5 && pPat.y > 1.5) { if (fract(vPy * 9.) < .38) k = pPat2.rgb; } }
    o = mix(o, k, step(.5, pc.w) * (1. - hairM * vPa.w)); }
  diffuseColor.rgb = o; }`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= diffuseColor.rgb;'); };
  m.customProgramCacheKey = () => 'look2' + (fem ? 'f' : 'm') + (col ? 's' : '');   // suit is a uniform: same program
  return (clothMats[key] = nightLit(m, .32));
}
/* THE WARDROBE (speed on phones, 24 Dec): the 20 heads, 38 outfits and 17 armours are about 1 MB each. All of them used to load at every start (95 files,
   105 MB, some 400 MB of pictures in memory), though a town shows a handful. Now each one loads the first time somebody wears it, like the zombies
   (zWaiting): the start waits for what the town's own people wear, a newcomer appears once their head and clothes are in, and a survivor who changes
   clothes keeps the old ones until the new ones are in. The test pages ask for everything (armorsReady). */
const WARD = {}, WARD_WAIT = 8000, FACTION_ARMOR = new Set(['foundry', 'toll', 'quar', 'helix', 'green', 'hollow']);   /* the armours that are not also an outfit (an outfit always wins, so the other armour files are never worn) */
const wardPics = new Map();   /* a picture taken before the clothes were in -> how to take it again */
const skinnedIn = (g) => { let r = null; toonScene(g.scene, null, true); g.scene.updateMatrixWorld(true); g.scene.traverse((n) => { if (n.isSkinnedMesh && !r) r = n; }); return r; };
const WARD_KIND = {
  h: [(k) => HEADS[k].url, (k, m) => { const d = HEADS[k]; if (d.size && d.size !== 1) sizeHead(m, d); toneHead(m); d.skc = headSkin(m, d.brow); if (d.skc) { const kk = d.fem ? .91 : .97; d.skc = '#' + [1, 3, 5].map((i) => Math.round(parseInt(d.skc.slice(i, i + 2), 16) * kk).toString(16).padStart(2, '0')).join(''); } /* the body's skin texels run a little brighter than the head's: calibrated so the arms match the cheeks */ HEAD_SRC[k] = m; }],
  a: [(id) => `assets/characters/ai3d_v2/armor_${id}_m3.glb`, (id, m) => { ARMOR3D[id] = m; }],
  m: [(id) => OUTFIT3D[id].url, (id, m) => { OUTFIT_SRC[id] = m; }],
  f: [(id) => OUTFIT3D[id].furl, (id, m) => { OUTFIT_SRCF[id] = m; }] };
function wardLoad(kind, id) {   /* one file, once; after a failure (no signal) it is asked for again half a minute later */
  const key = kind + ':' + id, e = WARD[key]; if (e && (!e.failed || performance.now() - e.failed < 30000)) return e;
  const n = WARD[key] = { ok: false, failed: 0, t0: performance.now(), p: null }, [url, put] = WARD_KIND[kind];
  n.p = load(url(id)).then((g) => { const m = skinnedIn(g); if (!m) throw new Error('no body in the file'); put(id, m); n.ok = true; wardArrived(); }).catch((err) => { console.warn('wardrobe', key, err); n.failed = performance.now(); if (ready) wardArrived(); });
  return n;
}
const wardWait = (kind, id) => { const e = wardLoad(kind, id); return !e.ok && !e.failed; };   /* true while the file is on its way */
function gearWait(id, fem) { if (!CHAR_V2 || !id) return false; const od = OUTFIT3D[id]; return od ? wardWait(fem && od.furl && FEMALE3D ? 'f' : 'm', id) : FACTION_ARMOR.has(id) && wardWait('a', id); }
const femOf = (s) => { try { return !!(s.id && isFemale(s)); } catch (e) { return false; } };
function personWait(s) {   /* someone new: are their head and clothes still on their way? */
  if (!CHAR_V2) return false; const k = s.id ? headOf(s) : null, h = !!k && wardWait('h', k), g = gearWait(s.eq && s.eq.armor, femOf(s)); return h || g; }
function personLate(s) {   /* the same, but never longer than a few seconds: on a bad signal they come in plain clothes and change later */
  if (!personWait(s)) return false; const now = performance.now(); if (!s.id) return true; const t = lateT.get(s) || (lateT.set(s, now), now); return now - t < WARD_WAIT; }
const lateT = new WeakMap();
const wardHas = (kind, id) => { wardLoad(kind, id); return WARD[kind + ':' + id].ok; };   /* the file is in (not on its way, and not failed) */
const gearHas = (id, fem) => { if (!CHAR_V2 || !id) return true; const od = OUTFIT3D[id]; return od ? wardHas(fem && od.furl && FEMALE3D ? 'f' : 'm', id) : !FACTION_ARMOR.has(id) || wardHas('a', id); };
const headHas = (s) => { const k = CHAR_V2 && s.id ? headOf(s) : null; return !k || wardHas('h', k); }, personHas = (s) => { const h = headHas(s), g = gearHas(s.eq && s.eq.armor, femOf(s)); return h && g; };
/* a raider waits for the faction's armour too, but only a moment, because it can already hit: then it comes in plain raider clothes and puts the armour on when it is in (syncZombies) */
const RAID_WAIT = 2500, raidKit = (z) => (z.type === 'raider' && !z.worker && FAC_GEAR3D[z.fk || z.fac]) || null;
function raidLate(z) { const k = raidKit(z); if (!k || !gearWait(k, false)) return false; const now = performance.now(), t = lateT.get(z) || (lateT.set(z, now), now); return now - t < RAID_WAIT; }
let raidT = 0; function raidSoon(now) {   /* the armour of a raid that is due is fetched beforehand */
  if (!CHAR_V2 || now - raidT < 5000) return; raidT = now; const S = G.S; if (S.day >= 4 && S.day + S.hour / 24 > S.nextRaid - .5) gearWait('toll', false);
  for (const k in S.fac || {}) if (FAC_GEAR3D[k] && S.fac[k] && S.fac[k].raidAt) gearWait(FAC_GEAR3D[k], false); }
setInterval(() => { if (ready && !document.hidden) for (const key in WARD) if (WARD[key].failed) wardLoad(key[0], key.slice(2)); }, 10000);   /* a file that could not be fetched is asked for again (wardLoad: at most every half minute): somebody is without their head or clothes */
function wardArrived() {   /* something new in the wardrobe: whoever was waiting for it puts it on, and pictures taken without it are taken again */
  if (!ready) return; for (const [s, a] of people) if (a.skin && a.src && a.src !== LITE) { try { if (s.id) founderHead(a, s); a.clothSig = null; } catch (e) { console.warn('wardrobe', e); } }
  for (const [url, again] of [...wardPics]) { const u = again(); if (u === url) continue; wardPics.delete(url); if (!u) continue;
    const fix = () => { for (const im of document.querySelectorAll('img')) if (im.src === url) im.src = u; }; fix(); for (const t of [1, 3, 8, 20, 60]) setTimeout(fix, t * 1000); }   /* again over the next minute, as zPicLater does: a card still waiting in line */
}
let wardN = 0; const wardMark = (url, again) => { const u = url + '#w' + (++wardN); wardPics.set(u, () => again(u)); return u; }, NO_PIC = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';   /* the mark makes each waiting picture's address its own */
const wardAll = () => Promise.all([...Object.keys(HEADS).map((k) => ['h', k]), ...[...FACTION_ARMOR].map((k) => ['a', k]), ...Object.entries(OUTFIT3D).flatMap(([k, d]) => d.furl && FEMALE3D ? [['m', k], ['f', k]] : [['m', k]])].map(([a, b]) => wardLoad(a, b).p));
/* 3D.96 converter-made armour sets, fitted to the male rig by tools/art/b3d/fit_armor.py. Bound to the wearer's own skeleton
   (bones matched by name, the set's bind pose), so they bend with every clip. */
let ARMOR3D_DONE = false, ARMOR3D_ASK = null;   /* 3D.151 the Gear test page waits for every fitted armour (asking is what loads them all) */
const HEAD3D = { quar: 1, helix: 1, foundry: 1, green: 1, hollow: 1 }, ARMOR3D = {}, SUIT3D = { riot: '#262b35', helix: '#e6eaec', skisuit: '#f07a12', chef: '#efece4', medic: '#25978a', mechanic: '#2f4170', garden: '#5f7a35', hivis: '#c9a46a', swatarmor: '#262a30', military: '#5d6b44', knight: '#3c3f47', samurai: '#2b2b3d' }, SUITSKIN3D = { skisuit: 1 }, FAC_GEAR3D = { foundry: 'foundry', toll: 'toll', quar: 'quar', helix: 'helix', green: 'green', hollow: 'hollow' };   /* 3D.142 the owner's Tripo kits, one per faction (Helix: a white suit under the hood and harness) */   // the undersuit colour: shirt, trousers and boots under the set
function setArmor3D(a, id) {
  const key = id && ARMOR3D[id] && (a.src === MALE || a.src === FEMALE3D) ? id : '';
  if ((a.arm3dKey || '') === key) return; if (a.arm3d) { a.arm3d.parent && a.arm3d.parent.remove(a.arm3d); a.arm3d = null; } a.arm3dKey = key; if (!key) return;
  const m = a.skin[0]; if (!m || !m.skeleton) return; const src = ARMOR3D[key], by = {}; for (const b of m.skeleton.bones) by[b.name] = b;
  const bones = src.skeleton.bones.map((b) => by[b.name]); if (bones.some((b) => !b)) return;
  const sm = new THREE.SkinnedMesh(src.geometry, src.material); sm.position.copy(src.position); sm.quaternion.copy(src.quaternion); sm.scale.copy(src.scale);
  m.parent.add(sm); sm.updateMatrixWorld(true); sm.bind(new THREE.Skeleton(bones, src.skeleton.boneInverses), src.bindMatrix); sm.frustumCulled = false; a.arm3d = sm;
}
/* 3D.508 (W319) an outfit = a full skinned mesh made on the survivor's own body, bound to its skeleton by bone name; the body under it is swapped for a head-and-neck-only copy */
const OUTFIT3D = { firecoat: { url: 'assets/characters/ai3d_v2/outfit_firecoat_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_firecoat_f3.glb', gloves: true, boots: true },
  jacket: { url: 'assets/characters/ai3d_v2/outfit_workjacket_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_workjacket_f3.glb', gloves: false, boots: false }, hoodie: { url: 'assets/characters/ai3d_v2/outfit_hoodie_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_hoodie_f3.glb', gloves: false, boots: false },
  leather: { url: 'assets/characters/ai3d_v2/outfit_leather_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_leather_f3.glb', gloves: false, boots: false }, kevlar: { url: 'assets/characters/ai3d_v2/outfit_kevlar_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_kevlar_f3.glb', gloves: false, boots: false },
  riot: { url: 'assets/characters/ai3d_v2/outfit_riot_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_riot_f3.glb', gloves: true, boots: true },
  biker: { url: 'assets/characters/ai3d_v2/outfit_biker_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_biker_f3.glb', gloves: true, boots: true }, hazmat: { url: 'assets/characters/ai3d_v2/outfit_hazmat_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_hazmat_f3.glb', gloves: true, boots: true }, tactical: { url: 'assets/characters/ai3d_v2/outfit_tactical_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_tactical_f3.glb', gloves: false, boots: true },
  swatarmor: { url: 'assets/characters/ai3d_v2/outfit_swatarmor_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_swatarmor_f3.glb', gloves: true, boots: true }, military: { url: 'assets/characters/ai3d_v2/outfit_military_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_military_f3.glb', gloves: true, boots: true },
  raincoat: { url: 'assets/characters/ai3d_v2/outfit_raincoat_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_raincoat_f3.glb', gloves: false, boots: true }, hivis: { url: 'assets/characters/ai3d_v2/outfit_hivis_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_hivis_f3.glb', gloves: false, boots: false }, chef: { url: 'assets/characters/ai3d_v2/outfit_chef_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_chef_f3.glb', gloves: false, boots: true },
  mechanic: { url: 'assets/characters/ai3d_v2/outfit_mechanic_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_mechanic_f3.glb', gloves: false, boots: false }, garden: { url: 'assets/characters/ai3d_v2/outfit_garden_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_garden_f3.glb', gloves: false, boots: true },
  medic: { url: 'assets/characters/ai3d_v2/outfit_medic_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_medic_f3.glb', gloves: false, boots: false }, hockey: { url: 'assets/characters/ai3d_v2/outfit_sportspads_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_sportspads_f3.glb', gloves: false, boots: false }, ghillie: { url: 'assets/characters/ai3d_v2/outfit_ghillie_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_ghillie_f3.glb', gloves: false, boots: false }, plate: { url: 'assets/characters/ai3d_v2/outfit_scrapplate_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_scrapplate_f3.glb', gloves: false, boots: false },
  skisuit: { url: 'assets/characters/ai3d_v2/outfit_parka_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_parka_f3.glb', gloves: false, boots: true },
  knight: { url: 'assets/characters/ai3d_v2/outfit_knight_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_knight_f3.glb', gloves: true, boots: true }, samurai: { url: 'assets/characters/ai3d_v2/outfit_samurai_m3.glb', furl: 'assets/characters/ai3d_v2/outfit_samurai_f3.glb', gloves: true, boots: true } }   /* 3D.518+ (W319) Knight and Samurai */   /* 3D.517 (W319) the Winter Parka */   /* 3D.516 (W319 batch 4) four more */   /* 3D.515 (W319 batch 3) five more */   /* 3D.513 (W319 batch 2) five more */   /* 3D.511 (W319 batch 1) five more */   /* 3D.509 an outfit with its own gloves / boots hides the gloves / shoes item's look (stats still count) */, OUTFIT_SRC = {}, OUTFIT_SRCF = {}, OUTFIT_HEAD = new Map();   /* 3D.520 OUTFIT_SRCF = the same outfits fitted on the female body (outfit_<k>_f3.glb); an id without one keeps the old female look */
const hasOutfit = (id, fem) => !!(id && OUTFIT3D[id] && (!fem || OUTFIT_SRCF[id] || gearWait(id, true))), outfitOf = (a, id) => a.src === MALE ? hasOutfit(id, false) : !!FEMALE3D && a.src === FEMALE3D && hasOutfit(id, true);
function subGeo(g0, keep, tag) { const g = new THREE.BufferGeometry(); for (const k of Object.keys(g0.attributes)) g.setAttribute(k, g0.attributes[k]); g.setIndex(keep); g.boundingSphere = g0.boundingSphere ? g0.boundingSphere.clone() : new THREE.Sphere(new THREE.Vector3(0, .6, 0), 1.2); g.userData[tag] = true; return g; }
const OUTFIT_HANDS = new Map(), OUTFIT_NOHAND = new Map(), HAND_RE = /^(hand|fingers)[.]?[LR]$/;
function idxOf(g0) { return g0.index ? g0.index.array : Array.from({ length: g0.attributes.position.count }, (_, i) => i); }
function domJoints(g0) { const si = g0.attributes.skinIndex, sw = g0.attributes.skinWeight, d = new Uint8Array(si.count); for (let i = 0; i < si.count; i++) { let bw = -1, bj = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bj = si.getComponent(i, k); } } d[i] = bj; } return d; }
function handVerts(g0, sk) {   /* 3D.521 per vertex: 1 when its strongest skin joint is a hand or fingers bone (the pale hands painted on the reference model) */
  const dj = domJoints(g0), isH = sk.bones.map((b) => HAND_RE.test(b.name)), ok = new Uint8Array(dj.length); for (let i = 0; i < dj.length; i++) ok[i] = isH[dj[i]] ? 1 : 0; return ok;
}
function wristInfo(sk) {   /* per side: the forearm joint's index and the forearm -> hand axis (bind pose), to tell the wrist end of a forearm triangle */
  const nm = sk.bones.map((b) => b.name.replace('.', '')), at = (n) => { const j = nm.indexOf(n); return j < 0 ? null : { j, p: new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[j]).invert()) }; }, r = {};
  for (const sd of ['L', 'R']) { const F = at('forearm' + sd), H = at('hand' + sd); if (F && H) { const ax = H.p.clone().sub(F.p); r[sd] = { fj: F.j, F: F.p, ax, L2: ax.lengthSq() }; } } return r;
}
function forearmT(g0, mesh, dj, wi, c) {   /* for a triangle with a forearm-dominant corner: { sd, t } = side and where its middle is along the forearm (0 elbow, 1 wrist); else null */
  const P = g0.attributes.position, v = new THREE.Vector3(), m = new THREE.Vector3(); for (const i of c) m.add(v.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix)); m.multiplyScalar(1 / 3);
  for (const sd in wi) { const w = wi[sd]; if (c.some((i) => dj[i] === w.fj)) return { sd, t: m.clone().sub(w.F).dot(w.ax) / w.L2 }; } return null;
}
function skinRef(src, h, idx) {   /* the median texture colour of the triangles on the hands: the reference model's pale skin */
  const im = src.material.map && src.material.map.image, uv = src.geometry.attributes.uv; if (!im || !uv || !im.width) return null; const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0); const px = cx.getImageData(0, 0, cv.width, cv.height).data;
  const at = (u, w) => { const x = Math.min(cv.width - 1, Math.max(0, Math.floor(u * cv.width))), y = Math.min(cv.height - 1, Math.max(0, Math.floor(w * cv.height))), o = (y * cv.width + x) * 4; return [px[o], px[o + 1], px[o + 2]]; };
  const col = (c, k) => { let u = 0, w = 0; for (const i of c) { u += uv.getX(i); w += uv.getY(i); } u /= 3; w /= 3; if (k === undefined) return at(u, w); const i = c[k]; return at(u + (uv.getX(i) - u) * .7, w + (uv.getY(i) - w) * .7); };
  const cs = [[], [], []]; for (let t = 0; t < idx.length; t += 3) { const c = [idx[t], idx[t + 1], idx[t + 2]]; if (h[c[0]] + h[c[1]] + h[c[2]] >= 2) { const k = col(c); for (let q = 0; q < 3; q++) cs[q].push(k[q]); } }
  if (cs[0].length < 20) return null; const med = (a) => a.sort((x, y) => x - y)[a.length >> 1]; return { ref: cs.map(med), col };
}
function noHandsGeo(src) {   /* 3D.521 outfit geometry without the pale hands: triangles with 2+ hand / fingers corners, and skin-coloured triangles on the forearm or with one hand corner (bare wrists, rolled sleeves); cached per outfit geometry. userData.tcut: per side, how far up the forearm the skin was cut (the body's own forearm shows from there) */
  if (OUTFIT_NOHAND.has(src.geometry)) return OUTFIT_NOHAND.get(src.geometry);
  const g0 = src.geometry, h = handVerts(g0, src.skeleton), dj = domJoints(g0), wi = wristInfo(src.skeleton), idx = idxOf(g0), keep = [], sr = skinRef(src, h, idx), tcut = { L: 9, R: 9 };
  for (let t = 0; t < idx.length; t += 3) { const c = [idx[t], idx[t + 1], idx[t + 2]], nh = h[c[0]] + h[c[1]] + h[c[2]]; if (nh >= 2) continue;
    const ft = forearmT(g0, src, dj, wi, c);
    if (sr && (nh === 1 || ft)) { let sk = 0; for (const q of [undefined, 0, 1, 2]) { const k = sr.col(c, q); if (Math.hypot(k[0] - sr.ref[0], k[1] - sr.ref[1], k[2] - sr.ref[2]) < HAND_SKIN_DIST) sk++; } if (sk >= 2) { if (ft) tcut[ft.sd] = Math.min(tcut[ft.sd], ft.t); continue; } }
    keep.push(...c); }
  const g = keep.length === idx.length || !keep.length ? g0 : subGeo(g0, keep, 'noHands'); g.userData.tcut = tcut; OUTFIT_NOHAND.set(g0, g); return g;
}
const HAND_SKIN_DIST = 45;
function headOnlyGeo(src, hands, tcut, tkey, hOnly) {   /* hOnly (3D.523): hands and forearm ends only, no head */
    // triangles whose three vertices are above the neck cut (neck bone + .01) in bind pose; cached per body geometry. hands: keep the hand and finger triangles too (3D.521)
  const cache = hands ? OUTFIT_HANDS : OUTFIT_HEAD, ck = hands ? src.geometry : src.geometry; let sub = cache.get(ck); if (hands) { if (!sub) cache.set(ck, sub = new Map()); if (sub.has(tkey)) return sub.get(tkey); } else if (sub) return sub;
  const g0 = src.geometry, P = g0.attributes.position, sk = src.skeleton, ni = sk.bones.findIndex((b) => b.name === 'neck'); if (ni < 0) return null;
  const nb = new THREE.Matrix4().copy(sk.boneInverses[ni]).invert(), cut = new THREE.Vector3().setFromMatrixPosition(nb).y + .01, v = new THREE.Vector3(), ok = new Uint8Array(P.count), hv = hands ? handVerts(g0, sk) : null;
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(src.bindMatrix); ok[i] = v.y > cut && !hOnly ? 1 : 0; }
  const idx = idxOf(g0), keep = [], dj = hands ? domJoints(g0) : null, wi = hands ? wristInfo(sk) : null;
  for (let t = 0; t < idx.length; t += 3) { let ft; const [x, y, z] = [idx[t], idx[t + 1], idx[t + 2]]; if ((ok[x] && ok[y] && ok[z]) || (hv && (hv[x] + hv[y] + hv[z] >= 1 || ((ft = forearmT(g0, src, dj, wi, [x, y, z])) && ft.t >= tcut[ft.sd] - .1)))) keep.push(x, y, z); }
  if (!keep.length) return null;
  const g = subGeo(g0, keep, 'headOnly'); if (hands) { g.userData.withHands = true; sub.set(tkey, g); } else cache.set(g0, g); return g;
}
function handStats(a) {   /* 3D.521 test hook: outfit triangles left on hand joints, body triangles on hand joints, and per side the sleeve-to-hand gap along the forearm axis (model units, bind pose) */
  const m = a.skin[0]; if (!a.outfit || !m) return null; const out = { oHand: 0, bHand: 0, sleeve: {}, bhand: {} };
  const one = (mesh, isOut) => { const g = mesh.geometry, sk = mesh.skeleton, h = handVerts(g, sk), idx = idxOf(g), P = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, v = new THREE.Vector3(), nm = sk.bones.map((b) => b.name), dom = (i) => { let bw = -1, bj = 0; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bj = si.getComponent(i, k); } } return bj; };
    const pos = (n) => { const j = nm.findIndex((x) => x === n); return j < 0 ? null : new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[j]).invert()); };
    for (const sd of ['L', 'R']) { const F = pos('forearm' + sd) || pos('forearm.' + sd), H = pos('hand' + sd) || pos('hand.' + sd); if (!F || !H) continue; const ax = H.clone().sub(F), L2 = ax.lengthSq(); let best = isOut ? -1e9 : 1e9;
      for (let t = 0; t < idx.length; t += 3) { const c = [idx[t], idx[t + 1], idx[t + 2]];         if (isOut && h[c[0]] + h[c[1]] + h[c[2]] >= 1) continue;
        for (const i of c) { const d = nm[dom(i)]; if (!d.endsWith(sd)) continue; if (!/^forearm/.test(d) && (isOut || !/^(hand|fingers)/.test(d))) continue; v.fromBufferAttribute(P, i).applyMatrix4(mesh.bindMatrix); const tt = v.clone().sub(F).dot(ax) / L2; best = isOut ? Math.max(best, tt) : Math.min(best, tt); } }
      (isOut ? out.sleeve : out.bhand)[sd] = best; }
    let n = 0; for (let t = 0; t < idx.length; t += 3) if (h[idx[t]] + h[idx[t + 1]] + h[idx[t + 2]] >= 2) n++; out[isOut ? 'oHand' : 'bHand'] = n; };
  one(a.outfit, true); one(m, false); out.gap = {}; for (const sd of ['L', 'R']) out.gap[sd] = out.sleeve[sd] < -1e8 ? 0 : out.bhand[sd] - out.sleeve[sd];   /* no sleeve left on that arm (all cut): nothing to leave a gap */ return out;
}
function wearOutfit(a, id) {
  const key = id && outfitOf(a, id) && (a.src === MALE ? OUTFIT_SRC[id] : OUTFIT_SRCF[id]) ? id : '';
  if ((a.outKey || '') === key) return; a.outKey = key;
  if (a.outfit) { a.outfit.parent && a.outfit.parent.remove(a.outfit); a.outfit = null; }
  if (!key) { applyBody(a); return; }
  const fem = a.src !== MALE, m = a.skin[0]; if (!m || !m.skeleton) return; const src = (fem ? OUTFIT_SRCF : OUTFIT_SRC)[key], by = {}; for (const b of m.skeleton.bones) by[b.name] = b;
  const bones = src.skeleton.bones.map((b) => by[b.name]); if (bones.some((b) => !b)) return;
  const od = OUTFIT3D[key], sm = new THREE.SkinnedMesh(od.gloves ? src.geometry : noHandsGeo(src), src.material); sm.position.copy(src.position); sm.quaternion.copy(src.quaternion); sm.scale.copy(src.scale);
  m.parent.add(sm); sm.updateMatrixWorld(true); sm.bind(new THREE.Skeleton(bones, src.skeleton.boneInverses), src.bindMatrix); sm.frustumCulled = false; sm.castShadow = false; a.outfit = sm;
  applyBody(a);
}
function applyBody(a) {   /* 3D.523 which part of the survivor's own body shows: all of it; head only / head + hands under an outfit; with a founder's own head: no head, or nothing / hands only */
  const fem = a.src !== MALE, bs = fem ? FEMALE3D.body : MALE.body, key = a.outKey || '', od = key && a.outfit && OUTFIT3D[key], fh = !!a.fhead; let g = null, hide = false;
  if (od) { const src = (fem ? OUTFIT_SRCF : OUTFIT_SRC)[key], tc = noHandsGeo(src).userData.tcut || { L: 9, R: 9 };
    if (fh) { if (od.gloves) hide = true; else g = headOnlyGeo(bs, true, tc, 'H' + key, true); } else g = od.gloves ? headOnlyGeo(bs) : headOnlyGeo(bs, true, tc, key); }
  else if (fh) g = noHeadGeo(bs, a.fhCut, a.fhKey);
  for (const n of a.skin) { const full = n.userData.fullGeo || n.geometry; if (full !== bs.geometry) continue; n.visible = !hide; if (g) { n.userData.fullGeo = full; n.geometry = g; } else { n.geometry = full; delete n.userData.fullGeo; } }
}
/* 3D.523 W319 (owner, 14 Dec: "We should be 4 to start out first"): Marcus, Lena, Ben and Amy have their own 3D heads (Tripo, cut at the neck, skinned to
   the survivor rig). The body is drawn without its own head, the toon hair is not added, hats are fitted to the new head. */
const FOUNDER_HEAD = { Marcus: { url: 'assets/characters/ai3d_v2/head_marcus_m3.glb', fem: false, brow: 1.06, sk: 2 }, Ben: { url: 'assets/characters/ai3d_v2/head_ben_m3.glb', fem: false, brow: 1.04, sk: 1 },
  Lena: { url: 'assets/characters/ai3d_v2/head_lena_f3.glb', fem: true, brow: 1.04, sk: 1 }, Amy: { url: 'assets/characters/ai3d_v2/head_amy_f3.glb', fem: true, brow: 1.04, sk: 0 } }, HEAD_SRC = {}, HEAD_MAT = {}, NOHEAD = new Map();
/* W319 (owner, 16 Dec: "2 yes"): the 16 newcomer heads from the heads list, 8 men (nm1-nm8) and 8 women (nw1-nw8), made the founders' way (ChatGPT views
   on the survivor body, one Tripo model each, cut at the neck and raised 3.5 cm in Blender). Every survivor who is not a founder wears one: the least-used
   head of their sex in town when first seen (kept in s.headK, so it never changes). NEW_HEAD_ON = false brings back the old toon faces and hair. */
const NEW_HEAD_ON = true, NEW_HEAD = {}; for (let i = 1; i <= 8; i++) { NEW_HEAD['nm' + i] = { url: 'assets/characters/ai3d_v2/head_nm' + i + '_m3.glb', fem: false, brow: 1.05 }; NEW_HEAD['nw' + i] = { url: 'assets/characters/ai3d_v2/head_nw' + i + '_f3.glb', fem: true, brow: 1.03 }; }
const HEADS = Object.assign({}, FOUNDER_HEAD, NEW_HEAD), HEAD_SIZE = .92; for (const d of Object.values(HEADS)) d.size ??= HEAD_SIZE;   /* 3D.562 every head 8% smaller (owner, 17 Dec: "lena and marcus head looks a bit too big") */
function newcomerHead(s) {   // the newcomer head key of a non-founder survivor (assigned once), or null
  if (!NEW_HEAD_ON || !s || !s.id) return null; let fem = false; try { fem = isFemale(s); } catch (e) {} const pre = fem ? 'nw' : 'nm';
  if (s.headK && NEW_HEAD[s.headK] && s.headK.startsWith(pre)) return s.headK;
  const use = {}; try { for (const q of (G && G.S && G.S.sv) || (window.ZH && ZH.S && ZH.S.sv) || []) if (q !== s && q.headK) use[q.headK] = (use[q.headK] || 0) + 1; } catch (e) {}
  const r = Math.imul(s.id + 4241, 2654435761) >>> 0; let best = null, bn = 1e9; for (let j = 0; j < 8; j++) { const k = pre + (((r + j) % 8) + 1), n = use[k] || 0; if (n < bn) { bn = n; best = k; } }
  s.headK = best; return best;
}
function headOf(s) { return founderOf(s) || newcomerHead(s); }   // the head key this survivor wears (a founder's own, or a newcomer head), or null
function founderOf(s) {   /* the key of the founder this survivor is, or null: the start sets .founder; older saves: the first four people with that exact name */
  if (!s || !s.name) return null; const k = s.founder || (s.id && s.id <= 4 ? s.name : null), d = k && FOUNDER_HEAD[k]; if (!d || s.name !== k) return null;
  let fem = false; try { fem = isFemale(s); } catch (e) {} return fem === d.fem ? k : null;
}
const HEAD_SAT = .8, HEAD_BRIGHT = .94;
function toneHead(src) {   /* 3D.529 owner: "Marcus reads very orange": the baked head textures are brighter and more saturated than the Blender pictures once the game's light is on them; a calmer copy of each (14% less colour, 6% darker) */
  const t = src.material.map, im = t && t.image; if (!im || !im.width || t.userData.toned) return; const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0); const d = cx.getImageData(0, 0, cv.width, cv.height), q = d.data;
  for (let i = 0; i < q.length; i += 4) { const l = .3 * q[i] + .59 * q[i + 1] + .11 * q[i + 2]; for (let c = 0; c < 3; c++) q[i + c] = Math.min(255, (l + (q[i + c] - l) * HEAD_SAT) * HEAD_BRIGHT); }
  cx.putImageData(d, 0, 0); const n = new THREE.Texture(cv); n.copy(t); n.source = new THREE.Source(cv); n.needsUpdate = true; n.userData.toned = true; src.material = src.material.clone(); src.material.map = n;
  if (im.close) im.close(); else im.width = im.height = 0;   /* the untoned picture is not used again: 4 MB a head */
  n.onUpdate = () => { n.onUpdate = null; cv.width = cv.height = 0; };   /* once it is on the graphics card, the page's own copy goes too (headSkin has read it by then) */
}
function headSkin(src, brow) {   /* 3D.525 the face's own skin colour: the median of the skin-coloured texels (not hair, brows, eyes, glasses, beard) on the front of the face, from the eyebrows down to the mouth; a hex string */
  const im = src.material.map && src.material.map.image, uv = src.geometry.attributes.uv, P = src.geometry.attributes.position; if (!im || !uv || !im.width) return null;
  const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0); const px = cx.getImageData(0, 0, cv.width, cv.height).data, v = new THREE.Vector3(), L = [], W = [];
  let zf = -1e9, xc = 0, n = 0; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(src.bindMatrix); W.push(v.x, v.y, v.z); if (v.y > brow - .15 && v.y < brow + .1) { zf = Math.max(zf, v.z); xc += v.x; n++; } } xc /= Math.max(1, n);
  for (let i = 0; i < P.count; i++) { const x = W[i * 3], y = W[i * 3 + 1], z = W[i * 3 + 2]; if (z > zf - .09 && y > brow - .1 && y < brow - .02 && Math.abs(x - xc) > .025 && Math.abs(x - xc) < .09) { const X = Math.min(im.width - 1, Math.max(0, Math.floor(uv.getX(i) * im.width))), Y = Math.min(im.height - 1, Math.max(0, Math.floor(uv.getY(i) * im.height))), o = (Y * im.width + X) * 4, r = px[o], g = px[o + 1], b = px[o + 2];
      if (r > g && g > b && r - b > 25 && .3 * r + .59 * g + .11 * b > 80) L.push([r, g, b]); } }
  if (L.length < 20) return null; L.sort((a, b) => (.3 * a[0] + .59 * a[1] + .11 * a[2]) - (.3 * b[0] + .59 * b[1] + .11 * b[2])); L.splice(0, L.length >> 2); L.length = Math.max(6, L.length * 2 / 3 | 0);   /* the middle of the brightness range: not the baked highlights, not the shadows */ const med = (q) => L.map((c) => c[q]).sort((a, b) => a - b)[L.length >> 1]; return '#' + [0, 1, 2].map((q) => med(q).toString(16).padStart(2, '0')).join('');
}
function noHeadGeo(src, cutY, key) {   // the body without the head: triangles with a corner above cutY in bind pose go; cached per body geometry and head
  const ck = src.geometry, sub = NOHEAD.get(ck) || (NOHEAD.set(ck, new Map()), NOHEAD.get(ck)); if (sub.has(key)) return sub.get(key);
  const g0 = src.geometry, P = g0.attributes.position, v = new THREE.Vector3(), ok = new Uint8Array(P.count); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(src.bindMatrix); ok[i] = v.y <= cutY ? 1 : 0; }
  const idx = idxOf(g0), keep = []; for (let t = 0; t < idx.length; t += 3) if (ok[idx[t]] && ok[idx[t + 1]] && ok[idx[t + 2]]) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  const g = keep.length ? subGeo(g0, keep, 'noHead') : g0; sub.set(key, g); return g;
}
function sizeHead(src, d) {   /* 3D.562 a head drawn smaller (owner, 17 Dec: "lena and marcus head looks a bit too big"): scaled about the bottom of its neck, the brow height follows */
  const P = src.geometry.attributes.position, B = src.bindMatrix, Bi = B.clone().invert(), v = new THREE.Vector3(); let lo = 1e9, cz = 0, cx = 0, n = 0;
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(B); if (v.y < lo) lo = v.y; }
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(B); if (v.y < lo + .03) { cx += v.x; cz += v.z; n++; } } cx /= n; cz /= n;
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(B); v.set(cx + (v.x - cx) * d.size, lo + (v.y - lo) * d.size, cz + (v.z - cz) * d.size).applyMatrix4(Bi); P.setXYZ(i, v.x, v.y, v.z); }
  P.needsUpdate = true; src.geometry.computeBoundingBox(); src.geometry.computeBoundingSphere(); d.brow = lo + (d.brow - lo) * d.size;
}
function founderHead(a, s) {   // bind the founder's head glb to this actor's skeleton by bone name (idempotent; waits for the file)
  if (a.fhead || !s || !MALE || !MALE.v2) return; const k = headOf(s), src = k && HEAD_SRC[k]; if (!src) return;
  const m = a.skin[0], fem = HEADS[k].fem; if (!m || !m.skeleton || (fem ? a.src !== FEMALE3D : a.src !== MALE)) return;
  const by = {}; for (const b of m.skeleton.bones) by[b.name] = b; const bones = src.skeleton.bones.map((b) => by[b.name]); if (bones.some((b) => !b)) return;
  const sm = new THREE.SkinnedMesh(src.geometry, HEAD_MAT[k] ||= nightLit(new THREE.MeshToonMaterial({ map: src.material.map, gradientMap: grad }), .32)); sm.name = 'headpiece'; sm.position.copy(src.position); sm.quaternion.copy(src.quaternion); sm.scale.copy(src.scale);
  m.parent.add(sm); sm.updateMatrixWorld(true); sm.bind(new THREE.Skeleton(bones, src.skeleton.boneInverses), src.bindMatrix); sm.frustumCulled = false; sm.castShadow = false;
  /* the body ends a little inside the head's neck: the head file's lowest point + a hair */
  if (src.userData.minY == null) { const P = src.geometry.attributes.position, v = new THREE.Vector3(); let lo = 1e9; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(src.bindMatrix); if (v.y < lo) lo = v.y; } src.userData.minY = lo; }
  a.fhead = sm; a.fhKey = k; a.fhCut = src.userData.minY + FOUNDER_CUT; a.hairSig = null; a.hatId = undefined; applyBody(a);
}
const HELM_SHAPES = new Set(['SwatHelm', 'SWAT', 'Guard']), FOUNDER_CUT = .012, HAT_ABOVE_BROW = .02;
const NOHAIR = { M: new THREE.Matrix4(), brow: 1e9, cz: -1e9, cx: 0, hw: 1e9 };   /* a body whose head is its own model has no hair on it (its hair colour used to spill onto the women's shirts) */
function setClothing(a, s) {   // 3D.28 shirt colour from the Clothing slot; 3D.31 plus skin and hair colour (v2 models only)
  let id = (s.eq && s.eq.armor) || null; if (id && gearWait(id, a.src === FEMALE3D)) { if (a.clothSig) return; id = null; }   /* the wardrobe: the old clothes (or plain ones) until these are in */
  const lk = s.id ? look2(s) : null, sig = id + '|' + (id ? '' : s.job) + (lk ? lk.sk + '.' + lk.hr + (lk.skc || '') : ''); if (a.clothSig === sig || !MALE || !MALE.v2) return; a.clothSig = sig; a.clothId = id;
  const of = !!(id && outfitOf(a, id));   /* 3D.511 a male survivor in a full outfit: no painted shirt / suit colour and no rigid armour pieces (the female survivors keep today's look) */
  if (!id && (a.src === MALE || a.src === FEMALE3D)) { const own = ownClothes(s), m2 = clothMaterial(a.src === FEMALE3D, own, lk, lk && !a.fhead ? headZone(a) : NOHAIR, 'paint'); for (const n of a.skin) n.material = m2; a.faces = () => m2; setArmor3D(a, null); wearOutfit(a, null); return; }
  const mat = clothMaterial(a.src === FEMALE3D, of ? null : id, lk, lk && !a.fhead ? headZone(a) : NOHAIR, !of && id && (a.src === MALE || a.src === FEMALE3D) ? (PAINT3D[id] ? 'paint' : ARMOR3D[id] ? SUIT3D[id] : null) : null); for (const n of a.skin) n.material = mat; a.faces = () => mat;
  setArmor3D(a, of ? null : id); wearOutfit(a, id);
}
function hairFor(a, style, col) {   // -> [{ g, top }] pieces in model space at the rest pose
  const f = headFit(a); if (!f) return []; const r = f.r, M = toon(col), out = [], mk = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, M); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; addHull(m, .008); return m; };
  const top = f.top, back = f.z - r * .55;
  if (style === 'long') { const g = new THREE.Group(), h = (top - f.hb); g.add(mk(new THREE.SphereGeometry(1, 16, 12), f.x, f.hb + h * .2, back - r * .25, f.hw * .98, h * .78, r * .42)); out.push({ g, top: false }); }
  if (style === 'ponytail') { const g = new THREE.Group(); g.add(mk(new THREE.SphereGeometry(r * .22, 12, 10), f.x, top - r * .45, f.z - r * .98)); g.add(mk(new THREE.SphereGeometry(1, 12, 10), f.x, top - r * 1.05, f.z - r * 1.12, r * .17, r * .5, r * .17)); out.push({ g, top: false }); }
  if (style === 'bun') { const g = new THREE.Group(); g.add(mk(new THREE.SphereGeometry(r * .3, 14, 12), f.x, top - r * .02, f.z - r * .5)); out.push({ g, top: true }); }
  if (style === 'afro') { const g = new THREE.Group(); g.add(mk(new THREE.SphereGeometry(r * 1.08, 18, 12, 0, Math.PI * 2, 0, Math.PI * .55), f.x, top - r * .72, f.z - r * .2, 1.05, 1, 1));
    for (const [dx, dy, dz, k] of [[0, .32, .05, .5], [-.62, .05, .05, .45], [.62, .05, .05, .45], [-.45, .25, -.4, .5], [.45, .25, -.4, .5], [0, .2, -.7, .55], [-.3, .38, .45, .38], [.3, .38, .45, .38]]) g.add(mk(new THREE.SphereGeometry(r * k, 10, 8), f.x + dx * r, top - r * .25 + dy * r, f.z - r * .2 + dz * r)); out.push({ g, top: true }); }
  if (style === 'mohawk') { const g = new THREE.Group(); g.add(mk(new THREE.BoxGeometry(r * .2, r * .42, r * 1.55), f.x, top + r * .04, f.z - r * .12)); out.push({ g, top: true }); }
  if (style === 'spiky') { const g = new THREE.Group(); for (const [dx, dz, k] of [[0, .25, 1], [-.32, 0, .85], [.32, 0, .85], [0, -.3, .9], [-.2, -.55, .7], [.2, -.55, .7]]) { const c = mk(new THREE.ConeGeometry(r * .17, r * .45 * k, 6), f.x + dx * r, top + r * .08 * k, f.z + dz * r); c.rotation.set(-dz * .7, 0, dx * .9); g.add(c); } out.push({ g, top: true }); }
  return out;
}
function setHair(a, s) {   // 3D.31 add / swap the hairstyle pieces; pieces on top of the head hide under a hat
  if (!MALE || !MALE.v2 || !s.id) return;
  if (a.fhead) { if (a.hair && a.hair.length) { for (const p of a.hair) p.parent && p.parent.remove(p); a.hair = []; } a.hairSig = 'F'; return; }   /* 3D.523 a founder's own head has its own hair */
  const lk = look2(s), fem = a.src === FEMALE3D, style = STYLES[fem ? 'f' : 'm'][lk.hs % 7], cap = !!(s.eq && HEAD3D[s.eq.armor] && ARMOR3D[s.eq.armor]), sig = style + '|' + lk.hr + '|' + !!a.hat + cap;
  if (a.hairSig === sig) return; a.hairSig = sig; for (const p of a.hair || []) p.parent && p.parent.remove(p); a.hair = [];
  const head = boneOf(a, 'head'); if (!head) return; const keep = [a.o.position.clone(), a.o.rotation.clone(), a.o.scale.clone()]; a.o.position.set(0, 0, 0); a.o.rotation.set(0, 0, 0); a.o.scale.setScalar(1);
  for (const { g, top } of hairFor(a, style, HAIR2[lk.hr])) { if ((top && a.hat) || cap) continue; a.hair.push(attachTo(a, head, g)); }   /* 3D.143 owner: no hair sticking out of a helmet, hood or hat */
  a.o.position.copy(keep[0]); a.o.rotation.copy(keep[1]); a.o.scale.copy(keep[2]); a.o.updateMatrixWorld(true);
}
const blobG = new THREE.CircleGeometry(.3, 20).rotateX(-Math.PI / 2), blobFlat = new THREE.MeshBasicMaterial({ color: 0x1a140c, transparent: true, opacity: .3, depthWrite: false });
const blobM = (() => {   /* a figure's foot shadow: soft edge, drawn a little towards the camera so a bump in the ground does not cut it off */
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.45, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const m = new THREE.MeshBasicMaterial({ color: 0x1a140c, transparent: true, opacity: .6, depthWrite: false, map: new THREE.CanvasTexture(c) }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); mvPosition.z += .12; gl_Position = projectionMatrix * mvPosition;'); }; return m; })();
const people = new Map(), zeds = new Map(), dead = new Map();
const ATTACK = new Set(['punch', 'blunt', 'shoot']), STRIKE_RE = /punch|swing|fire|attack|blunt|shoot/;
const TOOL_OF = { work_barricade: 'hammer', work_chop: 'axe', work_hammer: 'hammer', work_dig: 'hoe', work_tinker: 'wrench', eat: 'bowl', carry_walk: 'crate', carry_idle: 'crate' };   // props shown with each everyday clip
const WORK_CLIP = { farm: 'work_dig', field: 'work_dig', water: 'work_tinker', well: 'work_tinker',   /* 3D.100 owner: punching at work: every outdoor post has a work clip now (the 2D hoe swing came through as a punch) */
  irrig: 'work_dig', barrel: 'work_tinker', crates: 'carry_idle', bench: 'work_hammer', scrapyard: 'work_tinker', lumber: 'work_chop', pallet: 'work_hammer', quarry: 'work_dig', bonfire: 'work_tinker', radio: 'work_tinker', track: 'idle', range: 'idle', sparring: 'punch' };
const CALM_NOT = new Set(['hide', 'rescueTo', 'rescueCarry', 'chase', 'attack', 'recover', 'goFire', 'fightFire', 'postCombat', 'hiding']);
function everyday(a, s, anim, hold) {   // returns a clip name when one of the everyday clips fits, if this model has it
  const has = (c) => !!a.acts[c], still = !a.isMov() && !(a.last && a.spd > .3) && (s.moving === false || (!s.moving && !s.path) || (a.last && a.spd < .06));   // 3D.39: really covering ground is never 'still'; V3D.21: not actually covering ground = standing
  if (a.name === 'pickup' && a.cur && a.cur.isRunning()) return 'pickup';   // let the pick-up finish even after the bag is gone
  let c = null;
  if (still && s.mode === 'work' && s.post && WORK_CLIP[s.post.type]) c = WORK_CLIP[s.post.type];   /* 3D.41: never dig or tinker while walking */
  else if (still && s.mode === 'gather') c = s.gatherK === 'rock' ? 'work_dig' : s.gatherK === 'wreck' || s.gatherK === 'bin' || s.gatherK === 'junk' ? 'work_tinker' : 'work_chop';   // V3D.22/23 gathering
  else if (still && s.mode === 'hammer') c = 'work_hammer';
  else if (still && s.mode === 'wait' && s.purpose === 'check') c = 'work_tinker';   /* the daily check of an electric building */
  else if (anim === 'carry') c = still ? 'carry_idle' : 'carry_walk';
  else if (still && s.mode === 'chat') c = (s.bark || s.emo) && !answered(s) && !(a.fe && a.fe.k === 'down') ? 'talk' : 'idle';   /* the one speaking; the other listens (feel) */
  else if (still && s.mode === 'campfire') c = a.src === FEMALE3D && a.acts.sit_f ? 'sit_f' : 'sit';
  else if (still && s.mode === 'fix' && has('work_barricade')) c = 'work_barricade';   /* 3D.107 boarding up a wall */
  else if (still && (s.mode === 'fix' || s.mode === 'pitch')) c = 'work_hammer';
  else if (still && s.mode === 'loot') { const bg = (G.S.bags || []).find((q) => q.id === s.lootId); if (bg && Math.hypot(bg.w.x - s.w.x, bg.w.y - s.w.y) < .7) c = 'pickup'; }   /* 3D.28: only bend down at the bag itself */
  else if (anim === 'walk' && !hold && a.src === FEMALE3D && !CALM_NOT.has(s.mode) && !s.target) c = 'walk_f';   /* 3D.28: the relaxed walk only in calm moments; in a fight she runs like everyone */
  return c && has(c) ? c : null;
}
function personAnim(a, s, dt) {
  a.onJob = false;
  if (a.fe && a.fe.m && a.fe.m === s.mode && !a.isMov() && !(s.para > 0)) { a.play('idle'); return; }   /* a short stop at work: up from it, the tool still in the hand (feel) */
  const wid = s.mode === 'work' ? null : s.eq && s.eq.weapon, model = wid ? WMODEL[wid] || 'bat' : null, cls = model ? (s.dry && WCLASS[model] === 'gun' ? 'melee' : WCLASS[model]) : null;   /* 3D.77: out of ammo, they swing the gun */
  a.setWeapon(model);
  const arm = s.eq && s.eq.armor && G.ITEMS[s.eq.armor] && (G.ITEMS[s.eq.armor].def || 0) >= 7 && !ARMOR3D[s.eq.armor] && !gearWait(s.eq.armor, a.src === FEMALE3D) && !outfitOf(a, s.eq.armor); a.setArmor(!!arm && !a.arm3d);   /* 3D.148 a fitted 3D armour never gets the old grey plates too */
  let [anim] = G.humanAnim(s, G.facing(s));
  if (anim === 'walk' && a.last && a.spd < .06 && !a.isMov()) anim = 'idle';   // V3D.21: the sim can say 'walking' while they wait in place: no walking on the spot
  if (anim !== 'walk' && anim !== 'run' && anim !== 'carry' && anim !== 'collapse' && !ATTACK.has(anim) && a.isMov() && !(a.attacking && a.cur && a.cur.isRunning() && STRIKE_RE.test(a.name) && performance.now() - (a.atkT || 0) < 600)) anim = 'walk';
  if (anim === 'run' && a.last && a.spd < (a.name === 'run' ? .65 : .8)) anim = 'walk';   /* 3D.45 audit: 'run' at walking pace looked like a slow-motion sprint */   /* 3D.41: anything 'standing' while the body moves walks (owner: Marcus, Noah still sliding) */   /* 3D.39: the sim says 'standing' (fight stance, waiting, cooldown) but the body is moving: walk, never slide (owner video: Noah) */
  const hold = cls === 'gun' ? 'gun' : cls ? 'melee' : null;
  if (anim === 'collapse') { const down = !!a.falls, was = a.name; a.falls = G.beingCarried(s) ? 'collapse' : a.falls || fallOf(a, (s.id || 0) + (((G.S && G.S.day) || 0) * 7)); a.play(a.falls, true); if (down && a.name !== was && a.cur) a.cur.time = a.cur.getClip().duration; return; }   /* on the cart they lie straight; from one way of lying to another nobody gets up and falls again */ a.falls = null;
  if (s.mode === 'greet' && a.acts.wave && !a.isMov()) { a.attacking = false; a.setWeapon(null); a.play('wave'); return; }   /* 3D.134 the newcomer at the edge of town: the real wave */
  if (s.mode === 'rescueCarry') { a.setWeapon(null); a.play('rescue'); return; }
  if (s.mode === 'clean') { a.attacking = false; a.setWeapon(null); if (s.clP === 'load' || s.clP === 'drop') { const k = s.clP + s.clB + (s.clL || []).length; if (a.clK !== k) { a.clK = k; a.play(a.acts.pickup ? 'pickup' : 'idle', true, true); } else if (a.cur && !a.cur.isRunning()) a.play('idle'); } else { a.clK = null; a.play(!a.isMov() ? 'idle' : s.clC != null ? 'walk' : 'rescue'); } return; }   /* the clean-up: pushing the cart, bending down to a body */
  if (s.para > 0 && a.acts.grabbed) { a.attacking = false; a.play('grabbed'); return; }   /* 3D.107 hooked by a Lasher: struggles, breaks free */
  if (s.reloadT > 0 && hold === 'gun' && !a.isMov() && a.acts.gun_reload) { a.attacking = false; a.play('gun_reload'); return; }   /* 3D.107 the real rifle reload */   /* 3D.30: pushing the cart wins over the carry clip */
  { const sp = G.simSpeed ? G.simSpeed() : 1; if (anim === 'walk' && !hold && !s.carrying && a.acts.run && a.spd > (a.name === 'run' ? 1.6 : 1.8) * sp) { a.attacking = false; a.setWeapon(null); a.play('run'); return; } }   /* 3D.123 owner: anyone hurrying (faster than a walk) runs; women's hurried hip-sway walk looked sped up */
  if (anim === 'walk' && !hold && !s.carrying && a.acts.jog && !(s.hp < s.max * .3) && a.spd > (a.name === 'jog' ? JOG_OFF : JOG_ON) * (G.simSpeed ? G.simSpeed() : 1)) { a.attacking = false; a.setWeapon(null); a.play('jog'); return; }   /* 3D.189 owner: at the pace people cross the town a real person jogs; the walk is for strolls and short trips */
  if (jobMove(a, s)) return;
  const day = everyday(a, s, anim, hold); if (day) { a.attacking = false; const prop = TOOL_OF[day]; if (prop && a.w[prop]) a.setWeapon(prop); else if (day !== 'walk_f') a.setWeapon(null); if (a.w.plank) a.w.plank.visible = day === 'work_barricade'; a.play(day, day === 'pickup'); return; }   // V3D.19: work, rest, chat and carrying clips (models that have them)
  if (ATTACK.has(anim) && s.mode === 'work' && !(s.post && s.post.type === 'sparring')) { a.attacking = false; a.play(hold === 'melee' ? twoIdle(a, model) : hold ? hold + '_hold_idle' : 'idle'); return; }   /* 3D.100: a work beat is never a punch */
  if (ATTACK.has(anim) && anim === 'shoot' && hold && a.isMov() && a.spd > .15) { a.attacking = false; a.play(hold + '_hold_walk'); return; }   /* 3D.100 owner (bow: frozen and sliding): a shooter stepping back between shots walks with the weapon up instead of gliding in the aim pose */
  if (ATTACK.has(anim)) {
    const step = s.comboStep || 0, burst = step > 0 && (s.comboQ > 0 || s.comboFin);   /* 3D.58 random quick combo: A, B, finisher, played fast */
    if (!a.attacking || (burst && a.comboSeen !== step)) {
      const two = cls === 'melee' && anim !== 'punch' && anim !== 'shoot' ? twoSwing(a, model, burst ? step - 1 : s.swingN || 0) : null;   /* 3D.207 two-handed weapons and the spear */
      const clip = two || (anim === 'punch' || !cls ? 'punch' : anim === 'shoot' ? (cls === 'pistol' ? 'pistol_fire' : 'gun_fire') : burst ? ['melee_swing_a', 'melee_swing_b', 'melee_swing_c'][Math.min(2, step - 1)] : ((s.swingN || 0) % 2 ? 'melee_swing_b' : 'melee_swing_a'));
      /* 3D.205 owner (18 Nov): Swing 4 (overhead) is out of the one-handed set; the third blow of a quick combo is Swing 3, the rising cut */
      a.play(clip, true, true); a.attacking = true; a.atkT = performance.now(); a.comboSeen = burst ? step : 0; if (a.cur) a.cur.timeScale = burst ? 1.9 : 1;
    }
    return;
  }
  if (a.attacking && a.cur && a.cur.isRunning() && STRIKE_RE.test(a.name) && performance.now() - (a.atkT || 0) < (a.isMov() ? 600 : 1500)) return;    // let the strike finish (3D.64 owner's log, Noah: a punch held for 8 s while he walked off; a strike now holds at most 1.5 s, 0.6 s once they move)   /* 3D.59 owner's log (Marcus, Ben): only a strike clip holds; a work or carry pose left over after a fight used to freeze them while they chased */
  a.attacking = false;
  if (s._lvT > 24 && !s.carrying && anim !== 'walk' && !(a.spd > .14)) { a.play('cheer'); return; }   /* 3D.30: only cheer standing still (cheering while walking looked like a frozen slide) */   // level-up: a happy jump while the LEVEL UP burst plays
  // run (empty-handed clip) when hiding, hurrying to a downed friend, or rushing a zombie bare-handed
  const rush = s.moving !== false && (s.mode === 'hide' || s.mode === 'rescueTo' || s.mode === 'cutRun' || (s.mode === 'chase' && !hold));
  if (anim === 'walk' && rush && a.spd > (a.name === 'run' ? .65 : .8)) { a.play('run'); return; }   /* 3D.45: only sprint when actually moving fast */
  if (anim === 'walk' && !hold && s.hp < s.max * .3 && a.acts.limp_walk && !rush) { a.play('limp_walk'); return; }   /* 3D.107 badly hurt: limps */
  if (anim === 'walk' || anim === 'carry') { a.play(hold ? holdLoco(a, hold) : 'walk'); return; }
  if (!hold && HABITS.includes(a.name) && a.cur && a.cur.isRunning() && a.cur.loop === THREE.LoopOnce) return;
  a.play(hold === 'melee' ? twoIdle(a, model) : hold ? hold + '_hold_idle' : 'idle');   /* 3D.207 two-handed weapons have their own ready stance */
}
/* 3D.32 Infected Dog: a low-detail toon dog built from boxes, legs swing with its ground speed (no rig needed) */
class DogActor {
  constructor() {
    const o = new THREE.Group(), fur = toon('#5b5148'), dark = toon('#3a332d'), sore = toon('#8c3b33'), add = (geo, m, x, y, z, p = o) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; addHull(k, .012); p.add(k); return k; };
    add(new THREE.BoxGeometry(.26, .24, .62), fur, 0, .38, 0); add(new THREE.BoxGeometry(.12, .1, .18), sore, .08, .46, .05);
    this.head = new THREE.Group(); this.head.position.set(0, .5, .34); o.add(this.head);
    add(new THREE.BoxGeometry(.2, .2, .22), fur, 0, 0, .04, this.head); add(new THREE.BoxGeometry(.13, .1, .16), dark, 0, -.05, .2, this.head);
    for (const sx of [-1, 1]) { add(new THREE.ConeGeometry(.045, .12, 4), dark, sx * .07, .14, -.02, this.head); const e = new THREE.Mesh(new THREE.SphereGeometry(.022, 6, 4), new THREE.MeshBasicMaterial({ color: 0xd8ff7a })); e.position.set(sx * .055, .04, .155); this.head.add(e); }
    this.legs = []; for (const [x, z] of [[-.09, .22], [.09, .22], [-.09, -.22], [.09, -.22]]) { const g = new THREE.Group(); g.position.set(x, .3, z); add(new THREE.BoxGeometry(.07, .3, .08), dark, 0, -.15, 0, g); o.add(g); this.legs.push(g); }
    this.tail = new THREE.Group(); this.tail.position.set(0, .45, -.31); add(new THREE.BoxGeometry(.05, .05, .22), fur, 0, 0, -.1, this.tail); o.add(this.tail);
    o.scale.setScalar(1.15); this.o = o; scene.add(o); this.sh = new THREE.Mesh(blobG, blobM); scene.add(this.sh);
    this.dog = true; this.acts = {}; this.w = {}; this.arm = []; this.skin = []; this.cur = null; this.name = ''; this.yaw = 0; this.last = null; this.acc = 0; this.lite = true; this.spd = 0; this.t = 0; this.atk = 0;
    this.mixer = { update: (dt) => this.anim(dt) };
  }
  play(name) { if (name === 'collapse') this.dead = true; if (/attack/.test(name) && this.name !== name) this.atk = .35; this.name = name; }
  setWeapon() {} setArmor() {} setExpr() {} setMood() {}
  anim(dt) {
    if (this.dead) { this.o.rotation.z = Math.min(Math.PI / 2, (this.o.rotation.z || 0) + dt * 5); return; }
    const run = Math.min(1, this.spd / 1.2); this.t += dt * (3 + run * 12);
    this.legs.forEach((g, i) => { g.rotation.x = Math.sin(this.t + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * (.15 + .6 * run); });
    this.tail.rotation.y = Math.sin(this.t * 1.7) * .5; this.atk = Math.max(0, this.atk - dt);
    this.head.rotation.x = this.atk > 0 ? -Math.sin(this.atk / .35 * Math.PI) * .6 : Math.sin(this.t * .5) * .06;
  }
}
DogActor.prototype.place = Actor.prototype.place; DogActor.prototype.show = Actor.prototype.show; DogActor.prototype.dispose = Actor.prototype.dispose;
function makeCart() {   // V3D.17 rescue cart: a wooden barrow on two wheels with a pushing handle
  const g = new THREE.Group(), wood = toon('#b07a45'), dark = toon('#6b4a2e'), tyre = toon('#3a302a');
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; addHull(o, .012); g.add(o); return o; };
  add(box(.56, .06, .92), wood, 0, .3, 0);                                   // bed
  for (const sx of [-1, 1]) add(box(.05, .16, .92), dark, sx * .28, .38, 0);   // sides
  add(box(.56, .16, .05), dark, 0, .38, .46); add(box(.56, .16, .05), dark, 0, .38, -.46);
  for (const sx of [-1, 1]) { add(cyl(.17, .17, .06, 14), tyre, sx * .33, .17, .12, 0, 0, Math.PI / 2); add(cyl(.05, .05, .07, 8), wood, sx * .33, .17, .12, 0, 0, Math.PI / 2); }
  for (const sx of [-1, 1]) add(box(.04, .04, .42), dark, sx * .2, .4, -.62, -.25);   // handles toward the pusher
  add(box(.44, .04, .04), dark, 0, .45, -.82);
  scene.add(g); return g;
}
function syncPeople(dt, vis) {
  townFeel(dt);
  const seen = new Set();
  for (const s of (G.S.cut && G.S.cut.extras && G.S.cut.extras.length ? G.S.sv.concat(G.S.cut.extras) : G.S.sh ? G.S.sv.concat(G.S.sh.units) : G.guest ? G.S.sv.concat([G.guest]) : G.S.sv)) {   /* 3D.108 the stronghold squad too; 3D.134 the newcomer walking in */
    seen.add(s); let a = people.get(s);
    if (!a && personLate(s)) continue;   /* their head and clothes are still loading: they appear a moment later */
    if (!a) { a = newPerson(s); addHat(a, s.job); people.set(s, a); a.job = s.job; }
    if (a.job !== s.job) { a.dispose(); a = newPerson(s); addHat(a, s.job); people.set(s, a); a.job = s.job; }
    const carried = s.mode === 'down' && G.beingCarried(s), ra = carried && people.get(s.rescuer);
    if (carried && ra && ra.cart && ra.cart.visible) {   // V3D.17: ride in the rescuer's cart, lying down
      a.show(true); const c = ra.cart; a.o.position.set(c.position.x, .34, c.position.z); a.o.rotation.set(0, c.rotation.y + Math.PI, 0); a.yaw = c.rotation.y + Math.PI; a.o.scale.setScalar(.9); a.sh.visible = false;
      personAnim(a, s, dt); tickMixer(a, dt, vis); continue; }
    const hidden = s.mode === 'away' || !s.w || G.insideBuilding(s) || carried;
    a.show(!hidden); if (hidden) { if (a.cart) a.cart.visible = false; continue; }
    const tgt = (s.mode === 'attack' || s.mode === 'chase') && s.target && s.target.w;
    if (s.cutSnap) { s.cutSnap = 0; a.last = null; a.hist = null; a.spd = 0; a.movT = 9; const f = s.cutFace || s.faceW; if (f) a.yaw = Math.atan2(f.x - s.w.x, f.y - s.w.y); }   /* W326: a scene put them here while the picture was black: they already face the right way */
    if (s.show) { const sh = s.show; if (sh.yaw == null) sh.yaw = SHOW_YAW; if (sh.turn) sh.yaw += dt * .8; a.yaw = sh.yaw; }   /* 3D.190 Survivor test: turning on the spot */
    a.place(s.w.x, s.w.y, tgt && s.mode === 'attack' ? tgt : s.show ? null : (!s.moving && (s.faceW || (a.look && a.name === 'idle' && a.look))) || null, dt);   // V3D.14: chatting / at the fire: face them
    if (s.opOn || a.upY > .01) { const gy = a.o.position.y, w = (OP_DECK + .03 - gy) * (G.opLift ? G.opLift(s) : 0); a.upY = s.opOn ? w : Math.max(0, a.upY - dt * 3); a.o.position.y += a.upY; a.sh.position.y += a.upY; } else a.upY = 0;   /* up on an Outpost; coming off it, a quick drop back to the ground */
    setClothing(a, s); setAccessory(a, s.eq && s.eq.acc);   /* 3D.28 */
    { const hid = s.eq && s.eq.head, shape = hid && G.ITEMS[hid] && G.ITEMS[hid].shape; if (a.hatId !== (shape || null)) { a.hatId = shape || null; addHat(a, shape ? HAT_SHAPE[shape] : null, !!shape); } }   // V3D.16 equipped hat
    setHair(a, s);   /* 3D.31 */
    if (s.denny && !a.dennyOn && s.w) dennyLook(a);   /* 3D.560 Denny Marsh in the Haven (Path B): his hairnet, apron and name tag, as at Greenwater */
    if (s.show) survivorShow(a, s); else personAnim(a, s, dt); if (!s.show) habit(a, s, dt); feel(a, s, dt); if (s.act || a.fe || a.md || a.look) a.actS = s; hitWatch(a, s, s.hp < a.hp0 ? hitFrom(s, foes(), 9) : null, false); a.setMood(s.emo && s.emo.face);
    { const clean = s.mode === 'clean' && s.clC == null, still = clean && (s.clP === 'load' || s.clP === 'drop'), pushing = (s.mode === 'rescueCarry' && s.carrying) || clean; if (pushing && !a.cart) a.cart = makeCart();   // the cart rolls ahead of the rescuer, or of someone clearing bodies (it stands still while they load it)
      if (a.cart) { const was = a.cart.visible; a.cart.visible = !!pushing; if (pushing && !(still && was)) { a.cart.position.set(a.o.position.x + Math.sin(a.yaw) * .95, 0, a.o.position.z + Math.cos(a.yaw) * .95); a.cart.rotation.y = a.yaw; } } }
    { const wn = a.weapon && a.w[a.weapon]; if (wn) { if (!wn.userData.q0) wn.userData.q0 = wn.quaternion.clone();   // V3D.16 reload: the gun tips down and rattles
        if (s.reloadT > 0 && !a.isMov() && !a.acts.gun_reload) { a.play(WCLASS[a.weapon] === 'gun' ? 'gun_hold_idle' : 'melee_hold_idle'); wn.quaternion.copy(wn.userData.q0).multiply(_rq.setFromEuler(_re.set(-.9 + .18 * Math.sin(performance.now() / 60), 0, .25))); } else wn.quaternion.copy(wn.userData.q0); } } if (a.beam && a.beam.visible && !(G.S.sh && G.S.sh.view && G.S.sh.gloom) && (s.sleeping || s.mode === 'campfire' || s.mode === 'chat' || s.mode === 'useFacility' || s.mode === 'work' || s.mode === 'hospital' || s.mode === 'down' || (!a.isMov() && !['chase', 'attack', 'recover', 'postCombat'].includes(s.mode) && s.purpose !== 'patrol'))) a.beam.visible = false;   /* 3D.62 owner: the flashlight's orange pool stayed on round people asleep or standing about; it's on only while they walk or fight at night */ tickMixer(a, dt, vis); if (TRACK.on) trackActor(a, s, dt);
  }
  const T = G.S.trader;   // V3D.17 the wandering trader: a survivor-style figure in purple with a straw hat and a pack
  if (T && T.w) { seen.add(T); let a = people.get(T); if (!a) { a = new Actor(MALE, jobMaterial('Trader', 'happy', { sk: 2, hr: 3 }), false, (e) => jobMaterial('Trader', e, { sk: 2, hr: 3 })); addHat(a, 'Farmer', true); a.setWeapon(null); a.setArmor(false); people.set(T, a); }
    a.show(true); a.place(T.w.x, T.w.y, null, dt); a.play(T.moving ? (a.acts.jog && a.spd > (a.name === 'jog' ? JOG_OFF : JOG_ON) * (G.simSpeed ? G.simSpeed() : 1) ? 'jog' : 'walk') : 'idle'); tickMixer(a, dt, vis); }
  for (const m of (G.S.truck && G.S.truck.medics) || []) {   /* 3D.306 Greenwater's medics: a Medic figure in Greenwater green, pushing a stretcher cart when carrying someone */
    if (m.mode === 'in' || !m.w) continue; seen.add(m); let a = people.get(m);
    if (!a && personLate(m)) continue;
    if (!a) { a = newPerson({ job: 'Medic', id: m.id, name: m.name }); addHat(a, 'Medic'); a.setWeapon(null); a.setArmor(false); people.set(m, a); }
    a.show(true); a.place(m.w.x, m.w.y, null, dt); a.play(m.moving ? (m.mode === 'rescueCarry' && a.acts.rescue ? 'rescue' : 'jog') : m.mode === 'go' && a.acts.pick_up ? 'pick_up' : 'idle'); tickMixer(a, dt, vis);
    const pushing = m.mode === 'rescueCarry'; if (pushing && !a.cart) a.cart = makeCart();
    if (a.cart) { a.cart.visible = pushing; if (pushing) { a.cart.position.set(a.o.position.x + Math.sin(a.yaw) * .95, 0, a.o.position.z + Math.cos(a.yaw) * .95); a.cart.rotation.y = a.yaw; } } }
  for (const [s, a] of people) if (!seen.has(s)) { if (a.cart) { scene.remove(a.cart); a.cart = null; } a.dispose(); people.delete(s); }
}
/* 3D.183 Zombie test page: a zombie with z.show = { act: 'stand' | 'walk' | 'run' | 'attack', turn, yaw } plays that on the spot. The simulation still
   sees a frozen zombie (mode 'zoo'); only the figure moves. Walk, run and attack go through zombieAnim, so each kind shows the clips it uses in the game. */
const SHOW_YAW = Math.PI * .25;   /* facing the camera */
/* 3D.190 Survivor test page: the survivor plays the one clip the page asks for, on the spot, with the thing that clip is held with
   (bat for melee, rifle or pistol for firing, the tool for work). Walks, jogs and runs play at their natural pace. */
const showProp = (c) => TOOL_OF[c] || (/^gun_|gun_hold/.test(c) ? 'rifle' : c === 'pistol_fire' ? 'pistol' : /^melee2h/.test(c) ? 'sledge' : /^spear_/.test(c) ? 'spear' : /melee/.test(c) ? 'bat' : null);   /* 3D.207: the two-handed set shows the sledgehammer, the stab the spear */
function survivorShow(a, s) {
  const c = s.show.clip || 'idle', pr = showProp(c); a.attacking = false; a.setWeapon(pr && a.w[pr] ? pr : null); if (a.w.plank) a.w.plank.visible = c === 'work_barricade'; a.setArmor(false);
  a.movT = 0; a.play(c, false, s.show.again === true); s.show.again = false;
  const st = strideOf(a); a.spd = st ? st * (/run/.test(a.name) && !recRun(a) ? 1 / .85 : 1) : 0;
}
function zombieShow(a, z) {
  const act = z.show.act || 'stand';
  if (act === 'attack') { zombieAnim(a, Object.assign(Object.create(z), { mode: 'zattack', moving: false, turned: false })); return; }
  a.attacking = false;
  if (act === 'stand' && !(a.src && a.src.crawl) && !a.dog) { const h = z.type === 'raider' ? (z.ranged || (a.src && a.src.kind === 'gatling') ? 'gun_hold_idle' : 'melee_hold_idle') : 'idle'; if (a.acts && a.acts[h]) { a.play(h); return; } }
  a.spd = act === 'run' ? 2 : act === 'walk' ? .3 : 0; a.movT = act === 'stand' ? 9 : 0;
  zombieAnim(a, Object.assign(Object.create(z), { mode: 'zchase', moving: act !== 'stand', turned: false }));
  if (act !== 'stand') { const st = strideOf(a); if (st) a.spd = st * (/run/.test(a.name) && !recRun(a) ? 1 / .85 : 1); }   /* tickMixer then plays the steps at their natural speed */
}
function zombieAnim(a, z) {
  const hit = z.mode === 'zattack', fresh = hit && (!a.wasHit || z.stateTicks > a.zst + 5); a.wasHit = hit; if (hit) a.zst = z.stateTicks;   /* a new attack: its clock starts again */
  if (a.pin) { if (a.name !== a.pin.c) a.play(a.pin.c, true, true); if (a.cur) { a.cur.paused = false; a.cur.time = a.pin.t; a.cur.paused = true; } a.attacking = false; return; }   /* 3D.548 test hook (ZH3D.zPin): a pose held for a picture */
  if (z.fuseT > 0) { if (a.acts && a.acts.rot_swell && a.name !== 'rot_swell') a.play('rot_swell', true, true); return; }   /* 3D.85 */
  { const kd = a.acts && a.acts.knockdown, t = G.tick ? G.tick() : 0;   /* struck by a Swinging Log (z.downT to z.stunT): it falls, lies there and gets up */
    if (kd && z.downTo > t && z.stunT === z.downTo) { if (a.name !== 'knockdown') a.play('knockdown', true, true); kd.paused = true; kd.time = KD.end * Math.min(1, (t - z.downT) / (z.stunT - z.downT)); a.downed = true; a.attacking = false; return; }
    if (a.downed) { a.downed = false; if (kd) kd.paused = false; } }
  if (z.roarT > (G.tick ? G.tick() : 0) && a.acts && a.acts.scream) { if (!a.roared) { a.roared = true; a.play('scream', true, true); } a.attacking = false; return; } a.roared = false;   /* the boss sends his horde in, or comes himself (10n-boss-night.js) */
  if (z.mode === 'zhold' && z.moving === false && a.acts && a.acts.idle) { a.attacking = false; a.play('idle'); return; }
  if (a.dog) { a.play(z.mode); return; }   /* 3D.32 */
  if (a.src && a.src.crawl) { if (z.mode === 'zrecover' && a.attacking && !a.again && a.cur && a.cur.isRunning()) return; if (z.mode === 'zattack' || z.mode === 'zbreak' || ((z.mode === 'zbash' || z.decoy) && z.moving === false)) { if (swingNow(a, hit, fresh, z.show)) { if (!atkOwn(a, z)) a.play('crawl_attack', true, true); a.attacking = true; } return; } a.attacking = false; a.play('crawl'); return; }   /* 3D.34 */
  if (z.turned && z.mode === 'appear' && z.stateTicks > 70) { a.play('collapse', true); return; }
  if ((z.mode === 'zdig' || z.mode === 'zunder' || z.mode === 'zsurface' || z.mode === 'zbrush') && a.acts) { const c = z.mode === 'zsurface' ? 'digger_burst' : z.mode === 'zbrush' ? 'digger_brush' : 'digger_dig'; if (a.acts[c]) { if (a.name !== c) a.play(c, true, true); a.attacking = false; return; } }   /* 3D.540 the Digger's dig, its burst out of the ground and the brush-off */
  if ((z.mode === 'zraise' || z.mode === 'zpulse') && a.acts) { const c = z.mode === 'zraise' ? 'nurse_raise' : 'nurse_pulse'; if (a.acts[c]) { if (a.name !== c) a.play(c, true, true); a.attacking = false; return; } }   /* 3D.548 the Nurse gets a fallen zombie up; takes her own pulse */
  if ((z.mode === 'zleap' || z.mode === 'zperch') && a.acts) { const c = z.mode === 'zleap' ? 'leaper_jump' : 'leaper_perch'; if (a.acts[c]) { if (a.name !== c) a.play(c, true, true); a.attacking = false; return; } }   /* 3D.453 the Leaper's hurdle and gargoyle crouch */   // V3D.21: a survivor who died falls, lies still, then gets up a zombie
  if (z.mode === 'zrecover' && z.moving === false && a.attacking && !a.again && a.cur && a.cur.isRunning()) return;   /* the blow is played out: it was cut off the moment the damage landed */
  if (z.type === 'raider' && z.mode === 'zattack') { if (!a.attacking || !a.cur.isRunning()) { z.swingN = (z.swingN || 0) + 1; a.play(z.ranged || (a.src && a.src.kind === 'gatling') ? 'gun_fire' : twoSwing(a, a.weapon, z.swingN) || (z.swingN % 2 ? 'melee_swing_a' : 'melee_swing_b'), true, true); a.attacking = true; } return; }   /* 3D.114 raiders fight like people; 3D.207 with both hands on the big weapons */
  if (z.mode === 'zattack' || z.mode === 'zbreak' || z.mode === 'attack' || ((z.mode === 'zbash' || z.decoy) && z.moving === false)) { if (swingNow(a, hit, fresh, z.show)) { if (atkOwn(a, z)) return; const spit = (a.src && a.src.kind === 'spitter') && a.acts.spit && z.mode === 'zattack'; a.play((a.src && a.src.kind === 'lasher') && z.lash && a.acts.lash ? 'lash' : z.smash && a.acts.smash ? 'smash' : a.src.atkClip && a.acts[a.src.atkClip] ? a.src.atkClip : (a.src && a.src.kind === 'bloated') && a.acts.bloated_attack ? 'bloated_attack' : (a.src && a.src.kind === 'brute') && a.acts.brute_attack ? 'brute_attack' : (a.src && a.src.kind === 'sporehead') && a.acts.spore_combo ? 'spore_combo' : (a.src && a.src.kind === 'screamer') && a.acts.scream ? 'scream' : spit ? 'spit' : z.type !== 'raider' && a.acts.zombie_attack ? 'zombie_attack' : 'punch', true, true); if (spit && a.cur) a.cur.timeScale = 1.65; a.attacking = true; } return; }   /* 3D.35 brute hammer fist (also the Alpha), spitter spit: the glob leaves the mouth ~20 ticks in */   // V3D.20 zombies claw-swipe
  a.attacking = false;
  if (z.type === 'raider') { const h = z.ranged || (a.src && a.src.kind === 'gatling') ? 'gun_hold' : 'melee_hold';   /* 3D.126 the Gatling Boss carries his gun on his arm */ a.play(z.moving === false ? (h === 'melee_hold' ? twoIdle(a, a.weapon) : h + '_idle') : z.mode === 'rflee' && !z.ranged ? 'run' : holdLoco(a, h.replace('_hold', ''))); return; }   /* 3D.192 raiders walk or jog with the weapon, like the townspeople */
  if (a.src && a.src.human && a.acts.walk) { const rc = a.acts[a.src.runClip] ? a.src.runClip : 'run', wc = a.acts[a.src.walkClip] ? a.src.walkClip : 'walk'; a.play(a.spd > (a.name === rc ? .6 : .75) ? rc : wc); return; }   /* 3D.82 Lasher and Stalker move like people */
  if (z.type === 'runner' || a.dogM) { a.play(a.spd > (a.name === 'zombie_run' ? .6 : .75) * (a.dogM ? .8 : 1) ? 'zombie_run' : 'zombie_walk'); return; }   /* 3D.80 the dog gallops, the Stalker runs */   /* 3D.45: a runner that is slowing down walks (no slow-motion sprint) */
  if (a.gait && a.acts[a.gait]) { a.play(a.gait); return; }
  a.play((a.src && a.src.kind === 'bloated') && a.acts.bloated_walk ? 'bloated_walk' : 'zombie_walk');   // V3D.20 playback speed follows the ground speed (tickMixer); V3D.21 the bloated model waddles (arms fused to the belly)
}
/* 3D.540 the Digger's mound: a heap of dirt where it will come up, growing and shaking over the last seconds (G.S.dig, DIG.show ticks), broken through as it rises */
const moundMeshes = new Map(), moundMat = new THREE.MeshLambertMaterial({ color: 0xa57d4a, flatShading: true }), moundMat2 = new THREE.MeshLambertMaterial({ color: 0x7d5c37, flatShading: true });   /* the town's packed earth (#b08a52 and #7f5f3b in the ground) */
const moundG = new THREE.SphereGeometry(1, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), clodG = dode(.13, 0);
const MOUND_LUMPS = [[0, 0, .95, .85, 0], [.8, .3, .62, .55, 1], [-.75, .4, .66, .5, 1], [.3, -.8, .6, .5, 0], [-.55, -.65, .5, .4, 1], [1.1, -.35, .4, .32, 0], [-1.05, -.1, .38, .3, 0]];
function makeMound() {   /* a lumpy heap about 1.5 tiles across (3.4 units) with loose clods round its foot */
  const g = new THREE.Group();
  for (const [x, z, r, h, k] of MOUND_LUMPS) { const m = new THREE.Mesh(moundG, k ? moundMat2 : moundMat); m.position.set(x, -.02, z); m.scale.set(r * 1.15, h, r * 1.15); m.castShadow = true; g.add(m); }
  const clods = [];
  for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(clodG, i % 2 ? moundMat : moundMat2), a = i * 2.4 + .5, rr = 1.2 + (i % 3) * .22; c.position.set(Math.cos(a) * rr, .05, Math.sin(a) * rr); c.scale.setScalar(.7 + (i % 4) * .25); c.rotation.set(i, i * 2, 0); g.add(c); clods.push(c); }
  g.userData.clods = clods; scene.add(g); return g;
}
function syncMounds(dt, t) {
  const want = new Map(), DS = (window.ZH && ZH.DIG) || { show: 300, burst: 96, hit: 38 };
  for (const e of G.S.dig || []) if (e.t <= DS.show) want.set(e.z, { b: e.b, k: 1 - e.t / DS.show, up: 0 });   /* k: 0 to 1 as it nears */
  for (const z of G.S.z) if (z.mode === 'zsurface' && z.hp > 0) want.set(z, { b: z.w, k: 1, up: 1 - z.stateTicks / DS.burst });   /* up: 0 to 1 through the burst */
  for (const [key, w] of want) {
    let g = moundMeshes.get(key); if (!g) { g = makeMound(); g.userData.next = 0; moundMeshes.set(key, g); }
    const grow = Math.min(1, .35 + w.k * .65) * (w.up > .45 ? Math.max(.35, 1 - (w.up - .45) * 1.2) : 1), shake = w.up > 0 ? 0 : Math.max(0, w.k - .35) * .05;
    g.position.set(w.b.x * T + Math.sin(t * 47) * shake, 0, w.b.y * T + Math.cos(t * 53) * shake); g.scale.set(grow, grow * (w.up > 0 ? .85 : 1), grow);
    g.userData.clods.forEach((c, i) => { c.position.y = .04 + (w.up > 0 ? Math.max(0, Math.sin(Math.min(1, w.up * 2.2) * Math.PI)) * (.35 + (i % 3) * .2) : (w.k > .5 ? Math.max(0, Math.sin(t * 9 + i * 2)) * .04 * w.k : 0)); });
  }
  for (const [key, g] of moundMeshes) { if (!want.has(key)) { scene.remove(g); moundMeshes.delete(key); } else g.visible = true; }   /* no dust sprites: the ink outline drew each sprite's quad as a see-through box */
}
/* 3D.548 the Nurse's fallen: a zombie that dies near her stays lying (G.fallen) instead of sinking away. When she kneels by it, it turns to lie
   across in front of her in its knockdown pose (the frame where it lies flattest, as in the approved preview) and, through the second half of her
   raise, plays the rest of knockdown and gets up; then it is back in G.S.z and walks on. */
const KD = { fl: 34 / 30, end: 81 / 30 };   /* knockdown: lying flattest, back on its feet (tools/art/b3d/walker_down.py) */
function syncFallen(dt, vis, seen) {
  const NU = G.NURSE || { raise: 300, up: 186 }, sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (const f of G.fallen || []) { const z = f.z, a = zeds.get(z); if (!a) continue; seen.add(z);
    if (a.o.rotation.x || a.o.rotation.z) level(a, dt); if (!a.fell) { a.fell = { t: 0 }; if (a.name !== 'collapse') a.play('collapse', true, true); }
    const n = f.by, na = n && zeds.get(n), kd = a.acts.knockdown;
    if (na && kd) {
      if (!a.fell.kd) { a.fell.kd = true; a.fell.y0 = a.yaw; a.fell.p0 = { x: a.o.position.x / T, y: a.o.position.z / T }; a.fell.k = 0; a.play('knockdown', true, true); kd.paused = true; kd.time = KD.fl; }
      a.fell.k = Math.min(1, a.fell.k + dt / .35); const k = a.fell.k, want = na.yaw + Math.PI / 2; let dy = want - a.fell.y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const p = 1 - Math.max(0, n.stateTicks) / NU.raise, rise = sst(1 - NU.up / NU.raise, .95, p);
      kd.time = KD.fl + (KD.end - KD.fl) * rise;
      const x = a.fell.p0.x + (f.w.x - a.fell.p0.x) * k, y = a.fell.p0.y + (f.w.y - a.fell.p0.y) * k; a.last = null; a.place(x, y, null, dt, ZSC[z.type] || 1); a.yaw = a.fell.y0 + dy * k; a.o.rotation.y = a.yaw;
    } else if (a.fell.kd && kd) { kd.paused = true; }   /* she was stopped half-way: it stays as it is */
    tickMixer(a, dt, vis);
  }
  for (const z of G.S.z) { const a = zeds.get(z); if (a && a.fell && z.hp > 0) { if (a.acts.knockdown) a.acts.knockdown.paused = false; a.fell = null; a.last = null; } }   /* back up: its own walk and idle take over */
}
function newZed(z) {   /* a zombie's 3D body, by its kind (also for a body lying in the town after a reload, syncBodies) */
  let a;
  if (z.mk && ZSRC[z.mk]) { a = zombieOwn(z.mk); a.setWeapon(null); a.setArmor(false); if (ZMODEL[z.mk].four) a.dogM = true; }   /* 3D.182 */
  else if (z.type === 'raider' && zGat(z) && ZSRC.gatling) { a = zombieOwn('gatling'); a.setWeapon(null); a.setArmor(false); a.big = 1.2; }   /* the Toll Kings' leader: the Gatling Boss */
  else if (z.type === 'boss' && ZSRC[ZBOSS[z.bk] || 'mutant']) { a = zombieOwn(ZBOSS[z.bk] || 'mutant'); a.setWeapon(null); a.setArmor(false); a.bossOwn = true; }
  else if (z.type !== 'raider' && z.type !== 'dog' && z.type !== 'boss' && (ZVAR[z.type] || [z.type]).some((k) => ZSRC[k])) { a = zombieOwn(z.type, z.denny ? false : z.turned ? !!z.turned.fem : undefined, z.denny || z.zoo ? 0 : z.cv ??= (Math.random() * 49) | 0); a.setWeapon(null); a.setArmor(false); }
  else if (z.type === 'raider' && FAC_GEAR3D[z.fk || z.fac] && ARMOR3D[FAC_GEAR3D[z.fk || z.fac]] && !z.worker) { { const fg = FAC_GEAR3D[z.fk || z.fac], fm = MALE.v2 ? clothMaterial(false, fg, null, null, SUIT3D[fg] || null) : jobMaterial('Raider'); a = new Actor(MALE, fm, false, () => fm); } a.setWeapon(WMODEL[z.wpn] || 'bat'); a.setArmor(false); setArmor3D(a, FAC_GEAR3D[z.fk || z.fac]); }   /* 3D.141 each faction's own gear, fitted to the survivor body */
  else if (z.type === 'raider') { a = new Actor(MALE, jobMaterial('Raider'), false, (e) => jobMaterial('Raider', e)); addHat(a, 'Raider'); if (MALE.v2) { const fm = clothMaterial(false, ownClothes({ id: z.id || 1, job: 'Raider' }), null, null, 'paint'); for (const n of a.skin) n.material = fm; a.faces = () => fm; } const m = WMODEL[z.wpn] || 'bat'; a.setWeapon(m); a.setArmor(!!z.leader); }   /* 3D.104 the Toll Collector is bigger and armoured */
  else if (z.type === 'dog') { a = (ZSRC.dog && zombieOwn('dog')) || new DogActor(); if (!a.dog) { a.dogM = true; a.setWeapon(null); a.setArmor(false); } }   /* 3D.32 box dog; 3D.80 the user's dog model */
  else if (z.type === 'boss' && z.bk === 'stalker' && ZSRC.stalker) { a = zombieOwn('stalker'); a.setWeapon(null); a.setArmor(false); }   /* 3D.80 */
  else if ((z.type === 'lasher' || z.type === 'rotbomb') && ZSRC[z.type]) { a = zombieOwn(z.type); a.setWeapon(null); a.setArmor(false); }   /* 3D.80 no weapons on any zombie */
  else if (z.type === 'alpha') { a = zombieOwn('alpha') || zStandBy('brute', 0); a.setWeapon(null); a.setArmor(false); }
  else if (z.type === 'riot' && ZSRC.riot) { a = zombieOwn('riot'); a.setWeapon(null); a.setArmor(false); }   /* 3D.39 */
  else if (z.type === 'riot' && MALE.v2) { a = zombieV2('riot', false, (Math.random() * 4) | 0, true) || zStandBy('riot', 0); a.setWeapon(null); a.setArmor(true); addHat(a, 'SwatHelm', true); }
  else { const v = (Math.random() * 4) | 0; a = (MALE.v2 && (z.turned ? zombieV2(z.type, !!(FEMALE3D && z.turned.fem), v, true) : zombieV2(z.type, FEMALE3D && Math.random() < .4, v))) || zStandBy(z.type, v, z.turned && z.turned.fem); a.setWeapon(null); a.setArmor(false); }
  a.yaw = Math.random() * 6;
  if (z.glow) for (const n of a.skin) { n.material = n.material.clone(); n.material.emissive = new THREE.Color(z.glow, z.glow, z.glow * 1.08); n.material.color = new THREE.Color(1, 1, 1).multiplyScalar(1 + z.glow * .8); }   /* overnight 20 Dec (owner: "the Head of Security reads as a dark blob in the lit room"): a Stronghold test boss with glow lights his own skin a little (his own copy of the material, out of the night glow's list) */
  return a;
}
const zedScale = (a, z) => { const bk = z.type === 'boss' && z.bk && window.ZH && ZH.BOSS_KINDS && ZH.BOSS_KINDS[z.bk]; return z.type === 'raider' ? 1 : z.mk && a.src && a.src.zkey === z.mk ? ZMODEL[z.mk].sc || 1 : a.big || z.draw || z.big || (a.dogM ? 1 : bk && a.bossOwn ? bk.sc : ZSC[z.type] || 1); };
function syncZombies(dt, vis) {
  const seen = new Set();
  for (const z of (G.S.sh ? G.S.z.concat(G.S.sh.zs) : G.S.z)) {   /* 3D.108 the stronghold's dead too */
    if ((z.hp <= 0 && !(z.fuseT > 0)) || !z.w) continue; seen.add(z); let a = zeds.get(z);   /* 3D.85 a dying Rotbomb stays up while it swells */
    if (a && a.kitLate && !a.fell && gearHas(a.kitLate, false)) { const yaw = a.yaw; a.dispose(); a = newZed(z); a.o.rotation.y = a.yaw = yaw; zeds.set(z, a); }   /* its armour came in after it did */
    if (!a && MALE.v2 && zWaiting(z)) continue;   /* 3D.126 its model is still loading: it appears a moment later */
    if (!a) { a = newZed(z); const kit = raidKit(z); if (kit && !ARMOR3D[kit]) a.kitLate = kit; zeds.set(z, a); if (z.type !== 'raider' && z.type !== 'boss' && a.src && !a.src.human && !a.dogM) crowdMake(a, z.cv || zeds.size + 3); }
    hitWatch(a, z, z.hp < a.hp0 ? hitFrom(z, G.S.sh ? G.S.sh.units.concat(G.S.sv) : G.S.sv, 12) : null, z.type === 'boss' || z.type === 'brute' || z.type === 'alpha' || !!z.big);
    if (z.denny && !a.dennyOn) dennyLook(a);   /* 3D.560 */
    if (z.nem && a.nemN !== z.nem) nemLook(a, z.nem);   /* the boss that comes back: its marks */
    const tgt = z.target && z.target.w && (z.mode === 'zattack' || z.mode === 'attack') ? z.target.w : ((z.mode === 'zbash' || z.mode === 'zhold' || z.decoy) && z.moving === false || z.mode === 'zraise') && z.faceB ? z.faceB : null;
    const bk = z.type === 'boss' && z.bk && window.ZH && ZH.BOSS_KINDS && ZH.BOSS_KINDS[z.bk];   /* 3D.80 a boss kind with its own model uses its own size */
    if (z.show) { const sh = z.show; if (sh.yaw == null) sh.yaw = SHOW_YAW; if (sh.turn) sh.yaw += dt * .8; a.yaw = sh.yaw; }   /* 3D.183 Zombie test: turning on the spot (a full turn in 8 s) */
    a.place(z.w.x, z.w.y, tgt, dt, z.type === 'raider' ? 1 : z.mk && a.src && a.src.zkey === z.mk ? ZMODEL[z.mk].sc || 1 : a.big || z.draw || z.big || (a.dogM ? 1 : bk && a.bossOwn ? bk.sc : ZSC[z.type] || 1)); if (z.show) zombieShow(a, z); else zombieAnim(a, z); if (z.act) a.actS = z; tickMixer(a, dt, vis); if (z.lmp) { a.lmpT = (a.lmpT || 0) + Math.min(a.spd, 1.2) * dt * 5.5; const d = Math.max(0, Math.sin(a.lmpT)); a.o.rotation.z = -.05 - .15 * d; a.o.position.y -= .05 * d; }   /* a leg caught in a trap: he drops to one side at every other step */ if (z.mode === 'zleap' && z.lift > 0) a.o.position.y += z.lift * .75;   /* overnight 20 Dec: z.draw, a Stronghold test boss's size on screen when it should look bigger than its body (the Ringleader: a hunched walker) */   /* 3D.453 the Leaper's hurdle clears a person-high fence (LEAP.lift) */ if (z.hid) a.o.position.y = -60;   /* 3D.115 behind a shut door */
  }
  syncFallen(dt, vis, seen);   /* 3D.548 */
  for (const [z, a] of zeds) if (!seen.has(z) && a.fell) { zeds.delete(z); a.fell = null; bodyFell(z, a); dead.set(a, 3); }   /* a body the Nurse never got to: it sinks away from where it lies (no second fall) */
  for (const [z, a] of zeds) if (!seen.has(z)) { zeds.delete(z); if (z.type === 'raider' ? !(z.hp <= 0) : !a.lite || z.escaped || z.burst) { a.dispose(); continue; }   /* 3D.85 a burst Rotbomb leaves no body */   /* escaped: walked off the map, no death fall */ bodyFell(z, a); dead.set(a, 0); layOff(a); a.flinch = null; if (a.beam) { scene.remove(a.beam); a.beam = null; } a.play(fallOf(a, z.bid ?? z.cv ?? zCount + dead.size), true, true); bloodGone(z); }
  for (const c of G.corpses) c.__3d = true;
  lieMade = 0;   /* at most two new lying shapes a frame: a whole crowd falling at once does not stop the picture */
  for (const [a, t0] of dead) {   // fall, lie still, then sink away (the 2D corpse fades over the same time)
    const t = t0 + dt; dead.set(a, t); tickMixer(a, dt, vis);
    if (a.stay && t > LIE.still && lieMade < 2) { dead.delete(a); lieDown(a); continue; }   /* it stays where it fell until it is cleared away */
    if (t < 3 && !a.dog) { const h = layBones(a).pelvis; if (h) { h.n.getWorldPosition(_mv); a.sh.position.x = _mv.x; a.sh.position.z = _mv.z; } if (a.o.rotation.x || a.o.rotation.z) level(a, dt); }   /* the shadow goes down with the body, not left where it stood */
    if (a.stay) continue;   /* waiting its turn to be made a lying shape: it stays on the ground */
    if (t > 3) a.o.position.y = -(t - 3) * .4; if (t > 4.2) { a.dispose(); dead.delete(a); }
  }
  lyingTick(dt); syncBodies(dt);
}
/* Pet dog in 3D (owner, 21 Dec: "Can you make a dog pet in tripo also. We should replace the pixel one"): the owner's Tripo dog
   (tools/art/b3d/ai_petdog.py: walk, gallop, idle, sniff and shake off) trails its owner where the pixel dog did (G.petPos); the 2D dog
   is not drawn while this one is (ZH3D.petShown). Drawn .8 of its file's size: its head comes to about the survivor's hip. */
/* 23 Dec (owner: the dog's "leg movement is way too rapid", "doesn't look like it is moving like a dog"): each gait is [clip, its natural ground
   speed (model units a second at timeScale 1, planted feet: doggallop.py's stride / cycle), the speed it is used up to]. The old numbers were the
   stride per cycle, not per second, so the legs ran up to 2.2x fast; and a dog following a walking person galloped all the time. Now: walk, then
   the new trot for keeping up with a walking owner, the gallop only when they run; the legs play at .7x to 1.35x of their own pace. */
const PET3D = { dog: { url: 'assets/characters/ai3d_v2/pet_dog.glb', sc: .8, gaits: [['walk', .29, .6], ['trot', 1.1, 1.6], ['run', 1.85, 99]] },   /* W325 (3D.606) */
  cat: { url: 'assets/characters/ai3d_v2/pet_cat.glb', sc: .8, gaits: [['walk', .27, .6], ['trot', .86, 1.3], ['run', 1.22, 99]] } },   /* W325 (owner, 21 Dec: "do a cat 3D and model too"): ai_petcat.py */
  pets = new Map(), PETSRC = {}, PETLOAD = {};
function petLoad(k) { if (PETSRC[k] || PETLOAD[k]) return; PETLOAD[k] = true; load(PET3D[k].url).then((g) => { g.scene.traverse((o) => { if (o.isSkinnedMesh && !g.body) g.body = o; }); toonScene(g.scene, null, true); g.stride = {}; PETSRC[k] = g; }).catch((e) => { console.warn('pet model', k, e); }); }
function syncPets(dt, vis) {
  const seen = new Set();
  if (!(G.S.sh && G.S.sh.view)) for (const s of G.S.sv) {
    const k = s.pet && s.pet.kind, P = PET3D[k];
    if (!P || !s.w || s.mode === 'away' || G.insideBuilding(s)) continue;
    if (!PETSRC[k]) { petLoad(k); continue; }
    seen.add(s); let a = pets.get(s); if (a && a.kind !== k) { a.dispose(); pets.delete(s); a = null; }
    if (!a) { const m = zMats['pet' + k] ||= nightLit(new THREE.MeshToonMaterial({ map: PETSRC[k].body.material.map, gradientMap: grad }), .2); a = new Actor(PETSRC[k], m, true); a.kind = k; a.idleT = (s.i || 0) % 9; pets.set(s, a); }
    const pp = G.petPos(s); a.place(pp.w.x, pp.w.y, null, dt, P.sc);
    if (a.isMov() || a.spd > .12) { a.idleT = 0; const gi = P.gaits.findIndex((g) => g[0] === a.name);   // a little hysteresis, so it doesn't flick between gaits
      a.play(P.gaits.find((g, i) => a.spd < g[2] * (i < gi ? .85 : i === gi ? 1.15 : 1))[0]); }
    else if (a.name === 'shake' && a.cur && a.cur.time < a.cur.getClip().duration - .02) { /* lets the shake finish */ }
    else { a.idleT += dt; if (a.idleT > 18) { a.idleT = 0; a.play('shake', true, true); } else a.play('idle'); }
    { const g = P.gaits.find((x) => x[0] === a.name); if (a.cur) a.cur.timeScale = g ? Math.max(.7, Math.min(1.35, a.spd / g[1])) : 1; }
    tickMixer(a, dt, vis);
  }
  for (const [s, a] of pets) if (!seen.has(s)) { a.dispose(); pets.delete(s); }
}
/* ---------------- the fallen stay lying where they fell until they are cleared away (S.dead, S.pile, src/game/10l-cleanup.js) ----------------
   W307 step 2 (3D.553; owner, 12 Dec: "Yes for bodies stay until morning") left them until 06:00, when they all sank into the ground; by day they sank
   after 4 seconds. Owner, 23 Dec: a crew carts them out and you burn them, so now they stay, day and night, and are still there after a reload.
   Once a body's fall has played (LIE.still seconds) its pose is frozen into a plain shape (lieDown). The town keeps CLEAN.max of them; stronghold kills sink as before.
   A body with an id (bid) is drawn in one of three places: on the ground, on a cart (somebody's, or one left standing), or on the pile. */
const LIE = { still: 2.9, sink: 1.2, cell: .03 };
const lying = [], sinking = [], bodyA = new Map(); let lieClock = 0, bodySeen = -1, bodyArr = null, bodyMiss = false, cartN = 0;
function bodyFell(z, a) { a.stay = z.bid != null; a.bid = z.bid; a.sc0 = a.o.scale.x; if (a.stay) bodyA.set(z.bid, a); }
/* a frozen body is a plain shape: its lying pose is worked out once for each kind of model, made lighter (corners closer than LIE.cell are joined),
   and every body of that kind is drawn together with the rest (an InstancedMesh for each shape and material). Its live figure, with its bones,
   is thrown away. 150 bodies after a boss night cost about as much to draw as a few living zombies. */
const lieShapes = new Map(), lieIds = new WeakMap(), lieSets = new Map(); let lieIdN = 0, lieDirty = false;
const lieId = (o) => { let n = lieIds.get(o); if (!n) lieIds.set(o, n = ++lieIdN); return n; };
const _lv = new THREE.Vector3(), _lm = new THREE.Matrix4(), _lq = new THREE.Quaternion(), _le = new THREE.Euler(), _ls = new THREE.Vector3();
function lieLighter(n, inv, sc) {   /* one mesh of a posed body, as a plain shape with fewer corners */
  const g = n.geometry, P = g.attributes.position, U = g.attributes.uv, C = g.attributes.color, ix = g.index, N = ix ? ix.count : P.count, at = (i) => (ix ? ix.getX(i) : i), c = LIE.cell / sc, cellOf = new Int32Array(P.count), rep = new Int32Array(P.count), cells = new Map(), reps = new Map(), sum = [], uv = [], col = [], own = [], rest = [], SI = n.isSkinnedMesh && g.attributes.skinIndex, SW = SI && g.attributes.skinWeight, bone = (i) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const q = SW.getComponent(i, k); if (q > w) { w = q; b = SI.getComponent(i, k); } } return b; };
  _lm.multiplyMatrices(inv, n.matrixWorld);
  for (let i = 0; i < P.count; i++) { _lv.fromBufferAttribute(P, i); if (n.isSkinnedMesh) n.applyBoneTransform(i, _lv); _lv.applyMatrix4(_lm);
    const k = Math.round(_lv.x / c) + ',' + Math.round(_lv.y / c) + ',' + Math.round(_lv.z / c); let q = cells.get(k); if (q === undefined) { cells.set(k, q = sum.length); sum.push([0, 0, 0, 0]); } const s = sum[q]; s[0] += _lv.x; s[1] += _lv.y; s[2] += _lv.z; s[3]++; cellOf[i] = q;
    const u = U ? U.getX(i) : 0, v = U ? U.getY(i) : 0, k2 = q + '|' + Math.round(u * 24) + ',' + Math.round(v * 24); let r = reps.get(k2); if (r === undefined) { reps.set(k2, r = own.length); own.push(q); uv.push(u, v); if (SI) rest.push(P.getX(i), P.getY(i), P.getZ(i), bone(i)); if (C) col.push(C.getX(i), C.getY(i), C.getZ(i)); } rep[i] = r; }
  const idx = [], done = new Set(); for (let i = 0; i + 2 < N; i += 3) { const a = at(i), b = at(i + 1), d = at(i + 2), x = cellOf[a], y = cellOf[b], z = cellOf[d]; if (x === y || y === z || x === z) continue; const m = Math.min(x, y, z), k = m === x ? x + ',' + y + ',' + z : m === y ? y + ',' + z + ',' + x : z + ',' + x + ',' + y; if (done.has(k)) continue; done.add(k); idx.push(rep[a], rep[b], rep[d]); }
  /* smooth normals from the joined corners, so a seam in the picture does not show as an edge */
  const nr = new Float32Array(sum.length * 3), mid = sum.map((s) => [s[0] / s[3], s[1] / s[3], s[2] / s[3]]); for (let i = 0; i < idx.length; i += 3) { const a = own[idx[i]], b = own[idx[i + 1]], d = own[idx[i + 2]], A = mid[a], B = mid[b], D = mid[d], e = B[0] - A[0], f = B[1] - A[1], h = B[2] - A[2], p = D[0] - A[0], q = D[1] - A[1], r = D[2] - A[2], nx = f * r - h * q, ny = h * p - e * r, nz = e * q - f * p; for (const k of [a, b, d]) { nr[k * 3] += nx; nr[k * 3 + 1] += ny; nr[k * 3 + 2] += nz; } }
  const o = new THREE.BufferGeometry(), pos = new Float32Array(own.length * 3), nor = new Float32Array(own.length * 3); own.forEach((q, i) => { pos.set(mid[q], i * 3); const l = Math.hypot(nr[q * 3], nr[q * 3 + 1], nr[q * 3 + 2]) || 1; for (let k = 0; k < 3; k++) nor[i * 3 + k] = nr[q * 3 + k] / l; });
  o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (U) o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (C) o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (SI) o.setAttribute('lieR', new THREE.Float32BufferAttribute(rest, 4));   /* where each corner sits on the standing figure, and its bone: painted clothes are placed by these */
  o.setAttribute('lieSk', new THREE.BufferAttribute(new Float32Array(own.length).fill(1), 1)); o.setIndex(idx); return o;   /* lieSk: the ink pass treats it like a living body (no lines on its creases) */
}
let lieMade = 0;
function lieDown(a) {   /* freeze the body as it lies now */
  const o = a.o, yaw = o.rotation.y, sc = o.scale.x, p = o.position.clone(), vis = []; o.visible = true; o.matrixWorldAutoUpdate = true;
  { const walk = (n) => { if (!n.visible && !n.userData.hull) return; if (n.isMesh && !n.userData.hull && n.geometry) vis.push(n); for (const c of n.children) walk(c); }; walk(o); }
  const key = [lieId(a.src || o), a.name, a.cur ? Math.round(a.cur.time * 20) : 0, ...vis.map((n) => lieId(n.geometry))].join();
  let S = lieShapes.get(key); if (!S) { lieMade++; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrixWorld(true); for (const n of vis) if (n.skeleton) n.skeleton.update(); _lm.copy(o.matrixWorld); const inv = o.matrixWorld.clone().invert();
    const h = o.getObjectByName('hips') || o.getObjectByName('Hips') || o.getObjectByName('pelvis'), hp = h ? h.getWorldPosition(new THREE.Vector3()) : { x: 0, z: 0 }; lieShapes.set(key, S = { hip: { x: hp.x, z: hp.z }, geos: vis.map((n) => lieLighter(n, inv, sc)) }); }
  a.parts = S.geos.map((g, i) => ({ g, m: vis[i].material })).filter((q) => q.g.index.count); a.hip = S.hip; a.sc = sc; a.m = new THREE.Matrix4(); a.pos = p; a.rot = [0, yaw, 0]; a.dispose(); a.o = a.mixer = a.acts = a.cur = a.skin = null; lieMat(a); lying.push(a);
}
function lieMat(a) { a.m.compose(a.pos, _lq.setFromEuler(_le.set(a.rot[0], a.rot[1], a.rot[2], 'YXZ')), _ls.setScalar(a.sc)); lieDirty = true; }
function bodyPut(a, x, y, z, yaw, tx = 0, tz = 0) {   /* a frozen body somewhere else, its middle at x, z */
  const c = Math.cos(yaw) * a.sc, n = Math.sin(yaw) * a.sc, h = a.hip; a.rot = [tx, yaw, tz]; a.pos.set(x - (h.x * c + h.z * n), y, z - (-h.x * n + h.z * c)); lieMat(a);
}
function lieUp(a, wait) { a.sinkT = -wait; a.y0 = a.pos.y; sinking.push(a); }   /* it sinks into the ground */
function lyingTick(dt) { lieClock += dt;
  for (let i = sinking.length - 1; i >= 0; i--) { const a = sinking[i]; a.sinkT += dt; if (a.sinkT <= 0) continue; a.pos.y = a.y0 - a.sinkT * .4; lieMat(a); if (a.sinkT > LIE.sink) sinking.splice(i, 1); }
}
function fallOf(a, seed) { if ((a.src && (a.src.crawl || a.src.four))) return 'collapse'; const L = FALLS.filter((c) => a.acts[c]); return L.length ? L[(seedOf(seed * 7 + 3) * L.length) | 0] : 'collapse'; }   /* the same body falls the same way after a reload */
function lieDraw() {   /* every lying body into its shape's set */
  if (!lieDirty) return; lieDirty = false; for (const q of lieSets.values()) q.n = 0;
  const L = lying.concat(sinking); for (let pass = 0; pass < 2; pass++) for (const a of L) for (const p of a.parts) { const m = a.char ? charOf(p.m) : p.m, k = lieId(p.g) + '|' + m.uuid; let q = lieSets.get(k); if (!q) lieSets.set(k, q = { n: 0, need: 0, im: null });
    if (!pass) { q.need = (q.need || 0) + 1; q.g = p.g; q.m = m; continue; }
    if (!q.im || q.im.instanceMatrix.count < q.need) { if (q.im) { scene.remove(q.im); q.im.dispose(); } q.im = new THREE.InstancedMesh(q.g, q.m, Math.ceil(q.need * 1.5) + 3); q.im.receiveShadow = true; scene.add(q.im); }
    q.im.setMatrixAt(q.n++, a.m); }
  for (const [k, q] of lieSets) { q.need = 0; if (!q.im) continue; if (!q.n) { scene.remove(q.im); q.im.dispose(); lieSets.delete(k); continue; } q.im.count = q.n; q.im.instanceMatrix.needsUpdate = true; q.im.boundingSphere = null; }
}
function bodyMake(b) {   /* a body with no figure yet (after a reload, or one of Lena's): made lying down */
  const z = { type: b.t, mk: b.mk, bk: b.bk, cv: b.cv || 0 }; if (MALE.v2 && zWaiting(z)) return null;
  const a = newZed(z); a.bid = b.i; a.stay = true; const sc = zedScale(a, z); a.place(b.x || 0, b.y || 0, null, 0, sc); a.sc0 = sc; a.yaw = (b.i * 2.399) % 6.283; a.o.rotation.y = a.yaw; a.play(fallOf(a, b.i), true, true);
  if (a.cur) { a.cur.time = a.cur.getClip().duration; a.mixer.update(0); } bodyA.set(b.i, a); lieDown(a); return a;
}
const lieDrop = (a) => { const i = lying.indexOf(a); if (i >= 0) { lying.splice(i, 1); lieDirty = true; } };
function syncBodies(dt) {
  if (!G.bodyVer) return; const S = G.S, D = S.dead || [], P = S.pile; let budget = 3; const missed = bodyMiss;
  const need = (b) => { let a = bodyA.get(b.i); if (!a && budget > 0 && !(G.fallen || []).some((f) => f.z.bid === b.i)) { budget--; a = bodyMake(b); } if (!a) bodyMiss = true; return a && !dead.has(a) && a.parts ? a : null; };
  if (bodySeen !== G.bodyVer() || bodyArr !== D || bodyMiss) {   /* something changed: who lies where */
    bodySeen = G.bodyVer(); bodyArr = D; bodyMiss = false; const keep = new Set();
    if (!S.sh || !S.sh.view) for (const b of D) { keep.add(b.i); const a = need(b); if (a && a.at && a.at !== 'lie') { bodyPut(a, b.x * T, groundH(b.x * T, b.y * T), b.y * T, (b.i * 2.399) % 6.283); a.at = 'lie'; } else if (a) a.at = 'lie'; } else for (const b of D) keep.add(b.i);
    for (const s of S.sv) for (const b of s.clL || []) keep.add(b.i);
    for (const c of S.carts || []) for (const b of c.L) keep.add(b.i);
    if (P) for (const b of P.t) keep.add(b.i);
    for (const [i, a] of bodyA) if (!keep.has(i)) { bodyA.delete(i); if (dead.has(a)) { a.stay = false; dead.set(a, Math.min(dead.get(a), 3)); continue; } lieDrop(a); if (a.at !== 'cart' && a.at !== 'pile') lieUp(a, 0); }
  }
  cartN = 0; const onCart = (L, c) => L.forEach((b, k) => { let a = bodyA.get(b.i); if (a && dead.has(a)) { dead.delete(a); if (a.cur) { actOff(a); layOff(a); a.flinch = null; a.mixer.update(.2); a.cur.time = a.cur.getClip().duration; a.mixer.update(0); }   /* bug hunt, 25 Dec (a new player: two grey zombies standing still that nobody could attack): a body taken up while it was still falling was frozen on its feet; at 3x a search is over in .6 s, and the second body of a pair is not waited for at all. The fall is played to its end first (as bodyMake does) */ lieDown(a); } a = a || need(b); if (!a || !a.parts) return; cartN++; a.at = 'cart'; const side = (k % 2 ? 1 : -1) * .09, lay = k >> 1; if (a.cx === c.position.x && a.cz === c.position.z && a.ck === k && a.cy === c.rotation.y) return; a.cx = c.position.x; a.cz = c.position.z; a.ck = k; a.cy = c.rotation.y;
    const cs = Math.cos(c.rotation.y), sn = Math.sin(c.rotation.y); bodyPut(a, c.position.x + side * cs, c.position.y + .33 + lay * .13, c.position.z - side * sn, c.rotation.y + (k % 2 ? Math.PI : 0) + ((b.i * 7) % 5 - 2) * .06); });
  for (const s of S.sv) { const L = s.clL; if (!L || !L.length) continue; const pa = people.get(s), c = pa && pa.cart; if (c && c.visible) onCart(L, c); }
  /* a cart left standing by someone pulled away: where they let go of it, with its load */
  const stand = S.carts || []; for (const c of stand) { let g = cartsG.get(c.i); if (!g) { g = makeCart(); cartsG.set(c.i, g); const s = S.sv.find((q) => q.id === c.by), pa = s && people.get(s), k = pa && pa.cart, x = c.x * T, z = c.y * T;
      if (k && Math.hypot(k.position.x - x, k.position.z - z) < 2.5) { g.position.copy(k.position); g.rotation.y = k.rotation.y; } else { g.position.set(x, groundH(x, z), z); g.rotation.y = (c.i * 2.399) % 6.283; } } onCart(c.L, g); }
  if (cartsG.size > stand.length) for (const [i, g] of cartsG) if (!stand.some((c) => c.i === i)) { scene.remove(g); cartsG.delete(i); }
  syncBurn(S.burn && S.burn.st ? S.pile : S.burn); syncOvens();   /* no ring of stones for the furnace, unless a pile still stands outside */
  syncPile(dt, P, need, missed); lieDraw();
}
const cartsG = new Map(); let burnG = null;
/* the burn spot: a ring of stones round a bare dark patch; it is there from the first clean-up on, with or without a pile on it */
function syncBurn(B) {
  if (!B) { if (burnG) burnG.visible = false; return; }
  if (!burnG) { burnG = new THREE.Group(); const N = 13, st = merge(Array.from({ length: N }, (_, i) => { const a = i / N * 6.283 + Math.sin(i * 5.1) * .08, r = 1.5 + Math.sin(i * 3.7) * .06, s = .15 + .05 * Math.abs(Math.sin(i * 2.3)); return new THREE.IcosahedronGeometry(1, 1).scale(s * 1.25, s * .8, s).rotateY(i * 1.9).translate(Math.cos(a) * r, s * .4, Math.sin(a) * r); }));
    const m = new THREE.Mesh(st, toon('#9a9a94')); m.castShadow = m.receiveShadow = true; addHull(m, .014); burnG.add(m);
    const d = new THREE.Mesh(blobG, blobFlat.clone()); d.material.color = new THREE.Color(0x2a2018); d.material.opacity = .55; d.renderOrder = 1; d.position.y = .03; d.scale.set(4.6, 1, 4.6); burnG.add(d); scene.add(burnG); }
  const x = B.x * T, z = B.y * T; burnG.visible = true; if (burnG.position.x !== x || burnG.position.z !== z) burnG.position.set(x, groundH(x, z), z);
}
/* the burn pile: the first bodies brought (up to CLEAN.show) stacked in rings, on a dark heap that grows with the count; lit, it burns with the live
   fire, the bodies char and the heap sinks; then a burnt patch */
let pileG = null, pileActs = [], pileK = '', pileShrT = 0, ashM = null;
/* a burnt body keeps its own picture (clothes, face), scorched: less colour, darker, still shaded, and with the same faint glow at night (owner, 23 Dec,
   on the one flat dark brown they all had: "maybe too dark that it's losing the 3D look of the zombie") */
const CHAR = { col: [.42, .35, .3], grey: .55, glow: .9 }, charred = new Map();
function charOf(m) {
  let c = charred.get(m); if (c) return c; c = m.clone(); charred.set(m, c); const own = m.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : () => m.onBeforeCompile.toString(), prev = m.onBeforeCompile;
  const burn = (v) => `${v} = mix(${v}, vec3(dot(${v}, vec3(.3, .59, .11))), ${CHAR.grey.toFixed(2)}) * vec3(${CHAR.col.map((q) => q.toFixed(3)).join()});\n`;
  c.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', burn('diffuseColor.rgb') + '#include <alphatest_fragment>').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + burn('totalEmissiveRadiance')); };
  c.customProgramCacheKey = () => own() + '|char'; if (c.map && m.userData.nightGlow) nightLit(c, m.userData.nightGlow * CHAR.glow); return c;
}
const charMat = new THREE.MeshToonMaterial({ color: 0x2a2220, gradientMap: grad }), PILE_L = [[10, .74, .02], [9, .56, .2], [7, .4, .38], [5, .25, .56], [4, .16, .72], [3, .1, .86], [2, .06, .98]];
const pileSlot = (j) => { let k = j; for (const [n, r, y] of PILE_L) { if (k < n) return { a: k / n * 6.283 + y * 5, r, y }; k -= n; } return { a: j, r: .1, y: .98 }; };
function syncPile(dt, P, need, missed) {
  const A = G.S.ash; if (A && !ashM) { ashM = new THREE.Mesh(blobG, blobFlat.clone()); ashM.material.color = new THREE.Color(0x140f0c); ashM.material.opacity = .8; ashM.renderOrder = 1; scene.add(ashM); }
  if (ashM) { ashM.visible = !!A; if (A) { const k = 2.2 + Math.min(1.8, A.n * .02); ashM.position.set(A.x * T, groundH(A.x * T, A.y * T) + .035, A.y * T); ashM.scale.set(k, 1, k); } }
  if (!P) { if (pileG) { scene.remove(pileG); pileG = null; pileActs = []; pileK = ''; } return; }
  const wx = P.x * T, wz = P.y * T, gy = groundH(wx, wz), now = G.tick(), k = P.lit ? Math.max(0, Math.min(1, (now - P.lit) / Math.max(1, P.until - P.lit))) : 0, f = Math.max(1, Math.min(1.75, Math.cbrt(P.n / 24)));
  if (!pileG) { pileG = new THREE.Group(); scene.add(pileG);
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), toon('#4b4a3a')); h.castShadow = true; pileG.add(h); pileG.userData.heap = h;
    const logs = merge([0, 1, 2, 3, 4, 5].map((i) => cyl(.055, .065, 1.7, 7).rotateZ(Math.PI / 2).rotateY(i * .55).translate(Math.sin(i * 2.1) * .2, .06 + (i % 2) * .08, Math.cos(i * 1.7) * .25))); const lm = new THREE.Mesh(logs, toon('#7a5636')); lm.castShadow = true; addHull(lm, .012); pileG.add(lm); pileG.userData.logs = lm; }
  pileG.position.set(wx, gy, wz); const U = pileG.userData, sink = 1 - .82 * Math.max(0, (k - .15) / .85);
  U.logs.scale.set(f, 1, f); U.heap.visible = P.n > 6; { const hh = Math.min(.95, .1 + P.n * .022) * f * .8 * sink; U.heap.scale.set(.72 * f, hh, .72 * f); } if (P.lit && k > .2 && U.heap.material !== charMat) U.heap.material = charMat;
  pileShrT -= dt; const key = [P.x, P.y, P.n, P.lit || 0, P.t.length].join(); if (missed || key !== pileK || (P.lit && pileShrT <= 0)) { pileK = key; pileShrT = .3; pileActs = [];
    P.t.forEach((b, j) => { const a = need(b); if (!a) return; pileActs.push(a); a.at = 'pile'; const q = pileSlot(j), yaw = q.a + Math.PI / 2 + ((b.i * 13) % 7 - 3) * .16; bodyPut(a, wx + Math.cos(q.a) * q.r * f, gy + .1 + q.y * f * sink, wz + Math.sin(q.a) * q.r * f, yaw, ((b.i * 5) % 5 - 2) * .05, ((b.i * 3) % 5 - 2) * .06);
      if (P.lit && k > .12 + (j % 10) * .03 && !a.char) { a.char = true; lieDirty = true; } }); }
  if (P.lit) { if (!U.f2) { U.f2 = [fire2(0, .25, 0, 1.5 * f), fire2(-.5 * f, .1, .3 * f, 1.0 * f, { light: false }), fire2(.45 * f, .1, .35 * f, .95 * f, { light: false })]; for (const q of U.f2) { q.userData.f2.lvl = 0; pileG.add(q); } U.up = 0; nrmSkipT = 0; }   /* flames and smoke stay out of the ink pass from their first frame */
    U.f2[0].userData.f2.lk = .3 + .6 * Math.max(0, glowNow);   /* by day the fire hardly lights the ground */
    U.up = Math.min(1, U.up + dt / 2.5); const lv = U.up * (k > .8 ? Math.max(.12, (1 - k) / .2) : 1); U.f2.forEach((q, i) => { q.userData.f2.lvl = Math.max(0, Math.min(1, lv * 1.6 - i * .3)); }); }
}
/* ---------------- W307 step 3 (3D.557): blood on the ground where a zombie or a person is hit, until 06:00 ----------------
   Owner, 12 Dec, 00:10: "Blood as much as in E is ok" (mockup runs/ui_samples/horde_e.png). Every hit in the town (not in a stronghold
   or a scene) leaves a small splash where the one hit stands; whoever falls leaves a pool under them. It stays until the next 06:00,
   then it all dries away together with the bodies (staggered over a couple of seconds). Settings → Blood turns it off (and the old
   blood painted on stronghold floors and walls). Drawn cheaply: four instanced flat decals (one draw call each, one shared picture),
   at most BLOOD.max; past that the oldest goes. A splash spreads out over a third of a second when it lands. Not saved. */
const BLOOD = { max: 1100, grow: .35, dry: 1.4, spread: 2.5, hit: [.16, .3], pool: [.42, .8], off: .28 };
function bloodTex() {   /* a 2x2 sheet: two pools, a spray, a scatter of drops; dark red, soft edges */
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N * 2; const x = c.getContext('2d'); let sd = 307; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const blob = (cx, cy, rad, a) => { const g = x.createRadialGradient(cx, cy, rad * .2, cx, cy, rad); g.addColorStop(0, `rgba(96,10,10,${a})`); g.addColorStop(.75, `rgba(122,18,16,${a * .95})`); g.addColorStop(1, 'rgba(122,18,16,0)'); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill(); };
  for (let q = 0; q < 4; q++) { const ox = (q % 2) * N, oy = (q >> 1) * N, m = N / 2;
    if (q < 2) { for (let i = 0; i < 9; i++) { const an = r() * 6.3, d = r() * m * .32; blob(ox + m + Math.cos(an) * d, oy + m + Math.sin(an) * d * .8, m * (.28 + r() * .26), .95); }
      for (let i = 0; i < 10; i++) { const an = r() * 6.3, d = m * (.55 + r() * .3); blob(ox + m + Math.cos(an) * d, oy + m + Math.sin(an) * d, m * (.04 + r() * .06), .9); } }
    else if (q === 2) { for (let i = 0; i < 26; i++) { const t = r(), an = (r() - .5) * .9, d = t * m * .85; blob(ox + m * .2 + Math.cos(an) * d, oy + m + Math.sin(an) * d, m * (.2 - t * .15 + r() * .05), .9); } blob(ox + m * .3, oy + m, m * .26, .95); }
    else { for (let i = 0; i < 16; i++) { const an = r() * 6.3, d = r() * m * .7; blob(ox + m + Math.cos(an) * d, oy + m + Math.sin(an) * d, m * (.05 + r() * .1), .92); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const bloodMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad, map: bloodTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); bloodMat.userData.snowP = true;   /* no snow on top of it */
const bloodSets = [0, 1, 2, 3].map((q) => { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv, u0 = (q % 2) / 2, v0 = 1 - ((q >> 1) + 1) / 2; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) / 2, v0 + uv.getY(i) / 2);
  const m = new THREE.InstancedMesh(g, bloodMat, BLOOD.max); m.count = 0; m.frustumCulled = false; m.renderOrder = 1; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BLOOD.max * 3), 3); scene.add(m); return { m, list: [] }; });
const bloodHp = new WeakMap(); let bloodN = 0, bloodDirty = false, bloodOn = true; const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _bs = new THREE.Vector3(), _bp = new THREE.Vector3(), _by = new THREE.Vector3(0, 1, 0), _bc = new THREE.Color();
function bloodHere() { return !G.S.sh && !G.S.cut; }
function bloodClearAt() { return (G.S.hour >= 6 ? G.S.day + 1 : G.S.day) * 24 + 6; }   /* the next 06:00, in hours */
function bloodPut(x, y, kind, size) {   /* x, y in tiles; kind 0-1 pool, 2 spray, 3 drops; size in tiles */
  const set = bloodSets[kind]; if (bloodN >= BLOOD.max) { let o = null, oi = -1, os = null; for (const st of bloodSets) for (let i = 0; i < st.list.length; i++) if (!o || st.list[i].n < o.n) { o = st.list[i]; oi = i; os = st; } if (os) { os.list.splice(oi, 1); bloodN--; } }
  if (set.list.length >= BLOOD.max) return; const wx = x * T, wz = y * T;
  set.list.push({ x: wx, z: wz, y: groundH(wx, wz) + .03, s: size * T, yaw: Math.random() * 6.3, k: .25 + Math.random() * .2, t: 0, n: ++bloodClock.n, end: bloodClearAt(), dry: null, sq: .7 + Math.random() * .3 });
  bloodN++; bloodDirty = true;
}
const bloodClock = { n: 0 };
const rr = (a) => a[0] + Math.random() * (a[1] - a[0]);
function bloodHit(w, big) {   /* one hit: a splash near them, sometimes a few drops beside it */
  const an = Math.random() * 6.3, d = Math.random() * BLOOD.off; bloodPut(w.x + Math.cos(an) * d, w.y + Math.sin(an) * d, Math.random() < .6 ? 2 : 3, rr(BLOOD.hit) * (big ? 1.4 : 1));
  if (Math.random() < .45) { const a2 = Math.random() * 6.3; bloodPut(w.x + Math.cos(a2) * .35, w.y + Math.sin(a2) * .35, 3, rr(BLOOD.hit) * .8); }
}
function bloodFall(w, big) {   /* someone fell: a pool under them and a little around it */
  bloodPut(w.x + (Math.random() - .5) * .2, w.y + (Math.random() - .5) * .2, Math.random() < .5 ? 0 : 1, rr(BLOOD.pool) * (big ? 1.5 : 1));
  for (let i = 0; i < 2; i++) { const an = Math.random() * 6.3; bloodPut(w.x + Math.cos(an) * .45, w.y + Math.sin(an) * .45, 2 + (i % 2), rr(BLOOD.hit)); }
}
function bloodWatch(o, isZ) {   /* a fresh hit is health gone with the hit flash on; a fall is health reaching 0 */
  const h = o.hp, p = bloodHp.get(o); bloodHp.set(o, h); if (p == null || !o.w || h >= p) return;
  if (isZ && (o.escaped || o.burst || o.zoo || o.hid)) return; if (!isZ && (o.mode === 'away' || G.insideBuilding(o))) return;
  const big = isZ && (o.type === 'boss' || o.type === 'brute' || o.type === 'alpha' || o.big);
  if (p > 0 && h <= 0) { if (!o.bled) { o.bled = true; bloodFall(o.w, big); } } else if (o.hitT > 0 && h > 0) bloodHit(o.w, big);
}
function bloodGone(z) {   /* a zombie taken off the list the moment it fell: its pool, once */
  if (z.bled || !z.w || !bloodOn || !bloodHere() || z.escaped || z.burst || z.type === 'raider' && !(z.hp <= 0)) return; z.bled = true; bloodFall(z.w, z.type === 'boss' || z.type === 'brute' || z.type === 'alpha' || z.big);
}
function syncBlood(dt) {
  const on = !G.blood || G.blood(); SURF_U.uGore.value = on ? 1 : 0;
  if (on !== bloodOn) { bloodOn = on; for (const st of bloodSets) st.m.visible = on; }
  if (on && bloodHere()) { for (const z of G.S.z) bloodWatch(z, true); for (const q of G.S.sv) bloodWatch(q, false); }
  else { for (const z of G.S.z) bloodHp.delete(z); for (const q of G.S.sv) bloodHp.delete(q); }   /* nothing left over to bleed when it comes back */
  const now = G.S.day * 24 + G.S.hour; let anim = bloodDirty; bloodDirty = false;
  for (const st of bloodSets) for (let i = st.list.length - 1; i >= 0; i--) { const b = st.list[i];
    if (b.t < BLOOD.grow) { b.t += dt; anim = true; }
    if (b.dry === null && now >= b.end) { b.dry = -Math.random() * Math.min(BLOOD.spread, bloodN * .004); }   /* 06:00: it all dries away */
    if (b.dry !== null) { b.dry += dt; if (b.dry > 0) anim = true; if (b.dry > BLOOD.dry) { st.list.splice(i, 1); bloodN--; anim = true; } } }
  if (!anim) return;
  for (const st of bloodSets) { const m = st.m; let i = 0;
    for (const b of st.list) { const g = Math.min(1, b.t / BLOOD.grow), k = (1 - (1 - g) * (1 - g)) * (b.dry > 0 ? Math.max(0, 1 - b.dry / BLOOD.dry) : 1), sz = b.s * (.35 + .65 * k);
      _bq.setFromAxisAngle(_by, b.yaw); _bs.set(sz, 1, sz * b.sq); _bp.set(b.x, b.y + (b.n % 7) * .002, b.z); _bm.compose(_bp, _bq, _bs); m.setMatrixAt(i, _bm);
      const f = .82 + b.k * .5 - (b.dry > 0 ? b.dry / BLOOD.dry * .3 : 0); _bc.setRGB(f, f, f); m.setColorAt(i, _bc); i++; }
    m.count = i; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
}
// ---------------------------------------------------------------- order marks (owner, 22 Dec: "make it seems like it's on the ground"): the dots, the
// marks and the rings of Take command and the stronghold squads lie flat on the ground, one draw call, and everything standing on it covers them
const ORDM = { max: 420, cell: { dot: 0, ring: 1, aim: 2 }, half: { dot: 1.25, ring: 1.3, aim: 1.3 } };   /* half: half the quad in radii (the drawn shape reaches 1) */
const ordTex = (() => { const S2 = 128, c = document.createElement('canvas'); c.width = S2 * 4; c.height = S2; const g = c.getContext('2d'), R = (k) => S2 / 2 / k; g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
  /* a thin soft dark edge first (dark stays dark under any tint), so the marks also read on a pale floor */
  const INK = 'rgba(20,24,30,.42)', W = '#fff', arc = (x, r, w, c, gap) => { g.lineWidth = w; g.strokeStyle = c; if (!gap) { g.beginPath(); g.arc(x, 64, r, 0, 7); g.stroke(); return; } for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x, 64, r, i * Math.PI / 2 + gap, (i + 1) * Math.PI / 2 - gap); g.stroke(); } };
  g.fillStyle = INK; g.beginPath(); g.arc(64, 64, R(1.25) + 7, 0, 7); g.fill(); g.fillStyle = W; g.beginPath(); g.arc(64, 64, R(1.25), 0, 7); g.fill();
  for (const [x, a, w, gap] of [[192, .16, 8, 0], [320, .2, 10, .3]]) { g.globalAlpha = a; g.beginPath(); g.arc(x, 64, R(1.3), 0, 7); g.fill(); g.globalAlpha = 1; arc(x, R(1.3), w + 6, INK, gap); arc(x, R(1.3), w, W, gap); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
const ordMesh = (() => { const g = new THREE.BufferGeometry(), n = ORDM.max * 4, ix = []; for (let i = 0; i < ORDM.max; i++) ix.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 3);
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setIndex(ix); g.setDrawRange(0, 0);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: ordTex, vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.frustumCulled = false; m.renderOrder = 2; m.userData.noInk = m.userData.orders = true; scene.add(m); return m; })();
const _oc = new THREE.Color();
function syncOrders() {
  const L = G.ordMarks ? G.ordMarks() : [], g = ordMesh.geometry, P = g.attributes.position, U = g.attributes.uv, C = g.attributes.color, sh = !!(G.S.sh && G.S.sh.view), n = Math.min(L.length, ORDM.max);
  for (let i = 0; i < n; i++) { const o = L[i], h = o.r * ORDM.half[o.k] * T, u0 = ORDM.cell[o.k] / 4; _oc.set(o.col);
    for (let j = 0; j < 4; j++) { const sx = j === 0 || j === 3 ? -1 : 1, sz = j < 2 ? -1 : 1, x = o.x * T + sx * h, z = o.y * T + sz * h, v = i * 4 + j; P.setXYZ(v, x, sh ? .05 : groundH(x, z) + .05, z); U.setXY(v, u0 + (sx + 1) / 8, (sz + 1) / 2); C.setXYZW(v, _oc.r, _oc.g, _oc.b, o.a); } }
  g.setDrawRange(0, n * 6); if (n) P.needsUpdate = U.needsUpdate = C.needsUpdate = true;
}
// ---------------------------------------------------------------- loot bags (V3D.12): a tied cloth sack that drops in
// with a bounce, wobbles while it waits, and puffs up then shrinks away when opened (game.js draws the sparkles)
const bagMeshes = new Map();
const sackG = (() => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10, y = t * .42; pts.push(new THREE.Vector2(Math.max(.02, Math.sin(Math.min(1, t * 1.15) * Math.PI) * .2 * (1 - t * .25)), y)); } return new THREE.LatheGeometry(pts, 14); })();
const knotG = new THREE.ConeGeometry(.075, .14, 8).translate(0, .46, 0), tieG = new THREE.TorusGeometry(.06, .018, 6, 12).rotateX(Math.PI / 2).translate(0, .38, 0);
function makeBag() {
  const g = new THREE.Group(), cloth = toon('#a8743c'), m = new THREE.Mesh(sackG, cloth), k = new THREE.Mesh(knotG, cloth), t = new THREE.Mesh(tieG, toon('#e2c27a'));
  for (const o of [m, k, t]) { o.castShadow = true; g.add(o); } addHull(m, .02); addHull(k, .018);
  const pat = new THREE.Mesh(new THREE.CircleGeometry(.07, 10), toon('#d9a55a')); pat.position.set(.08, .2, .17); pat.lookAt(.3, .2, .8); g.add(pat);   // a patch
  scene.add(g); return g;
}
// V3D.17 supply crate: drifts down under a striped parachute, thumps down, the chute folds beside it; carried home overhead
const crateMeshes = new Map();
function makeCrate() {
  const g = new THREE.Group(), wood = toon('#c8924f'), dark = toon('#7a5230');
  const cr = new THREE.Mesh(box(.62, .5, .62), wood); cr.position.y = .25; cr.castShadow = true; addHull(cr, .014); g.add(cr);
  for (const [x, z, w, d] of [[0, .32, .66, .06], [0, -.32, .66, .06], [.32, 0, .06, .66], [-.32, 0, .06, .66]]) { const b = new THREE.Mesh(box(w, .1, d), dark); b.position.set(x, .25, z); g.add(b); }
  const ch = new THREE.Group(), red = toon('#e8584a'), wht = toon('#f2f0e6');
  for (let i = 0; i < 8; i++) { const seg = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6, i * Math.PI / 4, Math.PI / 4, 0, Math.PI / 2), i % 2 ? red : wht); seg.scale.y = .55; ch.add(seg); }
  const lm = new THREE.LineBasicMaterial({ color: 0x5a3f31 }); for (const [x, z] of [[.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) ch.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 0, z), new THREE.Vector3(x * .35, -1.6, z * .35)]), lm));
  ch.position.y = 2.2; g.add(ch); g.userData.chute = ch; scene.add(g); return g;
}
const RAR_COL = { uncommon: 0x7cc95a, rare: 0x5aa8f0, epic: 0xb072f0 };   // V3D.25: a coloured glow ring under rare crates and bags
function rarRing(g, rar) { const c = RAR_COL[rar]; if (!c || g.userData.ring) return; const m = new THREE.Mesh(new THREE.RingGeometry(.28, .5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.position.y = .04; g.add(m); const p = new THREE.Mesh(new THREE.CylinderGeometry(.18, .32, 1.6, 12, 1, true).translate(0, .8, 0), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); g.add(p); g.userData.ring = [m, p]; }
function pulseRing(g, t) { const r = g.userData.ring; if (!r) return; const k = .5 + .5 * Math.sin(t * 3); r[0].material.opacity = .45 + .35 * k; r[0].scale.setScalar(.9 + .2 * k); r[1].material.opacity = .14 + .12 * k; }
function syncCrates(dt) {
  const seen = new Set();
  for (const c of G.S.crates || []) {
    seen.add(c); let g = crateMeshes.get(c); if (!g) { g = makeCrate(); g.userData.t = 0; crateMeshes.set(c, g); rarRing(g, c.rar); } pulseRing(g, g.userData.t);
    g.userData.t += dt; const t = Math.max(g.userData.t, ((G.tick ? G.tick() : 0) - c.t0) / 60), ch = g.userData.chute; g.position.set(c.w.x * T, groundH(c.w.x * T, c.w.y * T), c.w.y * T);
    if (c.taken) { g.position.y = 1.2; g.scale.setScalar(.7); ch.visible = false; continue; }
    const fall = Math.max(0, 1 - t / 3.2); g.position.y = 9 * fall * fall; g.rotation.z = fall * Math.sin(t * 2.2) * .18;
    if (fall > 0) { ch.visible = true; ch.position.set(0, 2.2, 0); ch.rotation.set(0, 0, 0); ch.scale.set(1, 1, 1); }
    else { const k = Math.min(1, (t - 3.2) / .8); ch.position.set(1.1 * k, 2.2 * (1 - k) + .05, .3 * k); ch.rotation.z = -1.4 * k; ch.scale.set(1, 1 - .85 * k, 1); }
  }
  for (const [c, g] of crateMeshes) if (!seen.has(c)) { scene.remove(g); crateMeshes.delete(c); }
}
function syncBags(dt) {
  const seen = new Set();
  for (const b of G.S.bags || []) {
    seen.add(b); let e = bagMeshes.get(b);
    if (!e) { e = { g: makeBag(), t: 0, spin: Math.random() * 6 }; bagMeshes.set(b, e); if (b.rar && b.rar !== 'common') rarRing(e.g, b.rar); } pulseRing(e.g, e.t);
    e.t += dt; const g = e.g; g.position.set(b.w.x * T, groundH(b.w.x * T, b.w.y * T), b.w.y * T); g.rotation.y = e.spin;
    if (!b.opened) {   // fall in from above with two bounces, then a gentle wobble
      const t = e.t, fall = t < .35 ? 1.4 * (1 - (t / .35) ** 2) : t < .55 ? .22 * Math.sin((t - .35) / .2 * Math.PI) : t < .68 ? .06 * Math.sin((t - .55) / .13 * Math.PI) : 0;
      g.position.y = fall; const sq = t > .33 && t < .45 ? 1 - .25 * Math.sin((t - .33) / .12 * Math.PI) : 1; g.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); g.rotation.z = Math.sin(t * 3) * .05;
      e.ot = 0;
    } else { e.ot = (e.ot || 0) + dt; const k = e.ot; const s2 = k < .15 ? 1 + 1.6 * k : Math.max(0, 1.24 * (1 - (k - .15) / .35)); g.scale.setScalar(s2); g.position.y = k < .15 ? k * .8 : .12; }
  }
  for (const [b, e] of bagMeshes) if (!seen.has(b)) { scene.remove(e.g); bagMeshes.delete(b); }
}

/* LOOK STUDY (17 Dec): a live fire. Three flame cards drawn by a noise shader (they lick and break up, white-yellow at the heart,
   orange, then red at the tips), sparks that rise and wink out, a little smoke, and a real flickering warm light that lights
   the people, the drums and the ground round it. fire2(x, y, z, size) -> group; tickFire2(dt) moves every live fire. */
const F2_VS = `uniform float uTime, uSeed; varying vec2 vUv; void main() { vUv = uv; vec3 p = position; float t = uTime * 1.4 + uSeed * 5.;
  float k = uv.y * uv.y; p.x += (sin(t * 1.7 + uv.y * 3.) * .5 + sin(t * 2.9 + uSeed) * .3) * k * .22;   /* the whole flame leans and sways, most at the tip */
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
const F2_FS = `uniform float uTime, uSeed, uLvl; uniform vec3 cHot, cMid, cCool; varying vec2 vUv;
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vn(p); p *= 2.07; a *= .5; } return s; }
  void main() {
    float t = uTime * 1.25 + uSeed * 9.1; vec2 uv = vUv; float y = uv.y;
    /* curl: the flame snakes left and right as it rises, the waves travel up, plus turbulence that grows with height */
    float wave = sin(y * 7.5 - t * 4.2 + uSeed * 3.) * .11 * y + sin(y * 13. - t * 6.3 + uSeed) * .045 * y;
    float tb = fbm(vec2(uv.x * 2.4 + uSeed, y * 2.2 - t * 1.6)) - .5;
    float x = (uv.x - .5) * 2. + (wave + tb * .55 * y) * 2.;
    /* body: wide and round at the foot, narrowing to a curved point */
    float w = mix(.72, .04, pow(y, .7)) * (1. + .15 * sin(t * 3. + y * 9.));
    float body = 1. - smoothstep(w * .35, w, abs(x));
    /* tongues: the top edge is eaten by rising noise, so licks break off and float up */
    float lick = fbm(vec2(x * 1.6 + uSeed * 2., y * 3.4 - t * 2.4));
    float top = smoothstep(.0, .25, (1. - y) * 1.15 - (1. - lick) * .55 * y);
    float foot = smoothstep(0., .08, y);
    float f = clamp(body * top * foot * (.75 + lick * .7), 0., 1.);
    float a = smoothstep(.06, .45, f) * uLvl;
    vec3 col = mix(cCool, cMid, smoothstep(.12, .5, f)); col = mix(col, cHot, smoothstep(.55, .92, f) * (1. - y * .6));
    gl_FragColor = vec4(col, a);
  }`;
const fire2List = [];
const emberTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,240,200,1)'); r.addColorStop(.35, 'rgba(255,170,60,.9)'); r.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const smokeTex2 = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), R = rng(21); for (let i = 0; i < 9; i++) { const x = 18 + R() * 28, y = 18 + R() * 28, rr = 10 + R() * 12, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); } return new THREE.CanvasTexture(c); })();
function fire2(x, y, z, s = 1, o = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.userData.f2 = { s, lk: o.lightK || 1, lvl: 1, cards: [], emb: null, sm: [], light: null, t: Math.random() * 10 };
  const U = g.userData.f2;
  for (const [k, w, h, dx, seed, hot] of [[0, 1.0, 1.55, 0, .1, 0], [1, .7, 1.15, -.16, .7, 1], [2, .6, 1.0, .2, 1.9, 0], [3, .42, .75, .02, 3.3, 1]]) {
    const m = new THREE.ShaderMaterial({ vertexShader: F2_VS, fragmentShader: F2_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: SWAY.uTime, uSeed: { value: seed }, uLvl: { value: 1 }, cHot: { value: new THREE.Color(hot ? 0xfff6d0 : 0xffe9a0) }, cMid: { value: new THREE.Color(0xff9a24) }, cCool: { value: new THREE.Color(0xd8360c) } } });
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w * s, h * s, 1, 12).translate(0, h * s / 2 - .06 * s, 0), m); c.position.x = dx * s; c.renderOrder = 4 + k; c.userData.noInk = true; c.frustumCulled = false; g.add(c); U.cards.push(c); }
  const N = o.embers || 16, pos = new Float32Array(N * 3), E = []; for (let i = 0; i < N; i++) E.push({ t: Math.random(), life: .8 + Math.random() * 1.4, x: 0, z: 0, vx: 0, vz: 0 });
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const em = new THREE.Points(eg, new THREE.PointsMaterial({ map: emberTex, size: 3 * Math.min(2, devicePixelRatio || 1), sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffc070 }));
  em.frustumCulled = false; em.renderOrder = 8; g.add(em); U.emb = { pts: em, E };
  for (let i = 0; i < 5; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex2, color: 0x6a625a, transparent: true, depthWrite: false, opacity: 0 })); sp.userData.t = i / 5 * 3; sp.renderOrder = 3; g.add(sp); U.sm.push(sp); }
  if (o.light !== false) { const L = new THREE.PointLight(0xff7a2a, 0, 7 * s + 3, 1.8); L.position.set(0, .9 * s, 0); g.add(L); U.light = L; }
  fire2List.push(g); return g;
}
function tickFire2(dt) {
  for (let i = fire2List.length - 1; i >= 0; i--) { const g = fire2List[i], U = g.userData.f2; let r = g; while (r.parent) r = r.parent; if (r !== scene) { if (g.userData.f2.added) fire2List.splice(i, 1); continue; } g.userData.f2.added = 1;   /* gone with its building or scene: drop it */
    U.t += dt; const t = U.t, s = U.s, lvl = U.lvl, fk = .86 + .1 * Math.sin(t * 13.1) + .06 * Math.sin(t * 29.7 + 1.3) + .05 * Math.sin(t * 5.3);
    for (const c of U.cards) { c.quaternion.copy(cam.quaternion); c.material.uniforms.uLvl.value = lvl; c.visible = lvl > .02; }
    const pa = U.emb.pts.geometry.attributes.position;
    U.emb.E.forEach((e, k) => { e.t += dt / e.life; if (e.t >= 1) { e.t = 0; e.life = .8 + Math.random() * 1.4; e.x = (Math.random() - .5) * .35 * s; e.z = (Math.random() - .5) * .35 * s; e.vx = (Math.random() - .5) * .5; e.vz = (Math.random() - .5) * .5; }
      const up = e.t * (1.6 + e.life) * s, sw = Math.sin(t * 3 + k) * .12 * e.t; pa.setXYZ(k, e.x + e.vx * e.t * s + sw, .25 * s + up, e.z + e.vz * e.t * s); });
    pa.needsUpdate = true; U.emb.pts.material.opacity = lvl; U.emb.pts.visible = lvl > .05;
    for (const sp of U.sm) { sp.userData.t += dt * .55; if (sp.userData.t > 3) sp.userData.t -= 3; const k = sp.userData.t / 3; sp.position.set(Math.sin(t * .7 + k * 4) * .15 * s, (1.3 + k * 2.4) * s, 0); sp.scale.setScalar((.5 + k * 1.5) * s); sp.material.opacity = .32 * (1 - k) * Math.min(1, k * 4) * Math.max(U.smk || .3, lvl); }
    if (U.light) U.light.intensity = 13 * s * s * lvl * fk * U.lk;
  }
}

/* LOOK STUDY (17 Dec): a shaped car in place of the stacked boxes: a rounded body from a side profile (wheel arches cut in, a sloped
   bonnet and boot), a glass cabin that leans in, a roof, round tyres with hubs, bumpers and lamps. put(geo, colour, local matrix). */
const CAR2G = {};
function car2Geo() { if (CAR2G.body) return CAR2G;
  const sh = new THREE.Shape(); sh.moveTo(-1.72, .32); sh.lineTo(-1.76, .6); sh.quadraticCurveTo(-1.74, .84, -1.5, .88); sh.lineTo(.9, .9); sh.quadraticCurveTo(1.55, .86, 1.72, .76); sh.quadraticCurveTo(1.8, .6, 1.76, .32);
  sh.lineTo(1.52, .32); sh.absarc(1.1, .3, .42, 0, Math.PI, false); sh.lineTo(-.63, .3); sh.absarc(-1.05, .3, .42, 0, Math.PI, false); sh.lineTo(-1.72, .32);
  const ex = (shape, depth, bev) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 4, curveSegments: 14 }); g.translate(0, 0, -depth / 2); return g; };
  CAR2G.body = ex(sh, 1.42, .08);
  const cb = new THREE.Shape(); cb.moveTo(-1.28, .88); cb.lineTo(-.82, 1.36); cb.lineTo(.36, 1.38); cb.lineTo(.98, .88); cb.lineTo(-1.28, .88);
  CAR2G.cabin = ex(cb, 1.26, .05);
  const rf = new THREE.Shape(); rf.moveTo(-.86, 1.34); rf.lineTo(.4, 1.36); rf.lineTo(.36, 1.43); rf.lineTo(-.82, 1.42); rf.lineTo(-.86, 1.34);
  CAR2G.roof = ex(rf, 1.3, .05);
  CAR2G.tyre = new THREE.CylinderGeometry(.34, .34, .26, 28).rotateX(Math.PI / 2); CAR2G.hub = new THREE.CylinderGeometry(.17, .19, .28, 20).rotateX(Math.PI / 2);
  CAR2G.pillar = box(.09, .5, 1.3);
  return CAR2G; }
function car2(put, col, h, wreck) {
  const G2 = car2Geo(), I = new THREE.Matrix4(), GL = wreck ? '#2c3a42' : '#45687a';
  put(G2.body.clone(), col, I); put(G2.cabin.clone(), GL, I); put(G2.roof.clone(), col, I); put(G2.pillar.clone(), col, M4(-.25, 1.12, 0, 0, 0, -.06));
  for (const [x, z] of [[-1.05, -.7], [-1.05, .7], [1.1, -.7], [1.1, .7]]) { if (wreck && ((h > .5 && x < 0 && z < 0) || (h <= .5 && x > 0 && z > 0))) continue; put(G2.tyre.clone(), '#1f2023', M4(x, .34, z)); put(G2.hub.clone(), wreck ? '#6a5a4a' : '#a7adb2', M4(x, .34, z)); }
  put(box(.22, .2, 1.5), '#3a3d42', M4(-1.78, .42, 0)); put(box(.22, .2, 1.5), '#3a3d42', M4(1.8, .42, 0));
  for (const z of [-.5, .5]) { put(box(.06, .14, .3), wreck ? '#6a6658' : '#f4eed8', M4(1.79, .66, z)); put(box(.06, .12, .26), wreck ? '#5a2a24' : '#c8382c', M4(-1.79, .7, z)); }
  if (wreck) { const RU = ['#6a3f26', '#7a4a2a', '#5a3a28'];
    for (let i = 0; i < 3; i++) put(box(.5 + hash(i, h * 9) * .5, .03, .4 + hash(h * 7, i) * .4), RU[i % 3], M4(.9 + i * .25 - .3, .9 + i * .004, (hash(i, h) - .5) * .7, hash(i, 3) * 2));
    put(box(.6, .03, .5), RU[1], M4(-.25, 1.445, (h - .5) * .4, h * 2));
    put(box(.9, .46, .06), col, M4(-.35 + h * .3, .62, .92 + h * .22, h * 1.1 - .55));
    put(new THREE.CylinderGeometry(.34, .34, .26, 28), '#1f2023', M4(h > .5 ? -1.1 : 1.2, .13, h > .5 ? -1.15 : 1.15)); }
}
// ---------------------------------------------------------------- fire (V3D.13): 3D flames, embers and smoke on burning buildings
// and on bonfires at night, with a flickering orange pool of light; burnt shells keep smoking
const flameT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 92, 2, 32, 84, 44); r.addColorStop(0, 'rgba(255,255,230,1)'); r.addColorStop(.25, 'rgba(255,214,90,.95)'); r.addColorStop(.6, 'rgba(255,120,30,.75)'); r.addColorStop(1, 'rgba(255,60,10,0)');
  g.fillStyle = r; g.beginPath(); g.moveTo(32, 4); g.bezierCurveTo(52, 46, 62, 74, 54, 98); g.bezierCurveTo(46, 122, 18, 122, 10, 98); g.bezierCurveTo(2, 74, 12, 46, 32, 4); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const flameMat = new THREE.SpriteMaterial({ map: flameT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
const smokeMat = new THREE.SpriteMaterial({ map: glowT, color: 0x5a5048, transparent: true, depthWrite: false, opacity: .5 });
const firePoolMat = addM(glowT, 0xff8a3a), fires = new Map();
function makeFire(n) { nrmSkipT = 0;   /* its flames and smoke are flat pictures: left out of the ink pass at once (a new fire flashed black boxes for up to 20 frames) */
  const g = new THREE.Group(), fl = [], sm = [];
  for (let i = 0; i < n; i++) { const sp = new THREE.Sprite(flameMat.clone()); sp.userData = { ph: Math.random() * 6, x: (Math.random() - .5), z: (Math.random() - .5), s: .7 + Math.random() * .6 }; g.add(sp); fl.push(sp); }
  for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(smokeMat.clone()); sp.userData = { t: Math.random() * 3 }; g.add(sp); sm.push(sp); }
  const pool = new THREE.Mesh(poolG, firePoolMat.clone()); pool.position.y = .04; pool.renderOrder = 2; g.add(pool); scene.add(g); return { g, fl, sm, pool };
}
const beaconMat = new THREE.SpriteMaterial({ map: glowT, color: 0xff2a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), beacons = new Map();
function syncBeacons(t) {   /* owner 19 Dec: "add a blinking red light" on the Radio Tower */
  for (const [b, v] of bGroups) { const r = v.g.userData.rotor; if (r && !b.burnt) r.rotation.z = (r.userData.a0 ??= r.rotation.z) - t * 1.6; }   /* the Wind Turbine's blades turn */
  const on = (t % 1.4) < .55; for (const [b, sp] of beacons) if (!G.world.buildings.includes(b)) { scene.remove(sp); beacons.delete(b); }
  for (const b of G.world.buildings) { if (b.type !== 'radio' || !LOOK2) continue; let sp = beacons.get(b); if (!sp) { sp = new THREE.Sprite(beaconMat); sp.scale.set(.9, .9, 1); scene.add(sp); beacons.set(b, sp); } sp.position.set((b.x + b.w / 2) * T, 4.2 + 1.08, (b.y + b.h / 2) * T); sp.visible = on; }
}
function exhaustSmoke(b, f, dt, t) {   // small puffs from the top of the generator's exhaust pipe, whichever way it faces
  const m = bGroups.get(b), a = ((b.rot | 0) & 3) * Math.PI / 2, s = m ? m.g.scale.x : 1, x = (-.38 * Math.cos(a) - .1 * Math.sin(a)) * s, z = (.38 * Math.sin(a) - .1 * Math.cos(a)) * s;
  for (const sp of f.fl) sp.visible = false; f.pool.visible = false;
  f.sm.forEach((sp, i) => { const u = sp.userData; if (!u.ex) { u.ex = true; u.t = i / f.sm.length * 3; sp.material.map = smokeTex2; sp.material.color.set(0xa8a39b); sp.material.needsUpdate = true; }
    u.t = (u.t + dt) % 3; const k = u.t / 3; sp.position.set(x + k * .35 + Math.sin(t + u.t) * .04, (2.22 + k * 1.3) * s, z); sp.scale.setScalar(.45 + k * .9); sp.material.opacity = .85 * (1 - k) * Math.min(1, k * 6); });
}
function syncFires(dt, t) {
  const want = new Map();
  for (const b of G.world.buildings) {
    const bon = b.type === 'bonfire', run = b.type === 'generator' && G.genOn(b) && !b.fire && !b.burnt, lvl = run ? 0 : bon ? (glowNow > .15 ? 1 : .25) : b.fire ? Math.min(1, .45 + .15 * b.fire) : b.burnt ? 0 : -1;
    if (lvl < 0) continue; want.set(b, lvl);
  }
  for (const [b, lvl] of want) {
    let f = fires.get(b); const bon = b.type === 'bonfire', run = b.type === 'generator' && !b.fire && !b.burnt;   // a running generator only smokes from its exhaust (it used to look on fire)
    if (f && f.run !== run) { scene.remove(f.g); fires.delete(b); f = null; }
    if (!f) { f = makeFire(bon ? 5 : 9); f.bon = bon; f.run = run; fires.set(b, f); if (NEWFIRE && !run) { const sp2 = Math.min(b.w, b.h) * T * .3; f.f2 = bon ? [fire2(0, .05, 0, 1.0)] : [fire2(-sp2, 1.3, -sp2 * .5, 1.4, { lightK: .45 }), fire2(sp2, 1.45, sp2 * .6, 1.15, { light: false }), fire2(sp2 * .1, 1.8, -sp2 * .1, 1.0, { light: false })]; f.f2.forEach((q) => f.g.add(q)); } }
    const W = b.w * T, D = b.h * T, cx = (b.x + b.w / 2) * T, cz = (b.y + b.h / 2) * T; f.g.position.set(cx, 0, cz);
    if (run) { exhaustSmoke(b, f, dt, t); continue; }
    const spread = bon ? .2 : Math.min(W, D) * .32, hgt = bon ? .18 : 1.5;
    f.fl.forEach((sp, i) => { const u = sp.userData, fk = .8 + .25 * Math.sin(t * 9 + u.ph) + .12 * Math.sin(t * 23 + u.ph * 2);
      sp.visible = lvl > 0 && !f.f2; const sz = (bon ? .85 : 1.35) * u.s * fk * (.5 + .5 * lvl); sp.scale.set(sz * .6, sz, 1); sp.position.set(u.x * spread * 2, hgt + sz * .45 + Math.sin(t * 5 + u.ph) * .04, u.z * spread * 2); sp.material.opacity = .9 * Math.min(1, lvl * 1.2); });
    f.sm.forEach((sp) => { const u = sp.userData; u.t += dt * (bon ? .5 : .8); if (u.t > 3) { u.t = 0; u.x = (Math.random() - .5) * spread; u.z = (Math.random() - .5) * spread; }
      const k = u.t / 3; sp.position.set((u.x || 0) + Math.sin(t + u.t) * .1, hgt + .4 + k * (bon ? 1.6 : 2.6), u.z || 0); sp.scale.setScalar(.4 + k * (bon ? .9 : 1.6)); sp.material.opacity = (bon ? .18 : lvl > 0 ? .45 : .3) * (1 - k) * Math.min(1, k * 5); });
    const fk = .85 + .15 * Math.sin(t * 11) * Math.sin(t * 7.3);
    if (f.f2) for (const q of f.f2) q.userData.f2.lvl = bon ? (glowNow > .15 ? 1 : .35) : lvl;
    const R = bon ? 10 : 5.5 * lvl; f.pool.scale.set(R * fk, 1, R * fk); f.pool.material.opacity = lvl > 0 ? (bon ? (.25 + .55 * glowNow) * Math.min(1, lvl * 1.4) : .55 * lvl) * fk : 0;
  }
  for (const [b, f] of fires) if (!want.has(b)) { scene.remove(f.g); fires.delete(b); }
}
let fireT = 0;
// rain (V3D.13): streaks falling in a box around the view, denser in heavy rain; the light greys a little
const RAIN_N = 900, RAIN_MAX = 1800, rainPos = new Float32Array(RAIN_MAX * 6), rainG = new THREE.BufferGeometry();
rainG.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: 0xdce8f4, transparent: true, opacity: .45, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
const rainSeed = Array.from({ length: RAIN_MAX }, () => [Math.random(), Math.random(), Math.random()]); let rainK = 0, rainIn = false;
const indoors = () => !!(G.S.sh && G.S.sh.view && !G.S.sh.camp);   // inside a stronghold: no rain or snow falls on its floors (raid camps are outdoors)
function syncRain(dt) {
  if (indoors()) { rain.visible = false; rainIn = true; return; }
  const w = G.S.weather, target = w && w.kind && w.kind.startsWith('rain') ? (w.kind === 'rain-heavy' ? .5 : .26) : 0;   // V3D.17: lighter, so the town stays readable
  if (rainIn) { rainIn = false; rainK = target; }   // back in town: the rain as it is now
  rainK += (target - rainK) * Math.min(1, dt * .8); const was = rain.visible; rain.visible = rainK > .02; if (!rain.visible) return; if (!was) nrmSkipT = 0;   /* left out of the ink pass at once, or every drop gets a black line for a moment */
  const far = Math.max(1, (cam.right - cam.left) / 14), n = Math.min(RAIN_MAX, Math.round(RAIN_N * rainK * far)), at = fallAt(), L = .55 * Math.min(2, far);   // zoomed out: more and longer drops, or the rain can't be seen
  for (let i = 0; i < n; i++) { const sd = rainSeed[i]; sd[1] = (sd[1] - dt * (1.6 + sd[2] * .6)) % 1; if (sd[1] < 0) { sd[1] += 1; sd[0] = Math.random(); sd[2] = Math.random(); }
    const [x, z] = at(sd[0], sd[2]), y = sd[1] * 9; rainPos.set([x, y, z, x - .06, y - L, z - .03], i * 6); }
  rainG.setDrawRange(0, n * 2); rainG.attributes.position.needsUpdate = true;
  hemi.intensity *= 1 - .18 * rainK; sun.intensity *= 1 - .45 * rainK; hemi.color.lerp(new THREE.Color(0xb8c4d0), .5 * rainK);   // overcast: flatter, cooler light, soft shadows
}
// placement ghost (V3D.12): a see-through copy of the building being placed, tinted red where it can't go
let ghost = null;
function syncGhost() {
  const pv = G.preview && G.preview(), key = pv && [pv.type, pv.rot, pv.ok].join(',');
  if (ghost && (!pv || ghost.key !== key)) { scene.remove(ghost.g); ghost = null; }
  if (!pv) return;
  if (!ghost) { const g = makeBuilding(pv); g.traverse((o) => { if (!o.isMesh) return; if (o.userData.hull) { o.visible = false; return; } o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = .55; o.material.depthWrite = false; if (!pv.ok) o.material.color.lerp(new THREE.Color('#ff6a5a'), .55); o.castShadow = false; });
    scene.add(g); ghost = { g, key }; }
  ghost.g.position.set((pv.x + pv.w / 2) * T, 0, (pv.y + pv.h / 2) * T);
}
// 3D.359 W269: the run being dragged with the wall tool, as see-through slabs on the lines: green to build, blue already there, red can't
let edgeGhost = null, edgeGhostKey = '';
function syncEdgeGhost() {
  const d = G.edgeDraft && G.edgeDraft(), key = d ? d.list.map((p) => p.s + p.x + ',' + p.y + p.st + (p.type === 'spk' ? '+' : '')).join(';') : '';
  if (key === edgeGhostKey) return; edgeGhostKey = key;
  if (edgeGhost) { scene.remove(edgeGhost); freeTree(edgeGhost); edgeGhost = null; } if (!d) return;
  edgeGhost = new THREE.Group(); const col = { new: 0x7fd36a, up: 0x7fd36a, have: 0x6aa8d8, bad: 0xe25b55, short: 0xe2a455, del: 0xe25b55 };   /* 3D.361 the plan too: del = marked to come down */
  for (const p of d.list) { const v = p.s === 'v', k = p.type === 'spk', w = k ? .6 : .16, m = new THREE.Mesh(box(v ? w : T * .96, k ? .3 : 1.1, v ? T * .96 : w), new THREE.MeshBasicMaterial({ color: col[p.st] || 0xffffff, transparent: true, opacity: .55, depthWrite: false }));
    m.position.set((v ? p.x : p.x + .5) * T, k ? .7 : .55, (v ? p.y + .5 : p.y) * T);   /* Wall Spikes: a band along the wall that stands, not a whole new piece */ edgeGhost.add(m); }
  scene.add(edgeGhost);
}
// 3D.366 planned traps and guard posts (planned, then built on Confirm): the real model, see-through, tinted green to build, orange short of stock, red to take away
let defGhostG = null, defGhostKey = '';
function syncDefGhost() {
  const d = G.defGhost && G.defGhost(), key = d ? d.map((p) => p.kind + p.type + p.x + ',' + p.y + p.st).join(';') : '';
  if (key === defGhostKey) return; defGhostKey = key;
  if (defGhostG) { scene.remove(defGhostG); freeTree(defGhostG); defGhostG = null; } if (!d) return;
  defGhostG = new THREE.Group(); const col = { new: '#7fd36a', short: '#ffa23a', del: '#ff4f45' }, bagG = new THREE.SphereGeometry(.5, 8, 5);
  for (const p of d) { const cx = (p.x + .5) * T, cz = (p.y + .5) * T, y0 = groundH(cx, cz), c = col[p.st] || '#ffffff', tint = new THREE.Color(c), g = new THREE.Group(), P = new Parts();
    if (p.kind === 'outpost') outpostPiece(P, p.wall, .02, POST_COL.night, opKind(p.wall)); else if (p.kind === 'post') postPiece(P, { x: p.x, y: p.y, sched: 'night' }, cx, cz, y0 + .03, bagG); else trapPiece(P, { type: p.type, x: p.x, y: p.y, ch: 1 }, cx, cz, y0 + .03);
    P.build(g, .02);
    g.traverse((o) => { if (!o.isMesh) return; o.castShadow = false; o.receiveShadow = false; const ms = Array.isArray(o.material) ? o.material : [o.material];
      o.material = ms.map((m) => { const k = m.clone(); k.transparent = true; k.opacity = .6; k.depthWrite = false; if (k.color) k.color.lerp(tint, .45); return k; }); if (o.material.length === 1) o.material = o.material[0]; });
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(T * .9, T * .9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .45, depthWrite: false }));
    pad.position.set(cx, y0 + .05, cz); g.add(pad);
    const rim = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .95, depthWrite: false }), L = T * .9, th = .07;   /* a bright border round the tile, so a flat trap reads at any zoom */
    for (const [dx, dz, w, dd] of [[0, -L / 2, L, th], [0, L / 2, L, th], [-L / 2, 0, th, L], [L / 2, 0, th, L]]) { const m = new THREE.Mesh(box(w, .05, dd), rim); m.position.set(cx + dx, y0 + .07, cz + dz); g.add(m); }
    defGhostG.add(g); }
  scene.add(defGhostG);
}
const insideBuilding3 = (s) => false;   // hidden survivors are already not shown
const _rq = new THREE.Quaternion(), _re = new THREE.Euler();
let zCount = 0;
const _fr = new THREE.Frustum(), _sph = new THREE.Sphere(new THREE.Vector3(), 1.4), _pm = new THREE.Matrix4();
// V3D.20 stride matching: how fast the planted foot slides back in each walking clip (model units / s at 1x),
// measured from the exported models (tools: scratchpad stride/meas.py). Playback speed = ground speed / this,
// so the feet stay planted instead of skating or running in place.
const JOG_ON = 1.22, JOG_OFF = 1.1;   /* 3D.189 ground speed (model units a second) where the walk becomes the jog, and back */
/* 3D.192 with a weapon in the hand: the same recorded walk and jog, the weapon arm as before. h = 'melee' or 'gun' */
const holdLoco = (a, h) => { const jg = h + '_hold_jog'; return a.acts[jg] && a.spd > (a.name === jg ? JOG_OFF : JOG_ON) * (G.simSpeed ? G.simSpeed() : 1) ? jg : h + '_hold_walk'; };
const STRIDE = {
  v2m: { walk: 1.019, walk_f: .918, run: 1.614, hold_walk: 1.019, gun_hold_walk: .930, carry_walk: .838, zombie_walk: .550, zombie_run: 1.301 },
  m3: { walk: .912, walk_f: .912, jog: 1.560, run: 2.221, hold_walk: .912, gun_hold_walk: .912, melee_hold_jog: 1.560, gun_hold_jog: 1.560, carry_walk: 1.387, limp_walk: .352, zombie_walk: .550, zombie_run: 1.301 },   /* 3D.107 the original male (measured against v2m) */
  f3: { walk: .876, walk_f: .876, jog: 1.500, run: 2.134, hold_walk: .876, gun_hold_walk: .876, melee_hold_jog: 1.500, gun_hold_jog: 1.500, carry_walk: 1.333, limp_walk: .352, zombie_walk: .550, zombie_run: 1.301 },   /* 3D.189 the walk and the jog are recordings of real people (CMU motion capture 07_12 and 09_11), fitted by tools/art/mocap/retarget.py, which prints these numbers; the woman's legs are a little shorter. 3D.191: every number in this table is GROUND SPEED at the clip's natural pace (units a second = ground per cycle / the clip's length), as tools/art/stride/measure.html measures it; 3D.189 had put in ground per cycle, which played the walk 14% and the jog 29% too fast */
  v2f: { walk: 1.036, walk_f: .948, run: 1.648, hold_walk: 1.036, gun_hold_walk: .940, carry_walk: .864, zombie_walk: .561, zombie_run: 1.291 },
  v1: { walk: .443, run: .800, hold_walk: .443, gun_hold_walk: .405, zombie_walk: .159, zombie_run: .636 },
};
function strideOf(a) {
  const t = a.src.stride || STRIDE[a.src === FEMALE3D && FEMALE3D ? 'v2f' : a.src.v2 ? 'v2m' : 'v1'], n = a.name;
  const v = t[n] || (n.endsWith('gun_hold_walk') ? t.gun_hold_walk : n.endsWith('hold_walk') ? t.hold_walk : 0);
  return a.src.zkey && !a.src.crawl && !a.dogM ? v * (a.o.scale.x || 1) : v;   /* 3D.147 zombie strides are measured at model size (tools/art/stride/measure.html); a Brute drawn 1.32x big steps 1.32x as far */
}
const recRun = (a) => a.name === 'run' && !!(a.src && a.src.m3);   /* 3D.197 the recorded run of the two survivor models */
/* 25 Dec (owner: "When the character is talking between themselves, maybe add some movement to them? Add some additional small movement to show emotion"): acting on top of a clip.
   A scene says what someone does (s.act = one of ACTS; s.actAt = where they look); their head, chest and arms ease into it over a fifth of a second and back out. It works
   sitting, standing and running, since only the turn of eight bones is added after the clip. Used by the scenes only (25b-scenes.js scAct); in the town s.act is never set.
   Numbers: chest [forward, turn, side], head the same, then each arm [weight, upper arm x y z, forearm x y z] as directions in the figure's own space (x: its left, y up, z ahead). */
const AW = (t, hz, a) => Math.sin(t * hz * 6.283) * a, NOARM = [0, 0, -1, .1, 0, -1, .1];
const ACTS = {
  listen: (t) => [[.04, 0, 0], [.03 + .16 * Math.max(0, AW(t, .55, 1)) ** 6, 0, AW(t, .13, .06)], NOARM, NOARM],
  look: (t) => [[0, 0, 0], [0, 0, 0], NOARM, NOARM],
  talk: (t) => { const k = Math.sin(t * 1.1) > -.2 ? 1 : .25; return [[.09 + AW(t, .8, .04), AW(t, .35, .1), 0], [AW(t, 1.35, .11), AW(t, .4, .12), AW(t, .5, .05)], [.85 * (1.1 - k), .3, -.8, .5, .1, .1 + AW(t, 1.2, .3), 1], [.95 * k, -.35, -.65, .65, -.2 + AW(t, .6, .3), .45 + AW(t, 1.35, .45), .9]]; },
  count: (t) => [[.14, 0, 0], [.36 + AW(t, 1.6, .07), AW(t, .4, .08), 0], [.95, .25, -.75, .6, -.35, .05, 1], [.95, -.25, -.7, .65, .45, .25 + AW(t, 1.6, .4), .95]],
  dream: (t) => { const o = .5 + .5 * Math.sin(Math.min(1, t / 1.4) * 3.14 - 1.57) + AW(t, .45, .16); return [[-.08, AW(t, .3, .1), 0], [-.12, AW(t, .3, .18), 0], [.95, .25 + .6 * o, -.45, .7, .2 + .8 * o, .5, .7], [.95, -.25 - .6 * o, -.45, .7, -.2 - .8 * o, .5, .7]]; },
  no: (t) => [[.05, 0, 0], [.1, AW(t, 1.15, .42), 0], NOARM, [.9, -.35, -.75, .55, -.15 + AW(t, 1.15, .45), .35, 1]],
  sad: (t) => [[.22, 0, 0], [.42 + AW(t, .3, .05), AW(t, .22, .14), .08], NOARM, NOARM],
  worry: (t) => [[.12, 0, 0], [.26, AW(t, .3, .1), .06], NOARM, [.95, -.2, -.45, .8, .35, 1, .25]],
  scared: (t) => [[.2, AW(t, .42, .28), 0], [-.02, AW(t, .42, .5), 0], [.9, .3, -.75, .6, -.2, .55, .8], [.9, -.3, -.75, .6, .2, .55 + AW(t, 3, .05), .8]],
  shout: (t) => [[.16 + AW(t, 1.8, .06), 0, 0], [-.16, AW(t, .9, .12), 0], [.9, .55, -.35, .6, .35, .5 + AW(t, 1.8, .35), .8], [.97, -.55, .45, .4, -.15 + AW(t, 1.8, .55), 1, .15]],
  point: (t) => [[.1, .1, 0], [-.02, AW(t, .5, .05), 0], NOARM, [.98, -.12, .02 + AW(t, 1.1, .06), 1, .02, .06 + AW(t, 1.1, .06), 1]],
  plead: (t) => [[.24, AW(t, .5, .05), 0], [-.1 + AW(t, 1.2, .08), 0, .08], [.95, .3, -.3, .95, -.05, .3 + AW(t, 1.2, .2), 1], [.95, -.3, -.3, .95, .05, .3 + AW(t, 1.2, .2), 1]],
  warm: (t) => [[.16, 0, 0], [.1 + AW(t, .2, .06), AW(t, .17, .12), 0], [.92, .22, -.6, .8, -.22, .06 + AW(t, 2.1, .05), 1 + AW(t, 2.1, .14)], [.92, -.22, -.6, .8, .22, .06 - AW(t, 2.1, .05), 1 - AW(t, 2.1, .14)]],
  jolt: (t) => { const k = Math.exp(-t * 5.5) * Math.cos(t * 9); return [[-.75 * k, .35 * k, 0], [-.6 * k, 0, .3 * k], [.8 * Math.max(0, k), .8, .2, .5, .7, .6, .5], [.8 * Math.max(0, k), -.8, .2, .5, -.7, .6, .5]]; } };
const ACT_B = ['pelvis', 'chest', 'neck', 'head', 'upperarmL', 'upperarmR', 'forearmL', 'forearmR', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR'], _aq = Array.from({ length: 12 }, () => new THREE.Quaternion()), _ae = new THREE.Euler(), _av = new THREE.Vector3(), _aw = new THREE.Vector3(), AID = new THREE.Quaternion(), _ap = Array.from({ length: 12 }, () => new THREE.Vector3()), _knee = [new THREE.Vector3(), new THREE.Vector3()];
const LEGS = ['L', 'R'].map((n, i) => ({ n, x: i ? -1 : 1, q: new THREE.Quaternion(), at: new THREE.Vector3() }));   /* kept between pictures, so that nothing is thrown away */
const actTurn = (n, up, d) => { n.quaternion.premultiply(_aq[7].copy(up).conjugate().multiply(d).multiply(up)); };   /* turn a bone by d, given in the figure's own space; up = how its parent stands there */
function actAim(n, up, x, y, z, w) { const c = n.children.find((k) => k.isBone); if (!c || w < .01) return; _av.copy(c.position).applyQuaternion(n.quaternion).applyQuaternion(up).normalize(); _aq[5].setFromUnitVectors(_av, _aw.set(x, y, z).normalize()); actTurn(n, up, _aq[6].copy(AID).slerp(_aq[5], Math.min(1, w))); }
function bend2(S, P, l1, l2, pole, E) {   /* a limb of two bones from S towards P: where the elbow or the knee goes (E); P is pulled in to what it can reach */
  const v = _ap[8].copy(P).sub(S), d = Math.max(Math.abs(l1 - l2) + .01, Math.min(l1 + l2 - .004, v.length())); v.normalize(); P.copy(S).addScaledVector(v, d);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), p = _ap[9].copy(pole); p.addScaledVector(v, -p.dot(v)).normalize(); return E.copy(S).addScaledVector(v, a).addScaledVector(p, h);
}
function actOff(a) { if (!a.actOn) return; a.actOn = false; for (const b of a.actL) b.n.quaternion.copy(b.q); a.actM.pelvis.position.copy(a.actP); }   /* the clip's own pose back before the mixer steps (it only writes what changed) */
const otherArm = (r) => (r.length === 7 ? [r[0], -r[1], r[2], r[3], -r[4], r[5], r[6]] : [r[0], r[1], -r[2], r[3], r[4], r[5]]);
const ZERO3 = [0, 0, 0], FACT = { c: ZERO3, h: ZERO3 };
function townAct(a, s, T) {   /* the town's own acting (feel() chose it), cut to what the clip underneath leaves free; returns [left arm, right arm, how quickly] */
  const g = a.fe && a.fe.t >= 0 ? a.fe : null, F = g ? FEELS[g.k] : a.md ? FEELS[a.md] : null, nm = a.name, free = FREE_ARMS.test(nm), one = ONE_ARM.test(nm), job = JOBS.test(nm); if (!free && !one && !job && !NO_ARMS.test(nm)) return [null, null, 12];
  const mk = g ? 'g' + g.k : a.md; if (a.mdK !== mk) { a.mdK = mk; a.mdT = 0; } const t = g && g.d ? g.t : a.mdT * (.9 + ((s.id | 0) * 3 % 5) * .05) + ((s.id | 0) % 7) * .37, r = F ? F.f(t) : FACT, both = !free && !one && !job, lefty = (s.id | 0) % 4 === 1 && !one, own = .88 + ((s.id | 0) * 7 % 11) * .026, body = (job ? .5 : nm === 'jog' || /^carry/.test(nm) ? .5 : both && F && !a.isMov() ? 1.45 : 1) * (F ? own : 1) * (g ? 1 : a.mdA ?? 1), side = lefty ? -1 : 1;   /* everybody their own size of movement, one in four left-handed; with both hands full the head and shoulders say more */
  for (let i = 0; i < 3; i++) { const m = i ? side * body : body; T[i] = r.c[i] * m; T[3 + i] = r.h[i] * m; }
  if (r.p && STANDS.test(nm) && !a.isMov()) for (let i = 0; i < 4; i++) T[20 + i] = r.p[i] * (i === 2 ? side : 1) * (g ? 1 : a.mdA ?? 1);
  let L = r.l, R = r.r; if (lefty) { L = r.r && otherArm(r.r); R = r.l && otherArm(r.l); } if (!g && (L || R)) { const k = Math.min(1, Math.max(0, (AW(a.mdT + (s.id | 0) * 1.7, .075, 1) + .35) * 4)); if (L) L = [L[0] * k, ...L.slice(1)]; if (R) R = [R[0] * k, ...R.slice(1)]; }   /* a mood: the hands come and go */
  if (one && F) { if (R && (!L || F.arms)) L = otherArm(R); R = null; }   /* a weapon in the right hand stays where it is */ else if (!free && !one) L = R = null; if (a.isMov()) { if (nm === 'jog' && !JOG_ARMS.has(g ? g.k : a.md)) L = R = null; if (L && L[1] === 'k') L = R = null; }
  if (a.look && !(F && F.d && F.d < 1.5)) { let d = Math.atan2(a.look.x - s.w.x, a.look.y - s.w.y) - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); d = Math.abs(d) > 2.6 ? 0 : Math.max(-1.1, Math.min(1.1, d)); T[4] += d * .68; T[1] += d * .3 * body; }
  return [L, R, F && F.fast ? 18 : g ? 5 + 13 * Math.min(1, a.mdT / .45) : 5];
}
function actPut(a, dt) {
  if (!(dt > 0)) dt = .001; const s = a.actS, k = s && s.act && ACTS[s.act] ? s.act : ''; if (!a.actL) { const B = {}; a.o.traverse((n) => { if (n.isBone && ACT_B.includes(n.name)) B[n.name] = n; }); a.actM = B; a.actP = new THREE.Vector3(); a.actL = Object.values(B).map((n) => ({ n, q: new THREE.Quaternion() })); a.actOk = ACT_B.every((n) => B[n]) && B.chest.parent === B.pelvis && B.upperarmL.parent === B.chest && B.thighL.parent === B.pelvis; a.actV = new Float32Array(24); a.actW = new Float32Array(24); }
  if (!a.actOk) return; const n = k + '|' + (s.actN || 0); if (a.actK !== n) { a.actK = n; a.actT = 0; } a.actT += dt; a.mdT = (a.mdT || 0) + dt; const V = a.actV, T = [0, 0, 0, 0, 0, 0, ...NOARM, ...NOARM, 0, 0, 0, 0]; let aL = null, aR = null, rate = 7;
  if (k) { const [c, h, L, R] = ACTS[k](a.actT + (k === 'jolt' ? 0 : ((s.id | 0) % 7) * .37)); for (let i = 0; i < 3; i++) { T[i] = c[i]; T[3 + i] = h[i]; } for (let i = 0; i < 7; i++) { T[6 + i] = L[i]; T[13 + i] = R[i]; }
    if (s.actAt && k !== 'jolt') { let d = Math.atan2(s.actAt.x - s.w.x, s.actAt.y - s.w.y) - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); d = Math.abs(d) > 2.5 ? 0 : Math.max(-1.15, Math.min(1.15, d)); T[4] += d * .68; T[1] += d * .32; } }   /* the eyes go to whoever is talking: most of it the head, the rest the chest */
  else [aL, aR, rate] = townAct(a, s, T);
  const e = k === 'jolt' ? 1 : Math.min(1, dt * rate); let sum = 0; const W = a.actW;
  if (k) for (let i = 0; i < 24; i = i === 5 ? 20 : i + 1) { V[i] += (T[i] - V[i]) * e; W[i] = 0; }
  else for (let i = 0; i < 24; i = i === 5 ? 20 : i + 1) { const u = rate * (i > 5 ? 1.15 : i > 2 ? 1.35 : 1) * dt; W[i] = (W[i] + (T[i] - V[i]) * u * u / dt) / (1 + 1.5 * u + u * u); V[i] += W[i] * dt; }   /* the body is a soft spring: the hips and head go first, the chest follows, and it settles instead of stopping dead. Worked out so that a long frame can't make it swing up (feel_check) */
  for (let i = 0; i < 6; i++) sum += Math.abs(V[i]) + Math.abs(W[i]) * .1; for (let i = 20; i < 24; i++) sum += Math.abs(V[i]) * 3; sum += V[6] + V[13];
  if (!k && !aL && !aR && sum < .012) { V.fill(0); W.fill(0); a.actK = ''; if (!a.fe && !a.md && !a.look) a.actS = null; return; }
  const B = a.actM; for (const b of a.actL) b.q.copy(b.n.quaternion); a.actP.copy(B.pelvis.position); a.actOn = true;
  const root = _aq[0].identity(); for (let p = B.pelvis.parent; p && p !== a.o; p = p.parent) root.premultiply(p.quaternion); const hip = _aq[1].copy(root).multiply(B.pelvis.quaternion), hp = _ap[0].copy(B.pelvis.position);   /* the bones above the pelvis have no offset of their own */
  if (Math.abs(V[20]) + Math.abs(V[21]) + Math.abs(V[22]) + Math.abs(V[23]) > .002) {   /* hips bent, dropped or swayed: the knees give and the feet stay where the clip has them */
    for (const g of LEGS) { g.th = B['thigh' + g.n]; g.sh = B['shin' + g.n]; g.ft = B['foot' + g.n]; const q = g.q.copy(hip).multiply(g.th.quaternion); g.at.copy(g.th.position).applyQuaternion(hip).add(hp).add(_av.copy(g.sh.position).applyQuaternion(q)); q.multiply(g.sh.quaternion); g.at.add(_av.copy(g.ft.position).applyQuaternion(q)); q.multiply(g.ft.quaternion); }
    hp.x += V[22]; hp.y -= V[21]; hp.z -= V[23]; B.pelvis.position.copy(_av.copy(hp).applyQuaternion(_aq[2].copy(root).invert())); actTurn(B.pelvis, root, _aq[4].setFromAxisAngle(AXX, V[20])); hip.copy(root).multiply(B.pelvis.quaternion);
    for (const g of LEGS) { const S = _ap[1].copy(g.th.position).applyQuaternion(hip).add(hp), l1 = g.sh.position.length(), l2 = g.ft.position.length(), E = bend2(S, g.at, l1, l2, _ap[2].set(g.x * .28, 0, 1), _ap[3]);
      actAim(g.th, hip, E.x - S.x, E.y - S.y, E.z - S.z, 1); const tq = _aq[8].copy(hip).multiply(g.th.quaternion); actAim(g.sh, tq, g.at.x - E.x, g.at.y - E.y, g.at.z - E.z, 1); tq.multiply(g.sh.quaternion); g.ft.quaternion.copy(tq.invert()).multiply(g.q); _knee[g.x > 0 ? 0 : 1].copy(E); } }
  else for (const [i, th, sh] of [[0, B.thighL, B.shinL], [1, B.thighR, B.shinR]]) if ((i ? aR : aL) && (i ? aR : aL)[1] === 'k') _knee[i].copy(sh.position).applyQuaternion(_aq[8].copy(hip).multiply(th.quaternion)).add(_av.copy(th.position).applyQuaternion(hip)).add(hp);
  actTurn(B.chest, hip, _aq[4].setFromEuler(_ae.set(V[0], V[1], V[2], 'YXZ'))); const chest = _aq[2].copy(hip).multiply(B.chest.quaternion), cp = _ap[4].copy(B.chest.position).applyQuaternion(hip).add(hp), neck = _aq[3].copy(chest).multiply(B.neck.quaternion);
  actTurn(B.head, neck, _aq[4].setFromEuler(_ae.set(V[3] - (V[0] + V[20]) * .6, V[4], V[5], 'YXZ')));   /* leaning does not push the face into the ground */
  if (aL || aR) { const head = _aq[9].copy(neck).multiply(B.head.quaternion), hdp = _ap[5].copy(B.neck.position).applyQuaternion(chest).add(cp).add(_av.copy(B.head.position).applyQuaternion(neck));
    for (const [r, o, x, u, f, kn] of [[aL, 6, 1, B.upperarmL, B.forearmL, 0], [aR, 13, -1, B.upperarmR, B.forearmR, 1]]) { if (!r) continue; T[o] = r[0]; if (r.length === 7) { for (let i = 1; i < 7; i++) T[o + i] = r[i]; continue; }
      const S = _ap[1].copy(u.position).applyQuaternion(chest).add(cp), P = _ap[6].set(r[2], r[3], r[4]); if (r[1] === 'h') P.applyQuaternion(head).add(hdp); else if (r[1] === 'c') P.applyQuaternion(chest).add(cp); else if (r[1] === 'k') P.add(_knee[kn]);
      const hand = f.children.find((c) => c.isBone), E = bend2(S, P, f.position.length(), hand.position.length() + .03, _ap[2].set(x * r[5], -1, -.35).applyQuaternion(chest), _ap[3]), ul = _av.copy(E).sub(S).normalize(); T[o + 1] = ul.x; T[o + 2] = ul.y; T[o + 3] = ul.z; const fl = _av.copy(P).sub(E).normalize(); T[o + 4] = fl.x; T[o + 5] = fl.y; T[o + 6] = fl.z; } }
  for (const o of [6, 13]) { const fresh = V[o] < .02; V[o] += (T[o] - V[o]) * e; for (let i = 1; i < 7; i++) V[o + i] += (T[o + i] - V[o + i]) * (fresh ? 1 : e); }
  for (const [o, u, f] of [[6, B.upperarmL, B.forearmL], [13, B.upperarmR, B.forearmR]]) if (V[o] > .01) { actAim(u, chest, V[o + 1], V[o + 2], V[o + 3], V[o]); actAim(f, _aq[10].copy(chest).multiply(u.quaternion), V[o + 4], V[o + 5], V[o + 6], V[o]); }
}
/* ---------------------------------------------------------------- what survivors do and feel (25 Dec, owner: "add more animation for survivor that light corresponding to their action, emotion, reaction etc")
   The same layer over the clip, for the town. Nothing in the rules changes: feel() only reads what the game already says (the emoji over a head, the words in a bubble, health,
   tiredness, fear, grief, the weather, who stands near) and picks one of FEELS; actPut() then eases the body into it. docs/project/14-ZOMBIE-MOVES.md, "Survivors".
   A FEEL gives { c: chest [forward, turn, side], h: head the same, l / r: an arm, p: hips [bend, drop, sway, back] }. An arm is either the seven numbers ACTS uses, or a place
   for the hand: [weight, 'h' | 'c' | 'b', x, y, z, elbow out], measured from the head, the chest or the ground, so a hand really lands on the face or the belly.
   d: seconds it lasts (none: as long as its reason does); With a weapon in the right hand the left one does it (arms: 1, it does what the right one would have); with both hands full only the head, chest and knees play. */
const up01 = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, bump = (t, a, b, c, d) => up01(t, a, b) * (1 - up01(t, c, d));   /* 0 to 1, stay, back to 0 */
const FEELS = {
  /* good */
  glad: { d: 2.6, f: (t) => ({ c: [-.09, AW(t, .4, .12), AW(t, .8, .09)], h: [-.1 + AW(t, 1.6, .08), 0, AW(t, .8, .17)], p: [0, .018 + AW(t, 1.6, .018), AW(t, .8, .028), 0] }) },
  hum: { d: 4, f: (t) => ({ c: [0, AW(t, .55, .12), AW(t, 1.1, .05)], h: [.04 + AW(t, 2.2, .05), AW(t, .55, .1), AW(t, 1.1, .17)], p: [0, .012 + AW(t, 2.2, .012), AW(t, 1.1, .022), 0] }) },
  laugh: { d: 2.6, f: (t) => { const k = bump(t, 0, .25, 2, 2.6), q = Math.abs(Math.sin(t * 13)) * k; return { c: [-.1 * k + .13 * bump(t, .7, 1.1, 1.6, 2.1) + q * .11, AW(t, .5, .06), 0], h: [-.34 * k + .1 * bump(t, .7, 1.1, 1.6, 2.1) - q * .1, AW(t, .7, .1), .1 * k], r: [k, 'c', .0, .085, .165, .5], p: [.03 * k, .015 * k + q * .02, 0, .02 * k] }; } },
  heart: { d: 2.4, f: (t) => { const k = bump(t, 0, .3, 1.9, 2.4); return { c: [.05 * k, 0, 0], h: [.12 * k, 0, .16 * k], r: [k, 'c', .04, .135, .155, .5] }; } },
  thank: { d: 2.4, f: (t) => { const k = bump(t, 0, .3, 1.8, 2.4), n = bump(t, .4, .75, 1.1, 1.5); return { c: [.08 * k + .16 * n, 0, 0], h: [.06 * k + .24 * n, 0, 0], l: [k, 'c', .012, .15, .2, .8], r: [k, 'c', -.012, .15, .2, .8], p: [.06 * n, 0, 0, .01 * n] }; } },
  proud: { d: 2.2, arms: 1, f: (t) => { const k = bump(t, 0, .3, 1.7, 2.2), q = bump(t, .3, .5, .62, .85); return { c: [-.1 * k + .1 * q, -.12 * k, 0], h: [-.12 * k + .12 * q, .08 * k, 0], l: [k, 'c', .19, .06 + .1 * q, .13, .7], p: [0, .03 * q, 0, 0] }; } },
  win: { d: 2.8, arms: 1, f: (t) => { const k = bump(t, .12, .32, 2.3, 2.8), w = bump(t, 0, .12, .16, .3), q = .5 - .5 * Math.cos(Math.max(0, t - .2) * 9) , m = 1 - .22 * t; return { c: [.14 * w - .12 * k, .14 * k, .05 * k], h: [.1 * w - .22 * k, 0, 0], r: [k, -.62 + .12 * q, .7 + .75 * q * m, .16, -.12 * q, 1, .02], l: [k * .95, .66 - .12 * q, .55 + .7 * q * m, .16, .12 * q, 1, .02], p: [.05 * w, .05 * w + .035 * k * (1 - q), 0, 0] }; } },   /* a small crouch first, then both fists up, each time a little less */
  clap: { d: 2.6, f: (t) => { const k = bump(t, 0, .25, 2.1, 2.6), q = .07 * Math.abs(Math.sin(t * 11)); return { c: [.03 * k, 0, 0], h: [-.05 * k, 0, AW(t, .9, .08)], l: [k, 'c', .014 + q, .13, .23, .8], r: [k, 'c', -.014 - q, .13, .23, .8], p: [0, .01 + q * .12, 0, 0] }; } },
  wave: { d: 2, f: (t) => { const k = bump(t, 0, .25, 1.6, 2), q = Math.sin(t * 11) * .5 * (1 - .25 * t); return { c: [-.04 * k, -.08 * k, .08 * k], h: [-.08 * k, 0, -.14 * k], r: [k, -.75, .5, .3, -.25 + q, 1, .12], p: [0, .006 * k, .02 * k, 0] }; } },
  nod: { d: 1.3, f: (t) => { const q = bump(t, .1, .35, .4, .7) + .5 * bump(t, .65, .85, .9, 1.2); return { c: [.08 * q, 0, 0], h: [.5 * q, 0, 0] }; } },
  thumb: { d: 1.8, f: (t) => { const k = bump(t, 0, .25, 1.4, 1.8); return { c: [0, .1 * k, 0], h: [.18 * bump(t, .3, .5, .6, .9), 0, .08 * k], r: [k, -.35, -.35, .8, 0, .25, 1] }; } },
  toast: { d: 2.4, f: (t) => { const k = bump(t, 0, .35, 1.9, 2.4); return { c: [-.08 * k, .08 * k, 0], h: [-.18 * k, 0, 0], r: [k, -.3, .3 + AW(t, 1.2, .1), .75, 0, 1, .35] }; } },
  yum: { d: 2.2, f: (t) => { const k = bump(t, 0, .3, 1.8, 2.2); return { c: [-.06 * k, 0, 0], h: [-.04 * k, 0, AW(t, 1, .08)], r: [k, 'c', -.01 + Math.cos(t * 7) * .04, -.0 + Math.sin(t * 7) * .035, .175, .5] }; } },
  /* low */
  tired: { f: (t) => ({ c: [.24 + AW(t, .3, .05), 0, AW(t, .13, .03)], h: [.27 + AW(t, .3, .06), AW(t, .1, .14), .07], p: [.03, .02, AW(t, .13, .02), 0] }) },
  yawn: { d: 2.8, f: (t) => { const k = bump(t, .1, .6, 1.7, 2.3), s = bump(t, 1.9, 2.3, 2.5, 2.8); return { c: [-.16 * k + .14 * s, .06 * k, 0], h: [-.26 * k + .22 * s, .1 * k, .06 * k], r: [bump(t, .1, .5, 1.9, 2.5), 'h', -.01, .0, .235, .8], l: [k * .8, .75, -.35, -.35, .5, -.6, .1] }; } },
  pant: { d: 4, f: (t) => { const k = bump(t, 0, .45, 3.3, 4), q = Math.sin(t * 6.6) * k; return { c: [.34 * k + q * .06, 0, 0], h: [.02 * k - q * .06, AW(t, .2, .08), 0], l: [k, 'k', .015, .055, .055, .9], r: [k, 'k', -.015, .055, .055, .9], p: [.44 * k, .05 * k, 0, .07 * k] }; } },
  sigh: { d: 2.6, f: (t) => { const i = bump(t, 0, .7, .8, 1.3), o = bump(t, .9, 1.5, 1.9, 2.6); return { c: [-.12 * i + .2 * o, 0, 0], h: [-.14 * i + .28 * o, 0, .05 * o], p: [0, .02 * o, 0, 0] }; } },
  relief: { d: 3, f: (t) => { const k = bump(t, 0, .35, 2.4, 3), i = bump(t, .2, .8, .9, 1.4), o = bump(t, 1.1, 1.6, 2.2, 3); return { c: [-.1 * i + .16 * o, 0, 0], h: [-.2 * i + .2 * o, 0, 0], r: [k, 'c', .02, .135, .16, .5], p: [0, .025 * o, 0, 0] }; } },
  down: { f: (t) => ({ c: [.2, 0, 0], h: [.34 + AW(t, .2, .05), AW(t, .13, .16), .06], p: [0, .008, AW(t, .1, .015), 0] }) },
  weep: { d: 4.5, f: (t) => { const k = bump(t, 0, .5, 3.8, 4.5), q = Math.max(0, Math.sin(t * 1.9)) * Math.sin(t * 17) * .035 * k; return { c: [.26 * k + q, 0, q], h: [.36 * k - q, AW(t, .25, .06), 0], l: [k, 'h', .05, .035, .2, .7], r: [k, 'h', -.05, .035, .2, .7], p: [.05 * k, .02 * k, 0, .01 * k] }; } },
  hungry: { d: 3, f: (t) => { const k = bump(t, 0, .35, 2.4, 3); return { c: [.16 * k, 0, 0], h: [.3 * k, 0, AW(t, .5, .06)], l: [k, 'c', .05, .005, .165, .6], r: [k, 'c', -.05, .02, .17, .6], p: [.06 * k, .012 * k, 0, .01 * k] }; } },
  thirsty: { d: 2.6, f: (t) => { const k = bump(t, 0, .35, 2.1, 2.6); return { c: [.05 * k, 0, 0], h: [-.1 * k + .12 * bump(t, .9, 1.1, 1.2, 1.5), AW(t, .4, .1), .08 * k], r: [k, 'c', -.01, .215, .15, .6] }; } },
  ache: { f: (t) => { const q = AW(t, .35, .04); return { c: [.2 + q, -.12, -.12], h: [.12 + q, .06, -.05], r: [1, 'c', -.11, .0, .1, .35], p: [.05, .02, -.02, .01] }; } },
  wince: { fast: 1, d: 1.6, f: (t) => { const k = bump(t, 0, .14, .9, 1.6); return { c: [.3 * k, -.16 * k, -.14 * k], h: [.18 * k, .1 * k, -.1 * k], r: [k, 'c', -.1, .01, .12, .35], p: [.08 * k, .03 * k, 0, .01 * k] }; } },
  dizzy: { d: 2.6, f: (t) => { const k = bump(t, 0, .3, 2, 2.6); return { c: [.06 * k + Math.sin(t * 4) * .08 * k, 0, Math.cos(t * 4) * .1 * k], h: [.08 * k + Math.sin(t * 4 - .6) * .16 * k, 0, Math.cos(t * 4 - .6) * .18 * k], r: [k, 'h', -.17, .06, .14, .9], p: [0, .015 * k, Math.cos(t * 4 + .6) * .03 * k, 0] }; } },
  sick: { d: 3, f: (t) => { const k = bump(t, 0, .35, 2.4, 3), q = bump(t, .7, .9, 1, 1.4) + bump(t, 1.6, 1.8, 1.9, 2.3); return { c: [.28 * k + .16 * q, 0, 0], h: [.12 * k + .12 * q, 0, 0], l: [k, 'c', .03, .0, .165, .5], r: [k, 'h', 0, -.01, .225, .7], p: [.2 * k + .1 * q, .03 * k, 0, .04 * k] }; } },
  /* afraid */
  startle: { fast: 1, d: 1.3, arms: 1, f: (t) => { const k = Math.exp(-t * 2.6) * Math.min(1, t * 14), q = k * (1 - up01(t, .9, 1.3)); return { c: [-.3 * q, 0, 0], h: [-.12 * q, 0, 0], l: [Math.min(1, q * 1.6), .55, -.1, .7, .1, .9, .5], r: [Math.min(1, q * 1.6), -.55, -.1, .7, -.1, .9, .5], p: [-.05 * q, .05 * q, 0, -.03 * q] }; } },
  afraid: { f: (t) => { const s = AW(t, 9, .008); return { c: [.18 + s, AW(t, .23, .16), 0], h: [.02, Math.max(-1, Math.min(1, AW(t, .23, 1.7))) * .55, 0], l: [1, 'c', -.06, .085, .165, .5], r: [1, 'c', .06, .105, .18, .5], p: [.05, .036 + s * .3, 0, .012] }; } },
  shock: { fast: 1, d: 2.4, f: (t) => { const k = bump(t, 0, .24, 1.7, 2.4); return { c: [-.06 * k + .16 * up01(t, .4, 1.2) * k, 0, 0], h: [-.04 * k, AW(t, .9, .16) * k * up01(t, .5, .8), 0], l: [k, 'h', .1, -.07 - .05 * up01(t, .8, 1.5), .165, .7], r: [k, 'h', -.1, -.07 - .05 * up01(t, .8, 1.5), .165, .7], p: [0, .03 * k, 0, 0] }; } },
  fret: { f: (t) => ({ c: [.12, AW(t, .19, .06), 0], h: [.12 + AW(t, .3, .03), AW(t, .37, .05), .07], l: [1, 'c', .012, .19, .2, .5], r: [1, 'c', -.012, .175, .205, .5], p: [.02, .012, AW(t, .21, .022), 0] }) },
  signal: { d: 2.6, f: (t) => { const k = bump(t, 0, .2, 2.2, 2.6), q = Math.sin(t * 9) * .55; return { c: [-.05 * k, 0, 0], h: [-.12 * k, 0, 0], l: [k, .5 + q * .5, .8, .25, q * .6, 1, .1], r: [k, -.5 - q * .5, .8, .25, -q * .6, 1, .1], p: [0, .015 + Math.abs(q) * .02, 0, 0] }; } },
  duck: { fast: 1, d: 1.6, f: (t) => { const k = bump(t, 0, .2, .95, 1.6); return { c: [.4 * k, 0, 0], h: [.3 * k, 0, 0], l: [k, .5, .7, .5, -.75, .6, -.25], r: [k, -.5, .7, .5, .75, .6, -.25], p: [.2 * k, .11 * k, 0, .03 * k] }; } },
  /* cross */
  angry: { d: 2.4, f: (t) => { const k = bump(t, 0, .2, 1.9, 2.4), q = Math.max(0, Math.sin(t * 8.5)); return { c: [.16 * k + q * .05, AW(t, .6, .05), 0], h: [.06 * k + q * .12, AW(t, 1.4, .08) * k, 0], r: [k, -.3, -.5, .7, .1, .25 + .5 * q, .9], l: [k * .8, .35, -.95, .1, .1, -.7, .5] }; } },
  huff: { d: 3.4, f: (t) => { const k = bump(t, 0, .35, 2.8, 3.4); return { c: [-.05 * k, .1 * k, 0], h: [-.03 * k, bump(t, .3, .7, 2.4, 3) * .5, .05 * k], l: [k, 'c', -.09, .08, .17, .9], r: [k, 'c', .09, .055, .19, .9], p: [0, 0, .02 * k, 0] }; } },
  no: { d: 2, f: (t) => { const k = bump(t, 0, .25, 1.5, 2); return { c: [.04 * k, 0, 0], h: [.08 * k, Math.sin(t * 7) * .32 * k, 0], r: [k * .9, -.35, -.7, .6, -.1 + Math.sin(t * 7) * .4, .35, 1] }; } },
  /* talking */
  say: { arms: 1, f: (t) => { const k = .3 + .7 * up01(Math.sin(t * 1.3), -.65, .1); return { c: [.05 + AW(t, .8, .03), AW(t, .35, .1), 0], h: [AW(t, 1.3, .09), AW(t, .4, .1), AW(t, .5, .07)], r: [.9 * k, -.34, -.62, .62, -.15 + AW(t, .6, .3), .3 + AW(t, 1.3, .4), .95], l: [.8 * (1.15 - k), .34, -.65, .6, .1, .25 + AW(t, 1.1, .35), 1] }; } },
  ask: { arms: 1, f: (t) => { const k = bump(t, .1, .45, 1.6, 2.1); return { c: [.07, 0, 0], h: [-.04 + AW(t, .9, .05), 0, .17 * k], l: [k, .5, -.5, .6, .45, .1, .9], r: [k, -.5, -.5, .6, -.45, .1, .9] }; } },
  call: { arms: 1, f: (t) => { const q = AW(t, 1.9, 1); return { c: [.12 + q * .04, 0, 0], h: [-.12, 0, 0], l: [.95, 'h', .1, -.02, .2, .9], r: [.95, -.55, .5, .55, -.2 + q * .35, .95, .35] }; } },
  hear: { f: (t) => ({ c: [.04, AW(t, .11, .05), 0], h: [.02 + .26 * Math.max(0, AW(t, .42, 1)) ** 5, 0, AW(t, .12, .08)] }) },
  point: { d: 2.4, arms: 1, f: (t) => { const k = bump(t, 0, .18, 1.9, 2.4), j = bump(t, .7, .82, .9, 1.1); return { c: [.12 * k + .05 * j, .1 * k, 0], h: [-.04 * k, 0, 0], r: [k, -.16, .3 + .08 * j, .95, .02, .3 + .06 * j, .95], p: [.04 * k, .015 * k, 0, 0] }; } },   /* the arm above the shoulder, or it is lost against the body from the front; once more for good measure */
  mull: { d: 3, f: (t) => { const k = bump(t, 0, .35, 2.4, 3); return { c: [.05 * k, -.06 * k, 0], h: [.1 * k + AW(t, .4, .04), AW(t, .25, .14) * k, .13 * k], r: [k, 'h', -.02, -.075, .195, .25], l: [k, 'c', -.06, .06, .17, .6] }; } },
  idea: { d: 2, f: (t) => { const k = bump(t, .05, .25, 1.5, 2); return { c: [-.07 * k, 0, 0], h: [-.14 * k, 0, .06 * k], r: [k, -.5, -.05, .75, -.1, 1, .25], p: [0, .025 * bump(t, .05, .2, .25, .4), 0, 0] }; } },
  offer: { d: 2, f: (t) => { const k = bump(t, 0, .3, 1.5, 2); return { c: [.12 * k, .1 * k, 0], h: [.05 * k, 0, 0], r: [k, -.12, -.15, .95, .02, AW(t, 2.4, .2), 1], p: [.05 * k, 0, 0, 0] }; } },
  /* small things while nothing is on */
  cross: { d: 6, f: (t) => { const k = bump(t, 0, .45, 5.4, 6); return { c: [-.04 * k, AW(t, .13, .08), 0], h: [0, AW(t, .13, .28) * k, 0], l: [k, 'c', -.09, .08, .17, .9], r: [k, 'c', .09, .055, .19, .9], p: [0, 0, .03 * k * Math.sin(t * .9), 0] }; } },
  akimbo: { d: 5, f: (t) => { const k = bump(t, 0, .4, 4.4, 5); return { c: [-.07 * k, AW(t, .14, .12) * k, 0], h: [-.03 * k, AW(t, .14, .3) * k, 0], l: [k, 'c', .15, -.06, .02, 1.8], r: [k, 'c', -.15, -.06, .02, 1.8], p: [0, 0, .015 * k, 0] }; } },
  sky: { d: 3.6, f: (t) => { const k = bump(t, 0, .6, 3, 3.6); return { c: [-.14 * k, .06 * k, 0], h: [-.52 * k, AW(t, .2, .2) * k, 0] }; } },
  shift: { d: 4, f: (t) => { const k = bump(t, 0, .6, 1.7, 2.3) - bump(t, 1.7, 2.3, 3.4, 4); return { c: [0, 0, .06 * k], h: [.04, .1 * k, -.05 * k], p: [0, .008 * Math.abs(k), -.035 * k, 0] }; } },
  shade: { d: 3.4, f: (t) => { const k = bump(t, 0, .35, 2.9, 3.4); return { c: [.02 * k, AW(t, .22, .16) * k, 0], h: [-.02 * k, AW(t, .22, .42) * k, 0], r: [k, 'h', -.08, .15, .185, 1] }; } },
  read: { d: 5, f: (t) => { const k = bump(t, 0, .4, 4.4, 5); return { c: [.06 * k, 0, 0], h: [.32 * k, AW(t, .5, .1) * k, 0], l: [k, 'c', .04, .1, .21, .6], r: [k, 'c', -.03 + AW(t, .9, .012), .105 + AW(t, 2.7, .008), .22, .6] }; } },
  munch: { d: 3.6, f: (t) => { const k = bump(t, 0, .3, 3.1, 3.6), q = .5 + .5 * Math.sin(t * 5.2); return { c: [.08 * k, 0, 0], h: [.14 * k - .04 * q, 0, 0], r: [k, 'h', -.015, -.03 - .11 * q, .225 + .03 * q, .6], l: [k, 'c', .04, .08, .19, .6] }; } },
  drink: { d: 3, f: (t) => { const k = bump(t, 0, .35, 2.5, 3), q = bump(t, .5, .9, 1.8, 2.3); return { c: [-.1 * q, 0, 0], h: [-.28 * q, 0, 0], l: [k, 'h', .03, -.02 - .12 * (1 - q), .23, .8], r: [k, 'h', -.03, -.02 - .12 * (1 - q), .23, .8] }; } },
  rain: { d: 3.2, f: (t) => { const k = bump(t, 0, .25, 2.7, 3.2), u = bump(t, .5, .8, 1.2, 1.6); return { c: [.18 * k - .1 * u, 0, 0], h: [.2 * k - .42 * u, AW(t, .4, .12), 0], l: [k, 'c', .035, .19, .165, .5], r: [k, 'c', -.035, .175, .18, .5], p: [.03 * k, .035 * k, 0, 0] }; } },
  chill: { d: 3.4, f: (t) => { const k = bump(t, 0, .3, 2.9, 3.4), s = Math.sin(t * 40) * .008 * k; return { c: [.14 * k + s, 0, s], h: [.12 * k, AW(t, .4, .1), 0], l: [k, 'c', -.08, .1 + AW(t, 1.6, .03), .165, .5], r: [k, 'c', .08, .085 - AW(t, 1.6, .03), .18, .5], p: [0, .02 * k, 0, 0] }; } },
  fire: { d: 5, f: (t) => { const k = bump(t, 0, .4, 4.4, 5); return { c: [.12 * k, 0, 0], h: [.08 * k, AW(t, .17, .12), 0], l: [k, .22, -.5, .85, -.16, .1 + AW(t, 1.6, .06), 1], r: [k, -.22, -.5, .85, .16, .1 - AW(t, 1.6, .06), 1] }; } },
  tend: { f: (t) => { const q = AW(t, 1.3, .035), w = AW(t, 1.3, .03); return { c: [.3, AW(t, .3, .08), 0], h: [.2, AW(t, .3, .06), 0], l: [1, 'c', .06 + w, -.06, .28, .6], r: [1, 'c', -.06 + w, -.08 + q, .29, .6], p: [.3, .15, 0, .04] }; } },
  dress: { f: (t) => { const w = AW(t, .9, .045); return { c: [.12, AW(t, .3, .06), 0], h: [.2, AW(t, .3, .1), AW(t, .23, .06)], l: [1, 'c', .05 + w, .1 + AW(t, .9, .03), .235, .7], r: [1, 'c', -.05 + w, .07 - AW(t, .9, .03), .24, .7], p: [.05, .015, 0, .01] }; } },
  /* a short stop in the middle of work */
  wipe: { d: 2, f: (t) => { const k = bump(t, 0, .35, 1.6, 2), q = up01(t, .5, 1.3); return { c: [-.08 * k, 0, 0], h: [-.08 * k, (.14 - .28 * q) * k, 0], l: [k, 'h', .12 - .15 * q, .1, .215, 1.1] }; } },
  rub: { d: 2.4, f: (t) => { const k = bump(t, 0, .4, 1.9, 2.4), q = Math.sin(t * 7) * .012 * k; return { c: [.1 * k, 0, 0], h: [.2 * k, q * 3, .08 * k], r: [k, 'h', -.035 + q, .045, .19, .6], p: [.02 * k, .012 * k, 0, 0] }; } },   /* a hand over tired eyes */
  comfort: { d: 3, f: (t) => { const k = bump(t, 0, .45, 2.4, 3), q = Math.sin(t * 5) * .05 * bump(t, .6, .8, 1.8, 2.1); return { c: [.13 * k, .1 * k, .04 * k], h: [.12 * k, 0, .15 * k], r: [k, -.16, .02 + q, .97, .1, .14 + q, .98], p: [.04 * k, .008 * k, 0, 0] }; } },   /* a hand on somebody's shoulder */
  ease: { d: 2.4, f: (t) => { const k = bump(t, 0, .4, 1.9, 2.4); return { c: [-.24 * k, 0, 0], h: [-.14 * k, AW(t, .4, .08), 0], l: [k, 'c', .1, -.14, -.07, 1.4], p: [-.08 * k, 0, 0, -.02 * k] }; } },
};
/* the emoji over a head -> what the body does with it */
const EMO_FEEL = { '😊': 'glad', '😌': 'glad', '🙂': 'glad', '😄': 'glad', '🎶': 'hum', '😂': 'laugh', '😅': 'laugh', '❤️': 'heart', '🙏': 'thank', '☔🙏': 'thank', '💪': 'proud', '😎': 'proud', '😤': 'proud', '🌱💪': 'proud', '💧💪': 'proud', '🎉': 'toast', '☕': 'toast', '👍': 'thumb', '👌': 'thumb', '💧👍': 'thumb', '👋': 'wave',
  '🤝': 'offer', '🫂': 'heart', '🤔': 'mull', '💡': 'idea', '📘': 'say', '🤡': 'say', '💬': 'say', '😋': 'yum', '🥫': 'munch', '🥕': 'hungry', '🍞': 'offer', '🍲': 'yum', '💧': 'thirsty', '🥕❓': 'hungry', '💧❓': 'thirsty', '😟': 'fret', '🥱': 'yawn', '😮‍💨': 'pant', '😩': 'pant', '😢': 'weep', '🕯': 'sigh', '😞': 'sigh', '😣': 'wince', '😖': 'wince', '😵': 'dizzy', '🤢': 'sick', '🌡️': 'dizzy',
  '😰': 'afraid', '😨': 'afraid', '😱': 'startle', '❗': 'startle', '🆘': 'signal', '😠': 'angry', '😒': 'huff', '🙄': 'huff', '☔': 'rain', '🔥': 'fire', '🔥🙂': 'fire', '🌙': 'sky', '🌅': 'shade', '📓': 'read', '📚': 'read', '🧟': 'point', '🧟💥': 'win', '🛡️': 'proud', '🔧': 'say', '🥕❓': 'hungry' };
const BARK_FEEL = { spot: 'point', horde: 'point', boss: 'point', warn: 'point', mark: 'point', help: 'signal', grief: 'weep', chatGrief: 'down', farewell: 'down', sad: 'sigh', tired: 'pant', sleep: 'yawn', hungry: 'hungry', lowFood: 'hungry', eat: 'yum', thirsty: 'thirsty', lowWater: 'thirsty', scared: 'afraid', fear: 'afraid', hurt: 'wince', rain: 'rain', calm: 'relief', bossKill: 'win', kill: 'proud', bad: 'no', grumble: 'huff', happy: 'glad', returnHurt: 'pant', greetSquad: 'wave', welcome: 'wave', trader: 'point', traderBye: 'wave', fire: 'call', noPower: 'ask', rainStop: 'sky', idle: 'say' };
const barkFeel = (b) => (/\bsorry\b/i.test(b.t) ? 'sigh' : b.k && BARK_FEEL[b.k]) || (b.st === 'shout' ? 'call' : b.st === 'think' ? 'mull' : /^(no\b|nope|never|not |don't|can't|won't)/i.test(b.t) ? 'no' : /\?\W*$/.test(b.t) ? 'ask' : /^(yes|yeah|sure|okay|ok\b|deal|right|good)/i.test(b.t) ? 'nod' : /thank/i.test(b.t) ? 'thank' : /ha ?ha/i.test(b.t) ? 'laugh' : 'say');
const JOG_ARMS = new Set(['wave', 'ache', 'point', 'call', 'signal']), ON_THE_WAY = new Set(['goWork', 'goFacility', 'loot', 'fix', 'goSleep', 'errand']);   /* at a jog the arms keep swinging, but for these; on the way somewhere tiredness and pain still show */
const CALM = new Set(['free', 'wait', 'walk', 'chat', 'campfire', 'greet', 'idle', 'stay', 'postCombat', 'cutIdle']), FREE_ARMS = /^(idle|talk|sit|sit_f|walk|walk_f|jog)$/, ONE_ARM = /^melee_hold_(idle|walk)$/, NO_ARMS = /^(melee2h_hold|spear_hold|gun_hold|carry)_(idle|walk)$|^(limp_walk|work_|gun_hold_jog|melee_hold_jog)/, STANDS = /^(idle|talk)$|_hold_idle$/;
const JOBS = /^work_/;
/* what goes on in town that others react to: looked at four times a second */
const TOWN = { t: 0, n: 0, at: 0, halt: false, high: 0, k0: 0, clear: 0, sh: null, dn: new Set(), lv: new Set(), lost: null, ev: [], boom: 0 };
const folk = () => (G.S.sh ? G.S.sh.units : G.S.sv);   /* whoever is here: in a stronghold the squad, not the ones at home */
const nearD = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function townTell(k, w, r, by) { TOWN.ev.push({ k, w: w && { x: w.x, y: w.y }, r, by, t: TOWN.t, n: ++TOWN.n }); if (TOWN.ev.length > 12) TOWN.ev.shift(); }
function townFeel(dt) {
  const O = TOWN, S = G.S; O.halt = !!(G.waits && G.waits());
  const bm = window.ZH_BOOMS && ZH_BOOMS[ZH_BOOMS.length - 1]; if (bm && bm.t !== O.boom) { if (O.boom || performance.now() - bm.t < 500) townTell('boom', bm, 8); O.boom = bm.t; }   /* every frame: the drawing empties this list */
  if (S.cut) { O.high = 0; O.kn = null; O.ev.length = 0; O.t += dt; return; }   /* a story scene places and removes its own zombies: nobody in it cheers or mourns by themselves */
  if (O.halt) return;   /* the game waits (a card, the pause button): what happened is acted on once it goes on */
  O.t += dt; if (O.t < O.at) return; O.at = O.t + .25; const out = [];
  if (O.S !== S.sv) { if (!O.S || !S.sv.some((s) => O.S.includes(s))) { O.dn.clear(); O.lv.clear(); O.ev.length = 0; O.lost = O.kn = null; O.high = 0; O.fresh = true; } O.S = S.sv; }   if (O.sh !== (S.sh || null)) { O.sh = S.sh || null; O.high = 0; O.lost = O.kn = null; O.dn.clear(); O.lv.clear(); O.ev.length = 0; O.fresh = true; }   /* going into a stronghold or coming home: other enemies are counted, so nothing was won */   /* another town loaded (the list is also a new one whenever somebody leaves or dies) */
  let n = 0; for (const z of foes()) if (z.hp > 0 && z.w && !z.zoo && z.mode !== 'zleave' && z.mode !== 'appear' && (S.sh || S.sv.some((s) => s.w && Math.abs(s.w.x - z.w.x) + Math.abs(s.w.y - z.w.y) < 14))) n++;   /* at home only the ones near somebody count: there is nearly always one far away */
  const lost = (S.fallen || []).length, kills = S.kills || 0; if (O.lost == null) O.lost = lost; if (n && !O.high) O.k0 = O.kn ?? kills; O.kn = kills; if (n > O.high) O.high = n; O.clear = n ? 0 : O.clear + 1;
  if (O.clear >= 4) { if (O.high >= 2) { if (lost > O.lost) townTell('mourn', null, 99); else if (kills - O.k0 >= 2) townTell('win', null, 99); } O.high = 0; O.lost = lost; }   /* a win: two or more were near, two or more were killed, and none has been near for a second */
  const F = folk(), news = !O.fresh; O.fresh = false;   /* the first look at a town: whoever lies there already is no news */
  for (const L of [O.dn, O.lv]) for (const id of L) if (!F.some((s) => s.id === id)) L.delete(id);   /* someone who bled out is no longer lying there */
  for (const s of F) { if (!s.w) continue; const dn = s.mode === 'down'; if (dn && !O.dn.has(s.id)) { O.dn.add(s.id); if (news) townTell('down', s.w, 7, s); } else if (!dn) O.dn.delete(s.id);
    const lv = s._lvT > 24; if (lv && !O.lv.has(s.id)) { O.lv.add(s.id); if (news) townTell('up', s.w, 5, s); } else if (!lv) O.lv.delete(s.id);
    const a = people.get(s); if (a && a.o.visible && !dn && CALM.has(s.mode) && !s.sleeping) out.push([s, a]); }
  if (!n) for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const [s, a] = out[i], [q, b] = out[j], d = nearD(s.w, q.w); if (d > 1.9 || d < .4) continue;   /* two people passing: a wave or a nod, not every time and not to someone they are cross with */
    const mv = a.isMov(), mw = b.isMov(); if (!(mv || mw) || (mv && mw && Math.cos(a.yaw - b.yaw) > .3) || s.hp < s.max * .4 || q.hp < q.max * .4 || (a.hiT || 0) > O.t || (b.hiT || 0) > O.t || s.chatWith || q.chatWith || s.talk || q.talk) continue; a.hiT = O.t + 40 + mvRnd() * 40; b.hiT = O.t + 40 + mvRnd() * 40;
    const sulk = (s.sulk && s.sulk.w === q.id) || (q.sulk && q.sulk.w === s.id); if (sulk) { feelGo(a, 'huff', q); continue; } const bond = (s.rel && s.rel[q.id]) || 0; if (mvRnd() > .35 + bond / 100) { const [w, o] = mv ? [b, s] : [a, q]; if (!w.fe && !(mv && mw)) w.turnTo = { at: o, till: O.t + .8 + mvRnd() * .8 }; continue; }   /* no greeting: the one standing still only glances up */
    feelGo(a, bond >= 40 && !a.weapon ? 'wave' : 'nod', q); feelGo(b, bond >= 40 && !b.weapon && mvRnd() < .6 ? 'wave' : 'nod', s, .35 + mvRnd() * .3); }
}
function feelGo(a, k, at, wait = 0, pri = 1) {   /* begin one of FEELS; at: somebody ({w}) or a place ({x, y}) they turn to */
  if (!FEELS[k] || (a.fe && a.fe.pri > pri && a.fe.t < (a.fe.d || 9))) return false; a.fe = { k, at: at || null, t: -wait, d: FEELS[k].d || 0, pri }; return true;
}
const REACT = {   /* what someone does about it: [feel, seconds before they do] */
  win: (a, s) => (sorrow(s) ? 'sigh' : TOWN.dn.size ? '' : (s.fear || 0) > 40 || s.hp < s.max * .5 ? 'relief' : a.weapon && WCLASS[a.weapon] === 'gun' ? 'sigh' : ((q) => (q < .5 ? 'win' : q < .65 && !a.weapon ? 'clap' : 'relief'))(mvRnd())), mourn: (a) => (a.fe && a.fe.k === 'weep' ? '' : 'weep'), up: (a) => (a.weapon ? 'nod' : 'clap'), down: () => (mvRnd() < .65 ? 'shock' : 'startle'), boom: () => 'duck' };
const ownGrief = (s) => !!(s.pers && s.pers.grief && s.pers.grief.until > G.S.day), hourNow = () => G.S.day * 24 + G.S.hour;
const sorrow = (s) => ownGrief(s) || (G.S.griefUntil || 0) > hourNow();
const dryGear = (s) => ['head', 'armor', 'acc'].some((k) => { const it = s.eq && s.eq[k] && G.ITEMS[s.eq[k]]; return it && it.fx === 'rain'; });
function moodOf(a, s) {   /* how someone carries themselves while nothing else is going on */
  const S = G.S; a.mdA = 1; a.satHi = Math.max(a.satHi ?? s.sat ?? 0, s.sat ?? 0); if (S.cut) return ''; if ((s.fear || 0) >= 45) return 'afraid'; if (s.hp < s.max * .4) return 'ache'; if (sorrow(s)) return 'down'; if ((s.fatigue || 0) > 75) { a.mdA = Math.min(1.15, .45 + (s.fatigue - 75) / 25 * .7); return 'tired'; } if (s.sat != null && s.sat < 15 && a.satHi - s.sat >= 6) return 'down'; return '';   /* everyone arrives with little in the happiness bar: only a fall hangs the head */
}
const PASTIME = ['cross', 'akimbo', 'shift', 'shift', 'mull', 'sky', 'shade']   /* the last, a hand against the sun, only by day; the last two not in a stronghold */;
const IDLING = new Set([...PASTIME, 'rub']);
function feel(a, s, dt) {   /* choose what the body shows: a scene first, then what just happened, then words, then the emoji, then the mood */
  if (s.act || s.show || window.ZH_FEEL === 0) { a.fe = null; a.md = ''; a.look = null; return; }
  const f = a.fe; const wait = TOWN.halt && !G.S.cut; if (f) { if (!wait || f.t > 0) f.t += dt; if (f.d && f.t >= f.d) a.fe = null; else if (f.while && !f.while()) a.fe = null; }
  if (a.fe && IDLING.has(a.fe.k) && a.fe.t > .1 && a.isMov()) a.fe = null;   /* off somewhere: the crossed arms don't come back at the other end */
  const calm = CALM.has(s.mode), arm = FREE_ARMS.test(a.name), busy = !calm && !(s.mode === 'work' || s.mode === 'gather' || s.mode === 'hammer' || s.mode === 'pitch' || s.mode === 'useFacility' || s.mode === 'fieldAid' || s.mode === 'hide');
  if (!wait) for (const e of TOWN.ev) if (e.n > (a.evT || 0)) { a.evT = e.n; if (a.evT0 == null) { a.evT0 = 1; if (TOWN.t - e.t > 1) continue; } if (e.by === s || busy || TOWN.t - e.t > 2 || (e.w && nearD(e.w, s.w) > e.r) || (!calm && e.k !== 'boom')) continue; const w = REACT[e.k](a, s); feelGo(a, w, e.w ? e.by || e.w : e.k === 'win' && mvRnd() < .6 ? nearPal(s) : null, e.k === 'boom' || e.k === 'down' ? mvRnd() * .1 + (e.w ? nearD(e.w, s.w) * .035 : 0) : .2 + mvRnd() * .9, 3); }   /* the nearest first; after a win some turn to a friend */
  if (busy) { if (a.fe && a.fe.pri < 9) a.fe = null; a.md = ON_THE_WAY.has(s.mode) ? moodOf(a, s) : ''; a.look = null; return; }
  const mate = mateOf(s) || (s.aidBy && s.aidBy.aidTo === s && s.aidBy.aidT > 0 ? s.aidBy : null);
  if (s.mode === 'fieldAid') { const q = s.aidTo; if (q && !a.isMov() && s.aidT > 0) { const k = q.mode === 'down' ? 'tend' : 'dress'; if (!a.fe || a.fe.k !== k) a.fe = { k, at: q, t: 0, d: 0, pri: 2, while: () => s.mode === 'fieldAid' && s.aidT > 0 }; } }
  else if (wait) { /* nothing new begins while the game waits */ }
  else if (s.bark && s.bark !== a.bk) { a.bk = s.bark; let k = barkFeel(s.bark); if (k === 'say' && sorrow(s)) k = 'down'; const z = k === 'point' ? nearFoe(s) : null; feelGo(a, k === 'point' && !z ? 'say' : k, z || mate || (s.bark.st === 'talk' ? nearPal(s) : null), 0, 2); if (a.fe && !a.fe.d) { const b = s.bark; a.fe.while = () => s.bark === b && !answered(s); }
    if (s.bark.st === 'shout' && a.shT !== s.bark) { a.shT = s.bark; for (const [q, b] of people) if (q !== s && q.w && nearD(q.w, s.w) < 5 && CALM.has(q.mode) && !b.fe) b.turnTo = { at: z || s, till: TOWN.t + 1.6 + mvRnd() }; } }   /* people near a shout look round */
  else if (s.emo && s.emo !== a.em) { a.em = s.emo; let k = EMO_FEEL[s.emo.t]; if (k === 'afraid' && isMovFast(a)) k = null; if (s.emo.t === '🥕' && !((s.hunger || 0) > 70)) k = 'munch'; if (s.emo.t === '😤' && s.sulk) k = 'huff'; if (k === 'point' && mate) k = 'say'; if (k === 'laugh' && sorrow(s)) k = 'sigh';
    if (k) { feelGo(a, k, mate, k === 'weep' ? .2 + mvRnd() * .8 : mvRnd() * .4, 2); if (a.fe && !a.fe.d) a.fe.d = 3; } }
  if (!s.bark) a.bk = null; if (!s.emo) a.em = null;
  const nw = a.fe; if (nw && nw.t >= 0 && !nw.seen) { nw.seen = 1; if (nw.pri === 2 && (nw.k === 'laugh' || nw.k === 'weep')) echoFeel(a, s, nw.k, mate); }
  if (calm && !wait && !G.S.sh && a.md0 === 'tired' && !a.fe && !mate && !a.isMov()) { a.rbT = (a.rbT || 0) + dt; if (a.rbT > (a.rbN ??= 5 + mvRnd() * 9) && !nearFoe(s)) { a.rbT = 0; a.rbN = 12 + mvRnd() * 14; feelGo(a, mvRnd() < .6 ? 'rub' : 'yawn'); } }
  const wk = JOBS.test(a.name) && !a.isMov(); if (a.fe && a.fe.m && (G.S.cut || a.fe.m !== s.mode || s.para > 0)) a.fe = null;   /* the job is over, or something has hold of them */ if (wk && !G.S.cut) { a.wkT = (a.wkT || 0) + dt; a.wkN ??= 7 + mvRnd() * 14; if (a.wkT > a.wkN && !a.fe && a.name !== 'work_radio' && a.name !== 'work_warm' && !nearFoe(s)) { a.wkT = 0; a.wkN = ((s.fatigue || 0) > 60 ? 8 : 14) + mvRnd() * 12; if (feelGo(a, mvRnd() < .6 ? 'wipe' : 'ease', null, 0, 1)) a.fe.m = s.mode; } }
  a.md = ''; a.mdA = 1; const hurt = calm && !mate && TOWN.dn.size && (!a.weapon || G.S.sh) ? folk().find((q) => q !== s && q.mode === 'down' && q.w && nearD(q.w, s.w) < 6) : null; if (!a.fe || a.fe.t < 0) { if (mate) a.md = 'hear'; else if (hurt && !a.isMov()) a.md = 'fret'; else if (calm || wk) a.md = moodOf(a, s); }
  a.md0 = a.md; const seat = SEATED.has(a.name); if (seat && !a.fe && !mate && s.mode === 'campfire') { a.sitT = (a.sitT || 0) + dt; if (a.sitT > (a.sitN ??= 3 + mvRnd() * 6)) { a.sitT = 0; a.sitN = 7 + mvRnd() * 8; feelGo(a, mvRnd() < .7 ? 'fire' : 'sky'); } }
  const g = a.fe, tt = a.turnTo; if (tt && (TOWN.t > tt.till || g)) a.turnTo = null; const at = g ? g.at : mate || hurt || (a.turnTo && a.turnTo.at) || null; a.look = at ? at.w || at : null;
}
const TALKING = new Set(['chat', 'campfire', 'useFacility']);
const mateOf = (s) => { const q = s.chatWith || (s.talk && s.talk.q) || (s.talkBy && s.talkBy.talk && s.talkBy.talk.q === s ? s.talkBy : null); return q && q.w && q.mode === s.mode && TALKING.has(s.mode) && !G.S.sh && nearD(q.w, s.w) < 3.2 ? q : null; };   /* who they really talk with: the game keeps the name after a talk is cut short */
const answered = (s) => { const q = mateOf(s), b = s.bark, c = q && q.bark; return !!(b && c && c.f0 - c.f < b.f0 - b.f); };   /* the other one has begun to speak since: this one listens now, though the words are still up */
function echoFeel(a, s, k, mate) {   /* a laugh catches on, and somebody close by lays a hand on whoever cries */
  const q = mate || nearPal(s), b = q && people.get(q); if (!b || b.fe || !CALM.has(q.mode) || b.isMov() || sorrow(q) || !b.o.visible) return; const d = nearD(q.w, s.w);
  if (k === 'laugh') { if (mate) feelGo(b, mvRnd() < .4 ? 'laugh' : 'glad', s, .5 + mvRnd() * .4); } else if (d < .72 && !b.weapon) feelGo(b, 'comfort', s, .8 + mvRnd() * .5);
}
const isMovFast = (a) => a.isMov() && a.spd > 1.2;
const nearFoe = (s) => { let w = null, r = 14; for (const z of foes()) if (z.hp > 0 && z.w) { const d = nearD(z.w, s.w); if (d < r) { r = d; w = z; } } return w; };
const nearPal = (s) => { let w = null, r = 4; for (const q of folk()) if (q !== s && q.w && q.hp > 0 && !q.sleeping && q.mode !== 'away') { const d = nearD(q.w, s.w); if (d < r) { r = d; w = q; } } return w; };
function tickMixer(a, dt, vis) {
  const st = a.cur && strideOf(a); if (st) { const run = /run/.test(a.name), slow = run && !recRun(a); a.cur.timeScale = Math.max(.15, Math.min((run ? 1.25 : 1.45) * (G.simSpeed ? G.simSpeed() : 1), (a.spd / st) * (slow ? .85 : 1))); }   /* 3D.197 the survivors' run is a recording of a real run: it plays at its true pace, with no 85% slow-down (that was for the old hand-made run, and still is for the zombies') */   /* the caps grow with the 2x/3x game speed so nobody skates */   /* 3D.123 owner: the run played too fast; it now plays at 85% and no clip is pushed past 1.25x (run) or 1.45x (walk) */   /* 3D.57: slow walkers step slowly instead of skating (min was .35) */   /* 3D.45 audit: at 2x-3x game speed the old cap of 3 left the feet skating (the 'sliding' the owner saw) */
  a.acc += dt; _sph.center.set(a.o.position.x, .6, a.o.position.z);
  const seen = _fr.intersectsSphere(_sph), every = !seen ? .25 : (a.lite && zCount > 40 ? (TEX_CAP && zCount > 150 ? 1 / 15 : 1 / 30) : 0);   /* 3D.596 (owner, 20 Dec, of the 300 and 500 hordes: "it still has a little lack"): on a touch screen, with more than 150 about, the plain zombies step their animation 15 times a second */
  if (a.acc >= every) { const lt = a.acc; actOff(a); layOff(a); a.mixer.update(lt); a.hands(); if (seen) layPut(a, lt); else if (a.flinch) a.flinch = null; if (a.actS) actPut(a, lt); a.acc = 0; }   /* two layers over the clip, taken off in the opposite order: a hit or posture, then a scene's acting */
  const cs = seen && a.cur && CLIP_SFX[a.name]; if (cs) { const d = a.cur.getClip().duration, ph = d ? (a.cur.time % d) / d : 0; if (a.sfxPh != null && a.sfxPh < cs[0] && ph >= cs[0] && window.SND) SND.play(cs[1]); a.sfxPh = ph; } else a.sfxPh = null;   /* 3D.57 the axe and hammer sound when the tool lands */
}
/* 3D.58 animation tracker: for each survivor, compares how fast the body really moves (over the last .3 s) with what the
   feet do, and logs anything that would look like sliding. Settings > Animation tracker shows it live; ZH3D.track for tests. */
const TRACK = { on: false, log: [], rows: new Map(), t0: performance.now() };
const LOCO_RE = /walk|run|jog|crawl$|rescue/, ATK_RE = /punch|swing|blunt|fire|attack|shoot/;
function trackActor(a, s, dt) {
  const at = a.last || a.o.position /* where they are, without the push of a hit */, now = performance.now(), h = a.trk || (a.trk = []); a.trkT = (a.trkT || 0) + dt; h.push([a.trkT, at.x, at.z]); while (h.length > 2 && a.trkT - h[0][0] > .3) h.shift();   // game time, the same clock the animation runs on
  const [t0, x0, z0] = h[0], span = a.trkT - t0, sp = G.simSpeed ? G.simSpeed() : 1, v = span > .05 ? Math.hypot(at.x - x0, at.z - z0) / span : 0;
  const n = a.name || '', loco = LOCO_RE.test(n), st = loco ? strideOf(a) : 0, ts = a.cur ? a.cur.timeScale : 1, foot = st ? st * ts : 0;
  const mvAng = span > .05 && v > .1 ? Math.atan2(at.x - x0, at.z - z0) : null, side = mvAng == null ? 0 : Math.abs(Math.atan2(Math.sin(mvAng - a.yaw), Math.cos(mvAng - a.yaw))) * 57.3;
  let flag = '';
  if (v > .12 && !loco && !ATK_RE.test(n) && !/collapse|fall_|cheer|pickup/.test(n)) flag = 'SLIDE (no walk clip)';
  else if (v > .12 && ATK_RE.test(n)) flag = 'SLIDE (attacking while moving)';
  else if (loco && st && v > .12 && (foot / v < .6 || foot / v > 1.7)) flag = foot < v ? 'SKATE (feet too slow)' : 'FEET TOO FAST';
  else if (loco && v < .03 && h.length > 3 && !/crawl/.test(n)) flag = 'WALK IN PLACE';
  else if (side > 70) flag = side > 120 ? 'MOONWALK (backwards)' : 'SIDEWAYS';
  /* 3D.175 frozen-pose check (bug A1): the flags above compare the body's speed with the clip the game ASKED for; this one looks at the
     bones themselves. A survivor on their feet whose bones have not changed for over 1 s of game time while they move or fight (3 s
     otherwise: even the idle clip breathes) is FROZEN, and the log says what the clip was really doing. */
  let fz = null; { const sk = a.skin[0] && a.skin[0].skeleton; if (sk) { let sig = 0; for (let i = 0; i < sk.bones.length; i++) { const q = sk.bones[i].quaternion; sig += (q.x * 1.31 + q.y * 2.17 + q.z * 3.53 + q.w * 5.11) * (1 + (i % 7)); }
    if (a.fzSig === undefined || Math.abs(sig - a.fzSig) > 1e-6) { a.fzSig = sig; a.fzT = a.trkT; }
    const still = a.trkT - a.fzT, busy = v > .12 || s.mode === 'attack' || s.mode === 'recover' || s.mode === 'chase', down = s.mode === 'down' || /collapse|crawl_die|fall_/.test(n);
    if (!down && a.o.visible && still > (busy ? 1 : 3)) { const c = a.cur; flag = 'FROZEN (bones not moving)';
      fz = { still: +still.toFixed(1), ctime: c ? +c.time.toFixed(2) : null, cw: c ? +c.getEffectiveWeight().toFixed(2) : null, cen: c ? c.enabled : null, cpaused: c ? c.paused : null, crun: c ? c.isRunning() : null, acc: +(+a.acc).toFixed(3), mt: Math.round(a.mixer.time || 0), live: Object.keys(a.acts).filter((k) => a.acts[k].isRunning()).join(',') }; } } }
  let sim = ''; try { const r = G.humanAnim(s, G.facing(s)); sim = Array.isArray(r) ? r[0] : r; } catch (e) { /* */ }
  const row = { name: s.name, job: s.job, mode: s.mode, why: (s.why || '').slice(0, 40), clip: n, sim, v: +v.toFixed(2), foot: +foot.toFixed(2), ts: +ts.toFixed(2), moving: s.moving, flag, fps: Math.round(window.ZH3D.fps || 0), speed: sp, wpn: a.weapon || '', ...(fz || {}) };
  TRACK.rows.set(s, row);
  if (flag) { const last = a.trkLast; if (!last || last.flag !== flag || now - last.t > 1500) { a.trkLast = { flag, t: now }; TRACK.log.push({ t: +((now - TRACK.t0) / 1000).toFixed(1), ...row }); if (TRACK.log.length > 400) TRACK.log.shift(); } }
}
function trackPanel(on) {   /* 3D.58 the live tracker panel (Settings > Animation tracker) */
  TRACK.on = !!on; let el = document.getElementById('trkPanel'); if (!on) { if (el) el.remove(); clearInterval(TRACK.iv); return; }
  if (!el) { el = document.createElement('div'); el.id = 'trkPanel'; el.style.cssText = 'position:fixed;left:6px;top:calc(env(safe-area-inset-top) + 64px);z-index:60;background:rgba(20,16,12,.86);color:#f3ead8;font:11px/1.35 ui-monospace,Menlo,monospace;padding:6px 8px;border-radius:8px;max-width:min(94vw,430px);pointer-events:auto';
    el.innerHTML = '<div style="display:flex;gap:6px;align-items:center;margin-bottom:4px"><b>Animation tracker</b><span id="trkN" style="opacity:.7"></span><span style="flex:1"></span><button id="trkCopy" style="font:inherit;padding:2px 8px;border-radius:6px;border:0">Copy log</button><button id="trkClr" style="font:inherit;padding:2px 8px;border-radius:6px;border:0">Clear</button></div><div id="trkRows" style="white-space:pre;overflow-x:auto"></div>'; document.body.appendChild(el);
    el.querySelector('#trkClr').onclick = () => { TRACK.log.length = 0; };
    el.querySelector('#trkCopy').onclick = () => { const txt = 'Zombie Haven animation log (build ' + ((window.ZH && ZH.BUILD_TAG) || document.title) + ', ' + new Date().toISOString() + ', ' + navigator.userAgent + ')\n' + TRACK.log.map((e) => JSON.stringify(e)).join('\n'); const done = () => { const b = el.querySelector('#trkCopy'); b.textContent = 'Copied ' + TRACK.log.length; setTimeout(() => (b.textContent = 'Copy log'), 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => fallback()); else fallback();
      function fallback() { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;inset:10%;z-index:99;font-size:10px'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { /* */ } ta.onblur = () => ta.remove(); } };
    el.querySelector('#trkRows').onclick = (ev) => { const r = ev.target.closest('[data-n]'); if (!r) return; const s = G.S.sv.find((q) => q.name === r.dataset.n); if (s && s.w && window.ZH && ZH.centerOn) ZH.centerOn(s.w.x, s.w.y); };
  }
  const esc = (t) => String(t).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
  clearInterval(TRACK.iv); TRACK.iv = setInterval(() => { const rows = el.querySelector('#trkRows'); if (!rows) return; el.querySelector('#trkN').textContent = TRACK.log.length + ' flagged · ' + Math.round(window.ZH3D.fps || 0) + ' fps';
    rows.innerHTML = G.S.sv.map((s) => { const r = TRACK.rows.get(s); if (!r) return ''; return `<div data-n="${esc(s.name)}" style="cursor:pointer;${r.flag ? 'color:#ff8a7a' : ''}">${esc(s.name.split(' ')[0]).padEnd(7)} ${esc(r.mode).padEnd(10).slice(0, 10)} ${esc(r.clip).padEnd(15).slice(0, 15)} body ${r.v.toFixed(2)} feet ${r.foot.toFixed(2)}${r.flag ? ' ⚠ ' + esc(r.flag) : ''}</div>`; }).join('') || 'Nobody visible'; }, 250);
}
const CLIP_SFX = { work_chop: [.55, 'chop'], work_hammer: [.45, 'hammer'] };


// ---------------------------------------------------------------- comic ink (V3D.19): bold, even outlines like a graphic novel
// Two passes: the scene (colour + depth) and a normals pass (same scene, MeshNormalMaterial). A full-screen shader then inks
// (1) depth jumps: every silhouette against what is behind it, and (2) normal breaks: roof/wall corners, box edges, folds.
// Lines are a fixed width on screen (no wobble), dark cocoa, and fade a little with distance so far crowds stay readable.
// The old inverted-hull outlines are hidden while ink is on, so edges are not doubled. Toggle: the pen button, ?ink=0/1.
let inkRT = null, nrmRT = null;
const inkCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), inkScene = new THREE.Scene();
const nrmMat = new THREE.MeshNormalMaterial();
/* 3D.157 people and walkers (the skinned models) mark themselves in the alpha of the normals pass and get no crease lines, only the outline:
   gear sits tight on the body and its pieces cut through the skin, and every cut drew a short ink stroke (the speckle "noise" on armour) */
nrmMat.onBeforeCompile = (sh) => {   /* USE_SKINNING is only defined in the vertex shader, so pass the flag on */
  sh.vertexShader = 'varying float vSk; attribute float lieSk;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_SKINNING\nvSk = 1.;\n#else\nvSk = lieSk;\n#endif\n');
  sh.fragmentShader = 'varying float vSk;\n' + sh.fragmentShader.replace(/}\s*$/, 'gl_FragColor.a = 1. - .5 * vSk;\n}'); };
const inkMat = new THREE.ShaderMaterial({
  uniforms: { tCol: { value: null }, tDep: { value: null }, tNrm: { value: null }, tAll: { value: null }, px: { value: new THREE.Vector2() }, near: { value: .1 }, far: { value: 400 },
    r: { value: 1.5 }, dJump: { value: .14 }, nBreak: { value: .5 }, slope: { value: .1 }, strength: { value: .95 }, ink: { value: new THREE.Color(0x22160f) }, uGlow: GLOW },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  /* 24 Dec, art review (owner: "All of them"). The line's strength is the share of an 8-point ring that lies on a nearer thing, so it fades over a pixel
     (it was on or off, which left little steps along every slanted edge). Points are read in opposite pairs: on a slope one side is as much nearer as the
     other is farther, and that part is taken off, so sloping ground is never taken for an edge. In the normals pass alpha 1 = things, .5 = people and
     zombies, .25 = leaves. Inside corners get a thinner, lighter line; people the full dark one; lines on other things take some of their colour. */
  fragmentShader: `uniform sampler2D tCol, tDep, tNrm, tAll; uniform vec2 px; uniform float near, far, r, dJump, nBreak, slope, strength, uGlow; uniform vec3 ink; varying vec2 vUv;
    float D(vec2 u){ return near + texture2D(tDep, u).x * (far - near); }
    float person(float a){ return step(.35, a) * step(a, .75); }
    float outer = 0., inner = 0., byP = 0., nq = 0.;
    void tap(vec4 t, float q, float back, vec3 n0, float thing, float leaf0){   // q: how much farther than here this point is; back: the same for the opposite point
      vec3 n = t.xyz * 2. - 1.; float solid = step(.5, length(n)), leaf = step(t.a, .35), jump = -q - clamp(back, 0., slope);
      float hit = smoothstep(dJump, dJump * 1.8, jump) * solid * (1. - leaf0 * leaf); outer += hit; nq = min(nq, q);
      inner += smoothstep(nBreak, nBreak * 1.6, 1. - dot(n0, n)) * step(abs(q), .6) * solid * thing;
      byP = max(byP, step(.01, hit) * person(t.a)); }
    void main(){
      float c = D(vUv); vec4 t0 = texture2D(tNrm, vUv), col = texture2D(tCol, vUv); vec3 n0 = t0.xyz * 2. - 1.;
      float solid0 = step(.5, length(n0)), thing = solid0 * step(.75, t0.a), leaf0 = solid0 * step(t0.a, .35), isP = solid0 * person(t0.a);
      for (int i = 0; i < 4; i++) { float a = float(i) * .785398 + .2; vec2 o = vec2(cos(a), sin(a)) * r * 1.08 * px;
        float q1 = D(vUv + o) - c, q2 = D(vUv - o) - c;
        tap(texture2D(tNrm, vUv + o), q1, q2, n0, thing, leaf0); tap(texture2D(tNrm, vUv - o), q2, q1, n0, thing, leaf0); }
      byP = max(byP, isP);
      float e = max(smoothstep(.03, .27, outer / 8.) * mix(.86, 1., byP), smoothstep(.06, .4, inner / 8.) * .6);
      float hid = c - (near + texture2D(tAll, vUv).x * (far - near));   /* tAll: depth of everything, also what is not inked. A stronghold wall in front hides lines and light on what is behind it */
      e *= 1. - smoothstep(.4, .7, hid + nq);
      vec3 g = col.rgb, W = vec3(.3, .59, .11); vec3 line = mix(g * .22, ink, max(byP, .45));
      if (isP > .5 && hid < .4) {
        float L = dot(g, W), rim = pow(clamp(1. - n0.z, 0., 1.), 1.6) * smoothstep(-.1, .8, dot(normalize(n0.xy + 1e-4), vec2(-.543, .840)));
        g = mix(vec3(L), g, 1.04) * mix(1.16, 1.32, uGlow) + .01 + rim * mix(vec3(.22, .19, .14), vec3(.18, .24, .36), uGlow) * (.45 + L); }
      { vec3 g0 = g; float sh = 1. - smoothstep(.0, .22, dot(g, W)), hl = smoothstep(.5, .95, dot(g, W)); g *= mix(vec3(1.05, 1.02, .98), vec3(.86, .97, 1.2), sh);   /* cool shade, warm light, a little more contrast */
        vec3 k = min(g, 1.); g = mix(g, k * k * (3. - 2. * k) * 1.05, .18) * 1.06; g = mix(g, g0 * vec3(.84, .88, .95), hl); }   /* near white (snow) stays cool and keeps its soft shapes */
      gl_FragColor = vec4(mix(g, line, e * strength), 1.);
      #include <colorspace_fragment>
    }`,
  depthTest: false, depthWrite: false,
});
inkScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), inkMat));
const _db = new THREE.Vector2();
let hullsShown = true, nrmSkip = [], nrmSkipT = 0;
function showHulls(v, force) { if (hullsShown === v && !force) return; hullsShown = v; scene.traverse((o) => { if (o.userData.hull) o.visible = v; }); }
function nrmSkipList() {   LOD.geos.clear();   // things that must not go into the normals pass: sprites, particles, lines, see-through and cut-out leaves
  const l = []; scene.traverse((o) => { if (!o.visible) return; if (o.isSkinnedMesh) lodSee(o); const m = o.material; if (o.userData.noInk || o.isSprite || o.isPoints || o.isLine || (m && (m.transparent || m.alphaTest > 0 || (Array.isArray(m) && m.some((x) => x.transparent))))) l.push(o); }); return l;
}
/* speed study: a horde is mostly off the screen, and three.js still re-derived every off-screen walker's ~100 bone and part matrices each pass
   (its outfit parts are never culled, so they were drawn too). For the frame's render only, a walker whose whole body (it reaches at most
   1.03 x its size from its middle, measured on every model) lies wholly outside the camera's view is hidden: nothing of it could reach a
   pixel. Not on a frame that redraws the shadow map (an off-screen body can throw a shadow into view). Its pose is recomputed from its
   bones the first time it is back in view, as for any part that turns visible. */
const offHid = [], _ofr = new THREE.Frustum(), _osph = new THREE.Sphere(new THREE.Vector3(), 1), _opm = new THREE.Matrix4();
function hideOff() {
  offHid.length = 0; if (!SPEED.on || renderer.shadowMap.needsUpdate) return;   /* people too since 24 Dec: their beam, shadow and cart are things of their own and stay */
  cam.updateMatrixWorld(); _ofr.setFromProjectionMatrix(_opm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (const set of [zeds, people]) for (const a of set.values()) { const o = a.o; if (!o.visible || o.parent !== scene) continue; const s = Math.max(o.scale.x, o.scale.y, o.scale.z); _osph.center.set(o.position.x, o.position.y + s, o.position.z); _osph.radius = 1.6 * s + .3; if (!_ofr.intersectsSphere(_osph)) { o.visible = false; offHid.push(o); } }
}
/* FEWER FACES AT NORMAL ZOOM (speed on phones, 24 Dec). A survivor is 39,000 triangles, an outfit or a head 16,000, a zombie 20,000, and at normal zoom each stands
   some 50 pixels tall. While the town is drawn, every body uses a shorter list of the same model's triangles, one that moves no edge by more than a fifth of a
   screen pixel at the present zoom (meshoptimizer's simplifier; the points, bones and picture are the model's own). Zoomed in, the full model is back. Pictures
   (portraits, items, cards) always use the full model: the short list is only in place between lodOn and lodOff. ?lod=0 turns it off. */
const LOD = { S: null, on: SPEED.on && !/[?&]lod=0/.test(location.search), ERR: [.0045, .0018], PX: .2, geos: new Set(), used: [] };
if (LOD.on) import('three/addons/libs/meshopt_simplifier.module.js').then(async (m) => { await m.MeshoptSimplifier.ready; if (m.MeshoptSimplifier.supported) LOD.S = m.MeshoptSimplifier; }).catch((e) => console.warn('fewer faces: off', e));
function lodSee(o) { const g = o.isSkinnedMesh && o.geometry; if (g && g.index && g.index.count > 6000 && g.attributes.normal && g.attributes.uv && !g.groups.length) { LOD.geos.add(g); if (!g.userData.lodSc) g.userData.lodSc = Math.max(1, o.matrixWorld.getMaxScaleOnAxis()); } }   /* (a boss is drawn bigger than his model) */
const lodLevel = () => { const k = (cam.top - cam.bottom) > 0 ? size[1] / (cam.top - cam.bottom) * dpr : 1e9; return LOD.ERR.findIndex((e) => e * k <= LOD.PX); };   /* 0 the shortest list, 1 the middle one, -1 the full model */
function lodOn() {
  if (!LOD.S || LOD.used.length) return; const L = lodLevel(); if (L < 0) return;
  for (const g of LOD.geos) { const l = g.userData.lod, ix = l && (l[L] || l[1]); if (ix) { LOD.used.push(g, g.index); g.index = ix; } }
}
function lodOff() { for (let i = 0; i < LOD.used.length; i += 2) LOD.used[i].index = LOD.used[i + 1]; LOD.used.length = 0; }
function lodStep() {   /* makes one list that is still missing; false when there is none */
  if (!LOD.S) return false; const L = lodLevel(); if (L < 0) return false;
  for (const g of LOD.geos) { const l = g.userData.lod || (g.userData.lod = [null, null]); if (l[L]) continue; try { l[L] = lodMake(g, LOD.ERR[L]); } catch (e) { console.warn('fewer faces', e); l[L] = g.index; } return true; }
  return false;
}
/* WORK FOR A QUIET MOMENT (speed on phones, 24 Dec): the lists above, then the pictures that People and Build show (30 faces and 55 buildings, all drawn at the
   first open, froze a phone for half a second). While the lock screen, a menu or a card stops the town, they are made one at a time. A tap always comes first: nothing
   is made until 0.7 s after the last touch, key or scroll, nor while the graphics card still has a frame to finish (reading a picture back would wait for all of it),
   and after each piece the page is left free for eight times as long as the piece took. While the town runs, only a list, and at most four a second. */
const QUIET = { t: 0, i: 0, b: 0, on: SPEED.on, keys: null, touch: -1e9, rest: 0, timer: 0, sync: null, split: false, half: null };
if (QUIET.on) for (const k of ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'wheel', 'scroll', 'keydown', 'input', 'change']) window.addEventListener(k, () => { QUIET.touch = performance.now(); }, { capture: true, passive: true });
const PROPS = ['wall:wood', 'wall:spk', 'wall:palisade', 'wall:metal', 'wall:efence', 'wall:gate', 'road', 'post', 'outpost', 'trap:decoy', 'trap:log', 'trap:spikes', 'trap:wire', 'trap:lure', 'trap:trench', 'trap:mine'];
function quietPic() {   /* one picture; false when all are there */
  const Z = window.ZH, L = G.S.sv, app = document.getElementById('app'); if (!Z || G.S.sh || G.S.cut || (app && app.classList.contains('titleMode'))) return false;   /* (not on the title: opening a town loads the page anew, and the pictures would be lost) */
  if (!(Z.OPTS && Z.OPTS.pics === false)) for (let k = 0; k < L.length; k++) { const s = L[QUIET.i++ % L.length]; if (!personHas(s)) continue; const n = portraits.size; portraitOf(s); if (QUIET.half || portraits.size > n) return true; }
  if (!QUIET.keys) QUIET.keys = PROPS.concat(Object.keys(G.DEFS).filter((k) => !G.DEFS[k].hidden));
  while (QUIET.b < QUIET.keys.length) { const k = QUIET.keys[QUIET.b++], n = bthumbs.size; if (G.DEFS[k]) buildingThumb(k); else propThumb(k); if (QUIET.half || bthumbs.size > n) return true; }
  return false;
}
const quietStill = () => !document.hidden && ((G.paused && G.paused()) || !!(window.ZH && ZH.menuPaused && ZH.menuPaused()));
function quietWork(now) {   /* after every frame */
  if (!QUIET.on) return;
  if (!quietStill()) { if (!document.hidden && now - QUIET.t >= 250) { QUIET.t = now; lodStep(); raidSoon(now); } return; }
  const gl = renderer.getContext(); if (gl.fenceSync) { if (QUIET.sync) gl.deleteSync(QUIET.sync); QUIET.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
  if (!QUIET.timer) quietLater(50);
}
function quietLater(ms) { QUIET.timer = setTimeout(quietPiece, ms); }
function quietPiece() {
  QUIET.timer = 0; if (!QUIET.on || !quietStill()) return;   /* the next frame that stands still starts it again */
  const t = performance.now(), wait = Math.max(QUIET.rest, QUIET.touch + 700) - t; if (wait > 0) { quietLater(wait); return; }
  const gl = renderer.getContext(), h = QUIET.half, sy = h ? h.sync : QUIET.sync; if (sy && gl.getSyncParameter(sy, gl.SYNC_STATUS) !== gl.SIGNALED) { quietLater(30); return; }
  let did = false; try {
    if (h) { QUIET.half = null; gl.deleteSync(h.sync); did = true; if (h.ok()) h.finish(); else QUIET.b = 0; }   /* (another picture was drawn over it: look through the list again) */
    else { QUIET.split = true; did = lodStep() || quietPic(); }
  } catch (e) { console.warn('quiet work', e); QUIET.on = false; QUIET.half = null; return; } finally { QUIET.split = false; }
  const took = performance.now() - t; QUIET.rest = performance.now() + (did ? Math.max(30, took * 8) : 1000); quietLater(QUIET.rest - performance.now());
}
function lodMake(g, err) {
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n = P.count, pos = new Float32Array(n * 3), at = new Float32Array(n * 5);
  for (let i = 0; i < n; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); at[i * 5] = N.getX(i); at[i * 5 + 1] = N.getY(i); at[i * 5 + 2] = N.getZ(i); at[i * 5 + 3] = U.getX(i); at[i * 5 + 4] = U.getY(i); }
  const ix = g.index.array, r = LOD.S.simplifyWithAttributes(ix instanceof Uint32Array ? ix : new Uint32Array(ix), pos, 3, at, 5, [.02, .02, .02, .1, .1], null, 0, err / (g.userData.lodSc || 1), ['ErrorAbsolute'])[0];
  return r.length < g.index.count * .8 ? new THREE.BufferAttribute(n < 65536 ? new Uint16Array(r) : r, 1) : g.index;
}
function showOff() { for (const o of offHid) o.visible = true; offHid.length = 0; }
function renderInk() {
  renderer.getDrawingBufferSize(_db);
  if (!inkRT || inkRT.width !== _db.x || inkRT.height !== _db.y) {
    if (inkRT) { inkRT.dispose(); nrmRT.dispose(); }
    inkRT = new THREE.WebGLRenderTarget(_db.x, _db.y, { type: THREE.HalfFloatType, samples: 4 });
    inkRT.depthTexture = new THREE.DepthTexture(_db.x, _db.y); inkRT.depthTexture.type = THREE.UnsignedIntType;
    nrmRT = new THREE.WebGLRenderTarget(_db.x, _db.y, { type: THREE.UnsignedByteType });
    nrmRT.depthTexture = new THREE.DepthTexture(_db.x, _db.y); nrmRT.depthTexture.type = THREE.UnsignedIntType;   // depth of the inkable things only
  }
  showHulls(false);
  renderer.setRenderTarget(inkRT); renderer.render(scene, cam);
  /* speed study: the later passes draw the same scene from the same camera. Pass 1 already brought every world matrix, bone texture and buffer up to
     date, so they skip the scene-wide matrix update and (same render.frame) three.js's once-a-frame skeleton and geometry uploads */
  const mwa = scene.matrixWorldAutoUpdate, rf = renderer.info.render.frame - 1; if (SPEED.on) scene.matrixWorldAutoUpdate = false;
  // normals pass: same camera, no shadows, background black
  if ((nrmSkipT -= 1) <= 0) { showHulls(false, true); for (const o of offHid) o.visible = true; nrmSkip = nrmSkipList(); for (const o of offHid) o.visible = false; nrmSkipT = 20; }   /* speed study: the list sees the hidden walkers as they are */   // new buildings and actors appear all the time
  const bg = scene.background, fog = scene.fog, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(), su = renderer.shadowMap.needsUpdate; scene.background = null; scene.fog = null; renderer.shadowMap.needsUpdate = false;
  for (const o of nrmSkip) o.visible = false;
  scene.overrideMaterial = nrmMat; renderer.setRenderTarget(nrmRT); renderer.setClearColor(0x000000, 1); renderer.clear(); if (SPEED.on) renderer.info.render.frame = rf; renderer.render(scene, cam);
  scene.overrideMaterial = null;
  scene.matrixWorldAutoUpdate = mwa;   // the look study's card pass below shows things pass 2 hid: it keeps the full update
  {   /* then, with materials of their own: the leaves, and a stronghold's walls (the same holes as in the picture) */
    const sw = [], own = (o, m) => { sw.push([o, o.material]); o.material = m; o.visible = true; o.layers.enable(5); };
    for (const o of nrmSkip) if (LOOK2 && o.userData.cardNrm) own(o, o.userData.cardNrm); else if (o.userData.shWall && o.parent) own(o, wallNrm());
    if (sw.length) { cam.layers.set(5); renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = true; cam.layers.set(0); for (const [o, m] of sw) o.material = m; } }
  for (const o of nrmSkip) o.visible = true;
  scene.background = bg; scene.fog = fog; renderer.setClearColor(cc, ca); renderer.shadowMap.needsUpdate = su;
  renderer.setRenderTarget(null);
  const u = inkMat.uniforms, ppu = (G.BASE_TW / 2 * G.cam.z) / (T / SQ2);   // CSS px per world unit
  u.tCol.value = inkRT.texture; u.tDep.value = nrmRT.depthTexture; u.tAll.value = inkRT.depthTexture; u.tNrm.value = nrmRT.texture; u.px.value.set(1 / _db.x, 1 / _db.y);
  u.near.value = cam.near; u.far.value = cam.far; u.r.value = Math.max(1.2, Math.min(3, ppu * .018)) * dpr; { const thin = G.thinInk && G.thinInk(); if (thin) u.r.value *= .5; u.strength.value = thin ? .75 : .95; } u.slope.value = 2.6 * u.r.value / dpr / ppu;   /* the steepest ground's rise in depth across the ring (the camera looks down 30 degrees: 1.7 a unit on the flat) */   /* owner 23 Dec: Settings → Thinner outlines (half as thick, a little lighter) */
  renderer.render(inkScene, inkCam); drawFx(inkRT.depthTexture);
}
function inkButton() {
  const bar = document.getElementById('bottom'); if (!bar || document.getElementById('btnInk')) return;
  const b = document.createElement('button'); b.className = 'bb frame out'; b.id = 'btnInk'; b.title = 'Ink outlines'; b.textContent = '✒️';
  const paint = () => { b.style.opacity = INK ? '1' : '.45'; }; paint();
  b.onclick = () => { INK = !INK; paint(); try { localStorage.setItem('zh3d_ink', INK ? '1' : '0'); } catch (e) {} };
  const before = document.getElementById('btnCenter'); bar.insertBefore(b, before ? before.nextSibling : null);
}

// ---------------------------------------------------------------- frame
let ready = false, lastT = 0, frames = 0, fpsT = 0;


/* 3D.109 vehicles: low-detail toon models (Hand Cart, Pickup Truck, Armored Van). Parked in their Garage, or driving the
   road between the Garage and the highway when a trip leaves or comes home. Never placed on top of a building. */
const VEHM = {};
function vehModel(k) {
  if (VEHM[k]) return VEHM[k].clone(); const P = new Parts(), g = new THREE.Group(), wheel = (x, z, r = .2) => P.put(cyl(r, r, .14, 12), '#26262a', M4(x, r, z, 0, Math.PI / 2, 0)).put(cyl(r * .45, r * .45, .15, 8), '#9aa0a6', M4(x, r, z, 0, Math.PI / 2, 0));
  if (k === 'cart') { P.put(box(.95, .1, .6), '#b07a44', M4(0, .42, 0)); for (const z of [-1, 1]) P.put(box(.95, .2, .05), '#c48a4e', M4(0, .55, z * .3)); for (const x of [-1, 1]) P.put(box(.05, .2, .6), '#c48a4e', M4(x * .47, .55, 0)); P.put(cyl(.03, .03, .8, 5), '#5a3b23', M4(.85, .5, -.2, 0, 0, Math.PI / 2 - .2)); P.put(cyl(.03, .03, .8, 5), '#5a3b23', M4(.85, .5, .2, 0, 0, Math.PI / 2 - .2)); for (const z of [-1, 1]) { P.put(cyl(.3, .3, .06, 12), '#6a4528', M4(-.1, .3, z * .36, 0, Math.PI / 2, 0)); P.put(cyl(.06, .06, .08, 6), '#3a2a1a', M4(-.1, .3, z * .4, 0, Math.PI / 2, 0)); } P.put(box(.3, .18, .25), '#c8a23a', M4(-.15, .56, 0)); }
  if (k === 'pickup') { const c = '#3f6e8c'; P.put(box(2.4, .26, 1.1), c, M4(0, .42, 0)); P.put(box(.95, .55, 1.04), c, M4(.38, .82, 0)); P.put(box(.5, .3, 1.06), '#2b3a44', M4(.4, .9, 0)); P.put(box(.04, .3, .9), '#2b3a44', M4(.86, .88, 0)); P.put(box(.5, .3, 1.1), c, M4(1.0, .64, 0));
    for (const z of [-1, 1]) P.put(box(1.15, .22, .06), c, M4(-.68, .66, z * .52)); P.put(box(.06, .22, 1.1), c, M4(-1.24, .66, 0)); P.put(box(.1, .14, 1.12), '#8a8f96', M4(1.25, .4, 0)); P.put(box(.1, .14, 1.12), '#8a8f96', M4(-1.25, .38, 0));
    for (const z of [-1, 1]) P.put(box(.04, .08, .16), '#f2e6a0', M4(1.27, .58, z * .38)); P.put(box(.5, .3, .4), '#a0743c', M4(-.6, .68, .15)); P.put(box(.35, .2, .3), '#6d7a4a', M4(-.85, .62, -.22)); P.put(box(.4, .14, .5), '#b5603a', M4(-.2, .72, 0, 0, 0, .1));
    for (const x of [-.75, .75]) for (const z of [-1, 1]) wheel(x, z * .55, .22); }
  if (k === 'van') { const c = '#7a8556', pl = '#55606b'; P.put(box(2.5, .95, 1.2), c, M4(-.1, .78, 0)); P.put(box(.55, .7, 1.16), c, M4(1.35, .62, 0)); P.put(box(.04, .26, 1.0), '#2b3a44', M4(1.63, .86, 0)); P.put(box(.12, .32, 1.1), pl, M4(1.66, .44, 0));
    for (let i = 0; i < 5; i++) P.put(box(.05, .32, 1.12), '#3a4048', M4(1.73, .44, -.45 + i * .225)); for (const z of [-1, 1]) { P.put(box(2.2, .5, .06), pl, M4(-.15, .72, z * .62)); P.put(box(.5, .1, .065), '#1e2024', M4(.45, 1.02, z * .63)); } P.put(box(2.4, .08, 1.1), pl, M4(-.1, 1.29, 0));
    P.put(box(.6, .12, .5), '#3a4048', M4(-.5, 1.38, 0)); for (const z of [-1, 1]) P.put(box(.04, .08, .16), '#f2e6a0', M4(1.64, .66, z * .42)); for (const x of [-.85, .95]) for (const z of [-1, 1]) wheel(x, z * .6, .25); }
  if (k === 'gwtruck') {   /* 3D.288 (owner, W228 C): Greenwater's farm stake truck, barrels of the Old Brine, one big horn on a pole, an orange light bar */
    const gw = '#5f9a3c', wood = '#8a6a44'; P.put(box(2.6, .22, 1.2), '#5a4a36', M4(-.1, .48, 0)); P.put(box(.85, .7, 1.12), gw, M4(.95, .82, 0)); P.put(box(.45, .28, 1.14), '#2b3a44', M4(.98, .95, 0)); P.put(box(.38, .35, 1.0), gw, M4(1.45, .62, 0)); P.put(box(.1, .16, 1.04), '#8a8f96', M4(1.66, .45, 0));
    for (const z of [-1, 1]) { for (let i = 0; i < 5; i++) P.put(box(.06, .5, .05), wood, M4(-1.3 + i * .4, .95, z * .58)); P.put(box(1.7, .06, .05), wood, M4(-.5, 1.05, z * .58)); P.put(box(.04, .08, .14), '#f2e6a0', M4(1.67, .66, z * .36)); }
    for (const [x, z] of [[-1.0, -.28], [-1.0, .28], [-.45, -.28], [-.45, .28]]) P.put(cyl(.2, .2, .5, 10), '#7a5a34', M4(x, .95, z)); P.put(box(.6, .08, .5), '#d9d4c4', M4(.1, .62, 0));
    P.put(cyl(.04, .04, .9, 6), '#777777', M4(.7, 1.6, 0)); P.put(new THREE.ConeGeometry(.16, .4, 10, 1, true), '#c9c9c9', M4(.95, 2.05, 0, 0, 0, -Math.PI / 2)); P.put(box(.22, .1, .8), '#ff9a2a', M4(.95, 1.22, 0));
    for (const x of [-.9, .95]) for (const z of [-1, 1]) wheel(x, z * .6, .26); }
  P.build(g, .026); VEHM[k] = g; return g.clone();
}
const vehShown = new Map();
/* W313 (Story build chat, 13 Dec; step 3b of 22-STORY-TEXTS.md): the opening's props, shown only while the scene plays (G.S.cut.props, tile
   places set by the scene). The overturned Route 9 truck is the game's Armored Van model tipped on its side, made bigger, with five crates
   spilled beside it; the farm's old barn is the barn of the stronghold maps, with a pair of boots by its door. Stand-ins until real models. */
let openG = null;
function syncOpening() {
  const P0 = G.S.cut && G.S.cut.props, key = P0 ? Object.keys(P0).sort().map((k) => k + (P0[k] && P0[k].lit ? '*' : '')).join(',') : '';
  if (!P0) { if (openG) { scene.remove(openG); openG = null; } return; }
  if (openG && openG.userData.key === key) { const t = performance.now() / 1000; for (const f of openG.userData.fl || []) { const k = .8 + .25 * Math.sin(t * 9 + f.ph) + .12 * Math.sin(t * 23 + f.ph * 2); if (f.m.isSprite || f.flame) f.m.scale.set(f.s * .6 * k, f.s * k, 1); else f.m.material.opacity = f.o * (.8 + .2 * k); } return; }   /* W321: the props are rebuilt when a scene adds or drops one; the flames flicker */
  if (openG) { scene.remove(openG); openG = null; }
  nrmSkipT = 0;   /* W326: the new fire is left out of the ink pass at once (it had a drawn box round it for its first frames) */
  openG = new THREE.Group(); openG.name = 'opening'; openG.userData.key = key; openG.userData.fl = []; scene.add(openG); const Q = new Parts();
  const flame = (x, z, s, glowR, y0 = 0) => { if (NEWFIRE) { openG.add(fire2(x, y0 - .05, z, s * 1.35)); }
    const m = new THREE.Mesh(new THREE.ConeGeometry(.5, 1.4, 7), new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: .92 })); m.position.set(x, y0 + s * .7, z); m.scale.set(s * .6, s, s * .6); m.renderOrder = 3; m.visible = !NEWFIRE; openG.add(m); openG.userData.fl.push({ m, ph: x * 3 + z, s, flame: 1 });
    if (!window.__glowTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,150,60,1)'); gr.addColorStop(.45, 'rgba(255,110,30,.4)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); window.__glowTex = new THREE.CanvasTexture(cv); }
    const pool = new THREE.Mesh(new THREE.CircleGeometry(glowR * 1.3, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: window.__glowTex, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); pool.position.set(x, .06, z); pool.renderOrder = 2; openG.add(pool); openG.userData.fl.push({ m: pool, ph: z * 5, s: 1, o: .5 }); };
  const ring = (X, Z) => { const R = new Parts();
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; R.put(dode(.17, 0), i % 2 ? '#8c8478' : '#7a7368', M4(X + Math.cos(a) * .55, .1, Z + Math.sin(a) * .55, a)); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI + .3; R.put(cyl(.06, .07, .6, 6), '#5a3b23', M4(X + Math.cos(a) * .06, .2, Z + Math.sin(a) * .06, a, 0, .9)); } R.put(new THREE.CircleGeometry(.45, 12).rotateX(-Math.PI / 2), '#2a201a', M4(X, .02, Z)); R.build(openG, .02); };
  if (P0.camp) { const c = P0.camp, X = (dx) => (c.x + dx) * T, Z = (dz) => (c.y + dz) * T, AX = ZH.SH_AX, AY = ZH.SH_AY;   /* W321 Act 2: the highway camp, from the game's own pieces: the town's canvas tents, the maps' car wrecks and the strongholds' drums, crates, tyres and sandbags, the town's wood fence and the razor wire */
    const D = [], at = (dx, dz) => ({ x: c.x + dx - AX - .5, y: c.y + dz - AY - .5 });   /* a deco piece sits where its centre is (tile units from the camp's middle) */
    const car = (dx, dz, r, col, k = 'car') => D.push({ k, ...at(dx, dz), r, col, wreck: 1 });
    car(-3.6, -.7, .02, '#7d3b34'); car(-1.7, 0.9, .45, '#4a6a82'); car(1.8, -1.3, .98, '#9a8a58'); car(4.6, -.6, .03, '#58665a'); car(-5.8, .4, .5, '#6a5a7a'); car(6.8, 1.4, .52, '#8a8a8e');
    D.push({ k: 'jeep', ...at(-.4, 6.2), r: .08 }, { k: 'bus', ...at(5.0, -3.4), r: .0, col: '#8a8a7a' });
    for (const [dx, dz, r] of [[-1.7, 1.9, .1], [-1.1, 2.2, .25], [3.4, 1.6, .05]]) D.push({ k: 'crate', ...at(dx, dz), r });
    D.push({ k: 'crate', ...at(-1.35, 1.95), r: .2 }, { k: 'sandbags', ...at(3.2, 5.6), r: 0 }, { k: 'tyres', ...at(-4.6, 4.8), r: .1 }, { k: 'tyres', ...at(5.6, 3.9), r: .3 }, { k: 'razor', ...at(8.7, 5.0), r: .25, n: 3 }, { k: 'lamp', ...at(-3.0, 1.2), r: 0 });
    openG.add(shLookGroup({ camp: true, plan: { deco: D, look: { mess: 0 } } }));
    for (const [dx, dz, rot, w, h] of [[-3.2, 2.7, 0, 2, 2], [-5.2, 3.9, 1, 2, 2], [3.5, 3.5, 0, 2, 2], [5.9, 2.6, 3, 2, 2], [2.0, 4.6, 1, 2, 2]]) { const tx = Math.round(c.x + dx - w / 2), ty = Math.round(c.y + dz - h / 2); openG.add(makeBuilding({ type: 'tent', x: tx, y: ty, w, h, rot })); }
    const FP = new Parts(), wl = new Set(), tiles = [];   /* the town's wood fence: the east side (open where the dead come through) and the south side */
    for (let y = 1; y <= 9; y++) tiles.push([40, y, y === 3 || y === 4]); for (let x = 25; x <= 39; x++) tiles.push([x, 10, false]);
    for (const [x, y] of tiles) wl.add(x + ',' + y); const has = (x, y) => wl.has(x + ',' + y);
    for (const [x, y, br] of tiles) wallPiece(FP, { x, y, type: 'wood', hp: 100, max: 100, broken: br }, has, (x + .5) * T, (y + .5) * T); FP.build(openG, .03);
    const pool = (x, z, r, o) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: window.__glowTex, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(x, .07, z); m.renderOrder = 2; openG.add(m); };
    ring(X(0), Z(0)); flame(X(0), Z(0), .8, 3.6);   /* W326: a fire on the road the four can sit round, in place of the burning drums */
    for (const [dx, dz] of [[-3.0, 1.2]]) pool(X(dx), Z(dz), 3.2, .32);   /* the lamps' light, so the tents read in the dark */
    for (const [dx, dz] of [[-3.2, 2.7], [3.5, 3.5], [5.9, 2.6]]) pool(X(dx), Z(dz), 2.4, .2); }
  if (P0.pit) { const c = P0.pit, X = c.x * T, Z = c.y * T; ring(X, Z);   /* W321 Act 4: the uncle's fire pit: a ring of stones and his last fire in it, still laid */
    if (c.lit) flame(X, Z, .8, 2.6); }
  if (P0.truck) { const t = P0.truck, cx = t.x * T, cz = t.y * T, v = vehModel('van'); v.scale.setScalar(1.5); v.rotation.order = 'YXZ'; v.rotation.set(Math.PI / 2, t.ry || 0, 0); v.position.set(cx, .62 * 1.5, cz); openG.add(v);
    const cr = [[-1.4, 1.5, .3, 0], [-.6, 2.1, -.4, 0], [.5, 1.8, .9, 0], [1.5, 2.4, .2, .7], [-2.2, 2.6, 1.1, 1.2]];
    for (const [dx, dz, r, tip] of cr) { const m = M4(cx, 0, cz, t.ry || 0).multiply(M4(dx, .28, dz, r, 0, tip ? Math.PI / 2 * (tip > 1 ? 1 : .5) : 0)); Q.put(box(.75, .55, .6), '#a0743c', m.clone()); Q.put(box(.78, .08, .62), '#5a3b23', m.multiply(M4(0, .3, 0))); } }
  if (P0.barn) { const t = P0.barn, cx = t.x * T, cz = t.y * T, ry = t.ry || 0, WHITE = '#f2ead8';
    const b = (w, h, d, col, x, y, z, r = 0, rx = 0, rz = 0) => Q.put(box(w, h, d), col, M4(cx, 0, cz, ry).multiply(M4(x, y, z, r, rx, rz)));
    b(6.6, 2.4, 4.2, '#a33a2e', 0, 1.2, 0); for (const x of [-3.3, 3.3]) { for (const z of [-2.1, 2.1]) b(.14, 2.4, .14, WHITE, x, 1.2, z); b(.1, .5, 3.2, '#a33a2e', x, 2.65, 0); b(.1, .5, 2.0, '#a33a2e', x, 3.15, 0); b(.1, .4, .9, '#a33a2e', x, 3.6, 0); b(.12, .5, .5, WHITE, x * 1.005, 2.9, 0); }
    b(7.0, .1, 2.75, '#5a4a40', 0, 3.12, -1.15, 0, -.547); b(7.0, .1, 2.75, '#63524a', 0, 3.12, 1.15, 0, .547); b(7.04, .14, .2, '#4a3c34', 0, 3.86, 0); b(1.9, 1.9, .06, '#7a2a22', 0, .95, 2.12); b(2.1, .1, .08, WHITE, 0, 1.95, 2.13); for (const x of [-1.0, 1.0]) b(.1, 1.95, .08, WHITE, x, .97, 2.13); b(2.5, .08, .08, WHITE, 0, .95, 2.14, 0, 0, .78); b(2.5, .08, .08, WHITE, 0, .95, 2.14, 0, 0, -.78); for (const x of [-2.3, 2.3]) b(.6, .6, .06, WHITE, x, 1.4, 2.12);
    for (const s of [-1, 1]) { b(.2, .44, .2, '#6a4528', 1.3 + s * .15, .22, 2.55, .25 * s); b(.22, .14, .44, '#4a2e1c', 1.3 + s * .15, .07, 2.67, .25 * s); } }   /* the boots, just right of the door */
  Q.build(openG, .02);
}
function syncVehicles() {
  const V = G.S.veh || {}, D = G.S.drive, gs = G.world.buildings.filter((b) => b.type === 'garage' && !b.unpaid), want = new Map();
  const motors = ['van', 'pickup'].filter((k) => V[k] && !V[k].waiting), trip = G.S.trip;
  motors.forEach((k, i) => { if (D && D.k === k) return; if (trip && trip.veh === k && !trip.vehBroke) return; if (V[k].broken && trip && trip.veh === k) return; const b = gs[i]; if (b) want.set(k, { b, x: .14, z: 0, tint: V[k].restoring > 0 }); });
  if (V.cart && gs[0] && !(trip && trip.veh === 'cart')) want.set('cart', { b: gs[0], x: -.37, z: .36, cart: true });
  if (D && D.path && D.path.length > 1) { const i = Math.min(D.path.length - 2, Math.floor(D.i)), f = D.i - i, a = D.path[i], c = D.path[i + 1]; want.set(D.k, { drive: true, x: a.x + (c.x - a.x) * f, y: a.y + (c.y - a.y) * f, yaw: Math.atan2(c.y - a.y, c.x - a.x) }); }
  { const R = G.S.truck; if (R && R.path && R.path.length > 1) { const i = Math.min(R.path.length - 2, Math.floor(R.i)), f = Math.min(1, R.i - i), a = R.path[i], c = R.path[i + 1]; want.set('gwtruck', { drive: true, x: a.x + (c.x - a.x) * f, y: a.y + (c.y - a.y) * f, yaw: Math.atan2(c.y - a.y, c.x - a.x) }); } }   /* 3D.288 the rescue truck */
  for (const [k, m] of vehShown) if (!want.has(k)) { scene.remove(m); vehShown.delete(k); }
  for (const [k, o] of want) { let m = vehShown.get(k); if (!m) { m = vehModel(k); scene.add(m); vehShown.set(k, m); }
    if (o.drive) { m.position.set(o.x * T, 0, o.y * T); m.rotation.y = -o.yaw; continue; }
    const b = o.b, r = ((b.rot | 0) & 3) * Math.PI / 2, odd = r % Math.PI !== 0, w = (odd ? b.h : b.w) * T, d = (odd ? b.w : b.h) * T, lx = o.x * w, lz = o.z * d;
    m.position.set((b.x + b.w / 2) * T + Math.cos(r) * lx + Math.sin(r) * lz, 0, (b.y + b.h / 2) * T - Math.sin(r) * lx + Math.cos(r) * lz); m.rotation.y = r + (o.cart ? Math.PI / 2 : 0); m.scale.setScalar(o.cart ? 1.05 : .92);
    if (o.tint !== m.userData.tint) { m.userData.tint = o.tint; m.traverse((n) => { if (n.isMesh && !n.userData.hull && n.material.color) { if (!n.userData.c0) n.userData.c0 = n.material.color.clone(); n.material = n.material.clone(); n.material.color.copy(n.userData.c0); if (o.tint) n.material.color.lerp(new THREE.Color('#9a9488'), .6); } }); } }
}
/* 3D.169 (play-test crashes, "Target crashed" on day 14-15): fight maps, walls, posts, traps and buildings were taken out of the scene
   but never freed, so every stronghold left ~70 geometries behind and every camp raid ~200. freeTree frees what the scene no longer
   uses; three.js re-uploads anything freed if it is ever drawn again, so shared pieces stay safe. */
function freeTree(root) {
  if (!root) return; const geos = new Set(), mats = new Set(), texs = new Set(), insts = [];
  const matOf = (m) => { if (!m) return; for (const x of Array.isArray(m) ? m : [m]) { mats.add(x); for (const k in x) { const v = x[k]; if (v && v.isTexture) texs.add(v); } } };
  root.traverse((o) => { if (o.geometry) geos.add(o.geometry); matOf(o.material); matOf(o.customDepthMaterial); if (o.isInstancedMesh) insts.push(o); });
  if (!geos.size && !mats.size) return;
  scene.traverse((o) => { if (o.geometry) geos.delete(o.geometry); for (const m of [].concat(o.material || [], o.customDepthMaterial || [])) { mats.delete(m); for (const k in m) { const v = m[k]; if (v && v.isTexture) texs.delete(v); } } });
  for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); for (const t of texs) t.dispose(); for (const im of insts) if (im.dispose) im.dispose();
}
/* 3D.276 Strongholds chat: the things in a stronghold's rooms (B3), its floor hazards (B4) and its dark rooms (B5), drawn from the plan.
   Static things are merged per colour like the camp props; the group is rebuilt only when one of them changes (a switch worked, a crate picked up). */
const shZoneMat = {}; const shZoneM = (k) => shZoneMat[k] || (shZoneMat[k] = new THREE.MeshBasicMaterial({ color: { water: 0x3f7fb0, fire: 0xff7a2a, gas: 0x9ad24a, cold: 0xdff2ff, heat: 0xff5a3a, ice: 0xcfe8ff, shred: 0x2a2a2a }[k] || 0xffffff, transparent: true, opacity: { water: .5, fire: .18, gas: .14, cold: .09, heat: .12, ice: .35, shred: .55 }[k] || .35, depthWrite: false }));
const shDarkMat = new THREE.MeshBasicMaterial({ color: 0x05070c, transparent: true, opacity: .62, depthWrite: false });
/* 3D.311 (owner, 23 Nov: "if it's a hospital, it should look like a hospital"): a place's own look. plan.look = floor patterns and a wall band;
   plan.deco = set dressing that does nothing in the fight (drawn once with the arena; nothing here is taller than the dark slab over an unopened room, except what stands outside) */
/* 3D.314 (owner: "add some texture or colour variation for all the ground, wall etc, it looks so plain and not real"): floors and walls are no longer one flat colour.
   World-space noise: floors get soft light and dark patches, wear and a few stains; walls get grime rising from the floor and faint streaks. No texture files. */
const _surfM = {};
/* ---- the strongholds' look (owner, 24 Dec, stronghold review: "New look and new layouts"): SHP below says what each place is made of ---- */
/* the walls between the camera and a room with the squad in it drop to knee height (rooms: x0, z0, x1, z1 in world units) */
const CUT_GLSL = `uniform vec4 uCut[6]; uniform float uCutA[6]; uniform int uCutN;
bool shCut(vec3 p){ for (int i = 0; i < 6; i++) { if (i >= uCutN) break; vec4 r = uCut[i]; bool s = p.z > r.w + .3 && p.z < r.w + 2.1 && p.x > r.x - 1.04 && p.x < r.z + 1.4, e = p.x > r.z + .3 && p.x < r.z + 2.1 && p.z > r.y - 1.04 && p.z < r.w + 1.4; if ((s || e) && p.y > mix(2.8, .5, uCutA[i])) return true; } return false; }
`;
/* floors: soft dark along the walls (deeper under the far two), and a pattern by kind: 1 tiles, 2 boards, 3 slabs, 4 steel plates, 5 carpet */
const FLOOR_GLSL = `vec2 a = p - vRm.xy, b = vRm.zw - p; vec2 fw = fwidth(p);
      float pat = 0.;
      if (vKd > .5 && vKd < 1.5) { vec2 g = abs(fract(p / .8) - .5) * .8; pat = max(smoothstep(.375 - fw.x, .39, g.x), smoothstep(.375 - fw.y, .39, g.y)) * .13; diffuseColor.rgb *= .97 + .06 * sfh(floor(p / .8)); }
      else if (vKd < 2.5 && vKd > 1.5) { float row = floor(p.y / .4); vec2 g = vec2(abs(fract(p.x / 2.4 + sfh(vec2(row, 3.))) - .5) * 2.4, abs(fract(p.y / .4) - .5) * .4); pat = max(smoothstep(1.17 - fw.x, 1.19, g.x), smoothstep(.175 - fw.y, .19, g.y)) * .3; diffuseColor.rgb *= .88 + .2 * sfh(vec2(row, floor(p.x / 2.4 + sfh(vec2(row, 3.))))); }
      else if (vKd > 2.5 && vKd < 3.5) { vec2 g = abs(fract(p / 2.4) - .5) * 2.4; pat = max(smoothstep(1.17 - fw.x, 1.185, g.x), smoothstep(1.17 - fw.y, 1.185, g.y)) * .24; diffuseColor.rgb *= .94 + .1 * sfh(floor(p / 2.4)); }
      else if (vKd > 3.5 && vKd < 4.5) { vec2 g = abs(fract(p / 1.2) - .5) * 1.2; pat = max(smoothstep(.57 - fw.x, .585, g.x), smoothstep(.57 - fw.y, .585, g.y)) * .32; }
      else if (vKd > 4.5) { diffuseColor.rgb *= .93 + .12 * sfh(floor(p / 1.2)); }
      diffuseColor.rgb *= 1. - pat;
      float nearW = min(min(a.x, a.y), min(b.x, b.y)) + 1.08, farW = min(a.x, a.y) + 1.08;
      diffuseColor.rgb *= 1. - .34 * exp(-max(nearW, 0.) * 2.4) - .30 * (1. - smoothstep(.1, 1.7, farW));`;
let _wallNrm = null;
/* the walls' own normals material: the same holes as the picture; no line round the soft edge of a fade */
function wallNrm() { if (_wallNrm) return _wallNrm; const m = new THREE.MeshNormalMaterial();
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, SURF_U); sh.vertexShader = 'varying vec3 vSP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSP = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = CUT_GLSL + 'varying vec3 vSP; uniform vec3 uWho[28]; uniform int uWhoN; uniform vec3 uView;\n' + sh.fragmentShader.replace(/}\s*$/, `if (shCut(vSP)) discard; float fade = 0.; for (int i = 0; i < 28; i++) { if (i >= uWhoN) break; vec3 v = vSP - (uWho[i] + vec3(0., .55, 0.)); float al = dot(v, -uView); vec3 pr = v + uView * al; float d = length(pr * vec3(1., .75, 1.)); fade = max(fade, (1. - smoothstep(1.15, 1.45, d)) * step(.05, al) * (1. - smoothstep(5., 9., al))); }
      if (fade > .5) discard; gl_FragColor = fade > .02 ? vec4(.5, .5, .5, 1.) : vec4(gl_FragColor.rgb, 1.); }`); };
  return _wallNrm = m; }

/* 3D.315 (owner: "wall should be higher and have a fade out if a character is behind the wall so that the character can be seen"; "a little bit more gore with some blood and make it a little messy"):
   walls are see-through (a fine dot pattern, no sorting needed) where they stand between the camera and one of the squad or the dead; floors and walls carry old blood. */
const SURF_U = { uWho: { value: Array.from({ length: 28 }, () => new THREE.Vector3(0, -999, 0)) }, uWhoN: { value: 0 }, uView: { value: new THREE.Vector3(0, -1, 0) }, uGore: { value: 1 }, uCut: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, uCutA: { value: [0, 0, 0, 0, 0, 0] }, uCutN: { value: 0 } };
function surfMat(c, wall, vc) { const key = c + (wall ? '|w' : '|f') + (vc ? 'v' : ''); if (_surfM[key]) return _surfM[key]; const m = new THREE.MeshToonMaterial({ color: new THREE.Color(c), gradientMap: grad, vertexColors: !!vc }); if (wall) m.alphaTest = .01;   /* keeps the outline pass off the walls: an outline would stay where the wall has faded */
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, SURF_U); sh.vertexShader = 'varying vec3 vSP;' + (wall ? '' : ' attribute vec4 aRm; attribute float aKd; varying vec4 vRm; varying float vKd;') + '\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSP = (modelMatrix * vec4(position, 1.)).xyz;' + (wall ? '' : ' vRm = aRm; vKd = aKd;'));
    sh.fragmentShader = (wall ? CUT_GLSL : 'varying vec4 vRm; varying float vKd;\n') + 'varying vec3 vSP; uniform vec3 uWho[28]; uniform int uWhoN; uniform vec3 uView; uniform float uGore;\nfloat sfh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }\nfloat sfn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sfh(i), sfh(i + vec2(1., 0.)), f.x), mix(sfh(i + vec2(0., 1.)), sfh(i + 1.), f.x), f.y); }\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  { vec2 p = vSP.xz; float big = sfn(p * .3), mid = sfn(p * 1.6 + 4.), fine = sfn(p * 8.); vec3 BLOOD = vec3(.15, .016, .012);\n' + (wall
      ? `    if (shCut(vSP)) discard; float grime = smoothstep(.5, .02, vSP.y) * .2 + smoothstep(.55, .9, sfn(vec2((p.x + p.y) * 2.6, vSP.y * .5))) * .1; diffuseColor.rgb *= (1. - grime) * (.93 + .12 * mid);
    float along = (p.x + p.y) * 1.1, sp = smoothstep(.80, .86, sfn(vec2(along * .5, 3.7))) * smoothstep(1.25, .2, vSP.y + sfn(vec2(along * 3., 9.)) * .7);   /* a splash low on the wall */
    float drip = smoothstep(.72, .8, sfn(vec2(along * 7., 1.3))) * smoothstep(.80, .86, sfn(vec2(along * .5, 3.7))) * smoothstep(1.2, .0, vSP.y);                 /* and what ran down from it */
    diffuseColor.rgb = mix(diffuseColor.rgb, BLOOD * (.8 + .4 * fine), clamp(sp * .75 + drip * .5, 0., .85) * uGore * step(.05, vSP.y) * .8);
    float fade = 0.; for (int i = 0; i < 28; i++) { if (i >= uWhoN) break; vec3 v = vSP - (uWho[i] + vec3(0., .55, 0.)); float al = dot(v, -uView); vec3 pr = v + uView * al; float d = length(pr * vec3(1., .75, 1.)); fade = max(fade, (1. - smoothstep(1.15, 1.45, d)) * step(.05, al) * (1. - smoothstep(5., 9., al))); }
    if (fade > .02) { vec2 fc = floor(mod(gl_FragCoord.xy, 4.)); float th = (fc.x + fc.y * 4. + mod(fc.x * 3. + fc.y * 5., 4.) * 2.5) / 26.; if (fade > th + .04) discard; }`
      : `    bool rm = vRm.z > vRm.x; if (rm) { ${FLOOR_GLSL} }
    diffuseColor.rgb *= .88 + .13 * big + .08 * mid + .05 * fine; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.80, .77, .72), smoothstep(.70, .86, sfn(p * .8 + 11.)) * .55); diffuseColor.rgb *= 1. - .10 * smoothstep(.82, .95, sfn(p * 5.3 + 2.));
    if (rm) {   /* blood: a few real pools with a dried rim and some spatter, indoors only */
      float q = sfn(p * .5 + 31.) + .10 * sfn(p * 3.1) - .05, pool = smoothstep(.845, .86, q), rimb = pool * (1. - smoothstep(.87, .9, q)), spat = smoothstep(.93, .95, sfn(p * 5.5 + 17.)) * smoothstep(.68, .8, q);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.17, .014, .010), vec3(.085, .008, .007), rimb), clamp(pool * .93 + spat * .85, 0., .93) * uGore); }`) + '\n  }'); };
  m.customProgramCacheKey = () => (wall ? 'zh-surf-wall-3' : 'zh-surf-floor-3') + (vc ? 'v' : ''); return _surfM[key] = m; }
/* each frame: who the walls must not hide (the squad, and the dead the squad can see) and which way the camera looks */
function shWallFade(H) { const W = SURF_U.uWho.value; let n = 0; const put = (w) => { if (n < 28 && w) W[n++].set(w.x * T, 0, w.y * T); };
  if (H && !H.camp) { for (const s of H.units || []) if (s.hp > 0) put(s.w); const us = (H.units || []).filter((s) => s.hp > 0), near = (H.zs || []).filter((z) => z.hp > 0 && !z.hid && z.mode !== 'sleep').map((z) => [z, Math.min(...us.map((s) => Math.hypot(s.w.x - z.w.x, s.w.y - z.w.y)), 99)]).sort((a, b) => a[1] - b[1]); for (const [z] of near) put(z.w); }
  SURF_U.uWhoN.value = n; cam.getWorldDirection(SURF_U.uView.value); }
/* the ground round a stronghold: the town's own painted ground, one colour per tile (grass, or what the plan lays: paving, asphalt, gravel, dirt), and the town's tufts, bushes, pebbles, rocks and trees */
function shGroundGroup(H) { const g = new THREE.Group(), PL = H.plan || {}, LK = PL.look || {}, AX = ZH.SH_AX, AY = ZH.SH_AY, PW = PL.W || 46, PH = PL.H || 19, SP = SEASON_PAL[LK.season] || SEASON_PAL[season()], GR = SP.grass;   /* 3D.318 a seasonal place stands in its own season's ground and trees, whatever the practice page's date */
  const X0 = -24, Y0 = -22, NX = PW + 48, NY = PH + 44, tcs = new Float32Array(NX * NY * 3), kind = new Uint8Array(NX * NY), cc = new THREE.Color();
  const SURF = { paving: ['#bdb9ad', '#b6b2a6', '#c2beb2', '#b9b5a8'], asphalt: ['#5c5f63', '#585b5f', '#606367', '#55585c'], gravel: ['#a59f8e', '#9d9786', '#aba594', '#a19b8a'], ash: ['#5f574e', '#59514a', '#655d54', '#544d46'], snow: ['#eef3f6', '#e8eef2', '#f2f6f8', '#e4ebf0'], dirt: ['#b08a52', '#ad874f', '#b38d55', '#a9854d'], mud: ['#7d6a4c', '#766446', '#836f50', '#70603f'], concrete: ['#a8a8a2', '#a2a29c', '#aeaea8', '#9e9e98'] };
  const rects = LK.ground || [], surfAt = (x, y) => { let k = ''; for (const q of rects) if (x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h) k = q.k; return k; };
  const kid = Object.keys(SURF), near = (x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (surfAt(x + dx, y + dy)) return true; return false; };
  for (let y = Y0; y < Y0 + NY; y++) for (let x = X0; x < X0 + NX; x++) { const r = hash(x + 911, y + 377), k = surfAt(x, y), i = (y - Y0) * NX + (x - X0);
    cc.set(k ? SURF[k][(r * 4) | 0] : near(x, y) && r < .5 ? SURF.dirt[(r * 8) | 0] : hash(x * 3 + 7, y * 5 + 1) < .035 ? SURF.dirt[(r * 4) | 0] : GR[(r * 6) | 0]); kind[i] = k ? kid.indexOf(k) + 1 : 0; tcs[i * 3] = cc.r; tcs[i * 3 + 1] = cc.g; tcs[i * 3 + 2] = cc.b; }
  const corner = (x, y) => { let r = 0, gg = 0, bb = 0, n = 0; for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const xx = x + dx - X0, yy = y + dy - Y0; if (xx < 0 || yy < 0 || xx >= NX || yy >= NY) continue; const i = (yy * NX + xx) * 3; r += tcs[i]; gg += tcs[i + 1]; bb += tcs[i + 2]; n++; } return [r / n, gg / n, bb / n]; };
  const pos = [], col = [], nrm = []; for (let y = Y0; y < Y0 + NY; y++) for (let x = X0; x < X0 + NX; x++) { const hard = kind[(y - Y0) * NX + (x - X0)], i3 = ((y - Y0) * NX + (x - X0)) * 3; for (const [dx, dz] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) { pos.push((AX + x + dx) * T, -.02, (AY + y + dz) * T); col.push(...corner(x + dx, y + dz));   /* blended at the corners, hard ground too: one flat colour a tile read as a chequerboard */ nrm.push(0, 1, 0); } }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  const gm = new THREE.Mesh(gg, groundMat()); gm.receiveShadow = true; gm.renderOrder = 2; g.add(gm);   /* drawn last: the ground is the dearest thing to shade and most of it lies under the building */
  const at = (x, y, a, b) => [(AX + x + a) * T, (AY + y + b) * T], clear = LK.clear || [], inClear = (x, y) => clear.some((q) => x >= q.x - 1 && x < q.x + q.w + 1 && y >= q.y - 1 && y < q.y + q.h + 1), ed = (x, y) => Math.max(0, -3 - x, x - (PW + 2), -3 - y, y - (PH + 2));
  const tufts = [], bushes = [], pebbles = [], pines = [], rounds = [], rocks = [];
  for (let y = Y0 + 1; y < Y0 + NY - 1; y++) for (let x = X0 + 1; x < X0 + NX - 1; x++) { const hard = kind[(y - Y0) * NX + (x - X0)], e = ed(x, y), h1 = hash(x * 13 + 5, y * 7 + 2), h2 = hash(x * 3 + 11, y * 17 + 4), h3 = hash(x * 29 + 1, y * 11 + 9);
    if (x >= -1 && y >= -1 && x <= PW && y <= PH) continue;   /* under the building: nothing grows through the floors */
    const SNOW = kid.indexOf('snow') + 1; if (hard === SNOW) { if (inClear(x, y)) continue; const r = hash(x * 7 + 3, y * 5 + 1); if (e >= ((y > PH + 2 || x > PW + 2) ? 8 : 2) && r < Math.min(.4, .015 + (e - 1) * .04)) pines.push([...at(x, y, hash(x, y + 9), hash(x + 9, y)), (.75 + hash(x, y * 3) * .6) * 1.35, hash(x, y * 3)]); else if (r > .985) rocks.push([...at(x, y, .5, .5), 1.2 + h1 * .5, h2]); continue; }   /* snow: pines and rocks, no grass */
    if (hard) { if (h3 < .05) pebbles.push([...at(x, y, .15 + .7 * h2, .15 + .7 * h1), 1.2 + h1, h2]); if (hard !== 2 && h1 < .05) tufts.push([...at(x, y, .2 + .6 * h2, .2 + .6 * h3), 1.0 + h2 * .6, h3]); continue; }   /* weeds in the cracks */
    if (inClear(x, y)) { if (h1 < .3) tufts.push([...at(x, y, .1 + .8 * h2, .1 + .8 * h3), 1.1 + h2 * .9, h3]); continue; }
    if (e >= ((y > PH + 2 || x > PW + 2) ? 8 : 2)) { const r = hash(x * 7 + 3, y * 5 + 1); if (r < Math.min(.5, .015 + (e - 1) * .05))   /* none close on the camera's side: they would stand in front of the rooms */ { const q = hash(x, y * 3); (q < .5 ? pines : rounds).push([...at(x, y, hash(x, y + 9), hash(x + 9, y)), (.75 + q * .6) * 1.35, q]); continue; } if (r > .985) { rocks.push([...at(x, y, .5, .5), 1.2 + h1 * .5, h2]); continue; } }
    const nt = h1 < .5 ? 2 : h1 < .85 ? 1 : 0; for (let k = 0; k < nt; k++) { const a = hash(x + k * 31, y - k * 7), b = hash(x - k * 5, y + k * 19); tufts.push([...at(x, y, .1 + .8 * a, .1 + .8 * b), 1.1 + a * .9, b]); }
    if (h2 < .09) bushes.push([...at(x, y, .2 + .6 * h3, .2 + .6 * h1), 1 + h2 * 6, h3]); if (h3 < .12) pebbles.push([...at(x, y, .15 + .7 * h2, .15 + .7 * h1), 1.5 + h1 * 1.4, h2]); }
  const put = (m) => { g.add(m); return m; }, dead = rounds.filter((t) => hash(t[0] * 3.1, t[1] * 7.7) < .2), leafy = rounds.filter((t) => !dead.includes(t)), PINE = ['#3d7048', '#386a44', '#447a4e', '#33613f', '#4a7f50'], CROWN = SP.crown, dk = (c) => '#' + new THREE.Color(c).multiplyScalar(.7).getHexString();
  put(instD(tuftG, tufts, (r) => SP.tuft[(r * 4) | 0])).userData.noInk = true; bushesOf(bushes, SP.bush).forEach((m) => put(m)); put(instD(pebbleG, pebbles, (r) => ['#8c8478', '#9a9080', '#7c7468'][(r * 3) | 0])).userData.noInk = true;
  for (const m of [put(instSway(pineTrunkG, pines, () => '#5a3b23', .03, 0, .8)), put(instSway(pineCoreG, pines, (r) => dk(dk(PINE[(r * 5) | 0])), .0001, .3, 2.7))]) { m.userData.noInk = true; m.children.forEach((h) => { h.visible = false; h.userData.hull = false; }); }   /* as in the town: no lines through the needles */ put(instSway(pineCardsG, pines, (r) => PINE[(r * 5) | 0], 0, .3, 2.7, NEEDLE_TEX));
  put(instSway(trunkG, leafy, () => '#5a3b23', .03, 0, 1.4)); put(instSway(crownCoreG, leafy, (r) => dk(CROWN[(r * 6) | 0]), .03, 1.0, 2.5)); put(instSway(crownCardsG, leafy, (r) => CROWN[(r * 6) | 0], 0, 1.0, 2.6, LEAF_TEX)); put(instSway(deadG, dead, (r) => ['#5e4a3a', '#6a5544', '#54443a'][(r * 3) | 0], .03, 0, 2.0));
  put(instD(rockG, rocks, (r) => ['#8c8478', '#9a9080', '#7c7468'][(r * 3) | 0], true)); put(instD(rockG2, rocks, (r) => ['#a39b8e', '#8f887c'][(r * 2) | 0], true));
  return g; }
function shLookGroup(H) { const g = new THREE.Group(), Q = new Parts(), QF = new Parts(), AX = ZH.SH_AX, AY = ZH.SH_AY, PL = H.plan || {}, LK = PL.look || {}, R = ZH.SH_ROOMS, grid = H.camp ? [] : ZH.shGridOf(), isFloor = (x, y) => !!(grid[y] && grid[y][x]);
  for (const [rk, col] of Object.entries(LK.checker || {})) { const r = R[rk]; if (!r) continue; for (let y = r[1]; y < r[1] + r[3]; y++) for (let x = r[0]; x < r[0] + r[2]; x++) if ((x + y) % 2 === 0) Q.put(box(T * .97, .02, T * .97), col, M4((AX + x + .5) * T, .045, (AY + y + .5) * T)); }
  for (const L of LK.lines || []) { const r = R[L.room]; if (!r) continue; const hz = r[2] >= r[3]; Q.put(hz ? box(r[2] * T, .02, L.w || .1) : box(L.w || .1, .02, r[3] * T), L.col, M4(hz ? (AX + r[0] + r[2] / 2) * T : (AX + r[0] + L.at * r[2]) * T, .062, hz ? (AY + r[1] + L.at * r[3]) * T : (AY + r[1] + r[3] / 2) * T)); }
  /* 3D.313 sheet floors: a border strip inside the walls, plank lines, and flat painted patches (tiles from the map's corner) */
  for (const [rk, bd] of Object.entries(LK.border || {})) { const r = R[rk]; if (!r) continue; const w = bd.w || .22, x0 = (AX + r[0]) * T, z0 = (AY + r[1]) * T, ww = r[2] * T, hh = r[3] * T; Q.put(box(ww, .02, w), bd.col, M4(x0 + ww / 2, .046, z0 + w / 2)); Q.put(box(ww, .02, w), bd.col, M4(x0 + ww / 2, .046, z0 + hh - w / 2)); Q.put(box(w, .02, hh), bd.col, M4(x0 + w / 2, .046, z0 + hh / 2)); Q.put(box(w, .02, hh), bd.col, M4(x0 + ww - w / 2, .046, z0 + hh / 2)); }
  for (const [rk, col] of Object.entries(LK.planks || {})) { const r = R[rk]; if (!r) continue; for (let i = 1; i < r[3] * 3; i++) Q.put(box(r[2] * T, .02, .035), col, M4((AX + r[0] + r[2] / 2) * T, .044, (AY + r[1] + i / 3) * T)); for (let j = 0; j < r[3] * 3; j++) for (let i = (j % 2) + 1; i < r[2]; i += 2) Q.put(box(.035, .02, T / 3), col, M4((AX + r[0] + i) * T, .044, (AY + r[1] + (j + .5) / 3) * T)); }
  for (const p of LK.pads || []) Q.put(box(p.w * T, .02, p.h * T), p.col, M4((AX + p.x + p.w / 2) * T, p.lift != null ? p.lift : .048, (AY + p.y + p.h / 2) * T));
  const RED = '#c9412e', STEEL = '#8a9499', WHITE = '#eef2f2', PI2 = Math.PI / 2;
  /* 3D.315 an overrun place is not tidy: every room gets its own litter, worked out from where the room is (the same every visit): bodies and body bags, dark pools, drag marks, scattered paper, broken bits, a tipped chair */
  const mess = []; if (LK.mess !== 0) for (const [rk, r] of Object.entries(R)) { const area = r[2] * r[3], nn = Math.max(1, Math.round(area / 9 * (LK.mess || 1))); for (let i = 0; i < nn; i++) { const h1 = hash(r[0] * 7 + i * 13 + 1, r[1] * 5 + i * 3 + 2), h2 = hash(r[0] * 3 + i * 5 + 9, r[1] * 11 + i * 7 + 4), h3 = hash(r[0] + i * 17 + 5, r[1] * 2 + i * 23 + 8);
      const x = r[0] + .3 + h1 * (r[2] - 1.6), y = r[1] + .3 + h2 * (r[3] - 1.6), st = PL.start || { x: -9, y: -9 }; if (Math.hypot(x - st.x, y - st.y) < 1.5) continue;
      mess.push({ k: h3 < .16 ? 'corpse' : h3 < .24 ? 'bodybag' : h3 < .44 ? 'blood' : h3 < .56 ? 'smear' : h3 < .74 ? 'papers' : h3 < .9 ? 'debris' : 'tipped', x, y, r: h1 * 4, s: .7 + h2 * .9, len: 2 + h1 * 3, v: h2, auto: 1 }); } }
  for (const t of mess.concat(PL.deco || [])) { const cx = (AX + t.x + .5) * T, cz = (AY + t.y + .5) * T, ry = (t.r || 0) * PI2, n = t.n || 1;
    const b = (w, h, d, col, x, y, z, r = 0, rx = 0, rz = 0) => Q.put(box(w, h, d), col, M4(cx, 0, cz, ry).multiply(M4(x, y, z, r, rx, rz)));
    const c = (r0, r1, h, col, x, y, z, seg = 8, rx = 0, rz = 0) => Q.put(cyl(r0, r1, h, seg), col, M4(cx, 0, cz, ry).multiply(M4(x, y, z, 0, rx, rz)));
    const cross = (x, y, z, s, face) => { if (face === 'x') { b(.03, s, s, WHITE, x, y, z); b(.05, s * .28, s * .72, RED, x, y, z); b(.05, s * .72, s * .28, RED, x, y, z); } else { b(s, s, .03, WHITE, x, y, z); b(s * .72, s * .28, .05, RED, x, y, z); b(s * .28, s * .72, .05, RED, x, y, z); } };
    const k = t.k;
    if (k === 'curtain') { b(.05, 1.0, 2.0, t.col || '#9fd0bd', 0, .62, 0); b(.07, .05, 2.1, STEEL, 0, 1.14, 0); for (const z of [-.95, .95]) b(.05, 1.15, .05, STEEL, 0, .58, z); }
    else if (k === 'iv') { c(.025, .025, 1.15, '#b9c2c8', 0, .58, 0, 6); c(.17, .17, .04, STEEL, 0, .03, 0, 8); b(.3, .03, .03, '#b9c2c8', 0, 1.14, 0); b(.14, .24, .07, '#dff1f6', .13, .98, 0); b(.1, .1, .08, RED, .13, .9, 0); }
    else if (k === 'gurney') { b(1.9, .07, .72, '#dfe8ec', 0, .62, 0); b(1.45, .1, .66, '#8fb6c9', -.15, .7, 0); b(.36, .1, .5, '#ffffff', .72, .72, 0); for (const [dx, dz] of [[-.8, -.3], [.8, -.3], [-.8, .3], [.8, .3]]) { b(.05, .56, .05, STEEL, dx, .32, dz); c(.07, .07, .05, '#22252a', dx, .07, dz, 8, PI2); } b(.05, .3, .72, STEEL, -.95, .78, 0); if (t.blood) b(.6, .02, .4, '#7d1c18', -.2, .76, 0); }
    else if (k === 'wheelchair') { b(.5, .06, .5, '#33373c', 0, .45, 0); b(.06, .5, .5, '#33373c', -.25, .72, 0); for (const z of [-.3, .3]) { c(.28, .28, .05, '#22252a', -.05, .28, z, 12, PI2); c(.09, .09, .05, '#22252a', .3, .09, z, 8, PI2); b(.4, .04, .04, STEEL, 0, .62, z); } }
    else if (k === 'chairs') { const col = t.col || '#5f8fb0'; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .6; b(.52, .07, .5, col, x, .42, 0); b(.52, .46, .07, col, x, .68, -.24); } b(n * .6, .05, .06, STEEL, 0, .2, 0); for (const x of [-(n - 1) * .3, (n - 1) * .3]) b(.06, .4, .4, STEEL, x, .2, 0); }
    else if (k === 'reception') { b(3.6, .95, .7, WHITE, 0, .48, 0); b(3.75, .07, .86, '#7fb7a3', 0, .99, 0); b(.7, .95, 1.5, WHITE, 1.45, .48, -1.0); b(.86, .07, 1.6, '#7fb7a3', 1.45, .99, -1.0); cross(0, .52, .37, .56); b(.42, .3, .05, '#2e2a28', -.9, 1.17, -.1); b(.5, .03, .35, '#ffffff', .4, 1.04, 0); }
    else if (k === 'optable') { b(2.0, .1, .8, '#c7ced2', 0, .8, 0); b(1.9, .06, .7, '#7fb7a3', 0, .88, 0); c(.14, .22, .76, STEEL, 0, .38, 0, 8); c(.4, .4, .05, STEEL, 0, .03, 0, 10); b(.8, .02, .45, '#7d1c18', .25, .92, 0);
      c(.04, .04, 1.2, '#b9c2c8', -1.3, .6, -.7, 6); b(1.3, .05, .05, '#b9c2c8', -.65, 1.19, -.5, .28); c(.42, .3, .1, WHITE, 0, 1.15, -.3, 12); c(.3, .3, .02, '#fff6c8', 0, 1.09, -.3, 12); }
    else if (k === 'trolley') { for (const y of [.36, .72]) b(.72, .04, .46, '#c7ced2', 0, y, 0); for (const [dx, dz] of [[-.32, -.2], [.32, -.2], [-.32, .2], [.32, .2]]) b(.04, .72, .04, STEEL, dx, .36, dz); b(.22, .05, .12, RED, -.15, .77, 0); b(.3, .03, .2, '#e8f0f2', .15, .76, .05); if (t.linen) b(.66, .3, .4, '#e9e4d2', 0, .54, 0); }
    else if (k === 'sink') { b(1.7, .8, .5, WHITE, 0, .4, 0); b(1.56, .06, .4, '#9fb3bb', 0, .82, 0); for (const x of [-.4, .4]) { c(.03, .03, .26, STEEL, x, .95, -.16, 6); b(.03, .03, .16, STEEL, x, 1.07, -.08); } b(1.7, .3, .04, '#cfe1e6', 0, 1.02, -.24); }
    else if (k === 'pills') { b(1.9, 1.15, .4, WHITE, 0, .58, 0); const PC = ['#c9412e', '#3c78c9', '#e0b23a', '#4d9a62', '#ffffff', '#b06ab3']; for (let r = 0; r < 3; r++) { b(1.8, .03, .42, '#b9c2c8', 0, .3 + r * .34, .02); for (let i = 0; i < 7; i++) b(.14, .2, .12, PC[(i * 3 + r * 2 + ((t.x * 7) | 0)) % 6], -.72 + i * .24, .42 + r * .34, .18); } }
    else if (k === 'cabinet') { b(.9, 1.1, .45, '#dfe8ec', 0, .55, 0); b(.03, 1.0, .02, '#aab7bd', 0, .55, .24); cross(-.22, .8, .24, .28); }
    else if (k === 'counter') { b(n * T * .96, .9, .5, WHITE, 0, .45, 0); b(n * T * .98, .06, .62, '#7fb7a3', 0, .93, 0); b(.5, .16, .3, '#33373c', .4, 1.04, 0); }
    else if (k === 'cross') { c(.06, .06, 2.4, STEEL, 0, 1.2, 0, 6); b(1.1, 1.1, .1, WHITE, 0, 2.6, 0); b(.78, .26, .14, RED, 0, 2.6, 0); b(.26, .78, .14, RED, 0, 2.6, 0); }
    else if (k === 'ambulance') { b(3.6, 1.5, 1.9, '#f2f2ee', -.5, 1.1, 0); b(1.4, 1.05, 1.9, '#f2f2ee', 2.0, .88, 0); b(.5, .45, 1.7, '#6f8f9c', 2.5, 1.2, 0); b(5.02, .22, 1.93, RED, .2, .78, 0); for (const z of [-.96, .96]) { b(.7, .22, .03, RED, -.6, 1.4, z); b(.22, .7, .03, RED, -.6, 1.4, z); } b(.3, .14, 1.1, '#3c78c9', 1.5, 1.92, 0); b(.3, .14, .4, RED, 1.5, 1.93, 0);
      for (const [dx, dz] of [[-1.5, -.9], [-1.5, .9], [1.9, -.9], [1.9, .9]]) c(.36, .36, .3, '#22252a', dx, .36, dz, 10, PI2); b(.06, 1.2, .9, '#dfe6e6', -2.32, 1.0, -.48, .5); b(.06, 1.2, .9, '#dfe6e6', -2.32, 1.0, .48, -.5); }
    else if (k === 'pad') { QF.put(box((t.w || 4) * T, .03, (t.h || 4) * T), t.col || '#73777c', M4(cx, t.lift || 0, cz, ry)); for (let i = 0; i < (t.bays || 0); i++) b(.08, .035, (t.h || 4) * T * .7, '#e8e4d4', (i - ((t.bays - 1) / 2)) * 2.6, .005, 0); }
    else if (k === 'blood') { const s = t.s || 1; b(.9 * s, .015, .6 * s, '#7d1c18', 0, .07, 0, .4); b(.5 * s, .015, .7 * s, '#8a211c', .3 * s, .071, .2 * s, 1.1); b(.25 * s, .015, .25 * s, '#7d1c18', -.6 * s, .07, -.3 * s); }
    else if (k === 'smear') { b((t.len || 3), .015, .34, '#7d1c18', 0, .07, 0); b((t.len || 3) * .6, .015, .2, '#8a211c', .3, .071, .2, .08); }
    else if (k === 'vending') { b(.9, 1.2, .7, '#3c5a78', 0, .6, 0); b(.56, .7, .04, '#9fd0e0', -.1, .72, .36); b(.14, .5, .04, '#22252a', .3, .7, .36); }
    else if (k === 'plant') { c(.2, .15, .3, '#a0613c', 0, .15, 0); c(.36, .1, .62, '#4d8a52', 0, .6, 0, 6); c(.22, .05, .4, '#5f9a5c', .05, .95, .05, 6); }
    else if (k === 'bin') { c(.2, .16, .5, t.col || '#d7c23a', 0, .25, 0); c(.21, .21, .04, '#33373c', 0, .52, 0); }
    else if (k === 'screen') { for (let i = 0; i < 3; i++) { b(.6, 1.0, .04, '#bfe0d2', (i - 1) * .56, .6, i % 2 ? .1 : -.1, i % 2 ? .35 : -.35); } }
    else if (k === 'lightbox') { b(1.3, .55, .06, '#33373c', 0, .9, 0); b(1.2, .46, .07, '#cfeaf4', 0, .9, .01); b(.4, .4, .08, '#5b6f7a', -.3, .9, .02); b(.4, .4, .08, '#5b6f7a', .3, .9, .02); }
    else if (k === 'papers') { for (let i = 0; i < 5; i++) b(.22, .012, .3, '#f4f1e6', (hash(t.x * 7 + i, t.y * 3) - .5) * 1.6, .07, (hash(t.y * 5 + i, t.x) - .5) * 1.6, i * 1.3); }
    /* 3D.312 the prison's pieces */
    else if (k === 'bars') { const y0 = t.base != null ? t.base : .32, hh = t.h || .88, len = n * T; for (let i = 0; i <= n * 5; i++) c(.035, .035, hh, '#3d444c', -len / 2 + i * (len / (n * 5)), y0 + hh / 2, 0, 6); b(len, .07, .09, '#2f353c', 0, y0 + hh, 0); b(len, .06, .08, '#2f353c', 0, y0 + .04, 0); }
    else if (k === 'bunk') { for (const y of [.3, .85]) { b(2.0, .07, .85, '#4a5560', 0, y, 0); b(1.9, .1, .78, t.col || '#d9772e', 0, y + .08, 0); b(.4, .1, .5, '#e8e4d8', -.7, y + .14, 0); } for (const [dx, dz] of [[-.97, -.4], [.97, -.4], [-.97, .4], [.97, .4]]) b(.06, 1.15, .06, '#3d444c', dx, .58, dz); b(.05, .5, .3, '#3d444c', .97, .58, .25); }
    else if (k === 'toilet') { c(.2, .16, .36, '#cfd6d8', 0, .18, 0, 10); b(.44, .5, .16, '#cfd6d8', 0, .45, -.24); b(.5, .25, .32, '#b9c2c8', .7, .62, -.2); c(.03, .03, .6, '#8a9499', .7, .3, -.2, 6); }
    else if (k === 'mtable') { b(1.9, .07, .8, '#9aa3a8', 0, .7, 0); c(.07, .1, .7, '#5d6570', 0, .35, 0, 8); for (const [dx, dz] of [[-.6, -.72], [.6, -.72], [-.6, .72], [.6, .72]]) { c(.19, .19, .06, t.col || '#d9772e', dx, .42, dz, 10); c(.04, .04, .42, '#5d6570', dx, .21, dz, 6); } if (t.tray) { b(.4, .03, .28, '#c9b27a', -.3, .76, .1, .3); b(.4, .03, .28, '#c9b27a', .4, .76, -.1, -.2); } }
    else if (k === 'hoop') { c(.07, .07, 2.6, '#5d6570', 0, 1.3, 0, 8); b(.08, .8, 1.2, '#e8e4d8', .3, 2.5, 0); b(.06, .3, .4, '#c9412e', .35, 2.4, 0); c(.26, .26, .04, '#d9772e', .62, 2.2, 0, 12); }
    else if (k === 'court') { const w = (t.w || 5) * T, h = (t.h || 6) * T; QF.put(box(w, .02, h), t.col || '#6f6a60', M4(cx, .045, cz, ry)); for (const z of [-h / 2 + .08, h / 2 - .08]) b(w, .025, .08, '#e8e4d4', 0, .05, z); for (const x of [-w / 2 + .08, w / 2 - .08]) b(.08, .025, h, '#e8e4d4', x, .05, 0); b(w, .025, .08, '#e8e4d4', 0, .05, 0); c(1.3, 1.3, .02, '#e8e4d4', 0, .047, 0, 20); c(1.2, 1.2, .022, t.col || '#6f6a60', 0, .049, 0, 20); }
    else if (k === 'weights') { b(1.3, .08, .4, '#33373c', 0, .4, 0); for (const x of [-.5, .5]) b(.06, .4, .4, '#5d6570', x, .2, 0); for (const z of [-.3, .3]) b(.05, .95, .05, '#5d6570', -.5, .48, z); c(.03, .03, 1.5, '#b9c2c8', -.5, .95, 0, 6, PI2); for (const z of [-.62, .62]) c(.2, .2, .08, '#22252a', -.5, .95, z, 10, PI2); }
    else if (k === 'fence') { const len = n * T, hh = 1.7; for (let i = 0; i <= n; i++) c(.05, .05, hh, '#5d6570', -len / 2 + i * T, hh / 2, 0, 6); for (const y of [.25, .7, 1.15, 1.6]) b(len, .03, .03, '#8a9499', 0, y, 0); for (let i = 0; i < n * 2; i++) b(.03, 1.55, .03, '#8a9499', -len / 2 + (i + .5) * T / 2, .8, 0, 0, 0, i % 2 ? .5 : -.5);
      for (let i = 0; i < n * 5; i++) c(.2, .2, .03, '#b9c2c8', -len / 2 + (i + .5) * T / 5, hh + .16, 0, 8, 0, PI2 + (i % 2 ? .35 : -.35)); }
    else if (k === 'wtower') { for (const [dx, dz] of [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) b(.16, 3.0, .16, '#5d6570', dx, 1.5, dz); for (const y of [1.0, 2.0]) { b(1.76, .08, .08, '#4a5560', 0, y, -.8); b(1.76, .08, .08, '#4a5560', 0, y, .8); b(.08, .08, 1.76, '#4a5560', -.8, y, 0); b(.08, .08, 1.76, '#4a5560', .8, y, 0); }
      b(2.2, .14, 2.2, '#6a727c', 0, 3.0, 0); for (const [dx, dz, w, d] of [[0, -1.05, 2.2, .1], [0, 1.05, 2.2, .1], [-1.05, 0, .1, 2.2], [1.05, 0, .1, 2.2]]) b(w, .6, d, '#7d858e', dx, 3.4, dz); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b(.1, 1.5, .1, '#4a5560', dx, 3.8, dz); b(2.6, .14, 2.6, '#3d444c', 0, 4.6, 0); c(.22, .3, .4, '#e8e4d8', .7, 3.95, .7, 10, .9); c(.2, .2, .03, '#fff6c8', .82, 3.86, .82, 10, .9); }
    else if (k === 'bus') { b(5.6, 1.6, 2.0, t.col || '#d8d4c6', 0, 1.2, 0); b(5.62, .3, 2.02, '#3d5a78', 0, .75, 0); for (let i = 0; i < 6; i++) for (const z of [-1.01, 1.01]) { b(.6, .5, .03, '#2f353c', -2.1 + i * .82, 1.55, z); for (const dx of [-.18, 0, .18]) b(.03, .5, .05, '#b9c2c8', -2.1 + i * .82 + dx, 1.55, z); } b(.05, .6, 1.7, '#4a6878', 2.82, 1.5, 0); for (const [dx, dz] of [[-1.9, -.95], [-1.9, .95], [1.9, -.95], [1.9, .95]]) c(.4, .4, .3, '#22252a', dx, .4, dz, 10, PI2); b(.6, .1, 1.2, '#d9772e', 1.5, 2.05, 0); }
    else if (k === 'console') { b(n * T * .92, .8, .7, '#4a5560', 0, .4, 0); b(n * T * .92, .08, .8, '#33373c', 0, .84, .04, 0, .25); for (let i = 0; i < n * 2; i++) { b(.6, .45, .06, '#22252a', -n * T * .46 + .6 + i * 1.1, 1.0, -.3); b(.52, .37, .07, i % 3 === 1 ? '#3a5a44' : '#33485a', -n * T * .46 + .6 + i * 1.1, 1.0, -.29); } for (let i = 0; i < n * 4; i++) b(.1, .04, .1, ['#c9412e', '#e0b23a', '#4d9a62'][i % 3], -n * T * .4 + i * .5, .9, .2); }
    else if (k === 'rack') { b(1.6, 1.1, .2, '#5d4a36', 0, .6, 0); for (let i = 0; i < 5; i++) { b(.07, .8, .07, '#22252a', -.6 + i * .3, .62, .14, 0, 0, .08); b(.09, .25, .09, '#6a4a2e', -.6 + i * .3, .3, .14); } }
    else if (k === 'shields') { for (let i = 0; i < (n || 3); i++) { b(.5, .95, .06, '#2f353c', (i - ((n || 3) - 1) / 2) * .6, .5, 0, 0, -.2); b(.34, .2, .07, '#9fb3bb', (i - ((n || 3) - 1) / 2) * .6, .72, .03, 0, -.2); } }
    else if (k === 'barrier') { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 2.1; b(2.0, .3, .6, '#a9a9a2', x, .15, 0); b(2.0, .5, .3, '#b5b5ae', x, .5, 0); b(.5, .25, .32, '#e0b23a', x - .5, .5, 0); b(.5, .25, .32, '#e0b23a', x + .5, .5, 0); } }
    else if (k === 'spot') { c(.06, .06, 3.2, '#5d6570', 0, 1.6, 0, 6); b(.9, .1, .1, '#4a5560', 0, 3.2, 0); for (const x of [-.3, .3]) { b(.36, .3, .3, '#33373c', x, 3.0, .1); b(.3, .24, .04, '#fff6c8', x, 3.0, .26); } }
    else if (k === 'drums') { for (const [dx, dz, col] of [[0, 0, '#3d5a78'], [.5, .1, '#8a4a2c'], [.2, .5, '#3d5a78']]) { c(.24, .24, .7, col, dx, .35, dz, 10); c(.25, .25, .04, '#22252a', dx, .5, dz, 10); } }
    else if (k === 'tyres') { for (let i = 0; i < 3; i++) c(.34, .34, .2, '#22252a', (i % 2) * .08, .1 + i * .2, 0, 12); c(.34, .34, .2, '#22252a', .75, .34, .1, 12, PI2); }
    else if (k === 'cone') { c(.03, .16, .5, '#d9772e', 0, .27, 0, 8); b(.36, .04, .36, '#d9772e', 0, .02, 0); c(.07, .1, .1, '#ffffff', 0, .3, 0, 8); }
    else if (k === 'gatearch') { for (const z of [-2.2, 2.2]) { b(.9, 3.0, .9, '#6a6e74', 0, 1.5, z); b(1.0, .2, 1.0, '#4a4e54', 0, 3.1, z); } b(.7, .7, 5.3, '#4a4e54', 0, 3.3, 0); b(.74, .44, 3.2, '#22252a', 0, 3.3, 0); for (let i = 0; i < 9; i++) b(.76, .26, .2, '#e8e4d4', 0, 3.3, -1.3 + i * .33 - (i > 4 ? -.1 : 0)); for (let i = 0; i < 11; i++) c(.04, .04, 1.1, '#3d444c', 0, 3.9, -2.0 + i * .4, 6); }
    else if (k === 'jumpsuit') { b(.5, .03, .9, '#d9772e', 0, .07, 0, t.a || .4); b(.9, .03, .3, '#d9772e', .1, .071, -.3, t.a || .4); }
    /* 3D.313 the ground outside */
    else if (k === 'road') { const len = (t.len || 20) * T, wd = (t.w || 4) * T; QF.put(box(len, .03, wd), '#5a5d61', M4(cx, .002, cz, ry)); for (const z of [-wd / 2 + .25, wd / 2 - .25]) b(len, .034, .1, '#e8e4d4', 0, .003, z); for (let i = 0; i < (t.len || 20) / 2; i++) b(T * .9, .034, .12, '#e0b23a', -len / 2 + (i * 2 + 1) * T, .003, 0); if (!t.nokerb) for (const z of [-wd / 2 - .2, wd / 2 + .2]) b(len, .16, .3, '#c4c0b4', 0, .06, z); }
    else if (k === 'car' && LOOK2) car2((geo, col, m) => Q.put(geo, col, M4(cx, 0, cz, ry).multiply(m)), t.col || '#7a8fa3', hash(t.x * 3 + 1, t.y * 5 + 2), !!t.wreck);
    else if (k === 'car') { const col = t.col || '#7a8fa3'; b(3.4, .55, 1.6, col, 0, .6, 0); b(1.8, .5, 1.45, col, -.15, 1.1, 0); b(1.84, .36, 1.3, '#56707c', -.15, 1.12, 0); b(.1, .34, 1.5, '#56707c', .76, 1.1, 0); for (const [dx, dz] of [[-1.05, -.8], [-1.05, .8], [1.1, -.8], [1.1, .8]]) c(.32, .32, .22, '#22252a', dx, .32, dz, 10, PI2); b(.08, .14, 1.2, '#e8e4d4', 1.72, .62, 0); if (t.wreck) { b(1.3, .08, 1.5, '#3a3d42', 1.1, .92, 0, 0, 0, .3); b(.8, .02, .8, '#2a2c30', 2.2, .02, .4);   /* 16 Dec: a year on the road: rust through the paint, the glass gone, a door hanging, a wheel off and that corner down on its rim, a flat */
        const h = hash(t.x * 3 + 1, t.y * 5 + 2), RU = ['#6a3f26', '#7a4a2a', '#5a3a28'];
        for (let i = 0; i < 4; i++) b(.5 + hash(i, h * 9) * .6, .02, .4 + hash(h * 7, i) * .4, RU[i % 3], -1.2 + i * .8, .88 + (i % 2) * .005, (hash(i, h) - .5) * .9);   /* rust on the roof and the bonnet */
        for (const z of [-.81, .81]) { b(1.0, .3, .02, RU[(h * 3) | 0], .2 + (h - .5) * .6, .55, z); b(.55, .3, .022, '#1c1e22', -.55, 1.1, z * .9); }   /* rusted sills, the side windows black holes */
        b(.06, .32, 1.36, '#1c1e22', .77, 1.1, 0);   /* the windscreen gone */
        b(.9, .5, .06, col, -.4 + h * .4, .62, .95 + h * .25, h * 1.2 - .6);   /* a door hanging open */
        b(.36, .36, .26, '#2a2c30', h > .5 ? -1.05 : 1.1, .14, h > .5 ? -.95 : .95, 0, Math.PI / 2, 0);   /* a wheel off, lying flat */
        b(.08, .12, .12, '#4a3a30', -1.74, .5, (h - .5) * .8); } }
    else if (k === 'lamp') { c(.06, .08, 3.4, '#5d6570', 0, 1.7, 0, 6); b(.9, .07, .1, '#5d6570', .4, 3.4, 0); b(.4, .1, .22, '#33373c', .8, 3.36, 0); b(.34, .03, .18, '#fff6c8', .8, 3.3, 0); }
    else if (k === 'hedge') { b(n * T, .7, .8, '#4d7f4a', 0, .35, 0); b(n * T * .98, .2, .7, '#5f9558', 0, .78, 0); }
    else if (k === 'helipad') { c(4.6, 4.6, .04, '#6a6d70', 0, .01, 0, 28); c(4.2, 4.2, .045, '#e8e4d4', 0, .012, 0, 28); c(3.9, 3.9, .05, '#6a6d70', 0, .014, 0, 28); for (const x of [-1.0, 1.0]) b(.5, .06, 2.8, '#e8e4d4', x, .02, 0); b(2.0, .06, .5, '#e8e4d4', 0, .02, 0); for (let i = 0; i < 4; i++) c(.12, .12, .1, RED, Math.cos(i * PI2 + .78) * 4.4, .06, Math.sin(i * PI2 + .78) * 4.4, 8); }
    else if (k === 'canopy') { for (const [dx, dz] of [[-1.6, -2.2], [-1.6, 2.2]]) c(.1, .1, 2.2, '#b9c2c8', dx, 1.1, dz, 8); b(4.0, .22, 5.2, WHITE, 0, 2.3, 0); b(.1, .5, 5.2, RED, -2.0, 2.3, 0); b(4.0, .5, .1, RED, 0, 2.3, -2.6); b(4.0, .5, .1, RED, 0, 2.3, 2.6); cross(-2.06, 2.3, 0, .4, 'x'); }
    else if (k === 'bollard') { for (let i = 0; i < n; i++) { c(.09, .09, .7, '#e0b23a', (i - (n - 1) / 2) * 1.2, .35, 0, 8); c(.1, .1, .1, '#22252a', (i - (n - 1) / 2) * 1.2, .55, 0, 8); } }
    else if (k === 'corpse') { const cl = ['#4f5a66', '#6a5a48', '#7a3f38', '#4a5f4a', '#8a8f96'][((t.v || 0) * 5) | 0], sk = '#8f9a84'; b(.9, .02, .7, '#5a1512', .1, .068, .1, .5); b(.5, .02, .5, '#6a1a16', -.3, .069, -.2, 1.2);
      b(.62, .2, .36, cl, 0, .14, 0); b(.24, .2, .24, sk, .46, .14, .02); b(.5, .14, .14, '#3d4046', -.56, .1, .1, .12); b(.5, .14, .14, '#3d4046', -.55, .1, -.1, -.2); b(.4, .1, .1, sk, .1, .09, .33, .6); b(.38, .1, .1, sk, .15, .09, -.32, -.9); }
    else if (k === 'bodybag') { const col = (t.v || 0) < .5 ? '#e8e6dc' : '#2e3136'; b(1.5, .24, .5, col, 0, .13, 0); b(1.1, .3, .44, col, -.05, .16, 0); b(1.4, .02, .04, '#8a8f96', 0, .3, 0); if ((t.v || 0) < .5) b(.5, .02, .34, '#6a1a16', .2, .29, 0, .3); }
    else if (k === 'debris') { for (let i = 0; i < 7; i++) { const a = hash(t.x * 9 + i, t.y * 7), c2 = hash(t.y * 5 + i, t.x * 3); b(.12 + a * .3, .05 + c2 * .08, .1 + c2 * .22, ['#8a8478', '#6f6a60', '#a59f8e', '#5d6066', '#b8b2a2'][i % 5], (a - .5) * 1.5, .05, (c2 - .5) * 1.5, i * 1.1, 0, a * .4); } }
    else if (k === 'tipped') { b(.5, .06, .5, '#6a7078', 0, .28, 0, 0, 0, 1.45); b(.5, .45, .06, '#6a7078', -.2, .12, 0, 0, 1.5, 0); for (const z of [-.22, .22]) b(.44, .05, .05, '#4a4f55', .22, .26, z); b(.3, .012, .22, '#f4f1e6', .5, .07, .3, .4); }
    /* 3D.316 the greenhouse's pieces */
    else if (k === 'planter') { const len = n * T * .92; b(len, .34, .9, '#8a6a44', 0, .17, 0); b(len - .12, .06, .78, '#4a3a2a', 0, .35, 0); for (let i = 0; i < n * 4; i++) { const a = hash(t.x * 5 + i, t.y * 3), x = -len / 2 + .3 + i * (len - .6) / Math.max(1, n * 4 - 1); if (a < .2) { c(.03, .03, .2, '#6a5a3a', x, .45, 0, 5); continue; } Q.put(new THREE.IcosahedronGeometry(.16 + a * .16, 0), ['#4d8a52', '#5f9a5c', '#3d7048', '#7a9a4a', '#8a8f4a'][i % 5], M4(cx, 0, cz, ry).multiply(M4(x, .5 + a * .2, (a - .5) * .3))); if (a > .7) b(.1, .1, .1, ['#c9412e', '#e0b23a', '#b06ab3'][i % 3], x + .1, .68 + a * .1, .1); } }
    else if (k === 'potbench') { b(1.9, .06, .7, '#9a7a52', 0, .78, 0); b(1.9, .05, .6, '#8a6a44', 0, .3, 0); for (const [dx, dz] of [[-.88, -.3], [.88, -.3], [-.88, .3], [.88, .3]]) b(.07, .78, .07, '#6a4a2e', dx, .39, dz); for (let i = 0; i < 5; i++) { c(.1, .07, .16, '#b0613c', -.7 + i * .35, .89, (i % 2) * .16 - .08, 7); if (i % 2) Q.put(new THREE.IcosahedronGeometry(.11, 0), '#5f9a5c', M4(cx, 0, cz, ry).multiply(M4(-.7 + i * .35, 1.04, (i % 2) * .16 - .08))); } b(.5, .14, .3, '#5a4630', .4, .4, 0); }
    else if (k === 'pots') { for (const [dx, dz, h] of [[0, 0, 3], [.3, .12, 2], [-.1, .32, 1]]) for (let i = 0; i < h; i++) c(.15, .1, .2, i % 2 ? '#b0613c' : '#a0553a', dx, .1 + i * .13, dz, 8); c(.14, .1, .2, '#b0613c', .5, .1, -.3, 8, 0, 1.4); for (let i = 0; i < 4; i++) b(.1, .03, .14, '#a0553a', .6 + i * .1, .04, .2 - i * .12, i); }
    else if (k === 'palm') { const hgt = t.h || 2.6; for (let i = 0; i < 5; i++) c(.13 - i * .012, .15 - i * .012, hgt / 5, i % 2 ? '#7a5a3a' : '#6a4d32', Math.sin(i * .5) * .1, hgt / 10 + i * hgt / 5, 0, 7); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b(1.5, .04, .34, i % 2 ? '#4d8a52' : '#3d7048', Math.cos(a) * .7 + .2, hgt + .05, Math.sin(a) * .7, -a, 0, -.45); } c(.5, .42, .5, '#8a6a44', 0, .25, 0, 10); c(.46, .46, .05, '#4a3a2a', 0, .5, 0, 10); }
    else if (k === 'sacks') { for (const [dx, dy, dz, r] of [[0, .12, 0, 0], [.1, .34, .05, .3], [-.5, .12, .3, 1.2], [.6, .1, -.35, .6]]) b(.7, .22, .44, dy > .3 ? '#c9b98a' : '#b5a47a', dx, dy, dz, r); b(.3, .02, .3, '#4a3a2a', .9, .07, .2); }
    else if (k === 'barrow') { b(.9, .3, .56, '#4d7a52', 0, .5, 0, 0, 0, -.12); b(.8, .05, .46, '#4a3a2a', 0, .64, 0); c(.2, .2, .08, '#22252a', .55, .2, 0, 10, PI2); for (const z of [-.24, .24]) { b(.9, .04, .04, '#6a4a2e', -.55, .5, z, 0, 0, .15); b(.05, .4, .05, '#6a4a2e', -.3, .2, z); } }
    else if (k === 'coldframe') { b(n * T * .9, .3, 1.0, '#8a6a44', 0, .15, 0); b(n * T * .9, .04, 1.0, '#bfe6ee', 0, .36, 0, 0, .12); for (let i = 0; i <= n * 2; i++) b(.04, .06, 1.02, '#f2f2ee', -n * T * .45 + i * T * .45, .38, 0, 0, .12); }
    else if (k === 'plot') { const w = (t.w || 3) * T, h = (t.h || 3) * T; b(w, .05, h, '#5a4630', 0, .02, 0); for (let r = 0; r < (t.h || 3) * 2; r++) { b(w * .94, .1, .26, '#4a3a2a', 0, .06, -h / 2 + .4 + r * (h - .8) / Math.max(1, (t.h || 3) * 2 - 1)); for (let i = 0; i < (t.w || 3) * 2; i++) if (hash(t.x * 3 + i, t.y + r * 7) < .7) Q.put(new THREE.IcosahedronGeometry(.13, 0), ['#5f9a5c', '#7a9a4a', '#4d8a52'][(i + r) % 3], M4(cx, 0, cz, ry).multiply(M4(-w / 2 + .4 + i * (w - .8) / Math.max(1, (t.w || 3) * 2 - 1), .2, -h / 2 + .4 + r * (h - .8) / Math.max(1, (t.h || 3) * 2 - 1)))); } }
    else if (k === 'lily') { for (let i = 0; i < (t.n || 5); i++) { const a = hash(t.x * 7 + i, t.y * 5), d2 = hash(t.y * 3 + i, t.x); c(.16 + a * .14, .16 + a * .14, .02, i % 2 ? '#4d8a52' : '#5f9a5c', (a - .5) * 2.2, .09, (d2 - .5) * 2.0, 8); if (a > .7) c(.05, .09, .08, '#f2c4d4', (a - .5) * 2.2, .14, (d2 - .5) * 2.0, 6); } }
    else if (k === 'reeds') { for (let i = 0; i < 9; i++) { const a = hash(t.x * 3 + i, t.y * 9); c(.015, .025, .7 + a * .6, i % 2 ? '#7a8f4a' : '#5f7f3f', (a - .5) * 1.2, .35 + a * .3, (hash(t.y + i, t.x * 2) - .5) * .8, 4, (a - .5) * .3, (a - .5) * .3); if (i % 3 === 0) c(.04, .04, .22, '#5a3b23', (a - .5) * 1.2, .9 + a * .5, (hash(t.y + i, t.x * 2) - .5) * .8, 5); } }
    else if (k === 'glassbits') { for (let i = 0; i < 9; i++) { const a = hash(t.x * 11 + i, t.y * 7), d2 = hash(t.y * 5 + i, t.x * 3); b(.12 + a * .3, .015, .1 + d2 * .22, i % 3 ? '#cfeaf0' : '#e8f6f8', (a - .5) * 1.8, .07, (d2 - .5) * 1.8, i * .9); } b(1.2, .05, .05, '#f2f2ee', .2, .08, .1, .5); b(.9, .05, .05, '#f2f2ee', -.3, .08, -.3, 1.9); }
    else if (k === 'trellis') { for (let i = 0; i <= n * 2; i++) b(.05, 1.4, .05, '#8a6a44', -n * T * .45 + i * T * .45, .7, 0); for (const y of [.4, .8, 1.2]) b(n * T * .9, .04, .04, '#8a6a44', 0, y, 0); for (let i = 0; i < n * 6; i++) { const a = hash(t.x * 5 + i, t.y); Q.put(new THREE.IcosahedronGeometry(.13 + a * .08, 0), a < .25 ? '#c9412e' : i % 2 ? '#4d8a52' : '#3d7048', M4(cx, 0, cz, ry).multiply(M4(-n * T * .42 + a * n * T * .84, .3 + hash(i, t.x) * 1.0, .08))); } }
    else if (k === 'compost') { c(.9, 1.1, .5, '#4a3a2a', 0, .25, 0, 9); c(.5, .8, .3, '#5a4630', .1, .6, .1, 8); for (const [dx, dz] of [[-1, -.9], [1, -.9], [-1, .9]]) b(.08, .7, .08, '#8a6a44', dx, .35, dz); b(2.0, .5, .05, '#9a7a52', 0, .35, -.9); b(.05, .5, 1.8, '#9a7a52', -1, .35, 0); }
    else if (k === 'picket') { const len = n * T; for (let i = 0; i < n * 5; i++) { b(.14, .8, .04, i % 7 === 3 ? '#b8b2a2' : '#e8e4d4', -len / 2 + (i + .5) * len / (n * 5), .4, 0, 0, 0, i % 11 === 5 ? .3 : 0); } for (const y of [.25, .6]) b(len, .05, .05, '#d8d4c4', 0, y, .03); }
    /* 3D.316 the refinery's pieces */
    else if (k === 'pipe') { const len = n * T, col = t.col || '#d9b233', y0 = t.y0 != null ? t.y0 : .28; c(.13, .13, len, col, 0, y0, 0, 8, 0, PI2); for (let i = 0; i <= n; i += 2) { b(.14, y0 + .1, .4, '#5d6066', -len / 2 + i * T + .1, (y0 + .1) / 2, 0); c(.16, .16, .08, '#4a4d52', -len / 2 + i * T + .6, y0, 0, 8, 0, PI2); } if (t.wheel) for (let i = 1; i < n; i += 4) { c(.03, .03, .34, '#5d6066', -len / 2 + i * T, y0 + .25, 0, 5); c(.16, .16, .04, RED, -len / 2 + i * T, y0 + .44, 0, 10); } }
    else if (k === 'piperack') { for (const z of [-.9, .9]) { b(.12, 1.5, .12, '#5d6570', 0, .75, z); b(.5, .06, .5, '#4a4d52', 0, .03, z); } b(.14, .12, 2.0, '#5d6570', 0, 1.5, 0); b(.14, .1, 2.0, '#5d6570', 0, 1.0, 0); }
    else if (k === 'column') { const hgt = t.h || 5.2; c(.75, .8, hgt, t.col || '#b9b3a6', 0, hgt / 2, 0, 12); c(.5, .75, .5, '#8a857a', 0, hgt + .25, 0, 12); for (const y of [1.6, 3.1, 4.5]) if (y < hgt) { c(1.15, 1.15, .06, '#5d6570', 0, y, 0, 12); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b(.04, .4, .04, '#e0b23a', Math.cos(a) * 1.1, y + .2, Math.sin(a) * 1.1); } } b(.06, hgt, .3, '#5d6570', .85, hgt / 2, 0); for (let i = 0; i < hgt * 3; i++) b(.06, .03, .3, '#8a8f96', .9, .2 + i / 3, 0); c(.12, .12, 1.6, '#8a4a2c', -.9, 1.0, 0, 6, 0, 0); b(.9, .9 * .2, .06, '#22252a', 0, hgt * .5, .78); }
    else if (k === 'flare') { const hgt = t.h || 6; c(.14, .2, hgt, '#5d6066', 0, hgt / 2, 0, 8); for (let i = 0; i < 4; i++) { const a = i * PI2 + .78; b(.05, hgt * .8, .05, '#4a4d52', Math.cos(a) * .5, hgt * .4, Math.sin(a) * .5, 0, Math.sin(a) * .08, -Math.cos(a) * .08); } for (const y of [1.5, 3.0, 4.4]) b(1.0, .05, 1.0, '#4a4d52', 0, y, 0, .78); Q.put(new THREE.ConeGeometry(.42, 1.3, 7), '#e8742a', M4(cx, hgt + .6, cz)); Q.put(new THREE.ConeGeometry(.26, .9, 6), '#f2c23a', M4(cx, hgt + .55, cz)); Q.put(new THREE.IcosahedronGeometry(.55, 0), '#3a3530', M4(cx + .5, hgt + 1.9, cz - .2)); Q.put(new THREE.IcosahedronGeometry(.75, 0), '#4a443e', M4(cx + 1.2, hgt + 2.9, cz - .5)); }
    else if (k === 'spheretank') { Q.put(new THREE.IcosahedronGeometry(1.5, 1), t.col || '#d8d4c6', M4(cx, 2.0, cz)); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; c(.08, .08, 2.0, '#5d6570', Math.cos(a) * 1.2, 1.0, Math.sin(a) * 1.2, 6); } c(1.56, 1.56, .12, '#c9412e', 0, 2.0, 0, 16); b(.08, 2.6, .4, '#5d6570', 1.45, 1.3, 0); c(.3, .3, .2, '#8a857a', 0, 3.55, 0, 8); }
    else if (k === 'tanker') { c(.85, .85, 4.4, t.col || '#c9c9c9', -.5, 1.25, 0, 14, 0, PI2); for (const x of [-2.6, 1.6]) c(.87, .87, .1, '#8a8f96', x, 1.25, 0, 14, 0, PI2); b(4.6, .2, 1.5, '#3d4046', -.5, .5, 0); b(1.4, 1.5, 1.8, '#b0564a', 2.7, 1.05, 0); b(.5, .5, 1.6, '#56707c', 3.2, 1.35, 0); for (const [dx, dz] of [[-2.2, -.8], [-2.2, .8], [-1.3, -.8], [-1.3, .8], [2.6, -.8], [2.6, .8]]) c(.4, .4, .3, '#22252a', dx, .4, dz, 10, PI2); b(1.2, .5, .03, '#e0b23a', -.5, 1.3, .86); b(.3, .3, .04, RED, -.5, 1.3, .88, 0, 0, .78); }
    else if (k === 'forklift') { b(1.3, .5, .8, '#e0b23a', 0, .5, 0); b(.6, .7, .7, '#e0b23a', -.3, 1.0, 0); for (const [dx, dz] of [[-.4, -.42], [-.4, .42], [.45, -.42], [.45, .42]]) c(.22, .22, .16, '#22252a', dx, .22, dz, 10, PI2); for (const z of [-.25, .25]) { b(.06, 1.6, .06, '#3d4046', .72, .8, z); b(.9, .05, .1, '#5d6066', 1.2, .12, z); } for (const [dx, dz] of [[-.6, -.36], [-.6, .36], [.1, -.36], [.1, .36]]) b(.05, .7, .05, '#3d4046', dx, 1.2, dz); b(.8, .05, .8, '#3d4046', -.25, 1.55, 0); }
    else if (k === 'bund') { const w = (t.w || 4) * T, h = (t.h || 4) * T; for (const z of [-h / 2, h / 2]) b(w, .3, .2, '#9a958a', 0, .15, z); for (const x of [-w / 2, w / 2]) b(.2, .3, h, '#9a958a', x, .15, 0); b(w * .7, .015, h * .6, '#2a2622', .1, .068, .1, .2); }
    else if (k === 'scorch') { const s = t.s || 1; c(1.5 * s, 1.5 * s, .014, '#2a2622', 0, .066, 0, 12); c(.9 * s, .9 * s, .016, '#1c1917', .3 * s, .067, .2 * s, 10); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + (t.x || 0); b(.9 * s, .014, .2 * s, '#2a2622', Math.cos(a) * 1.5 * s, .066, Math.sin(a) * 1.5 * s, -a); } }
    else if (k === 'hazsign') { b(.08, 1.3, .08, '#5d6066', 0, .65, 0); b(.7, .7, .05, '#e0b23a', 0, 1.3, 0, 0, 0, .78); b(.12, .34, .06, '#22252a', 0, 1.34, .01); b(.12, .1, .06, '#22252a', 0, 1.08, .01); }
    else if (k === 'firebox') { b(.6, .9, .25, RED, 0, .75, 0); b(.4, .5, .03, '#f2d0c8', 0, .8, .13); c(.1, .1, .5, RED, .6, .3, 0, 8); c(.04, .04, .14, '#22252a', .6, .6, 0, 6); }
    /* 3D.318 the fair's pieces */
    else if (k === 'tent') { const c1 = t.col || '#c94a3a', c2 = '#f2ead8'; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, a2 = (i + 1) / 8 * 6.283, mx = (Math.cos(a) + Math.cos(a2)) * .75, mz = (Math.sin(a) + Math.sin(a2)) * .75; b(1.2, 1.1, .05, i % 2 ? c1 : c2, mx, .55, mz, -(a + a2) / 2 + PI2); } Q.put(new THREE.ConeGeometry(1.75, 1.1, 8), c1, M4(cx, 1.65, cz, .39)); Q.put(new THREE.ConeGeometry(1.2, .8, 8), c2, M4(cx, 1.95, cz, .39)); c(.03, .03, .5, '#8a6a44', 0, 2.5, 0, 5); b(.3, .16, .02, c1, .16, 2.65, 0); }
    else if (k === 'bunting') { const len = n * T, FC = ['#c94a3a', '#e0b23a', '#3a6ac9', '#3aa04a', '#f2ead8']; for (let i = 0; i <= n; i += 4) c(.05, .05, 2.2, '#8a6a44', -len / 2 + i * T, 1.1, 0, 6); b(len, .02, .02, '#5a4630', 0, 2.1, 0); for (let i = 0; i < n * 3; i++) if (i % 9 !== 4) Q.put(new THREE.ConeGeometry(.16, .3, 3), FC[i % 5], M4(cx, 0, cz, ry).multiply(M4(-len / 2 + (i + .5) * len / (n * 3), 1.92 - Math.abs(((i % 12) - 6) / 6) * .12, 0, 0, Math.PI, 0))); }
    else if (k === 'ferris') { /* 3D.322 a real county-fair wheel is 16 to 27 m tall: about 12 units across here (was 6) */ const rad = t.rad || 5.6, hy = rad + 1.3, leg = rad * .55, nn = 16; for (const z of [-.9, .9]) { b(.22, Math.hypot(hy, leg) + .2, .22, '#5d6570', -leg / 2, hy / 2, z, 0, 0, -Math.atan2(leg, hy)); b(.22, Math.hypot(hy, leg) + .2, .22, '#5d6570', leg / 2, hy / 2, z, 0, 0, Math.atan2(leg, hy)); b(leg * .55, .14, .14, '#5d6570', 0, hy * .5, z); b(.5, .3, .5, '#3d4046', -leg, .15, z); b(.5, .3, .5, '#3d4046', leg, .15, z); } c(.26, .26, 2.2, '#3d4046', 0, hy, 0, 10, PI2); c(.7, .7, .2, '#e0b23a', 0, hy, .62, 12, PI2); c(.7, .7, .2, '#e0b23a', 0, hy, -.62, 12, PI2);
      for (let i = 0; i < nn; i++) { const a = i / nn * 6.283, a2 = (i + 1) / nn * 6.283, ch = 2 * rad * Math.sin(3.1416 / nn); for (const z of [-.55, .55]) { b(ch, .1, .1, i % 2 ? '#c94a3a' : '#f2ead8', (Math.cos(a) + Math.cos(a2)) * rad / 2, hy + (Math.sin(a) + Math.sin(a2)) * rad / 2, z, 0, 0, (a + a2) / 2 + PI2); b(ch * .62, .07, .07, '#e0b23a', (Math.cos(a) + Math.cos(a2)) * rad * .31, hy + (Math.sin(a) + Math.sin(a2)) * rad * .31, z, 0, 0, (a + a2) / 2 + PI2); b(rad, .06, .06, '#8a8f96', Math.cos(a) * rad / 2, hy + Math.sin(a) * rad / 2, z, 0, 0, a); c(.07, .07, .06, '#fff6c8', Math.cos(a) * rad, hy + Math.sin(a) * rad, z * 1.12, 6, PI2); }
        b(.08, .08, 1.2, '#8a8f96', Math.cos(a) * rad, hy + Math.sin(a) * rad, 0); const gc = ['#c94a3a', '#e0b23a', '#3a6ac9', '#3aa04a'][i % 4], gx = Math.cos(a) * rad, gy = hy + Math.sin(a) * rad; b(.05, .5, .05, '#5d6570', gx, gy - .25, 0); b(.9, .45, .8, gc, gx, gy - .72, 0); b(.96, .06, .86, '#f2ead8', gx, gy - .47, 0); b(1.0, .06, .9, gc, gx, gy - .2, 0, 0, 0, 0); }
      b(leg * 2 + 1.6, .2, 3.0, '#6a4a2e', 0, .1, 0); b(1.6, .5, .1, '#c94a3a', 0, .55, 1.5); b(1.1, 1.3, 1.0, '#3a6ac9', leg + 1.2, .65, 1.2); b(1.3, .1, 1.2, '#f2ead8', leg + 1.2, 1.35, 1.2); for (let i = 0; i < 5; i++) { b(.07, .9, .07, '#8a8f96', -leg + i * leg * .5, .45, 1.9); } b(leg * 2, .06, .06, '#8a8f96', 0, .85, 1.9); }
    else if (k === 'booth') { b(1.1, 1.3, 1.1, t.col || '#3a6ac9', 0, .65, 0); b(.9, .4, .04, '#22252a', 0, .95, .56); b(1.4, .1, 1.4, '#f2ead8', 0, 1.4, 0); b(1.3, .2, .05, '#e0b23a', 0, 1.6, .6); for (let i = 0; i < 5; i++) b(.22, 1.3, .03, '#f2ead8', -.44 + i * .22, .65, -.56, 0, 0, 0); }
    else if (k === 'pumpkins') { for (let i = 0; i < (t.n || 6); i++) { const a = hash(t.x * 5 + i, t.y * 9), d2 = hash(t.y * 3 + i, t.x * 7), r0 = .14 + a * .14; Q.put(new THREE.IcosahedronGeometry(r0, 1), i % 4 === 3 ? '#b8732a' : '#e0862a', M4(cx, 0, cz, ry).multiply(M4((a - .5) * 1.5, r0 * .8, (d2 - .5) * 1.3, 0, 0, 0, 1, .8, 1))); c(.02, .03, .1, '#5a6a2a', (a - .5) * 1.5, r0 * 1.6 + .03, (d2 - .5) * 1.3, 5); } }
    else if (k === 'haybale') { for (let i = 0; i < (t.n || 2); i++) { b(1.0, .5, .55, i % 2 ? '#d2b04e' : '#c9a644', (i % 2) * .15 - (i > 1 ? .5 : 0), .25 + (i > 1 ? .5 : 0) * 0 + Math.floor(i / 2) * .5, i % 2 ? .6 : 0, i * .2); } for (let i = 0; i < 5; i++) b(.5, .012, .05, '#d9b858', (hash(t.x + i, t.y) - .5) * 2, .07, (hash(t.y + i, t.x) - .5) * 2, i * 1.3); }
    else if (k === 'balloons') { c(.02, .02, 1.0, '#8a6a44', 0, .5, 0, 5); for (const [dx, dy, dz, col] of [[0, 1.5, 0, '#c94a3a'], [.2, 1.3, .1, '#e0b23a'], [-.18, 1.35, -.08, '#3a6ac9'], [.05, 1.15, -.2, '#3aa04a']]) { Q.put(new THREE.IcosahedronGeometry(.17, 1), col, M4(cx + dx, dy, cz + dz, 0, 0, 0, 1, 1.2, 1)); } }
    else if (k === 'fairarch') { for (const z of [-2.4, 2.4]) { b(.5, 3.0, .5, '#c94a3a', 0, 1.5, z); for (let i = 0; i < 3; i++) b(.52, .3, .52, '#f2ead8', 0, .5 + i * 1.0, z); } b(.4, .9, 5.4, '#e0b23a', 0, 3.3, 0); b(.44, .5, 3.6, '#c94a3a', 0, 3.3, 0); for (let i = 0; i < 7; i++) c(.1, .1, .08, '#fff6c8', .24, 3.3, -1.5 + i * .5, 8, 0, PI2); Q.put(new THREE.IcosahedronGeometry(.34, 1), '#c9412e', M4(cx, 4.1, cz)); c(.03, .04, .12, '#5a6a2a', 0, 4.45, 0, 5); }
    else if (k === 'backdrop') { const len = n * T; for (let i = 0; i < n * 4; i++) b(len / (n * 4), 1.6, .06, i % 2 ? '#c94a3a' : '#f2ead8', -len / 2 + (i + .5) * len / (n * 4), .8, 0); b(len + .2, .16, .16, '#8a6a44', 0, 1.66, 0); Q.put(new THREE.IcosahedronGeometry(.42, 1), '#c9412e', M4(cx, 0, cz, ry).multiply(M4(0, 1.05, .1))); c(.5, .5, .04, '#e0b23a', 0, 1.05, .05, 14, PI2); }
    else if (k === 'pa') { b(.7, .6, .6, '#22252a', 0, .3, 0); b(.6, .55, .55, '#2e3136', 0, .88, 0); for (const y of [.3, .88]) c(.2, .2, .04, '#5d6066', 0, y, .31, 10, PI2); c(.04, .04, 1.6, '#5d6066', .5, .8, .2, 5); b(.34, .26, .3, '#33373c', .5, 1.55, .25); }
    else if (k === 'pen') { const w = (t.w || 2) * T, h = (t.h || 2) * T; for (const z of [-h / 2, h / 2]) for (const y of [.3, .65]) b(w, .07, .07, '#9a7a52', 0, y, z); for (const x of [-w / 2, w / 2]) for (const y of [.3, .65]) b(.07, .07, h, '#9a7a52', x, y, 0); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b(.1, .8, .1, '#6a4a2e', dx * w / 2, .4, dz * h / 2); b(w * .9, .02, h * .9, '#c9a644', 0, .066, 0); b(1.0, .25, .35, '#6a4a2e', 0, .14, -h / 2 + .4); b(.8, .2, .5, '#8a8478', .2, .16, .2, .5); }
    else if (k === 'applecrate') { for (const [dx, dy, dz, r] of [[0, .2, 0, 0], [.75, .2, .1, .2], [.3, .6, .05, .1]]) { b(.7, .38, .5, '#9a7a52', dx, dy, dz, r); for (let i = 0; i < 4; i++) b(.14, .1, .14, i % 3 ? '#c9412e' : '#8fae48', dx - .2 + (i % 2) * .34, dy + .22, dz - .1 + Math.floor(i / 2) * .2, r); } for (let i = 0; i < 4; i++) b(.12, .1, .12, '#8a2f24', -.6 - i * .2, .1, .4 - i * .15); }
    else if (k === 'track') { const len = n * T; for (const z of [-.3, .3]) b(len, .06, .06, '#5d6066', 0, .1, z); for (let i = 0; i < n * 2; i++) b(.14, .04, .9, '#5a4630', -len / 2 + (i + .5) * T / 2, .07, 0); }
    else if (k === 'ridecar') { b(1.1, .4, .7, t.col || '#5a2f5a', 0, .4, 0); b(.1, .5, .7, t.col || '#5a2f5a', -.5, .75, 0); b(.5, .1, .6, '#22252a', -.1, .5, 0); b(.3, .3, .5, '#c94a3a', .55, .55, 0, 0, 0, .5); for (const [dx, dz] of [[-.35, -.36], [.35, -.36], [-.35, .36], [.35, .36]]) c(.12, .12, .06, '#22252a', dx, .14, dz, 8, PI2); }
    else if (k === 'coffin') { b(1.6, .3, .6, '#4a3528', 0, .15, 0); b(1.5, .06, .52, '#5a4030', .15, .36, .12, .2); b(.4, .04, .08, '#b9b3a6', 0, .34, 0); b(.08, .04, .3, '#b9b3a6', 0, .34, 0); Q.put(new THREE.IcosahedronGeometry(.14, 0), '#e8dcc0', M4(cx, 0, cz, ry).multiply(M4(-.9, .14, .5))); for (let i = 0; i < 3; i++) b(.4, .05, .06, '#d2c8b0', -.8 + i * .1, .05, .7 + i * .12, i); }
    else if (k === 'appletree') { c(.12, .18, 1.3, '#5a3b23', 0, .65, 0, 7); Q.put(new THREE.IcosahedronGeometry(1.0, 1), '#5f8f3c', M4(cx, 1.8, cz)); Q.put(new THREE.IcosahedronGeometry(.7, 1), '#6fa048', M4(cx + .5, 2.2, cz + .3)); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b(.14, .14, .14, '#c9412e', Math.cos(a) * .85, 1.5 + (i % 3) * .3, Math.sin(a) * .85); } for (let i = 0; i < 4; i++) b(.12, .1, .12, '#a8362a', Math.cos(i * 2.1) * 1.0, .1, Math.sin(i * 2.1) * 1.0); }
    else if (k === 'tractor') { b(1.6, .7, .9, '#3a8a4a', .3, .9, 0); b(.8, .9, .9, '#3a8a4a', -.7, 1.3, 0); b(.7, .5, .8, '#56707c', -.7, 1.45, 0); for (const z of [-.6, .6]) { c(.6, .6, .3, '#22252a', -.7, .6, z, 12, PI2); c(.3, .3, .3, '#e0b23a', -.7, .6, z * 1.02, 8, PI2); c(.34, .34, .24, '#22252a', .9, .34, z, 10, PI2); } c(.06, .06, .7, '#3d4046', .8, 1.5, 0, 6); b(2.4, .12, 1.3, '#8a6a44', -2.9, .6, 0); b(2.4, .4, .06, '#9a7a52', -2.9, .85, .64); b(2.4, .4, .06, '#9a7a52', -2.9, .85, -.64); for (const z of [-.7, .7]) c(.3, .3, .2, '#22252a', -2.9, .3, z, 10, PI2); b(.9, .4, .5, '#d2b04e', -2.6, .9, 0); b(.9, .4, .5, '#c9a644', -3.4, .9, .1, .3); }
    /* 3D.318 the depot's pieces */
    else if (k === 'snowdrift') { const s = t.s || 1; for (const [dx, dz, r0] of [[0, 0, .9], [.8, .2, .6], [-.7, -.2, .55], [.2, .7, .5]]) Q.put(new THREE.IcosahedronGeometry(r0 * s, 1), '#f2f6f8', M4(cx, 0, cz, ry).multiply(M4(dx * s, .02, dz * s, 0, 0, 0, 1.3, .38, 1))); }
    else if (k === 'atruck') { b(1.5, 1.2, 1.7, '#5f6b45', 1.9, .95, 0); b(.5, .5, 1.5, '#56707c', 2.4, 1.25, 0); b(3.2, .25, 1.7, '#4a5538', -.4, .6, 0); b(3.1, 1.3, 1.66, t.canvas === 0 ? '#5f6b45' : '#7a7f5a', -.45, 1.4, 0); for (let i = 0; i < 4; i++) b(.06, 1.32, 1.7, '#5a5f40', -1.8 + i * .9, 1.4, 0); for (const [dx, dz] of [[-1.6, -.8], [-1.6, .8], [-.7, -.8], [-.7, .8], [1.9, -.8], [1.9, .8]]) c(.42, .42, .3, '#22252a', dx, .42, dz, 10, PI2); b(.08, .3, 1.5, '#3d4046', 2.7, .5, 0); if (t.snow !== 0) b(3.0, .1, 1.5, '#f2f6f8', -.45, 2.1, 0); }
    else if (k === 'jeep') { b(2.4, .5, 1.3, '#5f6b45', 0, .6, 0); b(.9, .4, 1.3, '#5f6b45', .75, .95, 0); b(.05, .5, 1.2, '#56707c', .25, 1.2, 0, 0, 0, -.2); for (const [dx, dz] of [[-.8, -.66], [-.8, .66], [.8, -.66], [.8, .66]]) c(.34, .34, .24, '#22252a', dx, .34, dz, 10, PI2); c(.3, .3, .2, '#22252a', -1.3, .75, 0, 10, 0, PI2); b(.9, .3, .5, '#3d4046', -.6, .95, 0); b(.3, .3, .03, '#f2f6f8', .9, .9, .66); }
    else if (k === 'acrates') { for (const [dx, dy, dz, r, s] of [[0, .22, 0, 0, 1], [.85, .22, .1, .15, 1], [.35, .64, .05, .1, .9], [-.7, .16, .4, .5, .7]]) { b(.8 * s, .42 * s, .6 * s, '#5f6b45', dx, dy, dz, r); b(.82 * s, .06, .62 * s, '#4a5538', dx, dy + .1, dz, r); b(.3 * s, .12, .02, '#e8e4cc', dx, dy, dz + .31 * s, r); } }
    else if (k === 'sandbags') { for (let r = 0; r < 3; r++) for (let i = 0; i < n * 5 - r; i++) b(.44, .2, .5, (i + r) % 2 ? '#b5a47a' : '#a89870', -n * T * .45 + r * .22 + i * .46, .1 + r * .2, 0); b(n * T * .8, .06, .4, '#f2f6f8', 0, .68, 0); }
    else if (k === 'flagp') { c(.05, .06, 3.6, '#c9c9c9', 0, 1.8, 0, 6); b(1.0, .6, .04, t.col || '#5f6b45', .55, 3.25, 0); b(1.0, .2, .05, '#e8e4cc', .55, 3.25, 0); c(.32, .38, .22, '#8a8a84', 0, .11, 0, 8); }
    else if (k === 'ruts') { const len = t.len || 6; for (const z of [-.5, .5]) { b(len, .012, .22, '#b9c2c8', 0, .066, z); b(len * .8, .013, .1, '#8f989e', .2, .067, z + .03); } }
    else if (k === 'iceblocks') { for (const [dx, dy, dz] of [[0, .25, 0], [.75, .25, .05], [.35, .75, 0], [1.5, .25, -.05], [1.1, .75, .05]]) b(.7, .5, .6, '#bfe6f2', dx, dy, dz); for (const [dx, dz] of [[.3, .5], [1.2, .55]]) b(.4, .06, .3, '#dff4fa', dx, .04, dz, .4); }
    else if (k === 'locker') { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .62; b(.6, 1.5, .45, i % 3 === 1 ? '#6f7f8a' : '#5f6f7a', x, .75, 0); b(.03, 1.3, .02, '#3d4046', x + .2, .75, .24); b(.3, .1, .02, '#3d4046', x, 1.25, .24); } }
    else if (k === 'heli') { const col = t.col || '#5f6b45'; Q.put(new THREE.IcosahedronGeometry(1.0, 1), col, M4(cx, 0, cz, ry).multiply(M4(0, 1.3, 0, 0, 0, 0, 1.7, 1, 1))); b(1.0, .7, 1.3, '#56707c', 1.2, 1.4, 0); b(3.2, .3, .3, col, -2.6, 1.5, 0, 0, 0, .08); b(.1, .9, .5, col, -4.1, 1.9, 0); c(.4, .4, .04, '#3d4046', -4.1, 2.0, .3, 10, PI2); c(.08, .08, .5, '#3d4046', 0, 2.3, 0, 6); for (let i = 0; i < 4; i++) b(4.6, .04, .22, '#2e3136', Math.cos(i * PI2 + .4) * 2.3, 2.56 - (i % 2) * .5, Math.sin(i * PI2 + .4) * 2.3, -(i * PI2 + .4), 0, i % 2 ? -.22 : 0); for (const z of [-.8, .8]) { b(2.4, .08, .08, '#3d4046', .1, .2, z); for (const x of [-.6, .7]) b(.06, .7, .06, '#3d4046', x, .55, z * .9); } b(1.6, .1, 1.6, '#f2f6f8', -.2, 2.1, 0); }
    else if (k === 'radar') { b(1.6, 1.0, 1.6, '#8a8f96', 0, .5, 0); c(.1, .1, 1.4, '#5d6570', 0, 1.7, 0, 6); Q.put(new THREE.ConeGeometry(1.5, .6, 14, 1, true), '#d8dde0', M4(cx, 2.7, cz, .6, -1.0)); c(.03, .03, 1.0, '#5d6570', .3, 2.9, .5, 5, -1.0); b(1.7, .1, 1.7, '#f2f6f8', 0, 1.05, 0); }
    /* 3D.319 lab and office pieces */
    else if (k === 'labbench') { const w = n * 1.2; b(w, .8, .6, '#e6eaec', 0, .4, 0); b(w + .06, .05, .68, '#3d4a52', 0, .83, 0); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.2; c(.07, .1, .22, ['#8fd0a0', '#d0c26a', '#9ab8d8'][i % 3], x - .3, .97, .08, 8); c(.03, .03, .16, '#dfeef2', x - .3, 1.15, .08, 6); b(.28, .05, .2, '#2e3338', x + .22, .88, 0); b(.07, .3, .07, '#2e3338', x + .3, 1.02, -.04); b(.07, .07, .22, '#dfe8ec', x + .22, 1.14, 0, 0, .5); b(.34, .04, .1, '#b9c2c8', x - .05, .87, -.2); for (let j = 0; j < 4; j++) c(.018, .018, .14, j % 2 ? '#c9412e' : '#6ad08a', x - .17 + j * .08, .95, -.2, 5); } }
    else if (k === 'fumehood') { b(1.3, .8, .7, '#dfe4e6', 0, .4, 0); b(1.36, .05, .74, '#3d4a52', 0, .83, 0); b(1.3, 1.0, .06, '#cfd6d9', 0, 1.35, -.32); for (const x of [-.62, .62]) b(.06, 1.0, .7, '#cfd6d9', x, 1.35, 0); b(1.3, .14, .7, '#b9c2c8', 0, 1.9, 0); b(1.18, .36, .03, '#a8d4dc', 0, 1.62, .33); c(.09, .11, .2, '#d0c26a', -.2, .96, 0, 8); c(.12, .12, .5, '#8a9499', .3, 2.2, -.1, 8); }
    else if (k === 'tube') { const g2 = t.col || '#7fd6a4'; c(.46, .5, .26, '#4a5560', 0, .13, 0, 12); c(.42, .42, .14, '#33373c', 0, .33, 0, 12); if (t.broken) { c(.38, .38, .34, g2, 0, .56, 0, 10); c(.95, .95, .02, '#5fae6a', .3, .035, .25, 12); for (let i = 0; i < 6; i++) b(.12, .02, .16, '#cfeee0', .5 * Math.cos(i * 1.3) + .2, .05, .6 * Math.sin(i * 1.3) + .3, i); } else { c(.38, .38, 1.25, g2, 0, 1.02, 0, 10); b(.2, .62, .18, '#4f6a54', 0, .85, 0); c(.11, .11, .2, '#4f6a54', 0, 1.26, 0, 6); c(.44, .44, .16, '#4a5560', 0, 1.72, 0, 12); } b(.3, .22, .1, '#22252a', 0, .32, .46); b(.08, .05, .11, '#6ad08a', -.06, .34, .47); b(.08, .05, .11, RED, .07, .34, .47); }
    else if (k === 'serverrack') { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .72; b(.68, 1.75, .8, '#2e3338', x, .88, 0); for (let j = 0; j < 6; j++) { b(.56, .16, .03, '#454c54', x, .3 + j * .26, .41); b(.05, .04, .04, (i + j) % 3 ? '#6ad08a' : '#e0b23a', x - .2, .3 + j * .26, .42); } } }
    else if (k === 'biosign') { b(.56, .56, .04, '#e0b23a', 0, 1.2, 0); c(.15, .15, .05, '#22252a', 0, 1.2, .01, 10, PI2); c(.07, .07, .06, '#e0b23a', 0, 1.2, .012, 8, PI2); for (let i = 0; i < 3; i++) b(.1, .1, .05, '#22252a', .17 * Math.sin(i * 2.094), 1.2 + .17 * Math.cos(i * 2.094), .01); }
    else if (k === 'shower') { b(1.0, .03, 1.0, '#e0b23a', 0, .05, 0); for (const x of [-.48, .48]) b(.05, 1.9, .05, '#e0b23a', x, .95, -.4); b(1.0, .05, .05, '#e0b23a', 0, 1.9, -.4); b(.05, .05, .5, '#e0b23a', 0, 1.9, -.15); c(.16, .1, .08, '#b9c2c8', 0, 1.82, .1, 8); b(.3, .24, .04, '#3aa04a', 0, 1.5, -.42); }
    else if (k === 'frontdesk') { const col = t.col || '#3c78c9'; b(3.2, .95, .7, '#e8ecee', 0, .48, 0); b(3.3, .07, .82, '#3d4a52', 0, .99, 0); b(3.2, .16, .04, col, 0, .62, .36); b(.44, .3, .05, '#22252a', -.8, 1.2, -.12); b(.44, .3, .05, '#22252a', .7, 1.2, -.12); b(.5, .03, .35, '#ffffff', -.1, 1.04, .05, .2); }
    else if (k === 'sofa') { const col = t.col || '#5a6f8a'; b(1.7, .34, .72, col, 0, .27, 0); b(1.7, .5, .18, col, 0, .62, -.3); for (const x of [-.8, .8]) b(.16, .5, .72, col, x, .38, 0); b(.74, .08, .5, '#7d92ac', -.38, .47, .06); b(.74, .08, .5, '#7d92ac', .38, .47, .06); }
    else if (k === 'turnstile') { for (let i = 0; i <= n; i++) { const x = (i - n / 2) * 1.0; b(.24, .95, 1.0, '#8a9499', x, .48, 0); b(.26, .05, 1.02, '#3d4a52', x, .97, 0); b(.1, .06, .1, i % 2 ? RED : '#6ad08a', x, 1.01, .3); if (i < n) b(.74, .05, .05, '#d8dde0', x + .5, .7, 0, 0, 0, i % 2 ? .0 : .5); } }
    else if (k === 'cubicle') { const pc = t.col || '#8a97a8'; b(1.6, 1.15, .06, pc, 0, .58, -.72); b(.06, 1.15, 1.44, pc, -.78, .58, 0); b(1.6, .05, .08, '#5d6570', 0, 1.17, -.72); b(1.46, .06, .62, '#c9b48a', 0, .64, -.38); for (const x of [-.66, .66]) b(.05, .62, .56, '#8a9499', x, .31, -.38); b(.44, .3, .05, '#22252a', .1, .95, -.56); b(.38, .24, .06, '#56707c', .1, .95, -.55); b(.06, .12, .06, '#22252a', .1, .74, -.56); b(.4, .03, .14, '#dfe0dc', .1, .69, -.3); b(.26, .03, .2, '#ffffff', -.4, .69, -.36, .3); b(.44, .07, .44, '#33373c', .05, .42, .22, t.v ? .6 : .1); b(.44, .46, .07, '#33373c', .05, .68, .44, t.v ? .6 : .1); c(.04, .04, .4, '#22252a', .05, .2, .22, 6); }
    else if (k === 'filecab') { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .56, hh = hash(i * 7 + Math.round(t.x * 3), Math.round(t.y * 5)); b(.54, 1.3, .62, i % 2 ? '#8f968f' : '#9aa19a', x, .65, 0); for (let j = 0; j < 4; j++) { const open = hh > .55 && j === Math.floor(hh * 40) % 4; b(.46, .26, open ? .5 : .03, '#aab1aa', x, .2 + j * .31, open ? .5 : .32); b(.16, .04, .04, '#5d6570', x, .24 + j * .31, open ? .76 : .34); if (open) b(.4, .06, .44, '#f2f0e8', x, .34 + j * .31, .5); } } }
    else if (k === 'shelves') { const w = n * 1.2; for (const x of [-w / 2, w / 2]) b(.06, 1.8, .5, '#6f7a80', x, .9, 0); for (let j = 0; j < 4; j++) { b(w, .04, .5, '#8a9499', 0, .12 + j * .5, 0); for (let i = 0; i < n * 3; i++) { const hh = hash(i * 5 + j * 11 + Math.round(t.x * 7), j + Math.round(t.y * 3)); if (hh < .2) continue; b(.32, .3 + hh * .1, .4, hh > .7 ? '#b89a68' : hh > .45 ? '#a88a58' : '#c9b48a', -w / 2 + .24 + i * .39, .3 + j * .5, 0); b(.14, .1, .02, '#f2f0e8', -w / 2 + .24 + i * .39, .32 + j * .5, .21); } } }
    else if (k === 'shredder') { b(.6, .7, .5, '#4a4f55', 0, .35, 0); b(.64, .14, .54, '#33373c', 0, .77, 0); b(.4, .02, .06, '#111417', 0, .85, 0); b(.06, .04, .06, RED, .22, .85, .18); b(.36, .3, .02, '#f2f0e8', 0, .98, 0, 0, .12); c(.12, .62, .3, '#f2f0e8', .15, .15, .62, 9); for (let i = 0; i < 9; i++) b(.04, .015, .34, i % 3 ? '#f2f0e8' : '#e4dfd0', .2 + .7 * Math.cos(i * 2.1), .04, .6 + .55 * Math.sin(i * 1.7), i * .7); }
    else if (k === 'paperpile') { const s = t.s || 1; c(.14 * s, 1.0 * s, .5 * s, '#f2f0e8', 0, .25 * s, 0, 10); c(.1 * s, .6 * s, .32 * s, '#e4dfd0', .8 * s, .16 * s, .4 * s, 8); c(.08 * s, .45 * s, .22 * s, '#f7f5ee', -.7 * s, .11 * s, .5 * s, 8); for (let i = 0; i < 22; i++) b(.05, .015, .4, i % 3 ? '#f2f0e8' : '#e4dfd0', (1.0 + (i % 3) * .3) * s * Math.cos(i * 2.4), .04, (1.0 + (i % 4) * .25) * s * Math.sin(i * 1.3), i * .9); }
    else if (k === 'copier') { b(.85, .85, .62, '#dfe0dc', 0, .43, 0); b(.9, .12, .66, '#bfc3c4', 0, .92, 0); b(.3, .05, .2, '#33373c', .22, 1.0, .18, 0, .3); b(.5, .04, .4, '#dfe0dc', -.66, .6, 0); b(.4, .02, .3, '#ffffff', -.66, .63, 0, .1); b(.7, .02, .04, '#8a9499', 0, .3, .32); b(.7, .02, .04, '#8a9499', 0, .55, .32); }
    else if (k === 'watercooler') { b(.36, .95, .36, '#eef2f2', 0, .48, 0); c(.16, .16, .42, '#9fd0e8', 0, 1.18, 0, 10); c(.06, .16, .08, '#9fd0e8', 0, .99, 0, 8); b(.06, .06, .06, '#3c78c9', -.07, .72, .19); b(.06, .06, .06, RED, .07, .72, .19); }
    else if (k === 'boardtable') { const w = n * 1.2; b(w, .08, 1.3, '#5a3f2a', 0, .72, 0); b(w * .7, .68, .3, '#4a3322', 0, .34, 0); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = (i - (n - 1) / 2) * 1.2, tip = hash(i * 3 + s + 2, Math.round(t.x)) > .75; if (tip) { b(.46, .46, .08, '#2e3338', x, .12, s * 1.25); b(.46, .08, .46, '#2e3338', x, .26, s * 1.45); } else { b(.46, .08, .46, '#2e3338', x, .44, s * .95); b(.46, .5, .08, '#2e3338', x, .72, s * 1.16); c(.04, .04, .42, '#22252a', x, .21, s * .95, 6); } b(.26, .02, .2, '#ffffff', x + .1, .78, s * .4, i * .4); } b(.3, .06, .3, '#22252a', 0, .79, 0); }
    else if (k === 'stairs') { const st = 8; for (let i = 0; i < st; i++) { const h = .2 * (i + 1), x = -1.4 + i * .4; b(.4, h, 1.7, i % 2 ? '#8f8a7c' : '#a39d8c', x, h / 2, 0); b(.07, .04, 1.7, '#3d4a52', x - .17, h + .02, 0); for (const z of [-.88, .88]) { b(.4, h + .55, .07, '#6f6a5e', x, (h + .55) / 2, z); b(.42, .06, .1, '#3d4a52', x, h + .58, z); } } b(.7, 1.6, 1.86, '#a39d8c', 2.15, .8, 0); b(.06, .5, .7, '#3aa04a', 2.52, 2.0, 0); b(.07, .1, .4, '#ffffff', 2.53, 2.0, 0); b(.07, .3, .1, '#ffffff', 2.53, 2.05, 0); }
    else if (k === 'whiteboard') { b(1.7, 1.0, .05, '#8a9499', 0, 1.15, 0); b(1.6, .9, .06, '#f6f8f8', 0, 1.15, .005); for (let i = 0; i < 5; i++) b(.5 + hash(i, Math.round(t.x * 3)) * .7, .03, .07, ['#3c78c9', RED, '#22252a', '#3aa04a', RED][i], -.25 + hash(i + 4, Math.round(t.y * 3)) * .4, 1.45 - i * .15, .008); b(1.6, .05, .12, '#8a9499', 0, .66, .05); }
    else if (k === 'vaultdoor') { b(1.9, 1.7, .22, '#6f7a80', 0, .85, 0); c(.68, .68, .16, '#8a9499', 0, .9, .14, 16, PI2); c(.3, .3, .1, '#5d6570', 0, .9, .24, 12, PI2); for (let i = 0; i < 4; i++) b(.9, .07, .07, '#b9c2c8', 0, .9, .3, 0, 0, i * .785); for (const y of [.45, 1.35]) b(.16, .3, .14, '#5d6570', -.86, y, .16); }
    else if (k === 'sign') { const col = t.col || '#2f6f8a', w = t.w || 2.6; for (const x of [-w * .36, w * .36]) b(.12, 1.2, .12, '#5d6570', x, .6, 0); b(w, .95, .16, col, 0, 1.55, 0); b(w * .86, .1, .18, '#ffffff', 0, 1.3, 0); b(w * .5, .2, .18, '#ffffff', -w * .14, 1.68, 0); c(.2, .2, .2, t.dot || '#6ad08a', w * .3, 1.68, 0, 10, PI2); }
    else if (k === 'guardbooth') { b(1.5, 1.9, 1.5, '#dfe4e6', 0, .95, 0); b(1.54, .6, 1.54, '#56707c', 0, 1.3, 0); b(1.56, .14, 1.56, '#e0b23a', 0, .85, 0); b(1.8, .1, 1.8, '#4a5560', 0, 1.95, 0); c(.07, .07, 1.0, '#e0b23a', 1.0, .5, .9, 6); b(3.2, .1, .1, '#f2f2f2', 2.5, .95, .9, 0, 0, t.up ? .9 : 0); for (let i = 0; i < 3; i++) b(.4, .11, .11, RED, 1.6 + i * 1.0, .95, .9, 0, 0, t.up ? .9 : 0); }
    else if (k === 'bookcase') { const w = n * 1.1; b(w, 1.8, .36, '#6a4a2e', 0, .9, 0); for (let j = 0; j < 4; j++) { b(w - .1, .34, .04, '#3a2a1c', 0, .3 + j * .42, .17); for (let i = 0; i < n * 6; i++) { const hh = hash(i * 3 + j * 7 + Math.round(t.x * 5), j * 2 + Math.round(t.y * 3)); if (hh < .14) continue; b(.14, .24 + hh * .08, .06, ['#7d2f2a', '#2f4f6a', '#3a5a3a', '#8a6a2a', '#4a3a5a'][Math.floor(hh * 50) % 5], -w / 2 + .14 + i * .172, .28 + j * .42, .18); } } }
    /* 3D.322 fairground pieces */
    else if (k === 'gamebooth') { const col = t.col || '#c94a3a'; b(2.2, .9, .3, '#f2ead8', 0, .45, .55); for (let i = 0; i < 6; i++) b(.37, .9, .04, i % 2 ? col : '#f2ead8', -.92 + i * .37, .45, .71); b(2.2, 2.0, .08, '#8a6a44', 0, 1.0, -.6); for (const x of [-1.08, 1.08]) { b(.08, 2.0, 1.3, '#8a6a44', x, 1.0, 0); } b(2.5, .1, 1.7, col, 0, 2.08, .1, 0, .18); for (let i = 0; i < 7; i++) b(.36, .12, 1.72, i % 2 ? '#f2ead8' : col, -1.08 + i * .36, 2.1, .1, 0, .18); for (let i = 0; i < 5; i++) { const pc = ['#e58fb0', '#e0b23a', '#7fb7e0', '#9fd08f', '#c9a0e0'][i]; Q.put(new THREE.IcosahedronGeometry(.17, 0), pc, M4(cx, 0, cz, ry).multiply(M4(-.8 + i * .4, 1.62, -.5))); b(.2, .22, .16, pc, -.8 + i * .4, 1.38, -.5); } for (let i = 0; i < 4; i++) c(.08, .08, .22, ['#3a6ac9', '#f2ead8'][i % 2], -.6 + i * .4, 1.0, .5, 8); b(1.6, .22, .05, '#e0b23a', 0, 2.36, .86); }
    else if (k === 'foodcart') { const col = t.col || '#e0b23a'; b(1.4, .7, .8, '#f2ead8', 0, .65, 0); b(1.42, .16, .82, col, 0, .4, 0); for (const z of [-.44, .44]) c(.3, .3, .07, '#22252a', -.3, .3, z, 12, PI2); b(.06, .5, .06, '#5d6570', .62, .25, 0); b(.5, .5, .5, '#cfeef2', -.3, 1.25, 0); b(.4, .22, .4, '#f7e08a', -.3, 1.13, 0); b(.54, .08, .54, RED, -.3, 1.54, 0); c(.03, .03, 1.5, '#8a8f96', .4, 1.5, 0, 5); Q.put(new THREE.ConeGeometry(1.1, .45, 8), RED, M4(cx, 2.3, cz, .39)); for (let i = 0; i < 3; i++) c(.05, .09, .2, '#f2ead8', .25 + i * .14, 1.1, .2, 6); }
    else if (k === 'striker') { b(.9, .14, .9, '#6a4a2e', 0, .07, 0); b(.3, 3.6, .14, '#c94a3a', 0, 1.9, -.2); for (let i = 0; i < 9; i++) b(.32, .05, .15, '#f2ead8', 0, .5 + i * .36, -.2); c(.26, .26, .12, '#e0b23a', 0, 3.8, -.2, 10, PI2); b(.4, .16, .4, '#3d4046', 0, .2, .2); b(.08, .9, .08, '#8a6a44', .5, .3, .3, 0, 0, 1.2); b(.26, .2, .2, '#3d4046', .9, .16, .3); }
    else if (k === 'picnic') { b(1.8, .07, .8, '#b0895a', 0, .72, 0); for (const z of [-.72, .72]) b(1.8, .06, .3, '#a37c50', 0, .44, z); for (const x of [-.7, .7]) { b(.08, .76, .08, '#8a6a44', x, .36, -.3, 0, .35); b(.08, .76, .08, '#8a6a44', x, .36, .3, 0, -.35); b(.08, .06, 1.6, '#8a6a44', x, .4, 0); } if (t.v) { c(.07, .07, .2, RED, .3, .86, .1, 6); b(.3, .04, .3, '#f2ead8', -.3, .78, 0, .3); } }
    else if (k === 'portaloo') { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.1; b(1.0, 2.0, 1.0, i % 2 ? '#3a8a9a' : '#3a6ac9', x, 1.0, 0); b(1.06, .12, 1.06, '#e8ecee', x, 2.06, 0); b(.7, 1.6, .04, '#e8ecee', x, .95, .51); b(.08, .16, .05, '#22252a', x + .25, 1.0, .54); } }
    else if (k === 'carousel') { c(2.3, 2.3, .22, '#c94a3a', 0, .11, 0, 16); c(2.2, 2.2, .06, '#f2ead8', 0, .25, 0, 16); c(.3, .3, 2.4, '#e0b23a', 0, 1.4, 0, 10); Q.put(new THREE.ConeGeometry(2.6, .9, 12), '#c94a3a', M4(cx, 3.05, cz)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; b(.5, .2, .05, i % 2 ? '#f2ead8' : '#e0b23a', Math.cos(a) * 2.45, 2.55, Math.sin(a) * 2.45, -a + PI2); } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3, x = Math.cos(a) * 1.55, z = Math.sin(a) * 1.55, hc = ['#f2ead8', '#d9b08a', '#8a6a5a'][i % 3], up = i % 2 ? .25 : 0; c(.03, .03, 2.3, '#e0b23a', x, 1.4, z, 5); b(.7, .3, .24, hc, x, .85 + up, z, -a); b(.2, .34, .2, hc, x + Math.sin(a) * .34 * 1, 1.08 + up, z - Math.cos(a) * .34, -a); for (const d of [-.22, .22]) b(.07, .4, .07, hc, x + Math.sin(a) * d, .52 + up, z - Math.cos(a) * d); b(.3, .06, .26, RED, x, 1.02 + up, z, -a); } c(.22, .22, .3, '#e0b23a', 0, 3.6, 0, 8); }
    /* 3D.323 depot pieces */
    else if (k === 'workbench') { b(1.8, .1, .7, '#8a6a44', 0, .85, 0); b(1.7, .5, .6, '#5f6b45', 0, .3, 0); for (const x of [-.82, .82]) b(.08, .85, .62, '#3d4046', x, .42, 0); b(1.8, .9, .05, '#7a7f76', 0, 1.4, -.33); for (let i = 0; i < 6; i++) b(.06, .3 + (i % 3) * .08, .03, i % 2 ? '#c9412e' : '#b9c2c8', -.7 + i * .28, 1.45, -.3); b(.3, .22, .24, '#3d4046', .55, 1.0, .1); b(.12, .1, .34, '#5d6570', .55, 1.12, .2); b(.4, .16, .3, '#c9412e', -.45, .98, .05); }
    else if (k === 'toolchest') { b(.9, .8, .5, '#b0332a', 0, .55, 0); b(.94, .06, .54, '#22252a', 0, .97, 0); for (let i = 0; i < 4; i++) { b(.8, .02, .02, '#22252a', 0, .3 + i * .18, .26); b(.3, .04, .03, '#b9c2c8', 0, .36 + i * .18, .27); } for (const [dx, dz] of [[-.36, -.18], [.36, -.18], [-.36, .18], [.36, .18]]) c(.07, .07, .05, '#22252a', dx, .08, dz, 8, PI2); }
    else if (k === 'jerrycans') { for (let i = 0; i < (t.n || 4); i++) { const x = (i % 3) * .3 - .3, z = Math.floor(i / 3) * .42; b(.24, .5, .36, i % 4 === 3 ? '#b0332a' : '#5f6b45', x, .25, z, 0, 0, i === 3 ? 1.57 : 0); b(.1, .06, .1, '#3d4046', x - .05, .53, z); } }
    else if (k === 'pallet') { b(1.3, .12, 1.1, '#9a7a52', 0, .06, 0); for (let i = 0; i < 3; i++) b(1.3, .03, .2, '#8a6a44', 0, .135, -.4 + i * .4); if (t.v !== 0) { b(1.2, .7, 1.0, t.col || '#6f7a55', 0, .5, 0); b(1.22, .04, 1.02, '#3d4046', 0, .5, 0); b(.04, .72, 1.02, '#3d4046', 0, .5, 0); if (t.tarp) b(1.3, .1, 1.1, '#f4f8fa', 0, .9, 0); } }
    /* 3D.324 greenhouse pieces */
    else if (k === 'growbench') { const len = n * 1.2; b(len, .06, 1.1, '#9aa39a', 0, .78, 0); for (const z of [-.54, .54]) b(len, .1, .04, '#7a857a', 0, .95, z); for (let i = 0; i <= n; i++) for (const z of [-.45, .45]) b(.06, .78, .06, '#7a857a', -len / 2 + i * 1.2 * (len / (n * 1.2)), .39, z); b(len, .04, .9, '#7a857a', 0, .3, 0);
      for (let i = 0; i < n * 2; i++) { const hh = hash(i * 3 + Math.round(t.x * 5), Math.round(t.y * 7)), x = -len / 2 + .3 + i * .6; b(.52, .07, .9, '#2e2a28', x, .84, 0); if (hh < .18) continue; for (let j = 0; j < 4; j++) { const g2 = hash(i * 7 + j, Math.round(t.x * 3 + t.y)); b(.36, .12 + g2 * .34, .16, hh > .75 ? '#8a8f4a' : g2 > .5 ? '#5f9a5c' : '#4d8a52', x, .92 + g2 * .17, -.33 + j * .22); } } for (let i = 0; i < n; i++) c(.12, .09, .2, '#a0613c', -len / 2 + .5 + i * 1.1, .42, .1, 7); }
    else if (k === 'hangbasket') { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.1, dead = hash(i + Math.round(t.x * 3), Math.round(t.y * 3)) > .6; c(.012, .012, .5, '#5d6570', x, 1.75, 0, 4); c(.2, .12, .2, '#8a6a44', x, 1.42, 0, 8); c(.3, .16, .26, dead ? '#8a8f4a' : '#5f9a5c', x, 1.6, 0, 7); c(.1, .04, .5, dead ? '#7a7f3a' : '#4d8a52', x + .16, 1.25, .06, 5); } b(n * 1.1 + .4, .04, .04, '#5d6570', 0, 2.0, 0); for (const x of [-(n * 1.1 + .4) / 2, (n * 1.1 + .4) / 2]) b(.05, 2.0, .05, '#5d6570', x, 1.0, 0); }
    else if (k === 'hosereel') { b(.5, .6, .3, '#3d4a3d', 0, .5, 0); c(.26, .26, .22, '#3a8a4a', 0, .55, .1, 12, PI2); c(.1, .1, .26, '#22252a', 0, .55, .1, 8, PI2); for (let i = 0; i < 5; i++) c(.035, .035, .5, '#3a8a4a', .3 + i * .2, .04, .3 + Math.sin(i * 1.4) * .22, 5, 0, PI2); c(.05, .03, .16, '#e0b23a', 1.3, .06, .34, 6, 0, PI2); }
    else if (k === 'watertank') { b(1.2, .14, 1.2, '#3d4046', 0, .07, 0); b(1.1, 1.0, 1.1, '#e8eef0', 0, .66, 0); b(1.04, .6 * (t.v == null ? .7 : t.v), 1.12, '#9fc7d8', 0, .2 + .3 * (t.v == null ? .7 : t.v), 0); for (const x of [-.55, 0, .55]) { b(.05, 1.06, .05, '#8a9499', x, .68, .57); b(.05, 1.06, .05, '#8a9499', x, .68, -.57); } for (const y of [.4, .9]) { b(1.2, .05, .05, '#8a9499', 0, y, .57); b(1.2, .05, .05, '#8a9499', 0, y, -.57); b(.05, .05, 1.2, '#8a9499', .58, y, 0); b(.05, .05, 1.2, '#8a9499', -.58, y, 0); } c(.14, .14, .08, '#22252a', 0, 1.2, 0, 8); c(.05, .05, .2, RED, .3, .22, .62, 6, PI2); }
    else if (k === 'fan') { b(1.3, 1.3, .2, '#8a9499', 0, 1.0, 0); c(.56, .56, .22, '#3d4046', 0, 1.0, .02, 14, PI2); for (let i = 0; i < 4; i++) b(1.0, .16, .06, '#b9c2c8', 0, 1.0, .14, 0, 0, i * .785); c(.1, .1, .1, '#5d6570', 0, 1.0, .16, 8, PI2); }
    else if (k === 'cart') { for (const y of [.25, .7, 1.15]) { b(1.2, .04, .6, '#8a9499', 0, y, 0); for (let i = 0; i < 4; i++) if (hash(i + y * 10, Math.round(t.x * 5 + t.y * 3)) > .3) { c(.1, .08, .14, '#a0613c', -.42 + i * .28, y + .1, 0, 6); c(.14, .06, .18, i % 2 ? '#5f9a5c' : '#8a8f4a', -.42 + i * .28, y + .25, 0, 6); } } for (const [dx, dz] of [[-.57, -.27], [.57, -.27], [-.57, .27], [.57, .27]]) { b(.04, 1.3, .04, '#8a9499', dx, .7, dz); c(.06, .06, .04, '#22252a', dx, .06, dz, 6, PI2); } }
    /* 3D.325 refinery pieces */
    else if (k === 'pumpskid') { b(1.6, .14, .8, '#5d6066', 0, .07, 0); c(.26, .26, .7, t.col || '#3a6ac9', -.3, .42, 0, 10, 0, PI2); for (let i = 0; i < 4; i++) c(.28, .28, .03, '#2e4f96', -.56 + i * .16, .42, 0, 10, 0, PI2); c(.3, .3, .3, '#8a8f96', .45, .42, 0, 10, 0, PI2); c(.1, .1, .5, '#8a8f96', .45, .8, 0, 8); c(.2, .2, .05, '#8a8f96', .45, 1.05, 0, 8); c(.1, .1, .4, '#8a8f96', .8, .42, 0, 8, 0, PI2); c(.16, .16, .05, RED, .45, .6, .34, 8, PI2); }
    else if (k === 'exchanger') { const len = t.len || 3.2, col = t.col || '#b9b3a6'; for (const lv2 of t.n > 1 ? [.75, 1.75] : [.75]) { c(.42, .42, len, col, 0, lv2, 0, 12, 0, PI2); c(.46, .46, .12, '#8a857a', -len / 2 + .3, lv2, 0, 12, 0, PI2); c(.46, .46, .12, '#8a857a', len / 2 - .1, lv2, 0, 12, 0, PI2); c(.12, .12, .4, '#8a8f96', -len / 2 + .7, lv2 + .5, 0, 8); c(.12, .12, .4, '#8a8f96', len / 2 - .6, lv2 - .5, 0, 8); } for (const x of [-len / 3, len / 3]) { b(.2, t.n > 1 ? 1.5 : .5, .9, '#5d6066', x, t.n > 1 ? .75 : .25, 0); } }
    else if (k === 'firemon') { c(.1, .12, .9, RED, 0, .45, 0, 8); c(.16, .16, .1, RED, 0, .9, 0, 8); c(.07, .05, .8, RED, .25, 1.15, 0, 8, 0, -1.0); c(.1, .07, .16, '#e0b23a', .56, 1.36, 0, 8, 0, -1.0); c(.14, .14, .04, '#22252a', 0, .5, .14, 8, PI2); b(.5, .5, .5, RED, -.7, .25, 0); c(.2, .2, .2, '#e8e4d4', -.7, .6, 0, 8); }
    else if (k === 'gascyl') { b(n * .34 + .2, .1, .5, '#5d6066', 0, .05, 0); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .34; c(.14, .14, 1.2, ['#3aa04a', '#c94a3a', '#8a8f96', '#e0b23a'][i % 4], x, .7, 0, 8); c(.07, .12, .16, '#3d4046', x, 1.38, 0, 8); } b(n * .34 + .2, .05, .05, '#5d6066', 0, .9, .2); for (const x of [-(n * .17 + .1), n * .17 + .1]) b(.05, 1.0, .05, '#5d6066', x, .5, .2); }
    else if (k === 'scaffold') { const w = 2.0, d = 1.0, lev = t.h || 3; for (const [dx, dz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2]]) c(.035, .035, lev * 1.3, '#9aa0a6', dx, lev * .65, dz, 5); for (let l = 1; l <= lev; l++) { b(w, .05, d, '#b89a68', 0, l * 1.3 - .3, 0); for (const z of [-d / 2, d / 2]) { c(.03, .03, w, '#9aa0a6', 0, l * 1.3 + .25, z, 5, 0, PI2); b(Math.hypot(w, 1.3), .03, .03, '#9aa0a6', 0, l * 1.3 - .65, z, 0, 0, l % 2 ? .58 : -.58); } } }
    else if (k === 'elecbox') { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .82; b(.8, 1.7, .5, '#8f968f', x, .85, 0); b(.7, 1.5, .03, '#a3aaa3', x, .9, .26); b(.06, .2, .04, '#22252a', x + .26, .9, .28); b(.2, .2, .04, '#e0b23a', x - .1, 1.35, .28); for (let j = 0; j < 3; j++) b(.06, .06, .04, j ? '#6ad08a' : RED, x - .22 + j * .1, 1.6, .28); } }
    /* 3D.326 hospital pieces */
    else if (k === 'monitor') { c(.03, .03, 1.2, '#b9c2c8', 0, .6, 0, 6); for (let i = 0; i < 4; i++) b(.34, .04, .05, '#8a9499', Math.cos(i * 1.57) * .15, .04, Math.sin(i * 1.57) * .15, i * 1.57); b(.42, .32, .12, '#dfe8ec', 0, 1.3, 0); b(.36, .24, .02, '#12303a', 0, 1.3, .07); b(.3, .02, .03, '#6ad08a', 0, 1.34, .08); b(.22, .02, .03, '#e0b23a', -.04, 1.26, .08); b(.2, .16, .2, '#dfe8ec', 0, .8, 0); }
    else if (k === 'crashcart') { b(.8, .8, .5, RED, 0, .55, 0); b(.84, .05, .54, '#dfe8ec', 0, .97, 0); for (let i = 0; i < 4; i++) { b(.72, .02, .02, '#7d1c18', 0, .3 + i * .17, .26); b(.2, .04, .03, '#dfe8ec', 0, .36 + i * .17, .27); } b(.34, .22, .26, '#33373c', -.15, 1.1, 0); b(.2, .14, .02, '#6ad08a', -.15, 1.12, .14); c(.07, .07, .5, '#3aa04a', .5, .6, 0, 7); for (const [dx, dz] of [[-.34, -.2], [.34, -.2], [-.34, .2], [.34, .2]]) c(.06, .06, .04, '#22252a', dx, .08, dz, 7, PI2); }
    else if (k === 'anaesth') { b(.7, 1.0, .6, '#dfe8ec', 0, .6, 0); b(.6, .5, .1, '#b9c2c8', 0, 1.35, -.2); b(.4, .3, .03, '#12303a', -.05, 1.4, -.14); b(.3, .02, .03, '#6ad08a', -.05, 1.44, -.12); for (let i = 0; i < 3; i++) c(.05, .05, .3, ['#3a6ac9', '#e0b23a', '#8a8f96'][i], -.2 + i * .2, 1.25, .12, 6); c(.09, .09, .22, '#3d4046', .2, 1.2, .2, 8); b(.06, .06, .5, '#8a9499', .3, 1.3, .3, 0, .6); for (const [dx, dz] of [[-.3, -.25], [.3, -.25], [-.3, .25], [.3, .25]]) c(.06, .06, .04, '#22252a', dx, .06, dz, 7, PI2); for (const x of [-.42, -.5]) c(.08, .08, .9, x < -.45 ? '#3a6ac9' : '#f2f2ee', x, .5, -.1, 7); }
    /* 3D.327 prison pieces */
    else if (k === 'payphone') { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .7; b(.6, .9, .1, '#4a5560', x, 1.1, 0); b(.3, .44, .12, '#22252a', x, 1.1, .06); b(.08, .34, .1, '#3d444c', x - .2, 1.12, .1); b(.18, .14, .03, '#b9c2c8', x + .03, 1.08, .13); if (hash(i + Math.round(t.x * 3), Math.round(t.y)) > .5) c(.012, .012, .6, '#22252a', x - .2, .7, .12, 4); } }
    else if (k === 'cctv') { c(.05, .06, 2.6, '#5d6570', 0, 1.3, 0, 6); b(.5, .05, .05, '#5d6570', .22, 2.55, 0); b(.3, .16, .16, '#dfe4e6', .5, 2.46, 0, 0, 0, -.3); b(.06, .1, .1, '#22252a', .66, 2.4, 0); c(.14, .16, .1, '#3d4046', 0, .05, 0, 8); }
    /* 3D.330 radio mast pieces */
    else if (k === 'lattice') { const hgt = t.h || 15, w0 = 1.5; for (let i = 0; i < 4; i++) { const sx = i % 2 ? 1 : -1, sz = i < 2 ? 1 : -1; b(.1, hgt, .1, '#c9412e', sx * w0 * .32, hgt / 2, sz * w0 * .32, 0, sz * -.028, sx * .028); } const lv2 = Math.floor(hgt / 1.5); for (let j = 0; j < lv2; j++) { const y = .6 + j * 1.5, w = w0 * (1 - j / lv2 * .55), col = Math.floor(j / 2) % 2 ? '#f2f2ee' : '#c9412e'; for (const z of [-w / 2, w / 2]) { b(w, .06, .06, col, 0, y, z); b(Math.hypot(w, 1.5), .05, .05, col, 0, y + .75, z, 0, 0, j % 2 ? .95 : -.95); } for (const x of [-w / 2, w / 2]) { b(.06, .06, w, col, x, y, 0); b(.05, .05, Math.hypot(w, 1.5), col, x, y + .75, 0, 0, j % 2 ? .95 : -.95); } }
      c(.04, .04, 2.4, '#8a8f96', 0, hgt + 1.2, 0, 5); c(.1, .1, .12, RED, 0, hgt + 2.45, 0, 6); for (const [dy, a] of [[hgt * .55, 0], [hgt * .7, 2.1], [hgt * .82, 4.2]]) { c(.5, .12, .2, '#e8ecee', Math.cos(a) * .7, dy, Math.sin(a) * .7, 12, PI2 * Math.sin(a), PI2 * Math.cos(a)); } for (let i = 0; i < 4; i++) b(.5, .1, .06, '#8a8f96', 0, hgt * .92 + (i % 2) * .5, 0, i * .785);
      /* 3D.331 the guy wires run slanted from an anchor block on the ground up to the mast, two to each anchor (they were drawn standing upright) */
      const wire = (ax, ay, az, bx, by, bz) => { const d = new THREE.Vector3(bx - ax, by - ay, bz - az), len = d.length(); Q.put(box(.045, len, .045), '#4a5058', M4(cx, 0, cz, ry).multiply(new THREE.Matrix4().compose(new THREE.Vector3((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)))); };
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + .4, R2 = t.guy || 5.2, gx = Math.cos(a) * R2, gz = Math.sin(a) * R2; wire(gx, .5, gz, Math.cos(a) * .25, hgt * .86, Math.sin(a) * .25); wire(gx, .5, gz, Math.cos(a) * .35, hgt * .5, Math.sin(a) * .35); b(.8, .5, .8, '#9a958a', gx, .25, gz); b(.12, .3, .12, '#5d6570', gx, .6, gz); } b(2.2, .3, 2.2, '#9a958a', 0, .15, 0); }
    else if (k === 'dish') { c(.08, .1, 1.6, '#8a8f96', 0, .8, 0, 6); c(.3, .34, .1, '#5d6066', 0, .05, 0, 8); Q.put(new THREE.ConeGeometry(.9, .36, 14, 1, true), '#e8ecee', M4(cx, 1.9, cz, ry, -1.0)); c(.02, .02, .7, '#5d6570', 0, 2.1, .3, 4, -1.0); c(.07, .07, .12, '#3d4046', 0, 2.3, .6, 6); }
    else if (k === 'genset') { b(2.0, .14, 1.0, '#5d6066', 0, .07, 0); b(1.9, 1.0, .9, t.col || '#d9a03a', 0, .65, 0); b(1.92, .08, .92, '#3d4046', 0, 1.18, 0); for (let i = 0; i < 6; i++) b(.04, .5, .02, '#3d4046', -.8 + i * .12, .7, .46); b(.5, .4, .02, '#22252a', .5, .75, .46); b(.08, .08, .02, '#6ad08a', .4, .82, .47); b(.08, .08, .02, RED, .6, .82, .47); c(.06, .06, .6, '#3d4046', -.6, 1.5, -.2, 6); c(.09, .06, .1, '#3d4046', -.6, 1.82, -.2, 6); }
    else if (k === 'fueltank') { c(.5, .5, 2.0, t.col || '#8f968f', 0, .95, 0, 12, 0, PI2); for (const x of [-.7, .7]) { b(.12, .5, 1.0, '#5d6066', x, .25, 0); } c(.1, .1, .16, '#3d4046', .3, 1.5, 0, 6); b(.5, .34, .04, '#e0b23a', 0, 1.0, .5); b(.06, .9, .06, '#5d6066', 1.1, .45, .3); c(.03, .03, .8, '#22252a', 1.1, .7, .5, 4, .6); }
    else if (k === 'cans') { const len = n * T; for (const x of [-len / 2, len / 2]) c(.05, .06, 1.1, '#8a6a44', x, .55, 0, 5); b(len, .015, .015, '#c9b48a', 0, 1.0, 0); for (let i = 0; i < n * 3; i++) { const x = -len / 2 + .4 + i * (len - .8) / (n * 3 - 1), hh = hash(i + Math.round(t.x * 3), Math.round(t.y * 5)); b(.012, .16 + hh * .12, .012, '#c9b48a', x, .9 - hh * .06, 0); c(.07, .07, .16, ['#c94a3a', '#b9c2c8', '#e0b23a'][i % 3], x, .76 - hh * .12, 0, 7); } }
    else if (k === 'boulder') { const s2 = t.s || 1; Q.put(new THREE.IcosahedronGeometry(.6 * s2, 0), '#8f8a80', M4(cx, .34 * s2, cz, (t.r || 0) + .4)); Q.put(new THREE.IcosahedronGeometry(.36 * s2, 0), '#9a958a', M4(cx + .55 * s2, .2 * s2, cz + .3 * s2, 1.1)); Q.put(new THREE.IcosahedronGeometry(.22 * s2, 0), '#827d74', M4(cx - .5 * s2, .12 * s2, cz + .4 * s2, 2)); }
    /* 3D.338 Sunnyside plant pieces */
    else if (k === 'lorry') { const col = t.col || '#e8b62a'; b(4.6, 2.0, 1.9, '#f2ead8', -.9, 1.5, 0); b(4.6, .5, 1.92, col, -.9, 1.0, 0); c(.5, .5, .06, '#ffe08a', -.9, 1.9, .97, 14, PI2); c(.5, .5, .06, '#ffe08a', -.9, 1.9, -.97, 14, PI2); for (let i = 0; i < 8; i++) { b(.5, .06, .05, '#f0c040', -.9 + Math.cos(i * .785) * .7, 1.9 + Math.sin(i * .785) * .7, .97, 0, 0, i * .785); } b(1.5, 1.5, 1.8, col, 2.2, 1.15, 0); b(.9, .6, 1.7, '#9fc7d8', 2.5, 1.5, 0); b(6.4, .22, 1.7, '#3d4046', 0, .42, 0); for (const x of [-2.4, -1.4, 2.1]) for (const z of [-.86, .86]) c(.4, .4, .26, '#22252a', x, .4, z, 12, PI2); if (t.open) { b(.06, 1.9, .95, '#dcd4c0', -3.25, 1.5, 1.4, .9); b(.06, 1.9, .95, '#dcd4c0', -3.25, 1.5, -1.4, -.9); for (let i = 0; i < 5; i++) c(.09, .09, .16, i % 2 ? '#c94a3a' : '#b9c2c8', -3.7 - (i % 3) * .3, .08, -.5 + i * .24, 7); } }
    else if (k === 'factory') { const w = t.w || 14, d = t.d || 7, hgt = t.h || 5, col = t.col || '#b9b3a6'; b(w, hgt, d, col, 0, hgt / 2, 0); const teeth = Math.max(2, Math.round(w / 3.4)); for (let i = 0; i < teeth; i++) { const x = -w / 2 + (i + .5) * w / teeth, tw = w / teeth; b(tw, .1, d, '#7f8a92', x, hgt + .55, 0, 0, 0, -.42); b(.1, 1.1, d, '#9fc7d8', x + tw / 2 - .05, hgt + .55, 0); } b(w + .2, .5, d + .2, '#e8b62a', 0, hgt * .62, 0); for (let i = 0; i < Math.round(w / 2.6); i++) b(1.2, .8, .06, '#56707c', -w / 2 + 1.4 + i * 2.6, hgt * .32, d / 2 + .02); b(2.4, 2.6, .08, '#5d6570', 0, 1.3, d / 2 + .03); for (let i = 0; i < 6; i++) b(2.3, .06, .1, '#4a5058', 0, .3 + i * .42, d / 2 + .05);
      c(1.5, 1.5, .1, '#ffe08a', -w / 4, hgt * .62, d / 2 + .12, 16, PI2); for (let i = 0; i < 8; i++) b(.5, .12, .08, '#f0c040', -w / 4 + Math.cos(i * .785) * 1.9, hgt * .62 + Math.sin(i * .785) * 1.9, d / 2 + .12, 0, 0, i * .785); for (const [cx2, ch] of (t.stacks === 0 ? [] : [[w / 2 - 1.4, hgt + 5], [w / 2 - 3.2, hgt + 3.6]])) { c(.5, .62, ch, '#a59f8e', cx2, ch / 2, -d / 4, 12); c(.54, .54, .4, '#c9412e', cx2, ch - .6, -d / 4, 12); } }
    else if (k === 'filler') { c(.9, 1.0, .5, '#8a9499', 0, .25, 0, 14); c(.8, .8, .9, '#dfe4e6', 0, .95, 0, 14); c(.95, .95, .08, '#5d6570', 0, 1.42, 0, 14); for (let i = 0; i < 8; i++) { const a = i * .785; c(.06, .06, .5, '#b9c2c8', Math.cos(a) * .68, 1.15, Math.sin(a) * .68, 6); c(.09, .09, .16, i % 2 ? '#c94a3a' : '#b9c2c8', Math.cos(a) * .68, .82, Math.sin(a) * .68, 7); } c(.5, .7, .7, '#b9c2c8', 0, 1.85, 0, 10); c(.12, .12, .8, '#8a9499', 0, 2.5, 0, 6); b(.5, .7, .3, '#2e3338', 1.1, .9, 0); b(.36, .3, .04, '#6ad08a', 1.1, 1.0, .16); }
    else if (k === 'canstack') { b(1.3, .12, 1.1, '#9a7a52', 0, .06, 0); const lay = t.h || 3; for (let l = 0; l < lay; l++) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { if (l === lay - 1 && hash(i * 3 + j + Math.round(t.x * 5), Math.round(t.y * 3)) > .6) continue; c(.15, .15, .3, (i + j + l) % 3 === 0 ? '#c94a3a' : '#c2c9cc', -.47 + i * .31, .28 + l * .31, -.33 + j * .33, 8); } b(1.26, .02, 1.06, '#d8c8a0', 0, .12 + lay * .31, 0); }
    else if (k === 'hooks') { const len = n * 1.4; b(len, .1, .1, '#5d6570', 0, 2.3, 0); for (const x of [-len / 2, len / 2]) b(.1, 2.3, .1, '#5d6570', x, 1.15, 0); for (let i = 0; i < n * 2; i++) { const x = -len / 2 + .4 + i * (len - .8) / Math.max(1, n * 2 - 1), full = hash(i + Math.round(t.x * 3), Math.round(t.y * 7)) > .45; c(.02, .02, .5, '#8a8f96', x, 2.0, 0, 4); c(.07, .02, .14, '#8a8f96', x, 1.7, 0, 5); if (full) { b(.34, .9, .22, '#9a3a34', x, 1.15, 0); b(.3, .3, .2, '#b85a4e', x, .62, 0); b(.36, .08, .24, '#e8d8c8', x, 1.4, 0); } } c(.6, .6, .02, '#6a1c18', 0, .03, .2, 10); }
    /* 3D.339 the raid camps' set pieces (sizes in world units: a tile is 2.4, about 3.5 m) */
    else if (k === 'tollbooth') { const sg = t.arm || 1; b(4.4, .18, 1.2, '#b9b5a8', 0, .09, 0); for (const x of [-2.0, 2.0]) { b(.5, .5, 1.0, '#e0b23a', x, .34, 0); b(.52, .12, 1.02, '#22252a', x, .34, 0); } b(1.6, 2.0, 1.0, '#dfe4e6', 0, 1.18, 0); b(1.64, .6, 1.04, '#56707c', 0, 1.5, 0); b(1.66, .16, 1.06, RED, 0, .9, 0); b(1.9, .1, 1.3, '#4a5560', 0, 2.22, 0); c(.08, .08, 1.0, '#e0b23a', 1.3, .68, sg * .45, 6); b(.1, .1, 1.3, '#f2f2f2', 1.3, 1.1, sg * 1.1); for (const z of [.8, 1.4]) b(.12, .12, .26, RED, 1.3, 1.1, sg * z); }
    else if (k === 'tollroof') { const L = (t.lanes || 4) * T + .8; b(4.2, .3, L, '#dfe4e6', 0, 3.4, 0); for (const x of [-2.1, 2.1]) b(.12, .5, L, '#b83a2e', x, 3.4, 0); for (const z of [-3.6, 3.6]) for (const x of [-1.2, 1.2]) c(.12, .12, 3.2, '#8a9499', x, 1.6, z, 8); for (const z of [-1.2, 1.2]) { b(.14, .34, .34, '#22252a', -2.24, 2.9, z); b(.05, .18, .18, z < 0 ? '#6ad08a' : RED, -2.33, 2.9, z); } }
    else if (k === 'gantry') { const hz = (t.lanes || 4) * T / 2 - .2; for (const z of [-hz, hz]) { b(.24, 4.2, .24, '#8a9499', 0, 2.1, z); b(.6, .1, .6, '#6a6e74', 0, .05, z); } b(.2, .16, hz * 2, '#8a9499', 0, 4.1, 0); b(.2, .16, hz * 2, '#8a9499', 0, 3.3, 0); for (const z of [-hz / 2, hz / 2]) { b(.1, 1.1, hz * .8, '#2f7a4a', -.12, 3.7, z); b(.12, .1, hz * .6, '#ffffff', -.14, 3.45, z); b(.12, .2, hz * .36, '#ffffff', -.14, 3.86, z - hz * .1); } }
    else if (k === 'mbike') { const BC = ['#b83a2e', '#22252a', '#3d5a78', '#c9772e']; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .72, col = BC[(i + Math.round(t.x * 3)) % 4]; for (const z of [-.5, .5]) c(.27, .27, .1, '#22252a', x, .27, z, 10, 0, PI2); b(.14, .3, .9, col, x, .52, 0); b(.22, .2, .42, col, x, .74, .12); b(.2, .1, .42, '#22252a', x, .7, -.28); b(.6, .05, .05, '#8a9499', x, .95, .4); b(.05, .5, .05, '#8a9499', x, .65, .45, 0, .3); b(.3, .03, .08, '#8a9499', x + .16, .2, -.1, 0, 0, .5); } }
    else if (k === 'isocont') { const col = t.col || '#a34a3a', dkc = '#' + new THREE.Color(col).multiplyScalar(.8).getHexString(); b(4.2, 1.8, 1.7, col, 0, .9, 0); for (let i = 0; i < 10; i++) b(.06, 1.7, 1.74, dkc, -1.9 + i * .42, .9, 0); b(4.24, .08, 1.74, dkc, 0, 1.82, 0); for (const z of [-.42, .42]) { b(.06, 1.6, .78, dkc, 2.12, .9, z); c(.025, .025, 1.5, '#b9c2c8', 2.16, .9, z * .55, 5); } if (t.band) b(4.22, .3, 1.72, t.band, 0, 1.3, 0); if (t.lab) { b(.7, 1.4, .05, '#56707c', -.9, .8, .86); b(.9, .5, .05, '#9fd0e0', .5, 1.15, .86); b(.6, .5, .3, '#b9c2c8', 1.5, 1.2, 1.0); b(.9, .1, .5, '#8a9499', -.9, .05, 1.1); } if (t.stack) { const c2 = '#' + new THREE.Color(col).offsetHSL(.45, 0, .05).getHexString(); b(4.2, 1.8, 1.7, c2, .2, 2.76, 0, .1); b(4.24, .08, 1.74, '#3d4046', .2, 3.68, 0, .1); } }
    else if (k === 'hesco') { const len = n * T; for (let i = 0; i < n * 2; i++) { const x = -len / 2 + (i + .5) * 1.2; b(1.16, 1.3, 1.1, i % 2 ? '#b5a47a' : '#ad9c72', x, .65, 0); b(1.18, .03, 1.12, '#7f8478', x, .45, 0); b(1.18, .03, 1.12, '#7f8478', x, .9, 0); for (const dx of [-.58, 0, .58]) b(.03, 1.3, 1.12, '#7f8478', x + dx, .65, 0); b(1.0, .1, .94, '#9a8a62', x, 1.33, 0); } }
    else if (k === 'razor') { const len = n * T, m = n * 4; for (let i = 0; i <= n; i++) { b(.06, .9, .06, '#5d6570', -len / 2 + i * T, .45, 0, 0, .25); b(.06, .9, .06, '#5d6570', -len / 2 + i * T, .45, 0, 0, -.25); } for (let i = 0; i < m; i++) Q.put(new THREE.TorusGeometry(.3, .02, 4, 8), i % 2 ? '#aab2b8' : '#8f989e', M4(cx, 0, cz, ry).multiply(M4(-len / 2 + (i + .5) * len / m, .36, 0, PI2, 0, 0))); b(len, .03, .03, '#8f989e', 0, .66, 0); }
    else if (k === 'gptent') { const L = t.short ? 4.2 : 6.4; b(3.4, 1.1, L, '#6a7650', 0, .55, 0); b(1.98, .06, L + .2, '#5f6b45', -.86, 1.56, 0, 0, 0, .487); b(1.98, .06, L + .2, '#566240', .86, 1.56, 0, 0, 0, -.487); b(.1, .1, L + .24, '#4a5538', 0, 2.03, 0); for (const z of [-L / 2, L / 2]) { b(2.2, .45, .05, '#6a7650', 0, 1.3, z); b(1.0, .4, .05, '#6a7650', 0, 1.7, z); } b(1.0, 1.05, .06, '#4a5538', 0, .52, L / 2 + .02); for (let i = 0; i < 3; i++) for (const x of [-1.72, 1.72]) b(.04, .5, .5, '#4a5538', x, .7, -L / 3 + i * L / 3); }
    else if (k === 'labtent') { const col = t.col || '#eef2f2'; c(1.1, 1.1, 4.2, col, 0, 0, 0, 14, 0, PI2); for (const x of [-1.5, 0, 1.5]) c(1.13, 1.13, .22, t.band || '#3f8fb5', x, 0, 0, 14, 0, PI2); b(.05, 1.3, .9, '#56707c', 2.12, .65, 0); b(.05, 1.3, .9, '#56707c', -2.12, .65, 0); c(.2, .2, 1.0, '#b9c2c8', -2.5, .25, .6, 8, 0, PI2); b(.5, .5, .5, '#b9c2c8', -3.1, .25, .6); }
    else if (k === 'bayline') { b(.1, .03, 4.4, '#e8e4d4', 0, .02, 0); }
    else if (k === 'trolleys') { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .36; b(.8, .35, .5, '#b9c2c8', x, .75, 0); b(.82, .04, .52, '#8a9499', x, .94, 0); b(.05, .05, .55, RED, x - .45, 1.0, 0); for (const z of [-.22, .22]) { b(.7, .04, .04, '#8a9499', x, .2, z); b(.04, .4, .04, '#8a9499', x - .3, .4, z); } } }
    else if (k === 'trolleybay') { for (const z of [-.65, .65]) { b(4.2, .06, .06, '#5d6570', 0, .9, z); for (const x of [-2.1, 0, 2.1]) b(.08, 2.0, .08, '#5d6570', x, 1.0, z); } b(4.5, .06, 1.6, '#9fd0e0', 0, 2.03, 0); b(.08, .4, 1.2, '#3f7a4a', -2.2, 2.3, 0); for (let i = 0; i < 7; i++) { const x = -1.6 + i * .36; b(.8, .35, .5, '#b9c2c8', x, .75, 0); b(.05, .05, .55, RED, x - .45, 1.0, 0); b(.7, .04, .46, '#8a9499', x, .2, 0); } }
    else if (k === 'checkout') { b(2.0, .85, .7, '#dfe4e6', 0, .43, 0); b(1.2, .04, .5, '#22252a', -.3, .87, 0); b(.4, .35, .35, '#33373c', .7, 1.05, 0); b(.3, .25, .05, '#9fd0e0', .7, 1.35, .1); c(.03, .03, 1.3, '#8a9499', .9, 1.5, -.25, 5); b(.34, .3, .06, '#3f7a4a', .9, 2.2, -.25); b(2.0, .45, .05, '#b9c2c8', 0, .62, -.42); }
    else if (k === 'cupola') { for (const [dx, dz] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) b(.2, 1.1, .2, '#4a4643', dx, .55, dz); c(.85, .85, 3.6, '#6a5248', 0, 2.9, 0, 12); for (const y of [1.3, 2.4, 3.5, 4.6]) c(.89, .89, .12, '#3e3a38', 0, y, 0, 12); c(1.05, 1.05, .4, '#4a4643', 0, 1.8, 0, 12); c(.5, .62, 1.5, '#4a4643', 0, 5.4, 0, 10); Q.put(new THREE.ConeGeometry(.8, .5, 10), '#3e3a38', M4(cx, 6.4, cz)); b(.9, .14, .3, '#3e3a38', 1.25, 1.3, 0, 0, 0, -.25); b(.5, .05, .2, '#ff9a3a', 1.3, 1.36, 0, 0, 0, -.25); b(2.3, .1, 1.0, '#6f7780', 0, 3.2, 1.35); b(2.3, .05, .05, '#8a9499', 0, 3.9, 1.82); for (const x of [-1.12, 1.12]) { b(.05, .7, .05, '#8a9499', x, 3.55, 1.82); b(.06, 3.2, .06, '#8a9499', x * .2 - 1.4, 1.6, 1.6); } for (let i = 0; i < 7; i++) b(.5, .04, .04, '#8a9499', -1.4, .4 + i * .42, 1.6); c(.16, .16, 1.6, '#5f5a56', -1.3, 1.8, -.4, 8, 0, PI2); b(.7, .6, .7, '#5f666e', -2.0, .3, -.4); }
    else if (k === 'gcrane') { for (const x of [-3.2, 3.2]) { for (const z of [-1.6, 1.6]) b(.2, 3.7, .2, '#d9a03a', x, 1.85, z); b(.2, .2, 3.4, '#d9a03a', x, 3.6, 0); b(.5, .12, .5, '#3d4046', x, .06, -1.6); b(.5, .12, .5, '#3d4046', x, .06, 1.6); } b(6.6, .4, .4, '#d9a03a', 0, 3.9, 0); for (let i = 0; i < 6; i++) b(.5, .1, .42, '#22252a', -2.75 + i * 1.1, 3.9, 0); b(.6, .3, .6, '#3d4046', .8, 3.55, 0); c(.02, .02, 1.5, '#22252a', .8, 2.65, 0, 4); b(.22, .25, .22, '#22252a', .8, 1.85, 0); c(.48, .36, .72, '#4a4643', .8, 1.36, 0, 10); c(.4, .4, .04, '#ff9a3a', .8, 1.73, 0, 10); for (let i = 0; i < 3; i++) { b(.9, .3, .7, '#5f5a56', -2.2 + i * 1.15, .15, .3); b(.6, .04, .4, i === 1 ? '#ff9a3a' : '#2e2c2a', -2.2 + i * 1.15, .31, .3); } b(1.4, .06, 1.2, '#8a6a44', 1.9, .03, -.6); }
    else if (k === 'scrapheap') { Q.put(new THREE.ConeGeometry(1.0, 1.1, 7), '#6a5a4e', M4(cx, 0, cz, ry).multiply(M4(-.8, .55, 0, t.v ? 1 : 0))); Q.put(new THREE.ConeGeometry(.9, .8, 6), '#8a4a2c', M4(cx, 0, cz, ry).multiply(M4(.9, .4, .1, .6))); Q.put(new THREE.ConeGeometry(.6, .5, 5), '#5f666e', M4(cx, 0, cz, ry).multiply(M4(.1, .25, .6, 1.3))); b(1.6, .1, .1, '#8a4a2c', .2, .75, .2, .4, 0, .4); b(.9, .08, .5, '#6f7780', -.4, .95, -.2, 1, .3, .2); c(.3, .3, .12, '#3e4348', 1.3, .3, .65, 10, PI2); b(.8, .6, .06, t.v ? '#3d5a78' : '#a34a3a', -1.5, .35, .7, .3, .5); b(.1, 1.2, .1, '#5f666e', .6, .8, -.4, 0, .5, .3); c(.25, .25, .5, '#7a4a32', -1.7, .25, -.5, 8, 0, PI2); }
    else if (k === 'ladle') { b(1.3, .1, 1.3, '#4a4643', 0, .05, 0); for (const x of [-.78, .78]) b(.12, 1.2, .12, '#5f666e', x, .6, 0); c(.6, .45, .9, '#4a4643', 0, .8, 0, 12); c(.62, .62, .08, '#3e3a38', 0, 1.24, 0, 12); c(.52, .52, .04, '#ff9a3a', 0, 1.28, 0, 12); b(1.7, .08, .08, '#5f666e', 0, 1.0, 0); b(.3, .1, .2, '#3e3a38', 0, 1.2, .62); }
    else if (k === 'ingots') { b(1.25, .06, 1.15, '#6a4a2e', 0, .03, 0); for (let l = 0; l < 3; l++) for (let i = 0; i < 3; i++) { if (l === 2 && i === 2) continue; b(.95, .16, .28, (l + i) % 2 ? '#8f969c' : '#7c858e', l % 2 ? -.35 + i * .35 : 0, .15 + l * .17, l % 2 ? 0 : -.35 + i * .35, l % 2 ? PI2 : 0); } }
    else if (k === 'orecar') { b(1.8, .12, .7, '#3e4348', 0, .36, 0); b(1.6, .7, 1.0, '#6a4a3a', 0, .78, 0); b(1.64, .08, 1.04, '#3e3a38', 0, 1.14, 0); b(1.4, .14, .8, t.v ? '#2e2c2a' : '#8a4a2c', 0, 1.18, 0); for (const x of [-.55, .55]) for (const z of [-.32, .32]) c(.2, .2, .08, '#22252a', x, .2, z, 10, PI2); for (const x of [-1.0, 1.0]) b(.3, .06, .06, '#22252a', x, .36, 0); }
    else if (k === 'barn') { b(6.6, 2.4, 4.2, '#a33a2e', 0, 1.2, 0); for (const x of [-3.3, 3.3]) { for (const z of [-2.1, 2.1]) b(.14, 2.4, .14, WHITE, x, 1.2, z); b(.1, .5, 3.2, '#a33a2e', x, 2.65, 0); b(.1, .5, 2.0, '#a33a2e', x, 3.15, 0); b(.1, .4, .9, '#a33a2e', x, 3.6, 0); b(.12, .5, .5, WHITE, x * 1.005, 2.9, 0); } b(7.0, .1, 2.75, '#5a4a40', 0, 3.12, -1.15, 0, -.547); b(7.0, .1, 2.75, '#63524a', 0, 3.12, 1.15, 0, .547); b(7.04, .14, .2, '#4a3c34', 0, 3.86, 0); b(1.9, 1.9, .06, '#7a2a22', 0, .95, 2.12); b(2.1, .1, .08, WHITE, 0, 1.95, 2.13); for (const x of [-1.0, 1.0]) b(.1, 1.95, .08, WHITE, x, .97, 2.13); b(2.5, .08, .08, WHITE, 0, .95, 2.14, 0, 0, .78); b(2.5, .08, .08, WHITE, 0, .95, 2.14, 0, 0, -.78); for (const x of [-2.3, 2.3]) b(.6, .6, .06, WHITE, x, 1.4, 2.12); }
    else if (k === 'silo') { c(1.0, 1.0, 4.6, '#c9ced2', 0, 2.3, 0, 14); for (const y of [.9, 1.8, 2.7, 3.6, 4.5]) c(1.02, 1.02, .06, '#9aa3a8', 0, y, 0, 14); Q.put(new THREE.SphereGeometry(1.0, 12, 6, 0, 6.283, 0, 1.571), '#aab2b8', M4(cx, 4.6, cz)); b(.3, 4.6, .05, '#8a9499', 0, 2.3, 1.03); for (let i = 0; i < 10; i++) b(.3, .04, .08, '#6f7780', 0, .4 + i * .44, 1.05); c(.1, .1, .3, '#8a9499', 0, 5.7, 0, 6); }
    else if (k === 'windpump') { c(.07, .5, 5.0, '#8a9499', 0, 2.5, 0, 4); for (const y of [1.2, 2.4, 3.6]) b(.9 - y * .15, .05, .9 - y * .15, '#6f7780', 0, y, 0, .785); c(.9, .9, .03, '#d8dde0', 0, 5.1, .32, 12, PI2); for (let i = 0; i < 4; i++) b(1.9, .1, .04, '#9aa3a8', 0, 5.1, .35, 0, 0, i * .785); c(.12, .12, .2, '#5d6570', 0, 5.1, .4, 8, PI2); b(.05, .5, .9, RED, 0, 5.1, -.75); b(.05, .05, .6, '#5d6570', 0, 5.1, -.1); c(.45, .45, .5, '#5a6e7a', .7, .25, .4, 10); c(.03, .03, 1.0, '#5d6570', .35, .5, .2, 5, 0, .5); }
    else if (k === 'coop') { for (const [dx, dz] of [[-1.9, -.6], [-.5, -.6], [-1.9, .6], [-.5, .6]]) b(.08, .5, .08, '#6a4a2e', dx, .25, dz); b(1.6, 1.0, 1.4, '#b8894e', -1.2, .95, 0); b(1.9, .1, 1.7, '#7a3a2e', -1.2, 1.55, 0, 0, 0, .15); b(.4, .45, .05, '#3a2a1e', -.9, .75, .71); b(.8, .05, .3, '#8a6a44', -.2, .3, .3, 0, 0, -.5); for (const z of [-.8, .8]) { for (const x of [-.3, .8, 1.9]) b(.06, 1.0, .06, '#6a4a2e', x, .5, z); b(2.2, .05, .05, '#6a4a2e', .8, 1.0, z); for (let i = 0; i < 9; i++) b(.02, .95, .02, '#9aa3a8', -.2 + i * .25, .5, z); } for (let i = 0; i < 7; i++) b(.02, .95, .02, '#9aa3a8', 1.9, .5, -.7 + i * .23); for (const [dx, dz, col] of [[.6, .2, '#f2ead8'], [1.3, -.3, '#a0613c'], [.2, -.4, '#f2ead8']]) { b(.2, .2, .3, col, dx, .16, dz); b(.1, .12, .1, col, dx, .32, dz + .14); b(.05, .05, .05, RED, dx, .4, dz + .16); } }
    else if (k === 'hives') { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * .72; b(.5, .2, .5, '#6a4a2e', x, .1, 0); b(.5, .3, .5, ['#f2ead8', '#e0b23a', '#9fd0bd'][i % 3], x, .36, 0); b(.5, .3, .5, '#f2ead8', x, .67, 0); b(.56, .06, .56, '#8a9499', x, .85, 0); b(.2, .04, .02, '#22252a', x, .26, .26); } }
    else if (k === 'field') { const w = (t.w || 3) * T, h = (t.h || 3) * T, rows = (t.h || 3) * (t.crop ? 3 : 5), cr = t.crop || 0; if (cr === 0) b(w * .98, .3, h * .98, '#c9a644', 0, .15, 0); for (let i = 0; i < rows; i++) { const z = -h / 2 + (i + .5) * h / rows; if (cr) b(w * .96, .08, .32, '#4a3a2a', 0, .04, z); if (cr === 0) b(w * .96, .1, .2, i % 2 ? '#e0c468' : '#d6b858', 0, .33, z); else if (cr === 1) b(w * .96, .28, .2, i % 2 ? '#5f9a3c' : '#6fae48', 0, .22, z); else for (let j = 0; j < (t.w || 3) * 3; j++) b(.34, .22, .34, (i + j) % 3 ? '#7fb069' : '#8fc078', -w / 2 + (j + .5) * w / ((t.w || 3) * 3), .18, z); } }
    else if (k === 'tv') { b(.9, .55, .08, '#22252a', 0, .95, 0); b(.8, .45, .09, '#4a6878', 0, .95, .01); b(.06, .7, .06, STEEL, 0, .35, 0); }
    else if (k === 'table') { b(1.0, .06, .6, '#b8a07a', 0, .42, 0); for (const [dx, dz] of [[-.42, -.22], [.42, -.22], [-.42, .22], [.42, .22]]) b(.05, .42, .05, '#8a6a44', dx, .21, dz); b(.3, .03, .22, '#c9412e', -.1, .47, 0, .3); b(.3, .03, .22, '#3c78c9', .2, .47, .05, -.2); }
  }
  Q.build(g, .03); for (const [c, list] of Object.entries(QF.p)) { const gq = mergeGeometries(list); gq.computeVertexNormals(); const m = new THREE.Mesh(gq, surfMat(c)); m.receiveShadow = true; m.userData.noInk = true; g.add(m); }
  return g; }
function shThingsKey(H) { return (H.things || []).map((t) => (t.done ? 1 : 0) + (t.carried != null ? 'c' : '') + (t.delivered ? 'd' : '') + (t.out ? 'o' : '') + t.x + ',' + t.y).join('|') + '/' + (H.zones || []).map((z) => (z.on === false ? 0 : 1) + z.x + ',' + z.y + ',' + z.w).join('|') + '/' + (H.lit ? 1 : 0) + Object.keys(H.rev || {}).length; }
function shThingsGroup(H) { const g = new THREE.Group(), Q = new Parts(), AX = ZH.SH_AX, AY = ZH.SH_AY, PL = H.plan || {}, glow = [];
  for (const t of H.things || []) { if (t.carried != null) continue; const cx = (AX + t.x + .5) * T, cz = (AY + t.y + .5) * T, ry = (t.r || 0) * Math.PI / 2, on = !!t.done;
    const b = (w, h, d, col, x, y, z, r = 0, rx = 0, rz = 0) => Q.put(box(w, h, d), col, M4(cx, 0, cz, ry).multiply(M4(x, y, z, r, rx, rz)));
    const c = (r0, r1, h, col, x, y, z, seg = 8, rx = 0, rz = 0) => Q.put(cyl(r0, r1, h, seg), col, M4(cx, 0, cz, ry).multiply(M4(x, y, z, 0, rx, rz)));
    const gl = (geo, x, y, z) => { const q = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); q.applyMatrix4(M4(cx, 0, cz, ry).multiply(M4(x, y, z))); glow.push(q); };
    const k = t.k;
    if (k === 'bed') { b(2.2, .28, 1.0, '#9aa3a8', T / 2, .14, 0); b(2.1, .14, .9, '#f2f2ee', T / 2, .35, 0); b(1.3, .08, .92, '#8fb6c9', T / 2 + .35, .44, 0); b(.4, .12, .6, '#ffffff', T / 2 - .75, .48, 0); b(.08, .6, 1.0, '#7d878c', T / 2 - 1.1, .3, 0); }
    else if (k === 'locker') { b(1.0, 1.9, .6, on ? '#c9d7de' : '#dfe8ec', 0, .95, -.6); b(.5, .5, .04, '#c9412e', 0, 1.35, -.28); b(.14, .38, .05, '#ffffff', 0, 1.35, -.25); b(.38, .14, .05, '#ffffff', 0, 1.35, -.25); if (on) b(.9, .05, .6, '#b2493f', .5, .1, .1); }
    else if (k === 'keycard') { b(.5, .16, 1.3, '#7fb7a3', 0, .08, .1); b(.3, .18, .3, '#c9a27a', 0, .1, -.72); b(.5, .02, .7, '#7a1c16', .2, .01, .2); if (!on) { b(.56, .04, .36, '#f2f2ee', .5, .2, .2); gl(box(.5, .05, .3), .5, .23, .2); } }   /* 3D.585 owner: "Make it bigger for sure the glint": a card twice the size, and a pulsing blue light round it (gloomLamps) */   /* 3D.583 a fallen nurse; the keycard glints until taken */
    else if (k === 'lever') { b(.5, .9, .3, '#5d6066', 0, .45, -.5); b(.08, .6, .08, on ? '#5fbf6a' : '#c9412e', 0, 1.1, -.4, 0, on ? -.8 : .8); c(.09, .09, .1, '#2e2c2a', 0, 1.4, -.4 + (on ? -.4 : .4)); gl(box(.12, .12, .04), 0, .7, -.34); }
    else if (k === 'valve') { c(.18, .18, 2.2, '#7c858e', 0, .6, 0, 10, 0, Math.PI / 2); c(.12, .12, .9, '#6f7780', 0, .45, 0, 8); c(.42, .42, .08, on ? '#5fbf6a' : '#c9412e', 0, 1.0, 0, 12); b(.8, .05, .05, on ? '#5fbf6a' : '#c9412e', 0, 1.0, 0, on ? .8 : 0); }
    else if (k === 'pump') { b(1.3, .9, 1.0, on ? '#5a7a5a' : '#5f666e', 0, .45, 0); c(.2, .2, 1.4, '#7c858e', .8, .3, 0, 10, 0, Math.PI / 2); c(.35, .35, .08, on ? '#5fbf6a' : '#c9412e', 0, 1.0, .2, 12, Math.PI / 2); gl(box(.14, .1, .04), -.4, .7, .52); }
    else if (k === 'generator') { b(1.5, .9, .9, '#6a7a5a', 0, .45, 0); c(.1, .1, .7, '#3e4348', .5, 1.1, 0, 6); b(.4, .3, .05, '#2e2a28', -.3, .6, .46); if (on) gl(box(.3, .18, .04), -.3, .6, .49); }
    else if (k === 'speaker') { b(.12, 2.4, .12, '#5f666e', 0, 1.2, 0); Q.put(new THREE.ConeGeometry(.35, .5, 10, 1, true), on ? '#d9b233' : '#8a8f94', M4(cx, 2.3, cz, ry, Math.PI / 2)); }
    else if (t.lost) { }
    else if (k === 'crate' || k === 'files' || k === 'seed' || k === 'jar' || k === 'box') { const col = { files: '#c9b88a', seed: '#6a8a3a', jar: '#7fb0a0', box: '#8a6038' }[k] || '#a0743c'; if (t.delivered) { b(.6, .45, .5, col, 0, .23, 0); } else { b(.75, .55, .6, col, 0, .28, 0); b(.78, .08, .62, '#5a3b23', 0, .58, 0); gl(box(.2, .2, .2), 0, .9, 0); } }
    else if (k === 'safe') { b(1.0, 1.0, .8, '#3e4348', 0, .5, -.3); c(.16, .16, .06, '#c9c9c9', 0, .55, .12, 10, Math.PI / 2); }
    else if (k === 'cell') { for (let i = 0; i < 7; i++) b(.06, 1.4, .06, '#4a4d52', -1.1 + i * .37, .7, 0); b(2.4, .08, .08, '#4a4d52', 0, 1.4, 0); b(2.4, .08, .08, '#4a4d52', 0, .1, 0); }
    else if (k === 'warm') { c(.32, .32, .8, '#6a4a2e', 0, .4, 0, 10); if (!t.out) { Q.put(new THREE.ConeGeometry(.28, .5, 7), '#ff9a3c', M4(cx, 1.0, cz)); gl(new THREE.ConeGeometry(.2, .4, 7), 0, 1.0, 0); } }
    else if (k === 'desk') { b(1.6, .08, .8, '#8a6a44', 0, .75, 0); for (const [dx, dz] of [[-.7, -.3], [.7, -.3], [-.7, .3], [.7, .3]]) b(.08, .75, .08, '#6a4a2e', dx, .37, dz); b(.5, .35, .05, '#2e2a28', 0, 1.0, -.2); }
    else if (k === 'shelf') { b(2.2, 1.8, .5, '#7a6248', 0, .9, 0); for (const y of [.5, 1.0, 1.5]) for (let i = 0; i < 5; i++) b(.3, .32, .35, ['#c9b88a', '#d9cba8', '#b5a47a'][i % 3], -.8 + i * .4, y + .17, .02); }
    else if (k === 'tank') { c(1.0, 1.0, 3.0, t.look || '#c9c9c9', 0, 1.5, 0, 16); c(1.02, 1.02, .12, '#7c858e', 0, 2.2, 0, 16); c(1.02, 1.02, .12, '#7c858e', 0, .8, 0, 16); if (on) b(.6, .3, .05, '#5fbf6a', 0, 1.5, 1.0); }
    else if (k === 'vat') { c(.9, .8, 1.4, '#9aa0a2', 0, .7, 0, 14); c(.7, .7, .05, t.look || '#c9a644', 0, 1.42, 0, 14); }
    else if (k === 'belt') { b(T * (t.w || 1), .35, .9, '#3e4348', T * ((t.w || 1) - 1) / 2, .4, 0); for (let i = 0; i < (t.w || 1) * 2; i++) b(.3, .22, .3, '#b0892e', -T / 2 + .4 + i * T / 2, .7, 0); for (let i = 0; i < (t.w || 1); i++) b(.1, .4, .9, '#5f666e', i * T, .2, 0); }
    else if (k === 'ram') { b(2.6, .5, .5, '#6a4a2e', 0, .6, 0); c(.3, .3, .5, '#4a4f55', 1.4, .6, 0, 10, 0, Math.PI / 2); for (const dx of [-.9, .9]) for (const dz of [-.4, .4]) c(.25, .25, .1, '#2e2c2a', dx, .25, dz, 10, Math.PI / 2); }
    else if (k === 'mast') { for (const [dx, dz] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) b(.1, 7, .1, '#8a3a3a', dx * (1 - .0), 3.5, dz); for (let i = 1; i < 7; i++) b(1.1, .06, .06, '#8a3a3a', 0, i, -.5); gl(box(.3, .3, .3), 0, 7.1, 0); }
    else if (k === 'hold') { Q.put(new THREE.TorusGeometry(T * (t.r || 2), .06, 6, 40).rotateX(Math.PI / 2), H.hold && H.hold.on ? '#ffd56b' : '#9fd8ff', M4(cx, .05, cz)); b(.9, .9, .6, '#5f5a56', 0, .45, -.2); b(.6, .4, .05, '#2e2a28', 0, .7, .1); gl(box(.4, .2, .04), 0, .7, .13); }
    else if (k === 'stall') { b(2.0, .9, .9, t.look || '#c94a3a', 0, .45, 0); for (let i = 0; i < 5; i++) b(.42, .08, 1.3, i % 2 ? '#f0ece0' : (t.look || '#c94a3a'), -.8 + i * .4, 2.0, 0, 0, .3); for (const dx of [-.95, .95]) b(.08, 2.0, .08, '#6a4a2e', dx, 1.0, .5); }
    else if (k === 'stage') { b(T * 3, .5, T * 1.6, '#8a5a32', T, .25, 0); b(T * 3, 2.2, .1, '#c94a3a', T, 1.6, -T * .8); b(T * 1.2, .6, .05, '#e8c45a', T, 2.5, -T * .78); }
    else if (k === 'ride') { c(1.6, 1.6, .2, '#6a4a2e', 0, .1, 0, 14); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b(.1, 1.6, .1, '#c9c0a8', Math.cos(a) * 1.2, .9, Math.sin(a) * 1.2); } Q.put(new THREE.ConeGeometry(1.9, .9, 12), '#c94a3a', M4(cx, 2.1, cz)); }
    else if (k === 'van') { b(2.6, 1.3, 1.3, on ? '#e4e0cc' : '#d9d4c4', 0, .85, 0); b(.9, .9, 1.25, '#9aa3a8', 1.3, .7, 0); b(.5, .4, 1.27, '#3e4f5a', 1.4, 1.0, 0); for (const [dx, dz] of [[-.8, -.6], [.9, -.6], [-.8, .6], [.9, .6]]) c(.28, .28, .16, '#2e2c2a', dx, .28, dz, 10, Math.PI / 2); b(2.0, .25, 1.32, '#3a4a6a', -.2, 1.0, 0); }
    else if (k === 'sandbags') { for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) b(.4, .2, .52, (i + r) % 2 ? '#b5a47a' : '#a89870', -.84 + r * .21 + i * .42, .1 + r * .2, 0); }
    else if (k === 'listener') { }
    else if (k === 'hay') { c(.42, .42, .75, '#d2b04e', -.42, .42, 0, 10, Math.PI / 2); c(.42, .42, .75, '#c9a644', .42, .42, 0, 10, Math.PI / 2); }
    else if (k === 'ice') { b(.9, .9, .9, '#cfe8ff', 0, .45, 0, .3); b(.6, 1.2, .6, '#b8dcf5', .5, .6, .3, .7); }
    else if (k === 'sign') { b(.08, 1.6, .08, '#5a3b23', 0, .8, 0); b(1.4, .6, .05, t.look || '#d9c08a', 0, 1.5, 0); }
    else if (k === 'cage') { b(1.6, .08, 1.6, '#4a4f55', 0, .04, 0); b(1.6, .08, 1.6, '#4a4f55', 0, 1.2, 0); if (!on) for (let i = -3; i <= 3; i++) { b(.05, 1.15, .05, '#6f7780', i * .25, .62, -.76); b(.05, 1.15, .05, '#6f7780', i * .25, .62, .76); } }
    else { b(.7, .7, .7, '#8a7d62', 0, .35, 0); }
    if (t.prog > 0) gl(box(.9 * t.prog, .06, .06), 0, 2.0, 0); }
  Q.build(g, .03); if (glow.length) g.add(new THREE.Mesh(mergeGeometries(glow), emberMat));
  for (const z of H.zones || []) { if (z.on === false) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(z.w * T, z.h * T).rotateX(-Math.PI / 2), shZoneM(z.k)); m.position.set((AX + z.x + z.w / 2) * T, z.k === 'water' ? .12 : .07, (AY + z.y + z.h / 2) * T); m.userData.noInk = true; g.add(m); }
  if (!H.lit) for (const r of Object.keys(PL.dark || {})) { const q = PL.rooms[r]; if (!q || !(H.rev || {})[r]) continue; const [x0, y0, w, h] = q, m = new THREE.Mesh(new THREE.PlaneGeometry(w * T, h * T).rotateX(-Math.PI / 2), shDarkMat); m.position.set((AX + x0 + w / 2) * T, .09, (AY + y0 + h / 2) * T); m.userData.noInk = true; g.add(m); }
  return g; }
/* 3D.578 gloom: the lamps flicker (cold white: on, with stutters and dropouts; red: a slow emergency pulse); off once the power is back (H.lit) */
function gloomLamps(A, H) { const t = performance.now() / 1000;
  for (const L of A.lamps) { let o; if (L.kind === 4) { const tt = (H.things || []).find((q) => q.k === 'keycard'); o = tt && !tt.done ? .55 + .4 * Math.sin(t * 4) : 0; } else if (H.lit || !H.gloom) o = 0; else if (L.kind === 3) o = .5; else if (L.kind === 2) o = .34 + .26 * Math.sin(t * 2.2 + L.seed);
    else { const n = Math.sin(t * 13 + L.seed) * Math.sin(t * 7.3 + L.seed * 2) + Math.sin(t * .9 + L.seed); o = n < -.55 ? .03 : n < -.35 ? .16 : .44 + .08 * Math.sin(t * 40 + L.seed); }
    L.m.material.opacity = o; } }
/* everything scattered on the map, for cullForest */
const shInst = (g) => { const l = []; g.traverse((o) => { if (o.isInstancedMesh && !o.userData.hull) l.push(o); }); cullKey = ''; nrmSkipT = 0; snowScan = 0; return l; };   /* and at once: which things get no ink, and which carry snow (new trees had ghost outlines for a moment, and their snow came late) */
/* 3D.114 the stronghold arena v2: rooms, door gaps with real doors, barricades and snares, built off the town map */
let arena = null;
/* ---- what each stronghold is made of. out = its open-air rooms, edge = what stands round them, up/low = wall paint, fl = floor kinds, roof, items on the walls, mood = [sky, ambient colour, ambient, sun colour, sun, lamp] */
const SHP = {
  clinic: { out: ['court'], up: '#d9dccd', low: '#6f9f90', fl: { _: 1, wait: 2, service: 3, court: 0 }, roof: ['#6c7472', 'flat'], items: ['poster', 'board', 'vent', 'clock', 'ext', 'plaster', 'sign'], sign: '#c9412e', mood: [0x10181a, 0x9db4ae, 1.485, 0xd8e4d8, 1.124, 0xe8fff0] },
  prison: { out: ['yard', 'warden'], edge: 'mesh', leaf: '#7f8d95', up: '#a9aca4', low: '#5f7a6a', fl: { _: 3, control: 1 }, roof: ['#6b6f70', 'flat'], items: ['pipe', 'vent', 'cage', 'plaster', 'sign'], sign: '#e0b23a', mood: [0x10141a, 0xb4bab8, 1.7, 0xe8e4d8, 1.35, 0xffe0a0] },
  sh_spring: { out: [], up: '#bcd6c8', low: '#9a6248', ribs: 1, fl: { _: 3 }, roof: ['#8fb3a2', 'glass'], items: [], mood: [0x16201a, 0xa8c4ae, 1.583, 0xf0f4d0, 1.45, 0xf4ffd8] },
  sh_summer: { out: ['gate', 'racks', 'tanks', 'tower'], edge: 'mesh', up: '#a2978a', low: '#5a5048', fl: { _: 3, control: 1 }, roof: ['#5f4f44', 'metal'], items: ['pipe', 'vent', 'board', 'sign'], sign: '#e0852a', mood: [0x2e2620, 0xdcd2ca, 2.0, 0xffdcb8, 2.0, 0xffb060] },
  sh_autumn: { out: ['gate', 'midway', 'stage'], edge: 'hoard', up: '#8a5a36', low: '#6a4226', ribs: 2, fl: { _: 2, gate: 0, midway: 0, orchard: 2 }, roof: ['#6a4630', 'wood'], items: ['poster', 'lampw', 'poster2'], mood: [0x241a28, 0xc8b8c0, 1.323, 0xffd0a0, 1.812, 0xffc060] },
  sh_winter: { out: ['yard', 'road'], edge: 'mesh', up: '#a3aa9a', low: '#56613f', fl: { _: 3, yard: 0, road: 0 }, roof: ['#cfd9e0', 'metal'], items: ['pipe', 'poster', 'vent', 'ext'], mood: [0x18222e, 0xa4bcdc, 1.533, 0xe0e8f4, 1.087, 0xffd090] },
  lab7: { out: [], up: '#d5dcdc', low: '#7fa3ae', fl: { _: 1, gen: 4, base: 4, contain: 4 }, roof: ['#7d878b', 'flat'], items: ['vent', 'screenw', 'sign', 'pipe', 'ext'], sign: '#d9b233', mood: [0x0c1418, 0x98b4c4, 1.421, 0xc8dce4, 0.906, 0xc8f0ff] },
  records: { out: [], up: '#c6b48e', low: '#6e4f34', fl: { _: 5, land0: 1 }, roof: ['#6e675a', 'flat'], items: ['frame', 'frame2', 'clock', 'board', 'vent'], mood: [0x181410, 0xb4a890, 1.421, 0xffe0b0, 1.087, 0xffd898] },
  mast: { out: 'all', but: ['shed'], edge: 'bank', up: '#8a7452', low: '#5a4630', ribs: 2, fl: { _: 0, shed: 2 }, roof: ['#54606a', 'metal'], items: ['board', 'lampw'], mood: [0x24243c, 0xc0c0d6, 1.62, 0xffb488, 2.0, 0xffc070] },
  plant_gate: { out: ['road', 'court'], edge: 'barrier', up: '#8f999d', low: '#50606a', fl: { _: 3 }, roof: ['#56636b', 'metal'], items: ['pipe', 'vent', 'sign', 'board'], sign: '#e8b62a', mood: [0x141a1e, 0xa0acb4, 1.421, 0xf0dcb8, 1.36, 0xffe0a0] },
  plant_line: { out: ['dock'], edge: 'barrier', up: '#98a1a2', low: '#50606a', fl: { _: 3, office: 5, catwalk: 4 }, roof: ['#56636b', 'metal'], items: ['pipe', 'vent', 'sign', 'poster', 'ext'], sign: '#e8b62a', mood: [0x141a1e, 0xa4acac, 1.388, 0xf4dcb0, 1.087, 0xffdc98] },
  plant_tanks: { out: ['pipes'], edge: 'barrier', up: '#98a1a2', low: '#50606a', fl: { _: 3, pipes: 4 }, roof: ['#56636b', 'metal'], items: ['pipe', 'vent', 'sign', 'pipe'], sign: '#c9412e', mood: [0x141c18, 0xa0b0a0, 1.388, 0xe8e4b0, 1.087, 0xe8ffa0] } };
const shP = (H) => SHP[H.dest] || SHP.clinic;
const shOut = (H, k) => { const P = shP(H); return P.out === 'all' ? !(P.but || []).includes(k) : P.out.includes(k); };
const shKeys = {}; const shMoodKeys = (H) => shKeys[H.dest] ||= (([a, b, c, d, e]) => [[0, a, b, c, d, e, .35], [24, a, b, c, d, e, .35]])(shP(H).mood);
/* the last room a tile belongs to */
const shRoomOf = (R, x, y) => { for (const k in R) { const r = R[k]; if (x >= r[0] && x < r[0] + r[2] && y >= r[1] && y < r[1] + r[3]) return k; } return null; };
function shFloorAttr(geo, H, rk) { const r = ZH.SH_ROOMS[rk], n = geo.attributes.position.count, a = new Float32Array(n * 4), kd = new Float32Array(n), F = shP(H).fl, v = F[rk] != null ? F[rk] : shOut(H, rk) ? (F._ === 3 ? 3 : 0) : F._; const q = [(ZH.SH_AX + r[0]) * T, (ZH.SH_AY + r[1]) * T, (ZH.SH_AX + r[0] + r[2]) * T, (ZH.SH_AY + r[1] + r[3]) * T];
  for (let i = 0; i < n; i++) { a.set(q, i * 4); kd[i] = v; } geo.setAttribute('aRm', new THREE.BufferAttribute(a, 4)); geo.setAttribute('aKd', new THREE.BufferAttribute(kd, 1)); }
/* which rooms have their near walls down: those with one of the squad in them (eased) */
const cutNow = {}; let cutKey = '', cutT = 0;
function shCutTick(H) { const now = performance.now(), dt = Math.min(.1, (now - cutT) / 1000); cutT = now; if (cutKey !== arena.key) { cutKey = arena.key; for (const k in cutNow) delete cutNow[k]; } const R = ZH.SH_ROOMS, on = {};
  if (!H.camp) for (const u of H.units || []) if (u.hp > 0) { const x = Math.floor(u.w.x - ZH.SH_AX + .001), y = Math.floor(u.w.y - ZH.SH_AY + .001); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = shRoomOf(R, x + dx, y + dy); if (k) { on[k] = 1; break; } } }
  for (const k in on) if (cutNow[k] == null) cutNow[k] = 0; let n = 0; for (const k in cutNow) { cutNow[k] = Math.max(0, Math.min(1, cutNow[k] + (on[k] ? 1 : -1) * dt / .3)); if (!cutNow[k] && !on[k]) { delete cutNow[k]; continue; } if (n < 6 && R[k]) { const r = R[k]; SURF_U.uCut.value[n].set((ZH.SH_AX + r[0]) * T, (ZH.SH_AY + r[1]) * T, (ZH.SH_AX + r[0] + r[2]) * T, (ZH.SH_AY + r[1] + r[3]) * T); SURF_U.uCutA.value[n++] = cutNow[k]; } }
  SURF_U.uCutN.value = n;
  /* an unopened room in front of the squad's room sinks with the wall between them: a dark floor, not a roof they fight behind */
  for (const k in arena.fog) { const q = R[k], grp = arena.fog[k]; if (!q || grp.children.length < 2) continue; let low = false; for (const c in on) { const r = R[c]; if (!r) continue; const ox = q[0] <= r[0] + r[2] && q[0] + q[2] >= r[0], oy = q[1] <= r[1] + r[3] && q[1] + q[3] >= r[1]; if ((ox && q[1] === r[1] + r[3] + 1) || (oy && q[0] === r[0] + r[2] + 1)) low = true; } if (grp.userData.low !== low) { grp.userData.low = low; for (const m of grp.children) m.visible = m.userData.sunk ? low : !low; } } }
/* open-air rooms lose the building wall: mesh fence, painted hoarding, concrete barrier or an earth bank */
function shOpenEdges(H, wallAt, doorAt, isFloor, g) { const P = shP(H), R = ZH.SH_ROOMS, Q = new Parts(), AX = ZH.SH_AX, AY = ZH.SH_AY, keep = {};
  for (const key of Object.keys(wallAt)) { const [x, y] = key.split(',').map(Number); let all = true; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const k = shRoomOf(R, x + dx, y + dy); if (k && !shOut(H, k)) all = false; } if (all) keep[key] = 1; }
  for (const key of Object.keys(keep)) delete wallAt[key];
  for (const key of Object.keys(keep)) { const [x, y] = key.split(',').map(Number), cx = (AX + x + .5) * T, cz = (AY + y + .5) * T, h1 = hash(x * 7 + 3, y * 13 + 1); 
    if (P.edge === 'bank') { const G2 = ['#5f7a3a', '#6a8440', '#567034']; Q.put(new THREE.CylinderGeometry(T * .42, T * .72, .75 + h1 * .3, 7), '#6a5236', M4(cx, .34, cz, h1 * 6)); Q.put(new THREE.CylinderGeometry(T * .36, T * .45, .2, 7), G2[(h1 * 3) | 0], M4(cx, .78 + h1 * .15, cz, h1 * 6)); if (h1 > .45) Q.put(new THREE.IcosahedronGeometry(.32 + h1 * .25, 0), h1 > .75 ? '#8c8478' : '#4f7038', M4(cx + (h1 - .7) * 2, 1.0, cz + .3, h1 * 9)); continue; }
    if (P.edge === 'mesh') Q.put(new THREE.CylinderGeometry(.055, .055, 1.75, 6), '#4a5158', M4(cx, .87, cz)); else if (P.edge === 'hoard') Q.put(new THREE.BoxGeometry(.16, 1.25, .16), '#5a3a22', M4(cx, .62, cz));
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const nk = (x + dx) + ',' + (y + dy); if (!keep[nk] && !wallAt[nk] && !doorAt[nk]) continue; if (keep[nk] && dx + dy < 0) continue; const len = keep[nk] ? T : T / 2, ry = dx ? 0 : Math.PI / 2, o = len / 2 * (dx + dy), b = (w, h, d, col, px, py, pz = 0, rz = 0) => Q.put(new THREE.BoxGeometry(w, h, d), col, M4(cx + (dx ? o : 0), 0, cz + (dx ? 0 : o), ry).multiply(M4(px, py, pz, 0, 0, rz)));
      if (P.edge === 'mesh') { for (const py of [.12, .85, 1.6]) b(len, .045, .045, '#6d767c', 0, py); for (let i = 0; i < len / .3; i++) b(.022, 1.5, .022, '#7d868b', -len / 2 + (i + .5) * .3, .86); if (P !== SHP.sh_winter) b(len, .05, .16, '#8f989c', 0, 1.78); else b(len, .07, .12, '#f2f6f8', 0, 1.66); }
      else if (P.edge === 'hoard') { for (let i = 0; i < len / .4; i++) { const c = hash(x * 5 + i + dx, y * 3 + i); b(.37, 1.0 + c * .16, .07, ['#a8683a', '#b0733f', '#96592f'][(c * 3) | 0], -len / 2 + (i + .5) * .4, .55); } b(len, .09, .12, '#e8d8b0', 0, .95, 0); b(len, .09, .12, '#b8402e', 0, .4, 0); }
      else { b(len, 1.05, .3, '#8d918f', 0, .52); b(len, .16, .5, '#777c7c', 0, .08); b(len, .22, .31, '#d2a42e', 0, .82); for (let i = 0; i < len / .8; i++) b(.3, .23, .32, '#33373a', -len / 2 + (i + .5) * .8, .82); b(len, .04, .04, '#6d767c', 0, 1.45); b(len, .04, .04, '#6d767c', 0, 1.25); b(.06, .5, .06, '#4a5158', 0, 1.25); } } }
  if (Object.keys(Q.p).length) Q.build(g, 0); }
/* doors that look like doors: a frame and a lintel in the wall, a leaf with a handle, a small window, and a red bar across when locked */
function shDoorAxis(d, isFloor) { const [, , x, y, w, h] = d; return w > 1 ? 'x' : h > 1 ? 'z' : isFloor(x - 1, y) && isFloor(x + 1, y) ? 'z' : 'x'; }   /* the way the leaf runs */
function shDoor(H, i, isFloor, g) { const d = ZH.SH_DOORS[i], [a, b0, x0, y0, w, h] = d, LK = (H.plan || {}).look || {}, ax = shDoorAxis(d, isFloor), n = ax === 'x' ? w : h, L = n * T - .2, D = new Parts(), cx = (ZH.SH_AX + x0 + w / 2) * T, cz = (ZH.SH_AY + y0 + h / 2) * T, ry = ax === 'x' ? 0 : Math.PI / 2, open = shOut(H, a) && shOut(H, b0), hh = open ? 1.5 : 2.05, lock = d[6];
  const col = shP(H).leaf || (lock ? (LK.lockDoor || '#7a3b2a') : LK.door || '#7a6650'), dk = '#' + new THREE.Color(col).multiplyScalar(.62).getHexString(), b = (bw, bh, bd, c, x, y, z = 0, rz = 0) => D.put(new THREE.BoxGeometry(bw, bh, bd), c, M4(cx, 0, cz, ry).multiply(M4(x, y, z, 0, 0, rz)));
  const lv = n > 1 || L > 2 ? 2 : 1, lw = L / lv; for (let k = 0; k < lv; k++) { const x = -L / 2 + (k + .5) * lw; b(lw - .05, hh, .12, col, x, hh / 2); for (const s of [-.075, .075]) { b(lw - .3, hh * .34, .02, dk, x, hh * .27, s); if (!open) { b(lw * .42, .42, .02, '#22303a', x, hh * .74, s); b(lw * .42, .05, .03, col, x, hh * .74, s); } b(.07, .22, .08, '#d8c890', x + (k ? -1 : 1) * (lw / 2 - .16) * (lv > 1 ? 1 : 1), hh * .5, s); } }
  if (lock) for (const s of [-.1, .1]) { b(L * .96, .16, .05, '#d9a52e', 0, hh * .52, s); for (let k = 0; k < L / .4; k++) b(.16, .162, .055, '#2b2723', -L / 2 + (k + .5) * .4, hh * .52, s); b(.3, .36, .08, '#3a3f45', 0, hh * .52, s * 1.2); }
  const grp = new THREE.Group(), gs = []; for (const [c, list] of Object.entries(D.p)) { const cc = new THREE.Color(c); for (const q of list) { const m = q.attributes.position.count, arr = new Float32Array(m * 3); for (let j = 0; j < m; j++) { arr[j * 3] = cc.r; arr[j * 3 + 1] = cc.g; arr[j * 3 + 2] = cc.b; } q.setAttribute('color', new THREE.BufferAttribute(arr, 3)); gs.push(q); } }
  const m = new THREE.Mesh(mergeGeometries(gs), toonVC()); m.castShadow = m.receiveShadow = true; grp.add(m); g.add(grp); return grp; }
/* everything fixed to the walls is one mesh with the walls' own material, so it drops and fades with its wall */
function shDressWalls(H, wallAt, doorAt, isFloor, g, WT, wh) { const P = shP(H), R = ZH.SH_ROOMS, AX = ZH.SH_AX, AY = ZH.SH_AY, Q = new Parts(), CAP = new Parts(), hw = WT * T / 2, UP = P.up, LOW = P.low, dk = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
  for (const key of Object.keys(wallAt)) { const [x, y] = key.split(',').map(Number), cx = (AX + x + .5) * T, cz = (AY + y + .5) * T; for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const nk = (x + dx) + ',' + (y + dy); if (!wallAt[nk] && !doorAt[nk]) continue; CAP.put(new THREE.BoxGeometry(dx ? T / 2 : WT * T - .02, .03, dx ? WT * T - .02 : T / 2), '#4a423a', M4(cx + dx * T / 4, .48, cz + dy * T / 4)); } }
  for (const d of ZH.SH_DOORS) { const [a, b0, x0, y0, w, h] = d, ax = shDoorAxis(d, isFloor), n = ax === 'x' ? w : h, L = n * T, cx = (AX + x0 + w / 2) * T, cz = (AY + y0 + h / 2) * T, ry = ax === 'x' ? 0 : Math.PI / 2, op = shOut(H, a) && shOut(H, b0), b = (bw, bh, bd, c, x, y) => Q.put(new THREE.BoxGeometry(bw, bh, bd), c, M4(cx, 0, cz, ry).multiply(M4(x, y, 0)));
    const hh = op ? 1.6 : 2.1, fc = dk(LOW, .55); for (const s of [-1, 1]) b(.16, hh, .42, fc, s * (L / 2 - .06), hh / 2); if (!op) { b(L, .14, .42, fc, 0, 2.14); b(L, wh - 2.2, WT * T, UP, 0, (wh + 2.2) / 2); b(L, .05, WT * T + .1, dk(UP, .7), 0, wh + .02); } }
  for (const key of Object.keys(wallAt)) { const [x, y] = key.split(',').map(Number), cx = (AX + x + .5) * T, cz = (AY + y + .5) * T, solid = (dx, dy) => wallAt[(x + dx) + ',' + (y + dy)] || doorAt[(x + dx) + ',' + (y + dy)];
    for (const f of [0, 1]) {   /* the two faces the camera sees: +z (f 0) and +x (f 1) */
      const L0 = f ? solid(0, 1) : solid(-1, 0), R0 = f ? solid(0, -1) : solid(1, 0); if (!L0 && !R0) continue; const k = f ? shRoomOf(R, x + 1, y) : shRoomOf(R, x, y + 1), back = f ? isFloor(x - 1, y) || doorAt[(x - 1) + ',' + y] : isFloor(x, y - 1) || doorAt[x + ',' + (y - 1)], inside = k && !shOut(H, k), w = (L0 ? T / 2 : hw) + (R0 ? T / 2 : hw), ox = ((R0 ? T / 2 : hw) - (L0 ? T / 2 : hw)) / 2 + 0, ry = f ? Math.PI / 2 : 0, h1 = hash(x * 19 + f * 7 + 3, y * 23 + 5), h2 = hash(x * 3 + 11, y * 31 + f * 13);
      const b = (bw, bh, bd, c, px, py, pz = 0, rz = 0) => Q.put(new THREE.BoxGeometry(bw, bh, bd), c, M4(cx, 0, cz, ry).multiply(M4(px, py, hw + bd / 2 + pz, 0, 0, rz)));
      b(w + .012, wh - 1.02, .02, inside ? UP : dk(UP, .86), ox, (wh + 1) / 2); b(w + .012, 1.02, .035, inside ? LOW : dk(LOW, .72), ox, .51); b(w, .07, .06, dk(LOW, .6), ox, 1.04); b(w, .17, .06, dk(LOW, .45), ox, .085); b(w, .1, .05, dk(UP, .68), ox, wh - .08);
      if (P.ribs) for (let i = 0; i < w / .6 - .01; i++) b(P.ribs === 1 ? .07 : .04, wh - 1.1, .05, P.ribs === 1 ? '#eef4ee' : dk(UP, .62), ox - w / 2 + (i + .5) * .6, (wh + 1.04) / 2);
      if (P.ribs === 1) { b(w, .06, .05, '#eef4ee', ox, 1.8); if (h1 < .25) b(.52, .7, .055, '#33483f', ox + .02, 1.42); continue; }
      if (w < T - .1) continue;
      if ((!inside || !back) && h1 < (inside ? .42 : .5)) {   /* a window to the outside */ const gl = inside ? (h2 < .4 ? '#6f97a4' : '#a9cdd4') : '#2b3a42'; b(1.36, 1.02, .05, dk(LOW, .5), 0, 1.72); b(1.2, .86, .06, gl, 0, 1.72); b(.05, .86, .075, dk(LOW, .5), 0, 1.72); b(1.2, .05, .075, dk(LOW, .5), 0, 1.78); b(1.5, .07, .16, dk(UP, .75), 0, 1.18); if (h2 > .45) for (let i = 0; i < 3; i++) b(1.55, .17, .05, ['#8a6238', '#7a5630', '#966c40'][i], 0, 1.44 + i * .29, .07, (hash(x + i, y) - .5) * .28); continue; }
      if (!inside) { if (h1 > .86) { b(.12, wh - .1, .12, '#5d6468', .7, wh / 2); } else if (h1 > .72) b(.9, .7, .03, dk(UP, .55), -.2, .75); continue; }
      if (h2 > .62 || !P.items.length) continue; const it = P.items[(h1 * 97 | 0) % P.items.length], X = (h2 - .3) * .8;
      if (it === 'poster') { const c = ['#c8553d', '#3f7a8c', '#d8a53a'][(h1 * 31 | 0) % 3]; b(.62, .84, .02, '#eee6d0', X, 1.7, .03, (h2 - .3) * .14); b(.5, .46, .025, c, X, 1.8, .035, (h2 - .3) * .14); b(.4, .05, .025, '#4a443c', X, 1.45, .035); }
      else if (it === 'poster2') { b(.9, .6, .02, '#d9a53a', X, 1.75, .03, -.05); b(.7, .16, .025, '#a8322a', X, 1.8, .035, -.05); b(.5, .06, .025, '#4a2a20', X, 1.6, .035, -.05); }
      else if (it === 'board') { b(1.3, .82, .05, '#7a5a38', X, 1.72); b(1.18, .7, .055, '#b98f5c', X, 1.72); for (const [px, py, c, r] of [[-.38, .12, '#f4f0e2', .06], [-.02, -.08, '#f0dc8a', -.08], [.3, .14, '#f4f0e2', .1], [.36, -.18, '#c9dce0', 0]]) b(.26, .3, .065, c, X + px, 1.72 + py, 0, r); }
      else if (it === 'vent') { b(.8, .5, .06, '#8d979a', X, 2.05); for (let i = 0; i < 4; i++) b(.68, .05, .075, '#3a4145', X, 1.9 + i * .1); }
      else if (it === 'clock') { b(.46, .46, .06, '#2e3236', X, 1.95); b(.38, .38, .07, '#f2f0e4', X, 1.95); b(.03, .16, .08, '#222', X, 2.0); b(.12, .03, .08, '#222', X + .05, 1.95); }
      else if (it === 'ext') { b(.24, .5, .18, '#c23a2a', X, 1.42); b(.1, .12, .1, '#26282a', X, 1.74); b(.42, .28, .03, '#c23a2a', X, 2.1); b(.1, .16, .035, '#f4f0e2', X, 2.1); }
      else if (it === 'plaster') { b(1.0, .62, .03, dk(UP, .8), X, 1.62, .01, .2); b(.7, .78, .03, dk(UP, .8), X + .1, 1.55, .012, -.3); for (let r = 0; r < 3; r++) for (let i = 0; i < 3 - (r % 2); i++) b(.22, .1, .035, ['#9a5a44', '#8a4e3a', '#a5654c'][(i + r) % 3], X - .22 + i * .25 + (r % 2) * .12, 1.45 + r * .13, .018); }
      else if (it === 'pipe') { b(w, .11, .11, '#77818a', ox, 2.28, .05); b(w, .07, .07, P.sign || '#a8453a', ox, 2.1, .05); b(.16, .2, .16, '#5a636b', X, 2.28, .03); if (h1 > .5) b(.11, 1.5, .11, '#77818a', .8, 1.5, .05); }
      else if (it === 'sign') { b(.74, .5, .04, P.sign, X, 1.8); b(.6, .36, .045, '#f4f0e2', X, 1.8); b(.14, .3, .05, P.sign, X, 1.8); b(.36, .1, .05, P.sign, X, 1.8); }
      else if (it === 'cage') { b(.5, .34, .22, '#3d444c', X, 2.1); b(.36, .22, .24, '#ffe6a8', X, 2.1); for (const px of [-.12, 0, .12]) b(.03, .34, .26, '#2b3036', X + px, 2.1); }
      else if (it === 'screenw') { b(.9, .6, .08, '#2a3238', X, 1.8); b(.78, .48, .09, h2 < .3 ? '#5fa8a0' : '#2f4a52', X, 1.8); b(.5, .05, .095, '#c8f0e0', X - .06, 1.88); b(.3, .05, .095, '#c8f0e0', X - .16, 1.76); }
      else if (it === 'frame' || it === 'frame2') { const c = it === 'frame' ? '#54745e' : '#8a5a4a'; b(.8, .6, .05, '#5a3e24', X, 1.8); b(.66, .46, .055, '#e8dcc0', X, 1.8); b(.54, .34, .06, c, X, 1.8); b(.2, .22, .065, '#d9b98a', X, 1.76); }
      else if (it === 'lampw') { b(.1, .3, .2, '#3a2e24', X, 1.95); b(.24, .26, .24, '#ffd890', X, 1.8, .1); } } }
  for (const [QQ, wall] of [[Q, 1], [CAP, 0]]) { const gs = []; for (const [c, list] of Object.entries(QQ.p)) { const cc = new THREE.Color(c); for (const q of list) { const n = q.attributes.position.count, arr = new Float32Array(n * 3); for (let j = 0; j < n; j++) { arr[j * 3] = cc.r; arr[j * 3 + 1] = cc.g; arr[j * 3 + 2] = cc.b; } q.setAttribute('color', new THREE.BufferAttribute(arr, 3)); gs.push(q); } }
    if (!gs.length) continue; const m = new THREE.Mesh(mergeGeometries(gs), wall ? surfMat('#ffffff', true, true) : toonVC()); m.receiveShadow = true; m.renderOrder = -1;   /* before the plain walls behind it, which then shade no pixel; the walls throw the shadow */ if (wall) m.userData.shWall = 1; g.add(m); } }
/* an unopened room shows its roof (an open-air one a thin dark mist), so the place reads as a building from outside */
function shRoof(H, k) { const [x0, y0, w, h] = ZH.SH_ROOMS[k], P = shP(H), LK = (H.plan || {}).look || {}, grp = new THREE.Group(), hh = (LK.wallH || 2.6) + .06, cx = (ZH.SH_AX + x0 + w / 2) * T, cz = (ZH.SH_AY + y0 + h / 2) * T, W = (w + .8) * T, D = (h + .8) * T, h1 = hash(x0 * 7 + 1, y0 * 11 + 5);
  if (shOut(H, k)) { const m = new THREE.Mesh(new THREE.BoxGeometry(W, 1.7, D), roofMist); m.position.set(cx, .87, cz); m.renderOrder = 4; m.userData.noInk = true; grp.add(m); return grp; }
  const Q = new Parts(), [col, kind] = P.roof, dk = (q) => '#' + new THREE.Color(col).multiplyScalar(q).getHexString(), b = (bw, bh, bd, c, x, y, z, r = 0) => Q.put(new THREE.BoxGeometry(bw, bh, bd), c, M4(cx + x, hh + y, cz + z, r)); Q.put(new THREE.BoxGeometry(W, hh, D), col, M4(cx, hh / 2, cz));
  if (kind === 'metal' || kind === 'wood') { const st = kind === 'metal' ? .5 : .42; for (let i = 0; i < W / st - .5; i++) b(kind === 'metal' ? .07 : .03, .05, D, dk(kind === 'metal' ? 1.18 : .7), -W / 2 + (i + .5) * st, .02, 0); if (W > 4) b(W * .22, .03, D * .3, kind === 'metal' ? '#7a5238' : dk(.8), (h1 - .5) * W * .5, .05, D * .15); }
  else if (kind === 'glass') { for (let i = 0; i <= W / 1.2; i++) b(.09, .07, D, '#e8f0ea', -W / 2 + i * 1.2, .02, 0); for (let i = 0; i <= D / 1.8; i++) b(W, .07, .09, '#e8f0ea', 0, .02, -D / 2 + i * 1.8); for (let i = 0; i < w * h / 3; i++) { const a = hash(x0 + i * 5, y0 + 3), c = hash(x0 + 9, y0 + i * 7); b(1.1, .03, 1.0, a < .4 ? '#2c3a34' : '#6f9a86', (Math.floor(a * W / 1.2) + .5) * 1.2 - W / 2, .01, (Math.floor(c * D / 1.8) + .5) * 1.8 - D / 2); } }
  else { b(W - .5, .02, D - .5, dk(1.12), 0, .01, 0); for (const [px, pz, pw, pd] of [[0, -D / 2 + .12, W, .24], [0, D / 2 - .12, W, .24], [-W / 2 + .12, 0, .24, D], [W / 2 - .12, 0, .24, D]]) b(pw, .2, pd, dk(1.5), px, .1, pz); for (let i = 1; i < W / 3; i++) b(.05, .02, D - .6, dk(.86), -W / 2 + i * 3, .025, 0); }
  const n = kind === 'glass' || kind === 'wood' ? 0 : Math.min(4, Math.round(w * h / 7)); for (let i = 0; i < n; i++) { const a = hash(x0 * 3 + i * 7, y0 + 2), c = hash(x0 + 4, y0 * 5 + i * 11), px = (a - .5) * (W - 2.6), pz = (c - .5) * (D - 2.4), t = (hash(x0 + i, y0 + i * 3) * 4) | 0; if (Math.hypot(px, pz) < .7) continue;
    if (t === 0) { b(1.3, .7, 1.0, '#a3aaa8', px, .35, pz); b(1.36, .06, 1.06, '#7d8584', px, .72, pz); b(.7, .05, .7, '#3a4042', px - .1, .77, pz); } else if (t === 1) { b(1.3, .22, 1.3, '#d0d6d2', px, .11, pz); b(1.12, .1, 1.12, '#3f5b68', px, .2, pz); b(.05, .12, 1.12, '#d0d6d2', px, .21, pz); } else if (t === 2) { Q.put(new THREE.CylinderGeometry(.16, .16, .7, 8), '#8a9290', M4(cx + px, hh + .35, cz + pz)); Q.put(new THREE.ConeGeometry(.3, .24, 8), '#6d7574', M4(cx + px, hh + .8, cz + pz)); } else { b(Math.min(2.4, W * .4), .12, .12, '#8a7a62', px, .1, pz); b(.12, .12, Math.min(2, D * .4), '#8a7a62', px + .5, .1, pz); } }
  if (k === 'theatre') { b(3.4, .03, 3.4, '#e8e8dc', 0, .03, 0); b(2.7, .04, .9, '#b8392c', 0, .04, 0); b(.9, .042, 2.7, '#b8392c', 0, .04, 0); }
  if (P === SHP.sh_winter) for (let i = 0; i < 3; i++) b(W * .3, .14, D * .3, '#f2f6f9', (hash(x0 + i, 3) - .5) * W * .6, .06, (hash(y0 + i, 5) - .5) * D * .6, .2);
  Q.build(grp, 0, false); const dm = new THREE.Mesh(new THREE.BoxGeometry((w + .9) * T, .5, (h + .9) * T), sunkM); dm.position.set(cx, .22, cz); dm.visible = false; dm.userData.noInk = true; dm.renderOrder = 1; dm.userData.sunk = 1; grp.add(dm); return grp; }
const sunkM = new THREE.MeshBasicMaterial({ color: 0x0c0e11, transparent: true, opacity: .84, depthWrite: false }); const roofMist = new THREE.MeshBasicMaterial({ color: 0x14161a, transparent: true, opacity: .62, depthWrite: false });
/* mood: a lamp's pool in each room and daylight through the west windows, one additive mesh each */
const moodM = {}; const moodMat = (c, o) => moodM[c + '|' + o] ||= Object.assign(addM(glowT, c), { opacity: o });
function shMood(H, g) { const P = shP(H), R = ZH.SH_ROOMS, gs = []; for (const [k, [x0, y0, w, h]] of Object.entries(R)) { if (shOut(H, k)) continue; const n = Math.max(1, Math.round(Math.max(w, h) / 4)); for (let j = 0; j < n; j++) { const f = (j + .5) / n, cx = w >= h ? x0 + w * f : x0 + w / 2, cy = w >= h ? y0 + h / 2 : y0 + h * f, sz = Math.max(1.9, Math.min(w, h, 5) * 1.05) * T; if (hash(x0 + j * 3, y0) < .16) continue; gs.push(poolG.clone().scale(sz, 1, sz).translate((ZH.SH_AX + cx) * T, .1, (ZH.SH_AY + cy) * T)); } }
  if (gs.length) { const m = new THREE.Mesh(mergeGeometries(gs), moodMat(P.mood[5], .34)); m.renderOrder = 2; m.userData.noInk = true; g.add(m); } }

function buildArena() {
  const H = G.S.sh, key = H ? H.akey || H.dest : '';
  if (arena && arena.key === key && H && H.camp) { let ch = false; (H.lights || []).forEach((l, i) => { const m = arena.cones[i]; if (m) { m.visible = l.on; m.rotation.y = -l.a; } }); if (campZoneSync(H)) ch = true; { const fk = campFenceKey(H); if (fk !== arena.fkey) { arena.fkey = fk; arena.g.remove(arena.fg); freeTree(arena.fg); arena.fg = campFence(H); arena.g.add(arena.fg); ch = true; } } for (const b of H.blds) { const e = arena.bm[b.i]; if (!e) continue; if (e.dead !== b.dead) { arena.g.remove(e.m); freeTree(e.m); e.m = campB(b); arena.g.add(e.m); e.dead = b.dead; ch = true; } const px = (ZH.SH_AX + b.x + b.bw / 2) * T, pz = (ZH.SH_AY + b.y + b.bh / 2) * T; e.m.position.set(px + (b.hitT > 0 ? Math.sin(b.hitT * 2.3) * .05 : 0), 0, pz); } return ch; }
  if (arena && arena.key === key) { if (H) { if (arena.lamps) gloomLamps(arena, H); shWallFade(H); shCutTick(H); arena.doors.forEach((m, i) => { const d = H.doors[i]; m.visible = !!d && !d.open && !d.broken; }); let ch = false; for (const k in arena.fog) { const v = !(H.rev || {})[k]; if (arena.fog[k].visible !== v) { arena.fog[k].visible = v; ch = true; } } syncArenaBits(H); return ch; } return false; }
  if (arena) { scene.remove(arena.g); freeTree(arena.g); arena = null; }
  if (!H || !window.ZH || !ZH.SH_ROOMS) return false;
  if (H.camp) {   /* 3D.116 a faction camp: their own town, built from the same buildings as ours */
    const P = ZH.CAMP_PLAN[H.raid] || ZH.CAMP_PLAN.toll, AX = ZH.SH_AX, AY = ZH.SH_AY, g = new THREE.Group(), bm = {};
    const box = (w, h, d, col, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * T, h, d * T), toon(col)); m.position.set(x * T, y, z * T); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    /* 3D.119 owner: "copy the same map as our town": the same painted ground material, the same grass tufts, bushes, pebbles,
       yard clutter, pines and leafy trees, rocks, and the town's own fence pieces */
    const GR = SEASON_PAL[season()].grass, SP = SEASON_PAL[season()], DIRT = P.dirt || ['#b08a52', '#ad874f', '#b38d55', '#a9854d'], X0 = -22, Y0 = -16, NX = H.gw + 44, NY = H.gh + 40, tcs = new Float32Array(NX * NY * 3), cc = new THREE.Color();
    const BX = H.box || [3, 3, 24, 24], CG = H.cg || { gx: 13, sq: 15, y1: 24 }, BV = (x) => x >= CG.gx - 1 && x <= CG.gx + 2, ed = (x, y) => Math.max(0, BX[0] - x, x - BX[2], BX[1] - y, y - BX[3]), isPath = (x, y) => (BV(x) && y > BX[3]) || (CG.east && x > BX[2] && (y === CG.east[1] || y === CG.east[1] + 1)), cell = (x, y) => (H.grid[y] && H.grid[y][x]) || '';   /* 3D.279 the camp's own size: the boulevard, the square and the road out follow it */
    const GND = H.gnd || [], gk = (x, y) => { for (let i = GND.length - 1; i >= 0; i--) { const q = GND[i]; if (x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h) return q.k; } return null; };   /* 3D.339 hard ground the camp lays by tile: a highway, a car park, hard standing, fields */
    const street = (x, y) => BV(x) || (y >= CG.sq && y <= CG.sq + 1) || x === BX[0] + 1 || x === BX[2] - 1 || y === BX[1] + 1 || y === BX[3] - 1;
    const grow = (x, y) => { return false; const d = Math.min(x - 4, 23 - x, y - 4, 23 - y), c = hash(Math.floor(x / 3) * 7 + 1, Math.floor(y / 3) * 5 + 3); return (d === 0 && hash(x * 5, y * 3) < .6) || (d === 1 && hash(x * 3, y * 7) < .3) || (c < .22 && hash(x, y * 11) < .55); };
    for (let y = Y0; y < Y0 + NY; y++) for (let x = X0; x < X0 + NX; x++) { const r = hash(x + 911, y + 377), e = ed(x, y), inB = e === 0 && cell(x, y) !== 'W';
      cc.set(gk(x, y) && cell(x, y) !== 'W' ? CAMP_SURF[gk(x, y)][(r * 4) | 0] : P.path && ((inB && street(x, y)) || (isPath(x, y) && y <= BX[3] + 5 && r < .85)) ? P.path : inB && grow(x, y) && cell(x, y)[0] !== 'K' ? (r < .5 ? '#90a046' : '#97a44a') : inB || isPath(x, y) || (e === 1 && r < .55) ? DIRT[(r * 4) | 0] : e <= 4 && r < .4 ? '#a39150' : GR[(r * 6) | 0]);
      const i = ((y - Y0) * NX + (x - X0)) * 3; tcs[i] = cc.r; tcs[i + 1] = cc.g; tcs[i + 2] = cc.b; }
    const corner = (x, y) => { let r = 0, gg = 0, bb = 0, n = 0; for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const xx = x + dx - X0, yy = y + dy - Y0; if (xx < 0 || yy < 0 || xx >= NX || yy >= NY) continue; const i = (yy * NX + xx) * 3; r += tcs[i]; gg += tcs[i + 1]; bb += tcs[i + 2]; n++; } return [r / n, gg / n, bb / n]; };
    const pos = [], col = [], nrm = []; for (let y = Y0; y < Y0 + NY; y++) for (let x = X0; x < X0 + NX; x++) for (const [dx, dz] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) { pos.push((AX + x + dx) * T, 0, (AY + y + dz) * T); col.push(...corner(x + dx, y + dz)); nrm.push(0, 1, 0); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    const gm = new THREE.Mesh(gg, groundMat()); gm.receiveShadow = true; g.add(gm);
    /* scatter, the same rules as the town (buildForest) */
    const at = (x, y, a, b) => [(AX + x + a) * T, (AY + y + b) * T];
    const tufts = [], bushes = [], pebbles = [], planks = [], junk = [], barrels = [], tyres = [], lone = [], pines = [], rounds = [], rocks = [];
    for (let y = Y0 + 1; y < Y0 + NY - 1; y++) for (let x = X0 + 1; x < X0 + NX - 1; x++) { const v = cell(x, y); if (v === 'W' || v === 'G' || v[0] === 'K' || v === 'P' || gk(x, y)) continue;
      const e = ed(x, y), inB = e === 0, h1 = hash(x * 13 + 5, y * 7 + 2), h2 = hash(x * 3 + 11, y * 17 + 4), h3 = hash(x * 29 + 1, y * 11 + 9), rg = inB && grow(x, y);
      if (e >= 2 && !(Math.abs(x - CG.gx - .5) < 3.5 && y > BX[3]) && !isPath(x, y)) { const r = hash(x * 7 + 3, y * 5 + 1); if (r < Math.min(.55, .02 + (e - 1) * .07)) { const q = hash(x, y * 3); (q < .55 ? pines : rounds).push([...at(x, y, hash(x, y + 9), hash(x + 9, y)), (.75 + q * .6) * 1.35, q]); continue; } if (r > .985) { rocks.push([...at(x, y, .5, .5), 1.2 + h1 * .5, h2]); continue; } }
      const nt = inB ? (rg ? (h1 < .7 ? 2 : 1) : h1 < .1 ? 1 : 0) : isPath(x, y) ? 0 : (h1 < .55 ? 2 : h1 < .85 ? 1 : 0);
      if (inB && !rg && !H.props) { const h4 = hash(x * 41 + 7, y * 23 + 5); if (h4 < .09) planks.push([...at(x, y, .2 + .6 * h2, .2 + .6 * h3), 1.45, h1]); else if (h4 < .14) junk.push([...at(x, y, .25 + .5 * h3, .25 + .5 * h1), 1.45, h2]); else if (h4 < .175) barrels.push([...at(x, y, .3 + .4 * h1, .3 + .4 * h2), (1 + h3 * .15) * 1.45, h3]); else if (h4 < .205) tyres.push([...at(x, y, .3 + .4 * h2, .3 + .4 * h1), 1.45, h1]); else if (h4 < .26) lone.push([...at(x, y, .2 + .6 * h1, .2 + .6 * h3), 1.45, h2]); }
      for (let k = 0; k < nt; k++) { const a = hash(x + k * 31, y - k * 7), b = hash(x - k * 5, y + k * 19); tufts.push([...at(x, y, .1 + .8 * a, .1 + .8 * b), 1.1 + a * .9, b]); }
      if (!inB && h2 < .10) bushes.push([...at(x, y, .2 + .6 * h3, .2 + .6 * h1), 1 + h2 * 6, h3]);
      if (h3 < (inB ? (H.props ? .05 : .3) : .12)) pebbles.push([...at(x, y, .15 + .7 * h2, .15 + .7 * h1), 1.5 + h1 * 1.4, h2]); }
    const put = (m) => { g.add(m); return m; };
    put(instD(planksG, planks, (r) => ['#8a6a44', '#7a6248', '#9a7a52', '#6e5a44'][(r * 4) | 0], true)); put(instD(plankG, lone, (r) => ['#8a6a44', '#9a7a52', '#7a6248'][(r * 3) | 0]));
    put(instD(smallCrateG, junk, (r) => ['#9a6d3e', '#8a6038', '#a57a48'][(r * 3) | 0], true)); put(instD(barrelG, barrels, (r) => ['#5a6e7a', '#7a4a32', '#6a6e58'][(r * 3) | 0], true)); put(instD(tyreG, tyres, () => '#2e2c2a', true));
    put(instD(tuftG, tufts, (r) => SP.tuft[(r * 4) | 0])).userData.noInk = true; bushesOf(bushes, SP.bush).forEach((m) => put(m)); put(instD(pebbleG, pebbles, (r) => ['#8c8478', '#9a9080', '#7c7468'][(r * 3) | 0])).userData.noInk = true;
    const dead = rounds.filter((t) => hash(t[0] * 3.1, t[1] * 7.7) < .2), leafy = rounds.filter((t) => !dead.includes(t)), PINE = ['#3d7048', '#386a44', '#447a4e', '#33613f', '#4a7f50'], CROWN = SP.crown, dk = (c) => '#' + new THREE.Color(c).multiplyScalar(.7).getHexString();
    put(instSway(pineTrunkG, pines, () => '#5a3b23', .03, 0, .8)); put(instSway(pineCoreG, pines, (r) => dk(PINE[(r * 5) | 0]), .03, .3, 2.7)); put(instSway(pineCardsG, pines, (r) => PINE[(r * 5) | 0], 0, .3, 2.7, NEEDLE_TEX));
    put(instSway(trunkG, leafy, () => '#5a3b23', .03, 0, 1.4)); put(instSway(crownCoreG, leafy, (r) => dk(CROWN[(r * 6) | 0]), .03, 1.0, 2.5)); put(instSway(crownCardsG, leafy, (r) => CROWN[(r * 6) | 0], 0, 1.0, 2.6, LEAF_TEX)); put(instSway(deadG, dead, (r) => ['#5e4a3a', '#6a5544', '#54443a'][(r * 3) | 0], .03, 0, 2.0));
    put(instD(rockG, rocks, (r) => ['#8c8478', '#9a9080', '#7c7468'][(r * 3) | 0], true)); put(instD(rockG2, rocks, (r) => ['#a39b8e', '#8f887c'][(r * 2) | 0], true));
    /* the fence: the town's own wall pieces (Toll Kings a palisade, Greenwater a wooden fence), an open gateway with posts */
    const fg = campFence(H); g.add(fg);
    for (const b of H.blds) { const m = campB(b); g.add(m); bm[b.i] = { m, dead: b.dead }; }
    if (H.props && H.props.length) g.add(campProps(H, P));
    if (H.deco && H.deco.length) g.add(shLookGroup({ camp: true, plan: { deco: H.deco, look: { mess: 0 } } }));   /* 3D.339 the camp's set pieces, from the strongholds' kit */
    const cones = (H.lights || []).map((l) => { const m = new THREE.Mesh(new THREE.CircleGeometry(7 * T, 16, -.3, .6).rotateX(-Math.PI / 2), coneMat); m.position.set((AX + l.x) * T, .1, (AY + l.y) * T); m.userData.noInk = true; g.add(m); return m; });   /* 3D.279 the lookouts' sight on the ground */
    scene.add(g); arena = { key, g, inst: shInst(g), doors: [], bits: new THREE.Group(), fog: {}, bm, bitKey: '', fg, fkey: campFenceKey(H), cones, zg: null, zkey: '' }; campZoneSync(H); return true; }
  const D = ZH.SH_DEFS[H.dest], R = ZH.SH_ROOMS, DR = ZH.SH_DOORS, AX = ZH.SH_AX, AY = ZH.SH_AY, g = new THREE.Group(), doors = [];
  const box = (w, h, d, col, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * T, h, d * T), toon(col)); m.position.set(x * T, y, z * T); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const PL = H.plan || {}, PW = PL.W || 46, PH = PL.H || 19, TH = PL.theme || D.props;   /* 3D.276 each stronghold's own plan: its size, its floors, its theme */
  g.add(shGroundGroup(H));   /* 3D.314 the town's painted ground, tufts, bushes and trees round every stronghold (was one flat green sheet) */
  const sbox = (w, h, d, col, x, y, z, wall, rk) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w * T, h, d * T), surfMat(col, wall)); if (rk) shFloorAttr(m.geometry, H, rk); m.position.set(x * T, y, z * T); m.castShadow = !!wall; m.receiveShadow = true; if (!wall) m.renderOrder = 1; g.add(m); return m; };
  const grid = ZH.shGridOf(), isFloor = (x, y) => !!(grid[y] && grid[y][x]);
  const fl0 = { R0: D.floor[0], S: D.floor[0], R1: D.floor[1], A: D.floor[1], C: D.floor[1], B: D.floor[2], L1: D.floor[1], L2: D.floor[0], L3: D.floor[1], L4: D.floor[2] }, fl = new Proxy({}, { get: (o, k) => (PL.floor && PL.floor[k]) || fl0[k] || D.floor[1] });
  for (const [k, [x0, y0, w, h]] of Object.entries(R)) { sbox(w + 1, .06, h + 1, fl[k], AX + x0 + w / 2, 0, AY + y0 + h / 2, false, k).userData.noInk = true;   /* 3D.314 the floor runs under the thin walls to the middle of the wall line */ if (!(PL.look || {}).plain) for (let i = 2; i < w; i += 2) box(.04, .065, h, TH === 'clinic' || TH === 'lab' || TH === 'office' ? '#bcc4c0' : '#8f8a7e', AX + x0 + i, 0, AY + y0 + h / 2); }
  DR.forEach(([a, b, x0, y0, w, h], i) => { sbox(w, .066, h, fl[a], AX + x0 + w / 2, 0, AY + y0 + h / 2).userData.noInk = true; doors.push(shDoor(H, i, isFloor, g)); });
  /* walls: every non-floor tile next to a floor tile; low on the south side so the camera sees in */
  /* 3D.314 (owner: "the wall should be thinner"): a wall is a thin slab down the middle of its line of tiles (a post in each wall tile and an arm to each neighbour that is wall or door), not a block a whole tile thick */
  { const WT = (PL.look || {}).wallT || .1,   /* 3D.321 a tile is about 3.5 m: a tenth of a tile is a 35 cm wall (was .26, nearly a metre) */ LKW = PL.look || {}, wallAt = {}, doorAt = {}, QW = new Parts(), wcol = PL.wall || D.wall;
    DR.forEach(([a, b, x0, y0, w, h]) => { for (let yy = y0; yy < y0 + h; yy++) for (let xx = x0; xx < x0 + w; xx++) doorAt[xx + ',' + yy] = 1; });
    for (let y = -1; y <= PH; y++) for (let x = -1; x <= PW; x++) { if (isFloor(x, y)) continue; let n = false, south = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (isFloor(x + dx, y + dy)) { n = true; if (dy < 0) south = true; } if (n && !(LKW.noWall || []).some((q) => q[0] === x && q[1] === y)) wallAt[x + ',' + y] = LKW.wallH || 2.6; }
    shOpenEdges(H, wallAt, doorAt, isFloor, g); shDressWalls(H, wallAt, doorAt, isFloor, g, WT, LKW.wallH || 2.6);   /* 3D.337 a wall is 2.6 high, well over twice a survivor (was 1.7): owner, "wall still needs to be higher, it doesn't look like a wall" */   /* 3D.315 tall on every side: the wall fades where someone stands behind it */
    const piece = (w, d, hgt, cx, cz) => { QW.put(new THREE.BoxGeometry(w * T, hgt, d * T), wcol, M4(cx * T, hgt / 2, cz * T)); QW.put(new THREE.BoxGeometry((w + .04) * T, .05, (d + .04) * T), LKW.cap || wcol, M4(cx * T, hgt + .025, cz * T)); };
    for (const key of Object.keys(wallAt)) { const [x, y] = key.split(',').map(Number), hgt = wallAt[key], cx = AX + x + .5, cz = AY + y + .5, arm = (1 - WT) / 2; QW.put(new THREE.BoxGeometry(T, .04, T), wcol, M4(cx * T, 0, cz * T));   /* a footing under the wall line, so no grass shows where two walls run side by side */ piece(WT, WT, hgt, cx, cz);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nk = (x + dx) + ',' + (y + dy); if (!wallAt[nk] && !doorAt[nk]) continue; const hh = doorAt[nk] ? hgt : Math.min(hgt, wallAt[nk]) === hgt ? hgt : hgt; piece(dx ? arm : WT, dy ? arm : WT, hh, cx + dx * (WT / 2 + arm / 2), cz + dy * (WT / 2 + arm / 2)); } }
    for (const [c, list] of Object.entries(QW.p)) { const gq = mergeGeometries(list); gq.computeVertexNormals(); const m = new THREE.Mesh(gq, surfMat(c, true)); m.castShadow = m.receiveShadow = true; m.userData.shWall = 1; g.add(m); } }
  /* props by theme, at room edges */
  const prop = (k, x, y) => { const X = AX + x, Y = AY + y; if (PL.noEdgeProps) return; if (TH === 'clinic' || TH === 'lab' || TH === 'office') { if (k % 3 === 0) { box(1.4, .3, .65, '#f2f2ee', X, .3, Y); box(1.4, .05, .65, '#8fb6c9', X, .48, Y); } else if (k % 3 === 1) box(.5, .9, .4, '#c9d7de', X, .45, Y); else box(.7, .45, .45, '#b2493f', X, .23, Y); }
    else if (TH === 'camp') { if (k % 3 === 0) { box(.9, .55, .9, '#8a7d62', X, .28, Y); box(.6, .4, .6, '#a0743c', X + .2, .75, Y); } else if (k % 3 === 1) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, .9, 10), toon('#5f6a5a')); t.position.set(X * T, .45, Y * T); g.add(t); } else box(1.2, .5, .5, '#6b4a2e', X, .25, Y); }
    else { if (k % 2) box(.9, .5, .9, '#8a7d62', X, .25, Y); else box(.4, 1.6, .4, '#6b6f75', X, .8, Y); } };
  let k = 0; for (const [rk, [x0, y0, w, h]] of Object.entries(R)) { prop(k++, x0 + 1, y0 + .6); prop(k++, x0 + w - 1.2, y0 + .6); if (rk === 'B' || rk === 'R1') prop(k++, x0 + w / 2, y0 + .6); if (rk === 'A' && D.raid) for (let i = 0; i < 4; i++) box(.7, .5, .6, '#c8a23a', AX + x0 + 2 + i * 1.6, .25, AY + y0 + h - 1);   /* the stockpile */
    if (rk === 'C' && D.raid) for (let i = 0; i <= w * 2; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.2, 5), toon('#4a4d52')); b.position.set((AX + x0 + i / 2) * T, .6, (AY + y0 + 1.2) * T); g.add(b); } }
  /* 3D.128 the town's own yard pieces along the walls of every room: crates, barrels, plank piles, tyres (review step 7: built from town pieces) */
  { const crates = [], barrels = [], planks = [], tyres = [], doorNear = (x, y) => DR.some(([, , dx, dy, dw, dh]) => x >= dx - 1 && x <= dx + dw && y >= dy - 1 && y <= dy + dh);
    for (const [rk, [x0, y0, w, h]] of Object.entries(R)) for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const edge = x === x0 || x === x0 + w - 1 || y === y0 || y === y0 + h - 1; if (!edge || doorNear(x, y) || (rk === (PL.startRoom || 'R0') && Math.abs(x - (PL.start ? PL.start.x : 1)) < 3.5 && Math.abs(y - (PL.start ? PL.start.y + 1 : 9.5)) < 3.5) || (PL.things || []).some((t) => Math.abs(t.x - x) < 2 && Math.abs(t.y - y) < 1.5)) continue;
      const r = hash(x * 17 + 3, y * 29 + 7), q = hash(x * 5 + 1, y * 13 + 9), P = [(AX + x + .3 + .4 * q) * T, (AY + y + .3 + .4 * r) * T, 1.35, q];
      if ((PL.look || {}).noYard) continue; if (r < .07) crates.push(P); else if (r < .12) barrels.push(P); else if (r < .16) planks.push(P); else if (r < .185 && TH !== 'clinic' && TH !== 'lab' && TH !== 'office') tyres.push(P); }
    g.add(instD(smallCrateG, crates, (r) => ['#9a6d3e', '#8a6038', '#a57a48'][(r * 3) | 0], true)); g.add(instD(barrelG, barrels, (r) => ['#5a6e7a', '#7a4a32', '#6a6e58'][(r * 3) | 0], true));
    g.add(instD(planksG, planks, (r) => ['#8a6a44', '#7a6248', '#9a7a52', '#6e5a44'][(r * 4) | 0], true)); g.add(instD(tyreG, tyres, () => '#2e2c2a', true)); }
  g.add(shLookGroup(H));   /* 3D.311 the place's own look */
  const fog = {}; if (!H.gloom) shMood(H, g); for (const [k, [x0, y0, w, h]] of Object.entries(R)) { if (k === (PL.startRoom || 'R0')) continue; fog[k] = shRoof(H, k); g.add(fog[k]); }   /* 3D.115 rooms nobody has opened yet stay dark */
  /* 3D.578 gloom: a few failing ceiling lamps, one pool of light per room: most flicker cold white, some are the red emergency light, some are dead */
  const lamps = []; if (H.gloom) for (const [k, [x0, y0, w, h]] of Object.entries(R)) { const st = k === (PL.startRoom || 'R0') || !!(PL.litRooms && PL.litRooms[k]), long = Math.max(w, h), n = st ? 1 : Math.max(1, Math.round(long / 5));   /* overnight 20 Dec: a room with power (the Records Office's shredding room) gets the way in's steady light */   /* 3D.579 a long room (the corridor) gets a lamp every ~5 tiles */
    for (let j = 0; j < n; j++) { const r = hash(x0 * 31 + 5 + j * 7, y0 * 17 + 11 + j * 3), kind = st ? 3 : r < .22 ? 0 : r < .5 ? 2 : 1; if (!kind) continue; const f = (j + .5) / n, cx = w >= h ? x0 + w * f : x0 + w / 2, cy = w >= h ? y0 + h / 2 : y0 + h * f;
      const m = new THREE.Mesh(poolG, addM(glowT, kind === 2 ? 0xff3020 : kind === 3 ? 0x9aa6b8 : 0xbcd4ff)), sz = st ? Math.min(w, h) * T * 2.2 : Math.max(2.6 * T, Math.min(w, h, 5) * T * (kind === 2 ? 1.1 : 1.5)); m.scale.set(sz, 1, sz); m.position.set((AX + cx) * T, .1, (AY + cy) * T); m.renderOrder = 2; m.userData.noInk = true; g.add(m); lamps.push({ m, kind, seed: r * 97, room: k }); } }
  if (H.gloom) for (const t of H.things || []) if (t.k === 'keycard') { const m = new THREE.Mesh(poolG, addM(glowT, 0x7fd6ff)), sz = 2.4 * T; m.scale.set(sz, 1, sz); m.position.set((AX + t.x + .5) * T, .12, (AY + t.y + .5) * T); m.renderOrder = 2; m.userData.noInk = true; g.add(m); lamps.push({ m, kind: 4, seed: 0, thing: t }); }
  const bits = new THREE.Group(); g.add(bits); scene.add(g); arena = { key, g, inst: shInst(g), doors, bits, fog, bitKey: '', lamps: lamps.length ? lamps : null }; syncArenaBits(H); for (const k in fog) fog[k].visible = !(H.rev || {})[k]; return true;
}
function campFenceKey(H) { return Object.values(H.fence || {}).map((f) => (f.dead ? 2 : f.hp < f.max * .6 ? 1 : 0)).join(''); }
function campFence(H) {   /* 3D.121 the camp fence from the town's own wall pieces; a broken section is rubble you can walk through */
  const g = new THREE.Group(), FP = new Parts(), AX = ZH.SH_AX, AY = ZH.SH_AY, F = H.fence || {}, has = (x, y) => { const f = F[(x - AX) + ',' + (y - AY)]; return !!f && !f.dead; };
  for (const f of Object.values(F)) wallPiece(FP, { x: AX + f.x, y: AY + f.y, type: f.type, hp: f.hp, max: f.max, broken: f.dead }, has, (AX + f.x + .5) * T, (AY + f.y + .5) * T);
  FP.build(g, .03); return g; }
const coneMat = new THREE.MeshBasicMaterial({ color: 0xfff2a8, transparent: true, opacity: .28, depthWrite: false });
function campZoneSync(H) { const k = (H.zones || []).map((z) => (z.on === false ? 0 : 1) + z.x + ',' + z.y).join('|'); if (k === arena.zkey) return false; arena.zkey = k; if (arena.zg) { arena.g.remove(arena.zg); freeTree(arena.zg); } const g = new THREE.Group(), AX = ZH.SH_AX, AY = ZH.SH_AY;
  for (const z of H.zones || []) { if (z.on === false) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(z.w * T, z.h * T).rotateX(-Math.PI / 2), shZoneM(z.k)); m.position.set((AX + z.x + z.w / 2) * T, .07, (AY + z.y + z.h / 2) * T); m.userData.noInk = true; g.add(m); } arena.zg = g; arena.g.add(g); return true; }
/* 3D.139 camp set dressing: every prop of a camp merged into a few meshes (one per colour), with the ink outline, plus one glow mesh */
const emberMat = new THREE.MeshBasicMaterial({ color: 0xff9a3c });
const CAMP_SURF = { asphalt: ['#5c5f63', '#585b5f', '#606367', '#55585c'], concrete: ['#a8a8a2', '#a2a29c', '#aeaea8', '#9e9e98'], gravel: ['#a59f8e', '#9d9786', '#aba594', '#a19b8a'], paving: ['#bdb9ad', '#b6b2a6', '#c2beb2', '#b9b5a8'], ash: ['#5f574e', '#59514a', '#655d54', '#544d46'], soil: ['#6a5238', '#644c34', '#70583c', '#5e4830'], dirt: ['#b08a52', '#ad874f', '#b38d55', '#a9854d'] };
function campProps(H, P) {
  const g = new THREE.Group(), Q = new Parts(), AX = ZH.SH_AX, AY = ZH.SH_AY, FLAG = P.flag || '#c9772e', glow = [];
  const STEEL = ['#6f7780', '#7c858e', '#5f666e'], RUST = ['#8a4a2c', '#9a5a34', '#7a4226'], WOODC = ['#8a6a44', '#7a6248', '#9a7a52'];
  for (const p of H.props || []) { const cx = (AX + p.x + .5) * T, cz = (AY + p.y + .5) * T, ry = p.r * Math.PI / 2 + (p.v - .5) * .5, v = p.v, pick = (L) => L[(v * L.length) | 0];
    const b = (w, h, d, col, x, y, z, r = 0, rx = 0, rz = 0) => Q.put(box(w, h, d), col, M4(cx, 0, cz, ry).multiply(M4(x, y, z, r, rx, rz)));
    const c = (r0, r1, h, col, x, y, z, seg = 8, rx = 0, rz = 0) => Q.put(cyl(r0, r1, h, seg), col, M4(cx, 0, cz, ry).multiply(M4(x, y, z, 0, rx, rz)));
    const gl = (geo, x, y, z) => { const q = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); q.applyMatrix4(M4(cx, 0, cz, ry).multiply(M4(x, y, z))); glow.push(q); };
    if (p.k === 'tower') { for (const [dx, dz] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) b(.14, 2.6, .14, '#6a4a2e', dx, 1.3, dz); b(1.75, .12, 1.75, '#8a6a44', 0, 2.0, 0); for (const [dx, dz, w, d] of [[0, -.82, 1.75, .08], [0, .82, 1.75, .08], [-.82, 0, .08, 1.75], [.82, 0, .08, 1.75]]) b(w, .5, d, '#7a5a38', dx, 2.35, dz);
      Q.put(new THREE.ConeGeometry(1.45, .7, 4), pick(RUST), M4(cx, 3.25, cz, Math.PI / 4)); b(.1, 2.0, .1, '#5a3b23', .95, 1.0, 0, 0, 0, .12); b(.1, 2.0, .1, '#5a3b23', .95, 1.0, .4, 0, 0, .12); for (let i = 0; i < 4; i++) b(.08, .06, .44, '#5a3b23', .88 + i * .045, .35 + i * .45, .2); }
    else if (p.k === 'banner') { b(.1, 3.0, .1, '#4a3a2e', 0, 1.5, 0); b(.9, 1.1, .05, FLAG, .5, 2.35, 0); b(.9, .14, .06, '#2e2a28', .5, 2.35, 0); }
    else if (p.k === 'chimney') { c(.42, .55, 3.4, '#7a4a3a', 0, 1.7, 0, 10); c(.5, .5, .22, '#5a3a30', 0, 3.3, 0, 10); c(.6, .65, .3, '#5f5a56', 0, .15, 0, 10); gl(cyl(.34, .34, .06, 10), 0, 3.43, 0); }
    else if (p.k === 'furnace') { b(1.5, 1.3, 1.3, '#5f5a56', 0, .65, 0); b(1.6, .16, 1.4, '#4a4643', 0, 1.38, 0); c(.2, .26, .9, '#4a4643', .4, 1.85, -.3, 8); b(.7, .55, .08, '#2e2a28', 0, .5, .66); gl(box(.52, .36, .06), 0, .46, .7); b(.5, .1, .5, pick(STEEL), -.2, 1.5, .2); }
    else if (p.k === 'anvil') { c(.3, .34, .5, '#6a4a2e', 0, .25, 0, 10); b(.3, .12, .26, '#3e4348', 0, .56, 0); b(.7, .16, .3, '#4a5056', 0, .7, 0); b(.22, .1, .2, '#4a5056', .45, .7, 0); b(.08, .5, .08, '#6a4a2e', -.5, .25, .4, 0, 0, .5); b(.2, .12, .12, '#5f666e', -.32, .52, .4); }
    else if (p.k === 'slag') { Q.put(new THREE.ConeGeometry(.85, .8, 7), '#4a4643', M4(cx, .4, cz, ry)); Q.put(new THREE.ConeGeometry(.5, .5, 6), '#5a5552', M4(cx + .5, .25, cz + .35, ry + 1)); Q.put(new THREE.ConeGeometry(.4, .4, 6), '#3e3a38', M4(cx - .55, .2, cz + .25, ry + 2));
      if (v < .6) gl(new THREE.ConeGeometry(.18, .16, 6), 0, .78, 0); }
    else if (p.k === 'beams') { for (let i = 0; i < 5; i++) b(1.9, .14, .2, STEEL[i % 3], 0, .08 + (i > 2 ? .16 : 0), (i > 2 ? (i - 3.5) * .3 : (i - 1) * .28)); b(.2, .1, 1.0, '#6a4a2e', -.6, .02, 0); b(.2, .1, 1.0, '#6a4a2e', .6, .02, 0); if (v > .5) b(1.6, .14, .2, RUST[1], .1, .38, 0, .5); }
    else if (p.k === 'coal') { Q.put(new THREE.ConeGeometry(.8, .6, 6), '#2e2c2a', M4(cx, .3, cz, ry)); Q.put(new THREE.ConeGeometry(.5, .4, 5), '#3a3836', M4(cx + .45, .2, cz - .3, ry + .7)); b(.9, .5, .08, '#6a4a2e', -.1, .25, .75); b(.08, .6, .08, '#5a3b23', -.55, .3, .75); b(.08, .6, .08, '#5a3b23', .35, .3, .75); }
    else if (p.k === 'drums') { const C = ['#5a6e7a', '#8a4a2c', '#6a6e58', '#b0892e']; for (const [i, [dx, dz]] of [[-.35, -.3], [.35, -.25], [0, .35], [-.5, .45]].entries()) if (i < 2 + ((v * 3) | 0)) { c(.3, .3, .82, C[(i + ((v * 4) | 0)) % 4], dx, .41, dz, 10); c(.31, .31, .06, '#3e3a38', dx, .6, dz, 10); c(.31, .31, .06, '#3e3a38', dx, .22, dz, 10); } if (v > .66) c(.3, .3, .82, C[1], .55, .3, .3, 10, Math.PI / 2); }
    else if (p.k === 'cart') { b(1.9, .06, .1, '#5f666e', 0, .03, -.35); b(1.9, .06, .1, '#5f666e', 0, .03, .35); for (let i = -2; i <= 2; i++) b(.14, .05, .95, '#6a4a2e', i * .42, .02, 0); b(1.0, .5, .8, pick(RUST), 0, .52, 0); b(.9, .1, .7, '#2e2c2a', 0, .76, 0); for (const [dx, dz] of [[-.32, -.38], [.32, -.38], [-.32, .38], [.32, .38]]) c(.16, .16, .08, '#3e4348', dx, .18, dz, 8, Math.PI / 2); }
    else if (p.k === 'stack') { b(.8, .7, .8, WOODC[0], -.15, .35, -.1); b(.7, .6, .7, WOODC[1], .1, 1.0, -.05, .3); b(.55, .5, .55, WOODC[2], .55, .25, .5, .6); if (v > .5) b(.5, .45, .5, STEEL[0], -.5, .22, .6, .2); }
    else if (p.k === 'tyres') { for (const [dx, dz, n] of [[-.45, -.2, 4], [.4, -.25, 3], [0, .45, 2]]) for (let i = 0; i < n; i++) c(.4, .4, .2, i % 2 ? '#2e2c2a' : '#3a3836', dx, .1 + i * .21, dz, 10); }
    else if (p.k === 'spikes') { for (const dx of [-.5, .5]) { b(1.5, .12, .12, '#5f666e', dx, .5, 0, 0, 0, .75); b(1.5, .12, .12, '#6f7780', dx, .5, 0, 0, 0, -.75); b(.12, .12, 1.5, '#5f666e', dx, .5, 0, 0, .75, 0); } }
    else if (p.k === 'sign') { b(.08, 1.9, .08, '#6a6e72', -.4, .95, 0); b(.75, .75, .05, '#d9b233', -.4, 1.8, 0, 0, 0, Math.PI / 4); b(.08, 1.5, .08, '#6a6e72', .45, .75, .2); c(.36, .36, .05, '#b83a2e', .45, 1.45, .2, 8, Math.PI / 2); b(.5, .1, .06, '#f0ece0', .45, 1.45, .23); }
    else if (p.k === 'hay') { c(.42, .42, .75, '#d2b04e', -.42, .42, 0, 10, Math.PI / 2); c(.42, .42, .75, '#c9a644', .42, .42, 0, 10, Math.PI / 2); c(.42, .42, .75, '#d9b858', 0, 1.12, 0, 10, Math.PI / 2); }
    else if (p.k === 'scarecrow') { b(.1, 1.7, .1, '#6a4a2e', 0, .85, 0); b(1.3, .1, .1, '#6a4a2e', 0, 1.25, 0); b(.5, .6, .22, '#a4553a', 0, 1.05, 0); b(.3, .3, .3, '#d9c08a', 0, 1.6, 0); Q.put(new THREE.ConeGeometry(.34, .3, 8), '#6a4a2e', M4(cx, 1.9, cz, ry)); b(.9, .2, .9, '#7a5a34', 0, .1, 0); }
    else if (p.k === 'beds') { for (let i = -1; i <= 1; i++) { b(1.9, .2, .44, '#6a4a2e', 0, .1, i * .66); b(1.75, .06, .32, '#4a3524', 0, .22, i * .66); for (let k = -3; k <= 3; k++) b(.16, .26 + ((k + i + 9) % 3) * .08, .16, (k + i) % 2 ? '#5f9a3c' : '#6fae48', k * .25, .36, i * .66); } }
    else if (p.k === 'fruit') { c(.1, .15, 1.0, '#6a4a2e', 0, .5, 0, 7); Q.put(new THREE.IcosahedronGeometry(.8, 0), '#5f9a3c', M4(cx, 1.55, cz, ry)); Q.put(new THREE.IcosahedronGeometry(.5, 0), '#6fae48', M4(cx + .45, 1.3, cz + .3, ry)); for (const [dx, dy, dz] of [[.5, 1.5, .5], [-.55, 1.35, .35], [.1, 1.1, .75], [-.2, 1.9, .55]]) b(.14, .14, .14, '#c9412e', dx, dy, dz); }
    else if (p.k === 'line') { b(.1, 1.7, .1, '#6a4a2e', -.9, .85, 0); b(.1, 1.7, .1, '#6a4a2e', .9, .85, 0); b(1.8, .03, .03, '#e0d8c4', 0, 1.6, 0); for (const [i, col] of ['#c9c0a8', '#a4553a', '#5a7fa8', '#c9c0a8'].entries()) b(.34, .5 + (i % 2) * .15, .03, col, -.6 + i * .4, 1.32 - (i % 2) * .07, 0); }
    else if (p.k === 'sandbags') { for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) b(.4, .2, .52, (i + r) % 2 ? '#b5a47a' : '#a89870', -.84 + r * .21 + i * .42, .1 + r * .2, 0); }
    else if (p.k === 'ocrate') { b(.85, .6, .85, '#5f6b45', -.3, .3, -.15); b(.75, .5, .75, '#6a7650', -.25, .85, -.1, .2); b(.7, .5, .7, '#566240', .55, .25, .45, .4); b(.87, .1, .87, '#e4e0cc', -.3, .42, -.15); }
    else if (p.k === 'mast') { b(.14, 3.4, .14, '#5f666e', 0, 1.7, 0); b(1.0, .1, .1, '#5f666e', 0, 3.3, 0); b(.36, .28, .3, '#3e4348', -.4, 3.12, .1); b(.36, .28, .3, '#3e4348', .4, 3.12, .1); gl(box(.3, .2, .05), -.4, 3.1, .27); gl(box(.3, .2, .05), .4, 3.1, .27); c(.26, .32, .25, '#4a4f55', 0, .12, 0, 8); }
    else if (p.k === 'flagpole') { c(.05, .06, 3.6, '#c9c9c9', 0, 1.8, 0, 6); b(1.0, .6, .04, FLAG, .55, 3.25, 0); c(.32, .38, .22, '#8a8a84', 0, .11, 0, 8); }
    else if (p.k === 'wire') { for (const dx of [-.85, 0, .85]) { b(.1, 1.1, .1, '#5a3b23', dx, .55, 0, 0, 0, .12); b(.1, 1.1, .1, '#5a3b23', dx, .55, 0, 0, 0, -.12); } for (const y of [.35, .65, .95]) b(1.9, .04, .04, '#8f969c', 0, y, 0); }
    else if (p.k === 'container') { b(1.95, 1.15, 1.0, '#e4e8ea', 0, .6, 0); b(1.97, .2, 1.02, FLAG, 0, .85, 0); b(.05, .95, .03, '#9aa0a2', -.15, .58, .51); b(.05, .95, .03, '#9aa0a2', .15, .58, .51); b(1.97, .06, 1.02, '#c5cacc', 0, 1.2, 0); }
    else if (p.k === 'hazard') { for (const [dx, dz] of [[-.36, -.25], [.36, -.25], [0, .38]]) { c(.3, .3, .82, '#d9b233', dx, .41, dz, 10); c(.31, .31, .12, '#2e2c2a', dx, .5, dz, 10); c(.26, .26, .04, '#3e3a38', dx, .84, dz, 10); } }
    else if (p.k === 'cage') { b(1.6, .08, 1.6, '#4a4f55', 0, .04, 0); b(1.6, .08, 1.6, '#4a4f55', 0, 1.2, 0); for (let i = -3; i <= 3; i++) { b(.05, 1.15, .05, '#6f7780', i * .25, .62, -.76); b(.05, 1.15, .05, '#6f7780', i * .25, .62, .76); b(.05, 1.15, .05, '#6f7780', -.76, .62, i * .25); b(.05, 1.15, .05, '#6f7780', .76, .62, i * .25); } }
    else if (p.k === 'dish') { b(.8, .5, .8, '#9aa0a2', 0, .25, 0); c(.06, .06, 1.0, '#5f666e', 0, 1.0, 0, 6); Q.put(new THREE.ConeGeometry(.75, .32, 12, 1, true), '#e4e8ea', M4(cx, 1.7, cz, ry, -.9)); b(.05, .6, .05, '#5f666e', 0, 1.85, .3, 0, -.9); }
    else if (p.k === 'candles') { for (const [i, [dx, dz, h]] of [[0, 0, .5], [-.4, .2, .3], [.35, .3, .38], [.15, -.4, .26], [-.3, -.35, .42], [.55, -.1, .2]].entries()) { c(.09, .1, h, i % 2 ? '#e8dcc0' : '#d9cba8', dx, h / 2, dz, 7); gl(box(.07, .12, .07), dx, h + .07, dz); } b(1.3, .05, 1.3, '#4a3a2e', 0, .025, 0); }
    else if (p.k === 'ragpole') { b(.12, 2.8, .12, '#4a3a2e', 0, 1.4, 0, 0, 0, .06); b(.9, .08, .08, '#4a3a2e', 0, 2.3, 0); for (const [i, col] of ['#7a5aa8', '#8a3a3a', '#c9c0a8'].entries()) b(.26, .6 + i * .12, .03, col, -.3 + i * .3, 1.95 - i * .06, 0); b(.26, .26, .26, '#e8dcc0', 0, 2.9, 0); }
    else if (p.k === 'stakes') { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; Q.put(new THREE.ConeGeometry(.09, 1.3, 5), i % 2 ? '#5a3b23' : '#6a4a2e', M4(cx + Math.cos(a) * .7, .6, cz + Math.sin(a) * .7, 0, Math.sin(a) * .35, -Math.cos(a) * .35)); } }
    else if (p.k === 'bones') { for (const [i, [dx, dz, r]] of [[-.4, -.2, .3], [.3, .1, 1.1], [0, .4, 2], [-.2, .2, .7], [.45, -.35, 1.6], [-.5, .45, 2.4], [.1, -.1, .2]].entries()) b(.6, .08, .1, i % 2 ? '#e0d8c4' : '#d2c8b0', dx, .06 + (i % 3) * .07, dz, r); b(.28, .26, .3, '#e8dcc0', 0, .4, 0); b(.3, .1, .2, '#d2c8b0', 0, .28, .08); }
    else if (p.k === 'shelf') { b(.9 * T, 1.5, .55 * T, '#7a6248', 0, .75, 0); for (const y of [.35, .8, 1.25]) for (let i = 0; i < 4; i++) b(.38, .3, .42, ['#c9412e', '#d9b233', '#e8e0c8', '#5a7fa8'][(i + ((v * 4) | 0)) % 4], -.75 + i * .5, y + .15, 0); b(.95 * T, .08, .6 * T, '#5a4630', 0, 1.52, 0); }
    else if (p.k === 'lamp') { b(.12, 2.3, .12, '#3e4348', 0, 1.15, 0); b(.5, .08, .1, '#3e4348', .2, 2.3, 0); b(.26, .2, .26, '#2e2a28', .42, 2.2, 0); gl(box(.2, .1, .2), .42, 2.08, 0); c(.2, .26, .2, '#5f5a56', 0, .1, 0, 8); }
  }
  Q.build(g, .03); if (glow.length) { const m = new THREE.Mesh(mergeGeometries(glow), emberMat); g.add(m); }
  return g;
}
function campB(b) { return makeBuilding({ type: b.type === 'hq3' ? 'oldfort' : b.type, x: ZH.SH_AX + b.x, y: ZH.SH_AY + b.y, w: b.bw, h: b.bh, rot: b.rot, burnt: b.dead, wrecked: b.dead }); }
function syncArenaBits(H) {   /* barricades and snares come and go; 3D.276 and the things in the rooms (switches, beds, crates), the floor hazards and the dark */
  const bk = (H.blocks || []).filter((b) => b.hp > 0).map((b) => b.x + ',' + b.y).join('|') + '/' + (H.snares || []).filter((q) => !q.used).length + '/' + shThingsKey(H); if (bk === arena.bitKey) return; arena.bitKey = bk;
  while (arena.bits.children.length) arena.bits.remove(arena.bits.children[0]);
  for (const b of (H.blocks || []).filter((q) => q.hp > 0)) { const w = ZH.shWorldOf(b.x, b.y); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(T * .9, .12, .14), toon(i % 2 ? '#8a5a32' : '#a0743c')); m.position.set(w.x * T, .2 + i * .22, w.y * T); m.rotation.z = (i - 1) * .12; arena.bits.add(m); } }
  for (const n of (H.snares || []).filter((q) => !q.used)) { const m = new THREE.Mesh(new THREE.TorusGeometry(.22, .04, 6, 12).rotateX(Math.PI / 2), toon('#5a5f66')); m.position.set(n.w.x * T, .04, n.w.y * T); arena.bits.add(m); }
  if (!H.camp) arena.bits.add(shThingsGroup(H));
}
const _shv = new THREE.Vector3();
/* 3D.129 the building under a tap: a ray from the camera through the finger against the building models (was the outline of the old 2D picture) */
const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2();
function pickBuilding(px, py) { if (!cam) return null; _ndc.set(px / G.VW() * 2 - 1, 1 - py / G.VH() * 2); _ray.setFromCamera(_ndc, cam); let best = null, bd = Infinity;
  for (const [b, v] of bGroups) { let h; try { h = _ray.intersectObject(v.g, true); } catch (e) { h = []; } if (h.length && h[0].distance < bd) { bd = h[0].distance; best = b; } } return best; }
function shProject(x, y, h = 1.8) { if (!G.S.sh || !G.S.sh.view) return null; _shv.set(x * T, h, y * T).project(cam); const VW = G.VW(), VH = G.VH(); return { x: (_shv.x + 1) / 2 * VW, y: (1 - _shv.y) / 2 * VH }; }
let dprNext = 0, fastT = 0;
function frame() {
  if (!ready) return;
  if (dprNext) { dpr = dprNext; dprNext = 0; renderer.setPixelRatio(dpr); size = [0, 0]; }
  const now = performance.now(), dt = lastT ? Math.min(.1, (now - lastT) / 1000) : 0; lastT = now;
  SWAY.uTime.value = now / 1000;
  placeCamera();
  let dirty = buildGround(); dirty = buildWalls() || dirty; dirty = buildTraps() || dirty; dirty = buildPosts() || dirty; dirty = buildHighway() || dirty; dirty = buildFarm() || dirty; dirty = syncBuildings() || dirty; dirty = buildForest() || dirty;
  if (dirty) { renderer.shadowMap.needsUpdate = true; nrmSkipT = 0; }   /* 3D.58: rebuilt grass is left out of the ink pass at once (it flashed an outline for up to 20 frames) */
  dirty = buildArena() || dirty; syncVehicles(); syncOpening();
  const GLOOM = !!(G.S.sh && G.S.sh.view && G.S.sh.gloom && !G.S.sh.lit);
  if (GLOOM !== wasGloom) { wasGloom = GLOOM; glowNow = -1; }   // leaving the gloom: the town's light sets the beams again
  if (GLOOM) { light(0, GLOOMKEYS); beamMat.opacity = .72; haloMat.opacity = .3; } else if (G.S.sh && G.S.sh.view && !G.S.sh.camp && !G.S.sh.night) light(0, shMoodKeys(G.S.sh)); else
  light(G.S.sh && G.S.sh.view ? (G.S.sh.night ? 22.5 : 12.5) : G.S.cut && G.S.cut.hr != null ? G.S.cut.hr : ((G.S.hour == null ? 12 : G.S.hour) % 24) + (G.tick ? (G.tick() % 1000) / 1000 : 0), !(G.S.sh && G.S.sh.view) && G.S.cut && G.S.cut.hr != null ? CUTKEYS : KEYS);   // W313: the opening runs on its own clock, 04:40 to sunrise   // V3D.13: fractional hour, so dusk and dawn fade smoothly
  { const LF = G.S.cut && G.S.cut.lift || 0; if (LF > 0) { hemi.intensity += LF; sun.intensity += LF * .8; hemi.color.lerp(cB.set(0xb8c4e0), Math.min(.5, LF)); } }   /* W321: a scene may lift the night a little so the people and the camp can be seen (C.lift) */
  _fr.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  if (cullForest()) renderer.shadowMap.needsUpdate = true;
  zCount = G.S.z.length;
  const sp = G.simSpeed ? G.simSpeed() : 1, adt = G.paused && G.paused() ? 0 : dt * sp;
  syncPeople(adt, true); syncZombies(adt, true); syncPets(adt, true); syncGates(adt); swingLogs(performance.now()); syncBlood(adt); syncOrders(); syncMounds(adt, fireT); syncBags(dt); syncCrates(dt); syncSites(dt * (G.simSpeed ? G.simSpeed() : 1)); syncGhost(); syncEdgeGhost(); syncDefGhost(); syncShots(adt); syncFx(adt); fireT += dt; syncFires(dt, fireT); syncBeacons(fireT); syncEfence(dt); if (NEWFIRE) tickFire2(dt); syncRain(dt); syncSnow(dt);
  hideOff(); lodOn(); try { if (INK) renderInk(); else { showHulls(true); renderer.render(scene, cam); drawFx(null); } } finally { lodOff(); } showOff(); quietWork(now);
  frames++; fpsT += dt;
  if (fpsT > 1) { const fps = frames / fpsT, cap = G.fpsCap ? G.fpsCap() : 60; frames = 0; fpsT = 0; fastT = fps > cap * .95 ? fastT + 1 : 0; const nd = fps < cap * .75 ? Math.max(1, dpr - .25) : fastT >= 4 ? Math.min(DPR_MAX, dpr + .125) : dpr; if (nd !== dpr) { dprNext = nd; fastT = 0; } window.ZH3D.fps = fps; }   /* 3D.347: the bars are a share of the frame cap (were 57 and 45 of 60), so at 30 a second it does not drop the picture for nothing. 3D.133 owner: 'a black flash every now and then'. Changing the resolution right after drawing cleared the picture for one frame, and it stepped up and down about once a second. Now it changes before the next frame is drawn, and only steps up after four good seconds */
}
/* 3D.100 owner: arrows you can see fly (slow enough to read as an arrow, on a shallow arc) and a muzzle flash with a quick
   tracer for guns. The game pushes each shot into G.shots at the moment it lands; this replays it as a projectile. */
const shotSeen = new WeakSet(), flights = [];
const arrowProto = (() => { const g = new THREE.Group(), wood = new THREE.MeshBasicMaterial({ color: 0xa57d4a }), tip = new THREE.MeshBasicMaterial({ color: 0x9aa2a8 }), fl = new THREE.MeshBasicMaterial({ color: 0xe8e0cc, side: THREE.DoubleSide });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, .62, 5).rotateX(Math.PI / 2), wood); g.add(sh);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(.034, .09, 6).rotateX(Math.PI / 2), tip); hd.position.z = .35; g.add(hd);
  for (const r of [0, Math.PI / 2]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(.07, .12), fl); f.rotation.set(Math.PI / 2, 0, r); f.position.z = -.26; g.add(f); }
  return g; })();
function shotPt(w, h) { const x = w.x * T, z = w.y * T; return new THREE.Vector3(x, groundH(x, z) + h, z); }
function syncShots(dt) {
  for (const sh of G.shots || []) {
    if (shotSeen.has(sh)) continue; shotSeen.add(sh);
    const a = shotPt(sh.a, .74 + (sh.up ? OP_DECK : 0)), b = shotPt(sh.b, .62), dir = b.clone().sub(a); dir.y = 0; const len = dir.length(); if (len < .05) continue; dir.normalize();
    a.addScaledVector(dir, .32);   // from the weapon, not the chest
    if (sh.bow) { const o = arrowProto.clone(); o.scale.setScalar(1.5); o.position.copy(a); scene.add(o); flights.push({ o, a, b, t: 0, dur: Math.max(.22, a.distanceTo(b) / 13), arc: Math.min(.6, a.distanceTo(b) * .07) }); }
    else fxGun(a, b, dir);
  }
  for (let i = flights.length - 1; i >= 0; i--) { const f = flights[i]; f.t += dt; const u = Math.min(1, f.t / f.dur);
    { const p = f.a.clone().lerp(f.b, u); p.y += f.arc * 4 * u * (1 - u); const q = f.a.clone().lerp(f.b, Math.min(1, u + .02)); q.y += f.arc * 4 * (u + .02) * (1 - u - .02); f.o.position.copy(p); f.o.lookAt(q); }
    if (u >= 1) { scene.remove(f.o); flights.splice(i, 1); } }
}
// ---------------------------------------------------------------- effects (24 Dec, effects review): every short-lived effect in one draw call.
// Painted puffs, sparks, flames, drops and chips from one 512 x 512 picture, drawn after the outlines are laid on (so nothing gets a drawn box round it
// and no line of what is behind shows through), fading softly where they meet the ground. Night darkens smoke and dirt, not fire.
const FXC = { puff: 0, puff2: 1, glow: 2, burst: 3, streak: 4, chunk: 5, drop: 6, splat: 7, flame: 8, flame2: 9, star: 10, splash: 11, ripple: 12, scorch: 13, chip: 14, pool: 15 }, FXMAX = 900;
const fxTex = (() => { const N = 128, c = document.createElement('canvas'); c.width = c.height = N * 4; const g = c.getContext('2d', { willReadFrequently: true }), R = rng(77);
  /* red = how bright (or how hot) that spot is, alpha = its shape */
  const cell = (i, fn) => { const im = g.createImageData(N, N), k = fn(); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x + .5) / N * 2 - 1, v = 1 - (y + .5) / N * 2, [s, a] = k(u, v), j = (y * N + x) * 4, e = Math.max(Math.abs(u), Math.abs(v)) > .97 ? 0 : 1; im.data[j] = im.data[j + 1] = im.data[j + 2] = Math.max(0, Math.min(255, s * 255)); im.data[j + 3] = Math.max(0, Math.min(255, a * e * 255)); } g.putImageData(im, (i % 4) * N, (i >> 2) * N); };
  const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, hyp = Math.hypot;
  const puff = () => { const B = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * 6.28 + R() * .5, d = i ? .3 + R() * .2 : 0; return [Math.cos(a) * d, Math.sin(a) * d, i ? .28 + R() * .16 : .5]; });
    return (u, v) => { let f = 0, s = .35; for (const [x, y, r] of B) { const d = hyp(u - x, v - y) / r; if (d < 1.2) { const h = 1 - ss(.82, 1.12, d); f = Math.max(f, h); if (d < 1) s = Math.max(s, .42 + .58 * ss(-.7, .75, ((v - y) * .8 - (u - x) * .55) / r)); } } return [s, f]; }; };
  cell(0, puff); cell(1, puff); cell(2, () => (u, v) => { const d = Math.max(0, 1 - hyp(u, v)); return [1, d * d * (3 - 2 * d)]; });
  const spikes = (n) => Array.from({ length: n }, (_, i) => [i / n * 6.283 + (R() - .5) * .42, .5 + R() * .47, .1 + R() * .1]);
  cell(3, () => { const L = spikes(9); return (u, v) => { const d = hyp(u, v), a = Math.atan2(v, u); let f = d < .22 ? 1 : 0, s = 0; for (const [b, len, w] of L) { let q = Math.abs(((a - b + 9.4248) % 6.2832) - 3.1416); if (q > 1.4) continue; const al = d * Math.cos(q), of = d * Math.sin(q), ww = w * (1 - al / len); if (al > 0 && al < len) { f = Math.max(f, ss(ww + .02, ww - .02, of)); } } s = 1 - ss(.12, .75, d) * .75; return [s, f]; }; });
  cell(4, () => (u, v) => { const w = .5 * Math.pow(Math.max(0, (u + 1) / 2), .7) * ss(1, .72, u), q = Math.abs(v); return [1 - ss(0, w, q) * .6, ss(w, w * .35, q) * ss(-1, -.2, u)]; });
  cell(5, () => { const P = Array.from({ length: 6 }, (_, i) => [i / 6 * 6.283 + R() * .4, .55 + R() * .3]); return (u, v) => { let m = 1; for (const [a, r] of P) m = Math.min(m, r - (u * Math.cos(a) + v * Math.sin(a))); return [v - u * .5 > .12 ? 1 : v + u > -.2 ? .72 : .5, ss(0, .06, m)]; }; });
  cell(6, () => (u, v) => { const t = (u + .85) / 1.6, w = t > 0 && t < 1 ? .3 * Math.sqrt(t) * Math.sqrt(Math.max(0, 1 - Math.pow(t, 5))) : 0; return [.6 + .4 * ss(.0, .2, v), w ? ss(w + .03, w - .05, Math.abs(v)) : 0]; });
  cell(7, () => { const L = Array.from({ length: 11 }, (_, i) => [i / 11 * 6.283 + R() * .3, +(.42 + R() * .24).toFixed(3), .08 + R() * .08]), D = Array.from({ length: 9 }, () => { const a = R() * 6.28, d = .68 + R() * .2; return [Math.cos(a) * d, Math.sin(a) * d, .03 + R() * .06]; });
    return (u, v) => { const d = hyp(u, v); let f = ss(.44, .38, d); for (const [a, len, w] of L) { const al = u * Math.cos(a) + v * Math.sin(a), of = Math.abs(-u * Math.sin(a) + v * Math.cos(a)), ww = w * (1.2 - .5 * al / len); if (al > 0) f = Math.max(f, al < len ? ss(ww + .03, ww - .03, of) : ss(w + .02, w - .02, hyp(al - len, of))); } for (const [x, y, r] of D) f = Math.max(f, ss(r + .02, r - .02, hyp(u - x, v - y))); return [.62 + .38 * ss(.0, .5, v - u * .4 + .25 - d * .3), f]; }; });
  const flame = (L, ph) => () => (u, v) => { const y = (v + 1) / 2; let f = 0; for (const [xc, len, w] of L) { const q = y / len; if (q >= 1) continue; const c = xc * (1 - q * .35) + Math.sin(q * 4.6 + ph + xc * 5) * .13 * q, ww = w * Math.pow(1 - q, .62) * (.8 + .4 * Math.sin(Math.min(1, q * 1.6) * 3.1416)); f += Math.max(0, 1 - Math.abs(u - c) / ww); }   /* three licks from one wide foot */
    const b = ss(-.02, .22, y + .06 * Math.cos(u * 3)); return [Math.min(1, f * .85) * (1 - ss(.2, .95, y) * .7) * (.55 + .45 * b), ss(.02, .42, f) * b]; };
  cell(8, flame([[-.42, .62, .4], [.04, .98, .5], [.46, .72, .36]], .4)); cell(9, flame([[-.36, .9, .42], [.16, .7, .46], [.5, .5, .34]], 2.6));
  cell(10, () => (u, v) => { const a = Math.abs(u), b = Math.abs(v), k = Math.pow(a, .5) + Math.pow(b, .5); return [1, ss(1, .82, k)]; });
  cell(11, () => { const L = [[-1.05, .8], [-.55, .92], [0, .75], [.5, .95], [1.0, .82]]; return (u, v) => { const x = u, y = v + .85; let f = 0; for (const [a, len] of L) { const al = x * Math.sin(a) + y * Math.cos(a), of = Math.abs(x * Math.cos(a) - y * Math.sin(a)), w = .09 * (1 - al / (len * 1.5)); if (al > .1 && al < len * 1.4) f = Math.max(f, ss(w + .02, w - .02, of)); } return [1, f]; }; });
  cell(12, () => (u, v) => { const d = hyp(u, v); return [1, ss(.7, .82, d) * ss(.95, .86, d)]; });
  cell(13, () => { const L = Array.from({ length: 17 }, (_, i) => [i / 17 * 6.283 + R() * .2, .62 + R() * .3]); return (u, v) => { const d = hyp(u, v), a = Math.atan2(v, u); let r = .58; for (const [b, len] of L) { const q = Math.abs(((a - b + 9.4248) % 6.2832) - 3.1416); r = Math.max(r, len * ss(.42, .02, q)); } return [ss(.15, .6, d) * .5, ss(r, r * .35, d)]; }; });
  cell(14, () => (u, v) => [v > .05 ? 1 : .7, ss(.8, .74, Math.abs(u) + Math.abs(v) * .3) * ss(.26, .2, Math.abs(v - u * .08))]);
  cell(15, () => { const B = Array.from({ length: 6 }, () => [(R() - .5) * .8, (R() - .5) * .7, .3 + R() * .2]); return (u, v) => { let f = 0; for (const [x, y, r] of B) f += Math.max(0, 1 - Math.pow(hyp(u - x, (v - y) * 1.1) / (r * 1.7), 2)); return [.55 + .45 * ss(-.2, .5, v - u * .3), ss(.42, .56, f) * ss(.96, .8, hyp(u, v))]; }; });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = false; return t; })();
const fxGeo = new THREE.InstancedBufferGeometry(); fxGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); fxGeo.setIndex([0, 1, 2, 0, 2, 3]);
const fxA = ['iP', 'iS', 'iC', 'iX'].map((n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(FXMAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); fxGeo.setAttribute(n, a); return a.array; }); fxGeo.instanceCount = 0;
const fxMat = new THREE.ShaderMaterial({ uniforms: { tex: { value: fxTex }, tDep: { value: null }, uDep: { value: 0 }, uPx: { value: new THREE.Vector2() }, uAmb: { value: new THREE.Vector3(1, 1, 1) } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: `attribute vec4 iP, iS, iC, iX; varying vec2 vU; varying vec4 vC, vX; varying float vZ;   /* iP: place, turn; iS: width, height, picture, flat on the ground; iC: colour, strength; iX: light it adds, heat, soft edge */
    void main() { vec2 q = position.xy * iS.xy; float c = cos(iP.w), s = sin(iP.w); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); vec4 v;
      if (iS.w > .5) v = viewMatrix * vec4(iP.xyz + vec3(q.x, 0., -q.y), 1.); else { v = viewMatrix * vec4(iP.xyz, 1.); v.xy += q; }
      vec2 k = vec2(mod(iS.z, 4.), floor(iS.z / 4.)); vU = vec2((k.x + position.x + .5) / 4., 1. - (k.y + .5 - position.y) / 4.); vC = iC; vX = iX; vZ = -v.z; gl_Position = projectionMatrix * v; }`,
  fragmentShader: `uniform sampler2D tex, tDep; uniform float uDep; uniform vec2 uPx; uniform vec3 uAmb; varying vec2 vU; varying vec4 vC, vX; varying float vZ;
    void main() { vec4 t = texture2D(tex, vU); float a = t.a * vC.a; if (a < .004) discard;
      if (uDep > .5) { float d = .1 + texture2D(tDep, gl_FragCoord.xy * uPx).x * 399.9 - vZ; a *= vX.z > 0. ? smoothstep(-.02, vX.z, d) : vX.z < -.5 ? 1. : step(-.3, d); }
      float hq; vec3 base = vC.rgb * mix(.52, 1., t.r) * mix(uAmb, vec3(1.), vX.x); hq = t.r * (.25 + .75 * vX.y); vec3 fire = mix(vec3(.62, .13, .04), vec3(.95, .36, .05), smoothstep(.06, .3, hq)); fire = mix(fire, vec3(1., .66, .14), smoothstep(.28, .55, hq)); fire = mix(fire, vec3(1., .93, .6), smoothstep(.6, .95, hq));
      vec3 c = mix(base, fire, smoothstep(0., .3, vX.y)); gl_FragColor = vec4(c * a, a * (1. - vX.x)); }` });
const fxScene = new THREE.Scene(), fxMesh = new THREE.Mesh(fxGeo, fxMat); fxMesh.frustumCulled = false; fxScene.add(fxMesh); fxScene.matrixWorldAutoUpdate = true;
const _rootP = {}, fxL = [], fxF = [], fxE = [], _fv = new THREE.Vector3(), _fr2 = new THREE.Vector3(), _fu = new THREE.Vector3(), fr = (a, b) => a + Math.random() * (b - a);   /* fxL: in the air, fxF: flat on the ground (drawn first), fxE: things that keep giving off more */
/* p: { x, y, z, vx, vy, vz, g (pull), dr (drag), life, w, w1, as (height / width), rot, vr, c (picture), col, a, add, heat, hl (heat's share of its life), st (stretch along its flight), dl (delay), inn (fade in), out (fade out from), soft, flat, floor } */
function fxAdd(p) { const L = p.flat ? fxF : fxL; if (fxL.length + fxF.length >= FXMAX) { if (p.flat) fxF.shift(); else return; } p.t = -(p.dl || 0); p.col = p.col || [1, 1, 1]; if (p.rot == null) p.rot = Math.random() * 6.283; L.push(p); return p; }
const fxSees = (x, z, m = 2) => { _fv.set(x, .5, z).project(cam); const k = 1 + m / Math.max(1, cam.right - cam.left); return Math.abs(_fv.x) < k && Math.abs(_fv.y) < k; };
const fxNear = (v, d) => v.addScaledVector(DIR, d);   /* towards the camera: drawn in front of the body it is on; the picture place stays the same */
const BLOOD_C = [.5, .05, .045], DIRT_C = [.5, .38, .25], SMOKE_C = [.3, .27, .255];
function fxHit(o, isZ, big, kind) {
  const x = o.w.x * T, z = o.w.y * T, y = groundH(x, z); if (!fxSees(x, z)) return; const p = fxNear(new THREE.Vector3(x + fr(-.12, .12), y + fr(.55, .8), z + fr(-.12, .12)), .7), k = big ? 1.5 : 1;
  if (kind === 'zap') { fxAdd({ x: p.x, y: p.y, z: p.z, c: FXC.glow, w: 1, w1: .7, life: .16, col: [.35, .7, 1], a: .7, add: 1, out: .3 }); for (let i = 0; i < 6; i++) { const a = fr(0, 6.28); fxAdd({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * 3, vy: fr(0, 3), vz: Math.sin(a) * 3, g: 8, c: FXC.streak, w: .26, as: .22, life: fr(.15, .3), col: [.75, .92, 1], add: .8, st: 1 }); } return; }
  if (kind === 'burn') return;
  fxAdd({ x: p.x, y: p.y, z: p.z, c: FXC.burst, w: .5 * k, w1: .92 * k, life: .12, col: isZ ? [1, .97, .84] : [1, .5, .38], a: 1, add: .25, out: .45 });
  if (!bloodOn) { for (let i = 0; i < 3; i++) fxAdd({ x: p.x, y: p.y, z: p.z, vx: fr(-1, 1), vy: fr(.2, 1), vz: fr(-1, 1), dr: 3, c: i % 2, w: .16, w1: .4, life: .35, col: [.8, .74, .64], a: .6 }); return; }
  const t = o.target && o.target.w && o.target.w.x !== undefined ? Math.atan2(o.w.y - o.target.w.y, o.w.x - o.target.w.x) : fr(0, 6.28);
  for (let i = 0; i < (big ? 9 : 5); i++) { const a = t + fr(-1, 1), v = fr(1, 2.6) * k; fxAdd({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v, vy: fr(.8, 2.8), vz: Math.sin(a) * v, g: 10, c: FXC.drop, w: fr(.09, .19) * k, as: .7, dl: .03, life: fr(.32, .5), col: BLOOD_C, a: 1, st: 1, out: .8, floor: y }); }
}
function fxFlame(x, y, z, s, o = {}) { fxAdd({ x, y, z, root: 1, vy: fr(.05, .3) * s, vx: fr(-.1, .1), vz: fr(-.1, .1), c: FXC.flame + (Math.random() < .5 ? 0 : 1), w: s * fr(1.05, 1.5), w1: s * .75, flip: Math.random() < .5, as: fr(.95, 1.35), rot: fr(-.13, .13), life: fr(.42, .75), heat: 1, a: .92, add: .3, inn: .22, out: .55, soft: .1, ...o });
  if (Math.random() < .14) fxAdd({ x, y: y + s, z, vy: fr(1, 2), vx: fr(-.4, .4), vz: fr(-.4, .4), c: FXC.glow, w: .09, w1: .04, life: fr(.5, .9), heat: 0, col: [1, .7, .25], add: 1 });
  if (Math.random() < .1) fxAdd({ x, y: y + s * 1.5, z, vy: fr(.6, 1), vx: .15, c: Math.random() * 2 | 0, w: s * .5, w1: s * 1.5, life: fr(.8, 1.3), col: SMOKE_C, a: .32, inn: .25, out: .4 }); }
function fxGun(a, b, dir) {
  const d2 = _fv.copy(dir).setY(0).normalize(), dx = d2.x, dz = d2.z; const p = fxNear(new THREE.Vector3(a.x + dx * .18, a.y, a.z + dz * .18), .5); if (!fxSees(a.x, a.z, 6) && !fxSees(b.x, b.z, 6)) return;
  const nt = Math.max(0, glowNow);
  fxAdd({ x: p.x + dx * .16, y: p.y, z: p.z + dz * .16, vx: dx * .01, vz: dz * .01, c: FXC.streak, w: 1, w1: .6, as: .42, life: .085, heat: 1, a: 1, add: .5, st: 2, out: .5 });
  fxAdd({ x: p.x, y: p.y, z: p.z, c: FXC.burst, w: .5, w1: .34, life: .075, heat: .8, col: [1, .95, .7], add: .4, out: .5 });
  fxAdd({ x: p.x, y: p.y, z: p.z, over: 1, c: FXC.glow, w: 1.5, w1: 1, life: .1, col: [1, .66, .25], a: .35 + .3 * nt, add: 1 });
  fxAdd({ x: a.x + dx * .5, y: groundH(a.x, a.z) + .04, z: a.z + dz * .5, flat: 1, c: FXC.glow, w: 3.4, w1: 3, life: .11, col: [1, .7, .32], a: .12 + .38 * nt, add: 1, rot: 0 });
  for (let i = 0; i < 2; i++) fxAdd({ x: p.x + dx * .15, y: p.y, z: p.z + dz * .15, vx: dx * fr(.3, .9), vy: fr(.25, .6), vz: dz * fr(.3, .9), dr: 2.5, c: i, w: .1, w1: fr(.3, .42), life: fr(.4, .65), col: [.82, .8, .76], a: .42, inn: .1, out: .2, dl: .03 });
  const L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), v = 52; fxAdd({ x: a.x + dx * .7, y: a.y, z: a.z + dz * .7, vx: (b.x - a.x) / L * v, vy: (b.y - a.y) / L * v, vz: (b.z - a.z) / L * v, c: FXC.streak, w: 1.5, as: .055, life: Math.max(.05, (L - .7) / v), col: [1, .93, .66], a: 1, add: .6, st: 1.0001, out: 1 });
}
function fxBoom(x, z, R, burn) {
  const y = groundH(x, z), nt = Math.max(0, glowNow); if (!fxSees(x, z, 8)) return;
  fxAdd({ x, y: y + .03, z, flat: 1, c: FXC.scorch, w: R * (burn ? 1.5 : 1.9), life: 50, col: [.09, .075, .065], a: .78, inn: .003, out: .7 });
  fxAdd({ x, y: y + .05, z, flat: 1, c: FXC.glow, w: R * 4.4, w1: R * 3.4, life: burn ? .5 : .42, col: [1, .56, .18], a: .35 + .5 * nt, add: 1, rot: 0 });
  const p = fxNear(new THREE.Vector3(x, y + .5, z), .8); fxAdd({ x: p.x, y: p.y, z: p.z, c: FXC.glow, w: R * 2.3, w1: R * 1.7, life: .13, col: [1, .86, .5], a: .8, add: .9, over: 1 }); fxAdd({ x: p.x, y: p.y, z: p.z, c: FXC.burst, w: R * .9, w1: R * 1.7, life: .1, col: [1, .95, .7], a: .95, add: .5, out: .5, over: 1 });
  if (burn) { for (let i = 0; i < 26; i++) { const a = fr(0, 6.28), d = Math.sqrt(Math.random()) * R * .8; fxFlame(x + Math.cos(a) * d, y, z + Math.sin(a) * d, fr(.9, 1.5), { dl: d / R * .16, life: fr(.45, .8) }); } fxE.push({ t: 0, dur: 3, n: 0, fn: (e) => { const k = 1 - Math.pow(e.t / e.dur, 3), a = fr(0, 6.28), d = Math.sqrt(Math.random()) * R * .8 * (.6 + .4 * k); fxFlame(x + Math.cos(a) * d, y, z + Math.sin(a) * d, fr(.65, 1.25) * (.4 + .6 * k)); if (Math.random() < .12) fxAdd({ x, y: y + .05, z, flat: 1, c: FXC.glow, w: R * 2.6, life: .4, col: [1, .5, .16], a: (.1 + .24 * nt) * k, add: 1, inn: .4, out: .5, rot: 0 }); }, rate: 40 });
    for (let i = 0; i < 9; i++) { const a = fr(0, 6.28); fxAdd({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * fr(2, 4), vy: fr(1, 3.5), vz: Math.sin(a) * fr(2, 4), g: 11, c: FXC.chip, w: .1, as: 1, life: .5, col: [.62, .8, .66], vr: fr(-12, 12), floor: y }); } }
  else for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + fr(-.3, .3), up = i % 3 === 0, v = R * (up ? fr(.3, .8) : fr(1, 2.1)); fxAdd({ x: p.x, y: p.y - .15, z: p.z, vx: Math.cos(a) * v, vy: up ? fr(1.6, 2.6) : fr(.3, 1.2), vz: Math.sin(a) * v, dr: 3.2, c: i % 2, w: R * .38, w1: R * fr(.62, .9), life: fr(.55, .95), heat: 1, hl: .75, col: SMOKE_C, a: .97, inn: .02, out: .5, vr: fr(-.8, .8), soft: .15 }); }
  if (!burn) { for (let i = 0; i < 7; i++) fxAdd({ x: p.x + fr(-.3, .3) * R, y: p.y + .3, z: p.z + fr(-.3, .3) * R, vx: fr(-.2, .3), vy: fr(.7, 1.3), vz: fr(-.2, .2), dr: .5, c: i % 2, w: R * .5, w1: R * fr(1, 1.35), life: fr(1.2, 2), dl: fr(.1, .3), col: [.42, .39, .37], a: .62, inn: .18, out: .3, vr: fr(-.3, .3), soft: .3 });
    for (let i = 0; i < 14; i++) { const a = fr(0, 6.28), v = R * fr(.8, 2); fxAdd({ x, y: y + .2, z, vx: Math.cos(a) * v, vy: fr(3.5, 7), vz: Math.sin(a) * v, g: 13, c: FXC.chunk, w: fr(.09, .26), life: fr(.7, 1.1), col: i % 3 ? DIRT_C : [.3, .28, .27], vr: fr(-9, 9), out: .85, floor: y }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + fr(-.2, .2); fxAdd({ x: x + Math.cos(a) * R * .4, y: y + .12, z: z + Math.sin(a) * R * .4, vx: Math.cos(a) * R * fr(1.6, 2.4), vy: .25, vz: Math.sin(a) * R * fr(1.6, 2.4), dr: 3.4, c: i % 2, w: R * .3, w1: R * .8, life: fr(.6, 1), col: [.76, .66, .5], a: .34, inn: .3, out: .35, soft: .5 }); } }
  for (let i = 0; i < (burn ? 6 : 16); i++) { const a = fr(0, 6.28), v = R * fr(1.6, 3.6); fxAdd({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v, vy: fr(2, 5.5), vz: Math.sin(a) * v, g: 9, c: FXC.streak, w: fr(.3, .55), as: .16, life: fr(.3, .6), col: [1, .78, .36], add: .8, st: 1 }); }
}
function fxRot(tx, ty) {   /* the Rotbomb: a wet burst of rot and gas */
  const x = tx * T, z = ty * T, y = groundH(x, z), R = 1.9 * T * .5; if (!fxSees(x, z, 6)) return; const p = fxNear(new THREE.Vector3(x, y + .55, z), .8);
  fxAdd({ x, y: y + .03, z, flat: 1, c: FXC.splat, w: R * 1.7, life: 40, col: [.34, .3, .1], a: .8, inn: .004, out: .7 }); fxAdd({ x: p.x, y: p.y, z: p.z, c: FXC.glow, w: R * 1.8, life: .12, col: [.95, 1, .6], a: .8, add: .7, over: 1 });
  fxAdd({ x: p.x, y: p.y, z: p.z, c: FXC.burst, w: R * .9, w1: R * 1.6, life: .11, col: [.93, 1, .62], add: .3, out: .5, over: 1 });
  for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + fr(-.3, .3), v = R * fr(.9, 2.3); fxAdd({ x: p.x, y: p.y - .1, z: p.z, vx: Math.cos(a) * v, vy: fr(0, .7), vz: Math.sin(a) * v, dr: 3, c: i % 2, w: R * .22, w1: R * fr(.45, .75), life: fr(.6, 1.25), col: i % 3 ? [.6, .6, .3] : [.7, .58, .32], a: .5, inn: .03, out: .15, vr: fr(-.8, .8), soft: .35 }); }
  for (let i = 0; i < 22; i++) { const a = fr(0, 6.28), v = R * fr(.6, 2); fxAdd({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v, vy: fr(2, 5.5), vz: Math.sin(a) * v, g: 11, c: i % 3 ? FXC.drop : FXC.chunk, w: i % 3 ? fr(.14, .3) : fr(.16, .32), as: i % 3 ? .7 : 1, life: fr(.5, .9), col: i % 3 ? (i % 2 || !bloodOn ? [.6, .66, .2] : BLOOD_C) : bloodOn ? [.5, .17, .13] : [.4, .4, .16], st: i % 3 ? 1 : 0, vr: fr(-8, 8), floor: y }); }
}
function fxSpit(g) {   /* a glob of spit, or the Thrower's rock, on its way */
  const a = shotPt(g.a, .85), b = shotPt(g.b, .55), dur = g.dur / 60, rock = !!g.rock, arc = Math.min(.9, a.distanceTo(b) * .14), C = rock ? [.6, .55, .5] : [.56, .68, .24];
  const q = fxAdd({ x: a.x, y: a.y, z: a.z, vx: (b.x - a.x) / dur, vy: (b.y - a.y) / dur + 4 * arc / dur, vz: (b.z - a.z) / dur, g: 8 * arc / dur / dur, c: rock ? FXC.chunk : 15, w: rock ? .34 : .44, as: rock ? 1 : .95, life: dur, col: C, a: 1, st: rock ? 0 : 1, vr: rock ? 14 : 0, out: 1 }); if (!q) return;
  q.trail = (p) => { if (!rock) for (let i = 0; i < 2; i++) fxAdd({ x: p.x + fr(-.05, .05), y: p.y + fr(-.06, .06), z: p.z + fr(-.05, .05), vx: p.vx * fr(.35, .75), vy: p.vy * .5, vz: p.vz * fr(.35, .75), g: 5, c: 15, w: fr(.12, .3), w1: .06, as: .95, life: fr(.2, .42), col: i ? C : [.66, .76, .36], out: .4 }); };
  q.end = (p) => { const y = groundH(b.x, b.z); if (rock) { for (let i = 0; i < 6; i++) fxAdd({ x: b.x, y: b.y, z: b.z, vx: fr(-1.6, 1.6), vy: fr(.6, 2.6), vz: fr(-1.6, 1.6), g: 10, c: FXC.chunk, w: fr(.07, .15), life: .6, col: C, vr: fr(-9, 9), floor: y }); for (let i = 0; i < 4; i++) fxAdd({ x: b.x, y: b.y, z: b.z, vx: fr(-.8, .8), vy: fr(0, .6), vz: fr(-.8, .8), dr: 3, c: i % 2, w: .2, w1: .55, life: .45, col: [.72, .64, .52], a: .6, out: .2 }); return; }
    fxAdd({ x: b.x, y: y + .03, z: b.z, flat: 1, c: FXC.splat, w: 1.05, life: 7, col: [.42, .5, .15], a: .8, inn: .02, out: .6 }); const n = fxNear(new THREE.Vector3(b.x, b.y, b.z), .7); fxAdd({ x: n.x, y: n.y, z: n.z, c: FXC.splat, w: .4, w1: .85, life: .16, col: C, a: .9, out: .5 }); for (let i = 0; i < 9; i++) fxAdd({ x: n.x, y: n.y, z: n.z, vx: fr(-2, 2), vy: fr(.5, 3), vz: fr(-2, 2), g: 10, c: FXC.drop, w: fr(.09, .2), as: .75, life: fr(.3, .5), col: C, st: 1, floor: y }); };
}
function fxLevel(s) {   /* a soft light from the ground and rising sparkles, no ring */
  const at = () => { const x = s.w.x * T, z = s.w.y * T; return [x, groundH(x, z), z]; }, [x, y, z] = at(), go = (p) => { if (!p) return; const dx = p.x - x, dy = p.y - y, dz = p.z - z; p.fol = () => { const [a, b, c] = at(); p.x = a + dx; p.y = b + dy; p.z = c + dz; }; };   /* go: the light walks with the person */
  go(fxAdd({ x, y: y + .04, z, flat: 1, c: FXC.glow, w: .8, w1: 2.6, life: 2.3, col: [1, .82, .36], a: .75, add: .7, inn: .08, out: .6, rot: 0 }));
  const n = new THREE.Vector3(x, y + .75, z).addScaledVector(DIR, -.5); go(fxAdd({ x: n.x, y: n.y, z: n.z, c: FXC.glow, over: 1, w: 1.3, as: 1.9, life: 2.2, col: [1, .84, .42], a: .5, add: .8, inn: .1, out: .55, rot: 0 }));
  fxE.push({ t: 0, dur: 1.7, n: 0, rate: 16, fn: () => { const [x, y, z] = at(), a = fr(0, 6.28), d = fr(.25, .6), k = Math.random(); fxAdd({ x: x + Math.cos(a) * d, y: y + fr(.05, .5), z: z + Math.sin(a) * d, vy: fr(.7, 1.4), c: FXC.star, w: fr(.12, .3), w1: .04, life: fr(.6, 1.1), col: k < .6 ? [1, .86, .4] : k < .85 ? [1, .97, .85] : [.7, .9, 1], add: .35, a: 1, rot: 0, inn: .15, out: .5 }); } });
}
function fxDone(x, z, w, h) {   /* a finished building: dust rolls out from its foot */
  for (let i = 0; i < 26; i++) { const e = i % 4, u = fr(-.5, .5), px = x + (e < 2 ? (e ? .5 : -.5) : u) * w * 1.02, pz = z + (e < 2 ? u : e === 2 ? -.5 : .5) * h * 1.02, a = Math.atan2(pz - z, px - x); fxAdd({ x: px, y: groundH(px, pz) + .15, z: pz, vx: Math.cos(a) * fr(.7, 1.6), vy: fr(.15, .5), vz: Math.sin(a) * fr(.7, 1.6), dr: 2.2, c: i % 2, w: .35, w1: fr(.8, 1.25), life: fr(.7, 1.3), col: [.84, .74, .58], a: .8, inn: .06, out: .3, vr: fr(-.6, .6), soft: .2 }); }
  for (let i = 0; i < 14; i++) fxAdd({ x: x + fr(-.5, .5) * w, y: 1.4 + fr(0, .8), z: z + fr(-.5, .5) * h, vy: fr(.2, .8), c: FXC.star, w: fr(.2, .42), w1: .05, life: fr(.6, 1.1), dl: fr(0, .5), col: [1, .92, .55], add: .3, rot: 0, inn: .2 });
}
function fxWork(at) {   /* one hammer beat on a building site */
  const x = (at.x + Math.random() * at.w) * T, z = (at.y + Math.random() * at.h) * T, y = groundH(x, z); if (!fxSees(x, z)) return;
  for (let i = 0; i < 4; i++) fxAdd({ x: x + fr(-.2, .2), y: y + .15, z: z + fr(-.2, .2), vx: fr(-.5, .5), vy: fr(.2, .6), vz: fr(-.5, .5), dr: 1.6, c: i % 2, w: .2, w1: fr(.5, .8), life: fr(.6, 1), col: [.82, .72, .56], a: .6, inn: .1, out: .25, soft: .15 });
  for (let i = 0; i < 5; i++) fxAdd({ x, y: y + .45, z, vx: fr(-1.4, 1.4), vy: fr(1.2, 2.8), vz: fr(-1.4, 1.4), g: 9, c: FXC.chip, w: fr(.1, .2), life: .6, col: [.8, .58, .34], vr: fr(-10, 10), floor: y });
}
/* what to watch: health going down (a hit), and the things that burn */
const fxHp = new WeakMap(), fxTr = new WeakMap(); let fxAcc = 0, fxRainA = 0;
function fxWatch(o, isZ) { const h = o.hp, p = fxHp.get(o); fxHp.set(o, h); if (o._haz) { o._haz = 0; return; }   /* standing in gas, fire, heat or cold is no blow */
  if (p == null || h >= p || !o.w || !(o.hitT > 0) || p <= 0 && h <= 0) return; if (!isZ && (o.mode === 'away' || G.insideBuilding(o))) return; if (isZ && (o.hid || o.zoo)) return;
  fxHit(o, isZ, isZ && (o.type === 'boss' || o.type === 'brute' || o.type === 'alpha' || o.big), o._zap > 0 ? 'zap' : o.burnT > 0 && o.burnT % 60 === 0 && p - h <= 3 ? 'burn' : ''); }
let fxPlace = null;
function syncFx(dt) {
  const S = G.S, sh = !!(S.sh && S.sh.view); { const at = sh ? S.sh : null; if (at !== fxPlace) { fxPlace = at; fxF.length = fxL.length = fxE.length = 0; } }   /* another place: every stronghold stands on the same ground, so burn marks do not come along */ for (const z of S.z) fxWatch(z, true); for (const q of S.sv) fxWatch(q, false); if (sh) { for (const u of S.sh.units || []) fxWatch(u, false); for (const z of S.sh.zs || []) fxWatch(z, true); }
  if (dt > 0) {
    { fxAcc = Math.min(.12, fxAcc + dt); const n = Math.floor(fxAcc * 30); if (n) { fxAcc -= n / 30; let c = 0;
      for (const z of sh ? S.sh.zs || [] : S.z) { if (sh && z.burnT > 0 && (z._fb = (z._fb || 3) - n / 30) <= 0) z.burnT = z._fb = 0;   /* strongholds never count it down: three seconds of flames */
        const on = z.burnT > 0, bz = z.type === 'burnt'; if (!on && !bz || z.hp <= 0 || c >= 24) continue; const x = z.w.x * T, wz = z.w.y * T; if (!fxSees(x, wz, 0)) continue; c++; for (let i = 0; i < n; i++) if (Math.random() < (on ? .62 : .3)) { const h = on ? fr(0, .62) : fr(.2, .7), a = fr(0, 6.28), v = fxNear(new THREE.Vector3(x + Math.cos(a) * .16, groundH(x, wz) + h, wz + Math.sin(a) * .16), .35); fxFlame(v.x, v.y, v.z, on ? fr(.42, .68) : fr(.24, .4)); } }
      if (!sh && G.world.traps) for (const t of G.world.traps.values()) { if (t.type !== 'trench') continue; const last = fxTr.get(t); fxTr.set(t, t.ch); if (!(t.ch > 0)) continue; const cx = (t.x + .5) * T, cz = (t.y + .5) * T; if (!fxSees(cx, cz)) continue; const a = trapTurn(t), y = groundH(cx, cz), put = (s) => { const k = fr(-.6, .6), m = fr(-.12, .12); fxFlame(cx + Math.cos(a) * k + Math.sin(a) * m, y + .08, cz - Math.sin(a) * k + Math.cos(a) * m, s); }; if (last > t.ch) for (let i = 0; i < 12; i++) put(fr(.7, 1.1)); for (let i = 0; i < n; i++) if (Math.random() < .5) put(fr(.22, .42)); } } }
    if (sh) for (const z of S.sh.zones || []) { if (z.on === false || !['fire', 'gas', 'cold', 'heat'].includes(z.k)) continue; const x = () => (ZH.SH_AX + z.x + Math.random() * z.w) * T, y = () => (ZH.SH_AY + z.y + Math.random() * z.h) * T, ar = z.w * z.h; z._fx = Math.min(4, (z._fx || 0) + dt * Math.min(26, ar * (z.k === 'fire' ? 3.2 : z.k === 'heat' ? 1.5 : 1.7)));
      while (z._fx >= 1) { z._fx--; const X = x(), Z = y(); if (!fxSees(X, Z)) continue; if (z.k === 'fire' || z.k === 'heat') { if (z.k === 'fire') fxFlame(X, .06, Z, fr(.35, .75)); else { if (Math.random() < .5) fxAdd({ x: X, y: .04, z: Z, flat: 1, c: FXC.glow, w: fr(1.6, 2.8), life: fr(1.4, 2.4), col: [1, .42, .12], a: .34, add: .55, inn: .35, out: .5 }); fxAdd({ x: X, y: .1, z: Z, vx: fr(-.15, .15), vy: fr(.7, 1.5), vz: fr(-.15, .15), c: FXC.glow, w: fr(.08, .15), life: fr(.8, 1.6), col: [1, .62, .2], add: .9, a: 1, inn: .1, out: .5, rot: 0 }); if (Math.random() < .3) fxAdd({ x: X, y: .3, z: Z, vy: fr(.5, .8), c: Math.random() * 2 | 0, w: .4, w1: 1.1, life: 1.6, col: [.95, .9, .86], a: .2, inn: .3, out: .4, soft: .4 }); } } else fxAdd({ x: X, y: fr(.15, .4), z: Z, vx: fr(-.2, .2), vy: fr(.02, .12), vz: fr(-.2, .2), c: Math.random() * 2 | 0, w: .7, w1: fr(1.5, 2.2), life: fr(2, 3), col: z.k === 'gas' ? [.6, .74, .28] : [.88, .95, 1], a: z.k === 'gas' ? .5 : .42, inn: .3, out: .5, vr: fr(-.2, .2), soft: .5 }); } }
    if (rain.visible && !indoors()) { const at = fallAt(), far = Math.max(1, (cam.right - cam.left) / 14); fxRainA = Math.min(30, fxRainA + dt * 800 * rainK * Math.min(2, far)); while (fxRainA >= 1) { fxRainA--; const [x, z] = at(Math.random(), Math.random()), y = groundH(x, z); if (fxL.length > 420) continue; fxAdd({ x, y: y + .1, z, c: FXC.splash, w: fr(.2, .3) * Math.min(1.5, far), w1: .38 * Math.min(1.5, far), life: .2, col: [.9, .96, 1], a: .85, rot: 0, out: .3 }); if (Math.random() < .45) fxAdd({ x, y: y + .03, z, flat: 1, c: FXC.ripple, w: .08, w1: fr(.4, .7), life: .5, col: [.86, .93, 1], a: .6, rot: 0, out: .1 }); } }
    for (let i = fxE.length - 1; i >= 0; i--) { const e = fxE[i]; e.t += dt; e.n += dt * e.rate; while (e.n >= 1) { e.n--; e.fn(e); } if (e.t >= e.dur) fxE.splice(i, 1); }
    for (const L of [fxF, fxL]) for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t <= 0) continue; if (p.t >= p.life) { L.splice(i, 1); if (p.end) p.end(p); continue; } if (p.fol) p.fol(); if (p.flat) continue; if (p.g) p.vy -= p.g * dt; if (p.dr) { const k = Math.exp(-p.dr * dt); p.vx *= k; p.vy = (p.vy || 0) * k; p.vz *= k; } p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.z += (p.vz || 0) * dt; if (p.vr) p.rot += p.vr * dt; if (p.floor != null && p.y < p.floor + .04) { p.y = p.floor + .04; p.vx = p.vy = p.vz = 0; p.vr = 0; p.g = 0; p.st = 0; } if (p.trail) p.trail(p); }
  }
  /* rainwater standing in the low spots: soft pools at fixed places, there only while it rains */
  let n = 0; const [A, B2, C, X] = fxA; const put = (p, a, w, h, rot, heat) => { const i = n++ * 4; A[i] = p.x; A[i + 1] = p.y; A[i + 2] = p.z; A[i + 3] = rot; B2[i] = w; B2[i + 1] = h; B2[i + 2] = p.c; B2[i + 3] = p.flat ? 1 : 0; C[i] = p.col[0]; C[i + 1] = p.col[1]; C[i + 2] = p.col[2]; C[i + 3] = a; X[i] = p.add || 0; X[i + 1] = heat; X[i + 2] = p.flat ? 0 : p.over ? -1 : p.soft || .05; };
  if (rain.visible && !indoors()) { const c = cam.position.clone().addScaledVector(DIR, -120), gx = Math.round(c.x / 3), gz = Math.round(c.z / 3), r = Math.min(8, Math.ceil((cam.top - cam.bottom) / 3)); for (let i = -r; i <= r; i++) for (let j = -r; j <= r && n < 150; j++) { const h = hash(gx + i, gz + j); if (h > .4) continue; const x = (gx + i + hash(gx + i + 9, gz + j) - .5) * 3, z = (gz + j + hash(gx + i, gz + j + 9) - .5) * 3; if (!fxSees(x, z, 1)) continue; const s = .9 + h * 3.6; put({ x, y: groundH(x, z) + .02, z, c: FXC.pool, flat: 1, col: [.44, .53, .62] }, Math.min(.55, rainK * 1.25), s, s * .8, h * 40, 0); } }
  _fr2.setFromMatrixColumn(cam.matrixWorld, 0); _fu.setFromMatrixColumn(cam.matrixWorld, 1);
  for (const L of [fxF, fxL]) for (const p of L) { if (p.t < 0 || n >= FXMAX) continue; const k = p.t / p.life, w = p.w1 != null ? p.w + (p.w1 - p.w) * (1 - (1 - k) * (1 - k)) : p.w, o = p.out == null ? .5 : p.out, a = (p.a == null ? 1 : p.a) * (p.inn ? Math.min(1, k / p.inn) : 1) * (k > o && o < 1 ? 1 - (k - o) / (1 - o) : 1); let rot = p.rot, h = w * (p.as || 1), q = p; if (p.root) { h *= .55 + .45 * Math.sin(Math.min(1, k * 1.15 + .1) * 3.1416); q = _rootP; Object.assign(q, { y: p.y + h * .42, x: p.x, z: p.z, c: p.c, col: p.col, add: p.add, soft: p.soft, over: p.over }); }
    if (p.st) { const u = (p.vx || 0) * _fr2.x + (p.vy || 0) * _fr2.y + (p.vz || 0) * _fr2.z, v = (p.vx || 0) * _fu.x + (p.vy || 0) * _fu.y + (p.vz || 0) * _fu.z; rot = Math.atan2(v, u); }
    put(q, a, p.flip ? -w : w, h, rot, p.heat ? p.heat * (p.hl ? Math.max(0, 1 - k / p.hl) : 1) : 0); }
  fxGeo.instanceCount = n; if (n) for (const a of ['iP', 'iS', 'iC', 'iX']) { const t = fxGeo.attributes[a]; t.clearUpdateRanges && t.clearUpdateRanges(); t.addUpdateRange && t.addUpdateRange(0, n * 4); t.needsUpdate = true; }
  const nt = Math.max(0, Math.min(1, glowNow)); fxMat.uniforms.uAmb.value.set(1 - .56 * nt, 1 - .52 * nt, 1 - .36 * nt);
}
function drawFx(dep) { if (!fxGeo.instanceCount) return; const u = fxMat.uniforms; u.uDep.value = dep ? 1 : 0; u.tDep.value = dep || null; fxMat.depthTest = !dep;   /* outlines off: no depth picture to read, so the screen's own depth hides what is behind a roof or a tree */ renderer.getDrawingBufferSize(_db); u.uPx.value.set(1 / _db.x, 1 / _db.y); const ac = renderer.autoClear; renderer.autoClear = false; renderer.render(fxScene, cam); renderer.autoClear = ac; }
window.ZFX = { rot: fxRot, spit: fxSpit, level: fxLevel, clear: () => { fxF.length = fxL.length = fxE.length = 0; }, n: () => fxGeo.instanceCount };
// ---------------------------------------------------------------- portraits (V3D.12): the People page's chest-up shots
// rendered from the real 3D survivor in their outfit, weapon and armour (cached per look)
const portraits = new Map(); let pRig = null;
function inkEdge(d, W, H, r) {   // a dark outline r px wide just outside the opaque figure (comic look for card pictures)
  /* speed study: was a (2r+1)^2 search around every clear pixel (~3M steps a 256px card). Now each edge pixel of the figure stamps its disc:
     the same set of pixels (a clear pixel within r of the figure is within r of an edge pixel on the way), the same colour, so the same picture */
  const n = W * H, a = new Uint8Array(n), m = new Uint8Array(n); for (let i = 0; i < n; i++) a[i] = d[i * 4 + 3] > 100 ? 1 : 0;
  const off = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) off.push(dx, dy);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!a[i] || (x > 0 && x < W - 1 && y > 0 && y < H - 1 && a[i - 1] && a[i + 1] && a[i - W] && a[i + W])) continue;
    for (let k = 0; k < off.length; k += 2) { const xx = x + off[k], yy = y + off[k + 1]; if (xx >= 0 && xx < W && yy >= 0 && yy < H) m[yy * W + xx] = 1; } }
  for (let i = 0; i < n; i++) if (m[i] && !a[i]) { d[i * 4] = 0x22; d[i * 4 + 1] = 0x16; d[i * 4 + 2] = 0x0f; d[i * 4 + 3] = 255; }
}
function levelHead(a) {   /* a picture is taken from the front, not from above like the town: take back most of the lift headUp gave the head */
  const up = (LOOK_AHEAD[a.name] || 0) - 4, h = up > 0 && !a.zed && boneOf(a, 'head'), q0 = h && h.quaternion.clone(); if (!h) return () => {}; a.o.updateMatrixWorld(true);
  const P = h.parent.getWorldQuaternion(new THREE.Quaternion()); h.quaternion.premultiply(P.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0).applyQuaternion(a.o.quaternion), up * Math.PI / 180)).multiply(P));
  return () => h.quaternion.copy(q0);   /* put it back before the next pose: the mixer does not write a value that has not changed */
}
const lateShots = new WeakMap();   /* a person -> their waiting pictures, so that a page drawn again uses the same one */
function snapActor(s, o) {   /* the wardrobe: a picture of someone whose head or clothes are not in yet is taken plain, not kept, and taken again when they are in */
  if (o.zt || !ready || !MALE || personHas(s)) return snapActor0(s, o);
  const s1 = { ...s, eq: { ...s.eq } }, id = o.key + '|' + s.job + '|' + JSON.stringify(s.eq || 0), L = lateShots.get(s) || (lateShots.set(s, {}), lateShots.get(s)); if (L[id] && wardPics.has(L[id])) return L[id];
  const headWait = () => { const k = s1.id ? headOf(s1) : null; return s1.id ? !!k && wardWait('h', k) : gearWait(s1.eq.armor, false); }, plain = () => snapActor0({ ...s1, eq: { ...s1.eq, armor: null } }, o, true);
  let empty = headWait();   /* not with a wrong face while the head is on its way: an empty picture. Only when it could not be fetched, the plain face stands in until it can */
  const again = (u1) => { if (personHas(s1)) return snapActor0(s1, o); if (!empty || headWait()) return u1; empty = false; const u = plain(); return u ? (L[id] = wardMark(u, again)) : u1; };
  const u = empty ? NO_PIC : plain(); return u && (L[id] = wardMark(u, again));
}
function snapActor0(s, o, standIn) {   // o: { clip, t, half, dy, yaw, W, H, key }: a transparent PNG of the survivor in a pose
  if (!ready || !MALE) return null;
  const wid = s.eq && s.eq.weapon, model = o.noWeapon ? null : wid ? WMODEL[wid] || 'bat' : null, cls = model ? WCLASS[model] : null;
  const arm = !!(s.eq && s.eq.armor && G.ITEMS[s.eq.armor] && (G.ITEMS[s.eq.armor].def || 0) >= 7 && !ARMOR3D[s.eq.armor] && !hasOutfit(s.eq.armor, !!(s.id && isFemale(s)))), lk = s.id ? look2(s) : { sk: 0, hr: 0, hs: 0 }, key = o.zt ? 'z|' + o.key : [o.key, s.job, model, arm ? 1 : 0, (s.eq && s.eq.head) || '', (s.eq && s.eq.armor) || '', (s.eq && s.eq.acc) || '', o.face || '', lk.sk, lk.hr, lk.hs, s.id && isFemale(s) ? 'f' : 'm', s.id && headOf(s) || '', s.eq && s.eq.armor ? '' : ownClothes(s)].join('|');
  if (portraits.has(key)) return portraits.get(key);
  if (o.zt && MALE.v2 && (ZVAR[o.zt] || [o.zt]).some((k) => ZMODEL[k]) && !(ZVAR[o.zt] || [o.zt]).some((k) => ZSRC[k])) { for (const k of ZVAR[o.zt] || [o.zt]) zLoad(k); return null; }   /* 3D.571 owner, 17 Dec: "the mutant zombie card is still using the old zombie from long ago": until a zombie's own model has loaded there is no picture (the caller redraws it once the file is in), never the old repainted survivor */
  const zStandIn = !!o.zt && !(ZVAR[o.zt] || [o.zt]).some((k) => ZSRC[k]);   /* 3D.179 bug A7: a picture taken with the stand-in model is not kept, so the real one replaces it once its file has loaded */
  const W = o.W || 256, H = o.H || 256;
  if (!pRig) { const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff4dc, 0x6a5a44, 1.35)); const kl = new THREE.DirectionalLight(0xfff0d8, 1.7); kl.position.set(1.4, 2.2, 2.6); sc.add(kl);
    pRig = { sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50), rts: {} }; }
  const rk = W + 'x' + H; if (!pRig.rts[rk]) { const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace; pRig.rts[rk] = { rt, buf: new Uint8Array(W * H * 4), cv: Object.assign(document.createElement('canvas'), { width: W, height: H }) }; }
  const R = pRig.rts[rk], a = o.zt ? ((MALE.v2 && (zombieOwn(o.zt) || zombieV2(o.zt, false, 0))) || zStandBy(o.zt, 0)) : (s.id && MALE.v2 && FEMALE3D && isFemale(s) ? newPerson(s) : new Actor(MALE, jobMaterial(s.job, o.face || 'neutral', s.id ? lookOf(s) : null), false, null)); if (!o.zt && s.id) founderHead(a, s); if (!o.zt) { const hid = s.eq && s.eq.head, shape = hid && G.ITEMS[hid] && G.ITEMS[hid].shape; addHat(a, shape ? HAT_SHAPE[shape] : s.job, !!shape); } if (!o.zt && !o.plain) { setClothing(a, s); setAccessory(a, s.eq && s.eq.acc); setHair(a, s); }   /* 3D.28: the equipped hat shows in the picture */ scene.remove(a.o); scene.remove(a.sh); pRig.sc.add(a.o);
  if (o.nem) nemLook(a, o.nem); a.setWeapon(o.zt ? null : model); a.setArmor(o.zt ? false : arm); a.play(o.clip ? o.clip(cls) : cls === 'gun' ? 'gun_hold_idle' : cls ? 'melee_hold_idle' : 'idle'); a.mixer.update(o.t ?? .35); levelHead(a); a.hands(); a.o.rotation.y = o.yaw ?? -.5; if (o.bend) { const B = {}; a.o.traverse((n) => { if (n.isBone) B[n.name] = n; }); o.bend(B); } a.o.updateMatrixWorld(true);
  let head = null; a.o.traverse((n) => { if (n.isBone && n.name === 'head') head = n; }); const hp = new THREE.Vector3(); head.getWorldPosition(hp);
  const c = pRig.cam, hh = o.half, hw = hh * W / H, tgt = new THREE.Vector3(0, o.dy === undefined ? hp.y - .03 + (a.fhKey ? .035 : 0) : o.dy, 0);   /* 3D.534 a founder's head sits 3.5 cm higher: the portrait frames the face as before */ if (o.dy === undefined) { tgt.x = hp.x; tgt.z = hp.z; }
  c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh; c.updateProjectionMatrix(); c.position.copy(tgt).add(new THREE.Vector3(0, o.elev ?? .25, 5)); c.lookAt(tgt);
  if (o.fit) {   // 3D.102 frame the whole figure (posed bounds) from this camera angle, with a small margin
    const bb = new THREE.Box3().setFromObject(a.o, true), ctr = bb.getCenter(new THREE.Vector3()); c.position.copy(ctr).add(new THREE.Vector3(0, o.elev ?? .25, 5)); c.lookAt(ctr); c.updateMatrixWorld(true);
    const inv = c.matrixWorldInverse; let mx = 0, my = 0; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) { const v = new THREE.Vector3(x, y, z).applyMatrix4(inv); mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y)); }
    const h2 = Math.max(my, mx * H / W) * o.fit, w2 = h2 * W / H; c.left = -w2; c.right = w2; c.top = h2; c.bottom = -h2; c.updateProjectionMatrix(); }
  const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
  renderer.setRenderTarget(R.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(pRig.sc, c);
  renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA); pRig.sc.remove(a.o); accFree(a);
  return pictureOf(R, () => {   /* (at once, or in two steps in a quiet moment) */
  renderer.readRenderTargetPixels(R.rt, 0, 0, W, H, R.buf); const g2 = R.cv.getContext('2d'), im = g2.createImageData(W, H), row = W * 4; for (let y = 0; y < H; y++) im.data.set(R.buf.subarray((H - 1 - y) * row, (H - y) * row), y * row);
  if (MALE.v2) inkEdge(im.data, W, H, Math.max(2, Math.round(W / 96)));   // the hull is off on the #v2 models: draw a clean outline around the figure
  g2.putImageData(im, 0, 0); const url = R.cv.toDataURL('image/png'); if (!zStandIn && !standIn) portraits.set(key, url); return url; });
}
function pictureOf(R, finish) {   /* a picture just drawn into R: read back and made at once, or (in a quiet moment) left for quietPiece to collect when the graphics card has finished it, so that nothing waits */
  R.n = (R.n || 0) + 1; const gl = renderer.getContext(); if (!QUIET.split || !gl.fenceSync) return finish();
  const n = R.n; QUIET.half = { sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), ok: () => R.n === n, finish }; gl.flush(); return null;
}
let snapInfo = null;
function snapSeq(s, o) {   // 3D.94 gear board: like snapActor but builds the survivor once and renders a list of poses o.frames = [[clip, t], ...] -> data URLs
  if (!ready || !MALE) return [];
  const wid = s.eq && s.eq.weapon, model = wid ? WMODEL[wid] || 'bat' : null, arm = !!(s.eq && s.eq.armor && G.ITEMS[s.eq.armor] && (G.ITEMS[s.eq.armor].def || 0) >= 7 && !ARMOR3D[s.eq.armor] && !hasOutfit(s.eq.armor, !!(s.id && isFemale(s)))), W = o.W || 256, H = o.H || 256;
  if (!pRig) { const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff4dc, 0x6a5a44, 1.35)); const kl = new THREE.DirectionalLight(0xfff0d8, 1.7); kl.position.set(1.4, 2.2, 2.6); sc.add(kl); pRig = { sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50), rts: {} }; }
  const rk = W + 'x' + H; if (!pRig.rts[rk]) { const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace; pRig.rts[rk] = { rt, buf: new Uint8Array(W * H * 4), cv: Object.assign(document.createElement('canvas'), { width: W, height: H }) }; }
  const R = pRig.rts[rk], a = s.id && MALE.v2 && FEMALE3D && isFemale(s) ? newPerson(s) : new Actor(MALE, jobMaterial(s.job, 'neutral', s.id ? lookOf(s) : null), false, null); if (s.id) founderHead(a, s);
  const hid = s.eq && s.eq.head, shape = hid && G.ITEMS[hid] && G.ITEMS[hid].shape; addHat(a, shape ? HAT_SHAPE[shape] : s.job, !!shape); setClothing(a, o.cloth ? { ...s, eq: { ...s.eq, armor: null } } : s); setAccessory(a, s.eq && s.eq.acc); setHair(a, s);
  if (o.cloth) setOutfit(a, s.eq && s.eq.armor, o.cloth); scene.remove(a.o); scene.remove(a.sh); pRig.sc.add(a.o); a.setWeapon(model); a.setArmor(o.cloth || a.arm3d ? false : arm); a.o.rotation.y = o.yaw ?? -.5;
  const c = pRig.cam, hh = o.half || .8, hw = hh * W / H, tgt = new THREE.Vector3(0, o.dy ?? .75, 0); c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh; c.updateProjectionMatrix(); c.position.copy(tgt).add(new THREE.Vector3(0, .25, 5)); c.lookAt(tgt);
  const out = [], info = { stats: handStats(a), frames: [] }; snapInfo = info; const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha(), g2 = R.cv.getContext('2d'), row = W * 4;
  for (const [clip, t] of o.frames) {
    a.play(clip, false, true); if (a.cur) { a.cur.time = 0; } a.mixer.update(0); if (a.cur) a.cur.time = t; a.mixer.update(0); const back = levelHead(a); a.hands(); a.o.updateMatrixWorld(true);
    { c.updateMatrixWorld(true); const fr = {}; for (const sd of ['L', 'R']) { const b1 = boneOf(a, 'hand' + sd), b2 = boneOf(a, 'fingers' + sd); if (!b1) continue; const w = b1.getWorldPosition(new THREE.Vector3()); if (b2) w.lerp(b2.getWorldPosition(new THREE.Vector3()), .5); w.project(c); fr[sd] = { x: (w.x + 1) / 2 * W, y: (1 - w.y) / 2 * H }; const fa = boneOf(a, 'forearm' + sd); if (fa) { const q = fa.getWorldPosition(new THREE.Vector3()).project(c); fr[sd + 'f'] = { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H }; } } { const hb = boneOf(a, 'head'); if (hb) { const w = hb.getWorldPosition(new THREE.Vector3()), q = w.clone().project(c); fr.hd = { x: (q.x + 1) / 2 * W, y: (1 - q.y) / 2 * H, wy: w.y }; if (a.fhKey) { const f = headFit(a), k = new THREE.Vector3(w.x + .05, HEADS[a.fhKey].brow - .05, f.front - .02).project(c); fr.ck = { x: (k.x + 1) / 2 * W, y: (1 - k.y) / 2 * H }; } } } info.frames.push(fr); }   /* 3D.521 test hook: where each hand is in the picture; 3D.525 and the head bone (picture position, height) */
    renderer.setRenderTarget(R.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(pRig.sc, c); renderer.readRenderTargetPixels(R.rt, 0, 0, W, H, R.buf);
    const im = g2.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(R.buf.subarray((H - 1 - y) * row, (H - y) * row), y * row);
    if (MALE.v2) inkEdge(im.data, W, H, Math.max(2, Math.round(W / 96))); g2.putImageData(im, 0, 0); out.push(R.cv.toDataURL('image/png')); back(); }
  renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA); pRig.sc.remove(a.o); accFree(a);
  return out;
}
/* Inventory (owner, 19 Nov; U42): a picture of one item on its own, from its 3D model, at any turn (yaw), for the inventory grid and the
   Resident-Evil-style look at an item. The item is put on a stand-in survivor in the standing pose, then everything but the item is
   hidden and the camera circles the item itself. null when the item has no model of its own (the caller shows its sticker icon). */
let iRig = null; const iShots = new Map();
function snapItem(id, o = {}) {
  const it = G.ITEMS[id]; if (!ready || !MALE || !it) return null; const W = o.W || 256, H = o.H || 256, yaw = o.yaw ?? -.6, key = id + '|' + W + 'x' + H + '|' + yaw.toFixed(3) + '|' + (o.ink ? 1 : 0) + '|' + (o.roll ?? '');
  if (iShots.has(key)) return iShots.get(key);
  if (it.slot === 'head' && CHAR_V2 && !wardHas('h', 'nm4')) return wardMark(NO_PIC, (u1) => (!wardHas('h', 'nm4') ? u1 : snapItem(id, o)));   /* a hat is made for a real head: it waits for the one that shows it */
  if (it.slot === 'armor' && !gearHas(id, false)) return wardMark(NO_PIC, (u1) => (!gearHas(id, false) ? u1 : snapItem(id, o)));   /* the wardrobe: an empty picture until the clothes are in */
  if (!iRig) { const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff4dc, 0x55606a, 1.25)); const kl = new THREE.DirectionalLight(0xfff0d8, 2.0); kl.position.set(1.6, 2.6, 2.4); sc.add(kl); const rl = new THREE.DirectionalLight(0x9fc8ff, .9); rl.position.set(-2.2, 1.2, -2.0); sc.add(rl);
    iRig = { sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50), rts: {} }; }
  const rk = W + 'x' + H; if (!iRig.rts[rk]) { const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace; iRig.rts[rk] = { rt, buf: new Uint8Array(W * H * 4), cv: Object.assign(document.createElement('canvas'), { width: W, height: H }) }; }
  const R = iRig.rts[rk], s = { job: 'Civilian', eq: { weapon: null, armor: null, head: null, acc: null, [it.slot]: id } };
  const a = new Actor(MALE, jobMaterial('Civilian', 'neutral', null), false, null); scene.remove(a.o); scene.remove(a.sh); iRig.sc.add(a.o);
  let keep = [];
  try {
    if (it.slot === 'weapon') { const m = WMODEL[id]; if (m) { a.setWeapon(m); if (a.w[m]) keep = [a.w[m]]; } }
    else if (it.slot === 'head') { founderHead(a, { id: 9e6, name: 'Finn', headK: 'nm4' }); const sh = it.shape && HAT_SHAPE[it.shape]; if (sh) { addHat(a, sh, true); if (a.hat) keep = [a.hat]; } }
    else if (it.slot === 'acc') { setAccessory(a, id); keep = (a.accParts || []).slice(); }
    else if (it.slot === 'armor') { setClothing(a, s); if (a.arm3d) keep = [a.arm3d]; else if (a.outfit) keep = [a.outfit]; else if ((it.def || 0) >= 7 && !outfitOf(a, s.eq.armor)) { a.setArmor(true); keep = a.arm.slice(); } }
  } catch (e) { keep = []; }
  if (!keep.length) { iRig.sc.remove(a.o); iShots.set(key, null); return null; }
  a.play(it.slot === 'weapon' ? 'melee_hold_idle' : 'idle'); a.mixer.update(.35); a.o.updateMatrixWorld(true);
  let piv = null;   /* a weapon is laid out on its own: its long side across the picture, tipped up a little (o.roll), turned about the upright (yaw) */
  if (it.slot === 'weapon') { const src = keep[0], ws = new THREE.Vector3(); src.getWorldScale(ws); const g = src.clone(true); g.visible = true; g.traverse((n) => { if (n.isMesh) n.visible = !n.userData.hull; else n.visible = true; });
    g.position.set(0, 0, 0); g.quaternion.identity(); g.scale.copy(ws); g.updateMatrixWorld(true); let b0 = new THREE.Box3().setFromObject(g, true); const sz = b0.getSize(new THREE.Vector3());
    const ax = sz.x >= sz.y && sz.x >= sz.z ? new THREE.Vector3(1, 0, 0) : sz.y >= sz.z ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1); g.quaternion.setFromUnitVectors(ax, new THREE.Vector3(1, 0, 0)); g.updateMatrixWorld(true);
    b0 = new THREE.Box3().setFromObject(g, true); { const s2 = b0.getSize(new THREE.Vector3()); if (s2.y < s2.z) { g.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)); g.updateMatrixWorld(true); b0 = new THREE.Box3().setFromObject(g, true); } }   /* the flat side faces the camera (a gun shows its side, not its top) */
    g.position.sub(b0.getCenter(new THREE.Vector3())); piv = new THREE.Group(); piv.add(g);
    piv.quaternion.setFromEuler(new THREE.Euler(0, 0, o.roll ?? .62)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.25, yaw + .6, 0))); iRig.sc.remove(a.o); iRig.sc.add(piv); piv.updateMatrixWorld(true); keep = [piv]; }
  const inKeep = (n) => { for (let q = n; q; q = q.parent) if (keep.includes(q)) return true; return false; };
  a.o.traverse((n) => { if (n.isMesh || n.isSkinnedMesh) n.visible = inKeep(n) && !n.userData.hull; }); for (const k of keep) k.visible = true;
  const bb = new THREE.Box3(); for (const k of keep) bb.expandByObject(k, true); const ctr = bb.getCenter(new THREE.Vector3());
  const c = iRig.cam, el = piv ? 0 : o.elev ?? .45, cy = piv ? 0 : yaw; c.position.set(ctr.x + Math.sin(cy) * 5, ctr.y + el * 5, ctr.z + Math.cos(cy) * 5); c.up.set(0, 1, 0); c.lookAt(ctr); c.updateMatrixWorld(true);
  const inv = c.matrixWorldInverse; let mx = 0, my = 0; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) { const v = new THREE.Vector3(x, y, z).applyMatrix4(inv); mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y)); }
  const fit = o.fit || 1.12, h2 = Math.max(my, mx * H / W) * fit, w2 = h2 * W / H; c.left = -w2; c.right = w2; c.top = h2; c.bottom = -h2; c.updateProjectionMatrix();
  const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
  renderer.setRenderTarget(R.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(iRig.sc, c); renderer.readRenderTargetPixels(R.rt, 0, 0, W, H, R.buf);
  renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA); iRig.sc.remove(a.o); if (piv) iRig.sc.remove(piv); accFree(a);
  const g2 = R.cv.getContext('2d'), im = g2.createImageData(W, H), row = W * 4; for (let y = 0; y < H; y++) im.data.set(R.buf.subarray((H - 1 - y) * row, (H - y) * row), y * row);
  if (o.ink) inkEdge(im.data, W, H, Math.max(2, Math.round(W / 110))); g2.putImageData(im, 0, 0); const url = R.cv.toDataURL('image/png'); iShots.set(key, url); return url;
}
// V3D.24 building pictures for the Build menu and panels: the same coded model as on the map, three-quarter view, inked
const bthumbs = new Map();
function buildingThumb(type, W = 208, H = 156) {
  const D = G.DEFS[type]; if (!ready || !D) return null; const key = type + '|' + W + 'x' + H; if (bthumbs.has(key)) return bthumbs.get(key);
  if (!pRig) { const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff4dc, 0x6a5a44, 1.35)); const kl = new THREE.DirectionalLight(0xfff0d8, 1.7); kl.position.set(1.4, 2.2, 2.6); sc.add(kl); pRig = { sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50), rts: {} }; }
  const rk = W + 'x' + H; if (!pRig.rts[rk]) { const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace; pRig.rts[rk] = { rt, buf: new Uint8Array(W * H * 4), cv: Object.assign(document.createElement('canvas'), { width: W, height: H }) }; }
  const g = makeBuilding({ type, x: 0, y: 0, w: D.w, h: D.h, rot: 0 }); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  return thumbOf(g, W, H, (url) => bthumbs.set(key, url));
}
function buildingView(type, W, H, ang = 0) {   /* the Building test page (owner, 18 Dec): one building, big, turned by ang round its middle */
  const D = G.DEFS[type]; if (!ready || !D) return null; const g = makeBuilding({ type, x: 0, y: 0, w: D.w, h: D.h, rot: 0 }); g.position.set(0, 0, 0);
  const outer = new THREE.Group(); outer.add(g); outer.rotation.y = ang; return thumbOf(outer, W, H);
}
function thumbOf(g, W, H, keep) {   // a transparent, inked three-quarter picture of any group (Build menu cards)
  if (!pRig) { const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff4dc, 0x6a5a44, 1.35)); const kl = new THREE.DirectionalLight(0xfff0d8, 1.7); kl.position.set(1.4, 2.2, 2.6); sc.add(kl); pRig = { sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 50), rts: {} }; }
  const rk = W + 'x' + H; if (!pRig.rts[rk]) { const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace; pRig.rts[rk] = { rt, buf: new Uint8Array(W * H * 4), cv: Object.assign(document.createElement('canvas'), { width: W, height: H }) }; }
  const R = pRig.rts[rk]; g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(g), ctr = bb.getCenter(new THREE.Vector3()), sz = bb.getSize(new THREE.Vector3());
  const c = pRig.cam, dir = new THREE.Vector3(.75, .85, 1).normalize(); c.position.copy(ctr).addScaledVector(dir, 20); c.lookAt(ctr);
  c.updateMatrixWorld(true); const inv = c.matrixWorldInverse; let mx = 0, my = 0;
  for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) { const v = new THREE.Vector3(x, y, z).applyMatrix4(inv); mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y)); }
  const hh = Math.max(my, mx * H / W) * 1.08 + .05, hw = hh * W / H; c.left = -hw; c.right = hw; c.top = hh; c.bottom = -hh; c.updateProjectionMatrix();
  pRig.sc.add(g); const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha();
  renderer.setRenderTarget(R.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(pRig.sc, c);
  renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA); pRig.sc.remove(g);   // (geometry is not freed: the tent / house GLB clones share theirs with the map)
  return pictureOf(R, () => {
  renderer.readRenderTargetPixels(R.rt, 0, 0, W, H, R.buf); const g2 = R.cv.getContext('2d'), im = g2.createImageData(W, H), row = W * 4; for (let y = 0; y < H; y++) im.data.set(R.buf.subarray((H - 1 - y) * row, (H - y) * row), y * row);
  inkEdge(im.data, W, H, Math.max(2, Math.round(W / 90))); g2.putImageData(im, 0, 0); const url = R.cv.toDataURL('image/png'); if (keep) keep(url); return url; });
}
// 3D.103 Build menu pictures for the things that are not buildings: walls (a short run), the gate, roads, the guard post and traps
function propThumb(k, W = 208, H = 156) {
  if (!ready) return null; const key = 'prop|' + k + (k === 'road' ? roadLv() : '') + '|' + W + 'x' + H; if (bthumbs.has(key)) return bthumbs.get(key);
  const P = new Parts(), g = new THREE.Group();
  if (k === 'wall:spk') lineWalls(P, [0, 1].map((x) => ({ s: 'h', x, y: 0, type: 'wood', hp: 1, max: 1, spk: 1, side: 1 })));
  else if (k.startsWith('wall:')) {
    const t = k.slice(5), run = t === 'gate' ? [[0, 0, 'wood'], [1, 0, 'gate'], [2, 0, 'wood']] : [[0, 0, t], [1, 0, t], [2, 0, t]], at = new Map(run.map(([x, y, ty]) => [x + ',' + y, { x, y, type: ty, hp: 1, max: 1 }]));
    for (const w of at.values()) wallPiece(P, w, (x, y) => at.has(x + ',' + y), (w.x + .5) * T, (w.y + .5) * T);
  } else if (k === 'road') {
    const lv = roadLv(), col = ['#b49b72', '#a39a86', '#ada59e'][lv - 1]; P.put(box(T * 1.6, .03, T), '#8fa045', M4(0, .015, 0)); P.put(box(T * 1.6, .07, T * .8), col, M4(0, .035, 0));
    if (lv === 3) for (const x of [-.8, .8]) P.put(box(.03, .075, T * .8), '#7d756e', M4(x, .035, 0)); else for (let i = 0; i < (lv === 1 ? 7 : 26); i++) P.put(dode(.045 + .03 * hash(i, 5), 0), ['#8f8878', '#c4bca8', '#7f7868'][i % 3], M4((hash(i, 9) - .5) * T * 1.5, .07, (hash(i, 3) - .5) * 1.8));
  } else if (k === 'post') postPiece(P, { sched: 'night' }, 0, 0, 0, new THREE.SphereGeometry(.5, 8, 5));
  else if (k === 'outpost') { lineWalls(P, [0, 1, 2].map((x) => ({ s: 'h', x, y: 0, type: 'metal', hp: 1, max: 1 }))); outpostPiece(P, { s: 'h', x: 1, y: 0, side: 1 }, 0, POST_COL.night); }
  else if (k.startsWith('trap:')) trapPiece(P, { type: k.slice(5), x: 3, y: 5, ch: 1 }, 0, 0, 0);
  else return null;
  P.build(g, .03, false); return thumbOf(g, W, H, (url) => bthumbs.set(key, url));
}
// People page: framed from the hair down to the chest, turned so the weapon hand is away from the face
const portraitOf = (s) => snapActor(s, { key: 'bust', half: .46 });
// event-card stage figures, full body: wave (arriving), cheer, ready (danger), down (mourning)
const WAVE = (k) => (B) => {   // right arm up beside the head, forearm swinging (k: 0 / 1)
  const ua = B.upperarmR, fa = B.forearmR; if (!ua) return;
  ua.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), k ? WAVE_A.z1 : WAVE_A.z);   // the raised arm swings between two angles
  if (fa) fa.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), WAVE_A.f0);
};
const WAVE_A = { z: -2.05, z1: -2.65, f0: .35 };
const POSE = { wave1: { clip: () => 'idle', t: .3, face: 'happy', noWeapon: true, yaw: 0, bend: WAVE(0) }, wave2: { clip: () => 'idle', t: .3, face: 'happy', noWeapon: true, yaw: 0, bend: WAVE(1) }, wave: { clip: () => 'cheer', t: .25, face: 'happy', noWeapon: true, yaw: .35 }, cheer: { clip: () => 'cheer', t: .5, face: 'happy', noWeapon: true, yaw: -.35 },
  walkA: { clip: (c) => (c === 'gun' ? 'gun_hold_walk' : c ? 'melee_hold_walk' : 'walk'), t: .12, face: 'neutral', yaw: Math.PI / 2 }, walkB: { clip: (c) => (c === 'gun' ? 'gun_hold_walk' : c ? 'melee_hold_walk' : 'walk'), t: .52, face: 'neutral', yaw: Math.PI / 2 },   // V3D.18 the exploration bar
  ready: { clip: (c) => (c === 'gun' ? 'gun_hold_idle' : c ? 'melee_hold_idle' : 'idle'), t: .3, face: 'angry', yaw: -.4 }, down: { clip: () => 'idle', t: .3, face: 'ko', noWeapon: true, yaw: 0 } };
window.__WAVE_A = WAVE_A;
const figureOf = (s, pose = 'wave') => snapActor(s, { key: 'fig_' + pose, half: pose === 'wave' || pose === 'cheer' ? .78 : .66, dy: pose === 'wave' || pose === 'cheer' ? .74 : .62, W: 192, H: 256, ...POSE[pose] });
// V3D.17 boss cards: the boss itself walking in (two frames of its walk cycle, swapped by CSS)
/* 3D.571 the pictures of a zombie use its own model's walk (the Queen's waddle, the Stalker's heavy walk, the Gatling Boss's walk), and a boss kind its own model (ZBOSS) */
const zClipOf = (zt, run) => { const k = (ZVAR[zt] || [zt]).find((q) => ZSRC[q]), g = k && ZSRC[k], has = (c) => !!(g && g.animations.some((a) => a.name === c)); if (!g) return run ? 'zombie_run' : 'zombie_walk'; if (g.crawl) return 'crawl';
  if (run) return g.runClip || (has('zombie_run') ? 'zombie_run' : g.walkClip || 'zombie_walk'); return g.walkClip || (has('zombie_walk') ? 'zombie_walk' : has('bloated_walk') ? 'bloated_walk' : has('walk') ? 'walk' : 'zombie_walk'); };
const bossModel = (bk) => ZBOSS[bk] || 'mutant';
const zombieFigure = (zt, k = 0, run = false, nem = 0) => snapActor({}, { zt, nem, key: 'zfig_' + zt + (run ? 'r' : 'w') + k + (nem ? 'n' + nem : ''), clip: () => zClipOf(zt, run), t: k ? .62 : .18, yaw: -1.05, half: .82, dy: .66, W: 192, H: 256 });
// 3D.102 Field Note picture of a new zombie: the game's own iso angle (from above, three-quarter turn), standing in the middle of the card
const zombieIso = (zt) => snapActor({}, { zt, key: 'ziso_' + zt, clip: () => zClipOf(zt, false), t: .18, yaw: -.62, elev: 2.9, half: 1, fit: .86, W: 256, H: 256 });
/* 3D.178 bug A5: the "New: Raiders" note showed a walker. A raider is a person: drawn in the Toll Kings' kit (red bandana, black vest; owner's pick, 16 Nov) with a bat, from the same angle as the zombie pictures. Until the kit model has loaded, the plain drifter the game draws for a raider with no faction. */
const raiderIso = (wpn) => { wpn = WMODEL[wpn] ? wpn : 'bat';   /* 3D.187: the weapon of the raider that came (a bat when none is known) */ const kit = gearWait('toll', false) || !!ARMOR3D.toll, o = { key: (kit ? 'riso_toll_' : 'riso_') + wpn, t: .18, yaw: -.62, elev: 2.9, half: 1, fit: .86, W: 256, H: 256 }; return kit ? snapActor({ job: 'Raider', eq: { weapon: wpn, armor: 'toll' } }, o) : snapActor({ job: 'Raider', eq: { weapon: wpn } }, { ...o, plain: 1 }); };
function townShot(w) {   /* 3D.408: a small picture of the town as it is now, for the lock screen's wallpaper (the HUD is not in the canvas) */
  try { w = w || 240; hideOff(); lodOn(); try { if (INK) renderInk(); else { showHulls(true); renderer.render(scene, cam); } } finally { lodOff(); showOff(); } const src = renderer.domElement; if (!src.width) return null;
    const h = Math.round(w * src.height / src.width), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); return c.toDataURL('image/jpeg', w > 600 ? .74 : .62); } catch (e) { return null; }
}
window.ZH3D = { lod: LOD, lyingLook: () => { const P = lying.flatMap((a) => a.parts); return { mats: new Set(P.map((q) => q.m.uuid)).size, rest: P.length > 0 && P.every((q) => q.g.attributes.lieR) }; },   /* tools/qa/figures_check.js: the frozen bodies' clothes */
  makeBuilding,   /* tools/qa/bad_signal_check.js */
  roadAt: (x, y) => { const t = RU.uRoad.value; if (!t) return false; const i = Math.floor((x - RU.uRO.value.x) * ROAD_SD), j = Math.floor((y - RU.uRO.value.y) * ROAD_SD), w = t.image.width; return i >= 0 && j >= 0 && i < w && j < t.image.height && t.image.data[j * w + i] < 128; },   /* tools/qa/road_check.js: is this point drawn as road */
  gates: () => gateList.map((o) => ({ s: o.v ? 'v' : 'h', x: o.x, y: o.y, a: o.m.a, leaves: o.leaves.map((l) => l.g.rotation.y) })),   /* tools/qa/gate_swing_check.js: a > 0 is swung towards +x or +y */ efence: () => ({ shown: !!(efMesh && efMesh.visible), pieces: new Set(efPcs.map((p) => p.o)).size, meshes: scene.children.filter((o) => o.material === efMat).length, flashing: efMesh ? new Set(efPcs.filter((p) => EF_U.uT.value - efMesh.geometry.attributes.aZap.array[p.at] < .7).map((p) => p.o)).size : 0 }),   /* 22 Dec: tools/qa/efence_look_check.js */ actorOf: (o) => zeds.get(o) || people.get(o) || null, petShown: (s) => pets.has(s), petActor: (s) => pets.get(s) || null,   /* 21 Dec: the 3D pet dog (the 2D one is skipped for it) */   /* overnight 20 Dec: test hook, a zombie's or a person's 3D body (the polish check measures the bosses' height) */ headBrow: (k) => HEADS[k] && HEADS[k].brow, blood: () => { const by = bloodSets.map((st) => st.list.length); return { n: bloodN, by, drying: bloodSets.reduce((t, st) => t + st.list.filter((b) => b.dry !== null).length, 0), shown: bloodSets[0].m.visible, gore: SURF_U.uGore.value }; }, bloodPut: (x, y, k, s) => bloodPut(x, y, k, s), rt: () => lieClock, lying: () => ({ n: lying.length, sinking: sinking.length, dying: dead.size, frozen: lying.filter((a) => a.parts.length).length, pile: pileActs.length, cart: cartN, fire: !!(pileG && pileG.userData.f2) }), info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }), zPin: (z, clip, t) => { const a = zeds.get(z); if (!a) return false; a.pin = clip ? { c: clip, t } : null; return true; }, sceneRef: scene, zSeek: (z, clip, t) => { const a = zeds.get(z); if (!a || !a.acts[clip]) return false; if (a.name !== clip) a.play(clip, true, true); a.cur.paused = false; a.cur.time = t; a.mixer.update(0); a.hands(); a.cur.paused = true; return true; },   /* 3D.540 test hook: hold a zombie at a moment of a clip, for the pictures */ headFitOf: (q) => { const a = people.get(q); return a ? headFit(a) : null; }, renderer, speed: SPEED, townShot, loadProgress: () => ({ ...LP }), zWaitingAny: (zs) => { let w = false; for (const z of zs) if (zWaiting(z)) w = true; for (const s of (G.S && G.S.sv) || []) if (s.hp > 0 && personLate(s)) w = true; return w; },   /* 3D.250 bug A13: the game waits for these before it starts */ failed: false, raiderIso, snapItem, isFem: (q) => isFemale(q), clipNames: () => MALE.animations.map((c) => c.name), dbgBones: () => [MALE, FEMALE3D].map((m) => m && m.body && m.body.skeleton.bones.map((b) => b.name).join(',')), armor3d: (id) => !!ARMOR3D[id] || !!OUTFIT_SRC[id], outfitOf: (q) => { const a = people.get(q); return a ? { arm3d: !!a.arm3d, rigid: !!a.armor, texMean: a.outfit && a.outfit.material.map && a.outfit.material.map.image ? (() => { const im = a.outfit.material.map.image, c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 64, 64); const d = x.getImageData(0, 0, 64, 64).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4; return [r / n, g / n, b / n]; })() : null, accParts: (a.accParts || []).length, accId: a.accId || null, has: !!a.outfit, bound: !!(a.outfit && a.outfit.skeleton && a.outfit.skeleton.bones.length), bones: a.outfit ? a.outfit.skeleton.bones.length : 0, sameSkel: !!(a.outfit && a.skin[0] && a.outfit.skeleton.bones.every((b) => a.skin[0].skeleton.bones.includes(b))), headOnly: a.skin.some((n) => n.geometry.userData.headOnly), withHands: a.skin.some((n) => n.geometry.userData.withHands), hands: handStats(a), tris: a.skin.map((n) => (n.geometry.index ? n.geometry.index.count : n.geometry.attributes.position.count) / 3), mat: a.outfit ? a.outfit.material.type : null } : null; }, armorsReady: () => { if (CHAR_V2 && ready && !ARMOR3D_ASK) ARMOR3D_ASK = wardAll().then(() => { ARMOR3D_DONE = true; }); return ARMOR3D_DONE || !CHAR_V2; }, wardrobe: () => Object.fromEntries(Object.entries(WARD).map(([k, e]) => [k, e.ok ? 1 : e.failed ? -1 : 0])), wModel: (id) => WMODEL[id] || null, pickBuilding, bossModel, zWhen: (zt) => Promise.all((ZVAR[zt] || [zt]).filter((k) => ZMODEL[k]).map((k) => zLoad(k) || Promise.resolve())), zLoad: (k) => zLoad(k), zReady: (k) => !!ZSRC[k], zWorn: (z) => { const a = zeds.get(z); return a && a.src ? a.src.zkey || null : null; }, survivorClips: (fem) => ((fem && FEMALE3D) || MALE).animations.map((c) => ({ name: c.name, dur: c.duration })),   /* 3D.190 */ screenOf: (x, y, h = 0) => { _shv.set(x * T, h, y * T).project(cam); return { x: (_shv.x + 1) / 2, y: (1 - _shv.y) / 2 }; },   /* 3D.200 test hook: where a spot on the ground is on the screen, as shares of its width and height */ pClip: (q) => { const a = people.get(q); return a ? { clip: a.name, rate: a.cur ? a.cur.timeScale : 0, spd: a.spd, st: strideOf(a) || 0, fem: a.src === FEMALE3D } : null; },   /* 3D.189 test hook: the clip a survivor is playing, how fast, and the ground speed */ zClip: (z) => { const a = zeds.get(z); return a ? { clip: a.name, yaw: a.yaw, x: a.o.position.x, z: a.o.position.z, rate: a.cur ? a.cur.timeScale : 0, sc: a.o.scale.y } : null; },   /* 3D.183 test hook */   /* 3D.182 test hook: the model file a zombie is wearing */ zFail: (k) => !!ZFAIL[k], zKeysAll: () => Object.keys(ZMODEL), vehModel, vehShown: () => vehShown, shProject, zombieIso, pthumb: propThumb, track: TRACK, trackPanel, people: () => people, zeds: () => zeds, bthumb: buildingThumb, bview: buildingView, bbox: () => [...bGroups].map(([b, v]) => { const bb = new THREE.Box3().setFromObject(v.g); return { t: b.type, w: b.w, h: b.h, x0: bb.min.x - b.x * T, x1: bb.max.x - (b.x + b.w) * T, z0: bb.min.z - b.y * T, z1: bb.max.z - (b.y + b.h) * T, top: bb.max.y }; }), snap: (s, o) => snapActor(s, o), snapSeq: (s, o) => snapSeq(s, o), snapInfo: () => snapInfo, scene: () => scene, actors: () => [...people.values(), ...zeds.values()], snow: SNOW, portrait: portraitOf, figure: figureOf, zombieFigure, clearPics: () => portraits.clear(), frame, ready: false, fps: 0, setInk: (v) => { INK = !!v; }, inkMat };
/* test hook for tools/qa/swing_check.js: pose a survivor at moments of a swing (with the corrected or the original arm keys) and give the right hand, head and wind-up moment */
window.ZH3D.feels = () => Object.keys(FEELS); window.ZH3D.townFeel = townFeel; window.ZH3D.feelStep = (s, dt) => feel(people.get(s), s, dt); window.ZH3D.feelNow = (s, k, at) => { const a = people.get(s); if (a) { a.fe = null; feelGo(a, k, at || null, 0, 9); } };   /* tools/qa/motion/feels.js */
window.ZH3D.swingSet = (orig) => { for (const v of Object.values((window.ZH_SWINGFIX && window.ZH_SWINGFIX.orig) || {})) v.tr.values.set(orig ? v.o : v.n); };
window.ZH3D.swingProbe = (s, clip, ts, orig) => {
  const fem = !!(s.id && MALE.v2 && FEMALE3D && isFemale(s)), key = fem ? 'f3' : 'm3', fx = window.ZH_SWINGFIX && window.ZH_SWINGFIX.orig || {}, sw = Object.entries(fx).filter(([k]) => k.startsWith(key + '|' + clip + '|')).map(([, v]) => v);
  for (const v of sw) v.tr.values.set(orig ? v.o : v.n);
  try {
    const a = fem ? newPerson(s) : new Actor(MALE, jobMaterial(s.job, 'neutral', s.id ? lookOf(s) : null), false, null); setClothing(a, s); setAccessory(a, s.eq && s.eq.acc); setHair(a, s); scene.remove(a.o); scene.remove(a.sh); a.setWeapon('bat');
    const up = sw.find((v) => v.tr.name.startsWith('upperarm')); let wind = 0, best = -1; if (up) for (let i = 0; i < up.tr.times.length; i++) { let ang = 0; for (let k = 0; k < 4; k++) ang = Math.max(ang, Math.abs(up.o[i * 4 + k] - up.n[i * 4 + k])); if (ang > best) { best = ang; wind = up.tr.times[i]; } }
    const B = {}; a.o.traverse((n) => { if (n.isBone) B[n.name] = n; }); const P = (n) => { const v = new THREE.Vector3(); B[n].getWorldPosition(v); return [v.x, v.y, v.z]; };
    a.play(clip, false, true); const out = { fem, wind, tracks: sw.length, pts: [] };
    for (const t of (ts || [wind])) { const tt = t < 0 ? wind : t; if (a.cur) a.cur.time = 0; a.mixer.update(0); if (a.cur) a.cur.time = tt; a.mixer.update(0); a.hands(); a.o.updateMatrixWorld(true); const hand = P('handR'), V = []; const wo = a.w && a.w.bat; if (wo) wo.traverse((n) => { if (n.isMesh && n.geometry && n.geometry.attributes.position) { const pa = n.geometry.attributes.position, st = Math.max(1, Math.floor(pa.count / 400)); for (let i = 0; i < pa.count; i += st) V.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(n.matrixWorld)); } });
      const far = (c) => V.reduce((m, v) => (v.distanceTo(c) > m.distanceTo(c) ? v : m), V[0] || c), hv = new THREE.Vector3(...hand), tip = V.length ? far(hv) : null, butt = tip ? far(tip) : null, hd = new THREE.Vector3(...P('head')), mid = tip && tip.clone().add(butt).multiplyScalar(.5), seg = tip ? new THREE.Line3(butt, tip).closestPointToPoint(hd, true, new THREE.Vector3()).distanceTo(hd) : null;
      out.pts.push({ t: tt, hand, head: P('head'), q: Array.from(B.upperarmR.quaternion.toArray()), bat: tip ? { tip: tip.distanceTo(hd), mid: mid.distanceTo(hd), seg, len: tip.distanceTo(butt) } : null }); }
    return out;
  } finally { for (const v of sw) v.tr.values.set(v.n); }
};
/* test hooks for tools/qa/shoulders_check.js and the before/after pictures: shoulderSet(true) puts the original chest / neck / upper-arm keys back (for actors built after the call), shoulderProbe poses a fresh survivor and gives joint positions */
window.ZH3D.shoulderSet = (orig) => { for (const v of Object.values((window.ZH_SHOULDERFIX && window.ZH_SHOULDERFIX.orig) || {})) { v.tr.times = orig ? v.t0 : v.t1; v.tr.values = orig ? v.v0 : v.v1; } };
window.ZH3D.shoulderProbe = (s, clip, n, orig, weapon) => {
  try {
    window.ZH3D.shoulderSet(orig);
    const fem = !!(s.id && MALE.v2 && FEMALE3D && isFemale(s)), a = fem ? newPerson(s) : new Actor(MALE, jobMaterial(s.job, 'neutral', s.id ? lookOf(s) : null), false, null); scene.remove(a.o); scene.remove(a.sh); if (weapon) a.setWeapon(weapon);
    const B = {}; a.o.traverse((x) => { if (x.isBone) B[x.name] = x; }); a.mixer.stopAllAction(); a.cur = null; a.name = ''; a.play(clip, false, true); a.cur.setEffectiveWeight(1); const dur = a.cur.getClip().duration, out = [], TS = Array.isArray(n) ? n : Array.from({ length: n }, (_, i) => dur * i / n);   /* n: how many evenly spaced moments of the clip, or a list of times */
    const P = (b, ref) => { const v = new THREE.Vector3(); B[b].getWorldPosition(v); if (ref) { const m = new THREE.Matrix4().copy(B[ref].matrixWorld).invert(); v.applyMatrix4(m); } else a.o.worldToLocal(v); return [v.x, v.y, v.z]; };
    for (const t of TS) { a.cur.time = 0; a.mixer.update(0); a.cur.time = t; a.mixer.update(0); a.hands(); a.o.updateMatrixWorld(true);
      const hq = new THREE.Quaternion(); B.head.getWorldQuaternion(hq);
      out.push({ t, uL: P('upperarmL'), uR: P('upperarmR'), hL: P('handL'), hR: P('handR'), neck: P('neck'), head: P('head'), hLc: P('handL', 'chest'), hRc: P('handR', 'chest'), hq: hq.toArray() }); }
    return { dur, rows: out };
  } finally { window.ZH3D.shoulderSet(false); }
};
inkButton();
(async () => {
  const base = 'assets/characters/ai3d_male/realtime/';
  if (CHAR_V2) { early('assets/characters/ai3d_v2/survivor_m3.glb'); early('assets/characters/ai3d_v2/survivor_f3.glb'); early('assets/characters/ai3d_v2/gear_weapons.glb'); for (const k of Object.keys(FOUNDER_HEAD)) wardLoad('h', k); ZFIRST.forEach((k) => zLoad(k)); } Object.values(BGLB).forEach(early);
  const [m, l, t] = await Promise.all([load(CHAR_V2 ? 'assets/characters/ai3d_v2/survivor_m3.glb' : base + 'male_mid.glb'), load(base + 'male_lite.glb'), load('assets/buildings/ai3d/medic/medical_tent_realtime.glb').catch(() => null)]);
  for (const src of [m, l]) { src.body = null; src.scene.traverse((o) => { if (o.isSkinnedMesh && o.name === 'body') src.body = o; }); if (!src.body) src.scene.traverse((o) => { if (o.isSkinnedMesh && !src.body) src.body = o; }); }
  m.bodyImage = m.body.material.map && m.body.material.map.image;
  toonScene(m.scene, null, CHAR_V2); toonScene(l.scene);
  MALE = m; LITE = l; MALE.body = m.body; MALE.bodyImage = m.bodyImage; MALE.v2 = CHAR_V2; MALE.m3 = CHAR_V2; if (CHAR_V2) MALE.stride = STRIDE.m3;
  /* 3D.126 the old survivor bases (survivor_v2, survivor_v2_f) and their zombie skins are no longer loaded: every zombie type has its own model */
  if (CHAR_V2) { try { const f = await load('assets/characters/ai3d_v2/survivor_f3.glb'); f.body = null; f.scene.traverse((o) => { if (o.isSkinnedMesh && o.name === 'body') f.body = o; }); if (!f.body) f.scene.traverse((o) => { if (o.isSkinnedMesh && !f.body) f.body = o; }); toonScene(f.scene, null, true); f.v2 = true; f.m3 = true; f.stride = STRIDE.f3; FEMALE3D = f; } catch (e) { console.warn('female model', e); FEMALE3D = ZFEMALE; } }   /* 3D.124 the owner's original female (rigged like the original male, with finger bones) */
  if (CHAR_V2) await applySwingFix([[MALE, 'm3'], [FEMALE3D, 'f3']]);   /* 3D.521 W319 (owner, 14 Dec: "B: out to the side"): the one-handed swing wind-up keeps the right arm out to the side, not folded behind the head */
  if (CHAR_V2) await applyShoulderFix([[MALE, 'm3'], [FEMALE3D, 'f3']]);   /* 3D.535: level shoulders (owner, 15 Dec) */
  if (CHAR_V2) { try { headLevel([[MALE, 'm3'], [FEMALE3D, 'f3']]); } catch (e) { console.warn('head level', e); } }
  if (CHAR_V2) { try { const gr = await load('assets/characters/ai3d_v2/gear_weapons.glb'); toonScene(gr.scene, null, true); fitGear(gr, [MALE, FEMALE3D]); } catch (e) { console.warn('gear models', e); } }   /* 3D.94 */
  if (CHAR_V2) for (const f of [fatWeapons, headUp]) try { f(); } catch (e) { console.warn('figures', e); }
  if (CHAR_V2) { for (const s of (G.S && G.S.sv) || []) if (s.hp > 0) personWait(s); await Promise.all(Object.values(WARD).map((e) => e.p)); }   /* the wardrobe: the four founders' heads, and what the town's people wear */
  const il = new THREE.ImageLoader();
  if (!CHAR_V2) await Promise.all(['angry', 'hurt', 'ko', 'happy'].map((e) => il.loadAsync(base + 'male_mid_face_' + e + '.png').then((img) => { FACE_OVL[e] = imgTex(img); }).catch(() => {})));
  if (CHAR_V2) await Promise.all(ZFIRST.map((k) => zLoad(k)));   /* 3D.126 the rest load on first sight */
  if (!CHAR_V2) LITE.zTex = (await Promise.all([0, 1, 2, 3].map((i) => il.loadAsync(base + 'male_lite_zombie_' + i + '.webp').then(imgTex).catch(() => null)))).filter(Boolean);
  if (t) { toonScene(t.scene); t.scene.traverse((o) => { if (o.isMesh) o.castShadow = true; }); tentScene = t.scene; }
  await Promise.all(Object.entries(BGLB).map(async ([k, url]) => { try { const r = await load(url); toonScene(r.scene); r.scene.traverse((o) => { if (o.isMesh) o.castShadow = true; }); const sz = new THREE.Box3().setFromObject(r.scene).getSize(new THREE.Vector3()); glbB[k] = { scene: r.scene, sx: sz.x, sz: sz.z }; } catch (e) { console.warn('building model', k, e); } }));
  bGroups.forEach((v) => scene.remove(v.g)); bGroups.clear();
  syncDoors(); ready = true; window.ZH3D.ready = true;
})().catch((e) => { console.error('3D load failed', e); window.ZH3D.failed = true; const b = document.getElementById('crash'); if (b) { b.style.display = 'block'; b.textContent = '3D: ' + e.message; } });

