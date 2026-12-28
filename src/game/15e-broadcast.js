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
function lnTick() {   /* each tick: the sheet again after a load; the night once Lena's call is over (or could not ring) */
  if (!S.ln || S.ln.st === 'done' || tick % 20) return; if (S.finale || S.won) { S.ln.st = 'done'; return; }
  if (S.ln.st === 'on') { if (!lnOpen() && !modalOpen && !titleOn) lnSheet(); return; }
  if (S.ln.st === 'call' && !LV) { S.ln.st = 'done'; const d = S.ln.d; S.ln = { d, st: 'done' }; lnNight(); } }
function lnNight() { const ok = signalReady(); if (ok) startFinale(); else saveGame(); return ok; }   /* step 3 will put the three waves here */
