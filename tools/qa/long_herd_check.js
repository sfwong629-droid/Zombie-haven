// The Long Herd test (25 Dec): node tools/qa/long_herd_check.js [play|idle|half|nofence] [outDir] [WxH]
//   play: taps every pin as a careful player would, and must win; idle: taps nothing, the herd must turn and the town must still stand;
//   half: answers every other sound late; nofence: hushes everything and never goes to the fence (the night must still end). Prints what happened; fails on a page error, a pin under 44 px or off screen, or the wrong ending.
const Q = require('./lib.js'), fs = require('fs');
const MODE = process.argv[2] || 'play', OUT = process.argv[3] || '/tmp/lh', [W, H] = (process.argv[4] || '390x844').split('x').map(Number);
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await Q.launch(), p = await Q.page(b, { w: W, h: H, dsf: 1 }), errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.ZH_HERD = true; }); await p.setViewportSize({ width: W, height: H }); await p.goto(Q.BASE + '/index.html?3d=1');
  await p.waitForFunction(() => window.ZH && ZH.lh && ZH.lh(), null, { timeout: 90000 }); await p.waitForTimeout(1200);
  const shot = (n) => p.screenshot({ path: `${OUT}/${MODE}-${W}-${n}.png` }); await shot('0start'); await p.click('#lh .card .go'); await p.waitForTimeout(400); await shot('1eve');
  /* the sim is stepped by hand (ZH.step), a second of the game between looks, so a slow computer plays the same night as a phone; it stops for pictures */
  await p.evaluate((MODE) => { const T = window.__T = { log: [], snaps: {}, seen: new Map(), free: [], last: '' }; ZH.lh().pause = true;
    window.__go = () => { for (let n = 0; n < 400; n++) { const L = ZH.lh(); if (!L || L.ph === 'end' || L.ph === 'fight') return null; ZH.step(60);
      if (L.ph !== T.last) { T.log.push(L.ph + ' @' + ZH.lhH().toFixed(2) + ' left ' + L.tasks.filter((t) => !t.ok).length); T.last = L.ph; }
      const at = L.z.filter((z) => z.st === 'bang').length;
      const pic = !T.snaps.e && L.ph === 'eve' && ZH.S.hour >= 20 ? 'e' : !T.snaps.n && L.ev.some((e) => e.heard > 200) && L.z.length > 70 ? 'n' : !T.snaps.f && at >= 3 ? 'f' : !T.snaps.c && L.cars.some((c) => c.used && c.t - ZHG.tick() < 260) ? 'c' : !T.snaps.d && L.ph === 'dawn' ? 'd' : null;
      if (pic) { T.snaps[pic] = 1; return pic; }
      if (L.ph === 'eve') T.log[1] = 'last of the evening left ' + L.tasks.filter((t) => !t.ok).length + ' @' + ZH.lhH().toFixed(2);
      if (L.ph === 'night') { const can = ZH.lhPins().some((q) => q.btn[0][1] !== 'wait' && q.key[0] !== 'c'); T.night = (T.night || 0) + 1; if (can) { T.quiet = 0; T.busy = (T.busy || 0) + 1; } else T.gap = Math.max(T.gap || 0, T.quiet = (T.quiet || 0) + 1); }
      if (MODE === 'idle') continue;
      const all = L.z.filter((z) => z.st === 'bang' || z.st === 'out').length;
      for (const q of ZH.lhPins()) { const k = q.key[0]; if (q.btn[0][1] === 'wait') continue;
        if (k === 'e') { const e = L.ev.find((x) => 'e' + x.key === q.key); if (!e || e.heard < 90) continue; if (MODE === 'half') { if (e.skip == null) e.skip = (T.k = (T.k || 0) + 1) % 2; if (e.skip) continue; } }
        if (MODE === 'nofence' && 'zc'.includes(k)) continue; if (k === 'c' && all < 5) continue; q.btn[0][2](); } } return 'more'; }; }, MODE);
  const bad = new Set();
  for (let i = 0; i < 40; i++) { const r = await p.evaluate(() => __go()); if (r === null) break; if (r === 'more') continue; await p.waitForTimeout(700); await shot(r);
    if (r === 'n') console.log('frame', JSON.stringify(await p.evaluate(() => { const R = ZH3D.renderer, r0 = R.render, now = () => performance.now(), out = {}; const m = (k) => { const a = []; for (let i = 0; i < 24; i++) { ZHG.lhZs().forEach((z) => { z.w = { ...z.w, x: z.w.x + .004 }; }); const t = now(); ZH3D.frame(); a.push(now() - t); } a.sort((x, y) => x - y); out[k] = +a[12].toFixed(1); }; R.render = () => {}; m('js_ms_with_herd'); const z = ZH.lh().z, keep = z.splice(0); m('js_ms_without'); z.push(...keep); R.render = r0; out.herd = keep.length; return out; })));
    for (const t of await p.evaluate(() => [...document.querySelectorAll('#lh button')].map((el) => { const r = el.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5 ? 'small: ' + el.textContent : r.left < 0 || r.right > innerWidth + 1 || r.top < 0 || r.bottom > innerHeight + 1 ? 'off screen: ' + el.textContent : ''; }).filter(Boolean))) bad.add(t); }
  await p.waitForTimeout(700); await shot('end');
  const r = await p.evaluate(() => { const L = ZH.lh(); return { end: L.ph + ' ' + L.card, h: ZH.lhH().toFixed(2), walked: L.n, hushed: L.hushed, missed: L.missed, left_the_road: L.stray, downed: L.downed, alarms: L.alarms || 0, undone: L.tasks.filter((t) => !t.ok).map((t) => t.k), night_s: __T.night, with_something_to_tap_s: __T.busy, longest_quiet_s: __T.gap, log: __T.log }; });
  if (r.end.startsWith('fight')) { r.fight = await p.evaluate(() => { const up0 = ZH.S.sv.filter((s) => s.hp > 0).length; let n = 0; while (ZH.lh() && ZH.lh().ph === 'fight' && n++ < 300) ZH.step(60); return { seconds: n, up0, up: ZH.S.sv.filter((s) => s.hp > 0).length, people: ZH.S.sv.length, end: ZH.lh() && ZH.lh().card, inTown: ZH.S.z.filter((z) => z.hp > 0).length }; }); await p.waitForTimeout(600); await shot('lost'); }
  const want = MODE === 'play' ? r.end === 'end won' : MODE === 'idle' ? r.end.startsWith('fight') && r.fight.up > 0 : MODE === 'nofence' ? r.end !== 'night null' : true;
  console.log(MODE, JSON.stringify(r)); console.log('pins', [...bad], 'errors', errs.slice(0, 4)); await b.close(); const ok = want && !errs.length && !bad.size; console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1);
})().catch((e) => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
