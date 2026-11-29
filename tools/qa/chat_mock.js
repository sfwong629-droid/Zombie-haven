// tools/qa/chat_mock.js — UI chat, 29 Nov (W280 step 4, the Haven group chat that teaches; owner: "Ok push and publish and next"). Mockup only.
// The four text the first goals in place of DJ Moth's radio texts (TUT); one short line each; Show me puts one lime ring on the thing to tap.
// A a banner, then the thread with Show me; B a chat head over the town, Show me rings Build; C a small chat widget above the dock keeping the
// goal and its progress; D the thread asks back, "on it" or "how?", and "how?" gets the steps as texts. Pictures: runs/ui_samples/chat_<A..D><1|2>.png.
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
const CSS3 = `.gc{position:fixed;z-index:9993;font-family:-apple-system,"SF Pro Text",system-ui,sans-serif;color:#fff}
.gcBan{left:8px;right:8px;top:34px;display:flex;gap:10px;align-items:center;border-radius:20px;padding:11px 13px;background:rgba(30,30,34,.8);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px)}
.gcBan .a{display:flex;justify-content:space-between;font-size:12.5px;color:rgba(255,255,255,.6)}.gcBan b{font-size:15px}.gcBan .t{flex:1}
.gcSheet{left:0;right:0;bottom:0;top:46px;border-radius:24px 24px 0 0;background:rgba(18,18,22,.92);-webkit-backdrop-filter:blur(26px);backdrop-filter:blur(26px);padding:12px 12px 0}
.gcHd{text-align:center;font-weight:700;font-size:16px}.gcHd small{display:block;font-size:12px;opacity:.6;font-weight:500}
.gcGo{display:inline-block;border-radius:18px;padding:9px 18px;font-size:15px;font-weight:700;background:#c8f04a;color:#1c2408;margin:4px 0 0 38px}
.gcHead{left:12px;right:12px;display:flex;gap:10px;align-items:center;border-radius:22px;padding:10px 12px;background:rgba(28,28,32,.85);-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px);box-shadow:0 8px 24px rgba(0,0,0,.4)}
.gcHead .t{flex:1;font-size:15px;font-weight:700}.gcHead small{display:block;font-size:12px;opacity:.6;font-weight:500}
.gcRing{position:fixed;z-index:9992;border-radius:16px;border:3px solid #c8f04a;box-shadow:0 0 0 6px rgba(200,240,74,.3),0 0 0 2000px rgba(8,10,6,.5);pointer-events:none}
.gcW{left:12px;right:12px;display:flex;gap:10px;align-items:center;border-radius:18px;padding:9px 12px;background:rgba(28,28,32,.7);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}
.gcW .t{flex:1;font-size:14px;font-weight:600}.gcW small{display:block;font-size:11.5px;opacity:.6}.gcBar{height:4px;border-radius:2px;background:rgba(255,255,255,.2);margin-top:5px;overflow:hidden}.gcBar i{display:block;height:100%;width:0;background:#c8f04a}
.gcRep{position:fixed;left:12px;right:12px;bottom:28px;z-index:9994;display:flex;gap:8px;justify-content:flex-end}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'closeP' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.waitForTimeout(4500); await p.addStyleTag({ content: CSS + CSS3 + '#nfBox,#lpIsl,#srPill{display:none!important}' });
  const put = (h) => p.evaluate((x) => document.body.insertAdjacentHTML('beforeend', x), h);
  const wipe = () => p.evaluate(() => document.querySelectorAll('.gc,.gcRing,.gcRep').forEach((e) => e.remove()));
  const shot = async (k) => { await p.waitForTimeout(350); await p.screenshot({ path: path.join(out, `chat_${k}.png`) }); await wipe(); };
  const R = await p.evaluate(() => { const bs = [...document.querySelectorAll('#lmenu button')]; const bd = bs.find((x) => /Build/.test(x.innerText)) || bs[bs.length - 1]; const r = (bd.querySelector('.dkI') || bd).getBoundingClientRect(); const d = document.getElementById('lmenu').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, dt: d.top }; });
  const ring = `<div class="gcRing" style="left:${R.x - 6}px;top:${R.y - 6}px;width:${R.w + 12}px;height:${R.h + 12}px"></div>`;
  const bub = (n, t) => `<div class="imWho">${n}</div><div class="imRow">${face(n, P[n], 30)}<div class="imBub">${t}</div></div>`;
  const thread = (extra) => `<div class="gc gcSheet im"><div class="gcHd">The Haven<small>Marcus, Lena, Amy, Ben, you</small></div><div class="imSys">Today 08:00</div>${bub('Marcus', 'ok. we live here now.')}${bub('Ben', 'water first. a rain barrel.')}${extra || ''}</div>`;
  // A: a banner, the thread, Show me rings the one thing to tap
  await put(`<div class="gc gcBan"><span>${face('Ben', P.Ben, 38)}</span><span class="t"><span class="a"><span>THE HAVEN · BEN</span><span>now</span></span><b>water first. a rain barrel.</b></span></div>`); await shot('A1');
  await put(thread(`<span class="gcGo">Show me</span>`)); await shot('A2');
  // B: a chat head over the town; Show me rings Build
  await put(`<div class="gc gcHead" style="bottom:${844 - R.dt + 60}px">${face('Ben', P.Ben, 40)}<span class="t">water first. a rain barrel.<small>Ben · The Haven</small></span><span class="imChip go" style="margin:0;padding:8px 14px">Show me</span></div>`); await shot('B1');
  await put(`${ring}<div class="gc gcHead" style="bottom:${844 - R.dt + 60}px;z-index:9994">${face('Ben', P.Ben, 40)}<span class="t">tap Build<small>Ben · The Haven</small></span></div>`); await shot('B2');
  // C: a small chat widget above the dock keeps the goal and its progress; a tap opens the thread
  await put(`<div class="gc gcW" style="bottom:${844 - R.dt + 52}px">${face('Ben', P.Ben, 34)}<span class="t">water first. a rain barrel.<small>Ben · 0 of 1</small><div class="gcBar"><i style="width:4%"></i></div></span><span style="opacity:.6">›</span></div>`); await shot('C1');
  await put(thread(`${bub('Lena', 'barrel’s up 👍')}<div class="imSys">✓ Water · 6 food and 6 water from Dusk Radio</div>${bub('Amy', 'wrecks = scrap. go look.')}`)); await shot('C2');
  // D: the thread asks back: reply "on it" or "how?"; "how?" gets the steps as texts
  await put(thread() + `<div class="gcRep im"><span class="imChip" style="margin:0">how?</span><span class="imChip go" style="margin:0">on it</span></div>`); await shot('D1');
  await put(thread(`<div class="imBub me">how?</div>${bub('Ben', 'Build › Rain Barrel.')}${bub('Ben', 'put it inside the fence. we carry the wood.')}<span class="gcGo">Show me</span>`)); await shot('D2');
  await b.close(); console.log('ok');
})();
