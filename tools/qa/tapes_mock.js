// tools/qa/tapes_mock.js — UI chat, 29 Nov (W282 way 2: a found tape comes as a video in The Haven chat; owner: "Yes agree"). Mockup only.
// A a video message: the thumbnail, ▶ and the length, the tape's label under it; B the same, filmed off the old TV (the set and the room in the
// frame); C a tape card: the cassette with its hand-written label and Watch; D how it arrives: a notification over the town; E More → Tapes, the album.
// The picture inside stands in from V8 (the real tape's clip is not finished yet). Pictures: runs/ui_samples/tapes_<A..E>.png, tapes_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const img = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64');
const V8 = img('/tmp/vf/v8.jpg'), V1 = img('/tmp/vf/v1.jpg');
const CSS = `.tpV{position:relative;width:212px;border-radius:18px;overflow:hidden;background:#111;box-shadow:0 2px 10px rgba(0,0,0,.35)}
.tpV img{display:block;width:100%;height:250px;object-fit:cover}
.tpPl{position:absolute;left:50%;top:125px;transform:translate(-50%,-50%);width:54px;height:54px;border-radius:50%;background:rgba(0,0,0,.45);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);display:grid;place-items:center}
.tpPl:after{content:'';margin-left:5px;border-left:19px solid #fff;border-top:12px solid transparent;border-bottom:12px solid transparent}
.tpDur{position:absolute;right:9px;top:9px;font:700 12px -apple-system,system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.5);padding:3px 7px;border-radius:9px}
.tpLb{display:flex;align-items:center;gap:8px;padding:9px 11px;background:#24262c;color:#fff;font:600 13px -apple-system,system-ui,sans-serif}.tpLb b{display:block;font-size:14px}.tpLb small{opacity:.6;font-size:12px}
.tpTv{position:relative;width:212px;height:250px;background:radial-gradient(ellipse at 50% 30%,#4a3a2c,#1d1712);display:grid;place-items:center}
.tpTv .set{width:176px;height:150px;border-radius:16px;background:linear-gradient(#6b4a2c,#3e2a17);padding:12px 30px 12px 12px;box-shadow:0 8px 18px rgba(0,0,0,.6);position:relative}
.tpTv .set img{width:100%;height:100%;object-fit:cover;border-radius:14px/18px;filter:saturate(1.1)}
.tpTv .set:after{content:'';position:absolute;right:9px;top:22px;width:11px;height:11px;border-radius:50%;background:#2a1b0e;box-shadow:0 22px 0 #2a1b0e,0 50px 0 0 #2a1b0e}
.tpTv .glare{position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,255,255,.12),transparent 40%)}
.tpCas{width:230px;border-radius:18px;padding:14px;background:#2a2c33;color:#fff;font-family:-apple-system,system-ui,sans-serif}
.tpCas .vhs{height:104px;border-radius:8px;background:#141518;position:relative;padding:10px 12px}
.tpCas .vhs .lab{height:34px;border-radius:3px;background:#f3ecd6;color:#2b2b2b;font:700 15px "Comic Sans MS","Bradley Hand",cursive;display:flex;align-items:center;padding:0 9px;transform:rotate(-1.5deg)}
.tpCas .vhs .w{position:absolute;bottom:12px;width:40px;height:40px;border-radius:50%;border:6px solid #3a3c42;background:#0c0c0e}.tpCas .vhs .w.l{left:44px}.tpCas .vhs .w.r{right:44px}
.tpCas .row{display:flex;justify-content:space-between;align-items:center;margin-top:11px}.tpCas b{font-size:15px}.tpCas small{display:block;font-size:12px;opacity:.6}
.tpCas .go{background:#c8f04a;color:#1c2408;font-weight:800;border-radius:14px;padding:9px 16px;font-size:15px}
.tpN{position:fixed;left:10px;right:10px;top:40px;z-index:9990;display:flex;gap:11px;align-items:center;border-radius:22px;padding:11px 12px;background:rgba(30,30,34,.78);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);color:#fff;font-family:-apple-system,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)}
.tpN .t{flex:1;min-width:0}.tpN .a{display:flex;justify-content:space-between;font-size:12px;font-weight:600;opacity:.65}.tpN b{display:block;font-size:15px}.tpN s{display:block;text-decoration:none;font-size:14px;opacity:.9}
.tpN .th{position:relative;flex:0 0 44px;height:56px;border-radius:8px;overflow:hidden}.tpN .th img{width:100%;height:100%;object-fit:cover}.tpN .th:after{content:'';position:absolute;left:17px;top:20px;border-left:12px solid #fff;border-top:8px solid transparent;border-bottom:8px solid transparent}
.tpAl{display:grid;grid-template-columns:repeat(3,1fr);gap:3px;margin:0 -2px}.tpAl .c{position:relative;aspect-ratio:3/4;background:#1d1f24;overflow:hidden;border-radius:4px}.tpAl .c img{width:100%;height:100%;object-fit:cover}
.tpAl .c span{position:absolute;left:0;right:0;bottom:0;padding:14px 6px 5px;font:700 11.5px -apple-system,system-ui,sans-serif;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.75))}
.tpAl .c.lock{display:grid;place-items:center;color:rgba(255,255,255,.35);font:700 12px -apple-system,system-ui,sans-serif;text-align:center}
.tpCap{font:700 13px -apple-system,system-ui,sans-serif;color:rgba(255,255,255,.6);margin:12px 4px 8px}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'hv, showHaven, closeP, hvFace' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.addStyleTag({ content: CSS + '#nfBox,#lpIsl,#srPill,#hvHead{display:none!important}' }); await p.waitForTimeout(800);
  const thread = async (vidHtml, who, lines) => p.evaluate(({ vidHtml, who, lines }) => { const H = ZH.hv(), d = ZH.S.day;
      H.msgs = [{ d, w: 'Marcus', t: 'squad is back' }, { d, w: who, t: lines[0] }, { d, w: who, t: lines[1] }];
      ZH.showHaven(); const L = document.querySelector('#ib .txList');
      L.insertAdjacentHTML('beforeend', `<div class="hvRow"><span class="hvF0"></span>${vidHtml}</div><div class="txB me" style="margin-top:8px">what's on it</div><div class="hvWho">${who}</div><div class="hvRow">${ZH.hvFace(who, 28)}<div class="txB them">watch it. then we talk</div></div>`);
      L.scrollTop = 1e5; const ib = document.getElementById('ib'); if (ib) ib.scrollTop = 1e5; }, { vidHtml, who, lines });
  const shot = async (k) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `tapes_${k}.png`) }); };
  const lab = '<div class="tpLb"><span>📼</span><span><b>Channel 6: Day Nine</b><small>Tape 5 · found at the checkpoint</small></span></div>';
  const lines = ['found a tape at the checkpoint', 'played it on the old TV. filmed it'];
  await thread(`<div class="tpV"><img src="${V8}"><span class="tpPl"></span><span class="tpDur">0:10</span>${lab}</div>`, 'Amy', lines); await shot('A');
  await thread(`<div class="tpV"><div class="tpTv"><div class="set"><img src="${V8}"></div><div class="glare"></div></div><span class="tpPl"></span><span class="tpDur">0:10</span>${lab}</div>`, 'Amy', lines); await shot('B');
  await thread(`<div class="tpCas"><div class="vhs"><div class="lab">CH 6 · DAY 9 · DO NOT TAPE OVER</div><i class="w l"></i><i class="w r"></i></div><div class="row"><span><b>Channel 6: Day Nine</b><small>Tape 5 · 0:10</small></span><span class="go">Watch</span></div></div>`, 'Amy', ['found a tape at the checkpoint', "it's yours. old TV is set up"]); await shot('C');
  await p.evaluate(() => ZH.closeP()); await p.waitForTimeout(600);
  await p.evaluate((V8) => document.body.insertAdjacentHTML('beforeend', `<div class="tpN"><span class="th"><img src="${V8}"></span><span class="t"><span class="a"><span>THE HAVEN · AMY</span><span>now</span></span><b>Sent a video</b><s>📼 Channel 6: Day Nine</s></span></div>`), V8); await shot('D');
  await p.evaluate(() => document.querySelectorAll('.tpN').forEach((e) => e.remove()));
  await p.evaluate(({ V8, V1 }) => { ZH.closeP(); const ib = document.getElementById('ib'); document.getElementById('infoPanel').classList.add('show'); document.getElementById('it').textContent = 'Tapes';
      const c = (src, t) => `<div class="c"><img src="${src}"><span>${t}</span></div>`, lk = (n) => `<div class="c lock">📼<br>Tape ${n}<br>not found</div>`;
      ib.innerHTML = `<div style="padding:6px 2px"><div class="tpCap">3 of 12 found</div><div class="tpAl">${c(V8, 'Ch 6: Day One')}${c(V1, 'Forever Fresh')}${c(V8, 'Ch 6: Day Nine')}${lk(2)}${lk(3)}${lk(4)}${lk(6)}${lk(7)}${lk(8)}</div></div>`; }, { V8, V1 }); await shot('E');
  await b.close();
  const { execSync } = require('child_process');
  execSync(`python3 -c "
from PIL import Image,ImageDraw,ImageFont
ks='ABCDE';ims=[Image.open('${out}/tapes_'+k+'.png') for k in ks];w,h=ims[0].size
S=Image.new('RGB',(len(ks)*(w+16)+16,h+56),(245,245,245));d=ImageDraw.Draw(S)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
for i,(k,im) in enumerate(zip(ks,ims)):S.paste(im,(16+i*(w+16),48));d.text((16+i*(w+16),10),k,fill=(20,20,20),font=f)
S.save('${out}/tapes_sheet.png')"`);
  console.log('ok');
})();
