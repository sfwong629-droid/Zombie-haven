/* ---------------- the dead pile up against the fence, and the rest climb over ----------------
   Owner, 26 Dec: "When the zombie dead the other can walk over the body and as more die, the body stack become higher and eventually the zombie can go
   over a fence", then "Yes" to a test version of the simple form:
   - only from level HEAP.lvl, on a boss night (until dawn) and while a day horde is on (heapOn). Other nights the dead lie where they fell.
   - a zombie that dies right outside a standing piece of wall belongs to that piece's heap (b.h on the body in S.dead, so it is saved); a bigger heap
     on the next piece of the same line takes it instead. The heap is only the count of those bodies: carting them off or burning them lowers it.
   - with HEAP.need[type] bodies, ordinary zombies near it scramble over one at a time, one every HEAP.gap ticks (mode 'zleap' with z.leap.heap, so every
     rule for a Leaper in the air holds). The big kinds (HEAP_HEAVY) never do. Climbing needs a free tile inside. The wall itself is not touched.
   - one warning a night, HEAP.warn bodies before it is high enough, and one when the first gets over.
   - a set Fire Trench on or next to the heap's tile burns it for one of its uses.
   Drawn by js/render3d.js (syncHeaps). window.ZH_HEAP = 0 switches it off (for studies). Check: tools/qa/body_heap_check.js. */
const HEAP = { lvl: 6, need: { wood: 8, gate: 8, palisade: 11, metal: 14, efence: 14 }, warn: 2, gap: 240, near: 1.6, burn: 260, up: 96, over: 26, rise: 60, land: .75 };
const HEAP_TOP = { wood: 1.15, gate: 1.5, palisade: 1.95, metal: 1.8, efence: 1.7 };   /* how high it has to get, in the drawing's units */
const HEAP_HEAVY = new Set(['boss', 'alpha', 'brute', 'riot', 'bloated', 'digger', 'dog', 'leaper', 'raider']);
const HEAPS = { ver: -1, dead: null, map: null, wv: -1, L: [], st: new Map() };   /* st: what is not saved, by heap: { next, fire } */
const heapNight = () => (S.hour < 12 ? S.day - 1 : S.day);
function heapOn() {
  if (window.ZH_HEAP === 0 || (S.lvl || 1) < HEAP.lvl || S.cut) return false;
  if (isNight() && S.bossOn != null) S.heapN = heapNight();
  return dhCalled() || (isNight() && S.heapN === heapNight());
}
function heapOutLab(M) {   /* the part of the map outside the walls: the biggest one */
  if (M.outLab != null && M.outSig === M.sig) return M.outLab; const n = new Map(); for (const l of M.lab) if (l >= 0) n.set(l, (n.get(l) || 0) + 1);
  let best = -1, bn = 0; for (const [l, c] of n) if (c > bn) { bn = c; best = l; } M.outSig = M.sig; return M.outLab = best;
}
const heapKey = (e, o) => `${e.s},${e.x},${e.y},${o}`;   /* o: which side of the line the heap is on, 1 right of or below it */
function heapSide(e, w) { return (e.s === 'v' ? w.x - e.x : w.y - e.y) >= 0 ? 1 : -1; }
function heapJoin(z) {   /* the heap a zombie that dies here falls on, or null */
  if (!heapOn() || !chOn() || z.mode === 'zleap') return null; const M = chMap(), lab = chLab(M, z.w); if (lab < 0 || lab !== heapOutLab(M)) return null;
  const k = Math.floor(z.w.x) * ROWS + Math.floor(z.w.y); let f = null, bd = 1e9;
  for (const q of M.fronts) if (q.k === k && !q.e.broken && !q.e.open && HEAP.need[q.e.type]) { const d = Math.abs(q.e.s === 'v' ? z.w.x - q.e.x : z.w.y - q.e.y); if (d < bd) { bd = d; f = q; } }
  if (!f) return null; const o = heapSide(f.e, z.w), key = heapKey(f.e, o), H = heapList(), own = H.find((h) => h.key === key); let best = own;
  for (const h of H) if (h !== own && h.e.s === f.e.s && h.o === o && Math.hypot(h.m.x - f.m.x, h.m.y - f.m.y) < 1.1 && h.n > (best ? best.n : 0)) best = h;
  return best ? best.key : key;
}
function heapList() {   /* every heap: { key, e, o, m, n }, looked up again when a body or a wall changes */
  if (HEAPS.ver === bodyVer && HEAPS.dead === S.dead && HEAPS.map === world && HEAPS.wv === world.ver) return HEAPS.L;
  HEAPS.ver = bodyVer; HEAPS.dead = S.dead; if (HEAPS.map !== world) HEAPS.st.clear(); HEAPS.map = world; HEAPS.wv = world.ver; const by = new Map();
  for (const b of S.dead || []) if (b.h) { let h = by.get(b.h); if (!h) { const [s, x, y, o] = String(b.h).split(','), e = Wd.edgeAt(world, s, +x, +y); by.set(b.h, h = e && !e.broken && HEAP.need[e.type] ? { key: b.h, e, o: +o < 0 ? -1 : 1, m: wc(e), n: 0, L: [] } : { n: 0, L: [] }); } h.n++; h.L.push(b); }
  for (const h of by.values()) if (h.e) h.h = heapHigh(h.n);
  HEAPS.L = [...by.values()].filter((h) => h.e); return HEAPS.L;   /* a wall that is down has no heap: its bodies lie on the ground */
}
const heapHigh = (n) => (n < 4 ? 0 : Math.min(1.9, .14 * n));   /* the heap's height against the wall */
function heapY(x, y) {   /* how high somebody stands at x, y because of a heap */
  let v = 0; for (const h of heapList()) { if (!h.h) continue; const V = h.e.s === 'v', d = (V ? x - h.e.x : y - h.e.y) * h.o, u = Math.abs(V ? y - h.m.y : x - h.m.x); if (d < 0 || d > 1.05 || u > .95) continue; v = Math.max(v, h.h * (1 - d / 1.05) * (1 - u * u / .9025)); } return v;
}
const heapState = (h) => { let q = HEAPS.st.get(h.key); if (!q) HEAPS.st.set(h.key, q = { next: tick + HEAP.gap, fire: 0 }); return q; };
function heapLand(h) {   /* where they come down: inside, on a free tile */
  const V = h.e.s === 'v', p = V ? { x: h.e.x - h.o * HEAP.land, y: h.m.y } : { x: h.m.x, y: h.e.y - h.o * HEAP.land }, x = Math.floor(p.x), y = Math.floor(p.y);
  if (!Wd.inMap(x, y) || !Wd.walkable(world, x, y, true) || Wd.buildingAt(world, x, y) || wallAtTile(x, y)) return null; const j = (rnd() - .5) * .5; if (V) p.y += j; else p.x += j; return p;
}
function heapClimb(z, h) {
  const b = heapLand(h); if (!b) return false; const V = h.e.s === 'v', t = V ? { x: h.e.x + h.o * .1, y: h.m.y } : { x: h.m.x, y: h.e.y + h.o * .1 };
  z.leap = { heap: h.key, a: { ...z.w }, t, b, y0: heapY(z.w.x, z.w.y), y1: HEAP_TOP[h.e.type] }; z.mode = 'zleap'; z.stateTicks = HEAP.up + HEAP.over + HEAP.rise; z.moving = false; z.wallT = null; z.path = null; z.blocked = 0; z.target = null; z.faceB = b; z.lift = z.leap.y0;
  S.climbs = (S.climbs || 0) + 1; SFX('groan'); return true;
}
function heapStep(z) {   /* up the heap, over the top, down on its face inside and back on its feet; z.lift is its height above the ground */
  const L = z.leap, k = HEAP.up + HEAP.over + HEAP.rise - z.stateTicks, mix = (a, b, t) => { z.w.x = a.x + (b.x - a.x) * t; z.w.y = a.y + (b.y - a.y) * t; }; z.moving = false;
  if (k < HEAP.up) { const t = k / HEAP.up; mix(L.a, L.t, t); z.lift = L.y0 + (L.y1 - L.y0) * t * t * (3 - 2 * t); L.p = 0; }
  else if (k < HEAP.up + HEAP.over) { const t = (k - HEAP.up) / HEAP.over; mix(L.t, L.b, t); z.lift = L.y1 * (1 - t * t); L.p = 1; }
  else { z.w.x = L.b.x; z.w.y = L.b.y; z.lift = 0; L.p = 2; L.k = (k - HEAP.up - HEAP.over) / HEAP.rise; }
  if (z.stateTicks <= 0) { z.leap = null; z.lift = 0; z.faceB = null; z.siege = true; z.mode = 'zmarch'; z.goalT = 0; z.stateTicks = 10; z.path = null; z.prey = null; }
}
function heapTrench(h) {   /* a set Fire Trench on the heap's tile or beside it */
  const V = h.e.s === 'v', x = V ? (h.o > 0 ? h.e.x : h.e.x - 1) : h.e.x, y = V ? h.e.y : h.o > 0 ? h.e.y : h.e.y - 1, M = chMap(), out = heapOutLab(M);
  for (const t of trapMap().values()) if (t.type === 'trench' && t.ch > 0 && Math.abs(t.x - x) <= 1 && Math.abs(t.y - y) <= 1 && chLab(M, { x: t.x + .5, y: t.y + .5 }) === out) return t; return null;
}
function heapTick() {   /* four times a second */
  if (tick % 15 !== 9 || !(S.dead || []).length || S.sh && S.sh.practice) return; const on = heapOn(), H = heapList(); if (!H.length) return;
  for (const h of H) { const q = heapState(h), need = HEAP.need[h.e.type];
    if (q.fire) { if (tick >= q.fire) { q.fire = 0; q.next = tick + HEAP.gap; const gone = new Set(h.L.map((b) => b.i)); S.dead = S.dead.filter((b) => !gone.has(b.i)); bodyVer++; } continue; }
    if (!on || !chOn()) continue;
    if (h.n >= need - HEAP.warn) { const t = heapTrench(h);
      if (t) { t.ch--; if (t.ch <= 0) Wd.bump(world); q.fire = tick + HEAP.burn; SFX('fire'); note('routine', 'The Fire Trench is burning the bodies at the wall.', { at: { ...h.m }, float: '🔥', col: '#ffa040' }); continue; }
      const d = heapNight() + (isNight() ? 'n' : 'd'); if (S.heapTold !== d) { S.heapTold = d; const key = h.key; note('critical', 'Bodies piling up', { key: 'heap', icon: '⚠', at: { ...h.m }, log: 'Bodies are piling up at the wall. Soon zombies can climb over there.', live: () => heapList().some((o) => o.key === key) && heapOn() }); } }
    if (h.n < need) { q.next = Math.max(q.next, tick + 60); continue; } if (tick < q.next && q.next - tick <= HEAP.gap) continue;
    const M = chMap(), out = heapOutLab(M); let best = null, bd = HEAP.near;
    for (const z of S.z) { if (z.hp <= 0 || z.human || z.zoo || HEAP_HEAVY.has(z.type) || z.boss || z.gt || z.hold || z.held || z.raid || z.stunT > tick || !['zbreak', 'zmarch', 'idle'].includes(z.mode)) continue; const dd = Math.hypot(z.w.x - h.m.x, z.w.y - h.m.y); if (dd < bd && chLab(M, z.w) === out) { bd = dd; best = z; } }
    if (best && heapClimb(best, h)) { q.next = tick + HEAP.gap; const d = heapNight() + (isNight() ? 'n' : 'd'); if (S.heapOver !== d) { S.heapOver = d; note('important', '🧟 They are climbing over'); } } }
}
/* for the drawing */
const heapsSeen = () => (S.dead && S.dead.length ? heapList().filter((h) => h.n > 3).map((h) => { h.fire = (HEAPS.st.get(h.key) || {}).fire || 0; return h; }) : []);
/* test towns: the moment itself, on the side the player can see best */
function heapTest() {
  if ((S.lvl || 1) < HEAP.lvl) return `Bodies pile up from level ${HEAP.lvl}: load a bigger test town.`; S.dh = null; S.z = S.z.filter((z) => !z.dh); S.hour = 21; S.heapN = heapNight(); S.heapTold = S.heapOver = null; if (!chOn()) return 'This town has no wall.';
  const M = chMap(), out = heapOutLab(M), F = M.fronts.filter((f) => f.out === out && f.e.type !== 'gate').map((f) => ({ f, h: { e: f.e, m: f.m, o: heapSide(f.e, { x: (f.k / ROWS | 0) + .5, y: f.k % ROWS + .5 }) } })).filter((q) => q.h.o > 0 && heapLand(q.h)); if (!F.length) return 'No clear stretch of closed wall. Repair the wall first.';
  const c = townCentre(), q = F.sort((a, b) => Math.hypot(a.f.m.x - c.x, a.f.m.y - c.y) - Math.hypot(b.f.m.x - c.x, b.f.m.y - c.y))[0], h = q.h, key = heapKey(h.e, h.o), n = HEAP.need[h.e.type] - 3, x = (q.f.k / ROWS) | 0, y = q.f.k % ROWS;
  for (let i = 0; i < n; i++) { S.dead = bodies(); S.dead.push({ i: S.bodyN = (S.bodyN || 0) + 1, x: x + .5, y: y + .5, t: i % 3 ? 'walker' : 'runner', d: S.day, h: key }); } bodyVer++;
  const V = h.e.s === 'v'; for (let i = 0; i < 30; i++) { const d = 2 + (i / 6 | 0) * .7, u = (i % 6 - 2.5) * .6, w = V ? { x: h.e.x + h.o * d, y: h.m.y + u } : { x: h.m.x + u, y: h.e.y + h.o * d }; if (chLab(M, w) !== out) continue; spawn(null, null, i % 4 === 3 ? 'runner' : 'walker'); const z = S.z[S.z.length - 1]; z.w = w; z.mode = 'zmarch'; z.siege = true; z.stateTicks = 0; }
  centerOn(h.m.x, h.m.y); return 'Bodies are already piled at this wall. A few more and they climb over.';
}
