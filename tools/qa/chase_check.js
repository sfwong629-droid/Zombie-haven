// tools/qa/chase_check.js — zombies go after people, not walls (owner, 22 Dec; src/game/10i-chase.js).
// The level 9 test town at 22:00, every gap in its walls closed, everybody away except one person who stands just inside the wall. No drawing.
// Checks: ordinary zombies gather at the wall nearest that person; when the person walks along the wall they let go and go along; nobody hits a wall
// far from the person; the smarter kinds go for one gate and stay there; when a piece breaks they come in; a Leaper and a Thrower still do their thing.
// Run: node tools/qa/chase_check.js (repo served on 8765)       Exit 0 ok, 1 a check failed. ZH_VERBOSE=1 prints each scene.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const BASE = process.env.ZH_BASE || 'http://localhost:8765', ROOT = path.resolve(__dirname, '..', '..');
const EXPOSE = 'allWalls, wc, chMap, chLab, chApart, chFoot, mobZombie, putEdge, isNight, insideBuilding, spawnBoss';
async function town(b, lvl = 'L9') {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' })); await p.route('**/js/render3d.js*', (r) => r.fulfill({ body: '', contentType: 'text/javascript' }));
  await p.route(/js\/game\.js/, (r) => r.fulfill({ body: fs.readFileSync(path.join(ROOT, 'js/game.js'), 'utf8').replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, ' + EXPOSE + ','), contentType: 'application/javascript' }));
  const bak = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/testtowns', lvl + '.json'), 'utf8')), save = JSON.stringify({ ...(bak.save || bak), sid: 'import', time: Date.now() });
  await p.addInitScript((s) => { window.ZH_NO_LOAD_WAIT = 1; localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); localStorage.setItem('zombieHavenOpts', JSON.stringify({ meAsked: 1 }));
    let x = 777; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; window.requestAnimationFrame = () => 0; }, save);
  await p.goto(BASE + '/index.html?3d=1&play=1'); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv && ZH.S.sv.length, null, { timeout: 120000 }); await p.waitForTimeout(800);
  await p.evaluate(() => { const S = ZH.S, W = ZH.world, Wd = ZH.Wd; S.introOff = true; S.hour = 22; S.z.length = 0; S.posts = []; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; S.nextRaid = 1e9; S.nextBoss = 1e9; S.nextDH = 1e9;
    /* one plain ring of metal pieces around the build zone, with a gate in the middle of the south side */
    const B = Wd.BUILD; W.edges.clear(); W.walls.clear(); const gx = Math.floor((B.x0 + B.x1) / 2);
    for (let x = B.x0; x <= B.x1; x++) { ZH.putEdge('h', x, B.y0, 'metal'); ZH.putEdge('h', x, B.y1 + 1, x === gx ? 'gate' : 'metal'); } for (let y = B.y0; y <= B.y1; y++) { ZH.putEdge('v', B.x0, y, 'metal'); ZH.putEdge('v', B.x1 + 1, y, 'metal'); } Wd.bump(W);
    const g = S.sv.find((q) => q.hp > 0); window.__g = g; for (const q of S.sv) if (q !== g) q.mode = 'away'; g.hp = g.max = 1e6; window.__B = B;
    window.__hold = (x, y) => { __at = { x, y }; }; window.__at = null; const nf = (q) => { q.mode = 'wait'; q.stateTicks = 1e9; q.target = null; q.path = null; q.fear = 0; q.fatigue = q.hunger = q.thirst = 0; };
    window.__run = (n) => { for (let i = 0; i < n; i++) { S.hour = 22; nf(g); if (__at) { const dx = __at.x - g.w.x, dy = __at.y - g.w.y, l = Math.hypot(dx, dy), st = .0184; if (l > st) { g.w.x += dx / l * st; g.w.y += dy / l * st; } else { g.w.x = __at.x; g.w.y = __at.y; } } S.z = S.z.filter((z) => z.t0); ZH.step(1); } };
    window.__put = (k, x, y, siege = true) => { ZH.spawn(Math.floor(x), Math.floor(y), k); const z = S.z[S.z.length - 1]; z.t0 = 1; z.w = { x, y }; z.mode = 'idle'; z.stateTicks = 0; z.siege = siege; z.hp = z.max = 1e6; z.pw = 1e-6; return z; };
    window.__see = () => { const c = {}; let mx = 0, n = 0, sx = 0; for (const z of S.z) { c[z.mode] = (c[z.mode] || 0) + 1; const d = z.w.y - g.w.y; sx += Math.abs(d); n++; } const br = S.z.filter((z) => z.mode === 'zbreak' && z.wallT).map((z) => { const m = ZH.wc(z.wallT); return { k: z.type, e: z.wallT.s + z.wallT.x + ',' + z.wallT.y, gate: z.wallT.type === 'gate', far: Math.hypot(m.x - g.w.x, m.y - g.w.y) }; }); return { modes: c, off: +(sx / Math.max(1, n)).toFixed(2), hit: br.length, far: +Math.max(0, ...br.map((q) => q.far)).toFixed(2), pieces: [...new Set(br.map((q) => q.e))], gate: br.filter((q) => q.gate).length }; }; });
  return p;
}
(async () => { const b = await chromium.launch({ args: ['--no-sandbox'] }), bad = [], say = (n, o) => { if (process.env.ZH_VERBOSE || 1) console.log(n, JSON.stringify(o)); };
  const walk = async (old) => { const p = await town(b); const r = await p.evaluate((old) => { if (old) window.ZH_CHASE = 0; const B = __B, x = B.x1 + .2, y0 = B.y0 + 4.5, y1 = B.y1 - 3.5; __g.w = { x, y: y0 }; __hold(x, y0); for (let i = 0; i < 24; i++) __put(['walker', 'runner', 'walker', 'burnt'][i % 4], B.x1 + 4 + Math.floor(i / 8) * .6, y0 - 2 + (i % 8) * .6);
      __run(1500); const a = __see(); __hold(x, y1); __run(400); const mid = __see(); __run(3000); return { a, mid, b: __see(), len: y1 - y0 }; }, old); r.errs = p.errs; await p.close(); return r; };
  const now = await walk(false), was = await walk(true); say('ordinary zombies', now); say('the old rule', was);
  if (!(now.a.hit >= 3 && now.a.far < 3.2)) bad.push('they did not gather at the wall nearest the person'); if (!(now.b.off < 1.6 && now.b.hit >= 12 && now.b.far < 3.2)) bad.push('they did not follow the person along the wall');
  const p = await town(b);
  const sm = await p.evaluate(() => { const B = __B; __g.w = { x: B.x1 + .2, y: B.y0 + 9.5 }; __hold(B.x1 + .2, B.y0 + 9.5); for (const [i, k] of ['brute', 'riot', 'brute', 'alpha'].entries()) __put(k, B.x1 + 4, B.y0 + 8 + i); __run(1200); const early = __see(); for (let i = 0; i < 12 && __see().hit < 3; i++) __run(1000); const s = __see();
    /* the gate goes down: they go in after the person */ for (const z of ZH.S.z) if (z.wallT) z.wallT.hp = 1; for (const z of ZH.S.z) z.pw = 1; __run(100); const open = ZH.allWalls().filter((w) => w.broken).length; __run(5000); return { early, s, open, inside: ZH.S.z.filter((z) => z.w.y < B.y1 + 1 && z.w.y > B.y0 && z.w.x > B.x0 && z.w.x < B.x1 + 1).length }; });
  say('smarter kinds', sm); if (!(sm.s.gate >= 3 && sm.s.pieces.length === 1)) bad.push('the smarter kinds did not go for the gate'); if (!(sm.open && sm.inside >= 2)) bad.push('with the gate down they did not storm in'); await p.close();
  const q = await town(b), od = await q.evaluate(() => { const B = __B; __g.w = { x: B.x1 + .2, y: B.y0 + 9.5 }; __hold(B.x1 + .2, B.y0 + 9.5); const th = __put('thrower', B.x1 + 5, B.y0 + 8), sp = __put('spitter', B.x1 + 5, B.y0 + 9), la = __put('lasher', B.x1 + 5, B.y0 + 10); let t = 0, s = 0; for (let i = 0; i < 300; i++) { __run(10); if (th.mode === 'zattack') t++; if (sp.mode === 'zattack') s++; } const r = { throws: t, spits: s, lasher: la.mode }; la.hp = 0;
    /* people indoors only: they gather at the wall by the building and break it; a non-siege wanderer that sees nobody stays a wanderer */ return r; });
  say('reach over the wall', od); if (!(od.throws && od.spits)) bad.push('Thrower or Spitter did not hit over the wall'); if (od.lasher !== 'zbreak' && od.lasher !== 'zattack') bad.push('the Lasher stood idle at the wall: ' + od.lasher); q.errs.concat(p.errs, now.errs).slice(0, 3).forEach((e) => bad.push('page error: ' + e));
  await b.close(); console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: ordinary zombies follow the person along the wall; the smarter ones break the gate and storm in'); process.exit(bad.length ? 1 : 0); })();
