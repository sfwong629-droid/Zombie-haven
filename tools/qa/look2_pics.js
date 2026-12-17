// tools/qa/look2_pics.js — the world look study (17 Dec): the same views with the look as it is (LOOK=1) and the study's look (LOOK=2).
// Views: the opening's highway camp at the fire (close and wide), the farm by day (yard, ramp with cars), a night view of the farm.
// Run: node tools/qa/look2_pics.js 1|2 [view]  -> runs/look2/<view>_<look>.png
const Q = require('./lib'), path = require('path'), fs = require('fs'); const OUT = path.join(__dirname, '../../runs/look2'); fs.mkdirSync(OUT, { recursive: true });
const LOOK = process.argv[2] || '1', only = process.argv[3];
(async () => { const b = await Q.launch();
  const p = await Q.page(b, { expose: 'centerOn, cam, playCut', dsf: 2 });
  await p.addInitScript(([lk, fo]) => { try { localStorage.setItem('zhLook', lk); localStorage.setItem('zhFire', fo); } catch (e) {} }, [LOOK, process.env.FIRE || '']);
  await Q.newGame(p); await Q.clearCards(p);
  await p.addStyleTag({ content: '#app>:not(#world){display:none!important}#world>:not(canvas){display:none!important}#game{visibility:hidden!important}' });
  const kill = () => p.evaluate(() => { document.querySelectorAll('#eventModal button').forEach((x) => x.click()); const e = document.getElementById('eventModal'); if (e) e.style.display = 'none'; });
  const shot = async (n) => { await kill(); await p.waitForTimeout(2500); await Q.shot(p, `${OUT}/${n}_${LOOK}.png`); console.log('shot', n, JSON.stringify(await p.evaluate(() => { const r = ZH3D.renderer.info.render; return { tris: r.triangles, calls: r.calls, progs: ZH3D.renderer.info.programs.length }; }))); };
  const want = (n) => !only || only === n;
  // day views first (the farm)
  await p.evaluate(() => { const S = ZH.S; S.hour = 10.5; S.z.length = 0; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; });
  const z0 = await p.evaluate(() => ZH.cam.z);
  const go = async (n, x, y, z) => { if (!want(n)) return; await p.evaluate(([x, y, z]) => { ZH.cam.z = z; ZH.centerOn(x, y); }, [x, y, z]); await shot(n); };
  await go('yard', 11, 9.8, z0 * 1.4);
  await go('ramp', 20.3, 8.7, z0 * 1.4);
  await go('fields', 14.5, 6.8, z0 * 1.6);
  await go('well', 9.1, 9.3, z0 * 2.2);
  await go('town', 15, 17, z0);
  if (want('bonfire') || want('burning')) {   // world look step 1: a bonfire and a burning cabin beside the Camp, at night
    await p.evaluate(() => { const W = ZH.world, h = W.buildings.find((b) => b.type === 'hq'), mk = (type, x, y, w, hh) => { const b = { type, x, y, w, h: hh, rot: 0, hp: 50, max: 50, lvl: 1, q: 10, a: 8, staff: null }; W.buildings.push(b); return b; };
      window.__bf = mk('bonfire', h.x + h.w + 1, h.y + 1, 1, 1); window.__cb = mk('cabin', h.x - 3, h.y + 3, 2, 2); window.__cb.fire = 3; ZH.Wd.bump(W); ZH.S.hour = 22.5; window.__h = h; });
    for (const [n, dx, dy, z] of [['bonfire', 1.5, 1.5, 2.6], ['burning', -2, 4, 2.0]]) { if (!want(n)) continue; await p.evaluate(([dx, dy, z]) => { const h = window.__h; ZH.cam.z = z; ZH.centerOn(h.x + h.w / 2 + dx, h.y + dy); }, [dx, dy, z0 * z]); await shot(n); }
  }
  // the opening's camp at night: the scene's props, the four at the barrel, held still
  if (want('camp') || want('campwide') || want('carsday') || want('fireclip')) {
    await p.evaluate(() => { ZH.playCut('camp'); });
    await p.waitForTimeout(1500);
    await p.evaluate(() => { const C = ZH.S.cut; C.ev.length = 0; C.ev.push({ k: 'wait', ms: 1e9 }); C.cur = null; C.camTo = null; const crew = ZH.S.sv.slice(0, 4), B = [[-.95, .75], [.95, .8], [-.9, -.55], [.95, -.45]];
      crew.forEach((q, i) => { q.w = { x: 31 + B[i][0], y: 4.9 + B[i][1] }; q.pv = { ...q.w }; q.moving = false; q.mode = 'campfire'; q.faceW = { x: 31, y: 4.9 }; }); });
    const cz = await p.evaluate(() => ZH.S.cut.z0);
    for (const [n, x, y, z] of [['camp', +(process.env.CX||31), +(process.env.CY||5.0), 2.3], ['campwide', 31.5, 5.6, 1.2]]) { if (!want(n)) continue; await p.evaluate(([x, y, z]) => { const C = ZH.S.cut; C.cx = x; C.cy = y; C.cz = z; ZH.centerOn(x, y, z); }, [x, y, cz * z]); await shot(n); }
    if (want('fireclip')) { await p.evaluate(() => { const C = ZH.S.cut; C.cx = 31; C.cy = 5.0; C.cz = C.z0 * 3.2; ZH.centerOn(C.cx, C.cy, C.cz); }); await kill(); await p.waitForTimeout(2500);
      const sp = await p.evaluate(() => ZH3D.screenOf(31.1, 4.9, 1.2)); const W = 390, H = 844, cx = sp.x * W, cy = sp.y * H, clip = { x: Math.max(0, cx - 110), y: Math.max(0, cy - 190), width: 220, height: 280 };
      fs.mkdirSync(OUT + '/clip', { recursive: true }); for (let i = 0; i < 40; i++) { await p.screenshot({ path: `${OUT}/clip/f${String(i).padStart(3, '0')}.png`, clip }); } console.log('clip done'); }
    if (want('carsday')) { await p.evaluate(() => { const C = ZH.S.cut; C.hr = 12; C.lift = 0; C.cx = 28.6; C.cy = 4.4; C.cz = C.z0 * 2.4; ZH.centerOn(C.cx, C.cy, C.cz); }); await shot('carsday'); }
  }
  console.log(p.errs ? p.errs.slice(0, 3) : ''); await b.close();
})();
