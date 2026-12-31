/* ---------------- V2.23 missions (10 kinds, scaled by rank) and story events with choices ---------------- */
const MISSION_DEFS = [
  { id: 'clear', name: 'Clear the Perimeter', desc: (g) => `Defeat ${g} zombies`, goal: 6, parts: 5, ren: 6, count: () => S.kills },
  { id: 'produce', name: 'Keep the Town Supplied', desc: (g) => `Produce ${g} food and water`, goal: 18, parts: 4, ren: 5, count: () => Math.floor(S.produced) },
  { id: 'build', name: 'Expand the Haven', desc: (g) => `Build ${g} new building${g > 1 ? 's' : ''}`, goal: 1, parts: 4, ren: 5, count: () => S.builtCount, step: .5 },
  { id: 'research', name: 'Push the Science', desc: () => 'Finish a research project', goal: 1, parts: 6, ren: 6, count: () => Object.keys(S.res || {}).length, step: 0, cond: () => bOf('workshop').length && Object.keys(RESEARCH).some((k) => !researched(k)) },
  { id: 'train', name: 'Training Regime', desc: (g) => `Train ${g} stat point${g > 1 ? 's' : ''}`, goal: 2, parts: 5, ren: 6, count: () => S.trainPts || 0, cond: () => ['gym', 'library', 'lounge', 'range', 'track', 'sparring'].some((t) => bOf(t).length) },
  { id: 'raiders', name: 'Bandit Hunt', desc: (g) => `Defeat ${g} raider${g > 1 ? 's' : ''}`, goal: 2, parts: 7, ren: 7, count: () => S.raiderKills || 0, step: .4, cond: () => S.day >= 3 },
  { id: 'expedition', name: 'Into the Wasteland', desc: () => 'Finish a trip', goal: 1, parts: 5, ren: 6, count: () => S.expCount || 0, step: 0, cond: () => S.sv.length >= 5 },
  { id: 'friends', name: 'Community Spirit', desc: () => 'Two people become friends', goal: 1, parts: 4, ren: 6, count: () => S.friendsMade || 0, step: 0, cond: () => S.sv.length >= 4 },
  { id: 'stockpile', name: 'Full Pantry', desc: (g) => `Hold ${g} food, ${g} water`, goal: 40, parts: 5, ren: 5, state: () => Math.min(S.food, S.water), step: .15, cond: () => supplyCap() >= 50 },
  { id: 'seal', name: 'Close the Gaps', desc: () => 'Close the walls', goal: 1, parts: 6, ren: 7, state: () => (Wd.perimeter(world).sealed ? 1 : 0), step: 0, cond: () => wallsMine() && wallCount() >= 8 && !Wd.perimeter(world).sealed },
];
function beginMission(id = null) {
  const pool = MISSION_DEFS.filter((m) => (!m.cond || m.cond()) && (!S.lastMission || m.id !== S.lastMission)), d = (id && MISSION_DEFS.find((m) => m.id === id)) || pool[Math.floor(rnd() * pool.length)] || MISSION_DEFS[0];
  const sc = 1 + (d.step ?? .5) * Math.max(0, S.rank - 1), goal = Math.max(1, Math.round(d.goal * sc)), rs = 1 + .35 * Math.max(0, S.rank - 1);
  S.mission = { id: d.id, name: d.name, desc: d.desc(goal), goal, rewardParts: Math.round(d.parts * rs), rewardRen: Math.round(d.ren * rs), progress: 0, start: d.count ? d.count() : 0 };
  S.lastMission = d.id; if (!QS.has('shlab')) say('Mission: ' + d.name + ' — ' + S.mission.desc, true); ui();   /* overnight 20 Dec: no town mission toast over the Stronghold test */
}
const missionNext = () => { if (!S.mission && !guideActive()) beginMission(); };
function missionProgress() {
  stageCheck(); const m0 = S.mission, d0 = m0 && MISSION_DEFS.find((q) => q.id === m0.id);
  if (S.stage < 2) { if (d0 && m0.start !== undefined) m0.progress = Math.max(0, Math.min(m0.goal, d0.state ? d0.state() : d0.count() - m0.start)); return; }   /* it counts from the start; it pays once the first walkers are down */
  const inGuide = guideActive(); if (inGuide) guideProgress();
  if (inGuide && !S.mission) return;   /* the day 1 mission counts and pays during the guide (27 Dec, playtest: it stood at 0/6); the next one comes when the guide is done */
  if (!S.mission || !MISSION_DEFS.some((d) => d.id === S.mission.id)) { beginMission(); return; }
  const m = S.mission, d = MISSION_DEFS.find((q) => q.id === m.id); if (m.start === undefined) m.start = d.count ? d.count() : 0;   /* old saves */
  m.progress = Math.max(0, Math.min(m.goal, d.state ? d.state() : d.count() - m.start));
  if (m.progress >= m.goal) { S.mat += m.rewardParts; S.wood = Math.min(matCap(), (S.wood || 0) + m.rewardParts); flow('mat', 'Mission rewards', m.rewardParts); flow('wood', 'Mission rewards', m.rewardParts); screenToast('+' + m.rewardParts + ' SCRAP · mission reward'); renownGain(m.rewardRen, m.name); screenToast('MISSION COMPLETE · ' + m.name); questFlash(); SFX('reward'); S.mission = null; setTimeout(missionNext, 1200); }
}
function medicTreats(k) {   /* 27 Dec (playtest: "everyone is treated", and the fever stayed): the visit gives health only, and the card says who still has a fever */
  for (const q of S.sv) q.hp = Math.min(q.max, q.hp + q.max * k); const F = S.sv.filter((q) => q.fever).map((q) => esc(q.name.split(' ')[0]));
  return F.length ? `Everyone is patched up. ${F.join(', ')} still ${F.length > 1 ? 'have' : 'has'} bite fever.` : 'Everyone is treated before the medic moves on.';
}
/* 3D.104 factions */
const FACTIONS = { toll: { name: 'The Toll Kings', icon: '👑', desc: 'A warlord gang that taxes the highway. Mostly melee.' }, green: { name: 'Greenwater Commune', icon: '🌿', desc: 'Farmers by the river. Friendly; they trade and ask for help.' },
  foundry: { name: 'The Foundry', icon: '🏭', desc: 'A rival town that makes its own heavy gear. Good customers; they remember a bad deal.' }, quar: { name: 'Quarantine Command', icon: '🪖', desc: 'What is left of the army. They watch how sick your town is.' }, helix: { name: 'Helix Biotech', icon: '🧬', desc: 'The company that says it had nothing to do with it. They want one of your people.' }, hollow: { name: 'The Hollow', icon: '🕯', desc: 'A cult that walks inside the hordes and whispers to the unhappy. No deals.' } };
function fac(k) { S.fac = S.fac || {}; return (S.fac[k] ||= { att: k === 'green' ? 10 : k === 'toll' ? -20 : 0, met: false }); }
const facOk = (k) => !(fac(k).goneUntil > S.day);
function facAttText(a) { return a >= 60 ? 'Friendly' : a >= 25 ? 'Warm' : a > -25 ? 'Wary' : a > -60 ? 'Hostile' : 'At war'; }
function factionsHtml() { return crisisCard() + `<div class="card"><b>🎯 Stronghold practice</b><div class="sm">Try the squad controls on any stronghold or faction camp. Nothing is lost.</div><button class="act" id="shPrac">Practice</button></div>` + `<div class="card"><b>Raids</b><div class="sm">Hit a faction camp with up to ${shCap(true)} people: steal their stockpile, free their prisoners or take out their leader. They will remember.</div><div class="row" style="gap:6px;flex-wrap:wrap">${['raid_toll', 'raid_green', 'raid_foundry', 'raid_quar', 'raid_helix', 'raid_hollow'].filter((k) => k === 'raid_toll' || k === 'raid_green' || ((S.fac || {})[EXP_DEFS[k] && SH_DEFS[k].raid] || {}).met).map((k) => `<button class="act" data-raid="${k}" ${expLocked(k) ? 'disabled' : ''} title="${esc(expLocked(k))}">${EXP_DEFS[k].icon} ${EXP_DEFS[k].name.replace('Raid: ', '')}${expLocked(k) ? ` <small>(${esc(expLocked(k))})</small>` : ''}</button>`).join('')}</div></div>` + `<div class="card"><b>Factions</b>${Object.entries(FACTIONS).map(([k, F]) => { const f = (S.fac || {})[k]; return `<div class="row" style="gap:6px;margin-top:3px"><span>${F.icon}</span><span class="sp"><b>${F.name}</b><br><small>${f && f.met ? `${facAttText(f.att)} (${Math.round(f.att)})${f.ally ? ' · ally' : ''}${f.goneUntil > S.day ? ` · beaten, regroup day ${f.goneUntil}` : ''}${k === 'foundry' && !f.ally ? ` · renown: them ${Math.round(f.ren || 0)}, you ${Math.round(S.ren)}` : ''}${k === 'quar' ? ` · infection ${Math.round(f.inf || 0)}%${S.cordon > S.day ? ` · cordon until day ${S.cordon}` : ''}` : ''}${k === 'helix' && f.immune ? ` · they want ${esc(f.immune)}${f.taken ? ' (taken)' : ''}` : ''}${k === 'hollow' ? ` · their interest ${Math.round(f.int || 0)}%` : ''}` : 'Not met yet'} · ${F.desc}</small>${askBtns(k, 'act')}</span>${k === 'quar' && f && f.met && (f.inf || 0) >= 20 ? `<button class="act" id="quarClean" style="flex:0 0 auto;margin:0" ${(S.meds || 0) < 3 ? 'disabled' : ''}>Clean up · 💊 3</button>` : ''}</div>`; }).join('')}</div>`; }
function allyDaily() { for (const k of ['toll', 'green', 'foundry', 'quar', 'helix', 'hollow']) { const F = (S.fac || {})[k]; if (F && F.revenge && S.day >= F.revenge && !bossNear() && !hxToday() && !quietOn()) {   /* 3D.252: not on a boss day or the day before; it waits */ F.revenge = 0; if (!(F.goneUntil > S.day)) { radio(k, rLine(k + 'Rev'), { level: 'important' }); banner(`${FACTIONS[k].icon} ${FACTIONS[k].name.replace(/^The /, '').toUpperCase()} AT THE GATE`); spawnRaid(k); } } }
  fdDaily(); foundryDaily(); qrDaily(); quarDaily(); helixDaily(); hollowDaily();   /* 3D.114 raids have consequences */
  const g = (S.fac || {}).green; if (g && g.ally && S.day % 4 === 0) { ftkGift({ k: 'green', line: 'greenGift', key: 'gift', more: '🥕 +6 &nbsp; 💧 +6', food: 6, water: 6 }); } const t = (S.fac || {}).toll; if (t && t.goneUntil && t.goneUntil === S.day) { t.goneUntil = 0; t.att = -40; t.defied = 0; t.str = .6; radio('toll', rLine('tollBack'), { level: 'important', more: 'The Toll Kings have regrouped on the highway, weaker than before.' }); } }
/* ======================= 3D.137 THE FOUNDRY (the rival town; first of the four missing factions) =======================
   A town like yours that makes heavy gear. It starts as a customer: it buys wood and stone and pays in steel, and at attitude 50 offers to be
   sister towns (an Alliance Banner and a crate every 5 days). But it keeps score: it has a renown of its own that grows every day, and when
   the Haven pulls ahead it turns jealous. Jealous means saboteurs at night (water spoiled, scrap stolen, a wall section cut), which a manned
   guard post or a dog can catch. At -60 it is war: armoured raids every 4 days, the Forgemaster himself in every third. Beat him (at your
   gate or in their yard) for a Victory Banner; or buy a truce; or stay behind them on purpose. */
const FOUNDRY_GEAR = ['kevlar', 'riot', 'military', 'plate', 'riothelm', 'hardhat', 'shotgun', 'rifle', 'sledge', 'katana'];
const foundryGear = () => facGear('foundry');   /* 3D.147 tiered */
/* Story build list, the factions (W291): the Foundry's prices. Hale sells a piece of Foundry gear for scrap, one piece every three days, and the price
   follows the standing: a friend pays 10 scrap, neutral 16, an enemy 28 ("high prices"). At war or beaten there is no sale. Buying warms them a little (+2).
   The numbers are Claude's pick, by the owner's permission of 8 Dec ("Yes, use Claude's picks"); to change after test play if he wants. */
const STEEL_PRICE = { friend: 10, neutral: 16, enemy: 28 }, STEEL_DAYS = 3;
function steelPrice() { return STEEL_PRICE[facStand('foundry')] || 0; }
function steelOk() { const F = (S.fac || {}).foundry; return !!F && F.met && !F.war && facOk('foundry') && steelPrice() > 0; }
function steelWait() { return Math.max(0, (fac('foundry').stNext || 0) - S.day); }
function buySteel() { if (!steelOk()) return false; const c = steelPrice(), w = steelWait(); if (w > 0) { say(`The Foundry's next piece is ready in ${w} day${w === 1 ? '' : 's'}.`); return false; } if (!canPay({ mat: c })) { say(`A piece of Foundry gear costs ${c} scrap.`); return false; }
  const F = fac('foundry'), id = foundryGear(); payCost({ mat: c }); flow('mat', 'Foundry gear', -c); F.stNext = S.day + STEEL_DAYS; stashAdd(id); facAdd('foundry', 2); SFX('build'); say(`${ITEMS[id].name} from the Foundry, in the stash.`); ui(); return id; }
const facAdd = (k, n) => { const F = fac(k); F.att = Math.max(-100, Math.min(100, (F.att || 0) + n)); return F; };
function foundryDaily() {
  const F = (S.fac || {}).foundry; if (!F || !F.met) return; if (F.goneUntil && F.goneUntil === S.day) { F.goneUntil = 0; F.att = -30; F.war = false; F.ren = Math.round(S.ren * .7); radio('foundry', rLine('foundryBack'), { level: 'important' }); } if (F.goneUntil > S.day) return;
  if (F.ally) { if (S.day % 5 === 0) { const id = foundryGear(); ftkGift({ k: 'foundry', line: 'foundryGift', key: 'fgift', more: `⚙ +6 and a ${ITEMS[id].name} for the stash.`, item: id, mat: 6 }); } return; }
  F.ren = (F.ren || 0) + 5 + (S.lvl || 1) * .6;   /* their town grows too */
  /* 3D.138 owner: it felt wrong that more renown made them hate you. A famous Haven earns respect (+1 a day up to 40 while you lead);
     they turn hostile over how you treat them: orders refused or overcharged, their people poached, their yard raided. */
  if (S.ren > F.ren && F.att < 40 && F.att > -25) { facAdd('foundry', 1); if (!F.jealSaid || S.day - F.jealSaid >= 8) { F.jealSaid = S.day; radio('foundry', rLine('foundryJeal'), { key: 'fjeal', more: `The Foundry keeps score. Their renown is ${Math.round(F.ren)}, yours is ${Math.round(S.ren)}. While you lead, they respect you a little more each day.` }); } }
  if (F.att <= -60 && !F.war) { F.war = true; F.warNext = S.day + 1; F.warN = 0; radio('foundry', rLine('foundryWar'), { level: 'important', more: 'The Foundry has declared war. Expect armored raids every few days until their Forgemaster falls or you buy a truce.' }); }
  if (F.war && S.day >= (F.warNext || 0)) { F.warNext = S.day + 4; F.warN = (F.warN || 0) + 1; F.raidAt = S.day; }
  else if (!F.war && F.att <= -25 && S.day >= (F.sabNext || 0)) { F.sabNext = S.day + 3; F.sabAt = S.day; }
}
function foundryHour() {
  const F = (S.fac || {}).foundry; if (!F || !F.met || F.goneUntil > S.day) return;
  if (F.raidAt === S.day && (bossNear() || hxToday())) F.raidAt = S.day + 1;   /* 3D.252 (W172): no raid on a boss day or the day before, it moves a day */
  if (F.raidAt === S.day && S.hour >= FD.hour && quietOn()) F.raidAt++;   /* half the town is down: a day later */
  if (F.raidAt === S.day && S.hour >= FD.hour) { F.raidAt = 0; banner('🏭 THE FOUNDRY MARCHES IN'); spawnRaid('foundry', F.warN % 3 === 0); }
  foundryCaught();
  if (F.sabAt === S.day && S.hour === 2) { F.sabAt = 0; foundrySabotage(); }
}
/* a choice that depends on the room or the store is worked out when the card opens (get), not when it is made: it may have waited for the end of a fight */
function foundryCaught() {   /* kept until it is answered (F.caught, 2: the dogs): it may wait for the end of a fight, and the town may be closed before that */
  const F = fac('foundry'), dog = F.caught === 2; if (!F.caught || eventQueue.some((e) => e.caught) || (modalOpen && curEv && curEv.caught)) return;
  showEventPopup({ caught: 1, onAnswer: () => { delete F.caught; }, title: '🏭 CAUGHT AT THE FENCE', text: `${dog ? 'The dogs' : 'The night watch'} caught someone in Foundry overalls with a saw and a very poor excuse.`, buttons: [
    { label: 'Send them home with a warning', fn: () => { facAdd('foundry', 12); renownGain(3, 'Mercy'); result('🏭 SENT HOME', 'They leave quickly. Word gets back that the Haven plays fair.', 'The Foundry cools down a little'); } },
    { get label() { return newRoom() <= 0 ? `Offer them a job · no room (${popText('/')})` : 'Offer them a job'; }, get disabled() { return newRoom() <= 0; }, fn: () => { const v = newcomer('Engineer', 3); facAdd('foundry', -12); result('🏭 A NEW ENGINEER', v ? `${v.name} thinks about it for one second and stays. The Foundry is furious.` : 'There was no room after all.'); } },
    { label: 'Ransom them back', fn: () => { S.mat += 15; facAdd('foundry', -5); ui(); result('🏭 PAID IN STEEL', 'The Foundry pays up, through gritted teeth.', '⚙ +15'); } }] });
}
function foundrySabotage() {
  const F = fac('foundry'), watch = (S.posts || []).some((p) => p.cur) || S.sv.some((q) => q.purpose === 'patrol' && q.hp > 0), dog = S.sv.some((q) => q.pet && q.pet.kind === 'dog'), light = anyPowered('floodlight');
  const caught = rnd() < (watch ? .55 : .1) + (dog ? .25 : 0) + (light ? .15 : 0);
  if (caught) { facAdd('foundry', -2); F.caught = dog ? 2 : 1; return foundryCaught(); }
  facAdd('foundry', -4); const r = rnd(); let what;
  if (r < .34 && S.water > 6) { const n = Math.round(S.water * .35); S.water -= n; what = `Somebody tipped lamp oil into the water. 💧 −${n}`; }
  else if (r < .67 && S.mat > 8) { const n = Math.min(20, Math.round(S.mat * .25)); S.mat -= n; what = `The scrap pile is lighter this morning. ⚙ −${n}`; }
  else { const ws = allWalls().filter((w) => !w.broken && w.type !== 'gate'); if (ws.length) { const w = ws[Math.floor(rnd() * ws.length)]; heapDrop(w); w.hp = 0; w.broken = true; Wd.bump(world); what = 'A section of the wall was cut through in the night.'; } else { const n = Math.min(10, Math.round(S.mat * .2)); S.mat -= n; what = `Tools went missing. ⚙ −${n}`; } }
  ui(); radio('foundry', rLine('foundrySab'), { level: 'important', title: 'Sabotage', more: `${what}<br><br>Nobody was on watch. A manned guard post, a dog or a Floodlight makes a saboteur much easier to catch.` });
}
/* ======================= 3D.138 QUARANTINE COMMAND, HELIX BIOTECH, THE HOLLOW (the other three missing factions) =======================
   Same depth as the Foundry: each tests a different part of the town, has a radio voice, story cards, a hostile and (except the Hollow)
   a friendly ending, raids on the Haven and a camp of its own to raid.
   - Quarantine Command watches an INFECTION number (wounded and hurt people and deaths push it up; medical buildings and Medics pull it down).
     Clean town: a supply drop every 5 days, and at attitude 50 Safe Zone status (Alliance Banner, weekly crate, a soldier joins).
     Sick town: a warning at 40, a cordon (no trips) at 60, and at 80 one day to fix it before they burn a building.
   - Helix Biotech wants one survivor who shrugged off a bite. Give blood for research and gear (friendly), or refuse: retrieval teams come
     for that survivor, and if they carry them off the only way back is a raid on the field lab. Refuse long enough and the Stalker hunts
     for three nights; killing it gives the vaccine (field wounds half as often).
   - The Hollow cannot be dealt with. Their interest rises with unhappy survivors and deaths. They whisper to the unhappy (who may walk out
     and leave a gate cut open), walk a Shepherd in with the night horde (extra waves until he is killed), and finally bring the Alpha. */
const FAC_RAID = { foundry: { hp: 1.35, lead: 'The Forgemaster' }, quar: { hp: 1.25, pw: 1.25, lead: 'Captain Vance' }, helix: { hp: 1.5, pw: 1.2, lead: 'The Handler' }, hollow: { hp: .9, pw: 1.1, lead: 'The Shepherd' } };
const FAC_GEAR = { foundry: FOUNDRY_GEAR, quar: ['military', 'army', 'assault', 'rifle', 'tactical', 'swatarmor', 'kneepads', 'walkie'], helix: ['hazmat', 'gasmask', 'swatarmor', 'smg', 'assault', 'headlamp', 'medpouch', 'goggles'], hollow: ['ghillie', 'machete', 'cleaver', 'bandana', 'charm', 'spiked', 'hatchet'] };
/* 3D.147 faction gear tiers: beat a faction's leader (or become allies) and their better kit starts turning up, in their camps, their gifts and their trades */
const FAC_TIER = {
  toll: [['roadsign', 'spiked', 'biker', 'bikehelm', 'marbles'], ['smokebomb', 'riot', 'thorns', 'airhorn', 'sheriff', 'revolver', 'football', 'kevlar'], ['magnum', 'riothelm', 'plate', 'shotgun', 'harpoon']],
  green: [['harmonica', 'thermos', 'bow', 'raincoat', 'hoodie', 'strawhat', 'shovel'], ['crossbow', 'scythe', 'pitchfork', 'leather', 'hikerpack', 'medpouch'], ['crossbow', 'ghillie', 'toolbelt', 'dogtags']],
  foundry: [['lantern', 'hardhat', 'hatchet', 'kneepads', 'leather', 'toolbelt'], ['sledge', 'exting', 'nailgun', 'chainsaw', 'bandolier', 'riot', 'shotgun', 'riothelm', 'kevlar'], ['plate', 'military', 'katana', 'rifle']],
  quar: [['army', 'kneepads', 'walkie', 'rifle', 'detector'], ['smokebomb', 'kevlar', 'shield', 'flaregun', 'tactical', 'military', 'revolver'], ['assault', 'swatarmor', 'bombsuit', 'swathelm']],
  helix: [['headlamp', 'medpouch', 'gasmask', 'goggles'], ['adrenaline', 'hazmat', 'defib', 'smg', 'tactcap'], ['swatarmor', 'assault', 'swathelm']],
  hollow: [['alarmclock', 'bandana', 'cleaver', 'hatchet', 'charm'], ['machete', 'iceaxe', 'ghillie', 'spiked'], ['axe', 'katana', 'dogtags']],
};
const facTier = (k) => { const F = (S.fac || {})[k] || {}; return Math.min(2, (F.beaten || 0) + (F.ally ? 1 : 0)); };
const facPool = (k) => { const T = FAC_TIER[k]; if (!T) return (FAC_GEAR[k] || FOUNDRY_GEAR).filter((id) => ITEMS[id]); const t = facTier(k), top = T[t].filter((id) => ITEMS[id]); return rnd() < .6 && top.length ? top : T.slice(0, t + 1).flat().filter((id) => ITEMS[id]); };
const facGear = (k) => { const L = facPool(k); return L[Math.floor(rnd() * L.length)]; };
function facTierUp(k, t0) { const t = facTier(k); if (t > t0 && FACTIONS[k]) news('moMsg', `${FACTIONS[k].name} ${/s$/.test(FACTIONS[k].name) ? 'have' : 'has'} better gear now`, t === 2 ? "You'll see it in their camps and their trades." : "You'll see it in what you take from them.", () => (facStand(k) && FAC_FX[k] ? showFaction(k) : showMessages())); }
const facLive = (k) => { const F = (S.fac || {})[k]; return F && F.met && !(F.goneUntil > S.day) ? F : null; };
function facBack(k, att) { const F = (S.fac || {})[k]; if (F && F.goneUntil && F.goneUntil === S.day) { F.goneUntil = 0; F.att = att; F.war = false; radio(k, rLine(k + 'Back'), { level: 'important' }); } }

/* ---- Quarantine Command ---- */
function infectionNow() {
  const hurt = S.sv.filter((q) => q.wounded || q.fever).length, low = S.sv.filter((q) => !q.wounded && q.hp < q.max * .5).length, F = fac('quar'), dead = Math.max(0, (S.fallen || []).length - (F.dead0 || 0));
  const med = world.buildings.reduce((a, b) => a + ({ medic: 6, clinic: 10, hospital: 16 }[b.type] || 0), 0) + 3 * S.sv.filter((q) => q.job === 'Medic').length;
  return { hurt, low, dead, med, target: Math.max(0, Math.min(100, 8 + 12 * hurt + 6 * low + 18 * dead - med)) };
}
function quarDaily() {
  facBack('quar', -20); const F = facLive('quar'); if (!F) return; const I = infectionNow(); F.inf = Math.round((F.inf || 0) + (I.target - (F.inf || 0)) * .45); F.dead0 = (S.fallen || []).length;
  const inf = F.inf, why = `Infection ${inf}%. Up: ${I.hurt} wounded, ${I.low} badly hurt, ${I.dead} lost since yesterday. Down: medical buildings and Medics (−${I.med}).`;
  if (S.cordon > S.day && inf < 50) { S.cordon = 0; radio('quar', rLine('quarOk'), { key: 'qok', more: why }); }
  if (F.fireDay && S.day >= F.fireDay) { F.fireDay = 0; if (inf >= 60) { const L = world.buildings.filter((b) => b.type !== 'hq' && !b.fire && !b.burnt), b = L[Math.floor(rnd() * L.length)]; if (b) startFire(b, 60, 'Quarantine Command'); facAdd('quar', -10); radio('quar', rLine('quarBurn'), { level: 'important', more: `${b ? DEFS[b.type].name : 'A building'} was firebombed. ${why}` }); } else { facAdd('quar', 6); radio('quar', rLine('quarOk'), { key: 'qok', more: why }); } }
  else if (inf >= 80 && !F.fireDay) { F.fireDay = S.day + 1; radio('quar', rLine('quarFire'), { level: 'important', title: 'Final notice', more: `${why}<br><br>Get it under 60% by tomorrow: treat the wounded at a medical building, or spend 💊 3 on a clean-up (Explore › Bravo).` }); }
  else if (inf >= 60 && !(S.cordon > S.day)) { S.cordon = S.day + 2; facAdd('quar', -4); radio('quar', rLine('quarCordon'), { level: 'important', title: 'Cordon', more: `No trips or raids until day ${S.cordon}, or until infection is under 50%.<br><br>${why}` }); }
  else if (inf >= 40 && (F.warnDay || 0) + 3 <= S.day) { F.warnDay = S.day; radio('quar', rLine('quarWarn'), { key: 'qwarn', title: 'Infection warning', more: why }); }
  if (inf < 25 && !F.hunt && !F.refuse) { facAdd('quar', 1); if (S.day >= (F.dropDay || 0)) { F.dropDay = S.day + (F.ally ? 4 : 5); const n = F.ally ? 2 : 1; facAdd('quar', 4); ftkGift({ k: 'quar', line: F.ally ? 'quarGift' : 'quarDrop', key: 'qdrop', more: `💊 +${2 * n}  🔸 +${8 * n}  🥕 +${6 * n}<br><br>${why}`, loot: { meds: 2 * n, ammo: 8 * n, food: 6 * n } }); } }
  if ((F.att <= -50 || F.hunt) && !F.refuse && !F.ally && S.day >= (F.warNext || 0)) { F.warNext = S.day + 5; F.warN = (F.warN || 0) + 1; F.raidAt = S.day; }
}
function quarClean() { const F = fac('quar'); if ((S.meds || 0) < 3) return say('A clean-up needs 💊 3.'); S.meds -= 3; F.inf = Math.max(0, (F.inf || 0) - 25); SFX('build'); say('The town is scrubbed down. Infection −25%.', true); ui(); }

/* ---- Helix Biotech ---- */
const helixWho = () => { const F = (S.fac || {}).helix; return F && F.immune ? S.sv.find((q) => q.immune) : null; };
function helixDaily() {
  facBack('helix', -30); const F = facLive('helix'); if (!F) return; const who = helixWho();
  if (F.ally) { if (S.day % 6 === 0) { const id = facGear('helix'); ftkGift({ k: 'helix', line: 'helixGift', key: 'hgift', more: `💊 +2, 🔬 +6 and a ${ITEMS[id].name} for the stash.`, item: id, loot: { meds: 2 }, rp: 6 }); } return; }
  if (F.stalk && S.day >= F.stalk.next && F.stalk.n < 3) { F.stalk.n++; F.stalk.next = S.day + 1; F.stalkAt = S.day; }
  else if (!F.taken && !S.hx && !(F.raidAt >= S.day) && who && F.att <= -20 && S.day >= (F.teamNext || 0)) { F.teamNext = S.day + 5; F.teams = (F.teams || 0) + 1; F.raidAt = S.day; hxComes(who); if (F.teams === 3 && !F.stalk) F.stalk = { n: 0, next: S.day + 2 }; }
}
function helixTake(q) {   /* carried off: kept (as plain data) until a raid on the field lab brings them home */
  const F = fac('helix'), o = {}; for (const k in q) if (!SKIP.has(k) && typeof q[k] !== 'function') o[k] = q[k]; let c; try { c = JSON.parse(JSON.stringify(o)); } catch (e) { c = { name: q.name, job: q.job, l: q.l, immune: true }; }
  F.taken = c; S.sv = S.sv.filter((x) => x !== q); for (const z of S.z) { if (z.target === q) z.target = null; if (z.human && z.fac === 'helix' && z.hp > 0) z.mode = 'rflee'; }
  logEvent(`Helix carried ${q.name} off to their field lab.`, 'important'); radio('helix', rLine('helixTaken'), { level: 'important', more: `${q.name} was taken. Raid the Helix field lab and open the cages to bring ${q.name} home (Explore › Helix).` }); ui();
}
function helixFree(entry) { const F = fac('helix'), o = F.taken; if (!o) return null; F.taken = null; const q = mk(o.name, o.job, o.l || 1, entry.x, entry.y + .6, S.sv.length); Object.assign(q, o, { w: { x: entry.x, y: entry.y + .6 }, pv: { x: entry.x, y: entry.y + .6 }, mode: 'free', target: null, path: null, moving: false, immune: true, stateTicks: 60 }); q.hp = Math.max(1, Math.round(q.max * .4)); S.sv.push(q); return q; }
function helixStalkerDown() { const F = fac('helix'); F.stalk = null; F.stalkAt = 0;   /* 24 Dec bug hunt: killed before 22:00 on a day it was due again, the 22:00 visit had no stalker to read and the game stopped */ S.vaccine = true; facAdd('helix', -5); renownGain(12, 'The Stalker'); setTimeout(() => showEventPopup({ title: '🧬 THE STALKER IS DEAD', text: 'Inside the thing your Medic finds a Helix implant and a vial marked SERUM 9. It works on people too.', gains: 'Vaccine: field wounds happen half as often, for everyone, for good' }), 1200); }

/* ---- The Hollow ---- */
function hollowDaily() {
  facBack('hollow', -60); const F = facLive('hollow'); if (!F) return; const sad = S.sv.filter((q) => (q.sat || 0) < 25), dead = Math.max(0, (S.fallen || []).length - (F.dead0 || 0)); F.dead0 = (S.fallen || []).length;
  F.int = Math.max(0, Math.min(100, (F.int || 0) + 3 * sad.length + 10 * dead + (sad.length ? 0 : -4) + 1)); F.att = -60;
  if (sad.length && S.day >= (F.whisperNext || 0)) { F.whisperNext = S.day + 3; const q = sad[Math.floor(rnd() * sad.length)]; q.hollow = (q.hollow || 0) + 1; if (q.hollow >= 2) { F.walk = q.id; } else radio('hollow', rLine('hollowWhisper'), { key: 'hwh', title: 'Whispers', more: `${q.name} is unhappy, and has been seen at the fence at night talking to someone. Cheer ${q.name} up (a Lounge, a good meal, a bed of their own) before the Hollow talk ${q.name} into leaving.` }); }
  if (F.int >= 100 && (S.lvl || 1) >= 12 && !F.alphaDay) { F.alphaDay = S.day; F.int = 40; }
  else if (F.int >= 45 && S.day >= (F.nightNext || 0)) { F.nightNext = S.day + 4; F.nightAt = S.day; }
}
function hollowWalkOut(q) {   /* talked round: walks out at night and leaves a gate section cut open behind them */
  const ws = allWalls().filter((w) => !w.broken); if (ws.length) { const g = ws.find((w) => w.type === 'gate') || ws[Math.floor(rnd() * ws.length)]; g.hp = 0; g.broken = true; heapDrop(g); Wd.bump(world); }
  S.sv = S.sv.filter((x) => x !== q); goneAdd(q); for (const z of S.z) if (z.target === q) z.target = null; fac('hollow').int = Math.min(100, (fac('hollow').int || 0) + 15); logEvent(`${q.name} walked out to join the Hollow.`, 'important');
  showEventPopup({ title: '🕯 ' + q.name.toUpperCase() + ' IS GONE', text: `${q.name}'s bed is empty, and a section of the wall has been cut open from the inside. The Hollow have one more voice in the choir.`, gains: 'Keep everyone above "unhappy" and the Hollow have nobody to talk to' }); ui();
}

/* ---- hourly: raids, teams, the Stalker, the Shepherd's nights ---- */
function hollowShepherd() { spawnRaid('hollow', true, true); const L = S.z[S.z.length - 1]; if (!L) return; L.shep = true; L.leaderDone = true; for (const z of S.z) if (z.fac === 'hollow' && z !== L) z.hp = 0; S.z = S.z.filter((z) => !(z.fac === 'hollow' && z !== L)); }
function facHour() {
  fcHour();   /* 20b-friend-calls.js */ hxHour();   /* 20d-helix-night.js */ qrHour();   /* 20h-quarantine.js */
  const Q = facLive('quar'), X = facLive('helix'), H = facLive('hollow');
  if (Q && Q.raidAt === S.day && (bossNear() || hxToday())) Q.raidAt = S.day + 1;
  if (Q && Q.raidAt === S.day && S.hour === 20 && quietOn()) Q.raidAt++;
  if (Q && Q.raidAt === S.day && S.hour === 20) { Q.raidAt = 0; banner('🪖 QUARANTINE COMMAND AT THE GATE'); spawnRaid('quar', Q.warN % 3 === 0); }
  if (X) { if (X.raidAt === S.day && S.hour >= 7 && hxWait()) {   /* from 07:00: last night's boss is still counted before dawn, and below level 11 that put Helix off every single day */ X.raidAt = S.day + 1; hxBedBack(); }
    if (X.raidAt === S.day && S.hour === 21 && quietOn()) { X.raidAt++; hxBedBack(); renderAlerts(); }
    if (X.raidAt === S.day && S.hour === 21 && !hxNight(X)) hxMiss(X);
    if (X.stalkAt && !X.stalk) X.stalkAt = 0;   /* a save from before the fix */ if (X.stalkAt === S.day && S.hour === 22 && (quietOn() || bossTonight())) { X.stalkAt++; X.stalk.next = Math.max(X.stalk.next || 0, X.stalkAt + 1); } if (X.stalkAt === S.day && S.hour === 22) { X.stalkAt = 0; if (X.stalk.n === 1) radio('helix', rLine('helixStalk'), { level: 'important' }); spawnBoss('stalker', true); const b = S.z[S.z.findIndex((z) => z.type === 'boss' && z.hp > 0 && !z.helix && !z.lead)]; if (b) { b.helix = true; b.hp = b.max = Math.round(b.max * (.8 + .2 * X.stalk.n)); } } }
  if (H) { if (H.walk && S.hour === 3) { const q = S.sv.find((x) => x.id === H.walk); H.walk = 0; if (q && (q.sat || 0) < 25) hollowWalkOut(q); else if (q) q.hollow = 0; }
    if (H.nightAt === S.day && S.hour === 21 && quietOn()) H.nightAt++;
    if (H.nightAt === S.day && S.hour === 21) { radio('hollow', rLine('hollowNight'), { level: 'important', title: 'A shepherded horde', more: 'A Hollow shepherd walks in with tonight\'s horde. While he lives, more zombies arrive every hour until 02:00. Kill him and they stop coming.' }); hollowShepherd(); H.shepOn = true; }
    if (H.shepOn && (S.hour >= 22 || S.hour <= 2)) { if (S.z.some((z) => z.shep && z.hp > 0)) { const n = Math.min(3 + Math.floor((S.lvl || 1) / 3), mobCap() - activeZ()); if (!quietOn()) for (let i = 0; i < n; i++) spawn(); }   /* 3D.290: only into the room left under the limit of 60 (W176) */ else { H.shepOn = false; H.int = Math.max(0, (H.int || 0) - 25); renownGain(4, 'The Shepherd'); say('The shepherd is down. The flock loses its way.', true); } }
    if (H.shepOn && S.hour === 6) { H.shepOn = false; for (const z of S.z) if (z.shep) z.mode = 'rflee'; }
    if (H.alphaDay === S.day && S.hour === 21 && (quietOn() || bossTonight())) H.alphaDay++;
    if (H.alphaDay === S.day && S.hour === 21) { radio('hollow', rLine('hollowAlpha'), { level: 'important' }); spawnBoss('butcher', true); const b = S.z.find((z) => z.type === 'boss' && z.hp > 0 && !z.helix && !z.alpha && !z.lead); if (b) { b.alpha = true; b.hp = b.max = Math.round(b.max * 1.5); } for (let i = 0, n = Math.min(8 + (S.lvl || 1), mobCap() - activeZ()); i < n; i++) spawn(); } }   /* 3D.290: the alpha's pack too */
  const X2 = (S.fac || {}).helix; if (X2 && X2.immune && !X2.taken && !(S.hx && S.hx.on)) { const q = S.sv.find((x) => x.immune); if (q && q.mode === 'down' && S.z.some((z) => z.human && !z.hx && z.fac === 'helix' && z.hp > 0 && dist(z.w, q.w) < 6)) helixTake(q); }
}
/* story events: one a day at most; some are chains that continue a few days later */
const pickSv = (f = () => true) => { const c = S.sv.filter((q) => q.hp > 0 && !['down', 'hospital', 'away', 'errand'].includes(q.mode) && f(q)); return c.length ? c[Math.floor(rnd() * c.length)] : null; };
/* Story job 2 (W291; owner, 5 Dec: "do job 2"): one store for every answer the player gives, read by later scenes and by the ending.
   choose('toll', 'pay') keeps the last answer, the first answer, the day and level, how often, and the last twelve answers. */
function choose(k, a) { const C = S.ch || (S.ch = {}), c = C[k] || (C[k] = { n: 0, log: [] }); c.a = a; c.day = S.day; c.lvl = S.lvl || 1; c.n++; if (!c.first) c.first = a; c.log.push([S.day, a]); if (c.log.length > 12) c.log.shift(); return c; }
function chose(k) { return ((S.ch || {})[k] || {}).a || null; }
function tollChose(a) { const c = choose('toll', a); if (c.n === 1) storyLater('tollAfter', 1); }
function vossChose(a, q) { const c = choose('voss', a); if (c.n === 1) { c.who = q && q.name; storyLater('vossAfter', 1); } }
function choseN(k, a) { return (((S.ch || {})[k] || {}).log || []).filter((x) => !a || x[1] === a).length; }
const storyLater = (id, days) => { S.storyQ = S.storyQ || []; S.storyQ.push({ id, day: S.day + days }); };
const pay = (c) => { if (!Object.entries(c).every(([k, v]) => S[k] >= v)) return false; for (const [k, v] of Object.entries(c)) S[k] -= v; ui(); return true; };
const result = (title, text, gains = '', chat) => (txSink ? txSink.out.push({ title, text, gains, chat }) : showEventPopup({ title, text, gains }));   /* 3D.388: inside a faction's text thread the outcome is their reply */
/* 3D.388 (W249, fun idea 5; owner, 23 Nov: "I like 1 to 6"; 27 Nov: "Ok next"): factions text you. A faction's visit in the phone look is a
   message thread: their name, who writes and their mood face on top; what happens as a small grey line, what they say as their bubble after
   "typing..."; your choices as replies; their answer (the outcome) comes back as a message. Everything said is kept per faction (S.fac[k].msgs). */
let txSink = null;
function txSplit(t) {
  const s = String(t || '').replace(/<[^>]+>/g, '').trim(), q = [...s.matchAll(/["\u201c]([^"\u201d]+)["\u201d]/g)].map((m) => m[1].trim());
  if (!q.length) return { ctx: '', said: s };
  const ctx = s.replace(/["\u201c][^"\u201d]+["\u201d]/g, ' ').replace(/\s+/g, ' ').replace(/\s+([.,!?;:])/g, '$1').replace(/^[\s,.;:]+|[\s,;:]+$/g, '').trim();
  return { ctx: ctx.split(' ').length >= 3 ? ctx : '', said: q.join(' ') };
}
function txLog(k, w, t) { if (!t) return; const F = fac(k); F.msgs = F.msgs || []; S.txN = (S.txN || 0) + 1; F.msgs.push({ n: S.txN, d: S.day, h: Math.floor(S.hour || 0), w, t: String(t).replace(/<[^>]+>/g, '') }); if (F.msgs.length > 40) F.msgs.splice(0, F.msgs.length - 40); }
/* 25 Dec (Sik Fai: "there are a lot of words and reading"; then "A few more words, I would not be able to tell raider are not coming. The mood or friendliness might not need to part of the description. It can be shown after the player rmake a choice"):
   an answer says what happens in a few words: a green line for what it gives and a red one for what it costs, pieces split by " · ", a sign beside a supply. How they and your people feel about it
   is not on the answer: txFelt compares before and after, and the chat says it under their reply. Check: tools/qa/short_answers_check.js */
const txGL = (b) => [['txG', b.gain], ['txL', b.lose]].map(([c, t]) => (t ? `<small class="${c}">${String(t).split(' · ').map((x) => `<span>${esc(x)}</span>`).join('')}</small>` : '')).join('');
const txNoMood = (t) => String(t || '').replace(/<[^>]+>/g, '').split(' · ').filter((x) => !/likes? you|trusts? you|is pleased|^\+mood$|less happy|will not forget|attitude back/i.test(x)).join(' · ');
const txFeel = (k) => ({ att: fac(k).att || 0, ally: !!fac(k).ally, sat: new Map(S.sv.map((q) => [q.id, q.sat || 0])) });
function txFelt(k, was, who = '') {   /* [mood face 0 to 4, up or down, words]; who: their name, when it is not their own chat */
  const F = fac(k), d = (F.att || 0) - was.att, same = S.sv.filter((q) => was.sat.has(q.id)), t = same.length ? same.reduce((a, q) => a + (q.sat || 0) - was.sat.get(q.id), 0) / same.length : 0, o = [];
  if (F.ally && !was.ally) o.push([4, 1, 'You are allies now']); else if (d) o.push([d > 0 ? 3 : 1, d > 0, `${who ? who + ' likes' : 'They like'} you ${Math.abs(d) >= 14 ? (d > 0 ? 'a lot ' : 'much ') : Math.abs(d) <= 3 ? 'a little ' : ''}${d > 0 ? 'more' : 'less'}`]);
  if (Math.abs(t) >= 1) o.push([t > 0 ? 3 : 1, t > 0, `Your people are ${t <= -12 ? 'much ' : ''}${t > 0 ? 'happier' : 'less happy'}`]);
  return o;
}
const allyBnr = () => ((S.banners || []).some((b) => b.route === 'ally' && !b.used) ? '' : ' · +1 🚩 Banner');   /* earnBanner gives no second one while the first is not used */
const txFeltRow = ([f, up, t]) => `<div class="txFelt ${up ? 'up' : 'dn'}">${vmFace(f, 22)}<i>${up ? '▲' : '▼'}</i>${esc(t)}</div>`;
function txRow(r) { return r.w === 'ctx' ? `<div class="txCtx">${esc(r.t)}</div>` : r.w === 'gain' ? `<div class="txGain">${esc(r.t)}</div>` : `<div class="txB ${r.w === 'me' ? 'me' : 'them'}">${esc(r.t)}</div>`; }
function txRows(list) { let o = '', d = null; for (const r of list) { if (r.d !== d) { d = r.d; o += `<div class="txDay">${d === S.day ? 'Today' : d === S.day - 1 ? 'Yesterday' : 'Day ' + d}</div>`; } o += txRow(r); } return o; }
function txMood(k) { const b = facStand(k) === 'beaten', n = vmMood(k); return `${b ? '' : vmFace(n, 16)}<span>${facWord(k) || VM_MOODS[n][1]}</span>`; }
function clearSpot(v) { if (!Wd.buildingAt(world, Math.floor(v.w.x), Math.floor(v.w.y))) return; const t = Wd.nearestWalkable(world, Math.floor(v.w.x), Math.floor(v.w.y), true); if (t) v.w = tc(t.x, t.y); }   /* 3D.58: a newcomer never appears inside a building (tests: geometry) */
function newcomer(job, lvl) { if (newRoom() <= 0) return null; const name = freeFirst(), v = mk(name, job, lvl, 7 + OFF, 9 + OFF, S.sv.length); clearSpot(v); v.sat = 20; v.src = 'event'; S.sv.push(v); return v; }
/* V3D.17 errands: event jobs done by real people. They walk out of the map (or to a crate), and walk back in. */
const ERRANDS = {
  scout: { out: 'edge', hours: 44, why: 'Scouting the radio signal', done(e, ms) { const sc = ms[0]; if (!sc) return; if (e.trap) { sc.hp = Math.max(1, Math.round(sc.max * .35)); showEventPopup({ stage: { scene: 'sad', head: 'An ambush', icon: '📻', hero: sc }, short: `It was a trap. ${sc.name} made it back, badly hurt.` }); return; } STORY.radio2.run(sc); } },
  kid: { out: 'edge', hours: 5, why: 'Searching for a lost child', done(e, ms) { if (ms.length && rnd() < .8 && newRoom() > 0) { S.kids = S.kids || []; const name = kidName(); S.kids.push({ name, age: 2, parents: [], st: Object.fromEntries(STATS.map((k) => [k, 4 + Math.floor(rnd() * 3)])) }); renownGain(8, 'A child saved'); showEventPopup({ stage: { scene: 'party', head: 'Safe!', icon: '🧒', badge: name, hero: ms[0], crowd: ms.slice(1) }, short: `${name} is safe and will grow up in the Haven.`, chips: ['+8 Renown'] }); } else { const s = ms.find(isFighter) || ms[0]; if (s) s.hp = Math.max(1, Math.round(s.max * .5)); showEventPopup({ stage: { scene: 'sad', head: 'Too late', icon: '🧒', hero: s || S.sv[0] }, short: 'They searched until dark and found nothing.' }); } } },
  drop: { out: 'crate', grab: 300, why: 'Fetching the supply crate', done(e, ms) { const c = (S.crates || []).find((x) => x.id === e.data.crate); S.crates = (S.crates || []).filter((x) => x !== c); if (!ms.length || !c) { banner('📦 The crate was lost'); return; } const k = c.k, n = c.n; if (c.loot) { addLoot(c.loot, 'Supply drop'); (c.items || []).forEach((id) => stashAdd(id)); } else S[k] += n; ui(); SFX('reward'); if ((c.loot) && !window.ZH_NO_REVEAL) { lootReveal({ title: 'SUPPLY CRATE', sub: `${ms.map((q) => q.name).join(' and ')} brought it home · ${RARITY[c.rar].n} crate`, entries: lootEntries(c.loot, c.items) }); return; } showEventPopup({ stage: { scene: 'party', head: 'Got it!', icon: k === 'mat' ? '⚙️' : k === 'food' ? '🥕' : '💧', badge: '+' + n, hero: ms[0], crowd: ms.slice(1) }, short: `${ms.map((q) => q.name).join(' and ')} brought the crate home.` }); } },
};
const errandOk = (q) => !hxKept(q) && !hxOnGuard(q) && q.hp > q.max * .6 && !['down', 'hospital', 'away', 'errand', 'rescueTo', 'rescueCarry', 'chase', 'attack', 'recover'].includes(q.mode) && !q.carrying && !q.errand;
function errandTeam(kind, n) {   /* who goes: scouts and fighters first, healthiest first; never the last people at home */
  const pref = (q) => (kind === 'scout' ? (q.job === 'Scavenger' ? 30 : 0) : 0) + (isFighter(q) ? 20 : 0) + q.hp / q.max * 10 + (q.l || 1);
  const c = S.sv.filter(errandOk).sort((a, b) => pref(b) - pref(a)); return S.sv.length - n < 2 ? [] : c.slice(0, n);
}
function dropCrate() {   /* the crate lands outside the walls, inside the map */
  const a = spawnPoint(), cx = (Wd.BUILD.x0 + Wd.BUILD.x1) / 2, cy = (Wd.BUILD.y0 + Wd.BUILD.y1) / 2; let x = a[0], y = a[1];
  for (let i = 0; i < 6; i++) { const nx = Math.round(x + Math.sign(cx - x)), ny = Math.round(y + Math.sign(cy - y)); if (Wd.inWallZone && Wd.inWallZone(nx, ny)) break; if (!Wd.walkable(world, nx, ny)) break; x = nx; y = ny; }
  const k = ['food', 'water', 'mat'][Math.floor(rnd() * 3)], r = rnd(), rar = r < .55 ? 'common' : r < .83 ? 'uncommon' : r < .96 ? 'rare' : 'epic';   /* V3D.25: crates come in rarities */
  const loot = { [k]: 8 + Math.floor(rnd() * 5) }; if (rar !== 'common') { loot.wood = 6 + Math.floor(rnd() * 5); loot.cloth = 1 + Math.floor(rnd() * 2); } if (rar === 'rare' || rar === 'epic') { loot.meds = 1 + Math.floor(rnd() * 2); loot.fuel = 1 + Math.floor(rnd() * 2); }
  const items = rar === 'epic' ? [['kevlar', 'rifle', 'crossbow', 'katana', 'riot', 'knight', 'samurai', 'plate'][Math.floor(rnd() * 8)]] : [];
  const c = { id: 'c' + tick, w: tc(x, y), t0: tick, k, n: loot[k], loot, items, rar, until: tick + 9000 }; (S.crates ||= []).push(c); SFX('event'); return c;
}
function homeSpot() { const cx = Math.round((Wd.BUILD.x0 + Wd.BUILD.x1) / 2), cy = Math.round((Wd.BUILD.y0 + Wd.BUILD.y1) / 2), g = Wd.nearestWalkable(world, cx, cy) || { x: cx, y: cy }; return tc(g.x, g.y); }
function startErrand(kind, ms, data = {}) {
  const E = ERRANDS[kind], e = { id: 'e' + tick + kind, kind, ids: ms.map((q) => q.id), phase: 'out', data, trap: kind === 'scout' && rnd() < .25 };
  if (E.out === 'crate') { const c = (S.crates || []).find((x) => x.id === data.crate); e.target = c ? { x: c.w.x + .6, y: c.w.y } : homeSpot(); } else { const a = spawnPoint(); e.target = tc(a[0], a[1]); }
  for (const q of ms) { if (q.post) releasePost(q.post); q.facility = null; q.activity = null; q.target = null; q.dest = null; q.path = null; if (q.chatWith) endChat(q); q.mode = 'errand'; q.errand = e.id; q.arrived = false; q.atHome = false; q.why = E.why;
    const n = Math.max(1, Math.ceil((E.hours || 2) / 10)), pf = Math.min(n, Math.floor(S.food)), pw = Math.min(n, Math.floor(S.water)); S.food -= pf; S.water -= pw; q.pack = { f: pf, w: pw }; }   /* 3D.64 owner: errands pack rations (1 food + 1 water per 10 hours away), eaten on the road; leftovers come back */
  (S.errands ||= []).push(e); return e;
}
function errandAi(s) {
  const e = (S.errands || []).find((x) => x.id === s.errand); if (!e) { s.errand = null; enterFree(s, 30); return; }
  if (s.pack && tick % 120 === (s.i * 13) % 120) { if (s.hunger > 55 && s.pack.f > 0) { s.pack.f--; s.hunger = Math.max(0, s.hunger - 45); } if (s.thirst > 55 && s.pack.w > 0) { s.pack.w--; s.thirst = Math.max(0, s.thirst - 45); } }
  if (s.mode === 'away') { s.moving = false; return; }
  if (e.phase === 'out') { const r = followPath(s, e.target, WALK * 1.25); s.moving = r === 'moving'; if (r !== 'moving' || dist(s.w, e.target) < .6) { s.moving = false; s.arrived = true; if (ERRANDS[e.kind].out === 'edge') s.mode = 'away'; } return; }
  if (e.phase === 'grab') { s.moving = false; s.activity = 'Working'; s.faceW = e.target; return; }
  if (e.phase === 'back') { s.activity = null; s.faceW = null; if (s.atHome) { s.moving = false; return; } const r = followPath(s, e.home, WALK * (e.kind === 'drop' ? 1.05 : 1.15)); s.moving = r === 'moving'; if (r !== 'moving' || dist(s.w, e.home) < 1.2) { s.moving = false; s.atHome = true; } }
}
function errandsTick() {
  for (const c of S.crates || []) if (!c.taken && tick > c.until && !(S.errands || []).some((e) => e.data.crate === c.id)) c.gone = true;
  if (S.crates) S.crates = S.crates.filter((c) => !c.gone);
  for (const e of (S.errands || []).slice()) {
    const ms = S.sv.filter((q) => q.errand === e.id), live = ms.filter((q) => q.mode === 'errand' || q.mode === 'away');
    if (!live.length) { finishErrand(e, ms, []); continue; }
    if (e.phase === 'out' && live.every((q) => q.arrived)) {
      if (ERRANDS[e.kind].out === 'edge') { e.phase = 'away'; e.until = tick + ERRANDS[e.kind].hours * 1000; }
      else { e.phase = 'grab'; e.t = ERRANDS.drop.grab; const c = (S.crates || []).find((x) => x.id === e.data.crate); if (c) { c.grabT = e.t; for (let i = 0; i < 3 + Math.floor(S.day / 6); i++) { const a = spawnPoint(); spawn(a[0], a[1]); const z = S.z[S.z.length - 1]; z.target = live[i % live.length]; z.mode = 'zchase'; } } S.alert = Math.max(S.alert, 600); }
    }
    if (e.phase === 'grab') { const c = (S.crates || []).find((x) => x.id === e.data.crate); if (c) c.grab = 1 - e.t / ERRANDS.drop.grab; if (--e.t <= 0) { e.phase = 'back'; e.home = homeSpot(); if (c) { c.taken = true; c.by = live[0].id; } } }
    if (e.phase === 'away' && tick >= e.until) { e.phase = 'back'; e.home = homeSpot(); for (const q of live) { q.mode = 'errand'; q.w = { ...e.target }; q.path = null; q.atHome = false; } }
    if (e.phase === 'back') { const c = (S.crates || []).find((x) => x.id === e.data.crate); if (c && c.taken) { const by = S.sv.find((q) => q.id === c.by && q.mode === 'errand') || live[0]; c.by = by.id; c.w = { x: by.w.x, y: by.w.y }; } if (live.every((q) => q.atHome)) finishErrand(e, ms, live); }
  }
}
function finishErrand(e, ms, live) {
  S.errands = (S.errands || []).filter((x) => x !== e);
  for (const q of ms) { if (q.pack) { S.food += q.pack.f; S.water += q.pack.w; q.pack = null; } q.errand = null; q.arrived = false; q.atHome = false; q.activity = null; q.faceW = null; if (q.mode === 'errand' || q.mode === 'away') enterFree(q, 30); }
  ERRANDS[e.kind].done(e, live);
}
const STORY = {
  radio1: { cond: () => S.day >= 4 && !!errandTeam('scout', 1).length, w: 2, run: (re) => { const sc = errandTeam('scout', 1)[0]; if (!sc) return; if (!re) S.radioUp = 1; showEventPopup({ ask: 'radio1', valid: () => !re || askOpen('radio1'), onAnswer: () => { delete S.radioUp; }, title: '📻 A RADIO SIGNAL', text: 'The radio crackles: a voice repeating coordinates, then static.', stage: { scene: 'radio', head: 'Radio signal', team: [sc], who: sc.name + ' can go' }, short: 'Someone is out there… or it\'s a trap.', chips: ['Trip: about 2 days', '🥕3 💧3'], buttons: [
    { need: { food: 3, water: 3 }, label: `Send ${sc.name}`, fn: () => { if (!pay({ food: 3, water: 3 })) return banner('📻 Not enough supplies for the trip'); askYes('radio1'); S.radioDone = true; startErrand('scout', [sc]); banner({ t: `📻 ${sc.name} set off. Back in about 2 days`, who: sc }); } },
    { label: 'Not now', fn: () => { askNo('radio1', re); if (!re) say('It waits in Needs you for 3 days.'); } }] }); } },
  radio2: { chain: true, run: (sc) => { S.radioUp = 2; return showEventPopup({ onAnswer: () => { delete S.radioUp; }, title: '📻 THE BUNKER', text: 'The scout found a sealed bunker with a small group of survivors who have been hiding for months.', stage: sc ? { scene: 'arrive', head: sc.name + ' is back!', icon: '📻', badge: 'A bunker', hero: sc, crowd: others(sc) } : null, short: 'Found a sealed bunker full of survivors.', buttons: [
    { get label() { return newRoom() <= 0 ? `Invite them in · no room (${popText('/')})` : 'Invite them in'; }, get disabled() { return newRoom() <= 0; }, fn: () => { const a = newcomer(rnd() < .5 ? 'Engineer' : 'Medic', 2 + Math.floor(rnd() * 2)), b = rnd() < .5 ? newcomer('Guard', 2) : null; storyLater('radio3', 3); result('📻 NEW ARRIVALS', a ? `${[a, b].filter(Boolean).map((q) => q.name + ' (' + q.job + ' Lv.' + q.l + traitTag(q) + ')').join(' and ')} joined the Haven.` : 'There was no room in the Haven, so they stayed in the bunker — but they\'ll remember you.', a ? '' : '+8 scrap as thanks'); if (!a) S.mat += 8; } },
    { label: 'Trade with them (+10 scrap)', fn: () => { S.mat += 10; storyLater('radio3', 3); ui(); } }] }); } },
  radio3: { chain: true, run: () => { const id = ['rifle', 'riot', 'goggles', 'charm', 'axe'][Math.floor(rnd() * 5)]; stashAdd(id); renownGain(15, 'The bunker'); result('📻 A GIFT FROM THE BUNKER', 'The bunker people send a runner with a map of a hidden cache. Your scouts recover it.', `${ITEMS[id].name} added to the stash · +15 Renown`); } },
  /* 3D.104 FACTIONS, first pass (approved order: the Toll Kings and Greenwater Commune first). Each faction has an attitude (-100..100) and
     comes to the Haven through visits. The Toll Kings demand tolls on the highway; defy them twice and the Toll Collector rides in himself:
     beat him for a Victory Banner (they regroup after ~60 days). Greenwater trades and asks for help; at attitude 50 they offer an alliance
     (an Alliance Banner, and gifts every few days). */
  toll1: { cond: () => S.day >= 5 && !bossNear() && !quietOn() && facOk('toll') && (S.fac.toll.next || 0) <= S.day, w: 1.6, run: () => { const F = fac('toll'), toll = tollAsk(); F.met = true; F.next = S.day + 5; F.tollUp = 1; showEventPopup({ thread: 'toll', ctx: 'Riders in road-sign armor block the highway ramp.' + (!chose('toll') ? ' Lena, at the gate: "it\'s up to you{, me}. either we pay them, or we fight."' : chose('toll') === 'pay' ? ' Last time you paid.' : ' Last time you refused.'), msgs: ['hey neighbor 👋 Toll Kings here', `the highway ramp is ours. ${toll} scrap and your people come and go in peace`, 'or don\'t pay and see what happens. no pressure', 'lots of pressure actually'], title: '👑 THE TOLL KINGS', text: `Riders in road-sign armor block the highway ramp. "This road belongs to the Toll Kings. ${toll} scrap, and your people come and go in peace. Or don't pay, and see what happens."`, stage: { scene: 'danger', head: 'The Toll Kings', icon: '👑', badge: 'Toll', hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: `The Toll Kings want ${toll} scrap.`, buttons: [
    { need: { mat: toll }, label: `Pay ${toll} scrap`, say: `Fine. ${toll} scrap, coming over.`, gain: 'No raids for 4 days', lose: `−${toll} ⚙️ scrap · They will be back`, fn: () => { delete F.tollUp; tollChose('pay'); if (!pay({ mat: toll })) { F.att -= 10; F.defied = (F.defied || 0) + 1; spawnRaid('toll'); return result('👑 THEY ATTACK', 'You couldn\'t pay. The Toll Kings ride in!', '', ['you said you\'d pay', 'you did not pay', 'we\'re coming over 🐎']); } F.att = Math.min(100, F.att + 6); S.nextRaid = Math.max(S.nextRaid, S.day + S.hour / 24 + 4); result('👑 TOLL PAID', 'They take the scrap and leave. No raids for 4 days.', '', ['got it. pleasure doing business', 'no raids for 4 days. tell your friends', 'actually don\'t, we\'d have to charge them too']); } },
    { label: 'Refuse', say: 'It\'s a public road.', lose: 'They attack now, for your scrap' + ((F.defied || 0) >= 1 && !F.leaderDue ? ' · Their leader comes next' : ''), fn: () => { delete F.tollUp; tollChose('refuse'); F.att = Math.max(-100, F.att - 15); F.defied = (F.defied || 0) + 1; spawnRaid('toll'); if (F.defied >= 2 && !F.leaderDue) { F.leaderDue = true; storyLater('toll3', 2); } result('👑 THEY ATTACK', F.defied >= 2 ? 'The riders charge. One of them shouts back: "The Collector will hear of this!"' : 'The riders charge the Haven!', '', F.defied >= 2 ? ['twice??', 'we\'ll come and get it ourselves 🐎', 'and the Collector WILL hear about this'] : ['wrong answer', 'we\'ll come and get it ourselves 🐎', "and it's OUR road"]); } }] }); } },
  /* story job 2: the morning after your first answer to the toll, Lena tells you what it did */
  tollAfter: { chain: true, run: () => { const pay = chose('toll') === 'pay'; banner(pay ? `The Haven · ${hvBy('Lena')}: no bikers on the road this morning` : `The Haven · ${hvBy('Lena')}: there are bikers up on the ridge. i think they're watching us`);
    if (phoneOn()) hvBurst(pay ? [['Lena', "no bikers on the road this morning. we're low on scrap now though"], ['Ben', "I'd rather be low on scrap than get robbed."], ['Marcus', "They'll be back for more. People like that always are."]] : [['Lena', "there are bikers up on the ridge. i think they're watching us"], ['Marcus', 'I see them too. Everyone stay alert.'], ['Amy', 'Then I want everyone inside the walls tonight, please.']]); } },   /* 3D.539: kept in The Haven, with the answers */
  /* story job 2, change 2: the morning after your first answer to Dr. Voss */
  vossAfter: { chain: true, run: () => { const c = (S.ch || {}).voss || {}, w = c.who || 'They'; banner(c.first === 'give' ? `The Haven · ${w}: ${hvVox('Lena', w, 'he said one tube of blood. he took three')}` : c.first === 'sell' ? `The Haven · ${hvBy('Lena')}: nobody's talking at breakfast. they can't believe we sold someone` : "Helix · Dr. Voss: That's a pity. The offer is still open. We're very patient 😊"); } },
  toll3: { chain: true, run: () => { const F = fac('toll'); spawnRaid('toll', true); showEventPopup({ now: 1, title: '👑 THE TOLL COLLECTOR', text: 'The leader of the Toll Kings rides in himself, a road sign for a shield, with his best riders. Beat him and the Toll Kings are finished on this road.', stage: { scene: 'danger', head: 'The Toll Collector', icon: '👑', badge: 'Leader', hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: 'The Toll Collector attacks!' }); F.leaderDue = false; } },
  green1: { cond: () => S.day >= 3 && facOk('green') && fac('green').att < 50, w: 1.4, run: () => { const F = fac('green'), met0 = F.met; if (!F.met && S.tins != null && phoneOn()) { F.met = true; F.juneUp = 1; return juneFirst(); }   /* the story's scene "June": Greenwater's first trade */ F.met = true; showEventPopup({ ask: 'green1', thread: 'green', ctx: 'Farmers from Greenwater stop at the gate with a handcart.', msgs: [met0 || F.aid ? "Hi, it's June again 🌿" : 'Hi! June, from Greenwater. The commune by the river 🌿', "We're here to trade, not to take anything. Do you have any food to spare?", "We've got water with us if you need some"], title: '🌿 GREENWATER COMMUNE', text: 'Farmers from Greenwater, a commune by the river, stop at the Haven with a handcart. "We\'re here to trade, not to take anything. Do you have any food to spare?"', stage: { scene: 'arrive', head: 'Greenwater Commune', icon: '🌿', badge: 'Visitors', hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: 'Greenwater farmers want to trade.', buttons: [
    { need: { food: 6 }, id: 'trade', label: 'Trade 6 food for 10 water', say: 'Our food for your water?', gain: '+10 💧 water', lose: '−6 🥕 food', fn: () => { if (!pay({ food: 6 })) return result('🌿 NOTHING TO TRADE', 'You have no food to spare. They wave and move on.', '', ['You\'re out of food? No worries. Another time 👋']); S.water = keepCap(supplyCap(), S.water, 10, 'water'); F.att = Math.min(100, F.att + 8); ui(); result('🌿 A FAIR TRADE', 'They swap water barrels for your food and promise to come back.', '+10 water · Greenwater likes you more', ['Deal! Your water\'s coming over 💧', "Thank you! We'll come by again soon"]); } },
    { need: { food: 5 }, id: 'meal', label: 'Share a meal', say: 'Stay for dinner!', gain: 'A good evening together', lose: '−5 🥕 food', fn: () => { if (!pay({ food: 5 })) return result('🌿 NOTHING TO SHARE', 'There is nothing to share. They understand.', '', ['Oh no, you\'re short too? We get it. Next time ❤️']); F.att = Math.min(100, F.att + 15); for (const q of S.sv) q.sat = Math.min(100, (q.sat || 0) + 4); renownGain(3, 'Greenwater'); result('🌿 A GOOD EVENING', 'Stories and laughter around the fire. Greenwater will remember this.', 'Greenwater likes you a lot more · +mood', ['What a night 🔥 Thank you', "Everyone's still talking about it on the way home", 'Also I think I left a sock at yours 😅']); } },
    { id: 'no', label: 'Send them on their way', say: 'Not today, sorry.', fn: () => { F.att = Math.max(-100, F.att - 3); }, ans: ['That\'s okay. Another time 🌿'] }] }); } },
  green2: { cond: () => S.day >= 6 && facOk('green') && fac('green').met && !fac('green').ally && (fac('green').sickNext || 0) <= S.day, w: 1.1, run: (re) => { const F = fac('green'), again = F.sickNext; if (!re) F.sickNext = S.day + 8; showEventPopup({ ask: 'green2', thread: 'green', ctx: re ? '' : undefined, msgs: re ? askRe('green2') : [again ? 'It\'s June. Another of the kids is down with a fever 🤒' : 'It\'s June. One of our kids has a fever 🤒', 'We\'re out of medicine. Could you spare any?', 'I wouldn\'t ask if it wasn\'t bad'], title: '🌿 A CHILD IS SICK', text: 'A Greenwater runner arrives out of breath: a child in the commune has a fever and they have no medicine left.', buttons: [
    { need: { meds: 2 }, id: 'send', label: 'Send 2 medicine', say: 'Sending 2 medicine now.', gain: 'Their child gets well', lose: '−2 💊 medicine', fn: () => { if (!pay({ meds: 2 })) return result('🌿 NO MEDICINE', 'You have none to give. The runner leaves in tears.', '', ['Oh. Ok', 'We\'ll figure something out']); askYes('green2'); F.att = Math.min(100, F.att + 22); storyLater('green4', 2); renownGain(5, 'Greenwater'); result('🌿 MEDICINE SENT', 'The runner hurries home with the medicine.', 'Greenwater will not forget', ['Thank you thank you thank you 🙏', 'Our runner\'s already on the way home']); } },
    { id: 'no', label: 'We can\'t spare any', say: 'We can\'t spare any. Sorry.', lose: 'Their child stays sick', tip: re ? '' : askTip('green2'), fn: () => askNo('green2', re, () => { F.att = Math.max(-100, F.att - 6); }), ans: ['Ok. I understand'] }] }); } },
  green4: { chain: true, run: () => { S.food = keepCap(supplyCap(), S.food, 12, 'food'); S.cloth = (S.cloth || 0) + 2; ui(); showEventPopup({ thread: 'green', msgs: ['Update: the fever broke! She\'s fine 🎉', 'We\'re sending a cart of vegetables and blankets', 'Don\'t argue. The cart\'s already on the road'], title: '🌿 THE CHILD IS WELL', text: 'Greenwater sends a cart of vegetables and blankets to say thank you.', gains: '+12 food · +2 cloth', buttons: [{ label: 'OK', say: 'So glad to hear it 💚', fn: () => {} }] }); } },
  green3: { cond: () => facOk('green') && fac('green').att >= 50 && !fac('green').ally && !askOpen('green3'), w: 3, run: (re) => { const F = fac('green'); showEventPopup({ ask: 'green3', thread: 'green', ctx: re ? '' : undefined, msgs: re ? askRe('green3') : ['The elders asked me to text you. That\'s a first for them', "You've always helped us when we needed it. We'd like to be allies 🤝", 'They\'re reading over my shoulder. Say yes 🙈'], title: '🌿 AN ALLIANCE?', text: 'Greenwater\'s elders come in person: "We\'ve watched the Haven. You share, you help. Stand with us, and we\'ll stand with you."', stage: { scene: 'party', head: 'Greenwater Commune', icon: '🤝', badge: 'Alliance', hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: 'Greenwater offers an alliance.', buttons: [
    { id: 'ally', label: 'Join hands', say: 'Yes. Allies.', gain: 'They are your ally' + allyBnr(), lose: 'Raid them and it ends', fn: () => { askYes('green3'); F.ally = true; F.att = Math.max(F.att, 70); oweIn('banner', ['ally', 'The Haven and Greenwater Commune are allies.'], 300); }, ans: ['🎉🎉🎉', 'The elders are hugging. It\'s a lot'] },
    { id: 'no', label: 'Not yet', say: 'Not yet.', tip: re ? '' : askTip('green3'), fn: () => askNo('green3', re, () => { F.att -= 10; }), ans: ['Ok. The offer stands 🌿'] }] }); } },
  /* 3D.138 QUARANTINE COMMAND */
  quar1: { cond: () => (S.lvl || 1) >= 7 && S.day >= 16 && !fac('quar').met, w: 3, run: () => { const F = fac('quar'); F.met = true; F.att = 0; F.inf = infectionNow().target; F.dead0 = (S.fallen || []).length; F.next = S.day + 4; F.dropDay = S.day + 2; radio('quar', rLine('quarMeet'), { level: 'important' }); showEventPopup({ thread: 'quar', ctx: 'An army truck stops well short of the gate.', msgs: ['We have found you. Your settlement is now under observation.', "Treat your sick and bury your dead, and we'll get along fine.", "If the infection spreads, we'll come back and burn it out. Have a nice day."], replyOk: 'Understood.', title: '🪖 QUARANTINE COMMAND', text: 'An army truck stops well short of the gate. A soldier in a gas mask reads from a clipboard. "By order of Quarantine Command this settlement is under observation. Treat your sick and bury your dead, and we\'ll get along fine. If the infection spreads, we\'ll come back and burn it out."', stage: { scene: 'arrive', head: 'Quarantine Command', icon: '🪖', badge: 'Observers', hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: 'The army is watching how sick the Haven is.', gains: 'Infection is now tracked (Explore › Bravo). Low: supply drops. High: cordon, then fire.' }); } },
  quar2: { cond: () => { const F = facLive('quar'); return !!(F && !F.ally && !F.hunt && !F.refuse && F.att > -50 && (F.next || 0) <= S.day); }, w: 1.4, run: () => { const F = fac('quar'), inf = Math.round(F.inf || 0); F.next = S.day + 6; showEventPopup({ ask: 'quar2', thread: 'quar', ctx: 'A team with swabs and clipboards is at the gate.', msgs: [`Routine inspection. Infection here stands at ${inf}%.`, 'Open the gate please.', 'We need to swab everyone. It takes about ten minutes.'], title: '🪖 INSPECTION', text: `A Quarantine Command team is at the gate with swabs, clipboards and no sense of humor. Infection stands at ${inf}%.`, buttons: [
    { id: 'inspect', label: 'Let them inspect', say: 'Gate\'s open.', gain: inf < 40 ? '+2 💊 medicine · +6 🔸 ammo' : (S.sv.some((x) => x.wounded || x.hp < x.max * .5) ? 'They treat your worst case' : ''), lose: inf < 40 ? '' : 'You will fail' + ((S.meds || 0) >= 1 ? ` · −${Math.min(2, Math.floor(S.meds))} 💊 medicine` : ''), rec: inf < 40, fn: () => { if (inf < 40) { facAdd('quar', 12); addLoot({ meds: 2, ammo: 6 }, 'Quarantine Command'); result('🪖 PASSED', 'The officer almost smiles. Almost.', '💊 +2 🔸 +6 · Command trusts you more', ['Inspection passed. Leaving 2 medicine and 6 ammo.', 'Good work. Keep it up.']); } else { facAdd('quar', -8); const q = S.sv.filter((x) => x.wounded || x.hp < x.max * .5)[0]; if (q) { q.hp = q.max; q.wounded = false; } const took = Math.min(2, Math.floor(S.meds || 0)); S.meds = Math.max(0, (S.meds || 0) - 2); ui(); result('🪖 FAILED', `They treat ${q ? q.name : 'the worst case'} themselves, bill you for the medicine and write a long report.`, (took ? `💊 −${took} · ` : '') + 'Command trusts you less', ['Inspection failed.', ...(q ? [`We treated ${q.name} ourselves. Medicine billed to you.`] : []), "You'll get our full report. It's a long one."]); } } },
    { need: { meds: 3 }, id: 'meds', label: 'Hand over medicine', say: 'Take 3 medicine instead?', gain: inf > 0 ? `Infection −${Math.min(10, Math.round(inf))}%` : '', lose: '−3 💊 medicine', fn: () => { if (!pay({ meds: 3 })) return result('🪖 NOTHING TO GIVE', 'You have no medicine to spare. They note that down too.', '', ['You have no medicine.', 'Noted.']); facAdd('quar', 6); F.inf = Math.max(0, (F.inf || 0) - 10); result('🪖 A DONATION', 'The clipboard is put away.', 'Command trusts you a little more' + (inf > 0 ? ` · infection −${Math.min(10, Math.round(inf))}%` : ''), ["Received. That'll do for this time. 📋"]); } },
    { id: 'no', label: 'Keep the gate shut', say: 'Not today.', fn: () => { facAdd('quar', -15); result('🪖 REFUSED', '"Noted," says the officer, and writes for a long time.', 'Command trusts you much less', ['Noted.', "You're not helping yourselves.", "This is going in the report."]); } }] }); } },
  quar3: { cond: () => { const F = facLive('quar'); return !!(F && !F.ally && !F.hunt && !F.refuse && F.att >= 50 && !askOpen('quar3')); }, w: 3, run: (re) => { const F = fac('quar'); showEventPopup({ ask: 'quar3', thread: 'quar', ctx: re ? '' : undefined, msgs: re ? askRe('quar3') : ["Major Okafor here. You're the healthiest town in the district.", "Command wants to make you an official Safe Zone. We'd send you supplies and one of my soldiers.", "In return, we'd have somewhere safe to send survivors. What do you say?"], title: '🪖 SAFE ZONE STATUS', text: 'Major Okafor comes in person. "You\'re the healthiest town in the district. Command wants to make you an official Safe Zone. We\'d send you supplies and one of my soldiers. In return, we\'d have somewhere safe to send survivors."', stage: { scene: 'party', head: 'Safe Zone', icon: '🤝', badge: 'Alliance', hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: 'Quarantine Command offers Safe Zone status.', buttons: [
    { id: 'ally', label: 'Accept', say: 'We accept.', gain: (newRoom() > 0 ? 'A soldier joins · ' : '') + 'They are your ally' + allyBnr(), lose: newRoom() > 0 ? '' : 'No room for their soldier', rec: true, fn: () => { askYes('quar3'); F.ally = true; F.att = Math.max(F.att, 75); const v = newcomer('Guard', 5); if (v) say(v.name + ', a soldier, joined the Haven.', true); oweIn('banner', ['ally', 'The Haven is a Quarantine Command Safe Zone.'], 300); }, ans: [newRoom() > 0 ? 'Welcome aboard. Your soldier is on the way. 🪖' : 'Welcome aboard. 🪖'] },
    { id: 'no', label: 'We stay independent', say: 'We stay independent.', tip: re ? '' : askTip('quar3'), fn: () => askNo('quar3', re, () => facAdd('quar', -10)), ans: ['Understood. The offer stays open.', 'Contact us if you change your mind.'] }] }); } },
  /* 3D.138 HELIX BIOTECH */
  helix1: { cond: () => (S.lvl || 1) >= 9 && S.day >= 24 && !fac('helix').met && S.sv.length >= 5, w: 3, run: () => { const F = fac('helix'), q = S.sv.filter((x) => x.hp > 0).sort((a, b) => (a.l || 1) - (b.l || 1))[Math.floor(S.sv.length / 2)] || S.sv[0]; F.met = true; F.att = 0; F.immune = q.name; q.immune = true; F.next = S.day + 3; showEventPopup({ title: '🧬 ' + q.name.toUpperCase() + ' WAS BITTEN', text: `${q.name} hid it for two days. The bite is deep and it is definitely a bite. And it is healing. No fever, no gray skin, nothing. ${q.name} asks everyone to stop staring.`, gains: `${q.name} is immune. Somebody is going to want to know why.`, buttons: [{ label: 'OK', fn: () => radio('helix', rLine('helixMeet'), { level: 'important' }) }] }); } },
  helix2: { cond: () => { const F = facLive('helix'); return !!(F && !F.ally && !F.taken && helixWho() && (F.next || 0) <= S.day); }, w: 1.6, run: () => { const F = fac('helix'), q = helixWho(); F.next = S.day + 4; showEventPopup({ thread: 'helix', ctx: 'A spotless white van parks at the gate.' + (!chose('voss') && !hvGone('Amy') ? ' Amy, from the barn door, where the van can\'t see her: "It\'s their blood, and it\'s your town{, me}. You decide."' : chose('voss') === 'give' ? ' Last time you gave a sample.' : chose('voss') ? ' Last time you refused.' : ''), msgs: ['Hi! Dr. Voss, Helix Biotech 🧬', `We'd love a little of ${q.name}'s blood. Or, ideally, all of ${q.name}.`, 'We pay very well! 😊'], title: '🧬 A VISIT FROM HELIX', text: `A spotless white van. Dr. Voss does not get out; a speaker on the roof does the talking. "We'd like a little of ${q.name}'s blood. Or, ideally, all of ${q.name}. We pay very well."`, buttons: [
    { label: `Give a blood sample`, say: 'A blood sample. That\'s it.', gain: '+10 🔬 research · +2 💊 medicine', lose: `${q.name} gets hurt · Helix learns more`, rec: true, fn: () => { vossChose('give', q); q.hp = Math.max(1, Math.round(q.hp - q.max * .3)); S.rp = (S.rp || 0) + 10; addLoot({ meds: 2 }, 'Helix Biotech'); facAdd('helix', 14); result('🧬 A SMALL SCRATCH', `${q.name} is pale and furious. Helix sends a thank-you crate.`, '🔬 +10 💊 +2 · Helix is pleased', ['Sample received! A thank-you crate is on its way 📦', `${q.name} glared at us the whole time. We put that in the file.`]); } },
    { label: `Sell ${q.name} to them`, say: `Take ${q.name}.`, gain: '+60 ⚙️ scrap · +1 🎁 Helix gear', lose: `${q.name} is gone for good · Everyone is much less happy`, fn: () => { vossChose('sell', q); S.sv = S.sv.filter((x) => x !== q); goneAdd(q); S.mat += 60; const id = facGear('helix'); stashAdd(id); F.immune = null; F.sold = true; F.att = 60; for (const x of S.sv) x.sat = Math.max(0, (x.sat || 0) - 25); logEvent(`${q.name} was sold to Helix Biotech.`, 'important'); ui(); result('🧬 SOLD', `${q.name} is walked to the van without a word. Nobody in town will look at you.`, `⚙ +60, ${ITEMS[id].name} · everyone is much less happy`, [`${q.name} is in the van. 60 scrap and a ${ITEMS[id].name} sent.`, 'Pleasure doing business! 😊', 'Nobody in your town is looking at you, by the way.']); } },
    { label: 'Tell them to leave', say: 'Leave. Now.', lose: `They may come for ${q.name}`, fn: () => { vossChose('refuse', q); facAdd('helix', -22); result('🧬 THE VAN LEAVES', '"We\'ll be in touch," says the speaker, pleasantly.', 'Helix will come and take what it wants', ['Understood!', 'We\'ll be in touch 🙂']); } }] }); } },
  helix3: { cond: () => { const F = facLive('helix'); return !!(F && !F.ally && F.att >= 50 && !F.taken && !askOpen('helix3')); }, w: 3, run: (re) => { const F = fac('helix'); showEventPopup({ ask: 'helix3', thread: 'helix', ctx: re ? '' : undefined, msgs: re ? askRe('helix3') : ['Great news! Legal approved a partnership 🎉', 'You keep your friend. We send supplies, lab results and the serum.', "And there's nothing to sign! Legal likes it that way."], title: '🧬 RESEARCH PARTNERS', text: '"You\'ve been so helpful," says the speaker on the van, "that Legal has approved a partnership. You keep your friend. We send supplies, lab results and the serum. And there is nothing to sign."', stage: { scene: 'party', head: 'Helix Biotech', icon: '🤝', badge: 'Alliance', hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: 'Helix offers a research partnership.', buttons: [
    { id: 'ally', label: 'Agree', say: 'Deal.', gain: (S.vaccine ? '' : 'The vaccine · ') + 'They are your ally' + allyBnr(), lose: 'Helix keeps studying your town', rec: true, fn: () => { askYes('helix3'); F.ally = true; F.stalk = null; S.vaccine = true; F.att = Math.max(F.att, 75); oweIn('banner', ['ally', 'The Haven and Helix Biotech are research partners. The vaccine is yours.'], 300); }, ans: ['Wonderful! The serum is yours 💉'] },
    { id: 'no', label: 'No deal', say: 'No deal.', lose: S.vaccine ? '' : 'No vaccine', tip: re ? '' : askTip('helix3'), fn: () => askNo('helix3', re, () => facAdd('helix', -10)), ans: ['Totally fine! The offer stays open 🙂'] }] }); } },
  /* 3D.138 THE HOLLOW */
  hollow1: { cond: () => (S.lvl || 1) >= 11 && S.day >= 32 && !fac('hollow').met, w: 3, run: () => { const F = fac('hollow'); F.met = true; F.att = -60; F.int = 20; F.dead0 = (S.fallen || []).length; F.whisperNext = S.day + 2; F.nightNext = S.day + 3; showEventPopup({ title: '🕯 THE HOLLOW', text: 'The night watch swears one of the zombies at the fence was humming. In the morning there is a candle burning outside the gate, and a note in careful handwriting: "They are not monsters. They are the congregation. Come and walk with us."', gains: 'The Hollow feed on unhappy people and on your dead. Keep spirits up; kill their shepherds.', buttons: [{ label: 'OK', fn: () => radio('hollow', rLine('hollowMeet'), { level: 'important' }) }] }); } },
  /* 3D.137 THE FOUNDRY */
  foundry1: { cond: () => (S.lvl || 1) >= 5 && S.day >= 10 && !fac('foundry').met, w: 3, run: () => { const F = fac('foundry'); F.met = true; F.ren = Math.round(S.ren + 20); F.next = S.day + 3; showEventPopup({ ask: 'foundry1', thread: 'foundry', ctx: 'Six people in homemade plate armor clank up to the gate.', msgs: ['This is Forgemaster Hale, from the Foundry, two valleys over.', 'We make weapons and armor, and you look like you could use some.', 'Let\'s do business. 🔨'], title: '🏭 THE FOUNDRY', text: 'Six people in homemade plate armor clank up to the gate. Their leader lifts a welding mask. "Forgemaster Hale, from the Foundry, two valleys over. We make weapons and armor, and you look like you could use some. Let\'s do business."', stage: { scene: 'arrive', head: 'The Foundry', icon: '🏭', badge: 'Visitors', hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: 'The Foundry wants to do business.', buttons: [
    { need: { mat: 12 }, id: 'buy', label: 'Buy steel', say: 'Sell us some steel.', gain: '+1 🎁 Foundry gear', lose: '−12 ⚙️ scrap', fn: () => { if (!pay({ mat: 12 })) return result('🏭 NO SCRAP, NO STEEL', 'Hale shrugs. "Come back when you can pay for it."', '', ["You don't have enough scrap for that.", 'Come back when you do.']); const id = foundryGear(); stashAdd(id); facAdd('foundry', 8); result('🏭 A FAIR PRICE', 'It is heavy, ugly and extremely well made.', `${ITEMS[id].name} added to the stash`, [`${ITEMS[id].name}, delivered.`, "It's heavy, it's ugly and it's very well made. A bit like me."]); } },
    { id: 'tour', label: 'Show them around', say: 'Come in, have a look around.', lose: 'They learn from your town', fn: () => { facAdd('foundry', 10); F.ren += 15; result('🏭 THE GRAND TOUR', 'They nod at everything and take a worrying number of notes.', 'The Foundry likes you more · They learned a thing or two', ["Nice place you've got here.", 'We might borrow a few of your ideas.']); } },
    { id: 'no', label: 'Not today', say: 'Not today.', fn: () => { facAdd('foundry', -6); }, ans: ['Suit yourself. We\'ll ask again.'] }] }); } },
  foundry2: { cond: () => { const F = (S.fac || {}).foundry; return !!(F && F.met && !F.ally && !F.war && facOk('foundry') && F.att > -40 && (F.next || 0) <= S.day); }, w: 1.4, run: () => { const F = fac('foundry'), w = 8 + 2 * Math.floor((S.lvl || 1) / 3), st = 6 + 2 * Math.floor((S.lvl || 1) / 3); F.next = S.day + 3; showEventPopup({ ask: 'foundry2', thread: 'foundry', ctx: 'A Foundry carter pulls up with an empty wagon.', msgs: [`We're building a new furnace and we need ${w} wood and ${st} stone.`, "We'd pay you in steel for it."], title: '🏭 AN ORDER FROM THE FOUNDRY', text: `A Foundry carter pulls up with an empty wagon. "We're building a new furnace and we need ${w} wood and ${st} stone. We'd pay you in steel for it."`, buttons: [
    { need: { wood: w, stone: st }, label: 'Fill the order', say: 'Loading the wagon now.', id: 'fill', gain: '+1 🎁 Foundry gear', lose: `−${w} 🪵 wood · −${st} 🪨 stone`, rec: true, fn: () => { if (!pay({ wood: w, stone: st })) return result('🏭 SHORT', 'You don\'t have it. The carter sighs and turns the wagon around.', '', ["You don't have enough.", 'So my driver came all this way for nothing. Great.']); const id = foundryGear(); stashAdd(id); facAdd('foundry', 14); renownGain(2, 'The Foundry'); result('🏭 PAID IN STEEL', 'The wagon leaves full. A crate stays behind.', `${ITEMS[id].name} added to the stash · the Foundry likes you more`, ["The wagon's full, thank you. We left you a crate.", 'Mind your fingers when you open it.']); } },
    { need: { wood: w, stone: st }, id: 'double', label: 'Charge them double', say: 'Double price.', gain: '+14 ⚙️ scrap', lose: `−${w} 🪵 wood · −${st} 🪨 stone`, fn: () => { if (!pay({ wood: w, stone: st })) return result('🏭 SHORT', 'You don\'t have it anyway.', '', ["You want double, and you don't even have it?"]); S.mat += 14; facAdd('foundry', -8); ui(); result('🏭 DAYLIGHT ROBBERY', 'They pay. They also remember.', '⚙ +14 · the Foundry likes you less', ['Fine. Here\'s your money.', 'We won\'t forget that price, though.']); } },
    { id: 'no', label: 'We need it ourselves', say: 'We need it ourselves.', fn: () => { facAdd('foundry', -9); }, ans: ["Fine. We'll find it somewhere else."] }] }); } },
  foundry3: { cond: () => { const F = (S.fac || {}).foundry; return !!(F && F.met && !F.ally && facOk('foundry') && F.att >= 50 && !askOpen('foundry3')); }, w: 3, run: (re) => { const F = fac('foundry'); showEventPopup({ ask: 'foundry3', thread: 'foundry', ctx: re ? '' : undefined, msgs: re ? askRe('foundry3') : ["It's Hale. I've got something serious to ask you.", 'Two towns are harder to beat than one, so I think we should team up.', 'What do you think? Sister towns?'], title: '🏭 SISTER TOWNS?', text: 'Forgemaster Hale comes in person, without the armor for once. "Two towns are harder to beat than one, so I think we should team up. Sister towns?"', stage: { scene: 'party', head: 'The Foundry', icon: '🤝', badge: 'Alliance', hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: 'The Foundry offers to be sister towns.', buttons: [
    { id: 'ally', label: 'Shake on it', say: 'Shake on it. 🤝', gain: 'They are your ally' + allyBnr(), lose: 'You can\'t raid them', rec: true, fn: () => { askYes('foundry3'); F.ally = true; F.war = false; F.att = Math.max(F.att, 75); oweIn('banner', ['ally', 'The Haven and the Foundry are sister towns.'], 300); }, ans: ['Good.', 'I\'ll tell the forge to stop swearing about you.'] },
    { id: 'no', label: 'Not yet', say: 'Not yet.', tip: re ? '' : askTip('foundry3'), fn: () => askNo('foundry3', re, () => facAdd('foundry', -8)), ans: ['Hm. Fine.'] }] }); } },
  foundry4: { cond: () => { const F = (S.fac || {}).foundry; return !!(F && F.met && !F.ally && facOk('foundry') && F.att <= -40 && (F.truceAsk || 0) + 6 <= S.day && !askOpen('foundry4')); }, w: 2, run: (re) => { const F = fac('foundry'), c = truceCost(); if (!re) F.truceAsk = S.day; showEventPopup({ ask: 'foundry4', thread: 'foundry', ctx: re ? '' : 'An envoy waits at the gate under a white rag.', msgs: re ? askRe('foundry4') : [F.war ? 'This war is costing both of us.' : 'This feud is costing both of us.', `Give us ${c} scrap and we'll ${F.war ? 'stop the raids' : 'leave your town alone'}.`, "I mean it. We've got a white flag and everything 🏳️"], title: '🏭 A FOUNDRY ENVOY', text: `An envoy under a white rag. "This is costing both towns. ${c} scrap for our trouble, and the trouble stops."`, buttons: [
    { need: { mat: c }, label: 'Pay for a truce', say: 'Truce. Sending the scrap.', id: 'truce', gain: (F.war ? 'The raids stop' : 'Sabotage stops') + (F.took ? ` · Your ${fdNm(F.took)} comes back` : S.fdB ? ` · You keep your ${fdNm(S.fdB)}` : ''), lose: `−${c} ⚙️ scrap`, fn: () => { if (!pay({ mat: c })) return result('🏭 NO DEAL', 'You can\'t cover it. The envoy leaves.', '', ["You don't have that much.", 'Then no deal.']); askYes('foundry4'); F.att = 0; F.war = false; F.revenge = 0; F.raidAt = 0; F.sabAt = 0; F.ren = Math.round(S.ren + 40); fdPeace('The Foundry put it back, as agreed.'); fdFree('The Foundry brought it back, as agreed.'); result('🏭 A TRUCE', 'Hands are shaken, stiffly. The Foundry tells everyone it won.', 'Sabotage and raids stop · attitude back to Wary', ['Truce. Raids and sabotage stop.', "We're still telling everyone we won, though."]); } },
    { id: 'no', label: 'Tell them to get used to losing', say: 'Get used to losing.', lose: F.war ? 'The raids go on' : 'Sabotage goes on' + ((F.att || 0) <= -50 ? ' · Raids may start' : ''), tip: re ? '' : askTip('foundry4'), fn: () => { askNo('foundry4', re, () => facAdd('foundry', -10)); result('🏭 THE ENVOY LEAVES', 'The rag goes back in a pocket.', '', [F.war ? 'Then the war goes on. That was your choice.' : 'Then nothing changes. That was your choice.']); } }] }); } },
  rival1: { cond: () => false, w: 1.5,   /* 3D.104 replaced by the Toll Kings (toll1) */ run: () => showEventPopup({ title: '🏴 IRONFIELD RIDERS', text: 'Riders from Ironfield, a town to the east, demand tribute: "Pay, or we take it."', buttons: [
    { label: 'Pay 8 scrap', fn: () => { if (!pay({ mat: 8 })) { spawnRaid(); return result('🏴 THEY ATTACK', 'You couldn\'t pay. The riders attack!'); } S.nextRaid = Math.max(S.nextRaid, S.day + S.hour / 24 + 4); storyLater('rival2', 4); result('🏴 TRIBUTE PAID', 'They leave. No raiders for 4 days.'); } },
    { label: 'Refuse', fn: () => { spawnRaid(); spawnRaid(); S.rivalFight = true; storyLater('rival3', 1); result('🏴 THEY ATTACK', 'Two raiding parties ride in at once!'); } }] }) },
  rival2: { chain: true, run: () => { S.food += 10; S.water += 6; ui(); result('🏴 IRONFIELD TRADERS', 'Ironfield sends a cart of supplies as a sign of peace.', '+10 food · +6 water'); } },
  rival3: { chain: true, run: () => { renownGain(15, 'Ironfield backs down'); result('🏴 IRONFIELD BACKS DOWN', 'Word spreads that the Haven stood its ground.', '+15 Renown'); } },
  sick: { cond: () => S.sv.length >= 4, w: 1.2, run: () => { const s = pickSv(); if (!s) return; showEventPopup({ title: '🤒 ' + s.name.toUpperCase() + ' IS SICK', text: `${s.name} has a fever and can barely stand.`, buttons: [
    { get label() { return canPay({ mat: 2, water: 3 }) ? 'Treat (2 scrap, 3 water)' : `Treat · short ${missText({ mat: 2, water: 3 })}`; }, get disabled() { return !canPay({ mat: 2, water: 3 }); }, fn: () => {   /* 3D.480 bug B47: offered with no water, and a tap lost the choice */ if (!pay({ mat: 2, water: 3 })) return result('NOT ENOUGH SUPPLIES', `${s.name} will have to ride it out.`); s.sat = Math.min(100, (s.sat || 0) + 5); result('🤒 RECOVERING', `${s.name} will be fine.`); } },
    { label: 'Let them rest', fn: () => { s.hp = Math.max(1, Math.round(s.max * .45)); s.fatigue = 90; result('🤒 A ROUGH FEW DAYS', `${s.name} is weak for a while.`); } }] }); } },
  lostkid: { cond: () => S.day >= 5 && errandTeam('kid', 2).length === 2, w: .8, run: () => { const t = errandTeam('kid', 2); showEventPopup({ title: '🧒 A LOST CHILD', text: 'A child is crying somewhere beyond the walls.', stage: { scene: 'radio', head: 'A lost child', team: t, who: t.map((q) => q.name).join(' & ') + ' can go', quiet: true }, short: 'A child is crying beyond the walls.', chips: ['Search: about 5 hours'], buttons: [
    { label: `Send ${t.map((q) => q.name).join(' & ')}`, fn: () => { startErrand('kid', t); banner({ t: `🧒 ${t[0].name} and ${t[1].name} went searching`, who: t[0] }); } },
    { label: 'Too dangerous', fn: () => { for (const q of S.sv) { q.sat = Math.max(0, (q.sat || 0) - 4); moodAdd(q, -4, 'turned someone away'); } } }] }); } },
  drop: { cond: () => S.day >= 3 && !S.crates?.length && errandTeam('drop', 2).length >= 1, w: 1, run: () => crateCard(dropCrate()) },   /* 14c-ask-again.js */
  dog: { cond: () => !S.sv.some((q) => q.pet) || rnd() < .3, w: .7, run: () => showEventPopup({ title: '🐕 A STRAY DOG', text: 'A skinny dog has been following the patrols for days.', buttons: [
    { get label() { return canPay({ food: 2 }) ? 'Adopt (2 food)' : `Adopt · short ${missText({ food: 2 })}`; }, get disabled() { return !canPay({ food: 2 }); }, fn: () => { if (!pay({ food: 2 })) return; const p = newPet('dog'); (S.pets = S.pets || []).push(p); result('🐕 ' + p.name.toUpperCase(), `${p.name} has a home. Give the dog to a survivor from their Gear tab.`); } },
    { label: 'Shoo it away', fn: () => {} }] }) },
  medic: { cond: () => S.day >= 4, w: .8, run: () => showEventPopup({ title: '🩺 A WANDERING MEDIC', text: 'A traveling medic asks for shelter for the night.', buttons: [
    { get label() { return newRoom() <= 0 ? `Ask them to stay · no room (${popText('/')})` : 'Ask them to stay'; }, get disabled() { return newRoom() <= 0; }, fn: () => { const v = newcomer('Medic', 2); result('🩺 ' + (v ? v.name.toUpperCase() + ' STAYS' : 'NO ROOM'), v ? `${v.name} (Medic Lv.2) joins the Haven.` : 'No room. ' + medicTreats(.3)); } },
    { label: 'Ask for treatment', fn: () => result('🩺 PATCHED UP', medicTreats(.4)) }] }) },
  storm: { cond: () => S.day >= 3 && !seasonOf().snow, w: .5, run: () => { S.water = keepCap(supplyCap(), S.water, 8, 'water'); let t = 'Heavy rain fills every barrel.'; if (rnd() < .35) { const c = world.buildings.filter((b) => !OPEN_AIR.has(b.type) && !b.burnt); if (c.length && startFire(c[Math.floor(rnd() * c.length)], 25, 'Lightning')) t += ' Lightning struck a building!'; } ui(); result('⛈ STORM', t, '+8 water'); } },
  feast: { cond: () => S.sv.length >= 5 && S.food >= 12 && S.water >= 12 && S.sv.reduce((a, q) => a + (q.sat || 0), 0) / S.sv.length < 50,   /* 24 Dec: "Spirits are low", hours after a feast */ w: .9, run: () => showEventPopup({ title: '🎉 A FEAST?', text: 'Spirits are low. Someone suggests a feast to bring everyone together.', buttons: [
    { get label() { return canPay({ food: 6, water: 6 }) ? 'Hold a feast (6 food, 6 water)' : `Hold a feast · short ${missText({ food: 6, water: 6 })}`; }, get disabled() { return !canPay({ food: 6, water: 6 }); }, fn: () => { if (!pay({ food: 6, water: 6 })) return; for (const a of S.sv) { a.sat = Math.min(100, (a.sat || 0) + 15); moodAdd(a, 15, 'the feast'); for (const b of S.sv) if (a.id < b.id) addBond(a, b, 6); } SFX('reward'); result('🎉 WHAT A NIGHT', 'Everyone feels closer.', '+15 ♥ for everyone · bonds grow'); } },
    { label: 'Not now', fn: () => {} }] }) },
  gift: { cond: () => true, w: 1.5, run: () => { const e = TOWN_EVENT_DEFS[Math.floor(rnd() * TOWN_EVENT_DEFS.length)]; if (e.food) S.food += e.food; if (e.water) S.water += e.water; if (e.mat) S.mat += e.mat; if (e.ren) renownGain(e.ren, e.name); const g = []; if (e.food) g.push('+' + e.food + ' food'); if (e.water) g.push('+' + e.water + ' water'); if (e.mat) g.push('+' + e.mat + ' scrap'); if (e.ren) g.push('+' + e.ren + ' renown'); result(e.name.toUpperCase(), e.text, g.join(' · ')); ui(); } },
};
/* Claude's playtest, 24 Dec: a stray dog, a radio signal, "Today: Maya and Ben", Memories and "Update ready" opened over a breached gate with people bleeding out.
   They wait while zombies in or at the town are after somebody or at a wall or a building, or somebody is down; one that only wanders about nearby is no fight (the
   auditor: with those counted the test towns were "busy" 86 to 99% of the time and nothing ever came). Nothing waits longer than 8 game hours: S.evWait (the day's
   event), S.updOwe (Update ready) and S.memOwe (Memories) count the looks, about 17 to the hour. */
const FIGHT_MODES = new Set(['zattack', 'zrecover', 'zchase', 'zbreak', 'zbash', 'zdig', 'zleap', 'zfuse']);
const townBusy = () => !!(S.finale && isNight()) || S.sv.some((q) => q.mode === 'down') || cmdFoes().some((z) => FIGHT_MODES.has(z.mode));
const fightNear = () => townBusy() || zInTown();   /* no big card now */
/* 31 Dec (fun study, six audits; Sik Fai: "yes, build those fix"): a card the game brings by itself waits until the fight is over, then they come one at a time. Before, only the Banner's party did.
   At once: what the player tapped for, an emergency alert, a call (but not the one for a favour), a trip that wants an order, the boss, and any card with now: 1. due: the hour (nowH) a card with a time limit comes anyway.
   A fight is fightNear, or a horde that is still on its way (hordeOn); it is over when neither was seen for FIGHT_REST ticks. Nothing waits longer than 8 game hours, unless the horde is still on: that ends by the morning. */
const FIGHT_REST = 150; let fightT = -1e9, evNow = false;
const hordeOn = () => !!S.vanguard || (S.mobLeft || 0) > 0 || (S.bossOn != null && !!hordeBoss()) || !!(S.dh && S.dh.day === S.day && S.dh.came && !S.dh.over) || !!(S.crisis && S.crisis.q > 0 && isNight()) || !!(S.finale && isNight()) || (isNight() && S.z.some((z) => (z.horde || z.mob) && z.hp > 0 && !z.zoo && !zGone(z) && tkNear(z)));   /* what is left of a horde after its boss, or of a day horde after dusk, is still that fight */
const fightHold = () => { if (tick < fightT) fightT = -1e9;   /* another town was opened */ if (fightNear() || hordeOn()) fightT = tick; return tick - fightT < FIGHT_REST; };
const cardWaits = (o) => !!o.calm && !window.ZH_NO_HOLD /* the older checks */ && !(o.due != null && nowH() >= o.due) && fightHold() && (hordeOn() || nowH() - (o.calmH ??= nowH()) < 8);
/* a card that is still waiting when the town is closed comes again: the ones that only tell something (one button or none). What asks something is kept by its own rules (S.ask, S.obit, S.owed, S.crates). From gameSave; heldLoad after a load */
const heldCards = () => eventQueue.filter((e) => e.calm && !e.valid && !e.onAnswer && !e.ask && !e.mem && (e.keep || !(e.buttons && e.buttons.length > 1))).slice(0, 30).map((e) => { const s = e.stage || {}, t = (x) => (x == null ? undefined : String(x)); return { title: t(e.title || s.head), text: t(e.text || e.short), gains: t(e.gains), report: t(e.report), cls: t(e.cls) }; }).concat(lootWait.map((o) => ({ title: o.title, text: [o.sub, o.story, o.note].filter(Boolean).join('<br>'), gains: (o.entries || []).map((e) => (e.item ? e.name : `+${e.n} ${e.name}`)).join(' · ') })));
const askedNow = (f) => { for (const e of eventQueue) if (f(e)) { e.calm = false; e.auto = 0; } nextEventPopup(); };   /* the player taps for a card that is still waiting */
let heldIn = [];   /* read from the save, not in the queue yet */
function heldLoad() { if (titleOn) return; const L = heldIn; heldIn = []; for (const c of L) if (c && (c.text || c.report || c.title)) showEventPopup({ ...c, title: c.title || '', text: c.text || '', calm: true, buttons: [{ label: 'OK' }] }); }
const byTap = () => { const e = typeof window !== 'undefined' && window.event; return !!e && /^(click|pointer|mouse|touch|key)/.test(e.type); };
const waitOver = (k) => { if (!S[k] || (fightHold() && (++S[k] < 134 || hordeOn()))) return false;   /* a horde's night is longer than the limit: it waits for the morning */
  delete S[k]; return evNow = true; };   /* it has waited already: its card does not wait a second time */
function townEventTick() {
  if (tick % 24000 === 0 && tick > 0 && !(S.fd && S.day <= 2)) S.evWait = 1;   /* the first morning has its own card and its own visitor */
  if (tick % 60) return; fightHold();
  nemNews(); try { if (waitOver('evWait')) triggerTownEvent(); if (waitOver('famOwe')) famNews(); if (waitOver('memOwe')) memWeek(true); if (waitOver('updOwe') && S.rankReady) updReady(); } finally { evNow = false; }
}
function triggerTownEvent() {   /* once a day: a due chain step first, else a random eligible event */
  S.storyQ = S.storyQ || []; const due = S.storyQ.find((q) => q.day <= S.day && !(['toll3', 'rival3'].includes(q.id) && quietOn()) && !(q.id === 'toll3' && bossNear()));   /* 3D.252: the Toll Collector waits out a boss day */
  if (due) { S.storyQ = S.storyQ.filter((q) => q !== due); STORY[due.id] && STORY[due.id].run(); return; }
  const pool = Object.entries(STORY).filter(([k, e]) => !e.chain && e.cond() && k !== S.lastStory && !(k === 'radio1' && S.radioDone) && !(k === 'rival1' && S.rivalDone));
  let tot = pool.reduce((a, [, e]) => a + e.w, 0), r = rnd() * tot; for (const [k, e] of pool) { r -= e.w; if (r <= 0) { S.lastStory = k; if (k === 'radio1') S.radioDone = true; if (k === 'rival1') S.rivalDone = true; e.run(); return; } }
}
const eventQueue = []; let modalOpen = false, guest = null;
/* stage: { scene: 'arrive' | 'party' | 'danger' | 'sad', head, icon, badge, hero (survivor), crowd: [survivors] } */
function stageHtml(st) {
  const fig = (s, pose) => (window.ZH3D && ZH3D.figure && s ? ZH3D.figure(s, pose) : null), img = (u, cls) => (u ? `<div class="sa ${cls}"><img src="${u}" alt=""></div>` : '');
  if (st.scene === 'radio' || st.scene === 'drop') {   /* V3D.17: the radio crackling (or a crate coming down), and the people who would go */
    const team = (st.team || []).slice(0, 2).map((q, i) => img(fig(q, 'ready'), 'team t' + i)).join('');
    const prop = st.scene === 'drop' ? '<div class="chute"><div class="canopy"></div><div class="lines"></div><div class="crate"></div></div><div class="dust"></div>' : st.quiet ? '' : '<div class="radioSet"><i class="ant"></i><span class="sig"></span><span class="sig s2"></span><span class="sig s3"></span></div>';
    return `<div class="evStage ${st.scene === 'drop' ? 'arrive' : 'radio'}"><div class="cloud" style="left:10%"></div><div class="cloud" style="left:62%;animation-delay:-7s;top:30px"></div><div class="hills"></div><div class="fence"></div><div class="ground"></div>${prop}${team}${st.who ? `<div class="who">${esc(st.who)}</div>` : ''}</div>`;
  }
  if (st.scene === 'boss') {   /* V3D.17: the boss itself lumbers in from the right, under a red sky */
    const K = BOSS_KINDS[st.boss] || BOSS_KINDS.mutant, z = window.ZH3D && ZH3D.zombieFigure, mk = z && ZH3D.bossModel ? ZH3D.bossModel(st.boss) : K.look, f1 = z && z(mk, 0, K.run, st.nem), f2 = z && z(mk, 1, K.run, st.nem);   /* 3D.571: the boss's own model, never the old zombie (K.look 'boss' had none); drawn once its file is in */
    if (z && !f1) zPicLater(mk, (im) => z(mk, +im.dataset.zk, K.run, st.nem));
    return `<div class="evStage danger boss"><div class="hills"></div><div class="fence"></div><div class="ground"></div>
      <div class="sa mid walkR${K.run ? ' fast' : ''}" style="--bs:${(K.sc / 1.6).toFixed(2)}">${z ? `<img class="w1" src="${f1 || ZPIC_NONE}" data-zpic="${mk}" data-zk="0" alt=""><img class="w2" src="${f2 || ZPIC_NONE}" data-zpic="${mk}" data-zk="1" alt="">` : ''}</div><div class="bossName">${st.nm || K.name}</div></div>`;
  }
  if (st.scene === 'newcomer') {   /* one person walks in from the left to the middle and waves (two frames swap) */
    const f1 = fig(st.hero, 'wave1'), f2 = fig(st.hero, 'wave2');
    return `<div class="evStage arrive"><div class="cloud" style="left:10%"></div><div class="cloud" style="left:62%;animation-delay:-7s;top:30px"></div><div class="hills"></div><div class="fence"></div><div class="ground"></div>
      <div class="sa mid walkL">${z ? `<img class="w1" src="${f1 || ZPIC_NONE}" data-zpic="${mk}" data-zk="0" alt=""><img class="w2" src="${f2 || ZPIC_NONE}" data-zpic="${mk}" data-zk="1" alt="">` : ''}</div></div>`;
  }
  const crowd = (st.crowd || []).slice(0, 2), sc = st.scene || 'arrive';
  const heroPose = sc === 'arrive' ? 'wave' : sc === 'danger' ? 'ready' : sc === 'sad' ? 'down' : 'cheer', crowdPose = sc === 'danger' ? 'ready' : sc === 'sad' ? 'down' : 'cheer';
  const conf = sc === 'arrive' || sc === 'party' ? Array.from({ length: 14 }, (_, i) => `<i class="conf" style="left:${(i * 7.3 + 3) % 100}%;background:${['#ffd45c', '#ff9ab0', '#9be2ff', '#a8e08a'][i % 4]};animation-delay:${(i * .37) % 2.2}s"></i>`).join('') : '';
  return `<div class="evStage ${sc}"><div class="cloud" style="left:10%"></div><div class="cloud" style="left:62%;animation-delay:-7s;top:30px"></div><div class="hills"></div><div class="fence"></div><div class="ground"></div>
    <div class="glow"><div class="ic">${st.icon || '★'}</div>${st.badge ? `<div class="bd">${st.badge}</div>` : ''}</div>
    ${crowd.map((s, i) => img(fig(s, crowdPose), `l${i} ${sc === 'danger' ? 'shake' : sc === 'sad' ? '' : 'hop d' + (i + 1)}`)).join('')}
    ${img(fig(st.hero, heroPose), 'r0 ' + (sc === 'arrive' ? 'walkin' : sc === 'danger' ? 'shake' : sc === 'party' ? 'hop' : ''))}${conf}</div>`;
}
const others = (s, n = 2) => S.sv.filter((q) => q !== s && q.hp > 0).slice(0, n);
let curEv = null;
/* careless player's playtest, 24 Dec: cards lay on top of each other (a trip's report over "Update ready", the Trader over Needs you, Build behind "Update
   complete"). A card the game brings by itself waits until the menu or the loot window that is open is shut; one that answers a tap comes at once. */
let tapT = -1e9; for (const k of ['pointerdown', 'click']) document.addEventListener(k, () => { tapT = performance.now(); }, true);
const layerUp = () => !!document.getElementById('lootRev') || !!(menuEl || (menuEl = document.getElementById('infoPanel'))) && menuEl.classList.contains('show');
/* Claude's playthrough, 24 Dec: "Sending 2 medicine now" and "Loading the wagon now" stood there with none in store, and a tap got the angry answer.
   need: what a choice costs. With less than that in store the button is grey and says what is short. */
function needOff(o) { const chat = o.thread && phoneOn(); for (const b of o.buttons || []) { if (!b.need || canPay(b.need)) continue; b.disabled = true; b.rec = false; if (chat) { b.gain = ''; b.lose = ''; b.sub = 'Not enough in store: short ' + missText(b.need); } else b.label += ' · short ' + missText(b.need); } }
function showEventPopup(o) { if (testHas()) return;   /* the gun truck test: no cards of the ordinary town over it */ if (performance.now() - tapT > 600) o.auto = 1; if (o.calm == null && !(o.now || evNow || o.alert || o.call || o.encRef || byTap())) o.calm = true; if (o.calm) o.calmH = nowH(); for (const k of ['ctx', 'text']) if (typeof o[k] === 'string') o[k] = meSub(o[k]); if (Array.isArray(o.msgs)) o.msgs = o.msgs.map(meSub);   /* owner, 21 Dec: the player's name in a card's words ({, me}) */
  if (o.onAnswer) { for (const b of o.buttons || []) { const f = b.fn; b.fn = (...x) => { o.onAnswer(); return f && f(...x); }; } }   /* overnight save check (20 Dec): a card that must come back after a reload clears its mark when answered */
  if (o.encRef) eventQueue.unshift(o); else eventQueue.push(o); nextEventPopup(); }   /* 3D.172 round 3: a trip card goes to the front, so it is not decided while it waits behind a move-in request */
function nextEventPopup() {
  const m = $('eventModal'); if (!m || m.innerHTML || !eventQueue.length || sel) return;
  if (S.cut || gtCtl() || ctOn()) { clearTimeout(nextEventPopup.t); nextEventPopup.t = setTimeout(nextEventPopup, 500); return; }   /* W328 (owner, 22 Dec: "it freezes the screen"): a card never opens over a scene; it waits until the scene is over. It stood under the scene, stopped the clock the scene runs on, and could not be tapped */
  for (const q of eventQueue) if (cardWaits(q)) q.auto = 1;   /* a tap from the fight is no tap for this card any more: it waits for an open menu too */
  if (cardWaits(eventQueue[0])) { const i = eventQueue.findIndex((q) => !cardWaits(q)); if (i > 0) eventQueue.unshift(...eventQueue.splice(i, 1)); else { clearTimeout(nextEventPopup.t); nextEventPopup.t = setTimeout(nextEventPopup, 500); return; } }   /* one that may come now goes past those that wait for the end of the fight */
  if (eventQueue[0].auto && layerUp()) { const i = eventQueue.findIndex((q) => !q.auto && !q.live && !cardWaits(q)); if (i > 0) eventQueue.unshift(...eventQueue.splice(i, 1)); }   /* a card the player asked for by a tap does not stand behind one that waits for the menu to close */
  if (eventQueue[0].live && menuPaused()) { clearTimeout(nextEventPopup.t); nextEventPopup.t = setTimeout(nextEventPopup, 500); return; }   /* 3D.486 bug B53: "Noah wants in" opened over the open Inventory; the newcomer waits at the gate until the menu closes */
  if (eventQueue[0].auto && layerUp()) { clearTimeout(nextEventPopup.t); nextEventPopup.t = setTimeout(nextEventPopup, 400); return; }
  const e = eventQueue.shift(); if (e.valid && !e.valid()) return nextEventPopup(); if (e.onShow) e.onShow(e); needOff(e); curEv = e; modalOpen = true; nfRender();   /* 3D.169 round 2: a trip card that waited behind another card could already be decided */
  const bt = e.buttons && e.buttons.length ? e.buttons : [{ label: 'OK' }];
  if (e.live) {   /* 3D.134 a small card under the real scene: the newcomer is standing there on the map, waving */
    const fg = window.ZH3D && ZH3D.figure ? ZH3D.figure(e.live, 'ready') : null; m.classList.add('live');
    m.innerHTML = `<div class="evBox frame liveCard">${fg ? `<img class="lcFace" src="${fg}" alt="">` : ''}<div class="lcTxt"><div class="evLine">${e.short}</div><div class="evChips">${(e.chips || []).map((c) => `<span>${c}</span>`).join('')}</div></div><div class="lcBtns">${bt.map((b, i) => `<button class="act${b.rec ? ' go' : ''} out" data-i="${i}"${i === 0 ? ' id="eventOk"' : ''}${b.disabled ? ' disabled' : ''}>${b.label}</button>`).join('')}</div></div>`;
    m.querySelectorAll('button[data-i]').forEach((el) => { el.onclick = () => { const b = bt[+el.dataset.i]; if (b && b.disabled) { el.disabled = true; return; } m.innerHTML = ''; m.classList.remove('live'); modalOpen = false; if (b && b.fn) b.fn(); nextEventPopup(); hvHead(); }; });
    hvHead();   /* the group chat's line steps aside for the card, and comes back after it */ SFX('event'); return;
  }
  if (e.alert && phoneOn()) {   /* 3D.380 (W249, fun idea 2): the big warnings as the phone's emergency alert: a red wash over the town, the alarm,
       a dark card at the top with EMERGENCY ALERT, the title, one line, a second small line, and two plain buttons side by side. Only for the big nights. */
    const A = e.alert; m.classList.add('emA');
    m.innerHTML = `<div class="emWash"></div><div class="emBox" role="alertdialog"><div class="emHd"><span class="emIc"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3 2 21h20z" fill="#fff"/><path d="M12 9v6" stroke="#d92d2d" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="18" r="1.4" fill="#d92d2d"/></svg></span><b>EMERGENCY ALERT</b><span class="emNow">now</span></div>`
      + `<div class="emT">${A.title}</div><div class="emL">${A.line}</div>${A.sub ? `<div class="emS">${A.sub}</div>` : ''}<div class="emBtns">${bt.map((b, i) => `<button data-i="${i}" class="emB${i === 0 && bt.length > 1 ? ' main' : ''}"${b.disabled ? ' disabled' : ''}>${b.label}</button>`).join('')}</div></div>`;
    m.querySelectorAll('button[data-i]').forEach((el) => { el.onclick = () => { const b = bt[+el.dataset.i]; if (b && b.disabled) return; m.innerHTML = ''; m.classList.remove('emA'); modalOpen = false; if (b && b.fn) b.fn(); nextEventPopup(); }; });
    SFX('alarm'); return;
  }
  if (e.mem && phoneOn()) { memPlay(m, e.mem, () => { m.innerHTML = ''; modalOpen = false; nextEventPopup(); }); return; }   /* 3D.392 Memories */
  if (e.fnd && phoneOn()) { slAskDraw(m, e, bt); return; }   /* one of the four asks you (14b-story-levels.js) */
  if (e.thread && phoneOn()) {   /* 3D.388 a faction texts you (txSplit, txLog above) */
    const k = e.thread, V = RADIO_V[k] || {}, FX = FACTIONS[k] || {}, sp = txSplit(e.text), old = (fac(k).msgs || []).slice(-14); m.classList.add('txA'); fac(k).un = 0; if (!old.length) hvFacFirst(k);
    m.innerHTML = `<div class="txWash"></div><div class="txBox" role="dialog"><div class="txHd"><span class="txAv" style="--txc:${V.col || '#888'}">${FX.icon || '✉'}</span><div class="txWho"><b>${esc(FX.name || k)}</b><small>${esc(V.who || '')}<span class="txMood">${txMood(k)}</span></small></div></div>`
      + `<div class="txList">${txRows(old)}${old.length && old[old.length - 1].d === S.day ? '' : `<div class="txDay">Today</div>`}</div><div class="txRep"></div></div>`;
    const L = m.querySelector('.txList'), R = m.querySelector('.txRep'), down = () => { L.scrollTop = L.scrollHeight; };
    const typing = (then, ms) => { L.insertAdjacentHTML('beforeend', '<div class="txB them txTy"><i></i><i></i><i></i></div>'); down(); setTimeout(() => { const t = L.querySelector('.txTy'); if (t) t.remove(); then(); }, ms || 850); };
    let held = e.ask && askOpen(e.ask) ? [] : null;   /* an offer opened again: its texts are kept only when the answer is no longer no, so that asking and saying no many times does not fill the chat */
    const say = (w, t) => { if (!t) return; if (held) held.push([w, t]); else txLog(k, w, t); L.insertAdjacentHTML('beforeend', txRow({ w, t })); down(); };
    /* 3D.389 (owner, 27 Nov: "change the language of the faction in the message to sound like a real conversation"): several short texts, "typing..." before each */
    const seq = (list, done) => { const q = list.filter(Boolean); const step = (i) => { if (i >= q.length) return done(); typing(() => { say('them', q[i]); step(i + 1); }, i ? 300 + Math.min(900, q[i].length * 14) : 850); }; step(0); };
    const close = () => { m.innerHTML = ''; m.classList.remove('txA'); modalOpen = false; nextEventPopup(); };
    const bt2 = bt.map((b) => (b.label === 'OK' && !b.say && e.replyOk ? Object.assign({}, b, { say: e.replyOk }) : b));
    const replies = () => { setTimeout(down, 0);   /* the answers make the texts' part shorter: keep the last text in view */ R.innerHTML = bt2.map((b, i) => `<button data-i="${i}" class="txO${b.rec ? ' go' : ''}"${b.disabled ? ' disabled' : ''}><span>${esc(b.say || b.label)}</span>${txGL(b)}${b.sub ? `<small>${esc(b.sub)}</small>` : ''}</button>`).join('');
      R.querySelectorAll('button[data-i]').forEach((el) => { el.onclick = () => { const b = bt2[+el.dataset.i]; if (!b || b.disabled) return; if (e.ask && b.id) choose(e.ask, b.id); if (held && b.id !== 'no') { const q = held; held = null; for (const x of q) txLog(k, ...x); } R.innerHTML = ''; say('me', b.say || b.label);
        const was = txFeel(k), sink = txSink = { out: [] }; try { if (b.fn) b.fn(); } finally { txSink = null; }
        m.querySelector('.txMood').innerHTML = txMood(k);
        const felt = txFelt(k, was);
        const ok = () => { for (const x of felt) { txLog(k, 'gain', x[2]); L.insertAdjacentHTML('beforeend', txFeltRow(x)); } if (b.tip) L.insertAdjacentHTML('beforeend', `<div class="txCtx">${esc(b.tip)}</div>`); R.innerHTML = '<button class="txO go txOk">OK</button>'; down(); R.querySelector('.txOk').onclick = close; };
        if (!sink.out.length && !b.ans) return setTimeout(felt.length ? ok : close, 650);
        const outs = sink.out.length ? sink.out : [{ chat: b.ans }];
        const next = (j) => { if (j >= outs.length) return ok(); const o = outs[j]; if (o.chat) return seq(o.chat, () => { say('gain', txNoMood(o.gains)); next(j + 1); });
          const p = txSplit(o.text); say('ctx', p.ctx); seq([p.said || o.title], () => { say('gain', txNoMood(o.gains)); next(j + 1); }); };
        setTimeout(() => next(0), 350); }; }); };
    say('ctx', e.ctx != null ? e.ctx : sp.ctx); seq(e.msgs || [sp.said], () => { if (e.gains) say('gain', String(e.gains).replace(/<[^>]+>/g, '')); replies(); });
    SFX('event'); return;
  }
  if (e.call && phoneOn()) {   /* 3D.386 (W249, fun idea 1; owner, 23 Nov: "SOS will be like an incoming call from the ally", "I like 1 to 6"): an ally
       on the radio as the phone's incoming call: the town dimmed, who is calling and from where, a ring that breathes round their sign, their
       words in one bubble, a small line for the cost; round buttons at the bottom, Decline (coral) and the answer (lime); any third choice as a pill.
       Declining a call that has `missed` leaves a "Missed call" row in Needs you with Call back. */
    const C = e.call, yes = bt[0], no = bt[bt.length - 1], mid = bt.slice(1, -1); m.classList.add('clA');
    const rb = (b, i, cls, svg) => `<div class="clRB"><button data-i="${i}" class="clR ${b.ic ? 'pk' : cls}"${b.disabled ? ' disabled' : ''} aria-label="${esc(b.label)}">${b.ic || svg}</button><span>${b.label}</span></div>`;
    const phone = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1z" fill="currentColor"/></svg>';
    m.innerHTML = `<div class="clWash"></div><div class="clBox" role="alertdialog"><div class="clVia">${C.via || 'Radio call'}</div><div class="clAv" style="--clc:${C.col || '#7fd35a'}"><i></i><i></i><b>${C.icon || '📻'}</b></div>`
      + `<div class="clWho">${C.who}</div><div class="clFrom">${C.from}</div><div class="clLine">${C.line}</div>${C.sub ? `<div class="clSub">${C.sub}</div>` : ''}`
      + (mid.length ? `<div class="clMid">${mid.map((b, i) => `<button data-i="${i + 1}" class="clPill"${b.disabled ? ' disabled' : ''}>${b.label}</button>`).join('')}</div>` : '')
      + `<div class="clBtns">${bt.length > 1 ? rb(no, bt.length - 1, 'no', `<span style="transform:rotate(135deg);display:flex">${phone}</span>`) : ''}${rb(yes, 0, 'yes', phone)}</div></div>`;
    m.querySelectorAll('button[data-i]').forEach((el) => { el.onclick = () => { const i = +el.dataset.i, b = bt[i]; if (!b || b.disabled) return; m.innerHTML = ''; m.classList.remove('clA'); modalOpen = false;
      if (b.fn) b.fn(); if (i === bt.length - 1 && bt.length > 1 && C.missed) missedCall(C); nextEventPopup(); }; });
    SFX('radio'); return;
  }
  if (e.report && phoneOn()) {   /* 3D.381 (W249): the morning report, "Yesterday at the Haven" */
    m.innerHTML = `<div class="evBox frame rpBox${e.cls ? ' ' + e.cls : ''}">${e.report}<div class="rpBtns${bt.length > 1 ? ' two' : ''}">${bt.map((b, i) => `<button data-i="${i}" class="act${b.rec ? ' go' : bt.length === 1 ? ' rec' : ''}">${b.label}</button>`).join('')}</div></div>`;
    m.querySelectorAll('.rpT').forEach((r) => { r.onclick = () => r.classList.toggle('open'); });
    m.querySelectorAll('button[data-i]').forEach((el) => { el.onclick = () => { const b = bt[+el.dataset.i]; m.innerHTML = ''; modalOpen = false; if (b && b.fn) b.fn(); nextEventPopup(); }; });
    SFX('event'); return;
  }
  if ((e.stage)) {   /* V3D.12: DV2-style stage card */
    m.innerHTML = `<div class="evBox frame stageCard"><div class="evTitle">${e.stage.head || 'News'}</div>${stageHtml(e.stage)}<div class="evLine">${e.short || e.title}</div>${e.chips ? `<div class="evChips">${e.chips.map((c) => `<span>${c}</span>`).join('')}</div>` : ''}${bt.map((b, i) => `<button class="act${bt.length === 1 || b.rec ? ' go' : ''} out" data-i="${i}"${i === 0 ? ' id="eventOk"' : ''}${b.disabled ? ' disabled' : ''}>${b.label}</button>`).join('')}</div>`; const t0 = performance.now(), hold = e.hold && (!navigator.webdriver || window.ZH_HOLD) ? e.hold : 0;   /* 24 Dec: a death card that opens under a finger busy with the fight is not closed by that tap */
    m.querySelectorAll('button[data-i]').forEach((el) => { el.onclick = () => { if (performance.now() - Math.max(t0, rvShut) < hold) return; const b = bt[+el.dataset.i]; m.innerHTML = ''; modalOpen = false; if (b && b.fn) b.fn(); nextEventPopup(); }; });
    SFX(e.stage.scene === 'sad' || e.stage.scene === 'danger' ? 'alarm' : 'event'); return;
  }
  m.innerHTML = `<div class="evBox frame${e.x ? ' hasX' : ''}">${e.x ? '<button class="evX" aria-label="Close">×</button>' : ''}<div class="evTitle out">${e.title}</div><div class="evText">${e.text}</div>${e.gains ? `<div class="evGain">${e.gains}</div>` : ''}${bt.map((b, i) => `<button class="act${bt.length === 1 || b.rec ? ' go' : ''} out" data-i="${i}"${i === 0 ? ' id="eventOk"' : ''}${b.disabled ? ' disabled' : ''}>${b.label}</button>`).join('')}</div>`;
  m.querySelectorAll('button:not(.tipMb)').forEach((el) => { el.onclick = () => { const b = el.classList.contains('evX') ? null : bt[+el.dataset.i]; m.innerHTML = ''; modalOpen = false; if (b && b.fn) b.fn(); else if (!b && e.onX) e.onX(); nextEventPopup(); }; });   /* 3D.240: x: true adds a ✕ that closes the card doing nothing (onX runs if given) */
}
const residents = () => S.sv.filter((s) => s.resident).length;
/* V2.33 DV2-style "Upgrade Town": each star has rating conditions; when all are met the player upgrades the town */
const RANK_REQ = [null, { ren: 60, flow: 2, events: 1, build: 'canteen', people: 7, bld: 10 }, { ren: 200, flow: 4, events: 2, build: 'storage', people: 11, bld: 18 }, { ren: 450, flow: 7, events: 4, build: 'barracks', people: 15, bld: 26 }, { ren: 900, flow: 10, events: 6, build: 'hospital', people: 19, bld: 34 }];   /* 3D.74: a rank-up needs people and buildings (ren/flow/events/build kept for the auto-player and older screens) */
/* 3D.104 HAVEN LEVELS (owner, Round 5): levels 1-15 in three eras replace the 5 stars. People and buildings drive each level, the player
   presses Upgrade, the upgrade takes real time (0.5 h + 0.8 h per level, never over 12 h; 3x faster while playing), each level has 3 small
   celebrated steps, territory and storage grow with the level, and the Banner gates level 5 -> 6 and 10 -> 11. The old star rank is kept
   underneath (every 3 levels = one old rank) so the buildings, threat ceiling and room for people it drives keep their balance. */
const lvlOfRank = (r) => 1 + 3 * Math.max(0, (r || 1) - 1);   /* the level where an old star rank begins */
/* Owner, 22 Dec: "does it even make sense now to have people as part of the goal if the number of people is tie to the level?", then "Yes, make it a
   reward" on the card. people: how many a level has room for while newcomers are paced (up to level 5, paceFull in 12-people.js); no longer a goal.
   kinds: different kinds of building, up to level 15 (24 Dec: a count of buildings asked for twelve wells). up: buildings upgraded at least once.
   tr: [how many people, job levels each gained here]. Tests: tools/balance/goal_dec22/results.md, docs/project/08-BALANCE.md */
/* owner, 24 Dec: "dont force the player to building too much of a certain thing". kinds: at most 8 of the 12 the first camp can build by level 5, and 25 of all 35 by level 15, so the player leaves out what they like; up: any buildings */
const LV_MAX = 20, LV_REQ = [null, { people: 5, kinds: 4 }, { people: 6, kinds: 5 }, { people: 7, kinds: 7 },
  { people: 8, kinds: 8 }, { people: 10, kinds: 12, tr: [3, 3] }, { people: 12, kinds: 14, up: 1, tr: [3, 4] }, { people: 13, kinds: 16, up: 2, tr: [4, 4] },
  { people: 15, kinds: 18, up: 3, tr: [5, 4] }, { people: 16, kinds: 20, up: 4, tr: [6, 4] }, { people: 17, kinds: 21, up: 5, tr: [6, 5] }, { people: 19, kinds: 22, up: 6, tr: [7, 5] },
  { people: 20, kinds: 23, up: 7, tr: [7, 5] }, { people: 21, kinds: 24, up: 8, tr: [8, 5] }, { people: 23, kinds: 25, up: 9, tr: [7, 6] }, { people: 25, tr: [8, 6] },
  { people: 27, tr: [8, 7] }, { people: 29, tr: [9, 7] }, { people: 31, tr: [10, 7] }, { people: 33, tr: [10, 7] }];   /* 3D.113 Endgame A: levels 16-20, Era IV The City */
const ERAS = [{ n: 'I', name: 'The Camp', from: 1, to: 5 }, { n: 'II', name: 'The Settlement', from: 6, to: 10 }, { n: 'III', name: 'The Town', from: 11, to: 15 }, { n: 'IV', name: 'The City', from: 16, to: 20 }];
const eraOf = (l = S.lvl || 1) => ERAS.find((e) => l >= e.from && l <= e.to) || ERAS[ERAS.length - 1];
const rankOfLvl = (l) => Math.min(5, 1 + Math.floor((l - 1) / 3));
const terrOfLvl = (l) => (l >= 16 ? 4 : l >= 11 ? 3 : l >= 7 ? 2 : l >= 4 ? 1 : 0);   /* 12x12 (L1-3), 16x18 (L4-6), 20x23 (L7-10), 24x26 (L11-15) */
/* the level timers (3D.128, 3D.166, 3D.303) and the renown rush are gone: 14b-renown-levels.js */
const needsBanner = (l = S.lvl || 1) => l === 5 || l === 10 || l === 15;   /* 3D.113 a Banner also opens the City era */
const bannersFree = () => (S.banners || []).filter((b) => !b.used).length;
const BANNER_ROUTES = { stronghold: { icon: '🏚', name: 'Stronghold Banner', how: 'Clear a stronghold (the Overrun Clinic on the Explore map)' }, faction: { icon: '⚔', name: 'Victory Banner', how: 'Beat a faction leader in a raid' },
  ally: { icon: '🤝', name: 'Alliance Banner', how: 'Make an ally of a faction (Greenwater, the Foundry, Quarantine Command or Helix)' }, civic: { icon: '🏛', name: 'Civic Banner', how: 'Finish a civic project: a Trading Post, or the Radio Tower' },
  community: { icon: '🎪', name: 'Community Banner', how: "Hold the Founders' Festival (Town events: Haven level 8, 12 people, mood ♥60)" } };   /* 3D.173: 'coming' was out of date; the festival is the second non-combat route */
/* 24 Dec bug hunt: a Banner or a vehicle won is handed over a moment after the report opens. Closing the game in that moment lost it (the save was
   already made), so it is written down first (S.owed) and what is still owed after a load is handed over then. */
function oweIn(k, a, ms) { const o = { id: (S.owedN = (S.owedN || 0) + 1), k, a }; (S.owed = S.owed || []).push(o); setTimeout(() => owePay(o.id), ms); }
function owePay(id) { const L = S.owed || [], i = L.findIndex((o) => o && o.id === id); if (i < 0) return; const o = L[i]; L.splice(i, 1); if (!L.length) delete S.owed; if (o.k === 'banner') earnBanner(...o.a); else if (o.k === 'veh' && VEH[o.a[0]] && !vehOf(o.a[0])) vehArrive(...o.a); }
function owedLoad() { if (titleOn) return; for (const o of [...(S.owed || [])]) if (o) owePay(o.id); }
/* the first Trading Post and the first Radio Tower raise a Banner; another of the same does not (24 Dec, Claude's playthrough: each extra one gave one more) */
function civicNew(b) { S.civ = S.civ || {}; const had = S.civ[b.type] || world.buildings.some((x) => x !== b && x.type === b.type); S.civ[b.type] = 1; return !had; }
function earnBanner(route, why) {   /* a Banner raised over the Haven; one is spent on each era gate */
  S.banners = S.banners || []; if (S.banners.some((b) => b.route === route && !b.used && route !== 'stronghold' && route !== 'civic')) return false;   /* a second civic project gives its own */ const R = BANNER_ROUTES[route];
  S.banners.push({ route, day: S.day, used: false }); SFX('rankup'); renownGain(8, R.name); memAdd(route === 'ally' ? 'ally' : 'banner', route === 'ally' ? 'New friends' : R.name, why);
  showEventPopup({ stage: { scene: 'party', head: 'A Banner for the Haven!', icon: R.icon, badge: 'Banner', hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: `${R.name} raised: ${why}`, title: R.icon + ' ' + R.name.toUpperCase(), text: why + '<br>A Banner opens the next era of the Haven (level 5 → 6, 10 → 11 and 15 → 16).' });
  checkRank(); return true;
}
function levelUpDone(u = S.lvUp, quiet = false) {   /* quiet: the first morning's card says it (13c-first-day.js) */   /* the Haven reaches the next level: { to, banner } */
  if (!u) return; S.lvUp = null; const from = S.lvl || 1; S.lvl = Math.min(LV_MAX, u.to); S.lvStep = 0; S.rankReady = false; const oldRank = S.rank || 1; S.rank = Math.max(oldRank, rankOfLvl(S.lvl));
  if (u.banner) { const b = (S.banners || []).find((q) => !q.used); if (b) b.used = true; }
  const t = Math.max(S.terr || 0, terrOfLvl(S.lvl)); if (t !== (S.terr || 0)) { S.terr = t; Wd.setTerritory(t); Wd.bump(world); landGrewNote(); }
  const lines = [`Room to store more: food/water ${supplyCap()}, wood/stone ${matCap()}, scrap ${scrapCap()}`]; if (terrOfLvl(S.lvl) > terrOfLvl(from)) lines.unshift('🗺 The Haven claims more land (more zombies, from more directions)');
  if (eraOf(S.lvl) !== eraOf(from)) lines.unshift(`A new era begins: Era ${eraOf(S.lvl).n} · ${eraOf(S.lvl).name}`);
  if (S.rank > oldRank) { S.threat = threatNow(); rankReward(); S.mat += 4 + S.rank; for (const x of rankUnlocks(S.rank).filter((x) => !x.startsWith('+'))) lines.push(x); }
  else { S.food = keepCap(supplyCap(), S.food, 2, 'food'); S.water = keepCap(supplyCap(), S.water, 2, 'water'); S.mat += 2; }
  SFX('rankup'); renownGain(4 + S.lvl, 'Haven Level ' + S.lvl, true); lqNow(true); lqDue = true; memAdd('level', `Haven level ${S.lvl}`, eraOf(S.lvl) !== eraOf(from) ? `Era ${eraOf(S.lvl).n} · ${eraOf(S.lvl).name}` : '');
  if (quiet) { /* no card */ } else if (phoneOn()) { const w = updWhat(S.lvl, from, oldRank, true); showEventPopup({ title: 'Update complete', report: updCard(S.lvl, true, w), buttons: [{ label: 'OK', rec: true, fn: () => {} }] }); }   /* 3D.391 */
  else showEventPopup({ stage: { scene: 'party', head: 'The Haven grows!', icon: '🏡', badge: 'Level ' + S.lvl, hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: `The Haven is now Level ${S.lvl}!`, chips: S.rank > oldRank ? rankUnlocks(S.rank).filter((x) => x.startsWith('Buildings')).map((x) => '🔓 ' + x.replace('Buildings: ', '')) : [], title: '🏡 HAVEN LEVEL ' + S.lvl, text: lines.map((x) => '• ' + esc(x)).join('<br>'), gains: S.rank > oldRank ? '+' + (4 + S.rank) + ' scrap' : '+2 scrap' });
  say('HAVEN LEVEL ' + S.lvl + '!', true);
  if (needsBanner() && !bannersFree()) { const how = 'The next level needs a Banner over the Haven. Two ways to raise one: clear the Overrun Clinic on the Explore map, or finish a Trading Post or a Radio Tower.'; radio('dj', ["A tip for camps on the way up: nobody takes a place seriously until there's a Banner over the gate.", 'Clear the Overrun Clinic, or finish a Trading Post or a Radio Tower, and raise one.'], { chat: [['Marcus', 'The next level needs a banner over the Haven.'], ['Marcus', 'We can clear the Overrun Clinic and take one, or build a Trading Post or a Radio Tower.']], key: 'banner', title: 'The next level needs a Banner', level: 'important', more: how }); logEvent('🚩 ' + how, 'important'); }   /* 3D.162 play-test: two testers sat at level 5 for 13 days without learning what a Banner is (it was only in the Upgrade screen) */ saveGame(); ui();
}
function lvTick() { if (S.lvUp && !fightNear()) levelUpDone(); if (!S.lqv && !titleOn) lvAdopt(); }   /* a town saved while a level timer was running (older builds) gets that level at once */
const scrapCap = () => 100 + 25 * (S.lvl || 1) + 40 * storeTiers();   /* 3D.104 owner: stockpiles are limited by level */
function rankUnlocks(r) {   /* V2.39: what reaching star r opens up (buildings, walls, events) and what it costs (threat) */
  const b = Object.entries(DEFS).filter(([, d]) => (d.rank || 1) === r).map(([k, d]) => d.name + (d.res && !researched(d.res) ? ` (after ${RESEARCH[d.res].name})` : ''));
  const w = Object.values(Wd.WALL_DEFS).filter((d) => (d.rank || 1) === r).map((d) => d.name), e = Object.values(TOWN_EVENTS).filter((x) => (x.rank || 1) === r).map((x) => x.icon + ' ' + x.name);
  const tr = Object.values(TRAP_DEFS).filter((d) => d.rank === r).map((d) => d.name);
  const out = []; if (b.length) out.push('Buildings: ' + b.join(', ')); if (w.length) out.push('Walls: ' + w.join(', ')); if (tr.length) out.push('Traps: ' + tr.join(', ')); if (e.length) out.push('Events: ' + e.join(', '));
  out.push(r > rankOfLvl(PACE_LVL - 1) && rankRoom() < NEW_MAX ? `Room for ${Math.min(NEW_MAX, rankRoom() + 4)} people (was ${rankRoom()}), and a newcomer hears of the Haven (needs a free bed)` : 'A newcomer hears of the Haven (needs a free bed)'); out.push('☠ Zombies grow with the town\'s level, not with the days: each level brings slightly bigger nights'); out.push(`+2 food, +2 water, everyone heals 25%`); out.push(`+${4 + r} scrap on upgrade`); return out;
}

const upgradedN = () => world.buildings.filter((b) => DEFS[b.type] && DEFS[b.type].up).length;
const roomLine = (nl) => { if (nl >= PACE_LVL) return ''; const n = LV_REQ[nl].people - LV_REQ[nl - 1].people; return `Room for ${n} more ${n === 1 ? 'person' : 'people'}`; };   /* what a level gives while newcomers are paced */
function rankConds() {
  if ((S.lvl || 1) >= LV_MAX) return null; const q = lvPlan((S.lvl || 1) + 1), c = [], wrecks = world.buildings.filter((b) => b.burnt).length;
  if (q.bld) { const n = world.buildings.length; c.push({ k: 'bld', sic: 'home', short: 'Buildings', how: wrecks ? 'Wrecks count too, but repair them.' : 'Any building counts.', ic: 'living', name: 'Buildings', need: q.bld, have: n, ok: n >= q.bld, sub: 'any building counts' }); }
  if (q.kinds) { const n = kindsN(), left = n >= q.kinds ? [] : kindsLeft(); c.push({ k: 'kinds', sic: 'home', short: 'Kinds', how: n >= q.kinds ? '' : left.length ? `Not built yet: ${left.slice(0, 3).join(', ')}.` : `Upgrade the ${DEFS[hqB() ? hqB().type : 'hq'].name} to open more.`, ic: 'living', name: 'Kinds of building', need: q.kinds, have: n, ok: n >= q.kinds, sub: 'different buildings; a wreck still counts' }); }
  if (q.up) { const nu = upgradedN(); c.push({ k: 'up', sic: 'build', short: 'Upgraded', how: hqTier() < 2 ? `Start with the ${DEFS[hqB() ? hqB().type : 'hq'].name}: tap it, then Upgrade. It counts too.` : 'Tap a building, then Upgrade. Each one counts once.', ic: 'haven', name: 'Buildings upgraded', need: q.up, have: nu, ok: nu >= q.up, sub: 'tap a building, then Upgrade; each one counts once' }); }
  if (q.tr) { const h = trnReach(q.tr[1]); c.push({ k: 'tr', sic: 'people', short: 'Trained', how: h >= q.tr[0] ? '' : 'People gain job levels by working. It still counts if you lose them.', ic: 'living', name: 'People trained here', need: q.tr[0], have: h, ok: h >= q.tr[0], lv: q.tr[1], sub: `${q.tr[1]} job levels gained in town each` }); }
  if (needsBanner()) c.push({ k: 'banner', sic: 'flag', short: 'Banner', ic: 'rating', name: 'A Banner over the Haven', need: 1, have: bannersFree(), ok: bannersFree() > 0, sub: 'opens the next era: ' + Object.values(BANNER_ROUTES).map((r) => r.icon + ' ' + r.how).join(' · ') });
  { const s = lqSum(); if (s) c.push({ k: 'ren', sic: 'star', short: 'Renown', how: '', ic: 'rating', name: 'Renown this level', need: s.bar, have: s.tot, ok: s.tot >= s.bar, sub: 'everyday renown fills part of the bar; goals and deeds fill the rest' }); }
  return c;
}
/* 3D.391 (W249, fun idea 10; owner, 23 Nov: "I like 1 to 6"; 27 Nov: "Yes push and publish. Next"): a level-up as the phone's software update.
   Ready: "Haven 6 · Update ready", how long it takes, What's new (one line each), the joke last, Later / a lime Update now that starts the level-up.
   Done: "Update complete" with the same card and what came with it, in place of the party card. Phone look only. */
function updWhat(nl, from, rk = S.rank || 1, done = false) {
  const nr = rankOfLvl(nl), o = [], short = (x) => x.replace(/ \(after [^)]+\)/g, '');
  if (nr > rk) for (const x of rankUnlocks(nr)) { if (/^(Buildings|Walls|Traps|Events): /.test(x)) o.push(short(x)); }
  { const df = [...Object.values(DEFS).filter((d) => d.one && d.lvl === nl), ...Object.values(TRAP_DEFS).filter((d) => d.lvl === nl), ...Object.values(Wd.WALL_DEFS).filter((d) => d.need === nl)].map((d) => d.name); if (df.length) o.push('Defenses: ' + df.join(', ')); }
  if (terrOfLvl(nl) > terrOfLvl(from)) o.push('More land for the Haven');
  if (eraOf(nl) !== eraOf(from)) o.unshift(`Era ${eraOf(nl).n} · ${eraOf(nl).name}`);
  if (roomLine(nl)) o.push(roomLine(nl)); else if ((nr > rk || nl === PACE_LVL) && rankRoom() - (done && nr > rk ? 4 : 0) < NEW_MAX) o.push(`Room for ${Math.min(NEW_MAX, rankRoom() + (done || nr === rk ? 0 : 4))} people`);
  o.push('Bigger stores', nr > rk ? `+${4 + nr} scrap` : '+2 scrap, food and water');
  return o;
}
const UPD_JOKES = ['Known issue: zombies. Still.', 'Removed: nothing. Added: more of everything, including trouble.', 'Fixes the leaking roof. Introduces two new leaks.', 'Now 12% more haven per haven.', 'Please do not turn off your Haven during the update.'];
function updCard(nl, done, list) {
  const j = UPD_JOKES[(nl + (done ? 2 : 0)) % UPD_JOKES.length];
  return `<div class="upHd"><span class="upIc">${appTile('town', 40)}</span><div class="upT"><small>${done ? 'Update complete' : 'Update ready'}</small><b>Haven ${nl}</b><span>${done ? `Installed · Day ${S.day}` : 'Haven Works · ready to install'}</span></div></div>`
    + `<div class="phSec">What's new</div><div class="phCard">${list.map((x) => `<div class="phR upR"><span class="upDot"></span><span class="k">${esc(x)}</span></div>`).join('')}</div><div class="rpQ">${j}</div>`;
}
function updReady() {
  const nl = (S.lvl || 1) + 1; if (!phoneOn() || S.lvUp || (S.lvl || 1) >= LV_MAX) return;
  showEventPopup({ valid: () => (S.lvl || 1) + 1 === nl && !S.lvUp, title: 'Update ready', report: updCard(nl, false, updWhat(nl, S.lvl || 1)), buttons: [{ label: 'Later', fn: () => {} }, { label: 'Level up', rec: true, fn: () => { upgradeTown(); } }] });
}
function checkRank() {
  if (fdOn()) return;   /* its morning gives level 2 */
  const c = rankConds(); if (!c) return; const ok = c.every((r) => r.ok);
  if (ok && !S.rankReady && !S.lvUp) { S.rankReady = true; if (phoneOn()) { if (townBusy() || (!window.ZH_NO_HOLD && fightHold())) S.updOwe = 1; else updReady(); } else { banner('🏡 THE HAVEN CAN REACH LEVEL ' + ((S.lvl || 1) + 1)); say('Ready for the next level: open Upgrade (tap Level or Town) to start it.', true); } }
  if (!ok) { S.rankReady = false; delete S.updOwe; } ui();
}
function upgradeTown() {   /* the player's tap: the level comes at once */
  const c = rankConds(); if (!c || !c.every((r) => r.ok) || S.lvUp) return false; const to = (S.lvl || 1) + 1;
  levelUpDone({ to, banner: needsBanner() }); return true;
}
/* V2.33 town events (like DV2's): cost supplies, run for a few hours, give Renown and mood, and count toward the next star */
const TOWN_EVENTS = {
  bonfire: { name: 'Bonfire Night', icon: '🔥', cost: { food: 4, water: 2 }, ren: 6, sat: 8, hours: 3, desc: 'Everyone feels better. Bad singing, good stories.' },
  market: { name: 'Swap Market', icon: '🧺', cost: { mat: 6 }, ren: 8, sat: 4, hours: 4, desc: 'A little food and water comes in. One person\'s junk is another person\'s dinner.', gain: { food: 3, water: 3 } },
  sports: { name: 'Sports Day', icon: '🏃', cost: { food: 3, water: 4 }, ren: 7, sat: 5, hours: 3, desc: 'Everyone gets some training in. The three-legged race is now a two-legged race.', train: 30 },
  feast: { name: 'Harvest Feast', icon: '🍲', cost: { food: 8, water: 4 }, ren: 12, sat: 12, hours: 4, rank: 2, desc: 'Hunger and mood restored. Seconds for everyone.' },
  festival: { name: "Founders' Festival", icon: '🎪', cost: { food: 20, water: 15, mat: 10 }, ren: 15, sat: 10, hours: 6, lvl: 8, people: 12, mood: 60, banner: true, desc: 'Raises a Community Banner (opens the next era). Needs Haven level 8, 12 people and average mood ♥60. Bunting made of old maps.' },   /* 3D.173 owner: a second Banner route that is not a fight */
  caravan: { name: 'Trade Caravan', icon: '🐫', cost: { food: 12, water: 10 }, ren: 6, sat: 3, hours: 4, rank: 3, desc: 'Takes surplus food and water and pays in scrap. Camels. Don\'t ask.', gain: { mat: 10 } },   /* V2.38: a use for a full pantry */
};
function holdEvent(k) {
  const e = TOWN_EVENTS[k]; if (!e || (e.rank || 1) > S.rank) return false; { const why = evLock(e); if (why) { say(why); return false; } }
  if ((S.lastEventDay ?? -1) >= S.day) { say('Only one event a day.'); return false; }
  if (!Object.entries(e.cost).every(([r, v]) => S[r] >= v)) { say('Not enough supplies for ' + e.name + '.'); return false; }
  for (const [r, v] of Object.entries(e.cost)) S[r] -= v;
  S.lastEventDay = S.day; S.eventsHeld = (S.eventsHeld || 0) + 1; S.eventOn = { k, until: nowH() + e.hours };
  for (const q of S.sv) { if (q.hp <= 0) continue; q.sat += e.sat; moodAdd(q, e.sat, e.name); if (k === 'feast') q.hunger = Math.max(0, q.hunger - 40); if (e.train) { q.tp = q.tp || {}; const st = (JOB_STATS[q.job] || ['str'])[0]; q.tp[st] = (q.tp[st] || 0) + e.train; } }
  if (e.gain) for (const [r, v] of Object.entries(e.gain)) S[r] += v;
  deed('ev'); deed('ev:' + k); renownGain(e.ren, e.name); SFX('event'); banner(e.icon + ' ' + e.name.toUpperCase()); say(e.name + ' is on! ' + e.desc, true); if (e.banner) oweIn('banner', ['community', `${S.sv.length} people turned out for the ${e.name}. The Haven is a town now.`], 900); checkRank(); return true;
}
const evMood = () => (S.sv.length ? S.sv.reduce((a, q) => a + (q.sat || 0), 0) / S.sv.length : 0);
function evLock(e) { if (e.lvl && (S.lvl || 1) < e.lvl) return `Opens at Haven level ${e.lvl}`; if (e.people && S.sv.length < e.people) return `Needs ${e.people} people (you have ${S.sv.length})`; if (e.mood && evMood() < e.mood) return `Needs average mood ♥${e.mood} (now ♥${Math.round(evMood())})`; if (e.banner && (S.banners || []).some((b) => b.route === 'community' && !b.used)) return 'A Community Banner is already flying'; return ''; }
function upBrings(nl, L) {   /* what the next level gives, as pictures; a level that opens new things lists them after a tap */
  const I = (n) => (window.ZHIcons ? ZHIcons.svg(n, 22) : ''), nr = rankOfLvl(nl), more = updWhat(nl, L).filter((x) => !/^(Bigger stores|\+)/.test(x));
  return `<div class="upB"><span>You get</span><span>${I('food')}+2</span><span>${I('water')}+2</span><span>${I('parts')}+${nr > (S.rank || 1) ? 4 + nr : 2}</span></div>`
    + (more.length === 1 ? `<div class="phCard"><div class="phR"><span class="k">${esc(more[0])}</span></div></div>` : more.length ? `<div class="phCard"><div class="upG" data-goal="new" role="button"><div class="upL"><b>New at level ${nl}</b><span class="upN">${more.length} ›</span></div><small class="dt">${more.map(esc).join('<br>')}</small></div></div>` : '');
}
function showUpgrade(tab) {   /* the DV2-style Upgrade Town screen */
  closeP(); endBuildMode(true); upTab = tab || upTab; const c = rankConds();
  let h = tabBar([['rank', 'Upgrade', 'rating'], ['events', 'Events', 'events']], upTab);
  if (upTab === 'rank') {
    h += `<div class="ribbon"><div class="rname">${esc(S.townName || 'The Haven')}</div><div class="rstars" style="font-size:22px;letter-spacing:0">Level ${S.lvl || 1} <span style="font-size:15px;opacity:.85">· Era ${eraOf().n}: ${eraOf().name}</span></div></div>`
      + `<div class="card"><div class="row" style="gap:3px">${Array.from({ length: LV_MAX }, (_, i) => `<span style="flex:1;height:9px;border-radius:3px;background:${i < (S.lvl || 1) ? 'var(--gold)' : 'rgba(255,255,255,.15)'};${[4, 9].includes(i) ? 'margin-right:5px' : ''}"></span>`).join('')}</div><div class="sm">Banners: ${(S.banners || []).length ? S.banners.map((b) => BANNER_ROUTES[b.route].icon + (b.used ? ' (raised)' : ' (ready)')).join(' ') : 'none yet'}</div></div>`;
    if (!c) h += '<div class="card" style="text-align:center">The Haven is at the highest level.</div>';
    else {
      h += levelHtmlOld(c);
      { const nl = (S.lvl || 1) + 1, nr = rankOfLvl(nl), un = nr > (S.rank || 1) ? rankUnlocks(nr) : [`+2 scrap, +2 food, +2 water`]; if (terrOfLvl(nl) > terrOfLvl(S.lvl || 1)) un.unshift('More land for the Haven'); if (roomLine(nl)) un.unshift(roomLine(nl)); h += `<div class="card"><b>Level ${nl} brings</b>${un.map((x) => `<div class="sm">• ${esc(x)}</div>`).join('')}</div>`; }
      h += `<div style="text-align:center"><button class="act go" id="uDo" ${c.every((r) => r.ok) ? '' : 'disabled'}>${lvBtnText(c)}</button></div>`;
    }
  } else {
    const done = (S.lastEventDay ?? -1) >= S.day;
    h += `<div class="sm" style="margin-bottom:6px">Hold one event a day. Events give Renown and cheer everyone up${S.eventOn && nowH() < S.eventOn.until ? ` · <b>${TOWN_EVENTS[S.eventOn.k].name}</b> is on now` : ''}. Held so far: <b>${S.eventsHeld || 0}</b>.</div>`;
    h += Object.entries(TOWN_EVENTS).map(([k, e]) => { const lk = (e.rank || 1) > S.rank, why = lk ? '' : evLock(e), can = !lk && !why && !done && Object.entries(e.cost).every(([r, v]) => S[r] >= v);
      return `<div class="card"><div class="row"><span style="font-size:30px">${e.icon}</span><span class="sp"><b>${e.name}</b> <span class="sm">+${e.ren}★ · ${e.hours} h</span><br><small>${e.desc}</small>${e.gain ? `<br><small style="color:var(--good)">You get: ${costText(e.gain)}</small>` : ''}${why ? `<br><small style="color:var(--bad)">${why}</small>` : ''}</span><button class="act${can ? ' go' : ''}" data-ev="${k}" ${can ? '' : 'disabled'}>${lk ? '🔒 Level ' + lvlOfRank(e.rank) : costText(e.cost)}</button></div></div>`; }).join('');
  }
  /* 3D.629 (owner, 22 Dec: "Update is A"): in the phone look the Upgrade screen is the goals only: a short name, a bar, what is missing; a tap on a goal says
     how. The Banner's ways have their own page, and Events are opened from Town. Same ids as before. */
  if (phoneOn()) { const sec = (t) => `<div class="phSec">${t}</div>`, grp = (x) => `<div class="phCard">${x}</div>`, L = S.lvl || 1, nl = L + 1, ch = `<i class="phChv">${phG('ch', 14)}</i>`, I = (n, z = 24) => (window.ZHIcons ? ZHIcons.svg(n, z) : ''); h = '';
    if (upTab === 'rank') {
      if (!c) h += grp('<div class="phR"><span class="k">Highest level reached</span></div>') + giftBtn();
      else h += levelHtml(c) + upBrings(nl, L) + `<button class="act go phWide phPin" id="uDo" ${c.every((r) => r.ok) ? '' : 'disabled'}>${lvBtnText(c)}</button>`;
    } else if (upTab === 'banner') { const W = { stronghold: ['fort', 'Clear a stronghold', () => showExplore()], faction: ['fight', 'Beat a faction leader', () => showExplore()], ally: ['people', 'Make an ally', () => showMessages()], civic: ['radio', 'Build a Trading Post or Radio Tower', () => showBuild()], community: ['party', "Hold the Founders' Festival", () => showUpgrade('events')] };
      showUpgrade.way = W; h += grp(Object.keys(BANNER_ROUTES).map((k) => { const lk = k === 'community' && (L < TOWN_EVENTS.festival.lvl); return `<div class="phR upW${lk ? ' off' : ''}" ${lk ? '' : `data-way="${k}" role="button"`}><span class="ic">${I(W[k][0])}</span><span class="k">${W[k][1]}</span>${lk ? `<span class="v">Level ${TOWN_EVENTS.festival.lvl}</span>` : ch}</div>`; }).join(''))
        + '<div class="phFootN">One is enough. It opens the next era.</div>';
    } else { const done = (S.lastEventDay ?? -1) >= S.day, on = S.eventOn && nowH() < S.eventOn.until;
      h += `<div class="phFootN" style="margin:4px 4px 10px">${on ? `<b>${TOWN_EVENTS[S.eventOn.k].name}</b> is on now.` : done ? "Today's event is done." : 'One a day. Cheers everyone up.'}</div>`
        + grp(Object.entries(TOWN_EVENTS).map(([k, e]) => { const lk = (e.rank || 1) > S.rank, why = lk ? 'Opens at level ' + lvlOfRank(e.rank) : evLock(e), can = !lk && !why && !done && Object.entries(e.cost).every(([r, v]) => S[r] >= v);
          return `<div class="phR tall phEv${can ? '' : ' off'}" data-goal="ev" role="button"><span class="phEvI">${e.icon}</span><span class="tx"><b>${e.name}</b><small class="m">+${e.ren} renown</small>${why ? `<small class="bad">${why}</small>` : ''}<small class="dt">${e.desc}<br>${e.hours} h${e.gain ? ' · you get ' + costText(e.gain) : ''}</small></span><button class="act${can ? ' go' : ''}" data-ev="${k}" ${can ? '' : 'disabled'}>${lk ? 'Locked' : costText(e.cost)}</button></div>`; }).join('')); }
    $('ib').innerHTML = `<div class="phUp">${h}</div>`;
    if (upTab === 'banner') { showPanel('Raise a Banner', () => showUpgrade('rank')); $('pBack').dataset.t = 'Goals'; }
    else { showPanel(upTab === 'events' ? 'Events' : c ? `Level ${nl}` : `Level ${L}`, () => showTown('overview')); $('pBack').dataset.t = 'Town'; }
    $('ib').querySelectorAll('[data-goal]').forEach((e) => { e.onclick = (ev) => { if (ev.target.closest('button')) return; if (e.dataset.goal === 'banner') { if (!e.classList.contains('ok')) showUpgrade('banner'); } else e.classList.toggle('open'); }; });
    $('ib').querySelectorAll('[data-go]').forEach((e) => { e.onclick = () => DEED_GO[e.dataset.go](); });
    $('ib').querySelectorAll('[data-way]').forEach((e) => { e.onclick = () => showUpgrade.way[e.dataset.way][2](); });
  } else { $('ib').innerHTML = h; showPanel('Upgrade Town'); }
  $('ib').querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => showUpgrade(b.dataset.tab); });
  const u = $('uDo'); if (u) u.onclick = () => { if (upgradeTown()) showUpgrade('rank'); }; { const g = $('uGift'); if (g) g.onclick = showGift; }
  $('ib').querySelectorAll('[data-ev]').forEach((b) => { b.onclick = () => { if (holdEvent(b.dataset.ev)) showUpgrade('events'); }; });
}
/* 3D.386: a declined ally call stays in Needs you as "Missed call · <who>", with their words in the event log as the voicemail and Call back,
   while the call still makes sense (C.missed.live) */
function missedCall(C) { const M = C.missed, hh = String(Math.floor(S.hour)).padStart(2, '0') + ':' + String(Math.floor((S.hour % 1) * 60)).padStart(2, '0');
  note('critical', `Missed call · ${C.who}`, { key: 'call:' + (M.key || C.who), icon: '📞', log: `📞 Voicemail from ${C.who} (${C.from}), ${hh}: ${C.line.replace(/<[^>]+>/g, '')}`, live: M.live || null, ttl: M.ttl || 0,
    acts: [{ label: 'Call back', ok: () => true, fn: () => { alerts.delete('call:' + (M.key || C.who)); renderAlerts(); M.again(); } }] }); }
let upTab = 'rank';
/* 3D.383 (W249; owner, 26 Nov: "like how a phone has a black strip all the way up top with time signal and battery... so that the player will
   not be confused that it is real time", then of three mockups "I like B"): in the phone look a black strip runs across the very top, under
   the phone's own row on an iPhone (the safe area stays black above it). Left: the sun or moon and "Day N · HH:00", the day always first so it
   never reads as the phone's clock. Right: Moth FM's signal bars (lit while a message is on air or waiting) and a daylight bar where a phone
   has its battery: full at dawn, empty at 20:00; at night it fills back toward dawn in blue. The clock capsule under the top bar goes. */
const ST_SUN = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="#ffcf5a"/><g stroke="#ffcf5a" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></g></svg>';
/* 3D.400 (W249, idea 7, Weather; owner, 28 Nov: "Way too detailed the weather does not effect the game", then "For weather, do what you suggested": A with B):
   the strip's sign is the rain or snow while it falls; the lock screen's date line says "Rain now" or "Rain later". Nothing more. */
const ST_RAIN = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" class="stWx" data-wx="rain"><path d="M7 14.6h10.5a3.6 3.6 0 0 0 .4-7.2 5.2 5.2 0 0 0-10-.9A4 4 0 0 0 7 14.6z" fill="#e8eef6"/><path d="M8.6 17.4l-1 2.8M12.4 17.4l-1 2.8M16.2 17.4l-1 2.8" stroke="#6cb8ff" stroke-width="2" stroke-linecap="round"/></svg>';
const ST_SNOW = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" class="stWx" data-wx="snow"><path d="M7 14.6h10.5a3.6 3.6 0 0 0 .4-7.2 5.2 5.2 0 0 0-10-.9A4 4 0 0 0 7 14.6z" fill="#e8eef6"/><g fill="#fff"><circle cx="8.4" cy="18.6" r="1.3"/><circle cx="12.2" cy="20.4" r="1.3"/><circle cx="16" cy="18.6" r="1.3"/></g></svg>';
const wxSign = () => (S.weather ? (S.weather.kind.startsWith('snow') ? ST_SNOW : ST_RAIN) : null);
function wxLine() {   /* the lock screen's few words: "Rain now", "Snow later", or nothing when dry */
  if (S.weather) return `${wxSign()}${S.weather.kind.startsWith('snow') ? 'Snow' : 'Rain'} now`;
  const o = (S.fc && S.fc[S.day] || []).find((x) => x.h0 > S.hour); if (!o) return '';
  return `${o.kind.startsWith('snow') ? ST_SNOW : ST_RAIN}${o.kind.startsWith('snow') ? 'Snow' : 'Rain'} later`;
}
const ST_MOON = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="#c9d6ff"/></svg>';
/* 3D.395 (W249, idea 3; owner, 28 Nov: "Do it like you suggested"): the live pill, like the phone's Dynamic Island. A small black island in the
   middle of the status strip with the sign and the time of what is running: tonight's horde (from the morning of a boss day), the squad out,
   the level-up; two at once split into a pill and a circle. A tap grows it into a card (what it is, from where, faces, a bar, the time, Show me);
   it grows by itself for a few seconds when something enters its last hour; a tap outside or the ✕ shrinks it. */
function liveItems() {
  const o = [], hr = S.hour + (S.min || 0) / 60;
  if (S.nextBoss === S.day && !S.bossOn && hr < 21) o.push({ k: 'horde', sign: 'horde', col: '#ff6961', left: 21 - hr, unit: 'h', title: S.nem ? S.nem.nm + ' is back' : 'Boss night', sub: `From the ${bcSideName[bcSide()]} · 21:00`, bar: Math.min(1, hr / 21), go: () => showTown('defense') });
  const D = S.dh; if (D && D.day === S.day && !D.came && hr < D.at) o.push({ k: 'dayhorde', sign: 'horde', col: '#ff6961', left: D.at - hr, unit: 'h', title: 'Day horde', sub: `About ${D.n} · from the ${dhSideName[D.side]}`, bar: Math.max(0, Math.min(1, (hr - DH.warn) / Math.max(1, D.at - DH.warn))), go: () => showTown('defense') });   /* 3D.426 */
  const t = S.trip; if (t && S.expMini) {   /* 25 Dec: one clock at a time: the trip bar shows it, or this pill once the bar is tucked away */ const left = Math.max(0, expTripLeft(t) / EXP_HMS), D = EXP_DEFS[t.dest] || {};
    o.push({ k: 'squad', sign: 'explore', col: '#7cc4ff', left, unit: 'h', txt: mmss(expTripLeft(t)), track: t, title: t.phase === 'back' ? 'Squad coming home' : 'Squad out', sub: `${t.phase === 'back' ? 'From' : 'At'} ${D.name || 'the valley'}`,
      go: () => $('mExp').click() }); }
  cmdLive(o);   /* 3D.449 Take command: an attack on the town comes first */
  return o;
}
function liveTime(x) {
  if (x.txt != null) return x.txt;
  if (x.ms != null) { const m = Math.ceil(x.ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : `${m}m`; }
  const m = Math.ceil(x.left * 60); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : `${m}m`;
}
function liveSign(x, px) { return x.sign === 'horde' ? `<span class="apT lpZ" style="background:linear-gradient(180deg,#e0574f,#a1302a)"><svg viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5l9 16H3z"/><path d="M12 10v4.4"/><circle cx="12" cy="17.2" r=".9" fill="#fff" stroke="none"/></svg></span>` : appTile(x.sign, px); }
const LIVE = { open: null, last: {} };
function liveUpdate() {
  const st = $('stStrip'); if (!st) return; const L = liveItems(); let isl = $('lpIsl'), card = $('lpCard');
  if (!isl) { isl = document.createElement('button'); isl.id = 'lpIsl'; isl.setAttribute('aria-label', 'What is running'); document.body.appendChild(isl); isl.onclick = () => { LIVE.open = LIVE.open ? null : (liveItems()[0] || {}).k; liveUpdate(); }; }
  if (!L.length) { isl.className = ''; isl.innerHTML = ''; if (card) card.remove(); LIVE.open = null; return; }
  const a = L[0], b2 = L[1];
  for (const x of L) { const soon = x.ms != null ? x.ms < 60000 * 5 : x.left <= 1; if (soon && !LIVE.last[x.k]) { LIVE.last[x.k] = 1; LIVE.open = x.k; clearTimeout(LIVE.t); LIVE.t = setTimeout(() => { LIVE.open = null; liveUpdate(); }, 5000); } if (!soon) LIVE.last[x.k] = 0; }
  const sig = `${a.k}|${liveTime(a)}|${b2 ? b2.k : ''}`; if (isl.dataset.sig !== sig) { isl.dataset.sig = sig;
    isl.innerHTML = `<span class="lpM"><span class="lpI">${liveSign(a, 11)}</span><b style="color:${a.col}">${liveTime(a)}</b></span>${b2 ? `<span class="lpS"><span class="lpI">${liveSign(b2, 11)}</span></span>` : ''}`; }
  isl.className = 'on' + (b2 ? ' two' : '');
  const x = LIVE.open && L.find((q) => q.k === LIVE.open);
  if (!x) { if (card) card.remove(); return; }
  if (!card) { card = document.createElement('div'); card.id = 'lpCard'; document.body.appendChild(card); }
  const faces = (x.faces || []).slice(0, 5).map((m) => { const q = S.sv.find((s) => s.id === m.id || s.name === m.name); return q ? pplFace(q) : ''; }).join('');
  card.innerHTML = `<div class="r1"><span class="lpI">${liveSign(x, 22)}</span><span class="t"><b>${esc(x.title)}</b><small>${esc(x.sub)}</small></span><span class="tm" style="color:${x.col}">${liveTime(x)}</span>${x.track ? '<button class="lpBar" aria-label="Show the bar"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 10l6 6 6-6"/></svg></button>' : ''}</div>`
    + (faces ? `<div class="fc">${faces}</div>` : '') + (x.track ? tripTrack(x.track) : `<div class="bar"><i style="width:${Math.round(x.bar * 100)}%;background:${x.col}"></i></div>`) + (x.ends ? `<div class="ends"><span>${esc(x.ends[0])}</span><span>${esc(x.ends[1])}</span></div>` : '')
    + `<div class="lpBt"><button class="lpX">Close</button><button class="act go lpGo${x.red ? ' lpRed' : ''}">${x.act || 'Show me'}</button></div>`;
  if (x.track) { ttMove(card, x.track); card.querySelector('.lpBar').onclick = () => { delete S.expMini; LIVE.open = null; expBar(); liveUpdate(); }; } card.querySelector('.lpX').onclick = () => { LIVE.open = null; liveUpdate(); }; card.querySelector('.lpGo').onclick = () => { LIVE.open = null; liveUpdate(); x.go(); };
}
function stripUpdate() {
  let st = $('stStrip');
  if (!st) { st = document.createElement('div'); st.id = 'stStrip'; st.innerHTML = '<span class="stDay"><i class="stIc"></i><span class="stTx"></span></span><span class="stSp"></span><span class="stFm" title="Radio"><i></i><i></i><i></i><i></i><small>FM</small></span><span class="stDl" title="Daylight left"><i></i></span>'; document.body.appendChild(st); }
  const h = S.hour, night = isNight(), key = `${S.day}|${h}|${night}|${radioOn || radioUnread ? 1 : 0}|${S.weather ? S.weather.kind : ''}`; if (st.dataset.k === key) return; st.dataset.k = key;
  st.querySelector('.stIc').innerHTML = wxSign() || (night ? ST_MOON : ST_SUN);
  st.querySelector('.stTx').innerHTML = `<b>Day ${S.day}</b> · ${String(h).padStart(2, '0')}:00`;
  st.querySelector('.stFm').classList.toggle('on', !!(radioOn || radioUnread));
  const dl = st.querySelector('.stDl'), left = night ? ((h + 24 - 20) % 24) / 10 : Math.max(0, Math.min(1, (20 - h) / 14));   /* day 06:00 to 20:00; night 20:00 to 06:00 */
  dl.classList.toggle('night', night); dl.style.setProperty('--dlf', left.toFixed(2));
  dl.title = night ? `Dawn in ${(30 - h) % 24} h` : `Dark in ${20 - h} h`;
}
/* 3D.393 (owner, 28 Nov: "C is ok but the number and the outline is no good. These should be the exact same size and look as the iphone"):
   badges on the dock like the phone's own (red, white number, no outline, the phone's size for a 50 px icon), red when it is urgent and amber when it
   can wait. People: anyone down (red) or badly hurt (amber); Explore: leads waiting; Town: the level-up ready; Build: buildings burnt (red) or badly
   damaged (amber); More: workplaces with no worker. */
function dockBadges() {
  const set = (id, n, red) => { const b = $(id) && $(id).querySelector('.dkI'); if (!b) return; let e = b.querySelector('.dkB'); if (!n) { if (e) e.remove(); return; }
    if (!e) e = b.appendChild(Object.assign(document.createElement('span'), { className: 'dkB' })); const t = n > 99 ? '99+' : String(n); if (e.textContent !== t) e.textContent = t; e.classList.toggle('am', !red); };
  const down = S.sv.filter((q) => q.hp <= 0 || q.bleed != null).length, hurt = S.sv.filter((q) => q.hp > 0 && q.bleed == null && q.hp < q.max * .5).length;
  set('mSurv', down + hurt, !!down);
  leadsTidy(); set('mExp', S.trip ? 0 : (S.leads || []).length, false);
  set('mTown', S.rankReady && !S.lvUp ? 1 : 0, false);
  const burnt = world.buildings.filter((b) => b.burnt).length, dmg = world.buildings.filter((b) => !b.burnt && b.max && b.hp < b.max * .5).length;
  set('mBuild', burnt || dmg, !!burnt);
  let empty = 0; try { empty = slotBs().filter((b) => !b.staff).length; } catch (e) { /* no workplaces yet */ } { const un = facUnread(); set('mGuide', empty + un, !!un); }   /* W330: a faction's text you haven't read */
}
/* Story job 1 (W291; owner, 4 Dec: "I like a and d but it should show C when you click on it"). Food is still one number, S.food. S.tins says how many of it are tins;
   the rest is fresh. Whatever eats food takes the fresh first: the tins only go down when the food falls below them. A town saved before has S.tins undefined: all fresh. */
/* Change 3 (W291): the setting "The town's food". S.eat: 'fresh' (the start: the garden's food first, tins when it runs short), 'tins' (tins first: food is never short, but people who live
   on tins are always hungry and eat a fifth more), 'none' (no tins: they are taken out of the food and kept in the store, S.tinStore, so only fresh food feeds anyone). */
const EAT = { tins: ['Canned first', 'The cans first. Food is never short, but people living on canned food are always hungry and eat more.', 'canned first'], fresh: ['Fresh first', 'The garden first. Cans only when it runs short.', 'fresh first'], none: ['No canned food', "Only fresh food. The cans stay in the store. If the gardens can't feed everyone, people go hungry.", 'no canned food'] };
function eatMode() { return S.tins == null ? 'fresh' : (EAT[S.eat] ? S.eat : 'fresh'); }
function tinHunger() { return Math.max(slHungry(), S.tins != null && S.eat === 'tins' && tinsNow() > 0 ? 1.2 : 1); }
function setEat(m) { if (S.tins == null || !EAT[m] || m === eatMode()) return; tinsNow();
  if (eatMode() === 'none') { S.food = (S.food || 0) + (S.tinStore || 0); S.tins = S.tinStore || 0; S.tinStore = 0; }
  if (m === 'none') { S.tinStore = S.tins; S.food = Math.max(0, (S.food || 0) - S.tins); S.tins = 0; }
  S.eat = m; S.fPrev = S.food; ui(); }
function tinsNow() { if (S.tins == null) return 0; if (S.eat === 'none') { S.fPrev = S.food; return Math.floor(S.tinStore || 0); }
  if (S.eat === 'tins' && S.fPrev != null && S.fPrev > S.food) S.tins -= S.fPrev - S.food;   /* tins first: what was eaten since the last look came off the tins */
  S.fPrev = S.food; S.tins = Math.max(0, Math.min(+S.tins || 0, S.food || 0)); return Math.floor(S.tins + 1e-6); }
/* Change 4: what the next meal is made of. Tins first: a tin while any are left. Fresh first: a carrot while any fresh food is left, then a tin. No tins: always fresh. */
function eatsTin() { if (S.tins == null) return false; const m = eatMode(), tn = tinsNow(); return m === 'tins' ? tn > 0 : m === 'fresh' ? Math.floor(S.food) - tn < 1 && tn > 0 : false; }
/* The morning rations: the fresh food goes round first (or the tins, on "Eat tins"), so the first people get a carrot and the rest a tin. */
function mealSigns() { if (S.tins == null || S.food < .5) return; const m = eatMode(), tn = tinsNow(), hun = tinHunger(); let fr = m === 'none' ? S.food : m === 'tins' ? (tn > 0 ? 0 : S.food) : S.food - S.tins, left = S.food;
  for (const q of S.sv) { if (q.hp <= 0 || q.mode === 'down' || left < .05) continue; const need = ration(q) / 2 * hun, tin = fr + 1e-6 < need && m !== 'none'; if (!tin) fr -= need; left -= need; emote(q, tin ? '🥫' : '🥕', 150, true); } }
/* the card of three rows on the food page, and what a tap does */
function eatCard() { if (S.tins == null) return ''; const m = eatMode(), tn = tinsNow(), fr = Math.floor(S.food) - (m === 'none' ? 0 : tn);
  return `<div class="card" id="eatCard"><b>The town's food</b><div class="sm" style="margin:2px 0 6px">${fr} fresh · ${tn} canned</div>${['tins', 'fresh', 'none'].map((k) => `<div class="row eatRow" data-eat="${k}" style="gap:10px;align-items:center;cursor:pointer;min-height:48px"><span style="flex:none;width:22px;height:22px;border-radius:50%;box-sizing:border-box;border:2px solid ${k === m ? 'var(--good)' : '#8a949c'};display:flex;align-items:center;justify-content:center">${k === m ? '<i style="display:block;width:11px;height:11px;border-radius:50%;background:var(--good)"></i>' : ''}</span><span class="sp"><b>${EAT[k][0]}</b><div class="sm">${EAT[k][1]}</div></span></div>`).join('')}<div class="sm" style="margin-top:6px">You can change this at any time.</div></div>`; }
/* Story job 1, change 2 (W291; owner, 4 Dec: "it should show C when you click on it"): a tap on the fresh food or the tins opens a small card under them:
   fresh food, tins, what the town is eating. A tap anywhere else, or on the card's Details, closes it. */
/* Era 1 playing in a town: the story's scenes (Story build chat, overnight run of 8 Dec 2026; owner: "Push and publish, I test after").
   The words are those of docs/project/22-STORY-TEXTS.md, word for word; tools/qa/scene_check.js reads that page and compares.
   A scene is a short run of lines. A 'say' line is said in town: a speech bubble over the person, and it is kept in The Haven. A 'tx' line is a
   text in The Haven from someone out of town; a 'pic' line is a photo they send (a stand-in picture with its caption until the Art chat draws it).
   One scene plays at a time, a line every few seconds; it waits while a card is open. A line whose speaker is dead or gone is left out.
   Each scene has its level (lv: from, to), so an old town or a test town does not replay the whole story at once.
   S.sc = { done: { id: day }, cur: { id, i, w } }. Only in the phone look, where The Haven is.
   A scene the game starts by itself (not by the hour) has when: () => false and is started with scStart; if another scene is playing it waits its
   turn (S.sc.q). A scene may have skip(i) (leave line i out) and said(i) (line i has just been said).
   "The first bite" is two such scenes: bite (the morning the town's first bite fever starts, levels 1 to 5: Amy, Marcus, and Ben if there is a jar of
   pickles to try; when Ben has said his line the jar is given) and bite2 (the next morning, when that jar has broken the fever). S.sc.bid and
   S.sc.bitten are the bitten person's id and first name: {bitten} in a line is their name, and a speaker {bitten} is them. S.sc.jar: Ben tried the pickles. */
const SC_GAP = 7;   /* scTick runs every 60 ticks: seven of them between lines, so one bubble is nearly gone before the next */
const SCENES = {
  beans: { lv: [1, 2], when: () => S.day === 2 && S.hour >= 7 && S.hour < 12, L: [['say', 'Ben', "It's beans again. Sorry, everyone."], ['say', 'Lena', 'like it was ever going to be anything else'], ['say', 'Marcus', "I've eaten beans for a year. I can't even taste them anymore, and I'm still hungry after."], ['tx', 'Ben', 'Amy, you gave me half your breakfast again. Are you okay?'], ['tx', 'Amy', "I'm fine. I just wasn't hungry."], ['tx', 'Marcus', 'Eat something, Amy. We need you healthy.']] },   /* 3D.539: the three texts after the fire are new (22, "Haven chat", v7) */
  rot: { lv: [2, 3], when: () => S.day >= 3 && S.hour >= 9 && S.hour < 17, L: [['pic', 'Lena', 'all the zombies we killed so far'], ['tx', 'Lena', "they're ready to burn"], ['tx', 'Ben', "Oh wow. That's a lot of bodies."], ['tx', 'Amy', 'They were gray when we killed them. Now look at the color of them.'], ['tx', 'Lena', "and they don't smell. it's been a year and they never smell. it's so creepy"], ['tx', 'Ben', "Even the crows won't go near them."], ['tx', 'Amy', 'Some of them have been dead for a year. They should be bones by now.'], ['tx', 'Marcus', "I don't like it either. Let's just burn them."], ['tx', 'Lena', 'on it 🔥'], ['tx', 'Ben', 'Not near the garden, please 🌱']],
    said: (i) => { if (i === 0) pileSeed(); else if (i === 8) setTimeout(() => pileLight(false), 0);   /* after the line is done: lighting it updates the screen, which can play the next line */ } },   /* "They don't rot", level 2 */
  bite: { lv: [1, 5], when: () => false, L: [['say', 'Amy', "{bitten} has bite fever. It lasts three days, and some people don't wake up from it."], ['say', 'Marcus', 'We lost two people to it, back at the camp.'], ['say', 'Ben', "June said pickle juice helps with bites. I'm going to try it."], ['tx', 'Lena', "you're giving them pickles??"], ['tx', 'Ben', "June's gran swears by them!"], ['tx', 'Lena', "ben that goes in a sandwich. it's not medicine"]],   /* "The first bite", lines 1 and 2 (3D.539: and the three texts after Ben's) */
    skip: (i) => { const q = scBitten(); return !q || !q.fever || scWho(SCENES.bite.L[i][1]) === q || (i === 2 && !q.fever.pick && (S.pickles || 0) < 1) || (i > 2 && !S.sc.ben); },   /* nobody says it once the fever is over; the one in bed says nothing; Ben only if there is a jar to try */
    said: (i) => { if (i !== 2) return; const q = scBitten(); if (q && q.fever && !q.fever.pick) feverGive('pick', q.id); S.sc.jar = 1; S.sc.ben = 1; } },
  bite2: { lv: [1, 5], when: () => false, L: [['say', '{bitten}', "I feel fine now. I'm starving, though."], ['say', 'Amy', "The fever's gone. It's completely gone."], ['tx', 'Lena', 'THE PICKLES WORKED??'], ['tx', 'Ben', 'I told you 🥒'], ['tx', 'Marcus', "Amy, write that down. We'll need it again."], ['tx', 'Amy', 'I already am.']],   /* "The first bite", lines 3 and 4: the next morning (3D.539: and four texts after) */
    skip: (i) => { const q = scBitten(); return !q || (i === 1 && scWho('Amy') === q) || (i > 1 && scWho(SCENES.bite2.L[i][1]) === q); } },
  /* 3D.554 "The bitten man returns: Denny Marsh" (45-STORY-OPENING-SLOWER.md §9; owner, 16 Dec: "Yes, as drafted"). The lines first; the Walker's
     hairnet and Denny's Greenwater figure come later, shown first. S.denny = { k: 'A' or 'B', d: the night he fell (A), open: his phone looked at (A),
     b1: the day of the man at the well (B), pick: 'come' or 'stay', pd: the day of the pick, in: he has come to the Haven, jl: the level of the last jar }.
     Path A (the run kept going): the morning after his phone fell at the gate, then the phone. */
  dennyA1: { lv: [3, 6], when: () => !!(S.denny && S.denny.k === 'A' && S.day > S.denny.d && S.hour >= 6 && S.hour < 13), L: [['pic', 'Lena', 'one of the zombies last night had a hairnet on. it just stopped at the gate and looked at us'], ['tx', 'Amy', "I know who that is. It's the man from the road. I bandaged him at the camp, and he thanked me."], ['tx', 'Amy', "I saw the bite that night at the camp, and I didn't tell anyone until we were on the road."], ['tx', 'Marcus', "It wouldn't have changed anything, Amy. We all had to run."], ['tx', 'Ben', 'He kept calling after us. I could hear him all the way down the road.'], ['tx', 'Lena', "i heard him too. i'd still run if it happened again. i just feel horrible about it"], ['tx', 'Marcus', "We all do. Let's give him a proper burial."], ['phone', 'Lena', 'denny']],
    skip: (i) => i === 7 && phoneStore().denny && !phoneStore().denny.u && !(S.phones || []).some((p) => p.k === 'denny'),   /* his phone, unless it was kept off the ground already */
    said: (i) => { if (i !== 7) return; S.phones = (S.phones || []).filter((p) => p.k !== 'denny'); if (!phoneStore().denny) phoneStore().denny = { d: S.day, u: 1 }; } },
  dennyA2: { lv: [3, 8], when: () => !!(S.denny && S.denny.k === 'A' && S.denny.open && scStore().done.dennyA1), L: [['pic', 'Lena', 'this was on his phone'], ['tx', 'Amy', "That's Millbrook Elementary. He must have cooked for the whole school."], ['tx', 'Ben', 'He fed four hundred kids a day, and he ended up on a road with nothing to eat.'], ['aside', 'Marcus', 'He gave me his spot by the fire once, back at the camp. I never even asked his name.']],
    end: () => { if (fileAdd('denny', 0)) say("In Files: Denny's name tag."); } },
  /* Path B (the ten seconds): he lived. Greenwater's pickles broke his fever. */
  dennyB1: { lv: [4, 6], when: () => { const F = (S.fac || {}).green; return !!(S.bittenMan === 'helped' && !S.denny && F && F.met && facOk('green') && S.hour >= 9 && S.hour < 18); }, get L() { const k = !!scStore().done.bite2; return [['pic', 'Lena', "look who's at greenwater! it's the man we helped on the road"], ['tx', 'Amy', "He's alive? With that fever, he should have died days ago."], ['tx', 'Marcus', 'How did he survive it?'], ['tx', 'Lena', 'june says it was the pickles. he ate a whole jar of them'], ['tx', 'Ben', k ? 'The pickles again! 🥒' : 'Pickles! What did I say!'], ['tx', 'Amy', k ? "That's two people now. I'm never doubting you again, Ben." : "I really didn't believe it. I'm sorry, Ben."]]; },   /* k: the pickles have already cured somebody in town */
    said: (i) => { if (i === 0) S.denny = { k: 'B', b1: S.day }; } },
  dennyB2: { lv: [5, 7], when: () => { const F = (S.fac || {}).green; return !!(S.denny && S.denny.k === 'B' && !S.denny.pick && S.day >= S.denny.b1 + 2 && F && F.met && facOk('green') && S.hour >= 9 && S.hour < 18); }, L: [], end: () => dennyThanks() },
  dennyB3: { lv: [5, 9], when: () => !!(S.denny && S.denny.in && S.hour >= 6 && S.hour < 13), L: [['say', 'Denny', "Hello! I'm Denny. Is anyone hungry?"], ['say', 'Lena', 'always. please come in']] },
  mothOwn: { lv: [15, 20], when: () => !!(S.moth && S.moth.c === S.day && S.hour >= 9 && S.hour < 14), L: [['say', 'Lena', 'so moth used to read the ads for sunnyside. for the cans'], ['say', 'Marcus', "And I drove their trucks for eleven years. At least he's spent the whole year trying to make up for it."]] },   /* MOTHN: after the radio man owns up (22-STORY-TEXTS.md, line 4) */
  dennyB4: { lv: [5, 9], when: () => !!(S.denny && S.denny.pick === 'stay' && S.day > S.denny.pd && S.hour >= 6 && S.hour < 13), L: [],
    end: () => showEventPopup({ thread: 'green', msgs: ["Denny's staying with us. He says he owes Greenwater that much. I'm sending you a jar of pickles."], title: '🌿 GREENWATER', text: '"Denny\'s staying with us. He says he owes Greenwater that much. I\'m sending you a jar of pickles."', short: 'June: Denny is staying.', buttons: [{ label: 'OK' }] }) },
};
/* Denny's thank-you (Path B, scene 2): June's thread. His own line comes through June's phone for now: a thread of his own needs a new contact.
   Draft for the Balance chat: the recipe makes cooking 5% cheaper for a week; Come costs Greenwater 6 and gives a Cook; Stay gives Greenwater 8 and a jar every 3 levels. */
function dennyThanks() { const F = fac('green'), D = S.denny, rec = () => { fileAdd('denny', 1); D.soup = S.day + 7; D.pd = S.day; D.jl = S.lvl || 1; };
  showEventPopup({ ask: 'denny', thread: 'green', msgs: ["Denny's all better now, and he cooks for everyone 🥒", '📷 He wants to say thank you to the lady who bandaged his arm', "Denny: Hi, this is Denny Marsh. I don't have much, but here's my soup recipe. Thank you for stopping for me."], title: '🌿 A THANK-YOU', text: "June, from Greenwater: Denny's all better now. He sends a recipe.", short: 'Denny sends a thank-you.',
    buttons: [{ id: 'come', get label() { return newRoom() <= 0 ? `Come and cook for us · no room (${popText('/')})` : 'Come and cook for us'; }, get disabled() { return newRoom() <= 0; }, say: 'Come and cook for us.', get gain() { return newRoom() <= 0 ? '' : 'A cook in the Haven'; }, get lose() { return newRoom() <= 0 ? 'No room: the town is full' : ''; }, fn: () => { rec(); D.pick = 'come'; F.att = Math.max(-100, F.att - 6); say("In Files: Denny's soup recipe."); }, ans: ["We'll miss him. Make sure you feed him well."] },
      { id: 'stay', label: 'Stay where you\'re safe', say: "Stay where you're safe.", gain: 'Pickles now and then', lose: 'No cook', fn: () => { rec(); D.pick = 'stay'; F.att = Math.min(100, F.att + 8); say("In Files: Denny's soup recipe."); } }] }); }
/* each hour (from scHour): Denny comes to the Haven the morning after Come; after Stay, a jar every 3 levels */
function dennyHour() { const D = S.denny; if (!D || D.k !== 'B') return;
  if (!D.pick && scStore().done.dennyB2 && S.hour >= 9 && S.hour < 18 && !eventQueue.some((e) => e.ask === 'denny') && !(modalOpen && curEv && curEv.ask === 'denny')) dennyThanks();   /* overnight bug hunt, 20 Dec: the scene is done before June's card is answered, and a card is not saved: a town saved with it open or waiting gets it again */
  if (D.pick === 'come' && !D.in && S.day > D.pd && S.hour >= 6) { const v = mk('Denny Marsh', 'Cook', 2, 7 + OFF, 9 + OFF, S.sv.length); clearSpot(v); v.age = 47; v.sat = 40; v.src = 'story'; v.denny = 1; v.look = { sex: 'm', skin: 1, hair: 2 }; S.sv.push(v); D.in = 1; ui(); }
  if (D.pick === 'stay' && (S.lvl || 1) >= (D.jl || 1) + 3) { D.jl = S.lvl; S.pickles = (S.pickles || 0) + 1; say('A jar of pickles from Denny, at Greenwater.'); } }
/* The scene "June" (level 1, Greenwater's first trade; ✉️ June's thread): the first time Greenwater comes to a town that has tins, June writes the
   approved lines in place of the commune's stand-in ones. She will not take tins: the trade and the meal need fresh food. "Why not?" gets her answer
   and the offer stays. After the trade (or the meal) she throws in a jar of pickles. Later visits are the ordinary ones. */
const JUNE = ["Hi there 👋 I'm June, from Greenwater, the commune down by the river. We've got more water than we need this week. Want to trade?", "It'd have to be fresh food, though. Not cans. We don't eat anything out of a can.", "It's my gran's rule. Never eat anything that can't go bad. We used to tell people, but nobody listened, so I don't bring it up anymore.", "I put a jar of pickles in too. Put the juice on any bites or cuts. It helps, believe it or not."];
function juneFirst(asked) { const F = fac('green'), fresh = () => Math.floor(S.food) - tinsNow(), give = (n) => { S.food -= n; S.fPrev = S.food; }, jar = () => { S.pickles = (S.pickles || 0) + 1; F.june = S.day; };
  const B = [
    { id: 'trade', label: 'Trade 6 fresh food for 10 water', say: 'Our food for your water?', gain: '+10 💧 water', lose: '−6 🥕 fresh food', sub: "Cans: June won't take these.", fn: () => { if (fresh() < 6) return result('🌿 NOTHING TO TRADE', 'You have no fresh food to spare. They wave and move on.', '', ['No fresh food to spare? That\'s alright. I\'ll come by another time 👋']); give(6); S.water = keepCap(supplyCap(), S.water, 10); F.att = Math.min(100, F.att + 8); jar(); ui(); result('🌿 A FAIR TRADE', 'They swap water barrels for your food and promise to come back.', '+10 water · a jar of pickles · Greenwater likes you more', [JUNE[3]]); } },
    { id: 'meal', label: 'Share a meal', say: 'Stay for dinner!', gain: 'A good evening together', lose: '−5 🥕 fresh food', fn: () => { if (fresh() < 5) return result('🌿 NOTHING TO SHARE', 'There is no fresh food to share. They understand.', '', ['You\'re short too? That\'s alright, we get it. Next time ❤️']); give(5); F.att = Math.min(100, F.att + 15); for (const q of S.sv) q.sat = Math.min(100, (q.sat || 0) + 4); renownGain(3, 'Greenwater'); jar(); ui(); result('🌿 A GOOD EVENING', 'Stories and laughter around the fire. Greenwater will remember this.', 'A jar of pickles · Greenwater likes you a lot more · +mood', [JUNE[3].replace('I put a jar of pickles in too.', 'I left you a jar of pickles.')]); } },
    { id: 'no', label: 'Send them on their way', say: 'Not today, sorry.', fn: () => { F.att = Math.max(-100, F.att - 3); }, ans: ['That\'s alright. Maybe next time 🌿'] }];
  for (const [b, n] of [[B[0], 6], [B[1], 5]]) if (fresh() < n) { b.disabled = true; b.gain = b.lose = ''; b.sub = `Not enough in store: short ${n - Math.max(0, fresh())} 🥕 fresh food`; }   /* as needOff, but only fresh food counts */
  for (const b of B) { const f = b.fn; b.fn = (...a) => { delete F.juneUp; return f(...a); }; }   /* overnight save check (20 Dec): her card open when the app closed is shown again (F.juneUp) */
  if (!asked) B.unshift({ id: 'why', label: 'Why not?', say: 'Why not?', fn: () => juneFirst(true) });
  showEventPopup({ ask: 'green1', thread: 'green', ctx: asked ? '' : 'June, from Greenwater, stops at the gate with a handcart.', msgs: asked ? [JUNE[2]] : [F.aid ? "Hi, it's June again 👋 We've got more water than we need this week. Want to trade?" : JUNE[0], JUNE[1]], title: '🌿 GREENWATER COMMUNE', text: `June, from Greenwater, stops at the gate with a handcart. "${JUNE[0]}"`, stage: { scene: 'arrive', head: 'Greenwater Commune', icon: '🌿', badge: 'Visitors', hero: S.sv[0], crowd: S.sv.slice(1, 3) }, short: 'June, from Greenwater, wants to trade.', buttons: B }); }
function scStore() { const C = S.sc || (S.sc = { done: {} }); if (!C.done) C.done = {}; return C; }
function scBitten() { const C = S.sc || {}; return C.bid == null ? null : S.sv.find((q) => q.id === C.bid && q.hp > 0 && q.mode !== 'away'); }
function scWho(n) { if (n === '{bitten}') return scBitten(); return S.sv.find((q) => q.name.split(' ')[0] === n && q.hp > 0 && q.mode !== 'away'); }
function scLine(L) { const kind = L[0], C = S.sc || {}, me = L[1] === '{bitten}', who = me ? C.bitten || '' : L[1], t = me ? hvVox('', who, L[2]) : C.bitten ? L[2].split('{bitten}').join(C.bitten) : L[2]; if (kind !== 'pic' && !scWho(L[1]) && (HV_CAST[who] || me)) return false;
  if (kind === 'say') { const q = scWho(L[1]); if (q) bark(q, null, {}, { line: t, pri: 3, f: Math.min(420, 220 + t.length * 4) }); hvLog(who, t); }
  else if (kind === 'aside') { const q = scWho(L[1]); if (!q) return false; bark(q, null, {}, { line: t, pri: 3, f: Math.min(420, 220 + t.length * 4) }); }   /* 3D.554: said in town, to you, not in the chat ("Private") */
  else if (kind === 'phone') hvLog('phone', t + '|' + who);   /* 3D.554: a found phone in the chat, with Look */
  else if (kind === 'pic') hvLog('pic', hvBy(who) + '|' + t); else hvLog(who, t);
  return true; }
function scStart(id) { const C = scStore(), T = SCENES[id]; if (!T || C.done[id]) return false; if (C.cur) { if (C.cur.id === id) return false; C.q = C.q || []; if (!C.q.includes(id)) C.q.push(id); return true; }   /* one at a time: it waits its turn */ C.cur = { id, i: 0, w: 0 }; return true; }
/* the first bite fever of the town: the scene starts that morning (from feverStart). An old town, or a town past level 5, plays nothing. */
function scBite(q) { if (!phoneOn()) return; const C = scStore(); if (C.done.bite || C.bid != null || (S.lvl || 1) > 5) return; C.ben = 0; C.bid = q.id; C.bitten = q.name.split(' ')[0]; scStart('bite'); }
/* the morning the pickles broke that fever: lines 3 and 4. True when the scene carries "I feel fine now. I'm starving, though.", so the notification does not say it a second time. */
function scBiteEnd(q) { const C = S.sc; if (!C || C.bid !== q.id || !C.jar || C.done.bite2 || !phoneOn()) return false; if (!scStart('bite2')) return false; if (C.cur && C.cur.id === 'bite2') C.cur.w = 1;   /* a moment to get out of bed */ return true; }
function scTick() { const C = S.sc; if (!C || !C.cur) return; const T = SCENES[C.cur.id]; if (!T) { C.cur = null; return; } if (cardOpen()) return; if (C.cur.w > 0) { C.cur.w--; return; }
  if (C.cur.i === 0 && S.hv && S.hv.pend && S.hv.pend.length) { if (!hvHeld()) { hvPump(); return; } hvFlush(); }   /* the texts already on their way land first (the unread opener all at once: it would wait for the player) */
  if (scMid() && hvIsOpen() && !hvFast()) { hvPump(); return; }   /* the open chat plays the rest itself */
  scStep(); }
/* W331 (owner, 23 Dec: "This sentence shouldn't be part of this message or in this order"): one conversation at a time in The Haven. A scene writes its lines
   itself, a line every few seconds, while everything else comes through the queue (hvBurst): "we have a COOK" landed in the middle of the talk about the
   bodies. Once a scene has said its first line the queue waits until its last (hvPump); a scene that has not begun waits for the queue. With the chat open
   the clock stands still, so hvPump plays the rest of the scene there, with typing dots. Check: tools/qa/chat_order_check.js */
const scMid = () => { const C = S.sc && S.sc.cur; return !!(C && C.i > 0 && SCENES[C.id]); };
function scNext() {   /* who speaks next in the scene and what, for the typing dots; null: nobody is left to say anything */
  const C = S.sc, T = SCENES[C.cur.id]; for (let i = C.cur.i; i < T.L.length; i++) { const l = T.L[i], me = l[1] === '{bitten}'; if ((T.skip && T.skip(i)) || (l[0] !== 'pic' && !scWho(l[1]) && (HV_CAST[l[1]] || me || l[0] === 'aside'))) continue; return { w: me ? C.bitten || '' : l[1], t: l[2] }; } return null; }
function scStep() { const C = S.sc, T = SCENES[C.cur.id];   /* the next line of the scene; after the last one the scene is over */
  while (C.cur.i < T.L.length) { const i = C.cur.i++; if (T.skip && T.skip(i)) continue; if (!scLine(T.L[i])) continue;   /* a line nobody is there to say */ if (T.said) T.said(i); break; } C.cur.w = SC_GAP;
  if (C.cur.i >= T.L.length) { const id = C.cur.id; C.done[id] = S.day; C.cur = null; if (T.end) T.end(); if (T.L.some((l) => l[0] !== 'say')) scPing(T); while (C.q && C.q.length && !C.cur) { if (scStart(C.q.shift()) && C.cur) C.cur.w = SC_GAP; } hvPump(); } }
function scPing(T) { const l = T.L.find((x) => x[0] !== 'say'); if (!l || typeof NF === 'undefined') return; const who = l[0] === 'pic' ? l[1] : l[1]; if (hvIsOpen()) return; const go = () => { if (cardOpen()) return setTimeout(go, 700); NF.list.unshift({ app: 'moMsg', title: 'The Haven', body: who + ': ' + (l[0] === 'pic' ? 'sent a photo' : l[2]), who: null, n: 1, at: performance.now(), hv: 1 }); if (NF.list.length > 5) NF.list.length = 5; nfRender(); clearTimeout(NF.t); NF.t = setTimeout(nfTick, 600); }; go(); }
function scHour() { if (!phoneOn()) return;   /* 24 Dec (longer game, step 1): the story goes on after the last stand is won */ const C = scStore(), lv = S.lvl || 1; dennyHour(); slHour(); if (C.cur) return; if (S.hv && S.hv.pend && S.hv.pend.length) return;   /* 16 Dec: a scene waits until the chat's texts have all landed, so its lines never land in the middle of a burst */ for (const id in SCENES) { const T = SCENES[id]; if (!C.done[id] && lv >= T.lv[0] && lv <= T.lv[1] && T.when()) { scStart(id); break; } } }
/* Story job 1, change 5 (W291): Pickles. Greenwater puts food up in jars; a jar is a thing you trade for, never a thing you grow.
   They sell two jars a day once they are warm to you (25 or more), for parts. The jars do nothing yet: bite fever and
   clearing the tins out of a person (jobs 2 and 3 of the build list) are what will use them. */
const PICKLE_COST = { mat: 3 }, PICKLE_DAY = 2;   /* Balance chat, 5 Dec (fix A): paid in scrap, the resource the parts icon stands for; S.parts was never earned anywhere, so no jar could be bought */
function pickleOk() { const F = (S.fac || {}).green; return S.tins != null && !!F && F.met && F.att >= 25 && facOk('green'); }
function pickleLeft() { if (fwBare()) return 0; const F = fac('green'); return F.pkDay === S.day ? Math.max(0, PICKLE_DAY - (F.pkN || 0)) : PICKLE_DAY; }
function buyPickles() { if (!pickleOk()) return false; if (pickleLeft() <= 0) { say(fwBare() ? 'Helix emptied Greenwater\'s cellar. No jars for a few days.' : 'Greenwater has no more jars today.'); return false; } if (!canPay(PICKLE_COST)) { say('A jar of pickles costs ' + PICKLE_COST.mat + ' scrap.'); return false; }
  const F = fac('green'); payCost(PICKLE_COST); flow('mat', 'Pickles', -PICKLE_COST.mat); if (F.pkDay !== S.day) { F.pkDay = S.day; F.pkN = 0; } F.pkN++; S.pickles = (S.pickles || 0) + 1; SFX('build'); say('A jar of pickles from Greenwater.'); ui(); return true; }
function foodPop() {
  const old = $('foodPop'); if (old) { old.remove(); return; }
  if (!$('foodPopCss')) document.head.insertAdjacentHTML('beforeend', `<style id="foodPopCss">#foodPop{position:fixed;z-index:60;width:236px;border-radius:18px;padding:10px 12px;background:rgba(28,30,36,.88);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);color:#fff;font:600 15px/1.2 -apple-system,"SF Pro Text",system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)}
#foodPop:before{content:"";position:absolute;top:-7px;left:var(--ax,60px);border:7px solid transparent;border-top:0;border-bottom-color:rgba(28,30,36,.88)}
#foodPop .fpR{display:flex;align-items:center;gap:8px;padding:3px 0}#foodPop .fpR i{font-style:normal;margin-left:auto;font-variant-numeric:tabular-nums}#foodPop .fpR svg{flex:none}
#foodPop .fpF{margin-top:6px;padding-top:8px;border-top:.5px solid rgba(255,255,255,.2);display:flex;align-items:center;font-size:13px;font-weight:500;color:#d6d9df}#foodPop .fpF b{margin-left:auto;color:#6cb6ff;font-weight:600;padding:4px 0 4px 10px}</style>`);
  const tn = tinsNow(), ic = (n) => (window.ZHIcons ? ZHIcons.svg(n, 24) : ''), chip = $('food').parentNode.getBoundingClientRect(), tc = $('tinsS').getBoundingClientRect();
  const el = document.createElement('div'); el.id = 'foodPop';
  el.innerHTML = `<div class="fpR">${ic('fresh')} Fresh food<i>${Math.floor(S.food) - (S.eat === 'none' ? 0 : tn)}</i></div><div class="fpR">${ic('tins')} Canned food<i>${tn}</i></div>${(S.pickles || 0) > 0 || pickleOk() ? `<div class="fpR" id="fpPk">${ic('pickles')} Pickles<i>${Math.floor(S.pickles || 0)}</i></div>` : ''}<div class="fpF">Eating: ${EAT[eatMode()][2]}<b id="fpMore">Change ›</b></div>`;
  document.body.appendChild(el); const mid = (chip.left + tc.right) / 2, left = Math.max(8, Math.min(innerWidth - 244, mid - 118)); el.style.left = left + 'px'; el.style.top = (Math.max(chip.bottom, tc.bottom) + 12) + 'px'; el.style.setProperty('--ax', Math.round(mid - left - 7) + 'px');
  const shut = (e) => { if (e && e.target.closest && e.target.closest('#foodPop')) return; el.remove(); document.removeEventListener('pointerdown', shut, true); };
  $('fpMore').onclick = () => { shut(); showResource('food'); };
  setTimeout(() => document.addEventListener('pointerdown', shut, true), 0);
}
function ui() {
  if (performance.now() - (ui.adv || 0) > 1500) { ui.adv = performance.now(); try { advisorUpdate(); } catch (e) { /* never block the HUD */ } }
  { const n = rankRules[S.rank], pv = rankRules[S.rank - 1] || { ren: 0 }, bar = $('renBar'); if (bar) { const rc = rankConds(); const s = rc && lqSum(); bar.style.width = (s ? Math.floor(100 * s.tot / s.bar) : 100) + '%'; }   /* the level's own renown bar */ if (bar) $('gauge').style.setProperty('--p', parseFloat(bar.style.width) || 0); } { const tn = tinsNow(), ts = $('tinsS'); $('food').textContent = Math.floor(S.food) - (S.eat === 'none' ? 0 : tn); if (ts) { ts.style.display = S.tins == null ? 'none' : ''; $('tins').textContent = tn; } }   /* story job 1 (W291): fresh food and tins shown apart; a town from before has no tins */ $('water').textContent = Math.floor(S.water); $('mat').textContent = Math.floor(S.mat); { const rr = $('rare'); if (rr) supplyChip(rr); } { const w = $('wood'); if (w) w.textContent = Math.floor(S.wood || 0); const sn = $('stone'); if (sn) { sn.textContent = Math.floor(S.stone || 0); sn.parentNode.style.display = (S.stone || 0) > 0 || hqTier() >= 2 ? '' : 'none'; } } barFit(); $('ren').textContent = S.ren; $('rank').textContent = 'Lv ' + (S.lvl || 1); if (GLASS) { const g = $('gauge'), l = g.querySelector('.glabel'), t = 'Level ' + (S.lvl || 1), s = lqSum(); if (l.textContent !== t) l.textContent = t; g.classList.toggle('max', !s); g.setAttribute('role', 'button'); g.setAttribute('aria-label', s ? `Haven level ${S.lvl || 1}. ${s.tot} of ${s.bar} renown to level ${(S.lvl || 1) + 1}` : `Haven level ${S.lvl}`); }   /* 26 Dec (Sik Fai): "A: Level, with a bar" */ $('gauge').classList.toggle('ready', !!S.rankReady); $('threat').textContent = S.threat;
  { const mb = $('mExp'); if (mb) { leadsTidy(); const n = (S.leads || []).length; mb.classList.toggle('dim', !n && !S.trip); mb.dataset.badge = !S.trip && n ? n : ''; } }
  document.documentElement.classList.toggle('snowy', (S.snowK || 0) > .1);   /* snow behind the clear glass washed the white numbers out: phone.css darkens the glass */
  $('clock').textContent = (`${S.weather ? WX_ICON[S.weather.kind] || "🌧" : seasonOf().icon} DAY ${S.day} · ${String(S.hour).padStart(2, '0')}:00`);
  {   /* 3D.159 the UX study: a visible countdown to night. From 17:00 "Night in 3h", amber at dusk (19:00), blue through the night */
    const ck = $('clock'), h = S.hour, sub = h >= 17 && h < 20 ? `🌙 Night in ${20 - h}h` : isNight() ? `☀ Dawn in ${(30 - h) % 24}h` : '', ph = h === 19 ? 'dusk' : isNight() ? 'night' : '';
    if (ck.dataset.sub !== sub || ck.dataset.ph !== ph) { const re = !ck.dataset.sub !== !sub; ck.dataset.sub = sub; ck.dataset.ph = ph; if (re) requestAnimationFrame(layoutTop); } }
  if (phoneOn()) { stripUpdate(); dockBadges(); liveUpdate(); ccWire(); holdWire(); srWire(); hvHead(); hvRing(); appsDock(); appsTick(); hvPump(); hvEchoTick(); }   /* 3D.383; 3D.393 badges; 3D.395 the live pill; 3D.396 Control Center; 3D.398 press and hold */
  $('qt').textContent = S.stage === 0 && S.campAt ? 'Set up a camp' : S.stage === 0 ? 'Build a Rain Barrel' : (S.stage === 1 && fdOn()) || fdNight() ? fdQuest() : S.stage === 1 ? `Defeat 3 Walkers (${Math.min(S.kills, 3)}/3)` : guideActive() ? (lesFenceNow() ? `Close the fence (${lesGaps()})` : S.guideW ? 'Look after the Haven' : `▶ ${GUIDE[S.guide].desc}`) : (S.mission ? `${S.mission.name}: ${Math.floor(S.mission.progress)}/${S.mission.goal}` : 'Grow the Haven!');
}

