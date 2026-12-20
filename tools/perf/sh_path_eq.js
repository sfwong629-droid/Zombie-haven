// tools/perf/sh_path_eq.js — equivalence test for the stronghold route search (speed study, 20 Dec 2026).
//   ZH_BASE=http://localhost:PORT node tools/perf/sh_path_eq.js <map>
// Compares the game's shPath with the original BFS (inlined here) on 960 random searches over random door/barricade states. Points stay on the grid
// (the original search never ends for a start point off the grid's left edge: the page runs out of memory, in the base build too).
const { chromium } = require('playwright'); const fs = require('fs');
(async () => { const BASE = process.env.ZH_BASE; const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  // expose shPath/shOpen by appending to game.js
  await p.route(/js\/game\.js/, async (r) => { const t = await (await r.fetch()).text(); r.fulfill({ body: t.replace('window.ZH = { BUILD_TAG,', 'window.__sh = { shPath, shOpen, shCell, shWorld, shW, shH, shGrid }; window.ZH = { BUILD_TAG,'), contentType: 'application/javascript' }); });
  const bak = JSON.parse(fs.readFileSync(require('path').resolve(__dirname, '..', '..', 'assets/testtowns/L20.json'), 'utf8')); const save = JSON.stringify({ ...(bak.save || bak), sid: 'import', time: 1766000000000 });
  await p.addInitScript((s) => { window.ZH_NO_LOAD_WAIT = 1; localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); localStorage.setItem('zombieHavenOpts', JSON.stringify({ meAsked: 1 })); window.requestAnimationFrame = () => 0; }, save);
  await p.goto(BASE + '/index.html?3d=1&play=1'); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv && ZH.S.sv.length && window.__sh, null, { timeout: 300000 }); await p.waitForTimeout(1500);
  const out = await p.evaluate((MAP) => { const S = ZH.S, X = window.__sh, res = {}; S.introOff = true; ZH.showEventPopup = () => {}; S.shCoached = true;
    let seed = 99; const R = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (const map of [MAP]) {
      if (S.sh) { S.sh = null; }
      const ids = S.sv.slice().sort((a, b) => a.id - b.id).slice(0, 4).map((q) => q.id); const r = ZH.startStronghold(map, ids, { practice: true, lv: 20, quiet: true }); if (!S.sh) { res[map] = 'no start ' + JSON.stringify(r); continue; }
      const H = S.sh, W = X.shW(), HH = X.shH(); let n = 0, bad = 0, nulls = 0;
      const ref = (from, to, who) => { const a = X.shCell(from), b = X.shCell(to); if (a.x === b.x && a.y === b.y) return [to]; const sT = S.sh.plan && S.sh.plan.solidT; const prev = new Int32Array(W * HH).fill(-1), q = [a.y * W + a.x]; prev[q[0]] = q[0];
        for (let i = 0; i < q.length; i++) { const c = q[i], cx = c % W, cy = (c / W) | 0; if (cx === b.x && cy === b.y) break; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= HH) continue; const m = ny * W + nx; if (prev[m] >= 0 || (!X.shOpen(nx, ny, who) && !(nx === b.x && ny === b.y && sT && sT[nx + ',' + ny]))) continue; prev[m] = c; q.push(m); } }
        const e = b.y * W + b.x; if (prev[e] < 0) return null; const o = []; for (let c = e; c !== a.y * W + a.x; c = prev[c]) o.push(X.shWorld(c % W, (c / W) | 0)); o.reverse(); o[o.length - 1] = { ...to }; return o; };
      for (let round = 0; round < 12; round++) {
        H.doors.forEach((d) => { d.open = R() < .4; d.broken = R() < .15; d.locked = R() < .4; });
        H.blocks = []; for (let k = 0; k < 8; k++) H.blocks.push({ x: Math.floor(R() * W), y: Math.floor(R() * HH), hp: R() < .7 ? 5 : 0 }); if (round % 3 === 0) H.blocks.push({ x: 3.5, y: 2, hp: 5 });
        for (let k = 0; k < 40; k++) { const from = X.shWorld(Math.floor(R() * W), Math.floor(R() * HH)), to = X.shWorld(Math.floor(R() * W), Math.floor(R() * HH)); from.x += (R() - .5) * .8; to.y += (R() - .5) * .8; for (const who of ['u', 'z']) { const A = JSON.stringify(X.shPath(from, to, who)), B = JSON.stringify(ref(from, to, who)); n++; if (A !== B) bad++; if (A === 'null') nulls++; } } }
      res[map] = { n, bad, nulls, blocks: H.blocks.length, W, HH }; }
    return res; }, process.argv[2]);
  console.log(JSON.stringify(out, null, 1)); await b.close(); })();
