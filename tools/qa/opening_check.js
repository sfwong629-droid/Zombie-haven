// tools/qa/opening_check.js — W321 (3D.537): what is left of the opening's old run after the new opening (the run itself is in opening2_check.js, Acts 2 to 4).
// A town started through Hello (the found phone, Skip on the prologue, Hello's four steps) now begins with the camp being raised, then Day 1:
//  - the letterbox bars, the title "<town> · Day 1" and Skip are there, the HUD (and the Search pill) hidden; no line of the old run is shown;
//  - the camp stands at the end, the clock reads 06:00 of day 1, none of the scene's walkers are left, and Ben's charger scene follows by itself (the town came through Hello);
//  - Skip jumps to the built camp at once and then no scene follows.
// Run: ZH_NOSERVER=1 node tools/qa/opening_check.js
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok   ' + m.split(':')[0]); };
const start = async (b) => { const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'project, world' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(900);
  await p.click('#ptPick'); await p.waitForTimeout(400); await p.click('#plSkip'); await p.waitForTimeout(400); for (let k = 0; k < 4; k++) { await p.click('#hlGo', { noWaitAfter: true }); await p.waitForTimeout(300); }
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.cut && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); return p; };
(async () => { const b = await Q.launch();
  let p = await start(b); await p.waitForTimeout(1500);
  const v = await p.evaluate(() => { const vis = (id) => { const e = document.getElementById(id); return !!(e && e.offsetParent !== null && e.getBoundingClientRect().height > 2); }; const C = ZH.S.cut; return { ph: C.ph, skip: vis('cutSkip'), pill: vis('srPill'), plaque: vis('plaque'), ttl: (document.querySelector('#cutBox .ttl') || {}).textContent, bub: !!document.querySelector('#scBub:not(.off)'), hq: ZH.world.buildings.some((q) => q.type === 'hq'), z: ZH.S.z.filter((z) => z.cut).length, hour: ZH.S.hour }; });
  ok(v.ph === 'build' && v.skip && !v.pill && !v.plaque && /· Day 1$/.test(v.ttl) && !v.bub && !v.hq && !v.z, `the camp is being raised: ${JSON.stringify(v)}`);
  await p.screenshot({ path: path.join(out, 'opening_built_build.png'), timeout: 200000 });
  await p.waitForFunction(() => !ZH.S.cut || ZH.S.cut.scene === 'charger', null, { timeout: 200000 }); await p.waitForTimeout(800);
  const w = await p.evaluate(() => ({ hq: ZH.world.buildings.some((q) => q.type === 'hq'), hour: ZH.S.hour, day: ZH.S.day, z: ZH.S.z.filter((z) => z.cut).length, sc: ZH.S.cut && ZH.S.cut.scene }));
  ok(w.hq && w.hour === 6 && w.day === 1 && !w.z && w.sc === 'charger', `the camp stands at 06:00 of day 1 and Ben's scene follows: ${JSON.stringify(w)}`);
  ok(!p.errs.length, 'page errors: ' + p.errs.join(' | ')); await p.close();
  p = await start(b); await p.waitForTimeout(1200); await p.click('#cutSkip'); await p.waitForTimeout(2500);
  const s = await p.evaluate(() => ({ cut: !!ZH.S.cut, hq: ZH.world.buildings.some((q) => q.type === 'hq'), hour: ZH.S.hour, sc: JSON.stringify(ZH.S.sc2) }));
  ok(!s.cut && s.hq && s.hour === 6, `Skip: the built camp at once, no scene after: ${JSON.stringify(s)}`); await p.close();
  await b.close(); console.log(bad ? `opening_check: ${bad} FAIL` : 'opening_check: all ok'); process.exit(bad ? 1 : 0);
})();
