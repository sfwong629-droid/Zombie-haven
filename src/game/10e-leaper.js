/* ---------------- 3D.453 the Leaper (02-DECISIONS, Zombies; moves in 14-ZOMBIE-MOVES, previews approved 25 and 28 Nov) ----------------
   The first of the eleven new kinds. It jumps fences and first-level walls and lands inside: a Wood Fence or a Gate (lvl 1 or the gate)
   is cleared in one hurdle (clip leaper_jump, 1.7 s; it is in the air from about t .32 to .72); a Log Palisade or anything stronger stops it,
   and it breaks that like any other zombie. Its attack is the pounce (zombie_attack in its own model file). Now and then, idle with nobody
   about, it squats like a gargoyle and looks round (leaper_perch, 3 s, the extra move). Weak and fast; from threat day 11 (level 6). */
const LEAP = { dur: 102, up: 33, down: 73, land: .8, perch: 180, lift: .75 };   /* ticks at 60 a second, in time with the clips */
const leapable = (wl) => !!wl && !wl.broken && (wl.type === 'gate' || (Wd.WALL_DEFS[wl.type] || {}).lvl === 1);
function leapSpot(z, wl, land = LEAP.land) {   /* where it lands: just past the piece, on the far side from where it stands, on a free walkable tile */
  const m = wc(wl), dx = m.x - z.w.x, dy = m.y - z.w.y, l = Math.hypot(dx, dy) || 1, zt = { x: Math.floor(z.w.x), y: Math.floor(z.w.y) };
  const ok = (t) => Wd.inMap(t.x, t.y) && Wd.walkable(world, t.x, t.y) && !Wd.buildingAt(world, t.x, t.y) && !wallAtTile(t.x, t.y) && !(t.x === zt.x && t.y === zt.y);
  let far = null;
  if (wl.edge) far = Wd.edgeTiles(wl).filter((t) => !(t.x === zt.x && t.y === zt.y)).sort((a, b) => dist(z.w, { x: b.x + .5, y: b.y + .5 }) - dist(z.w, { x: a.x + .5, y: a.y + .5 }))[0];
  else far = { x: Math.floor(m.x + dx / l), y: Math.floor(m.y + dy / l) };
  if (!far || !ok(far)) return null;
  const p = { x: m.x + dx / l * land, y: m.y + dy / l * land };
  return Math.floor(p.x) === far.x && Math.floor(p.y) === far.y ? p : { x: far.x + .5, y: far.y + .5 };
}
function leapStart(z, wl) {   /* called where it would start breaking a piece: true if it jumps instead */
  if (z.type !== 'leaper' || !leapable(wl)) return false;
  const to = leapSpot(z, wl); if (!to) return false;
  z.leap = { a: { ...z.w }, b: to, over: wallId(wl) }; z.mode = 'zleap'; z.stateTicks = LEAP.dur; z.moving = false; z.wallT = null; z.path = null; z.blocked = 0;
  z.faceB = to; S.leaps = (S.leaps || 0) + 1; return true;
}
function leapStep(z) {   /* moves it across while the clip has it in the air; lands, then goes on as before */
  if (z.leap && z.leap.heap) { heapStep(z); return; }   /* 10r-body-heap.js: over a heap of the dead */
  const L = z.leap; z.moving = false; if (!L) { z.mode = 'idle'; return; }
  const k = LEAP.dur - z.stateTicks, t = Math.max(0, Math.min(1, (k - LEAP.up) / (LEAP.down - LEAP.up))), s = t * t * (3 - 2 * t);
  z.w.x = L.a.x + (L.b.x - L.a.x) * s; z.w.y = L.a.y + (L.b.y - L.a.y) * s; z.air = k >= LEAP.up && k < LEAP.down; z.lift = Math.sin(Math.PI * t);   /* the drawing lifts it this much more (x LEAP.lift), so it clears a person-high fence */
  if (z.stateTicks <= 0) { z.w.x = L.b.x; z.w.y = L.b.y; z.leap = null; z.air = false; z.lift = 0; z.faceB = null; z.mode = z.siege ? 'zmarch' : 'idle'; z.goalT = 0; z.stateTicks = 10; z.path = null; }
}
function perchMaybe(z, d) {   /* the extra move: idle, nobody near, now and then */
  if (z.type !== 'leaper' || z.mode !== 'idle' || z.siege || tick % 60 !== (z.phase | 0) % 60 || rnd() > .1) return false;
  if (S.sv.some((s) => s.hp > 0 && s.w && !insideBuilding(s) && dist(s.w, z.w) < d.aggro * 1.4)) return false;
  z.mode = 'zperch'; z.stateTicks = LEAP.perch; z.moving = false; return true;
}
function perchStep(z, d) {
  z.moving = false;
  let best = null, bd = d.aggro; for (const s of S.sv) if (s.hp > 0 && s.w && !['down', 'hospital'].includes(s.mode) && !insideBuilding(s) && !boxHid(s)) { const dd = dist(s.w, z.w); if (dd < bd) { bd = dd; best = s; } }
  if (best) { z.target = best; z.mode = 'zchase'; z.path = null; return; }
  if (z.stateTicks <= 0) { z.mode = 'idle'; z.stateTicks = 30; }
}
