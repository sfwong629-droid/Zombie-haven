// tools/qa/dayhorde_mock.js — Features chat, 6 Dec (the daytime threat, part 2: the warned daytime horde; owner, 11:58: "Ok go"). Mockup only, nothing built.
// Over the real level 9 test town: 1A the warning as an emergency alert (the boss night's); 1B the warning from Moth FM as a notification;
// 2 the live pill grown into its card, three hours to go; 3 one hour before: everyone outside comes in; 4 14:00, the horde at the north fence
// (real zombies); 5 the card after it is beaten. Pictures: runs/ui_samples/dayhorde_<n>.png and dayhorde_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const CSS = `.fm{font-family:-apple-system,"SF Pro Text",system-ui,sans-serif}
.fmDim{position:fixed;inset:0;z-index:9990;background:rgba(0,0,0,.35);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.fmCard{position:fixed;left:10px;right:10px;bottom:96px;z-index:9999;border-radius:26px;padding:16px 16px 14px;background:rgba(30,32,38,.92);color:#fff;box-shadow:0 10px 40px rgba(0,0,0,.5)}
.fmPill{position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 40px);z-index:9999;border-radius:30px;background:#000;color:#fff;padding:14px 16px 12px;box-shadow:0 8px 30px rgba(0,0,0,.55)}
.fmPill .r{display:flex;align-items:center;gap:10px}.fmPill .r b{font-size:17px}.fmPill .r i{margin-left:auto;font-style:normal;font-size:24px;font-weight:700;color:#ff6961;font-variant-numeric:tabular-nums}
.fmPill small{display:block;color:#aeb4bd;font-size:13px;margin-top:2px}.fmBar{height:6px;border-radius:3px;background:rgba(255,255,255,.16);margin:10px 0 10px;overflow:hidden}.fmBar u{display:block;height:100%;background:#ff6961}
.fmRow{display:flex;gap:8px}.fmB{flex:1;display:flex;align-items:center;justify-content:center;height:42px;border-radius:14px;font-size:15px;font-weight:700}.fmB.go{background:#c6f24e;color:#1d2a05}.fmB.gy{background:rgba(255,255,255,.14);color:#fff}
.fmSide{position:fixed;z-index:9995;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top) + 150px);background:#ff6961;color:#2a0505;font:700 14px -apple-system,system-ui,sans-serif;padding:6px 12px;border-radius:14px;box-shadow:0 3px 10px rgba(0,0,0,.4)}
.fmBig{text-align:center;padding:6px 4px 2px}.fmBig h3{margin:8px 0 4px;font-size:22px}.fmBig p{margin:0 0 4px;font-size:15px;line-height:1.4;color:#d6d9df}.fmBig p.s{font-size:13px;color:#aeb4bd}
.fmGrid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin:12px 0 4px}.fmGrid div{background:rgba(255,255,255,.08);border-radius:14px;padding:9px 4px;text-align:center}.fmGrid b{display:block;font-size:20px}.fmGrid small{font-size:12px;color:#aeb4bd}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, expose: 'banner, ui, showEventPopup, mobZombie, closeP, OPTS, applyLook, saveOpts' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.S.z.length = 0; ZH.S.hour = 8; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); ZH.ui(); }); await p.addStyleTag({ content: CSS }); await p.waitForTimeout(800);
  const shot = (k) => p.screenshot({ path: path.join(out, `dayhorde_${k}.png`) });
  const clear = () => p.evaluate(() => { document.querySelectorAll('.fmDim,.fmCard,.fmPill,.fmSide').forEach((e) => e.remove()); const n = document.getElementById('nfBox'); if (n) n.innerHTML = ''; const m = document.getElementById('eventModal'); if (m) { m.innerHTML = ''; m.className = ''; } });
  const add = (h) => p.evaluate((h) => document.body.insertAdjacentHTML('beforeend', h), h);
  const note = async (t) => { await p.evaluate((t) => ZH.banner(t), t); await p.waitForTimeout(900); };
  // 1A the warning as an emergency alert, at 08:00
  await clear(); await p.evaluate(() => ZH.showEventPopup({ title: 'Day horde', alert: { title: 'Day horde · 14:00', line: 'About 50 zombies are coming down the north road. Daylight won\'t slow these.', sub: 'Bring everyone in by 13:00. Patch the north fence.' }, buttons: [{ label: 'Show me' }, { label: 'OK' }] })); await p.waitForTimeout(900); await shot('1a');
  // 1B the warning from Moth FM, a notification
  await clear(); await note('Moth FM · Moth: Big crowd on the north road, moving in the daylight. At your fence by two, give or take'); await shot('1b');
  // 2 the live pill as a card, 11:00
  await clear(); await p.evaluate(() => { ZH.S.hour = 11; ZH.ui(); }); await add(`<div class="fmPill fm"><div class="r"><span style="font-size:22px">🧟</span><div><b>Day horde</b><small>About 50 · from the north</small></div><i>3 h</i></div><div class="fmBar"><u style="width:50%"></u></div><div class="fmRow"><div class="fmB gy">Close</div><div class="fmB go">Show me</div></div></div>`); await shot(2);
  // 3 13:00, everyone outside comes in
  await clear(); await p.evaluate(() => { ZH.S.hour = 13; ZH.ui(); }); await note('The Haven · Lena: Everyone in. They\'re close'); await shot(3);
  // 4 14:00, the horde at the north fence
  await clear(); const at = await p.evaluate(() => { const S = ZH.S; S.hour = 14; const Z = ZH.Wd ? ZH.Wd.WALLZONE : (window.Wd && Wd.WALLZONE); const x = Math.floor((Z.x0 + Z.x1) / 2), y = Math.max(1, Z.y0 - 4);
    for (let i = 0; i < 26; i++) ZH.mobZombie([x + (i % 7) - 3, y - Math.floor(i / 7)]); try { ZH.cam.z = .85; ZH.centerOn(x, y + 3); } catch (e) {} ZH.ui(); return [x, y]; });
  await p.evaluate(() => ZH.step && ZH.step(240)); await p.waitForTimeout(1200); await note('🧟 Day horde at the north fence · 50'); await add('<div class="fmSide">▲ North · 26 here, 24 on the road</div>'); await shot(4);
  // 5 the card after it is beaten
  await clear(); await p.evaluate(() => { ZH.S.z.length = 0; ZH.S.hour = 16; ZH.ui(); }); await add(`<div class="fmDim"></div><div class="fmCard fm"><div class="fmBig"><div style="font-size:44px;line-height:1">🛡️</div><h3>Day horde beaten</h3><p>50 down by 15:40. Nobody lost.</p><div class="fmGrid"><div><b>+40</b><small>renown</small></div><div><b>+18</b><small>scrap</small></div><div><b>2</b><small>hurt</small></div></div><p class="s">They came at lunch. Nobody's offering them dessert.</p><div class="fmRow" style="margin-top:12px"><div class="fmB go">OK</div></div></div></div>`); await shot(5);
  const cap = [['1a', '1A · 08:00, the warning as an emergency alert'], ['1b', '1B · 08:00, or from Moth FM as a notification'], ['2', '2 · the live pill, tapped: 3 hours to go'], ['3', '3 · 13:00: everyone outside comes in'], ['4', '4 · 14:00: at the north fence'], ['5', '5 · beaten: renown and scrap']];
  fs.writeFileSync(path.join(out, 'dh.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:390px 390px;gap:26px 22px;padding:22px">${cap.map(([k, t]) => `<div><div style="font-size:17px;margin:0 0 8px">${t}</div><img src="dayhorde_${k}.png" width="390" style="border-radius:18px;display:block"></div>`).join('')}</div>`);
  const s = await Q.page(b, { w: 846, h: 2720 }); await s.goto(Q.BASE + '/runs/ui_samples/dh.html'); await s.waitForTimeout(800); await s.screenshot({ path: path.join(out, 'dayhorde_sheet.png') }); fs.unlinkSync(path.join(out, 'dh.html'));
  if (p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await b.close(); console.log('dayhorde_mock: done', JSON.stringify(at)); })();
