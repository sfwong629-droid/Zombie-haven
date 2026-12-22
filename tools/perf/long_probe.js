// tools/perf/long_probe.js — what grows in a long game (overnight speed study, 20 Dec 2026).
//   node tools/perf/long_probe.js [--town L9] [--days 10] [--scen day] [--snap 0|1] [--out f.json] [--render 0|1]
// Same fixed dice/clock/timers as sim_hash.js. Runs the town --days game days (24,000 ticks each) and after each day prints:
//   the size of every key of the save (JSON chars, top 12 + the growing ones), the save's total size, the JS heap after gc,
//   and the size of the game's module-level lists/maps/sets (read through a small hook added to js/game.js as it is served).
//   --snap 1 also takes a heap snapshot after day 1 and at the end and lists what grew, by constructor (count and bytes).
//   --render 1 draws one 3D frame every 40 ticks (the 3D side's own caches, three.js geometries/textures in renderer.info).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const TOWN = A.town || 'L9', DAYS = +(A.days || 10), SCEN = A.scen || 'day', BASE = process.env.ZH_BASE || 'http://localhost:8765', ROOT = path.resolve(__dirname, '..', '..'), RENDER = A.render === '1';
const COLL = 'IMG pixelCache floats textCache tagCache HEART_LOG lvBursts corpses shots spits hitFx POST_ART bossDefs radioQ alerts hubSeen FARM_SALV genRun BARK_LAST cmdCd ORD_FX fallen petSheets eventQueue SH_FX doneFx defPlan CUT_RUBBLE pointers edgePlan'.split(' ');
const HOOK = 'window.__probe = () => { const n = (v) => (v == null ? -1 : v instanceof Map || v instanceof Set ? v.size : Array.isArray(v) ? v.length : typeof v === "object" ? Object.keys(v).length : -2); const o = {}; '
  + COLL.map((k) => `try { o.${k} = n(${k}); } catch (e) { o.${k} = 'x'; }`).join(' ') + ' return o; }; ';
async function snap(cdp) { const chunks = []; const h = (e) => chunks.push(e.chunk); cdp.on('HeapProfiler.addHeapSnapshotChunk', h); await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false }); cdp.off('HeapProfiler.addHeapSnapshotChunk', h);
  const s = JSON.parse(chunks.join('')), m = s.snapshot.meta, F = m.node_fields.length, it = m.node_fields.indexOf('type'), iname = m.node_fields.indexOf('name'), isz = m.node_fields.indexOf('self_size'), types = m.node_types[0], out = {};
  for (let i = 0; i < s.nodes.length; i += F) { const t = types[s.nodes[i + it]]; const k = t === 'object' || t === 'closure' ? t + ':' + s.strings[s.nodes[i + iname]] : t; const e = out[k] || (out[k] = [0, 0]); e[0]++; e[1] += s.nodes[i + isz]; } return out; }
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.route(/js\/game\.js/, async (r) => { const t = await (await r.fetch()).text(); r.fulfill({ body: t.replace('window.ZH = { BUILD_TAG,', HOOK + 'window.ZH = { BUILD_TAG,'), contentType: 'application/javascript' }); });
  const bak = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/testtowns', TOWN + '.json'), 'utf8')); const sv = bak.save || bak;
  const save = JSON.stringify({ ...sv, sid: 'import', time: 1766000000000 });
  await p.addInitScript(([s, RENDER]) => { window.ZH_NO_LOAD_WAIT = 1; try { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); const o = JSON.parse(localStorage.getItem('zombieHavenOpts') || '{}'); o.meAsked = 1; localStorage.setItem('zombieHavenOpts', JSON.stringify(o)); } catch (e) { /* */ }
    let x = 12345; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    const D0 = 1766000000000; let fakeNow = D0; Date.now = () => fakeNow; window.__setNow = (t) => { fakeNow = t; };
    const rq = []; window.__rq = rq; window.requestAnimationFrame = RENDER ? (cb) => { rq.push(cb); return rq.length; } : () => 0;
    const q = []; window.__tq = q;
    window.setTimeout = (fn, ms, ...a) => { if (typeof fn !== 'function') return 0; q.push({ t: (window.__tick || 0) + Math.ceil((ms || 0) * 60 / 1000), fn, a }); return q.length; };
    window.setInterval = () => 0;
    window.__flush = () => { for (let i = 0; i < q.length; i++) { const e = q[i]; if (e && e.t <= (window.__tick || 0)) { q[i] = null; try { e.fn(...e.a); } catch (err) { /* */ } } } }; }, [save, RENDER]);
  await p.goto(BASE + '/index.html?3d=1&play=1');
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv && ZH.S.sv.length > 0 && window.ZHG, null, { timeout: 300000 });
  await p.waitForTimeout(1500);
  await p.evaluate((SCEN) => { const S = ZH.S; S.introOff = true; ZH.showEventPopup = () => {}; if (SCEN === 'day') S.hour = 10; }, SCEN);
  const cdp = await p.context().newCDPSession(p); const rows = []; let s0 = null;
  for (let d = 0; d <= DAYS; d++) {
    const r = await p.evaluate(([n, RENDER]) => { const D0 = 1766000000000; for (let i = 0; i < n; i++) { window.__tick = ZHG.tick(); __setNow(D0 + window.__tick * 1000 / 60); __flush(); ZH.step(1);
        if (RENDER && i % 40 === 0) { const q = __rq.splice(0); for (const cb of q) cb(performance.now()); } }
      __setNow(D0 + ZHG.tick() * 1000 / 60); if (window.gc) gc(); const S = ZH.S, str = ZH.serialize(), J = JSON.parse(str), keys = {};
      for (const k in J.S) keys['S.' + k] = JSON.stringify(J.S[k]).length; for (const k in J) if (k !== 'S') keys[k] = JSON.stringify(J[k]).length;
      const R = window.ZH3D && ZH3D.renderer ? ZH3D.renderer.info.memory : null;
      return { day: S.day, tick: ZHG.tick(), bytes: str.length, heap: performance.memory.usedJSHeapSize, keys, coll: window.__probe(), gl: R ? { geo: R.geometries, tex: R.textures } : null, sv: S.sv.length, z: S.z.length }; }, [d === 0 ? 0 : 24000, RENDER]);
    rows.push(r); if (d === 1 && A.snap === '1') s0 = await snap(cdp);
    const top = Object.entries(r.keys).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => k + ' ' + (v / 1024).toFixed(1) + 'K').join(', ');
    console.log(`day ${r.day} sv${r.sv} z${r.z} save ${(r.bytes / 1024).toFixed(1)}KB heap ${(r.heap / 1e6).toFixed(1)}MB ${r.gl ? 'gl ' + JSON.stringify(r.gl) : ''} | ${top}`);
    console.log('   coll ' + JSON.stringify(r.coll));
  }
  const a = rows[1] || rows[0], z = rows[rows.length - 1], nd = Math.max(1, z.day - a.day);
  const g = Object.keys({ ...a.keys, ...z.keys }).map((k) => [k, (z.keys[k] || 0) - (a.keys[k] || 0), z.keys[k] || 0]).filter((x) => x[1] !== 0).sort((x, y) => y[1] - x[1]);
  console.log(`\nsave keys that changed from day ${a.day} to day ${z.day} (chars, per day, now):`); for (const [k, dlt, now] of g.slice(0, 30)) console.log(`  ${k.padEnd(22)} ${String(dlt).padStart(8)} ${(dlt / nd).toFixed(0).padStart(7)}/day  now ${now}`);
  const gc = Object.keys(z.coll).filter((k) => z.coll[k] !== a.coll[k]).map((k) => `${k} ${a.coll[k]}->${z.coll[k]}`); console.log('collections that changed: ' + gc.join(', '));
  if (A.snap === '1' && s0) { const s1 = await snap(cdp); const d = Object.keys(s1).map((k) => [k, s1[k][0] - ((s0[k] || [0])[0]), s1[k][1] - ((s0[k] || [0, 0])[1])]).sort((x, y) => y[2] - x[2]);
    console.log('\nheap growth by constructor (count, bytes):'); for (const x of d.slice(0, 25)) console.log(`  ${x[0].slice(0, 60).padEnd(60)} ${String(x[1]).padStart(8)} ${String(x[2]).padStart(10)}`); }
  if (errs.length) console.log('page errors', errs.slice(0, 5));
  if (A.out) fs.writeFileSync(A.out, JSON.stringify(rows));
  await b.close();
})();
