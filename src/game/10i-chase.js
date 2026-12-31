/* ---------------- zombies go after people, not walls ----------------
   Owner, 22 Dec: "they should be chasing after people behind the wall not just attack the wall for no reason ... if the person is moving, the
   zombie should be trying to move along with the person, try to chase after them, not just keep attacking the same wall"; and: "this should be
   for the zombies that are lower tier. The high tier one will have a little bit of intelligence. Maybe they would try to break the wall down and
   then try to storm the town."
   Two kinds of behaviour when a standing wall is between a zombie and everybody (with a way in, all of them walk in through it, as before):
   - followers (every kind not in CH_SMART): each has a person it is after (z.prey, the nearest). That person's "foot" is the wall piece nearest
     to them, seen from outside. The zombie walks along the wall to it, hits the wall only there, and lets go of it when the person has moved on.
     Spitters, Throwers, Screamers and Lashers do the same and use their reach over the wall when somebody is close enough.
   - breakers (CH_SMART): pay no heed to people they cannot get to. They pick the nearest gate, or with no gate the weakest piece, and stay on it.
   Someone up on a wall platform has that platform's own foot (opUp / opFoot, 09-posts-survivor-ai.js), so the followers gather below them.
   Cheap for big hordes: the way to a foot is one distance table over the map, shared by every zombie that goes there, so a moving person costs
   one table, not a route search per zombie. window.ZH_CHASE = 0 is the rule from before (for studies). */
const CH_SMART = new Set(['brute', 'riot', 'digger', 'alpha', 'boss']);
const CH_REACH = { spitter: 2.8, thrower: 4.4 };
const chReach = (z, s, dd) => (z.type === 'lasher' ? !(z.lashCd > 0) && dd < LASH_R && isRangedS(s) : z.type === 'screamer' ? dd < SCREAM_R * .8 : dd < (CH_REACH[z.type] || 0));   /* near enough to hurt them over the wall */
const CH = { look: 60, foot: 15, keep: 1.5, indoor: 4, give: 1.4, near: 14, press: 40, lose: 9, hit: .95 };   /* foot: ticks between looks at where a person is; indoor: someone in a building counts as this many tiles farther; give: a person's foot this far from where it was when the zombie began on the piece = they moved on; near: table steps (10 a tile) at which a zombie stuck in the crowd hits the piece beside it */
const chOn = () => window.ZH_CHASE !== 0 && !!world.edges && world.edges.size > 0;
const chSmart = (z) => CH_SMART.has(z.type) || !!z.boss;
const CHM = { w: null, ver: -1, sig: '', at: -1e9, lab: new Int16Array(0), go: new Uint8Array(0), fronts: [], fields: new Map(), feet: new WeakMap(), folk: [], folkAt: -1e9 };
const CH_DX = [1, -1, 0, 0, 1, 1, -1, -1], CH_DY = [0, 0, 1, -1, 1, -1, 1, -1];
function chMap() {   /* which tiles hang together for a zombie, the steps between them, and the standing pieces between two parts */
  const M = CHM; if (M.at === tick && M.w === world && M.ver === world.ver) return M;
  if (M.w === world && M.ver === world.ver && tick >= M.at && tick - M.at < 30) return M;
  const sig = Wd.floodSig(world), same = M.w === world && M.sig === sig; M.at = tick; M.w = world; M.ver = world.ver; if (same) return M;   /* a piece broken or mended without a bump is still seen */
  M.sig = sig; const N = COLS * ROWS, lab = M.lab = new Int16Array(N).fill(-1), go = M.go = new Uint8Array(N), ok = new Uint8Array(N);
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (Wd.walkable(world, x, y, true)) ok[x * ROWS + y] = 1;
  const at = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && ok[x * ROWS + y] === 1;
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) { if (!at(x, y)) continue; let m = 0;
    for (let d = 0; d < 8; d++) { const nx = x + CH_DX[d], ny = y + CH_DY[d]; if (!at(nx, ny) || (d > 3 && !(at(nx, y) && at(x, ny))) || !Wd.stepOk(world, x, y, nx, ny, true)) continue; m |= 1 << d; } go[x * ROWS + y] = m; }
  let n = 0; const Q = new Int32Array(N);
  for (let s = 0; s < N; s++) { if (!ok[s] || lab[s] >= 0) continue; let h = 0, t = 0; Q[t++] = s; lab[s] = n;
    while (h < t) { const c = Q[h++], m = go[c]; for (let d = 0; d < 4; d++) if (m & (1 << d)) { const k = c + CH_DX[d] * ROWS + CH_DY[d]; if (lab[k] < 0) { lab[k] = n; Q[t++] = k; } } } n++; }
  M.fronts = []; for (const e of world.edges.values()) { if (e.broken || e.open) continue; const [a, b] = Wd.edgeTiles(e); if (!at(a.x, a.y) || !at(b.x, b.y)) continue; const ka = a.x * ROWS + a.y, kb = b.x * ROWS + b.y; if (lab[ka] === lab[kb]) continue; const m = wc(e);
    M.fronts.push({ e, m, k: ka, out: lab[ka], in: lab[kb] }, { e, m, k: kb, out: lab[kb], in: lab[ka] }); }
  M.fields.clear(); M.feet = new WeakMap(); M.folkAt = -1e9; return M;
}
function chLab(M, w) {   /* the part of the map a point is in; -1 on a building or a wall */
  const x = Math.floor(w.x), y = Math.floor(w.y); return x >= 0 && y >= 0 && x < COLS && y < ROWS ? M.lab[x * ROWS + y] : -1; }
function chLabOf(M, s) {   /* the same for a person: someone in a building is where its door is */
  const l = chLab(M, s.w); if (l >= 0) return l; const b = Wd.buildingAt(world, Math.floor(s.w.x), Math.floor(s.w.y)); if (!b) return -1; const t = Wd.approachTile(b); return chLab(M, { x: t.x + .5, y: t.y + .5 }); }
function chApart(z, s) {   /* true when only a wall broken down would let this zombie get to this person */
  if (z.human || !s || !s.w || !chOn()) return false; const M = chMap(), a = chLab(M, z.w); if (a < 0) return false; const b = chLabOf(M, s); return b >= 0 && a !== b; }
function chField(M, k) {   /* steps (10 a tile, 14 a corner) from every tile to tile k; kept until the walls or buildings change */
  let F = M.fields.get(k); if (F) return F; if (M.fields.size >= 64) M.fields.delete(M.fields.keys().next().value);
  F = new Uint16Array(COLS * ROWS).fill(65535); F[k] = 0; const B = Array.from({ length: 15 }, () => []); B[0].push(k); let left = 1;   /* a ring of 15 buckets: every step costs 10 or 14 */
  for (let g = 0; left > 0; g++) { const L = B[g % 15]; for (let i = 0; i < L.length; i++) { const c = L[i]; left--; if (F[c] !== g) continue; const m = M.go[c];
      for (let d = 0; d < 8; d++) if (m & (1 << d)) { const q = c + CH_DX[d] * ROWS + CH_DY[d], v = g + (d < 4 ? 10 : 14); if (v < F[q]) { F[q] = v; B[v % 15].push(q); left++; } } } L.length = 0; }
  M.fields.set(k, F); return F;
}
function chFoot(M, s, lab) {   /* the piece nearest to a person on the side of part lab: { e, m, k }, or null */
  let H = M.feet.get(s); if (!H) M.feet.set(s, H = new Map()); const o = H.get(lab); if (o && tick >= o.t && tick - o.t < CH.foot) return o.f;
  const sl = chLabOf(M, s), op = typeof opUp === 'function' ? opUp(s) : null, p = op ? opFoot(op) : s.w, was = o && o.f; let best = null, bd = 1e9;
  if (sl >= 0) for (const f of M.fronts) { if (f.out !== lab || f.in !== sl || f.e.broken || f.e.open) continue; const d = Math.hypot(f.m.x - p.x, f.m.y - p.y) - (was && was.e === f.e ? .08 : 0) - heapPull(f.e, f.k); if (d < bd) { bd = d; best = f; } }   /* the piece it had, unless another is clearly nearer (no flicker) */
  H.set(lab, { t: tick, f: best }); return best;
}
function chFolk(M) {   /* everyone a zombie could be after, looked up six times a second for the whole horde */
  if (tick >= M.folkAt && tick - M.folkAt < 10) return M.folk; M.folkAt = tick; M.folk = [];
  for (const s of S.sv) if (s.hp > 0 && s.w && !svDH(s.mode) && s.mode !== 'away' && s.mode !== 'errand' && !boxHid(s)) M.folk.push({ s, x: s.w.x, y: s.w.y, add: insideBuilding(s) ? CH.indoor : 0 });
  return M.folk;
}
const chGone = (s) => !s || s.hp <= 0 || !s.w || svDH(s.mode) || s.mode === 'away' || s.mode === 'errand' || !S.sv.includes(s);
function chPrey(z, M) {   /* the person this one is after: the nearest, but it does not drop somebody for a slightly nearer one */
  if (z.prey && z.preyT > tick && !chGone(z.prey)) return z.prey;
  let best = null, bd = z.siege ? 1e9 : CH.lose; for (const q of chFolk(M)) { const d = Math.hypot(q.x - z.w.x, q.y - z.w.y) + q.add - (q.s === z.prey ? CH.keep : 0); if (d < bd) { bd = d; best = q.s; } }
  z.preyT = tick + CH.look + (z.phase | 0) % 30; z.prey = best; return best;
}
function chHit(z, e, f) { z.wallT = e; z.chF = f.m; z.mode = 'zbreak'; z.stateTicks = 20; z.path = null; z.blocked = 0; z.chT = 0; }
function chGo(z, M, f, sp) {   /* one step along the wall toward front f; there, it starts on the piece. False: no way along (the old march takes over) */
  const F = chField(M, f.k), x = Math.floor(z.w.x), y = Math.floor(z.w.y), k = x * ROWS + y, g = F[k]; if (g === 65535 || g === undefined) return false;
  const far = Math.hypot(f.m.x - z.w.x, f.m.y - z.w.y); if (far < (chSmart(z) ? 1.5 : CH.hit) && g <= 14) { chHit(z, f.e, f); return true; }
  if (!z.chT || g < z.chG - 4) { z.chT = tick; z.chG = g; }
  else if (tick - z.chT > CH.press + 1.8 / sp) {   /* a tile takes 1 / sp ticks */ z.chT = tick; z.chG = g; if (g <= CH.near) { const e = edgeBeside(z, f.m); if (e && M.fronts.some((q) => q.e === e && q.k === k && q.in === f.in)) { chHit(z, e, f); return true; } } if (g <= 40) z.chW = tick + 60 + (z.phase | 0) % 60; }   /* held up by the crowd in front: the piece beside it, if it stands at the wall next to the foot; farther back it stands and waits a moment */
  if (z.chW > tick && g <= 40) { z.moving = false; z.faceW = f.m; return true; }
  if (z.alphaNear) sp *= 1.2; if (litAt(z.w)) sp *= .75; if (!z.dh && !isNight() && !lnWaveOn()) sp *= DAY_SLOW;   /* as followPath */
  let t; const j = ((z.phase * 7.3) % 1 - .5) * .5;
  if (g === 0) { const v = f.e.s === 'v'; t = v ? { x: f.m.x + (x + .5 > f.m.x ? .35 : -.35), y: f.m.y + j } : { x: f.m.x + j, y: f.m.y + (y + .5 > f.m.y ? .35 : -.35) }; }
  else { let bk = k, bg = g; const m = M.go[k]; for (let d = 0; d < 8; d++) if (m & (1 << d)) { const q = k + CH_DX[d] * ROWS + CH_DY[d], c = F[q] + (d < 4 ? 10 : 14); if (F[q] < g && c <= bg + 1) { bg = c - 1; bk = q; } }
    if (bk === k) return false; t = { x: ((bk / ROWS) | 0) + .5 + j, y: bk % ROWS + .5 + ((z.phase * 3.1) % 1 - .5) * .5 }; }
  moveSlide(z, t, sp); return true;
}
function chBreach(z, M, lab) {   /* a breaker's piece: the nearest gate, else the weakest piece; it keeps to its choice */
  const has = (f) => f.out === lab && !f.e.broken && !f.e.open; if (z.brk && tick < z.brkT) { const f = M.fronts.find((q) => q.e === z.brk && has(q)); if (f) return f; }
  const full = new Set(chFolk(M).map((q) => chLabOf(M, q.s))); let best = null, bs = 1e9, gate = false;
  for (const f of M.fronts) { if (!has(f) || !full.has(f.in)) continue; const g = f.e.type === 'gate', d = Math.hypot(f.m.x - z.w.x, f.m.y - z.w.y); if (gate && !g) continue; const sc = g ? d : f.e.hp + d * 6; if ((g && !gate) || sc < bs) { gate = g; bs = sc; best = f; } }
  z.brk = best && best.e; z.brkT = tick + 1800; return best;
}
function chMarch(z, d) {   /* from zmarch, when the zombie sees nobody it can walk to: true = handled */
  if (!chOn()) return false; const M = chMap(), lab = chLab(M, z.w); if (lab < 0) return false;
  if (z.hw) { const f = hwFront(z, M, lab); if (f) return chGo(z, M, f, d.chase * .8); }   /* 20i-hollow-night.js: to the weak spot, all of them */
  if (chSmart(z)) { if (!chFolk(M).length || chFolk(M).some((q) => chLabOf(M, q.s) === lab)) return false;   /* there is a way in (or somebody out here): it storms in */ const f = chBreach(z, M, lab); return !!f && chGo(z, M, f, d.chase * .8); }
  const s = chPrey(z, M); if (!s) { if (!z.siege) { z.mode = 'idle'; z.stateTicks = 40; return true; } return false; }
  const sl = chLabOf(M, s); if (sl < 0 || sl === lab) return false; const f = chFoot(M, s, lab); return !!f && chGo(z, M, f, d.chase * .8);
}
function chSee(z, s) {   /* it notices somebody it cannot walk to */
  z.col = null; if (chSmart(z)) { z.siege = true; z.target = null; if (z.mode !== 'zmarch') { z.mode = 'zmarch'; z.goalT = 0; } return; }
  if (z.prey !== s) SFX('groan'); z.prey = s; z.preyT = tick + CH.look; z.target = null; z.path = null; if (z.mode !== 'zmarch') { z.mode = 'zmarch'; z.goalT = 0; }
}
function chLetGo(z) {   /* a follower at the wall: has its person moved on? Then it leaves the piece and goes along. Somebody in range of a spit or a throw is hit over the wall instead */
  if (z.heapT > tick || (z.hw && hwGate(z) === z.wallT) || chSmart(z) || z.human || tick % 20 !== (z.phase | 0) % 20 || !chOn()) return false;
  const M = chMap(), lab = chLab(M, z.w), s = lab < 0 ? null : chPrey(z, M); if (!s) return false;
  if (!insideBuilding(s) && chReach(z, s, dist(s.w, z.w))) { z.target = s; z.mode = 'zchase'; z.wallT = null; z.path = null; return true; }
  const sl = chLabOf(M, s); if (sl < 0) return false; const f = sl === lab ? null : chFoot(M, s, lab), m = wc(z.wallT);
  if (f && (Math.hypot(f.m.x - m.x, f.m.y - m.y) < 1 || (z.chF && Math.hypot(f.m.x - z.chF.x, f.m.y - z.chF.y) <= CH.give))) return false;
  if (!f && (sl !== lab || insideBuilding(s))) return false;   /* somebody indoors behind a wall built tight round the building: that wall is the way to them */
  z.wallT = null; z.chF = null; z.mode = 'zmarch'; z.goalT = 0; z.blocked = 0; z.chT = 0; return true;
}
