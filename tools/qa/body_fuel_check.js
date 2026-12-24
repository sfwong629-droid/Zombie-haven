// tools/qa/body_fuel_check.js — fuel from the bodies at the Fuel Still (owner, 23 Dec: "Yes for fuel still"; fatIn in src/game/10l-cleanup.js, newProduce in 11-town.js).
// A test town, the simulation only: lighting the pile gives the fat to a standing still and none without one; the still then makes 1 fuel from CLEAN.fat bodies, without wood
// and faster; it goes back to wood after; the store is capped; the card says how much; the count is saved. Serve the repo first, or ZH_NOSERVER=1. Exit 0 ok, 1 failed.
const Q = require('./lib'), path = require('path');
(async () => { const b = await Q.launch(), p = await Q.page(b, { expose: 'Wd, newProduce, serialize, eventQueue, closeP, OPTS, saveOpts, applyLook, showBuildingInfo, pileAdd, rareCap' }), bad = [], ok = (c, m) => { console.log(c ? '  ok ' : '  BAD', m); if (!c) bad.push(m); };
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 }); await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv.length && !document.getElementById('worldLoad') && window.ZH3D && ZH3D.ready, null, { timeout: 200000 }); await p.waitForTimeout(1500); await Q.clearCards(p);
  const r = await p.evaluate(() => { const S = ZH.S, W = ZH.world, D = ZH.DEFS.fuelstill, C = ZH.CLEAN, o = {}; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); S.wood = 60; S.fat = 0; ZH.eventQueue.length = 0;
    const pile = (n) => { S.pile = null; const q = ZH.pileHere(); for (let i = 0; i < n; i++) { q.n++; q.t.push({ i: S.bodyN = (S.bodyN || 0) + 1, t: 'walker' }); } return q; };
    W.buildings = W.buildings.filter((q) => !['fuelstill', 'fuelburn'].includes(q.type)); pile(24); ZH.pileLight(true); o.none = S.fat || 0;
    const st = { type: 'fuelstill', x: 0, y: 0, w: D.w, h: D.h, hp: 80, max: 80, rot: 0, id: 99999, staff: S.sv[0] }; W.buildings.push(st);
    pile(24); ZH.pileCard(); o.card = document.getElementById('eventModal').innerText; for (const e of document.querySelectorAll('#eventModal button')) if (/Not yet/.test(e.textContent)) e.click();
    ZH.pileLight(true); o.fat = S.fat; ZH.pileAdd([{ i: 1e6, t: 'walker' }, { i: 1e6 + 1, t: 'walker' }]); o.late = S.fat; S.fat = 24; o.saved = JSON.parse(ZH.serialize()).S.fat;
    S.fuel = 0; S.wood = 40; let h = 0; while (S.fat > 0 && h < 200) { ZH.newProduce(st, D, 999); h++; } o.fuel = S.fuel; o.wood = S.wood; o.hours = h;
    const f0 = S.fuel; for (let i = 0; i < h; i++) ZH.newProduce(st, D, 999); o.onWood = S.fuel - f0; o.woodUsed = 40 - S.wood;
    pile(150); S.fat = 0; S.wood = 60; ZH.pileLight(true); o.cap = S.fat; S.fuel = ZH.rareCap(); ZH.newProduce(st, D, 999); o.full = S.fat; S.pile = null; return Object.assign(o, { C: { fat: C.fat, max: C.fatMax, fast: C.fatFast } }); });
  console.log(JSON.stringify(r)); ok(r.none === 0, 'no still: no fat'); ok(/about 3 fuel/.test(r.card), 'the card says how much'); ok(r.fat === 24 && r.late === 26 && r.saved === 24, 'the fat of 24 bodies goes to the still, and of late ones, and is saved');
  ok(Math.abs(r.fuel - 24 / r.C.fat) < .01 && r.wood === 40, '24 bodies make 3 fuel and use no wood'); ok(r.onWood > 0 && r.onWood < r.fuel * .7 && Math.abs(r.woodUsed - r.onWood * 2) < .01, 'then wood again, slower'); ok(r.cap === r.C.max && r.full === r.cap, 'capped, and kept while the fuel store is full');
  if (p.errs.length) bad.push('page errors: ' + p.errs.slice(0, 3).join(' | ')); console.log(bad.length ? 'FAILED\n - ' + bad.join('\n - ') : 'body_fuel_check ok'); await b.close(); process.exit(bad.length ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
