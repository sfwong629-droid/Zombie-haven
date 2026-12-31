/* ---------------- zombies ---------------- */
const Z_ARRIVE = { walker: 1, crawler: 1, runner: 3, dog: 4, bloated: 5, spitter: 6, sporehead: 7, riot: 8, lasher: 8, rotbomb: 9, brute: 10, leaper: 11, thrower: 12, digger: 14, nurse: 24 };   /* 3D.453 the Leaper: threat day 11 (level 6) */   /* 3D.80 dog, riot, lasher, rotbomb */
function weightedZombie() {
  /* 3D.64 balance study: the strong ones came on day 2-3 (bloated and spitters as soon as the Camp became a Lodge, a boss on night 3)
     and early nights topped out at 15 zombies, so the auto-played town lost 8.5 people in 12 days. Each type now has an arrival day
     (by day, not town rank) and fades in over three days. */
  const hd = hDay(), pool = Object.entries(zombieTypes).filter(([k, v]) => v.weight > 0 && hd >= (Z_ARRIVE[k] || 1)), w = (k, v) => v.weight * Math.min(1, (hd - (Z_ARRIVE[k] || 1) + 1) / 3);
  let tot = pool.reduce((a, [k, v]) => a + w(k, v), 0), r = rnd() * tot; for (const [k, v] of pool) { r -= w(k, v); if (r <= 0) return k; } return 'walker';
}
function spawnPoint() {   /* a walkable tile on the map edge outside the territory; more sides open up as the territory grows */
  const B = Wd.BUILD, sides = [['n', .5], ['w', .15], ['e', .15 + .12 * (S.terr || 0)], ['s', .15 + .12 * (S.terr || 0)]];
  for (let tries = 0; tries < 40; tries++) {
    let tot = sides.reduce((a, q) => a + q[1], 0), r = rnd() * tot, side = 'n'; for (const [k, w] of sides) { r -= w; if (r <= 0) { side = k; break; } }
    const x = side === 'w' ? 0 : side === 'e' ? Math.min(COLS - 1, B.x1 + 2 + Math.floor(rnd() * Math.max(1, COLS - B.x1 - 2))) : Math.floor(rnd() * COLS);
    const y = side === 'n' ? Math.floor(rnd() * Math.max(1, B.y0 - 1)) : side === 's' ? Math.min(ROWS - 1, B.y1 + 2 + Math.floor(rnd() * Math.max(1, ROWS - B.y1 - 2))) : Math.floor(rnd() * ROWS);
    if (!Wd.inWallZone(x, y) && Wd.walkable(world, x, y, true)) return [x, y];
  }
  return [1, 2];
}
/* ---------------- V2.46 replayability: difficulty, starting conditions, legacy goals and an ending ---------------- */
const DIFFS = {
  easy:   { name: 'Sheltered', icon: '🌱', desc: 'Weaker zombies, smaller hordes, fewer raids, cheaper upkeep and more time to rescue the downed.', z: .75, count: .8, raid: 1.5, upkeep: .75, bleed: 1.5, score: .6 },
  normal: { name: 'Survivor', icon: '⚔️', desc: 'The game as designed.', z: 1, count: 1, raid: 1, upkeep: 1, bleed: 1, score: 1 },
  hard:   { name: 'Hardened', icon: '💀', desc: 'Tougher, more numerous zombies, raids more often, upkeep costs more and the downed bleed out sooner. Scores ×1.6.', z: 1.25, count: 1.2, raid: .75, upkeep: 1.25, bleed: .8, score: 1.6 },
};
/* 3D.145 run modifiers ("twists"): picked on the new-town screen, any mix; each one bends one difficulty number and the final score */
const MODS = {
  nights:  { name: 'Long Nights',     icon: '🌙', desc: 'Hordes are 30% bigger.', count: 1.3, score: 1.2 },
  strong:  { name: 'Strong Dead',     icon: '💪', desc: 'Zombies are 25% tougher.', z: 1.25, score: 1.2 },
  bandit:  { name: 'Bandit Country',  icon: '☠️', desc: 'Raiders come twice as often.', raid: .5, score: 1.2 },
  lean:    { name: 'Lean Times',      icon: '🥫', desc: 'Buildings cost 40% more to keep running.', upkeep: 1.4, score: 1.15 },
  blood:   { name: 'Thin Blood',      icon: '🩸', desc: 'The downed bleed out a third sooner.', bleed: .65, score: 1.15 },
  quiet:   { name: 'Quiet Roads',     icon: '🤝', desc: 'Raiders come half as often. Lower score.', raid: 1.8, score: .8 },
  plenty:  { name: 'Good Soil',       icon: '🌱', desc: 'Buildings cost 30% less to keep running. Lower score.', upkeep: .7, score: .85 },
};
const modList = (m = S.mods) => (m || []).filter((k) => MODS[k]);
const modTag = (m = S.mods) => { const l = modList(m); return l.length ? ' · ' + l.map((k) => MODS[k].icon).join('') : ''; };
const modScore = (m) => modList(m).reduce((a, k) => a * MODS[k].score, 1);
let dfC = null, dfK = '';
const DF = () => { const b = DIFFS[S.diff] || DIFFS.normal, l = modList(); if (!l.length) return b; const k = S.diff + '|' + l.join(); if (k !== dfK) { dfC = { ...b }; for (const id of l) for (const f of ['z', 'count', 'raid', 'upkeep', 'bleed', 'score']) if (MODS[id][f]) dfC[f] *= MODS[id][f]; dfK = k; } return dfC; };
const recKey = (st = S.start, df = S.diff, m = S.mods) => st + '/' + df + (modList(m).length ? '+' + modList(m).slice().sort().join('+') : '');
const STARTS = {
  camp:  { name: 'Roadside Camp', icon: '⛺', desc: 'Four survivors and the camp tent. Everything else you build yourself. The usual start.', food: 14, water: 14, mat: 16, wood: 20,   /* 3D.296: was 12 */
    b: [['hq', 8, 11]],   /* 3D.31: just the camp tent */ sv: [['Marcus', 'Guard', 3, 'brave', 7, 12], ['Amy', 'Medic', 2, 'caring', 5, 10], ['Lena', 'Scavenger', 2, 'scrounger', 9, 14], ['Ben', 'Farmer', 1, 'diligent', 6, 11]] },
  farm:  { name: 'Old Farmstead', icon: '🌾', desc: 'Two garden plots and a full pantry, but only three people and few scrap. Strong food, weak defense.', food: 30, water: 22, mat: 10, wood: 16,
    b: [['hq', 8, 11], ['farm', 8, 7], ['farm', 10, 7], ['canteen', 4, 7], ['tent', 11, 11]], sv: [['Ben', 'Farmer', 2, 'diligent'], ['Rosa', 'Farmer', 1, 'eater'], ['Marcus', 'Guard', 2, 'cautious']] },
  scrap: { name: 'Scrapyard Outpost', icon: '⚙️', desc: 'Plenty of scrap and a scrapyard, but almost no food or water: get a Rain Barrel up fast.', food: 6, water: 5, mat: 40, wood: 8,
    b: [['hq', 8, 11], ['scrapyard', 8, 6], ['medic', 2, 7], ['tent', 11, 11], ['tent', 12, 12]], sv: [['Theo', 'Engineer', 2, 'diligent'], ['Lena', 'Scavenger', 2, 'scrounger'], ['Marcus', 'Guard', 2, 'brave'], ['Iris', 'Civilian', 1, 'caring']] },
  lone:  { name: 'Last Two Standing', icon: '🔥', desc: 'Just a guard, a medic and a tent. Newcomers arrive twice as often in the first week. A hard start.', food: 12, water: 12, mat: 25, arrive: 2,
    b: [['hq', 8, 11], ['medic', 2, 7], ['tent', 11, 11]], sv: [['Marcus', 'Guard', 3, 'brave'], ['Amy', 'Medic', 2, 'caring']] },
};
const ST = () => STARTS[S.start] || STARTS.camp;   /* 3D.41: every new game is the camp start; the others stay only so old saves still load */
function applyStart(key) {   /* builds the opening town for a starting condition */
  const st = STARTS[key] || STARTS.camp; S.start = STARTS[key] ? key : 'camp'; S.food = st.food; S.tins = Math.min(st.food, 14); S.fl = true;   /* story job 4: getting up after death, in new towns only until the Balance chat has run it */   /* story job 1: the first food is the tins carried from the truck */ S.water = st.water; S.mat = st.mat; S.wood = st.wood ?? 12; S.stone = 0; S.cloth = st.cloth ?? 3; S.meds = st.meds ?? 1; S.fuel = 0; S.ammo = 30; S.tools = { axe: 0, pick: 0, bar: 0 }; S.power = false; S.nodes = {}; S.nodeVer = 0; S.jobSeq = 0; world.buildings = [];
  for (const [type, x0, y0] of st.b) { const x = x0 + OFF, y = y0 + OFF, d = DEFS[type]; if (!d) continue; const chk = Wd.placementCheck(world, x, y, d, null); if (chk.ok) world.buildings.push({ type, x, y, w: d.w, h: d.h, q: d.q, a: d.a }); }
  Wd.bump(world); S.sv = st.sv.map(([n, job, l, tr, x, y], i) => { const q = mk(n, job, l, (x ?? 5 + 2 * (i % 3)) + OFF, (y ?? 10 + (i % 2) * 2) + OFF, i); q.trait = tr; q.max = baseMax(q); q.hp = q.max; if (['Marcus', 'Lena', 'Ben', 'Amy'].includes(n)) { q.founder = n; q.resident = true; } return q; });   /* 3D.618 (fresh-player check): the four live here from the start: never "wants to stay for good". 3D.523 the four founders have their own 3D heads */
}
const LEGACY = [
  { id: 'month', icon: '📅', name: 'A Month of Dawns', desc: 'Survive 30 days', prog: () => [S.day - 1, 30] },
  { id: 'town', icon: '👥', name: 'A Real Town', desc: '12 people in town', prog: () => [S.sv.length + (S.trip ? S.trip.members.length : 0), 12] },
  { id: 'land', icon: '🗺️', name: 'Room to Breathe', desc: 'Land grows 3 times', prog: () => [S.terr || 0, 3] },
  { id: 'giants', icon: '☠️', name: 'Giant Slayers', desc: 'Defeat 4 bosses in town', prog: () => [S.bossKills || 0, 4] },
  { id: 'know', icon: '🔬', name: 'Know-How', desc: 'Finish 6 research projects', prog: () => [Object.keys(S.res || {}).filter((k) => S.res[k]).length, 6] },
  { id: 'trips', icon: '🧭', name: 'Far Horizons', desc: 'Finish 12 trips', prog: () => [S.expCount || 0, 12] },
  { id: 'family', icon: '👶', name: 'Next Generation', desc: 'A child grows up', prog: () => [S.grown || 0, 1] },
  { id: 'masters', icon: '🎖️', name: 'Old Hands', desc: '3 people master a job', prog: () => [S.sv.filter((q) => q.mastered).length, 3] },
];
const LEGACY_NEED = 4, FINALE_NIGHTS = 3;
const legacyDone = () => LEGACY.filter((g) => (S.legacy || {})[g.id]).length;
function legacyCheck() {   /* daily, and when the goals panel opens */
  S.legacy = S.legacy || {}; for (const g of LEGACY) { if (S.legacy[g.id]) continue; const [a, b] = g.prog(); if (a >= b) { S.legacy[g.id] = S.day; S.mat += 10; renownGain(15, 'Legacy goal'); showEventPopup({ title: '🏅 LEGACY: ' + g.name.toUpperCase(), text: `${g.desc}: done on day ${S.day}.<br><br>${legacyDone()} of ${LEGACY.length} legacy goals. ${legacyDone() >= LEGACY_NEED ? lnWord('The radio tower can broadcast (Goals).', 'You can go door to door (Goals).', 'The radio tower can call for the convoy (Goals).') : `Complete ${LEGACY_NEED} and reach Haven level ${finalLvl()} ${lnWord('to broadcast', 'to go door to door', 'to call for the convoy')}.`}`, gains: '+15 Renown · +10 scrap' }); } }
}
const FINAL_LVL = 20;   /* 24 Dec (owner: "17 hours, in steps"): the final stand is the end of the story; it opened at level 13 */
/* a town that was past level 13 before the change keeps its last stand */
const finalLvl = () => ((S.lvOld || 0) >= 13 ? 13 : FINAL_LVL);
const signalReady = () => !S.finale && !S.won && !hwOn() && !(S.ln && (S.ln.st === 'on' || S.ln.st === 'call')) && ((S.lvl || 1) >= finalLvl() || !!S.signalAgain) && legacyDone() >= LEGACY_NEED && (!phoneOn() ? radioOk() : wpDoor() || (radioOk() && wpProofs() >= 1)) && S.day >= (S.signalAgain || 0);   /* 29 Dec: the broadcast needs one proof to read; door to door needs no tower (21e) */
/* 24 Dec bug hunt: everyone who is alive: at home, on a trip, and inside a stronghold (the ones who are down too: they come home hurt) */
const popAll = () => S.sv.length + trkRide().length + (S.trip ? S.trip.members.length : 0) + (S.sh && !S.sh.practice ? S.sh.units.filter((q) => !q.ally).length : 0);
function convoyAsk() {   /* 24 Dec: one tap called three hordes; what it means was said only afterwards */
  if (!signalReady()) return; if (phoneOn()) return lnAsk();   /* 28 Dec: the broadcast (15e) */ const n = popAll(), hurt = S.sv.filter((q) => q.mode === 'down' || q.mode === 'hospital' || q.hp < q.max * .5).length; tapT = performance.now();
  showEventPopup({ title: '📻 CALL FOR THE CONVOY?', text: `The convoy needs ${FINALE_NIGHTS} days to get here, and every horde for miles will hear the call. Each of the ${FINALE_NIGHTS} nights brings a bigger horde, and the last two a boss.<br><br>At least <b>${Math.ceil(n / 2)}</b> of your ${n} people must be alive when it comes.${hurt ? `<br><br><b>${hurt} of them ${hurt > 1 ? 'are' : 'is'} down or badly hurt right now.</b>` : ''}`, buttons: [{ label: 'Call them', rec: !hurt, fn: () => startFinale() }, { label: 'Not yet', rec: !!hurt }] });
}
function startFinale() {   /* the ending: hold out for three nights of escalating hordes until the convoy arrives */
  if (!signalReady()) return false; S.finale = { day: S.day, night: 0, lost0: (S.fallen || []).length, pop0: popAll() }; S.nextBoss = Math.max(S.nextBoss, S.day + FINALE_NIGHTS + 3); saveGame();
  showEventPopup({ title: '📻 THE SIGNAL IS OUT', text: `A convoy answered: it will reach the Haven at dawn in ${FINALE_NIGHTS} days.<br><br>Every horde for miles heard the signal too. Hold out for <b>${FINALE_NIGHTS} nights</b>: each one brings a bigger horde, and the last two a boss.<br><br>The convoy only stops for a living town: keep at least <b>${Math.ceil(S.finale.pop0 / 2)}</b> of your ${S.finale.pop0} people alive.`, gains: 'Walls, guard posts, gear and medics: now is the time' }); return true;
}
/* 3D.289 (owner, 21 Nov, W176: the limit of 60 standing holds for every kind of attack; zombies grow with the level, not the days; overnight
   branch, renumber on merge): the last stand's nights no longer appear in one burst. Each night's horde joins a queue and walks in one by one
   while fewer than mobCap() stand; what has not come by 06:00 is dropped. Before, at level 16 a last-stand night stood up to 105 to 186 at once
   (08-BALANCE, section 12), and its size grew with the game day (S.day / 3: 40 extra zombies a night on day 120). */
const lastOn = () => !!(S.finale && (isNight() || S.finale.ln));   /* the last stand is being fought: its nights, or the Loudest Night at any hour (15e) */
function finaleTick() { const f = S.finale; if (!f || !f.q || !f.q.length || tick % 20) return; if (activeZ() >= mobCap()) return;
  const type = f.q.shift(); spawn(null, null, type); const z = S.z[S.z.length - 1]; if (!z || z.human) return; z.siege = true; z.mob = true; const b = f.boost || 1; z.hp = z.max = Math.round(z.hp * b); z.pw = (z.pw || 1) * b; S.nightSpawned = (S.nightSpawned || 0) + 1; }
function finaleHour() {
  const f = S.finale; if (!f || S.won) return; if (f.ln) return lnHour();   /* 28 Dec: one night in three waves (15e) */
  if (S.hour === 20) note('important', `📻 FINAL STAND · NIGHT ${f.night + 1} OF ${FINALE_NIGHTS}: THE HORDE COMES AT 21:00`);
  if (S.hour === 21) { f.night++; const n = Math.round((12 + 6 * f.night + Math.floor(hDay() / 3)) * DF().count); f.boost = 1 + .15 * f.night; f.q = [...(f.q || []), ...Array(n).fill(null), ...Array(2 * f.night).fill('brute'), ...Array(f.night).fill('spitter')];   /* 3D.289: the night's horde joins a queue (finaleTick) and grows with the level, not the day */ if (f.night >= 2) spawnBoss(null, true); if (f.night >= FINALE_NIGHTS) spawnBoss();
    note('critical', `Final stand: night ${f.night} of ${FINALE_NIGHTS}`, { key: 'finale', icon: '📻', threats: true, live: () => !!S.finale && !S.won && isNight(), dyn: () => `Final stand · night ${S.finale ? S.finale.night : FINALE_NIGHTS} of ${FINALE_NIGHTS} · ${hordeLeft()} left` }); }
  const alive = popAll(), need = Math.ceil((f.pop0 || 2) / 2);
  if (f.night && alive < need) { S.finale = null; S.signalAgain = S.day + 5; S.z.forEach((z) => { if (z.mob) z.siege = false; }); saveGame(); showEventPopup({ title: '📻 THE CONVOY TURNED BACK', text: `Too few people were left (${alive} of the ${need} needed) and the convoy would not risk the stop.<br><br>Rebuild: the radio can call again from day ${S.signalAgain}.`, gains: 'The legacy goals you finished still count' }); return; }
  if (S.hour === 6) f.q = [];   /* 3D.289: the night is over */
  if (S.hour === 6 && f.night >= FINALE_NIGHTS) winGame();
}
const SCORE_DAYS = 80;
function scoreOf() {
  const lost = (S.fallen || []).length, alive = popAll();
  return Math.max(100, Math.round((500 + 120 * alive + 150 * (S.rank || 1) + 120 * (S.terr || 0) + 10 * Math.min(60, world.buildings.length) + 120 * legacyDone() + 350 * Math.min(1, S.day / SCORE_DAYS) - 80 * lost - 40 * (S.left || 0) - 2 * Math.max(0, S.day - SCORE_DAYS)) * DF().score));   /* 24 Dec: level 20 comes about game day 80 now, so the days pay up to day 80 and cost 2 each after it (were day 35 and 8) */   /* 3D.72: the score is about growing the town: people, rank, territory and buildings; losing people costs */
}
const REC_KEY = 'zhRecords';
function records() { try { return JSON.parse(localStorage.getItem(REC_KEY) || '{}'); } catch (e) { return {}; } }
function winGame() {
  if (S.won || !popAll()) return; const sc = scoreOf(), lost = (S.fallen || []).length; S.won = { day: S.day, score: sc, alive: popAll(), lost }; if (S.finale && S.finale.ln) { S.won.ln = 1; if (S.finale.door) S.won.door = 1; else if (wpReader() === 'Amy') S.won.amy = 1; } S.finale = null; S.z.forEach((z) => { if (z.type === 'boss' || z.mob) { z.hp = 0; z.escaped = true; } });
  const k = recKey(), R = records(), prev = R[k], best = !testTown() && (!prev || sc > prev.score); if (best) {   /* 3D.379 a test town sets no record */ R[k] = { score: sc, day: S.day, name: S.townName || 'The Haven', t: Date.now() }; try { localStorage.setItem(REC_KEY, JSON.stringify(R)); } catch (e) { /* ignore */ } }
  renownGain(50, S.won.ln ? 'The valley heard it' : 'The convoy arrived'); S.won.scr = 1; saveGame();
  showEnding({ note: testTown() ? 'Test town: no record kept.' : best ? 'New best for this set-up!' : `Best so far: ${prev.score}` });   /* 17b-ending.js */
}
/* V2.29 difficulty: zombies grow tougher every day and with the survivors' levels, so the Haven never gets comfortable */
let dangerT = -1, dangerV = 1;
/* 3D.253 (owner, 21 Nov, W176; rule 3 of docs/project/13-LONG-GAME.md): zombies grow with the town's LEVEL, never with the count of game days.
   Before, the night's size, the kinds that come, the raiders' numbers and the boss all followed the game day (slower after day 10, up to a ceiling
   set by the rank, which kept creeping up after day 60 for ever), so a town played for more minutes met stronger zombies at the same level.
   LVL_THREAT[level] is the "day strength" a town of that level meets: about the game day a once-a-day player reaches that level on today. */
const LVL_THREAT = [0, 1, 3, 5, 7, 9, 12, 14, 16, 18, 20, 23, 26, 29, 32, 35, 36, 37, 38, 39, 40];
const hDay = () => LVL_THREAT[Math.max(1, Math.min(LVL_THREAT.length - 1, S.lvl || 1))];
function danger() {   /* adaptive: tracks how strong the Haven's people are right now (levels and weapons), plus a slow daily creep; a town that just lost its fighters gets weaker waves, a strong one never gets comfortable */
  if (tick - dangerT < 300 && dangerT >= 0) return dangerV; dangerT = tick;
  let st = 0; for (const q of S.sv) if (q.hp > 0 && q.mode !== 'away') st += isFighter(q) ? 8 * (q.l || 1) + weaponOf(q).atk : 1.2 * (q.l || 1);
  return (dangerV = Math.max(.8, Math.min(2.4, .7 + .004 * st + .02 * hDay())));
}
function spawn(x = null, y = null, type = null) {
  const a = spawnPoint(), kind = type || weightedZombie(), d = zombieTypes[kind], dm = danger(), hp = Math.round(d.hp * dm * DF().z);
  S.z.push({ type: kind, pw: (1 + (dm - 1) * .6) * DF().z, w: tc(x ?? a[0], y ?? a[1]), hp, max: hp, cool: 35 + rnd() * 40, phase: rnd() * 100, dest: null, mode: 'appear', stateTicks: 45 + rnd() * 30, target: null, path: null, siege: rnd() < Math.min(.85, .08 + .12 * (S.rank - 1) + (world.walls.size ? .15 : 0) + (isNight() ? .25 : 0) + .05 * (S.terr || 0)), blocked: 0, goal: null, goalT: 0, wallT: null });
  dennyTag(S.z[S.z.length - 1]);   /* 3D.560: one Walker in a night wave may be Denny */
}
const nowD = () => S.day + S.hour / 24;
const graceOn = () => (S.graceUntil || 0) > nowD();   /* V2.24 mourning: the horde pulls back after heavy losses */
const avgLevel = () => (S.sv.length ? S.sv.reduce((a, q) => a + (q.l || 1), 0) / S.sv.length : 1);
const isNight = () => S.hour >= 20 || S.hour < 6;   /* V2.12: dangerous nights, quieter days */
/* 3D.297 (A12 tuning, owner 22 Nov: "Daylight + clear streets"): zombies never walk away now, so in daylight (06:00 to 20:00) they are
   slow and weak: half speed (06-movement-survivors.js followPath) and half the hit on people, walls and buildings, so the town's fighters
   can clear the streets and people can mend. Raiders (people) are not affected. */
const DAY_SLOW = .5, DAY_WEAK = .5;
const zPw = (z) => (z.pw || 1) * (!z.human && !z.dh && !isNight() && !lnWaveOn() ? DAY_WEAK : 1);   /* the Loudest Night is fought at any hour (15e) */   /* 3D.426: not the day horde */
/* 3D.68 boss-night balance. The boss probe showed the boss rarely downs anyone itself: what broke towns was that every zombie killed on a
   boss night was replaced within a second, so the fighters wore down until everyone was hiding or down and nobody could reach the downed
   for hours. Now nothing new joins while the boss lives, killing the boss breaks the horde (its followers flee and the rest of the night is
   quiet), and at dawn the followers leave with the boss. */
function mobScatter() { for (const z of S.z) if (z.hp > 0 && !z.human && z.mob && z.type !== 'boss') z.mob = false; }   /* 3D.296 bug A12 (owner, 19 Nov: zombies never walk away): the boss's mob no longer flees; it stops being the boss's mob and fights on until killed */
function bossDown(z, s) {   /* a boss is dead, whoever or whatever killed it (s: the fighter, or null for a trap, a mine or a fence): the loot, the count that ends the night (bossWatch) and the story it carries */
  if (z.paid) return; z.paid = true; bnFell(z); nemDown(z); if (z.helix) helixStalkerDown(); if (z.alpha) { const F = fac('hollow'); F.goneUntil = S.day + 60; F.alphaDay = 0; F.int = 0; oweIn('banner', ['faction', 'The Alpha fell. The Hollow have lost their flock.'], 900); } 
  { const pool = ['katana', 'kevlar', 'shotgun', 'rifle', 'military', 'riot', 'crossbow', 'dogtags'], it = pool[Math.floor(rnd() * pool.length)]; dropBag(z.w, 15, s, { meds: 2, fuel: 2, cloth: 2, ...(rnd() < .7 ? { item: it } : {}) }, 'epic'); } S.bossKills = (S.bossKills || 0) + 1; screenToast('☠ BOSS DEFEATED'); SFX('reward');
}
function trapBossDown() { for (const z of S.z) if (z.human && z.hp <= 0 && !z.zoo) raiderDown(z);   /* 24 Dec: spikes, fences and fire beat a raider like a fighter does (once: raiderDown) */
  for (const z of S.z) if (z.type === 'boss' && z.hp <= 0 && !z.escaped && !z.zoo && !z.paid) { bossDown(z, null); const d = zombieTypes.boss; renownGain(d.ren, d.name + ' defeated'); say('The defenses finished off the ' + d.name + '!'); } }
function bossWatch() {
  if (S.bossOn == null || S.z.some((z) => z.type === 'boss' && z.hp > 0 && !zGone(z))) return;
  const killed = (S.bossKills || 0) > S.bossOn; S.bossOn = null;
  if (killed) { mobScatter(); S.calmUntil = S.day + (S.hour >= 6 ? 1 : 0) + 6 / 24; note('important', '☠ THE HORDE BREAKS', { log: 'With its leader dead, no more come out of the dark tonight. The ones already here still have to be put down.' }); }
}
const NIGHT_WAVES = [1, .25, .25];   /* 3D.70: share of the night's horde in each wave (1.5x the night cap in all) */
const NIGHT_ERA2 = .65;   /* W295: ordinary nights at levels 6 to 10 are about a third smaller (era 2 had 1 quiet night in 4; measured 23% quiet at 1, 36% at .8, 54% at .65); boss nights, raids and the day are untouched. Balance studies can set ZH_BAL.night2 */
const nightK = () => ((S.lvl || 1) >= 6 && (S.lvl || 1) <= 10 ? ((window.ZH_BAL || {}).night2 ?? NIGHT_ERA2) : 1);
const nightWave = () => (S.hour >= 23 || (S.hour >= 2 && S.hour < 6) ? (S.hour >= 23 ? 1 : 2) : S.hour >= 20 ? 0 : 1);   /* dusk 20:00, 23:00, 02:00 */
function monsterGeneration() {
  bossWatch(); crisisTick(); finaleTick(); lnTick(); dayHordeTick();   /* 3D.426 */ bcTick();   /* W307 */
  const night = isNight(); if (night !== S.wasNight) { S.wasNight = night; S.nightSpawned = 0; S.waveN = 0; S.nightCap = 0; }
  if (fdOn()) return;   /* the first day has no strays, and the first night its own horde (13c-first-day.js) */
  bnTick();   /* 10n-boss-night.js: he sends them in, then comes himself */
  if ((S.mobLeft || 0) > 0) {   /* 3D.199: the rest of the big horde streams in behind the boss */
    if ((!night && !lnWaveOn()) || S.bossOn == null || !S.z.some((z) => z.boss && z.hp > 0)) S.mobLeft = 0;
    else if (tick % mobGap() === 0 && activeZ() < mobCap()) { mobZombie(S.mobAt || spawnPoint()); S.mobLeft--;   /* 3D.274: the limit counts everyone standing, not only the horde */ S.nightSpawned = (S.nightSpawned || 0) + 1; } }
  if (quietOn()) return;   /* half the town is down: halfDownWatch */
  if (night && (S.bossOn != null || hwOn() || nowD() < (S.calmUntil || 0))) return;   /* 3D.68: no fresh zombies while the boss lives, nor after it falls */
  const SP = window.ZH_SPAWN || {};   /* study knobs (tools/balance/respawn_study.py); the game itself never sets these */
  if (night && !SP.old && S.nightCap) {   /* 3D.70: a fixed horde per night, in three waves: the full horde at dusk, then two smaller pushes. Kill them all and the night goes quiet. Days are unchanged. */
    const w = nightWave(), allow = Math.round(S.nightCap * NIGHT_WAVES.slice(0, w + 1).reduce((a, b) => a + b, 0));
    if (w !== S.waveN) { S.waveN = w; if (w > 0 && S.nightSpawned >= Math.round(S.nightCap * NIGHT_WAVES[0])) { note('important', `🧟 WAVE ${w + 1} OF ${NIGHT_WAVES.length}`, { log: 'More of them are coming out of the dark.' }); SFX('alarm'); } }
    if ((S.nightSpawned || 0) >= allow) { S.spawnClock++; return; } }
  if (night && SP.budget && (S.nightSpawned || 0) >= SP.budget * Math.max(1, S.nightCap || 1)) return;   /* study: a fixed pool per night */
  if (night && SP.wave && S.hour % SP.wave !== 0 && activeZ() > 0) { S.spawnClock++; return; }   /* study: refill only at the top of every Nth hour */
  S.spawnClock++; const tr = S.terr || 0, hd = hDay(), base = 6 + tr + Math.floor(hd / 2.2);   /* horde ceiling: the threat grows with the days, up to a ceiling set by the town's rank */   /* 3D.71 skill study: the horde grows with the days, not with town upgrades (upgrading used to make staying small the safest play) */
  const desired = Math.round((night ? Math.min(Math.round(base * 1.35), 14 + 2 * tr, 6 + hd) * nightK() : Math.max(3, Math.min(Math.round(base * .65 * ((window.ZH_BAL || {}).day || 1)), 9 + 2 * tr, 2 + hd))) * (graceOn() ? .75 : 1) * DF().count), gap = (110 - Math.min(50, threatNow() * 6)) * (night ? .5 * (SP.gap || 1) : 1.6); if (night) S.nightCap = desired;
  if (!leftBoss() && activeZ() < desired - (S.bossOn != null || S.vanguard || (hwToday() && S.hour >= 18) || (S.day === S.nextBoss && S.hour >= 18) || (S.crisis && S.crisis.k === 'tide' && S.day === S.crisis.night && S.hour >= 18) || (S.finale && S.finale.night && (S.hour >= 20 || S.hour < 6)) ? mobCap() : 0) && S.spawnClock > gap) { if (!night && roamOn()) S.spawnTot = (S.spawnTot || 0) + roamGroup(desired - activeZ()) - 1; else spawn(); S.spawnClock = 0; S.spawnTot = (S.spawnTot || 0) + 1; if (night) S.nightSpawned = (S.nightSpawned || 0) + 1; }   /* 3D.199: the night's usual crowd makes room for the boss's horde, as 3D.68 had it: with the horde capped, the cap is the whole crowd */
  /* 3D.296 bug A12 (owner, 19 Nov: zombies stay until killed): by day the surplus no longer quietly disappears (V2.18 removed one now and then when nobody was within 4 tiles) */
}
/* ---------------- 3D.310 the daytime threat, part 1: roaming groups (vision, 16 Nov: "by day, small groups roam outside the walls and
   threaten anyone working or travelling there"). From day 2 and the first goal on, the daytime zombies come as groups of 2 to 4 that wander
   from wood to wreck outside the walls for a few game hours, then move on (since 23 Dec they walk to the fence instead: 10k-fence.js). They chase people only outside the town, give up at its edge,
   never bash a building or a wall, and any still out at dusk join the night as ordinary zombies. The first time a group comes near
   someone outside, the player is warned. (Part 2, the warned daytime horde, is its own build.) */
const ROAM = { day: 2, min: 2, max: 4, hours: [3, 5], near: [4, 9], band: 7, warn: 9 };
const roamOn = () => S.day >= ROAM.day && (S.stage || 0) >= 2 && !dhToday();   /* 3D.426: no roamers on a day horde's day */
const inTownW = (w) => Wd.inWallZone(Math.floor(w.x), Math.floor(w.y));
const roamIn = (w) => (fenceOn() ? fenceGap(w) <= 0 : inTownW(w));   /* 10k-fence.js: inside the town's own line */
const roamGap = (x, y) => { const Z = Wd.WALLZONE; return Math.max(Z.x0 - x, x - Z.x1, Z.y0 - y, y - Z.y1, 0); };
let roamTownKey = '', roamTown = null;
function roamAvoid() { const Z = Wd.WALLZONE, k = [Z.x0, Z.y0, Z.x1, Z.y1].join(); if (k !== roamTownKey) { roamTownKey = k; roamTown = new Set(); for (let x = Z.x0; x <= Z.x1; x++) for (let y = Z.y0; y <= Z.y1; y++) roamTown.add(x + ',' + y); } return roamTown; }
function roamSpot(from) {   /* a walkable spot outside the walls, near a tree, rock or wreck when one is close, ROAM.near tiles from where the group is */
  const ok = (x, y) => Wd.inMap(x, y) && !Wd.inWallZone(x, y) && roamGap(x, y) <= ROAM.band && Wd.walkable(world, x, y, true) && !Wd.buildingAt(world, x, y);
  const f = from ? tileOf(from) : null, inR = (x, y) => !f || (Math.hypot(x - f.x, y - f.y) >= ROAM.near[0] && Math.hypot(x - f.x, y - f.y) <= ROAM.near[1]);
  const nodes = nodeList().filter((n) => !Wd.inWallZone(n.x, n.y) && roamGap(n.x, n.y) <= ROAM.band && inR(n.x, n.y));
  for (let k = 0; k < 40; k++) { let x, y;
    if (nodes.length && rnd() < .6) { const n = nodes[Math.floor(rnd() * nodes.length)]; x = n.x + Math.round((rnd() - .5) * 2); y = n.y + Math.round((rnd() - .5) * 2); }
    else if (f) { const a = rnd() * 6.283, r = ROAM.near[0] + rnd() * (ROAM.near[1] - ROAM.near[0]); x = Math.round(f.x + Math.cos(a) * r); y = Math.round(f.y + Math.sin(a) * r); }
    else { const Z = Wd.WALLZONE; x = Z.x0 - ROAM.band + Math.floor(rnd() * (Z.x1 - Z.x0 + 1 + 2 * ROAM.band)); y = Z.y0 - ROAM.band + Math.floor(rnd() * (Z.y1 - Z.y0 + 1 + 2 * ROAM.band)); }
    if (ok(x, y)) return tc(x, y); }
  return null;
}
function roamGroup(room) {   /* one group at one point on the map's edge; returns how many came (none until there is room for a group) */
  if (room < ROAM.min) return 0;
  const n = Math.max(1, Math.min(room, ROAM.min + Math.floor(rnd() * (ROAM.max - ROAM.min + 1)))), a = spawnPoint(), pk = (S.roamN = (S.roamN || 0) + 1);
  const until = nowD() + (ROAM.hours[0] + rnd() * (ROAM.hours[1] - ROAM.hours[0])) / 24, to = roamSpot(tc(a[0], a[1])) || roamSpot(null);
  for (let i = 0; i < n; i++) { spawn(Math.max(0, Math.min(COLS - 1, a[0] + (rnd() - .5) * 2)), Math.max(0, Math.min(ROWS - 1, a[1] + (rnd() - .5) * 2))); const z = S.z[S.z.length - 1]; z.siege = false; z.roam = { pk, until, to: to && { x: to.x + (rnd() - .5) * 1.2, y: to.y + (rnd() - .5) * 1.2 } }; }
  return n;
}
const roamPack = (pk) => S.z.filter((q) => q.hp > 0 && q.roam && q.roam.pk === pk);
function roamNext(pk, from) { const to = roamSpot(from); for (const q of roamPack(pk)) { q.roam.to = to && { x: to.x + (rnd() - .5) * 1.2, y: to.y + (rnd() - .5) * 1.2 }; q.roam.idle = 0; q.path = null; } }
function roamWarn(z) {   /* once a group: the player is told where it is */
  const P = roamPack(z.roam.pk); if (P.some((q) => q.roam.warned)) return; for (const q of P) q.roam.warned = true;
  const c = townCentre(), dx = z.w.x - c.x, dy = z.w.y - c.y, side = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
  note('important', `🧟 ${P.length} roamer${P.length > 1 ? 's' : ''} from the ${side} · Coming to the fence`, { log: `${P.length > 1 ? P.length + ' zombies are' : 'A zombie is'} coming to the fence from the ${side}. Anyone working out there can get chased; the fighters deal with ${P.length > 1 ? 'them' : 'it'} at the fence. Roamers don't try the walls by day.` });
}
function roamStep(z, d) {   /* true = handled this tick */
  const R = z.roam;
  if (nowD() >= (fenceOn() && R.until ? 1e9 : R.until) && !['zattack', 'zrecover'].includes(z.mode)) { const p = spawnPoint(); z.roam = null; z.mode = 'zleave'; z.retreat = false; z.target = null; z.path = null; z.leaveTo = p ? tc(p[0], p[1]) : { ...z.w }; return true; }
  if (z.mode === 'zchase') {   /* chase only outside the town: someone who reaches it, or gets indoors, is let go */
    const t = z.target; if (!t || t.hp <= 0 || !t.w || insideBuilding(t) || ['down', 'hospital', 'away'].includes(t.mode) || roamIn(t.w) || roamIn(z.w)) { z.target = null; z.mode = 'idle'; z.path = null; z.stateTicks = 40; return true; }
    return false; }
  if (z.mode === 'zattack' || z.mode === 'zrecover' || z.mode === 'zleave' || z.mode === 'appear') return false;
  if (z.mode !== 'idle') { z.mode = 'idle'; z.path = null; z.bldT = null; z.wallT = null; }   /* never marches, bashes or breaks walls by day */
  let best = null, bd = d.aggro, seen = false;
  const zx = z.w.x, zy = z.w.y, T = Math.max(ROAM.warn, bd);   /* speed study: a survivor T or more away on one axis is neither seen (warn) nor nearer than aggro, so the (pure) checks are skipped for them */
  for (const s of S.sv) { if (s.hp <= 0 || !s.w) continue; { const ex = s.w.x - zx, ey = s.w.y - zy; if (!(ex < T && ex > -T && ey < T && ey > -T)) continue; } if (s.mode === 'down' || s.mode === 'hospital' || s.mode === 'away' || insideBuilding(s) || boxHid(s) || roamIn(s.w)) continue; const dd = dist(s.w, z.w); if (dd < ROAM.warn) seen = true; if (dd < bd) { bd = dd; best = s; } }
  if (seen && !R.warned) roamWarn(z);
  if (best && !roamIn(z.w)) { z.target = best; z.mode = 'zchase'; z.path = null; alertPack(z, best); SFX('groan'); return true; }
  if (fenceOn()) { if (!R.fence || R.fenceT < tick) { R.fence = fenceSpot(z); R.fenceT = tick + 900; z.path = null; } R.to = R.fence; if (!R.to || dist(z.w, R.to) <= 1) { z.moving = false; const c = townCentre(); z.faceW = c; return true; } }   /* 10k-fence.js: to the fence, and it stays there */
  if (roamIn(z.w) && (!R.to || roamIn(R.to))) R.to = roamSpot(null);   /* somehow inside (a chase ended there): walk back out */
  if (!R.to) { roamNext(R.pk, z.w); if (!R.to) { z.moving = false; return true; } }
  if (dist(z.w, R.to) > 1) {
    const gt = tileOf(R.to), gk = gt.x + ',' + gt.y;
    if (z.pathGoal !== gk || z.pathVer !== world.ver || !z.path) { const p = Wd.findPath(world, tileOf(z.w), gt, true, 0, fenceOn() ? fenceAvoid() : roamAvoid()); if (!p) { roamNext(R.pk, z.w); return true; } z.path = p.map((q) => tc(q.x, q.y)); z.pathGoal = gk; z.pathVer = world.ver; z.stuck = 0; z.lastD = 1e9; z.nearT = 0; z.arrG = null; }
    if (followPath(z, R.to, fenceOn() ? fencePace(z, d) : d.chase * .35) === 'fail') roamNext(R.pk, z.w);
  } else { z.moving = false; R.idle = (R.idle || 0) + 1; if (R.idle > 500 + ((z.phase | 0) % 7) * 60) roamNext(R.pk, z.w); }   /* lingers a while, then the group moves on together */
  return true;
}
/* ---------------- V2.13 raiders: humans who dodge zombies, slip in through the gate, steal, fight, and run ---------------- */
const RAID_TARGETS = ['storage', 'canteen', 'farm', 'field', 'water', 'well', 'armory', 'workshop', 'house'];
function spawnRaid(fk = 'toll', leader = false, foot = false) {   /* foot: no truck (20c-faction-trucks.js) */
  setTimeout(() => barkSomeone('raiders', {}, { pri: 2 }), 600); if (!facOk('toll') && fk === 'toll' && !leader) fk = 'drifters';
  const n = Math.min(7, 3 + (S.terr || 0) + Math.floor(hDay() / 5) + (leader ? 2 : 0)) + (leader ? 3 : 0),   /* 3D.144 owner: a leader is not bigger than his people; he always has a knot of them round him */ a = rnd() < .6 ? hwyEnd() : spawnPoint();   /* 3D.101: raiders mostly ride in on the highway */   /* 3D.71: raids grow with the days, not town upgrades */
  for (let i = 0; i < n; i++) { const d = zombieTypes.raider; S.z.push({ type: 'raider', human: true, fk, w: tc(a[0] + (i % 2) * .4, a[1] + (i >> 1) * .4), home: tc(a[0], a[1]), pw: 1 + (danger() - 1) * .5, hp: Math.round(d.hp * danger()), max: Math.round(d.hp * danger()), cool: 30, phase: rnd() * 100, mode: 'appear', stateTicks: 30 + i * 20, target: null, path: null, loot: { food: 0, water: 0, mat: 0 }, carried: 0, goalB: null, evadeT: 0 }); rollRaider(S.z[S.z.length - 1], i); S.z[S.z.length - 1].fac = fk; }
  { const R = FAC_RAID[fk]; if (R) for (const z of S.z.slice(-n)) { z.hp = z.max = Math.round(z.max * R.hp * fhWeak(fk)); z.pw = (z.pw || 1) * (R.pw || 1) * fhWeak(fk); z.plate = true; } }   /* 3D.137/138 each faction's people fight differently */
  if (leader) { const L = S.z[S.z.length - 1]; L.kind = 'brute'; L.leader = true; L.name = (FAC_RAID[fk] || {}).lead || 'The Toll Collector'; L.hp = L.max = Math.round(L.max * 3.2); L.pw = (L.pw || 1) * 1.4; for (const q of S.z.slice(-4, -1)) { q.esc = true; q.kind = 'brute'; q.w = { x: L.w.x + (rnd() - .5) * .8, y: L.w.y + (rnd() - .5) * .8 }; q.stateTicks = L.stateTicks; } }   /* 3D.104 */
  for (const z of S.z.slice(-n)) { z.wpn = raiderWeapon(z.kind); z.pw = (z.pw || 1) * raiderHit(z.wpn); }   /* 3D.187 (W33, W55): set last, once the leader and his escort have their kind */
  for (const z of S.z.slice(-n)) z.gp = 1;   /* they slip in through a gate like anybody: since the walls went onto the lines no raider got in on foot */
  if (!foot) ftkRaid(fk, a[1] === Wd.HWY_Y || a[1] === Wd.HWY_Y + 1 ? a : hwyEnd(), S.z.slice(-n)); if (fk === 'foundry') fdArrive(S.z.slice(-n)); if (fk === 'quar') qrArrive(S.z.slice(-n));   /* 20g-foundry-takes.js */
  SFX('alarm'); raidAlert(n, fk); S.alert = 1200;
}
/* V3D.13 raider personalities (Walking Dead style): most raiders are Thieves; some are Brutes who come to hurt people
   and never run, and Firebugs who smash a building and set it alight. See docs/AI_BEHAVIOUR.md. */
const RAIDER_KINDS = {
  thief:   { name: 'Thief',   icon: '🦝', hp: 1,    atk: 1,   flee: .5, steal: true },
  brute:   { name: 'Brute',   icon: '💀', hp: 1.6,  atk: 1.5, flee: 0,  hunt: true },
  firebug: { name: 'Firebug', icon: '🔥', hp: .9,   atk: .9,  flee: .35, burn: true },
};
/* 3D.187 (owner, 16-17 Nov, W33 and W55): in the town each kind of raider carries its own weapon, one step better per era (I to IV).
   It used to be a random one of five, picked when the raider first came on screen. Looks only in this build: how much harder a better
   weapon hits is a balance number (Balance chat). Raids and strongholds away from the town keep their own weapons. */
const RAIDER_WPN = { thief: ['knife', 'cleaver', 'machete', 'katana'], brute: ['nailbat', 'axe', 'spiked', 'sledge'], firebug: ['pipe', 'hatchet', 'crowbar', 'spear'] };   /* 3D.196 (owner, W72): Brute and Firebug reordered so each step is at least as strong as the one before, by the weapons' own attack */
const raiderWeapon = (kind, lvl = S.lvl || 1) => (RAIDER_WPN[kind] || RAIDER_WPN.thief)[Math.max(0, ERAS.indexOf(eraOf(lvl)))];
/* 3D.197 (owner, 17-18 Nov, W57: "follow the weapon type"): a town raider hits as hard as the weapon in its hand. A hit is RAIDER_HIT.base +
   RAIDER_HIT.per x the weapon's own attack (ITEMS[id].atk, the number a survivor gets from it), in place of the flat 7 x the kind's factor.
   Era I: Thief 5.3, Brute 11, Firebug 6.5 (were 7, 10.5, 6.3). Era IV: 14.6, 15.8, 13.1. The danger level, a faction's factor and a leader's factor still multiply it. */
const RAIDER_HIT = { base: 5, per: .2 };   /* 3D.204 (owner, 18 Nov, W57): softened from .3; two of six bot towns lost 9 and 12 people to one raid at .3. Era I: Thief 5.2, Brute 9, Firebug 6. Era IV: 11.4, 12.2, 10.4 */ const raiderHit = (id) => (RAIDER_HIT.base + RAIDER_HIT.per * ((ITEMS[id] || {}).atk || 0)) / zombieTypes.raider.atk;
function rollRaider(z, i) {
  const r = rnd(), k = tollMan(z) ? tollKind(i) : i === 0 && (S.lvl || 1) >= 3 && r < .45 ? 'brute' : r < ((S.lvl || 1) >= 2 ? .22 : 0) ? 'firebug' : r < ((S.lvl || 1) >= 3 ? .34 : 0) ? 'brute' : 'thief'   /* 3D.291: kinds by level (were game day 3, 4 and 6) */, K = RAIDER_KINDS[k];
  z.kind = k; z.hp = z.max = Math.round(z.max * K.hp);   /* 3D.197: the hit no longer comes from the kind (K.atk) but from the weapon: see raiderHit */
}
const RK = (z) => RAIDER_KINDS[z.kind] || RAIDER_KINDS.thief;
function raidTarget(z) { if (tollMan(z) && !RK(z).burn) return tollSpot(z); /* 20e-toll-kings.js */ let best = null, bd = 1e9; for (const b of world.buildings) { if (!RAID_TARGETS.includes(b.type)) continue; const d = dist(z.w, Wd.doorPoint(b)); if (d < bd) { bd = d; best = b; } } return best; }
function rai(z) {
  const d = zombieTypes.raider; if (z.mode === 'idle' || z.mode === 'zmarch') { z.mode = z.carried > 0 ? 'rflee' : 'rsneak'; z.path = null; }
  if (z.shep && hwStep(z)) return;   /* 20i-hollow-night.js */
  if (z.hp < z.max * ftkFlee(z) && z.mode !== 'rflee' && !z.hxC) { z.mode = 'rflee'; z.path = null; z.target = null; }
  if (z.esc && z.mode !== 'rflee') { const L = S.z.find((q) => q.leader && q.hp > 0 && q.fac === z.fac && q !== z); if (!L) z.esc = false; else if (dist(z.w, L.w) > 2.4 && !S.sv.some((q) => q.hp > 0 && q.mode !== 'down' && dist(q.w, z.w) < 1.4)) { const r = followPath(z, L.w, d.chase * 1.2); z.moving = r === 'moving'; z.mode = 'rsneak'; return; } }   /* 3D.144 a bodyguard never strays from the leader */
  if (tollGuard(z) || fdGo(z) || qrGo(z)) return;   /* 20e-toll-kings.js, 20g-foundry-takes.js, 20h-quarantine.js */
  if (RK(z).hunt && z.mode !== 'rflee') {   /* Brute: goes straight for the nearest person and fights to the end */
    let t = null, td = 1e9; for (const s of S.sv) if (s.hp > 0 && !['down', 'hospital', 'away', 'errand'].includes(s.mode) && !insideBuilding(s)) { const dd = dist(s.w, z.w); if (dd < td) { td = dd; t = s; } }
    if (t && td > 4.4) { const r = followPath(z, t.w, d.chase); z.moving = r === 'moving'; z.mode = 'rsneak'; if (r !== 'fail') return; }   /* 3D.144 fix: a chase gives up past 4.8 tiles, so a far-off Brute stood still; now he walks in first */
    else if (t) { z.target = t; z.mode = 'zchase'; z.path = null; return; }
  }
  if (z.hxT && hxPatrol(z)) return; if (z.hxS && hxSeek(z)) return; if (z.hxE && hxEscort(z)) return;   /* 20d-helix-night.js */
  // dodge zombies: step away from any zombie that gets close
  if (z.evadeT > 0) { z.evadeT--; moveSlide(z, z.evadeTo, d.chase * 1.1); return; }
  const zz = (z.gp && RK(z).steal && z.mode !== 'rflee') || (z.ftk && RK(z).steal) || (z.mode === 'rflee' && (z.tk || z.hx || (z.fleeN = (z.fleeN || 0) + 1) > 900)) ? null   /* on the run to or from their truck: they do not turn back for one at the gate (some never got home) */
    : S.z.find((o) => !o.human && o.hp > 0 && o.mode !== 'appear' && dist(o.w, z.w) < 2.2)
    || (z.mode === 'rsneak' && RK(z).steal && !z.gp && S.sv.find((q) => q.hp > 0 && isFighter(q) && !insideBuilding(q) && !['down', 'hospital'].includes(q.mode) && dist(q.w, z.w) < 2.4));   /* sneaking: steer clear of zombies and fighters */
  if (zz) { const dx = z.w.x - zz.w.x, dy = z.w.y - zz.w.y, l = Math.hypot(dx, dy) || 1; z.evadeTo = { x: z.w.x + dx / l * 1.8, y: z.w.y + dy / l * 1.8 }; z.evadeT = 40; z.path = null; return; }
  // fight survivors who come close (or defend the haul)
  let foe = null, fd = z.gp && RK(z).steal && ['rsneak', 'rsteal'].includes(z.mode) ? 0 : z.mode === 'rsneak' && RK(z).steal ? 1.1 : 2.2; for (const s of S.sv) if (s.hp > 0 && !['down', 'hospital'].includes(s.mode) && !insideBuilding(s)) { const dd = dist(s.w, z.w); if (dd < fd) { fd = dd; foe = s; } }
  if (foe && z.mode !== 'rflee') { z.target = foe; z.mode = 'zchase'; z.path = null; return; }
  if (z.mode === 'rsneak') {
    z.sneakT = (z.sneakT || 0) + 1; if (z.sneakT > 4000) { z.mode = 'rflee'; z.path = null; return; }   /* gives up after ~4 game hours */
    if (!z.goalB || !world.buildings.includes(z.goalB) || (z.goalB.burnt && tollMan(z))) z.goalB = raidTarget(z); if (!z.goalB) { z.mode = 'rflee'; return; }
    const r = followPath(z, Wd.doorPoint(z.goalB), d.chase * ftkRun(z)); if (r === 'fail' && ftkRetry(z)) return; if (r === 'arrived') { z.mode = RK(z).burn ? 'rsmash' : 'rsteal'; z.stateTicks = RK(z).burn ? 260 : 0; z.path = null; if (RK(z).burn) { floats.push({ w: { ...z.w }, t: '🔥 ARSON!', col: '#ff9a5a', a: 80 }); note('critical', `A Firebug is smashing the ${DEFS[z.goalB.type].name}!`, { key: 'arson' + z.goalB.x + ',' + z.goalB.y, icon: '🔥', at: { ...z.w }, live: () => z.hp > 0 && z.mode === 'rsmash', threats: true }); } } else if (r === 'fail') { if (tollLost(z)) return; z.goalB = null; z.mode = 'rflee'; } return;
  }
  if (z.mode === 'rsmash') {   /* Firebug: bangs on the building for a few seconds (stop them!), then sets it on fire and runs */
    z.moving = false; if (z.stateTicks > 0) z.stateTicks--; const b = z.goalB; if (!b || !world.buildings.includes(b)) { z.mode = 'rflee'; return; }
    if (z.stateTicks % 40 === 0) { b.hit = 10; hitBuilding3(b, 4 + (z.pw || 1) * 2, 'a raider'); if (b.burnt) { z.mode = 'rflee'; z.path = null; return; } }
    if (z.stateTicks <= 0) { startFire(b, 40, 'A raider set it alight'); z.mode = 'rflee'; z.path = null; } return;
  }
  if (z.mode === 'rsteal' && z.pg) { z.moving = false; return; }   /* Penhallow's guards never steal (audit, 31 Dec) */
  if (z.mode === 'rsteal') {
    if (tollMan(z)) { tollGrab(z); return; }   /* 20e-toll-kings.js */
    z.moving = false; if (z.stateTicks > 0) { z.stateTicks--; return; } z.stateTicks = z.ftk ? 90 : 70;   /* 24 Dec: nothing counted this down, so a Thief took one thing and stood there for good, and a Firebug never lit anything */
    const k = ['food', 'water', 'mat'].filter((q) => S[q] >= 1).sort(() => rnd() - .5)[0];
    const g = k ? Math.max(1, Math.min(z.ftk ? ftkGrab() : 1, Math.floor(S[k] * .08))) : 0; z.grabs = z.grabs || 0; if (k && z.grabs < (z.ftk ? 2 : 4)) { S[k] -= g; z.loot[k] += g; z.carried += g; z.grabs++; floats.push({ w: { ...z.w }, t: `−${g} ` + SHORT_ICON[k] + ' stolen', col: '#ff8a7a', a: 70 }); }
    if (!k || z.grabs >= (z.ftk ? 2 : 4)) { z.mode = 'rflee'; z.path = null; } return;
  }
  if (z.mode === 'rflee') {
    const r = followPath(z, z.home, d.chase * (z.hx && !z.hxC ? 1.4 : 1.1) * ftkRun(z) * tollRun(z)); if (r === 'fail' && ftkRetry(z)) return;
    if ((r === 'arrived' || r === 'fail' || dist(z.w, z.home) < .6) && ftkHome(z)) return;
    if (r === 'arrived' || r === 'fail' || dist(z.w, z.home) < .6) { if (z.carried) note('important', `A raider escaped with ${['food', 'water', 'mat'].filter((q) => z.loot[q]).map((q) => z.loot[q] + ' ' + (q === 'mat' ? 'scrap' : q)).join(', ')}.`); qrLost(z.guns); z.hp = 0; z.escaped = true; }
  }
}
function raiderDown(z) {   /* a beaten raider drops what they carried */
  if (!z.human || z.escaped || z.beaten) return; z.beaten = true; z.part = 0; qrDrop(z); if (z.hx && S.hx) S.hx.k = (S.hx.k || 0) + 1; if (z.leader && !z.leaderDone && !z.pg) {   /* Penhallow's captain is no faction's leader (audit, 31 Dec) */ z.leaderDone = true; const fk0 = FACTIONS[z.fac] ? z.fac : 'toll', F = fac(fk0); F.goneUntil = S.day + 60; { const fk = Object.keys(S.fac || {}).find((q) => S.fac[q] === F) || 'toll', t0 = facTier(fk); F.beaten = (F.beaten || 0) + 1; facTierUp(fk, t0); }   /* 3D.147 gear tier */ F.war = false; for (const q of S.z) if (q.human && q.hp > 0 && q.fac === fk0) { q.mode = 'rflee'; } oweIn('banner', ['faction', `${z.name || 'Their leader'} fell at your gate. ${FACTIONS[fk0].name} scatter${fk0 === 'toll' ? '' : 's'}.`], 500); } S.raiderKills = (S.raiderKills || 0) + 1; if (tollMan(z) && z.loot) tollBack(z.loot.mat); for (const k of ['food', 'water', 'mat']) if (z.loot && z.loot[k]) { S[k] += z.loot[k]; floats.push({ w: { ...z.w }, t: '+' + z.loot[k] + ' ' + SHORT_ICON[k], col: '#9fe58a', a: 80 }); }
}
/* ---------------- V2.13 boss: every 3rd night a boss leads a mob against the town ---------------- */
/* 3D.199 (owner, 17-18 Nov, W54): the big horde. A boss night used to bring no more zombies than any other night (the boss's mob was 4 to 13,
   and the night's usual crowd made room for it). Now the mob is BIG_HORDE.mult times that, so a boss night is about three times an ordinary
   night (target: about 60 zombies in era 1, 120 in era 2, 240 in era 3; 08-BALANCE.md). It is a big WEAK crowd (owner, 18 Nov: same number,
   much weaker): mob zombies have BIG_HORDE.hp of the usual health and hit with BIG_HORDE.hit of the usual force. BIG_HORDE.first of them
   arrive with the boss; the rest follow one every BIG_HORDE.gap ticks while the boss lives, but only while fewer than BIG_HORDE.cap[era]
   mob zombies are standing, so the crowd is replaced as it falls instead of piling up. They stop coming when the boss falls or the sun rises.
   (The first cut, 60% health, full hit, no cap, killed 6 to 12 people in one night in the bot's towns: tools/balance/shelved/.) */
const BIG_HORDE = { mult: 4, hp: .33, hp1: .5, hit: .5, first: .4, gap: 150, cap: [30, 45, 60, 60] };
/* 3D.616 (early-game balance; tested on 3D.611, 22 Dec): at levels 3 to 5 a horde zombie has hp1 of the usual health (50%, was 33%). With the bigger hordes alone a level 3 town's boss night barely changed; with this a normal player's town has about half again as many people knocked down on a boss night, and ordinary nights stay calm (83% with nobody down). */
const mobCap = () => BIG_HORDE.cap[Math.min(3, Math.floor(((S.lvl || 1) - 1) / 5))];
/* 3D.261 (rule 3 of 13-LONG-GAME; targets in 08-BALANCE, section 3): the big horde's size follows the town's level, toward about 60 / 120 / 240
   zombies on a boss night by era (the night's own crowd adds a few). Before, it came from the survivors' levels, the territory and the day
   strength, and the usual boss night was half the size wanted in eras 1 and 2 and a third in era 3. The first group is never more than may
   stand at once, and the rest come faster when there are many, so that a big horde has arrived within about 4.5 game hours. */
const MOB_LVL = [0, 16, 24, 56, 64, 64, 64, 76, 88, 100, 112, 150, 170, 190, 210, 230, 240, 240, 240, 240, 240];
/* 3D.616 (early-game balance, 20 Dec, tools/balance/early_dec20; owner, 22 Dec: "Start and make it go live"): levels 3 to 5 bring 56, 64 and 64 (were 32, 40, 48; level 6 has 64 too). With the crowd fix of 3D.615 on, 48 and 56 still left a level 3 boss night at about 0.4 people knocked down. Level 3 was too easy: a level 3 town lost nobody, even with the player doing nothing. */
/* the first boss night of a town (24 Dec; owner: "The first boss night was tough"): it was meant to be a small one (3D.299: at most 24 zombies, the gentle boss), but most towns are level 3 by day 4
   and 3D.616 gave level 3 a horde of 56 and the full-strength boss. Now it is at most a level 2 boss night (24 zombies, the gentler boss); from the second one on it is the level's own. Studies can set ZH_BAL.first = 0. */
const bossLvl = () => (((window.ZH_BAL || {}).first ?? 1) && (S.bossDay == null ? (S.lvl || 1) <= 5 : S.day - S.firstBoss <= 1) ? Math.min(2, S.lvl || 1) : S.lvl || 1);
const bossMob = () => MOB_LVL[Math.max(1, Math.min(MOB_LVL.length - 1, bossLvl()))];
const mobGap = () => Math.max(20, Math.min(BIG_HORDE.gap, Math.floor(4500 / Math.max(1, S.mobLeft0 || 1))));
function mobZombie(a) { spawn(Math.max(0, Math.min(COLS - 1, a[0] + (rnd() - .5) * 3)), Math.max(0, Math.min(ROWS - 1, a[1] + (rnd() - .5) * 3))); const z = S.z[S.z.length - 1]; z.siege = true; z.mob = true; z.horde = true; z.hp = z.max = Math.max(1, Math.round(z.max * (bossLvl() >= 3 && bossLvl() <= 5 ? BIG_HORDE.hp1 : BIG_HORDE.hp))); z.pw = (z.pw || 1) * BIG_HORDE.hit; return z; }
/* 3D.269 (owner, 21 Nov, W201 "a"): on the level's boss night the horde arrives first and the boss last (a boss who led died while most of his horde still waited
   outside, 08-BALANCE, section 12). Since 25 Dec he waits on the road, sends them in and comes himself later: 10n-boss-night.js.
   A boss that is not the level's boss night (a crisis, a faction's boss, the last stand) still arrives with its group, as before. */
function bossLater() { S.nextBoss++; const c = S.crisis; if (c && c.night && S.nextBoss >= c.night - 1 && S.nextBoss <= c.night) S.nextBoss = c.night + 2; }   /* a boss night that waits a day never lands on a crisis night or the day before it */
function hordeStart() {
  if (S.nem && S.nem.prep) S.nem.prep.traps = nemTraps() >= NEM.traps ? 1 : 0;   /* counted now: its horde walks over them before it comes itself */
  if (S.bossDay == null && (S.lvl || 1) <= 5) S.firstBoss = S.day; S.bn = deedMark();
  const side = bcSide(), col = bcStart(side), a = col || dhPoint(side), mob = bossMob(), first = Math.max(1, Math.min(mobCap() - activeZ(), Math.round(mob * BIG_HORDE.first)));   /* W307 step 1: from the named side, as one packed column (10f-boss-column.js) */   /* Balance chat, 5 Dec (fix C): the first group counts who already stands, as every later one has since 3D.274 (boss nights stood 70 to 76 at level 11 and up) */ S.mobAt = [a[0], a[1]]; if (col) bcQueue(first); else for (let i = 0; i < first; i++) mobZombie(a);
  S.vanguard = { mob, left: mob - first }; S.mobLeft0 = mob - first; S.mobLeft = 0; const z = bnWait(S.vanguard); lureFire(); SFX('boss'); banner('☠ THE HORDE IS HERE');
  note('critical', `Horde on the ${bcSideName[side]} road. ${bnName(z)} drives it.`, { key: 'boss', icon: '☠', log: `A horde comes at the Haven from the ${bcSideName[side]}. ${bnName(z)} is driving it.`, threats: true, at: () => (z.hp > 0 ? z.w : null), live: () => !!S.vanguard }); S.alert = 2400;
}
/* 3D.291 (overnight branch; owner, 21 Nov, W176: zombies grow with the level, never with the count of game days): the last danger numbers
   that followed the game day now follow the level. The boss's gentler start (a 40% weaker boss with a 25% softer hit) was for game days
   1 to 14, now levels 1 to 5 (era 1); the first boss is always the Mutant up to level 2 (was day 4); raider kinds come by level (the Firebug
   from level 2, the Brute from level 3; were days 3, 4 and 6); the spawn speed's "threat" (set to day / 4 at each rank-up, so it kept the day
   count of that moment) is now a quarter of the level's day strength (hDay). Story timing (when factions are met, raids from day 4) is unchanged. */
const ERA1_EARLY = (upTo) => bossLvl() <= upTo;
const threatNow = () => Math.floor(hDay() / 4);
function bossBody(force, lead) {   /* the boss himself, at S.mobAt for a boss night's own (lead), and what he is called tonight */
  const a = lead && S.mobAt ? S.mobAt : spawnPoint(), tr = S.terr || 0, ks = Object.keys(BOSS_KINDS).filter((k) => k !== S.lastBoss), N = nemDue(lead && !force), bk = force || (N ? N.bk : null) || (ERA1_EARLY(2) ? 'mutant' : ks[Math.floor(rnd() * ks.length)]), K = BOSS_KINDS[bk]; if (!force) S.lastBoss = bk;
  const L = avgLevel(), early = ERA1_EARLY(2) ? .6 : 1, bhp = Math.round((300 + 50 * L + 80 * tr) * (1 + .04 * hDay()) * DF().z * early);   /* V3D.13: gentler in the first two weeks */   /* V2.24: scales with the survivors' levels, not the Haven rank */
  /* 3D.616: the boss is gentler only up to level 2 now (was level 5), so level 3's boss night is a real fight */
  const z = { type: 'boss', bk, boss: true, pw: (1.25 + .03 * hDay()) * (ERA1_EARLY(2) ? .75 : 1), w: tc(a[0], a[1]), hp: bhp, max: bhp, cool: 40, phase: 0, dest: null, mode: 'appear', stateTicks: 60, target: null, path: null, siege: true, blocked: 0, goal: null, goalT: 0, wallT: null }; S.z.push(z);
  z.hp = z.max = Math.round(z.hp * K.hp); if (lead) z.lead = 1; if (N) nemDress(z); if (lead && BN.hp[S.lvl] && !ERA1_EARLY(2)) { z.hk = BN.hp[S.lvl]; z.hp = z.max = Math.round(z.max * z.hk); }   /* lead: the boss night's own leader; one that got away comes back (10m-comes-back.js) */
  return { z, a };
}
function bossShow(z, lines, alone) {   /* the card and the alert when a boss is here; lines: a boss night's leader, who has been on the road until now */
  if (lnWaveOn()) return;   /* 28 Dec: on the Loudest Night a boss comes with no card and no alert of its own; the wave marker is the one sign (15e) */
  const K = BOSS_KINDS[z.bk], nm = z.nem ? z.nm : K.name, line = z.nem ? `${z.nm} is back.` : K.line, short = lines || line;
  showEventPopup({ now: 1, stage: { scene: 'boss', boss: z.bk, nem: z.nem || 0, head: 'Boss!' }, short, chips: [...(z.nem ? ['It got away ' + nemTimes(z.nem)] : []), ...(alone ? ['The rest stay back'] : []), lines ? '☠ Kill the leader and the horde breaks' : '☠ A horde follows'], title: nm.toUpperCase() });
  note('critical', lines ? `${lines} Kill ${z.bk === 'bloater' ? 'her' : 'him'} and the horde breaks.` : `${line} A horde follows it.`, { key: 'boss', icon: '☠', log: lines ? `${bnName(z)} has lost patience and walks up to the fence.` : `${line} It leads a horde against the Haven.`, threats: true, at: () => (z.hp > 0 ? z.w : null), live: () => z.hp > 0 && z.mode !== 'zleave', acts: [{ label: () => (S.focusT > tick ? 'Focusing ⚔' : 'Focus the boss ⚔'), ok: () => !(S.focusT > tick), fn: () => focusBoss() }] }); S.alert = 2400;
}
function spawnBoss(force, escort, lead) {   /* a boss who comes with his group at once: a crisis, a faction's boss, the last stand (escort, 3D.261: a third of the level's horde, about what it brought before). The level's own boss night comes through hordeStart (10n-boss-night.js); lead: the same boss without the wait, for checks */
  const { z, a } = bossBody(force, lead);
  const mob = lead ? lead.mob : escort ? Math.round(bossMob() / 3) : bossMob(), first = lead ? 0 : Math.max(0, Math.min(mobCap() - activeZ(), Math.round(mob * BIG_HORDE.first)));   /* 3D.274: the first group only fills the room left under the limit; the rest stream in */ for (let i = 0; i < first; i++) mobZombie(a); if (lead) S.mobLeft = lead.left; else S.mobLeft = S.mobLeft0 = mob - first; S.mobAt = [a[0], a[1]];   /* 3D.199: the rest follow in monsterGeneration */
  lureFire();   /* 3D.76 */
  S.bossOn = S.bossKills || 0;   /* 3D.68: the boss night is on (no fresh zombies join while it lives) */
  SFX('boss'); bossShow(z);
}
function dawnRetreat() {   /* balance study (Nov 8): the night horde used to stay inside the walls for good. At sunrise it shambles back out of town;
  the ones already locked onto someone finish that fight, then leave (z.dawn). Days are for repairs and recovery. */
  const frac = (window.ZH_BAL || {}).dawn ?? 0;   /* 3D.296 bug A12 (owner, 19 Nov): zombies never walk away, so nobody leaves at dawn; balance studies can still set ZH_BAL.dawn */   /* 3D.219 bug B1: all of the night horde leaves at dawn (3D.80 sent half; the rest stayed in town all day, rounds 2-4). Studies can still set ZH_BAL.dawn */ if (!frac) return 0; let n = 0;
  for (const z of S.z) { if (z.hp <= 0 || z.human || z.boss || z.zoo) continue; if (['zattack', 'zrecover'].includes(z.mode)) { if (frac >= 1) z.dawn = true; continue; } if (rnd() > frac) continue;
    const p = spawnPoint(); if (!p) continue; z.mode = 'zleave'; z.retreat = true; z.siege = false; z.mob = false; z.target = null; z.path = null; z.wallT = null; z.bldT = null; z.leaveTo = tc(p[0], p[1]); n++; }
  if (n >= 3) note('important', `🌅 Dawn: ${n} zombies shamble back out of town.`); return n;
}
/* 3D.245 (owner, 21 Nov, W172): 2 of 10 bot towns lost everyone to raiders by day and a boss night the same evening (docs/project/12-LONG-RUN.md).
   The roaming raiders now keep off a boss day (the whole day: before the boss, while it lives, and the hours after) and the day before it.
   Raids the player provoked (a refused toll, a faction at war) are not held back. */
/* 3D.247 (owner, 21 Nov, W173): a boss night every 3 game days in eras 1 and 2, every 5 from level 11 (a long town saw about 80 boss
   nights and lost 24 to 39 people from level 11 on: docs/project/12-LONG-RUN.md). */
const bossGap = () => ((S.lvl || 1) >= 11 ? 5 : 3);
/* 3D.298 (A12 tuning, owner 22 Nov: "Daylight + clear streets"): zombies never walk away now, so a boss night does not start on top of a town
   still full of zombies. At noon of a boss day, if more than half the limit stands (15, 22 or 30 by era), the boss night waits a day, at most
   twice in a row, then it comes anyway. The ordinary night crowd already counts the zombies still standing (the spawner fills only up to the
   night's number). */
const leftBoss = () => S.bossOn == null && S.z.some((z) => z.type === 'boss' && !z.human && z.hp > 0);   /* A12 tuning 3 */
const BOSS_WAIT_MAX = 2, streetsFull = () => activeZ() > mobCap() / 2 || townHurt();
/* 3D.300 (A12 tuning): the boss night also waits while the town is badly hurt: the people standing average under 60% health (the level 14
   bot town went into a boss night at 37% after a day of leftovers and lost 11 people). Same wait, at most twice in a row. */
const HURT_LINE = .6, townHurt = () => { const up = S.sv.filter((q) => q.hp > 0 && q.mode !== 'away'); return up.length > 0 && up.reduce((a, q) => a + q.hp / q.max, 0) / up.length < HURT_LINE; };
const bossTonight = () => S.day === S.nextBoss || S.bossDay === S.day || S.bossOn != null || !!S.vanguard;   /* a story boss (Helix's Stalker, the Hollow's Alpha) waits a day, so there are never two */
const bossNear = () => S.day === S.nextBoss || S.day === S.nextBoss - 1 || S.bossDay === S.day || S.bossOn != null || !!S.vanguard;
/* 3D.292 (overnight branch; owner, 21 Nov, W176, rule 3 of 13-LONG-GAME: "a breather after a bad night"): when a night costs a life, or
   everyone went down and the neighbours had to come, the next two nights are a breather: the night's crowd is a quarter smaller, the boss
   night and raiders wait (the same quiet as the mourning of V2.24, graceOn), and the weekly crisis waits too. The night is watched from
   20:00 to 06:00. */
/* 24 Dec (levels from renown and deeds): a breather while there is still a town to save. Fast towns at levels 12 to 14 died when the rescuers went down one by one
   over a day and more kept coming; the breather above only comes after the deaths. Now, when half the people at home are down or badly hurt, no new zombie or raider
   comes for a game day, the raiders in town run, and the boss night, the day horde and raids wait 1.5 days (graceOn). At most once in 3 game days, never in the last stand.
   The zombies already here stay (they never walk away, 19 Nov). Eight fast towns, 15 days each: 0 died out and 13 people were lost, against 2 and 41 (08-BALANCE.md). */
const HALF_DOWN = { min: 4, hurt: .3, quiet: 1, wait: 1.5, gap: 3 };
const quietOn = () => (S.quietUntil || 0) > nowD();
const halfHurt = () => { const P = S.sv.concat(trkRide()), n = P.filter((q) => ['down', 'hospital'].includes(q.mode) || q.hp < q.max * HALF_DOWN.hurt).length; return n * 2 >= P.length ? n : 0; };   /* how many are down or badly hurt, once that is half of those at home */
function halfDownWatch() {   /* every game hour */
  if ((S.lvl || 1) >= BN.flood && !S.vanguard && (S.mobLeft || 0) > 0 && (bnBoss() || {}).come && halfHurt()) S.mobLeft = 0;   /* 27 Dec: those who would have followed a boss in stay away, also when the breather below came too lately to come again */
  if (S.finale || S.sv.length + trkRide().length < HALF_DOWN.min || nowD() < (S.halfDownAt || 0)) return false;
  const n = halfHurt(); if (!n) return false;
  S.halfDownAt = nowD() + HALF_DOWN.gap; S.quietUntil = nowD() + HALF_DOWN.quiet; S.graceUntil = Math.max(S.graceUntil || 0, nowD() + HALF_DOWN.wait); S.breathers = (S.breathers || 0) + 1;
  for (const z of S.z) if (z.human && z.hp > 0 && !z.leader && !z.esc) { z.mode = 'rflee'; z.target = null; z.path = null; } ftkTurn();
  const on = S.vanguard || hwOn() || (S.mobLeft || 0) > 0 || (S.dh && S.dh.came && !S.dh.over && S.dh.left > 0) || crisisNight();   /* a horde already on the road is not turned back */
  note('important', '🌄 HALF THE TOWN IS DOWN', { log: `${n} of ${S.sv.length} people are down or badly hurt. ${on ? 'After this horde, no' : 'No'} more zombies or raiders come for a day. Get them back on their feet.` }); return true;
}
function breatherWatch() {
  halfDownWatch();
  if (S.hour === 20) S.nightWatch = { f: (S.fallen || []).length, auto: (S.help || {}).auto || 0 };
  else if (S.hour === 6 && S.nightWatch) { const w = S.nightWatch; S.nightWatch = null; const died = (S.fallen || []).length - w.f, overrun = ((S.help || {}).auto || 0) !== w.auto;
    if (died > 0 || overrun) { S.graceUntil = Math.max(S.graceUntil || 0, S.day + 2 + 6 / 24); S.breathers = (S.breathers || 0) + 1;
      note('important', '🌄 A BREATHER', { log: `After last night (${died ? died + (died > 1 ? ' people lost' : ' person lost') : 'everyone went down'}), the dead hang back: the next two nights are quieter, with no boss night and no raiders. Rebuild while you can.` }); } }
}
/* 3D.298 (overnight, W183 first-30-minute fix 4): the first sitting (levels 1 and 2) has no roaming raiders. Raids also still wait for game day 4. */
const FIRST_RAID_LVL = 3, raidsOpen = () => (S.lvl || 1) >= FIRST_RAID_LVL;
function eventSchedule() {   /* called every game hour */
  const now = S.day + S.hour / 24; breatherWatch(); finaleHour(); crisisHour(); comebackConvoy(); dayHordeHour();   /* 3D.426 */
  if (!fac('toll').met && facOk('toll') && S.hour === 10 && !guest && !S.finale && !quietOn() && (S.day >= 7 || (S.day >= 5 && rnd() < .5))) { S.lastStory = 'toll1'; STORY.toll1.run(); }   /* 3D.173 owner: the Toll Kings find the town by day 5-7 (round 3: first met on day 12-18, nothing to raid) */
  if (S.day >= 4 && now >= S.nextRaid) {   /* 3D.64 balance: raiders from day 4 (was 2) */
  if (!raidsOpen()) S.nextRaid = now + 1 + rnd() * .5;   /* 3D.298 (overnight, W183 fix 4): no raiders before level 3, the first sitting; the first comes within 1.5 days of it */
  else if (graceOn()) S.nextRaid = now + 1; else if (bossNear() || hxToday() || hwToday()) S.nextRaid = Math.floor(now) + (hxToday() || hwToday() ? 1.4 : 1) + rnd() * .4;   /* not in the small hours right after Helix */   /* 3D.245 (owner, 21 Nov, W172): never a raid on a boss day or the day before; the raiders wait for the first free day */
  else { spawnRaid(); S.nextRaid = now + (2 + rnd() * 1.5) * DF().raid; } }
  if (S.day === S.nextBoss && S.hour === 17 && graceOn()) { bossLater();  }
     /* V3D.17: no warning in 3D; the boss card shows when it appears */
  if (S.day === S.nextBoss && S.hour === 12 && !graceOn() && streetsFull() && (S.bossWaits || 0) < BOSS_WAIT_MAX) { bossLater(); S.bossWaits = (S.bossWaits || 0) + 1; note('important', '🧟 THE BIG NIGHT WAITS', { log: townHurt() && activeZ() <= mobCap() / 2 ? 'The town is badly hurt. The boss\'s horde holds back a day: patch people up while you can.' : `${activeZ()} zombies from before still walk the streets. The boss's horde holds back a day: clear the streets while the sun weakens them.` }); }   /* 3D.298 A12 tuning */
  else if (S.day === S.nextBoss && S.hour === 12) S.bossWaits = 0;
  /* 3D.380 (W249): in the phone look the noon warning of a boss night is an emergency alert, said once (W270 rule 3): no radio message and no Field Note card with it */
  if ((S.day === S.nextBoss) && S.hour === 12 && !graceOn() && phoneOn()) { S.intro = S.intro || {}; if (!S.intro['f:boss']) S.intro['f:boss'] = S.day;
    showEventPopup({ title: 'Boss night', alert: { title: 'Boss night · 21:00', line: `${S.nem ? S.nem.nm + ' is back and' : 'A boss'} leads tonight's horde down the ${bcSideName[bcSide()]} road.`, sub: `Patch the ${bcSideName[bcSide()]} fence. Re-arm the traps, heal the hurt.` }, buttons: [{ label: 'Show me', fn: () => showTown('defense') }, { label: 'OK' }] }); } else
  if ((S.day === S.nextBoss) && S.hour === 12 && !graceOn()) radio('dj', rLine('boss'), { key: 'boss', level: 'important', more: `Scouts saw a huge mutant gathering a horde on the ${bcSideName[bcSide()]} road. It will hit the Haven at 21:00.<br><br>Traps on that side will catch the big one too. Patch the ${bcSideName[bcSide()]} fence, re-arm traps, heal up.` });   /* 3D.76: time to prepare */
  if (S.day === S.nextBoss && S.hour === 21) { if (graceOn()) bossLater();   /* half the town went down after 17:00 */ else { hordeStart(); S.bossDay = S.day; S.nextBoss += bossGap(); } }   /* 3D.269: the horde first, its boss behind it */
  incidentRoll();
  if (!S.trader && S.day >= (S.nextTrader || 2) && S.hour === 9) traderArrive();
  if (S.trader && S.hour === 19) traderLeave();
  if (S.hour === 6) dawnRetreat();
  if (S.hour === 6) { const n = activeZ(); if (n >= 8) note('important', `☀ DAWN SWEEP: ${n} ZOMBIES LEFT IN TOWN`, { log: `${n} zombies are still about from the night. In daylight they are slow and weak: the fighters go out after them.` }); }   /* 3D.299 A12 tuning */
  /* A12 tuning 3 (owner, 23 Nov: "Keep tuning"; then "Boss should not lose HP"): while a boss from last night still stands, no new ordinary
     night crowd comes: his leftovers are the night. (A first version also wore him down in daylight; taken out on the owner's word.) */
  if (S.hour === 6 && !lnWaveOn()) { S.bossOn = null; S.vanguard = null; let n = 0;   /* not in the Loudest Night: its dead do not walk off at dawn (audit, 29 Dec) */ for (const z of S.z) if (z.leap && z.leap.heap && !z.mob && !z.horde && z.type !== 'boss') z.dawn = true;   /* on its way over the wall just now: it leaves once it is down */ else if (z.hp > 0 && !z.human && (z.type === 'boss' || z.mob || z.horde || heapInside(z))) { const own = z.type === 'boss' || z.mob || z.horde, p = (z.lead && S.mobAt) || spawnPoint();   /* the boss night's own boss goes back by the road he came */ if (!p) continue; if (z.mode === 'zleave' && z.loot) continue; bnLeft(z); z.hold = null; z.mode = 'zleave'; z.retreat = true; z.siege = false; z.mob = false; z.target = null; z.path = null; z.wallT = null; z.bldT = null; z.leaveTo = tc(p[0], p[1]); if (own) n++; }
    if (n && (hwF() || {}).nightDid === S.day - 1) note('important', '🌅 THE DEAD TURN BACK', { log: 'At first light what is left of the Shepherd\'s horde goes back into the dark.' }); else if (n) note('important', '🌅 THE BOSS FALLS BACK', { log: 'At first light what is left of the boss\'s horde turns back into the dark, and the boss with it if he still stands. Every other zombie stays until it is killed.' }); }   /* A12 (owner, 23 Nov: "Boss leaves at dawn"; "Boss should not lose HP"): a boss still alive at 06:00 walks off with his own horde, at full health, and what is left of a boss's horde walks off even when he fell (z.horde); so does a zombie that climbed in over a pile; every other zombie stays until killed */
}
function alertPack(z, target) {   /* V2.12: zombies near one that spots a survivor join the chase */
  for (const o of S.z) if (o !== z && o.hp > 0 && o.mode === 'idle' && dist(o.w, z.w) < 2.5 && dist(o.w, target.w) < 6) { o.target = target; o.mode = 'zchase'; o.path = null; o.blocked = 0; }
}
function zSpecial(z) {   /* 3D.32 new-zombie extras */
  if (z.scream > 0) z.scream--;
  if (z.smashCd > 0) z.smashCd--;   /* 3D.87 */
  if (z.type === 'lasher') { if (z.lashCd > 0) z.lashCd--;   /* 3D.80 the drag: the hooked survivor slides toward the Lasher for about half a second */
    const q = z.pulling; if (q) { if (z.hp <= 0 || q.hp <= 0 || !q.w || insideBuilding(q) || ['down', 'hospital', 'away'].includes(q.mode) || --z.pullT <= 0) z.pulling = null;
      else { const dx = z.w.x - q.w.x, dy = z.w.y - q.w.y, l = Math.hypot(dx, dy), st = Math.min(Math.max(0, l - ZREACH * .9), .12); if (st > 0) { q.w.x += dx / l * st; q.w.y += dy / l * st; } } }
    /* 3D.107 owner (8 Nov): the Lasher hooks enemy faction fighters too: pulled in, stuck 4 s, a hard hit */
    if (!z.pulling && !(z.lashCd > 0) && z.hp > 0 && tick % 20 === 0) { let r = null, bd = LASH_R + .6; for (const q of S.z) if (q.human && q.hp > 0 && !q.escaped && !(q.para > 0) && q.mode !== 'appear') { const d = dist(q.w, z.w); if (d > ZREACH && d < bd) { bd = d; r = q; } }
      if (r) { z.pulling = r; z.pullT = 30; z.lashCd = 300; r.para = 240; r.hp -= 14; r.hitT = 9; hitFx.push({ k: 'lash', w: { ...r.w }, zr: z, qr: r, to: { ...r.w }, t0: tick }); floats.push({ w: { ...r.w }, t: '-14', col: '#ff6e62', a: 55 }); if (r.hp <= 0) { S.kills++; raiderDown(r); } else if (rnd() < .5) say('🪝 A Lasher hooked one of the ' + (r.fk === 'toll' ? 'Toll Kings' : 'raiders') + '!'); } } }
  if (z.type === 'alpha' && tick % 30 === 0) for (const q of S.z) if (q !== z && !q.human && q.hp > 0) q.alphaNear = dist(q.w, z.w) < 6;
}
const LASH_PARA = 480;   /* 3D.83 a hooked survivor is paralysed for 8 s */
const isRangedS = (q) => { const w = weaponOf(q); return !!(w && w.ranged); };
function lashPick(z) {   /* the nearest survivor holding a gun, bow or crossbow, in reach, out in the open and not already paralysed */
  let best = null, bd = LASH_R;
  for (const q of S.sv) { if (q.hp <= 0 || !q.w || q.para > 0 || insideBuilding(q) || ['down', 'hospital', 'away'].includes(q.mode) || !isRangedS(q)) continue;
    const d = dist(q.w, z.w); if (d > ZREACH + .4 && d < bd) { bd = d; best = q; } }
  return best; }
function rotBurst(z) {   /* 3D.80 Rotbomb: bursts when it dies. Hurts survivors out in the open, walls, and other zombies within ROT_R */
  z.burst = true; z.fuseT = 0; SFX('rotburst', z.w); hitFx.push({ k: 'burst', w: { ...z.w }, t0: tick });   /* 3D.85 owner: the Rotbomb explodes (the Lasher still draws no effect) */
  let hurt = 0;
  for (const q of S.sv) if (q.hp > 0 && q.w && !insideBuilding(q) && q.mode !== 'away' && dist(q.w, z.w) < ROT_R) { const dmg = gearCap(q, Math.max(1, fairRound(16 * zPw(z) * (1 - dist(q.w, z.w) / ROT_R * .4) * (gearFx(q, 'gas') ? .5 : 1) * gearHurt(q) * (1 - dmgReduce(q))))); q.hp -= dmg; q.hitT = 9; hurt++; floats.push({ w: { ...q.w }, t: '-' + dmg, col: '#b8d65a', a: 55 }); if (rnd() < .5) emote(q, '🤢', 70); }
  for (const wl of allWalls()) if (!wl.broken && dist(wc(wl), z.w) < ROT_R) { wl.hp -= 30; wl.hit = 14; if (wl.hp <= 0) wallBroken(wl); }
  for (const o of S.z) if (o !== z && o.hp > 0 && !o.human && dist(o.w, z.w) < ROT_R) { o.hp -= 25; o.hitT = 9; }
  if (hurt) note('important', `💥 A Rotbomb burst and hurt ${hurt} ${hurt === 1 ? 'survivor' : 'survivors'}.`);
}
function zai(z) { if (z.bark && z.human && --z.bark.f <= 0) z.bark = null;   /* what a raider says: up for a moment, then gone */
  if (z.ab && ftkAboard(z)) return; if (z.leap && (z.mode !== 'zleap' || z.gtF)) { z.leap = null; z.lift = 0; z.air = false; }   /* something else took it out of its jump or its climb (a load, a Nurse, dawn, the truck) */ if (z.gtF) { trkFly(z); return; }   /* 18c-truck.js: in the air */ if (z.burnT > 0) { z.burnT--; if (z.burnT % 60 === 0) { z.hp -= 3; z.hitT = 6; if (z.hp <= 0) { S.kills++; return; } } }   /* 3D.104 molotov fire */ if ((z.slowT > tick || z.slow3) && tick % 3 === 0) return; if (z.stunT > tick) { z.moving = false; return; }   /* a dog has it by the leg */ if (z.fuseT > 0) { z.moving = false; return; }   /* 3D.85 a dying Rotbomb stands and swells */ if (z.hp <= 0 && !z.zoo) return;   /* killed earlier in this tick: it does not land its bite */ if (!z.zoo) zSpecial(z); const px = z.w.x, py = z.w.y; if (z.zoo || z.mode === 'zleap' || !((z.lostT && mtLost(z)) || (GT && trkStep(z)) || bnStep(z) || (z.clk && kitCall(z)) || lureStep(z) || decoyStep(z) || (z.fdW && fdWallStep(z)))) zai0(z); if (!z.human && z.hp > 0) zPushOut(z); if (z.human && z.hp > 0 && z.mode !== 'appear') for (const o of S.z) if (o !== z && o.human && o.hp > 0 && !o.ab) { const dx = z.w.x - o.w.x, dy = z.w.y - o.w.y, l = Math.hypot(dx, dy); if (l < .55) { const ux = l > .01 ? dx / l : Math.cos(z.phase), uy = l > .01 ? dy / l : Math.sin(z.phase); moveSlide(z, { x: z.w.x + ux, y: z.w.y + uy }, .012); break; } }   /* 3D.144 raiders walking together keep a shoulder apart */ if (z.hp > 0 && !z.zoo && z.mode !== 'zleap' && z.mode !== 'zdig' && z.mode !== 'zsurface' && (z.stun > 0 || trapMap().size)) trapStep(z, px, py); }
function zai0(z) {
  if (z.gateOut && z.mode !== 'zleave') { z.gateOut = false; z.dawn = true; }   /* pulled into a fight on its way out: a shut gate is shut to it again; it leaves when the fight is over (z.dawn below) */
  if (z.zoo) { z.moving = false; z.mode = 'zoo'; return; }   /* 3D.32 test page: stand still on display */
  if (z.human && z.para > 0) { z.para--; z.moving = false; return; }   /* 3D.107 hooked by a Lasher */
  if (z.human && z.hp < z.max * ftkFlee(z) && ['zchase', 'zattack', 'zrecover'].includes(z.mode)) { z.mode = 'rflee'; z.target = null; z.path = null; }
  if (z.human && z.mode === 'idle' && RK(z).hunt) { z.mode = 'rsneak'; }   /* brutes skip the idle wander */
  if (z.esc && z.mode === 'zchase') { const L = S.z.find((q) => q.leader && q.hp > 0 && q.fac === z.fac && q !== z); if (L && dist(z.w, L.w) > 4) { z.mode = 'rsneak'; z.target = null; z.path = null; } }   /* 3D.144 a bodyguard breaks off a chase that pulls him away from the leader */
  if (z.human && !['zchase', 'zattack', 'zrecover', 'appear'].includes(z.mode)) return rai(z);
  const d = zDef(z); if (z.cool > 0) z.cool--; if (z.stateTicks > 0) z.stateTicks--;
  if (z.mode === 'appear') { z.moving = false; if (z.stateTicks <= 0) { z.mode = 'idle'; z.stateTicks = 35 + rnd() * 70; } return; }
  if (z.mode === 'zleap') { leapStep(z); return; }   /* 3D.453 the Leaper in the air */
  if (z.mode === 'zperch') { perchStep(z, d); return; }
  if (z.mode === 'zdig') { digStep(z); return; }   /* 3D.540 the Digger under, coming up, brushing off the dirt */
  if (z.mode === 'zsurface') { surfStep(z, d); return; }
  if (z.mode === 'zbrush') { brushStep(z, d); return; }
  if (z.mode === 'zunder') { z.moving = false; return; }
  if (nurseStep(z, d)) return;   /* 3D.548 the Nurse: going to a fallen zombie, getting it back up, taking her own pulse */
  if (z.dawn && !isNight() && !['zattack', 'zrecover', 'zleave'].includes(z.mode)) { const p = spawnPoint(); if (p) { z.dawn = false; z.mode = 'zleave'; z.retreat = true; z.siege = false; z.mob = false; z.target = null; z.path = null; z.wallT = null; z.bldT = null; z.leaveTo = tc(p[0], p[1]); } }   /* 3D.219 bug B1: caught mid-fight at dawn, it finishes that blow and then leaves */
  if (z.mode === 'zleave') {   /* V2.37: bored zombies wander back out of the map in daylight */
    if (!z.retreat) for (const s of S.sv) if (!farOff(s.w, z.w, d.aggro * .7) && s.hp > 0 && !svDH(s.mode) && dist(s.w, z.w) < d.aggro * .7 && !insideBuilding(s)) { z.target = s; z.mode = 'zchase'; z.path = null; z.bored = 0; return; }
    if (z.lead && bnWalkOff(z, d)) return;   /* the boss night's boss is seen all the way out */
    if (z.retreat && !z.gateOut && heapInside(z)) {   /* it climbed in over a pile: at dawn the town lets it out by a gate, on the near side, at a better pace than the others */
      z.gateOut = true; z.path = null; z.pathGoal = null; for (let i = 0; i < 8; i++) { const p = spawnPoint(), t = tc(p[0], p[1]); if (dist(t, z.w) < dist(z.leaveTo, z.w)) z.leaveTo = t; } }
    const r = followPath(z, z.leaveTo, d.chase * (z.gateOut ? 1.6 : z.retreat ? 1 : .6));
    if (r !== 'moving' && z.gateOut && dist(z.w, z.leaveTo) > .8 && ((z.gateTry = (z.gateTry || 0) + 1) < 30 || heapInside(z))) { z.slip = tick + 240;   /* held up in the crowd: it tries again, and for a while nobody pushes it back (zSpreadOut): two going opposite ways blocked each other all day; with no gate to reach it fights on */
      if (!Wd.findPath(world, tileOf(z.w), tileOf(z.leaveTo))) { z.gateOut = false; z.mode = 'zmarch'; z.siege = true; z.retreat = false; z.goalT = 0; z.leaveTo = null; } z.path = null; z.pathGoal = null; return; }
    if (r !== 'moving' || dist(z.w, z.leaveTo) < .8) { z.hp = 0; z.escaped = true; if (z.boss) nemAway(z); } return;
  }
  if (z.roam) { if (isNight() || z.boss) z.roam = null; else if (roamStep(z, d)) return; }   /* 3D.310 the daytime threat: a roaming group outside the walls */
  if ((z.mode === 'zmarch' || z.mode === 'idle') && z.type !== 'boss' && tick % 30 === 0) {   // nothing to chase for a long while in daylight → leave
    const seen = S.sv.some((s) => !farOff(s.w, z.w, d.aggro * 1.6) && s.hp > 0 && !svDH(s.mode) && dist(s.w, z.w) < d.aggro * 1.6 && !insideBuilding(s));
    z.bored = seen ? 0 : (z.bored || 0) + 30;
    /* 3D.296 bug A12 (owner, 19 Nov: zombies never walk away): a zombie that sees nobody for a long while in daylight no longer walks off the map (V2.37); it keeps wandering towards the town */
  }
  if (z.mode === 'idle' && z.siege) { z.mode = 'zmarch'; z.goalT = 0; }
  if (z.mode === 'zmarch') {            // mobs head for the nearest survivor or building; elites aim for the weakest wall segment or the gate
    { const lu = (S.posts || []).length ? postLure(z) : null; if (lu) { if (chApart(z, lu)) { if (!chSmart(z)) { z.prey = lu; z.preyT = tick + CH.look; } } else { z.target = lu; z.mode = 'zchase'; z.path = null; z.blocked = 0; alertPack(z, lu); return; } } }   /* V2.45; 10i-chase: behind a wall it goes to the foot below them */
    let best = null, bd = d.aggro; { const zw = z.w, zx = zw.x, zy = zw.y, SV = S.sv; for (let i = 0; i < SV.length; i++) { const s = SV[i], sw = s.w; if (sw) { const ex = sw.x - zx, ey = sw.y - zy; if (!(ex < bd && ex > -bd && ey < bd && ey > -bd)) continue; }   /* farOff, inlined (nothing moves during the scan) */
      if (s.hp > 0 && !svDH(s.mode)) { const dd = dist(sw, zw); if (dd < bd && !insideBuilding(s) && !boxHid(s)) { bd = dd; best = s; } } } }   /* speed study: only a survivor nearer than aggro is acted on, so the search starts there; the pure checks run only for one that is nearer */
    if (best && bd < d.aggro && chApart(z, best) && !chReach(z, best, bd)) { if (z.prey !== best && !(z.preyT > tick && !chGone(z.prey))) chSee(z, best); best = null; }   /* 10i-chase: a wall between them: along the wall after them (a breaker keeps to its gate) */
    if (best && bd < d.aggro) { z.col = null; z.target = best; z.mode = 'zchase'; z.path = null; z.blocked = 0; alertPack(z, best); SFX('groan'); return; }
    if (z.col && bcStep(z)) return;   /* W307: in the column it keeps its place */
    if (chMarch(z, d)) return;   /* 10i-chase: everyone is behind a wall */
    if (tick % 20 === (z.phase | 0) % 20 && !(z.come && fenceGap(z.w) > BN.meet)) { const b = bashTarget(z, d, true); if (b && startBash(z, b)) return; }   /* V3D.17 */
    if (--z.goalT <= 0) { z.goal = siegeGoal(z); z.goalT = 90; }
    zMarchStep(z, z.goal, d.chase * (z.come ? BN.stride : .8)); return;
  }
  if (z.mode === 'zbash') {   /* V3D.17: pounding on a building */
    const b = z.bldT; if (!b || !world.buildings.includes(b) || b.burnt || !occupied(b)) { z.bldT = null; z.mode = z.siege ? 'zmarch' : 'idle'; z.stateTicks = 30; return; }
    let best = null, bd = d.aggro * .8; for (const s of S.sv) if (!farOff(s.w, z.w, bd) && s.hp > 0 && !['down', 'hospital', 'away', 'errand'].includes(s.mode)) { const dd = dist(s.w, z.w); if (dd < bd && !insideBuilding(s) && !boxHid(s)) { bd = dd; best = s; } }
    if (best) { z.target = best; z.mode = 'zchase'; z.bldT = null; z.path = null; alertPack(z, best); return; }
    if (dist(z.w, z.bpt) > .35) { const r = followPath(z, z.bpt, d.chase); if (r === 'fail') { z.bldT = null; z.mode = 'idle'; z.stateTicks = 60; } return; }
    { const wl = bashWall(tileOf(z.bpt), b); if (wl) { z.bldT = null; z.wallT = wl; z.mode = 'zbreak'; z.stateTicks = 20; z.path = null; z.blocked = 0; return; } }   /* 3D.566: a wall between it and the building: break the wall, not the building through it */
    z.moving = false; z.faceB = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    if (S.sv.every((q) => insideBuilding(q) !== b || q.mode === 'hiding' || q.mode === 'hospital' || q.sleeping)) { if (!z.bashQuiet) z.bashQuiet = tick; if (tick - z.bashQuiet > 1500 + (z.phase | 0) % 600) { z.bashQuiet = 0; z.bldT = null; z.bored = tick + 6000; z.mode = z.siege ? 'zmarch' : 'idle'; z.stateTicks = 60; return; } } else z.bashQuiet = 0;   /* 3D.48: hiders, patients and sleepers keep quiet; after ~25-35 s it gives up */
    if (z.stateTicks <= 0) { hitBuilding3(b, d.atk * .8 * zPw(z) * (z.type === 'brute' ? 2.2 : z.type === 'boss' ? 3.5 : z.type === 'bloated' ? 1.4 : 1), 'a ' + d.name.toLowerCase()); if (['brute', 'alpha', 'boss'].includes(z.type)) impactFx(z, { x: z.w.x + (b.x + b.w / 2 - z.w.x) * .4, y: z.w.y + (b.y + b.h / 2 - z.w.y) * .4 }); if (z.type === 'burnt' && rnd() < .35) startFire(b, 30, 'a burnt zombie'); z.stateTicks = z.type === 'brute' ? 64 : z.type === 'runner' ? 36 : 50; z.punchT = tick; }
    return;
  }
  if (z.mode === 'zbreak') {
    const wl = z.wallT; z.moving = false;
    if (!wl || wl.broken || wl.open || !wallLive(wl)) { z.wallT = null; z.mode = z.siege ? 'zmarch' : 'idle'; z.blocked = 0; z.stateTicks = 20; return; }
    if (leapStart(z, wl)) return;   /* 3D.453 the Leaper clears a Wood Fence or a Gate */
    if (digStart(z, wl)) return;   /* 3D.540 the Digger goes under it */
    if (chLetGo(z)) return;   /* 10i-chase: the person it was after has moved on */
    if (heapFar(z, wl)) return; heapPress(z, wl, d.chase * .35);   /* 10r-body-heap: up onto the dead at the wall */
    if (z.stateTicks <= 0 && !heapQueue(z)) { const dmg = d.atk * zPw(z) * (z.type === 'brute' ? 2.5 : z.type === 'boss' ? 4 : 1); if (wl.type === 'efence' && S.power) { z.hp -= 6; z.hitT = z._zap = 9; wl.zapN = (wl.zapN || 0) + 1; /* the 3D fence flashes at each shock */ zNum(z, null, 6, '⚡', '#9fd8ff', 40); }   /* 3D.104 Electric Fence */ if (wl.spk && !z.human) { const k = Wd.WALL_DEFS.spk.dmg; z.hp -= k; z.hitT = 9; S.trapHits = (S.trapHits || 0) + 1; if (z.hp <= 0) { S.kills++; S.trapKills = (S.trapKills || 0) + 1; } zNum(z, null, k, '', '#ffcf6a', 40); }   /* Wall Spikes: every blow on the wall costs the zombie */ const dmg2 = townHyb('fortifier') ? dmg * .8 : dmg; wl.hp -= dmg2 - dmg; wl.hp -= dmg; wl.hit = 14; edgeNum(wl, dmg2); SFX(wallSfx(wl), z.w); if (wl.type === 'efence' && S.power) SFX('fence_zap', z.w); else if (wl.spk && !z.human) SFX('trap_spikes', z.w); z.stateTicks = z.type === 'brute' ? 60 : z.type === 'runner' ? 34 : 46;
      if (wl.hp <= 0) wallBroken(wl); }
    if (z.off) return;   /* on his way out he breaks through whoever stands by */
    let best = null, bd = 1.1; for (const s of S.sv) if (!farOff(s.w, z.w, bd) && s.hp > 0 && !svDH(s.mode)) {   /* 3D.566: someone just across the wall it is breaking is not a reason to stop */ const dd = dist(s.w, z.w); if (dd < bd && !insideBuilding(s) && !boxHid(s) && !wallSplit(z.w, s.w)) { bd = dd; best = s; } }
    if (best) { z.target = best; z.mode = 'zchase'; z.wallT = null; z.path = null; } return;
  }
  if (z.mode === 'idle') {
    const come = fenceCome(z, d);   /* 10k-fence.js: out past the fence it walks to it */
    if (come) z.stateTicks = 60; else if (!z.dest || z.stateTicks <= 0) {   /* V2.33: wandering, but slowly drifting toward the town */
      const c = townCentre(), dx = c.x - z.w.x, dy = c.y - z.w.y, l = Math.hypot(dx, dy) || 1, pull = Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y)) ? 0 : ZDRIFT;
      z.dest = { x: z.w.x + (rnd() - .5) * 3 + dx / l * pull, y: z.w.y + (rnd() - .5) * 3 + dy / l * pull }; z.stateTicks = 60 + rnd() * 100; }
    if (!come && z.dest) { if (moveSlide(z, z.dest, d.chase * .35)) z.stateTicks = Math.min(z.stateTicks, 20); }
    { const lu = (S.posts || []).length ? postLure(z) : null; if (lu) { if (chApart(z, lu)) { chSee(z, lu); return; } z.target = lu; z.mode = 'zchase'; z.path = null; alertPack(z, lu); return; } }   /* V2.45 */
    let best = null, bd = 1e9; { const zw = z.w, zx = zw.x, zy = zw.y, SV = S.sv; for (let i = 0; i < SV.length; i++) { const s = SV[i], sw = s.w; if (sw) { const ex = sw.x - zx, ey = sw.y - zy; if (!(ex < bd && ex > -bd && ey < bd && ey > -bd)) continue; }   /* farOff, inlined */
      if (s.hp > 0 && !svDH(s.mode)) { const dd = dist(sw, zw); if (dd < bd && !insideBuilding(s) && !boxHid(s)) { bd = dd; best = s; } } } }   /* speed study: distance first, the pure checks only for a nearer one (same winner) */
    if (best && bd < d.aggro && chApart(z, best) && !chReach(z, best, bd)) { chSee(z, best); return; }
    if (best && bd < d.aggro) { z.target = best; z.mode = 'zchase'; z.path = null; alertPack(z, best); return; }
    if (perchMaybe(z, d)) return;   /* 3D.453 */
    if (brushMaybe(z, d)) return;   /* 3D.540 */
    if (tick % 30 === (z.phase | 0) % 30 && (!best || bd > d.aggro * 1.6)) { const b = bashTarget(z, d, isNight() && Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y))); if (b) startBash(z, b); }   /* V3D.17: nobody about → go for the building with people in it */
    return;
  }
  if (z.mode === 'zchase') {
    if (!z.target || z.target.hp <= 0 || ['down', 'hospital'].includes(z.target.mode) || insideBuilding(z.target)) { z.target = null; z.mode = z.siege ? 'zmarch' : 'idle'; z.stateTicks = 40; return; }
    const dd = dist(z.target.w, z.w); if (dd > (z.type === 'boss' ? 11 : 4.8)) { z.target = null; z.mode = z.type === 'boss' && z.siege ? 'zmarch' : 'idle'; z.stateTicks = 60; return; }   /* 3D.100: the boss keeps after a shooter (gave up at 4.8 tiles, then wandered) */
    if (chApart(z, z.target) && !chReach(z, z.target, dd)) { chSee(z, z.target); return; }   /* 10i-chase */
    const split = wallSplit(z.w, z.target.w);   /* 3D.566: a wall on the line between them: no bite through it; go round or break it */
    const lq = z.type === 'lasher' && !(z.lashCd > 0) ? lashPick(z) : null;
    if (lq) { z.target = lq; z.mode = 'zattack'; z.lash = true; z.stateTicks = 84; }   /* 3D.80; 3D.83 owner: it only hooks ranged fighters */
    else if (z.bk === 'stalker' && !(z.smashCd > 0) && dd < SMASH_R * .8) { z.mode = 'zattack'; z.smash = true; z.stateTicks = 135; }   /* 3D.87 owner: Stalker hulk smash, an area attack */
    else if (z.bk === 'stalker' && dd <= ZREACH && !split) { z.mode = 'zattack'; z.combo = true; z.stateTicks = 195; }   /* 3D.89 owner: haymaker then a front kick (clip 'haymaker_kick') */
    else if (z.type === 'thrower' && dd < 4.4) { z.mode = 'zattack'; z.stateTicks = 56; } else if (z.type === 'spitter' && dd < 2.8) { z.mode = 'zattack'; z.stateTicks = 34; } else if (z.type === 'screamer' && dd < SCREAM_R * .8) { z.mode = 'zattack'; z.stateTicks = 96; } else if (dd > ZREACH) { if (chApart(z, z.target)) z.moving = false; else if (followPath(z, z.target.w, d.chase) === 'fail') zWalk(z, z.target.w, d.chase, true); } else if (split) zMarchStep(z, z.target.w, d.chase); else if (crowdSlotFull(z)) { z.moving = false; z.faceW = { ...z.target.w }; } else { z.mode = 'zattack'; z.stateTicks = z.type === 'leaper' ? 48 : z.type === 'nurse' ? 30 : z.type === 'screamer' ? 96 : z.type === 'sporehead' ? 114 : z.type === 'brute' || z.type === 'alpha' ? 38 : 26; if (z.bk === 'gatling') SFX('gatling'); } return;   /* 3D.36: the hammer fist lands later */
  }
  if (z.mode === 'zattack' && z.type === 'screamer') { z.moving = false;   /* 3D.38 AOE shriek: hurts everyone outside within SCREAM_R, calls a walker; in time with the 'scream' clip */
    if (z.stateTicks === 65) { SFX('scream'); impactFx(z, z.w); for (const q of S.sv) if (q.hp > 0 && q.w && !insideBuilding(q) && q.mode !== 'away' && dist(q.w, z.w) < SCREAM_R) { const dmg = zHitDmg(z, d, q); q.hp -= dmg; q.hitT = 9; if (rnd() < .5) emote(q, '😖', 60); floats.push({ w: { ...q.w }, t: '-' + dmg, col: '#ff6e62', a: 55 }); callHelp(q, z); }
      if (S.z.filter((q) => q.hp > 0).length < 60) spawn(z.w.x + (rnd() - .5) * 2, z.w.y + (rnd() - .5) * 2, 'walker'); }
    if (z.stateTicks <= 0) { z.mode = 'zrecover'; z.stateTicks = z.recDur = 150 + rnd() * 60; } return; }
  if (z.mode === 'zattack' && z.combo) { z.moving = false;   /* 3D.89 Stalker combo: 3D.93 slower (3.25 s): the haymaker lands at clip t ~.41 (tick 80 of 195), the kick at t = .80 (tick 156) and shoves the survivor back */
    const q = z.target, ok = q && q.hp > 0 && q.w && !insideBuilding(q) && q.mode !== 'away' && !['down', 'hospital'].includes(q.mode) && dist(q.w, z.w) < ZREACH + .6 && !wallSplit(z.w, q.w);
    if ((z.stateTicks === 115 || z.stateTicks === 39) && ok) { const kick = z.stateTicks === 39, dmg = Math.max(1, Math.round(zHitDmg(z, d, q) * (kick ? .8 : 1))); q.hp -= dmg; q.hitT = 9; SFX('hurt', q.w); callHelp(q, z); gearBitten(q, z); floats.push({ w: { ...q.w }, t: '-' + dmg, col: '#ff6e62', a: 55 });
      if (kick) { const dx = q.w.x - z.w.x, dy = q.w.y - z.w.y, L = Math.hypot(dx, dy) || 1, nx = q.w.x + dx / L * .6, ny = q.w.y + dy / L * .6; if (Wd.inMap(Math.floor(nx), Math.floor(ny)) && Wd.walkable(world, Math.floor(nx), Math.floor(ny)) && !Wd.buildingAt(world, Math.floor(nx), Math.floor(ny))) { q.w.x = nx; q.w.y = ny; } if (rnd() < .5) emote(q, '😵', 60); } }
    if (z.stateTicks <= 0) { z.combo = false; z.mode = 'zrecover'; z.stateTicks = z.recDur = 40 + rnd() * 20; } return; }
  if (z.mode === 'zattack' && z.smash) { z.moving = false;   /* 3D.87 Stalker hulk smash: arms spread wide, then the hands slam together in front (clip 'smash', hit at t = .55): hurts everyone outside within SMASH_R */
    if (z.stateTicks === 61) { SFX('hurt', z.w); hitFx.push({ k: 'smash', w: { ...z.w }, t0: tick, r: SMASH_R });   /* 3D.89 owner: an effect like the Screamer's */ for (const q of S.sv) if (q.hp > 0 && q.w && !insideBuilding(q) && q.mode !== 'away' && !['down', 'hospital'].includes(q.mode) && dist(q.w, z.w) < SMASH_R) { const dmg = gearCap(q, Math.max(1, Math.round(zHitDmg(z, d, q) * 1.2))); q.hp -= dmg; q.hitT = 9; callHelp(q, z); if (rnd() < .5) emote(q, '😵', 60); floats.push({ w: { ...q.w }, t: '-' + dmg, col: '#ff6e62', a: 55 }); } }
    if (z.stateTicks <= 0) { z.smash = false; z.smashCd = 480 + rnd() * 180; z.mode = 'zrecover'; z.stateTicks = z.recDur = 50; } return; }
  if (z.mode === 'zattack' && z.lash) { z.moving = false;   /* 3D.80 Lasher: whips the long arm out and drags one survivor in (in time with the 'lash' clip: the grab lands at t = .38) */
    const q = z.target;
    if (z.stateTicks === 52 && q && q.hp > 0 && q.w && !insideBuilding(q) && q.mode !== 'away' && !['down', 'hospital'].includes(q.mode) && dist(q.w, z.w) < LASH_R + .25) {
      if (['Guard', 'Police Officer', 'SWAT'].includes(q.job) && rnd() < .5) floats.push({ w: { ...q.w }, t: 'BRACED!', col: '#C6FF4D', a: 60, big: true });
      else { z.pulling = q; z.pullT = 34; q.para = LASH_PARA; const dmg = Math.max(1, Math.round(zHitDmg(z, d, q) * .5)); q.hp -= dmg; q.hitT = 9; SFX('hurt', q.w); callHelp(q, z); emote(q, '😵', 90, true); floats.push({ w: { ...q.w }, t: '-' + dmg + ' PARALYZED', col: '#ff6e62', a: 70 }); }
    }
    if (z.stateTicks <= 0) { z.lash = false; z.lashCd = 420 + rnd() * 120; z.mode = z.target && z.target.hp > 0 ? 'zchase' : 'idle'; } return; }
  if (z.mode === 'zattack' && z.type === 'sporehead') { z.moving = false; if ([91, 63, 30].includes(z.stateTicks) && z.target && z.target.hp > 0 && !insideBuilding(z.target) && !wallSplit(z.w, z.target.w) && dist(z.w, z.target.w) < ZREACH + .5) { const dmg = zHitDmg(z, d, z.target); z.target.hp -= dmg; z.target.hitT = 9; SFX('hurt', z.target.w); callHelp(z.target, z); impactFx(z, z.target.w); floats.push({ w: { ...z.target.w }, t: '-' + dmg, col: '#ff6e62', a: 55 }); gearBitten(z.target, z); }
    if (z.stateTicks <= 0) { z.mode = 'zrecover'; z.stateTicks = z.recDur = 70 + rnd() * 20; } return; }   /* 3D.37 three-hit combo, in time with spore_combo */
  if (z.mode === 'zattack') { z.moving = false; if (z.type === 'spitter' && z.stateTicks === 14 && z.target && z.target.w) spits.push({ a: { ...z.w }, b: { ...z.target.w }, t0: tick, dur: 14, seed: rnd() }); if (z.type === 'thrower' && z.stateTicks === 22 && z.target && z.target.w) spits.push({ a: { ...z.w }, b: { ...z.target.w }, t0: tick, dur: 22, seed: rnd(), rock: true });   /* 3D.35: the glob leaves the mouth, lands when the hit does */
    if (z.stateTicks <= 0) { if (z.target && z.target.hp > 0 && !insideBuilding(z.target) && (z.type === 'thrower' || z.type === 'spitter' || !wallSplit(z.w, z.target.w)) && !(z.type === 'thrower' && dist(z.w, z.target.w) > 5.6)) { const dmg = gearCap(z.target, Math.max(1, fairRound((d.atk + (z.type === 'brute' ? 2 : 0)) * zPw(z) * (hasSkill(z.target, 'armored') ? .8 : 1) * (hasSkill(z.target, 'bulwark') ? .85 : 1) * (atPost(z.target) ? .8 : 1) * ((z.type === 'spitter' || z.type === 'bloated') && gearFx(z.target, 'gas') ? .4 : 1) * (gearFx(z.target, 'bite') ? .8 : 1) * (z.type === 'thrower' && gearFx(z.target, 'rubble') ? .5 : 1) * cmdHurt(z.target) * gearHurt(z.target, cmdHurt(z.target) < 1) * (1 - dmgReduce(z.target)))));   /* 3D.28 gas mask / hazmat; Knight Armor: bites 20% less */ const hq0 = Math.floor(4 * z.target.hp / z.target.max); z.target.hp -= dmg; z.target.hitBy = { k: z.type, h: !!z.human, d: dist(z.w, z.target.w), t: tick };   /* story job 3: who landed the last blow, for bites */ z.target.hitT = 9; SFX('hurt', z.target.w); impactFx(z, z.target.w); callHelp(z.target, z); gearBitten(z.target, z); if (Math.floor(4 * z.target.hp / z.target.max) < hq0) emote(z.target, '😣', 60);   /* 3D.265 emoji rule: the hurt face when a hit takes them past a quarter of their health */ floats.push({ w: { ...z.target.w }, t: '-' + dmg, col: '#ff6e62', a: 55 }); } z.mode = 'zrecover'; z.stateTicks = z.recDur = (z.type === 'runner' ? 38 : z.type === 'brute' ? 82 : z.type === 'thrower' ? 96 : 58) + rnd() * 22 + (z.target && gearFx(z.target, 'wall') && atPost(z.target) && z.type !== 'boss' ? 40 : 0); } return; }
  if (z.mode === 'zrecover') { if (z.stateTicks <= 0) z.mode = z.target && z.target.hp > 0 ? 'zchase' : (z.siege ? 'zmarch' : 'idle'); }
}
/* ---------------- walls: zombies march, break segments, repairs, breach alert ---------------- */
const wallSplit = (a, b) => !!world.edges && world.edges.size > 0 && !Wd.stepOk(world, Math.floor(a.x), Math.floor(a.y), Math.floor(b.x), Math.floor(b.y), true);   /* 3D.566: a standing wall (or gate) on the line between two points a step apart */
function wallCut(a, b) {   /* the same for points a few tiles apart: a standing wall or shut gate on the straight line between them */
  if (!(world.edges && world.edges.size) && !world.walls.size) return false; const n = Math.ceil(dist(a, b) / .1); let cx = Math.floor(a.x), cy = Math.floor(a.y);
  for (let i = 1; i <= n; i++) { const x = Math.floor(a.x + (b.x - a.x) * i / n), y = Math.floor(a.y + (b.y - a.y) * i / n); if (x === cx && y === cy) continue; const w = Wd.wallAt(world, x, y); if ((w && !w.broken) || !Wd.stepOk(world, cx, cy, x, y, true)) return true; cx = x; cy = y; }
  return false;
}
const wallAtTile = (x, y) => Wd.wallAt(world, x, y);   /* speed study: the numeric wall index (same answer) */
function siegeGoal(z) {
  const d = zDef(z), elite = z.type === 'spitter' || z.type === 'brute' || z.type === 'boss';
  const aw = allWalls(), open = aw.some((wl) => wl.broken || wl.open);   /* 3D.374 pieces on the lines too */
  if (elite && aw.length && !open) {   // elites are smarter: they go for the gate; with no gate they pick the weakest segment
    let best = null, bs = 1e9; for (const wl of aw) if (wl.type === 'gate') { const sc = dist(z.w, wc(wl)); if (sc < bs) { bs = sc; best = wl; } }
    if (!best) for (const wl of aw) { const sc = wl.hp + dist(z.w, wc(wl)) * 6; if (sc < bs) { bs = sc; best = wl; } }
    return wc(best); }
  let g = null, gd = 1e9; for (const s of S.sv) if (s.hp > 0) { if (!s.w) { if (!insideBuilding(s)) { const dd = dist(s.w, z.w); if (dd < gd) { gd = dd; g = s.w; } } continue; } const dd = dist(s.w, z.w); if (dd < gd && !insideBuilding(s)) { gd = dd; g = s.w; } }   /* speed study: distance first, the (pure) inside check only for a nearer one */
  let gx = 0, gy = 0; for (const b of world.buildings) { const cx = b.x + b.w / 2, cy = b.y + b.h / 2, dd = Math.hypot(cx - z.w.x, cy - z.w.y); if (dd < gd) { gd = dd; g = null; gx = cx; gy = cy; } }   /* the centre without an object (same sums as dist(c, z.w)) */
  return g ? { x: g.x, y: g.y } : gd < 1e9 ? { x: gx, y: gy } : tc(7 + OFF, 11 + OFF);
}
const ZDRIFT = .25;   /* tiles of pull per wander step (~2 tiles per game hour): a slow creep toward the town */
const townCentre = () => ({ x: (Wd.BUILD.x0 + Wd.BUILD.x1 + 1) / 2, y: (Wd.BUILD.y0 + Wd.BUILD.y1 + 1) / 2 });
function zMarchStep(z, goal, sp) {   /* V2.33: walk around walls to any opening; only a sealed town makes them break a wall (the first one on the cheapest route) */
  if (!goal) return;
  if (z.path && z.path.length) { const n = z.path[0], wl = wallAtTile(Math.floor(n.x), Math.floor(n.y)); if (wl && !wl.broken && dist(z.w, n) < 1.08) { z.wallT = wl; z.mode = 'zbreak'; z.stateTicks = 20; z.path = null; z.blocked = 0; return; }
    const e = edgeInWay(z, n); if (e) { z.wallT = e; z.mode = 'zbreak'; z.stateTicks = 20; z.path = null; z.blocked = 0; return; } }   /* 3D.374 a piece on the line in the way */
  z.wallCost = 160; const r = followPath(z, goal, sp); z.wallCost = 0;
  if (r === 'fail') zWalk(z, goal, sp);
}
function zPushOut(z) {   /* V2.33: zombies keep clear of building footprints so they never look like part of a building */
  const R = .3, x = z.w.x, y = z.w.y;
  for (let ty = Math.floor(y - R); ty <= Math.floor(y + R); ty++) for (let tx = Math.floor(x - R); tx <= Math.floor(x + R); tx++) {
    if (!Wd.buildingAt(world, tx, ty)) continue;
    const cx = Math.max(tx, Math.min(tx + 1, z.w.x)), cy = Math.max(ty, Math.min(ty + 1, z.w.y)); let dx = z.w.x - cx, dy = z.w.y - cy, d = Math.hypot(dx, dy);
    if (d >= R) continue;
    if (d < 1e-4) { const opts = [[tx - R, z.w.y, z.w.x - tx], [tx + 1 + R, z.w.y, tx + 1 - z.w.x], [z.w.x, ty - R, z.w.y - ty], [z.w.x, ty + 1 + R, ty + 1 - z.w.y]].sort((a, b) => a[2] - b[2]); z.w.x = opts[0][0]; z.w.y = opts[0][1]; }
    else { z.w.x = cx + dx / d * R; z.w.y = cy + dy / d * R; }
  }
}
/* owner, 17 Dec ("Two zombie is occupying the same space ... They should not overlay"): zombies keep a body apart, as people do (spreadOut).
   Each tick two zombies closer than their two radii are eased apart (at most ZSEP.step a tick each, never into a wall or a building). A zombie
   in the boss night's column takes the push into its own place in the line (z.col.j), so the line settles loose instead of shoving back. */
const ZSEP = { r: .21, step: .012, size: { boss: .36, brute: .27, bloated: .27, thrower: .25, alpha: .3, dog: .17, crawler: .18 } };
const ZSEP_SKIP = new Set(['appear', 'zleap', 'zdig', 'zsurface', 'zfuse']);
const zRad = (z) => (ZSEP.size[z.type] || ZSEP.r) * (z.big ? Math.min(2, z.big) : 1) * (z.gateOut ? .5 : 1);   /* a crowd leaving by one gate at dawn (zai0, zleave) files through closer together: at full width it jammed there till noon */
function zSpreadOut() {
  const L = S.z.filter((z) => z.hp > 0 && !z.human && !z.zoo && z.w && !ZSEP_SKIP.has(z.mode) && !(z.fuseT > 0) && !(z.gateOut && z.slip > tick)); if (L.length < 2) return;
  if (ZSG.ok.length < COLS * ROWS) { ZSG.ok = new Uint8Array(COLS * ROWS); ZSG.os = new Int32Array(COLS * ROWS); } if (++ZSG.g > 2e9) { ZSG.g = 1; ZSG.os.fill(0); } const OK = ZSG.ok, OS = ZSG.os, og = ZSG.g;
  /* speed study: a tile's "can be pushed onto" asked once a call (only zombies move during zSpreadOut; the walls, buildings and sites stay put); off the map walkable is false */
  const tileOk = (tx, ty) => { if (!(tx >= 0 && ty >= 0 && tx < COLS && ty < ROWS)) return false; const t = tx * ROWS + ty; if (OS[t] !== og) { OS[t] = og; OK[t] = !Wd.walkable(world, tx, ty, true) || wallAtTile(tx, ty) || Wd.buildingAt(world, tx, ty) ? 0 : 1; } return OK[t] === 1; };
  const push = (o, mx, my) => { const nx = o.w.x + mx, ny = o.w.y + my, tx = Math.floor(nx), ty = Math.floor(ny); if (!tileOk(tx, ty)) return;
    o.w.x = nx; o.w.y = ny; const C = S.col, j = o.col && o.col.j; if (j && C && C.open) { const p = bcAt(C.t - o.col.r * BC.row); j.a = Math.max(-.45, Math.min(.45, j.a - mx * p.dy + my * p.dx)); j.b = Math.max(-.45, Math.min(.45, j.b + mx * p.dx + my * p.dy)); } };
  const n = L.length, RA = L.map(zRad), W = L.map((z) => z.w);   /* speed study: each radius once (zRad reads only type and size); W: each zombie's own position object (push moves it in place, so W reads the live position) */
  /* speed study: the cells as a counting sort over the crowd's bounding box (each cell's indices in list order, as the Map's arrays were), and each
     cell's indices above ia found by a binary search, so "each pair once" costs nothing per skipped pair. Same pairs, same order, same pushes. */
  if (ZSG.cx.length < n) { ZSG.cx = new Int32Array(n * 2); ZSG.cy = new Int32Array(n * 2); ZSG.ord = new Int32Array(n * 2); }
  const CX = ZSG.cx, CY = ZSG.cy; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) { const fx = Math.floor(W[i].x), fy = Math.floor(W[i].y); if (!(fx > -4096 && fx < 4096 && fy > -4096 && fy < 4096)) return zSpreadOutM(L, RA, W, push); CX[i] = fx; CY[i] = fy; if (fx < x0) x0 = fx; if (fx > x1) x1 = fx; if (fy < y0) y0 = fy; if (fy > y1) y1 = fy; }
  const gw = x1 - x0 + 3, gh = y1 - y0 + 3, nc = gw * gh; if (nc > 65536) return zSpreadOutM(L, RA, W, push);   /* a one-cell border all round: the 3x3 look never leaves the table */
  if (ZSG.st.length < nc + 1) ZSG.st = new Int32Array(nc + 1 + 1024); const ST = ZSG.st, ORD = ZSG.ord; ST.fill(0, 0, nc + 1);
  for (let i = 0; i < n; i++) ST[(CX[i] - x0 + 1) * gh + CY[i] - y0 + 1 + 1]++;
  for (let c = 0; c < nc; c++) ST[c + 1] += ST[c];
  { const F = ZSG.fill.length < nc ? (ZSG.fill = new Int32Array(nc + 1024)) : ZSG.fill; F.set(ST.subarray(0, nc)); for (let i = 0; i < n; i++) ORD[F[(CX[i] - x0 + 1) * gh + CY[i] - y0 + 1]++] = i; }
  for (let ia = 0; ia < n; ia++) { const a = L[ia], aw = W[ia], ax = Math.floor(aw.x), ay = Math.floor(aw.y), ra = RA[ia];
    for (let gy = ay - 1; gy <= ay + 1; gy++) for (let gx = ax - 1; gx <= ax + 1; gx++) { const ux0 = gx - x0 + 1, uy0 = gy - y0 + 1; if (ux0 < 0 || ux0 >= gw || uy0 < 0 || uy0 >= gh) continue;   /* outside the box: no zombie started there */
      const c = ux0 * gh + uy0, e = ST[c + 1]; let lo = ST[c], hi = e; if (lo === hi || ORD[e - 1] <= ia) continue;
      while (lo < hi) { const m = (lo + hi) >> 1; if (ORD[m] <= ia) lo = m + 1; else hi = m; }   /* the first index above ia */
      for (let q = lo; q < e; q++) { const ib = ORD[q]; const bw = W[ib], dx = bw.x - aw.x, dy = bw.y - aw.y, R = ra + RA[ib]; if (dx >= R || dx <= -R || dy >= R || dy <= -R) continue; const d = Math.hypot(dx, dy); if (d >= R) continue;
        const ux = d > 1e-4 ? dx / d : Math.cos(a.phase || 0), uy = d > 1e-4 ? dy / d : Math.sin(a.phase || 0), k = Math.min(ZSEP.step, (R - d) * .3);
        const b = L[ib], wa = a.lead ? 1 : b.lead ? 0 : a.boss ? .15 : b.boss ? .85 : .5; push(a, -ux * k * 2 * (1 - wa), -uy * k * 2 * (1 - wa)); push(b, ux * k * 2 * wa, uy * k * 2 * wa); } } }
}
const ZSG = { cx: new Int32Array(0), cy: new Int32Array(0), ord: new Int32Array(0), st: new Int32Array(0), fill: new Int32Array(0), ok: new Uint8Array(0), os: new Int32Array(0), g: 0 };   /* speed study: zSpreadOut's reused cell tables */
function zSpreadOutM(L, RA, W, push) {   /* the Map-of-cells form (kept for a crowd spread over a huge area or off the numbers) */
  const G = new Map(), key = (x, y) => x * 4096 + y; for (let i = 0; i < L.length; i++) { const z = L[i], k = key(Math.floor(z.w.x), Math.floor(z.w.y)); let a = G.get(k); if (!a) G.set(k, a = []); a.push(i); }
  for (let ia = 0; ia < L.length; ia++) { const a = L[ia], aw = W[ia], ax = Math.floor(aw.x), ay = Math.floor(aw.y), ra = RA[ia];
    for (let gy = ay - 1; gy <= ay + 1; gy++) for (let gx = ax - 1; gx <= ax + 1; gx++) { const B = G.get(key(gx, gy)); if (!B) continue;
      for (const ib of B) { if (ib <= ia) continue;   /* each pair once */ const bw = W[ib], dx = bw.x - aw.x, dy = bw.y - aw.y, R = ra + RA[ib]; if (dx >= R || dx <= -R || dy >= R || dy <= -R) continue; const d = Math.hypot(dx, dy); if (d >= R) continue;
        const ux = d > 1e-4 ? dx / d : Math.cos(a.phase || 0), uy = d > 1e-4 ? dy / d : Math.sin(a.phase || 0), k = Math.min(ZSEP.step, (R - d) * .3);
        const b = L[ib], wa = a.lead ? 1 : b.lead ? 0 : a.boss ? .15 : b.boss ? .85 : .5;   /* a boss shoulders the small ones aside; the leader of a boss night is not moved at all: his own horde carried him about (10n-boss-night.js) */ push(a, -ux * k * 2 * (1 - wa), -uy * k * 2 * (1 - wa)); push(b, ux * k * 2 * wa, uy * k * 2 * wa); } } }
}
function zWalk(z, goal, sp, viaPath = false) {   // slide toward the goal; when walls hold it still for a moment, start breaking the nearest one
  const bx = z.w.x, by = z.w.y; if (!goal) return; if (z.alphaNear) sp *= 1.2; moveSlide(z, goal, sp);   /* 3D.32 the Alpha's pack */
  if (Math.hypot(z.w.x - bx, z.w.y - by) < sp * .3) z.blocked++; else z.blocked = 0;
  if (z.blocked > 8) { const tx = Math.floor(z.w.x), ty = Math.floor(z.w.y); let best = null, bd = 1e9;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const wl = wallAtTile(tx + dx, ty + dy); if (!wl || wl.broken) continue; const dd = dist({ x: tx + dx + .5, y: ty + dy + .5 }, goal); if (dd < bd) { bd = dd; best = wl; } }
    if (!best) best = edgeBeside(z, goal);   /* 3D.374 */
    if (best) { z.wallT = best; z.mode = 'zbreak'; z.stateTicks = 20; z.blocked = 0; z.path = null; } else if (z.blocked > 120) { z.goalT = 0; z.blocked = 0; z.dest = null; }
  }
}
function wallBroken(wl) {
  heapDrop(wl);   /* 10r-body-heap.js */
  deed('wall'); opFell(wl); wl.hp = 0; wl.broken = true; wl.open = 0; Wd.bump(world); S.alert = 1800; SFX('breach'); const gate = wl.type === 'gate';
  for (const z of S.z) if (z.hp > 0 && !z.human && ['idle', 'zmarch', 'zbreak'].includes(z.mode) && dist(z.w, wc(wl)) < 16) { z.siege = true; z.mode = 'zmarch'; z.wallT = null; z.path = null; z.goal = null; z.goalT = 0; z.blocked = 0; }   /* V2.33: the whole horde rushes the breach */   /* V2.18: it stays as rubble and the repair crew rebuilds it */
  breachAlert(wl); ui();
}
let repairFrac = 0;
/* 3D.133 owner: 'why does the fence repair itself? doesn't someone need to work on it?' It did: every second the worst segment was patched from
   nowhere. Now a free survivor walks to it and hammers (Engineers, Mechanics and the handy first, and twice as fast). Same scrap cost as before
   (a full repair is 60% of a new segment). Nobody goes while a zombie is at that segment, or while they have something more urgent to do. */
/* bug sweep, 8 Dec (and the Balance chat's note on W278): a piece nobody can stand beside (on the line between two buildings) or get to was handed to the same
   worker every second for days: "Repairing the wood fence", never moving, never doing anything else. Such a piece is now left alone for 3 game hours and the next one is taken. */
const fixSkip = new WeakMap(), fixSkipped = (wl) => { const t = fixSkip.get(wl); return t > tick && t - tick <= 3000; };
function autoRepair() {   // every second: send someone to the most damaged segment that can be worked on (3D.374: pieces on the lines too)
  const near = (wl) => S.z.some((z) => !z.ab && z.hp > 0 && dist(z.w, wc(wl)) < 2.6), inGap = (wl) => !wl.edge && (S.z.some((z) => !z.ab && z.hp > 0 && Math.floor(z.w.x) === wl.x && Math.floor(z.w.y) === wl.y) || S.sv.some((q) => Math.floor(q.w.x) === wl.x && Math.floor(q.w.y) === wl.y));
  const cand = allWalls().filter((wl) => wl.hp < wl.max).sort((a, b) => a.hp / a.max - b.hp / b.max);
  if (repairFirst && (repairFirst.hp >= repairFirst.max || !wallLive(repairFirst))) repairFirst = null;
  const busy = S.sv.filter((q) => q.mode === 'fix' && q.fixW), taken = (wl) => busy.some((q) => (q.fixW.s || '') === (wl.edge ? wl.s : '') && q.fixW.x === wl.x && q.fixW.y === wl.y);
  const ok = (wl) => !wl.open && !near(wl) && !(wl.broken && inGap(wl)) && !taken(wl) && !fixSkipped(wl), best = repairFirst && ok(repairFirst) ? repairFirst : cand.find(ok); if (!best || (S.repAll ? S.sv.filter((q) => q.mode === 'fix').length >= REP_CREW : busy.length >= 2) || S.mat < 1) return;
  const handy = (q) => q.job === 'Engineer' || q.job === 'Mechanic' || hasSkill(q, 'handy'), free = S.sv.filter((q) => q.hp > 0 && ['free', 'wait', 'walk'].includes(q.mode) && !q.sleeping && !q.purpose && !q.carriedLoot && !q.carrying && !insideBuilding(q) && !threatOf(q) && !(cmdLed(q) && cmdTold(q.cmd)));   /* not somebody the player sent somewhere */
  const who = free.sort((a, b) => (handy(b) - handy(a)) || dist(a.w, wc(best)) - dist(b.w, wc(best)))[0]; if (!who) return;
  who.mode = 'fix'; who.shutG = false; who.fixB = null; who.fixW = best.edge ? { s: best.s, x: best.x, y: best.y } : { x: best.x, y: best.y }; who.fixWAt = null; who.path = null; who.why = 'Repairing the ' + Wd.WALL_DEFS[best.type].name.toLowerCase();
}
function fixWallTick(s) {
  const wl = s.fixW.s ? Wd.edgeAt(world, s.fixW.s, s.fixW.x, s.fixW.y) : Wd.wallAt(world, s.fixW.x, s.fixW.y), done = (t) => { s.fixW = null; s.fixWAt = null; s.shutG = false; s.activity = null; enterFree(s, t); };
  if (s.shutG) { if (!wl || !wl.open || wl.broken || threatOf(s) || !gateShutTick(s, wl)) done(30); return; }   /* 10l-gates.js */
  if (!wl || wl.hp >= wl.max || threatOf(s)) { done(30); return; }
  if (!s.fixWAt) { if (wl.edge) { const p = edgeFixSpot(wl, s); if (!p) { fixSkip.set(wl, tick + 3000); done(120); return; } s.fixWAt = p; }   /* 3D.374 beside the line, the town's side first */
    else { const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: wl.x + dx, y: wl.y + dy })).filter((t) => Wd.walkable(world, t.x, t.y)).sort((a, b) => (Wd.inTown(b.x, b.y) - Wd.inTown(a.x, a.y)) || dist(s.w, a) - dist(s.w, b)); if (!opts.length) { fixSkip.set(wl, tick + 3000); done(120); return; } s.fixWAt = { x: opts[0].x + .5, y: opts[0].y + .5 }; } }
  const r = followPath(s, s.fixWAt, WALK); if (r === 'moving') return; if (r === 'fail') { fixSkip.set(wl, tick + 3000); done(120); return; }
  s.moving = false; s.activity = 'Building'; s.faceW = wc(wl); if (tick % Math.round(40 / TUNE.work) !== 0) return;
  const fast = s.job === 'Engineer' || s.job === 'Mechanic' || hasSkill(s, 'handy'), amt = Math.min(wl.max - wl.hp, (fast ? 6 : 3) * (gearFx(s, 'fix') ? 1.5 : 1)), cost = amt / wl.max * Wd.WALL_DEFS[wl.type].mat * .6;
  repairFrac += cost; if (repairFrac >= 1) { if (S.mat < 1) { repairFrac = 1; floats.push({ w: { ...s.w }, t: 'Needs ' + RES_ICON.mat, col: '#ff8a7a', a: 80 }); done(200); return; } S.mat -= 1; repairFrac -= 1; flow('mat', 'Wall repairs', -1); }
  wl.hp += amt; SFX('hit'); if (wl.broken && wl.hp >= wl.max * .3) { wl.broken = false; Wd.bump(world); } if (wl.hp >= wl.max) { wl.hp = wl.max; floats.push({ w: wc(wl), t: 'REPAIRED', col: '#9fe58a', a: 50 }); done(30); }
}

