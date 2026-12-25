// tools/qa/sh_walls_check.js — 25 Dec: orders in a stronghold never put anyone in a wall, or take them through one (src/game/19-strongholds.js, shFine).
// Every wall between two rooms, every door locked: an order to a point just inside the wall, then one to the far side. They must still be in the room they started in.
// PLACE=lab7,mast: only those maps (a few seconds each, so the maps can run side by side).
process.env.ZH_NOSERVER = '1'; const Q = require('./sh_lib');
const MAPS = (process.env.PLACE || 'clinic,prison,sh_spring,sh_summer,sh_autumn,sh_winter,lab7,records,mast').split(',');
(async () => {
  const b = await Q.launch(), p = await Q.open(b, { look: 'glass', expose: 'shTick, shCell, shGrid, shDoorAt' });
  await Q.newGame(p); await Q.clearCards(p); let bad = 0;
  for (const m of MAPS) {
    const r = await p.evaluate(m => {
      window.ZH_SH_AUTO = false; const S = ZH.S, AX = -150, AY = 2; S.sh = null;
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
    const ok = r.walls > 0 && !r.stood && !r.crossed; if (!ok) bad++;
    console.log((ok ? 'ok   ' : 'FAIL ') + m + ' ' + JSON.stringify(r));
  }
  if (p.errs && p.errs.length) { bad++; console.log('FAIL page errors', p.errs.slice(0, 3)); }
  await b.close(); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
