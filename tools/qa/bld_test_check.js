// tools/qa/bld_test_check.js — the Building test page (?bld=1, owner 18 Dec): opens with both looks, shows a building, Next / Turn work, no page errors.
// Run: node tools/qa/bld_test_check.js -> runs/look2/bldtest_<look>_<n>.png
const Q = require('./lib'), path = require('path'), fs = require('fs'); const OUT = path.join(__dirname, '../../runs/look2'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await Q.launch(); let bad = 0;
  for (const look of ['1', '2']) {
    const p = await Q.page(b, { w: 390, h: 844, dsf: 2 }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(Q.BASE + `/index.html?3d=1&bld=1&look=${look}&b=well`);
    await p.waitForFunction(() => { const i = document.getElementById('bldImg'); return i && i.src && i.src.startsWith('data:'); }, null, { timeout: 120000 });
    await p.waitForTimeout(600); await p.screenshot({ path: `${OUT}/bldtest_${look}_1.png` });
    const s0 = await p.evaluate(() => document.getElementById('bldImg').src.length); await p.click('#bldTurn'); await p.waitForTimeout(400); const s1 = await p.evaluate(() => document.getElementById('bldImg').src.length);
    await p.click('#bldNext'); await p.waitForTimeout(400); const info = await p.evaluate(() => document.getElementById('zooInfo').textContent); await p.screenshot({ path: `${OUT}/bldtest_${look}_2.png` });
    const ok = s0 !== s1 && /of \d+/.test(info) && !errs.length; if (!ok) bad++; console.log(look, ok ? 'OK' : 'FAIL', info, errs.slice(0, 3)); await p.close(); }
  await b.close(); process.exit(bad ? 1 : 0); })();
