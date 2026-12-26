// tools/qa/sh_walls_check.js — 25 Dec: orders in a stronghold never put anyone in a wall, or take them through one (src/game/19-strongholds.js, shFine).
// Every wall between two rooms, every door locked: an order to a point just inside the wall, then one to the far side. They must still be in the room they started in.
// Then a team of two and of four sent a short way past furniture into the next room: nobody stops far short (they used to push each other off the turning points).
// PLACE=lab7,mast: only those maps (a few seconds each, so the maps can run side by side).
process.env.ZH_NOSERVER = '1'; const Q = require('./sh_lib');
const MAPS = (process.env.PLACE || 'clinic,prison,sh_spring,sh_summer,sh_autumn,sh_winter,lab7,records,mast').split(',');
(async () => {
  const b = await Q.launch(), p = await Q.open(b, { look: 'glass', expose: 'shStairTap, shTick, shCell, shGrid, shDoorAt, shPath, shGuardDoor, shDoorW' });
  await Q.newGame(p); await Q.clearCards(p); let bad = 0;
  for (const m of MAPS) {
    const r = await p.evaluate(m => {
      window.ZH_SH_AUTO = false; const S = ZH.S, AX = ZH.SH_AX, AY = ZH.SH_AY; S.sh = null;
      const q = ZH.mk('T', 'Guard', 10, 0, 0, 0); q.id = 80000; q.max = q.hp = 99999; S.sv.push(q);
      ZH.startStronghold(m, [q.id], { practice: true, lv: 12, quiet: true }); S.sv = S.sv.filter(x => x !== q);
      const H = S.sh, g = ZH.shGrid(), P = H.plan, u = H.units[0]; u.max = u.hp = 99999; H.zs = []; H.tasks = [];
      for (const k in P.rooms) H.rev[k] = 1;
      for (const d of H.doors) { d.locked = true; d.sealed = d.sealed || true; }
      const at = (x, y) => g[y] && g[y][x], room = (x, y) => { const v = at(x, y); return v && v[0] !== 'D' && !P.solidT[x + ',' + y] ? v : null; };
      const steps = (x, y) => { const w = { x: AX + x, y: AY + y }, t = ZH.shStairTap(H, w); return Math.hypot(t.x - w.x, t.y - w.y) > 1; };   /* a tap on a flight of stairs means: go up or down it */
      const order = (x, y) => { H.sel = [u.id]; ZH.shMoveTo({ x: AX + x, y: AY + y }); for (let k = 0; k < 200 && u.moveTo; k++) ZH.shTick(); };
      let walls = 0, round = 0, stairs = 0, stood = 0, crossed = 0; const at0 = [];
      for (let y = 1; y < P.H - 1; y++) for (let x = 1; x < P.W - 1; x++) if (!at(x, y)) for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const A = room(x - dx, y - dy), B = room(x + dx, y + dy); if (!A || !B || A === B) continue; const way = ZH.shPath({ x: AX + x - dx + .5, y: AY + y - dy + .5 }, { x: AX + x + dx + .5, y: AY + y + dy + .5 }, 'u'); if (way && way.length) { round++; continue; }   /* up one stair and down another: they may go there */ walls++;
        for (const s of [1, -1]) for (const dep of [.1, .4]) {
          if (steps(x + .51 - s * dx * (.51 - dep), y + .51 - s * dy * (.51 - dep)) || steps(x + .51 + s * dx, y + .51 + s * dy)) { stairs++; continue; }
          u.w = { x: AX + x + .51 - s * dx, y: AY + y + .51 - s * dy }; u.moveTo = u.path = u.pathTo = u.jam = null; u.fineT = 0; const r0 = ZH.shRoomAt(u.w);
          order(x + .51 - s * dx * (.51 - dep), y + .51 - s * dy * (.51 - dep));
          const c = ZH.shCell(u.w), d = ZH.shDoorAt(c.x, c.y); if (!at(c.x, c.y) || (d && !d.open && !d.broken)) stood++;
          order(x + .51 + s * dx, y + .51 + s * dy); const r1 = ZH.shRoomAt(u.w); if (r1 && r1 !== r0) { crossed++; at0.push([x, y, dx * s, dy * s, r0, r1, u.w.x - AX, u.w.y - AY].map((v) => typeof v === 'number' ? +v.toFixed(1) : v)); }
        }
      }
      return { walls, round, stairs, stood, crossed, at0 };
    }, m);
    r.short = await p.evaluate((m) => {
      const S = ZH.S, AX = ZH.SH_AX, AY = ZH.SH_AY, out = []; let routes = null;
      for (const n of [2, 4]) { S.sh = null; const sq = []; for (let i = 0; i < n; i++) { const q = ZH.mk('T' + i, 'Guard', 10, 0, 0, 0); q.id = 80000 + i; sq.push(q); } S.sv.push(...sq);
        ZH.startStronghold(m, sq.map(q => q.id), { practice: true, lv: 12, quiet: true }); S.sv = S.sv.filter(x => !sq.includes(x));
        const H = S.sh, U = H.units; H.zs = []; H.tasks = []; H.zones = []; for (const u of U) u.max = u.hp = 99999; for (const k in H.plan.rooms) H.rev[k] = H.woke[k] = 1; for (const d of H.doors) d.locked = false;
        /* the short walks: from a free spot into the next room on the same floor, three to six tiles off as the crow flies, and not much longer to walk; a dozen, spread over the place */
        if (!routes) { const g = ZH.shGrid(), P = H.plan, all = []; for (const d of H.doors) d.open = true; const free = (x, y) => g[y] && g[y][x] && g[y][x][0] !== 'D' && !P.solidT[x + ',' + y];
          for (let y = 1; y < P.H - 1; y++) for (let x = 1; x < P.W - 1; x++) if (free(x, y)) for (const [dx, dy] of [[3, 2], [-3, 2], [2, -3], [-2, -4], [4, 0], [0, 4]]) { const a = x + dx, c = y + dy; if (!free(a, c) || g[c][a] === g[y][x]) continue;
            const w = ZH.shPath({ x: AX + x + .5, y: AY + y + .5 }, { x: AX + a + .5, y: AY + c + .5 }, 'u'); if (w && w.length && w.length < 10 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([p, q]) => free(a + p, c + q))) all.push([x + .5, y + .5, a + .38, c + .38]); }
          const st = Math.max(1, Math.floor(all.length / 12)); routes = all.filter((_, i) => i % st === 0).slice(0, 12); out.n = routes.length; }
        for (const [x, y, tx, ty] of routes) { for (const d of H.doors) d.open = d.broken = false;
          U.forEach((u, i) => { u.w = { x: AX + x + (i % 3) * .02, y: AY + y + i * .01 }; u.moveTo = u.path = u.pathTo = u.jam = null; u.fineT = u.gone = 0; u.mode = 'free'; });
          H.sel = U.map(u => u.id); ZH.shMoveTo({ x: AX + tx, y: AY + ty }); const to = U.map(u => ({ ...u.moveTo })); for (let k = 0; k < 2500 && U.some(u => u.moveTo); k++) ZH.shTick();
          const far = U.map((u, i) => +Math.hypot(u.w.x - to[i].x, u.w.y - to[i].y).toFixed(1)); if (far.some(d => d > 2)) out.push([n, x, y, tx, ty, far]); } }
      /* a door guarded twice, with something else in between (26 Dec: the second order was measured against the end of the first and gave up on the way) */
      const H = S.sh, u = H.units[0], w0 = { ...u.w }, far = H.doors.map((d, i) => [i, (ZH.shPath(u.w, ZH.shDoorW(i), 'u') || []).length]).sort((a, b) => b[1] - a[1])[0]; H.blocks = [];
      for (const o of H.units) if (o !== u) o.hp = 0; for (const d of H.doors) d.open = true;
      for (let n = 0; n < 2; n++) { u.w = { ...w0 }; u.moveTo = u.path = u.jam = u.shPost = null; for (let k = 0; k < 60; k++) ZH.shTick(); H.sel = [u.id]; ZH.shGuardDoor(far[0]); if (!u.moveTo) break; const to = { ...u.moveTo }; for (let k = 0; k < 5000 && u.moveTo; k++) ZH.shTick(); const d = Math.hypot(u.w.x - to.x, u.w.y - to.y); if (d > 1) out.push(['guard', n, far, +d.toFixed(1)]); }
      return [out, out.n];
    }, m);
    [r.short, r.routes] = r.short;
    const ok = r.routes > 3 && !r.short.length && r.walls > 0 && !r.stood && !r.crossed; if (!ok) bad++;
    console.log((ok ? 'ok   ' : 'FAIL ') + m + ' ' + JSON.stringify(r));
  }
  if (p.errs && p.errs.length) { bad++; console.log('FAIL page errors', p.errs.slice(0, 3), p.stk || ''); }
  await b.close(); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
