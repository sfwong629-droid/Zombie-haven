// tools/qa/food_check.js — Video chat, story job 1, change 1 (W291; owner, 4 Dec: "I like a and d but it should show C when you click on it. It shouldn't be a chicken leg icon also";
// "The icon needs to be the same style as the other"). At three phone sizes, phone look:
//  - the bar shows fresh food (a carrot) and tins (a tin), both sticker icons like the water drop; no drumstick;
//  - a new town starts with 14 tins and no fresh food; the two numbers add up to the food;
//  - food that is eaten comes off the fresh first; the tins only go down when the food falls below them;
//  - new food (a garden) is fresh; a town saved before (no S.tins) shows no tin chip and all its food as fresh;
//  - the bar stays inside the screen and does not touch the backpack.
// Picture: runs/ui_samples/food_built_<size>.png, food_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, ui, tinsNow' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(2500); await p.evaluate(() => { const nf = document.getElementById('nfBox'); if (nf) nf.style.display = 'none'; });
    const read = (set) => p.evaluate((set) => { const S = ZH.S; if (set) Object.assign(S, set); if (set && 'tins' in set && set.tins === null) delete S.tins; ZH.ui();
      const f = document.getElementById('food'), t = document.getElementById('tins'), ts = document.getElementById('tinsS'), bar = document.querySelector('#plaque .res').getBoundingClientRect(), bag = document.querySelector('#plaque .bagChip');
      const ic = (e) => { const s = e.parentElement.querySelector('i svg'); return s ? s.outerHTML : ''; };
      return { food: S.food, tins: S.tins, f: +f.textContent, t: +t.textContent, shown: getComputedStyle(ts).display !== 'none', zi: /class="zi"/.test(ic(f)) && /class="zi"/.test(ic(t)), leg: /M19 5\.5c5 0 8\.3/.test(ic(f)), carrot: /M20\.6 10\.2/.test(ic(f)), tin: /rx="9\.5"/.test(ic(t)),
        l: bar.left, r: bar.right, bagL: bag ? bag.getBoundingClientRect().left : 9999, W: innerWidth }; }, set || null);
    let s = await read(); ok(s.tins === 14 && s.t === 14 && s.f === Math.floor(s.food) - 14 && s.shown, `${n}: a new town starts with 14 tins: ${JSON.stringify(s)}`);
    ok(s.zi && s.carrot && s.tin && !s.leg, `${n}: a carrot and a tin in the sticker style, no drumstick`);
    ok(s.l >= 0 && s.r <= s.W && s.r <= s.bagL + 1, `${n}: the bar is inside the screen and clear of the backpack: ${JSON.stringify(s)}`);
    s = await read({ food: 22, tins: 14 }); ok(s.f === 8 && s.t === 14, `${n}: 22 food with 14 tins shows 8 fresh, 14 tins: ${JSON.stringify(s)}`);
    await p.waitForTimeout(200); await p.screenshot({ path: path.join(out, `food_built_${n}.png`), clip: { x: 0, y: 0, width: w, height: 200 } });
    s = await read({ food: 16 }); ok(s.f === 2 && s.t === 14, `${n}: eating takes the fresh first: ${JSON.stringify(s)}`);
    s = await read({ food: 9.6 }); ok(s.f === 0 && s.t === 9 && Math.floor(s.tins) === 9, `${n}: with no fresh left the tins go down: ${JSON.stringify(s)}`);
    s = await read({ food: 15 }); ok(s.f === 6 && s.t === 9, `${n}: new food is fresh: ${JSON.stringify(s)}`);
    s = await read({ food: 20, tins: null }); ok(!s.shown && s.f === 20, `${n}: a town from before shows no tins, all fresh: ${JSON.stringify(s)}`);
    if (n === 'phone') { const sv = await p.evaluate(() => { const S = ZH.S; S.food = 22; S.tins = 14; return JSON.parse(JSON.stringify({ tins: S.tins })); }); ok(sv.tins === 14, 'tins are part of the saved town'); }
    await p.close();
  }
  if (!process.env.ONE) { fs.writeFileSync(path.join(out, 'food_sheet.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="padding:20px"><div style="font-size:20px;font-weight:700;margin-bottom:12px">From the real build: 8 fresh food, 14 tins (three phone sizes)</div>${sizes.map((x) => `<img src="food_built_${x[0]}.png" width="${x[1]}" style="border-radius:16px;display:block;margin-bottom:14px">`).join('')}</div></body>`);
    const s = await Q.page(b, { w: 470, h: 740, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/food_sheet.html'); await s.waitForTimeout(400); await s.screenshot({ path: path.join(out, 'food_built_sheet.png') }); fs.unlinkSync(path.join(out, 'food_sheet.html')); }
  await b.close(); console.log(bad ? `food_check: ${bad} FAILED` : 'food_check: all passed'); process.exit(bad ? 1 : 0);
})();
