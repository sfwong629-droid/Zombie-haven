// tools/qa/look2_town.js — the world look study: the level-20 test town (every kind of building) by day, a few views.
// Run: node tools/qa/look2_town.js 1|2  -> runs/look2/t20_<n>_<look>.png
const Q = require('./lib'), path = require('path'), fs = require('fs'); const OUT = path.join(__dirname, '../../runs/look2'); fs.mkdirSync(OUT, { recursive: true });
const LOOK = process.argv[2] || '1';
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, dsf: 2, expose: 'centerOn, cam' });
  await p.addInitScript((lk) => { try { localStorage.setItem('zhLook', lk); } catch (e) {} }, LOOK);
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 });
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="20"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p);
  await p.addStyleTag({ content: '#app>:not(#world){display:none!important}#world>:not(canvas){display:none!important}#game{visibility:hidden!important}#cmdPill,.cmdPill,[id*=test i],[class*=test i]{display:none!important}' });
  await p.evaluate(() => { ZH.S.hour = 10.5; ZH.S.z.length = 0; if (ZH.ARRIVE) ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; });
  const bl = await p.evaluate(() => ZH.world.buildings.map((b) => [b.type, b.x + b.w / 2, b.y + b.h / 2]));
  console.log('types', [...new Set(bl.map((x) => x[0]))].join(' '));
  const xs = bl.map((x) => x[1]), ys = bl.map((x) => x[2]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const z0 = await p.evaluate(() => ZH.cam.z); let n = 0;
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) { if (process.argv[3] && +process.argv[3] !== gy * 3 + gx) { n++; continue; } const x = x0 + (x1 - x0) * (gx + .5) / 3, y = y0 + (y1 - y0) * (gy + .5) / 3;
    await p.evaluate(([x, y, z]) => { ZH.cam.z = z; ZH.centerOn(x, y); }, [x, y, z0 * 1.25]); await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) if (e.children.length < 6 && /^(🧪\s*Test|.*Take command.*)$/.test(e.textContent.trim()) && e.textContent.length < 60) e.style.display = 'none'; }); await p.waitForTimeout(3000); await Q.shot(p, `${OUT}/t20_${n++}_${LOOK}.png`); console.log('shot', n); }
  await b.close(); })();
