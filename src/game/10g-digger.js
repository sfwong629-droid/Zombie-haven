/* ---------------- 3D.540 the Digger (02-DECISIONS, Zombies; moves in 14-ZOMBIE-MOVES, previews approved 4 Dec; sound take B, 21 Nov) ----------------
   The second of the eleven new kinds. Where it would start breaking a wall piece (any kind) it digs instead: the dig (clip digger_dig, 2.6 s,
   both arms scoop and it sinks) takes it under, it is out of the town's reach for a few seconds (S.dig, not in S.z, so nobody can aim at it),
   and a dirt mound shows on the far side of the wall for the last DIG.show ticks, where it will come up. It rises through the mound (clip
   digger_burst, 1.6 s: arms overhead, then both brought down on whoever stands there) and goes on from there. The wall is not touched.
   Beat it by posting a fighter at the mound. Tough and slow; from threat day 14 (level 7). Extra move: it brushes the dirt off (digger_brush). */
const DIG = { dig: 156, under: 420, show: 300, burst: 96, hit: 38, land: 1.9, reach: 1.7, brush: 170 };   /* ticks at 60 a second, in time with the clips; hit = ticks left when the arms come down */
function digStart(z, wl) {   /* called where it would start breaking a piece: true if it digs instead */
  if (z.type !== 'digger' || !wl || wl.broken) return false;
  const to = leapSpot(z, wl, DIG.land); if (!to) return false;
  z.dig = { b: to, over: wallId(wl) }; z.mode = 'zdig'; z.stateTicks = DIG.dig; z.moving = false; z.wallT = null; z.path = null; z.blocked = 0; z.faceB = wc(wl);
  S.digs = (S.digs || 0) + 1; SFX('dig'); return true;
}
function digStep(z) {   /* sinking; at the end it is taken out of the town by diggerTick */
  z.moving = false; if (z.stateTicks <= 0) { z.mode = 'zunder'; z.escaped = true; }
}
function surfStep(z, d) {   /* up through the mound; the arms come down at DIG.hit */
  z.moving = false;
  if (z.stateTicks === DIG.hit) { impactFx(z, z.w); let n = 0; for (const q of S.sv) if (q.hp > 0 && q.w && !['down', 'hospital', 'away'].includes(q.mode) && !insideBuilding(q) && dist(q.w, z.w) < DIG.reach) { const dmg = zHitDmg(z, d, q); q.hp -= dmg; q.hitT = 9; n++; floats.push({ w: { ...q.w }, t: '-' + dmg, col: '#ff6e62', a: 55 }); callHelp(q, z); } }
  if (z.stateTicks <= 0) { z.mode = z.siege ? 'zmarch' : 'idle'; z.goalT = 0; z.stateTicks = 10; z.path = null; z.faceB = null; z.dig = null; }
}
function diggerTick() {   /* every tick, after the zombies: takes a sunk Digger out of the town, counts the underground ones down, brings them up */
  for (let i = S.z.length - 1; i >= 0; i--) { const z = S.z[i]; if (z.mode === 'zunder' && z.hp > 0) { S.z.splice(i, 1); z.target = null; z.path = null; z.wallT = null; z.faceB = null; (S.dig = S.dig || []).push({ z, b: z.dig.b, t: DIG.under }); } }
  if (!S.dig || !S.dig.length) return;
  for (let i = S.dig.length - 1; i >= 0; i--) { const e = S.dig[i], z = e.z; e.t--;
    if (e.t === DIG.show) floats.push({ w: { ...e.b }, t: '⛏ Digging!', col: '#e0b878', a: 90 });
    if (e.t > 0) continue;
    S.dig.splice(i, 1); z.w = { x: e.b.x, y: e.b.y }; z.mode = 'zsurface'; z.stateTicks = DIG.burst; z.escaped = false; z.moving = false; z.hitT = 0; z.cool = 30; S.z.push(z); }
}
function brushMaybe(z, d) {   /* the extra move: idle, nobody near, now and then */
  if (z.type !== 'digger' || z.mode !== 'idle' || z.siege || tick % 60 !== ((z.phase | 0) + 7) % 60 || rnd() > .08) return false;
  if (S.sv.some((s) => s.hp > 0 && s.w && !insideBuilding(s) && dist(s.w, z.w) < d.aggro * 1.4)) return false;
  z.mode = 'zbrush'; z.stateTicks = DIG.brush; z.moving = false; return true;
}
function brushStep(z, d) {
  z.moving = false;
  let best = null, bd = d.aggro; for (const s of S.sv) if (s.hp > 0 && s.w && !['down', 'hospital'].includes(s.mode) && !insideBuilding(s) && !boxHid(s)) { const dd = dist(s.w, z.w); if (dd < bd) { bd = dd; best = s; } }
  if (best) { z.target = best; z.mode = 'zchase'; z.path = null; return; }
  if (z.stateTicks <= 0) { z.mode = 'idle'; z.stateTicks = 30; }
}
