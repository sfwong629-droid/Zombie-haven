// tools/qa/live_mock.js — UI chat, 8 Dec (W282 way 3, the squad's live video call; owner, 8 Dec: "Ok do the next stuff"). Mockup only.
// What the squad sees right now (V4 Sunnyside from the road, V20 the hills turn, V29 the weir, V30 past the cordon) comes as a video call.
// A the call rings over the town ("Lena · Live video", Decline / Answer); B answered, full screen: the picture, LIVE, Lena's words as
// captions, the time, End; C the same as a small window over the town, the game going on (tap to make it big); D after: the call in
// The Haven ("Video call · 0:20", Watch again). The picture is a stand-in drawn here until the Video chat makes the clips.
// Pictures: runs/ui_samples/live_<A..D>.png, live_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const SCENE = `<svg viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1020"/><stop offset=".55" stop-color="#2a2340"/><stop offset="1" stop-color="#0c0c10"/></linearGradient><radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd27a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs><rect width="390" height="700" fill="url(#sk)"/>
<g fill="#121218"><rect x="40" y="250" width="300" height="140"/><rect x="250" y="190" width="40" height="70"/><rect x="90" y="210" width="26" height="45"/></g>
${Array.from({ length: 24 }, (_, i) => `<rect x="${55 + (i % 8) * 34}" y="${272 + Math.floor(i / 8) * 34}" width="18" height="12" fill="${i % 5 === 2 ? '#1c1c22' : '#ffcf6a'}" opacity=".9"/>`).join('')}
<ellipse cx="195" cy="320" rx="230" ry="110" fill="url(#gl)"/><rect x="120" y="226" width="150" height="22" rx="3" fill="#e9e2c8"/><text x="195" y="242" text-anchor="middle" font-family="Georgia" font-size="14" font-weight="700" fill="#b8352b">SUNNYSIDE</text>
<path d="M0 700 L170 400 L220 400 L390 700 Z" fill="#17171c"/><path d="M195 410 L195 440 M195 470 L195 510 M195 550 L195 610" stroke="#c9c2a0" stroke-width="4" stroke-dasharray="1 0"/>
<rect x="0" y="0" width="390" height="700" fill="#000" opacity=".12"/></svg>`;
const CSS = `.lv{font-family:-apple-system,system-ui,sans-serif;color:#fff}
.lvRing{position:fixed;inset:0;z-index:9993;background:rgba(10,10,14,.55);backdrop-filter:blur(10px);display:flex;flex-direction:column;align-items:center}
.lvRing .who{margin-top:120px;text-align:center}.lvRing .who small{display:block;font-size:15px;opacity:.75}.lvRing .who b{display:block;font-size:34px;margin-top:6px}
.lvFace{width:110px;height:110px;border-radius:50%;margin:26px auto 0;background:#d9483b;display:grid;place-items:center;font:800 44px -apple-system;box-shadow:0 0 0 10px rgba(255,255,255,.08),0 0 0 22px rgba(255,255,255,.05)}
.lvPrev{margin-top:30px;width:170px;height:220px;border-radius:18px;overflow:hidden;position:relative;border:1px solid rgba(255,255,255,.2)}
.lvBtns{position:absolute;bottom:70px;left:0;right:0;display:flex;justify-content:space-around}.lvBtns div{text-align:center;font-size:14px}.lvBtns i{display:grid;place-items:center;width:72px;height:72px;border-radius:50%;margin:0 auto 8px;font-style:normal;font-size:28px}
.lvFull{position:fixed;inset:0;z-index:9993;background:#000;overflow:hidden}
.lvTop{position:absolute;top:16px;left:16px;right:16px;display:flex;align-items:center;gap:10px}.lvLive{background:#ff3b30;border-radius:6px;padding:3px 8px;font:800 13px -apple-system}.lvTop b{font-size:16px}.lvTop small{opacity:.8;font-size:14px;margin-left:auto}
.lvCap{position:absolute;left:18px;right:18px;bottom:150px;text-align:center}.lvCap span{background:rgba(0,0,0,.6);border-radius:10px;padding:6px 10px;font-size:17px;line-height:1.5;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.lvCtl{position:absolute;bottom:40px;left:0;right:0;display:flex;justify-content:center;gap:28px}.lvCtl i{display:grid;place-items:center;width:62px;height:62px;border-radius:50%;background:rgba(255,255,255,.18);font-style:normal;font-size:24px}.lvCtl i.end{background:#ff3b30}
.lvPip{position:fixed;right:12px;top:130px;width:132px;height:200px;border-radius:16px;overflow:hidden;z-index:60;box-shadow:0 10px 30px rgba(0,0,0,.5);border:1.5px solid rgba(255,255,255,.35)}.lvPip .lvLive{position:absolute;top:8px;left:8px;font-size:11px}.lvPip .x{position:absolute;bottom:8px;left:0;right:0;text-align:center;font:600 12px -apple-system;text-shadow:0 1px 3px #000}
.lvRow{width:220px;border-radius:18px;padding:10px;background:#2a2c33}.lvRow .th{position:relative;height:120px;border-radius:12px;overflow:hidden}.lvRow .th i{position:absolute;inset:0;display:grid;place-items:center;font-style:normal;font-size:34px;text-shadow:0 2px 8px #000}
.lvRow b{display:block;margin-top:8px;font-size:15px}.lvRow small{display:block;font-size:12px;opacity:.65}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'hv, showHaven, closeP' }); await Q.newGame(p);
  await p.addStyleTag({ content: CSS + '#nfBox,#lpIsl,#srPill,#hvHead,#eventModal,.modalBg{display:none!important}' }); await p.waitForTimeout(800);
  const shot = async (k) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `live_${k}.png`) }); };
  const clr = () => p.evaluate(() => document.querySelectorAll('.lvX').forEach((e) => e.remove()));
  await p.evaluate((sc) => document.body.insertAdjacentHTML('beforeend', `<div class="lvX lv lvRing"><div class="who"><small>The Haven · Live video</small><b>Lena</b></div><div class="lvFace">L</div><div class="lvPrev">${sc}</div><div class="lvBtns"><div><i style="background:#ff3b30">✕</i>Decline</div><div><i style="background:#c6f24e;color:#1d2a05">▶</i>Answer</div></div></div>`), SCENE); await shot('A'); await clr();
  await p.evaluate((sc) => document.body.insertAdjacentHTML('beforeend', `<div class="lvX lv lvFull">${sc}<div class="lvTop"><span class="lvLive">LIVE</span><b>Lena</b><small>0:12</small></div><div class="lvCap"><span>that's sunnyside. every window lit.</span><br><span>who's got power out here?</span></div><div class="lvCtl"><i>🔇</i><i class="end">✕</i><i>⤢</i></div></div>`), SCENE); await shot('B'); await clr();
  await p.evaluate((sc) => document.body.insertAdjacentHTML('beforeend', `<div class="lvX lv lvPip">${sc}<span class="lvLive">LIVE</span><span class="x">Lena · 0:12</span></div>`), SCENE); await shot('C'); await clr();
  await p.evaluate((sc) => { const H = ZH.hv(), d = ZH.S.day; H.msgs = [{ d, w: 'Lena', t: 'look at this' }]; ZH.showHaven(); const L = document.querySelector('#ib .txList');
    L.insertAdjacentHTML('beforeend', `<div class="hvRow lv"><span class="hvF0"></span><div class="lvRow"><div class="th">${sc}<i>▶</i></div><b>Video call · 0:20</b><small>Sunnyside, from the road · Watch again</small></div></div><div class="hvRow"><span class="hvF0"></span><div class="txB them">coming home. don't wait up</div></div>`); }, SCENE); await shot('D');
  await b.close();
  require('child_process').execSync(`python3 -c "
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
ks='ABCD';ims=[Image.open('${out}/live_'+k+'.png') for k in ks];w,h=ims[0].size
S=Image.new('RGB',(len(ks)*(w+16)+16,h+56),(245,245,245));d=ImageDraw.Draw(S)
for i,(k,im) in enumerate(zip(ks,ims)):S.paste(im,(16+i*(w+16),48));d.text((16+i*(w+16),10),k,fill=(20,20,20),font=f)
S.save('${out}/live_sheet.png')"`); console.log('ok');
})();
