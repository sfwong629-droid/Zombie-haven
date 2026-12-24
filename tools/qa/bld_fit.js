// tools/qa/bld_fit.js: does every building stay inside its own grid squares? Measures the real models at all four rotations: standing, burnt, wrecked, the four
// building stages and the building site itself. Run (serve the repo first): node tools/qa/bld_fit.js [MOCK=all]. Prints what sticks out (in squares) and which models are shrunk to fit.
const Q = require('./lib'), path = require('path'), fs = require('fs');
(async () => { const b = await Q.launch(), p = await Q.page(b, { w: 390, h: 400, dsf: 1, expose: 'bldAt' });
  await p.route(/js\/render3d\.js/, (r) => r.fulfill({ body: fs.readFileSync(path.join(__dirname, '../../js/render3d.js'), 'utf8') + '\nwindow.__fit = { THREE, T, makeBuilding, makeSite, scene };', contentType: 'application/javascript' }));
  await p.goto(Q.BASE + '/index.html?3d=1&bld=1&look=2' + (process.env.MOCK ? '&bmock=' + process.env.MOCK : ''));
  await p.waitForFunction(() => window.ZH3D && ZH3D.ready && window.__fit && window.ZH && Object.keys(ZH.bldAt || {}).length > 40, null, { timeout: 100000 });
  const res = await p.evaluate(() => { window.requestAnimationFrame = () => 0; const { THREE, T, makeBuilding, makeSite, scene } = __fit, out = [], shrunk = {}; let n = 0;
    const over = (o, b) => { o.updateMatrixWorld(true); const q = new THREE.Box3().setFromObject(o, true); return Math.max(b.x - q.min.x / T, q.max.x / T - b.x - b.w, b.y - q.min.z / T, q.max.z / T - b.y - b.h); };
    const free = (o) => o.traverse((m) => { if (m.geometry) m.geometry.dispose(); });
    for (const [type, b0] of Object.entries(ZH.bldAt)) for (let rot = 0; rot < 4; rot++) { const turn = (rot - (b0.rot | 0)) & 1, b = { ...b0, rot, burnt: false, wrecked: false, w: turn ? b0.h : b0.w, h: turn ? b0.w : b0.h };
      for (const [name, x, stage] of [['standing', {}, -1], ['burnt', { burnt: true }, -1], ['wrecked', { burnt: true, wrecked: true }, -1], ['stage 1', {}, 0], ['stage 2', {}, 1], ['stage 3', {}, 2], ['stage 4', {}, 3]]) {
        const g = makeBuilding({ ...b, ...x }, stage), v = over(g, b); n++; if (v > .005) out.push([type, name, rot, +v.toFixed(3)]); if (g.scale.x < .995) { const k = type + ' ' + name; shrunk[k] = Math.min(shrunk[k] || 1, +g.scale.x.toFixed(2)); } free(g); }
      const s = makeSite({ ...b }, false), v = over(s.g, b); n++; if (v > .005) out.push([type, 'site', rot, +v.toFixed(3)]); scene.remove(s.g); if (s.model) { scene.remove(s.model); free(s.model); } free(s.g); }
    return { n, types: Object.keys(ZH.bldAt).length, out, shrunk }; });
  const by = {}; for (const [t, s, , v] of res.out) (by[s] ||= {})[t] = Math.max((by[s] || {})[t] || 0, v);
  console.log(res.types, 'types,', res.n, 'models measured;', res.out.length, 'stick out'); for (const s in by) console.log(' ', s, JSON.stringify(by[s])); console.log('shrunk to fit:', JSON.stringify(res.shrunk)); await b.close(); process.exit(res.out.length ? 1 : 0); })();
