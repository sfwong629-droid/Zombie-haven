/* ---------------- the story at levels 6 to 20, first part (longer game, step 1) ---------------- */
/* Owner, 24 Dec: "17 hours, in steps". The scenes are the approved ones (docs/project/22-STORY-TEXTS.md, and its section 3.21 and 3.22 for the quiet mornings and
   the later answers), word for word; tests/run_tests.py storylevels reads that page and compares. They are ordinary SCENES: one plays at a time, kept in The Haven.
   At most one of them starts a day (S.sc.sd), so a level is never emptied on its first morning; more: 1 is the rest of a scene that began earlier that day.
   A scene has a wide level range, so a town that is already past the level still gets it, in order. Nothing here looks at S.won: the story goes on after the last stand.
   key: people without whom the scene means nothing: it waits while they are out, and is passed over once they are gone for good. */
const slDone = (id) => { const d = scStore().done[id]; return d == null ? 0 : d; };
const slDay = (a, b) => S.hour >= a && S.hour < b;
const slFac = (k) => { const F = (S.fac || {})[k]; return !!(F && F.met && facOk(k) && (F.att || 0) > -40); };
function slScene(id, lv, when, L, o = {}) {
  SCENES[id] = { lv, sl: 1, key: o.key || [], raw: [L, o.end],   /* raw: for the Review page (26c) */
    when: () => (o.more || scStore().sd !== S.day) && !S.sc.ask && !S.finale && S.stage >= 2 && !(S.day === S.nextBoss && S.hour >= 17) && (o.key || []).every((n) => hvGone(n) || hvLive(n)) && when(),
    get L() { return typeof L === 'function' ? L() : L; },
    skip: (i) => (o.key || []).some(hvGone) || !!(o.skip && o.skip(i)), said: o.said,
    end: () => { scStore().sd = S.day; if (o.end && !(o.key || []).some(hvGone)) o.end(); } };
}
/* A question from one of the four: their face, their last words, and the answers with what each gives and costs. A card is not saved, so the open question is
   (S.sc.ask) and it is asked again within the hour after a load. The answer goes in the store of choices (choose). */
const SL_ASK = {};
function slAsk(id) { S.sc.ask = id; if (fightNear()) return;   /* slHour asks again */ const A = SL_ASK[id](); showEventPopup({ ask: 'sl_' + id, fnd: A.who, sub: A.sub, lines: A.lines, title: A.title || A.who.toUpperCase(), text: A.lines.map((l) => l[1]).join('<br>'),
  buttons: A.opts.map((b) => ({ ...b, fn: () => { delete S.sc.ask; if (b.id) choose(id, b.id); if (b.fn) b.fn(); saveGame(); ui(); } })) }); }
function slAskDraw(m, e, bt) {   /* from nextEventPopup */
  m.classList.add('txA'); m.innerHTML = `<div class="txWash"></div><div class="txBox" role="dialog"><div class="txHd">${hvFace(e.fnd, 40)}<div class="txWho"><b>${esc(e.fnd)}</b><small>${esc(e.sub || 'In town, to you')}</small></div></div><div class="txList">`
    + e.lines.map(([w, t], i) => `${i && e.lines[i - 1][0] === w ? '' : `<div class="hvWho">${esc(w)}</div>`}<div class="txB them">${esc(t)}</div>`).join('')
    + `</div><div class="txRep">${bt.map((b, i) => `<button data-i="${i}" class="txO${bt.length === 1 ? ' go txOk' : ''}"><span>${esc(b.label)}</span>${txGL(b)}</button>`).join('')}</div></div>`;
  m.querySelectorAll('button[data-i]').forEach((el) => { el.onclick = () => { const b = bt[+el.dataset.i], close = () => { m.innerHTML = ''; m.classList.remove('txA'); modalOpen = false; nextEventPopup(); }, was = txFeel('green'); if (b.fn) b.fn();
    const felt = txFelt('green', was, 'Greenwater').filter((x) => slFac0('green') || !x[2].startsWith('Greenwater')); if (b.later) felt.push([1, 0, b.later]); if (!felt.length) return close();   /* how Greenwater and your people feel: shown after the choice, not on the answer (Sik Fai, 25 Dec) */
    const L = m.querySelector('.txList'); L.insertAdjacentHTML('beforeend', `<div class="txB me">${esc(b.label)}</div>` + felt.map(txFeltRow).join('')); m.querySelector('.txRep').innerHTML = '<button class="txO go txOk">OK</button>'; m.querySelector('.txOk').onclick = close; L.scrollTop = L.scrollHeight; }; }); SFX('event');
}
/* ---- level 6: how the town eats (the setting "The town's food", asked for the first time) ---- */
const SL_EAT = "It's your town. What should everyone eat?";
slScene('fresh', [6, 9], () => S.tins != null && slDay(8, 17), [['say', 'Lena', "ok i'm just going to say it. what if it's the canned food? the hunger, the bodies that never rot. all of it"], ['say', 'Marcus', "That's only a guess, Lena. I'm not throwing away a year of food because of a guess."], ['say', 'Amy', "Then let's eat from the garden first, and only open cans when it runs short. It doesn't cost us anything."], ['say', 'Ben', SL_EAT]], { end: () => slAsk('eat') });
SL_ASK.eat = () => ({ who: hvBy('Ben'), lines: [[hvBy('Ben'), SL_EAT]], opts: [
  { id: 'tins', label: 'Canned first', gain: 'Saves the garden food', lose: 'People get hungrier and eat more', fn: () => setEat('tins') },
  { id: 'fresh', label: 'Fresh first', gain: 'Garden food first · Cans when it runs out', fn: () => setEat('fresh') },
  { id: 'none', label: 'No canned food', gain: 'Only fresh food', lose: 'All cans are put away', fn: () => setEat('none') }] });
/* ---- level 7: the inspection. Okafor at the gate, in the army's own thread; then Lena ---- */
slScene('inspect', [7, 10], () => slFac('quar') && slDay(9, 17), [], { end: () => slInspect() });
function slInspect() { S.sc.ask = 'inspect'; if (fightNear()) return; showEventPopup({ ask: 'sl_inspect', thread: 'quar', ctx: 'Quarantine Command at the gate.', msgs: ['Major Okafor, Quarantine Command. This is a routine check. Line up and roll up your sleeves.'], title: '🪖 QUARANTINE COMMAND', text: '"Major Okafor, Quarantine Command. This is a routine check. Line up and roll up your sleeves."',
  buttons: [{ label: 'And if we say no?', fn: () => { delete S.sc.ask; hvBurst([{ w: 'pic', t: hvBy('Lena') + '|' + SL_FORM }, ['Lena', 'why does the army care how many cans we eat']], { notif: true }); saveGame(); }, ans: ['Then I write down that you said no.', '📷 Bites: __ · Cans per person, per week: __', 'Fill in that form by Friday. Every settlement gets one.', 'And nobody goes past the wire. The valley is closed.'] }] }); }
const SL_FORM = 'a form'; Object.assign(PIC_ART, { [SL_FORM]: 'form', 'the bottom of a can': 'tin_date', 'a steel drum': 'drum', 'a ration pack': 'ration_pack' });
/* ---- level 8 ---- */
slScene('packed', [8, 9], () => slFac('foundry') && slDay(9, 18), [['pic', 'Ben', 'the bottom of a can'], ['tx', 'Ben', "Marcus, I'm at the Foundry. Look at the date on this can. It was packed twelve days ago."], ['tx', 'Marcus', 'That has to be a misprint.'], ['tx', 'Ben', "It's the same on every can in the crate."], ['tx', 'Marcus', 'Then keep looking around. Be careful.'], ['pic', 'Ben', 'a steel drum'], ['tx', 'Ben', 'There are drums of Freshlock out back, and I can hear a canning machine running.']],
  { key: ['Ben'], end: () => facText('foundry', ["Your farmer was snooping around our yard. Yes, we fill the cans here. People are hungry, and we feed them. You're welcome."]) });
slScene('crows', [8, 11], () => slDay(7, 12), [['say', 'Ben', 'The crows ate from every garden bed last night, except these two.'], ['say', 'Lena', 'maybe they were full'], ['say', 'Ben', "Maybe. It's strange, though. They didn't even land on them."]], { key: ['Ben'] });
/* ---- level 10: what is in the cans. One a day: the ration pack, the pit (and that evening the answers), Marcus moves out, the store ---- */
slScene('rations', [10, 20], () => slDay(8, 18), [['pic', 'Lena', 'a ration pack'], ['tx', 'Lena', "there's an army supply truck in the ditch by the checkpoint. the farmer on these ration packs is the same one that's on our cans"], ['tx', 'Lena', 'there was a dead officer in the cab with a case full of papers. one of them is a contract'], ['tx', 'Amy', 'Lena, look at the date on it. That contract is eleven years old.'], ['tx', 'Lena', 'eleven YEARS??'], ['tx', 'Lena', "so the army was eating this stuff before any of us were. and now they've got us fenced in"], ['tx', 'Marcus', 'Bring all of those papers home.']],
  { key: ['Lena'], end: () => { if (fileAdd('deals', 0)) say("In Files: The army's contract."); } });
slScene('pit', [10, 20], () => !!slDone('rations') && slDay(8, 16), [['say', 'Marcus', "We're forty cans short in the store again. That's the third time."], ['say', 'Ben', "I found small boot prints going out to the old fence. Somebody's been digging there."], ['say', 'Amy', "That was me. I've been burying the cans with the red stamp, because those are the strongest."], ['say', 'Marcus', 'The strongest what? How would you know that?'], ['say', 'Amy', "Because I used to work at Helix. I helped make what's in them."],
  ['say', 'Lena', 'and you just sat there and watched us eat it?'], ['say', 'Amy', 'There was nothing else to eat. I buried the worst ones and gave you the rest.'], ['say', 'Marcus', "We've lived with you for a year, Amy. You never said a word."], ['say', 'Amy', 'At the camp they nearly beat a man to death because he had a Sunnyside badge. I was scared.'],
  ['say', 'Amy', "It's called Freshlock. It builds up in your body, and it doesn't hurt you while you're alive. But once there's enough of it in you, you get up again after you die. It doesn't matter what you die of."],
  ['say', 'Amy', "We've all had a year of it. What matters is how much you ate before that."], ['say', 'Ben', 'Hardly any. My family grew our own food.'], ['say', 'Lena', 'some. mostly when my mom was working late'], ['say', 'Marcus', 'I had lunch in the company cafeteria every workday, for eleven years.'], ['say', 'Amy', '...Then you already have enough of it in you, Marcus.'], ['say', 'Marcus', 'Enough for what?'], ['say', 'Amy', "Enough that you'll get up again when you die. Unless we find something that clears it out of you."]],
  { key: ['Amy'], skip: (i) => (i >= 14 && !scWho('Marcus')), end: () => { S.sc.f0 = (S.fallen || []).length; } });
slScene('nobody', [10, 20], () => slDone('pit') === S.day && slDay(17, 22), [], { more: 1, end: () => { if (slFac('green')) facText('green', ["We saw the photo of that contract. We already knew it was the cans. We told some people in the first month, but they laughed at us. After that we kept quiet, and I'm not proud of it."]); if (slFac('foundry')) facText('foundry', ["I got the photo of your contract. That's one old piece of paper. Prove it."]); if (slFac('toll')) facText('toll', ['saw your photo about the cans. everybody dies of something']); } });
slScene('nobody2', [10, 20], () => slDone('nobody') === S.day && slDay(17, 23), [['say', 'Amy', "Nobody believes us. One old army contract isn't enough. We need papers from the company itself."]], { more: 1, key: ['Amy'] });
slScene('marcus', [10, 20], () => slDone('pit') && S.day > slDone('pit') && slDay(18, 23), [['say', 'Marcus', 'Ben, I need you to put a bar across my door tonight. On the outside.'], ['say', 'Ben', 'On the outside? Marcus...'], ['say', 'Marcus', 'Yes, on the outside. Please.'], ['say', 'Marcus', "Lena, if I die in my sleep, I'll get up again. If that happens, I need you to put me down."], ['say', 'Marcus', "It has to be you. Don't let Ben do it. He'd never get over it."], ['say', 'Lena', "don't talk like that"], ['say', 'Lena', '...ok. i promise']], { more: 1, key: ['Marcus', 'Lena', 'Ben'] });
const SL_STORE = "so what do we do with all these cans? do we keep selling them, now that we know what's in them? it's your call";
slScene('store', [10, 20], () => slDone('marcus') && S.day > slDone('marcus') && S.tins != null && slDay(7, 14), [['say', 'Lena', SL_STORE]], { end: () => slAsk('store') });
/* Keep selling: every trader who comes takes up to ten cans at one and a half scrap each, as long as two days of food are left (slSell, from traderArrive). Bury: the
   cans the town holds are gone. Found food is cans from here on (slFound, from addLoot): before, nothing ever added a can, so by level 10 there were none to sell. */
const SL_CANS = 10, SL_CAN_PAY = 1.5;
const slCans = () => (S.eat === 'none' ? Math.floor(S.tinStore || 0) : tinsNow());
SL_ASK.store = () => { const n = slCans(); return { who: hvBy('Lena'), lines: [[hvBy('Lena'), hvVox('Lena', hvBy('Lena'), SL_STORE)]], opts: [
  { id: 'sell', label: 'Keep selling', gain: `+${SL_CANS * SL_CAN_PAY} ⚙️ scrap for ${SL_CANS} cans · Each trader buys up to 10`, fn: () => { facAdd('green', -12); } },
  { id: 'bury', label: 'Bury them', lose: `${n ? `−${n} 🥫 can${n === 1 ? '' : 's'} of food · ` : ''}You can never sell cans`, fn: () => { facAdd('green', 14); if (S.eat === 'none') S.tinStore = 0; else { S.food = Math.max(0, S.food - tinsNow()); S.tins = 0; S.fPrev = S.food; } S.sc.dug = S.day; } }] }; };
function slSell() { if (chose('store') !== 'sell' || S.tins == null) return 0; const spare = S.eat === 'none' ? 1e9 : Math.max(0, Math.floor((S.food || 0) - 2 * rationNeed().f)), n = Math.min(SL_CANS, slCans(), spare), g = Math.round(n * SL_CAN_PAY); if (n < 1) return 0;
  if (S.eat === 'none') S.tinStore -= n; else { S.tins -= n; S.food -= n; S.fPrev = S.food; } S.mat += g; flow('mat', 'Cans sold', g); say(`The trader took ${n} can${n === 1 ? '' : 's'} for ${g} scrap.`); return n; }
function slFound(n) { if (S.tins == null || !(n > 0)) return; if (S.eat === 'none') { S.food -= n; S.tinStore = (S.tinStore || 0) + n; } else { S.food -= n; tinsNow(); S.food += n; S.tins += n; } S.fPrev = S.food; }   /* food brought home from a trip or a crate is in cans */
/* ---- levels 10 to 14: the first death after the pit ---- */
const SL_TELL = 'Everyone here has eaten the same cans as me. Do we tell them what it does?';
slScene('tell', [10, 14], () => slDone('pit') && (S.fallen || []).length > (S.sc.f0 || 0) && S.fallen[S.fallen.length - 1].day >= S.day - 2 && slDay(7, 20), [['say', 'Ben', "Almost everyone who died this year got back up, and we had to put them down. I never once asked why."], ['say', 'Marcus', SL_TELL]], { more: 1, end: () => slAsk('tell') });
function slLeavers() { const f = new Set(Object.keys(HV_CAST)), par = new Set((S.kids || []).flatMap((k) => k.parents || [])); if (S.sv.length <= 10) return []; return S.sv.filter((q) => q.hp > 0 && !f.has(q.name.split(' ')[0]) && !q.partner && !q.immune && !q.denny && !par.has(q.id) && !par.has(q.name) && !['down', 'hospital', 'away', 'errand'].includes(q.mode)).sort((a, b) => (a.sat || 0) - (b.sat || 0)).slice(0, 2); }
SL_ASK.tell = () => { const n = slLeavers().length; return { who: hvBy('Marcus'), lines: [[hvBy('Marcus'), SL_TELL]], opts: [
  { id: 'tell', label: 'Tell them', gain: 'Dead bodies are handled at once', lose: n ? (n === 1 ? 'One person leaves' : 'Two people leave') : '', fn: slTold },
  { id: 'keep', label: 'Keep it among the four', gain: 'Nobody leaves', lose: 'A dead body can get up', fn: () => { S.sc.keep = S.day; } }] }; };
function slTold() { const go = slLeavers(); for (const q of go) { S.sv = S.sv.filter((v) => v !== q); if (q.post) releasePost(q.post); for (const b of world.buildings) if (b.staff === q) b.staff = null; for (const sl of SLOTS) { const id = q.eq && q.eq[sl]; if (id && id !== 'pipe') stashAdd(id); } if (q.pet) { (S.pets = S.pets || []).push(q.pet); q.pet = null; } S.left = (S.left || 0) + 1; goneAdd(q); logEvent(`${q.name} left the Haven after hearing about the cans.`, 'important'); }
  for (const q of S.sv) { q.sat = Math.max(0, (q.sat || 0) - 8); moodAdd(q, -8, 'heard what is in the cans'); } if (go.length) news('town', `${go.map((q) => q.name).join(' and ')} left`, 'They heard what is in the cans.'); }
/* ---- level 11: the Hollow's first night: once their shepherd is out there with his horde (20i-hollow-night.js); not a word before he comes (31 Dec, Sik Fai: "no warning at all") ---- */
slScene('farmer', [11, 20], () => slFac0('hollow') && hwOn() && !!hwLead(), [['say', 'Ben', "There's a man out there, and he's walking with the zombies!"], ['say', 'Lena', "they're not even touching him"], ['say', 'Shepherd', "Evening! There's plenty for everyone. Come down and eat with us."], ['say', 'Marcus', 'Is that... the farmer from the label on the cans?'], ['say', 'Amy', "It is. He's eaten so much of it that they think he's one of them."]], { more: 1 });
function slFac0(k) { const F = (S.fac || {})[k]; return !!(F && F.met && facOk(k)); }
/* ---- level 12: Ben's loft ---- */
const SL_LOFT = "It's my uncle's seed, so I can't decide this on my own. What do you think we should do with those beds?", SL_LOFT_DAYS = 7;
slScene('loft', [12, 20], () => slDay(8, 17), [['say', 'Ben', 'Remember the bags of seed I found in the loft? I planted two beds with them on our second day here.'], ['say', 'Ben', "They're the two beds the crows wouldn't touch."], ['say', 'Ben', 'I picked a bean from them a month ago and left it on the windowsill. It still looks like I picked it today.'], ['say', 'Ben', 'This contract was up there too. My uncle was growing for Sunnyside. He wrote that note on it the week it all started.'], ['say', 'Ben', SL_LOFT]], { key: ['Ben'], said: (i) => { if (i === 3 && fileAdd('deals', 1)) say("In Files: The growing contract."); }, end: () => slAsk('loft') });
const slSeed = () => 30 + 5 * (S.lvl || 1);
SL_ASK.loft = () => ({ who: hvBy('Ben'), lines: [["Ben", "They're the two beds the crows wouldn't touch."], ['Ben', SL_LOFT]], opts: [
  { id: 'pull', label: 'Pull them up', gain: 'Clean food', lose: 'People eat more for a week', later: 'A week of low mood', fn: () => { facAdd('green', 14); S.sc.loft = S.day + SL_LOFT_DAYS; } },
  { id: 'sell', label: 'Sell them', gain: `+${slSeed()} ⚙️ scrap`, lose: 'Marcus works slower for a week', fn: () => { const n = slSeed(); S.mat += n; flow('mat', 'Seed sold', n); facAdd('green', -12); S.sc.slow = S.day + SL_LOFT_DAYS; } }] });
const slHungry = () => (S.sc && S.sc.loft > S.day ? 1.2 : 1);   /* the week after the beds were pulled up: everyone eats a fifth more (tinHunger) */
const slSlow = (q) => (S.sc && S.sc.slow > S.day && q && q.name.split(' ')[0] === 'Marcus' ? .75 : 1);   /* prodMult */
slScene('loft2', [12, 20], () => chose('loft') === 'pull' && slDone('loft') === S.day && slDay(17, 23), [['say', 'Ben', "I dug both beds up today. I'm hungry already, but I feel better about it."]], { more: 1, key: ['Ben'] });
/* ---- level 13: June's barrel. The cure itself (the Brewery) is a later step; from here Marcus has his jar a day while there are jars ---- */
slScene('barrel', [13, 20], () => slFac('green') && slDone('pit') && slDay(9, 17) && !fwHold(), () => [...fwBarrel(), ['say', 'June', "This pickle barrel is a hundred years old, and my family has kept it going the whole time. My gran's rule is to never eat anything that can't go bad."], ['say', 'Amy', "It's alive! There are bacteria in here, and they're eating the Freshlock."], ['say', 'Amy', "When a zombie bites you, a lot of Freshlock gets into your blood at once. That's what the fever is. The pickles eat it before it can do any harm."], ['say', 'Amy', 'Marcus, I want you to eat a jar a day, starting today.'], ['say', 'Marcus', 'A whole jar? For how long?'], ['say', 'Amy', "Months, maybe. I don't know yet. Please just eat them."], ['say', 'Ben', 'Would it work on people who have already turned?'], ['say', 'June', "Not like this, no. You'd need something much stronger."]],
  { key: ['Amy'], skip: (j) => { const i = j - fwBarrel().length; return (i >= 3 && i <= 5 && !scWho('Marcus')) || (i === 7 && !scWho('Ben')); }, end: () => { const q = scWho('Marcus'); if (q && S.fl && (S.pickles || 0) >= 1) q.jar = true; } });
/* ---- levels 14 to 18 ---- */
const SL_THIEF = "Six people climbed over the east wall last night. They went straight for our papers and didn't touch the food.";
slScene('breakin', [14, 20], () => slDone('rations') && slDay(6, 10), [['say', 'Ben', SL_THIEF], ['say', 'Lena', 'one of them dropped his phone']], { end: () => slAsk('phone') });
SL_ASK.phone = () => ({ who: 'Penhallow', sub: "A message on the thief's phone", title: '📱 HIS PHONE', lines: [['Penhallow', 'Papers and films only. Nobody is to be hurt if it can be avoided. We are not that kind of company ☀️']], opts: [{ label: 'OK' }] });
/* Sunnyside from the road: Marcus (and one more) really walk out to look; their call comes from there, and they are home by the evening */
ERRANDS.trail = nemErrand();   /* 10m-comes-back.js */
ERRANDS.sunny = { out: 'edge', hours: 4, why: 'Looking at Sunnyside from the road', done() {} };
slScene('sunny', [16, 20], () => slDay(8, 12) && S.day !== S.nextBoss && !(S.errands || []).length && !S.trip && !!slLook(), [], { end: () => { const q = slLook(); if (q) { startErrand('sunny', [q]); S.sc.road = 1; } } });
function slLook() { const q = scWho(hvBy('Marcus')); return q && errandOk(q) && S.sv.filter((x) => x.hp > 0).length > 3 ? q : null; }
function slRoad() { if (!S.sc.road || S.calls && S.calls.V4) return; if (cardOpen() || lockOn()) return; if ((S.errands || []).some((e) => e.kind === 'sunny' && e.phase === 'away') && liveCall('V4')) delete S.sc.road; else if (!(S.errands || []).some((e) => e.kind === 'sunny')) { delete S.sc.road; hvLog('call', 'V4|missed'); } }
const slWon = (k) => ((S.shCleared || {})[k] || 0) > 0;
slScene('proof2', [15, 20], () => slWon('lab7') && slDay(6, 23), [['tx', 'Amy', "I found the memo where Helix says nobody tested the cans past eight years. My name is on it, right next to Dr. Voss's."], ['tx', 'Lena', 'Amy? are you ok?'], ['tx', 'Amy', "Not really. I'll tell you about it later."]], { more: 1, key: ['Amy'] });
slScene('proof3', [15, 20], () => slWon('records') && slDay(6, 23), [['tx', 'Lena', "got their files. there's a rule in here that says 'do not say zombie. say product issue.' unreal"], ['tx', 'Lena', 'and they never stopped making it, because cans are worth more than money now. they even sell them outside the valley under a different name'], ['tx', 'Marcus', 'Take photos of every page.']], { more: 1, key: ['Lena'] });
/* ---- quiet mornings: one a level, 08:00 to 10:00, on a morning with no other scene and never on a boss day. Last in the list, so a scene comes first ---- */
const slQuiet = (n, L, o = {}) => slScene('q' + n, [n, n], () => slDay(8, 10) && S.day !== S.nextBoss && (!o.ok || o.ok()), L, { key: [(typeof L === 'function' ? L() : L)[0][1]], ...o });
slQuiet(6, [['say', 'Amy', 'Please wash your hands before breakfast, everyone. You too, Lena.'], ['say', 'Lena', 'yes mom'], ['say', 'Amy', "I'm not your mom. But yes, wash them."]]);
slQuiet(7, [['tx', 'Lena', 'i just saw a deer trying to eat the lid of a can'], ['tx', 'Ben', 'Oh no. Is it okay?'], ['tx', 'Lena', "the deer's fine. the lid isn't"]]);
slQuiet(8, [['say', 'Ben', "Our first real tomatoes 🍅 And they didn't come out of a can!"], ['say', 'Lena', 'Ben i need one right now'], ['say', 'Amy', 'Wash it first, please.']]);
slQuiet(10, [['say', 'Marcus', "I didn't think we'd last a week out here. Look at this place now."], ['say', 'Lena', 'aww Marcus is getting sentimental'], ['say', 'Marcus', "Don't get used to it."]]);
slQuiet(11, [['say', 'Lena', "the fog's back. i hate the fog"], ['say', 'Marcus', 'Then stay close to the wall today.']]);
slQuiet(12, [['say', 'Marcus', 'The pickup is running again. Mostly.'], ['say', 'Lena', "so that's a no"], ['say', 'Marcus', 'I said mostly.']], { ok: () => !!vehOf('pickup') });
slQuiet(13, () => [['say', 'Amy', `We only have ${((n) => n + (n === 1 ? ' jar' : ' jars'))(Math.floor((typeof S === 'object' && S.pickles) || 41))} of pickles left. Ben, please stop eating them.`], ['say', 'Ben', "It's medicine, Amy!"]], { ok: () => (S.pickles || 0) >= 1 });
slQuiet(15, [['say', 'Ben', 'I planted an apple tree this morning. One day somebody here will pick an apple from it.'], ['say', 'Lena', "doesn't that take like 5 years"], ['say', 'Ben', "Then I guess we're staying for 5 years."]]);
slQuiet(16, [['tx', 'Lena', "the farmer on Sunnyside's billboard is still smiling at us"], ['tx', 'Marcus', "Don't wave back."]], { ok: () => !!(S.calls || {}).V4 });
slQuiet(17, [['say', 'Amy', "I keep thinking about all the years I worked for them. I can't stop."], ['say', 'Marcus', 'Come and have breakfast with us, Amy.'], ['say', 'Ben', "You can sit next to me. I'll tell you all about my tomatoes."]]);
slQuiet(19, [['say', 'Marcus', "We're almost there. Everyone should get some rest tonight."], ['say', 'Ben', "Good idea. I'll make us all some tea."]], { end: () => hvReact(hv().msgs[hv().msgs.length - 1], 'Amy', '👍') });
/* ---- the town's road: dirt, then gravel, then concrete (S.roadLv, drawn by js/render3d.js). Owner, 25 Dec: "people should offer it slowly" and "Yes, build all
   three roads". Once the town has a road and has grown, one of the four offers it. "Not now" costs nothing and it comes up again some days later. It is laid
   overnight (S.roadTo) over every road at once; a tile laid later gets the same road for the same scrap. Check: tools/qa/road_check.js ---- */
const ROAD_UP = { 2: { lvl: 8, by: 'Marcus', t: 'Every time it rains, our roads turn to mud. Should we put some gravel down?', cost: (n) => ({ stone: Math.min(40, 6 + Math.ceil(n / 4)) }) },
  3: { lvl: 14, by: 'Marcus', t: 'The gravel has held up well, and now we have enough stone for concrete. Should we pour it?', cost: (n) => ({ stone: Math.min(60, 12 + Math.ceil(n / 3)), mat: Math.min(30, 6 + Math.ceil(n / 6)) }) } }, ROAD_MIN = 8, ROAD_WAIT = 6;
const roadNext = () => ROAD_UP[(S.roadLv || 1) + 1] || null, roadPrice = () => roadNext().cost(world.roads.size);
for (const k of [2, 3]) SL_ASK['road' + k] = () => { const U = ROAD_UP[k], c = U.cost(world.roads.size); return { who: hvBy(U.by), lines: [[hvBy(U.by), U.t]], opts: [
  { label: phoneOn() ? 'Go ahead' : `Go ahead (${costShort(c).trim()})`, lose: '−' + costShort(c).trim(), fn: () => { S.roadAt = S.day; if ((S.roadLv || 1) + 1 !== k || S.roadTo) return; if (!canPay(c)) { S.roadNo = k; say('Not enough for the road yet.'); return; } payCost(c); for (const [r, v] of Object.entries(c)) flow(r, 'Road', -v); S.roadTo = { lv: k, day: S.day + 1 }; } },
  { label: 'Not now', fn: () => { S.roadAt = S.day; S.roadNo = k; } }] }; };
const roadOpen = () => !!S.roadNo && !S.roadTo && !!roadNext() && world.roads.size > 0 && S.roadNo === (S.roadLv || 1) + 1;   /* offered, and the answer was Not now */
function roadHour() {
  if (S.roadTo) { if (S.day > S.roadTo.day || S.day === S.roadTo.day && S.hour >= 6) { S.roadLv = S.roadTo.lv; S.roadAt = S.day; delete S.roadTo; saveGame(); } return; }
  const C = scStore(), U = roadNext(), mine = /^road/.test(C.ask || '');
  if (mine) { if (!eventQueue.some((e) => e.ask === 'sl_' + C.ask) && !(modalOpen && curEv && curEv.ask === 'sl_' + C.ask)) delete C.ask; return; }   /* the game was closed over the open card: it is offered again on another day, by the same rules */
  if (fightNear() || !U || (S.lvl || 1) < U.lvl || world.roads.size < ROAD_MIN || C.ask || C.cur || C.sd === S.day || S.finale || S.day === S.nextBoss || !slDay(9, 18) || (S.roadAt && S.day < S.roadAt + ROAD_WAIT) || cardOpen() || sel || !canPay(roadPrice())) return;
  C.sd = S.day; slAsk('road' + ((S.roadLv || 1) + 1));
}
/* each hour, before scHour: the open question again after a load, the bodies once the town knows, the morning after, the week after the loft */
function slHour() {
  const C = scStore(); slRoad(); c6Hour(); fhHour();
  if (C.ask && !eventQueue.some((e) => e.ask === 'sl_' + C.ask) && !(modalOpen && curEv && curEv.ask === 'sl_' + C.ask)) { if (C.ask === 'inspect') slInspect(); else if (SL_ASK[C.ask]) slAsk(C.ask); else delete C.ask; }
  if (chose('tell') === 'tell' && S.sv.some((x) => x.hp > 0 && !['down', 'hospital', 'away'].includes(x.mode))) for (const b of (S.bodies || []).slice()) if (!b.by) bodySee(b.id);
  if (S.hour === 8 && C.dug && S.day > C.dug) { delete C.dug; if (slFac('green')) facText('green', ["I heard you buried all your cans. That can't have been easy. Gran says you should all come over for dinner 🌿"]); }
  if (S.hour === 19 && C.keep && S.day > C.keep) { delete C.keep; const q = pickSv((x) => !HV_CAST[x.name.split(' ')[0]]), t = 'What were you four whispering about last night?'; if (q) { bark(q, null, {}, { line: t, pri: 3, f: 400 }); hvLog(q.name.split(' ')[0], t); } }
  if (S.hour === 9 && C.loft > S.day) for (const q of S.sv) { q.sat = Math.max(0, (q.sat || 0) - 2); moodAdd(q, -2, 'the week without the two beds'); }
}
