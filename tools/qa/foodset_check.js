// tools/qa/foodset_check.js — Video chat, story job 1, change 3 (W291; the setting approved 4 Dec as mockup B, "Other two are good"): "The town's food".
// At three phone sizes, phone look: the food card's Change opens the food page, which starts with a card of three choices (Eat tins, Fresh first, No tins), Fresh first chosen;
//  - No tins: the tins leave the food (only fresh food feeds anyone) and stay counted on the bar; Fresh first again puts them back;
//  - Eat tins: what is eaten comes off the tins first, and a day's rations are a fifth more; back on Fresh first they are as before;
//  - the choice is saved with the town; a town from before (no tins) has no such card; the card stays inside the sheet.
// Picture: runs/ui_samples/foodset_built_<size>.png, foodset_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, ui, rationNeed, setEat, tinsNow, showResource' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(2500); await p.evaluate(() => { const nf = document.getElementById('nfBox'); if (nf) nf.style.display = 'none'; const S = ZH.S; S.food = 22; S.tins = 14; ZH.ui(); });
    await p.click('#food'); await p.waitForTimeout(250); const lab = await p.evaluate(() => document.getElementById('fpMore').textContent); ok(/Change/.test(lab), `${n}: the card says Change: ${lab}`);
    await p.click('#fpMore'); await p.waitForTimeout(500);
    const st = () => p.evaluate(() => { const S = ZH.S, c = document.getElementById('eatCard'); const rows = c ? [...c.querySelectorAll('[data-eat]')] : []; const r = c ? c.getBoundingClientRect() : null;
      return { card: !!c, rows: rows.map((x) => x.dataset.eat + ':' + (x.querySelector('i') ? 1 : 0)).join(','), txt: c ? c.innerText.replace(/\s+/g, ' ') : '', l: r ? r.left : 0, r: r ? r.right : 0, W: innerWidth, food: S.food, tins: S.tins, store: S.tinStore || 0, eat: S.eat, bf: +document.getElementById('food').textContent, bt: +document.getElementById('tins').textContent, need: ZH.rationNeed().f }; });
    let s = await st(); const need0 = s.need;
    ok(s.card && s.rows === 'tins:0,fresh:1,none:0' && /Eat tins/.test(s.txt) && /Fresh first/.test(s.txt) && /No tins/.test(s.txt) && /8 fresh · 14 tins/.test(s.txt), `${n}: three choices, Fresh first chosen: ${JSON.stringify(s)}`);
    ok(s.l >= 0 && s.r <= s.W, `${n}: the card is inside the screen`);
    await p.screenshot({ path: path.join(out, `foodset_built_${n}.png`) });
    await p.click('[data-eat="none"]'); await p.waitForTimeout(400); s = await st();
    ok(s.eat === 'none' && Math.abs(s.food - 8) < 1e-6 && s.store === 14 && s.bf === 8 && s.bt === 14 && s.rows === 'tins:0,fresh:0,none:1', `${n}: No tins takes the tins out of the food and keeps them in the store: ${JSON.stringify(s)}`);
    if (n === 'phone') await p.screenshot({ path: path.join(out, 'foodset_built_none.png') });
    await p.click('[data-eat="fresh"]'); await p.waitForTimeout(400); s = await st(); ok(s.eat === 'fresh' && Math.abs(s.food - 22) < 1e-6 && s.tins === 14 && s.store === 0 && s.bf === 8 && s.bt === 14, `${n}: Fresh first puts them back: ${JSON.stringify(s)}`);
    await p.click('[data-eat="tins"]'); await p.waitForTimeout(400); s = await st(); ok(s.eat === 'tins' && Math.abs(s.need - need0 * 1.2) < 1e-6, `${n}: on tins a day's rations are a fifth more: ${s.need} against ${need0}`);
    s = await p.evaluate(() => { const S = ZH.S; S.food -= 3; ZH.ui(); return { food: S.food, tins: S.tins, bf: +document.getElementById('food').textContent, bt: +document.getElementById('tins').textContent }; });
    ok(Math.abs(s.tins - 11) < 1e-6 && s.bf === 8 && s.bt === 11, `${n}: Eat tins takes the tins first: ${JSON.stringify(s)}`);
    s = await p.evaluate(() => { const S = ZH.S; ZH.setEat('fresh'); S.food -= 3; ZH.ui(); return { tins: S.tins, bf: +document.getElementById('food').textContent, bt: +document.getElementById('tins').textContent, need: ZH.rationNeed().f, saved: JSON.parse(JSON.stringify(S)).eat }; });
    ok(Math.abs(s.tins - 11) < 1e-6 && s.bf === 5 && s.bt === 11 && Math.abs(s.need - need0) < 1e-6 && s.saved === 'fresh', `${n}: back on Fresh first: ${JSON.stringify(s)}`);
    s = await p.evaluate(() => { const S = ZH.S; delete S.tins; delete S.eat; ZH.showResource('food'); return { card: !!document.getElementById('eatCard'), need: ZH.rationNeed().f }; }); ok(!s.card && Math.abs(s.need - need0) < 1e-6, `${n}: a town from before has no such card`);
    await p.close();
  }
  if (!process.env.ONE) { fs.writeFileSync(path.join(out, 'foodset_sheet.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:flex;gap:22px;padding:22px">${[['foodset_built_phone.png', 'From the real build: Change opens the food page, which starts with the town\'s food'], ['foodset_built_none.png', 'After a tap on "No tins": only the 8 fresh food is left to eat; the 14 tins stay in the store']].map((x) => `<div><div style="font-size:18px;font-weight:700;margin:0 0 10px;width:390px;min-height:66px">${x[1]}</div><img src="${x[0]}" width="390" style="border-radius:26px;display:block"></div>`).join('')}</div></body>`);
    const s = await Q.page(b, { w: 846, h: 960, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/foodset_sheet.html'); await s.waitForTimeout(400); await s.screenshot({ path: path.join(out, 'foodset_built_sheet.png') }); fs.unlinkSync(path.join(out, 'foodset_sheet.html')); }
  await b.close(); console.log(bad ? `foodset_check: ${bad} FAILED` : 'foodset_check: all passed'); process.exit(bad ? 1 : 0);
})();
