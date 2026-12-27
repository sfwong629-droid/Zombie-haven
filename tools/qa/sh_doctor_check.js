// tools/qa/sh_doctor_check.js: 3D.699. Dr. Ines, found in the Clinic, is not lost when the game is closed before the squad gets home: the next visit finds her again,
// and she joins the town once. No server needed.
const Q = require('./sh_lib');
(async () => { const b = await Q.launch(); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok:   ' : 'FAIL: ') + m); if (!c) bad++; };
  const p = await Q.open(b, { w: 390, h: 844, look: 'phone', expose: 'saveGame, shMemSave' }); await Q.newGame(p); await Q.clearCards(p);
  const visit = () => p.evaluate(() => { const S = ZH.S; for (const q of S.sv) { q.max = q.hp = 90000; q.mode = 'free'; } S.shTryDay = {}; const r = ZH.startStronghold('clinic', S.sv.slice(0, 4).map((q) => q.id), { auto: true }); if (!S.sh) return { start: r }; const shut = !!(S.sh.sealed && S.sh.sealed.theatre);
    for (let i = 0; i < 60 * 240 && S.sh && !S.sh.whoNew; i += 30) ZH.step(30); return { shut, found: !!(S.sh && S.sh.whoNew) }; });
  const a = await visit(); ok(a.found, `the squad finds her ${JSON.stringify(a)}`);
  const mid = await p.evaluate(() => { const S = ZH.S; ZH.saveGame(); return { flag: (S.shMem.clinic || {}).doctor, dead: S.shMem.clinic.dead.length }; });
  ok(!mid.flag && mid.dead > 0, `a save during the visit keeps the dead, and does not yet count her as brought home ${JSON.stringify(mid)}`);
  await p.evaluate(() => { const S = ZH.S; for (const s of S.sh.units) S.sv.push(s); S.sh = null; }); await Q.clearCards(p);   /* what a reload does: the squad is back in town, the visit is gone */
  const c = await visit(); ok(c.found && c.shut, `the next visit has the theatre bolted, and finds her again ${JSON.stringify(c)}`);
  const e = await p.evaluate(() => { const S = ZH.S, n = S.sv.length + S.sh.units.length; for (let i = 0; i < 60 * 400 && S.sh; i += 60) { ZH.step(60); } return { over: !S.sh, flag: S.shMem.clinic.doctor, theatre: (S.shMem.clinic.unsealed || {}).theatre, ines: S.sv.filter((q) => /Ines/.test(q.name)).length, room: S.sv.length - n, txt: document.getElementById('eventModal').textContent.slice(0, 400) }; });
  ok(e.over && e.flag && e.theatre && (e.ines === 1 || /No bed for her/.test(e.txt)), `once home she has joined, once ${JSON.stringify(e)}`); ok(!p.errs.length, `no page errors ${p.errs[0] || ''}`);
  await b.close(); console.log(bad ? `FAILED (${bad})` : 'ALL PASSED'); process.exit(bad ? 1 : 0); })();
