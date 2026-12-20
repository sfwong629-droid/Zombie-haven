/* ---------------- W321 step 1 (owner, 15 Dec: "Yes, go"): the scene player for the slower opening (docs/project/45-STORY-OPENING-SLOWER.md).
   A scene is a row of CUTS: shots (where the camera goes, how long it takes) with lines {who, text} under them. The player plays it by
   itself: each line stays about 2.5 s + 45 ms a character; a tap hurries the line (never needed); letterbox bars, no HUD, the game paused
   (it reuses S.cut, which already does all three); Skip is always there. Two looks for a spoken line, to be chosen from pictures:
   A = a bubble over the speaker's head with the name above the words; B = a glass box at the bottom with the speaker's 3D face, name and
   the words typing in. ?cut=test plays the test scene at the Camp (?cutlook=A|B picks the look; ZHCUT.look('A') switches it while it plays).
   The opening of today (cutStart, 3D.102 / W313) is not touched: it is ported in a later step. ---------------- */
const CUTS = {
  /* shots: cam {x, y (tiles), z (times the opening's zoom), move (s to get there)}, pre (s of quiet before the first line), post (s after the last);
     lines: who = a founder's first name (Marcus, Amy, Lena, Ben). The words of this scene are placeholders to look at, not story. */
  test: { title: 'Scene player · test', hr: 19.2, spots: [[14.35, 14.05], [13.55, 14.45], [15.15, 14.35], [14.6, 14.9]],   /* where Marcus, Amy, Lena and Ben stand: on the open ground in front of the Camp's gate */
    shots: [
      { cam: { x: 14.4, y: 14.4, z: 2.3, move: 0 }, pre: 1.2, lines: [{ who: 'Marcus', text: 'Test line one. North fence is holding, for tonight.' }, { who: 'Amy', text: 'Test line two. Everyone is counted and everyone is here.' }] },
      { cam: { x: 14.2, y: 14.3, z: 3.2, move: 2.2 }, pre: .6, post: 1.2, lines: [{ who: 'Lena', text: 'Test line three. A long one, to see how a longer line wraps and how long it stays on the screen.' }, { who: 'Ben', text: 'Test line four.' }] },
    ] },
};
const CUT_BOY = { Marcus: 0, Amy: 1, Lena: 2, Ben: 3 };   /* the camp start's order */
let cutLook = 'A';   /* owner, 15 Dec: look A (a bubble over the head, the name above the words) is the only look the scenes use; B's code stays, unused (ZHCUT.look('B') still switches it for a picture) */
const cutRead = (t) => 2500 + 45 * t.length;   /* ms a line stays: about 2.5 s + 45 ms a character */
const sceneWho = (n) => { const crew = S.sv.slice(0, 4); return crew.find((q) => (q.name || '').split(' ')[0] === n) || crew[CUT_BOY[n]] || crew[0]; };
function playCut(id, o) {
  const D = CUTS[id]; if (!D || (S.cut && !(o && o.chain)) || S.sh) return false; o = o || {};
  const crew = S.sv.slice(0, 4), ev = [];
  const C = S.cut = { ph: 'scene', scene: id, t: 0, line: 0, lineT: 0, z0: cutZoom(), cam0: o.cam0 || { x: cam.x, y: cam.y, z: cam.z }, back: o.back || crew.map((q) => ({ w: { ...q.w }, mode: q.mode })), ev, last: 0, timer: 0, cur: null, hr: D.hr != null ? D.hr : null, then: o.then || null, after: o.after || null, props: null, walks: [], zw: [], zs: [] };
  if (D.setup) D.setup(C, crew);
  if (D.spots) crew.forEach((q, i) => { q.w = { x: D.spots[i][0], y: D.spots[i][1] }; q.pv = { ...q.w }; q.path = null; q.dest = null; q.moving = false; q.mode = 'cutIdle'; q.bark = null; });
  else crew.forEach((q) => { q.path = null; q.dest = null; q.moving = false; q.mode = 'cutIdle'; q.bark = null; q.pv = { ...q.w }; });
  const ctr = () => ({ x: crew.reduce((a, q) => a + q.w.x, 0) / crew.length, y: crew.reduce((a, q) => a + q.w.y, 0) / crew.length });
  const rc = (c) => { if (c.x !== 'crew') return c; const m = ctr(); return { ...c, x: m.x + (c.dx || 0), y: m.y + (c.dy || 0) }; };
  D.shots.forEach((sh) => { ev.push({ k: 'cam', cam: rc(sh.cam) }); (sh.do || []).forEach((fn) => ev.push({ k: 'do', fn })); ev.push({ k: 'wait', ms: (sh.pre != null ? sh.pre : .8) * 1000 }); sh.lines.forEach((l, i) => { if (i) ev.push({ k: 'wait', ms: 350 }); ev.push({ k: 'line', ...l }); }); ev.push({ k: 'wait', ms: (sh.post != null ? sh.post : .5) * 1000 }); });
  const c0 = rc(D.shots[0].cam); C.cx = c0.x; C.cy = c0.y; C.cz = C.z0 * c0.z; centerOn(C.cx, C.cy, C.cz);
  if (window.SND && !o.chain) SND.music(true, S.day);
  document.getElementById('app').classList.add('cutMode'); cutUi(true); sceneUi(D); return true;
}
function sceneUi(D) {
  const box = document.getElementById('cutBox'); if (!box) return;
  if (!document.getElementById('scCss')) { const st = document.createElement('style'); st.id = 'scCss'; st.textContent = `
#cutBox .scB{position:absolute;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));display:flex;gap:12px;align-items:center;min-height:98px;padding:10px 16px 10px 10px;border-radius:22px;background:rgba(16,22,28,.66);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);border:1px solid rgba(255,255,255,.22);box-shadow:0 8px 24px rgba(0,0,0,.3);color:#fff;font-family:Manrope,system-ui,sans-serif;transition:opacity .25s,transform .25s}
#cutBox .scB.off,#cutBox .scBub.off{opacity:0;transform:translateY(6px);pointer-events:none}#cutBox .scB .scFace{flex:0 0 78px;width:78px;height:78px;border-radius:18px;overflow:hidden;background:radial-gradient(circle at 50% 35%,#4a5a5e,#1d2628);border:1px solid rgba(255,255,255,.22)}#cutBox .scFace img{width:100%;height:100%;display:block;object-fit:cover}
#cutBox .scB .scNm{font:800 13px/1 Manrope,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#C6FF4D;margin-bottom:6px}#cutBox .scB .scNm i{font-style:normal;color:#C9D1D9;font-weight:700;letter-spacing:.04em;margin-left:6px}
#cutBox .scB .scTx{font:700 16px/1.35 Manrope,system-ui,sans-serif;color:#fff}#cutBox .scTx .h{visibility:hidden}#cutBox .scB .scTxt{flex:1;min-width:0}
#cutBox .scBub{position:absolute;width:max-content;max-width:min(240px,64vw);padding:8px 12px 9px;border-radius:16px;background:#fff;color:#1b2227;box-shadow:0 4px 14px rgba(0,0,0,.35);font-family:Manrope,system-ui,sans-serif;transform:translate(-50%,-100%);transition:opacity .25s;pointer-events:none}
#cutBox .scBub::after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:#fff}#cutBox .scBub b{display:block;font:800 11px/1 Manrope,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#3f7a12;margin-bottom:4px}#cutBox .scBub span{font:700 14px/1.3 Manrope,system-ui,sans-serif;display:block}
#cutBox .scBub.shout{background:#E5483A;color:#fff}#cutBox .scBub.shout::after{border-top-color:#E5483A}#cutBox .scBub.shout b{color:#ffe3de}#cutBox .scBub.nm{padding:3px 10px;border-radius:999px;background:rgba(13,10,7,.62);box-shadow:none;transform:translate(-50%,0)}#cutBox .scBub.nm::after{display:none}#cutBox .scBub.nm span{display:none}#cutBox .scBub.nm b{margin:0;color:#f3e6c8}\n#cutBox .scCh{position:absolute;left:18px;right:18px;bottom:calc(46px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px}#cutBox .scCh button{min-height:54px;border-radius:16px;border:2px solid #C6FF4D;background:rgba(16,22,28,.86);color:#fff;font:800 17px Manrope,system-ui,sans-serif;letter-spacing:.02em;box-shadow:0 6px 18px rgba(0,0,0,.4)}#cutBox .scCh button:first-child{background:#C6FF4D;color:#16200a}\n#cutBox .ttl.sc{opacity:.85}`; document.head.appendChild(st); }
  const t = box.querySelector('.ttl'); if (t) { t.textContent = D.title || ''; t.classList.add('sc'); } const sub = box.querySelector('#cutSub'); if (sub) sub.remove();
  if (!document.getElementById('scBub')) box.insertAdjacentHTML('beforeend', `<div class="scB off" id="scB"><div class="scFace"><img alt="" id="scImg"></div><div class="scTxt"><div class="scNm" id="scNm"></div><div class="scTx" id="scTx"></div></div></div><div class="scBub off" id="scBub"><b id="scBn"></b><span id="scBt"></span></div>`);
  if (!box.dataset.sc) { box.dataset.sc = 1; box.addEventListener('click', (e) => { if (e.target.closest('#cutSkip') || e.target.closest('.scCh')) return; const C = S.cut; if (C && !C.scene) { if (C.cur) C.lineT = Math.min(C.lineT, 20); return; } if (!C || !C.scene) return; if (C.cur && C.cur.k === 'line') { if (C.typed < C.cur.text.length) { C.typed = C.cur.text.length; C.timer = Math.min(C.timer, 900); } else C.timer = 0; } else C.timer = Math.min(C.timer, 0); }); }   /* a tap hurries the line; nobody has to tap */
  sceneLook();
}
function sceneLook() { const b = document.getElementById('scB'), u = document.getElementById('scBub'); if (!b || !u) return; b.style.display = cutLook === 'B' ? '' : 'none'; u.style.display = cutLook === 'A' ? '' : 'none'; sceneShow(); }
const sceneFace = (q) => { const z = window.ZH3D; if (!z || !z.snap) return ''; try { return z.snap(q, { key: 'scface', half: .2, W: 192, H: 192, yaw: -.25, elev: .08 }) || ''; } catch (e) { return ''; } };
function sceneShow() {   /* paint the current line in the look that is on */
  const C = S.cut, L = C && C.cur && C.cur.k === 'line' ? C.cur : null, b = document.getElementById('scB'), u = document.getElementById('scBub'); if (!b || !u) return;
  b.classList.toggle('off', !L); u.classList.toggle('off', !L); if (!L) return;
  const q = L.q || sceneWho(L.who), nm = L.q ? L.who : (q.name || L.who).split(' ')[0], n = Math.max(0, Math.min(L.text.length, Math.floor(C.typed || 0)));
  if (cutLook === 'B') { if (b.dataset.q !== String(q.id)) { b.dataset.q = q.id; document.getElementById('scImg').src = sceneFace(q); document.getElementById('scNm').innerHTML = `${esc(nm)}<i>${esc(q.job || '')}</i>`; }
    const html = `<span class="v">${esc(L.text.slice(0, n))}</span><span class="h">${esc(L.text.slice(n))}</span>`; const tx = document.getElementById('scTx'); if (tx.dataset.h !== html) { tx.dataset.h = html; tx.innerHTML = html; } }
  else { document.getElementById('scBn').textContent = nm; document.getElementById('scBt').textContent = meSub(L.text); u.classList.toggle('shout', !!L.shout); u.classList.toggle('nm', !L.text);
    let p = null; const nmOnly = !L.text; try { p = ZH3D.screenOf(q.w.x, q.w.y, nmOnly ? -.12 : 1.3); } catch (e) { /* not drawn yet */ } if (p) { const w = u.offsetWidth || 200, x = Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, p.x * innerWidth)); const hh = u.offsetHeight || 60, y = nmOnly ? Math.max(.11 * innerHeight + 8, Math.min(.85 * innerHeight - hh - 6, p.y * innerHeight + 2)) : Math.max(.11 * innerHeight + hh + 8, Math.min(.85 * innerHeight - 6, p.y * innerHeight)); u.style.left = Math.round(x) + 'px'; u.style.top = Math.round(y) + 'px'; }   /* inside the picture, between the letterbox bars */ }
}
function sceneTick() {
  const C = S.cut, now = performance.now(), dt = Math.min(120, C.last ? now - C.last : 16); C.last = now; C.t += dt;
  if (C.camTo) { C.camK = Math.min(1, C.camK + dt / 1000 / C.camTo.move); const k = C.camK * C.camK * (3 - 2 * C.camK), f = C.camFrom, o = C.camTo; C.cx = f.x + (o.x - f.x) * k; C.cy = f.y + (o.y - f.y) * k; C.cz = f.z + (o.z - f.z) * k; if (C.camK >= 1) C.camTo = null; centerOn(C.cx, C.cy, C.cz); }
  for (const w of C.walks) if (!w.done) { const r = stepToward(w.q, w.to, w.spd * dt / 16.67); w.q.pv = { ...w.q.w }; if (r) { w.done = true; w.q.moving = false; if (w.then) w.then(); } }   /* W321: who is walking where */
  for (const w of C.zw) if (!w.done && S.z.includes(w.z)) { const r = stepToward(w.z, w.to, w.spd * dt / 16.67); w.z.pv = { ...w.z.w }; w.z.mode = 'zchase'; w.z.target = null; if (r) { w.done = true; w.z.moving = false; } }
  if (C.ph === 'out') { if ((C.timer -= dt) <= 0) sceneEnd(false); return; }
  if (C.cur && C.cur.k === 'line') C.typed = Math.min(C.cur.text.length, (C.typed || 0) + dt * .034);   /* about 34 characters a second */
  if (C.cur && (C.timer -= dt) > 0) { if (C.cur.k === 'line') sceneShow(); return; }
  C.cur = C.ev.shift(); if (!C.cur) { C.ph = 'out'; C.timer = C.then ? 200 : 700; const bx = document.getElementById('cutBox'); if (bx && !C.then) bx.classList.add('out'); sceneShow(); return; }
  const e = C.cur;
  if (e.k === 'cam') { const m = e.cam.move || 0; C.timer = 0; if (m <= 0) { C.cx = e.cam.x; C.cy = e.cam.y; C.cz = C.z0 * e.cam.z; centerOn(C.cx, C.cy, C.cz); } else { C.camFrom = { x: C.cx, y: C.cy, z: C.cz }; C.camTo = { x: e.cam.x, y: e.cam.y, z: C.z0 * e.cam.z, move: m }; C.camK = 0; } }
  else if (e.k === 'wait') C.timer = e.ms; else if (e.k === 'line') { C.typed = 0; C.timer = e.hold || cutRead(e.text); if (e.text) SFX('click'); }
  else if (e.k === 'do') { C.timer = 0; try { e.fn(C); } catch (er) { console.warn('scene do', er); } }
  sceneShow();
}
function sceneEnd(skip) {
  const C = S.cut; if (!C || !C.scene) return; const crew = S.sv.slice(0, 4);
  if (skip && S.stageOpen) return openingToHello();   /* Skip in Acts 2 to 4: on to Hello */
  for (const w of C.zs || []) { const k = S.z.indexOf(w); if (k >= 0) S.z.splice(k, 1); }
  if (C.then && !skip) { const f = C.then; S.cut = null; f(C); return; }   /* the next act, without the bars going away */
  crew.forEach((q, i) => { const b = C.back[i]; if (b) { q.w = b.w; q.pv = { ...b.w }; } q.mode = 'free'; q.moving = false; q.path = null; q.dest = null; q.cutTag = null; });
  S.cut = null; cutUi(false); cam.x = C.cam0.x; cam.y = C.cam0.y; cam.z = C.cam0.z; clampCam(); updateZoomLabel(); if (window.SND) SND.music(false, S.day);
  if (!S.mission) beginMission(); ui(); if (C.after) C.after(skip);
}

/* ---------------- W321 the new opening (docs/project/45-STORY-OPENING-SLOWER.md; the words are section 8, approved 15 Dec) ----------------
   Act 1 is the phone (prologue, 27-test-pages-title-backups.js). The game then starts as a STAGE (S.stageOpen: it is never saved; zhNewOpts.opening):
   Act 2 the highway camp (a scene here), Act 3 the run (cutStart('run'), 25-field-notes.js: the bitten man, the choice, the truck), Act 4 the farm
   at sunrise (the same engine), then Hello (naming); Start reloads into the real game (opts.opened, opts.bitten) where the camp is raised and Day 1 begins.
   The camp and the fire pit are stand-ins drawn from boxes (js/render3d.js, syncOpening). Skip anywhere = Hello. */
const SC_C = { x: 31, y: 4.6 };   /* the stand-in camp, on the north-east highway */
const scPose = (who, mode, o) => { const q = sceneWho(who); q.mode = mode; q.moving = false; Object.assign(q, o || {}); return q; };
const scGo = (C, who, x, y, spd, then) => { const q = sceneWho(who); q.mode = 'cutIdle'; q.moving = true; C.walks = C.walks.filter((w) => w.q !== q); C.walks.push({ q, to: { x, y }, spd, then }); return q; };
function scHuman(C, x, y) { spawn(x, y, 'raider'); const z = S.z[S.z.length - 1]; z.w = { x, y }; z.pv = { x, y }; z.human = true; z.mode = 'cutIdle'; z.stateTicks = 0; z.siege = false; z.cut = true; z.target = null; z.hp = z.max = 30; C.zs.push(z); return z; }
function scWalkers(C, xs, y0) { return xs.map((x, k) => { spawn(x, y0 + (k % 3) * .55, 'walker'); const z = S.z[S.z.length - 1]; z.w = { x, y: y0 + (k % 3) * .55 }; z.pv = { ...z.w }; z.mode = 'zchase'; z.stateTicks = 0; z.siege = false; z.cut = true; z.target = null; C.zs.push(z); return z; }); }
const scBarrel = [[-.95, .75], [.95, .8], [-.9, -.55], [.95, -.45]];   /* where the four sit round the barrel: Marcus, Amy, Lena, Ben */
CUTS.camp = { title: 'The highway camp · a year later', hr: 4.7,
  setup(C) { C.props = { camp: { x: SC_C.x, y: SC_C.y } }; C.noMusic = 1; C.lift = .4; },
  spots: [[27.4, 8.6], [33.3, 6.5], [29.2, 6.9], [28.0, 5.7]],
  shots: [
    { cam: { x: 28, y: 6.2, z: 1.2, move: 0 }, pre: .3, post: .2, lines: [], do: [(C) => { scWalkers(C, [39.5, 39.9, 39.6], 3.6); C.zs.forEach((z) => { z.mode = 'cutIdle'; }); scPose('Amy', 'fix'); const st = scHuman(C, 34.3, 6.7); C.stranger = st; scPose('Ben', 'cutIdle'); scPose('Lena', 'gather', { gatherK: 'bin' }); }] },
    { cam: { x: 32, y: 6.2, z: 1.3, move: 10 }, pre: 8, post: 0, lines: [] },
    { cam: { x: 29.2, y: 8.6, z: 2.5, move: 2.4 }, pre: .5, post: .5, do: [(C) => { scGo(C, 'Marcus', 31.2, 8.7, .017, () => { scPose('Marcus', 'gather', { gatherK: 'wreck' }); }); }], lines: [{ who: 'Marcus', text: '', hold: 5400 }] },
    { cam: { x: 29.6, y: 6.6, z: 2.7, move: 2 }, pre: .3, post: .4, lines: [{ who: 'Lena', text: '', hold: 4800 }] },
    { cam: { x: 33.8, y: 6.4, z: 2.7, move: 2 }, pre: .3, post: .4, lines: [{ who: 'Amy', text: '', hold: 4800 }] },
    { cam: { x: 28.2, y: 5.5, z: 2.8, move: 2 }, pre: .3, post: .4, lines: [{ who: 'Ben', text: '', hold: 4800 }] },
    { cam: { x: 31, y: 5.0, z: 2.5, move: 2.4 }, pre: .4, post: 2.0, do: [(C) => { ['Marcus', 'Amy', 'Lena', 'Ben'].forEach((n, i) => scGo(C, n, SC_C.x + scBarrel[i][0], SC_C.y + .3 + scBarrel[i][1], .03, () => scPose(n, 'campfire'))); }],
      lines: [{ who: 'Lena', text: 'one tin short. i counted twice.' }, { who: 'Marcus', text: 'We stretch it. Eat slow.' }, { who: 'Ben', text: "When this is over, I'm planting something." }, { who: 'Lena', text: 'amy, do you miss your old job?' }, { who: 'Amy', text: 'Not one day. Eat something.' }] },
    { cam: { x: 31, y: 5.0, z: 2.3, move: 1.2 }, pre: .2, post: .3, do: [() => SFX('alarm')], lines: [] },
    { cam: { x: 31, y: 5.0, z: 2.3, move: 0 }, pre: 1.1, post: .2, do: [(C) => { ['Marcus', 'Amy', 'Lena', 'Ben'].forEach((n) => scPose(n, 'cutIdle')); }], lines: [{ who: 'Marcus', text: "That's the bell. Packs. Now.", shout: true, hold: 2800 }] },
    { cam: { x: 33.5, y: 5.2, z: 2.0, move: 2.5 }, pre: .2, post: 1.0, do: [(C) => { C.zs.forEach((z, k) => { if (z === C.stranger) return; z.cutK = k; C.zw.push({ z, to: { x: 36.4 + k * .75, y: 4.4 + (k % 3) * .55 }, spd: .03 }); }); const q = C.stranger; if (q) C.zw.push({ z: q, to: { x: 28, y: 9.5 }, spd: .02 }); SFX('groan'); ['Marcus', 'Amy', 'Lena', 'Ben'].forEach((n, i) => scGo(C, n, 33.2 + i * .55, Wd.HWY_Y + .5 + (i % 2 ? .95 : .15), .04)); }], lines: [{ who: 'Lena', text: "they're through the wire!", shout: true, hold: 2600 }] },
  ] };
CUTS.charger = { title: '', hr: null, shots: [{ cam: { x: 'crew', y: 0, z: 2.5, move: 0 }, pre: .9, post: 1.0, lines: [{ who: 'Ben', text: 'Uncle never threw anything out. Hand me your phone. It winds up.' }] }] };
CUTS.dusk = { title: 'Dusk', hr: null, shots: [
  { cam: { x: 'crew', y: 0, z: 2.4, move: 0 }, pre: .8, post: .3, lines: [{ who: 'Lena', text: 'who talks like that? ...i kind of like him.' }, { who: 'Marcus', text: "He's right about the dark. Walls up." }] },
  { cam: { x: 22, y: 5.4, z: 1.45, move: 3.2 }, pre: .2, post: 1.4, lines: [] }] };
CUTS.dawn = { title: 'Day 2 · 06:00', hr: null,
  setup(C, crew) { const h = world.buildings.find((b) => b.type === 'hq') || { x: 14, y: 17, w: 3, h: 3 }, px = h.x + h.w + 1.3, py = h.y + h.h * .5; C.props = { pit: { x: px, y: py, lit: 1 } };
    crew.forEach((q, i) => { const a = [3.6, 2.2, 5.2, .9][i]; q.w = { x: px + Math.cos(a) * 1.15, y: py + Math.sin(a) * 1.15 }; q.pv = { ...q.w }; }); C.pit = { x: px, y: py }; },
  shots: [{ cam: { x: 'crew', y: 0, z: 2.5, move: 0 }, pre: .6, post: 1.0, do: [() => ['Marcus', 'Amy', 'Lena', 'Ben'].forEach((n) => scPose(n, 'campfire'))],
    lines: [{ who: 'Marcus', text: 'Still standing. Good.' }, { who: 'Lena', text: "i hate mornings. this one's ok." }, { who: 'Amy', text: 'Everyone breathing. Count again anyway.' }, { who: 'Ben', text: "Kettle's on. No hurry." }] }] };
/* the stage: Act 2 begins, and each act hands over to the next */
function openingStart() {
  S.stageOpen = 1; S.hour = 23; const crew = S.sv.slice(0, 4);
  const hi = world.buildings.findIndex((b) => b.type === 'hq'); if (hi >= 0) { S.stageHq = world.buildings.splice(hi, 1)[0]; Wd.bump(world); }
  playCut('camp', { then: () => cutStart('run') });
}
function openingToHello() {   /* Skip, or Act 4's last line: clean the stage, show Hello over the paused view; Start reloads into the real game */
  const C = S.cut; for (const z of S.z.slice()) if (z.cut) { const k = S.z.indexOf(z); if (k >= 0) S.z.splice(k, 1); }
  if (C && C.bm) { const k = S.z.indexOf(C.bm); if (k >= 0) S.z.splice(k, 1); }
  S.cut = { ph: 'hello', t: 0, z0: cutZoom(), props: null }; cutUi(false); document.getElementById('app').classList.add('cutMode'); if (window.SND) SND.music(false, 1);
  helloSetup(SLOT - 1);
}
/* the choice of Act 3: two buttons in the game's style; after 10 s of no answer, Keep running (the run goes on) */
function cutChoice(cb) {
  const box = document.getElementById('cutBox'); if (!box) { cb('keep'); return; } let done = false; const el = document.createElement('div'); el.className = 'scCh'; el.id = 'scCh';
  el.innerHTML = '<button data-k="keep">Keep running</button><button data-k="help">Help him</button>'; box.appendChild(el);
  const pick = (k) => { if (done) return; done = true; clearTimeout(t); el.remove(); cb(k); }; el.querySelectorAll('button').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); pick(b.dataset.k); }; }); const t = setTimeout(() => pick('keep'), 40000); return pick;
}
/* Day 1's scenes: only in a safe moment (nobody of the dead near the four, no card open); once each; only in a town that started through Hello (S.sc2) */
function scSafe() { if (S.cut || S.sh || S.trip && S.trip.enc || cardOpen() || modalOpen) return false; if (typeof radioOn !== 'undefined' && radioOn) return false; const crew = S.sv.slice(0, 4); return !S.z.some((z) => z.hp > 0 && !z.zoo && crew.some((q) => dist(q.w, z.w) < 12)); }
function scDay1Tick() {
  const D = S.sc2; if (!D || S.cut) return;
  if (!D.dusk && S.day === 1 && S.hour >= 19 && S.hour < 24 && (S.hour > 19 || tick % 1000 > 300) && scSafe()) { D.dusk = 1; playCut('dusk', { after: (sk) => hvDusk(!sk) }); }   /* overnight bug hunt, 20 Dec: the chat's echo of Moth's first call (22-STORY-TEXTS 3.15) was never sent: hvDusk had no caller */
  else if (!D.dusk && S.day >= 2) D.dusk = 1;
}
function scAfterHello() { const D = S.sc2; if (D && !D.charger) { D.charger = 1; setTimeout(() => { if (!S.cut) playCut('charger', { after: () => hvOpen(true) }); }, 600);   /* 16 Dec: then the chat opens with Ben handing the phone back (W322) */ } }
function scDawn(again) {   /* the first 06:00: the four by the fire, one line each, then "You made it" (morningCard) */
  const D = S.sc2; if (!D || D.dawn || S.day < 2 || S.day > 3 || !scSafe()) return false; D.dawn = 1; return playCut('dawn', { after: again }) ;
}
window.ZHCUT = { len: (id) => { const D = CUTS[id]; let ms = 0; D.shots.forEach((sh) => { ms += (sh.pre != null ? sh.pre : .8) * 1000; sh.lines.forEach((l, i) => { if (i) ms += 350; ms += l.hold || cutRead(l.text); }); ms += (sh.post != null ? sh.post : .5) * 1000; }); return ms / 1000; }, play: (id) => playCut(id || 'test'), look: (v) => { if (v === 'A' || v === 'B') { cutLook = v; sceneLook(); } return cutLook; }, state: () => S.cut && S.cut.scene ? { scene: S.cut.scene, ph: S.cut.ph, ev: S.cut.ev.length, cur: S.cut.cur, typed: S.cut.typed } : null, hurry: () => { const C = S.cut; if (C && C.scene) C.timer = 0; }, CUTS };
