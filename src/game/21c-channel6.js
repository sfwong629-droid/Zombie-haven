/* ---------------- the Channel 6 studio (level 12; the Loudest Night, step 4, scene 1) ---------------- */
/* Owner, 28 Dec, on the card "Build the Channel 6 studio as in the picture?": "Yes, build it". An extra place to explore: one trip, one call,
   one fight, one choice. The words are 22-STORY-TEXTS.md, "The Channel 6 studio". At level 12 the place comes on the map. On the first trip
   there Lena calls from inside (a drawn stand-in until a picture is made), Hal is a fight on the trip like any other (a card with odds), the two
   papers (Hal's desk diary ch6.4, the note on the door ch6.5) go into Files, and Lena asks once: the tapes to the radio (Hal is heard before
   the broadcast and the small camps come on the Loudest Night, 15e; the army's trust cools) or day 9 to Okafor (the army's trust; the camps
   don't come). After that it is a place to search like any other. Not built: Vance coming for the tapes when the army is an enemy, and
   Okafor's squad at the gate "for good" (her soldiers come on the Loudest Night when the army is a friend, as before).
   State: S.sc.c6 = { st: 0 known, 1 the call rang, 2 Hal's card is open, 3 asked }; the answer is chose('ch6') = 'radio' | 'okafor'. Check: tools/qa/channel6_check.js */
const C6_LVL = 12, C6_COOL = 15, C6_TRUST = 40;
EXP_DEFS.channel6 = { name: 'Channel 6 Studio', icon: '📺', desc: 'Cameras, cables and a canteen of tins. On air for ninety-six days.', risks: ['medium', 'high'], lock: () => ((S.lvl || 1) >= C6_LVL ? '' : 'Needs Haven level ' + C6_LVL), loot: { mat: [2, 4], cloth: [1, 2], fuel: [1, 2] }, gear: 1.5, lines: ['The squad forces the stage door.', 'Studio B is stacked with pallets of tins.', 'The cameras still have their red lights on.'] };
VM_P.channel6 = [204, 188, 'radio']; VM_SHORT.channel6 = 'Channel 6';
const C6_STUDIO = '<svg viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="c6l" cx="50%" cy="30%" r="45%"><stop offset="0" stop-color="#f2c56a" stop-opacity=".55"/><stop offset="1" stop-color="#f2c56a" stop-opacity="0"/></radialGradient></defs><rect width="390" height="700" fill="#0c0b10"/><rect y="470" width="390" height="230" fill="#15121a"/><rect width="390" height="700" fill="url(#c6l)"/><circle cx="195" cy="205" r="20" fill="#f6d68a"/><path d="M195 0v186" stroke="#2a2630" stroke-width="3"/>'
  + Array.from({ length: 24 }, (_, i) => `<path d="M${38 + (i % 12) * 9 + Math.floor((i % 12) / 4) * 8} ${300 + Math.floor(i / 12) * 34}v22" stroke="#6d6a72" stroke-width="2.4"/>`).join('')
  + '<rect x="120" y="430" width="150" height="64" rx="6" fill="#221d28"/><rect x="132" y="408" width="126" height="26" rx="4" fill="#2d2633"/>'
  + [40, 300].map((x) => `<g transform="translate(${x},380)"><rect width="56" height="40" rx="6" fill="#1c1a21"/><rect x="18" y="40" width="6" height="120" fill="#1c1a21"/><path d="M-6 160l27-30 27 30" stroke="#1c1a21" stroke-width="6" fill="none"/><circle cx="46" cy="9" r="5" fill="#f33"/></g>`).join('') + '</svg>';
const C6_HAL = '<svg viewBox="0 0 120 120" width="120" height="120" style="display:block;margin:0 auto 6px"><rect width="120" height="120" rx="16" fill="#1a1418"/><circle cx="60" cy="42" r="19" fill="#7d9278"/><path d="M26 120q0-52 34-52t34 52z" fill="#3d4a40"/><path d="M52 68h16l-5 34h-6z" fill="#933"/><circle cx="53" cy="40" r="3" fill="#e9e3c8"/><circle cx="67" cy="40" r="3" fill="#e9e3c8"/></svg>';
LIVE_CALLS.ch6 = { who: 'Lena', where: 'Channel 6 studio', len: 7, src: null, sc: C6_STUDIO, cap: [{ at: .5, t: "cameras still work. there's a tally on the wall. ninety-six days. on his own" }] };
EXP_ENC.hal = { title: '📺 HAL', text: C6_HAL + "Channel 6's newsreader. He opened the door himself.", opts: [
  { id: 'fight', label: 'Put him down', chk: 'fight', win: { item: 1, xp: 6 }, fail: 'hurt2', winT: 'Hal is at rest. {got}', failT: 'Hal went down hard: {who} got hurt.' },
  { id: 'leave', label: 'Shut the door on him', safe: true, winT: 'The squad shut the studio door on Hal.' }] };
const c6Store = () => scStore().c6 || null, c6Done = () => !!chose('ch6');
function c6Hour() {   /* from slHour: at level 12 the studio comes on the map, once */
  const C = scStore(); if (C.c6 || (S.lvl || 1) < C6_LVL || S.finale || S.won) return; C.c6 = { st: 0 }; vmKnow('channel6'); news('explore', 'New place', 'Channel 6 Studio', () => showExplore()); }
function c6Trip() {   /* from tripUpdate: the first trip to the studio carries the scene */
  const t = S.trip, C = scStore(), G = C.c6; if (!phoneOn() || !t || t.dest !== 'channel6' || c6Done() || C.ask || !t.members.length) return; const c = G || (C.c6 = { st: 0 });
  if (cardOpen() || lockOn() || LV || t.enc) return; if (c.st < 2 && t.phase !== 'out') return;   /* on the way home already: the next trip there carries the scene (c6Home) */
  if (c.st === 0 && t.stage >= 1) { c.st = 1; if (!c.rang && !hvGone('Lena')) { c.rang = 1; liveCall('ch6'); } return; }
  if (c.st === 1) {   /* straight after the call */ c.st = 2; if (expEncounter(t, 'hal')) encPopup(t); return; }
  if (c.st === 2) { c.st = 3; fileAdd('ch6', 4); fileAdd('ch6', 5); t.log.push("Hal's desk diary and the note on his door are in Files."); slAsk('ch6'); } }
function c6Home() { const c = c6Store(); if (c && !c6Done() && c.st && c.st < 3) c.st = 0; }   /* the squad came home before the end: the next trip there carries on (the call rings once) */
const c6Army = (n) => { const F = fac('quar'); F.att = Math.max(-100, Math.min(100, (F.att || 0) + n)); };
SL_ASK.ch6 = () => { const who = hvBy('Lena'), army = facStand('quar'), far = army === 'friend' || (fac('quar').att || 0) + C6_TRUST >= 50;
  return { who, sub: 'From the Channel 6 studio, to you', lines: [[who, 'the radio man would play every one of these. or we give day 9 to okafor and make her look at what her army did. your call']], opts: [
    { id: 'radio', label: '"Give the tapes to the radio."', gain: 'The small camps come on the Loudest Night', lose: army ? "The army's trust cools" : '', fn: () => { if (facStand('quar')) c6Army(-C6_COOL); } },
    { id: 'okafor', label: '"Give day 9 to Okafor."', gain: far && army !== 'enemy' ? "The army's trust. Her squad on the Loudest Night" : "The army's trust", lose: "The camps don't come", fn: () => { const F = fac('quar'); F.met = true; c6Army(C6_TRUST); } }] }; };
