// tools/qa/made_mock.js — UI chat, 29 Nov (W280 step 6, "You made it" at the first 06:00; owner: "Yes and next"). Mockup only.
// A the phone's setup-complete card (a tick for each first step, the new Explore app, Open the map), then the report; B the Haven report with
// "You made it" on top; C the four text it in The Haven with a photo of them at dawn; D the lock screen at dawn with three notifications.
// Pictures: runs/ui_samples/made_<A..D>.png, made_sheet.png.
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
const CSS5 = `.mi{position:fixed;z-index:9993;font-family:-apple-system,"SF Pro Text",system-ui,sans-serif;color:#fff}
.miCk{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.09)}.miCk i{font-style:normal;width:24px;height:24px;border-radius:50%;background:#c8f04a;color:#1c2408;display:grid;place-items:center;font-size:14px;font-weight:900}
.miApp{display:flex;align-items:center;gap:12px;margin:14px 0;padding:12px;border-radius:16px;background:rgba(255,255,255,.08)}.miApp b{display:block;font-size:16px}.miApp small{font-size:13px;opacity:.65}
.miBtn{display:grid;place-items:center;height:50px;border-radius:14px;background:#c8f04a;color:#1c2408;font-size:17px;font-weight:700}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'closeP, appTile, pplFace' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.evaluate(() => { ZH.S.day = 2; ZH.S.hour = 6; }); await p.waitForTimeout(4500); await p.addStyleTag({ content: CSS + CSS5 + '#nfBox,#lpIsl,#srPill,#hvHead{display:none!important}' });
  const put = (h) => p.evaluate((x) => document.body.insertAdjacentHTML('beforeend', x), h);
  const wipe = () => p.evaluate(() => document.querySelectorAll('.mi,.imDim').forEach((e) => e.remove()));
  const shot = async (k) => { await p.waitForTimeout(350); await p.screenshot({ path: path.join(out, `made_${k}.png`) }); await wipe(); };
  const T = await p.evaluate(() => ({ ex: ZH.appTile('explore', 44), f: ZH.S.sv.slice(0, 4).map((q) => ZH.pplFace(q)) }));
  const ticks = ['Water', 'First blood · 3 put down', 'Everyone has a job', 'The first night · 6 put down'].map((t) => `<div class="miCk"><i>✓</i>${t}</div>`).join('');
  const app = `<div class="miApp"><span style="width:44px;height:44px;border-radius:11px;overflow:hidden;position:relative;flex:none">${T.ex}</span><span><b>New app · Explore</b><small>Amy found a road map.</small></span></div>`;
  // A: the phone's "setup complete" card, then the Haven report
  await put(`<div class="imDim"></div><div class="mi imCard" style="top:170px"><div style="text-align:center"><div style="width:64px;height:64px;border-radius:50%;margin:0 auto 8px;background:#c8f04a;color:#1c2408;display:grid;place-items:center;font-size:34px;font-weight:900">✓</div><div style="font-size:12px;font-weight:700;letter-spacing:1px;opacity:.6">DAY 2 · 06:00</div><div style="font-size:30px;font-weight:700;margin:2px 0 10px">You made it.</div></div>${ticks}${app}<div class="miBtn">Open the map</div><div style="text-align:center;margin-top:10px;font-size:15px;color:#6cb0ff">The night's report</div></div>`); await shot('A');
  // B: the Haven report itself, with "You made it" on top
  await put(`<div class="imDim"></div><div class="mi imCard" style="top:120px"><div style="text-align:center;padding:10px;border-radius:14px;background:linear-gradient(90deg,#c8f04a,#9cc22a);color:#1c2408;font-weight:800;font-size:18px">You made it · night 1</div><div style="font-size:12px;font-weight:700;opacity:.6;margin-top:14px">HAVEN REPORT · DAY 2</div><div style="font-size:30px;font-weight:700">6 put down</div><div style="display:flex;gap:4px;align-items:flex-end;height:46px;margin:8px 0 12px">${[1, 3, 0, 2, 0, 0, 0, 0, 0, 0].map((v) => `<i style="flex:1;height:${4 + v * 12}px;border-radius:3px;background:#5aa0ff"></i>`).join('')}</div><div class="miCk"><i>✓</i>Everyone safe</div>${app}<div class="miBtn">Good morning</div></div>`); await shot('B');
  // C: the four text it in The Haven, a photo of the four at dawn
  await put(`<div class="mi" style="left:0;right:0;bottom:0;top:46px;border-radius:24px 24px 0 0;background:rgba(18,18,22,.93);-webkit-backdrop-filter:blur(26px);backdrop-filter:blur(26px);padding:12px"><div style="text-align:center;font-weight:700">The Haven</div><div class="im" style="margin-top:10px"><div class="imSys">Day 2 · 06:00</div>
    <div class="imWho">Lena</div><div class="imRow">${face('Lena', P.Lena, 30)}<div class="imBub">we made it.</div></div>
    <div class="imRow" style="margin-top:6px"><span style="width:30px"></span><div style="width:240px;height:170px;border-radius:18px;overflow:hidden;background:linear-gradient(180deg,#f2b36b,#e07a52 55%,#5a3a2a);position:relative"><svg viewBox="0 0 240 170" style="position:absolute;inset:0"><circle cx="170" cy="70" r="26" fill="#ffe3a0" opacity=".9"/>${[[40, 1], [90, 1.1], [140, 1.05], [190, .95]].map(([x, k]) => `<g transform="translate(${x} 170) scale(${k})" fill="#2a1a14"><circle cy="-86" r="13"/><path d="M-23 0 Q-22 -60 0 -66 Q22 -60 23 0z"/></g>`).join('')}</svg></div></div>
    <div class="imWho">Marcus</div><div class="imRow">${face('Marcus', P.Marcus, 30)}<div class="imBub">night one. done.</div></div>
    <div class="imWho">Amy</div><div class="imRow">${face('Amy', P.Amy, 30)}<div class="imBub">found a road map 🗺</div></div></div></div>`); await shot('C');
  // D: the lock screen at dawn
  await put(`<div class="mi imFull im" style="background:linear-gradient(180deg,rgba(242,179,107,.75),rgba(224,122,82,.7) 50%,rgba(40,26,20,.85));-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)">${st('No service', '9%', .09)}<div class="imD">Day 2 · Autumn</div><div class="imT">06:00</div>
    <div style="position:absolute;left:0;right:0;top:250px">${nf('✓', '#9cc22a', 'Haven', 'now', 'You made it.', 'The first night · 6 put down')}${nf('🗺', '#3a62b8', 'Explore', 'now', 'Explore installed', 'Amy found a road map.')}${nf('6', '#5aa0ff', 'Haven report', 'now', 'Everyone safe', '6 put down')}</div><div class="imSw">Swipe up</div></div>`); await shot('D');
  await b.close(); console.log('ok');
})();
