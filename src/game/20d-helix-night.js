/* ---- Helix comes for one person (Sik Fai, 27 Dec, on the picture: "Yes, build it"; 15-STRONGHOLDS.md section 18).
   Dr. Voss calls in the day: tonight their truck comes for the one who can't be infected. Hide them in a building you pick, or guard them.
   Hide: the retrievers search the buildings one by one, from a list made when they arrive (hxOrder: the road side first, where that person sleeps, and where they hid last time).
   The list has an end; then they go home. Guard: that person waits inside the Camp (or a sound building near it) and your best fighters hold the door. A retriever who gets there has to break it in (HX.door), which calls more fighters over; the bags of those you beat are yours (HX.meds).
   Found: they wheel that person to the truck in a cart. Beat the one who pushes it, or stop the truck, and they are free. If the truck gets away, they are in the field lab
   until a raid opens the cages (helixTake / helixFree, 14-missions-events.js).
   S.hx = { st: 'ring' | 'set', who: id, plan: 'hide' | 'guard', b: 'x,y' of the building, on: 1 while Helix is in town, q: buildings still to search, got: they have them, at, g: guards }.
   A column of soldiers walks in behind the truck and spreads over the whole town with flashlights (hxPatrol; Sik Fai, 27 Dec: "add way more helix soldier searching, I would rather the player feel the pressure"):
   they look round the buildings, not in them, and take the one they want if they see them outside. What is searched inside is still the list.
   On raiders: z.hxT soldier, z.hxS retriever (its number), z.hxE escort of that number, z.hxC pushing the cart. On the person: hxc = in the cart or in the truck (mode 'away'). S.ftk.rider = in the truck. ---- */
const HX = { from: 18, part: .54, min: 3, max: 13, look: 170, cart: 1.1, guards: 4, eye: 4.5, send: 4, hold: 150, leash: 3.5, boss: 12, sent: 2, most: 9, meds: 4, door: 800, end: 7200, men: 4, menMax: 24, stand: 57, menEnd: 6000, least: 3400 };
Object.assign(RAIDER_KINDS, { seeker: { name: 'Retriever', icon: '🧬', hp: 1.25, atk: 1, flee: .12, seek: true }, escort: { name: 'Helix guard', icon: '🧬', hp: 1.1, atk: 1, flee: .15, near: true }, sweep: { name: 'Helix soldier', icon: '🧬', hp: .42, atk: .32, flee: .1, near: true } });
const hxKey = (b) => b.x + ',' + b.y, hxAt = (k) => (k ? world.buildings.find((b) => hxKey(b) === k) || (moving && hxKey(moving) === k ? moving : null) : null), hxNm = (q) => q.name.split(' ')[0];
const hxMe = () => (S.hx ? S.sv.find((q) => q.id === S.hx.who) : null);
const hxToday = () => !!(S.hx && (S.hx.on || ((S.fac || {}).helix || {}).raidAt === S.day));   /* the day horde waits a day: one big thing at a time, and the soldiers need the room */
const hxWait = () => bossNear() || dhToday() || !!(S.crisis && S.crisis.night === S.day);   /* a boss, a day horde or a crisis that day: Helix comes a day later */
const hxDue = () => !!S.hx && (!!S.hx.on || ((S.fac || {}).helix || {}).raidAt === S.day && S.hour >= HX.from);
const hxCrew = () => S.z.filter((z) => z.hx && z.hp > 0 && !z.escaped);
const HX_NOT = new Set(['generator', 'pump', 'fuelstill', 'fuelburn', 'watertower', 'floodlight', 'turbine', 'solar']);   /* nobody fits in these */
const hxSpots = () => world.buildings.filter((b) => ENCLOSED(b) && !b.unpaid && !b.burnt && !HX_NOT.has(b.type));
const hxBed = (q) => homeOf(q) || housingOf(q) || campB();
/* how far a building is from where a truck can stop: they may come by any end of the road, and what the page says ("Far from the road") must be what counts at night */
function hxFar(L) { const E = new Map(); for (let i = 0; i < 12; i++) { const e = hwyEnd(); if (!E.has(e + '')) E.set(e + '', ftkRoad({ x: e[0], y: e[1] }, FTK.gap)); } const P = [...E.entries()].map(([k, r]) => (r ? r[r.length - 1] : { x: +k.split(',')[0], y: +k.split(',')[1] })).map((q) => tc(q.x, q.y)); return L.map((b) => Math.min(...P.map((p) => dist(Wd.doorPoint(b), p)))); }
function hxOrder(q) {   /* where they look, first to last. They never look everywhere */
  const L = hxSpots(), D = hxFar(L), m = Math.max(1, ...D), n = Math.min(...D), bed = hxBed(q), last = fac('helix').spot;
  return L.map((b, i) => ({ k: hxKey(b), s: (D[i] - n) / Math.max(1, m - n) * .6 + rnd() - (b === bed ? .4 : 0) - (last && last === hxKey(b) ? .6 : 0) })).sort((a, b) => a.s - b.s).slice(0, Math.max(Math.min(HX.min, Math.max(1, L.length - 2)), Math.min(HX.max, Math.round(L.length * HX.part)))).map((o) => o.k); }
const hxWeak = (b) => bHp(b) < b.max * .35;   /* about to fall: people slip out of it */
function hxBest(not) { const q = hxMe(), A = q ? hxChoices(q).filter((o) => o.b !== not) : [], B = A.filter((o) => !hxWeak(o.b)), L = B.length ? B : A; return L.length ? hxKey((L.find((o) => !o.hot) || L[0]).b) : null; }
function hxChoices(q) {   /* a handful to pick from, the furthest from the road first, one of a kind */
  const bed = hxBed(q), last = fac('helix').spot, B = hxSpots(), D = hxFar(B), L = B.map((b, i) => ({ b, d: D[i] })).sort((a, b) => b.d - a.d), n = L.length, seen = new Set();
  L.forEach((o, i) => { const k = hxKey(o.b); o.hot = o.b === bed ? 1 : k === last ? 2 : 0; o.sub = o.hot === 1 ? `${hxNm(q)} sleeps here` : o.hot === 2 ? 'Hid here last time' : i < n / 3 ? 'Far from the road' : i < n * 2 / 3 ? 'Middle of town' : 'Near the road'; });
const zone = {}; return L.filter((o) => { if (o.hot) return true; const k = DEFS[o.b.type].name + o.sub; if (seen.has(k) || (zone[o.sub] || 0) > 1) return false; seen.add(k); zone[o.sub] = (zone[o.sub] || 0) + 1; return true; }).sort((a, b) => (a.hot ? 1 : 0) - (b.hot ? 1 : 0) || b.d - a.d); }   /* two of each part of town, then the two they know of */

/* ---- the call ---- */
function hxComes(q) { S.hx = { st: 'ring', who: q.id, plan: 'guard', b: null }; }
const hxDrop = () => { hxBedBack(); S.hx = null; fac('helix').raidAt = 0; alerts.delete('hx'); renderAlerts(); };
function hxHour() {   /* every game hour, from facHour */
  const H = S.hx; if (!H || H.on) return; const F = facLive('helix'); if (!F || F.ally || F.taken || !F.raidAt || !fcHxWho()) { hxDrop(); return; }
  if (H.st === 'ring' && F.raidAt === S.day && S.hour >= 9 && S.hour <= 20 && hxMe() && !S.sh && !GT && !S.cut && !S.finale && !titleOn && !skipping) hxRing();
  if ((H.st === 'set' || S.hour >= 20) && !alerts.has('hx')) hxNote(); }
let hxUp = false;
function hxAsk(set) { const q = hxMe(), n = q ? hxNm(q) : ''; return [
  { label: `Hide ${n}`, fn: () => { hxUp = false; set('hide'); hxPick(); } }, { label: `Guard ${n}`, fn: () => { hxUp = false; set('guard'); } }]; }
const hxSet = (plan) => { const H = S.hx; if (!H || H.on) return; H.st = 'set'; H.plan = plan; H.g = null; if (plan !== 'hide') H.b = null; if (plan === 'hide' && !hxAt(H.b)) H.b = hxBest(); choose('hx', plan); hxNote(); saveGame(); };
function hxRing() { if (hxUp) return; const q = hxMe(); if (!q) return; hxUp = true; const line = `"Our truck comes tonight. We only want ${hxNm(q)}. Everyone else can stay asleep."`;
  showEventPopup({ title: 'Helix is calling', text: line, call: { who: RADIO_V.helix.who, from: 'Helix Biotech', icon: '🧬', col: RADIO_V.helix.col, via: 'Radio call', line, sub: '' }, valid: () => { if (S.hx && !S.hx.on && hxMe()) return true; hxUp = false; return false; }, buttons: hxAsk(hxSet) }); }
function hxPlanText() { const H = S.hx; if (H.plan !== 'hide') return 'Guarded by your best fighters'; if (!hxAt(H.b)) H.b = hxBest(); const b = hxAt(H.b); return b ? `Hiding in: ${DEFS[b.type].name}` : 'Nowhere to hide'; }
function hxMoved(a, b) { const o = hxKey(a), n = hxKey(b), H = S.hx, F = (S.fac || {}).helix; if (F && F.spot === o) F.spot = n; if (!H || o === n) return; if (H.b === o) H.b = n; if (H.care && H.care.b === o) H.care.b = n; if (H.q) H.q = H.q.map((k) => (k === o ? n : k)); for (const z of S.z) if (z.hxB === o) z.hxB = n; }   /* a building was moved: the plan goes with it */
function hxNote() { const q = fcHxWho(); if (!q || !S.hx) return; const n = hxNm(q); alerts.delete('hx'); const t = () => `Helix comes for ${n} ${fac('helix').raidAt > S.day ? 'tomorrow' : 'at 21:00'}`;
  note('critical', t(), { key: 'hx', icon: '🧬', dyn: t, log: fac('helix').raidAt > S.day ? null : `🧬 Helix comes for ${n} tonight at 21:00.`, live: () => !!S.hx && !S.hx.on, acts: [{ label: 'Change', ok: () => !!hxMe(), fn: () => showEventPopup({ title: `🧬 ${n.toUpperCase()} ${fac('helix').raidAt > S.day ? 'TOMORROW' : 'TONIGHT'}`, text: hxPlanText(), buttons: hxAsk(hxSet) }) }] }); }
const bldPic = (b) => { const u = window.ZH3D && ZH3D.ready && ZH3D.bthumb && ZH3D.bthumb(b.type, 208, 156); return u ? `<img src="${u}" alt="">` : DEFS[b.type].icon || ''; };
function hxPick() {   /* where: one is already ticked, so closing the page is fine */
  const H = S.hx, q = hxMe(); if (!H || !q || H.on) return; const L = hxPick.L && hxPick.h === H && $('ib').querySelector('.hxP') ? hxPick.L : hxChoices(q); hxPick.L = L; hxPick.h = H; if (!L.some((o) => hxKey(o.b) === H.b) && L.length) H.b = hxKey((L.find((o) => !o.hot) || L[0]).b);
  $('ib').innerHTML = `<div class="phSet fcP hxP"><div class="phCard">${L.map((o) => { const k = hxKey(o.b), on = k === H.b; return `<div class="phR tall fcR${on ? ' on' : ''}" data-k="${k}" role="button"><span class="th">${bldPic(o.b)}</span><span class="tx"><b>${esc(DEFS[o.b.type].name)}</b><small>${esc(o.sub)}</small></span><i class="fcT">${on ? '✓' : ''}</i></div>`; }).join('')}</div><button class="act go phWide" id="hxOk">Hide here</button></div>`;
  const y = $('ib').scrollTop; showPanel(hxNm(q).length > 8 ? 'Hide where?' : `Hide ${hxNm(q)} where?`); $('ib').dataset.pg = 'hx'; $('ib').scrollTop = y;
  $('ib').querySelectorAll('[data-k]').forEach((el) => { el.onclick = () => { if (S.hx !== H) return; H.b = el.dataset.k; const s = $('ib').scrollTop; hxPick(); $('ib').scrollTop = s; }; }); $('hxOk').onclick = () => { closeP(); hxNote(); saveGame(); }; }

/* ---- the night ---- */
let hxOwn = 0;
function hxNight(X) {   /* 21:00, from facHour. false: that person is not at home, so not tonight */
  if (X.ally) { X.raidAt = 0; return true; } const q = helixWho(); if (!q || ['away', 'errand'].includes(q.mode)) return false; X.raidAt = 0; const H = S.hx ||= { st: 'set', who: q.id, plan: 'guard', b: null }; H.who = q.id; H.st = 'set';
  const n0 = S.z.length; banner(`🧬 HELIX IS HERE FOR ${hxNm(q).toUpperCase()}`); hxOwn = 1; try { spawnRaid('helix', X.teams % 3 === 0 && (S.lvl || 1) >= HX.boss); } finally { hxOwn = 0; } const Z = S.z.slice(n0), L = Z.filter((z) => !z.leader && !z.esc), k = L.length > 6 ? 4 : L.length > 4 ? 3 : Math.min(2, L.length);
  Z.forEach((z) => { z.hx = 1; }); L.forEach((z, i) => { const was = RK(z).hp; z.kind = i < k ? 'seeker' : 'escort'; if (i < k) z.hxS = i + 1; else z.hxE = (i - k) % k + 1; z.hp = z.max = Math.round(z.max / was * RK(z).hp); z.wpn = raiderWeapon('thief'); });
  if (H.plan === 'hide' && !hxAt(H.b)) H.b = hxBest(); H.on = 1; H.hid = H.plan === 'hide' ? 1 : 0; H.t = 0; H.q = H.plan === 'hide' ? hxOrder(q) : []; H.got = 0; H.nS = k; hxMen(Z[0]); alerts.delete('hx'); hxCard(q); hxHold(q); return true; }
function hxMen(o) {   /* the soldiers: more of them the bigger the town, and never more than may stand at once */
  if (!o) return; const T = S.ftk && S.ftk.k === 'helix' ? S.ftk : null, a = T ? tc(T.tiles[0].x, T.tiles[0].y) : { ...o.home }, d = zombieTypes.raider, n = Math.max(0, Math.min(HX.menMax, HX.men + (S.lvl || 1), HX.stand - S.z.filter((z) => z.hp > 0).length)), hp = Math.round(d.hp * danger() * RAIDER_KINDS.sweep.hp);
  for (let i = 0; i < n; i++) { const w = { x: a.x + (i % 2 - .5) * .7, y: a.y + (i % 3 - 1) * .3 }; S.z.push({ type: 'raider', human: true, fk: 'helix', fac: 'helix', kind: 'sweep', hx: 1, hxT: i + 1, tk: 1, w, home: { ...a }, pw: (1 + (danger() - 1) * .5) * RAIDER_KINDS.sweep.atk, hp, max: hp, cool: 30, phase: rnd() * 100, mode: 'appear', stateTicks: 90 + (i >> 1) * 40, target: null, path: null, loot: { food: 0, water: 0, mat: 0 }, carried: 0, goalB: null, evadeT: 0, plate: true, gp: 1, wpn: raiderWeapon('thief') }); } }
const HX_MEN = ['Spread out.', 'Check behind the tents.', 'Lights on. Eyes open.', 'It is only a blood test.', 'Come out, please.', 'Nothing here.', 'Next row.'];
function hxLed(z) {   /* each soldier belongs to a retriever: beat him, or send him running, and his soldiers go home too */
  const L = S.z.filter((o) => o.hxS && !o.escaped), m = Math.max(1, S.hx.nS || 1), o = L.find((q) => q.hxS === z.hxT % m + 1); return !!o && o.hp > 0 && (o.ab ? S.hx.t < 1500 : o.mode !== 'rflee'); }
function hxPatrol(z) {   /* from rai(): a soldier's turn */
  const H = S.hx, q = hxMe(); if (z.hxC) { hxCart(z, q); return true; } if (z.mode === 'rflee') return false; if (!H || !H.on || !q || H.got || H.plan === 'free' || H.done || H.t > HX.menEnd || (z.hxT && !hxLed(z))) { z.mode = 'rflee'; z.path = null; z.target = null; return false; }
  const inB = hxInB(q), d = zombieTypes.raider.chase; if (!inB && !['away', 'errand'].includes(q.mode) && dist(q.w, z.w) < HX.eye) return hxGet(z, q);
  if (S.sv.some((s) => s.hp > 0 && !['down', 'hospital', 'away', 'errand'].includes(s.mode) && !insideBuilding(s) && dist(s.w, z.w) < 1.4)) return false;
  z.mode = 'rsneak'; if (z.hxW > 0) { z.hxW--; z.moving = false; if (H.plan === 'hide' && q.mode === 'hiding' && inB && !H.bark && tick > (H.snz || 0) && dist(Wd.doorPoint(inB), z.w) < 2.5) { H.snz = tick + 1400; H.bark = { ...hxWord(rnd() < .5 ? 'Don\'t sneeze...' : 'Don\'t breathe...'), k: hxKey(inB) }; } return true; }
  if (!z.hxP) { const L = world.buildings.filter((b) => !b.burnt && hxKey(b) !== z.hxL && dist(Wd.doorPoint(b), z.w) < 9), A = L.length ? L : world.buildings.filter((b) => !b.burnt), b = A[Math.floor(rnd() * A.length)]; if (!b) return true; const c = { x: b.x + b.w / 2, y: b.y + b.h / 2 }, t = rnd() * 6.28, r = Math.max(b.w, b.h) / 2 + .8, w = Wd.nearestWalkable(world, Math.floor(c.x + Math.cos(t) * r), Math.floor(c.y + Math.sin(t) * r)); z.hxL = hxKey(b); if (!w) return true; z.hxP = tc(w.x, w.y); z.path = null; }
  const r = hxGo(z, z.hxP, d * .95); if (r !== 'moving') { z.hxP = null; z.hxW = 60 + Math.floor(rnd() * 90); z.path = null; if (r === 'arrived' && rnd() < .12 && !S.z.some((o) => o.hxT && o.bark && dist(o.w, z.w) < 6)) hxSay(z, HX_MEN[Math.floor(rnd() * HX_MEN.length)]); } return true; }
let hxSeen = null;
function hxCard(q) { hxSeen = S.hx; const n = hxNm(q), one = () => hxCrew().find((z) => z.hxC) || hxCrew().find((z) => !z.ab) || S.ftk;
  note('critical', S.hx.got ? `Helix has ${n}!` : `Helix is looking for ${n}`, { key: 'hxn', icon: '🧬', log: S.hx.got ? `🧬 Helix found ${n}. Stop them before their truck leaves.` : `🧬 Helix is in town, looking for ${n}.`, at: () => { const o = one(); return o ? o.w : null; }, live: () => !!S.hx && !!S.hx.on, dyn: () => (S.hx && S.hx.got ? `Helix has ${n}! Stop them` : `Helix is looking for ${n}`) }); }
const hxOut = (s) => !['down', 'hospital', 'away', 'errand', 'rescueTo', 'rescueCarry', 'fieldAid'].includes(s.mode) && !s.carrying && !s.rescuing && !(s.para > 0);
function hxHold(s) { s.facility = null; s.activity = null; s.dest = null; s.path = null; s.purpose = null; s.target = null; s.sleeping = false; if (s.mode === 'chat') endChat(s); if (s.mode === 'pitch') endPitch(s); }
function hxPost() { const c = campB(); if (c && ENCLOSED(c) && !hxWeak(c)) return hxKey(c); const t = tileOf(townCentre()), L = hxSpots().sort((a, b) => (hxWeak(a) ? 99 : 0) - (hxWeak(b) ? 99 : 0) + Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y)); return L[0] ? hxKey(L[0]) : null; }   /* guarded: they wait inside, in the Camp or the nearest sound building to the middle of town, and the guards hold the door */
const hxStand = () => { const u = hxMe(), c = (u && u.mode === 'hospital' && u.careAt) || (S.hx && S.hx.plan === 'guard' && hxAt(S.hx.b)) || campB(), p = c && Wd.approachTile(c); return p ? tc(p.x, p.y) : tc(...Object.values(tileOf(townCentre())).slice(0, 2)); };
const hxGone = (id) => { const q = S.sv.find((s) => s.id === id); return !q || q.hp <= 0 || ['down', 'hospital', 'away', 'errand', 'hiding'].includes(q.mode); };
const hxN = () => Math.min(HX.most, HX.guards + Math.floor(S.sv.filter((q) => isFighter(q) && q.hp > 0).length / 5) + (S.z.some((z) => z.hx && z.leader && z.hp > 0) ? 3 : 0));   /* a bigger town puts more round them, and more again when their leader is along */
function hxGuards() { const H = S.hx; if (!H.g || (tick % 60 === 0 && H.gT !== tick && (H.gT = tick) && (H.g.length < hxN() || H.g.some(hxGone)))) { const L = S.sv.filter((q) => q.id !== H.who && isFighter(q) && canFight(q) && hxOut(q) && !(H.g || []).includes(q.id)).sort((a, b) => shPower([b]) - shPower([a])); H.g = [...(H.g || []).filter((id) => !hxGone(id)), ...L.map((q) => q.id)].slice(0, hxN()); } return H.g; }
const hxKept = (q) => hxDue() && !S.hx.got && S.hx.plan !== 'free' && q.id === S.hx.who;   /* the one they want: not sent to rescue, to fight or to a building under attack while Helix looks for them */
const hxOnGuard = (q) => !!S.hx && S.hx.plan === 'guard' && !S.hx.got && (S.hx.g || []).includes(q.id) && hxDue();   /* a guard is not called away to a rescue or a building under attack */
const hxQuiet = (b) => !!S.hx && ['hide', 'guard'].includes(S.hx.plan) && hxKey(b) === S.hx.b && hxDue() && !S.hx.got && !S.sv.some((q) => !hxKept(q) && (insideBuilding(q) === b || (q.mode === 'hiding' && q.hideAt === b)));   /* only the one they want is in there, quiet as a mouse: zombies pass it by */
const hxStays = (q, L) => hxDue() && !S.hx.got && S.hx.plan !== 'free' && (hxKept(q) || (S.hx.plan === 'guard' && (S.hx.g || []).includes(q.id) && !L.some((z) => dist(z.w, q.w) < 5)));   /* the one they want does not run out to fight, and the guards wait for them */
function hxGo(s, to, sp) { const r = followPath(s, to, sp); s.moving = r === 'moving'; return r; }
function hxAi(s) {   /* from ai(): the one they want, and those who guard them. true: nothing else to do this tick */
  const H = S.hx; if (s.hxc) { s.moving = false; return true; } if (!H || !hxDue()) return false; const me = s.id === H.who; if (!me && (H.plan !== 'guard' || !hxGuards().includes(s.id))) return false; if (H.got || !(hxOut(s) || (me && H.plan === 'hide' && s.mode === 'hospital' && hxAt(H.b)))) return false;
  if (me && H.plan === 'guard' && !hxAt(H.b)) H.b = hxPost();
  if (me && H.plan !== 'free' && (H.plan === 'hide' || hxAt(H.b))) { const b = hxAt(H.b); if (b && s.mode === 'hospital') { H.care = { b: s.careAt ? hxKey(s.careAt) : '', t: s.stateTicks, n: s.careTotal }; s.careAt = null; s.mode = 'free'; }   /* a patient gets up for it, and goes back to bed after (hxEnd) */
    if (!b || b.burnt || (H.bad || 0) > 4) { const o = s.hideAt && s.hideAt !== b && bHere(s.hideAt) ? s.hideAt : hxAt(hxBest(b)); if (!o) return false; H.b = hxKey(o); H.bad = 0; return false; }
    if (s.mode === 'hide' && s.hideAt && s.hideAt !== b && hxWeak(b) && bHere(s.hideAt)) { H.b = hxKey(s.hideAt); H.bad = 0; return false; }   /* it was about to fall, they slipped out to the next one */
    if (s.mode === 'hiding' && s.hideAt === b) { H.bad = 0; s.stateTicks = 200; s.moving = false; s.why = H.plan === 'guard' ? `Safe in the ${DEFS[b.type].name}` : `Hiding from Helix in the ${DEFS[b.type].name}`; if (tick % 90 === 0) { s.thirst = Math.max(0, s.thirst - .5); s.hunger = Math.max(0, s.hunger - .4); s.fatigue = Math.max(0, s.fatigue - 1); } return true; }
    if (s.mode === 'hide' && s.hideAt === b) return false; if (s.mode === 'hide' || s.mode === 'free') H.bad = (H.bad || 0) + (H.went ? 1 : 0); H.went = 1; hxHold(s); s.mode = 'hide'; s.hideAt = b; s.stateTicks = 9999; s.why = `Going ${H.plan === 'guard' ? 'to safety' : 'to hide'} in the ${DEFS[b.type].name}`; return true; }
  if (me && s.mode === 'chase' && s.target && s.target.human) { hxHold(s); s.mode = 'wait'; }
  if (!me && s.mode === 'chase' && s.target && !s.target.hxG && !cmdLed(s) && hxMe() && !(s.fleeT > 0) && dist(s.w, hxMe().w) > HX.leash && dist(s.w, s.target.w) > 1.5) { hxHold(s); s.mode = 'wait'; s.sentZ = null; hxGo(s, hxStand(), CHASE); return true; }   /* a guard does not run after someone and leave them alone */
  if (['chase', 'attack', 'recover'].includes(s.mode) || s.fleeT > 0 || s.mode === 'hide' || s.mode === 'hiding') return false; { const th = threatOf(s); if (th && !(me && th.human)) return false; }   /* the one they want stays put when Helix comes near: that is what the guards are for */
  const c = hxStand(), i = me ? 0 : H.g.indexOf(s.id) + 1, a = i * 1.57, to = me ? c : { x: c.x + Math.cos(a) * .8, y: c.y + Math.sin(a) * .8 }, at = me || vehFree(to) ? to : c; if (s.purpose !== 'hx') { hxHold(s); s.purpose = 'hx'; s.mode = 'wait'; } s.stateTicks = 60; s.why = me ? 'Staying close to the guards' : `Guarding ${hxNm(hxMe() || s)}`;
  if (dist(s.w, at) > (me ? .35 : .5)) { hxGo(s, at, CHASE); return true; } s.moving = false; return true; }
const hxFit = (s) => s.hp > s.max * .25 && isFighter(s) && !['down', 'hospital', 'away', 'errand', 'hide', 'hiding'].includes(s.mode) && !(s.fleeT > 0);
const hxSay = (o, t, shout) => { o.bark = { t, st: shout ? 'shout' : 'talk', f: 200, f0: 200, pri: 2, k: 'hx' }; };
const hxInB = (q) => insideBuilding(q) || (q.mode === 'hiding' ? q.hideAt : null);
function hxDoor(z, b) {   /* guarded: he breaks the door in, which takes a while and is heard; whoever can still fight comes */
  b.hit = 10; SFX('hit'); if (z.stateTicks === HX.door) { hxSay(z, 'Open the door, please.'); S.hx.bark = { ...hxWord('They\'re at the door!'), k: hxKey(b) }; }
  S.sv.filter((s) => ftkFit(s) && !cmdLed(s) && s.target !== z && !(['attack', 'recover'].includes(s.mode))).sort((a, c) => dist(a.w, z.w) - dist(c.w, z.w)).slice(0, 2).forEach((s) => { if (insideBuilding(s)) s.w = { ...Wd.approachPoint(insideBuilding(s)) }; s.sleeping = false; s.skipZ = null; s.sentZ = z; engage(s, z); }); }
function hxHeld(z, q) {   /* guarded: he has to get hold of them first, and the nearest guard turns on him */
  z.moving = false; z.path = null; if (!z.hxG) { hxSay(z, 'You. Come with us.'); const g = S.sv.filter((s) => s !== q && (S.hx.g || []).includes(s.id) && hxFit(s) && s.target !== z && dist(s.w, z.w) < 9).sort((a, b) => dist(a.w, z.w) - dist(b.w, z.w))[0]; if (g) { g.skipZ = null; engage(g, z); } }
  z.hxG = (z.hxG || 0) + 1; return z.hxG > HX.hold; }
function hxGet(z, q) {   /* he sees them outside: at them, past whoever stands close by */
  const H = S.hx, d = zombieTypes.raider.chase, g = S.sv.filter((s) => s !== q && hxFit(s) && dist(s.w, q.w) < 2.6 && !insideBuilding(s)).sort((a, b) => dist(a.w, z.w) - dist(b.w, z.w))[0], by = q.rescuer && q.rescuer.carrying === q ? q.rescuer : null, e = by || (dist(z.w, q.w) < 3 && g) || null;
  if (e && !e.medic) { z.target = e; z.mode = 'zchase'; z.path = null; return true; } z.mode = 'rsneak'; if (dist(z.w, q.w) < .95) { if (H.plan === 'guard' && !hxHeld(z, q)) return true; hxGrab(z, q); return true; } z.hxG = 0; const r = hxGo(z, q.w, d * 1.25); if (r === 'fail' && (z.hxF = (z.hxF || 0) + 1) > 8) { z.mode = 'rflee'; z.path = null; } return true; }
function hxSeek(z) {   /* from rai(): a retriever's turn. false: the ordinary raider goes on (running home) */
  const H = S.hx, q = hxMe(), d = zombieTypes.raider.chase; if (z.hxC) { hxCart(z, q); return true; } if (z.mode === 'rflee') return false; if (!H || !H.on || !q || H.got) { z.mode = 'rflee'; z.path = null; return false; }
  const inB = hxInB(q), out = !inB && !['away', 'errand'].includes(q.mode), sees = out && (H.plan === 'guard' || dist(q.w, z.w) < HX.eye);
  if (sees) return hxGet(z, q);
  if (H.plan === 'guard' && !inB) { z.mode = 'rflee'; z.path = null; return false; }   /* they are not in town any more */
  if (!z.hxB || !hxAt(z.hxB)) { if (H.plan === 'guard') { z.hxB = inB && (z.hxTry || 0) < 6 ? hxKey(inB) : null; z.hxTry = (z.hxTry || 0) + 1; } else { const L = (H.q || []).slice(0, 2).map(hxAt).filter(Boolean).sort((a, b) => dist(Wd.doorPoint(a), z.w) - dist(Wd.doorPoint(b), z.w)); H.q = (H.q || []).filter((k) => hxAt(k)); z.hxB = L[0] ? hxKey(L[0]) : null; if (z.hxB) H.q.splice(H.q.indexOf(z.hxB), 1); }
    z.hxF = 0; z.path = null; if (!z.hxB && H.plan === 'hide' && H.t < HX.least) return hxPatrol(z);   /* a small town is looked through soon: they walk its streets a while longer */ if (!z.hxB) { z.mode = 'rflee'; if (!H.done) { H.done = 1; hxSay(z, 'Not here. Let\'s go.'); } return false; } }
  const b = hxAt(z.hxB); z.goalB = b;
  if (H.plan === 'guard' && inB === b) { const g = S.sv.filter((s) => s !== q && hxFit(s) && !insideBuilding(s) && dist(s.w, z.w) < 3).sort((a, c) => dist(a.w, z.w) - dist(c.w, z.w))[0]; if (g) { z.target = g; z.mode = 'zchase'; z.path = null; return true; } }   /* the one they want lies in care: past the guards at the door first */
  if (z.mode === 'rsteal') { z.moving = false; if (z.stateTicks > 0) { if (H.plan === 'guard' && z.stateTicks % 200 === 0) hxDoor(z, b); z.stateTicks--; const p = q.mode === 'hiding' && inB; if (p && z.stateTicks === 90 && b !== p && dist(Wd.doorPoint(p), z.w) < 7) H.bark = { ...hxWord('Don\'t sneeze...'), k: hxKey(p) }; return true; }
    z.mode = 'rsneak'; z.hxB = null; if (inB === b) { hxGrab(z, q); return true; } hxSay(z, ['Not in this one.', 'Empty.', 'Nobody here.', 'Next one.'][Math.floor(rnd() * 4)]); return true; }
  z.mode = 'rsneak'; const r = hxGo(z, Wd.doorPoint(b), d * 1.2); if (r === 'arrived') { z.mode = 'rsteal'; z.stateTicks = H.plan === 'guard' ? HX.door : HX.look; z.path = null; } else if (r === 'fail' && ++z.hxF > 3) z.hxB = null; return true; }
const hxWord = (t) => ({ bark: { t, st: 'talk', f: 220, f0: 220 } });
function hxEscort(z) {   /* a guard of theirs keeps by his retriever, and by the cart once they have it */
  if (z.mode === 'rflee') return false; const C = hxCrew().filter((o) => !o.ab), L = C.find((o) => o.hxC) || C.find((o) => o.hxS === z.hxE && o.mode !== 'rflee') || C.find((o) => o.hxS && o.mode !== 'rflee'); if (!L) { if (hxCrew().some((o) => o.hxS && o.ab) && S.ftk && S.ftk.leg !== 'out' && S.ftk.t < 300 && !(S.hx || {}).done) { z.moving = false; z.mode = 'rsneak'; return true; } z.mode = 'rflee'; z.path = null; return false; }
  if (S.sv.some((s) => s.hp > 0 && !['down', 'hospital', 'away', 'errand'].includes(s.mode) && !insideBuilding(s) && dist(s.w, z.w) < 2.2) && dist(z.w, L.w) < 5) return false; z.mode = 'rsneak'; if (dist(z.w, L.w) > 1.5) { hxGo(z, L.w, zombieTypes.raider.chase * 1.3); return true; } z.moving = false; return true; }

/* ---- found: the cart, the truck ---- */
function hxGrab(z, q) {
  const H = S.hx, r = q.rescuer; if (r && !r.medic) { if (r.rescuing === q) r.rescuing = null; if (r.carrying === q) r.carrying = null; enterPost(r); } if (q.cmd) q.cmd = null; enterFree(q); hxHold(q); q.rescuer = null; q.hideAt = null; q.careAt = null; q.bleed = null; q.hp = Math.max(1, q.hp); q.mode = 'away'; q.hxc = Math.max(1, Math.round(q.hp)); q.why = 'Helix has them!'; q.w = { ...z.w };
  for (const s of S.sv) if (s.aidTo === q) { s.aidTo = null; enterPost(s); } for (const o of S.z) if (o.target === q) { o.target = null; if (['zchase', 'zattack', 'zrecover'].includes(o.mode)) o.mode = o.human ? 'rsneak' : 'idle'; }
  if (!z.ftk && S.ftk && S.ftk.k === 'helix' && S.ftk.job === 'raid' && ['stop', 'go'].includes(S.ftk.leg)) { z.ftk = z.tk = 1; z.home = { ...ftkSide(S.ftk, 0) }; }   /* a soldier on foot takes them to the truck too */
  H.got = 1; H.at = { ...z.w }; H.q = []; z.hxC = 1; z.mode = 'rflee'; z.path = null; z.target = null; for (const o of hxCrew()) if (o.hxS && o !== z) { o.mode = 'rflee'; o.path = null; o.target = null; }
  hxSay(z, 'Got them!', true); H.bark = { ...hxWord('A little help?!'), at: 1, wait: 90 }; SFX('alarm'); S.alert = Math.max(S.alert || 0, 1200); hxCard(q); hxChase(z); saveGame(); }
function hxChase(z) {   /* the nearest fit fighters go after the cart by themselves */
  const L = S.sv.filter((s) => ftkFit(s) && !cmdLed(s) && s.target !== z).sort((a, b) => dist(a.w, z.w) - dist(b.w, z.w)).slice(0, HX.send); L.forEach((s, i) => { if (insideBuilding(s)) s.w = { ...Wd.approachPoint(insideBuilding(s)) }; s.sleeping = false; s.skipZ = null; s.sentZ = z; engage(s, z); if (!i) hxSay(s, 'Stop them!', true); }); return L.length; }
const hxCartAt = (z) => (z.hxD ? { x: z.w.x + z.hxD.x, y: z.w.y + z.hxD.y } : { ...z.w });
function hxCart(z, q) {
  if (!q || !q.hxc) { z.hxC = 0; return; } z.target = null; const d = zombieTypes.raider.chase * HX.cart, r = followPath(z, z.home, d); z.moving = r === 'moving'; z.mode = 'rflee'; { const p = z.pv || z.w, l = Math.hypot(z.w.x - p.x, z.w.y - p.y); if (l > .001) z.hxD = { x: (z.w.x - p.x) / l * .5, y: (z.w.y - p.y) / l * .5 }; } q.w = { ...z.w }; S.hx.at = hxCartAt(z);
  if (r === 'moving' && dist(z.w, z.home) > .6) return; if (r === 'fail' && dist(z.w, z.home) > 1.5 && ftkRetry(z)) return;
  if (ftkHome(z)) { z.hxC = 0; S.ftk.rider = 1; return; } if (S.ftk && S.ftk.job === 'raid' && ['stop', 'go'].includes(S.ftk.leg) && z.ftk) { z.w = { ...z.home }; if (ftkHome(z)) { z.hxC = 0; S.ftk.rider = 1; } return; }
  z.hxC = 0; z.hp = 0; z.escaped = true; hxLost(); }   /* on foot, over the edge of the map */
function hxFree(at) {   /* out of the cart, or out of the stopped truck */
  const H = S.hx, q = S.sv.find((s) => s.hxc); if (!q) return; q.hxc = 0; delete q.hxc; const t = Wd.nearestWalkable(world, Math.floor(at.x), Math.floor(at.y)); q.w = Wd.walkable(world, Math.floor(at.x), Math.floor(at.y)) || !t ? { ...at } : tc(t.x, t.y); q.pv = { ...q.w }; enterFree(q, 60); q.why = 'Free again'; for (const z of S.z) z.hxC = 0; if (S.ftk) S.ftk.rider = 0;
  if (H) { H.got = 0; H.back = 1; H.bark = null; H.plan = 'free'; } bark(q, 'happy', {}, { pri: 2, line: 'My hero! All of you!' }); SFX('rescued'); note('important', `${q.name} is free!`, { icon: '🧬', at: { ...q.w }, log: `You got ${q.name} back from Helix.` }); for (const z of hxCrew()) if (!z.leader && !z.esc && !z.ab && z.mode !== 'rflee') { z.mode = 'rflee'; z.path = null; z.target = null; } }
function hxLost() { const q = S.sv.find((s) => s.hxc); if (!q) return; delete q.hxc; if (S.hx) S.hx.lost = 1; helixTake(q); }
function hxTick() {   /* every tick, after the trucks */
  const H = S.hx; if (!H || !H.on) return; H.t++; if (H.t > HX.end && H.t % 60 === 0) for (const z of hxCrew()) if (!z.ab && !z.hxC && z.mode !== 'rflee') { z.mode = 'rflee'; z.target = null; z.path = null; }   /* on foot too, with their leader or not: it is over by morning */ if (hxSeen !== H && hxMe()) hxCard(hxMe());   /* after a load */ const q = S.sv.find((s) => s.hxc); if (H.bark && !(H.bark.wait-- > 0) && --H.bark.bark.f <= 0) H.bark = null;
  if (q) { const z = S.z.find((o) => o.hxC && o.hp > 0 && !o.escaped), T = S.ftk; if (z) H.at = hxCartAt(z); else if (T && T.rider && T.leg !== 'wreck') { H.at = { ...T.w }; q.w = { ...T.w }; } else hxFree(H.at || q.w); }
  if (tick % 60 === 17 && H.got) { const z = S.z.find((o) => o.hxC && o.hp > 0); if (z && !S.sv.some((s) => s.target === z)) hxChase(z); }
  if (tick % 60 === 47 && S.ftk && S.ftk.rider && ftkLive() && !ftkTeam(S.ftk).length) for (const s of S.sv.filter((o) => ftkFit(o) && !cmdLed(o)).sort((a, b) => dist(a.w, S.ftk.w) - dist(b.w, S.ftk.w)).slice(0, HX.sent)) ftkGo(s, S.ftk);   /* two go for the truck by themselves; the button sends more */
  if (tick % 30 === 23 && !hxCrew().length && !(S.ftk && S.ftk.k === 'helix' && S.ftk.job === 'raid' && S.ftk.leg !== 'wreck')) hxEnd(); }
function hxBedBack(H = S.hx, q = hxMe()) {   /* a patient who got up to hide goes back to bed: it is over, or not tonight */
  const C = H && H.care; if (!C) return; delete H.care; if (!q || !S.sv.includes(q) || q.hxc || !['hide', 'hiding', 'free'].includes(q.mode) || !(q.wounded || q.hp < q.max * .85)) return;
  const b = hxAt(C.b) || careDest(); hxHold(q); q.hideAt = null; q.careAt = b; q.w = { ...sitePoint(b) }; q.mode = 'hospital'; q.stateTicks = C.t; q.careTotal = C.n; }
function hxEnd() {
  const H = S.hx, F = fac('helix'), q = hxMe(); if (S.sv.some((s) => s.hxc)) hxFree(H.at); if (H.hid) F.spot = H.b; S.hx = null; alerts.delete('hxn'); renderAlerts(); if (!q || F.taken || H.lost) { saveGame(); return; }
  if (q.mode === 'hiding' || q.mode === 'hide') { q.hideAt = null; enterFree(q, 60); hxBedBack(H, q); } if (q.purpose === 'hx') enterFree(q, 60); renownGain(8, `Kept ${hxNm(q)} from Helix`); q.sat = Math.min(100, (q.sat || 0) + 6);
  const m = H.plan === 'guard' ? Math.max(0, Math.min(HX.meds, H.k || 0, Math.floor(rareCap() - (S.meds || 0)))) : 0; if (m) { S.meds = (S.meds || 0) + m; flow('meds', 'Left by Helix', m); }   /* those who stood their ground go through the bags Helix dropped */
  note('important', `Helix left without ${hxNm(q)}${m ? ` · +${m} medicine` : ''}`, { icon: '🧬', log: `🧬 Helix left without ${q.name}.${m ? ` They dropped ${m} medicine.` : ''}` }); if (!H.back) setTimeout(() => bark(q, 'happy', {}, { pri: 2, line: H.plan === 'hide' ? 'I sneezed twice.' : 'Same time next week?' }), 900); saveGame(); }
function hxLoad() {   /* after a load: whoever was in the cart or the truck still is, if that is still there */
  hxUp = false; const q = S.sv.find((s) => s.hxc); if (S.hx && !hxMe() && !fcHxWho()) S.hx = null; if (!q) return; const ok = S.hx && S.hx.on && (S.z.some((z) => z.hxC && z.hp > 0) || (S.ftk && S.ftk.rider)); if (ok) { q.mode = 'away'; return; } delete q.hxc; enterFree(q, 60); }
function hxDraw() {   /* the words of someone who is not drawn: hidden in a building, in the cart or in the truck */
  const H = S.hx, B = H && H.bark; if (!B || B.wait > 0 || !B.bark || ftkSh() || S.cut) return; const b = B.k ? hxAt(B.k) : null, w = b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : H.at; if (!w) return; const p = project(w.x, w.y); drawBark(B, p, p.y - CHAR_H * TWs() * (b ? .9 : 1.05)); }
