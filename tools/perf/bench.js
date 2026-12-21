// tools/perf/bench.js — frame-time bench under heavy load (overnight speed study, 20 Dec 2026).
//   node tools/perf/bench.js [--town L20] [--scen day|night|horde300|horde500|sh] [--frames 240] [--warm 60] [--render 1|0] [--prof out.json] [--tag x] [--qs '&x=1']
// Loads a test town (assets/testtowns/<town>.json) into the real 3D game, drives the screen's frame clock by hand at 30 frames a second
// (1x speed: two game ticks a frame, like a phone), and times each frame on the page's own clock: all of it, the 3D part (ZH3D.frame) and the
// WebGL submit inside it (renderer.render). The cloud has no graphics card (software WebGL), so the 'gl' column is not a phone number; 'cpu'
// (frame minus GL submit) is the JavaScript work a phone's CPU does too. Also: draw calls, triangles, JS heap, save size and save time.
// The dice are fixed (Math.random seeded), so two builds see the same game. Serve the repo first (python3 -m http.server 8765).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const TOWN = A.town || 'L20', SCEN = A.scen || 'day', FR = +(A.frames || 240), WARM = +(A.warm || 60), RENDER = A.render !== '0', BASE = process.env.ZH_BASE || 'http://localhost:8765';
const ROOT = path.resolve(__dirname, '..', '..');
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };
const avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.text().startsWith('[[')) console.log(m.text().slice(2)); });
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  const bak = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/testtowns', TOWN + '.json'), 'utf8')); const sv = bak.save || bak;
  const save = JSON.stringify({ ...sv, sid: 'import', time: sv.time || Date.now() });
  await p.addInitScript((s) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); sessionStorage.setItem('zhPut', '1'); const o = JSON.parse(localStorage.getItem('zombieHavenOpts') || '{}'); o.meAsked = 1; o.tips = false; localStorage.setItem('zombieHavenOpts', JSON.stringify(o)); } } catch (e) { /* */ } }, save);
  /* fixed dice from the very start (so the town loads the same way every run) */
  await p.addInitScript(() => { let x = 12345; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; });
  const tLoad = Date.now(); await p.goto(BASE + '/index.html?3d=1&play=1' + (A.qs || ''));
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size && ZH3D.ready, null, { timeout: 300000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await p.waitForTimeout(1000);
  const loadS = (Date.now() - tLoad) / 1000;
  await p.evaluate(() => { for (let i = 0; i < 8; i++) { const bs = [...document.querySelectorAll('#eventModal .evBox:not(.liveCard) button')]; if (!bs.length) break; (bs.find((x) => /got it|ok|good|later|no more|close|accept/i.test(x.textContent)) || bs[bs.length - 1]).click(); } });
  /* the hand-driven clock */
  await p.evaluate((RENDER) => { const pn = performance.now.bind(performance); window.__pn = pn; window.__VT = { q: [], t: pn() }; const d0 = Date.now(), v0 = __VT.t;
    window.requestAnimationFrame = (cb) => { __VT.q.push(cb); return __VT.q.length; }; performance.now = () => __VT.t; Date.now = () => Math.round(d0 + (__VT.t - v0));
    const R = ZH3D.renderer, r0 = R.render, f0 = ZH3D.frame; window.__M = { r3d: 0, gl: 0 };
    R.render = function () { const t = pn(); try { return RENDER ? r0.apply(this, arguments) : undefined; } finally { __M.gl += pn() - t; } };
    ZH3D.frame = function () { const t = pn(); try { return f0.apply(this, arguments); } finally { __M.r3d += pn() - t; } };
    window.__px = new Uint8Array(4); window.__pump = (n) => { const out = []; for (let i = 0; i < n; i++) { __M.r3d = 0; __M.gl = 0; R.info.autoReset = false; R.info.reset(); __VT.t += 1000 / 30; const q = __VT.q; __VT.q = []; const t = pn(), k0 = ZHG.tick(); for (const cb of q) cb(__VT.t); const tot = pn() - t;
      if (RENDER) { const gl = R.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, __px); }   /* wait for the software GPU outside the timing, so a backlog never lands on the next frame */
      out.push([tot, __M.r3d, __M.gl, R.info.render.calls, R.info.render.triangles, ZHG.tick() - k0, q.length]); } R.info.autoReset = true; return out; }; }, RENDER);
  /* the scene */
  const setup = await p.evaluate((SCEN) => { const S = ZH.S; const W = ZH.world; S.introOff = true; ZH.showEventPopup && (ZH.showEventPopup = () => {});
    const info = (x) => ({ x, day: S.day, hour: S.hour, people: S.sv.length, buildings: W.buildings.length, walls: W.walls.size, z: S.z.filter((z) => z.hp > 0).length, lvl: S.lvl });
    if (SCEN === 'day') { S.hour = 10; return info('day 10:00'); }
    if (SCEN === 'night') { S.hour = 19; ZH.step(990); return info('just before night'); }
    const m = /^horde(\d+)$/.exec(SCEN); if (m) { const n = +m[1]; S.hour = 22; for (const q of S.sv) { q.max = q.hp = 99999; } for (let i = 0; i < n; i++) ZH.spawn(null, null, ['walker', 'runner', 'walker', 'burnt'][i % 4]); for (const z of S.z) { z.max = z.hp = 1e7; } return info('horde ' + n + ' at 22:00'); }
    return info('?'); }, SCEN);
  console.log("paused?", JSON.stringify(await p.evaluate(() => ({ menu: ZH.menuPaused(), paused: ZHG.paused(), modal: [...document.querySelectorAll("#eventModal .evBox")].map((e) => e.textContent.slice(0, 80)), sh: !!ZH.S.sh, cut: !!ZH.S.cut })))); console.log("town", TOWN, "scene", JSON.stringify(setup), 'load', loadS + 's');
  await p.evaluate(() => window.gc && gc());
  const heap0 = await p.evaluate(() => performance.memory.usedJSHeapSize);
  await p.evaluate((n) => __pump(n), WARM); const tick0 = await p.evaluate(() => ZHG.tick());
  let prof = null; const cdp = await p.context().newCDPSession(p);
  if (A.prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  const rows = []; for (let k = 0; k < FR; k += 30) rows.push(...await p.evaluate((n) => __pump(n), Math.min(30, FR - k)));
  if (A.prof) { prof = (await cdp.send('Profiler.stop')).profile; fs.writeFileSync(A.prof, JSON.stringify(prof)); }
  const after = await p.evaluate(() => ({ z: ZH.S.z.filter((z) => z.hp > 0).length, hour: ZH.S.hour, day: ZH.S.day, tick: ZHG.tick() }));
  await p.evaluate(() => window.gc && gc()); const heap1 = await p.evaluate(() => performance.memory.usedJSHeapSize);
  const sv2 = await p.evaluate(() => { const pn = window.__pn; let t = pn(); const s = ZH.serialize(); const ser = pn() - t; t = pn(); ZH.saveGame(); const full = pn() - t; return { bytes: s.length, serMs: ser, saveMs: full }; });
  const col = (i) => rows.map((r) => r[i]); const tot = col(0), r3d = col(1), gl = col(2), cpu = rows.map((r) => r[0] - r[2]), sim = rows.map((r) => r[0] - r[1]);
  const R = { town: TOWN, scen: SCEN, tag: A.tag || '', frames: rows.length, setup, after,
    total: { avg: avg(tot), p50: pct(tot, .5), p95: pct(tot, .95), max: Math.max(...tot) }, cpu: { avg: avg(cpu), p50: pct(cpu, .5), p95: pct(cpu, .95), max: Math.max(...cpu) },
    simui: { avg: avg(sim), p95: pct(sim, .95), max: Math.max(...sim) }, r3dNoGl: { avg: avg(rows.map((r) => r[1] - r[2])), p95: pct(rows.map((r) => r[1] - r[2]), .95) }, gl: { avg: avg(gl) },
    calls: avg(col(3)), tris: avg(col(4)), heapMB: [heap0 / 1e6, heap1 / 1e6], save: sv2, errs: errs.slice(0, 5) };
  const f = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 10) / 10]));
  console.log(`cpu ms/frame ${JSON.stringify(f(R.cpu))} | sim+ui ${JSON.stringify(f(R.simui))} | 3d js ${JSON.stringify(f(R.r3dNoGl))} | gl(sw) ${R.gl.avg.toFixed(1)} | calls ${R.calls.toFixed(0)} tris ${(R.tris / 1e6).toFixed(2)}M | heap ${R.heapMB.map((x) => x.toFixed(1)).join('->')}MB | save ${(sv2.bytes / 1024).toFixed(0)}KB ser ${sv2.serMs.toFixed(1)}ms save ${sv2.saveMs.toFixed(1)}ms | z ${after.z} ticks ${after.tick - tick0}`);
  if (errs.length) console.log('page errors', errs.slice(0, 3));
  if (A.out) fs.writeFileSync(A.out, JSON.stringify({ ...R, rows }, null, 0));
  await b.close();
})();
