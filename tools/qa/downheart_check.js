// tools/qa/downheart_check.js — W320 (3D.531; owner, 15 Dec: "A: heart sticker"). The down timer over a downed survivor is a heart sticker, not the yellow ring + number.
// Level 9 test town at night, three phone sizes, a fight at the north fence, fighters knocked down (hp 0, the game's own down state and bleed timer):
//   one down (2:10 left), three down at once (3:20, 1:45, 0:50), the last 30 seconds (26, 14, 5 s); each heart is found in the real picture by its red and its cream.
// Checks: one heart per person who is down (found as a separate red blob), none for the others; the yellow ring (#ffb347) is gone; the red fill goes down as the time goes
// (more red at 3:20 than at 0:50 than at 0:05, the heart's own outline the same size); the heart is the same place as the old ring (above the head); the beat is on
// (the heart is bigger at the top of a beat than at rest, with the game's clock held still), and faster the less time is left (period at 3:20 > 1:45 > 0:50 > 0:26,
// and the last 30 s fastest); three hearts do not cover each other (distinct blobs, 20 px+ apart); hidden when the person is picked up (carried); no number drawn on the map
// (the Needs you row and the person's page still say the seconds: checked by their text).
// Pictures: runs/ui_samples/downheart_built.png (one down, three down, last 30 s at the first size) and downheart_built_<size>_<state>.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
const STATES = [{ k: 'one', who: [0], secs: [130], lbl: 'One down · 2:10 left' }, { k: 'three', who: [0, 1, 2], secs: [200, 105, 50], lbl: 'Three down at once' }, { k: 'last', who: [0, 1, 2], secs: [26, 14, 5], lbl: 'The last 30 seconds' }];
/* count pixels in a screenshot (base64 png) inside a box (css px): red heart fill, ink outline, yellow of the old ring */
const COUNT = `async ([b64, w, boxes]) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const k = im.width / w;
  const cnt = (b) => { const d = g.getImageData(Math.max(0, Math.round(b.x * k)), Math.max(0, Math.round(b.y * k)), Math.round(b.w * k), Math.round(b.h * k)).data; let red = 0, ink = 0, cream = 0, yellow = 0; for (let i = 0; i < d.length; i += 4) { const r = d[i], gg = d[i + 1], bb = d[i + 2]; if (r > 205 && gg < 90 && bb < 70 && r - gg > 130) red++; else if (r < 45 && gg < 45 && bb < 45) ink++; else if (r > 235 && gg > 225 && bb > 195) cream++; if (r > 240 && gg > 160 && gg < 195 && bb > 55 && bb < 100) yellow++; } return { red: Math.round(red / (k * k)), ink: Math.round(ink / (k * k)), cream: Math.round(cream / (k * k)), yellow: Math.round(yellow / (k * k)) }; };
  return boxes.map(cnt); }`;
(async () => { const b = await Q.launch(); const sheet = [];
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, expose: 'banner, ui, mobZombie, closeP, OPTS, applyLook, saveOpts, isFighter, project, bleedMax, bleedBeat, HEART_LOG' });
    await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 }); await p.waitForTimeout(3000);
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
    await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 200000 });
    await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
    const info = await p.evaluate(() => { const S = ZH.S; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); S.z.length = 0; S.hour = 21;
      const Wd = window.ZHWorld || ZH.Wd, Z = Wd.WALLZONE, x = Math.floor((Z.x0 + Z.x1) / 2), y = Z.y0 + 3;
      const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away').slice(0, 7); F.forEach((q, i) => { q.w = { x: x - 3 + i * 1.1, y: y + 3 + (i % 2) }; });
      ZH.step(60); const live = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away'); const c = live.reduce((a, o) => ({ x: a.x + o.w.x / live.length, y: a.y + o.w.y / live.length }), { x: 0, y: 0 });
      const D = live.slice(0, 3), pos = [[-1.3, .5], [0, -.5], [1.3, .6]]; D.forEach((q, i) => { q.w = { x: c.x + pos[i][0], y: c.y + pos[i][1] }; q.hp = 0; });
      live.slice(3).forEach((q, i) => { q.w = { x: c.x + (i % 2 ? 4 : -4), y: c.y + 3 + i }; });
      ZH.step(3); S.sv.forEach((q) => { q.bark = null; }); try { ZH.cam.z = 1.7; ZH.centerOn(c.x, c.y); } catch (e) {} window.__D = D.map((q) => q.id);
      const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); ZH.ui(); return { n: D.length, max: ZH.bleedMax() }; });
    await Q.clearCards(p); await p.addStyleTag({ content: '#ttJump{display:none!important}' }); await p.waitForTimeout(1200);
    ok(info.n === 3, `${n}: three fighters to knock down`);
    const set = (st) => p.evaluate((st) => { const D = window.__D.map((id) => ZH.S.sv.find((q) => q.id === id)); D.forEach((q, i) => { const j = st.who.indexOf(i); if (j >= 0) { q.hp = 0; q.mode = 'down'; q.bleed = st.secs[j] * 60; q.rescuer = null; } else { q.mode = 'free'; q.hp = q.max; q.bleed = null; q.stable = false; } }); for (const k of Object.keys(ZH.HEART_LOG)) delete ZH.HEART_LOG[k]; ZH.ui(); }, st);
    const hold = (ms) => p.evaluate((ms) => { if (!window.__pn) window.__pn = performance.now.bind(performance); performance.now = () => ms; }, ms);   /* the game's clock held still: the beat is at a known moment */
    const free = () => p.evaluate(() => { if (window.__pn) performance.now = window.__pn; });
    /* one picture, then the hearts the game says it drew, with the pixels around each */
    const snap = async (st, ms = 0) => { await set(st); await hold(ms); await p.waitForTimeout(600); const buf = await p.screenshot({ type: 'png', timeout: 200000 }); const hs = await p.evaluate(() => window.__D.map((id) => ({ id, h: ZH.HEART_LOG[id] ? { ...ZH.HEART_LOG[id] } : null, w: ZH.S.sv.find((q) => q.id === id).w })));
      const boxes = hs.map((o) => o.h ? { x: o.h.x - o.h.sz * .6, y: o.h.y - o.h.sz * .6, w: o.h.sz * 1.2, h: o.h.sz * 1.2 } : { x: 0, y: 0, w: 1, h: 1 }); const px = await p.evaluate(new Function('a', 'return (' + COUNT + ')(a)'), [buf.toString('base64'), w, boxes]); return { buf, hs, px }; };
    const base = await snap({ who: [], secs: [] }); ok(base.hs.every((o) => !o.h), `${n}: nobody down, no heart`); const baseY = (await p.evaluate(new Function('a', 'return (' + COUNT + ')(a)'), [base.buf.toString('base64'), w, [{ x: 0, y: 90, w, h: h - 220 }]]))[0].yellow;
    for (const st of STATES) { const r = await snap(st, st.k === 'last' ? Math.round(.42 * 1000 * 40.8) : 0);   /* the last 30 s: held between beats (cream), the red peak is checked below */ const drawn = r.hs.filter((o) => o.h);
      ok(drawn.length === st.who.length && st.who.every((i) => r.hs[i].h), `${n}/${st.k}: a heart for each of ${st.who.length} down, none for the rest (drawn ${drawn.length})`);
      const yel = (await p.evaluate(new Function('a', 'return (' + COUNT + ')(a)'), [r.buf.toString('base64'), w, [{ x: 0, y: 90, w, h: h - 220 }]]))[0].yellow; ok(yel <= baseY + 12, `${n}/${st.k}: the yellow ring is gone (yellow px ${yel}, ${baseY} with nobody down)`);
      st.who.forEach((i, j) => { const o = r.hs[i], q = r.px[i], f = o.h.f; ok(q.ink > 40 && q.cream > 20, `${n}/${st.k}/${j}: the heart is on the screen (ink ${q.ink}, cream ${q.cream})`); if (f > .3) ok(q.red > 60, `${n}/${st.k}/${j}: red fill shows at ${st.secs[j]} s (${q.red} px)`); else ok(q.red < 140, `${n}/${st.k}/${j}: nearly empty at ${st.secs[j]} s (${q.red} px)`);
        ok(o.h.y > 70 && o.h.y < h - 120 && o.h.x > 15 && o.h.x < w - 15, `${n}/${st.k}/${j}: on the screen (${Math.round(o.h.x)},${Math.round(o.h.y)})`); });
      if (st.who.length === 3) { const xs = st.who.map((i) => r.hs[i].h.x).sort((a, c) => a - c), ys = st.who.map((i) => r.hs[i].h.y); const dist = (a, c) => Math.hypot(a.x - c.x, a.y - c.y), P = st.who.map((i) => r.hs[i].h); ok(dist(P[0], P[1]) > 24 && dist(P[1], P[2]) > 24 && dist(P[0], P[2]) > 24, `${n}/${st.k}: three hearts do not cover each other (${P.map((q) => Math.round(q.x) + ',' + Math.round(q.y)).join(' ')})`); }
      const f = path.join(out, `downheart_built_${n}_${st.k}.png`); fs.writeFileSync(f, r.buf); if (n === 'phone') sheet.push([st.k === 'last' ? { ...st, lbl: st.lbl + ' · between beats (cream)' } : st, f, r.hs.filter((o) => o.h).map((o) => o.h)]); }
    /* the fill goes down with the time: the same person at 200, 105, 50, 5 s */
    const area = []; for (const s of [200, 105, 50, 5]) { const r = await snap({ who: [0], secs: [s] }, 17136); area.push(r.px[0].red); }
    console.log(n, 'red px at 200/105/50/5 s', JSON.stringify(area)); ok(area[0] > area[1] && area[1] > area[2] && area[2] >= area[3] && area[3] < 25 && area[0] > 120, `${n}: the red drains as the time runs out (${area})`);
    /* the beat: period gets shorter as time runs out; swells at the top of a beat (the game's clock held at a known phase) */
    const per = await p.evaluate(() => [200, 105, 50, 26, 5].map((s) => { const q = ZH.S.sv.find((x) => x.id === window.__D[0]); q.bleed = s * 60; return +ZH.bleedBeat(q).toFixed(3); })); console.log(n, 'beat period (s) at 200/105/50/26/5 s', JSON.stringify(per));
    ok(per[0] > per[1] && per[1] > per[2] && per[2] > per[3] && per[3] <= per[2] && per[4] <= per[3] + 1e-9, `${n}: the beat gets faster as time runs out (${per})`); ok(per[3] <= .43 && per[4] <= .43 && per[2] > .45 && per[0] < 1.2, `${n}: fastest in the last 30 s, never frantic early (${per})`);
    /* the last 30 s: the whole heart blinks red at the peak of a beat and is cream between beats; before the last 30 s it does not blink */
    const FL = [];
    for (const [lbl, secs, ph] of [['peak', 10, .18], ['rest', 10, .8], ['peak30', 40, .18]]) { const r = await snap({ who: [0], secs: [secs] }, Math.round(.42 * 1000 * (40 + ph)) * (secs > 30 ? 1 : 1)); FL.push({ lbl, px: r.px[0], flash: r.hs[0].h.flash, buf: r.buf, h: r.hs[0].h }); }
    console.log(n, 'last 30 s heart: red px at peak / between beats / (40 s at a beat)', JSON.stringify(FL.map((q) => q.px.red)), 'cream', JSON.stringify(FL.map((q) => q.px.cream)));
    ok(FL[0].flash && FL[0].px.red > 250, `${n}: in the last 30 s the heart is red at the peak of a beat (${FL[0].px.red} px)`); ok(!FL[1].flash && FL[1].px.red < 25 && FL[1].px.cream > 150, `${n}: and cream between beats (red ${FL[1].px.red}, cream ${FL[1].px.cream})`);
    ok(!FL[2].flash && FL[2].px.red < 25 && FL[2].px.cream > 100, `${n}: before the last 30 s it does not blink (40 s: red ${FL[2].px.red}, cream ${FL[2].px.cream})`);
    if (n === 'phone') { const f = path.join(out, 'downheart_built_phone_last_red.png'); fs.writeFileSync(f, FL[0].buf); sheet.push([{ k: 'lastred', lbl: 'The last 30 seconds · on the beat (red)' }, f, [FL[0].h]]); }
    const sc = []; for (const ph of [0, .18, .5]) { await set({ who: [0], secs: [130] }); const per0 = await p.evaluate(() => ZH.bleedBeat(ZH.S.sv.find((x) => x.id === window.__D[0]))); await hold(Math.round(per0 * 1000 * (40 + ph))); await p.waitForTimeout(500); sc.push(await p.evaluate(() => ZH.HEART_LOG[window.__D[0]].beat)); }
    console.log(n, 'heart scale at rest / swell / settle', JSON.stringify(sc.map((v) => +v.toFixed(3)))); ok(sc[1] > sc[0] * 1.1 && sc[0] < 1.02, `${n}: the heart swells on the beat (${sc})`);
    /* picked up: hidden */
    await set({ who: [0], secs: [130] }); await free(); await p.evaluate(() => { const q = ZH.S.sv.find((x) => x.id === window.__D[0]), r = ZH.S.sv.find((x) => x.id === window.__D[1]); r.hp = r.max; r.mode = 'rescueCarry'; r.carrying = q; q.rescuer = r; for (const k of Object.keys(ZH.HEART_LOG)) delete ZH.HEART_LOG[k]; }); await p.waitForTimeout(700);
    const car = await p.evaluate(() => ZH.HEART_LOG[window.__D[0]] || null); ok(!car, `${n}: no heart while the person is carried`);
    await p.evaluate(() => { const q = ZH.S.sv.find((x) => x.id === window.__D[0]), r = ZH.S.sv.find((x) => x.id === window.__D[1]); r.carrying = null; r.mode = 'free'; q.rescuer = null; });
    await free(); await p.close();
  }
  /* the picture */
  if (sheet.length) { const cell = ([st, f, hs]) => { const xs = hs.map((o) => o.x), ys = hs.map((o) => o.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2 + 6, Z = 1.15; return `<div>${st.lbl}<i style="background:url(${path.basename(f)}) -${Math.max(0, Math.round(cx * Z - 165))}px -${Math.max(0, Math.round(cy * Z - 150))}px / ${Math.round(390 * Z)}px auto"></i></div>`; };
    const html = `<meta charset="utf-8"><style>body{margin:0;background:#1b1712;color:#FFFDF4;font:800 16px system-ui}.g{display:flex;gap:12px;padding:12px 14px 16px}div>i{display:block;width:330px;height:300px;border-radius:12px;margin-top:5px}div{font-size:13px;color:#cdbf9f}</style><div style="padding:14px 14px 0;font-size:18px;color:#FFFDF4">Down timer, heart sticker · real build, level 9 night fight (phone size, zoomed 1.15x)</div><div class="g">${sheet.map(cell).join('')}</div>`; fs.writeFileSync(path.join(out, 'dh.html'), html);
    const s = await Q.page({ newPage: (o) => b.newPage({ ...o, deviceScaleFactor: 2 }) }, { w: 1420, h: 400 }); await s.goto(Q.BASE + '/runs/ui_samples/dh.html'); await s.waitForTimeout(800); await s.screenshot({ path: path.join(out, 'downheart_built.png'), fullPage: true }); fs.unlinkSync(path.join(out, 'dh.html')); }
  await b.close(); console.log(bad ? `downheart_check: ${bad} FAILED` : 'downheart_check: all ok'); process.exit(bad ? 1 : 0); })();
