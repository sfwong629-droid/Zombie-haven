// tools/qa/battery_mock.js — UI chat, 29 Nov (W280 step 7, the battery that tells the story; owner: "...and then next"). Mockup only.
// Dressing only: 4% on the run, it climbs a little each hour once a generator runs. A the battery in the status strip in place of the daylight
// bar; B beside it; C only on the lock screen and the starting screen; D once, a low-battery alert like the phone's that points at power.
// Pictures: runs/ui_samples/battery_<A..D>.png, battery_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const CSS = `#nfBox,#lpIsl{display:none!important}
.im{font-family:Manrope,system-ui,sans-serif;color:#fff;box-sizing:border-box}.im *{box-sizing:border-box}
.imFull{position:fixed;inset:0;z-index:9990;overflow:hidden}
.imSt{position:absolute;top:0;left:0;right:0;height:24px;display:flex;justify-content:space-between;align-items:center;padding:0 16px;font-size:12px;font-weight:700}
.imBat{display:inline-block;width:24px;height:11px;border:1.5px solid currentColor;border-radius:4px;position:relative;vertical-align:-1px;margin-left:6px}.imBat i{position:absolute;left:1px;top:1px;bottom:1px;border-radius:2px;background:currentColor}
.imD{position:absolute;top:34px;left:0;right:0;text-align:center;font-size:17px;font-weight:700;opacity:.92}
.imT{position:absolute;top:50px;left:0;right:0;text-align:center;font-size:96px;font-weight:800;letter-spacing:-2px;line-height:1.05}
.imN{display:flex;gap:11px;align-items:center;border-radius:22px;padding:12px 13px;background:rgba(38,34,30,.62);-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px);margin:0 10px 8px}
.imN .i{flex:0 0 40px;height:40px;border-radius:10px;display:grid;place-items:center;font-size:21px;font-weight:800}
.imN .t{flex:1;min-width:0}.imN .a{display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;letter-spacing:.6px;opacity:.62;text-transform:uppercase}.imN b{display:block;font-size:15px;font-weight:800;line-height:1.25}.imN s{display:block;text-decoration:none;font-size:14px;font-weight:600;opacity:.9;line-height:1.25}
.imSw{position:absolute;left:0;right:0;bottom:26px;text-align:center;font-size:14px;font-weight:700}.imSw:after{content:'';display:block;width:134px;height:5px;border-radius:3px;background:#fff;margin:9px auto 0}
.imFace{display:inline-grid;place-items:center;border-radius:50%;font-weight:800;color:#fff;flex:0 0 auto}
.imBtn{display:block;width:100%;border:0;border-radius:16px;padding:15px;font:800 17px Manrope,sans-serif;background:#c8f04a;color:#1c2408;text-align:center}
.imRing{position:fixed;z-index:9995;border-radius:20px;border:3px solid #c8f04a;box-shadow:0 0 0 6px rgba(200,240,74,.3),0 0 0 2000px rgba(8,10,6,.55);pointer-events:none}
.imDim{position:fixed;inset:0;z-index:9989;background:rgba(8,10,6,.52)}
.imBub{max-width:76%;padding:9px 14px;border-radius:19px;font-size:15px;font-weight:700;line-height:1.3;margin:0 0 6px;background:rgba(50,52,60,.92);width:fit-content}
.imBub.me{background:#2f7cf6;margin-left:auto}.imWho{font-size:11.5px;font-weight:800;margin:8px 0 3px 40px;opacity:.8}
.imRow{display:flex;gap:8px;align-items:flex-end}.imSys{text-align:center;font-size:12.5px;font-weight:700;opacity:.7;margin:10px 0}
.imChip{display:inline-block;border-radius:18px;padding:10px 18px;font-size:15px;font-weight:800;background:rgba(255,255,255,.14);margin-right:8px}.imChip.go{background:#c8f04a;color:#1c2408}
.imCard{position:fixed;left:14px;right:14px;z-index:9993;border-radius:28px;padding:20px 18px 16px;background:rgba(28,28,32,.84);-webkit-backdrop-filter:blur(26px);backdrop-filter:blur(26px);box-shadow:0 12px 40px rgba(0,0,0,.45)}
.imCk{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:700;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.09)}.imCk i{font-style:normal;width:24px;height:24px;border-radius:50%;background:#c8f04a;color:#1c2408;display:grid;place-items:center;font-size:14px;font-weight:900}`;
const face = (n, c, z = 32) => `<span class="imFace" style="width:${z}px;height:${z}px;background:${c};font-size:${Math.round(z * .44)}px">${n[0]}</span>`;
const P = { Lena: '#d9483b', Marcus: '#3b78d9', Amy: '#9a5bd6', Ben: '#4a9d4f' };
const st = (l, r, pct, col) => `<div class="imSt" style="color:${col || '#fff'}"><span>${l}</span><span>${r}<span class="imBat"><i style="width:${Math.round(18 * pct)}px"></i></span></span></div>`;
const nf = (ic, bg, app, when, b, s) => `<div class="imN"><span class="i" style="background:${bg}">${ic}</span><span class="t"><span class="a"><span>${app}</span><span>${when}</span></span><b>${b}</b>${s ? `<s>${s}</s>` : ''}</span></div>`;
const crack = `<svg viewBox="0 0 390 844" style="position:absolute;inset:0;width:100%;height:100%;opacity:.5" fill="none" stroke="#fff" stroke-width="1.1"><path d="M318 0l-22 96 34 58-58 92 22 70M296 96l-70 44-40-12M330 154l60 22M272 246l-96 30-44 78M272 246l40 120 78 30M176 276l-88-40-88 12" stroke-opacity=".85"/><path d="M226 140l-20 60M132 354l-60 18M312 366l-30 88" stroke-opacity=".5"/></svg>`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'closeP, lockScreen' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.waitForTimeout(4500); await p.addStyleTag({ content: CSS + `#nfBox,#lpIsl,#srPill,#hvHead{display:none!important}.bt{position:fixed;z-index:9993;font-family:-apple-system,system-ui,sans-serif;color:#fff}
    .btZoom{left:10px;right:10px;top:330px;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.6);border:2px solid rgba(255,255,255,.5)}.btRow{display:flex;align-items:center;background:#000;height:60px;padding:0 16px;gap:10px;font-size:22px;font-weight:600}.btCap{background:rgba(0,0,0,.78);font-size:13.5px;padding:8px 14px;color:rgba(255,255,255,.85)}
    .bat{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:700}.bat i{display:inline-block;width:24px;height:11px;border:1.5px solid currentColor;border-radius:3.5px;position:relative}.bat i b{position:absolute;left:1px;top:1px;bottom:1px;border-radius:1.5px;background:currentColor}.bat i:after{content:'';position:absolute;right:-4px;top:3px;width:2px;height:4px;border-radius:1px;background:currentColor}` });
  const put = (h) => p.evaluate((x) => document.body.insertAdjacentHTML('beforeend', x), h);
  const wipe = () => p.evaluate(() => { document.querySelectorAll('.bt,#lkBox').forEach((e) => e.remove()); const b = document.querySelector('#stStrip .btIn'); if (b) b.remove(); const d = document.querySelector('#stStrip .stDl'); if (d) d.style.display = ''; });
  const shot = async (k) => { await p.waitForTimeout(350); await p.screenshot({ path: path.join(out, `battery_${k}.png`) }); await wipe(); };
  const bat = (pct, col, big) => `<span class="bat" style="color:${col}${big ? ';font-size:20px' : ''}">${pct}%<i${big ? ' style="width:36px;height:16px"' : ''}><b style="width:${Math.max(2, Math.round((big ? 32 : 20) * pct / 100))}px"></b></i></span>`;
  const inStrip = (h, hideDl) => p.evaluate(([h, x]) => { const st = document.getElementById('stStrip'); if (x) st.querySelector('.stDl').style.display = 'none'; st.insertAdjacentHTML('beforeend', `<span class="btIn" style="margin-left:6px">${h}</span>`); }, [h, hideDl]);
  // A: the battery takes the daylight bar's place: 4% red on the first day, it climbs once a generator runs
  await inStrip(bat(4, '#ff6b5e'), true);
  await put(`<div class="bt btZoom"><div class="btRow">☀ Day 1 · 14:00<span style="margin-left:auto">${bat(4, '#ff6b5e', 1)}</span></div><div class="btCap">A: the battery where a phone has it, the daylight bar goes. 4% red on the run; it climbs a little each hour once a generator runs (dressing only).</div></div>`); await shot('A');
  // B: beside the daylight bar
  await inStrip(bat(4, '#ff6b5e'));
  await put(`<div class="bt btZoom"><div class="btRow">☀ Day 1 · 14:00<span style="margin-left:auto;display:flex;gap:10px;align-items:center"><span style="font-size:14px;opacity:.7">daylight ▮▮▮▯</span>${bat(4, '#ff6b5e', 1)}</span></div><div class="btCap">B: the battery beside the daylight bar; both stay.</div></div>`); await shot('B');
  // C: only where the phone itself shows: the lock screen and the starting screen; play keeps the daylight bar
  await p.evaluate(() => ZH.lockScreen(3 * 36e5, 3, { water: 6 }, 0, 0)); await p.waitForTimeout(300);
  await p.evaluate((h) => { const b = document.getElementById('lkBox'); const s = b && b.querySelector('.lkSt, .ptSt, [class*="St"]'); document.body.insertAdjacentHTML('beforeend', `<div class="bt" style="right:16px;top:6px">${h}</div>`); }, bat(4, '#ff6b5e'));
  await put(`<div class="bt btZoom" style="top:auto;bottom:120px"><div class="btCap">C: only on the lock screen and the starting screen; playing keeps the daylight bar. 4% today, 23% once the generator ran.</div></div>`); await shot('C');
  // D: once, a low-battery alert like the phone's, that points at power
  await inStrip(bat(4, '#ff6b5e'));
  await put(`<div class="imDim" style="position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9992"></div><div class="bt" style="left:50%;top:40%;transform:translate(-50%,-50%);width:270px;border-radius:16px;background:rgba(40,40,44,.94);text-align:center;overflow:hidden"><div style="padding:18px 16px 14px"><b style="font-size:17px">Low Battery</b><div style="font-size:13.5px;margin-top:4px;opacity:.85">4% battery remaining.<br>A generator would charge it.</div></div><div style="display:flex;border-top:1px solid rgba(255,255,255,.15)"><span style="flex:1;padding:12px;color:#6cb0ff;font-size:16px;border-right:1px solid rgba(255,255,255,.15)">Close</span><span style="flex:1;padding:12px;color:#6cb0ff;font-size:16px;font-weight:700">Show me</span></div></div>`); await shot('D');
  await b.close(); console.log('ok');
})();
