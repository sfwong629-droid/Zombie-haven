// tools/qa/wallpaper_check.js — UI chat, 3D.408 (the lock screen's wallpaper is the town as it was left; owner, 29 Nov: "C is ok").
// Phone look, two sizes:
//  - saving the town keeps a small picture of it (a JPEG about 240 px wide, under 60 KB) beside the save, at most once a minute (a forced
//    save, as going back to the title does, takes a new one);
//  - the starting screen's lock screen shows that picture, sharp, darker at the top and bottom; the town at night is dark;
//  - deleting the slot deletes the picture; the Glass look keeps no picture.
// Pictures: runs/ui_samples/wallpaper_built_<size>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const T = 'http://localhost:8765/index.html?3d=1';
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, saveGame, clearSlot' });
    await Q.newGame(p); await p.waitForTimeout(3500);
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 408, 'build before 3D.408');
    await p.evaluate(() => { ZH.S.hour = 21; }); await p.waitForTimeout(3000);
    const s1 = await p.evaluate(() => { ZH.saveGame(true); const u = localStorage.getItem('zombieHavenR1_shot'); return u && { jpg: u.startsWith('data:image/jpeg'), kb: Math.round(u.length * .75 / 1024), u: u.slice(-40) }; });
    ok(s1 && s1.jpg && s1.kb > 2 && s1.kb < 60, `${n}: a picture saved with the town: ${JSON.stringify(s1 && { jpg: s1.jpg, kb: s1.kb })}`);
    const dim = await p.evaluate(() => new Promise((r) => { const im = new Image(); im.onload = () => r([im.width, im.height]); im.onerror = () => r(null); im.src = localStorage.getItem('zombieHavenR1_shot'); }));
    ok(dim && dim[0] === 240 && dim[1] > 240, `${n}: 240 px wide, tall like the screen: ${dim}`);
    const lum = await p.evaluate(() => new Promise((r) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; r(Math.round(s / (d.length / 4) / 3)); }; im.src = localStorage.getItem('zombieHavenR1_shot'); }));
    ok(lum > 3 && lum < 160, `${n}: not blank, a town at night is darkish: average ${lum}`);
    const s2 = await p.evaluate(() => { ZH.S.hour = 12; ZH.saveGame(); return localStorage.getItem('zombieHavenR1_shot').slice(-40); });
    ok(s2 === s1.u, `${n}: an ordinary save within a minute keeps the picture`);
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptBox'), null, { timeout: 60000 }); await p.waitForTimeout(1500);
    const L = await p.evaluate(() => { const d = document.querySelector('#ptBox .ptDim'); return { mode: document.getElementById('ptBox').dataset.mode, wp: d.classList.contains('wp'), img: /url\("?data:image\/jpeg/.test(getComputedStyle(d).backgroundImage), grad: /linear-gradient/.test(getComputedStyle(d).backgroundImage), blur: getComputedStyle(d).backdropFilter }; });
    ok(L.mode === 'lock' && L.wp && L.img && L.grad && (L.blur === 'none' || !L.blur), `${n}: the lock screen shows the town: ${JSON.stringify(L)}`);
    await p.screenshot({ path: path.join(out, `wallpaper_built_${n}.png`) });
    ok(await p.evaluate(() => { ZH.clearSlot(0); return !localStorage.getItem('zombieHavenR1_shot'); }), `${n}: deleting the slot deletes the picture`);
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`);
    await p.close();
  }
  { const p = await Q.page(b, { w: 390, h: 844, look: 'glass', expose: 'saveGame' }); await Q.newGame(p); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => { ZH.saveGame(true); return !localStorage.getItem('zombieHavenR1_shot'); }), 'Glass look: no picture'); await p.close(); }
  await b.close(); console.log(bad ? `wallpaper_check: ${bad} FAIL` : 'wallpaper_check: all ok'); process.exit(bad ? 1 : 0);
})();
