// tools/qa/tut_fixes_check.js — 23 Dec, the owner's tutorial notes:
//  "Teach player to build a gate too. Check the tutorial for error. There is a part of the tutorial after start building the camp, the build button is still flashing
//   because the building is still being built" / "For building that is in the tutorial, do not show the building in the build menu until the player built it through
//   the tutorial ... Also the tutorial should not lock where the building will go" / "The tutorial up top, I couldn't read all the text also."
// Phone look, a new town that starts with the camp lesson (ZH_LES):
//  - Build during the camp lesson offers the Camp but none of the buildings later lessons teach (Rain Barrel, Garden Plot, Tent, Scrapyard, Armory, Gym, Workbench,
//    Wood Fence, Gate); the goal card says "Set up a camp";
//  - the coach card shows the whole ask, on as many lines as it takes, even the longest one, and is solid (nothing shows through);
//  - Skip, then the camp put down by hand: no chat head, no Show me ring on Build while it goes up;
//  - once it stands, the water ask comes and the Rain Barrel is in Build;
//  - the gate lesson after the fence lesson: Build, Gate, a piece of the fence, Confirm; the gate replaces it; the fence goal stays open.
// Run: python3 -m http.server 8765, then ONE=phone node tools/qa/tut_fixes_check.js (no ONE: all three sizes). Pictures: runs/ui_samples/tutfix_<a..g>_<size>.png
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok ' + m); };
const st = (p) => p.evaluate(() => { const c = document.getElementById('lesCard'), r = document.getElementById('lesRing'), q = r && r.getBoundingClientRect();
  return { on: ZH.lesOn(), k: c && c.dataset.k, n: c && (c.querySelector('.lsN') || {}).textContent, w: c && (c.querySelector('.lsStep b') || c.querySelector('.lsDone b') || {}).textContent, ring: q && r.style.display !== 'none' ? { x: q.left + q.width / 2, y: q.top + q.height / 2 } : null }; });
const tapRing = async (p) => { const s = await st(p); if (s.ring) await p.mouse.click(s.ring.x, s.ring.y); await p.waitForTimeout(700); return st(p); };
const shot = (p, n, k) => p.screenshot({ path: path.join(out, `tutfix_${k}_${n}.png`), timeout: 200000 });
const TAUGHT = ['barrel', 'farm', 'tent', 'scrapyard', 'armory', 'gym', 'bench'];
const menu = (p) => p.evaluate(() => { ZH.showBuild(); const ib = document.getElementById('ib'), b = [...ib.querySelectorAll('[data-b]')].map((e) => e.dataset.b), w = [...ib.querySelectorAll('[data-wall]')].map((e) => e.dataset.wall); return { b, w }; });
const allChips = async (p) => { const seen = { b: new Set(), w: new Set() }; const chips = await p.evaluate(() => { ZH.showBuild(); return [...document.querySelectorAll('#ib [data-chip]')].map((e) => e.dataset.chip); });
  for (const c of chips) { const m = await p.evaluate((c) => { ZH.showBuild(c); const ib = document.getElementById('ib'); return { b: [...ib.querySelectorAll('[data-b]')].map((e) => e.dataset.b), w: [...ib.querySelectorAll('[data-wall]')].map((e) => e.dataset.wall) }; }, c); m.b.forEach((x) => seen.b.add(x)); m.w.forEach((x) => seen.w.add(x)); }
  await p.evaluate(() => ZH.closeP()); return { b: [...seen.b], w: [...seen.w] }; };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    console.log(n); const errs = [];
    const p = await Q.page(b, { w, h, look: '', dsf: 2, expose: 'lesOn, menuPaused, hvFlush, hqB, tutTick, showBuild, closeP, lesStop, simTick, startTool, updatePreview, confirmPreview, hvShowMe, hvRing, HV, edgePlanTap, putEdge, lesDoneK' });
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); await p.addInitScript(() => { window.ZH_LES = 1; });
    await Q.newGame(p); await p.waitForTimeout(1500);
    let s; for (let i = 0; i < 30; i++) { await p.evaluate(() => ZH.hvFlush()); await Q.clearCards(p); s = await st(p); if (s.on) break; await p.waitForTimeout(500); }
    ok(s.on && s.k === 'camp', `${n}: the camp lesson is on: ${JSON.stringify(s)}`);
    /* the whole ask on the card, even the longest; the card is solid */
    const card = await p.evaluate(() => { const c = document.getElementById('lesCard'), a = c.querySelector('.lsAsk'), cs = getComputedStyle(a), bg = getComputedStyle(c).backgroundColor; const fits = () => a.scrollWidth <= a.clientWidth + 1 && a.scrollHeight <= a.clientHeight + 1;
      const r = { ellipsis: cs.textOverflow === 'ellipsis' || cs.whiteSpace === 'nowrap', fit: fits(), bg, top: Math.round(c.getBoundingClientRect().top) }; const old = a.textContent;
      const long = Object.values(ZH.HV).filter((T) => T.show).map((T) => T.who + ': ' + T.t).sort((x, y) => y.length - x.length)[0]; a.textContent = long; r.long = long; r.longFit = fits(); r.lines = Math.round(a.getBoundingClientRect().height / parseFloat(cs.lineHeight)); r.cardH = Math.round(c.getBoundingClientRect().height); return r; });
    await shot(p, n, 'a'); await p.evaluate(() => { document.getElementById('lesCard').dataset.sig = ''; });
    ok(!card.ellipsis && card.fit && card.longFit && !/rgba\(.*, 0\.\d+\)/.test(card.bg) && card.top >= 8, `${n}: the whole ask shows (the longest takes ${card.lines} lines, card ${card.cardH} px high), solid card: ${JSON.stringify({ e: card.ellipsis, bg: card.bg, top: card.top })}`);
    s = await tapRing(p); await p.waitForTimeout(500);   /* Build is open */
    const m0 = await allChips(p); const shown = TAUGHT.filter((k) => m0.b.includes(k)).concat(['wood', 'gate'].filter((k) => m0.w.includes(k)));
    ok(m0.b.includes('hq') && !shown.length, `${n}: Build in the camp lesson: the Camp, and none of the taught ones (${shown.join(', ') || 'none shown'}); ${m0.b.length} buildings, walls ${m0.w.join('/')}`);
    const qt = await p.evaluate(() => (document.getElementById('quest') || {}).textContent || ''); ok(/Set up a camp/.test(qt), `${n}: the goal card: ${qt.trim()}`);
    /* Skip, then the camp by hand: nothing flashes on Build while it goes up */
    await p.evaluate(() => { ZH.closeP(); ZH.lesStop(true); }); await p.waitForTimeout(600);
    const hd0 = await p.evaluate(() => !!document.getElementById('hvHead')); await shot(p, n, 'b');
    await p.evaluate(() => { const a = ZH.S.campAt; ZH.startTool({ kind: 'building', type: 'hq' }); for (const [dx, dy] of [[1, 1], [-1, 1], [0, 0], [2, 0]]) { ZH.updatePreview(a.x + dx, a.y + dy); if (ZH.world && ZHWorld.placementCheck(ZH.world, a.x + dx, a.y + dy, ZH.DEFS.hq, null).ok) break; } ZH.confirmPreview(); });
    await p.waitForTimeout(800); await Q.clearCards(p);
    const fl = await p.evaluate(() => { ZH.hvShowMe(); ZH.hvRing(); return { site: (ZH.S.sites || []).some((q) => q.type === 'hq'), head: !!document.getElementById('hvHead'), ring: !!document.getElementById('hvRing'), show: ZH.S.hvShow }; });
    await shot(p, n, 'c');
    ok(hd0 && fl.site && !fl.head && !fl.ring && !fl.show, `${n}: Skip showed the chat head; once the camp site is down: no head, no ring on Build: ${JSON.stringify(fl)}`);
    await p.evaluate(() => { for (let i = 0; i < 2000 && !ZH.hqB(); i++) ZH.simTick(); }); await p.waitForTimeout(400);
    for (let i = 0; i < 20; i++) { await p.evaluate(() => { ZH.tutTick(); ZH.hvFlush(); }); await Q.clearCards(p); s = await st(p); if (s.on) break; await p.waitForTimeout(400); }
    ok(s.on && s.k === 'start', `${n}: the camp stands, Ben's water lesson: ${JSON.stringify(s)}`);
    s = await tapRing(p); const m1 = await menu(p); ok(m1.b.includes('barrel') && !m1.b.includes('farm'), `${n}: now the Rain Barrel is in Build, the Garden Plot still isn't`); await shot(p, n, 'd');
    await p.evaluate(() => { ZH.closeP(); ZH.lesStop(true); });
    /* the gate, after the fence lesson */
    const g0 = await p.evaluate(() => { const S = ZH.S, H = S.hv; if (S.fd) S.fd.ph = 'done'; S.stage = 2; S.lesAt = null; S.hour = 10; S.wood = 99; S.mat = 99; S.tut = Object.assign(S.tut || {}, { start: 1, move: 1, demo: 1, gear: 1, lead: 1, fight: 1 }); S.lesK = Object.assign(S.lesK || {}, { start: 1, move: 1, demo: 1, gear: 1, lead: 1, 'Hold the Line': 1 });
      H.doneK = Object.assign(H.doneK || {}, { start: 1, move: 1, demo: 1, gear: 1, lead: 1, fight: 1 }); H.sent['Hold the Line'] = 1; H.cur = 'Hold the Line'; H.msgs.push({ w: 'Marcus', t: ZH.HV['Hold the Line'].t, k: 'Hold the Line', a: 1 });
      const hq = ZH.hqB(); let e = [...ZH.world.edges.values()].find((q) => q.type === 'wood'); if (!e) { ZH.putEdge('h', hq.x, hq.y + hq.h + 2, 'wood'); ZHWorld.bump(ZH.world); e = [...ZH.world.edges.values()].find((q) => q.type === 'wood'); }
      return { e: e && { s: e.s, x: e.x, y: e.y }, gateIn: false }; });
    const mg = await allChips(p); ok(!mg.w.includes('gate'), `${n}: before Marcus asks, no Gate in Build`);
    for (let i = 0; i < 20; i++) { await p.evaluate(() => { ZH.tutTick(); ZH.hvFlush(); }); await Q.clearCards(p); s = await st(p); if (s.on) break; await p.waitForTimeout(400); }
    ok(s.on && s.k === 'gate' && s.n === '1/4', `${n}: Marcus's gate lesson: ${JSON.stringify(s)}`); await shot(p, n, 'e');
    s = await tapRing(p); ok(s.n === '2/4' && /Gate/.test(s.w), `${n}: 2/4 ${s.w}`);
    s = await tapRing(p); ok(s.n === '3/4', `${n}: 3/4 ${s.w}`);
    const ep = await p.evaluate((e) => { const c = document.querySelector('canvas').getBoundingClientRect(), m = e.s === 'v' ? [e.x, e.y + .5] : [e.x + .5, e.y]; ZH.centerOn(m[0], m[1]); return true; }, g0.e); await p.waitForTimeout(500);
    const pt = await p.evaluate((e) => { const c = document.querySelector('canvas').getBoundingClientRect(), m = e.s === 'v' ? [e.x, e.y + .5] : [e.x + .5, e.y], q = ZH.project(m[0], m[1]); return { x: c.left + q.x, y: c.top + q.y }; }, g0.e);
    await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(600); s = await st(p); await shot(p, n, 'f');
    ok(s.n === '4/4', `${n}: a tap on the fence: ${s.n} ${s.w}`);
    s = await tapRing(p); ok(s.on && /Gate is up/.test(s.w), `${n}: the last card: ${s.w}`); await shot(p, n, 'g');
    await p.click('#lesPlay'); await p.waitForTimeout(500); await p.evaluate(() => ZH.hvFlush());
    const g1 = await p.evaluate((e) => { const k = e.s + ',' + e.x + ',' + e.y, ed = [...ZH.world.edges.values()].find((q) => q.s === e.s && q.x === e.x && q.y === e.y); return { type: ed && ed.type, cur: ZH.S.hv.cur, gateDone: !!ZH.S.hv.doneK.gate, fenceOpen: !ZH.S.hv.doneK['Hold the Line'], on: ZH.lesOn() }; }, g0.e);
    ok(g1.type === 'gate' && g1.gateDone && g1.fenceOpen && g1.cur === 'Hold the Line' && !g1.on, `${n}: the gate stands in the fence, the fence goal stays open: ${JSON.stringify(g1)}`);
    ok(!errs.length, `${n}: no page errors ${JSON.stringify(errs)}`); await p.close();
  }
  await b.close(); console.log(bad ? `tut_fixes_check: ${bad} FAIL` : 'tut_fixes_check: all OK'); process.exit(bad ? 1 : 0);
})();
