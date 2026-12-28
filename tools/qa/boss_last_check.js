// tools/qa/boss_last_check.js — the shape of a level's boss night (owner, 25 Dec: "Yes, build it"; before that 3D.269, 21 Nov, "the boss comes last").
// Case 1, a town that keeps killing (level 8, horde 88): at 21:00 the first group and the boss, who stops on the road short of the fence; no more come until he
// roars; once enough of the ones he sent are down he comes himself and nobody else comes from the road (from level 14 the rest follow him: case 6). Case 2, a town that kills nothing: he still comes, at 02:00.
// Case 3: somebody hits him on the road: he comes at once with the rest behind him. Case 4: when he falls the horde breaks. Case 5: at 21:00 a trap on his way makes him limp.
// Case 6 (27 Dec): at level 14 the rest walk in behind him when he comes, at 13 they don't; and his health goes by the level (BN.hp), only on a boss night of the level's own.
// Serve the repo first (python3 -m http.server 8765). Exit 0 ok, 1 failed.
const Q = require('./lib');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, expose: 'bossMob, fenceGap, bossBody' }); await Q.newGame(p); await Q.clearCards(p);
  const r = await p.evaluate(() => { const S = ZH.S, out = {}; for (const q of S.sv) { q.max = q.hp = 99999; q.mode = 'away'; }
    const mobs = () => S.z.filter((z) => z.mob && z.hp > 0), boss = () => S.z.find((z) => z.type === 'boss' && z.hp > 0);
    const start = (lvl = 8) => { S.z.length = 0; S.bossOn = null; S.vanguard = null; S.mobLeft = 0; S.calmUntil = 0; S.lvl = lvl; S.day = 30; S.nextBoss = 30; S.hour = 21; S.nextRaid = 1e9; S.grace = 0; S.graceUntil = 0; ZH.eventSchedule(); };
    const run = (n, h, stop) => { for (let i = 0; i < n && !stop(); i++) { for (const q of S.sv) { q.mode = 'away'; q.target = null; } ZH.step(20); S.hour = h; S.day = h < 12 ? 31 : 30; } };
    /* 1. a town that keeps killing */
    start(); out.mob = ZH.bossMob(); out.first = mobs().length + (S.col ? S.col.q : 0); out.boss0 = !!boss(); out.left0 = S.vanguard ? S.vanguard.left : -1;
    const z = boss(); let before = null; run(600, 21, () => { if (!z.held) before = S.vanguard.left; return z.held; }); out.held = !!z.held; out.gap = ZH.fenceGap(z.w); out.leftBefore = before;
    const at = { ...z.w }; run(150, 21, () => false); out.moved = Math.hypot(z.w.x - at.x, z.w.y - at.y); out.leftAfterRoar = S.vanguard ? S.vanguard.left : -1; out.standing = mobs().length;
    { let k = Math.ceil(out.mob / 3); for (const q of S.z) if (q.mob && q.hp > 0 && k-- > 0) q.hp = 0; S.z = S.z.filter((q) => q.hp > 0); } ZH.step(25); out.comes = !!z.come; out.vanAfter = !!S.vanguard; out.mobLeft = S.mobLeft; out.q = S.col ? S.col.q : 0; out.bossOn = S.bossOn != null;
    const n0 = mobs().length; run(60, 22, () => false); out.more = mobs().length - n0;
    /* 4. he falls: the horde breaks */
    S.bossKills = (S.bossKills || 0) + 1; for (const q of S.z) if (q.boss) q.hp = 0; S.z = S.z.filter((q) => q.hp > 0 || q.boss); ZH.step(40); out.mobAfterKill = mobs().length; out.bossOnAfter = S.bossOn != null;
    /* 2. a town that kills nothing */
    start(); const z2 = boss(); run(120, 23, () => false); out.early = !!z2.come; for (let i = 0; i < 1001 && S.hour === 23; i++) ZH.step(1);   /* to the start of an hour: it could strike 2 during the look at 01:00 */ S.day = 31; S.hour = 1; run(20, 1, () => false); out.at1 = !!z2.come; S.hour = 2; ZH.step(2); out.at2 = !!z2.come;
    /* 3. hit on the road */
    start(); const z3 = boss(); run(600, 21, () => z3.held); z3.hp -= 1; ZH.step(1); out.scratch = !!z3.come; const left = S.vanguard ? S.vanguard.left + (S.col ? S.col.q : 0) : -1; { const q = S.sv[0]; q.mode = 'attack'; q.target = z3; } ZH.step(1); out.hurt = !!z3.come; out.hurtLeft = S.mobLeft; out.hurtWant = left;
    /* 5. a trap set at 21:00 on his way */
    z3.trs = [[Math.floor(z3.w.x), Math.floor(z3.w.y)]]; ZH.step(10); out.limp = !!z3.lmp;
    /* 6. from level 14 the rest come behind him; his health by level */
    for (const l of [13, 14]) { start(l); const q = boss(); run(600, 21, () => q.held); const rest = S.vanguard.left + (S.col ? S.col.q : 0); S.day = 31; S.hour = 2; ZH.step(2); out['rest' + l] = [!!q.come, rest, S.mobLeft]; }
    { const u = S.sv.map((q) => q.mode); S.halfDownAt = 0; S.quietUntil = 0; for (const q of S.sv) q.mode = 'down'; const m0 = S.mobLeft, h = ZH.halfDownWatch(); out.mercy = [h, m0, S.mobLeft]; S.mobLeft = 50; const h2 = ZH.halfDownWatch(); out.mercy2 = [h2, S.mobLeft]; S.quietUntil = 0; S.graceUntil = 0; S.sv.forEach((q, i) => { q.mode = u[i]; }); }
    /* the breather came yesterday and can't come again yet: half down before he comes, and still nobody follows him */
    { start(14); const q = boss(); run(600, 21, () => q.held); S.halfDownAt = 99; S.quietUntil = 0; for (const s of S.sv) s.mode = 'down'; S.day = 31; S.hour = 2; ZH.step(1); out.mercy3 = [!!q.come, S.mobLeft]; S.halfDownAt = 0; for (const s of S.sv) s.mode = 'away'; }
    /* a weaker boss shrugs off as much on the road as before */
    { start(11); const q = boss(); run(600, 21, () => q.held); const full = q.max / q.hk; q.hp = q.max - full * .13; ZH.step(1); const a = !!q.come; q.hp = q.max - full * .17; ZH.step(1); out.sore = [a, !!q.come]; }
    out.hp = [8, 11, 13, 14, 15].map((l) => { S.lvl = l; S.lastBoss = null; const n = S.z.length, a = ZH.bossBody('mutant', true).z.max, c = ZH.bossBody('mutant').z.max; S.z.length = n; return [l, +(a / c).toFixed(2)]; });
    return out; });
  console.log(JSON.stringify(r)); const bad = [];
  if (!r.boss0) bad.push('no boss on the road at 21:00');
  if (r.first + r.left0 !== r.mob) bad.push('the first group and the rest do not add up (' + r.first + ' + ' + r.left0 + ' of ' + r.mob + ')');
  if (!r.held || r.gap < 4 || r.moved > .5) bad.push('he does not wait on the road short of the fence (gap ' + r.gap + ', moved ' + r.moved + ')');
  if (r.leftBefore !== r.left0 || !(r.leftAfterRoar < r.left0)) bad.push('the rest did not wait for his roar (' + r.left0 + ', ' + r.leftBefore + ', ' + r.leftAfterRoar + ')');
  if (!r.comes || r.vanAfter || r.mobLeft || r.q || r.more > 0 || !r.bossOn) bad.push('with enough put down he should come himself and nobody after him');
  if (r.early || r.at1 || !r.at2) bad.push('a town that kills nothing should meet him at 02:00');
  if (!r.hurt || r.hurtLeft !== r.hurtWant) bad.push('hit on the road he should come at once with the rest behind him (' + r.hurtLeft + ' of ' + r.hurtWant + ')');
  if (r.scratch) bad.push('a scratch from a trap on the road brought him in');
  if (!r.limp) bad.push('a trap on his way did not make him limp');
  if (r.mobAfterKill !== 0 || r.bossOnAfter) bad.push('the horde did not break when the boss fell');
  if (!r.rest13[0] || r.rest13[2] !== 0 || !r.rest14[0] || !r.rest14[1] || r.rest14[2] < r.rest14[1] - 2) bad.push('at level 14 the rest should follow him, at 13 not (' + r.rest13 + '; ' + r.rest14 + ')');
  if (!r.mercy[0] || !r.mercy[1] || r.mercy[2] !== 0) bad.push('with half the town down the rest should stay away (' + r.mercy + ')');
  if (r.mercy2[0] || r.mercy2[1] !== 0 || !r.mercy3[0] || r.mercy3[1] !== 0) bad.push('half down again within three days: the rest should still stay away (' + r.mercy2 + '; ' + r.mercy3 + ')');
  if (r.sore[0] || !r.sore[1]) bad.push('the weaker boss should take as much on the road as before (' + r.sore + ')');
  if (JSON.stringify(r.hp) !== '[[8,0.65],[11,0.55],[13,0.75],[14,0.9],[15,1]]') bad.push('his health by level is off: ' + JSON.stringify(r.hp));
  if (p.errs.length) bad.push('page errors: ' + p.errs.slice(0, 3));
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: he waits on the road and roars them in, comes himself when enough are down, or at 02:00 or when hit, limps from a trap, and the horde breaks when he falls'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
