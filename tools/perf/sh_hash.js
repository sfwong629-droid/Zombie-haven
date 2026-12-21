// tools/perf/sh_hash.js — the "same stronghold fight" gate for speed work on strongholds (overnight speed study, 20 Dec 2026).
//   node tools/perf/sh_hash.js [--town L20] [--map clinic] [--lv 20] [--n 6] [--strong 0|1] [--auto 1] [--ticks 6000] [--every 300] [--prof out.json] [--qs '&shlab=1']
// Like sim_hash.js (fixed dice, clock and timers, never draws), but sends a practice squad (the town's first N people) into a stronghold
// or a faction camp and fingerprints the fight every --every ticks: every unit and enemy (position, health, mode, target), the doors,
// the rooms seen, kills, loot, the effects list. Also prints shTick ms (the stronghold's own tick) and ms per game tick.
// Two builds with the same fingerprints fought the same fight, tick for tick.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), crypto = require('crypto');
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const TOWN = A.town || 'L20', MAP = A.map || 'clinic', LV = +(A.lv || 20), N = +(A.n || 6), TICKS = +(A.ticks || 6000), EVERY = +(A.every || 300), BASE = process.env.ZH_BASE || 'http://localhost:8765', ROOT = path.resolve(__dirname, '..', '..');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  const bak = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/testtowns', TOWN + '.json'), 'utf8')); const sv = bak.save || bak;
  const save = JSON.stringify({ ...sv, sid: 'import', time: 1766000000000 });
  await p.addInitScript(([s, auto]) => { window.ZH_NO_LOAD_WAIT = 1; window.ZH_SH_AUTO = auto; try { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); const o = JSON.parse(localStorage.getItem('zombieHavenOpts') || '{}'); o.meAsked = 1; localStorage.setItem('zombieHavenOpts', JSON.stringify(o)); } catch (e) { /* */ }
    let x = 12345; window.__seed = (v) => { x = v; }; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    const D0 = 1766000000000; let fakeNow = D0; Date.now = () => fakeNow; window.__setNow = (t) => { fakeNow = t; }; performance.now = () => fakeNow - D0;
    window.requestAnimationFrame = () => 0;
    const q = []; window.__tq = q;
    window.setTimeout = (fn, ms, ...a) => { if (typeof fn !== 'function') return 0; q.push({ t: (window.__tick || 0) + Math.ceil((ms || 0) * 60 / 1000), fn, a }); return q.length; };
    window.setInterval = () => 0;
    window.__flush = () => { for (let i = 0; i < q.length; i++) { const e = q[i]; if (e && e.t <= (window.__tick || 0)) { q[i] = null; try { e.fn(...e.a); } catch (err) { /* */ } } } }; }, [save, A.auto !== '0']);
  await p.goto(BASE + '/index.html?3d=1&play=1' + (A.qs || ''));
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv && ZH.S.sv.length > 0 && window.ZHG, null, { timeout: 300000 });
  await p.waitForTimeout(1500);
  const st = await p.evaluate(([MAP, LV, N, strong]) => { const S = ZH.S; S.introOff = true; ZH.showEventPopup = () => {}; S.hour = 10; S.shCoached = true; __seed(777);   /* the load itself may use a varying number of dice: start the fight from a known seed */
    const ids = S.sv.slice().sort((a, b) => a.id - b.id).slice(0, N).map((q) => q.id); const r = ZH.startStronghold(MAP, ids, { practice: true, lv: LV, quiet: true });
    if (strong && S.sh) for (const u of S.sh.units) u.max = u.hp = 99999; return { r, sh: !!S.sh, units: S.sh ? S.sh.units.length : 0, zs: S.sh ? S.sh.zs.length : 0 }; }, [MAP, LV, N, A.strong === '1']);
  console.log('start', JSON.stringify(st));
  /* shTick is not exposed: time the sim step as a whole (in practice the town is paused, so a game tick is the stronghold tick plus the UI). The page's
     clock (__tick) counts the steps here, since the town's tick stands still in practice. */
  const out = { map: MAP, lv: LV, marks: [], ms: [] }; const D0 = 1766000000000; const cdp = await p.context().newCDPSession(p);
  if (A.prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
  for (let t = 0; t < TICKS; t += EVERY) {
    const r = await p.evaluate(([n, D0]) => { const pn = (window.__pnReal = window.__pnReal || Performance.prototype.now.bind(performance)); let ms = 0, worst = 0;
      for (let i = 0; i < n; i++) { window.__tick = (window.__tick || 0) + 1; __setNow(D0 + window.__tick * 1000 / 60); __flush(); const t0 = pn(); ZH.step(1); const d = pn() - t0; ms += d; if (d > worst) worst = d; }
      const H = ZH.S.sh, r2 = (v) => Math.round(v * 1e4) / 1e4, ref = (o) => (o ? (o.id != null ? 'u' + o.id : H && H.zs.indexOf(o) >= 0 ? 'z' + H.zs.indexOf(o) : '?') : null);
      const f = H ? { t: H.t, phase: H.phase, kills: H.kills, loot: H.loot, rev: H.rev, woke: H.woke, doors: H.doors, fx: H.fx.map((q) => [q.t, q.a, r2(q.w.x), r2(q.w.y)]), back: H.back, goalDone: !!H.goalDone, cx: r2(H.cx), cy: r2(H.cy),
        units: H.units.map((u) => [u.id, r2(u.hp), r2(u.w.x), r2(u.w.y), u.mode, u.stateTicks, ref(u.target), u.ammo, u.crit, u.l, u.xp]),
        zs: H.zs.map((z) => [z.type, r2(z.hp), r2(z.w.x), r2(z.w.y), z.mode, z.stateTicks, ref(z.target), !!z.hid]), things: (H.things || []).map((q) => [q.k, !!q.done, q.on]), blocks: H.blocks || null } : { out: true, kills: ZH.S.kills, mem: ZH.S.shMem || null, msg: (document.querySelector('#eventModal') || {}).textContent || '' };
      return { f: JSON.stringify(f), ms, worst, tick: window.__tick, live: H ? H.units.filter((u) => u.hp > 0).length : -1, zl: H ? H.zs.filter((z) => z.hp > 0).length : -1, phase: H ? H.phase : 'out', heap: (window.gc && gc(), performance.memory.usedJSHeapSize) }; }, [EVERY, D0]);
    const h = crypto.createHash('sha1').update(r.f).digest('hex').slice(0, 12);
    out.marks.push({ tick: r.tick, h, live: r.live, zl: r.zl, phase: r.phase }); out.ms.push([r.ms / EVERY, r.worst]);
    console.log(`tick ${r.tick} ${r.phase} squad ${r.live} foes ${r.zl} ${h} | ${(r.ms / EVERY).toFixed(3)} ms/tick worst ${r.worst.toFixed(1)} | heap ${(r.heap / 1e6).toFixed(0)}MB`);
    if (A.dump) fs.writeFileSync(A.dump + '_' + r.tick + '.json', r.f);
    if (r.phase === 'out') break;   /* the practice run is over */
  }
  if (A.prof) fs.writeFileSync(A.prof, JSON.stringify((await cdp.send('Profiler.stop')).profile));
  if (errs.length) console.log('page errors', errs.slice(0, 5));
  out.errs = errs.slice(0, 5); if (A.out) fs.writeFileSync(A.out, JSON.stringify(out));
  await b.close();
})();
