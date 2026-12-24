// tools/qa/art_look_check.js (24 Dec, art review): pictures of the art style in a real test town, and a check that every shader compiles.
// Run (serve the repo first): node tools/qa/art_look_check.js <view> [w x h]  -> runs/art_style/<view>_<TAG>[_WxH].png ; exit 1 on a page or shader error
// Before pictures: ZH_OVERRIDE="js/render3d.js=<old file>" TAG=before node tools/qa/art_look_check.js town
const Q = require('./lib'), path = require('path'), fs = require('fs'); const OUT = path.join(__dirname, '../../runs/art_style'); fs.mkdirSync(OUT, { recursive: true });
const VIEWS = { town: { z: 1.25, at: [15.5, 17.5], hour: 11 }, close: { z: 2.6, at: [15.5, 17.5], hour: 11 }, people: { z: 3, hour: 11, people: 1 }, fight: { z: 2.2, hour: 11, zed: 14 }, night: { z: 2.2, hour: 23, zed: 14 }, wide: { z: .45, at: [15.5, 17.5], hour: 11 }, snow: { z: 1.6, at: [15.5, 19], hour: 11, snow: 1 }, dusk: { z: 1.25, at: [15.5, 17.5], hour: 19.3 }, thin: { z: 2.2, at: [15.5, 20.5], hour: 11, thin: 1 } };
(async () => { const [vn, size] = process.argv.slice(2), [W, H] = (size || '390x844').split('x').map(Number), TAG = process.env.TAG || 'new', bad = [], v = VIEWS[vn], b = await Q.launch(); const p = await Q.page(b, { w: W, h: H, dsf: 2, expose: 'centerOn, cam, spawn' }); p.on('console', (m) => { if (/shader|program|GLSL|WebGL: INVALID/i.test(m.text()) && m.type() !== 'log' && !/ReadPixels|GPU stall/i.test(m.text())) bad.push(m.text().slice(0, 300)); }); if (v.thin) await p.addInitScript(() => { try { const o = JSON.parse(localStorage.getItem('zombieHavenOpts') || '{}'); o.thinInk = 1; localStorage.setItem('zombieHavenOpts', JSON.stringify(o)); } catch (e) {} });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click(`[data-tt="${process.env.LVL || 20}"]`, { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p);
  await p.addStyleTag({ content: '#app>:not(#world){display:none!important}#world>:not(canvas){display:none!important}#game{visibility:hidden!important}#world *:not(canvas),#worldLoad~*{}' });
  await p.evaluate((v) => { const S = ZH.S; S.hour = v.hour; S.z.length = 0; if (ZH.ARRIVE) ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; let at = v.at;
    const out = S.sv.filter((q) => q.hp > 0 && q.w && !['away', 'errand', 'hospital'].includes(q.mode));
    if (v.people || v.zed) { const cx = 15.5, cy = 20.5; out.slice(0, 9).forEach((q, i) => { q.w.x = cx + (i % 3) * .8 - .8; q.w.y = cy + Math.floor(i / 3) * .8 - .8; q.path = null; }); at = [cx, cy]; }
    if (v.zed) { const ks = ['walker', 'runner', 'burnt', 'brute']; for (let i = 0; i < v.zed; i++) { ZH.spawn(null, null, ks[i % 4]); } S.z.slice(-v.zed).forEach((z, i) => { const w = z.w || z; w.x = at[0] - 3.4 + (i % 5) * .8; w.y = at[1] + 2.6 + Math.floor(i / 5) * .9; }); }
    if (v.snow) { S.snowK = 1; S.weather = { kind: 'snow', h: 9 }; } ZH.cam.z = v.z; ZH.centerOn(at[0], at[1]); }, v);
  await p.waitForTimeout(+process.env.WAIT || 3500);
  if (v.zed) { await p.evaluate(([n, x, y]) => { const S = ZH.S; S.z.length = 0; const ks = ['walker', 'runner', 'burnt', 'brute', 'walker']; for (let i = 0; i < n; i++) { ZH.spawn(x - 2.6 + (i % 5) * 1.1, y + 1.6 + Math.floor(i / 5) * 1.0, ks[i % 5]); const z = S.z[S.z.length - 1]; if (z) { z.mode = 'walk'; z.stateTicks = 0; } } }, [v.zed, 15.5, 20.5]); await p.waitForTimeout(1500); }
  if (process.env.INFO) console.log(await p.evaluate(() => JSON.stringify({ z: ZH.cam.z, n: ZH.S.z.length, z0: ZH.S.z[0], sv: ZH.S.sv.slice(0, 2).map((q) => [q.name, q.mode, q.w]) }).slice(0, 1500)));
  await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const c = e.querySelector && e.querySelector('canvas'); if (!c && e.tagName !== 'CANVAS' && ['fixed', 'absolute'].includes(getComputedStyle(e).position)) e.style.setProperty('display', 'none', 'important'); } });
  await p.waitForTimeout(600); await Q.shot(p, `${OUT}/${vn}_${TAG}${size ? '_' + size : ''}.png`);
  bad.push(...p.errs); console.log(bad.length ? 'FAIL ' + vn + ' ' + bad.slice(0, 3).join(' | ') : 'ok ' + vn); await b.close(); process.exit(bad.length ? 1 : 0); })();
