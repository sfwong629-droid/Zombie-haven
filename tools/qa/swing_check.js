// tools/qa/swing_check.js — W319 (owner, 14 Dec: "B: out to the side"): in the one-handed swings the right arm no longer folds back behind the head.
// Real game renderer: a male and a female survivor, bare / Knight / Hoodie, posed at the wind-up of melee_swing_a and _d (the moment the corrected upper arm differs most from the original; plus the nearest the hand comes to the head anywhere in the swing).
// Asserts: the corrected keys were applied (none skipped); the wind-up key differs from the original, the first key equals it;
// the bat (tip, middle, and the nearest point of the whole bat) stays clear of the head bone (>= BAT); the right hand stays >= MIN from the head bone (the original keys are measured too and printed).
// Serve the repo (python3 -m http.server 8765) or ZH_NOSERVER=1.   MIN is in survivor units (a survivor is about 1.7 tall).
const Q = require('./lib'); const MIN = 0.12, BAT = 0.12, fails = [];
const ck = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
(async () => {
  const b = await Q.launch(), p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'ui' }); await Q.newGame(p); await Q.clearCards(p);
  const fx = await p.evaluate(() => window.ZH_SWINGFIX ? { applied: window.ZH_SWINGFIX.applied, skipped: window.ZH_SWINGFIX.skipped } : null);
  ck(!!fx && fx.applied === 18 && fx.skipped === 0, 'swing fix applied to 18 tracks (2 sexes x 3 clips x 3 joints: upper arm, forearm, hand), none skipped: ' + JSON.stringify(fx));
  for (const sex of ['m', 'f']) for (const armor of [null, 'knight', 'hoodie']) for (const clip of ['melee_swing_a', 'melee_swing_d']) {
    const r = await p.evaluate(({ sex, armor, clip }) => { const q = ZH.S.sv.find((v) => (sex === 'f') === !!ZH3D.isFem(v)); if (!q) return null;
      const s = { ...q, eq: { ...q.eq, armor, acc: null, weapon: 'bat' } }, w = ZH3D.swingProbe(s, clip, [-1, 0], false), o = ZH3D.swingProbe(s, clip, [-1, 0], true), ts = Array.from({ length: 40 }, (_, i) => i / 39 * 0.8), ws = ZH3D.swingProbe(s, clip, ts, false), os = ZH3D.swingProbe(s, clip, ts, true); return { w, o, ws, os }; }, { sex, armor, clip });
    const T = sex + ' ' + (armor || 'bare') + ' ' + clip + ': '; if (!r) { ck(false, T + 'survivor exists'); continue; }
    const d = (x) => Math.hypot(x.hand[0] - x.head[0], x.hand[1] - x.head[1], x.hand[2] - x.head[2]), dq = (a, c) => Math.max(...a.map((v, i) => Math.abs(v - c[i])));
    const wn = d(r.w.pts[0]), on = d(r.o.pts[0]), mn = (x) => Math.min(...x.pts.map(d)), wm = mn(r.ws), om = mn(r.os), bw = r.w.pts[0].bat, bo = r.o.pts[0].bat, bmin = (x) => Math.min(...x.pts.map((q) => (q.bat ? q.bat.seg : 9)));
    ck(r.w.tracks === 3, T + 'three corrected tracks found'); ck(dq(r.w.pts[0].q, r.o.pts[0].q) > 0.01, T + 'wind-up (t=' + r.w.wind.toFixed(3) + ') upper-arm key differs from the original'); ck(dq(r.w.pts[1].q, r.o.pts[1].q) < 1e-4, T + 'first key equals the original');
    ck(!!bw && !!bo, T + 'bat found in hand'); if (bw && bo) ck(bw.seg >= BAT, T + 'bat vs head at wind-up: nearest point of the bat original ' + bo.seg.toFixed(3) + ', corrected ' + bw.seg.toFixed(3) + '; tip original ' + bo.tip.toFixed(3) + ', corrected ' + bw.tip.toFixed(3) + '; middle original ' + bo.mid.toFixed(3) + ', corrected ' + bw.mid.toFixed(3) + ' (min ' + BAT + '); nearest anywhere in the swing: original ' + bmin(r.os).toFixed(3) + ', corrected ' + bmin(r.ws).toFixed(3));
    ck(wn >= MIN, T + 'hand-to-head distance at wind-up: original ' + on.toFixed(3) + ', corrected ' + wn.toFixed(3) + ' (min ' + MIN + '); nearest anywhere in the swing: original ' + om.toFixed(3) + ', corrected ' + wm.toFixed(3));
  }
  ck(!p.errs.length, 'no page errors' + (p.errs.length ? ' ' + p.errs[0] : '')); await b.close(); console.log(fails.length ? 'FAILED ' + fails.length : 'ALL OK'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
