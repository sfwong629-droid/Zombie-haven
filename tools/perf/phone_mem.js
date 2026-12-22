// tools/perf/phone_mem.js BASEURL [TOWN=L20] ROOT — 3D.595: loads a test town as a phone (390x844, touch, 3x) and prints the 3D scene's size: textures (count, million pixels, the biggest), meshes, JS heap. SHOT=file.png for a picture.
const { chromium } = require('playwright'); const fs = require('fs');
const [, , BASE, TOWN = 'L20', ROOT] = process.argv;
(async () => { const b = await chromium.launch({ args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const bak = JSON.parse(fs.readFileSync(ROOT + '/assets/testtowns/' + TOWN + '.json', 'utf8')); const sv = bak.save || bak; sv.S.testTown = { lvl: 20, build: 'mem' };
  const save = JSON.stringify({ ...sv, sid: 'import', time: sv.time || Date.now() });
  await p.addInitScript((s) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); sessionStorage.setItem('zhPut', '1'); } } catch (e) {} }, save);
  const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable');
  await p.goto(BASE + '/index.html?3d=1&play=1');
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 400000 }); await p.waitForTimeout(15000);
  const m = await p.evaluate(() => { const sc = ZH3D.sceneRef; let meshes = 0, geo = new Set(), mat = new Set(), tex = new Set(), verts = 0, inst = 0, skinned = 0;
    sc.traverse((o) => { if (o.isMesh) { meshes++; if (o.isSkinnedMesh) skinned++; if (o.isInstancedMesh) inst += o.count; if (o.geometry) { if (!geo.has(o.geometry)) { geo.add(o.geometry); const pa = o.geometry.attributes.position; if (pa) verts += pa.count; } } const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const q of ms) if (q) { mat.add(q); for (const k of ['map', 'normalMap', 'emissiveMap', 'roughnessMap']) if (q[k]) tex.add(q[k]); } } });
    let texPx = 0; for (const t of tex) { const im = t.image; if (im && im.width) texPx += im.width * im.height; }
    const big = [...tex].map((t) => { const im = t.image; return [String(t.name || (im && (im.currentSrc || im.src)) || '?').slice(-60), im && im.width, im && im.height]; }).sort((a, b) => b[1] * b[2] - a[1] * a[2]).slice(0, 14); const gl = [...document.querySelectorAll('canvas')].map((c) => c.width + 'x' + c.height); return { big, dpr: devicePixelRatio, gl, heapMB: Math.round(performance.memory.usedJSHeapSize / 1048576), meshes, skinned, inst, geos: geo.size, vertsK: Math.round(verts / 1000), mats: mat.size, texs: tex.size, texMPx: Math.round(texPx / 1e6 * 10) / 10, sv: ZH.S.sv.length, bld: ZH.world.buildings.length, z: ZH.S.z.length, build: ZH.BUILD_TAG }; });
  const met = await cdp.send('Performance.getMetrics'); const g = (k) => (met.metrics.find((q) => q.name === k) || {}).value;
  console.log(JSON.stringify({ ...m, nodes: g('Nodes'), jsHeapTotMB: Math.round(g('JSHeapTotalSize') / 1048576), errs: errs.slice(0, 2) }));
  if (process.env.SHOT) { await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); const l = document.getElementById('lkSw'); if (l) l.click(); document.querySelectorAll('#eventModal button').forEach((q) => q.click()); }); await p.waitForTimeout(1500); await p.screenshot({ path: process.env.SHOT }); }
  await b.close(); })();
