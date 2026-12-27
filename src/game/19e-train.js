/* ---------------- The Last Train: a new stronghold, only on its own test page (27 Dec) ----------------
   Sik Fai, 27 Dec: "Ok run them" (number 10: "New stronghold: design one and build a test you can play"). The live game never sees it: everything here
   is behind TRAIN (window.ZH_TRAIN on the test's own page, or ?train=1), and without it nothing is added to the lists of places.
   The place: the last evacuation train stopped in a tunnel in the first days, and nobody got off. Seven cars in one line, tail to engine.
   House rule: the dead keep climbing in at the tail, a few more each time. A lever in every car lets the cars behind it go: they roll back down the
   tunnel with every dead thing on them, and it is quiet for a while. What is in a car comes home if the car is still coupled at the end, or if
   half of it if somebody took the time to grab it. The Conductor gets on once the squad is in the fourth car, walks after them and never stops: kill him, or let him go
   with a car. In the engine: hold the controls until it runs, then the train drives out, and the last of the dead on it have to go.
   All that a visit changes is in H.train (plain data, so 19d-fight-save.js keeps it): cut = how many cars are gone, cuts = when each lot went (the 3D view
   rolls them away), next = when the next ones climb in, n = how many times they have, left = the dead that went with the cars, boss, go = when it began to move. */
const TR_L = 9, TR_W = 4, TR_Y = 2, TR_STEP = TR_L + 1;   /* a car: 9 by 4 tiles, and the gangway between two */
const TR_CARS = [
  { name: 'The Last Coach', icon: '🧳', goods: 'Grab the luggage', loot: { cloth: 5, food: 4 }, spawn: [['walker', 5]] },
  { name: 'The Sleeper', icon: '🛏', goods: 'Grab the blankets', loot: { cloth: 6, meds: 1 }, spawn: [['walker', 4], ['crawler', 2]] },
  { name: 'The Dining Car', icon: '🥫', goods: 'Grab the food', loot: { food: 12, water: 6 }, spawn: [['walker', 6], ['bloated', 2]] },
  { name: 'The Mail Car', icon: '📦', goods: 'Grab the parcels', loot: { mat: 10, cloth: 3 }, spawn: [['walker', 5], ['spitter', 3]] },
  { name: 'The Hospital Car', icon: '💊', goods: 'Grab the medicine', loot: { meds: 6 }, spawn: [['walker', 5], ['runner', 4]] },
  { name: "The Guards' Coach", icon: '🔫', goods: 'Grab the ammunition', loot: { ammo: 16 }, spawn: [['riot', 3], ['walker', 5]] },
  { name: 'The Engine', icon: '🚂', spawn: [['walker', 4], ['runner', 3]] } ];
const trHalf = (L) => Object.fromEntries(Object.entries(L).map(([k, n]) => [k, Math.ceil(n / 2)]));   /* what two arms can carry; the rest comes only with the car */
const TR_N = TR_CARS.length, TR_HOLD = 40, TR_RIDE = 26, trX = (i) => i * TR_STEP;
const TR_BOSS = { type: 'alpha', name: 'The Conductor', hp: 900, atk: 16, big: 1.45, spd: .0092, pat: 'slam', patGap: 480, late: true };
function shPlanTrain(lv) { const P = shNewPlan(trX(TR_N) - 1, TR_W + TR_Y * 2, { theme: 'train', noEdgeProps: true }), D = (k, x, y, o) => shDeco(P, k, x, y, o), B = TR_Y + TR_W - 1;   /* B: the row along the near side; TR_Y: the row along the far side */
  TR_CARS.forEach((c, i) => { const id = 'c' + i, x = trX(i); shRoom(P, id, x, TR_Y, TR_L, TR_W, c.name, '#7d7263'); P.route.push(id); P.spawn[id] = c.spawn; if (i) shLink(P, 'c' + (i - 1), id, false, TR_Y + 1, 2);
    if (i) shThing(P, 'trLever', x, TR_Y, { car: i, use: 4, fast: ['Mechanic', 'Engineer'], label: 'Let the cars behind go', icon: '🔗', sub: 'They roll away, with everything on them', fx: 'trLet' }); });
  const goods = (i, x, y) => shThing(P, 'trGoods', trX(i) + x, y, { car: i, use: 5, fast: ['Scavenger'], label: TR_CARS[i].goods, icon: TR_CARS[i].icon, sub: 'Half now, half if the car gets home. Draws more dead', loot: trHalf(TR_CARS[i].loot) });
  /* the last coach: seats both sides */
  for (const x of [2, 4, 6]) { D('trSeat', x, TR_Y); if (x !== 4) D('trSeat', x, B); } goods(0, 7, B);
  /* the sleeper: berths along the far side, some still taken */
  for (const [x, z] of [[1.6, 'walker'], [3.6, ''], [5.6, 'walker'], [7.4, lv > 10 ? 'runner' : 'walker']]) { shThing(P, 'bed', trX(1) + x, TR_Y, { r: 0, room: 'c1', ...(z ? { sleeper: z } : {}) }); } D('trTrunk', trX(1) + 3, B); D('trTrunk', trX(1) + 5, B); goods(1, 7, B);
  /* the dining car: tables, and the bar across half of it */
  for (const x of [1.6, 3.9]) { D('trTable', trX(2) + x, TR_Y); D('trTable', trX(2) + x, B); } D('trBar', trX(2) + 6, TR_Y + 2.5); goods(2, 7, B);
  /* the mail car: stacks that make the way through an S */
  D('trMail', trX(3) + 2, TR_Y + .5); D('trMail', trX(3) + 5, TR_Y + 2.5); D('trSacks', trX(3) + 4, TR_Y); goods(3, 7, TR_Y);
  /* the hospital car */
  for (const x of [2.4, 5.2]) D('trStretcher', trX(4) + x, TR_Y); D('trStretcher', trX(4) + 3.6, B); D('trCabinet', trX(4) + 6.8, TR_Y); goods(4, 7, B);
  shThing(P, 'trAid', trX(4) + 1, B, { use: 4, fast: ['Medic'], label: 'Patch everyone up', icon: '🩹', fx: 'trAid', doneText: '✓ Patched up' });
  /* the guards' coach: their last barricade */
  D('trBags', trX(5) + 5, TR_Y + .5); D('trSeat', trX(5) + 2, B); D('trSeat', trX(5) + 2, TR_Y); D('trRack', trX(5) + 7, TR_Y); goods(5, 7, B);
  /* the engine: the big diesel in the middle, the cab in front of it */
  D('trEngine', trX(6) + 3, TR_Y + 1.5);
  shThing(P, 'trCab', trX(6) + 8, TR_Y + 1.5, { use: 3, fast: ['Mechanic', 'Engineer'], label: 'Start the engine', icon: '🚂', sub: `Then hold it for ${TR_HOLD} seconds`, fx: 'trStart', task: 'engine', secs: TR_HOLD, r: 2.4 });
  P.startRoom = 'c0'; P.bossRoom = 'c0'; P.boss = { ...TR_BOSS, room: 'c0' }; P.weak = [1, 1]; P.mystT = ['walker', 'walker'];
  /* where they get on and off is the tail of whatever is still coupled. The plan's print (shPrint) is taken from its JSON, which stays that of a whole train */
  const tail = (x, y) => ({ get x() { return trX((S.sh && S.sh.train && S.sh.train.cut) || 0) + x; }, y, toJSON: () => ({ x, y }) }); P.start = tail(2.2, TR_Y + 1); P.exit = tail(.3, TR_Y + 1);
  P.tasks = [{ k: 'flag', id: 'engine', flag: 'out', label: 'Get to the engine' }];
  P.setup = (H) => { H.train = { cut: 0, cuts: [], next: 32 * 60, n: 0, left: 0, boss: '', go: 0, k: trK }; }; P.tick = trTick;
  Object.defineProperty(P, 'tough', { get: () => (S.sh && S.sh.train ? S.sh.train.k : trK) || 1 }); return P; }   /* how strong the dead are on this try; it is the fight's, not the plan's, so it stays out of the plan's print */
let trK = 1;
/* ---- the rules ---- */
const trBehind = (H, i) => H.units.filter((u) => u.hp > 0 && u.w.x < SH_AX + trX(i));   /* who still stands in the cars before car i */
const trRoll = (t) => { const s = Math.max(0, t) / 60; return s < 5 ? .55 * s * s : 13.75 + 5.5 * (s - 5); };   /* how far a car has rolled, in tiles, t ticks after it was let go */
function trCut(H) { const t = H.train, g = shGrid(); if ((g.trCut || 0) === t.cut) return; for (const row of g) for (let x = 0; x < trX(t.cut); x++) row[x] = null; g.trCut = t.cut; }   /* no floor where the cars were */
function trAway(H, s, near) {   /* hurt and playing safe: where to step back to, up to six tiles off and never past one of the dead; null: nowhere, so they fight */
  const x = s.w.x - SH_AX, l = near.some((z) => z.w.x <= s.w.x), r = near.some((z) => z.w.x > s.w.x); if (l && r || H.t < (s.cornered || 0)) return null; let last = H.train.cut; while (last < TR_N - 1 && H.rev['c' + (last + 1)] && H.doors[last].open) last++;
  const on = H.zs.filter((z) => z.hp > 0 && !z.hid && !z.adrift).map((z) => z.w.x - SH_AX), g = r ? Math.max(trX(H.train.cut) + 1, x - 6, ...on.filter((q) => q <= x).map((q) => q + 2)) : Math.min(trX(last) + TR_L - 1.5, x + 6, ...on.filter((q) => q > x).map((q) => q - 2));
  if ((r ? x - g : g - x) > 1.2) return shWorld(r ? Math.ceil(g) : Math.floor(g), TR_Y + 1); s.cornered = H.t + 180; return null; }   /* cornered: they stand and fight for three seconds before they look for a way again */
function trShut(H, at) { const c = Math.floor((at.x - SH_AX + 1) / TR_STEP); for (let i = H.train.cut + 1; i <= c && i < TR_N; i++) if (!H.rev['c' + i] && !H.doors[i - 1].open) return i - 1; return -1; }   /* a tap on a car still shut: the door that is in the way (-1: none) */
function trLetGo(H, i) { const t = H.train, edge = SH_AX + trX(i), from = t.cut; if (i <= from) return;
  for (const u of H.units) if (u.hp <= 0 && u.w.x < edge) { u.w = shWorld(trX(i) + .8 + H.units.indexOf(u) * .15, TR_Y + 1.5); shFx(u.w, `${u.name} is pulled clear`, '#ffe9b8'); }
  for (const u of H.units) if (u.w.x < edge) { u.w = { x: edge + .3, y: u.w.y }; u.path = null; }   /* whoever pulls it may still have a foot in the gangway */
  let n = 0; for (const z of H.zs) if (z.hp > 0 && z.w.x < edge) { z.frozen = true; z.adrift = { x: z.w.x, y: z.w.y, at: H.t }; z.moving = false; z.bash = null; if (z.mode !== 'sleep') z.mode = 'idle'; n++; if (z.boss) { t.boss = 'left'; banner('THE CONDUCTOR IS GONE'); say(`${z.name} stands in the last door and gets smaller. He does not wave.`, true); } }
  for (const u of H.units) { if (u.order && u.order.adrift) u.order = null; if (u.target && u.target.adrift) u.target = null; if (u.pick != null && u.pick < i) shUnpick(u); if (u.use != null && (H.things[u.use].x < trX(i))) u.use = null; } if (H.order && H.order.adrift) H.order = null;
  for (const q of H.things) if (q.x < trX(i)) { q.done = true; q.adrift = true; }
  H.doors.forEach((d, k) => { if (k < i) { d.open = d.broken = true; d.locked = false; } });
  t.left += n; t.cut = i; t.cuts.push({ from, to: i, at: H.t }); { const D = SH_DEFS[H.dest]; t.n = Math.floor(t.n * D.calm); t.next = H.t + (t.go ? 1e9 : (H.hold ? 24 : D.quiet) * 60); } trCut(H); H.zones = H.zones || [];
  SFX('breach'); if (n) shFx(shWorld(trX(i) - .5, TR_Y + 1.5), `👋 ${n} of them roll away`, '#7be08a'); shPanel(); }
const trDraw = (H) => H.things.filter((q) => q.k === 'trGoods' && q.done && !q.adrift).length;   /* looted cars still coupled: each draws more of the dead (D.draw), until it is let go */
function trBoard(H) {   /* a few of the dead climb in at the tail */
  const t = H.train, D = SH_DEFS[H.dest], TK = (D.tough || 1) * H.plan.tough * shLvGrow(H.plan.lv, D), hot = !!H.hold || !!t.go, up = H.zs.filter((z) => z.hp > 0 && z.boarder && !z.adrift).length, n = Math.min(18 - up, 2 + Math.floor(t.n * .9 + trDraw(H) * D.draw) + (hot ? 1 : 0)), room = 'c' + t.cut; t.n++;
  if (!t.boss && H.woke.c3) { t.boss = 'on'; shBossArrive(H, { ...H.plan.boss, room }, { x: trX(t.cut) + .2, y: TR_Y + 1.5 }); const z = H.zs[H.zs.length - 1]; z.boarder = true; z.upAt = H.t; z.stuckT = H.t + 60; say('Someone in a cap climbs into the last car. He is in no hurry.', true); }
  for (let i = 0; i < n; i++) { const r = rnd(), ty = t.n > 3 && r < (hot ? .4 : .22) ? 'runner' : t.n > 6 && r > .92 ? 'riot' : r > .84 ? 'crawler' : 'walker', zd = zombieTypes[ty], hp = Math.max(1, Math.round(zd.hp * TK * H.plan.weak[0]));
    H.zs.push({ type: ty, ...(ty === 'walker' && rnd() < .3 ? { mk: 'lineman' } : {}), room, w: shWorld(trX(t.cut) + .1 + (i % 2) * .5, TR_Y + (i + rnd() * .6) % (TR_W - .4)), hp, max: hp, atk: zd.atk * TK * H.plan.weak[1], spd: (zd.chase || .012) * 1.25, mode: 'idle', stateTicks: 0, target: null, moving: false, phase: rnd() * 100, boarder: true, upAt: H.t, stuckT: H.t + 40 + i * 9 }); }
  if (n > 0) { shFx(shWorld(trX(t.cut) + .5, TR_Y + 1), `❗ ${n} climb in`, '#ff6e62'); SFX('groan'); }
  t.next = H.t + Math.max(11, (hot ? 15 : 22) - t.n) * 60; }
function trTick(H, live) { const t = H.train; if (!t) return; trCut(H); if (!t.told && trDraw(H)) { t.told = 1; say('Half of it is still in the car, and the noise carries. More of them will come, until you let that car go.', true); }
  for (const u of [...H.units, H]) { if (u.order && (u.order.adrift || u.order.escaped)) u.order = null; if (u.target && u.target.adrift) u.target = null; }   /* nobody runs after one that is rolling away */
  for (const z of H.zs) if (z.adrift) { z.w = { x: z.adrift.x - trRoll(H.t - z.adrift.at), y: z.adrift.y }; z.moving = false; } if (H.zs.some((z) => z.adrift && H.t - z.adrift.at > 420)) { for (const z of H.zs) if (z.adrift && H.t - z.adrift.at > 420) z.escaped = true; H.zs = H.zs.filter((z) => !z.escaped); }
  if (t.go && H.back) { H.back = false; for (const u of live) if (u.mode === 'walk') { u.mode = 'free'; u.path = null; } say('Nobody gets off now.'); }
  /* a lever is only pulled once everybody standing is on this side of it */
  for (const u of live) { const q = u.use != null && H.things[u.use]; if (!q || q.k !== 'trLever' || !(q.prog > 0)) continue; const late = trBehind(H, q.car).filter((x) => x !== u)[0]; if (late) { q.prog = 0; if (!(t.waitT > H.t)) { t.waitT = H.t + 240; shFx(u.w, `✋ ${late.name} is still back there`, '#ffb060'); say(`${late.name} is still back there.`); } } }
  if (t.boss === 'on' && H.zs.some((z) => z.boss && z.hp <= 0)) { t.boss = 'dead'; H.loot.ammo = (H.loot.ammo || 0) + 12; (H.items ||= []).push('swathelm'); }
  if (H.t >= t.next && !H.back) trBoard(H);
  const T = H.tasks[0], cab = H.things.find((q) => q.k === 'trCab'); if (T && !t.go) T.label = H.hold ? `Hold the cab ${Math.min(TR_HOLD, Math.floor(H.hold.p || 0))}/${TR_HOLD}` : H.rev.c6 ? 'Start the engine' : 'Get to the engine';
  if (H.hold && (H.hold.p || 0) >= TR_HOLD && !t.go) { H.hold = null; t.go = H.t; t.next = H.t + 5 * 60; t.n = Math.max(t.n, 4); T.label = 'Clear the train'; say('The wheels scream, and the whole train lurches forward. The last of them jump for it.', true); SFX('caralarm'); shPanel(); }
  else if (t.go && t.next < 1e8 && t.next > H.t + 5 * 60) t.next = 1e9;   /* one last lot; then it is too fast for them */
  if (t.go && H.t - t.go > TR_RIDE * 60) { const n = H.zs.filter((z) => z.hp > 0 && !z.adrift && z.mode !== 'sleep').length; if (!n || (n < 4 && H.t - t.go > (TR_RIDE + (H.zs.some((z) => z.boss && z.hp > 0 && !z.adrift) ? 150 : 40)) * 60) || H.t - t.go > (TR_RIDE + 240) * 60) cab.out = true; } }   /* the last few that nobody can get at do not hold the train up */
SH_FX.trLet = (H, t) => trLetGo(H, t.car);
SH_FX.trAid = (H) => { for (const u of H.units) if (u.hp > 0) { const add = Math.round(u.max * .35); u.hp = Math.min(u.max, u.hp + add); shFx(u.w, '+' + add, '#7be08a'); } };
SH_FX.trStart = (H, t) => { H.hold = { on: true, thing: H.things.indexOf(t), p: 0 }; say('The old diesel coughs. Every dead thing in the tunnel heard it. Keep someone in the ring.', true); H.train.next = Math.min(H.train.next, H.t + 240); H.train.n = Math.max(H.train.n, 3); SFX('caralarm'); };
/* home: what is in the cars that are still coupled comes along (called by shEnd) */
const trKept = (H) => TR_N - 1 - Math.min(TR_N - 1, H.train.cut);
function trHome(H, won, loot, lines) { const t = H.train; if (!won) return; for (const q of H.things) if (q.k === 'trGoods' && q.car >= t.cut) for (const [k, n] of Object.entries(TR_CARS[q.car].loot)) loot[k] = (loot[k] || 0) + n - (q.done ? q.loot[k] || 0 : 0);
  lines.push(`🚃 Cars kept: ${trKept(H)} of ${TR_N - 1}`, `👋 Left in the tunnel: ${t.left}`); if (t.boss === 'dead') lines.push('🎫 The Conductor is dead'); else if (t.boss === 'left') lines.push('🎫 The Conductor went with a car'); }
if (TRAIN) {
  Object.assign(SH_SOLID, { trSeat: [1.1, 2.1], trTrunk: [1.9, 1.3], trTable: [2.0, 1.7], trBar: [1.1, 4.4], trMail: [2.1, 4.6], trSacks: [1.6, 1.5], trStretcher: [2.1, 1.1], trCabinet: [1.6, .8], trBags: [1.0, 4.4], trRack: [1.7, .8], trEngine: [8.6, 4.0] });
  SH_DEFS.sh_train = { tough: 1.25, draw: 2, calm: 0, quiet: 75, grow: .03, recGrow: .02, rec: 520, areas: [{ name: 'The Last Coach', spawn: [] }, { name: 'The Cars', spawn: [] }, { name: 'The Engine', spawn: [] }], floor: ['#7d7263', '#7d7263', '#6c6a66'], wall: '#6f7f78', props: 'train', side: '', wings: [] };
  EXP_DEFS.sh_train = { name: 'The Last Train', icon: '🚂', desc: 'The last evacuation train stopped in the tunnel. Nobody got off.', risks: ['high'], lock: () => ((S.lvl || 1) >= 13 ? '' : 'Needs Haven level 13'), loot: { mat: [3, 5], ammo: [6, 10], fuel: [1, 2] }, gear: 3.5, stronghold: true, lines: ['The squad climbs into the last car.'] };
  SH_PLANS.sh_train = shPlanTrain;
}
/* ---- the row of cars on the screen: which are still coupled, where the squad and the dead are. A tap looks at that car ---- */
function trStrip() { const H = S.sh, t = H && H.train; let el = $('trStrip'); if (!t || !H.view || H.phase === 'done' || H.list) { if (el) el.style.display = 'none'; return; } trCut(H);
  if (!el) { el = document.createElement('div'); el.id = 'trStrip'; document.body.appendChild(el); el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !S.sh) return; e.stopPropagation(); S.sh.free = true; S.sh.cx = SH_AX + trX(+b.dataset.i) + TR_L / 2 + 1; S.sh.cy = SH_AY + TR_Y + TR_W / 2 + 1; shPanel(); }); }
  const at = (w) => Math.max(0, Math.min(TR_N - 1, Math.floor((w.x - SH_AX) / TR_STEP))), us = {}, zs = {}, boss = H.zs.find((z) => z.boss && z.hp > 0 && !z.adrift); for (const u of H.units) if (u.hp > 0) us[at(u.w)] = (us[at(u.w)] || 0) + 1; for (const z of H.zs) if (z.hp > 0 && !z.hid && !z.adrift && z.mode !== 'sleep') zs[at(z.w)] = (zs[at(z.w)] || 0) + 1;
  let h = ''; for (let i = t.cut; i < TR_N; i++) { const wait = i === t.cut && t.next < 1e8 ? Math.max(0, Math.min(1, 1 - (t.next - H.t) / 1320)) : -1; h += `<button data-i="${i}" class="${us[i] ? 'us' : ''} ${H.rev['c' + i] ? '' : 'dk'} ${i === TR_N - 1 ? 'en' : ''}" aria-label="${esc(TR_CARS[i].name)}"><b>${boss && at(boss.w) === i ? '☠' : TR_CARS[i].icon}</b>${zs[i] ? `<i>${zs[i]}</i>` : ''}<u>${'•'.repeat(us[i] || 0)}</u>${wait >= 0 ? `<em style="height:${Math.round(wait * 100)}%"></em>` : ''}</button>`; }
  if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } const top = $('shTop'), r = top && top.getBoundingClientRect(); el.style.display = ''; el.style.top = Math.round((r && r.height ? r.bottom : 70) + 8) + 'px'; }
/* ---- the test's own page: a ready-made squad, nothing of anybody's town. A fight left open is there again (the same pack as the game's own, 19d) ---- */
const TR_KEY = 'trainFight', TR_LV = {   /* the squad a Haven of level 13 sends: five people, the best one at 12 (as in tools/balance/sh_visits_probe.js). Easy: two levels more each; Hard: two less, and the dead are stronger (the last number) */
  easy: [[14, 12, 11, 10, 10], 'Easy'], normal: [[12, 10, 9, 8, 8], 'Normal'], hard: [[10, 8, 7, 6, 6], 'Hard', 13, 1.03] }; let trPick = 'normal';
let trHad = false;   /* a fight was open on this page: only then does its end throw the kept one away (it was thrown away while the page still loaded) */
function trKeep() { try { const H = S.sh; if (H && H.train && H.phase === 'fight') { const s = shSnap(H); if (s) localStorage.setItem(TR_KEY, JSON.stringify({ s, t: H.t, meds: S.meds, ex: S.ex, ammo: S.ammo, lv: trPick, home: H.units.map((u) => u.id) })); trHad = true; } else if (trHad) { trHad = false; localStorage.removeItem(TR_KEY); } } catch (e) { /* storage blocked: the fight is only kept while the page is open */ } }
function trKeptFight() { try { return JSON.parse(localStorage.getItem(TR_KEY) || 'null'); } catch (e) { return null; } }
function trSquad(ls) { const jobs = ['Guard', 'Police Officer', 'Medic', 'Mechanic', 'Scavenger'], wp = ['machete', 'rifle', 'pistol', 'sledge', 'shotgun'], names = ['Marcus', 'Nadia', 'June', 'Tomas', 'Priya'];
  return jobs.map((j, i) => { const q = mk(names[i], j, ls[i], 7 + OFF, 7 + OFF, i); q.eq = { weapon: ITEMS[wp[i]] ? wp[i] : 'bat', armor: 'kevlar', head: null, acc: null }; setMaxHp(q); q.hp = q.max; q.ammo = 99; return q; }); }
function trStart() { S.mission = null; S.z = []; simSpeed = 1; S.introOff = true; S.shCoached = true; document.documentElement.classList.add('shlabPage', 'trainPage');
  const css = document.createElement('style'); css.textContent = `.trainPage #shBar [data-c="view"],.trainPage [data-c="view"]{display:none!important}#trBack{position:fixed;inset:0;z-index:39;background:#0b0f12}#trStrip{position:fixed;left:50%;transform:translateX(-50%);z-index:41;display:flex;gap:3px}#trStrip button{position:relative;overflow:hidden;width:42px;height:38px;padding:0 0 8px;border-radius:7px;border:1px solid rgba(255,255,255,.28);background:rgba(16,22,28,.72);color:#fff;font:800 16px/1 Manrope,system-ui,sans-serif}#trStrip button.en{border-radius:7px 16px 7px 7px}#trStrip button.dk b{opacity:.45}#trStrip button.us{border-color:#b8f23a;background:rgba(48,66,22,.82)}#trStrip b{position:relative;z-index:1}#trStrip i{position:absolute;z-index:2;right:2px;top:2px;min-width:13px;height:14px;padding:0 2px;border-radius:7px;background:#e8503f;color:#fff;font:800 10px/14px system-ui,sans-serif}#trStrip u{position:absolute;z-index:1;left:0;right:0;bottom:3px;text-decoration:none;color:#b8f23a;font:900 11px/7px system-ui,sans-serif;letter-spacing:-.5px}#trStrip em{position:absolute;left:0;right:0;bottom:0;background:rgba(232,80,63,.4)}
#trCard{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;justify-content:flex-end;gap:14px;padding:24px 20px calc(30px + env(safe-area-inset-bottom,0px));box-sizing:border-box;color:#fff;font:500 16px/1.45 Manrope,system-ui,sans-serif;background:linear-gradient(180deg,rgba(9,12,15,0),rgba(9,12,15,.1) 40%,#090c0f 62%),url(assets/ui/train.webp) center top/100% auto no-repeat,#090c0f}#trCard h1{margin:0;font:900 40px/1 Manrope,system-ui,sans-serif;letter-spacing:-.5px}#trCard p{margin:0;max-width:34em;color:#d8dcd6}#trCard .seg{display:flex;gap:4px;padding:4px;border-radius:14px;background:rgba(255,255,255,.1)}#trCard .seg button{flex:1;height:44px;border:0;border-radius:11px;background:none;color:#fff;font:700 15px Manrope,system-ui,sans-serif}#trCard .seg button.on{background:rgba(255,255,255,.22)}#trCard .go{height:54px;border:0;border-radius:16px;background:#b8f23a;color:#14210a;font:900 18px Manrope,system-ui,sans-serif}#trCard .go.alt{background:rgba(255,255,255,.14);color:#fff}`;
  document.head.appendChild(css); setInterval(() => { trStrip(); { const o = document.querySelector('#shPanel [data-sec="top"], #shBar [data-sec="top"], [data-sec="top"]'), y = $('say'), r = o && S.sh && o.getBoundingClientRect(); if (r && r.height) y.style.setProperty('bottom', Math.round(innerHeight - r.top + 8) + 'px', 'important'); else y.style.removeProperty('bottom'); }   /* what somebody says stands clear of the orders */ const q = $('trBack'); if (S.sh) { if (q) q.remove(); } else if (!q) { const e = document.createElement('div'); e.id = 'trBack'; $('eventModal').before(e); } }, 200);   /* trBack: this page has no town to show behind a card */ setInterval(trKeep, 5000); addEventListener('pagehide', trKeep); document.addEventListener('visibilitychange', () => { if (document.hidden) trKeep(); });
  setInterval(() => { if (!S.sh && worldOK && !$('trCard') && !document.querySelector('#eventModal *') && !$('lootRev')) trCard(); }, 500); }
function trCard() { trKeep();   /* the fight that just ended is not one to go on with */ const kept = trKeptFight(); if (kept && TR_LV[kept.lv]) trPick = kept.lv; const el = document.createElement('div'); el.id = 'trCard'; document.body.appendChild(el);
  const draw = () => { el.innerHTML = `<h1>The Last Train</h1><p>It stopped in the tunnel in the first days. Nobody got off. Get to the engine and drive it out. They climb in behind you, so pull a 🔗 lever to let the cars behind you go. Looted cars draw more of them.</p><div class="seg">${Object.entries(TR_LV).map(([k, v]) => `<button data-l="${k}" class="${k === trPick ? 'on' : ''}">${v[1]}</button>`).join('')}</div>${kept ? '<button class="go" data-a="on">Continue</button>' : ''}<button class="go ${kept ? 'alt' : ''}" data-a="go">${kept ? 'Start over' : 'Start'}</button>`; }; draw();
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); if (b.dataset.l) { trPick = b.dataset.l; draw(); return; } if (b.dataset.a === 'on' ? trOn(kept) : trGo(trPick)) el.remove(); else if (b.dataset.a === 'on') { el.remove(); try { localStorage.removeItem(TR_KEY); } catch (e2) { /* nothing kept */ } } }); }
function trGo(k) { trK = TR_LV[k][3] || 1; S.lvl = TR_LV[k][2] || 13; S.shTryDay = {}; S.shKO = {}; S.shSeason = {}; S.meds = 4; S.ex = { grenade: 2, molotov: 2 }; S.ammo = 400; S.z = []; S.sv = trSquad(TR_LV[k][0]); const r = startStronghold('sh_train', S.sv.map((q) => q.id), { lv: TR_LV[k][2] || 13, cap: 5 }); if (!r.ok) say(r.why); return r.ok; }
function trOn(k) { S.lvl = 13; S.shTryDay = {}; S.sv = []; if (!k || !shWake(k.s, { t: k.t }, k.home.map((id) => ({ id })))) return false; trHad = true; if (TR_LV[k.lv]) trPick = k.lv; S.meds = k.meds; S.ex = k.ex; S.ammo = k.ammo; shPanel(); ui(); return true; }
