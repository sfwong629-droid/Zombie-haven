/* ---------------- the broadcast (the Loudest Night, step 2) ---------------- */
/* Owner, 28 Dec, on the card "Build step 2 of the Loudest Night, the broadcast, as in the picture?": "Yes, build the broadcast"
   (the plan: 25 Dec, "Yes, plan it this way"). In the phone look the button that called the convoy now asks "Broadcast tonight?".
   A yes opens one sheet, "Through your tower": the player only listens and taps on. The words are 22-STORY-TEXTS.md, "The broadcast":
   Moth opens, each proof the town holds is read and its chip lights (the contract, with Okafor's own voice if the army is a friend;
   the memo, by Amy if she is in town, else by Moth with no name; Sunnyside's files), Moth closes, and June, Hale and Rook text
   (a faction that is gone, not met or an enemy sends nothing). Then Lena calls from the tower (V20: a drawn stand-in until the clip
   is made) and the night starts. Until step 3 (the three waves in one night) is built, the night is the last stand as it was
   (startFinale). Not built here: Hal's tapes (line 4), who reads (Moth, Amy or nobody) and Amy's question: those scenes do not exist yet.
   State: S.ln = { d, st: 'on' | 'call' | 'done' }; a town loaded in the middle hears it again from the start. Check: tools/qa/broadcast_check.js */
const LN_TOWER = '<svg viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="lnSk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070b18"/><stop offset=".6" stop-color="#1c2140"/><stop offset="1" stop-color="#0a0a0e"/></linearGradient></defs><rect width="390" height="700" fill="url(#lnSk)"/><circle cx="300" cy="120" r="34" fill="#e9e2c8" opacity=".85"/>'
  + '<g stroke="#0b0c10" stroke-width="7" fill="none"><path d="M150 700 L185 250 M240 700 L205 250 M160 560 L232 470 M228 560 L164 470 M170 440 L222 360 M220 440 L174 360"/></g><rect x="170" y="236" width="50" height="16" fill="#0b0c10"/>'
  + [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([sx, r]) => `<path d="M${195 + sx * 26} ${266 + r * 34} l${sx * 44} -16 l0 34 z" fill="#2b2f3a" stroke="#0b0c10" stroke-width="3"/>`).join('')
  + Array.from({ length: 26 }, (_, i) => `<circle cx="${12 + (i * 53) % 370}" cy="${600 + (i * 37) % 80}" r="2.2" fill="#b7f08a" opacity="${.35 + (i % 4) * .15}"/>`).join('') + '<path d="M0 640 Q195 600 390 640 L390 700 L0 700 Z" fill="#08080b" opacity=".7"/></svg>';
LIVE_CALLS.V20 = { who: 'Lena', where: 'the top of the tower', len: 6, src: null, sc: LN_TOWER, cap: [{ at: .5, t: "they can hear it. all of them. they're coming" }], after: [] };
let LN = null;
const lnOpen = () => !!(LN && $('lnBox')), lnBusy = () => !!(S.ln && S.ln.st !== 'done'), lnProof = (n) => !!((S.keyItems || {})['proof' + n]);
const lnBtn = () => (phoneOn() ? '📻 Broadcast' : '📻 Call for the convoy');   /* the button on Goals and on the Radio Tower */
const LN_TEXTS = [['green', 'June', 'About time, hon.'], ['foundry', 'Hale', 'All right. You proved it.'], ['toll', 'Rook', "whole valley knows now. guess I'm out of business"]];
const lnTexts = () => LN_TEXTS.filter(([k]) => ['friend', 'neutral'].includes(facStand(k)));
function lnScript() {   /* what is read tonight: [who, words, the proof it lights, said (true) or done (false)] */
  const L = [['Moth', "Evening. Tonight I'm coming to you through the Haven's tower, so the whole valley can hear this. I'm going to read you three pieces of paper.", 0, true]];
  if (lnProof(1)) { L.push(['Moth', 'Moth reads the contract.', 1, false]); if (facStand('quar') === 'friend') L.push(['Major Okafor', 'This is Major Okafor, Quarantine Command. The contract is real. I signed for those rations myself.', 1, true]); }
  if (lnProof(2)) L.push(hvGone('Amy') ? ['Moth', "This is a memo from Helix. 'No data past eight years. Long-term risk: probably fine.'", 2, true] : ['Amy', "My name is Amy. I worked at Helix. This is a memo I signed. 'No data past eight years. Long-term risk: probably fine.'", 2, true]);
  if (lnProof(3)) L.push(['Moth', "Moth reads Sunnyside's files.", 3, false]);
  L.push(['Moth', "So stop eating the cans. All of you. Greenwater's pickles help. I'm sorry it took me this long.", 0, true]); return L; }
function lnAsk() {   /* from convoyAsk, in the phone look */
  if (!signalReady() || lnBusy()) return; const hurt = S.sv.filter((q) => q.mode === 'down' || q.mode === 'hospital' || q.hp < q.max * .5).length; tapT = performance.now();
  showEventPopup({ title: '📻 BROADCAST TONIGHT?', text: `The Loudest Night follows.${hurt ? `<br><b>${hurt} of your people ${hurt > 1 ? 'are' : 'is'} badly hurt.</b>` : ''}`, buttons: [{ label: 'Broadcast', rec: !hurt, fn: () => lnStart() }, { label: 'Not yet', rec: !!hurt }] }); }
function lnStart() { if (!signalReady() || lnBusy()) return false; S.ln = { d: S.day, st: 'on' }; saveGame(); lnSheet(); return true; }
function lnSheet() {   /* the sheet: one line at a time, the three chips, then the texts */
  if (lnOpen() || !S.ln || S.ln.st !== 'on') return; closeP(); const L = lnScript(), T = lnTexts(); LN = { i: 0, L, T, lit: {} };
  const box = document.createElement('div'); box.id = 'lnBox'; box.className = 'lnF';
  box.innerHTML = `<div class="lnHd"><b>📻 Through your tower</b><span class="lnBars">${'<i></i>'.repeat(9)}</span></div><div class="lnChips">${[['Contract', 1], ['Memo', 2], ['Files', 3]].map(([t, n]) => `<span class="lnChip" data-n="${n}" data-t="${t}">${t}</span>`).join('')}</div><div class="lnLine"></div><div class="lnTx"></div><button class="lnGo">Next</button>`;
  document.body.appendChild(box); const draw = () => { const [who, t, n, said] = L[LN.i]; if (n) LN.lit[n] = 1;
    box.querySelectorAll('.lnChip').forEach((c) => { const on = !!LN.lit[c.dataset.n]; c.classList.toggle('on', on); c.textContent = c.dataset.t + (on ? ' ✓' : ''); });
    box.querySelector('.lnLine').innerHTML = said ? `<small>${esc(who)}</small><p>${esc(t)}</p>` : `<p class="act">${esc(t)}</p>`;
    if (LN.i === L.length - 1) { box.querySelector('.lnTx').innerHTML = T.map(([, who2, t2]) => `<div class="lnT"><b>${esc(who2)}</b>${esc(t2)}</div>`).join(''); box.querySelector('.lnGo').textContent = 'OK'; } };
  box.querySelector('.lnGo').onclick = () => { if (!LN) return; if (LN.i < L.length - 1) { LN.i++; draw(); if (typeof SFX === 'function') SFX('tap'); return; } lnHeard(); };
  draw(); if (typeof SFX === 'function') SFX('radio'); }
function lnHeard() {   /* it has been read: the texts are kept in Messages, and Lena calls */
  const T = LN ? LN.T : lnTexts(); const box = $('lnBox'); if (box) box.remove(); LN = null; if (!S.ln || S.ln.st !== 'on') return;
  for (const [k, , t] of T) facText(k, [t]); S.ln.st = 'call'; S.ln.rang = hvGone('Lena') ? 0 : (liveCall('V20') ? 1 : 0); saveGame(); ui(); }
function lnTick() {   /* each tick: the friends at the fence, the next wave; the sheet again after a load; the night once Lena's call is over (or could not ring) */
  lnFriendsTick(); if (tick % 20 === 0) lnWaveTick(); if (!S.ln || S.ln.st === 'done' || tick % 20) return; if (S.finale || S.won) { S.ln.st = 'done'; return; }
  if (S.ln.st === 'on') { if (!lnOpen() && !modalOpen && !titleOn) lnSheet(); return; }
  if (S.ln.st === 'call' && !LV) { S.ln.st = 'done'; const d = S.ln.d; S.ln = { d, st: 'done' }; lnNight(); } }
/* ---------------- one night in three waves (the Loudest Night, step 3) ----------------
   Owner, 28 Dec, on the card "Build step 3, one night in three waves, as in the picture?": "Yes, build the waves". In the phone look this
   takes the place of the three nights of waiting for a convoy. S.finale = { ln: 1, day, wave: 0..3, night (= wave, for finaleTick's boost), q, lost0, pop0, t0 }.
   Wave 1 comes at 21:00 (at once if the broadcast ends in the night). The next wave comes when the wall is clear: no waiting. So that the night
   cannot outlast itself, wave 2 comes by midnight and wave 3 by 03:00 at the latest. Each wave is the size the old night of that number was, with its bosses.
   A friend's fighters arrive as each wave starts (S.lnf, guests at the fence run by 20b's frAI: they are not residents, the dead do not hunt them, a badly
   hurt one walks off). Who: Greenwater, the Toll Kings, the Foundry, the army, in that order, each only while a friend; never Helix (owner, 28 Dec:
   "will helix ever be the players friend if the player is trying to expose the true story?"). At 06:00 after wave 3 the town has won. If fewer than
   half are left the wall has fallen: the night ends, the friends go home, the game goes on and the town can broadcast again in five days. */
const LNW = { waves: 3, late: { 2: 0, 3: 3 }, beat: 240, again: 5 };
const LN_FRIENDS = { green: { word: 'medics', who: [['Rosa', 'Medic', 'crossbow'], ['Abe', 'Medic', 'bow']] }, toll: { word: 'riders', who: [['Jax', 'Scavenger', 'machete'], ['Mo', 'Scavenger', 'nailbat'], ['Dee', 'Scavenger', 'machete'], ['Finn', 'Scavenger', 'crowbar']] },
  foundry: { word: 'smiths', who: [['Bram', 'Mechanic', 'sledge'], ['Ida', 'Mechanic', 'crowbar']] }, quar: { word: 'soldiers', who: [['Cpl. Reyes', 'Guard', 'rifle'], ['Pvt. Shaw', 'Guard', 'rifle'], ['Pvt. Diaz', 'Guard', 'rifle']] } };
const lnCamps = () => typeof chose === 'function' && chose('ch6') === 'radio';   /* the small camps come once Hal's tapes went to the radio (Channel 6: not built yet, so never for now) */
const lnFriendList = () => Object.keys(LN_FRIENDS).filter((k) => facStand(k) === 'friend');
const lnWaveOn = () => !!(S.finale && S.finale.ln);
const lnLeft = () => S.z.filter((z) => z.hp > 0 && !z.human && (z.mob || z.type === 'boss')).length + ((S.finale && S.finale.q) || []).length;
function lnNight() {   /* Lena's call is over: the night is on its way */
  if (!signalReady()) { saveGame(); return false; } S.finale = { ln: 1, day: S.day, wave: 0, night: 0, q: [], lost0: (S.fallen || []).length, pop0: popAll() }; S.nextBoss = Math.max(S.nextBoss, S.day + 4);
  if (S.hour >= 21 || S.hour < 3) lnWave(1); else note('important', '🚨 The Loudest Night: the first wave comes at 21:00'); saveGame(); return true; }
function lnWave(k) { const f = S.finale; if (!f || !f.ln || k > LNW.waves || f.wave >= k) return; f.wave = f.night = k; f.t0 = tick; f.boost = 1 + .15 * k;
  const n = Math.round((12 + 6 * k + Math.floor(hDay() / 3)) * DF().count); f.q = [...(f.q || []), ...Array(n).fill(null), ...Array(2 * k).fill('brute'), ...Array(k).fill('spitter')]; if (k >= 2) spawnBoss(null, true); if (k >= LNW.waves) spawnBoss();
  if (k === 1) hvBurst([[hvBy('Marcus'), 'Three waves. Each one bigger. Nobody leaves the wall.']], { notif: 1 });
  banner(`🚨 WAVE ${k} OF ${LNW.waves}`); note('critical', `Wave ${k} of ${LNW.waves}`, { key: 'finale', icon: '🚨', threats: true, live: () => lnWaveOn() && !S.won, dyn: () => `Wave ${S.finale ? S.finale.wave : LNW.waves} of ${LNW.waves} · ${lnLeft()} left` });
  const L = lnFriendList(), come = k < LNW.waves ? L.slice(k - 1, k) : L.slice(k - 1); for (const fk of come) lnFriends(fk); saveGame(); }
function lnFriends(fk) {   /* this friend's fighters walk in from the road and stand inside the fence, where the dead press */
  const D = LN_FRIENDS[fk]; if (!D) return; const G = S.lnf || (S.lnf = { leg: 'stay', ppl: [] }); if (G.ppl.some((q) => q.fk === fk)) return; G.leg = 'stay';
  const P = frPosts(), r = frRoad(), lv = Math.max(3, Math.min(14, (S.lvl || 1) - 2)), n0 = G.ppl.length;
  D.who.forEach(([nm, job, wpn], i) => { const q = mk(nm, job, lv, 0, 0, n0 + i), st = P[(n0 + i) % 3]; G.ppl.push({ ...q, id: 96001 + n0 + i, human: true, frnd: true, fk, eq: { weapon: ITEMS[wpn] ? wpn : 'bat', armor: null, head: null, acc: null }, hp: q.max, post: null, stand: { x: st.x + (Math.floor((n0 + i) / 3) % 2 ? .6 : 0), y: st.y + Math.floor((n0 + i) / 3) * .5 }, w: { x: r.x - i * .5, y: r.y + (i % 2) * .4 }, mode: 'free', stateTicks: 0, target: null, path: null, moving: false }); });
  note('important', `${FACTIONS[fk].icon} ${FACTIONS[fk].name}: +${D.who.length} ${D.word}`); }
function lnFriendsTick() { const G = S.lnf; if (!G) return; if (!lnWaveOn() && G.leg !== 'out') G.leg = 'out';
  if (G.leg === 'stay' && tick % 180 === 0) for (const fk of new Set(G.ppl.map((q) => q.fk))) frShift({ ppl: G.ppl.filter((q) => q.fk === fk).slice(0, 3) });
  const r = frRoad(); for (const q of G.ppl) frAI(q, G, r); G.ppl = G.ppl.filter((q) => !q.gone); if (!G.ppl.length) S.lnf = null; }
function lnWaveTick() {   /* from lnTick: the next wave as soon as the wall is clear */
  const f = S.finale; if (!f || !f.ln || !f.wave || f.wave >= LNW.waves || tick - (f.t0 || 0) < LNW.beat) return; if (!lnLeft()) lnWave(f.wave + 1); }
function lnHour() {   /* from finaleHour, each game hour of the night */
  const f = S.finale; if (!f || !f.ln || S.won) return;
  if (!f.wave) { if (S.hour === 21) lnWave(1); return; }
  const alive = popAll(), need = Math.ceil((f.pop0 || 2) / 2);
  if (alive < need) { S.finale = null; S.signalAgain = S.day + LNW.again; S.z.forEach((z) => { if (z.mob) z.siege = false; }); alerts.delete('finale'); renderAlerts(); saveGame(); showEventPopup({ title: '🚨 THE WALL FELL', text: `Too few are left to hold it.<br>You can broadcast again from day ${S.signalAgain}.` }); return; }
  for (const k of [2, 3]) if (f.wave === k - 1 && S.hour === LNW.late[k]) lnWave(k);
  if (S.hour === 6) { f.q = []; if (f.wave >= LNW.waves) { hvBurst([[hvBy('Lena'), 'well. everybody knows now'], [hvBy('Amy'), 'Good.']]); winGame(); } else lnWave(f.wave + 1); } }
