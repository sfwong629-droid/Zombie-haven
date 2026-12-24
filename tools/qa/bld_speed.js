// tools/qa/bld_speed.js: speed cost of the building mock-ups: one page with all 55 buildings, frames timed with them off and on in turn, and triangles of the whole set.
// Run (serve the repo first): node tools/qa/bld_speed.js
const Q = require('./lib');
(async () => { const b = await Q.launch(), p = await Q.page(b, { w: 390, h: 844, dsf: 2, expose: 'centerOn, cam, bldAt' });
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let held = []; window.requestAnimationFrame = (f) => (window.__hold ? (held.push(f), 0) : raf(f)); window.__step = () => { const h = held; held = []; const t = performance.now(); for (const f of h) f(t); }; });
  await p.goto(Q.BASE + '/index.html?3d=1&bld=1&look=2'); await p.waitForFunction(() => window.ZH3D && ZH3D.ready && window.ZH && Object.keys(ZH.bldAt || {}).length > 40, null, { timeout: 150000 }); await p.waitForTimeout(4000);
  const r = await p.evaluate(async () => { window.__hold = true; const L = Object.values(ZH.bldAt), out = {}, R = ZH3D.renderer, h = ZH.bldAt.hq3, tm = {}; ZH.cam.z = .7; ZH.centerOn(h.x + 1, h.y + 1);
    const frame = () => { const t = performance.now(); ZH3D.townShot(24); return performance.now() - t; };
    const set = async (m, wreck) => { ZBM.set(m); for (const q of L) { q.burnt = q.wrecked = wreck; } for (let i = 0; i < 1; i++) { ZH.centerOn(h.x + 1, h.y + 1); const t = performance.now(); __step(); if (!i) (out['redraw ms ' + (m || 'off') + (wreck ? ' wrecked' : '')] ||= []).push(Math.round(performance.now() - t)); await new Promise((q) => setTimeout(q, 30)); } };
    for (let k = 0; k < 2; k++) for (const [m, w] of [['', false], ['all', false], ['', true], ['all', true]]) { await set(m, w); const key = (m || 'off') + (w ? ' wrecked' : ''); frame(); for (let i = 0; i < 4; i++) (tm[key] ||= []).push(frame()); }
    for (const k in tm) { tm[k].sort((a, c) => a - c); out['frame ms ' + k] = [tm[k][0], tm[k][tm[k].length >> 1]].map((x) => +x.toFixed(1)); } return out; });
  console.log(JSON.stringify(r, null, 1), p.errs && p.errs.slice(0, 3)); await b.close(); })();
