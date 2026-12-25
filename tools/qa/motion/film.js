// tools/qa/motion/film.js — films people and zombies in the real game and renderer, on a clock moved by hand (owner, 24 Dec: how people and zombies move).
// open() loads a test town with an empty patch of ground and stops the game's own loop; each picture is asked for with step(seconds).
const Q = require('../lib'), fs = require('fs'), path = require('path');
async function open({ w = 400, h = 400, dsf = 1, tt = '3' } = {}) {
  const b = await Q.launch(), p = await Q.page(b, { w, h, dsf, expose: 'mobZombie, Wd, spawn, simTick, drawSmooth', film: true });
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => (window.__held ? 0 : raf(cb)); const pn = performance.now.bind(performance); let t0 = 0; performance.now = () => (window.__held ? (t0 || (t0 = pn())) + window.__ms : pn()); window.__ms = 0; });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 }); await p.click('#tTT'); await p.waitForSelector(`[data-tt="${tt}"]`, { state: 'attached', timeout: 60000 }); await p.evaluate((t) => { const e = document.querySelector(`[data-tt="${t}"]`); setTimeout(() => e.click(), 0); }, tt);
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length && !document.getElementById('worldLoad') && window.ZH3D && ZH3D.ready, null, { timeout: 200000 });
  await Q.clearCards(p);
  await p.evaluate(() => { window.__held = true; window.__film = 1; /* the picture size must never drop while filming */ ZHG.fpsCap = () => 1; const S = ZH.S, Z = ZH.Wd.WALLZONE; S.hour = 11; S.z.length = 0; S.dead = []; S.bags = []; window.C = { x: (Z.x0 + Z.x1) / 2, y: Z.y1 + 3 };
    window.ALL = S.sv.slice(); S.sv.length = 0;
    window.person = (i, dx, dy, o = {}) => { const s = ALL[i]; Object.assign(s, { mode: 'free', path: null, moving: false, target: null, sleeping: false, carrying: null, facility: null, post: null, bleed: null, hp: s.max, reloadT: 0, hitT: 0, bark: null, emo: null, show: null, faceW: null, _lvT: 0, pet: null }, o); s.eq = Object.assign({ weapon: null, armor: null, head: null, acc: null }, o.eq || {}); s.w = { x: C.x + dx, y: C.y + dy }; if (!S.sv.includes(s)) S.sv.push(s); return s; };
    window.zed = (type, dx, dy, o = {}) => { ZH.spawn(Math.floor(C.x), Math.floor(C.y), type); const z = S.z[S.z.length - 1]; Object.assign(z, { mode: 'idle', moving: false, target: null, stateTicks: 60, path: null, cv: S.z.length * 5 }, o); z.w = { x: C.x + dx, y: C.y + dy }; return z; };
    window.clear = () => { S.sv.length = 0; for (const z of S.z) z.escaped = true; S.z.length = 0; S.dead = []; step(.1); step(.1); };
    window.step = (dt) => { window.__ms += dt * 1000; ZH3D.frame(); };   /* one drawn frame, dt seconds later (up to .1) */
    window.sim = (n = 2) => { window.__ms += n * 1000 / 60; for (let i = 0; i < n; i++) ZH.simTick(); ZH.drawSmooth(1); };   /* the game's own rules for n ticks, then one drawn frame */
    window.seed = (k) => { let q = k >>> 0; Math.random = () => { q = (q + 0x6D2B79F5) >>> 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    window.look = (dx, dy, z, up = 22) => { const X = C.x + dx, Y = C.y + dy; ZH.cam.z = z; ZH.cam.x = -(X - Y) * 40 * z; ZH.cam.y = innerHeight * .5 - 14 - (X + Y) * 20 * z + up * z; };   /* that spot, `up` above the ground, in the middle of the picture */
    window.pic = (q = .85) => ZH3D.renderer.domElement.toDataURL('image/jpeg', q); });
  p.browser_ = b; return p;
}
const save = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); };
module.exports = { open, save, Q };
