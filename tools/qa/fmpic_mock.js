// tools/qa/fmpic_mock.js — UI chat, 8 Dec (W282 way 4, Moth FM with picture; owner, 8 Dec: "Yes that ok next"). Mockup only.
// What Moth shows while he speaks (V15 his old studio, C19; V5 the radios across the valley, C26): A the notification over the town,
// "Moth FM · On air · with picture"; B Moth FM's Now playing card with the picture on top, the words under it as he says them; C the picture
// full screen like a live radio show (ON AIR, Moth, the words as captions, the sound bars, close); D the episode kept in Moth FM's list with
// its thumbnail and length. The picture is a stand-in drawn here until the Video chat makes the clips.
// Pictures: runs/ui_samples/fmpic_<A..D>.png, fmpic_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const STUDIO = `<svg viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"><defs><radialGradient id="lamp" cx=".62" cy=".42" r=".5"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><rect width="390" height="700" fill="#14110f"/><rect x="0" y="0" width="390" height="700" fill="url(#lamp)"/>
<rect x="250" y="80" width="110" height="38" rx="6" fill="#3a0c0c"/><text x="305" y="106" text-anchor="middle" font-family="Arial" font-weight="900" font-size="20" fill="#ff4a3a">ON AIR</text>
<g fill="#2a2420"><rect x="30" y="160" width="330" height="190" rx="4"/></g><g fill="#3b332c">${Array.from({ length: 14 }, (_, i) => `<rect x="${44 + i * 22}" y="${178 + (i % 3) * 4}" width="10" height="${130 - (i % 4) * 14}" rx="2"/>`).join('')}</g>
<path d="M60 520 C 120 380, 260 380, 330 520" fill="#1d1916"/><circle cx="195" cy="330" r="62" fill="#1a1613"/><path d="M150 360 q45 40 90 0 v120 h-90z" fill="#1a1613"/>
<rect x="225" y="300" width="22" height="46" rx="11" fill="#6a6560"/><path d="M236 346 v40 M216 386 h40" stroke="#4b4642" stroke-width="5"/><rect x="0" y="560" width="390" height="140" fill="#2b2622"/><g fill="#d8b46a" opacity=".85"><circle cx="90" cy="610" r="7"/><circle cx="120" cy="610" r="7"/><circle cx="150" cy="610" r="7"/></g><rect x="200" y="595" width="150" height="30" rx="4" fill="#1a1714"/><rect x="208" y="604" width="90" height="12" fill="#7bd36b" opacity=".7"/>
<text x="195" y="680" text-anchor="middle" font-family="Georgia" font-style="italic" font-size="15" fill="#d9c79c" opacity=".7">Forever Fresh Radio</text></svg>`;
const CSS = `.fp2{font-family:-apple-system,system-ui,sans-serif;color:#fff}
.fpPic{position:relative;height:200px;border-radius:14px;overflow:hidden;margin-bottom:10px}.fpPic .air{position:absolute;top:8px;left:8px;background:#ff3b30;border-radius:6px;padding:2px 7px;font:800 12px -apple-system}.fpPic .big{position:absolute;right:8px;bottom:8px;width:34px;height:34px;border-radius:50%;background:rgba(0,0,0,.55);display:grid;place-items:center;font-size:16px}
.fmFull{position:fixed;inset:0;z-index:9993;background:#000;overflow:hidden}.fmFull .top{position:absolute;top:16px;left:16px;right:16px;display:flex;align-items:center;gap:10px;text-shadow:0 1px 4px #000}.fmFull .top .air{background:#ff3b30;border-radius:6px;padding:3px 8px;font:800 13px -apple-system}.fmFull .top b{font-size:16px}.fmFull .top i{margin-left:auto;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.2);display:grid;place-items:center;font-style:normal}
.fmFull .cap{position:absolute;left:18px;right:18px;bottom:120px;text-align:center}.fmFull .cap span{background:rgba(0,0,0,.62);border-radius:10px;padding:6px 10px;font-size:17px;line-height:1.55;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.fmFull .bars{position:absolute;left:0;right:0;bottom:50px;display:flex;justify-content:center;gap:5px;align-items:flex-end;height:40px}.fmFull .bars i{width:6px;border-radius:3px;background:#c6f24e}
.fpTh2{position:relative;width:64px;height:44px;border-radius:8px;overflow:hidden;flex:none;margin-right:10px}.fpTh2 em{position:absolute;right:3px;bottom:2px;font:600 10px -apple-system;font-style:normal;background:rgba(0,0,0,.6);border-radius:4px;padding:0 3px}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'showFM, closeP, notif, radio' }); await Q.newGame(p);
  await p.addStyleTag({ content: CSS + '#lpIsl,#srPill,#hvHead,#eventModal,.modalBg{display:none!important}' }); await p.waitForTimeout(800);
  const shot = async (k) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `fmpic_${k}.png`) }); };
  const T = "Confession time. Before the end, this station was Forever Fresh Radio. I sold it to every one of you.";
  await p.evaluate(() => { ZH.notif && ZH.notif('Moth FM: On air · with picture'); }); await shot('A');
  await p.evaluate((t) => { document.getElementById('nfBox') && (document.getElementById('nfBox').innerHTML = ''); ZH.showFM({ voice: 'dj', text: t, title: 'The morning show' }); }, T); await p.waitForTimeout(400);
  await p.evaluate((sc) => { const n = document.querySelector('#ib .fmNow'); n.insertAdjacentHTML('afterbegin', `<div class="fpPic fp2">${sc}<span class="air">ON AIR</span><span class="big">⤢</span></div>`); }, STUDIO); await p.waitForTimeout(3000); await shot('B');
  await p.evaluate(([sc, t]) => { document.body.insertAdjacentHTML('beforeend', `<div class="fmFull fp2 fpX">${sc}<div class="top"><span class="air">ON AIR</span><b>Moth FM · DJ Moth</b><i>✕</i></div><div class="cap"><span>Before the end, this station was Forever Fresh Radio.</span></div><div class="bars">${[14, 26, 38, 22, 30, 16, 34, 20, 12].map((h) => `<i style="height:${h}px"></i>`).join('')}</div></div>`); }, [STUDIO, T]); await shot('C');
  await p.evaluate(() => document.querySelectorAll('.fpX').forEach((e) => e.remove()));
  await p.evaluate((sc) => { const L = document.querySelector('#ib .fmSheet'); L.querySelector('.fpPic') && L.querySelector('.fpPic').remove(); L.insertAdjacentHTML('beforeend', `<div class="phSec">Today</div><div class="phCard"><div class="phR fmRow fp2" style="display:flex;align-items:center"><span class="fpTh2">${sc}<em>0:12</em></span><span class="tx"><b>DJ Moth · with picture</b><small>Confession time. Before the end…</small></span><span class="v">07:00</span></div></div>`); L.scrollTop = L.scrollHeight; }, STUDIO); await shot('D');
  await b.close();
  require('child_process').execSync(`python3 -c "
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
ks='ABCD';ims=[Image.open('${out}/fmpic_'+k+'.png') for k in ks];w,h=ims[0].size
S=Image.new('RGB',(len(ks)*(w+16)+16,h+56),(245,245,245));d=ImageDraw.Draw(S)
for i,(k,im) in enumerate(zip(ks,ims)):S.paste(im,(16+i*(w+16),48));d.text((16+i*(w+16),10),k,fill=(20,20,20),font=f)
S.save('${out}/fmpic_sheet.png')"`); console.log('ok');
})();
