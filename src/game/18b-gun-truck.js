/* ---------------- 25 Dec: the gun truck, a small playable test (Sik Fai, on the card "Which vehicle idea do you want to play first?": "Gun truck") ----------------
   "is there anything fun we can do? Have the survivor drive around the map and shoot them? The vehicle might have hp?" One survivor drives, one shoots
   from the back, and the truck runs the dead over. Only on a page with window.ZH_TRUCK, or in a test town (Test > Jump to > Gun truck). While it runs
   the town's own clock work stands still (simTick hands over to gtTick) and nothing is saved.
     drive  tap or hold the ground: the truck goes there, round the fence (gtVia). What it drives into is thrown aside; big ones stop it and dent it.
     shoot  the gunner fires at the nearest by himself; a tap on a zombie marks it. A tap on a big one only marks it: ramming those hurts.
     health what it hits and what claws at it wears it down. The more that hold on to it, the slower it pulls away. Standing at a gate mends it.
     foot   at 0 it stops for good where it is: the two climb out hurt and run for a gate, shooting. A tap sends them another way.
   Won: the last wave is down. Lost: the fence gives way, or nobody of the two gets home. */
const GTC = { v: .075, acc: .0022, brake: .005, turn: .075, len: .72, wid: .42, ram: .026, hp: 100, fence: 480, mag: 24, rate: 13, reload: 130, dmg: 16, range: 6.5, mend: .2, see: 4, lose: 7.5, run: .034 };
const GTW = [{ n: 18, side: 's', kinds: ['walker', 'walker', 'walker', 'walker', 'runner'], big: 0, say: 'They come from the south.' },
  { n: 32, side: 'e', kinds: ['walker', 'walker', 'runner', 'walker', 'burnt'], big: 1, say: 'Now from the east, with a Brute.' },
  { n: 44, side: 'se', kinds: ['walker', 'runner', 'walker', 'burnt'], big: 2, boss: 1, say: 'Last wave, with the Butcher.' }];
var GT = null, gtArm = !!window.ZH_TRUCK;
const gtCtl = () => !!GT, gtHas = () => !!GT || (gtArm && testTown());   /* gtHas: the test runs, or is about to */
const gtBig = (z) => z.type === 'brute' || z.type === 'boss';
const gtNews = (t, hot) => { GT.news = { t, hot: !!hot, at: performance.now() }; };
const gtFloat = (w, t, col = '#fff') => { if (floats.length < 40) floats.push({ w: { ...w }, t, col, a: 60 }); };
const gtAlive = () => S.z.filter((z) => z.hp > 0 && !z.gtF);
const gtOut = (w, m) => { const B = GT.box; if (w.x < B.x0 - m || w.x > B.x1 + m || w.y < B.y0 - m || w.y > B.y1 + m) return false;   /* inside the fence line (or within m of it): put on its outer side */
  const d = [w.x - B.x0 + m, B.x1 + m - w.x, w.y - B.y0 + m, B.y1 + m - w.y], i = d.indexOf(Math.min(...d)); if (i === 0) w.x = B.x0 - m; else if (i === 1) w.x = B.x1 + m; else if (i === 2) w.y = B.y0 - m; else w.y = B.y1 + m; return true; };
const gtKeep = (w) => { w.x = Math.max(.7, Math.min(COLS - .7, w.x)); w.y = Math.max(.7, Math.min(ROWS - .7, w.y)); };
function gtBox() { let x0 = 99, y0 = 99, x1 = 0, y1 = 0; const G = []; for (const e of allWalls()) { if (!e.s) continue; x0 = Math.min(x0, e.x); y0 = Math.min(y0, e.y); x1 = Math.max(x1, e.x + (e.s === 'h' ? 1 : 0)); y1 = Math.max(y1, e.y + (e.s === 'v' ? 1 : 0)); if (e.type === 'gate') G.push(e); }
  return { x0, y0, x1, y1, gates: G.map((e) => (e.s === 'h' ? { x: e.x + .5, y: e.y + (e.y > (y0 + y1) / 2 ? .95 : -.95), ix: e.x + .5, iy: e.y + (e.y > (y0 + y1) / 2 ? -.6 : .6) } : { x: e.x + (e.x > (x0 + x1) / 2 ? .95 : -.95), y: e.y + .5, ix: e.x + (e.x > (x0 + x1) / 2 ? -.6 : .6), iy: e.y + .5 })) }; }

function gtStart() {
  if (!testTown() || S.sh || S.cut) return 'Only in a test town.';
  if (GT) gtBack(); const box = gtBox(), up = S.sv.filter((s) => s.hp > 0 && s.w && s.mode !== 'away'); if (!box.gates.length) return 'Needs a fence with a gate.'; if (up.length < 2) return 'Needs two people at home.'; awayFrom = 0; { const l = $('lkBox'); if (l) l.remove(); }
  eventQueue.length = 0; { const m = $('eventModal'); if (m) { m.innerHTML = ''; m.className = ''; } } modalOpen = false; closePick(); closeP(); if (CMD) cmdEnd(true); LES = null; for (const i of ['lesCard', 'lesRing', 'lesSpot']) { const e = $(i); if (e) e.remove(); }   /* 25 Dec (Sik Fai: "I can't press the button to start driving"): a lesson, hidden under the test, took every tap (lesGate) */
  S.z.length = 0; S.trader = null; S.dh = null; S.crisis = null; S.vanguard = null; S.bossOn = null; S.bags = []; S.drive = null; selected = null; sel = null; speedSet(1); S.hour = 20; tick += 1000 - tick % 1000; floats.length = 0; shots.length = 0;
  const F = up.filter(isFighter).concat(up.filter((s) => !isFighter(s))).slice(0, 2), g = box.gates.reduce((a, b) => (b.y > a.y ? b : a));
  GT = { ph: 'card', card: 'start', box, keep: S.sv.map((s) => ({ s, mode: s.mode, w: s.w && { ...s.w }, hp: s.hp, eq: { ...(s.eq || {}) } })), crew: F, wave: -1, left: 0, spT: 0, lull: 60, fence: GTC.fence, ran: 0, shot: 0, t0: tick, news: null, pause: false, mark: null, goal: null, hold: null, trees: new Set(), fx: [], saw: {},
    t: { w: { x: g.x, y: g.y + .6 }, yaw: 0, v: 0, hp: GTC.hp, aim: 0, mag: GTC.mag, fire: 0, hitT: 0, cling: 0, mend: 0 } };
  for (const s of S.sv) { s.mode = 'away'; s.path = null; s.target = null; }
  const [d, n] = F; d.hp = d.max; n.hp = n.max; for (const s of F) { s.eq = { ...(s.eq || {}), weapon: 'rifle' }; s.ammo = 5; s.reloadT = 0; s.para = 0; s.dry = false; }
  gtSeat(); document.documentElement.classList.add('gtOn'); gtDom(); gtCam(true); return 'Gun truck';
}
function gtBack() { for (const k of GT.keep) { const s = k.s; s.mode = k.mode === 'away' ? 'away' : 'free'; if (k.w) s.w = k.w; s.hp = k.hp; s.eq = k.eq; s.target = null; s.path = null; delete s.gtRide; delete s.gtYaw; delete s.gtDrive; } }
function gtSeat() {   /* the gunner stands in the bed behind the gun; the driver sits in the cab */
  const t = GT.t, [d, s] = GT.crew, c = Math.cos(t.yaw), n = Math.sin(t.yaw); s.gtRide = 1; s.gtYaw = t.aim; d.gtDrive = 1; d.mode = 'free'; d.moving = false; d.w = { ...t.w }; s.mode = 'attack'; s.moving = false; s.w = { x: t.w.x - c * .31 - Math.cos(t.aim) * .15, y: t.w.y - n * .31 - Math.sin(t.aim) * .15 };
}
/* ---- driving ---- */
function gtCross(a, b, m) {   /* does the straight way from a to b cut the fence's box (grown by m)? */
  const B = GT.box, d = [b.x - a.x, b.y - a.y]; let t0 = 0, t1 = 1; for (const [p, q, lo, hi] of [[a.x, d[0], B.x0 - m, B.x1 + m], [a.y, d[1], B.y0 - m, B.y1 + m]]) { if (Math.abs(q) < 1e-6) { if (p <= lo || p >= hi) return false; continue; } let u = (lo - p) / q, v = (hi - p) / q; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); } return t1 - t0 > 1e-3; }
function gtVia(a, b) {   /* the next point on the way: straight on, or round the fence by its corners */
  if (!gtCross(a, b, .45)) return b; const B = GT.box, m = 1.1, C = [[B.x0 - m, B.y0 - m], [B.x1 + m, B.y0 - m], [B.x1 + m, B.y1 + m], [B.x0 - m, B.y1 + m]].map(([x, y]) => ({ x, y })); let best = null, bd = 1e9;
  for (let i = 0; i < 4; i++) { if (gtCross(a, C[i], .45)) continue; for (const s of [1, 3]) { let d = dist(a, C[i]), k = i, n = 0; while (gtCross(C[k], b, .45) && n++ < 3) { const q = (k + s) % 4; d += dist(C[k], C[q]); k = q; } d += dist(C[k], b); if (d < bd) { bd = d; best = C[i]; } } }
  return best || b; }
const gtTurn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function gtDrive() {
  const t = GT.t; if (GT.hold) { const w = unproject(GT.hold.x, GT.hold.y); gtOut(w, .8); gtKeep(w); GT.goal = w; }
  let want = 0; if (GT.goal && dist(GT.goal, t.w) > (GT.hold ? .55 : .3)) { let via = gtVia(t.w, GT.goal); if (via !== GT.goal && dist(via, t.w) < .7) via = gtVia(via, GT.goal);
    const d = dist(via, t.w), a = gtTurn(t.yaw, Math.atan2(via.y - t.w.y, via.x - t.w.x)), k = Math.min(1, Math.abs(t.v) / .03); t.yaw += Math.max(-1, Math.min(1, a * 2.2)) * GTC.turn * (.45 + .55 * k);
    want = GTC.v * (Math.abs(a) > 1.9 ? .25 : Math.abs(a) > .9 ? .5 : 1) * (via === GT.goal && !GT.hold ? Math.min(1, .3 + d / 2.2) : 1) * (t.hp < 25 ? .8 : 1); } else if (!GT.hold) GT.goal = null;
  const grip = 1 / (1 + t.cling * .22); if (t.v < want) t.v = Math.min(want, t.v + GTC.acc * grip); else t.v = Math.max(want, t.v - GTC.brake); if (t.cling > 3) t.v = Math.min(t.v, Math.max(.02, GTC.v * grip * 1.3));
  t.w = { x: t.w.x + Math.cos(t.yaw) * t.v, y: t.w.y + Math.sin(t.yaw) * t.v }; if (gtOut(t.w, .5) && t.v > .05) t.v *= .94; gtKeep(t.w);
  { const x = Math.floor(t.w.x), y = Math.floor(t.w.y), k = x + ',' + y; if (isTreeSpot(x, y) && !GT.trees.has(k) && dist(t.w, { x: x + .5, y: y + .5 }) < .75) { GT.trees.add(k); S.nodeVer = (S.nodeVer || 0) + 1; t.v *= .7; t.hitT = 8; SFX('chop'); gtPuff(t.w, 3); } }   /* a tree or a rock in the way goes over */
  if (t.hitT > 0) t.hitT--;
}
function gtHurt(n) { const t = GT.t; if (GT.ph !== 'drive' || t.hp <= 0) return; const was = t.hp; t.hp = Math.max(0, t.hp - n); if (was >= 40 && t.hp < 40) gtNews('Truck failing. Repair at a gate.', true); if (t.hp <= 0) gtBroke(); }
function gtPuff(w, n) { for (let i = 0; i < n; i++) GT.fx.push({ w: { x: w.x + (Math.random() - .5) * .5, y: w.y + (Math.random() - .5) * .5 }, t: performance.now(), r: 7 + Math.random() * 8 }); if (GT.fx.length > 60) GT.fx.splice(0, GT.fx.length - 60); }
/* ---- shooting ---- */
function gtHit(z, n, s) { z.hp -= n; z.hitT = 9; if (z.hp > 0) { if (gtBig(z)) gtFloat(z.w, '-' + Math.round(n), '#ffe9b8'); return false; } S.kills++; if (GT.mark === z) GT.mark = null; if (z.type === 'boss') { gtNews('The Butcher is down.'); SFX('reward'); } return true; }
function gtPick(w, r) { let b = null, bd = r; for (const z of S.z) { if (z.hp <= 0 || z.gtF) continue; const d = dist(z.w, w); if (d < bd) { bd = d; b = z; } } return b; }
function gtGun() {
  const t = GT.t, s = GT.crew[1]; if (t.fire > 0) t.fire--; if (GT.mark && (GT.mark.hp <= 0 || !S.z.includes(GT.mark))) GT.mark = null;
  const z = GT.mark && dist(GT.mark.w, t.w) < GTC.range ? GT.mark : gtPick(t.w, GTC.range * .85), to = z ? Math.atan2(z.w.y - t.w.y, z.w.x - t.w.x) : t.yaw; t.aim += Math.max(-.16, Math.min(.16, gtTurn(t.aim, to))); s.target = null; s.stateTicks = 0;
  if (t.rel > 0) { if (--t.rel === 0) t.mag = GTC.mag; } else if (z && !t.fire && Math.abs(gtTurn(t.aim, to)) < .2) { t.fire = GTC.rate; t.mag--; if (t.mag <= 0) t.rel = GTC.reload; SFX('shot_auto');
    shots.push({ a: { x: t.w.x - Math.cos(t.yaw) * .325 + Math.cos(t.aim) * .3, y: t.w.y - Math.sin(t.yaw) * .325 + Math.sin(t.aim) * .3 }, b: { ...z.w }, t: 6, h: .9 });   /* from the end of the gun */ if (rnd() < .86 && gtHit(z, GTC.dmg * (.85 + rnd() * .3))) GT.shot++; }
  gtSeat();
}
/* ---- the dead ---- */
function gtSpawn(kind, x, y) { const boss = kind === 'boss', d = zombieTypes[kind], hp = boss ? 540 : kind === 'brute' ? 190 : kind === 'runner' ? 26 : 36;
  S.z.push({ type: kind, ...(boss ? { bk: 'butcher', boss: true } : {}), pw: 1, w: { x, y }, hp, max: hp, cool: 0, phase: rnd() * 100, mode: 'zmarch', moving: true, stateTicks: 0, target: null, path: null, siege: false, gt: 1, spd: boss ? .0145 : kind === 'runner' ? .031 : kind === 'brute' ? .0115 : .0135 + rnd() * .003, bite: 0 }); if (!d) S.z.pop(); }
function gtWaves() {
  if (GT.lull > 0) { if (--GT.lull === 0) { const w = GTW[++GT.wave]; GT.left = w.n; GT.big = w.big; GT.boss = w.boss || 0; GT.spT = 0; gtNews(w.say, true); SFX(w.boss ? 'boss' : 'alarm'); } return; }
  const W = GTW[GT.wave]; if (GT.left > 0 || GT.big || GT.boss) { if (--GT.spT <= 0 && gtAlive().length < 60) { GT.spT = 190 + rnd() * 90; const side = W.side.length > 1 ? W.side[Math.floor(rnd() * 2)] : W.side, B = GT.box, c = side === 's' ? { x: B.x0 + 3 + rnd() * (B.x1 - B.x0 - 4), y: ROWS - 1.4 } : { x: COLS - 1.4, y: B.y0 + 4 + rnd() * (B.y1 - B.y0 - 5) };
      const at = () => { const w = { x: c.x + (rnd() - .5) * 2.6, y: c.y + (rnd() - .5) * 2.6 }; gtKeep(w); return [w.x, w.y]; };
      for (let i = 0; i < 6 && GT.left > 0; i++, GT.left--) gtSpawn(W.kinds[Math.floor(rnd() * W.kinds.length)], ...at()); if (GT.left < W.n * .6 && GT.big) { GT.big--; gtSpawn('brute', ...at()); } if (GT.left < W.n * .35 && GT.boss) { GT.boss = 0; gtSpawn('boss', ...at()); } } return; }
  if (gtAlive().length) return; if (GT.wave >= GTW.length - 1) { GT.ph = 'end'; GT.card = 'won'; SFX('reward'); return; }
  GT.lull = 620; GT.fence = Math.min(GTC.fence, GT.fence + GTC.fence * .3); gtNews('Quiet for now. Repair at a gate.'); SFX('chime');
}
function gtFly(z) { const f = z.gtF; f.t++; z.w = { x: z.w.x + f.vx, y: z.w.y + f.vy }; gtOut(z.w, .25); gtKeep(z.w); const k = f.t / f.n; z.gtUp = f.h * 4 * k * (1 - k); z.gtRoll = k * f.r; z.moving = false; if (f.t >= f.n) { z.gtUp = 0; z.gtF = null; if (f.kill) z.hp = 0; else { z.gtRoll = 0; z.stunT = tick + 40; } } }
function gtZed(z) {
  if (z.hitT > 0) z.hitT--; if (z.gtF) return gtFly(z); if (z.hp <= 0) return; if (z.stunT > tick) { z.moving = false; return; }
  const t = GT.t, foot = GT.ph === 'foot', big = gtBig(z); let g = null, r = .3;   /* what it is after: whoever is on foot, the truck when it is near, else the fence */
  if (foot) { let bd = 9; for (const s of GT.crew) if (!s.gtIn && s.hp > 0 && dist(s.w, z.w) < bd) { bd = dist(s.w, z.w); g = s; } if (g) r = .5; }
  if (!g && !foot) { const d = dist(t.w, z.w); if (z.on ? d < GTC.lose : d < GTC.see) z.on = 1; else z.on = 0; if (z.on) { g = t; r = big ? 1.1 : .86; } }
  if (z.bite > 0) z.bite--;
  if (!g) { const B = GT.box, m = .38, p = { x: Math.max(B.x0 - m, Math.min(B.x1 + m, z.w.x)), y: Math.max(B.y0 - m, Math.min(B.y1 + m, z.w.y)) }, d = dist(p, z.w);
    if (d < .12) { z.moving = false; z.mode = 'zbash'; z.faceB = { x: Math.max(B.x0 + 1, Math.min(B.x1 - 1, z.w.x)), y: Math.max(B.y0 + 1, Math.min(B.y1 - 1, z.w.y)) }; if (!z.bite) { z.bite = 52; GT.fence -= z.type === 'boss' ? 6 : big ? 3.5 : .55; if (!GT.saw.fence) { GT.saw.fence = 1; gtNews('They are at the fence!', true); } if (Math.random() < .3) SFX('hit'); if (GT.fence <= 0) { GT.fence = 0; GT.ph = 'end'; GT.card = 'fence'; SFX('breach'); } } return; }
    z.mode = 'zmarch'; z.moving = true; const k = Math.min(1, z.spd / d); z.w = { x: z.w.x + (p.x - z.w.x) * k, y: z.w.y + (p.y - z.w.y) * k }; return; }
  const d = dist(g.w, z.w); if (d < r) { z.moving = false; z.mode = 'zattack'; z.target = g; if (g === t) t.cling++; if (!z.bite) { z.bite = 54; if (g === t) { gtHurt(z.type === 'boss' ? 9 : big ? 5 : 1.1); if (Math.random() < .35) SFX('hit'); } else { const n = big ? 22 : 8; g.hp -= n; g.hitT = 9; gtFloat(g.w, '-' + n, '#ff6e62'); SFX('hurt'); if (g.hp <= 0) { g.hp = 0; g.mode = 'down'; g.moving = false; gtNews(`${g.name.split(' ')[0]} is down.`, true); SFX('down'); } } } return; }
  z.mode = 'zchase'; z.target = null; z.moving = true; const k = z.spd * (big ? 1.25 : 1.1) / d; z.w = { x: z.w.x + (g.w.x - z.w.x) * k, y: z.w.y + (g.w.y - z.w.y) * k }; gtOut(z.w, .3);
}
function gtRam() {   /* the truck against bodies */
  const t = GT.t, c = Math.cos(t.yaw), n = Math.sin(t.yaw); t.cling = 0;
  for (const z of S.z) { if (z.hp <= 0 || z.gtF) continue; const dx = z.w.x - t.w.x, dy = z.w.y - t.w.y, lx = dx * c + dy * n, ly = dy * c - dx * n, big = gtBig(z), L = GTC.len + (big ? .2 : .1), W = GTC.wid + (big ? .16 : .06); if (Math.abs(lx) > L || Math.abs(ly) > W) continue;
    if (t.v > GTC.ram && lx > -.1 && !(z.ramT > tick)) { const k = t.v / GTC.v, side = ly >= 0 ? 1 : -1; z.ramT = tick + 30; t.hitT = 8; SFX('hit');
      if (big) { gtHit(z, 30 + 40 * k); gtHurt(z.type === 'boss' ? 11 : 7); t.v *= .15; z.stunT = tick + 45; z.w = { x: z.w.x + c * .35, y: z.w.y + n * .35 }; gtFloat(t.w, 'CRUNCH', '#ff8a78'); if (!GT.saw.big) { GT.saw.big = 1; gtNews('Shoot the big ones. Don’t ram them.', true); } continue; }
      GT.ran++; S.kills++; if (GT.mark === z) GT.mark = null; gtHurt(.7); t.v *= .94; z.gtF = { vx: c * t.v * .8 - n * side * .035, vy: n * t.v * .8 + c * side * .035, t: 0, n: 22, h: .45 + .5 * k, r: side * 1.45, kill: 1 };
      if (tick - (GT.cT || -999) < 90) GT.combo++; else GT.combo = 1; GT.cT = tick; if (GT.combo > 2) { GT.best = Math.max(GT.best || 0, GT.combo); gtFloat(z.w, 'x' + GT.combo, '#ffd66b'); } continue; }
    const s = ly >= 0 ? 1 : -1, px = W - Math.abs(ly), qx = L - Math.abs(lx), m = Math.min(px, qx, .06); if (px < qx) z.w = { x: z.w.x - n * s * m, y: z.w.y + c * s * m }; else { const e = lx >= 0 ? 1 : -1; z.w = { x: z.w.x + c * e * m, y: z.w.y + n * e * m }; } }
}
function gtApart() { const L = S.z.filter((z) => z.hp > 0 && !z.gtF); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i].w, b = L[j].w, dx = b.x - a.x; if (dx > .42 || dx < -.42) continue; const dy = b.y - a.y; if (dy > .42 || dy < -.42) continue; const d = Math.hypot(dx, dy) || .01, r = gtBig(L[i]) || gtBig(L[j]) ? .42 : .3; if (d >= r) continue; const m = Math.min(.012, (r - d) / 2) / d; L[i].w = { x: a.x - dx * m, y: a.y - dy * m }; L[j].w = { x: b.x + dx * m, y: b.y + dy * m }; } }
/* ---- broken down ---- */
function gtBroke() {
  const t = GT.t, [d, n] = GT.crew; t.v = 0; GT.ph = 'foot'; GT.goal = null; GT.hold = null; GT.mark = null; SFX('breach'); gtPuff(t.w, 14); const near = GT.box.gates.slice().sort((a, b) => dist(a, t.w) - dist(b, t.w))[0]; GT.home = near;
  delete n.gtRide; delete n.gtYaw; delete d.gtDrive; [d, n].forEach((s, i) => { const a = t.yaw + (i ? 1 : -1) * 1.57;   /* the driver by the left door, the gunner over the right side */ s.w = { x: t.w.x + Math.cos(a) * .75, y: t.w.y + Math.sin(a) * .75 }; gtOut(s.w, .4); s.hp = s.max * .6; s.mode = 'walk'; s.gtCd = 30; s.gtIn = false; s.target = null; }); for (const z of S.z) if (z.hp > 0 && !gtBig(z) && dist(z.w, t.w) < 1.6) z.stunT = tick + 70;   /* a moment to get clear */
  gtNews('It broke down! Run for the gate.', true);
}
function gtFoot() {
  for (const [i, s] of GT.crew.entries()) { if (s.hp <= 0 || s.gtIn) continue; if (s.hitT > 0) s.hitT--; const to = GT.goal || GT.home, g = { x: to.x + (GT.goal ? (i ? .3 : -.3) : 0), y: to.y }, via = gtVia(s.w, g), d = dist(via, s.w), gate = GT.box.gates.find((q) => dist(q, s.w) < .7);
    if (gate && !GT.goal) { s.gtIn = true; s.mode = 'away'; SFX('chime'); gtFloat(s.w, '✓', '#a9e8a0'); continue; }
    if (s.gtCd > 0) s.gtCd--; const z = GT.mark && dist(GT.mark.w, s.w) < 6 ? GT.mark : gtPick(s.w, 4.6); if (z && !s.gtCd) { s.gtCd = 34; SFX('shot_rifle'); shots.push({ a: { ...s.w }, b: { ...z.w }, t: 6 }); if (gtHit(z, 18)) GT.shot++; }
    if (d > .12) { s.mode = 'walk'; s.moving = true; const k = Math.min(1, GTC.run / d); s.w = { x: s.w.x + (via.x - s.w.x) * k, y: s.w.y + (via.y - s.w.y) * k }; gtOut(s.w, .35); } else { s.moving = false; s.mode = z ? 'attack' : 'free'; s.target = z || null; s.stateTicks = s.gtCd; } }
  if (GT.wave >= GTW.length - 1 && GT.left <= 0 && !GT.big && !GT.boss && !gtAlive().length) { GT.ph = 'end'; GT.card = 'won'; SFX('reward'); return; }   /* the last of them fell with the truck, or to the two on foot */
  if (GT.crew.every((s) => s.hp <= 0 || s.gtIn)) { GT.ph = 'end'; GT.card = GT.crew.some((s) => s.gtIn) ? 'home' : 'down'; }
}
/* ---- the clock ---- */
function gtTick() {
  if (GT.ph === 'card' || GT.ph === 'end') return; const t = GT.t; pvMark(t); for (const o of GT.crew) if (o.w) pvMark(o); for (const o of S.z) pvMark(o); tick++;
  if (tick % 60 === 30 && window.SND) { SND.music(true, S.day); SND.danger(S.z.length > 0, false); }
  if (GT.ph === 'drive') { gtDrive(); gtRam(); }
  const L = S.z; for (let i = 0; i < L.length; i++) { gtZed(L[i]); if (GT.ph === 'end') return; } if (tick % 2 === 0) gtApart(); S.z = L.filter((z) => z.hp > 0);
  if (GT.ph === 'drive') { gtGun(); gtWaves(); const at = GT.box.gates.find((g) => dist(g, t.w) < 1.7), close = at && t.hp < GTC.hp && t.v < .012 && !GT.goal; t.mend = 0; if (close) { if (gtPick(t.w, 1.8)) { if (tick % 90 === 0) gtNews('Too many here to repair.', true); } else { t.mend = 1; t.hp = Math.min(GTC.hp, t.hp + GTC.mend); if (tick % 45 === 0) SFX('hammer'); if (t.hp >= GTC.hp) gtNews('Good as new.'); } } }
  else if (GT.ph === 'foot') { gtFoot(); }
  if (tick % (t.hp < 20 ? 7 : 16) === 0 && t.hp < 45) gtPuff({ x: t.w.x + Math.cos(t.yaw) * .4, y: t.w.y + Math.sin(t.yaw) * .4 }, 1);
}
/* ---- taps and the view ---- */
function gtPause() { if (GT.card || (GT.ph !== 'drive' && GT.ph !== 'foot')) return; GT.pause = true; GT.hold = null; GT.pid = null; GT.card = 'pause'; }
function gtDown(p, id) { if (GT.pause || (GT.ph !== 'drive' && GT.ph !== 'foot')) return; let best = null, bd = Math.max(24, .42 * TWs()); for (const z of S.z) { if (z.hp <= 0 || z.gtF) continue; const q = project(z.w.x, z.w.y), d = Math.hypot(p.x - q.x, p.y - (q.y - CHAR_H * TWs() * (gtBig(z) ? .7 : .5))); if (d < bd) { bd = d; best = z; } }
  if (best) { GT.mark = best; if (gtBig(best) || GT.ph === 'foot') return; }
  if (GT.hold) return;   /* a second finger may mark a zombie; the first keeps the wheel */
  GT.pid = id; GT.hold = GT.ph === 'drive' ? { ...p } : null; const w = unproject(p.x, p.y); gtOut(w, .8); gtKeep(w); const at = GT.ph === 'foot' && GT.box.gates.find((q) => dist(q, w) < 1.4); if (at) { GT.home = at; GT.goal = null; } else GT.goal = w; GT.tap = { w: { ...w }, t: performance.now() }; }
function gtMove(p) { if (GT.hold) { GT.hold.x = p.x; GT.hold.y = p.y; } }
function gtUp() { if (GT.hold) { const w = unproject(GT.hold.x, GT.hold.y); gtOut(w, .8); gtKeep(w); GT.goal = w; GT.hold = null; } }
function gtCam(now) { const t = GT.t, on = GT.ph === 'foot' || GT.ph === 'end' ? GT.crew.filter((s) => s.hp > 0 && !s.gtIn && !s.gtRide && !s.gtDrive && s.mode !== 'away') : [], f = on.length ? { x: on.reduce((a, s) => a + s.w.x, 0) / on.length, y: on.reduce((a, s) => a + s.w.y, 0) / on.length } : t.w, ld = on.length ? 0 : t.v * 16, z = GT.zoom || (GT.zoom = Math.max(.8, Math.min(1.3, Math.min(VW, VH) / 400)));
  const g = { x: f.x + Math.cos(t.yaw) * ld, y: f.y + Math.sin(t.yaw) * ld }, k = now || !GT.cam ? 1 : 1 - Math.pow(.02, Math.min(.1, (performance.now() - GT.camT) / 1000)); GT.camT = performance.now(); GT.cam = GT.cam ? { x: GT.cam.x + (g.x - GT.cam.x) * k, y: GT.cam.y + (g.y - GT.cam.y) * k } : g;
  cam.z = z; const px = (GT.cam.x - GT.cam.y) * BASE_TW / 2 * z, py = (GT.cam.x + GT.cam.y) * BASE_TH / 2 * z; cam.x = -px; cam.y = VH * .52 - ORIGIN_Y - py; }
/* ---- what the player sees ---- */
function gtCss() {
  if (!$('gtCss')) { const c = document.createElement('style'); c.id = 'gtCss'; c.textContent = `html.gtOn body *:not(canvas):not(:has(canvas)):not(#gt):not(#gt *):not(#worldLoad):not(#worldLoad *):not(#crash):not(#crash *){visibility:hidden!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
    #gt{position:fixed;inset:0;z-index:70;pointer-events:none;font:700 15px Manrope,Nunito,sans-serif;color:#fff;overflow:hidden;user-select:none;-webkit-user-select:none}#gt button{font:inherit;color:inherit;border:0;pointer-events:auto;touch-action:manipulation}
    #gt .top{position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 10px);display:flex;gap:8px;align-items:stretch}#gt .box{flex:1;min-height:48px;background:#161a21e8;border:1px solid #ffffff2b;border-radius:17px;padding:9px 14px;display:grid;grid-template-columns:auto 1fr;gap:5px 10px;align-items:center;font-size:13px}#gt .bar{height:9px;border-radius:5px;background:#ffffff26;overflow:hidden}#gt .bar i{display:block;height:100%;width:100%;border-radius:5px;background:#ffb340}#gt .bar.f i{background:#8fd0ff}#gt .bar.low i{background:#ff6e62}
    #gt .wv{min-width:58px;border-radius:17px;background:#161a21e8;border:1px solid #ffffff2b;display:grid;place-content:center;text-align:center;font-size:17px;font-weight:800;line-height:1.1}#gt .wv small{display:block;font-size:12px;font-weight:700;color:#c5cbd6}#gt .rb{width:48px;min-height:48px;border-radius:17px;background:#161a21e8;border:1px solid #ffffff2b;font-size:17px}
    #gt .news{position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 76px);transform:translateX(-50%);max-width:min(430px,calc(100vw - 24px));width:max-content;background:#161a21e0;border:1px solid #ffffff2b;border-radius:15px;padding:8px 14px;line-height:1.25;text-align:center;transition:opacity .3s}#gt .news.hot{border-color:#ff8a78}
    #gt .card{position:absolute;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom) + 20px);margin:auto;max-width:430px;background:#161a21f2;border:1px solid #ffffff33;border-radius:26px;padding:20px;pointer-events:auto;font-weight:600;line-height:1.4}#gt .card h2{margin:0 0 6px;font-size:25px;font-weight:800;line-height:1.15}#gt .card p{margin:0 0 12px;color:#dbe0e8}#gt .card button+button{background:#ffffff1f;color:#fff;margin-top:8px}#gt .card button{width:100%;min-height:52px;border-radius:17px;font-weight:800;}#gt .card button[data-g=go]{background:#c6ff4d;color:#1c2410}#gt:has(.card) .rb{visibility:hidden}@media (max-height:480px){#gt .top{left:0;right:0;margin:auto;width:min(536px,calc(100vw - 24px))}#gt .news{top:auto;bottom:calc(env(safe-area-inset-bottom) + 12px)}}`; document.head.appendChild(c); }
}
function gtDom() { gtCss();
  let o = $('gt'); if (o) o.remove(); o = document.createElement('div'); o.id = 'gt'; o.innerHTML = '<div class="top"><div class="box"><span>Truck</span><div class="bar t"><i></i></div><span>Fence</span><div class="bar f"><i></i></div></div><div class="wv"><small>Wave</small><b></b></div><button class="rb" id="gtPause" aria-label="Pause">⏸</button></div><div class="news" style="opacity:0"></div>'; document.body.appendChild(o);
  $('gtPause').onclick = gtPause; gtDom.card = null;
}
const gtGone = (x, y) => GT.trees.has(x + ',' + y) || ((x < GT.box.x0 || x >= GT.box.x1 || y < GT.box.y0 || y >= GT.box.y1) && (x * 7 + y * 13 + x * y) % 5 < 3);   /* flattened, or thinned out so the truck and the dead can be seen */
const gtSum = () => `${GT.ran} run over, ${GT.shot} shot.`, gtNm = (i) => GT.crew[i].name.split(' ')[0];
const GT_CARDS = {
  start: () => ['Gun truck', `Keep them off the fence.<br>Hold to drive. Run them over.<br>Tap a zombie to aim.<br>Repair at a gate.`, 'Drive'],
  pause: () => ['Paused', '', 'Go on'],
  won: () => ['The town is safe', `${gtSum()}${GT.best > 2 ? ` Best run: ${GT.best} in a row.` : ''}`, 'Play again'],
  fence: () => ['The fence fell', `They are in the town. ${gtSum()}`, 'Try again'],
  home: () => { const d = GT.crew.find((s) => !s.gtIn); return ['The truck is wrecked', `${d ? `${esc(d.name.split(' ')[0])} is down out there.` : `${esc(gtNm(0))} and ${esc(gtNm(1))} made it home.`} ${gtSum()}`, 'Try again']; },
  down: () => ['Nobody made it back', `${esc(gtNm(0))} and ${esc(gtNm(1))} are down. ${gtSum()}`, 'Try again'] };
function gtDraw() {   /* every drawn frame, over the 3D town */
  const now = performance.now(), t = GT.t; gtCam();
  for (const f of floats) { if (!f.a0) { f.a0 = f.a; f.dx = 1; f.t0 = now; } f.a = f.a0 - (now - f.t0) * .06; } for (let i = floats.length - 1; i >= 0; i--) if (floats[i].a <= 0) floats.splice(i, 1);
  for (let i = shots.length - 1; i >= 0; i--) if (--shots[i].t <= 0) shots.splice(i, 1);
  const tw = BASE_TW / 2 * cam.z, th = BASE_TH / 2 * cam.z, oval = (w, r, col, a, lw) => { const p = project(w.x, w.y); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * tw * 1.4, r * th * 1.4, 0, 0, 7); ctx.stroke(); };
  ctx.save(); GT.fx = GT.fx.filter((f) => now - f.t < 1300); for (const f of GT.fx) { if (f.k) continue;   /* the 3D view drew it */ const k = (now - f.t) / 1300, p = project(f.w.x, f.w.y); ctx.globalAlpha = .5 * (1 - k); ctx.fillStyle = '#5b5752'; ctx.beginPath(); ctx.arc(p.x + k * 9, p.y - 26 * cam.z - k * 48 * cam.z, f.r * (1 + k * 1.6) * cam.z, 0, 7); ctx.fill(); }
  if (GT.goal && (GT.ph === 'drive' || GT.ph === 'foot')) { oval(GT.goal, .3 + .04 * Math.sin(now / 130), '#c6ff4d', .9, 3); }
  if (GT.mark && GT.mark.hp > 0) oval(GT.mark.w, gtBig(GT.mark) ? .5 : .34, '#ff6e62', 1, 3.5);
  for (const z of S.z) if (z.hp > 0 && gtBig(z) && z.hp < z.max) { const p = project(z.w.x, z.w.y), y = p.y - CHAR_H * TWs() * 1.75, w = 46; ctx.globalAlpha = 1; ctx.fillStyle = '#000a'; ctx.fillRect(p.x - w / 2 - 1.5, y - 1.5, w + 3, 8); ctx.fillStyle = '#ff6e62'; ctx.fillRect(p.x - w / 2, y, w * z.hp / z.max, 5); }
  if (GT.ph === 'foot') for (const s of GT.crew) if (s.hp > 0 && !s.gtIn) { const p = project(s.w.x, s.w.y), y = p.y - CHAR_H * TWs() * 1.2, w = 38; ctx.globalAlpha = 1; ctx.fillStyle = '#000a'; ctx.fillRect(p.x - w / 2 - 1.5, y - 1.5, w + 3, 8); ctx.fillStyle = '#8be28f'; ctx.fillRect(p.x - w / 2, y, w * s.hp / s.max, 5); }
  /* a gate that can mend, and which way the dead are when none is in sight */
  ctx.textAlign = 'center'; ctx.font = '800 15px Manrope, sans-serif'; const lab = (w, s, col) => { const p = project(w.x, w.y), W = ctx.measureText(s).width / 2 + 10; ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(p.x - W, p.y - 74 * cam.z - 14, W * 2, 27, 13); ctx.fill(); ctx.fillStyle = '#1c2410'; ctx.fillText(s, p.x, p.y - 74 * cam.z + 5); };
  const seen = (w) => { const p = project(w.x, w.y); return p.x > 10 && p.x < VW - 10 && p.y > Math.min(120, VH * .2) && p.y < VH - 10; }, arrow = (w, col, txt) => { const p = project(w.x, w.y), cx = VW / 2, cy = VH * .54, a = Math.atan2(p.y - cy, p.x - cx), rx = VW / 2 - 30, ry = Math.max(VH / 2 - 150, VH * .32), k = Math.min(rx / Math.max(.01, Math.abs(Math.cos(a))), ry / Math.max(.01, Math.abs(Math.sin(a)))), x = cx + Math.cos(a) * k, y = cy + Math.sin(a) * k; ctx.save(); ctx.translate(x, y); ctx.globalAlpha = .95; if (txt) { ctx.fillStyle = col; ctx.font = '800 14px Manrope, sans-serif'; ctx.fillText(txt, -Math.cos(a) * 26, 5 - Math.sin(a) * 24); } ctx.rotate(a); ctx.fillStyle = col; ctx.strokeStyle = '#000b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); };
  if (GT.ph === 'drive') { const near = GT.box.gates.slice().sort((a, b) => dist(a, t.w) - dist(b, t.w))[0]; if (t.hp < 70) { if (seen(near)) lab(near, t.mend ? 'Repairing' : 'Repair', '#c6ff4d'); else if (t.hp < 45) arrow(near, '#c6ff4d', '🔧'); }
    const Z = gtAlive(); if (Z.length && !Z.some((z) => seen(z.w))) { const z = Z.reduce((a, b) => (dist(b.w, t.w) < dist(a.w, t.w) ? b : a)); arrow(z.w, '#ff6e62', '' + Z.length); } }
  if (GT.ph === 'foot' && GT.home) { if (seen(GT.home)) lab(GT.home, 'Gate', '#c6ff4d'); else arrow(GT.home, '#c6ff4d', ''); }
  ctx.restore(); ctx.globalAlpha = 1; for (const f of floats) floatCozy(f, project(f.w.x, f.w.y));
  const o = $('gt'); if (!o) return; const q = (s) => o.querySelector(s), put = (el, k, v) => { if (el.style[k] !== v) el.style[k] = v; }; put(q('.bar.t i'), 'width', Math.round(t.hp / GTC.hp * 100) + '%'); q('.bar.t').classList.toggle('low', t.hp < 35); put(q('.bar.f i'), 'width', Math.round(GT.fence / GTC.fence * 100) + '%'); q('.bar.f').classList.toggle('low', GT.fence < GTC.fence * .35);
  { const w = Math.max(1, GT.wave + 1) + '/' + GTW.length, b = q('.wv b'); if (b.textContent !== w) b.textContent = w; } { const n = q('.news'), N = GT.news, on = N && !GT.card && now - N.at < 4200; if (on && n.textContent !== N.t) n.textContent = N.t; n.classList.toggle('hot', !!(N && N.hot)); put(n, 'opacity', on ? '1' : '0'); }
  if (gtDom.card !== GT.card) { gtDom.card = GT.card; const c0 = q('.card'); if (c0) c0.remove(); if (GT.card) { const C = GT_CARDS[GT.card](), c = document.createElement('div'); c.className = 'card'; const was = GT.card, more = (was === 'pause' ? '<button data-g="again">Start over</button>' : '') + (window.ZH_TRUCK || was === 'start' ? '' : '<button data-g="leave">Leave</button>'); c.innerHTML = `<h2>${C[0]}</h2>${C[1] ? `<p>${C[1]}</p>` : ''}<button data-g="go">${C[2]}</button>${more}`; o.appendChild(c); const at = now;
    c.querySelectorAll('button').forEach((b) => { b.onclick = () => { if (performance.now() - at < (was === 'pause' ? 150 : 500)) return; SFX('click'); if (b.dataset.g === 'leave') { location.reload(); return; }   /* nothing was saved: the test town comes back as it was last saved */
      GT.pause = false; if (was === 'pause' && b.dataset.g === 'go') { GT.card = null; return; } if (was !== 'start') { const m = gtStart(); if (m !== 'Gun truck') return; } GT.ph = 'drive'; GT.card = null; gtNews(`${gtNm(0)} drives. ${gtNm(1)} shoots.`); }; }); } }
}
function gtWait() { if (townIn && worldOK && !titleOn) { gtArm = false; if (testTown()) gtStart(); } }

