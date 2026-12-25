// tools/qa/sh_controls_check.js — overnight 20 Dec (owner, 19 Dec: "we should refine the stronghold control for the player a little bit... they may have
// to strategically place survivors, you know, place survivors in certain spots"): the squad controls of the Stronghold test (SHLAB), in the Clinic:
//  1. Hold: a picked pair, 🚩 Hold, a tap on the ground: they stay on that spot for 20 s with the dead coming at them (and fight from it); any other order lets them go.
//  2. Guard: Hold, then a tap on a door: the pair stands either side of the doorway on the near side, facing it; the chip says so.
//  3. Watch: a drag from the pair's flag (real pointer events on the tap layer) aims them: facing changes, a gun reaches 25% further in a ±45° cone, not outside it.
//  4. Pause: the stronghold's clock and the dead stop; an order given while paused runs after Go.
//  5. The real game (no ZH_SHLAB): no Hold, no Pause, no posts.
// Prints ok: ... or FAIL: ... No server needed.
const Q = require('./sh_lib');
const EXP = 'shReachTo, shAimTeam, shFlags, shInCone, shCell, dist';
async function start(b, lab) { const p = await Q.open(b, { expose: EXP }); if (lab) await p.addInitScript(() => { window.ZH_SHLAB = true; }); await Q.newGame(p); await p.evaluate(() => { ZH.S.shCoached = true; });
  const r = await Q.practice(p, 'clinic', 6, 4, true, { auto: false }); if (!r.ok) throw new Error('could not start: ' + r.why); await p.waitForTimeout(800); await Q.clearCards(p); await p.evaluate(() => { for (const e of document.querySelectorAll('#eventModal')) e.style.display = 'none'; ZH.S.sh.view = true; ZH.S.sh.cz = 2.5; }); await p.waitForTimeout(400); return p; }
(async () => { const b = await Q.launch(); const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
  const p = await start(b, true);
  /* 1. Hold */
  const h = await p.evaluate(() => { const H = ZH.S.sh, A = H.units.slice(0, 2), out = {}; ZH.shCall('clear'); document.querySelector('#shPanel .shT[data-c="team:0"]').click(); const hb = document.querySelector('#shPanel [data-c="hold"]'); out.btn = !!hb; if (hb) hb.click(); out.mode = !!H.holdMode;
    const at = ZH.shWorld(3, 6); ZH.shMoveTo(at); out.posts = A.map((u) => !!u.shPost); out.modeAfter = !!H.holdMode; ZH.shCall('clear'); ZH.step(240); out.onSpot = A.map((u) => +ZH.dist(u.w, u.shPost).toFixed(2));
    out.tag = (document.querySelector('#shPanel .shT[data-c="team:0"] .shHoldT') || {}).textContent || '';
    /* the dead come round the corner from the hall: three walkers just past the lobby's east door */
    H.doors[2].open = true; H.rev.hall = 1; H.woke.hall = H.t; const zs = H.zs.filter((z) => z.hp > 0 && !z.boss).slice(0, 3); zs.forEach((z, i) => { z.w = ZH.shWorld(6.5 + i * .6, 6.3 + (i % 2) * .6); z.mode = 'idle'; z.room = 'hall'; z.hp = z.max = 400; z.frozen = false; z.stuckT = 0; z.bed = false; });
    const hp0 = zs.reduce((a, z) => a + z.hp, 0); let far = 0, near = 1e9; for (let k = 0; k < 20; k++) { ZH.step(60); for (const u of A) far = Math.max(far, ZH.dist(u.w, u.shPost)); for (const z of zs) if (z.hp > 0) near = Math.min(near, ZH.dist(z.w, A[0].w)); }
    out.far = +far.toFixed(2); out.near = +near.toFixed(2); out.dealt = hp0 - zs.reduce((a, z) => a + Math.max(0, z.hp), 0); out.still = A.every((u) => !!u.shPost);
    /* any other order lets them go */
    ZH.shCall('team:0'); ZH.shMoveTo(ZH.shWorld(2, 7)); out.released = A.every((u) => !u.shPost && u.moveTo); ZH.shCall('clear'); for (const z of zs) z.hp = 0; ZH.step(200); return out; });
  ok(h.btn && h.mode, `hold: no Hold button once a team is picked, or it did not arm (${JSON.stringify(h)})`); ok(h.posts.every(Boolean) && !h.modeAfter, `hold: the tap did not post the pair (${h.posts})`);
  ok(h.onSpot.every((d) => d < .35), `hold: the pair did not reach its spot (${h.onSpot})`); ok(/🚩 hold/.test(h.tag), `hold: the chip does not say 🚩 hold ("${h.tag}")`);
  ok(h.far < .45 && h.still, `hold: a holder left the spot with the dead about (furthest ${h.far} tiles)`); ok(h.near < 1.6 && h.dealt > 0, `hold: the dead never came, or the holders never hit them (nearest ${h.near}, damage ${h.dealt})`);
  ok(h.released, 'hold: a new order did not let the pair go');
  console.log(`hold: posted, on the spot to ${h.far} tiles over 20 s with the dead about (they came to ${h.near}, took ${h.dealt} damage), chip "${h.tag}", released by a new order`);
  /* 2. Guard a door: team B, the lobby's east door (door 2 of the hospital's plan, to the desk: a way through running east-west) */
  const g = await p.evaluate(() => { const H = ZH.S.sh, B = H.units.slice(2, 4), out = {}; for (const z of H.zs) if ((z.mode !== 'sleep' || H.plan.rooms[z.room][0] < 30) && !z.boss) z.hp = 0;   /* overnight 20 Dec (play fixes): the Hold test's fight is over first; with the way in's dead moved on (Stronghold test) the woken hall reached the guards round the back */ H.doors[2].open = false; ZH.shCall('team:1'); ZH.shCall('hold'); ZH.shAct({ k: 'd', o: { d: H.doors[2], i: 2, w: ZH.shDoorW(2) } }); out.door = B.map((u) => u.shPostDoor); out.open = H.doors[2].open; ZH.shCall('clear'); ZH.step(400);
    const dc = ZH.shDoorW(2); out.dist = B.map((u) => +ZH.dist(u.w, dc).toFixed(2)); out.side = B.map((u) => u.w.x < dc.x); out.spread = +Math.abs(B[0].w.y - B[1].w.y).toFixed(2); out.onSpot = B.map((u) => +ZH.dist(u.w, u.shPost).toFixed(2));
    out.face = B.map((u) => { const f = u.faceW; return f ? +Math.cos(Math.atan2(f.y - u.w.y, f.x - u.w.x) - Math.atan2(dc.y - u.w.y, dc.x - u.w.x)).toFixed(2) : -2; }); out.tag = (document.querySelector('#shPanel .shT[data-c="team:1"] .shHoldT') || {}).textContent || ''; return out; });
  ok(g.door.every((d) => d === 2) && !g.open, `guard: the tap on the door did not post team B on it, or opened it (${JSON.stringify(g)})`); ok(g.dist.every((d) => d < 1.7) && g.side.every(Boolean), `guard: not by the door on the near side (${g.dist}, ${g.side})`);
  ok(g.spread > .9, `guard: the two do not stand either side of the doorway (${g.spread} apart)`); ok(g.onSpot.every((d) => d < .35), `guard: not on their spots (${g.onSpot})`); ok(g.face.every((c) => c > .7), `guard: not facing the door (${g.face})`); ok(/door/.test(g.tag), `guard: the chip does not say so ("${g.tag}")`);
  console.log(`guard: team B either side of the door (${g.dist} tiles from it, ${g.spread} apart), facing it, chip "${g.tag}"`);
  /* 3. Watch: post team A again, then drag from its flag with real pointer events */
  await p.evaluate(() => { const H = ZH.S.sh; ZH.shCall('team:0'); ZH.shCall('hold'); ZH.shMoveTo(ZH.shWorld(.6, 6.6)); ZH.shCall('clear'); ZH.step(300); H.free = true; H.cx = H.units[0].w.x + .5; H.cy = H.units[0].w.y + .5; }); await p.waitForTimeout(600);
  const fp = await p.evaluate(() => { const H = ZH.S.sh, f = ZH.shFlags(H).find((q) => q.ti === 0), rr = document.getElementById('game').getBoundingClientRect(); const a = ZH3D.shProject(f.w.x, f.w.y, .35), e = ZH3D.shProject(f.w.x, f.w.y + 2.5, 0); return { a: { x: a.x + rr.left, y: a.y + rr.top }, e: { x: e.x + rr.left, y: e.y + rr.top }, cam: [H.cx, H.cy], f: f.w, face0: H.units[1].faceW }; });
  await p.mouse.move(fp.a.x, fp.a.y); await p.mouse.down(); for (let k = 1; k <= 8; k++) await p.mouse.move(fp.a.x + (fp.e.x - fp.a.x) * k / 8, fp.a.y + (fp.e.y - fp.a.y) * k / 8); await p.mouse.up(); await p.waitForTimeout(200);
  const w = await p.evaluate((cam0) => { const H = ZH.S.sh, u = H.units[1], out = {}; out.aim = H.units.slice(0, 2).map((q) => (q.shAim == null ? null : +q.shAim.toFixed(2))); out.camStill = Math.abs(H.cx - cam0[0]) < .01 && Math.abs(H.cy - cam0[1]) < .01; ZH.step(30); out.face = u.faceW ? +Math.atan2(u.faceW.y - u.w.y, u.faceW.x - u.w.x).toFixed(2) : null;
    const zIn = { w: { x: u.w.x + Math.cos(u.shAim) * 5, y: u.w.y + Math.sin(u.shAim) * 5 } }, zOut = { w: { x: u.w.x + Math.cos(u.shAim + 1.6) * 5, y: u.w.y + Math.sin(u.shAim + 1.6) * 5 } }; out.rIn = ZH.shReachTo(u, zIn, 4.5); out.rOut = ZH.shReachTo(u, zOut, 4.5); out.wpn = u.eq.weapon;
    /* in play: a walker 4.7 tiles off, held in place, inside the cone gets shot; the same outside the cone does not */
    const z = H.zs.find((q) => q.hp > 0 && !q.boss); const shoot = (ang) => { z.w = { x: u.w.x + Math.cos(ang) * 4.7, y: u.w.y + Math.sin(ang) * 4.7 }; z.hp = z.max = 9999; z.mode = 'idle'; z.room = 'lobby'; z.stuckT = H.t + 100000; z.frozen = false; z.hid = false; const c = ZH.shCell(z.w); const open = ZH.shOpen(c.x, c.y, 'z'), rest = H.units.filter((q) => q !== u), was = rest.map((q) => ({ ...q.w })); for (let k = 0; k < 8; k++) { rest.forEach((q) => { q.w = ZH.shWorld(24, 14); q.target = null; q.mode = 'free'; }); ZH.step(30); } rest.forEach((q, i) => { q.w = was[i]; });   /* only the one on watch shoots: the others stand far off */ return { hit: 9999 - z.hp, open: !!open }; };
    out.shotIn = shoot(u.shAim); out.shotOut = shoot(u.shAim - 1.6); z.hp = 0; out.tag = (document.querySelector('#shPanel .shT[data-c="team:0"] .shHoldT') || {}).textContent || ''; return out; }, fp.cam);
  ok(w.aim.every((a) => a != null) && w.aim[0] > 1.2 && w.aim[0] < 1.95, `watch: the drag from the flag did not aim the pair south (${w.aim})`); ok(w.camStill, 'watch: the drag moved the camera too');
  ok(w.face != null && Math.abs(w.face - w.aim[1]) < .35, `watch: the rifleman does not face where he watches (${w.face} vs ${w.aim[1]})`); ok(Math.abs(w.rIn - 5.625) < .01 && w.rOut === 4.5, `watch: reach in the cone ${w.rIn}, outside ${w.rOut} (want 5.625 and 4.5)`);
  ok(w.shotIn.hit > 0 && w.shotOut.hit === 0, `watch: a walker 4.7 tiles off: hit ${w.shotIn.hit} inside the cone, ${w.shotOut.hit} outside (${JSON.stringify(w)})`); ok(/👁/.test(w.tag), `watch: the chip does not show the eye ("${w.tag}")`);
  console.log(`watch: drag from the flag aimed them at ${w.aim} (camera still), facing ${w.face}; ${w.wpn} reach ${w.rIn} in the cone vs ${w.rOut} outside; a walker at 4.7 tiles took ${w.shotIn.hit} in the cone, ${w.shotOut.hit} behind`);
  /* the other way to aim: a tap on the flag, then a tap where to look (here: east) */
  const fp2 = await p.evaluate(() => { const H = ZH.S.sh, f = ZH.shFlags(H).find((q) => q.ti === 0), rr = document.getElementById('game').getBoundingClientRect(), a = ZH3D.shProject(f.w.x, f.w.y, .35), e = ZH3D.shProject(f.w.x + 1.5, f.w.y, 0); return { a: { x: a.x + rr.left, y: a.y + rr.top }, e: { x: e.x + rr.left, y: e.y + rr.top } }; });
  await p.mouse.click(fp2.a.x, fp2.a.y); const armed = await p.evaluate(() => ZH.S.sh.aimFor); await p.mouse.click(fp2.e.x, fp2.e.y); const tw = await p.evaluate(() => ({ aim: ZH.S.sh.units.slice(0, 2).map((q) => +q.shAim.toFixed(2)), left: ZH.S.sh.aimFor, posts: ZH.S.sh.units.slice(0, 2).every((q) => !!q.shPost) }));
  ok(armed === 0 && tw.left == null && tw.posts && tw.aim.every((a) => Math.abs(a) < .45), `watch: tap the flag, then tap: did not aim them east (armed ${armed}, ${JSON.stringify(tw)})`);
  console.log(`watch: a tap on the flag then a tap to the east aimed them at ${tw.aim}`);
  /* 4. Pause */
  const ps = await p.evaluate(() => { const H = ZH.S.sh, out = {}; const btn = document.querySelector('#shPanel [data-c="pause"]'); out.btn = !!btn; btn.click(); out.paused = !!H.paused; out.label = document.querySelector('#shPanel [data-c="pause"]').textContent;
    const z = H.zs.find((q) => q.hp > 0 && !q.boss); z.w = ZH.shWorld(3, 8); z.mode = 'idle'; z.stuckT = 0; z.room = 'lobby'; z.hp = z.max = 9999; const t0 = H.t, zw = { ...z.w };
    ZH.shCall('team:1'); const B = H.units.slice(2, 4), to = ZH.shWorld(2, 10); ZH.shMoveTo(to); out.order = B.every((u) => !!u.moveTo && !u.shPost); const b0 = B.map((u) => ({ ...u.w })); ZH.shCall('clear');
    ZH.step(300); out.dt = H.t - t0; out.zMoved = +ZH.dist(z.w, zw).toFixed(3); out.bMoved = +Math.max(...B.map((u, i) => ZH.dist(u.w, b0[i]))).toFixed(3); out.anim = ZHG.paused();
    document.querySelector('#shPanel [data-c="pause"]').click(); out.after = !!H.paused; ZH.step(600); out.dt2 = H.t - t0; out.arrived = B.map((u) => +ZH.dist(u.w, to).toFixed(2)); z.hp = 0; return out; });
  ok(ps.btn && ps.paused && /▶/.test(ps.label), `pause: no Pause button or it did not pause (${JSON.stringify(ps)})`); ok(ps.dt === 0 && ps.zMoved === 0 && ps.bMoved === 0, `pause: time ran on while paused (t +${ps.dt}, the dead moved ${ps.zMoved}, the squad ${ps.bMoved})`);
  ok(ps.order, 'pause: an order was not taken while paused'); ok(ps.anim === true, 'pause: the 3D view kept animating'); ok(!ps.after && ps.dt2 > 500 && ps.arrived.every((d) => d < 1), `pause: after Go the order did not play out (${ps.arrived}, t +${ps.dt2})`);
  console.log(`pause: 300 ticks paused, the clock moved ${ps.dt}, the dead ${ps.zMoved}, the squad ${ps.bMoved}; the order given while paused ran after Go (${ps.arrived} from the spot)`);
  const bar = await p.evaluate(() => { ZH.S.sh.view = true; ZH.shCall('team:0'); const r = [...document.querySelectorAll('#shPanel .shBtns button, #shPanel .shSel button')].map((e) => { const q = e.getBoundingClientRect(); return { c: e.dataset.c, w: Math.round(q.width), r: Math.round(q.right) }; }); ZH.shCall('clear'); return r; });
  ok(bar.every((x) => x.r <= 390 && x.w >= 20), `bar: a button does not fit the phone (${JSON.stringify(bar)})`);
  if (p.errs.length) { console.log('page errors:', p.errs.slice(0, 5)); bad.push('page errors (Stronghold test)'); } await p.close();
  /* 5. the real game */
  const r = await start(b, false);
  const real = await r.evaluate(() => { const H = ZH.S.sh, out = {}; out.pauseBtn = !!document.querySelector('#shPanel [data-c="pause"]'); ZH.shCall('team:0'); out.holdBtn = !!document.querySelector('#shPanel [data-c="hold"]'); ZH.shCall('hold'); ZH.shCall('pause'); out.mode = !!H.holdMode; out.paused = !!H.paused;
    ZH.shMoveTo(ZH.shWorld(3, 6)); out.posts = H.units.some((u) => u.shPost); ZH.shAct({ k: 'd', o: { d: H.doors[2], i: 2, w: ZH.shDoorW(2) } }); out.door = H.units.some((u) => u.shPostDoor != null); const t0 = H.t; ZH.step(60); out.dt = H.t - t0; out.tags = document.querySelectorAll('#shPanel .shHoldT').length; out.flags = ZH.shFlags(H).length; return out; });
  ok(!real.pauseBtn && !real.holdBtn && !real.mode && !real.paused && !real.posts && !real.door && real.dt === 60 && !real.tags && !real.flags, `real game: the new controls leak into the real game (${JSON.stringify(real)})`);
  console.log(`real game: no Hold, no Pause, no posts, the clock runs (${JSON.stringify(real)})`);
  if (r.errs.length) { console.log('page errors:', r.errs.slice(0, 5)); bad.push('page errors (real game)'); }
  console.log(bad.length ? 'FAIL:\n  ' + bad.join('\n  ') : 'ok: Stronghold test squad controls: Hold keeps a pair on its spot, Guard posts a pair by a door, Watch aims them (facing, +25% gun reach in a ±45° cone), Pause stops the clock and orders play out on Go; the real game has none of it');
  await b.close(); process.exit(bad.length ? 1 : 0); })().catch((e) => { console.log('FAIL:', e.message); process.exit(1); });
