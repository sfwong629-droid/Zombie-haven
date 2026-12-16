// tools/qa/w7_check.js — W7, the open bugs from the long test of 13 Dec (docs/project/03-BUGS.md).
// B59 two buildings on one tile: (a) nothing can be placed on the spot an upgrade will grow into; (b) if that spot is taken anyway, the upgrade
//     grows into another free spot or waits, and never takes the bigger type at its old size (a load then gave it the full size on top of a neighbour);
//     (c) a building turned half round (rot 2) keeps its width and depth over a save and load.
// B61 a survivor at 0 health who is not down: someone a zombie hits after their own turn goes down in the same tick.
const Q = require('./sh_lib');
(async () => { const b = await Q.launch(); const p = await Q.open(b, { look: '' }); await p.goto(Q.HOST + '/index.html?test=w7&nocut=1'); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length > 0, null, { timeout: 60000 }); await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); const bad = [];
  const r = await p.evaluate(() => { const Z = ZH, W = Z.world, Wd = Z.Wd, D = Wd.DEFS, B = Wd.BUILD, out = {};
    const free = (d, n) => { const got = []; for (let y = B.y0 + 1; y <= B.y1 - 2 && got.length < n; y++) for (let x = B.x0 + 1; x <= B.x1 - 3; x++) { const ok = Wd.placementCheck(W, x, y, d, null).ok && Wd.placementCheck(W, x + 1, y, d, null).ok && Wd.placementCheck(W, x, y, Wd.rotDef(D.workshop, 0), null).ok; if (ok && !got.some((g) => Math.abs(g.y - y) < 4)) got.push({ x, y }); } return got; };
    const spots = free(D.bench, 2); if (spots.length < 2) return { err: 'no room' }; const [s1, s2] = spots;
    /* (a) a Workbench growing into a Workshop to its right: the tile it will grow into is kept free */
    const wb = { type: 'bench', x: s1.x, y: s1.y, rot: 0, w: 1, h: 1, q: D.bench.q, a: D.bench.a, staff: null }; W.buildings.push(wb); Wd.bump(W);
    wb.upg = { to: 'workshop', place: { x: s1.x, y: s1.y, rot: 0 }, cons: 1, need: {}, got: {}, id: 9901 };
    out.reservedWhy = Wd.placementCheck(W, s1.x + 1, s1.y, D.kennel, null).why;
    /* (b) the spot taken anyway (an old save, or a site from before this build): finish the upgrade and look for overlaps, then save and load */
    W.buildings.push({ type: 'kennel', x: s1.x + 1, y: s1.y, rot: 0, w: 1, h: 1, q: D.kennel.q, a: D.kennel.a, staff: null }); Wd.bump(W);
    for (let i = 0; i < 400 && wb.type !== 'workshop'; i++) Z.step(1);
    const overlaps = () => { const occ = new Map(), hits = []; for (const q of W.buildings) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { const k = x + ',' + y; if (occ.has(k) && occ.get(k) !== q) hits.push(occ.get(k).type + '+' + q.type + '@' + k); occ.set(k, q); } return hits; };
    out.afterType = wb.type; out.afterSize = wb.w + 'x' + wb.h; out.sizeMatches = wb.type === 'bench' ? wb.w * wb.h === 1 : wb.w * wb.h === 2; out.overlapNow = overlaps();
    /* (c) rot 2 */
    const ws = { type: 'workshop', x: s2.x, y: s2.y, rot: 2, w: 2, h: 1, q: D.workshop.q, a: D.workshop.a, staff: null }; W.buildings.push(ws); Wd.bump(W);
    out.save = Z.serialize(); return out; });
  if (r.err) { console.log('FAIL', r.err); process.exit(1); }
  const save = r.save; delete r.save;
  if (!/Kept free/.test(r.reservedWhy || '')) bad.push(`B59: a building could be placed where an upgrade will grow (${r.reservedWhy})`);
  if (!r.sizeMatches) bad.push(`B59: after the upgrade the ${r.afterType} is ${r.afterSize}`);
  if (r.overlapNow.length) bad.push(`B59: overlap after the upgrade ${r.overlapNow}`);
  /* load the save in a fresh page and look again */
  const p2 = await Q.open(b, { look: '' }); await p2.addInitScript((sv) => { try { if (!sessionStorage.getItem('w7')) { sessionStorage.setItem('w7', 1); localStorage.setItem('zombieHavenR1', sv); localStorage.setItem('zhSlot', '1'); } } catch (e) { } }, save);
  await p2.goto(Q.HOST + '/index.html?play=1&nocut=1'); await p2.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length > 0 && ZH.world.buildings.length > 2, null, { timeout: 60000 });
  const r2 = await p2.evaluate(() => { const W = ZH.world, occ = new Map(), hits = []; for (const q of W.buildings) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { const k = x + ',' + y; if (occ.has(k) && occ.get(k) !== q) hits.push(occ.get(k).type + '+' + q.type + '@' + k); occ.set(k, q); }
    const ws = W.buildings.find((q) => q.type === 'workshop' && q.rot === 2); return { hits, rot2: ws ? ws.w + 'x' + ws.h : null, n: W.buildings.length }; });
  if (r2.hits.length) bad.push(`B59: overlap after a load ${r2.hits}`);
  if (r2.rot2 !== '2x1') bad.push(`B59: a Workshop turned half round loads as ${r2.rot2} (want 2x1)`);
  /* B61: health drops to 0 after the survivors' own turn in a tick (as a zombie's hit does): read window.SND, which the tick reads after everyone's turn, to do it */
  const r3 = await p.evaluate(() => { const s = ZH.S.sv.find((q) => q.hp > 0 && q.mode !== 'down'); s.mode = 'free'; let hit = false; const SND0 = window.SND;
    Object.defineProperty(window, 'SND', { configurable: true, get() { if (!hit) { hit = true; s.hp = 0; } return undefined; } });
    for (let i = 0; i < 120 && !hit; i++) ZH.step(1); const mode = s.mode, hp = s.hp; Object.defineProperty(window, 'SND', { configurable: true, writable: true, value: SND0 }); return { hit, mode, hp }; });
  if (!r3.hit || r3.mode !== 'down') bad.push(`B61: a survivor hit to 0 after their turn is still "${r3.mode}" at the end of the tick`);
  /* B60: a rescuer carrying someone who is pushed back to the same spot every step (walking, going nowhere) gets them to care within a game hour */
  const r5 = await p.evaluate(() => { const live = ZH.S.sv.filter((q) => q.hp > 0 && q.mode !== 'down'); const s = live[0], q = live[1]; if (!s || !q) return { err: 'need two people' };
    q.hp = 0; ZH.step(1); s.mode = 'rescueCarry'; s.carrying = q; q.rescuer = s; s.rescuing = q; s.careTo = null; s.path = null; const B = ZH.Wd.BUILD, at = { x: B.x1 - .5, y: B.y1 - .5 }; s.w = { ...at };
    let n = 0; for (; n < 1000 && q.mode === 'down'; n++) { ZH.step(1); const ph = (n % 90) / 90, off = .4 * (ph < .5 ? ph * 2 : 2 - ph * 2); if (q.mode === 'down' && s.mode === 'rescueCarry') s.w = { x: at.x - off, y: at.y }; }   /* pushed back and forth over the same 0.4 tiles, as the long test's carriers were */
    return { ticks: n, mode: q.mode, carrier: s.mode }; });
  if (r5.err || r5.mode === 'down') bad.push(`B60: a wedged carrier still holds ${JSON.stringify(r5)}`);
  console.log(JSON.stringify({ ...r, ...r2, r3, r5 }));
  console.log(bad.length ? 'FAIL\n- ' + bad.join('\n- ') : 'PASS'); await b.close(); process.exit(bad.length ? 1 : 0); })();
