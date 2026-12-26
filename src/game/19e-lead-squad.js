/* ---------------- 26 Dec: the squad while one survivor is led (19d). Sik Fai: "I feel like the squad control is getting a little too complex and it kind of not very intuitive. The joystick element is good though I like that." ----------------
   You are one person; the others are one group that follows and fights by itself. Always on the screen: the stick, your skill, Stay / Come, Pause (Leave is in it).
   Heal, Bomb and Use / Open come up when they apply, each in its own place, so nothing moves under a thumb. A face makes you that person. Nothing is dragged, there are no teams and nothing to pick first.
   The rules and the four reviews: docs/project/57-JOYSTICK-LEADER.md */
const SLQ = { copy: 4, mark: 8, near: 6, step: 1.4, heal: .5, me: .25, seeB: 6.5, fuse: 30, slow: 72 };
const slOthers = (H) => H.units.filter((q) => q.hp > 0 && q.id !== H.lead), slWith = (H) => slOthers(H).filter((q) => !q.shPost), slN = (s) => esc(s.name.split(' ')[0]);
const slAwake = (z) => z.hp > 0 && !z.hid && !z.frozen && !z.friend && z.mode !== 'sleep';
/* ---- one of the others: before their ordinary turn. true: that was the turn ---- */
function slSquad(s, zs) {
  const H = S.sh, l = slLead(H); if (!l || s.hp <= 0 || s.use != null || s.pick != null || s.carry != null) return false;
  if (s.shPost) { s.order = null; return slPosted(H, s, zs); }
  if (slDodge(H, s)) return true; if (slBack(s)) return true;
  s.order = slAim(H, s, l); return false; }
function slAim(H, s, l) {   /* what the squad goes for: the zombie you tapped, or the one you are fighting. Otherwise their own eyes */
  const m = H.slMark, ok = (z) => z && z.hp > 0 && !(z.post && !weaponOf(s).ranged); if (ok(m)) return m; const z = l.target; return ok(z) && slSees(H, l, z) && dist(z.w, l.w) <= SLQ.copy ? z : null; }
function slPosted(H, s, zs) {   /* told to stay: a blade may step out to hit something, and goes back */
  if (weaponOf(s).ranged || s.moveTo || s.reloadT > 0 || s.mode === 'attack' || s.mode === 'recover') return false; const R = .8; let t = null, bd = 1e9;
  for (const z of zs) { const d = dist(z.w, s.w); if (d < bd && slAwake(z) && !z.post && dist(z.w, s.shPost) <= R + SLQ.step && shSee(s.w, z.w)) { bd = d; t = z; } }
  if (!t || bd <= shReachTo(s, t, R) + .15) return false; s.target = t; s.mode = 'chase'; shGo(s, t.w, .02, 'u'); return true; }
function slDodge(H, s) {   /* out of a boss's slam while it rears up; back in when it has landed */
  const z = H.zs.find((q) => q.hp > 0 && q.tellT && q.pat === 'slam' && q.tellT - H.t < 40); if (!z || s.mode === 'attack') return false; const d = dist(z.w, s.w); if (d > 2.5) return false; if (d > 2.1) { if (weaponOf(s).ranged) return false; s.moving = false; s.mode = 'free'; return true; }
  if (s.reloadT > 0 && --s.reloadT <= 0) reloadGun(s); if (s.mode === 'recover' && --s.stateTicks <= 0) s.mode = 'free'; const l = d || 1; s.target = null; if (s.mode !== 'recover') s.mode = 'walk'; s.moving = slWalk(H, s, { x: (s.w.x - z.w.x) / l, y: (s.w.y - z.w.y) / l }, SLC.sp); return true; }
/* ---- the skills of the others, by themselves. Search, Breach and Peek wait for you ---- */
function slAuto(H, l) {
  const near = H.zs.filter((z) => slAwake(z) && H.units.some((q) => q.hp > 0 && dist(q.w, z.w) < 6 && shSee(q.w, z.w))), boss = near.find((z) => z.boss);
  for (const s of H.units) { if (s.hp <= 0) continue; if ((s.crit || 0) >= 100 && s.target && s.target.boss && s.target.hp > 0) { s.crit = 0; s.critNext = true; }
    if (s === l || (s.abT || 0) > H.t || s.use != null || s.pick != null || s.carry != null) continue; const k = shAbil(s).k, by = (R) => H.units.filter((q) => dist(q.w, s.w) < R); let go = false;
    if (k === 'patch') { const p = by(3); go = p.some((q) => q.hp < q.max * .45) || p.filter((q) => q.hp < q.max * .7).length > 1; }
    else if (k === 'aim') { const z = s.target; go = !(s.reloadT > 0) && !s.aimNext && z && z.hp > 0 && (z.boss || z.type === 'brute' || z.type === 'riot') && slAwake(z); }
    else if (k === 'taunt') go = s.hp > s.max * .5 && !H.units.some((q) => q.tauntT > H.t) && by(4).some((q) => q !== s && q.hp > 0 && q.hp < q.max * .5 && near.some((z) => z.target === q && dist(z.w, q.w) < 2.5 && dist(z.w, s.w) < 4));
    else if (k === 'rally') go = !(s.rallyT > H.t) && (boss || near.filter((z) => dist(z.w, s.w) < 5).length > 3);
    if (go) shUseAbil(s); } }
/* ---- Heal: who needs it most. You first when it is bad ---- */
function slHurt(H) { const l = slLead(H); if (l && l.hp < l.max * SLQ.me) return l; const q = H.units.slice().sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; return q && q.hp < q.max * SLQ.heal ? q : null; }
/* ---- Bomb: one tap. It finds the spot itself: the most zombies, none of yours, nobody asleep, no shut door ---- */
const slBombK = () => ['grenade', 'pipebomb', 'molotov'].find((x) => (S.ex || {})[x] > 0);
function slSafe(H, at, r) { return !H.units.some((q) => q.hp > 0 && dist(q.w, at) < r * .8 + .25) && !H.zs.some((z) => z.hp > 0 && (z.mode === 'sleep' || z.frozen) && dist(z.w, at) <= r) && !H.doors.some((d, i) => !d.open && !d.broken && dist(shDoorW(i), at) < r); }
const slHits = (H, at, r) => H.zs.reduce((n, z) => n + (slAwake(z) && dist(z.w, at) <= r ? (z.boss ? 3 : 1) : 0), 0);
function slThrower(H, at) { return H.units.filter((q) => q.hp > 0 && dist(q.w, at) <= 6 && (q.id === H.lead || !q.shPost) && shSee(q.w, at)).sort((a, b) => dist(a.w, at) - dist(b.w, at))[0] || null; }
function slSpot(H, F, by) {   /* F: the zombies to aim at. by: only spots this near to an earlier one */
  const k = slBombK(); if (!k) return null; const r = EX_DEFS[k].r, L = [];
  for (const z of F) for (let i = 0; i < 17; i++) { const a = i * .7854, R = i ? r * (i < 9 ? .5 : .9) : 0, at = { x: z.w.x + Math.cos(a) * R, y: z.w.y + Math.sin(a) * R }; if (by && dist(at, by) > 1.6) continue; const n = slHits(H, at, r); if (n > 1) L.push({ at, r, n: n - R * .1 - (by ? dist(at, by) * .3 : 0) }); }
  L.sort((a, b) => b.n - a.n); return L.find((q) => slSafe(H, q.at, r) && slThrower(H, q.at)) || null; }
const slFoes = (H, l) => H.zs.filter((z) => slAwake(z) && dist(z.w, l.w) < SLQ.seeB && (shSee(l.w, z.w) || slWith(H).some((q) => shSee(q.w, z.w))));
function slBombTick(H, l) { const B = H.slBomb;
  if (B) { if (H.t < B.due) return; H.slBomb = null; const n = slSpot(H, slFoes(H, l), B.at), th = n && slThrower(H, n.at); if (!th) { shFx(B.at, 'Too close', '#ffb060'); return; } H.sel = [th.id]; shThrow(n.at); H.sel = []; return; }
  if (H.t % 10) return; const F = shExN() > 0 ? slFoes(H, l) : []; H.slBombOn = F.length > 1 || F.some((z) => z.boss) ? H.t + 40 : H.slBombOn || 0; H.slBombAt = F.length ? slSpot(H, F) : null; }
/* ---- every tick, after everybody's turn ---- */
function slTick(H) {
  if (S.sh !== H || H.phase === 'done' || H.back) return; if (H.lead != null && !slLead(H)) slFell(H); const l = slLead(H); if (!l) return; const m = H.slMark; if (m && (m.hp <= 0 || dist(m.w, l.w) > SLQ.mark)) H.slMark = null;
  slTrail(H); slBombTick(H, l); if (H.t % 15 === 0) slAuto(H, l); }
/* ---- Stay: those with you hold where they stand. Come: everybody. It reads Come only when nobody follows any more ---- */
function slStay(H, on) { const l = slLead(H); H.slMark = null; for (const q of on ? slWith(H) : slOthers(H)) { q.path = null; q.order = q.moveTo = null; q.shPostDoor = q.shAim = null; q.shPost = on ? { ...q.w } : null; } if (l) shFx(l.w, on ? 'Stay' : 'Come', '#ffe9b8'); }
/* ---- becoming somebody else never moves the others: they follow the new one if they followed the old one. Only somebody who stays far away is taken alone ---- */
function slTake(H, id, fell) {
  const q = H.units.find((o) => o.id === id && o.hp > 0); if (!q) return; H.free = false; H.flrSnap = true; if (H.lead === id) return; const was = slLead(H), F = slWith(H), far = q.shPost && dist(q.w, (was || q).w) > SLQ.near;
  if (far) for (const u of F) u.shPost = { ...u.w }; if (was) { was.slAt = was.order = null; was.path = null; if (was.mode === 'walk') was.mode = 'free'; was.shPost = far || !F.length ? { ...was.w } : null; }
  H.lead = id; H.come = true; H.trail = null; H.sel = []; q.order = q.moveTo = q.shPost = null; q.shPostDoor = q.shAim = null; q.path = null; if (q.mode === 'walk' || q.mode === 'chase') q.mode = 'free'; q.slCd = 0; q.slAt = null; if (q.use != null || q.pick != null) q.slHeld = 1;
  if (!fell) { SFX('click'); shFx(q.w, '★ ' + q.name.split(' ')[0], '#c6ff4d'); } }
function slFell(H) {   /* you go down: the nearest who follows, or who stays. A slow moment to see who you are now */
  const o = H.units.find((q) => q.id === H.lead), by = (L) => L.sort((a, b) => dist(a.w, o.w) - dist(b.w, o.w))[0], q = by(slWith(H).filter((u) => u.carry == null)) || by(slOthers(H)); if (!q) return;
  slTake(H, q.id, true); H.slLull = SLQ.slow; if (SLT.fin) SLT.fin.old = 1; SLT.news = { a: slN(o), b: slN(q), t: performance.now() }; SFX('down'); }
const slLull = (H) => H.slLull > 0 && !!(--H.slLull % 4);   /* true: this tick is left out */
/* ---- a tap on the map: a zombie, and everybody goes for it. The same one again: let it go ---- */
function slOrder(H, c) { const z = c.find((q) => q.k === 'z'); if (!z) return; if (H.slMark === z.o) { H.slMark = null; return; } H.slMark = z.o; SFX('click'); shFx(z.o.w, '🎯', '#ff6e62'); }
/* ---- the screen ---- */
function slUses(H, l) {   /* what you can do right here */
  const i = (H.things || []).findIndex((t) => (t.use || t.carry) && !t.done && t.carried == null && !t.delivered && shThingReady(t) && dist(shThingSpot(t), l.w) < 1.7); if (i >= 0) return { t: 'Use', ic: H.things[i].icon || '⚙', go: () => { for (const q of H.units) if (q.use === i) q.use = null; l.use = i; l.slHeld = 1; l.order = null; } };
  const k = H.doors.findIndex((o, j) => o.locked && !o.open && !o.broken && !o.sealed && SH_DOORS[j][7] !== 'heavy' && dist(shDoorW(j), l.w) < 1.5); return k >= 0 ? { t: 'Open', ic: '🔓', go: () => { l.pick = k; l.pickAt = { ...l.w }; l.slHeld = 1; } } : null; }
const SL_BTN = ['use', 'bomb', 'heal', 'stay', 'skill'];
function slDom() {   /* every drawn frame */
  const H = S.sh, on = !!(SLT && !SLT.card && H && H.phase !== 'done' && H.lead != null); document.documentElement.classList.toggle('slLead', on); let o = $('sl'); if (!on) { if (o) o.remove(); slSay(SLT && H); return; }
  if (!o) { o = document.createElement('div'); o.id = 'sl'; o.innerHTML = `<div class="stk"><i></i></div><div class="top"><div class="fc"></div><button data-s="pause" aria-label="Pause">${CB_PAUSE}</button></div><div class="r">${SL_BTN.map((k) => `<button data-s="${k}"></button>`).join('')}</div><div class="ps"><button data-s="pause">Resume</button><button data-s="leave">Leave</button></div><div class="nw"></div>`; document.body.appendChild(o);
    o.addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (!b.disabled) slPress(b.dataset.s || 'f:' + b.dataset.f); }); o.addEventListener('contextmenu', (e) => e.preventDefault()); }
  const l = slLead(H), q = (s) => o.querySelector(s), put = (b, show, h, dis, cls) => { b.style.visibility = show ? '' : 'hidden'; if (show && b._h !== h) { b._h = h; b.innerHTML = h; } b.disabled = !show || !!dis; b.className = cls || ''; }, btn = (ic, t, n) => `<b>${ic}</b>${t}${n ? `<small>${n}</small>` : ''}`, B = Object.fromEntries(SL_BTN.map((k) => [k, q(`.r [data-s=${k}]`)])), play = !!l && !H.paused, go = play && !H.back;
  o.classList.toggle('paused', !!H.paused); const r0 = cv.getBoundingClientRect(), R = Math.round(innerWidth - r0.right + 12);
  const u = go && l.use == null && l.pick == null ? slUses(H, l) : null, A = l && shAbil(l), left = l ? Math.max(0, (l.abT || 0) - H.t) : 0, h = go && medkits() > 0 ? slHurt(H) : null, come = !slWith(H).length; SLT.use = u;
  put(B.use, !!u, u ? btn(u.ic, u.t) : '', false, 'go'); put(B.heal, !!h, h ? btn(cbMedIcon(), slN(h), medkits()) : '', false, 'go'); put(B.bomb, go && shExN() > 0 && (H.t < (H.slBombOn || 0) || !!H.slBomb), btn('💣', 'Bomb', shExN()), !H.slBombAt || !!H.slBomb);
  put(B.stay, play && slOthers(H).length > 0, H.back ? btn('🚩', 'Stay') : come ? btn('👥', 'Come') : btn('🚩', 'Stay'), false, H.back || come ? 'go' : ''); put(B.skill, go, l ? btn(A.icon, left ? Math.ceil(left / 60) + 's' : A.k === 'aim' ? 'Aim' : CB_WORD[A.k] || A.name) : '', left);
  q('.r').style.right = R + 'px'; const tp = $('shTop'), y = Math.round((tp ? tp.getBoundingClientRect().bottom : 40) + 8); SLT.y = Math.max(SLT.y || 0, y); q('.top').style.top = SLT.y + 'px'; q('.top').style.left = q('.top').style.right = (innerWidth < 360 ? 8 : R) + 'px';   /* the faces never jump up under a thumb */
  { const f = q('.fc'), n = H.units.length; while (f.children.length < n) { const b = document.createElement('button'); b.innerHTML = '<span></span><i>🚩</i>'; f.appendChild(b); }
    H.units.forEach((s, i) => { const b = f.children[i], k = Math.max(0, s.hp / s.max), c = pplFace(s, ''), up = s.hp > 0; b.dataset.f = s.id; if (b._h !== c) { b._h = c; b.firstChild.innerHTML = c; } b.setAttribute('aria-label', s.name); b.disabled = !up; b.style.setProperty('--h', Math.round(k * 100) + '%'); b.style.setProperty('--hc', k > .5 ? '#7bd389' : k > .25 ? '#f2b84a' : '#ff6e62'); b.className = `${s === l ? 'me' : ''}${up ? '' : ' off'}${up && k < .25 ? ' low' : ''}${up && s.shPost ? ' st' : ''}`; }); }
  { const w = SLT.news, e = q('.nw'), show = w && performance.now() - w.t < 2200; if (show && e._t !== w.t) { e._t = w.t; e.innerHTML = `${w.a} is down<b>You are ${w.b}</b>`; } e.style.display = show ? '' : 'none'; }
  slSay(H); const k = q('.stk'), f = SLT.fin, stk = SLT.way === 'stick' && go; k.style.display = stk ? '' : 'none'; if (!stk) return; k.classList.toggle('rest', !f || !!f.old); const x = f ? f.bx : r0.left + 20 + SLC.r, sy = f ? f.by : slTop() - 20 - SLC.r; k.style.left = Math.round(x) + 'px'; k.style.top = Math.round(sy) + 'px'; const dx = f ? f.x - f.bx : 0, dy = f ? f.y - f.by : 0, z = Math.min(1, SLC.r / Math.max(1, Math.hypot(dx, dy))); k.firstChild.style.transform = `translate(${Math.round(dx * z)}px,${Math.round(dy * z)}px)`; }
function slPress(k) { const H = S.sh, l = slLead(H); if (!H || !l) return;
  if (k === 'pause') { shCall('pause'); SFX('click'); return; } if (k === 'leave') { H.paused = false; H.slMark = H.slBomb = null; shCall('back'); return; } if (k.startsWith('f:')) { slTake(H, +k.slice(2)); return; }
  if (k === 'stay') { if (H.back) shCall('back'); else slStay(H, slWith(H).length > 0); } else if (k === 'skill') shUseAbil(l); else if (k === 'use' && SLT.use) SLT.use.go(); else if (k === 'heal') { const q = slHurt(H); if (q) shCall('med:' + q.id); } else if (k === 'bomb' && H.slBombAt && !H.slBomb) H.slBomb = { ...H.slBombAt, due: H.t + SLQ.fuse }; SFX('click'); }
function slMarks(H, ring) {   /* on the floor and over heads, under slDraw */
  for (const q of H.units) if (q.hp > 0 && q.shPost && q.id !== H.lead) ring(q.w, .3, 'rgba(255,255,255,.75)', null, 2);
  const B = H.slBomb; if (B) { const k = Math.max(.05, (B.due - H.t) / SLQ.fuse); ring(B.at, B.r, '#ffb060', 'rgba(255,150,60,.25)', 3); ring(B.at, B.r * k, '#ffe9b8', null, 2); }
  const z = H.back ? null : shBossUp(H); if (z && z.mode !== 'sleep' && H.slMark !== z) { const p = ZH3D.shProject(z.w.x, z.w.y, 1); if (p) { const g = 1 + .12 * Math.sin(performance.now() / 180); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${Math.round(26 * g)}px Fredoka, sans-serif`; ctx.globalAlpha = .9; ctx.fillText('🎯', p.x, p.y); ctx.restore(); } } }
const SL_CSS = `html.slLead #shPanel{display:none!important}html.slLead #shTop :is(.sm,.shGoal.done,.shGoal:not(.done):not(.opt)~.shGoal:not(.done):not(.opt)){display:none}
    #sl{position:fixed;inset:0;z-index:41;pointer-events:none;padding-bottom:env(safe-area-inset-bottom,0px);font:800 12px Manrope,Nunito,sans-serif;color:#fff;user-select:none;-webkit-user-select:none}#sl button{pointer-events:auto;touch-action:none;-webkit-touch-callout:none;color:#fff;font:inherit;padding:0}
    #sl .stk{position:absolute;width:${SLC.r * 2}px;height:${SLC.r * 2}px;margin:-${SLC.r}px 0 0 -${SLC.r}px;border-radius:50%;border:2px solid #ffffff90;background:#0a0d1245}#sl .stk i{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:#ffffffc0}#sl .stk.rest{opacity:.5}
    #sl .r{position:absolute;bottom:calc(20px + env(safe-area-inset-bottom,0px));display:grid;grid-template-columns:68px 68px;gap:10px}#sl .r button{position:relative;height:68px;border-radius:22px;background:#161a21d9;border:1.5px solid #ffffff4d;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;overflow:visible;white-space:nowrap}#sl .r button[data-s=use]{grid-column:2}#sl .r b{font-size:22px;line-height:1}#sl .r button:disabled{opacity:.5}#sl .r button:active{transform:scale(.95)}#sl .r .go{border-color:#c6ff4d;background:#c6ff4d;color:#1c2410}#sl .r small{position:absolute;top:-6px;right:-4px;min-width:20px;height:20px;padding:0 4px;box-sizing:border-box;border-radius:10px;background:#0f1318;color:#fff;font:800 12px/20px Manrope,sans-serif;text-align:center}
    #sl .top{position:absolute;display:flex;align-items:center;justify-content:space-between}#sl .fc{display:flex;align-items:center;gap:0}#sl .fc button{position:relative;width:44px;height:50px;background:none;border:0;display:grid;place-items:center}#sl .fc button>span{grid-area:1/1;width:36px;height:36px;padding:3px;box-sizing:border-box;border-radius:50%;background:conic-gradient(var(--hc) var(--h),#0a0d12c0 0);display:grid}#sl .fc .phFace{width:100%;height:100%;min-width:0;padding:0;box-shadow:none}#sl .fc .phFace img{transform:scale(1.5);transform-origin:50% 22%}#sl .fc .me{width:56px}#sl .fc .me>span{width:50px;height:50px;padding:4px;box-shadow:0 0 0 3px #c6ff4d}#sl .fc .off{opacity:.45;filter:grayscale(1)}#sl .fc .low>span{animation:slLow .7s infinite alternate}@keyframes slLow{to{box-shadow:0 0 0 4px #ff6e62}}
    #sl .fc i{display:none;position:absolute;right:0;bottom:0;font-size:14px;font-style:normal}#sl .fc .st i{display:block}#sl .top>button{flex:none;width:44px;height:44px;border-radius:16px;background:#161a21d9;border:1.5px solid #ffffff4d;display:grid;place-items:center}
    #sl .shPz{display:block;width:14px;height:16px;border:solid;border-width:0 5px;box-sizing:border-box}#sl .ps{display:none}#sl.paused .top>button{visibility:hidden}#sl.paused .ps{position:absolute;left:0;right:0;bottom:calc(36px + env(safe-area-inset-bottom,0px));display:flex;justify-content:center;gap:12px}#sl .ps button{width:132px;height:58px;border-radius:20px;background:#161a21e6;border:1.5px solid #ffffff4d;font-size:16px}#sl .ps button:first-child{background:#c6ff4d;border-color:#c6ff4d;color:#1c2410}
    @media (max-width:359px){#sl .fc button{width:40px}#sl .fc .me{width:52px}#sl .fc .me>span{width:46px;height:46px}}@media (max-height:480px){html.slLead #shTop{top:6px!important}}
    #sl .nw{position:absolute;left:0;right:0;top:32%;text-align:center;font-size:17px;text-shadow:0 2px 8px #000,0 0 2px #000}#sl .nw b{display:block;font-size:30px;color:#c6ff4d}`;
