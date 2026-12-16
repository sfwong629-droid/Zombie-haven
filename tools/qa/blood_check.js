// tools/qa/blood_check.js — 3D.557, W307 step 3: blood on the ground where a zombie or a person is hit, until 06:00
// (owner, 12 Dec, 00:10: "Blood as much as in E is ok"; mockup runs/ui_samples/horde_e.png).
// The level 9 test town (as in the mockup and bodies_check.js), the real game and renderer:
//  1. at night a packed group comes at the fence, the fighters hit it and the front rows are put down: a pool under each one who fell,
//     splashes where they were hit;
//  2. a survivor who is hit bleeds too;
//  3. Settings → Blood off: none shown, no new blood, the stronghold floors' old blood off too; on again: it is back;
//  4. still there at 02:00; at 06:00 it all dries away within a few seconds;
//  5. the Settings row is there on three phone sizes.
// Pictures runs/ui_samples/blood_{night,close,off,dawn}.png, blood_settings_{w}.png. ZH_NOSERVER=1 to serve itself. Exit 0 ok, 1 failed.
const Q = require('./lib'), path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, expose: 'mobZombie, OPTS, applyLook, saveOpts, isFighter, Wd, showSettings' }); const res = {}, bad = [];
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 });
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.OPTS.blood = true; ZH.saveOpts(); ZH.applyLook(); for (const z of ZH.S.z) z.escaped = true; });
  const pack = (n, hour) => p.evaluate(([n, hour]) => { const S = ZH.S, Z = ZH.Wd.WALLZONE, cx = (Z.x0 + Z.x1) / 2, top = Z.y0; S.hour = hour; S.z.length = 0;
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const per = 8, sp = .5;
    for (let i = 0; i < n; i++) { const r = Math.floor(i / per), c = i % per, z = ZH.mobZombie([cx, top - 2]); z.w.x = cx + (c - (per - 1) / 2) * sp + (rnd() - .5) * .35; z.w.y = top - 1.2 - r * sp - rnd() * .3; z.mode = 'walk'; z.stateTicks = 0; }
    const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away'); F.forEach((q, i) => { q.w = { x: cx - 4 + (i % 8) * 1.1, y: top + 2 + Math.floor(i / 8) }; });
    try { ZH.cam.z = .95; ZH.centerOn(cx, top + .5); } catch (e) {} ZH.ui(); return S.z.length; }, [n, hour]);
  const B = () => p.evaluate(() => ZH3D.blood());
  const waitRt = async (sec) => { await Q.clearCards(p); const t0 = await p.evaluate(() => ZH3D.rt()); await p.waitForFunction((t) => ZH3D.rt() >= t, t0 + sec, { timeout: 240000, polling: 250 }).catch(async () => { await Q.clearCards(p); await p.waitForFunction((t) => ZH3D.rt() >= t, t0 + sec, { timeout: 240000, polling: 250 }); }); };
  /* hits: a few blows on the front rows first (splashes), then they go down (pools) */
  const hitFront = (k, dmg) => p.evaluate(([k, dmg]) => { const front = ZH.S.z.filter((z) => z.hp > 0).sort((u, v) => v.w.y - u.w.y).slice(0, k); front.forEach((z) => { z.hp = dmg ? Math.max(1, z.hp - dmg) : 0; z.hitT = 9; }); return front.length; }, [k, dmg]);
  // 1. night
  await pack(64, 21); await waitRt(1.2); res.start = await B();
  for (let r = 0; r < 3; r++) { await hitFront(28, 2); await waitRt(.4); }
  res.hits = await B(); if (res.hits.n < 28) bad.push('hits should leave splashes (one or more per hit): ' + JSON.stringify(res.hits));
  res.killed = await hitFront(28, 0); await p.evaluate(() => ZH.step(2)); await waitRt(4); res.night = await B();
  if (res.night.n < res.hits.n + res.killed) bad.push(`a pool under each of the ${res.killed} who fell: ` + JSON.stringify(res.night));
  if (res.night.n > 900) bad.push('far more blood than mockup E: ' + JSON.stringify(res.night));
  await Q.clearCards(p); await p.screenshot({ path: path.join(out, 'blood_night.png') });
  await p.evaluate(() => { const f = ZH.S.z.filter((z) => z.hp <= 0 || true).slice(0, 1)[0]; const Z = ZH.Wd.WALLZONE; try { ZH.cam.z = 1.9; ZH.centerOn((Z.x0 + Z.x1) / 2, Z.y0 - 1); } catch (e) {} });
  await waitRt(.6); await Q.clearCards(p); await p.screenshot({ path: path.join(out, 'blood_close.png') });
  // 2. a survivor hit
  const n0 = (await B()).n; await p.evaluate(() => { const q = ZH.S.sv.find((s) => s.hp > 10 && s.w && s.mode !== 'away'); q.hp -= 5; q.hitT = 9; }); await waitRt(.5); res.person = await B();
  if (res.person.n <= n0) bad.push('a survivor who is hit should bleed: ' + JSON.stringify(res.person));
  // 3. Settings off and on
  await p.evaluate(() => { ZH.OPTS.blood = false; ZH.saveOpts(); }); await waitRt(.4); res.off = await B();
  const n1 = res.off.n; await hitFront(10, 2); await waitRt(.5); res.offHit = await B();
  if (res.off.shown || res.off.gore !== 0) bad.push('Blood off: nothing shown, the stronghold blood off: ' + JSON.stringify(res.off));
  if (res.offHit.n !== n1) bad.push('Blood off: no new blood: ' + JSON.stringify(res.offHit));
  await Q.clearCards(p); await p.screenshot({ path: path.join(out, 'blood_off.png') });
  await p.evaluate(() => { ZH.OPTS.blood = true; ZH.saveOpts(); }); await waitRt(.4); res.on = await B(); if (!res.on.shown || res.on.gore !== 1) bad.push('Blood on again: ' + JSON.stringify(res.on));
  // 4. 02:00 then 06:00
  await p.evaluate(() => { ZH.S.day++; ZH.S.hour = 2; }); await waitRt(3); res.later = await B(); if (res.later.n < res.on.n || res.later.drying) bad.push('still there at 02:00: ' + JSON.stringify(res.later));
  await p.evaluate(() => { ZH.S.hour = 6; }); await waitRt(.7); res.dawn0 = await B(); await waitRt(5); res.dawn = await B();
  if (res.dawn.n) bad.push('at 06:00 it should all have dried away: ' + JSON.stringify(res.dawn));
  await Q.clearCards(p); await p.screenshot({ path: path.join(out, 'blood_dawn.png') });
  // 5. the Settings row
  for (const [w, h] of [[360, 740], [390, 844], [430, 932]]) { await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => ZH.showSettings()); await p.waitForTimeout(700);
    const row = await p.evaluate(() => { const t = document.getElementById('stBlood'); if (!t) return null; t.scrollIntoView({ block: 'center' }); const r = t.getBoundingClientRect(), row = t.closest('.phR'); return { on: t.classList.contains('on'), x: r.right <= innerWidth, words: row ? row.innerText : '' }; });
    if (!row || !row.on || !row.x || !/Blood/.test(row.words)) bad.push(`Settings → Blood at ${w}: ` + JSON.stringify(row)); res['set' + w] = row;
    await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, `blood_settings_${w}.png`) }); await p.evaluate(() => ZH.closeP()); }
  console.log(JSON.stringify(res)); console.log(bad.length ? 'FAILED\n - ' + bad.join('\n - ') : 'blood_check ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
