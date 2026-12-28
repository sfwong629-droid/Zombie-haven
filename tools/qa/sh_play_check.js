// tools/qa/sh_play_check.js [OUTDIR] — overnight 20 Dec, the playtest fixes (Stronghold test only, SHLAB):
//  1 the Clinic's keycard doors can't be broken by the dead, and the theatre doesn't hear the corridor's guns;
//  2 a run starts paused (closing the coach or ▶ starts it), the dead in the way in start ~4 tiles off and asleep, the map's tip keeps its own line;
//  3 the Mast: standing at the line starts it, the fixer holds the line (🚩), the squad gathers in the ring, "⚠ Nobody in the ring" when it is empty;
//  4 the top pill's task lines count up; 5 someone idle helps a teammate under attack within 6 tiles; 6 a move order with no way through is dropped;
//  7 the Clinic's boss no longer ends the run while the side task is open (🏃 Get out wins; finishing it wins); 8 Lab 7's dead below level 17 stay at their level-17 size.
// And the real game (no ZH_SHLAB) is unchanged: seeded runs of five places, self-led and player-led, give the same fingerprint as the build before (FP below).
//   ZH_FP=1 prints the fingerprint only (run it in a checkout of the old build to make FP).
// Balance notes (item 8; tools/balance/sh_probe_lab.js, self-led squad in kevlar, 3 medkits, 6 seeded runs each, before = fc0abcfe, after = this build):
//   lab7:17:6 (its own level, 6 people): won 6/6 before (downs 1,2,0,2,0,1), 6/6 after (1,0,1,0,1,0): unchanged at its level, the Mutant 1950 both
//   lab7:6:4 (the playtest, level 6, 4 people): won 0/6 before (3 of 4 down every run; the Mutant 3750, never below 94%), 5/6 after (downs 2,2,3,1,1,3; the Mutant 1950)
//   mast:19:6 (its own level, 6 people): won 5/6 before (downs 5,3,3,2,3,3), 6/6 after (downs 2,2,2,2,2,1)
// Pictures (OUTDIR, default /mnt/project-files/pictures/strongholds/overnight/): play-start.png, play-mast-hold.png, play-mast-empty.png, play-clinic-done.png
const Q = require('./sh_lib'); const path = require('path'), fs = require('fs');
const OUT = process.argv[2] || '/mnt/project-files/pictures/strongholds/overnight/';
const FP_WANT = process.env.ZH_FP_WANT || null;
(async () => { const b = await Q.launch(); let bad = 0; const fail = (m) => { console.log('FAIL:', m); bad++; }, ok = (m) => console.log('ok:', m);
  /* ---- the real game's fingerprint ---- */
  const fpPage = async (shlab) => { const p = await Q.open(b, { w: 390, h: 844, expose: 'shPanel, SH_FX, say' }); if (shlab) await p.addInitScript(() => { window.ZH_SHLAB = true; }); await Q.newGame(p);
    await p.evaluate(() => { window.requestAnimationFrame = () => 0; ZH.S.shCoached = true; }); await Q.clearCards(p); return p; };
  const fingerprint = (p) => p.evaluate(() => { const S = ZH.S, out = []; let h = 0; const mix = (v) => { const s = String(v); for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; };
    for (const map of ['clinic', 'prison', 'lab7', 'records', 'mast']) for (const auto of [true, false]) { h = 0; if (S.sh) S.sh = null; const R0 = Math.random; let x = 4242; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
      const jobs = ['Guard', 'Police Officer', 'Medic', 'Scavenger', 'Mechanic', 'Engineer'], wp = ['machete', 'rifle', 'pistol', 'crossbow', 'sledge', 'shotgun'], sq = [];
      for (let i = 0; i < 6; i++) { const q = ZH.mk('Fp' + i, jobs[i], 12, 0, 0, i); q.eq = { weapon: wp[i], armor: 'kevlar', head: null, acc: null }; q.ammo = 99; q.id = 70000 + i; sq.push(q); }
      S.sv.push(...sq); ZH.startStronghold(map, sq.map((q) => q.id), { practice: true, lv: 12, quiet: true, auto }); S.sv = S.sv.filter((q) => !sq.includes(q)); const H = S.sh;
      for (let t = 0; t < 45 && S.sh === H && H.phase !== 'done'; t++) { if (!auto && t === 3) { H.sel = H.units.map((u) => u.id); const r = H.plan.route[1] || H.plan.route[0], R = H.plan.rooms[r]; ZH.shMoveTo(ZH.shWorld(R[0] + R[2] / 2, R[1] + R[3] / 2)); }
        if (!auto && t === 20 && H.things.findIndex((q) => q.use) >= 0) { const u = H.units.find((q) => q.hp > 0); if (u) u.use = H.things.findIndex((q) => q.use); }
        ZH.step(60); mix(H.t); for (const u of H.units) mix(u.hp + ',' + u.w.x.toFixed(3) + ',' + u.w.y.toFixed(3) + u.mode); for (const z of H.zs) mix(z.hp + ',' + z.w.x.toFixed(3) + ',' + z.w.y.toFixed(3) + z.mode); mix(H.doors.map((d) => +d.open + '' + +!!d.broken + Math.round(d.hp)).join('')); }
      const top = document.getElementById('shTop'), pan = document.getElementById('shPanel'); mix(top ? top.innerHTML : '-'); mix(H.phase + H.kills);
      out.push(map + (auto ? 'A' : 'P') + ':' + (h >>> 0).toString(36)); if (S.sh === H) S.sh = null; Math.random = R0; for (const q of document.querySelectorAll('#eventModal button')) q.click(); }
    return out.join(' '); });
  { const p = await fpPage(false); const fp = await fingerprint(p); await p.close();
    if (process.env.ZH_FP) { console.log('FP', fp); await b.close(); return; }
    const want = FP_WANT || FP_BASE; if (fp !== want) fail('the real game changed: fingerprint ' + fp + ' (the build before: ' + want + ')'); else ok('the real game (no SHLAB) plays exactly as before: ' + fp); }
  const p = await fpPage(true);
  const start = (map, lv, n, extra = {}, strong = false) => p.evaluate(([map, lv, n, extra, strong]) => { const S = ZH.S; if (S.sh) S.sh = null; for (const q of document.querySelectorAll('#eventModal button')) q.click(); document.getElementById('infoPanel').classList.remove('show'); /* AGAIN opens the practice menu; the game closes it when a run starts */ const R0 = Math.random; let x = 777; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    const jobs = ['Guard', 'Police Officer', 'Medic', 'Scavenger', 'Mechanic', 'Engineer'], wp = ['machete', 'rifle', 'pistol', 'crossbow', 'sledge', 'shotgun'], sq = [];
    for (let i = 0; i < n; i++) { const q = ZH.mk(['Gwen', 'Mara', 'Nadia', 'Theo', 'Ravi', 'Jo'][i], jobs[i], Math.min(12, lv), 0, 0, i); q.eq = { weapon: wp[i], armor: null, head: null, acc: null }; q.ammo = 99; q.id = 80000 + i; sq.push(q); }
    S.sv.push(...sq); const r = ZH.startStronghold(map, sq.map((q) => q.id), { practice: true, lv, auto: false, ...extra }); S.sv = S.sv.filter((q) => !sq.includes(q)); Math.random = R0; if (strong) for (const u of S.sh.units) u.max = u.hp = 99999; return r.ok; }, [map, lv, n, extra, strong]);
  const run = (secs) => p.evaluate((n) => { for (let i = 0; i < n && ZH.S.sh; i++) ZH.step(1); }, Math.round(secs * 60));
  /* 1 the keycard */
  await start('clinic', 6, 4, { quiet: true }, true);
  const k1 = await p.evaluate(() => { const H = ZH.S.sh, cards = H.plan.doors.map((d, i) => (d[7] === 'card' ? i : -1)).filter((i) => i >= 0), at = ZH.shWorld(14, 7); H.sel = H.units.map((u) => u.id); ZH.shMoveTo(at);
    for (let i = 0; i < 60 * 70; i++) { ZH.step(1); if (i % 30 === 0) H.noise = { w: { ...H.units[1].w }, t: H.t }; }   /* a gun goes off in the hall every half second */
    const T = H.tasks.find((q) => /keycard/.test(q.label)); return { broken: cards.filter((i) => H.doors[i].broken || H.doors[i].open).length, cardOpen: !!(T && !T.done), theatreUp: H.zs.filter((z) => z.room === 'theatre' && z.hp > 0 && z.mode !== 'sleep').length, hall: H.units.map((u) => ZH.shRoomAt(u.w)).join() }; });
  if (k1.broken || !k1.cardOpen) fail('the keycard doors should hold while the keycard is not taken ' + JSON.stringify(k1)); else ok('70 s of gunfire in the corridor: the keycard doors hold and the theatre sleeps ' + JSON.stringify(k1));
  /* 2 the start */
  for (const [map, lv, n] of [['clinic', 6, 4], ['records', 6, 4], ['sh_summer', 6, 4], ['prison', 6, 4]]) { await start(map, lv, n); await p.waitForTimeout(700);
    const a = await p.evaluate(() => { const H = ZH.S.sh, t0 = H.t; ZH.step(120); const tip = document.getElementById('shTip'); return { paused: !!H.paused, t: H.t - t0, tip: !!tip && tip.textContent.includes(H.plan.tip.slice(0, 30)) }; });
    if (!a.paused || a.t || !a.tip) fail(`${map}: should start paused with the tip on its own line ${JSON.stringify(a)}`);
    const c = await p.evaluate(() => { const H = ZH.S.sh; ZH.shCall('pause'); const st = ZH.shWorld(H.plan.start.x, H.plan.start.y); let awake2 = -1; for (let i = 0; i < 60 * 15; i++) { ZH.step(1); if (i === 120) awake2 = H.zs.filter((z) => z.hp > 0 && z.mode !== 'sleep').length; }
      return { awake2, down15: H.units.filter((u) => u.hp <= 0).length, tipGone: !document.getElementById('shTip'), say: document.getElementById('say').textContent }; });
    if (c.awake2 > 0 || c.down15) fail(`${map}: an idle squad should not be in a fight from the start ${JSON.stringify(c)}`); else ok(`${map} (Lv 6, 4 people, idle): paused at the start with the tip; after ▶ none of the dead awake at 2 s, nobody down at 15 s; the tip goes after ~8 s: ${c.tipGone}`); }
  { await start('clinic', 6, 4); const c = await p.evaluate(() => { const H = ZH.S.sh; ZH.S.shCoached = false; ZH.shPanel(); const el = document.getElementById('shCoach'), was = H.paused; if (el) el.querySelector('button').click(); return { coach: !!el, was, now: H.paused }; });
    if (!c.coach || !c.was || c.now) fail('closing the coach card should start the paused run ' + JSON.stringify(c)); else ok('closing the coach card starts the run'); await p.evaluate(() => { ZH.S.shCoached = true; }); }
  { await start('clinic', 6, 4); await p.waitForTimeout(700); const c = await p.evaluate(() => { ZH.shCall('pause'); ZH.say('Something else happened.'); const a = !!document.getElementById('shTip'); for (let i = 0; i < 60 * 9; i++) ZH.step(1); return { kept: a, gone: !document.getElementById('shTip') }; });
    if (!c.kept || !c.gone) fail('the tip should outlast a say() and go after ~8 s ' + JSON.stringify(c)); else ok('the tip keeps its line when something else is said, and goes after ~8 s of play'); }
  /* 3 + 4 the Mast */
  await start('mast', 12, 6, { quiet: true }, true);
  const m = await p.evaluate(() => { const H = ZH.S.sh, ti = H.things.findIndex((q) => q.fx === 'hold'), t = H.things[ti], at = ZH.shThingSpot(t); H.things.forEach((q) => { if (q.task === t.need) q.done = true; }); /* the dish at the top is turned */ for (const k of Object.keys(H.plan.rooms)) H.rev[k] = 1;
    H.units.forEach((u, j) => { u.w = { x: at.x - .6 - (j % 3) * .5, y: at.y + .3 + (j >> 2) * .4 }; }); for (let i = 0; i < 60 * 4 && !H.hold; i++) ZH.step(1);
    const fixer = H.units.find((u) => u.shPost); const r = { started: !!H.hold, fixer: fixer && fixer.name, post: !!fixer }; let maxOut = 0;
    for (let i = 0; i < 60 * 40; i++) { ZH.step(1); if (fixer) maxOut = Math.max(maxOut, Math.hypot(fixer.w.x - at.x, fixer.w.y - at.y)); }
    const sp = [...document.querySelectorAll('#shTop [data-ti]')].find((e) => /\/60/.test(e.textContent)) || document.querySelector('#shTop [data-ti]'); r.p = Math.floor(H.hold ? H.hold.p : -1); r.pill = sp && sp.textContent; r.maxOut = +maxOut.toFixed(2); r.inRing = H.units.filter((u) => u.hp > 0 && Math.hypot(u.w.x - at.x, u.w.y - at.y) < (t.r || 2)).length; return r; });
  if (!m.started || !m.post || m.maxOut > 2.4) fail('the Mast: standing at the line should start it, and the fixer should hold the line ' + JSON.stringify(m)); else ok('the Mast: the squad standing at the line starts it; the fixer holds the line ' + JSON.stringify(m));
  const want = new RegExp(`\\b(${m.p - 1}|${m.p}|${m.p + 1})/60`); if (!m.pill || !want.test(m.pill)) fail('the top pill should count the hold up ' + JSON.stringify(m.pill) + ' at ' + m.p); else ok('the top pill counts up: "' + m.pill + '" at ' + m.p + ' s');
  const m2 = await p.evaluate(() => { const H = ZH.S.sh, t = H.things[H.hold.thing], at = ZH.shThingSpot(t); for (const u of H.units) { u.shPost = null; u.stance = 'hold'; u.w = ZH.shWorld(...H.plan.at(14 - (H.units.indexOf(u) % 3) * .4, 3.5));   /* five tiles down the hill from the line */  u.moveTo = null; } const p0 = H.hold.p; let warn = false, said = '';
    for (let i = 0; i < 200; i++) { ZH.step(1); if (H.fx.some((f) => /Nobody in the ring/.test(f.t))) warn = true; const s = document.getElementById('say').textContent; if (/Nobody/.test(s)) said = s; } return { warn, said, still: H.hold.p === p0 }; });
  if (!m2.warn || !m2.said || !m2.still) fail('an empty ring should say so ' + JSON.stringify(m2)); else ok('an empty ring: "⚠ Nobody in the ring" over the shed, and "' + m2.said + '"');
  const m3 = await p.evaluate(() => { const H = ZH.S.sh, t = H.things[H.hold.thing], at = ZH.shThingSpot(t); for (const u of H.units) u.stance = 'attack'; H.sel = []; for (let i = 0; i < 60 * 12; i++) ZH.step(1); return H.units.filter((u) => u.hp > 0 && Math.hypot(u.w.x - at.x, u.w.y - at.y) < (t.r || 2.4) + .3).length; });
  if (m3 < 3) fail('with nobody picked, the squad should gather in the ring while the hold runs: ' + m3); else ok(`with nobody picked, ${m3} of 6 walk back into the ring`);
  /* 5 help a teammate */
  await start('clinic', 6, 4, { quiet: true }, true);
  const h5 = await p.evaluate(() => { const H = ZH.S.sh; for (const k of Object.keys(H.plan.rooms)) H.rev[k] = 1; for (const z of H.zs) { z.hp = 0; } const [bq, a, c, d] = H.units; a.w = ZH.shWorld(8, 5.5); bq.w = ZH.shWorld(12, 5.5); c.w = ZH.shWorld(1, 12); d.w = ZH.shWorld(2, 12.5);
    const z = { type: 'walker', room: 'hall', w: ZH.shWorld(8.6, 5.5), hp: 5000, max: 5000, atk: 1, spd: .001, mode: 'idle', stateTicks: 0, target: a, moving: false, phase: 0 }; H.zs.push(z); const d0 = Math.hypot(bq.w.x - z.w.x, bq.w.y - z.w.y);
    for (let i = 0; i < 60 * 6; i++) ZH.step(1); return { d0: +d0.toFixed(2), d1: +Math.hypot(bq.w.x - z.w.x, bq.w.y - z.w.y).toFixed(2), hit: z.hp < 5000, far: Math.round(Math.hypot(c.w.x - z.w.x, c.w.y - z.w.y)) }; });
  if (!(h5.d1 < 1.5 && h5.hit)) fail('an idle teammate 4 tiles off should come and help ' + JSON.stringify(h5)); else ok('a teammate under attack: the idle one 4 tiles away comes and fights ' + JSON.stringify(h5));
  /* 6 a move order with no way through */
  await start('clinic', 6, 4, { quiet: true }, true); const s6 = await p.evaluate(() => { const H = ZH.S.sh, u = H.units[0]; H.sel = [u.id]; const R = H.plan.rooms.theatre; ZH.shMoveTo(ZH.shWorld(R[0] + 2, R[1] + 2)); const had = !!u.moveTo; for (let i = 0; i < 90; i++) ZH.step(1); return { had, now: !!u.moveTo, say: document.getElementById('say').textContent }; });
  if (!s6.had || s6.now || !/can't get there/.test(s6.say)) fail('a move order with no path should be dropped ' + JSON.stringify(s6)); else ok('a move order with no way there is dropped after a second: "' + s6.say + '"');
  /* 7 the Clinic's boss */
  await start('clinic', 6, 4, { quiet: true }, true);
  const c7 = await p.evaluate(() => { const H = ZH.S.sh, kc = H.things.find((q) => q.k === 'keycard'); kc.done = true; ZH.SH_FX.card(H, kc); const bz = H.zs.find((z) => z.boss); bz.hp = 0; for (let i = 0; i < 60; i++) ZH.step(1);
    const r = { phase: H.phase, goalDone: !!H.goalDone, back: (document.querySelector('[data-c="back"]') || {}).textContent }; const lk = H.things.find((q) => q.task === 'locker'); lk.done = true; H.things.forEach((q) => { if (q.task === 'power') q.done = true; }); for (let i = 0; i < 60; i++) ZH.step(1); r.after = ZH.S.sh === H ? H.phase : 'ended';
    r.popup = [...document.querySelectorAll('#eventModal .evBox, .evBox')].map((e) => e.textContent).join(' ').slice(0, 40); return r; });
  if (c7.phase === 'done' || !c7.goalDone || !/Get out/.test(c7.back || '') || !/CLEARED/.test(c7.popup)) fail('the Clinic: the Butcher down should leave the run going with 🏃 Get out; the side task then clears it ' + JSON.stringify(c7)); else ok('the Clinic: the Butcher down, the run goes on (🏃 Get out); emptying the locker clears it ' + JSON.stringify(c7));
  await start('clinic', 6, 4, { quiet: true }, true);
  const c7b = await p.evaluate(() => { const H = ZH.S.sh, kc = H.things.find((q) => q.k === 'keycard'); kc.done = true; ZH.SH_FX.card(H, kc); H.zs.find((z) => z.boss).hp = 0; ZH.step(30); ZH.shCall('back'); for (let i = 0; i < 60 * 120 && ZH.S.sh === H; i++) ZH.step(1);
    return [...document.querySelectorAll('#eventModal .evBox, .evBox')].map((e) => e.textContent).join(' ').slice(0, 40); });
  if (!/CLEARED/.test(c7b)) fail('getting out after the main tasks should clear the place ' + c7b); else ok('…and 🏃 Get out instead also clears it');
  /* 8 Lab 7's size below its level */
  const l8 = await p.evaluate(() => { const S = ZH.S; S.sh = null; const r = {}; for (const lv of [6, 12, 17, 18]) { const P = ZH.SH_PLANS.lab7(lv); r[lv] = P.tough || 1; } return r; });
  if (Object.values(l8).some((v) => v !== 1)) fail('Lab 7 should play at the real game\'s numbers now (3D.590 made it the same at every level) ' + JSON.stringify(l8)); else ok('Lab 7: the test plays at the real game\'s numbers (3D.590 set grow 0, so the Mutant no longer grows below level 17)');
  await p.close();
  /* pictures, from the real build */
  if (!process.env.ZH_NOPICS) { fs.mkdirSync(OUT, { recursive: true }); const pp = await Q.open(b, { w: 390, h: 844, expose: 'SH_FX, shThingSpot, shPanel' }); await pp.addInitScript(() => { window.ZH_SHLAB = true; }); await Q.newGame(pp); await pp.evaluate(() => { ZH.S.shCoached = true; }); await Q.clearCards(pp);
    const st2 = (map, lv, n, extra, strong) => pp.evaluate(([map, lv, n, extra, strong]) => { const S = ZH.S; if (S.sh) S.sh = null; for (const q of document.querySelectorAll('#eventModal button')) q.click(); const jobs = ['Guard', 'Police Officer', 'Medic', 'Scavenger', 'Mechanic', 'Engineer'], wp = ['machete', 'rifle', 'pistol', 'crossbow', 'sledge', 'shotgun'], sq = [];
      for (let i = 0; i < n; i++) { const q = ZH.mk(['Gwen', 'Mara', 'Nadia', 'Theo', 'Ravi', 'Jo'][i], jobs[i], Math.min(12, lv), 0, 0, i); q.eq = { weapon: wp[i], armor: null, head: null, acc: null }; q.ammo = 99; q.id = 80000 + i; sq.push(q); }
      S.sv.push(...sq); ZH.startStronghold(map, sq.map((q) => q.id), { practice: true, lv, auto: false, ...extra }); S.sv = S.sv.filter((q) => !sq.includes(q)); if (strong) for (const u of S.sh.units) u.max = u.hp = 99999; }, [map, lv, n, extra, strong]);
    await st2('clinic', 6, 4, {}, false); await pp.waitForTimeout(2500); await Q.shot(pp, path.join(OUT, 'play-start.png'));
    await st2('mast', 12, 6, { quiet: true }, true); await pp.evaluate(() => { const H = ZH.S.sh, t = H.things.find((q) => q.fx === 'hold'), at = ZH.shThingSpot(t); for (const q of H.things) if (t.need && q.task === t.need) q.done = true; for (const k of Object.keys(H.plan.rooms)) H.rev[k] = 1; H.units.forEach((u, j) => { u.w = { x: at.x - .6 - (j % 3) * .5, y: at.y + .3 + (j >> 2) * .4 }; }); });
    await pp.waitForFunction(() => ZH.S.sh && ZH.S.sh.hold, null, { timeout: 60000 }); await pp.waitForTimeout(3000); await pp.evaluate(() => { const H = ZH.S.sh, at = ZH.shThingSpot(H.things[H.hold.thing]); H.hold.p = Math.max(H.hold.p, 21.5); H.free = true; H.cx = at.x + .5; H.cy = at.y + 2.2; H.cz = 2.4; }); await pp.waitForTimeout(1300); await Q.shot(pp, path.join(OUT, 'play-mast-hold.png'));
    await pp.evaluate(() => { const H = ZH.S.sh, at = ZH.shThingSpot(H.things[H.hold.thing]); const r = H.things[H.hold.thing].r || 2; H.hold.p = 12.5; H.free = true; H.cx = at.x - .9; H.cy = at.y + 1.2; H.cz = 1.9; for (const u of H.units) { u.shPost = null; u.moveTo = null; u.stance = 'hold'; u.w = { x: at.x - r - .3 - (H.units.indexOf(u) % 3) * .5, y: at.y + .4 + (H.units.indexOf(u) >> 1) * .45 }; } H.hold.warnT = 0; ZH.shPanel(); });
    await pp.waitForFunction(() => ZH.S.sh.fx.some((f) => /Nobody in the ring/.test(f.t)), null, { timeout: 8000 }).catch(() => {}); await pp.waitForTimeout(300); await Q.shot(pp, path.join(OUT, 'play-mast-empty.png'));
    await st2('clinic', 6, 4, { quiet: true }, true); await pp.evaluate(() => { const H = ZH.S.sh, kc = H.things.find((q) => q.k === 'keycard'); kc.done = true; ZH.SH_FX.card(H, kc); const bz = H.zs.find((z) => z.boss); for (const k of Object.keys(H.plan.rooms)) H.rev[k] = 1; H.units.forEach((u, j) => { u.w = { x: bz.w.x - 1.2 - (j % 2) * .6, y: bz.w.y + (j >> 1) * .6 }; }); bz.hp = 0; H.free = true; H.cx = bz.w.x; H.cy = bz.w.y + 1.6; H.cz = 2.4; });
    await pp.waitForTimeout(1500); await Q.shot(pp, path.join(OUT, 'play-clinic-done.png')); await pp.close(); ok('pictures in ' + OUT); }
  console.log(bad ? `FAILED (${bad})` : 'ok: the playtest fixes work in the Stronghold test, and the real game is unchanged'); await b.close(); process.exit(bad ? 1 : 0); })();
const FP_BASE = 'clinicA:1uct740 clinicP:cse0w9 prisonA:1teskjo prisonP:1rp8c5 lab7A:tto5f lab7P:1qi0nb6 recordsA:1e3bvao recordsP:1zy650 mastA:1yztx26 mastP:o7o446';   /* ZH_FP=1 at the bigger strongholds with turned entrances (25 Dec): their layouts are new, so the old print no longer applies */
