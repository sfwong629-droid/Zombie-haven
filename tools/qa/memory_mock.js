// tools/qa/memory_mock.js — UI chat, 12 Dec (W282 way 5, a memory someone sends; owner, 12 Dec: "Do B and then do the next job"). Mockup only.
// An old video (or photo) from one of their own phones, sent in their thread: Amy's three files in The Haven (V3, C14), Rook's wake in the
// Kings' thread (V16, C16), June's barrel in Greenwater's (V19, C17). Shown on the real game's Haven thread with Amy's approved words.
// A a video message in the thread: her text first, then the clip with ▶, its length, "From Amy's phone · last year"; B the same as one shared
// album card (three items: the lab, the memo, her street), "Amy shared 3 items"; C watching it: full screen like the phone's photo viewer,
// the date it was taken on top, whose phone, the items in turn with bars like stories, the line that matters marked on the memo; D kept in
// Files → Photos → Shared with you, by who sent it. The pictures are stand-ins drawn here until the Video chat makes V3.
// Pictures: runs/ui_samples/memory_<A..D>.png, memory_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const LAB = `<svg viewBox="0 0 390 520" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block"><rect width="390" height="520" fill="#dfe6e3"/><rect y="330" width="390" height="190" fill="#b9c3bf"/>
<g fill="#8c9a96">${Array.from({ length: 4 }, (_, i) => `<rect x="24" y="${60 + i * 62}" width="150" height="8"/>`).join('')}</g>
<g>${Array.from({ length: 16 }, (_, i) => `<rect x="${30 + (i % 8) * 18}" y="${30 + Math.floor(i / 8) * 62 + 12}" width="14" height="18" rx="2" fill="#c8402f" stroke="#333" stroke-width="1.5"/>`).join('')}</g>
<rect x="210" y="150" width="150" height="100" rx="6" fill="#26323a" stroke="#222" stroke-width="3"/><path d="M222 220 l20 -18 l18 12 l22 -30 l24 22 l30 -26" fill="none" stroke="#7fe08a" stroke-width="3"/>
<g stroke="#222" stroke-width="3"><circle cx="150" cy="300" r="26" fill="#e8c9a0"/><path d="M122 292 q28 -30 56 0" fill="#f2f2f2"/><path d="M110 420 q40 -100 80 0z" fill="#f4f4f4"/><circle cx="280" cy="300" r="26" fill="#c79a74"/><path d="M252 292 q28 -30 56 0" fill="#f2f2f2"/><path d="M240 420 q40 -100 80 0z" fill="#f4f4f4"/></g></svg>`;
const MEMO = `<svg viewBox="0 0 390 520" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block"><rect width="390" height="520" fill="#6b4f37"/><g transform="rotate(-4 195 260)"><rect x="60" y="70" width="270" height="360" fill="#f7f3ea" stroke="#333" stroke-width="3"/>
<text x="84" y="112" font-family="Arial" font-weight="700" font-size="15" fill="#2a6f5a">HELIX · INTERNAL</text><g fill="#b8b2a6">${Array.from({ length: 5 }, (_, i) => `<rect x="84" y="${136 + i * 20}" width="${200 - (i % 3) * 30}" height="7"/>`).join('')}</g>
<rect x="80" y="246" width="232" height="62" fill="#ffe14a" opacity=".75"/><text x="86" y="270" font-family="Arial" font-size="15" fill="#222">No data past 8 years.</text><text x="86" y="296" font-family="Arial" font-size="15" fill="#222">Long-term risk: Probably fine.</text>
<g fill="#b8b2a6">${Array.from({ length: 3 }, (_, i) => `<rect x="84" y="${330 + i * 20}" width="${180 - i * 30}" height="7"/>`).join('')}</g><path d="M200 400 q20 -18 40 0 t40 0" fill="none" stroke="#2a3a8a" stroke-width="2.5"/></g></svg>`;
const STREET = `<svg viewBox="0 0 390 520" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block"><rect width="390" height="520" fill="#0d1220"/><rect x="0" y="0" width="390" height="520" fill="none" stroke="#2b2520" stroke-width="26"/><path d="M195 13 V507 M13 260 H377" stroke="#2b2520" stroke-width="10"/>
${[[30, 300, 1], [100, 280, 0], [170, 300, 1], [250, 285, 0], [320, 300, 0]].map(([x, y, on]) => `<rect x="${x}" y="${y}" width="56" height="70" fill="#151a28"/><rect x="${x + 18}" y="${y + 18}" width="18" height="16" fill="${on ? '#ffcf6a' : '#1d2333'}"/>`).join('')}
<rect x="13" y="390" width="364" height="117" fill="#1a1d24"/><g fill="#3b3f3a" stroke="#000" stroke-width="2"><path d="M120 470 l8 -46 l10 46 z"/><circle cx="128" cy="418" r="9"/><path d="M250 474 l10 -44 l8 44 z"/><circle cx="262" cy="424" r="9" transform="rotate(14 262 424)"/></g></svg>`;
const OLD = 'filter:sepia(.35) saturate(.85) contrast(.95)';
const CSS = `.mq{font-family:-apple-system,system-ui,sans-serif;color:#fff}
.mqVid{position:relative;width:210px;height:250px;border-radius:16px;overflow:hidden;background:#111}.mqVid .p{position:absolute;inset:0;${OLD}}.mqVid .pl{position:absolute;left:50%;top:50%;width:52px;height:52px;margin:-26px;border-radius:50%;background:rgba(0,0,0,.5);display:grid;place-items:center}
.mqVid em{position:absolute;right:8px;bottom:8px;font:600 12px -apple-system;font-style:normal;background:rgba(0,0,0,.6);border-radius:5px;padding:1px 5px}.mqVid small{position:absolute;left:8px;bottom:8px;font:600 11px -apple-system;background:rgba(0,0,0,.6);border-radius:5px;padding:2px 6px}
.mqAlb{width:230px;border-radius:16px;overflow:hidden;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.14)}.mqAlb .g{display:grid;grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;gap:2px;height:170px}.mqAlb .g>div{overflow:hidden;position:relative;${OLD}}.mqAlb .g>div:first-child{grid-row:span 2}
.mqAlb .t{padding:9px 12px 11px}.mqAlb .t b{display:block;font-size:15px}.mqAlb .t small{display:block;font-size:12.5px;opacity:.7;margin-top:2px}.mqAlb .t span{display:inline-block;margin-top:8px;background:rgba(255,255,255,.16);border-radius:16px;padding:6px 16px;font:600 14px -apple-system;min-height:32px;line-height:20px}
.mqFull{position:fixed;inset:0;z-index:9993;background:#000}.mqFull .p{position:absolute;inset:0;${OLD}}.mqFull::before{content:"";position:absolute;inset:0;z-index:1;background:linear-gradient(rgba(0,0,0,.6),transparent 20%,transparent 66%,rgba(0,0,0,.75))}
.mqFull .bars{position:absolute;z-index:2;top:14px;left:12px;right:12px;display:flex;gap:4px}.mqFull .bars i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.35)}.mqFull .bars i.on{background:#fff}.mqFull .bars i.half{background:linear-gradient(90deg,#fff 55%,rgba(255,255,255,.35) 55%)}
.mqFull .top{position:absolute;z-index:2;top:28px;left:14px;right:14px;display:flex;align-items:center;gap:10px}.mqFull .top b{display:block;font-size:16px}.mqFull .top small{display:block;font-size:13px;opacity:.8}.mqFull .top i{margin-left:auto;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.2);display:grid;place-items:center;font-style:normal;font-size:20px}
.mqFull .cap{position:absolute;z-index:2;left:16px;right:16px;bottom:46px;font-size:16px;line-height:1.45}.mqFull .cap small{display:block;font-size:13px;opacity:.75;margin-top:4px}
.mqFiles{padding:4px 2px}.mqFiles h4{margin:10px 4px 8px;font:700 13px -apple-system;opacity:.6;text-transform:uppercase;letter-spacing:.4px}.mqGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.mqGrid>div{position:relative;aspect-ratio:1;border-radius:8px;overflow:hidden;background:#222}.mqGrid>div .p{position:absolute;inset:0;${OLD}}
.mqGrid>div em{position:absolute;right:4px;bottom:3px;font:600 10px -apple-system;font-style:normal;background:rgba(0,0,0,.6);border-radius:4px;padding:0 3px}.mqGrid>div.q{display:grid;place-items:center;font:700 26px -apple-system;color:rgba(255,255,255,.35);background:rgba(255,255,255,.06)}
.mqWho{display:flex;align-items:center;gap:8px;margin:14px 4px 8px}.mqWho b{font-size:15px}.mqWho small{opacity:.6;font-size:13px;margin-left:auto}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'showHaven, hvLog, hvFace, showFiles, closeP' }); await Q.newGame(p);
  await p.addStyleTag({ content: CSS + '#lpIsl,#srPill,#hvHead,#eventModal,.modalBg,#nfBox{display:none!important}' }); await p.waitForTimeout(800);
  for (let k = 0; k < 6; k++) { await Q.clearCards(p); await p.waitForTimeout(200); }
  const shot = async (k) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `memory_${k}.png`) }); };
  const thread = async (card) => { await p.evaluate(() => { ZH.closeP(); if (!window._amy) { window._amy = 1; ZH.hvLog('Amy', "I worked at Helix, on Freshlock. I didn't find that drive. I helped make it."); } ZH.showHaven(); }); await p.waitForTimeout(500);
    await p.evaluate((c) => { const L = document.querySelector('#ib .txList'); L.insertAdjacentHTML('beforeend', `<div class="hvRow"><span class="hvF0"></span>${c}</div><div class="hvWho">Marcus</div><div class="hvRow">${ZH.hvFace('Marcus', 28)}<div class="txB them">And I drove it to every town.</div></div>`); L.scrollTop = L.scrollHeight; }, card); };
  await thread(`<div class="mq mqVid"><div class="p">${LAB}</div><span class="pl"><svg viewBox="0 0 24 24" width="24" height="24"><path d="M8 5l11 7-11 7z" fill="#fff"/></svg></span><small>Amy's phone · last year</small><em>0:12</em></div>`); await shot('A');
  await thread(`<div class="mq mqAlb"><div class="g"><div>${LAB}</div><div>${MEMO}</div><div>${STREET}</div></div><div class="t"><b>Amy shared 3 items</b><small>From her phone · Helix, last spring</small><span>Watch</span></div></div>`); await shot('B');
  await p.evaluate(([m]) => { document.body.insertAdjacentHTML('beforeend', `<div class="mq mqFull mqX"><div class="p">${m}</div><div class="bars"><i class="on"></i><i class="half"></i><i></i></div><div class="top">${ZH.hvFace('Amy', 36)}<span><b>Amy's phone</b><small>Last year · 14 March · 16:52</small></span><i><svg viewBox="0 0 24 24" width="20" height="20" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></i></div><div class="cap">Photo<small>2 of 3 · tap for the next</small></div></div>`); }, [MEMO]); await shot('C');
  await p.evaluate(() => document.querySelectorAll('.mqX').forEach((e) => e.remove()));
  await p.evaluate(() => { ZH.closeP(); ZH.showFiles(); }); await p.waitForTimeout(900);
  await p.evaluate(([l, m, s]) => { const T = (x, e) => `<div><div class="p">${x}</div>${e ? `<em>${e}</em>` : ''}</div>`;
    document.getElementById('ib').innerHTML = `<div class="phSet mq mqFiles"><h4>Photos · Shared with you</h4><div class="mqWho">${ZH.hvFace('Amy', 28)}<b>Amy</b><small>3 items · Day 41</small></div><div class="mqGrid">${T(l, '0:12')}${T(m)}${T(s, '0:06')}</div>`
      + `<div class="mqWho">${ZH.hvFace('Lena', 28)}<b>Rook, for Lena</b><small>1 video · Day 48</small></div><div class="mqGrid"><div class="q">?</div></div><div class="mqWho">${ZH.hvFace('Ben', 28)}<b>June</b><small>not yet</small></div><div class="mqGrid"><div class="q">?</div></div></div>`;
    const h = document.getElementById('it'); if (h) h.textContent = 'Photos'; }, [LAB, MEMO, STREET]); await shot('D');
  await b.close();
  require('child_process').execSync(`python3 -c "
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
ks='ABCD';ims=[Image.open('${out}/memory_'+k+'.png') for k in ks];w,h=ims[0].size
S=Image.new('RGB',(len(ks)*(w+16)+16,h+56),(245,245,245));d=ImageDraw.Draw(S)
for i,(k,im) in enumerate(zip(ks,ims)):S.paste(im,(16+i*(w+16),48));d.text((16+i*(w+16),10),k,fill=(20,20,20),font=f)
S.save('${out}/memory_sheet.png')"`); console.log('ok');
})();
