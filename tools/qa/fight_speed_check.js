/* 24 Dec (owner: "Yes, drop to normal speed"): a fight brings the game to 1x by itself. node tools/qa/fight_speed_check.js
   Serves nothing itself: ZH_BASE (default http://localhost:8765). Exit 0 ok, 1 failed. */
const { chromium } = require('playwright'); const BASE = process.env.ZH_BASE || 'http://localhost:8765';
(async () => {
  const br = await chromium.launch(process.env.ZH_CHROME ? { executablePath: process.env.ZH_CHROME } : {}); let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
  const open = async (opts) => { const c = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); if (opts) await c.addInitScript((o) => { if (!localStorage.getItem('zombieHavenOpts')) localStorage.setItem('zombieHavenOpts', JSON.stringify(o)); }, opts); const p = await c.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e)));
    await p.route('**/js/game.js*', async (rt) => { const r = await rt.fetch(), t = await r.text(), i = t.lastIndexOf('})();'); await rt.fulfill({ response: r, body: t.slice(0, i) + 'window.ZH.showSettings = showSettings;\n' + t.slice(i) }); });
    await p.goto(BASE + '/index.html?test=fs&nocut=1'); await p.waitForFunction('window.ZH && ZH.S && ZH.S.sv.length > 0'); await p.evaluate(() => { window.requestAnimationFrame = () => 0; ZH.S.z.length = 0; ZH.S.day = 1;
      window.sp = () => [ZH.simSpeed, document.getElementById('btnSpeed').textContent]; window.press = () => document.getElementById('btnSpeed').click(); window.to3 = () => { while (ZH.simSpeed !== 3) press(); };
      window.foes = (n, t) => { ZH.S.z.length = 0; const B = ZH.Wd.BUILD; for (let i = 0; i < n; i++) ZH.spawn(B.x0 + i, B.y0, t || 'walker'); for (const z of ZH.S.z) { z.mode = 'idle'; z.stateTicks = 9999; } for (const q of ZH.S.sv) { q.hp = q.max; } };
      window.clear = () => { ZH.S.z.length = 0; }; window.run = (n, keep) => { for (let i = 0; i < n; i += 20) { if (!keep) ZH.S.z = ZH.S.z; for (const q of ZH.S.sv) q.hp = q.max; for (const z of ZH.S.z) z.hp = z.max; ZH.step(20); if (!window.hold) ZH.S.z.length = 0; } }; }); return p; };
  let p = await open(); const E = (f) => p.evaluate(f);
  ok(await E(() => ZH.OPTS.fightSlow === true), 'on for a new player');
  let r = await E(() => { to3(); window.hold = 1; foes(2); run(60); return sp(); }); ok(r[0] === 3, 'two strays do not slow the game: ' + r);
  r = await E(() => { foes(3); run(60); return [...sp(), localStorage.getItem('zhSpeed')]; }); ok(r[0] === 1 && r[1] === '1×' && r[2] === '3', 'three zombies in town: 1x, the saved speed is still 3: ' + r);
  r = await E(() => { window.hold = 0; clear(); run(300); const a = sp()[0]; run(400); return [a, ...sp()]; }); ok(r[0] === 1 && r[1] === 3 && r[2] === '3×', 'back to 3x ten seconds after the fight, not at once: ' + r);
  r = await E(() => { window.hold = 1; foes(4); run(60); const a = sp()[0]; to3(); run(600); return [a, sp()[0]]; }); ok(r[0] === 1 && r[1] === 3, 'pressed 3x in the fight: it stays 3x: ' + r);
  r = await E(() => { window.hold = 0; clear(); run(700); const a = sp()[0]; window.hold = 1; foes(4); run(60); return [a, sp()[0]]; }); ok(r[0] === 3 && r[1] === 1, 'the next fight slows again: ' + r);
  r = await E(() => { press(); run(60); window.hold = 0; clear(); run(700); return sp(); }); ok(r[0] === 2, 'pressed 2x in the fight: 2x after it too: ' + r);
  r = await E(() => { while (ZH.simSpeed !== 1) press(); window.hold = 1; foes(4); run(60); window.hold = 0; clear(); run(700); return sp(); }); ok(r[0] === 1, 'a player at 1x stays at 1x after the fight: ' + r);
  r = await E(() => { to3(); window.hold = 1; foes(1, 'boss'); run(60); return sp(); }); ok(r[0] === 1, 'a boss alone is a fight: ' + r);
  r = await E(() => { document.querySelectorAll('#eventModal button').forEach((b) => b.click()); ZH.showSettings(); return !!document.getElementById('stSlow'); });
  if (r) { r = await E(() => { const t = document.getElementById('stSlow').closest('.phR,.setRow').textContent; document.getElementById('stSlow').click(); return [t, ZH.OPTS.fightSlow, sp()[0], JSON.parse(localStorage.getItem('zombieHavenOpts')).fightSlow]; }); ok(/Normal speed in fights/.test(r[0]) && r[1] === false && r[2] === 3 && r[3] === false, 'switched off in Settings during a fight: back to 3x at once, saved: ' + r); }
  else ok(false, 'Settings opened');
  r = await E(() => { window.hold = 0; clear(); run(700); window.hold = 1; foes(5); run(60); return sp(); }); ok(r[0] === 3, 'switched off: a fight no longer slows: ' + r);
  await p.reload(); await p.waitForFunction('window.ZH && ZH.S && ZH.S.sv.length > 0'); ok(await E(() => ZH.OPTS.fightSlow === false), 'still off after a reload'); ok(!p.errs.length, 'no page errors ' + p.errs.slice(0, 2));
  p = await open({ autoSlow: false, v313: 1, advisor: false }); ok(await E(() => ZH.OPTS.fightSlow === true && ZH.OPTS.advisor === false), 'an old player gets it on, their other settings stay');
  await br.close(); console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
})();
