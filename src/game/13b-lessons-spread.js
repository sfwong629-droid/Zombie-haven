/* ---------------- 24 Dec: the lessons, spread out (owner: "start step by step lessions try to scatter the tutorial a bit so the player doesn't feel overbearing") ----------------
   One new thing at a time. After an ask or a lesson nothing new is taught for a few game hours (lesRest): 2 before the gear, 1 before the first fight, LES_GAP before each
   goal and each extra. Never at night and never in an attack (three zombies or more in the town). The extras (lesExtra) are asked beside the goal (HV: aside), at most one a day:
   the gate after the fence, the clean-up from day 2 on the first morning bodies are left lying, moving a building and Demolish on later days.
   Two do not count as the day's extra: lighting the pile (it ends the clean-up of that day) and bite fever (somebody is sick now).
   What the player has already done by hand is never taught (lesKnow). Tips off, the chat off, the older looks: no lessons, and the goals come one after another as before.
   Check: tools/qa/spread_lesson_check.js */
const LES_GAP = 4;
const lesHour = () => S.day * 24 + (S.hour || 0);
const lesNow = () => { S.lesAt = lesHour(); };
const lesCalm = () => S.hour >= 6 && S.hour < 20 && S.z.filter((z) => z.hp > 0 && !z.zoo && !z.human && Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y))).length < 3;   /* a stray or two wander through an open town all day: they hold nothing back */
const lesRest = (h) => { const d = S.lesAt == null ? h : lesHour() - S.lesAt; return !LES && lesCalm() && (d >= h || d < 0); };
const lesPile = () => cardOpen() && !!curEv && !!curEv.pile;
const lesCardUp = () => cardOpen() && !(LES && LES.b === 'burn' && !LES.end && lesPile());   /* a card on top hides the lesson; the burn pile's own card is a step of it */
function lesKnow(k, how) {   /* the player has just done what lesson k teaches */
  if (LES && LES.k === k) { if (k === 'fever') LES.med = how === 'med'; lesPlaced(); return; }
  (S.lesK = S.lesK || {})[k] = 1; const H = S.hv; if (H && H.cur === k) hvDone(k);
}
const lesPillT = () => { const b = $('cleanPill'); return (b && b.dataset.t) || ''; };   /* not its text: the emoji is swapped for a drawn icon */
const lesSick = () => S.sv.find((q) => q.fever && q.hp > 0 && !q.fever.pick && (!q.fever.med || (S.pickles || 0) >= 1)) || null;
/* can(): is there something to teach it with; go(): as it starts; step(): as lesStep */
const LES_X = {
  clean: { can: () => cleanLeft() >= CLEAN.pill && lesPillT().startsWith('🧹') && S.sv.some(canClean), go: () => {},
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
  fever: { can: () => !!lesSick(), go: () => { LES.tb = lesSick(); LES.none = (S.pickles || 0) < 1 && (S.meds || 0) < 1; uTab = 'stats'; if (!hasApp('people')) appInstall('people'); },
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
function lesExtra() {   /* from tutTick, once the first fight is over */
  const H = S.hv, T = S.tut; if (!H || S.stage < 2 || cardOpen() || (S.sc && S.sc.cur) || (H.pend || []).length) return;
  const c = H.cur, open = c && HV[c] && HV[c].aside && !(H.doneK || {})[c];
  if (open) { if (LES_X[c] && !LES_X[c].can() && lesHour() - (S.lesAt || 0) >= 2) hvDone(c, null, true); else if (!LES_X[c] && lesHour() - (S.lesAt || 0) >= 24) hvDone(c, null, true); return; }   /* the bodies are gone, the fever is over: the ask is put away */
  const go = (k) => { T[k] = 1; hvSend(k); }, fresh = (k) => !T[k] && !H.sent[k] && !lesDoneK(k);
  if (fresh('fever') && LES_X.fever.can() && lesRest(1)) return go('fever');
  if (fresh('burn') && T.clean && LES_X.burn.can() && !cleanLeft() && lesRest(1)) return go('burn');
  if (fresh('gate') && H.sent['Hold the Line'] && lesDoneK('Hold the Line') && lesRest(1)) { S.lesX = S.day; return go('gate'); }   /* 23 Dec: the gate, after the fence lesson; soon, or nobody gets out */
  if (S.lesX === S.day || S.day < 2 || !lesRest(LES_GAP)) return;
  const k = fresh('clean') && LES_X.clean.can() ? 'clean' : S.lesNew && fresh('move') && lesMoveB() ? 'move' : S.lesNew && fresh('demo') && lesDoneK('move') && S.day >= 3 ? 'demo' : null;
  if (k) { S.lesX = S.day; go(k); }
}
