/* ---------------- 26 Dec: lead one survivor in a stronghold, a playable test (Sik Fai: "How would the joy stick control work for the survivor? And how about the squad control", and on the plan: "Yes also let review and audit the joy stick idea ... melee weapon, how the survivor auto behavior interact with the joy duck control, switching Between survivor and squad? Is that easy") ----------------
   Three ways to play the same small clinic, picked on the start card:
     tap    today's taps, unchanged
     hold   hold the ground: the leader runs to the finger (the town's way, 10q-lead.js)
     stick  a stick under the left thumb
   With hold and stick one person is the leader (H.lead). What the others do, and the buttons: 19e-lead-squad.js.
   A leader does nothing by themself but fight within reach; walking always wins over fighting. Only on a page with window.ZH_STICK, or ?stick=1. Nothing in it is saved.
   The three reviews behind the rules: docs/project/57-JOYSTICK-LEADER.md. */
var SLT = null, slArm = (!!window.ZH_STICK && window.ZH_STICK !== 'town') || QS.has('stick');
const SLC = { r: 48, dead: .18, leash: 80, sp: .024, start: 1.05, step: 1, cone: .766, run: .7, door: 18, body: .2, far: 4.5, near: 2, gap: .95, row: .55, hard: 1.4 };   /* hard: tougher than the Clinic at level 6, or every way of playing wins every time */
/* 27 Dec: every stronghold visit (Sik Fai: "The squad control is good"), while it is watched and Stick in fights is on (10r, stickOn). SLT.real says it is no test. The raid camps and the defence of Greenwater have their own minds (20, 20b) and keep the taps.
   Gone from the view, or switched off: nobody leads, and everybody does as before. The squads are still there on coming back. */
function shStick() {   /* every drawn frame, and after a change in Settings */
  if (SLT ? !SLT.real : slArm) return; const H = S.sh, on = !!(H && H.view && H.phase !== 'done' && !H.camp && !H.auto && stickOn());
  if (!on) { if (!SLT) return; if (H && H.lead != null) { H.slWas = H.lead; H.lead = null; H.slMark = H.slBomb = null; H.come = false; H.qdPick = null; H.qdGone = [false, false, false]; H.qdZ = [null, null, null]; for (const q of H.units) if (q.hp > 0 && q.use == null && q.carry == null) { qdFree(q); q.pick = null; } } SLT = null; slDom(); slSay(null); shPanel(); return; }
  if (!SLT) { slCss(); SLT = { real: true, way: 'stick', best: {}, card: null, fin: null, y: 0, news: null }; } if (slLead(H)) return; const up = H.units.filter((q) => q.hp > 0), l = up.find((q) => q.id === H.slWas) || up.find((q) => !q.ally) || up[0]; if (!l || (H.lead != null && H.phase === 'done')) return;
  H.lead = l.id; H.come = true; H.trail = null; H.sel = []; H.order = null; H.focus = H.holdMode = H.throwMode = H.list = false; if (H.nSq == null) qdSplit(H, OPTS.squads || 2); shPanel(); }
const slHas = () => (!!SLT && !SLT.real) || (slArm && testTown());
const slLead = (H) => (H && H.lead != null ? H.units.find((q) => q.id === H.lead && q.hp > 0) || null : null);
const slIs = (s) => !!(S.sh && S.sh.lead != null && S.sh.lead === s.id);
/* ---- which way the leader is sent: { x, y } over the ground, length 1, or null ---- */
function slAxes(H) { const a = ZH3D.shProject(H.cx, H.cy, 0), bx = ZH3D.shProject(H.cx + 1, H.cy, 0), by = ZH3D.shProject(H.cx, H.cy + 1, 0); return a && bx && by ? { ax: a.x, ay: a.y, m00: bx.x - a.x, m01: by.x - a.x, m10: bx.y - a.y, m11: by.y - a.y } : null; }   /* a tile's two sides on the screen */
function slGround(m, dx, dy) { const det = m.m00 * m.m11 - m.m01 * m.m10 || 1; return { x: (m.m11 * dx - m.m01 * dy) / det, y: (-m.m10 * dx + m.m00 * dy) / det }; }
function slPush(H, s) {
  if (H.slBot !== undefined) return H.slBot;   /* the checks and the automatic players steer here */
  const F = SLT && SLT.fin; if (!F || F.old || !window.ZH3D || !ZH3D.shProject) return null; const m = slAxes(H); if (!m) return null; let v;
  if (SLT.way === 'stick') { const sx = F.x - F.bx, sy = F.y - F.by; if (Math.hypot(sx, sy) < SLC.r * SLC.dead) return null; v = slGround(m, sx, sy); }
  else { if (!F.on) return null; const p = ZH3D.shProject(s.w.x, s.w.y, 0); if (!p) return null; const c = cv.getBoundingClientRect(); v = slGround(m, F.x - c.left - p.x, F.y - c.top - p.y); if (Math.hypot(v.x, v.y) < (s.moving ? .16 : .4)) return null; }
  const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; }
/* ---- the legs: straight where they are sent, along walls and props, never through them ---- */
function slFree(H, x, y, r) { const g = shGrid(); for (const [a, b] of [[-r, -r], [r, -r], [-r, r], [r, r]]) { const c = shCell({ x: x + a, y: y + b }), v = g[c.y] && g[c.y][c.x]; if (!v) return false; if (v[0] === 'D') { const d = H.doors[+v.slice(1)]; if (!d.open && !d.broken) { H.slDoor = d; return false; } } if (H.blocks && H.blocks.some((q) => q.x === c.x && q.y === c.y && q.hp > 0)) return false; } return true; }
function slWalk(H, s, v, sp) {
  const r = slFree(H, s.w.x, s.w.y, SLC.body) ? SLC.body : .02, dx = v.x * sp, dy = v.y * sp, to = (x, y) => { const o = shSolidOut({ x, y }, dx, dy); return slFree(H, o.x, o.y, r) && dist(o, s.w) < sp * 1.6 ? o : null; }; H.slDoor = null;
  let n = to(s.w.x + dx, s.w.y + dy); const d = H.slDoor;
  if (d && !d.locked && !d.sealed) { if (d.slAt !== H.t - 1) d.slN = 0; d.slAt = H.t; if (++d.slN >= SLC.door) { d.slN = 0; shDoorOpen(d); } }   /* a door opens for somebody who means it, not for a shoulder in passing */
  if (!n) { const X = Math.abs(dx) > .2 * sp && to(s.w.x + dx, s.w.y), Y = Math.abs(dy) > .2 * sp && to(s.w.x, s.w.y + dy); n = X && Y ? (Math.abs(dx) > Math.abs(dy) ? X : Y) : X || Y || null; }
  if (!n) for (const k of [.3, .6, .9]) { for (const e of [1, -1]) { const px = -v.y * e, py = v.x * e; if (!n && slFree(H, s.w.x + px * k + v.x * .3, s.w.y + py * k + v.y * .3, SLC.body)) n = to(s.w.x + px * sp, s.w.y + py * sp); } }   /* just beside a doorway: into it */
  if (n) { s.w = n; return true; } return false; }
/* ---- the leader's whole turn. false: the ordinary turn after all (down, working on something, or the blow itself) ---- */
const slSees = (H, s, z) => z.hp > 0 && !z.hid && !z.frozen && !z.friend && z.mode !== 'sleep' && shSee(s.w, z.w);
function slLeader(s, zs) {
  const H = S.sh; if (s.hp <= 0) return false; const w = weaponOf(s), gun = !!w.ranged, reach = gun ? Math.min(4.5, rangeOf(s)) : SLC.start, v = slPush(H, s);
  if (s.mode === 'recover') { if (!s.slRest) { s.slCd = H.t + Math.round(s.stateTicks / (s.slRun ? SLC.run : 1)); s.slSoft = H.t + s.stateTicks / 2; } s.slRun = s.slRest = 0; s.mode = 'free'; }   /* a shot on the run: 70% of the pace */
  if (v && !((s.use != null || s.pick != null) && s.slHeld && H.slBot === undefined)) { s.use = null; s.pick = null; } if (!v) s.slHeld = 0;
  if (s.use != null || s.pick != null) { s.slAt = { ...s.w }; return false; }
  s.moveTo = null; s.shPost = null; s.shPostDoor = null; s.path = null;   /* nobody else's orders */
  if (s.reloadT > 0 && --s.reloadT <= 0) reloadGun(s);
  const near = (R, ok) => { let b = null, bd = R; const o = H.slMark && H.slMark.hp > 0 ? H.slMark : null; if (o && dist(o.w, s.w) <= R && (slSees(H, s, o) || (o.mode === 'sleep' && !o.hid && shSee(s.w, o.w))) && (!ok || ok(o))) return o; for (const z of zs) { const d = dist(z.w, s.w); if (d <= bd && slSees(H, s, z) && (!ok || ok(z))) { bd = d; b = z; } } return b; };
  const toward = (z) => { const dx = z.w.x - s.w.x, dy = z.w.y - s.w.y, l = Math.hypot(dx, dy) || 1; return (dx * v.x + dy * v.y) / l > SLC.cone; }, ready = H.t >= (s.slCd || 0) && !(s.reloadT > 0);
  const land = (z) => { s.target = z; s.mode = 'attack'; s.stateTicks = 1; return false; };   /* the ordinary turn lands it: the same damage, magazine and noise */
  if (s.mode === 'attack') {   /* a melee swing on its way */ const z = s.target; if (!z || z.hp <= 0 || (v && !toward(z))) { s.mode = 'free'; s.target = null; } else if (--s.stateTicks > 0) { s.moving = false; return true; } else return land(z); }
  if (v) { s.slAt = null; if (gun && ready) { const z = near(reach); if (z) { land(z); s.slRun = 1; slWalk(H, s, v, slSpeed(H, s)); return false; } }
    if (!gun && ready) { const z = near(reach, toward); if (z) { s.target = z; s.mode = 'attack'; s.stateTicks = 14; s.moving = false; s.faceW = { ...z.w }; return true; } }
    s.moving = slWalk(H, s, v, slSpeed(H, s)); s.mode = 'walk'; s.target = null; s.faceW = null; return true; }
  if (!s.slAt) s.slAt = { ...s.w }; const z = near(gun ? reach : reach + SLC.step, gun ? null : (q) => dist(q.w, s.slAt) <= reach + SLC.step); s.target = z;
  if (z && dist(z.w, s.w) <= reach) { s.moving = false; s.faceW = { ...z.w }; if (ready) { s.mode = 'attack'; s.stateTicks = 14; } else { s.mode = 'recover'; s.slRest = 1; s.stateTicks = 1; } return true; }
  if (z) { const dx = z.w.x - s.w.x, dy = z.w.y - s.w.y, l = Math.hypot(dx, dy) || 1, o = { ...s.w }; slWalk(H, s, { x: dx / l, y: dy / l }, SLC.sp * .85); if (dist(s.w, s.slAt) > SLC.step) { s.w = o; s.moving = false; s.mode = 'free'; } else { s.moving = true; s.mode = 'walk'; } return true; }
  s.moving = false; s.mode = 'free'; return true; }
function slSpeed(H, s) { return SLC.sp * (H.zones && H.zones.length ? shZoneSlow(s, 'u') : 1) * (s.carry != null ? .65 : 1) * (!weaponOf(s).ranged && (weaponOf(s).rate || 1) > 1.1 && H.t < (s.slSoft || 0) ? SLC.run : 1); }   /* a sledge or an axe drags behind for a moment */
/* ---- the others: on the leader's trail, one behind the other. They fight what comes close, and break off when the leader gets far away ---- */
function slTrail(H) { const l = slLead(H); if (!l) return; const T = H.trail || (H.trail = []), a = T[0]; if (!a || dist(a, l.w) > .3) { T.unshift({ x: l.w.x, y: l.w.y }); if (T.length > 60) T.length = 60; } }
function slBehind(H, s) {   /* this one's place on the trail */
  const L = H.units.filter((q) => q.hp > 0 && q.id !== H.lead && !q.shPost && !qdAway(H, q)); if (qdOn(H)) L.sort((a, b) => ((b.sq || 0) === qdMe(H)) - ((a.sq || 0) === qdMe(H))); const i = L.indexOf(s), l = slLead(H), want = SLC.gap + SLC.row * i; let d = 0, p = l.w; for (const q of H.trail || []) { d += dist(p, q); if (d >= want) return q; p = q; } return p; }
const slBusy = (s) => s.moveTo || s.shPost || s.use != null || s.pick != null || s.carry != null || qdAway(S.sh, s);
function slBack(s) {   /* at the start of their turn: too far from the leader, so they leave the fight */
  const H = S.sh, l = slLead(H); if (!l || !H.come || qdMark(H, s) || s.hp <= 0 || slBusy(s)) { s.slFar = 0; return false; } const d = dist(s.w, l.w); s.slFar = s.slFar ? d > SLC.near : d > SLC.far; if (!s.slFar || s.mode === 'attack' || s.reloadT > 0) return false; s.target = null; s.mode = 'walk'; shGo(s, slBehind(H, s), SLC.sp * 1.1, 'u'); return true; }
function slFollow(s) { const H = S.sh, l = slLead(H); if (!l || !H.come || qdAway(H, s)) return false; const to = slBehind(H, s), d = dist(s.w, to), P = s.slP; if (d < (s.slGo ? .3 : .8)) { s.slGo = 0; return false; } if (!s.slGo && P && dist(P.to, to) < .3) return false;   /* as near as the others let them */
  if (!s.slGo || dist(P, s.w) > .25) { s.slGo = 1; s.slP = { ...s.w, t: H.t, to }; } else if (H.t - P.t > 40) { s.slGo = 0; P.to = to; return false; } s.mode = 'walk'; shGo(s, to, SLC.sp, 'u'); return true; }
function slTurn(s, zs) { return slIs(s) ? slLeader(s, zs) : slSquad(s, zs); }
/* ---- fingers. true: this finger is the leader's ---- */
function slTop() { const H = S.sh, o = H && H.lead != null && $('sl'); if (o) return innerHeight - (parseFloat(getComputedStyle(o).paddingBottom) || 0); const e = document.querySelector('#shPanel .shTeams') || $('shPanel'), b = e && e.getBoundingClientRect(); return b && b.height ? b.top : innerHeight; }   /* where the menu begins. Without the row above the teams, which comes and goes */
function slStop() { if (!SLT) return; SLT.fin = null; const H = S.sh; if (H && H.phase !== 'done' && !H.paused) shCall('pause'); }   /* the phone goes to another app */
function slDown(e, n) {   /* n: how many other fingers are on the map */
  const H = S.sh; if (!slLead(H) || H.ring || H.back || shStopped() || SLT.fin || (SLT.way === 'hold' && (n || H.qdPick != null))) return false; const y1 = slTop(), r = cv.getBoundingClientRect();   /* the stick's corner is always the stick's, whatever other fingers do */
  if (SLT.way === 'stick' && !(e.clientX - r.left < r.width * .56 && e.clientY > innerHeight * .42 && e.clientY < y1)) return false;
  SLT.fin = { id: e.pointerId, x: e.clientX, y: e.clientY, bx: e.clientX, by: e.clientY, t: e.timeStamp, on: 0, pk: H.qdPick != null }; if (SLT.way === 'hold') { const f = SLT.fin; setTimeout(() => { if (SLT && SLT.fin === f && !f.on) slOn(f); }, 220); } return true; }
function slLate(e, st) { return st.late && SLT.way === 'stick' && !SLT.fin && slDown({ pointerId: e.pointerId, clientX: st.x, clientY: st.y, timeStamp: e.timeStamp }, 0) && slMove(e); }   /* a thumb put on the stick while the game stood still: it steers as soon as the game goes on */
function slOn(f) { f.on = 1; const H = S.sh; if (H) { if (H.qdAuto) qdPick(H, null); if (H.free && H.qdPick == null) { H.free = false; H.flrSnap = true; } const l = slLead(H); if (l) l.use = l.pick = null; } }
function slMove(e) { const f = SLT && SLT.fin; if (!f || f.id !== e.pointerId) return false; f.x = e.clientX; f.y = e.clientY; const d = Math.hypot(f.x - f.bx, f.y - f.by); if (!f.on && d > SLC.r * SLC.dead) slOn(f); if (SLT.way === 'stick' && d > SLC.leash) { f.bx = f.x - (f.x - f.bx) / d * SLC.leash; f.by = f.y - (f.y - f.by) / d * SLC.leash; } return true; }
function slUp(e, cancel) { const f = SLT && SLT.fin; if (!f || f.id !== e.pointerId) return false; SLT.fin = null; const H = S.sh, r = cv.getBoundingClientRect(); if (!cancel && H && !f.on && (e.timeStamp - f.t < 300 || f.pk) && !(SLT.way === 'stick' && Math.hypot(f.x - slRest(r), f.y - (slTop() - 20 - SLC.r)) < SLC.r + 8)) shTap(e.clientX, e.clientY); return true; }   /* a thumb that only rests on the stick orders nothing */
/* a second finger soon after the first, before that one has led: the two of them zoom */
const slBoth = () => { const f = SLT && SLT.fin; if (!f || f.on || SLT.way === 'stick') return null; SLT.fin = null; return f; };
/* ---- the message line and the marks ---- */
function slSay(H) { let o = $('slSay'); const e = $('say'); if (!H || !e || !SLT || SLT.card || SLT.real) { if (o) o.remove(); return; } if (!o) { o = document.createElement('div'); o.id = 'slSay'; document.body.appendChild(o); } if (o.textContent !== e.textContent) o.textContent = e.textContent; o.style.opacity = getComputedStyle(e).opacity; const t = document.querySelector('#sl .top') || $('shTop'); o.style.top = Math.round((t ? t.getBoundingClientRect().bottom : 60) + 8) + 'px'; }   /* the game's messages: this page hides the town's own line */
function slDraw(H, HU) {   /* on the floor: the leader's ring, and where a slam will land */
  if (!SLT) return; const m = window.ZH3D && ZH3D.shProject && slAxes(H); if (!m) return; const ring = (w, r, col, fill, lw) => { ctx.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832, p = ZH3D.shProject(w.x + Math.cos(a) * r, w.y + Math.sin(a) * r, .03); if (!p) return; if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); } if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); };
  slMarks(H, ring);
  for (const z of H.zs) if (z.hp > 0 && z.tellT && z.pat === 'slam') { ring(z.w, 1.9, '#ff5a4e', 'rgba(255,70,50,.2)', 3); ring(z.w, 1.9 * Math.max(.05, 1 - (z.tellT - H.t) / 55), 'rgba(255,120,90,.9)', null, 2); }
  const l = slLead(H); if (!l) return; ring(l.w, .36, slCol(H), slCol(H) + '40', 4); if (l.reloadT > 0) { const p = ZH3D.shProject(l.w.x, l.w.y, 2), T = Math.round((weaponOf(l).reload || 2) * 60); if (p) { ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.arc(p.x, p.y - 10, 9, 0, 6.2832); ctx.stroke(); ctx.strokeStyle = '#ffd56b'; ctx.beginPath(); ctx.arc(p.x, p.y - 10, 9, -1.57, -1.57 + 6.2832 * (1 - l.reloadT / T)); ctx.stroke(); } } }
/* ---------------- the test itself: a corner of the Clinic, on one floor ---------------- */
function shPlanStick(lv) { const P = shNewPlan(32, 17, { theme: 'clinic', noEdgeProps: true }), TT = '#dde4e6', D = (...a) => shDeco(P, ...a);
  shRoom(P, 'lobby', 0, 4, 7, 8, 'The Emergency Hall', TT); shRoom(P, 'hall', 8, 6, 12, 4, 'The Corridor', TT); shRoom(P, 'ward', 9, 0, 8, 5, 'The Ward', '#d6e5e0'); shRoom(P, 'power', 10, 11, 7, 5, 'The Power Room', '#bdbfba'); shRoom(P, 'theatre', 21, 3, 10, 10, 'The Operating Theatre', '#86adb0');
  shLink(P, 'lobby', 'hall'); shLink(P, 'ward', 'hall', false, 12, 1); shLink(P, 'power', 'hall', false, 13, 1); shLink(P, 'hall', 'theatre');
  P.weak = [.55, .7]; Object.assign(P.spawn, { lobby: [], hall: [['walker', 7], ['runner', 1]], ward: [['walker', 4]], power: [['walker', 4], ['runner', 1]], theatre: [['walker', 5]] });
  shThing(P, 'locker', 15, 1, { use: 4, label: 'Empty the medicine locker', icon: '💊', loot: { meds: 3 }, task: 'locker' }); shThing(P, 'generator', 15, 14, { use: 5, fast: ['Mechanic', 'Engineer'], label: 'Start the power', icon: '⚡', task: 'power', doneText: '⚡ Power on' });
  P.boss = { room: 'theatre', type: 'brute', name: 'The Butcher of Ward 3', hp: 1000, atk: 14, big: 1.6, spd: .011, pat: 'slam' }; P.route = ['lobby', 'hall', 'power', 'theatre']; P.startRoom = 'lobby'; P.bossRoom = 'theatre'; P.start = { x: 2, y: 7 }; P.exit = { x: .6, y: 8.5 };
  P.tasks = [{ k: 'use', id: 'power', label: 'Start the power' }, { k: 'boss', label: 'Kill the Butcher' }, { k: 'use', id: 'locker', opt: true, label: 'Side: the medicine locker' }]; P.botOrders = ['power', 'locker'];
  P.tick = (H) => { if (H.woke.theatre && !H.slWave && H.t - H.woke.theatre > 480) { H.slWave = 1; const sp = shWorld(1, 7), TK = SH_DEFS.clinic.tough; for (let i = 0; i < 7; i++) { const zd = zombieTypes[i ? 'walker' : 'runner']; H.zs.push({ type: i ? 'walker' : 'runner', room: 'lobby', w: { x: sp.x + (i % 3) * .5, y: sp.y + Math.floor(i / 3) * .5 - .5 }, hp: Math.round(zd.hp * TK * .55 * SLC.hard), max: Math.round(zd.hp * TK * .55 * SLC.hard), atk: zd.atk * TK * .7 * SLC.hard, spd: (zd.chase || .012) * 1.25, mode: 'idle', stateTicks: 0, target: null, moving: false, phase: i * 13 }); } say('More are coming from behind!'); SFX('alarm'); } };
  P.look = { noYard: 1, plain: 1, cap: '#c9d6d0', dado: '#7fb7a3', dadoH: .3, door: '#9cc7b6', border: { theatre: { col: '#4f7f86', w: .2 } }, lines: [{ room: 'hall', col: '#c9412e', at: .5, w: .08 }], ground: [{ x: -4, y: -3, w: 40, h: 23, k: 'paving' }] };
  D('reception', 5, 4.1); D('chairs', .4, 4, { n: 3 }); D('plant', -.2, 11); D('vending', 6.1, 11, { r: 3 }); D('wheelchair', 4.6, 10.6); D('papers', 3, 8); D('gurney', 10.6, 5.8); D('chairs', 16, 9.4, { n: 3, r: 2 }); D('smear', 17, 7.8, { len: 3 }); D('bin', 19, 5.8); for (const x of [9.2, 11]) for (const y of [0, 2.4]) D('gurney', x, y); D('monitor', 10.6, .4); D('cabinet', 13.4, -.3); D('drums', 10, 15); D('elecbox', 16.4, 12, { n: 2, r: 3 }); D('pipe', 12, 15.4, { n: 4 }); D('watertank', 10.3, 11.6);
  D('optable', 28, 5); D('lightbox', 24, 2.7); D('lightbox', 26, 2.7); D('cabinet', 30.2, 7, { r: 3 }); D('trolley', 22, 11.6); D('gascyl', 30.2, 11, { n: 2, r: 3 }); D('blood', 25.6, 8, { s: 1.4 }); return P; }
const SL_WAY = { tap: ['Tap', 'Today’s way: pick, then tap.'], hold: ['Hold', 'Hold the ground. They run to your finger.'], stick: ['Stick', 'Left thumb steers.'] }, SL_ARM = { machete: 'Machete', sledge: 'Hammer', rifle: 'Rifle' };
let slWay = 'stick', slWpn = 'machete', slSqN = 2;
function slStart() {   /* six people as in the practice squad, the first one leads */
  if (!testTown() || S.cut || GT || LT) return 'Only in a test town.'; S.sh = null; const plan = SH_PLANS.clinic, jobs = ['Guard', 'Police Officer', 'Medic', 'Scavenger', 'Mechanic', 'Guard'], wp = [slWpn, 'rifle', 'pistol', 'crossbow', 'bat', 'machete'], sq = jobs.map((j, i) => { const q = mk(FIRST_NAMES[(i * 7 + 3) % FIRST_NAMES.length], j, 6, 0, 0, i); q.eq = { weapon: wp[i], armor: 'leather', head: null, acc: null }; setMaxHp(q); q.hp = q.max; q.ammo = ITEMS[wp[i]].mag || 0; q.id = 80000 + i; return q; });
  S.shCoached = true; SH_PLANS.clinic = shPlanStick; SH_TURN.clinic = null; S.sv.push(...sq); const r = startStronghold('clinic', sq.map((q) => q.id), { practice: true, quiet: true, lv: 6, auto: false }); S.sv = S.sv.filter((q) => !sq.includes(q)); SH_PLANS.clinic = plan; if (!r.ok) return r.why;
  const H = S.sh; SLT = Object.assign(SLT || { best: {} }, { way: slWay, card: null, fin: null, y: 0, news: null }); if (slWay !== 'tap') { H.lead = H.units[0].id; H.come = true; qdSplit(H, slSqN); } H.dmg = {}; H.kit = true; S.meds = 3; S.ex = { pipebomb: 3 }; for (const z of H.zs) { z.hp = z.max = Math.round(z.max * SLC.hard); z.atk *= SLC.hard; } shPanel(); return 'Stick'; }
function slEnd(H, won, fled) { const t = Math.round(H.t / 60), up = H.units.filter((q) => q.hp > 0).length; S.sh = null; shPanel(); slDom(); if (won) { const b = SLT.best[SLT.way]; if (!b || t < b) SLT.best[SLT.way] = t; } SLT.card = 'end'; SLT.last = { won, fled, t, up }; SFX(won ? 'reward' : 'down'); slCard(); }
const slT = (t) => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
function slCss() { gtCss(); if ($('slCss')) return; const c = document.createElement('style'); c.id = 'slCss'; c.textContent = `html.slOn body *:not(canvas):not(:has(canvas)):not(#gt):not(#gt *):not(#shPanel):not(#shPanel *):not(#shTop):not(#shTop *):not(#shTap):not(#shPick):not(#shPick *):not(#sl):not(#sl *):not(#slSay):not(#worldLoad):not(#worldLoad *):not(#crash):not(#crash *){visibility:hidden!important;pointer-events:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}html.slOn #shPanel [data-c=view]{display:none}html.slOn:has(#gt .card) #shPanel,html.slOn:has(#gt .card) #shTop{visibility:hidden}
    #slSay{position:fixed;left:50%;transform:translateX(-50%);z-index:41;max-width:80%;padding:6px 12px;border-radius:16px;background:#161a21d9;color:#fff;font:800 13px Manrope,Nunito,sans-serif;text-align:center;pointer-events:none}#slSay:empty{display:none}
    @media (max-height:480px){html:is(.slOn,.tkOn) #gt .card{padding:8px 16px;bottom:4px}html:is(.slOn,.tkOn) #gt .rds{margin-bottom:6px}html:is(.slOn,.tkOn) #gt .rds button{min-height:40px}html.slOn #gt .rds+p{display:none}html:is(.slOn,.tkOn) #gt .card :is(h2,p,small){margin-bottom:4px}html:is(.slOn,.tkOn) #gt .card [data-g]{min-height:44px}}
    ${SL_CSS}\n    ${QD_CSS}`; document.head.appendChild(c); }
function slCard() {
  slCss(); document.documentElement.classList.add('slOn'); let o = $('gt'); if (o) o.remove(); if (!SLT.card) return; const e = SLT.last, end = SLT.card === 'end', at = performance.now(), row = (k, M, on) => `<div class="rds">${Object.entries(M).map(([i, n]) => { const b = k === 'way' && SLT.best[i]; return `<button data-${k}="${i}" style="${i === on ? 'background:#fff;color:#1c2410' : ''}"><b style="${i === on ? 'color:#1c2410' : ''}">${Array.isArray(n) ? n[0] : n}</b>${b ? slT(b) : ''}</button>`; }).join('')}</div>`;
  o = document.createElement('div'); o.id = 'gt'; o.style.zIndex = 9500; o.innerHTML = `<div class="card"><h2>${end ? (e.won ? 'Cleared' : e.fled ? 'Left' : 'Squad lost') : 'Lead a squad'}</h2><p>${end ? `${slT(e.t)} · ${e.up} of 6 standing` : 'Start the power, then kill the Butcher.'}</p>${tkPlaces(0)}<small>Controls</small>${row('way', SL_WAY, slWay)}<p>${SL_WAY[slWay][1]}</p>${slWay === 'tap' ? '' : `<small>Squads</small>${row('sqn', { 1: '1', 2: '2', 3: '3' }, String(slSqN))}`}<small>Your weapon</small>${row('wpn', SL_ARM, slWpn)}<button data-g="go">${end ? 'Again' : 'Start'}</button></div>`; document.body.appendChild(o);
  o.querySelectorAll('[data-way]').forEach((b) => { b.onclick = () => { slWay = b.dataset.way; SFX('click'); slCard(); }; }); o.querySelectorAll('[data-wpn]').forEach((b) => { b.onclick = () => { slWpn = b.dataset.wpn; SFX('click'); slCard(); }; }); o.querySelectorAll('[data-sqn]').forEach((b) => { b.onclick = () => { slSqN = +b.dataset.sqn; SFX('click'); slCard(); }; });
  tkPlace2(o); o.querySelector('[data-g]').onclick = () => { if (performance.now() - at < 400) return; SFX('click'); SLT.card = null; o.remove(); slStart(); }; }
/* the page starts in the test town itself: no title and no second load of the page. Without the town there is no test, so it asks for it again and never goes on to the normal game */
async function slTown() {
  const el = $('loading'), say0 = el.textContent;
  for (let n = 1; ; n++) {
    try { if ((await ttPut(12, await ttIndex())).ok) break; } catch (e) { /* no connection: again below */ }
    if (n % 3) { await new Promise((go) => setTimeout(go, 1000)); continue; }
    el.textContent = 'Couldn’t load. Tap to try again.'; await new Promise((go) => el.addEventListener('click', go, { once: true })); el.textContent = say0;
  }
}
function slWait() { if (townIn && worldOK && !titleOn) { slArm = false; if (testTown()) { awayFrom = 0; eventQueue.length = 0; { const l = $('lkBox'); if (l) l.remove(); } { const m = $('eventModal'); if (m) { m.innerHTML = ''; m.className = ''; } } modalOpen = false; closePick(); closeP(); if (CMD) cmdEnd(true); LES = null; slOpen(); } } }
function slOpen() { SLT = { way: slWay, best: {}, card: 'start', fin: null }; slCard(); }
