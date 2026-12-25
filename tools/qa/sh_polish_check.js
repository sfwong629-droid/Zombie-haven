// tools/qa/sh_polish_check.js [PICDIR] — overnight 20 Dec, the polish pass on the night's controls, knockout and bosses (Stronghold test only, SHLAB):
// 1. The Records Office: Reception holds 5 of the dead (7 at level 18) (the rest in the offices off it), the dead are weaker (x.6, x.9), the Head of Security 945 health / 26 (after the 3D.590 balance; was 1219 / 34)
//    attack at level 18; a squad of 6 in kevlar that can die, left to itself with 3 medkits, wins most seeded runs at level 18 (the probe's way).
// 2. Pause: a strong cold tint, a frame, a PAUSED badge with a drawn pause sign (two bars) on the canvas; the bar's pause button draws two bars too.
// 3. The knockout card: "Would lose:" one person per line, and the card of a squad of 6 fits a 390 x 844 phone without scrolling.
// 4. The Ringleader is drawn about twice a survivor's height on screen (2.1 to 2.8 times on the 3D bodies: he leans forward, so on screen it is less); the Head of Security has a glow on his skin.
// 5. The selection row's ✕ is at least 32 x 32 with Hold showing (two picked, and one picked with Crit), and the row fits 390 px.
// 6. The real game (no ZH_SHLAB): the Records Office's plan is as before, no ✕ class, no glow or draw size on anything.
// Pictures (phone size): PICDIR/polish-pause.png, polish-knockout-card.png, polish-ringleader.png, polish-head-of-security.png, polish-select-row.png.
const Q = require('./sh_lib'); const path = require('path'), fs = require('fs');
const PIC = process.argv[2] || path.join(__dirname, '..', '..', 'runs', 'strongholds', 'polish'); fs.mkdirSync(PIC, { recursive: true });
let bad = 0; const fail = (m) => { console.log('FAIL:', m); bad++; }, ok = (m) => console.log('ok:', m);
const hide = (p) => p.evaluate(() => { for (const e of document.querySelectorAll('#eventModal')) e.style.display = 'none'; });
/* the height of a 3D body (its skinned vertices, posed), in world units */
const tall = (p, pick) => p.evaluate((pick) => { const H = ZH.S.sh, o = pick === 'boss' ? H.zs.find((z) => z.boss) : H.units[+pick], a = o && ZH3D.actorOf(o); if (!a) return null; const V = a.o.position.constructor; let lo = 1e9, hi = -1e9;
  a.o.updateMatrixWorld(true); for (const n of a.skin) { const pos = n.geometry.attributes.position; for (let i = 0; i < pos.count; i += 7) { const v = new V().fromBufferAttribute(pos, i); (n.applyBoneTransform || n.boneTransform).call(n, i, v); v.applyMatrix4(n.matrixWorld); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } }
  return hi - lo; }, pick);
(async () => { const b = await Q.launch();
  const p = await Q.open(b, { w: 390, h: 844, expose: 'shPanel, shShedSpot, setMaxHp' }); await p.addInitScript(() => { window.ZH_SHLAB = true; }); await Q.newGame(p); await p.evaluate(() => { ZH.S.shCoached = true; ZH.S.introOff = true; });
  /* 1. the Records Office */
  const pl = await p.evaluate(() => { const P = ZH.shMakePlan('records', 18); return { land0: P.spawn.land0, a0: P.spawn.a0, c0: P.spawn.c0, tough: P.tough, weak: P.weak, boss: P.boss && { hp: P.boss.hp, atk: P.boss.atk, glow: P.boss.glow }, main: P.tasks.some((T) => T.k === 'boss' && !T.opt) }; });
  if (JSON.stringify(pl.land0) !== '[["walker",4],["riot",1]]' || pl.tough !== .6 || !pl.weak || !pl.boss || pl.boss.hp !== 1000 || pl.boss.atk !== 28 || !pl.main) fail('records: the eased plan expected ' + JSON.stringify(pl)); else ok(`records: Reception ${JSON.stringify(pl.land0)}, offices ${JSON.stringify(pl.a0)} ${JSON.stringify(pl.c0)}, the dead x${pl.tough} (x${pl.weak[0]} again), the Head of Security ${pl.boss.hp}/${pl.boss.atk} base, still a main task`);

  /* 2 and 5: Pause and the selection row, in the Clinic */
  let r = await Q.practice(p, 'clinic', 6, 4, true, { auto: false }); if (!r.ok) fail('clinic: no start ' + r.why); await p.waitForTimeout(800); await Q.clearCards(p); await hide(p);
  await p.evaluate(() => { const c = document.getElementById('game').getContext('2d'), f = c.fillText; window.__said = []; c.fillText = function (t, ...a) { window.__said.push(String(t)); return f.call(this, t, ...a); }; const sr = c.strokeRect; window.__frames = 0; c.strokeRect = function (...a) { window.__frames++; return sr.apply(this, a); }; });
  const bar0 = await p.evaluate(() => { const q = document.querySelector('#shPanel button.shPause'); return q && { html: q.innerHTML, w: q.querySelector('.shPz') && q.querySelector('.shPz').getBoundingClientRect().width }; });
  if (!bar0 || !bar0.w || bar0.w < 12) fail('pause: the bar button should draw two bars ' + JSON.stringify(bar0)); else ok(`pause: the bar button draws a pause sign (two bars, ${Math.round(bar0.w)} px wide)`);
  await p.evaluate(() => { const H = ZH.S.sh; H.doors[0].open = true; H.rev.hall = 1; for (const u of H.units) u.w = ZH.shWorld(5 + H.units.indexOf(u) * .6, 6.6); H.cx = H.units[1].w.x + .5; H.cy = H.units[1].w.y + .3; H.cz = 2.5; H.free = true; H.view = true; ZH.shCall('pause'); ZH.shPanel(); window.__said = []; window.__frames = 0; });
  await p.waitForTimeout(1500); const pz = await p.evaluate(() => ({ said: [...new Set(window.__said)], frames: window.__frames, paused: ZH.S.sh.paused }));
  if (!pz.paused || !pz.said.includes('PAUSED') || !pz.said.some((t) => /Give orders/.test(t)) || pz.frames < 1) fail('pause: the canvas should show the PAUSED badge, the hint and the frame ' + JSON.stringify(pz)); else ok('pause: a PAUSED badge with a drawn pause sign, "Give orders, then tap ▶" and a cold frame round the view');
  const px = await p.evaluate(() => { const c = document.getElementById('game'), x = c.getContext('2d').getImageData(Math.round(c.width * .05), Math.round(c.height * .5), 1, 1).data; return [...x].slice(0, 3); });
  await Q.shot(p, path.join(PIC, 'polish-pause.png')); ok('pause: picture polish-pause.png (tint sample ' + px.join(',') + ')');
  await p.evaluate(() => { ZH.shCall('pause'); });
  const row = (pick) => p.evaluate((pick) => { const H = ZH.S.sh; if (pick === 'pair') { ZH.shCall('team:0'); } else { H.sel = [H.units[0].id]; H.units[0].crit = 100; H.units[0].hp = Math.round(H.units[0].max * .5); } ZH.shPanel(); const x = document.querySelector('#shPanel .shSel button.x'), s = document.querySelector('#shPanel .shSel'), hb = document.querySelector('#shPanel .shSel button.shHoldB'), r = x.getBoundingClientRect(), rs = s.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), right: Math.round(rs.right), fit: s.scrollWidth <= s.clientWidth + 1, hold: !!hb, nm: Math.round(s.querySelector('.nm').getBoundingClientRect().width) }; }, pick);
  const r2 = await row('pair'); await p.waitForTimeout(400); await Q.shot(p, path.join(PIC, 'polish-select-row.png')); const r1 = await row('one');
  for (const [k, q] of [['two picked', r2], ['one picked with Crit', r1]]) if (!q.hold || q.w < 32 || q.h < 32 || q.right > 390 || !q.fit) fail(`select row (${k}): the ✕ should be at least 32 x 32 with Hold showing, the row inside 390 px ${JSON.stringify(q)}`); else ok(`select row (${k}): ✕ ${q.w} x ${q.h} px with Hold showing; the row ends at ${q.right} px (name ${q.nm} px)`);
  await p.evaluate(() => { ZH.S.sh = null; }); await Q.clearCards(p);

  /* 4. the bosses' looks */
  r = await Q.practice(p, 'mast', 19, 6, true, { auto: false }); await p.waitForTimeout(600); await Q.clearCards(p); await hide(p);
  await p.evaluate(() => { const H = ZH.S.sh, P = H.plan, lw = P.waves[P.waves.length - 1], ti = H.things.findIndex((t) => t.task === 'line'); H.rev = Object.fromEntries(Object.keys(P.rooms).map((k) => [k, 1])); H.woke = { ...H.rev }; for (const z of H.zs) z.hp = 0; P.waves.forEach((w) => { if (w !== lw) w.sent = true; }); H.things[ti].done = true; H.hold = { on: true, thing: ti, p: lw.onHold };
    ZH.step(30); for (const q of H.zs) if (!q.boss) q.hp = 0; H.zs = H.zs.filter((q) => q.boss || q.hp > 0); const z = H.zs.find((q) => q.boss), at = ZH.shShedSpot(H); z.w = { x: at.x - 1.1, y: at.y + .3 }; z.hp = Math.round(z.max * .64); z.stuckT = H.t + 1e6; z.patT = H.t + 1e6; H.shed.hp = 96;
    const sp = [[-.9, 1.3], [.5, 1.4], [-1.9, .7], [-2.1, -.5], [.6, -1.2], [-1.1, -1.4]]; H.units.forEach((u, i) => { u.w = { x: z.w.x + sp[i][0], y: z.w.y + sp[i][1] }; u.moveTo = null; u.path = null; }); H.cx = z.w.x + .6; H.cy = z.w.y + .5; H.cz = 2.5; H.free = true; H.view = true; ZH.shPanel && ZH.shPanel(); });
  await p.waitForFunction(() => !!ZH3D.actorOf(ZH.S.sh.zs.find((q) => q.boss)), null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500); const hR = await tall(p, 'boss'), hS = await tall(p, 0), dR = await p.evaluate(() => ZH.S.sh.zs.find((q) => q.boss).draw);
  await Q.shot(p, path.join(PIC, 'polish-ringleader.png'));
  if (!hR || !hS || hR / hS < 2.1 || hR / hS > 2.8) fail(`mast: the Ringleader should stand about twice a survivor's height (${hR && hS ? (hR / hS).toFixed(2) : 'no body'}x)`); else ok(`mast: the Ringleader (drawn at ${dR}) stands ${(hR / hS).toFixed(2)}x a survivor's height (${hR.toFixed(2)} to ${hS.toFixed(2)})`);
  await p.evaluate(() => { ZH.S.sh = null; }); await Q.clearCards(p);
  r = await Q.practice(p, 'records', 18, 6, true, { auto: false }); await p.waitForTimeout(600); await Q.clearCards(p); await hide(p);
  await p.evaluate(() => { const H = ZH.S.sh, P = H.plan, [x0, y0] = P.rooms[P.bossRoom], z = H.zs.find((q) => q.boss); H.doors.forEach((d) => { if (!d.locked) d.open = true; }); H.rev[P.bossRoom] = 1; H.woke[P.bossRoom] = 1; H.rev['land' + (P.floors - 1)] = 1;
    H.zs = H.zs.filter((q) => q.boss); z.w = ZH.shWorld(x0 + 2.2, y0 + 1.2); z.mode = 'idle'; z.stuckT = H.t + 1e6; z.patT = H.t + 1e6; const sp = [[.2, .9], [.3, 2], [1.2, 2.6], [2.4, 2.6], [3.4, 2.2], [3.5, 1]]; H.units.forEach((u, i) => { u.w = ZH.shWorld(x0 + sp[i][0], y0 + sp[i][1]); u.moveTo = null; u.path = null; });
    z.hp = Math.round(z.max * .72); H.cx = z.w.x + 1; H.cy = z.w.y + .2; H.cz = 2.5; H.free = true; H.view = true; ZH.shPanel && ZH.shPanel(); });
  await p.waitForFunction(() => !!ZH3D.actorOf(ZH.S.sh.zs.find((q) => q.boss)), null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500); const glow = await p.evaluate(() => { const a = ZH3D.actorOf(ZH.S.sh.zs.find((q) => q.boss)); return a ? a.skin.map((n) => +n.material.emissive.r.toFixed(2)) : null; });
  await Q.shot(p, path.join(PIC, 'polish-head-of-security.png'));
  if (!glow || !glow.length || glow.some((g) => g < .45)) fail('records: the Head of Security should glow ' + JSON.stringify(glow)); else ok(`records: the Head of Security's skin glows (${glow.join(', ')})`);
  await p.evaluate(() => { ZH.S.sh = null; }); await Q.clearCards(p);

  /* 3. the knockout card, a squad of 6, practice */
  await p.evaluate(() => { for (const e of document.querySelectorAll('#eventModal')) e.style.display = ''; });
  await p.evaluate(() => { const S = ZH.S; S.fac = S.fac || {}; S.fac.green = { ...(S.fac.green || {}), met: true, ally: true, att: 70 }; });
  r = await Q.practice(p, 'clinic', 6, 6, false, { auto: false }); await p.waitForTimeout(1200); await Q.clearCards(p);
  await p.evaluate(() => { const H = ZH.S.sh, g = [['armor', 'kevlar'], ['head', 'swathelm'], ['acc', 'gloves'], ['armor', 'kevlar'], null, ['head', 'swathelm']]; H.units.forEach((u, i) => { if (g[i]) u.eq[g[i][0]] = g[i][1]; }); H.loot = { mat: 6, meds: 3 }; for (const u of H.units) u.hp = 0; ZH.step(3); });
  await p.waitForTimeout(4200); const card = await p.evaluate(() => { const m = document.querySelector('#eventModal .evBox'); if (!m) return null; const r = m.getBoundingClientRect(), sc = [m, ...m.querySelectorAll('*')].some((e) => e.scrollHeight > e.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(e).overflowY)); return { text: m.innerText, top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), scroll: sc }; });
  await Q.shot(p, path.join(PIC, 'polish-knockout-card.png'));
  const per = card && card.text.split('\n').filter((l) => /^Test\d: /.test(l.trim())).length;
  if (!card || per !== 6 || !/Would lose:\s*$/m.test(card.text)) fail('knockout: "Would lose:" should list one person per line ' + JSON.stringify(card)); else ok('knockout: "Would lose:" lists the 6 one per line');
  if (!card || card.top < 0 || card.bottom > 844 || card.scroll) fail('knockout: the card should fit a 390 x 844 phone ' + JSON.stringify(card && { top: card.top, bottom: card.bottom, scroll: card.scroll })); else ok(`knockout: the card of 6 fits the phone (${card.h} px tall, ${card.top} to ${card.bottom})`);
  await Q.clearCards(p);
  /* 1. the Records Office, played: the probe's seeded runs (last: DONE opens the practice page) */
  const runs = []; for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) { await Q.clearCards(p); runs.push(await p.evaluate(([seed]) => { const S = ZH.S; if (S.sh) S.sh = null; const R0 = Math.random; let x = seed * 7919; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
    const jobs = ['Guard', 'Police Officer', 'Medic', 'Scavenger', 'Mechanic', 'Engineer'], wp = ['machete', 'rifle', 'pistol', 'crossbow', 'sledge', 'shotgun'], sq = [];
    for (let i = 0; i < 6; i++) { const q = ZH.mk('Probe' + i, jobs[i], 18, 0, 0, i); q.eq = { weapon: wp[i], armor: 'kevlar', head: null, acc: null }; if (ZH.setMaxHp) ZH.setMaxHp(q); q.hp = q.max; q.ammo = 99; q.id = 80000 + i; sq.push(q); }
    S.sv.push(...sq); ZH.startStronghold('records', sq.map((q) => q.id), { practice: true, lv: 18, quiet: true, auto: true }); S.sv = S.sv.filter((q) => !sq.includes(q)); const H = S.sh, B = H.zs.find((z) => z.boss), out = { bossHp: B.max, bossAtk: Math.round(B.atk), land0: H.zs.filter((z) => (z.room0 || z.room) === 'land0').length }; let used = 0;   /* overnight 20 Dec (play fixes): the Stronghold test moves the dead by the way in to the next room (z.room0 is where they were put) */
    for (let i = 0; i < 60 * 60 * 12 && S.sh === H && H.phase !== 'done'; i += 60) { ZH.step(60); if (S.sh !== H) break; for (const u of H.units) if (u.hp > 0 && used < 3 && u.hp < u.max * .3) { ZH.shBot.call('med:' + u.id); used++; }
      for (const s of H.units) if (s.hp > 0 && s.use == null && s.carry == null && !s.moveTo) { const ti = H.things.findIndex((T) => (T.use || T.carry) && !T.done && T.carried == null && !T.delivered && T.task === 'files' && !H.tasks.some((K) => K.id === 'files' && K.done) && !H.units.some((u) => u.use === H.things.indexOf(T)) && (!T.need || H.things.filter((q) => q.task === T.need).every((q) => q.done))); if (ti >= 0 && (i / 60) % 7 === 0) { s.use = ti; break; } } out.downs = H.units.filter((u) => u.hp <= 0).length; }
    const txt = [...document.querySelectorAll('#eventModal .evBox, .evBox')].map((e) => e.textContent).join(' | '); if (S.sh === H) S.sh = null; Math.random = R0; for (const q of document.querySelectorAll('#eventModal button')) if (/^done$/i.test(q.textContent.trim())) q.click(); out.won = /PRACTICE: CLEARED/.test(txt); out.secs = Math.round(H.t / 60); return out; }, [seed])); }
  const wins = runs.filter((r) => r.won).length; if (runs[0].bossHp !== 762 || runs[0].bossAtk !== 21 || runs[0].land0 !== 7) fail('records: level 18 numbers ' + JSON.stringify(runs[0]));
  if (wins < 6) fail(`records: a squad of 6 in kevlar should win most runs at level 18 (${wins} of 10) ${JSON.stringify(runs)}`); else ok(`records, level 18: the Head of Security has ${runs[0].bossHp} health and hits for ${runs[0].bossAtk}; Reception holds ${runs[0].land0}; a squad of 6 in kevlar (can die, 3 medkits) won ${wins} of 10, people down: ${runs.map((r) => r.downs).join(', ')}, ${runs.map((r) => r.secs + ' s').join(', ')}`);
  await Q.clearCards(p);
  if (p.errs && p.errs.length) fail('page errors (test): ' + p.errs.slice(0, 3).join(' | ')); await p.close();

  /* 6. the real game */
  const g = await Q.open(b, { w: 390, h: 844, expose: 'shPanel' }); await Q.newGame(g); await g.evaluate(() => { ZH.S.shCoached = true; });
  const real = await g.evaluate(() => { const P = ZH.shMakePlan('records', 18), M = ZH.shMakePlan('mast', 19); return { land0: JSON.stringify(P.spawn.land0), a0: JSON.stringify(P.spawn.a0), c0: JSON.stringify(P.spawn.c0), tough: P.tough || null, weak: P.weak || null, boss: !!P.boss || !!M.boss }; });
  if (real.land0 !== '[["walker",7],["riot",3]]' || real.a0 !== '[["walker",3]]' || real.c0 !== '[["walker",3]]' || real.tough || real.weak || real.boss) fail('real game: the Records Office plan changed ' + JSON.stringify(real)); else ok('real game: the Records Office is as before (Reception 7 walkers and 3 riot, no easing, no boss)');
  r = await Q.practice(g, 'records', 18, 6, true); await g.waitForTimeout(600); await Q.clearCards(g);
  const rr = await g.evaluate(() => { const H = ZH.S.sh; H.sel = H.units.slice(0, 2).map((q) => q.id); ZH.shPanel(); const x = document.querySelector('#shPanel .shSel button.x'); return { shX: !!(x && x.classList.contains('shX')), pause: !!document.querySelector('#shPanel button.shPause'), draw: H.zs.some((z) => z.draw || z.glow), land0: H.zs.filter((z) => z.room === 'land0').length, tk: Math.max(...H.zs.filter((z) => z.type === 'walker').map((z) => z.max)) }; });
  if (rr.shX || rr.pause || rr.draw || rr.land0 !== 14) fail('real game: unchanged expected ' + JSON.stringify(rr)); else ok(`real game: no ✕ change, no Pause, no glow or draw size; Reception still holds ${rr.land0} at level 18 (walkers ${rr.tk} health)`);
  if (g.errs && g.errs.length) fail('page errors (real): ' + g.errs.slice(0, 3).join(' | '));
  await b.close(); console.log(bad ? `FAIL: ${bad} problem(s)` : 'ok: the polish pass works in the Stronghold test and the real game is unchanged'); process.exit(bad ? 1 : 0); })();
