/* ---------------- levels 6 to 15: the story places (longer game, step 2, build 3) ---------------- */
/* Owner, 25 Dec: "Yes, trip, call and choice": a story place plays as someone asks to go, they call from the place, and the player decides once.
   The words are the approved ones (22-STORY-TEXTS.md); the three "asks to go" lines are new (shown to the owner with the build).
   Choices kept for later builds: chose('stmarys') = 'come' | 'stay'. Hooks: slHour and slSlow (14b-story-levels.js), the trip home (16-loot-expeditions.js). */
/* one trip at a time: S.sc.go = { id, st } (1 on the way, 2 the call has rung); the question follows the call, also if it could not ring */
const S3_TRIPS = {};
function s3Trip(id, lv, who, ask, hours, why, when) {
  ERRANDS[id] = { out: 'edge', hours, why, done() {} }; S3_TRIPS[id] = { who };
  slScene(id, lv, () => slDay(8, 11) && S.day !== S.nextBoss && !(S.errands || []).length && !S.trip && !S.sc.go && !S.sc.hol && !S.sc.s3w && !!s3Who(who) && (!when || when()), [['say', who, ask]],
    { key: [who], end: () => { S.sc.s3w = { id, who }; s3Wait(S.sc); } });
}
function s3Wait(C) {   /* the one who goes sets out as soon as they can: not hurt, not in a fight, nobody else away */
  const W = C.s3w; if (!W) return; if (!S.sv.some((q) => q.name.split(' ')[0] === W.who && q.hp > 0)) { delete C.s3w; return; } if ((S.errands || []).length || S.trip || C.go || C.hol || fightNear()) return; const q = s3Who(W.who); if (!q) return;
  delete C.s3w; startErrand(W.id, [q]); if (S3_TRIPS[W.id]) C.go = { id: W.id, st: 1 };
}
function s3Who(n) { const q = scWho(hvBy(n)); return q && q.name.split(' ')[0] === n && errandOk(q) && S.sv.filter((x) => x.hp > 0).length > 3 ? q : null; }
function s3Go(C) {
  const G = C.go; if (!G || C.ask) return; if (cardOpen() || lockOn() || LV || fightNear()) return; const e = (S.errands || []).find((x) => x.kind === G.id), T = S3_TRIPS[G.id];
  if (!T) { delete C.go; return; } if (G.st === 1 && e && e.phase === 'away') { if (liveCall(G.id)) G.st = 2; return; }
  if (G.st === 2 || !e) { delete C.go; if (S.sv.some((q) => q.name.split(' ')[0] === T.who && q.hp > 0)) slAsk(G.id); }
}
/* people who come to town as there are beds for them: S.sc.s3q = [{ from, job, l, name, frail }] */
function s3Join(C) {
  const Q = C.s3q; if (!Q || !Q.length) { delete C.s3q; return; } const got = [];
  while (Q.length && newRoom() > 0) { const p = Q[0], q = newcomer(p.job, p.l || 2); if (!q) break; Q.shift(); q.from = p.from; if (p.name) { q.name = p.name; q.last = p.last || q.last; } if (p.nurse) q.nurse = true; if (p.frail) { q.frail = true; q.why = 'Too ill to work'; } got.push(q); if (Q[0] && Q[0].from !== p.from) break; }
  if (!Q.length) delete C.s3q; if (!got.length) return; const from = got[0].from, ill = got.filter((q) => q.frail);
  logEvent(`${got.length === 1 ? got[0].name : got.length + ' people'} from ${from} joined the Haven.`, 'important'); news('town', `${got.length} from ${from} ${got.length === 1 ? 'has' : 'have'} joined`, ill.length ? `${ill.map((q) => q.name).join(' and ')} ${ill.length === 1 ? 'is' : 'are'} too ill to work.` : 'They came in at the gate.');
}
const s3Work = (q) => (q && q.frail ? 0 : 1);   /* too ill to work (slSlow) */
/* ---- level 9: St. Mary's Hospital ---- */
const S3_WARD = '<svg viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice"><rect width="390" height="700" fill="#10161a"/><rect x="0" y="430" width="390" height="270" fill="#1a2227"/>' + Array.from({ length: 4 }, (_, i) => `<g transform="translate(${20 + i * 95},${330 + (i % 2) * 14})"><rect x="0" y="60" width="78" height="150" rx="6" fill="#2c3a40"/><rect x="6" y="66" width="66" height="34" rx="5" fill="#3d4d53"/><path d="M10 110q29-22 58 0v92H10z" fill="#56666b"/></g>`).join('') + '<rect x="150" y="120" width="90" height="150" fill="#0b1013"/><rect x="158" y="128" width="74" height="60" fill="#25343a"/></svg>';
const S3_MEDS = 5, S3_WEEK = 2, S3_PATCH = .3, S3_MARY = "St. Mary's";
LIVE_CALLS.stmarys = { who: 'Lena', where: "St. Mary's Hospital", len: 17, src: null, sc: S3_WARD, still: [[0, 'm1_door']], cap: [{ at: .5, t: "they're in the beds. all of them. don't make a sound" }, { at: 4.5, t: 'these were opened from the inside' }, { at: 8, by: 'Jo Mercer', t: 'Are you real? Say something only a real person would say.' }, { at: 12, by: 'Jo Mercer', t: 'Six patients and me. A year on the pharmacy and the canteen\'s cans. People die in a hospital every night. That night, they got up.' }] };
s3Trip('stmarys', [9, 20], 'Lena', "st mary's still has a light on upstairs. i'm going to look", 6, "Gone to St. Mary's Hospital");
SL_ASK.stmarys = () => ({ who: 'Lena', sub: "From St. Mary's, to you", lines: [['Lena', 'seven of them up here. bring them or leave them. your call']], opts: [
  { id: 'come', label: '"Come with us."', gain: 'Seven people. One is a nurse: your wounded heal faster', lose: "Her patients need medicine every week. Two can't work", fn: () => { const C = S.sc; C.s3q = [...(C.s3q || []), { from: S3_MARY, job: 'Medic', l: 6, name: 'Jo', last: 'Mercer', nurse: 1 }, ...['Farmer', 'Scavenger', 'Engineer', 'Farmer'].map((job) => ({ from: S3_MARY, job })), { from: S3_MARY, job: 'Farmer', frail: 1 }, { from: S3_MARY, job: 'Farmer', frail: 1 }]; C.smDue = S.day + 7; s3Join(C); } },
  { id: 'stay', label: '"Stay. We\'ll bring supplies."', need: { meds: S3_MEDS }, gain: 'A clinic: squads heading east can be patched up there', lose: `A crate of your medicine now (${S3_MEDS}). Nobody joins the town`, fn: () => { S.meds = Math.max(0, (S.meds || 0) - S3_MEDS); flow('meds', "St. Mary's", -S3_MEDS); } }] });
const s3Mary = () => S.sv.filter((q) => q.from === S3_MARY && q.hp > 0), s3Nurse = () => S.sv.some((q) => q.nurse && q.hp > 0 && !['away', 'errand', 'down', 'hospital'].includes(q.mode));
function s3MaryHour(C) {
  if (chose('stmarys') !== 'come') return;
  if (s3Nurse() && !zInTown()) for (const q of S.sv) if (q.hp > 0 && q.hp < q.max && !['down', 'away', 'errand'].includes(q.mode)) q.hp = Math.min(q.max, q.hp + Math.max(1, Math.round(q.max * .02)));   /* the nurse: two in a hundred an hour, on top of what heals already */
  if (C.smDue && S.day >= C.smDue && S.hour >= 9) { C.smDue = S.day + 7; const P = s3Mary().filter((q) => !q.nurse); if (!P.length) { if (!(C.s3q || []).some((x) => x.from === S3_MARY)) delete C.smDue; return; }
    if ((S.meds || 0) >= S3_WEEK) { S.meds -= S3_WEEK; flow('meds', "The patients' week", -S3_WEEK); say(`The patients from St. Mary's had their medicine: ${S3_WEEK} used.`, true); }
    else { for (const q of P) moodAdd(q, -6, 'no medicine this week'); say("No medicine for the patients from St. Mary's this week.", true); } }
}
function s3Clinic(t) {   /* from the trip home: the squad was patched up at St. Mary's on the way */
  if (chose('stmarys') !== 'stay' || !t || !t.members) return; let n = 0; for (const q of t.members) if (q && q.hp > 0 && q.hp < q.max) { q.hp = Math.min(q.max, q.hp + Math.round(q.max * S3_PATCH)); n++; }
  if (n) say("The squad was patched up at St. Mary's on the way home.", true);
}
/* ---- level 13: the leak. Somebody in town has been texting Helix where the barrel is. No leak if the town gave Voss the blood. The raid night
   that follows is the factions build's; it reads chose('leak') ('leave' | 'stay') ---- */
function s3LeakWho() { const f = new Set(Object.keys(HV_CAST)), par = new Set((S.kids || []).flatMap((k) => k.parents || []));
  return S.sv.filter((q) => q.hp > 0 && !f.has(q.name.split(' ')[0]) && !q.immune && !q.denny && !q.frail && !q.nurse && !q.partner && !par.has(q.id) && !par.has(q.name) && !['down', 'hospital', 'away', 'errand'].includes(q.mode)).sort((a, b) => (a.sat || 0) - (b.sat || 0))[0] || null; }
const s3Leak = () => S.sv.find((q) => q.id === S.sc.leak && q.hp > 0) || null;
slScene('leak', [13, 20], () => { const F = (S.fac || {}).helix; return !!(slDone('barrel') && S.day > slDone('barrel') && F && F.met && facOk('helix') && !F.ally && chose('voss') !== 'give' && S.sv.length > 6 && slDay(9, 18) && s3LeakWho()); },
  () => { const q = s3Leak() || s3LeakWho(), n = q ? q.name.split(' ')[0] : 'Someone'; if (q) S.sc.leak = q.id; return [['say', 'Lena', 'somebody in this town has been texting the white vans where the barrel is'], ['say', n, 'Twenty years I ate it. Twenty. They said their treatment would fix me. They said it would fix me.']]; },
  { key: ['Lena'], end: () => { const q = s3Leak() || s3LeakWho(); if (q) { S.sc.leak = q.id; slAsk('leak'); } } });
SL_ASK.leak = () => { const q = s3Leak(), n = q ? q.name : 'They'; if (!q) return { who: hvBy('Amy'), lines: [[hvBy('Amy'), "They're scared of what's in them. I was too, for a year. It's your town."]], opts: [{ label: 'OK' }] };   /* the one it was about is gone: nothing to decide */
  return { who: hvBy('Amy'), lines: [[hvBy('Amy'), "They're scared of what's in them. I was too, for a year. It's your town."]], opts: [
  { id: 'leave', label: 'They leave tonight', gain: 'Mood goes up. No risk', lose: q ? `You lose ${n}` : 'You lose that survivor', fn: () => { const x = s3Leak(); if (x) { S.sv = S.sv.filter((v) => v !== x); if (x.post) releasePost(x.post); for (const b of world.buildings) if (b.staff === x) b.staff = null; for (const sl of SLOTS) { const id = x.eq && x.eq[sl]; if (id && id !== 'pipe') stashAdd(id); } if (x.pet) { (S.pets = S.pets || []).push(x.pet); x.pet = null; } S.left = (S.left || 0) + 1; goneAdd(x); logEvent(`${x.name} left the Haven that night.`, 'important'); } for (const v of S.sv) moodAdd(v, 5, 'the town is safe again'); } },
  { id: 'stay', label: 'They stay, and text what we tell them', gain: `You keep ${q ? n : 'them'}, with a jar a day like Marcus` + (typeof fcBarrelNight === 'function' ? '. They send Helix to the wrong building' : ''),   /* the second half is promised once the Helix raid night exists (the factions build names it fcBarrelNight, or changes this line) */ lose: 'Mood drops for some days', fn: () => { const x = s3Leak(); if (x && S.fl && (S.pickles || 0) >= 1) x.jar = true; if (x) x.leak = 1; S.sc.leakLow = S.day + 3; for (const v of S.sv) moodAdd(v, -4, 'the one who texted Helix stays'); } }] }; };
/* ---- level 12: Rook. The Toll Kings' boss comes himself; he is Lena's brother. Not if their leader was already beaten.
   chose('rook') = 'let' | 'fight'; chose('crown') = 'stay' | 'go' ---- */
const S3_CANS = 40, S3_HORDE = 1.08, S3_LOW = .8;
const s3Toll = () => { const F = (S.fac || {}).toll; return F && F.met && facOk('toll') && !F.beaten ? F : null; };
slScene('rook', [12, 20], () => !!s3Toll() && !s3Toll().ally && slDay(9, 17) && S.day !== S.nextBoss, [['say', 'Lena', 'I know that walk. Take the mask off, Rook.']],
  { key: ['Lena'], end: () => { facText('toll', ['hey sis', "that's why we don't eat them. saw it myself", "food that never goes bad. everybody needs it and I've got it. that's just business", "there's a bed for you here"]); slAsk('rook'); } });
SL_ASK.rook = () => ({ who: 'Lena', lines: [['Lena', "he's my brother. but it's your gate."]], opts: [
  { id: 'let', label: 'Let him ride off', gain: 'The Kings warm up', lose: 'The toll goes on. Hordes a little bigger (they keep selling cans)', fn: () => { facAdd('toll', 20); S.sc.rookCans = 1; } },
  { id: 'fight', label: 'Call the fighters', gain: 'The toll ends now. Their can store is yours', lose: 'The Kings become enemies and raid you. Lena fights worse for a week', fn: () => { const F = fac('toll'), C = S.sc; C.noToll = 1; delete F.tollUp; F.att = -80; F.ally = false; F.revenge = S.day + 2; C.lenaLow = S.day + 7; addLoot({ food: S3_CANS }, "The Kings' can store"); spawnRaid('toll'); } }] });
const s3NoToll = () => !!(S.sc && S.sc.noToll);   /* toll1: no more tolls */
const s3Horde = () => (S.sc && S.sc.rookCans && s3Toll() ? S3_HORDE : 1);   /* bossMob: the Kings keep selling cans, so more of the dead get up */
const s3Fight = (q) => (S.sc && S.sc.lenaLow > S.day && q && q.name.split(' ')[0] === 'Lena' ? S3_LOW : 1);   /* her hits, for a week */
/* Lena · the crown: some days after he rode off, with a boss night inside the next three days */
ERRANDS.crown = { out: 'edge', hours: 72, why: 'With her brother, at the Kings\' fort', done(e, ms) { if (!ms.length) return; const F = fac('toll'), C = scStore(); F.ally = true; F.att = Math.max(F.att || 0, 80); F.war = false; F.revenge = 0; F.leaderDue = false; C.noToll = 1; delete C.rookCans;
  C.s3q = [...(C.s3q || []), ...[0, 1, 2, 3].map(() => ({ from: 'the Kings', job: 'Guard', l: 5 }))]; s3Join(C); logEvent('Lena is home. The Toll Kings are friends for good, and the toll is over.', 'important'); news('town', 'Lena is home', 'The Kings are friends for good. The toll is over.'); } };
slScene('crown', [13, 20], () => chose('rook') === 'let' && !!s3Toll() && !s3Toll().ally && S.day >= slDone('rook') + 4 && S.nextBoss > S.day && S.nextBoss <= S.day + 2 && slDay(8, 12) && !(S.errands || []).length && !S.trip && !S.sc.go && !!s3Who('Lena'), [],
  { key: ['Lena'], end: () => { facText('toll', ["half my riders want to stop selling cans. the other half want my head for saying so. can't hold it alone, sis"]); slAsk('crown'); } });
SL_ASK.crown = () => ({ who: 'Lena', lines: [['Lena', "if I go, you're a fighter short for three days, and there's a boss night in them. say the word and I stay."]], opts: [
  { id: 'stay', label: 'Stay', gain: 'Your best fighter stays on the wall', lose: 'The Kings stay as they are, toll and all', fn: () => {} },
  { id: 'go', label: 'Go. Come back', gain: 'The Kings are friends for good. The toll ends. Four riders join', lose: 'Lena is away three days, with one boss night inside them', fn: () => { S.sc.s3w = { id: 'crown', who: 'Lena' }; s3Wait(S.sc); } }] });
function s3Hour() { const C = scStore(); s3Wait(C); s3Go(C); if (C.s3q) s3Join(C); s3MaryHour(C);
  if (C.leakLow && S.hour === 9) { if (S.day >= C.leakLow) delete C.leakLow; else for (const v of S.sv) moodAdd(v, -3, 'the one who texted Helix stays'); } }
