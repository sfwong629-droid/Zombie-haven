// tools/qa/sh_visits_check.js — strongholds in reach (longer game, step 2, build 1; owner, 25 Dec: "Yes, visits and friends").
// A real squad goes into the Clinic: the top pill counts the dead put down and follows the kills; after pulling back the
// result says what is kept; the second visit starts from that count. With no faction that trusts the town nobody comes along; with
// Greenwater as an ally two of theirs fight beside the squad, do not come home with it, and are not sent into a practice run or a faction camp.
// No server needed. Exit 0 ok, 1 a check failed.
const Q = require('./sh_lib');
(async () => { const b = await Q.launch(); const p = await Q.open(b, { expose: 'shProgOf, shProgNow, shFriendOf, shVisitLine, fac' }); await Q.newGame(p); const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  const go = (dest, o = {}) => p.evaluate(([dest, o]) => { const S = ZH.S; S.lvl = 12; S.food = 99; S.water = 99; for (const q of S.sv) { q.max = q.hp = 99999; } S.shTryDay = {}; const r = ZH.startStronghold(dest, S.sv.slice(0, 4).map((q) => q.id), { quiet: true, ...o }), H = S.sh; if (r && H) { const own = H.units.filter((u) => !u.ally); r.near = H.units.filter((u) => u.ally).every((a) => own.some((w) => Math.hypot(a.w.x - w.w.x, a.w.y - w.w.y) < .2)); } return r; }, [dest, o]);
  ok((await p.evaluate(() => ZH.shVisitLine('clinic'))) === '', 'a place nobody has been in shows a count or friends');
  let r = await go('clinic'); ok(r.ok, 'could not start the Clinic: ' + r.why);
  const v1 = await p.evaluate(() => { const H = ZH.S.sh, pill = () => (document.querySelector('#shTop .shProg i') || {}).textContent, n0 = H.zs.length + H.shutZs.length, p0 = pill(), allies = H.units.filter((u) => u.ally).length;
    for (const z of H.zs.filter((z) => !z.boss).slice(0, 6)) z.hp = 0; ZH.step(30); const p1 = pill(), btn = [...document.querySelectorAll('#shPanel [data-c="back"]')].map((e) => e.textContent).join('|');
    const home0 = ZH.S.sv.length; ZH.shEnd(false, true); const card = document.querySelector('#eventModal') ? document.querySelector('#eventModal').textContent : '';
    return { n0, p0, p1, btn, allies, card, prog: ZH.shProgOf('clinic'), line: ZH.shVisitLine('clinic'), home: ZH.S.sv.length - home0 }; });
  console.log('visit 1:', JSON.stringify({ ...v1, card: v1.card.slice(0, 160) }));
  ok(v1.p0 === `0 of ${v1.n0}`, `the pill did not start at 0 of ${v1.n0}: ${v1.p0}`); ok(v1.p1 === `6 of ${v1.n0}`, `the pill did not follow the kills: ${v1.p1}`); ok(/Leave/.test(v1.btn), 'the way out is not on the bar: ' + v1.btn);
  ok(v1.allies === 0, 'friends came with no faction that trusts the town'); ok(v1.prog && v1.prog.k === 6 && v1.prog.n === v1.n0, 'the count after pulling back is wrong: ' + JSON.stringify(v1.prog));
  ok(new RegExp(`6 of ${v1.n0} stay dead`).test(v1.card), 'the result does not say what is kept'); ok(v1.line === '', 'the planning screen names friends when no faction trusts the town');
  await Q.clearCards(p); await p.evaluate(() => { const F = ZH.fac('green'); F.met = true; F.ally = true; F.att = 80; });
  ok((await p.evaluate(() => ZH.shFriendOf('clinic'))) === 'green', 'Greenwater, an ally, is not the friend for the Clinic'); ok(/\+2 fighters/.test(await p.evaluate(() => ZH.shVisitLine('clinic'))), 'the planning screen does not name the friends');
  r = await go('clinic'); ok(r.ok, 'could not go back in: ' + r.why);
  const v2 = await p.evaluate(() => { const H = ZH.S.sh, al = H.units.filter((u) => u.ally), pill = (document.querySelector('#shTop .shProg i') || {}).textContent, home0 = ZH.S.sv.length, own = H.units.filter((u) => !u.ally); ZH.S.meds = 3; al[0].hp = 1; H.sel = H.units.map((u) => u.id); own[0].hp = Math.round(own[0].max / 2); ZH.shCall('med'); const med = al[0].hp === 1 && ZH.S.meds === 2; al[0].hp = al[0].max; H.sel = []; ZH.step(60); ZH.shEnd(false, true);
    return { pill, med, allies: al.length, fk: al.map((u) => u.ally).join(), home: ZH.S.sv.length - home0, named: ZH.S.sv.filter((q) => /Greenwater/.test(q.name)).length }; });
  console.log('visit 2:', JSON.stringify(v2)); ok(v2.pill === `6 of ${v1.n0}`, 'the second visit did not start from the count: ' + v2.pill); ok(v2.allies === 2 && v2.fk === 'green,green', 'two of Greenwater did not come along'); ok(r.near, 'a fighter did not start beside the squad'); ok(v2.med, 'with everyone picked the medkit went to a fighter, not a townsperson'); ok(v2.home === 4 && v2.named === 0, `the friends came home with the squad (${v2.home} came home)`);
  await Q.clearCards(p);
  await p.evaluate(() => { ZH.S.shTryDay = {}; ZH.S.meds = 3; }); r = await go('clinic'); const v2b = await p.evaluate(() => { const S = ZH.S, H = S.sh, own = H.units.filter((u) => !u.ally), al = H.units.filter((u) => u.ally); al[0].hp = 1; document.querySelector('#shPanel [data-c="med"]').click(); const medOwn = al[0].hp === 1;
    for (const u of own) u.hp = 0; ZH.step(5); return { medOwn, over: !S.sh || S.sh.phase === 'done', card: (document.querySelector('#eventModal') || {}).textContent || '', gw: S.sv.filter((q) => /Greenwater/.test(q.name)).length }; });
  ok(v2b.medOwn, 'the Medkit button healed a friend with nobody picked'); ok(v2b.over, 'friends carried on alone after the squad went down'); ok(v2b.gw === 0, 'a friend moved into the town');
  await Q.clearCards(p); await p.evaluate(() => { for (const q of ZH.S.sv) q.hp = q.max; });
  const v3 = await p.evaluate(() => { const S = ZH.S, out = {}; let r = ZH.startStronghold('prison', S.sv.slice(0, 3).map((q) => q.id), { practice: true, lv: 9, quiet: true }); out.prac = r.ok ? S.sh.units.filter((u) => u.ally).length : -1; out.pracPill = !!document.querySelector('#shTop .shProg'); if (S.sh) ZH.shEnd(false, true); return out; });
  ok(v3.prac === 0 && !v3.pracPill, 'a practice run got friends or a count: ' + JSON.stringify(v3)); await Q.clearCards(p);
  r = await go('raid_toll'); const v4 = await p.evaluate(() => { const H = ZH.S.sh; if (!H) return { ran: false }; const o = { ran: true, allies: H.units.filter((u) => u.ally).length, pill: !!document.querySelector('#shTop .shProg') }; ZH.shEnd(false, true); return o; });
  ok(!v4.ran || (v4.allies === 0 && !v4.pill), 'a faction camp got friends or a count: ' + JSON.stringify(v4)); await Q.clearCards(p);
  await p.evaluate(() => { ZH.fac('green').revenge = ZH.S.day + 3; }); ok((await p.evaluate(() => ZH.shFriendOf('plant_gate'))) == null, 'the plant, which brings its own friends, is promised more');
  ok((await p.evaluate(() => ZH.shFriendOf('clinic'))) == null, 'a faction out for revenge still sends friends');
  if (p.errs.length) { console.log('page errors:', p.errs.slice(0, 5)); bad.push('page errors'); }
  console.log(bad.length ? 'FAIL:\n  ' + bad.join('\n  ') : 'ok: the count shows and is kept, and a trusting faction sends two who go home after'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
