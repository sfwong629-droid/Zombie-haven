// node townshot.js save.json out_prefix
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [,, SAVE, OUTP] = process.argv;
(async () => { const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 2 });
  const bk = JSON.parse(fs.readFileSync(SAVE)); const sv = JSON.stringify({ ...(bk.save || bk), sid: 'import', time: Date.now() });
  await ctx.addInitScript(`try{if(!sessionStorage.getItem('zhPut')){localStorage.setItem('zombieHavenR1',${JSON.stringify(sv)});localStorage.setItem('zhSlot','1');sessionStorage.setItem('zhPut','1');}}catch(e){}`);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', r => { const f = path.join(__dirname, 'node_modules/three', r.request().url().split('three@0.160.0/')[1].split('?')[0]); r.fulfill({ body: fs.readFileSync(f), contentType: 'application/javascript' }); });
  await p.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.goto('http://127.0.0.1:8799/index.html?3d=1&test=shot&nocut=1'); await p.waitForFunction('window.ZH && ZH.S && ZH.S.sv.length > 0', null, { timeout: 60000 }); await p.waitForFunction(() => !document.body.innerText.includes('Loading the world'), null, { timeout: 240000 }).catch(() => console.log('loader still up')); await p.waitForTimeout(5000);
  const info = await p.evaluate(() => { const S = ZH.S, W = ZH.world, Wd = ZH.Wd, Z = Wd.WALLZONE; S.hour = 13; S.z = S.z.filter(z => z.human); document.querySelectorAll('#eventModal,.modal').forEach((e) => e.style.display = 'none');
    const cx = (Z.x0 + Z.x1 + 1) / 2, cy = (Z.y0 + Z.y1 + 1) / 2; const bt = {}; for (const q of W.buildings) bt[q.type] = (bt[q.type] || 0) + 1;
    const wep = {}; for (const q of S.sv) { const w = (q.eq || {}).weapon || 'none'; wep[w] = (wep[w] || 0) + 1; }
    return { cx, cy, day: S.day, lvl: S.lvl, rank: S.rank, hq: ZH.hqTier(), pop: S.sv.length, bld: W.buildings.length, bt, edges: W.edges ? [...W.edges.values()].reduce((a, e) => (a[e.type] = (a[e.type] || 0) + 1, a), {}) : {}, traps: ZH.trapMap ? ZH.trapMap().size : 0, posts: (S.posts || []).length, wep, mat: Math.round(S.mat), wood: Math.round(S.wood || 0), stone: Math.round(S.stone || 0), w: Z.x1 - Z.x0 };
  });
  const z = info.w > 30 ? .3 : info.w > 22 ? .4 : .5;
  await p.evaluate(([x, y, z]) => ZH.centerOn(x, y, z), [info.cx, info.cy, z]); await p.waitForTimeout(7000);
  await p.screenshot({ path: OUTP + '.png', timeout: 240000 });
  fs.writeFileSync(OUTP + '.json', JSON.stringify(info, null, 1)); console.log(JSON.stringify(info)); if (errs.length) console.log('errs', errs.slice(0, 3));
  await b.close(); })();
