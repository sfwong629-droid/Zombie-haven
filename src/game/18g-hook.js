/* ---------------- 28 Dec: a hook on the truck, and a school bus to haul home (Sik Fai, on the card "Which one should I build as a small private test first?": "War truck hook, then haul a bus home") ----------------
   Only on a page with window.ZH_HOOK, in the test town. The Pickup Truck of 18c-truck.js drives as it always does; HK is what lies about outside and what hangs on its rope.
     hook  one button. It takes the nearest thing in reach (a ring shows which), winds the rope in, and lets go again with the same button
     rope  what is towed has weight: it slides, swings wide in a turn, slows the truck, and knocks down whoever it hits
     dead  they grab what is towed and hang on, which slows it. A swing or the fence scrapes them off; the riders shoot them
     bus   through any gate with nobody hanging on. The truck drives itself in, then the player says where the bus stands: a home for six
     cars  scrap at a gate, or something to swing. A Brute can be dragged for a while, then it tears loose */
const HKC = { reach: 3.1, rope: .85, reel: .035, tail: .62, k: .09, c: .32, slack: .3, hang: 6, slow: .1, grab: 2.6, shake: .026, hit: .014, drag: 420, scrap: 12, most: 24 };
const HKB = { bus: { m: 1.5, L: .94, W: .29, cap: .64 }, car: { m: .8, L: .56, W: .26, cap: .92 }, brute: { m: 1, L: .34, W: .22, cap: .85 } };   /* weight, half its length and width, and how much of its speed the truck keeps */
var HK = null, hkArm = !!window.ZH_HOOK;
const hkBody = (k, x, y, yaw, o) => ({ k, ...HKB[k], w: { x, y }, yaw, vx: 0, vy: 0, om: 0, hp: 1, ...o });
const hkAt = (b, lx, ly) => { const c = Math.cos(b.yaw), n = Math.sin(b.yaw); return { x: b.w.x + c * lx - n * ly, y: b.w.y + n * lx + c * ly }; };
const hkIn = (b, w) => { const c = Math.cos(b.yaw), n = Math.sin(b.yaw), dx = w.x - b.w.x, dy = w.y - b.w.y; return { x: dx * c + dy * n, y: dy * c - dx * n }; };
const hkVel = (b, w) => ({ x: b.vx - b.om * (w.y - b.w.y), y: b.vy + b.om * (w.x - b.w.x) });
const hkTail = () => ({ x: GT.t.w.x - Math.cos(GT.t.yaw) * HKC.tail, y: GT.t.w.y - Math.sin(GT.t.yaw) * HKC.tail });
const hkEnd = (b) => hkAt(b, b.s * b.L, 0);   /* where the hook holds */
const hkHung = () => S.z.filter((z) => z.hk && z.hp > 0);
const hkDrive = () => !!(GT && GT.real && GT.ph === 'drive' && !GT.auto);
function hkNear() {   /* what the hook would take now */
  if (!hkDrive()) return null; const p = hkTail(); let best = null, bd = HKC.reach;
  for (const b of HK.things) { if (b.gone || b.parked) continue; const d = Math.min(dist(hkAt(b, b.L, 0), p), dist(hkAt(b, -b.L, 0), p)); if (d < bd) { bd = d; best = b; } }
  for (const z of S.z) { if (z.type !== 'brute' || z.gtF || z.hp <= 0 || !trkSees(z) || z.hkNo > tick) continue; const d = dist(z.w, p) + .4; if (d < bd) { bd = d; best = z; } } return best; }
function hkTap() {   /* the button */
  if (!hkDrive() || GT.card || GT.pause || HK.fly) return; if (HK.on) { hkLet(); SFX('click'); return; } const q = hkNear(); if (!q) return; HK.fly = { t: 0, q }; SFX('cata_loose', GT.t.w); }
function hkCatch(q) {
  let b = q; if (q.type) { b = hkBody('brute', q.w.x, q.w.y, 0, { z: q, t0: tick }); const p = hkTail(); b.yaw = Math.atan2(p.y - q.w.y, p.x - q.w.x); q.hkd = 1; q.on = 0; q.target = null; q.path = null; }
  const p = hkTail(); b.s = dist(hkAt(b, b.L, 0), p) <= dist(hkAt(b, -b.L, 0), p) ? 1 : -1; b.rope = Math.max(HKC.rope, dist(hkEnd(b), p)); HK.on = b; SFX('hit_metal', b.w); GT.t.hitT = 8;
  if (b.k === 'bus') { if (!HK.saw.bus) { HK.saw.bus = 1; gtNews('Tow it to a gate.'); } hkMore(5); } else if (b.k === 'car' && !HK.saw.car) { HK.saw.car = 1; gtNews('Swing it at them, or tow it home for scrap.'); } }
function hkLet() {   /* the rope is off; what it held slides on */
  const b = HK.on; HK.on = null; HK.fly = null; for (const z of S.z) if (z.hk) hkDrop(z); if (!b) return;
  if (b.z) { const z = b.z; delete z.hkd; z.hkNo = tick + 300; z.stunT = z.downTo = tick + 60; z.layT = 0; z.downT = tick - 36; } else if (!HK.things.includes(b)) HK.things.push(b); }
function hkDrop(z) { z.hk = null; z.on = 0; z.target = null; z.path = null; z.mode = 'idle'; z.stateTicks = 30; }
function hkThrow(z, vx, vy, hit, lie) {   /* off its feet and down for a moment; hurt, seldom killed */
  z.hk = null; z.on = 0; z.target = null; z.path = null; const kill = z.hp <= hit; if (!kill) z.hp -= hit; z.hitT = 9; z.hkT = tick + 50; zNum(z, null, hit, '', '#ffcf6a', 45); const d = Math.hypot(vx, vy) || 1, v = Math.min(.05, d) / d;
  z.gtF = { vx: vx * v, vy: vy * v, t: 0, n: 20, h: .3 + Math.min(.35, d * 6), r: (rnd() < .5 ? -1 : 1) * 1.45, kill: kill ? 1 : 0, lie }; if (kill && GT) GT.ran++; }
/* ---- the rope and the weight on it ---- */
function hkPush(b, w, fx, fy) { const rx = w.x - b.w.x, ry = w.y - b.w.y, I = b.m * (b.L * b.L + b.W * b.W) * .45; b.vx += fx / b.m; b.vy += fy / b.m; b.om += (rx * fy - ry * fx) / I; }
function hkMove(b) {   /* one tick of anything that can slide */
  const on = HK.on === b, home = on && GT && GT.ph === 'in'; if (!on && Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.om) < 2e-4) { b.vx = b.vy = b.om = 0; return; }
  if (on) { const P = hkTail(), H = hkEnd(b), dx = P.x - H.x, dy = P.y - H.y, d = Math.hypot(dx, dy) || .001; b.rope = Math.max(HKC.rope, b.rope - HKC.reel);
    if (d > b.rope) { const nx = dx / d, ny = dy / d, v = hkVel(b, H), tv = { x: Math.cos(GT.t.yaw) * GT.t.v, y: Math.sin(GT.t.yaw) * GT.t.v }, f = Math.max(0, HKC.k * (d - b.rope) + HKC.c * ((tv.x - v.x) * nx + (tv.y - v.y) * ny)); hkPush(b, H, nx * f, ny * f); } }
  const c = Math.cos(b.yaw), n = Math.sin(b.yaw), roll = b.z ? .9 : .985, side = home ? .7 : b.z ? .9 : .93; let vf = (b.vx * c + b.vy * n) * roll, vs = (b.vy * c - b.vx * n) * side; b.vx = c * vf - n * vs; b.vy = n * vf + c * vs; b.om *= home ? .8 : .9; b.om = Math.max(-.07, Math.min(.07, b.om));
  { const v = Math.hypot(b.vx, b.vy); if (v > .11) { b.vx *= .11 / v; b.vy *= .11 / v; } } b.w = { x: b.w.x + b.vx, y: b.w.y + b.vy }; b.yaw += b.om; b.side = vs;
  if (on) { const P = hkTail(), H = hkEnd(b), d = dist(P, H), far = d - b.rope - HKC.slack; if (far > 0) { const x = (P.x - H.x) / d * far, y = (P.y - H.y) / d * far; b.w.x += x; b.w.y += y; } }
  if (home) hkLane(b); else hkBump(b);
  if (GT && GT.t && GT.ph !== 'wreck') for (const u of [.3, -.3]) for (const l of [-.66, 0, .66]) { const p = hkAt(b, l * b.L, 0), q = { x: GT.t.w.x + Math.cos(GT.t.yaw) * u, y: GT.t.w.y + Math.sin(GT.t.yaw) * u }, dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || .001, m = b.W + .34 - d; if (m > 0) { b.w.x += dx / d * m * .5; b.w.y += dy / d * m * .5; hkPush(b, p, dx / d * m * .05, dy / d * m * .05); if (GT.ph === 'drive' && !HK.on) GT.t.v *= .9; } }   /* it runs up on the truck, or the truck shoves it */
  if (!b.z) for (const l of [-.7, 0, .7]) { const p = hkAt(b, l * b.L, 0), x = Math.floor(p.x), y = Math.floor(p.y), k = x + ',' + y; if (GT && isTreeSpot(x, y) && !GT.trees.has(k) && !gtGone(x, y) && Math.hypot(b.vx, b.vy) > .008) { GT.trees.add(k); S.nodeVer = (S.nodeVer || 0) + 1; b.vx *= .7; b.vy *= .7; SFX('chop', p); gtPuff(p, 3); } }
  if (!b.z && tick % 5 === 0 && Math.abs(vs) > .012) gtPuff(hkAt(b, -b.L * .6, 0), 1); }
function hkBump(b) {   /* the fence, and the edge of the land */
  const box = (GT && GT.box) || trkBox(), keep = GT; if (!GT) GT = { box };   /* gtOut asks the truck for the fence */
  for (const l of [-1, 0, 1]) { const p = hkAt(b, l * (b.L - b.W * .5), 0), q = { ...p }; const hit = gtOut(q, b.W + .1); gtKeep(q); const dx = q.x - p.x, dy = q.y - p.y; if (Math.abs(dx) + Math.abs(dy) < 1e-6) continue; b.w.x += dx; b.w.y += dy; const v = hkVel(b, p), d = Math.hypot(dx, dy), nx = dx / d, ny = dy / d, into = v.x * nx + v.y * ny;
    if (into < 0) { hkPush(b, p, -into * nx * b.m * .75, -into * ny * b.m * .75); b.vx *= .96; b.vy *= .96; if (hit && keep && Math.hypot(v.x, v.y) > .012) { hkScrape(b, nx, ny); if (into < -.012 && !(HK.bangT > tick)) { HK.bangT = tick + 25; SFX('wall_metal', p); gtPuff(p, 3); } } } }
  if (!keep) GT = null; }
function hkScrape(b, nx, ny) { for (const z of hkHung()) { const dx = z.w.x - b.w.x, dy = z.w.y - b.w.y, c = Math.cos(b.yaw), n = Math.sin(b.yaw), ly = dy * c - dx * n; if (-n * ly * nx + c * ly * ny < -.1) hkThrow(z, nx * .02 - b.vx, ny * .02 - b.vy, 18, 70); } }   /* between it and the fence */
function hkLane(b) {   /* in through the gate behind the truck: it is led to the middle of the gate, so it never cuts the post */
  const g = GT.gate, V = Math.abs(g.ix - g.x) > Math.abs(g.iy - g.y), o = V ? 'y' : 'x', l = V ? 'x' : 'y', near = Math.abs(b.w[l] - (g[l] + g['i' + l]) / 2); if (near > 1.7) return; const k = near < 1.2 ? .35 : .12; b.w[o] += (g[o] - b.w[o]) * k; const a = V ? (g.ix > g.x ? 0 : Math.PI) : g.iy > g.y ? Math.PI / 2 : -Math.PI / 2, t = gtTurn(b.yaw, b.s > 0 ? a : a + Math.PI); b.yaw += t * k; b.om *= .5; }
/* ---- the dead and what is towed ---- */
function hkHits(b) {   /* what it runs into goes down; what is slower than that is only pushed aside */
  const wake = Math.hypot(b.vx, b.vy) + Math.abs(b.om) * b.L; if (wake < .004) return;
  for (const z of S.z) { if (z === b.z || z.hk || z.hkd || z.gtF || !trkSees(z) || z.downTo > tick) continue; const dx = z.w.x - b.w.x, dy = z.w.y - b.w.y; if (dx > 1.6 || dx < -1.6 || dy > 1.6 || dy < -1.6) continue; const p = hkIn(b, z.w), r = gtBig(z) ? .3 : .18, ox = b.L + r - Math.abs(p.x), oy = b.W + r - Math.abs(p.y); if (ox <= 0 || oy <= 0) continue;
    const c = Math.cos(b.yaw), n = Math.sin(b.yaw), end = ox < oy, e = end ? Math.sign(p.x) || 1 : Math.sign(p.y) || 1, nx = end ? c * e : -n * e, ny = end ? n * e : c * e, v = hkVel(b, z.w), into = v.x * nx + v.y * ny;
    if (into > HKC.hit && !(z.hkT > tick)) { const hit = Math.round((8 + 20 * Math.min(1, into / .05)) * (b.k === 'bus' ? 1.2 : 1)), big = gtBig(z); SFX('ram', z.w); if (big) { z.hp -= hit; z.hitT = 9; z.hkT = tick + 40; zNum(z, null, hit, '', '#ffcf6a', 45); if (z.type !== 'boss') z.stunT = tick + 40; trkDead(z); b.vx *= .6; b.vy *= .6; } else { hkThrow(z, v.x * .8 + nx * .015, v.y * .8 + ny * .015, hit, 80); b.vx *= .985; b.vy *= .985; } HK.bowl = tick - (HK.bowlT || -999) < 80 ? HK.bowl + 1 : 1; HK.bowlT = tick; if (HK.bowl > 2) gtFloat(z.w, 'x' + HK.bowl, '#ffd66b'); continue; }
    const m = Math.min(end ? ox : oy, .06); moveSlide(z, { x: z.w.x + nx, y: z.w.y + ny }, m); } }
function hkZed(z) {   /* from trkStep: true while it is dragged, hangs on, or goes for what is towed */
  if (z.hkd) { z.moving = false; return true; } if (z.hk) { z.stateTicks = 9999; if (z.cool > 0) z.cool--; return true; }
  const b = HK.on; if (!b || b.z || b.k !== 'bus' || !GT || GT.ph !== 'drive' || gtBig(z) || z.human || z.held || z.hkT > tick || !trkSees(z)) return false;
  const p = hkIn(b, z.w), q = { x: Math.max(-b.L, Math.min(b.L * .8, p.x)), y: Math.max(-b.W, Math.min(b.W, p.y)) }, d = Math.hypot(p.x - q.x, p.y - q.y); if (d > HKC.grab || (d > .5 && dist(GT.t.w, z.w) < d)) return false; const L = hkHung();
  if (d < .24 && L.length < HKC.hang) { const back = p.x < -b.L * .9, s = p.y >= 0 ? 1 : -1, lx = back ? -b.L - .14 : q.x, ly = back ? Math.max(-b.W * .7, Math.min(b.W * .7, p.y)) : s * (b.W + .13); if (!L.some((o) => Math.hypot(o.hk.x - lx, o.hk.y - ly) < .26)) { z.hk = { x: lx, y: ly, t: tick }; z.on = 1; z.mode = 'zattack'; z.moving = false; z.path = null; z.target = b; SFX('hit_fist', z.w); if (!HK.saw.grab) { HK.saw.grab = 1; gtNews('They grab on! Swing it to shake them off.', true); } return true; } }
  z.on = 1; z.mode = 'zchase'; z.target = b; z.moving = true; z.path = null; z.stateTicks = 30; moveSlide(z, hkAt(b, q.x, q.y), zDef(z).chase * 1.1 * (isNight() ? 1 : .8)); return true; }
function hkHang(b) {   /* those who hold on go where it goes, until it swings */
  for (const z of S.z) { if (!z.hk) continue; if (z.hp <= 0) { z.hk = null; continue; } if (!b || z.gtF) { hkDrop(z); continue; } z.w = hkAt(b, z.hk.x, z.hk.y); z.moving = false; z.mode = 'zattack'; z.target = { w: Math.abs(z.hk.x) > b.L ? { ...b.w } : hkAt(b, z.hk.x, 0), hp: 1 };
    const v = hkVel(b, z.w), s = Math.abs(v.y * Math.cos(b.yaw) - v.x * Math.sin(b.yaw)); if (tick - z.hk.t > 25 && s > HKC.shake) hkThrow(z, v.x, v.y, 14, 70); } }
function hkMore(n) {   /* the noise brings a few more */
  const alive = S.z.filter((z) => z.hp > 0 && !z.zoo).length; n = Math.min(n, HKC.most - alive); const t = GT.t.w; for (let i = 0, k = 0; i < n && k < 40; k++) { const a = rnd() * 6.283, w = { x: t.x + Math.cos(a) * 6.8, y: t.y + Math.sin(a) * 6.8 }; gtKeep(w); if (fenceGap(w) < 1 || dist(w, t) < 4.5) continue; hkSpawn(rnd() < .2 ? 'runner' : 'walker', w); S.z[S.z.length - 1].on = 1; i++; } }
function hkSpawn(kind, w) { spawn(null, null, kind); const z = S.z[S.z.length - 1]; z.w = { ...w }; z.siege = false; z.mode = 'idle'; z.stateTicks = 60 + rnd() * 90; }
/* ---- every tick, after trkTick ---- */
function hkTick() {
  const D = GT && GT.real && GT.ph === 'drive', b = HK.on; if (D) GT.still = 0;   /* it never heads home by itself */
  if (HK.fly) { const f = HK.fly, q = f.q; if (!D || (q.type && q.hp <= 0)) HK.fly = null; else if (++f.t >= 12) { HK.fly = null; if (dist(q.w, GT.t.w) < HKC.reach + 1.6) hkCatch(q); } }
  if (HK.on && !(D || (GT && GT.real && GT.ph === 'in'))) hkLet();
  if (HK.on) { const o = HK.on, hung = hkHung().length, taut = dist(hkTail(), hkEnd(o)) > o.rope - .05; if (D && taut && !o.z && GT.t.v > (HK.v0 || 0)) GT.t.v = HK.v0 + (GT.t.v - HK.v0) * .55;   /* it takes a while to get going */ if (D && taut) GT.t.v = Math.min(GT.t.v, GTC.v * (GT.vk || 1) * o.cap * Math.max(.5, 1 - hung * HKC.slow));
    if (o.z) { const z = o.z; z.stunT = tick + 40; if (z.hp <= 0) { HK.on = null; delete z.hkd; } else if (tick - o.t0 > HKC.drag) { gtNews('The Brute tore loose!', true); hkLet(); } else if (tick % 30 === 0 && Math.hypot(o.vx, o.vy) > .01) { z.hp -= 4; z.hitT = 6; if (z.hp <= 0) { HK.on = null; delete z.hkd; trkDead(z); } } } }
  HK.v0 = GT && GT.t ? GT.t.v : 0;
  for (const o of HK.on && HK.on.z ? [HK.on, ...HK.things] : HK.things) { if (o.gone || o.parked) continue; hkMove(o); hkHits(o); } hkHang(HK.on && !HK.on.z ? HK.on : null);
  if (HK.on && HK.on.z) { const o = HK.on, z = o.z; z.w = { ...o.w }; z.moving = false; z.layT = tick + 30; z.downTo = z.stunT = tick + 125; z.downT = tick - 39; }
  if (D && HK.on && !HK.on.z) { const g = GT.box.gates.filter(trkIn).find((q) => dist(q, GT.t.w) < .95); if (g && HK.on.rope <= HKC.rope + .01) { if (HK.on.k === 'car') { if ((HK.gateT = (HK.gateT || 0) + 1) > 40) hkScrap(); } else if (hkMay()) { GT.home = g; trkHome(false); } } else HK.gateT = 0; }
  if (HK.on && HK.on.k === 'bus' && GT && GT.ph === 'in') { const o = HK.on, g = GT.gate; HK.inT = (HK.inT || 0) + 1; if (GT.way) GT.way.f = .8; if ((fenceGap(o.w) <= 0 && dist(o.w, { x: g.ix, y: g.iy }) > .9) || HK.inT > 900) hkPark(); }
  if (HK.wait && !moving) { const n = world.buildings.find((q) => q.type === 'schoolbus'); if (n) { HK.wait = 0; document.documentElement.classList.remove('hkPlace'); for (const o of HK.things) if (o.k === 'bus') o.gone = 1; HK.roll = { b: n, t: 0 }; hkHome(n); $('yesBuild').textContent = 'Build'; $('noBuild').style.visibility = ''; banner('🚌 School Bus · 6 beds'); } }
  if (HK.roll && ++HK.roll.t === 46) { const n = HK.roll.b; SFX('barrel_land', { x: n.x + n.w / 2, y: n.y + n.h / 2 }); HK.dust = { x: n.x + n.w / 2, y: n.y + n.h / 2 }; } if (HK.roll && HK.roll.t > 70) HK.roll = null;
}
const hkMay = () => { if (!hkHung().length) return true; if (!(HK.sayT > tick)) { HK.sayT = tick + 240; gtNews('Shake them off first.', true); } return false; };   /* nobody rides in on it */
function hkGate() {   /* from trkHome, at the gate on the way home: false while the bus cannot come in. A car is scrap there, and a Brute is never let in */
  const o = HK.on; HK.fly = null; if (!o) return true; if (o.k === 'bus') return hkMay(); if (o.z) hkLet(); else hkScrap(); return true; }
function hkScrap() { const o = HK.on; HK.on = null; o.gone = 1; S.mat += HKC.scrap; gtFloat(o.w, `+${HKC.scrap} scrap`, '#c6ff4d'); gtPuff(o.w, 8); SFX('get_scrap', o.w); ui(); }
function hkHome(n) {   /* people move in at once: first those without a bed of their own, then out of the tents */
  fillBeds(n); for (const t of world.buildings) if (t.type === 'tent') while ((t.res || []).length && n.res.length < cap(n)) n.res.push(t.res.pop()); }
/* ---- the bus is in: the player says where it stands ---- */
function hkPark() {
  const o = HK.on, g = GT.gate, d = DEFS.schoolbus; HK.on = null; HK.inT = 0; o.parked = 1; o.vx = o.vy = o.om = 0; let at = null, bd = 1e9; const B = fenceBox();
  for (let r = 0; r < 2; r++) { const e = Wd.rotDef(d, r); for (let x = Math.floor(B.x0) + 1; x + e.w < B.x1; x++) for (let y = Math.floor(B.y0) + 1; y + e.h < B.y1; y++) { const c = { x: x + e.w / 2, y: y + e.h / 2 }, q = dist(c, o.w) + (r ? .5 : 0); if (q < bd && dist(c, { x: g.ix, y: g.iy }) > 2.2 && Wd.placementCheck(world, x, y, e, null).ok) { bd = q; at = { x, y, rot: r, w: e.w, h: e.h }; } } }
  GT.auto = 1; GT.autoT = tick; trkOff();   /* the crew take the truck to its bay by themselves */
  if (!at) { o.parked = 0; say('No room for the bus. Clear a 2×1 spot.'); return; }
  const b = { type: 'schoolbus', ...at, q: d.q, a: d.a, staff: null }; world.buildings.push(b); HK.wait = 1; document.documentElement.classList.add('hkPlace'); moveBuilding(b); $('yesBuild').textContent = 'Place'; $('noBuild').style.visibility = 'hidden';   /* it has to stand somewhere */ cmdPill(false); trkPill(false);
  centerOn(at.x + 1, at.y + .5, Math.max(.9, cam.z)); }
/* ---- what the player sees ---- */
const HK_CSS = `html.hkOn #gt .wv,html.hkOn #gtAuto,html.hkOn #gt .box span:nth-of-type(2),html.hkOn #gt .bar.f{display:none}#gt #gtHook{position:absolute;right:14px;bottom:calc(env(safe-area-inset-bottom) + 26px);width:92px;height:92px;min-height:0;border-radius:50%;background:#c6ff4d;color:#1c2410;font-size:18px;font-weight:800;line-height:1.05;border:3px solid #0a0d1266}#gt #gtHook.off{opacity:.38}#gt #gtHook.let{background:#161a21e8;color:#fff;border-color:#ffffff40}#gt:has(.card) #gtHook{display:none!important}html.hkOn body:not(:has(> #cmdPill)):not(:has(#infoPanel.show)):not(:has(#eventModal:not(:empty):not(.live))) #trkPill:not(.au){display:block!important;bottom:calc(env(safe-area-inset-bottom,0px) + 112px)}html.hkPlace #nfBox{visibility:hidden!important}html.hkPlace #nfBox *{visibility:hidden!important}@media (max-height:480px){#gt #gtHook{width:80px;height:80px}html.hkPlace #dock,html.hkPlace #bottom,html.hkPlace #nBot,html.hkPlace #nTop,html.hkPlace #plaque{visibility:hidden!important}html.hkOn.hkPlace #confirmBar{bottom:calc(env(safe-area-inset-bottom,0px) + 8px)!important}}`;
function hkDom(o) { document.documentElement.classList.add('hkOn'); if (!$('hkCss')) { const c = document.createElement('style'); c.id = 'hkCss'; c.textContent = HK_CSS; document.head.appendChild(c); } const b = document.createElement('button'); b.id = 'gtHook'; b.textContent = 'Hook'; b.style.display = 'none'; b.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); hkTap(); }; o.appendChild(b); }
function hkOver(oval, lab, arrow, seen) {   /* from gtDraw */
  const btn = $('gtHook'), near = HK.on || HK.fly ? null : hkNear(), dr = hkDrive(); if (btn) { const s = HK.on ? 'Let go' : 'Hook'; if (btn.textContent !== s) btn.textContent = s; btn.classList.toggle('let', !!HK.on); btn.classList.toggle('off', !HK.on && !near); btn.style.display = dr && !GT.card ? '' : 'none'; } if (!dr) return;
  if (near) oval(near.w, (near.L || .4) + .12 + .04 * Math.sin(performance.now() / 130), '#c6ff4d', .95, 4);
  const bus = HK.things.find((o) => o.k === 'bus' && !o.gone && !o.parked), g = GT.box.gates.filter(trkIn).sort((a, b) => dist(a, GT.t.w) - dist(b, GT.t.w))[0];
  if (HK.on && !HK.on.z && g) { if (seen(g)) lab(g, 'Gate', '#c6ff4d'); else arrow(g, '#c6ff4d', 'Gate'); } else if (bus && !HK.on && !seen(bus.w)) arrow(bus.w, '#ffd23e', 'Bus'); }
/* ---- the test page: the test town by day, a bus and two cars outside, a few of the dead about; no cards or lessons ---- */
function hkWait() { if (!(townIn && worldOK && !titleOn)) return; hkArm = false; if (testTown()) hkTest(); }
function hkAgain() {   /* the truck is home: new wrecks and another Brute for the next drive */
  const B = fenceBox(); for (const o of HK.things) if (o.k === 'car' && o.gone && !(HK.roll)) { const n = hkBody('car', ...(o.col ? [B.x1 - 8, B.y0 - 4.2, .3] : [B.x1 + 3.4, B.y0 + 6, 1.1]), { col: o.col }); gtKeep(n.w); HK.things[HK.things.indexOf(o)] = n; }
  if (!S.z.some((z) => z.type === 'brute' && z.hp > 0)) { const w = { x: B.x1 + 4.5, y: B.y0 + 3.2 }; gtKeep(w); hkSpawn('brute', w); }
  for (let i = S.z.filter((z) => z.hp > 0 && !z.zoo).length; i < 10; i++) { const w = { x: B.x1 + 2 + rnd() * 3, y: B.y0 - 3 + rnd() * 14 }; gtKeep(w); hkSpawn('walker', w); } }
function hkTest() {
  { const l = $('lkBox'); if (l) l.remove(); } awayFrom = 0; eventQueue.length = 0; { const m = $('eventModal'); if (m) { m.innerHTML = ''; m.className = ''; } } modalOpen = false; closeP(); LES = null; for (const i of ['lesCard', 'lesRing', 'lesSpot']) { const e = $(i); if (e) e.remove(); }
  const K = ['rifle', 'crossbow', 'pistol', 'shotgun', 'bow']; let k = 0; for (const q of S.sv) if (isFighter(q)) { q.eq = { ...(q.eq || {}), weapon: K[k++ % K.length] }; q.dry = false; q.ammo = weaponOf(q).mag || 0; }
  S.z.length = 0; S.trip = S.dh = S.crisis = S.trader = null; S.hour = 10; S.nextBoss = S.day + 9; S.nextRaid = S.day + 9; S.veh = { ...(S.veh || {}), pickup: { wear: 0 } }; speedSet(1);
  const B = fenceBox(); if (!garages().length) { const d = DEFS.garage; let at = null, bd = 1e9; for (let x = Math.floor(B.x0) + 1; x < B.x1 - 2; x++) for (let y = Math.floor(B.y0) + 1; y < B.y1 - 2; y++) { const s = dist({ x, y }, { x: B.x1 - 7, y: B.y0 + 6 }); if (s < bd && Wd.placementCheck(world, x, y, d, null).ok) { bd = s; at = { x, y }; } } if (at) { world.buildings.push({ type: 'garage', ...at, w: d.w, h: d.h, rot: 0, q: d.q, a: d.a, staff: null }); Wd.bump(world); } }
  const X = B.x1, Y = B.y0; HK = { on: null, fly: null, saw: {}, things: [hkBody('bus', X + 3.6, Y - 4, 2.5), hkBody('car', X + 3.4, Y + 6, 1.1, { col: 0 }), hkBody('car', X - 8, Y - 4.2, .3, { col: 1 })] };
  for (const o of HK.things) gtKeep(o.w); const u = HK.things[0].w; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + rnd() * .4, r = 1.5 + rnd() * 2.6, w = { x: u.x + Math.cos(a) * r, y: u.y + Math.sin(a) * r }; gtKeep(w); if (fenceGap(w) > .8) hkSpawn(i % 5 === 4 ? 'runner' : 'walker', w); } for (const [x, y] of [[X + 2, Y - .5], [X + 1.6, Y + 3], [X + 2.6, Y + 5], [X + 1.4, Y + 8], [X - 3, Y - 2], [X - 6, Y - 1.4], [X - 9, Y - 2.4]]) hkSpawn('walker', { x: x + rnd() * .6, y: y + rnd() * .6 });   /* on the ways home */ hkSpawn('brute', { x: X + 4.5, y: Y + 3.2 });
  const keep = () => { if (!world || S.sh) return; S.fuel = Math.max(S.fuel, 10); S.ammo = Math.max(S.ammo, 150); if (HK.things.some((o) => o.k === 'bus' && !o.gone) && (S.hour >= 17 || S.hour < 8)) S.hour = 9;   /* daylight until the bus is home */ if (GT && GT.ph === 'wreck' && GT.crew.every((q) => q.hp <= 0 || fenceGap(q.w) <= 0)) { GT = null; S.nodeVer = (S.nodeVer || 0) + 1; } if (!GT) { S.veh.pickup = { wear: 0 }; for (const q of S.sv) { if (q.mode === 'down' || q.mode === 'hospital') enterFree(q, 0); q.hp = Math.max(q.hp, q.max * .8); q.fever = null; } hkAgain(); } };
  keep(); setInterval(keep, 2000); trkAsk(); if (GT) { trkGo(); gtNews('Go and hook the school bus.'); } }
