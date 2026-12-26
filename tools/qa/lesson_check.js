// tools/qa/lesson_check.js — 17 Dec (owner: "if tutorial think like learning to build. We should stop the game and make the player learn it step by step.").
// Phone look, a new town, Ben's first ask (the Rain Barrel) comes in:
//  - the game stops (the clock does not move) and the coach card says 1/5 Tap Build, ringed on the Build button;
//  - a tap elsewhere (Town) does nothing; each ringed tap moves one step: the Rain Barrel tile, Build on its page, the lit spot, Build to place it;
//  - the last card says it is marked; Play starts the clock again and the site is there. Skip (second run) puts the ask back on the chat head.
// Pictures: runs/ui_samples/lesson_<1..6>_<size>.png
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok ' + m); };
const st = (p) => p.evaluate(() => { const c = document.getElementById('lesCard'), r = document.getElementById('lesRing'), q = r && r.getBoundingClientRect();
  return { on: ZH.lesOn(), n: c && (c.querySelector('.lsN') || {}).textContent, w: c && (c.querySelector('.lsStep b') || c.querySelector('.lsDone b') || {}).textContent, ring: q && r.style.display !== 'none' ? { x: q.left + q.width / 2, y: q.top + q.height / 2 } : null, paused: ZH.menuPaused(), tick: ZH.S.hour + ZH.S.day * 24 }; });
/* 25 Dec (Sik Fai: "Yes, build it"): the ask on the first step only, no bar under the steps, a last line of at most twelve words */
const card = (p) => p.evaluate(() => { const c = document.getElementById('lesCard'), q = c.getBoundingClientRect(), k = c.querySelector('#lesSkip'), z = k && k.getBoundingClientRect(), u = c.querySelector('.lsSub'); return { ask: c.querySelectorAll('.lsAsk').length, dots: !!c.querySelector('.lsDots'), skip: !!z && z.width > 20 && z.height >= 28 && z.right <= q.right, h: Math.round(q.height), in: q.left >= 0 && q.right <= innerWidth && c.scrollWidth <= c.clientWidth, sub: u ? u.textContent.trim().split(/\s+/).length : 0 }; });
const tapRing = async (p) => { const s = await st(p); if (s.ring) await p.mouse.click(s.ring.x, s.ring.y); await p.waitForTimeout(700); return st(p); };
(async () => { const b = await Q.launch();
  if (!process.env.EXP_ONLY) for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    console.log(n);
    const p = await Q.page(b, { w, h, look: '', expose: 'lesOn, menuPaused, tutTick, hvFlush, closeP, project' });
    await Q.newGame(p); await p.waitForTimeout(500); await p.evaluate(() => ZH.hvFlush()); await Q.clearCards(p);
    await p.evaluate(() => { window.ZH_LES = 1; ZH.S.introOff = false; ZH.S.hvOff = 0; ZH.tutTick(); ZH.hvFlush(); }); await p.waitForTimeout(800); await Q.clearCards(p); await p.waitForTimeout(500);
    let s = await st(p); ok(s.on && s.n === '1/5' && /Build/.test(s.w) && s.ring && s.paused, `${n}: the lesson starts, paused, 1/5 Tap Build: ${JSON.stringify(s)}`);
    const t0 = s.tick; await p.waitForTimeout(2500); s = await st(p); ok(s.tick === t0, `${n}: the clock stands still (${t0} -> ${s.tick})`);
    await p.screenshot({ path: path.join(out, `lesson_1_${n}.png`) });
    await p.evaluate(() => {}); const tb = await p.evaluate(() => { const q = document.getElementById('mTown').getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
    await p.mouse.click(tb.x, tb.y); await p.waitForTimeout(500); s = await st(p); ok(s.n === '1/5' && !(await p.evaluate(() => document.getElementById('infoPanel').classList.contains('show'))), `${n}: a tap on Town does nothing`);
    const c1 = await card(p); ok(c1.ask === 1 && !c1.dots && c1.skip, `${n}: who asks speaks on the first step: ${JSON.stringify(c1)}`);
    s = await tapRing(p); ok(s.n === '2/5' && /Rain Barrel/.test(s.w) && s.ring, `${n}: 2/5 ${s.w}`); { const c2 = await card(p); ok(!c2.ask && c2.skip && c2.h < c1.h && c2.in, `${n}: after it, only what to tap, and Skip: ${JSON.stringify(c2)}`); } await p.screenshot({ path: path.join(out, `lesson_2_${n}.png`) });
    s = await tapRing(p); ok(s.n === '3/5' && s.ring, `${n}: 3/5 ${s.w}`); await p.screenshot({ path: path.join(out, `lesson_3_${n}.png`) });
    s = await tapRing(p); ok(s.n === '4/5' && !s.ring, `${n}: 4/5 ${s.w}, no lit tile (23 Dec: "the tutorial should not lock where the building will go")`); await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `lesson_4_${n}.png`) });
    { const r = await st(p), pl = await p.evaluate(() => { const L = ZH.S; return null; }); const away = await p.evaluate(() => { const b = ZH.DEFS.barrel, h0 = ZH.world.buildings.find((q) => q.type === 'hq') || { x: 14, y: 17 }, c = document.querySelector('canvas').getBoundingClientRect();
        for (const [x, y] of [[h0.x - 3, h0.y + 1], [h0.x + 3, h0.y + 2], [h0.x - 2, h0.y - 2], [h0.x + 1, h0.y + 4]]) if (ZHWorld.placementCheck(ZH.world, x, y, b, null).ok) { const q = ZH.project(x + .5, y + .5); return { x: c.left + q.x, y: c.top + q.y, t: [x, y] }; } return null; });
      if (away) { await p.mouse.click(away.x, away.y); await p.waitForTimeout(700); }
      s = await st(p); const pv = await p.evaluate(() => ZH.S && window.__pv); ok(s.n === '5/5' && s.ring, `${n}: a spot of my own (${away && away.t}), 5/5 ${s.w}`); } await p.screenshot({ path: path.join(out, `lesson_5_${n}.png`) });
    { const d = await p.evaluate(() => { const r = document.getElementById('lesRing').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, e = document.elementFromPoint(x, y), yb = document.getElementById('yesBuild'), q = yb.getBoundingClientRect(); return { at: e && (e.id || e.className), yb: [q.left, q.top, q.width, q.height].map(Math.round), ring: [r.left, r.top, r.width, r.height].map(Math.round), dis: yb.disabled }; }); console.log('   before Build: ' + JSON.stringify(d)); }
    s = await tapRing(p); ok(s.on && /marked/.test(s.w) && s.paused, `${n}: the last card: ${s.w} (${await p.evaluate(() => (document.getElementById('say') || {}).textContent)})`); { const c3 = await card(p); ok(!c3.ask && c3.sub > 0 && c3.sub <= 12, `${n}: the last card is one short line: ${JSON.stringify(c3)}`); } await p.screenshot({ path: path.join(out, `lesson_6_${n}.png`) });
    await p.click('#lesPlay'); await p.waitForTimeout(600); s = await st(p);
    const site = await p.evaluate(() => (ZH.S.sites || []).some((q) => q.type === 'barrel'));
    ok(await p.evaluate(() => { const q = (ZH.S.sites || []).find((x) => x.type === 'barrel'), h0 = ZH.world.buildings.find((x) => x.type === 'hq') || { x: 14, y: 17 }; return q && [[h0.x - 3, h0.y + 1], [h0.x + 3, h0.y + 2], [h0.x - 2, h0.y - 2], [h0.x + 1, h0.y + 4]].some(([x, y]) => q.x === x && q.y === y); }), `${n}: the barrel site is where I tapped`);
    ok(!s.on && !s.paused && site, `${n}: Play: the lesson is over, the clock runs, the barrel site is there (${site})`);
    await p.close();
  }
  if (!process.env.EXP_ONLY) { const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'lesOn, menuPaused, tutTick, hvFlush' }); await Q.newGame(p); await p.evaluate(() => ZH.hvFlush()); await Q.clearCards(p);
    await p.evaluate(() => { window.ZH_LES = 1; ZH.S.introOff = false; ZH.S.hvOff = 0; ZH.tutTick(); ZH.hvFlush(); }); await p.waitForTimeout(800); await Q.clearCards(p); await p.waitForTimeout(500);
    await p.click('#lesSkip'); await p.waitForTimeout(600); const s = await st(p), head = await p.evaluate(() => !!document.getElementById('hvHead'));
    ok(!s.on && !s.paused && head, `skip: the lesson goes, the chat head is back (${head})`); await p.waitForTimeout(1500); ok(!(await st(p)).on, 'skip: it does not come back'); await p.close(); }
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {   /* Explore (owner, 17 Dec: "tutorial is needed for the explore") */
    console.log(n + ' explore');
    const p = await Q.page(b, { w, h, look: '', expose: 'lesOn, menuPaused, tutTick, hvFlush, guideIntro, GUIDE, nowH' }); await Q.newGame(p); await p.evaluate(() => ZH.hvFlush()); await Q.clearCards(p);
    await p.evaluate(() => { window.ZH_LES = 1; const S = ZH.S; S.introOff = false; S.hvOff = 0; S.stage = 2; S.lesK = { start: 1 }; S.hv = S.hv || { msgs: [], sent: {}, asked: {} }; S.hv.doneK = Object.assign(S.hv.doneK || {}, { start: 1 }); S.guide = ZH.GUIDE.findIndex((g) => g.name === 'Go Out There'); S.leads = [{ id: 'chk', dest: 'houses', risk: 'low', text: 'A row of houses', untilH: ZH.nowH() + 10 }]; ZH.guideIntro(); ZH.hvFlush(); });
    await p.waitForTimeout(900); await Q.clearCards(p); await p.waitForTimeout(500);
    let s = await st(p); ok(s.on && s.n === '1/4' && /Explore/.test(s.w) && s.ring && s.paused, `${n}: the Explore lesson starts, paused: ${JSON.stringify(s)}`); await p.screenshot({ path: path.join(out, `lesson_exp_1_${n}.png`) });
    s = await tapRing(p); ok(s.n === '2/4' && s.ring, `${n}: 2/4 ${s.w}`); await p.screenshot({ path: path.join(out, `lesson_exp_2_${n}.png`) });
    s = await tapRing(p); ok(s.n === '3/4' && s.ring, `${n}: 3/4 ${s.w}`); await p.screenshot({ path: path.join(out, `lesson_exp_3_${n}.png`) });
    s = await tapRing(p); ok(s.n === '4/4' && s.ring, `${n}: 4/4 ${s.w}`); await p.screenshot({ path: path.join(out, `lesson_exp_4_${n}.png`) });
    s = await tapRing(p); ok(s.on && /sent/.test(s.w), `${n}: the last card: ${s.w}`); await p.screenshot({ path: path.join(out, `lesson_exp_5_${n}.png`) });
    await p.click('#lesPlay'); await p.waitForTimeout(600); s = await st(p); const trip = await p.evaluate(() => !!ZH.S.trip);
    ok(!s.on && !s.paused && trip, `${n}: Play: the clock runs, the squad is out (${trip})`); await p.close();
  }
  await b.close(); console.log(bad ? `lesson_check: ${bad} FAIL` : 'lesson_check: all OK'); process.exit(bad ? 1 : 0);
})();
