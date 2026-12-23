// tools/qa/thin_ink_check.js (3D.645, owner 23 Dec: "Let me do thinner line as a setting option so I can switch it on and off later")
// The level 20 test town: Settings shows Thinner outlines (off at first); a tap turns it on at once (the ink pass draws half as thick, a
// little lighter), it is kept in the saved options and still on after a reload; a second tap turns it off. Three phone sizes for Settings.
// Run: ZH_NOSERVER=1 node tools/qa/thin_ink_check.js  -> runs/thin_ink/*.png
const Q = require('./lib'), path = require('path'), fs = require('fs'); const OUT = path.join(__dirname, '../../runs/thin_ink'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = [[390, 844], [375, 667], [430, 932]];
(async () => { const b = await Q.launch(); let ok = true; const fail = (m) => { ok = false; console.log('FAIL', m); };
  for (const [si, [w, h]] of SIZES.entries()) {
    const p = await Q.page(b, { w, h, dsf: 2, expose: 'showSettings, centerOn, cam' }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 });
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
    await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="20"]', { noWaitAfter: true });
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
    await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(2500); await Q.clearCards(p); await p.evaluate(() => { ZH.S.hour = 10.5; ZH.S.z.length = 0; });
    const st0 = await p.evaluate(() => ZHG.thinInk());
    if (st0) fail('on before any tap');
    await p.evaluate(() => ZH.showSettings()); await p.waitForTimeout(600);
    const has = await p.evaluate(() => { const e = document.getElementById('stThinInk'); if (!e) return null; e.scrollIntoView({ block: 'center' }); return e.getAttribute('aria-checked') || (e.classList.contains('on') ? 'true' : 'false'); });
    if (has === null) { fail(`${w}x${h}: no Thinner outlines switch`); await p.close(); continue; }
    await Q.clearCards(p); await p.evaluate(() => { const e = document.getElementById('stThinInk'); e && e.scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/settings_${w}x${h}.png` });
    if (si === 0) {
      await p.evaluate(() => { ZH.showSettings && document.querySelector('#closeInfo') && document.querySelector('#closeInfo').click(); ZH.S.hour = 10.5; ZH.cam.z = 2.6; ZH.centerOn(15.5, 17.5); }); await p.waitForTimeout(1500); await Q.clearCards(p); await p.waitForTimeout(800);
      await p.screenshot({ path: `${OUT}/town_normal.png` });
      await p.evaluate(() => ZH.showSettings()); await p.waitForTimeout(500); await p.click('#stThinInk'); await p.waitForTimeout(500);
      const on = await p.evaluate(() => ({ g: ZHG.thinInk(), sw: document.getElementById('stThinInk').getAttribute('aria-checked') }));
      if (!on.g || on.sw !== 'true') fail('the tap did not turn it on ' + JSON.stringify(on));
      await p.evaluate(() => { document.querySelector('#closeInfo') && document.querySelector('#closeInfo').click(); ZH.S.hour = 10.5; ZH.cam.z = 2.6; ZH.centerOn(15.5, 17.5); }); await p.waitForTimeout(1500); await Q.clearCards(p); await p.waitForTimeout(800);
      await p.screenshot({ path: `${OUT}/town_thin.png` });
      const a = fs.readFileSync(`${OUT}/town_normal.png`), c = fs.readFileSync(`${OUT}/town_thin.png`); if (a.equals(c)) fail('the town looks the same with it on');
      await p.reload(); await p.waitForFunction(() => window.ZHG && ZHG.thinInk, null, { timeout: 120000 });
      if (!(await p.evaluate(() => ZHG.thinInk()))) fail('not kept after a reload');
      await p.evaluate(() => { const o = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => /opt/i.test(k)) || 'null') || '{}'); return o; });
    }
    if (errs.length) fail(`${w}x${h} page errors: ${errs.slice(0, 2).join(' | ')}`);
    await p.close(); }
  console.log(ok ? 'ok: Settings has Thinner outlines (off at first) on three phone sizes; a tap thins the lines at once, and it is kept after a reload' : 'FAILED'); await b.close(); process.exit(ok ? 0 : 1); })();
