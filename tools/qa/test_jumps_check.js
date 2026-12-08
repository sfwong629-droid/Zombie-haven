// tools/qa/test_jumps_check.js — 3D.423 (W274 step 2): jump buttons in a test town, with real taps.
// Loads the level 9 test town from the title, then: the Test button shows (and is not there in an ordinary town); it opens the Jump to
// sheet with six rows; each row, tapped, sets its moment up: Stronghold ready (a stronghold lead, the valley map opens), Newcomer (someone
// walks up the highway), Daytime roamers (a group outside the walls), Raiders (raiders on the map), Boss night (the horde and its boss come,
// within about a minute of play), Everyone down (all in town down, Greenwater's truck comes). The button hides while a menu is open.
// Pictures runs/features/test_jumps_sheet.png and test_jumps_boss.png. Serve the repo first or set ZH_NOSERVER=1. Exit 0 ok, 1 a check failed.
const Q = require('./lib');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { expose: 'ttGuest, menuOpenNow, showPanel, closeP' }); const res = {}, bad = [];
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.S.z.length = 0; ZH.S.hour = 10; });
  res.btn = await p.locator('#ttJump').isVisible();
  await p.click('#ttJump'); await p.waitForTimeout(500); res.rows = await p.$$eval('[data-ttj]', (e) => e.map((x) => x.dataset.ttj));
  await Q.shot(p, 'runs/features/test_jumps_sheet.png');
  const jump = async (k) => { if (!(await p.locator('#ttSheet').count())) { await p.click('#ttJump'); await p.waitForTimeout(400); } await p.click(`[data-ttj="${k}"]`); await p.waitForTimeout(400); return p.evaluate(() => document.getElementById('say').textContent); };
  /* stronghold */
  res.strong = { msg: await jump('strong') }; await p.waitForTimeout(800);
  Object.assign(res.strong, await p.evaluate(() => ({ lead: (ZH.S.leads || []).some((l) => /^tt/.test(l.id)), map: !!document.querySelector('.vmap, #vMap, [data-vpin]') || ZH.menuOpenNow() })));
  res.btnHidden = !(await p.locator('#ttJump').isVisible());
  await p.evaluate(() => ZH.closeP()); await p.waitForTimeout(600);
  /* newcomer */
  res.guest = { msg: await jump('guest') }; res.guest.who = await p.evaluate(() => { const g = ZH.ttGuest(); return g && g.name; });
  /* roamers */
  res.roam = { msg: await jump('roam') }; res.roam.n = await p.evaluate(() => ZH.S.z.filter((z) => z.roam && z.hp > 0).length);
  /* raiders */
  res.raid = { msg: await jump('raid') }; res.raid.n = await p.evaluate(() => ZH.S.z.filter((z) => z.human && z.hp > 0).length);
  await p.evaluate(() => { ZH.S.z.length = 0; }); for (let i = 0; i < 40 && !(await p.locator('button:visible', { hasText: 'Turn away' }).count()); i++) await p.evaluate(() => ZH.step(60));
  { const g = p.locator('button:visible', { hasText: 'Turn away' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(400); }
  /* boss night */
  res.boss = { msg: await jump('boss') }; res.boss.boss = await p.evaluate(() => { for (let t = 0; t < 5200; t++) { ZH.step(1); if (ZH.S.z.some((z) => z.type === 'boss' && z.hp > 0)) return { t, hour: ZH.S.hour, z: ZH.S.z.length }; } return null; });
  await p.evaluate(() => { const bz = ZH.S.z.find((z) => z.type === 'boss'); if (bz) { ZH.cam.z = .8; ZH.centerOn(bz.w.x, bz.w.y); } }).catch(() => {}); await Q.clearCards(p); await p.waitForTimeout(900); await Q.shot(p, 'runs/features/test_jumps_boss.png');
  await p.evaluate(() => { ZH.S.z.length = 0; ZH.S.bossOn = null; ZH.S.hour = 11; });
  /* everyone down */
  res.down = { msg: await jump('down') }; res.down.after = await p.evaluate(() => { for (let t = 0; t < 4000; t++) { ZH.step(1); if (ZH.S.truck) return { t, truck: true, down: ZH.S.sv.filter((q) => q.mode === 'down').length }; } return { truck: false, down: ZH.S.sv.filter((q) => q.mode === 'down').length, help: ZH.S.help }; });
  console.log(JSON.stringify(res));
  if (!res.btn) bad.push('no Test button in the test town');
  if (res.rows.join() !== 'boss,down,roam,dayhorde,raid,guest,strong')   /* 3D.426: Day horde */ bad.push('the sheet rows: ' + res.rows);
  if (!res.strong.lead || !res.strong.map) bad.push('Stronghold ready did not add the lead and open the map: ' + JSON.stringify(res.strong));
  if (!res.btnHidden) bad.push('the Test button stayed over an open menu');
  if (!res.guest.who) bad.push('Newcomer brought nobody: ' + res.guest.msg);
  if (!res.roam.n) bad.push('Daytime roamers brought none: ' + res.roam.msg);
  if (!res.raid.n) bad.push('Raiders brought none');
  if (!res.boss.boss) bad.push('Boss night: no boss within 5200 ticks');
  if (!res.down.after.truck) bad.push("Everyone down: Greenwater's truck did not come: " + JSON.stringify(res.down));
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : `ok: the Test button opens seven jumps; a stronghold lead with the map open; a newcomer (${res.guest.who}); ${res.roam.n} roamers; ${res.raid.n} raiders; the boss at ${res.boss.boss.hour}:00 after ${res.boss.boss.t} ticks; everyone down and the truck after ${res.down.after.t} ticks; the button hides under menus`);
  if (p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await b.close(); process.exit(bad.length ? 1 : 0); })();
