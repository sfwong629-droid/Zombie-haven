// tools/qa/b56_repro.js — Planning chat, 13 Dec: repeats bug B56 (03-BUGS.md). A new town through Hello's Start; "No more tips" on the first card; the bot then builds for 40 game hours.
// Seen on 3D.487: Ben's first line ("Well's dry...") is still over the dock on day 3 with four water buildings standing. Fixed when the last line printed shows head: null.   Run: ZH_NOSERVER=1 node tools/qa/b56_repro.js
const Q = require('./lib'); const fs = require('fs'); const AP = fs.readFileSync(require('path').join(__dirname, '../balance/ap.js'), 'utf8');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'BUILD_TAG' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(900);
  await p.click('#ptPick'); await p.waitForTimeout(400); await p.click('#plSkip'); await p.waitForTimeout(400); for (let k = 0; k < 4; k++) { await p.click('#hlGo', { noWaitAfter: true }); await p.waitForTimeout(300); }
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 200000 }); await p.waitForTimeout(2500);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await p.waitForTimeout(6000);
  const head = () => p.evaluate(() => { const e = document.getElementById('hvHead'); return { head: e ? e.innerText.replace(/\s+/g, ' ').slice(0, 90) : null, stage: ZH.S.stage, introOff: !!ZH.S.introOff, cur: ZH.S.hv && ZH.S.hv.cur, done: ZH.S.hv && ZH.S.hv.doneK, day: ZH.S.day, hour: Math.floor(ZH.S.hour), water: ZH.world.buildings.filter((x) => /barrel|water/.test(x.type)).length }; });
  console.log('start', JSON.stringify(await head()));
  let clicked = false; for (let i = 0; i < 40 && !clicked; i++) { clicked = await p.evaluate(() => { const bs = [...document.querySelectorAll('#eventModal button')]; const n = bs.find((x) => /No more tips/.test(x.textContent)); if (n) { n.click(); return true; } return false; }); if (!clicked) { await p.evaluate(() => ZH.step(60)); await p.waitForTimeout(300); } }
  console.log('No more tips clicked:', clicked, JSON.stringify(await head()));
  await p.evaluate(AP); await p.evaluate(() => { AP._ans = () => { for (let i = 0; i < 8; i++) { const bs = [...document.querySelectorAll('#eventModal button')]; if (!bs.length) break; (bs.find((x) => /Got it|Welcome|OK/.test(x.textContent)) || bs[0]).click(); } }; });
  for (let h = 0; h < 40; h++) { await p.evaluate(() => { for (let k = 0; k < 1000; k += 50) { ZH.step(50); ZH.tripUpdate(); AP.tick(); } AP._ans(); AP.hour(); }); if (h % 8 === 7) console.log('h' + h, JSON.stringify(await head())); }
  await p.waitForTimeout(1500); await p.screenshot({ path: require('path').join(__dirname, '../../runs/review_13dec/b56_after.jpg'), type: 'jpeg', quality: 80 }); console.log('end', JSON.stringify(await head())); await b.close(); })();
