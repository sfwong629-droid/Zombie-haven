// tools/qa/breather_check.js — 3D.292 (overnight branch; owner, 21 Nov, W176): a breather after a lost night.
// Case 1: someone dies in the night (between 20:00 and 06:00): at 06:00 the breather starts; a boss night due that evening and the next is
// pushed back, and comes on the third evening; the night's crowd is smaller. Case 2: everyone went down and the neighbours came: same.
// Case 4 (24 Dec): half the people down: nobody new comes for a game day, raiders in town run (a leader stays), once in 3 days; one short of half: nothing.
// Case 3: a night with no loss: no breather, the boss comes on time. Serve the repo first (python3 -m http.server 8765). Exit 0 ok, 1 failed.
const Q = require('./lib');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844 }); await Q.newGame(p); await Q.clearCards(p);
  const r = await p.evaluate(() => { const S = ZH.S, out = {};
    const night = (lose) => { S.graceUntil = 0; S.day = 30; S.hour = 20; S.lvl = 8; S.nextRaid = 1e9; S.help = S.help || {}; ZH.breatherWatch();
      if (lose === 'death') S.fallen = [...(S.fallen || []), { name: 'Test', day: 30 }]; if (lose === 'overrun') S.help = { ...S.help, auto: 33 };
      S.day = 31; S.hour = 6; ZH.breatherWatch(); const on = ZH.graceOn(); S.nextBoss = 31; const bossDays = [];
      for (let d = 31; d <= 34; d++) { S.day = d; S.hour = 17; const nb = S.nextBoss; if (S.day === S.nextBoss) { ZH.eventSchedule(); if (S.nextBoss === nb) bossDays.push(d); } }
      return { on, firstBoss: bossDays[0] || 0 }; };
    out.death = night('death'); out.overrun = night('overrun'); out.none = night(null); return out; });
  const h = await p.evaluate(() => { const S = ZH.S, W = ZH.world; S.finale = null; S.graceUntil = 0; S.day = 40; S.hour = 22; S.bossOn = null; S.vanguard = null; S.mobLeft = 0; S.dh = null; S.nextBoss = 60; S.nextDH = 60; S.nextRaid = 1e9; S.lvl = 13; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; while (S.sv.length > 4) S.sv.pop(); const n = S.sv.length, o = { n };
    const down = (k) => S.sv.forEach((q, i) => { q.hp = i < k ? q.max * .2 : q.max; }); const man = (leader) => { const at = S.sv[0].w; S.z.push({ type: 'raider', human: true, leader, w: { x: at.x + 9, y: at.y + 9 }, hp: 90, max: 90, mode: 'zchase', cool: 40, phase: 0, path: null, target: null }); return S.z[S.z.length - 1]; };
    S.z.length = 0; down(Math.ceil(n / 2) - 1); o.few = ZH.halfDownWatch(); const a = man(false), b = man(true); down(Math.ceil(n / 2)); o.half = ZH.halfDownWatch(); o.quiet = ZH.quietOn(); o.grace = ZH.graceOn(); o.modes = [a.mode, b.mode]; o.again = ZH.halfDownWatch(); S.z.length = 0;
    for (let i = 0; i < 40; i++) { S.sv.forEach((q) => { q.hp = q.max; }); ZH.step(60); } o.came = S.z.filter((z) => z.hp > 0).length; S.quietUntil = 0; S.graceUntil = 0; S.z.length = 0; for (let i = 0; i < 40; i++) { S.sv.forEach((q) => { q.hp = q.max; }); ZH.step(60); } o.after = S.z.length; return o; });
  console.log(JSON.stringify(r), JSON.stringify(h)); const bad = [];
  if (h.few || !h.half || !h.quiet || !h.grace || h.again) bad.push('half the town down: the breather should start once, at half'); if (h.modes[0] !== 'rflee' || h.modes[1] === 'rflee') bad.push('raiders should run, a leader should stay ' + h.modes); if (h.came || !h.after) bad.push('new zombies in the quiet: ' + h.came + ', after it: ' + h.after);
  for (const k of ['death', 'overrun']) { if (!r[k].on) bad.push('no breather after a ' + k + ' night'); if (r[k].firstBoss !== 33) bad.push('after a ' + k + ' night the boss came on day ' + r[k].firstBoss + ' (wanted day 33, after two quiet nights)'); }
  if (r.none.on) bad.push('a breather after a night with no loss'); if (r.none.firstBoss !== 31) bad.push('with no loss the boss came on day ' + r.none.firstBoss + ' (wanted 31)');
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: a lost night gives two quiet nights (boss night pushed back), a good night gives none'); if (p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await b.close(); process.exit(bad.length ? 1 : 0);
})();
