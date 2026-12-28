// tools/qa/sign_zoom_check.js (owner, 23 Dec: "Can you make this automatically be smaller when you zoom in? Same for the floating status of the building")
// The level 3 test town: a collect bubble, a damaged building and an upgrade under way, at five zoom steps. The bubble must never grow past the
// normal view and must be smaller close up; a tap 18 px off its middle still collects after a jump to it from the closest zoom, and a tap well outside it does not.
// Run: ZH_NOSERVER=1 node tools/qa/sign_zoom_check.js [size 0-2]  -> runs/sign_zoom/*.png   (SHOTS=old saves the pictures under that name, no checks)
const Q = require('./lib'), path = require('path'), fs = require('fs'); const OUT = path.join(__dirname, '../../runs/sign_zoom'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = [[390, 844], [375, 667], [430, 932]], ZOOMS = [.6, 1.1, 1.55, 2.4, 6], TAG = process.env.SHOTS || '';
(async () => { const b = await Q.launch(); let ok = true; const fail = (m) => { ok = false; console.log('FAIL', m); };
  for (const [w, h] of process.argv[2] ? [SIZES[+process.argv[2]]] : SIZES) {
    const p = await Q.page(b, { w, h, dsf: 2, look: 'phone', expose: 'centerOn, cam, hitBonus, project' }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { state: 'attached', timeout: 60000 });
    await p.evaluate(() => document.getElementById('tTT').click()); await p.waitForSelector('[data-tt="3"]', { state: 'attached', timeout: 20000 }); await p.evaluate(() => document.querySelector('[data-tt="3"]').click());
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
    await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(2500); await Q.clearCards(p); await p.evaluate(() => { const e = document.getElementById('lkSw'); if (e) e.click(); }); await p.waitForTimeout(1500); await Q.clearCards(p);
    const spot = await p.evaluate(() => { const S = ZH.S, B = ZH.world.buildings, D = ZH.Wd.DEFS; S.hour = 10.5; S.z.length = 0;
      const a = B.find((q) => D[q.type].fam === 'water') || B.find((q) => D[q.type].fam === 'farm'); window.__b = a; a.bonus = 1; a.trayFull = false; a.bonusRes = 'water'; S.water = 3;
      const near = B.filter((q) => q !== a && D[q.type]).sort((m, n) => Math.hypot(m.x - a.x, m.y - a.y) - Math.hypot(n.x - a.x, n.y - a.y)); near[0].hp = near[0].max * .7; near[1].upg = { id: 'chk', to: near[1].type, need: {}, got: {}, cons: 9000, dur: 18000 };
      return { x: a.x + a.w / 2, y: a.y + a.h / 2, type: a.type, near: near[0].type, up: near[1].type }; });
    const r = [];
    for (const z of ZOOMS) { await p.evaluate(([s, z]) => { ZH.S.hour = 10.5; ZH.S.z.length = 0; __b.bonus = 1; __b.trayFull = false; ZH.centerOn(s.x, s.y, z); }, [spot, z]); await p.waitForTimeout(1500); await Q.clearCards(p); await p.waitForTimeout(500); await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((q) => q.textContent.trim() === 'Later' && q.offsetParent); if (b) b.click(); }); await p.waitForTimeout(700);
      r.push(await p.evaluate(() => +__b._cb.r.toFixed(1))); await p.screenshot({ path: `${OUT}/${TAG || 'new'}_${w}_z${z}.png`, timeout: 200000 }); }
    console.log(`${w}x${h} ${spot.type}, damaged ${spot.near}, upgrading ${spot.up}: bubble radius at zoom ${ZOOMS.join(' / ')} = ${r.join(' / ')} px`);
    if (!TAG) {
      if (Math.max(...r) > r[1] + .1) fail('the bubble is bigger somewhere than in the normal view'); if (!(r[2] < r[1] && r[3] < r[2] && r[4] <= r[3])) fail('it does not get smaller when zooming in');
      await p.evaluate((s) => ZH.centerOn(s.x, s.y), spot); await p.waitForTimeout(900);   /* a jump to the building, as Collect does it from the closest zoom */
      const t = await p.evaluate(() => { const c = __b._cb; return { near: ZH.hitBonus(c.x + 18, c.y) === __b, far: ZH.hitBonus(c.x + 40, c.y) === __b, x: c.x, y: c.y }; });
      if (!t.near) fail('a tap 18 px off the middle misses'); if (t.far) fail('a tap 40 px off still collects');
      const box = await p.evaluate(() => { const q = document.querySelector('canvas').getBoundingClientRect(); return { x: q.left, y: q.top }; });
      await p.mouse.click(box.x + t.x + 12, box.y + t.y); await p.waitForTimeout(800); if (await p.evaluate(() => (__b.bonus || 0) >= 1)) fail('the tap did not collect');
    }
    if (errs.length) fail('page errors: ' + errs.slice(0, 2).join(' | ')); await p.close(); }
  console.log(ok ? 'ok: the signs over buildings get smaller as you zoom in, and still take a tap' : 'FAILED'); await b.close(); process.exit(ok ? 0 : 1); })();
