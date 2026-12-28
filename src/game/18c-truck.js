/* ---------------- 26 Dec: the Pickup Truck in a real attack (Sik Fai: "Just for the survivor with gun or cross bow etc range weapon to shoot while the truck is driving") ----------------
   The town's own Pickup Truck, Old Car or Armored Truck (18-vehicles.js: found on trips, restored and kept in the Garage) can be driven out against a horde. It borrows the wheel, the view and
   the shooting pose from the test (18b-gun-truck.js, GT.real is set here), but the town goes on around it: the horde is the town's, each shot is the town's own (strike,
   09), with ammo from the stock, and what the truck costs stays.
     out   while the town is attacked: the fuel of a trip, once a night. It pulls out of its bay and through the gate by itself (GT.ph 'out'), then the player has the wheel.
           One drives, up to three ride; whoever has a gun, bow or crossbow shoots
     truck its health falls with what it runs into and what claws at it; standing at a gate it is patched up for scrap
     home  the button, or nothing left to fight: it drives to the nearest gate, in, and back into its bay (GT.ph 'in'). Its damage becomes wear
     down  at 0 it breaks down where it stands (a repair at the Garage, as after a trip). They climb out hurt and are ordinary people of the town again, out past the fence
   Whoever is in it is not in S.sv (as with a squad on a trip), so the town leaves them alone; a save has them at home by the gate. */
const TRK = { foes: 3, ram: 70, bite: .2, stay: 1, quiet: 420, auto: .8, long: 6000, wear: 6 };
const trkNight = () => (S.hour < 12 ? S.day - 1 : S.day);   /* one drive from noon to noon */
const trkAble = (q) => q.hp > q.max * .5 && q.w && !q.dummy && !['down', 'hospital', 'away', 'errand', 'rescueTo', 'rescueCarry', 'fieldAid', 'hiding'].includes(q.mode) && !q.rescuing && !q.carrying && !q.fever && !(q.para > 0);
const trkRide = () => (GT && GT.real && ['out', 'drive', 'in'].includes(GT.ph) ? GT.crew : []);   /* in the truck, so not in S.sv */
const trkFoes = () => cmdFoes().filter((z) => !z.human && trkSees(z));
const trkLeft = () => S.z.filter((z) => trkSees(z) && (z.on || z.siege || z.human || nearTown(z.w, 3)));   /* the attack: not every zombie that wanders about far off */
const trkKinds = () => (Object.values(S.veh || {}).some((v) => v && v.out === trkNight()) ? [] : ['van', 'pickup', 'car', 'moto'].filter((k) => vehReady(k) && !(S.trip && S.trip.veh === k) && !(S.drive && S.drive.k === k)));   /* the toughest first */
const trkCan = () => !GT && !LT && !TK && !titleOn && trkKinds().length > 0 && !S.sh && !S.cut && trkFoes().length >= TRK.foes && S.sv.filter(trkAble).length >= TRK.stay + 2;
const trkBox = () => { const B = fenceBox(), G = gtBox(B).gates.filter((g) => Wd.inMap(Math.floor(g.x), Math.floor(g.y))), x = (B.x0 + B.x1) / 2; return { ...B, gates: G.length ? G : [{ x, y: B.y1 + .95, ix: x, iy: B.y1 - .6 }] }; };   /* a town with no fence yet: in by the south */
const trkIn = (g) => vehFree({ x: g.ix, y: g.iy }) && !vehShut({ x: g.ix, y: g.iy }, g);   /* nothing stands right behind this gate */
const trkGap = (g) => { for (let i = 1; i <= 8; i++) if (Wd.buildingAt(world, Math.floor(g.ix + (g.x - g.ix) * i / 8), Math.floor(g.iy + (g.y - g.iy) * i / 8))) return false; return true; };   /* nor just outside it: straight through */
const trkVia = (g) => (trkGap(g) ? g : { ix: g.x, iy: g.y, g });   /* else round whatever stands there */
const trkWay = (k, back, g, ...past) => { if (!trkIn(g)) return null; const v = trkVia(g); return vehFree({ x: v.ix, y: v.iy }) ? vehWay(k, back, { x: v.ix, y: v.iy }, ...(v.g ? [] : [{ x: g.x, y: g.y }]), ...past) : null; };
const trkGun = (q) => { const w = weaponOf(q); return w.ranged ? gtDmg(q, w) / (w.rate || 1) + rangeOf(q) * 3 : 0; };
function trkPill(can) {   /* over Take command */
  let el = $('trkPill'); if (GT && GT.auto && GT.ph === 'drive' && !sel && !S.sh) { const p = Math.round(gtPc()), t = `${VEH[GT.k].icon} ${GT.home ? 'Heading home' : 'Auto'} <small>· ${p}%</small>`; if (!el || !el.classList.contains('au')) { if (el) el.remove(); el = document.createElement('button'); el.id = 'trkPill'; el.className = 'au'; el.setAttribute('aria-label', 'Take the wheel'); document.body.appendChild(el); el.onclick = (e) => { e.stopPropagation(); trkWheel(); }; } if (el.dataset.t !== t) { el.dataset.t = t; el.innerHTML = t; el.classList.toggle('low', p < 45); } return; }
  if (el && el.classList.contains('au')) { el.remove(); el = null; } if (!can || CMD || sel || !$('cmdPill')) { if (el) el.remove(); return; } if (el) return;
  el = document.createElement('button'); el.id = 'trkPill'; el.innerHTML = `${VEH[trkKinds()[0]].icon} ${VEH[trkKinds()[0]].bait ? 'Ride' : 'Drive'} out <small>· ${VEH[trkKinds()[0]].fuel} fuel</small>`; document.body.appendChild(el); el.onclick = (e) => { e.stopPropagation(); trkAsk(); }; }
/* ---- who goes ---- */
function trkAsk() {
  if (!trkCan()) return; trkPill(false); closePick(); closeP(); selected = null; if (typeof LIVE !== 'undefined') LIVE.open = null;
  const L = S.sv.filter(trkAble).sort((a, b) => trkGun(b) - trkGun(a)), n = Math.min(4, L.length - TRK.stay), ride = L.slice(0, n - 1), rest = L.filter((q) => !ride.includes(q)).sort((a, b) => isFighter(a) - isFighter(b) || b.hp - a.hp), box = trkBox(), c = townCentre();
  const F = trkFoes(), near = (g) => F.reduce((a, z) => a + dist(z.w, g), 0) / F.length, gs = box.gates.slice().sort((a, b) => near(a) - near(b)), g = gs[0];
  GT = { real: 1, ph: 'card', card: 'crew', box, crew: [rest[0], ...ride], pick: L, gates: gs, gate: g, wave: 0, fence: GTC.fence, ran: 0, shot: 0, news: null, pause: false, mark: null, goal: null, hold: null, trees: new Set(), fx: [], saw: {}, home: null, still: 0, mendN: 0,
    t: { w: { x: g.x, y: g.y }, yaw: 0, v: 0, hp: 1, hitT: 0, cling: 0, mend: 0 } };
  GT.c = c; trkSet(trkKinds()[0]); S.nodeVer = (S.nodeVer || 0) + 1;
  document.documentElement.classList.add('gtOn'); gtDom(); gtCam(true); }
function trkSet(k) {   /* which one: its health, its speed, its places, and where it stands: in its bay, or at the gate when there is no way from there */
  const h = VEH[k].hd, t = GT.t, s = vehSpot(k); let g = GT.gates[0]; GT.k = k; GT.max = h.hp; GT.vk = h.v; GT.hp0 = t.hp = Math.round(h.hp * (1 - (vehOf(k).wear || 0) / 250)); GT.crew = [0, 1, 2, 3].slice(0, h.ride + 1).map((i) => GT.crew[i] || null);
  if (h.ride > 1) for (let i = 1; i <= h.ride; i++) if (!GT.crew[i] && GT.crew.filter(Boolean).length < GT.pick.length - TRK.stay) GT.crew[i] = GT.pick.find((q) => !GT.crew.includes(q)) || null;
  GT.way = null; if (s) for (const q of GT.gates) { GT.way = trkWay(k, false, q); if (GT.way) { g = q; break; } } GT.gate = g;   /* the one nearest the horde that it can get to */ if (GT.way) { GT.way.f = 1.25; Object.assign(t, driveAt(GT.way), { w: { x: s.x, y: s.y }, yaw: s.yaw }); delete t.x; delete t.y; }
  else { t.yaw = Math.atan2(g.y - g.iy, g.x - g.ix) || Math.atan2(g.y - GT.c.y, g.x - GT.c.x); t.w = { x: g.x + Math.cos(t.yaw) * .4, y: g.y + Math.sin(t.yaw) * .4 }; } }
const trkVehs = () => { const K = trkKinds(); return K.length > 1 ? `<div class="rds vhs">${K.map((k) => `<button data-v="${k}" class="${k === GT.k ? 'on' : ''}">${VEH[k].bait ? 'Bike' : VEH[k].name.replace(' Truck', '')}</button>`).join('')}</div>` : ''; };
function trkSwap(i) { if (!GT || GT.ph !== 'card') return;   /* a tap on a place: the next free person; a place in the back can stay empty */
  const L = GT.pick.filter((q) => !GT.crew.includes(q) || q === GT.crew[i]), k = L.indexOf(GT.crew[i]), n = k + 1 < L.length ? L[k + 1] : i ? null : L[0], full = GT.crew.filter(Boolean).length;
  GT.crew[i] = n && !GT.crew[i] && full >= GT.pick.length - TRK.stay ? null : n; }
const trkChips = () => `<small>Tap to change</small><div class="rds four">${GT.crew.map((_, i) => { const q = GT.crew[i], w = q && weaponOf(q); return `<button data-c="${i}">${i ? (q ? esc(q.name.split(' ')[0]) : 'Empty') : esc(q.name.split(' ')[0])}<b>${!i ? (mtOn() ? 'Rider' : 'Driver') : !q ? '+' : w.ranged ? esc(w.name.replace('Hunting ', '').replace(' Rifle', '')) : 'No gun'}</b></button>`; }).join('')}</div>`;
function trkOff() { document.documentElement.classList.remove('gtOn'); const o = $('gt'); if (o) o.remove(); S.nodeVer = (S.nodeVer || 0) + 1; cmdPill(cmdCan()); hvHead(); if (phoneOn()) liveUpdate(); setTimeout(nextEventPopup, 0); }
function trkBack() { if (!GT || GT.ph !== 'card') return; GT = null; trkOff(); }   /* changed their mind: nothing was spent */
function trkGo() {
  if (!GT || GT.ph !== 'card') return;   /* a second tap before the card is gone: they are on their way already */
  const v = vehOf(GT.k), C = GT.crew.filter(Boolean); if (!vehReady(GT.k) || C.some((q) => !S.sv.includes(q))) { trkBack(); return; }
  if (CMD) cmdEnd(false); S.fuel -= VEH[GT.k].fuel; v.out = trkNight(); GT.crew = C; GT.at = C.map((q) => S.sv.indexOf(q)); speedSet(1); fightSpeed.was = 0;
  for (const q of C) { cmdOut(q); opOff(q); q.target = null; q.order = null; q.gtAim = GT.t.yaw; q.gtHalt = 0; q.gtCd = 20; q.gtZ = null; } S.sv = S.sv.filter((q) => !C.includes(q)); if (mtOn()) mtGo(); for (const z of S.z) if (C.includes(z.target)) { z.target = null; if (z.mode === 'zchase' || z.mode === 'zattack') z.mode = z.siege ? 'zmarch' : 'idle'; }
  GT.ph = GT.way ? 'out' : 'drive'; GT.freeAt = tick; GT.card = null; gtSeat(); saveGame(); }
/* ---- Auto (Sik Fai, 26 Dec: "Would the survivor auto drive the truck?" "Yes do it"): whoever sits at the wheel drives, the player has the town ---- */
function trkAuto() { GT.auto = 1; GT.autoT = tick; { const c = document.createElement('div'); c.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.appendChild(c); setTimeout(() => c.remove(), 400); }   /* the Auto button lies where Build comes up: the second tap of a double tap does nothing */ GT.goal = GT.mark = null; stkLetGo(); GT.lap = 0; trkOff(); trkPill(false); }
function trkWheel() { if (!GT || !GT.auto || GT.ph !== 'drive' || S.sh) return;   /* a squad in a stronghold: the town runs slowly, so the driver keeps the wheel */ if (CMD) cmdEnd(false); closePick(); closeP(); selected = null; if (typeof LIVE !== 'undefined') LIVE.open = null; GT.auto = GT.still = 0; if (GT.fin) GT.fin.clear(); GT.goal = GT.home = GT.cam = GT.news = null; speedSet(1); trkPill(false); S.nodeVer = (S.nodeVer || 0) + 1; document.documentElement.classList.add('gtOn'); gtDom(); gtCam(true); }
function trkSteer() {   /* three times a second: loops close to the fence, through the small ones, round the big ones, and home in good time */
  const t = GT.t, B = GT.box; if (GT.home) return; if (gtPc() < 45 || tick - GT.autoT > TRK.long || (S.hour >= 6 && S.hour < 7 && tick - GT.autoT > 1000)) { trkTurn(); return; }   /* hurt, out for six hours, or the night is over */
  const L = trkLeft().filter((z) => !z.gtF && fenceGap(z.w) < 4), big = L.filter(gtBig), near = big.reduce((a, z) => (dist(z.w, t.w) < (a ? dist(a.w, t.w) : 3) ? z : a), null); GT.mark = near;
  if (near) { const d = Math.max(.1, dist(near.w, t.w)); GT.goal = { x: t.w.x + (t.w.x - near.w.x) / d * 4, y: t.w.y + (t.w.y - near.w.y) / d * 4 }; gtOut(GT.goal, 1.4); gtKeep(GT.goal); return; }
  { const q = trkPile(7, null, null, true); if (q) { if (GT.pileK !== q.h.key) { GT.pileK = q.h.key; GT.pileT = tick; } else if (tick - GT.pileT > 900) { (GT.pileNo = GT.pileNo || {})[q.h.key] = tick + 1800; GT.pileK = null; } } else GT.pileK = null;   /* it cannot get there: something else for a while */ if (q && !big.some((z) => dist(z.w, q.p) < 2)) { const V = q.h.e.s === 'v', o = V ? 'x' : 'y', l = V ? 'y' : 'x', s = t.w[l] < q.p[l] ? 1 : -1, g = {}, run = Math.abs(t.w[l] - q.p[l]), by = Math.abs(t.w[o] - q.h.e[o]) < 1.1 && run > .8;   /* a pile of bodies: it lines up along the wall, then goes through it */
    g[o] = q.h.e[o] + q.h.o * (by ? .55 : .8); g[l] = q.p[l] + s * (by ? 1.4 : -1.7); GT.goal = g; gtOut(g, .5); gtKeep(g); GT.pickT = tick; return; } }
  if (GT.goal && dist(GT.goal, t.w) > .6 && GT.pickT > tick) return; GT.pickT = tick + 90; let b = null, bs = .5;
  for (const z of L) { if (gtBig(z) || big.some((q) => dist(q.w, z.w) < 2.5)) continue; const c = L.filter((q) => dist(q.w, z.w) < 1.2).length, s = (c > 5 ? 8 - c : c) - dist(z.w, t.w) * .4;   /* the edge of a crowd, not the thick of it */ if (s > bs) { bs = s; b = z; } }
  if (b) { const d = Math.max(.1, dist(b.w, t.w)); GT.goal = { x: b.w.x + (b.w.x - t.w.x) / d * 1.4, y: b.w.y + (b.w.y - t.w.y) / d * 1.4 }; }
  else { const m = 1.7, C = [[B.x0 - m, B.y0 - m], [B.x1 + m, B.y0 - m], [B.x1 + m, B.y1 + m], [B.x0 - m, B.y1 + m]].map(([x, y]) => ({ x, y })); let i = GT.lap | 0; if (dist(C[i], t.w) < 1.2) i = (i + 1) % 4; GT.lap = i; GT.goal = C[i]; }
  GT.goal.x = Math.max(B.x0 - 4.5, Math.min(B.x1 + 4.5, GT.goal.x)); GT.goal.y = Math.max(B.y0 - 4.5, Math.min(B.y1 + 4.5, GT.goal.y)); gtOut(GT.goal, .9); gtKeep(GT.goal); }
/* ---- every tick ---- */
const trkWear = () => { const v = vehOf(GT.k) || {}; if (mtOn()) return mtWear(v); const wear = Math.min(100, (v.wear || 0) + TRK.wear + Math.max(0, Math.round((GT.hp0 - Math.max(0, GT.t.hp)) / GT.max * 100 / 8))); return { ...v, wear, broken: !!v.broken || wear >= 100 }; };   /* what the drive has cost it so far, as if it went home now */
function trkTick() {   /* from simTick, after the clock has moved */
  const t = GT.t; if (GT.ph === 'wreck') { if (tick - GT.wT > 5000) { GT = null; S.nodeVer = (S.nodeVer || 0) + 1; } return; }   /* towed home after five hours */
  if (GT.ph === 'out' || GT.ph === 'in') { trkRoll(); return; } if (GT.ph !== 'drive') return; if (t.hp <= 0) { trkBroke(); return; } pvMark(t); for (const q of GT.crew) if (q.w) pvMark(q);
  if (tick % 30 === 0) { GT.box = trkBox(); if (GT.home && !GT.hold && !GT.box.gates.some((g) => dist(g, GT.home) < .1)) trkTurn();   /* the fence changed: another way in */ let a = 0, b = 0; for (const w of allWalls()) { b += w.max || w.hp || 1; a += w.broken ? 0 : Math.max(0, w.hp); } GT.fence = b ? GTC.fence * Math.min(1, a / b) : GTC.fence; }
  if (GT.auto && tick % 20 === 0) trkSteer(); if (GT.home) GT.goal = GT.hold ? null : { x: GT.home.x, y: GT.home.y }; if (mtOn()) { mtTick(); if (GT.ph !== 'drive') return; } else { gtDrive(); trkRam(); if (GT.ph !== 'drive') return; trkGuns(); }
  for (const q of GT.crew) { q.hunger = Math.min(100, (q.hunger || 0) + .3 / 90); q.thirst = Math.min(100, (q.thirst || 0) + .36 / 90); }
  if (GT.home && !GT.hold && ((!GT.off && dist(GT.home, t.w) < .75) || tick - GT.homeT > 3000)) {   /* or 50 seconds on the way: something is in it, so they walk the last bit */ trkHome(dist(GT.home, t.w) >= .75); return; }
  if (!mtOn()) { const at = GT.box.gates.find((g) => dist(g, t.w) < 1.7); t.mend = 0; if (at && t.hp < GT.max && t.v < .012 && !GT.goal && S.mat >= 1) { if (gtPick(t.w, 1.8)) { if (tick % 90 === 0 && tick > (GT.free || 0)) gtNews('Too many here to repair.', true); } else { t.mend = 1; t.hp = Math.min(GT.max, t.hp + GTC.mend); if ((GT.mendN += GTC.mend) >= 10) { GT.mendN -= 10; S.mat--; } if (tick % 45 === 0) SFX('hammer'); } } }   /* 1 scrap for each tenth of its health */
  if (tick % 20 === 0) { let n = trkLeft(); if (GT.auto) n = n.filter((z) => z.siege || z.human || fenceGap(z.w) < 4);   /* on Auto, one that only wanders further out does not keep them there */ n = n.length; GT.left = n; GT.still = n || GT.hold ? 0 : GT.still + 20; if (GT.still >= TRK.quiet && !GT.home) { gtNews(S.z.some((z) => z.hp > 0 && !z.zoo && !zGone(z) && z.mode !== 'appear' && fenceGap(z.w) <= 0) ? 'Heading home.' : 'All clear. Heading home.'); trkTurn(); } }
  if (!mtOn() && tick % (gtPc() < 20 ? 7 : 16) === 0 && gtPc() < 45) gtPuff({ x: t.w.x + Math.cos(t.yaw) * .4, y: t.w.y + Math.sin(t.yaw) * .4 }, 1);
}
function trkRoll() {   /* between its bay and the gate it drives itself, with everybody in it */
  if (GT.ph === 'out' && GT.way.ver !== world.ver) { GT.box = trkBox(); if (!vehLook(GT.way, GT.box.gates.filter(trkIn).sort((a, b) => dist(a, GT.t.w) - dist(b, GT.t.w)).map(trkVia))) { const p = driveAt(GT.way), w = vehBend(p, (...L) => vehWay(GT.k, true, ...L)); GT.home = GT.box.gates[0]; GT.way = w; if (!w) { trkDone(); return; } w.f = 1.25; GT.ph = 'in'; } }   /* no gate left to leave by: back in */
  else if (GT.ph === 'in' && !vehLook(GT.way)) { trkDone(); return; } if (GT.way.to) GT.gate = GT.way.to.g || GT.way.to;
  const t = GT.t, d = GT.way, end = driveStep(d), p = driveAt(d); pvMark(t); for (const q of GT.crew) if (q.w) pvMark(q); t.w = { x: p.x, y: p.y }; t.v = d.v; t.yaw += Math.max(-GTC.turn, Math.min(GTC.turn, gtTurn(t.yaw, p.yaw))); gtSeat(); for (const q of GT.crew) q.gtAim = t.yaw;
  if (mtOn() && tick % 16 === 0) SFX('bike'); if (end) { if (GT.ph === 'in') trkDone(); else { GT.ph = 'drive'; GT.freeAt = tick; GT.way = null; GT.still = 0; GT.free = tick + 240; if (GT.turn) trkTurn(); } } }
const trkSees = (z) => z.hp > 0 && !z.zoo && !zGone(z) && !['appear', 'zleave', 'rflee', 'zdig', 'zunder'].includes(z.mode) && fenceGap(z.w) > 0;
function trkTurn() { if (!GT.home) GT.homeT = tick; const G = GT.box.gates.filter(trkIn); GT.home = (G.length ? G : GT.box.gates).reduce((a, b) => (dist(b, GT.t.w) < dist(a, GT.t.w) ? b : a)); stkLetGo(); }   /* for home, by the nearest gate */
function trkGuns() {
  if (GT.mark && (GT.mark.hp <= 0 || !S.z.includes(GT.mark))) GT.mark = null; gtSeat();
  for (const s of GT.crew.slice(1)) trkFire(s); }
function trkFire(s, foot) {   /* one of them. foot: beside the motorcycle (18e-bait.js), where a bat will do */
  { const t = GT.t, w = weaponOf(s); s.stateTicks = 0; s.target = null; if (s.gtCd > 0) s.gtCd--; else if (s.reloadT > 0 && --s.reloadT <= 0) reloadGun(s); if (s.gtSay) s.gtSay--;
    let z = null; if (w.ranged || foot) { const R = rangeOf(s), ok = (q) => trkSees(q) && !q.gtF && dist(q.w, s.w) <= R && !(foot && reachCut(s, q, null)); if (GT.mark && ok(GT.mark)) z = GT.mark; else if (s.gtZ && S.z.includes(s.gtZ) && ok(s.gtZ)) z = s.gtZ; else { let bd = 1e9; for (const q of S.z) { if (Math.abs(q.w.x - s.w.x) > R || Math.abs(q.w.y - s.w.y) > R || !ok(q)) continue; const d = dist(q.w, s.w) + (!gtBig(q) && GT.crew.some((o) => o !== s && o.gtZ === q) ? 1.5 : 0); if (d < bd) { bd = d; z = q; } } } }
    if (z && z !== GT.mark) z = pinTurn(s, z, S.z, (q) => trkSees(q) && !q.gtF && dist(q.w, s.w) <= rangeOf(s));
    s.gtZ = z; const to = z ? Math.atan2(z.w.y - s.w.y, z.w.x - s.w.x) : t.yaw + (s.gtRide === 3 ? 2.6 : s.gtRide === 1 ? -.5 : .5), v = z ? .16 : .06; s.gtAim += Math.max(-v, Math.min(v, gtTurn(s.gtAim, to)));
    if (!z || s.gtCd > 0 || s.reloadT > 0 || Math.abs(gtTurn(s.gtAim, to)) > .2) return;
    const n = shots.length; s.target = z; strike(s, false, true); s.target = null; s.comboQ = 0; s.mode = 'attack'; s.stateTicks = 0; s.gtN = (s.gtN || 0) + 1; s.gtCd = Math.round(48 * Math.max(.6, 1 - (stat(s, 'agi') - 5) * .02) * (w.rate || 1)); if (shots.length > n) shots[shots.length - 1].h = { car: .5, van: .7 }[GT.k] || .54;
    if (z.hp <= 0) { GT.shot++; s.gtZ = null; } } }
/* ---- the truck and the dead ---- */
function trkRam() {
  const t = GT.t, c = Math.cos(t.yaw), n = Math.sin(t.yaw); t.cling = 0;
  if (t.v > GTC.ram) { const p = trkPile(.95, c, n); if (p && pileBreak({ x: t.w.x + c * .35, y: t.w.y + n * .35 }, .75, t.yaw)) { GT.pileK = null; t.hitT = 12; t.v *= .55; SFX('hit'); SFX('chop'); gtPuff(t.w, 6); gtHurt(Math.min(6, p.n * .25)); if (GT.ph !== 'drive') return; } }   /* through a pile of bodies at the wall: it goes apart */
  for (const z of S.z) { const dx = z.w.x - t.w.x, dy = z.w.y - t.w.y; if (dx > 1.2 || dx < -1.2 || dy > 1.2 || dy < -1.2 || z.gtF || !trkSees(z)) continue; const lx = dx * c + dy * n, ly = dy * c - dx * n, big = gtBig(z), L = GTC.len + (big ? .2 : .1), W = GTC.wid + (big ? .16 : .06); if (Math.abs(lx) > L || Math.abs(ly) > W) continue;
    if (z.on && !z.moving) t.cling++;
    if (t.v > GTC.ram && lx > -.1 && !(z.ramT > tick)) { const k = t.v / GTC.v, side = ly >= 0 ? 1 : -1, hit = Math.round(TRK.ram * k * (big ? .5 : 1)); z.ramT = tick + 30; t.hitT = 8; SFX('hit'); z.hitT = 9; zNum(z, null, hit, '', '#ffcf6a', 45);
      if (big) { z.hp -= hit; trkDead(z); gtHurt(z.type === 'boss' ? 11 : 7); t.v *= .15; if (z.type !== 'boss') z.stunT = tick + 45; if (!GT.saw.big) { GT.saw.big = 1; gtNews('Shoot the big ones. Don’t ram them.', true); } if (GT.ph !== 'drive') return; continue; }
      const kill = z.hp <= hit; if (!kill) z.hp -= hit; if (GT.mark === z) GT.mark = null; t.v *= .94; z.target = null; z.path = null; z.gtF = { vx: c * t.v * .8 - n * side * .035, vy: n * t.v * .8 + c * side * .035, t: 0, n: 22, h: .45 + .5 * k, r: side * 1.45, kill: kill ? 1 : 0 }; if (kill) GT.ran++;
      if (tick - (GT.cT || -999) < 90) GT.combo++; else GT.combo = 1; GT.cT = tick; if (GT.combo > 2) gtFloat(z.w, 'x' + GT.combo, '#ffd66b'); gtHurt(kill ? .5 : .9); if (GT.ph !== 'drive') return; continue; }
    const s = ly >= 0 ? 1 : -1, px = W - Math.abs(ly), qx = L - Math.abs(lx), m = Math.min(px, qx, .06); if (px < qx) moveSlide(z, { x: z.w.x - n * s, y: z.w.y + c * s }, m); else { const e = lx >= 0 ? 1 : -1; moveSlide(z, { x: z.w.x + c * e, y: z.w.y + n * e }, m); } } }
const trkEdge = (h) => { const B = GT.box; return Math.abs(h.e.s === 'v' ? h.e.x - (h.o > 0 ? B.x1 : B.x0) : h.e.y - (h.o > 0 ? B.y1 : B.y0)) < .6; };   /* on the town's outer line, where the truck can come: not in a corner set back from it */
const trkPile = (r, c, n, go) => heapList().filter((h) => h.n >= HEAP.tell && !(go && (!trkEdge(h) || (GT.pileNo || {})[h.key] > tick)) && !(HEAPS.st.get(h.key) || {}).fire).map((h) => { const p = { x: h.m.x, y: h.m.y }; p[h.e.s === 'v' ? 'x' : 'y'] += h.o * .3; return { h, n: h.n, p, d: dist(p, GT.t.w) }; }).filter((q) => q.d < r && (c == null || (q.p.x - GT.t.w.x) * c + (q.p.y - GT.t.w.y) * n > -.2)).sort((a, b) => a.d - b.d)[0] || null;   /* the nearest pile of bodies in reach; with c, n: in front of it */
function trkDead(z) { if (z.hp > 0) return; S.kills++; const d = zDef(z); if (z.type !== 'boss' && !z.human) { S.ren += d.ren || 0; lqEvery(d.ren || 0); } if (GT) { GT.ran++; if (GT.crew[0]) gainXp(GT.crew[0], 2); } stageCheck(); }   /* a boss and raiders: trapBossDown, 10 */
function trkFly(z) {   /* from zai: thrown aside, whether or not the truck is still there */
  const f = z.gtF, dx = f.vx, dy = f.vy; f.t++; const L = Math.hypot(dx, dy); if (L > 0) moveSlide(z, { x: z.w.x + dx * 9, y: z.w.y + dy * 9 }, L); const k = Math.min(1, f.t / f.n); z.gtUp = f.h * 4 * k * (1 - k); z.gtRoll = k * f.r; z.moving = false;
  if (f.t >= f.n) { z.gtUp = 0; z.gtF = null; if (f.kill) { z.hp = 0; if (GT) GT.ran--; trkDead(z); } else { z.gtRoll = 0; z.stunT = tick + 40; } } }
function trkLet(z) {   /* it gives up on the truck: back to whatever it was doing */
  if (!z.on && !(GT && (z.target === GT.t || (mtOn() && z.target === GT.crew[0])))) return; z.on = 0; z.target = null; z.path = null; z.stateTicks = 30; if (z.mode === 'zchase' || z.mode === 'zattack' || z.mode === 'zrecover') z.mode = z.siege ? 'zmarch' : 'idle'; }
function trkStep(z) {   /* from zai, before anything else it might do out there: true while it goes for the truck */
  if (!GT || GT.ph !== 'drive' || !GT.real) { trkLet(z); return false; } if (z.human || z.held || z.raid || z.off || !trkSees(z) || ['zleap', 'zsurface', 'zbrush', 'zperch', 'zhold'].includes(z.mode)) { trkLet(z); return false; }
  if (mtOn()) return mtStep(z); const t = GT.t, d = dist(t.w, z.w), big = gtBig(z), def = zDef(z); if (!(z.on ? d < GTC.lose : d < GTC.see)) { trkLet(z); return false; }
  if (!z.on) { if (z.mode === 'zattack' || z.mode === 'zrecover' || (z.target && z.target.hp > 0 && z.target.w && dist(z.target.w, z.w) < d * .7)) return false; z.on = 1; z.col = null; z.wallT = null; z.bldT = null; z.path = null; z.target = null; z.bite = 20; }
  if (z.cool > 0) z.cool--; if (z.bite > 0) z.bite--; z.stateTicks = 30;
  if (d < (big ? 1 : .78)) { z.moving = false; z.mode = 'zattack'; z.target = t; z.stateTicks = 9999; if (!z.bite) { z.bite = 54; gtHurt(def.atk * Math.sqrt(zPw(z)) * TRK.bite); if (Math.random() < .35) SFX('hit'); } return true; }
  z.mode = 'zchase'; z.target = t; z.moving = true; const x = z.w.x, y = z.w.y; moveSlide(z, t.w, def.chase * (big ? 1.25 : 1.1) * (isNight() || z.dh ? 1 : DAY_SLOW)); if (Math.hypot(z.w.x - x, z.w.y - y) < 1e-4) z.moving = false; return true; }
/* ---- the end of it ---- */
function trkOut(at) {   /* out of the truck and people of the town again: at(i) says where */
  GT.crew.forEach((q, i) => { const w = at(i), n = Wd.walkable(world, Math.floor(w.x), Math.floor(w.y)) ? w : ((k) => (k ? { x: k.x + .5, y: k.y + .5 } : w))(Wd.nearestWalkable(world, Math.floor(w.x), Math.floor(w.y))); for (const k of ['gtRide', 'gtDrive', 'gtAim', 'gtZ', 'gtCd', 'gtHalt']) delete q[k]; q.w = { x: n.x, y: n.y }; enterFree(q, 0); });
  GT.crew.map((q, i) => [GT.at[i], q]).sort((a, b) => a[0] - b[0]).forEach(([i, q]) => S.sv.splice(Math.min(i, S.sv.length), 0, q)); for (const z of S.z) trkLet(z); }
const trkSum = () => mtOn() ? mtSum() : `${GT.ran} run over, ${GT.shot} shot.`;
function trkHome(walk) {   /* at the gate: on through it and back into its bay. walk: without the drive there */
  const g = GT.home, t = GT.t; if (!walk && !trkIn(g) && GT.box.gates.some(trkIn)) { trkTurn(); return; }   /* something stands behind this one now: on to the next */ GT.goal = null; GT.mark = null; GT.revB = false; GT.way = walk ? null : trkWay(GT.k, true, g, { ...t.w }); if (!GT.way) { trkDone(); return; } GT.way.f = 1.25; GT.way.v = t.v; for (const z of S.z) { const on = mtLed(z); trkLet(z); if (on) mtLose(z); } GT.ph = 'in'; }
function trkDone() {
  const v = vehOf(GT.k), k = GT.k, g = GT.home, s = GT.way && vehSpot(k), say0 = trkSum(); if (v) S.veh[k] = trkWear(); trkOut((i) => s && vehFree(s.f) ? { x: s.f.x + (i % 2 ? .25 : -.25), y: s.f.y + (i > 1 ? .25 : -.2) } : ({ x: g.ix + (i % 2 ? .3 : -.3), y: g.iy + (i > 1 ? .3 : 0) }));
  const say1 = say0 + (S.veh[k].broken ? ' It needs a repair.' : ''); GT = null; trkOff(); SFX('chime'); note('routine', `${VEH[k].icon} The ${VEH[k].name} is home. ${say1}`, { icon: VEH[k].icon }); banner(`${VEH[k].icon} ${VEH[k].name} home · ${say1}`); saveGame(); }
function trkBroke() {   /* from gtBroke */
  const t = GT.t, v = vehOf(GT.k), C = GT.crew, auto = GT.auto; GT.auto = 0; t.v = 0; GT.goal = null; GT.revB = false; stkLetGo(); GT.mark = null; GT.home = null; SFX('breach'); gtPuff(t.w, 14); if (v) { v.broken = true; v.wear = 100; } GT.ph = 'wreck'; GT.wT = tick; S.nodeVer = (S.nodeVer || 0) + 1;   /* the trees stand again before they look for a place to stand */
  trkOut((i) => { if (GT.off) return { ...C[0].w }; const a = t.yaw + [-1.57, -2.2, 1.57, 3.14][i], r = i === 3 ? 1.05 : .8; return { x: t.w.x + Math.cos(a) * r, y: t.w.y + Math.sin(a) * r }; }); if (!(GT.off && t.hp > 0)) for (const q of C) q.hp = Math.max(1, Math.min(q.hp, q.max * .6));   /* off the bike when it was wrecked: nobody touched them */
  for (const z of S.z) if (z.hp > 0 && !gtBig(z) && dist(z.w, t.w) < 1.6) z.stunT = tick + 70;   /* a moment to get clear */
  trkOff(); note('important', `${VEH[GT.k].icon} ${mtOn() ? 'The Motorcycle is wrecked' : `The ${VEH[GT.k].name} broke down`} outside the fence.`, { icon: VEH[GT.k].icon }); if (!auto && (!mtOn() || C.some(cmdAble)) && cmdCan() && cmdStart()) { CMD.sel = C.filter(cmdAble).map((q) => q.id); cmdPanel(); if (TK) { const q = C.find(cmdAble); if (q) tkTake(q.id, true); TK.news = { txt: `${mtOn() ? 'The bike is wrecked' : 'It broke down'}<b>Get them home</b>`, t: performance.now() + 1500 }; } }   /* on the stick: you are one of the crew, and its own line says why */ else if (TK) TK.news = { txt: `The ${VEH[GT.k].name}<b>broke down</b>`, t: performance.now() + 800 }; say(VEH[GT.k].icon + (mtOn() ? ` ${t.hp <= 0 ? 'Caught' : 'The bike is wrecked'}! ${cmdAble(C[0]) ? `Get ${C[0].name.split(' ')[0]} home.` : `${C[0].name.split(' ')[0]} runs home.`}` : ' It broke down! Get them home.'), true); for (const q of C) if (!(q.cmd && CMD)) fenceBack(q) || trkWalk(q); saveGame(); }
function trkWalk(q) { const b = fenceBox(), n = Wd.nearestWalkable(world, Math.floor(Math.max(b.x0 + .5, Math.min(b.x1 - .5, q.w.x))), Math.floor(Math.max(b.y0 + .5, Math.min(b.y1 - .5, q.w.y)))); if (n) { q.mode = 'walk'; q.purpose = 'fence-back'; q.dest = tc(n.x, n.y); q.path = null; q.stateTicks = 900; q.why = 'Getting back inside'; } }
const trkSaved = () => trkRide().map((q) => { const g = GT.gate, o = { ...q, w: { x: g.ix, y: g.iy }, mode: 'free' }; for (const k of ['gtRide', 'gtDrive', 'gtAim', 'gtZ', 'gtCd', 'gtHalt', 'gtN', 'pv']) delete o[k]; return o; });   /* a save in the middle of a drive has them at home */
/* ---- a page for trying it (window.ZH_TRUCK = 'town'): the test town at night, armed, with one horde after the other; no cards or lessons ---- */
function trkTest() {
  if (!testTown()) return; { const l = $('lkBox'); if (l) l.remove(); } awayFrom = 0; eventQueue.length = 0; { const m = $('eventModal'); if (m) { m.innerHTML = ''; m.className = ''; } } modalOpen = false; closeP(); LES = null; for (const i of ['lesCard', 'lesRing', 'lesSpot']) { const e = $(i); if (e) e.remove(); }
  const K = ['rifle', 'crossbow', 'pistol', 'shotgun', 'bow']; let k = 0; for (const q of S.sv) if (isFighter(q)) { q.eq = { ...(q.eq || {}), weapon: K[k++ % K.length] }; q.dry = false; q.ammo = weaponOf(q).mag || 0; }
  S.z.length = 0; S.trip = null; S.dh = null; S.hour = 20; S.nextBoss = S.day + 9; S.nextRaid = S.day + 9; S.veh = { ...(S.veh || {}), pickup: { wear: 0 } }; let n = 0;
  const keep = () => {
    if (S.sh || !world) return; S.fuel = Math.max(S.fuel, 10); S.ammo = Math.max(S.ammo, 150); S.mat = Math.max(S.mat, 40); if (S.hour >= 5 && S.hour < 19) S.hour = 20; if (!GT) S.veh.pickup = { wear: 0 };
    if (S.sv.filter(trkAble).length < 6) for (const q of S.sv) { if (q.mode === 'down' || q.mode === 'hospital') enterFree(q, 0); q.hp = q.max; q.fever = null; }
    if (S.z.filter((z) => z.hp > 0 && fenceGap(z.w) < 9).length >= 6) return; const B = fenceBox(), s = n++ % 4, W = B.x1 - B.x0, H = B.y1 - B.y0;
    for (let i = 0; i < 34; i++) { spawn(null, null, i % 17 === 16 ? 'brute' : i % 5 === 4 ? 'runner' : 'walker'); const z = S.z[S.z.length - 1], a = .1 + .8 * rnd(), d = 3 + rnd() * 3; z.w = s === 0 ? { x: B.x0 + W * a, y: B.y1 + d } : s === 1 ? { x: B.x1 + d, y: B.y0 + H * a } : s === 2 ? { x: B.x0 + W * a, y: B.y0 - d } : { x: B.x0 - d, y: B.y0 + H * a }; gtKeep(z.w); z.siege = true; z.mode = 'zmarch'; } };
  keep(); setInterval(keep, 3000); { const c = trkBox().gates[0]; centerOn(c.x, c.y, 1); } }
