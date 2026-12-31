/* ---------------- 3D.67 Medic field aid. A Medic patches the hurt where they stand and gets the downed back on their feet, but only so far:
   a field dressing heals to 60% at most (3D.286: 75%, see PATCH_CAP; 60% is now only the limit of a field wound), and someone revived in the field gets up at 30% Wounded (no healing past 60% until a medical
   building treats them). Being downed twice in a day is too serious for the field: the Medic stabilises them (the bleed stops) and carries them in.
   Each treatment uses 1 cloth or 0.1 meds. ---------------- */
const FIELD_CAP = .6, PATCH_TICKS = 240, PATCH_CD = 3600;
/* 3D.286 healing, part 3 (owner, 20 Nov, W130): "rounds fill the gaps". A Medic's round patches to PATCH_CAP (75%; it was 60%) and is for the people who
   cannot go to a medical building: on a shift or a guard post, the building full, or no medical building at all (and anyone at all while a zombie is in
   town, when nobody sets out for care). Someone who can walk to the Tent is left to do that. A field wound still stops at 60% (FIELD_CAP). */
const PATCH_CAP = .75;
const patchCap = (q) => Math.round(q.max * (q.wounded ? FIELD_CAP : PATCH_CAP));
const cantGoCare = (q) => zInTown() || onShift(q) || postActive(myPost(q)) || !careRoom(q);
/* 3D.285 healing, part 2 (owner, 20 Nov, W130): "the tent first". With no zombie in town, anyone under TENT_PCT of their health (or with a field wound)
   walks to a medical building that has room, in free time or between jobs, and stays until fully healed. People on a shift or a guard post do not go
   (the Medic's rounds are for them); during danger the old bars for leaving work (60% / 50%) still decide. */
const TENT_PCT = .8, TENT_STAYS = 12;
const wantsCare = (s) => (s.hp < s.max * TENT_PCT || s.wounded) && s.hp > 0 && s.hunger < 100 && s.thirst < 100;
function careRoom(s) { const b = chooseFacility(s, false, 'injury'); return b && needScore(s, b) > -900 ? b : null; }   /* a medical building this person can use now: standing, room left, a way there */
function goCare(s) { if (!wantsCare(s) || zInTown()) return false; const b = careRoom(s); if (!b) return false; s.facility = b; s.mode = 'goFacility'; s.stateTicks = 9999; s.dest = null; s.path = null; s.stays = 0; s.why = `${s.wounded ? 'Wounded' : 'Hurt'} → ${DEFS[b.type].name}`; return true; }
const MEND_PCT = .02;   /* 3D.284: the slow mend: this share of full health each game hour with no zombie in town */
const zNear = (p, r) => S.z.some((z) => z.hp > 0 && !z.human && dist(z.w, p) < r);
function patchSupply(dry) { if ((S.cloth || 0) >= 1) { if (!dry) { S.cloth -= 1; flow('cloth', 'Field aid', -1); } return true; } if ((S.meds || 0) >= .1) { if (!dry) { S.meds = Math.round((S.meds - .1) * 1000) / 1000; flow('meds', 'Field aid', -.1); } return true; } return false; }
const injuryTrip = (q) => ['goFacility', 'useFacility'].includes(q.mode) && q.facility && facilityRules[q.facility.type] && facilityRules[q.facility.type].need === 'injury';
/* 3D.287 healing, part 4 (owner, 20 Nov, W130): the Medic on shift at a medical building. They stay while someone is in it, in care there, or on the
   way to it (walking or being carried); when it is empty they do rounds. With two or more Medics one always stays: a Medic with no medical shift does
   the rounds and the one at the building stays in; if every Medic staffs a medical building, the first of them stays and the others go out when theirs is empty. */
const medPost = (s) => !!(s.post && s.post.staff === s && facilityRules[s.post.type] && facilityRules[s.post.type].need === 'injury');
const medBusy = (b) => facilityUsers(b) > 0 || S.sv.some((q) => (q.mode === 'hospital' && (q.careAt === b || (!q.careAt && medSite() === b))) || (q.mode === 'rescueCarry' && q.careTo === b));
function shiftRounds(s) {
  if (!medPost(s) || medBusy(s.post)) return false;
  const others = S.sv.filter((q) => q !== s && q.job === 'Medic' && q.hp > 0 && !['down', 'hospital', 'away', 'errand'].includes(q.mode)); if (!others.length) return true;
  if (others.some((q) => !(medPost(q) && onShift(q)))) return false;   /* someone else does the rounds */
  return others.some((q) => q.id < s.id && q.mode === 'work');   /* all at medical buildings: the first stays in */
}
function medicFindPatient(s) {
  if (s.job !== 'Medic' || s.hp < s.max * .5 || (onShift(s) && !shiftRounds(s)) || s.carriedLoot || !patchSupply(true)) return null;
  let best = null, bd = 14;
  for (const q of S.sv) { if (q === s || q.hp <= 0 || q.hp >= patchCap(q) || (q.aidBy && q.aidBy.mode === 'fieldAid' && q.aidBy.aidTo === q) || (q.patchT && tick - q.patchT < PATCH_CD) || injuryTrip(q)
      || ['down', 'hospital', 'away', 'errand', 'chase', 'attack', 'recover', 'rescueTo', 'rescueCarry', 'fieldAid', 'hide', 'hiding'].includes(q.mode) || (insideBuilding(q) && q.mode !== 'work') || q.sleeping || !cantGoCare(q)) continue;   /* 3D.286: a worker on shift indoors is seen at the door */
    const d = dist(s.w, q.w); if (d < bd && !zNear(q.w, 5)) { bd = d; best = q; } }
  return best;
}
function startAid(s, q, kind) { s.mode = 'fieldAid'; s.aidTo = q; s.aidKind = kind; q.aidBy = s; s.aidT = 0; s.path = null; s.dest = null; s.target = null; s.facility = null; s.activity = null; s.purpose = null;
  if (kind === 'revive') { q.stable = true; }   /* pressure on the wound: the bleed stops while they work */
  s.why = kind === 'patch' ? `Patching up ${q.name}` : `Treating ${q.name} where they fell`; }
function endAid(s) { const q = s.aidTo; if (q && q.aidBy === s) q.aidBy = null; s.aidTo = null; s.aidKind = null; s.aidT = 0; if (s.activity === 'Treating') s.activity = null; }
function fieldAidAI(s) {
  const q = s.aidTo, kind = s.aidKind;
  if (!q || !S.sv.includes(q) || (kind === 'patch' ? q.mode === 'down' || q.hp >= patchCap(q) || ['hospital', 'away', 'errand'].includes(q.mode) || injuryTrip(q) : q.mode !== 'down')) {
    if (q && kind === 'revive' && q.rescuer === s) { q.rescuer = null; q.stable = false; } s.rescuing = null; endAid(s); enterFree(s, 30); return; }
  if (kind === 'patch' && (zNear(q.w, 5) || threatOf(s))) { endAid(s); enterFree(s, 60); return; }
  if (kind === 'patch' && s.aidT === 0 && medPost(s) && onShift(s) && medBusy(s.post)) { endAid(s); enterFree(s, 5); s.why = `A patient at the ${DEFS[s.post.type].name}: heading back`; return; }   /* 3D.287: someone set out for the building while the Medic was walking to a round: back to the building (a dressing already begun is finished first) */
  if (kind === 'revive' && zNear(q.w, 2.5)) { endAid(s); q.stable = false; s.carrying = q; q.w = { x: s.w.x, y: s.w.y }; s.mode = 'rescueCarry'; s.path = null; s.careTo = careDest(); s.why = `No time: carrying ${q.name} to safety`; return; }   /* zombies close in: grab them and go */
  const d = dist(s.w, q.w);
  if (d > .95) { s.aidT = 0; s.activity = null;
    /* 3D.181 bug B17: the Medic used to aim for a spot 0.6 tiles from the patient on the Medic's own side. With a fence between them that spot moved
       as the Medic moved (it was measured from where the Medic stood), so the route kept changing and the Medic drifted about or stood at arm's length
       all day, never within reach (0.95). They now walk the real route to the patient and stop as soon as they are within reach. */
    s.arrG = null; let r = followPath(s, q.w, .02); if (r === 'arrived') r = 'fail';
    if (r === 'fail' && (s.aidFail = (s.aidFail || 0) + 1) > 4) { s.aidFail = 0; if (kind === 'revive') { q.rescuer = null; q.stable = false; s.rescuing = null; } endAid(s); enterFree(s, 60); } return; }
  s.moving = false; s.path = null; s.aidFail = 0; s.activity = 'Treating'; if (s.aidT === 0) { s.facing = q.w.x < s.w.x ? -1 : 1; emote(s, '🩹', PATCH_TICKS, true); }
  if (++s.aidT < PATCH_TICKS) return;
  if (!patchSupply(false)) { floats.push({ w: { ...s.w }, t: 'Needs 🧵 or 💊', col: '#ff8a4b', a: 70 });
    if (kind === 'revive') { endAid(s); q.stable = false; s.carrying = q; s.mode = 'rescueCarry'; s.path = null; s.careTo = careDest(); s.why = `Out of dressings: carrying ${q.name} in`; } else { endAid(s); enterFree(s, 60); } return; }
  gainXp(s, kind === 'revive' ? 4 : 2); addBond(s, q, kind === 'revive' ? 6 : 3);
  if (kind === 'patch') { const to = patchCap(q), h = Math.max(0, to - q.hp); q.hp = Math.max(q.hp, to); q.patchT = tick; floats.push({ w: { ...q.w }, t: '+' + h + ' HP 🩹', col: '#7fd35a', a: 70 }); emote(q, '🙏', 90, true); endAid(s); enterFree(s, 40); return; }
  if ((q.downN || 0) >= 2) {   /* too serious for the field: stabilised, then carried in */
    endAid(s); q.stable = true; s.carrying = q; q.w = { x: s.w.x, y: s.w.y }; s.mode = 'rescueCarry'; s.path = null; s.careTo = careDest(); s.why = `${q.name} is stable but needs care: carrying them in`;
    note('routine', `${s.name} stabilized ${q.name} (down twice today: needs a medical bed).`); return; }
  endAid(s); q.hp = Math.max(1, Math.round(q.max * .3)); q.bleed = null; q.warned = false; q.stable = false; q.rescuer = null; q.wounded = !(q.immune || (S.vaccine && rnd() < .5)); s.rescuing = null; enterFree(q, 150); q.why = 'Back on their feet (Wounded)'; emote(q, '🙏', 120, true);
  floats.push({ w: { ...q.w }, t: '🩹 BACK UP', col: '#7fd35a', a: 80 }); statAdd('saved'); SFX('rescued'); hbSaved(s, q); note('routine', `${s.name} got ${q.name} back on their feet. ${q.name} is Wounded until treated at a medical building.`); enterFree(s, 40);
}
function beingCarried(s) { const r = s.rescuer; return !!(r && r.carrying === s && r.mode === 'rescueCarry'); }
function bleedTick(s) {
  if (s.bleed == null) { s.bleed = bleedMax(); s.warned = false; }
  if (beingCarried(s) || s.stable) return;   /* 3D.67: a Medic stabilised them */
  if (!(townHyb('combatmedic') && tick % 2)) s.bleed--;   /* 3D.104 a Combat Medic in town: downed friends bleed out half as fast */
  if (!s.warned && s.bleed <= 1800) { s.warned = true; note('routine', s.name + ' is bleeding out!'); }
  if (s.bleed <= 0) killSurvivor(s, 'bled out');
}
/* ---- Story job 3 (W291; owner, 5 Dec: "That's good next"): bite fever ----
   A person brought down in town may have been bitten (1 in 4; never the immune one; not in a town's first two days). The next morning the fever starts:
   three days in bed, no work, no fighting. A jar of pickles breaks it overnight. Otherwise, on the third morning, 1 in 3 don't wake (1 in 6 with medicine).
   A fever counts as a wounded person in the army's tally (infectionNow). The numbers are placeholders for the Balance chat. */
const FEVER = { p: .10, die: 1 / 3, dieMed: 1 / 6, days: 3, from: 3 };   /* 3D.432 (Balance chat, W292 fix B): 1 in 10 bitten when brought down up close (was 1 in 4); the overnight bot runs had 38 to 68 fevers a town by level 15 */
/* 3D.422 (owner, 5 Dec: "So all zombie has bite attack?" "Yes to what you suggested"): only a zombie that attacks up close can bite: not a human raider, not a spit, a rock, a bullet, fire or a blast */
function bitBy(s) { const b = s.hitBy; return !!b && tick - b.t < 900 && !b.h && b.d <= 1.8; }
function feverRoll(s) { return bitBy(s) && !s.immune && !s.fever && !s.bit && S.day >= FEVER.from && s.hunger < 100 && s.thirst < 100 && rnd() < FEVER.p; }
function feverBed(q) { const b = careDest(); q.careAt = b; if (b) q.w = { ...sitePoint(b) }; q.mode = 'hospital'; q.moving = false; q.dest = null; q.path = null; q.facility = null; q.activity = null; q.target = null; q.stateTicks = 99999; q.careTotal = 99999; q.why = 'Bite fever: in bed'; }
function feverStart(q) { q.bit = false; q.fever = { d: 1, day: S.day }; if (S.fl) q.fl = Math.min(100, flOf(q) + FL.bite); emote(q, '🌡️', 200, true); feverBed(q); const amy = S.sv.find((x) => /^Amy\b/.test(x.name) && x !== q && x.hp > 0); banner(`The Haven · ${amy ? 'Amy: ' : ''}${q.name.split(' ')[0]} has bite fever. Three days`, q); logEvent(`${q.name} has bite fever.`, 'important'); scBite(q);   /* the scene "The first bite": the town's first fever */ }
function feverEnd(q, how) { delete q.fever; if (S.fl && how === 'pick') q.fl = Math.max(0, flOf(q) - FL.bite); q.stateTicks = 0; q.hunger = Math.max(q.hunger || 0, 60); if (how === 'pick') { if (!scBiteEnd(q)) banner(`The Haven · ${q.name.split(' ')[0]}: ${hvVox('', q.name.split(' ')[0], "I feel fine now. I'm starving, though")}`, q); }   /* the first bite: the scene says it, as a bubble and in The Haven */ else banner(`The Haven · ${q.name.split(' ')[0]}'s fever broke on its own`, q); logEvent(`${q.name}'s fever broke${how === 'pick' ? ' overnight: a jar of pickles' : ''}.`, 'important'); }
function feverGive(what, id) { const q = S.sv.find((x) => x.id === id && x.fever); if (!q) return false; const f = q.fever;
  if (what === 'pick') { if (f.pick) return false; if ((S.pickles || 0) < 1) { say('No pickles. Greenwater sells them once they like you more.'); return false; } S.pickles -= 1; f.pick = true; SFX('build'); say(`${q.name.split(' ')[0]} gets a jar of pickles. The fever should break by morning.`); }
  else { if (f.med || f.pick) return false; if ((S.meds || 0) < 1) { say('No medicine.'); return false; } S.meds -= 1; flow('meds', 'Bite fever', -1); f.med = true; SFX('build'); say(`${q.name.split(' ')[0]} gets medicine. It helps. It does not break the fever.`); }
  ui(); return true; }
function feverHand(what, id) { const ok = feverGive(what, id); if (ok) lesKnow('fever', what); return ok; }   /* the player gave it (not Ben, in the scene) */
function feverMorning() {   /* once each morning, with the rations */
  for (const q of S.sv.slice()) { const f = q.fever; if (!f || f.day === S.day) continue; f.day = S.day;
    if (f.pick) { feverEnd(q, 'pick'); continue; }
    f.d++; if (q.mode === 'hospital') q.stateTicks = 99999; else if (q.hp > 0 && q.mode !== 'down' && q.mode !== 'away') feverBed(q);
    if (f.d < FEVER.days) continue;
    if (rnd() < (f.med ? FEVER.dieMed : FEVER.die)) { killSurvivor(q, 'did not wake from bite fever'); }
    else feverEnd(q, 'own'); }
  for (const q of S.sv) if (q.bit && !q.fever && q.hp > 0 && !['down', 'away'].includes(q.mode)) feverStart(q);
}
function feverLine(u) { const f = u.fever, ic = (k) => window.ZHIcons ? ZHIcons.svg(k, 20) : ''; if (!f) return '';
  const can = !f.pick, pk = Math.floor(S.pickles || 0), md = Math.floor(S.meds || 0);
  return `<div class="fvBox"><div class="fvT">${ic('fever')} Bite fever<i>Day ${Math.min(f.d, FEVER.days)} of ${FEVER.days}</i></div><div class="fvBar"><u style="width:${Math.round(Math.min(f.d, FEVER.days) / FEVER.days * 100)}%"></u></div><div class="fvP">In bed. Can't work or fight.</div><div class="fvS">${f.pick ? 'A jar of pickles given. The fever should break by morning.' : f.med ? `Medicine given: 1 in ${Math.round(1 / FEVER.dieMed)} don't wake on the third morning.` : `Without help, 1 in ${Math.round(1 / FEVER.die)} don't wake on the third morning.`}</div></div>`
    + (can ? `<button class="fvB go${pk < 1 ? ' off' : ''}" data-fv="pick" data-id="${u.id}">Give a jar of pickles <small>· you have ${pk}</small></button>` + (f.med ? '' : `<button class="fvB${md < 1 ? ' off' : ''}" data-fv="med" data-id="${u.id}">Give medicine <small>· 1 in ${Math.round(1 / FEVER.dieMed)} instead · you have ${md}</small></button>`) : ''); }
document.addEventListener('click', (e) => { const t = e.target && e.target.closest && e.target.closest('[data-fv]'); if (!t) return; if (feverHand(t.dataset.fv, isNaN(+t.dataset.id) ? t.dataset.id : +t.dataset.id)) { const n = document.getElementById('phNow'), u = S.sv.find((x) => String(x.id) === String(t.dataset.id)); if (n && u) { const box = n.querySelector('.fvWrap'); if (box) box.innerHTML = feverLine(u); } } });
/* ---- Story job 4 (W291; owner, 5 Dec: "Mock up is ok keep the fight worse with someone you know"): getting up after death, and clearing ----
   Every person carries a hidden amount of Freshlock, 0 to 100 (q.fl); the line is at 55. The four start as the story says; newcomers are mostly above the line.
   A day on tins adds 1; a bite adds 15 (pickles that break the fever take it off again); a jar of pickles a day takes off 2; fresh food changes nothing.
   Someone who dies above the line leaves a body that gets up after 3 game hours, inside the walls, unless it is seen to (an hour's work).
   Someone below the line stays down. The bar on a person's page shows from level 10. On in new towns only (S.fl). Numbers: placeholders for the Balance chat. */
const FL = { line: 55, tin: 1, bite: 15, jar: 2, hours: 3, work: 1, show: 10, four: { Marcus: 85, Lena: 45, Ben: 25, Amy: 30 } };
function flOf(q) { if (q.fl == null) { const f = FL.four[(q.name || '').split(' ')[0]]; q.fl = f != null && (q.id || 9) <= 4 ? f : 40 + Math.floor(rnd() * 50); } return q.fl; }
function flMorning() { if (!S.fl) return; const tn = tinsNow(), m = eatMode(), tinDay = m === 'tins' ? tn > 0 || (S.flT0 || 0) > 0 : m === 'fresh' ? S.flT0 != null && tn < S.flT0 : false; S.flT0 = tn; let dry = false;
  for (const q of S.sv) { let v = flOf(q); if (tinDay) v += FL.tin; if (q.jar) { if ((S.pickles || 0) >= 1) { S.pickles -= 1; v -= FL.jar; } else dry = true; } q.fl = Math.max(0, Math.min(100, v)); }
  if (dry && S.flDry !== S.day) { S.flDry = S.day; say('No pickles left for the daily jars.'); } }
function flDeath(s) { const v = flOf(s);
  if (v >= FL.line) { const b = { id: ++S.seq, name: s.name, fem: (() => { try { return window.ZHChars && ZHChars.look(s).sex === 'f'; } catch (e) { return false; } })(), w: { ...(s.w || sitePoint()) }, t: nowH() + FL.hours }; (S.bodies = S.bodies || []).push(b); return b; }
  S.graves = (S.graves || 0) + 1; if (!S.grave1 && (S.lvl || 1) >= FL.show) { S.grave1 = S.day; const n = s.name.split(' ')[0]; setTimeout(() => showEventPopup({ title: `🪦 ${n.toUpperCase()} DIDN'T GET UP`, text: 'They sat with the body until they were sure. Then they dug a grave instead of building a fire. Anyone who dies below the line is buried, and stays down.', buttons: [{ label: 'OK', fn: () => {} }] }), 300); }
  return null; }
function bodySee(id) { const b = (S.bodies || []).find((x) => x.id === id); if (!b || b.by) return false; const q = S.sv.filter((x) => x.hp > 0 && !['down', 'hospital', 'away'].includes(x.mode)).sort((x, y) => dist(x.w, b.w) - dist(y.w, b.w))[0]; if (!q) { say('Nobody is free to see to the body.'); return false; }
  b.by = q.name; b.done = nowH() + FL.work; q.fatigue = Math.min(100, (q.fatigue || 0) + 8); q.why = `Seeing to ${b.name.split(' ')[0]}'s body`; say(`${q.name.split(' ')[0]} is seeing to ${b.name.split(' ')[0]}'s body.`); bodyDraw(); return true; }
function bodyRise(b) { const n0 = S.z.length; spawn(Math.floor(b.w.x), Math.floor(b.w.y), 'walker'); const z = S.z.length > n0 ? S.z[S.z.length - 1] : null; const n = b.name.split(' ')[0];
  if (z) { z.w = { x: b.w.x, y: b.w.y }; z.turned = { name: b.name, fem: b.fem }; z.mode = 'appear'; z.stateTicks = 240; }
  const lena = S.sv.find((x) => /^Lena\b/.test(x.name) && x.hp > 0); banner(`The Haven · ${lena ? 'Lena: ' : ''}${n} got up again. inside the walls!!`); logEvent(`${b.name} got up: nobody saw to the body in time.`, 'important');
  showEventPopup({ now: 1 /* a walker inside the walls cannot wait */, title: `🧟 ${n.toUpperCase()} GOT UP`, text: 'Nobody saw to the body in time. A walker inside your walls, with a name over its head. Your people fight worse against someone they knew.', buttons: [{ label: 'OK', fn: () => {} }] }); }
function bodyTick() { const B = S.bodies; if (!B || !B.length) return; const h = nowH();
  for (const b of B.slice()) { if (b.by) { if (h >= b.done) { S.bodies = S.bodies.filter((x) => x !== b); note('routine', `${b.by.split(' ')[0]} saw to ${b.name.split(' ')[0]}'s body.`); } } else if (h >= b.t) { S.bodies = S.bodies.filter((x) => x !== b); bodyRise(b); } } }
function bodyCard(id) { const b = (S.bodies || []).find((x) => x.id === id); let c = document.getElementById('bdCard'); if (c) c.remove(); if (!b) return; const n = b.name.split(' ')[0], left = Math.max(0, b.t - nowH());
  c = document.createElement('div'); c.id = 'bdCard'; c.innerHTML = `<h3>${esc(n)} is dead</h3><p>${b.by ? esc(b.by.split(' ')[0]) + ' is seeing to the body.' : 'See to the body before it gets up.'}</p>${b.by ? '' : `<p class="s">About an hour's work. ${left < 1 ? 'Less than an hour' : Math.ceil(left) + ' h'} left.</p><button class="fvB go" id="bdGo">See to it now <small>· sends whoever is nearest</small></button>`}<button class="fvB" id="bdNo">${b.by ? 'OK' : 'Later'}</button>`;
  document.body.appendChild(c); const g = c.querySelector('#bdGo'); if (g) g.onclick = () => { bodySee(id); c.remove(); }; c.querySelector('#bdNo').onclick = () => c.remove(); }
function bodyDraw() { let box = document.getElementById('bdBox'); const B = (typeof S === 'object' && S && S.bodies) || [], Z = (typeof S === 'object' && S && S.z || []).filter((z) => z.turned && z.hp > 0);
  if (!B.length && !Z.length) { if (box) box.innerHTML = ''; return; } if (!window.ZH3D || !ZH3D.screenOf) return; if (!box) { box = document.createElement('div'); box.id = 'bdBox'; document.body.appendChild(box); box.addEventListener('click', (e) => { const t = e.target.closest('[data-bd]'); if (t) bodyCard(+t.dataset.bd); }); }
  const h = nowH(), ibR = (document.getElementById('ib') || document.body).getBoundingClientRect(), open = (typeof modalOpen !== 'undefined' && modalOpen) || (document.getElementById('ib') && ibR.height > 40 && ibR.top < innerHeight - 40) || hubOpen; let o = '';
  if (!open) { for (const b of B) { let p; try { p = townXY(b.w.x, b.w.y, .4); } catch (e) { continue; } if (!p) continue; const x = p.x, y = p.y, f = b.by ? Math.max(0, Math.min(1, 1 - (b.done - h) / FL.work)) : Math.max(0, Math.min(1, (b.t - h) / FL.hours)), left = b.t - h;
      o += `<div class="bdMk${b.by ? ' by' : ''}" data-bd="${b.id}" style="left:${Math.round(x - 23)}px;top:${Math.round(y - 52)}px;background:conic-gradient(${b.by ? '#8be28f' : '#E5484D'} 0 ${Math.round(f * 100)}%,rgba(255,255,255,.25) 0)"><i>${window.ZHIcons ? ZHIcons.svg('candle', 22) || '🕯️' : '🕯️'}</i><b>${b.by ? 'seen to' : left < 1 ? '< 1 h' : Math.ceil(left) + ' h left'}</b></div>`; }
    for (const z of Z) { let p; try { p = townXY(z.w.x, z.w.y, 1.9); } catch (e) { continue; } if (!p) continue; o += `<div class="bdNm" style="left:${Math.round(p.x)}px;top:${Math.round(p.y)}px">${esc(z.turned.name.split(' ')[0])}</div>`; } }
  if (box.innerHTML !== o) box.innerHTML = o; }
setInterval(() => { try { if (typeof S === 'object' && S && S.sv) { bodyTick(); bodyDraw(); } } catch (e) {} }, 250);
function flLine(u) { if (!S.fl || (S.lvl || 1) < FL.show) return ''; const v = flOf(u), past = v >= FL.line, days = past ? Math.ceil((v - FL.line + 1) / FL.jar) : 0, pk = Math.floor(S.pickles || 0), n = u.name.split(' ')[0];
  return `<div class="flBox"><div class="flT">Freshlock<i class="${past ? 'bad' : 'ok'}">${past ? 'Past the line' : 'Below the line'}</i></div><div class="flM"><u style="left:${Math.round(v)}%"></u><b style="left:${FL.line}%">the line</b></div><div class="flP">${past ? `If ${esc(n)} dies, ${esc(n)} gets up. A jar of pickles a day brings it down: clear in about ${days} days.` : `If ${esc(n)} dies, ${esc(n)} stays down.`}</div></div>`
    + `<button class="flSw${u.jar ? ' on' : ''}" data-jar="${u.id}"><span>A jar of pickles a day<small>You have ${pk} · one is used each morning</small></span><em></em></button>`; }
document.addEventListener('click', (e) => { const t = e.target && e.target.closest && e.target.closest('[data-jar]'); if (!t) return; const u = S.sv.find((x) => String(x.id) === String(t.dataset.jar)); if (!u) return; u.jar = !u.jar; const w = t.closest('.flWrap'); if (w) w.innerHTML = flLine(u); });
/* Claude's playtest, 24 Dec ("Amy died and the game never told me"): every death has its Farewell card, on a trip too (that was a line in the trip's report).
   What it says is kept in S.obit until the card is answered, so a game closed or reloaded before that shows it again (obitLoad). */
function obitAdd(s, cause, o = {}) { const d = { name: s.name, job: s.job, l: s.l, cause, day: S.day, near: o.near || 0, trip: o.trip || null, b: o.body ? o.body.id : null }; (S.obit = S.obit || []).push(d); obitCard(d, s); }
function obitCard(d, s) {
  const body = d.b != null && (S.bodies || []).find((b) => b.id === d.b && !b.by), n = d.name.split(' ')[0], remain = () => `${S.sv.length} survivor${S.sv.length === 1 ? ' remains' : 's remain'}`, left = remain(), done = () => { S.obit = (S.obit || []).filter((x) => x !== d); if (!S.obit.length) delete S.obit; };
  showEventPopup({ hold: 700, onAnswer: done, due: body ? body.t - 1 : null,   /* it waits for the end of a fight, but not past the last hour in which the body can still be seen to */
    onShow: (o) => { const B = body && (S.bodies || []).find((b) => b.id === body.id && !b.by); o.chips = o.chips.filter((c) => c !== left && !/^See to the body/.test(c)).concat(B ? [`See to the body: ${Math.max(1, Math.ceil(B.t - nowH()))} h before it gets up`] : [], [remain()]); if (body && !B) o.buttons = [{ ...o.buttons[1], label: 'OK' }]; }, stage: { scene: 'sad', head: 'Farewell', icon: '🕯️', badge: d.job + ' Lv.' + d.l, hero: s || null, crowd: s ? others(s) : S.sv.filter((q) => q.hp > 0).slice(0, 2) }, short: /bite fever/.test(d.cause) ? `${n} didn't wake. Bite fever, the third morning.` : d.trip ? `${d.name} did not come back from ${d.trip}.` : `${d.name} has died.`,
    chips: (/bite fever/.test(d.cause) ? ['A jar of pickles breaks it overnight'] : /bled out/.test(d.cause) ? ['Bled out before help came'] : []).concat(body ? [`See to the body: ${Math.max(1, Math.ceil(body.t - nowH()))} h before it gets up`] : [], [left]),
    title: 'LOST: ' + d.name.toUpperCase(), text: `${d.name}, a level ${d.l} ${d.job}, ${d.cause}. ${d.near ? d.near + ' survivors are shaken.' : ''} Their name is added to the memorial in the Town panel.`, gains: left,
    buttons: body ? [{ label: 'See to the body now', fn: () => bodySee(body.id) }, { label: 'Later', fn: () => {} }] : [{ label: 'OK', fn: () => {} }] });
}
function obitLoad() { for (const d of (S.obit || []).slice()) obitCard(d); }
function killSurvivor(s, cause) {
  if (!S.sv.includes(s)) return;
  S.sv = S.sv.filter((q) => q !== s); bondsOnDeath(s); endAid(s); for (const q of S.sv) if (q.aidTo === s) { endAid(q); if (q.mode === 'fieldAid') enterFree(q, 60); }
  S.deaths = (S.deaths || []).filter((d) => d > nowD() - 1); S.deaths.push(nowD());
  if (S.deaths.length >= 2 && !graceOn()) { S.graceUntil = nowD() + 1.5; note('important', '🕯 THE HAVEN MOURNS', { log: 'After so many losses the survivors hold a vigil. The horde pulls back for a while — rebuild your defenses.' }); }
  for (const q of S.sv) { if (q.rescuing === s) { q.rescuing = null; if (['rescueTo', 'rescueCarry'].includes(q.mode)) { q.carrying = null; enterFree(q, 60); } } if (q.target === s) q.target = null; }
  for (const b of world.buildings) if (b.staff === s) b.staff = null;
  if (selected && selected.ref === s) { selected = null; closeP(); }
  for (const sl of SLOTS) { const id = s.eq && s.eq[sl]; if (id && id !== 'pipe') stashAdd(id); }   /* their gear goes back to the stash */
  if (s.pet) { (S.pets = S.pets || []).push(s.pet); s.pet = null; }   /* their pet stays with the town */
  let near = 0;
  for (const q of S.sv) { const close = dist(q.w, s.w) < 6 || (q.job === s.job); const d = close ? 6 : 2; q.sat = Math.max(0, q.sat - d); moodAdd(q, -d, s.name + ' died'); if (close) near++; }
  S.griefUntil = nowH() + 18; for (const q of S.sv) emote(q, '😢', 160, true); barkSomeone('grief', { other: s.name }, { pri: 2 }, s.w);   /* V3D.14 mourning */
  deed('die'); S.fallen = S.fallen || []; S.fallen.push({ name: s.name, job: s.job, l: s.l, day: S.day, cause, trait: s.trait });
  const body = S.fl ? flDeath(s) : null; logEvent(`${s.name} died: ${cause}.`, 'important'); if (fightHold()) { const t = `${s.name.split(' ')[0]} died`; const c = $('critStrip'); if (c && c.classList.contains('in')) banner('🕯 ' + t); else critStrip(t, '🕯', { ...s.w }); heapSay(t); }   /* the Farewell card waits for the end of the fight: said in a word at once */   /* 24 Dec: the event log had no line for a death */
  if (!S.fl && s.w && !insideBuilding(s)) {   /* V3D.21: the dead rise again: a walker in their clothes gets up where they fell (towns from before story job 4) */
    const n0 = S.z.length; spawn(Math.floor(s.w.x), Math.floor(s.w.y), 'walker'); const z = S.z.length > n0 ? S.z[S.z.length - 1] : null;
    if (z) { z.w = { x: s.w.x, y: s.w.y }; z.turned = { name: s.name, fem: (() => { try { return window.ZHChars && ZHChars.look(s).sex === 'f'; } catch (e) { return false; } })() }; z.mode = 'appear'; z.stateTicks = 240;
      note('important', `🧟 ${s.name} rose again as a zombie`, { at: z.w, float: '🧟 TURNED', col: '#a8e07a' }); }
  }
  autoStaff();
  obitAdd(s, cause, { body, near });
  ui();
}

/* 3D.125 review bug 1: people sat at 100 hunger and lost health beside a stocked pantry when the town had no food or water
   building (the daily rations were paid, but hunger only dropped at a food building). Now anyone very hungry or thirsty eats
   or drinks straight from the stores when there is no such building, and nobody ever starves while there is stock. */
function pantry(s) {
  const has = (need) => world.buildings.some((b) => !b.burnt && facilityRules[b.type] && facilityRules[b.type].need === need);
  if (s.hunger >= (has('hunger') ? 97 : 70) && S.food >= 1) { s.hunger = Math.max(0, s.hunger - 40); floats.push({ w: { ...s.w }, t: '🥕', col: '#ffe9b8', a: 60 }); if (!has('hunger') && S.pantryDay !== S.day) { S.pantryDay = S.day; say('People are eating straight from the stores: a Garden Plot or Canteen feeds them better.'); } }
  if (s.thirst >= (has('thirst') ? 97 : 70) && S.water >= 1) { s.thirst = Math.max(0, s.thirst - 40); floats.push({ w: { ...s.w }, t: '💧', col: '#cfe9ff', a: 60 }); }
}
function starve(s) {
  if (s.hunger >= 100 || s.thirst >= 100) {
    s.starveT = (s.starveT || 0) + 1; if (s.starveT % 5 === 0) { s.hp -= 1; floats.push({ w: { ...s.w }, t: '-1', col: '#ff8a4b', a: 55 }); }   // 1 HP per 7.5 s: about 1.4 game days from full HP to collapse
    s.why = (s.thirst >= 100 ? 'Dying of thirst' : 'Starving');
    if (!s.starveWarn) { s.starveWarn = true; note('critical', s.name + ' is ' + (s.thirst >= 100 ? 'dying of thirst' : 'starving'), { key: 'starve', icon: '🥫', at: () => { const q = S.sv.find((v) => v.hunger >= 100 || v.thirst >= 100); return q ? q.w : null; }, live: () => S.sv.some((v) => v.hunger >= 100 || v.thirst >= 100), dyn: () => { const n = S.sv.filter((v) => v.hunger >= 100 || v.thirst >= 100).length; return `${n} survivor${n > 1 ? 's are' : ' is'} starving or dying of thirst · losing HP`; }, acts: [{ label: 'Food', fn: () => showResource('food') }, { label: 'Water', fn: () => showResource('water') }] }); }
  } else s.starveWarn = false;
}
function useBandage(s) {
  if (s.mode !== 'down') return false;
  BANDAGE_COST = researched('medicine') ? 1 : 2; BANDAGE_TICKS = researched('medicine') ? 5400 : 3600;
  if (s.bleed != null && s.bleed > bleedMax() + BANDAGE_TICKS - 600) { say(s.name + '\'s bandage is fresh: another one adds nothing yet.'); return false; }   /* 25 Dec bug hunt: a second bandage took the cloth and added nothing (the timer was at its limit) */
  if ((S.cloth || 0) >= 1) S.cloth -= 1; else if ((S.meds || 0) >= 1) S.meds -= 1; else if (S.mat >= BANDAGE_COST * 2) S.mat -= BANDAGE_COST * 2; else { say('A bandage needs 1 cloth, 1 meds or ' + BANDAGE_COST * 2 + ' scrap.'); return false; }   /* 3D.163 play-test: a town died with 20 meds in store and no cloth; meds now patch a wound too */   /* V3D.25: bandages are cloth; scrap rags cost double */ if (s.bleed == null) s.bleed = bleedMax(); s.bleed = Math.min(s.bleed + BANDAGE_TICKS, bleedMax() + BANDAGE_TICKS); s.warned = false; say('Bandaged ' + s.name + ' · +60 s'); ui(); return true;
}
const routing = () => { let d = 0; for (const q of S.sv) if (q.mode === 'down') d++;   /* speed study (20 Dec): a count, no list (asked for every survivor every tick) */ return d >= 3 || (d >= 2 && S.z.some((z) => z.type === 'boss' && z.hp > 0)); };   /* V2.37: the fight is being lost */
function retreatCheck(s) {
  if (rushOn(s)) return false;   /* the Adrenaline Shot */
  if (s.fleeT > 0) {   /* 3D.459 bug B14: cornered while badly hurt, she fought back, then went on chasing it for the rest of the flee time (an officer at 12% under Recover & Heal). Once nothing is on her, back to hiding */
    if (tick % 15 !== s.i % 15 || lastStand() || s.hp >= s.max * Math.max(5, Math.min(95, retreatPct() + traitRetreat(s))) / 100) return false;
    const z = s.target, onMe = z && z.hp > 0 && z.target === s && dist(z.w, s.w) < .9 && ['zattack', 'zrecover'].includes(z.mode); if (onMe) return false;
    const n = nearestZombie(s); s.target = null; s.path = null;
    if (n) { startHide(s, n); if (s.mode === 'hide') { s.why = 'Badly hurt — ' + s.why; return true; } return false; }
    s.mode = 'free'; s.stateTicks = 30; s.why = 'Retreating, badly hurt'; return true; }
  if (cmdStays(s)) return false;   /* Take command: only a badly hurt fighter falls back (10d-command.js) */
  if (hbBreath(s) || hbCrowd(s)) return true;   /* steps 6 and 9 */
  if (routing() && s.hp < s.max * .7 && !s.rescuing) { const z = nearestZombie(s); if (z) { s.fleeT = 900; s.target = null; s.path = null; startHide(s, z); if (s.mode === 'hide') { s.why = 'The fight is lost: sheltering until it is safe'; return true; } } }
  let on = 0; for (const z of S.z) if (z.hp > 0 && z.target === s && (z.mode === 'zchase' || z.mode === 'zattack' || z.mode === 'zrecover') && dist(z.w, s.w) < 2.5) on++;   /* speed study (20 Dec): the same count without a list (every survivor, every tick, over every zombie) */
  if ((on >= 3 && s.hp < s.max * .6) || (on >= 2 && s.hp < s.max * .45)) {   /* V2.37: two on you and under 45% is enough to fall back */ const keep = S.retreat; S.retreat = 100; const r = retreatCheck2(s); S.retreat = keep; if (r) s.why = 'Outnumbered — falling back to ' + (medSite() ? DEFS[medSite().type].name : 'cover'); return r; }
  return retreatCheck2(s);
}
function retreatCheck2(s) {
  if (s.hp < s.max * (S.retreat === 100 ? 100 : Math.max(5, Math.min(95, retreatPct() + traitRetreat(s) + tkEarly(s)))) / 100) { s.fleeT = 1500; s.target = null; s.path = null; if (s.cmd) s.cmd.force = false; const m = medSite(); if (m) { s.facility = m; s.mode = 'goFacility'; s.stateTicks = 9999; s.dest = null; s.why = (hasT(s, 'cautious') && S.retreat !== 100 ? 'Hurt (Cautious: falls back early)' : 'Badly hurt') + ' → ' + DEFS[m.type].name; } else { const z = nearestZombie(s); if (z) { startHide(s, z); s.why = 'Badly hurt — ' + s.why; } else { s.mode = 'free'; s.stateTicks = 30; s.why = 'Retreating, badly hurt'; } } return true; }
  return false;
}

