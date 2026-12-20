/* ---------------- W307 step 1: the boss night's horde as one packed column from the named side ----------------
   Owner, 11 Dec, 23:47 ("Do D"; 02-DECISIONS, Zombies): a boss night's horde is one packed column, from the side the warning names. Step 1
   keeps today's numbers (the first group up to mobCap(), the rest refilling as they fall); steps 2 and 3 are the cheap drawing and the cap.
   How it works: at noon the boss night picks a side (dhSide(), the day horde's odds) and the warning names it. At 21:00 a leader point
   walks one path from that side's map edge to the town (walls cost, so it walks up to the fence); the first group appears at the path's
   start row by row, BC.wide abreast, and each zombie holds its slot behind the leader (row r, file c), so the crowd moves as one block at a
   walker's pace. Where the path meets the fence (or its end) the column breaks: everyone goes back to the usual siege (break the wall,
   chase, bash). Anyone who sees a survivor close leaves the column at once, as before. The rest of the horde comes in behind, one by one,
   at the same spot, as today. */
const BC = { wide: 4, row: .62, file: .55, catch: 1.7, near: 1.6, maxT: 60 * 300,
  jA: .2, jB: .26, stag: .25, sway: .1, swayK: .9 };   /* owner, 17 Dec ("a horde of zombie should not line up like a grid"): every zombie keeps its own loose place in the crowd,
  up to jA tiles across and jB along off its slot, the rows staggered by a quarter file each way, and a slow sway of sway tiles as it shambles (swayK per tile of road) */
const bcJit = () => ({ a: (rnd() - .5) * 2 * BC.jA, b: (rnd() - .5) * 2 * BC.jB, ph: rnd() * 6.283 });
const bcSideName = { n: 'north', s: 'south', e: 'east', w: 'west' };
function bcSide() { if (!S.bossSide || S.bossSideDay !== S.nextBoss) { S.bossSide = dhSide(); S.bossSideDay = S.nextBoss; } return S.bossSide; }
function bcPace() { return zombieTypes.walker.chase * .8 * TUNE.move; }   /* a walker's march, for every kind in the column */
function bcStart(side) {   /* the column's road: returns its start [x, y], or null (then the horde comes as before) */
  S.col = null; const c = { x: (Wd.BUILD.x0 + Wd.BUILD.x1) / 2, y: (Wd.BUILD.y0 + Wd.BUILD.y1) / 2 };
  let a = null; for (let i = 0; i < 24 && !a; i++) { const o = (i % 2 ? 1 : -1) * Math.ceil(i / 2) + Math.round((rnd() - .5) * 4), x = side === 'w' ? 0 : side === 'e' ? COLS - 1 : Math.round(c.x) + o, y = side === 'n' ? 0 : side === 's' ? ROWS - 1 : Math.round(c.y) + o;
    if (Wd.inMap(x, y) && !Wd.inWallZone(x, y) && Wd.walkable(world, x, y, true)) a = [x, y]; }   /* on the map's edge, across from the town's middle */
  if (!a) return null; const goal = siegeGoal({ w: tc(a[0], a[1]), type: 'walker' }); if (!goal) return null;
  const p = Wd.findPath(world, { x: a[0], y: a[1] }, tileOf(goal), true, 160); if (!p || p.length < 4) return null;
  const pts = p.map((q) => tc(q.x, q.y)); let stop = pts.length - 1;
  for (let i = 1; i < pts.length; i++) { const t = p[i]; if (wallAtTile(t.x, t.y) || (world.edges && world.edges.size && Wd.edgeShuts(Wd.edgeBetween(world, p[i - 1].x, p[i - 1].y, t.x, t.y), true))) { stop = i - 1; break; } }   /* the first shut piece on the road */
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + dist(pts[i - 1], pts[i]));
  S.col = { side, a, pts, L, end: Math.max(0, L[stop] - BC.near), t: 0, q: 0, n: 0, open: true, t0: tick }; return a;   /* t: how far the column's head has come (it goes on past the fence: each row leaves the column there) */
}
function bcAt(s) {   /* the point s tiles along the road, and the road's direction there */
  const C = S.col, P = C.pts, L = C.L; s = Math.max(0, Math.min(L[L.length - 1], s)); let i = 1; while (i < L.length - 1 && L[i] < s) i++;
  const a = P[i - 1], b = P[i], seg = Math.max(1e-6, L[i] - L[i - 1]), k = (s - L[i - 1]) / seg, dx = (b.x - a.x) / seg, dy = (b.y - a.y) / seg;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx, dy };
}
function bcSlot(r, f, j) {   /* where row r, file f stands now: r rows behind the head, f across the road (never onto a tile it can't walk); j: its own loose place in the crowd */
  const C = S.col, sw = j ? Math.sin(C.t * BC.swayK + j.ph) * BC.sway : 0, p = bcAt(Math.min(C.end, C.t - r * BC.row + (j ? j.b : 0))), off = (f - (BC.wide - 1) / 2 + (r % 2 ? BC.stag : -BC.stag)) * BC.file + (j ? j.a + sw : 0), x = p.x - p.dy * off, y = p.y + p.dx * off;
  return Wd.walkable(world, Math.floor(x), Math.floor(y), true) && !wallAtTile(Math.floor(x), Math.floor(y)) ? { x, y } : { x: p.x, y: p.y };
}
function bcQueue(n) { if (S.col) S.col.q += n; }   /* hordeStart: the first group walks in as the column instead of appearing in a heap */
function bcTick() {   /* every tick from monsterGeneration: the leader walks, new rows appear at the road's start, the column breaks at the fence */
  const C = S.col; if (!C || !C.open) return;
  if (!isNight() || tick - C.t0 > BC.maxT) { bcBreak(); return; }
  C.t += bcPace();
  while (C.q > 0 && C.t >= Math.floor(C.n / BC.wide) * BC.row && activeZ() < mobCap()) {   /* the next row steps onto the road */
    const r = Math.floor(C.n / BC.wide), f = C.n % BC.wide, j = bcJit(), at = bcSlot(r, f, j); const z = mobZombie([at.x, at.y]); z.w = { x: at.x, y: at.y }; z.col = { r, f, j }; z.mode = 'zmarch'; z.stateTicks = 0; C.n++; C.q--; S.nightSpawned = (S.nightSpawned || 0) + 1; }
  if (C.q > 0 && activeZ() >= mobCap()) { if (S.vanguard) S.vanguard.left += C.q; C.q = 0; }   /* no room under the limit: the rest come one by one behind, as before */
  if (C.q <= 0 && !S.z.some((z) => z.col && z.hp > 0)) bcBreak();   /* everyone has reached the fence (or left the line) */
}
function bcBreak() { const C = S.col; if (!C) return; C.open = false; for (const z of S.z) if (z.col) { z.col = null; z.goalT = 0; z.path = null; } if (C.q > 0 && S.vanguard) S.vanguard.left += C.q; C.q = 0; }
function bcStep(z) {   /* called in zmarch for a member: keep its slot; true when it did (the usual march is skipped) */
  const C = S.col; if (!z.col || !C || !C.open) { z.col = null; return false; }
  if (C.t - z.col.r * BC.row >= C.end && dist(z.w, bcSlot(z.col.r, z.col.f, z.col.j)) < .5) { z.col = null; z.path = null; z.goalT = 0; return false; }   /* its row has reached the fence: on its own from here (break the wall, as before) */
  const s = bcSlot(z.col.r, z.col.f, z.col.j), d = dist(z.w, s), sp = bcPace() * BC.catch; z.moving = d > .03;
  if (d > 4) { z.col = null; z.path = null; return false; }   /* knocked far out of line (a lure, a shove): it marches on its own */
  const k = d <= sp ? 1 : sp / d; z.w.x += (s.x - z.w.x) * k; z.w.y += (s.y - z.w.y) * k; if (z.moving) z.faceB = null; return true;
}

/* 20 Dec study (owner: "Try a different idea"; the crowd probe: 84% of the moments a fighter faced 7 or more zombies, and 79% of the downs
   that started in such a crowd, were the boss night's horde, 1 to 5 a.m., mostly outside the walls). window.ZH_HORDE.station: on a boss
   night the fighters gather inside the walls where the horde's road meets them, and hold there together. Off unless set. */
const bossNightNow = () => !!(S.vanguard || S.bossOn != null || (S.col && S.col.open) || (S.day === S.nextBoss && S.hour >= 20));
function stationPt() {
  const key = S.day + ':' + (S.col ? S.col.t0 : 0); if (S.stPt && S.stPt.key === key) return S.stPt.p;
  let from = null; const C = S.col;
  if (C && C.pts) { let i = 0; while (i < C.L.length - 1 && C.L[i] < C.end) i++; from = C.pts[i]; }
  else { const B = Wd.BUILD, sd = bcSide(), cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2; from = sd === 'n' ? { x: cx, y: B.y0 } : sd === 's' ? { x: cx, y: B.y1 } : sd === 'w' ? { x: B.x0, y: cy } : { x: B.x1, y: cy }; }
  let p = null; if (from) { if (ringOut()) { p = inRing(from) ? from : ringBack({ w: from }); } else p = from; }
  if (p) { const B = Wd.BUILD, cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2, dx = cx - p.x, dy = cy - p.y, l = Math.hypot(dx, dy) || 1, q = { x: p.x + dx / l * 1.5, y: p.y + dy / l * 1.5 }; if (Wd.walkable(world, Math.floor(q.x), Math.floor(q.y))) p = q; }   /* a step back from the fence */
  S.stPt = { key, p }; return p;
}
function hordeStation(s) {
  const HK = window.ZH_HORDE; if (!HK || !HK.station || !isFighter(s) || s.hp < s.max * .5 || s.cmd || !bossNightNow() || !isNight()) return false;
  const p = stationPt(); if (!p) return false; const d = dist(s.w, p);
  if (d > 2.5) { s.mode = 'walk'; s.purpose = 'station'; s.dest = { x: p.x + (rnd() - .5) * 2, y: p.y + (rnd() - .5) * 2 }; s.path = null; s.stateTicks = 1500; s.why = 'Boss night: holding the line where the horde will hit'; return true; }
  s.mode = 'wait'; s.stateTicks = 90; s.moving = false; s.why = 'Boss night: holding the line together'; return true;
}
