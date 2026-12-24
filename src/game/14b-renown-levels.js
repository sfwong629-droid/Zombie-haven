/* ---------------- levels from renown and deeds ----------------
   Owner, 24 Dec: "i dont think we should time gate the level ... we use reknown as a gauge?" and "deed is good though, its just stuff player
   should do an complete"; then "Yes, build it" on the plan. A level no longer waits on a clock (3D.303). Each level has a renown bar that starts
   empty. Everyday renown (fights, missions, events, everything that paid renown before) fills at most half of it; the level's must-do goals
   (LV_REQ: buildings, upgrades) pay a fifth between them and are still required; four deeds are offered and any two fill the rest. A full bar and
   the must-do goals (and a Banner at 5, 10 and 15): the player levels up at once. Renown is never spent. At one and two thirds of the bar a gift:
   one of three. S.ren stays the town's whole renown (land and the Foundry look at it).
   S.lq: the level being worked on { to, ev, must, done, base, gifts }. S.dc: how often each thing was ever done (deed()). S.lvGifts: gifts not picked yet. */
const LV_BAR = [0, 0, 40, 80, 120, 150, 250, 250, 250, 250, 250, 350, 350, 350, 350, 350, 500, 500, 500, 500, 500];
const LV_DEED = [0, 0, 6, 12, 18, 23, 40, 40, 40, 40, 40, 55, 55, 55, 55, 55, 75, 75, 75, 75, 75];
const lvBar = (to) => LV_BAR[to] || 500;
const dcN = (k) => (S.dc && S.dc[k]) || 0;
const lqSince = (k) => dcN(k) - (((lqNow() || {}).base || {})[k] || 0);
function deed(k, n = 1) { S.dc = S.dc || {}; S.dc[k] = (S.dc[k] || 0) + n; lqDue = true; }   /* something that can count for a deed was done; the next lqTick looks */
let lqDue = false;
const fenceUp = () => allWalls().filter((w) => !w.broken).length, stands = (k) => world.buildings.some((b) => b.type === k && !b.burnt);
const facN = (f) => Object.values(S.fac || {}).filter((F) => F && f(F)).length;
const nextBossText = () => { const d = (S.nextBoss || 0) - S.day; return S.bossOn != null || S.vanguard ? 'It is on now' : d <= 0 ? 'Next boss: tonight' : d === 1 ? 'Next boss: tomorrow' : `Next boss: in ${d} days`; };
const evCost = (k) => Object.entries(TOWN_EVENTS[k].cost).map(([r, v]) => `${v} ${r === 'mat' ? 'scrap' : r}`).join(', ');
/* the kinds of deed: t title, s the small line, n how many, have how many so far. A thing that can be done again counts from the moment the level
   begins (lqSince). A thing that is done once (a building, an ally, a Hybrid) counts if it is already there, or it could never be done. go: a tap opens it. */
const cnt = (k, t, s, n = 1, go = '') => ({ t, s, n, go, have: () => lqSince(k) }), own = (t, s, have, n = 1, go = '') => ({ t, s, n, go, have });
const dBoss = (t, extra, k, n = 1) => ({ t, n, go: 'defense', have: () => lqSince(k), s: () => (extra ? extra + '. ' : '') + nextBossText() });
const dDay = (extra, k) => cnt(k, 'Win a day horde', (extra ? extra + '. ' : '') + 'They come at 14:00', 1, 'defense');
const dEvent = (k, s) => cnt('ev:' + k, (k === 'festival' ? 'Hold the ' : 'Hold a ') + TOWN_EVENTS[k].name, s || (() => evCost(k)), 1, 'events');
const dBuild = (k, t, s) => own(t || 'Build a ' + DEFS[k].name, s || 'One that stands', () => (stands(k) ? 1 : 0), 1, 'build');
const dTrip = (dest, t) => cnt('trip:' + dest, t, 'Finish a trip there', 1, 'explore');
const fightersNow = () => S.sv.filter((q) => isFighter(q) && q.hp > 0), powerN = () => world.buildings.filter((b) => DEFS[b.type] && DEFS[b.type].power && powered(b)).length;
const masteredN = () => Math.max(dcN('master'), S.sv.filter((q) => q.mastered).length), beatenN = () => facN((F) => F.beaten > 0);
const DEEDS = () => ({
  2: [cnt('night', 'Get through the first night', 'Until 06:00', 1, 'defense'), own('Arm someone', 'Give one person a weapon and armour', () => (S.sv.some((q) => q.eq && q.eq.weapon && q.eq.armor) ? 1 : 0), 1, 'people'),
    own('Put up 10 pieces of fence', 'On top of the old ones', () => Math.max(0, fenceUp() - lqNow().w), 10, 'build'), own('Welcome a newcomer', 'They come to the gate', () => { const I = lqNow().ids || []; return allIds().filter((i) => !I.includes(i)).length; })],
  3: [cnt('trip', 'Finish a trip', 'Send a squad from Explore', 1, 'explore'), cnt('spikes', 'Set 2 Spike Strips', 'In Build, under Defence', 2, 'build'), dEvent('bonfire'), cnt('nightClean', 'A night with nobody down', 'Any night', 1, 'defense')],
  4: [dBoss('Win a boss night', '', 'boss'), dDay('', 'dh'), cnt('research', 'Finish a research project', 'At the Workbench or Workshop'), dTrip('lumberyard', 'Search the Lumber Yard')],
  5: [own(`Build the ${DEFS.hq2.name}`, `Upgrade the ${DEFS.hq.name}`, () => (hqTier() >= 2 ? 1 : 0)), dEvent('feast'), cnt('spec', 'Train a Specialist', 'Someone at level 5 in their job', 1, 'people'), dBoss('Win a boss night', 'Nobody lost', 'bossLost0')],
  6: [cnt('craft', 'Make an item', 'At the Workshop'), dDay('', 'dh'), cnt('trip:medium', 'Finish a medium-risk trip', 'High risk counts too', 1, 'explore'), cnt('stat', 'Gain 2 stat points', 'By training: a Gym, a Library', 2)],
  7: [dTrip('mall', 'Search the Shopping Mall'), cnt('research', 'Finish 2 research projects', 'At the Workshop', 2), { t: 'Armour for every fighter', s: 'Two fighters or more', go: 'people', n: () => Math.max(2, fightersNow().length), have: () => fightersNow().filter((q) => q.eq && q.eq.armor).length }, dBoss('Win a boss night', 'The walls hold', 'bossWall0')],
  8: [own(`Build the ${DEFS.hq3.name}`, `Upgrade the ${DEFS.hq2.name}`, () => (hqTier() >= 3 ? 1 : 0)), dBoss('Win a boss night', 'Nobody lost', 'bossLost0'), dTrip('military', 'Search the Checkpoint'), dEvent('caravan')],
  9: [dEvent('festival', '12 people, mood 60'), dBuild('generator'), cnt('sh', 'Win a stronghold', 'From Explore', 1, 'explore'), dDay('Nobody down', 'dhDown0')],
  10: [own('Clear Blackgate Prison', 'From Explore', () => ((S.shCleared || {}).prison ? 1 : 0), 1, 'explore'), own('Train a Hybrid', 'Level 10 in two jobs', () => Math.max(dcN('hyb'), hybsUsed()), 1, 'people'), cnt('trip:highAll', 'A high-risk trip, all home', 'Everyone comes back', 1, 'explore'), cnt('gB', 'Get a B in the Haven Review', 'Once a week')],
  11: [dBuild('hospital'), own('Restore a vehicle', 'Found on trips. Needs a Garage', () => ['pickup', 'van'].filter((k) => { const v = vehOf(k); return v && !v.waiting && !(v.restoring > 0); }).length, 1, 'explore'), cnt('craft', 'Make 3 items', 'At the Workshop', 3), dBoss('Win a boss night', 'The walls hold', 'bossWall0')],
  12: [own('Beat a faction leader', 'In their camp or at your gate', beatenN, 1, 'explore'), own('Power 3 buildings', 'All running at once', powerN, 3, 'build'), own('Master a job', 'Level 10 and all the practice', masteredN, 1, 'people'), dDay('Nobody down', 'dhDown0')],
  13: [cnt('sh5', 'Win a stronghold', 'With a squad of 5', 1, 'explore'), cnt('spec', 'Train 2 Specialists', 'At level 5 in their job', 2, 'people'), dBuild('ammofactory', 'Build an Ammo Factory'), cnt('ev', 'Hold 3 events', 'One a day', 3, 'events')],
  14: [dBoss('Win a boss night', 'Nobody down', 'bossDown0'), cnt('trip:medium', 'Finish 3 hard trips', 'Medium or high risk', 3, 'explore'), dBuild('greenhouse'), cnt('gA', 'Get an A in the Haven Review', 'Once a week')],
  15: [dBoss('Lead a boss night', 'Use Take command', 'bossLead'), own('Make an ally', 'A faction that trusts you', () => facN((F) => F.ally)), own('Upgrade 4 more buildings', 'Tap a building, then Upgrade', () => Math.max(0, upgradedN() - lqNow().up), 4), cnt('trip:highAll', '2 high-risk trips, all home', 'Everyone comes back', 2, 'explore')],
  16: [dBoss('Win 2 boss nights', 'Nobody lost', 'bossLost0', 2), own('Train a second Hybrid', 'Level 10 in two jobs', () => Math.max(dcN('hyb'), hybsUsed()), 2, 'people'), own('Power 6 buildings', 'All running at once', powerN, 6, 'build'), cnt('crisis', 'Come through a town crisis', 'One comes every week')],
  17: [dBuild('townhall', 'Build the Town Hall'), dBuild('watertower', 'Build the Water Tower'), cnt('sh', 'Win a stronghold', 'Bring everyone home', 1, 'explore'), dDay('The walls hold', 'dhWall0')],
  18: [dBuild('market', 'Build the Market Square'), own('Beat a second faction leader', 'In their camp or at your gate', beatenN, 2, 'explore'), cnt('ev', 'Hold 5 events', 'One a day', 5, 'events'), own('Master 3 jobs', 'Level 10 and all the practice', masteredN, 3, 'people')],
  19: [cnt('shSeason', 'Win a seasonal stronghold', 'One each season', 1, 'explore'), dBoss('Win 3 boss nights', 'Nobody lost', 'bossLost0', 3), own('Upgrade 5 more buildings', 'Tap a building, then Upgrade', () => Math.max(0, upgradedN() - lqNow().up), 5), cnt('gA', 'Get an A in the Haven Review', 'Once a week')],
  20: [cnt('crisisWon', 'Win a town crisis', 'Nobody lost', 1), cnt('sh', 'Clear 2 strongholds', 'Any two', 2, 'explore'), own('Make a second ally', 'A faction that trusts you', () => facN((F) => F.ally), 2), dBoss('Win a boss night', 'Nobody down', 'bossDown0')],
});
let deedCache = null;
const deedsFor = (to) => (deedCache || (deedCache = DEEDS()))[to] || [];
const deedNeed = (d) => (typeof d.n === 'function' ? d.n() : d.n), deedHave = (d) => { try { return Math.min(deedNeed(d), Math.max(0, d.have() || 0)); } catch (e) { return 0; } };
function lqNow(make) {   /* the level being worked on. make: kept from now on; new when the town's level is another one (a level-up, an old save, a test). Only the running game makes one: while a town is still loading, its people and walls are not all there yet */
  const to = (S.lvl || 1) + 1; if (to > LV_MAX) return null; const q = S.lq;
  if (q && q.to === to && q.base) return q;
  const n = { to, ev: 0, must: {}, done: {}, gifts: 0, base: { ...(S.dc || {}) }, w: fenceUp(), up: upgradedN(), ids: to === 2 ? allIds() : [] };
  if (make) S.lq = n; return n;
}
const mustPay = (to) => { const q = LV_REQ[to - 1] || {}, all = lvBar(to) / 5; return q.up ? { bld: all / 2, up: all / 2 } : { bld: all }; };
function lqSum() {   /* { bar, ev, half, must, deeds, tot } */
  const q = lqNow(); if (!q) return null; const bar = lvBar(q.to), half = bar / 2, add = (o) => Object.values(o).reduce((a, x) => a + (x.p || 0), 0), must = add(q.must), deeds = add(q.done), ev = Math.min(half, q.ev || 0);
  return { bar, ev, half, must, deeds, tot: Math.min(bar, Math.floor(ev + must + deeds + 1e-6)) };
}
function lqEvery(n) { const q = lqNow(true); if (!q || !(n > 0)) return; q.ev = Math.min(lvBar(q.to) / 2, (q.ev || 0) + n); lqDue = true; }   /* everyday renown: at most half the bar */
function lqTick() {   /* pays the must-do goals and the deeds that are done, and hands out the gifts */
  lqDue = false; if (titleOn || SHLAB || !S.sv.length) return; const q = lqNow(true); if (!q) return; const pay = mustPay(q.to), c = rankConds() || [];
  for (const k of ['bld', 'up']) { const r = c.find((x) => x.k === k); if (r && r.ok && pay[k] && !q.must[k]) { q.must[k] = { p: pay[k], d: S.day }; renownGain(pay[k], `${r.short}: done`, true); } }
  deedsFor(q.to).forEach((d, i) => { if (q.done[i] || deedHave(d) < deedNeed(d)) return; q.done[i] = { p: LV_DEED[q.to], d: S.day }; SFX('chime'); renownGain(LV_DEED[q.to], 'Deed: ' + d.t, true); });
  const s = lqSum(); while (q.gifts < 2 && s.tot >= Math.ceil(s.bar * (q.gifts + 1) / 3)) { q.gifts++; giftGive(q.to); }
}
/* ---- the gifts ---- */
const GIFT_WPN = [['bat', 'crowbar', 'nailbat', 'machete', 'bow'], ['spear', 'axe', 'sledge', 'revolver', 'shotgun'], ['rifle', 'shotgun', 'crossbow', 'katana', 'smg'], ['katana', 'assault', 'rifle', 'crossbow']];
const GIFT_JOBS = ['Guard', 'Medic', 'Farmer', 'Engineer', 'Scavenger', 'Cook', 'Mechanic', 'Police Officer'];
const giftBox = (l) => ({ food: 5 + l, water: 5 + l, wood: 5 + l, mat: 4 + Math.ceil(l / 2), meds: 1 + Math.floor(l / 5) });
function giftGive(to) {
  const pool = GIFT_WPN[Math.min(3, Math.floor((to - 1) / 5))].filter((id) => ITEMS[id]), n = (j) => S.sv.filter((q) => q.job === j).length, least = Math.min(...GIFT_JOBS.map(n)), jobs = GIFT_JOBS.filter((j) => n(j) === least);
  (S.lvGifts = S.lvGifts || []).push({ to, wpn: pool[Math.floor(rnd() * pool.length)], job: jobs[Math.floor(rnd() * jobs.length)], l: Math.min(8, 3 + Math.floor(to / 4)) });
  SFX('reward'); note('important', '🎁 A GIFT FOR THE HAVEN', { log: 'The renown bar reached a gift: pick one of three in Upgrade.' }); if (!S.giftSeen && !zInTown() && !townBusy()) showGift();   /* the first one opens by itself, never in a fight */
}
function showGift() {
  const g = (S.lvGifts || [])[0]; if (!g || eventQueue.some((e) => e.gift) || (modalOpen && curEv && curEv.gift)) return; S.giftSeen = 1; const L = giftBox(g.to), room = newRoom() > 0, I = ITEMS[g.wpn];
  const take = (fn) => () => { if (S.lvGifts && S.lvGifts[0] === g) { fn(); S.lvGifts.shift(); saveGame(); ui(); if (upOpen()) showUpgrade('rank'); } };
  showEventPopup({ gift: true, x: true, valid: () => !!(S.lvGifts && S.lvGifts[0] === g), title: 'Pick a gift', text: 'Word of the Haven gets around. Someone left this at the gate.', buttons: [
    { label: `Supplies<small class="encOdds">${L.food} food, ${L.water} water, ${L.wood} wood, ${L.mat} scrap, ${L.meds} medicine</small>`, fn: take(() => { S.food = keepCap(supplyCap(), S.food, L.food, 'food', 'a gift'); S.water = keepCap(supplyCap(), S.water, L.water, 'water', 'a gift'); S.wood = keepCap(matCap(), S.wood || 0, L.wood); S.mat = keepCap(scrapCap(), S.mat || 0, L.mat); S.meds = (S.meds || 0) + L.meds; say('The supplies are in the store.', true); }) },
    { label: `${esc(I.name)}<small class="encOdds">Goes to the Stash</small>`, fn: take(() => { stashAdd(g.wpn); say(`${I.name}: it is in the Stash.`, true); }) },
    { label: `${g.job}, level ${g.l}<small class="encOdds">${room ? 'Moves in today' : 'No free bed right now'}</small>`, disabled: !room, fn: () => { if (!(S.lvGifts && S.lvGifts[0] === g)) return; const v = newcomer(g.job, g.l); if (!v) { say('No free bed for them. The gift waits.', true); return; } v.src = 'gift'; take(() => say(`${v.name} the ${g.job} moves in.`, true))(); } }] });
}
const upOpen = () => { const p = $('infoPanel'); return !!(p && p.classList.contains('show') && document.querySelector('#ib .rlv')); };
/* ---- what a deed counts: nights, boss nights and day hordes ---- */
function deedNight0() { S.nDown = dcN('down'); }   /* 20:00 */
function deedDawn() {   /* 06:00: what the night was worth */
  if (S.nDown != null) { S.nw = [...(Array.isArray(S.nw) ? S.nw : []), dcN('down') - S.nDown].slice(-3); deed('night'); if (dcN('down') === S.nDown) deed('nightClean'); S.nDown = null; }
  const B = S.bn; S.bn = null; if (!B || (S.bossKills || 0) <= B.k) return; deed('boss'); if (dcN('die') === B.die) deed('bossLost0'); if (dcN('down') === B.down && dcN('die') === B.die) deed('bossDown0'); if (dcN('wall') === B.wall) deed('bossWall0'); if (B.lead) deed('bossLead');
}
const deedMark = () => ({ k: S.bossKills || 0, down: dcN('down'), die: dcN('die'), wall: dcN('wall') });   /* where the counts stood when a horde came */
function deedTrip(t) {   /* a trip that did every stop and came home */
  if (!t.home || !t.members.length) return; deed('trip'); deed('trip:' + t.dest); if (t.risk !== 'low') deed('trip:medium'); if (t.risk === 'high' && !(t.lost || []).length) deed('trip:highAll');
}
/* ---- the level screen ---- */
const DEED_GO = { explore: () => showExplore(), people: () => showSurvivors(), build: () => showBuild(), events: () => showUpgrade('events'), defense: () => showTown('defense') };
function mustRows(c) { const q = lqNow(), pay = mustPay(q.to); return c.filter((r) => r.k !== 'ren').map((r) => ({ k: r.k, ok: r.ok, pay: r.k === 'banner' ? 0 : pay[r.k] || 0, paid: !!q.must[r.k], f: Math.min(1, r.have / Math.max(1, r.need)), how: r.how || '',
  t: r.k === 'banner' ? 'Raise a Banner' : r.k === 'up' ? `Upgrade ${r.need} building${r.need === 1 ? '' : 's'}` : `${r.need} buildings`, s: r.k === 'banner' ? (r.ok ? 'Flying' : `${Object.keys(BANNER_ROUTES).length} ways`) : r.ok ? (r.k === 'up' ? 'All upgraded' : 'All standing') : `${r.have} of ${r.need}${r.k === 'up' ? ' done' : ' standing'}` })); }
function deedRows() { const q = lqNow(); return deedsFor(q.to).map((d, i) => { const x = q.done[i], n = deedNeed(d), h = deedHave(d); return { i, go: d.go || '', ok: !!x, t: d.t, f: h / n, n, s: x ? `Done on day ${x.d}` : (typeof d.s === 'function' ? d.s() : d.s) + (n > 1 ? ` · ${h} of ${n}` : '') }; }); }
const lvBtnText = (c) => { const s = lqSum(), left = c.filter((r) => !r.ok && r.k !== 'ren').length; return s.tot < s.bar ? `${s.bar - s.tot} renown to go` : left ? `${left} must-do left` : 'Level up'; };
/* nothing holds a town back any more, so the screen says when the nights are already hard: a third of the town down a night, over the last three */
const nightsHard = () => { const L = Array.isArray(S.nw) ? S.nw : [], n = L.reduce((a, b) => a + b, 0); return L.length === 3 && n >= 3 && n / 3 >= S.sv.length / 3 ? `People went down ${n} times in the last 3 nights. The next level brings bigger hordes. A full bar keeps, so you can get stronger first.` : ''; };
const lvPay = (n) => `+${Math.round(n)}`;
function levelHtml(c) {   /* phone look: the bar with its gifts, the must-do goals, the deeds, one button */
  const s = lqSum(), q = lqNow(), D = LV_DEED[q.to], ic = (n, z) => (window.ZHIcons ? ZHIcons.svg(n, z) : ''), G = (S.lvGifts || []).length, nx = q.gifts < 2 ? Math.ceil(s.bar * (q.gifts + 1) / 3) : 0, hard = s.tot >= s.bar ? nightsHard() : '';
  const row = (r, pay, attr) => `<div class="rlR${r.ok ? ' ok' : ''}" ${attr}><div class="rlL"><b>${r.t}</b>${r.ok ? `<span class="rlT">${ic('check', 18)}</span>` : ''}${pay ? `<span class="rlP">${lvPay(pay)}${ic('star', 18)}</span>` : r.ok ? '' : '<i class="phChv">' + phG('ch', 14) + '</i>'}</div>${!r.ok && r.bar ? `<span class="rlB"><i style="width:${Math.round(r.f * 100)}%"></i></span>` : ''}<small>${r.s}</small>${r.how ? `<small class="dt">${r.how}</small>` : ''}</div>`;
  const mark = (i) => `<span class="rlG${q.gifts >= i ? ' on' : ''}" style="left:${i * 100 / 3}%">${ic('gift', 15)}</span>`;
  return `<div class="phCard rlv"><div class="rlN"><b>${s.tot}</b><span>of ${s.bar} renown</span></div><div class="rlBar"><i style="width:${100 * s.tot / s.bar}%"></i>${mark(1)}${mark(2)}</div><small>Everyday renown ${Math.floor(s.ev)} of ${s.half}. ${s.ev >= s.half ? 'Only goals and deeds count now.' : 'Deeds fill the rest.'}${nx ? `<br>Next gift at ${nx}.` : ''}</small>${hard ? `<small class="rlH">${hard}</small>` : ''}</div>`
    + (G ? `<button class="act go phWide" id="uGift">${G > 1 ? `Pick your gifts · ${G}` : 'Pick your gift'}</button>` : '')
    + `<div class="phSec">Must do</div><div class="phCard">${mustRows(c).map((r) => row({ ...r, bar: r.k !== 'banner' }, r.pay, `data-goal="${r.k}" role="button"`)).join('')}</div>`
    + `<div class="phSec">Deeds, any two are enough</div><div class="phCard">${deedRows().map((r) => row({ ...r, bar: r.n > 1 }, D, `data-deed="${r.i}"${r.go && !r.ok ? ` data-go="${r.go}" role="button"` : ''}`)).join('')}</div>`;
}
function levelHtmlOld(c) {   /* the looks before the phone look: the same, as cards */
  const s = lqSum(), q = lqNow(), D = LV_DEED[q.to], G = (S.lvGifts || []).length, row = (r, pay) => `<div class="crow"><span class="cname">${r.t}<small>${r.s}</small></span><span class="cneed">${pay ? lvPay(pay) + '★' : ''}</span><span class="cok ${r.ok ? 'y' : 'n'}">${r.ok ? '✔' : '✘'}</span></div>`;
  return `<div class="card rlv"><b>Level ${q.to}: ${s.tot} of ${s.bar} renown</b>${progRow('Renown', s.tot, s.bar)}<div class="sm">Everyday renown ${Math.floor(s.ev)} of ${s.half}. Deeds fill the rest.${s.tot >= s.bar && nightsHard() ? `<br><b>${nightsHard()}</b>` : ''}</div>${G ? `<button class="act go" id="uGift">Pick your gift${G > 1 ? 's · ' + G : ''}</button>` : ''}</div>`
    + `<div class="conds"><div class="ctitle">Must do</div>${mustRows(c).map((r) => row(r, r.pay)).join('')}</div><div class="conds"><div class="ctitle">Deeds, any two are enough</div>${deedRows().map((r) => row(r, D)).join('')}</div>`;
}
