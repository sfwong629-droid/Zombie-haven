// tools/qa/movedots_check.js — W320 (3D.531; owner, 15 Dec: "B: dot trail"). The move lines are a short trail of dots, not dashed lines.
// Town: the level 9 test town at night, a horde at the north fence, Take command on (the game's own cmdStart / cmdTap), three phone sizes:
//   one order (a fighter told to walk): a trail of small dots in the team's colour from the fighter to the target and a ring there, both gone by 1.2 s; the picture at 0.15 / 0.55 / 0.95 s
//   (the game's clock held at those moments); two orders at once (team A blue, team B orange); an attack order puts a RED ring (with its four ticks) on the zombie, not a ground ring;
//   nothing stays while the fighter is picked (no lime mark, no dashed line: the canvas is asked for no dashes once the trail is gone).
// Stronghold: a real clinic map, the two-person squad told to walk (shMoveTo, the tap to walk): the same trail in the squad's colour, gone in about a second, no dashed blue line.
// Pictures: runs/ui_samples/movedots_built.png (one order at 0.15/0.55/0.95 s, two at once, an attack order, a stronghold tap to walk) and movedots_built_<size>_<state>.png.
const Q = require('./lib'); const SQ = require('./sh_lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
const BLUE = [124, 200, 255], ORANGE = [247, 178, 103], RED = [224, 72, 47], LIME = [198, 242, 78], SHBLUE = [159, 216, 255];
/* count pixels near a colour inside a box (css px) of a screenshot (base64 png) */
const COUNT = `async ([b64, w, boxes, cols]) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const k = im.width / w;
  return boxes.map((b) => { const d = g.getImageData(Math.max(0, Math.round(b.x * k)), Math.max(0, Math.round(b.y * k)), Math.max(1, Math.round(b.w * k)), Math.max(1, Math.round(b.h * k))).data; const r = cols.map(() => 0); for (let i = 0; i < d.length; i += 4) cols.forEach((q, j) => { if (Math.abs(d[i] - q[0]) < 14 && Math.abs(d[i + 1] - q[1]) < 14 && Math.abs(d[i + 2] - q[2]) < 14) r[j]++; }); return r.map((v) => Math.round(v / (k * k))); }); }`;
const lum = (p, buf) => p.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4) / 3; }, buf.toString('base64'));
const cnt = (p, buf, w, boxes, cols) => p.evaluate(new Function('a', 'return (' + COUNT + ')(a)'), [buf.toString('base64'), w, boxes, cols]);
const boxOf = (a, b, pad) => ({ x: Math.min(a.x, b.x) - pad, y: Math.min(a.y, b.y) - pad, w: Math.abs(a.x - b.x) + 2 * pad, h: Math.abs(a.y - b.y) + 2 * pad });
(async () => { const b = await Q.launch(); const sheet = {};
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, expose: 'banner, ui, mobZombie, closeP, OPTS, applyLook, saveOpts, isFighter, project, cmdStart, cmdTap, cmdState, cmdEnd, ORD_FX, ordFx' });
    await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 }); await p.waitForTimeout(3000);
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
    await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 200000 });
    await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
    await p.evaluate(() => { const S = ZH.S; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); S.z.length = 0; S.hour = 21;
      const Wd = window.ZHWorld || ZH.Wd, Z = Wd.WALLZONE, x = Math.floor((Z.x0 + Z.x1) / 2), y = Z.y0 + 3; for (let i = 0; i < 12; i++) ZH.mobZombie([x - 3 + (i % 6), y - 1 + Math.floor(i / 6)]);
      const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away').slice(0, 7); F.forEach((q, i) => { q.w = { x: x - 3 + i * 1.1, y: y + 3 + (i % 2) }; }); ZH.step(240); });
    const sc = await p.evaluate(() => { const S = ZH.S, live = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away'); const c = live.reduce((a, o) => ({ x: a.x + o.w.x / live.length, y: a.y + o.w.y / live.length }), { x: 0, y: 0 }); c.x -= 3; c.y -= 3;
      live.forEach((q, i) => { q.w = { x: c.x + [-5, -4, 4.5, 5.2, -4.4, 3.8, 0][i], y: c.y + [3.8, 3.8, 4.2, 4.4, 5.8, 5.4, 6.2][i] }; }); S.z.filter((z) => z.hp > 0).forEach((z, i) => { z.w = { x: c.x + 1.5 + (i % 4) * 1.1, y: c.y - 3.4 - Math.floor(i / 4) * 1.2 }; });
      ZH.step(2); S.sv.forEach((q) => { q.bark = null; }); const started = ZH.cmdStart(); const L = S.sv.filter((q) => q.cmd && q.hp > 0), a = L.find((q) => q.cmd.tm === 0), bb = L.find((q) => q.cmd.tm === 1); a.w = { x: c.x - 1.6, y: c.y + 1.4 }; bb.w = { x: c.x + .6, y: c.y + 2.4 };
      const zs = S.z.filter((z) => z.hp > 0); zs[0].w = { x: a.w.x + 3.2, y: a.w.y - 1.6 }; zs.slice(1).forEach((z, i) => { z.w = { x: c.x + 3 + (i % 4) * 1.2, y: c.y - 4 - Math.floor(i / 4) * 1.2 }; }); window.__z0 = zs[0]; window.__a = a.id; window.__b = bb.id;
      ZH.cam.z = 1.5; ZH.centerOn(a.w.x + 1.6, a.w.y - .6); const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); ZH.ui(); return { started, a: a.id, b: bb.id }; });
    ok(sc.started, `${n}: Take command started`); await Q.clearCards(p); await p.addStyleTag({ content: '#ttJump{display:none!important}' }); await p.evaluate(() => { for (const e of document.querySelectorAll('button')) if (/🧪/.test(e.textContent)) e.style.setProperty('display', 'none', 'important'); }); await p.waitForTimeout(1500);
    /* a spy on the canvas: how often a dashed line is asked for */
    await p.evaluate(() => { window.__dash = 0; const o = CanvasRenderingContext2D.prototype.setLineDash; CanvasRenderingContext2D.prototype.setLineDash = function (a) { if (a && a.length) window.__dash++; return o.call(this, a); }; });
    const hold = (ms) => p.evaluate((ms) => { if (!window.__pn) window.__pn = performance.now.bind(performance); performance.now = () => ms; }, ms);
    const free = () => p.evaluate(() => { if (window.__pn) performance.now = window.__pn; });
    const scr = (x, y) => p.evaluate(([x, y, h]) => { const keep = ZH.S.sh; ZH.S.sh = { view: true }; const r = ZH3D.shProject(x, y, h); ZH.S.sh = keep; return r; }, [x, y, 0]);
    /* give an order: pick, tap the ground (or the zombie); returns the orders the game made */
    const order = async (ids, at, atk) => { await hold(5e6); await p.evaluate((ids) => { for (const q of ZH.S.sv) if (q.cmd) { q.cmd.moveTo = null; q.cmd.order = null; } ZH.cmdState().sel = ids; ZH.ORD_FX.length = 0; }, ids); await p.waitForTimeout(300);
      await p.evaluate(([x, y, atk]) => { const keep = ZH.S.sh; ZH.S.sh = { view: true }; const z0 = window.__z0, pt = atk ? ZH3D.shProject(z0.w.x, z0.w.y, .6) : ZH3D.shProject(x, y, 0); ZH.S.sh = keep; ZH.cmdTap(pt.x, pt.y); }, [at.x, at.y, !!atk]);
      return p.evaluate(() => ZH.ORD_FX.map((o) => ({ ...o }))); };
    const FA = await p.evaluate((id) => { const q = ZH.S.sv.find((x) => x.id === id); return { x: q.w.x, y: q.w.y }; }, sc.a);
    const shotAt = async (fx, ms) => { await hold(fx.t0 + ms); await p.waitForTimeout(700); return p.screenshot({ type: 'png', timeout: 200000 }); };
    const run = async (key, ids, at, atk) => { const fx = await order(ids, at, atk); ok(fx.length === ids.length, `${n}/${key}: one effect per ordered fighter (${fx.length} of ${ids.length})`); if (!fx.length) return null; const t0 = fx[0].t0;
      const A = await scr(fx[0].F.x, fx[0].F.y), B = await scr(fx[0].T.x, fx[0].T.y); const bx = boxOf(A, B, 14); const mid = { x: (A.x + B.x) / 2 - 12, y: (A.y + B.y) / 2 - 12, w: 24, h: 24 };
      const col = (o) => (o.atk ? RED : o.col === '#7cc8ff' ? BLUE : ORANGE); const tc = col(fx[0]);
      const sh = {}; for (const ms of [150, 550, 950, 1500]) sh[ms] = await shotAt({ t0 }, ms);
      const c = {}; for (const ms of [150, 550, 950, 1500]) c[ms] = (await cnt(p, sh[ms], w, [bx, { x: B.x - 40, y: B.y - 30, w: 80, h: 60 }, mid], [tc, LIME, RED]));
      console.log(n, key, 'team-colour px along path+target at .15/.55/.95/1.5 s', JSON.stringify([150, 550, 950, 1500].map((m) => c[m][0][0])), 'ring box', JSON.stringify([150, 550, 950, 1500].map((m) => c[m][1][atk ? 2 : 0])));
      ok(c[550][0][0] > c[1500][0][0] + 25, `${n}/${key}: the trail shows at 0.55 s (${c[550][0][0]} px vs ${c[1500][0][0]} after)`); ok(c[150][0][0] > c[1500][0][0] + 25, `${n}/${key}: the trail starts at once (0.15 s ${c[150][0][0]} px)`);
      ok(c[1500][0][0] <= c[150][0][0] + 8 || c[1500][0][0] < 40, `${n}/${key}: gone by 1.5 s (${c[1500][0][0]} px)`); ok(c[550][1][atk ? 2 : 0] > c[1500][1][atk ? 2 : 0] + 25, `${n}/${key}: the ${atk ? 'red ring on the zombie' : 'ring at the target'} shows (${c[550][1][atk ? 2 : 0]} vs ${c[1500][1][atk ? 2 : 0]})`);
      ok(c[1500][2][1] < 6, `${n}/${key}: no lime line left on the ground between them after the fade (${c[1500][2][1]})`);
      const left = await p.evaluate(() => ZH.ORD_FX.length); ok(left === 0, `${n}/${key}: effects are removed after their second (${left} left at 1.5 s)`);
      const life = (Math.max(...fx.map((o) => 1)) && 1); void life; return { fx, sh, A, B, bx }; };
    await free(); const r1 = await run('one', [sc.a], { x: FA.x + 2.7, y: FA.y - 1.0 }, false);
    if (r1) { ok(r1.fx[0].col === '#7cc8ff' && !r1.fx[0].atk, `${n}/one: team A is blue`); sheet[n + 'f1'] = r1; for (const m of [150, 550, 950]) fs.writeFileSync(path.join(out, `movedots_built_${n}_f${m}.png`), r1.sh[m]); }
    await free(); const r2 = await run('two', [sc.a, sc.b], { x: FA.x + 3.1, y: FA.y - .9 }, false);
    if (r2) { ok(r2.fx.length === 2 && r2.fx[0].col !== r2.fx[1].col, `${n}/two: two orders, two team colours (${r2.fx.map((o) => o.col)})`); fs.writeFileSync(path.join(out, `movedots_built_${n}_two.png`), r2.sh[550]); }
    await free(); const r3 = await run('attack', [sc.a, sc.b], { x: 0, y: 0 }, true);
    if (r3) { ok(r3.fx.every((o) => o.atk), `${n}/attack: an attack order (red ring on the zombie)`); let pick = 550; for (const m of [550, 150, 950]) { if ((await lum(p, r3.sh[m])) > 40) { pick = m; break; } } r3.pick = pick; fs.writeFileSync(path.join(out, `movedots_built_${n}_atk.png`), r3.sh[pick]); }
    /* nothing permanent while a fighter stays picked, and no dashed line asked of the canvas once the trail is gone */
    await free(); await p.evaluate(() => { window.__dash = 0; }); await p.waitForTimeout(1500); const dash = await p.evaluate(() => window.__dash); const sel = await p.evaluate(() => ZH.cmdState().sel.length);
    ok(sel > 0, `${n}: a fighter is still picked`); ok(dash === 0, `${n}: no dashed line drawn while a fighter is picked (${dash} dash calls)`);
    if (n === 'phone') { sheet.town = { r1, r2, r3 }; }
    await p.close();
  }
  /* the stronghold: tap to walk */
  for (const [n, w, h] of sizes) {
    const q = await Q.page(b, { w, h, expose: 'shMoveTo, shCall, ORD_FX' }); await Q.newGame(q); await Q.clearCards(q);
    const r = await SQ.practice(q, 'clinic', 9, 2, true, { auto: false }); if (!r.ok) { console.log('stronghold failed', r.why); bad++; continue; } await q.waitForTimeout(1000); await Q.clearCards(q);
    await q.evaluate(() => { const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); });
    await q.evaluate(() => { const H = ZH.S.sh; H.view = true; H.rev = Object.fromEntries(Object.keys(H.plan.rooms).map((k) => [k, 1])); for (const z of H.zs) z.hid = false; const u = H.units; H.cx = u[0].w.x + 2.5; H.cy = u[0].w.y - 1.5; H.cz = 2.0; H.free = true; ZH.shCall('team:0'); window.__dash = 0; const o = CanvasRenderingContext2D.prototype.setLineDash; CanvasRenderingContext2D.prototype.setLineDash = function (a) { if (a && a.length) window.__dash++; return o.call(this, a); }; }); await q.waitForTimeout(2500);
    await q.evaluate(() => { if (!window.__pn) window.__pn = performance.now.bind(performance); performance.now = () => 5e6; });   /* the game's clock held, so the second of the trail does not run out while the check works */
    const fx = await q.evaluate(() => { ZH.ORD_FX.length = 0; const u = ZH.S.sh.units; ZH.shMoveTo({ x: u[0].w.x + 3.4, y: u[0].w.y - 2.2 }); return ZH.ORD_FX.map((o) => ({ ...o })); });
    ok(fx.length >= 1 && fx.every((o) => o.sh && !o.atk), `${n}/sh: tap to walk makes a trail for each of the squad (${fx.length})`); ok(fx.every((o) => o.col === '#5fb4ff'), `${n}/sh: squad A's colour (${fx.map((o) => o.col)})`);
    if (!fx.length) { await q.close(); continue; }
    const P = (x, y) => q.evaluate(([x, y]) => ZH3D.shProject(x, y, 0), [x, y]); const A = await P(fx[0].F.x, fx[0].F.y), B = await P(fx[0].T.x, fx[0].T.y), bx = boxOf(A, B, 14); const t0 = fx[0].t0;
    const hold = (ms) => q.evaluate((ms) => { if (!window.__pn) window.__pn = performance.now.bind(performance); performance.now = () => ms; }, ms); const shs = {};
    for (const ms of [150, 550, 950, 1500]) { await hold(t0 + ms); await q.waitForTimeout(700); shs[ms] = await q.screenshot({ type: 'png', timeout: 200000 }); }
    const cs = {}; for (const ms of [150, 550, 950, 1500]) cs[ms] = (await cnt(q, shs[ms], w, [bx], [[95, 180, 255], SHBLUE]))[0];
    console.log(n, 'sh trail px (squad blue) .15/.55/.95/1.5 s', JSON.stringify([150, 550, 950, 1500].map((m) => cs[m][0])), 'old dashed colour', JSON.stringify([150, 550, 950, 1500].map((m) => cs[m][1])));
    ok(cs[550][0] > cs[1500][0] + 20, `${n}/sh: the trail shows at 0.55 s (${cs[550][0]} vs ${cs[1500][0]} after)`); ok(cs[1500][1] < 6, `${n}/sh: no dashed line left after the fade (${cs[1500][1]})`); ok(await q.evaluate(() => ZH.ORD_FX.length) === 0, `${n}/sh: effects removed after their second`);
    await q.evaluate(() => { window.__dash = 0; if (window.__pn) performance.now = window.__pn; }); await q.waitForTimeout(1500); const dash = await q.evaluate(() => window.__dash); ok(dash === 0, `${n}/sh: no dashed lines drawn while the squad is picked (${dash})`);
    fs.writeFileSync(path.join(out, `movedots_built_${n}_sh.png`), shs[550]); if (n === 'phone') sheet.sh = { shs, A, B }; await q.close();
  }
  /* the picture: crops from the phone-size shots */
  if (sheet.town && sheet.town.r1) { const { r1, r2, r3 } = sheet.town; const crop = (r, f) => { const cx = (r.A.x + r.B.x) / 2, cy = (r.A.y + r.B.y) / 2, Z = 1.15; return `<i style="background:url(${f}) -${Math.max(0, Math.round(cx * Z - 165))}px -${Math.max(0, Math.round(cy * Z - 140))}px / ${Math.round(390 * Z)}px auto"></i>`; };
    const cells = [['One order · 0.15 s', crop(r1, 'movedots_built_phone_f150.png')], ['One order · 0.55 s', crop(r1, 'movedots_built_phone_f550.png')], ['One order · 0.95 s', crop(r1, 'movedots_built_phone_f950.png')], ['Two at once (A and B)', crop(r2, 'movedots_built_phone_two.png')], ['Attack order on a zombie', crop(r3, 'movedots_built_phone_atk.png')]];
    if (sheet.sh) { const { A, B } = sheet.sh, cx = (A.x + B.x) / 2, cy = (A.y + B.y) / 2, Z = 1.15; cells.push(['Stronghold squad, tap to walk', `<i style="background:url(movedots_built_phone_sh.png) -${Math.max(0, Math.round(cx * Z - 165))}px -${Math.max(0, Math.round(cy * Z - 140))}px / ${Math.round(390 * Z)}px auto"></i>`]); }
    const html = `<meta charset="utf-8"><style>body{margin:0;background:#1b1712;color:#FFFDF4;font:800 18px system-ui}.g{display:grid;grid-template-columns:repeat(3,330px);gap:12px;padding:12px 14px 16px}div>i{display:block;width:330px;height:280px;border-radius:12px;margin-top:5px}div div{font-size:13px;color:#cdbf9f}</style><div style="padding:14px 14px 0">Move lines, dot trail · real build (phone size, zoomed 1.15x)</div><div class="g">${cells.map(([l, c]) => `<div>${l}${c}</div>`).join('')}</div>`; fs.writeFileSync(path.join(out, 'md.html'), html);
    const s = await Q.page({ newPage: (o) => b.newPage({ ...o, deviceScaleFactor: 2 }) }, { w: 1050, h: 700 }); await s.goto(Q.BASE + '/runs/ui_samples/md.html'); await s.waitForTimeout(800); await s.screenshot({ path: path.join(out, 'movedots_built.png'), fullPage: true }); fs.unlinkSync(path.join(out, 'md.html')); }
  await b.close(); console.log(bad ? `movedots_check: ${bad} FAILED` : 'movedots_check: all ok'); process.exit(bad ? 1 : 0); })();
