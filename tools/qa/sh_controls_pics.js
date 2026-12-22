// tools/qa/sh_controls_pics.js [OUTDIR] — overnight 20 Dec: pictures of the Stronghold test's squad controls in the Clinic, at the test's zoom (2.5), in the gloom, phone size:
// controls-hold.png (team A holding a spot in the hall with its flag and its aim), controls-guard.png (team B guarding a door), controls-bar.png (a team picked: Hold on the bar, and Pause, paused).
const Q = require('./sh_lib'); const path = require('path'); const fs = require('fs');
const OUT = process.argv[2] || path.join(__dirname, '..', '..', 'runs', 'strongholds', 'controls');
(async () => { fs.mkdirSync(OUT, { recursive: true }); const b = await Q.launch(); const p = await Q.open(b, { w: 390, h: 844, expose: 'shAimTeam, shFlags, shPanel' }); await p.addInitScript(() => { window.ZH_SHLAB = true; }); await Q.newGame(p);
  await p.evaluate(() => { ZH.S.shCoached = true; }); const r = await Q.practice(p, 'clinic', 6, 4, true, { auto: false }); if (!r.ok) { console.log('could not start', r.why); process.exit(1); }
  await p.waitForTimeout(800); await Q.clearCards(p); await p.evaluate(() => { for (const e of document.querySelectorAll('#eventModal')) e.style.display = 'none'; });
  const cam = (x, y) => p.evaluate(([x, y]) => { const H = ZH.S.sh; H.view = true; H.cz = 2.5; H.cx = x; H.cy = y; H.free = true; }, [x, y]);
  /* team B guards the door of the first north ward (door 7, shut) from the hall; the hall is open and lit by their flashlights; the dead held still for the picture */
  await p.evaluate(() => { const H = ZH.S.sh; for (const z of H.zs) z.stuckT = H.t + 1e6; H.doors[0].open = true; H.rev.hall = 1; for (const u of H.units) u.w = ZH.shWorld(8 + H.units.indexOf(u) * .5, 7); ZH.shCall('team:1'); ZH.shCall('hold'); ZH.shAct({ k: 'd', o: { d: H.doors[7], i: 7, w: ZH.shDoorW(7) } }); ZH.shCall('clear'); ZH.shCall('team:0'); ZH.shMoveTo(ZH.shWorld(4.5, 6.5)); ZH.shCall('clear'); ZH.step(400); ZH.shPanel(); });
  const D = await p.evaluate(() => ZH.shDoorW(7)); await cam(D.x - .3, D.y + .9); await p.waitForTimeout(2500); await Q.shot(p, path.join(OUT, 'controls-guard.png'));
  await p.evaluate(() => { const H = ZH.S.sh; ZH.shCall('team:1'); ZH.shMoveTo(ZH.shWorld(2.5, 7.5)); ZH.shCall('clear'); for (const z of H.zs) if (z.room === 'hall') z.stuckT = 0; });
  /* the hall: team A holds a spot past the door, looking east up the hall, where the dead are */
  await p.evaluate(() => { const H = ZH.S.sh; H.woke.hall = H.t; ZH.shCall('team:0'); ZH.shCall('hold'); ZH.shMoveTo(ZH.shWorld(7.5, 6.5)); ZH.shCall('clear'); ZH.step(700); ZH.shAimTeam(0, ZH.shWorld(13, 6.5)); ZH.step(40); ZH.shPanel(); });
  const A = await p.evaluate(() => ZH.S.sh.units[0].shPost); await cam(A.x + .6, A.y - .4); await p.waitForTimeout(2500); await Q.shot(p, path.join(OUT, 'controls-hold.png'));
  /* the bar: paused, team A picked, Hold armed */
  await p.evaluate(() => { const H = ZH.S.sh; ZH.shCall('pause'); ZH.shCall('team:0'); ZH.shCall('hold'); }); const A2 = await p.evaluate(() => ZH.S.sh.units[0].shPost); await cam(A2.x + .6, A2.y - .4); await p.waitForTimeout(2000); await Q.shot(p, path.join(OUT, 'controls-bar.png'));
  if (p.errs.length) console.log('page errors:', p.errs.slice(0, 5)); console.log('wrote', OUT); await b.close(); })();
