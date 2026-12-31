/* ---------------- the Channel 6 studio (level 12; the Loudest Night, step 4, scene 1) ---------------- */
/* Owner, 28 Dec, on the card "Build the Channel 6 studio as in the picture?": "Yes, build it". An extra place to explore: one trip, one call,
   one fight, one choice. The words are 22-STORY-TEXTS.md, "The Channel 6 studio". At level 12 the place comes on the map. On the first trip
   there Lena calls from inside, Hal is a fight on the trip like any other (a card with odds), the two
   papers (Hal's desk diary ch6.4, the note on the door ch6.5) go into Files, and Lena asks once: the tapes to the radio (Hal is heard before
   the broadcast and the small camps come on the Loudest Night, 15e; the army's trust cools) or day 9 to Okafor (the army's trust; the camps
   don't come). After that it is a place to search like any other. Not built: Vance coming for the tapes when the army is an enemy, and
   Okafor's squad at the gate "for good" (her soldiers come on the Loudest Night when the army is a friend, as before).
   State: S.sc.c6 = { st: 0 known, 1 the call rang, 2 Hal's card is open, 3 asked }; the answer is chose('ch6') = 'radio' | 'okafor'. Check: tools/qa/channel6_check.js */
const C6_LVL = 12, C6_COOL = 15, C6_TRUST = 40;
EXP_DEFS.channel6 = { name: 'Channel 6 Studio', icon: '📺', desc: 'Cameras, cables and a canteen of tins. On air for ninety-six days.', risks: ['medium', 'high'], lock: () => ((S.lvl || 1) >= C6_LVL ? '' : 'Needs Haven level ' + C6_LVL), loot: { mat: [2, 4], cloth: [1, 2], fuel: [1, 2] }, gear: 1.5, lines: ['The squad forces the stage door.', 'Studio B is stacked with pallets of tins.', 'The cameras still have their red lights on.'] };
VM_P.channel6 = [204, 188, 'radio']; VM_SHORT.channel6 = 'Channel 6';
const C6_HAL = '<img src="assets/phone/call/c6_hal.webp" alt="" width="120" height="120" draggable="false" style="display:block;margin:0 auto 6px;border-radius:16px">';   /* the pictures: 39-ITEM-ART.md 2.5, C6 and C7 (made 28 Dec) */
LIVE_CALLS.ch6 = { who: 'Lena', where: 'Channel 6 studio', len: 8, src: null, still: [[0, 'c6_studio']], cap: [{ at: .5, t: "this is the tv station. the newsreader, hal, stayed on air here alone after everyone left. he marked every day on the wall. ninety-six" }] };
EXP_ENC.hal = { title: '📺 HAL', text: C6_HAL + "Hal, the newsreader. He is one of the dead now.", opts: [
  { id: 'fight', label: 'Put him down', chk: 'fight', win: { item: 1, xp: 6 }, fail: 'hurt2', winT: 'Hal is at rest. {got}', failT: 'Hal went down hard: {who} got hurt.' },
  { id: 'leave', label: 'Shut the door on him', safe: true, winT: 'The squad shut the studio door on Hal.' }] };
const c6Store = () => scStore().c6 || null, c6Done = () => !!chose('ch6');
function c6Hour() {   /* from slHour: at level 12 the studio comes on the map, once */
  const C = scStore(); if (C.c6 || (S.lvl || 1) < C6_LVL || S.finale) return; C.c6 = { st: 0 }; vmKnow('channel6'); news('explore', 'New place', 'Channel 6 Studio', () => showExplore()); }
function c6Trip() {   /* from tripUpdate: the first trip to the studio carries the scene */
  const t = S.trip, C = scStore(), G = C.c6; if (!phoneOn() || !t || t.dest !== 'channel6' || c6Done() || C.ask || lnWaveOn() || !t.members.length) return; const c = G || (C.c6 = { st: 0 });
  if (cardOpen() || lockOn() || LV || t.enc) return; if (c.st < 2 && t.phase !== 'out') return;   /* on the way home already: the next trip there carries the scene (c6Home) */
  if (c.st === 0 && t.stage >= 1) { c.st = 1; if (!c.rang && !hvGone('Lena')) { c.rang = 1; liveCall('ch6'); } return; }
  if (c.st === 1) {   /* straight after the call */ c.st = 2; if (expEncounter(t, 'hal')) encPopup(t); return; }
  if (c.st === 2) { c.st = 3; fileAdd('ch6', 4); fileAdd('ch6', 5); t.log.push("Hal's desk diary and the note on his door are in Files."); slAsk('ch6'); } }
function c6Home() { const c = c6Store(); if (c && !c6Done() && c.st && c.st < 3) c.st = 0; }   /* the squad came home before the end: the next trip there carries on (the call rings once) */
const c6Army = (n) => { const F = fac('quar'); F.att = Math.max(-100, Math.min(100, (F.att || 0) + n)); };
SL_ASK.ch6 = () => { const who = hvBy('Lena'), army = facStand('quar'), far = army === 'friend' || (fac('quar').att || 0) + C6_TRUST >= 50;
  return { who, sub: 'From the Channel 6 studio, to you', lines: [[who, 'the radio man would play every one of these. or we give day 9 to okafor and make her look at what her army did. your call']], opts: [
    { id: 'radio', label: '"Give the tapes to the radio."', gain: chose('paper') === 'amy' ? 'The small camps come, if Moth reads' : chose('paper') === 'nobody' ? 'The small camps stand with you' : 'The small camps come on the Loudest Night', lose: army ? "The army's trust cools" : '', fn: () => { if (facStand('quar')) c6Army(-C6_COOL); } },
    { id: 'okafor', label: '"Give day 9 to Okafor."', gain: far && army !== 'enemy' ? "The army's trust. Her squad on the Loudest Night" : "The army's trust", lose: "The camps don't come", fn: () => { const F = fac('quar'); F.met = true; c6Army(C6_TRUST); } }] }; };
