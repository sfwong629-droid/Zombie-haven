// tools/qa/early_defences_check.js : the Camp's own defences (levels 1 to 3): Scarecrow, Sandbags, Swinging Log, and the Spike Strip and Barbed Wire earlier.
// Checks when each opens, that it is in the Build menu on three phone sizes, and what each one does. Writes runs/early_defences/*.png.
// Serve the repo first (python3 -m http.server 8765), or ZH_NOSERVER=1. Exit 0 ok, 1 failed.
const Q = require('./lib'), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../../runs/early_defences'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await Q.launch(), bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  const p = await Q.page(b, { w: 390, h: 844, look: 'phone', dsf: 2, expose: 'trapOpen, startTool, endBuildMode, centerOn, cam, showBuildPhone, decoyStep, logSwing, bagK, closeP, defPlanTap, defPlanConfirm' }); await Q.newGame(p); await Q.clearCards(p);
  const quiet = () => p.evaluate(() => { const e = document.getElementById('eventModal'); if (e) { e.querySelectorAll('button').forEach((x) => x.click()); e.style.display = 'none'; } });
  const r = await p.evaluate(() => { const S = ZH.S, W = ZH.world, Wd = ZH.Wd, D = ZH.TRAP_DEFS, out = { open: {} }; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; S.z.length = 0; S.hour = 12; S.mat = S.wood = 150;
    for (const l of [1, 2, 3, 4]) { S.lvl = l; S.rank = l < 4 ? 1 : 2; out.open[l] = Object.keys(D).filter((k) => ZH.trapOpen(D[k])).join(' '); } S.lvl = 3; S.rank = 1;
    const B = Wd.BUILD, free = (x, y) => Wd.walkable(W, x, y, true) && !Wd.buildingAt(W, x, y); let c = null; for (let y = B.y0 - 5; y < B.y0 && !c; y++) for (let x = B.x0; x < B.x1 - 2 && !c; x++) if ([0, 1, 2].every((i) => [-1, 0, 1].every((j) => free(x + i, y + j)))) c = { x: x + 1, y };
    out.c = c; const at = { x: c.x + .5, y: c.y + .5 }, mk = (dx, t = 'walker') => { const n = S.z.length; S.z.push({ type: t, pw: 1, w: { x: at.x + dx, y: at.y }, hp: 100, max: 100, cool: 0, phase: 0, mode: 'zmarch', stateTicks: 0, target: null, path: null }); return S.z[n]; };
    out.place = ZH.tryTrap(c.x, c.y, 'decoy').why; { const z = mk(.9), boss = mk(.9, 'boss'); let n = 0; for (let i = 0; i < 400; i++) { ZH.step(1); if (z.decoy) n++; } out.decoy = { held: n, blows: 16 - ZH.trapMap().get(c.x + ',' + c.y).ch, boss: !!boss.decoy }; } ZH.trapMap().clear(); S.z.length = 0;
    ZH.tryTrap(c.x, c.y, 'log'); const t = ZH.trapMap().get(c.x + ',' + c.y); { mk(.1); mk(.4); ZH.logSwing(t); out.two = t.ch; const z = mk(-.4); ZH.logSwing(t); out.log = { ch: t.ch, hp: z.hp, down: z.stunT > ZH.tick }; } ZH.trapMap().clear(); S.z.length = 0;
    ZH.tryTrap(c.x, c.y, 'bags'); out.bags = { near: ZH.bagK({ w: { x: at.x + .8, y: at.y } }), far: ZH.bagK({ w: { x: at.x + 3, y: at.y } }), ch: ZH.trapMap().get(c.x + ',' + c.y).ch }; ZH.trapMap().clear(); return out; });
  console.log(JSON.stringify(r));
  ok(r.open[1] === 'decoy', 'level 1 opens: ' + r.open[1]); ok(/spikes/.test(r.open[2]) && /bags/.test(r.open[2]) && !/log|wire/.test(r.open[2]), 'level 2 opens: ' + r.open[2]); ok(/log/.test(r.open[3]) && /wire/.test(r.open[3]) && !/lure|trench|mine/.test(r.open[3]), 'level 3 opens: ' + r.open[3]);
  ok(r.place === 'placed', 'Scarecrow not placed: ' + r.place); ok(r.decoy.held > 100 && r.decoy.blows > 0, 'the Scarecrow did not hold a zombie'); ok(!r.decoy.boss, 'the boss stopped at the Scarecrow');
  ok(r.two === 3, 'the log swung at two zombies'); ok(r.log.ch === 2 && r.log.hp === 70 && r.log.down, 'the log did not hit three'); ok(r.bags.near === .6 && r.bags.far === 1 && r.bags.ch === 39, 'Sandbags');
  for (const [w, h] of [[360, 740], [390, 844], [430, 932]]) { await p.setViewportSize({ width: w, height: h }); await quiet(); await p.evaluate(() => ZH.showBuildPhone('defend')); await p.waitForTimeout(1500); await quiet();
    const m = await p.evaluate(() => ['decoy', 'bags', 'log'].map((k) => { const e = document.querySelector(`#ib [data-trap="${k}"]`), q = e && e.getBoundingClientRect(); return !!q && q.width > 60 && q.left >= 0 && q.right <= innerWidth && !!e.querySelector('img'); })); ok(m.every(Boolean), `Build menu at ${w}: ${m}`); await Q.shot(p, path.join(OUT, `menu_${w}.png`)); }
  ok(!p.errs || !p.errs.length, 'page errors: ' + (p.errs || []).slice(0, 2)); console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: early defences'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
