/* ---------------- level 11: the Hollow's chapel, Hollis, the buyer (longer game, step 2, build 2) ---------------- */
/* Owner, 25 Dec: "Yes, the chapel" (the Hollow's chapel is level 11's new thing: one deed, never a must-do), "Yes, trip, call and choice" (a story
   place plays as: someone asks to go, they call from the place, one choice). The words are the approved ones (22-STORY-TEXTS.md, "The buyer", "Hollis").
   Hooks: DEEDS()[11] (14b-renown-levels.js), shEnd (19-strongholds.js), slHour, slSlow and the break-in (14b-story-levels.js), priced (11-town.js),
   toll1 (14-missions-events.js). */
/* ---- the Hollow: one deed. At the chapel: prisoners freed, the larder taken or the Shepherd down. Or one of their nights with nobody down ---- */
const S2_LARDER = ['storage', 'canteen'];
const s2HollowS = () => (slFac0('hollow') || (fac('hollow').goneUntil || 0) > S.day ? 'Raid their chapel, or hold their night with nobody down' : 'They have not found you yet');
const s2HollowDeed = () => fight(cnt('hollow', 'Stand up to the Hollow', s2HollowS, 1, 'explore'));   /* in the list a level 11 town works on (DEEDS()[12]): the Hollow find a town at level 11 */
function s2Raid(H, won, fled) {   /* from shEnd: what the squad did at the chapel */
  if (!H || H.raid !== 'hollow' || H.practice || !(won || fled)) return;
  const larder = (H.blds || []).some((b) => S2_LARDER.includes(b.type) && b.looted && !b.wasRuin && !b.fence), freed = (H.blds || []).some((b) => b.type === 'kennel' && b.pris > 0 && b.looted);
  if (H.bossDown || larder || freed) deed('hollow');
}
function s2Night(C) {   /* each hour: a night the Shepherd walked in, and nobody went down or died before he left */
  const F = (S.fac || {}).hollow, n = dcN('down') + dcN('die');
  if (F && F.shepOn) { if (C.hn == null) C.hn = n; } else if (C.hn != null && S.hour >= 6 && S.hour < 20) { if (n === C.hn && S.sv.some((q) => q.hp > 0)) deed('hollow'); delete C.hn; }   /* judged in the morning, also when he was killed in the night */
}
/* ---- Hollis: Marcus asks, goes, calls from the cellar, and asks once ---- */
const S2_HOLLIS = 'They trust me. Do I tell them what I was bringing them all those years?', S2_SLOW = .85, S2_FOUR = 4, S2_NINE = 9;
ERRANDS.hollis = { out: 'edge', hours: 6, why: 'Gone up to Hollis', done() {} };
const S2_CELLAR = '<svg viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice"><rect width="390" height="700" fill="#14100d"/><path d="M120 0h150l60 250H60z" fill="#f3d9a0" opacity=".16"/><rect x="118" y="0" width="154" height="26" fill="#f3d9a0" opacity=".7"/>'
  + Array.from({ length: 5 }, (_, r) => `<rect x="14" y="${250 + r * 62}" width="362" height="5" fill="#3a2c1f"/>` + Array.from({ length: 14 }, (_, i) => `<rect x="${20 + i * 25.5}" y="${218 + r * 62}" width="19" height="32" rx="2" fill="${(i + r) % 4 === 1 ? '#b23a2e' : '#c9b98f'}"/><rect x="${20 + i * 25.5}" y="${228 + r * 62}" width="19" height="9" fill="#f2c230"/>`).join('')).join('')
  + Array.from({ length: 9 }, (_, i) => `<g transform="translate(${34 + i * 40},${590 + (i % 2) * 22})"><circle r="15" cy="-22" fill="#2a2420"/><path d="M-22 44q0-48 22-48t22 48z" fill="#2a2420"/></g>`).join('') + '<rect y="560" width="390" height="140" fill="#14100d" opacity=".35"/></svg>';
LIVE_CALLS.H1 = { who: 'Marcus', where: 'Hollis, the co-op cellar', len: 12, src: null, sc: S2_CELLAR, still: [[0, 'h1_cellar']], cap: [{ at: .5, by: 'a woman', t: "You're the Tuesday man. You're late." }, { at: 4.5, t: "...Yes ma'am. About a year." }, { at: 8, t: '(Nine people. Shelves of cans to the ceiling.)' }] };
slScene('hollis', [11, 20], () => !!slDone('pit') && slDay(8, 11) && S.day !== S.nextBoss && !(S.errands || []).length && !S.trip && !!slLook(), [['say', 'Marcus', "Hollis was the second stop on my old route. I want to see it. In the pickup if it runs. On foot if it doesn't."]],
  { key: ['Marcus'], end: () => { const q = slLook(); if (q) { startErrand('hollis', [q]); S.sc.hol = 1; } } });
function s2Hollis(C) {   /* each hour: his call once he is there, then his question; the question also if the call could not ring */
  if (!C.hol || C.ask) return; if (cardOpen() || lockOn() || LV || fightNear()) return;
  const e = (S.errands || []).find((x) => x.kind === 'hollis');
  if (C.hol === 1 && e && e.phase === 'away') { if (liveCall('H1')) C.hol = 2; return; }
  if (C.hol === 2 || !e) { delete C.hol; if (scWho('Marcus') || S.sv.some((q) => q.name.split(' ')[0] === 'Marcus' && q.hp > 0)) slAsk('hollis'); }
}
SL_ASK.hollis = () => ({ who: 'Marcus', sub: 'From Hollis, to you', lines: [['Marcus', S2_HOLLIS]], opts: [
  { id: 'tell', label: 'Tell them', gain: newRoom() >= S2_FOUR ? 'Four new people join now' : 'Four new people join, as you have beds for them', lose: 'The other five shut the hatch and are lost', fn: () => { S.sc.holJoin = S2_FOUR; s2Join(S.sc); } },
  { id: 'quiet', label: 'Say nothing yet', gain: 'All nine survive', lose: 'No new hands for nine levels. Marcus works slower', fn: () => { S.sc.holAt = S2_WAIT(); S.sc.holDay = S.day + 30; } }] });
const S2_JOBS = ['Farmer', 'Scavenger', 'Engineer', 'Medic', 'Farmer', 'Scavenger', 'Guard', 'Farmer', 'Engineer'];
function s2Join(C) {   /* the people of Hollis come as there are beds for them */
  let n = 0; while (C.holJoin > 0 && newRoom() > 0) { const q = newcomer(S2_JOBS[(C.holJoin - 1) % S2_JOBS.length], 2); if (!q) break; q.from = 'Hollis'; C.holJoin--; n++; }
  if (!(C.holJoin > 0)) delete C.holJoin;
  if (n) { logEvent(`${n === 1 ? 'One more' : n} from Hollis joined the Haven.`, 'important'); news('town', `${n} from Hollis ${n === 1 ? 'has' : 'have'} joined`, 'They came down the road from the co-op cellar.'); }
}
const S2_WAIT = () => ((S.lvl || 1) >= 20 ? 99 : Math.min(20, (S.lvl || 1) + 9));   /* nine levels on, or the last level. A town that has won and will not level again waits 30 days (holDay) */
const s2Slow = (q) => (S.sc && S.sc.holAt && q && q.name.split(' ')[0] === 'Marcus' ? S2_SLOW : 1);   /* it weighs on him (slSlow) */
/* ---- the buyer: Sunnyside's man at the gate. Only a town that holds the army's contract is asked ---- */
const S2_PAY = { mat: 80, meds: 6, fuel: 4 }, S2_PRICE = 1.25, S2_DAYS = 14;
const s2Paper = () => !!fileStore().p['deals.0'];
slScene('buyer', [11, 20], () => s2Paper() && slDay(9, 17) && S.day !== S.nextBoss, [], { end: () => slAsk('buyer') });
const s2TollOn = () => { const F = (S.fac || {}).toll; return !!(F && F.met && facOk('toll') && !F.ally); }, s2SearchOn = () => { const F = (S.fac || {}).quar; return !!(F && F.met && facOk('quar') && !F.ally); };
SL_ASK.buyer = () => ({ who: hvBy('Marcus'), sub: 'At the gate, to you', lines: [['Penhallow', "A small matter! Some company property seems to have ended up with you. Films, paperwork. We'd so like it back ☀️"], ['The buyer', "Company papers and company films only. Your family letters are your own. Here's our offer, in writing."], [hvBy('Marcus'), "That's more scrap than we've seen in a year. Your call."]], opts: [
  { id: 'refuse', label: 'Refuse', gain: 'You keep them all', lose: 'Sunnyside squeezes you: prices up' + (s2TollOn() ? ', the toll doubled' : '') + (s2SearchOn() ? ', a search' : ''), fn: () => { const C = S.sc; C.sq = S.day + S2_DAYS; if (s2TollOn()) C.sqToll = 1; if (s2SearchOn()) C.sqSearch = S.day + 3; } },
  { id: 'sell', label: 'Sell', gain: `${S2_PAY.mat} scrap, ${S2_PAY.meds} medicine, ${S2_PAY.fuel} fuel. Sunnyside leaves you alone`, lose: "The army's contract and the films are gone", fn: () => { const P = fileStore().p; for (const id of Object.keys(P)) if (id.split('.')[0] === 'deals') delete P[id]; S.sc.sold = S.day; S.mat += S2_PAY.mat; flow('mat', 'Papers sold', S2_PAY.mat); addLoot({ meds: S2_PAY.meds, fuel: S2_PAY.fuel }, 'The buyer'); } }] });
const s2Price = () => (S.sc && S.sc.sq > S.day ? S2_PRICE : 1);   /* priced (11-town.js): a trader's prices, up by a quarter for two weeks */
const s2Toll = () => (S.sc && S.sc.sqToll ? 2 : 1);   /* toll1: the next toll, once; used up when it is answered (tollChose) */
function s2TollDone() { if (S.sc) delete S.sc.sqToll; }
function s2Search(C) {   /* three days after the refusal, at 10:00: the army goes through the shelves, on Sunnyside's word. Nothing is taken */
  if (!C.sqSearch || S.day < C.sqSearch || S.hour < 10 || fightNear()) return; delete C.sqSearch; if (!s2SearchOn()) return;
  facText('quar', ['Document inspection. Stand aside.'], { more: 'They went through every shelf and took nothing. The town is rattled.' }); for (const q of S.sv) moodAdd(q, -3, 'the search');
}
const s2Sold = () => chose('buyer') === 'sell';   /* the break-in does not come to a town that sold */
function s2Hour() { const C = scStore(); s2Night(C); s2Hollis(C); if (C.holJoin > 0) s2Join(C); s2Search(C); if (C.holAt && ((S.lvl || 1) >= C.holAt || S.won && S.day >= (C.holDay || 0))) { delete C.holAt; delete C.holDay; C.hol9 = S.day; C.holJoin = S2_NINE; } }
