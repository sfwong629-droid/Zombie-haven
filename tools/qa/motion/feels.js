// tools/qa/motion/feels.js — a contact sheet of what survivors do and feel (FEELS in js/render3d.js): each row one of them, seen at six moments, close up.
// node tools/qa/motion/feels.js OUT.jpg [names,by,comma | all] [weapon] [zoom]
const F = require('./film');
(async () => {
  const [out, want = 'all', wpn = '', Z = '6.4'] = process.argv.slice(2), p = await F.open({ w: 210, h: 230 }), all = await p.evaluate(() => ZH3D.feels()), L = want === 'all' ? all : want.split(',');
  await p.evaluate(([w, Z]) => { clear(); window.P = [0, 1].map((i) => person(i, i * 40, 0, { eq: { weapon: w || null } })); const R = ZH3D.renderer, rr = R.render; window.quiet = (v) => { R.render = v ? () => {} : rr; }; look(0, 0, Z, 20); for (let i = 0; i < 8; i++) step(.05); quiet(true); }, [wpn, +Z]);
  const rows = []; for (const [n, k] of L.entries()) rows.push([k, await p.evaluate(([k, n]) => {
    const s = P[n % 2], q = P[(n + 1) % 2], a = ZH3D.actorOf(s), o = []; s.w = { x: C.x, y: C.y }; q.w = { x: C.x + 40, y: C.y }; for (let i = 0; i < 14; i++) { a.fe = null; a.yaw = .62; step(.05); }
    ZH3D.feelNow(s, k); for (let i = 1; i <= 66; i++) { a.yaw = .62; const see = [4, 12, 22, 34, 48, 66].includes(i); if (see) quiet(false); step(1 / 30); if (see) { o.push(pic(.88)); quiet(true); } } return o; }, [k, n])]);
  const html = '<body style="margin:0;background:#222;color:#fff;font:700 15px sans-serif;display:grid;grid-template-columns:repeat(2,1fr);gap:4px">' + rows.map(([k, o]) => `<div style="position:relative;display:flex;gap:1px"><b style="position:absolute;background:#000a;padding:1px 5px">${k}</b>${o.map((d) => `<img width=150 height=164 src="${d}">`).join('')}</div>`).join('') + '</body>';
  const q = await p.browser_.newPage({ viewport: { width: 1820, height: 100 } }); await q.setContent(html); await q.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 85 }); console.log(rows.length, 'rows', p.errs || ''); await p.browser_.close();
})().catch((e) => { console.log(e.message); process.exit(1); });
