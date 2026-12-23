// tools/qa/cleanup_check.js — the clean-up (owner, 23 Dec: "maybe something the player do to clean it up?"; src/game/10l-cleanup.js).
// A test town (ZH_TT, default 9), the real game and renderer, phone look:
//  1. zombies put down at night and by day stay where they fell, frozen, past 06:00, and are saved;
//  2. in the morning the pill says Clean up; the picker sends people; they cart every body to a pile outside the fence, and nobody is left in 'clean';
//  3. a load is put back on the ground when its carrier is pulled away; 4. the pile is lit with a tap (wood spent, mood up once) and burns out to ash;
//  5. a reload keeps bodies and pile, and draws them. 6. ignored, one person clears them slowly.
// Pictures runs/ui_samples/cleanup_*.png. ZH_W and ZH_H set another phone size. ZH_NOSERVER=1 to serve itself. Exit 0 ok, 1 failed.
const Q = require('./lib'), path = require('path'), out = path.join(__dirname, '../../runs/ui_samples'), TT = process.env.ZH_TT || '9', N = +(process.env.ZH_N || 24);
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: +(process.env.ZH_W || 390), h: +(process.env.ZH_H || 844), expose: 'mobZombie, OPTS, applyLook, saveOpts, Wd, fenceGap, saveGame, serialize, tapAt, project, eventQueue' }); const res = {}, bad = [], ok = (c, m) => { console.log(c ? '  ok ' : '  BAD', m); if (!c) bad.push(m); };
  const shot = (n) => p.screenshot({ path: path.join(out, `cleanup_${n}${process.env.ZH_W ? '_' + process.env.ZH_W : ''}.png`), timeout: 200000 });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 }); await p.click('#tTT'); await p.waitForTimeout(1200); await p.click(`[data-tt="${TT}"]`, { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length && !document.getElementById('worldLoad') && window.ZH3D && ZH3D.ready, null, { timeout: 200000 });
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(400); }
  await p.evaluate(() => { ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.S.z.length = 0; ZH.S.dead = []; ZH.S.help = null; ZH.S.introOff = ZH.S.hvOff = true; ZH.eventQueue.length = 0; { const q = ZH.eventQueue, add = q.push; q.push = q.unshift = (o) => (/BURN PILE/.test(o.title) ? add.call(q, o) : q.length); }   /* no visitors, calls or story during the check */ ZH.S.water = ZH.S.food = 80; for (const s of ZH.S.sv) { s.hp = s.max; s.hunger = s.thirst = s.fatigue = 10; } ZH.S.nextRaid = ZH.S.nextBoss = ZH.S.nextDH = 1e9; });
  const kill = (n, hour) => p.evaluate(([n, hour]) => { const S = ZH.S, Z = ZH.Wd.WALLZONE, cx = (Z.x0 + Z.x1) / 2, top = Z.y0; S.hour = hour; S.z.length = 0; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const z = ZH.mobZombie([cx, top - 2]); z.w.x = cx + (rnd() - .5) * 7; z.w.y = top - .6 - rnd() * 2.4; z.mode = 'walk'; z.stateTicks = 0; }
    ZH.cam.z = 1.1; ZH.centerOn(cx, top); }, [n, hour]).then(() => wait(2)).then(() => p.evaluate(() => { for (const z of ZH.S.z) z.hp = 0; ZH.step(2); }));
  /* the clock is driven by hand and only the last frame of a wait is drawn: the cloud draws a frame in seconds */
  await p.evaluate(() => { const q = { L: new Map(), n: 1, t: performance.now() }; window.requestAnimationFrame = (cb) => { q.L.set(q.n, cb); return q.n++; }; window.cancelAnimationFrame = (n) => q.L.delete(n); performance.now = () => q.t;
    const R = ZH3D.renderer, r0 = R.render; let draw = false; R.render = function () { return draw || window.__draw ? r0.apply(this, arguments) : undefined; };
    window.__run = (sec, show) => { const n = Math.max(3, Math.round(sec * 30)); for (let i = 0; i < n; i++) { draw = show && i >= n - 2; q.t += 1000 / 30; const L = [...q.L.values()]; q.L.clear(); for (const cb of L) cb(q.t); } draw = false; }; });
  const T0 = Date.now(), log = (m) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', m);
  const wait = async (sec, show) => { for (let s = sec; s > 0; s -= 1) { await Q.clearCards(p); await p.evaluate(([a, d]) => __run(a, d), [Math.min(1, s), !!show && s <= 1]); } await p.waitForTimeout(60); };
  const look = async (n, sec = 1) => { await wait(sec, true); await shot(n); log(n); };
  const L = () => p.evaluate(() => ({ ...ZH3D.lying(), dead: ZH.bodies().length, pileN: (ZH.S.pile || {}).n || 0 }));
  await kill(N, 22); await wait(5); res.night = await L(); ok(res.night.dead >= N * .8 && !res.night.dying && res.night.n === res.night.dead && res.night.frozen === res.night.n, 'the night\'s bodies lie frozen: ' + JSON.stringify(res.night));
  await p.evaluate(() => { ZH.S.z.length = 0; ZH.S.day++; ZH.S.hour = 7; }); await wait(4); res.morning = await L(); ok(res.morning.n >= res.night.dead && !res.morning.sinking, 'still there after 06:00: ' + JSON.stringify(res.morning));
  await p.evaluate(() => { ZH.S.sv.forEach((q) => { if (q.sleeping) { q.stateTicks = 0; } }); ZH.cleanPill(); }); await look('1_morning'); res.pill = await p.evaluate(() => (document.getElementById('cleanPill') || {}).textContent || ''); ok(/Clean up/.test(res.pill), 'the pill: ' + res.pill);
  await p.evaluate(() => { window.__draw = 1; const e = document.getElementById('cleanPill'); if (e) e.click(); else ZH.showClean(); }); for (let i = 0; i < 4; i++) { await p.evaluate(() => __run(.1, true)); await p.waitForTimeout(400); } await shot('2_pick'); await p.evaluate(() => { window.__draw = 0; });
  { const r = await p.evaluate(() => [...document.querySelectorAll('.cuR')].map((e) => e.getBoundingClientRect().width)); ok(r.length && r.every((w) => w > p.viewportSize().width * .7), 'the rows are full width: ' + r[0]); }
  res.est = await p.evaluate(() => document.getElementById('clEst').textContent);
  await p.evaluate(() => document.getElementById('clSend').click()); await p.waitForTimeout(300);
  res.spot = await p.evaluate(() => { const q = ZH.S.pile; return q && { x: q.x, y: q.y, gap: ZH.fenceGap(q) }; }); ok(res.spot && res.spot.gap > 1, 'the pile stands outside the fence: ' + JSON.stringify(res.spot));
  /* step on to a few loads in, with a picture on the way */
  const run = (cond, max) => p.evaluate(([c, max]) => { const f = new Function('ZH', 'return ' + c); let n = 0; while (n < max && !f(ZH)) { ZH.step(10); n += 10; const S = ZH.S; for (const z of S.z) z.escaped = true, z.hp = 0; for (const q of document.querySelectorAll('#eventModal button')) q.click(); } return n; }, [cond, max]);
  res.t1 = await run('ZH.S.sv.some((q) => q.clP === "haul" && q.clL.length > 1 && Math.hypot(q.w.x - ZH.S.pile.x, q.w.y - ZH.S.pile.y) < 3)', 12000); await p.evaluate(() => { const q = ZH.S.sv.find((s) => s.clP === 'haul' && s.clL.length) || ZH.S.pile; ZH.cam.z = 2.2; ZH.centerOn((q.w || q).x, (q.w || q).y); }); await look('3_cart', 2); res.cart = await L(); ok(res.cart.cart > 0, 'bodies ride on the cart: ' + JSON.stringify(res.cart));
  res.back = await p.evaluate(() => { const s = ZH.S.sv.find((q) => q.clL && q.clL.length); if (!s) return null; const n = ZH.cleanLeft(), l = s.clL.length; s.mode = 'free'; s.stateTicks = 50; ZH.step(1); return { l, same: n === ZH.cleanLeft(), gone: !s.clL }; }); ok(res.back && res.back.same && res.back.gone, 'a dropped load is not lost: ' + JSON.stringify(res.back));
  res.t2 = await run('ZH.cleanLeft() === 0', 30000); res.done = await L(); res.hour = await p.evaluate(() => ZH.S.hour); ok(res.done.pileN >= res.night.dead && !res.done.dead, 'every body ends up on the pile: ' + JSON.stringify(res.done)); ok(!(await p.evaluate(() => ZH.crewOf().length)), 'nobody left cleaning');
  await p.evaluate(() => { const q = ZH.S.pile; ZH.cam.z = 2.2; ZH.centerOn(q.x, q.y); ZH.cleanPill(); }); await look('4_pile', 2); res.pileDrawn = await L(); ok(res.pileDrawn.pile > 0, 'the pile is drawn');
  /* reload: the save keeps the pile and a body */
  await p.evaluate(() => { ZH.S.wood = 40; const q = ZH.S.pile; ZH.tapAt(...(() => { const c = ZH.project(q.x, q.y); return [c.x, c.y]; })()); }); await p.waitForTimeout(700); await shot('5_card'); const w0 = await p.evaluate(() => [ZH.S.wood, ZH.S.sv[0].sat]);
  await p.evaluate(() => { const e = [...document.querySelectorAll('#eventModal button')].find((q) => /Light it/.test(q.textContent)); if (e) e.click(); }); await look('6_fire', 5); res.lit = await p.evaluate(() => ({ lit: !!(ZH.S.pile && ZH.S.pile.lit), wood: ZH.S.wood, sat: ZH.S.sv[0].sat })); ok(res.lit.lit && res.lit.wood < w0[0], 'a tap lights it, for wood: ' + JSON.stringify(res.lit)); ok((await L()).fire, 'the fire is drawn');
  await p.evaluate(() => { const q = ZH.S.pile; q.lit -= (q.until - q.lit) * .6; }); await look('7_low', 3);
  await run('!ZH.S.pile', 9000); await look('8_ash', 2); ok(await p.evaluate(() => !ZH.S.pile && !!ZH.S.ash), 'it burns out to ash');
  /* ignored: they clear them anyway */
  await kill(8, 11); await wait(4); res.day = await L(); ok(res.day.n >= 8, 'daytime kills stay too: ' + JSON.stringify(res.day));
  res.saved = await p.evaluate(() => JSON.parse(ZH.serialize()).S.dead.length); ok(res.saved >= 8, 'bodies are in the save');
  await p.evaluate(() => { ZH.S.hour = 10; for (const s of ZH.S.sv) { s.hp = s.max; s.hunger = s.thirst = s.fatigue = 10; } }); res.t3 = await run('ZH.cleanLeft() < 4 || ZH.S.hour >= 19', 9000); res.alone = await L(); log('alone: ' + await p.evaluate(() => JSON.stringify({ h: ZH.S.hour, crew: ZH.S.crew, left: ZH.cleanLeft(), z: ZH.S.z.filter((z) => z.hp > 0).map((z) => [z.type, z.mode, z.human, z.zoo].join()), sv: ZH.S.sv.map((q) => [q.mode, q.why, q.noClean > ZH.S.tick].join('|')) }))); ok(res.alone.pileN + (8 - res.alone.dead) > 0, 'ignored, someone clears them slowly: ' + JSON.stringify(res.alone));
  /* a reload draws them again */
  res.re = await p.evaluate(() => { ZH.saveGame(); return ZH.bodies().length + ((ZH.S.pile || {}).n || 0); });
  if (p.errs.length) bad.push('page errors: ' + [...new Set(p.errs)].slice(0, 4).join(' | '));
  console.log(JSON.stringify(res)); console.log(bad.length ? 'FAILED\n - ' + bad.join('\n - ') : 'cleanup_check ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
