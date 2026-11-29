// tools/qa/clips_check.js — UI chat, 3D.409 (the opening plays V1 and V8; the Video chat put them in assets/video/, 29 Nov).
// Phone look, two sizes: tapping Forever Fresh plays V1 and Channel 6 plays V8 as video, even when each clip takes 3 s to arrive
// (a spinner meanwhile, no switch to subtitles); a clip that can't load shows its subtitles; the clips are fetched while the lock screen shows.
// Pictures: runs/ui_samples/clips_built_<clip>_<size>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const T = 'http://localhost:8765/index.html?3d=1';
const vid = (p) => p.evaluate(() => { const V = document.getElementById('plVid'), v = document.getElementById('plV'); return V && { subs: V.classList.contains('subs'), wait: V.classList.contains('wait'), t: v && +v.currentTime.toFixed(1), d: v && v.duration, src: v && (v.currentSrc || '').split('/').pop() }; });
const waitN = async (p, id) => { for (let i = 0; i < 40 && !(await p.$('#' + id)); i++) await p.waitForTimeout(300); };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG' }); const got = [];
    await p.route('**/assets/video/*.mp4', async (r) => { got.push(r.request().url().split('/').pop()); await new Promise((s) => setTimeout(s, 3000)); r.continue(); });
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 60000 }); await p.waitForTimeout(1000);
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 409, 'build before 3D.409');
    await p.click('#ptPick'); await p.waitForTimeout(600);
    ok(got.some((u) => /^V1_/.test(u)) && got.some((u) => /^V8_/.test(u)), `${n}: both clips are fetched as the lock screen opens: ${got}`);
    for (const [id, k, re, d0] of [['plFF', 'v1', /^V1_forever/, 10.5], ['pl6', 'v8', /^V8_channel6/, 15.4]]) {
      await waitN(p, id); await p.click('#' + id); await p.waitForTimeout(400);
      const a = await vid(p); ok(a && !a.subs, `${n} ${k}: no subtitles while it loads: ${JSON.stringify(a)}`);
      await p.waitForTimeout(5500); const c = await vid(p);
      ok(c && !c.subs && !c.wait && re.test(c.src) && c.t > 0.5 && Math.abs(c.d - d0) < 0.3, `${n} ${k}: the clip plays: ${JSON.stringify(c)}`);
      await p.screenshot({ path: path.join(out, `clips_built_${k}_${n}.png`) });
      await p.evaluate(() => document.getElementById('plVX').click()); await p.waitForFunction(() => !document.getElementById('plVid'), null, { timeout: 5000 }).catch(() => {});
      ok(!(await p.$('#plVid')), `${n} ${k}: ✕ closes the player`);
    }
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`); await p.close();
  }
  { const p = await Q.page(b, { w: 390, h: 844, look: '' }); await p.route('**/assets/video/*.mp4', (r) => r.abort());
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 60000 }); await p.waitForTimeout(800);
    await p.click('#ptPick'); await waitN(p, 'plFF'); await p.click('#plFF'); await p.waitForTimeout(2000);
    const a = await vid(p); const t = await p.evaluate(() => (document.getElementById('plVt') || {}).innerText);
    ok(a && a.subs && /Forever Fresh|FREE|outlast/.test(t), `no clip: its subtitles: ${JSON.stringify(a)} ${t}`); await p.close(); }
  await b.close(); console.log(bad ? `clips_check: ${bad} FAIL` : 'clips_check: all ok'); process.exit(bad ? 1 : 0);
})();
