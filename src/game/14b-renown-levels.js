/* ---------------- levels from renown and deeds ----------------
   Owner, 24 Dec: "i dont think we should time gate the level ... we use reknown as a gauge?" and "deed is good though, its just stuff player
   should do an complete"; then "Yes, build it" on the plan. A level no longer waits on a clock (3D.303). Each level has a renown bar that starts
   empty; a full bar, the must-do goals (and a Banner at 5, 10 and 15) and the player levels up at once. Renown is never spent. At one and two thirds
   of the bar a gift: one of three. S.ren stays the town's whole renown (land and the Foundry look at it).
   Owner, 24 Dec, later: "that is way too short", then "17 hours, in steps" on the card (plan: https://claude.ai/artifact/G2pj64FEhQq7dpazbgMZb1).
   Step 1, about 9 hours at normal speed: levels 2 to 10 are longer, three deeds of six from level 6 to 10. Levels 11 to 20 keep their bars until their
   new content comes (steps 2 and 3).
   What fills a bar: everyday renown at most LV_EV of it, the must-do goals (LV_REQ: kinds of building, upgrades, people trained here) a fifth between
   them, and the needed deeds the rest. One deed more than needed always fills what everyday renown still lacks, so nobody stops just short.
   S.lq: the level being worked on { to, ev, must, done, base, gifts }. S.dc: how often each thing was ever done (deed()). S.lvGifts: gifts not picked yet.
   S.trn: { person id: job levels gained in this town }, never lowered, also not by a death or a new job.
   S.lqv, S.lvOld: a town from before finishes its level on the old goals (LV_OLD, OLD_BAR), then the new ones come in over three levels. */
const LV_BAR = [0, 0, 40, 80, 250, 450, 800, 800, 800, 800, 800, 350, 350, 350, 350, 350, 500, 500, 500, 500, 500];
const LV_NEED = (to) => (to >= 6 && to <= 10 ? 3 : 2), LV_EV = (to) => (to >= 6 && to <= 10 ? .4 : .5), LV_MUST = .2;
const OLD_BAR = [0, 0, 40, 80, 120, 150, 250, 250, 250, 250, 250, 350, 350, 350, 350, 350, 500, 500, 500, 500, 500];
const LV_OLD = [null, [6], [8], [10], [13], [16], [18, 1], [21, 2], [24, 3], [26, 4], [29, 5], [32, 6], [34, 7], [37, 8], [40, 9], [43, 10], [46, 11], [49, 12], [52, 13], [55, 14]];   /* buildings standing, buildings upgraded: the goals until 3D.671 */
const lvPhase = (to) => (S.lvOld == null ? 1 : Math.max(0, Math.min(1, (to - 1 - S.lvOld) / 3)));   /* 0: the old goals; 1/3, 2/3; 1: the new ones */
function lvPlan(to) {   /* { bar, need, ev, pay, bld, kinds, up, tr } of the level: how much renown, how many deeds, the most everyday renown, what a deed pays, the goals */
  const p = lvPhase(to), R = LV_REQ[to - 1] || {}, O = LV_OLD[to - 1] || [0], mix = (a, b) => Math.round(a + (b - a) * p), bar = mix(OLD_BAR[to], LV_BAR[to]), need = p < .5 ? 2 : LV_NEED(to), share = p < .5 ? .5 : LV_EV(to);
  const up = mix(O[1] || 0, R.up || 0), tr = R.tr ? Math.ceil(R.tr[0] * p) : 0;
  return { bar, need, ev: Math.ceil(bar * share - 1e-6), pay: Math.ceil(bar * (1 - LV_MUST - share) / need - 1e-6), bld: p ? 0 : O[0], kinds: Math.round((R.kinds || 0) * p), up: p && !R.up ? 0 : up, tr: tr ? [tr, R.tr[1]] : null };
}
function lvAdopt() {   /* once a town: which goals it is on. A town from before keeps its people's job levels as trained here */
  if (S.lqv) return; S.lqv = 2; if ((S.lvl || 1) > 1) S.lvOld = S.lvl; if (!S.trn) { S.trn = {}; for (const q of S.sv) if ((q.l || 1) > 1) S.trn[q.id] = q.l - 1; }
  if (S.lvOld && S.lvl < LV_MAX) { const c = rankConds() || []; if (c.length && c.every((r) => r.ok || r.k === 'ren')) lqNow(true).full = 1; }   /* every old goal was met already: this level's bar counts as full */
}
function trnUp(q) { S.trn = S.trn || {}; S.trn[q.id] = (S.trn[q.id] || 0) + 1; deed('jl'); }   /* a job level gained in town (masteryCheck) */
const trnReach = (n) => Object.values(S.trn || {}).filter((x) => x >= n).length;   /* how many people ever gained n job levels here */
let kindOf = null;   /* a Tent, a Cabin and a Stone House are one kind */
function bldKind(t) { if (!kindOf) { kindOf = {}; const from = {}; for (const [k, d] of Object.entries(DEFS)) if (d.next) from[d.next] = k; from.fuelburn = 'fuelstill'; for (const k in DEFS) { let r = k; while (from[r]) r = from[r]; kindOf[k] = r; } } return kindOf[t]; }
const kindSkip = (t) => !DEFS[t] || t === 'pole' || t === 'bonfire';
const kindsN = () => new Set(world.buildings.filter((b) => !kindSkip(b.type)).map((b) => bldKind(b.type))).size;   /* a wreck counts: it is still there, waiting for repair */
const kindsLeft = () => { const h = new Set(world.buildings.map((b) => bldKind(b.type))); return Object.entries(DEFS).filter(([k, d]) => !kindSkip(k) && (!d.hidden || k === 'hq') && !h.has(bldKind(k)) && (d.tier || 1) <= hqTier() && (d.lvl || 1) <= (S.lvl || 1) && (bldKind(k) === k || k === 'fuelburn')).map(([, d]) => d.name); };
const kindsHint = () => { const L = kindsLeft(), n = DEFS['hq' + (hqTier() + 1)], h = n && (n.rank || 1) <= (S.rank || 1) ? n : null; return L[0] ? ` · next: ${L[0]}${L.length < 3 && h ? ', or the ' + h.name : ''}` : h ? ` · next: the ${h.name}` : ''; };   /* few kinds left: a bigger Camp opens more */
const dcN = (k) => (S.dc && S.dc[k]) || 0;
const lqSince = (k) => dcN(k) - (((lqNow() || {}).base || {})[k] || 0);
function deed(k, n = 1) { S.dc = S.dc || {}; S.dc[k] = (S.dc[k] || 0) + n; lqDue = true; }   /* something that can count for a deed was done; the next lqTick looks */
let lqDue = false;
const fenceUp = () => allWalls().filter((w) => !w.broken).length, stands = (k) => world.buildings.some((b) => isT(b, k) && !b.burnt);
const facN = (f) => Object.values(S.fac || {}).filter((F) => F && f(F)).length;
const nextBossText = () => { const d = (S.nextBoss || 0) - S.day; return S.bossOn != null || S.vanguard ? 'It is on now' : d <= 0 ? 'Next boss: tonight' : d === 1 ? 'Next boss: tomorrow' : `Next boss: in ${d} days`; };
const evCost = (k) => Object.entries(TOWN_EVENTS[k].cost).map(([r, v]) => `${v} ${r === 'mat' ? 'scrap' : r}`).join(', ');
/* the kinds of deed: t title, s the small line, n how many, have how many so far. A thing that can be done again counts from the moment the level
   begins (lqSince). A thing that is done once (a building, an ally, a Hybrid) counts if it is already there, or it could never be done. go: a tap opens it. */
const cnt = (k, t, s, n = 1, go = '') => ({ t, s, n, go, have: () => lqSince(k) }), own = (t, s, have, n = 1, go = '') => ({ t, s, n, go, have });
const dBoss = (t, extra, k, n = 1) => ({ t, n, go: 'defense', have: () => lqSince(k), s: () => (extra ? extra + '. ' : '') + nextBossText() });
const dDay = (extra, k) => cnt(k, 'Win a day horde' + extra, 'They come at 14:00', 1, 'defense');
const dEvent = (k, s) => cnt('ev:' + k, (k === 'festival' ? 'Hold the ' : 'Hold a ') + TOWN_EVENTS[k].name, s || (() => evCost(k)), 1, 'events');
const dBuild = (k, t, s) => own(t || 'Build a ' + DEFS[k].name, s || 'One that stands', () => (stands(k) ? 1 : 0), 1, 'build');
const dTrip = (dest, t) => cnt('trip:' + dest, t, 'Finish a trip there', 1, 'explore');
const fightersNow = () => S.sv.filter((q) => isFighter(q) && q.hp > 0), powerN = () => world.buildings.filter((b) => DEFS[b.type] && DEFS[b.type].power && powered(b)).length;
const beatenN = () => facN((F) => F.beaten > 0);
/* each level: at least four without a boss night, a horde, a stronghold or a raid (fight marks the others), none again within three levels */
const fight = (d) => ({ ...d, fight: 1 }), dTrain = (n) => cnt('jl', `Gain ${n} job levels`, 'Between everyone, by working', n, 'people');
const dMade = (n) => ({ t: `Produce ${n} food and water`, s: 'Farms, wells and trips', n, go: '', have: () => (S.produced || 0) - (((lqNow() || {}).base || {}).made || 0) });
const dNem = () => ({ t: 'Beat a boss that came back', s: 'One that got away before', n: 1, go: 'defense', have: () => (S.nemKills || 0) - (((lqNow() || {}).base || {}).nem || 0) });
const dStore = (n) => ({ t: `Stores ${n}% full`, s: 'Food and water, both', n, go: '', have: () => Math.floor(100 * Math.min(S.food, S.water) / Math.max(1, supplyCap())) });   /* no deed on daily goals: those come once a real day, which would be a clock again */
/* the three big buildings of the City: any of them counts, so no level hangs on one building (owner, 24 Dec: "dont force the player to building too much of a certain thing") */
const BIG = ['townhall', 'watertower', 'market'], dBig = (n) => own(n > 1 ? 'Two city buildings standing' : 'Put up a city building', 'Town Hall, Water Tower or Market Square', () => BIG.filter(stands).length, n, 'build');
const DEEDS = () => ({
  2: [cnt('night', 'Get through the first night', 'Until 06:00', 1, 'defense'), own('Arm someone', 'Give one person a weapon and armor', () => (S.sv.some((q) => q.eq && q.eq.weapon && q.eq.armor) ? 1 : 0), 1, 'people'),
    own('Put up 5 pieces of fence', 'On top of the old ones', () => Math.max(0, fenceUp() - lqNow().w), 5, 'build'), own('Welcome a newcomer', 'They come to the gate', () => { const I = lqNow().ids || []; return allIds().filter((i) => !I.includes(i)).length; })],
  3: [cnt('trip', 'Finish a trip', 'Send a squad from Explore', 1, 'explore'), cnt('spikes', 'Set 2 Spike Strips', 'In Build, under Defense', 2, 'build'), dEvent('bonfire'), cnt('nightClean', 'A night with nobody down', 'Any night', 1, 'defense')],
  4: [cnt('research', 'Finish a research project', 'At the Workbench or Workshop'), dTrip('lumberyard', 'Search the Lumber Yard'), dEvent('sports'), cnt('craft', 'Make an item or a tool', 'At the Workbench or Workshop'), fight(dBoss('Stand through a boss night', '', 'boss'))],
  5: [own(`Build the ${DEFS.hq2.name}`, `Upgrade the ${DEFS.hq.name}`, () => (hqTier() >= 2 ? 1 : 0)), dEvent('feast'), cnt('spec', 'Train a Specialist', 'Someone at level 5 in their job', 1, 'people'), dTrip('houses', 'Search the Houses'), fight(dDay('', 'dh'))],
  6: [cnt('trip:medium', 'Finish a medium-risk trip', 'High risk counts too', 1, 'explore'), dTrain(6), dStore(50), cnt('trade', 'Make a deal with the trader', 'They stay until 19:00'), dEvent('market'), fight(dBoss('A boss night, nobody lost', '', 'bossLost0'))],
  7: [dTrip('mall', 'Search the Shopping Mall'), { t: 'Armor for every fighter', s: 'Two fighters or more', go: 'people', n: () => Math.max(2, fightersNow().length), have: () => fightersNow().filter((q) => q.eq && q.eq.armor).length }, dBuild('garage'), dMade(150), dTrip('pharmacy', 'Search the Pharmacy'), fight(dDay(', nobody down', 'dhDown0'))],
  8: [own(`Build the ${DEFS.hq3.name}`, `Upgrade the ${DEFS.hq2.name}`, () => (hqTier() >= 3 ? 1 : 0)), cnt('research', 'Finish 2 research projects', 'At the Workshop', 2), dTrip('military', 'Search the Checkpoint'), dEvent('caravan'), cnt('craft', 'Make 3 items or tools', 'At the Workshop', 3), fight(dBoss('Stand through a boss night', '', 'boss'))],
  9: [dEvent('festival', '12 people, mood 60'), dBuild('generator'), dTrip('lumberyard', 'Search the Lumber Yard'), dTrip('gasstation', 'Search the Gas Station'), cnt('spec', 'Train 2 Specialists', 'At level 5 in their job', 2, 'people'), fight(cnt('sh', 'Win a stronghold', 'From Explore', 1, 'explore'))],
  10: [own('Arm 6 people', 'A weapon and armor each', () => S.sv.filter((q) => q.eq && q.eq.weapon && q.eq.armor).length, 6, 'people'), cnt('trip:highAll', 'A high-risk trip, all home', 'Everyone comes back', 1, 'explore'), dTrain(10), cnt('gB', 'Get a B in the Haven Review', 'Once a week'), own('Train a Hybrid', 'Level 10 in two jobs', () => Math.max(dcN('hyb'), hybsUsed()), 1, 'people'), fight(own('Clear Blackgate Prison', 'From Explore', () => ((S.shCleared || {}).prison ? 1 : 0), 1, 'explore'))],
  11: [dBuild('hospital'), own('Restore a vehicle', 'Found on trips. Needs a Garage', () => ['car', 'pickup', 'van', 'moto'].filter((k) => { const v = vehOf(k); return v && !v.waiting && !(v.restoring > 0); }).length, 1, 'explore'), dTrip('quarrysite', 'Search the Old Quarry'), dEvent('bonfire'), cnt('trade', 'Trade on 2 visits', 'Any deal with the trader', 2), fight(dBoss('A boss night, the walls hold', '', 'bossWall0'))],
  12: [own('Power 3 buildings', 'All running at once', powerN, 3, 'build'), cnt('master', 'Master a job', 'Level 10 and all the practice', 1, 'people'), dEvent('sports'), dTrip('warehouse', 'Search the Warehouse District'), cnt('craft', 'Make 4 items or tools', 'At the Workshop', 4), fight(own('Beat a faction leader', 'In their camp or at your gate', beatenN, 1, 'explore'))],
  13: [cnt('spec', 'Train 2 Specialists', 'At level 5 in their job', 2, 'people'), dBuild('ammofactory', 'Build an Ammo Factory'), cnt('ev', 'Hold 3 events', 'One a day', 3, 'events'), dTrip('pharmacy', 'Search the Pharmacy'), fight(dDay('', 'dh')), fight(dNem())],
  14: [cnt('trip:medium', 'Finish 3 hard trips', 'Medium or high risk', 3, 'explore'), dBuild('greenhouse'), cnt('gA', 'Get an A in the Haven Review', 'Once a week'), dMade(300), fight(dBoss('A boss night, nobody down', '', 'bossDown0'))],
  15: [own('Make an ally', 'A faction that trusts you', () => facN((F) => F.ally)), cnt('trip', 'Finish 4 trips', 'Any place', 4, 'explore'), cnt('trip:highAll', '2 high-risk trips, all home', 'Everyone comes back', 2, 'explore'), dStore(60), fight(dBoss('Lead a boss night', 'Use Take command', 'bossLead'))],
  16: [own('Train a second Hybrid', 'Level 10 in two jobs', () => Math.max(dcN('hyb'), hybsUsed()), 2, 'people'), own('Power 6 buildings', 'All running at once', powerN, 6, 'build'), dTrain(12), dEvent('market'), fight(cnt('crisis', 'Come through a town crisis', 'One comes every week'))],
  17: [dBig(1), dStore(70), dTrip('mall', 'Search the Shopping Mall'), cnt('trade', 'Trade on 3 visits', 'Any deal with the trader', 3), fight(cnt('shSeason', 'Win a seasonal stronghold', 'One each season', 1, 'explore'))],
  18: [dBig(2), cnt('ev', 'Hold 5 events', 'One a day', 5, 'events'), cnt('master', 'Master 2 more jobs', 'Level 10 and all the practice', 2, 'people'), cnt('spec', 'Train 3 Specialists', 'At level 5 in their job', 3, 'people'), fight(own('Beat a second faction leader', 'In their camp or at your gate', beatenN, 2, 'explore')), fight(dNem())],
  19: [cnt('trip', 'Finish 5 trips', 'Any place', 5, 'explore'), cnt('gA', 'Get an A in the Haven Review', 'Once a week'), dTrip('military', 'Search the Checkpoint'), cnt('craft', 'Make 5 items or tools', 'At the Workshop', 5), fight(dBoss('Stand through 2 boss nights', '', 'boss', 2))],
  20: [own('Make a second ally', 'A faction that trusts you', () => facN((F) => F.ally), 2), cnt('trip:highAll', '3 high-risk trips, all home', 'Everyone comes back', 3, 'explore'), dMade(500), dTrain(15), fight(cnt('sh', 'Clear 2 strongholds', 'Any two', 2, 'explore'))],
});
let deedCache = null;
/* a deed that was already true when its level began (the Hospital stood long ago) is swapped for one of these, so every level has real work left in it. S.lq.alt: { deed: which one } */
const ALTS = (to) => { const b = to > 10; return [cnt('trip', `Finish ${b ? 3 : 2} trips`, 'Any place', b ? 3 : 2, 'explore'), dMade(b ? 300 : 150), cnt('craft', `Make ${b ? 4 : 3} items or tools`, 'At the Workbench or Workshop', b ? 4 : 3), dTrain(b ? 10 : 6), cnt('ev', `Hold ${b ? 3 : 2} events`, 'One a day', b ? 3 : 2, 'events'), cnt('nightClean', 'Two nights with nobody down', 'Any nights', 2, 'defense')]; };
const deedKin = (t) => (/^Make .*(item|tool)/.exec(t) ? 'craft' : /^Produce/.exec(t) ? 'made' : /job levels/.exec(t) ? 'jl' : /^Hold/.exec(t) ? 'ev' : /^Finish .*trip/.exec(t) ? 'trip' : t);
let altFor = null;
const deedsFor = (to) => { const D = (deedCache || (deedCache = DEEDS()))[to] || [], q = S.lq; if (!q || q.to !== to || !q.alt) return D; if (!altFor || altFor.q !== q || altFor.D !== D) { const A = ALTS(to); altFor = { q, D, L: D.map((d, i) => A[q.alt[i]] || d) }; } return altFor.L; };
function deedSwap(q) {   /* a new level: which of its deeds are done already? */
  const D = deedsFor(q.to), A = ALTS(q.to), alt = {}, kin = new Set(), old = D.map((d) => deedHave(d) >= deedNeed(d)); D.forEach((d, i) => { if (!old[i]) kin.add(deedKin(d.t)); });
  D.forEach((d, i) => { if (!old[i]) return; for (let k = 0; k < A.length; k++) { const j = (S.altI || 0) % A.length; S.altI = j + 1; if (!kin.has(deedKin(A[j].t))) { kin.add(deedKin(A[j].t)); alt[i] = j; return; } } }); if (Object.keys(alt).length) q.alt = alt; altFor = null;
}
const deedNeed = (d) => (typeof d.n === 'function' ? d.n() : d.n), deedHave = (d) => { try { return Math.min(deedNeed(d), Math.max(0, d.have() || 0)); } catch (e) { return 0; } };
function lqNow(make) {   /* the level being worked on. make: kept from now on; new when the town's level is another one (a level-up, an old save, a test). Only the running game makes one: while a town is still loading, its people and walls are not all there yet */
  const to = (S.lvl || 1) + 1; if (to > LV_MAX) return null; const q = S.lq;
  if (q && q.to === to && q.base) return q;
  const n = { to, ev: 0, must: {}, done: {}, gifts: 0, base: { ...(S.dc || {}), made: S.produced || 0, nem: S.nemKills || 0 }, w: fenceUp(), up: upgradedN(), ids: to === 2 ? allIds() : [] };
  if (make) { S.lq = n; if (to > 3) deedSwap(n); } return n;
}
const MUST_K = ['bld', 'kinds', 'up', 'tr'];
const mustPay = (to) => { const P = lvPlan(to), k = MUST_K.filter((x) => P[x]), o = {}; for (const x of k) o[x] = P.bar * LV_MUST / k.length; return o; };
function lqSum() {   /* { bar, ev, half, must, deeds, tot } */
  const q = lqNow(); if (!q) return null; const P = lvPlan(q.to), bar = P.bar, half = P.ev, add = (o) => Object.values(o).reduce((a, x) => a + (x.p || 0), 0), must = add(q.must), deeds = add(q.done), ev = Math.min(half, q.ev || 0);
  return { bar, ev, half, must, deeds, tot: q.full ? bar : Math.min(bar, Math.floor(ev + must + deeds + 1e-6)) };
}
function lqEvery(n) { const q = lqNow(true); if (!q || !(n > 0)) return; q.ev = Math.min(lvPlan(q.to).ev, (q.ev || 0) + n); lqDue = true; }   /* everyday renown: only its share of the bar */
function lqTick() {   /* pays the must-do goals and the deeds that are done, and hands out the gifts */
  lqDue = false; if (titleOn || SHLAB || !S.sv.length) return; lvAdopt(); const q = lqNow(true); if (!q) return; const P = lvPlan(q.to), pay = mustPay(q.to), c = rankConds() || [];
  for (const k of MUST_K) { const r = c.find((x) => x.k === k); if (r && r.ok && pay[k] && !q.must[k]) { q.must[k] = { p: pay[k], d: S.day }; renownGain(pay[k], `${r.short}: done`, true); } }
  deedsFor(q.to).forEach((d, i) => { if (q.done[i] || deedHave(d) < deedNeed(d)) return; const more = Object.keys(q.done).length >= P.need, x = lqSum(), p = more ? Math.max(P.pay, Math.ceil(P.bar * (1 - LV_MUST) - x.ev - x.deeds)) : P.pay;   /* one more than needed fills what everyday renown still lacks */ q.done[i] = { p, d: S.day }; SFX('chime'); renownGain(P.pay, 'Deed: ' + d.t, true); });
  if (fdOn()) return;   /* no gift card over the first day; its morning gives level 2 itself (13c-first-day.js) */
  const s = lqSum(); while (q.gifts < 2 && s.tot >= Math.ceil(s.bar * (q.gifts + 1) / 3)) { q.gifts++; giftGive(q.to); }
}
/* ---- the gifts ---- */
const GIFT_WPN = [['bat', 'crowbar', 'nailbat', 'machete', 'bow'], ['spear', 'axe', 'sledge', 'scythe', 'pitchfork', 'iceaxe', 'shield', 'revolver', 'shotgun'], ['rifle', 'shotgun', 'crossbow', 'nailgun', 'harpoon', 'flaregun', 'chainsaw', 'katana', 'smg'], ['katana', 'assault', 'rifle', 'crossbow']];
const GIFT_JOBS = ['Guard', 'Medic', 'Farmer', 'Engineer', 'Scavenger', 'Cook', 'Mechanic', 'Police Officer'];
const giftBox = (l) => ({ food: 5 + l, water: 5 + l, wood: 5 + l, mat: 4 + Math.ceil(l / 2), meds: 1 + Math.floor(l / 5) });
function giftGive(to) {
  const pool = GIFT_WPN[Math.min(3, Math.floor((to - 1) / 5))].filter((id) => ITEMS[id]), n = (j) => S.sv.filter((q) => q.job === j).length, least = Math.min(...GIFT_JOBS.map(n)), jobs = GIFT_JOBS.filter((j) => n(j) === least);
  (S.lvGifts = S.lvGifts || []).push({ to, wpn: pool[Math.floor(rnd() * pool.length)], job: jobs[Math.floor(rnd() * jobs.length)], l: Math.min(8, 3 + Math.floor(to / 4)) });
  SFX('reward'); note('important', '🎁 A GIFT FOR THE HAVEN', { log: 'The renown bar reached a gift: pick one of three in Upgrade.' }); if (!S.giftSeen && !zInTown() && !townBusy()) showGift();   /* the first one opens by itself, never in a fight */
}
function showGift() {
  const g = (S.lvGifts || [])[0]; if (g && byTap() && eventQueue.some((e) => e.gift)) return askedNow((e) => e.gift); if (!g || eventQueue.some((e) => e.gift) || (modalOpen && curEv && curEv.gift)) return; S.giftSeen = 1; const L = giftBox(g.to), room = () => newRoom() > 0, I = ITEMS[g.wpn];
  const take = (fn) => () => { if (S.lvGifts && S.lvGifts[0] === g) { fn(); S.lvGifts.shift(); saveGame(); ui(); if (upOpen()) showUpgrade('rank'); } };
  showEventPopup({ gift: true, x: true, valid: () => !!(S.lvGifts && S.lvGifts[0] === g), title: 'Pick a gift', text: 'Word of the Haven gets around. Someone left this at the gate.', buttons: [
    { label: `Supplies<small class="encOdds">${L.food} food, ${L.water} water, ${L.wood} wood, ${L.mat} scrap, ${L.meds} medicine</small>`, fn: take(() => { S.food = keepCap(supplyCap(), S.food, L.food, 'food', 'a gift'); S.water = keepCap(supplyCap(), S.water, L.water, 'water', 'a gift'); S.wood = keepCap(matCap(), S.wood || 0, L.wood); S.mat = keepCap(scrapCap(), S.mat || 0, L.mat); S.meds = (S.meds || 0) + L.meds; say('The supplies are in the store.', true); }) },
    { label: `${esc(I.name)}<small class="encOdds">Goes to the Stash</small>`, fn: take(() => { stashAdd(g.wpn); say(`${I.name}: it is in the Stash.`, true); }) },
    { get label() { return `${g.job}, level ${g.l}<small class="encOdds">${room() ? 'Moves in today' : 'No free bed right now'}</small>`; }, get disabled() { return !room(); }, fn: () => { if (!(S.lvGifts && S.lvGifts[0] === g)) return; const v = newcomer(g.job, g.l); if (!v) { say('No free bed for them. The gift waits.', true); return; } v.src = 'gift'; take(() => say(`${v.name} the ${g.job} moves in.`, true))(); } }] });
}
const upOpen = () => { const p = $('infoPanel'); return !!(p && p.classList.contains('show') && document.querySelector('#ib .rlv, #ib #uGift')); };
/* ---- what a deed counts: nights, boss nights and day hordes ---- */
function deedNight0() { S.nDown = dcN('down'); }   /* 20:00 */
function deedDawn() {   /* 06:00: what the night was worth. A boss night counts when the town still stands at dawn, also if the boss left */
  if (S.nDown != null) { S.nw = [...(Array.isArray(S.nw) ? S.nw : []), dcN('down') - S.nDown].slice(-3); deed('night'); if (dcN('down') === S.nDown) deed('nightClean'); S.nDown = null; }
  const B = S.bn; S.bn = null; if (!B || !S.sv.length) return; deed('boss'); if (dcN('die') === B.die) deed('bossLost0'); if (dcN('down') === B.down && dcN('die') === B.die) deed('bossDown0'); if (dcN('wall') === B.wall) deed('bossWall0'); if (B.lead) deed('bossLead');
}
const deedMark = () => ({ k: S.bossKills || 0, down: dcN('down'), die: dcN('die'), wall: dcN('wall') });   /* where the counts stood when a horde came */
function deedTrip(t) {   /* a trip that did every stop and came home */
  if (!t.home || !t.members.length) return; deed('trip'); deed('trip:' + t.dest); if (t.risk !== 'low') deed('trip:medium'); if (t.risk === 'high' && !(t.lost || []).length) deed('trip:highAll');
}
/* ---- the level screen ---- */
const DEED_GO = { explore: () => showExplore(), people: () => showSurvivors(), build: () => showBuild(), events: () => showUpgrade('events'), defense: () => showTown('defense') };
function mustRows(c) { const q = lqNow(), pay = mustPay(q.to); return c.filter((r) => r.k !== 'ren').map((r) => ({ k: r.k, ok: r.ok, pay: r.k === 'banner' ? 0 : pay[r.k] || 0, paid: !!q.must[r.k], f: Math.min(1, r.have / Math.max(1, r.need)), how: r.how || '',
  t: r.k === 'banner' ? 'Raise a Banner' : r.k === 'kinds' ? `${r.need} kinds of building` : r.k === 'tr' ? `Train ${r.need} ${r.need === 1 ? 'person' : 'people'} here` : r.k === 'up' ? `Upgrade ${r.need} building${r.need === 1 ? '' : 's'}` : `${r.need} buildings`, s: r.k === 'banner' ? (r.ok ? 'Flying' : `${Object.keys(BANNER_ROUTES).length} ways`) : r.k === 'tr' ? `${r.lv} job levels gained in town · ${Math.min(r.have, r.need)} of ${r.need}` : r.ok ? (r.k === 'up' ? 'All upgraded' : r.k === 'kinds' ? 'All built' : 'All standing') : `${r.have} of ${r.need}${r.k === 'up' ? ' done' : r.k === 'kinds' ? kindsHint() : ' standing'}` })); }
function deedRows() { const q = lqNow(); return deedsFor(q.to).map((d, i) => { const x = q.done[i], n = deedNeed(d), h = deedHave(d); return { i, go: d.go || '', ok: !!x, t: d.t, f: h / n, n, s: x ? `Done on day ${x.d}` : (typeof d.s === 'function' ? d.s() : d.s) + (n > 1 ? ` · ${h} of ${n}` : '') }; }); }
const lvBtnText = (c) => { const s = lqSum(), left = c.filter((r) => !r.ok && r.k !== 'ren').length; return s.tot < s.bar ? `${s.bar - s.tot} renown to go` : left ? `${left} must-do left` : 'Level up'; };
/* nothing holds a town back any more, so the screen says when the nights are already hard: a third of the town down a night, over the last three */
const nightsHard = () => { const L = Array.isArray(S.nw) ? S.nw : [], n = L.reduce((a, b) => a + b, 0); return L.length === 3 && n >= 3 && n / 3 >= S.sv.length / 3 ? `People went down ${n} times in the last 3 nights. The next level brings bigger hordes. A full bar keeps, so you can get stronger first.` : ''; };
const NUM_W = ['none', 'one', 'two', 'three', 'four'], deedHead = (to) => `Deeds, any ${NUM_W[lvPlan(to).need]} are enough`;
const lvPay = (n) => `+${Math.round(n)}`;
const giftBtn = () => { const G = (S.lvGifts || []).length; return G ? `<button class="act go phWide" id="uGift">${G > 1 ? `Pick your gifts · ${G}` : 'Pick your gift'}</button>` : ''; };
function levelHtml(c) {   /* phone look: the bar with its gifts, the must-do goals, the deeds, one button */
  const s = lqSum(), q = lqNow(), D = lvPlan(q.to).pay, ic = (n, z) => (window.ZHIcons ? ZHIcons.svg(n, z) : ''), nx = q.gifts < 2 ? Math.ceil(s.bar * (q.gifts + 1) / 3) : 0, hard = s.tot >= s.bar ? nightsHard() : '';
  const row = (r, pay, attr) => `<div class="rlR${r.ok ? ' ok' : ''}" ${attr}><div class="rlL"><b>${r.t}</b>${r.ok ? `<span class="rlT">${ic('check', 18)}</span>` : ''}${pay ? `<span class="rlP">${lvPay(pay)}${ic('star', 18)}</span>` : r.ok ? '' : '<i class="phChv">' + phG('ch', 14) + '</i>'}</div>${!r.ok && r.bar ? `<span class="rlB"><i style="width:${Math.round(r.f * 100)}%"></i></span>` : ''}<small>${r.s}</small>${r.how ? `<small class="dt">${r.how}</small>` : ''}</div>`;
  const mark = (i) => `<span class="rlG${q.gifts >= i ? ' on' : ''}" style="left:${i * 100 / 3}%">${ic('gift', 15)}</span>`;
  return `<div class="phCard rlv"><div class="rlN"><b>${s.tot}</b><span>of ${s.bar} renown</span></div><div class="rlBar"><i style="width:${100 * s.tot / s.bar}%"></i>${mark(1)}${mark(2)}</div><small>Everyday renown ${Math.floor(s.ev)} of ${s.half}. ${s.ev >= s.half ? 'Only goals and deeds count now.' : 'Deeds fill the rest.'}${nx ? `<br>Next gift at ${nx}.` : ''}</small>${hard ? `<small class="rlH">${hard}</small>` : ''}</div>`
    + giftBtn()
    + `<div class="phSec">Must do</div><div class="phCard">${mustRows(c).map((r) => row({ ...r, bar: r.k !== 'banner' }, r.pay, `data-goal="${r.k}" role="button"`)).join('')}</div>`
    + `<div class="phSec">${deedHead(q.to)}</div><div class="phCard">${deedRows().map((r) => row({ ...r, bar: r.n > 1 }, D, `data-deed="${r.i}"${r.go && !r.ok ? ` data-go="${r.go}" role="button"` : ''}`)).join('')}</div>`;
}
function levelHtmlOld(c) {   /* the looks before the phone look: the same, as cards */
  const s = lqSum(), q = lqNow(), D = lvPlan(q.to).pay, G = (S.lvGifts || []).length, row = (r, pay) => `<div class="crow"><span class="cname">${r.t}<small>${r.s}</small></span><span class="cneed">${pay ? lvPay(pay) + '★' : ''}</span><span class="cok ${r.ok ? 'y' : 'n'}">${r.ok ? '✔' : '✘'}</span></div>`;
  return `<div class="card rlv"><b>Level ${q.to}: ${s.tot} of ${s.bar} renown</b>${progRow('Renown', s.tot, s.bar)}<div class="sm">Everyday renown ${Math.floor(s.ev)} of ${s.half}. Deeds fill the rest.${s.tot >= s.bar && nightsHard() ? `<br><b>${nightsHard()}</b>` : ''}</div>${G ? `<button class="act go" id="uGift">Pick your gift${G > 1 ? 's · ' + G : ''}</button>` : ''}</div>`
    + `<div class="conds"><div class="ctitle">Must do</div>${mustRows(c).map((r) => row(r, r.pay)).join('')}</div><div class="conds"><div class="ctitle">${deedHead(q.to)}</div>${deedRows().map((r) => row(r, D)).join('')}</div>`;
}
