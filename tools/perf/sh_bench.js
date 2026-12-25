// tools/perf/sh_bench.js — bench.js inside a stronghold (overnight speed study, 20 Dec 2026).
//   node tools/perf/sh_bench.js [--town L20] [--map clinic] [--lv 20] [--n 6] [--strong 1] [--skip 0] [--frames 240] [--warm 60] [--render 1|0] [--prof out.json] [--qs '&shlab=1']
// A practice squad (the town's first N people, as in sh_hash.js, same seed) goes into --map at level --lv; --skip ticks are played first without drawing
// (to get into the thick of it), then frames are timed as in bench.js. At the end it prints the fight's fingerprint (sh_hash.js fields), so a
// change to the drawing side can be checked to leave the fight alone.
// (bench.js notes:)
// Loads a test town (assets/testtowns/<town>.json) into the real 3D game, drives the screen's frame clock by hand at 30 frames a second
// (1x speed: two game ticks a frame, like a phone), and times each frame on the page's own clock: all of it, the 3D part (ZH3D.frame) and the
// WebGL submit inside it (renderer.render). The cloud has no graphics card (software WebGL), so the 'gl' column is not a phone number; 'cpu'
// (frame minus GL submit) is the JavaScript work a phone's CPU does too. Also: draw calls, triangles, JS heap, save size and save time.
// The dice are fixed (Math.random seeded), so two builds see the same game. Serve the repo first (python3 -m http.server 8765).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const TOWN = A.town || 'L20', SCEN = 'sh', MAP = A.map || 'clinic', LV = +(A.lv || 20), N = +(A.n || 6), SKIP = +(A.skip || 0), FR = +(A.frames || 240), WARM = +(A.warm || 60), RENDER = A.render !== '0', BASE = process.env.ZH_BASE || 'http://localhost:8765';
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
  await p.addInitScript(() => { window.ZH_SH_AUTO = true; let x = 12345; window.__seed = (v) => { x = v; }; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; });
  const tLoad = Date.now(); await p.goto(BASE + '/index.html?3d=1&play=1' + (A.qs || ''));
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size && ZH3D.ready, null, { timeout: 300000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { for (const i of ['cutSkip', 'lkSw']) { const k = document.getElementById(i); if (k) k.click(); } }); await p.waitForTimeout(1000);
  const loadS = (Date.now() - tLoad) / 1000;
  await p.evaluate(() => { for (let i = 0; i < 8; i++) { const bs = [...document.querySelectorAll('#eventModal .evBox:not(.liveCard) button')]; if (!bs.length) break; (bs.find((x) => /got it|ok|good|later|no more|close|accept/i.test(x.textContent)) || bs[bs.length - 1]).click(); } });
  /* the hand-driven clock */
  await p.evaluate((RENDER) => { const pn = performance.now.bind(performance); window.__pn = pn; window.__VT = { q: [], t: pn() }; const d0 = Date.now(), v0 = __VT.t;
    window.requestAnimationFrame = (cb) => { __VT.q.push(cb); return __VT.q.length; }; performance.now = () => __VT.t; Date.now = () => Math.round(d0 + (__VT.t - v0));
    const R = ZH3D.renderer, r0 = R.render, f0 = ZH3D.frame; window.__M = { r3d: 0, gl: 0 };
    R.render = function () { if (window.__frz) __frz(); const t = pn(); try { return RENDER ? r0.apply(this, arguments) : undefined; } finally { __M.gl += pn() - t; } };
    ZH3D.frame = function () { const t = pn(); try { return f0.apply(this, arguments); } finally { __M.r3d += pn() - t; } };
    window.__px = new Uint8Array(4); window.__pump = (n) => { const out = []; for (let i = 0; i < n; i++) { __M.r3d = 0; __M.gl = 0; R.info.autoReset = false; R.info.reset(); __VT.t += 1000 / 30; const q = __VT.q; __VT.q = []; const t = pn(), k0 = ZHG.tick(); for (const cb of q) cb(__VT.t); const tot = pn() - t;
      if (RENDER) { const gl = R.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, __px); }   /* wait for the software GPU outside the timing, so a backlog never lands on the next frame */
      out.push([tot, __M.r3d, __M.gl, R.info.render.calls, R.info.render.triangles, ZHG.tick() - k0, q.length]); } R.info.autoReset = true; return out; }; }, RENDER);
  /* the scene */
  const setup = await p.evaluate(([MAP, LV, N, strong, SKIP]) => { const S = ZH.S; S.introOff = true; ZH.showEventPopup && (ZH.showEventPopup = () => {}); S.hour = 10; S.shCoached = true; __seed(777);
    const ids = S.sv.slice().sort((a, b) => a.id - b.id).slice(0, N).map((q) => q.id); const r = ZH.startStronghold(MAP, ids, { practice: true, lv: LV, quiet: true });
    if (strong && S.sh) for (const u of S.sh.units) u.max = u.hp = 99999; for (let i = 0; i < SKIP && S.sh; i++) ZH.step(1);
    return { r, map: MAP, lv: LV, units: S.sh ? S.sh.units.length : 0, zs: S.sh ? S.sh.zs.filter((z) => z.hp > 0).length : 0 }; }, [MAP, LV, N, A.strong !== '0', SKIP]);
  console.log("paused?", JSON.stringify(await p.evaluate(() => ({ menu: ZH.menuPaused(), paused: ZHG.paused(), modal: [...document.querySelectorAll("#eventModal .evBox")].map((e) => e.textContent.slice(0, 80)), sh: !!ZH.S.sh, cut: !!ZH.S.cut })))); console.log("town", TOWN, "scene", JSON.stringify(setup), 'load', loadS + 's');
  if (A.census === '1') { await p.evaluate((n) => __pump(n), 5); console.log('scene census', JSON.stringify(await p.evaluate(() => { const sc = ZH3D.sceneRef, out = []; let all = 0, auto = 0, vis = 0;
    for (const c of sc.children) { let n = 0, a = 0, v = 0; c.traverse((o) => { n++; if (o.matrixAutoUpdate) a++; }); c.traverseVisible(() => v++); all += n; auto += a; vis += v; out.push([c.name || c.type, n, a, v, c.visible ? 1 : 0]); }
    out.sort((x, y) => y[1] - x[1]); const grp = {}; for (const [k, n, a, v, cv] of out) { const g = grp[k + (cv ? '' : ' (hidden)')] || (grp[k + (cv ? '' : ' (hidden)')] = [0, 0, 0]); g[0]++; g[1] += n; g[2] += v; } return { all, auto, vis, kids: sc.children.length, grp, top: out.slice(0, 6) }; }))); }
  if (A.exp) await p.evaluate((EXP) => { const sc = ZH3D.sceneRef; window.__frz = () => { let n = 0; for (const c of sc.children) { if (c.type !== 'Scene') continue; const off = (EXP.includes('town') && c.position.x > -100) || (EXP.includes('hid') && c.position.y < -30); c.matrixWorldAutoUpdate = !off; if (off) { c.visible = false; n++; } } return n; }; }, A.exp);   /* experiment: skip town actors / hidden foes in the scene update */
  await p.evaluate(() => window.gc && gc());
  const heap0 = await p.evaluate(() => performance.memory.usedJSHeapSize);
  await p.evaluate((n) => __pump(n), WARM); const tick0 = await p.evaluate(() => (ZH.S.sh ? ZH.S.sh.t : 0));
  let prof = null; const cdp = await p.context().newCDPSession(p);
  if (A.prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  const rows = []; for (let k = 0; k < FR; k += 30) rows.push(...await p.evaluate((n) => __pump(n), Math.min(30, FR - k)));
  if (A.prof) { prof = (await cdp.send('Profiler.stop')).profile; fs.writeFileSync(A.prof, JSON.stringify(prof)); }
  const after = await p.evaluate(() => { const H = ZH.S.sh, r2 = (v) => Math.round(v * 1e4) / 1e4; return { z: H ? H.zs.filter((z) => z.hp > 0).length : -1, t: H ? H.t : -1, tick: ZHG.tick(),
    f: H ? JSON.stringify({ t: H.t, kills: H.kills, units: H.units.map((u) => [u.id, r2(u.hp), r2(u.w.x), r2(u.w.y), u.mode, u.stateTicks]), zs: H.zs.map((z) => [r2(z.hp), r2(z.w.x), r2(z.w.y), z.mode, z.stateTicks]), doors: H.doors, rev: H.rev }) : 'out' }; });
  after.h = require('crypto').createHash('sha1').update(after.f).digest('hex').slice(0, 12); delete after.f;
  await p.evaluate(() => window.gc && gc()); const heap1 = await p.evaluate(() => performance.memory.usedJSHeapSize);
  const sv2 = await p.evaluate(() => { const pn = window.__pn; let t = pn(); const s = ZH.serialize(); const ser = pn() - t; t = pn(); ZH.saveGame(); const full = pn() - t; return { bytes: s.length, serMs: ser, saveMs: full }; });
  const col = (i) => rows.map((r) => r[i]); const tot = col(0), r3d = col(1), gl = col(2), cpu = rows.map((r) => r[0] - r[2]), sim = rows.map((r) => r[0] - r[1]);
  const R = { town: TOWN, scen: SCEN, tag: A.tag || '', frames: rows.length, setup, after,
    total: { avg: avg(tot), p50: pct(tot, .5), p95: pct(tot, .95), max: Math.max(...tot) }, cpu: { avg: avg(cpu), p50: pct(cpu, .5), p95: pct(cpu, .95), max: Math.max(...cpu) },
    simui: { avg: avg(sim), p95: pct(sim, .95), max: Math.max(...sim) }, r3dNoGl: { avg: avg(rows.map((r) => r[1] - r[2])), p95: pct(rows.map((r) => r[1] - r[2]), .95) }, gl: { avg: avg(gl) },
    calls: avg(col(3)), tris: avg(col(4)), heapMB: [heap0 / 1e6, heap1 / 1e6], save: sv2, errs: errs.slice(0, 5) };
  const f = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 10) / 10]));
  console.log(`cpu ms/frame ${JSON.stringify(f(R.cpu))} | sim+ui ${JSON.stringify(f(R.simui))} | 3d js ${JSON.stringify(f(R.r3dNoGl))} | gl(sw) ${R.gl.avg.toFixed(1)} | calls ${R.calls.toFixed(0)} tris ${(R.tris / 1e6).toFixed(2)}M | heap ${R.heapMB.map((x) => x.toFixed(1)).join('->')}MB | save ${(sv2.bytes / 1024).toFixed(0)}KB ser ${sv2.serMs.toFixed(1)}ms save ${sv2.saveMs.toFixed(1)}ms | foes ${after.z} sh ticks ${after.t - tick0} fight ${after.h}`);
  if (errs.length) console.log('page errors', errs.slice(0, 3));
  if (A.out) fs.writeFileSync(A.out, JSON.stringify({ ...R, rows }, null, 0));
  await b.close();
})();
