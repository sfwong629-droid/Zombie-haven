// tools/qa/prologue_mock.js — UI chat, 28 Nov (W280 step 2, the two opening lock screens; owner: "Ok do it"). Mockup only, over the real game.
// The phone a year ago (notifications: Forever Fresh's advert plays V1, Channel 6 plays V8, the emergency alert, Mum's missed calls), then one year
// later (cracked, 4%, no service, Lena's text, Swipe up to run). Four ways: A all at once (the plan); B one at a time, the newest glowing until
// tapped, the clock jumping on; C the phone drawn in a frame, the room and then the road behind it; D title cards and the four's photo as the wallpaper.
// Pictures: runs/ui_samples/prologue_<A..D><1|2>.png, prologue_sheet.png.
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
const out2 = (k) => path.join(out, `prologue_${k}.png`);
const tm = (t, top = 50) => `<div class="imT" style="top:${top}px">${t}</div>`;
const ring = (sel) => `<style id="imTmp">${sel}{outline:3px solid #c8f04a;outline-offset:3px;border-radius:22px;box-shadow:0 0 0 9px rgba(200,240,74,.25)}</style>`;
const play = '<span style="display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:rgba(255,255,255,.9);color:#222;font-size:10px;margin-left:6px;vertical-align:-4px">▶</span>';
const SUN = 'background:linear-gradient(180deg,#27406b 0%,#8a5a78 48%,#e59a62 100%)';
const DARK = 'background:rgba(14,10,8,.74);-webkit-backdrop-filter:blur(13px) saturate(.6);backdrop-filter:blur(13px) saturate(.6)';
const four = (op) => `<svg viewBox="0 0 390 300" style="position:absolute;left:0;right:0;bottom:0;width:100%;opacity:${op}" fill="#1b1410">${[[70, 1], [150, 1.12], [235, 1.04], [312, .94]].map(([x, s]) => `<g transform="translate(${x} 300) scale(${s})"><circle cx="0" cy="-170" r="26"/><path d="M-46 0 Q-44 -120 0 -132 Q44 -120 46 0z"/></g>`).join('')}</svg>`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'closeP' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.waitForTimeout(4500); await p.addStyleTag({ content: CSS });
  const put = (h) => p.evaluate((x) => document.body.insertAdjacentHTML('beforeend', x), h);
  const wipe = () => p.evaluate(() => { document.querySelectorAll('.im,#imTmp').forEach((e) => e.remove()); });
  const shot = async (k) => { await p.waitForTimeout(350); await p.screenshot({ path: out2(k) }); await wipe(); };
  const ff = (w) => nf('🥫', '#e8b23a', 'Forever Fresh', w, 'FREE FOR A YEAR!', 'Tap to watch' + play);
  const c6 = (w) => nf('6', '#c0392b', 'Channel 6', w, 'Breaking: stay indoors', 'Tap to watch' + play);
  const em = (w) => nf('!', '#7d1f1f', 'Emergency alert', w, 'Do not bring your dead to hospital');
  const mum = (w, n = 4) => nf('M', '#5d6b7a', 'Mum', w, `Missed call (${n})`);
  const lena = nf('L', P.Lena, 'Lena', 'now', 'THEY’RE THROUGH THE WIRE', 'run. now.');
  // A: as planned: everything already there; tap a clip or swipe up
  await put(`<div class="im imFull" style="${SUN}">${st('Valley Mobile · LTE', '87%', .87)}<div class="imD">Friday, 14 October</div>${tm('18:42')}
    <div style="position:absolute;left:0;right:0;top:236px">${ff('now')}${c6('3 min ago')}${em('9 min ago')}${mum('21 min ago')}</div><div class="imSw">Swipe up</div></div>`); await shot('A1');
  await put(`<div class="im imFull" style="${DARK}">${st('No service', '4%', .08, '#ff6b5e')}<div class="imD">One year later</div>${tm('23:17')}${crack}
    <div style="position:absolute;left:0;right:0;bottom:92px">${mum('1 year ago')}${lena}</div><div class="imSw">Swipe up to run</div></div>`); await shot('A2');
  // B: one at a time: each notification drops in with a buzz, the clock jumps on; the newest glows until tapped (plays its clip)
  await put(`<div class="im imFull" style="${SUN}">${st('Valley Mobile · LTE', '64%', .64)}<div class="imD">Friday, 14 October</div>${tm('21:05')}
    <div style="position:absolute;left:0;right:0;top:236px"><div id="imNew">${c6('now')}</div>${ff('2 h ago')}</div><div class="imSw" style="opacity:.45">Swipe up</div></div>${ring('#imNew .imN')}`); await shot('B1');
  await put(`<div class="im imFull" style="${DARK}">${st('No service', '4%', .08, '#ff6b5e')}<div style="position:absolute;top:36px;left:0;right:0;text-align:center;font-size:12px;font-weight:800;letter-spacing:2px;color:#ff8a7c">ONE YEAR LATER</div>${tm('23:17', 56)}${crack}
    <div style="position:absolute;left:0;right:0;bottom:92px"><div style="text-align:center;font-size:12.5px;font-weight:700;opacity:.6;margin-bottom:8px">Older · 31 notifications</div><div id="imNew">${lena}</div></div><div class="imSw">Swipe up to run</div></div>${ring('#imNew .imN')}`); await shot('B2');
  // C: the phone in a hand-held frame, the room and then the road behind it
  const frame = (inner, bg, scene) => `<div class="im imFull" style="background:${scene}"><div style="position:absolute;left:50%;top:52%;width:300px;height:620px;transform:translate(-50%,-50%) rotate(-4deg);border-radius:46px;background:#0b0b0d;border:4px solid #2a2a2e;box-shadow:0 30px 70px rgba(0,0,0,.7);overflow:hidden"><div style="position:absolute;inset:10px;border-radius:36px;overflow:hidden;${bg}">${inner}</div></div></div>`;
  const small = (h) => `<div style="transform:scale(.72);transform-origin:top left;width:139%;height:139%;position:relative">${h}</div>`;
  await put(frame(small(`${st('Valley Mobile', '87%', .87)}<div class="imD">Friday, 14 October</div>${tm('18:42')}<div style="position:absolute;left:0;right:0;top:236px">${ff('now')}${c6('3 min ago')}${em('9 min ago')}</div><div class="imSw">Swipe up</div>`), SUN, 'radial-gradient(60% 50% at 70% 30%,#3a5a8a,#141a24 70%),#141a24')); await shot('C1');
  await put(frame(small(`${st('No service', '4%', .08, '#ff6b5e')}<div class="imD">One year later</div>${tm('23:17')}${crack}<div style="position:absolute;left:0;right:0;bottom:92px">${mum('1 year ago')}${lena}</div><div class="imSw">Swipe up to run</div>`), 'background:linear-gradient(180deg,#23201c,#3a2c20)', 'radial-gradient(70% 50% at 50% 60%,#3c3428,#0a0908 75%)')); await shot('C2');
  // D: title cards: "A YEAR AGO" over the lock screen; one year later the wallpaper is the four's photo, cracked
  await put(`<div class="im imFull" style="${SUN}">${st('Valley Mobile · LTE', '87%', .87)}<div style="position:absolute;top:34px;left:0;right:0;text-align:center;font:italic 800 15px Georgia,serif;letter-spacing:4px;opacity:.9">A YEAR AGO</div>${tm('18:42', 54)}
    <div style="position:absolute;left:0;right:0;top:236px">${ff('now')}${c6('3 min ago')}${em('9 min ago')}${mum('21 min ago')}</div><div class="imSw">Swipe up</div></div>`); await shot('D1');
  await put(`<div class="im imFull" style="background:linear-gradient(180deg,#3a4a52,#6a5a48 60%,#2a221c)">${four(.85)}<div style="position:absolute;inset:0;background:rgba(10,8,6,.35)"></div>${st('No service', '4%', .08, '#ff6b5e')}<div style="position:absolute;top:34px;left:0;right:0;text-align:center;font:italic 800 15px Georgia,serif;letter-spacing:4px;color:#ff8a7c">ONE YEAR LATER</div>${tm('23:17', 54)}${crack}
    <div style="position:absolute;left:0;right:0;bottom:92px">${lena}</div><div class="imSw">Swipe up to run</div></div>`); await shot('D2');
  await b.close(); console.log('ok');
})();
