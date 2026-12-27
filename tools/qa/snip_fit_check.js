// tools/qa/snip_fit_check.js — 26 Dec: every small picture of what to tap in the haven's chat fits its bubble and the screen, from 320 to 430 wide (css/phone.css, .hvSnip).
// Each picture is put in the real chat and measured there. W=390: only that width. Pictures: runs/ui_samples/snip_fit_<width>.png
process.env.ZH_NOSERVER = '1'; const Q = require('./lib'), path = require('path');
const SIZES = [[320, 568], [360, 740], [375, 812], [390, 844], [430, 932]].filter((s) => !process.env.W || s[0] === +process.env.W);
(async () => { const b = await Q.launch(); let bad = 0;
  for (const [w, h] of SIZES) {
    const p = await Q.page(b, { w, h, look: '', expose: 'hv, hvLog, hvFlush, showHaven, HV' }); await Q.newGame(p); await p.evaluate(() => { ZH.S.introOff = true; ZH.S.stage = 2; }); await Q.clearCards(p);
    const n = await p.evaluate(() => { ZH.hvFlush(); const L = [...new Set(Object.values(ZH.HV).filter((x) => x && x.snip).map((x) => x.snip.join('|')))]; for (const t of L) ZH.hvLog('snip', t); ZH.showHaven(); return L.length; }); await p.waitForTimeout(900);
    const R = await p.evaluate(() => [...document.querySelectorAll('.hvSnip')].map((s) => { const r = s.getBoundingClientRect(), P = [...s.querySelectorAll('.hvPic')].map((e) => e.getBoundingClientRect()); return { t: s.dataset.snip, right: Math.round(r.right), tiles: Math.round(Math.max(...[...s.querySelectorAll('.hvSt, .hvPic, .hvSt b')].map((e) => e.getBoundingClientRect().right))), high: P.some((q) => q.height > q.width + 8), cut: [...s.querySelectorAll('.hvTx')].some((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) }; }));
    const F = R.filter((r) => r.tiles > r.right || r.right > w || r.high || r.cut); const ok = R.length >= n && n > 8 && !F.length && !p.errs.length; if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${w}: ${R.length} of ${n} pictures ${JSON.stringify(F)} ${p.errs[0] || ''}`);
    await p.evaluate(() => { const s = [...document.querySelectorAll('.hvSnip')].pop(); if (s) s.scrollIntoView({ block: 'end' }); }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(__dirname, `../../runs/ui_samples/snip_fit_${w}.png`) }); await p.close(); }
  await b.close(); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0); })().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
