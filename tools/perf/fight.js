// tools/perf/fight.js — where the time goes in a real big fight (27 Dec 2026).
//   node tools/perf/fight.js [--town L20] [--scen boss|day|horde200] [--skip 1500] [--frames 600] [--prof out.json] [--out rows.json] [--slow 30] [--gear 1] [--lead 1] [--shot x.png] [--dsf 1]
// Unlike bench.js (which never lets anyone die), this plays the real thing: a boss night in a test town with ordinary health, so deaths, bodies, blood,
// damage numbers, banners and saves are all in it. No card or menu stops the clock (as lib.js film mode). The dice are fixed and the screen's clock is driven
// by hand, 30 frames a second at 1x. Every frame is timed: game + screen text, the 3D's own work, the WebGL calls, and the page's style and layout work after it.
// --lead 1: you take command and send everyone at the nearest zombies (the busiest fight there is); --gear 1: they are strong enough to keep at it.
// The cloud has no graphics card: 'gl' is not a phone number. --prof also lists what was running in each frame slower than --slow ms. Serve the repo first.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const TOWN = A.town || 'L20', SCEN = A.scen || 'boss', SKIP = +(A.skip ?? 1500), FR = +(A.frames || 600), SLOW = +(A.slow || 30), BASE = process.env.ZH_BASE || 'http://localhost:8765', ROOT = path.resolve(__dirname, '..', '..');
const avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; }, r1 = (x) => Math.round(x * 10) / 10;
const FILM = [['window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, cmdStart, cmdJoinAll, cmdFighters,'], ['const menuPaused = () => {', 'const menuPaused = () => { if (window.__film) return false;'], ['paused: () => modalOpen', 'paused: () => (modalOpen && !window.__film)'], [/\(modalOpen \|\| menuPaused\(\)\)/g, '(!window.__film && (modalOpen || menuPaused()))']];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +(A.dsf || 1) }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.route(/js\/game\.js/, async (r) => { const t = await (await r.fetch()).text(); r.fulfill({ body: FILM.reduce((s, [a, c]) => s.replace(a, c), t), contentType: 'application/javascript' }); });
  const bak = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/testtowns', TOWN + '.json'), 'utf8')), sv = bak.save || bak, save = JSON.stringify({ ...sv, sid: 'import', time: Date.now() });
  await p.addInitScript((s) => { window.ZH_NO_REVEAL = true; try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); sessionStorage.setItem('zhPut', '1'); const o = JSON.parse(localStorage.getItem('zombieHavenOpts') || '{}'); o.meAsked = 1; o.tips = false; localStorage.setItem('zombieHavenOpts', JSON.stringify(o)); } } catch (e) { /* */ }
    let x = 12345; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }, save);
  await p.goto(BASE + '/index.html?3d=1&play=1' + (A.qs || ''));
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size && ZH3D.ready, null, { timeout: 200000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); window.__film = 1; for (const s of ['#lockScreen', '#psLock', '#lock']) { const e = document.querySelector(s); if (e) e.remove(); } });
  await p.evaluate((PR) => { const pn = performance.now.bind(performance); window.__pn = pn; window.__VT = { q: [], t: pn() }; const d0 = Date.now(), v0 = __VT.t;
    window.requestAnimationFrame = (cb) => { __VT.q.push(cb); return __VT.q.length; }; performance.now = () => __VT.t; Date.now = () => Math.round(d0 + (__VT.t - v0));
    const R = ZH3D.renderer, r0 = R.render, f0 = ZH3D.frame; window.__M = { r3d: 0, gl: 0 }; window.__norender = false;
    R.render = function () { const t = pn(); try { return __norender ? undefined : r0.apply(this, arguments); } finally { __M.gl += pn() - t; } };
    ZH3D.frame = function () { const t = pn(); try { return f0.apply(this, arguments); } finally { __M.r3d += pn() - t; } };
    { const sp = R.setPixelRatio.bind(R); R.setPixelRatio = () => sp(PR); sp(PR); }   /* a small picture: the software GPU then keeps up, and the JavaScript work is the same */
    const px = new Uint8Array(4), alive = () => ZH.S.z.reduce((a, z) => a + (z.hp > 0 ? 1 : 0), 0);
    window.__lead = () => { const S = ZH.S; S.policy = 'defend'; try { ZH.cmdStart(); ZH.cmdJoinAll(); } catch (e) { return; } const Z = S.z.filter((z) => z.hp > 0 && !z.human); for (const q of ZH.cmdFighters()) { if (!q.cmd || (q.cmd.order && q.cmd.order.hp > 0)) continue; let b = null, bd = 1e9; for (const z of Z) { const d = Math.hypot(z.w.x - q.w.x, z.w.y - q.w.y); if (d < bd) { bd = d; b = z; } } if (b) { q.cmd.st = 'attack'; q.cmd.order = b; q.cmd.moveTo = null; } } };
    { const rb = R.renderBufferDirect; R.renderBufferDirect = function (c, s, g, m, o) { const n0 = R.info.programs.length, t = pn(); rb.apply(this, arguments); const d = pn() - t; if (d > 40) (window.__slowGL = window.__slowGL || []).push([Math.round(d), R.info.programs.length - n0, m.type, m.name, o.type, o.name, (o.parent || {}).name, m.map ? m.map.image && (m.map.image.width + 'px') : '', Object.keys(m.defines || {}).join('+'), 'cust:' + String(m.customProgramCacheKey ? m.customProgramCacheKey() : '').slice(0, 60)].join(' ')); }; }
    window.__pump = (n) => { const out = []; R.info.autoReset = false; for (let i = 0; i < n; i++) { __M.r3d = __M.gl = 0; R.info.reset(); __VT.t += 1000 / 30; const q = __VT.q; __VT.q = []; const t = pn(), k0 = ZHG.tick(); for (const cb of q) cb(__VT.t); const t1 = pn(); void document.body.offsetHeight; const t2 = pn();
      if (!__norender) { const gl = R.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      out.push([t1 - t, __M.r3d, __M.gl, t2 - t1, R.info.render.calls, R.info.render.triangles, ZHG.tick() - k0, alive(), t]); } R.info.autoReset = true; return out; }; }, +(A.pr || .2));
  const pump = async (n) => { const o = []; for (let k = 0; k < n; k += 30) { if (+A.lead) await p.evaluate(() => __lead()); o.push(...await p.evaluate((m) => __pump(m), Math.min(30, n - k))); } return o; };
  await p.evaluate(([SCEN, gear]) => { const S = ZH.S; S.introOff = true; S.nextRaid = S.day + 9; S.crisis = null; S.crisisNext = S.day + 9;
    if (gear) for (const q of S.sv) { q.max = Math.max(q.max, 300); q.hp = q.max; }
    if (SCEN === 'boss') { S.nextBoss = S.day; S.bossWaits = 0; S.bossOn = null; S.hour = 20; }
    else if (SCEN === 'day') { S.hour = 10; }
    else { const n = +SCEN.replace('horde', ''); S.hour = 22; for (let i = 0; i < n; i++) ZH.spawn(null, null, ['walker', 'runner', 'walker', 'burnt'][i % 4]); } }, [SCEN, !!+A.gear]);
  await p.evaluate(() => { __norender = true; }); await pump(SKIP); await p.evaluate(() => { __norender = false; }); await pump(30);
  const cdp = await p.context().newCDPSession(p); let prof = null, off = 0;
  await cdp.send('Performance.enable'); const m0 = (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'Timestamp').value * 1e6;
  if (A.prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start'); }
  const at0 = await p.evaluate(() => ({ k: ZH.S.kills, h: ZH.S.hour, tick: ZHG.tick(), ds: document.querySelectorAll('*').length }));
  const rows = await pump(FR);
  if (A.prof) { prof = (await cdp.send('Profiler.stop')).profile; fs.writeFileSync(A.prof, JSON.stringify(prof)); }
  const at1 = await p.evaluate(() => ({ k: ZH.S.kills, h: ZH.S.hour, tick: ZHG.tick(), down: ZH.S.sv.filter((q) => q.mode === 'down').length, cor: ZHG.corpses.length, sv: ZH.S.sv.length, heap: performance.memory.usedJSHeapSize }));
  const sg = await p.evaluate(() => window.__slowGL || []); if (sg.length) console.log('slow draws (ms, new programs, material, object):\n  ' + sg.join('\n  '));
  if (A.shot) await p.screenshot({ path: A.shot, timeout: 100000 });
  const c = (i) => rows.map((r) => r[i]), st = (a) => `${r1(avg(a))}/${r1(pct(a, .95))}/${r1(Math.max(...a))}`;
  const cpu = rows.map((r) => r[0] - r[2]);
  console.log(`${TOWN} ${SCEN} frames ${rows.length} h${at0.h}->${at1.h} ticks ${at1.tick - at0.tick} kills ${at1.k - at0.k} down ${at1.down}/${at1.sv} bodies ${at1.cor} zombies ${Math.min(...c(7))}-${Math.max(...c(7))}`);
  console.log(`ms a frame avg/p95/max: all JS ${st(cpu)} | game+text ${st(rows.map((r) => r[0] - r[1]))} | 3D own ${st(rows.map((r) => r[1] - r[2]))} | WebGL calls ${st(c(2))} | style+layout ${st(c(3))} | draws ${Math.round(avg(c(4)))} max ${Math.max(...c(4))} | tris ${(avg(c(5)) / 1e6).toFixed(2)}M | heap ${(at1.heap / 1e6).toFixed(0)}`);
  if (A.out) fs.writeFileSync(A.out, JSON.stringify(rows)); if (errs.length) console.log('page errors', errs.slice(0, 3));
  await b.close();
  if (prof) { const N = new Map(prof.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of prof.nodes) for (const k of n.children || []) par.set(k, n.id); const nm = (n) => (n.callFrame.functionName || '(anon)') + ':' + (n.callFrame.lineNumber + 1);
    /* line the page's clock up with the profiler's: the first long frame's samples are found by the shift that puts most idle time between frames */
    const T = []; let t = prof.startTime; for (let i = 0; i < prof.samples.length; i++) { t += prof.timeDeltas[i]; T.push(t); }
    const inF = prof.samples.map((s) => { let n = s; while (n) { if (N.get(n).callFrame.functionName === '__pump' || N.get(n).callFrame.functionName === 'window.__pump') return 1; n = par.get(n); } return 0; });
    const first = T[inF.indexOf(1)] / 1000 - rows[0][8]; const slow = rows.map((r, i) => [r[0] + r[3], i, r]).filter((x) => x[0] > SLOW).sort((a, z) => z[0] - a[0]).slice(0, 12);
    for (const [ms, i, r] of slow) { const a = r[8] + first, z = a + ms, sum = {}; T.forEach((q, k) => { q /= 1000; if (q < a || q > z) return; const seen = new Set(); let n = prof.samples[k]; while (n) { const x = nm(N.get(n)); if (!seen.has(x)) { seen.add(x); sum[x] = (sum[x] || 0) + prof.timeDeltas[k] / 1000; } n = par.get(n); } });
      console.log(`slow frame ${i}: ${r1(ms)} ms (game ${r1(r[0] - r[1])}, 3D ${r1(r[1] - r[2])}, gl ${r1(r[2])}, layout ${r1(r[3])}) ` + Object.entries(sum).sort((q, w) => w[1] - q[1]).slice(3, 16).map(([k, v]) => k + ' ' + r1(v)).join(', ')); } }
})();
