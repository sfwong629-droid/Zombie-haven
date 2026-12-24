// tools/qa/digger_check.js — 3D.540, the Digger (the second of the eleven new kinds; 02-DECISIONS, Zombies; moves approved 4 Dec; sound take B).
// The level 20 test town (the one with a full wall and a gate), the real game run with ZH.step:
//  1. its model file has digger_dig, digger_burst and digger_brush; the sound files are in the pack (digg0-1, dugg0-2) and 'dig' plays;
//  2. waves: no Digger before threat day 14 (levels 1 to 6), some from level 7;
//  3. sent at the wall it digs: sinks (zdig), is out of S.z (nobody can aim at it) and in S.dig, the wall untouched; a mound shows for the last
//     DIG.show ticks on the inside; it comes up there (zsurface) on the inside of the ring, and the arms hurt whoever stands on the mound;
//  4. it can be hit and killed once up (a fighter beside it), and its attack afterwards hurts;
//  5. it digs under a Stone Wall too (every wall kind), and idle with nobody near it brushes the dirt off now and then;
//  6. its Field Note (and the first-sighting card); Tools → Spawn zombies lists it;
//  7. three phone sizes: the Field Notes page fits the screen (360x780, 390x844, 430x932).
// Pictures runs/ui_samples/digger_{dig,mound,surface,attack,wave,note}.png (390x844). ZH_NOSERVER=1 to serve itself. Exit 0 ok, 1 failed.
const Q = require('./lib'), fs = require('fs');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { expose: 'TREE_SPOTS, treeState, leapSpot, OPTS, applyLook, saveOpts, weightedZombie, spawn, allWalls, wc, wallId, zombieTypes, INTRO, ttKinds, Z_ARRIVE, hDay, DIG, Wd, insideBuilding, showGuide, intro, engage, isFighter, get world() { return world; }' }); const res = {}, bad = [];
  const bufJ = (f) => { const buf = fs.readFileSync(f), n = buf.readUInt32LE(12); return JSON.parse(buf.slice(20, 20 + n).toString()); };
  res.clips = bufJ('assets/characters/ai3d_v2/zombie_digger.glb').animations.map((a) => a.name).filter((x) => /^digger_/.test(x));
  { const pk = JSON.parse(fs.readFileSync('assets/audio/packs.json')).sfx; res.packed = ['digg0', 'digg1', 'dugg0', 'dugg1', 'dugg2'].every((k) => pk[k]); }
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="20"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; S.dig = []; S.trader = null; S.crisis = null; S.graceUntil = 0; S.nextBoss = S.day + 9; S.bossDay = 0; S.nextDH = S.day + 9; S.hour = 22;
    S.intro = S.intro || {}; for (const k of Object.keys(ZH.zombieTypes)) S.intro['z:' + k] = 1; delete S.intro['z:digger']; window.__snd = []; if (window.SND) { const o = SND.play; SND.play = function (n, ...r) { window.__snd.push(n); return o.call(this, n, ...r); }; } });
  await p.waitForTimeout(600); await Q.clearCards(p);
  await p.addStyleTag({ content: '#nfBox{display:none!important}' });
  /* 2. waves by level */
  res.waves = await p.evaluate(() => { const S = ZH.S, l0 = S.lvl, out = {}; for (const l of [6, 7, 9, 15]) { S.lvl = l; let n = 0; for (let i = 0; i < 4000; i++) if (ZH.weightedZombie() === 'digger') n++; out[l] = n; } S.lvl = l0; return out; });
  res.sealed = await p.evaluate(() => { let n = 0; for (const w of ZH.allWalls()) if (w.broken) { w.broken = false; w.hp = w.max = w.max || ZH.Wd.WALL_DEFS[w.type].hp; n++; } ZH.Wd.bump(ZH.world); return n; });
  /* a wall piece on the near (south-east) side of the ring with bare ground on both sides */
  const pick = (inNear) => p.evaluate((inNear) => { const W = ZH.allWalls().filter((w) => w.edge && !w.broken && w.type !== 'gate');
    const free = (t) => ZH.Wd.inMap(t.x, t.y) && ZH.Wd.walkable(ZH.world, t.x, t.y) && !ZH.Wd.buildingAt(ZH.world, t.x, t.y);
    const trees = new Set(ZH.TREE_SPOTS.filter(([x, y]) => { const st = ZH.treeState(x, y); return st && st !== 'stump'; }).map(([x, y]) => x + ',' + y));
    const bare = (t) => { for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) { const x = t.x + dx, y = t.y + dy; if (!ZH.Wd.inMap(x, y) || ZH.Wd.buildingAt(ZH.world, x, y) || trees.has(x + ',' + y)) return false; } return ZH.Wd.walkable(ZH.world, t.x, t.y); };
    const order = W.sort((a, b) => inNear ? (ZH.wc(a).x + ZH.wc(a).y) - (ZH.wc(b).x + ZH.wc(b).y) : (ZH.wc(b).x + ZH.wc(b).y) - (ZH.wc(a).x + ZH.wc(a).y));
    for (const w of order) { const ts = ZH.Wd.edgeTiles(w); if (ts.length !== 2 || !ts.every(free)) continue; const o = ts.find((t) => !ZH.Wd.inTown(t.x, t.y)), i = ts.find((t) => ZH.Wd.inTown(t.x, t.y)); if (o && i && (inNear ? o.x + o.y < i.x + i.y && bare(i) : o.x + o.y > i.x + i.y && bare(o))) return { id: ZH.wallId(w), type: w.type, hp: w.hp, o, i, kinds: [...new Set(ZH.allWalls().map((q) => q.type))] }; }
    return { none: true, kinds: [...new Set(ZH.allWalls().map((q) => q.type))], n: W.length }; }, inNear);
  res.wall = await pick(false); res.wallB = await pick(true); if (res.wall.none || res.wallB.none) { console.log('no wall piece to test', JSON.stringify([res.wall, res.wallB])); await b.close(); process.exit(1); }
  const hold = () => p.evaluate(() => { if (!document.getElementById('ccBox')) { const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); } });
  const away = () => p.evaluate(() => { const q = window.__sv, e = window.__ez; if (q && e) { q.w = { x: e.b.x + 14, y: e.b.y + 14 }; q.path = null; q.dest = null; } }), day = () => p.evaluate(() => { ZH.S.hour = 12; }), night = () => p.evaluate(() => { ZH.S.hour = 22; });   /* the pictures in daylight, nobody's torch on the mound */
  const solo = () => p.evaluate(() => { const S = ZH.S, d = window.__dz; for (const q of S.z) if (q !== d) { q.escaped = true; } S.z.splice(0, S.z.length, ...S.z.filter((q) => q === d)); }); 
  const free = () => p.evaluate(() => { const d = document.getElementById('ccBox'); if (d) d.remove(); });
  const look = (dx = .2, dy = .2, zm = 6) => p.evaluate(([dx, dy, zm]) => { try { ZH.cam.z = zm * innerWidth / 390; ZH.centerOn(window.__dz.w.x + dx, window.__dz.w.y + dy); } catch (e) {} }, [dx, dy, zm]);
  /* 3. the dig, underground, the mound, the burst. Everyone is inside the walls; one survivor stands where it will come up. */
  const startDig = (f) => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; S.dig = []; ZH.zombieTypes.digger.aggro = .01; ZH.spawn(f.o.x, f.o.y, 'digger'); const z = S.z[S.z.length - 1]; z.hp = z.max = 9999; z.w = { x: f.o.x + .5, y: f.o.y + .5 }; z.siege = true; z.mode = 'zbreak'; z.wallT = ZH.allWalls().find((w) => ZH.wallId(w) === f.id); z.stateTicks = 20; window.__dz = z;
    const W = ZH.allWalls().find((w) => ZH.wallId(w) === f.id), hp0 = W.hp, d0 = S.digs || 0, out = { hp0 };
    const keepIn = () => { const c = { x: f.i.x + .5, y: f.i.y + 5.5 }; for (const q of S.sv) if (q.hp > 0 && q.w && q.mode !== 'away' && !ZH.Wd.inTown(Math.floor(q.w.x), Math.floor(q.w.y))) { q.w = { ...c }; q.path = null; q.dest = null; q.target = null; q.mode = 'idle'; q.gatherAt = null; } };
    let n = 0; const tr = []; while (n < 4000 && z.mode !== 'zdig') { if (n % 10 === 0) keepIn(); ZH.step(1); n++; if (n % 200 === 1 || n < 6) tr.push(n + ':' + z.mode + ':' + z.w.x.toFixed(1) + ',' + z.w.y.toFixed(1)); } out.tr = tr.slice(0, 14).join(' '); out.startTicks = n; out.sawDig = z.mode === 'zdig'; out.digs = (S.digs || 0) - d0; out.to = z.dig && { ...z.dig.b };
    return out; };
  res.dig = await p.evaluate(startDig, res.wall);
  /* the sinking: half way through the clip */
  await p.evaluate(() => { const z = window.__dz; for (let i = 0; i < 70; i++) ZH.step(1); }); await solo(); await look(); await hold(); await p.waitForTimeout(900); await p.evaluate(() => ZH3D.zSeek(window.__dz, 'digger_dig', 1.5)); await p.waitForTimeout(700); await Q.clearCards(p); await Q.shot(p, 'runs/ui_samples/digger_dig.png'); await free();
  res.under = await p.evaluate(() => { const S = ZH.S, z = window.__dz; let n = 0; while (z.mode !== 'zunder' && S.z.includes(z) && n < 400) { ZH.step(1); n++; } const e = (S.dig || []).find((x) => x.z === z); const o = { gone: !S.z.includes(z), inDig: !!e, t0: e && e.t, ticksToSink: n, mode: z.mode, wasHit: false };
    /* nobody can aim at it: it is in no list the fighters look at */ o.inSZ = S.z.some((q) => q === z); return o; });
  res.wallHp = await p.evaluate((id) => { const W = ZH.allWalls().find((w) => ZH.wallId(w) === id); return W.hp; }, res.wall.id);
  if (process.env.ZH_DBG) console.log('dbg', JSON.stringify(res.dig), JSON.stringify(res.under), res.wallHp);
  res.digB = await p.evaluate(startDig, res.wallB); await p.evaluate(() => { const S = ZH.S, z = window.__dz; let n = 0; while (S.z.includes(z) && n < 400) { ZH.step(1); n++; } });   /* the second piece: the ring's far side, so the mound is in front of the wall for the camera */
  /* the mound shows before it comes up, the survivor stands on it */
  res.mound = await p.evaluate(() => { const S = ZH.S, z = window.__dz, e = S.dig.find((x) => x.z === z), DIG = ZH.DIG; const out = { before: e.t }; let n = 0; while (e.t > DIG.show + 2 && n < 2000) { ZH.step(1); n++; } out.atShow = e.t; out.b = { ...e.b }; out.inTown = ZH.Wd.inTown(Math.floor(e.b.x), Math.floor(e.b.y));
    const s = S.sv.find((q) => q.hp > 40 && q.w && q.mode !== 'away' && !ZH.insideBuilding(q)); out.who = s && s.name; if (s) { s.w = { x: e.b.x + .55, y: e.b.y + .1 }; s.path = null; s.dest = null; s.target = null; s.mode = 'idle'; s.para = 0; s.hp = s.maxHp || s.hp; window.__sv = s; out.hp0 = s.hp; } for (let i = 0; i < 90; i++) ZH.step(1); out.t = e.t; window.__ez = e; return out; });
  await p.evaluate(() => { const z = window.__dz; ZH.centerOn(z.w.x + .2, z.w.y + .2); ZH.cam.z = 6 * innerWidth / 390; try { ZH.centerOn(window.__ez.b.x + .2, window.__ez.b.y + .2); } catch (e) {} }); await away(); await day(); await hold(); await p.waitForTimeout(1800); await Q.clearCards(p); await Q.shot(p, 'runs/ui_samples/digger_mound.png'); await free(); await night();
  res.up = await p.evaluate(() => { const S = ZH.S, z = window.__dz, s = window.__sv; const out = { surfaced: false }; let n = 0; while (n < 900 && z.mode !== 'zsurface') { s.w = { x: window.__ez.b.x + .55, y: window.__ez.b.y + .1 }; ZH.step(1); n++; } out.surfaced = z.mode === 'zsurface'; out.inS = S.z.includes(z); out.land = { ...z.w }; out.inTown = ZH.Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y)); out.ticksUnder = n; out.hpBefore = s.hp; out.escaped = !!z.escaped; return out; });
  await look(); await away(); await day(); await hold(); await p.waitForTimeout(900); await p.evaluate(() => ZH3D.zSeek(window.__dz, 'digger_burst', .72)); await p.waitForTimeout(700); await Q.clearCards(p); await Q.shot(p, 'runs/ui_samples/digger_surface.png'); await free(); await night();
  res.slam = await p.evaluate(() => { const S = ZH.S, z = window.__dz, s = window.__sv, h0 = s.hp; let n = 0; while (n < 140 && z.mode === 'zsurface') { s.w = { x: z.w.x + .55, y: z.w.y + .1 }; s.hp = Math.max(s.hp, 1); ZH.step(1); n++; if (s.hp < h0) break; } return { hurt: h0 - s.hp, n, mode: z.mode }; });
  res.attack = await p.evaluate(() => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; ZH.zombieTypes.digger.aggro = 3.4; const s = S.sv.find((q) => q.hp > 20 && q.w && q.mode !== 'away' && !ZH.insideBuilding(q)); const spot = { x: window.__ez.b.x + .6, y: window.__ez.b.y + .6 }; s.w = { ...spot }; s.path = null; s.dest = null; for (const q of S.sv) if (q !== s && q.w && Math.hypot(q.w.x - spot.x, q.w.y - spot.y) < 9) { q.w = { x: spot.x + 14, y: spot.y + 14 }; q.path = null; q.dest = null; q.target = null; q.mode = 'idle'; } ZH.spawn(Math.floor(s.w.x), Math.floor(s.w.y), 'digger'); const z = S.z[S.z.length - 1]; z.hp = z.max = 9999; z.w = { x: s.w.x + .3, y: s.w.y }; z.target = s; z.mode = 'zchase'; s.mode = 'idle'; s.para = 0; const h0 = s.hp; let n = 0, at = 0; while (n < 300) { ZH.step(1); n++; if (z.mode === 'zattack') at++; if (s.hp < h0) break; } window.__dz = z; return { hurt: h0 - s.hp, after: n, attacking: at > 0 }; });
  await p.evaluate(() => { for (let i = 0; i < 6; i++) ZH.step(1); }); await look(); await day(); await hold(); await p.waitForTimeout(900); await Q.clearCards(p); await Q.shot(p, 'runs/ui_samples/digger_attack.png'); await free(); await night();
  /* 5. a Stone Wall too, and the brush-off */
  res.stone = await p.evaluate((f) => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; S.dig = []; ZH.zombieTypes.digger.aggro = .01; const W = ZH.allWalls().find((w) => ZH.wallId(w) === f.id); const t0 = W.type; W.type = 'stone'; W.max = W.hp = ZH.Wd.WALL_DEFS.stone ? ZH.Wd.WALL_DEFS.stone.hp : W.hp; ZH.Wd.bump(ZH.world);
    ZH.spawn(f.o.x, f.o.y, 'digger'); const z = S.z[S.z.length - 1]; z.hp = z.max = 9999; z.w = { x: f.o.x + .5, y: f.o.y + .5 }; z.siege = true; z.mode = 'zbreak'; z.wallT = W; z.stateTicks = 20; let n = 0, dug = 0, broke = 0; const hp0 = W.hp;
    const keepIn = () => { const c = { x: f.i.x + .5, y: f.i.y + 5.5 }; for (const q of S.sv) if (q.hp > 0 && q.w && q.mode !== 'away' && !ZH.Wd.inTown(Math.floor(q.w.x), Math.floor(q.w.y))) { q.w = { ...c }; q.path = null; q.dest = null; q.target = null; q.mode = 'idle'; q.gatherAt = null; } };
    while (n < 4000) { if (n % 10 === 0) keepIn(); ZH.step(1); n++; if (z.mode === 'zdig') dug++; if (z.mode === 'zbreak') broke++; if (dug && z.mode === 'zunder') break; } W.type = t0; W.max = W.hp = hp0; ZH.Wd.bump(ZH.world); return { type: 'stone', dug, broke, hp: [hp0, W.hp] }; }, res.wall);
  res.brush = await p.evaluate(() => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; S.dig = []; ZH.zombieTypes.digger.aggro = 2.4; ZH.spawn(2, 2, 'digger'); const z = S.z[S.z.length - 1]; z.w = { x: 2.5, y: 2.5 }; z.mode = 'idle'; z.siege = false; let n = 0, seen = 0; while (n < 60 * 150 && !seen) { ZH.step(1); n++; if (z.w.x > 6 || z.w.y > 6) z.w = { x: 2.5, y: 2.5 }; if (z.mode === 'zbrush') seen = n; } return { seen }; });
  /* the night wave: a few of the dead round the Digger, at the wall */
  await p.evaluate(startDig, res.wall); await p.evaluate(() => { const S = ZH.S, d = window.__dz; for (const q of S.sv) if (q.w) { q.w = { x: d.w.x - 16, y: d.w.y - 16 }; q.path = null; q.dest = null; q.target = null; q.mode = 'idle'; }
    for (let i = 0; i < 40; i++) ZH.step(1);   /* he is sinking at the wall; the dead stand round him, on the outside */
    const add = (t, dx, dy) => { ZH.spawn(Math.floor(d.w.x + dx), Math.floor(d.w.y + dy), t); const q = S.z[S.z.length - 1]; q.w = { x: d.w.x + dx, y: d.w.y + dy }; q.zoo = true; q.mode = 'zoo'; q.hp = q.max = 9999; };
    for (const [t, dx, dy] of [['walker', 2.4, 1.2], ['runner', 1.0, 2.8], ['brute', 3.6, 3.0], ['walker', -1.4, 2.2], ['crawler', 3.8, -.6]]) add(t, dx, dy); });
  await look(1.3, 1.5, 3.3); await hold(); await p.waitForTimeout(3500); await p.evaluate(() => ZH3D.zSeek(window.__dz, 'digger_dig', 1.5)); await p.waitForTimeout(700); await Q.clearCards(p); await Q.shot(p, 'runs/ui_samples/digger_wave.png'); await free();
  await p.evaluate(() => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; S.dig = []; S.hour = 22; });
  /* 4. hit and killed: a fighter beside it */
  res.kill = await p.evaluate(() => { const S = ZH.S; for (const q of S.z) q.escaped = true; S.z.length = 0; let n = 0; const f = S.sv.find((q) => q.hp > 20 && q.w && q.mode !== 'away' && ZH.isFighter(q)) || S.sv.find((q) => q.hp > 20 && q.w); f.w = { x: 30.5, y: 30.5 }; ZH.spawn(30, 30, 'digger'); const z = S.z[S.z.length - 1]; z.w = { x: 30.5, y: 30.5 }; z.mode = 'idle'; z.hp = z.max = 60; const out = { hp0: z.hp, who: f && f.job };
    while (n < 1800 && z.hp > 0) { if (f) { if (n === 0) { f.w = { x: z.w.x + .45, y: z.w.y }; ZH.engage(f, z); } if (n % 30 === 0) { f.hp = f.maxHp || f.hp; if (f.target !== z || Math.hypot(f.w.x - z.w.x, f.w.y - z.w.y) > 1.5) { f.w = { x: z.w.x + .45, y: z.w.y }; ZH.engage(f, z); } } } ZH.step(1); n++; if (n % 300 === 1) (out.dbg = out.dbg || []).push([n, z.mode, z.hp, f.mode, f.why, +Math.hypot(f.w.x - z.w.x, f.w.y - z.w.y).toFixed(2), !!(f.target === z)]); } out.dead = z.hp <= 0; out.ticks = n; out.hit = z.hp < 60; return out; });
  /* 6. its note, the first-sighting card, the spawn list, the sound */
  res.note = await p.evaluate(() => (ZH.INTRO['z:digger'] || [])[2] || ''); res.spawnList = await p.evaluate(() => ZH.ttKinds().includes('digger'));
  res.sound = await p.evaluate(() => (window.__snd || []).filter((n) => n === 'dig').length);
  res.card = await p.evaluate(() => { const S = ZH.S; delete S.intro['z:digger']; S.introOff = false; const r = ZH.intro('z:digger'); return { r, seen: !!S.intro['z:digger'] }; }); await p.waitForTimeout(1500);
  res.cardUp = await p.waitForFunction(() => /Digger/.test((document.getElementById('eventModal') || document.body).innerText) && /New zombie/i.test(document.body.innerText), null, { timeout: 8000 }).then(() => true, () => false); await p.waitForTimeout(800); await Q.shot(p, 'runs/ui_samples/digger_card.png'); await Q.clearCards(p);
  /* 7. the Field Notes page at three phone sizes (the 390 one is the picture) */
  await p.addStyleTag({ content: '#nfBox{display:none!important}' }); await p.evaluate(() => { for (const bt of document.querySelectorAll('#eventModal button')) if (/^(OK|Got it)$/i.test(bt.innerText.trim())) bt.click(); }); await p.waitForTimeout(600); await Q.clearCards(p);
  res.sizes = {}; for (const [w, h] of [[360, 780], [390, 844], [430, 932]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(900);
    res.sizes[w] = await p.evaluate(async () => { for (const bt of document.querySelectorAll('#eventModal button')) if (/^(OK|Got it)$/i.test(bt.innerText.trim())) bt.click(); ZH.S.intro['z:digger'] = 1; ZH.showGuide(); await new Promise((r) => setTimeout(r, 500)); document.querySelector('#ib [data-kind]').click(); const row = document.querySelector('[data-note="z:digger"]'); if (!row) return { row: false }; row.click(); await new Promise((r) => setTimeout(r, 500)); const pad = document.querySelector('.phGuide .phPad'), r = pad && pad.getBoundingClientRect(); return { row: true, text: !!pad && /Digs under a wall/.test(pad.innerText), fits: !!r && r.left >= 0 && r.right <= innerWidth + .5 && r.bottom <= innerHeight + .5, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    if (w === 390) await Q.shot(p, 'runs/ui_samples/digger_note.png'); await p.evaluate(() => { const bk = document.getElementById('pBack'); if (bk) bk.click(); }); await p.waitForTimeout(300); }
  await p.setViewportSize({ width: 390, height: 844 });
  await b.close();
  const ok = (c, m) => { if (!c) bad.push(m); };
  ok(['digger_dig', 'digger_burst', 'digger_brush'].every((c) => res.clips.includes(c)) && res.packed, 'model clips / sound pack ' + res.clips + ' ' + res.packed);
  ok(res.waves[6] === 0 && res.waves[7] > 0 && res.waves[9] > res.waves[7] / 2, 'waves ' + JSON.stringify(res.waves));
  ok(res.dig.sawDig && res.dig.digs === 1, 'dig ' + JSON.stringify(res.dig));
  ok(res.under.gone && res.under.inDig && !res.under.inSZ && res.wallHp === res.wall.hp, 'underground ' + JSON.stringify(res.under) + ' wall ' + res.wallHp + '/' + res.wall.hp);
  ok(res.mound.atShow <= 302 && res.mound.inTown && res.mound.t < res.mound.atShow, 'mound ' + JSON.stringify(res.mound));
  ok(res.up.surfaced && res.up.inS && res.up.inTown && !res.up.escaped, 'up ' + JSON.stringify(res.up));
  ok(res.slam.hurt > 0, 'the burst hurts whoever stands on the mound ' + JSON.stringify(res.slam));
  ok(res.kill.hit && res.kill.dead, 'killed ' + JSON.stringify(res.kill));
  ok(res.attack.attacking && res.attack.hurt > 0, 'attack ' + JSON.stringify(res.attack));
  ok(res.stone.dug > 0 && res.stone.broke === 0 && res.stone.hp[0] === res.stone.hp[1], 'stone wall ' + JSON.stringify(res.stone));
  ok(res.brush.seen > 0, 'brush ' + JSON.stringify(res.brush));
  ok(/Digs under a wall/.test(res.note) && res.spawnList, 'note and spawn list');
  ok(res.sound >= 2, 'the dig sound played ' + res.sound);
  ok(res.card.r && res.cardUp, 'first-sighting card ' + JSON.stringify(res.card) + res.cardUp);
  ok(Object.values(res.sizes).every((s) => s.row && s.text && s.fits && s.sw), 'Field Notes at three sizes ' + JSON.stringify(res.sizes));
  console.log(bad.length ? 'FAIL: ' + bad.join(' | ') + '\n' + JSON.stringify(res) : `ok: clips ${res.clips.join(', ')}; waves of 4000 at level 6/7/9/15: ${res.waves[6]}/${res.waves[7]}/${res.waves[9]}/${res.waves[15]}; dug under after ${res.dig.startTicks} ticks, wall ${res.wallHp} hp untouched, mound for the last ${res.mound.atShow} ticks, up inside and the arms hurt ${res.slam.hurt}; killed in ${res.kill.ticks} ticks; attack hurt ${res.attack.hurt}; stone wall dug under too; brush at ${res.brush.seen}; sound played ${res.sound}x; Field Notes fit at 360/390/430`);
  process.exit(bad.length ? 1 : 0); })();
