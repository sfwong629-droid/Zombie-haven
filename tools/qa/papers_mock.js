// tools/qa/papers_mock.js — UI chat, 29 Nov (W282: papers; owner: "For video yes, but there should be other things like paper copies of report etc.").
// Mockup only. A Amy photographs the paper and sends it in The Haven (a photo of the page on a table, her one line); B you scan it yourself: a
// "Paper found · Scan" card, then the phone's document scanner (the page in a yellow frame); C the scan as you read it: a clean page, the line that
// matters marked; D More → Files: Documents (Recall Notices N of 12, the proofs), Drives, all in one app.
// Pictures: runs/ui_samples/papers_<A..D>.png, papers_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const PAGE = (w, tilt, hl) => `<div class="ppPage" style="width:${w}px;transform:rotate(${tilt}deg)"><div class="hd"><span class="seal">QC</span><span><b>QUARANTINE COMMAND</b><small>Supply order 6 · Ration Pack Forever</small></span></div>
  <p>Quarantine Command orders <span class="${hl ? 'hl' : ''}">Ration Pack Forever for every soldier, for ten years</span>, supplied by Sunnyside Foods.</p>
  <p class="sm">Contents: Forever Fresh, all flavours. Contains Freshlock™. Shelf life: indefinite.</p><p class="sm">Delivery: Checkpoint Bravo and all valley posts.</p>
  <div class="sig"><i>Gen. Ashby</i><small>General, Quarantine Command</small></div><div class="stamp">APPROVED</div></div>`;
const CSS = `.ppF{font-family:-apple-system,system-ui,sans-serif;color:#fff}
.ppPage,.ppPage *{color:#2c2a26!important;opacity:1}.ppPage .sm{opacity:.8}.ppPage{background:#f4efe1;border-radius:3px;padding:16px 16px 18px;font-family:Georgia,serif;position:relative;box-shadow:0 10px 24px rgba(0,0,0,.45)}
.ppPage .hd{display:flex;gap:9px;align-items:center;border-bottom:2px solid #2c2a26;padding-bottom:8px;margin-bottom:9px}.ppPage .seal{width:30px;height:30px;border-radius:50%;border:2px solid #2c2a26;display:grid;place-items:center;font:700 11px Georgia}
.ppPage b{display:block;font-size:12.5px;letter-spacing:.8px}.ppPage small{display:block;font-size:10.5px;opacity:.75}.ppPage p{font-size:13.5px;line-height:1.45;margin:0 0 8px}.ppPage .sm{font-size:11px;opacity:.8}
.ppPage .sig{margin-top:12px}.ppPage .sig i{font:italic 22px "Bradley Hand","Brush Script MT",cursive}.ppPage .stamp{position:absolute;right:12px;bottom:18px;transform:rotate(-14deg);border:3px solid rgba(190,40,30,.75);color:rgba(190,40,30,.8);font:800 15px Georgia;padding:2px 8px;letter-spacing:2px}
.ppPage .hl{background:linear-gradient(transparent 15%,#ffe066 15%,#ffe066 90%,transparent 90%)}
.ppPhoto{width:236px;height:290px;border-radius:18px;overflow:hidden;background:radial-gradient(ellipse at 40% 30%,#7a5a3c,#3d2a19);display:grid;place-items:center;position:relative}
.ppPhoto:after{content:'';position:absolute;inset:0;background:linear-gradient(160deg,rgba(255,240,200,.06),transparent 45%,rgba(0,0,0,.22))}
.ppCard{width:236px;border-radius:18px;padding:12px;background:#2a2c33}.ppCard .row{display:flex;justify-content:space-between;align-items:center;margin-top:10px}.ppCard b{font-size:15px}.ppCard small{display:block;font-size:12px;opacity:.6}
.ppGo{white-space:nowrap;background:#c8f04a;color:#1c2408;font-weight:800;border-radius:14px;padding:9px 14px;font-size:15px}
.ppMini{height:120px;overflow:hidden;border-radius:10px;background:radial-gradient(ellipse at 40% 30%,#7a5a3c,#3d2a19);display:grid;place-items:center}
.ppScan{position:fixed;inset:0;z-index:9993;background:#0b0b0c}.ppScan .cam{position:absolute;left:0;right:0;top:60px;bottom:170px;background:radial-gradient(ellipse at 45% 40%,#6e5236,#2b1d10);display:grid;place-items:center;overflow:hidden}
.ppScan .ppFrm{position:absolute;border:3px solid #ffd60a;background:rgba(255,214,10,.16);border-radius:4px}
.ppScan .top{position:absolute;top:18px;left:0;right:0;text-align:center;font:600 15px -apple-system,system-ui,sans-serif;color:#ffd60a}
.ppScan .bot{position:absolute;left:0;right:0;bottom:0;height:170px;display:flex;align-items:center;justify-content:space-between;padding:0 30px;font:500 17px -apple-system,system-ui,sans-serif;color:#fff}
.ppScan .sh{width:72px;height:72px;border-radius:50%;border:4px solid #fff;display:grid;place-items:center}.ppScan .sh i{width:58px;height:58px;border-radius:50%;background:#fff}
.ppRead{position:fixed;inset:0;z-index:9993;background:#1c1c1f}.ppRead .nav{position:absolute;top:30px;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:0 16px;font:600 17px -apple-system,system-ui,sans-serif;color:#4ea1ff}.ppRead .nav b{color:#fff}
.ppRead .pg{position:absolute;top:84px;left:20px;right:20px}.ppRead .foot{position:absolute;left:16px;right:16px;bottom:36px;border-radius:16px;padding:12px 14px;background:#2a2b30;font:600 14px -apple-system,system-ui,sans-serif;color:#fff}.ppRead .foot small{display:block;opacity:.6;font-size:12.5px;margin-top:3px}
.ppList .sec{font:700 13px -apple-system,system-ui,sans-serif;opacity:.6;margin:14px 2px 6px;text-transform:uppercase;letter-spacing:.5px}
.ppRow{display:flex;gap:12px;align-items:center;padding:9px 0;border-top:1px solid rgba(255,255,255,.08)}.ppRow .ic{flex:0 0 40px;height:52px;border-radius:5px;background:#f4efe1;position:relative}.ppRow .ic:after{content:'';position:absolute;left:7px;right:7px;top:10px;height:22px;background:repeating-linear-gradient(#9a9284 0 2px,transparent 2px 6px)}
.ppRow .ic.lk{background:#26272c}.ppRow .ic.lk:after{display:none}.ppRow .ic.dv{background:#3c4048;border-radius:8px}.ppRow .ic.dv:after{display:none}
.ppRow b{display:block;font:700 16px -apple-system,system-ui,sans-serif}.ppRow small{display:block;font:500 13px -apple-system,system-ui,sans-serif;opacity:.6}.ppRow .x{flex:1}
.ppSeg{display:flex;background:rgba(255,255,255,.1);border-radius:10px;padding:2px;margin:4px 0 6px}.ppSeg span{flex:1;text-align:center;padding:7px;border-radius:8px;font:700 13.5px -apple-system,system-ui,sans-serif}.ppSeg span.on{background:rgba(255,255,255,.22)}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'hv, showHaven, closeP, hvFace' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.addStyleTag({ content: CSS + '#nfBox,#lpIsl,#srPill,#hvHead{display:none!important}' }); await p.waitForTimeout(800);
  const thread = async (html, lines, after) => p.evaluate(({ html, lines, after }) => { const H = ZH.hv(), d = ZH.S.day;
      H.msgs = [{ d, w: 'Lena', t: 'back from the checkpoint' }, { d, w: 'Lena', t: lines[0] }]; ZH.showHaven(); const L = document.querySelector('#ib .txList');
      L.insertAdjacentHTML('beforeend', `<div class="hvRow ppF"><span class="hvF0"></span>${html}</div>` + after.map(([w, t]) => w === 'me' ? `<div class="txB me" style="margin-top:8px">${t}</div>` : `<div class="hvWho">${w}</div><div class="hvRow">${ZH.hvFace(w, 28)}<div class="txB them">${t}</div></div>`).join(''));
      const ib = document.getElementById('ib'); if (ib) ib.scrollTop = 1e5; }, { html, lines, after });
  const shot = async (k) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `papers_${k}.png`) }); };
  await thread(`<div class="ppPhoto">${PAGE(176, -4, false).replace('class="ppPage"', 'class="ppPage" style="transform:scale(.86) rotate(-4deg)"')}</div>`, ['this was on the notice board'], [['Lena', 'ten years. for every soldier.'], ['me', 'that\'s proof 1'], ['Marcus', 'keep it safe']]); await shot('A');
  await thread(`<div class="ppCard"><div class="ppMini">${PAGE(150, -3, false).replace('class="ppPage"', 'class="ppPage" style="transform:scale(.62) rotate(-3deg);transform-origin:center"')}</div><div class="row"><span><b>A paper</b><small>Checkpoint Bravo</small></span><span class="ppGo">Scan</span></div></div>`, ['found this on the notice board'], [['Lena', 'scan it. Amy wants a copy']]);
  await p.evaluate(() => ZH.closeP()); await p.waitForTimeout(400);
  await p.evaluate((pg) => document.body.insertAdjacentHTML('beforeend', `<div class="ppScan"><div class="top">Ready for next scan</div><div class="cam">${pg}<div class="ppFrm" style="left:62px;top:96px;width:268px;height:380px;transform:rotate(-4deg)"></div></div><div class="bot"><span>Cancel</span><span class="sh"><i></i></span><span>Auto</span></div></div>`), PAGE(256, -4, false)); await shot('B');
  await p.evaluate(() => document.querySelectorAll('.ppScan').forEach((e) => e.remove()));
  await p.evaluate((pg) => document.body.insertAdjacentHTML('beforeend', `<div class="ppRead"><div class="nav"><span>‹ Files</span><b>Ration Pack Contract</b><span>⋯</span></div><div class="pg">${pg}</div><div class="foot">Recall Notice 6 · Proof 1 of 3<small>Found at Checkpoint Bravo · Day 31</small></div></div>`), PAGE(350, 0, true)); await shot('C');
  await p.evaluate(() => document.querySelectorAll('.ppRead').forEach((e) => e.remove()));
  await p.evaluate(() => { ZH.closeP(); document.getElementById('infoPanel').classList.add('show'); document.getElementById('it').textContent = 'Files';
      const r = (n, s, c) => `<div class="ppRow"><span class="ic ${c || ''}"></span><span class="x"><b style="${c === 'lk' ? 'opacity:.45' : ''}">${n}</b><small>${s}</small></span></div>`;
      document.getElementById('ib').innerHTML = `<div class="ppF ppList" style="padding:2px 4px"><div class="ppSeg"><span class="on">Papers</span><span>Drives</span><span>Photos</span></div>
      <div class="sec">Proofs · 1 of 3</div>${r('Ration Pack Contract', 'Checkpoint Bravo · Day 31')}${r('The Helix Memo', 'not found yet', 'lk')}${r("Sunnyside's Files", 'not found yet', 'lk')}
      <div class="sec">Recall Notices · 4 of 12</div>${r('Farmer Fresh Poster', 'Warehouse District · Day 6')}${r('Route 9 Delivery Note', 'Warehouse District · Day 9')}${r('Taste Team Rota', 'Sunnyside houses · Day 14')}</div>`; }); await shot('D');
  await b.close();
  require('child_process').execSync(`python3 -c "
from PIL import Image,ImageDraw,ImageFont
ks='ABCD';ims=[Image.open('${out}/papers_'+k+'.png') for k in ks];w,h=ims[0].size
S=Image.new('RGB',(len(ks)*(w+16)+16,h+56),(245,245,245));d=ImageDraw.Draw(S)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
for i,(k,im) in enumerate(zip(ks,ims)):S.paste(im,(16+i*(w+16),48));d.text((16+i*(w+16),10),k,fill=(20,20,20),font=f)
S.save('${out}/papers_sheet.png')"`); console.log('ok');
})();
