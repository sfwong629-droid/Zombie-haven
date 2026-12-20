// tools/qa/human_check.js — human behaviour, steps 6 to 11 (owner, 20 Dec 2026: "it should all be very human like").
// Fear sets when people back off and how hurt they fight on; boxed in, they fight; raiders: the jumpy hide, the tight-fisted chase the
// thieves; friends rescue friends; long fights tire; a bad spot is avoided; friends work faster together; a clean fight night → celebration.
// Off with window.ZH_HB = 0. Usage: node tools/qa/human_check.js   (serve the repo on :8765 first)
const Q = require('./lib');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok ' + m); };
(async () => {
  const b = await Q.launch();
  const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'spawn,persOf,BOND,isFighter,insideBuilding,traitRetreat,traitWork' });
  p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e)));
  await Q.newGame(p); await Q.clearCards(p); await p.waitForTimeout(1200); await Q.clearCards(p);
  const r = await p.evaluate(() => { const S = ZH.S, H = window.ZH_HUMAN, out = {};
    S.campAt = 0; S.day = 4; S.hour = 14;
    const set = (s, f) => { const q = JSON.parse(JSON.stringify(ZH.persOf(s))); q.d = { nerve: 0, drive: 0, social: 0, heart: 0, outlook: 0 }; q.habits = []; f(q); s.pers = q; s.trait = null; return s; };
    const zs = []; const Z = (x, y, type = 'walker') => { const z = { type, w: { x, y }, hp: 40, max: 40, mode: 'zchase', target: null, cool: 99, phase: 0 }; S.z.push(z); zs.push(z); return z; };
    const clearZ = () => { for (const z of zs) { const i = S.z.indexOf(z); if (i >= 0) S.z.splice(i, 1); } zs.length = 0; };
    const [a, c, d, e] = S.sv; const outdoor = (s) => { s.mode = 'free'; s.sleeping = false; s.facility = null; s.fleeT = 0; s.hp = s.max; };
    for (const s of S.sv) { s.fear = 0; s.fightT = 0; s.rel = {}; s.partner = null; }
    /* 6: fear */
    set(a, (q) => { q.d.nerve = -1; }); set(c, (q) => { q.d.nerve = 1; }); outdoor(a); outdoor(c);
    a.w = { x: 30.5, y: 30.5 }; c.w = { x: 60.5, y: 60.5 };
    for (const s of [a, c]) for (let k = 0; k < 4; k++) Z(s.w.x + 1 + k * .3, s.w.y + .5);
    out.inside = [ZH.insideBuilding(a), ZH.insideBuilding(c)];
    for (let k = 0; k < 12; k++) { H.hbFear(a); H.hbFear(c); }
    out.fear = [Math.round(a.fear), Math.round(c.fear)]; out.crowdN = [H.hbCrowdN(a), H.hbCrowdN(c), H.hbCrowdN(set(d, () => {}))];
    out.ret = [H.hbRetreat(a), H.hbRetreat(c)]; out.range = [H.hbRange(a), H.hbRange(c)];
    /* fall back: jumpy, 4 on one side */
    let fell = false; for (let k = 0; k < 15 && !fell; k++) { a.i = k; fell = H.hbCrowd(a); }
    out.fall = { fell, mode: a.mode, flee: a.fleeT, why: a.why };
    /* boxed in: one in each quarter */
    clearZ(); outdoor(c); c.fear = 90; c.pers.d.nerve = -1; for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [1.2, .2], [-.3, 1.3], [.4, -1.2]]) Z(c.w.x + dx, c.w.y + dy);
    out.boxed = H.hbBoxed(c); let bx = false; for (let k = 0; k < 15; k++) { c.i = k; bx = H.hbCrowd(c) || bx; } out.box = { fell: bx, why: c.why };
    clearZ();
    /* 7: raiders */
    set(d, (q) => { q.d.nerve = -1; }); d.job = 'Farmer'; set(e, (q) => { q.d.heart = -1; }); e.job = 'Farmer'; const g = S.sv[4] || a; g.job = 'Guard';
    const rz = { type: 'raider', human: true, w: { x: e.w.x + 2, y: e.w.y }, hp: 30, max: 30, mode: 'rsneak', carried: true }, rz2 = { type: 'raider', human: true, w: { x: e.w.x + 1, y: e.w.y }, hp: 30, max: 30, mode: 'rsneak' };
    out.raid = { jumpy: H.hbRaidRole(d, [rz, rz2]), fighter: H.hbRaidRole(g, [rz, rz2]), tight: H.hbRaidRole(e, [rz2, rz]) === rz, fighterIs: ZH.isFighter(g) };
    d.target = rz; out.chase = [H.hbChaseGive(d), H.hbChaseGive(set(c, (q) => { q.d.nerve = 1; }))]; d.target = null;
    S.wary = 0; const m0 = c.sat = 50; H.hbRaidOver(); out.wary = { day: S.wary - S.day, steady: c.sat - m0 };
    /* 8: sticking together */
    const f1 = set(a, () => {}), f2 = c; f1.rel = { [f2.id]: 70 }; f2.rel = { [f1.id]: 70 }; const st = set(d, () => {}); st.rel = {};
    out.rescue = [H.hbRescueSc(f2, f1), H.hbRescueSc(st, f1), H.hbRescueSc(set(e, (q) => { q.d.heart = 1; }), f1), H.hbRescueSc(set(e, (q) => { q.d.social = -1; }), f1)];
    out.helpR = [H.hbHelpR(f2, f1), H.hbHelpR(st, f1)];
    /* 9: tired */
    set(a, () => {}); a.fightT = 3000; out.tired = { dmg: H.hbDmg(a), rec: H.hbRec(a), fresh: H.hbDmg(c) };
    set(c, (q) => { q.d.drive = 1; }); c.fightT = 3000; out.hard = H.hbTired(c);
    S.barkFought = S.day; S.hbDown = 0; a.fatigue = 10; a.fightT = 3000; H.hbDawn(); out.dawn = { fat: a.fatigue, party: S.hbParty === S.day, reset: a.fightT };
    /* 10: memory */
    set(d, (q) => { q.d.nerve = -1; }); d.w = { x: 40.5, y: 40.5 }; H.hbDowned(d); out.mem = { near: H.hbAvoid(d, { x: 42, y: 41 }), far: H.hbAvoid(d, { x: 50, y: 50 }), days: d.pers.bad.until - S.day };
    S.day += 6; out.mem.later = H.hbAvoid(d, { x: 42, y: 41 }); S.day -= 6;
    /* 11: work together */
    const bld = ZH.world.buildings[0]; for (const s of [a, c]) { s.mode = 'work'; s.facility = bld; } a.rel = { [c.id]: 70 }; c.rel = { [a.id]: 70 };
    out.work = [H.hbWorkMul(a), H.hbWorkMul(e)];
    /* off switch */
    a.fear = 90; window.ZH_HB = 0; out.off = { ret: H.hbRetreat(a), range: H.hbRange(a), work: H.hbWorkMul(a), dmg: H.hbDmg(a), avoid: H.hbAvoid(d, { x: 42, y: 41 }) }; delete window.ZH_HB;
    for (const s of S.sv) { s.mode = 'free'; s.facility = null; s.fear = 0; s.fightT = 0; }
    return out; });
  console.log(JSON.stringify(r));
  ok(!r.inside[0] && !r.inside[1], 'both test people are outdoors');
  ok(r.fear[0] >= 70 && r.fear[1] < r.fear[0] * .6, 'four zombies close: the jumpy one is scared, the steady one much less ' + r.fear);
  ok(r.crowdN.join() === '3,7,5', 'backs off from: Jumpy 3, Steady 7, middling 5 ' + r.crowdN);
  ok(r.ret[0] >= 12 && r.ret[1] === 0 && r.range[0] < 1 && r.range[1] === 1, 'scared: falls back hurt sooner and is slower to step in ' + JSON.stringify([r.ret, r.range]));
  ok(r.fall.fell && r.fall.flee > 0 && /falling back/.test(r.fall.why), 'too many close: falls back ' + JSON.stringify(r.fall));
  ok(r.boxed && !r.box.fell && /Boxed in/.test(r.box.why), 'boxed in on every side: fights ' + JSON.stringify(r.box));
  ok(r.raid.fighterIs && r.raid.fighter === null && r.raid.jumpy === 'hide' && r.raid.tight, 'raiders: fighter goes, jumpy hides, tight-fisted goes for the thief with our things ' + JSON.stringify(r.raid));
  ok(r.chase[0] === 300 && r.chase[1] === 600, 'the jumpy give up a raider chase sooner ' + r.chase);
  ok(r.wary.day === 3 && r.wary.steady === -1, 'after a raid: wary for 3 days, steady people take it lightly ' + JSON.stringify(r.wary));
  ok(r.rescue[0] === 10 && r.rescue[1] === 0 && r.rescue[2] === 4 && r.rescue[3] === -4 && r.helpR[0] > r.helpR[1], 'friends and the big-hearted rescue, loners less; friends step in from farther ' + JSON.stringify([r.rescue, r.helpR]));
  ok(r.tired.dmg === .85 && r.tired.rec > 1 && r.tired.fresh === 1 && !r.hard, 'long fights tire (hard workers last longer) ' + JSON.stringify([r.tired, r.hard]));
  ok(r.dawn.fat === 30 && r.dawn.party && r.dawn.reset === 0, 'after a hard night: rest sooner; nobody down → celebration ' + JSON.stringify(r.dawn));
  ok(r.mem.near && !r.mem.far && r.mem.days === 5 && !r.mem.later, 'knocked down at a spot: the jumpy avoid it for 5 days ' + JSON.stringify(r.mem));
  ok(r.work[0] === .05 && r.work[1] === 0, 'friends on the same job work 5% faster ' + r.work);
  ok(r.off.ret === 0 && r.off.range === 1 && r.off.work === 0 && r.off.dmg === 1 && !r.off.avoid, 'ZH_HB = 0 turns it all off ' + JSON.stringify(r.off));
  /* run the game with a horde for a while: no errors */
  await p.evaluate(() => { const S = ZH.S; S.day = 6; for (let k = 0; k < 12; k++) ZH.spawn && ZH.spawn(); });
  await p.waitForTimeout(8000);
  ok(!p.errs.length, 'no page errors ' + p.errs.slice(0, 2).join(' | '));
  await b.close(); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
})();
