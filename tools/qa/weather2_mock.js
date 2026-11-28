// tools/qa/weather2_mock.js — UI chat, 28 Nov (idea 7, Weather, simpler; owner: "Way too detailed the weather does not effect the game so it
// shouldn't be too detailed"). Mockup only. No Weather app, no alert, no hour-by-hour. Four small ways, each a sign and a few words:
// A only the status strip's sign (rain or snow in place of the sun while it falls); B A plus the lock screen's date line: "Day 1 · Autumn · (rain) Rain later";
// C A plus the 06:00 forecast as one notification ("Weather · Rain this afternoon"); D A plus a tap on the strip's sign: a small bubble "Rain until 17:00".
// Pictures: runs/ui_samples/weather2_<A..D>.png, weather2_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const rain = (z) => `<svg viewBox="0 0 24 24" width="${z}" height="${z}" fill="none" stroke-width="1.8" stroke-linecap="round"><path d="M7 14.6h10.5a3.6 3.6 0 0 0 .4-7.2 5.2 5.2 0 0 0-10-.9A4 4 0 0 0 7 14.6z" fill="#fff" stroke="#fff"/><path d="M8.6 17.4l-1 2.6M12.4 17.4l-1 2.6M16.2 17.4l-1 2.6" stroke="#6cb8ff"/></svg>`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'lockScreen, appTile, closeP' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.waitForTimeout(4500);
  await p.addStyleTag({ content: `#nfBox,#lpIsl{display:none!important}.w2{font-family:-apple-system,"SF Pro Text",system-ui,sans-serif;color:#fff}
    .w2chip{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:16px;background:rgba(40,48,60,.42);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);font-size:14px;font-weight:600}
    .w2nf{position:fixed;left:8px;right:8px;top:34px;z-index:9999;display:flex;gap:10px;align-items:center;border-radius:20px;padding:11px 13px;background:rgba(30,30,34,.78);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px)}.w2nf .i{width:38px;height:38px;border-radius:9px;background:linear-gradient(180deg,#5d8fcf,#33639f);display:flex;align-items:center;justify-content:center;flex:none}.w2nf .a{display:flex;justify-content:space-between;font-size:12.5px;color:rgba(255,255,255,.6)}.w2nf .t{flex:1}.w2nf b{font-size:15px}
    .w2tip{position:fixed;left:10px;top:34px;z-index:9999;padding:8px 12px;border-radius:12px;background:rgba(30,30,34,.85);font-size:14px;font-weight:600;display:flex;align-items:center;gap:6px}.w2tip:before{content:'';position:absolute;top:-6px;left:14px;border:6px solid transparent;border-top:0;border-bottom-color:rgba(30,30,34,.85)}` });
  const strip = () => p.evaluate((r) => { const st = document.getElementById('stStrip'); st.querySelector('.stIc').innerHTML = r; }, rain(14));
  const shot = (k) => p.screenshot({ path: path.join(out, `weather2_${k}.png`) });
  await strip(); await p.waitForTimeout(200); await shot('A');
  await p.evaluate((c) => { ZH.lockScreen(3 * 36e5, 3, { water: 6, food: 4 }, 1, 0); const box = document.getElementById('lkBox'); box.querySelector('.lkD').insertAdjacentHTML('beforeend', c); }, ` · <span style="display:inline-flex;align-items:center;gap:4px;vertical-align:-3px">${rain(18)}Rain later</span>`);
  await p.waitForTimeout(400); await shot('B'); await p.evaluate(() => document.getElementById('lkBox').remove());
  await strip(); await p.evaluate((h) => document.body.insertAdjacentHTML('beforeend', h), `<div class="w2nf w2"><span class="i">${rain(24)}</span><span class="t"><span class="a"><span>WEATHER</span><span>06:00</span></span><b>Rain this afternoon</b></span></div>`);
  await p.waitForTimeout(300); await shot('C'); await p.evaluate(() => document.querySelectorAll('.w2nf').forEach((e) => e.remove()));
  await strip(); await p.evaluate((h) => document.body.insertAdjacentHTML('beforeend', h), `<div class="w2tip w2">${rain(16)} Rain until 17:00</div>`);
  await p.waitForTimeout(300); await shot('D');
  await b.close(); console.log('ok');
})();
