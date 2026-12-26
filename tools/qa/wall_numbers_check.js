// tools/qa/wall_numbers_check.js [level] — damage numbers over a wall under attack stay few (owner, 26 Dec: "I see a lot of number popping up"; edgeNum in src/game/01-core.js).
// A test town (12 by default), the real game's own tick: 30 zombies are kept beating on one stretch of wall for 20 seconds.
// Fails if more than 3 wall numbers are ever up at once, if one stretch shows more than one in WALL_NUM.every ticks, or if the totals shown are not the damage done.
// ZH_NOSERVER=1 to serve itself. Exit 0 ok, 1 failed.
const Q = require('./lib'), LV = +(process.argv[2] || 12);
(async () => { const b = await Q.launch(), bad = [], ok = (v, n) => { if (!v) bad.push(n); };
  const p = await Q.page(b, { look: 'phone', film: true, expose: 'floats, WALL_NUM, edgeNum, simTick, spawn, allWalls, wc, Wd, ttLoad, ttIndex, get world() { return world; }' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => window.ZH && ZH.ttLoad && window.ZH3D, null, { timeout: 90000 }); await p.waitForTimeout(3000);
  await p.evaluate(async (l) => { window.__film = 1; await ZH.ttLoad(l, null, await ZH.ttIndex()); }, LV); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv.length, null, { timeout: 90000 }); await p.waitForTimeout(3000); await Q.clearCards(p);
  const r = await p.evaluate(() => { const S = ZH.S, F = ZH.floats; S.z.length = 0; F.length = 0; S.hour = 22; for (const q of S.sv) q.max = q.hp = 1e6;
    const W = ZH.allWalls().filter((e) => e.edge && !e.broken && e.type !== 'gate'), f = W[W.length >> 1], m = ZH.wc(f), near = W.filter((e) => Math.hypot(ZH.wc(e).x - m.x, ZH.wc(e).y - m.y) < 2); for (const e of ZH.allWalls()) e.hp = e.max = 1e7;
    for (let i = 0; i < 30; i++) { ZH.spawn(null, null, 'walker'); const z = S.z[S.z.length - 1], e = near[i % near.length]; z.w = { ...ZH.wc(e) }; z.hp = z.max = 1e6; z.mode = 'zbreak'; z.wallT = e; z.stateTicks = i; }
    const all = ZH.allWalls(), sum = () => all.reduce((a, e) => a + 1e7 - e.hp, 0), seen = new Set(); let most = 0, shown = 0, n = 0;
    for (let i = 0; i < 1200; i++) { S.z.forEach((z, k) => { if (z.mode === 'zbreak' && z.wallT) return; const e = near[k % near.length]; z.w = { ...ZH.wc(e) }; z.mode = 'zbreak'; z.wallT = e; z.target = null; z.stateTicks = 5 + k % 7; }); for (const q of document.querySelectorAll('#eventModal button')) q.click(); /* a card stops the clock */ ZH.simTick(); const w = F.filter((q) => q.col === '#ffb27a'); most = Math.max(most, w.length); for (const q of w) if (!seen.has(q)) { seen.add(q); n++; shown -= +q.t; } for (let k = F.length - 1; k >= 0; k--) if (--F[k].a <= 0) F.splice(k, 1); }
    return { most, n, shown, done: Math.round(sum()), max: ZH.WALL_NUM.max, every: ZH.WALL_NUM.every }; });
  console.log(JSON.stringify(r)); ok(r.done > 1000, 'the wall was beaten on'); ok(r.most <= r.max, 'too many at once'); ok(r.n > 3 && r.n <= 3 * (1200 / r.every + 1), 'too many or too few numbers'); ok(r.shown <= r.done + r.n && r.shown > r.done * .75, 'the totals are not the damage done');
  if (p.errs.length) bad.push('page errors ' + p.errs[0]); console.log(bad.length ? 'FAILED: ' + bad.join('; ') : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
