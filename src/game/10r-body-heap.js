/* ---------------- the dead pile up against the fence, and the rest climb over ----------------
   Owner, 26 Dec: "When the zombie dead the other can walk over the body and as more die, the body stack become higher and eventually the zombie can go
   over a fence", then "Yes" to a test version of the simple form:
   - only from level HEAP.lvl, on a boss night (until dawn) and while a day horde is on (heapOn). Other nights the dead lie where they fell.
   - a zombie that dies right outside a standing piece of wall (HEAP.deep) belongs to that piece's heap (b.h on the body in S.dead, so it is saved), or to a bigger
     one on the next piece if it falls onto that (HEAP.wide). It stays where it falls: the heap grows because those at the wall step up on it and die there (heapPress). The heap is only the count of those bodies: carting them off or burning them lowers it.
   - with HEAP.need[type] bodies, ordinary zombies pour over it: one every HEAP.gap ticks, HEAP.many on it at once, more and faster with a very big crowd (owner, 27 Dec: "there should be tons of zombie climbing through the pile"). The crowd outside makes for such a heap (heapPull) and waits its turn there, it does not hit the wall (heapQueue). (mode 'zleap' with z.leap.heap, so every
     rule for a Leaper in the air holds). The big kinds (HEAP_HEAVY) never do. Climbing needs a free tile inside. The wall itself is not touched.
   - where a big crowd (HEAP.crush) presses against one spot of the wall, those in front go down under it one by one, so the heap grows there without a shot (heapCrush). It is not the town's kill.
   - a warning at HEAP.tell bodies (loud for the first of a night), and nobody climbs that heap for HEAP.hold ticks after it (S.heapWait: { heap: ticks left }, saved); one when the first gets over.
   - a set Fire Trench on or next to the heap's tile burns it for one of its uses, from HEAP.tell bodies on. Beside a heap the last use is kept for that (trapStep).
   - a heap can be broken apart (pileBreak): the truck does it when it rams one (trkRam, 18c-truck.js; owner, 28 Dec: "truck can ram it and push it apart"); a barrel from the catapult does too (ctBarrel, 18f-catapult.js).
   Drawn by js/render3d.js (syncHeaps). window.ZH_HEAP = 0 switches it off (for studies). Check: tools/qa/body_heap_check.js. */
const HEAP = { lvl: 7, need: { wood: 16, gate: 16, palisade: 18, metal: 18, efence: 16 }, gap: 30, many: 6, lane: .3, draw: 5, soft: .6, near: 1.6, burn: 260, up: 84, over: 44, rise: 60, lip: .13, shut: 240, throw: [.9, 2.1], land: .46, hold: 720, tell: 3, say: 150, press: 1.2, crush: 10, trample: 60, call: 6, pull: 40, deep: .5, wide: .55 };   /* lvl: when the Fire Trench opens (rank 3). hold: ticks from the warning to the first climb, time to set one. tell: bodies for the warning, and for a Fire Trench to burn them. say: ticks between two warnings about more heaps. crush: so many at one spot and one of them is trampled every trample ticks. press: how far off (tiles) those hitting the wall make for a heap. call: so far from a heap that is high enough they are drawn to it. deep, wide: how far from the wall and from the heap's middle (tiles) a body still belongs to it. pull: tiles farther along the wall the followers go for a heap that is high enough (40: all of them). need: about as many as it takes to come up to the top of that wall (js/render3d.js heapPick; owner, 28 Dec: "The stacked body still looks way too low for the fence"). draw: tiles farther they go for one that is still growing. soft: of the blows on the wall there, how many land. lane: how far from its middle they go over (tiles) */
const WALL_K = window.ZH_TALL ? {} : { wood: .75, gate: .68, palisade: .62, metal: .72, efence: .72 };   /* how high each wall is drawn against its first height (js/render3d.js wallK). Owner, 27 Dec: "we can make the fence and wall shorter" */
const HEAP_TOP = { wood: 1.15, gate: 1.6, palisade: 1.95, metal: 1.65, efence: 1.5 }; for (const k in WALL_K) HEAP_TOP[k] *= WALL_K[k];   /* how high it has to get, in the drawing's units */
const HEAP_HEAVY = new Set(['boss', 'alpha', 'brute', 'riot', 'bloated', 'digger', 'dog', 'leaper', 'raider', 'thrower', 'sporehead', 'rotbomb']);
const HEAPS = { ver: -1, dead: null, map: null, wv: -1, L: [], st: new Map(), flung: new Map(), shut: [] };   /* st: what is not saved, by heap: { next, fire }. flung: bodies thrown off a heap, body id: tick. shut: { x, y, t }, where one was just broken */
const heapWhen = () => (isNight() ? heapNight() + 'n' : S.day + 'd');   /* this night or this day horde, for what is said once */
const heapNight = () => (S.hour < 12 ? S.day - 1 : S.day);
function heapOn() {
  if (window.ZH_HEAP === 0 || (S.lvl || 1) < HEAP.lvl || S.cut) return false;
  if (isNight() && S.bossOn != null) S.heapN = heapNight();
  return dhCalled() || (isNight() && S.heapN === heapNight());
}
const HOUT = { w: null, sig: '', a: new Uint8Array(0) };
function heapOutMap() {   /* 1 for every tile outside the walls, as if every gap were mended: one breach does not turn the town into outside */
  const n = world.edges.size, sig = world.ver + ',' + n; if (HOUT.w === world && HOUT.sig === sig) return HOUT.a; HOUT.w = world; HOUT.sig = sig; const A = HOUT.a = new Uint8Array(COLS * ROWS), Q = [];
  const go = (x, y) => { if (x >= 0 && y >= 0 && x < COLS && y < ROWS && !A[x * ROWS + y]) { A[x * ROWS + y] = 1; Q.push(x, y); } };
  for (let x = 0; x < COLS; x++) { go(x, 0); go(x, ROWS - 1); } for (let y = 0; y < ROWS; y++) { go(0, y); go(COLS - 1, y); }
  while (Q.length) { const y = Q.pop(), x = Q.pop(); if (!Wd.edgeAt(world, 'v', x + 1, y)) go(x + 1, y); if (!Wd.edgeAt(world, 'v', x, y)) go(x - 1, y); if (!Wd.edgeAt(world, 'h', x, y + 1)) go(x, y + 1); if (!Wd.edgeAt(world, 'h', x, y)) go(x, y - 1); }
  return A;
}
function heapOut(e) {   /* which side of a piece is outside: 1 right of or below it, -1 the other, 0 neither. In a fence that does not close, the side away from its middle */
  const A = heapOutMap(), [a, b] = Wd.edgeTiles(e), oa = Wd.inMap(a.x, a.y) && A[a.x * ROWS + a.y], ob = Wd.inMap(b.x, b.y) && A[b.x * ROWS + b.y]; if (!oa && !ob) return 0; if (oa && ob) { const B = fenceBox(); return (e.s === 'v' ? e.x - (B.x0 + B.x1) / 2 : e.y - (B.y0 + B.y1) / 2) >= 0 ? 1 : -1; } return ob ? 1 : -1;
}
const heapKey = (e, o) => `${e.s},${e.x},${e.y},${o}`;   /* o: which side of the line the heap is on, 1 right of or below it */
function heapSide(e, w) { return (e.s === 'v' ? w.x - e.x : w.y - e.y) >= 0 ? 1 : -1; }
function heapJoin(z) {   /* the heap a zombie that dies here falls on, or null */
  if (z.leap && z.leap.heap) return !z.leap.p && heapList().some((h) => h.key === z.leap.heap) ? z.leap.heap : null;   /* killed on the way up: it falls back on the heap. Over the top: it lies inside (heapFell) */
  if (!heapOn() || z.mode === 'zleap' || !world.edges || !world.edges.size || HEAPS.shut.some((q) => tick >= q.t && tick - q.t < HEAP.shut && Math.hypot(q.x - z.w.x, q.y - z.w.y) < 1.2)) return null; const x = Math.floor(z.w.x), y = Math.floor(z.w.y); let f = null, bd = 1e9;
  for (const [s, ex, ey] of [['v', x, y], ['v', x + 1, y], ['h', x, y], ['h', x, y + 1]]) { const e = Wd.edgeAt(world, s, ex, ey); if (!e || e.broken || e.open || !HEAP.need[e.type]) continue; const d = Math.abs(s === 'v' ? z.w.x - ex : z.w.y - ey); if (d < bd && d <= HEAP.deep && heapOut(e) === heapSide(e, z.w)) { bd = d; f = { e, m: wc(e) }; } }
  if (!f) return null; const o = heapSide(f.e, z.w), key = heapKey(f.e, o), H = heapList(), own = H.find((h) => h.key === key); let best = own;
  const o0 = (h) => (h.e.s === 'v' ? z.w.y - h.m.y : z.w.x - h.m.x);   /* how far along the wall from its middle */
  for (const h of H) if (h !== own && h.e.s === f.e.s && h.o === o && Math.hypot(h.m.x - f.m.x, h.m.y - f.m.y) < 1.1 && Math.abs(o0(h)) <= HEAP.wide && h.n > (best ? best.n : 0)) best = h;
  return best ? best.key : key;
}
function heapList() {   /* every heap: { key, e, o, m, n }, looked up again when a body or a wall changes */
  if (HEAPS.ver === bodyVer && HEAPS.dead === S.dead && HEAPS.map === world && HEAPS.wv === world.ver) return HEAPS.L;
  HEAPS.ver = bodyVer; HEAPS.dead = S.dead; if (HEAPS.map !== world) HEAPS.st.clear(); HEAPS.map = world; HEAPS.wv = world.ver; const by = new Map();
  for (const b of S.dead || []) if (b.h) { let h = by.get(b.h); if (!h) { const [s, x, y, o] = String(b.h).split(','), e = Wd.edgeAt(world, s, +x, +y); by.set(b.h, h = e && !e.broken && HEAP.need[e.type] ? { key: b.h, e, o: +o < 0 ? -1 : 1, m: wc(e), n: 0, L: [] } : { n: 0, L: [] }); } h.n++; h.L.push(b); }
  for (const h of by.values()) if (h.e) { h.need = HEAP.need[h.e.type]; h.top = HEAP_TOP[h.e.type]; h.h = h.n < 3 ? 0 : h.top * .92 * Math.min(1, h.n / h.need); }
  HEAPS.L = [...by.values()].filter((h) => h.e); return HEAPS.L;   /* a wall that is down has no heap: its bodies lie on the ground */
}
const heapPull = (e, k) => { if (!(S.dead || []).length || !heapOn()) return 0; const w = { x: Math.floor(k / ROWS) + .5, y: k % ROWS + .5 }, h = heapList().find((q) => q.e === e && q.o === heapSide(e, w));   /* k: the tile they would stand on, so not for those already inside */ return !h || h.n < 2 ? 0 : heapReady(h) ? HEAP.pull : heapSpot(h) ? HEAP.draw : 0; };   /* the crowd comes along the wall to a heap that is high enough (chFoot, 10i-chase.js) */
const heapFell = (z) => { if (z.leap && z.leap.heap && z.leap.p) z.w = { ...z.leap.b }; };
const heapInside = (z) => { const x = Math.floor(z.w.x), y = Math.floor(z.w.y); return !!z.over && Wd.inMap(x, y) && !heapOutMap()[x * ROWS + y]; };   /* it climbed in and is still inside the wall */
function heapY(x, y, part) {   /* how high somebody stands at x, y because of a heap */
  let v = 0; for (const h of heapList()) { if (!h.h) continue; const V = h.e.s === 'v', d = (V ? x - h.e.x : y - h.e.y) * h.o, u = Math.abs(V ? y - h.m.y : x - h.m.x); if (d < 0 || d > .5 || u > .36) continue; v = Math.max(v, h.h * (part ? part(h.key) : 1) * Math.min(1, 1.6 * (1 - d / .5)) * (1 - u * u / .13));   /* about the slope the dead make in js/render3d.js (heapLay) */ } return v;
}
const heapStep1 = (h, n) => Math.max(.15, .36 - n * .035);   /* how far from the wall the first ones stand on a heap of n */
function heapFar(z, e) {   /* called to a heap that is gone, burning or out of reach: it goes back to its own way and does not hit the wall from afar */
  if (!z.heapT || dist(z.w, wc(e)) < HEAP.near) return false; if (z.heapT > tick && z.heapT - tick < 900 && heapList().some((h) => h.e === e && h.n >= HEAP.tell && !(HEAPS.st.get(h.key) || {}).fire && heapSpot(h))) return false;
  z.heapT = 0; z.heapNo = tick + 900; z.wallT = null; z.chF = null; z.mode = 'zmarch'; z.goalT = 0; z.blocked = 0; z.chT = 0; z.stateTicks = 10; return true;
}
function heapPress(z, e, sp) {   /* it is hitting a piece where the dead lie: it steps up on them, close to the wall and to the middle of the heap */
  if (z.human || z.boss || HEAP_HEAVY.has(z.type) || !(S.dead || []).length || !heapOn()) return; const o = heapSide(e, z.w); let h = null; for (const q of heapList()) if (q.o === o && q.n > 1 && q.e.s === e.s && Math.hypot(q.m.x - z.w.x, q.m.y - z.w.y) < (q.e === e && z.heapT > tick ? HEAP.call + 1 : HEAP.press) && (!h || q.n > h.n)) h = q; if (!h) return;
  const V = h.e.s === 'v', c = V ? h.m.y : h.m.x, u = Math.max(-.16, Math.min(.16, (V ? z.w.y : z.w.x) - c)), d = heapStep1(h, h.n), w = V ? { x: h.e.x + h.o * d, y: c + u } : { x: c + u, y: h.e.y + h.o * d }, l = dist(z.w, w); if (l < .05) return; if (h.e !== e && l < .5) z.wallT = h.e;
  if (l > 1) { z.stateTicks = Math.max(z.stateTicks, 20); sp *= 2.6; }   /* called from farther off (heapCall): it comes first, then hits */
  const k = Math.min(1, sp / l), x = z.w.x + (w.x - z.w.x) * k, y = z.w.y + (w.y - z.w.y) * k; if (Wd.walkable(world, Math.floor(x), Math.floor(y), true) && !wallCut(z.w, { x, y })) { z.w.x = x; z.w.y = y; z.moving = l > .12; }
}
const heapState = (h) => { let q = HEAPS.st.get(h.key); if (!q) HEAPS.st.set(h.key, q = { next: tick + HEAP.gap, fire: 0 }); return q; };
const heapWaits = (h) => !!S.heapWait && S.heapWait[h.key] > 0;   /* just warned about */
function heapSpot(h) {   /* where they come down: inside, on a free tile, or null. Not where an Outpost stands: its deck and its shooter are in the way */
  const V = h.e.s === 'v', p = V ? { x: h.e.x - h.o * HEAP.land, y: h.m.y } : { x: h.m.x, y: h.e.y - h.o * HEAP.land }, x = Math.floor(p.x), y = Math.floor(p.y);
  if (!Wd.inMap(x, y) || !Wd.walkable(world, x, y, true) || Wd.buildingAt(world, x, y) || wallAtTile(x, y) || opAt(h.e.s, h.e.x, h.e.y)) return null; return p;
}
function heapLand(h, u = 0) { const p = heapSpot(h); if (p) p[h.e.s === 'v' ? 'y' : 'x'] += Math.max(-.42, Math.min(.42, u + (rnd() - .5) * .3)); return p; }
const heapHigh = (h) => h.n >= h.need;   /* up to the top of the wall, however big the crowd */
const heapReady = (h) => heapHigh(h) && !!S.heapWait && h.key in S.heapWait && !heapWaits(h) && !(HEAPS.st.get(h.key) || {}).fire && !!heapSpot(h);   /* high enough, warned about, and they may go */
function heapQueue(z) {   /* it stands at a heap that is high enough: it waits for its turn to go over and leaves the wall alone. Where nobody can get over (heapSpot) it hits as ever. At one that is growing it is part climbing, part hitting, and only climbing in a crowd big enough to make it grow (heapCrush) */
  if (z.hw && hwHush(z)) { z.stateTicks = 20; return true; }   /* 20i-hollow-night.js */
  if (z.human || z.boss || HEAP_HEAVY.has(z.type) || !(S.dead || []).length || !heapOn()) return false; for (const h of heapList()) if (h.n >= HEAP.tell && Math.hypot(h.m.x - z.w.x, h.m.y - z.w.y) < HEAP.near && heapSide(h.e, z.w) === h.o && heapSpot(h) && (heapHigh(h) || ((HEAPS.st.get(h.key) || {}).crowd || 0) >= HEAP.crush || rnd() > HEAP.soft)) { z.stateTicks = 20; return true; } return false;
}
function heapClimb(z, h) {
  const V = h.e.s === 'v', c = V ? h.m.y : h.m.x, q0 = heapState(h), u = q0.lane = ((q0.lane == null ? rnd() : q0.lane / HEAP.lane / 2 + .5) + .38 + rnd() * .24) % 1 * 2 * HEAP.lane - HEAP.lane;   /* not where the last one went */
  const b = heapLand(h, u); if (!b) return false; const t = V ? { x: h.e.x + h.o * HEAP.lip, y: c + u } : { x: c + u, y: h.e.y + h.o * HEAP.lip };
  z.leap = { heap: h.key, a: { ...z.w }, t, b, y0: heapY(z.w.x, z.w.y), y1: HEAP_TOP[h.e.type] }; z.mode = 'zleap'; z.stateTicks = HEAP.up + HEAP.over + HEAP.rise; z.moving = false; z.wallT = null; z.path = null; z.blocked = 0; z.target = null; z.faceB = b; z.lift = z.leap.y0;
  S.climbs = (S.climbs || 0) + 1; SFX('heap_climb', z.w); if (tick - (HEAPS.groan || -999) > 150 || tick < HEAPS.groan) { HEAPS.groan = tick; SFX('groan', z.w); } return true;
}
function heapStep(z) {   /* up the heap, over the top, down on its face inside and back on its feet; z.lift is its height above the ground */
  const L = z.leap, k = HEAP.up + HEAP.over + HEAP.rise - z.stateTicks, mix = (a, b, t) => { z.w.x = a.x + (b.x - a.x) * t; z.w.y = a.y + (b.y - a.y) * t; }; z.moving = false;
  if (k < HEAP.up) { const t = k / HEAP.up, m = Math.min(1, t / .75); mix(L.a, L.t, m); const y = Math.max(L.y0 * (1 - t), heapY(z.w.x, z.w.y)), q = Math.max(0, (t - .62) / .38), e = q * q * (3 - 2 * q); z.lift = y + (L.y1 - .12 - y) * e; L.r = .45 + .5 * e; L.p = 0;   /* on all fours up the slope, then its hands on the top of the wall and a pull */ }
  else if (k < HEAP.up + HEAP.over) {   /* on its belly across the top (to t = .4), then it tips over and slides down the other side head first */
    const t = (k - HEAP.up) / HEAP.over, V = L.t.x !== L.b.x && Math.abs(L.b.x - L.t.x) > Math.abs(L.b.y - L.t.y), n = V ? L.t.x - Math.sign(L.t.x - L.b.x) * HEAP.lip : L.t.y - Math.sign(L.t.y - L.b.y) * HEAP.lip, c = V ? { x: n, y: L.t.y } : { x: L.t.x, y: n }, j = Math.min(1, t / .4), g = Math.max(0, (t - .4) / .6);
    if (g > 0) mix(c, L.b, g); else mix(L.t, c, j); z.lift = g > 0 ? L.y1 * (1 - g * g * (1.6 - .6 * g)) : L.y1 - .12 * (1 - j); L.r = g > 0 ? -1.15 * Math.sin(Math.PI * Math.min(1, g * 1.05)) : .95 * (1 - j); L.p = 1; z.over = true;   /* saved from here on it counts as inside (heapInside) */ }
  else { z.w.x = L.b.x; z.w.y = L.b.y; z.lift = 0; L.p = 2; L.k = (k - HEAP.up - HEAP.over) / HEAP.rise; }
  if (z.stateTicks <= 0) { z.leap = null; z.lift = 0; z.faceB = null; z.siege = true; z.over = true; z.mode = 'zmarch'; z.goalT = 0; z.stateTicks = 10; z.path = null; z.prey = null; }
}
function heapCall(h, m) {   /* those near a heap that is high enough go over it, also when there is a way in farther on */
  const V = h.e.s === 'v'; let n = 2; for (const z of S.z) { if (z.hp <= 0 || z.human || z.zoo || z.boss || z.leap || HEAP_HEAVY.has(z.type) || z.gt || z.hold || z.held || z.raid || z.heapT > tick || z.heapNo > tick && z.heapNo - tick <= 900 || z.stunT > tick || !(z.mode === 'zmarch' || z.mode === 'zchase' && z.target && z.target.w && dist(z.w, z.target.w) > 4)) continue; if (z.hw && !heapReady(h)) { const g = hwGate(z); if (g && g !== h.e) continue; }   /* his go to his own */
    const d = Math.hypot(z.w.x - m.x, z.w.y - m.y); if (d < HEAP.near || d > HEAP.call || heapSide(h.e, z.w) !== h.o || heapInside(z) || wallCut(z.w, V ? { x: h.e.x + h.o * .2, y: m.y } : { x: m.x, y: h.e.y + h.o * .2 })) continue;
    z.mode = 'zbreak'; z.wallT = h.e; z.chF = m; z.target = null; z.path = null; z.blocked = 0; z.stateTicks = 30; z.heapT = tick + 600; if (--n <= 0) return; }
}
function heapCrush(min) {   /* min: so many at one spot */
  const by = new Map(), own = hwOn() && hwLead() ? hwEdge() : null, his = own && !own.broken && !own.open ? own : null,   /* the Shepherd's dead pile up at his spot only: those held up on the way there made a pile of their own, and his never came (31 Dec) */ ok = (z) => z.hp > 0 && !z.human && !z.zoo && !z.boss && !z.leap && !z.demo && !z.hold && !HEAP_HEAVY.has(z.type) && ['zbreak', 'zmarch', 'zchase'].includes(z.mode), A = S.z.filter(ok); if (A.length < min) return;
  for (const z of A) { const x = Math.floor(z.w.x), y = Math.floor(z.w.y); for (const [s, ex, ey] of [['v', x, y], ['v', x + 1, y], ['h', x, y], ['h', x, y + 1]]) { const e = Wd.edgeAt(world, s, ex, ey), d0 = Math.abs(s === 'v' ? z.w.x - ex : z.w.y - ey), d = d0 + .4 * Math.abs(s === 'v' ? z.w.y - ey - .5 : z.w.x - ex - .5); if (!e || e.broken || e.open || !HEAP.need[e.type] || (his && z.hw && e !== his) || d0 > HEAP.deep || heapOut(e) !== heapSide(e, z.w)) continue; let q = by.get(e); if (!q) by.set(e, q = { e, m: wc(e), z, d, o: heapSide(e, z.w) }); else if (d < q.d) { q.d = d; q.z = z; } } }
  let best = null; for (const q of by.values()) { q.n = 0; for (const z of A) if (Math.abs(z.w.x - q.m.x) < 1.5 && Math.abs(z.w.y - q.m.y) < 1.5 && heapSide(q.e, z.w) === q.o) q.n++; if (q.n < min / 2 || !heapSpot(q)) continue; const k = heapJoin(q.z), h = k && heapList().find((p) => p.key === k); if (!k || q.n < min && !h || h && h.n >= h.need + 2) continue; q.p = q.n + (h ? h.n * 9 : 0); if (!best || q.p > best.p) best = q; }   /* rather where some already lie, and there half the crowd is enough */
  if (best) { best.z.hitT = 9; best.z.hp = 0; bodyAdd(best.z); }
}
/* break every heap within r tiles of w = { x, y } apart: its bodies fly off and lie on the ground, whoever was climbing it falls. a: which way the push goes (radians); left out, away from w.
   Hurts nobody and no wall. Gives back how many it broke (from HEAP.tell bodies on), 0 when there is none; a burning one is left to burn. For HEAP.shut ticks nothing piles up there again. */
function pileBreak(w, r, a) {
  if (!(S.dead || []).length || !world.edges || !world.edges.size) return 0; let n = 0;
  for (const h of heapList()) { const V = h.e.s === 'v', u = Math.max(-.45, Math.min(.45, V ? w.y - h.m.y : w.x - h.m.x)), d = V ? w.x - h.e.x : w.y - h.e.y; if (h.n < HEAP.tell || (HEAPS.st.get(h.key) || {}).fire || Math.hypot(d - h.o * Math.max(0, Math.min(HEAP.deep, d * h.o)), (V ? w.y - h.m.y : w.x - h.m.x) - u) > r) continue; n++; SFX('heap_fall', h.m);
    const out = V ? (h.o > 0 ? 0 : Math.PI) : h.o > 0 ? Math.PI / 2 : -Math.PI / 2, from = V ? { x: h.e.x + h.o * .3, y: h.m.y } : { x: h.m.x, y: h.e.y + h.o * .3 }, go = a == null ? Math.hypot(from.x - w.x, from.y - w.y) > .3 ? Math.atan2(from.y - w.y, from.x - w.x) : out : a;
    for (const b of h.L) { const p = V ? { x: h.e.x + h.o * Math.max(.2, (b.x - h.e.x) * h.o), y: b.y } : { x: b.x, y: h.e.y + h.o * Math.max(.2, (b.y - h.e.y) * h.o) }; let to = null;
      for (let i = 0; i < 9 && !to; i++) { const k = go + (rnd() - .5) * (a == null ? 2.6 : 1.9), l = (HEAP.throw[0] + rnd() * (HEAP.throw[1] - HEAP.throw[0])) * (i < 6 ? 1 : .5), c = Math.cos(k) * l, s = Math.sin(k) * l, q = V ? { x: p.x + h.o * Math.abs(c), y: p.y + s } : { x: p.x + c, y: p.y + h.o * Math.abs(s) };   /* off the wall, never into it */
        if (Math.abs(V ? q.x - h.e.x : q.y - h.e.y) > .55 && Wd.inMap(Math.floor(q.x), Math.floor(q.y)) && Wd.walkable(world, Math.floor(q.x), Math.floor(q.y), true) && !wallCut(p, q)) to = q; }
      delete b.h; delete b.f; if (to) { b.x = Math.round(to.x * 100) / 100; b.y = Math.round(to.y * 100) / 100; } HEAPS.flung.set(b.i, tick); }
    for (const z of S.z) if (z.leap && z.leap.heap === h.key && !z.leap.p) { z.leap = null; z.lift = 0; z.faceB = null; z.mode = 'zmarch'; z.goalT = 0; z.path = null; z.stateTicks = 10; z.stunT = tick + 60; }   /* it was on the way up */
    HEAPS.st.delete(h.key); if (S.heapWait) delete S.heapWait[h.key]; HEAPS.shut = HEAPS.shut.filter((q) => tick >= q.t && tick - q.t < HEAP.shut); HEAPS.shut.push({ ...h.m, t: tick }); }
  if (n) { bodyVer++; for (const [i, t] of HEAPS.flung) if (tick < t || tick - t > 300) HEAPS.flung.delete(i); } return n;
}
const heapSay = (t) => { if (ctOn()) { CT.said.txt = t; CT.said.t = performance.now(); } else if (GT && GT.ph === 'drive' && !GT.auto) gtNews(t, true); else if (tkOn()) TK.news = { txt: t, t: performance.now() }; };   /* driving, leading or at the catapult, the alerts are hidden: the same words on their own line */
function heapDrop(e) {   /* its wall came down: its bodies lie on the ground from now on, also once it is mended */
  let n = 0; for (const b of S.dead || []) if (b.h) { const [s, x, y] = String(b.h).split(','); if (s === e.s && +x === e.x && +y === e.y && !b.f) { delete b.h; n++; } } if (n) bodyVer++;
}
const heapTile = (h) => (h.e.s === 'v' ? { x: h.o > 0 ? h.e.x : h.e.x - 1, y: h.e.y } : { x: h.e.x, y: h.o > 0 ? h.e.y : h.e.y - 1 });
function heapTrench(h) {   /* a set Fire Trench on the heap's tile or beside it, on the same side of the wall */
  const { x, y } = heapTile(h); for (const t of trapMap().values()) if (t.type === 'trench' && t.ch > 0 && Math.abs(t.x - x) <= 1 && Math.abs(t.y - y) <= 1 && heapSide(h.e, { x: t.x + .5, y: t.y + .5 }) === h.o) return t; return null;
}
const heapNear = (x, y) => heapOn() && heapList().some((h) => { if (h.n < 2) return false; const t = heapTile(h); return Math.abs(t.x - x) <= 1 && Math.abs(t.y - y) <= 1 && heapSide(h.e, { x: x + .5, y: y + .5 }) === h.o; });   /* a heap lies on or beside this tile */
function heapTick() {   /* four times a second */
  if (HEAPS.demo) heapDemo();
  if (tick % 15 === 9 && S.heapWait) { const on = new Set(heapList().map((h) => h.key)); for (const k in S.heapWait) if (!on.has(k)) delete S.heapWait[k]; else if (S.heapWait[k] > 0) S.heapWait[k] -= 15; }   /* burnt, carted off or its wall down: a new heap there is warned about again */
  if (tick % HEAP.trample === 39 && heapOn() && !(S.sh && S.sh.practice)) heapCrush(HEAP.crush); else if (tick % HEAP.trample === 9 && S.z.length > 40 && heapOn() && !(S.sh && S.sh.practice)) heapCrush(HEAP.crush * 2);   /* a very big crowd: twice as fast */
  if (tick % 15 !== 9 || !(S.dead || []).length || S.sh && S.sh.practice) return; const on = heapOn(), H0 = new Set(heapList().filter((h) => !h.e.open).map((h) => h.key)); if (S.dead.some((b) => b.f && !H0.has(b.h))) { S.dead = S.dead.filter((b) => !b.f || H0.has(b.h)); bodyVer++; }   /* its wall came down or its gate opened while it burnt: those are gone */ const H = heapList(); if (!H.length) return;
  if (H.some((h) => h.e.open)) { for (const h of H) if (h.e.open) { HEAPS.st.delete(h.key); for (const b of h.L) { delete b.h; delete b.f; } } bodyVer++; return; }   /* a gate thrown wide knocks its heap over */
  for (const h of H) { const q = heapState(h), V = h.e.s === 'v'; q.crowd = 0; for (const z of S.z) if (z.hp > 0 && !z.human && !z.leap && !HEAP_HEAVY.has(z.type) && Math.abs(z.w.x - h.m.x) < 2.2 && Math.abs(z.w.y - h.m.y) < 2.2 && heapSide(h.e, z.w) === h.o) q.crowd++;
    if (q.fire) { if (tick >= q.fire) { q.fire = 0; q.next = tick + HEAP.gap; const gone = new Set(h.L.map((b) => b.i)); S.dead = S.dead.filter((b) => !gone.has(b.i)); bodyVer++; } continue; }
    if (h.L.some((b) => b.f)) { q.fire = tick + HEAP.burn; continue; }   /* loaded while it was burning */
    if (!on) continue;
    if (h.n >= HEAP.tell) { const t = heapTrench(h);
      if (t) { t.ch--; if (t.ch <= 0) Wd.bump(world); q.fire = tick + HEAP.burn; for (const b of h.L) b.f = 1; SFX('crackle', h.m); note('routine', 'The Fire Trench is burning the bodies at the wall.', { at: { ...h.m }, float: '🔥', col: '#ffa040' }); continue; }
      const d = heapWhen(); const first = S.heapTold !== d; if (first) S.heapWait = null; if (!(S.heapWait && h.key in S.heapWait) && heapSpot(h)) { const by = !first && H.some((o) => o !== h && o.key in (S.heapWait || {}) && Math.hypot(o.m.x - h.m.x, o.m.y - h.m.y) < 3);   /* right beside one already warned about: the same time to act, no new message */ if (!first && !by && tick < HEAPS.said) continue;   /* its warning comes when the last one is HEAP.say old, and nobody climbs it before */ S.heapTold = d; (S.heapWait = S.heapWait || {})[h.key] = HEAPS.demo ? 90 : HEAP.hold; const key = h.key; if (!by) HEAPS.said = tick + HEAP.say; if (!by) heapSay(first ? 'Burn the body pile!' : 'Bodies piling up here too'); if (!by) note(first ? 'critical' : 'important', first ? 'Burn the body pile!' : 'Bodies piling up here too', { key: 'heap' + (first ? '' : key), icon: '⚠', at: { ...h.m }, log: 'Bodies are piling up at the wall. Soon zombies can climb over there. A Fire Trench at that spot burns them.', live: () => heapList().some((o) => (first ? o.n >= HEAP.tell : o.key === key)) && heapOn() }); } }
    if (h.n >= HEAP.tell && !heapReady(h) && S.z.length > 40 && heapSpot(h)) heapCall(h, h.m);   /* a big horde gathers where a heap is growing */
    if (!heapHigh(h)) { q.next = Math.max(q.next, tick + 60); continue; } if (heapWaits(h) || tick < q.next && q.next - tick <= HEAP.gap) continue;
    if (S.z.reduce((n, z) => n + (z.leap && z.leap.heap === h.key && z.leap.p !== 2 ? 1 : 0), 0) >= HEAP.many + q.crowd / 8) continue; heapCall(h, h.m); let best = null, bd = HEAP.near;
    for (const z of S.z) { if (z.hp <= 0 || z.human || z.zoo || HEAP_HEAVY.has(z.type) || z.boss || z.gt || z.hold || z.held || z.raid || z.stunT > tick || !(['zbreak', 'zmarch', 'idle'].includes(z.mode) || z.mode === 'zchase' && z.target && z.target.w && (dist(z.w, z.target.w) > 3 || chApart(z, z.target)))) continue;   /* not when somebody is right there to bite */ const dd = Math.hypot(z.w.x - h.m.x, z.w.y - h.m.y); if (dd < bd && heapSide(h.e, z.w) === h.o && !wallCut(z.w, V ? { x: h.e.x + h.o * .1, y: h.m.y } : { x: h.m.x, y: h.e.y + h.o * .1 })) { bd = dd; best = z; } }
    if (best && heapClimb(best, h)) { q.next = tick + (q.crowd > 30 ? HEAP.gap / 2 : HEAP.gap); const d = heapWhen(); if (S.heapOver !== d) { S.heapOver = d; heapSay('They are climbing over'); note('important', '🧟 They are climbing over'); } } }
}
/* for the drawing */
const heapsSeen = () => (S.dead && S.dead.length ? heapList().filter((h) => h.n > 0).map((h) => { h.fire = (HEAPS.st.get(h.key) || {}).fire || 0; return h; }) : []);
/* test towns: a heap from nothing, on the side the player can see best: a crowd at the wall, one of them falls every HEAPS.demo.gap ticks until it is high enough, then they climb */
function heapDemo() {
  const D = HEAPS.demo, h = D.h, V = h.e.s === 'v'; if (D.w !== world || h.e.broken || !heapOn()) { HEAPS.demo = null; return; }
  const L = S.z.filter((z) => z.demo === D.key && z.hp > 0 && !z.leap); if (!L.length) { HEAPS.demo = null; return; }
  const heapN1 = (heapList().find((q) => q.key === D.key) || { n: 0 }).n;
  L.forEach((z, i) => { const n = heapN1, r = i < 2 ? 0 : i < 5 ? 1 : 2 + ((i - 5) / 6 | 0), d = heapStep1(h, n) + r * .42, u = i < 2 ? (i - .5) * .26 : i < 5 ? (i - 3) * .46 : ((i - 5) % 6 - 2.5 + (r % 2) * .3) * .44, w = V ? { x: h.e.x + h.o * d, y: h.m.y + u } : { x: h.m.x + u, y: h.e.y + h.o * d }; z.mode = 'zbreak'; z.wallT = h.e; z.target = z.path = z.col = null; z.stateTicks = 30; z.moving = dist(z.w, w) > .15; if (z.moving) zWalk(z, w, zDef(z).chase * .6); });   /* they press forward and never strike the wall */
  if (tick < D.next || S.dead.filter((b) => b.h === D.key).length >= D.n) return; const F = L.slice(0, 3).filter((z) => heapJoin(z) === D.key); D.next = tick + (F.length ? D.gap : 10); if (F.length) { const z = F[Math.floor(rnd() * F.length)]; z.hitT = 9; z.hp = 0; bodyAdd(z);   /* at once: a frame drawn before the next tick would make a second body */ }
}
function heapTest() {
  if ((S.lvl || 1) < HEAP.lvl) return `Bodies pile up from level ${HEAP.lvl}: load a bigger test town.`; S.dh = null; S.z = S.z.filter((z) => !z.dh && !z.demo); S.hour = 21; S.heapN = heapNight(); S.heapTold = S.heapOver = S.heapWait = null;
  const shut = (h, t) => { const b = heapLand(h); return chOn() && chLab(chMap(), { x: t.x + .5, y: t.y + .5 }) !== chLab(chMap(), b); };   /* with a gap somewhere they walk round to it */
  const c = townCentre(), G = allWalls().filter((e) => e.type === 'gate').map(wc), busy = (h) => (G.some((g) => dist(g, h.m) < 3) ? 99 : 0) + (TREE_SPOTS.some(([x, y]) => dist({ x: x + .5, y: y + .5 }, h.m) < 2.6) ? 50 : 0), H = allWalls().filter((e) => e.edge && !e.broken && !e.open && e.type !== 'gate').map((e) => ({ e, m: wc(e), o: heapOut(e) })).filter((h) => { const t = heapTile(h); return h.o > 0 && heapLand(h) && shut(h, t) && Wd.walkable(world, t.x, t.y, true); }).sort((a, b) => busy(a) - busy(b) || Math.hypot(a.m.x - c.x, a.m.y - c.y) - Math.hypot(b.m.x - c.x, b.m.y - c.y)), h = H[0]; if (!h) return 'The wall has a gap, so they just walk in. Try the level 12 town.';
  const V = h.e.s === 'v', key = heapKey(h.e, h.o), n = HEAP.need[h.e.type] + 1, t = heapTile(h); S.dead = bodies().filter((b) => b.h !== key);
  bodyVer++; HEAPS.st.delete(key); HEAPS.demo = { key, h, n, w: world, next: tick + 90, gap: 75 };
  for (const e of allWalls()) if (!e.broken && dist(wc(e), h.m) < 3) e.hp = e.max;
  for (let i = 0; i < 56; i++) { const d = .5 + (i / 8 | 0) * .6, u = (i % 8 - 3.5) * .45, w = V ? { x: h.e.x + h.o * d, y: h.m.y + u } : { x: h.m.x + u, y: h.e.y + h.o * d }; if (!Wd.walkable(world, Math.floor(w.x), Math.floor(w.y), true)) continue; spawn(null, null, i % 4 === 3 ? 'runner' : 'walker'); const z = S.z[S.z.length - 1]; z.w = w; z.demo = key; z.mode = 'zmarch'; z.siege = true; z.stateTicks = 0; }
  centerOn(h.m.x, h.m.y); return 'Watch the pile grow. Then they climb over.';
}
