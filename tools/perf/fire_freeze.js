// tools/perf/fire_freeze.js — does a building catching fire, or being wrecked, freeze the picture? (27 Dec 2026)
//   node tools/perf/fire_freeze.js [L20] [query]
// three.js builds every material's shader again whenever the number of lights in the scene changes. This counts, for each event, the shaders made in the
// frames after it and the slowest of those frames. Serve the repo first. No graphics card here: read the times as shares, the counts as they are.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const ROOT = path.resolve(__dirname, '..', '..'), BASE = process.env.ZH_BASE || 'http://localhost:8765';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.route(/js\/game\.js/, async (r) => { const t = await (await r.fetch()).text(); r.fulfill({ body: t.replace('const menuPaused = () => {', 'const menuPaused = () => { if (window.__film) return false;').replace('paused: () => modalOpen', 'paused: () => (modalOpen && !window.__film)').replace(/\(modalOpen \|\| menuPaused\(\)\)/g, '(!window.__film && (modalOpen || menuPaused()))'), contentType: 'application/javascript' }); });
  const o = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/testtowns', (process.argv[2] || 'L20') + '.json'), 'utf8')), sv = o.save || o;
  await p.addInitScript((s) => { window.ZH_NO_REVEAL = true; if (sessionStorage.getItem('zhPut')) return; localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); sessionStorage.setItem('zhPut', '1'); localStorage.setItem('zombieHavenOpts', JSON.stringify({ meAsked: 1, tips: false })); }, JSON.stringify({ ...sv, sid: 'import', time: Date.now() }));
  await p.goto(BASE + '/index.html?3d=1&play=1' + (process.argv[3] || '')); await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size && ZH3D.ready, null, { timeout: 200000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { window.__film = 1; const pn = performance.now.bind(performance), R = ZH3D.renderer, S = ZH.S, gl = R.getContext(), px = new Uint8Array(4), l0 = gl.linkProgram.bind(gl); window.__links = 0; gl.linkProgram = (x) => { __links++; l0(x); };
    const sp = R.setPixelRatio.bind(R); R.setPixelRatio = () => sp(.2); sp(.2); let vt = pn(), q = []; window.requestAnimationFrame = (f) => q.push(f); performance.now = () => vt;   /* a small picture: the software graphics keep up */
    window.__run = (n) => { let worst = 0; for (let i = 0; i < n; i++) { vt += 1000 / 30; const L = q; q = []; const t = pn(); for (const f of L) f(vt); worst = Math.max(worst, pn() - t); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return Math.round(worst); };
    window.__lights = () => { let n = 0, sc = null; for (const v of ZH3D.people().values()) { sc = v.o; break; } while (sc.parent) sc = sc.parent; sc.traverseVisible((x) => { if (x.isPointLight) n++; }); return n; };
    S.nextBoss = S.day + 9; S.weather = null; S.z.length = 0; S.hour = 11; window.__B = ZH.world.buildings.filter((x) => !x.burnt && !x.fire && !['bonfire', 'hq', 'hq2', 'hq3', 'generator'].includes(x.type)); });
  await p.waitForTimeout(500); for (let i = 0; i < 2; i++) await p.evaluate(() => __run(15));   /* let the town settle */
  const r = [], ev = async (name, f) => { r.push(await p.evaluate(([name, f]) => { const a = __links; (0, eval)(f); const w = __run(8); return `${name}: ${__links - a} shaders made, slowest frame ${w} ms, fire lights in the scene ${__lights()}`; }, [name, f])); console.log(r[r.length - 1]); };
  await ev('nothing happens', '0'); await ev('one building catches fire', '__B[0].fire = 30'); await ev('it burns down', '__B[0].fire = 0; __B[0].burnt = true'); await ev('a second is wrecked', '__B[1].burnt = true'); await ev('a third is wrecked', '__B[2].burnt = true'); await ev('two more catch fire', '__B[3].fire = __B[4].fire = 30'); await ev('all of it is over', 'for (const x of __B) { x.fire = 0; x.burnt = false; }');
  if (errs.length) console.log('page errors', errs.slice(0, 3)); await b.close();
})();
