// tools/qa/camp_check.js — 17 Dec (owner: "let's not just have the camp build automatically at the beginning. The four could arrive at the site and then say
// let's build a camp and the player go through the tutorial of using the build button. There is only one camp so it will disappear from the build menu when it's built").
// Phone look, a new town through Hello, lessons on (window.ZH_LES before load):
//  - Day 1 starts with no camp; Marcus asks for one; the lesson: 1/5 Tap Build, 2/5 Tap Camp, 3/5 Tap Build, 4/5 the lit spot (where the farm meant it), 5/5 Build;
//  - the last card, Play; the camp site goes up by itself; then the Camp is gone from Build and Ben's water ask comes next.
// Pictures: runs/ui_samples/camp_<1..7>_<size>.png
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok ' + m); };
const st = (p) => p.evaluate(() => { const c = document.getElementById('lesCard'), r = document.getElementById('lesRing'), q = r && r.getBoundingClientRect();
  return { on: ZH.lesOn(), n: c && (c.querySelector('.lsN') || {}).textContent, w: c && (c.querySelector('.lsStep b') || c.querySelector('.lsDone b') || {}).textContent, ring: q && r.style.display !== 'none' ? { x: q.left + q.width / 2, y: q.top + q.height / 2 } : null, paused: ZH.menuPaused() }; });
const tapRing = async (p) => { const s = await st(p); if (s.ring) await p.mouse.click(s.ring.x, s.ring.y); await p.waitForTimeout(700); return st(p); };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    console.log(n); const errs = [];
    const p = await Q.page(b, { w, h, look: '', expose: 'lesOn, menuPaused, hvFlush, hqB, simTick, showBuildPhone, closeP' }); p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    await p.addInitScript(() => { window.ZH_LES = 1; });
    await Q.newGame(p); await p.waitForTimeout(1500); await p.evaluate(() => ZH.hvFlush()); await Q.clearCards(p);
    const s0 = await p.evaluate(() => ({ hq: !!ZH.hqB(), at: ZH.S.campAt, sc2: !!ZH.S.sc2 })); ok(!s0.hq && s0.at, `${n}: day 1 starts with no camp: ${JSON.stringify(s0)}`);
    let s; for (let i = 0; i < 30; i++) { await p.evaluate(() => { ZH.hvFlush(); }); await Q.clearCards(p); s = await st(p); if (s.on) break; await p.waitForTimeout(500); }
    ok(s.on && s.n === '1/5' && /Build/.test(s.w) && s.paused, `${n}: Marcus's camp lesson starts, paused: ${JSON.stringify(s)}`); await p.screenshot({ path: path.join(out, `camp_1_${n}.png`) });
    s = await tapRing(p); ok(s.n === '2/5' && /Camp/.test(s.w), `${n}: 2/5 ${s.w}`); await p.screenshot({ path: path.join(out, `camp_2_${n}.png`) });
    s = await tapRing(p); ok(s.n === '3/5', `${n}: 3/5 ${s.w}`); await p.screenshot({ path: path.join(out, `camp_3_${n}.png`) });
    s = await tapRing(p); ok(s.n === '4/5' && !s.ring, `${n}: 4/5 ${s.w}, no lit tile`); await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, `camp_4_${n}.png`) });
    { const t = await p.evaluate(() => { const a = ZH.S.campAt, d = ZH.DEFS.hq, c = document.querySelector('canvas').getBoundingClientRect(); for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [0, 2], [2, 0], [0, 0]]) { const x = a.x + dx, y = a.y + dy; if (ZHWorld.placementCheck(ZH.world, x, y, d, null).ok) { const q = ZH.project(x + d.w - .5, y + d.h - .5); return { x: c.left + q.x, y: c.top + q.y, t: [x, y] }; } } return null; });
      if (t) await p.mouse.click(t.x, t.y); await p.waitForTimeout(600); console.log('   my own spot: ' + JSON.stringify(t && t.t)); }
    s = await st(p); ok(s.n === '5/5', `${n}: 5/5 ${s.w}`); await p.screenshot({ path: path.join(out, `camp_5_${n}.png`) });
    s = await tapRing(p); ok(s.on && /Camp marked/.test(s.w), `${n}: the last card: ${s.w}`); await p.screenshot({ path: path.join(out, `camp_6_${n}.png`) });
    await p.click('#lesPlay'); await p.waitForTimeout(500);
    const site = await p.evaluate(() => (ZH.S.sites || []).find((q) => q.type === 'hq')); const at = await p.evaluate(() => ZH.S.campAt);
    ok(site && (site.x !== at.x || site.y !== at.y), `${n}: the camp site is where I put it, not the farm's spot (${site && site.x},${site && site.y} / ${at.x},${at.y})`);
    await p.evaluate(() => { for (let i = 0; i < 1500 && !ZH.hqB(); i++) ZH.simTick(); }); await p.waitForTimeout(400);
    const after = await p.evaluate(() => ({ hq: !!ZH.hqB(), at: ZH.S.campAt })); ok(after.hq && !after.at, `${n}: the camp stands: ${JSON.stringify(after)}`);
    await p.evaluate(() => { for (let i = 0; i < 300; i++) ZH.simTick(); ZH.hvFlush(); }); await p.waitForTimeout(300); await Q.clearCards(p);
    const cur = await p.evaluate(() => ZH.S.hv && ZH.S.hv.cur); ok(cur === 'start', `${n}: Ben's water ask comes next: ${cur}`);
    await p.screenshot({ path: path.join(out, `camp_7_${n}.png`) });
    const inMenu = await p.evaluate(() => { ZH.showBuildPhone('shelter'); const t = !!document.querySelector('#bMain [data-b="hq"]'); ZH.closeP(); return t; }); ok(!inMenu, `${n}: the Camp is gone from Build`);
    ok(!errs.length, `${n}: no page errors ${JSON.stringify(errs)}`);
    await p.close();
  }
  await b.close(); console.log(bad ? `camp_check: ${bad} FAIL` : 'camp_check: all OK'); process.exit(bad ? 1 : 0);
})();
