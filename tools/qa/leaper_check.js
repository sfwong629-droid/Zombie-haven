// tools/qa/leaper_check.js — 3D.453, the Leaper (the first of the eleven new kinds; 02-DECISIONS, Zombies; moves approved 25 and 28 Nov).
// The level 20 test town (the one with a full wall and a gate), the real game run with ZH.step:
//  1. its model file has the pounce (zombie_attack), leaper_jump and leaper_perch;
//  2. waves: no Leaper before threat day 11 (levels 1 to 5), some from level 6;
//  3. outside a Wood Fence, sent at the town: it jumps the fence (mode zleap) and lands inside, the fence unharmed;
//  4. the same with every Wood Fence and Gate made a Log Palisade: it never jumps and breaks a piece instead;
//  5. its attack is the pounce (48 ticks to the hit) and it hurts; idle with nobody near, it perches now and then;
//  6. its Field Note; Tools → Spawn zombies lists it.
// Pictures runs/features/leaper_jump.png (in the air over the fence), leaper_in.png (landed). ZH_NOSERVER=1 to serve itself. Exit 0 ok, 1 failed.
const Q = require('./lib'), fs = require('fs');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { expose: 'TREE_SPOTS, treeState, nodeKindAt, nodeState, leapSpot, wallLive, OPTS, applyLook, saveOpts, weightedZombie, spawn, allWalls, wc, wallId, leapable, zombieTypes, INTRO, ttKinds, Z_ARRIVE, hDay, LEAP, Wd, insideBuilding, get world() { return world; }' }); const res = {}, bad = [];
  /* 1. the model file */
  { const buf = fs.readFileSync('assets/characters/ai3d_v2/zombie_leaper.glb'), n = buf.readUInt32LE(12), j = JSON.parse(buf.slice(20, 20 + n).toString()); res.clips = j.animations.map((a) => a.name).filter((x) => /^(zombie_attack|leaper_)/.test(x)); }
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="20"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); const S = ZH.S; S.z.length = 0; S.trader = null; S.crisis = null; S.graceUntil = 0; S.nextBoss = S.day + 9; S.bossDay = 0; S.nextDH = S.day + 9; S.hour = 12; });
  await p.waitForTimeout(600); await Q.clearCards(p);
  /* 2. waves by level */
  res.waves = await p.evaluate(() => { const S = ZH.S, l0 = S.lvl, out = {}; for (const l of [5, 6, 9, 15]) { S.lvl = l; let n = 0; for (let i = 0; i < 4000; i++) if (ZH.weightedZombie() === 'leaper') n++; out[l] = n; } S.lvl = l0; return out; });
  /* 3. over a Wood Fence. Pick a fence piece on the town's north side with a free tile outside and the town inside. */
  const pick = (front) => p.evaluate((front) => { const S = ZH.S, W = ZH.allWalls().filter((w) => w.edge && !w.broken && ZH.leapable(w) && w.type !== 'gate');
    const free = (t) => ZH.Wd.inMap(t.x, t.y) && ZH.Wd.walkable(ZH.world, t.x, t.y) && !ZH.Wd.buildingAt(ZH.world, t.x, t.y);
    const trees = new Set(ZH.TREE_SPOTS.filter(([x, y]) => { const st = ZH.treeState(x, y); return st && st !== 'stump'; }).map(([x, y]) => x + ',' + y));
    const bare = (t) => { for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) { const x = t.x + dx, y = t.y + dy; if (!ZH.Wd.inMap(x, y) || ZH.Wd.buildingAt(ZH.world, x, y) || trees.has(x + "," + y)) return false; } return ZH.Wd.walkable(ZH.world, t.x, t.y); };   /* nothing tall in the way of the picture */
    const order = front ? W.sort((a, b) => (ZH.wc(b).x + ZH.wc(b).y) - (ZH.wc(a).x + ZH.wc(a).y)) : W.sort((a, b) => ZH.wc(a).y - ZH.wc(b).y);
    for (const w of order) { const ts = ZH.Wd.edgeTiles(w); if (ts.length !== 2 || !ts.every(free)) continue; const o = ts.find((t) => !ZH.Wd.inTown(t.x, t.y)), i = ts.find((t) => ZH.Wd.inTown(t.x, t.y)); if (o && i && (!front || (o.x + o.y > i.x + i.y && bare(o)))) return { id: ZH.wallId(w), type: w.type, hp: w.hp, o, i, kinds: [...new Set(ZH.allWalls().map((q) => q.type))] }; }
    let fr = 0, frFree = 0, frBare = 0; for (const w of W) { const ts = ZH.Wd.edgeTiles(w); const o = ts.find((t) => !ZH.Wd.inTown(t.x, t.y)), i = ts.find((t) => ZH.Wd.inTown(t.x, t.y)); if (o && i && o.x + o.y > i.x + i.y) { fr++; if (ts.every(free)) { frFree++; if (bare(o)) frBare++; } } }
    return { fr, frFree, frBare, none: true, kinds: [...new Set(ZH.allWalls().map((q) => q.type))], n: W.length }; }, front);
  res.sealed = await p.evaluate(() => { let n = 0; for (const w of ZH.allWalls()) if (w.broken) { w.broken = false; w.hp = w.max = w.max || ZH.Wd.WALL_DEFS[w.type].hp; n++; } ZH.Wd.bump(ZH.world); return n; });   /* the ring closed: the test town has one broken piece */
  res.fence = await pick(); if (res.fence.none) { console.log('no fence piece to test', JSON.stringify(res.fence)); await b.close(); process.exit(1); }
  res.leap = await p.evaluate((f) => { const S = ZH.S; S.z.length = 0; ZH.zombieTypes.leaper.aggro = .01; /* it ignores people for this part: the Guards out front are not the point */ ZH.spawn(f.o.x, f.o.y, 'leaper'); const z = S.z[S.z.length - 1]; z.hp = z.max = 9999; z.w = { x: f.o.x + .5, y: f.o.y + .5 }; z.mode = 'zmarch'; z.siege = true; z.stateTicks = 0;
    const W = ZH.allWalls().find((w) => ZH.wallId(w) === f.id); const hp0 = W.hp; const l0 = S.leaps || 0; let n = 0, sawLeap = 0, over = null, broke = 0;
    for (const s of S.sv) if (s.hp > 0 && !s.w) continue;
    const keepIn = () => { const c = { x: f.i.x + .5, y: f.i.y + 4.5 }; for (const q of S.sv) if (q.hp > 0 && q.w && q.mode !== 'away' && !ZH.Wd.inTown(Math.floor(q.w.x), Math.floor(q.w.y))) { q.w = { ...c }; q.path = null; q.dest = null; q.target = null; q.mode = 'idle'; q.gatherAt = null; } };   /* everyone inside the walls, as at night */ 
    while (n < 3600) { if (n % 10 === 0) keepIn(); ZH.step(1); n++; if (z.mode === 'zleap') { if (!sawLeap) { sawLeap = n; over = z.leap.over; } } if (z.mode === 'zbreak') broke++; if (sawLeap && z.mode !== 'zleap') break; if (z.hp <= 0) break; }
    window.__lz = z; return { ticks: n, sawLeap, over, leaps: (S.leaps || 0) - l0, inTown: ZH.Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y)), alive: z.hp > 0, fenceHp: [hp0, W.hp], broke, mode: z.mode, tgt: z.target ? { name: z.target.name, job: z.target.job, mode: z.target.mode, inTown: ZH.Wd.inTown(Math.floor(z.target.w.x), Math.floor(z.target.w.y)), d: Math.hypot(z.target.w.x - z.w.x, z.target.w.y - z.w.y).toFixed(2) } : null, at: [z.w.x.toFixed(1), z.w.y.toFixed(1)], o: f.o, i: f.i }; }, res.fence);
  /* the picture in the air: again, on the near side of the ring (in front of the camera), stopped half way up */
  res.front = await pick(true); res.frontRaw = res.front; if (res.front.none) res.front = res.fence;
  res.shot = await p.evaluate((f) => { const S = ZH.S; S.z.length = 0; ZH.spawn(f.o.x, f.o.y, 'leaper'); const z = S.z[S.z.length - 1]; z.w = { x: f.o.x + .5, y: f.o.y + .5 }; z.mode = 'zmarch'; z.siege = true; z.stateTicks = 0; z.mode = 'idle'; z.siege = false;
    for (const s of S.sv) if (s.hp > 0 && s.w && Math.hypot(s.w.x - f.i.x, s.w.y - f.i.y) < 3) s.w = { x: s.w.x + 6, y: s.w.y + 2 };   /* nobody right at the fence */
    const W = ZH.allWalls().find((w) => ZH.wallId(w) === f.id); z.mode = 'zbreak'; z.wallT = W; z.stateTicks = 20; let n = 0; while (z.mode !== 'zleap' && n < 30) { ZH.step(1); n++; }
    for (let i = 0; i < 56 && z.mode === "zleap"; i++) ZH.step(1); window.__lz = z; try { ZH.cam.z = 4 * innerWidth / 390; ZH.centerOn(z.w.x + .2, z.w.y + .2); } catch (e) {} return { mode: z.mode, air: z.air, k: ZH.LEAP.dur - z.stateTicks, id: f.id }; }, res.front);
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); });   /* hold the game still for the picture */
  await p.waitForTimeout(2500); await Q.clearCards(p); await Q.shot(p, 'runs/features/leaper_jump.png');
  await p.evaluate(() => { document.getElementById('ccBox').remove(); const z = window.__lz; for (let i = 0; i < 80 && z.mode === "zleap"; i++) ZH.step(1); ZH.step(1); try { ZH.centerOn(z.w.x + .2, z.w.y + .2); } catch (e) {} const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); });
  await p.waitForTimeout(1500); await Q.clearCards(p); await Q.shot(p, 'runs/features/leaper_in.png'); await p.evaluate(() => document.getElementById('ccBox').remove());
  /* 4. a Log Palisade stops it */
  res.pal = await p.evaluate((f) => { const S = ZH.S; S.z.length = 0; ZH.zombieTypes.leaper.aggro = .01; let k = 0; for (const w of ZH.allWalls()) if (ZH.leapable(w)) { w.type = 'palisade'; w.max = w.hp = ZH.Wd.WALL_DEFS.palisade.hp; k++; } ZH.Wd.bump(ZH.world);
    ZH.spawn(f.o.x, f.o.y, 'leaper'); const z = S.z[S.z.length - 1]; z.hp = z.max = 9999; z.w = { x: f.o.x + .5, y: f.o.y + .5 }; z.mode = 'zmarch'; z.siege = true; z.stateTicks = 0; let n = 0, leap = 0, broke = 0, hit = 0; const l0 = S.leaps || 0;
    const keepIn = () => { const c = { x: f.i.x + .5, y: f.i.y + 4.5 }; for (const q of S.sv) if (q.hp > 0 && q.w && q.mode !== 'away' && !ZH.Wd.inTown(Math.floor(q.w.x), Math.floor(q.w.y))) { q.w = { ...c }; q.path = null; q.dest = null; q.target = null; q.mode = 'idle'; q.gatherAt = null; } };   /* everyone inside the walls, as at night */ 
    while (n < 3600 && z.hp > 0) { if (n % 10 === 0) keepIn(); ZH.step(1); n++; if (z.mode === 'zleap') leap++; if (z.mode === 'zbreak') { broke++; if (z.wallT && z.wallT.hit) hit++; } if (broke > 200) break; }
    return { changed: k, ticks: n, leap, leaps: (S.leaps || 0) - l0, broke, hit, wallType: z.wallT ? z.wallT.type : null }; }, res.fence);
  await p.evaluate(() => { ZH.zombieTypes.leaper.aggro = 3.4; });
  /* 5. the pounce and the perch */
  res.pounce = await p.evaluate(() => { const S = ZH.S; S.z.length = 0; const s = S.sv.find((q) => q.hp > 20 && q.w && q.mode !== 'away' && !ZH.insideBuilding(q)) || S.sv.find((q) => q.hp > 20 && q.w); ZH.spawn(Math.floor(s.w.x), Math.floor(s.w.y), 'leaper'); const z = S.z[S.z.length - 1]; z.w = { x: s.w.x + .3, y: s.w.y }; z.target = s; z.mode = 'zchase'; s.mode = 'idle'; s.para = 0;
    const h0 = s.hp; let n = 0, st = null; while (n < 200) { ZH.step(1); n++; if (z.mode === 'zattack' && st == null) st = z.stateTicks + 1; if (s.hp < h0) break; } return { startTicks: st, hurt: h0 - s.hp, after: n }; });
  res.perch = await p.evaluate(() => { const S = ZH.S; S.z.length = 0; ZH.spawn(2, 2, 'leaper'); const z = S.z[S.z.length - 1]; z.w = { x: 2.5, y: 2.5 }; z.mode = 'idle'; z.siege = false; const M = {}; let n = 0, seen = 0; while (n < 60 * 120 && !seen) { ZH.step(1); n++; if (z.w.x > 6 || z.w.y > 6) z.w = { x: 2.5, y: 2.5 }; if (z.mode === 'zperch') seen = n; M[z.mode] = (M[z.mode] || 0) + 1; } return { seen, secs: Math.round(n / 60), M, roam: !!z.roam }; });
  /* 6. its note and the spawn list */
  res.note = await p.evaluate(() => (ZH.INTRO['z:leaper'] || [])[2] || ''); res.spawnList = await p.evaluate(() => ZH.ttKinds().includes('leaper'));
  await b.close();
  const ok = (c, m) => { if (!c) bad.push(m); };
  ok(['zombie_attack', 'leaper_jump', 'leaper_perch'].every((c) => res.clips.includes(c)), 'model clips ' + res.clips);
  ok(res.waves[5] === 0 && res.waves[6] > 0 && res.waves[9] > res.waves[6] / 2, 'waves ' + JSON.stringify(res.waves));
  ok(res.leap.sawLeap && res.leap.leaps === 1 && res.leap.inTown && res.leap.alive && res.leap.fenceHp[0] === res.leap.fenceHp[1], 'leap ' + JSON.stringify(res.leap));
  ok(res.shot.mode === 'zleap' && res.shot.air, 'picture mid-air ' + JSON.stringify(res.shot));
  ok(res.pal.changed > 0 && res.pal.leap === 0 && res.pal.leaps === 0 && res.pal.broke > 0 && res.pal.wallType === 'palisade', 'palisade ' + JSON.stringify(res.pal));
  ok(Math.abs(res.pounce.startTicks - 48) <= 1 && res.pounce.hurt > 0, 'pounce ' + JSON.stringify(res.pounce));
  ok(res.perch.seen > 0, 'perch ' + JSON.stringify(res.perch));
  ok(/Wood Fences and Gates/.test(res.note) && res.spawnList, 'note and spawn list');
  console.log(bad.length ? 'FAIL: ' + bad.join(' | ') : `ok: clips ${res.clips.join(', ')}; waves of 4000 at level 5/6/9/15: ${res.waves[5]}/${res.waves[6]}/${res.waves[9]}/${res.waves[15]}; over the ${res.fence.type} fence after ${res.leap.sawLeap} ticks and inside, fence ${res.leap.fenceHp[1]} hp untouched; with ${res.pal.changed} pieces made Log Palisades it never jumped and broke one (${res.pal.broke} ticks at it); pounce ${res.pounce.startTicks} ticks, -${res.pounce.hurt}; perched after ${res.perch.secs} s; note and spawn list`);
  process.exit(bad.length ? 1 : 0); })();
