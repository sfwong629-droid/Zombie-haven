// tools/qa/review_tt.js LEVEL TAG — Planning chat, 13 Dec (owner's review). Part 4 of the review's pictures: a test town (assets/testtowns) by day, far and near, on a boss night,
// and its Upgrade, Explore and Town pages.   Pictures: runs/review_13dec/<TAG>_*.jpg.   Run: ZH_NOSERVER=1 node tools/qa/review_tt.js 20 TT20
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/review_13dec'); const LV = process.argv[2] || '20', TAG = process.argv[3] || 'TT' + LV; let n = 0;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, expose: 'closeP, showUpgrade, showExplore, showTown, showBuild, ttJump, OPTS, applyLook, saveOpts' });
  const shot = async (name, wait = 2000) => { n++; const f = `${TAG}_${String(n).padStart(2, '0')}_${name}.jpg`; await p.waitForTimeout(wait); await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 80, timeout: 200000 }).catch(() => {}); console.log(f, '|', (await p.evaluate(() => { const e = document.getElementById('infoPanel'); const m = document.getElementById('eventModal'); return ((e && e.classList.contains('show') ? e.innerText : '') + ' ' + (m ? m.innerText : '')).replace(/\s+/g, ' ').slice(0, 400); }).catch(() => ''))); };
  const ev = (fn, a) => p.evaluate(fn, a).catch((e) => console.log('  (skipped: ' + e.message.split('\n')[0].slice(0, 90) + ')'));
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 });
  await p.click('#tTT'); await p.waitForTimeout(1200); await shot('test_towns_list', 500); await p.click(`[data-tt="${LV}"]`, { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(400); }
  await ev(() => { ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); });
  const centre = () => ev(() => { const B = (window.ZHWorld || ZH.Wd).BUILD; ZH.centerOn((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2); });
  await ev(() => { ZH.cam.z = 1; }); await centre(); await shot('town_day', 3000);
  await ev(() => { ZH.cam.z = .5; }); await centre(); await shot('town_far');
  await ev(() => { ZH.cam.z = 2; const q = ZH.S.sv.find((s) => s.hp > 0 && s.w && s.mode !== 'away'); if (q) ZH.centerOn(q.w.x, q.w.y); }); await shot('town_close');
  for (const [nm, fn] of [['upgrade', () => ZH.showUpgrade()], ['explore', () => ZH.showExplore()], ['town', () => ZH.showTown()], ['build', () => ZH.showBuild()]]) { await ev(() => ZH.closeP()); await ev(fn); await shot(nm, 1500); }
  await ev(() => ZH.closeP()); await ev(() => { ZH.ttJump('boss'); }); await ev(() => { ZH.cam.z = .9; }); await centre();
  for (let i = 0; i < 9; i++) { await ev(() => ZH.step(420)); await Q.clearCards(p); if (i === 1 || i === 3 || i === 5 || i === 8) { await ev(() => { const z = ZH.S.z.filter((q) => q.hp > 0); if (z.length) { const m = z.reduce((a, q) => ({ x: a.x + q.w.x / z.length, y: a.y + q.w.y / z.length }), { x: 0, y: 0 }); ZH.centerOn(m.x, m.y); } }); await shot('boss_night_' + i, 2500); const c = await p.evaluate(() => ({ h: ZH.S.hour, z: ZH.S.z.filter((q) => q.hp > 0).length, down: ZH.S.sv.filter((q) => q.hp <= 0 || q.mode === 'down').length })); console.log('   ', JSON.stringify(c)); } }
  console.log('errs', p.errs.slice(0, 3)); await b.close(); })();
