/* ---------------- 26 Dec: lead a survivor by holding the ground, a playable test (Sik Fai, of the gun truck: "i like the truck game, does the surivior take command has the same tap movement, it feels good") ----------------
   It did not: Take command (10d) took one tap a place, dragging moved the map, the view stayed behind and nobody shot on the way. Here, with somebody picked:
     hold   the ground: they run to the finger for as long as it is down, and the view goes with them. Lifting it stops them there (they fight around that spot, as after a tap)
     shoot  while they run, at whoever is marked, else the nearest in reach and in sight; the usual shot, magazine and reload (strike, 09)
     tap    as before: a zombie is marked, a fighter picked, the ground walked to (shooting on the way too)
     two fingers move and zoom the map, so one finger is free to lead
   Only on a page with window.ZH_LEAD, or in a test town (Test > Jump to > Lead a survivor). That test brings three waves into the town; nothing in it is saved. */
const LDC = { wait: 130, speed: 1.9, near: .16, tap: 300, reach: 60 };
var LD = null, LT = null, ldArm = !!window.ZH_LEAD;
const LT_WAVES = [{ n: 14, kinds: ['walker'] }, { n: 22, kinds: ['walker', 'walker', 'runner'] }, { n: 30, kinds: ['walker', 'runner', 'burnt', 'walker'], big: 3 }];
const testHas = () => gtHas() || !!HK || (hkArm && testTown()) || slHas() || tkHas() || !!LT || (ldArm && testTown());   /* a playable test runs, or is about to: no lessons, cards, hours away or saving */
const ldOn = () => !!(LT && CMD && !CMD.paused && !CMD.holdMode && !CMD.throwMode);
const ldBody = (L, p) => { const r = Math.max(26, .45 * tapTW()); let b = null, bd = r; for (const o of L) { const q = project(o.w.x, o.w.y), d = Math.hypot(p.x - q.x, p.y - (q.y - CHAR_H * TWs() * .5)); if (d < bd) { bd = d; b = o; } } return b; };
const ldFoe = (p) => ldBody(S.z.filter((z) => z.hp > 0 && !z.zoo), p);
/* ---- the finger ---- */
function ldDown(p, id, ts) {   /* true: this finger is the lead's */
  if (!ldOn()) return false;
  if (LD) { const z = LD.on && ldFoe(p); if (z) { ldMark(z); return true; } ldStop(); return false; }   /* a second finger marks a zombie; anywhere else both move the map */
  if (CMD.list) { CMD.list = false; cmdPanel(); } if (!cmdSel().length) return false;
  LD = { id, x: p.x, y: p.y, x0: p.x, y0: p.y, t: performance.now(), ts, far: false, on: false }; return false; }   /* wherever it starts, on a zombie or on themselves too: only a short, still touch is a tap */
const ldTap = (ts) => !!LD && !LD.far && ts - LD.ts < LDC.tap;   /* a phone that stutters may have begun to lead already: it was still a tap */
function ldMove(p, id) { if (!LD || LD.id !== id) return false; LD.x = p.x; LD.y = p.y; if (Math.hypot(p.x - LD.x0, p.y - LD.y0) > 8) { LD.far = true; ldGo(); } return true; }
function ldGo() { if (!LD || LD.on || !cmdSel().length) return; LD.on = true; CMD.mark = null; CMD.panAt = 0; if (tapStart) tapStart.moved = true; cmdSel().forEach(ldTake); SFX('click'); }
function ldTake(q) { q.cmd.moveTo = null; q.cmd.go = false; q.cmd.at = null; q.cmd.st = 'attack'; q.cmd.stand = false; cmdCome(q); }
function ldStop() { if (!LD) return; const on = LD.on; LD = null; if (on && CMD) { for (const q of cmdFighters()) if (q.cmd && q.cmd.led) { q.cmd.led = 0; q.cmd.at = { ...q.w }; ldRest(q); } cmdPanel(); } }
function ldRest(q) { q.purpose = null; q.mode = 'free'; q.stateTicks = 0; q.moving = false; q.path = null; q.pathGoal = null; }
function ldMark(z) { for (const q of cmdSel()) if (cmdFit(q)) q.cmd.order = z; SFX('click'); floats.push({ w: { ...z.w }, t: '⚔', col: '#ff8a7a', a: 45 }); }
/* ---- the legs ---- */
function ldGoal() { const w = unproject(LD.x, LD.y), B = Wd.BUILD; return { x: Math.max(B.x0 - 3, Math.min(B.x1 + 4, w.x)), y: Math.max(B.y0 - 3, Math.min(B.y1 + 4, w.y)) }; }
function ldAi(s) {   /* from cmdAi: a picked fighter while the finger is down. true: nothing else to do this tick */
  if (!LD || !LD.on || !CMD || !CMD.sel.includes(s.id) || s.carrying) return false; const c = s.cmd, L = cmdSel(), i = L.indexOf(s), g = LD.g || (LD.g = ldGoal());
  if (s.rescuing) { if (s.rescuing.rescuer === s) s.rescuing.rescuer = null; s.rescuing = null; } if (insideBuilding(s) || s.opOn) return false;
  c.led = 1; s.mode = 'walk'; s.purpose = 'cmd'; s.target = null; s.dest = null; s.why = 'With you'; s.stateTicks = 9999; s.gateW = null;
  let t = { x: g.x, y: g.y }; if (L.length > 1 && i > 0) { const a = i * 2.4, r = .55 + .16 * Math.sqrt(i); t = { x: g.x + Math.cos(a) * r, y: g.y + Math.sin(a) * r }; }   /* a team runs as a loose bunch round the finger */
  { const x = Math.floor(t.x), y = Math.floor(t.y); if (!Wd.walkable(world, x, y)) { const n = Wd.nearestWalkable(world, x, y); if (n) t = { x: n.x + .5, y: n.y + .5 }; } }
  const d = dist(s.w, t), sp = CHASE * LDC.speed; if (d < (s.moving ? LDC.near : .4)) { s.moving = false; s.path = null; s.pathGoal = null; }
  else if (ordClear(false, s.w, t)) { s.path = null; s.pathGoal = null; s.arrG = null; steer(s, t, Math.min(d, sp * TUNE.move * Math.max(.8, sMod(s, 'agi', .02)))); s.moving = true; }
  else { s.nearT = 0; s.arrG = null; if (followPath(s, t, sp) === 'fail') { s.moving = false; s.path = null; } }
  ldShoot(s); return true; }
/* ---- the shot on the run ---- */
function ldShoot(s) {
  const c = s.cmd, w = weaponOf(s); if (c.fire > 0) c.fire--; if (s.reloadT > 0) return;   /* ai() counts the reload down, on the run too */ if (c.fire > 0 || tick % 4 !== s.i % 4) return;
  const R = rangeOf(s) + (w.ranged ? 0 : .15), can = (z) => z.hp > 0 && !z.zoo && z.mode !== 'appear' && !zGone(z) && dist(z.w, s.w) <= R && !(w.fx === 'reach' ? reachCut(s, z, null) : wallCut(s.w, z.w)); let z = c.order && can(c.order) ? c.order : null, bd = 1e9; if (!z) for (const q of S.z) if (dist(q.w, s.w) < bd && can(q)) { bd = dist(q.w, s.w); z = q; }
  if (z && z !== c.order) z = pinTurn(s, z, S.z, can);
  if (!z) return; const keep = [s.mode, s.purpose, s.path, s.pathGoal, s.moving]; s.target = z; strike(s, false, true); [s.mode, s.purpose, s.path, s.pathGoal, s.moving] = keep; s.target = null; s.comboQ = 0; s.stateTicks = 9999; c.fire = Math.round((w.ranged ? 44 : 40) * (w.rate || 1)); }
/* ---- every tick and every drawn frame ---- */
function ldTick() { if (LD) { if (!ldOn()) ldStop(); else { if (!LD.on && performance.now() - LD.t > LDC.wait) ldGo(); LD.g = LD.on ? ldGoal() : null; } } if (LT) ltTick(); }
function ldView() {   /* the view goes with them, as with the truck */
  const now = performance.now(), dt = Math.min(.1, (now - (ldView.t || now)) / 1000); ldView.t = now; if (!LD || !LD.on) return; const L = cmdSel().filter((q) => q.cmd && q.cmd.led); if (!L.length) return; const w = { x: L.reduce((a, q) => a + q.w.x, 0) / L.length, y: L.reduce((a, q) => a + q.w.y, 0) / L.length }, p = project(w.x, w.y), k = 1 - Math.pow(.03, dt);
  cam.x += (VW / 2 - p.x) * k; cam.y += (VH * .46 - p.y) * k; clampCam(); }
function ldRing() { if (!LD || !LD.on) return; const w = unproject(LD.x, LD.y), p = project(w.x, w.y), r = TWs(); ctx.save(); ctx.strokeStyle = '#c6ff4d'; ctx.lineWidth = 3; ctx.globalAlpha = .9; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * .3, r * .15, 0, 0, 7); ctx.stroke(); ctx.restore(); }
function ldArrow() {   /* nobody in sight: which way the nearest is */
  if (!LT || LT.card || !CMD) return; const s = cmdSel()[0] || cmdFighters()[0], Z = S.z.filter((z) => z.hp > 0); if (!s || !Z.length) return; const at = (z) => project(z.w.x, z.w.y); if (Z.some((z) => { const p = at(z); return p.x > 0 && p.x < VW && p.y > 50 && p.y < VH - 130; })) return;
  const p = at(Z.reduce((a, b) => (dist(b.w, s.w) < dist(a.w, s.w) ? b : a))), cx = VW / 2, cy = VH * .45, a = Math.atan2(p.y - cy, p.x - cx), k = Math.min((VW / 2 - 28) / Math.max(.01, Math.abs(Math.cos(a))), VH * .32 / Math.max(.01, Math.abs(Math.sin(a)))); ctx.save(); ctx.translate(cx + Math.cos(a) * k, cy + Math.sin(a) * k); ctx.rotate(a); ctx.fillStyle = '#ff6e62'; ctx.strokeStyle = '#000b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath(); ctx.stroke(); ctx.fill(); ctx.restore(); }
/* ---------------- the test itself: three waves already inside the fence ---------------- */
function ltStart() {
  if (!testTown() || S.sh || S.cut || GT) return 'Only in a test town.'; const F = S.sv.filter(cmdAble); if (F.length < 2) return 'Needs two fighters at home.';
  awayFrom = 0; { const l = $('lkBox'); if (l) l.remove(); } eventQueue.length = 0; { const m = $('eventModal'); if (m) { m.innerHTML = ''; m.className = ''; } } modalOpen = false; closePick(); closeP(); if (CMD) cmdEnd(true); LES = null; for (const i of ['lesCard', 'lesRing', 'lesSpot']) { const e = $(i); if (e) e.remove(); }
  LT = { wave: -1, lull: 1, card: 'start', k0: S.kills, up: 0, tail: 0 }; S.z.length = 0; S.trader = null; S.dh = null; S.crisis = null; S.bossOn = null; S.nextBoss = S.day + 99; S.hour = 20; speedSet(1); S.testTown.freeAmmo = true;
  const G = ['rifle', 'assault', 'bat', 'magnum']; F.forEach((q, i) => { q.eq = { ...(q.eq || {}), weapon: G[i % G.length] }; q.hp = q.max; q.fatigue = q.hunger = q.thirst = 0; q.wounded = false; const w = ITEMS[q.eq.weapon]; q.ammo = w.mag || 0; q.dry = false; q.reloadT = 0; q.fleeT = 0; });
  const B = Wd.BUILD, c = LT.c = { x: (B.x0 + B.x1) / 2, y: (B.y0 + B.y1) / 2 }; F.slice(0, 4).forEach((q, i) => { const t = Wd.nearestWalkable(world, Math.floor(c.x) + i % 2, Math.floor(c.y) + 1 + (i >> 1)); if (t) { cmdOut(q); q.w = { x: t.x + .5, y: t.y + .5 }; } }); LT.lead = F[0].id; LT.men = F.slice(0, 4); LT.squad = LT.men.map((q) => q.id);
  S.sv.splice(0, S.sv.length, ...LT.men);   /* a squad of four and nobody else in town: enough to change teams, few enough that leading counts (nothing here is saved) */
  ltWave(); centerOn(c.x, c.y, Math.max(1.4, Math.min(1.7, VW / 260))); ltCard(); return 'Lead a survivor'; }
function ltWave() {   /* a wave comes in at three corners of the town, away from the picked */
  const W = LT_WAVES[++LT.wave], B = Wd.BUILD, P = S.sv.find((q) => q.id === LT.lead) || S.sv[0], C = [[B.x0 + 2, B.y0 + 2], [B.x1 - 2, B.y0 + 2], [B.x1 - 2, B.y1 - 2], [B.x0 + 2, B.y1 - 2]].map(([x, y]) => ({ x, y })).sort((a, b) => dist(b, P.w) - dist(a, P.w)).slice(0, 3);
  for (let i = 0; i < W.n + (W.big || 0); i++) { const c = C[i % 3], t = Wd.nearestWalkable(world, Math.floor(c.x + (rnd() - .5) * 5), Math.floor(c.y + (rnd() - .5) * 5)); if (t) { const n = S.z.length; spawn(t.x + .5, t.y + .5, i >= W.n ? 'brute' : W.kinds[i % W.kinds.length]); if (S.z.length > n) { const z = S.z[S.z.length - 1]; z.lt = 1; z.hp = z.max = Math.min(z.max, i >= W.n ? 170 : 34); } } }
  ltTop(); }
function ltTop() {   /* the wave and how many are left: the only line over the town */
  if (!LT || LT.card) return; let o = $('gt'); if (!o) { o = document.createElement('div'); o.id = 'gt'; o.innerHTML = '<div class="news"></div>'; document.body.appendChild(o); } const t = `Wave ${LT.wave + 1}/${LT_WAVES.length} · ${S.z.filter((z) => z.hp > 0).length} left`, n = o.querySelector('.news'); if (n && n.textContent !== t) n.textContent = t; }
function ltTick() {
  if (LT.card) return; if (S.hour !== 20) S.hour = 20; LT.up++; for (let i = S.z.length - 1; i >= 0; i--) if (!S.z[i].lt) S.z.splice(i, 1);   /* only the test's own */
  { const F = cmdFighters(); if (F.length) for (const z of S.z) if (z.hp > 0 && z.mode === 'idle' && !(z.stunT > tick)) { const o = F.reduce((a, b) => (dist(b.w, z.w) < dist(a.w, z.w) ? b : a)); if (dist(o.w, z.w) > 3) { followPath(z, o.w, CHASE * .62); z.moving = true; } } }   /* the ones who see nobody from afar come anyway */
  if (LT.up % 20 === 0) { for (let i = S.sv.length - 1; i >= 0; i--) if (!LT.men.includes(S.sv[i])) S.sv.splice(i, 1);
    const F = cmdFighters(); for (const z of S.z) if (F.length && z.hp > 0 && (!z.target || !(z.target.hp > 0)) && ['idle', 'wander', 'zmarch', 'free', 'walk', 'zwander', 'zwalk'].includes(z.mode)) { z.target = F.reduce((a, b) => (dist(b.w, z.w) < dist(a.w, z.w) ? b : a)); z.mode = 'zchase'; z.path = null; z.blocked = 0; } ltTop(); }
  if (!cmdFighters().length) { LT.card = 'down'; ldStop(); ltCard(); return; } const n = S.z.filter((z) => z.hp > 0).length, last = LT.wave >= LT_WAVES.length - 1;
  if (n !== LT.n) { LT.n = n; LT.tail = 0; } else if (n && ++LT.tail > 1200) { LT.tail = 0; ltPull(); }
  if (n <= (last ? 0 : 3)) { if (last) { LT.card = 'won'; ldStop(); SFX('reward'); ltCard(); return; } if (++LT.lull > 80) { LT.lull = 0; ltWave(); } } if (!CMD) ltLead(); ltPick(); }
function ltPick() {   /* somebody is always picked: when the one you lead falls, the nearest takes over, under the same finger */
  if (!CMD) return; const L = cmdSel(); if (L.length) { LT.at = { ...L[0].w }; return; } const F = cmdFighters(); if (!F.length) return; const a = LT.at || F[0].w, q = F.reduce((x, y) => (dist(y.w, a) < dist(x.w, a) ? y : x));
  CMD.sel = [q.id]; LT.lead = q.id; if (q.cmd && LD && LD.on) ldTake(q); floats.push({ w: { ...q.w }, t: q.name.split(' ')[0], col: '#c6ff4d', a: 90 }); cmdPanel(); if (!LD) cmdShow(true); }
function ltPull() {   /* twenty seconds without a kill: the far ones got lost behind a fence, so they come in again nearer */
  const s = cmdSel()[0] || cmdFighters()[0]; if (!s) return;
  for (const z of S.z) if (z.hp > 0 && !cmdFighters().some((q) => dist(q.w, z.w) < 6)) for (let i = 0; i < 12; i++) { const a = rnd() * 6.283, x = Math.floor(s.w.x + Math.cos(a) * 9), y = Math.floor(s.w.y + Math.sin(a) * 9); if (!Wd.walkable(world, x, y) || !nearTown({ x, y }, 1) || !Wd.findPath(world, tileOf(s.w), { x, y }, false, 0)) continue; z.w = { x: x + .5, y: y + .5 }; z.path = null; z.target = s; z.mode = 'zchase'; z.blocked = 0; break; } }
function ltLead() { if (!cmdFighters().length || !cmdStart()) return; CMD.sel = cmdFighters().some((q) => q.id === LT.lead) ? [LT.lead] : [cmdFighters()[0].id]; cmdPanel(); }
const LT_CARDS = { start: () => ['Lead a survivor', `${esc(S.sv.find((q) => q.id === LT.lead).name.split(' ')[0])} is picked.<br>Hold to run. They shoot as they go.<br>Tap a zombie to aim.<br>Two fingers move the map.`, 'Go'], won: () => ['The town is safe', `${S.kills - LT.k0} zombies down.`, 'Play again'], down: () => ['Nobody left to lead', `${S.kills - LT.k0} zombies down.`, 'Try again'] };
function ltCard() {
  gtCss(); if (!$('ltCss')) { const c = document.createElement('style'); c.id = 'ltCss'; c.textContent = 'html.ltOn body *:not(canvas):not(:has(canvas)):not(#gt):not(#gt *):not(#cmdPanel):not(#cmdPanel *):not(#worldLoad):not(#worldLoad *):not(#crash):not(#crash *){visibility:hidden!important;pointer-events:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}html.ltOn #cmdPanel .cbCard,html.ltOn #cmdPanel [data-c=back]{display:none!important}html.ltOn #gt .news{top:calc(env(safe-area-inset-top) + 14px);bottom:auto}'; document.head.appendChild(c); } document.documentElement.classList.add('ltOn'); let o = $('gt'); if (o) o.remove(); if (!LT.card) return; const C = LT_CARDS[LT.card](), start = LT.card === 'start', at = performance.now(); o = document.createElement('div'); o.id = 'gt'; o.style.zIndex = 9500; o.innerHTML = `<div class="card"><h2>${C[0]}</h2><p>${C[1]}</p><button data-g="go">${C[2]}</button>${window.ZH_LEAD || start ? '' : '<button data-g="leave">Leave</button>'}</div>`; document.body.appendChild(o);
  o.querySelectorAll('button').forEach((b) => { b.onclick = () => { if (performance.now() - at < 400) return; SFX('click'); if (!start) { if (b.dataset.g === 'go') { ltAgain(); return; } location.reload(); return; } LT.card = null; o.remove(); ltLead(); }; }); }
function ltAgain() { for (const q of LT.men) if (!S.sv.includes(q)) S.sv.push(q);   /* the dead play again too */
  for (const q of S.sv) if (isFighter(q) && q.eq && LT.squad.includes(q.id)) { q.hp = q.max; q.wounded = false; q.stable = false; q.rescuer = null; q.rescuing = null; q.carrying = null; q.fleeT = 0; if (!cmdAble(q)) { q.mode = 'free'; q.stateTicks = 0; } } LT = null; if (ltStart() !== 'Lead a survivor') location.reload(); }
function ldWait() { if (townIn && worldOK && !titleOn) { ldArm = false; if (testTown()) ltStart(); } }
