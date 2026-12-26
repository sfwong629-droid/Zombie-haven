// Speed in a big fight, this build against another: node tools/qa/fight_speed.js OLD_FOLDER [town|MAP:ROOM:LEVEL ...]
// OLD_FOLDER is a whole checkout of the build to compare with: each page runs its own game code and drawing. Both play a real fight and their
// frames (game steps + drawing) are timed in turn, with the frame clock driven by hand. "town" = the level 15 test town at night in heavy rain
// with 300 zombies who can't die. A stronghold = 6 people and 24 zombies fighting in one room. "code" leaves the drawing out.
// Software drawing here: read the drawing as a share, not as an iPhone's speed.
const path = require('path'), fs = require('fs'), ROOT = path.join(__dirname, '..', '..');
const [OLD, ...specs] = process.argv.slice(2), N = +(process.env.N || 24);
async function page(Q, b, root, spec) {
  const p = await Q.open(b, { w: 390, h: 844, look: 'phone' });
  if (spec === 'town') { const bk = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/testtowns/L15.json'), 'utf8')), sv = bk.save || bk; sv.S.testTown = { lvl: sv.S.lvl, build: 'speed' };
    await p.addInitScript((s) => { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); }, JSON.stringify({ ...sv, sid: 'import', time: Date.now() }));
    await p.goto(Q.HOST + '/index.html?3d=1&play=1'); await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 100000 }); await p.waitForTimeout(2500);
    await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); const l = document.getElementById('lkSw'); if (l) l.click(); }); await p.waitForTimeout(800); await Q.clearCards(p); await p.evaluate(() => { const l = document.getElementById('lkSw'); if (l) l.click(); const x = document.getElementById('closeInfo'); if (x) x.click(); }); for (let i = 0; i < 4; i++) { await p.waitForTimeout(500); await Q.clearCards(p); await p.evaluate(() => { const e = document.querySelector('.clBox button'); if (e) e.click(); }); }   /* a radio call holds the clock */
    await p.evaluate(() => { const S = ZH.S, at = S.sv.find((q) => q.w).w; S.hour = 23; S.weather = { kind: 'rain-heavy', h: 9 }; S.z.length = 0; for (const s of S.sv) s.max = s.hp = 1e6; for (let i = 0; i < 300; i++) ZH.spawn(at.x - 9 + (i * 7.3) % 18, at.y - 9 + (i * 4.7) % 18, ['walker', 'runner', 'walker', 'burnt'][i % 4]); for (const z of S.z) z.max = z.hp = 1e7; ZH.cam.z = .9; ZH.centerOn(at.x, at.y); });
  } else { const [m, room, lv] = spec.split(':'); await Q.newGame(p); await Q.practice(p, m, +lv, 6, true, { auto: false }); await p.waitForTimeout(500); await Q.clearCards(p);
    await p.evaluate((r) => { const H = ZH.S.sh, [x0, y0, w, h] = H.plan.rooms[r], put = (i, n) => ZH.shWorld(x0 + .6 + (w - 1.2) * ((i * .37) % 1), y0 + .6 + (h - 1.2) * (i / n)); H.rev[r] = 1; H.woke[r] = 1; H.units.forEach((u, i) => { u.w = put(i, 6); u.path = null; u.moveTo = null; u.ammo = 1e6; });
      const z = H.zs.filter((q) => !q.boss).slice(0, 24); H.zs = z; z.forEach((q, i) => { q.w = put(i + .5, 24); q.room = r; q.mode = 'idle'; q.max = q.hp = 1e7; q.bed = q.post = null; }); const c = ZH.shWorld(x0 + w / 2, y0 + h / 2); H.cx = c.x; H.cy = c.y; H.cz = 1.25; H.free = true; }, room); }
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const pn = performance.now.bind(performance), V = window.__V = { q: [], t: pn() }; window.requestAnimationFrame = (cb) => V.q.push(cb); performance.now = () => V.t; const R = ZH3D.renderer, gl = R.getContext(), px = new Uint8Array(4), real = R.render;
    window.__run = (n, draw) => { R.render = draw ? real : () => { }; const o = []; for (let i = 0; i < n; i++) { for (let k = 0; k < 5; k++) { const bs = [...document.querySelectorAll('.clBox button, #eventModal button, #lkSw')]; if (!bs.length) break; (bs.find((e) => /got it|ok|later|close/i.test(e.textContent)) || bs[bs.length - 1]).click(); } V.t += 1000 / 60; const q = V.q; V.q = [], t = pn(); for (const cb of q) cb(V.t); if (draw) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); o.push(pn() - t); } R.render = real; return o; };
    window.__n = () => ({ z: ZH.S.sh ? ZH.S.sh.zs.length : ZH.S.z.length, tick: ZH.S.sh ? ZH.S.sh.t : ZH.tick, card: !!document.querySelector('#eventModal .evBox') }); });
  await p.waitForTimeout(300); await p.evaluate(() => __run(30, false)); return p; }
(async () => { const libs = { old: require(path.join(path.resolve(OLD), 'tools/qa/sh_lib')), new: require('./sh_lib') }, b = await libs.new.launch(); 
  for (const spec of specs.length ? specs : ['town', 'prison:yard:9']) { const P = {}, D = { old: [], new: [] }, C = { old: [], new: [] }, n0 = {}, n1 = {};
    for (const k of ['old', 'new']) { P[k] = await page(libs[k], b, k === 'old' ? OLD : ROOT, spec); n0[k] = await P[k].evaluate(() => __n()); }
    for (let i = 0; i < 6; i++) for (const k of i % 2 ? ['new', 'old'] : ['old', 'new']) { C[k].push(...await P[k].evaluate((n) => __run(n, false), 60)); D[k].push(...await P[k].evaluate((n) => __run(n, true), Math.ceil(N / 6))); }
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, p95 = (a) => a.sort((x, y) => x - y)[Math.floor(a.length * .95)];
    for (const k in P) { n1[k] = await P[k].evaluate(() => __n()); if (n1[k].tick - n0[k].tick < 60 || P[k].errs.length) { console.log(spec, k, 'the game clock stood still, or page errors: no result', P[k].errs.slice(0, 3)); await b.close(); process.exit(1); }
      console.log(spec.padEnd(16), k, `code ${mean(C[k]).toFixed(2)} ms (slow frames ${p95(C[k]).toFixed(1)})  with drawing ${mean(D[k]).toFixed(0)} ms (${p95(D[k]).toFixed(0)})`, JSON.stringify(n1[k])); }
    console.log(spec.padEnd(16), `change: code ${((mean(C.new) / mean(C.old) - 1) * 100).toFixed(0)}%, with drawing ${((mean(D.new) / mean(D.old) - 1) * 100).toFixed(0)}%`); for (const k in P) await P[k].close(); }
  await b.close(); })();
