// tools/qa/shlab_check.js [OUTDIR] — 3D.580 the Stronghold test (?shlab=1): opens on its own page, the Clinic starts in the gloom with the
// closer camera; the real game's practice has neither. Writes OUTDIR/shlab_page.png and shlab_run.png.
const Q = require('./sh_lib'); const path = require('path');
const OUT = process.argv[2] || path.join(__dirname, '..', '..', 'runs', 'strongholds', 'gloom');
(async () => { const b = await Q.launch(); let bad = 0;
  const p = await Q.open(b, { w: 390, h: 844 }); await p.goto(Q.HOST + '/index.html?shlab=1'); await p.waitForFunction(() => window.ZH && document.getElementById('prGo'), null, { timeout: 60000 }); await p.waitForTimeout(4000);
  const pg = await p.evaluate(() => ({ go: !!document.getElementById('prGo'), txt: (document.getElementById('ib') || {}).innerText || '' }));
  if (!pg.go || !/Stronghold test/.test(pg.txt)) { console.log('FAIL: the test page did not open', JSON.stringify(pg).slice(0, 200)); bad++; }
  await Q.shot(p, path.join(OUT, 'shlab_page.png'));
  await p.evaluate(() => { ZH.S.shCoached = true; document.getElementById('prGo').click(); }); await p.waitForTimeout(3500);
  const r = await p.evaluate(() => { const H = ZH.S.sh; return H ? { gloom: !!H.gloom, cz: H.cz, saved: false } : null; });
  if (!r || !r.gloom || r.cz < 2.4) { console.log('FAIL: the test run is not in the gloom / close camera', JSON.stringify(r)); bad++; }
  await Q.shot(p, path.join(OUT, 'shlab_run.png')); await p.close();
  const p2 = await Q.open(b, { w: 390, h: 844 }); await Q.newGame(p2); const r2 = await Q.practice(p2, 'clinic', 6, 4, true);
  const g2 = await p2.evaluate(() => ({ gloom: !!ZH.S.sh.gloom, cz: ZH.S.sh.cz }));
  if (!r2.ok || g2.gloom || g2.cz > 1.9) { console.log('FAIL: the real game\'s practice changed', JSON.stringify(g2)); bad++; }
  console.log(bad ? 'FAILED' : 'ok: the Stronghold test has the gloom and the close camera; the real game\'s strongholds do not', JSON.stringify(r), JSON.stringify(g2));
  await b.close(); process.exit(bad ? 1 : 0); })();
