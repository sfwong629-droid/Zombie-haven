// tools/qa/house_check.js: "Search a house yourself" (src/game/19d-search-house.js). Opens the test, takes pictures, and lets a simple player go through houses.
// node tools/qa/house_check.js pics|play [outDir] [WxH] [houses] [take]     take: how many things the player wants before it leaves
const Q = require('./lib.js'); const [, , mode = 'play', out = '/tmp/hs', size = '390x844', houses = '6', take = '12', style = 'mixed'] = process.argv;
(async () => {
  const [w, h] = size.split('x').map(Number), b = await Q.launch(), p = await Q.page(b, { w, h, look: '', dsf: mode === 'pics' ? 2 : 1 }), bad = []; p.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await p.addInitScript(() => { window.ZH_HOUSE = true; }); await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => window.ZH && ZH.hs && ZH.hs() && window.ZH3D && ZH3D.ready, null, { timeout: 120000 });
  /* the player goes to the nearest cupboard, waits while it fills and leaves with enough. timid: leaves when one wakes. mixed: leaves when one is close. greedy: goes on round the house until it has been grabbed twice. doors: shuts them behind it */
  await p.evaluate(([take, style]) => { const D = (a, c) => Math.hypot(a.x - c.x, a.y - c.y), doors = /doors/.test(style); window.bot = (n) => { const HS = ZH.hs(), at = (r) => { const q = ZH.SH_ROOMS[r]; return { x: ZH.SH_AX + q[0] + q[2] / 2, y: ZH.SH_AY + q[1] + q[3] / 2 }; };
      for (let i = 0; i < n && !HS.card; i++) { const H = ZH.S.sh, u = H.units[0], R = HS.r, awake = H.zs.filter((z) => z.mode !== 'sleep'), nz = Math.min(99, ...awake.map((z) => D(z.w, u.w)));
        if (i % 6 === 0) { const go = /timid/.test(style) ? awake.length : /mixed/.test(style) ? nz < 3 : R.hits > 1; if (R.sack.length >= take || (go && R.sack.length) || R.t > 9000) window.__out = 1;
          if (window.__out) window.__g = ['porch', 'yard'].map(at).sort((a, c) => D(a, u.w) + 3 * awake.filter((z) => D(z.w, a) < 2.5).length - D(c, u.w) - 3 * awake.filter((z) => D(z.w, c) < 2.5).length)[0];
          else { const L = H.things.filter((t) => t.got < t.loot.length).map((t) => ({ w: ZH.hsAt(t) })).filter((t) => !awake.some((z) => D(z.w, t.w) < 1.3)).sort((a, c) => D(a.w, u.w) - D(c.w, u.w)); window.__g = L.length ? L[0].w : at('porch'); if (nz < 1.15 && R.cup) window.__run = 50; }
          if (/throw/.test(style) && nz < 1.5 && R.sack.length > 3 && !R.lure) ZH.hsThrow();
          if (doors && nz < 4) H.doors.forEach((d, k) => { const w = ZH.shDoorW(k); if (d.open && D(w, u.w) > .6 && D(w, u.w) < 1.4 && D(w, window.__g) > D(u.w, window.__g)) ZH.hsShut(w); }); }
        if (window.__run > 0 && !window.__out) { window.__run--; const f = ['living', 'kitchen', 'hall', 'bath', 'bed'].map(at).sort((a, c) => Math.min(...awake.map((z) => D(z.w, c))) - Math.min(...awake.map((z) => D(z.w, a)))); ZH.hsAim(f[0], false); }
        else ZH.hsAim(window.__g, /slow/.test(style) ? nz > 3 : H.zs.some((z) => z.mode === 'sleep' && !z.hid && D(z.w, u.w) < 3) && nz > 3); ZH.step(1); } }; }, [+take, style]);
  const shot = (n) => p.screenshot({ path: `${out}/${n}.png`, timeout: 200000 }), sleep = (t) => p.waitForTimeout(t); await sleep(4000);
  if (mode === 'pics') { await shot('0card'); await p.click('[data-g=go]'); await p.waitForTimeout(500);
    for (const k of ['1', '2', '3', '4', '5', '6']) { await p.evaluate((n) => bot(n), { 1: 110, 2: 170, 3: 300, 4: 60, 5: 50, 6: 60 }[k]); if (k === '4') await p.evaluate(() => { const H = ZH.S.sh; ZH.hsWake(H.zs[0]); ZH.hsWake(H.zs[1]); }); await sleep(1200); await shot(k); } }
  else await p.evaluate(() => { ZH3D.frame = () => {}; }).catch(() => {});   /* no pictures wanted: do not draw */
  if (mode !== 'pics') for (let i = 0; i < +houses; i++) { if (await p.$('[data-g=go]')) { await sleep(450); await p.click('[data-g=go]'); } await p.evaluate(() => { window.__out = window.__run = 0; for (let k = 0; k < 200 && !ZH.hs().card; k++) bot(60); }); }
  { const L = await p.evaluate(() => ZH.hs().log); console.log(style, take, 'out', L.filter((q) => q.how === 'out').length + '/' + L.length, 'mean things', (L.reduce((a, q) => a + (q.how === 'out' ? q.n : 0), 0) / L.length).toFixed(1), 'mean s', (L.reduce((a, q) => a + q.s, 0) / L.length).toFixed(0)); console.log(L.map((q) => `${q.how}${q.n}/${q.of} ${q.s}s h${q.hits} a${q.awake} c${q.came}`).join(' | ')); } console.log('errors', p.errs, 'missing', bad); await b.close(); process.exit(p.errs.length || bad.length ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
