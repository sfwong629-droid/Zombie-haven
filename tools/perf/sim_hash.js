// tools/perf/sim_hash.js — the "gameplay unchanged" gate for speed work (overnight speed study, 20 Dec 2026).
//   node tools/perf/sim_hash.js [--town L20] [--scen day|night|horde300|long] [--ticks 6000] [--every 500] [--out f.json] [--qs '&x=1']
// Loads a test town, fixes the dice (Math.random), the clock (Date.now follows the game tick) and timers (run on game ticks), never draws,
// and steps the game, printing a fingerprint of the whole saved town (ZH.serialize, minus the wall-clock fields) every --every ticks, and
// the sim's own time per tick. Two builds with the same fingerprints played the same game, tick for tick.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), crypto = require('crypto');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const TOWN = A.town || 'L20', SCEN = A.scen || 'day', TICKS = +(A.ticks || 6000), EVERY = +(A.every || 500), BASE = process.env.ZH_BASE || 'http://localhost:8765', ROOT = path.resolve(__dirname, '..', '..');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  const bak = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/testtowns', TOWN + '.json'), 'utf8')); const sv = bak.save || bak;
  const save = JSON.stringify({ ...sv, sid: 'import', time: 1766000000000 });
  await p.addInitScript((s) => { window.ZH_NO_LOAD_WAIT = 1; try { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); const o = JSON.parse(localStorage.getItem('zombieHavenOpts') || '{}'); o.meAsked = 1; localStorage.setItem('zombieHavenOpts', JSON.stringify(o)); } catch (e) { /* */ }
    let x = 12345, y = 777, rc = 0; window.__inSim = false; Math.random = () => { if (!window.__inSim) { y = (y * 1103515245 + 12345) % 2147483648; return y / 2147483648; } rc++; x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    /* speed study (zombies, 20 Dec): the game's dice (the scenario set-up, the timers run on ticks, ZH.step) come from one fixed stream, reset when
       the scenario starts; anything else that throws dice (the loading screen, a fetch landing between two batches of ticks, at wall-clock-dependent
       moments) gets a second stream, so it cannot shift the game's dice. Before this, horde300 gave different fingerprints run to run on one build. */
    window.__reseed = () => { x = 12345; rc = 0; }; window.__rc = () => rc;
    const D0 = 1766000000000; let fakeNow = D0; Date.now = () => fakeNow; window.__setNow = (t) => { fakeNow = t; };
    window.requestAnimationFrame = () => 0;   /* never draws: the 3D side cannot touch the game */
    const q = []; const st = window.setTimeout.bind(window); window.__realST = st; window.__tq = q;
    window.setTimeout = (fn, ms, ...a) => { if (typeof fn !== 'function') return 0; q.push({ t: (window.__tick || 0) + Math.ceil((ms || 0) * 60 / 1000), fn, a }); return q.length; };
    window.setInterval = () => 0;
    window.__flush = () => { for (let i = 0; i < q.length; i++) { const e = q[i]; if (e && e.t <= (window.__tick || 0)) { q[i] = null; try { e.fn(...e.a); } catch (err) { /* */ } } } }; }, save);
  await p.goto(BASE + '/index.html?3d=1&play=1' + (A.qs || ''));
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv && ZH.S.sv.length > 0 && window.ZHG, null, { timeout: 300000 });
  await p.waitForTimeout(1500);
  await p.evaluate((SCEN) => { __reseed(); __inSim = true; const S = ZH.S; S.introOff = true; ZH.showEventPopup = () => {};
    if (SCEN === 'night') { S.hour = 19; }
    if (SCEN === 'day') { S.hour = 10; }
    const m = /^horde(\d+)$/.exec(SCEN); if (m) { S.hour = 22; for (const q of S.sv) { q.max = q.hp = 99999; } for (let i = 0; i < +m[1]; i++) ZH.spawn(null, null, ['walker', 'runner', 'walker', 'burnt'][i % 4]); for (const z of S.z) { z.max = z.hp = 1e7; } } __inSim = false; }, SCEN);
  if (A.settle) await p.waitForTimeout(+A.settle);   /* speed study (zombies): let model / asset loads started by the spawns finish first (their callbacks otherwise land at wall-clock-dependent ticks) */
  const strip = (s) => s.replace(/"(time|savedAt|lastSave|shotAt|exported)":\d+/g, '');
  const out = { town: TOWN, scen: SCEN, marks: [], ms: [] };
  const D0 = 1766000000000; const cdp = await p.context().newCDPSession(p);
  if (A.prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 400 }); await cdp.send('Profiler.start'); }
  for (let t = 0; t < TICKS; t += EVERY) {
    const r = await p.evaluate(([n, D0]) => { const pn = performance.now.bind(performance); let ms = 0, worst = 0;
      for (let i = 0; i < n; i++) { window.__tick = ZHG.tick(); __setNow(D0 + window.__tick * 1000 / 60); __inSim = true; __flush(); const t0 = pn(); ZH.step(1); const d = pn() - t0; __inSim = false; ms += d; if (d > worst) worst = d; }
      __setNow(D0 + ZHG.tick() * 1000 / 60); if (window.gc) gc(); const s = ZH.serialize(); return { rc: __rc(), s, ms, worst, tick: ZHG.tick(), day: ZH.S.day, hour: ZH.S.hour, z: ZH.S.z.length, sv: ZH.S.sv.length, heap: performance.memory.usedJSHeapSize }; }, [EVERY, D0]);
    const h = crypto.createHash('sha1').update(strip(r.s)).digest('hex').slice(0, 12);
    out.marks.push({ tick: r.tick, h, rc: r.rc, day: r.day, hour: r.hour, z: r.z, sv: r.sv, bytes: r.s.length, heapMB: +(r.heap / 1e6).toFixed(1) }); out.ms.push([r.ms / EVERY, r.worst]);
    console.log(`tick ${r.tick} rc${r.rc} d${r.day} h${r.hour} z${r.z} sv${r.sv} ${h} | sim ${(r.ms / EVERY).toFixed(3)} ms/tick worst ${r.worst.toFixed(1)} | save ${(r.s.length / 1024).toFixed(0)}KB heap ${(r.heap / 1e6).toFixed(0)}MB`);
    if (A.dump) fs.writeFileSync(A.dump + '_' + r.tick + '.json', strip(r.s));
  }
  if (A.prof) fs.writeFileSync(A.prof, JSON.stringify((await cdp.send('Profiler.stop')).profile));
  if (errs.length) console.log('page errors', errs.slice(0, 5));
  out.errs = errs.slice(0, 5); if (A.out) fs.writeFileSync(A.out, JSON.stringify(out));
  await b.close();
})();
