// tools/qa/gun_truck_foot_check.js [WxH]: the gun truck test breaks down with the thumb on the stick: the crew run for the gate by themselves, the stick steers them,
// and whoever reaches a gate goes in. Serve the repo first, or set ZH_BASE. Exit 0 ok, 1 failed.
const Q = require('./lib.js'); const [W, H] = (process.argv[2] || '390x844').split('x').map(Number);
(async () => { const b = await Q.launch(), p = await Q.page(b, { w: W, h: H, dsf: 1, look: 'phone' }), errs = [], bad = []; p.on('pageerror', (e) => errs.push(String(e.stack).slice(0, 300)));
  const need = (ok, m) => { console.log(ok ? 'ok  ' : 'BAD ', m); if (!ok) bad.push(m); };
  await p.addInitScript(() => { window.ZH_TRUCK = true; Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => window.ZH && ZH.gt && ZH.gt(), null, { timeout: 90000 }); await p.waitForTimeout(1500);
  const run = (kind) => p.evaluate((kind) => { ZH.gtStart(); const g = ZH.gt(); if (!g) return null; g.card = null; g.ph = 'drive'; const push = () => { ZH.gtDown({ x: 100, y: 500 }, 1, performance.now(), true); ZH.gtMove({ x: 148, y: 500 }, 1); }; push(); for (let i = 0; i < 40; i++) { ZH.S.z.length = 0; ZH.step(1); } const before = !!g.stk; ZH.gtHurt(1e6); const free = !g.stk && !g.goal && g.ph === 'foot'; let own = true;
    if (kind === 'steer') { ZH.gtDown({ x: 100, y: 500 }, 1, performance.now(), true); ZH.gtMove({ x: 148, y: 500 }, 1); ZH.S.z.length = 0; ZH.step(5); own = !!(g.goal && g.goal.stk); ZH.gtUp(1, performance.now() + 900); }
    if (kind === 'gate') { const q = g.home; g.crew.forEach((s) => { s.w = { x: q.x, y: q.y }; }); ZH.gtDown({ x: 100, y: 500 }, 1, performance.now(), true); ZH.gtMove({ x: 148, y: 500 }, 1); }
    let n = 0; for (; n < 4000 && g.ph === 'foot'; n++) { ZH.S.z.length = 0; ZH.step(1); } return { before, free, own, n, ph: g.ph, in: g.crew.filter((s) => s.gtIn).length }; }, kind);
  for (const k of ['alone', 'steer', 'gate']) { const r = await run(k); need(r && r.before && r.free && r.own && r.in === 4 && (k !== 'gate' || r.n < 10), k + ' ' + JSON.stringify(r)); }
  console.log('page errors', errs.slice(0, 3)); await b.close(); const ok = !errs.length && !bad.length; console.log(ok ? 'PASS' : 'FAIL'); process.exit(ok ? 0 : 1); })().catch((e) => { console.log('FAIL', e.message.slice(0, 500)); process.exit(1); });
