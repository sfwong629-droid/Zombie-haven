/* ---------------- build / move / demolish ---------------- */
let moving = null;   // building being moved (removed from world while placing)
function closeP() { $('infoPanel').classList.remove('show'); $('infoPanel').classList.remove('phPerson', 'scr'); expOpen = false; panelBack = null; if (selected && selected.kind === 'post') selected = null; if (typeof hvRing === 'function' && S.hvShow) hvRing(); }   /* 3D.563: the ring goes back to the button */
function endBuildMode(restore) {
  if (restore && moving) { world.buildings.push(moving); Wd.bump(world); }
  moving = null; sel = null; preview = null; if (demoPick) { if (selected && selected.ref === demoPick) selected = null; demoPick = null; }   /* Demolish closed: the picked building's yellow outline goes too */
  edgeDraft = null; roadDraft = roadLast = null; edgePlan.clear(); defPlan.clear(); $('yesBuild').textContent = 'Build'; $('yesBuild').disabled = false; $('yesBuild').style.opacity = 1; $('confirmBar').style.display = 'none'; renderAlerts(); setTimeout(nextEventPopup, 0); if (typeof hvHead === 'function') hvHead(); cmdPill(cmdCan());   /* V2.34: pop-ups wait while you are placing something */
}
function startTool(tool) { shToTown();
  endBuildMode(true); closeP(); sel = tool; preview = null; renderAlerts(); if (typeof hvHead === 'function') hvHead(); cmdPill(false);   /* 24 Dec: with the game paused the red pill stayed, over Turn, Cancel and Build */
  if (tool.kind === 'wall' && edgeOn()) { $('nudge').style.display = 'none'; $('rotBuild').style.display = 'none'; $('confirmBar').style.display = 'block'; edgePlanBar(); }   /* 3D.361 walls on the lines: plan, then Confirm */
  else if (tool.kind === 'wall') { const wd = Wd.WALL_DEFS[tool.wtype]; $('confirmName').textContent = (edgeOn() ? `${wd.name.toUpperCase()} · ${costShort(bCost(wd))} a piece · tap a line, or drag along the lines · two fingers move the view` : `${wd.name.toUpperCase()} · ${costShort(bCost(wd))} per tile · tap to place, tap again to remove`) + (tool.wtype === 'metal' ? ' · tap a wood wall to upgrade' : ''); $('yesBuild').style.display = 'none'; $('nudge').style.display = 'none'; $('rotBuild').style.display = 'none'; $('noBuild').textContent = 'DONE'; $('confirmBar').style.display = 'block'; }
  else if (tool.kind === 'trap' || tool.kind === 'post' || tool.kind === 'outpost') { $('nudge').style.display = 'none'; $('rotBuild').style.display = 'none'; $('confirmBar').style.display = 'block'; defPlanBar(); }   /* 3D.366 traps and posts: plan, then Confirm */
  else if (tool.kind === 'burn') burnBar();   /* 10l-cleanup.js */
  else if (tool.kind === 'demolish') { $('confirmName').textContent = 'DEMOLISH · tap a building, road or wall to remove it · buildings and walls give back half their scrap'; $('yesBuild').style.display = 'none'; $('nudge').style.display = 'none'; $('rotBuild').style.display = 'none'; $('noBuild').textContent = 'DONE'; $('confirmBar').style.display = 'block'; demoPick = null; }
  else if (tool.kind === 'road') { $('confirmName').textContent = `Road · ${costShort({ mat: Wd.ROAD_COST }).trim()} a tile`; roadBar(); $('nudge').style.display = 'none'; $('rotBuild').style.display = 'none'; $('noBuild').textContent = 'DONE'; $('confirmBar').style.display = 'block'; }
  else { $('yesBuild').textContent = 'Build'; $('yesBuild').style.display = ''; $('nudge').style.display = ''; $('rotBuild').style.display = ''; $('noBuild').textContent = 'CANCEL'; say('Tap where the building’s front corner should go, the one nearest to you.'); }
}
function placeChk(x, y, rot) {   /* may this building stand here, turned this way? */
  const d = Wd.rotDef(DEFS[sel.type], rot), chk = Wd.placementCheck(world, x, y, d, sel.upgFrom || null); if (chk.ok && sel.upgFrom && !Iso.rectsOverlap(sel.upgFrom, { x, y, w: d.w, h: d.h })) { chk.ok = false; chk.why = 'Must cover the old building'; } if (chk.ok) { const at = Wd.approachTile({ type: sel.type, x, y, w: d.w, h: d.h, rot: rot | 0 }); if (opIn(x, y, d.w, d.h)) { chk.ok = false; chk.why = 'An Outpost is in the way: take it down first'; } else if (opIn(at.x, at.y, 1, 1)) { chk.ok = false; chk.why = 'The door would open onto an Outpost: turn it or move it'; } } if (chk.ok && (S.posts || []).some((p) => p.x >= x && p.x < x + d.w && p.y >= y && p.y < y + d.h)) { chk.ok = false; chk.why = 'A guard post is in the way'; }
  return chk;
}
/* 25 Dec (new-player playtest: a 1x1 Garden Plot or Campfire refused three or four times in a row, "THE DOOR WOULD FACE A FENCE", "ENTRANCE UNREACHABLE"): a tap on a tile
   where only the way in is wrong turns the building by itself to the first way that fits. The turn button still turns it as before. */
function autoTurn(tx, ty) {
  if (!sel || sel.kind !== 'building' || sel.upgFrom || (typeof LES !== 'undefined' && LES && LES.b === 'move')) return;   /* the move lesson teaches the turn button itself */
  const at = (rot) => { const d = Wd.rotDef(DEFS[sel.type], rot), o = Iso.originFromSouthTile(tx, ty, d.w, d.h); return placeChk(o.x, o.y, rot); };
  const c = at(sel.rot | 0); if (c.ok || !/door|entrance/i.test(c.why || '')) return;
  for (let k = 1; k < 4; k++) { const r = ((sel.rot | 0) + k) & 3; if (at(r).ok) { sel.rot = r; return; } }
}
function updatePreview(x, y) {
  const d = Wd.rotDef(DEFS[sel.type], sel.rot), chk = placeChk(x, y, sel.rot);
  preview = { type: sel.type, x, y, w: d.w, h: d.h, rot: (sel.rot | 0) & 3, q: d.q, a: d.a, ok: chk.ok, why: chk.why };
  const afford = true;   /* V3D.23: a site can start before you have everything; builders bring materials as they come */
  $('confirmName').textContent = `${d.name.toUpperCase()} · ${d.w}×${d.h}` + (moving ? ' · MOVE (free)' : sel.upgFrom ? ` · UPGRADE · ${costShort(bCost(d))}` : ` · ${costShort(bCost(d))}`) + (!chk.ok ? ' · ' + chk.why.toUpperCase() : !moving && !canPay(bCost(d)) ? ' · STILL NEED ' + missText(bCost(d)).toUpperCase() : '') + (chk.ok ? (() => { const pv = { type: sel.type, x, y, w: d.w, h: d.h }, c = combos(pv); comboCache.map.delete(pv); return c.names.length ? ' · ★ ' + c.names.map((n) => n.split(' (')[0]).join(', ') : ''; })() : '');
  const go = chk.ok && afford; $('yesBuild').disabled = !go; $('yesBuild').style.opacity = go ? 1 : .45; $('confirmBar').style.display = 'block';
}
function pushUnitsOut(b) {
  const dp = Wd.approachPoint(b);
  for (const u of [...S.sv, ...S.z]) if (Iso.footprintContains(b, u.w.x, u.w.y)) { u.w = { x: dp.x + (rnd() - .5) * .3, y: dp.y }; u.path = null; }
}
function carryOccupants(ob, nb, od, inside) {   /* 3D.568 (owner, 17 Dec: "if i move the tent when someone is sleeping there... they should move with the building"): the people inside go with it */
  const nd = Wd.doorPoint(nb);
  for (const u of S.sv) {
    for (const k of ['facility', 'lastFacility', 'hideAt', 'post', 'careAt', 'fireAt', 'fixB', 'helpAt']) if (u[k] === ob) u[k] = nb;
    if (inside.includes(u)) { u.w = { x: nd.x + (u.w.x - od.x), y: nd.y + (u.w.y - od.y) }; u.path = null; }
    else if (u.facility === nb || u.hideAt === nb || u.post === nb) u.path = null;   // on their way there: re-route to the new door
  }
}
function confirmPreview() { if (sel && sel.kind === 'burn') { burnSet(); return; } if (roadTool()) { if (roadLast) roadUndo(); else roadAskNow(); return; }
  if (sel && sel.kind === 'wall' && edgeOn()) { edgePlanConfirm(); return; }   /* 3D.361 */
  if (defTool()) { defPlanConfirm(); return; }   /* 3D.366 */
  if (!preview || !sel || sel.kind !== 'building') return; const d = Wd.rotDef(DEFS[sel.type], sel.rot);
  if (sel.upgFrom) { if (!preview.ok) { say(preview.why); return; } const b = sel.upgFrom, place = { x: preview.x, y: preview.y, rot: (sel.rot | 0) & 3, w: d.w, h: d.h }; sel = null; preview = null; $('confirmBar').style.display = 'none'; upgradeBuilding(b, place); ui(); return; }   /* 3D.41 */
  const chk = Wd.placementCheck(world, preview.x, preview.y, d, null); if (!chk.ok) { say(chk.why); return; } if (!preview.ok) { say(preview.why); return; }
  if (!moving && buildLock(sel.type)) { say(buildLock(sel.type)); return; }
  const nb = { type: sel.type, x: preview.x, y: preview.y, rot: (sel.rot | 0) & 3, w: d.w, h: d.h, q: moving ? moving.q : d.q, a: moving ? moving.a : d.a, staff: moving ? moving.staff : null, ...(moving && moving.veh ? { veh: moving.veh } : {}), ...(moving && moving.type === 'catapult' ? { brl: moving.brl, brlD: moving.brlD, brlW: moving.brlW, ctT: moving.ctT, ctL: moving.ctL } : {}) };
  if ((!moving)) {   /* V3D.12 (DV2 style): a construction site first; the building joins the town when it is done */
    SFX('build'); (S.sites ||= []).push(newJob({ ...nb }, bCost(d))); world.sites = S.sites; Wd.bump(world); pushUnitsOut(nb); hvAskPlaced(); if (LES && LES.b === nb.type) lesPlaced();
    say(d.name + (canPay(bCost(d)) ? ': construction started. Builders are bringing the materials.' : `: site marked. Still missing ${missText(bCost(d))}: survivors will gather it.`), true); sel = null; preview = null; $('confirmBar').style.display = 'none'; selected = null; saveGame(); ui(); return;
  }
  if (!moving) { SFX('build'); payCost(bCost(d)); S.builtCount++; renownGain(1, 'Construction'); banner('🔨 ' + d.name.toUpperCase() + ' BUILT'); if (DEFS[sel.type].fam === 'water' && S.stage === 0) { S.stage = 1; renownGain(5, 'Water secured'); questFlash(); hvStartCheck(); } }
  const od = moving && Wd.doorPoint(moving), inside = moving ? S.sv.filter((u) => insideBuilding(u) === moving) : [];
  world.buildings.push(nb); Wd.bump(world); pushUnitsOut(nb); if (moving) { carryOccupants(moving, nb, od, inside); hxMoved(moving, nb); } if (nb.staff) nb.staff.post = nb; autoStaff(); say(moving ? d.name + ' moved.' : d.name + ' constructed!', true); if (moving && LES && LES.b === 'move') lesPlaced(); moving = null; sel = null; preview = null; $('confirmBar').style.display = 'none'; selected = null; saveGame(); ui();
}
/* 3D.305 (Balance chat; owner, 22 Nov, Q1: building keeps today's quick speed and carries on at that same speed while away; rule 1 of
   13-LONG-GAME): while the player is away, every building site and upgrade is fed from the stock (what people would have carried, as far as the
   stock goes) and its work counts down by the real time away, at the same pace as with the game open (60 ticks a real second). A job queued
   before closing is done on return, if the stock held its materials. Crafting and research were already instant (they cost scrap and points). */
function sitesAway(ms) {
  const ticks = Math.floor(ms * 60 / 1000); if (!(ticks > 0)) return 0; let done = 0;
  for (const { j } of jobList()) { j.got ||= {}; for (const [k, v] of Object.entries(j.need || {})) { const miss = Math.max(0, v - (j.got[k] || 0)), give = Math.min(miss, Math.floor(S[k] || 0)); if (give > 0) { S[k] -= give; j.got[k] = (j.got[k] || 0) + give; } }
    if (jobReady(j)) { j.readyMsg = true; if (j.cons - ticks <= 1) { j.cons = 1; done++; } else j.cons -= ticks; } }
  if (done) sitesTick(); return done;
}
function sitesTick() {   /* V3D.12/23: work counts down once every material is in; finished sites become buildings, finished upgrades swap the type */
  world.sites = S.sites ||= [];
  if (tick % 60 === 0) for (const { j } of jobList()) {   /* recount what is on its way (self-healing after loads and interruptions) */
    const inb = {}; for (const q of S.sv) { if (q.haul && q.haul.id === j.id) inb[q.haul.r] = (inb[q.haul.r] || 0) + q.haul.n; if (q.gjob === j.id && q.carriedLoot) inb[q.carriedLoot] = (inb[q.carriedLoot] || 0) + (q.carryAmt || 0); }
    j.inb = inb; j.got ||= {}; j.hammer = S.sv.filter((q) => q.hammerJob === j.id).length; }
  if (tick % 90 === 45) for (const x of jobList().sort((a, b) => a.j.id - b.j.id)) {   /* 3D.58 owner: materials are carried to the site by people. A job with nothing on its way pulls in a helper (builders first, then whoever is nearest and not busy with something urgent) */
    const j = x.j, wants = Object.keys(j.need).some((k) => (j.need[k] || 0) - (j.got[k] || 0) - (j.inb[k] || 0) > 0 && (S[k] || 0) >= 1); if (!wants || zombieNear(jobPt(x), 5)) continue;
    const haulers = S.sv.filter((q) => q.haul && q.haul.id === j.id).length; if (haulers >= 2) continue;
    const OKM = ['free', 'wait', 'work', 'gather', 'chat', 'campfire', 'walk']; const c = S.sv.filter((q) => q.hp > q.max * .4 && !q.haul && !q.carrying && !q.carriedLoot && !q.rescuing && !q.sleeping && OKM.includes(q.mode) && !(q.mode === 'walk' && q.purpose) && !urgentNeed(q) && !(isNight() && q.job === 'Guard') && !insideBuilding(q))
      .sort((p, q) => (q.job === 'Builder' || q.job === 'Engineer' ? 1 : 0) - (p.job === 'Builder' || p.job === 'Engineer' ? 1 : 0) || dist(p.w, jobPt(x)) - dist(q.w, jobPt(x)))[0];
    if (!c) continue; if (c.gatherAt) { c.gatherAt = null; } c.activity = null; c.target = null; enterFree(c, 0); if (tryHaul(c)) { j.lastHaul = tick; break; } }
  if (tick % 200 === 0) for (const { j } of jobList().sort((a, b) => a.j.id - b.j.id)) {   /* last resort only: nobody has been able to carry for a long time (everyone away or hurt) */
    if (tick - (j.lastHaul || j.made || 0) < 3600 || S.sv.some((q) => q.haul && q.haul.id === j.id)) continue;
    const r = Object.keys(j.need).find((k) => (j.need[k] || 0) - (j.got[k] || 0) - (j.inb[k] || 0) > 0 && (S[k] || 0) >= 1); if (!r) continue;
    S[r] -= 1; j.got[r] = (j.got[r] || 0) + 1; if (jobReady(j) && !j.readyMsg) { j.readyMsg = true; const x = jobById(j.id); if (x) say(`${jobName(x)}: all materials are in, building now.`, true); } break; }
  for (const st of [...S.sites]) {
    if (!jobReady(st)) continue; if (--st.cons > 0) continue;
    S.sites.splice(S.sites.indexOf(st), 1); const { cons, dur, need, got, inb, id, hammer, readyMsg, ...nb } = st; nb.staff = null; const d = DEFS[nb.type];
    world.buildings.push(nb); Wd.bump(world); pushUnitsOut(nb); autoStaff(); S.builtCount++; renownGain(1, 'Construction');
    if (d.fam === 'water' && S.stage === 0) { S.stage = 1; renownGain(5, 'Water secured'); questFlash(); firstGift('water'); hvStartCheck(); }   /* 3D.295 */
    celebrate(nb, d); campBuilt(nb); rpStarter(); ui(); saveGame();
  }
  for (const b of world.buildings) {
    const u = b.upg; if (!u || !jobReady(u) || b.burnt) continue; if (--u.cons > 0) continue;
    const d0 = DEFS[b.type], n = DEFS[u.to]; b.upg = null;
    if (u.place || n.w * n.h !== b.w * b.h) {   /* 3D.41 */
      /* B59 (long test, 13 Dec): when its spot was taken, the building took the new type but kept its old size, and a load gave it the new size on top of its neighbour (the Workshop over the Kennel). Now it grows into another free spot that covers its old one, or waits. */
      const opTop = (x, y, d) => opIn(x, y, d.w, d.h);   /* it never grows over an Outpost */
      let sp = u.place && Wd.placementCheck(world, u.place.x, u.place.y, Wd.rotDef(n, u.place.rot), b).ok && !opTop(u.place.x, u.place.y, Wd.rotDef(n, u.place.rot)) ? u.place : null, moved = false;
      if (!sp) for (let rot = 0; rot < 4 && !sp; rot++) { const rd = Wd.rotDef(n, rot); for (let y = b.y - rd.h + 1; y <= b.y + b.h - 1 && !sp; y++) for (let x = b.x - rd.w + 1; x <= b.x + b.w - 1 && !sp; x++) if (Wd.placementCheck(world, x, y, rd, b).ok && !opTop(x, y, rd)) { sp = { x, y, rot }; moved = true; } }
      if (!sp) { b.upg = u; u.cons = 250; u.blockedT = (u.blockedT || 0) + 1; if (u.blockedT % 24 === 1) say(`Something was built where the ${n.name} was meant to grow, and there is no room beside the ${d0.name}: clear a spot next to it and it will finish.`, true); continue; }
      const pd = Wd.rotDef(n, sp.rot); Object.assign(b, { x: sp.x, y: sp.y, rot: sp.rot | 0, w: pd.w, h: pd.h }); pushUnitsOut(b); if (moved) say(`Something was built where the ${n.name} was meant to grow: it grew into the free spot beside it.`, true); }
    b.type = u.to; b.q = n.q; b.a = n.a; if (b.max) { b.max = bMax(b); b.hp = b.max; } Wd.bump(world);
    renownGain(2 + n.tier, n.name); autoStaff(); celebrate(b, n, d0);
    if (n.role === 'hq') { say(`The camp is now a ${n.name}! Tier ${n.tier} buildings unlocked.`, true); showEventPopup({ stage: { scene: 'party', head: n.name + '!', icon: n.tier >= 3 ? '🏰' : '🏡', badge: 'Tier ' + n.tier, here: true }, title: '🏗 ' + n.name.toUpperCase() + ' COMPLETE', text: `Your base grew into a ${n.name}. ${n.tier === 2 ? 'Timber buildings are open: Cabins, Rain Collectors, Fenced Farms, Storehouses, the Workshop, the Lumber Camp and the Quarry.' : 'The stone tier is open: Stone Houses, the Stone Well, Irrigated Farms, the Mess Hall, the Hospital, Barracks and Stone Walls.'}` }); }
    ui(); saveGame();
  }
}
function celebrate(b, d, from) {
  if (b && (b.type === 'radio' || b.type === 'tradepost') && civicNew(b)) oweIn('banner', ['civic', b.type === 'radio' ? 'The Radio Tower is finished: the Haven can be heard for miles.' : 'The Trading Post is open: traders come to the Haven now.'], 600);   /* 3D.104 civic projects raise a Banner */   /* the "it's done!" moment: confetti, a banner, a line on what it does */
  SFX('reward'); banner((from ? '⬆ ' : '🏠 ') + d.name.toUpperCase() + ' COMPLETE'); doneFx.push({ b, f: 0, label: from ? d.name.toUpperCase() + '!' : 'DONE!' });
  (window.ZH_BURSTS ||= []).push({ x: b.x + b.w / 2, y: b.y + b.h / 2, t: performance.now() });
  const what = BDESC[d.key] || BDESC[d.like] || ''; if (what) screenToast(d.name + ': ' + what.split('.')[0]);
  logEvent(from ? `${from.name} upgraded to ${d.name}.` : `${d.name} built.`, 'important');
  barkSomeone(from ? 'upgraded' : 'built', { b: d.name }, { pri: 2 }, { x: b.x + b.w / 2, y: b.y + b.h / 2 });
}
const doneFx = [];
function drawSites() {   /* progress pill + time left over each site, a bouncing hammer, and a burst when one finishes */
  const u = hudU(), tw = TWs();
  for (const { j: st, b: bb } of jobList()) { const u = Math.min(hudU(), signZ() * .82);   /* smaller as you zoom in, like the other signs over buildings */   /* V3D.23: sites and upgrades; "need" text until every material is in */
    const c = project(bb.x + bb.w / 2, bb.y + bb.h / 2), top = c.y - (1.1 + .25 * Math.max(bb.w, bb.h)) * tw * .55, ready = jobReady(st), mi = jobMiss(st);
    const tot = Object.values(st.need).reduce((a, v) => a + v, 0) || 1, gotN = Object.entries(st.need).reduce((a, [k, v]) => a + Math.min(v, st.got[k] || 0), 0);
    const k = ready ? 1 - st.cons / st.dur : gotN / tot;
    const o = { hp: k, max: 1 }; o._ghost = k; hpPill(o, c.x + 4 * u, top, { u, col: ready ? '#f2b84a' : '#c9a36a', w: 46 });
    const secs = Math.ceil(st.cons / 60 / simSpeedNow()), txt = !ready ? 'need ' + costShort(mi) : secs >= 60 ? Math.floor(secs / 60) + 'm ' + String(secs % 60).padStart(2, '0') + 's' : secs + 's';
    hudText((st.to ? '⬆ ' : '') + txt, c.x + 4 * u, top - 4 * u, `600 ${Math.round(12 * u)}px Fredoka, Nunito, sans-serif`, ready ? '#fff8ec' : '#ffe0b0', '#5a3f31', 3.2 * u);
    if (ready) { const hb = Math.abs(Math.sin(tick / 9)) * 5 * u; ctx.save(); ctx.font = `${Math.round(17 * u)}px sans-serif`; ctx.textAlign = 'center'; ctx.translate(c.x - 24 * u, top + 6 * u - hb); ctx.rotate(-.6 + Math.abs(Math.sin(tick / 9)) * .9); ctx.fillText('🔨', 0, 0); ctx.restore(); }
  }
  for (let i = doneFx.length - 1; i >= 0; i--) {
    const e = doneFx[i], t = e.f++ / 60; if (t > 1.6) { doneFx.splice(i, 1); continue; }
    const c = project(e.b.x + e.b.w / 2, e.b.y + e.b.h / 2); ctx.save();
    for (let j = 0; j < 16; j++) { const a = j / 16 * 6.283, r = (10 + 60 * Math.min(1, t * 1.8)) * u; ctx.globalAlpha = Math.max(0, 1 - t / 1.5); ctx.fillStyle = ['#ffd45c', '#fff6c2', '#9be2ff', '#ffb0d0'][j % 4]; hudStar(c.x + Math.cos(a) * r, c.y - 30 * u + Math.sin(a) * r * .55 - t * 20 * u, 5 * u, t * 4); ctx.fill(); }
    ctx.globalAlpha = Math.min(1, (1.6 - t) * 2); hudText(e.label || 'DONE!', c.x, c.y - 60 * u - t * 10 * u, `${Math.round(24 * u * (t < .15 ? .6 + t * 2.7 : 1))}px 'Lilita One', Fredoka, sans-serif`, '#ffd45c', '#5a3f31', 6 * u); ctx.restore();
  }
}
function entranceArrow(pv) {   /* V3D.12: a bouncing arrow on the ground at the door, pointing out of the entrance */
  const dp = Wd.doorPoint(pv), ap = Wd.approachPoint(pv); let dx = ap.x - dp.x, dy = ap.y - dp.y; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
  const bob = .12 + .12 * Math.sin(tick / 7), x0 = dp.x + dx * (.15 + bob), y0 = dp.y + dy * (.15 + bob), x1 = x0 + dx * 1.05, y1 = y0 + dy * 1.05;
  const P = (x, y) => project(x, y), a = P(x0, y0), b = P(x1, y1), ang = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y), u = hudU(), w = 7 * u, hw = 15 * u, hl = Math.min(len * .55, 20 * u);
  ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang); ctx.scale(1, .82);
  ctx.beginPath(); ctx.moveTo(0, -w); ctx.lineTo(len - hl, -w); ctx.lineTo(len - hl, -hw); ctx.lineTo(len, 0); ctx.lineTo(len - hl, hw); ctx.lineTo(len - hl, w); ctx.lineTo(0, w); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 4 * u; ctx.strokeStyle = '#5a3f31'; ctx.stroke(); ctx.fillStyle = pv.ok ? '#ffe07a' : '#ff9b8a'; ctx.fill(); ctx.restore();
}
const simSpeedNow = () => Math.max(1, simSpeed || 1);
let demoPick = null;
let tileConfirm = null;   /* V2.38: removing a wall or road takes a second tap on the same tile (it was instant: easy to do by accident) */
function confirmTile(kind, x, y, msg) { const k = kind + x + ',' + y, now = performance.now(); if (tileConfirm && tileConfirm.k === k && now - tileConfirm.t < 4000) { tileConfirm = null; return true; } tileConfirm = { k, x, y, t: now }; demoSay(msg); return false; }
function demoSay(t) { say(t); if (sel && sel.kind === 'demolish') $('confirmName').textContent = t; }   /* 24 Dec: the message line lies under the Demolish bar, so "Tap Camp again" was never seen: the bar says it too */
function drawTileConfirm() { if (!tileConfirm || performance.now() - tileConfirm.t > 4000) return; diamond(tileConfirm.x, tileConfirm.y, 'rgba(226,91,85,.55)', '#ffb0a8'); }
function tryDemolish(px, py, x, y) {   /* V2.33: one Demolish tool for buildings, roads and walls (buildings need a second tap to confirm) */
  { const st = (S.sites || []).find((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h); if (st) { if (!confirmTile('s', x, y, `Tap the ${DEFS[st.type].name} site again to cancel it (delivered materials come back).`)) return; for (const [k, v] of Object.entries(st.got || {})) S[k] = (S[k] || 0) + v; S.sites.splice(S.sites.indexOf(st), 1); world.sites = S.sites; Wd.bump(world); say('Site canceled.'); saveGame(); ui(); return; } }   /* V3D.23 */
  const b = hitBuilding(px, py) || Wd.buildingAt(world, x, y);
  if (b && LES && LES.b === 'demo' && DEFS[b.type].role === 'hq' && demoPick === b) { say('Not the camp. We need somewhere to sleep.'); return; }   /* 23 Dec: the lesson never takes the camp down */
  if (b) { if (demoPick === b) { demoPick = null; selected = null; if (DEFS[b.type].role === 'hq' && !LES) { endBuildMode(true); demoAsk(b); return; } demolish(b); startTool({ kind: 'demolish' }); return; } demoPick = b; selected = { kind: 'building', ref: b }; demoSay(`Tap ${DEFS[b.type].name} again to demolish it (+${Math.floor(DEFS[b.type].mat * .5)} scrap).`); return; }
  demoPick = null; selected = null;
  if (edgeOn()) { const t = unproject(px, py), e = edgeNear(t.x, t.y), ex = e.d < .3 && world.edges.get(Wd.ekey(e.s, e.x, e.y)); if (ex) { const wd = Wd.WALL_DEFS[ex.type]; if (!confirmTile('e' + e.s, e.x, e.y, `Tap the ${wd.name} again to remove it (half the cost back).${opAt(e.s, e.x, e.y) ? ' The Outpost on it comes down too.' : ''}`)) return; world.edges.delete(Wd.ekey(e.s, e.x, e.y)); Wd.bump(world); refundCost(bCost(wd), .5); say(wd.name + ' removed.'); opTidy(); checkPerimeter(); saveGame(); ui(); return; } }   /* 3D.359 a wall on a line */
  { const gp = postAt(x, y); if (gp) { if (!confirmTile('p', x, y, gp.op ? 'Tap the Outpost again to remove it (half the cost back).' : 'Tap the guard post again to remove it (+1 part).')) return; removePost(gp); say(gp.op ? 'Outpost removed.' : 'Guard post removed.'); ui(); return; } }
  { const tp = trapAt(x, y); if (tp) { if (!confirmTile('t', x, y, `Tap the ${TRAP_DEFS[tp.type].name} again to remove it (half the cost back).`)) return; trapMap().delete(x + ',' + y); refundCost(bCost(TRAP_DEFS[tp.type]), .5); Wd.bump(world); say(TRAP_DEFS[tp.type].name + ' removed.'); saveGame(); ui(); return; } }
  const wl = Wd.wallAt(world, x, y); if (wl) { if (!confirmTile('w', x, y, `Tap the ${Wd.WALL_DEFS[wl.type].name} again to remove it (half the cost back).`)) return; world.walls.delete(Wd.key(x, y)); Wd.bump(world); refundCost(bCost(Wd.WALL_DEFS[wl.type]), .5); say(Wd.WALL_DEFS[wl.type].name + ' removed.'); checkPerimeter(); saveGame(); ui(); return; }
  if (Wd.isRoad(world, x, y)) { if (!confirmTile('r', x, y, 'Tap the road again to remove it.')) return; world.roads.delete(Wd.key(x, y)); Wd.bump(world); say('Road removed.'); saveGame(); ui(); return; }
  demoSay('Nothing to demolish there.');
}
/* a road is drawn with one finger (owner, 25 Dec: "would the player be adding the road like in dungeon village?"): along the longer way first, then round one
   corner. The tiles show while the finger is down and are laid, and paid for, when it lifts. A tap still lays one tile, or takes one up. */
let roadDraft = null;   /* { L: the tiles, [x, y] each; ok: how many of them get laid } */
const roadTool = () => !!(sel && sel.kind === 'road');
const roadTaken = (x, y) => !!Wd.buildingAt(world, x, y) || (S.sites || []).some((q) => x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);   /* a building, or one still being built */
const roadFree = (x, y) => Wd.inTown(x, y) && !roadTaken(x, y) && !Wd.isRoad(world, x, y);
function roadDraftAt(a, b) {
  const L = [[a.x, a.y]], wide = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y); let { x, y } = a;
  for (const k of wide ? ['x', 'y'] : ['y', 'x']) while ((k === 'x' ? x : y) !== b[k]) { if (k === 'x') x += Math.sign(b.x - x); else y += Math.sign(b.y - y); L.push([x, y]); }
  const lay = L.filter(([u, v]) => roadFree(u, v)).slice(0, Math.max(0, Math.floor(S.mat / Wd.ROAD_COST))); roadDraft = { L: lay, short: lay.length < L.filter(([u, v]) => roadFree(u, v)).length };
  if (roadDraft.short) say('Not enough scrap.');
}
function roadDraftLay() {
  const d = roadDraft; roadDraft = null; if (!d) return; d.L = d.L.filter(([x, y]) => roadFree(x, y)).slice(0, Math.max(0, Math.floor(S.mat / Wd.ROAD_COST)));   /* the town spends scrap while the finger is down */ if (!d.L.length) return; for (const [x, y] of d.L) world.roads.add(Wd.key(x, y));
  S.mat -= d.L.length * Wd.ROAD_COST; Wd.bump(world); SFX('build'); saveGame(); ui(); roadLast = d.L; roadBar();
}
/* the bar's second button: Undo right after drawing; else the road that was offered and put off (owner, 25 Dec: "if the player say no for now. How will the player do it if
   they want to do it after?"), with its price. It brings the same question back; grey while the town can't pay */
function roadBar() {
  const b = $('yesBuild'), up = !roadLast && roadOpen(), pay = !up || canPay(roadPrice()); b.style.display = roadLast || up ? '' : 'none'; b.disabled = !pay; b.style.opacity = pay ? 1 : .45;
  b.textContent = roadLast ? 'Undo' : up ? `${(S.roadLv || 1) === 1 ? 'Gravel' : 'Concrete'} · ${costShort(roadPrice()).trim()}` : 'Build';
}
function roadAskNow() { if (!roadOpen() || !canPay(roadPrice())) return; if (fightNear()) { say('Not during a fight.'); return; } endBuildMode(true); if (!S.sc || !S.sc.ask && !S.sc.cur) slAsk('road' + ((S.roadLv || 1) + 1)); else say('Someone is asking you something first.'); }
let roadLast = null;   /* the last piece drawn: Undo takes it up again and gives the scrap back */
function roadUndo() {
  let n = 0; for (const [x, y] of roadLast || []) if (world.roads.delete(Wd.key(x, y))) n++; roadLast = null; roadBar(); if (!n) return;
  S.mat += n * Wd.ROAD_COST; Wd.bump(world); saveGame(); ui();
}
function drawRoadDraft() { if (roadDraft) for (const [x, y] of roadDraft.L) diamond(x, y, 'rgba(200,232,92,.45)', '#c8e85c'); }
function tryRoad(x, y) {
  if (!Wd.inTown(x, y)) { say('Roads only inside the build zone.'); return; }
  if (roadTaken(x, y) && !Wd.isRoad(world, x, y)) { say('A building is in the way.'); return; }
  if (Wd.isRoad(world, x, y)) { if (!confirmTile('r', x, y, 'Tap the road again to remove it.')) return; world.roads.delete(Wd.key(x, y)); Wd.bump(world); say('Road removed.'); ui(); return; }
  if (S.mat < Wd.ROAD_COST) { say('Not enough scrap.'); return; }
  S.mat -= Wd.ROAD_COST; world.roads.add(Wd.key(x, y)); Wd.bump(world); ui();
}
function tryWall(x, y, type) {
  if (type === 'spk') { say('Spikes go on a wall that stands.'); return; }
  const wd = Wd.WALL_DEFS[type];
  if (!Wd.inWallZone(x, y)) { say('Walls go around the town, inside the glowing area.'); return; }
  if (Wd.buildingAt(world, x, y)) { say('A building is in the way.'); return; }
  if (postAt(x, y)) { say('A guard post is in the way.'); return; }
  { const bl = world.buildings.find((b) => { const t = Wd.approachTile(b); return t.x === x && t.y === y; }); if (bl && type !== 'gate') { if (!Wd.wallAt(world, x, y) && canPay(bCost(Wd.WALL_DEFS.gate))) { say(`The ${DEFS[bl.type].name}'s doorway: a Gate goes there instead.`); tryWall(x, y, 'gate'); return; } say(`That's the ${DEFS[bl.type].name}'s doorway: keep it clear (a gate is fine).`); return; } }   /* 3D.169: a wall on a doorway left a gap nobody saw */   /* 3D.115 entrances matter */
  const ex = Wd.wallAt(world, x, y), k = Wd.key(x, y);
  if (ex && ex.type === type) { if (!confirmTile('w', x, y, `Tap the ${wd.name} again to remove it.`)) return; world.walls.delete(k); Wd.bump(world); refundCost(bCost(wd), .5); say(wd.name + ' removed.'); saveGame(); ui(); return; }
  if (ex && wd.lvl && (Wd.WALL_DEFS[ex.type].lvl || 0) && wd.lvl > Wd.WALL_DEFS[ex.type].lvl) {   /* 3D.103 wall tiers: building a stronger wall on a weaker one upgrades it in place (half of the old one's cost back) */
    if ((wd.tier || 1) > hqTier()) { say(wd.name + ' needs the ' + hqName(wd.tier) + '.'); return; } if (!canPay(bCost(wd))) { say('Not enough: need ' + missText(bCost(wd)) + '.'); return; }
    payCost(bCost(wd)); refundCost(bCost(Wd.WALL_DEFS[ex.type]), .5); const old = Wd.WALL_DEFS[ex.type].name; ex.type = type; ex.broken = false; ex.max = Math.round(wd.hp * (researched('walls') ? 1.3 : 1)); ex.hp = ex.max; Wd.bump(world); checkPerimeter(); say(old + ' upgraded to ' + wd.name + '.'); saveGame(); ui(); return; }
  if (ex && type === 'gate' && ex.type !== 'gate') {   /* 3D.169 round 2 (Rusher: 12 died behind a sealed fence with no gate): a Gate swaps into any wall section */
    if (!canPay(bCost(wd))) { say('Not enough: need ' + missText(bCost(wd)) + '.'); return; } payCost(bCost(wd)); refundCost(bCost(Wd.WALL_DEFS[ex.type]), .5); const old = Wd.WALL_DEFS[ex.type].name; ex.type = 'gate'; ex.broken = false; ex.max = Math.round(wd.hp * (researched('walls') ? 1.3 : 1)); ex.hp = ex.max; Wd.bump(world); checkPerimeter(); say(old + ' swapped for a Gate.'); saveGame(); ui(); return; }
  if (ex) { say('Remove the ' + Wd.WALL_DEFS[ex.type].name + ' first.'); return; }
  if (wd.rank > S.rank) { say(wd.name + ' needs Haven level ' + lvlOfRank(wd.rank) + '.'); return; } if ((wd.tier || 1) > hqTier()) { say(wd.name + ' needs the ' + hqName(wd.tier) + '.'); return; }
  if (Wd.isRoad(world, x, y) && type !== 'gate') { say('Use a Gate to close a road.'); return; }
  if ([...S.sv, ...S.z].some((u) => u.hp > 0 && Math.floor(u.w.x) === x && Math.floor(u.w.y) === y)) { say('Someone is standing there.'); return; }
  if (!canPay(bCost(wd))) { say('Not enough: need ' + missText(bCost(wd)) + '.'); return; }
  payCost(bCost(wd)); const whp = Math.round(wd.hp * (researched('walls') ? 1.3 : 1)); world.walls.set(k, { x, y, type, hp: whp, max: whp }); S.wallMine = 1; Wd.bump(world); checkPerimeter(); saveGame(); ui();
}
function checkPerimeter() {
  const p = Wd.perimeter(world); if (world.edges && [...world.edges.values()].some((e) => e.open)) return p;   /* a pushed gate has its own alert; it is not a hole in the wall */ if (p.sealed && !S.sealed) { note('important', '🛡 PERIMETER SEALED', { log: 'The perimeter is sealed. Zombies must break through.' }); }
  if (!p.sealed && S.sealed) { note('important', '⚠ PERIMETER OPEN', { log: p.ring ? `The wall closes, but only ${p.inside} of ${p.total} buildings are inside it.` : 'The perimeter is open: zombies can walk in through a gap.' }); }
  const shut = !LES && !!shutIn(); if (shut && !S.shutIn) note('important', hasGate() ? '🚪 A YARD HAS NO GATE' : '🚪 YOUR WALL HAS NO GATE', { log: 'A closed wall has no gate: the people inside can\'t get out. Swap a piece of it for a Gate.' });
  S.shutIn = shut; S.sealed = p.sealed; return p;
}
/* Whole-game review, 24 Dec: Fix on the wall gaps closed the last one with fence and said "Wall ring closed", in a town with no gate, so nobody
   could get in or out. shutIn(): null, or the pieces a Gate can take the place of when buildings stand behind a closed wall with no way to the
   edge of the map. It asks about every building, not Wd.perimeter's "sealed" (audit: a wall round 9 of 15 buildings shut people in as well). */
let SHUT = null;
function shutIn() {
  if (SHUT && SHUT.w === world && SHUT.ver === world.ver) return SHUT.v; const keep = (v) => { SHUT = { w: world, ver: world.ver, v }; return v; };
  if (!allWalls().length) return keep(null);
  const flood = (q) => { const seen = new Set(q.map((c) => Wd.key(c.x, c.y))); for (let i = 0; i < q.length; i++) { const c = q[i];
      for (const [x, y] of [[c.x + 1, c.y], [c.x - 1, c.y], [c.x, c.y + 1], [c.x, c.y - 1]]) { const k = Wd.key(x, y); if (Wd.inMap(x, y) && !seen.has(k) && Wd.walkable(world, x, y) && Wd.stepOk(world, c.x, c.y, x, y)) { seen.add(k); q.push({ x, y }); } } } return seen; };
  const rim = []; for (let x = 0; x < COLS; x++) for (const y of [0, ROWS - 1]) if (Wd.walkable(world, x, y)) rim.push({ x, y }); for (let y = 1; y < ROWS - 1; y++) for (const x of [0, COLS - 1]) if (Wd.walkable(world, x, y)) rim.push({ x, y });
  const out = flood(rim), doors = []; for (const b of world.buildings) { if (!DEFS[b.type]) continue; const t = Wd.approachTile(b); if (Wd.walkable(world, t.x, t.y) && !out.has(Wd.key(t.x, t.y))) doors.push({ x: t.x, y: t.y }); }
  if (!doors.length) return keep(null);
  const mx = doors.reduce((a, d) => a + d.x, 0) / doors.length, my = doors.reduce((a, d) => a + d.y, 0) / doors.length, inn = flood(doors.slice()), L = [];
  if (world.edges) for (const e of world.edges.values()) { if (e.broken || e.type === 'gate') continue; const [a, b] = Wd.edgeTiles(e), ka = Wd.key(a.x, a.y), kb = Wd.key(b.x, b.y); if (!(inn.has(ka) && out.has(kb)) && !(inn.has(kb) && out.has(ka))) continue;
    if (edgeWhy(e, 'gate')) continue; const m = Wd.edgeMid(e), n = inn.has(ka) ? a : b; L.push({ x: n.x, y: n.y, label: 'gate', edge: { s: e.s, x: e.x, y: e.y }, d: Math.hypot(m.x - mx, m.y - my) - (Wd.isRoad(world, a.x, a.y) || Wd.isRoad(world, b.x, b.y) ? 50 : 0) }); }
  if (!L.length && !(world.walls.size && Wd.perimeter(world).ring)) return keep(null);   /* shut off by something other than a wall: a Gate would not help */
  return keep(L.sort((a, b) => a.d - b.d));   /* a road first, then the nearest to the buildings inside */
}
function showNoGate() {   /* the Gate tool, with the best piece for it glowing; any other piece works too */
  const L = shutIn(); if (!L) { say('Your wall has a gate: people can get in and out.'); return; }
  startTool({ kind: 'wall', wtype: 'gate' }); objMarks = { spots: L.slice(0, 1), gaps: 1, gate: true, until: Infinity, t: performance.now() }; if (L.length) { const p = gapAt(L[0]); centerOn(p.x, p.y); } if (edgeOn()) edgePlanBar();
  say(`${hasGate() ? 'One of your yards' : 'Your wall'} has no gate, so the people inside can't get out. Tap ${L.length ? 'the glowing piece, or any other,' : 'a piece of the wall'}${edgeOn() ? ' then Confirm.' : '.'}`, true);
}
/* ---------------- 3D.76 traps (3D.100: anywhere open, not only outside the wall ring), they wear out and are re-armed with scrap (a choice made before the night) ---------------- */
const TRAP_DEFS = {
  spikes: { name: 'Spike Strip', rank: 1, lvl: 2, mat: 2, wood: 2, rearm: { mat: 2 }, ch: 5, dmg: 15, icon: '🔺', tip: 'hurts zombies that step on it', desc: '15 damage and a stumble; blunt after 5 hits (re-arm: 2 scrap). Pointy end up.' },
  wire:   { name: 'Barbed Wire', rank: 1, lvl: 3, mat: 3, wood: 1, rearm: { mat: 2 }, ch: 12, icon: '〰', tip: 'slows zombies down', desc: 'Zombies cross at half speed; torn after 12 crossings (re-arm: 2 scrap). Nobody likes a hug from this.' },
  trench: { name: 'Fire Trench', rank: 3, mat: 3, wood: 2, fuel: 1, rearm: { fuel: 1 }, ch: 6, dmg: 22, icon: '🔥', desc: 'Sets a crossing zombie alight for 22 damage; burns out after 6 (re-arm: 1 fuel). A barbecue nobody asked for.' },   /* 3D.104 */
  mine:   { name: 'Land Mine', rank: 3, mat: 6, fuel: 1, rearm: { mat: 6, fuel: 1 }, ch: 1, dmg: 70, icon: '💥', desc: '70 damage to every zombie within 1.5 tiles, once (re-arm: 6 scrap, 1 fuel). Do not step here. Ever.' },   /* 3D.104 explosives */
  lure:   { name: 'Noise Lure',  rank: 3, mat: 4, wood: 1, rearm: { mat: 3 }, ch: 1, pull: 3, reach: 12, hold: 1500, icon: '🔔', desc: 'When a boss attacks it rattles and pulls up to 3 of the horde aside; the boss ignores it. One use (re-arm: 3 scrap). Cans, a bell and terrible manners.' },
  /* defences for a Camp (owner, 24 Dec: "we should add some for lower level. The first boss night was tough"): before, levels 1 to 3 had only the Wood Fence, the Gate and two Guard Posts */
  decoy:  { name: 'Scarecrow', rank: 1, lvl: 1, mat: 2, wood: 2, rearm: { mat: 1, wood: 1 }, ch: 60, reach: 4.5, crowd: 6, icon: '🎃', tip: 'up to 6 zombies stop to maul it', desc: 'Up to 6 zombies stop to maul it instead of you; in rags after 60 blows (re-dress: 1 scrap, 1 wood). The bravest one in town.' },
  log:    { name: 'Swinging Log', rank: 1, lvl: 3, mat: 2, wood: 4, rearm: { wood: 1 }, ch: 3, dmg: 30, r: 1.5, need: 3, icon: '🪵', tip: 'knocks down 3 or more zombies at once', desc: 'Swings when 3 or more bunch up: 30 damage and flat on their backs. 3 swings (re-set: 1 wood). Timber!' },
};
const trapMap = () => world.traps || (world.traps = new Map());
const trapAt = (x, y) => trapMap().get(x + ',' + y) || null;
const trapMax = () => 4 + 2 * (S.rank || 1);
const trapOpen = (td) => (td.lvl ? (S.lvl || 1) >= td.lvl || S.rank >= 2 : S.rank >= td.rank), trapLvl = (td) => td.lvl || lvlOfRank(td.rank);
const trapsSpent = () => [...trapMap().values()].filter((t) => t.ch <= 0);
const trapOkTile = (x, y) => Wd.inMap(x, y) && x > 0 && y > 0 && x < Wd.COLS - 1 && y < Wd.ROWS - 1 && !Wd.buildingAt(world, x, y) && !Wd.wallAt(world, x, y) && !isTreeSpot(x, y);   /* 3D.100 owner: traps go anywhere open, inside the walls too */
function tryTrap(x, y, type) {
  const td = TRAP_DEFS[type]; if (!td) return { ok: false, why: 'type' };
  const ex = trapAt(x, y), k = x + ',' + y;
  if (ex && ex.type === type && ex.ch <= 0) { if (!canPay(td.rearm)) { say('Not enough: need ' + missText(td.rearm) + ' to re-arm.'); return { ok: false, why: 'cost' }; } payCost(td.rearm); ex.ch = td.ch; say(td.name + ' re-armed.'); Wd.bump(world); saveGame(); ui(); return { ok: true, why: 'rearm' }; }
  if (ex && ex.type === type) { if (!confirmTile('t', x, y, `Tap the ${td.name} again to remove it.`)) return { ok: false, why: 'confirm' }; trapMap().delete(k); refundCost(bCost(td), .5); Wd.bump(world); say(td.name + ' removed.'); saveGame(); ui(); return { ok: true, why: 'removed' }; }
  if (ex) { say('A ' + TRAP_DEFS[ex.type].name + ' is already there.'); return { ok: false, why: 'taken' }; }
  if (!trapOkTile(x, y)) { say('Something is in the way.'); return { ok: false, why: 'tile' }; }
  if (!trapOpen(td)) { say(td.name + ' needs Haven level ' + trapLvl(td) + '.'); return { ok: false, why: 'rank' }; }
  if (trapMap().size >= trapMax()) { say(`Room for ${trapMax()} traps at this rank.`); return { ok: false, why: 'max' }; }
  if (!canPay(bCost(td))) { say('Not enough: need ' + missText(bCost(td)) + '.'); return { ok: false, why: 'cost' }; }
  payCost(bCost(td)); trapMap().set(k, { x, y, type, ch: td.ch }); deed(type); Wd.bump(world); saveGame(); ui(); return { ok: true, why: 'placed' };
}
function rearmAll() {   /* re-arm every spent trap the stock pays for */
  let n = 0; for (const t of trapsSpent()) { const c = TRAP_DEFS[t.type].rearm; if (!canPay(c)) continue; payCost(c); t.ch = TRAP_DEFS[t.type].ch; n++; }
  if (n) { Wd.bump(world); saveGame(); } return n;
}
const rearmCost = () => trapsSpent().reduce((a, t) => { for (const [k, v] of Object.entries(TRAP_DEFS[t.type].rearm)) a[k] = (a[k] || 0) + v; return a; }, {});
function rearmTap() {   /* the Build menu's Re-arm button */
  const n = rearmAll(), left = trapsSpent().length, need = left ? missText(rearmCost()) : '';
  say((n ? `Re-armed ${n} trap${n > 1 ? 's' : ''}.` : 'Not enough to re-arm.') + (left ? ` ${left} left: need ${need}.` : '')); showBuild();
}
/* 3D.104 EXPLOSIVES (approved: limited stock). Pipe bombs and molotovs are made at the Ammo Bench and Fuel Still (a Mechanic, one a day each
   while there is room), grenades come from traders and military loot. Fighters throw one on their own at a tight crowd (4+) or a boss,
   never where a survivor would be caught in the blast. Stock is capped low. */
const EX_DEFS = { pipebomb: { name: 'Pipe Bomb', icon: '💣', dmg: 60, r: 1.6, price: 9, desc: '60 damage in a 1.6-tile blast' }, molotov: { name: 'Molotov', icon: '🍾', dmg: 26, r: 1.4, burn: true, price: 6, desc: '26 damage and sets the crowd alight' }, grenade: { name: 'Grenade', icon: '🧨', dmg: 75, r: 1.9, price: 14, desc: '75 damage in a 1.9-tile blast' } };
const exCap = () => 3 + storeTiers();
function exAdd(id, n) { S.ex = S.ex || {}; const room = Math.max(0, exCap() - (S.ex[id] || 0)), g = Math.min(n, room); S.ex[id] = (S.ex[id] || 0) + g; return g; }
function boom(at, dmg, r, burn) {   /* an explosion: hurts every zombie and raider in reach */
  let n = 0; for (const z of S.z) { if (z.hp <= 0 || z.zoo || z.ab) continue; const d = dist(z.w, at); if (d > r) continue; const big = z.type === 'boss' || z.type === 'alpha', k = Math.round(dmg * (d < r * .5 ? 1 : .6) * (big ? .5 : 1)); if (big) z.stunT = tick + 120; z.hp -= k; z.hitT = 12;   /* 3D.110 as approved: bosses take half and are stunned 2 s */ if (burn) z.burnT = 180; n++; zNum(z, null, k, '', '#ffb060', 50); if (z.hp <= 0) { S.kills++; if (z.human) raiderDown(z); } }
  if (ftkLive() && dist(S.ftk.w, at) <= r) { const T = S.ftk, k = Math.round(dmg); T.hp -= k; T.hitT = 12; n++; zNum(T, null, k, '', '#ffb060', 50); }   /* the raiders' truck; those sitting in it are safe while it holds */
  (window.ZH_BOOMS ||= []).push({ x: at.x, y: at.y, r, burn: !!burn, t: performance.now() }); SFX(burn ? 'molotov' : 'blast', at); return n;
}
function exTick() {   /* every half second: should a fighter throw something? */
  if (S.exAuto === false || !S.ex || tkOn()) return;   /* the stick: the Bomb button is yours */ if ((S.exCD || 0) > tick) return; const have = ['grenade', 'pipebomb', 'molotov'].filter((k) => (S.ex[k] || 0) > 0); if (!have.length) return;
  for (const q of S.sv) { if (q.hp <= 0 || !isFighter(q) || !q.target || q.target.hp <= 0 || ['away', 'down', 'hospital'].includes(q.mode)) continue; const t = q.target; if (dist(q.w, t.w) > 6) continue;
    const crowd = S.z.filter((z) => !z.ab && z.hp > 0 && !z.zoo && dist(z.w, t.w) < 1.6), boss = t.type === 'boss'; if (crowd.length < 4 && !boss) continue;
    const at = { x: crowd.reduce((a, z) => a + z.w.x, 0) / crowd.length, y: crowd.reduce((a, z) => a + z.w.y, 0) / crowd.length }, id = boss ? (have.includes('grenade') ? 'grenade' : have.includes('pipebomb') ? 'pipebomb' : have[0]) : have[have.length - 1], E = EX_DEFS[id];
    if (S.sv.some((o) => o.hp > 0 && o.mode !== 'away' && !insideBuilding(o) && dist(o.w, at) < E.r + .3)) continue;   /* never on our own people */
    S.ex[id]--; S.exCD = tick + 240; const n = boom(at, E.dmg, E.r, E.burn); bark(q, 'kill', {}, { pri: 2, line: id === 'molotov' ? 'Light them up!' : 'Fire in the hole!', style: 'shout' }); note('routine', `${E.icon} ${q.name} threw a ${E.name}: ${n} hit.`); return; }
}
function exDaily() {   /* the workshops make a little each day */
  if (bOf('ammobench').some((b) => isWorking(b)) && S.mat >= Math.max(20, ammoFloor() + 4) && S.fuel >= 1 && exAdd('pipebomb', 1)) { S.mat -= 4; S.fuel -= 1; }
  if (bOf('fuelstill').some((b) => isWorking(b)) && (S.cloth || 0) >= 1 && S.fuel >= 2 && exAdd('molotov', 1)) { S.cloth -= 1; S.fuel -= 1; }
}
/* 3D.104 KENNEL and DOGS (approved). A Kennel keeps two dogs; while there is room a stray turns up every few days. A dog that follows someone works
   by its owner's job: a guard dog (Guard, Police) bites zombies next to its owner, a digger (Scavenger, Farmer) finds scrap or food more often,
   a companion (everyone else) keeps its owner happy, and a dog that goes on an expedition scouts ahead (a safer trip). */
const dogRole = (s) => (['Guard', 'Police Officer'].includes(s.job) ? 'guard' : ['Scavenger', 'Farmer'].includes(s.job) ? 'digger' : 'companion');
const dogsOwned = () => (S.pets || []).filter((p) => p.kind === 'dog').length + S.sv.filter((q) => q.pet && q.pet.kind === 'dog').length;
function kennelDaily() {
  const room = 2 * bOf('kennel').length; if (!room || dogsOwned() >= room || (S.strayNext || 0) > S.day) return; S.strayNext = S.day + 3;
  const p = newPet('dog'); (S.pets = S.pets || []).push(p); SFX('woof'); note('important', `🐕 A stray dog, ${p.name}, found the Kennel. Tap a survivor → Pet to give it an owner.`);
}
function dogBite() {   /* guard dogs bite zombies next to their owner: once a second (owner 20 Dec: pets toned down; was 4 every half second) */
  if (tick % 60) return; for (const s of S.sv) { if (!s.pet || s.pet.kind !== 'dog' || s.hp <= 0 || ['away', 'down'].includes(s.mode) || insideBuilding(s) || dogRole(s) !== 'guard') continue;
    const z = S.z.find((q) => q.hp > 0 && !q.zoo && q.mode !== 'appear' && dist(q.w, s.w) < 1.3); if (!z) continue; z.hp -= 2; z.hitT = 8; if (!z.slowT || z.slowT < tick) z.slowT = tick + 20; zNum(z, null, 2, '🐕', '#ffe38a', 40); if (z.hp <= 0) S.kills++; }
}
function trapStep(z, px, py) {   /* after a zombie moves: wire slows it, spikes hurt it (once per strip) */
  if (z.stun > 0) { z.stun--; z.w.x = px; z.w.y = py; z.moving = false; return; }
  const tx = Math.floor(z.w.x), ty = Math.floor(z.w.y), t = trapMap().size ? trapAt(tx, ty) : null; if (!t || t.ch <= 0) { z.onTrap = null; return; }
  const k = tx + ',' + ty, fresh = z.onTrap !== k; z.onTrap = k;
  if (t.type === 'wire') { z.w.x = px + (z.w.x - px) * .5; z.w.y = py + (z.w.y - py) * .5; if (fresh) { t.ch--; if (t.ch <= 0) Wd.bump(world); } return; }
  if (t.type === 'trench' && fresh && t.ch < 2 && heapNear(tx, ty)) return;   /* the last of the fuel waits for the bodies at the wall (heapTrench) */
  if (t.type === 'trench' && fresh) { const dmg = TRAP_DEFS.trench.dmg; z.hp -= dmg; z.hitT = 9; t.ch--; S.trapHits = (S.trapHits || 0) + 1; if (z.hp <= 0) S.trapKills = (S.trapKills || 0) + 1; zNum(z, null, dmg, '🔥', '#ffa040', 45); if (t.ch <= 0) Wd.bump(world); return; }
  if (t.type === 'mine' && fresh && !z.human) { const at = { x: tx + .5, y: ty + .5 }; boom(at, TRAP_DEFS.mine.dmg, 1.5); t.ch = 0; Wd.bump(world); return; }
  if (t.type === 'spikes' && fresh) {
    const dmg = Math.round(TRAP_DEFS.spikes.dmg * (townHyb('sapper') ? 1.3 : 1)); z.hp -= dmg; z.hitT = 9; z.stun = z.type === 'boss' ? 10 : 40; t.ch--; S.trapHits = (S.trapHits || 0) + 1; SFX('trap_spikes', z.w); if (z.hp <= 0) { S.kills++; S.trapKills = (S.trapKills || 0) + 1; }
    zNum(z, null, dmg, '', '#ffcf6a', 45); if (t.ch <= 0) { Wd.bump(world); floats.push({ w: { x: tx + .5, y: ty + .5 }, t: 'spikes blunt', col: '#c9c4b8', a: 70 }); }
  }
}
const OFF_GROUND = new Set(['appear', 'zdig', 'zunder', 'zsurface', 'zleap']);   /* not up yet, under the ground, or in the middle of a jump */
function openLine(a, b) {   /* true when a zombie could walk straight from a to b: no wall, gate or building between them */
  const n = Math.max(1, Math.ceil(dist(a, b) * 5)); let x = Math.floor(a.x), y = Math.floor(a.y);
  for (let i = 1; i <= n; i++) { const u = Math.floor(a.x + (b.x - a.x) * i / n), v = Math.floor(a.y + (b.y - a.y) * i / n); if (u === x && v === y) continue; if (!Wd.walkable(world, u, v, true) || !Wd.stepOk(world, x, y, u, v, true)) return false; x = u; y = v; }
  return true;
}
const spentNote = (t, txt) => { Wd.bump(world); floats.push({ w: { x: t.x + .5, y: t.y + .5 }, t: txt, col: '#c9c4b8', a: 90 }); };
function logsTick() { for (const t of trapMap().values()) if (t.type === 'log' && t.ch > 0 && !(t.cd > tick)) logSwing(t); }
function logSwing(t) {   /* Swinging Log: waits for a bunch (or a boss) within reach, then sweeps them all off their feet */
  const D = TRAP_DEFS.log, at = { x: t.x + .5, y: t.y + .5 }, hit = S.z.filter((z) => z.hp > 0 && !z.human && !z.zoo && !OFF_GROUND.has(z.mode) && dist(z.w, at) < D.r && openLine(at, z.w));
  if (hit.length < D.need && !hit.some((z) => z.type === 'boss')) return; t.cd = tick + 180; t.ch--; t.swings = (t.swings || 0) + 1;
  for (const z of hit) { const big = z.type === 'boss'; z.hp -= D.dmg; z.hitT = 12; z.stunT = tick + (big ? 40 : LOG_DOWN); if (!big) { z.downT = tick; z.downTo = z.stunT; delete z.layT; } S.trapHits = (S.trapHits || 0) + 1; zNum(z, null, D.dmg, '', '#ffcf6a', 45); if (z.hp <= 0) { S.kills++; S.trapKills = (S.trapKills || 0) + 1; } }
  SFX('trap_log', at); if (t.ch <= 0) spentNote(t, 'log down');
}
const LOG_DOWN = 150;   /* ticks from the blow until it is back on its feet (render3d.js plays its fall and getting up over them) */
const DECOY_GIVE = 600, DECOY_REST = 1200;   /* a zombie that lands no blow for this long gives the Scarecrow up, and leaves them all alone for this long */
function decoyStep(z) {   /* Scarecrow: a zombie on its way in stops to maul it, unless someone is right there; a boss walks past */
  if (z.human || z.type === 'boss' || !trapMap().size) return false; const D = TRAP_DEFS.decoy;
  if (z.fdD && z.mode === 'zchase' && z.target && dist(z.target.w, z.w) > 1.3) { z.mode = 'zmarch'; z.target = null; }   /* the first night: not after somebody far off (13c-first-day.js) */
  const free = z.mode === 'zmarch' || z.mode === 'idle';   /* not breaking, attacking or going home at dawn */
  if (z.decoy && (!free || z.decoy.ch <= 0 || trapAt(z.decoy.x, z.decoy.y) !== z.decoy)) z.decoy = null;
  if (!z.decoy) { if (!free || z.noDecoy > tick || tick % 15 !== (z.phase | 0) % 15) return false;
    for (const t of trapMap().values()) { if (t.type !== 'decoy' || t.ch <= 0) continue; const at = { x: t.x + .5, y: t.y + .5 }; if (!z.fdD && (dist(z.w, at) > D.reach || !openLine(z.w, at)) || S.z.reduce((n, q) => n + (q.hp > 0 && q.decoy === t ? 1 : 0), 0) >= D.crowd) continue; z.decoy = t; z.decoyT = tick + 40; z.decoySt = tick; z.col = null; z.path = null; break; }
    if (!z.decoy) return false; }
  for (const s of S.sv) if (s.hp > 0 && !svDH(s.mode) && !farOff(s.w, z.w, 1.3) && dist(s.w, z.w) < 1.3 && !insideBuilding(s) && !wallSplit(z.w, s.w)) { z.decoy = null; return false; }
  const at = { x: z.decoy.x + .5, y: z.decoy.y + .5 }; if (dist(z.w, at) > .75) { moveSlide(z, at, zDef(z).chase * .8); z.decoyT = Math.max(z.decoyT, tick + 20); if (tick - z.decoySt > DECOY_GIVE) { z.decoy = null; z.noDecoy = tick + DECOY_REST; } return true; }
  z.moving = false; z.faceB = at; if (tick >= z.decoyT) { z.decoyT = tick + 55; z.decoySt = z.punchT = tick; z.decoy.ch--; z.decoy.hitT = tick; S.decoyHits = (S.decoyHits || 0) + 1; if (z.decoy.ch <= 0) spentNote(z.decoy, 'in rags'); }
  return true;
}
/* 3D.147 car alarm lure: tap a wreck while zombies are near it and set its alarm off; the nearest few (never a boss) go to it and mill there until someone comes close */
const ALARM = { reach: 12, pull: 6, hold: 1500 };
function alarmCands(x, y) { const n = (S.nodes || {})[nodeKey(x, y)]; if (n && n.alarm === S.day) return []; const at = { x: x + .5, y: y + .5 };
  return S.z.filter((z) => z.hp > 0 && !z.human && z.type !== 'boss' && !z.zoo && !z.lure && z.mode !== 'appear' && dist(z.w, at) < ALARM.reach).sort((a, b) => dist(a.w, at) - dist(b.w, at)).slice(0, ALARM.pull); }
function carAlarm(x, y) { const at = { x: x + .5, y: y + .5 }, c = alarmCands(x, y); if (!c.length) { say('Nothing near it to hear the alarm.', true); return 0; }
  const n = treeNode(x, y); n.alarm = S.day; for (const z of c) { z.lure = at; z.lureUntil = tick + ALARM.hold; z.target = null; z.path = null; if (['zchase', 'zattack'].includes(z.mode)) z.mode = 'idle'; }
  SFX('caralarm'); floats.push({ w: at, t: '🚨 WEE-OO WEE-OO', col: '#ff6a5a', a: 110 }); S.alarmPulled = (S.alarmPulled || 0) + c.length;
  note('important', `🚨 The car alarm screams: ${c.length} zombie${c.length > 1 ? 's' : ''} turn${c.length > 1 ? '' : 's'} toward the wreck.`); saveGame(); return c.length; }
function lureFire() {   /* a boss attacks: each armed lure rattles once and pulls a few of the horde near it aside */
  let pulled = 0;
  for (const t of trapMap().values()) {
    if (t.type !== 'lure' || t.ch <= 0) continue; const td = TRAP_DEFS.lure, at = { x: t.x + .5, y: t.y + .5 };
    const cand = S.z.filter((z) => z.hp > 0 && z.mob && z.type !== 'boss' && !z.human && !z.lure && dist(z.w, at) < td.reach).sort((a, b) => dist(a.w, at) - dist(b.w, at)).slice(0, td.pull);
    for (const z of cand) { z.lure = at; z.lureUntil = tick + td.hold; } t.ch = 0; pulled += cand.length; floats.push({ w: at, t: '🔔 clang clang', col: '#ffe08a', a: 90 });
  }
  if (pulled) { S.lurePulled = (S.lurePulled || 0) + pulled; Wd.bump(world); note('important', `🔔 The Noise Lure rattles: ${pulled} zombie${pulled > 1 ? 's' : ''} of the horde turn${pulled > 1 ? '' : 's'} toward it.`); }
  return pulled;
}
function lureStep(z) {   /* a lured zombie shuffles to the noise and mills there, unless someone comes close */
  if (!z.lure) return false; if (tick > z.lureUntil || z.mode === 'appear') { if (tick > z.lureUntil) z.lure = null; return false; }
  const d = zDef(z); for (const s of S.sv) if (!farOff(s.w, z.w, d.aggro) && s.hp > 0 && !svDH(s.mode) && dist(s.w, z.w) < d.aggro && !insideBuilding(s)) { z.lure = null; return false; }   /* speed study: distance before the pure inside check */
  if (dist(z.w, z.lure) > .9) moveSlide(z, z.lure, d.chase * .7); else z.moving = false; return true;
}
/* careless player's playtest, 24 Dec: two taps took the Camp down at midnight with zombies in town. The town's heart asks first */
function demoAsk(b) { const n = DEFS[b.type].name, z = cmdFoes().length; tapT = performance.now(); showEventPopup({ title: `TAKE DOWN THE ${n.toUpperCase()}?`, text: `Everyone who sleeps in the ${n} loses their bed, and the town has no base until you put a new one up.${z ? ` ${z === 1 ? 'A zombie is' : 'There are zombies'} in or at the town right now.` : ''}`, buttons: [{ label: 'Keep it', rec: true }, { label: 'Take it down', fn: () => { if (world.buildings.includes(b)) demolish(b); } }] }); }
function demolish(b) { if (fdBusy(b)) return; const d = DEFS[b.type], c = bCost(d); releasePost(b); world.buildings = world.buildings.filter((q) => q !== b); Wd.bump(world); refundCost(c, .5); selected = null; closeP(); say(`${d.name} demolished · half the wood and scrap back`, true); saveGame(); ui(); if (LES && LES.b === 'demo') lesPlaced(); }
function moveBuilding(b) { if (fdBusy(b)) return; shToTown(); world.buildings = world.buildings.filter((q) => q !== b); Wd.bump(world); moving = b; selected = null; closeP(); sel = { kind: 'building', type: b.type, rot: (b.rot | 0) & 3 }; preview = null; $('yesBuild').style.display = ''; $('nudge').style.display = ''; $('rotBuild').style.display = ''; $('noBuild').textContent = 'CANCEL'; updatePreview(b.x, b.y); say('Tap a new spot for the front corner, the one nearest to you.'); }

/* 3D.366 traps and guard posts planned, then built on Confirm (owner, 24 Nov, on W269: "for building wall and defend, we should be able to
   place down and then finalize it with a confirm button"; on traps and guard posts: "yes those too"). With the trap or post tool, a tap only
   marks the plan, drawn as see-through traps and posts (green to build, orange when the stock won't stretch that far, red to take away);
   nothing is paid. A tap on a planned one takes it off the plan; a tap on a built trap of the same kind marks it to come up (a spent one is
   still re-armed at once). A tap on a built post opens its setup as before when nothing is planned. Confirm builds the plan in the order it
   was laid, as far as the stock goes (the rest stays planned); Cancel throws the plan away; leaving the tool throws it away too.
   tryTrap and tryPost are unchanged (the bot and the tests still place with them). */
const defPlan = new Map();   /* 't'|'p' + x,y -> { kind: 'trap' | 'post', type, x, y, op: 'add' | 'del' } */
const defKey = (kind, x, y) => (kind === 'post' ? 'p' : kind === 'outpost' ? 'o' : 't') + x + ',' + y;
const defTool = () => !!sel && (sel.kind === 'trap' || sel.kind === 'post' || sel.kind === 'outpost');
const defCost = (p) => p.kind === 'outpost' ? bCost(OP_DEF) : p.kind === 'post' ? { mat: POST_COST } : bCost(TRAP_DEFS[p.type]);
function defWhy(p, plan) {   /* why a new trap or post can't go at p now; plan: also count what is planned (not p itself) */
  const others = plan ? [...defPlan.values()].filter((q) => q !== p && q.kind === p.kind && !(q.x === p.x && q.y === p.y)) : [];
  const adds = others.filter((q) => q.op === 'add'), dels = others.filter((q) => q.op === 'del');
  if (p.kind === 'outpost') return opWhy(p, adds, dels);
  if (p.kind === 'trap') {
    const td = TRAP_DEFS[p.type], ex = trapAt(p.x, p.y); if (ex) return 'A ' + TRAP_DEFS[ex.type].name + ' is already there.';
    if (!trapOkTile(p.x, p.y)) return 'Something is in the way.';
    if (!trapOpen(td)) return td.name + ' needs Haven level ' + trapLvl(td) + '.';
    if (trapMap().size + adds.length - dels.length >= trapMax()) return `Room for ${trapMax()} traps at this rank.`;
    return '';
  }
  const { x, y } = p; if (postAt(x, y)) return 'A guard post is already there.';
  if (!Wd.inWallZone(x, y) && !(x >= Wd.BUILD.x0 && x <= Wd.BUILD.x1 && y >= Wd.BUILD.y0 && y <= Wd.BUILD.y1)) return 'Guard posts go in or around the town, inside the glowing area.';
  if (Wd.buildingAt(world, x, y)) return 'A building is in the way.';
  if (Wd.wallAt(world, x, y)) return 'A wall is in the way: put the post just inside it.';
  if (gpList().length + adds.length - dels.length >= postMax()) return `At most ${postMax()} guard posts at this rank.`;
  const gone = new Set(dels.map((q) => q.x + ',' + q.y)), near = [...gpList().filter((q) => !gone.has(q.x + ',' + q.y)), ...adds];
  if (near.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 3)) return 'Too close to another post: spread them out.';
  return '';
}
function defPlanList() {   /* the plan with what each would be now: new (affordable), short (not enough stock), del */
  const left = new Proxy({}, { get: (o, r) => r in o ? o[r] : (o[r] = S[r] || 0) }), cost = {}, out = [];   /* any stock a trap uses (fuel too) */
  for (const p of defPlan.values()) if (p.op === 'del') { out.push({ ...p, st: 'del' }); if (p.kind === 'post') left.mat += 1; else if (p.kind === 'outpost') { for (const [r, v] of Object.entries(bCost(OP_DEF))) left[r] += Math.floor(v * .5); } else for (const [r, v] of Object.entries(bCost(TRAP_DEFS[p.type]))) left[r] = (left[r] || 0) + Math.floor(v * .5); }
  const have = Object.fromEntries(['wood', 'stone', 'mat', 'cloth', 'meds', 'fuel'].map((r) => [r, left[r]]));
  for (const p of defPlan.values()) { if (p.op === 'del') continue; const c = defCost(p), ok = Object.entries(c).every(([r, v]) => (left[r] || 0) >= v);
    if (ok) for (const [r, v] of Object.entries(c)) { left[r] -= v; cost[r] = (cost[r] || 0) + v; } out.push({ ...p, st: ok ? 'new' : 'short' }); }
  return { list: out, cost, have };
}
const defPlanNeed = (pl) => { const c = {}; for (const p of pl.list) if (p.st !== 'del') for (const [r, v] of Object.entries(defCost(p))) c[r] = (c[r] || 0) + v; return c; };   /* the whole plan, what it is short of included */
function defPlanBar() {
  if (!defTool()) return; const pl = defPlanList(), n = (st) => pl.list.filter((p) => p.st === st).length, add = n('new'), sh = n('short'), del = n('del');
  const idle = sel.kind === 'outpost' ? `OUTPOST · ${costShort(bCost(OP_DEF))} · ${opList().length}/${opMax()} · tap a Stone Wall or Electric Fence, then Confirm`
    : sel.kind === 'post' ? `GUARD POST · ⚙${POST_COST} · ${gpList().length}/${postMax()} · tap tiles, then Confirm · tap a post to set it up`
    : `${TRAP_DEFS[sel.ttype].name.toUpperCase()} · ${costShort(bCost(TRAP_DEFS[sel.ttype]))} · ${trapMap().size}/${trapMax()}${TRAP_DEFS[sel.ttype].tip ? ' · ' + TRAP_DEFS[sel.ttype].tip : ''} · tap open ground, then Confirm${trapsSpent().some((t) => t.type === sel.ttype) ? ' · tap a spent one to re-arm' : ''}`;
  $('confirmName').textContent = defPlan.size ? [add && `${add} to build · ${costShort(pl.cost) || 'free'}`, sh && `Need ${missText(defPlanNeed(pl), pl.have)} more`, del && `${del} to take away`].filter(Boolean).join(' · ') : idle;
  const yb = $('yesBuild'); yb.style.display = ''; yb.textContent = 'Confirm'; yb.disabled = !(add || del); yb.style.opacity = add || del ? 1 : .45; $('noBuild').textContent = defPlan.size ? 'Cancel' : 'Done';
}
function defPlanTap(x, y) {
  const kind = sel.kind, type = kind === 'trap' ? sel.ttype : 'post', k = defKey(kind, x, y);
  if (defPlan.has(k)) { defPlan.delete(k); defPlanBar(); return; }
  if (kind === 'trap') { const ex = trapAt(x, y);
    if (ex && ex.type === type && ex.ch <= 0) { tryTrap(x, y, type); defPlanBar(); return; }   /* re-arming stays one tap */
    if (ex && ex.type === type) { defPlan.set(k, { kind, type, x, y, op: 'del' }); defPlanBar(); return; } }
  else { const ex = postAt(x, y); if (ex) { if (defPlan.size) { say('Confirm or cancel the plan first, then tap a post to set it up.'); return; } showPost(ex); return; } }
  const p = { kind, type, x, y, op: 'add' }, why = defWhy(p, true); if (why) { say(why); return; }
  defPlan.set(k, p); defPlanBar();
}
function defPlanOut(e) {   /* a tap with the Outpost tool: the wall line nearest the finger */
  const ex = opAt(e.s, e.x, e.y); if (ex) { if (defPlan.size) { say('Confirm or cancel the plan first, then tap an Outpost to set it up.'); return; } showPost(ex); return; }
  const wl = Wd.edgeAt(world, e.s, e.x, e.y); if (!wl || e.d > .45) { say('An Outpost goes on a Stone Wall or an Electric Fence.'); return; }
  const q = opTile(wl), k = defKey('outpost', q.x, q.y); if (defPlan.has(k)) { defPlan.delete(k); defPlanBar(); return; }
  const p = { kind: 'outpost', type: 'outpost', ...q, wall: q.op, op: 'add' }, why = defWhy({ ...q, kind: 'outpost' }, true); if (why) { say(why); return; }
  defPlan.set(k, p); defPlanBar();
}
function defPlanConfirm() {
  if (LES && LES.quick && LES.b.startsWith('trap:')) setTimeout(() => { if (LES && LES.quick && !defPlan.size) lesPlaced(); }, 0);   /* the first day's Scarecrow (13c-first-day.js) */
  const pl = defPlanList(); let built = 0, down = 0;
  for (const p of pl.list) if (p.st === 'del') { const k = defKey(p.kind, p.x, p.y);
    if (p.kind === 'trap') { const ex = trapAt(p.x, p.y); if (ex) { trapMap().delete(p.x + ',' + p.y); refundCost(bCost(TRAP_DEFS[ex.type]), .5); down++; } }
    else { const ex = postAt(p.x, p.y); if (ex) { removePost(ex); down++; } }
    defPlan.delete(k); }
  for (const p of pl.list) { if (p.st === 'del') continue; const k = defKey(p.kind, p.x, p.y);
    if (defWhy(p.kind === 'outpost' ? { ...p, op: p.wall } : p, false)) { defPlan.delete(k); continue; }   /* something moved in meanwhile */
    const c = defCost(p); if (!canPay(c)) continue; payCost(c); if (p.kind === 'post') flow('mat', 'Guard posts', -POST_COST);
    if (p.kind === 'outpost') opBuild({ x: p.x, y: p.y, op: p.wall });
    else if (p.kind === 'trap') { trapMap().set(p.x + ',' + p.y, { x: p.x, y: p.y, type: p.type, ch: TRAP_DEFS[p.type].ch }); deed(p.type); }   /* 27 Dec (playtest): "Set 2 Spike Strips" never counted */
    else { S.posts = S.posts || []; S.posts.push({ x: p.x, y: p.y, holder: 'auto', sched: 'night', cur: null }); }
    defPlan.delete(k); built++; }
  if (built && sel.kind === 'outpost') lesKnow('outpost'); if (built) { postsAssign(); SFX('build'); } if (built || down) { Wd.bump(world); saveGame(); ui(); }
  const left = defPlan.size, what = sel.kind === 'outpost' ? (built === 1 ? 'Outpost' : 'Outposts') : sel.kind === 'post' ? (built === 1 ? 'guard post' : 'guard posts') : (built === 1 ? 'trap' : 'traps');
  say([built && `${built} ${what} built${sel.kind === 'outpost' ? (S.sv.some(opGunner) ? ' (tap one to set who and when)' : ' (nobody has a gun or a bow yet)') : sel.kind === 'post' ? ' (night watch; tap one to set who and when)' : ''}`, down && `${down} taken away`, left && `${left} still planned: need more ${missText(defCost([...defPlan.values()][0]))}`].filter(Boolean).join(' · ') || 'Nothing to build.', true);
  defPlanBar();
}
function defGhost() { return defPlan.size ? defPlanList().list.map((p) => ({ kind: p.kind, type: p.type, x: p.x, y: p.y, st: p.st, wall: p.wall })) : null; }
