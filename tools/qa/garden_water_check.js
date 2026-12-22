// tools/qa/garden_water_check.js — 3D.619, the fresh-player check's problem 5 (20 Dec report; owner, 22 Dec: "Start and make it go live").
//  - a new town: the Rain Barrel goes up first and Ben (the only Farmer) works it; once a Garden Plot goes up, Ben moves to the garden
//    and the garden no longer sits at "No free Farmer"; a Farmer put on the barrel by hand stays there;
//  - the guide asks for a second Rain Barrel right after the first garden and before the second one, in Ben's words in The Haven;
//  - an old save that stood on "A Second Garden" (guide 1 before 3D.619) still stands on "A Second Garden".
const Q = require('./lib');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
(async () => { const b = await Q.launch();
  const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'autoStaff, suggestSpot, GUIDE, guideActive, HV, hvFlush, guideProgress' });
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await Q.newGame(p); await p.waitForTimeout(500); await Q.clearCards(p);
  const put = (ty) => p.evaluate((ty) => { const W = ZH.world, Wd = ZH.Wd, d = Wd.DEFS[ty], sp = ZH.suggestSpot(ty); if (!sp) return null; const bb = { type: ty, x: sp.x, y: sp.y, w: d.w, h: d.h, q: d.q, a: d.a, staff: null }; W.buildings.push(bb); Wd.bump(W); ZH.autoStaff(); return W.buildings.indexOf(bb); }, ty);
  const who = (i) => p.evaluate((i) => { const bb = ZH.world.buildings[i]; return bb && bb.staff ? bb.staff.name.split(' ')[0] + ':' + bb.staff.job : 'nobody'; }, i);
  const farmers = await p.evaluate(() => ZH.S.sv.filter((q) => q.job === 'Farmer').map((q) => q.name));
  ok(farmers.length === 1, `one founding Farmer: ${farmers}`);
  const bi = await put('barrel'); const w1 = await who(bi);
  ok(/Farmer/.test(w1), `the first Rain Barrel gets the Farmer while there is no garden: ${w1}`);
  const gi = await put('farm'); const w2 = await who(gi), w3 = await who(bi);
  ok(/Farmer/.test(w2), `the Garden Plot takes the Farmer: ${w2}`);
  ok(!/Farmer/.test(w3), `the barrel lets him go (a Civilian or nobody stands in): ${w3}`);
  for (let k = 0; k < 3; k++) await p.evaluate(() => ZH.autoStaff());
  ok(/Farmer/.test(await who(gi)), `it stays that way on later passes: ${await who(gi)}`);
  // by hand: the player puts the Farmer back on the barrel
  const man = await p.evaluate(([bi, gi]) => { const W = ZH.world, bb = W.buildings[bi], g = W.buildings[gi], f = g.staff; g.staff = null; f.post = bb; if (bb.staff) bb.staff.post = null; bb.staff = f; bb.manual = true; ZH.autoStaff(); ZH.autoStaff(); return bb.staff === f; }, [bi, gi]);
  ok(man, 'a Farmer placed on the barrel by hand stays there');
  // the guide
  const names = await p.evaluate(() => ZH.GUIDE.map((g) => g.name).slice(0, 4));
  ok(names.join('|') === 'Grow Food|A Second Barrel|A Second Garden|A Place to Rest', `the guide order: ${names.join(' > ')}`);
  ok(await p.evaluate(() => !!(ZH.HV['A Second Barrel'] && ZH.HV['A Second Barrel'].who === 'Ben')), 'Ben asks for the second barrel in The Haven');
  const st = await p.evaluate(() => { const S = ZH.S; S.stage = 2; S.guide = 1; S.guideV619 = 1; const a = ZH.GUIDE[1].done(); return { a }; });
  ok(!st.a, `"A Second Barrel" is not done with one barrel: ${JSON.stringify(st)}`);
  await put('barrel');
  ok(await p.evaluate(() => ZH.GUIDE[1].done()), '"A Second Barrel" is done with two barrels');
  // an old save on "A Second Garden"
  const old = await p.evaluate(() => { const S = ZH.S; S.stage = 2; S.guide = 1; delete S.guideV619; ZH.guideActive(); return ZH.GUIDE[S.guide].name; });
  ok(old === 'A Second Garden', `an old save on "A Second Garden" stays there: ${old}`);
  const old0 = await p.evaluate(() => { const S = ZH.S; S.stage = 2; S.guide = 0; delete S.guideV619; ZH.guideActive(); return ZH.GUIDE[S.guide].name; });
  ok(old0 === 'Grow Food', `an old save on "Grow Food" stays there: ${old0}`);
  ok(!errs.length, `no page errors: ${errs[0]}`);
  await b.close(); console.log(bad ? `garden_water_check: ${bad} FAILED` : 'garden_water_check: all passed'); process.exit(bad ? 1 : 0);
})();
