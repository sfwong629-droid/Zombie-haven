// tools/balance/sh_visits_probe.js OUT.jsonl [TRIALS] — longer game, step 2, build 1 (25 Dec): how many visits a squad needs to secure a sealed place,
// with and without two friends from a faction. Real visits (not practice), so the place remembers. The squad is left to itself (the old self-led squad)
// with the orders a map needs; it never pulls back, so a visit ends in a win or with everyone down. Everyone is healed between visits.
// Squads for a place built for level P: "normal" job levels P, .8P, .6P, .6P; "weak" half of that. Weapons and armour by level. The game is not changed.
const Q = require('../qa/sh_lib'); const fs = require('fs');
const [, , OUT, TR] = process.argv; const TRIALS = +(TR || 3), PLACES = [['clinic', 6], ['prison', 9], ['lab7', 17]];
(async () => { const b = await Q.launch(); const f = fs.openSync(OUT, 'a');
  for (const [map, P] of PLACES) for (const kind of ['weak', 'normal']) for (const friends of [0, 1]) for (let tr = 0; tr < TRIALS; tr++) {
    const p = await Q.open(b, { expose: 'fac, setMaxHp, shRecNow, shPower' }); await Q.newGame(p);
    const r = await p.evaluate(([map, P, kind, friends]) => { const S = ZH.S; window.requestAnimationFrame = () => 0; S.lvl = Math.max(P, 3); S.food = 999; S.water = 999;
      const k = kind === 'weak' ? .5 : 1, lv = [1, .8, .6, .6].map((x) => Math.max(1, Math.min(12, Math.round(P * x * k)))), W = (l) => (l >= 9 ? ['rifle', 'katana', 'shotgun', 'crossbow'] : l >= 5 ? ['machete', 'pistol', 'axe', 'spear'] : ['bat', 'crowbar', 'nailbat', 'bat']), A = (l) => (l >= 9 ? 'kevlar' : l >= 5 ? 'leather' : null), jobs = ['Guard', 'Police Officer', 'Scavenger', 'Medic'];
      const sq = lv.map((l, i) => { const q = ZH.mk('Probe' + i, jobs[i], l, 0, 0, i); q.eq = { weapon: W(l)[i], armor: A(l), head: null, acc: null }; ZH.setMaxHp(q); q.hp = q.max; q.ammo = 99; q.id = 80000 + i; return q; }); S.sv.push(...sq);
      const Fq = ZH.fac('quar'); Fq.met = true; Fq.att = 25; const Fh = ZH.fac('helix'); Fh.met = true; if (friends) { const F = ZH.fac('green'); F.met = true; F.ally = true; F.att = 80; }
      const out = { map, P, kind, friends, lv, visits: [], secured: false };
      for (let v = 0; v < 8 && !out.secured; v++) { S.shTryDay = {}; for (const q of sq) { q.hp = q.max; if (!S.sv.includes(q)) S.sv.push(q); } document.querySelectorAll('#eventModal button').forEach((e) => e.click());
        const st = ZH.startStronghold(map, sq.map((q) => q.id), { quiet: true, auto: true }); if (!st.ok) { out.err = st.why; break; } const H = S.sh, orders = H.plan.botOrders || []; if (!v) { out.power = H.power; out.rec = ZH.shRecNow(map); out.foes = H.zs.length + (H.shutZs || []).length; }
        for (let i = 0; i < 60 * 60 * 9 && S.sh === H && H.phase !== 'done'; i += 60) { ZH.step(60); if (S.sh !== H) break;
          for (const s of H.units) if (s.hp > 0 && s.use == null && s.carry == null && !s.moveTo) { const ti = H.things.findIndex((T) => (T.use || T.carry) && !T.done && T.carried == null && !T.delivered && orders.includes(T.task) && !H.units.some((u) => u.use === H.things.indexOf(T)) && (!T.need || H.things.filter((q) => q.task === T.need).every((q) => q.done))); if (ti >= 0 && (i / 60) % 7 === 0) { s.use = ti; break; } } }
        const stuck = S.sh === H && H.phase !== 'done'; if (stuck) ZH.shEnd(false, true); const M = (S.shMem || {})[map] || {}; if (map === 'clinic') M.doctor = 1;
        out.visits.push({ t: Math.round(H.t / 60), dead: (M.dead || []).length, left: M.left, stuck, lost: sq.filter((q) => !S.sv.includes(q)).length }); out.secured = !!M.secured; }
      return out; }, [map, P, kind, friends]);
    r.errs = p.errs.length; fs.writeSync(f, JSON.stringify(r) + '\n'); console.log(map, kind, friends ? 'friends' : 'alone', 'power', r.power, '/', r.rec, r.err || '', r.secured ? `secured in ${r.visits.length}` : 'NOT secured in ' + r.visits.length, r.visits.map((v) => v.dead + (v.stuck ? 's' : '')).join(' ')); await p.close(); }
  fs.closeSync(f); await b.close(); })();
