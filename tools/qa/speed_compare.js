// tools/qa/speed_compare.js TOWN [HOURS=12] [speeds=1,2,3,1] — does the game play the same at every speed? (overnight horde run, 20 Dec 2026)
// The speed button only changes how many game steps run per screen frame, so a town should play out the same at 1x, 2x and 3x. This loads the
// town fresh for each speed, drives the browser's frame clock by hand (a pretend 60 Hz screen, so this slow machine runs every speed at its
// true rate; the 3D is worked out each frame but not drawn), makes every game step use the same random numbers (a seeded generator, only
// inside the game step), presses the Test town jump JUMP (env, default boss) at the start, and records a fingerprint of the town every game
// hour. Speeds that give different fingerprints are reported with the first hour and what differs. The speed list may repeat a speed (the
// default runs 1x twice) to show the run itself repeats. Serve the repo first (ZH_BASE). Exit 0 all the same, 1 different.
const Q = require('./lib'); const fs = require('fs'), path = require('path');
const arg = process.argv[2] || 'L15', HOURS = +(process.argv[3] || 12), SPEEDS = (process.argv[4] || '1,2,3,1').split(',').map(Number), JUMP = process.env.JUMP ?? 'boss';
const file = /^L\d+$/.test(arg) ? path.join(__dirname, '../../assets/testtowns', arg + '.json') : arg;
const BAK = JSON.parse(fs.readFileSync(file, 'utf8'));
async function run(b, speed) {
  const p = await Q.page(b, { w: 390, h: 844, look: '' }); const sv = JSON.parse(JSON.stringify(BAK.save || BAK)); sv.S.testTown = { lvl: sv.S.lvl, build: 'speed' };
  const save = JSON.stringify({ ...sv, sid: 'import', time: Date.now() });
  await p.route(/js\/game\.js/, async (r) => { let t = await (await r.fetch()).text();
    t = t.replace('function simTick() { Wd.touch();', 'function simTick() { const __r = Math.random; if (window.__SEED) Math.random = window.__SEED; try { simTick0(); } finally { Math.random = __r; } if (window.__FP && tick % 1000 === 0) window.__FP(); }\nfunction simTick0() { Wd.touch();')
      .replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, ttJump, menuPaused, get modalOpen() { return modalOpen; }, get guest() { return guest; },');
    r.fulfill({ body: t, contentType: 'application/javascript' }); });
  await p.addInitScript(([s, sp]) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); localStorage.setItem('zhSpeed', String(sp)); sessionStorage.setItem('zhPut', '1'); } } catch (e) { /* */ } }, [save, speed]);
  await p.goto(Q.BASE + '/index.html?3d=1&play=1');
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 300000 }); await p.waitForTimeout(4000);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); const l = document.getElementById('lkSw'); if (l) l.click(); }); await p.waitForTimeout(1000); await Q.clearCards(p);
  const r = await p.evaluate(async ([HOURS, JUMP]) => {
    /* the pretend screen: requestAnimationFrame and performance.now driven by hand; drawing skipped */
    const R = ZH3D.renderer, pn = performance.now.bind(performance); window.__VT = { q: [], t: pn() };
    window.requestAnimationFrame = (cb) => { __VT.q.push(cb); return __VT.q.length; }; performance.now = () => __VT.t; R.render = function () {};
    let s = 12345; window.__SEED = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const S = ZH.S, prints = [], cards = [];
    const clear = () => { for (let i = 0; i < 6; i++) { const box = document.querySelector('#eventModal .evBox'); if (!box) break; const bs = [...box.querySelectorAll('button')]; if (!bs.length) break; cards.push(ZH.tick + ':' + (box.textContent || '').replace(/\s+/g, ' ').slice(0, 50)); const rr = Math.random; Math.random = __SEED; try { (bs.find((x) => /welcome|got it|ok|good|later|no more|close|continue/i.test(x.textContent)) || bs[0]).click(); } finally { Math.random = rr; } }
      const l = document.getElementById('lkSw'); if (l) l.click(); const pn2 = document.getElementById('infoPanel'); if (pn2 && pn2.classList.contains('show')) { const x = document.getElementById('closeInfo'); if (x) x.click(); } };
    const fp = () => { const r1 = (v) => Math.round(v * 100) / 100, live = S.z.filter((z) => z.hp > 0); let ph = 0; for (const q of S.sv) if (q.w) ph = (ph * 31 + Math.round(q.w.x * 10) * 7 + Math.round(q.w.y * 10)) % 1e9;
      let zh = 0; for (const z of live) if (z.w) zh = (zh * 31 + Math.round(z.w.x * 10) * 7 + Math.round(z.w.y * 10)) % 1e9;
      return { tick: ZH.tick, at: S.day + ':' + S.hour, sv: S.sv.length, up: S.sv.filter((q) => q.hp > 0 && q.mode !== 'down').length, down: S.sv.filter((q) => q.mode === 'down').length, hp: Math.round(S.sv.reduce((a, q) => a + Math.max(0, q.hp), 0)),
        z: live.length, zhp: Math.round(live.reduce((a, z) => a + z.hp, 0)), kills: S.kills || 0, food: r1(S.food), water: r1(S.water), wood: r1(S.wood || 0), mat: r1(S.mat || 0), ph, zh, boss: S.bossOn, modes: S.sv.map((q) => q.mode[0]).join('') }; };
    const step = () => { __VT.t += 1000 / 60; const q = __VT.q; __VT.q = []; for (const cb of q) cb(__VT.t); };
    for (let i = 0; i < 4; i++) step();   /* let the loop settle with no game time yet */
    { const rr = Math.random; Math.random = __SEED; try { window.__jmsg = JUMP ? ZH.ttJump(JUMP) : ''; } finally { Math.random = rr; } }
    const goal = ZH.tick + HOURS * 1000; let frames = 0, stuck = 0; window.__FP = () => prints.push(fp());   /* at the exact step every game hour, whatever the speed */
    while (ZH.tick < goal) { const t0 = ZH.tick; step(); frames++; if (ZH.tick === t0) { stuck++; clear(); if (stuck > 2000) break; } else stuck = 0;
      if (frames % 200 === 0) await new Promise((res) => setTimeout(res, 0)); }
    return { prints, cards: cards.slice(0, 20), frames, stuck, msg: window.__jmsg, speed: ZH.simSpeed, end: fp() }; }, [HOURS, JUMP]);
  r.errors = p.errs.slice(0, 5); await p.close(); return r; }
(async () => { const b = await Q.launch(); const runs = [];
  for (const sp of SPEEDS) { const t = Date.now(); const r = await run(b, sp); runs.push(r); console.log(`speed ${sp}x (game speed ${r.speed}): ${r.prints.length} game hours in ${r.frames} frames, ${Math.round((Date.now() - t) / 1000)} s; end ${JSON.stringify(r.end)}; errors ${JSON.stringify(r.errors)}${r.stuck ? '; STOPPED (no game time for 2000 frames)' : ''}`); }
  const base = runs[0]; let diff = 0;
  for (let i = 1; i < runs.length; i++) { const r = runs[i]; const n = Math.min(base.prints.length, r.prints.length); let first = null;
    for (let h = 0; h < n; h++) { const a = base.prints[h], c = r.prints[h]; const keys = Object.keys(a).filter((k) => k !== 'tick' && JSON.stringify(a[k]) !== JSON.stringify(c[k])); if (keys.length) { first = { hour: h + 1, at: a.at, keys: keys.map((k) => `${k}: ${JSON.stringify(a[k])} vs ${JSON.stringify(c[k])}`) }; break; } }
    console.log(`${SPEEDS[0]}x vs ${SPEEDS[i]}x: ` + (first ? `DIFFERENT from game hour ${first.hour} (${first.at}): ${first.keys.join('; ')}` : `the same for ${n} game hours`)); if (first) diff++; }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify({ speeds: SPEEDS, runs }, null, 1));
  await b.close(); process.exit(diff ? 1 : 0); })().catch((e) => { console.log('ERROR', e.stack || e); process.exit(3); });
