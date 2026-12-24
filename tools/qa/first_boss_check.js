// tools/qa/first_boss_check.js — 3D.299 (overnight branch, W183 first-30-minute fix 5): the first small boss night at about minute 20 to 25.
// A new game: runs the game's hourly schedule from day 1 08:00 and notes when the first horde starts, how big it is, and the boss's softening.
// Minutes of open play = game hours x 17 s. Wanted: minute 20 to 26, a horde of at most 24, the gentle era-1 boss,
// also in a town that is already level 3 by then (most are); its second boss night is the level's own (56).
// Serve the repo first (python3 -m http.server 8765). Exit 0 ok, 1 failed.
const Q = require('./lib');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844 }); await Q.newGame(p); await Q.clearCards(p);
  const r = await p.evaluate(() => { const S = ZH.S, out = { nextBoss: S.nextBoss, day0: S.day, hour0: S.hour };
    let hrs = 0; for (let d = S.day; d <= 8 && !out.at; d++) for (let h = d === out.day0 ? out.hour0 : 0; h < 24; h++) { S.day = d; S.hour = h; ZH.eventSchedule();
      if (S.vanguard && !out.at) { out.at = d + ':' + h; out.hours = hrs; out.min = Math.round(hrs * 17 / 60); out.mob = S.vanguard.mob; break; } hrs++; }
    return out; });
  const r3 = await p.evaluate(() => { const S = ZH.S, night = () => { S.day = S.nextBoss; S.hour = 21; S.vanguard = null; S.bossOn = null; S.z.length = 0; ZH.eventSchedule(); const n = S.vanguard && S.vanguard.mob; S.vanguard = null; ZH.spawnBoss(null, false, { mob: n, left: 0 }); const z = S.z.find((q) => q.type === 'boss'); return { n, hp: z && z.max }; };
    S.lvl = 3; delete S.bossDay; delete S.firstBoss; const a = night(), b = night(); return { a, b }; }); console.log(JSON.stringify(r3));
  console.log(JSON.stringify(r)); const bad = []; if (!(r3.a.n <= 24) || !(r3.a.hp < r3.b.hp)) bad.push('a level 3 town\'s first boss night: ' + JSON.stringify(r3)); if (r3.b.n !== 56) bad.push('its second: ' + r3.b.n);
  if (r.nextBoss !== 4) bad.push('a new game has its first boss on day ' + r.nextBoss + ' (wanted 4)');
  if (!r.at) bad.push('no boss night by day 8'); else { if (r.min < 20 || r.min > 26) bad.push('first boss night at minute ' + r.min + ' (wanted 20 to 26)'); if (r.mob > 24) bad.push('first horde ' + r.mob + ' (wanted at most 24)'); }
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: the first boss night starts at minute ' + r.min + ' of open play with a horde of ' + r.mob); if (p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await b.close(); process.exit(bad.length ? 1 : 0);
})();
