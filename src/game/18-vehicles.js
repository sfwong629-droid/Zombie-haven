/* ---- 3D.109 Vehicles (owner 11 Nov: "Do all three"). From the Explosives and Vehicles study: the Hand Cart is built from the
   start; the Old Car, the Pickup Truck and the Armored Truck are found as wrecks on trips, towed home and restored in a Garage (one
   vehicle in each). A trip can take one vehicle: it costs fuel, wears it, and a worn one can break down on the road (the
   squad walks home). A Mechanic repairs them. Loot bonuses stay small (+20% at most) so vehicles don't rush the late game. ---- */
const VEH = {
  cart:   { name: 'Hand Cart',    icon: '🛒', fuel: 0, loot: 1.1, speed: 1,   seats: 0, safe: 1,   wear: 6,  fix: 2, build: { wood: 6, mat: 2 }, desc: 'No fuel; +10% loot. Runs on complaints.' },
  car:    { name: 'Old Car',      icon: '🚗', fuel: 1, loot: 1.1, speed: .75, seats: 0, safe: 1,   wear: 14, fix: 4, hd: { hp: 60, v: .75, ride: 1 }, restore: { mat: 6, fuel: 1 }, days: 2, desc: '25% shorter trips, +10% loot.' },
  pickup: { name: 'Pickup Truck', icon: '🛻', fuel: 2, loot: 1.2, speed: .6,  seats: 1, safe: .85, wear: 12, fix: 6, hd: { hp: 100, v: 1, ride: 3 }, restore: { mat: 12, fuel: 2 }, days: 3, desc: '40% shorter trips, +20% loot, 1 more seat.' },
  van:    { name: 'Armored Truck', icon: '🚚', fuel: 4, loot: 1.2, speed: .55, seats: 1, safe: .5,  wear: 10, fix: 10, hd: { hp: 170, v: 1.1, ride: 3 }, restore: { mat: 20, stone: 6, fuel: 3 }, days: 4, desc: '45% shorter trips, +20% loot, 1 more seat, half the injuries.' },
  moto:   { name: 'Motorcycle', icon: '🏍️', fuel: 2, loot: 1, speed: 1, seats: 0, safe: 1, wear: 0, fix: 5, bait: 1, hd: { hp: 100, v: 1, ride: 0 }, restore: { mat: 8, fuel: 1 }, days: 2, desc: 'Leads zombies away at a horde.' },   /* 27 Dec: 18e-bait.js. bait: not for trips */
};
/* hd: against a horde (18c-truck.js): its health, its speed next to the pickup's, and how many ride along */
const VEH_FIND = { van: { lvl: 10, at: ['military', 'mall'], ch: .2 }, pickup: { lvl: 7, at: ['gasstation', 'mall'], ch: .22 }, car: { lvl: 4, at: ['houses', 'gasstation'], ch: .3 }, moto: { lvl: 10, at: ['gasstation', 'mall'], ch: .2 } };   /* a better one every few levels; the fourth trip to one of its places has it for sure */
const vehOf = (k) => (S.veh || {})[k];
const vehOut = (k) => trkRide().length > 0 && GT.k === k;   /* driving out there right now (18c-truck.js) */
const vehReady = (k) => { const v = vehOf(k); return !!(v && !vehOut(k) && !v.broken && !(v.restoring > 0) && !v.waiting && (S.fuel || 0) >= VEH[k].fuel); };
const vehWhyNot = (k) => { const v = vehOf(k); if (!v) return 'Not found yet'; if (vehOut(k)) return 'Out driving'; if (v.waiting) return 'Waiting at the gate: needs a free Garage' + (v.need ? ' and ' + v.need : ''); if (v.restoring > 0) return `Being restored: ${v.restoring} day${v.restoring > 1 ? 's' : ''} left`; if (v.broken) return 'Broken down: needs a repair'; if ((S.fuel || 0) < VEH[k].fuel) return `Needs ${VEH[k].fuel} fuel`; return ''; };
const garageRoom = () => garages().length - vehHome().length;
const vehSeats = () => (expSel.veh && VEH[expSel.veh] && vehReady(expSel.veh) && !(EXP_DEFS[expSel.dest] || {}).stronghold ? VEH[expSel.veh].seats : 0);
const expMax = () => ((EXP_DEFS[expSel.dest] || {}).stronghold) ? shCap(!!EXP_DEFS[expSel.dest].raid) : EXP_MAX_SQUAD + vehSeats();   /* 3D.114 strongholds up to 6, raids up to 8 */
const vehLoot = (t) => (t.veh && !t.vehBroke ? VEH[t.veh].loot : 1);
const vehSafe = (t) => (t.veh && !t.vehBroke ? VEH[t.veh].safe : 1);
function vehBuildCart() { if (vehOf('cart')) return false; const c = VEH.cart.build; if ((S.wood || 0) < c.wood || S.mat < c.mat) { say(`A Hand Cart needs ${c.wood} wood and ${c.mat} scrap.`); return false; } S.wood -= c.wood; S.mat -= c.mat; S.veh = S.veh || {}; S.veh.cart = { wear: 0 }; say('🛒 The Hand Cart is ready for trips.', true); ui(); return true; }
function vehRepair(k) { const v = vehOf(k); if (!v || !v.broken) return false; const cost = VEH[k].fix; if (!S.sv.some((q) => q.job === 'Mechanic' && q.hp > 0) && k !== 'cart') { say('Repairs need a Mechanic in the Haven.'); return false; } if (S.mat < cost) { say(`The repair needs ${cost} scrap.`); return false; } S.mat -= cost; v.broken = false; v.wear = 20; if (GT && GT.ph === 'wreck' && GT.k === k) { GT = null; S.nodeVer = (S.nodeVer || 0) + 1; } say(`🔧 The ${VEH[k].name} is running again.`, true); SFX('garage', vehSpot(k)); ui(); return true; }
function vehDepart(t, k) {   /* called when a trip leaves */
  if (!k || !VEH[k] || VEH[k].bait || !vehReady(k) || (EXP_DEFS[t.dest] || {}).stronghold) return; t.veh = k; S.fuel -= VEH[k].fuel; t.dur = Math.round(t.dur * VEH[k].speed);
  t.log.push(`They took the ${VEH[k].name}.`); if (k !== 'cart' && vehDrive(k, false, null, t.members.map((m) => m.id)) && !S.drive.next) vehSeats2();
}
function vehStage(t) {   /* each stage a worn vehicle may break down */
  if (!t.veh || t.vehBroke) return; const v = vehOf(t.veh); if (!v) return; const ch = Math.max(0, (v.wear - 50) / 400);
  if (rnd() < ch) { t.vehBroke = true; v.broken = true; t.dur = Math.round(t.dur / VEH[t.veh].speed); t.log.push(`Stage ${t.stage}: the ${VEH[t.veh].name} broke down. The squad leaves it and walks; someone will tow it home.`); }
}
function vehFind(t) {   /* last stage of a trip: a wreck that might run again */
  if (t.found) return; const L = S.lvl || 1, old = S.vehTry, T = S.vehTry = typeof old === 'number' ? { pickup: old } : old || {};   /* up to 3D.702 a number, for the pickup alone */
  for (const [k, f] of Object.entries(VEH_FIND)) { if (vehOf(k) || L < f.lvl || !f.at.includes(t.dest)) continue; T[k] = (T[k] || 0) + 1;
    if (T[k] > 3 || rnd() < f.ch) { t.found = k; delete T[k]; t.log.push(`They found ${/^[AEIOU]/.test(VEH[k].name) ? 'an' : 'a'} ${VEH[k].name} that might run again, and towed it home.`); return; } }
}
function vehArrive(k, why) {   /* a found vehicle reaches the Haven: restored in a free Garage, or it waits at the gate */
  S.veh = S.veh || {}; S.veh[k] = { wear: 30, waiting: true }; vehStartRestore(k); const v = S.veh[k];
  note('important', `${VEH[k].icon} ${why}: ${/^[AEIOU]/.test(VEH[k].name) ? 'an' : 'a'} ${VEH[k].name}! ` + (v.waiting ? `It waits at the gate until there is a free Garage${v.need ? ' and ' + v.need : ''}.` : `A Garage is restoring it (${v.restoring} days).`), { icon: VEH[k].icon });
}
function vehStartRestore(k) { const v = vehOf(k); if (!v || !v.waiting) return; if (garageRoom() <= 0) { v.need = ''; return; }
  const c = VEH[k].restore, miss = Object.entries(c).filter(([r, n]) => (r === 'mat' ? S.mat : S[r] || 0) < n); if (miss.length) { v.need = miss.map(([r, n]) => `${n} ${RES_NAME[r] || r}`).join(', '); return; }
  for (const [r, n] of Object.entries(c)) { if (r === 'mat') S.mat -= n; else S[r] -= n; } v.waiting = false; v.need = ''; v.restoring = VEH[k].days; }
function vehDaily() { for (const k of Object.keys(VEH)) { const v = vehOf(k); if (!v) continue; if (v.waiting) vehStartRestore(k);
    else if (v.restoring > 0) { v.restoring -= S.sv.some((q) => q.job === 'Mechanic' && q.hp > 0) ? 2 : 1; if (v.restoring <= 0) { v.restoring = 0; note('important', `${VEH[k].icon} The ${VEH[k].name} is restored${VEH[k].bait ? '' : ' and ready for trips'}${VEH[k].hd ? `. When a horde comes, tap ${!VEH[k].bait ? 'Drive out' : ['van', 'pickup', 'car'].some(vehReady) ? 'Drive out and pick it' : 'Ride out'}` : ''}.`, { icon: VEH[k].icon }); } } } }
const vehStand = () => { for (const q of S.sv) if (!q.rideIn) { delete q.gtRide; delete q.gtDrive; } };   /* nobody in town sits in a vehicle, but for those riding in (at a horde the crew is out of S.sv) */
function vehReturn(t) {
  vehStand();   /* out of the seats they left in, whatever became of the drive */
  if (t.veh) { const v = vehOf(t.veh); if (v) { v.wear = Math.min(100, (v.wear || 0) + VEH[t.veh].wear * (t.dest === 'military' ? 1.5 : 1)); if (v.wear >= 100) v.broken = true; } if (!t.vehBroke && t.veh !== 'cart') { const L = S.sv.filter((q) => q.hp > 0 && q.mode === 'free' && t.members.some((m) => m.id === q.id)); if (vehDrive(t.veh, true, null, L.map((q) => q.id))) { for (const q of L) { q.mode = 'away'; q.rideIn = 1; q.path = null; q.target = null; q.why = 'Riding home'; } vehSeats2(); } } }   /* they come home in it, and climb out at the Garage */
  if (t.found) oweIn('veh', [t.found, 'The squad brought home'], 1200);
}
/* ---- 26 Dec: the garage the vehicles stand in, and the drive out of it and back (Sik Fai: "I would rather have a good graphic building that hold the actual truck and
   for the truck to park at in the town. It will look seamless from the truck driving out to the truck driving back"). One and the same vehicle: it stands in its bay, pulls out nose first,
   goes through a gate and down the road; coming home it swings past its bay and backs in. vehSpot says where each one stands, S.drive is the one that is on its way; the renderer
   (syncVehicles) only draws what is here. */
const garages = () => world.buildings.filter((b) => b.type === 'garage' && !b.unpaid && !b.burnt);
const vehHome = () => Object.keys(VEH).filter((k) => k !== 'cart' && vehOf(k) && !vehOf(k).waiting);
function vehBay(k) {   /* its own Garage: one each, and it keeps it (b.veh) while the others come and go */
  if (moving && moving.veh === k) return null;   /* lifted for a move: it comes down with its vehicle */
  const G = garages(); let b = G.find((q) => q.veh === k); if (!b) { const H = vehHome(); b = G.find((q) => !q.veh || !H.includes(q.veh)); }
  if (b) { b.veh = k; for (const q of world.buildings) if (q !== b && q.veh === k) delete q.veh; } return b || null; }
const VEH_IN = { car: .045, pickup: .01, van: 0, moto: .06 };   /* how far before the middle of its tile it stands, so that its nose is level with the front */
function vehSpot(k) {   /* where it stands: its middle, which way its nose points, and the open spot in front of it */
  const b = vehBay(k); if (!b) return null; const r = ((b.rot | 0) & 3) * Math.PI / 2, c = Math.cos(r), n = Math.sin(r), cx = b.x + b.w / 2, cy = b.y + b.h / 2, at = (z) => ({ x: cx + n * z, y: cy + c * z }); return { ...at(VEH_IN[k]), yaw: Math.PI / 2 - r, b, f: at(1) }; }
const vehFree = (p) => Wd.inMap(Math.floor(p.x), Math.floor(p.y)) && Wd.walkable(world, Math.floor(p.x), Math.floor(p.y));
const vehOpen = (a, b) => { let x = Math.floor(a.x), y = Math.floor(a.y); for (let i = 1; i <= 8; i++) { const u = Math.floor(a.x + (b.x - a.x) * i / 8), v = Math.floor(a.y + (b.y - a.y) * i / 8); if ((u !== x || v !== y) && Wd.edgeBetween(world, x, y, u, v)) return false; x = u; y = v; } return true; };   /* no fence on the line from a to b */
function vehLine(P, rev) {   /* corners rounded off, then a point every fifth of a tile with the way the nose points there: [x, y, yaw] */
  for (let n = 0; n < 3; n++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; Q.push({ x: a.x * .75 + b.x * .25, y: a.y * .75 + b.y * .25 }, { x: a.x * .25 + b.x * .75, y: a.y * .25 + b.y * .75 }); } Q.push(P[P.length - 1]); P = Q; }
  const O = [[P[0].x, P[0].y]]; let need = .2; for (let i = 1; i < P.length; i++) { let a = P[i - 1]; const b = P[i]; let d = dist(a, b); while (d >= need) { a = { x: a.x + (b.x - a.x) * need / d, y: a.y + (b.y - a.y) * need / d }; O.push([a.x, a.y]); d -= need; need = .2; } need -= d; } const e = P[P.length - 1]; if (O.length < 2 || need < .19) O.push([e.x, e.y]);
  return O.map((q, i) => { const a = O[Math.max(0, i - 1)], b = O[Math.min(O.length - 1, i + 1)]; return [q[0], q[1], Math.atan2(b[1] - a[1], b[0] - a[0]) + (rev ? Math.PI : 0)]; }); }
const mids = (p) => p.slice(1).map((q, i) => ({ x: (p[i].x + q.x) / 2, y: (p[i].y + q.y) / 2 }));   /* through the middle of each step between tiles: stairs become a slant, a gate is met in its middle */
function vehRoute(k, far) {   /* from its bay to far: { s: its spot, way: points } or null */
  const s = vehSpot(k), at = s && { x: Math.floor(s.f.x), y: Math.floor(s.f.y) }; if (!s || !vehFree(s.f) || !vehOpen(s, s.f) || Wd.buildingAt(world, at.x, at.y)) return null;   /* shut in: no drive to see, it leaves all the same */ const end = { x: Math.floor(far.x), y: Math.floor(far.y) };
  const m = farmVia(), p = at.x === end.x && at.y === end.y ? [] /* the gate is right in front of it */ : far.road && m ? (() => { const a = Wd.findPath(world, at, m), b = Wd.findPath(world, m, end); if (!a || !b) return Wd.findPath(world, at, end); const o = [at]; for (const q of [...a, ...b]) { const z = o[o.length - 2]; if (z && z.x === q.x && z.y === q.y) o.pop(); else o.push(q); } return o.slice(1); /* and never back the way it came */ })() : Wd.findPath(world, at, end); { const z = p && (p.length ? p[p.length - 1] : at); if (!z || z.x !== end.x || z.y !== end.y) return null; }   /* findPath stops beside a tile that is built on */
  const T0 = [at, ...p].map((q) => ({ x: q.x + .5, y: q.y + .5 })); return { s, way: [{ x: s.x, y: s.y }, { x: s.x + (s.f.x - s.x) * .9, y: s.y + (s.f.y - s.y) * .9 }, s.f, ...mids(T0), { x: far.x, y: far.y }] }; }
const vehRoadEnd = () => ({ x: COLS - .5, y: Wd.HWY_Y + .5, road: 1 });
function vehDrive(k, back, from, crew) {   /* out to the highway, or home from there. crew: who sits in it */
  const D = S.drive, on = D && D.path && D.path.length > 1 && D.path[0].a !== undefined, who = crew && crew.length ? crew.slice(0, 4) : undefined;
  if (on && back && D.next) { delete D.next; return false; }   /* it had not left yet */
  const d = on && back && D.k === k && !D.back ? vehBack(D) : vehWay(k, back, from || vehRoadEnd()); if (!d) return false; d.crew = who;
  if (on && !back) { D.next = d; return true; }   /* another one is still on its way in: this one waits for it */ if (on && D.k !== k) driveEnd(); S.drive = d; return true; }
function vehBack(D) {   /* called home on the way out: it turns round where it is */
  const p = driveAt(D), c = Math.cos(p.yaw), n = Math.sin(p.yaw), at = (a, b) => ({ x: p.x + c * a - n * b, y: p.y + n * a + c * b }); let d = null;
  if (D.i < 14 && !D.on) { const path = D.path.slice(0, Math.floor(D.i) + 1).reverse(); path.unshift({ x: p.x, y: p.y, a: p.yaw }); return { k: D.k, back: 1, i: 0, v: 0, cut: -1, path: path.length > 1 ? path : [...path, path[0]] }; }   /* hardly out of its bay: straight back in */
  for (const s of [1, -1]) { const side = at(.5, s), up = at(.8, s * .4); if (!d && vehFree(side) && vehFree(up) && vehOpen(p, side)) d = vehWay(D.k, true, side, up, { x: p.x, y: p.y }); }
  d = d || vehBend(p, (...L) => vehWay(D.k, true, ...L)); if (d) d.v = D.v * .5; return d; }
const vehShut = (a, b) => { const e = Wd.edgeBetween(world, Math.floor(a.x), Math.floor(a.y), Math.floor(b.x), Math.floor(b.y)); return !!e && !e.broken && e.type !== 'gate'; };   /* a piece of fence that still stands */
function vehWay(k, back, far, ...past) {   /* the line itself, between its bay and far (and on through past: out of a gate) */
  const R = vehRoute(k, far); if (!R) return null; R.way.push(...past); let path, cut = -1;
  if (!back) path = vehLine(R.way); else { const W = R.way.slice().reverse(), s = R.s;
    { W.pop(); W.pop(); const f = s.f, c = Math.cos(s.yaw), n = Math.sin(s.yaw), a = W[W.length - 2] || W[0], come = { x: f.x - a.x, y: f.y - a.y };
      const side = [[-n, c], [n, -c], [c, n]].map(([x, y]) => ({ x: f.x + x * 1.15, y: f.y + y * 1.15, on: x * come.x + y * come.y })).filter((q) => q.on > -.3 * Math.hypot(come.x, come.y) && vehFree(q) && vehOpen(f, q)).sort((p, q) => q.on - p.on)[0];   /* past the bay, on the side it is already heading for, or straight out in front of it */
      if (side) { const A = vehLine([...W, side]), B = vehLine([side, f, { x: s.x + (f.x - s.x) * .9, y: s.y + (f.y - s.y) * .9 }, { x: s.x, y: s.y }], true); B[0][2] = A[A.length - 1][2]; cut = A.length - 1; path = [...A, ...B.slice(1)]; }
      else { const A = vehLine(W.length > 1 ? W : [W[0], f]), B = vehLine([f, { x: s.x + (f.x - s.x) * .9, y: s.y + (f.y - s.y) * .9 }, { x: s.x, y: s.y }], true); cut = A.length - 1; path = [...A, ...vehSpin(A[cut], A[cut][2], B[0][2]), ...B]; }   /* no room to pass: it turns round in front, then backs in */ } }
  const q2 = (v) => Math.round(v * 1000) / 1000; return vehMark({ k, back: back ? 1 : 0, i: 0, v: 0, cut, path: path.map(([x, y, a]) => ({ x: q2(x), y: q2(y), a: q2(a) })) }); }
/* ---- the town changes while it rolls: a building on its road, a gate that is a fence now, its Garage somewhere else ---- */
function vehBad(d) {   /* what stands on the rest of its line: tiles and pieces of fence */
  const L = []; let x = null, y = null; for (let i = Math.floor(d.i); i < d.path.length; i++) { const u = Math.floor(d.path[i].x), v = Math.floor(d.path[i].y); if (u === x && v === y) continue; if (x !== null) { if (!Wd.walkable(world, u, v)) L.push(u + ',' + v); if (vehShut({ x, y }, { x: u, y: v })) L.push(`${x},${y}>${u},${v}`); } x = u; y = v; } return L; }
function vehMark(d) { d.ver = world.ver; d.was = vehBad(d); return d; }   /* what its line clips from the start doesn't count */
function vehSpin(at, a, b) {   /* turning on the spot, from a to b */ const t = gtTurn(a, b), n = Math.ceil(Math.abs(t) / .25), O = []; for (let i = 1; i < n; i++) O.push([at[0], at[1], a + t * i / n]); return O; }
function vehBend(p, make) {   /* on from where it is, make(...points up to p): straight ahead, else round to one side; the smoothest of them */
  const c = Math.cos(p.yaw), n = Math.sin(p.yaw), at = (a, b) => ({ x: p.x + c * a - n * b, y: p.y + n * a + c * b }), o = { x: p.x, y: p.y }; let best = null, bend = 9;
  for (const L of [[at(.6, 0), o], [at(.5, 1), at(.8, .4), o], [at(.5, -1), at(.8, -.4), o], [o]]) { if (L.some((q, i) => i < L.length - 1 && !(vehFree(q) && vehOpen(L[i + 1], q)))) continue; const d = make(...L); if (!d) continue; let m = L.length > 1 ? Math.abs(gtTurn(p.yaw, d.path[0].a)) : .4; for (let i = 1; i < Math.min(16, d.path.length); i++) m = Math.max(m, Math.abs(gtTurn(d.path[i - 1].a, d.path[i].a))); if (m < bend - .3) { bend = m; best = d; } if (bend < .6) break; }
  if (best) { const q = best.path[0], T = [[p.x, p.y, p.yaw], ...vehSpin([p.x, p.y], p.yaw, q.a)].map(([x, y, a]) => ({ x, y, a })); if (T.length > 1) { best.path.unshift(...T); if (best.cut >= 0) best.cut += T.length; } } return best; }
function vehLook(d, gates) {   /* false: there is no way any more. gates: where it may leave the town, else the end of its line */
  if (d.ver === world.ver || (moving && moving.veh === d.k)) return true; const back = d.back, s = back && vehSpot(d.k), e = d.path[d.path.length - 1], gone = s && Math.hypot(s.x - e.x, s.y - e.y) > .1; d.ver = world.ver; if (!d.was) { vehMark(d); return true; } if (d.back ? !s || (!gone && vehBad(d).every((q) => d.was.includes(q))) : vehBad(d).every((q) => d.was.includes(q))) return true;
  const p = driveAt(d); let r = null; if (back) r = vehBend(p, (...L) => vehWay(d.k, true, ...L)); else for (const g of gates || [{ ix: e.x, iy: e.y }]) { const a = { x: Math.floor(g.ix), y: Math.floor(g.iy) };
    r = vehBend(p, (...L) => { const o = { x: Math.floor(L[0].x), y: Math.floor(L[0].y) }, w = o.x === a.x && o.y === a.y ? [] : Wd.findPath(world, o, a); const z = w && (w.length ? w[w.length - 1] : o); if (!z || z.x !== a.x || z.y !== a.y) return null; return vehMark({ i: 0, cut: -1, path: vehLine([...L.slice().reverse(), ...mids([o, ...w].map((q) => ({ x: q.x + .5, y: q.y + .5 }))), { x: g.ix, y: g.iy }, ...(g.x === undefined ? [] : [{ x: g.x, y: g.y }])]).map(([x, y, a]) => ({ x, y, a })) }); }); if (r) { d.to = g; break; } }
  if (!r) return false; Object.assign(d, { path: r.path, i: 0, cut: r.cut, was: r.was, turned: 0, on: 1 }); return true; }
const DRV = { v: .055, slow: .022, acc: .0009 };
function driveStep(d) {   /* one tick along its line; true at the end */
  const N = d.path.length - 1, L = .2, stop = (d.cut > d.i ? d.cut : N) - d.i, bay = d.back ? (d.cut >= 0 && d.i >= d.cut) : d.i < 8 && !d.on; let want = Math.min(bay ? DRV.slow : DRV.v, Math.sqrt(2 * DRV.acc * Math.max(0, stop) * L) + .003); if (!d.back) want = bay ? DRV.slow : DRV.v; if (!bay) want *= d.f || 1;
  if (d.wait > 0) { d.wait--; d.v = 0; return false; } d.v = d.v < want ? Math.min(want, d.v + DRV.acc) : Math.max(want, d.v - DRV.acc * 1.6); d.i = Math.min(N, d.i + d.v / L); if (d.cut >= 0 && !d.turned && d.i >= d.cut) { d.i = d.cut; d.turned = 1; d.v = 0; d.wait = 14; } return d.i >= N - .001; }
const vehCrew = () => { const D = S.drive; if (!D || !D.crew) return []; return D.crew.map((id) => S.sv.find((q) => q.id === id && q.rideIn) || (S.trip && S.trip.members.find((q) => q.id === id))).filter(Boolean); };
function vehSeats2() { const p = driveAt(S.drive); vehCrew().forEach((q, i) => { if (i) q.gtRide = i; else q.gtDrive = 1; q.w = { x: p.x, y: p.y }; }); }   /* the first drives, the others ride */
const driveAt = (d) => { const i = Math.min(d.path.length - 2, Math.floor(d.i)), f = d.i - i, a = d.path[i], b = d.path[i + 1]; return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, yaw: a.a + gtTurn(a.a, b.a) * f }; };
function driveTick() { const d = S.drive; if (!d) return; if (!d.path || d.path.length < 2 || d.path[0].a === undefined) { driveEnd(); return; }   /* a drive saved by an older version */ if (!vehLook(d)) { driveEnd(); return; } const end = driveStep(d); if (d.crew) { const p = driveAt(d); for (const q of vehCrew()) { q.w.x = p.x; q.w.y = p.y; } } if (end) driveEnd(); }
function driveEnd() { const d = S.drive; for (const q of vehCrew()) { delete q.gtRide; delete q.gtDrive; } S.drive = null; vehClimb(d && VEH[d.k] ? vehSpot(d.k) : null); vehStand(); if (d && d.next) { const n = vehWay(d.next.k, false, vehRoadEnd()); if (n) { n.crew = d.next.crew; S.drive = n; vehSeats2(); } } }
function vehClimb(s) {   /* whoever rode home climbs out beside the bay */
  S.sv.filter((q) => q.rideIn).forEach((q, i) => { delete q.rideIn; delete q.gtRide; delete q.gtDrive; delete q.gtAim; const p = s && vehFree(s.f) ? { x: s.f.x + (i % 2 ? .25 : -.25), y: s.f.y + (i > 1 ? .25 : -.2) } : q.w; q.w = { ...p }; if (q.hp > 0 && q.mode === 'away') enterFree(q, 0); }); }
function vehLoad() { for (const q of S.sv) { delete q.gtRide; delete q.gtDrive; } if (!S.drive && !S.sv.some((q) => q.rideIn)) return; const d = S.drive; for (const q of (S.trip && S.trip.members) || []) { delete q.gtRide; delete q.gtDrive; } S.drive = null; vehClimb(d && d.back && VEH[d.k] ? vehSpot(d.k) : null); }   /* a town closed in the middle of a drive opens with it done: home and out of the vehicle, or on the road */
const vehSeen = () => {   /* for the renderer: every motor vehicle that is in town, and where */
  const D = S.drive, out = []; for (const k of vehHome()) { if (D && D.k === k) continue; if (GT && GT.real && GT.k === k) continue; const t = S.trip; if (t && t.veh === k && !(D && D.next && D.next.k === k)) continue; const s = vehSpot(k); if (s) out.push({ k, x: s.x, y: s.y, yaw: s.yaw, tint: vehOf(k).restoring > 0, up: vehOf(k).restoring > 0 || vehOf(k).broken }); }
  if (D && D.path && D.path.length > 1 && D.path[0].a !== undefined) out.push({ k: D.k, ...driveAt(D), go: 1, v: D.v }); return out; };
function vehCard() {   /* the Explore screen: pick a vehicle for the trip, build the cart, repair */
  const d = EXP_DEFS[expSel.dest] || {}; if (d.stronghold) return '';
  const own = Object.keys(VEH).filter((k) => vehOf(k)); if (expSel.veh && !vehReady(expSel.veh)) expSel.veh = null;
  const btn = (k) => { const ok = vehReady(k), why = vehWhyNot(k), v = vehOf(k); return `<button class="vehB ${expSel.veh === k ? 'on' : ''}" data-veh="${k}" ${ok ? '' : 'disabled'} title="${esc(why || VEH[k].desc)}">${VEH[k].icon} ${VEH[k].name}<small>${ok ? (VEH[k].fuel ? VEH[k].fuel + ' fuel · ' : '') + 'wear ' + Math.round(v.wear || 0) + '%' : esc(why)}</small></button>`; };
  const extra = []; if (!vehOf('cart')) extra.push(`<button class="vehB" data-vbuild="cart">🛒 Build a Hand Cart<small>${VEH.cart.build.wood} wood · ${VEH.cart.build.mat} scrap</small></button>`);
  for (const k of own) if (vehOf(k).broken) extra.push(`<button class="vehB" data-vfix="${k}">🔧 Repair the ${VEH[k].name}<small>${VEH[k].fix} scrap${k === 'cart' ? '' : ' · needs a Mechanic'}</small></button>`);
  return `<div class="etLine vehLine"><span class="etK">Vehicle</span><button class="vehB ${!expSel.veh ? 'on' : ''}" data-veh="">🚶 On foot</button>${own.filter((k) => !VEH[k].bait || vehOf(k).waiting || vehOf(k).restoring > 0).map(btn).join('')}${extra.join('')}</div>${expSel.veh ? `<div class="sm">${esc(VEH[expSel.veh].desc)}</div>` : ''}`;
}
