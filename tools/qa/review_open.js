// tools/qa/review_open.js — Planning chat, 13 Dec (owner, 00:16: a review of the latest build "From the beginning to the end of the game, focus on how the story is being told").
// Part 1 of the review's pictures: the first screen, the found phone's prologue, Hello, the opening scene and the first minutes of day 1, as a new player meets them.
// Pictures and the words on each screen: runs/review_13dec/open_*.jpg, open_log.json.   Run: ZH_NOSERVER=1 node tools/qa/review_open.js
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/review_13dec');
const log = []; let n = 0;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'BUILD_TAG' });
  const shot = async (name, sel) => { n++; const f = `open_${String(n).padStart(2, '0')}_${name}.jpg`; await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 80, timeout: 200000 }).catch((e) => console.log('shot fail', name, e.message.slice(0, 80)));
    const t = await p.evaluate((s) => { const e = s ? document.querySelector(s) : null; return (e ? e.innerText : document.body.innerText).replace(/\n{2,}/g, '\n').slice(0, 1500); }, sel || '').catch(() => ''); log.push({ f, t }); console.log(f, '|', t.replace(/\n/g, ' / ').slice(0, 260)); fs.writeFileSync(path.join(out, 'open_log.json'), JSON.stringify(log, null, 1)); };
  const swipe = async () => { await p.mouse.move(195, 764); await p.mouse.down(); await p.mouse.move(195, 544, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(700); };
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick') || document.getElementById('ptNew'), null, { timeout: 90000 }); await p.waitForTimeout(2500);
  await shot('first_screen');
  await p.click('#ptPick').catch(() => p.click('#ptNew')); await p.waitForTimeout(900); await shot('a_year_ago', '#plBox');
  await p.click('#plFF').catch(() => {}); await p.waitForTimeout(2500); await shot('advert_start', '#plVid'); await p.waitForTimeout(6000); await shot('advert_mid', '#plVid'); await p.waitForTimeout(9000); await shot('advert_late', '#plVid');
  for (let i = 0; i < 20 && await p.$('#plVid'); i++) { await p.waitForTimeout(3000); if (i === 12) await p.click('#plVX').catch(() => {}); }
  await p.waitForTimeout(1200); await shot('after_advert', '#plBox');
  const ids = await p.evaluate(() => [...document.querySelectorAll('#plBox .plN')].map((e) => e.id + (e.classList.contains('glow') ? '*' : ''))); console.log('notifs', ids);
  const g = ids.find((x) => x.endsWith('*')); if (g) { await p.click('#' + g.slice(0, -1)).catch(() => {}); await p.waitForTimeout(2500); await shot('channel6_start', '#plVid'); await p.waitForTimeout(8000); await shot('channel6_mid', '#plVid');
    for (let i = 0; i < 20 && await p.$('#plVid'); i++) { await p.waitForTimeout(3000); if (i === 12) await p.click('#plVX').catch(() => {}); } }
  await p.waitForTimeout(1500); await shot('that_night', '#plBox');
  await swipe(); await p.waitForTimeout(2500); await shot('one_year_later', '#plBox'); await p.waitForTimeout(2500); await shot('one_year_later_2', '#plBox');
  await swipe(); await p.waitForTimeout(1500); if (!await p.$('#hlBox')) { await p.click('#plLena').catch(() => {}); await p.waitForTimeout(1200); }
  for (let i = 0; i < 4 && await p.$('#hlBox'); i++) { await shot('hello_' + (i + 1), '#hlBox'); await p.click('#hlGo', { noWaitAfter: true }).catch(() => {}); await p.waitForTimeout(1200); }
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 200000 }).catch(() => console.log('town did not load'));
  await shot('loading_or_first_frame');
  for (let i = 0; i < 14; i++) { await p.waitForTimeout(5000); await shot('opening_' + (i + 1)); }   // the opening scene and the first minute, untouched
  console.log('build', await p.evaluate(() => ZH.BUILD_TAG), 'errs', p.errs.slice(0, 3)); await b.close(); })();
