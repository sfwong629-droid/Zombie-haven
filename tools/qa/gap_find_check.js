// tools/qa/gap_find_check.js — 24 Dec (the auditor: "Show gaps can point across the middle of the yard"). A new town and three saved ones, each with its own walls: first
// what is marked is fenced until the town is closed; then one, two and three pieces in a row are knocked down, then taken away altogether: the marked lines must be the
// missing ones (for pieces taken away by a corner another way round will do, two pieces longer at most), and fencing them must close the town. Run: ZH_NOSERVER=1 [T=new,L3,L5,L9,L12] node tools/qa/gap_find_check.js
const Q = require('./lib'), fs = require('fs'), path = require('path'); let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok ' + m); };
const run = (p) => p.evaluate(() => { const W = ZH.world, D = ZHWorld, S = ZH.S, K = (e) => D.ekey(e.s, e.x, e.y), out = { lvl: S.lvl, day: S.day, start: W.edges.size }; S.speed = 0;
  const left = () => ZH.findGaps(12).map((g) => K(g.edge));
  const fill = () => { const all = []; let k = 0; for (; k < 40; k++) { const g = ZH.findGaps(12); if (!g.length) break; for (const q of g) { const ex = W.edges.get(K(q.edge)); all.push(K(q.edge)); if (ex) { ex.broken = false; ex.hp = ex.max; } else ZH.putEdge(q.edge.s, q.edge.x, q.edge.y, 'wood'); } D.bump(W); } return { all, open: ZH.findGaps(12).length }; };
  out.first = fill(); const base = [...W.edges.values()].map((e) => ({ ...e })), reset = () => { W.edges.clear(); for (const e of base) W.edges.set(K(e), { ...e }); D.bump(W); };
  const ends = (e) => (e.s === 'h' ? [[e.x, e.y], [e.x + 1, e.y]] : [[e.x, e.y], [e.x, e.y + 1]]).map(String), touch = (a, b) => K(a) !== K(b) && ends(a).some((q) => ends(b).includes(q));
  const sets = { one: base.map((e) => [e]), two: [], three: [] }; base.forEach((a, i) => base.forEach((c, j) => { if (j > i && touch(a, c)) { sets.two.push([a, c]); const t = base.find((q, m) => m > j && (touch(q, c) || touch(q, a))); if (t) sets.three.push([a, c, t]); } }));
  for (const [nm, L] of Object.entries(sets)) for (const brk of [1, 0]) { const r = { n: 0, wrong: 0, still: 0 }; for (const es of L) { const ks = es.map(K); for (const k of ks) { if (brk) { const q = W.edges.get(k); q.broken = true; q.hp = 0; } else W.edges.delete(k); } D.bump(W);
      const g = left(); if (g.length) { r.n++; if (g.some((k) => !ks.includes(k))) { r.wrong++; r.ex = r.ex || { ks, g }; } const f = fill(); if (f.open) r.still++; if (f.all.length > ks.length + 2) { r.long = (r.long || 0) + 1; r.exL = { ks, all: f.all }; } } reset(); } out[nm + (brk ? ' down' : ' gone')] = r; }
  return out; });
(async () => { const b = await Q.launch();
  for (const n of (process.env.T || 'new,L3,L5,L9,L12').split(',')) { const p = await Q.page(b, { w: 390, h: 844, look: '', dsf: 1, expose: 'findGaps, putEdge' });
    if (n === 'new') { await Q.newGame(p); await p.waitForTimeout(500); } else { const j = JSON.parse(fs.readFileSync(path.join(__dirname, `../../assets/testtowns/${n}.json`), 'utf8')), sv = JSON.stringify({ ...(j.save || j), sid: 'import', time: Date.now() });
      await p.addInitScript((s) => { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); }, sv); await p.goto(Q.BASE + '/index.html?3d=1&play=1', { timeout: 120000, waitUntil: 'commit' }); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length && ZH.world && ZH.world.edges, null, { timeout: 120000 }); await p.waitForTimeout(2000); }
    const r = await run(p); ok(!r.first.open, `${n} (level ${r.lvl}, day ${r.day}, ${r.start} pieces): fencing what is marked closes it: ${JSON.stringify(r.first)}`);
    for (const k of Object.keys(r).filter((q) => / /.test(q))) ok((/gone/.test(k) ? !r[k].long : !r[k].wrong) && !r[k].still, `${n}: ${k}: ${JSON.stringify(r[k])}`); await p.close(); }
  await b.close(); console.log('gap_find_check: ' + (bad ? bad + ' FAILED' : 'all OK')); process.exit(bad ? 1 : 0); })();
