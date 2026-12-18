// tools/qa/bld_test_check.js — the Building test page (?bld=1, owner 18 Dec): every building on the map, the camera goes to each one; Close-up and Turn;
// both looks; no page errors. Run: node tools/qa/bld_test_check.js -> runs/look2/bldtest_<look>_<n>.png
const Q = require('./lib'), path = require('path'), fs = require('fs'); const OUT = path.join(__dirname, '../../runs/look2'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await Q.launch(); let bad = 0;
  for (const look of (process.argv[2] || '1,2').split(',')) {
    const p = await Q.page(b, { w: 390, h: 844, dsf: 2 }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); await p.goto(Q.BASE + `/index.html?3d=1&bld=1&look=${look}&b=${process.argv[3] || 'scrapyard'}`);
    await p.waitForFunction(() => window.ZH3D && ZH3D.ready && document.getElementById('zooInfo') && /of \d+/.test(document.getElementById('zooInfo').textContent), null, { timeout: 150000 });
    await p.waitForTimeout(4000); await p.screenshot({ path: `${OUT}/bldtest_${look}_1.png` });
    const placed = await p.evaluate(() => document.getElementById('zooInfo').textContent);
    await p.click('#bldNext'); await p.waitForTimeout(2500); await p.screenshot({ path: `${OUT}/bldtest_${look}_2.png` });
    await p.click('#bldZoom'); await p.waitForTimeout(2500); await p.click('#bldZoom'); await p.waitForTimeout(2500); await p.screenshot({ path: `${OUT}/bldtest_${look}_3.png` });
    await p.click('#bldCU'); await p.waitForFunction(() => { const i = document.getElementById('bldImg'); return i && i.src && i.src.startsWith('data:'); }, null, { timeout: 60000 });
    const s0 = await p.evaluate(() => document.getElementById('bldImg').src.length); await p.click('#bldTurn'); await p.waitForTimeout(500); const s1 = await p.evaluate(() => document.getElementById('bldImg').src.length);
    await p.screenshot({ path: `${OUT}/bldtest_${look}_4.png` });
    const missing = await p.evaluate(() => [...document.querySelectorAll('#zooPanel .zc')].length);
    const ok = s0 !== s1 && !/no room/.test(placed) && !errs.length; if (!ok) bad++; console.log(look, ok ? 'OK' : 'FAIL', placed, missing, errs.slice(0, 3)); await p.close(); }
  await b.close(); process.exit(bad ? 1 : 0); })();
