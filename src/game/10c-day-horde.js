/* ---------------- 3D.426 the daytime threat, part 2: the warned daytime horde ---------------- */
/* Vision (16 Nov): "every few days a daytime horde comes that the radio warns about hours ahead"; 08-BALANCE: about half the level's big
   horde. Mockups W293 (owner, 7 Dec, 23:43: "Yes use 1a"): at 08:00 an emergency alert names the hour (14:00), the side and how many; the
   live pill counts down; at 13:00 everyone working outside comes in; at 14:00 they come from that side over about an hour; beaten, a card
   with renown and scrap. Rules (proposed with the mockups): from level 3, about every 4 game days, never on a boss day, the day before or
   the day after, not in a breather, a crisis or the finale; half the level's boss horde, no boss; these are not slowed or weakened by
   daylight (the night's leftovers still are); no roamers that day; any still standing at 20:00 join the night as ordinary zombies. */
const DH = { lvl: 3, every: 4, warn: 8, inH: 13, at: 14, share: .5, first: .4, spread: 1000, ren: .8, scrap: .35 };
const dhToday = () => !!(S.dh && S.dh.day === S.day);
const dhSideName = { n: 'north', s: 'south', e: 'east', w: 'west' };
function dhBlocked() {
  return (S.lvl || 1) < DH.lvl || graceOn() || bossNear() || S.bossDay === S.day - 1 || hxToday() || hwToday() || !!S.crisis || !!S.finale;
}
function dhPoint(side) {   /* a walkable tile on that side's map edge, outside the town (as spawnPoint, one side) */
  const B = Wd.BUILD;
  for (let t = 0; t < 40; t++) {
    const x = side === 'w' ? 0 : side === 'e' ? Math.min(COLS - 1, B.x1 + 2 + Math.floor(rnd() * Math.max(1, COLS - B.x1 - 2))) : Math.floor(rnd() * COLS);
    const y = side === 'n' ? Math.floor(rnd() * Math.max(1, B.y0 - 1)) : side === 's' ? Math.min(ROWS - 1, B.y1 + 2 + Math.floor(rnd() * Math.max(1, ROWS - B.y1 - 2))) : Math.floor(rnd() * ROWS);
    if (!Wd.inWallZone(x, y) && Wd.walkable(world, x, y, true)) return [x, y];
  }
  return spawnPoint();
}
function dhSide() { const w = [['n', .5], ['w', .15], ['e', .15 + .12 * (S.terr || 0)], ['s', .15 + .12 * (S.terr || 0)]]; let r = rnd() * w.reduce((a, q) => a + q[1], 0); for (const [k, v] of w) { r -= v; if (r <= 0) return k; } return 'n'; }
function dhWarn(at) {   /* the warning: the boss night's emergency alert in the phone look (1A), DJ Moth on the radio in the Glass look */
  const D = S.dh, side = dhSideName[D.side], hh = String(at).padStart(2, '0') + ':00', inH = String(Math.max(S.hour, at - 1)).padStart(2, '0') + ':00';
  if (phoneOn()) showEventPopup({ title: 'Day horde', alert: { title: `Day horde · ${hh}`, line: `About ${D.n} zombies are coming down the ${side} road. Daylight won't slow these.`, sub: `${at - 1 <= S.hour ? 'Bring everyone in now' : 'Bring everyone in by ' + inH}. Patch the ${side} fence.` }   /* 3D.482 bug B49: it said "in by 13:00" at 13:00 when the horde was under an hour off */, buttons: [{ label: 'Show me', fn: () => showTown('defense') }, { label: 'OK' }] });
  else radio('dj', `Heads up, whoever's near the ${side} road: a big crowd of them, moving in broad daylight. About ${D.n}. If that's your way, they'll reach your fence by ${hh}, give or take.`, { key: 'dayhorde', level: 'important', more: `A daytime horde of about ${D.n} reaches the Haven from the ${side} at ${hh}. Daylight won't slow these.<br><br>Bring everyone in by ${inH} and patch the ${side} fence.` });
  logEvent && logEvent(`📻 A daytime horde of about ${D.n} is coming from the ${side}; it reaches the Haven at ${hh}.`);
}
function dhStart(at) {   /* at: the hour it arrives (14:00 normally; sooner from a test town's jump) */
  S.dh = { day: S.day, side: dhSide(), n: Math.max(6, Math.round(bossMob() * DH.share)), at, inH: Math.max(S.hour, at - 1), left: 0, came: false, called: false, out: 0, t0: 0 };
  for (const z of S.z) if (z.hp > 0 && z.roam) z.roam.until = 0;   /* roamers already out move off: no roamers on a day horde's day */
  S.nextDH = S.day + DH.every; dhWarn(at); ui();
}
function dayHordeHour() {   /* called every game hour from eventSchedule */
  if ((S.lvl || 1) < DH.lvl) return;
  if (S.nextDH == null) S.nextDH = S.day + 1;   /* a town that reaches level 3 (or a town from before) gets its first one tomorrow at the soonest */
  if (S.dh && S.dh.day !== S.day && !S.dh.came) S.dh = null;   /* a warning from a day that never came (a jump, a reload): drop it */
  if (S.day >= S.nextDH && S.hour === DH.warn && !S.dh) { if (dhBlocked()) S.nextDH = S.day + 1; else dhStart(DH.at); }
  if (S.dh && S.dh.day === S.day && !S.dh.came && quietOn()) { S.dh = null; S.nextDH = S.day + 1; logEvent('The day horde turned off the road. It is not coming today.', 'important'); ui(); }   /* half the town is down (halfDownWatch) */
  const D = S.dh; if (!D || D.day !== S.day) return;
  if (!D.called && S.hour >= D.inH) dhCallIn();
  if (!D.came && S.hour >= D.at) dhArrive();
  if (D.came && S.hour >= 20) dhDusk();
}
function dhCallIn() {   /* everyone working outside stops and comes in; nobody sets out again until it is over */
  const D = S.dh; D.called = true; let n = 0;
  for (const s of S.sv) { if (s.hp <= 0 || !s.w || ['down', 'hospital', 'away'].includes(s.mode) || inTownW(s.w)) continue; if (s.gatherAt || s.mode === 'gather' || s.purpose === 'gath-out') { s.gatherAt = null; s.activity = null; } enterFree(s, 0); n++; }
  const who = S.sv.find((q) => q.hp > 0 && /^(Lena|Marcus|Amy|Ben)\b/.test(q.name));
  note('important', `🧟 ${who ? who.name.split(' ')[0] + ': ' : ''}Everyone in. They're close`, { log: `The day horde is an hour out: ${n ? n + (n > 1 ? ' people working outside come' : ' person working outside comes') + ' in' : 'nobody is out'}.` });
}
const dhCalled = () => !!(S.dh && S.dh.day === S.day && S.dh.called && !S.dh.over);   /* no gathering outside while it is on */
function dhArrive() {
  const D = S.dh; D.came = true; D.at0 = D.at; D.pt = dhPoint(D.side); D.out = 0; D.kill0 = S.kills || 0; D.m0 = deedMark();
  const first = Math.max(1, Math.min(Math.round(D.n * DH.first), Math.max(1, mobCap() - activeZ())));
  for (let i = 0; i < first; i++) dhZombie(); D.left = D.n - first; D.gap = Math.max(20, Math.floor(DH.spread / Math.max(1, D.left)));
  SFX('alarm'); note('critical', `🧟 Day horde at the ${dhSideName[D.side]} fence · ${D.n}`, { key: 'dayhorde', log: `The day horde reaches the Haven from the ${dhSideName[D.side]}: ${first} at the fence, ${D.left} still on the road.`, threats: true, live: () => !!(S.dh && S.dh.came && !S.dh.over) }); S.alert = Math.max(S.alert || 0, 1200);
}
function dhZombie() { mobZombie(S.dh.pt); const z = S.z[S.z.length - 1]; z.dh = true; z.mob = false; S.dh.out++; }   /* z.dh: not slowed or weakened by daylight (zPw, followPath) */
function dayHordeTick() {   /* every tick, from monsterGeneration */
  const D = S.dh; if (!D || !D.came || D.over) return;
  if (D.left > 0 && tick % D.gap === 0 && activeZ() < mobCap()) { dhZombie(); D.left--; }
  if (D.left <= 0 && !S.z.some((z) => z.dh && z.hp > 0)) dhWon();
}
function dhWon() {
  const D = S.dh; D.over = true; const ren = Math.round(D.out * DH.ren), scrap = Math.round(D.out * DH.scrap), hurt = S.sv.filter((q) => q.hp > 0 && q.hp < q.max * .6).length;
  deed('dh'); { const m = D.m0; if (m && dcN('down') === m.down && dcN('die') === m.die) deed('dhDown0'); if (m && dcN('wall') === m.wall) deed('dhWall0'); }
  renownGain(ren, 'Day horde beaten'); S.mat = Math.min(scrapCap(), (S.mat || 0) + scrap);
  const hh = `${String(S.hour).padStart(2, '0')}:00`, lost = (S.fallen || []).filter((f) => f.day === S.day).length;
  showEventPopup({ title: 'Day horde beaten', text: `${D.out} down by ${hh}. ${lost ? lost + (lost > 1 ? ' people' : ' person') + ' lost.' : 'Nobody lost.'}<br><small>They came at lunch. Nobody's offering them dessert.</small>`, gains: `+${ren} renown · +${scrap} scrap${hurt ? ` · ${hurt} hurt` : ''}`, buttons: [{ label: 'OK' }] });
  logEvent && logEvent(`🛡️ The day horde is beaten: ${D.out} down. +${ren} renown, +${scrap} scrap.`); ui();
}
function dhDusk() {   /* still standing at dusk: they join the night as ordinary zombies */
  const D = S.dh; if (D.over) return; D.over = true; D.left = 0; let n = 0; for (const z of S.z) if (z.dh && z.hp > 0) { z.dh = false; n++; }
  if (n) note('important', `🌒 ${n} of the day horde still standing`, { log: `${n} from the day horde are still about at dusk. They join the night.` });
}
