/* ---------------- Fort Harlan (level 14; the Loudest Night, step 4, scene 2) ---------------- */
/* Owner, 28 Dec, on the card "Build Fort Harlan as in the picture?": "Yes, build it". The same shape as the Channel 6 studio (21c): at level 14
   the place comes on the map; on the first trip there the patrol is a card with odds, Marcus calls from the chapel (a drawn stand-in), the mess
   card goes into Files, and Marcus asks once about the armory. The words are 22-STORY-TEXTS.md, "Fort Harlan". The second answer goes by
   where the town stands with the army: not an enemy: "Take all of it" (the guns; the army turns on the town) or "Tell Okafor it's here" (a
   third, and her soldiers are better armed on the Loudest Night, 15e); an enemy: "Take all of it" (the guns; Vance comes within the week)
   or "Blow it up" (the army's raids are weaker from then on, spawnRaid). Not built: the General's order and the list of witnesses as papers
   (nobody has written them yet).
   State: S.sc.fh = { st: 0 known, 1 the patrol's card, 2 the call rang, 3 asked }; chose('harlan') = 'take' | 'tell' | 'blow'. Check: tools/qa/fort_harlan_check.js */
const FH_LVL = 14, FH_ALL = { assault: 3, rifle: 3, smg: 2, ammo: 120 }, FH_THIRD = { assault: 1, rifle: 1, ammo: 40 }, FH_WEAK = .75, FH_VANCE = 4;
EXP_DEFS.harlan = { name: 'Fort Harlan', icon: '⛔', desc: 'An army base the army does not talk about. Nobody goes to Harlan.', risks: ['high'], lock: () => ((S.lvl || 1) >= FH_LVL ? '' : 'Needs Haven level ' + FH_LVL), loot: { ammo: [8, 12], meds: [1, 2], mat: [2, 4] }, gear: 2.5, lines: ['A sign on the gate: by order of the General.', 'Dead soldiers walk their rounds, in step.', 'The chapel doors are strapped shut.'] };
VM_P.harlan = [300, 62, 'shield']; VM_SHORT.harlan = 'Fort Harlan';
const FH_CHAPEL = '<svg viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice"><rect width="390" height="700" fill="#0d0c10"/><path d="M135 0h120v210l-60 50-60-50z" fill="#1d2230"/><path d="M195 20v200M150 90h90" stroke="#39425a" stroke-width="5"/><rect y="500" width="390" height="200" fill="#17131a"/>'
  + Array.from({ length: 7 }, (_, i) => `<g transform="translate(${18 + i * 52},${390 + (i % 2) * 8})"><rect width="42" height="118" rx="5" fill="${i === 6 ? '#2b2520' : '#3b2c22'}" stroke="${i === 6 ? '#443c33' : '#6b5a3a'}" stroke-width="2"/><rect x="-3" y="34" width="48" height="8" fill="#a89a52"/><rect x="-3" y="80" width="48" height="8" fill="#a89a52"/></g>`).join('') + '</svg>';
LIVE_CALLS.harlan = { who: 'Marcus', where: 'Fort Harlan, the chapel', len: 8, src: null, sc: FH_CHAPEL, cap: [{ at: .5, t: 'Seven boxes. Six of them knocking.' }, { at: 4.2, by: 'Lena', t: "what's wrong with the seventh" }] };
EXP_ENC.patrol = { title: '🪖 THE PATROL', text: 'Dead soldiers walk their rounds, in step. Marcus: "They\'re still on patrol. Wait for the gap."', opts: [
  { id: 'wait', label: 'Wait for the gap', chk: 'agi', job: { Scavenger: .1 }, win: { xp: 4 }, fail: 'hurt', winT: '{who} found the gap. The squad is in.', failT: 'The patrol turned early and caught {who}.' },
  { id: 'fight', label: 'Fight through', chk: 'fight', win: { ammo: [3, 5], xp: 6 }, fail: 'hurt2', winT: 'The patrol is down: {got}.', failT: 'They fought in step: {who} got hurt.' }] };
const fhDone = () => !!chose('harlan');
function fhHour() { const C = scStore(); if (C.fh || (S.lvl || 1) < FH_LVL || S.finale || S.won) return; C.fh = { st: 0 }; vmKnow('harlan'); news('explore', 'New place', 'Fort Harlan', () => showExplore()); }
function fhTrip() {   /* from tripUpdate: the first trip to the fort carries the scene */
  const t = S.trip, C = scStore(); if (!phoneOn() || !t || t.dest !== 'harlan' || fhDone() || C.ask || !t.members.length) return; const c = C.fh || (C.fh = { st: 0 });
  if (cardOpen() || lockOn() || LV || t.enc) return; if (c.st < 1 && t.phase !== 'out') return;   /* on the way home already: the next trip there carries the scene (fhHome) */
  if (c.st === 0 && t.stage >= 1) { c.st = 1; if (expEncounter(t, 'patrol')) encPopup(t); return; }
  if (c.st === 1) { c.st = 2; if (!c.rang && !hvGone('Marcus')) { c.rang = 1; liveCall('harlan'); } return; }
  if (c.st === 2) { c.st = 3; if (fileAdd('harlan', 1)) t.log.push('A card from the mess hall is in Files.'); slAsk('harlan'); } }
function fhHome() { const c = scStore().fh; if (c && !fhDone() && c.st && c.st < 3) c.st = 0; }
function fhGuns(G) { const got = []; let am = 0; for (const k in G) { if (k === 'ammo') { const a0 = S.ammo || 0; addLoot({ ammo: G[k] }, 'Fort Harlan'); am = (S.ammo || 0) - a0; } else if (ITEMS[k]) { stashAdd(k, G[k]); got.push(`${G[k]} ${ITEMS[k].name}`); } } logEvent(`From Fort Harlan's armory: ${got.join(', ')}, ${am} ammo.`, 'important'); }
const fhWeak = (fk) => (fk === 'quar' && chose('harlan') === 'blow' ? FH_WEAK : 1), fhArmed = () => chose('harlan') === 'tell';   /* spawnRaid; the army's soldiers on the Loudest Night (15e) */
SL_ASK.harlan = () => { const who = hvBy('Marcus'), foe = facStand('quar') === 'enemy', F = fac('quar');
  return { who, sub: "From Fort Harlan's armory, to you", lines: [[who, "Enough in here to arm the town twice over. It isn't ours. Your call."]], opts: [
    foe ? { id: 'take', label: '"Take all of it."', gain: 'The best guns, and ammo', lose: 'Vance comes for them within the week', fn: () => { fhGuns(FH_ALL); F.revenge = S.day + FH_VANCE; } }
      : { id: 'take', label: '"Take all of it."', gain: 'The best guns, and ammo', lose: "The army's friendship", fn: () => { fhGuns(FH_ALL); F.ally = false; F.att = Math.min(F.att || 0, -60); } },
    foe ? { id: 'blow', label: '"Blow it up."', gain: "The army's raids are weaker", lose: 'No guns', fn: () => {} }
      : { id: 'tell', label: '"Tell Okafor it\'s here."', gain: 'A third. Her soldiers come better armed', lose: 'Two thirds of an armory', fn: () => { fhGuns(FH_THIRD); F.met = true; F.att = Math.min(100, Math.max(50, (F.att || 0) + 20)); } }   /* a friend from here on, so her soldiers do come (lnFriendList) */] }; };
