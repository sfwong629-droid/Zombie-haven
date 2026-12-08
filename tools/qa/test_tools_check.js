// tools/qa/test_tools_check.js — 3D.424 (W274 step 3): tester tools in a test town, with real taps.
// Loads the level 9 test town from the title, then: the Test sheet has a Tools tab with five rows; Fill the stock fills every store to its
// cap; Level up makes the Haven one level higher; Spawn zombies opens a list of kinds and a tap puts them just outside the town; Skip an
// hour runs the real game for an hour (the clock moves on by one hour); Skip a day moves the day on by one. Settings shows a Test town
// row that opens the same Tools tab. Pictures runs/features/test_tools_sheet.png, test_tools_spawn.png and test_tools_settings.png.
// Serve the repo first or set ZH_NOSERVER=1. Exit 0 ok, 1 a check failed.
const Q = require('./lib');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { expose: 'supplyCap, matCap, ammoCap, showSettings, closeP, zombieTypes' }); const res = {}, bad = [];
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.S.z.length = 0; ZH.S.hour = 10; });
  const sayT = () => p.evaluate(() => document.getElementById('say').textContent);
  const tools = async () => { if (!(await p.locator('#ttSheet').count())) { await p.click('#ttJump'); await p.waitForTimeout(400); } if (await p.locator('[data-tttab="tools"]').count()) await p.click('[data-tttab="tools"]'); await p.waitForTimeout(400); };
  await tools(); res.rows = await p.$$eval('[data-ttt],[data-ttsub]', (e) => e.map((x) => x.dataset.ttt || x.dataset.ttsub));
  await Q.shot(p, 'runs/features/test_tools_sheet.png');
  /* fill the stock */
  await p.evaluate(() => { ZH.S.food = ZH.S.water = ZH.S.wood = 1; ZH.S.ammo = 0; }); await p.click('[data-ttt="fill"]'); await p.waitForTimeout(300);
  res.fill = await p.evaluate(() => ({ food: ZH.S.food === ZH.supplyCap(), water: ZH.S.water === ZH.supplyCap(), wood: ZH.S.wood === ZH.matCap(), ammo: ZH.S.ammo === ZH.ammoCap() }));
  /* level up */
  res.lvl0 = await p.evaluate(() => ZH.S.lvl); await tools(); await p.click('[data-ttt="level"]'); await p.waitForTimeout(600); await Q.clearCards(p);
  res.lvl1 = await p.evaluate(() => ZH.S.lvl); res.lvlMsg = await sayT();
  /* spawn zombies */
  await p.evaluate(() => { ZH.S.z.length = 0; }); await tools(); await p.click('[data-ttsub="spawn"]'); await p.waitForTimeout(400);
  res.kinds = await p.$$eval('[data-ttz]', (e) => e.map((x) => x.dataset.ttz)); await Q.shot(p, 'runs/features/test_tools_spawn.png');
  const k0 = res.kinds.find((k) => k !== 'boss') || res.kinds[0]; await p.click(`[data-ttz="${k0}"]`); await p.waitForTimeout(300);
  res.spawn = await p.evaluate((k) => ({ n: ZH.S.z.filter((z) => z.type === k && z.hp > 0).length, all: ZH.S.z.length }), k0); res.spawnMsg = await sayT();
  await p.evaluate(() => { ZH.S.z.length = 0; });
  /* skip an hour, then a day */
  const skip = async (k) => { const t0 = await p.evaluate(() => ({ d: ZH.S.day, h: ZH.S.hour })); await tools(); await p.click(`[data-ttt="${k}"]`);
    await p.waitForFunction(() => /^⏩ Day/.test(document.getElementById('say').textContent), null, { timeout: 240000 }).catch(() => {});
    const t1 = await p.evaluate(() => ({ d: ZH.S.day, h: ZH.S.hour })); return { t0, t1, msg: await sayT(), hrs: (t1.d - t0.d) * 24 + (t1.h - t0.h) }; };
  res.hour = await skip('hour'); await p.evaluate(() => { ZH.S.z.length = 0; document.getElementById('say').textContent = ''; }); res.day = await skip('day');
  /* settings */
  await Q.clearCards(p); await p.evaluate(() => ZH.showSettings()); await p.waitForTimeout(600); res.stRow = await p.locator('#stTT').count();
  if (res.stRow) { await p.locator('#stTT').scrollIntoViewIfNeeded(); await Q.shot(p, 'runs/features/test_tools_settings.png'); await p.click('#stTT'); await p.waitForTimeout(500); res.stOpens = await p.evaluate(() => { const o = document.getElementById('ttSheet'); return o && o.dataset.tab; }); }
  console.log(JSON.stringify(res));
  if (res.rows.join() !== 'hour,day,fill,level,spawn') bad.push('the Tools rows: ' + res.rows);
  if (!Object.values(res.fill).every(Boolean)) bad.push('Fill the stock: ' + JSON.stringify(res.fill));
  if (res.lvl1 !== res.lvl0 + 1) bad.push(`Level up: ${res.lvl0} -> ${res.lvl1}`);
  if (res.kinds.length < 4) bad.push('Spawn zombies lists ' + res.kinds.length + ' kinds');
  if (!res.spawn.n) bad.push('Spawn zombies made none: ' + res.spawnMsg);
  if (res.hour.hrs < 1 || res.hour.hrs > 2) bad.push('Skip an hour moved ' + res.hour.hrs + ' hours');
  if (res.day.hrs < 24 || res.day.hrs > 25) bad.push('Skip a day moved ' + res.day.hrs + ' hours');
  if (!res.stRow || res.stOpens !== 'tools') bad.push('Settings: no Test town row, or it did not open Tools');
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : `ok: five tools; stores full; level ${res.lvl0} to ${res.lvl1}; ${res.kinds.length} kinds, ${res.spawn.n} ${k0} spawned; an hour (${res.hour.msg}); a day (${res.day.msg}); Settings opens Tools`);
  if (p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await b.close(); process.exit(bad.length ? 1 : 0); })();
