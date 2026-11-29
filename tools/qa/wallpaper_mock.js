// tools/qa/wallpaper_mock.js — UI chat, 29 Nov (the lock screen's wallpaper is the player's own town; owner: "Do 1 and then next"). Mockup only.
// Today the starting screen's lock screen shows the title's own town scene, blurred. The idea: a small picture of the town is saved when the game
// saves, and the lock screen shows it. Now (for comparison); A the town blurred, like today; B the town sharp, darker at the top and bottom
// so the words read; C B at the hour it was left (a night town is dark, lamps lit).
// Pictures: runs/ui_samples/wallpaper_<now|A|B|C>.png, wallpaper_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'saveGame, phTitle' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.waitForTimeout(5000);
  const shotTown = async (f) => {   /* everything but the 3D canvas hidden for the picture */
    await p.evaluate(() => { const cv = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; const keep = new Set(); for (let e = cv; e; e = e.parentElement) keep.add(e);
      window.__hid = []; for (const e of document.body.querySelectorAll('*')) if (!keep.has(e) && !e.contains(cv) && getComputedStyle(e).visibility !== 'hidden') { window.__hid.push([e, e.style.visibility]); e.style.visibility = 'hidden'; } });
    await p.waitForTimeout(400); await p.screenshot({ path: f, type: 'jpeg', quality: 70 }); await p.evaluate(() => { for (const [e, v] of window.__hid) e.style.visibility = v; }); };
  await shotTown('/tmp/town_day.jpg');
  await p.evaluate(() => { ZH.S.hour = 22; }); await p.waitForTimeout(3500); await shotTown('/tmp/town_night.jpg'); await p.evaluate(() => { ZH.S.hour = 9; }); await p.waitForTimeout(2500);
  await p.evaluate(() => { ZH.S.hour = 19; ZH.saveGame(); ZH.phTitle('lock'); }); await p.waitForTimeout(600);
  const day = 'data:image/jpeg;base64,' + fs.readFileSync('/tmp/town_day.jpg').toString('base64'), night = 'data:image/jpeg;base64,' + fs.readFileSync('/tmp/town_night.jpg').toString('base64');
  const setBg = (css) => p.evaluate((c) => { document.querySelector('#ptBox .ptDim').style.cssText = c; }, css);
  await p.screenshot({ path: path.join(out, 'wallpaper_now.png') });
  await setBg(`background:url(${day}) center/cover;filter:blur(10px) saturate(.8) brightness(.75);inset:-20px`); await p.screenshot({ path: path.join(out, 'wallpaper_A.png') });
  await setBg(`background:linear-gradient(180deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,0) 34%,rgba(0,0,0,0) 52%,rgba(0,0,0,.7) 100%),url(${day}) center/cover`); await p.screenshot({ path: path.join(out, 'wallpaper_B.png') });
  await setBg(`background:linear-gradient(180deg,rgba(0,0,0,.45) 0%,rgba(0,0,0,0) 34%,rgba(0,0,0,0) 52%,rgba(0,0,0,.6) 100%),url(${night}) center/cover`); await p.screenshot({ path: path.join(out, 'wallpaper_C.png') });
  await b.close(); console.log('ok');
})();
