/* ---------------- "We need paper" (level 15; the Loudest Night, step 4, scene 3) ---------------- */
/* Owner, 28 Dec, on the card "Build 'We need paper' with all three answers, as in the picture?": "Yes, all three answers". The evening after
   the third Banner the four talk it over in the group chat (22-STORY-TEXTS.md, "Banner 3"), Files starts counting the proof ("Proof · k of 3",
   the first row of Papers) and Amy asks who reads it: chose('paper') = 'moth' (the Loudest Night as built, 15e: Moth reads through the
   town's tower; the fight up the Mast in the story card is not built) | 'amy' (Amy reads every line; the small camps don't come; Moth's
   line the morning after is on the ending screen) | 'nobody' (no broadcast and no horde: the button reads "Door to door", Penhallow's
   text is on its card, and her guards come to the wall in three waves, a fight against people, with the town's friends on the wall;
   the ending is the quiet valley). The answer can be changed from the Proof row in Files until the night itself. Not built: the four door-to-door
   scenes (June, Hale, Rook, Okafor). Check: tools/qa/paper_check.js */
const WP_LVL = 15, WP_GUARDS = 2;   /* raiding parties a wave */
slScene('paper', [WP_LVL, 20], () => !S.won && (S.banners || []).length >= 3 && slDay(17, 22), [['tx', 'Amy', 'The plant in Sunnyside is still running. Thousands of people in there, eating it every day.'], ['tx', 'Ben', 'So we tell them.'],
  ['tx', 'Amy', "They won't believe us. I wouldn't. We need paper. The army's contract. The memo I signed. And Sunnyside's own files."], ['tx', 'Moth', "People keep asking me if it's the cans. I don't read rumors on air. Bring me proof and I'll read every word."], ['tx', 'Lena', 'and we trust the ad man with it?']],
  { key: ['Amy'], end: () => slAsk('paper') });
SL_ASK.paper = () => { const who = hvBy('Amy'); return { who, lines: [[who, "It's my name on that memo, and it's your tower. Who reads it?"]], opts: [
  { id: 'moth', label: 'Moth reads it', gain: 'The voice the valley trusts', lose: 'The Loudest Night comes' },
  { id: 'amy', label: 'Amy reads it', gain: 'Nobody else holds your proofs', lose: "The small camps don't come" },
  { id: 'nobody', label: 'Nobody broadcasts', gain: 'No horns, no great horde', lose: "Sunnyside's guards come for you" }] }; };
const wpRoad = () => chose('paper') || 'moth', wpDoor = () => wpRoad() === 'nobody', wpReader = () => (wpRoad() === 'amy' && !hvGone('Amy') ? 'Amy' : 'Moth');
const wpProofs = () => [1, 2, 3].filter(lnProof).length, wpCanChange = () => !!slDone('paper') && !S.ln && !S.finale && !S.won && !scStore().ask;   /* until the night itself (audit, 29 Dec: at level 20 a town with no proof had no way to door to door) */
function wpRow() {   /* the first row of Papers in Files, once the four have talked */
  if (!slDone('paper')) return ''; const R = { moth: 'Moth reads it', amy: 'Amy reads it', nobody: 'Door to door' }[wpRoad()];
  return `<div class="phR flRow" id="wpRow" role="button"><span class="ic">📜</span><span class="tx"><b>Proof · ${wpProofs()} of 3</b><small>${chose('paper') ? R : 'Who reads it?'}</small></span></div>`; }
function wpWire() { const r = $('wpRow'); if (r) r.onclick = () => { if (!wpCanChange()) return say(S.ln || S.finale || S.won ? 'It is decided.' : 'Not now.'); if (fightNear()) return say('Not during a fight.'); closeP(); slAsk('paper'); }; }
function wpAsk() {   /* from lnAsk when nobody broadcasts: the proof goes door to door */
  const hurt = S.sv.filter((q) => q.mode === 'down' || q.mode === 'hospital' || q.hp < q.max * .5).length;
  showEventPopup({ now: 1, title: '🚪 DOOR TO DOOR?', text: `Penhallow: "I understand you've been visiting. How neighbourly. We'll return the call ☀️"<br><b>Her guards come to your wall.</b>`, buttons: [{ label: 'Go', rec: !hurt, fn: () => { if (!signalReady() || lnBusy()) return; S.ln = { d: S.day, st: 'done', door: 1 }; lnNight(); saveGame(); ui(); } }, { label: 'Not yet', rec: !!hurt }] }); }
function wpWave(k) {   /* from lnWave on the door-to-door road: guards, not the dead */
  for (let i = 0; i < WP_GUARDS; i++) { const n0 = S.z.length; spawnRaid('drifters', k >= LNW.waves && i === 0, true); for (const z of S.z.slice(n0)) { z.pg = 1; if (z.kind === 'thief' || z.kind === 'firebug') { z.kind = 'brute'; } if (z.leader) z.name = "Penhallow's captain"; } } }
