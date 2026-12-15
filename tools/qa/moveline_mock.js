// tools/qa/moveline_mock.js — owner, 15 Dec 13:25: "when we take command or in stronghold when we press to walk, these are a bunch of dash line to show where
// they are going. It looks really unpolished." Mockup only, nothing built, no game file touched.
// Real build, phone size 390x844 at 2x. Scene 1: the level 9 test town at night with a horde at the fence, Take command on (the game's own cmdStart / cmdTap),
// a fighter ordered across the yard, two at once, and an attack order on a zombie. Scene 2: a real stronghold map (clinic) with a two-person squad told to walk.
// Row "today" is what the game draws (dashed lime / blue line, lime ellipse). Rows A-D are drawn over the picture with the game's own line switched off for the frame:
// A destination marker + team tag, B trail of dots, C boot prints, D one soft curved line with an arrow ring. Each ground mark is drawn in world tiles through the
// camera's own ground matrix, so it lies flat on the ground like the game's rings. Animated ones are shown at 0.15 s, 0.55 s and 0.95 s of their 1 s life.
// Pictures runs/ui_samples/moveline_<row>_<state>.png, sheet runs/ui_samples/moveline_mock.png.
const Q = require('./lib'); const SQ = require('./sh_lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const INK = '#161616', RED = '#E0482F', TEAM = ['#7cc8ff', '#f7b267'];
/* overlay SVG: ground items are drawn in world tiles under a matrix, strokes keep a fixed pixel width */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const st3 = (col, w) => `fill="none" stroke="${col}" stroke-width="${w}" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"`;
const ring = (x, y, r, col, a, sc = 1, fillA = .16) => `<g opacity="${a}"><ellipse cx="${x}" cy="${y}" rx="${r * sc}" ry="${r * sc}" fill="${col}" fill-opacity="${fillA}" stroke="none"/><ellipse cx="${x}" cy="${y}" rx="${r * sc}" ry="${r * sc}" ${st3('#fff', 9.5)}/><ellipse cx="${x}" cy="${y}" rx="${r * sc}" ry="${r * sc}" ${st3(INK, 6.6)}/><ellipse cx="${x}" cy="${y}" rx="${r * sc}" ry="${r * sc}" ${st3(col, 3.4)}/></g>`;
const ticks = (x, y, r, a) => `<g opacity="${a}">` + [0, 90, 180, 270].map((d) => { const c = Math.cos(d * Math.PI / 180), s = Math.sin(d * Math.PI / 180), p = `M${x + c * r * 1.18} ${y + s * r * 1.18}L${x + c * r * 1.55} ${y + s * r * 1.55}`; return `<path d="${p}" ${st3('#fff', 7)}/><path d="${p}" ${st3(INK, 4.4)}/>`; }).join('') + '</g>';
const dot = (x, y, r, col, a) => `<g opacity="${a}"><ellipse cx="${x}" cy="${y}" rx="${r * 1.42}" ry="${r * 1.42}" fill="#fff"/><ellipse cx="${x}" cy="${y}" rx="${r * 1.18}" ry="${r * 1.18}" fill="${INK}"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r}" fill="${col}"/></g>`;
const SOLE = 'M-.055 -.1C-.055 -.17 .055 -.17 .055 -.1C.055 -.04 .04 0 .03 .04L-.03 .04C-.045 0 -.055 -.04 -.055 -.1Z', HEEL = 'M-.032 .075H.032V.13Q0 .15 -.032 .13Z';
const boot = (x, y, ang, col, a) => { const g = (w, c, f) => `<g transform="translate(${x} ${y}) rotate(${ang + 90}) scale(1.7)"><path d="${SOLE}${HEEL}" fill="${f}" stroke="${c}" stroke-width="${w}" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></g>`; return `<g opacity="${a}">${g(6.2, '#fff', '#fff')}${g(3.4, INK, col)}</g>`; };
/* screen-space bits: team tag sticker */
const tag = (x, y, l, col, a) => `<g opacity="${a}"><circle cx="${x}" cy="${y}" r="11.5" fill="#fff"/><circle cx="${x}" cy="${y}" r="9.4" fill="${col}" stroke="${INK}" stroke-width="2.2"/><text x="${x}" y="${y + 4.3}" text-anchor="middle" font-family="Manrope,system-ui,sans-serif" font-weight="800" font-size="12.5" fill="${INK}">${l}</text></g>`;
/* one order: from F to T (world), team index tm, ground matrix M, time t (s), kind 'move'|'atk', option 'A'..'D' */
function order(o, M, scr, t) {
  const { F, T, tm, atk, opt } = o, col = TEAM[tm], dx = T.x - F.x, dy = T.y - F.y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, ang = Math.atan2(dy, dx) * 180 / Math.PI; let g = '', s = '';
  const fade = (ap, life, lag = .25) => clamp(1 - (t - ap - lag) / life);
  const endRing = (a, sc) => atk ? ring(T.x, T.y, .5, RED, a, sc, .2) + ticks(T.x, T.y, .5 * sc, a) : ring(T.x, T.y, .42, col, a, sc);
  const pT = scr(T.x, T.y);
  if (opt === 'A') { const a = t < .65 ? 1 : clamp(1 - (t - .65) / .45), sc = 1 + .55 * clamp(1 - t / .22); g += endRing(a, sc); s += tag(pT.x + 24, pT.y - 14, 'AB'[tm], col, a); }
  if (opt === 'B') { const N = Math.max(6, Math.round(L * 2.2)); for (let i = 0; i < N; i++) { const k = .1 + .9 * (i + 1) / (N + 1), ap = .45 * i / N, a = t < ap ? 0 : clamp(1 - (t - ap - .22) / .5); if (a > 0) g += dot(F.x + dx * k, F.y + dy * k, .055 + .035 * (i / N), col, a); } g += endRing(t < .35 ? clamp(t / .15) : clamp(1 - (t - .65) / .4), 1); }
  if (opt === 'C') { const n = Math.max(5, Math.floor(L / .46)); for (let i = 0; i < n; i++) { const k = (.2 + i * .46) / L; if (k > 1) break; const side = i % 2 ? 1 : -1, ap = .5 * i / n, a = t < ap ? 0 : clamp(1 - (t - ap - .32) / .6); if (a > 0) g += boot(F.x + dx * k - uy * .11 * side, F.y + dy * k + ux * .11 * side, ang, col, a); } g += endRing(t < .4 ? clamp((t - .3) / .1) : clamp(1 - (t - .7) / .35), 1); }
  if (opt === 'D') { const cx = (F.x + T.x) / 2 - uy * L * .24, cy = (F.y + T.y) / 2 + ux * L * .24, d = `M${F.x} ${F.y}Q${cx} ${cy} ${T.x} ${T.y}`, b = clamp(t / .4), a0 = clamp((t - .5) / .5), al = t < .7 ? 1 : clamp(1 - (t - .7) / .4);
    const ex = T.x - cx, ey = T.y - cy, el = Math.hypot(ex, ey), vx = ex / el, vy = ey / el, r = atk ? .5 : .36, tipx = T.x - vx * r, tipy = T.y - vy * r;
    const pts = []; for (let k = 0; k <= 40; k++) { const u = a0 + (Math.max(a0, b) - a0) * k / 40, v = 1 - u; pts.push(`${(v * v * F.x + 2 * v * u * cx + u * u * T.x).toFixed(3)} ${(v * v * F.y + 2 * v * u * cy + u * u * T.y).toFixed(3)}`); }
    const seg = (w, c) => b - a0 > .01 ? `<path d="M${pts.join('L')}" ${st3(c, w)}/>` : '';
    g += `<g opacity="${al}">` + seg(11, '#fff') + seg(8, INK) + seg(5, col) + '</g>';
    const hs = clamp((b - .8) / .2); if (hs > 0) g += `<g opacity="${al}">` + ring(T.x, T.y, r * .86, atk ? RED : col, 1, 1, atk ? .2 : .14) + `<path d="M${tipx - vx * .14 - vy * .2} ${tipy - vy * .14 + vx * .2}L${tipx + vx * .1} ${tipy + vy * .1}L${tipx - vx * .14 + vy * .2} ${tipy - vy * .14 - vx * .2}Z" fill="${atk ? RED : col}" stroke="${INK}" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></g>`;
    if (atk) g += ticks(T.x, T.y, r * .86, al * hs); }
  return [g, s];
}
const overlay = (M, orders, t, scr) => { let g = '', s = ''; for (const o of orders) { const [a, b] = order(o, M, scr, t); g += a; s += b; } return `<svg class="ml" style="position:fixed;left:0;top:0;width:390px;height:844px;z-index:9990;pointer-events:none" viewBox="0 0 390 844"><g transform="matrix(${M.join(' ')})">${g}</g>${s}</svg>`; };
const crop = (pts) => { const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, W = 340, H = 270; return { x: Math.max(0, Math.min(390 - W, cx - W / 2)), y: Math.max(0, Math.min(550 - H, cy - H / 2)), width: W, height: H }; };
const ROWS = [['today', 'Today: dashed lime line (town), dashed blue line (stronghold)'], ['A', 'A · Destination marker only: ring + team tag, pops and fades, no line'], ['B', 'B · Short trail of dots, fighter to target, gone in 1 s'], ['C', 'C · Sticker boot prints appear one by one to the target'], ['D', 'D · One soft curved line, arrow ring at the end, fades']];
const FR = [['f1', 'One fighter · 0.15 s', .15], ['f2', 'One fighter · 0.55 s', .55], ['f3', 'One fighter · 0.95 s', .95], ['two', 'Two ordered at once (A and B)', .55], ['atk', 'Attack order on a zombie', .55], ['sh', 'Stronghold squad, tap to walk', .55]];
(async () => { const b = await Q.launch(); const b2 = { newPage: (o) => b.newPage({ ...o, deviceScaleFactor: 2 }) };
  let p; if (!process.env.SKIP_TOWN) {
  p = await Q.page(b2, { w: 390, h: 844, expose: 'banner, ui, mobZombie, closeP, OPTS, applyLook, saveOpts, isFighter, cmdStart, cmdTap, cmdState' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 200000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  const info = await p.evaluate(() => { const S = ZH.S; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); S.z.length = 0; S.hour = 21;
    const Wd = window.ZHWorld || ZH.Wd, Z = Wd.WALLZONE, x = Math.floor((Z.x0 + Z.x1) / 2), y = Z.y0 + 3;
    for (let i = 0; i < 12; i++) ZH.mobZombie([x - 3 + (i % 6), y - 1 + Math.floor(i / 6)]);
    const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away').slice(0, 7); F.forEach((q, i) => { q.w = { x: x - 3 + i * 1.1, y: y + 3 + (i % 2) }; });
    ZH.step(240); return { x, y }; });
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); });
  /* the scene: two fighters in the yard, zombies beyond; camera on the middle of it */
  const sc = await p.evaluate(() => { const S = ZH.S, live = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away'); const c = live.reduce((a, o) => ({ x: a.x + o.w.x / live.length, y: a.y + o.w.y / live.length }), { x: 0, y: 0 }); c.x -= 3; c.y -= 3;
    live.forEach((q, i) => { q.w = { x: c.x + [-5, -4, 4.5, 5.2, -4.4, 3.8, 0][i], y: c.y + [3.8, 3.8, 4.2, 4.4, 5.8, 5.4, 6.2][i] }; });
    S.z.filter((z) => z.hp > 0).forEach((z, i) => { z.w = { x: c.x + 1.5 + (i % 4) * 1.1, y: c.y - 3.4 - Math.floor(i / 4) * 1.2 }; });
    ZH.step(2); S.sv.forEach((q) => { q.bark = null; }); const started = ZH.cmdStart(); const L = S.sv.filter((q) => q.cmd && q.hp > 0), a = L.find((q) => q.cmd.tm === 0), b = L.find((q) => q.cmd.tm === 1); a.w = { x: c.x - 1.6, y: c.y + 1.4 }; b.w = { x: c.x + .6, y: c.y + 2.4 };
    const zs = S.z.filter((z) => z.hp > 0); zs[0].w = { x: a.w.x + 3.2, y: a.w.y - 1.6 }; zs.slice(1).forEach((z, i) => { z.w = { x: c.x + 3 + (i % 4) * 1.2, y: c.y - 4 - Math.floor(i / 4) * 1.2 }; }); window.__z0 = zs[0];
    ZH.cam.z = 1.5; ZH.centerOn(a.w.x + 1.6, a.w.y - .6); ZH.ui(); return { c, started }; });
  console.log('scene', JSON.stringify(sc)); await Q.clearCards(p); await p.waitForTimeout(1500);
  await p.addStyleTag({ content: '#ttJump{display:none!important}.ml text{font-family:Manrope,system-ui,sans-serif}' });
  await p.evaluate(() => { for (const e of document.querySelectorAll('button')) if (/🧪/.test(e.textContent)) e.style.setProperty('display', 'none', 'important'); });
  const geo = () => p.evaluate(() => { const S = ZH.S, keep = S.sh; S.sh = { view: true }; const P = (x, y, h = 0) => ZH3D.shProject(x, y, h), c = ZH.S.sv.find((q) => q.cmd), c0 = P(c.w.x, c.w.y), ex = P(c.w.x + 1, c.w.y), ey = P(c.w.x, c.w.y + 1); S.sh = keep;
    return { o: c0, ex: { x: ex.x - c0.x, y: ex.y - c0.y }, ey: { x: ey.x - c0.x, y: ey.y - c0.y }, w0: { x: c.w.x, y: c.w.y } }; });
  const G = await geo(); const M = [G.ex.x, G.ex.y, G.ey.x, G.ey.y, G.o.x - G.ex.x * G.w0.x - G.ey.x * G.w0.y, G.o.y - G.ex.y * G.w0.x - G.ey.y * G.w0.y];
  const scr = (x, y) => ({ x: M[0] * x + M[2] * y + M[4], y: M[1] * x + M[3] * y + M[5] }); console.log('M', JSON.stringify(M));
  const toWorldTap = (x, y, h = 0) => p.evaluate(([x, y, h]) => { const keep = ZH.S.sh; ZH.S.sh = { view: true }; const r = ZH3D.shProject(x, y, h); ZH.S.sh = keep; return r; }, [x, y, h]);
  const add = (h) => p.evaluate((h) => { document.querySelectorAll('.ml').forEach((e) => e.remove()); if (h) document.body.insertAdjacentHTML('beforeend', h); }, h);
  /* who is who: fighter ids by team */
  const ids = await p.evaluate(() => { const L = ZH.S.sv.filter((q) => q.cmd && q.hp > 0); return { a: L.find((q) => q.cmd.tm === 0), b: L.find((q) => q.cmd.tm === 1) } && { a: L.find((q) => q.cmd.tm === 0).id, b: L.find((q) => q.cmd.tm === 1).id }; });
  const fpos = (id) => p.evaluate((id) => { const q = ZH.S.sv.find((x) => x.id === id); return { x: q.w.x, y: q.w.y }; }, id);
  const FA = await fpos(ids.a), FB = await fpos(ids.b); console.log('fighters', JSON.stringify([FA, FB]));
  const saveOrders = () => p.evaluate(() => { window.__sv = ZH.S.sv.filter((q) => q.cmd).map((q) => ({ q, m: q.cmd.moveTo, o: q.cmd.order })); window.__mk = ZH.cmdState().mark; });
  const hide = () => p.evaluate(() => { for (const e of window.__sv) { e.q.cmd.moveTo = null; e.q.cmd.order = null; } ZH.cmdState().mark = null; });
  const show = () => p.evaluate(() => { for (const e of window.__sv) { e.q.cmd.moveTo = e.m; e.q.cmd.order = e.o; } ZH.cmdState().mark = window.__mk; });
  const clearOrders = () => p.evaluate(() => { for (const q of ZH.S.sv) if (q.cmd) { q.cmd.moveTo = null; q.cmd.order = null; } ZH.cmdState().mark = null; });
  const sel = (idl) => p.evaluate((idl) => { ZH.cmdState().sel = idl; }, idl);
  const Tp = { x: FA.x + 2.7, y: FA.y - 1.0 };
  const shots = {}; 
  async function scene(key, ids2, tapAt, atk) {
    await clearOrders(); await sel(ids2); await p.waitForTimeout(300);
    const info2 = await p.evaluate(([x, y, h, atk]) => { const keep = ZH.S.sh; ZH.S.sh = { view: true }; let pt, z0 = null;
      if (atk) { const q0 = ZH.S.sv.find((q) => q.cmd), z0 = window.__z0; pt = ZH3D.shProject(z0.w.x, z0.w.y, .6); } else pt = ZH3D.shProject(x, y, 0);
      ZH.S.sh = keep; ZH.cmdTap(pt.x, pt.y); return { z: z0 ? { x: z0.w.x, y: z0.w.y } : null }; }, [tapAt.x, tapAt.y, 0, !!atk]);
    await saveOrders(); const ords = await p.evaluate(() => ZH.S.sv.filter((q) => q.cmd && (q.cmd.moveTo || q.cmd.order)).map((q) => ({ id: q.id, tm: q.cmd.tm, F: { x: q.w.x, y: q.w.y }, T: q.cmd.moveTo ? { x: q.cmd.moveTo.x, y: q.cmd.moveTo.y } : q.cmd.order ? { x: q.cmd.order.w.x, y: q.cmd.order.w.y } : null, atk: !!q.cmd.order }))); console.log(key, JSON.stringify(ords)); return ords; }
  const takeShots = async (ords, rows, frames, tag2) => {
    for (const [rk] of rows) for (const [fk, , t] of frames) {
      if (rk === 'today') { await show(); await add(''); } else { await hide(); await add(overlay(M, ords.map((o) => ({ ...o, opt: rk })), t, scr)); }
      await p.waitForTimeout(450); const pts = ords.flatMap((o) => [scr(o.F.x, o.F.y), scr(o.T.x, o.T.y)]); const f = path.join(out, `moveline_${rk}_${fk}.png`); await p.screenshot({ path: f, clip: crop(pts) }); }
    await show(); await add(''); };
  /* 1 one fighter across the yard (frames) */
  let o1 = await scene('one', [ids.a], Tp, false); await takeShots(o1, ROWS, FR.slice(0, 3), 'f');
  /* 2 two at once */
  let o2 = await scene('two', [ids.a, ids.b], { x: FA.x + 3.1, y: FA.y - .9 }, false); await takeShots(o2, ROWS, FR.slice(3, 4));
  /* 3 attack */
  let o3 = await scene('atk', [ids.a, ids.b], { x: 0, y: 0 }, true); await takeShots(o3, ROWS, FR.slice(4, 5));
  await clearOrders(); await add('');
  }
  /* the stronghold: a second page */
  const q = await Q.page(b2, { w: 390, h: 844, expose: 'shMoveTo, shCall' }); await Q.newGame(q); await Q.clearCards(q);
  const r = await SQ.practice(q, 'clinic', 9, 2, true, { auto: false }); if (!r.ok) { console.log('stronghold failed', r.why); process.exit(1); } await q.waitForTimeout(1000); await Q.clearCards(q);
  await q.addStyleTag({ content: '.ml text{font-family:Manrope,system-ui,sans-serif}' });
  await q.evaluate(() => { const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); });
  const sh = await q.evaluate(() => { const H = ZH.S.sh; H.view = true; H.rev = Object.fromEntries(Object.keys(H.plan.rooms).map((k) => [k, 1])); for (const z of H.zs) z.hid = false; const u = H.units; H.cx = u[0].w.x + 2.5; H.cy = u[0].w.y - 1.5; H.cz = 2.0; H.free = true; ZH.shCall('team:0'); return { n: u.length, w: u.map((x) => ({ x: x.w.x, y: x.w.y })), sel: H.sel.length }; });
  console.log('sh', JSON.stringify(sh)); await q.waitForTimeout(2500);
  const gs = await q.evaluate(() => { const H = ZH.S.sh, u = H.units[0], P = (x, y) => ZH3D.shProject(x, y, 0), c = P(u.w.x, u.w.y), a = P(u.w.x + 1, u.w.y), d = P(u.w.x, u.w.y + 1); return { o: c, ex: { x: a.x - c.x, y: a.y - c.y }, ey: { x: d.x - c.x, y: d.y - c.y }, w0: { x: u.w.x, y: u.w.y } }; });
  const M2 = [gs.ex.x, gs.ex.y, gs.ey.x, gs.ey.y, gs.o.x - gs.ex.x * gs.w0.x - gs.ey.x * gs.w0.y, gs.o.y - gs.ex.y * gs.w0.x - gs.ey.y * gs.w0.y], scr2 = (x, y) => ({ x: M2[0] * x + M2[2] * y + M2[4], y: M2[1] * x + M2[3] * y + M2[5] }); console.log('M2', JSON.stringify(M2));
  const ord2 = await q.evaluate(() => { const H = ZH.S.sh, u = H.units; const at = { x: u[0].w.x + 3.4, y: u[0].w.y - 2.2 }; ZH.shMoveTo(at); return u.filter((x) => x.moveTo).map((x, i) => ({ id: x.id, tm: 0, F: { x: x.w.x, y: x.w.y }, T: { x: x.moveTo.x, y: x.moveTo.y } })); });
  console.log('sh orders', JSON.stringify(ord2));
  const addq = (h) => q.evaluate((h) => { document.querySelectorAll('.ml').forEach((e) => e.remove()); if (h) document.body.insertAdjacentHTML('beforeend', h); }, h);
  const mv = q.evaluate(() => { window.__m = ZH.S.sh.units.map((u) => [u, u.moveTo]); });
  await mv; const pos0 = await q.evaluate(() => ZH.S.sh.units.map((u) => [u.w.x, u.w.y]));
  for (const [rk] of ROWS) { await q.evaluate((rk) => { for (const [u, m] of window.__m) u.moveTo = rk === 'today' ? m : null; }, rk);
    await addq(rk === 'today' ? '' : overlay(M2, ord2.map((o) => ({ ...o, opt: rk })), .55, scr2)); await q.waitForTimeout(450);
    const pts = ord2.flatMap((o) => [scr2(o.F.x, o.F.y), scr2(o.T.x, o.T.y)]); await q.screenshot({ path: path.join(out, `moveline_${rk}_sh.png`), clip: crop(pts) }); }
  console.log('sh drift', JSON.stringify(await q.evaluate(() => ZH.S.sh.units.map((u) => [u.w.x, u.w.y]))), JSON.stringify(pos0));
  /* the sheet */
  const note = '<div style="display:grid;place-items:center;height:270px;border-radius:14px;background:#2a241c;color:#cdbf9f;font-size:14px;padding:18px;text-align:center;margin-top:4px">Always on while the fighter is picked. Same line and ring every frame: no start, no end, no fade.</div>';
  const sheet = `<meta charset="utf-8"><style>@font-face{font-family:Manrope;font-weight:700 800;src:url('../../assets/fonts/Manrope-800.woff2')}body{margin:0;background:#1b1712;color:#FFFDF4;font-family:Manrope,system-ui,sans-serif}.h{padding:18px 22px 4px;font-size:21px;font-weight:800}.h small{display:block;font-size:13px;font-weight:700;color:#cdbf9f;margin-top:3px}.r{padding:8px 22px 14px;border-top:2px solid #3a3226}.r>b{display:block;font-size:17px;margin:6px 0 8px;font-weight:800}.g{display:grid;grid-template-columns:repeat(3,340px);gap:10px 12px}.g div{font-size:12.5px;font-weight:700;color:#cdbf9f}.g img{display:block;width:340px;height:270px;border-radius:14px;margin-top:4px}</style>
<div class="h">Move lines, five ways · real build<small>Phone size (390 wide, shown at 2x). Town: Take command, level 9 night fight. Stronghold: clinic, two-person squad. Dots, prints and curves are drawn flat on the ground through the game's own camera.</small></div>` +
    ROWS.map(([rk, t]) => `<div class="r"><b>${t}</b><div class="g">${FR.map(([fk, lb]) => rk === 'today' && (fk === 'f2' || fk === 'f3') ? (fk === 'f2' ? `<div>${lb.replace(/ · .*/, '')}: no animation${note}</div>` : '<div></div>') : `<div>${lb}<img src="moveline_${rk}_${fk}.png"></div>`).join('')}</div></div>`).join('');
  fs.writeFileSync(path.join(out, 'ml.html'), sheet);
  const s = await Q.page({ newPage: (o) => b.newPage({ ...o, deviceScaleFactor: 2 }) }, { w: 1140, h: 1000 }); await s.goto(Q.BASE + '/runs/ui_samples/ml.html'); await s.waitForTimeout(1500); await s.screenshot({ path: path.join(out, 'moveline_mock.png'), fullPage: true }); fs.unlinkSync(path.join(out, 'ml.html'));
  if (p && p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await b.close(); console.log('moveline_mock: done'); })();
