/* ---------------- 27 Dec: the motorcycle against a horde (Sik Fai, after playing the test: "It is fun enough") ----------------
   A vehicle like the others (18-vehicles.js: found on trips, restored and kept in its own Garage, one drive a night, the same Drive out card, bay, gate and way home as 18c-truck.js),
   but nobody shoots from the back and it runs nobody over: the dead follow its noise. GT.k is 'moto'; the stick is 18d-stick.js.
     lead   up to 20 inside the ring (t.ear, how far it is heard) come after it, over the town's own traps or away from a hole in the fence. Brutes and bosses don't
     rev    the Rev button: a wider ring, and slower meanwhile
     far    who is left behind far from the fence loses the town too, for hours (mtLose)
     off    Get off: the engine stays on and draws them to the bike, while the rider walks and shoots. Get on again, unless they wreck it first
     hurt   the bar is the rider: at 0 they are thrown off with a third of their health left, out past the fence, and the bike needs a repair (trkBroke). At a gate they are patched up, to what they left with */
const MTC = { v: .062, crawl: .3, acc: .0032, brake: .006, turn: .11, near: 3, ride: 1.6, rev: 7.5, give: 3.2, slow: 50, cap: 20, bite: 5, run: 7, mend: .15, low: .3, long: 3000, out: 4, lost: 2500,
  slower: .55, idle: 4.2, grab: 2.4, dent: 2, foot: 7, on: 1.4, walk: .034 };
const mtOn = () => !!GT && GT.k === 'moto', mtLeft = (s) => Math.max(5, Math.min(100, (s.hp / s.max - MTC.low) / (1 - MTC.low) * 100));   /* the rider's health as the bar: 0 is when they fall */
const mtLed = (z) => mtOn() && !!z.on;   /* following the bike */
const mtBody = () => { const s = GT.crew[0]; s.hp = Math.max(1, s.max * (MTC.low + (1 - MTC.low) * GT.t.hp / 100)); };
const mtWear = (v) => { const wear = Math.min(100, (v.wear || 0) + TRK.wear + Math.round((100 - (GT.t.bk ?? 100)) / 8)); return { ...v, wear, broken: !!v.broken || wear >= 100 }; };
function mtGo() { const t = GT.t; t.bk = 100; t.ear = 0; t.rev = 0; GT.led = 0; GT.best = 0; GT.n = 0; GT.hp0 = t.hp = mtLeft(GT.crew[0]); }   /* from trkGo */
/* ---- riding ---- */
function mtRide() {
  const t = GT.t, k0 = GT.wantOff ? null : stkPush(), push = k0 && GT.home && k0.n < STK.off ? null : k0, rev = !!GT.revB && !GT.wantOff; let want = 0; GT.hold = push; if (GT.wantOff && t.v < .006) { mtGetOff(); return; }
  const to = (x, y, n) => { const a = gtTurn(t.yaw, Math.atan2(y, x)); t.yaw += Math.max(-1, Math.min(1, a * 2.2)) * MTC.turn * (.5 + .5 * Math.min(1, t.v / .03)); want = MTC.v * (Math.abs(a) > 1.9 ? .3 : Math.abs(a) > .9 ? .6 : 1) * n; };
  if (push) { GT.goal = null; GT.home = null; GT.still = 0; const d = stkAlong(t.w, push, .5); if (d) to(d.x, d.y, Math.max(MTC.crawl, d.n)); }
  else if (GT.goal && !GT.wantOff && dist(GT.goal, t.w) > .3) { let via = gtVia(t.w, GT.goal); if (via !== GT.goal && dist(via, t.w) < .7) via = gtVia(via, GT.goal); to(via.x - t.w.x, via.y - t.w.y, via !== GT.goal ? 1 : Math.max(MTC.crawl, Math.min(1, dist(GT.goal, t.w) / 2))); } else GT.goal = null;
  if (rev) want *= MTC.slower; const grip = 1 / (1 + t.cling * .3); want *= grip; t.v = t.v < want ? Math.min(want, t.v + MTC.acc * grip) : Math.max(want, t.v - MTC.brake);
  t.w = { x: t.w.x + Math.cos(t.yaw) * t.v, y: t.w.y + Math.sin(t.yaw) * t.v }; if (gtOut(t.w, .45) && t.v > .04) t.v *= .95;
  for (let x = Math.floor(t.w.x - .5); x <= Math.floor(t.w.x + .5); x++) for (let y = Math.floor(t.w.y - .5); y <= Math.floor(t.w.y + .5); y++) { if (!isTreeSpot(x, y) || gtGone(x, y)) continue; const c = { x: x + .5, y: y + .5 }, r = dist(c, t.w); if (r < .5 && r > .001) { t.w = { x: c.x + (t.w.x - c.x) / r * .5, y: c.y + (t.w.y - c.y) / r * .5 }; t.v *= .97; } }   /* round a tree, not through it */
  gtOut(t.w, .45); gtKeep(t.w); if (rev && !t.rev) SFX('rev'); t.rev = rev ? t.rev + 1 : 0; if (t.rev && t.rev % 66 === 0) SFX('rev'); else if (!t.rev && tick % 16 === 0) SFX('bike');
  t.ear += ((rev ? MTC.rev : MTC.near + MTC.ride * t.v / MTC.v) - t.ear) * (rev ? .035 : .06); if (t.hitT > 0) t.hitT--; }
/* ---- off it and on again ---- */
function mtOffOn() { if (GT.ph !== 'drive' || GT.card) return; if (GT.off) { mtGetOn(); return; } GT.wantOff = !GT.wantOff; GT.goal = GT.home = null; stkLetGo(); }
function mtGetOff() { const t = GT.t, s = GT.crew[0], a = t.yaw - 1.57; GT.wantOff = false; GT.off = 1; GT.goal = GT.home = null; t.v = t.rev = 0; delete s.gtDrive; s.w = { x: t.w.x + Math.cos(a) * .6, y: t.w.y + Math.sin(a) * .6 }; gtOut(s.w, .4); s.mode = 'free'; s.gtZ = null; SFX('click'); if (!GT.saw.off) { GT.saw.off = 1; gtNews('The engine stays on. It draws them.'); } }
function mtGetOn() { const s = GT.crew[0]; if (dist(s.w, GT.t.w) > MTC.on) return; GT.off = 0; GT.goal = null; stkLetGo(); s.w = { ...GT.t.w }; s.mode = 'free'; s.moving = false; s.target = null; s.gtDrive = 1; SFX('bike'); }
function mtWalk() {
  const t = GT.t, s = GT.crew[0], k = stkPush(); let go = null; GT.hold = k; t.v = t.rev = 0; t.ear += (MTC.idle - t.ear) * .06; if (tick % 24 === 0) SFX('bike'); if (s.hitT > 0) s.hitT--; if (t.hitT > 0) t.hitT--;
  if (GT.home && k && k.n >= STK.off) GT.home = null; if (GT.home) { GT.goal = { ...t.w }; if (dist(s.w, t.w) < MTC.on) { const h = GT.home; mtGetOn(); GT.home = h; return; } }   /* Home: back to the bike first */
  if (k && !GT.home) { go = stkAlong(s.w, k, .4); GT.goal = null; } else if (GT.goal) { const via = gtVia(s.w, GT.goal), d = dist(via, s.w); if (d < .15) GT.goal = null; else go = { x: (via.x - s.w.x) / d, y: (via.y - s.w.y) / d, n: 1 }; }
  if (go) { s.moving = true; s.mode = 'walk'; s.w = { x: s.w.x + go.x * MTC.walk * go.n, y: s.w.y + go.y * MTC.walk * go.n }; gtOut(s.w, .35); gtKeep(s.w); } else { s.moving = false; s.mode = s.gtZ ? 'attack' : 'free'; } }
/* ---- what gets hold of them ---- */
function mtHurt(z, n) { const t = GT.t, s = GT.crew[0]; if (t.safe > tick) return; t.safe = tick + 22;   /* a crowd's hands take turns: there is time to pull away */ n = Math.round(n * Math.sqrt(zPw(z))); const was = t.hp; t.hp = Math.max(0, t.hp - n); t.hitT = s.hitT = 9; mtBody(); gtFloat(s.w, '-' + n, '#ff6e62'); SFX('hurt');
  if (was >= 45 && t.hp < 45) gtNews('Rider hurt. Stop at a gate to heal.', true); if (t.hp <= 0) trkBroke(); }
function mtDent(z) { const t = GT.t; if (t.dentT > tick) return; t.dentT = tick + 22; t.bk = Math.max(0, t.bk - MTC.dent * Math.sqrt(zPw(z))); t.hitT = 9; if (Math.random() < .3) SFX('hit'); if (t.bk <= 0) trkBroke(); }   /* hands on the parked bike */
/* ---- shaken off ----
   Left behind far from the fence they lose the town as well, and wander where they are for some hours: they drift back in ones and twos, not in one crowd. Close to the fence it is much shorter (Sik Fai, 19 Nov: zombies don't walk off the map) */
function mtLose(z) { if (!z.siege) return false; const far = fenceGap(z.w) >= MTC.out; z.lostT = tick + (far ? MTC.lost : 200) + Math.floor(rnd() * MTC.lost); z.lostW = { ...z.w }; z.mode = 'idle'; if (far && z.lostN !== trkNight()) { z.lostN = trkNight(); GT.lost = (GT.lost || 0) + 1; } return far; }
function mtLost(z) {   /* from zai: true while it wanders */
  const near = (w, r) => w && dist(w, z.w) < r;
  if (tick >= z.lostT || z.mode === 'zleave' || z.hitT > 0 || (GT && GT.ph === 'drive' && mtOn() && near(GT.t.w, GT.t.ear) && GT.led < MTC.cap) || S.sv.some((s) => s.hp > 0 && !svDH(s.mode) && near(s.w, 3))) { z.lostT = 0; z.lostW = z.lostG = null; if (z.mode === 'idle' && z.siege) z.mode = 'zmarch'; return false; }
  if (!z.lostG || (dist(z.lostG, z.w) <= .2 && rnd() < .004)) { const a = rnd() * 6.28; z.lostG = { x: z.lostW.x + Math.cos(a) * 1.6, y: z.lostW.y + Math.sin(a) * 1.6 }; }
  z.mode = 'idle'; z.target = null; if (dist(z.lostG, z.w) > .2) moveSlide(z, z.lostG, zDef(z).chase * .5); else z.moving = false; return true; }
/* ---- the dead (from trkStep: true while this one goes for the bike or its rider) ---- */
function mtStep(z) {
  const t = GT.t, s = GT.crew[0], big = gtBig(z), d = dist(t.w, z.w); let g = null;
  if (!big && z.on) { if (d <= Math.max(5.5, t.ear + MTC.give)) z.far = 0; else if ((z.far = (z.far || 0) + 1) > MTC.slow) { z.far = 0; trkLet(z); const k = mtLose(z) ? 'lost' : 'back'; if (!GT.saw[k]) { GT.saw[k] = 1; gtNews(k === 'lost' ? 'You lost them out here.' : 'Too fast. They turn to the town.'); } return false; } g = t; }
  else if (!big && d < t.ear && GT.led < MTC.cap) { if (z.mode === 'zattack' && z.target && z.target.hp > 0 && z.target.w && dist(z.target.w, z.w) < 1) return false;   /* busy with somebody */ z.on = 1; z.far = 0; GT.led++; if (z.ledN !== trkNight()) { z.ledN = trkNight(); GT.n++; } GT.best = Math.max(GT.best, GT.led); z.col = z.wallT = z.bldT = z.path = z.target = null; z.bite = 20; g = t; }
  if (dist(s.w, z.w) < (GT.off ? (big ? 1.8 : MTC.grab) : big ? 1.3 : 0)) g = s;   /* a big one doesn't follow, but it hits who comes near */
  if (!g) { if (z.target === s) {   /* out of reach: the town's own rules would throw rocks at them past the bar */ z.target = null; if (z.mode === 'zchase' || z.mode === 'zattack') z.mode = z.siege ? 'zmarch' : 'idle'; } return false; }
  if (z.cool > 0) z.cool--; if (z.bite > 0) z.bite--; z.stateTicks = 30; const c = dist(g.w, z.w), def = zDef(z), fast = z.type === 'runner';
  if (c < (big ? .9 : .62)) { z.moving = false; z.mode = 'zattack'; z.target = g; z.stateTicks = 9999; if (g === t) t.cling++; if (!z.bite) { z.bite = 50; if (GT.off && g === t) mtDent(z); else mtHurt(z, big ? 14 : GT.off ? MTC.foot : fast ? MTC.run : MTC.bite); } return true; }
  z.mode = 'zchase'; z.target = g; z.moving = true; const x = z.w.x, y = z.w.y; moveSlide(z, g.w, Math.min(.04, def.chase * (big ? 1.1 : fast ? 1.15 : 1.5)) * (isNight() || z.dh ? 1 : DAY_SLOW)); if (Math.hypot(z.w.x - x, z.w.y - y) < 1e-4) z.moving = false; return true; }
/* ---- every tick, from trkTick ---- */
function mtTick() {
  const t = GT.t, s = GT.crew[0]; let n = 0; for (const z of S.z) if (z.on && z.hp > 0) n++; GT.led = n; if (GT.off) mtWalk(); else mtRide(); t.cling = 0; if (GT.ph !== 'drive') return; if (!GT.off) { s.w = { ...t.w }; s.moving = false; s.gtDrive = 1; }
  if (GT.mark && (GT.mark.hp <= 0 || !S.z.includes(GT.mark))) GT.mark = null; const c = s.gtCd; if (!GT.off || !s.moving || weaponOf(s).ranged) trkFire(s, GT.off); if (s.gtCd > c) s.gtCd *= GT.off ? (s.moving ? 2 : 1) : t.v > .012 ? 4 : 2; if (GT.off && !s.moving && !s.gtZ) s.mode = 'free';   /* one hand on the bars: few shots */
  if (tick - GT.freeAt > MTC.long + (GT.saw.long || 0) * 600 && !GT.home) { GT.saw.long = (GT.saw.long || 0) + 1;   /* and again every 600 ticks they ride on */ gtNews('Low on fuel. Heading home.', true); trkTurn(); }
  const at = GT.box.gates.find((g) => dist(g, s.w) < 1.7); t.mend = 0; if (at && t.hp < GT.hp0 && t.v < .012 && !GT.hold && !GT.goal && !s.moving) { if (gtPick(s.w, 1.8)) { if (tick % 90 === 0 && tick > (GT.free || 0)) gtNews('Too many here to heal.', true); } else { t.mend = 1; t.hp = Math.min(GT.hp0, t.hp + MTC.mend); mtBody(); } } }
const mtSum = () => (GT.n ? `${GT.n} followed, ${GT.lost || 0} shaken off.` : 'Nobody followed.');
/* ---- what the player sees ---- */
function mtOver(oval, lab, arrow, seen) {   /* from gtDraw */
  const t = GT.t, now = performance.now(); oval(t.w, t.ear, t.rev ? '#ffd66b' : '#fff', t.rev ? .75 : .38, t.rev ? 3.5 : 2); if (t.rev) oval(t.w, t.ear * (now % 700) / 700, '#ffd66b', .4, 2);
  if (GT.off) { const n = t.bk; if (seen(t.w)) lab(t.w, `Bike ${Math.round(n)}%`, n < 35 ? '#ff8a78' : '#c6ff4d'); else arrow(t.w, '#c6ff4d', 'Bike'); }
  for (const z of S.z) if (z.on && z.hp > 0) oval(z.w, .2, '#ffd66b', .8, 2.5);
  if (GT.led && !GT.off) { const p = project(t.w.x, t.w.y), y = p.y - 98 * cam.z, s = GT.led + '/' + MTC.cap; ctx.globalAlpha = 1; ctx.font = '800 15px Manrope, sans-serif'; const w = ctx.measureText(s).width / 2 + 10; ctx.fillStyle = GT.led >= MTC.cap ? '#ffd66b' : '#161a21e8'; ctx.beginPath(); ctx.roundRect(p.x - w, y - 14, w * 2, 27, 13); ctx.fill(); ctx.fillStyle = GT.led >= MTC.cap ? '#1c2410' : '#fff'; ctx.fillText(s, p.x, y + 5); }
  if (GT.led > 2) { let b = null, bd = 1e9; for (const q of trapMap().values()) { if (!(q.ch > 0)) continue; const w = { x: q.x + .5, y: q.y + .5 }, d = dist(w, t.w); if (d < bd) { bd = d; b = w; } } if (b && !seen(b)) arrow(b, '#c6ff4d', 'Traps'); } }   /* the nearest that is set */
const MT_CSS = `#gt .mtb{position:absolute;right:calc(env(safe-area-inset-right) + 14px);bottom:calc(env(safe-area-inset-bottom) + 22px);display:flex;flex-direction:column;align-items:center;gap:14px}#gt .mtb button{-webkit-touch-callout:none;background:#161a21d9;border:1.5px solid #ffffff4d;font-weight:800}#gt .mtb .go{min-width:84px;height:48px;border-radius:17px;padding:0 12px;font-size:15px}#gt .mtb .rv{touch-action:none;width:84px;height:84px;border-radius:50%;font-size:18px;border-color:#ffd66b;color:#ffd66b}#gt .mtb .on{background:#ffd66b;color:#1c2410}#gt .mtb .no{opacity:.45}#gt:has(.card) .mtb{visibility:hidden}`;
function mtDom(o) {   /* the two buttons, where a truck has Auto */
  if (!$('mtCss')) { const c = document.createElement('style'); c.id = 'mtCss'; c.textContent = MT_CSS; document.head.appendChild(c); }
  const m = document.createElement('div'); m.className = 'mtb'; m.innerHTML = '<button class="go">Get off</button><button class="rv">Rev</button>'; o.appendChild(m); const [go, rv] = m.children, off = () => { if (GT) GT.revB = false; };
  go.onclick = () => mtOffOn(); rv.addEventListener('pointerdown', (e) => { e.preventDefault(); try { rv.setPointerCapture(e.pointerId); } catch (x) { /* a made-up pointer */ } if (GT && GT.ph === 'drive' && !GT.card) GT.revB = true; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) rv.addEventListener(n, off); m.addEventListener('contextmenu', (e) => e.preventDefault()); }
function mtHud(o) {   /* every drawn frame, from gtDraw */
  const m = o.querySelector('.mtb'); if (!m) return; const [go, rv] = m.children, put = (el, k, v) => { if (el.style[k] !== v) el.style[k] = v; }; put(m, 'display', GT.ph === 'drive' ? '' : 'none'); put(rv, 'display', GT.off ? 'none' : ''); rv.classList.toggle('on', !!GT.revB);
  const s = GT.off ? 'Get on' : 'Get off'; if (go.textContent !== s) go.textContent = s; go.classList.toggle('no', !!GT.off && dist(GT.crew[0].w, GT.t.w) > MTC.on); go.classList.toggle('on', !!GT.wantOff); }
