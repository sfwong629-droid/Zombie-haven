// tools/qa/sh_leave_check.js — 26 Dec (playtest of 3D.696: "Leave gathered all seven fighters at the boundary and never finished").
// Leave / Get out ends the visit within a moment of the last person reaching the way out: every stronghold and every faction camp, with four and
// eight people at the way in, with some down, spread over rooms and floors, and on Hold. Nobody may be cut off on the way, and Stay still works.
// Usage: node tools/qa/sh_leave_check.js [map,map…]. No server needed. Exit 0 ok, 1 a check failed.
const Q = require('./sh_lib');
const ALL = ['clinic', 'prison', 'lab7', 'records', 'mast', 'sh_spring', 'sh_summer', 'sh_autumn', 'sh_winter', 'plant_gate', 'plant_line', 'plant_tanks', 'raid_toll', 'raid_quar', 'raid_helix', 'raid_hollow', 'raid_foundry', 'raid_green'];
const maps = process.argv[2] ? process.argv[2].split(',') : ALL;
(async () => {
  const b = await Q.launch(), p = await Q.open(b, {}); let bad = 0; const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await Q.newGame(p); await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  for (const m of maps) {
    const line = [];
    for (const [n, mode] of [[4, 'way in'], [8, 'way in'], [7, 'two down'], [7, 'on Hold'], [8, 'spread out']]) {
      await Q.practice(p, m, 10, n, true, { auto: false });
      const r = await p.evaluate((mode) => {
        const H = ZH.S.sh; if (!H) return { why: 'the visit did not start' }; const P = H.plan, AX = ZH.SH_AX, AY = ZH.SH_AY;
        for (const z of H.zs) { if (H.camp || z.boss) { z.atk = 0; z.spd = 0; z.stuckT = 1e9; } else z.hp = 0; } H.phase = 'fight'; ZH.step(30);   /* the dead are out of it: this is about the walk */
        for (const d of H.doors || []) { d.open = true; d.locked = false; }
        if (mode === 'spread out' || mode === 'on Hold') { const at = []; if (H.camp) { const op = (x, y) => ZH.shOpen(x, y, 'u') === true, in0 = new Set(), q = [], add = (x, y) => { const k = x + ',' + y; if (!in0.has(k) && op(x, y)) { in0.add(k); q.push([x, y]); } }, ex0 = Math.floor(H.exit.x - AX), ey0 = Math.floor(H.exit.y - AY);
            for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) add(ex0 + x, ey0 + y); while (q.length) { const [x, y] = q.pop(); add(x + 1, y); add(x - 1, y); add(x, y + 1); add(x, y - 1); }   /* only where somebody can get to: a fenced plot in a camp is shut on all sides */
            for (let y = 0; y < H.gh; y++) for (let x = 0; x < H.gw; x++) if (in0.has(x + ',' + y)) at.push({ x: x + AX, y: y + AY }); }
          else for (const rn of P.route) { const R = P.rooms[rn]; if (!R) continue; for (let k = 0; k < 80; k++) { const w = ZH.shWorld(R[0] + .3 + ((k * 7) % 17) / 17 * (R[2] - .6), R[1] + .3 + ((k * 5) % 13) / 13 * (R[3] - .6)); if (ZH.shRoomAt(w) === rn) { at.push(w); break; } } }
          H.units.forEach((u, i) => { const L = mode === 'on Hold' && !H.camp ? at.slice(0, 3) : at; u.w = { ...L[Math.floor((i + .5) / H.units.length * L.length)] }; u.path = null; if (mode === 'on Hold') u.shPost = { ...u.w }; }); }
        if (mode === 'two down') for (const u of H.units.slice(0, 2)) u.hp = 0;
        const ex = H.camp ? H.exit : ZH.shWorld(P.exit.x, P.exit.y), live = () => H.units.filter((u) => u.hp > 0), t0 = H.t; let there = null; ZH.shCall('back');
        for (let i = 0; i < 6000 && ZH.S.sh === H && H.phase !== 'done'; i++) { if (mode === 'spread out' || mode === 'on Hold') H.backT = Math.max(H.backT, H.t - 1000);   /* without the 20 s limit: can everyone really walk out? */
          ZH.step(1); if (there == null && live().every((u) => Math.hypot(u.w.x - ex.x, u.w.y - ex.y) < 1.6)) there = H.t - t0; }
        return { there, out: H.t - t0, ended: ZH.S.sh !== H || H.phase === 'done' }; }, mode);
      const ok = !r.why && r.ended && r.there != null && r.out - Math.max(60, r.there) <= 45; if (!ok) bad++; line.push(`${ok ? '' : 'FAIL '}${n} ${mode}: ${r.why || `there ${r.there}, out ${r.out}`}`);
    }
    console.log((line.some((l) => l.startsWith('FAIL')) ? 'FAIL: ' : 'ok: ') + m + ' | ' + line.join(' | '));
  }
  /* someone carrying a needed thing out of the far end is waited for (the 20 s limit cut them off), and with nobody carrying the limit still holds */
  for (const m of maps.filter((q) => !q.startsWith('raid_'))) {
    await Q.practice(p, m, 12, 4, true, { auto: false });
    const r = await p.evaluate(() => { const S = ZH.S, H = S.sh; H.phase = 'fight'; for (const z of H.zs) { if (z.boss) { z.atk = 0; z.spd = 0; z.stuckT = 1e9; z.w = { x: z.w.x + 500, y: z.w.y }; } else z.hp = 0; } for (const d of H.doors) { d.open = true; d.locked = false; } ZH.step(5);
      const L = H.things.map((t, i) => ({ t, i })).filter((q) => q.t.carry && !q.t.toSpot), q = L[L.length - 1]; if (!q) return null; const u = H.units[0]; u.w = ZH.shWorld(q.t.x, q.t.y); u.path = null; u.carry = q.i; q.t.carried = u.id; const t0 = H.t; ZH.shCall('back');
      for (let i = 0; i < 7400 && S.sh === H && H.phase !== 'done'; i++) ZH.step(1); return { from: q.t.room, delivered: !!q.t.delivered, ticks: H.t - t0 }; });
    if (!r) continue; if (!r.delivered || r.ticks > 7000) { bad++; console.log('FAIL: ' + m + ': the carrier should get it out ' + JSON.stringify(r)); } else console.log('ok: ' + m + ': the carrier gets it out ' + JSON.stringify(r));
    /* the wait never leaves people standing defenceless: an enemy awake within gun range (6.5 tiles) of those at the way out, or a carrier who is shut in, ends it at the old 20 s */
    for (const why of ['an enemy near', 'shut in']) { await Q.practice(p, m, 12, 4, true, { auto: false });
      const e = await p.evaluate((why) => { const S = ZH.S, H = S.sh; H.phase = 'fight'; const foe = H.zs.find((z) => !z.boss); for (const z of H.zs) { if (z.boss || z === foe) { z.atk = 0; z.spd = 0; z.stuckT = 1e9; } else z.hp = 0; } for (const d of H.doors) { d.open = true; d.locked = false; } ZH.step(5);
        const L = H.things.map((t, i) => ({ t, i })).filter((q) => q.t.carry && !q.t.toSpot), q = L[L.length - 1], u = H.units[0]; u.w = ZH.shWorld(q.t.x, q.t.y); u.path = null; u.carry = q.i; q.t.carried = u.id;
        if (why === 'shut in') { foe.hp = 0; H.doors.forEach((d) => { d.open = false; d.broken = false; d.locked = true; }); } else { foe.hp = foe.max = 1e6; foe.mode = 'idle'; foe.w = { x: H.units[1].w.x + 6.5, y: H.units[1].w.y }; }
        const t0 = H.t; ZH.shCall('back'); for (let i = 0; i < 7400 && S.sh === H && H.phase !== 'done'; i++) { if (why !== 'shut in') { foe.mode = 'idle'; foe.w = { x: H.units[1].w.x + 6.5, y: H.units[1].w.y }; } ZH.step(1); } return H.t - t0; }, why);
      if (e > 1330) { bad++; console.log(`FAIL: ${m}: ${why}: the wait should end at 20 s, it took ${e} ticks`); } else console.log(`ok: ${m}: ${why}: out after ${e} ticks`); } }
  await Q.practice(p, maps[0], 10, 4, true, { auto: false });
  const st = await p.evaluate(() => { const H = ZH.S.sh; H.phase = 'fight'; ZH.shCall('back'); ZH.step(30); const early = ZH.S.sh === H && H.phase !== 'done'; ZH.shCall('back'); ZH.step(120); return { early, stay: ZH.S.sh === H && H.phase !== 'done' && !H.back }; });
  if (!st.early || !st.stay) { bad++; console.log('FAIL: Stay, half a second after Leave, should keep them in ' + JSON.stringify(st)); } else console.log('ok: Stay, half a second after Leave, keeps them in');
  if (errs.length) { bad++; console.log('FAIL: page errors ' + errs.slice(0, 3).join(' | ')); }
  console.log(bad ? `FAILED (${bad})` : 'PASS'); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL: ' + e); process.exit(1); });
