// tools/qa/horde_soak.js TOWN [STAGES] [SECS] — big hordes in the real 3D game, measured over time (overnight horde run, 20 Dec 2026).
// TOWN: a test town level (L12, L15, L17, L20) or a backup file (s41_d40.json). STAGES: horde sizes, e.g. 100,300,500 (default).
// SECS: real seconds per stage (default 180). Env: SPEED=1|2|3 (default 1), KIND=walker|mix (default mix: the town's own kinds),
// GOD=1 nobody in town can die (keeps the fight going), HOUR=22 (the game hour each stage starts at), REPEAT=N (play the stages N times,
// to look for growth), TURBO=K (K extra game steps every 100 ms, for game time on a slow machine), BOSS=1 (each stage is a real boss night through the Test town jump instead of spawned zombies), OUT=file.json.
// Each sample (every 10 s): frame ms (ZH3D.frame), sim step ms (simTick, wrapped), sim steps a second against 60 x speed, draw calls and
// triangles a frame, JS heap, geometries / textures, scene objects, bodies lying, zombies standing and their figures; and checks:
// page errors, zombies inside a wall or building for 3 samples, zombies not moving for 3 samples while walking or chasing, figures missing,
// survivors' bones frozen (the A1 tracker), survivors not moving for 3 samples while walking. Heap after a forced GC at each stage's end.
// Serve the repo first (python3 -m http.server 8765, or ZH_BASE). Exit 0 always; read the summary (FLAGS: lines).
const Q = require('./lib'); const fs = require('fs'), path = require('path');
const arg = process.argv[2] || 'L15', STAGES = (process.argv[3] || '100,300,500').split(',').map(Number), SECS = +(process.argv[4] || 180);
const SPEED = +(process.env.SPEED || 1), KIND = process.env.KIND || 'mix', GOD = !!process.env.GOD, HOUR = +(process.env.HOUR ?? 22), REPEAT = +(process.env.REPEAT || 1), BOSS = !!process.env.BOSS, TURBO = +(process.env.TURBO || 0);
const file = /^L\d+$/.test(arg) ? path.join(__dirname, '../../assets/testtowns', arg + '.json') : arg;
const BAK = JSON.parse(fs.readFileSync(file, 'utf8'));
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '' });
  const cdp = await p.context().newCDPSession(p);
  /* simTick timed: the game's step is renamed and called from a wrapper */
  await p.route(/js\/game\.js/, async (r) => { let t = await (await r.fetch()).text(); const a = 'function simTick() { Wd.touch();';
    if (!t.includes(a)) console.log('WARN: simTick not found, sim time not measured');
    t = t.replace(a, 'function simTick() { const __t = performance.now(); try { simTick0(); } finally { const M = window.__M; if (M) { const d = performance.now() - __t; M.simN++; M.simMs += d; if (d > M.simMax) M.simMax = d; } } }\nfunction simTick0() { Wd.touch();')
      .replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, ttJump, ttTool, testTown, menuPaused, get modalOpen() { return modalOpen; }, mobCap, activeZ,');
    r.fulfill({ body: t, contentType: 'application/javascript' }); });
  const sv = BAK.save || BAK; if (/^L\d+$/.test(arg)) sv.S.testTown = { lvl: +arg.slice(1), build: 'horde' };
  else sv.S.testTown = { lvl: sv.S.lvl, build: 'horde' };   /* the Test sheet's jumps work in a backup too */
  const save = JSON.stringify({ ...sv, sid: 'import', time: sv.time || Date.now() });
  await p.addInitScript(([s, sp]) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); localStorage.setItem('zhSpeed', String(sp)); sessionStorage.setItem('zhPut', '1'); } } catch (e) { /* */ } }, [save, SPEED]);
  await p.goto(Q.BASE + '/index.html?3d=1&play=1');
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 300000 }); await p.waitForTimeout(5000);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); const l = document.getElementById('lkSw'); if (l) l.click(); }); await Q.clearCards(p);   /* the phone look's lock screen: swipe up */
  const info = await p.evaluate(() => ({ build: ZH.BUILD_TAG, day: ZH.S.day, hour: ZH.S.hour, lvl: ZH.S.lvl, people: ZH.S.sv.length, buildings: ZH.world.buildings.length, speed: ZH.simSpeed, test: ZH.testTown() }));
  console.log('town', arg, JSON.stringify(info), 'stages', STAGES.join(','), 'secs', SECS, 'speed', SPEED, 'kind', KIND, GOD ? 'GOD' : '', BOSS ? 'BOSS' : '');
  await p.evaluate(([GOD, TURBO]) => {
    window.__M = { fN: 0, fMs: 0, fMax: 0, calls: 0, tris: 0, simN: 0, simMs: 0, simMax: 0, raf: 0 };
    const R = ZH3D.renderer, f0 = ZH3D.frame; ZH3D.frame = function () { R.info.autoReset = false; R.info.reset(); const t = performance.now(); try { return f0.apply(this, arguments); } finally { const d = performance.now() - t, M = __M; M.fN++; M.fMs += d; if (d > M.fMax) M.fMax = d; M.calls += R.info.render.calls; M.tris += R.info.render.triangles; R.info.autoReset = true; } };
    const raf = window.requestAnimationFrame.bind(window); (function cnt() { __M.raf++; raf(cnt); })();
    ZH3D.track.on = true; ZH3D.track.log.length = 0;
    if (TURBO) setInterval(() => { if (ZH.menuPaused() || ZH.modalOpen) return; for (let i = 0; i < TURBO; i++) ZH.simTick(); }, 100);   /* more game time a real second than this machine's frame rate allows */
    if (GOD) setInterval(() => { for (const q of ZH.S.sv) { if (q.hp > 0 && q.hp < 40) q.hp = Math.min(q.max, 60); } }, 250);
    /* keep cards from stopping the clock: the first button of an event, accept newcomers */
    setInterval(() => { for (let i = 0; i < 8; i++) { const bs = [...document.querySelectorAll('#eventModal .evBox:not(.liveCard) button')]; if (!bs.length) break; (bs.find((x) => /got it|ok|good|later|no more|close|continue/i.test(x.textContent)) || bs[0]).click(); } const a = document.getElementById('acceptReq'); if (a) a.click(); }, 2000);
    window.__snap = () => { const M = __M, S = ZH.S, out = { f: M.fN ? +(M.fMs / M.fN).toFixed(1) : null, fMax: Math.round(M.fMax), fps: +(M.fN / 10).toFixed(1), raf: M.raf, calls: M.fN ? Math.round(M.calls / M.fN) : null, tris: M.fN ? Math.round(M.tris / M.fN / 1000) : null,
        sim: M.simN ? +(M.simMs / M.simN).toFixed(2) : null, simMax: Math.round(M.simMax), simN: M.simN };
      for (const k in M) M[k] = 0;
      const R = ZH3D.renderer, z = S.z.filter((q) => q.hp > 0); let objs = 0; ZH3D.sceneRef.traverse(() => objs++);
      Object.assign(out, { heap: Math.round(performance.memory.usedJSHeapSize / 1e6), geo: R.info.memory.geometries, tex: R.info.memory.textures, objs, z: z.length, figs: ZH3D.zeds().size, lying: ZH3D.lying().n, dead: S.z.length - z.length, hour: S.day + ':' + S.hour, tick: ZH.tick,
        up: S.sv.filter((q) => q.hp > 0 && q.mode !== 'down').length, down: S.sv.filter((q) => q.mode === 'down').length, corpses: (ZHG.corpses || []).length });
      /* stuck checks */
      const W = ZH.world, Wd = ZH.Wd, st = (window.__st ||= { z: new Map(), s: new Map() }), flags = [];
      for (const q of z) { if (!q.w) continue; const tx = Math.floor(q.w.x), ty = Math.floor(q.w.y); const wl = Wd.wallAt(W, tx, ty), inWall = !!wl && !wl.broken && wl.type !== 'gate';
        const inB = !inWall && !Wd.walkable(W, tx, ty, true) && !Wd.walkable(W, tx, ty); const r = st.z.get(q) || { n: 0, x: q.w.x, y: q.w.y, still: 0 };
        r.n = inWall || inB ? r.n + 1 : 0; const mv = Math.hypot(q.w.x - r.x, q.w.y - r.y); r.still = mv < .05 && ['zchase', 'zmarch', 'zwander', 'chase', 'zroam'].includes(q.mode) ? r.still + 1 : 0; r.x = q.w.x; r.y = q.w.y; st.z.set(q, r);
        if (r.n === 3) flags.push(`zombie ${q.type} inside a ${inWall ? 'wall' : 'building/blocked tile'} at ${tx},${ty} mode ${q.mode}`);
        if (r.still === 3) flags.push(`zombie ${q.type} not moving at ${tx},${ty} mode ${q.mode} target ${q.target ? (q.target.name || q.target.type || 'b') : '-'} path ${q.path ? q.path.length : 0}`); }
      for (const q of S.sv) { if (!q.w || q.hp <= 0 || ['away', 'hospital', 'down', 'errand'].includes(q.mode)) continue; const r = st.s.get(q) || { x: q.w.x, y: q.w.y, still: 0, mode: q.mode };
        const mv = Math.hypot(q.w.x - r.x, q.w.y - r.y); r.still = mv < .05 && q.moving && q.mode === r.mode ? r.still + 1 : 0; r.x = q.w.x; r.y = q.w.y; r.mode = q.mode; st.s.set(q, r);
        if (r.still === 3) flags.push(`survivor ${q.name} 'moving' but still for 30 s at ${q.w.x.toFixed(1)},${q.w.y.toFixed(1)} mode ${q.mode} (${(q.why || '').slice(0, 50)})`); }
      const P = ZH3D.people(), miss = S.sv.filter((q) => !['away', 'hospital', 'errand'].includes(q.mode) && !P.has(q)).map((q) => q.name + ' ' + q.mode);
      if (miss.length) flags.push('survivor figures missing: ' + miss.slice(0, 5).join(', '));
      const nofig = z.filter((q) => !ZH3D.zeds().has(q) && q.w).length; if (nofig > 5) flags.push(nofig + ' zombies standing with no figure');
      out.flags = flags; return out; };
    window.__horde = (n, kind) => { const S = ZH.S, W = ZH.world, Wd = ZH.Wd, Z = Wd.WALLZONE, kinds = Object.keys(ZH.zombieTypes).filter((k) => ZH.zombieTypes[k].name && !['boss', 'raider', 'dog', 'alpha'].includes(k) && (ZH.zombieTypes[k].hp || 0) < 200);
      let made = 0; for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, rx = (Z.x1 - Z.x0) / 2 + 3 + Math.random() * 4, ry = (Z.y1 - Z.y0) / 2 + 3 + Math.random() * 4;
        const t = Wd.nearestWalkable(W, Math.round((Z.x0 + Z.x1) / 2 + Math.cos(a) * rx), Math.round((Z.y0 + Z.y1) / 2 + Math.sin(a) * ry)); if (!t) continue;
        ZH.spawn(t.x, t.y, kind === 'mix' ? kinds[(Math.random() * kinds.length) | 0] : kind); made++; } return { made, kinds: kind === 'mix' ? kinds.length : 1 }; };
  }, [GOD, TURBO]);
  const all = { town: arg, info, speed: SPEED, kind: KIND, god: GOD, boss: BOSS, stages: [] }; const gcHeap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await p.waitForTimeout(500); const h = await cdp.send('Runtime.getHeapUsage'); return Math.round(h.usedSize / 1e6); };
  const heap0 = await gcHeap(); console.log('heap after GC at start', heap0, 'MB');
  for (let rep = 0; rep < REPEAT; rep++) for (const n of STAGES) {
    const st = await p.evaluate(([n, kind, hour, boss]) => { const S = ZH.S; for (const z of S.z) if (!z.human) z.hp = 0; S.hour = hour; let r;
      if (boss) { S.lvUp = S.lvUp || null; r = { jump: ZH.ttJump('boss') }; } else r = window.__horde(n, kind);
      __snap(); return r; }, [n, KIND, HOUR, BOSS]);
    const t0 = Date.now(), rows = [], flags = new Map();
    while (Date.now() - t0 < SECS * 1000) { await p.waitForTimeout(10000); await Q.clearCards(p);
      const s = await p.evaluate(() => { const L = ZH.S.z.filter((q) => q.hp > 0 && q.w); if (L.length) { const c = L[(Math.random() * L.length) | 0]; ZH.centerOn(c.w.x, c.w.y); } return __snap(); });
      s.heap = Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1e6);
      for (const f of s.flags) flags.set(f.replace(/\d+(\.\d+)?/g, '#'), (flags.get(f.replace(/\d+(\.\d+)?/g, '#')) || 0) + 1), (flags.size < 400 && !flags.has('ex:' + f) && flags.set('ex:' + f, 1));
      delete s.flags; rows.push(s); console.log(`  [${n}${rep ? ' r' + rep : ''}] ${JSON.stringify(s)}`); }
    const frozen = await p.evaluate(() => { const L = ZH3D.track.log.filter((e) => /FROZEN/.test(e.flag)); const by = {}; for (const e of L) by[e.name + ' ' + e.mode + ' ' + e.clip] = (by[e.name + ' ' + e.mode + ' ' + e.clip] || 0) + 1; ZH3D.track.log.length = 0; return by; });
    const heapGC = await gcHeap(); const errs = p.errs.splice(0);
    const agg = (k) => { const v = rows.map((r) => r[k]).filter((x) => x != null); return v.length ? +(v.reduce((a, c) => a + c, 0) / v.length).toFixed(2) : null; };
    const stg = { n, rep, start: st, f: agg('f'), fps: agg('fps'), calls: agg('calls'), tris: agg('tris'), sim: agg('sim'), simPerSec: +(agg('simN') / 10).toFixed(1), simWant: 60 * SPEED, heapGC, objs: rows.length && rows[rows.length - 1].objs, geo: rows.length && rows[rows.length - 1].geo, tex: rows.length && rows[rows.length - 1].tex,
      zEnd: rows.length && rows[rows.length - 1].z, errors: errs.slice(0, 8), frozen, flags: [...flags].filter(([k]) => !k.startsWith('ex:')).map(([k, v]) => v + 'x ' + k).slice(0, 30), examples: [...flags.keys()].filter((k) => k.startsWith('ex:')).slice(0, 15).map((k) => k.slice(3)) };
    all.stages.push({ ...stg, rows }); console.log('STAGE', JSON.stringify(stg));
    if (process.env.SHOTS) await Q.shot(p, `${process.env.SHOTS}_${arg.replace(/\W/g, '')}_${n}_${rep}.png`).catch(() => {}); }
  all.heap0 = heap0; fs.writeFileSync(process.env.OUT || `/tmp/horde/horde_${path.basename(arg, '.json')}_${Date.now()}.json`, JSON.stringify(all, null, 1));
  await b.close(); })().catch((e) => { console.log('HARNESS ERROR', e && e.stack || e); process.exit(3); });
