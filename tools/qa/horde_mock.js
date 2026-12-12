// tools/qa/horde_mock.js — Planning chat, 11 Dec (owner, 23:22, on Ebbtide's mob: "yea lets give it a shoot. Can we add blood into the game also?").
// Mockup only, nothing built. The real level 9 test town on a boss night, the horde drawn five ways:
//   A today: 60, coming in loose from every side;  B 60 as one packed column from the north;  C 100 packed;  D 150 packed;
//   E 100 packed, with the fallen left lying at the fence and blood on the ground (the blood is drawn over the picture; the bodies are the game's own).
// Pictures: runs/ui_samples/horde_<k>.png and horde_sheet.png.   Run: ZH_NOSERVER=1 node tools/qa/horde_mock.js [a b c d e]
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const want = process.argv.slice(2).length ? process.argv.slice(2) : ['a', 'b', 'c', 'd', 'e'];
const CSS = `.bl{position:fixed;z-index:50;pointer-events:none;border-radius:50%;mix-blend-mode:multiply;background:radial-gradient(ellipse at center,rgba(125,10,10,.8) 0,rgba(115,10,10,.65) 50%,rgba(90,10,10,0) 74%)}
.bl.s{background:radial-gradient(ellipse at center,rgba(140,10,10,.9) 0,rgba(120,10,10,0) 70%)}`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, expose: 'banner, ui, mobZombie, OPTS, applyLook, saveOpts, isFighter' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 }).catch(async () => { await p.screenshot({ path: '/tmp/hm_fail.png' }); console.log('no #tTT', await p.evaluate(() => document.body.innerText.slice(0, 300)), p.errs); });
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  await p.addStyleTag({ content: CSS });
  await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); const S = ZH.S; S.hour = 21;
    const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away'); const Wd = window.ZHWorld || ZH.Wd, Z = Wd.WALLZONE, x = (Z.x0 + Z.x1) / 2; F.forEach((q, i) => { q.w = { x: x - 4 + (i % 8) * 1.1, y: Z.y0 + 2 + Math.floor(i / 8) }; }); });
  const scene = (k) => p.evaluate((k) => { const S = ZH.S, Wd = window.ZHWorld || ZH.Wd, Z = Wd.WALLZONE, cx = (Z.x0 + Z.x1) / 2, top = Z.y0; S.z.length = 0; document.querySelectorAll('.bl').forEach((e) => e.remove());
    const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const N = { a: 60, b: 60, c: 100, d: 150, e: 100 }[k];
    if (k === 'a') { for (let i = 0; i < N; i++) { const side = i % 4, t = rnd(), d = 2 + rnd() * 9; const pt = side === 0 ? [Z.x0 + t * (Z.x1 - Z.x0), Z.y0 - d] : side === 1 ? [Z.x0 + t * (Z.x1 - Z.x0), Z.y1 + d] : side === 2 ? [Z.x0 - d, Z.y0 + t * (Z.y1 - Z.y0)] : [Z.x1 + d, Z.y0 + t * (Z.y1 - Z.y0)]; const z = ZH.mobZombie(pt); z.w.x = pt[0]; z.w.y = pt[1]; } }
    else { const per = 8, sp = .5; for (let i = 0; i < N; i++) { const r = Math.floor(i / per), c = i % per; const z = ZH.mobZombie([cx, top - 2]); z.w.x = cx + (c - (per - 1) / 2) * sp + (rnd() - .5) * .35; z.w.y = top - 1.2 - r * sp - rnd() * .3; } }
    S.z.forEach((z) => { z.mode = 'walk'; z.stateTicks = 0; });
    const mz = S.z.reduce((m, z) => ({ x: m.x + z.w.x / S.z.length, y: m.y + z.w.y / S.z.length }), { x: 0, y: 0 }); try { ZH.cam.z = k === 'a' ? .68 : .95; if (k === 'a') ZH.centerOn(cx, (Z.y0 + Z.y1) / 2); else ZH.centerOn((mz.x + cx) / 2, (mz.y + top + 1.5) / 2); } catch (e) {} ZH.ui(); return { N, cx, top }; }, k);
  const blood = () => p.evaluate(() => { const S = ZH.S, Wd = window.ZHWorld || ZH.Wd, Z = Wd.WALLZONE, cx = (Z.x0 + Z.x1) / 2, top = Z.y0, VW = innerWidth, VH = innerHeight; let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const a = ZH3D.screenOf(cx, top), b2 = ZH3D.screenOf(cx + 1, top), tile = Math.abs(b2.x - a.x) * VW * 1.2 || 40; let h = '';
    const put = (x, y, r, sm) => { const q = ZH3D.screenOf(x, y), w = r * tile, hh = w * .5; h += `<div class="bl ${sm ? 's' : ''}" style="left:${q.x * VW - w / 2}px;top:${q.y * VH - hh / 2}px;width:${w}px;height:${hh}px;transform:rotate(${(rnd() - .5) * 16}deg)"></div>`; };
    for (let i = 0; i < 34; i++) { const x = cx + (rnd() - .5) * 5, y = top - .2 - rnd() * 2.2; put(x, y, .3 + rnd() * .4); for (let j = 0; j < 4; j++) put(x + (rnd() - .5) * .9, y + (rnd() - .5) * .9, .1 + rnd() * .14, 1); }
    for (let i = 0; i < 8; i++) put(cx + (rnd() - .5) * 4, top + .3 + rnd() * 1.2, .2 + rnd() * .25, 1);
    document.body.insertAdjacentHTML('beforeend', h); });
  const done = [];
  for (const k of want) { const info = await scene(k); await p.waitForTimeout(600); await p.evaluate(() => ZH.step(25)); await p.waitForTimeout(1500);
    if (k === 'e') { await Q.clearCards(p); await p.evaluate(() => { const S = ZH.S, front = S.z.slice().sort((u, v) => v.w.y - u.w.y).slice(0, 22); front.forEach((z) => { z.hp = 0; }); try { ZH.step(2); } catch (e) {} }); await blood(); await p.waitForTimeout(1100); }
    await Q.clearCards(p); await p.evaluate(() => { const n = document.getElementById('nfBox'); if (n) n.innerHTML = ''; }); await p.screenshot({ path: path.join(out, `horde_${k}.png`), timeout: 200000 }); done.push(k); console.log('shot', k, JSON.stringify(info)); }
  const cap = { a: 'A · today: 60, loose, from every side', b: 'B · 60 as one packed column', c: 'C · 100 packed', d: 'D · 150 packed', e: 'E · 100 packed, bodies left at the fence, blood' };
  fs.writeFileSync(path.join(out, 'hm.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:repeat(3,390px);gap:26px 22px;padding:22px">${Object.keys(cap).filter((k) => fs.existsSync(path.join(out, `horde_${k}.png`))).map((k) => `<div><div style="font-size:17px;margin:0 0 8px">${cap[k]}</div><img src="horde_${k}.png" width="390" style="border-radius:18px;display:block"></div>`).join('')}</div>`);
  const s = await Q.page(b, { w: 1258, h: 1830 }); await s.goto(Q.BASE + '/runs/ui_samples/hm.html'); await s.waitForTimeout(800); await s.screenshot({ path: path.join(out, 'horde_sheet.png') }); fs.unlinkSync(path.join(out, 'hm.html'));
  if (p.errs && p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await b.close(); console.log('horde_mock: done', done.join(' ')); })();
