/* ---------------- Director prototype (balance study, 19 Dec 2026; owner: "zombie always coming in outside of boss night or horde") ----------------
   OFF in the game: it runs only when window.ZH_DIR is set (tools/balance, the study in the "combat and timeline" doc). With it on:
   - Pressure (S.dir.p, 0 to 100) climbs every game hour, a little faster at higher levels and with a running generator (noise).
   - Drifters: by day, single zombies walk in from the edge toward the town (weak in daylight, as today) instead of roaming groups.
   - Rushes: every DIR.rushEvery game days or so, a warned middle-sized attack (DIR.rushShare of the level's big horde) comes two hours
     later, by day or in the evening; a big weak crowd like the horde's (BIG_HORDE.hp and .hit), not slowed by daylight.
   - The level's horde: when Pressure reaches 100 the boss night is set (today if before noon, else tomorrow) and runs as today
     (noon warning, horde at 21:00, boss behind it). Pressure then drops to DIR.after and stays at or under DIR.capAfter until the next level,
     so there is one big horde per level. The every-3-days boss night and the every-4-days day horde are switched off.
   Nothing here touches a town that does not set ZH_DIR. */
const DIR = { days: [4, 5, 6, 6], after: 10, capAfter: 60, maxGap: 8, noise: .25, rushEvery: [1.5, 2.2], rushShare: [.5, .4, .4, .4], rushMin: 12, rushIn: 2, drift: [.7, .05], dayCap: [2, .3] };
const dirOn = () => !!window.ZH_DIR;
const dirEra = () => Math.min(3, Math.floor(((S.lvl || 1) - 1) / 5));
function dirState() { if (!S.dir) S.dir = { p: 20, hLvl: 0, hDay: -99, rushes: 0, rushWon: 0, hordes: 0, log: [], next: S.day + 1 + rnd() * .5, drifters: 0, lastDrift: 0 }; return S.dir; }
function dirHour() {   /* every game hour, from eventSchedule */
  const D = dirState(), now = S.day + S.hour / 24;
  S.nextDH = 1e9;   /* the warned day horde becomes the Director's rush */
  if (!D.armed && S.bossOn == null && !S.vanguard) S.nextBoss = 1e9;   /* no boss every 3 days: only the level's horde */
  if (S.bossDay === S.day && S.hour >= 22 && D.armed) { D.armed = false; D.hordes++; D.hLvl = S.lvl || 1; D.hDay = S.day; D.p = DIR.after; D.log.push({ k: 'horde', day: S.day, lvl: S.lvl || 1 }); }
  if (!graceOn() && !S.finale) {
    const gen = (world.buildings || []).some((b) => b.type === 'generator') ? DIR.noise : 0;
    D.p = Math.min(100, D.p + 100 / (DIR.days[dirEra()] * 24) + gen);
    if (D.hLvl >= (S.lvl || 1) && S.day - D.hDay < DIR.maxGap) D.p = Math.min(DIR.capAfter, D.p);   /* one horde per level, or one every DIR.maxGap game days when a level runs long */
  }
  if (D.p >= 100 && !D.armed && !S.rush && (S.lvl || 1) >= 2) { D.armed = true; S.nextBoss = S.hour < 12 ? S.day : S.day + 1; S.bossWaits = 0; }
  /* rushes: not on a horde day or the day before it, not in a breather */
  const raidNear = S.z.some((z) => z.human && z.hp > 0) || (S.nextRaid != null && S.nextRaid - now < .5 && S.nextRaid - now > -.25);   /* one big thing at a time: no Rush on top of raiders */
  if (!S.rush && now >= D.next && !D.armed && D.p < 90 && !graceOn() && !S.finale && !S.crisis && !raidNear && (S.lvl || 1) >= 2) {
    const ok = (S.hour >= 8 && S.hour <= 16) || (S.hour >= 17 && S.hour <= 21);
    if (ok) dirRushWarn(); }
  if (S.rush && !S.rush.came && S.day * 24 + S.hour >= S.rush.atH) dirRushArrive();
}
function dirRushWarn() {
  const D = dirState(), n = Math.max(DIR.rushMin, Math.round(bossMob() * DIR.rushShare[dirEra()])), side = dhSide();
  S.rush = { n, side, atH: S.day * 24 + S.hour + DIR.rushIn, came: false, left: 0, out: 0, kill0: 0, night: S.hour + DIR.rushIn >= 20, day: S.day, h: S.hour + DIR.rushIn };
  D.rushes++; D.next = S.day + S.hour / 24 + DIR.rushEvery[0] + rnd() * (DIR.rushEvery[1] - DIR.rushEvery[0]);
  note('important', `🧟 A rush is coming · ${n} from the ${dhSideName[side]}`, { key: 'rush', log: `About ${n} zombies are heading for the ${dhSideName[side]} fence. Two hours.` });
}
function dirRushArrive() {
  const R = S.rush; R.came = true; R.pt = dhPoint(R.side); const first = Math.max(1, Math.min(Math.round(R.n * .4), Math.max(1, mobCap() - activeZ())));
  for (let i = 0; i < first; i++) dirRushZombie(); R.left = R.n - first; R.gap = Math.max(20, Math.floor(1000 / Math.max(1, R.left)));
  SFX('alarm'); note('critical', `🧟 Rush at the ${dhSideName[R.side]} fence · ${R.n}`, { key: 'rush', threats: true, live: () => !!(S.rush && S.rush.came) }); S.alert = Math.max(S.alert || 0, 1200);
}
function dirRushZombie() { spawn(Math.max(0, Math.min(COLS - 1, S.rush.pt[0] + (rnd() - .5) * 3)), Math.max(0, Math.min(ROWS - 1, S.rush.pt[1] + (rnd() - .5) * 3))); const z = S.z[S.z.length - 1]; z.siege = true; z.rush = true; z.hp = z.max = Math.max(1, Math.round(z.max * BIG_HORDE.hp)); z.pw = (z.pw || 1) * BIG_HORDE.hit; if (!isNight()) z.dh = true; S.rush.out++; }   /* a big weak crowd, like the level's horde */
function dirTick() {   /* every tick, from monsterGeneration; true = the usual daytime spawning is skipped */
  const D = dirState(), R = S.rush;
  if (R && R.came) {
    if (R.left > 0 && tick % R.gap === 0 && activeZ() < mobCap()) { dirRushZombie(); R.left--; }
    if (R.left <= 0 && !S.z.some((z) => z.rush && z.hp > 0)) { D.rushWon++; D.log.push({ k: 'rush', day: R.day, h: R.h, n: R.out, lvl: S.lvl || 1 }); renownGain(Math.round(R.out * DH.ren), 'Rush beaten'); S.mat = Math.min(scrapCap(), (S.mat || 0) + Math.round(R.out * DH.scrap)); S.rush = null; } }
  if (isNight()) return false;
  if (S.day < ROAM.day || (S.stage || 0) < 2) return false;   /* day 1 and the first goal: as today */
  const lv = S.lvl || 1, perH = DIR.drift[0] + DIR.drift[1] * lv, cap = Math.round(DIR.dayCap[0] + DIR.dayCap[1] * lv), gap = Math.round(1000 / perH);
  if (tick - (D.lastDrift || 0) >= gap && activeZ() < cap + (S.rush ? S.rush.n : 0)) { spawn(); D.lastDrift = tick; D.drifters++; }
  return true;
}
