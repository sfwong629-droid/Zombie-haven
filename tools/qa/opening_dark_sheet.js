// tools/qa/opening_dark_sheet.js — Story build chat, 13 Dec evening (3D.499): before/after sheet of the opening's light. Two runs of opening_check.js (TAG=<before>, TAG=<after>):
// top row the "before" run, bottom row the "after" run, six pictures each, the ones nearest 04:40, 04:58, 05:15, 05:27, 05:46 and the screen after the scene (06:00).
// Run: ZH_NOSERVER=1 node tools/qa/opening_dark_sheet.js <beforeTag> <afterTag> [outName]
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const [A, B, NAME] = [process.argv[2], process.argv[3], process.argv[4] || 'opening_dark_sheet.jpg'];
const WANT = [4 + 40 / 60, 4 + 58 / 60, 5.25, 5.45, 5 + 46 / 60, 6];
const pick = (tag) => { const d = JSON.parse(fs.readFileSync(path.join(out, `opening_${tag}_last.json`), 'utf8')).shots.filter((s) => s.hr != null);
  return WANT.map((h, i) => i === 5 ? { f: `opening_${tag}_after.png`, hr: 6, ph: 'after', z: 0 } : d.reduce((a, s) => (Math.abs(s.hr - h) < Math.abs(a.hr - h) ? s : a))); };
const lab = (s) => { const hh = Math.floor(s.hr + 1e-6), mm = Math.floor((s.hr - hh) * 60 + 1e-6); return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}${s.ph === 'after' ? ' · the last screen' : ' · ' + s.ph}`; };
(async () => { const rows = [[A, pick(A), 'Before: the opening on opening-wip as it was'], [B, pick(B), 'After: darker before dawn, light at sunrise']];
  const html = `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff">${rows.map(([t, S, h]) => `<div style="padding:14px 18px 0;font-size:20px;font-weight:700">${h}</div><div style="display:grid;grid-template-columns:repeat(6,280px);gap:14px;padding:10px 18px">${S.map((s) => `<div><div style="font-size:13px;margin:0 0 6px">${lab(s)}</div><img src="${s.f}" width="280" style="border-radius:14px;display:block"></div>`).join('')}</div>`).join('')}`;
  fs.writeFileSync(path.join(out, 'odk.html'), html); const b = await Q.launch(); const p = await Q.page(b, { w: 36 + 6 * 294, h: 1400 });
  await p.goto(Q.BASE + '/runs/ui_samples/odk.html'); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(out, NAME), fullPage: true, quality: 80 }); fs.unlinkSync(path.join(out, 'odk.html')); await b.close(); console.log('wrote', NAME);
})();
