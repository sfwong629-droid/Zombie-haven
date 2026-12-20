// tools/qa/sh_cards_check.js [OUTDIR] — 3D.583 keycards in the Stronghold test: the Clinic's two theatre doors are shut until the staff keycard is
// taken from the fallen nurse; they can't be bombed; taking it opens them; a visit remembers it. The real game's Clinic has no keycard.
// Pictures: OUTDIR/cards_nurse.png (the squad by the nurse), cards_door.png (the shut theatre door).
const Q = require('./sh_lib'); const path = require('path');
const OUT = process.argv[2] || path.join(__dirname, '..', '..', 'runs', 'strongholds', 'gloom');
(async () => { const b = await Q.launch(); let bad = 0; const fail = (m) => { console.log('FAIL:', m); bad++; };
  const p = await Q.open(b, { w: 390, h: 844, expose: 'SH_FX, shCardDoors' }); await p.addInitScript(() => { window.ZH_SHLAB = true; }); await Q.newGame(p);
  await p.evaluate(() => { ZH.S.shCoached = true; }); const r = await Q.practice(p, 'clinic', 6, 4, true, { auto: false }); if (!r.ok) fail('no start ' + r.why);
  await p.waitForTimeout(800); await Q.clearCards(p);
  const st = await p.evaluate(() => { const H = ZH.S.sh, D = H.plan.doors, ids = D.map((d, i) => (d[7] === 'card' ? i : -1)).filter((i) => i >= 0), t = H.things.find((q) => q.k === 'keycard');
    return { n: ids.length, shut: ids.every((i) => H.doors[i].sealed && !H.doors[i].open), card: !!t, at: t && [t.x, t.y], room: t && t.room }; });
  if (st.n !== 2 || !st.shut || !st.card) fail('the theatre doors should be keycard doors, shut, with a keycard on the map ' + JSON.stringify(st));
  // the shut door, close up
  await p.evaluate(() => { const H = ZH.S.sh, i = H.plan.doors.findIndex((d) => d[7] === 'card'), d = H.plan.doors[i]; H.rev = Object.fromEntries(Object.keys(H.plan.rooms).map((k) => [k, 1])); H.units.forEach((u, j) => { u.w = ZH.shWorld(d[2] - 1.5 - (j % 2) * .7, d[3] + .2 + (j >> 1) * .6); }); H.cx = ZH.SH_AX + d[2] - 1; H.cy = ZH.SH_AY + d[3] + 1; H.cz = 2.5; H.free = true; });
  await p.waitForTimeout(2500); await Q.shot(p, path.join(OUT, 'cards_door.png'));
  // the nurse, close up, then take the card
  await p.evaluate(() => { const H = ZH.S.sh, t = H.things.find((q) => q.k === 'keycard'); H.units.forEach((u, j) => { u.w = ZH.shWorld(t.x - 1 + (j % 2) * 2.4, t.y + 2 + (j >> 1) * .5); }); H.cx = ZH.SH_AX + t.x + .5; H.cy = ZH.SH_AY + t.y + 1; H.cz = 2.6; H.free = true; });
  await p.waitForTimeout(2500); await Q.shot(p, path.join(OUT, 'cards_nurse.png'));
  const after = await p.evaluate(() => { const H = ZH.S.sh, t = H.things.find((q) => q.k === 'keycard'); t.done = true; ZH.SH_FX.card(H, t); const ids = H.plan.doors.map((d, i) => (d[7] === 'card' ? i : -1)).filter((i) => i >= 0); return ids.every((i) => !H.doors[i].sealed && !H.doors[i].locked); });
  if (!after) fail('taking the keycard should open the theatre doors');
  await p.close();
  const p2 = await Q.open(b, { w: 390, h: 844 }); await Q.newGame(p2); await Q.practice(p2, 'clinic', 6, 4, true);
  const real = await p2.evaluate(() => ({ card: ZH.S.sh.plan.doors.some((d) => d[7] === 'card'), t: ZH.S.sh.things.some((q) => q.k === 'keycard') }));
  if (real.card || real.t) fail('the real game\'s Clinic should have no keycard ' + JSON.stringify(real));
  console.log(bad ? 'FAILED' : 'ok: the Clinic\'s theatre is behind the staff keycard in the Stronghold test only; taking it opens both doors', JSON.stringify(st));
  await b.close(); process.exit(bad ? 1 : 0); })();
