// tools/qa/nurse_check.js — 3D.548, the Nurse (the third of the eleven new kinds; 02-DECISIONS, Zombies; moves approved 7 Dec).
// The level 20 test town, the real game run with ZH.step:
//  1. her model file has nurse_raise, nurse_scratch and nurse_pulse;
//  2. waves: no Nurse before threat day 24 (level 11), some from level 12;
//  3. a walker put down near her stays lying (fallen) instead of going; she walks over, kneels (zraise) and after the raise it is back in S.z,
//     standing, with half its health; a body far from any Nurse is not kept; a fallen body nobody raises is let go after NURSE.keep ticks;
//  4. she is stopped by killing her: a raise she has not finished leaves the body down, and it is let go;
//  5. a body is raised at most NURSE.max times; she waits NURSE.cool between raises;
//  6. she is weak: a fighter kills her quickly, and her scratch hurts (a little);
//  7. idle with nobody near she takes her own pulse now and then;
//  8. her Field Note (and the first-sighting card); Tools → Spawn zombies lists her; the Field Notes page fits at 360x780, 390x844, 430x932.
// Pictures runs/ui_samples/nurse_{walk,kneel,pull,up,attack,pulse,card,note}.png (390x844). ZH_NOSERVER=1 to serve itself. Exit 0 ok, 1 failed.
const Q = require('./lib'), fs = require('fs');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { expose: 'floats, TREE_SPOTS, treeState, OPTS, applyLook, saveOpts, weightedZombie, spawn, zombieTypes, INTRO, ttKinds, Z_ARRIVE, hDay, NURSE, fallen, Wd, insideBuilding, showGuide, intro, engage, isFighter, get world() { return world; }, get tick() { return tick; }, townCentre' }); const res = {}, bad = [];
  const bufJ = (f) => { const buf = fs.readFileSync(f), n = buf.readUInt32LE(12); return JSON.parse(buf.slice(20, 20 + n).toString()); };
  res.clips = bufJ('assets/characters/ai3d_v2/zombie_nurse.glb').animations.map((a) => a.name).filter((x) => /^nurse_/.test(x));
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="20"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; S.trader = null; S.crisis = null; S.graceUntil = 0; S.nextBoss = S.day + 9; S.bossDay = 0; S.nextDH = S.day + 9; S.hour = 12;
    S.intro = S.intro || {}; for (const k of Object.keys(ZH.zombieTypes)) S.intro['z:' + k] = 1; delete S.intro['z:nurse']; });
  await p.waitForTimeout(600); await Q.clearCards(p);
  await p.addStyleTag({ content: '#nfBox{display:none!important}' });
  /* 2. waves by level */
  res.waves = await p.evaluate(() => { const S = ZH.S, l0 = S.lvl, out = {}; for (const l of [11, 12, 14, 18]) { S.lvl = l; let n = 0; for (let i = 0; i < 4000; i++) if (ZH.weightedZombie() === 'nurse') n++; out[l] = n; } S.lvl = l0; return out; });
  /* a clear spot outside the walls (the test town's south-east) with nobody about */
  res.spot = await p.evaluate(() => { const W = ZH.Wd, trees = new Set(ZH.TREE_SPOTS.filter(([x, y]) => { const st = ZH.treeState(x, y); return st && st !== 'stump'; }).map(([x, y]) => x + ',' + y)), ok = (x, y) => { for (let dy = -2; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const tx = x + dx, ty = y + dy; if (!W.inMap(tx, ty) || !W.walkable(ZH.world, tx, ty) || W.buildingAt(ZH.world, tx, ty) || trees.has(tx + ',' + ty)) return false; } return true; };
    let best = null, bd = 1e9; const c = ZH.townCentre ? ZH.townCentre() : { x: 30, y: 30 }; for (let y = 6; y < 90; y++) for (let x = 6; x < 90; x++) if (W.inMap(x, y) && W.inMap(x + 6, y + 6) && ok(x, y)) { const d = Math.hypot(x - c.x, y - c.y); if (d < bd) { bd = d; best = { x: x + .5, y: y + .5 }; } } return best; });
  if (!res.spot) { console.log('no clear spot'); await b.close(); process.exit(1); }
  const hold = () => p.evaluate(() => { if (!document.getElementById('ccBox')) { const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); } });
  const free = () => p.evaluate(() => { const d = document.getElementById('ccBox'); if (d) d.remove(); });
  const look = (dx = 0, dy = 0, zm = 6) => p.evaluate(([dx, dy, zm]) => { try { ZH.cam.z = zm * innerWidth / 390; ZH.centerOn(window.__nz.w.x + dx, window.__nz.w.y + dy); } catch (e) {} }, [dx, dy, zm]);
  const day = () => p.evaluate(() => { ZH.S.hour = 12; }), night = () => p.evaluate(() => { ZH.S.hour = 22; });   /* the pictures in daylight, the rules run at night (zombies are slow by day) */
  const clean = () => p.evaluate(() => { ZH.floats.length = 0; });
  const shot = async (f, ms = 1200) => { await day(); await hold(); await clean(); await p.waitForTimeout(ms); await Q.clearCards(p); await Q.shot(p, 'runs/ui_samples/' + f + '.png'); await free(); await night(); };
  /* the scene: everyone well away; a Nurse, and a walker 3 tiles from her, put down */
  const setup = (sp) => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; ZH.fallen.length = 0;
    for (const q of S.sv) if (q.w) { q.w = { x: 12.5, y: 12.5 }; q.path = null; q.dest = null; q.target = null; q.mode = 'idle'; q.gatherAt = null; }
    ZH.spawn(Math.floor(sp.x), Math.floor(sp.y), 'nurse'); const n = S.z[S.z.length - 1]; n.w = { x: sp.x, y: sp.y }; n.mode = 'idle'; n.siege = false; n.nurseCd = 0; window.__nz = n;
    ZH.spawn(Math.floor(sp.x + 2), Math.floor(sp.y + 1), 'walker'); const w = S.z[S.z.length - 1]; w.w = { x: sp.x + 2.2, y: sp.y + 1.3 }; w.mode = 'idle'; window.__wz = w; window.__wmax = w.max; return { n: n.hp, w: w.max }; };
  const keepAway = () => { for (const q of ZH.S.sv) if (q.w && Math.hypot(q.w.x - window.__nz.w.x, q.w.y - window.__nz.w.y) < 8) { q.w = { x: 12.5, y: 12.5 }; q.path = null; q.dest = null; q.target = null; q.mode = 'idle'; } };
  await night(); await p.evaluate((sp) => { window.__spot = sp; }, res.spot); res.setup = await p.evaluate(setup, res.spot);
  await p.evaluate(`(${keepAway})(); for (let i = 0; i < 30; i++) ZH.step(1);`);
  res.fall = await p.evaluate(() => { const S = ZH.S, w = window.__wz; w.hp = 0; ZH.step(1); const f = ZH.fallen.find((x) => x.z === w); return { kept: !!f, inSZ: S.z.includes(w) }; });
  await p.waitForTimeout(2500);   /* the collapse plays out in the picture's own time */
  res.walk = await p.evaluate(`(() => { const n = window.__nz; let k = 0, saw = 0; while (k < 900 && n.mode !== 'zraise') { if (k % 20 === 0) (${keepAway})(); ZH.step(1); k++; if (n.mode === 'znurse') saw++; if (k === 40) break; } return { saw, mode: n.mode }; })()`);
  await look(.7, .45, 4.5); await shot('nurse_walk', 1500);
  res.reach = await p.evaluate(`(() => { const n = window.__nz; let k = 0; const tr = []; while (k < 900 && n.mode !== 'zraise') { if (k % 20 === 0) (${keepAway})(); ZH.step(1); k++; if (k % 30 === 0) { const g = ZH.fallen[0]; tr.push(k + ':' + n.mode + ':' + n.w.x.toFixed(2) + ',' + n.w.y.toFixed(2) + (g ? ' f' + g.w.x.toFixed(1) + ',' + g.w.y.toFixed(1) + ' t' + g.t : ' nof')); } } const f = ZH.fallen.find((x) => x.z === window.__wz); return { tr: tr.slice(0, 12).join(' | '), mode: n.mode, ticks: k, by: !!(f && f.by === n), d: f && +Math.hypot(f.w.x - n.w.x, f.w.y - n.w.y).toFixed(2) }; })()`);
  await p.evaluate(() => { for (let i = 0; i < 80; i++) ZH.step(1); }); await look(.1, .1, 4); await p.waitForTimeout(600); await shot('nurse_kneel', 1800);
  await p.evaluate(() => { for (let i = 0; i < 150; i++) ZH.step(1); }); await shot('nurse_pull', 1800);   /* 230 of 300: the body half way up */
  res.up = await p.evaluate(`(() => { const S = ZH.S, n = window.__nz, w = window.__wz; let k = 0; while (k < 400 && !S.z.includes(w)) { if (k % 20 === 0) (${keepAway})(); ZH.step(1); k++; } return { back: S.z.includes(w), hp: w.hp, half: w.hp === Math.round(window.__wmax * ZH.NURSE.hp), raised: w.raised, mode: w.mode, nurseMode: n.mode, cd: n.nurseCd - ZH.tick, inFallen: ZH.fallen.some((f) => f.z === w) }; })()`).catch((e) => ({ err: String(e) }));
  await p.evaluate(() => { for (let i = 0; i < 20; i++) ZH.step(1); }); await shot('nurse_up', 1500);
  /* 3b. a body far from any Nurse is not kept; one nobody raises is let go after NURSE.keep */
  res.far = await p.evaluate((sp) => { const S = ZH.S; ZH.spawn(Math.floor(sp.x + 14), Math.floor(sp.y), 'walker'); const w = S.z[S.z.length - 1]; w.w = { x: sp.x - 14, y: sp.y - 14 }; w.hp = 0; ZH.step(1); return { kept: ZH.fallen.some((f) => f.z === w) }; }, res.spot);
  res.keep = await p.evaluate(() => { const S = ZH.S, n = window.__nz; n.nurseCd = ZH.tick + 1e9; n.mode = 'idle'; ZH.spawn(Math.floor(n.w.x + 1), Math.floor(n.w.y), 'walker'); const w = S.z[S.z.length - 1]; w.w = { x: n.w.x + 1.5, y: n.w.y }; w.hp = 0; ZH.step(1); const f = ZH.fallen.find((x) => x.z === w); const t0 = f && f.t; let k = 0; while (k < 1200 && ZH.fallen.includes(f)) { ZH.step(1); k++; } n.nurseCd = 0; return { kept: !!f, t0, goneAfter: k }; });
  /* 4. killing her half way through a raise leaves the body down */
  res.stop = await p.evaluate(`(() => { const S = ZH.S, n = window.__nz; n.nurseCd = 0; n.mode = 'idle'; ZH.fallen.length = 0; ZH.spawn(Math.floor(n.w.x - 1), Math.floor(n.w.y), 'walker'); const w = S.z[S.z.length - 1]; w.w = { x: n.w.x - 1.6, y: n.w.y + .4 }; w.hp = 0; ZH.step(1); let k = 0; while (k < 900 && n.mode !== 'zraise') { if (k % 20 === 0) (${keepAway})(); ZH.step(1); k++; } const raising = n.mode === 'zraise'; for (let i = 0; i < 150; i++) ZH.step(1); n.hp = 0; let j = 0; while (j < 1200 && ZH.fallen.some((f) => f.z === w)) { ZH.step(1); j++; } return { raising, back: S.z.includes(w), letGo: !ZH.fallen.some((f) => f.z === w), after: j }; })()`);
  /* 5. at most NURSE.max raises of one body, and NURSE.cool between raises */
  res.max = await p.evaluate(`(() => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; ZH.fallen.length = 0; const sp = ${JSON.stringify(res.spot)}; ZH.spawn(Math.floor(sp.x), Math.floor(sp.y), 'nurse'); const n = S.z[S.z.length - 1]; n.w = { ...sp }; n.mode = 'idle'; n.hp = n.max = 9999; window.__nz = n;
    ZH.spawn(Math.floor(sp.x + 1), Math.floor(sp.y), 'walker'); const w = S.z[S.z.length - 1]; w.w = { x: sp.x + 1.5, y: sp.y + .3 }; let ups = 0, gaps = [], last = 0;
    for (let r = 0; r < 4; r++) { w.hp = 0; ZH.step(1); if (!ZH.fallen.some((f) => f.z === w)) break; let k = 0; while (k < 2400 && !S.z.includes(w)) { if (k % 20 === 0) (${keepAway})(); ZH.step(1); k++; } if (!S.z.includes(w)) break; ups++; const t = ZH.tick; if (last) gaps.push(t - last); last = t; }
    return { ups, gaps, raised: w.raised }; })()`);
  /* 6. weak: a fighter kills her quickly; her scratch hurts a little */
  res.attack = await p.evaluate(() => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; ZH.fallen.length = 0; const s = S.sv.find((q) => q.hp > 20 && q.w && q.mode !== 'away' && !ZH.insideBuilding(q)); const sp = window.__spot; s.w = { ...sp }; s.path = null; s.dest = null; s.mode = 'idle'; s.para = 0; s.target = null;
    ZH.spawn(Math.floor(sp.x), Math.floor(sp.y), 'nurse'); const z = S.z[S.z.length - 1]; z.hp = z.max = 9999; z.w = { x: sp.x + .35, y: sp.y + .2 }; z.target = s; z.mode = 'zchase'; window.__nz = z; window.__sv = s; const h0 = s.hp; let n = 0, at = 0; while (n < 400) { s.w = { ...sp }; s.target = null; s.mode = 'idle'; ZH.step(1); n++; if (z.mode === 'zattack') at++; if (s.hp < h0) break; } return { hurt: h0 - s.hp, after: n, attacking: at > 0 }; });
  await p.evaluate(() => { const z = window.__nz, s = window.__sv, S = ZH.S; for (const q of S.sv) if (q !== s && q.w && Math.hypot(q.w.x - s.w.x, q.w.y - s.w.y) < 8) { q.w = { x: 12.5, y: 12.5 }; q.path = null; q.dest = null; q.mode = 'idle'; } for (const q of S.z) if (q !== z) q.escaped = true; S.z.splice(0, S.z.length, z); z.w = { x: s.w.x + .55, y: s.w.y - .35 }; z.target = s; z.mode = 'zattack'; z.stateTicks = 9999; z.hp = 9999; s.para = 1e6; s.target = null; }); await look(-.2, .15, 3.5); await day(); await clean(); await p.waitForTimeout(4500); await Q.clearCards(p); await p.evaluate(() => ZH3D.zPin(window.__nz, 'nurse_scratch', .42)); await p.waitForTimeout(400); await Q.shot(p, 'runs/ui_samples/nurse_attack.png'); await p.evaluate(() => ZH3D.zPin(window.__nz, null)); await p.evaluate(() => { window.__nz.stateTicks = 30; window.__sv.para = 0; });   /* the rake held for the picture */ await night();
  res.kill = await p.evaluate(() => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; let n = 0; const f = S.sv.find((q) => q.hp > 20 && q.w && q.mode !== 'away' && ZH.isFighter(q)) || S.sv.find((q) => q.hp > 20 && q.w); ZH.spawn(30, 30, 'nurse'); const z = S.z[S.z.length - 1]; z.w = { x: 30.5, y: 30.5 }; z.mode = 'idle'; const out = { hp0: z.hp, who: f && f.job };
    while (n < 1800 && z.hp > 0) { if (n === 0 || n % 30 === 0) { f.hp = f.maxHp || f.hp; if (f.target !== z || Math.hypot(f.w.x - z.w.x, f.w.y - z.w.y) > 1.5) { f.w = { x: z.w.x + .45, y: z.w.y }; ZH.engage(f, z); } } ZH.step(1); n++; } out.dead = z.hp <= 0; out.ticks = n; return out; });
  /* 7. the pulse */
  res.pulse = await p.evaluate(() => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; ZH.fallen.length = 0; ZH.spawn(2, 2, 'nurse'); const z = S.z[S.z.length - 1]; z.w = { x: 2.5, y: 2.5 }; z.mode = 'idle'; z.siege = false; window.__nz = z; let n = 0, seen = 0; while (n < 60 * 150 && !seen) { ZH.step(1); n++; if (z.w.x > 6 || z.w.y > 6) z.w = { x: 2.5, y: 2.5 }; if (z.mode === 'zpulse') seen = n; } return { seen }; });
  await p.evaluate(() => { const z = window.__nz, sp = window.__spot; z.w = { ...sp }; for (const q of ZH.S.sv) if (q.w && Math.hypot(q.w.x - sp.x, q.w.y - sp.y) < 8) { q.w = { x: 12.5, y: 12.5 }; q.path = null; q.dest = null; q.mode = 'idle'; } z.mode = 'zpulse'; z.stateTicks = ZH.NURSE.pulse; for (const q of ZH.S.z) if (q !== z) q.escaped = true; ZH.S.z.splice(0, ZH.S.z.length, z); });
  await look(0, 0, 3.5); await day(); await hold(); await clean(); await p.waitForTimeout(4500); await p.evaluate(() => ZH3D.zSeek(window.__nz, 'nurse_pulse', 1.4)); await p.waitForTimeout(600); await Q.clearCards(p); await Q.shot(p, 'runs/ui_samples/nurse_pulse.png'); await free(); await night();
  /* 8. note, card, spawn list, Field Notes at three sizes */
  res.note = await p.evaluate(() => (ZH.INTRO['z:nurse'] || [])[2] || ''); res.spawnList = await p.evaluate(() => ZH.ttKinds().includes('nurse'));
  res.card = await p.evaluate(() => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; delete S.intro['z:nurse']; S.introOff = false; const r = ZH.intro('z:nurse'); return { r, seen: !!S.intro['z:nurse'] }; }); await p.waitForTimeout(1500);
  res.cardUp = await p.waitForFunction(() => /Nurse/.test((document.getElementById('eventModal') || document.body).innerText) && /New zombie/i.test(document.body.innerText), null, { timeout: 8000 }).then(() => true, () => false); await p.waitForTimeout(800); await Q.shot(p, 'runs/ui_samples/nurse_card.png'); await Q.clearCards(p);
  await p.evaluate(() => { for (const bt of document.querySelectorAll('#eventModal button')) if (/^(OK|Got it)$/i.test(bt.innerText.trim())) bt.click(); }); await p.waitForTimeout(600); await Q.clearCards(p);
  res.sizes = {}; for (const [w, h] of [[360, 780], [390, 844], [430, 932]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(900);
    res.sizes[w] = await p.evaluate(async () => { for (const bt of document.querySelectorAll('#eventModal button')) if (/^(OK|Got it)$/i.test(bt.innerText.trim())) bt.click(); ZH.S.intro['z:nurse'] = 1; ZH.showGuide(); await new Promise((r) => setTimeout(r, 500)); document.querySelector('#ib [data-kind]').click(); const row = document.querySelector('[data-note="z:nurse"]'); if (!row) return { row: false }; row.click(); await new Promise((r) => setTimeout(r, 500)); const pad = document.querySelector('.phGuide .phPad'), r = pad && pad.getBoundingClientRect(); return { row: true, text: !!pad && /fallen zombie/.test(pad.innerText), fits: !!r && r.left >= 0 && r.right <= innerWidth + .5 && r.bottom <= innerHeight + .5, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    if (w === 390) await Q.shot(p, 'runs/ui_samples/nurse_note.png'); await p.evaluate(() => { const bk = document.getElementById('pBack'); if (bk) bk.click(); }); await p.waitForTimeout(300); }
  await b.close();
  const ok = (c, m) => { if (!c) bad.push(m); };
  ok(['nurse_raise', 'nurse_scratch', 'nurse_pulse'].every((c) => res.clips.includes(c)), 'model clips ' + res.clips);
  ok(res.waves[11] === 0 && res.waves[12] > 0 && res.waves[14] > res.waves[12] / 2, 'waves ' + JSON.stringify(res.waves));
  ok(res.fall.kept && !res.fall.inSZ, 'kept lying ' + JSON.stringify(res.fall));
  ok(res.walk.saw > 0 && res.reach.mode === 'zraise' && res.reach.by && res.reach.d < .4, 'walks over and kneels ' + JSON.stringify([res.walk, res.reach]));
  ok(res.up.back && res.up.half && res.up.raised === 1 && !res.up.inFallen && res.up.cd > 0, 'back on its feet ' + JSON.stringify(res.up));
  ok(!res.far.kept, 'a body with no Nurse near is not kept');
  ok(res.keep.kept && res.keep.goneAfter > 0 && res.keep.goneAfter <= res.keep.t0 + 2, 'let go after NURSE.keep ' + JSON.stringify(res.keep));
  ok(res.stop.raising && !res.stop.back && res.stop.letGo, 'killing her stops the raise ' + JSON.stringify(res.stop));
  ok(res.max.ups === 2 && res.max.raised === 2 && res.max.gaps.every((g) => g >= 360), 'at most twice, a wait between ' + JSON.stringify(res.max));
  ok(res.attack.attacking && res.attack.hurt > 0 && res.attack.hurt <= 6, 'scratch ' + JSON.stringify(res.attack));
  ok(res.kill.dead && res.kill.hp0 < res.setup.w, 'weak: less health than a Walker, and a fighter puts her down ' + JSON.stringify([res.kill, res.setup.w]));
  ok(res.pulse.seen > 0, 'pulse ' + JSON.stringify(res.pulse));
  ok(/fallen zombie/.test(res.note) && res.spawnList, 'note and spawn list');
  ok(res.card.r && res.cardUp, 'first-sighting card ' + JSON.stringify(res.card) + res.cardUp);
  ok(Object.values(res.sizes).every((s) => s.row && s.text && s.fits && s.sw), 'Field Notes at three sizes ' + JSON.stringify(res.sizes));
  console.log(bad.length ? 'FAIL: ' + bad.join(' | ') + '\n' + JSON.stringify(res) : `ok: clips ${res.clips.join(', ')}; waves of 4000 at level 11/12/14/18: ${res.waves[11]}/${res.waves[12]}/${res.waves[14]}/${res.waves[18]}; walker kept lying, she kneels after ${res.reach.ticks} ticks, it is back up with ${res.up.hp} hp; no Nurse near: not kept; let go after ${res.keep.goneAfter}; killing her mid-raise leaves it down; raised ${res.max.ups}x max, gaps ${res.max.gaps}; scratch ${res.attack.hurt}; killed in ${res.kill.ticks} ticks; pulse at ${res.pulse.seen}; Field Notes fit at 360/390/430`);
  process.exit(bad.length ? 1 : 0); })();
