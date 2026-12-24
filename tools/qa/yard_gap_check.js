// tools/qa/yard_gap_check.js — 24 Dec ("Show gaps" closed the main yard only and said "No gaps left" while buildings outside it stood open). The level 12 town gets one closed
// yard and, apart from it, a second one round a Tent and a Rain Barrel: with no second yard nothing is marked and the message names the two; every hole of the second yard is
// marked, missing or knocked down; closed, nothing is left to say. Run: ZH_NOSERVER=1 node tools/qa/yard_gap_check.js
const Q = require('./lib'), fs = require('fs'), path = require('path'); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };
(async () => { const b = await Q.launch(), p = await Q.page(b, { w: 390, h: 844, look: '', dsf: 1, expose: 'findGaps, putEdge, outsideText' });
  const j = JSON.parse(fs.readFileSync(path.join(__dirname, '../../assets/testtowns/L12.json'), 'utf8')), sv = JSON.stringify({ ...(j.save || j), sid: 'import', time: Date.now() });
  await p.addInitScript((s) => { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); }, sv); await p.goto(Q.BASE + '/index.html?3d=1&play=1', { timeout: 120000, waitUntil: 'commit' });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length && ZH.world && ZH.world.edges, null, { timeout: 120000 }); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const W = ZH.world, D = ZHWorld, K = (e) => D.ekey(e.s, e.x, e.y), o = {}; ZH.S.speed = 0; W.edges.clear();
    const ring = (x0, y0, x1, y1) => { for (let x = x0; x < x1; x++) { ZH.putEdge('h', x, y0, 'wood'); ZH.putEdge('h', x, y1, 'wood'); } for (let y = y0; y < y1; y++) { ZH.putEdge('v', x0, y, 'wood'); ZH.putEdge('v', x1, y, 'wood'); } D.bump(W); };
    const gaps = () => { D.bump(W); return ZH.findGaps(12).map((g) => K(g.edge)).sort().join(' '); };
    ring(9, 13, 24, 24); o.one = gaps(); o.t1 = ZH.outsideText(); ring(27, 19, 31, 25); o.two = gaps(); o.t2 = ZH.outsideText(); o.cut = [];
    for (const c of ['h28,25', 'v31,21', 'v27,22', 'h30,19']) { const e = W.edges.get(c); W.edges.delete(c); const gone = gaps(); e.broken = true; W.edges.set(c, e); o.cut.push([c, gone, gaps()]); e.broken = false; }
    for (const c of ['h28,25', 'h29,25', 'v31,21']) W.edges.delete(c); o.three = gaps(); return o; });
  ok(r.one === '' && /2 buildings stand outside it: Tent, Rain Barrel/.test(r.t1), `one closed yard, two buildings in the open: nothing marked, they are named (${r.one} | ${r.t1})`);
  ok(r.two === '' && r.t2 === '', `both yards closed: nothing left (${r.two} | ${r.t2})`);
  for (const [c, gone, down] of r.cut) ok(gone === c && down === c, `second yard, ${c}: marked when missing (${gone}) and when knocked down (${down})`);
  ok(r.three === 'h28,25 h29,25 v31,21', `three holes: all three marked (${r.three})`);
  await b.close(); console.log(bad ? `FAILED ${bad}` : 'all OK'); process.exit(bad ? 1 : 0); })();
