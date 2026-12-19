// tools/qa/sh_gloom_pics.js [OUTDIR] — 3D.578 gloom: the Overrun Clinic as the player sees it, lit and in the gloom, phone size.
// Three moments: the squad at the way in; the squad walked into the corridor; the whole place with every room open (lamps).
// Writes OUTDIR/{lit,gloom}_{in,corridor,wide}.png. No server needed.
const Q = require('./sh_lib'); const path = require('path');
const MAP = process.argv[3] || 'clinic', OUT = process.argv[2] || path.join(__dirname, '..', '..', 'runs', 'strongholds', 'gloom');
(async () => { require('fs').mkdirSync(OUT, { recursive: true }); const b = await Q.launch();
  for (const mode of ['lit', 'gloom']) {
    const p = await Q.open(b, { w: 390, h: 844 }); await p.addInitScript(() => { window.ZH_SHLAB = true; }); await Q.newGame(p);
    await p.evaluate(() => { ZH.S.shCoached = true; }); const r = await Q.practice(p, MAP, ({ prison: 9, lab7: 17, records: 18 })[MAP] || 6, 4, true, { auto: false }); if (!r.ok) { console.log('could not start:', r.why); process.exit(1); }
    await p.evaluate((lit) => { if (lit) ZH.S.sh.gloom = false; }, mode === 'lit');
    await p.waitForTimeout(800); await Q.clearCards(p); await p.evaluate(() => { for (const e of document.querySelectorAll('#eventModal')) e.style.display = 'none'; });
    const H = await p.evaluate(() => ({ g: !!ZH.S.sh.gloom, st: ZH.S.sh.plan.start, W: ZH.S.sh.plan.W }));
    await p.evaluate(() => { const H = ZH.S.sh; H.cz = 2.5; const u = H.units[0]; H.cx = u.w.x + .5; H.cy = u.w.y + .5; H.free = true; });
    await p.waitForTimeout(2500); await Q.shot(p, path.join(OUT, `${MAP}_${mode}_in.png`));
    // walk the squad up the corridor
    await p.evaluate(() => { const H = ZH.S.sh, rk = H.plan.route[1] || Object.keys(H.plan.rooms)[1], [x0, y0, w] = H.plan.rooms[rk]; H.doors.forEach((d) => { d.open = true; }); H.rev[rk] = 1; H.units.forEach((u, i) => { u.w = ZH.shWorld(x0 + w * .45 + (i % 2) * .8, y0 + .5 + (i >> 1) * .7); u.moveTo = null; u.path = null; }); });
    await p.waitForTimeout(4000); await p.evaluate(() => { const H = ZH.S.sh; const u = H.units[0]; H.cx = u.w.x + .5; H.cy = u.w.y + .5; H.cz = 2.5; H.free = true; });
    await p.waitForTimeout(1500); await Q.shot(p, path.join(OUT, `${MAP}_${mode}_corridor.png`));
    await p.evaluate(() => { const H = ZH.S.sh; H.rev = Object.fromEntries(Object.keys(H.plan.rooms).map((k) => [k, 1])); const W = H.plan.W, Hh = H.plan.H; H.cx = ZH.SH_AX + W * .4; H.cy = ZH.SH_AY + Hh / 2; H.cz = 1.9; H.free = true; });
    await p.waitForTimeout(2500); await Q.shot(p, path.join(OUT, `${MAP}_${mode}_wide.png`)); console.log(mode, JSON.stringify(H));
    await p.close(); }
  await b.close(); })();
