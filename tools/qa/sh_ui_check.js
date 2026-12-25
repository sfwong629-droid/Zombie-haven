// tools/qa/sh_ui_check.js [PICDIR] — overnight 20 Dec, the screen fixes from the fresh-eyes playtest of the Stronghold test (SHLAB only), on a 390 x 844 phone,
// measured with real bounding boxes, elementFromPoint and what the canvas draws:
// 1. The bar (seven buttons with ⌖ Follow), the selection row (one person with Crit, a pair), the team chips (3 and 4 teams, holding and on a door) and the
//    Squad list: no cut text (scrollWidth <= clientWidth on every button, label and name), every button at least 32 x 32, all inside 390 px.
// 2. The coach sits above the bar: at step 2/4 the Hold button is what a tap there hits; a 4th card explains Hold, the flag and Pause.
// 3. The camera: a team tap keeps a camera the player just panned (real drag, real tap); a picked pair holding a spot is not followed; the followed
//    team sits in the open view between the top pill and the bar at zoom 2.5; with nobody picked it follows the team that is fighting, else the one last ordered.
// 4. The canvas: in a boss fight no team letters or level badges while the dead are close, numbers do not stack on one spot; the boss's name stays below the
//    top pill; the Hold, throw and PAUSED hints sit just above the bar; every usable thing in a lit room shows its icon and a word.
// 5. The test page (?shlab=1): the squad's power beside each "rec. N", the level set to the recommendation, nothing under 32 px, the gloom line names
//    every gloom place, the town's top bar, mission and alerts hidden in a run, the knockout card clear of the alert badge.
// 6. The real game (no ZH_SHLAB): the old bar, row, coach (3 cards), camera offset (+1.8, +1.5), canvas labels and practice page.
// Pictures (phone): PICDIR/ui-*.png. Prints ok: ... or FAIL: ..., exit 1 on a failure.
const Q = require('./sh_lib'); const path = require('path'), fs = require('fs');
const PIC = process.argv[2] || path.join(__dirname, '..', '..', 'runs', 'strongholds', 'ui'); fs.mkdirSync(PIC, { recursive: true });
let bad = 0; const fail = (m) => { console.log('FAIL:', m); bad++; }, ok = (m) => console.log('ok:', m), chk = (c, good, badm) => (c ? ok(good) : fail(badm));
const EXP = 'shPanel, shFlags, shTeamOf, shFx, shFollowOff, prRecLv, prPow, dist, showShPractice';
const hide = (p) => p.evaluate(() => { for (const e of document.querySelectorAll('#eventModal')) e.style.display = 'none'; });
async function start(b, lab, map, lv, n, coached = true) { const p = await Q.open(b, { expose: EXP }); if (lab) await p.addInitScript(() => { window.ZH_SHLAB = true; }); await Q.newGame(p); await p.evaluate((c) => { ZH.S.shCoached = c; ZH.S.introOff = true; }, coached);
  const r = await Q.practice(p, map, lv, n, true, { auto: false }); if (!r.ok) throw new Error('could not start ' + map + ': ' + r.why); await p.waitForTimeout(900); await Q.clearCards(p); await hide(p); await p.evaluate(() => { ZH.S.sh.view = true; ZH.S.sh.cz = 2.5; ZH.shPanel(); }); await p.waitForTimeout(400); return p; }
/* every visible button (and label, name) under sel: cut text, size, right edge */
const measure = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden').map((e) => { const r = e.getBoundingClientRect(), kids = [e, ...e.querySelectorAll('.lb, .nm, u, small, span')];
  return { t: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 30), btn: e.matches('button, [role=button]'), w: Math.round(r.width), h: Math.round(r.height), right: Math.round(r.right), cut: kids.filter((k) => k.offsetParent !== null && k.scrollWidth > k.clientWidth + 1 && getComputedStyle(k).overflow !== 'visible').map((k) => k.innerText.slice(0, 20)) }; }), sel);
const judge = (name, list, { size = true } = {}) => { const cut = list.filter((q) => q.cut.length), sm = size ? list.filter((q) => q.btn && (q.w < 32 || q.h < 32)) : [], out = list.filter((q) => q.right > 390);
  chk(list.length && !cut.length && !sm.length && !out.length, `${name}: ${list.length} items, no cut text, ${size ? 'every button at least 32 x 32, ' : ''}all inside 390 px (${list.filter((q) => q.btn).map((q) => `${q.t || '·'} ${q.w}x${q.h}`).join(', ')})`,
    `${name}: cut ${JSON.stringify(cut)} small ${JSON.stringify(sm)} past the edge ${JSON.stringify(out)}`); };
/* record what the canvas draws (text and where) for a few frames */
const rec = async (p, ms = 700) => { await p.evaluate(() => { const c = document.getElementById('game').getContext('2d'); if (!c.__rec) { const f = c.fillText; c.fillText = function (t, x, y, ...a) { if (window.__rec) { const m = this.getTransform(); window.__rec.push({ t: String(t), x: (m.a * x + m.e) / (window.devicePixelRatio || 1), y: (m.d * y + m.f) / (window.devicePixelRatio || 1) }); } return f.call(this, t, x, y, ...a); }; c.__rec = 1; } window.__rec = []; });
  await p.waitForTimeout(ms); return p.evaluate(() => { const r = window.__rec; window.__rec = null; return r; }); };
const boxes = (p) => p.evaluate(() => { const g = (id) => { const e = document.getElementById(id); if (!e || e.offsetParent === null && getComputedStyle(e).position !== 'fixed') return null; const r = e.getBoundingClientRect(); return r.width ? { top: r.top, bottom: r.bottom } : null; }; const cv = document.getElementById('game').getBoundingClientRect(); return { top: g('shTop'), panel: g('shPanel'), coach: g('shCoach'), cvTop: cv.top }; });
(async () => { const b = await Q.launch();

  /* ---------- 1. bar, rows, chips, list ---------- */
  let p = await start(b, true, 'clinic', 6, 6);
  await p.evaluate(() => { const H = ZH.S.sh; H.free = true; ZH.shCall('team:0'); ZH.shCall('hold'); ZH.shMoveTo(ZH.shWorld(3, 6)); ZH.shCall('team:1'); ZH.shCall('hold'); ZH.shAct({ k: 'd', o: { d: H.doors[0], i: 0, w: ZH.shDoorW(0) } }); ZH.shCall('clear'); ZH.step(200); ZH.shCall('team:2'); H.free = true; ZH.shPanel(); });
  await p.waitForTimeout(500);
  const bar = await measure(p, '#shPanel .shBtns button'); judge('bar (7 buttons with ⌖ Follow)', bar);
  const words = bar.map((q) => q.t.replace(/[^A-Za-z ]/g, '').trim()); chk(['Squad', 'Medkit', 'Bomb', 'Fall back', 'Town', 'Pause', 'Follow'].every((w) => words.includes(w)), `bar: every word whole (${words.join(' / ')})`, `bar: a word missing or cut (${words.join(' / ')})`);
  judge('pair row (Stance, Hold, ✕)', await measure(p, '#shPanel .shSel button, #shPanel .shSel .nm'));
  judge('team chips, 3 teams (A holding, B on a door)', await measure(p, '#shPanel .shT'));
  const tags = await p.evaluate(() => [...document.querySelectorAll('#shPanel .shHoldT')].map((e) => e.textContent)); chk(tags.length === 2, `chips: holding tags "${tags.join('", "')}"`, 'chips: the hold tags are missing ' + tags);
  await Q.shot(p, path.join(PIC, 'ui-bar-and-chips.png'));
  await p.evaluate(() => { const H = ZH.S.sh; H.sel = [H.units[0].id]; H.units[0].crit = 100; H.units[0].hp = Math.round(H.units[0].max * .6); ZH.shPanel(); }); await p.waitForTimeout(300);
  const one = await measure(p, '#shPanel .shSel button, #shPanel .shSel .nm'); judge('one-person row (stance, ability, Crit, 💊, Hold, ✕)', one);
  const nmW = await p.evaluate(() => { const e = document.querySelector('#shPanel .shSel .nm'); return { w: Math.round(e.getBoundingClientRect().width), t: e.innerText.trim() }; }); chk(nmW.w >= 150, `one-person row: the name has ${nmW.w} px ("${nmW.t}")`, 'one-person row: the name is squeezed ' + JSON.stringify(nmW));
  await Q.shot(p, path.join(PIC, 'ui-select-row.png'));
  await p.evaluate(() => { ZH.shCall('clear'); ZH.shCall('list'); }); await p.waitForTimeout(300);
  judge('Squad list', await measure(p, '#shPanel .shList button, #shPanel .shList .nm'));
  const job = await p.evaluate(() => [...document.querySelectorAll('#shPanel .shList .nm small')].map((e) => ({ t: e.textContent, cut: e.scrollWidth > e.clientWidth + 1 || e.parentNode.scrollWidth > e.parentNode.clientWidth + 1 })));
  chk(job.some((j) => j.t === 'Police Officer' && !j.cut) && !job.some((j) => j.cut), 'Squad list: "Police Officer" and every job whole', 'Squad list: a job is cut ' + JSON.stringify(job));
  await Q.shot(p, path.join(PIC, 'ui-squad-list.png')); await p.evaluate(() => ZH.shCall('list'));

  /* ---------- 4. the canvas: hints just above the bar, PAUSED readable ---------- */
  await p.evaluate(() => { ZH.shCall('team:2'); ZH.shCall('hold'); }); let R = await rec(p); let bx = await boxes(p);
  const hy = R.filter((q) => /Tap a spot to hold/.test(q.t)).map((q) => q.y), pTop = bx.panel.top - bx.cvTop, tBot = bx.top.bottom - bx.cvTop;
  chk(hy.length && hy.every((y) => y < pTop - 4 && y > pTop - 40), `hint: "🚩 Tap a spot to hold…" drawn at y ${Math.round(hy[0])}, just above the bar (top ${Math.round(pTop)})`, `hint: the Hold hint is not just above the bar (${hy}, bar top ${pTop})`);
  await p.evaluate(() => { ZH.shCall('pause'); }); await p.waitForTimeout(300); R = await rec(p); const pz = R.find((q) => q.t === 'PAUSED'), hy2 = R.filter((q) => /Tap a spot to hold/.test(q.t)).map((q) => q.y);
  chk(pz && pz.y < pTop - 30 && pz.y > tBot + 20 && hy2.length && pz.y < hy2[0] - 20, `hint: PAUSED at y ${pz && Math.round(pz.y)}, above the hint line, clear of the top pill (${Math.round(tBot)}) and the bar`, 'hint: PAUSED badge placed wrong ' + JSON.stringify(pz) + ' ' + hy2);
  await Q.shot(p, path.join(PIC, 'ui-hints-paused.png'));
  await p.evaluate(() => { ZH.shCall('clear'); ZH.shCall('throw'); }); R = await rec(p); const th = R.find((q) => /Tap where to throw/.test(q.t)); bx = await boxes(p);
  chk(th && th.y > bx.top.bottom - bx.cvTop + 10 && th.y < bx.panel.top - bx.cvTop, `hint: "💣 Tap where to throw" at y ${th && Math.round(th.y)}, in the open view`, 'hint: the throw hint is hidden ' + JSON.stringify(th));
  await p.evaluate(() => { ZH.shCall('throw'); ZH.shCall('pause'); });

  /* ---------- 3. the camera ---------- */
  /* (c) the followed team sits in the open view at zoom 2.5 */
  const cam = await p.evaluate(() => { const H = ZH.S.sh; H.units.forEach((u) => { u.shPost = null; u.shPostDoor = null; u.moveTo = null; }); for (const z of H.zs) if (!z.boss) z.hp = 0; ZH.shCall('team:0'); H.free = false; H.cz = 2.5; return 1; });
  for (let i = 0; i < 6; i++) { await p.evaluate(() => ZH.step(80)); await p.waitForTimeout(120); }
  const fc = await p.evaluate(() => { const H = ZH.S.sh, A = H.units.slice(0, 2), r = document.getElementById('game').getBoundingClientRect(), w = { x: (A[0].w.x + A[1].w.x) / 2, y: (A[0].w.y + A[1].w.y) / 2 }, s = ZH3D.shProject(w.x, w.y, .6), t = document.getElementById('shTop').getBoundingClientRect(), pn = document.getElementById('shPanel').getBoundingClientRect(); return { x: s.x + r.left, y: s.y + r.top, top: t.bottom, panel: pn.top, cz: H.cz }; });
  const mid = (fc.top + fc.panel) / 2; chk(Math.abs(fc.x - 195) < 50 && Math.abs(fc.y - mid) < 70, `camera: at zoom ${fc.cz} the followed pair stands at ${Math.round(fc.x)}, ${Math.round(fc.y)}, the middle of the open view (${Math.round(fc.top)} to ${Math.round(fc.panel)})`, 'camera: the followed pair is off the middle ' + JSON.stringify(fc));
  await Q.shot(p, path.join(PIC, 'ui-camera-follow.png'));
  /* (a) pan with a real drag, then a real tap on team B's chip: the camera stays where the player put it */
  await p.mouse.move(200, 420); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(200 - k * 15, 420 - k * 10); await p.mouse.up(); await p.waitForTimeout(200);
  const c0 = await p.evaluate(() => [ZH.S.sh.cx, ZH.S.sh.cy, ZH.S.sh.free]); const chipB = await p.evaluate(() => { const r = document.querySelector('#shPanel .shT[data-c="team:1"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const hit = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e && e.closest('[data-c]') ? e.closest('[data-c]').dataset.c : (e && e.id); }, [chipB.x, chipB.y]); await p.mouse.click(chipB.x, chipB.y); await p.evaluate(() => ZH.step(200)); await p.waitForTimeout(150);
  const c1 = await p.evaluate(() => [ZH.S.sh.cx, ZH.S.sh.cy, ZH.S.sh.free, ZH.S.sh.sel.length]);
  chk(c0[2] && hit === 'team:1' && c1[2] && c1[3] === 2 && Math.abs(c1[0] - c0[0]) < .01 && Math.abs(c1[1] - c0[1]) < .01, 'camera: after a pan, a real tap on team B picks them and the camera stays put', 'camera: the team tap pulled the camera back ' + JSON.stringify({ c0, c1, hit }));
  /* (b) a picked pair holding a spot is not followed */
  const hb = await p.evaluate(() => { const H = ZH.S.sh; ZH.shCall('clear'); ZH.shCall('team:0'); ZH.shCall('hold'); ZH.shMoveTo(ZH.shWorld(2.5, 5.5)); ZH.step(300); if (!H.sel.length) ZH.shCall('team:0'); H.free = false; const a = [H.cx, H.cy]; ZH.step(300); return { a, b: [H.cx, H.cy], sel: H.sel.length, posted: H.units.slice(0, 2).every((u) => u.shPost) }; });
  chk(hb.posted && hb.sel === 2 && Math.abs(hb.a[0] - hb.b[0]) < .01 && Math.abs(hb.a[1] - hb.b[1]) < .01, 'camera: a picked pair holding a spot is not chased (their flag stays under the finger)', 'camera: it chased a holding pair ' + JSON.stringify(hb));
  /* (d) nobody picked, the squad split: the camera goes to the team that fights, else the one last ordered */
  const fd = await p.evaluate(() => { const H = ZH.S.sh, out = {}; ZH.shCall('clear'); H.units.forEach((u) => { u.shPost = null; u.shPostDoor = null; u.moveTo = null; u.order = null; }); H.free = false; H.lastOrd = null; H.folT = null;
    H.units.forEach((u, i) => { u.w = ZH.shWorld(i < 2 ? 1.5 + i * .5 : 4 + (i % 2) * .5, i < 2 ? 5.5 : i < 4 ? 8 : 6); }); const z = H.zs.find((q) => q.hp <= 0 && !q.boss) || H.zs.find((q) => !q.boss); z.hp = z.max = 99999; z.w = ZH.shWorld(4.4, 8.6); z.mode = 'idle'; z.hid = false; z.room = 'lobby'; z.stuckT = H.t + 1e6; z.atk = 0;
    const mean = (L) => ({ x: L.reduce((a, q) => a + q.w.x, 0) / L.length, y: L.reduce((a, q) => a + q.w.y, 0) / L.length }); for (let k = 0; k < 8; k++) ZH.step(60); const o = H.folOff, B = mean(H.units.slice(2, 4)), A = mean(H.units.slice(0, 2));
    out.fight = +Math.hypot(H.cx - o.x - B.x, H.cy - o.y - B.y).toFixed(2); out.fightA = +Math.hypot(H.cx - o.x - A.x, H.cy - o.y - A.y).toFixed(2); z.hp = 0; H.lastOrd = H.units.slice(4, 6).map((q) => q.id); for (let k = 0; k < 8; k++) ZH.step(60);
    const C = mean(H.units.slice(4, 6)), o2 = H.folOff; out.last = +Math.hypot(H.cx - o2.x - C.x, H.cy - o2.y - C.y).toFixed(2); const all = mean(H.units); out.allD = +Math.hypot(all.x - C.x, all.y - C.y).toFixed(2); return out; });
  chk(fd.fight < .6 && fd.fightA > 1 && fd.last < .6, `camera: nobody picked: it went to team B fighting (${fd.fight} tiles off), then to team C, last ordered (${fd.last} off; the middle of everyone is ${fd.allD} away)`, 'camera: nobody picked, it did not follow the fight or the last order ' + JSON.stringify(fd));
  if (p.errs.length) fail('page errors: ' + p.errs.slice(0, 3)); await p.close();

  /* ---------- 1b. four teams ---------- */
  p = await start(b, true, 'records', 12, 8);
  await p.evaluate(() => { const H = ZH.S.sh; ZH.shCall('team:0'); ZH.shCall('hold'); ZH.shMoveTo(H.units[0].w); ZH.shCall('team:3'); ZH.shPanel(); }); await p.waitForTimeout(400);
  judge('team chips, 4 teams', await measure(p, '#shPanel .shT')); await Q.shot(p, path.join(PIC, 'ui-chips-four-teams.png'));
  /* the boss's name below the top pill, even when the boss stands right under it */
  await p.evaluate(() => { const H = ZH.S.sh, P = H.plan, [x0, y0] = P.rooms[P.bossRoom], z = H.zs.find((q) => q.boss); ZH.shCall('clear'); H.doors.forEach((d) => { if (!d.locked) d.open = true; }); H.rev[P.bossRoom] = 1; H.woke[P.bossRoom] = 1; z.w = ZH.shWorld(x0 + 2, y0 + 1.2); z.mode = 'idle'; if (P.flrs) { H.flr = P.flrs.findIndex((f) => x0 >= f.x - 1 && x0 < f.x + f.w + 1); H.cx = z.w.x; H.cy = z.w.y; } z.stuckT = H.t + 1e6; z.patT = H.t + 1e6; z.atk = 0; H.free = true; H.view = true; });
  for (let k = 0; k < 6; k++) { await p.evaluate(() => { const H = ZH.S.sh, z = H.zs.find((q) => q.boss), r = document.getElementById('game').getBoundingClientRect(), a = ZH3D.shProject(H.cx, H.cy, 0), bx = ZH3D.shProject(H.cx + 1, H.cy, 0), by = ZH3D.shProject(H.cx, H.cy + 1, 0), s = ZH3D.shProject(z.w.x, z.w.y, 0), t = document.getElementById('shTop').getBoundingClientRect().bottom - r.top;
    const dx = 195 - s.x, dy = t + 10 - s.y, m00 = bx.x - a.x, m01 = by.x - a.x, m10 = bx.y - a.y, m11 = by.y - a.y, det = m00 * m11 - m01 * m10; H.cx -= (m11 * dx - m01 * dy) / det; H.cy -= (-m10 * dx + m00 * dy) / det; }); await p.waitForTimeout(150); }
  R = await rec(p); bx = await boxes(p); const tag = R.find((q) => /^☠ /.test(q.t));
  chk(tag && tag.y > bx.top.bottom - bx.cvTop + 6, `boss: "${tag && tag.t}" drawn at y ${tag && Math.round(tag.y)}, below the top pill (${Math.round(bx.top.bottom - bx.cvTop)}) with the boss right under it`, 'boss: the name is under the top pill ' + JSON.stringify(tag) + ' ' + JSON.stringify(bx));
  await Q.shot(p, path.join(PIC, 'ui-boss-name-below-pill.png'));
  if (p.errs.length) fail('page errors: ' + p.errs.slice(0, 3)); await p.close();

  /* ---------- 4. a boss fight: no pile-up ---------- */
  p = await start(b, true, 'clinic', 6, 4);
  const ft = await p.evaluate(() => { const H = ZH.S.sh, P = H.plan, [x0, y0, w, h] = P.rooms[P.bossRoom], z = H.zs.find((q) => q.boss); H.doors.forEach((d) => { if (!d.locked) d.open = true; d.sealed = null; }); H.rev[P.bossRoom] = 1; H.woke[P.bossRoom] = H.t; for (const q of H.zs) if (!q.boss) q.hp = 0;
    z.w = ZH.shWorld(x0 + w / 2, y0 + h / 2); z.mode = 'idle'; z.stuckT = H.t + 1e6; z.patT = H.t + 1e6; z.hp = Math.round(z.max * .7); const sp = [[-.6, .5], [.5, .6], [-.4, -.6], [.6, -.4]]; H.units.forEach((u, i) => { u.w = { x: z.w.x + sp[i][0], y: z.w.y + sp[i][1] }; u.crit = i % 2 ? 100 : 0; u.order = z; });
    for (let i = 0; i < 6; i++) ZH.shFx({ x: z.w.x + .05 * i, y: z.w.y }, '-' + (90 + i), '#ff6e62'); H.cx = z.w.x + .2; H.cy = z.w.y + .2; H.free = true; H.flr = P.flrs ? P.flrs.findIndex((f) => x0 >= f.x - 1 && x0 < f.x + f.w + 1) : 0; return { n: H.units.length }; });
  await p.waitForTimeout(500); R = await rec(p, 400);
  const letters = R.filter((q) => /^[A-D]$/.test(q.t)).length, dmg = R.filter((q) => /^-9[0-5]$/.test(q.t)), ys = dmg.map((q) => Math.round(q.y)), dup = ys.length - new Set(ys).size;
  chk(!letters, 'boss fight: no team letters over a squad in the thick of it', `boss fight: ${letters} team letters still drawn`);
  const frame1 = dmg.filter((q, i) => dmg.findIndex((r) => r.t === q.t) === i); const fy = frame1.map((q) => Math.round(q.y)); chk(frame1.length >= 4 && new Set(fy).size === frame1.length, `boss fight: ${frame1.length} hit numbers on one spot drawn on ${new Set(fy).size} separate lines`, 'boss fight: the hit numbers stack ' + JSON.stringify(frame1));
  await Q.shot(p, path.join(PIC, 'ui-boss-fight-labels.png'));
  /* 5. things you can use show a label in the dark */
  await p.evaluate(() => { ZH.S.sh = null; }); await Q.clearCards(p);
  const r7 = await Q.practice(p, 'lab7', 10, 4, true, { auto: false }); await p.waitForTimeout(700); await Q.clearCards(p); await hide(p);
  await p.evaluate(() => { const H = ZH.S.sh, g = H.things.find((t) => t.k === 'generator'); H.rev = Object.fromEntries(Object.keys(H.plan.rooms).map((k) => [k, 1])); for (const z of H.zs) z.hp = 0; const w = ZH.shWorld(g.x + .5, g.y + .5); H.units.forEach((u, i) => { u.w = { x: w.x + 1.5 + i * .4, y: w.y + 1.2 }; }); { const F = H.plan.flrs; if (F) H.flr = F.findIndex((f) => g.x >= f.x - 1 && g.x < f.x + f.w + 1); } H.cx = w.x + .8; H.cy = w.y + 1; H.cz = 2.3; H.free = true; H.view = true; });
  await p.waitForTimeout(800); R = await rec(p, 400); const tg = [...new Set(R.map((q) => q.t).filter((t) => /Generator|Search|Files|Lever|Locker|Keycard/.test(t)))];
  chk(tg.includes('⚡ Generator'), `things: labels in the lab: ${tg.join(', ')}`, 'things: no label on the generator ' + JSON.stringify(tg));
  await Q.shot(p, path.join(PIC, 'ui-thing-labels.png'));
  if (p.errs.length) fail('page errors: ' + p.errs.slice(0, 3)); await p.close();

  /* ---------- 2. the coach ---------- */
  p = await start(b, true, 'clinic', 6, 4, false);
  await p.evaluate(() => { ZH.shCall('team:0'); }); await p.waitForTimeout(400);
  const co = await p.evaluate(() => { const c = document.getElementById('shCoach'), hb = document.querySelector('#shPanel [data-c="hold"]'), r = hb.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), cr = c.getBoundingClientRect(), pr = document.getElementById('shPanel').getBoundingClientRect();
    const row = [...document.querySelectorAll('#shPanel .shSel button')].every((q) => { const b2 = q.getBoundingClientRect(), t = document.elementFromPoint(b2.left + b2.width / 2, b2.top + b2.height / 2); return t && t.closest('button') === q; }); return { n: c.querySelector('.n').textContent, hit: e && e.closest('[data-c]') && e.closest('[data-c]').dataset.c, row, cb: cr.bottom, pt: pr.top }; });
  chk(co.n === '2/4' && co.hit === 'hold' && co.row && co.cb <= co.pt, `coach: card ${co.n} sits above the bar (ends ${Math.round(co.cb)}, bar from ${Math.round(co.pt)}); a tap on Hold hits Hold, and every button of the row is reachable`, 'coach: covers the row ' + JSON.stringify(co));
  await Q.shot(p, path.join(PIC, 'ui-coach-above-row.png'));
  await p.evaluate(() => { ZH.S.sh.coachAct = true; ZH.shPanel(); }); await p.waitForTimeout(200); const nx = await p.evaluate(() => { const q = document.querySelector('#shCoach button[data-next]'); if (!q) return null; const r = q.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, n: document.querySelector('#shCoach .n').textContent }; });
  if (nx) await p.mouse.click(nx.x, nx.y); await p.waitForTimeout(300); const c4 = await p.evaluate(() => { const c = document.getElementById('shCoach'); return c ? { n: c.querySelector('.n').textContent, t: c.querySelector('.t').textContent, h: c.querySelector('.t').innerHTML, coached: !!ZH.S.shCoached } : null; });
  chk(nx && nx.n === '3/4' && c4 && c4.n === '4/4' && /Hold, then tap a spot or a door\. Drag from the flag to aim\. .{0,3}to stop and plan\./.test(c4.t) && /⏸|svg/.test(c4.h) && !c4.coached, `coach: Next on 3/4 opens 4/4: "${c4 && c4.t}"`, 'coach: no 4th card ' + JSON.stringify({ nx, c4 }));
  await Q.shot(p, path.join(PIC, 'ui-coach-step4.png'));
  const gi = await p.evaluate(() => { const q = document.querySelector('#shCoach button'); const r = q.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); await p.mouse.click(gi.x, gi.y); await p.waitForTimeout(200);
  chk(await p.evaluate(() => !!ZH.S.shCoached && !document.getElementById('shCoach')), 'coach: Got it closes it', 'coach: Got it did not close it');
  await p.close();

  /* ---------- 5. the test page ---------- */
  p = await Q.open(b, { w: 390, h: 844 }); await p.goto(Q.HOST + '/index.html?shlab=1'); await p.waitForFunction(() => window.ZH && document.getElementById('prGo'), null, { timeout: 60000 }); await p.waitForTimeout(4000);
  const pg = await p.evaluate(() => { const P = window.ZH && ZH.S && null; const ib = document.getElementById('ib'); return { txt: ib.innerText, small: [...ib.querySelectorAll('button, [role=button]')].filter((e) => e.offsetParent !== null).map((e) => { const r = e.getBoundingClientRect(); return [e.innerText.slice(0, 14).replace(/\n/g, ' '), Math.round(r.width), Math.round(r.height)]; }).filter((q) => q[1] < 32 || q[2] < 32), lv: (ib.querySelector('[data-pl].on') || {}).textContent }; });
  chk((pg.txt.match(/rec\. \d+ · squad \d+/g) || []).length >= 2, 'test page: the squad\'s power beside each recommendation ("' + (pg.txt.match(/rec\. \d+ · squad \d+/) || [''])[0] + '")', 'test page: no squad power by the recommendation');
  chk(/Blackgate Prison/.test(pg.txt.split('Map')[0]) && /Records Office/.test(pg.txt.split('Map')[0]) && /Lab 7/.test(pg.txt.split('Map')[0]) && !/so far/.test(pg.txt), 'test page: the gloom line names the Clinic, the Prison, Lab 7 and the Records Office', 'test page: the gloom line ' + pg.txt.slice(0, 300));
  chk(!pg.small.length, 'test page: no button under 32 x 32', 'test page: small buttons ' + JSON.stringify(pg.small));
  await Q.shot(p, path.join(PIC, 'ui-test-page.png'));
  const lvs = await p.evaluate(async () => { const out = { clinic: (document.querySelector('[data-pl].on') || {}).textContent }; document.querySelector('[data-pm="records"]').click(); await new Promise((r) => setTimeout(r, 200)); out.records = (document.querySelector('[data-pl].on') || {}).textContent; out.recTxt = ([...document.querySelectorAll('[data-pm="records"] small')][0] || {}).textContent; document.querySelector('[data-pm="clinic"]').click(); await new Promise((r) => setTimeout(r, 200)); return out; });
  chk(lvs.clinic && lvs.records && lvs.clinic !== lvs.records && /squad/.test(lvs.recTxt || ''), `test page: the level follows the place's recommendation (Clinic ${lvs.clinic}, Records Office ${lvs.records}: "${lvs.recTxt}")`, 'test page: level not set from the recommendation ' + JSON.stringify(lvs));
  await p.evaluate(() => { ZH.S.shCoached = true; document.getElementById('prGo').click(); }); await p.waitForTimeout(3500);
  const hud = await p.evaluate(() => ({ vis: ['plaque', 'quest', 'gauge', 'alerts'].filter((id) => { const e = document.getElementById(id); return e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; }), say: (document.getElementById('say') || {}).innerText || '', toasts: [...document.querySelectorAll('.toast')].map((e) => e.innerText).join(' | ') }));
  chk(!hud.vis.length && !/Mission/.test(hud.say + hud.toasts), 'test run: the town\'s top bar, mission and alerts are hidden, no mission toast', 'test run: town HUD showing ' + JSON.stringify(hud));
  await Q.shot(p, path.join(PIC, 'ui-test-run-start.png'));
  await p.evaluate(() => { for (const u of ZH.S.sh.units) u.hp = 0; }); await p.waitForTimeout(5500);
  const ko = await p.evaluate(() => { const m = document.querySelector('#eventModal .evBox'), al = [...document.querySelectorAll('#alerts, .alert')].filter((e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0 && e.offsetParent !== null); return { card: m ? m.innerText.slice(0, 40) : '', alerts: al.length }; });
  chk(/KNOCKED OUT/.test(ko.card) && !ko.alerts, 'knockout card: no town alert badge over the top bar', 'knockout card: ' + JSON.stringify(ko));
  await Q.shot(p, path.join(PIC, 'ui-knockout-card.png'));
  if (p.errs.length) fail('page errors (test page): ' + p.errs.slice(0, 3)); await p.close();

  /* ---------- 6. the real game ---------- */
  p = await start(b, false, 'clinic', 6, 4, false);
  const real = await p.evaluate(() => { const H = ZH.S.sh, out = {}; out.cls = document.documentElement.classList.contains('shlab'); out.lab = !!document.querySelector('#shPanel .shLab, #shPanel .shIB'); out.med = (document.querySelector('#shPanel [data-c="med"]') || {}).textContent; out.coach = (document.querySelector('#shCoach .n') || {}).textContent;
    ZH.shCall('team:0'); out.one = !!document.querySelector('#shPanel .shSel.one'); H.free = true; H.panAt = performance.now(); ZH.shCall('clear'); ZH.shCall('team:0'); out.freeAfterTeam = H.free;
    for (const z of H.zs) if (!z.boss) z.hp = 0; H.units.forEach((u) => { u.moveTo = null; }); ZH.step(600); const A = H.units.slice(0, 2), mx = (A[0].w.x + A[1].w.x) / 2, my = (A[0].w.y + A[1].w.y) / 2; out.off = [+(H.cx - mx).toFixed(2), +(H.cy - my).toFixed(2)]; return out; });
  chk(!real.cls && !real.lab && /Medkit/.test(real.med) && real.coach === '1/3' && !real.one && real.freeAfterTeam === false && Math.abs(real.off[0] - 1.8) < .1 && Math.abs(real.off[1] - 1.5) < .1, `real game: the old bar ("${real.med.trim()}"), coach ${real.coach}, a team tap still recentres, the camera offset still ${real.off}`, 'real game changed: ' + JSON.stringify(real));
  await p.evaluate(() => { const H = ZH.S.sh, z = H.zs.find((q) => !q.boss); z.hp = z.max = 9999; z.w = { x: H.units[0].w.x + .5, y: H.units[0].w.y }; z.mode = 'idle'; z.hid = false; z.room = H.plan.startRoom; z.stuckT = H.t + 1e6; z.atk = 0; H.cx = H.units[0].w.x + 1; H.cy = H.units[0].w.y + 1; H.free = true; ZH.shCall('throw'); });
  R = await rec(p, 500); const rl = { letters: R.filter((q) => /^[A-B]$/.test(q.t)).length, th: R.find((q) => /Tap where to throw/.test(q.t)) };
  chk(rl.letters > 0 && rl.th && Math.round(rl.th.y) === 110, `real game: team letters still drawn in a fight (${rl.letters}), the throw hint still at y 110`, 'real game canvas changed ' + JSON.stringify(rl));
  await p.evaluate(() => { ZH.shCall('throw'); ZH.S.sh = null; ZH.shPanel(); }); await p.evaluate(() => ZH.showShPractice && ZH.showShPractice()); await p.waitForTimeout(300);
  const rp = await p.evaluate(() => (document.getElementById('ib') || {}).innerText || ''); chk(!/squad \d/.test(rp) && /rec\. \d+/.test(rp), 'real game: the practice page shows "rec. N" alone', 'real game practice page changed: ' + rp.slice(0, 200));
  if (p.errs.length) fail('page errors (real game): ' + p.errs.slice(0, 3)); await p.close();

  console.log(bad ? `FAIL: ${bad} check(s) failed` : 'ok: Stronghold test screen fixes: bar, rows, chips and list fit 390 px with no cut words and 32 px taps; the coach sits above the row with a 4th card; the camera keeps a pan, leaves a holding pair, centres the followed team and follows the fight; hints sit above the bar, the boss name below the pill, things show labels; the test page shows power and the recommended level; the real game unchanged');
  await b.close(); process.exit(bad ? 1 : 0); })().catch((e) => { console.log('FAIL:', e.stack); process.exit(1); });
