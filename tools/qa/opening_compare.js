// tools/qa/opening_compare.js — Story build chat, 13 Dec (W313): a before/after sheet of the opening scene from two runs of opening_check.js.
// Takes six pictures spread evenly through each run (runs/ui_samples/opening_<tag>_<n>.png, with opening_<tag>_last.json for their moments)
// and puts them in two rows. Run: ZH_NOSERVER=1 node tools/qa/opening_compare.js <beforeTag> <afterTag> [outName]
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const [A, B, NAME] = [process.argv[2] || 'before', process.argv[3] || 'built', process.argv[4] || `opening_${process.argv[2] || 'before'}_vs_${process.argv[3] || 'built'}.jpg`];
const pick = (tag) => { const d = JSON.parse(fs.readFileSync(path.join(out, `opening_${tag}_last.json`), 'utf8')).shots; const n = 6; return Array.from({ length: n }, (_, i) => d[Math.round(i * (d.length - 1) / (n - 1))]); };
const lab = (s) => { const hh = Math.floor(s.hr), mm = Math.floor((s.hr - hh) * 60); return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · ${s.ph}${s.z ? ' · ' + s.z + ' zombies' : ''}`; };
(async () => { const rows = [[A, pick(A)], [B, pick(B)]];
  const html = `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff">${rows.map(([t, S]) => `<div style="padding:14px 18px 0;font-size:20px;font-weight:700">${t === A ? 'Before' : 'After'} (${t})</div><div style="display:grid;grid-template-columns:repeat(6,280px);gap:14px;padding:10px 18px">${S.map((s) => `<div><div style="font-size:13px;margin:0 0 6px">${lab(s)}</div><img src="${s.f}" width="280" style="border-radius:14px;display:block"></div>`).join('')}</div>`).join('')}`;
  fs.writeFileSync(path.join(out, 'ocmp.html'), html); const b = await Q.launch(); const p = await Q.page(b, { w: 36 + 6 * 294, h: 1400 });
  await p.goto(Q.BASE + '/runs/ui_samples/ocmp.html'); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(out, NAME), fullPage: true, quality: 80 }); fs.unlinkSync(path.join(out, 'ocmp.html')); await b.close(); console.log('wrote', NAME);
})();
