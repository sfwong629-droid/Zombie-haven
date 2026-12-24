// Stronghold drawing speed: node tools/qa/sh_art_bench.js OLD_FOLDER map:rooms:level   (OLD_FOLDER = a checkout of the build to compare with)
// Both builds are opened side by side, frozen on the same moment, and their frames timed in turn. Software drawing: read it as a share, not as an iPhone's speed.
const Q = require('./sh_lib'), fs = require('fs'), path = require('path');
(async () => {
  const [old, spec] = process.argv.slice(2), [m, room, lv] = spec.split(':'), b = await Q.launch(), P = {};
  const HOOK = "\nwindow.__bench = () => { const g = renderer.getContext(), t = performance.now(); renderInk(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now() - t; }; window.__info = () => { renderer.info.autoReset = false; renderer.info.reset(); renderInk(); const r = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; renderer.info.autoReset = true; return r; };\n";
  await Promise.all([['old', old], ['new', path.join(__dirname, '..', '..')]].map(async ([n, root]) => {
    const p = P[n] = await Q.open(b, { w: 390, h: 844, look: 'phone' });
    await p.route(Q.HOST + '/js/render3d.js*', (r) => r.fulfill({ body: fs.readFileSync(path.join(root, 'js/render3d.js'), 'utf8') + HOOK, contentType: 'application/javascript' }));
    await Q.newGame(p); await Q.practice(p, m, +lv, 5, true, { auto: false }); await p.waitForTimeout(400); await Q.clearCards(p);
    await p.evaluate((room) => { const H = ZH.S.sh, rs = room.split('+'); for (const k of rs) H.rev[k] = 1; const [x0, y0, w, h] = H.plan.rooms[rs[0]]; H.units.forEach((u, i) => { u.w = ZH.shWorld(x0 + w * .5 - .9 + (i % 3) * .8, y0 + h * .5 - .5 + ((i / 3) | 0) * .8); u.moveTo = null; u.path = null; }); const c = H.units[0]; H.cx = c.w.x + 1; H.cy = c.w.y + .6; H.cz = 1.25; H.free = true; H.paused = H.pause = true; ZH.S.paused = true; }, room);
    await p.waitForTimeout(2500); await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  }));
  const T = { old: [], new: [] }; for (let k = 0; k < 4; k++) for (const n in P) T[n].push(...await P[n].evaluate(() => [0, 1, 2, 3].map(() => __bench())));
  const min = (a) => Math.min(...a), med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  for (const n in P) console.log(m, n, 'min', min(T[n]).toFixed(0), 'median', med(T[n]).toFixed(0), JSON.stringify(await P[n].evaluate(() => __info())), P[n].errs.slice(0, 2));
  console.log(m, 'change', ((min(T.new) / min(T.old) - 1) * 100).toFixed(1) + '% (min)', ((med(T.new) / med(T.old) - 1) * 100).toFixed(1) + '% (median)'); await b.close();
})();
