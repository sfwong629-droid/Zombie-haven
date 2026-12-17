// tools/qa/boss_card_check.js: 3D.571 the boss cards draw each boss's own model, never the old repainted zombie
// (the Gatling Boss has no Field Note card of its own)
// usage: node tools/qa/boss_card_check.js <out-prefix>
const { launch, page, newGame } = require('./lib');
(async () => {
  const out = process.argv[2] || 'runs/ui_samples/boss_card'; const b = await launch(); const p = await page(b, { look: '', expose: 'intro, BOSS_KINDS' });
  await newGame(p); let bad = 0;
  for (const bk of ['mutant', 'bloater', 'butcher', 'stalker']) {
    await p.evaluate(() => { for (const x of document.querySelectorAll('#eventModal button')) x.click(); });
    await p.evaluate((bk) => { ZH.S.intro = {}; ZH.S.introOff = false; ZH.intro('boss:' + bk); }, bk);
    await p.waitForTimeout(1500);
    // open "More" if the phone card hides the picture behind it
    await p.evaluate(() => { const m = [...document.querySelectorAll('button')].find((x) => /^more$/i.test(x.textContent.trim()) && x.offsetParent); if (m) m.click(); });
    await p.waitForFunction(() => { const im = document.querySelector('img[data-zpic]'); return im && im.naturalWidth > 2; }, null, { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(800);
    const r = await p.evaluate(() => { const im = document.querySelector('img[data-zpic]'); return im ? { mk: im.dataset.zpic, w: im.naturalWidth } : null; });
    console.log(bk, JSON.stringify(r)); if (!r || r.w < 10) bad++;
    await p.screenshot({ path: `${out}_${bk}.png` });
  }
  console.log(p.errs.length ? 'page errors: ' + p.errs.join(' | ') : 'no page errors'); await b.close(); process.exit(bad ? 1 : 0);
})();
