// tools/qa/lesson_smooth_check.js — 2 Jan (Sik Fai: "when I try to build stuff, and everyone freezes, and I'm tapping on the ground. It seems like the map is lagging").
// A building lesson stops the clock on purpose, but the town is in plain view and is tapped and dragged: it is drawn at the full rate (it was 5 pictures a second).
// Behind a menu, or in a pause nobody touches, it stays at 5 (3D.348: the phone gets hot). The screen's clock is driven by hand, so a slow machine counts the same.
// Usage: node tools/qa/lesson_smooth_check.js      (ZH_NOSERVER=1 works; ZH_OVERRIDE="js/game.js=old.js" shows the old rate)
const Q = require('./lib'); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '  ok ' : '  FAIL ') + m); };
(async () => { const b = await Q.launch(), p = await Q.page(b, { look: '', expose: 'OPTS, lesOn, menuPaused, tutTick, hvFlush, startTool, showBuild, closeP, lesStop, endBuildMode, updatePreview' });
  await Q.newGame(p); await p.evaluate(() => ZH.hvFlush()); await Q.clearCards(p);
  await p.evaluate(() => { const V = window.__V = { q: [], t: performance.now(), n: 0 }; window.requestAnimationFrame = (cb) => V.q.push(cb); performance.now = () => V.t; ZH3D.frame = () => { V.n++; };   /* only counted: nothing is drawn */
    window.__sec = (each) => { const n0 = V.n, k0 = ZHG.tick(); for (let i = 0; i < 60; i++) { V.t += 1000 / 60; if (each) each(i); const q = V.q; V.q = []; for (const cb of q) cb(V.t); } return { draws: V.n - n0, ticks: ZHG.tick() - k0 }; };
    window.__drag = (i) => { const c = document.getElementById('game'), f = (ty, x) => c.dispatchEvent(new PointerEvent(ty, { pointerId: 1, isPrimary: true, clientX: x, clientY: 420, bubbles: true })); c.setPointerCapture = () => {}; if (i === 0) f('pointerdown', 150); else f('pointermove', 150 + i); if (i === 59) f('pointerup', 209); }; });
  await p.evaluate(() => { ZH.OPTS.tips = false; ZH.S.z.length = 0; });
  for (let i = 0; i < 6 && await p.evaluate(() => { const r = __sec(); return !r.ticks; }); i++) { await p.waitForTimeout(500); await p.evaluate(() => { const b = [...document.querySelectorAll('#eventModal .evBox button')].pop(); if (b) b.click(); }); }   /* a card that came in with the new town */
  let r = await p.evaluate(() => __sec()); ok(r.draws >= 25 && r.ticks >= 50, 'ordinary play: 30 pictures a second, the clock runs ' + JSON.stringify(r) + (r.ticks ? '' : await p.evaluate(() => ' held by: ' + [...document.querySelectorAll('#eventModal .evBox, #infoPanel.show, #lkBox, #lesCard, #ccBox')].map((e) => (e.id || 'card') + ' ' + e.textContent.slice(0, 60)).join(' / '))));
  await p.evaluate(() => { window.ZH_LES = 1; ZH.S.introOff = false; ZH.S.hvOff = 0; ZH.tutTick(); ZH.hvFlush(); }); await p.waitForTimeout(900); await Q.clearCards(p); await p.waitForTimeout(600);
  ok(await p.evaluate(() => ZH.lesOn() && ZH.menuPaused()), 'the lesson is on and holds the clock');
  await p.evaluate(() => { ZH.startTool({ kind: 'building', type: 'barrel', rot: 0 }); }); await p.waitForTimeout(400);
  r = await p.evaluate(() => __sec()); ok(r.draws >= 25 && r.ticks === 0, 'the lesson, choosing a spot: 30 pictures a second, the clock stands still ' + JSON.stringify(r));
  r = await p.evaluate(() => { const e = document.createElement('div'); e.id = 'ccBox'; document.body.appendChild(e); __sec(); const o = __sec(); e.remove(); return o; }); ok(r.draws <= 6 && r.ticks === 0, 'the lesson under the Control Center: 5 ' + JSON.stringify(r));
  await p.evaluate(() => { ZH.endBuildMode(true); ZH.showBuild(); }); await p.waitForTimeout(300); r = await p.evaluate(() => { __V.t += 1000; __sec(); return __sec(); }); ok(r.draws <= 6 && r.ticks === 0, 'the lesson, in the Build menu: 5 ' + JSON.stringify(r));
  await p.evaluate(() => { ZH.lesStop(true); window.ZH_LES = 0; ZH.S.introOff = true; ZH.showBuild(); }); await p.waitForTimeout(300); r = await p.evaluate(() => __sec()); ok(r.draws <= 6 && r.ticks === 0, 'a menu with no lesson: 5, as before ' + JSON.stringify(r));
  r = await p.evaluate(() => __sec(__drag)); ok(r.draws >= 25 && r.ticks === 0, 'the map dragged beside an open menu: 30 ' + JSON.stringify(r));
  r = await p.evaluate(() => { __sec(); return __sec(); }); ok(r.draws <= 6 || r.ticks >= 50, 'let go: 5 again, or the menu has closed and the town runs ' + JSON.stringify(r));
  ok(!p.errs.length, 'no page errors ' + JSON.stringify(p.errs.slice(0, 3))); await b.close(); console.log(bad ? `FAILED (${bad})` : 'PASS'); process.exit(bad ? 1 : 0); })().catch((e) => { console.log('FAIL ' + e.message); process.exit(1); });
