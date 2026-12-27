/* ---------------- the Outpost: a platform behind a strong wall that a shooter climbs and fires down from ----------------
   Owner, 22 Dec (the Governor's wall in The Walking Dead): "it's like a wall, but people can go on top of it with a platform, and then the
   zombie will be down there, and the survivor will shoot down ... as part of the additional build for the walls"; "for stone walls and the
   higher tier walls ... that will be like the outpost". It hangs on the town side of a Stone Wall or Electric Fence piece.
   It is kept as a guard post (S.posts) with op: { s, x, y, side }: the wall line it hangs on and which side the town is (1 = the tile right of or
   below the line, -1 = left of or above it), so who holds it and when are set on the guard post's page. What is different from a Guard Post:
   - only someone with a gun or a bow takes it, and they stay up there: they never run out after a zombie, step back, or leave for a call for help;
   - they reach OP_REACH tiles further and hit OP_DMG times as hard (shooting down);
   - zombies outside the wall can't bite them (wallSplit); what is thrown, spat or lashed still gets them, and so does a zombie inside the town;
   - ordinary zombies near it gather under it, so that piece of wall takes the beating. When it breaks, the platform comes down with it: the
     shooter falls (OP_FALL) and fights on the ground. The platform is back when the wall is repaired.
   opUp(s) and opFoot(p) are also read by the zombies' chase rules: keep them plain functions. */
const OP_DEF = { name: 'Outpost', wood: 8, mat: 4 }, OP_WALLS = new Set(['metal', 'efence']), OP_REACH = 1.5, OP_DMG = 1.25, OP_FALL = 10, OP_LURE = 4.5, OP_CLIMB = 40, OP_H = .95 * .72;   /* OP_H: the deck's height in survivor heights, by how high the walls are drawn (WALL_K) */
const opMax = () => 1 + Math.floor((S.rank || 1) / 2);
const opList = () => (S.posts || []).filter((p) => p.op), gpList = () => (S.posts || []).filter((p) => !p.op);
const opEdge = (p) => Wd.edgeAt(world, p.op.s, p.op.x, p.op.y);
const opLive = (p) => { const e = opEdge(p); return !!e && !e.broken && OP_WALLS.has(e.type); };
const opAt = (s, x, y) => opList().find((p) => p.op.s === s && p.op.x === x && p.op.y === y) || null;
const opPt = (p, n) => (p.op.s === 'v' ? { x: p.op.x + p.op.side * n, y: p.op.y + .5 } : { x: p.op.x + .5, y: p.op.y + p.op.side * n });   /* n tiles in from the wall line, on the middle of the piece */
function opFoot(p) { return opPt(p, -.5); }   /* the ground just outside the wall, where the zombies gather */
function opUp(s) { return s.opOn && s.opOn.up >= 1 && s.mode !== 'down' ? s.opOn.p : null; }   /* the platform s is standing on, or null */
/* on the way to the platform or up its ladder (set each tick by opAi): calls to fight wait until they are up. Without this they turned to a zombie
   and back to the ladder every other tick. A zombie in the town that is on them still comes first (opAi lets go, so this ends). */
const opGoing = (s) => s.opGo != null && s.opGo >= tick - 1 && s.opGo <= tick && !(s.focusUntil > tick);
const opGunner = (s) => { const w = weaponOf(s); return !!(w && w.ranged); };
/* which side of a line the town is on: walk in from the map's edge with every wall and gate shut; the side it can't reach is the inside.
   With both sides reached (an open ring) or neither, the side nearer the town's centre. */
function opSide(e) {
  const seen = new Uint8Array(COLS * ROWS), q = [], push = (x, y) => { if (!Wd.inMap(x, y)) return; const k = x * ROWS + y; if (!seen[k]) { seen[k] = 1; q.push(k); } };
  for (let x = 0; x < COLS; x++) { push(x, 0); push(x, ROWS - 1); } for (let y = 0; y < ROWS; y++) { push(0, y); push(COLS - 1, y); }
  while (q.length) { const k = q.pop(), x = (k / ROWS) | 0, y = k % ROWS; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (Wd.inMap(nx, ny) && !Wd.edgeBetween(world, x, y, nx, ny)) push(nx, ny); } }
  const [a, b] = Wd.edgeTiles(e), sa = seen[a.x * ROWS + a.y], sb = seen[b.x * ROWS + b.y];
  if (sa !== sb) return sa ? 1 : -1;
  const c = townCentre(), d = (t) => Math.hypot(t.x + .5 - c.x, t.y + .5 - c.y); return d(b) <= d(a) ? 1 : -1;
}
function opTile(e) { const [a, b] = Wd.edgeTiles(e), side = opSide(e), t = side > 0 ? b : a; return { x: t.x, y: t.y, op: { s: e.s, x: e.x, y: e.y, side } }; }
const opIn = (x, y, w, h) => opList().some((p) => p.x >= x && p.x < x + w && p.y >= y && p.y < y + h);   /* an Outpost stands on this ground: nothing is built or grown over it */
function opClear(x, y) {   /* the platform's tile and the one outside its wall: trees, rocks and junk there are out of the way, so nothing stands through the deck or hides the shooter */
  for (const p of S.posts || []) if (p.op && ((p.x === x && p.y === y) || (p.op.s === 'v' ? p.y === y && p.x - p.op.side === x : p.x === x && p.y - p.op.side === y))) return true; return false; }
function opWhy(q, adds = [], dels = []) {   /* why an Outpost can't go on this line now ('' = it can); adds, dels: what else is planned */
  const e = Wd.edgeAt(world, q.op.s, q.op.x, q.op.y);
  if (!e || !OP_WALLS.has(e.type)) return e && e.type !== 'gate' ? `The ${Wd.WALL_DEFS[e.type].name} is too weak: upgrade it to a Stone Wall first.` : 'An Outpost goes on a Stone Wall or an Electric Fence.';
  if (e.broken) return 'Repair this piece of wall first.';
  if (Wd.buildingAt(world, q.x, q.y)) return 'A building is right behind this piece.';
  { const on = (b, w, h) => q.x >= b.x && q.x < b.x + w && q.y >= b.y && q.y < b.y + h, si = (world.sites || []).find((b) => on(b, b.w, b.h)); if (si) return 'Something is being built right behind this piece.';
    for (const b of world.buildings) { const u = b.upg; if (u && u.place && DEFS[u.to]) { const d = Wd.rotDef(DEFS[u.to], u.place.rot); if (on(u.place, d.w, d.h)) return `Kept free for the ${DEFS[u.to].name}.`; } }
    const door = [...world.buildings, ...(world.sites || [])].find((b) => { const t = Wd.approachTile(b); return t.x === q.x && t.y === q.y; }); if (door) return `That's the ${DEFS[door.type] ? DEFS[door.type].name : 'building'}'s doorway: keep it clear.`; }
  if (!Wd.walkable(world, q.x, q.y)) return 'Something is in the way behind the wall.';
  const gone = new Set(dels.map((d) => d.x + ',' + d.y)), have = (S.posts || []).filter((p) => !gone.has(p.x + ',' + p.y));
  if (have.some((p) => p.x === q.x && p.y === q.y) || adds.some((p) => p.x === q.x && p.y === q.y)) return 'There is no room for another one here.';
  if (have.filter((p) => p.op).length + adds.length >= opMax()) return `At most ${opMax()} Outposts at this rank.`;
  return '';
}
function tryOutpost(s, x, y) {   /* build one at once (the bot and the checks; the player's taps are planned first, as for traps and posts) */
  const e = Wd.edgeAt(world, s, x, y); if (!e) return { ok: false, why: 'no wall' };
  const q = opTile(e), why = opWhy(q); if (why) return { ok: false, why };
  if (!canPay(bCost(OP_DEF))) return { ok: false, why: 'stock' }; payCost(bCost(OP_DEF)); return { ok: true, post: opBuild(q) };
}
function opBuild(q) { const p = { x: q.x, y: q.y, op: { ...q.op }, holder: 'auto', sched: 'night', cur: null }; (S.posts = S.posts || []).push(p); postsAssign(); return p; }
function opTidy() {   /* the wall under it was taken down, swapped for a gate or built over: it goes too, half its cost back */
  for (const p of opList()) { const e = opEdge(p); if (e && OP_WALLS.has(e.type) && !Wd.buildingAt(world, p.x, p.y)) continue; S.posts = S.posts.filter((q) => q !== p); refundCost(bCost(OP_DEF), .5); say('The Outpost came down with its wall: half its cost back.', true); }
}
/* zombies near: the shooter goes up whatever the watch says */
const opAlarm = (p) => { const f = opFoot(p); for (const z of S.z) if (z.hp > 0 && !z.zoo && !['zleave', 'appear', 'rsneak'].includes(z.mode) && dist(z.w, f) < 7) return true; return false; };
function opDuty(s) {   /* the Outpost s should be on now, or null (the alarm is looked at twice a second) */
  const p = (S.posts || []).length ? myPost(s) : null; if (!p || !p.op || !opLive(p) || !opGunner(s)) return null;
  return opHot(s, p) || postActive(p) ? p : null;
}
function opHot(s, p) {   /* zombies at the wall now, or in the last few seconds (looked at twice a second) */
  if (tick - (s.opSeen ?? -99) >= 30 || s.opSeen > tick) { s.opSeen = tick; if (opAlarm(p)) s.opHot = tick + 300; } return s.opHot > tick;
}
const OP_MODES = new Set(['free', 'walk', 'wait', 'chase', 'attack', 'recover', 'postCombat', 'loot']), OP_CALL = new Set(['goFacility', 'useFacility', 'goWork', 'work', 'chat', 'campfire', 'gather', 'clean']);   /* OP_CALL: left only when zombies are at the wall */
function opPick(s) {   /* the zombie to shoot: near, on someone, or hitting this wall first; the one already picked while it is in reach */
  const r = rangeOf(s) - .1, p = opUp(s), t = s.target;
  if (t && t.hp > 0 && !zGone(t) && !['appear', 'zunder'].includes(t.mode) && dist(t.w, s.w) <= r && !(t.pinW && wFx(s) === 'pin')) return t;
  let best = null, bs = 1e9; for (const z of S.z) { if (z.hp <= 0 || z.zoo || z.hold || zGone(z) || ['appear', 'zunder'].includes(z.mode) || (z.human && z.mode === 'rsneak' && !(S.alert > 0))) continue;
    const d = dist(z.w, s.w); if (d > r) continue;
    const sc = d - (z.target && z.target !== s && ['zattack', 'zrecover'].includes(z.mode) ? 3 : 0) - (z.mode === 'zbreak' && z.wallT === opEdge(p) ? 1.5 : 0) + z.hp / 80; if (sc < bs) { bs = sc; best = z; } }
  return best && best.pinW ? pinTurn(s, best, gearFoes(null), (o) => dist(o.w, s.w) <= r && o.mode !== 'rsneak') : best;
}
function opOff(s) { s.opOn = null; if (s.purpose === 'post' || s.purpose === 'post-hold') s.purpose = null; }
function opAi(s) {   /* the holder's turn. true: nothing else to do this tick; false: the usual behaviour (when up with a target: the usual shooting) */
  const on = s.opOn, c = s.cmd, led = c && (c.moveTo || c.order || c.at || (c.st && c.st !== 'attack')), boss = s.focusUntil > tick;
  const p = s.fleeT > 0 || s.carrying || s.rescuing || led || boss || !(OP_MODES.has(s.mode) || (OP_CALL.has(s.mode) && !on)) ? null : opDuty(s);
  if (!p || (on && on.p !== p)) { if (on) { opOff(s); if (['wait', 'attack', 'recover'].includes(s.mode)) enterFree(s, 10); } if (!p) return false; }
  if (on && on.p === p && on.up >= 1 && s.hp < s.max * (retreatPct() + traitRetreat(s)) / 100) { opOff(s); return false; }   /* badly hurt up there: down and to the medical tent, as in any fight */
  const hot = opHot(s, p), quiet = !hot && !['chase', 'attack', 'recover'].includes(s.mode);
  if (OP_CALL.has(s.mode)) { if (!hot || injuryTrip(s)) return false; }
  if (quiet && !cmdLed(s) && (!on || tick % 120 === s.i % 120)) { const u = urgentNeed(s); if (u && chooseFacility(s, true, URGENT_FOR[u])) { if (on) opOff(s); if (on || (s.mode === 'walk' && s.purpose === 'post')) { s.purpose = null; enterFree(s, 0); } return false; } }   /* needs come first while nothing is about */
  if (!s.opOn) {
    if (s.hp < s.max * Math.min(.95, (retreatPct() + traitRetreat(s)) / 100 + .1)) return false;   /* still too hurt to go back up */
    const th = S.z.find((z) => z.hp > 0 && !z.zoo && z.target === s && dist(z.w, s.w) < 2 && !wallSplit(z.w, s.w)); if (th) return false;   /* one in the town is on them: that first */
    if (s.opNo > tick) return false;
    if (OP_CALL.has(s.mode)) { if (s.mode === 'chat') endChat(s); if (s.mode === 'gather') s.gatherAt = null; s.fire = null; s.faceW = null; s.sleeping = false; s.mode = 'free'; }   /* called up from a bed, a meal or a shift */
    if (dist(s.w, opPt(p, .55)) < .75) { s.opOn = { p, up: 0, from: { ...s.w } }; s.target = null; s.dest = null; s.path = null; }
    else { if (s.mode !== 'walk' || s.purpose !== 'post') { s.mode = 'walk'; s.purpose = 'post'; s.target = null; s.facility = null; s.activity = null; s.path = null; } s.dest = opPt(p, .55);
      s.opGo = tick; s.stateTicks = 900; s.why = `Heading to the ${postName(p)}`; const r = followPath(s, opPt(p, .55), quiet ? WALK : CHASE);
      if (r === 'fail') { s.opNo = tick + 600; enterFree(s, 30); return false; } return true; }
  }
  const o = s.opOn, to = opPt(p, .3);
  if (o.up < 1) {   /* up the ladder */
    s.opGo = tick; o.up = Math.min(1, o.up + 1 / OP_CLIMB); s.mode = 'wait'; s.purpose = 'post-hold'; s.stateTicks = 60; s.why = `Climbing the ${postName(p)}`; s.faceW = opFoot(p); s.moving = false;
    const k = o.up; s.w = { x: o.from.x + (to.x - o.from.x) * k, y: o.from.y + (to.y - o.from.y) * k }; return true; }
  if (dist(s.w, to) > .9) { opOff(s); enterFree(s, 10); return false; }   /* dragged off it (a Lasher) */
  s.w.x = to.x; s.w.y = to.y; s.moving = false; s.path = null;
  if (s.mode === 'recover' || (s.mode === 'attack' && s.target && s.target.hp > 0 && dist(s.target.w, s.w) <= rangeOf(s))) return false;   /* the usual shooting, in ai() */
  if (s.reloadT > 0 && s.mode === 'attack') return false;
  const z = opPick(s);
  if (z) { if (s.mode !== 'attack') s.stateTicks = Math.round((32 + s.i * 8) * (weaponOf(s).rate || 1)); s.target = z; s.mode = 'attack'; s.purpose = null; s.why = `Shooting from the ${postName(p)}`; return s.reloadT > 0 ? (--s.reloadT <= 0 && reloadGun(s), true) : false; }
  if (s.mode !== 'wait') { s.mode = 'wait'; s.target = null; } s.purpose = 'post-hold'; s.stateTicks = 360; s.why = `On watch at the ${postName(p)}`; s.faceW = opPt(p, -3);
  if (downedUnassigned().length && tick % 30 === 0 && !opNear(s, 6)) { assignRescue(); }
  return true;
}
const opNear = (s, r) => { for (const z of S.z) if (z.hp > 0 && !z.zoo && z.mode !== 'zleave' && z.mode !== 'appear' && dist(z.w, s.w) < r) return true; return false; };
function opLure(z) {   /* a manned Outpost draws ordinary zombies near it, as a manned guard post does */
  if (z.human || z.boss || ['boss', 'brute', 'alpha', 'riot', 'digger'].includes(z.type)) return null;
  let best = null, bd = OP_LURE; for (const s of S.sv) { if (!s.opOn || !(s.hp > 0) || !opUp(s)) continue; const d = dist(z.w, s.w); if (d < bd) { bd = d; best = s; } } return best;
}
function opFell(wl) {   /* the piece of wall under it broke */
  if (!wl.edge) return; const p = opAt(wl.s, wl.x, wl.y); if (!p) return;
  for (const s of S.sv) if (s.opOn && s.opOn.p === p) { const up = opUp(s); opOff(s); if (up) { s.hp = Math.max(1, s.hp - OP_FALL); s.hitT = 9; floats.push({ w: { ...s.w }, t: '-' + OP_FALL, col: '#ff6e62', a: 55 }); emote(s, '😵', 60); } s.w = opPt(p, .55); if (s.pv) s.pv = { ...s.w }; enterFree(s, 40); s.why = 'The platform came down with the wall'; }
}
const opLift = (s) => (s.opOn ? s.opOn.up : 0);   /* 0 to 1, how far up the ladder: the 3D view and the bars over the head */
