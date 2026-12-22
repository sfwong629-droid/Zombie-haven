// tools/perf/save_bench.js — how long a save takes (overnight speed study, 20 Dec 2026).
//   node tools/perf/save_bench.js [--town L20] [--ticks 3000] [--reps 40] [--prof out.json] [--check 1]
// Same fixed dice/clock as sim_hash.js. Plays --ticks, then times (median of --reps): ZH.serialize(), localStorage.setItem of that string,
// the whole saveGame() (serialize, write, the day backup on the first save of a day), JSON.parse of the save, and prints the save's sha1,
// so a faster serialize can be checked to give the SAME string (--check 1 also compares 200 saves taken over 6000 more ticks).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), crypto = require('crypto');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const TOWN = A.town || 'L20', TICKS = +(A.ticks || 3000), REPS = +(A.reps || 40), BASE = process.env.ZH_BASE || 'http://localhost:8765', ROOT = path.resolve(__dirname, '..', '..');
(async () => {
  const b = await chromium.launch({ args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  const bak = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/testtowns', TOWN + '.json'), 'utf8')); const sv = bak.save || bak;
  const save = JSON.stringify({ ...sv, sid: 'import', time: 1766000000000 });
  await p.addInitScript((s) => { window.ZH_NO_LOAD_WAIT = 1; try { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); const o = JSON.parse(localStorage.getItem('zombieHavenOpts') || '{}'); o.meAsked = 1; localStorage.setItem('zombieHavenOpts', JSON.stringify(o)); } catch (e) { /* */ }
    let x = 12345; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    const D0 = 1766000000000; let fakeNow = D0; Date.now = () => fakeNow; window.__setNow = (t) => { fakeNow = t; };
    window.requestAnimationFrame = () => 0; const q = [];
    window.setTimeout = (fn, ms, ...a) => { if (typeof fn !== 'function') return 0; q.push({ t: (window.__tick || 0) + Math.ceil((ms || 0) * 60 / 1000), fn, a }); return q.length; };
    window.setInterval = () => 0;
    window.__flush = () => { for (let i = 0; i < q.length; i++) { const e = q[i]; if (e && e.t <= (window.__tick || 0)) { q[i] = null; try { e.fn(...e.a); } catch (err) { /* */ } } } }; }, save);
  await p.goto(BASE + '/index.html?3d=1&play=1');
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv && ZH.S.sv.length > 0 && window.ZHG, null, { timeout: 300000 });
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const S = ZH.S; S.introOff = true; ZH.showEventPopup = () => {}; S.hour = 10; });
  const run = (n, every) => p.evaluate(([n, every]) => { const D0 = 1766000000000, H = []; for (let i = 0; i < n; i++) { window.__tick = ZHG.tick(); __setNow(D0 + window.__tick * 1000 / 60); __flush(); ZH.step(1); if (every && i % every === 0) H.push(ZH.serialize()); } return H; }, [n, every]);
  await run(TICKS, 0);
  const cdp = await p.context().newCDPSession(p);
  if (A.prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 100 }); await cdp.send('Profiler.start'); }
  const r = await p.evaluate((REPS) => { const pn = performance.now.bind(performance), med = (a) => a.sort((x, y) => x - y)[a.length >> 1], T = { ser: [], set: [], save: [], parse: [] }; let s = '';
    for (let i = 0; i < REPS; i++) { let t = pn(); s = ZH.serialize(); T.ser.push(pn() - t); t = pn(); localStorage.setItem('zhBenchKey', s); T.set.push(pn() - t); t = pn(); JSON.parse(s); T.parse.push(pn() - t); ZH.S.bakDay = -1; t = pn(); ZH.saveGame(); T.save.push(pn() - t); }
    localStorage.removeItem('zhBenchKey'); return { bytes: s.length, s, ser: med(T.ser), set: med(T.set), save: med(T.save), parse: med(T.parse) }; }, REPS);
  if (A.prof) fs.writeFileSync(A.prof, JSON.stringify((await cdp.send('Profiler.stop')).profile));
  const strip = (s) => s.replace(/"(time|savedAt|lastSave|shotAt|exported)":\d+/g, '');
  console.log(`${TOWN} save ${(r.bytes / 1024).toFixed(1)}KB sha ${crypto.createHash('sha1').update(strip(r.s)).digest('hex').slice(0, 12)} | serialize ${r.ser.toFixed(2)} ms | setItem ${r.set.toFixed(2)} ms | JSON.parse ${r.parse.toFixed(2)} ms | saveGame (with day backup) ${r.save.toFixed(2)} ms (median of ${REPS})`);
  if (A.check === '1') { const H = await run(6000, 30); const h = crypto.createHash('sha1'); for (const s of H) h.update(strip(s)); console.log(`check: ${H.length} saves over 6000 ticks, sha ${h.digest('hex').slice(0, 12)}`); }
  if (errs.length) console.log('page errors', errs.slice(0, 5));
  await b.close();
})();
