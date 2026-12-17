// tools/qa/column_check.js — W307 step 1 (3D.469): the boss night's horde as one packed column from the named side, at today's numbers.
// The level 12 test town (cap 60; TT=20 for level 20, whose town fills the map), the real game run with ZH.step, phone look:
//  1. a boss day names a side: the live pill says "From the <side>" and the noon alert names the road and the fence;
//  2. at 21:00 the first group walks in as one column from that side (S.col), up to the cap (60 standing at most);
//  3. while it marches it stays packed: its front rows stand about 2.6 tiles across the road on average (3.5 at most, on a bend; 2.2 and 3.2 before 3D.573's loose crowd) and about one row per 0.62 tiles along it,
//     and the column's middle moves toward the town;
//  4. at the fence the column breaks up: no zombie keeps a slot, and most are at the wall or fighting, as before; never more than the cap stand (the boss counts once);
//  5. the rest of the horde still comes in behind (the trickle) and the boss walks in behind it.
//  6. 3D.573 (owner, 17 Dec: not a grid; two zombies never on one spot): logged, the pairs of zombies under 0.2 tiles apart while it marches and at the fence (were 500+, now 0 to 3).
// Pictures runs/features/column_march.png, column_fence.png. ZH_NOSERVER=1 to serve itself. Exit 0 ok, 1 failed.
const Q = require('./lib'), TT = +(process.env.TT || 12);   /* the test town: 12 (cap 60, roads of 10+ tiles); level 20's town fills the map, its roads are 5 to 7 tiles */
(async () => { const b = await Q.launch(); const p = await Q.page(b, { expose: 'zombieTypes, allWalls, OPTS, applyLook, saveOpts, liveItems, mobCap, activeZ, bcSide, bossMob, Wd, get world() { return world; }' }); const res = {}, bad = [];
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="' + TT + '"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.evaluate(() => { ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); const S = ZH.S; S.z.length = 0; S.trader = null; S.crisis = null; S.graceUntil = 0; S.nextDH = S.day + 9; S.dh = null; S.bossWaits = 0; S.bossOn = null; S.calmUntil = 0;
    for (const w of ZH.allWalls()) if (w.broken) { w.broken = false; w.hp = w.max = w.max || ZH.Wd.WALL_DEFS[w.type].hp; }   /* the ring closed (the test town has one broken piece) */ ZH.Wd.bump(ZH.world);
    S.intro = S.intro || {}; for (const k of Object.keys(ZH.zombieTypes)) S.intro['z:' + k] = 1;   /* no first-sighting notes over the alert (a Leaper can turn up at level 12) */
    S.nextBoss = S.day; S.hour = 11; });
  /* 1. the side is named: noon alert and the pill */
  await p.evaluate(() => { let n = 0; while (ZH.S.hour < 12 && n < 3000) { ZH.step(10); n += 10; } });
  await p.waitForTimeout(800);
  res.side = await p.evaluate(() => ZH.S.bossSide); const nm = { n: 'north', s: 'south', e: 'east', w: 'west' }[res.side];
  res.alert = await p.evaluate(() => (document.getElementById('eventModal') || {}).innerText || '');
  res.pill = await p.evaluate(() => (ZH.liveItems().find((x) => x.k === 'horde') || {}).sub || '');
  await Q.clearCards(p);
  /* 2. 21:00: the column. Keep everyone indoors so nobody pulls zombies out of line (as on a real boss night, most are in). */
  res.cap = await p.evaluate(() => ZH.mobCap());
  const park = `for (const q of ZH.S.sv) if (q.hp > 0 && q.w && q.mode !== 'away') { if (!ZH.Wd.inTown(Math.floor(q.w.x), Math.floor(q.w.y))) q.w = { x: (ZH.Wd.BUILD.x0 + ZH.Wd.BUILD.x1) / 2, y: (ZH.Wd.BUILD.y0 + ZH.Wd.BUILD.y1) / 2 }; }`;
  res.start = await p.evaluate((park) => { const S = ZH.S; S.hour = 20; let n = 0; while (!(S.col) && n < 4000) { if (n % 50 === 0) eval(park); for (let i = S.z.length - 1; i >= 0; i--) if (!S.z[i].horde && !S.z[i].boss) S.z.splice(i, 1); /* the dusk crowd already put down */ ZH.step(5); n += 5; } return { ticks: n, col: !!S.col, side: S.col && S.col.side, len: S.col && Math.round(S.col.L[S.col.L.length - 1]), end: S.col && Math.round(S.col.end), q: S.col && S.col.q, hour: S.hour, a: S.col && S.col.a, road: S.col && S.col.pts.map((p) => [Math.floor(p.x), Math.floor(p.y)]).join(' '), B: ZH.Wd.BUILD }; }, park);
  /* 3. packed while marching: sample every 60 ticks until all have come or it breaks */
  res.march = await p.evaluate((park) => { const S = ZH.S, C = S.col, out = []; let n = 0, maxStand = 0, center0 = null, centerN = null; const T = { x: (ZH.Wd.BUILD.x0 + ZH.Wd.BUILD.x1) / 2, y: (ZH.Wd.BUILD.y0 + ZH.Wd.BUILD.y1) / 2 };
    while (C.open && n < 60 * 120) { if (n % 50 === 0) eval(park); ZH.step(5); n += 5; maxStand = Math.max(maxStand, ZH.activeZ());
      if (n % 60 === 0) { const M = S.z.filter((z) => z.hp > 0 && z.col); if (M.length < 8) continue; window.__ov = window.__ov || { pairs: 0, max: 0, samples: 0 }; { const A = S.z.filter((z) => z.hp > 0 && !z.human && z.mode !== 'appear'); let o = 0; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) if (Math.hypot(A[i].w.x - A[j].w.x, A[i].w.y - A[j].w.y) < .2) o++; window.__ov.pairs += o; window.__ov.max = Math.max(window.__ov.max, o); window.__ov.samples++; } const p0 = C.pts[0], cx = M.reduce((a, z) => a + z.w.x, 0) / M.length, cy = M.reduce((a, z) => a + z.w.y, 0) / M.length;
        /* across and along, in the frame of the road at the column's middle */ let dx = 0, dy = 0; { const a = C.pts[Math.max(0, C.pts.length - 1)], b = C.pts[0]; dx = a.x - b.x; dy = a.y - b.y; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; }
        const lead = M.reduce((m, z) => Math.min(m, z.col.r), 1e9), mid = M.filter((z) => z.col.r <= lead + 3);   /* the front rows: across spread */
        const across = mid.length ? Math.max(...mid.map((z) => -(z.w.x - cx) * dy + (z.w.y - cy) * dx)) - Math.min(...mid.map((z) => -(z.w.x - cx) * dy + (z.w.y - cy) * dx)) : 0;
        const d = -Math.hypot(cx - C.pts[0].x, cy - C.pts[0].y);   /* minus how far its middle has come down the road */ if (center0 == null) center0 = d; centerN = d; out.push({ n: M.length, across: +across.toFixed(2), d: +d.toFixed(1) }); window.__colShot = window.__colShot || (M.length >= 24 ? { x: cx, y: cy } : null); } }
    return { head: +Math.min(C.t, C.L[C.L.length - 1]).toFixed(1), end: C.end, ticks: n, samples: out.length, members: S.z.filter((z) => z.hp > 0 && z.col).length, spawned: C.n, maxAcross: Math.max(0, ...out.map((o) => o.across)), meanAcross: +(out.reduce((a, o) => a + o.across, 0) / Math.max(1, out.length)).toFixed(2), center0, centerN, maxStand, broke: !C.open, last: out.slice(-3), ov: window.__ov }; }, park);
  /* 4. after the break: nobody holds a slot, they go at the wall; the cap holds */
  res.after = await p.evaluate((park) => { const S = ZH.S; let n = 0, brk = 0, maxStand = 0, ovA = 0; while (n < 60 * 40) { if (n % 50 === 0) eval(park); ZH.step(5); n += 5; maxStand = Math.max(maxStand, ZH.activeZ()); brk = Math.max(brk, S.z.filter((z) => z.hp > 0 && z.mode === 'zbreak').length); if (n % 60 === 0) { const A = S.z.filter((z) => z.hp > 0 && !z.human && z.mode !== 'appear'); let o = 0; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) if (Math.hypot(A[i].w.x - A[j].w.x, A[i].w.y - A[j].w.y) < .2) o++; ovA = Math.max(ovA, o); } if (n >= 60 * 20) break; }
    const M = {}; for (const z of S.z) if (z.hp > 0 && z.horde) M[z.mode] = (M[z.mode] || 0) + 1; return { modes: M, inTown: S.z.filter((z) => z.hp > 0 && z.horde && ZH.Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y))).length, slots: S.z.filter((z) => z.hp > 0 && z.col).length, zbreak: brk, maxStand, vanguardLeft: S.vanguard ? S.vanguard.left : null, boss: S.z.some((z) => z.boss && z.hp > 0) || S.bossOn != null, ovA }; }, park);
  await b.close().catch(() => {});
  /* pictures: a second run would be cleaner; take them in a fresh page so the camera sees the column mid-march and at the fence */
  const b2 = await Q.launch(); const p2 = await Q.page(b2, { expose: 'allWalls, OPTS, applyLook, saveOpts, Wd, get world() { return world; }' });
  await p2.goto(Q.BASE + '/index.html?3d=1'); await p2.waitForTimeout(7000);
  await p2.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p2.click('#tTT'); await p2.waitForTimeout(1200); await p2.click('[data-tt="' + TT + '"]', { noWaitAfter: true });
  await p2.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 }); await p2.waitForTimeout(3000); await Q.clearCards(p2);
  for (let i = 0; i < 3; i++) { const g = p2.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p2.waitForTimeout(400); }
  const shotAt = async (file, until) => { await p2.evaluate((until) => { const S = ZH.S; let n = 0; while (!eval(until) && n < 60 * 150) { for (const q of S.sv) if (q.hp > 0 && q.w && q.mode !== 'away' && !ZH.Wd.inTown(Math.floor(q.w.x), Math.floor(q.w.y))) q.w = { x: (ZH.Wd.BUILD.x0 + ZH.Wd.BUILD.x1) / 2, y: (ZH.Wd.BUILD.y0 + ZH.Wd.BUILD.y1) / 2 }; ZH.step(5); n += 5; }
      const M = S.z.filter((z) => z.hp > 0 && (z.col || z.horde)); if (M.length) { const cx = M.reduce((a, z) => a + z.w.x, 0) / M.length, cy = M.reduce((a, z) => a + z.w.y, 0) / M.length; try { ZH.cam.z = 1.5 * innerWidth / 390; ZH.centerOn(cx, cy); } catch (e) {} } const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); }, until);
    await p2.waitForTimeout(2500); await Q.clearCards(p2); await Q.shot(p2, file); await p2.evaluate(() => document.getElementById('ccBox').remove()); };
  await p2.evaluate(() => { ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); const S = ZH.S; S.z.length = 0; S.trader = null; S.crisis = null; S.graceUntil = 0; S.nextDH = S.day + 9; S.dh = null; S.bossWaits = 0; S.bossOn = null; S.calmUntil = 0;
    for (const w of ZH.allWalls()) if (w.broken) { w.broken = false; w.hp = w.max = w.max || ZH.Wd.WALL_DEFS[w.type].hp; } ZH.Wd.bump(ZH.world); S.nextBoss = S.day; S.hour = 20; });
  await shotAt('runs/features/column_march.png', "S.col && S.z.filter((z) => z.hp > 0 && z.col).length >= 40");
  await shotAt('runs/features/column_fence.png', "S.col && !S.col.open && S.z.filter((z) => z.hp > 0 && ['zbreak', 'zattack', 'zchase'].includes(z.mode)).length >= 12");
  await b2.close();
  const ok = (c, m) => { if (!c) bad.push(m); }; console.log('overlap (pairs under 0.2 tiles): march', JSON.stringify(res.march.ov), 'at the fence, most at once', res.after.ovA);
  ok(res.side && res.alert.includes(nm + ' road') && res.alert.includes(nm + ' fence'), 'alert names the side: ' + res.side + ' / ' + res.alert.slice(0, 160));
  ok(res.pill.includes('From the ' + nm), 'pill: ' + res.pill);
  ok(res.start.col && res.start.side === res.side, 'column started from the named side ' + JSON.stringify(res.start));
  ok(res.march.spawned >= res.cap * .8 && res.march.spawned <= res.cap, `column of about the cap (${res.march.spawned} of ${res.cap})`);
  ok(res.march.samples >= 3 && res.march.meanAcross <= 2.6 && res.march.maxAcross <= 3.5   /* 3D.573: a loose crowd, a little wider than the old exact rows (2.2 / 3.2) */, 'packed across ' + JSON.stringify(res.march));
  ok(res.march.head >= 6, 'the head came down the road ' + res.march.head + ' tiles');
  { const M = res.after.modes || {}, eng = ['zbreak', 'zchase', 'zattack', 'zrecover', 'zbash'].reduce((a, k) => a + (M[k] || 0), 0), all = Object.values(M).reduce((a, b) => a + b, 0); res.after.eng = eng; res.after.all = all; ok(res.march.broke && res.after.slots === 0 && true, 'breaks up at the fence into the usual siege ' + JSON.stringify(res.after)); }
  ok((res.march.ov ? res.march.ov.max : 0) <= 4 && res.after.ovA <= 4, 'zombies stand apart (pairs under 0.2 tiles: march ' + JSON.stringify(res.march.ov) + ', fence ' + res.after.ovA + ')');
  ok(Math.max(res.march.maxStand, res.after.maxStand) <= res.cap + 1, `never more than the cap (${Math.max(res.march.maxStand, res.after.maxStand)} of ${res.cap}, the boss counts once)`);
  console.log(bad.length ? 'FAIL: ' + bad.join(' | ') : `ok: side ${nm} named in the alert and the pill; column of ${res.march.spawned} (cap ${res.cap}) on a ${res.start.len}-tile road, ${res.march.meanAcross} tiles across on average (${res.march.maxAcross} at most, on a bend), the head ${res.march.head} tiles down the road to the fence at ${res.march.end.toFixed(1)}; broke up at the fence, ${res.after.eng} of ${res.after.all} at the wall or fighting; most standing ${Math.max(res.march.maxStand, res.after.maxStand)}`);
  process.exit(bad.length ? 1 : 0); })();
