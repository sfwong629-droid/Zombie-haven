// tools/qa/drives_mock.js — UI chat, 29 Nov (W282 way 2 again; owner: "Maybe not tape when we are using iPhone. Maybe a flash drive with video?").
// Mockup only. A the squad finds a flash drive, it comes in The Haven as a picture of the drive with "Plug in"; B plugged in: the phone's own
// "USB drive connected" sheet, its videos as files with thumbnails; C Amy sends the video from the drive as a file (name, size, ▶); D how it
// arrives: a notification over the town; E More → Files → Drives, every drive found (the rest "not found").
// The picture inside stands in from V8. Pictures: runs/ui_samples/drives_<A..E>.png, drives_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const img = (f) => 'data:image/jpeg;base64,' + fs.readFileSync(f).toString('base64');
const V8 = img('/tmp/vf/v8.jpg'), V1 = img('/tmp/vf/v1.jpg');
const DRIVE = (lab, w) => `<svg viewBox="0 0 200 90" width="${w}" height="${Math.round(w * .45)}"><defs><linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3f48"/><stop offset="1" stop-color="#1e2026"/></linearGradient><linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e6ea"/><stop offset="1" stop-color="#9aa0a8"/></linearGradient></defs>
  <rect x="140" y="27" width="52" height="36" rx="3" fill="url(#mg)"/><rect x="156" y="36" width="9" height="7" fill="#555"/><rect x="171" y="36" width="9" height="7" fill="#555"/>
  <rect x="8" y="16" width="140" height="58" rx="12" fill="url(#dg)"/><circle cx="24" cy="45" r="5" fill="#111" stroke="#555" stroke-width="2"/>
  <g transform="rotate(-3 82 45)"><rect x="36" y="29" width="96" height="32" rx="2" fill="#f1ead2"/><text x="84" y="50" text-anchor="middle" font-family="Bradley Hand,Comic Sans MS,cursive" font-size="13" font-weight="700" fill="#2c2a26">${lab}</text></g></svg>`;
const CSS = `.dvF{font-family:-apple-system,system-ui,sans-serif;color:#fff}
.dvCard{width:232px;border-radius:18px;padding:14px 14px 12px;background:#2a2c33}.dvCard .pic{display:grid;place-items:center;height:110px;border-radius:12px;background:radial-gradient(ellipse at 50% 40%,#4b4038,#1d1915)}
.dvCard .row{display:flex;justify-content:space-between;align-items:center;margin-top:11px}.dvCard b{font-size:15px}.dvCard small{display:block;font-size:12px;opacity:.6}
.dvGo{white-space:nowrap;background:#c8f04a;color:#1c2408;font-weight:800;border-radius:14px;padding:9px 14px;font-size:15px}
.dvFile{width:232px;border-radius:18px;overflow:hidden;background:#2a2c33}.dvFile .th{position:relative}.dvFile .th img{display:block;width:100%;height:220px;object-fit:cover}
.dvFile .th:after{content:'';position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:rgba(0,0,0,.45) url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M9 6l10 6-10 6z' fill='white'/></svg>") center/26px no-repeat}
.dvFile .meta{display:flex;gap:10px;align-items:center;padding:10px 12px}.dvFile .ic{flex:0 0 34px;height:34px;border-radius:8px;background:#3a6fd8;display:grid;place-items:center;font-size:11px;font-weight:800}
.dvFile b{display:block;font-size:14px}.dvFile small{font-size:12px;opacity:.6}
.dvSheet{position:fixed;left:8px;right:8px;bottom:8px;z-index:9992;border-radius:30px;padding:10px 16px 24px;background:rgba(30,30,34,.9);-webkit-backdrop-filter:blur(26px);backdrop-filter:blur(26px);box-shadow:0 -6px 30px rgba(0,0,0,.4)}
.dvSheet .gr{width:38px;height:5px;border-radius:3px;background:rgba(255,255,255,.3);margin:0 auto 12px}
.dvSheet .hd{display:flex;align-items:center;gap:12px;margin-bottom:14px}.dvSheet .hd b{font-size:20px}.dvSheet .hd small{display:block;font-size:13px;opacity:.6}
.dvRow{display:flex;gap:12px;align-items:center;padding:10px 0;border-top:1px solid rgba(255,255,255,.09)}.dvRow .t{position:relative;flex:0 0 74px;height:96px;border-radius:9px;overflow:hidden}.dvRow .t img{width:100%;height:100%;object-fit:cover}
.dvRow .t:after{content:'';position:absolute;right:6px;bottom:6px;border-left:11px solid #fff;border-top:7px solid transparent;border-bottom:7px solid transparent;filter:drop-shadow(0 0 2px #000)}
.dvRow b{display:block;font-size:16px}.dvRow small{display:block;font-size:13px;opacity:.6;margin-top:2px}.dvRow .x{flex:1}.dvRow .lock{flex:0 0 74px;height:96px;border-radius:9px;background:#1b1c21;display:grid;place-items:center;opacity:.6}
.dvDim{position:fixed;inset:0;z-index:9991;background:rgba(0,0,0,.45)}
.tpN{position:fixed;left:10px;right:10px;top:40px;z-index:9990;display:flex;gap:11px;align-items:center;border-radius:22px;padding:11px 12px;background:rgba(30,30,34,.78);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);color:#fff;font-family:-apple-system,system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)}
.tpN .t{flex:1;min-width:0}.tpN .a{display:flex;justify-content:space-between;font-size:12px;font-weight:600;opacity:.65}.tpN b{display:block;font-size:15px}.tpN s{display:block;text-decoration:none;font-size:14px;opacity:.9}
.tpN .ic{flex:0 0 44px;height:44px;border-radius:11px;background:#3c4048;display:grid;place-items:center}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'hv, showHaven, closeP, hvFace' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.addStyleTag({ content: CSS + '#nfBox,#lpIsl,#srPill,#hvHead{display:none!important}' }); await p.waitForTimeout(800);
  const thread = async (html, lines, after) => p.evaluate(({ html, lines, after }) => { const H = ZH.hv(), d = ZH.S.day;
      H.msgs = [{ d, w: 'Marcus', t: 'squad is back' }, { d, w: 'Amy', t: lines[0] }, { d, w: 'Amy', t: lines[1] }]; ZH.showHaven(); const L = document.querySelector('#ib .txList');
      L.insertAdjacentHTML('beforeend', `<div class="hvRow dvF"><span class="hvF0"></span>${html}</div>` + after.map(([w, t]) => w === 'me' ? `<div class="txB me" style="margin-top:8px">${t}</div>` : `<div class="hvWho">${w}</div><div class="hvRow">${ZH.hvFace(w, 28)}<div class="txB them">${t}</div></div>`).join(''));
      const ib = document.getElementById('ib'); if (ib) ib.scrollTop = 1e5; }, { html, lines, after });
  const shot = async (k) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `drives_${k}.png`) }); };
  await thread(`<div class="dvCard"><div class="pic">${DRIVE('CH 6 · DAY 9', 190)}</div><div class="row"><span><b>Flash drive</b><small>found at the checkpoint</small></span><span class="dvGo">Plug in</span></div></div>`,
    ['found this at the checkpoint', 'someone wrote on it. plug it in'], [['me', 'on it']]); await shot('A');
  await p.evaluate(({ V8, d }) => document.body.insertAdjacentHTML('beforeend', `<div class="dvDim"></div><div class="dvSheet dvF"><div class="gr"></div><div class="hd">${d}<span><b>USB drive connected</b><small>CH 6 · DAY 9 · 1 video</small></span></div>
    <div class="dvRow"><span class="t"><img src="${V8}"></span><span class="x"><b>ch6_day9.mov</b><small>Channel 6 Valley News · 0:10</small><small>Recorded 9 days after</small></span></div></div>`), { V8, d: DRIVE('', 64) }); await shot('B');
  await p.evaluate(() => document.querySelectorAll('.dvDim,.dvSheet').forEach((e) => e.remove()));
  await thread(`<div class="dvFile"><div class="th"><img src="${V8}"></div><div class="meta"><span class="ic">MOV</span><span><b>ch6_day9.mov</b><small>From a flash drive · 0:10</small></span></div></div>`,
    ['found a flash drive at the checkpoint', 'one video on it. sending'], [['me', "what's on it"], ['Amy', 'watch it. then we talk']]); await shot('C');
  await p.evaluate(() => ZH.closeP()); await p.waitForTimeout(600);
  await p.evaluate((d) => document.body.insertAdjacentHTML('beforeend', `<div class="tpN"><span class="ic">${d}</span><span class="t"><span class="a"><span>THE HAVEN · AMY</span><span>now</span></span><b>Found a flash drive</b><s>1 video · CH 6 · DAY 9</s></span></div>`), DRIVE('', 42)); await shot('D');
  await p.evaluate(() => document.querySelectorAll('.tpN').forEach((e) => e.remove()));
  await p.evaluate(({ V8, V1, d }) => { ZH.closeP(); document.getElementById('infoPanel').classList.add('show'); document.getElementById('it').textContent = 'Drives';
      const r = (src, n, s) => `<div class="dvRow"><span class="t"><img src="${src}"></span><span class="x"><b>${n}</b><small>${s}</small></span></div>`, lk = (n) => `<div class="dvRow"><span class="lock">${d}</span><span class="x"><b style="opacity:.5">Drive ${n}</b><small>not found yet</small></span></div>`;
      document.getElementById('ib').innerHTML = `<div class="dvF" style="padding:2px 4px"><div style="font:700 13px -apple-system,system-ui,sans-serif;opacity:.6;margin:6px 0 4px">3 of 12 found</div>${r(V8, 'Channel 6 · Day One', 'From the opening · 0:15')}${r(V1, 'Forever Fresh advert', 'From the opening · 0:10')}${r(V8, 'Channel 6 · Day Nine', 'Found at the checkpoint · 0:10')}${lk(2)}${lk(3)}</div>`; }, { V8, V1, d: DRIVE('', 60) }); await shot('E');
  await b.close();
  require('child_process').execSync(`python3 -c "
from PIL import Image,ImageDraw,ImageFont
ks='ABCDE';ims=[Image.open('${out}/drives_'+k+'.png') for k in ks];w,h=ims[0].size
S=Image.new('RGB',(len(ks)*(w+16)+16,h+56),(245,245,245));d=ImageDraw.Draw(S)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
for i,(k,im) in enumerate(zip(ks,ims)):S.paste(im,(16+i*(w+16),48));d.text((16+i*(w+16),10),k,fill=(20,20,20),font=f)
S.save('${out}/drives_sheet.png')"`); console.log('ok');
})();
