/* ---------------- 27 Dec: a joystick for the trucks (Sik Fai, after playing the motorcycle test with it: "Yes same joystick") ----------------
   The thumb that comes down in the lower part of the screen is the stick (Sik Fai, 27 Dec: "only use the lower area for joystick control"; the squads' stick has the same line): push to drive that way, let go to stop.
   Above that line a finger never steers: two of them zoom. A second finger zooms, also while driving; a tap on a zombie
   marks it for the riders. Until now the truck drove to the finger, and the hand hid the road ahead most of the time (tools/balance/moto_controls.md). */
const STK = { r: 48, leash: 80, dead: .16, slip: 14, tap: 300, off: .8, top: .64, both: 250, zmin: .55, zmax: 2 };   /* top: the stick starts below this part of the screen; both: two fingers this close together in time (ms) zoom, also when the first has moved; off: on the way home only a push this full takes the wheel back; r: full speed; leash: pushed further, the ring comes along, so turning back is quick; slip: a finger that moves less is still a tap */
const stkOn = () => ['out', 'drive', 'foot'].includes(GT.ph) && !GT.pause && !GT.card;
const stkLow = (p) => p.y + cv.getBoundingClientRect().top > innerHeight * STK.top;
function stkLetGo() { GT.hold = null; GT.stk = null; GT.pin = null; for (const f of (GT.fin || (GT.fin = new Map())).values()) { f.x0 = f.x; f.y0 = f.y; f.gone = 0; } }   /* a finger still down may take the wheel again (gtMove) */
/* ---- fingers: the first one down below the line steers, a second one zooms; two at once only zoom ---- */
function gtDown(p, id, at, first) {   /* first: no other finger is on the glass */
  if (first) { stkLetGo(); GT.fin.clear(); }
  if (!stkOn()) return; const F = GT.fin || (GT.fin = new Map()); if (F.size >= 2) return; F.set(id, { x: p.x, y: p.y, x0: p.x, y0: p.y, low: stkLow(p), t: at || performance.now() });
  const o = [...F.values()][0]; if (F.size === 2 && o.zoom && !GT.stk && F.get(id).low) { GT.stk = { id, bx: p.x, by: p.y, x: p.x, y: p.y }; GT.pin = { id: [...F.keys()][0], a: { x: p.x, y: p.y }, z: GT.zoom || cam.z, d: 0 }; GT.pin.d = stkPinch(); return; }   /* the thumb is back while the other finger still zooms */
  if (F.size === 1) { if (o.low) GT.stk = { id, bx: p.x, by: p.y, x: p.x, y: p.y }; return; }
  const a = GT.stk && stkPush() && F.get(id).t - o.t > STK.both ? { x: GT.stk.bx, y: GT.stk.by } : null; if (a) F.get(id).zoom = 1; else GT.stk = null; GT.pin = { id, a, z: GT.zoom || cam.z, d: 0 }; GT.pin.d = stkPinch(); }   /* a: where the steering thumb came down, so that steering doesn't zoom */
function stkPinch() { const L = [...GT.fin.values()], q = GT.fin.get(GT.pin.id), o = GT.pin.a || L.find((f) => f !== q); return Math.max(40, Math.hypot(q.x - o.x, q.y - o.y)); }
function gtMove(p, id) {
  const f = GT.fin && GT.fin.get(id); if (!f) return; f.x = p.x; f.y = p.y; if (Math.hypot(f.x - f.x0, f.y - f.y0) > STK.slip) f.gone = 1; if (f.gone && f.low && GT.fin.size === 1 && !GT.stk && stkOn()) GT.stk = { id, bx: f.x0, by: f.y0, x: p.x, y: p.y };
  const k = GT.stk; if (k && k.id === id) { k.x = p.x; k.y = p.y; const d = Math.hypot(k.x - k.bx, k.y - k.by); if (d > STK.leash) { k.bx = k.x - (k.x - k.bx) / d * STK.leash; k.by = k.y - (k.y - k.by) / d * STK.leash; } }
  if (GT.pin && GT.fin.size === 2) { const z = GT.pin.z * stkPinch() / GT.pin.d; if (GT.pin.on || Math.abs(z / GT.pin.z - 1) > .04) { GT.pin.on = 1; GT.zoom = Math.max(STK.zmin, Math.min(STK.zmax, z)); } } }
function gtUp(id, at, lost) {   /* lost: the phone took the finger away (pointercancel), so it was no tap */
  const f = GT.fin && GT.fin.get(id); if (!f) return; GT.fin.delete(id); const pin = GT.pin; GT.pin = null; if (GT.stk && GT.stk.id === id) GT.stk = null; if (!GT.stk) for (const o of GT.fin.values()) { o.x0 = o.x; o.y0 = o.y; o.gone = 0; o.low = stkLow(o); }
  if (!lost && !f.gone && !(pin && pin.on) && (at || performance.now()) - f.t < STK.tap && stkOn()) gtTap(f); }
function gtTap(p) {
  let best = null, bd = Math.max(24, .42 * TWs()); for (const z of S.z) { if (z.ab || z.hp <= 0 || z.gtF || (GT.real && !trkSees(z))) continue; const q = project(z.w.x, z.w.y), d = Math.hypot(p.x - q.x, p.y - (q.y - CHAR_H * TWs() * (gtBig(z) ? .7 : .5))); if (d < bd) { bd = d; best = z; } }
  if (best) { GT.mark = best; return; } if (GT.ph !== 'foot') return;   /* on foot a tap is a place to run to */
  const w = unproject(p.x, p.y); gtOut(w, .8); gtKeep(w); const at = GT.box.gates.find((q) => dist(q, w) < 1.4); if (at) { GT.home = at; GT.goal = null; } else GT.goal = w; }
function stkPush() {   /* the stick as a way over the ground: x, y (length 1) and n, how far it is pushed. null: not pushed */
  const k = GT.stk; if (!k) return null; const sx = k.x - k.bx, sy = k.y - k.by, n = Math.hypot(sx, sy) / STK.r; if (n < STK.dead) return null; const a = sx / BASE_TW, b = sy / BASE_TH, x = a + b, y = b - a, d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d, n: Math.min(1, n) }; }
function stkAlong(w, d, m) {   /* pushed at the fence: along it, not round the town by the corner */
  const p = { x: w.x + d.x * .5, y: w.y + d.y * .5 }; gtOut(p, m); gtKeep(p); const x = p.x - w.x, y = p.y - w.y, n = Math.hypot(x, y); return n < .12 ? null : { x: x / n, y: y / n, n: d.n * Math.min(1, n / .5) }; }
const gtWheel = (up) => { if (stkOn()) GT.zoom = Math.max(STK.zmin, Math.min(STK.zmax, (GT.zoom || cam.z) * (up ? 1.1 : .91))); };   /* a mouse */
/* ---- the ring under the thumb; at rest it waits in the corner ---- */
const STK_CSS = `#gt .stk{position:absolute;width:${STK.r * 2}px;height:${STK.r * 2}px;margin:-${STK.r}px 0 0 -${STK.r}px;border-radius:50%;border:2px solid #ffffff80;background:#0a0d1240}#gt .stk i{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:#ffffffb0}#gt .stk.rest{opacity:.5}#gt:has(.card) .stk{visibility:hidden}`;
function stkHud(o) {   /* every drawn frame, from gtDraw */
  let k = o.querySelector('.stk'); if (!k) { k = document.createElement('div'); k.className = 'stk rest'; k.innerHTML = '<i></i>'; o.prepend(k); } const put = (el, n, v) => { if (el.style[n] !== v) el.style[n] = v; }, q = GT.stk; put(k, 'display', stkOn() ? '' : 'none'); k.classList.toggle('rest', !q);
  const r = cv.getBoundingClientRect(), x = q ? q.bx + r.left : r.left + 24 + STK.r, y = q ? q.by + r.top : innerHeight - 44 - STK.r; put(k, 'left', Math.round(x) + 'px'); put(k, 'top', Math.round(y) + 'px');
  const dx = q ? q.x - q.bx : 0, dy = q ? q.y - q.by : 0, f = Math.min(1, STK.r / Math.max(1, Math.hypot(dx, dy))); put(k.firstChild, 'transform', `translate(${Math.round(dx * f)}px,${Math.round(dy * f)}px)`); }
