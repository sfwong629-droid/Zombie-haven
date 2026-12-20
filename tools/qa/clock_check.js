// tools/qa/clock_check.js — personality, step 2: own clocks (owner, 20 Dec 2026: "they should react like human", "Yes, start with step 1 now", "add more work").
// Early birds wake from 5:00 and work 6-11 / 12-17; night owls stay up past midnight, wake about 7:30 and work 8-13 / 14-19; regular sleepers as before.
// Shifts move, never grow. One short nap a day by day when worn out. Nothing changes on day 1 or before the camp stands; window.ZH_CLOCK = 0 turns it off.
// Usage: node tools/qa/clock_check.js   (serve the repo on :8765 first)
const Q = require('./lib');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok ' + m); };
(async () => {
  const b = await Q.launch();
  const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'clockOn,myShifts,clockWake,wakeOff,bedBar,wakeText,napNow,onShift,shifts,persOf,isNight' });
  p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e)));
  await Q.newGame(p); await Q.clearCards(p); await p.waitForTimeout(1200); await Q.clearCards(p);
  const r = await p.evaluate(() => { const S = ZH.S, out = {};
    const mkP = (s, t) => { s.pers = { ...JSON.parse(JSON.stringify(ZH.persOf(s))), sleep: t }; return s; };
    const [a, c, o] = S.sv; mkP(a, 'early'); mkP(c, 'regular'); mkP(o, 'owl');
    const d0 = S.day, h0 = S.hour, ca = S.campAt;
    S.day = 1; out.day1 = { on: ZH.clockOn(), owl: JSON.stringify(ZH.myShifts(o)) };
    S.day = 3; S.campAt = 0; out.on = ZH.clockOn();
    out.sh = { early: JSON.stringify(ZH.myShifts(a)), reg: JSON.stringify(ZH.myShifts(c)), owl: JSON.stringify(ZH.myShifts(o)) };
    const pol = S.policy; S.policy = 'produce'; out.prodOwl = JSON.stringify(ZH.myShifts(o)); S.policy = 'recover'; out.recEarly = JSON.stringify(ZH.myShifts(a)); S.policy = pol;
    const len = (L) => L.reduce((t, [x, y]) => t + y - x, 0); out.sameLen = len(ZH.myShifts(a)) === len(ZH.shifts()) && len(ZH.myShifts(c)) === len(ZH.shifts());
    out.wake = {}; for (let id = 0; id < 60; id++) for (const [t, s] of [['early', a], ['regular', c], ['owl', o]]) { const sv = s.id; s.id = id; const w = ZH.clockWake(s); s.id = sv; const m = out.wake[t] || (out.wake[t] = [1e9, -1e9]); m[0] = Math.min(m[0], w); m[1] = Math.max(m[1], w); }
    S.hour = 21; out.bed21 = [ZH.bedBar(a), ZH.bedBar(c), ZH.bedBar(o)]; S.hour = 1; out.bed1 = [ZH.bedBar(a), ZH.bedBar(c), ZH.bedBar(o)];
    out.wt = [ZH.wakeText(a), ZH.wakeText(c), ZH.wakeText(o)];
    window.ZH_CLOCK = 0; out.off = { on: ZH.clockOn(), owl: JSON.stringify(ZH.myShifts(o)), w: ZH.wakeOff(c) === ((c.id * 263) % 1500) - 500 + (c.trait === 'owl' ? 900 : 0) }; delete window.ZH_CLOCK;
    S.day = d0; S.hour = h0; S.campAt = ca; return out; });
  ok(!r.day1.on && r.day1.owl === '[[7,12],[13,18]]', 'day 1 keeps the one town clock ' + JSON.stringify(r.day1));
  ok(r.on, 'own clocks are on from day 2 once the camp stands');
  ok(r.sh.early === '[[6,11],[12,17]]' && r.sh.reg === '[[7,12],[13,18]]' && r.sh.owl === '[[8,13],[14,19]]', 'shifts by sleep type ' + JSON.stringify(r.sh));
  ok(r.prodOwl === '[[8,13],[14,19]]' && r.recEarly === '[[6,11],[12,15]]', 'policies still set the hours (owl on Production ends by 19:00) ' + r.prodOwl + ' ' + r.recEarly);
  ok(r.sameLen, 'a moved shift is as long as the town\'s');
  ok(r.wake.early[0] >= -1000 && r.wake.early[1] < -250 && r.wake.regular[0] >= -500 && r.wake.regular[1] <= 1000 && r.wake.owl[0] >= 1300 && r.wake.owl[1] < 2250, 'wake times: early 5:00-5:45, regular 5:30-7:00, owl 7:18-8:15 ' + JSON.stringify(r.wake));
  ok(r.bed21[0] < r.bed21[1] && r.bed21[1] < r.bed21[2], 'at 21:00 early birds go to bed first, owls last ' + r.bed21);
  ok(r.bed1[2] < 40, 'after midnight owls go to bed too ' + r.bed1);
  ok(r.wt.every((t) => /^\d{1,2}:\d\d$/.test(t)), 'the card says when they wake ' + r.wt);
  ok(!r.off.on && r.off.owl === '[[7,12],[13,18]]' && r.off.w, 'ZH_CLOCK = 0 gives the old rules');
  /* how a whole town spends its day is measured with the balance bot (study census: runs/…/clock), not here */
  ok(p.errs.length === 0, 'no page errors ' + p.errs.slice(0, 3));
  await b.close(); console.log(bad ? `FAILED (${bad})` : 'PASS'); process.exit(bad ? 1 : 0);
})();
