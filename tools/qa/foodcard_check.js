// tools/qa/foodcard_check.js — Video chat, story job 1, change 2 (W291; owner, 4 Dec: "I like a and d but it should show C when you click on it").
// At three phone sizes, phone look: a tap on the fresh food or on the tins opens one small card under them (fresh food, tins, "Eating: fresh first", Change);
// its numbers are the bar's; it stays inside the screen; a tap outside closes it; Change opens the food page; a town from before (no tins) opens the food page as it always did.
// Picture: runs/ui_samples/foodcard_built_<size>.png, foodcard_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, ui' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(2500); await p.evaluate(() => { const nf = document.getElementById('nfBox'); if (nf) nf.style.display = 'none'; const S = ZH.S; S.food = 22; S.tins = 14; ZH.ui(); });
    const card = () => p.evaluate(() => { const c = document.getElementById('foodPop'); if (!c) return null; const r = c.getBoundingClientRect(), t = c.innerText.replace(/\s+/g, ' ').trim(); return { t, l: r.left, r: r.right, top: r.top, W: innerWidth, icons: c.querySelectorAll('svg.zi').length, barB: document.querySelector('#plaque .res').getBoundingClientRect().bottom }; });
    await p.click('#food'); await p.waitForTimeout(250); let c = await card();
    ok(c && /Fresh food ?8/.test(c.t) && /Canned food ?14/.test(c.t) && /Eating: fresh first/.test(c.t), `${n}: a tap on the fresh food opens the card with the bar's numbers: ${JSON.stringify(c)}`);
    ok(c && c.l >= 0 && c.r <= c.W && c.top >= c.barB && c.icons === 2, `${n}: the card is inside the screen, under the bar, with the two icons: ${JSON.stringify(c)}`);
    await p.screenshot({ path: path.join(out, `foodcard_built_${n}.png`), clip: { x: 0, y: 0, width: w, height: 260 } });
    await p.mouse.click(w / 2, h * 0.6); await p.waitForTimeout(200); ok(!(await card()), `${n}: a tap outside closes the card`);
    await p.click('#tins'); await p.waitForTimeout(250); c = await card(); ok(!!c, `${n}: a tap on the tins opens the same card`);
    await p.click('#fpMore'); await p.waitForTimeout(400); const pg = await p.evaluate(() => ({ card: !!document.getElementById('foodPop'), panel: (document.getElementById('panel') || document.body).innerText.slice(0, 4000) })); ok(!pg.card && /food/i.test(pg.panel), `${n}: Change closes the card and opens the food page`);
    await p.evaluate(() => { try { ZH.closeP && ZH.closeP(); } catch (e) {} document.querySelectorAll('#panel .x, .pX').forEach((x) => x.click()); const S = ZH.S; delete S.tins; ZH.ui(); }); await p.waitForTimeout(300);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    const old = await p.evaluate(() => { document.getElementById('food').click(); return !!document.getElementById('foodPop'); }); ok(!old, `${n}: a town from before gets no card (the food page opens as before)`);
    await p.close();
  }
  if (!process.env.ONE) { fs.writeFileSync(path.join(out, 'foodcard_sheet.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="padding:20px"><div style="font-size:20px;font-weight:700;margin-bottom:12px">From the real build: a tap on the food opens this card (three phone sizes)</div>${sizes.map((x) => `<img src="foodcard_built_${x[0]}.png" width="${x[1]}" style="border-radius:16px;display:block;margin-bottom:14px">`).join('')}</div></body>`);
    const s = await Q.page(b, { w: 470, h: 920, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/foodcard_sheet.html'); await s.waitForTimeout(400); await s.screenshot({ path: path.join(out, 'foodcard_built_sheet.png') }); fs.unlinkSync(path.join(out, 'foodcard_sheet.html')); }
  await b.close(); console.log(bad ? `foodcard_check: ${bad} FAILED` : 'foodcard_check: all passed'); process.exit(bad ? 1 : 0);
})();
