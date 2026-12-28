// tools/qa/sh_zoom_check.js (owner, 28 Dec: "limit the out zoom for [faction] map and stronghold so that it's more mysterious")
// The wheel and a two-finger pinch stop at 1.9 in a stronghold and 1.6 in a faction's camp, in and out again; a visit opens no wider than its limit; defending Greenwater keeps .9;
// a fight saved by an older build, zoomed out further, opens at the limit.   Run: node tools/qa/sh_zoom_check.js [size 0-2] [OUTDIR for pictures]
const Q = require('./sh_lib'), path = require('path'); const SIZES = [[390, 844], [320, 568], [844, 390]];
(async () => { const b = await Q.launch(); let bad = 0; const T = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
  for (const [w, h] of process.argv[2] ? [SIZES[+process.argv[2]]] : SIZES) {
    const p = await Q.open(b, { w, h, look: 'phone', expose: 'shSnap, shWake' }), er = []; p.on('pageerror', (e) => er.push(e.message)); await Q.newGame(p); const c = await p.context().newCDPSession(p);
    const z = () => p.evaluate(() => ZH.S.sh.cz), touch = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) }).then(() => p.waitForTimeout(40));
    const wheel = (n, d) => p.evaluate(([n, d]) => { for (let i = 0; i < n; i++) document.getElementById('shTap').dispatchEvent(new WheelEvent('wheel', { deltaY: d, bubbles: true, cancelable: true })); }, [n, d]);
    for (const [map, lv, lim, ex] of [['clinic', 6, 1.9, {}], ['raid_toll', 10, 1.6, {}], ['raid_helix', 14, 1.6, {}], ['raid_green', 8, .9, { defend: 'green' }]]) { const n = `${w}x${h} ${map}${ex.defend ? ' defended' : ''}`;
      const r = await Q.practice(p, map, lv, 5, true, { auto: false, ...ex }); if (!r.ok) { T(false, n + ' could not start: ' + r.why); continue; } await p.waitForTimeout(700); await Q.clearCards(p);
      await p.evaluate(() => { ZH.S.shCoached = true; ZH.S.sh.paused = true; for (const e of document.querySelectorAll('#eventModal')) e.style.display = 'none'; }); const s0 = await z(); T(s0 >= lim, `${n} opens at ${s0}`);
      if (process.argv[3] && !ex.defend) { await wheel(30, 100); await p.waitForTimeout(1500); await Q.shot(p, path.join(process.argv[3], `${map}_${w}.png`)); }
      await wheel(30, 100); const o = await z(); T(o === lim, `${n} wheel out stops at ${o}`); await wheel(30, -100); const i = await z(); T(i === 3.2, `${n} wheel in stops at ${i}`);
      const y = Math.round(h * .42), x = Math.round(w * .42), far = Math.min(120, w * .3); for (let k = 0; k < 3; k++) { await touch('touchStart', [[x - far, y], [x + far, y]]); for (let q = 1; q <= 6; q++) await touch('touchMove', [[x - far + q * (far - 15) / 6, y], [x + far - q * (far - 15) / 6, y]]); await touch('touchEnd', []); }
      const pz = await z(); T(pz === lim, `${n} pinch stops at ${pz}`);
      if (map === 'clinic') { const back = await p.evaluate(() => { const H = ZH.S.sh; H.practice = false; /* a practice run is never saved */ H.cz = .9; const raw = ZH.shSnap(H), okk = ZH.shWake(raw, { t: H.t }, H.units.filter((u) => !u.ally)); return [okk, ZH.S.sh && ZH.S.sh.cz]; }); T(back[0] && back[1] === lim, `${n} an old save zoomed out to .9 opens at ${back[1]}`); } }
    T(!er.length, `${w}x${h} no page errors ${er.slice(0, 2).join(' | ')}`); await p.close(); }
  console.log(bad ? 'FAILED' : 'ok: stronghold and camp zoom'); await b.close(); process.exit(bad ? 1 : 0); })();
