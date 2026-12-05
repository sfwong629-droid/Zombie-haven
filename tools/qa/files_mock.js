// tools/qa/files_mock.js — UI chat, 5 Dec (W282, story job 19: the Files app; owner: "Start it"). Mockup only, over the real game.
// The app's front, four ways: A a list like the phone's Files "Browse"; B folder icons in a grid; C Recents first, Browse behind a tab;
// D the story's own folders with how far each is found. Then three inside pages, the same for any front: E a thread's folder
// ("The Dawsons · 2 of 6"); F the Timeline; G What you decided. Pictures: runs/ui_samples/files_<A..G>.png, files_sheet_1.png (A-D), files_sheet_2.png (E-G).
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const F = (c, w = 44) => `<svg viewBox="0 0 48 40" width="${w}" height="${Math.round(w * .83)}"><path d="M3 7a4 4 0 0 1 4-4h11l4 5h19a4 4 0 0 1 4 4v21a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="${c}"/><path d="M3 13h42v20a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="${c}" opacity=".78"/></svg>`;
const SG = { pap: ['#4f8ff7', '<path d="M7 4h7l4 4v12H7z M14 4v4h4" fill="none" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.5 12h6M9.5 15h6" stroke="#fff" stroke-width="1.4"/>'],
  drv: ['#5b6170', '<rect x="5" y="9" width="10" height="7" rx="1.6" fill="none" stroke="#fff" stroke-width="1.7"/><rect x="15" y="10.5" width="4" height="4" fill="#fff"/>'],
  phn: ['#e0533e', '<rect x="8" y="4" width="8" height="16" rx="2" fill="none" stroke="#fff" stroke-width="1.7"/><path d="M10 9l4 3-3 2 3 3" stroke="#fff" stroke-width="1.2" fill="none"/>'],
  pho: ['#f0a43a', '<rect x="4.5" y="6.5" width="15" height="11" rx="2" fill="none" stroke="#fff" stroke-width="1.7"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="#fff" stroke-width="1.5"/>'],
  tl: ['#8b6cd8', '<path d="M6 6v12M6 8h8M6 12h11M6 16h6" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="6" cy="8" r="1.4" fill="#fff"/><circle cx="6" cy="12" r="1.4" fill="#fff"/><circle cx="6" cy="16" r="1.4" fill="#fff"/>'],
  dec: ['#36a36b', '<path d="M12 4v5M12 9l-6 5M12 9l6 5" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/><circle cx="6" cy="16" r="2" fill="#fff"/><circle cx="18" cy="16" r="2" fill="#fff"/>'] };
const sq = (k, px = 30) => `<span class="fsq" style="width:${px}px;height:${px}px;background:${SG[k][0]}"><svg viewBox="0 0 24 24" width="${px * .72}" height="${px * .72}">${SG[k][1]}</svg></span>`;
const ROWS = [['pap', 'Papers', '9 of 72 · 3 folders started', 2], ['drv', 'Drives', '1 drive · 1 video', 0], ['phn', 'Phones', 'none found yet', 0], ['pho', 'Photos', '6 · from the four', 1], ['tl', 'Timeline', '11 of 37 rows', 0], ['dec', 'What you decided', '2 answers', 0]];
const CSS = `.fF{font-family:-apple-system,system-ui,sans-serif;color:#fff}.fsq{display:inline-grid;place-items:center;border-radius:8px;flex:none}
.fSec{font:700 13px -apple-system,system-ui,sans-serif;color:rgba(255,255,255,.55);text-transform:uppercase;letter-spacing:.4px;margin:14px 6px 6px}
.fGrp{background:rgba(255,255,255,.08);border-radius:14px;overflow:hidden}
.fRow{display:flex;align-items:center;gap:12px;min-height:52px;padding:6px 12px}.fRow+.fRow{border-top:1px solid rgba(255,255,255,.08)}
.fRow .x{flex:1;min-width:0}.fRow b{display:block;font-size:16px;font-weight:600}.fRow small{display:block;font-size:13px;color:rgba(255,255,255,.55);margin-top:1px}
.fRow .chev{color:rgba(255,255,255,.35);font-size:20px}.fNew{background:#ff3b30;color:#fff;font:700 12px -apple-system,system-ui;border-radius:10px;padding:1px 7px;margin-right:4px}
.fSearch{display:flex;align-items:center;gap:8px;height:38px;border-radius:11px;background:rgba(255,255,255,.1);padding:0 11px;color:rgba(255,255,255,.45);font-size:16px;margin:2px 2px 4px}
.fGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px 8px;margin-top:10px}.fGi{text-align:center;position:relative}.fGi b{display:block;font:600 13.5px -apple-system,system-ui;margin-top:4px}.fGi small{display:block;font-size:12px;color:rgba(255,255,255,.5)}
.fGi .fNew{position:absolute;top:-4px;right:18px}
.fSeg{display:flex;background:rgba(255,255,255,.1);border-radius:10px;padding:2px;margin:2px 2px 10px}.fSeg span{flex:1;text-align:center;padding:7px;border-radius:8px;font:600 14px -apple-system,system-ui}.fSeg span.on{background:rgba(255,255,255,.24)}
.fRec{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.fRc{text-align:center}.fRc .pg{height:118px;border-radius:8px;background:#f4efe1;position:relative;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.fRc .pg:after{content:'';position:absolute;left:10px;right:10px;top:16px;height:60px;background:repeating-linear-gradient(#a69e8f 0 2px,transparent 2px 8px)}
.fRc .pg.ph{background:linear-gradient(160deg,#a0794f,#4a3423)}.fRc .pg.ph:after{display:none}.fRc .pg.dv{background:#2a2c33;display:grid;place-items:center}.fRc .pg.dv:after{display:none}
.fRc b{display:block;font:600 12.5px -apple-system,system-ui;margin-top:5px;line-height:1.2}.fRc small{font-size:11.5px;color:rgba(255,255,255,.5)}
.fBar{height:5px;border-radius:3px;background:rgba(255,255,255,.12);margin-top:5px;overflow:hidden}.fBar i{display:block;height:100%;background:#8fb8ff;border-radius:3px}
.fTh{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:6px}.fTh .c{text-align:center}.fTh .pg{height:128px;border-radius:6px;background:#f4efe1;position:relative;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,.4);color:#2c2a26;font:700 9px Georgia;padding:7px 6px;text-align:left}
.fTh .pg i{display:block;font-style:normal;font-weight:400;font-size:8.5px;line-height:1.5;opacity:.75}.fTh .pg.no{background:rgba(255,255,255,.06);border:1.5px dashed rgba(255,255,255,.2);box-shadow:none;display:grid;place-items:center;color:rgba(255,255,255,.35);font:700 26px -apple-system,system-ui}
.fTh b{display:block;font:600 12.5px -apple-system,system-ui;margin-top:5px;line-height:1.2}.fTh small{font-size:11.5px;color:rgba(255,255,255,.5);line-height:1.2;display:block}
.fTl{position:relative;margin:6px 0 0 8px;padding-left:20px;border-left:2px solid rgba(255,255,255,.15)}.fTr{position:relative;padding:6px 0 10px}.fTr:before{content:'';position:absolute;left:-26px;top:10px;width:10px;height:10px;border-radius:50%;background:#8b6cd8;border:2px solid #1d1d22}
.fTr.no:before{background:#3a3a42}.fTr .y{font:700 12px -apple-system,system-ui;color:#b9a3ff}.fTr.no .y{color:rgba(255,255,255,.35)}.fTr b{display:block;font:600 15px -apple-system,system-ui;margin-top:1px}.fTr small{display:block;font-size:12.5px;color:rgba(255,255,255,.5);margin-top:1px}
.fTr.no b{color:rgba(255,255,255,.35);font-weight:500}.fTr .lie{display:inline-block;margin-left:6px;background:#ffd60a;color:#2a2000;font:800 10.5px -apple-system,system-ui;border-radius:5px;padding:0 5px;vertical-align:1px}
.fDc{background:rgba(255,255,255,.08);border-radius:14px;padding:12px 13px;margin-bottom:10px}.fDc .h{display:flex;gap:10px;align-items:center}.fDc .h b{font:700 16px -apple-system,system-ui}.fDc .h small{display:block;font-size:12.5px;color:rgba(255,255,255,.5)}
.fDc .ans{margin:10px 0 6px;background:#0a84ff;color:#fff;border-radius:16px 16px 4px 16px;padding:8px 12px;font:600 14.5px -apple-system,system-ui;display:inline-block}
.fDc .g{font:600 13px -apple-system,system-ui;color:#6fdc8c;margin-top:4px}.fDc .l{font:600 13px -apple-system,system-ui;color:#ff7b6b;margin-top:2px}.fDc .n{font:500 13px -apple-system,system-ui;color:#8fb8ff;margin-top:6px;border-top:1px solid rgba(255,255,255,.08);padding-top:7px}
.fDc .n.wait{color:rgba(255,255,255,.45)}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'closeP, pplFace' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.addStyleTag({ content: CSS + '#nfBox,#lpIsl,#srPill,#hvHead{display:none!important}' }); await p.waitForTimeout(600);
  const page = async (k, title, html) => { await p.evaluate(({ title, html }) => { document.getElementById('infoPanel').classList.add('show'); const it = document.getElementById('it'); it.textContent = title; if (title.length > 16) { it.style.setProperty('font-size', '24px', 'important'); it.style.setProperty('white-space', 'normal', 'important'); it.style.setProperty('overflow', 'visible', 'important'); } document.getElementById('ib').innerHTML = `<div class="fF" style="padding:2px 4px 30px">${html}</div>`; document.getElementById('ib').scrollTop = 0; }, { title, html }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, `files_${k}.png`) }); };
  const row = ([k, n, s, nw]) => `<div class="fRow">${sq(k)}<span class="x"><b>${n}</b><small>${s}</small></span>${nw ? `<span class="fNew">${nw}</span>` : ''}<span class="chev">›</span></div>`;
  const search = `<div class="fSearch">⌕ Search</div>`;
  await page('A', 'Files', `${search}<div class="fSec">Found</div><div class="fGrp">${ROWS.slice(0, 4).map(row).join('')}</div><div class="fSec">Your story</div><div class="fGrp">${ROWS.slice(4).map(row).join('')}</div>`);
  const fc = { pap: '#4f8ff7', drv: '#6b7180', phn: '#e0533e', pho: '#f0a43a', tl: '#8b6cd8', dec: '#36a36b' };
  await page('B', 'Files', `${search}<div class="fGrid">${ROWS.map(([k, n, s, nw]) => `<div class="fGi">${nw ? `<span class="fNew">${nw}</span>` : ''}${F(fc[k], 74)}<b>${n}</b><small>${s.split(' · ')[0]}</small></div>`).join('')}</div>`);
  const rec = (cls, inner, n, s) => `<div class="fRc"><div class="pg ${cls}">${inner || ''}</div><b>${n}</b><small>${s}</small></div>`;
  await page('C', 'Files', `<div class="fSeg"><span class="on">Recents</span><span>Browse</span></div>${search}<div class="fSec">New</div><div class="fRec">${rec('', '', 'School letter', 'The Dawsons · 2 of 6')}${rec('', '', 'Delivery sheet', 'Route 9 · 1 of 6')}${rec('dv', F('#6b7180', 40), 'HELIX · STAFF ONLY', 'Drive · 1 video')}</div><div class="fSec">Earlier</div><div class="fRec">${rec('ph', '', 'The label', 'Photo · Amy · Day 2')}${rec('', '', 'Fridge list', 'The Dawsons · 1 of 6')}${rec('ph', '', 'The heap', 'Photo · Lena · Day 5')}</div>`);
  const th = (n, f, t, nw) => `<div class="fRow"><span>${F('#4f8ff7', 34)}</span><span class="x"><b>${n}</b><small>${f} of ${t} found</small><div class="fBar"><i style="width:${Math.round(100 * f / t)}%"></i></div></span>${nw ? `<span class="fNew">${nw}</span>` : ''}<span class="chev">›</span></div>`;
  await page('D', 'Files', `${search}<div class="fSec">Papers · 9 of 72</div><div class="fGrp">${th('The Dawsons', 2, 6, 1)}${th('Route 9', 3, 6)}${th("Greenwater's parish book", 1, 6)}<div class="fRow" style="color:rgba(255,255,255,.4)"><span>${F('#3a3d46', 34)}</span><span class="x"><b style="color:rgba(255,255,255,.4)">9 more folders</b><small>not found yet</small></span></div></div><div class="fSec">More</div><div class="fGrp">${ROWS.slice(1).map(row).join('')}</div>`);
  const pg = (h, l) => `<div class="pg">${h}<i>${l}</i></div>`;
  await page('E', 'The Dawsons', `<div style="font:600 14px -apple-system,system-ui;color:rgba(255,255,255,.55);margin:0 6px 8px">2 of 6 found · Papers</div><div class="fTh">
    <div class="c">${pg('THIS WEEK', 'Milk x2<br>Eggs<br>Bread<br>Coffee!!!<br>Dog food<br>Dad\'s pills<br><s>Beans</s> NO MORE…')}<b>A shopping list</b><small>A house · Day 4</small></div>
    <div class="c">${pg('VALLEY ELEMENTARY', 'Dear parents,<br>Picture day is the 14th…<br>Good news! From Monday, school lunch is free…')}<b>A letter from school</b><small>A schoolbag · Day 9</small></div>
    ${[3, 4, 5, 6].map((n) => `<div class="c"><div class="pg no">?</div><b style="color:rgba(255,255,255,.4)">Paper ${n}</b><small>not found yet</small></div>`).join('')}</div>`);
  const tr = (y, t, s, no, lie) => `<div class="fTr ${no ? 'no' : ''}"><div class="y">${y}</div><b>${no ? '…' : t}${lie ? '<span class="lie">?</span>' : ''}</b><small>${no ? 'not found yet' : s}</small></div>`;
  await page('F', 'Timeline', `<div style="font:600 14px -apple-system,system-ui;color:rgba(255,255,255,.55);margin:0 6px 4px">11 of 37 · fills in as you find things</div><div class="fTl">
    ${tr('Year −11', 'Marcus starts driving Route 9', 'Route 9 · paper 1')}${tr('Year −10', 'Freshlock goes into the tins. "Stays fresh for ever."', 'The tin\'s label · Day 2')}${tr('Year −10', '', '', 1)}${tr('Year −10', 'The Taste Team is set up', 'The badge · Day 12')}${tr('Year −9', '', '', 1)}${tr('Year −7', 'Forever Fresh in every shop in the valley', 'Route 9 · paper 2', 0, 1)}${tr('Year −7', 'Greenwater sends the free samples back', 'Parish book · paper 1')}${tr('Year −4', '', '', 1)}${tr('Year −2', '', '', 1)}</div>`);
  const dc = (k, who, when, ans, g, l, n, wait) => `<div class="fDc"><div class="h">${sq(k, 34)}<span><b>${who}</b><small>${when}</small></span></div><div class="ans">${ans}</div><div class="g">+ ${g}</div><div class="l">− ${l}</div><div class="n ${wait ? 'wait' : ''}">${n}</div></div>`;
  await page('G', 'What you decided', `<div style="font:600 14px -apple-system,system-ui;color:rgba(255,255,255,.55);margin:0 6px 10px">2 answers · newest first</div>
    ${dc('dec', "Dr. Voss's blood sample", 'Day 14 · Level 4 · in his thread', 'Give a sample', '120 parts, Helix warm', 'Amy won\'t talk to you for a day', 'What happened: Amy, next morning: "you gave him what he wanted."')}
    ${dc('dec', 'The toll', 'Day 6 · Level 3 · the Toll Kings', 'Pay the toll', 'No raids for 4 days', '40 scrap', 'What it leads to: not yet. Some answers matter later.', 1)}`);
  await b.close();
  require('child_process').execSync(`python3 -c "
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
for name,ks in [('files_sheet_1','ABCD'),('files_sheet_2','EFG')]:
  ims=[Image.open('${out}/files_'+k+'.png') for k in ks];w,h=ims[0].size
  S=Image.new('RGB',(len(ks)*(w+16)+16,h+56),(245,245,245));d=ImageDraw.Draw(S)
  for i,(k,im) in enumerate(zip(ks,ims)):S.paste(im,(16+i*(w+16),48));d.text((16+i*(w+16),10),k,fill=(20,20,20),font=f)
  S.save('${out}/'+name+'.png')"`); console.log('ok');
})();
