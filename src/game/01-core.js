/* Zombie Haven V2.6 — game (single IIFE; built from tools/parts/p1..p3 by tools/build_game.sh). */
(function () {
'use strict';
if (window.ZH_STICK || window.ZH_HOOK) for (const n of ['localStorage', 'sessionStorage']) {   /* the leader test's page keeps nothing: what the game stores is held in memory while the page is open. A phone can forget a page's storage between two loads, and the test then opened the normal game */
  const M = new Map(n === 'localStorage' ? [['zhSlot', '3']] : []);
  Object.defineProperty(window, n, { configurable: true, value: { getItem: (k) => M.get(String(k)) ?? null, setItem: (k, v) => { M.set(String(k), String(v)); }, removeItem: (k) => { M.delete(String(k)); } } });
} else if (window.ZH_TRUCK || window.ZH_LEAD) for (const n of ['localStorage', 'sessionStorage']) {   /* a playable test's own page keeps everything under names of its own: it can never touch a town saved by the real game at the same address */
  let R = null; try { R = window[n]; } catch (e) { /* storage blocked */ } const P = 'gunTruckTest:', bar = () => { if (!R) throw new Error('storage blocked'); return R; };
  Object.defineProperty(window, n, { configurable: true, value: { getItem: (k) => bar().getItem(P + k), setItem: (k, v) => bar().setItem(P + k, v), removeItem: (k) => bar().removeItem(P + k) } });
}
const Iso = window.ZHIso, Wd = window.ZHWorld;
const hearAt = (w) => { const p = S.sh && S.sh.view ? window.ZH3D && ZH3D.shProject && ZH3D.shProject(w.x, w.y, .6) : project(w.x, w.y); if (!p) return { pan: 0, d: 0 }; const x = p.x / VW - .5, y = p.y / VH - .5; return { pan: x * .9, d: 2 * Math.max(Math.abs(x), Math.abs(y)) }; };   /* where on the screen something is heard. d: 1 at the edge of the view, 2 half a screen outside it */
const SFX = (n, w) => { if (!window.SND) return; if (!w) { SND.play(n, 0, 0); return; } const h = hearAt(w); SND.play(n, h.pan, Math.max(0, Math.min(1, (h.d - .7) / .7))); };   /* w: where in the world it happens: heard from that side, and softer further off. V2.21 sound (js/sound.js) */
const VERSION = '2.57.0', BUILD_TAG = '3D.749', PREV_KEY = 'zombieHavenV25', OLD_KEY = 'zombieHavenV2';
const medkits = () => Math.floor((S.meds || 0) + 1e-6);   /* 3D.472 bug B37: medicine is spent in quarters and tenths, so a float speck stayed ("Medkit 1.2434497875801753e-14") and the button offered a kit that wasn't there. The bars show and use whole medkits only */
/* V2.40 save slots: slot 1 keeps the old key, so existing towns carry over */
const SLOT_KEYS = ['zombieHavenR1', 'zombieHavenR1_s2', 'zombieHavenR1_s3']   /* V3D.22 resources: fresh saves (old towns are not converted) */, QS = new URLSearchParams(window.ZH_STICK || window.ZH_HOOK ? '3d=1' : location.search);
let SLOT = 1, SLOT_UNREAD = false; try { let k = null; try { k = sessionStorage.getItem('zhSlot'); } catch (e) { /* this browser keeps nothing per tab */ } SLOT = Math.min(3, Math.max(1, +(k || localStorage.getItem('zhSlot')) || 1)); } catch (e) { SLOT_UNREAD = true; /* storage blocked: which town was open is not known */ }   /* 3D.484 bug B51: this tab's own town first (sessionStorage is per tab and survives a reload); with two tabs open, reloading one opened the other's town, the last one saved */
let titleOn = false, SAVE_KEY = SLOT_KEYS[SLOT - 1];   /* 25 Dec: both change once, when the title's page becomes the opening (stageHere, 27-test-pages-title-backups.js) */ const SKIP_TITLE = !!window.ZH_STICK || !!window.ZH_HOOK || ['test', 's', 'play', 'tune', 'zoo', 'gear', 'svt', 'cut', 'bld', 'shlab'].some((k) => QS.has(k)), GEAR = QS.has('gear'), SVT = QS.has('svt'), BLD = QS.has('bld'), SHLAB = QS.has('shlab') || !!window.ZH_SHLAB, ZOO = QS.has('zoo') || GEAR || SVT || BLD || QS.has('shlab');   /* 3D.580 ?shlab = Stronghold test (owner, 19 Dec: "do a stronghold test app... I don't want to mix it into the actual game"): the new stronghold play lives only there */   /* ?bld = Building test (owner, 18 Dec) */   /* 3D.190 ?svt = Survivor test */   /* 3D.151 ?gear = gear test page (never saves, like ?zoo) */   /* 3D.32 ?zoo = zombie test page (never saves) */
/* V2.42 save safety: a day backup per slot (<key>_bak), a copy of a save that would not load (<key>_bad), a session id so a second tab on the same slot is noticed */
const BAK = (k) => k + '_bak', BAD = (k) => k + '_bad', SID = Math.random().toString(36).slice(2, 10);
let saveBlocked = '', saveErr = '', loadedFrom = '';
const G3D = true; window.ZH_3D = true;   /* 3D.129 the game is 3D only: the 2D renderer and its preview switches (?3d, ?hd, ?c64) are gone */

const BASE_TW = 80, BASE_TH = BASE_TW * Iso.RATIO;          // ONE projection for terrain, roads, buildings, units
const OFF = Wd.OFF, SH = ([x, y]) => [x + OFF, y + OFF];   /* 3D.101: the map grew by OFF tiles west and north; old spot tables are shifted */
const COLS = Wd.COLS, ROWS = Wd.ROWS, DEFS = Wd.DEFS, STAFF_JOBS = Wd.STAFF_JOBS;
/* V2.53: the C64 standard also has a 10% bigger map grid: tiles 106 x 53 art px (V7: 96 x 48), every pixel the same size.
   Buildings and walls are drawn for it (assets/buildings|map/t106, tools/art/templates); older 96-px building art stands smaller on its plot until redrawn. */
const TILE_PX = (96);
const CHAR_H = ((52 * 1.3 / 2.4)) / TILE_PX;   /* V2.52: taller people in the C64 preview (labels, bars and tap areas follow) */   // = 30 art px on the 42-px tile grid: characters and map share one pixel size                                         // character content height in tile-widths (chibi, tunable)
const $ = (id) => document.getElementById(id);
const cv = $('game'), ctx = cv.getContext('2d'), worldEl = $('world');
let VW = 390, VH = 600, DPR = 1, tick = 0, simSpeed = 1, debug = false;

const SOUND_ERR = /audio|AbortError|NotAllowedError|InvalidStateError|play\(\)|AudioContext/i;   /* V3D.13: sound hiccups (iOS refusing the audio device) are never game errors */
function crashBanner(t) { const b = $('crash'); b.style.display = 'block'; b.textContent = t; b.onclick = () => { b.style.display = 'none'; }; clearTimeout(crashBanner.t); crashBanner.t = setTimeout(() => { b.style.display = 'none'; }, 8000); }
window.addEventListener('error', (e) => { if (SOUND_ERR.test(String(e.message || ''))) { e.preventDefault(); return; } crashBanner('GAME ERROR: ' + e.message + ' @ ' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
window.addEventListener('unhandledrejection', (e) => { const m = String(e.reason && e.reason.message || e.reason || ''), n = String(e.reason && e.reason.name || ''); if (SOUND_ERR.test(m) || SOUND_ERR.test(n)) { e.preventDefault(); return; }
  crashBanner('GAME ERROR: ' + m); });

/* ---------------- assets ---------------- */
const IMG = {};   // SPR[type] = {img,w,h,ax,ay,grid,tileW}

    /* V2.30 map art (tools/chars/mapart.py) */

function loadImg(key, src) { return new Promise((res) => { const im = new Image(); im.onload = () => res(); im.onerror = () => { console.warn('missing asset', src); res(); }; im.src = src + '?v=' + VERSION; IMG[key] = im; }); }
const okImg = (im) => im && im.complete && im.naturalWidth > 0;

const pixelCache = new Map(); const PIXSTAT = { miss: 0, px: 0 }; let pixelBytes = 0; const PIX_BUDGET = 120e6;   /* bytes of pre-scaled bitmaps kept */
/* V2.49: the pre-scale factor is capped at 4×, so zooming far in no longer builds huge cached bitmaps (Safari limits canvas memory to about 384 MB);
   past the cap the art is drawn with nearest-neighbour scaling, which keeps pixels sharp. */
const PXM_CAP = 4, pxm = (want) => Math.min(PXM_CAP, Math.max(1, Math.ceil(want - .02)));
function pixelUp(key, img, m) {   // whole-number nearest-neighbour enlargement of a pixel-art sheet, cached per factor
  const k = key + '#' + m; let c = pixelCache.get(k); if (c) { pixelCache.delete(k); pixelCache.set(k, c); return c; }
  PIXSTAT.miss++; PIXSTAT.px += img.width * m * img.height * m;
  c = document.createElement('canvas'); c.width = img.width * m; c.height = img.height * m; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, 0, 0, c.width, c.height);
  pixelBytes += c.width * c.height * 4; while (pixelCache.size > 48 || (pixelBytes > PIX_BUDGET && pixelCache.size > 8)) { const k0 = pixelCache.keys().next().value, o = pixelCache.get(k0); pixelBytes -= o.width * o.height * 4; pixelCache.delete(k0); }   /* V2.49: also a memory budget */   /* V2.18: drop the oldest instead of wiping everything (a late-game town needs more than 24 sheets, so it rebuilt them every frame) */
  pixelCache.set(k, c); return c;
}

async function loadAll() {   /* 3D.129 only what the 3D game shows on its menus: character looks and item icons (chars.js) and the menu icon sheet */
  const jobs = []; window.ZH_VERSION = VERSION; document.title = 'Best Before V' + VERSION; if (window.ZHChars) jobs.push(ZHChars.load());
  jobs.push(loadImg('uiIcons', 'assets/ui/icons.png'), (async () => { try { UIM = await (await fetch('assets/ui/icons.json?v=' + VERSION)).json(); } catch (e) { UIM = null; } })());
  await Promise.all(jobs);
}

/* ---------------- state ---------------- */
const world = Wd.createWorld();
/* 3D.299 (Balance chat, overnight; W183 first-30-minute fix 5): the first boss night is game day 4 at 21:00, about minute 24 of open play from day 1 at 08:00
   (17 s a game hour); it was day 6, about minute 38. It stays small: the level's horde (16 at level 1, 24 at level 2) and the era-1 gentle boss. */
const FIRST_BOSS_DAY = 4;
const S = { lvl: 1, lvStep: 0, lvUp: null, banners: [], diff: 'normal', start: 'camp', legacy: {}, finale: null, won: null, posts: [], kids: [], guide: 0, log: [], expCount: 0, pets: [], nextTrader: 2, incidents: 0, inv: {}, rp: 0, res: {}, terr: 0, nextRaid: 4.5, nextBoss: FIRST_BOSS_DAY, produced: 0, food: 14, water: 14, mat: 30, alert: 0, sealed: false, retreat: 35, fallen: [], spare: [], ren: 0, rank: 1, threat: 1, day: 1, hour: 8, kills: 0, stage: 0, sv: [], z: [], spawnClock: 0, eventClock: 0, arrivalClock: 0, requests: [], builtCount: 0, mission: null, missionStart: { kills: 0, produced: 0, built: 0 }, lastSave: 0, seq: 0 };
const floats = [];
/* W310 fewer numbers in a crowd: a hit number over a zombie only from the selected fighter or on a boss/Alpha; hits on the same one within 0.5 s add up; at most 12 hit numbers on screen */
const capHitNums = () => { let n = 0; for (const f of floats) if (f.num) n++; while (n-- > 12) floats.splice(floats.findIndex((f) => f.num), 1); };
function zNum(z, s, dmg, pre, col, a) {
  const big = z.type === 'boss' || z.type === 'alpha', sel = s && selected && selected.kind === 'unit' && selected.ref === s; if (!big && !sel) return;
  const o = z._nf; if (o && floats.includes(o) && o.a > a - 30 && o.pre === pre) { o.n += dmg; o.t = pre + '-' + o.n; return; }
  const f = { w: { ...z.w }, t: pre + '-' + dmg, col, a, n: dmg, pre, num: 1 }; z._nf = f; floats.push(f); capHitNums(); }
function wallNum(b, dmg) { const o = b._nf; if (o && floats.includes(o) && o.a > 15) { o.n += dmg; o.t = '-' + o.n; return; }
  const f = { w: { x: b.x + b.w / 2 + (rnd() - .5) * .6, y: b.y + b.h / 2 }, t: '-' + dmg, col: '#ffb27a', a: 45, n: dmg, num: 1 }; b._nf = f; floats.push(f); capHitNums(); }
/* the same rule for walls (owner, 26 Dec: "I see a lot of number popping up"): every blow on a wall piece used to show a number of its own. Now blows on pieces close together
   add up, and each stretch of wall on screen shows its total at most once every WALL_NUM.every ticks, the one that has waited longest first. Check: tools/qa/wall_numbers_check.js */
const WALL_NUM = { every: 120, near: 3, max: 3 }; let wallSums = [];
function edgeNum(e, dmg) {
  const m = wc(e), c = project(m.x, m.y); if (c.x < 0 || c.y < 0 || c.x > VW || c.y > VH) return;   /* nobody sees it */
  wallSums = wallSums.filter((q) => q.hit <= tick && tick - q.hit < 600); let g = wallSums.find((q) => Math.hypot(q.x - m.x, q.y - m.y) < WALL_NUM.near); if (!g) wallSums.push(g = { x: m.x, y: m.y, n: 0, t: tick, at: 0 });   /* t: since when it waits; hit: the last blow */
  g.hit = tick; g.n += dmg; if (tick < g.at || g.n < 1 || floats.filter((f) => f.wall).length >= WALL_NUM.max || wallSums.some((q) => q !== g && q.n >= 1 && q.at <= tick && q.t < g.t && tick - q.hit < 90)) return;
  floats.push({ w: m, t: '-' + Math.round(g.n), col: '#ffb27a', a: 45, num: 1, wall: 1 }); capHitNums(); g.n = 0; g.t = tick; g.at = tick + WALL_NUM.every; }
let sel = null;            // active build tool: {kind:'building',type} | {kind:'road'}
let preview = null;        // {x,y,w,h,type,ok,why}
let selected = null;       // {kind:'building'|'unit', ref}

/* ---------------- camera / projection (single transform) ---------------- */
const cam = { x: 0, y: 0, z: 0.85 };
const ORIGIN_Y = 14;
function project(wx, wy) { return { x: VW / 2 + cam.x + (wx - wy) * BASE_TW / 2 * cam.z, y: ORIGIN_Y + cam.y + (wx + wy) * BASE_TH / 2 * cam.z }; }
function unproject(px, py) { const a = (px - VW / 2 - cam.x) / (BASE_TW / 2 * cam.z), b = (py - ORIGIN_Y - cam.y) / (BASE_TH / 2 * cam.z); return { x: (a + b) / 2, y: (b - a) / 2 }; }
const TWs = () => BASE_TW * cam.z;
const NEAR_Z = 4.2, tapTW = () => BASE_TW * Math.min(cam.z, NEAR_Z);   /* 27 Dec: the player may zoom in to 6; past 4.2 a person's tap area stops growing (it left no ground to tap), and a jump to a place steps back to 4.2 (a full screen hides less of what it shows) */
function clampCam() {
  const z = cam.z, left = (0 - ROWS) * BASE_TW / 2 * z, right = COLS * BASE_TW / 2 * z, bottom = (COLS + ROWS) * BASE_TH / 2 * z;
  const minX = VW * 0.28 - right, maxX = VW * 0.72 - left; cam.x = Math.max(minX, Math.min(maxX, cam.x));
  const minY = VH * 0.35 - bottom, maxY = VH * 0.55; cam.y = Math.max(minY, Math.min(maxY, cam.y));
}
function centerOn(wx, wy, z) { cam.z = z || Math.min(cam.z, NEAR_Z); const p = { x: (wx - wy) * BASE_TW / 2 * cam.z, y: (wx + wy) * BASE_TH / 2 * cam.z }; cam.x = -p.x; cam.y = VH * 0.46 - ORIGIN_Y - p.y; clampCam(); updateZoomLabel(); }
function updateZoomLabel() { $('zv').textContent = Math.round(cam.z * 100) + '%'; }
function resize() {
  const r = worldEl.getBoundingClientRect(); DPR = Math.min(window.devicePixelRatio || 1, 2); VW = Math.max(50, r.width); VH = Math.max(50, r.height);
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR); ctx.setTransform(DPR, 0, 0, DPR, 0, 0); clampCam();
}
/* 3D.159 owner (UI check): one size rule for the whole HUD. Everything on top of the map is drawn at --u times its phone size, worked out from
   the game's phone-shaped column: 390 px wide is 1, a small phone shrinks a little, a tablet or a computer window grows a little (0.85 .. 1.2). A phone on its side gets
   the compact layout (html.shortScr) instead of shrinking further. */
/* Where a spot in the 3D town is on the page, in pixels. The town is a column in the middle on a PC, so its own box counts, not the window. null = outside the town's view. */
function townXY(x, y, h) { const r = worldEl.getBoundingClientRect(), q = ZH3D.screenOf(x, y, h); if (q.x < 0 || q.x > 1 || q.y < 0 || q.y > 1) return null; return { x: r.left + q.x * r.width, y: r.top + q.y * r.height }; }
let UI_U = 1;
function uiScale() {
  const a = typeof document !== 'undefined' && document.getElementById('app'); if (!a) return; const r = a.getBoundingClientRect(); if (!r.width || !r.height) return;
  UI_U = Math.round(Math.max(.85, Math.min(1.2, r.width / 390, r.height / 700)) * 100) / 100;   /* never below .85: buttons stay at least 44 px */
  document.documentElement.style.setProperty('--u', UI_U); document.documentElement.classList.toggle('shortScr', r.height < 560);   /* a phone on its side */
}
uiScale();
window.addEventListener('resize', () => { uiScale(); resize(); barFit(); layoutTop(); });
if (typeof ResizeObserver !== 'undefined' && document.getElementById('app')) new ResizeObserver(() => { const u = UI_U; uiScale(); if (u !== UI_U) { barFit(); layoutTop(); } }).observe(document.getElementById('app'));   /* the column can change size after the window's resize event (address bar, rotation) */

/* ---------------- ground layer: true pixel art, one art pixel = one character pixel (docs/ART_STANDARD.md) ----------------
   Tile = APX x APY art px (42 x 28, the 2:3 projection). Grass and roads are generated pixel by pixel into one native-size
   canvas, rebuilt whenever the world changes, then drawn with the same sharp-bilinear scaling as the sprites. */
const APX = TILE_PX;   // tile size in art px; x of tile (0,0)'s north corner
const hash2 = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const GRASS = ['#3a4d2c', '#425832', '#4b6437', '#546f3c', '#607b44'].map(hex), DIRT = ['#4a3f30', '#55483a', '#605140', '#3e352a'].map(hex), GRASS_OUT = ['#262e22', '#2b3526', '#313c2a', '#37432e', '#3e4b33'].map(hex);   /* V2.25: darker, muted */
const PEBBLE = hex('#8a8476'), FLOWER_Y = hex('#e7d77a'), FLOWER_P = hex('#d8a8d0');
const ROADC = { base: hex('#6a5a45'), dark: hex('#5d4f3c'), light: hex('#76654e'), curb: hex('#4a3f31'), lip: hex('#7c6b53'), dash: hex('#6a5a45') };   /* V2.25: packed-dirt roads */
/* V2.50 HD ground (?hd=1): the same generator at 2 art px per V7 px (GR = 2), split into 4 x 4 chunks so no canvas passes
   iPhone Safari's 16.7-Mpx limit, and a road change only regenerates the chunks around it. V7 keeps one chunk. */

let groundChunks = null;

function tilePath(x, y, grow = 0) { const n = project(x, y), e = project(x + 1, y), s = project(x + 1, y + 1), w = project(x, y + 1); ctx.beginPath(); ctx.moveTo(n.x, n.y - grow); ctx.lineTo(e.x + grow, e.y); ctx.lineTo(s.x, s.y + grow); ctx.lineTo(w.x - grow, w.y); ctx.closePath(); }
function diamond(x, y, fill, edge) { tilePath(x, y); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = Math.max(1, cam.z); ctx.stroke(); } }

/* ---------------- roads (procedural, exact tile diamonds; arms follow neighbours) ---------------- */

