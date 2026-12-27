/* ---------------- 24 Dec: the lessons, spread out (owner: "start step by step lessions try to scatter the tutorial a bit so the player doesn't feel overbearing") ----------------
   One new thing at a time. After an ask or a lesson nothing new is taught for a few game hours (lesRest): 3 before the gear, 2 before the first fight, LES_GAP before each
   goal and each extra. Never at night and never in an attack (three zombies or more in the town). The extras (lesExtra) are asked beside the goal (HV: aside), at most one a day:
   the fence on day 2 (only while it has a gap, 25 Dec) and its gate an hour later (the first boss comes soon), the clean-up on the next free day with bodies left lying, moving a building and Demolish on later days.
   Two do not count as the day's extra: lighting the pile (it ends the clean-up of that day) and bite fever (somebody is sick now).
   What the player has already done by hand is never taught (lesKnow). Tips off, the chat off, the older looks: no lessons, and the goals come one after another as before.
   Check: tools/qa/spread_lesson_check.js */
const LES_GAP = 4;
/* 24 Dec (the live-build check: "New players can't build a Wood Fence or a Gate before the first boss night"): the fence was goal 10 of 12. Now Marcus asks for it on
   day 2, beside whatever goal is open, and for the gate an hour after; the goal Hold the Line stays in its place in the list and is paid there. And a lesson hides its
   building only until the day before the first boss night: from then on everything is in Build, taught or not (lesHid). */
const LES_OPEN = FIRST_BOSS_DAY - 1, LES_FENCE = 'Hold the Line';
const lesAside = (k) => !!(HV[k] && HV[k].aside) || (k === LES_FENCE && !!(S.tut && S.tut.fence));
const lesFenceUp = () => wallCount() >= (S.tut.fenceN || 0) + 10 || !findGaps(1).length;   /* ten new pieces (the farm's own old fence does not count), or no gap left: one missing piece is one piece of work */
const lesFenceMore = () => !!(S.lesNew && S.tut && S.tut.fence && S.day <= FIRST_BOSS_DAY && findGaps(1).length), lesFenceNow = () => lesOK() && (S.guideW || S.day === FIRST_BOSS_DAY) && lesFenceMore(), lesGaps = () => { const g = gapCount(); return `${g.txt} gap${g.n === 1 ? '' : 's'}`; };   /* the fence is asked for and still open: the goal line says how many gaps are left while the next goal waits, and again on the day of the first boss night */
function lesFenceBack() { const H = S.hv; if (!H || H.cur !== LES_FENCE) return; const u = H.under; H.under = null; S.hvShow = null; H.cur = u && !(H.doneK || {})[u] ? u : null; H.head = H.cur && H.underHd ? 1 : 0; hvHead(); hvRing(); }   /* the fence takes a while to put up: the goal comes back meanwhile */
const lesHour = () => S.day * 24 + (S.hour || 0);
const lesNow = () => { S.lesAt = lesHour(); };
const lesDay = () => S.hour >= 6 && S.hour < 20;
const lesSafe = () => S.z.filter((z) => z.hp > 0 && !z.zoo && !z.tut && Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y))).length < 3;   /* zombies or raiders. A stray or two wander through an open town all day: they hold nothing back */
const lesCalm = () => lesDay() && lesSafe();
const lesLong = () => !LES && S.lesAt != null && lesHour() - S.lesAt >= 24;   /* a town that is never calm still gets its next goal: a day at most (the lesson itself waits for a calm moment) */
const lesAsked = () => { const H = S.hv, c = H && H.cur; return !!c && lesAside(c) && !(H.doneK || {})[c] && !(S.lesK || {})[c]; };   /* an extra is asked for and not taught yet: the next goal waits for it (a day at most, lesLong) */
const lesRest = (h, night) => { const d = S.lesAt == null ? h : lesHour() - S.lesAt; return !LES && lesSafe() && (night || lesDay()) && (d >= h || d < 0); };
const lesPile = () => cardOpen() && !!curEv && !!curEv.pile;
const lootOn = () => !!$('lootRev');   /* a loot box is no event card: modalOpen does not know it */
const lesCardUp = () => lockOn() || lootOn() || modalOpen && !(LES && LES.b === 'burn' && !LES.end && lesPile());   /* a card on top hides the lesson; the burn pile's own card is a step of it */
function lesKnow(k, how) {   /* the player has just done what lesson k teaches */
  if (LES && LES.k === k) { if (k === 'fever') LES.med = how === 'med'; lesPlaced(); return; }
  (S.lesK = S.lesK || {})[k] = 1; const H = S.hv; if (H && H.cur === k) hvDone(k);
}
const lesPillT = () => { const b = $('cleanPill'); return (b && b.dataset.t) || ''; };   /* not its text: the emoji is swapped for a drawn icon */
const lesSick = () => S.sv.find((q) => q.fever && q.hp > 0 && !q.fever.pick && (!q.fever.med || (S.pickles || 0) >= 1)) || null;
const lesWayOut = () => { const p = Wd.perimeter(world); return !p.sealed || hasGate(); };   /* a closed fence with no gate in it: nobody gets out to the bodies */
let opSpotC = null;
function lesOpSpot() {   /* the strong wall piece nearest the camp that takes an Outpost, or null; looked up again every few seconds (it walks the map for each piece) */
  const now = performance.now(); if (opSpotC && opSpotC.w === world && now - opSpotC.t < 4000) return opSpotC.e;
  const h = campB() || world.buildings[0], E = h && world.edges ? [...world.edges.values()].filter((e) => OP_WALLS.has(e.type) && !e.broken).sort((a, b) => dist(Wd.edgeMid(a), h) - dist(Wd.edgeMid(b), h)).slice(0, 24) : [];
  opSpotC = { w: world, t: now, e: E.find((e) => !opWhy(opTile(e))) || null }; return opSpotC.e;
}
function lesTown(page, words, last) {   /* the lessons on a page of Town: Town, then each row on the way, then the page itself. page: the row that opens each page */
  const q = (x) => lesPanel() && $('ib').querySelector(x), of = page.length + 2; LES.look = 0; const L = last(q); if (L) { LES.look = L[2] ? 1 : 0; return [of, of, L[0], L[1]]; }
  for (let i = page.length - 1; i >= 0; i--) { const r = q('#' + page[i]); if (r) return [i + 2, of, words[i], r]; }
  if (lesPanel()) closeP(); return [1, of, 'Tap Town', $('mTown') && ($('mTown').querySelector('.dkI') || $('mTown'))];
}
/* can(): is there something to teach it with; go(): as it starts; step(): as lesStep */
const LES_X = {
  clean: { can: () => cleanLeft() >= CLEAN.pill && lesPillT().startsWith('🧹') && S.sv.some(canClean) && !dhCalled() && S.hour < 17 && lesWayOut(), go: () => {},
    step: () => {
      const send = lesPanel() && $('clSend'); LES.low = !send; if (!send) { LES.p0 = null; if (lesPanel()) closeP(); return [1, 3, 'Tap Clean up', $('cleanPill')]; }
      const R = [...$('ib').querySelectorAll('.cuR')], on = R.filter((r) => r.classList.contains('on')), sig = on.map((r) => r.dataset.id).join(); if (LES.p0 == null) { LES.p0 = sig; LES.row = R.findIndex((r) => !r.classList.contains('on')); if (LES.row < 0) LES.row = 0; }
      if (sig === LES.p0 && R.length > 1) { const add = !R[LES.row].classList.contains('on'); return [2, 3, add ? 'Tap one more to send along' : 'Tap someone to leave them out', R[LES.row]]; }
      LES.p0 = '-'; return on.length ? [3, 3, `Tap Send ${on.length}`, send] : [2, 3, 'Pick at least one', R[0]];
    } },
  burn: { can: () => lesPillT().startsWith('🔥') && !!S.pile && canPay(pileCost()), go: () => {},
    step: () => {
      LES.low = true; if (lesPile()) return [2, 2, 'Tap Light it', document.querySelector('#eventModal button[data-i="0"]')];
      return [1, 2, 'Tap Light the pile', $('cleanPill')];
    } },
  policy: { can: () => true, go: () => { if (!hasApp('town')) appInstall('town'); },
    step: () => lesTown(['tPol'], ['Tap Policy'], (q) => { const r = q('[data-pol]'); return r && ['Pick what comes first', r.closest('.phCard')]; }) },
  fightset: { can: () => true, go: () => { if (!hasApp('town')) appInstall('town'); },
    step: () => lesTown(['tDef', 'tFight'], ['Tap Defense', 'Tap Fight settings'], (q) => { const r = q('#retreatR'); return r && ['Slide it where you want it', r.closest('.phR'), 1]; }) },
  outpost: { can: () => !opLock() && !opList().length && canPay(bCost(OP_DEF)) && S.sv.some((q) => isFighter(q) && opGunner(q)) && !!lesOpSpot(), go: () => { LES.e = lesOpSpot(); },
    step: () => {
      if (sel && sel.kind === 'outpost') {
        if (defPlan.size) return [4, 4, 'Tap Confirm', $('yesBuild'), 1];
        const m = Wd.edgeMid(LES.e); if (!LES.cen) { LES.cen = 1; centerOn(m.x, m.y, Math.max(Math.min(cam.z, NEAR_Z), 1)); }
        const p = project(m.x, m.y), c = cv.getBoundingClientRect(), r = Math.max(24, .5 * TWs()), now = performance.now(); if (p.x > 0 && p.x < c.width && p.y > 0 && p.y < c.height) LES.off = 0; else if (!LES.off) LES.off = now; else if (now - LES.off > 3000) { LES.off = 0; LES.cen = 0; }   /* dragged away from it: after 3 seconds the map comes back */
        return [3, 4, 'Tap this piece of wall', { x: c.left + p.x - r, y: c.top + p.y - r, w: r * 2, h: r * 2 }, 1];
      }
      LES.cen = 0; if (lesPanel() && $('bMain')) { const t = hvBuildTile('outpost'), f = hvBuildFold('outpost'); return [2, 4, 'Tap Outpost', t || f && $('ib').querySelector(`[data-chip="${f}"]`)]; }
      if (lesPanel()) closeP(); return [1, 4, 'Tap Build', $('mBuild') && ($('mBuild').querySelector('.dkI') || $('mBuild'))];
    } },
  fever: { can: () => !!lesSick(), go: () => { PF.f = 'all'; PF.q = ''; LES.tb = lesSick(); LES.none = (S.pickles || 0) < 1 && (S.meds || 0) < 1; uTab = 'stats'; if (!hasApp('people')) appInstall('people'); },
    step: () => {
      const u = LES.tb, nm = u.name.split(' ')[0], q = (x) => $('ib').querySelector(x);
      const row = lesPanel() && q(`.phRow[data-sv="${u.id}"]`); if (row) { LES.look = 0; return [2, 3, `Tap ${nm}`, row]; }   /* first: the last person looked at stays selected behind the People list */
      if (lesPanel() && selected && selected.ref === u) {
        if (uTab !== 'stats') return [3, 3, 'Tap Status', q('[data-tab="stats"]')];
        if (LES.none) { LES.look = 1; return [3, 3, `See what can help ${nm}, then tap it`, q('.fvWrap')]; }
        const pk = (S.pickles || 0) >= 1; return [3, 3, pk ? 'Give a jar of pickles' : 'No pickles yet. Give medicine', q(`[data-fv="${pk ? 'pick' : 'med'}"]`)];
      }
      LES.look = 0;
      if (lesPanel()) closeP(); return [1, 3, 'Tap People', $('mSurv') && ($('mSurv').querySelector('.dkI') || $('mSurv'))];
    } },
};
function lesFenceView() {   /* the fence lessons look at the fence: the first gap in it, or for the gate the piece nearest the camp */
  const g = LES.b === 'wall:gate' ? null : (findGaps(1) || [])[0], h = campB() || world.buildings[0], E = [...(world.edges ? world.edges.values() : [])].filter((e) => e.type !== 'gate' && !e.broken).map((e) => Wd.edgeMid(e));
  const at = g && g.edge ? Wd.edgeMid(g.edge) : h ? E.sort((a, b) => dist(a, h) - dist(b, h))[0] : E[0]; if (at) centerOn(at.x, at.y, Math.max(Math.min(cam.z, NEAR_Z), 1));
}
const hasGate = () => !!world.edges && [...world.edges.values()].some((e) => e.type === 'gate');
const lesNewT = () => !!S.lesNew && S.day <= 20;   /* a town that is still young: an older one has cleared its bodies many times (its save does not say so) */
function lesExtra(first) {   /* from tutTick, once the first fight is over; true when it asked for something. first: the next goal is waiting for its turn too, so only what matters now goes before it */
  const H = S.hv, T = S.tut = S.tut || {}; if (!H || S.stage < 2 || modalOpen || (S.sc && S.sc.cur) || (H.pend || []).length) return false;
  const c = H.cur, open = c && lesAside(c) && !(H.doneK || {})[c];
  if (T.fence && !(H.doneK || {})[LES_FENCE] && lesFenceUp()) hvDone(LES_FENCE);
  if (S.lesAt == null) S.lesAt = lesHour() - LES_GAP;   /* a town saved before the lessons were spread out */
  if (open && !LES && (S.lesK || {})[c]) { if (c === LES_FENCE) lesFenceBack(); else hvDone(c); return false; }   /* the game was closed on the lesson's last card: it is not taught again */
  if (open) { if (LES_X[c] && lesCalm() && !LES_X[c].can() && lesHour() - (S.lesAt || 0) >= (c === 'clean' && cleanLeft() >= CLEAN.pill || c === 'outpost' ? 24 : 2)) hvDone(c, null, 'skip'); else if (!LES_X[c] && lesHour() - (S.lesAt || 0) >= 24) hvDone(c, null, 'skip'); return false; }   /* the bodies are gone, the fever is over: the ask is put away */
  const go = (k) => { T[k] = 1; hvSend(k); return true; }, fresh = (k) => !T[k] && !H.sent[k] && !lesDoneK(k);
  if (S.lesNew && fresh('fever') && LES_X.fever.can() && lesRest(1)) { T.feverBy = /^Amy\b/.test(lesSick().name) ? 'Ben' : 'Amy'; return go('fever'); }
  if (fresh('burn') && lesNewT() && S.day >= 2 && LES_X.burn.can() && (!fresh('clean') || cleanLeft() < CLEAN.pill) && lesRest(1)) return go('burn');
  if (fresh('gate') && !hasGate() && (H.sent[LES_FENCE] ? lesDoneK(LES_FENCE) : !!S.lesNew && S.day >= 2 && !findGaps(1).length) && lesRest(1, true)) { S.lesX = S.day; return go('gate'); }   /* 23 Dec: the gate, after the fence lesson; soon, also after dark, or nobody gets out */
  if (S.lesNew && S.day >= 2 && S.day <= FIRST_BOSS_DAY && !T.fence && !H.sent[LES_FENCE] && findGaps(1).length /* 25 Dec: a closed fence needs no fence lesson (two new players were made to put a fence in an open field) */ && lesRest(1)) { S.lesX = S.day; T.fence = 1; T.fenceN = wallCount(); hvSend(LES_FENCE); return true; }
  if (S.lesX === S.day || S.day < 2 || !lesRest(LES_GAP)) return false;
  cleanPill(); const lie = fresh('clean') && lesNewT() && cleanLeft() >= CLEAN.pill && !(zInTown() && S.hour >= 14) && lesWayOut(), k = lie && LES_X.clean.can() ? 'clean' : first || lie ? null : S.lesNew && fresh('move') && lesMoveB() ? 'move' : S.lesNew && fresh('demo') && lesDoneK('move') && S.day >= 3 ? 'demo'
    : fresh('outpost') && LES_X.outpost.can() ? 'outpost' : lesNewT() && S.day > FIRST_BOSS_DAY && fresh('fightset') && S.retreat === 35 ? 'fightset' : lesNewT() && S.day > FIRST_BOSS_DAY + 1 && fresh('policy') && policy() === 'balanced' ? 'policy' : null;   /* what the first boss night made clear: when to fall back, then what the town puts first; the Outpost in any town, once it has the wall and a shooter for it */
  if (k) { S.lesX = S.day; return go(k); }
  return false;
}
