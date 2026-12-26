/* ---------------- 26 Dec: the motorcycle, a small playable test (Sik Fai: "What about motorcycle and bikes?", and "Ok" to: "Motorcycle: the bait rider ... shall I start the motorcycle test?") ----------------
   One person rides out past the fence and leads the dead over the town's traps, or away from a hole in the fence while somebody closes it. Only on a page with
   window.ZH_MOTO, in a test town; nothing in it is saved. It is the truck test (18b-gun-truck.js: the card, the clock, the view, the finger, on foot) with a bike in it.
     ride   hold the ground: the bike goes to the finger, slower the nearer the finger is, so it can stay just ahead of them
     rev    hold the bike itself: the ring (how far the engine is heard) grows. Up to 20 inside it follow. Brutes don't
     caught what gets hold of the rider hurts, and there is no armor. At 0 they come off the bike and run for a gate
     traps  the town's own (trapStep, logsTick, 23), wound up again between waves
   What earlier test nights showed (tools/balance/moto_nights.md): a crowd led away and left somewhere came back late, by a side with no traps. So here one that loses the
   engine goes back to the place it was heading for. */
const MTC = { v: .062, crawl: .3, acc: .0032, brake: .006, turn: .11, near: 3, ride: 1.6, rev: 7.5, give: 3.2, slow: 50, cap: 20, bite: 5, run: 7, mend: .3, fix: .042, walk: 1.5, lull: 480 };
const MTW = [{ n: 16, side: 'e', kinds: ['walker', 'walker', 'walker', 'walker', 'walker', 'walker', 'walker', 'runner'], say: 'They come from the east.' },
  { n: 25, side: 'e', gap: 1, kinds: ['walker', 'walker', 'walker', 'walker', 'runner'], say: 'The fence is broken! Lead them away.' },
  { n: 25, side: 'es', big: 1, kinds: ['walker', 'walker', 'walker', 'runner'], say: 'Last wave. A Brute won’t follow you.' }];
const MT_TRAPS = ['spikes 25 35', 'wire 27 35', 'spikes 28 35', 'trench 30 35', 'spikes 32 35', 'trench 26 36', 'spikes 27 36', 'log 29 36', 'trench 31 36', 'spikes 33 36', 'spikes 25 37', 'trench 27 37', 'spikes 30 37', 'trench 32 37', 'mine 28 38', 'spikes 26 38', 'mine 31 38'], MT_POST = [[28.5, 33.35], [31.35, 24.6]], MT_GUN = ['crossbow', 'pistol'], MT_GAP = [32, 28];
const mtLed = () => S.z.filter((z) => z.on && z.hp > 0);
const mtClear = (x, y) => { const B = GT.box; return (x > 23 && x < 34 && y > 33 && y < 40) || (x >= B.x0 - 2 && x <= B.x1 + 1 && y >= B.y0 - 2 && y <= B.y1 + 1); };   /* no trees over the traps, nor beside the fence, where the bike would catch on them */
/* the page starts in the test town itself: no title and no second load of the page. Without the town there is no test, so it asks for it again and never goes on to the normal game */
async function mtTown() {
  const el = $('loading'), say0 = el.textContent;
  for (let n = 1; ; n++) {
    try { if ((await ttPut(12, await ttIndex())).ok) break; } catch (e) { /* no connection: again below */ }
    if (n % 3) { await new Promise((go) => setTimeout(go, 1000)); continue; }
    el.textContent = 'Couldn’t load. Tap to try again.'; await new Promise((go) => el.addEventListener('click', go, { once: true })); el.textContent = say0;
  }
}
function mtStart() {
  if (GT && GT.moto) mtBack(); const m = gtStart(); if (m !== 'Truck') return m; const B = GT.box, who = GT.crew[0], guard = GT.crew.slice(1, 3);
  for (const s of GT.crew) { delete s.gtRide; if (s !== who) { s.mode = 'away'; s.moving = false; } }
  const more = S.sv.filter((s) => s.hp > 0 && !GT.crew.includes(s)), fixer = more[0] || null; while (guard.length < 2 && more.length > 1) guard.push(more.pop());
  Object.assign(GT, { moto: 1, crew: [who], guard, fixer, gap: null, keepT: new Map(trapMap()), trap: 0, best: 0, lull: 200 });
  trapMap().clear(); for (const q of MT_TRAPS) { const [type, x, y] = q.split(' '); trapMap().set(x + ',' + y, { type, x: +x, y: +y, ch: TRAP_DEFS[type].ch }); }
  guard.forEach((s, i) => { s.hp = s.max; s.eq = { ...(s.eq || {}), weapon: MT_GUN[i] }; s.ammo = weaponOf(s).mag || 0; s.reloadT = 0; s.dry = false; s.gtCd = 20 + i * 9; s.gtZ = null; s.w = { x: MT_POST[i][0], y: MT_POST[i][1] }; s.mode = 'free'; });
  const g = B.gates.reduce((a, b) => (dist(b, { x: 32, y: 24 }) < dist(a, { x: 32, y: 24 }) ? b : a)); GT.t = { w: { x: g.x + .5, y: g.y + 1.4 }, yaw: Math.PI / 2, v: 0, hp: 100, hitT: 0, cling: 0, mend: 0, ear: MTC.near, rev: 0 };
  who.w = { ...GT.t.w }; Wd.bump(world); S.nodeVer = (S.nodeVer || 0) + 1; gtDom(); GT.cam = null; gtCam(true); return 'Truck'; }
function mtBack() { if (GT.gap && GT.gap.e) GT.gap.e.broken = GT.gap.was; const T = trapMap(); T.clear(); for (const [k, v] of GT.keepT) T.set(k, v); Wd.bump(world); S.nodeVer = (S.nodeVer || 0) + 1; }
/* ---- riding ---- */
function mtDrive() {
  const t = GT.t; let want = 0, rev = false; if (GT.wantOff) { GT.hold = null; GT.goal = null; if (t.v < .006) { mtOff(); return; } } const k = GT.wantOff ? null : mtPush(); if (GT.hold) { const w = unproject(GT.hold.x, GT.hold.y); gtOut(w, .7); gtKeep(w); const p = project(t.w.x, t.w.y), h = GT.hold, on = mtCtl === 'touch' && Math.hypot(h.x - p.x, h.y - p.y + 16 * cam.z) < Math.max(34, .8 * TWs()); if (h.on == null) h.on = on; if (on && h.on && !h.rev) h.rev = { x: h.x, y: h.y }; else if (h.rev && Math.hypot(h.x - h.rev.x, h.y - h.rev.y) > 30 && !on) { h.rev = null; h.on = false; }   /* pressed on the bike (not slid there): it revs, and goes on while the finger stays, though the view may still be moving */
    if (h.rev) { rev = true; GT.goal = null; } else GT.goal = w; }
  if (k) { const d = mtAlong(t.w, k, .5); GT.goal = null; if (d) { const a = gtTurn(t.yaw, Math.atan2(d.y, d.x)); t.yaw += Math.max(-1, Math.min(1, a * 2.2)) * MTC.turn * (.5 + .5 * Math.min(1, t.v / .03)); want = MTC.v * (Math.abs(a) > 1.9 ? .3 : Math.abs(a) > .9 ? .6 : 1) * Math.max(MTC.crawl, d.n); } }
  else if (GT.goal && dist(GT.goal, t.w) > (GT.hold ? .5 : .3)) { let via = gtVia(t.w, GT.goal); if (via !== GT.goal && dist(via, t.w) < .7) via = gtVia(via, GT.goal);
    const a = gtTurn(t.yaw, Math.atan2(via.y - t.w.y, via.x - t.w.x)), n = dist(GT.goal, t.w); t.yaw += Math.max(-1, Math.min(1, a * 2.2)) * MTC.turn * (.5 + .5 * Math.min(1, t.v / .03));
    want = MTC.v * (Math.abs(a) > 1.9 ? .3 : Math.abs(a) > .9 ? .6 : 1) * (via !== GT.goal && !GT.hold ? 1 : Math.max(MTC.crawl, Math.min(1, (n - .4) / 2.8))); } else if (!GT.hold) GT.goal = null;   /* the finger near the bike: a crawl; far: flat out */
  if (GT.revB) { rev = true; want *= MTB.slow; }   /* the Rev button: also while riding, slower */ const grip = 1 / (1 + t.cling * .3); want *= grip; t.v = t.v < want ? Math.min(want, t.v + MTC.acc * grip) : Math.max(want, t.v - MTC.brake);
  t.w = { x: t.w.x + Math.cos(t.yaw) * t.v, y: t.w.y + Math.sin(t.yaw) * t.v }; if (gtOut(t.w, .45) && t.v > .04) t.v *= .95;
  for (let x = Math.floor(t.w.x - .5); x <= Math.floor(t.w.x + .5); x++) for (let y = Math.floor(t.w.y - .5); y <= Math.floor(t.w.y + .5); y++) { if (!isTreeSpot(x, y) || gtGone(x, y)) continue; const c = { x: x + .5, y: y + .5 }, r = dist(c, t.w); if (r < .5 && r > .001) { t.w = { x: c.x + (t.w.x - c.x) / r * .5, y: c.y + (t.w.y - c.y) / r * .5 }; t.v *= .97; } }   /* round a tree, not through it */
  gtOut(t.w, .45); gtKeep(t.w); if (rev && !t.rev) SFX('rev'); t.rev = rev ? t.rev + 1 : 0; if (t.rev && t.rev % 66 === 0) SFX('rev'); else if (!t.rev && tick % 16 === 0) SFX('bike');
  const ear = rev ? MTC.rev : MTC.near + MTC.ride * t.v / MTC.v; t.ear += (ear - t.ear) * (rev ? .035 : .06); if (t.hitT > 0) t.hitT--;
}
function mtHurt(n) { const t = GT.t; if (GT.ph !== 'drive' || t.safe > tick) return; t.safe = tick + 22;   /* a crowd's hands take turns: there is time to pull away */ const was = t.hp; t.hp = Math.max(0, t.hp - n); t.hitT = 9; gtFloat(t.w, '-' + n, '#ff6e62'); SFX('hurt'); if (was >= 45 && t.hp < 45) gtNews('Rider hurt. Stop at a gate to heal.', true); if (t.hp <= 0) mtCaught(); }
function mtCaught() {   /* off the bike, and on foot from here (gtFoot) */
  const t = GT.t, s = GT.crew[0], a = t.yaw - 1.57; t.v = 0; t.ear = 0; t.rev = 0; mtLetGo(); GT.wantOff = false; GT.fled = 1; GT.ph = 'foot'; GT.goal = GT.hold = GT.mark = null; GT.pid = null; GT.home = GT.box.gates.slice().sort((p, q) => dist(p, t.w) - dist(q, t.w))[0]; SFX('breach'); gtPuff(t.w, 8);
  delete s.gtDrive; s.w = { x: t.w.x + Math.cos(a) * .7, y: t.w.y + Math.sin(a) * .7 }; gtOut(s.w, .4); s.hp = s.max * .6; s.mode = 'walk'; s.gtCd = 20; s.gtIn = false; s.target = null; s.gtZ = null; for (const z of S.z) { z.on = 0; if (z.hp > 0 && dist(z.w, t.w) < 1.8) z.stunT = tick + 80; } gtNews('Caught! Run for the gate.', true); }
/* ---- the dead ---- */
function mtSpawn(kind, x, y) {
  const n = S.z.length; gtSpawn(kind, x, y); if (S.z.length === n) return; const z = S.z[n], B = GT.box, m = .47, east = x > B.x1, gap = GT.gap && !GT.gap.done && east && kind !== 'brute';
  z.aim = kind === 'brute' ? (east ? { x: B.x1 + m, y: MT_POST[1][1] + rnd() } : { x: MT_POST[0][0] + rnd() - .5, y: B.y1 + m })   /* where a guard can reach it */ : gap ? { x: B.x1 + m, y: GT.gap.y + (rnd() - .5) * 1.2, gap: 1 } : east ? { x: B.x1 + m, y: Math.min(B.y1 - 1, y) } : { x: Math.min(B.x1 - 1, x), y: B.y1 + m }; }
function mtWaves() {
  if (GT.lull > 0) { if (--GT.lull === 0) { const w = MTW[++GT.wave]; GT.left = w.n; GT.big = w.big || 0; GT.spT = 0; if (w.gap) mtGap(); gtNews(w.say, true); SFX('alarm'); } return; }
  const W = MTW[GT.wave], B = GT.box; if (GT.left > 0 || GT.big) { if (--GT.spT <= 0 && gtAlive().length < 50) { GT.spT = 400 + rnd() * 120; const side = W.side[Math.floor(rnd() * W.side.length)], spot = () => (side === 's' ? { x: B.x0 + 4 + rnd() * 9, y: ROWS - 1.4 } : { x: COLS - 1.4, y: B.y0 + 11 + rnd() * 10 }), me = GT.crew[0].w, c = [spot(), spot(), spot(), spot(), spot()].sort((a, b) => dist(b, me) - dist(a, me))[0]   /* not on top of the rider */, at = () => { let w; for (let i = 0; i < 24; i++) { const o = i < 6 ? c : spot(); w = { x: o.x + (rnd() - .5) * 3, y: o.y + (rnd() - .5) * 4 }; gtKeep(w); if (dist(w, me) > 3.5) break; } return [w.x, w.y]; };
      for (let i = 0; i < 9 && GT.left > 0; i++, GT.left--) mtSpawn(W.kinds[Math.floor(rnd() * W.kinds.length)], ...at()); if (GT.big && GT.left < W.n * .6) { GT.big--; mtSpawn('brute', ...at()); } } return; }
  if (gtAlive().length) return; if (GT.wave >= MTW.length - 1) { GT.ph = 'end'; GT.card = 'won'; SFX('reward'); return; }
  GT.t.hp = Math.min(100, GT.t.hp + 35); if (GT.off) GT.off.hp = Math.min(100, GT.off.hp + 35); else GT.t.bk = Math.min(100, (GT.t.bk ?? 100) + 35); GT.lull = MTC.lull; GT.fence = Math.min(GTC.fence, GT.fence + GTC.fence * .3); for (const t of trapMap().values()) t.ch = TRAP_DEFS[t.type].ch; Wd.bump(world); gtNews('Quiet for now. Traps are set again.'); SFX('chime'); }
function mtGap() {   /* one length of the east fence is down, and somebody works on it from inside */
  const e = world.edges && [...world.edges.values()].find((q) => q.s === 'v' && q.x === MT_GAP[0] && q.y === MT_GAP[1] && q.type !== 'gate'); GT.gap = { e, was: e ? e.broken : false, x: MT_GAP[0], y: MT_GAP[1] + .5, fix: 0 }; if (e) { e.broken = true; Wd.bump(world); } SFX('breach');
  const s = GT.fixer; if (s) { s.w = { x: MT_GAP[0] - .75, y: MT_GAP[1] + .5 }; s.mode = 'hammer'; s.moving = false; } }
function mtMend() {
  const G = GT.gap; if (!G || G.done) return; let n = 0; for (const z of S.z) if (z.hp > 0 && dist(z.w, G) < 2.4) n++; G.hot = n; const s = GT.fixer; if (s) s.mode = n ? 'free' : 'hammer'; if (n) return;
  G.fix += MTC.fix * (mtHelps() && GT.crew[0].mode === 'hammer' ? MTB.mend : 1); if (G.fix >= 100) { G.done = 1; if (G.e) { G.e.broken = false; Wd.bump(world); } if (s) { s.mode = 'free'; } gtNews('Fence fixed.'); SFX('build'); } }
function mtBash(z) { z.moving = false; z.mode = 'zbash'; const B = GT.box; z.faceB = { x: Math.max(B.x0 + 1, Math.min(B.x1 - 1, z.w.x)), y: Math.max(B.y0 + 1, Math.min(B.y1 - 1, z.w.y)) }; if (z.bite) return; z.bite = 52;
  if (gtBig(z) && !GT.saw.big) { GT.saw.big = 1; GT.saw.fence = 1; gtNews('Stop near the Brute to shoot it.', true); } GT.fence -= gtBig(z) ? 3 : z.aim.gap && !GT.gap.done ? .62 : .38; if (!GT.saw.fence) { GT.saw.fence = 1; gtNews('They are at the fence!', true); } if (Math.random() < .3) SFX('hit'); if (GT.fence <= 0) { GT.fence = 0; GT.ph = 'end'; GT.card = 'fence'; SFX('breach'); } }
function mtGo(z, to, sp) { const d = dist(to, z.w), k = Math.min(1, sp / Math.max(d, 1e-6)); z.moving = true; z.w = { x: z.w.x + (to.x - z.w.x) * k, y: z.w.y + (to.y - z.w.y) * k }; gtOut(z.w, .3); }
function mtZed(z, led) {   /* led: how many follow the bike. Returns the new number */
  if (z.hitT > 0) z.hitT--; if (z.hp <= 0) return led; if (z.stunT > tick) { z.moving = false; return led; } const t = GT.t, big = gtBig(z), px = z.w.x, py = z.w.y; if (z.bite > 0) z.bite--; let g = null, foot = GT.ph === 'foot';
  if (foot) { const s = GT.crew[0]; if (!s.gtIn && s.hp > 0 && dist(s.w, z.w) < 8) g = s; }
  else if (GT.ph === 'drive' && !big && !GT.stay) { const d = dist(t.w, z.w); if (z.on) { if (d <= Math.max(5.5, t.ear + MTC.give)) z.far = 0; else if (++z.far > MTC.slow) { z.on = 0; z.far = 0; led--; z.back = 1; if (!GT.saw.lost) { GT.saw.lost = 1; gtNews('Too far. They turn back.'); } } } else if (d < t.ear && led < MTC.cap) { z.on = 1; led++; GT.best = Math.max(GT.best, led); } if (z.on) g = t; if (GT.off && dist(GT.crew[0].w, z.w) < MTB.near) g = GT.crew[0]; }
  else if (GT.off && big && dist(GT.crew[0].w, z.w) < 1.6) g = GT.crew[0];
  if (g) { const d = dist(g.w, z.w), fast = z.type === 'runner'; if (d < .6) { z.moving = false; z.mode = 'zattack'; z.target = g; z.stateTicks = 9999; if (g === t) t.cling++; if (!z.bite) { z.bite = 50; if (GT.off) { if (g === t) mtDent(z); else mtGrab(z); if (GT.ph !== 'drive') return 0; } else if (foot) { g.hp -= 9; g.hitT = 9; gtFloat(g.w, '-9', '#ff6e62'); SFX('hurt'); if (g.hp <= 0) { g.hp = 0; g.mode = 'down'; g.moving = false; SFX('down'); } } else { mtHurt(fast ? MTC.run : MTC.bite); if (GT.ph !== 'drive') return 0; } } }
    else { z.mode = 'zchase'; z.target = null; mtGo(z, g.w, z.spd * (fast ? 1.12 : big ? 1 : MTC.walk)); } }
  else { const a = z.aim; z.target = null; if (dist(a, z.w) < .1) mtBash(z); else { z.mode = 'zmarch'; let to = a; if (gtCross(z.w, a, .4)) { to = gtVia(z.w, a); if (to !== a && dist(to, z.w) < .15) to = a; } mtGo(z, to, z.spd); } }
  if (z.moving) { const k = z.hp, r = GT.crew[0].hp; trapStep(z, px, py); GT.crew[0].hp = r;   /* a mine is the town's own: the rider knows where they lie */ if (k > 0 && z.hp <= 0) mtFell(z); }
  return led; }
function mtFell(z) { if (z.cnt) return; z.cnt = 1; GT.trap++; if (tick - (GT.cT || -999) < 90) GT.combo++; else GT.combo = 1; GT.cT = tick; if (GT.combo > 2) gtFloat(z.w, 'x' + GT.combo, '#ffd66b'); }
/* ---- the ones at home ---- */
function mtGuards() { for (const s of GT.guard) { const c = s.gtCd, z = gtShoot(s, rangeOf(s)); if (s.gtCd > c) s.gtCd = Math.round(s.gtCd * 1.5); s.moving = false; s.target = z || null; s.mode = z ? 'attack' : 'free'; s.stateTicks = s.gtCd || 0; } }
/* ---- the clock ---- */
function mtTick() {
  const t = GT.t, s = GT.crew[0]; pvMark(t); for (const o of S.sv) if (o.w) pvMark(o); for (const o of S.z) pvMark(o); tick++; if (tick % 60 === 30 && window.SND) { SND.music(true, S.day); SND.danger(S.z.length > 0, false); }
  if (GT.ph === 'drive' && !GT.stay) { if (GT.off) mtWalk(); else { mtDrive(); if (!GT.off) { s.w = { ...t.w }; s.moving = false; } } } t.cling = 0;
  let led = GT.ph === 'drive' ? mtLed().length : 0; for (const z of S.z.slice()) { led = mtZed(z, led); if (GT.ph === 'end') return; } GT.led = GT.ph === 'drive' ? mtLed().length : 0;
  if (tick % 10 === 5) { const L = S.z.filter((z) => z.hp > 0); logsTick(); for (const z of L) if (z.hp <= 0) mtFell(z); } for (const z of S.z) if (z.hp <= 0 && !z.cnt && !z.shot) mtFell(z);   /* a mine takes several at once */
  if (tick % 2 === 0) gtApart(); for (const z of S.z) gtOut(z.w, .28); S.z = S.z.filter((z) => z.hp > 0); mtGuards(); mtMend();
  if (GT.ph === 'drive') { if (!GT.stay && !GT.off) { const c = s.gtCd; s.eq.weapon = 'pistol'; gtShoot(s, rangeOf(s)); if (s.gtCd > c) s.gtCd *= t.v > .012 ? 4 : 2; }   /* one hand on the bars: few shots while riding, more when stopped */
    mtWaves(); const at = GT.box.gates.find((g) => dist(g, s.w) < 1.7); t.mend = 0; if (at && t.hp < 100 && t.v < .012 && !GT.hold && !mtPush() && !s.moving) { if (gtPick(s.w, 1.8)) { if (tick % 90 === 0) gtNews('Too many here to heal.', true); } else { t.mend = 1; t.hp = Math.min(100, t.hp + MTC.mend); if (t.hp >= 100) gtNews('Good as new.'); } } }
  else if (GT.ph === 'foot') { if (GT.goal && dist(GT.goal, s.w) < .8) { GT.goal = null; GT.home = GT.box.gates.slice().sort((a, b) => dist(a, s.w) - dist(b, s.w))[0]; } const k = mtPush(); if (k) { GT.goal = { x: s.w.x + k.x * 1.6, y: s.w.y + k.y * 1.6 }; gtOut(GT.goal, .5); gtKeep(GT.goal); } gtFoot(); }   /* a tap is a detour: then on to the gate */
  for (const z of S.z) if (z.hp <= 0) z.shot = 1; }
/* ---- what the player sees ---- */
const mtSum = () => `${GT.trap} on traps, ${GT.shot} shot.`;
const MT_CARDS = {
  start: () => ['Bait rider', 'Zombies follow the noise. Lead them over the traps. Rev to call more.', 'Ride'],
  pause: () => ['Paused', '', 'Go on'],
  won: () => ['The town is safe', `${mtSum()}${GT.best > 4 ? ` Longest tail: ${GT.best}.` : ''}`, 'Play again'],
  fence: () => ['The fence fell', `They are in the town. ${mtSum()}`, 'Try again'],
  home: () => ['The bike is lost', `${gtNm(GT.crew[0])} made it home. ${mtSum()}`, 'Try again'],
  down: () => ['Nobody made it back', mtSum(), 'Try again'] };
function mtOver(oval, lab, arrow, seen) {   /* from gtDraw */
  const t = GT.t, now = performance.now(), G = GT.gap; if (GT.ph !== 'drive') return; oval(t.w, t.ear, t.rev ? '#ffd66b' : '#fff', t.rev ? .75 : .38, t.rev ? 3.5 : 2); if (t.rev) oval(t.w, t.ear * (now % 700) / 700, '#ffd66b', .4, 2);
  if (GT.off) { const n = GT.off.hp; if (seen(t.w)) lab(t.w, `Bike ${Math.round(n)}%`, n < 35 ? '#ff8a78' : '#c6ff4d'); else arrow(t.w, '#c6ff4d', 'Bike'); }
  for (const z of S.z) if (z.on && z.hp > 0) oval(z.w, .2, '#ffd66b', .8, 2.5);
  if (GT.led && !GT.off) { const p = project(t.w.x, t.w.y), y = p.y - 98 * cam.z, s = GT.led + '/' + MTC.cap; ctx.globalAlpha = 1; ctx.font = '800 15px Manrope, sans-serif'; const w = ctx.measureText(s).width / 2 + 10; ctx.fillStyle = GT.led >= MTC.cap ? '#ffd66b' : '#161a21e8'; ctx.beginPath(); ctx.roundRect(p.x - w, y - 14, w * 2, 27, 13); ctx.fill(); ctx.fillStyle = GT.led >= MTC.cap ? '#1c2410' : '#fff'; ctx.fillText(s, p.x, y + 5); }
  if (G && !G.done && seen(G)) lab(G, G.hot ? 'Broken' : `Fixing ${Math.floor(G.fix)}%`, G.hot ? '#ff8a78' : '#c6ff4d');
  if (GT.led > 2) { const L = [...trapMap().values()].filter((q) => q.ch > 0).map((q) => ({ x: q.x + .5, y: q.y + .5 })); if (L.length && !L.some(seen)) arrow({ x: L.reduce((a, q) => a + q.x, 0) / L.length, y: L.reduce((a, q) => a + q.y, 0) / L.length }, '#c6ff4d', 'Traps'); }
  else if (GT.saw.big && S.z.some((z) => gtBig(z) && z.hp > 0)) { const z = S.z.find((q) => gtBig(q) && q.hp > 0); if (!seen(z.w)) arrow(z.w, '#ff8a78', 'Brute'); }
  else if (G && G.hot && !seen(G)) arrow(G, '#ffd66b', 'Hole'); }
