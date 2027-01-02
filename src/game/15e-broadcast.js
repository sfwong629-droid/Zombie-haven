/* ---------------- the broadcast (the Loudest Night, step 2) ---------------- */
/* Owner, 28 Dec, on the card "Build step 2 of the Loudest Night, the broadcast, as in the picture?": "Yes, build the broadcast"
   (the plan: 25 Dec, "Yes, plan it this way"). In the phone look the button that called the convoy now asks "Broadcast tonight?".
   A yes opens one sheet, "Through your tower", which plays by itself (owner, 28 Dec: "Yes, the shorter way"). The words are
   22-STORY-TEXTS.md, "The broadcast": Moth opens, each proof the town holds is read and its chip lights (the contract, with Okafor's
   own voice if the army is a friend; the memo, by Amy if she is in town, else by Moth with no name; Sunnyside's files), Moth closes,
   then June, Hale and Rook's texts and Lena's line show in the same sheet (a faction that is gone, not met or an enemy sends nothing).
   No call and no notification. One tap (Skip, or OK at the end) closes it and the night starts at once.
   Not built here: Hal's tapes (line 4), who reads (Moth, Amy or nobody) and Amy's question: those scenes do not exist yet.
   State: S.ln = { d, st: 'on' | 'done' }; a town loaded in the middle hears it again from the start. Check: tools/qa/broadcast_check.js */
let LN = null;
const lnOpen = () => !!(LN && $('lnBox')), lnBusy = () => !!(S.ln && S.ln.st !== 'done'), lnProof = (n) => !!((S.keyItems || {})['proof' + n]);
const lnWord = (b, d, c) => (!phoneOn() ? c : wpDoor() ? d : b);   /* the ending's name in UI text: the broadcast, door to door (21e), or the old convoy in the glass look */
const lnBtn = () => (!phoneOn() ? '📻 Call for the convoy' : wpDoor() ? '🚪 Door to door' : '📻 Broadcast');   /* the button on Goals and on the Radio Tower */
const LN_TEXTS = [['green', 'June', 'About time, hon.'], ['foundry', 'Hale', 'All right. You proved it.'], ['toll', 'Rook', "whole valley knows now. guess I'm out of business"]];
const lnTexts = () => LN_TEXTS.filter(([k]) => ['friend', 'neutral'].includes(facStand(k)));
function lnScript() {   /* what is read tonight: [who, words, the proof it lights, said (true) or done (false)]; R: who reads it (21e) */
  const R = wpReader(), L = [[R, "Evening. Tonight I'm coming to you through the Haven's tower, so the whole valley can hear this. I'm going to read you " + (wpProofs() >= 3 ? 'three pieces of paper' : wpProofs() === 2 ? 'two pieces of paper' : 'one piece of paper') + '.', 0, true]];
  if (lnCamps()) L.unshift(['Hal, Channel 6', "I don't know who's still watching. I hope you're safe.", 0, true]);   /* his tape, played before the broadcast (21c) */
  if (lnProof(1)) { L.push([R, `${R} reads the contract.`, 1, false]); if (facStand('quar') === 'friend') L.push(['Major Okafor', 'This is Major Okafor, Quarantine Command. The contract is real. I signed for those rations myself.', 1, true]); }
  if (lnProof(2)) L.push(hvGone('Amy') ? ['Moth', "This is a memo from Helix. 'No data past eight years. Long-term risk: probably fine.'", 2, true] : ['Amy', "My name is Amy. I worked at Helix. This is a memo I signed. 'No data past eight years. Long-term risk: probably fine.'", 2, true]);
  if (lnProof(3)) L.push([R, `${R} reads Sunnyside's files.`, 3, false]);
  L.push([R, "So stop eating the cans. All of you. Greenwater's pickles help. I'm sorry it took me this long.", 0, true]); return L; }
function lnAsk() {   /* from convoyAsk, in the phone look */
  if (!signalReady() || lnBusy()) return; if (wpDoor()) return wpAsk(); const hurt = S.sv.filter((q) => q.mode === 'down' || q.mode === 'hospital' || q.hp < q.max * .5).length; tapT = performance.now();
  showEventPopup({ now: 1, title: '📻 BROADCAST NOW?', text: `The Loudest Night starts at once: three waves.${hurt ? `<br><b>${hurt} of your people ${hurt > 1 ? 'are' : 'is'} badly hurt.</b>` : ''}`, buttons: [{ label: 'Broadcast', rec: !hurt, fn: () => lnStart() }, { label: 'Not yet', rec: !!hurt }] }); }
function lnStart() { if (!signalReady() || lnBusy()) return false; S.ln = { d: S.day, st: 'on' }; saveGame(); lnSheet(); return true; }
/* Owner, 28 Dec ("There seems to be a lot of steps and notification going into it", then "Yes, the shorter way"): the sheet plays by itself, each line stays
   long enough to read (lnPace); the friends' texts and Lena's line come in the same sheet, with no notification and no call to answer; one tap (Skip, then OK) closes it. */
const lnPace = () => (LN && LN.i < LN.L.length ? Math.max(2600, Math.min(6000, 1800 + 28 * LN.L[LN.i][1].length)) : 2200);   /* ms a line stays: long enough to read it */
function lnSheet() {
  if (lnOpen() || !S.ln || S.ln.st !== 'on') return; closeP(); const L = lnScript(), T = lnTexts(), lena = !hvGone('Lena'), end = L.length + (T.length ? 1 : 0) + (lena ? 1 : 0) - 1; LN = { i: 0, L, T, lit: {}, end };
  const box = document.createElement('div'); box.id = 'lnBox'; box.className = 'lnF';
  box.innerHTML = `<div class="lnHd"><b>📻 Through your tower</b><span class="lnBars">${'<i></i>'.repeat(9)}</span></div><div class="lnChips">${[['Contract', 1], ['Memo', 2], ['Files', 3]].map(([t, n]) => `<span class="lnChip" data-n="${n}" data-t="${t}">${t}</span>`).join('')}</div><div class="lnLine"></div><div class="lnTx"></div><button class="lnGo">Skip</button>`;
  document.body.appendChild(box); const draw = () => { const [who, t, n, said] = L[Math.min(LN.i, L.length - 1)]; if (n && LN.i < L.length) LN.lit[n] = 1;
    box.querySelectorAll('.lnChip').forEach((c) => { const on = !!LN.lit[c.dataset.n]; c.classList.toggle('on', on); c.textContent = c.dataset.t + (on ? ' ✓' : ''); });
    if (LN.i < L.length) box.querySelector('.lnLine').innerHTML = said ? `<small>${esc(who)}</small><p>${esc(t)}</p>` : `<p class="act">${esc(t)}</p>`;
    const X = box.querySelector('.lnTx'); if (LN.i >= L.length && T.length && !X.querySelector('.lnT')) X.insertAdjacentHTML('beforeend', T.map(([, who2, t2]) => `<div class="lnT"><b>${esc(who2)}</b>${esc(t2)}</div>`).join(''));
    if (LN.i >= end && lena && !X.querySelector('.lena')) X.insertAdjacentHTML('beforeend', `<div class="lnT lena"><b>Lena, from the tower</b>they can hear it. all of them. they're coming</div>`);
    if (LN.i >= end) box.querySelector('.lnGo').textContent = 'OK'; };
  const step = () => { if (!LN || !box.isConnected) return; if (LN.i < end) { LN.i++; draw(); } if (LN.i < end) LN.tm = setTimeout(step, lnPace()); };
  box.querySelector('.lnGo').onclick = () => { if (LN) clearTimeout(LN.tm); lnHeard(); };
  draw(); LN.tm = setTimeout(step, lnPace()); if (typeof SFX === 'function') SFX('radio'); }
function lnHeard() {   /* it has been read: the texts are kept in Messages without a sound, and the night starts at once */
  const T = LN ? LN.T : lnTexts(); const box = $('lnBox'); if (box) box.remove(); LN = null; if (!S.ln || S.ln.st !== 'on') return; if (rwTown()) { S.ln = null; return ui(); }   /* reviewing it: no fight after it */
  for (const [k, , t] of T) { const F = fac(k); if ((F.msgs || []).some((m) => m.t === t)) continue; txLog(k, 'them', t); F.un = (F.un || 0) + 1; }   /* once, also on a second broadcast */ S.ln = { d: S.ln.d, st: 'done' }; if (!lnNight()) { S.ln = null; say('The tower has no power.', true); } ui(); }
function lnTick() {   /* each tick: the friends at the fence, the next wave; the sheet again after a load */
  lnFriendsTick(); if (tick % 20) return; lnWaveTick(); lnPill(); if (S.ln && S.ln.st === 'on' && !S.finale && !S.won && !lnOpen() && !modalOpen && !titleOn) lnSheet(); }
/* ---------------- one night in three waves (the Loudest Night, step 3) ----------------
   Owner, 28 Dec, on the card "Build step 3, one night in three waves, as in the picture?": "Yes, build the waves". In the phone look this
   takes the place of the three nights of waiting for a convoy. S.finale = { ln: 1, day, wave: 0..3, night (= wave, for finaleTick's boost), q, lost0, pop0, t0 }.
   Wave 1 comes at once when the broadcast is closed, whatever the hour. The next wave comes when the wall is clear: no waiting. So that the night
   cannot outlast itself, wave 2 comes by three game hours in and wave 3 by six at the latest, and the win by twelve. Each wave is the size the old night of that number was, with its bosses.
   A friend's fighters arrive as each wave starts (S.lnf, guests at the fence run by 20b's frAI: they are not residents, the dead do not hunt them, a badly
   hurt one walks off). Who: Greenwater, the Toll Kings, the Foundry, the army, in that order, each only while a friend; never Helix (owner, 28 Dec:
   "will helix ever be the players friend if the player is trying to expose the true story?"). When wave 3 is cleared the town has won. One sign only: the 'Wave 1 of 3' marker, which changes by itself; no banners, no lines for the friends, no boss cards. If fewer than
   half are left the wall has fallen: the night ends, the friends go home, the game goes on and the town can broadcast again in five days. */
const LNW = { waves: 3, late: 3, beat: 240, again: 5 };
const LN_FRIENDS = { green: { word: 'medics', who: [['Rosa', 'Medic', 'crossbow'], ['Abe', 'Medic', 'bow']] }, toll: { word: 'riders', who: [['Jax', 'Scavenger', 'machete'], ['Mo', 'Scavenger', 'nailbat'], ['Dee', 'Scavenger', 'machete'], ['Finn', 'Scavenger', 'crowbar']] },
  foundry: { word: 'smiths', who: [['Bram', 'Mechanic', 'sledge'], ['Ida', 'Mechanic', 'crowbar']] }, quar: { word: 'soldiers', who: [['Cpl. Reyes', 'Guard', 'rifle'], ['Pvt. Shaw', 'Guard', 'rifle'], ['Pvt. Diaz', 'Guard', 'rifle']] },
  camps: { word: 'from the camps', who: [['Nell', 'Farmer', 'shotgun'], ['Tom', 'Scavenger', 'axe'], ['Wes', 'Farmer', 'pitchfork']] } };   /* the small camps: only with Hal's tapes on the radio (lnCamps) */
const lnCamps = () => typeof chose === 'function' && chose('ch6') === 'radio' && chose('paper') !== 'amy';   /* the small camps come once Hal's tapes went to the radio (the Channel 6 studio, 21c) */
const lnFriendList = () => Object.keys(LN_FRIENDS).filter((k) => (k === 'camps' ? lnCamps() : facStand(k) === 'friend'));
const lnWaveOn = () => !!(S.finale && S.finale.ln);
const lnLeft = () => S.z.filter((z) => z.hp > 0 && !z.escaped && (z.human ? z.pg : z.mob || z.type === 'boss')).length + ((S.finale && S.finale.q) || []).length;
const lnShow = () => lnLeft() + (S.mobLeft || 0);   /* the number on the screen: also the boss's followers still on the road (lnLeft alone decides when the next wave comes) */
function lnNight() {   /* Lena's call is over: the night is on its way */
  if (!signalReady()) { saveGame(); return false; } S.finale = { ln: 1, door: S.ln && S.ln.door ? 1 : 0, day: S.day, wave: 0, night: 0, hrs: 0, q: [], lost0: (S.fallen || []).length, pop0: popAll() }; S.nextBoss = Math.max(S.nextBoss, S.day + 4);
  lnWave(1); saveGame(); return true; }   /* at once, whatever the hour (owner, 28 Dec: the shorter way) */
function lnWave(k) { const f = S.finale; if (!f || !f.ln || k > LNW.waves || f.wave >= k) return; f.wave = f.night = k; f.t0 = tick; f.boost = 1 + .15 * k;
  if (f.door) wpWave(k);   /* door to door: Penhallow's guards, not the dead (21e) */
  else { const n = Math.round((12 + 6 * k + Math.floor(hDay() / 3)) * DF().count); f.q = [...(f.q || []), ...Array(n).fill(null), ...Array(2 * k).fill('brute'), ...Array(k).fill('spitter')]; if (k >= 2) spawnBoss(null, true); if (k >= LNW.waves) spawnBoss(); }
  if (k === 1) { const m = S.sv.find((q) => q.name.split(' ')[0] === hvBy('Marcus') && q.hp > 0 && q.mode !== 'away'); if (m) frSay(m, 'Three waves. Each one bigger. Nobody leaves the wall.'); }   /* a bubble over him, no notification */
  lnMark();
  const L = lnFriendList(), come = k < LNW.waves ? L.slice(k - 1, k) : L.slice(k - 1); for (const fk of come) lnFriends(fk); saveGame(); }
function lnMark() { if (alerts.has('finale')) return; note('critical', `Wave ${S.finale.wave} of ${LNW.waves}`, { key: 'finale', icon: '🚨', threats: true, live: () => lnWaveOn() && !S.won, dyn: () => `Wave ${S.finale ? S.finale.wave : LNW.waves} of ${LNW.waves} · ${lnShow()} left` }); }   /* the one sign of the night; it changes by itself */
const LN_HELD = [];   /* news that came in the night, shown after it (05-alerts.js notif); at most the last four */
function lnPill() {   /* the wave, in sight: one small pill under the top bar, gone with the night */
  let e = $('lnPill'); if (!lnWaveOn() || !S.finale.wave || S.won) { if (e) e.remove(); if (!lnWaveOn() && LN_HELD.length) for (const a of LN_HELD.splice(0)) notif(...a); return; } if (!e) { e = document.createElement('div'); e.id = 'lnPill'; document.body.appendChild(e); } const t = `Wave ${S.finale.wave} of ${LNW.waves}`; if (e.textContent !== t) e.textContent = t; }
function lnFriends(fk) {   /* this friend's fighters walk in from the road and stand inside the fence, where the dead press */
  const D = LN_FRIENDS[fk]; if (!D) return; const G = S.lnf || (S.lnf = { leg: 'stay', ppl: [] }); if (G.ppl.some((q) => q.fk === fk)) return; G.leg = 'stay';
  const P = frPosts(), r = frRoad(), armed = fk === 'quar' && fhArmed(), lv = Math.max(3, Math.min(14, (S.lvl || 1) - 2)) + (armed ? 3 : 0), n0 = G.ppl.length;
  D.who.forEach(([nm, job, wpn], i) => { const q = mk(nm, job, lv, 0, 0, n0 + i), st = P[(n0 + i) % 3]; G.ppl.push({ ...q, id: Math.max(96000, ...G.ppl.map((p) => p.id || 0)) + 1, human: true, frnd: true, fk, eq: { weapon: armed && ITEMS.assault ? 'assault' : ITEMS[wpn] ? wpn : 'bat', armor: null, head: null, acc: null }, hp: q.max, post: null, stand: { x: st.x + (Math.floor((n0 + i) / 3) % 2 ? .6 : 0), y: st.y + Math.floor((n0 + i) / 3) * .5 }, w: { x: r.x - i * .5, y: r.y + (i % 2) * .4 }, mode: 'free', stateTicks: 0, target: null, path: null, moving: false }); });
 }   /* no line: they just walk in */
function lnFriendsTick() { const G = S.lnf; if (!G) return; if (!lnWaveOn() && G.leg !== 'out') G.leg = 'out';
  if (G.leg === 'stay' && tick % 180 === 0) for (const fk of new Set(G.ppl.map((q) => q.fk))) frShift({ ppl: G.ppl.filter((q) => q.fk === fk).slice(0, 3) });
  const r = frRoad(); for (const q of G.ppl) frAI(q, G, r); G.ppl = G.ppl.filter((q) => !q.gone); if (!G.ppl.length) S.lnf = null; }
function lnWaveTick() {   /* from lnTick: the next wave as soon as the wall is clear */
  const f = S.finale; if (!f || !f.ln || !f.wave || S.won) return; lnMark(); if (tick - (f.t0 || 0) < LNW.beat || lnLeft()) return; if (f.wave < LNW.waves) lnWave(f.wave + 1); else lnWon(); }
function lnWon() { const f = S.finale; if (!f || !f.ln || S.won) return; f.q = []; for (const z of S.z) if (z.pg) { z.hp = 0; z.escaped = true; } winGame(); }   /* the ending screen carries Lena's and Amy's lines (17b) */
function lnHour() {   /* from finaleHour, each game hour of the night */
  const f = S.finale; if (!f || !f.ln || S.won) return; f.hrs = (f.hrs || 0) + 1;
  const alive = popAll(), need = Math.ceil((f.pop0 || 2) / 2), up = S.sv.filter((s) => s.hp > 0 && !['down', 'hospital'].includes(s.mode)).length;
  if (alive < need || !up) {   /* nobody standing is a fallen wall too (audit, 31 Dec) */ S.finale = null; S.ln = null; S.signalAgain = S.day + LNW.again; S.z.forEach((z) => { if (z.mob) z.siege = false; if (!z.human && (z.type === 'boss' || z.boss || z.mob)) { z.hp = 0; z.escaped = true; } if (z.pg) { z.hp = 0; z.escaped = true; } }); S.bossOn = null; S.mobLeft = 0; alerts.delete('finale');   /* the bosses came with no card: they go with the night (audit) */ renderAlerts(); saveGame(); showEventPopup({ now: 1, title: '🚨 THE WALL FELL', text: `Too few are left to hold it.<br>${lnWord("You can broadcast again", "You can try again", "You can call again")} from day ${S.signalAgain}.` }); return; }
  if (f.wave < LNW.waves && f.hrs >= LNW.late * f.wave) lnWave(f.wave + 1);   /* so the night cannot outlast itself: the next wave after three hours at the latest */
  else if (f.wave >= LNW.waves && f.hrs >= LNW.late * (LNW.waves + 1)) lnWon(); }
