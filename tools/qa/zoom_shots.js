// tools/qa/zoom_shots.js SCENE [ZOOMS] [WxH]: the closest zoom, as the player sees it, at several limits (pictures only).
// SCENE: people (day, survivors in the yard) · night (survivors and the dead) · wall (a building and who stands by it)
// Pictures at full sharpness (this machine is slow, and the game lowers it) and at one held moment: ZH_OVERRIDE with
// a render3d.js whose `if (dprNext) {` is off and a game.js whose menuPaused answers true when window.__hold is set.
// Run: ZH_NOSERVER=1 node tools/qa/zoom_shots.js people 4.2,5,6,7  -> runs/zoom/<scene>_<zoom>.png
const Q = require('./lib'), path = require('path'), fs = require('fs'); const OUT = path.join(__dirname, '../../runs/zoom'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const [scene = 'people', zs = '4.2,5,6,7', size = '390x844'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), b = await Q.launch(), p = await Q.page(b, { w, h, dsf: 2, look: 'phone', expose: 'centerOn, cam, spawn' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { state: 'attached', timeout: 120000 });
  await p.evaluate(() => document.getElementById('tTT').click()); await p.waitForSelector('[data-tt="9"]', { state: 'attached', timeout: 20000 }); await p.evaluate((l) => document.querySelector(`[data-tt="${l}"]`).click(), process.env.LVL || 9);
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); await p.evaluate(() => { const e = document.getElementById('lkSw'); if (e) e.click(); }); await p.waitForTimeout(1000); await Q.clearCards(p);
  const calls = async () => { for (let i = 0; i < 4; i++) { const n = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((q) => q.offsetParent && /^(Refuse|Decline|Later|Not yet)$/.test((q.textContent || '').trim() || q.title || q.getAttribute('aria-label') || '')); if (b) b.click(); return !!b; }); if (!n) break; await p.waitForTimeout(400); } await Q.clearCards(p); };
  await p.waitForTimeout(1500); await calls();
  const at = await p.evaluate((scene) => { const S = ZH.S, W = ZH.world.buildings; S.hour = scene === 'night' ? 23 : 11; S.weather = { kind: 'clear', h: 9 }; S.z.length = 0; if (ZH.ARRIVE) ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9;
    const free = (x, y) => W.every((q) => x < q.x - .4 || y < q.y - .4 || x > q.x + q.w + .4 || y > q.y + q.h + .4); let at = null;
    if (scene === 'wall') { const q = W.filter((q) => q.w * q.h >= 4).sort((a, b) => b.w * b.h - a.w * a.h)[0]; at = [q.x + q.w / 2, q.y + q.h + .6]; }
    for (let r = 0; r < 12 && !at; r += .5) for (let a = 0; a < 6.28 && !at; a += .3) { const x = 15.5 + r * Math.cos(a), y = 17.5 + r * Math.sin(a); if ([-1.4, 0, 1.4].every((i) => [-1.4, 0, 1.4].every((j) => free(x + i, y + j)))) at = [x, y]; }
    const out = S.sv.filter((q) => q.hp > 0 && q.w && !['away', 'errand', 'hospital'].includes(q.mode)).sort((a, b) => (b.eq && b.eq.armor ? 1 : 0) - (a.eq && a.eq.armor ? 1 : 0)).slice(0, 4), at2 = (d, s) => [(s + d) / 2, (s - d) / 2], P = [at2(-.45, 0), at2(.25, 1.1), at2(.35, -1.2), at2(-.3, scene === 'night' ? -1.8 : 2.1)], Z = [at2(-.12, 1.45), at2(-.4, 2.8), at2(1.2, .4), at2(1.4, 2)];   /* across the screen, down the screen */
    if (scene === 'night') ['walker', 'brute', 'runner', 'burnt'].forEach((k) => ZH.spawn(at[0], at[1] + 1, k));
    window.__pin = () => { if (window.__hold) return; if (scene !== 'night') S.z.length = 0; out.forEach((q, i) => { q.hp = q.max || q.hp; q.w.x = at[0] + P[i][0]; q.w.y = at[1] + P[i][1]; q.path = null; q.faceW = { x: at[0] + 9, y: at[1] + 9 }; }); S.z.forEach((z, i) => { const w = z.w || z; if (i < 4) { w.x = at[0] + Z[i][0]; w.y = at[1] + Z[i][1]; } }); }; __pin(); setInterval(__pin, 30); return at; }, scene);
  await p.waitForTimeout(2500); await calls(); await p.waitForTimeout(700); await p.evaluate(() => { window.__hold = 1; });
  for (const z of zs.split(',').map(Number)) { await p.evaluate(([at, z]) => ZH.centerOn(at[0], at[1], z), [at, z]); await p.waitForTimeout(3000); await Q.shot(p, `${OUT}/${scene}_${z}.png`); }
  console.log(scene, at, p.errs.length ? 'FAIL ' + p.errs.slice(0, 3).join(' | ') : 'ok'); await b.close(); process.exit(p.errs.length ? 1 : 0); })();
