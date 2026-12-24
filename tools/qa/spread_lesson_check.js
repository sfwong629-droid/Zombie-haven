// tools/qa/spread_lesson_check.js — 24 Dec (owner: "start step by step lessions try to scatter the tutorial a bit so the player doesn't feel overbearing").
// Phone look, lessons on, three phone sizes and a PC window (src/game/13b-lessons-spread.js):
//  - spacing: after the water nothing for 3 hours, then the gear; the first fight two hours later; the first goal 4 hours after that, not at night; the goal line waits with it;
//  - the fence on day 2 and the gate an hour later, beside the goals; from day 3 (the day before the first boss night) everything is in Build, taught or not;
//  - the clean-up (day 3, bodies lying): 1/3 the pill, 2/3 who goes, 3/3 Send; asked beside the goal, which comes back; then nothing else new that day but the pile:
//    1/2 Light the pile, 2/2 Light it (on the pile's own card); moving on day 4, Demolish on day 5;
//  - bite fever: 1/3 People, 2/3 the one who is sick, 3/3 pickles; or medicine; or nothing to give (read, then tap); Skip brings the goal back; done by hand first: never taught.
// Run: ZH_NOSERVER=1 [ONE=phone] [PART=spread|fever] node tools/qa/spread_lesson_check.js. Pictures: runs/ui_samples/spread_<c1..c4|b1..b3|f1..f4|n3>_<size>.png
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok ' + m); };
const st = (p) => p.evaluate(() => { const c = document.getElementById('lesCard'), r = document.getElementById('lesRing'), q = r && r.style.display !== 'none' ? r.getBoundingClientRect() : null, k = c && c.style.display !== 'none' && c.getBoundingClientRect();
  return { on: ZH.lesOn(), k: c && c.dataset.k, n: c && (c.querySelector('.lsN') || {}).textContent, w: c && (c.querySelector('.lsStep b') || c.querySelector('.lsDone b') || {}).textContent, ring: q && { x: q.left + q.width / 2, y: q.top + q.height / 2 }, paused: ZH.menuPaused(),
    seen: q && k ? (q.top >= k.bottom - 8 || q.bottom <= k.top + 8) && q.top >= -6 && q.bottom <= innerHeight + 6 && q.left >= -6 && q.right <= innerWidth + 6 : null, cur: ZH.S.hv.cur }; });
/* the town is only drawn for a picture: the cloud draws a frame in seconds */
const shot = async (p, n, k) => { await p.evaluate(() => { window.__draw = 1; return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); }); await p.screenshot({ path: path.join(out, `spread_${k}_${n}.png`), timeout: 200000 }); await p.evaluate(() => { window.__draw = 0; }); };
const tapRing = async (p) => { const s = await st(p); if (s.ring) await p.mouse.click(s.ring.x, s.ring.y); await p.waitForTimeout(900); return st(p); };
const at = (p, d, h) => p.evaluate(([d, h]) => { ZH.S.day = d; ZH.S.hour = h; ZH.S.z.length = 0; ZH.ui(); const nf = document.getElementById('nfBox'); if (nf) nf.innerHTML = ''; }, [d, h]);
const tut = async (p) => { await Q.clearCards(p); await p.evaluate(() => { ZH.tutTick(); ZH.hvFlush(); ZH.cleanPill(); }); };
const waitLesson = async (p, k) => { let s; for (let i = 0; i < 24; i++) { await tut(p); await p.waitForTimeout(350); s = await st(p); if (s.k === k) return s; } return s; };
const quiet = async (p) => { let s; for (let i = 0; i < 3; i++) { await tut(p); await p.waitForTimeout(300); s = await st(p); if (s.k) return s; } return s; };   /* nothing new is asked */
const play = async (p) => { await p.click('#lesPlay'); await p.waitForTimeout(400); return st(p); };
const sent = (p) => p.evaluate(() => Object.keys(ZH.S.hv.sent));
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneL', 430, 932], ['pc', 1280, 800]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    console.log(n); const errs = [];
    const p = await Q.page(b, { w, h, look: '', dsf: 2, expose: 'edgePlan, edgePlanTap, mobZombie, lesHid, showBuild, closeP, PF, SCENES, lesOn, menuPaused, hvFlush, tutTick, stageCheck, suggestSpot, cmdFighters, lesStop, guideActive, cleanPill, feverStart, feverHand, saveGame, ui' }); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await Q.newGame(p); await p.waitForTimeout(800); await p.evaluate(() => ZH.hvFlush()); await Q.clearCards(p);
    /* the clock is moved by hand here: no tick of its own, so nobody clears a body or walks off while the check looks */
    await p.evaluate(() => { const R = ZH3D.renderer, r0 = R.render; R.render = function () { return window.__draw || R.getRenderTarget() ? r0.apply(this, arguments) : undefined; };
      window.ZH_LES = 1; ZH.S.sc = { done: Object.fromEntries(Object.keys(ZH.SCENES).map((k) => [k, 1])) }; const S = ZH.S, W = ZH.world, D = ZH.DEFS.barrel, sp = ZH.suggestSpot('barrel'); W.buildings.push({ type: 'barrel', x: sp.x, y: sp.y, w: 1, h: 1, rot: 0, q: D.q, a: D.a, staff: null }); ZHWorld.bump(W);
      S.lesNew = 1; S.z.length = 0; S.kills = 0; S.day = 1; S.hour = 9; S.stage = 1; S.guide = 0; S.introOff = false; S.hvOff = 0; S.tut = { start: 1, camp: 1 }; S.hv = S.hv || { msgs: [], sent: {}, asked: {} }; S.hv.doneK = Object.assign(S.hv.doneK || {}, { start: 1, camp: 1 }); S.hv.sent = { start: 1, camp: 1 }; S.lesK = { start: 1, camp: 1 }; S.lesAt = 24 + 9; S.speed = 0; });
    const sick = (pk, md) => p.evaluate(([pk, md]) => { const S = ZH.S, q = S.sv[2]; delete S.hv.sent.fever; delete S.hv.doneK.fever; delete S.lesK.fever; delete S.tut.fever; for (const v of S.sv) delete v.fever; S.pickles = pk; S.meds = md; ZH.feverStart(q); return q.name; }, [pk, md]);
    let s, q; if (process.env.PART !== 'fever') {
    s = await quiet(p); ok(!s.k, `${n}: water just done: nothing new yet ${JSON.stringify([s.k, await sent(p)])}`);
    await at(p, 1, 12); s = await waitLesson(p, 'gear'); ok(s.k === 'gear', `${n}: three hours later the gear`); await p.click('#lesSkip'); await p.waitForTimeout(300);
    s = await quiet(p); ok(!s.k && !(await sent(p)).includes('lead'), `${n}: not the fight straight after`);
    await at(p, 1, 14); s = await waitLesson(p, 'lead'); ok(s.k === 'lead', `${n}: two hours later the first fight`); await p.click('#lesSkip'); await p.waitForTimeout(300);
    await p.evaluate(() => { ZH.S.kills = 3; ZH.S.z.length = 0; ZH.stageCheck(); ZH.ui(); }); s = await quiet(p); q = await p.evaluate(() => ({ stage: ZH.S.stage, qt: document.getElementById('qt').textContent })); ok(!s.k && q.stage === 2 && !(await sent(p)).includes('Grow Food') && /Look after/.test(q.qt), `${n}: the first goal waits, and so does its line: ${JSON.stringify(q)}`);
    await at(p, 1, 21); s = await quiet(p); ok(!s.k, `${n}: nothing new at night`);
    q = await p.evaluate(() => { ZH.showBuild(); const o = ZH.lesHid('wall:wood'); ZH.closeP(); return o; }); ok(q, `${n}: no fence in Build before it is asked for`);
    await at(p, 2, 7); s = await waitLesson(p, 'Hold the Line'); ok(s.k === 'Hold the Line' && s.n === '1/4', `${n}: the fence on the morning of day 2: ${JSON.stringify(s)}`); await p.click('#lesSkip'); await p.waitForTimeout(300);
    await at(p, 2, 8); s = await waitLesson(p, 'gate'); ok(s.k === 'gate', `${n}: the gate an hour later`); await p.click('#lesSkip'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !ZH.lesHid('wall:wood') && !ZH.lesHid('wall:gate')), `${n}: both are in Build`); await at(p, 2, 9); s = await quiet(p); ok(!s.k, `${n}: then a rest`);
    q = await p.evaluate(() => ZH.S.hv.msgs.map((m) => m.t).join('|')); ok(!/ten pieces of fence|✓ Gate|✓ Hold the Line|✓ Fence/.test(q), `${n}: no thanks for a fence nobody built`);
    await at(p, 2, 13); s = await waitLesson(p, 'Grow Food'); ok(s.k === 'Grow Food' && await p.evaluate(() => ZH.lesHid('tent')), `${n}: Grow Food in the afternoon`); await p.click('#lesSkip'); await p.waitForTimeout(300);
    /* the clean-up */
    await p.evaluate(() => { const S = ZH.S, h0 = ZH.world.buildings.find((q) => ZH.DEFS[q.type].role === 'hq'); S.dead = Array.from({ length: 6 }, (_, i) => ({ i: 900 + i, x: h0.x - 1 + i * .8, y: h0.y - 7 - (i % 2), t: 'walker', d: 1 })); S.bodyN = 950; }); await at(p, 3, 6);
    
    s = await waitLesson(p, 'clean'); ok(s.on && s.n === '1/3' && s.paused && s.seen, `${n}: the clean-up, paused: ${JSON.stringify(s)}`); await shot(p, n, 'c1');
    s = await tapRing(p); ok(s.n === '2/3' && s.seen, `${n}: 2/3 ${s.w} ${JSON.stringify(s.seen)}`); await shot(p, n, 'c2');
    s = await tapRing(p); ok(s.n === '3/3' && /Send \d/.test(s.w) && s.seen, `${n}: 3/3 ${s.w}`); await shot(p, n, 'c3');
    s = await tapRing(p); ok(s.on && /On their way/.test(s.w), `${n}: the last card: ${s.w}`); await shot(p, n, 'c4');
    s = await play(p); q = await p.evaluate(() => ({ crew: (ZH.S.crew || {}).ids, cur: ZH.S.hv.cur, head: ZH.S.hv.head, panel: document.getElementById('infoPanel').classList.contains('show') })); ok(!s.on && !s.paused && q.crew && q.crew.length && q.cur === 'Grow Food' && q.head === 1 && !q.panel, `${n}: people are sent, the goal's ask is back: ${JSON.stringify(q)}`);
    /* the pile, the same day */
    await p.evaluate(() => { const S = ZH.S; S.crew = null; S.dead = []; S.carts = []; S.wood = 40; for (const v of S.sv) { v.clL = null; if (v.mode === 'clean') v.mode = 'free'; } const g = ZH.burnAt(); S.pile = { x: g.x, y: g.y, n: 6, t: [{ i: 1, t: 'walker' }, { i: 2, t: 'walker' }], d: S.day }; });
    await at(p, 3, 9); s = await waitLesson(p, 'burn'); if (s.k !== 'burn') console.log('   ' + JSON.stringify(await p.evaluate(() => { const S = ZH.S; return { pill: (document.getElementById('cleanPill') || {}).textContent, left: ZH.cleanLeft(), pile: S.pile, wood: S.wood, sc: S.sc.cur, tut: S.tut, sent: S.hv.sent, lesK: S.lesK, at: S.lesAt, d: S.day, h: S.hour, z: S.z.map((z) => [z.type, z.hp]), pend: S.hv.pend, card: (document.getElementById('eventModal') || {}).textContent }; }))); ok(s.on && s.n === '1/2' && s.paused && s.seen, `${n}: the pile: ${JSON.stringify(s)}`); await shot(p, n, 'b1');
    s = await tapRing(p); ok(s.n === '2/2' && s.seen, `${n}: 2/2 ${s.w} on the pile's card`); await shot(p, n, 'b2');
    s = await tapRing(p); ok(s.on && /Up in smoke/.test(s.w) && await p.evaluate(() => !!ZH.S.pile.lit), `${n}: lit: ${s.w}`); await shot(p, n, 'b3'); s = await play(p);
    await at(p, 3, 18); s = await quiet(p); ok(!s.k && !(await sent(p)).includes('move'), `${n}: no more extras that day`);
    ok(await p.evaluate(() => { ZH.S.day = 3; const o = ['tent', 'armory', 'gym', 'bench'].every((k) => !ZH.lesHid(k)); return o; }), `${n}: from day 3 everything is in Build, taught or not`);
    /* moving on day 4, Demolish on day 5 */
    await at(p, 4, 9); s = await waitLesson(p, 'move'); ok(s.k === 'move', `${n}: moving on day 4`); await p.click('#lesSkip'); await p.waitForTimeout(300); s = await st(p); ok(s.cur === 'Grow Food', `${n}: skipped: the goal is back (${s.cur})`);
    await at(p, 4, 15); s = await quiet(p); ok(!s.k, `${n}: Demolish not on the same day`); await at(p, 5, 9); s = await waitLesson(p, 'demo'); ok(s.k === 'demo', `${n}: Demolish on day 5`); await p.click('#lesSkip'); await p.waitForTimeout(300);
    } else { await p.evaluate(() => { const S = ZH.S; S.stage = 2; S.tut = { start: 1, camp: 1, gear: 1, lead: 1, clean: 1, move: 1, demo: 1, fence: 1, gate: 1 }; S.lesAt = 99; S.hv.sent['Grow Food'] = 1; S.lesK['Grow Food'] = 1; S.hv.cur = 'Grow Food'; }); }
    /* bite fever */
    if (process.env.PART !== 'spread') {
    await at(p, 6, 7); const nm = await sick(2, 2); s = await waitLesson(p, 'fever'); ok(s.on && s.n === '1/3' && s.paused && s.seen, `${n}: ${nm} is sick: ${JSON.stringify(s)}`); await shot(p, n, 'f1');
    s = await tapRing(p); ok(s.n === '2/3' && s.seen, `${n}: 2/3 ${s.w}`); await shot(p, n, 'f2'); s = await tapRing(p); ok(s.n === '3/3' && /pickles/.test(s.w) && s.seen, `${n}: 3/3 ${s.w} ${s.seen}`); await shot(p, n, 'f3');
    s = await tapRing(p); q = await p.evaluate(() => ({ pk: ZH.S.pickles, f: ZH.S.sv[2].fever })); ok(/Pickles given/.test(s.w) && q.pk === 1 && q.f.pick, `${n}: ${s.w}: ${JSON.stringify(q)}`); await shot(p, n, 'f4'); s = await play(p); ok(!s.on && s.cur === 'Grow Food', `${n}: Play, back to the goal`);
    await at(p, 7, 7); await sick(0, 1); await waitLesson(p, 'fever'); await tapRing(p); s = await tapRing(p); ok(s.n === '3/3' && /medicine/.test(s.w) && s.seen, `${n}: only medicine: ${JSON.stringify(s)}`); await shot(p, n, 'm3'); s = await tapRing(p); ok(/Medicine given/.test(s.w), `${n}: ${s.w}`); await play(p);
    await at(p, 8, 7); await sick(0, 0); await waitLesson(p, 'fever'); await tapRing(p); s = await tapRing(p); ok(s.n === '3/3' && /what can help/.test(s.w) && s.seen, `${n}: nothing to give: ${s.w}`); await shot(p, n, 'n3'); s = await tapRing(p); ok(/Three days in bed/.test(s.w), `${n}: ${s.w}`); await play(p);
    await at(p, 8, 14); await sick(1, 1); await p.evaluate(() => ZH.feverHand('pick', ZH.S.sv[2].id)); s = await quiet(p); ok(!s.k, `${n}: given by hand first: not taught`); }
    /* what the outside reviewer found (24 Dec) */
    if (process.env.PART !== 'spread') {
      await at(p, 9, 7); await sick(1, 1); await p.evaluate(() => { const S = ZH.S; ZH.PF.f = 'fight'; ZH.PF.q = 'zz'; for (let i = 0; S.sv.length < 14; i++) S.sv.push(Object.assign({}, S.sv[0], { id: 700 + i, name: 'Test ' + i })); });
      s = await waitLesson(p, 'fever'); s = await tapRing(p); ok(s.n === '2/3' && s.seen, `${n}: a filtered People list still shows the one who is sick: ${s.n} ${s.w}`); await p.click('#lesSkip'); await p.waitForTimeout(300);
      q = await p.evaluate(() => { const S = ZH.S; S.sv.splice(4); for (const v of S.sv) delete v.fever; return { on: ZH.lesOn(), tick: S.hv.msgs.concat(S.hv.pend || []).slice(-1).some((m) => m.w === 'sys' && /Bite fever/.test(m.t)) }; }); ok(!q.on && !q.tick, `${n}: Skip on the fever lesson, and no tick for it in the chat`);
      await p.evaluate(() => { const S = ZH.S; delete S.hv.sent.burn; delete S.hv.doneK.burn; delete S.lesK.burn; delete S.tut.burn; delete S.tut.clean; S.lesK.clean = 1; S.dead = []; S.carts = []; S.crew = null; S.wood = 40; for (const v of S.sv) v.clL = null; const g = ZH.burnAt(); S.pile = { x: g.x, y: g.y, n: 6, t: [{ i: 1, t: 'walker' }], d: 9 }; S.lesAt = null; });
      await at(p, 9, 12); s = await waitLesson(p, 'burn'); ok(s.k === 'burn', `${n}: cleaned up by hand first: the pile is still taught`); await p.click('#lesSkip'); await p.waitForTimeout(300);
      await p.evaluate(() => { const S = ZH.S; S.pile = null; for (const k of ['gate', 'Go Out There']) { delete S.hv.sent[k]; delete S.hv.doneK[k]; delete S.lesK[k]; } delete S.tut.gate; S.hv.sent['Hold the Line'] = 1; S.lesK['Hold the Line'] = 1; S.lesK['Go Out There'] = 1; S.hv.cur = 'Go Out There'; S.hv.sent['Go Out There'] = 1; S.hv.head = 1; S.lesAt = null; });
      await at(p, 9, 22); s = await waitLesson(p, 'gate'); ok(s.k === 'gate', `${n}: the gate, also after dark`); await p.click('#lesSkip'); await p.waitForTimeout(300); s = await st(p); ok(s.cur === 'Go Out There', `${n}: the goal it sat on is back (${s.cur})`);
      await p.evaluate(() => { const S = ZH.S; S.hv.cur = null; S.guideW = 0; S.lesX = 9; delete S.hv.sent['Grow Food']; delete S.hv.doneK['Grow Food']; delete S.lesK['Grow Food']; ZH.hvSend('Grow Food'); ZH.hvFlush(); }); s = await quiet(p); ok(!s.k, `${n}: asked just before dark: no lesson at night`); await at(p, 10, 7); s = await waitLesson(p, 'Grow Food'); ok(s.k === 'Grow Food', `${n}: it comes in the morning`); await p.click('#lesSkip');
      const mob = (n, human) => p.evaluate(([n, human]) => { const S = ZH.S, q = S.sv[0].w; S.z.length = 0; for (let i = 0; i < n; i++) { const z = ZH.mobZombie([q.x, q.y]); z.human = human; z.w.x = q.x; z.w.y = q.y; if (!S.z.includes(z)) S.z.push(z); } }, [n, human]);
      const wait1 = async () => { for (let i = 0; i < 3; i++) { await p.evaluate(() => { ZH.tutTick(); ZH.hvFlush(); }); await p.waitForTimeout(300); } return st(p); };
      await p.evaluate(() => { const S = ZH.S; delete S.hv.sent.gate; delete S.hv.doneK.gate; delete S.lesK.gate; delete S.tut.gate; S.lesAt = null; }); await at(p, 10, 23); await mob(6, false); s = await wait1(); ok(!s.k && !(await sent(p)).includes('gate'), `${n}: no gate lesson in a night attack`);
      await at(p, 10, 12); await mob(5, true); s = await wait1(); ok(!s.k, `${n}: raiders in town count as an attack`);
      await p.evaluate(() => { const S = ZH.S; S.tut.gate = 1; S.guide = 3; S.guideW = 1; S.hv.cur = null; delete S.hv.sent['A Place to Rest']; delete S.lesK['A Place to Rest']; S.lesAt = 10 * 24 + 8; }); await at(p, 11, 9); await mob(5, false); s = await wait1(); ok(!s.k && (await sent(p)).includes('A Place to Rest'), `${n}: never calm: the goal comes after a day, its lesson waits`);
      await p.evaluate(() => { const S = ZH.S; S.z.length = 0; S.guideW = 0; S.hv.cur = null; S.lesK['A Place to Rest'] = 1; delete S.hv.sent['Hold the Line']; delete S.hv.doneK['Hold the Line']; delete S.tut.fence; S.lesAt = null; }); await at(p, 40, 9); s = await quiet(p); ok(!(await sent(p)).includes('Hold the Line'), `${n}: an old town is not taught the fence`);
      /* the third outside check: Amy sick, no wood, the lock screen, a tap on standing fence, after the ending */
      await at(p, 12, 9); await p.evaluate(() => { const S = ZH.S, q = S.sv.find((x) => /^Amy/.test(x.name)); delete S.hv.sent.fever; delete S.hv.doneK.fever; delete S.lesK.fever; delete S.tut.fever; S.hv.cur = null; S.pickles = 1; S.lesAt = null; ZH.feverStart(q); });
      s = await waitLesson(p, 'fever'); ok(s.k === 'fever' && /^Ben:/.test(await p.evaluate(() => document.querySelector('#lesCard .lsAsk').textContent)), `${n}: Amy is the sick one: Ben asks`); await p.click('#lesSkip'); await p.waitForTimeout(300);
      const fence = () => p.evaluate(() => { const S = ZH.S; for (const v of S.sv) delete v.fever; delete S.hv.sent['Hold the Line']; delete S.hv.doneK['Hold the Line']; delete S.lesK['Hold the Line']; delete S.tut.fence; S.hv.cur = null; S.lesAt = null; });
      await fence(); await p.evaluate(() => { ZH.S.wood = 0; }); await at(p, 4, 8); s = await quiet(p); ok(!s.k, `${n}: no wood: the fence lesson waits`);
      await p.evaluate(() => { ZH.S.wood = 40; const d = document.createElement('div'); d.id = 'lkBox'; document.body.appendChild(d); }); s = await quiet(p); ok(!s.k, `${n}: nothing starts behind the lock screen`); await p.evaluate(() => document.getElementById('lkBox').remove());
      s = await waitLesson(p, 'Hold the Line'); await tapRing(p); await tapRing(p); s = await st(p); if (s.n !== '3/4') s = await tapRing(p); ok(s.n === '3/4', `${n}: the fence, 3/4 ${s.w}`); await shot(p, n, 'w3');
      q = await p.evaluate(() => { const E = [...ZH.world.edges.values()].find((e) => e.type === 'wood' && !e.broken), a = ZH.world.edges.size; ZH.edgePlanTap(E, 'wood'); return { plan: ZH.edgePlan.size, a, seen: (() => { const g = ZH.findGaps(1)[0]; if (!g || !g.edge) return true; const m = ZH.Wd.edgeMid(g.edge), t = ZH.project(m.x, m.y); return t.x > 0 && t.x < innerWidth && t.y > 0 && t.y < innerHeight; })() }; }); s = await st(p); ok(q.plan === 0 && s.n === '3/4' && q.seen, `${n}: a tap on fence that stands takes nothing down, and the gap is in view: ${JSON.stringify(q)}`); await p.click('#lesSkip'); await p.waitForTimeout(300);
      q = await p.evaluate(() => { const S = ZH.S, w = S.won; S.guide = 4; S.guideW = 1; delete S.hv.sent['Scrap Economy']; S.won = { day: 4, score: 1 }; ZH.tutTick(); ZH.hvFlush(); const o = [S.guideW, !!S.hv.sent['Scrap Economy']]; S.won = w; S.hv.cur = null; S.lesK['Scrap Economy'] = 1; return o; }); ok(!q[0] && q[1], `${n}: after the ending the goals go on: ${JSON.stringify(q)}`);
      q = await p.evaluate(() => { ZH.S.guideW = 1; const o = ZH.currentObjective(); ZH.S.guideW = 0; return [o.name, !!o.act]; }); ok(q[0] === 'Look after the Haven' && !q[1], `${n}: the goal page says the same as the goal line while a goal waits`);
    }
    ok(!errs.length, `${n}: no page errors ${JSON.stringify(errs)}`); await p.close();
  }
  await b.close(); console.log(bad ? `spread_lesson_check: ${bad} FAIL` : 'spread_lesson_check: all OK'); process.exit(bad ? 1 : 0);
})();
