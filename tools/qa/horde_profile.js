// tools/qa/horde_profile.js TOWN [N=300] [TICKS=600] — where the simulation's time goes with a big horde (overnight horde run, 20 Dec 2026).
// Loads a test town (L12..L20) or a backup, puts N zombies of mixed kinds round the town at 22:00, then runs TICKS steps of the game (no
// drawing in between) under the browser's CPU profiler and prints the functions with the most self time and the slowest single steps.
// Serve the repo first (ZH_BASE). Env GOD=1 keeps everyone in town on their feet.
const Q = require('./lib'); const fs = require('fs'), path = require('path');
const arg = process.argv[2] || 'L17', N = +(process.argv[3] || 300), TICKS = +(process.argv[4] || 600);
const file = /^L\d+$/.test(arg) ? path.join(__dirname, '../../assets/testtowns', arg + '.json') : arg;
const BAK = JSON.parse(fs.readFileSync(file, 'utf8'));
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '' }); const cdp = await p.context().newCDPSession(p);
  const sv = BAK.save || BAK; sv.S.testTown = { lvl: sv.S.lvl, build: 'prof' }; const save = JSON.stringify({ ...sv, sid: 'import', time: Date.now() });
  await p.addInitScript((s) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); sessionStorage.setItem('zhPut', '1'); } } catch (e) { /* */ } }, save);
  await p.goto(Q.BASE + '/index.html?3d=1&play=1');
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 300000 }); await p.waitForTimeout(4000);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); const l = document.getElementById('lkSw'); if (l) l.click(); }); await Q.clearCards(p);
  await p.evaluate(([n, god]) => { const S = ZH.S, W = ZH.world, Wd = ZH.Wd, Z = Wd.WALLZONE; S.hour = 22; for (const z of S.z) z.hp = 0;
    const kinds = Object.keys(ZH.zombieTypes).filter((k) => ZH.zombieTypes[k].name && !['boss', 'raider', 'dog', 'alpha'].includes(k) && (ZH.zombieTypes[k].hp || 0) < 200);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, t = Wd.nearestWalkable(W, Math.round((Z.x0 + Z.x1) / 2 + Math.cos(a) * ((Z.x1 - Z.x0) / 2 + 4)), Math.round((Z.y0 + Z.y1) / 2 + Math.sin(a) * ((Z.y1 - Z.y0) / 2 + 4))); if (t) ZH.spawn(t.x, t.y, kinds[i % kinds.length]); }
    if (god) for (const q of S.sv) { q.max = q.hp = 99999; } }, [N, !!process.env.GOD]);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
  const st = await p.evaluate((T) => { const S = ZH.S, out = []; const t0 = performance.now(); for (let i = 0; i < T; i++) { const a = performance.now(); ZH.simTick(); out.push([performance.now() - a, ZH.tick]); } const tot = performance.now() - t0;
    out.sort((x, y) => y[0] - x[0]); return { tot: Math.round(tot), per: +(tot / T).toFixed(2), slow: out.slice(0, 8).map(([d, t]) => Math.round(d) + 'ms@tick' + t + '(%' + [30, 60, 100, 120, 240, 300, 450, 1000].filter((m) => t % m === 0).join(',') + ')'), z: S.z.filter((z) => z.hp > 0).length, hour: S.hour }; }, TICKS);
  const { profile } = await cdp.send('Profiler.stop');
  const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n])); const dt = profile.timeDeltas; const cnt = new Map();
  profile.samples.forEach((id, i) => cnt.set(id, (cnt.get(id) || 0) + (dt[i] || 0)));
  for (const [id, us] of cnt) { const n = byId.get(id), f = n.callFrame, k = (f.functionName || '(anon)') + ' ' + path.basename(f.url || '') + ':' + (f.lineNumber + 1); self.set(k, (self.get(k) || 0) + us); }
  const tot = [...self.values()].reduce((a, c) => a + c, 0);
  console.log(arg, 'zombies', N, 'ticks', TICKS, JSON.stringify(st));
  for (const [k, us] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(String((us / tot * 100).toFixed(1)).padStart(5) + '%', Math.round(us / 1000) + 'ms', k);
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(profile));
  await b.close(); })().catch((e) => { console.log('ERROR', e.stack || e); process.exit(3); });
