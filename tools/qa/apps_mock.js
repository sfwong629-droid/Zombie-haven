// tools/qa/apps_mock.js — UI chat, 29 Nov (W280 step 5, apps arrive; owner: "Yes and next"). Mockup only. A new town's dock starts with Build
// only; People, Town, Explore and More come at their step (People when Lena asks for a job, Town when the fence is up, More with the first goal,
// Explore the first morning). A empty places in the dock, an app installs with a ring filling and a notification; B only the apps you have,
// a new one drops in; C every app shown, the ones not yet here greyed with a lock, a tap says when; D the app comes in the chat, Install puts it in.
// Pictures: runs/ui_samples/apps_<A..D><1|2>.png, apps_sheet.png.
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
const CSS4 = `.ap{position:fixed;z-index:9993;font-family:-apple-system,"SF Pro Text",system-ui,sans-serif;color:#fff}
.apBan{left:8px;right:8px;top:34px;display:flex;gap:10px;align-items:center;border-radius:20px;padding:11px 13px;background:rgba(30,30,34,.82);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px)}.apBan .a{display:flex;justify-content:space-between;font-size:12.5px;color:rgba(255,255,255,.6)}.apBan b{font-size:15px}.apBan .t{flex:1}
.apProg{position:absolute;inset:-4px;border-radius:16px}
.apTip{padding:9px 12px;border-radius:12px;background:rgba(30,30,34,.9);font-size:13.5px;font-weight:600;max-width:220px}
.apCard{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:16px;background:rgba(50,52,60,.95);width:230px}.apCard b{display:block;font-size:15px}.apCard small{display:block;font-size:12px;opacity:.65}.apCard .bt{margin-left:auto;background:#2f7cf6;border-radius:14px;padding:6px 12px;font-size:13px;font-weight:700}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'closeP, appTile' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.waitForTimeout(4500); await p.addStyleTag({ content: CSS + CSS4 + '#nfBox,#lpIsl,#srPill,#hvHead{display:none!important}' });
  const put = (h) => p.evaluate((x) => document.body.insertAdjacentHTML('beforeend', x), h);
  const dock = (mode) => p.evaluate((m) => { const B = { mExp: 'explore', mSurv: 'people', mTown: 'town', mGuide: 'more', mBuild: 'build' };
    for (const [id, k] of Object.entries(B)) { const e = document.getElementById(id), d = e.querySelector('.dkI'); e.style.cssText = ''; if (d) d.style.cssText = ''; const st = m[k]; if (!st) continue;
      if (st === 'hide') e.style.display = 'none'; else if (st === 'ghost') { e.style.opacity = '.28'; e.style.filter = 'grayscale(1)'; } else if (st === 'lock' && d) { d.style.filter = 'grayscale(1) brightness(.75)'; d.style.opacity = '.55'; } } }, mode);
  const wipe = async () => { await p.evaluate(() => document.querySelectorAll('.ap,.gcRing').forEach((e) => e.remove())); await dock({}); };
  const shot = async (k) => { await p.waitForTimeout(350); await p.screenshot({ path: path.join(out, `apps_${k}.png`) }); await wipe(); };
  const rect = (id) => p.evaluate((i) => { const e = document.getElementById(i); const r = (e.querySelector('.dkI') || e).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, id);
  const ban = (k, title, line) => p.evaluate(([k, t, l]) => document.body.insertAdjacentHTML('beforeend', `<div class="ap apBan"><span style="width:38px;height:38px;border-radius:9px;overflow:hidden;position:relative;flex:none">${ZH.appTile(k, 38)}</span><span class="t"><span class="a"><span>APP STORE · NEW</span><span>now</span></span><b>${t}</b><div style="font-size:14px">${l}</div></span></div>`), [k, title, line]);
  // A: empty places in the dock; an app installs with a ring filling, then a notification
  await dock({ explore: 'ghost', people: 'ghost', town: 'ghost', more: 'ghost' });
  const holes = (ids) => p.evaluate((L) => L.forEach((i) => { const e = document.getElementById(i), d = e.querySelector('.dkI'); if (d) { d.style.visibility = 'hidden'; } e.style.opacity = '1'; e.style.filter = 'none'; const r = (d || e).getBoundingClientRect(); document.body.insertAdjacentHTML('beforeend', `<div class="ap" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:12px;border:2px dashed rgba(255,255,255,.35)"></div>`); e.querySelectorAll('span,b').forEach(() => 0); }), ids);
  await holes(['mExp', 'mSurv', 'mTown', 'mGuide']); await shot('A1');
  await dock({}); await holes(['mExp', 'mTown', 'mGuide']);
  { const r = await rect('mSurv'); await p.evaluate(() => { const e = document.getElementById('mSurv').querySelector('.dkI'); e.style.filter = 'brightness(.55)'; });
    await put(`<svg class="ap" style="left:${r.x - 4}px;top:${r.y - 4}px" width="${r.w + 8}" height="${r.h + 8}" viewBox="0 0 58 58"><circle cx="29" cy="29" r="16" fill="rgba(0,0,0,.45)"/><circle cx="29" cy="29" r="13" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="4"/><circle cx="29" cy="29" r="13" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="82" stroke-dashoffset="30" transform="rotate(-90 29 29)"/></svg>`);
    await ban('people', 'People installed', 'Lena needs a job. Tap People.'); }
  await shot('A2');
  // B: only the apps you have, centred; a new one drops in with a bounce
  await dock({ explore: 'hide', people: 'hide', town: 'hide', more: 'hide' }); await shot('B1');
  await dock({ explore: 'hide', town: 'hide', more: 'hide' });
  { const r = await rect('mSurv'); await put(`<div class="ap" style="left:${r.x + r.w / 2 - 6}px;top:${r.y - 36}px;font-size:22px">✦</div><div class="ap apTip" style="left:${Math.max(8, r.x - 60)}px;top:${r.y - 86}px">New: People</div>`); }
  await shot('B2');
  // C: every app shown, the ones not yet here greyed with a lock; a tap says when it comes
  await dock({ explore: 'lock', people: 'lock', town: 'lock', more: 'lock' });
  for (const id of ['mExp', 'mSurv', 'mTown', 'mGuide']) { const r = await rect(id); await put(`<div class="ap" style="left:${r.x + r.w - 14}px;top:${r.y - 6}px;width:20px;height:20px;border-radius:50%;background:#2a2a2e;display:grid;place-items:center"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="#fff" stroke-width="2.6"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></div>`); }
  await shot('C1');
  await dock({ explore: 'lock', people: 'lock', town: 'lock', more: 'lock' });
  { const r = await rect('mTown'); await put(`<div class="ap apTip" style="left:${Math.max(8, r.x - 90)}px;top:${r.y - 70}px">Town comes when the fence is up.</div>`); }
  await shot('C2');
  // D: the app comes in the chat: Lena sends People, Install puts it in the dock
  await dock({ explore: 'hide', people: 'hide', town: 'hide', more: 'hide' });
  await put(`<div class="ap" style="left:0;right:0;bottom:0;top:46px;border-radius:24px 24px 0 0;background:rgba(18,18,22,.93);-webkit-backdrop-filter:blur(26px);backdrop-filter:blur(26px);padding:12px"><div style="text-align:center;font-weight:700">The Haven</div><div class="im" style="margin-top:14px"><div class="imWho">Lena</div><div class="imRow">${face('Lena', P.Lena, 30)}<div class="imBub">i need a job.</div></div><div class="imRow" style="margin-top:6px"><span style="width:30px"></span><div class="apCard"><span style="width:40px;height:40px;border-radius:10px;overflow:hidden;position:relative;flex:none" id="apI"></span><span><b>People</b><small>who does what</small></span><span class="bt">Install</span></div></div></div></div>`);
  await p.evaluate(() => { document.getElementById('apI').innerHTML = ZH.appTile('people', 40); });
  await shot('D1');
  await dock({ explore: 'hide', town: 'hide', more: 'hide' });
  { const r = await rect('mSurv'); await put(`<div class="gcRing" style="left:${r.x - 6}px;top:${r.y - 6}px;width:${r.w + 12}px;height:${r.h + 12}px;position:fixed;z-index:9992;border-radius:16px;border:3px solid #c8f04a;box-shadow:0 0 0 6px rgba(200,240,74,.3),0 0 0 2000px rgba(8,10,6,.5)"></div><div class="ap apTip" style="left:${Math.max(8, r.x - 40)}px;top:${r.y - 64}px;z-index:9994">Installed. Tap People.</div>`); }
  await shot('D2');
  await b.close(); console.log('ok');
})();
