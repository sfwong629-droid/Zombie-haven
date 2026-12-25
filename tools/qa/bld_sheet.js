// tools/qa/bld_sheet.js: every building on the real map (the ?bld=1 page) with two survivors beside it for scale, one picture each.
// AS=house shows another type on that plot (one the page has no plot for)
// Run (serve the repo first): node tools/qa/bld_sheet.js <out folder> [types, comma separated, or all] [state] [rot]
// state: ok | burnt | wrecked | site | upg   HOUR=22 for night   CONS=0..100: how much of a site's work is left
const Q = require('./lib'), path = require('path'), fs = require('fs');
const [out, types = 'all', state = 'ok', rot = '0'] = process.argv.slice(2), OUT = path.resolve(out); fs.mkdirSync(OUT, { recursive: true });
const HOUR = +(process.env.HOUR || 10.5);
(async () => { const b = await Q.launch(), p = await Q.page(b, { w: 520, h: 480, dsf: 2, expose: 'centerOn, cam, bldAt, BLDS: () => BLD_LIST' }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); let held = []; window.__hold = false; window.requestAnimationFrame = (f) => (window.__hold ? (held.push(f), 0) : raf(f)); window.__step = () => { const h = held; held = []; const t = performance.now(); for (const f of h) f(t); }; });
  await p.route(/js\/render3d\.js/, (r) => r.fulfill({ body: fs.readFileSync(path.join(__dirname, '../../js/render3d.js'), 'utf8').replace('if (dprNext) {', 'if (0) {'), contentType: 'application/javascript' }));   /* always the sharpest picture: a slow machine would step it down */
  await p.goto(Q.BASE + '/index.html?3d=1&bld=1&look=2');
  await p.waitForFunction(() => window.ZH3D && ZH3D.ready && document.getElementById('zooInfo') && /of \d+/.test(document.getElementById('zooInfo').textContent), null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(3000); await p.addStyleTag({ content: '#app>:not(#world){display:none!important}#world>:not(canvas){visibility:hidden!important}' });
  await p.evaluate(() => { window.__hold = true; }); await p.evaluate(([c, as]) => { window.__cons = c; window.__as = as; }, [+(process.env.CONS || 50), process.env.AS || '']);
  const list = await p.evaluate(() => Object.keys(ZH.bldAt)), want = types === 'all' ? list : types.split(',');
  for (const t of want) { const url = await p.evaluate(async ([t, state, rot, hour]) => { const S = ZH.S, b = ZH.bldAt[t]; if (!b) return null; if (window.__as) b.type = window.__as; S.hour = hour; b.rot = +rot; b.burnt = state === 'burnt' || state === 'wrecked'; b.wrecked = state === 'wrecked'; b.upg = state === 'upg' ? { x: b.x, y: b.y, w: b.w, h: b.h, type: b.type, dur: 100, cons: 50 } : undefined;
      const L = ZH.world || S.world; if (state === 'site') { S.sites = [{ type: b.type, x: b.x, y: b.y, w: b.w, h: b.h, rot: b.rot, dur: 1e5, cons: 1e3 * (window.__cons ?? 50), need: {}, got: {}, mats: {}, cost: {} }]; b.__was = 1; const i = L.buildings.indexOf(b); if (i >= 0) L.buildings.splice(i, 1); }
      const put = () => S.sv.slice(0, 2).forEach((q, i) => { q.w.x = b.x + b.w * (.35 + i * .4); q.w.y = b.y + b.h + .3; q.path = null; q.mode = 'idle'; });
      for (const q of S.sv.slice(2)) { q.w.x = 2; q.w.y = 2; q.path = null; }
      const big = Math.max(b.w, b.h) + Math.min(b.w, b.h); ZH.cam.z = big > 3 ? 1.75 : big > 2 ? 2.1 : 2.7; for (let i = 0; i < 4; i++) { put(); ZH.centerOn(b.x + b.w / 2 - .25, b.y + b.h / 2 - .25); __step(); await new Promise((r) => setTimeout(r, 40)); }
      ZH3D.townShot(240); const u = document.querySelector('#world canvas[data-engine], #world canvas') && [...document.querySelectorAll('canvas')].find((c) => /three/.test(c.dataset.engine || '')).toDataURL('image/png');
      if (state === 'site') { S.sites = []; L.buildings.push(b); } return u; }, [t, state, rot, HOUR]);
    if (url) fs.writeFileSync(`${OUT}/${t}.png`, Buffer.from(url.split(',')[1], 'base64')); else console.log('no', t); }
  console.log(want.length, 'done', errs.slice(0, 3)); await b.close(); })();
