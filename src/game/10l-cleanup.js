/* ---------------- the clean-up: bodies stay where they fell, a crew carts them out, you light the pile ----------------
   Owner, 23 Dec: "What are we going to do about the bodies of the zombies ... What do you suggest to fill this logic flaw?", "maybe something the
   player do to clean it up?", then "Start". The dead do not rot (Freshlock), so a killed zombie never goes away by itself any more (it sank into
   the ground after 4 seconds by day, and at 06:00 after a night, W307 step 2).
   - S.dead: every zombie put down in the town lies where it fell, { i, x, y, t: type, mk, bk, d: day }, saved. Not raiders, not a burst Rotbomb.
   - By day a pill offers "Clean up": you pick who goes (S.crew), or tap Whoever is free. Each pushes a cart: to a body, search it (now and then a
     bit of scrap, ammo or cloth), load it, on to the next one near, and a full cart goes to the burn pile (S.pile) outside the fence.
   - You tap the pile (or the pill) to light it: a little wood, and everybody feels a bit better. S.ash is the burnt patch afterwards.
   - Do nothing and one person with nothing else on clears them slowly from CLEAN.late; a pile left a whole day is lit without you, with no lift.
   A survivor cleaning is in mode 'clean', with clP the step ('go', 'load', 'haul', 'drop'), clB the body's id, clT the ticks left, clL the load.
   The bodies are drawn by js/render3d.js (syncBodies). Check: tools/qa/cleanup_check.js. */
const CLEAN = { from: 6, late: 10, to: 19, cap: 6, big: 40, bigCap: 10, load: 110, drop: 90, near: 7, walk: 1.6, haul: 1.75, find: .14, max: 220, pill: 3, auto: 3, burn: 3, burnMax: 6, mood: 2, show: 40 };
let bodyVer = 0;   /* goes up with every change to the bodies or the pile (the 3D view looks again) */
const bodies = () => S.dead || (S.dead = []);
function bodyAdd(z) {   /* from simTick, for each zombie that has just died for good */
  if (z.zoo || z.human || z.type === 'raider' || z.escaped || z.burst || z.fuseT > 0 || S.cut || !z.w || z.bid != null) return;
  const L = bodies(), b = { i: S.bodyN = (S.bodyN || 0) + 1, x: Math.round(z.w.x * 100) / 100, y: Math.round(z.w.y * 100) / 100, t: z.type, d: S.day }; if (z.mk) b.mk = z.mk; if (z.bk) b.bk = z.bk;
  z.bid = b.i; L.push(b); if (L.length > CLEAN.max) L.shift(); bodyVer++;
}
function bodyUp(z) { if (z.bid == null) return; S.dead = bodies().filter((b) => b.i !== z.bid); z.bid = null; bodyVer++; }   /* a Nurse got it back on its feet */
const crewOf = () => S.sv.filter((q) => q.mode === 'clean');
const onCrew = (s) => !!S.crew && !!S.crew.ids && S.crew.ids.includes(s.id);
const cleanHours = () => S.hour >= CLEAN.from && S.hour < CLEAN.to;
const cleanLeft = () => bodies().length + S.sv.reduce((a, q) => a + (q.clL ? q.clL.length : 0), 0);
const cleanCap = () => (S.crew && S.crew.big ? CLEAN.bigCap : CLEAN.cap);
function cleanNext(s, r = 1e9) {   /* the nearest body nobody else is on */
  const taken = new Set(S.sv.filter((q) => q !== s && q.mode === 'clean' && q.clB != null).map((q) => q.clB)); for (const f of fallen) if (f.z.bid != null) taken.add(f.z.bid);
  let best = null, bd = r; for (const b of bodies()) { if (taken.has(b.i) || (b.no || 0) > tick) continue; const d = dist(b, s.w); if (d < bd && !zombieNear(b, 4)) { bd = d; best = b; } } return best;
}
/* where the pile goes: open ground just outside the fence, on the side most of the bodies are, somewhere people can walk to, off the roads, clear of
   trees and rocks, and not near the garden (Ben: "Not near the garden, please") */
function pileSpot() {
  const F = fenceBox(), L = bodies(), n = L.length || 1, c = L.length ? { x: L.reduce((a, b) => a + b.x, 0) / n, y: L.reduce((a, b) => a + b.y, 0) / n } : { x: (F.x0 + F.x1) / 2, y: F.y1 + 2 };
  const home = campB() || world.buildings[0], from = home ? Wd.approachTile(home) : tileOf(S.sv[0].w), farms = world.buildings.filter((b) => ['farm', 'greenhouse'].includes(DEFS[b.type].fam)), gates = [...world.walls.values()].filter((w) => w.type === 'gate').map((w) => tc(w.x, w.y)).concat(world.edges ? [...world.edges.values()].filter((e) => e.type === 'gate').map((e) => Wd.edgeMid(e)) : []);
  const open = (x, y) => Wd.inMap(x, y) && Wd.walkable(world, x, y) && !Wd.isRoad(world, x, y) && !Wd.hwyAt(x, y) && !['road', 'drive'].includes(Wd.farmAt(x, y)) && !(S.sites || []).some((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
  const FM = Wd.farmAt(Wd.FARM.well.x, Wd.FARM.well.y) ? Wd.FARM : null, things = FM ? [FM.stop, FM.mailbox, FM.truck, ...FM.poles.concat(FM.bales).map(([x, y]) => ({ x, y }))] : [];   /* standing on the farm but not on the map's grid */
  const tall = (x, y) => !!Wd.buildingAt(world, x, y) || nodeKindAt(x, y) === 'tree' || ['house', 'barn', 'well'].includes(Wd.farmAt(x, y));   /* the picture looks from the south-east: these would hide a pile behind them */
  const C = []; for (let y = Math.floor(F.y0) - 6; y <= F.y1 + 6; y++) for (let x = Math.floor(F.x0) - 6; x <= F.x1 + 6; x++) {
    const p = tc(x, y), g = fenceGap(p); if (g < 1.9 || g > 5.5 || !open(x, y) || nodeKindAt(x, y) || things.some((q) => dist(p, q) < 1.8)) continue; let bad = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!open(x + dx, y + dy) || nodeKindAt(x + dx, y + dy)) bad++;
    let hid = 0; for (let k = 1; k <= 3; k++) if (tall(x + k, y + k) || tall(x + k, y + k - 1) || tall(x + k - 1, y + k)) hid++;
    C.push([p, dist(p, c) + bad * 1.5 + hid * 3 + (Wd.farmAt(x, y) ? 1.5 : 0) + (farms.some((b) => dist(p, { x: b.x + b.w / 2, y: b.y + b.h / 2 }) < 5) ? 6 : 0) + (gates.some((q) => dist(p, q) < 2) ? 3 : 0)]); }
  C.sort((a, b) => a[1] - b[1]); let best = null, bs = 1e9;
  for (const [p, sc] of C.slice(0, 10)) { const q = Wd.findPath(world, from, tileOf(p)); if (!q) continue; const v = sc + q.length * .25; if (v < bs) { bs = v; best = p; } }
  if (!best) for (const [p] of C.slice(10)) if (Wd.findPath(world, from, tileOf(p))) { best = p; break; }
  if (best) return best; const t = Wd.nearestWalkable(world, Math.floor(c.x), Math.floor(c.y)); return t ? tc(t.x, t.y) : { x: c.x, y: c.y };
}
function pileHere() {   /* the pile being used, made when there is none */
  if (!S.pile) { S.pile = { ...pileSpot(), n: 0, t: [], d: S.day }; bodyVer++; } return S.pile;
}
function pileAdd(list) { const p = pileHere(); for (const b of list) { p.n++; if (p.t.length < CLEAN.show) p.t.push(b); } p.d = S.day; if (p.lit) p.until = Math.min(p.until + list.length * 40, tick + CLEAN.burnMax * 1000); bodyVer++; }
const pileCost = () => ({ wood: Math.min(8, 2 + Math.floor(((S.pile || {}).n || 0) / 15)) });
function pileLight(own) {   /* own: the player lit it */
  const p = S.pile; if (!p || p.lit || !p.n) return false; const c = pileCost();
  if (own && !canPay(c)) { say(`Lighting the pile takes ${c.wood} wood.`); return false; }
  { const w = Math.min(S.wood || 0, c.wood); S.wood -= w; flow('wood', 'Burn pile', -w); }
  p.lit = tick; p.until = tick + Math.round(1000 * Math.min(CLEAN.burnMax, CLEAN.burn + p.n * .03)); bodyVer++; SFX('crackle');
  if (own && S.pileMood !== S.day) { S.pileMood = S.day; for (const q of S.sv) if (q.hp > 0) { q.sat = Math.min(100, (q.sat || 0) + CLEAN.mood); moodAdd(q, CLEAN.mood, 'burning the dead'); }
    S.sv.filter((q) => q.hp > 0 && q.w && !insideBuilding(q) && !['away', 'down', 'hospital'].includes(q.mode)).sort((a, b) => dist(a.w, p) - dist(b.w, p)).slice(0, 4).forEach((q) => emote(q, '😌', 110, true)); }
  logEvent(own ? `You lit the burn pile: ${p.n} bodies.` : `The burn pile was lit: ${p.n} bodies.`, 'routine'); cleanPill(); ui(); return true;
}
/* ---- one survivor at work ---- */
function cleanGo(s, picked) {   /* from chooseLifePurpose: true when this person goes to clean */
  if (!bodies().length || !cleanHours() || isNight() || dhCalled() || zInTown()) return false;
  if (!picked) { const n = crewOf().filter((q) => !onCrew(q)).length, auto = S.crew && S.crew.auto; if (n >= (auto ? CLEAN.auto : 1) || (!auto && (S.hour < CLEAN.late || (S.crew && S.crew.ids && S.crew.ids.length) || rnd() < .5))) return false; if (persStayIn(s)) return false; }
  if (urgentNeed(s) || (s.noClean || 0) > tick) return false; const b = cleanNext(s); if (!b) return false;
  s.mode = 'clean'; s.clP = 'go'; s.clB = b.i; s.clL = s.clL || []; s.clF = 0; s.path = null; s.dest = null; s.purpose = null; s.activity = null; s.stateTicks = 9999; s.why = 'Clearing the bodies'; return true;
}
function cleanEnd(s, d = 20) { cleanLost(s); enterFree(s, d); }
function cleanLost(s) {   /* called off, or pulled away by a fight: the load is left where they stand */
  const L = s.clL || []; if (L.length) { L.forEach((b, k) => { const a = k * 2.4, r = .15 + .07 * k; bodies().push({ ...b, x: s.w.x + Math.cos(a) * r, y: s.w.y + Math.sin(a) * r }); }); bodyVer++; }
  s.clP = null; s.clB = null; s.clL = null; s.clT = 0; s.faceW = null;
}
function cleanFind(s) {   /* turning out the pockets */
  if (rnd() >= CLEAN.find) return; const r = rnd(), k = r < .5 ? 'mat' : r < .75 ? 'ammo' : 'cloth'; addLoot({ [k]: 1 }, 'Searched bodies'); floats.push({ w: { ...s.w }, t: '+1 ' + RES_ICON[k], col: '#9fe0ff', a: 80, big: true }); if (S.crew) S.crew.got = (S.crew.got || 0) + 1;
}
function cleanTick(s) {
  const load = s.clL || (s.clL = []), late = !cleanHours();
  if (downedUnassigned().length && tick % 30 === 0) { assignRescue(); if (s.mode !== 'clean') return; }
  if (s.clP === 'go') {
    const b = bodies().find((q) => q.i === s.clB);
    if (late || (!load.length && urgentNeed(s, true))) { if (load.length) s.clP = 'haul'; else cleanEnd(s); return; }
    if (!b) { cleanStep(s); return; }
    const r = dist(s.w, b) < .32 ? 'arrived' : followPath(s, { x: b.x, y: b.y }, WALK * CLEAN.walk); if (r === 'moving') return;
    if (r === 'fail' && s.gateNo === tick) { s.noClean = tick + 900; cleanEnd(s, 60); return; }   /* a swarm at every gate: later */
    if (r === 'fail' && dist(s.w, b) > 1.3) { b.no = tick + 3000; b.nf = (b.nf || 0) + 1; if (b.nf > 4) { S.dead = bodies().filter((q) => q !== b); bodyVer++; } cleanStep(s); return; }   /* nobody can get to it: tried again later, and after five tries let go */
    s.moving = false; s.path = null; s.clP = 'load'; s.clT = CLEAN.load; s.faceW = { x: b.x, y: b.y }; s.why = 'Searching a body'; return; }
  if (s.clP === 'load') { s.moving = false; if (--s.clT > 0) return;
    const k = s.clB, b = bodies().find((q) => q.i === k); s.faceW = null;
    if (b) { const two = load.length < cleanCap() - 1 ? bodies().find((q) => q !== b && dist(q, b) < .9 && !S.sv.some((o) => o !== s && o.clB === q.i)) : null;   /* two at a time where they lie close */
      for (const q of two ? [b, two] : [b]) { load.push({ i: q.i, t: q.t, mk: q.mk, bk: q.bk }); cleanFind(s); } const out = new Set(load.map((q) => q.i)); S.dead = bodies().filter((q) => !out.has(q.i)); bodyVer++; }
    cleanStep(s); return; }
  if (s.clP === 'haul') { const p = pileHere(), a = Math.atan2(s.w.y - p.y, s.w.x - p.x), g = { x: p.x + Math.cos(a) * .75, y: p.y + Math.sin(a) * .75 };
    if (!s.clG || s.clG.px !== p.x || s.clG.py !== p.y) s.clG = { x: g.x, y: g.y, px: p.x, py: p.y };   /* one side of the pile per trip, so the path is not worked out again every step */
    const r = dist(s.w, p) < .85 ? 'arrived' : followPath(s, s.clG, CARRY * CLEAN.haul); if (r === 'moving') return;
    if (r === 'fail' && s.gateNo === tick) { s.path = null; s.moving = false; return; }   /* the same, with a load: waits inside */
    if (r === 'fail' && dist(s.w, p) > 1.6 && ++s.clF < 5) { s.path = null; if (!p.n) { S.pile = null; bodyVer++; } return; }   /* no way there: an empty pile is moved, a started one is tried again, then they manage somehow */
    s.moving = false; s.path = null; s.clG = null; s.clP = 'drop'; s.clT = CLEAN.drop; s.faceW = { x: p.x, y: p.y }; s.why = 'At the burn pile'; return; }
  if (s.clP === 'drop') { s.moving = false; if (--s.clT > 0) return; s.faceW = null; if (S.crew) S.crew.done = (S.crew.done || 0) + load.length; pileAdd(load); s.clL = []; s.clF = 0; gainXp(s, 1);
    if (!cleanLeft()) { cleanDone(); cleanEnd(s); return; } cleanStep(s); return; }
  cleanEnd(s);
}
function cleanStep(s) {   /* what next: another body close by, or off to the pile */
  const load = s.clL || [], b = load.length >= cleanCap() || !cleanHours() ? null : cleanNext(s, load.length ? CLEAN.near : 1e9);
  if (b) { s.clP = 'go'; s.clB = b.i; s.path = null; s.why = 'Clearing the bodies'; return; }
  s.clB = null; if (load.length) { s.clP = 'haul'; s.clG = null; s.path = null; s.why = 'Taking bodies to the burn pile'; return; }
  s.noClean = tick + 600; cleanEnd(s);
}
function cleanDone() { const c = S.crew; S.crew = null; note('routine', `All clear: ${(S.pile || {}).n || 0} bodies on the burn pile${c && c.got ? `, ${c.got} things found` : ''}.`); cleanPill(); }
function cleanSend(ids, auto) {   /* the player's order; ids empty and not auto: call them off */
  S.crew = ids.length || auto ? { ids, auto: !!auto, d: S.day, big: bodies().length > CLEAN.big } : null; if (S.crew) pileHere();
  for (const s of S.sv) { if (s.mode === 'clean' && !onCrew(s) && !(auto && !ids.length)) { cleanEnd(s); continue; }
    if (onCrew(s) && !s.sleeping && ['free', 'wait', 'walk', 'work', 'goWork', 'chat', 'gather', 'hammer', 'pitch', 'goFacility'].includes(s.mode) && !s.carriedLoot && !s.haul) { if (s.mode === 'chat') endChat(s); if (s.mode === 'pitch') endPitch(s); if (s.hammerJob != null) endHammer(s); s.gatherAt = null; s.facility = null; s.noClean = 0; enterFree(s, 2); s.why = 'Off to clear the bodies'; } }
  cleanPill(); saveGame();
}
/* Lena's photo of the pile at level 2 (scene 'rot'): the pile she means stands outside the fence; if you have not lit it by her "on it", she does */
function pileSeed() { const p = pileHere(); if (p.lit) return; while (p.n < 9) { p.n++; p.t.push({ i: S.bodyN = (S.bodyN || 0) + 1, t: 'walker' }); } p.d = S.day; bodyVer++; cleanPill(); }
function cleanWatch() {   /* every 30 ticks */
  const p = S.pile, c = S.crew;
  if (c && (!cleanHours() || c.d !== S.day || (!cleanLeft() && !crewOf().length))) { S.crew = null; cleanPill(); }
  if (p && !p.lit && (Wd.buildingAt(world, Math.floor(p.x), Math.floor(p.y)) || solidWall(p.x, p.y) || (!p.n && !S.crew && !crewOf().length))) { if (p.n) Object.assign(p, pileSpot()); else S.pile = null; bodyVer++; }   /* built over: it moves; never used: it goes */
  if (p && p.lit) { if (tick % 240 < 30) { const q = project(p.x, p.y); if (q.x > 0 && q.x < VW && q.y > 0 && q.y < VH) SFX('crackle'); } if (tick >= p.until) { S.ash = { x: p.x, y: p.y, n: p.n, until: tick + 30000 }; S.pile = null; bodyVer++; } }
  else if (p && p.n && p.d < S.day && S.hour === 18 && !crewOf().length) pileLight(false);
  if (S.ash && tick > S.ash.until) { S.ash = null; bodyVer++; }
}
/* ---- the pill, the card and the picker ---- */
function cleanPill() {
  if (typeof document === 'undefined') return; let b = $('cleanPill'); const n = cleanLeft(), p = S.pile, busy = !!S.crew && n > 0;
  const t = S.cut || titleOn || S.sh || lesHold() || zInTown() ? '' : busy ? `🧹 Cleaning up · ${n} left` : n >= CLEAN.pill && cleanHours() ? `🧹 Clean up · ${n} bodies` : p && p.n && !p.lit ? `🔥 Light the pile · ${p.n}` : '';
  if (!t) { if (b) b.remove(); return; }
  if (!b) { const w = nStack('nTop'); if (!w) return; b = document.createElement('button'); b.id = 'cleanPill'; b.className = 'guestPill'; w.appendChild(b); b.onclick = (e) => { e.stopPropagation(); if (b.dataset.t.startsWith('🔥')) { pileShow(); } else showClean(); }; }
  if (b.dataset.t !== t) { b.dataset.t = t; b.textContent = t; }
}
function hitPile(px, py) { const p = S.pile; if (!p || !p.n || p.lit) return false; const q = project(p.x, p.y); return Math.hypot(px - q.x, py - (q.y - 8 * hudU())) < Math.max(30, .5 * TWs()); }
function pileShow() { const p = S.pile; if (!p) return; if (sel) endBuildMode(true); closeP(); centerOn(p.x, p.y, Math.max(cam.z, 1.3)); pileCard(); }
function pileCard() {
  const p = S.pile; if (!p || !p.n || p.lit) return; const c = pileCost(), ok = canPay(c), n = cleanLeft();
  showEventPopup({ title: '🔥 BURN PILE', text: `<b>${p.n} bodies</b> stacked.${n ? ` ${n} still to bring; they can go on the fire too.` : ''}<br>Wood ${Math.floor(S.wood || 0)} / ${c.wood}`, buttons: [{ label: 'Light it', rec: ok, disabled: !ok, fn: () => pileLight(true) }, { label: 'Not yet' }] });
}
const canClean = (q) => q.hp > q.max * .4 && !q.fever && !['away', 'down', 'hospital', 'errand', 'rescueTo', 'rescueCarry'].includes(q.mode);
function cleanEst(k) {   /* about how many hours for k people */
  const n = cleanLeft(), big = n > CLEAN.big, cap = big ? CLEAN.bigCap : CLEAN.cap, p = S.pile || (cleanEst.at === bodyVer && cleanEst.p) || (cleanEst.at = bodyVer, cleanEst.p = pileSpot()), L = bodies(), far = L.length ? L.reduce((a, b) => a + dist(b, p), 0) / L.length * 1.3 : 4;
  return Math.max(1, Math.round(1.5 + (n * (CLEAN.load + 70) / 1000 + Math.ceil(n / cap) * (far / 10.5 + CLEAN.drop / 1000)) / Math.max(1, k)));
}
function showClean() {
  endBuildMode(true); closeP(); const n = cleanLeft(), busy = !!S.crew, L = S.sv.filter(canClean), work = (q) => !!q.post, fight = (q) => isFighter(q) || q.job === 'Medic';
  L.sort((a, b) => work(a) - work(b) || fight(a) - fight(b)); const want = Math.max(1, Math.min(4, Math.ceil(n / 8)));
  const pick = new Set(busy ? S.crew.ids : L.filter((q) => !work(q) && !fight(q)).concat(L.filter((q) => !work(q) && fight(q))).slice(0, want).map((q) => q.id));
  const job = (q) => (work(q) && DEFS[q.post.type] ? `Works at the ${DEFS[q.post.type].name}` : 'Free'), ck = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#14181e" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  $('ib').innerHTML = `<div class="cuWrap"><div class="cuTop"><b>${n}</b><span>bodies<small id="clEst"></small></span></div><div class="cuList">${L.map((q) => `<button class="cuR" data-id="${q.id}">${pplFace(q)}<span class="tx"><b>${esc(q.name)}</b><small>${q.job} · ${esc(job(q))}</small></span><i class="cuCk">${ck}</i></button>`).join('')}</div><div class="cuBtns">${busy ? '<button class="act" id="clOff">Call them off</button>' : '<button class="act" id="clFree">Whoever is free</button>'}<button class="act go" id="clSend"></button></div></div>`;
  const upd = () => { $('ib').querySelectorAll('.cuR').forEach((r) => { const on = pick.has(+r.dataset.id); r.classList.toggle('on', on); r.setAttribute('aria-pressed', on); }); const k = pick.size, h = cleanEst(k || CLEAN.auto); $('clEst').textContent = k ? `about ${h} hour${h === 1 ? '' : 's'} with ${k}` : 'pick who goes'; const b = $('clSend'); b.disabled = !k; b.textContent = k ? `Send ${k}` : 'Send'; };
  $('ib').querySelectorAll('.cuR').forEach((r) => { r.onclick = () => { const id = +r.dataset.id; if (pick.has(id)) pick.delete(id); else pick.add(id); upd(); }; });
  $('clSend').onclick = () => { closeP(); cleanSend([...pick], false); }; if ($('clFree')) $('clFree').onclick = () => { closeP(); cleanSend([], true); }; if ($('clOff')) $('clOff').onclick = () => { closeP(); cleanSend([], false); };
  upd(); showPanel('Clean up');
}
