/* ---------------- the clean-up: bodies stay where they fell, a crew carts them out, you light the pile ----------------
   Owner, 23 Dec: "What are we going to do about the bodies of the zombies ... What do you suggest to fill this logic flaw?", "maybe something the
   player do to clean it up?", then "Start". The dead do not rot (Freshlock), so a killed zombie never goes away by itself any more (it sank into
   the ground after 4 seconds by day, and at 06:00 after a night, W307 step 2).
   - S.dead: every zombie put down in the town lies where it fell, { i, x, y, t: type, mk, bk, d: day }, saved. Not raiders, not a burst Rotbomb.
   - By day a pill offers "Clean up": you pick who goes (S.crew), or tap Whoever is free. Each pushes a cart: to a body, search it (now and then a
     bit of scrap, ammo or cloth), load it, on to the next one near, and a full cart goes to the burn pile (S.pile) outside the fence.
   - There is one burn spot (S.burn, { x, y, own: picked by the player }), marked with a ring of stones. Every pile is made there and it stays put
     until the player moves it (Clean up, Move) or it is built over. Owner, 23 Dec: "The surivior should all just drop one spot".
   - Someone pulled away with a load (a fight, a zombie close by, a rescue) leaves the cart standing with the bodies on it (S.carts); they come back
     for it, or after CLEAN.keep ticks anybody cleaning does, and it goes straight to the burn spot. A body on a cart never lies on the ground again.
   - At CLEAN.to (19:00) everybody still out goes in, and a cart is left where it is until the morning: they pushed it to the burn spot in the dark.
   - Nobody goes out while a day horde is on (dhCalled): whoever is out comes in, and the order (S.crew.wait) starts again when it is over, or says so when it is too late.
   - You tap the pile (or the pill) to light it: a little wood, and everybody feels a bit better. S.ash is the burnt patch afterwards.
   - Any fighter who is free clears them without being told, from CLEAN.from, all of them, at the same burn spot (owner, 23 Dec: "if a fighter of free they
     should just auto clean up the zombies"). Free: not fighting, on watch, on a shift, asleep, hurt or led by the player (cleanFree). They still look out for
     zombies while they do it. Call them off stops it until tomorrow (S.cleanOff, the day).
   - With no fighter free, one person with nothing else on clears them slowly from CLEAN.late; a pile left a whole day is lit without you, with no lift.
   - The burn spot can also be the brick furnace of a Fuel Still (type fuelburn; owner, 23 Dec: "We should add a burning station for the fuel still building
     also"): S.burn.st. No pile there: every cart goes straight into the fire and its fat to the still, nothing to light, so no lift either. It is used by itself
     only while the player has not picked a spot (S.burn.own). S.oven = { until, n: burned today, d } is the fire in it.
   A survivor cleaning is in mode 'clean', with clP the step ('go', 'load', 'haul', 'drop'), clB the body's id, clT the ticks left, clL the load, clC the parked cart they
   are walking to.
   The bodies are drawn by js/render3d.js (syncBodies). Check: tools/qa/cleanup_check.js. */
const CLEAN = { from: 6, late: 10, to: 19, cap: 6, big: 40, bigCap: 10, load: 110, drop: 90, near: 7, walk: 1.6, haul: 1.75, find: .14, max: 220, pill: 3, auto: 3, burn: 3, burnMax: 6, mood: 2, show: 40, keep: 500, gap: 1, reach: 9, wood: 10, fat: 8, fatMax: 80, fatFast: 2 };
let bodyVer = 0;   /* goes up with every change to the bodies or the pile (the 3D view looks again) */
const bodies = () => S.dead || (S.dead = []);
const carts = () => S.carts || (S.carts = []);   /* loads left standing: { i, x, y, L: the bodies, by: whose, t: since when } */
function bodyAdd(z) {   /* from simTick, for each zombie that has just died for good */
  if (z.zoo || z.human || z.type === 'raider' || z.escaped || z.burst || z.fuseT > 0 || S.cut || !z.w || z.bid != null) return;
  const L = bodies(), b = { i: S.bodyN = (S.bodyN || 0) + 1, x: Math.round(z.w.x * 100) / 100, y: Math.round(z.w.y * 100) / 100, t: z.type, d: S.day }; if (z.mk) b.mk = z.mk; if (z.bk) b.bk = z.bk; if (z.cv) b.cv = z.cv;   /* cv: which clothes it had on (js/render3d.js newZed) */
  z.bid = b.i; L.push(b); if (L.length > CLEAN.max) L.shift(); bodyVer++;
}
function bodyUp(z) { if (z.bid == null) return; S.dead = bodies().filter((b) => b.i !== z.bid); z.bid = null; bodyVer++; }   /* a Nurse got it back on its feet */
const crewOf = () => S.sv.filter((q) => q.mode === 'clean');
const cleanFree = (s) => S.cleanOff !== S.day && !s.cmd && !onShift(s) && !postActive(myPost(s));   /* nobody told them to: may they start, or go on */
const onCrew = (s) => !!S.crew && !!S.crew.ids && S.crew.ids.includes(s.id);
const cleanHours = () => S.hour >= CLEAN.from && S.hour < CLEAN.to;
const cleanOut = () => cleanHours() && !dhCalled();   /* may anybody be out clearing now */
const cleanLeft = () => bodies().length + S.sv.reduce((a, q) => a + (q.clL ? q.clL.length : 0), 0) + carts().reduce((a, c) => a + c.L.length, 0);
const cleanCap = () => (S.crew && S.crew.big ? CLEAN.bigCap : CLEAN.cap);
function cleanNext(s, r = 1e9) {   /* the nearest body nobody else is on */
  const taken = new Set(S.sv.filter((q) => q !== s && q.mode === 'clean' && q.clB != null).map((q) => q.clB)); for (const f of fallen) if (f.z.bid != null) taken.add(f.z.bid);
  let best = null, bd = r; for (const b of bodies()) { if (taken.has(b.i) || (b.no || 0) > tick) continue; const d = dist(b, s.w); if (d < bd && !zombieNear(b, 4)) { bd = d; best = b; } } return best;
}
function cartNext(s) {   /* a load left standing: their own first, somebody else's once it has stood a while */
  const taken = new Set(S.sv.filter((q) => q !== s && q.mode === 'clean' && q.clC != null).map((q) => q.clC));
  return carts().filter((c) => !taken.has(c.i) && (c.no || 0) <= tick && (c.by === s.id || tick - c.t > CLEAN.keep || tick < c.t) && !zombieNear(c, 4)).sort((a, b) => (b.by === s.id) - (a.by === s.id) || dist(a, s.w) - dist(b, s.w))[0] || null;
}
/* the default burn spot: open ground just outside the fence, on the side most of the bodies are, somewhere people can walk to, off the roads, clear of
   trees and rocks, and not near the garden (Ben: "Not near the garden, please") */
const burnOpen = (x, y) => Wd.inMap(x, y) && Wd.walkable(world, x, y) && !Wd.isRoad(world, x, y) && !Wd.hwyAt(x, y) && !['road', 'drive'].includes(Wd.farmAt(x, y)) && !(S.sites || []).some((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
function pileSpot() {
  const F = fenceBox(), L = bodies(), n = L.length || 1, c = L.length ? { x: L.reduce((a, b) => a + b.x, 0) / n, y: L.reduce((a, b) => a + b.y, 0) / n } : { x: (F.x0 + F.x1) / 2, y: F.y1 + 2 };
  const home = campB() || world.buildings[0], from = home ? Wd.approachTile(home) : tileOf(S.sv[0].w), farms = world.buildings.filter((b) => ['farm', 'greenhouse'].includes(DEFS[b.type].fam)), gates = [...world.walls.values()].filter((w) => w.type === 'gate').map((w) => tc(w.x, w.y)).concat(world.edges ? [...world.edges.values()].filter((e) => e.type === 'gate').map((e) => Wd.edgeMid(e)) : []);
  const open = burnOpen;
  const FM = Wd.farmAt(Wd.FARM.well.x, Wd.FARM.well.y) ? Wd.FARM : null, things = FM ? [FM.stop, FM.mailbox, FM.truck, ...FM.poles.concat(FM.bales).map(([x, y]) => ({ x, y }))] : [];   /* standing on the farm but not on the map's grid */
  const tall = (x, y) => !!Wd.buildingAt(world, x, y) || nodeKindAt(x, y) === 'tree' || ['house', 'barn', 'well'].includes(Wd.farmAt(x, y));   /* the picture looks from the south-east: these would hide a pile behind them */
  const C = []; for (let y = Math.floor(F.y0) - 6; y <= F.y1 + 6; y++) for (let x = Math.floor(F.x0) - 6; x <= F.x1 + 6; x++) {
    const p = tc(x, y), g = fenceGap(p); if (g < 1.9 || g > 5.5 || !open(x, y) || nodeKindAt(x, y) || things.some((q) => dist(p, q) < 1.8)) continue; let bad = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!open(x + dx, y + dy) || nodeKindAt(x + dx, y + dy)) bad++;
    let hid = 0; for (let k = 1; k <= 3; k++) if (tall(x + k, y + k) || tall(x + k, y + k - 1) || tall(x + k - 1, y + k)) hid++;
    C.push([p, dist(p, c) + bad * 1.5 + hid * 3 + (Wd.farmAt(x, y) === 'field' ? 5 : Wd.farmAt(x, y) ? 1.5 : 0) + (farms.some((b) => dist(p, { x: b.x + b.w / 2, y: b.y + b.h / 2 }) < 5) ? 6 : 0) + (gates.some((q) => dist(p, q) < 2) ? 3 : 0)]); }
  C.sort((a, b) => a[1] - b[1]); let best = null, bs = 1e9;
  for (const [p, sc] of C.slice(0, 10)) { const q = Wd.findPath(world, from, tileOf(p)); if (!q) continue; const v = sc + q.length * .25; if (v < bs) { bs = v; best = p; } }
  if (!best) for (const [p] of C.slice(10)) if (Wd.findPath(world, from, tileOf(p))) { best = p; break; }
  if (best) return best; const t = Wd.nearestWalkable(world, Math.floor(c.x), Math.floor(c.y)); return t ? tc(t.x, t.y) : { x: c.x, y: c.y };
}
const ovens = () => world.buildings.filter((b) => b.type === 'fuelburn' && !b.burnt), ovenAt = (x, y) => ovens().find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
const ovenOf = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, st: true });
const ovenB = () => (S.burn && S.burn.st && ovenAt(S.burn.x, S.burn.y)) || null;   /* the Fuel Still whose furnace is the burn spot */
function ovenFront(b) {   /* where a cart stops: before the furnace door, which is on the right half of the front as js/render3d.js draws it */
  const a = ((b.rot | 0) & 3) * Math.PI / 2, c = Math.cos(a), n = Math.sin(a), p = { x: b.x + b.w / 2 + .5 * c + .95 * n, y: b.y + b.h / 2 - .5 * n + .95 * c }; return Wd.walkable(world, Math.floor(p.x), Math.floor(p.y)) ? p : Wd.approachPoint(b);
}
function ovenPick(b) {   /* the player: burn them in this one */
  if (S.pile && S.pile.n && !S.pile.lit) { say('Light the burn pile first, then the bodies can come here.'); return false; }
  S.burn = Object.assign(ovenOf(b), { own: true }); if (S.pile && !S.pile.n) S.pile = null; bodyVer++; saveGame(); return true;
}
function ovenAdd(list) {   /* a cart load into the fire */
  const n = list.length, o = S.oven && S.oven.d === S.day ? S.oven : { until: S.oven ? S.oven.until : 0, n: 0, d: S.day }, w = Math.min(S.wood || 0, n / 15); S.wood -= w; flow('wood', 'Furnace', -w); fatIn(n);
  o.n += n; o.until = Math.min(Math.max(o.until, tick) + 200 + n * 60, tick + CLEAN.burnMax * 1000); S.oven = o; bodyVer++; SFX('crackle');
}
function burnAt() {   /* the one burn spot; an older town keeps the place its pile or its burnt patch is */
  if (!S.burn) { const o = !(S.pile && S.pile.n) && ovens()[0], p = S.pile || S.ash || (o ? null : pileSpot()); S.burn = o ? ovenOf(o) : { x: p.x, y: p.y }; bodyVer++; } return S.burn;
}
function burnWay(p) { const home = campB() || world.buildings[0], q = home ? Wd.approachTile(home) : S.sv[0] && tileOf(S.sv[0].w); return !q || !!Wd.findPath(world, q, tileOf(p)); }   /* can people walk there from the camp */
const burnGone = (p) => p.st ? !ovenB() : !!Wd.buildingAt(world, Math.floor(p.x), Math.floor(p.y)) || !!solidWall(p.x, p.y) || fenceGap(p) < .5 || (S.sites || []).some((q) => p.x >= q.x && p.x < q.x + q.w && p.y >= q.y && p.y < q.y + q.h);   /* built over, or the fence has grown past it */
function burnMove(why) { const st = S.burn && S.burn.st, p = (st && S.pile) || pileSpot(); S.burn = { x: p.x, y: p.y }; if (S.pile) Object.assign(S.pile, S.burn); bodyVer++; note('routine', `The burn spot has moved: ${why}.`); }
function burnWhy(x, y) {   /* why the burn spot can't go on this tile; '' when it can */
  if (ovenAt(x, y)) return ''; const p = tc(x, y), g = fenceGap(p); if (!Wd.inMap(x, y)) return 'Off the map'; if (g < CLEAN.gap) return g > 0 ? 'Too close to the fence' : 'It has to be outside the fence'; if (g > CLEAN.reach) return 'Too far out';
  if (!burnOpen(x, y) || nodeKindAt(x, y)) return 'Something is in the way'; return burnWay(p) ? '' : 'Nobody can walk there';
}
function pileHere(own) {   /* the pile being used, made when there is none, always on the burn spot; the furnace has none (own: made anyway, outside the fence) */
  if (!S.pile) { let q = burnAt(); if (q.st) { if (!own) return null; q = pileSpot(); } S.pile = { x: q.x, y: q.y, n: 0, t: [], d: S.day }; bodyVer++; } return S.pile;
}
/* fuel from the bodies (owner, 23 Dec: "Yes for fuel still"): when the pile is lit in a town with a Fuel Still, the fat goes to the still (S.fat, counted
   in bodies, up to CLEAN.fatMax). The still uses it before wood: CLEAN.fat bodies make 1 fuel, no wood, CLEAN.fatFast times as fast (newProduce, 11-town.js). */
const hasStill = () => world.buildings.some((b) => ['fuelstill', 'fuelburn'].includes(b.type) && !b.burnt);
const fatRoom = () => Math.max(0, CLEAN.fatMax - (S.fat || 0));
function fatIn(n) { if (!hasStill()) return 0; const k = Math.min(n, fatRoom()); S.fat = (S.fat || 0) + k; return k; }
const fatFuel = (n) => Math.round(n / CLEAN.fat * 2) / 2;   /* in halves, for the card */
function pileAdd(list) { if (S.pile && S.pile.lit) fatIn(list.length); const p = pileHere(); for (const b of list) { p.n++; if (p.t.length < CLEAN.show) p.t.push(b); } p.d = S.day; if (p.lit) p.until = Math.min(p.until + list.length * 40, tick + CLEAN.burnMax * 1000); bodyVer++; }
const pileCost = () => ({ wood: Math.min(8, 2 + Math.floor(((S.pile || {}).n || 0) / 15)) });
function pileLight(own) {   /* own: the player lit it */
  const p = S.pile; if (!p || p.lit || !p.n) return false; const c = pileCost();
  if (own && !canPay(c)) { say(`Lighting the pile takes ${c.wood} wood.`); return false; }
  { const w = Math.min(S.wood || 0, c.wood); S.wood -= w; flow('wood', 'Burn pile', -w); }
  if (own) lesKnow('burn');
  p.lit = tick; p.until = tick + Math.round(1000 * Math.min(CLEAN.burnMax, CLEAN.burn + p.n * .03)); bodyVer++; SFX('crackle'); fatIn(p.n);
  if (own && S.pileMood !== S.day) { S.pileMood = S.day; for (const q of S.sv) if (q.hp > 0) { q.sat = Math.min(100, (q.sat || 0) + CLEAN.mood); moodAdd(q, CLEAN.mood, 'burning the dead'); }
    S.sv.filter((q) => q.hp > 0 && q.w && !insideBuilding(q) && !['away', 'down', 'hospital'].includes(q.mode)).sort((a, b) => dist(a.w, p) - dist(b.w, p)).slice(0, 4).forEach((q) => emote(q, '😌', 110, true)); }
  logEvent(own ? `You lit the burn pile: ${p.n} bodies.` : `The burn pile was lit: ${p.n} bodies.`, 'routine'); cleanPill(); ui(); return true;
}
/* ---- one survivor at work ---- */
/* wood nearly out: the free ones who chop do that before the bodies (a small town has one or two people free, and the bodies of every night took all their time). Not over an order from the
   player (S.crew), and a cart of their own is brought in first. Guards don't chop, so they go on clearing.
   Bodies that have lain a whole day come first again, for one person at a time: a big site takes every log, so the store can stay empty for days. Not while the food or the water is out. Check: tools/qa/wood_first_check.js */
const woodFirst = (s) => (S.wood || 0) < CLEAN.wood && S.food >= 1 && S.water >= 1 && !(bodies().some((b) => b.d < S.day - 1) && !crewOf().some((q) => q !== s)) && !S.crew && !!(bodies().length || carts().length) && cleanHours() && s.job !== 'Guard' && chopOn(s) && resWant('wood') > 0 && !urgentNeed(s) && !carts().some((c) => c.by === s.id);
const woodGo = (s) => woodFirst(s) && tryGather(s, 'wood');
function cleanGo(s, picked) {   /* from chooseLifePurpose: true when this person goes to clean */
  if (!(bodies().length || carts().length) || !cleanHours() || isNight() || dhCalled() || (!isFighter(s) && zInTown())) return false;   /* a fighter has just looked for one to fight (acquireEnemy); bodies with a zombie near them are left (cleanNext) */
  const own = S.cleanOff !== S.day && carts().some((c) => c.by === s.id);   /* their own cart is standing somewhere: they go back for it first, unless the player has called it off for today */
  if (!picked && !own) { if (!cleanFree(s)) return false; const auto = S.crew && S.crew.auto, n = crewOf().filter((q) => !onCrew(q) && !(auto && isFighter(q))).length; if (!isFighter(s) && (n >= (auto ? CLEAN.auto : 1) || (!auto && (S.hour < CLEAN.late || (S.crew && S.crew.ids && S.crew.ids.length) || rnd() < .5)))) return false; if (persStayIn(s)) return false; }
  if (urgentNeed(s) || (s.noClean || 0) > tick) return false; const c = cartNext(s), b = c ? null : cleanNext(s); if (!c && !b) return false;
  s.mode = 'clean'; s.clP = 'go'; s.clB = b ? b.i : null; s.clC = c ? c.i : null; s.clX = false; s.clL = s.clL || []; s.clF = 0; s.path = null; s.dest = null; s.purpose = null; s.activity = null; s.stateTicks = 9999; s.why = 'Clearing the bodies'; return true;
}
function cleanEnd(s, d = 20) { const L = !!(s.clL && s.clL.length); cleanLost(s); enterFree(s, d); if (!cleanOut()) cleanIn(s, L); }
function cleanIn(s, cart) {   /* dusk, or a day horde: in behind the fence */
  if (!s.w || fenceGap(s.w) <= 0) return; const b = fenceBox(), mid = (a, v, c) => (c - a < 3 ? (a + c) / 2 : Math.max(a + 1.5, Math.min(c - 1.5, v))), h = campB() || world.buildings[0];
  let n = Wd.nearestWalkable(world, Math.floor(mid(b.x0, s.w.x, b.x1)), Math.floor(mid(b.y0, s.w.y, b.y1))); if (!n || fenceGap(tc(n.x, n.y)) > 0) n = h && Wd.approachTile(h); if (!n) return;
  s.mode = 'walk'; s.purpose = 'clean-in'; s.dest = tc(n.x, n.y); s.path = null; s.stateTicks = 2400; s.why = dhCalled() ? 'Day horde: going in' + (cart ? ', the cart can wait' : '') : cart ? 'Getting dark: the cart can wait until morning' : 'Getting dark: going in';
}
function cleanLost(s) {   /* called off, or pulled away by a fight: the cart stays where it is with the bodies on it */
  const L = s.clL || []; if (L.length) { carts().push({ i: S.cartN = (S.cartN || 0) + 1, x: Math.round(s.w.x * 100) / 100, y: Math.round(s.w.y * 100) / 100, L, by: s.id, t: tick }); bodyVer++; }
  s.clP = null; s.clB = null; s.clC = null; s.clL = null; s.clG = null; s.clT = 0; s.faceW = null;
}
function cleanFind(s) {   /* turning out the pockets */
  if (rnd() >= CLEAN.find) return; const r = rnd(), k = r < .5 ? 'mat' : r < .75 ? 'ammo' : 'cloth'; addLoot({ [k]: 1 }, 'Searched bodies'); floats.push({ w: { ...s.w }, t: '+1 ' + RES_ICON[k], col: '#9fe0ff', a: 80, big: true }); if (S.crew) S.crew.got = (S.crew.got || 0) + 1;
}
function cleanTick(s) {
  const load = s.clL || (s.clL = []);
  if (downedUnassigned().length && tick % 30 === 0) { assignRescue(); if (s.mode !== 'clean') return; }
  if (!cleanOut() && (s.clP === 'go' || s.clP === 'haul')) { cleanEnd(s); return; }   /* dusk or a day horde: a body being loaded or tipped is finished first */
  if (isFighter(s) && s.clP !== 'drop' && (tick + s.i * 7) % 30 === 0 && acquireEnemy(s)) return;   /* a zombie to deal with first: a cart is left standing (cleanLost) */
  if (s.clP === 'go' && s.clC != null) {   /* back to a cart left standing, then straight to the burn spot with it */
    const c = carts().find((q) => q.i === s.clC); if (!c) { s.clC = null; cleanStep(s); return; } if (urgentNeed(s, true)) { cleanEnd(s); return; }
    const r = dist(s.w, c) < .4 ? 'arrived' : followPath(s, { x: c.x, y: c.y }, WALK * CLEAN.walk); if (r === 'moving') return;
    if (r === 'fail' && dist(s.w, c) > 1.3) { c.no = tick + 900; if (s.gateNo === tick) s.noClean = tick + 900; cleanEnd(s, 60); return; }
    S.carts = carts().filter((q) => q !== c); s.clL = c.L; s.clC = null; s.clP = 'haul'; s.clG = null; s.clF = 0; s.path = null; s.why = 'Taking bodies to the burn pile'; bodyVer++; return; }
  if (s.clP === 'go') {
    const b = bodies().find((q) => q.i === s.clB);
    if (!load.length && urgentNeed(s, true)) { cleanEnd(s); return; }
    if (!b) { cleanStep(s); return; }
    const r = dist(s.w, b) < .32 ? 'arrived' : followPath(s, { x: b.x, y: b.y }, WALK * CLEAN.walk); if (r === 'moving') return;
    if (r === 'fail' && s.gateNo === tick) { s.noClean = tick + 900; cleanEnd(s, 60); return; }   /* a swarm at every gate: later */
    if (r === 'fail' && dist(s.w, b) > 1.3) { b.no = tick + 3000; b.nf = (b.nf || 0) + 1; if (b.nf > 4) { S.dead = bodies().filter((q) => q !== b); bodyVer++; } cleanStep(s); return; }   /* nobody can get to it: tried again later, and after five tries let go */
    s.moving = false; s.path = null; s.clP = 'load'; s.clT = CLEAN.load; s.faceW = { x: b.x, y: b.y }; s.why = 'Searching a body'; return; }
  if (s.clP === 'load') { s.moving = false; if (--s.clT > 0) return;
    const k = s.clB, b = bodies().find((q) => q.i === k); s.faceW = null;
    if (b) { const two = load.length < cleanCap() - 1 ? bodies().find((q) => q !== b && dist(q, b) < .9 && !S.sv.some((o) => o !== s && o.clB === q.i)) : null;   /* two at a time where they lie close */
      for (const q of two ? [b, two] : [b]) { load.push({ i: q.i, t: q.t, mk: q.mk, bk: q.bk, cv: q.cv }); cleanFind(s); } const out = new Set(load.map((q) => q.i)); S.dead = bodies().filter((q) => !out.has(q.i)); bodyVer++; }
    cleanStep(s); return; }
  if ((s.clP === 'haul' || s.clP === 'drop') && burnAt().st && !(S.pile && S.pile.n && !S.pile.lit)) {   /* to the furnace */
    const o = ovenB(); if (!o) { s.moving = false; s.path = null; s.clP = 'haul'; return; }   /* just moved or lost: cleanWatch finds the next spot */
    if (s.clP === 'haul') { const f = ovenFront(o); if (!s.clG || s.clG.px !== f.x || s.clG.py !== f.y) s.clG = { x: f.x, y: f.y, px: f.x, py: f.y };
      const r = dist(s.w, f) < .5 ? 'arrived' : followPath(s, s.clG, CARRY * CLEAN.haul); if (r === 'moving') return; if (r === 'fail' && s.gateNo === tick) { s.path = null; s.moving = false; return; }
      if (r === 'fail' && dist(s.w, f) > 1.3) { s.path = null; if (++s.clF < 5) return; s.clF = 0; if (!Wd.findPath(world, tileOf(s.w), tileOf(f))) burnMove('nobody could get to the furnace'); else { s.noClean = tick + 400; cleanEnd(s); } return; }
      s.moving = false; s.path = null; s.clG = null; s.clP = 'drop'; s.clT = CLEAN.drop; s.faceW = { x: S.burn.x, y: S.burn.y }; s.why = 'At the furnace'; return; }
    s.moving = false; if (--s.clT > 0) return; s.faceW = null; if (S.crew) S.crew.done = (S.crew.done || 0) + load.length; ovenAdd(load); s.clL = []; s.clF = 0; gainXp(s, 1);
    if (!cleanLeft()) { cleanDone(); cleanEnd(s); return; } if (s.clX) { cleanEnd(s); return; } cleanStep(s); return; }
  if (s.clP === 'haul') { const p = pileHere(), a = Math.atan2(s.w.y - p.y, s.w.x - p.x), g = { x: p.x + Math.cos(a) * .75, y: p.y + Math.sin(a) * .75 };
    if (!s.clG || s.clG.px !== p.x || s.clG.py !== p.y) s.clG = { x: g.x, y: g.y, px: p.x, py: p.y };   /* one side of the pile per trip, so the path is not worked out again every step */
    const r = dist(s.w, p) < .85 ? 'arrived' : followPath(s, s.clG, CARRY * CLEAN.haul); if (r === 'moving') return;
    if (r === 'fail' && s.gateNo === tick) { s.path = null; s.moving = false; return; }   /* the same, with a load: waits inside */
    if (r === 'fail' && dist(s.w, p) > 1.6) { s.path = null; if (++s.clF < 5) return; s.clF = 0;   /* no way there from the camp either: the spot has to move; somebody in the way: the cart waits here and is fetched later */
      if (!p.lit && !burnWay(p)) burnMove('nobody could walk to it any more'); else { s.noClean = tick + 400; cleanEnd(s); } return; }
    s.moving = false; s.path = null; s.clG = null; s.clP = 'drop'; s.clT = CLEAN.drop; s.faceW = { x: p.x, y: p.y }; s.why = 'At the burn pile'; return; }
  if (s.clP === 'drop') { s.moving = false; if (--s.clT > 0) return; s.faceW = null; if (S.crew) S.crew.done = (S.crew.done || 0) + load.length; pileAdd(load); s.clL = []; s.clF = 0; gainXp(s, 1);
    if (!cleanLeft()) { cleanDone(); cleanEnd(s); return; } if (s.clX) { cleanEnd(s); return; } cleanStep(s); return; }
  cleanEnd(s);
}
function cleanStep(s) {   /* what next: another body close by, or off to the pile */
  if (!cleanOut()) { cleanEnd(s); return; }
  const load = s.clL || []; if (!load.length && woodGo(s)) { cleanLost(s); return; }   /* only when there is a tree to go to: otherwise they go on clearing */
  if (!onCrew(s) && !cleanFree(s)) { if (!load.length) { cleanEnd(s); return; } s.clX = true; }   /* their shift or watch has started: this load, then off */
  const c = load.length ? null : cartNext(s); if (c) { s.clP = 'go'; s.clB = null; s.clC = c.i; s.path = null; s.why = 'Fetching a cart left standing'; return; }
  const b = s.clX || load.length >= cleanCap() ? null : cleanNext(s, load.length ? CLEAN.near : 1e9);
  if (b) { s.clP = 'go'; s.clB = b.i; s.path = null; s.why = 'Clearing the bodies'; return; }
  s.clB = null; if (load.length) { s.clP = 'haul'; s.clG = null; s.path = null; s.why = 'Taking bodies to the burn pile'; return; }
  s.noClean = tick + 600; cleanEnd(s);
}
function cleanDone() { const c = S.crew, o = burnAt().st && !(S.pile && S.pile.n); S.crew = null; note('routine', `All clear: ${o ? (S.oven || {}).n || 0 : (S.pile || {}).n || 0} bodies ${o ? 'burned in the furnace' : 'on the burn pile'}${c && c.got ? `, ${c.got} things found` : ''}.`); cleanPill(); }
function cleanPull(s) {   /* somebody the player picked leaves what they are doing, if they can */
  if (!onCrew(s) || s.sleeping || !['free', 'wait', 'walk', 'work', 'goWork', 'chat', 'gather', 'hammer', 'pitch', 'goFacility'].includes(s.mode) || s.carriedLoot || s.haul) return;
  if (s.mode === 'chat') endChat(s); if (s.mode === 'pitch') endPitch(s); if (s.hammerJob != null) endHammer(s); s.gatherAt = null; s.facility = null; s.noClean = 0; enterFree(s, 2); s.why = 'Off to clear the bodies';
}
function cleanSend(ids, auto) {   /* the player's order; ids empty and not auto: call them off */
  S.crew = ids.length || auto ? { ids, auto: !!auto, d: S.day, big: bodies().length > CLEAN.big } : null; if (S.crew) pileHere(); const off = !S.crew, wait = !off && dhCalled(); S.cleanOff = off ? S.day : null;
  for (const s of S.sv) { if (s.mode === 'clean' && !onCrew(s) && !(auto && !ids.length) && (off || !isFighter(s))) { if (s.clL && s.clL.length) { s.clX = true; if (s.clP !== 'drop') { s.clP = 'haul'; s.clG = null; s.path = null; s.clB = null; } } else cleanEnd(s); continue; }   /* a loaded cart is brought in first */
    s.clX = false;
    if (!wait) cleanPull(s); }
  if (wait) { S.crew.wait = 1; say('Nobody goes out until the day horde is over. The clean-up starts then.', true); } if (!off) lesKnow('clean'); cleanPill(); saveGame();
}
/* Lena's photo of the pile at level 2 (scene 'rot'): the pile she means stands outside the fence; if you have not lit it by her "on it", she does */
function pileSeed() { const p = pileHere(true); if (p.lit) return; while (p.n < 9) { p.n++; p.t.push({ i: S.bodyN = (S.bodyN || 0) + 1, t: 'walker' }); } p.d = S.day; bodyVer++; cleanPill(); }
function cleanWatch() {   /* every 30 ticks */
  const p = S.pile, c = S.crew;
  if (c && c.d === S.day && cleanHours() && !(c.wait && !dhCalled() && S.hour >= CLEAN.to - 1)) { if (dhCalled()) c.wait = 1; else if (c.wait) { delete c.wait; for (const s of S.sv) cleanPull(s); cleanPill(); } }   /* the day horde is over: they set off */
  else if (c && c.wait) { if (cleanLeft()) note('routine', 'Too late to clean up today: the day horde lasted too long. The bodies are still out there.'); S.crew = null; S.cleanOff = S.day; cleanPill(); return; }   /* less than an hour of light is not worth setting off for */
  if (c && (!cleanHours() || c.d !== S.day || (!cleanLeft() && !crewOf().length))) { S.crew = null; cleanPill(); }
  if (S.burn && S.burn.st) { if (!ovenB() && !moving) { const o = ovens()[0]; if (o) { S.burn = Object.assign(ovenOf(o), S.burn.own ? { own: true } : {}); bodyVer++; } else burnMove('the furnace is gone'); } }   /* the Fuel Still was moved, or burnt down */
  else if (S.burn && !S.burn.own && !(p && p.n) && ovens()[0]) { S.burn = ovenOf(ovens()[0]); S.pile = null; bodyVer++; note('routine', 'Bodies are burned in the furnace at the Fuel Still now.'); return; }
  else if (S.burn && !(p && p.lit) && burnGone(S.burn)) burnMove('the town has grown over it');
  if (p && !p.lit && !p.n && !S.crew && !crewOf().length) { S.pile = null; bodyVer++; }   /* never used: only the ring of stones stays */
  if (p && p.lit) { if (tick % 240 < 30) { const q = project(p.x, p.y); if (q.x > 0 && q.x < VW && q.y > 0 && q.y < VH) SFX('crackle'); } if (tick >= p.until) { S.ash = { x: p.x, y: p.y, n: p.n, until: tick + 30000 }; S.pile = null; bodyVer++; } }
  else if (p && p.n && p.d < S.day && S.hour === 18 && !crewOf().length) pileLight(false);
  if (S.ash && tick > S.ash.until) { S.ash = null; bodyVer++; }
}
/* ---- moving the burn spot: tap the ground, then Burn here (the build bar, sel.kind 'burn') ---- */
function burnPick(back) { startTool({ kind: 'burn', back }); const p = burnAt(); centerOn(p.x, p.y, Math.max(cam.z, 1.1)); burnBar(); }
function burnTap(tx, ty) { const o = ovenAt(tx, ty); sel.at = o ? ovenOf(o) : { x: tx + .5, y: ty + .5 }; sel.no = burnWhy(tx, ty); burnBar(); }
function burnBar() {
  $('nudge').style.display = 'none'; $('rotBuild').style.display = 'none'; $('confirmBar').style.display = 'block'; $('noBuild').textContent = 'Cancel';
  $('confirmName').textContent = !sel.at ? (ovens().length ? 'Tap the ground, or a Fuel Still' : 'Tap where to burn the bodies') : sel.no || (sel.at.st ? 'Burn the bodies in the furnace?' : 'Burn the bodies here?'); const yb = $('yesBuild'), go = !!sel.at && !sel.no; yb.style.display = ''; yb.textContent = 'Burn here'; yb.disabled = !go; yb.style.opacity = go ? 1 : .45;
}
function burnSet() {   /* Burn here */
  const q = sel.at, back = sel.back; if (!q || sel.no) return; S.burn = { x: q.x, y: q.y, own: true }; if (q.st) { S.burn.st = true; if (S.pile && !S.pile.n) S.pile = null; } if (S.pile && !S.pile.n) { S.pile.x = q.x; S.pile.y = q.y; } bodyVer++; endBuildMode(true); saveGame(); showClean(back);
}
const burnMark = () => (sel && sel.kind === 'burn' && sel.at ? [{ k: 'ring', x: sel.at.x, y: sel.at.y, r: sel.at.st ? 1.1 : .42, col: sel.no ? '#ff6b5e' : '#c6f24e', a: .95 }] : []);   /* on the ground, with ordMarks */
/* ---- the pill, the card and the picker ---- */
function cleanPill() {
  if (typeof document === 'undefined') return; let b = $('cleanPill'); const n = cleanLeft(), p = S.pile, busy = S.crew ? n > 0 : n >= CLEAN.pill && crewOf().length > 0;
  const t = S.cut || titleOn || S.sh || lesHold() || zInTown() ? '' : S.crew && n > 0 && dhCalled() ? `🧹 Clean-up waits for the horde · ${n}` : busy ? `🧹 Cleaning up · ${n} left` : n >= CLEAN.pill && cleanHours() ? `🧹 Clean up · ${n} bodies` : p && p.n && !p.lit ? `🔥 Light the pile · ${p.n}` : '';
  if (!t) { if (b) b.remove(); return; }
  if (!b) { const w = nStack('nTop'); if (!w) return; b = document.createElement('button'); b.id = 'cleanPill'; b.className = 'guestPill'; w.appendChild(b); b.onclick = (e) => { e.stopPropagation(); if (b.dataset.t.startsWith('🔥')) { pileShow(); } else showClean(); }; }
  if (b.dataset.t !== t) { b.dataset.t = t; b.textContent = t; }
}
function hitPile(px, py) { const p = S.pile; if (!p || !p.n || p.lit) return false; const q = project(p.x, p.y); return Math.hypot(px - q.x, py - (q.y - 8 * hudU())) < Math.max(30, .5 * TWs()); }
function pileShow() { const p = S.pile; if (!p) return; if (sel) endBuildMode(true); closeP(); centerOn(p.x, p.y, Math.max(cam.z, 1.3)); pileCard(); }
function pileCard() {
  const p = S.pile; if (!p || !p.n || p.lit) return; const c = pileCost(), ok = canPay(c), n = cleanLeft();
  showEventPopup({ pile: 1, title: '🔥 BURN PILE', text: `<b>${p.n} bodies</b> stacked.${n ? ` ${n} still to bring; they can go on the fire too.` : ''}${hasStill() && fatFuel(Math.min(p.n, fatRoom())) ? `<br>The fat goes to the Fuel Still: about ${fatFuel(Math.min(p.n, fatRoom()))} fuel.` : ''}<br>Wood ${Math.floor(S.wood || 0)} / ${c.wood}`, buttons: [{ label: 'Light it', rec: ok, disabled: !ok, fn: () => pileLight(true) }, { label: 'Not yet' }] });
}
const canClean = (q) => q.hp > q.max * .4 && !q.fever && !['away', 'down', 'hospital', 'errand', 'rescueTo', 'rescueCarry'].includes(q.mode);
function cleanEst(k) {   /* about how many hours for k people */
  const n = cleanLeft(), big = n > CLEAN.big, cap = big ? CLEAN.bigCap : CLEAN.cap, p = S.pile || burnAt(), L = bodies(), far = L.length ? L.reduce((a, b) => a + dist(b, p), 0) / L.length * 1.3 : 4;
  return Math.max(1, Math.round(1.5 + (n * (CLEAN.load + 70) / 1000 + Math.ceil(n / cap) * (far / 10.5 + CLEAN.drop / 1000)) / Math.max(1, k)));
}
function showClean(was) {   /* was: who was ticked before the burn spot was moved */
  endBuildMode(true); closeP(); const n = cleanLeft(), at = crewOf(), busy = !!S.crew || at.length > 0, L = S.sv.filter(canClean), work = (q) => !!q.post, fight = (q) => isFighter(q) || q.job === 'Medic';
  L.sort((a, b) => work(a) - work(b) || fight(a) - fight(b)); const want = Math.max(1, Math.min(4, Math.ceil(n / 8)));
  const pick = new Set(was || (busy ? (S.crew && S.crew.ids.length ? S.crew.ids : at.map((q) => q.id)) : L.filter((q) => !work(q) && !fight(q)).concat(L.filter((q) => !work(q) && fight(q))).slice(0, want).map((q) => q.id)).filter((id) => L.some((q) => q.id === id)));   /* only those who can go and are on the list */
  const held = !!(S.pile && S.pile.n); burnAt(); const job = (q) => (q.mode === 'clean' ? 'Clearing bodies' : work(q) && DEFS[q.post.type] ? `Works at the ${DEFS[q.post.type].name}` : 'Free'), ck = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#14181e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  $('ib').innerHTML = `<div class="cuWrap"><div class="cuTop"><b>${n}</b><span>bodies<small id="clEst"></small></span></div><div class="cuList">${L.map((q) => `<button class="cuR" data-id="${q.id}">${pplFace(q)}<span class="tx"><b>${esc(q.name)}</b><small>${q.job} · ${esc(job(q))}</small></span><i class="cuCk">${ck}</i></button>`).join('')}</div><button class="cuSpot" id="clSpot"${held ? ' disabled' : ''}><span class="tx"><b>Burn spot</b><small>${held ? 'Light the pile first, then you can move it' : burnAt().st ? 'The furnace at the Fuel Still' : 'The ring of stones outside the fence'}</small></span>${held ? '' : '<i>Move</i>'}</button><div class="cuBtns">${busy ? '<button class="act" id="clOff">Call them off</button>' : '<button class="act" id="clFree">Whoever is free</button>'}<button class="act go" id="clSend"></button></div></div>`;
  const upd = () => { $('ib').querySelectorAll('.cuR').forEach((r) => { const on = pick.has(+r.dataset.id); r.classList.toggle('on', on); r.setAttribute('aria-pressed', on); }); const k = pick.size, h = cleanEst(k || CLEAN.auto); $('clEst').textContent = k ? `about ${h} hour${h === 1 ? '' : 's'} with ${k}` : 'pick who goes'; const b = $('clSend'); b.disabled = !k; b.textContent = k ? `Send ${k}` : 'Send'; };
  $('ib').querySelectorAll('.cuR').forEach((r) => { r.onclick = () => { const id = +r.dataset.id; if (pick.has(id)) pick.delete(id); else pick.add(id); upd(); }; });
  $('clSpot').onclick = () => burnPick([...pick]);
  $('clSend').onclick = () => { closeP(); cleanSend([...pick], false); }; if ($('clFree')) $('clFree').onclick = () => { closeP(); cleanSend([], true); }; if ($('clOff')) $('clOff').onclick = () => { closeP(); cleanSend([], false); };
  upd(); showPanel('Clean up');
}
