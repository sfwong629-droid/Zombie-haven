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
let cutLook = (/^[?&]?.*cutlook=([AB])/i.exec(location.search) || [])[1] || 'B'; cutLook = cutLook.toUpperCase();
const cutRead = (t) => 2500 + 45 * t.length;   /* ms a line stays: about 2.5 s + 45 ms a character */
const sceneWho = (n) => { const crew = S.sv.slice(0, 4); return crew.find((q) => (q.name || '').split(' ')[0] === n) || crew[CUT_BOY[n]] || crew[0]; };
function playCut(id) {
  const D = CUTS[id]; if (!D || S.cut || S.sh) return false;
  const crew = S.sv.slice(0, 4), ev = [];
  const C = S.cut = { ph: 'scene', scene: id, t: 0, line: 0, lineT: 0, z0: cutZoom(), cam0: { x: cam.x, y: cam.y, z: cam.z }, back: crew.map((q) => ({ w: { ...q.w }, mode: q.mode })), ev, last: 0, timer: 0, cur: null, hr: D.hr != null ? D.hr : null };
  if (D.spots) crew.forEach((q, i) => { q.w = { x: D.spots[i][0], y: D.spots[i][1] }; q.pv = { ...q.w }; q.path = null; q.dest = null; q.moving = false; q.mode = 'cutIdle'; q.bark = null; });
  D.shots.forEach((sh) => { ev.push({ k: 'cam', cam: sh.cam }); ev.push({ k: 'wait', ms: (sh.pre != null ? sh.pre : .8) * 1000 }); sh.lines.forEach((l, i) => { if (i) ev.push({ k: 'wait', ms: 350 }); ev.push({ k: 'line', who: l.who, text: l.text }); }); ev.push({ k: 'wait', ms: (sh.post != null ? sh.post : .5) * 1000 }); });
  C.cx = D.shots[0].cam.x; C.cy = D.shots[0].cam.y; C.cz = C.z0 * D.shots[0].cam.z; centerOn(C.cx, C.cy, C.cz);
  if (window.SND) SND.music(true, S.day);
  document.getElementById('app').classList.add('cutMode'); cutUi(true); sceneUi(D); return true;
}
function sceneUi(D) {
  const box = document.getElementById('cutBox'); if (!box) return;
  if (!document.getElementById('scCss')) { const st = document.createElement('style'); st.id = 'scCss'; st.textContent = `
#cutBox .scB{position:absolute;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));display:flex;gap:12px;align-items:center;min-height:98px;padding:10px 16px 10px 10px;border-radius:22px;background:rgba(16,22,28,.66);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);border:1px solid rgba(255,255,255,.22);box-shadow:0 8px 24px rgba(0,0,0,.3);color:#fff;font-family:Manrope,system-ui,sans-serif;transition:opacity .25s,transform .25s}
#cutBox .scB.off,#cutBox .scBub.off{opacity:0;transform:translateY(6px);pointer-events:none}#cutBox .scB .scFace{flex:0 0 78px;width:78px;height:78px;border-radius:18px;overflow:hidden;background:radial-gradient(circle at 50% 35%,#4a5a5e,#1d2628);border:1px solid rgba(255,255,255,.22)}#cutBox .scFace img{width:100%;height:100%;display:block;object-fit:cover}
#cutBox .scB .scNm{font:800 13px/1 Manrope,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#C6FF4D;margin-bottom:6px}#cutBox .scB .scNm i{font-style:normal;color:#C9D1D9;font-weight:700;letter-spacing:.04em;margin-left:6px}
#cutBox .scB .scTx{font:700 16px/1.35 Manrope,system-ui,sans-serif;color:#fff}#cutBox .scTx .h{visibility:hidden}#cutBox .scB .scTxt{flex:1;min-width:0}
#cutBox .scBub{position:absolute;max-width:min(240px,64vw);padding:8px 12px 9px;border-radius:16px;background:#fff;color:#1b2227;box-shadow:0 4px 14px rgba(0,0,0,.35);font-family:Manrope,system-ui,sans-serif;transform:translate(-50%,-100%);transition:opacity .25s;pointer-events:none}
#cutBox .scBub::after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:#fff}#cutBox .scBub b{display:block;font:800 11px/1 Manrope,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#3f7a12;margin-bottom:4px}#cutBox .scBub span{font:700 14px/1.3 Manrope,system-ui,sans-serif;display:block}
#cutBox .ttl.sc{opacity:.85}`; document.head.appendChild(st); }
  const t = box.querySelector('.ttl'); if (t) { t.textContent = D.title || ''; t.classList.add('sc'); } const sub = box.querySelector('#cutSub'); if (sub) sub.remove();
  box.insertAdjacentHTML('beforeend', `<div class="scB off" id="scB"><div class="scFace"><img alt="" id="scImg"></div><div class="scTxt"><div class="scNm" id="scNm"></div><div class="scTx" id="scTx"></div></div></div><div class="scBub off" id="scBub"><b id="scBn"></b><span id="scBt"></span></div>`);
  box.addEventListener('click', (e) => { if (e.target.closest('#cutSkip')) return; const C = S.cut; if (!C || !C.scene) return; if (C.cur && C.cur.k === 'line') { if (C.typed < C.cur.text.length) { C.typed = C.cur.text.length; C.timer = Math.min(C.timer, 900); } else C.timer = 0; } else C.timer = Math.min(C.timer, 0); });   /* a tap hurries the line; nobody has to tap */
  sceneLook();
}
function sceneLook() { const b = document.getElementById('scB'), u = document.getElementById('scBub'); if (!b || !u) return; b.style.display = cutLook === 'B' ? '' : 'none'; u.style.display = cutLook === 'A' ? '' : 'none'; sceneShow(); }
const sceneFace = (q) => { const z = window.ZH3D; if (!z || !z.snap) return ''; try { return z.snap(q, { key: 'scface', half: .2, W: 192, H: 192, yaw: -.25, elev: .08 }) || ''; } catch (e) { return ''; } };
function sceneShow() {   /* paint the current line in the look that is on */
  const C = S.cut, L = C && C.cur && C.cur.k === 'line' ? C.cur : null, b = document.getElementById('scB'), u = document.getElementById('scBub'); if (!b || !u) return;
  b.classList.toggle('off', !L); u.classList.toggle('off', !L); if (!L) return;
  const q = sceneWho(L.who), nm = (q.name || L.who).split(' ')[0], n = Math.max(0, Math.min(L.text.length, Math.floor(C.typed || 0)));
  if (cutLook === 'B') { if (b.dataset.q !== String(q.id)) { b.dataset.q = q.id; document.getElementById('scImg').src = sceneFace(q); document.getElementById('scNm').innerHTML = `${esc(nm)}<i>${esc(q.job || '')}</i>`; }
    const html = `<span class="v">${esc(L.text.slice(0, n))}</span><span class="h">${esc(L.text.slice(n))}</span>`; const tx = document.getElementById('scTx'); if (tx.dataset.h !== html) { tx.dataset.h = html; tx.innerHTML = html; } }
  else { document.getElementById('scBn').textContent = nm; document.getElementById('scBt').textContent = L.text;
    let p = null; try { p = ZH3D.screenOf(q.w.x, q.w.y, 1.3); } catch (e) { /* not drawn yet */ } if (p) { const w = u.offsetWidth || 200, x = Math.max(w / 2 + 8, Math.min(innerWidth - w / 2 - 8, p.x * innerWidth)); u.style.left = Math.round(x) + 'px'; u.style.top = Math.round(p.y * innerHeight) + 'px'; } }
}
function sceneTick() {
  const C = S.cut, now = performance.now(), dt = Math.min(120, C.last ? now - C.last : 16); C.last = now; C.t += dt;
  if (C.camTo) { C.camK = Math.min(1, C.camK + dt / 1000 / C.camTo.move); const k = C.camK * C.camK * (3 - 2 * C.camK), f = C.camFrom, o = C.camTo; C.cx = f.x + (o.x - f.x) * k; C.cy = f.y + (o.y - f.y) * k; C.cz = f.z + (o.z - f.z) * k; if (C.camK >= 1) C.camTo = null; centerOn(C.cx, C.cy, C.cz); }
  if (C.ph === 'out') { if ((C.timer -= dt) <= 0) sceneEnd(false); return; }
  if (C.cur && C.cur.k === 'line') C.typed = Math.min(C.cur.text.length, (C.typed || 0) + dt * .034);   /* about 34 characters a second */
  if (C.cur && (C.timer -= dt) > 0) { if (C.cur.k === 'line') sceneShow(); return; }
  C.cur = C.ev.shift(); if (!C.cur) { C.ph = 'out'; C.timer = 700; const bx = document.getElementById('cutBox'); if (bx) bx.classList.add('out'); sceneShow(); return; }
  const e = C.cur;
  if (e.k === 'cam') { const m = e.cam.move || 0; C.timer = 0; if (m <= 0) { C.cx = e.cam.x; C.cy = e.cam.y; C.cz = C.z0 * e.cam.z; centerOn(C.cx, C.cy, C.cz); } else { C.camFrom = { x: C.cx, y: C.cy, z: C.cz }; C.camTo = { x: e.cam.x, y: e.cam.y, z: C.z0 * e.cam.z, move: m }; C.camK = 0; } }
  else if (e.k === 'wait') C.timer = e.ms; else if (e.k === 'line') { C.typed = 0; C.timer = cutRead(e.text); SFX('click'); }
  sceneShow();
}
function sceneEnd(skip) {
  const C = S.cut; if (!C || !C.scene) return; const crew = S.sv.slice(0, 4);
  crew.forEach((q, i) => { const b = C.back[i]; if (b) { q.w = b.w; q.pv = { ...b.w }; } q.mode = 'free'; q.moving = false; q.path = null; q.dest = null; });
  S.cut = null; cutUi(false); cam.x = C.cam0.x; cam.y = C.cam0.y; cam.z = C.cam0.z; clampCam(); updateZoomLabel(); if (window.SND) SND.music(false, S.day);
  if (!S.mission) beginMission(); ui();
}
window.ZHCUT = { play: (id) => playCut(id || 'test'), look: (v) => { if (v === 'A' || v === 'B') { cutLook = v; sceneLook(); } return cutLook; }, state: () => S.cut && S.cut.scene ? { scene: S.cut.scene, ph: S.cut.ph, ev: S.cut.ev.length, cur: S.cut.cur, typed: S.cut.typed } : null, hurry: () => { const C = S.cut; if (C && C.scene) C.timer = 0; }, CUTS };
