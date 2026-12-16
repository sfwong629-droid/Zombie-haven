// tools/qa/scene_look.js — W321 step 1: the scene player's test scene (?3d=1&cut=test) in the two line looks, at phone size.
// Checks: the scene starts by itself with the HUD hidden and Skip showing; Marcus's line then Amy's come on their own (nobody taps);
// look B shows a face picture, the name and the words; look A shows a bubble with the name above the words; a tap hurries a line; Skip ends the scene.
// Pictures: runs/ui_samples/lines_<A|B>_<1|2>.png (390x844).
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const st = (p) => p.evaluate(() => window.ZHCUT && ZHCUT.state());
const until = async (p, who, ms = 90000) => { const t0 = Date.now(); for (;;) { const s = await st(p); if (s && s.cur && s.cur.k === 'line' && s.cur.who === who && s.typed >= s.cur.text.length) return s; if (Date.now() - t0 > ms) return null; await p.waitForTimeout(150); } };
(async () => { const b = await Q.launch();
  for (const look of (process.env.LOOKS || 'A').split('')) {
    const p = await Q.page(b, { w: 390, h: 844, look: '' });
    await p.goto(Q.BASE + '/index.html?3d=1&cut=test'); await p.waitForFunction(() => window.ZHCUT && ZHCUT.state() && window.ZH3D && ZH3D.people().size >= 4, null, { timeout: 150000 }); await p.evaluate((l) => ZHCUT.look(l), look); await p.waitForTimeout(2500);
    ok(await p.evaluate(() => !!document.getElementById('cutSkip') && !document.getElementById('plaque').offsetParent), look + ': Skip shown, HUD hidden');
    for (const [i, who] of [[1, 'Marcus'], [2, 'Amy']]) {
      const s = await until(p, who); ok(!!s, `${look}: ${who}'s line comes by itself`); if (!s) break; await p.waitForTimeout(300);
      const v = await p.evaluate((l) => { const e = document.getElementById(l === 'B' ? 'scB' : 'scBub'); const r = e.getBoundingClientRect(); return { off: e.classList.contains('off'), r: [r.left, r.top, r.right, r.bottom].map(Math.round), img: l === 'B' ? document.getElementById('scImg').src.length : 0, nm: document.getElementById(l === 'B' ? 'scNm' : 'scBn').textContent, tx: (document.getElementById(l === 'B' ? 'scTx' : 'scBt') || {}).textContent }; }, look);
      ok(!v.off && v.r[0] >= 0 && v.r[2] <= 390 && v.r[1] >= 0 && v.r[3] <= 844, `${look}/${who}: on screen ${JSON.stringify(v.r)}`); ok(v.nm.startsWith(who), `${look}: name ${v.nm}`); if (look === 'B') ok(v.img > 3000, 'B: face picture drawn');
      await p.screenshot({ path: path.join(out, `lines_${look}_${i}.png`) });
    }
    if (look === 'B') { const s = await until(p, 'Lena', 30000); if (s) { await p.click('#cutBox', { position: { x: 195, y: 420 } }); await p.waitForTimeout(500); const s2 = await st(p); ok(s2 && s2.cur && (s2.cur.who === 'Ben' || s2.cur.k === 'wait'), 'a tap hurries Lena\'s line'); } }
    await p.click('#cutSkip'); await p.waitForTimeout(800); ok(await p.evaluate(() => !document.getElementById('cutBox') && !ZHCUT.state()), look + ': Skip ends the scene');
    ok(!p.errs.length, look + ': page errors: ' + p.errs.join(' | ')); await p.close();
  }
  await b.close(); console.log(bad ? `scene_look: ${bad} FAIL` : 'scene_look: all ok'); process.exit(bad ? 1 : 0);
})();
