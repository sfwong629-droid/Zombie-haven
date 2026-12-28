/* ---------------- 27 Dec: the catapult (Sik Fai, after playing the test: "It's actually not bad. The catapult is a good idea") ----------------
   A building from level 6, one to a town. In an attack the player works it with a finger, as in the test:
     go      the round button that comes with an attack, or a tap on the catapult. The view goes to it; the town and its fighters go on by themselves (Take command too)
     pull    a finger down anywhere, pulled back: the further, the longer the throw. A ring shows where the barrel lands, dots show the way it rolls on
     let go  it flies over the fence, lands, rolls through whoever is in its line, and goes up where it stops: at a tree, at a big one, or when it runs out
     two fingers zoom; ✕ goes back to the town, and so does the end of the attack or the last barrel
   It never throws inside the fence: pulled short, the barrel lands just outside it. No wall is hurt by it. Whoever of the town is out there and in its way is hurt and knocked down too (ctHurt); the ring turns red before that.
   It knocks the dead down and seldom kills (28 Dec, Sik Fai: "Just lower the damage and make the knocked down on the zombies. It's not intended to 1 shot lots of zombies"):
   a Walker loses under a third of its health to a hit; they lie CTC.lie ticks and take a second and a half to get up, which is the town's chance.
   Barrels: a rack of CTC.rack, filled up every morning from the stock, two scrap each (not wood: at level 9 and up a town has none to spare). Two people who don't fight run to it and load; alone it loads slowly.
   It takes the whole screen while it is used (html.gtOn, as the truck does), so a finger here is never also a finger on the stick or on the map. */
const CTC = { rack: 12, cost: 2, keep: 10, load: [230, 180, 140], min: 2.5, max: 18, gain: 2.5, aimZ: .65, wall: .75, roll: .13, drag: .0171, hit: .58, land: .85, far: 5.5, boom: 1.45, dmg: 9, blast: 9, own: .25, boss: .01, lie: 150, big: 90, foes: 5, reach: 3, quiet: 420, again: 3600, zmin: .55, zmax: 1.7 };
var CT = null, ctAir = [];   /* ctAir: barrels on their way. They land whether or not the player is still there */
const ctOn = () => !!CT;
const ctB = () => (typeof world === 'undefined' ? null : world.buildings.find((b) => b.type === 'catapult' && !b.burnt)), ctN = (b) => (b.brl == null ? CTC.rack : b.brl), ctMid = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
const CT_OFF = ['zleap', 'zsurface', 'zbrush', 'zperch', 'zhold'];
/* the fence by its own pieces. Not fenceGap: that box takes in the buildings too, so one that stands outside made the ground around it "inside", and the dead there could not be hit.
   Within the box, ground that the fence shuts out (a corner cut out of the town) is outside too, where the fence goes all the way round the catapult; a straight gap of up to three pieces counts as shut.
   With a bigger opening only the box counts, or the town itself would be "outside" */
const CTB = { ver: -1, w: null, b: null, n: 0, out: null };
function ctFence() {
  let b = null; const E = world.edges, add = (x0, y0, x1, y1) => { if (!b) b = { x0, y0, x1, y1 }; else { b.x0 = Math.min(b.x0, x0); b.y0 = Math.min(b.y0, y0); b.x1 = Math.max(b.x1, x1); b.y1 = Math.max(b.y1, y1); } };
  if (E) for (const e of E.values()) e.s === 'h' ? add(e.x, e.y, e.x + 1, e.y) : add(e.x, e.y, e.x, e.y + 1); for (const q of world.walls.values()) add(q.x, q.y, q.x + 1, q.y + 1);
  CTB.w = world; CTB.ver = world.ver; CTB.n = E ? E.size : 0; CTB.b = b; CTB.out = null; const c = ctB(); if (!b || !CTB.n || !c || world.walls.size) return;
  const H = new Set(E.keys()), k = (s, x, y) => s + x + ',' + y;
  for (const e of E.values()) { const V = e.s === 'v', at = (n) => (V ? k('v', e.x, e.y + n) : k('h', e.x + n, e.y)); if (E.has(at(1))) continue; for (let n = 2; n < 5; n++) if (E.has(at(n))) { for (let i = 1; i < n; i++) H.add(at(i)); break; } }
  const O = new Uint8Array(COLS * ROWS), Q = [], go = (x, y) => { if (x >= 0 && y >= 0 && x < COLS && y < ROWS && !O[x * ROWS + y]) { O[x * ROWS + y] = 1; Q.push(x, y); } }; go(0, 0);
  while (Q.length) { const y = Q.pop(), x = Q.pop(); if (!H.has(k('v', x + 1, y))) go(x + 1, y); if (!H.has(k('v', x, y))) go(x - 1, y); if (!H.has(k('h', x, y + 1))) go(x, y + 1); if (!H.has(k('h', x, y))) go(x, y - 1); }
  if (!O[c.x * ROWS + c.y]) CTB.out = O; }
function ctGap(w) {   /* how far outside the fence, 0 inside */
  if (CTB.w !== world || CTB.ver !== world.ver || CTB.n !== (world.edges ? world.edges.size : 0)) ctFence(); const b = CTB.b; if (!b) return fenceGap(w);
  const g = Math.max(b.x0 - w.x, w.x - b.x1, b.y0 - w.y, w.y - b.y1, 0); if (g > 0 || !CTB.out || !CTB.out[Math.floor(w.x) * ROWS + Math.floor(w.y)]) return g;
  let d = 99; for (const e of world.edges.values()) { const V = e.s === 'v', o = V ? w.x - e.x : w.y - e.y, u = V ? w.y - e.y : w.x - e.x; d = Math.min(d, Math.hypot(o, u - Math.max(0, Math.min(1, u)))); } return Math.max(.01, d); }
const ctSees = (z) => z.hp > 0 && !z.zoo && !zGone(z) && !['appear', 'zleave', 'rflee', 'zdig', 'zunder'].includes(z.mode) && ctGap(z.w) > 0 && !z.ab && !z.gtF && !CT_OFF.includes(z.mode);
const ctFoes = (b) => { const c = ctMid(b); return S.z.filter((z) => ctSees(z) && dist(z.w, c) < CTC.max + CTC.reach && (z.siege || z.human || z.type === 'boss' || nearTown(z.w, 3))); };
const ctCan = (n = 1) => { if (CT || LT || gtCtl() || S.sh || S.cut || titleOn || ZOO || moving) return false; const b = ctB(); if (!b || ctN(b) < 1) return false; const F = ctFoes(b); return F.length >= (tick - b.ctL < CTC.again || F.some((z) => z.type === 'boss') ? 1 : n); };   /* one is enough for a boss, or when it was used a moment ago */
function ctDaily() {   /* at six in the morning (not at midnight, when the day turns, in the middle of the fight): the rack is filled up again, as far as the stock goes */
  const b = ctB(), d = b && S.day - (b.brlD ?? -9); if (!b) return; if (d >= 2 || (d === 1 && S.hour >= 6)) { b.brlD = S.day; b.brlW = CTC.rack - ctN(b); }   /* brlW: how many this morning's refill still owes. Too little to spare: the rest is bought through the day, but not what is thrown after it */
  const n = Math.min(b.brlW || 0, CTC.rack - ctN(b), Math.floor(((S.mat || 0) - CTC.keep) / CTC.cost)); if (!(n > 0)) return; b.brlW -= n; b.brl = ctN(b) + n; S.mat -= n * CTC.cost; flow('mat', 'Catapult barrels', -n * CTC.cost); }
/* ---- the round button of an attack ---- */
function ctBtn() {   /* three times a second, from cmdTick's look */
  let el = $('ctBtn'); const b = !sel && !modalOpen && ctCan(el ? 1 : CTC.foes) ? ctB() : null; if (!b) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('button'); el.id = 'ctBtn'; el.setAttribute('aria-label', 'Use the catapult'); el.innerHTML = `${CT_SIGN}<small></small>`; document.body.appendChild(el); el.onclick = (e) => { e.stopPropagation(); ctGo(); }; el.addEventListener('pointerup', (e) => { if (!e.isPrimary && e.pointerType === 'touch') ctGo(); });   /* a second finger makes no click */ }
  const n = String(ctN(b)), s = el.querySelector('small'); if (s.textContent !== n) s.textContent = n; }
const CT_SIGN = '<svg viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 26h24M9 26l7-12 7 12M24.5 17.5 9 8.5"/><circle cx="7" cy="6.5" r="3.4" fill="currentColor"/><path d="M23 14.500l4 6.500-5-.6z" fill="currentColor"/></svg>';
/* another town is opened: nothing of this one goes on */
function ctReset() { if (CT) { CT = null; document.documentElement.classList.remove('gtOn'); const o = $('gt'); if (o) o.remove(); } ctAir = []; ctTags = []; }
/* ---- there and back ---- */
function ctGo() {
  if (!ctCan()) return false; const b = ctB(); closePick(); closeP(); selected = null; if (typeof LIVE !== 'undefined') LIVE.open = null; if (CMD) { CMD.holdMode = CMD.throwMode = false; if (CMD.paused) CMD.paused = false; }
  CT = { b, was: { x: cam.x, y: cam.y, z: cam.z, w: VW, h: VH, at: unproject(VW / 2, VH * .46) }, c: ctMid(b), hold: null, fin: new Map(), queue: null, yaw: 0, load: 0, arm: 1, still: 0, t: 0, down: 0, shots: 0, zm: 1, at: null, say: '', sayT: 0, said: {}, crew: [] };
  CT.ready = !(b.ctT > tick); if (!CT.ready) { CT.arm = .2; CT.load = 40; } const F = ctFoes(b), n = ctNear(F); if (n) CT.yaw = CT.yawTo = Math.atan2(n.y - CT.c.y, n.x - CT.c.x);
  ctCrewPick(); gtCss(); document.documentElement.classList.add('gtOn'); ctView(true); ctHud(); SFX('click'); const p = $('ctBtn'); if (p) p.remove(); return true; }
function ctLeave(why) {
  if (!CT) return; const C = CT; CT = null; C.b.ctL = tick; for (const q of C.crew) if (q.ctAt) { delete q.ctAt; if (['walk', 'hammer', 'wait'].includes(q.mode)) enterFree(q, 0); } if (!C.ready) C.b.ctT = tick + CTC.load[0] - C.load;
  document.documentElement.classList.remove('gtOn'); const o = $('gt'); if (o) o.remove(); if (C.was.w === VW && C.was.h === VH) { cam.x = C.was.x; cam.y = C.was.y; cam.z = C.was.z; } else centerOn(C.was.at.x, C.was.at.y, C.was.z);   /* back to where the player was looking */ clampCam(); updateZoomLabel(); if (CMD) cmdPanel(); else cmdPill(cmdCan()); hvHead(); if (phoneOn()) liveUpdate(); if (why) banner(`${why} · ${C.down} knocked down`); setTimeout(nextEventPopup, 0); }
const ctNear = (F) => { if (!F.length) return null; const c = CT.c; let b = null, bs = -1; for (const z of F) { const n = F.filter((q) => dist(q.w, z.w) < 2).length - dist(z.w, c) * .25; if (n > bs || !b) { bs = n; b = z; } } return b.w; };   /* the thickest crowd that is near */
/* ---- the two who load it ---- */
function ctCrewPick() {
  CT.crew = CT.crew.filter((q) => q.ctAt && q.hp > 0 && q.mode !== 'down'); if (CT.crew.length > 1) return; const b = CT.b, c = CT.c, at = []; for (let x = b.x - 1; x <= b.x + b.w; x++) for (let y = b.y - 1; y <= b.y + b.h; y++) { if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) continue; if (Wd.walkable(world, x, y) && ctGap({ x: x + .5, y: y + .5 }) <= 0) at.push({ x: x + .5, y: y + .5 }); }
  const L = S.sv.filter((q) => trkAble(q) && !q.ctAt && !threatOf(q) && !q.kd && q.hp >= q.max * .5 && !q.carrying && !q.rescuing && !isFighter(q) && !q.cmd && !q.opOn && dist(q.w, c) < 16).sort((p, q) => dist(p.w, c) - dist(q.w, c)).slice(0, 2 - CT.crew.length);
  for (const q of L) { at.sort((p, r) => dist(p, q.w) - dist(r, q.w)); const i = at.findIndex((p) => !CT.crew.some((o) => dist(o.ctAt, p) < 1.5)); if (i < 0) break; cmdOut(q); q.target = null; q.ctAt = at.splice(i, 1)[0]; q.path = null; CT.crew.push(q); } }
function ctCrew(s) {   /* from ai: true while they are at it */
  if (!CT || !CT.crew.includes(s) || s.hp < s.max * .5 || s.carrying || s.rescuing || threatOf(s)) { delete s.ctAt; if (CT) CT.crew = CT.crew.filter((q) => q !== s); if (['walk', 'hammer', 'wait'].includes(s.mode)) enterFree(s, 0); return false; }
  s.fleeT = 0; s.stateTicks = 60; if (dist(s.w, s.ctAt) > .3) { s.mode = 'walk'; s.purpose = 'cata'; s.dest = s.ctAt; s.why = 'Running to the catapult'; if (followPath(s, s.ctAt, CHASE * 1.6) === 'fail') { CT.crew = CT.crew.filter((q) => q !== s); delete s.ctAt; enterFree(s, 0); } return true; }
  s.moving = false; s.path = s.dest = null; s.purpose = null; s.mode = CT.ready ? 'wait' : 'hammer'; s.why = 'Loading the catapult'; s.faceW = { ...CT.c }; return true; }
/* ---- the finger: pull back from wherever it came down ---- */
function ctOut(c, a, n) {   /* n tiles that way, or as much further as it takes to clear the fence. null: out of reach */
  for (; n <= CTC.max + .01; n += .1) { const w = { x: c.x + Math.cos(a) * n, y: c.y + Math.sin(a) * n }; if (ctGap(w) >= CTC.wall) return w; } return null; }
function ctAimAt(x, y) {
  const h = CT.hold, dx = h.x0 - x, dy = h.y0 - y, l = Math.hypot(dx, dy); h.far = 0; if (l < 22) return null; const c = CT.c, k = CTC.gain * Math.max(1, 351 / Math.min(VW, VH)) * (l - 12) / l / CTC.aimZ, u = dx * k / BASE_TW, v = dy * k / BASE_TH, w = { x: c.x + u + v, y: c.y + v - u },   /* always the same pull for the same distance: with the view's own zoom the ring ran away, as the view steps back for a far throw */ a = Math.atan2(w.y - c.y, w.x - c.x), q = ctOut(c, a, Math.max(CTC.min, Math.min(CTC.max, dist(w, c))));
  if (!q) { h.far = 1; return null; } CT.yawTo = a; return q; }
const ctPinch = () => { const [a, b] = [...CT.fin.values()]; return Math.max(40, Math.hypot(a.x - b.x, a.y - b.y)); };
function ctDown(p, id, first) { if (first) { CT.fin.clear(); CT.hold = CT.pin = null; } if (CT.fin.size > 1) return; CT.fin.set(id, { x: p.x, y: p.y }); if (CT.fin.size === 2) { CT.hold = null; CT.pin = { d: ctPinch(), z: CT.zm }; return; } CT.hold = { id, x0: p.x, y0: p.y, x: p.x, y: p.y }; CT.queue = null; }
function ctMove(p, id) { const f = CT.fin.get(id); if (!f) return; f.x = p.x; f.y = p.y; if (CT.pin && CT.fin.size === 2) { ctZoom(CT.pin.z * ctPinch() / CT.pin.d); return; } const h = CT.hold; if (h && h.id === id) { h.x = p.x; h.y = p.y; h.aim = ctAimAt(p.x, p.y); } }
function ctUp(id, lost) { CT.fin.delete(id); if (CT.pin) { if (!CT.fin.size) CT.pin = null; return; }   /* after a pinch the finger that stays throws nothing */ const h = CT.hold; if (!h || h.id !== id) return; CT.hold = null; if (lost || !h.aim) return; if (!ctThrow(h.aim)) CT.queue = h.aim; }
const ctZoom = (z) => { CT.zm = Math.max(CTC.zmin, Math.min(CTC.zmax, z)); };
/* ---- the barrel ---- */
function ctThrow(aim) {
  const C = CT, b = C.b; if (!C.ready || ctN(b) < 1) return false; const c = C.c, d = dist(c, aim), a = Math.atan2(aim.y - c.y, aim.x - c.x); b.brl = ctN(b) - 1; C.ready = false; C.load = 0; C.arm = 0; C.yaw = C.yawTo = a; C.shots++; C.said.did = 1;
  ctAir.push({ a, from: { x: c.x + Math.cos(a) * .5, y: c.y + Math.sin(a) * .5 }, to: { x: aim.x, y: aim.y }, w: { x: c.x, y: c.y }, t: 0, n1: Math.round(46 + d * 5.2), h: 1.6 + d * .3, up: 1.2, fly: 1, n: 0, v: 0, spin: 0 }); SFX('chop'); SFX('hammer'); return true; }
const ctGot = (z, b) => { if ((b.got ||= new Set()).has(z)) return; b.got.add(z); b.n++; if (CT) CT.down++; };   /* counted once for each barrel */
const ctHard = (n) => n * danger() * DF().z;   /* as the dead grow tougher so do the barrels: the same kinds fall to one on every level */
function ctHit(z, b, vx, vy, h, n, stop) {   /* one body: thrown aside, dead or not. A big one takes the blow, and stops the barrel */
  if (!ctSees(z) || z.hp <= 0) return false; const big = gtBig(z), k = Math.round(z.type === 'boss' ? Math.min(ctHard(n) * .5, z.max * CTC.boss) : ctHard(n)); zNum(z, null, k, '', '#ffcf6a', 45); z.hitT = 9; delete z.pinW; delete z.shv;
  if (big) { z.hp -= k; if (z.type !== 'boss') z.stunT = tick + CTC.big; ctGot(z, b); if (z.hp <= 0) trkDead(z); if (stop) b.v = 0; return true; }
  const kill = z.hp <= k; ctGot(z, b); if (!kill) z.hp -= k; z.col = null; z.target = null; z.path = null; if (['zbreak', 'zbash'].includes(z.mode)) { z.mode = z.siege ? 'zmarch' : 'idle'; z.wallT = z.bldT = null; z.goalT = 0; }   /* out of reach of what it was hitting */ if (GT) GT.ran++;   /* trkFly takes it back */ z.gtF = { vx, vy, t: 0, n: 24 + Math.floor(rnd() * 8), h, r: rnd() < .5 ? -1.4 : 1.4, kill: kill ? 1 : 0, lie: CTC.lie }; if (!kill && GT) GT.ran--; return true; }
/* one of the town out there (28 Dec, Sik Fai: "make it damage and knock down surivior too if hit by it"): once for each barrel, a quarter of their health less what they wear, off their feet for CTC.lie ticks, then up again. Behind the fence nobody is hit */
const ctOut1 = (q) => q.hp > 0 && q.w && !q.kd && !q.gtRide && !q.gtDrive && !q.opOn && !['away', 'down', 'hospital'].includes(q.mode) && !insideBuilding(q) && ctGap(q.w) > 0;
function ctHurt(q, b, a) {
  if ((b.own ||= new Set()).has(q) || !ctOut1(q)) return; b.own.add(q); let n = Math.max(1, Math.round(q.max * CTC.own * gearHurt(q) * (1 - dmgReduce(q)))); if (rushOn(q)) n = Math.min(n, Math.max(0, q.hp - 1)); q.hp -= n; q.hitT = 9; q.hitBy = null; floats.push({ w: { ...q.w }, t: '-' + n, a: 45, col: '#ff6d60' }); SFX('hurt');
  if (q.hp <= 0) { knockDown(q); return; }
  if (q.carrying || ['rescueCarry', 'clean'].includes(q.mode)) { const p = q.carrying; if (p && p.rescuer === q) p.rescuer = null; q.carrying = q.rescuing = null; enterFree(q, 0); }   /* whoever they were bringing home lies where they fell, for the next one (or them, once up) to fetch; a load of bodies too (cleanLost) */
  q.kd = { t: tick, lay: tick + 26 + CTC.lie, up: tick + 26 + CTC.lie + 60, vx: Math.cos(a) * .035, vy: Math.sin(a) * .035 }; q.target = null; q.path = null; }
function ctLying(s) {   /* from ai: true while they are off their feet */
  const k = s.kd; if (!k) return false; if (tick >= k.up || tick < k.t || s.hp <= 0 || ['away', 'down', 'hospital'].includes(s.mode)) { delete s.kd; return false; }
  s.moving = false; if (tick - k.t < 22) moveSlide(s, { x: s.w.x + k.vx * 9, y: s.w.y + k.vy * 9 }, .035); s.moving = false; return true; }
const ctStop = (w) => { const x = Math.floor(w.x), y = Math.floor(w.y); return !Wd.inMap(x, y) || !Wd.walkable(world, x, y) || ctGap(w) <= .3; };   /* a tree, a rock, a wreck: here it stays */
/* 28 Dec (Sik Fai: "Maybe catapult can break up stack body parts"): a pile of bodies at the fence flies apart (pileBreak, 10r-body-heap.js) */
function ctBarrel(b) {
  b.t++; if (b.fly) { const k = Math.min(1, b.t / b.n1); b.w = { x: b.from.x + (b.to.x - b.from.x) * k, y: b.from.y + (b.to.y - b.from.y) * k }; b.up = 1.2 * (1 - k) + b.h * 4 * k * (1 - k); b.spin += .16; if (k < 1) return; b.fly = 0; b.up = 0; b.v = ctStop(b.w) ? 0 : CTC.roll; SFX('hit'); pileBreak(b.w, CTC.land + .15, b.a);   /* it lands a little off the fence, the pile lies against it */
    for (const z of S.z.slice()) if (dist(z.w, b.w) < CTC.land) { const a = Math.atan2(z.w.y - b.w.y, z.w.x - b.w.x); ctHit(z, b, Math.cos(a) * .045 + Math.cos(b.a) * .03, Math.sin(a) * .045 + Math.sin(b.a) * .03, .7, CTC.dmg, 1); }
    for (const q of S.sv) if (dist(q.w, b.w) < CTC.land) ctHurt(q, b, Math.atan2(q.w.y - b.w.y, q.w.x - b.w.x)); }
  if (b.v > 0) { const c = Math.cos(b.a), s = Math.sin(b.a), to = { x: b.w.x + c * b.v, y: b.w.y + s * b.v }; if (ctStop(to)) b.v = 0; else b.w = to; b.spin += b.v * 2.2; b.v *= 1 - CTC.drag; if (b.v < .035) b.v = 0; b.up = Math.max(0, Math.sin(Math.min(1, (b.t - b.n1) / 16) * 3.14) * .28);
    for (const z of S.z) { const dx = z.w.x - b.w.x, dy = z.w.y - b.w.y; if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || z.gtF || z.hp <= 0) continue; const l = dx * c + dy * s, q = dy * c - dx * s; if (Math.abs(l) < .34 && Math.abs(q) < CTC.hit) { const sd = q >= 0 ? 1 : -1, was = b.n; if (ctHit(z, b, c * b.v * .75 - s * sd * (.02 + rnd() * .03), s * b.v * .75 + c * sd * (.02 + rnd() * .03), .45 + b.v * 4, CTC.dmg, 1)) { SFX('hit'); b.v *= .985; if (b.n > 2 && b.n > was) ctCount(b); } } }
    for (const q of S.sv) if (dist(q.w, b.w) < CTC.hit) ctHurt(q, b, b.a + ((q.w.y - b.w.y) * c - (q.w.x - b.w.x) * s >= 0 ? .7 : -.7));
    if (b.t % 4 === 0) pileBreak(b.w, CTC.hit, b.a);
    if (b.v > 0) return; } if (b.fuse == null) b.fuse = 14; if (b.fuse > 0) { b.fuse--; return; }
  pileBreak(b.w, CTC.boom); (window.ZH_BOOMS ||= []).push({ x: b.w.x, y: b.w.y, r: CTC.boom * 1.25, burn: true, t: performance.now() }); SFX('breach'); for (const z of S.z.slice()) if (dist(z.w, b.w) < CTC.boom + (gtBig(z) ? .3 : 0)) { const a = Math.atan2(z.w.y - b.w.y, z.w.x - b.w.x) + (rnd() - .5) * .4; ctHit(z, b, Math.cos(a) * .07, Math.sin(a) * .07, .9, CTC.blast); }
  for (const q of S.sv) if (dist(q.w, b.w) < CTC.boom) ctHurt(q, b, Math.atan2(q.w.y - b.w.y, q.w.x - b.w.x));
  if (ftkLive() && dist(S.ftk.w, b.w) <= CTC.boom) { S.ftk.hp -= Math.round(ctHard(CTC.blast)); S.ftk.hitT = 12; } b.done = 1; if (b.n > 2) ctCount(b, 1); if (b.n > 7) SFX('reward'); }
function ctCount(b, end) { b.tag = { t: 'x' + b.n + (end && b.n > 7 ? '!' : ''), w: { ...b.w }, a: 80, col: b.n > 7 ? '#c6ff4d' : '#ffd66b', s: Math.min(44, 19 + b.n * 1.7) }; ctTags = ctTags.filter((q) => q.b !== b).concat({ b, ...b.tag }); }
let ctTags = [];
/* ---- every tick, from simTick ---- */
function ctTick() {
  if (ctAir.length) { for (const b of ctAir) ctBarrel(b); ctAir = ctAir.filter((b) => !b.done); } if (ctTags.length) { for (const q of ctTags) q.a--; ctTags = ctTags.filter((q) => q.a > 0); } if (tick % 60 === 0) ctDaily(); if (!CT) return;
  const C = CT, b = C.b; C.t++; if (b.burnt || !world.buildings.includes(b)) { ctLeave('The catapult is wrecked'); return; } if (S.sh || S.cut || titleOn || gtCtl()) { ctLeave(); return; }
  if (!C.ready) { const need = CTC.load[C.crew.filter((q) => q.ctAt && q.hp > 0 && q.mode !== 'down' && dist(q.w, q.ctAt) < .4).length]; C.load += CTC.load[0] / need * (b.unpaid ? .5 : 1);   /* upkeep not paid: half as fast */ if (C.load > 24) C.arm = ctN(b) ? Math.min(1, (C.load - 24) / (CTC.load[0] - 24)) : 0; if (C.load >= CTC.load[0] && ctN(b)) { C.ready = true; C.arm = 1; SFX('click'); if (C.queue) { const q = C.queue; C.queue = null; ctThrow(q); } } }
  { const to = (C.hold && C.hold.aim) || C.queue ? C.yawTo : C.yaw; C.yaw += Math.max(-.07, Math.min(.07, gtTurn(C.yaw, to))); }
  if (tick % 180 === 0) ctCrewPick();   /* one who was scared off is replaced */ if (tick % 20) return; const F = ctFoes(b); C.look = ctNear(F); C.still = F.length || C.hold ? 0 : C.still + 20; if (ctN(b) < 1 && !ctAir.length && (C.dry = (C.dry || 0) + 20) > 90) { ctLeave('No barrels left'); return; } if (C.still >= CTC.quiet && !ctAir.length) { ctLeave('Nobody left out there'); return; } }
/* ---- what the player sees ---- */
function ctView(now) {   /* before the town is drawn: the catapult stands on the far side of the screen from where the throw goes, and the ring stays in sight */
  const C = CT, c = C.c, t = performance.now(), k = now || !C.camT ? 1 : 1 - Math.pow(.02, Math.min(.1, (t - C.camT) / 1000)); C.camT = t; const aim = (C.hold && C.hold.aim) || C.queue, fly = ctAir.length ? ctAir[ctAir.length - 1] : null, g = aim || (C.hold ? null : fly ? (fly.fly ? fly.to : fly.w) : C.look);
  if (g) C.see = { x: g.x, y: g.y }; let z = Math.max(.35, Math.max(.62, Math.min(1.15, Math.min(VW / 455, VH / 720))) * C.zm), X = VW / 2, Y = VH * .52;
  if (C.see) { const G = C.see, m = 1 + 1.4 / Math.max(3, dist(G, c)), ax = (G.x - c.x) * m, ay = (G.y - c.y) * m, u = (ax - ay) * BASE_TW / 2, v = (ax + ay) * BASE_TH / 2, l = Math.hypot(u, v) || 1, low = Math.min(VH * .25, 110); z = Math.max(Math.min(z, .45), Math.min(z, (VW - 140) / Math.max(1, Math.abs(u)), (VH - 100 - low) / Math.max(1, Math.abs(v))));   /* far off: a step back, so the catapult and the crowd are both there */
    X -= u / l * VW * .3; Y -= v / l * VH * .27; const px = u * z, py = v * z; X += Math.max(0, 66 - X - px) - Math.max(0, X + px - VW + 66); Y += Math.max(0, 100 - Y - py) - Math.max(0, Y + py - VH + low); if (!aim && !fly) { X = Math.max(56, Math.min(VW - 56, X)); Y = Math.max(110, Math.min(VH - 70, Y)); } }   /* nothing thrown or aimed: the catapult is never off the screen */
  const p = C.pos || (C.pos = { X, Y, z }), q = C.hold ? k * .6 : k; p.X += (X - p.X) * q; p.Y += (Y - p.Y) * q; p.z += (z - p.z) * k; cam.z = p.z; cam.x = p.X - VW / 2 - (c.x - c.y) * BASE_TW / 2 * p.z; cam.y = p.Y - ORIGIN_Y - (c.x + c.y) * BASE_TH / 2 * p.z; if (C.hold && !C.pin) C.hold.aim = ctAimAt(C.hold.x, C.hold.y); }
const ctInWay = (w, a) => { let end = 0; while (end < CTC.far && !ctStop({ x: w.x + Math.cos(a) * (end + .25), y: w.y + Math.sin(a) * (end + .25) })) end += .25; return S.sv.some((q) => { if (!ctOut1(q)) return false; const dx = q.w.x - w.x, dy = q.w.y - w.y, l = dx * Math.cos(a) + dy * Math.sin(a); const o = Math.abs(dy * Math.cos(a) - dx * Math.sin(a)); return Math.hypot(dx, dy) < CTC.land || (l > 0 && l < end && o < CTC.hit) || Math.hypot(l - end, o) < CTC.boom; }); };   /* one of the town stands where it would land, roll or blow up: the ring turns red */
function ctDraw() {   /* over the town */
  if (!CT && !ctAir.length && !ctTags.length) return; const r = TWs(), P = (w, h = 0) => { const p = project(w.x, w.y); return { x: p.x, y: p.y - h * r * .62 }; }; ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = ctx.lineCap = 'round';
  for (const b of ctAir) if (b.fly) { const p = P(b.w), t = P(b.to), k = b.t / b.n1; ctx.fillStyle = '#0006'; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * .2, r * .1, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 2.5; ctx.globalAlpha = .7; ctx.beginPath(); ctx.ellipse(t.x, t.y, r * .6 * (1.35 - k * .75), r * .3 * (1.35 - k * .75), 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  if (CT) { const c = CT.c;
    for (const z of S.z) if (z.hp > 0 && !z.gtF && (z.mode === 'zbreak' || z.mode === 'zbash') && z.wallT && ctGap(z.w) > 0) { const p = P(z.w), q = r * (gtBig(z) ? .1 : .072); if (p.x < -20 || p.x > VW + 20) continue; ctx.fillStyle = '#3b1512'; ctx.strokeStyle = '#ff7a66'; ctx.lineWidth = 1.8; ctx.globalAlpha = .8; ctx.beginPath(); ctx.arc(p.x, p.y - q * 5.3, q, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(p.x - q * 1.3, p.y - q * 3.2); ctx.quadraticCurveTo(p.x, p.y - q * 5, p.x + q * 1.3, p.y - q * 3.2); ctx.lineTo(p.x + q * .9, p.y); ctx.lineTo(p.x - q * .9, p.y); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1; }   /* at the fence: seen through it */
    const aim = CT.hold ? CT.hold.aim : CT.queue; if (aim) { const t = P(aim), a = Math.atan2(aim.y - c.y, aim.x - c.x), wait = !CT.ready, bad = ctInWay(aim, a), col = bad ? '#ff6d60' : '#c6ff4d'; ctx.globalAlpha = wait ? .5 : .95; ctx.strokeStyle = col; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(t.x, t.y, r * .61, r * .305, 0, 0, 7); ctx.stroke(); ctx.fillStyle = '#fff8dc'; const d = dist(aim, c), h = 1.6 + d * .3;
      for (let i = 1; i < 12; i++) { const k = i / 12, p = P({ x: c.x + (aim.x - c.x) * k, y: c.y + (aim.y - c.y) * k }, 1.2 * (1 - k) + h * 4 * k * (1 - k)); ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 7); ctx.fill(); }
      ctx.fillStyle = col; for (let i = 1; i < 10; i++) { const l = i * .5, w = { x: aim.x + Math.cos(a) * l, y: aim.y + Math.sin(a) * l }; if (ctStop(w)) break; const p = P(w); ctx.globalAlpha = (wait ? .45 : .9) * (1 - i / 12); ctx.beginPath(); ctx.ellipse(p.x, p.y, 4.4, 2.6, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    if (CT.hold) { const h = CT.hold; ctx.globalAlpha = .8; ctx.strokeStyle = h.aim ? '#fff' : '#ffffff88'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h.x0, h.y0, 9, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(h.x0, h.y0); ctx.lineTo(h.x, h.y); ctx.stroke(); ctx.beginPath(); ctx.arc(h.x, h.y, 24, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; } }
  for (const f of ctTags) { const p = P(f.w, 1.6 + (80 - f.a) / 80 * .7); ctx.globalAlpha = Math.min(1, f.a / 25); ctx.font = `800 ${Math.round(f.s)}px Fredoka, sans-serif`; ctx.lineWidth = 5; ctx.strokeStyle = '#000b'; ctx.strokeText(f.t, p.x, p.y); ctx.fillStyle = f.col; ctx.fillText(f.t, p.x, p.y); } ctx.restore(); if (CT) ctHud(); }
function ctHud() {
  const lay = VH < 450 ? 'wide' : 'tall'; let o = $('gt'); if (o && o.dataset.ct !== lay) { o.remove(); o = null; }
  if (!o) { o = document.createElement('div'); o.id = 'gt'; o.dataset.ct = lay; o.innerHTML = `<div class="top" style="justify-content:space-between"><div class="wv" style="grid-auto-flow:column;gap:7px;padding:0 13px;min-height:48px">${CT_CASK}<b></b></div><button class="rb" id="ctX" aria-label="Back to the town">✕</button></div><div class="news" style="opacity:0;${lay === 'wide' ? 'top:12px;bottom:auto' : 'top:auto;bottom:calc(env(safe-area-inset-bottom) + 26px)'}"></div>`; document.body.appendChild(o);
    o.addEventListener('pointerup', (e) => { if (e.isPrimary || e.pointerType !== 'touch') return; const b = e.target.closest('button'), u = document.elementFromPoint(e.clientX, e.clientY); if (b && u && b.contains(u)) b.click(); }); $('ctX').onclick = () => { SFX('click'); ctLeave(); }; }
  const n = String(ctN(CT.b)), e = o.querySelector('.wv b'); if (e.textContent !== n) e.textContent = n; const h = CT.hold, T = S.ctTold ? 0 : 1, tip = h && h.far ? 'Too far from the fence on this side.' : CT.said.txt && performance.now() - CT.said.t < 5e3 ? CT.said.txt : T && !CT.said.did ? (h ? 'Pull back. Let go to throw.' : 'Hold the screen and pull back.') : '', q = o.querySelector('.news'); if (CT.said.did) S.ctTold = 1; if (q.dataset.t !== tip) { q.dataset.t = tip; if (tip) q.textContent = tip; q.style.opacity = tip ? 1 : 0; } }
const CT_CASK = '<svg viewBox="0 0 20 24" width="18" height="22" aria-hidden="true"><path d="M3 2h14c2 6 2 14 0 20H3C1 16 1 8 3 2z" fill="#c4553a"/><path d="M2 7h16M2 17h16" stroke="#343a40" stroke-width="2.4"/></svg>';
