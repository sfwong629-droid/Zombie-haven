// tools/qa/scan_mock.js — UI chat, 5 Dec (W282: the scanner, before Files 3D.420 goes out; owner: "Hold out for the scanner"). Mockup only.
// 1 the squad is home and someone sends a photo of a paper they found in The Haven, with Scan; 2 the phone's scanner over the paper, the yellow
// frame finding the page; 3 scanned: the clean page, "Saved to Files · The Dawsons · 1 of 6"; 4 Files with the new folder (the real 3D.420 screen).
// Pictures: runs/ui_samples/scan_<1..4>.png, scan_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const D = JSON.parse(fs.readFileSync(path.join(__dirname, '../../assets/story/papers.json'), 'utf8')), P = D[0].p[0];
const PAGE = (w, tilt) => `<div class="scPg" style="width:${w}px;transform:rotate(${tilt}deg)">${P.h}</div>`;
const CSS = `.scF{font-family:-apple-system,system-ui,sans-serif;color:#fff}
.scPg{background:#f2ead2;color:#2c2a26;font:11px/1.45 Georgia,serif;padding:12px 12px 14px;border-radius:2px;box-shadow:0 8px 20px rgba(0,0,0,.5)}.scPg b,.scPg i,.scPg s{color:inherit!important}
.scPhoto{width:236px;height:270px;border-radius:18px;overflow:hidden;background:radial-gradient(ellipse at 40% 30%,#7d5d3d,#3a2817);display:grid;place-items:center;position:relative}
.scPhoto:after{content:'';position:absolute;inset:0;background:linear-gradient(160deg,rgba(255,240,200,.08),transparent 45%,rgba(0,0,0,.25))}
.scCard{width:236px;border-radius:18px;padding:10px;background:#2a2c33}.scCard .row{display:flex;justify-content:space-between;align-items:center;margin-top:10px}.scCard b{font-size:15px}.scCard small{display:block;font-size:12px;opacity:.6}
.scGo{white-space:nowrap;background:#c8f04a;color:#1c2408;font-weight:800;border-radius:14px;padding:9px 16px;font-size:15px}
.scCam{position:fixed;inset:0;z-index:9993;background:#0b0b0c}.scCam .cam{position:absolute;left:0;right:0;top:60px;bottom:170px;background:radial-gradient(ellipse at 45% 40%,#76583a,#2b1d10);display:grid;place-items:center;overflow:hidden}
.scCam .frm{position:absolute;border:3px solid #ffd60a;background:rgba(255,214,10,.14);border-radius:4px}.scCam .top{position:absolute;top:22px;left:0;right:0;text-align:center;font:600 15px -apple-system,system-ui;color:#ffd60a}
.scCam .bot{position:absolute;left:0;right:0;bottom:0;height:170px;display:flex;align-items:center;justify-content:space-between;padding:0 30px;font:500 17px -apple-system,system-ui;color:#fff}
.scCam .sh{width:72px;height:72px;border-radius:50%;border:4px solid #fff;display:grid;place-items:center}.scCam .sh i{width:58px;height:58px;border-radius:50%;background:#fff}
.scDone{position:fixed;inset:0;z-index:9993;background:#1c1c1f}.scDone .pg{position:absolute;top:70px;left:22px;right:22px}.scDone .pg .scPg{font-size:13.5px;padding:18px 16px}
.scDone .scTst{position:absolute;left:16px;right:16px;bottom:30px;border-radius:18px;padding:13px 14px;background:#2a2b30;display:flex;align-items:center;gap:12px}
.scDone .scTst b{display:block;font:700 16px -apple-system,system-ui}.scDone .scTst small{display:block;font-size:13px;opacity:.6;margin-top:2px}.scDone .tk{width:30px;height:30px;border-radius:50%;background:#34c759;display:grid;place-items:center;font-weight:800}
.scDone .btns{display:flex;gap:8px;margin-left:auto}.scDone .btns span{padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.12);font:600 14px -apple-system,system-ui;white-space:nowrap}.scDone .btns span.go{background:#c8f04a;color:#1c2408}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'hv, showHaven, closeP, hvFace, fileAdd, showFiles' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.addStyleTag({ content: CSS + '#nfBox,#lpIsl,#srPill,#hvHead{display:none!important}' }); await p.waitForTimeout(600);
  const shot = async (k) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `scan_${k}.png`) }); };
  await p.evaluate((pg) => { const H = ZH.hv(), d = ZH.S.day; H.msgs = [{ d, w: 'Lena', t: 'squad\'s back. two crates of tins' }, { d, w: 'Lena', t: 'and this was on a fridge on Elm St' }]; ZH.showHaven();
    const L = document.querySelector('#ib .txList'); L.insertAdjacentHTML('beforeend', `<div class="hvRow scF"><span class="hvF0"></span><div class="scCard"><div class="scPhoto">${pg}</div><div class="row"><span><b>A paper</b><small>a house on Elm St</small></span><span class="scGo">Scan</span></div></div></div><div class="hvWho">Lena</div><div class="hvRow">${ZH.hvFace('Lena', 28)}<div class="txB them">someone's shopping list. scan it anyway</div></div>`);
    const ib = document.getElementById('ib'); if (ib) ib.scrollTop = 1e5; }, PAGE(150, -5).replace('class="scPg"', 'class="scPg" style="font-size:7px;transform:rotate(-5deg)"')); await shot(1);
  await p.evaluate(() => ZH.closeP()); await p.waitForTimeout(400);
  await p.evaluate((pg) => document.body.insertAdjacentHTML('beforeend', `<div class="scCam scF"><div class="top">Hold still · finding the page</div><div class="cam">${pg}<div class="frm" style="left:58px;top:70px;width:276px;height:440px;transform:rotate(-4deg)"></div></div><div class="bot"><span>Cancel</span><span class="sh"><i></i></span><span>Auto</span></div></div>`), PAGE(260, -4)); await shot(2);
  await p.evaluate(() => document.querySelectorAll('.scCam').forEach((e) => e.remove()));
  await p.evaluate((pg) => document.body.insertAdjacentHTML('beforeend', `<div class="scDone scF"><div class="pg">${pg}</div><div class="scTst"><span class="tk">✓</span><span><b>Saved to Files</b><small>The Dawsons · 1 of 6</small></span><span class="btns"><span>Done</span><span class="go">Open</span></span></div></div>`), PAGE(346, 0)); await shot(3);
  await p.evaluate(() => document.querySelectorAll('.scDone').forEach((e) => e.remove()));
  await p.evaluate(() => { ZH.fileAdd('dawsons', 0); ZH.showFiles(); }); await p.waitForFunction(() => document.querySelector('#ib .flRow[data-k]'), null, { timeout: 8000 }); await shot(4);
  await b.close();
  require('child_process').execSync(`python3 -c "
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
ks='1234';ims=[Image.open('${out}/scan_'+k+'.png') for k in ks];w,h=ims[0].size
S=Image.new('RGB',(len(ks)*(w+16)+16,h+56),(245,245,245));d=ImageDraw.Draw(S)
for i,(k,im) in enumerate(zip(ks,ims)):S.paste(im,(16+i*(w+16),48));d.text((16+i*(w+16),10),k,fill=(20,20,20),font=f)
S.save('${out}/scan_sheet.png')"`); console.log('ok');
})();
