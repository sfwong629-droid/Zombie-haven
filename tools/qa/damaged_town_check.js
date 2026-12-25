// tools/qa/damaged_town_check.js — the only town is damaged (from the separate audit of 25 Dec): the title shows it, its sheet can back it up, and nothing is erased by that.
// Serve the repo, then: node tools/qa/damaged_town_check.js   (OUT=folder saves a picture). Exit 0 ok, 1 failed.
const Q = require('./lib'), fs = require('fs');
(async () => { const b = await Q.launch(); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; }, RAW = '{"S":{broken';
  for (const [w, h] of [[320, 568], [390, 844]]) { const p = await Q.page(b, { w, h, look: '' }); const errs = []; p.on('pageerror', (e) => errs.push(String(e))); const U = Q.BASE + '/index.html?3d=0', mode = () => p.evaluate(() => ptBox.dataset.mode);
    await p.goto(U); await p.waitForSelector('#ptBox'); ok(await mode() === 'found', `${w}: nothing saved: the cover`);
    await p.evaluate((r) => localStorage.setItem('zombieHavenR1', r), RAW); await p.reload(); await p.waitForSelector('#ptBox'); ok(await mode() === 'home' && /Damaged/.test(await p.innerText('#ptP0')), 'the damaged town is on the first screen');
    await p.click('#ptP0'); await p.waitForSelector('#ptDb'); await p.waitForTimeout(400); if (process.env.OUT) await p.screenshot({ path: `${process.env.OUT}/damaged-${w}.png` });
    const fit = await p.evaluate(() => ['ptDb', 'ptDc', 'ptDx'].every((k) => { const e = document.getElementById(k), r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && e.scrollWidth <= e.clientWidth + 1; })); ok(fit, 'its three buttons fit');
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.click('#ptDb')]), t = fs.readFileSync(await d.path(), 'utf8'); ok(JSON.parse(t).rawText === RAW, 'Back up saves the damaged file as it is'); ok(await p.evaluate(() => localStorage.getItem('zombieHavenR1')) === RAW, 'and the town is still there');
    ok(!errs.length, 'no page errors ' + errs[0]); await p.close(); }
  console.log(bad ? bad + ' FAILED' : 'all ok'); await b.close(); process.exit(bad ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
