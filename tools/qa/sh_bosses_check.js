// tools/qa/sh_bosses_check.js [OUTDIR] — overnight 20 Dec (owner, 19 Dec: "give each a boss or something big to face"): bosses for the Records Office and
// the Dusk Radio Mast, in the Stronghold test only (SHLAB).
// 1. The Records Office (level 18): the Head of Security stands in the top floor's shredding room, is a big Riot zombie with a shield, a main task;
//    the shredders' clock runs twice as fast while he is up and at normal speed once he is down.
// 2. The Mast (level 19): no Ringleader at the start; he comes with the last wave on the path; he walks for the shed; a hold of a minute is not a win
//    while he stands, and is once he is down; left alone at the shed door he smashes it and the visit is lost.
// 3. A strong squad left to itself (auto) finishes both places.
// 4. The real game (no ZH_SHLAB): neither place has a boss, a boss task, or a Ringleader in the last wave.
// Pictures (phone size, zoom 2.5): OUTDIR/bosses-records-head-of-security.png, bosses-mast-ringleader.png. No server needed. Exit 1 on a failure.
const Q = require('./sh_lib'); const path = require('path'), fs = require('fs');
const OUT = process.argv[2] || path.join(__dirname, '..', '..', 'runs', 'strongholds', 'bosses'); fs.mkdirSync(OUT, { recursive: true });
let bad = 0; const fail = (m) => { console.log('FAIL:', m); bad++; }, ok = (m) => console.log('ok:', m);
const done = (p) => p.evaluate(() => { for (const q of document.querySelectorAll('#eventModal button')) if (/^done$/i.test(q.textContent.trim())) q.click(); });
/* run the auto squad until the visit ends, giving the orders a player must give (the probe's way) */
const autoRun = (p) => p.evaluate(async () => { const H = ZH.S.sh, orders = H.plan.botOrders || []; for (let i = 0; i < 60 * 60 * 9 && ZH.S.sh === H && H.phase !== 'done'; i += 60) { ZH.step(60); if (ZH.S.sh !== H) break;
    for (const s of H.units) if (s.hp > 0 && s.use == null && s.carry == null && !s.moveTo) { const ti = H.things.findIndex((t) => (t.use || t.carry) && !t.done && t.carried == null && !t.delivered && orders.includes(t.task) && !H.units.some((u) => u.use === H.things.indexOf(t)) && (!t.need || H.things.filter((q) => q.task === t.need).every((q) => q.done))); if (ti >= 0 && (i / 60) % 7 === 0) { s.use = ti; break; } } }
  await window.__card(); const txt = [...document.querySelectorAll('#eventModal .evBox, .evBox')].map((e) => e.textContent).join(' | '); return { won: /PRACTICE: CLEARED/.test(txt), secs: Math.round(H.t / 60), bossDown: !!H.bossDown, tasks: H.tasks.map((T) => T.label + (T.done ? ' ✓' : ' ✗')).join('; ') }; });

(async () => { const b = await Q.launch();
  /* ---------- the Stronghold test ---------- */
  const p = await Q.open(b, { w: 390, h: 844, expose: 'SH_DOORS, shShedSpot' }); await p.addInitScript(() => { window.ZH_SHLAB = true; }); await Q.newGame(p); await p.evaluate(() => { ZH.S.shCoached = true; });
  // 1. Records Office
  let r = await Q.practice(p, 'records', 18, 6, true); if (!r.ok) fail('records: no start ' + r.why);
  await p.waitForTimeout(600); await Q.clearCards(p);
  const rec = await p.evaluate(() => { const H = ZH.S.sh, P = H.plan, F = P.floors, z = H.zs.find((q) => q.boss), [rx] = P.rooms[P.bossRoom];
    const out = { F, bossRoom: P.bossRoom, name: P.names[P.bossRoom], top: rx >= (F - 1) * 9, z: z && { type: z.type, name: z.name, big: z.big, shield: !!z.shield, room: z.room, hp: z.hp }, task: H.tasks.find((T) => T.k === 'boss' && !T.opt) };
    const c0 = H.clock; for (let i = 0; i < 10; i++) ZH.step(60); out.fast = (c0 - H.clock) / 600; out.shredFast = !!H.shredFast;
    z.hp = 0; ZH.step(5); const c1 = H.clock; for (let i = 0; i < 10; i++) ZH.step(60); out.slow = (c1 - H.clock) / 600; out.down = !!H.bossDown; out.taskDone = !!(H.tasks.find((T) => T.k === 'boss') || {}).done; return out; });
  if (!rec.z || rec.z.type !== 'riot' || !rec.z.shield || !(rec.z.big >= 1.5) || rec.z.room !== rec.bossRoom) fail('records: the head of security should be a big Riot zombie with a shield in the boss room ' + JSON.stringify(rec));
  else if (rec.bossRoom !== `b${rec.F - 1}` || !rec.top || !/Shredding Room/.test(rec.name)) fail('records: the boss room should be the top floor\'s shredding room ' + JSON.stringify(rec));
  else ok(`records: ${rec.z.name} (${rec.z.hp} health, big ${rec.z.big}, shield) guards "${rec.name}" on the top floor (floor ${rec.F})`);
  if (!rec.task || !/head of security/i.test(rec.task.label)) fail('records: "Put down the head of security" should be a main task'); else ok(`records: main task "${rec.task.label}"`);
  if (!(rec.fast > 1.9 && rec.fast < 2.1) || !(rec.slow > .95 && rec.slow < 1.05) || !rec.down || !rec.taskDone) fail(`records: the shred clock should run x2 while he is up and x1 after (x${rec.fast} then x${rec.slow}, down ${rec.down}, task ${rec.taskDone})`);
  else ok(`records: the shred clock runs x${rec.fast.toFixed(2)} while he is up, x${rec.slow.toFixed(2)} once he is down, and his task is done`);
  await p.evaluate(() => { ZH.S.sh = null; }); await Q.clearCards(p);
  // the picture: the squad in the shredding room with him
  r = await Q.practice(p, 'records', 18, 6, true, { auto: false }); await p.waitForTimeout(600); await Q.clearCards(p); await p.evaluate(() => { for (const e of document.querySelectorAll('#eventModal')) e.style.display = 'none'; });
  await p.evaluate(() => { const H = ZH.S.sh, P = H.plan, [x0, y0, w, h] = P.rooms[P.bossRoom], z = H.zs.find((q) => q.boss); H.doors.forEach((d) => { if (!d.locked) d.open = true; }); H.rev[P.bossRoom] = 1; H.woke[P.bossRoom] = 1; const lf = 'land' + (P.floors - 1); H.rev[lf] = 1;
    H.zs = H.zs.filter((q) => q.boss || q.room === P.bossRoom); z.w = ZH.shWorld(x0 + 2.2, y0 + 1.2); z.mode = 'idle'; const sp = [[.2, .9], [.3, 2], [1.2, 2.6], [2.4, 2.6], [3.4, 2.2], [3.5, 1]]; H.units.forEach((u, i) => { u.w = ZH.shWorld(x0 + sp[i][0], y0 + sp[i][1]); u.moveTo = null; u.path = null; });
    z.hp = Math.round(z.max * .72); H.cx = z.w.x + 1; H.cy = z.w.y + .2; H.cz = 2.5; H.free = true; ZH.shPanel && ZH.shPanel(); });
  await p.waitForTimeout(2600); await Q.shot(p, path.join(OUT, 'bosses-records-head-of-security.png'));
  const recBar = await p.evaluate(() => (document.querySelector('#shTop .shBoss') || {}).textContent || ''); if (!/Head of Security/.test(recBar)) fail('records: the boss bar should show The Head of Security: ' + recBar); else ok('records: the boss bar shows ' + recBar.trim());
  await p.evaluate(() => { ZH.S.sh = null; }); await Q.clearCards(p);
  // the picture: the Ringleader at the shed door, the squad on him
  r = await Q.practice(p, 'mast', 19, 6, true, { auto: false }); await p.waitForTimeout(600); await Q.clearCards(p); await p.evaluate(() => { for (const e of document.querySelectorAll('#eventModal')) e.style.display = 'none'; });
  await p.evaluate(() => { const H = ZH.S.sh, P = H.plan, lw = P.waves[P.waves.length - 1], ti = H.things.findIndex((t) => t.task === 'line'); H.rev = Object.fromEntries(Object.keys(P.rooms).map((k) => [k, 1])); H.woke = { ...H.rev }; for (const z of H.zs) z.hp = 0; P.waves.forEach((w) => { if (w !== lw) w.sent = true; }); H.things[ti].done = true; for (const T of H.tasks) if (T.k === 'use' && !T.opt) { T.done = true; H.things.forEach((q) => { if (q.task === T.id) q.done = true; }); } H.hold = { on: true, thing: ti, p: lw.onHold };
    ZH.step(30); for (const q of H.zs) if (!q.boss) q.hp = 0; H.zs = H.zs.filter((q) => q.boss || q.hp > 0); const z = H.zs.find((q) => q.boss), at = ZH.shShedSpot(H); z.w = { x: at.x - .9, y: at.y + .2 }; z.hp = Math.round(z.max * .64); H.shed.hp = 96;
    const sp = [[-.6, 1.4], [.6, 1.3], [-1.9, .9], [-2.2, -.4], [.4, -1.1], [-1.2, -1.3]]; H.units.forEach((u, i) => { u.w = { x: z.w.x + sp[i][0], y: z.w.y + sp[i][1] }; u.moveTo = null; u.path = null; }); H.cx = z.w.x + 1.2; H.cy = z.w.y + .4; H.cz = 2.5; H.free = true; ZH.shPanel && ZH.shPanel(); });
  await p.waitForTimeout(2600); await Q.shot(p, path.join(OUT, 'bosses-mast-ringleader.png'));
  const mBar = await p.evaluate(() => (document.querySelector('#shTop .shBoss') || {}).textContent || ''); if (!/Ringleader/.test(mBar)) fail('mast: the boss bar should show the Ringleader: ' + mBar); else ok('mast: the boss bar shows ' + mBar.trim());
  await p.evaluate(() => { ZH.S.sh = null; }); await Q.clearCards(p);
  if (process.env.PICS_ONLY) { await b.close(); process.exit(0); }
  // 2. the Mast
  r = await Q.practice(p, 'mast', 19, 6, true); if (!r.ok) fail('mast: no start ' + r.why); await p.waitForTimeout(600); await Q.clearCards(p);
  const mast = await p.evaluate(() => { const H = ZH.S.sh, P = H.plan, lw = P.waves[P.waves.length - 1], ti = H.things.findIndex((t) => t.task === 'line'), out = { atStart: H.zs.some((z) => z.boss), lastWaveBoss: !!lw.boss, lastAt: lw.onHold, from: lw.from, tasks: H.tasks.map((T) => T.label) };
    for (const z of H.zs) z.hp = 0; for (const u of H.units) u.w = ZH.shWorld(...P.at(16, 2)); H.hold = { on: true, thing: ti, p: lw.onHold - 3 }; P.waves.forEach((w) => { if (w !== lw) w.sent = true; }); H.things[ti].done = true; for (const T of H.tasks) if (T.k === 'use' && !T.opt) { T.done = true; H.things.forEach((q) => { if (q.task === T.id) q.done = true; }); }
    ZH.step(60); out.before = H.zs.some((z) => z.boss && z.hp > 0); for (let k = 0; k < 40 && !H.zs.some((q) => q.boss); k++) ZH.step(10); const z = H.zs.find((q) => q.boss); out.after = !!z; if (!z) return out; out.room = ZH.shRoomAt(z.w);
    out.m = P.route.filter((r) => /^path/.test(r)).length; out.name = z.name; out.big = z.big; const at = ZH.shShedSpot(H), d0 = Math.hypot(z.w.x - at.x, z.w.y - at.y);
    let k = 0; for (; k < 60 && Math.hypot(z.w.x - at.x, z.w.y - at.y) > .5; k++) { for (const u of H.units) u.w = ZH.shWorld(...P.at(1.5, 20)); ZH.step(30); } out.reach = Math.hypot(z.w.x - at.x, z.w.y - at.y) <= .5 ? Math.round(k / 2) : null; out.d0 = d0;
    H.hold.p = 61; for (const q of H.zs) if (!q.boss) q.hp = 0; ZH.step(60 * 2); out.holdDoneWhileUp = H.tasks.find((T) => T.k === 'hold').done; out.endedWhileUp = H.phase === 'done' || ZH.S.sh !== H; return out; });
  if (mast.atStart || !mast.lastWaveBoss || mast.from !== 'path') fail('mast: the Ringleader should not be there at the start and should come with the last wave, up the path ' + JSON.stringify(mast));
  else if (mast.before || !mast.after) fail('mast: the Ringleader should arrive when the last wave is due ' + JSON.stringify(mast));
  else ok(`mast: ${mast.name} (big ${mast.big}) is not there at the start and comes up the path with the last wave (at ${mast.lastAt} s of the hold)`);
  if (mast.reach == null || mast.room !== 'bend') fail('mast: the Ringleader should come up the last bend of the path and walk to the shed door ' + JSON.stringify(mast)); else ok(`mast: he comes up the last bend and walks to the shed door by himself (${mast.d0.toFixed(1)} tiles away, there in ${mast.reach} s)`);
  if (!mast.holdDoneWhileUp || mast.endedWhileUp) fail('mast: a held minute with the Ringleader up should not end the visit ' + JSON.stringify(mast)); else ok('mast: the minute is held but the visit goes on while the Ringleader stands (tasks: ' + mast.tasks.join('; ') + ')');
  const kill = await p.evaluate(async () => { const H = ZH.S.sh; const z = H.zs.find((q) => q.boss); z.hp = 0; ZH.step(60); await window.__card(); const txt = [...document.querySelectorAll('#eventModal .evBox, .evBox')].map((e) => e.textContent).join(' | '); return { won: /PRACTICE: CLEARED/.test(txt), ended: ZH.S.sh !== H }; });
  if (!kill.won) fail('mast: putting the Ringleader down after the minute should win ' + JSON.stringify(kill)); else ok('mast: once he is down, the hold is won');
  await done(p); await Q.clearCards(p);
  // the shed: left alone at the door he smashes it and the visit is lost
  r = await Q.practice(p, 'mast', 19, 6, true); await p.waitForTimeout(400); await Q.clearCards(p);
  const shed = await p.evaluate(async () => { const H = ZH.S.sh, P = H.plan, lw = P.waves[P.waves.length - 1], ti = H.things.findIndex((t) => t.task === 'line'); for (const z of H.zs) z.hp = 0; P.waves.forEach((w) => { if (w !== lw) w.sent = true; }); H.things[ti].done = true; for (const T of H.tasks) if (T.k === 'use' && !T.opt) { T.done = true; H.things.forEach((q) => { if (q.task === T.id) q.done = true; }); } H.hold = { on: true, thing: ti, p: lw.onHold };
    ZH.step(30); const z = H.zs.find((q) => q.boss); for (const q of H.zs) if (!q.boss) q.hp = 0; z.w = { ...ZH.shShedSpot(H) }; for (const u of H.units) u.w = ZH.shWorld(...P.at(1.5, 20)); const hp0 = H.shed.hp; let t = 0;
    for (; t < 60 * 90 && ZH.S.sh === H && H.phase !== 'done'; t += 30) { ZH.step(30); for (const u of H.units) u.w = ZH.shWorld(...P.at(1.5, 20)); }
    await window.__card(); const txt = [...document.querySelectorAll('#eventModal .evBox, .evBox')].map((e) => e.textContent).join(' | '); return { hp0, hp: H.shed.hp, secs: Math.round(t / 60), lost: /PRACTICE OVER/.test(txt) }; });
  if (!(shed.hp <= 0) || !shed.lost) fail('mast: the Ringleader left at the shed should break it and lose the visit ' + JSON.stringify(shed)); else ok(`mast: left alone at the door he breaks the shed (${shed.hp0} health) in ${shed.secs} s and the visit is lost`);
  await done(p); await Q.clearCards(p);
  // 3. a strong squad left to itself finishes both
  for (const [m, lv] of [['records', 18], ['mast', 19]]) { await Q.practice(p, m, lv, 6, true); await p.waitForTimeout(300); await Q.clearCards(p); const a = await autoRun(p);
    if (!a.won || !a.bossDown) fail(`${m}: the strong squad left to itself should finish it with the boss down ${JSON.stringify(a)}`); else ok(`${m}: a strong squad left to itself wins in ${a.secs} s (${a.tasks})`); await done(p); await Q.clearCards(p); }
  if (p.errs && p.errs.length) fail('page errors (test): ' + p.errs.slice(0, 3).join(' | '));
  await p.close();

  /* ---------- the real game ---------- */
  const g = await Q.open(b, { w: 390, h: 844 }); await Q.newGame(g); await g.evaluate(() => { ZH.S.shCoached = true; });
  const real = await g.evaluate(() => { const out = {}; for (const [m, lv] of [['records', 18], ['mast', 19]]) { const P = ZH.shMakePlan(m, lv); out[m] = { boss: !!P.boss, bossRoom: P.bossRoom, bossTask: P.tasks.some((T) => T.k === 'boss'), waveBoss: (P.waves || []).some((w) => w.boss), names: Object.values(P.names).filter((n) => /Shredding/.test(n)).length, route: P.route.length }; } return out; });
  if (Object.values(real).some((q) => q.boss || q.bossRoom || q.bossTask || q.waveBoss || q.names) || real.records.route !== 1) fail('the real game should have no boss in either place ' + JSON.stringify(real)); else ok('real game: no boss, boss room, boss task or Ringleader wave in the Records Office or the Mast');
  for (const [m, lv] of [['records', 18], ['mast', 19]]) { await Q.practice(g, m, lv, 6, true); await g.waitForTimeout(300); await Q.clearCards(g);
    const z = await g.evaluate(() => { const H = ZH.S.sh, lw = (H.plan.waves || []).slice(-1)[0], ti = H.things.findIndex((t) => t.task === 'line'); if (lw) { for (const q of H.zs) q.hp = 0; H.plan.waves.forEach((w) => { w.sent = w !== lw; }); H.things[ti].done = true; H.hold = { on: true, thing: ti, p: lw.onHold }; ZH.step(120); }
      return { boss: H.zs.some((q) => q.boss), shed: !!H.shed, clockStep: (() => { if (H.clock == null || H.shredF == null) return null; const c0 = H.clock; ZH.step(600); return (c0 - H.clock) / 600; })() }; });
    if (z.boss || z.shed || (z.clockStep != null && Math.abs(z.clockStep - 1) > .05)) fail(`real game ${m}: unchanged expected ${JSON.stringify(z)}`); else ok(`real game ${m}: no boss in play${z.clockStep != null ? ', shred clock x' + z.clockStep.toFixed(2) : ''}`);
    await g.evaluate(() => { ZH.S.sh = null; }); await Q.clearCards(g); }
  for (const m of ['records', 'mast']) { await Q.practice(g, m, m === 'records' ? 18 : 19, 6, true); await g.waitForTimeout(300); await Q.clearCards(g); const a = await autoRun(g); if (!a.won) fail(`real game ${m}: the strong squad should still win ${JSON.stringify(a)}`); else ok(`real game ${m}: a strong squad left to itself still wins in ${a.secs} s (${a.tasks})`); await done(g); await Q.clearCards(g); }
  if (g.errs && g.errs.length) fail('page errors (real): ' + g.errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? `FAIL: ${bad} problem(s)` : 'ok: the Records Office and the Mast have their bosses in the Stronghold test, and the real game is unchanged'); process.exit(bad ? 1 : 0); })();
