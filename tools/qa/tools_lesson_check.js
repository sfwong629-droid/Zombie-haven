// tools/qa/tools_lesson_check.js — 23 Dec (owner: "For the tutorial ... we shouldn't force the player to put the building exactly where they are. We should also teach
// them about demo and moving the building and rotating also"). Phone look, lessons on, a town whose Rain Barrel stands (water secured):
//  - Ben asks to move the barrel: 1/5 Tap the Rain Barrel, 2/5 Tap Move, 3/5 any open spot, 4/5 Tap ↻, 5/5 Build; the barrel is somewhere new and turned;
//  - then Marcus shows Demolish: 1/4 Build, 2/4 Demolish, 3/4 any building, 4/4 Done keeps it (nothing is taken down);
//  - a build lesson takes any open spot, not only the lit one.
// Pictures: runs/ui_samples/tools_<m1..m6|d1..d5>_<size>.png
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok ' + m); };
const st = (p) => p.evaluate(() => { const c = document.getElementById('lesCard'), r = document.getElementById('lesRing'), q = r && r.getBoundingClientRect();
  return { on: ZH.lesOn(), n: c && (c.querySelector('.lsN') || {}).textContent, w: c && (c.querySelector('.lsStep b') || c.querySelector('.lsDone b') || {}).textContent, ring: q && r.style.display !== 'none' ? { x: q.left + q.width / 2, y: q.top + q.height / 2 } : null, paused: ZH.menuPaused() }; });
const tapAt = async (p, x, y) => { await p.mouse.click(x, y); await p.waitForTimeout(700); return st(p); };
const tapRing = async (p) => { const s = await st(p); if (s.ring) await p.mouse.click(s.ring.x, s.ring.y); await p.waitForTimeout(700); return st(p); };
const tileXY = (p, x, y) => p.evaluate(([x, y]) => { const q = ZH.project(x + .5, y + .5), c = document.querySelector('canvas').getBoundingClientRect(); return { x: c.left + q.x, y: c.top + q.y }; }, [x, y]);
const waitLesson = async (p) => { let s; for (let i = 0; i < 40; i++) { await p.evaluate(() => { ZH.tutTick(); ZH.hvFlush(); }); await Q.clearCards(p); s = await st(p); if (s.on) return s; await p.waitForTimeout(400); } return s; };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    console.log(n); const errs = [];
    const p = await Q.page(b, { w, h, look: '', expose: 'SCENES, lesOn, menuPaused, hvFlush, tutTick, project, suggestSpot, centerOn' }); p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    await Q.newGame(p); await p.waitForTimeout(800); await p.evaluate(() => ZH.hvFlush()); await Q.clearCards(p);
    const bar = await p.evaluate(() => { window.ZH_LES = 1; const S = ZH.S, D = ZH.DEFS.barrel, h0 = ZH.world.buildings.find((q) => q.type === 'hq'), sp = [[h0.x - 3, h0.y + 1], [h0.x + 4, h0.y], [h0.x, h0.y + 4], [h0.x - 3, h0.y - 2]].map(([x, y]) => ({ x, y })).find((q) => ZHWorld.placementCheck(ZH.world, q.x, q.y, D, null).ok) || ZH.suggestSpot('barrel'); ZH.world.buildings.push({ type: 'barrel', x: sp.x, y: sp.y, w: 1, h: 1, rot: 0, q: D.q, a: D.a, staff: null }); ZHWorld.bump(ZH.world);
      S.stage = 2; S.lesNew = 1; S.day = 2; S.hour = 10; S.lesAt = null; S.introOff = false; S.hvOff = 0; S.tut = Object.assign(S.tut || {}, { start: 1, camp: 1, gear: 1, lead: 1, fence: 1, gate: 1 }); S.sc = { done: Object.fromEntries(Object.keys(ZH.SCENES).map((k) => [k, 1])) }; S.hv = S.hv || { msgs: [], sent: {}, asked: {} }; S.hv.doneK = Object.assign(S.hv.doneK || {}, { start: 1 }); S.lesK = Object.assign(S.lesK || {}, { start: 1 }); ZH.centerOn(sp.x + .5, sp.y + .5); return sp; });
    let s = await waitLesson(p); ok(s.on && s.n === '1/5' && /Rain Barrel/.test(s.w) && s.paused, `${n}: Ben's move lesson, paused: ${JSON.stringify(s)}`); await p.screenshot({ path: path.join(out, `tools_m1_${n}.png`) });
    const at = await tileXY(p, bar.x, bar.y); s = await tapAt(p, at.x, at.y - 6); if (s.n !== '2/5') console.log('   after the tap: ' + JSON.stringify(await p.evaluate(() => [document.getElementById('infoPanel').classList.contains('show'), document.getElementById('it').textContent, document.elementFromPoint(195, 380).tagName])) + ' ' + JSON.stringify(bar)); ok(s.n === '2/5' && /Move/.test(s.w), `${n}: 2/5 ${s.w}`); await p.screenshot({ path: path.join(out, `tools_m2_${n}.png`) });
    s = await tapRing(p); ok(s.n === '3/5', `${n}: 3/5 ${s.w}`); await p.screenshot({ path: path.join(out, `tools_m3_${n}.png`) });
    let to = null; for (const [dx, dy] of [[-2, 1], [2, 1], [-2, -1], [1, 2], [-1, 2], [3, 0], [0, 3]]) { const t = await tileXY(p, bar.x + dx, bar.y + dy); s = await tapAt(p, t.x, t.y); if (s.n === '4/5') { to = [dx, dy]; break; } }
    ok(s.n === '4/5' && /turn/.test(s.w), `${n}: a spot of my own (${to}), 4/5 ${s.w}`); await p.screenshot({ path: path.join(out, `tools_m4_${n}.png`) });
    s = await tapRing(p); ok(s.n === '5/5', `${n}: 5/5 ${s.w}`); await p.screenshot({ path: path.join(out, `tools_m5_${n}.png`) });
    s = await tapRing(p); ok(s.on && /moved/.test(s.w), `${n}: the last card: ${s.w}`); await p.screenshot({ path: path.join(out, `tools_m6_${n}.png`) });
    const nb = await p.evaluate(() => { const q = ZH.world.buildings.find((x) => x.type === 'barrel'); return { x: q.x, y: q.y, rot: q.rot | 0 }; }); ok(nb.rot === 1 && (nb.x !== bar.x || nb.y !== bar.y), `${n}: the barrel stands somewhere new and turned: ${JSON.stringify(nb)}`);
    await p.click('#lesPlay'); await p.waitForTimeout(500);
    await p.evaluate(() => { ZH.S.day = 3; ZH.S.hour = 10; });   /* 24 Dec: the lessons are spread out: Demolish comes on a later day (spread_lesson_check.js) */
    const nB = await p.evaluate(() => ZH.world.buildings.length);
    s = await waitLesson(p); ok(s.on && s.n === '1/4' && /Build/.test(s.w), `${n}: Marcus's Demolish lesson: ${JSON.stringify(s)}`); await p.screenshot({ path: path.join(out, `tools_d1_${n}.png`) });
    s = await tapRing(p); ok(s.n === '2/4' && /Demolish/.test(s.w), `${n}: 2/4 ${s.w}`); await p.screenshot({ path: path.join(out, `tools_d2_${n}.png`) });
    s = await tapRing(p); ok(s.n === '3/4', `${n}: 3/4 ${s.w}`); await p.evaluate((q) => ZH.centerOn(q.x + .5, q.y + .5), nb); await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, `tools_d3_${n}.png`) });
    const bt = await tileXY(p, nb.x, nb.y); s = await tapAt(p, bt.x, bt.y - 6); ok(s.n === '4/4' && /Done/.test(s.w), `${n}: 4/4 ${s.w}`); await p.screenshot({ path: path.join(out, `tools_d4_${n}.png`) });
    s = await tapRing(p); ok(s.on && /Demolish/.test(s.w), `${n}: Done: the last card: ${s.w}`); await p.screenshot({ path: path.join(out, `tools_d5_${n}.png`) });
    await p.click('#lesPlay'); await p.waitForTimeout(500); s = await st(p);
    const after = await p.evaluate(() => ({ nb: ZH.world.buildings.length, sel: !!document.querySelector('#confirmBar[style*="block"]'), fight: ZH.S.tut.fight }));
    ok(!s.on && !s.paused && after.nb === nB && !after.sel, `${n}: Play: nothing was taken down, the tool is put away: ${JSON.stringify(after)}`);
    await p.evaluate(() => { ZH.tutTick(); ZH.hvFlush(); }); ok(await p.evaluate(() => !ZH.S.tut.fight && !document.getElementById('lesCard')), `${n}: nothing new comes straight after`);
    ok(!errs.length, `${n}: no page errors ${JSON.stringify(errs)}`); await p.close();
  }
  await b.close(); console.log(bad ? `tools_lesson_check: ${bad} FAIL` : 'tools_lesson_check: all OK'); process.exit(bad ? 1 : 0);
})();
