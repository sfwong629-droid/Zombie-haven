// tools/qa/bodies_check.js — 3D.550, W307 step 2: the fallen stay lying where they fell until 06:00 (owner, 12 Dec: "Yes for bodies stay until morning").
// The level 9 test town (as in the mockup, runs/ui_samples/horde_e.png), the real game and renderer:
//  1. a zombie killed in the day still sinks away after about 4 seconds;
//  2. at night a packed group comes at the fence and the front rows are put down: every one of them lies where it fell, frozen (no animation,
//     no bone or matrix updates), and is still there 8 seconds later, when the old rule had long sunk it;
//  3. at 06:00 they all sink away within a few seconds and nothing is left.
// Pictures runs/ui_samples/bodies_{night,later,dawn}.png (390x844). ZH_NOSERVER=1 to serve itself. Exit 0 ok, 1 failed.
const Q = require('./lib'), path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, expose: 'mobZombie, OPTS, applyLook, saveOpts, isFighter, Wd' }); const res = {}, bad = [];
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 });
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); for (const z of ZH.S.z) z.escaped = true; });
  const pack = (n, hour) => p.evaluate(([n, hour]) => { const S = ZH.S, Z = ZH.Wd.WALLZONE, cx = (Z.x0 + Z.x1) / 2, top = Z.y0; S.hour = hour; S.z.length = 0;
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const per = 8, sp = .5;
    for (let i = 0; i < n; i++) { const r = Math.floor(i / per), c = i % per, z = ZH.mobZombie([cx, top - 2]); z.w.x = cx + (c - (per - 1) / 2) * sp + (rnd() - .5) * .35; z.w.y = top - 1.2 - r * sp - rnd() * .3; z.mode = 'walk'; z.stateTicks = 0; }
    const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away'); F.forEach((q, i) => { q.w = { x: cx - 4 + (i % 8) * 1.1, y: top + 2 + Math.floor(i / 8) }; });
    try { ZH.cam.z = .95; ZH.centerOn(cx, top + .5); } catch (e) {} ZH.ui(); return S.z.length; }, [n, hour]);
  const kill = (k) => p.evaluate((k) => { const front = ZH.S.z.slice().sort((u, v) => v.w.y - u.w.y).slice(0, k); front.forEach((z) => { z.hp = 0; }); ZH.step(2); if (front.length > 10) { const m = front.reduce((a, z) => ({ x: a.x + z.w.x / front.length, y: a.y + z.w.y / front.length }), { x: 0, y: 0 }); try { ZH.cam.z = 1.6; ZH.centerOn(m.x, m.y); } catch (e) {} } return front.length; }, k);
  const L = () => p.evaluate(() => ZH3D.lying());
  const waitRt = async (sec) => { await Q.clearCards(p); const t0 = await p.evaluate(() => ZH3D.rt()); await p.waitForFunction((t) => ZH3D.rt() >= t, t0 + sec, { timeout: 240000, polling: 250 }).catch(async () => { await Q.clearCards(p); await p.waitForFunction((t) => ZH3D.rt() >= t, t0 + sec, { timeout: 240000, polling: 250 }); }); };   /* the renderer's own game seconds (slow in the cloud's software graphics; they stop while a card is open) */
  // 1. day: sinks as before
  await pack(6, 12); await waitRt(1); await kill(6); await waitRt(6); res.day = await L();
  if (res.day.n !== 0 || res.day.sinking !== 0) bad.push('a daytime kill should sink away as before: ' + JSON.stringify(res.day));
  // 2. night: they stay
  await pack(64, 21); await waitRt(1.5); res.killed = await kill(28); await waitRt(4.5); res.night = await L();
  if (res.night.n < res.killed || res.night.frozen !== res.night.n) bad.push(`at night all ${res.killed} put down (and any the fighters killed) should lie frozen: ` + JSON.stringify(res.night));
  await Q.clearCards(p); await p.screenshot({ path: path.join(out, 'bodies_night.png') });
  await p.evaluate(() => { ZH.S.day++; ZH.S.hour = 2; });   /* past midnight: the next day, the same night */ await waitRt(8); res.later = await L();
  if (res.later.n < res.night.n) bad.push('still lying 8 s later at 02:00: ' + JSON.stringify(res.later));
  await Q.clearCards(p); await p.screenshot({ path: path.join(out, 'bodies_later.png') });
  // 4. 06:00: all gone
  await p.evaluate(() => { ZH.S.hour = 6; }); await waitRt(.6); res.dawn0 = await L(); await p.screenshot({ path: path.join(out, 'bodies_dawn0.png') }); await waitRt(4.5); res.dawn = await L();
  if (res.dawn.n || res.dawn.sinking) bad.push('at 06:00 they should all have sunk away: ' + JSON.stringify(res.dawn));
  await Q.clearCards(p); await p.screenshot({ path: path.join(out, 'bodies_dawn.png') });
  console.log(JSON.stringify(res)); console.log(bad.length ? 'FAILED\n - ' + bad.join('\n - ') : 'bodies_check ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
