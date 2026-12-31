/* ---------------- a "no" that can become a yes ---------------- */
/* Sik Fai, 25 Dec, on Marcus's roads ("if the player say no for now. How will the player do it if they want to do it after?"), then "Check for similar situation in
   choice and see if any of them need fixing" and "Some choice player definitely can't revisit but some are able to". Offers whose own words say they stay open had no
   way back. S.openAsk[k] = the day the player said no. While it is open the question comes back from a button: in the faction's chat (askBtns), and for the ones that run
   out also in Needs you (askTick). Saying no a second time costs nothing. Not while they still want revenge for a raid. Story choices stay final. ok: it still makes sense; days: how long it waits (none: as long as ok).
   Check: tools/qa/ask_again_check.js */
const ASK_ALLY = 25;   /* an alliance stays on offer while they are still Warm to you (it is first made at 50) */
const OPEN_ASK = {
  green3: { f: 'green', label: 'Become allies', re: ['Changed your mind? The elders are still hoping 🌿'], ok: (F) => !F.ally && F.att >= ASK_ALLY },
  quar3: { f: 'quar', label: 'Accept Safe Zone status', re: ['Okafor here. The Safe Zone offer is still open.'], ok: (F) => !F.ally && !F.revenge && !F.hunt && !F.refuse && F.att >= ASK_ALLY },
  helix3: { f: 'helix', label: 'Agree to the partnership', re: ['You came back! The partnership is still on the table 😊'], ok: (F) => !F.ally && !F.taken && !F.revenge && F.att >= ASK_ALLY },
  foundry3: { f: 'foundry', label: 'Become sister towns', re: ["Hale here. The offer's the same. Sister towns?"], ok: (F) => !F.ally && !F.war && !F.revenge && F.att >= ASK_ALLY },
  foundry4: { f: 'foundry', label: 'Pay for a truce', cost: () => ({ mat: truceCost() }), re: () => [`You want to talk? ${truceCost()} scrap and we'll ${(facLive('foundry') || {}).war ? 'stop the raids' : 'leave your town alone'}.`], ok: (F) => !F.ally && (F.war || F.att <= -40) },
  green2: { f: 'green', days: 2, label: 'Send 2 medicine', cost: () => ({ meds: 2 }), re: ['Did you find some medicine? The fever is still bad 🤒'], ok: (F) => !F.ally && !F.revenge, icon: '🌿', need: "June's sick child", act: 'Answer' },
  radio1: { days: 3, ok: () => true, icon: '📻', need: 'Radio signal', act: 'Listen', can: () => !askFight() && !!errandTeam('scout', 1).length },
};
const askFight = () => !!(S.finale && isNight()) || cmdFoes().some((z) => FIGHT_MODES.has(z.mode));   /* nobody is sent out through a fight (as townBusy, but somebody lying down does not hold it back) */
const truceCost = () => 20 + 4 * (S.lvl || 1);
function askOpen(k) { const d = (S.openAsk || {})[k], O = OPEN_ASK[k]; if (d == null || !O || (O.days && S.day > d + O.days)) return false; if (!O.f) return O.ok(); const F = facLive(O.f); return !!F && O.ok(F); }
function askNo(k, re, cost) { if (re) return; if (cost) cost(); (S.openAsk = S.openAsk || {})[k] = S.day; }   /* the first no: what it costs, and the offer stays */
function askYes(k) { if (S.openAsk) delete S.openAsk[k]; }
const askRe = (k) => { const r = OPEN_ASK[k].re; return typeof r === 'function' ? r() : r; };
const askTip = (k) => (OPEN_ASK[k].days ? `Open for ${OPEN_ASK[k].days} days in Messages` : 'Still open in Messages');
function askAgain(k) { if (!askOpen(k)) return; endBuildMode(true); closeP();   /* with a build tool in hand no card opens */  if (eventQueue.some((e) => e.ask === k) || (modalOpen && curEv && curEv.ask === k)) return askedNow((e) => e.ask === k); STORY[k].run(true); }
function askBtns(f, cls = 'txO go') { return Object.keys(OPEN_ASK).filter((k) => OPEN_ASK[k].f === f && askOpen(k)).map((k) => { const O = OPEN_ASK[k], c = O.cost && O.cost(), no = c && !canPay(c);
  return `<button class="${cls}" data-askre="${k}"${no ? ' disabled' : ''}><span>${esc(O.label)}</span>${no ? `<small>Not enough in store: short ${missText(c)}</small>` : c && c.mat ? `<small>${c.mat} ⚙️ scrap</small>` : ''}</button>`; }).join(''); }
function askWire(el) { el.querySelectorAll('[data-askre]').forEach((b) => { b.onclick = () => { if (!b.disabled) askAgain(b.dataset.askre); }; }); }
/* a quiet row in Needs you: no red strip, and it is made again after a load (alerts are not saved) */
function askNote(key, o) { if (!alerts.has(key)) { alerts.set(key, { key, text: o.dyn(), icon: o.icon, at: o.at || null, live: o.live, dyn: o.dyn, acts: o.acts, threats: false, quiet: true /* never holds back Skip to dawn (nightClear) */, t0: tick, ttl: 0, seen: performance.now() }); renderAlerts(); } }
const crateFree = (c) => !c.taken && !c.gone && tick <= c.until && (S.crates || []).includes(c) && !(S.errands || []).some((e) => e.data && e.data.crate === c.id);
function askTick() {
  const A = S.openAsk; if (A) for (const k of Object.keys(A)) { if (!askOpen(k)) { delete A[k]; continue; } const O = OPEN_ASK[k]; if (!O.days) continue;
    askNote('ask:' + k, { icon: O.icon, live: () => askOpen(k), dyn: () => { const n = (S.openAsk || {})[k] + O.days - S.day; return `${O.need} · ${n > 0 ? `${n} day${n > 1 ? 's' : ''} left` : 'last day'}`; }, acts: [{ label: O.act, ok: () => !O.can || O.can(), fn: () => askAgain(k) }] }); }
  if (!modalOpen && !eventQueue.some((e) => !e.calm)) for (const c of S.crates || []) if (crateFree(c)) askNote('crate:' + c.id, { icon: '📦', at: c.w, live: () => crateFree(c), dyn: () => `Supply crate · ${Math.max(1, Math.ceil((c.until - tick) / 1000))} h left`, acts: [{ label: 'Fetch it', ok: () => !askFight() && !!errandTeam('drop', 2).length, fn: () => crateCard(c, true) }] });
}
/* the crate's card: when it lands, from Needs you, and from a tap on the crate */
function crateCard(c, later) { if (later && askFight()) { say('Too close to the fight. Nobody goes out now.'); return; } if (later) { endBuildMode(true); if (eventQueue.some((e) => e.crate === c.id)) return askedNow((e) => e.crate === c.id); } const t = errandTeam('drop', 2); if (!t.length) { say('Nobody can go for the crate right now.'); return; }
  showEventPopup({ crate: c.id, valid: () => crateFree(c), title: later ? '📦 SUPPLY CRATE' : '📦 SUPPLY DROP', text: later ? 'The crate is still outside the walls.' : 'A parachute crate is coming down outside the walls.', stage: { scene: later ? 'radio' : 'drop', quiet: !!later, head: later ? 'Supply crate' : 'Supply drop!', team: t, who: t.map((q) => q.name).join(' & ') + ' can fetch it' }, short: 'The noise will wake the dead.', chips: [later ? 'Outside the walls' : 'Lands outside the walls'], buttons: [
    { label: `Send ${t.map((q) => q.name).join(' & ')}`, fn: () => { startErrand('drop', t, { crate: c.id }); centerOn(c.w.x, c.w.y); } },
    { label: 'Leave it', fn: () => { c.left = true; if (!later) say('It waits in Needs you.'); } }] }); }
function hitCrate(px, py) { return (S.crates || []).find((c) => { if (!crateFree(c)) return false; const p = project(c.w.x, c.w.y); return Math.hypot(px - p.x, py - p.y) < Math.max(24, .45 * tapTW()); }) || null; }
/* "Wants to stay for good": the answer from the card, or later from the person's own page */
function residentYes(s) { if (s.resident) return; s.resident = true; const top = S.requests[0], i = S.requests.findIndex((r) => r.s === s); if (i >= 0) S.requests.splice(i, 1); if (top && top.s === s) { const b = $('requestBox'); if (b) b.innerHTML = ''; }
  renownGain(4, 'New resident'); say(s.name + ' became a resident!', true); showNextRequest(); hvHead(); ui(); }
const stayAsk = (u) => !u.resident && !!(u.askDay || u.requested) && u.hp > 0;
