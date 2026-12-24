// tools/qa/command_stay_check.js: with Take command on, fighters stay out and follow orders (owner, 23 Dec: "I was playing the boss night, the
// fighter keep going to the camp even when I took command"). The level 9 test town at night, zombies in town:
// tired fighters in bed get up and stay up; a scared fighter in a crowd stands; an order brings someone out of cover; a badly hurt one still goes to be
// treated, refuses an attack order, and walks where they are sent; Hand back gives them their own rules again.
const Q = require('./lib'); let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
(async () => { const b = await Q.launch(), p = await Q.page(b, { film: true, expose: 'cmdState, cmdStart, cmdEnd, cmdCall, cmdTap, cmdFighters, cmdFoes, startHide, retreatCheck, mobZombie, project, centerOn, insideBuilding, chooseFacility, get tk() { return tick; }' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { state: 'attached', timeout: 90000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => document.getElementById('tTT').click()); await p.waitForTimeout(1200); await p.evaluate(() => document.querySelector('[data-tt="9"]').click());
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv.length, null, { timeout: 150000 }); await p.waitForTimeout(4000); await Q.clearCards(p);
  const r = await p.evaluate(() => { window.__film = 1; const S = ZH.S, Z = window.ZHWorld.WALLZONE, W = window.ZHWorld, cx = Math.floor((Z.x0 + Z.x1) / 2), R = {}; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9;
    const IN = ['hide', 'hiding', 'goFacility', 'useFacility', 'goWork', 'work'], heal = () => { for (const q of S.sv) { q.hunger = q.thirst = 10; if (!q.__h && !['away', 'errand'].includes(q.mode)) q.hp = q.max; } };
    const run = (n, f) => { for (let i = 0; i < n; i++) { heal(); ZH.step(3); f && f(i); } };
    S.posts = []; S.z.length = 0; S.hour = 22; S.nextBoss = S.day + 6; S.bossOn = null; for (const q of S.sv) { q.fatigue = 99; q.fear = 0; } run(500, () => { S.z.length = 0; });
    const F = S.sv.filter((q) => ['Guard', 'Police Officer', 'Scavenger'].includes(q.job) && q.mode !== 'away'); R.bed = F.filter((q) => IN.includes(q.mode)).length; R.n = F.length;
    /* one slow, tough zombie standing in town: an attack is on, but far from most of them */
    const t = W.nearestWalkable(ZH.world, cx, Z.y0 + 3); ZH.mobZombie([t.x, t.y]); const z = S.z[S.z.length - 1]; z.hp = z.max = 1e6; const pin = () => { z.w = { x: t.x + .5, y: t.y + .5 }; z.mode = 'idle'; z.target = null; z.stateTicks = 0; };
    pin(); R.on = ZH.cmdStart(); let looks = 0, inside = 0; run(400, (i) => { pin(); if (i < 5) return; for (const q of ZH.cmdFighters()) { looks++; if (IN.includes(q.mode)) inside++; } }); R.idleIn = inside; R.looks = looks; R.why = [...new Set(ZH.cmdFighters().map((q) => q.why))].slice(0, 4);
    /* scared, in a crowd, two down: they do not run */
    for (const o of S.sv) o.noRescueT = 1e9;   /* nobody is called away to carry someone: that comes first by design */
    const q = ZH.cmdFighters().find((o) => !o.carrying && !o.rescuing); q.fear = 100; q.hp = q.max * .6; q.__h = 1; for (let i = 0; i < 9; i++) { ZH.mobZombie([Math.floor(q.w.x), Math.floor(q.w.y)]); const o = S.z[S.z.length - 1]; o.w = { x: q.w.x + Math.cos(i) * .9, y: q.w.y + Math.sin(i) * .9 }; o.hp = o.max = 1e6; o.target = q; }
    R.fear = 0; for (let i = 0; i < 60; i++) { heal(); pin(); q.hp = q.max * .6; q.fear = 100; ZH.step(3); if (['hide', 'hiding', 'goFacility'].includes(q.mode) || q.fleeT > 0) R.fear++; } R.fearFights = ['chase', 'attack', 'recover'].includes(q.mode) || q.mode; S.z = S.z.filter((o) => o === z);
    /* badly hurt: goes to be treated by themselves, refuses to attack, walks where sent */
    q.target = null; q.fear = 0; q.hp = q.max * .1; q.mode = 'chase'; q.target = z; ZH.retreatCheck(q); R.hurtGoes = q.fleeT > 0 && ['goFacility', 'hide', 'free'].includes(q.mode);
    const tap = (w) => { ZH.centerOn(w.x, w.y); const a = ZH.project(w.x, w.y); return a; }; ZH.cmdState().sel = [q.id];
    { const a = tap(z.w); ZH.cmdTap(a.x, a.y - 14); R.refuse = !q.cmd.order; R.say = document.getElementById('say').textContent; }
    { let to = null; for (let d = 3; d < 7 && !to; d++) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const x = Math.floor(q.w.x) + dx, y = Math.floor(q.w.y) + dy; if (W.walkable(ZH.world, x, y) && !W.buildingAt(ZH.world, x, y) && W.findPath(ZH.world, { x: Math.floor(q.w.x), y: Math.floor(q.w.y) }, { x, y }, false, 0)?.length <= 9 && S.sv.every((o) => o === q || Math.hypot(o.w.x - x - .5, o.w.y - y - .5) > 1.2)) { to = { x: x + .5, y: y + .5 }; break; } }
      const a = tap(to); ZH.cmdTap(a.x, a.y); R.ordered = !!q.cmd.moveTo; const at = q.cmd.moveTo && { ...q.cmd.moveTo }; for (let i = 0; i < 400; i++) { heal(); S.z = [z]; pin(); q.hp = q.max * .1; ZH.step(3); } R.off = at ? Math.hypot(q.w.x - at.x, q.w.y - at.y) : 99; R.hurtWhy = [q.why, q.mode, q.cmd && q.cmd.tries, q.hp > 0].join('|'); }
    /* fit again but in cover: an attack order brings them out */
    q.hp = q.max; q.fleeT = 900; q.cmd.at = null; q.mode = 'hiding'; q.hideAt = ZH.world.buildings.find((o) => o.type === 'hq') || ZH.world.buildings[0]; { const a = tap(z.w); ZH.cmdTap(a.x, a.y - 14); ZH.step(6); R.out = q.cmd.order === z && q.target === z && !(q.fleeT > 0); R.outMode = q.mode; } q.__h = 0;
    /* a rescue that is long over does not keep them deaf to orders */
    { const o = S.sv.find((x) => x !== q && x.hp > 0 && x.mode !== 'down'); q.hp = q.max; q.fleeT = 0; q.cmd.order = null; q.cmd.at = null; q.rescuing = o; q.mode = 'goFacility'; q.facility = ZH.world.buildings[0]; q.why = 'Going to bed'; for (let i = 0; i < 5; i++) { pin(); ZH.step(3); } R.stale = !q.rescuing && !IN.includes(q.mode); q.rescuing = null; }
    ZH.cmdEnd(false); R.left = S.sv.some((o) => o.cmd); q.hp = q.max; q.fleeT = 0; ZH.startHide(q, { w: { x: q.w.x + 3, y: q.w.y }, type: 'walker', mode: 'idle' }); R.own = q.mode === 'hide'; return R; });
  ok(r.on, 'command starts'); ok(r.bed > 0, `before it, tired fighters are in bed (${r.bed} of ${r.n})`); ok(r.looks > 100 && r.idleIn === 0, `with no order none of them is in bed, at work or hiding (${r.idleIn} of ${r.looks} looks; ${r.why.join(' / ')})`);
  ok(r.fear === 0 && r.fearFights === true, `scared in a crowd at 60% health they stand and fight (${r.fear} looks away; ${r.fearFights})`); ok(r.hurtGoes, 'at 10% health they fall back'); ok(r.refuse && /too badly hurt/.test(r.say), `and an attack order says why not ("${r.say}")`);
  ok(r.ordered && r.off < 1.5, `but they walk where they are sent and stay there (${r.off.toFixed(2)} tiles off; ${r.hurtWhy})`); ok(r.out, `an attack order brings a fit fighter out of cover (${r.outMode})`); ok(!r.left && r.own, 'after Hand back they decide for themselves again'); ok(!p.errs.length, 'no script errors ' + p.errs.join('; '));
  console.log(bad ? `${bad} FAILED` : 'ALL OK'); await b.close(); process.exit(bad ? 1 : 0); })();
