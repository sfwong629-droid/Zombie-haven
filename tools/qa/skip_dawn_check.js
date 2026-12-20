// tools/qa/skip_dawn_check.js — "Skip to dawn" stops where it should on any screen (overnight horde run, 20 Dec 2026).
// The game looked at the skip (and every other once-a-half-second job in frame()) only on a frame that ended exactly on a step number that
// divides by 30. Skipping runs 30 steps a frame, so when a frame's steps are capped at 30 (any frame of 16.7 ms or more: a 60 Hz screen, or a
// busy phone) the step number keeps the same remainder and the skip never ended: 30x on through 04:00, the dawn and the next day, and past
// walkers that turned up. This drives the frame clock by hand (screens of 60 Hz, 50 Hz and a slow 25 Hz), starts the skip at a step number
// that does not divide by 30, and expects it to end by 04:00 (or as soon as a zombie is put in town).
// Serve the repo first (ZH_BASE). Exit 0 ok, 1 failed.
const Q = require('./lib'); const fs = require('fs'), path = require('path');
const BAK = JSON.parse(fs.readFileSync(path.join(__dirname, '../../assets/testtowns/L15.json'), 'utf8'));
async function run(b, dt, zombie) {
  const p = await Q.page(b, { w: 390, h: 844, look: '' }); const sv = JSON.parse(JSON.stringify(BAK.save || BAK)); sv.S.testTown = { lvl: sv.S.lvl, build: 'skip' };
  const save = JSON.stringify({ ...sv, sid: 'import', time: Date.now() });
  await p.route(/js\/game\.js/, async (r) => { const t = (await (await r.fetch()).text()).replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, nightClear, get skipping() { return skipping; }, setTick(v) { tick = v; },'); r.fulfill({ body: t, contentType: 'application/javascript' }); });
  await p.addInitScript((s) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); localStorage.setItem('zhSpeed', '1'); sessionStorage.setItem('zhPut', '1'); } } catch (e) { /* */ } }, save);
  await p.goto(Q.BASE + '/index.html?3d=1&play=1');
  await p.waitForFunction(() => window.ZH3D && ZH3D.ready && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 300000 }); await p.waitForTimeout(4000);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); const l = document.getElementById('lkSw'); if (l) l.click(); }); await Q.clearCards(p);
  const r = await p.evaluate(async ([dt, zombie]) => {
    const R = ZH3D.renderer; window.__VT = { q: [], t: performance.now() }; window.requestAnimationFrame = (cb) => { __VT.q.push(cb); return 1; }; const pn = performance.now.bind(performance); performance.now = () => __VT.t; R.render = function () {};
    const step = () => { __VT.t += dt; const q = __VT.q; __VT.q = []; for (const cb of q) cb(__VT.t); };
    const clear = () => { for (let i = 0; i < 6; i++) { const bs = [...document.querySelectorAll('#eventModal .evBox button')]; if (!bs.length) break; (bs.find((x) => /welcome|got it|ok|good|later|no more|close|continue/i.test(x.textContent)) || bs[0]).click(); } for (const a of ZH.alerts.values()) a.dismissed = true; };
    const S = ZH.S; await new Promise((res) => setTimeout(res, 300)); for (let i = 0; i < 4; i++) step();   /* the frame already asked of the real screen comes in, and asks this one from then on */
    for (const z of S.z) z.hp = 0; S.hour = zombie ? 0 : 3; S.nightSpawned = 1e6;   /* the night's waves are all in */ for (let i = 0; i < 6; i++) step(); clear();
    const k0 = ZH.tick; for (let i = 0; i < 300 && !(document.getElementById('skipDawn') && document.getElementById('skipDawn').style.display !== 'none'); i++) { clear(); step(); }
    const btn = document.getElementById('skipDawn'); if (!btn) return { err: 'no Skip button (nightClear ' + ZH.nightClear() + ', hour ' + S.hour + ', steps ' + (ZH.tick - k0) + ', paused ' + ZHG.paused() + ', queue ' + __VT.q.length + ')' };
    ZH.setTick(Math.ceil(ZH.tick / 30) * 30 + 7 + (ZH.tick % 1000 > 900 ? 0 : 0)); clear(); if (!ZH.nightClear()) return { err: 'night not clear' };
    btn.click(); const h0 = S.day * 24 + S.hour, startHour = S.hour; if (!ZH.skipping) return { err: 'the skip did not start' };
    let frames = 0, zAt = null; const t0 = pn();
    while (ZH.skipping && frames < 4000 && pn() - t0 < 240000) { step(); frames++; if (zombie && zAt == null && S.day * 24 + S.hour - h0 >= 1) { const W = ZH.world, Wd = ZH.Wd, Z = Wd.WALLZONE, t = Wd.nearestWalkable(W, Z.x0 - 3, Z.y0 - 3); ZH.spawn(t.x, t.y, 'walker'); zAt = S.day * 24 + S.hour; }
      if (frames % 300 === 0) await new Promise((res) => setTimeout(res, 0)); }
    return { startHour, endAt: S.day + ':' + S.hour, hoursSkipped: S.day * 24 + S.hour - h0, still: !!ZH.skipping, speed: ZH.simSpeed, frames, zAt: zAt == null ? null : zAt - h0, tickMod: ZH.tick % 30 }; }, [dt, zombie]);
  r.errors = p.errs.slice(0, 3); await p.close(); return r; }
(async () => { const b = await Q.launch(); const bad = [];
  for (const [dt, zombie] of [[1000 / 60, false], [20, false], [40, false], [1000 / 60, true]]) {
    const r = await run(b, dt, zombie); const name = `${Math.round(1000 / dt)} Hz${zombie ? ', a walker turns up an hour in' : ''}`; console.log(name, JSON.stringify(r));
    if (r.err) bad.push(name + ': ' + r.err);
    else if (r.still) bad.push(`${name}: still skipping at ${r.endAt} after ${r.hoursSkipped} game hours (${r.frames} frames)`);
    else if (!zombie && r.hoursSkipped > 1) bad.push(`${name}: the skip ran ${r.hoursSkipped} game hours, to ${r.endAt} (should stop by 04:00)`);
    else if (zombie && r.hoursSkipped > r.zAt + 1) bad.push(`${name}: a walker came at +${r.zAt} h but the skip ran on to +${r.hoursSkipped} h`);
    if (r.errors && r.errors.length) bad.push(name + ': page errors ' + r.errors.join(' | ')); }
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: Skip to dawn stops by 04:00 and when a walker comes, at every screen rate'); await b.close(); process.exit(bad.length ? 1 : 0); })().catch((e) => { console.log('ERROR', e.stack || e); process.exit(3); });
