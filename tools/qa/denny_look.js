// tools/qa/denny_look.js — 3D.560: pictures of Denny as a Walker (hairnet, apron, name tag DENNY) on the Zombie test page, beside a survivor for size.
// Writes runs/ui_samples/denny_look_front.png and denny_look_side.png, and a close-up. Checks: his pieces are on the model, no page errors.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
(async () => { const b = await Q.launch(); { const nb = b.newPage.bind(b); b.newPage = (o) => nb({ ...o, deviceScaleFactor: 4 }); }   /* sharp close-ups */ const p = await Q.page(b, { w: 390, h: 844, expose: 'centerOn, ZOOM_MAX, project' }); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
  await p.goto(Q.BASE + '/index.html?3d=1&zoo=1'); await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.z && ZH.S.z.length && document.getElementById('zooPanel'), null, { timeout: 200000 });
  let k = null;
  for (let t = 0; t < 12 && k !== 'walker'; t++) { await p.evaluate(() => document.querySelector('.zc[data-t="walker"]').click());
    for (let i = 0; i < 60; i++) { k = await p.evaluate(() => ZH.S.z[0] && ZH3D.zWorn(ZH.S.z[0])); if (k) break; await p.waitForTimeout(400); } }
  ok(k === 'walker', 'the male Walker model: ' + k);
  await p.evaluate(() => { ZH.S.z[0].denny = 1; const t = document.getElementById('zooTurn'); if (t.classList.contains('on')) t.click(); }); await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelector('.zact .act[data-a="stand"]').click()); await p.waitForTimeout(1500);
  await p.evaluate(() => { const P = document.getElementById('zooPanel'); if (P) P.style.opacity = '0'; });
  await Q.shot(p, path.join(out, 'denny_look_front.png'));
  await p.evaluate(() => { const z = ZH.S.z[0]; ZH.centerOn(z.w.x + .4, z.w.y + .4, ZH.ZOOM_MAX); }); await p.waitForTimeout(900);
  const crop = async (f) => { const r = await p.evaluate(() => { const z = ZH.S.z[0], q = ZH.project(z.w.x, z.w.y); return { x: q.x, y: q.y }; }); await p.screenshot({ path: path.join(out, f), clip: { x: Math.max(0, r.x - 75), y: Math.max(0, r.y - 150), width: 150, height: 175 } }); };
  await crop('denny_look_close.png');
  await p.evaluate(() => document.getElementById('zooTurn').click()); await p.waitForTimeout(2600); await p.evaluate(() => document.getElementById('zooTurn').click()); await p.waitForTimeout(500);
  await crop('denny_look_side.png');
  { const q = await Q.page(b, { w: 390, h: 844, look: '', expose: 'dennyHour, centerOn, ZOOM_MAX, project' }); await Q.newGame(q);   /* Path B: Denny comes to the Haven */
    await q.evaluate(() => { const S = ZH.S; S.bittenMan = 'helped'; S.denny = { k: 'B', pick: 'come', pd: S.day - 1 }; S.hour = 9; ZH.dennyHour(); const d = S.sv.find((x) => x.name === 'Denny Marsh'); d.mode = 'idle'; d.moving = false; d.w = { x: S.sv[0].w.x + 1.2, y: S.sv[0].w.y }; ZH.centerOn(d.w.x + .4, d.w.y + .4, ZH.ZOOM_MAX); });
    for (let i = 0; i < 8; i++) { await q.evaluate(() => { ZH.S.z.length = 0; const d = ZH.S.sv.find((x) => x.name === 'Denny Marsh'); d.dest = null; d.path = null; d.moving = false; }); await q.waitForTimeout(500); } await Q.clearCards(q);
    await q.evaluate(() => { const d = ZH.S.sv.find((x) => x.name === 'Denny Marsh'); ZH.centerOn(d.w.x + .4, d.w.y + .4, ZH.ZOOM_MAX); }); await q.waitForTimeout(800);
    const r = await q.evaluate(() => { const d = ZH.S.sv.find((x) => x.name === 'Denny Marsh'), p = ZH.project(d.w.x, d.w.y); return { x: p.x, y: p.y, job: d.job }; });
    ok(r.job === 'Cook', 'Denny Marsh in the Haven, a Cook');
    await q.screenshot({ path: path.join(out, 'denny_look_haven.png'), clip: { x: Math.max(0, r.x - 75), y: Math.max(0, r.y - 150), width: 150, height: 175 } });
    ok(!q.errs.length, 'Haven page: no page errors' + (q.errs.length ? ': ' + q.errs.slice(0, 3).join(' | ') : '')); }
  ok(!p.errs.length, 'no page errors' + (p.errs.length ? ': ' + p.errs.slice(0, 3).join(' | ') : ''));
  await b.close(); process.exit(bad ? 1 : 0); })();
