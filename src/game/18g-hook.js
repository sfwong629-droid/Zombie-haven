/* ---------------- 28 Dec: a hook on the truck (Sik Fai: "War truck hook"; after the first test, where it towed home a school bus: "The bus is kind of useless since the town has house already.
   Wrecked cars as scrap is ok. not sure about the brute drag", then "ok go for it" on: catch the raiders' truck, and block the way with wrecks) ----------------
   Only on a page with window.ZH_HOOK, in the test town. The Pickup Truck of 18c-truck.js drives as it always does; HK is what lies about outside and what hangs on its rope.
     hook    one button. It takes the nearest thing in reach (a ring shows which), winds the rope in, and lets go again with the same button
     raiders their truck (20c-faction-trucks.js) drives off with the town's things. Hooked, it is a pulling match: push the stick away from it until it stands still, and all of it comes back.
             It lurches and its people shoot. Off the map with the rope on, it is gone
     wrecks  what is towed has weight: it slides, swings wide and knocks down whoever it hits; the dead grab it and hang on. Let go at a gate or a hole in the fence, it is set across it:
             the dead have to break it first. Driven home with one, it is scrap */
const HKC = { reach: 3.1, rope: .85, reel: .035, tail: .62, k: .09, c: .32, slack: .3, hang: 3, slow: .1, grab: 2.6, shake: .026, hit: .014, scrap: 12, wreck: 420, plug: 1.9, stall: 60, load: { food: 30, water: 25, mat: 60 } };
const HKB = { car: { m: .8, L: .56, W: .26, cap: .85 }, raid: { m: 2, L: .6, W: .3, cap: 1 } };   /* weight, half its length and width, and how much of its speed the truck keeps */
var HK = null, hkArm = !!window.ZH_HOOK;
const hkBody = (k, x, y, yaw, o) => ({ k, ...HKB[k], w: { x, y }, yaw, vx: 0, vy: 0, om: 0, hp: HKC.wreck, max: HKC.wreck, ...o });
const hkAt = (b, lx, ly) => { const c = Math.cos(b.yaw), n = Math.sin(b.yaw); return { x: b.w.x + c * lx - n * ly, y: b.w.y + n * lx + c * ly }; };
const hkIn = (b, w) => { const c = Math.cos(b.yaw), n = Math.sin(b.yaw), dx = w.x - b.w.x, dy = w.y - b.w.y; return { x: dx * c + dy * n, y: dy * c - dx * n }; };
const hkVel = (b, w) => ({ x: b.vx - b.om * (w.y - b.w.y), y: b.vy + b.om * (w.x - b.w.x) });
const hkTail = () => ({ x: GT.t.w.x - Math.cos(GT.t.yaw) * HKC.tail, y: GT.t.w.y - Math.sin(GT.t.yaw) * HKC.tail });
const hkEnd = (b) => hkAt(b, b.s * b.L, 0);   /* where the hook holds */
const hkHung = () => S.z.filter((z) => z.hk && z.hp > 0);
const hkDrive = () => !!(GT && GT.real && GT.ph === 'drive' && !GT.auto);
const hkPuff = (w, n) => { if (GT) gtPuff(w, n); };   /* the wrecks stay out there when the truck is home */
function hkNear() {   /* what the hook would take now */
  if (!hkDrive()) return null; const p = hkTail(); let best = null, bd = HKC.reach;
  for (const b of HK.things) { if (b.gone) continue; const d = Math.min(dist(hkAt(b, b.L, 0), p), dist(hkAt(b, -b.L, 0), p)); if (d < bd) { bd = d; best = b; } }
  if (ftkLive()) { const d = Math.max(0, dist(S.ftk.w, p) - .6) - .5; if (d < bd) best = S.ftk; }   /* their truck comes first */ return best; }
function hkTap() {   /* the button */
  if (!hkDrive() || GT.card || GT.pause || HK.fly) return; if (HK.hush > tick) return;   /* a second tap does not lift it off again */ if (HK.on) { const p = hkSpot(HK.on); if (p) { hkPlug(HK.on, p); HK.hush = tick + 45; } else HK.hush = tick + 18; hkLet(); SFX('click'); return; } const q = hkNear(); if (!q) return; HK.fly = { t: 0, q }; SFX('cata_loose', GT.t.w); }
function hkCatch(q) {
  let b = q; if (q === S.ftk) { b = hkBody('raid', 0, 0, q.yaw, { T: q, w: q.w, hold: 0, stop: 0, lurch: 200 }); if (q.leg !== 'out') ftkOut(q); } b.plug = null;
  const p = hkTail(); b.s = dist(hkAt(b, b.L, 0), p) <= dist(hkAt(b, -b.L, 0), p) ? 1 : -1; b.rope = Math.max(HKC.rope, dist(hkEnd(b), p)); HK.on = b; SFX('hit_metal', b.w); GT.t.hitT = 8;
  if (b.T) { b.s = -1; b.rope = Math.max(1.1, dist(hkEnd(b), p)); gtNews('Pull away from it!', true); } else if (!HK.saw.car) { HK.saw.car = 1; gtNews('Block a gate or tow it home'); } }
function hkLet() {   /* the rope is off; what it held slides on */
  const b = HK.on; HK.on = null; HK.fly = null; for (const z of S.z) if (z.hk) hkDrop(z); if (!b) return;
  if (!b.T && !HK.things.includes(b)) HK.things.push(b); }
function hkDrop(z) { z.hk = null; z.on = 0; z.target = null; z.path = null; z.mode = 'idle'; z.stateTicks = 30; }
function hkThrow(z, vx, vy, hit, lie) {   /* off its feet and down for a moment; hurt, seldom killed */
  z.hk = null; z.on = 0; z.target = null; z.path = null; const kill = z.hp <= hit; if (!kill) z.hp -= hit; z.hitT = 9; z.hkT = tick + 50; zNum(z, null, hit, '', '#ffcf6a', 45); const d = Math.hypot(vx, vy) || 1, v = Math.min(.05, d) / d;
  z.gtF = { vx: vx * v, vy: vy * v, t: 0, n: 20, h: .3 + Math.min(.35, d * 6), r: (rnd() < .5 ? -1 : 1) * 1.45, kill: kill ? 1 : 0, lie }; if (kill && GT) GT.ran++; }
/* ---- the rope and the weight on it ---- */
function hkPush(b, w, fx, fy) { const rx = w.x - b.w.x, ry = w.y - b.w.y, I = b.m * (b.L * b.L + b.W * b.W) * .45; b.vx += fx / b.m; b.vy += fy / b.m; b.om += (rx * fy - ry * fx) / I; }
function hkMove(b) {   /* one tick of anything that can slide */
  const on = HK.on === b; if (b.plug) { hkSettle(b); return; } if (!on && Math.abs(b.vx) + Math.abs(b.vy) + Math.abs(b.om) < 2e-4) { b.vx = b.vy = b.om = 0; return; }
  if (on) { const P = hkTail(), H = hkEnd(b), dx = P.x - H.x, dy = P.y - H.y, d = Math.hypot(dx, dy) || .001; b.rope = Math.max(HKC.rope, b.rope - HKC.reel);
    if (d > b.rope) { const nx = dx / d, ny = dy / d, v = hkVel(b, H), tv = { x: Math.cos(GT.t.yaw) * GT.t.v, y: Math.sin(GT.t.yaw) * GT.t.v }, f = Math.max(0, HKC.k * (d - b.rope) + HKC.c * ((tv.x - v.x) * nx + (tv.y - v.y) * ny)); hkPush(b, H, nx * f, ny * f); } }
  const c = Math.cos(b.yaw), n = Math.sin(b.yaw), roll = .985, side = .93; let vf = (b.vx * c + b.vy * n) * roll, vs = (b.vy * c - b.vx * n) * side; b.vx = c * vf - n * vs; b.vy = n * vf + c * vs; b.om *= .9; b.om = Math.max(-.07, Math.min(.07, b.om));
  { const v = Math.hypot(b.vx, b.vy); if (v > .11) { b.vx *= .11 / v; b.vy *= .11 / v; } } b.w = { x: b.w.x + b.vx, y: b.w.y + b.vy }; b.yaw += b.om; b.side = vs;
  if (on) { const P = hkTail(), H = hkEnd(b), d = dist(P, H), far = d - b.rope - HKC.slack; if (far > 0) { const x = (P.x - H.x) / d * far, y = (P.y - H.y) / d * far; b.w.x += x; b.w.y += y; } }
  hkBump(b);
  if (GT && GT.t && GT.ph !== 'wreck') for (const u of [.3, -.3]) for (const l of [-.66, 0, .66]) { const p = hkAt(b, l * b.L, 0), q = { x: GT.t.w.x + Math.cos(GT.t.yaw) * u, y: GT.t.w.y + Math.sin(GT.t.yaw) * u }, dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || .001, m = b.W + .34 - d; if (m > 0) { b.w.x += dx / d * m * .5; b.w.y += dy / d * m * .5; hkPush(b, p, dx / d * m * .05, dy / d * m * .05); if (GT.ph === 'drive' && !HK.on) GT.t.v *= .9; } }   /* it runs up on the truck, or the truck shoves it */
  for (const l of [-.7, 0, .7]) { const p = hkAt(b, l * b.L, 0), x = Math.floor(p.x), y = Math.floor(p.y), k = x + ',' + y; if (GT && isTreeSpot(x, y) && !GT.trees.has(k) && !gtGone(x, y) && Math.hypot(b.vx, b.vy) > .008) { GT.trees.add(k); S.nodeVer = (S.nodeVer || 0) + 1; b.vx *= .7; b.vy *= .7; SFX('chop', p); hkPuff(p, 3); } }
  if (tick % 5 === 0 && Math.abs(vs) > .012) hkPuff(hkAt(b, -b.L * .6, 0), 1); }
function hkBump(b) {   /* the fence, and the edge of the land */
  const box = (GT && GT.box) || trkBox(), keep = GT; if (!GT) GT = { box };   /* gtOut asks the truck for the fence */
  for (const l of [-1, 0, 1]) { const p = hkAt(b, l * (b.L - b.W * .5), 0), q = { ...p }; const hit = gtOut(q, b.W + .1); gtKeep(q); const dx = q.x - p.x, dy = q.y - p.y; if (Math.abs(dx) + Math.abs(dy) < 1e-6) continue; b.w.x += dx; b.w.y += dy; const v = hkVel(b, p), d = Math.hypot(dx, dy), nx = dx / d, ny = dy / d, into = v.x * nx + v.y * ny;
    if (into < 0) { hkPush(b, p, -into * nx * b.m * .75, -into * ny * b.m * .75); b.vx *= .96; b.vy *= .96; if (hit && keep && Math.hypot(v.x, v.y) > .012) { hkScrape(b, nx, ny); if (into < -.012 && !(HK.bangT > tick)) { HK.bangT = tick + 25; SFX('wall_metal', p); hkPuff(p, 3); } } } }
  if (!keep) GT = null; }
function hkScrape(b, nx, ny) { for (const z of hkHung()) { const dx = z.w.x - b.w.x, dy = z.w.y - b.w.y, c = Math.cos(b.yaw), n = Math.sin(b.yaw), ly = dy * c - dx * n; if (-n * ly * nx + c * ly * ny < -.1) hkThrow(z, nx * .02 - b.vx, ny * .02 - b.vy, 18, 70); } }   /* between it and the fence */
/* ---- the dead and what is towed ---- */
function hkHits(b) {   /* what it runs into goes down; what is slower than that is only pushed aside */
  for (const z of S.z) { if (z.hk || z.gtF || !trkSees(z) || z.downTo > tick) continue; const dx = z.w.x - b.w.x, dy = z.w.y - b.w.y; if (dx > 1.6 || dx < -1.6 || dy > 1.6 || dy < -1.6) continue; const p = hkIn(b, z.w), r = gtBig(z) ? .3 : .18, ox = b.L + r - Math.abs(p.x), oy = b.W + r - Math.abs(p.y); if (ox <= 0 || oy <= 0) continue;
    const c = Math.cos(b.yaw), n = Math.sin(b.yaw), end = ox < oy, e = end ? Math.sign(p.x) || 1 : Math.sign(p.y) || 1, nx = end ? c * e : -n * e, ny = end ? n * e : c * e, v = hkVel(b, z.w), into = v.x * nx + v.y * ny;
    if (into > HKC.hit && !(z.hkT > tick)) { const hit = Math.round((8 + 20 * Math.min(1, into / .05))), big = gtBig(z); SFX('ram', z.w); if (big) { z.hp -= hit; z.hitT = 9; z.hkT = tick + 40; zNum(z, null, hit, '', '#ffcf6a', 45); if (z.type !== 'boss') z.stunT = tick + 40; trkDead(z); b.vx *= .6; b.vy *= .6; } else { hkThrow(z, v.x * .8 + nx * .015, v.y * .8 + ny * .015, hit, 80); b.vx *= .985; b.vy *= .985; } HK.bowl = tick - (HK.bowlT || -999) < 80 ? HK.bowl + 1 : 1; HK.bowlT = tick; if (HK.bowl > 2) gtFloat(z.w, 'x' + HK.bowl, '#ffd66b'); continue; }
    const m = Math.min(end ? ox : oy, .06); moveSlide(z, { x: z.w.x + nx, y: z.w.y + ny }, m); if (HK.on !== b && !z.human) z.hkC = (z.hkC || 0) + 2; if (z.hkC > 50 || (b.plug && !z.human)) { z.hkB = b; z.hkC = 0; } } }
function hkZed(z) {   /* from trkStep: true while it is dragged, hangs on, or goes for what is towed */
  if (z.hkC > 0) z.hkC--; if (z.hk) { z.stateTicks = 9999; if (z.cool > 0) z.cool--; return true; } if (z.hkB) return hkBash(z);
  const b = HK.on; if (!b || b.T || !GT || GT.ph !== 'drive' || gtBig(z) || z.human || z.held || z.hkT > tick || !trkSees(z)) return false;
  const p = hkIn(b, z.w), q = { x: Math.max(-b.L, Math.min(b.L * .8, p.x)), y: Math.max(-b.W, Math.min(b.W, p.y)) }, d = Math.hypot(p.x - q.x, p.y - q.y); if (d > HKC.grab || (d > .5 && dist(GT.t.w, z.w) < d)) return false; const L = hkHung();
  if (d < .24 && L.length < HKC.hang) { const back = p.x < -b.L * .9, s = p.y >= 0 ? 1 : -1, lx = back ? -b.L - .14 : q.x, ly = back ? Math.max(-b.W * .7, Math.min(b.W * .7, p.y)) : s * (b.W + .13); if (!L.some((o) => Math.hypot(o.hk.x - lx, o.hk.y - ly) < .26)) { z.hk = { x: lx, y: ly, t: tick }; z.on = 1; z.mode = 'zattack'; z.moving = false; z.path = null; z.target = b; SFX('hit_fist', z.w); if (!HK.saw.grab) { HK.saw.grab = 1; gtNews('They grab on! Swing it to shake them off.', true); } return true; } }
  z.on = 1; z.mode = 'zchase'; z.target = b; z.moving = true; z.path = null; z.stateTicks = 30; moveSlide(z, hkAt(b, q.x, q.y), zDef(z).chase * 1.1 * (isNight() ? 1 : .8)); return true; }
function hkBash(z) {   /* a wreck in the way: it is beaten to bits */
  const b = z.hkB, stop = () => { z.hkB = null; z.target = null; z.path = null; z.wallT = null; z.mode = z.siege ? 'zmarch' : 'idle'; z.stateTicks = 30; return false; }; if (b.gone || HK.on === b || z.hp <= 0) return stop(); const p = hkIn(b, z.w), q = { x: Math.max(-b.L, Math.min(b.L, p.x)), y: Math.max(-b.W, Math.min(b.W, p.y)) }; if (Math.hypot(p.x - q.x, p.y - q.y) > (gtBig(z) ? .7 : .5)) return stop();
  if (S.sv.some((s) => s.hp > 0 && !svDH(s.mode) && fenceGap(s.w) > 0 && dist(s.w, z.w) < 1.2)) return stop();   /* somebody within reach comes first */
  z.moving = false; z.mode = 'zattack'; z.target = { w: hkAt(b, q.x, 0), hp: 1 }; z.stateTicks = 9999; if (!(--z.hkW > 0)) { z.hkW = 50; b.hp -= gtBig(z) ? 16 : 5; b.hitT = 8; if (rnd() < .5) SFX('wall_metal', z.w); if (b.hp <= 0) { b.gone = 1; hkPuff(b.w, 10); SFX('wreck', b.w); if (GT) gtNews('The wreck is gone!', true); } } return true; }
function hkHang(b) {   /* those who hold on go where it goes, until it swings */
  for (const z of S.z) { if (!z.hk) continue; if (z.hp <= 0) { z.hk = null; continue; } if (!b || z.gtF) { hkDrop(z); continue; } z.w = hkAt(b, z.hk.x, z.hk.y); z.moving = false; z.mode = 'zattack'; z.target = { w: Math.abs(z.hk.x) > b.L ? { ...b.w } : hkAt(b, z.hk.x, 0), hp: 1 };
    const v = hkVel(b, z.w), s = Math.abs(v.y * Math.cos(b.yaw) - v.x * Math.sin(b.yaw)); if (tick - z.hk.t > 25 && s > HKC.shake) hkThrow(z, v.x, v.y, 14, 70); } }
function hkSpawn(kind, w) { spawn(null, null, kind); const z = S.z[S.z.length - 1]; z.w = { ...w }; z.siege = false; z.mode = 'idle'; z.stateTicks = 60 + rnd() * 90; }
/* ---- the pulling match with the raiders' truck ---- */
function hkTug(b) {   /* after both have moved this tick */
  const T = b.T, t = GT.t; b.yaw = T.yaw; b.w = T.w; if (S.ftk !== T) { HK.on = null; return; }   /* away with it: hkPlan says so */ if (T.leg === 'wreck' || T.hp <= 0) { HK.on = null; return; }
  if (GT.box && T.i >= T.path.length - 4) { hkLet(); gtNews('The rope slipped!', true); return; }   /* the edge of the map */
  const P = hkTail(), H = hkEnd(b), d = dist(P, H) || .001, ux = (P.x - H.x) / d, uy = (P.y - H.y) / d, taut = d > b.rope - .06, h = GT.hold; b.rope = Math.max(1.1, b.rope - HKC.reel);
  if (--b.lurch < 0) { if (b.lurch < -50) b.lurch = 130 + rnd() * 90; else if (b.lurch === -1) { SFX('truck_start', T.w); hkPuff(T.w, 4); } }   /* now and then it guns the engine */
  const pull = h && taut ? Math.max(0, h.x * ux + h.y * uy) * h.n : 0, want = pull * 1.12 - (b.lurch < 0 ? .45 : 0) - (gtPc() < 25 ? .15 : 0); b.hold = Math.max(0, Math.min(1, b.hold + (Math.max(0, want) - b.hold) * .013)); b.pull = pull;
  T.v = Math.min(T.v, FTK.out * (1 - b.hold)); if (b.hold > .9) b.stop++; else b.stop = Math.max(0, b.stop - 2);
  const far = d - b.rope - .12; if (far > 0) { t.w = { x: t.w.x - ux * far, y: t.w.y - uy * far }; gtOut(t.w, .5); gtKeep(t.w); t.v = Math.min(t.v, .022); if (dist(hkTail(), hkEnd(b)) > b.rope + 2) { hkLet(); gtNews('The rope snapped!', true); return; } }
  if (pull > .3 && tick % 5 === 0) hkPuff(hkTail(), 1); if (pull > .3 && tick % 40 === 0) t.hitT = 4;
  if (tick % 55 === 0) { const q = { x: t.w.x + (rnd() - .5) * .3, y: t.w.y + (rnd() - .5) * .3 }; shots.push({ a: { ...T.w }, b: q, t: 6, h: .5 }); SFX('shot', T.w); gtHurt(1.6); if (GT.ph !== 'drive') return; }   /* they shoot back */
  if (tick % 26 === 0) { const L = GT.crew.slice(1).filter((s) => weaponOf(s).ranged && !s.gtZ && !(s.reloadT > 0)), s = L[(tick / 26 | 0) % (L.length || 1)]; if (s) { s.gtAim = Math.atan2(T.w.y - s.w.y, T.w.x - s.w.x); s.gtN = (s.gtN || 0) + 1; shots.push({ a: { ...s.w }, b: { ...T.w }, t: 6, h: .54, bow: weaponOf(s).kind !== 'gun' }); SFX(hitSfx(weaponOf(s))); T.hp -= gtDmg(s, weaponOf(s)) * .25; T.hitT = 6; } }   /* and so do yours */
  if (b.stop > HKC.stall) { HK.on = null; ftkWon(T, false); t.hitT = 8; } }
/* ---- a wreck across a gate or a hole ---- */
function hkGaps() {   /* the gates and the holes on the town's outer line, just outside each */
  const B = GT && GT.box ? GT.box : fenceBox(), O = []; for (const e of allWalls()) { if (!e.s || !(e.type === 'gate' || e.broken)) continue; const v = e.s === 'v', at = v ? e.x : e.y, lo = v ? B.x0 : B.y0, hi = v ? B.x1 : B.y1, o = Math.abs(at - lo) < .6 ? -1 : Math.abs(at - hi) < .6 ? 1 : 0; if (!o) continue; O.push(v ? { e, x: at + o * .42, y: e.y + .5, yaw: Math.PI / 2 } : { e, x: e.x + .5, y: at + o * .42, yaw: 0 }); } return O; }
const hkShut = (p) => !!p && HK.things.some((b) => !b.gone && HK.on !== b && dist(b.w, p) < .9);
const hkSpot = (b) => (b.T ? null : hkGaps().filter((p) => dist(p, b.w) < HKC.plug && !HK.things.some((o) => o !== b && !o.gone && dist(o.w, p) < .9)).sort((x, y) => dist(x, b.w) - dist(y, b.w))[0] || null);   /* where it would be set now */
function hkPlug(b, p) { const a = gtTurn(b.yaw, p.yaw), k = Math.abs(a) > Math.PI / 2 ? p.yaw + Math.PI : p.yaw; b.plug = { x: p.x, y: p.y, yaw: b.yaw + gtTurn(b.yaw, k), n: 0, e: p.e }; if (!HK.saw.plug) { HK.saw.plug = 1; gtNews('Blocked. They have to break it first.'); } }
function hkSettle(b) { const p = b.plug; b.vx = b.vy = b.om = 0; if (GT && GT.ph === 'drive') { const t = GT.t, d = dist(t.w, b.w) || .01; if (d < 1) { const m = Math.min(.09, 1 - d); t.w = { x: t.w.x + (t.w.x - b.w.x) / d * m, y: t.w.y + (t.w.y - b.w.y) / d * m }; gtOut(t.w, .5); gtKeep(t.w); t.v = Math.min(t.v, .03); } } if (p.n > 30) return; p.n++; b.w = { x: b.w.x + (p.x - b.w.x) * .16, y: b.w.y + (p.y - b.w.y) * .16 }; b.yaw += (p.yaw - b.yaw) * .16; if (p.n === 18) { SFX('barrel_land', b.w); hkPuff(b.w, 5); } }
/* ---- every tick, after trkTick ---- */
function hkTick() {
  const D = GT && GT.real && GT.ph === 'drive'; if (D) GT.still = 0;   /* it never heads home by itself */
  if (HK.fly) { const f = HK.fly, q = f.q; if (!D || q.gone || (q.job && !ftkLive())) HK.fly = null; else if (++f.t >= 12) { HK.fly = null; if (dist(q.w, GT.t.w) < HKC.reach + 1.8) hkCatch(q); } }
  if (HK.on && !D) hkLet();
  if (HK.on && !HK.on.T) { const o = HK.on, hung = hkHung().length, taut = dist(hkTail(), hkEnd(o)) > o.rope - .05; if (taut) { if (GT.t.v > (HK.v0 || 0)) GT.t.v = HK.v0 + (GT.t.v - HK.v0) * .55;   /* it takes a while to get going */ GT.t.v = Math.min(GT.t.v, GTC.v * (GT.vk || 1) * o.cap * Math.max(.5, 1 - hung * HKC.slow)); } }
  HK.v0 = GT && GT.t ? GT.t.v : 0;
  for (const o of HK.things) { if (o.gone) continue; if (o.hitT > 0) o.hitT--; hkMove(o); hkHits(o); } if (HK.on && HK.on.T) hkTug(HK.on); hkHang(HK.on && !HK.on.T ? HK.on : null);
  hkPlan(D); }
function hkGate() {   /* from trkHome, at the gate on the way home: a wreck on the rope is scrap there */
  const o = HK.on; HK.fly = null; if (o) { if (o.T) hkLet(); else { HK.on = null; for (const z of S.z) if (z.hk) hkDrop(z); hkScrap(o); } } return true; }
function hkScrap(o) { o.gone = 1; S.mat += HKC.scrap; gtFloat(o.w, `+${HKC.scrap} scrap`, '#c6ff4d'); hkPuff(o.w, 8); SFX('get_scrap', o.w); ui(); }
/* ---- what the player sees ---- */
const HK_CSS = `#gtHook{touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}html.hkOn #gt .wv,html.hkOn #gtAuto,html.hkOn #gt .box span:nth-of-type(2),html.hkOn #gt .bar.f{display:none}#gt #gtHook{position:absolute;right:14px;bottom:calc(env(safe-area-inset-bottom) + 26px);width:92px;height:92px;min-height:0;border-radius:50%;background:#c6ff4d;color:#1c2410;font-size:18px;font-weight:800;line-height:1.05;border:3px solid #0a0d1266}#gt #gtHook.off{opacity:.38}#gt #gtHook.let{background:#161a21e8;color:#fff;border-color:#ffffff40}#gt:has(.card) #gtHook{display:none!important}html.hkOn body:not(:has(> #cmdPill)):not(:has(#infoPanel.show)):not(:has(#eventModal:not(:empty):not(.live))) #trkPill:not(.au){display:block!important;bottom:calc(env(safe-area-inset-bottom,0px) + 112px)}@media (max-height:480px){#gt #gtHook{width:80px;height:80px}}`;
function hkDom(o) { document.documentElement.classList.add('hkOn'); if (!$('hkCss')) { const c = document.createElement('style'); c.id = 'hkCss'; c.textContent = HK_CSS; document.head.appendChild(c); } const b = document.createElement('button'); b.id = 'gtHook'; b.textContent = 'Hook'; b.style.display = 'none'; b.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); hkTap(); }; o.appendChild(b); }
function hkOver(oval, lab, arrow, seen) {   /* from gtDraw */
  const btn = $('gtHook'), on = HK.on, near = on || HK.fly ? null : hkNear(), dr = hkDrive(), spot = dr && on ? hkSpot(on) : null; if (btn) { const s = spot ? 'Block' : on ? 'Let go' : 'Hook'; if (btn.textContent !== s) btn.textContent = s; btn.classList.toggle('let', !!on && !spot); btn.classList.toggle('off', !on && !near); btn.style.display = dr && !GT.card ? '' : 'none'; } if (!dr) return;
  if (near) oval(near.w, (near.L || .6) + .12 + .04 * Math.sin(performance.now() / 130), '#c6ff4d', .95, 4); for (const b of HK.things) if (!b.gone && b.hp < b.max) { const p = project(b.w.x, b.w.y); ctx.globalAlpha = 1; hpPill(b, p.x, p.y - CHAR_H * TWs() * 1.1, { col: '#f6c445', w: 48 }); }
  if (on && on.T) { const a = Math.atan2(GT.t.w.y - S.ftk.w.y, GT.t.w.x - S.ftk.w.x), w = { x: GT.t.w.x + Math.cos(a) * 1.7, y: GT.t.w.y + Math.sin(a) * 1.7 }, p = project(w.x, w.y), q = project(GT.t.w.x, GT.t.w.y), k = Math.atan2(p.y - q.y, p.x - q.x); ctx.save(); ctx.translate(p.x + Math.cos(k) * 5 * Math.sin(performance.now() / 120), p.y + Math.sin(k) * 5 * Math.sin(performance.now() / 120)); ctx.rotate(k); ctx.globalAlpha = on.pull > .8 ? .35 : 1; ctx.fillStyle = '#c6ff4d'; ctx.strokeStyle = '#000b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-10, -15); ctx.lineTo(-3, 0); ctx.lineTo(-10, 15); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1; return; }   /* which way to pull */
  if (spot) oval(spot, .75, '#c6ff4d', .95, 4);
  if (ftkLive() && !on) { if (!seen(S.ftk.w)) arrow(S.ftk.w, '#ff6e62', 'Raiders'); return; }
  const h = HK.st === 'horde' && HK.hole && !hkShut(HK.hole) ? HK.hole : null; if (h && on) { const px = project(h.x, h.y).x; if (seen(h) && px > 45 && px < VW - 45) lab(h, 'Block', '#c6ff4d'); else arrow(h, '#c6ff4d', 'Block'); } else if (h) { const w = HK.things.filter((b) => !b.gone).sort((a, b) => dist(a.w, GT.t.w) - dist(b.w, GT.t.w))[0]; if (w && !seen(w.w)) arrow(w.w, '#ffd23e', 'Wreck'); } }
/* ---- the test page: the raiders drive off with the town's things; then a gate is down and the dead come for it. Again on every drive ---- */
function hkRaid() {   /* their truck at the end of its road by the north gate, loaded and full */
  const B = fenceBox(); S.ftk = null; let T = null; for (const f of [{ x: COLS - 1, y: 12 }, { x: COLS - 1, y: 9 }, { x: COLS - 1, y: 6 }, { x: 0, y: 15 }]) { T = ftkNew('toll', 'raid', f, 11); if (T && T.tiles.length > 18) break; } if (!T) return; T.i = T.path.length - 1; { const p = driveAt(T); T.w = { x: p.x, y: p.y }; T.yaw = p.yaw; } T.leg = 'stop'; T.v = 0; T.t = 0; T.th = 1; T.hp = T.max = Math.round((FTK.hp + FTK.hpL * (S.lvl || 1)) * 1.3); S.ftk = T;
  for (const [k, n] of Object.entries(HKC.load)) { const g = Math.min(n, Math.floor(S[k])); S[k] -= g; T.load[k] = g; }
  for (let i = 0; i < 3; i++) { spawn(null, null, 'raider'); const z = S.z[S.z.length - 1]; Object.assign(z, { human: true, fk: 'toll', fac: 'toll', home: { ...T.w }, loot: { food: 0, water: 0, mat: 0 }, carried: 0, goalB: null, evadeT: 0, gp: 1, ftk: 1, tk: 1, ab: 1, siege: false, w: { ...T.w }, path: null }); rollRaider(z, i); z.kind = 'thief'; z.wpn = raiderWeapon(z.kind); } ui(); }
function hkPlan(D) {
  HK.t++; const T = S.ftk; if (HK.st === 'raid') { if (T && T.leg === 'stop' && !D) T.t = 0;   /* it waits for the player to have the wheel */ else if (T && T.leg === 'stop') { if (!HK.told) { HK.told = 1; gtNews('Raiders robbed you. Hook them!', true); SFX('horn', T.w); } T.t = 0; if (GT.hold && GT.hold.n > .2) { T.leg = 'go'; T.t = FTK.go - 2; } }   /* off they go as soon as the player drives */
      if (!T || T.leg === 'wreck') { if (D) { gtNews(T ? 'Got it all back!' : 'They got away with it.', !T); if (T) SFX('reward'); } HK.st = 'wait'; HK.t = 0; } return; }
  if (HK.st === 'wait') { if (HK.t < 260 || !D) return; const B = GT.box, e = allWalls().find((q) => q.s === 'v' && q.type === 'gate' && !q.broken && Math.abs(q.x - B.x1) < .6) || allWalls().find((q) => q.s && q.type === 'gate' && !q.broken); if (!e) { HK.st = 'free'; return; } HK.e = e; wallBroken(e); HK.hole = hkGaps().find((p) => p.e === e); HK.st = 'horde'; HK.t = 0; gtNews('Gate down! Block it with a wreck', true); return; }
  if (HK.st === 'horde') { const L = HK.herd || []; if (HK.t === 600) { const h = HK.hole, v = h.e.s === 'v', B = fenceBox(); HK.herd = []; for (let i = 0; i < 20; i++) { const w = v ? { x: h.x + (h.x > B.x1 - 1 ? 1 : -1) * (4 + rnd() * 1.5), y: h.y + (rnd() - .5) * 7 } : { x: h.x + (rnd() - .5) * 7, y: h.y + (h.y > B.y1 - 1 ? 1 : -1) * (4 + rnd() * 1.5) }; gtKeep(w); hkSpawn(i === 19 ? 'brute' : i % 6 === 5 ? 'runner' : 'walker', w); const z = S.z[S.z.length - 1]; z.siege = true; z.mode = 'zmarch'; HK.herd.push(z); } if (D) gtNews('Here they come.', true); SFX('horn'); }
    if (HK.t > 700 && tick % 20 === 0 && L.every((z) => z.hp <= 0)) { HK.st = 'free'; if (D) gtNews('It held. Take the wrecks home for scrap.'); SFX('reward'); } } }
function hkWait() { if (!(townIn && worldOK && !titleOn && window.ZH3D && ZH3D.ready)) return; hkArm = false; if (testTown()) hkTest(); }
function hkAgain() {   /* the truck is home: everything is set up for the next drive */
  if (HK.st === 'horde' && (HK.herd || []).some((z) => z.hp > 0 && S.z.includes(z)) || S.z.some((z) => z.human && z.hp > 0 && !z.ab)) return; const B = fenceBox(); HK.t = 0; HK.told = 0; if (HK.st === 'raid' && S.ftk) return; if (HK.e) { HK.e.broken = false; HK.e.hp = HK.e.max; Wd.bump(world); HK.e = HK.hole = HK.herd = null; }
  HK.things = HK.things.filter((o) => !o.gone && !o.plug); for (const o of HK.things) o.hp = o.max; for (const [x, y, a] of [[B.x1 + 3.4, B.y0 + 6, 1.1], [B.x1 + 4.2, B.y0 + 17, -.7], [B.x0 + 8, B.y0 - 4.2, .3]]) { const o = hkBody('car', x, y, a, { col: HK.n++ % 2 }); gtKeep(o.w); if (HK.things.length < 3 && !HK.things.some((q) => dist(q.w, o.w) < 2)) HK.things.push(o); }
  for (let i = S.z.filter((z) => z.hp > 0 && !z.zoo && !z.human).length; i < 9; i++) { const w = { x: B.x1 + 1.5 + rnd() * 4, y: B.y0 - 3 + rnd() * 20 }; gtKeep(w); hkSpawn(i % 5 === 4 ? 'runner' : 'walker', w); } hkRaid(); HK.st = 'raid'; }
function hkTest() {
  { const l = $('lkBox'); if (l) l.remove(); } awayFrom = 0; eventQueue.length = 0; { const m = $('eventModal'); if (m) { m.innerHTML = ''; m.className = ''; } } modalOpen = false; closeP(); LES = null; for (const i of ['lesCard', 'lesRing', 'lesSpot']) { const e = $(i); if (e) e.remove(); }
  const K = ['rifle', 'crossbow', 'pistol', 'shotgun', 'bow']; let k = 0; for (const q of S.sv) if (isFighter(q)) { q.eq = { ...(q.eq || {}), weapon: K[k++ % K.length] }; q.dry = false; q.ammo = weaponOf(q).mag || 0; }
  S.z.length = 0; S.trip = S.dh = S.crisis = S.trader = null; S.hour = 10; S.nextBoss = S.day + 9; S.nextRaid = S.day + 9; S.veh = { ...(S.veh || {}), pickup: { wear: 0 } }; speedSet(1);
  const B = fenceBox(); if (!garages().length) { const d = DEFS.garage; let at = null, bd = 1e9; for (let x = Math.floor(B.x0) + 1; x < B.x1 - 2; x++) for (let y = Math.floor(B.y0) + 1; y < B.y1 - 2; y++) { const s = dist({ x, y }, { x: B.x1 - 10, y: B.y0 + 4 }); if (s < bd && Wd.placementCheck(world, x, y, d, null).ok) { bd = s; at = { x, y }; } } if (at) { world.buildings.push({ type: 'garage', ...at, w: d.w, h: d.h, rot: 0, q: d.q, a: d.a, staff: null }); Wd.bump(world); } }
  HK = { on: null, fly: null, saw: {}, things: [], n: 0, t: 0, st: '', lost: 0, hush: 0 }; hkAgain();
  const keep = () => { if (!world || S.sh) return; S.fuel = Math.max(S.fuel, 10); S.ammo = Math.max(S.ammo, 150); if (S.hour >= 17 || S.hour < 8) S.hour = 9; if (GT && GT.ph === 'wreck' && GT.crew.every((q) => q.hp <= 0 || fenceGap(q.w) <= 0)) { GT = null; S.nodeVer = (S.nodeVer || 0) + 1; } if (GT && GT.ph === 'wreck') { if (++HK.lost === 5 && CMD) cmdEnd(true); if (HK.lost > 11) GT = null; } else HK.lost = 0;   /* a lost truck: they run home, and it can go out again */ if (!GT) { S.food = Math.max(S.food, 60); S.water = Math.max(S.water, 50); S.veh.pickup = { wear: 0 }; for (const q of S.sv) { if (q.mode === 'down' || q.mode === 'hospital') enterFree(q, 0); q.hp = Math.max(q.hp, q.max * .8); q.fever = null; } hkAgain(); } };
  keep(); setInterval(keep, 2000); trkAsk(); if (GT) trkGo(); }
