// tools/qa/bad_signal_check.js — a weak or lost signal in the middle of play (the wardrobe in js/render3d.js; from the separate audit of 25 Dec).
//  1. raiders whose armour is slow to load are seen within a few seconds, in plain raider clothes, and put the armour on when it is in
//  2. a head that could not be fetched: the person's picture shows a plain face, and the right one once the signal is back (also a picture already on the page)
//  3. a wrecked House is a ruin and a House being built is built in stages (it is a loaded model, the other buildings are parts)
// Serve the repo, then: node tools/qa/bad_signal_check.js   (OUT=folder saves pictures; ZH_W, ZH_H another phone size). Exit 0 ok, 1 failed.
const Q = require('./lib'), fs = require('fs'), OUT = process.env.OUT || '';
(async () => { const b = await Q.launch(), p = await Q.page(b, { w: +(process.env.ZH_W || 390), h: +(process.env.ZH_H || 844), expose: 'mobZombie, Wd, tc, spawnRaid' }); let bad = 0; const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; };
  let slow = true, lost = true; const held = [];
  await p.route(/armor_(toll|quar|foundry|helix|green|hollow)_m3\.glb/, (r) => (slow ? held.push(r) : r.continue()));
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 }); await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length && !document.getElementById('worldLoad') && window.ZH3D && ZH3D.ready, null, { timeout: 200000 }); await Q.clearCards(p);
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; const R = ZH3D.renderer; window.__r0 = R.render; R.render = () => {}; ZH.S.z.length = 0; window.__f = async (ok, ms) => { const t = performance.now(); for (;;) { ZH3D.frame(.05); if (ok()) return Math.round(performance.now() - t); if (performance.now() - t > ms) return -1; await new Promise((r) => setTimeout(r, 40)); } }; });
  /* 1 */
  const seen = await p.evaluate(async () => { ZH.spawnRaid('toll'); ZH.spawnRaid('quar'); window.__R = ZH.S.z.filter((z) => z.type === 'raider'); const t = await __f(() => __R.every((z) => ZH3D.actorOf(z)), 9000); return { n: __R.length, t, plain: __R.every((z) => { const a = ZH3D.actorOf(z); return a && !a.arm3d && a.skin.some((m) => m.visible); }) }; });
  ok(seen.n > 1 && seen.t >= 0 && seen.t < 4500 && seen.plain, `armour still loading: ${seen.n} raiders seen after ${seen.t} ms, in plain clothes`);
  slow = false; for (const r of held) await r.continue();
  const dressed = await p.evaluate(async () => { const t = await __f(() => __R.every((z) => { const a = ZH3D.actorOf(z); return a && a.arm3d; }), 20000); return t; }); ok(dressed >= 0, `armour in: every raider wears it after ${dressed} ms`);
  /* 2 */
  await p.route(/\.glb/, (r) => (lost ? r.abort() : r.continue()));
  const pic = await p.evaluate(async () => { ZH.S.z.length = 0; ZH3D.renderer.render = __r0; const base = ZH.S.sv.find((s) => s.hp > 0 && !ZH3D.isFem(s)), used = new Set(ZH.S.sv.map((s) => ZH3D.actorOf(s) && ZH3D.actorOf(s).fhKey)), k = ['nm1', 'nm2', 'nm3', 'nm5', 'nm6', 'nm7', 'nm8'].find((q) => ZH3D.headBrow(q) && !used.has(q));
    const s = window.__s = Object.assign(Object.create(Object.getPrototypeOf(base)), base, { id: 950, founder: null, headK: k, eq: { weapon: null, armor: null, head: null, acc: null } }); const im = window.__im = document.createElement('img'); im.src = ZH3D.portrait(s); document.body.appendChild(im); const first = im.src.length;
    const t = performance.now(); while (im.src.length < 2000 && performance.now() - t < 15000) await new Promise((r) => setTimeout(r, 100)); const again = ZH3D.portrait(s); window.__plain = im.src; return { k, first, plain: im.src.length, same: again === im.src }; });
  ok(pic.first < 200 && pic.plain > 2000, `head ${pic.k} not fetched: an empty picture first, then a plain face`); ok(pic.same, 'the plain picture is made once, not at every look'); if (OUT) fs.writeFileSync(OUT + '/face-plain.png', Buffer.from((await p.evaluate(() => __plain)).split(',')[1].split('#')[0], 'base64'));
  lost = false; const back = await p.evaluate(async () => { const t = performance.now(); while (__im.src === __plain && performance.now() - t < 50000) await new Promise((r) => setTimeout(r, 200)); const now = ZH3D.portrait(__s); return { t: Math.round(performance.now() - t), changed: __im.src !== __plain, same: now.split('#')[0] === __im.src.split('#')[0], u: __im.src }; });
  ok(back.changed && back.same, `signal back: the picture on the page changed to the right face by itself after ${back.t} ms`); if (OUT) fs.writeFileSync(OUT + '/face-right.png', Buffer.from(back.u.split(',')[1].split('#')[0], 'base64'));
  /* 3 */
  const H = await p.evaluate(() => { const top = (o, st = -1) => { const g = ZH3D.makeBuilding({ type: 'house', x: 0, y: 0, w: 2, h: 2, rot: 0, ...o }, st); let y = 0, n = 0; g.updateMatrixWorld(true); g.traverse((m) => { if (m.isMesh) { n++; m.geometry.computeBoundingBox(); y = Math.max(y, m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).max.y); } }); return +y.toFixed(2); }; return { whole: top({}), wreck: top({ burnt: true, wrecked: true }), burnt: top({ burnt: true }), st: [0, 1, 2, 3].map((i) => top({}, i)) }; });
  ok(H.wreck < H.whole * .85 && H.burnt < H.whole * .85, `the House: whole ${H.whole} high, wrecked ${H.wreck}, burnt ${H.burnt}`); ok(H.st[0] < H.st[2] && H.st[0] < H.whole * .75, 'the House goes up in stages: ' + H.st);
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | ')); console.log(bad ? bad + ' FAILED' : 'all ok'); await b.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
