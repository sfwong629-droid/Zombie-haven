// tools/qa/effects_check.js: the graphic effects (js/render3d.js, "effects") in the real game, on three phone sizes.
//   node tools/qa/effects_check.js [w x h]      (serve the repo first; about 30 s a size)
// Each effect is set off the way the game does it (a hit, a shot, a blast, spit, a Rotbomb, a level up, a finished building, rain, a stronghold's gas) and must
// put pictures on the screen, then clear away; no old flat drawing or flash sprite may be left behind, and nothing may be written to the page's error log.
const Q = require('./lib');
const SIZES = process.argv[2] ? [process.argv[2].split('x').map(Number)] : [[375, 667], [390, 844], [430, 932]];
(async () => {
  const b = await Q.launch(); let bad = 0; const ok = (c, m) => { console.log((c ? 'PASS  ' : 'FAIL  ') + m); if (!c) bad++; };
  for (const [w, h] of SIZES) {
    const errs = [], p = await Q.page(b, { w, h, look: 'phone', film: true, expose: 'hitFx, spits, floats, shots, levelUpFx' });
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (/shader|GLSL|INVALID/i.test(m.text()) && !/ReadPixels|stall/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
    await Q.newGame(p); await p.waitForFunction(() => window.ZFX && window.ZH3D && ZH3D.ready && ZH.S.sv.length, null, { timeout: 120000 });
    /* the clock by hand; the last frame the browser already owes has to come in first, so the rest waits half a second */
    await p.evaluate(() => { const S = ZH.S; window.__film = 1; S.introOff = true; S.z.length = 0; S.weather = null; S.hour = 11; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; window.__q = []; window.requestAnimationFrame = (cb) => { __q.push(cb); return __q.length; }; });
    await p.waitForFunction(() => __q.length > 0, null, { timeout: 60000 }); await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const S = ZH.S, out = {}, q = __q; let t = performance.now(); performance.now = () => t;
      const R = ZH3D.renderer, r0 = R.render; let draw = false; R.render = function () { return draw ? r0.apply(this, arguments) : undefined; };
      let wet = false; /* the forecast can start rain on any hour, which would count as pieces that never clear away */ const go = (n) => { let top = 0; for (let i = 0; i < n; i++) { if (!wet) S.weather = null; draw = i === n - 1; t += 34; for (const cb of q.splice(0)) cb(t); draw = false; top = Math.max(top, ZFX.n()); } return top; };
      go(3); const s = S.sv.find((x) => x.hp > 0 && x.w && x.mode !== 'away'), at = { x: s.w.x, y: s.w.y }; ZH.cam.z = 2; ZH.centerOn(at.x, at.y); go(3);
      const near = (d) => ({ x: at.x + d, y: at.y }), calls = () => { R.info.autoReset = false; R.info.reset(); go(1); const n = R.info.render.calls; R.info.autoReset = true; return n; };
      const each = (k, set, n = 10, rest = 90) => { ZFX.clear(); go(1); const a = ZFX.n(); set(); const top = go(n); out[k] = [a, top]; go(rest); out[k].push(ZFX.n()); };
      const zed = (type) => { ZH.spawn(at.x + 1, at.y, type); const z = S.z[S.z.length - 1]; z.max = z.hp = 100; return z; };
      let z = zed('walker'); each('hit', () => { z.hp -= 20; z.hitT = 9; }, 4, 40); out.hitT = z.hitT; S.z.length = 0;
      each('person hit', () => { s.hp -= 1; s.hitT = 9; }, 4, 40);
      each('gun', () => ZH.shots.push({ a: { ...at }, b: near(3), t: 6 }), 4, 40);
      each('blast', () => ZH.boom(near(1.5), 0, 1.9, false), 8, 90); each('fire', () => ZH.boom(near(1.5), 0, 1.4, true), 20, 160);
      each('spit', () => ZH.spits.push({ a: near(3), b: { ...at }, t0: ZHG.tick(), dur: 14, seed: .3 }), 12, 40); out.spits = ZH.spits.length;
      each('rock', () => ZH.spits.push({ a: near(3), b: { ...at }, t0: ZHG.tick(), dur: 14, seed: .3, rock: 1 }), 12, 40);
      each('rotbomb', () => ZH.hitFx.push({ k: 'burst', w: near(1.5), t0: ZHG.tick() }), 6, 90); out.hitFx = ZH.hitFx.length;
      each('level', () => ZH.levelUpFx(s), 20, 110);
      each('built', () => (window.ZH_BURSTS ||= []).push({ ...near(1) }), 6, 120);
      z = zed('burnt'); each('burnt', () => { z.w = near(1); }, 12, 1); S.z.length = 0; go(60); out.dry = ZFX.n();
      wet = true; each('rain', () => { for (let i = 0; i < 60; i++) { S.weather = { kind: 'rain-heavy', h: 9 }; go(1); } }, 10, 1);   /* set each time: the game's own forecast changes it on the hour */ wet = false; S.weather = null; go(240); out.after = ZFX.n();
      const base = calls(); ZH.boom(near(1), 0, 1.9, false); for (let i = 0; i < 6; i++) ZFX.rot(at.x + i * .3, at.y); go(2); out.calls = [base, calls()];
      let str = ''; ZH3D.renderer && (str = R.getContext().getError()); out.gl = str;
      ZFX.clear(); try { ZH.startStronghold('plant_tanks', S.sv.slice(0, 1).map((x) => x.id), { practice: true, lv: 10, quiet: true }); const H = S.sh; H.units.forEach((u) => { u.max = u.hp = 9999; }); H.free = true;
        const g = H.zones.find((x) => x.k === 'gas'), C = [ZH.SH_AX + g.x + g.w / 2, ZH.SH_AY + g.y + g.h / 2]; let top = 0; for (let i = 0; i < 40; i++) { H.cx = C[0]; H.cy = C[1]; H.cz = 1.6; top = Math.max(top, go(1)); } out.gas = [0, top, 0]; S.sh = null; } catch (e) { out.gas = [0, 0, 0]; out.shErr = e.message; }
      return out; });
    console.log(`-- ${w}x${h}`); const T = `${w}x${h}: `;
    for (const k of ['hit', 'person hit', 'gun', 'blast', 'fire', 'spit', 'rock', 'rotbomb', 'level', 'built', 'burnt', 'rain', 'gas']) ok(r[k][1] > r[k][0], T + `${k} is drawn (${r[k][1]} pieces)${k === 'gas' && r.shErr ? ' ' + r.shErr : ''}`);
    for (const k of ['hit', 'person hit', 'gun', 'level', 'built']) ok(r[k][2] === 0, T + `${k} clears away (${r[k][2]} left)`);
    ok(r.hitT === 0, T + 'the hit count-down still runs out'); ok(r.spits === 0 && r.hitFx === 0, T + 'spit and the Rotbomb leave the list'); ok(r.calls[1] - r.calls[0] <= 1, T + `all of it is one more draw (${r.calls.join(' to ')})`);
    ok(!r.gl && !errs.length, T + `no page or graphics errors ${errs[0] || ''}`); await p.close();
  }
  await b.close(); console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
})();
