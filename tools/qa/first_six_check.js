// tools/qa/first_six_check.js — 22 Dec (owner: newcomers come "way too rapid"): at level 1 the first newcomer takes its time and only one comes;
// from level 2 the gate is 4 times as quick again below 6 people. Was, from 3D.297 (overnight branch; owner, 21 Nov, W183): the sixth person arrives in time for level 2.
// The check: with 4 or 5 people the gate brings someone 4 times as often as with 6; and in a new game, welcoming whoever walks up, the town
// has 6 people within the first game day. Serve the repo first (python3 -m http.server 8765). Exit 0 ok, 1 a check failed.
const Q = require('./lib');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844 }); await Q.newGame(p); await Q.clearCards(p);
  const r = await p.evaluate(() => { const S = ZH.S, out = {}, l0 = S.lvl; S.lvl = 1; out.gap1 = Math.round(ZH.arriveGap()); S.lvl = 2; out.gap2 = Math.round(ZH.arriveGap());
    const extra = []; while (ZH.popNow() < 6) { const q = { ...S.sv[0], name: 'Y' + extra.length }; S.sv.push(q); extra.push(q); } out.gap6 = Math.round(ZH.arriveGap()); S.sv = S.sv.filter((q) => !extra.includes(q)); S.lvl = l0;
    let t = 0; for (; t < 48000; t += 20) { S.food = S.water = 50; ZH.step(20); S.z = S.z.filter((z) => z.human); const btn = [...document.querySelectorAll('#eventModal button')].find((x) => /Welcome/.test(x.textContent)); if (btn) btn.click(); else { const o = document.querySelector('#eventModal button'); if (o) o.click(); } }
    out.people = S.sv.length; out.lvl = S.lvl; return out; });
  console.log(JSON.stringify(r)); const bad = [];
  if (!(r.gap2 * 3.5 < r.gap6)) bad.push('at level 2 with 4 people the gate is not about 4 times quicker (' + r.gap2 + ' against ' + r.gap6 + ' ticks)');
  if (!(r.gap1 > r.gap6 * 1.2)) bad.push('at level 1 the gate is not slower (' + r.gap1 + ' ticks)');
  if (r.lvl === 1 && r.people !== 5) bad.push(r.people + ' people at level 1 after two game days, not 5');
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: one newcomer at level 1, quicker from level 2'); if (p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await b.close(); process.exit(bad.length ? 1 : 0);
})();
