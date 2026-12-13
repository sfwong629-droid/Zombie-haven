// tools/qa/opening_dawn_mock.js — Planning chat, 13 Dec (the owner's review night, 42-REVIEW-13-DEC.md: the opening scene plays in daylight at 08:00 after a prologue that ends at 23:17).
// Mockup only, nothing built: the real opening scene with the clock put back to before dawn (04:40, running on), and six walkers set down behind the four at each picture.
// The walkers are placed by this script, they do not chase by themselves. Pictures: runs/ui_samples/opening_dawn_<n>.png, opening_dawn_sheet.png (with today's scene beside it).
// Run: ZH_NOSERVER=1 node tools/qa/opening_dawn_mock.js
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'mobZombie' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(900);
  await p.click('#ptPick'); await p.waitForTimeout(400); await p.click('#plSkip'); await p.waitForTimeout(400); for (let k = 0; k < 4; k++) { await p.click('#hlGo', { noWaitAfter: true }); await p.waitForTimeout(300); }
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 240000 });
  const hours = [4.7, 5.0, 5.3, 5.6, 5.9, 6.2]; const info = [];
  for (let i = 0; i < hours.length; i++) { const r = await p.evaluate((h) => { const S = ZH.S; S.hour = h; S.z.length = 0; const P = S.sv.filter((q) => q.w); const m = P.reduce((a, q) => ({ x: a.x + q.w.x / P.length, y: a.y + q.w.y / P.length }), { x: 0, y: 0 });
      const lead = P[0], dx = m.x - (window.__pm ? window.__pm.x : m.x - 1), dy = m.y - (window.__pm ? window.__pm.y : m.y), L = Math.hypot(dx, dy) || 1; window.__pm = m; let s = 5 + h * 10; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 6; k++) { const d = 2.2 + rnd() * 2.6, o = (rnd() - .5) * 1.6; const x = m.x - dx / L * d - dy / L * o, y = m.y - dy / L * d + dx / L * o; try { const z = ZH.mobZombie([x, y]); z.w.x = x; z.w.y = y; } catch (e) { /* */ } }
      return { cut: !!S.cut, hour: S.hour, z: S.z.length, m }; }, hours[i]);
    info.push(r); await p.waitForTimeout(4500); await p.screenshot({ path: path.join(out, `opening_dawn_${i + 1}.png`), timeout: 200000 }); console.log('shot', i + 1, JSON.stringify(r)); }
  const today = path.join(__dirname, '../../runs/review_13dec/open_19_opening_3.jpg'); const has = fs.existsSync(today);
  fs.writeFileSync(path.join(out, 'od.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:repeat(4,390px);gap:22px;padding:22px">${has ? `<div><div style="font-size:17px;margin:0 0 8px">Today · 08:00, nobody behind them</div><img src="../review_13dec/open_19_opening_3.jpg" width="390" style="border-radius:18px;display:block"></div>` : ''}${[1, 3, 6].map((k) => `<div><div style="font-size:17px;margin:0 0 8px">Mockup · ${['04:40', '', '05:20', '', '', '06:10'][k - 1]}, walkers behind</div><img src="opening_dawn_${k}.png" width="390" style="border-radius:18px;display:block"></div>`).join('')}</div>`);
  const s = await Q.page(b, { w: 1692, h: 930 }); await s.goto(Q.BASE + '/runs/ui_samples/od.html'); await s.waitForTimeout(900); await s.screenshot({ path: path.join(out, 'opening_dawn_sheet.png') }); fs.unlinkSync(path.join(out, 'od.html'));
  console.log('errs', p.errs.slice(0, 3)); await b.close(); })();
