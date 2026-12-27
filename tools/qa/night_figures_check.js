// tools/qa/night_figures_check.js (27 Dec): people and zombies stand out at night. The same frozen frame of a real test town is drawn with and without
// the light on figures (ZH3D.nightLift). By day the two must be the same; at night only figures may change, clearly but gently
// (the first try, 1.55x, turned shirts neon), and the light must be weaker close up.
// (By day a few pixels of smoke move by chance, never more than .03% of the picture.)
// Run (serve the repo first): node tools/qa/night_figures_check.js [w x h] [zoom]  -> runs/night_figures/{day,night}_{without,with}.png ; exit 1 on a fail or a page error
const Q = require('./lib'), path = require('path'), fs = require('fs'); const OUT = path.join(__dirname, '../../runs/night_figures'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const [size, zoom] = process.argv.slice(2), [w, h] = (size || '390x844').split('x').map(Number), bad = [], b = await Q.launch(), p = await Q.page(b, { w, h, dsf: 2, expose: 'mobZombie' });
  p.on('console', (m) => { if (/shader|program|GLSL|WebGL: INVALID/i.test(m.text()) && m.type() !== 'log' && !/ReadPixels|GPU stall/.test(m.text())) bad.push(m.text().slice(0, 300)); });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 }); await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="20"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 120000 }).catch(() => {});
  await p.waitForTimeout(3000); await Q.clearCards(p);
  await p.evaluate((z) => { const S = ZH.S, Z = (window.ZHWorld || ZH.Wd).WALLZONE, cx = (Z.x0 + Z.x1) / 2, cy = (Z.y0 + Z.y1) / 2; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; S.hour = 22; S.z.length = 0; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const q = ZH.mobZombie([cx, Z.y0 - 2]); q.w.x = cx + 3 + r() * 5; q.w.y = cy + 1 + r() * 5; q.mode = 'walk'; q.stateTicks = 0; S.z.push(q); } window.__v = () => { ZH.cam.z = z; ZH.centerOn(cx + 3.5, cy + 3); }; __v(); }, +(zoom || 1.4));
  await p.waitForTimeout(6000); await Q.clearCards(p);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; for (let i = setInterval(() => {}, 1e6); i > 0; i--) clearInterval(i); }); await p.waitForTimeout(500);
  for (const [n, hour] of [['night', 22], ['day', 12]]) {
    const r = await p.evaluate(async (hour) => { ZH.S.hour = hour; const T = performance.now(); performance.now = () => T; const cv = ZH3D.renderer.domElement, u = [], px = []; __v(); ZH3D.frame(); ZH3D.frame();
      for (const v of [0, 1]) { ZH3D.nightLift(v); ZH3D.frame(); u.push(cv.toDataURL('image/png')); } delete performance.now;
      for (const d of u) { const im = new Image(); im.src = d; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); px.push(g.getImageData(0, 0, c.width, c.height).data); }
      const L = (a, i) => .299 * a[i] + .587 * a[i + 1] + .114 * a[i + 2], [A, B] = px; let k = 0, a = 0, b = 0, darker = 0; for (let i = 0; i < A.length; i += 4) { const x = L(A, i), y = L(B, i); if (Math.abs(x - y) < 3) continue; k++; a += x; b += y; if (y < x - 3) darker++; }
      return { u, share: k / (A.length / 4), was: a / (k || 1), is: b / (k || 1), darker: darker / (k || 1) }; }, hour);
    r.u.forEach((d, i) => fs.writeFileSync(`${OUT}/${n}_${i ? 'with' : 'without'}.png`, Buffer.from(d.split(',')[1], 'base64')));
    console.log(n, 'changed', (r.share * 100).toFixed(2) + '% of the picture, brightness', r.was.toFixed(0), '->', r.is.toFixed(0), 'darker', (r.darker * 100).toFixed(1) + '%');
    if (n === 'day' && r.share > .001) bad.push('the day picture changed'); if (n === 'night' && (r.share < .004 || r.share > .1)) bad.push('not only figures changed at night'); if (n === 'night' && !(+zoom > 1.4) && (r.is < r.was * 1.12 || r.is > r.was * 1.45)) bad.push('figures are hardly brighter, or too bright'); }
  const k = await p.evaluate(() => { const at = (z) => { ZH.cam.z = z; for (let i = 0; i < 2; i++) ZH3D.frame(); return ZH3D.nightLift(); }; return [at(1.15), at(2.8)]; }); console.log('light at normal zoom and close up', k.map((x) => x.toFixed(2)).join(' ')); if (!(k[0] > .95 && k[1] < .4)) bad.push('the light does not go down close up');
  bad.push(...p.errs); console.log(bad.length ? 'FAIL ' + bad.slice(0, 3).join(' | ') : 'ok'); await b.close(); process.exit(bad.length ? 1 : 0); })().catch((e) => { console.log('ERR', e.message.slice(0, 400)); process.exit(1); });
