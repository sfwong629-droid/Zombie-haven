// tools/qa/sh_walls_check.js — 25 Dec: orders in a stronghold never put anyone in a wall, or take them through one (src/game/19-strongholds.js, shFine).
// Every wall between two rooms, every door locked: an order to a point just inside the wall, then one to the far side. They must still be in the room they started in.
// Then a team of two and of four sent a short way past furniture into the next room: nobody stops far short (they used to push each other off the turning points).
// PLACE=lab7,mast: only those maps (a few seconds each, so the maps can run side by side).
process.env.ZH_NOSERVER = '1'; const Q = require('./sh_lib');
const MAPS = (process.env.PLACE || 'clinic,prison,sh_spring,sh_summer,sh_autumn,sh_winter,lab7,records,mast').split(',');
const TEAM = { /* not Clinic 7.5,4.5 to 4.9,4.4: the second one's place there is where nobody can get to, also before 25 Dec */ prison: [[4.5, 1.5, 4.6, 5.1]], sh_spring: [[15.5, 13.5, 18.4, 12.4], [14.5, 13.5, 18.4, 12.6], [15.5, 12.5, 18.1, 12.3], [23.5, 4.5, 20.63, 3.88], [19.5, 8.5, 18.13, 12.13], [22.5, 11.5, 18.38, 12.38]],
  sh_summer: [[24.5, 12.5, 23.38, 8.88]], sh_autumn: [[17.5, 9.5, 18.88, 12.38]], sh_winter: [[2.5, 7.5, .38, 10.88], [13.5, 6.5, 14.88, 3.13], [22.5, 4.5, 20.63, 2.13]], lab7: [[6.5, 9.5, 4.1, 9.1], [6.5, 5.5, 4.38, 1.88], [13.5, 13.5, 13.63, 9.88], [24.5, 11.5, 22.88, 13.88]], records: [[1.5, 3.5, 5.6, 3.1], [4.5, 7.5, 2.38, 10.38], [28.5, 2.5, 25.38, 2.38]], mast: [[16.5, 1.5, 13.9, 4.1]] };
(async () => {
  const b = await Q.launch(), p = await Q.open(b, { look: 'glass', expose: 'shTick, shCell, shGrid, shDoorAt, shPath, shGuardDoor, shDoorW' });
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
      const order = (x, y) => { H.sel = [u.id]; ZH.shMoveTo({ x: AX + x, y: AY + y }); for (let k = 0; k < 200 && u.moveTo; k++) ZH.shTick(); };
      let walls = 0, stood = 0, crossed = 0;
      for (let y = 1; y < P.H - 1; y++) for (let x = 1; x < P.W - 1; x++) if (!at(x, y)) for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const A = room(x - dx, y - dy), B = room(x + dx, y + dy); if (!A || !B || A === B) continue; walls++;
        for (const s of [1, -1]) for (const dep of [.1, .4]) {
          u.w = { x: AX + x + .51 - s * dx, y: AY + y + .51 - s * dy }; u.moveTo = u.path = u.pathTo = u.jam = null; u.fineT = 0; const r0 = ZH.shRoomAt(u.w);
          order(x + .51 - s * dx * (.51 - dep), y + .51 - s * dy * (.51 - dep));
          const c = ZH.shCell(u.w), d = ZH.shDoorAt(c.x, c.y); if (!at(c.x, c.y) || (d && !d.open && !d.broken)) stood++;
          order(x + .51 + s * dx, y + .51 + s * dy); const r1 = ZH.shRoomAt(u.w); if (r1 && r1 !== r0) crossed++;
        }
      }
      return { walls, stood, crossed };
    }, m);
    r.short = await p.evaluate(([m, routes]) => {
      const S = ZH.S, AX = ZH.SH_AX, AY = ZH.SH_AY, out = [];
      for (const n of [2, 4]) { S.sh = null; const sq = []; for (let i = 0; i < n; i++) { const q = ZH.mk('T' + i, 'Guard', 10, 0, 0, 0); q.id = 80000 + i; sq.push(q); } S.sv.push(...sq);
        ZH.startStronghold(m, sq.map(q => q.id), { practice: true, lv: 12, quiet: true }); S.sv = S.sv.filter(x => !sq.includes(x));
        const H = S.sh, U = H.units; H.zs = []; H.tasks = []; H.zones = []; for (const u of U) u.max = u.hp = 99999; for (const k in H.plan.rooms) H.rev[k] = H.woke[k] = 1; for (const d of H.doors) d.locked = false;
        for (const [x, y, tx, ty] of routes) { for (const d of H.doors) d.open = d.broken = false;
          U.forEach((u, i) => { u.w = { x: AX + x + (i % 3) * .02, y: AY + y + i * .01 }; u.moveTo = u.path = u.pathTo = u.jam = null; u.fineT = u.gone = 0; u.mode = 'free'; });
          H.sel = U.map(u => u.id); ZH.shMoveTo({ x: AX + tx, y: AY + ty }); const to = U.map(u => ({ ...u.moveTo })); for (let k = 0; k < 2500 && U.some(u => u.moveTo); k++) ZH.shTick();
          const far = U.map((u, i) => +Math.hypot(u.w.x - to[i].x, u.w.y - to[i].y).toFixed(1)); if (far.some(d => d > 2)) out.push([n, x, y, tx, ty, far]); } }
      /* a door guarded twice, with something else in between (26 Dec: the second order was measured against the end of the first and gave up on the way) */
      const H = S.sh, u = H.units[0], w0 = { ...u.w }, far = H.doors.map((d, i) => [i, (ZH.shPath(u.w, ZH.shDoorW(i), 'u') || []).length]).sort((a, b) => b[1] - a[1])[0]; H.blocks = [];
      for (const o of H.units) if (o !== u) o.hp = 0; for (const d of H.doors) d.open = true;
      for (let n = 0; n < 2; n++) { u.w = { ...w0 }; u.moveTo = u.path = u.jam = u.shPost = null; for (let k = 0; k < 60; k++) ZH.shTick(); H.sel = [u.id]; ZH.shGuardDoor(far[0]); if (!u.moveTo) break; const to = { ...u.moveTo }; for (let k = 0; k < 5000 && u.moveTo; k++) ZH.shTick(); const d = Math.hypot(u.w.x - to.x, u.w.y - to.y); if (d > 1) out.push(['guard', n, far, +d.toFixed(1)]); }
      return out;
    }, [m, TEAM[m] || []]);
    const ok = !r.short.length && r.walls > 0 && !r.stood && !r.crossed; if (!ok) bad++;
    console.log((ok ? 'ok   ' : 'FAIL ') + m + ' ' + JSON.stringify(r));
  }
  if (p.errs && p.errs.length) { bad++; console.log('FAIL page errors', p.errs.slice(0, 3)); }
  await b.close(); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
