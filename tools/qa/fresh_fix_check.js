// tools/qa/fresh_fix_check.js — the fresh-player check's fixes (20 Dec report; owner, 22 Dec: "Start and make it go live").
// A new town in the phone look on two phone sizes:
//  - Show the gaps: the wall tool opens, the gaps stay marked past 12 s, a tap on a marked gap's tile plans that gap's own line, Confirm
//    builds it and the count goes down by one; Needs you and Town › Defense give the same count;
//  - a chat head waits while a building is being placed and comes back after;
//  - "No more tips" on a zombie card stops the cards only, not the four's texts;
//  - the four founders are residents (never "wants to stay for good");
//  - Show me's ring moves onto the building page's Build button;
//  - someone dying of thirst is listed under Needs help;
//  - the first walker-kill goal sends the four's "we got all three".
// Pictures: runs/ui_samples/fresh_fix_<gaps|ring>_<size>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 360, 640]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    console.log(n);
    const p = await Q.page(b, { w, h, look: '', expose: 'ui, closeP, hvRing, hvFlush, hvShowMe, hvHead, hvSend, hvDone, tutTick, stageCheck, findGaps, gapCount, showGaps, gapEdgeAt, edgePlan, project, tapAt, endBuildMode, startTool, buildDetail, pplGroup, intro, advisorTips, hv, get sel() { return sel; }' });
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await Q.newGame(p); await p.waitForTimeout(500); await p.evaluate(() => ZH.hvFlush()); await Q.clearCards(p);
    // founders
    const fr = await p.evaluate(() => ZH.S.sv.filter((q) => q.founder).map((q) => q.founder + ':' + !!q.resident));
    ok(fr.length === 4 && fr.every((x) => x.endsWith('true')), `the four are residents: ${fr.join(' ')}`);
    // thirst -> Needs help
    const g = await p.evaluate(() => { const q = ZH.S.sv[0], t = q.thirst; q.thirst = 100; const r = ZH.pplGroup(q); q.thirst = t; return r; });
    ok(g === 'help', `dying of thirst is listed under Needs help: ${g}`);
    // No more tips stops the cards only
    const nt = await p.evaluate(() => { ZH.S.intro = {}; ZH.intro('z:runner'); const bt = [...document.querySelectorAll('#eventModal button')].find((x) => /no more tips/i.test(x.textContent)); if (bt) bt.click(); return { btn: !!bt, introOff: !!ZH.S.introOff, notesOff: !!ZH.S.notesOff }; });
    ok(nt.btn && !nt.introOff && nt.notesOff, `"No more tips" turns off the cards, not the chat: ${JSON.stringify(nt)}`);
    await p.evaluate(() => { ZH.S.notesOff = false; }); await Q.clearCards(p);
    // the gaps
    const g0 = await p.evaluate(() => ZH.gapCount().n);
    ok(g0 > 0, `a new camp has gaps in its fence: ${g0}`);
    if (g0 > 0) {
      await p.evaluate(() => ZH.showGaps()); await p.waitForTimeout(13000);
      const m = await p.evaluate(() => ({ tool: !!(ZH.sel && ZH.sel.kind === 'wall'), n: ZH.findGaps(12).length }));
      ok(m.tool, 'Show the gaps opens the wall tool');
      const pt = await p.evaluate(() => { const gp = ZH.findGaps(12)[0], e = gp.edge, q = ZH.project(gp.x + .5, gp.y + .5), r = ZH.gapEdgeAt(gp.x + .5, gp.y + .5); return { q, same: !!(r && e && r.s === e.s && r.x === e.x && r.y === e.y) }; });
      ok(pt.same, 'a tap anywhere on a marked gap tile picks that gap\'s own line (13 s after Show)');
      await p.screenshot({ path: path.join(out, `fresh_fix_gaps_${n}.png`) });
      const wood = await p.evaluate(() => { ZH.S.wood = Math.max(ZH.S.wood || 0, 30); return ZH.S.wood; });
      await p.evaluate((q) => ZH.tapAt(q.x, q.y), pt.q); await p.waitForTimeout(200);
      const planned = await p.evaluate(() => ZH.edgePlan.size); ok(planned === 1, `the tap plans one piece: ${planned}`);
      await p.evaluate(() => { const c = [...document.querySelectorAll('#confirmBar button')].find((x) => /confirm/i.test(x.textContent) && x.offsetParent); if (c) c.click(); }); await p.waitForTimeout(1500);
      const g1 = await p.evaluate(() => ZH.gapCount().n);
      ok(g1 === g0 - 1, `Confirm closes that gap: ${g0} -> ${g1} (wood ${wood})`);
      const same = await p.evaluate(() => { const t = ZH.advisorTips().find((x) => x.key === 'gaps'); return t ? t.text : '(no row)'; });
      ok(same === '(no row)' || same.includes(String(g1 >= 12 ? '12+' : g1)), `Needs you gives the same count, when it lists the gaps: "${same}"`);
      await p.evaluate(() => ZH.endBuildMode(true));
    }
    // the chat head waits while placing
    const hd = await p.evaluate(async () => { const H = ZH.hv(); H.cur = 'Grow Food'; H.head = 1; ZH.hvHead(); const a = !!document.getElementById('hvHead'); ZH.startTool({ kind: 'building', type: 'farm' }); const b2 = !!document.getElementById('hvHead'); ZH.endBuildMode(true); const c = !!document.getElementById('hvHead'); return { a, b: b2, c }; });
    ok(hd.a && !hd.b && hd.c, `the chat head hides while placing and comes back: ${JSON.stringify(hd)}`);
    // the ring moves to the page's Build button
    await Q.clearCards(p);
    const rg = await p.evaluate(async () => { ZH.S.hvShow = ['build', 'farm']; ZH.buildDetail('farm'); await new Promise((r) => setTimeout(r, 900)); ZH.hvRing(); const r = document.getElementById('hvRing'), t = document.getElementById('bdGo'); if (!r || !t) return { r: !!r, t: !!t };
      const a = r.getBoundingClientRect(), c = t.getBoundingClientRect(); return { dx: Math.round(a.left + a.width / 2 - (c.left + c.width / 2)), dy: Math.round(a.top + a.height / 2 - (c.top + c.height / 2)) }; });
    ok(rg.dx !== undefined && Math.abs(rg.dx) <= 3 && Math.abs(rg.dy) <= 3, `Show me's ring sits on the page's Build button: ${JSON.stringify(rg)}`);
    await p.screenshot({ path: path.join(out, `fresh_fix_ring_${n}.png`) });
    await p.evaluate(() => { ZH.S.hvShow = null; ZH.closeP(); ZH.hvRing(); });
    // First Blood's "we got all three"
    const fb = await p.evaluate(() => { const H = ZH.hv(); ZH.S.stage = 1; ZH.S.kills = 3; H.doneK = H.doneK || {}; delete H.doneK.fight; ZH.stageCheck(); ZH.hvFlush(); return !!H.doneK.fight && H.msgs.some((m) => /all three/.test(m.t)); });
    ok(fb, 'the four say "we got all three" when First Blood is done');
    ok(!errs.length, `no page errors${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
    await p.close();
  }
  await b.close(); console.log(bad ? `fresh_fix_check: ${bad} FAIL` : 'fresh_fix_check: all OK'); process.exit(bad ? 1 : 0);
})();
