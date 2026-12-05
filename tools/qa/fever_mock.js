// tools/qa/fever_mock.js — Video chat, 5 Dec (W291, story job 3, bite fever; owner, 14:25: "Yes and do a mock up first"). Mockup only, nothing built.
// Four moments over the real town: 1 the bite (a notification, a fever sign over the person); 2 the person's card (Bite fever, day 1 of 3, what it does,
// Give a jar of pickles, Give medicine); 3 the next morning with pickles (the fever broke); 4 the third morning without (they didn't wake).
// Pictures: runs/ui_samples/fever_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const zi = (z, fills, lines, hi) => `<svg class="zi" viewBox="0 0 32 32" width="${z}" height="${z}" aria-hidden="true" style="display:inline-block;vertical-align:-6px;flex:none"><g filter="url(#zhMaskk)" transform="translate(16 16) scale(.88) translate(-16 -16)"><g>${fills}</g><g stroke-linejoin="round" stroke-linecap="round" fill="none" stroke="#22313A" stroke-width="2.1">${lines}<path d="${hi}" stroke="#FFFDF4" stroke-width="2.2"/></g></g></svg>`;
// a thermometer in the game's sticker style: a glass tube, a red bulb, the red most of the way up
const TB = 'M13 5.5a3 3 0 0 1 6 0v12.2a5.6 5.6 0 1 1-6 0z';
const fever = (z) => zi(z, `<path d="${TB}" fill="#F4F6F8"/><circle cx="16" cy="22.3" r="3.6" fill="#E5484D"/><rect x="14.6" y="9" width="2.8" height="12" rx="1.4" fill="#E5484D"/>`, `<path d="${TB}"/><path d="M21.5 8h2.5M21.5 11.5h2.5M21.5 15h2.5" stroke-width="1.6"/>`, 'M14.6 6.2v2');
const jar = (z) => `<span style="display:inline-flex">${'<svg class="zi" viewBox="0 0 32 32" width="' + z + '" height="' + z + '"></svg>'}</span>`;
const CSS = `.srPill,#lpIsl{display:none!important}.fm{font-family:-apple-system,"SF Pro Text",system-ui,sans-serif}
.fmSign{position:fixed;z-index:9998;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.95);box-shadow:0 2px 6px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center}.fmSign:after{content:'';position:absolute;bottom:-5px;left:11px;border:6px solid transparent;border-bottom:0;border-top-color:rgba(255,255,255,.95)}
.fmDim{position:fixed;inset:0;z-index:9990;background:rgba(0,0,0,.35);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.fmCard{position:fixed;left:10px;right:10px;bottom:96px;z-index:9999;border-radius:26px;padding:16px 16px 14px;background:rgba(30,32,38,.92);color:#fff;box-shadow:0 10px 40px rgba(0,0,0,.5)}
.fmH{display:flex;align-items:center;gap:12px}.fmP{width:52px;height:52px;border-radius:50%;background:#6f8f5a;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:700;flex:none;overflow:hidden}.fmP img{width:100%;height:100%;object-fit:cover}
.fmH b{font-size:19px;display:block}.fmH small{font-size:13px;color:#aeb4bd}
.fmS{margin-top:14px;border-radius:16px;background:rgba(229,72,77,.16);padding:11px 12px}.fmS .t{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:#ff8f85}.fmS .t i{margin-left:auto;font-style:normal;color:#fff;font-weight:600;font-size:14px}
.fmBar{height:6px;border-radius:3px;background:rgba(255,255,255,.16);margin:9px 0 8px;overflow:hidden}.fmBar u{display:block;height:100%;width:33%;background:#E5484D}
.fmS p{margin:0;font-size:14px;line-height:1.35;color:#e6e8ec}.fmS p+p{margin-top:4px;color:#aeb4bd;font-size:13px}
.fmB{margin-top:10px;display:flex;align-items:center;justify-content:center;gap:8px;height:48px;border-radius:14px;font-size:16px;font-weight:700}.fmB.go{background:#c6f24e;color:#1d2a05}.fmB.gy{background:rgba(255,255,255,.12);color:#fff}.fmB small{font-weight:600;opacity:.75;font-size:13px}
.fmBig{text-align:center;padding:6px 4px 2px}.fmBig h3{margin:10px 0 6px;font-size:21px}.fmBig p{margin:0 0 4px;font-size:15px;line-height:1.4;color:#d6d9df}.fmBig p.s{font-size:13px;color:#aeb4bd}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'banner, ui' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.waitForTimeout(7000); await p.addStyleTag({ content: CSS });
  const who = await p.evaluate(() => { const S = ZH.S; S.food = 22; S.tins = 14; S.pickles = 2; S.meds = 2; ZH.ui(); const s = S.sv.find((q) => /Ben/.test(q.name)) || S.sv[3]; let xy = null; try { const q = ZH3D.screenOf(s.w.x, s.w.y, 1.6); xy = [q.x * innerWidth, q.y * innerHeight]; } catch (e) {} const im = document.querySelector('.phAv img, .svPic img'); return { name: s.name.split(' ')[0], xy, W: innerWidth, H: innerHeight }; });
  const xy = who.xy && who.xy[0] > 20 && who.xy[0] < 370 && who.xy[1] > 140 && who.xy[1] < 640 ? who.xy : [250, 420];
  const clear = () => p.evaluate(() => { document.querySelectorAll('.fmSign,.fmDim,.fmCard').forEach((e) => e.remove()); const n = document.getElementById('nfBox'); if (n) n.innerHTML = ''; });
  const sign = () => p.evaluate(([x, y, h]) => document.body.insertAdjacentHTML('beforeend', `<div class="fmSign" style="left:${x - 17}px;top:${y - 46}px">${h}</div>`), [xy[0], xy[1], fever(26)]);
  const note = async (t) => { await p.evaluate((t) => ZH.banner(t), t); await p.waitForTimeout(900); };
  const card = (h) => p.evaluate((h) => document.body.insertAdjacentHTML('beforeend', `<div class="fmDim"></div><div class="fmCard fm">${h}</div>`), h);
  const head = `<div class="fmH"><div class="fmP">${who.name[0]}</div><div><b>${who.name}</b><small>Farmer · bitten last night</small></div></div>`;
  const shot = (k) => p.screenshot({ path: path.join(out, `fever_${k}.png`) });
  // 1 the bite
  await clear(); await sign(); await note(`The Haven · Amy: ${who.name} has bite fever. Three days`); await shot(1);
  // 2 the person's card
  await clear(); await sign(); await card(`${head}<div class="fmS"><div class="t">${fever(24)} Bite fever<i>Day 1 of 3</i></div><div class="fmBar"><u></u></div><p>In bed. Can't work or fight.</p><p>Without help, 1 in 3 don't wake on the third morning.</p></div><div class="fmB go">Give a jar of pickles <small>· you have 2</small></div><div class="fmB gy">Give medicine <small>· 1 in 6 instead · you have 2</small></div>`); await shot(2);
  // 3 the next morning, with pickles
  await clear(); await note(`The Haven · ${who.name}: I feel fine. Starving, though`); await card(`<div class="fmBig"><div style="font-size:44px;line-height:1">☀️</div><h3>The fever broke</h3><p>${who.name} is up and back at work.</p><p class="s">One jar of pickles used. You have 1.</p></div><div class="fmB go">OK</div>`); await shot(3);
  // 4 the third morning, without
  await clear(); await card(`<div class="fmBig"><div style="display:flex;justify-content:center">${fever(46)}</div><h3>${who.name} didn't wake</h3><p>Bite fever, the third morning.</p><p class="s">A jar of pickles would have broken it overnight. Greenwater sells them.</p></div><div class="fmB gy">See to the body</div>`); await shot(4);
  fs.writeFileSync(path.join(out, 'fv.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:390px 390px;gap:26px 22px;padding:22px">${[['1 · The bite: a notification, and a fever sign over them in town', 1], ['2 · Tap them: what it is, what it does, what you can do', 2], ['3 · Next morning, if you gave pickles', 3], ['4 · The third morning, if you gave nothing (1 in 3)', 4]].map((x) => `<div><div style="font-size:18px;font-weight:700;margin:0 0 10px;min-height:44px">${x[0]}</div><img src="fever_${x[1]}.png" style="width:390px;border-radius:18px;display:block"></div>`).join('')}</div></body>`);
  const s = await Q.page(b, { w: 846, h: 1890, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/fv.html'); await s.waitForTimeout(500); await s.screenshot({ path: path.join(out, 'fever_sheet.png') }); fs.unlinkSync(path.join(out, 'fv.html')); for (const k of [1, 2, 3, 4]) fs.unlinkSync(path.join(out, `fever_${k}.png`));
  await b.close(); console.log('fever_mock: done', JSON.stringify(who)); })();
