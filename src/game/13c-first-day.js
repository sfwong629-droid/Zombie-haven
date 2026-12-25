/* ---------------- 24 Dec: the first day (Sik Fai: "rework the opening so new players get hooked faster"; the plan "A new first 10 minutes", picked "Yes, build both parts") ----------------
   A town that begins with the camp lesson (S.lesNew) has a first day of its own, S.fd = { ph }:
     camp   the camp in two taps (LES.quick: the tool is already in hand), then the barrel, the full Build lesson; nobody of the dead by day
     pick   "One thing before dark": the gap closed, a Scarecrow or a Medical Tent. Never asked again once picked; no pick by nightfall: none
     wait   the evening. "Wait until dark" runs the clock to 20:00
     fight  FD_HORDE weak Walkers (z.tut) in one crowd from the north; the Take command lesson is taught in it
     calm   the rest of the night: nobody else comes
     done   from the first morning on, or when the lessons are turned off: the town goes on as any other
   The morning card (fdMorning) repeats what was picked, gives Haven level 2, and somebody waits at the gate (F.gate). The gear lesson is left out: Lena hands the bats and jackets round.
   Check: tools/qa/first_day_check.js */
const FD_HORDE = 10, FD_DARK = 20;
const fdOn = () => !!(S.fd && S.fd.ph !== 'done');
const fdShut = () => !!S.fd && S.day < 3 && (S.fd.ph !== 'done' || !!S.fd.morn);   /* nobody but the one on the first morning comes to the gate before day 3; lessons turned off by day: as any town */
const fdHas = (p) => (p === 'wall' ? !!S.fd.gap : p === 'decoy' ? [...trapMap().values()].some((t) => t.type === 'decoy') : p === 'medic' ? world.buildings.concat(S.sites || []).some((b) => b.type === 'medic') : false);   /* what was picked really stands (or is being built) */
const fdNight = () => fdOn() && (S.fd.ph === 'fight' || S.fd.ph === 'calm');
const FD_PICK = {
  wall: { k: 'wall:wood', n: 'Close the gap', who: 'Marcus', t: 'They have to break in first.', sub: 'The fence holds some of them back.' },
  decoy: { k: 'trap:decoy', n: 'Scarecrow', who: 'Lena', t: "they'll stop to maul it instead of us", sub: 'The Scarecrow keeps some of them busy.' },
  medic: { k: 'medic', n: 'Medical Tent', who: 'Amy', t: 'I can patch you up in the middle of a fight.', sub: 'Amy patches up whoever gets hurt.' },
};
HV.fdDecoy = { who: 'Lena', t: 'put it where they come in, by the gap' };
HV.fdMedic = { who: 'Amy', t: 'Anywhere is fine, as long as you can reach me.' };
function fdBegin() { S.fd = { ph: 'camp' }; (S.intro = S.intro || {})['z:walker'] = 1; }   /* the player met the Walkers in the opening: no card about them */
function fdStop() { if (S.fd) S.fd.ph = 'done'; }
let fdGuest = false;
function fdMet() { const F = S.fd; if (!F || !F.gate) return; F.gate = 0; delete F.gst; saveGame(); }   /* the one at the gate was answered: gone from the save at once */
function fdTick() {   /* twice a second of play */
  if (S.escO && !S.cut && !titleOn) { delete S.escO; truckGive(); }
  const F = S.fd; if (!F || S.cut || titleOn) return; if (S.escG && !(S.tut || {}).gear) { (S.tut = S.tut || {}).gear = 1; (S.lesK = S.lesK || {}).gear = 1; lesGearRest(); }   /* they have the bats and jackets from the truck (25c-escape.js) */
  if (F.gate) { if (S.day > 3 || (F.gst && !fdGuest && S.sv.some((q) => q.name === F.gst.name))) { F.gate = 0; delete F.gst; } else if (fdGuest) { if (!guest || guest.mode === 'leave') {   /* answered */ fdMet(); } } else if (!modalOpen && !sel && !CMD && !LES && !menuPaused()) { if (F.gst && !guest) guest = { ...JSON.parse(JSON.stringify(F.gst)), asked: 0, mode: 'arrive' }; /* a copy: what happens at the gate is not written into the save's */ else { visitorArrival('gate'); if (guest) F.gst = JSON.parse(JSON.stringify(guest)); } fdGuest = !!guest; } }   /* kept until they are answered: a page closed on the card has them at the gate again */
  if (F.ph === 'done') return;
  if ((!lesOK() && !fdNight()) || S.day > 2 || (S.day === 2 && S.hour > 6)) return fdStop();   /* S.hour 6 itself: the scene and the morning card may still be on */
  const night = S.day > 1 || S.hour >= FD_DARK;
  if (['camp', 'pick', 'wait'].includes(F.ph) && night) { if (S.day === 1 && !LES && !modalOpen) fdHorde(); return; }
  if (F.ph === 'camp' && ((S.stage || 0) >= 1 || S.hour >= 17) && !S.campAt) F.ph = 'pick';
  if (F.ph === 'wait' && !LES && !sel && !moving && (F.pick === 'decoy' || F.pick === 'medic') && !fdHas(F.pick)) F.ph = 'pick';   /* the page was closed before it was put down: asked again */
  if (F.ph === 'pick' && !LES && !sel && !moving && !cardOpen() && !menuPaused() && !eventQueue.length) return fdAsk();
  if (F.ph === 'fight') {
    const left = S.z.some((z) => z.tut && z.hp > 0);
    for (const q of S.sv) if (q.mode === 'down' && q.bleed != null) q.bleed = Math.max(q.bleed, 3600);   /* nobody bleeds out in the first fight */
    if (F.pick === 'medic' && bOf('medic').some((b) => !b.burnt)) for (const q of cmdFighters()) if (q.hp < q.max * .75 && !(F.heal || []).includes(q.id)) {
      const add = Math.round(q.max * .35); q.hp = Math.min(q.max, q.hp + add); (F.heal = F.heal || []).push(q.id); floats.push({ w: { ...q.w }, t: '+' + add, col: '#7be08a', a: 70 }); say(`Amy patched up ${q.name}.`, true); }
    if (!left && !LES) { if (!lesDoneK('lead')) { (S.lesK = S.lesK || {}).lead = 1; hvDone('lead'); } F.ph = 'calm'; }
  }
}
const fdQuest = () => (S.fd.ph === 'fight' ? 'Hold the first night' : S.fd.ph === 'calm' ? 'Rest until morning' : S.fd.ph === 'wait' ? 'Get ready for the night' : 'One thing before dark');
/* ---- one thing before dark */
function fdAsk() {
  const pic = (k) => { const R = window.ZH3D, u = R && R.ready && (k === 'medic' ? R.bthumb && R.bthumb(k, 208, 156) : R.pthumb && R.pthumb(k, 208, 156)); return u ? `<img src="${u}" alt="">` : ''; };
  showEventPopup({ title: 'One thing before dark', cls: 'fdBox', report: '<div class="fdH">One thing before dark</div><div class="fdS">There is only time for one. They come after eight.</div>',
    buttons: Object.entries(FD_PICK).map(([p, D]) => ({ label: `<span class="fdPic">${pic(D.k)}</span><span class="fdTx"><b>${D.n}</b><small>${hvBy(D.who)}: ${D.t}</small></span>`, fn: () => fdPick(p) })) });
}
function fdPick(p) {
  const F = S.fd, D = FD_PICK[p]; if (!F || F.ph !== 'pick' || !D) return; F.pick = p; F.ph = 'wait';
  if (p === 'wall') { fdGap(); saveGame(); ui(); return; }
  const cost = bCost(p === 'medic' ? DEFS.medic : TRAP_DEFS.decoy); for (const [r, v] of Object.entries(cost)) S[r] = Math.max(S[r] || 0, v);   /* what it needs is at hand: the pick never waits for wood */
  LES = { k: p === 'medic' ? 'fdMedic' : 'fdDecoy', b: D.k, quick: 1 }; S.hvShow = null; endBuildMode(true); closeP(); lesDraw(); saveGame();
}
function fdGap() {   /* the opening of the old pen: a gate on the first piece, so people still get out, and fence on the rest */
  let n = 0, at = null; for (let i = 0; i < 6; i++) { const g = (findGaps(1) || [])[0]; if (!g || !g.edge || !putEdge(g.edge.s, g.edge.x, g.edge.y, n || hasGate() ? 'wood' : 'gate')) break; n++; at = at || Wd.edgeMid(g.edge); Wd.bump(world); }
  if (at) { centerOn(at.x, at.y, Math.max(cam.z, 1.2)); SFX('build'); banner('🔨 THE GAP IS CLOSED'); } S.wallMine = 1; S.fd.gap = at ? [at.x, at.y] : 0; }
const fdNear0 = () => (S.fd.gap && S.fd.gap.length ? { x: S.fd.gap[0], y: S.fd.gap[1] } : fdNear());   /* where the gap is, or was */
function fdNear() { const g = (findGaps(1) || [])[0]; return g && g.edge ? Wd.edgeMid(g.edge) : { x: 15, y: 14 }; }
/* ---- a thing put down in two taps: the tool is in hand from the start. Used for the camp and for the pick */
function fdStep() {
  const trap = LES.b.startsWith('trap:');
  if (!sel || (trap ? sel.kind !== 'trap' : sel.type !== LES.b)) { startTool(trap ? { kind: 'trap', ttype: LES.b.slice(5) } : { kind: 'building', type: LES.b });
    if (!LES.cen) { LES.cen = 1; const c = trap ? fdNear() : LES.b === 'hq' && S.campAt ? { x: S.campAt.x + 1, y: S.campAt.y + 1 } : campB() || fdNear(); centerOn(c.x, c.y, Math.max(cam.z, 1.1)); } }
  if (trap ? defPlan.size : preview && preview.ok) return [2, 2, trap ? 'Tap Confirm' : 'Tap Build', $('yesBuild'), 1];
  return [1, 2, !trap && preview ? "That spot won't work. Try another" : LES.b === 'hq' ? 'Tap any open spot inside the fence' : 'Tap any open spot', null, 1];
}
function fdSkip(k) {   /* Skip on the pick: the four put it up themselves */
  if (k === 'fdDecoy') { const c = fdNear(), T = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) T.push([Math.floor(c.x) + x, Math.floor(c.y) + y]); T.sort((a, b) => dist({ x: a[0] + .5, y: a[1] + .5 }, c) - dist({ x: b[0] + .5, y: b[1] + .5 }, c)); const t = T.find(([x, y]) => trapOkTile(x, y) && !trapAt(x, y)); if (t) tryTrap(t[0], t[1], 'decoy'); }
  else if (k === 'fdMedic') fdPut('medic', suggestSpot('medic'));
  else if (k === 'camp' && campOpen()) { const c = S.campAt; fdPut('hq', c && Wd.placementCheck(world, c.x, c.y, DEFS.hq, null).ok ? c : suggestSpot('hq')); }
  else if (k === 'start' && (S.stage || 0) < 1 && !hvSiteUp('start')) fdPut('barrel', suggestSpot('barrel'));
}
function fdPut(type, s) { const D = DEFS[type]; if (!s) return; (S.sites ||= []).push(newJob({ type, x: s.x, y: s.y, rot: 0, w: D.w, h: D.h, q: D.q, a: D.a, staff: null }, bCost(D))); world.sites = S.sites; Wd.bump(world); hvAskPlaced(); saveGame(); }
/* ---- wait until dark: the evening in a few seconds. The first day only, once the pick is down */
const fdWaitOK = () => fdOn() && S.fd.ph === 'wait' && !LES && !sel && !moving && S.day === 1 && S.hour < FD_DARK;
let fdWaitOn = false;   /* the button is up: the group chat's invite waits, it lay over it on a small phone */
function fdWaitTick() {
  let b = $('fdWait'); const show = fdWaitOK() && !skipping && !cardOpen(); if (show !== fdWaitOn) { fdWaitOn = show; hvHead(); } if (!show) { if (b) b.style.display = 'none'; return; }
  if (!b) { const w = nStack('nBot'); if (!w) return; b = document.createElement('button'); b.id = 'fdWait'; b.className = 'skipDawn'; b.textContent = '⏩ Wait until dark'; w.appendChild(b); b.onclick = (e) => { e.stopPropagation(); if (!fdWaitOK() || skipping) return; closeP(); skipping = { sp: simSpeed, dusk: 1 }; simSpeed = 30; b.style.display = 'none'; }; }
  b.style.display = '';
}
/* ---- the first night */
function fdHorde() {
  const F = S.fd, T = S.tut = S.tut || {}; if (F.pick && !fdHas(F.pick)) F.pick = null; F.ph = 'fight'; F.k0 = S.kills || 0;
  if (!T.gear) { T.gear = 1; (S.lesK = S.lesK || {}).gear = 1; lesGearGift(); lesGearRest(); hvBurst([...HV.gear.pre, [HV.gear.who, HV.gear.t], ...HV.gear.post, ...HV.gear.done]); }
  const B = Wd.BUILD, c = fdNear0(), cx = Math.floor(c.x); let n = 0;
  for (let i = 0; i < 90 && n < FD_HORDE; i++) { const x = cx + [0, 1, -1, 2, -2, 3, -3, 4, -4][i % 9], y = B.y0 - 1 - Math.floor(i / 9); if (!Wd.walkable(world, x, y, true) || !nearTown({ x: x + .5, y: y + .5 })) continue;
    spawn(x, y, 'walker'); const z = S.z[S.z.length - 1]; z.tut = 1; z.siege = true; z.pw *= .5; z.hp = z.max = Math.round(z.max * .8); z.stateTicks = 20 + n * 5; n++; }
  if (F.pick === 'wall') fdSpread();
  else if (F.pick === 'decoy') S.z.filter((z) => z.tut).forEach((z, i) => { if (i % 2) z.fdD = 1; });   /* every second one sees the Scarecrow from afar (decoyStep) */
  else if (F.pick === 'medic') for (const st of (S.sites || []).filter((q) => q.type === 'medic')) { st.got = { ...st.need }; st.cons = 1; }   /* picked late: the four have it up just in time */
  centerOn(cx + .5, (B.y0 + c.y) / 2, Math.max(cam.z, 1.1)); T.lead = 1; hvSend('lead'); SFX('alarm'); saveGame();
}
function fdSpread() {   /* the gap is closed: every second Walker goes at a piece of the fence away from it, each at its own, so the four never face the whole crowd at once */
  const c = fdNear0(), top = {}; for (const e of world.edges.values()) if (e.s === 'h' && !e.broken && !e.open && (!top[e.x] || e.y < top[e.x].y)) top[e.x] = e;
  const E = Object.values(top).filter((e) => Math.abs(wc(e).x - c.x) >= 2.5).sort((a, b) => Math.abs(wc(a).x - c.x) - Math.abs(wc(b).x - c.x)); if (!E.length) return;
  S.z.filter((z) => z.tut).forEach((z, i) => { if (i % 2) z.fdW = E[Math.min(E.length - 1, i - 1)]; });
}
function fdWallStep(z) {   /* it walks to its piece and breaks it; somebody right there comes first (as the Scarecrow's, decoyStep) */
  if (!['zmarch', 'zchase', 'idle'].includes(z.mode)) return false; const e = z.fdW;
  if (!wallLive(e) || e.broken || S.sv.some((s) => s.hp > 0 && !svDH(s.mode) && dist(s.w, z.w) < 1.3 && !insideBuilding(s) && !wallSplit(z.w, s.w))) { z.fdW = null; return false; }
  z.target = null; z.path = null; if (z.mode === 'zchase') z.mode = 'zmarch';
  if (dist(z.w, wc(e)) > .8) { moveSlide(z, wc(e), zDef(z).chase * .8); return true; }
  z.wallT = e; z.mode = 'zbreak'; z.stateTicks = 20; z.blocked = 0; return true;
}
/* ---- the first morning */
function fdMorning(k, lost) {   /* true: this was the first morning and its one card is up */
  const F = S.fd; if (!F || F.morn || F.ph === 'done' || S.day !== 2 || S.made) return false; F.morn = 1; k = Math.min(k, FD_HORDE); fdStop(); S.made = 1; F.gate = 1; if (!hasApp('explore')) appInstall('explore');
  const ck = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#1c2408" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>', L = [`The first night: ${k} put down, ${lost ? `${lost} lost` : 'nobody lost'}`];
  if (F.pick === 'wall') L.push('You closed the gap in time'); else if (F.pick === 'decoy') L.push((S.decoyHits || 0) ? 'The Scarecrow kept some of them busy' : 'You put up a Scarecrow'); else if (F.pick === 'medic') L.push((F.heal || []).length ? 'Amy patched people up in the fight' : 'You put up a Medical Tent');
  if (S.bittenMan) L.push(S.bittenMan === 'helped' ? 'You stopped for the man on the road' : 'You left the man on the road');
  const up = (S.lvl || 1) === 1; if (up) { S.lvUp = { to: 2, left: 0, total: 1, rt: true }; S.rankReady = false; delete S.updOwe; levelUpDone(true); }
  const d = (S.nextBoss || 0) - S.day, boss = d > 0 ? `Boss night in ${d} day${d === 1 ? '' : 's'}` : '';
  showEventPopup({ title: 'You made it', report: `<div class="mdBox"><div class="mdWhen">DAY ${S.day} · 06:00</div><div class="mdH">You made it.</div>${L.map((t) => `<div class="mdCk"><i>${ck}</i>${esc(t)}</div>`).join('')}${up ? `<div class="fdLv"><b>Haven level 2</b><small>${esc(roomLine(2) || 'Bigger stores')}, and bigger stores</small></div>` : ''}${boss ? `<div class="fdBoss">${boss}</div>` : ''}<div class="fdGate">And there is somebody waiting at the gate.</div></div>`, buttons: [{ label: 'See who it is', rec: true }] });
  if (S.hv && S.hv.pend) { for (const it of S.hv.pend) delete it.nf; hvFlush(); }   /* a chat never opened on day 1: its texts are all there, unread, and the next ask does not wait behind them */
  hvBurst([['Lena', 'we made it.'], { w: 'photo', t: 'dawn' }, ['Lena', "don't look at my hair in this lol"], ['Lena', 'ben is there any coffee'], ['Ben', 'No coffee, sorry 😅 Only tea.']]);
  saveGame(); return true;
}
