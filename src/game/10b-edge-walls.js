/* ---------------- 3D.351 W269: town walls on the lines between tiles ---------------- */
/* The rule (owner, 24 Nov, W269: "do B"; 02-DECISIONS.md, Town, walls, building): a town wall stands on the line between two tiles and takes
   no land. A piece is one tile long, with today's cost and health; a gate is a piece people walk through and zombies must break. The world
   side (which lines are shut, paths, the sealed check, building rules) is in js/world.js (Wd.edges, Wd.stepOk).
   Built in four steps, one per build: (1) 3D.351 the world, paths, movement and saves; (2) placing walls and gates on the lines; (3) zombies
   breaking and workers repairing them; (4) the look. Until step 4 a town only stands its walls on the lines when that is switched on for
   it (S.edgeWalls: ?edgewalls=1 on a new game or a load, and the checks), so the published game keeps today's walls in between. */
const EDGE_Q = typeof location !== 'undefined' && /[?&]edgewalls=1/.test(location.search);
const EDGE_OFF = typeof location !== 'undefined' && /[?&]edgewalls=0/.test(location.search);
/* 3D.375 W269 step 4: every town has its walls on the lines (owner, 24 Nov, W269 "do B"): new towns, and old saves converted once on load.
   A town can still be switched back for a test with S.edgeWalls = false, or ?edgewalls=0 on the address. */
const edgeOn = () => S.edgeWalls !== false && !EDGE_OFF;
function edgeMax(type) { const def = Wd.WALL_DEFS[type]; return def ? Math.round(def.hp * (researched('walls') ? 1.3 : 1)) : 0; }
function putEdge(s, x, y, type, hp, broken) {
  const mx = edgeMax(type); if (!mx) return null; if (!world.edges) world.edges = new Wd.EMap();
  const h = hp == null ? mx : Math.max(0, Math.min(mx, hp)), e = { s, x, y, type, hp: h, max: mx, broken: !!broken || h <= 0, edge: true }, m = Wd.edgeMid(e); e.cx = m.x; e.cy = m.y;
  world.edges.set(Wd.ekey(s, x, y), e); return e;
}
/* An old town on tiles is converted when it is switched on. Each wall tile becomes a wall on that tile's INNER edge, the line on the town's
   side (owner, 24 Nov, W269: "inner edge", replacing "outer edge" so no strip of land is left between a converted wall and the town): the
   wall moves half a tile in and sits on the edge of the land it guarded, and its old tile is outside, free. Where a wall encloses land, its
   inner sides are the ones facing that land (a building there counts as land). A ring's corner tile then has no inner side (the two
   straight runs already meet at the corner), and a second layer of a thick wall has none either: those pieces are not needed and their
   whole cost comes back. A loose piece that encloses nothing goes on the side facing the town's centre. Returns what was converted. */
function wallsToEdges(refund = true) {
  if (!world.edges) world.edges = new Wd.EMap();
  const tiles = [...world.walls.values()]; if (!tiles.length) return { tiles: 0, pieces: 0, dropped: 0 };
  const isW = (x, y) => world.walls.has(x + ',' + y), out = new Set(), q = [];
  const push = (x, y) => { const k = x + ',' + y; if (!out.has(k) && !isW(x, y) && Wd.walkable(world, x, y, true)) {   /* overnight save check (20 Dec): a broken wall tile counted as open ground, so the flood ran into the town and spur walls lost their inner side (two old towns lost their seal) */ out.add(k); q.push([x, y]); } };
  for (let x = 0; x < COLS; x++) { push(x, 0); push(x, ROWS - 1); } for (let y = 0; y < ROWS; y++) { push(0, y); push(COLS - 1, y); }
  while (q.length) { const [x, y] = q.pop(); push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1); }
  const bOut = new Map(); for (const bd of world.buildings) { let o = false; for (let x = bd.x - 1; !o && x <= bd.x + bd.w; x++) for (let y = bd.y - 1; !o && y <= bd.y + bd.h; y++) if (out.has(x + ',' + y)) o = true; bOut.set(bd, o); }
  const inside = (x, y) => { if (!Wd.inMap(x, y) || isW(x, y)) return false; const bd = Wd.buildingAt(world, x, y); return bd ? !bOut.get(bd) : Wd.walkable(world, x, y, true) && !out.has(x + ',' + y); };
  const c = townCentre(), D = [[1, 0], [-1, 0], [0, 1], [0, -1]]; let n = 0, dropped = 0;
  for (const t of tiles) {
    const nb = D.map(([dx, dy]) => ({ x: t.x + dx, y: t.y + dy, dot: dx * (t.x + .5 - c.x) + dy * (t.y + .5 - c.y) })).filter((p) => !isW(p.x, p.y) && Wd.inMap(p.x, p.y));
    const encl = nb.filter((p) => inside(p.x, p.y)), corner = nb.length === 2 && nb[0].x !== nb[1].x && nb[0].y !== nb[1].y, ringPart = encl.length || corner;   /* next to guarded land, or a corner (walls on two sides at right angles) */
    let sides = encl.length ? encl : ringPart ? [] : nb.filter((p) => p.dot < -.01);
    if (!sides.length && !ringPart && nb.length) sides = [nb.reduce((a, b) => (b.dot < a.dot ? b : a))];
    let put = 0; for (const p of sides) { const e = Wd.edgeOf(t.x, t.y, p.x, p.y); if (!e || Wd.edgeAt(world, e.s, e.x, e.y)) continue; if (putEdge(e.s, e.x, e.y, t.type, t.hp, t.broken)) { n++; put++; } }
    if (!put) { dropped++; if (refund) refundCost(bCost(Wd.WALL_DEFS[t.type] || Wd.WALL_DEFS.wood), 1); }
  }
  world.walls = new Wd.KMap(); Wd.bump(world); return { tiles: tiles.length, pieces: n, dropped };
}
const edgesSave = () => [...(world.edges ? world.edges.values() : [])].map((e) => (e.open ? [e.x, e.y, e.s, e.type, Math.round(e.hp), e.broken ? 1 : 0, e.openDir || 1, 0, e.openN || 0] : e.spk ? [e.x, e.y, e.s, e.type, Math.round(e.hp), e.broken ? 1 : 0, 0, 1] : [e.x, e.y, e.s, e.type, Math.round(e.hp), e.broken ? 1 : 0]));   /* an 8th: it has spikes; a 9th: how long it has been open */   /* a 7th value: pushed open, and which way */
function edgesLoad(list) { world.edges = new Wd.EMap(); for (const [x, y, s, type, hp, br, op, spk, on] of list || []) if (s === 'v' || s === 'h') { const e = putEdge(s, x, y, type, hp, br); if (e && spk && SPK_ON.has(type)) e.spk = 1; if (e && op && type === 'gate' && !e.broken) { e.open = 1; e.openDir = op < 0 ? -1 : 1; e.openN = on || 0; } } }
function edgesSwitch() {   /* after a new game or a load: switch the town on when asked, and convert any wall tiles it still has */
  if (EDGE_Q) S.edgeWalls = true;
  if (edgeOn() && world.walls.size) { const r = wallsToEdges(); if (r.tiles) logEvent(`🧱 The walls now stand on the lines between tiles, on the edge of the land they guard: ${r.tiles} wall tiles became ${r.pieces} pieces${r.dropped ? `; ${r.dropped} corner or spare pieces were not needed and their cost came back` : ''}. The old wall tiles are free land.`); }
}
/* Movement: people and zombies move freely between paths, chases, pushes and slides, in dozens of places. Rather than teach each of them,
   once a tick everyone's move since the tick began (o.pv) is checked: a step onto the next tile across a standing wall (a gate is open to
   our people only) is taken back on that axis, so they slide along the wall; a diagonal step past a wall's end is taken back too. A jump of
   more than a tile (carried, loaded, placed) is not a step. */
const EDGE_GAP = .06;
function edgeGuard() {
  if (!world.edges || !world.edges.size) return;
  const keep = (o, z) => {
    const p = o.pv; if (!p || !o.w) return; const ax = Math.floor(p.x), ay = Math.floor(p.y), bx = Math.floor(o.w.x), by = Math.floor(o.w.y);
    if ((ax === bx && ay === by) || Math.abs(bx - ax) > 1 || Math.abs(by - ay) > 1) return;
    if (Wd.stepOk(world, ax, ay, bx, by, z)) return;
    if (bx !== ax && !Wd.stepOk(world, ax, ay, bx, ay, z)) o.w.x = bx > ax ? ax + 1 - EDGE_GAP : ax + EDGE_GAP;
    const cx = Math.floor(o.w.x); if (by !== ay && !Wd.stepOk(world, cx, ay, cx, by, z)) o.w.y = by > ay ? ay + 1 - EDGE_GAP : ay + EDGE_GAP;
    const fx = Math.floor(o.w.x), fy = Math.floor(o.w.y); if (!Wd.stepOk(world, ax, ay, fx, fy, z)) o.w.y = by > ay ? ay + 1 - EDGE_GAP : ay + EDGE_GAP;   /* past a wall's end: back off one axis */
  };
  for (const q of S.sv) if (q.hp > 0 && !insideBuilding(q)) keep(q, false);
  for (const z of S.z) if (z.hp > 0 && z.mode !== 'zleap') keep(z, true);   /* 3D.453 a Leaper in its jump goes over */
}
/* ---------------- 3D.359 W269 step 2: placing walls and gates on the lines ----------------
   With the wall tool in a town on lines: a tap puts a piece on the line nearest the finger (tap it again to take it away, half the cost
   back; a stronger wall on a weaker one upgrades it, a Gate swaps into any piece, as before). A one-finger drag draws a straight run from
   the corner where it started along the lines (sideways or up and down, whichever the finger went more), shown as a ghost with its cost;
   lifting the finger builds it, as far as the stock goes. With the tool open, two fingers move and zoom the view. A line can take a wall
   when at least one of its tiles is in the build zone; never inside a building, on a building's doorway (a gate is fine) or across a
   road (a gate only). */
const wallCount = () => world.walls.size + (world.edges ? world.edges.size : 0);
/* 24 Dec bug hunt: has the player put up a wall of their own? A new town starts with the old farm fence on the lines (wood, some of it broken): it does
   not count. Building or raising a piece sets S.wallMine; for saves from before it, more pieces standing than at the start, or any that is not plain wood. Once true it stays true, whatever a night breaks. */
const FENCE_UP = 24, wallsUp = () => [...world.walls.values(), ...(world.edges ? world.edges.values() : [])].filter((e) => !e.broken).length;
function wallsMine() { if (S.wallMine) return true; if (wallsUp() > (S.fence0 ?? FENCE_UP) || [...world.walls.values(), ...(world.edges ? world.edges.values() : [])].some((e) => e.type !== 'wood')) S.wallMine = 1; return !!S.wallMine; }
const edgeTool = () => !!(sel && sel.kind === 'wall' && edgeOn());
function edgeNear(wx, wy) {   /* the line nearest a point on the ground */
  const fx = Math.floor(wx), fy = Math.floor(wy), ax = wx - fx, ay = wy - fy;
  return [{ s: 'v', x: fx, y: fy, d: ax }, { s: 'v', x: fx + 1, y: fy, d: 1 - ax }, { s: 'h', x: fx, y: fy, d: ay }, { s: 'h', x: fx, y: fy + 1, d: 1 - ay }].reduce((a, b) => (b.d < a.d ? b : a));
}
function edgeDoorOf(b) { const t = Wd.approachTile(b); return Wd.edgeOf(Math.max(b.x, Math.min(b.x + b.w - 1, t.x)), Math.max(b.y, Math.min(b.y + b.h - 1, t.y)), t.x, t.y); }
const edgeBack = (ex, type) => (ex && ex.broken && type !== 'spk' && !edgeUpgrades(ex, type) ? ex.type : type);   /* 24 Dec: a broken stone wall or gate comes back as what it was, whatever wall is in hand (Show gaps gives Wood Fence) */
function edgeWhy(e, type) {   /* why a wall of this type can't stand on this line, or null */
  if (type === 'spk') { const ex = world.edges && world.edges.get(Wd.ekey(e.s, e.x, e.y)); return !ex || ex.broken ? 'Spikes go on a wall that stands.' : SPK_ON.has(ex.type) ? null : `Spikes don't go on ${ex.type === 'gate' ? 'a Gate' : 'an Electric Fence'}.`; }
  const [a, b] = Wd.edgeTiles(e);
  if (!Wd.inMap(a.x, a.y) || !Wd.inMap(b.x, b.y)) return 'That is the edge of the map.';
  if (!Wd.inTown(a.x, a.y) && !Wd.inTown(b.x, b.y)) return 'Walls go in the build zone or on its edge.';
  const ba = Wd.buildingAt(world, a.x, a.y), bb = Wd.buildingAt(world, b.x, b.y);
  if (ba && ba === bb) return 'A building is in the way.';
  if (type !== 'gate') for (const bd of [ba, bb]) { if (!bd) continue; const d = edgeDoorOf(bd); if (d && d.s === e.s && d.x === e.x && d.y === e.y) return `That's the ${DEFS[bd.type].name}'s doorway: keep it clear (a gate is fine).`; }
  if (type !== 'gate' && Wd.isRoad(world, a.x, a.y) && Wd.isRoad(world, b.x, b.y)) return 'Use a Gate to close a road.';
  return null;
}
/* Wall Spikes: an extra on a piece, not a kind of wall. The wall tool plans, pays for and takes them down like any other piece */
const SPK_ON = new Set(['wood', 'palisade', 'metal']);
const edgeHas = (ex, type) => !!ex && (type === 'spk' ? !!ex.spk : ex.type === type && !ex.broken);   /* 24 Dec: a piece that was knocked down is a gap: a tap or a drag puts it up again (half the price: the old one's half comes back), it no longer takes the rest of it away */
function edgeRaise(ex, type) { if (type !== 'spk') refundCost(bCost(Wd.WALL_DEFS[ex.type]), .5); setEdgeType(ex, type); }   /* half of the old wall's cost back */
function edgeTake(ex, type) { if (type === 'spk') ex.spk = 0; else world.edges.delete(Wd.ekey(ex.s, ex.x, ex.y)); refundCost(bCost(Wd.WALL_DEFS[type]), .5); }
function edgeLocked(type) { const wd = Wd.WALL_DEFS[type]; if ((wd.need || 1) > (S.lvl || 1)) return wd.name + ' needs Haven level ' + wd.need + '.'; if (wd.rank > S.rank) return wd.name + ' needs Haven level ' + lvlOfRank(wd.rank) + '.'; if ((wd.tier || 1) > hqTier()) return wd.name + ' needs the ' + hqName(wd.tier) + '.'; return null; }
function setEdgeType(ex, type) { if (type === 'spk') { ex.spk = 1; return; } if (!SPK_ON.has(type)) ex.spk = 0; ex.type = type; ex.broken = false; ex.open = 0; ex.hold = 0; ex.max = edgeMax(type); ex.hp = ex.max; }
const edgeUpgrades = (ex, type) => { if (type === 'spk') return !ex.spk; if (ex.broken && ex.type === type) return true; const wd = Wd.WALL_DEFS[type], od = Wd.WALL_DEFS[ex.type]; return (type === 'gate' && ex.type !== 'gate') || (!!wd.lvl && !!od.lvl && wd.lvl > od.lvl); };
function tryEdgeWall(e, type) {   /* one tap on a line */
  const wd = Wd.WALL_DEFS[type], k = Wd.ekey(e.s, e.x, e.y), ex = world.edges.get(k);
  if (edgeHas(ex, type)) { if (!confirmTile('e' + e.s, e.x, e.y, type === 'spk' ? 'Tap the Wall Spikes again to take them off.' : `Tap the ${wd.name} again to remove it (half the cost back).`)) return; edgeTake(ex, type); Wd.bump(world); say(wd.name + ' removed.'); checkPerimeter(); saveGame(); ui(); return; }
  const why = edgeWhy(e, type) || edgeLocked(type); if (why) { say(why); return; }
  if (ex && !edgeUpgrades(ex, type)) { say('Remove the ' + Wd.WALL_DEFS[ex.type].name + ' first.'); return; }
  if (!canPay(bCost(wd))) { say('Not enough: need ' + missText(bCost(wd)) + '.'); return; }
  payCost(bCost(wd));
  if (ex) { const old = Wd.WALL_DEFS[ex.type].name, off = ex.spk && type !== 'spk' && !SPK_ON.has(type) ? ' The spikes came off.' : ''; edgeRaise(ex, type); say((type === 'spk' ? 'Spikes on the ' + old + '.' : old === wd.name ? old + ' put up again.' : type === 'gate' ? old + ' swapped for a Gate.' : old + ' upgraded to ' + wd.name + '.') + off); }
  else putEdge(e.s, e.x, e.y, type);
  S.wallMine = 1;
  Wd.bump(world); checkPerimeter(); saveGame(); ui();
}
/* the drag: a straight run of lines between two corners */
let edgeDraft = null;
function edgeRun(a, b) {
  const out = [];
  if (Math.abs(b.x - a.x) >= Math.abs(b.y - a.y)) for (let x = Math.min(a.x, b.x); x < Math.max(a.x, b.x); x++) out.push({ s: 'h', x, y: a.y });
  else for (let y = Math.min(a.y, b.y); y < Math.max(a.y, b.y); y++) out.push({ s: 'v', x: a.x, y });
  return out;
}
function draftMark(list, type) {   /* what each piece of the run would be: have (already there), new or up (paid), bad (can't), short (no money left) */
  const lock = edgeLocked(type), left = {}; for (const r of ['wood', 'stone', 'mat']) left[r] = S[r] || 0; let cost = {};
  const take = (c) => { for (const [r, v] of Object.entries(c)) if ((left[r] || 0) < v) return false; for (const [r, v] of Object.entries(c)) { left[r] -= v; cost[r] = (cost[r] || 0) + v; } return true; };
  for (const p of list) {
    const ex = world.edges.get(Wd.ekey(p.s, p.x, p.y));
    const t = p.type = edgeBack(ex, type); if (edgeHas(ex, t)) { p.st = 'have'; continue; }
    const why = (ex && ex.type === t ? null : lock) || edgeWhy(p, t); if (why) { p.st = 'bad'; p.why = why; continue; }
    if (ex && !edgeUpgrades(ex, t)) { p.st = 'bad'; p.why = 'Remove the ' + Wd.WALL_DEFS[ex.type].name + ' first.'; continue; }
    p.st = take(bCost(Wd.WALL_DEFS[t])) ? (ex ? 'up' : 'new') : 'short';
  }
  return { list, cost, type };
}
function edgeDraftAt(a, b) { edgeDraft = a && b && (a.x !== b.x || a.y !== b.y) ? draftMark(edgeRun(a, b), sel.wtype) : null; if (edgeDraft) { const n = edgeDraft.list.filter((p) => p.st === 'new' || p.st === 'up').length, sh = edgeDraft.list.filter((p) => p.st === 'short').length; const c = costShort(edgeDraft.cost); say(n ? `${n} ${edgeDraft.list.some((p) => (p.st === 'new' || p.st === 'up') && p.type !== sel.wtype) ? 'pieces' : '× ' + Wd.WALL_DEFS[sel.wtype].name}: ${c || 'free'}${sh ? ` · ${sh} more need more stock` : ''}` : sh ? 'Not enough stock for this run.' : (edgeDraft.list.find((p) => p.why) || {}).why || 'Already built.'); } }
function edgeDraftPlace() {
  const d = edgeDraft; edgeDraft = null; if (!d) return;
  const wd = Wd.WALL_DEFS[d.type]; let n = 0;
  for (const p of d.list) { if (p.st !== 'new' && p.st !== 'up') continue; const c = bCost(Wd.WALL_DEFS[p.type || d.type]); if (!canPay(c)) break; payCost(c); const ex = world.edges.get(Wd.ekey(p.s, p.x, p.y)); if (ex) edgeRaise(ex, p.type || d.type); else putEdge(p.s, p.x, p.y, d.type); S.wallMine = 1; n++; }
  const sh = d.list.filter((p) => p.st === 'short').length, bad = d.list.filter((p) => p.st === 'bad');
  if (n) { Wd.bump(world); checkPerimeter(); saveGame(); ui(); }
  say(n ? `${n} × ${wd.name} built.${sh ? ` ${sh} more need more stock.` : ''}${bad.length ? ` ${bad.length} skipped: ${bad[0].why}` : ''}` : bad.length ? bad[0].why : sh ? 'Not enough: need ' + missText(bCost(wd)) + '.' : 'Already built.');
}
/* where the zombies' way in is, for the "gaps in your wall" helpers: walk from the town out to the map's edge across open lines; the line
   where that walk leaves the build zone is a gap; pretend it is walled and walk again. Each gap is marked on the tile just inside it. */
const GAPS_E = new Map();   /* speed study (20 Dec): the search reads only the zombies' map (Wd.floodSig), the build zone and max: keep the last few answers */
function findGapsEdge(max = 8) {
  const ck = Wd.floodSig(world) + '#' + Wd.BUILD.x0 + ',' + Wd.BUILD.y0 + ',' + Wd.BUILD.x1 + ',' + Wd.BUILD.y1 + '#' + max, hit = GAPS_E.get(ck);
  const cp = (L) => L.map((g) => ({ ...g, edge: { ...g.edge } }));   /* callers get their own copies */
  if (hit && hit.w === world) return cp(hit.L);
  const L = findGapsEdge0(max); if (GAPS_E.size >= 4) GAPS_E.delete(GAPS_E.keys().next().value); GAPS_E.set(ck, { w: world, L: cp(L) }); return L;
}
function findGapsEdge0(max) {
  const B = Wd.BUILD, inB = (x, y) => x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1, plug = new Set(), out = [];
  /* 24 Dec (Claude's playthrough: at level 16 "Fix" jumped to an empty field and wanted a new wall 120 lines long): in a town that has some wall, a way in that passes
     no wall at all is marked two tiles from the buildings, not on the far edge of the town's new land */
  const bx = { x0: 1e9, y0: 1e9, x1: -1, y1: -1 }; if (world.edges.size) for (const b of world.buildings) { bx.x0 = Math.min(bx.x0, b.x - 2); bx.y0 = Math.min(bx.y0, b.y - 2); bx.x1 = Math.max(bx.x1, b.x + b.w + 1); bx.y1 = Math.max(bx.y1, b.y + b.h + 1); }
  const inT = (x, y) => inB(x, y) && x >= bx.x0 && x <= bx.x1 && y >= bx.y0 && y <= bx.y1;
  let seed = Wd.nearestWalkable(world, Math.floor((B.x0 + B.x1) / 2), Math.floor((B.y0 + B.y1) / 2), true); if (!seed) return [];
  /* speed study (20 Dec): the same breadth-first walks on tile numbers (x * ROWS + y; every tile it keeps is on the map: the seed is walkable and
     a step needs inMap), with typed arrays for "seen", the parents and the queue, and the plugged lines as numbers: no object, string or array per
     step. The same neighbour order, the same tests in the same order, so the same walk, the same gaps and the same list. */
  const NT = COLS * ROWS, F = FGE.q.length >= NT ? FGE : (FGE.q = new Int32Array(NT), FGE.pv = new Int32Array(NT), FGE.vs = new Int32Array(NT), FGE);
  const Q = F.q, PV = F.pv, VS = F.vs, DX = [1, -1, 0, 0], DY = [0, 0, 1, -1], pk = (ax, ay, bx, by) => (ay === by ? (Math.max(ax, bx) * ROWS + ay) * 2 : (ax * ROWS + Math.max(ay, by)) * 2 + 1);
  /* 24 Dec (the lessons thread: it closed the main yard only and said "No gaps left" while buildings outside it stood open): with the town's own ring closed
     the walk starts again from each building that can still be reached, and marks the holes of the wall round it. There a hole needs wall at both ends: a
     building out in the open has no wall to close, and outsideText names it instead. */
  let yards = null, strict = false; const nextYard = () => { if (!yards) yards = Wd.perimeter(world).outsideB.slice(); const b = yards.shift(); if (!b) return false; const t = Wd.approachTile(b); seed = Wd.walkable(world, t.x, t.y, true) ? t : Wd.nearestWalkable(world, t.x, t.y, true) || seed; return strict = true; };
  for (let it = 0; it < max; it++) {
    if (++F.g > 2e9) { F.g = 1; VS.fill(0); } const g = F.g, s0 = seed.x * ROWS + seed.y; VS[s0] = g; PV[s0] = -1; Q[0] = s0; let qn = 1, end = -1;
    for (let i = 0; i < qn && end < 0; i++) { const c = Q[i], cx = (c / ROWS) | 0, cy = c - cx * ROWS; if (cx === 0 || cy === 0 || cx === COLS - 1 || cy === ROWS - 1) { end = c; break; }
      for (let d = 0; d < 4; d++) { const nx = cx + DX[d], ny = cy + DY[d]; if (!Wd.inMap(nx, ny)) continue; const k = nx * ROWS + ny; if (VS[k] !== g && Wd.walkable(world, nx, ny, true) && Wd.stepOk(world, cx, cy, nx, ny, true) && !plug.has(pk(cx, cy, nx, ny))) { VS[k] = g; PV[k] = c; Q[qn++] = k; } } }
    if (end < 0) { if (!nextYard()) break; it--; continue; }
    /* 3D.618 (fresh-player check: a new camp showed "4 gaps" that could never be closed, 48 found when counted in full): the gap is the hole in
       the wall the walk goes through: an open line with wall at both ends (or one end), nearest the town; only a walk that passes no wall at all
       falls back to where it leaves the build zone. A plugged line counts as wall, so a wide opening is counted piece by piece. */
    const wl = (sd, x, y) => { if (x < 0 || y < 0) return false; if (plug.has((x * ROWS + y) * 2 + (sd === 'h' ? 1 : 0))) return true; const ex = Wd.edgeAt(world, sd, x, y); return !!(ex && !ex.broken); };
    /* 24 Dec (the auditor: "Show gaps" marked lines across the yard): how sure a line is the hole, by its two ends: the wall runs straight on (2), turns a corner
       there (1), or passes by, as it does for any line inside the yard that touches the fence (0). An end with no wall at all looks up to two lines further on: the
       middle of a wide opening (1). A line whose own piece was knocked down is one for certain. */
    const side = (sd, x, y, dir) => { for (let i = 0; i < 3; i++) { const a = sd === 'h' ? wl('h', dir > 0 ? x + i : x - 1 - i, y) : wl('v', x, dir > 0 ? y + i : y - 1 - i), vx = sd === 'h' ? x + dir * i : x, vy = sd === 'h' ? y : y + dir * i;
        const b = sd === 'h' ? wl('v', vx, vy - 1) : wl('h', vx - 1, vy), c = sd === 'h' ? wl('v', vx, vy) : wl('h', vx, vy); if (a) return i ? 1 : 2; if (b || c) return b !== c ? 1 : 0; } return 0; };
    const hole = (ax, ay, bx, by) => { const sd = ay === by ? 'v' : 'h', x = Math.max(ax, bx), y = Math.max(ay, by), ex = Wd.edgeAt(world, sd, x, y); if (ex && ex.broken) return 9; const l = side(sd, x, y, -1), q = sd === 'h' ? side(sd, x + 1, y, 1) : side(sd, x, y + 1, 1); return strict && !(l && q) ? 0 : l + q; };
    let c = end, ga = -1, gb = -1, ta = -1, tb = -1, hs = 0, ha = -1, hb = -1; while (c >= 0) { const p = PV[c]; if (p >= 0) { const px = (p / ROWS) | 0, py = p % ROWS, cx = (c / ROWS) | 0, cy = c % ROWS;
        if (inB(px, py) && !inB(cx, cy)) { ga = p; gb = c; } if (inT(px, py) && !inT(cx, cy)) { ta = p; tb = c; }
        if (Wd.inTown(px, py) || Wd.inTown(cx, cy)) { const h = hole(px, py, cx, cy); if (h && h >= hs) { hs = h; ha = p; hb = c; } } }
      c = p; }
    if (hs) { ga = ha; gb = hb; } else if (strict) { if (!nextYard()) break; it--; continue; } else if (ta >= 0) { ga = ta; gb = tb; }
    if (ga < 0) break; const ax = (ga / ROWS) | 0, ay = ga % ROWS, bx = (gb / ROWS) | 0, by = gb % ROWS, e = Wd.edgeOf(ax, ay, bx, by); plug.add(pk(ax, ay, bx, by)); { const rd = Wd.isRoad(world, ax, ay) && Wd.isRoad(world, bx, by); out.push({ x: ax, y: ay, label: rd ? 'gate' : 'wall', edge: e, why: rd ? 'a road: it needs a Gate' : 'an open line' }); }   /* 3D.618: a reason, so Defense never says "6+ gaps:" and nothing */
  }
  return out;
}
const FGE = { q: new Int32Array(0), pv: new Int32Array(0), vs: new Int32Array(0), g: 0 };   /* speed study: findGapsEdge's reused tables */
/* ---------------- 3D.361 W269: walls are planned first, built on Confirm ----------------
   Owner, 24 Nov (on step 2): "for building wall and defend, we should be able to place down and then finalize it with a confirm button".
   With the wall tool in a town on lines, taps and drags only mark the plan, shown as ghosts on the lines (green to build or upgrade,
   orange when the stock won't stretch that far, red to take away); nothing is paid. A tap on a planned piece takes it off the plan; a tap
   on a built piece of the same kind marks it to come down. Confirm builds the plan in the order it was laid, as far as the stock goes
   (what is left stays planned); Cancel throws the plan away; leaving the tool throws it away too. */
const edgePlan = new Map();   /* ekey -> { s, x, y, type, op: 'add' | 'up' | 'del' } */
function edgePlanList() {   /* the plan with what each piece would be now: new / up (affordable), short (not enough stock), del */
  const left = {}; for (const r of ['wood', 'stone', 'mat']) left[r] = S[r] || 0; const cost = {}, out = [];
  for (const p of edgePlan.values()) if (p.op === 'del') { out.push({ ...p, st: 'del' }); for (const [r, v] of Object.entries(bCost(Wd.WALL_DEFS[p.type]))) left[r] = (left[r] || 0) + Math.floor(v * .5); }
  for (const p of edgePlan.values()) { if (p.op === 'del') continue; const c = bCost(Wd.WALL_DEFS[p.type]), ok = Object.entries(c).every(([r, v]) => (left[r] || 0) >= v);
    if (ok) for (const [r, v] of Object.entries(c)) { left[r] -= v; cost[r] = (cost[r] || 0) + v; } out.push({ ...p, st: ok ? (p.op === 'up' ? 'up' : 'new') : 'short' }); }
  return { list: out, cost };
}
const edgePlanCost = (pl) => { const c = {}; for (const p of pl.list) if (p.st !== 'del') for (const [r, v] of Object.entries(bCost(Wd.WALL_DEFS[p.type]))) c[r] = (c[r] || 0) + v; return c; };   /* the whole plan, the pieces it is short of included */
function edgePlanBar() {
  if (!(sel && sel.kind === 'wall' && edgeOn())) return; const wd = Wd.WALL_DEFS[sel.wtype], pl = edgePlanList(), n = (st) => pl.list.filter((p) => p.st === st).length;
  const add = n('new') + n('up'), sh = n('short'), del = n('del');
  $('confirmName').textContent = edgePlan.size ? [add && `${add} ${sel.wtype === 'spk' ? 'to put spikes on' : 'to build'} · ${costShort(pl.cost) || 'free'}`, sh && `${sh} short of stock: need ${missText(edgePlanCost(pl))}`, del && `${del} to take down`].filter(Boolean).join(' · ') : gapHint() || `${wd.name.toUpperCase()} · ${costShort(bCost(wd))} a piece · ${sel.wtype === 'spk' ? 'hurts zombies that hit the wall · tap a wall or drag along it' : 'tap a line or drag along the lines'}, then Confirm`;
  const yb = $('yesBuild'); yb.style.display = ''; yb.textContent = 'Confirm'; yb.disabled = !(add || del); yb.style.opacity = add || del ? 1 : .45; $('noBuild').textContent = edgePlan.size ? 'Cancel' : 'Done';
}
function edgePlanTap(e, type) {
  const k = Wd.ekey(e.s, e.x, e.y), ex = world.edges.get(k);
  if (edgePlan.has(k)) { edgePlan.delete(k); edgePlanBar(); return; }
  type = edgeBack(ex, type);
  if (edgeHas(ex, type) && lesWall()) { say(type === 'gate' ? 'That is a gate already. Tap a piece of the fence.' : 'There is fence there already. Tap an empty line.'); return; }   /* 24 Dec: the lesson never takes down what stands */
  if (edgeHas(ex, type)) { edgePlan.set(k, { s: e.s, x: e.x, y: e.y, type, op: 'del' }); edgePlanBar(); return; }
  const why = edgeWhy(e, type) || (ex && ex.type === type ? null : edgeLocked(type)); if (why) { say(why); return; }
  if (ex && !edgeUpgrades(ex, type)) { say('Remove the ' + Wd.WALL_DEFS[ex.type].name + ' first.'); return; }
  edgePlan.set(k, { s: e.s, x: e.x, y: e.y, type, op: ex ? 'up' : 'add' }); edgePlanBar();
}
function edgeDraftToPlan() {   /* a finished drag adds its run to the plan (pieces already there or that can't stand there are left out) */
  const d = edgeDraft; edgeDraft = null; if (!d) return; let n = 0; const bad = d.list.filter((p) => p.st === 'bad');
  for (const p of d.list) { if (p.st === 'have' || p.st === 'bad') continue; const k = Wd.ekey(p.s, p.x, p.y); if (edgePlan.has(k)) continue; edgePlan.set(k, { s: p.s, x: p.x, y: p.y, type: p.type || d.type, op: world.edges.get(k) ? 'up' : 'add' }); n++; }
  edgePlanBar(); if (bad.length) say(`${bad.length} left out: ${bad[0].why}`);
}
function edgePlanConfirm() {
  const pl = edgePlanList(); let built = 0, down = 0, off = 0;
  for (const p of pl.list) if (p.st === 'del') { const k = Wd.ekey(p.s, p.x, p.y), ex = world.edges.get(k); if (ex) { edgeTake(ex, p.type === 'spk' ? 'spk' : ex.type); down++; } edgePlan.delete(k); }
  for (const p of pl.list) { if (p.st === 'del') continue; const k = Wd.ekey(p.s, p.x, p.y), wd = Wd.WALL_DEFS[p.type], ex = world.edges.get(k);
    if (edgeWhy(p, p.type) || (ex && !edgeUpgrades(ex, p.type)) || edgeHas(ex, p.type)) { edgePlan.delete(k); continue; }   /* something moved in meanwhile */
    if (!canPay(bCost(wd))) continue; payCost(bCost(wd)); if (ex) { const had = ex.spk; edgeRaise(ex, p.type); if (had && !ex.spk) off++; } else putEdge(p.s, p.x, p.y, p.type); S.wallMine = 1; edgePlan.delete(k); built++; }
  if (built || down) { Wd.bump(world); checkPerimeter(); saveGame(); ui(); } if (built && LES && lesWall()) lesPlaced();
  const left = edgePlan.size; say([built && `${built} built`, down && `${down} taken down`, off && `spikes came off ${off}`, left && `${left} still planned: need more ${missText(edgePlanCost(edgePlanList()))}`].filter(Boolean).join(' · ') || 'Nothing to build.');
  edgePlanBar(); if (built && !left && !LES && shutIn()) showNoGate();   /* closed all round with no gate, whichever way it was built */
}
function edgeGhost() { const pl = edgePlan.size ? edgePlanList().list : [], d = edgeDraft ? edgeDraft.list.map((p) => ({ type: edgeDraft.type, ...p })) : []; return pl.length || d.length ? { list: pl.concat(d) } : null; }
/* 3D.374 W269 step 3: zombies break pieces on the lines and workers repair them, from either side (rule in 02-DECISIONS, Town, walls, building:
   "zombies break a wall piece from the tile next to it, on either side; workers repair it the same way"). Tile walls and pieces on the lines go
   through the same code: allWalls() lists both, wc() is a wall's middle, wallLive() says it still stands where it was, wallId() names it. */
const allWalls = () => (world.edges && world.edges.size ? [...world.walls.values(), ...world.edges.values()] : [...world.walls.values()]);
const wc = (wl) => (wl.edge ? { x: wl.cx, y: wl.cy } : { x: wl.x + .5, y: wl.y + .5 });
const wallLive = (wl) => !!wl && (wl.edge ? !!world.edges && world.edges.get(Wd.ekey(wl.s, wl.x, wl.y)) === wl : world.walls.get(wl.x + ',' + wl.y) === wl);
const wallId = (wl) => (wl.edge ? wl.s : '') + wl.x + ',' + wl.y;
function edgeInWay(z, n) {   /* the shut line between z's tile and the next step of its path, when z has walked up to it */
  if (!world.edges || !world.edges.size) return null;
  const e = Wd.edgeBetween(world, Math.floor(z.w.x), Math.floor(z.w.y), Math.floor(n.x), Math.floor(n.y)); return Wd.edgeShuts(e, true) && dist(z.w, wc(e)) < .9 ? e : null;
}
function edgeBeside(z, goal) {   /* a shut line on a side of z's tile, close to z, the one nearest the goal (a zombie held still by a wall breaks it) */
  if (!world.edges || !world.edges.size) return null; const tx = Math.floor(z.w.x), ty = Math.floor(z.w.y); let best = null, bd = 1e9;
  for (const [s, x, y] of [['v', tx, ty], ['v', tx + 1, ty], ['h', tx, ty], ['h', tx, ty + 1]]) { const e = Wd.edgeAt(world, s, x, y); if (!Wd.edgeShuts(e, true) || dist(z.w, wc(e)) > .9) continue; const d = dist(wc(e), goal); if (d < bd) { bd = d; best = e; } }
  return best;
}
function edgeFixSpot(e, s) {   /* where a worker stands to repair a piece on a line: on the town's side if it can, just short of the line */
  const ts = Wd.edgeTiles(e).filter((t) => Wd.inMap(t.x, t.y) && Wd.walkable(world, t.x, t.y) && !Wd.buildingAt(world, t.x, t.y)).sort((a, b) => (Wd.inTown(b.x, b.y) - Wd.inTown(a.x, a.y)) || dist(s.w, { x: a.x + .5, y: a.y + .5 }) - dist(s.w, { x: b.x + .5, y: b.y + .5 }));
  if (!ts.length) return null; const t = ts[0], m = wc(e); return { x: t.x + .5 + (m.x - t.x - .5) * .55, y: t.y + .5 + (m.y - t.y - .5) * .55 };
}
