// The motorcycle test (26 Dec): node tools/qa/moto_check.js [modes, comma] [runs] [seed]
//   play: a fair player: gathers a tail, keeps just ahead of it and circles over the traps, heals at a gate; park: leads them far off and leaves them there;
//   home: nobody rides, the rider stands at the fence with the others; idle: sits on the bike and does nothing. Each mode has a page of its own; prints how each game ended.
const Q = require('./lib.js'); const MODES = (process.argv[2] || 'play,park,home,idle').split(','), RUNS = +(process.argv[3] || 8), SEED = +(process.argv[4] || 1);
const bot = ([MODE, RUNS, SEED]) => {
  const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), out = []; let sd = SEED * 7919 + 13; Math.random = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const LOOP = [[35, 34.6], [31.5, 35.5], [25, 35.6], [24.6, 37.2], [31.5, 37.3], [33.6, 36.4]], FAR = [[37.5, 34], [37, 39], [14, 39.5], [4, 38]];
  for (let r = 0; r < RUNS; r++) {
    ZH.mtStart(); const g = ZH.gt(); g.card = null; g.ph = 'drive'; if (MODE === 'home') { g.stay = 1; const s = g.crew[0]; delete s.gtDrive; s.w = { x: 31.35, y: 27 }; s.mode = 'free'; s.gtCd = 20; s.eq.weapon = 'rifle'; s.ammo = 8; g.guard.push(s); }
    let n = 0, leg = 0, lead = 0, low = 100, W = []; const t = g.t;
    while (g.ph !== 'end' && n++ < 2400) { if (W.length <= g.wave) W.push([Math.round(n / 6), Math.round(t.hp), Math.round(g.fence)]);
      if (g.ph === 'drive' && (MODE === 'play' || MODE === 'park')) { if (window.__tr && n % 12 === 0) __tr.push([Math.round(n / 6), 'w' + (g.wave + 1), t.w.x.toFixed(1) + ',' + t.w.y.toFixed(1), 'v' + t.v.toFixed(3), 'hp' + Math.round(t.hp), 'on' + g.led + '/' + ZH.S.z.length, lead ? 'lead' + leg : 'get', 'trap' + g.trap, 'shot' + g.shot, 'f' + Math.round(g.fence), g.gap ? 'gap' + Math.round(g.gap.fix) + ':' + g.gap.hot : ''].join(' ')); const Z = ZH.S.z.filter((z) => z.hp > 0 && z.type !== 'brute'), on = Z.filter((z) => z.on), off = Z.filter((z) => !z.on), near = on.length ? Math.min(...on.map((z) => D(z.w, t.w))) : 99; g.hold = null;
        const to = (p, L) => { const d = Math.max(.01, D(p, t.w)), k = Math.min(1, L / d); g.goal = { x: t.w.x + (p.x - t.w.x) * k, y: t.w.y + (p.y - t.w.y) * k }; }, gate = g.box.gates.slice().sort((a, b) => D(a, t.w) - D(b, t.w))[0];
        if (MODE === 'play' && t.hp < (g.fix ? 90 : 35)) { g.fix = 1; const calm = !Z.some((z) => D(z.w, gate) < 4); if (D(gate, t.w) > .8) g.goal = { ...gate }; else g.goal = null; if (!calm && near < 1.5) { g.fix = t.hp < 20; } }
        else { g.fix = 0; if (lead && !on.length) lead = 0; if (!lead && on.length && (on.length >= 12 || !off.some((o) => D(o.w, t.w) < 9) || t.hp < 45)) { lead = 1; leg = 0; }
          if (lead) { const P = MODE === 'park' ? FAR : LOOP, q = P[leg % P.length], w = { x: q[0], y: q[1] }; if (D(w, t.w) < .7) { if (MODE === 'park' && leg >= P.length - 1) { g.goal = null; g.pk = (g.pk || 0) + 1; if (g.pk > 40) { lead = 0; g.pk = 0; } } else leg++; } to(w, near < 1.3 ? 4 : near < 2 ? 2.2 : near < 3 ? 1.3 : .1); if (near >= 3) g.goal = null; }
          else if (off.length) { const gp = g.gap && !g.gap.done, z = off.sort((a, b) => (D(a.w, t.w) + (gp ? D(a.w, g.gap) : 0)) - (D(b.w, t.w) + (gp ? D(b.w, g.gap) : 0)))[0], d = D(z.w, t.w); if (near < 1.5) { lead = 1; leg = 0; to({ x: LOOP[0][0], y: LOOP[0][1] }, 4); }
            else if (d < 6.5 && d > 1.4) { const q = ZH.ltView.project(t.w.x, t.w.y); g.goal = null; g.hold = { x: q.x, y: q.y }; } else g.goal = { x: z.w.x > 30 ? Math.max(33.1, z.w.x) : z.w.x, y: z.w.x > 30 && z.w.y < 34 ? z.w.y : Math.max(35.1, z.w.y) }; }
          else g.goal = { x: 35, y: 29 }; } }
      ZH.step(10); low = Math.min(low, t.hp); }
    out.push({ end: g.card || g.ph, sec: Math.round(n / 6), wave: g.wave + 1, trap: g.trap, shot: g.shot, tail: g.best, low: Math.round(low), fence: Math.round(g.fence), gap: g.gap ? Math.round(g.gap.fix) : null, at: W.map((w) => w.join('/')).join(' ') }); }
  return out; };
(async () => {
  const b = await Q.launch(), errs = []; let ok = true;
  await Promise.all(MODES.map(async (m) => { const p = await Q.page(b, {}); p.on('pageerror', (e) => errs.push(m + ': ' + e.message)); await p.addInitScript(() => { window.ZH_MOTO = true; }); await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => window.ZH && ZH.gt && ZH.gt(), null, { timeout: 90000 }); await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
    if (process.env.TRACE) await p.evaluate(() => { window.__tr = []; }); const R = await p.evaluate(bot, [m, RUNS, SEED]); for (const r of R) console.log(m, JSON.stringify(r)); if (process.env.TRACE) console.log((await p.evaluate(() => __tr)).join('\n')); console.log(`== ${m}: won ${R.filter((r) => r.end === 'won').length} of ${R.length}, wave reached ${(R.reduce((a, r) => a + r.wave, 0) / R.length).toFixed(1)}, on traps ${(R.reduce((a, r) => a + r.trap, 0) / R.length).toFixed(0)}, shot ${(R.reduce((a, r) => a + r.shot, 0) / R.length).toFixed(0)}, fence left ${(R.reduce((a, r) => a + r.fence, 0) / R.length / 4.8).toFixed(0)}%, ${(R.reduce((a, r) => a + r.sec, 0) / R.length).toFixed(0)} s`); if (R.some((r) => !['won', 'fence', 'home', 'down'].includes(r.end))) ok = false; }));
  console.log('errors', errs.slice(0, 5)); await b.close(); console.log(ok && !errs.length ? 'PASS' : 'FAIL'); process.exit(ok && !errs.length ? 0 : 1);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 600)); process.exit(1); });
