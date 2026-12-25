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
  SCENES[id] = { lv, sl: 1, key: o.key || [],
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
const SL_EAT = "It's your town. How do we eat?";
slScene('fresh', [6, 9], () => S.tins != null && slDay(8, 17), [['say', 'Lena', "ok i'll say it. what if it's the cans"], ['say', 'Marcus', "It's a guess. I'm not burying a year of food on a guess."], ['say', 'Amy', 'Then eat from the garden first, and open cans only when it runs short. It costs us nothing.'], ['say', 'Ben', SL_EAT]], { end: () => slAsk('eat') });
SL_ASK.eat = () => ({ who: hvBy('Ben'), lines: [[hvBy('Ben'), SL_EAT]], opts: [
  { id: 'tins', label: 'Canned first', gain: 'Saves the garden food', lose: 'People get hungrier and eat more', fn: () => setEat('tins') },
  { id: 'fresh', label: 'Fresh first', gain: 'Garden food first · Cans when it runs out', fn: () => setEat('fresh') },
  { id: 'none', label: 'No canned food', gain: 'Only fresh food', lose: 'All cans are put away', fn: () => setEat('none') }] });
/* ---- level 7: the inspection. Okafor at the gate, in the army's own thread; then Lena ---- */
slScene('inspect', [7, 10], () => slFac('quar') && slDay(9, 17), [], { end: () => slInspect() });
function slInspect() { S.sc.ask = 'inspect'; if (fightNear()) return; showEventPopup({ ask: 'sl_inspect', thread: 'quar', ctx: 'Quarantine Command at the gate.', msgs: ['Major Okafor, Quarantine Command. Routine check. Line up, sleeves up.'], title: '🪖 QUARANTINE COMMAND', text: '"Major Okafor, Quarantine Command. Routine check. Line up, sleeves up."',
  buttons: [{ label: 'And if we say no?', fn: () => { delete S.sc.ask; hvBurst([{ w: 'pic', t: hvBy('Lena') + '|' + SL_FORM }, ['Lena', 'why does the army care how many cans we eat']], { notif: true }); saveGame(); }, ans: ['Then I write that down too.', '📷 Bites: __ · Cans per person, per week: __', 'Fill it in by Friday. Every settlement gets one.', 'And nobody crosses the wire. The valley is closed.'] }] }); }
const SL_FORM = 'a form'; Object.assign(PIC_ART, { [SL_FORM]: 'form', 'the bottom of a can': 'tin_date', 'a steel drum': 'drum', 'a ration pack': 'ration_pack' });
/* ---- level 8 ---- */
slScene('packed', [8, 9], () => slFac('foundry') && slDay(9, 18), [['pic', 'Ben', 'the bottom of a can'], ['tx', 'Ben', 'Marcus. Look at the date.'], ['tx', 'Marcus', "That's a misprint."], ['tx', 'Ben', "It's on every can in the crate"], ['tx', 'Marcus', 'Keep looking, then.'], ['pic', 'Ben', 'a steel drum'], ['tx', 'Ben', "There's a line running out back. I can hear it."]],
  { key: ['Ben'], end: () => facText('foundry', ["Your farmer's nosy. Yes, we can them. People are hungry. You're welcome."]) });
slScene('crows', [8, 11], () => slDay(7, 12), [['say', 'Ben', 'Crows went through every bed last night. Every one but these two.'], ['say', 'Lena', "maybe they're full"], ['say', 'Ben', 'Fussy birds.']], { key: ['Ben'] });
/* ---- level 10: what is in the cans. One a day: the ration pack, the pit (and that evening the answers), Marcus moves out, the store ---- */
slScene('rations', [10, 20], () => slDay(8, 18), [['pic', 'Lena', 'a ration pack'], ['tx', 'Lena', 'army supply truck in the ditch at the checkpoint. same farmer on the pack as on our cans'], ['tx', 'Lena', 'dead quartermaster had a document case'], ['tx', 'Amy', 'That contract is dated eleven years ago.'], ['tx', 'Lena', 'eleven YEARS??'], ['tx', 'Lena', "so the army ate it before anybody. and now the army's got us fenced in"], ['tx', 'Marcus', 'Bring it home. All of it.']],
  { key: ['Lena'], end: () => { if (fileAdd('deals', 0)) say("In Files: The army's contract."); } });
slScene('pit', [10, 20], () => !!slDone('rations') && slDay(8, 16), [['say', 'Marcus', "We're forty cans short in the store. Third time."], ['say', 'Ben', 'Tracks go out to the old fence. Small boots.'], ['say', 'Amy', "The ones with the red stamp are the strongest. I've been burying them."], ['say', 'Marcus', 'How would you know that?'], ['say', 'Amy', "Because I worked at Helix. I helped make what's in them."],
  ['say', 'Lena', 'you watched us eat it.'], ['say', 'Amy', 'There was nothing else to eat. I buried the worst and gave you the rest.'], ['say', 'Marcus', 'A year. You said nothing for a year.'], ['say', 'Amy', 'At the camp they beat a man half to death for a Sunnyside badge. I wanted to live.'],
  ['say', 'Amy', "It's called Freshlock. It builds up in you. It doesn't hurt you while you're alive. It's what you become after. Past a certain amount, when you die, of anything, you get up."],
  ['say', 'Amy', 'I need to know how much each of you ate. Before all this.'], ['say', 'Ben', 'Hardly any. We grew our own.'], ['say', 'Lena', 'some. when mum was working'], ['say', 'Marcus', 'Canteen lunch. Every working day. Eleven years.'], ['say', 'Amy', "...Then you're past it, Marcus."], ['say', 'Marcus', 'Meaning what.'], ['say', 'Amy', 'Meaning when you die, you get up. Unless we find something that clears it.']],
  { key: ['Amy'], skip: (i) => (i >= 14 && !scWho('Marcus')), end: () => { S.sc.f0 = (S.fallen || []).length; } });
slScene('nobody', [10, 20], () => slDone('pit') === S.day && slDay(17, 22), [], { more: 1, end: () => { if (slFac('green')) facText('green', ['We know, hon. We tried telling people the first month. They laughed. Then they stopped answering.']); if (slFac('foundry')) facText('foundry', ['Prove it.']); if (slFac('toll')) facText('toll', ['everybody dies of something']); } });
slScene('nobody2', [10, 20], () => slDone('nobody') === S.day && slDay(17, 23), [['say', 'Amy', "One old army contract won't do it. They won't take our word either. We need the company's own paper."]], { more: 1, key: ['Amy'] });
slScene('marcus', [10, 20], () => slDone('pit') && S.day > slDone('pit') && slDay(18, 23), [['say', 'Marcus', 'Ben. Put a bar across this frame. On the outside.'], ['say', 'Ben', 'Marcus...'], ['say', 'Marcus', 'On the outside, Ben.'], ['say', 'Marcus', 'If I die in my sleep, I get up. If that happens, you put me down.'], ['say', 'Marcus', "You. Not Ben. Don't let it be Ben. He'd never get over it."], ['say', 'Lena', 'ok.'], ['say', 'Lena', 'ok, marcus.']], { more: 1, key: ['Marcus', 'Lena', 'Ben'] });
const SL_STORE = 'so do we sell them? like rook does? your call.';
slScene('store', [10, 20], () => slDone('marcus') && S.day > slDone('marcus') && S.tins != null && slDay(7, 14), [['say', 'Lena', SL_STORE]], { end: () => slAsk('store') });
/* Keep selling: every trader who comes takes up to ten cans at one and a half scrap each, as long as two days of food are left (slSell, from traderArrive). Bury: the
   cans the town holds are gone. Found food is cans from here on (slFound, from addLoot): before, nothing ever added a can, so by level 10 there were none to sell. */
const SL_CANS = 10, SL_CAN_PAY = 1.5;
const slCans = () => (S.eat === 'none' ? Math.floor(S.tinStore || 0) : tinsNow());
SL_ASK.store = () => { const n = slCans(); return { who: hvBy('Lena'), lines: [[hvBy('Lena'), SL_STORE]], opts: [
  { id: 'sell', label: 'Keep selling', gain: `+${SL_CANS * SL_CAN_PAY} ⚙️ scrap for ${SL_CANS} cans · Each trader buys up to 10`, fn: () => { facAdd('green', -12); } },
  { id: 'bury', label: 'Bury them', lose: `${n ? `−${n} 🥫 can${n === 1 ? '' : 's'} of food · ` : ''}You can never sell cans`, fn: () => { facAdd('green', 14); if (S.eat === 'none') S.tinStore = 0; else { S.food = Math.max(0, S.food - tinsNow()); S.tins = 0; S.fPrev = S.food; } S.sc.dug = S.day; } }] }; };
function slSell() { if (chose('store') !== 'sell' || S.tins == null) return 0; const spare = S.eat === 'none' ? 1e9 : Math.max(0, Math.floor((S.food || 0) - 2 * rationNeed().f)), n = Math.min(SL_CANS, slCans(), spare), g = Math.round(n * SL_CAN_PAY); if (n < 1) return 0;
  if (S.eat === 'none') S.tinStore -= n; else { S.tins -= n; S.food -= n; S.fPrev = S.food; } S.mat += g; flow('mat', 'Cans sold', g); say(`The trader took ${n} can${n === 1 ? '' : 's'} for ${g} scrap.`); return n; }
function slFound(n) { if (S.tins == null || !(n > 0)) return; if (S.eat === 'none') { S.food -= n; S.tinStore = (S.tinStore || 0) + n; } else { S.food -= n; tinsNow(); S.food += n; S.tins += n; } S.fPrev = S.food; }   /* food brought home from a trip or a crate is in cans */
/* ---- levels 10 to 14: the first death after the pit ---- */
const SL_TELL = 'Everyone here ate what I ate. Do we tell them?';
slScene('tell', [10, 14], () => slDone('pit') && (S.fallen || []).length > (S.sc.f0 || 0) && S.fallen[S.fallen.length - 1].day >= S.day - 2 && slDay(7, 20), [['say', 'Ben', "A year I've done this and never once asked why."], ['say', 'Marcus', SL_TELL]], { more: 1, end: () => slAsk('tell') });
function slLeavers() { const f = new Set(Object.keys(HV_CAST)), par = new Set((S.kids || []).flatMap((k) => k.parents || [])); if (S.sv.length <= 10) return []; return S.sv.filter((q) => q.hp > 0 && !f.has(q.name.split(' ')[0]) && !q.partner && !q.immune && !q.denny && !par.has(q.id) && !par.has(q.name) && !['down', 'hospital', 'away', 'errand'].includes(q.mode)).sort((a, b) => (a.sat || 0) - (b.sat || 0)).slice(0, 2); }
SL_ASK.tell = () => { const n = slLeavers().length; return { who: hvBy('Marcus'), lines: [[hvBy('Marcus'), SL_TELL]], opts: [
  { id: 'tell', label: 'Tell them', gain: 'Dead bodies are handled at once', lose: n ? (n === 1 ? 'One person leaves' : 'Two people leave') : '', fn: slTold },
  { id: 'keep', label: 'Keep it among the four', gain: 'Nobody leaves', lose: 'A dead body can get up', fn: () => { S.sc.keep = S.day; } }] }; };
function slTold() { const go = slLeavers(); for (const q of go) { S.sv = S.sv.filter((v) => v !== q); if (q.post) releasePost(q.post); for (const b of world.buildings) if (b.staff === q) b.staff = null; for (const sl of SLOTS) { const id = q.eq && q.eq[sl]; if (id && id !== 'pipe') stashAdd(id); } if (q.pet) { (S.pets = S.pets || []).push(q.pet); q.pet = null; } S.left = (S.left || 0) + 1; goneAdd(q); logEvent(`${q.name} left the Haven after hearing about the cans.`, 'important'); }
  for (const q of S.sv) { q.sat = Math.max(0, (q.sat || 0) - 8); moodAdd(q, -8, 'heard what is in the cans'); } if (go.length) news('town', `${go.map((q) => q.name).join(' and ')} left`, 'They heard what is in the cans.'); }
/* ---- level 11: the Hollow's first night: only on a day their shepherd is coming with the horde at 21:00 ---- */
slScene('farmer', [11, 20], () => slFac0('hollow') && fac('hollow').nightAt === S.day && slDay(19, 21), [['say', 'Ben', "There's a man out there. Walking with them."], ['say', 'Lena', "they're not touching him"], ['say', 'Shepherd', "Evening! There's plenty for everyone. Come down and eat with us."], ['say', 'Marcus', 'Is that... the farmer off the label?'], ['say', 'Amy', "He's eaten so much of it they take him for one of theirs."]], { more: 1 });
function slFac0(k) { const F = (S.fac || {})[k]; return !!(F && F.met && facOk(k)); }
/* ---- level 12: Ben's loft ---- */
const SL_LOFT = "It's my uncle's seed. I can't be the one to say. You say.", SL_LOFT_DAYS = 7;
slScene('loft', [12, 20], () => slDay(8, 17), [['say', 'Ben', 'These were in the loft. I planted two beds from them, the second day.'], ['say', 'Ben', "The two beds the crows wouldn't touch. It's these."], ['say', 'Ben', "This one's sat on the windowsill a month. Not a mark on it."], ['say', 'Ben', 'He wrote that the week it all started.'], ['say', 'Ben', SL_LOFT]], { key: ['Ben'], said: (i) => { if (i === 2 && fileAdd('deals', 1)) say("In Files: The growing contract."); }, end: () => slAsk('loft') });
const slSeed = () => 30 + 5 * (S.lvl || 1);
SL_ASK.loft = () => ({ who: hvBy('Ben'), lines: [["Ben", "The two beds the crows wouldn't touch. It's these."], ['Ben', SL_LOFT]], opts: [
  { id: 'pull', label: 'Pull them up', gain: 'Clean food', lose: 'People eat more for a week', later: 'A week of low mood', fn: () => { facAdd('green', 14); S.sc.loft = S.day + SL_LOFT_DAYS; } },
  { id: 'sell', label: 'Sell them', gain: `+${slSeed()} ⚙️ scrap`, lose: 'Marcus works slower for a week', fn: () => { const n = slSeed(); S.mat += n; flow('mat', 'Seed sold', n); facAdd('green', -12); S.sc.slow = S.day + SL_LOFT_DAYS; } }] });
const slHungry = () => (S.sc && S.sc.loft > S.day ? 1.2 : 1);   /* the week after the beds were pulled up: everyone eats a fifth more (tinHunger) */
const slSlow = (q) => (S.sc && S.sc.slow > S.day && q && q.name.split(' ')[0] === 'Marcus' ? .75 : 1);   /* prodMult */
slScene('loft2', [12, 20], () => chose('loft') === 'pull' && slDone('loft') === S.day && slDay(17, 23), [['say', 'Ben', 'Best empty field I ever dug.']], { more: 1, key: ['Ben'] });
/* ---- level 13: June's barrel. The cure itself (the Brewery) is a later step; from here Marcus has his jar a day while there are jars ---- */
slScene('barrel', [13, 20], () => slFac('green') && slDone('pit') && slDay(9, 17), [['say', 'June', "This barrel's a hundred years old. My family's kept it going the whole time. Gran's rule: never eat anything that can't spoil."], ['say', 'Amy', "It's alive. Bacteria. They're eating the Freshlock."], ['say', 'Amy', "A bite puts a dead mouth's worth of it into you at once. That's the fever. The pickles eat it before it takes hold."], ['say', 'Amy', 'Marcus. A jar a day. Starting now.'], ['say', 'Marcus', 'How long?'], ['say', 'Amy', "Months. I don't know. Eat."], ['say', 'Ben', 'Would it work on the ones already walking?'], ['say', 'June', "Not like this, hon. You'd need it far stronger."]],
  { key: ['Amy'], skip: (i) => (i >= 3 && i <= 5 && !scWho('Marcus')) || (i === 7 && !scWho('Ben')), end: () => { const q = scWho('Marcus'); if (q && S.fl && (S.pickles || 0) >= 1) q.jar = true; } });
/* ---- levels 14 to 18 ---- */
const SL_THIEF = "Six of them, over the east wall. They went straight for the papers. Never touched the food.";
slScene('breakin', [14, 20], () => slDone('rations') && slDay(6, 10), [['say', 'Ben', SL_THIEF], ['say', 'Lena', 'one dropped his phone']], { end: () => slAsk('phone') });
SL_ASK.phone = () => ({ who: 'Penhallow', sub: 'On his phone, to him', title: '📱 HIS PHONE', lines: [['Penhallow', 'Papers and films only. Nobody is to be hurt if it can be avoided. We are not that kind of company ☀️']], opts: [{ label: 'OK' }] });
/* Sunnyside from the road: Marcus (and one more) really walk out to look; their call comes from there, and they are home by the evening */
ERRANDS.trail = nemErrand();   /* 10m-comes-back.js */
ERRANDS.sunny = { out: 'edge', hours: 4, why: 'Looking at Sunnyside from the road', done() {} };
slScene('sunny', [16, 20], () => slDay(8, 12) && S.day !== S.nextBoss && !(S.errands || []).length && !S.trip && !!slLook(), [], { end: () => { const q = slLook(); if (q) { startErrand('sunny', [q]); S.sc.road = 1; } } });
function slLook() { const q = scWho(hvBy('Marcus')); return q && errandOk(q) && S.sv.filter((x) => x.hp > 0).length > 3 ? q : null; }
function slRoad() { if (!S.sc.road || S.calls && S.calls.V4) return; if (cardOpen() || lockOn()) return; if ((S.errands || []).some((e) => e.kind === 'sunny' && e.phase === 'away') && liveCall('V4')) delete S.sc.road; else if (!(S.errands || []).some((e) => e.kind === 'sunny')) { delete S.sc.road; hvLog('call', 'V4|missed'); } }
const slWon = (k) => ((S.shCleared || {})[k] || 0) > 0;
slScene('proof2', [15, 20], () => slWon('lab7') && slDay(6, 23), [['tx', 'Amy', "Got it. My name's on this. Good."], ['tx', 'Lena', 'amy?'], ['tx', 'Amy', 'Later.']], { more: 1, key: ['Amy'] });
slScene('proof3', [15, 20], () => slWon('records') && slDay(6, 23), [['tx', 'Lena', "got it. 'do not say zombie. say product issue.' unreal"], ['tx', 'Lena', "that's why they never stopped. cans are the only money left. and they sell them past the wire under a new name"], ['tx', 'Marcus', 'Photograph all of it.']], { more: 1, key: ['Lena'] });
/* ---- quiet mornings: one a level, 08:00 to 10:00, on a morning with no other scene and never on a boss day. Last in the list, so a scene comes first ---- */
const slQuiet = (n, L, o = {}) => slScene('q' + n, [n, n], () => slDay(8, 10) && S.day !== S.nextBoss && (!o.ok || o.ok()), L, { key: [(typeof L === 'function' ? L() : L)[0][1]], ...o });
slQuiet(6, [['say', 'Amy', 'Wash your hands. Not for them. For you.'], ['say', 'Lena', 'yes mum'], ['say', 'Amy', "I'm not your mother. Wash."]]);
slQuiet(7, [['tx', 'Lena', "saw a deer eating a can lid. we're not eating deer"], ['tx', 'Ben', 'Is it OK?'], ['tx', 'Lena', "the deer's fine. the lid's not"]]);
slQuiet(8, [['say', 'Ben', 'First real tomatoes 🍅 No labels on them.'], ['say', 'Lena', 'ben. send one'], ['say', 'Amy', 'Wash them first.']]);
slQuiet(10, [['say', 'Marcus', "Ten levels. I didn't think we'd see one."], ['say', 'Lena', 'marcus is being sentimental'], ['say', 'Marcus', "Don't get used to it."]]);
slQuiet(11, [['say', 'Lena', "the fog's back. i hate the fog"], ['say', 'Marcus', 'Stay in sight of the wall.']]);
slQuiet(12, [['say', 'Marcus', 'She runs. Mostly.'], ['say', 'Lena', 'which means no'], ['say', 'Marcus', 'Mostly.']], { ok: () => !!vehOf('pickup') });
slQuiet(13, () => [['say', 'Amy', `Pickle count: ${Math.floor((typeof S === 'object' && S.pickles) || 41)}. Ben, stop eating them.`], ['say', 'Ben', 'Medicinal.']], { ok: () => (S.pickles || 0) >= 1 });
slQuiet(15, [['say', 'Ben', 'Planted an apple tree. Someone here will eat from it.'], ['say', 'Lena', 'that takes like 5 years'], ['say', 'Ben', 'Then we stay 5 years.']]);
slQuiet(16, [['tx', 'Lena', "sunnyside's billboard is still smiling at us"], ['tx', 'Marcus', "Don't wave back."]], { ok: () => !!(S.calls || {}).V4 });
slQuiet(17, [['say', 'Amy', 'I keep counting the years in my head. Stop me.'], ['say', 'Marcus', 'Amy. Eat something.'], ['say', 'Ben', "Come sit. I'll talk about tomatoes."]]);
slQuiet(19, [['say', 'Marcus', 'Almost there. Rest tonight.'], ['say', 'Ben', "Kettle's on."]], { end: () => hvReact(hv().msgs[hv().msgs.length - 1], 'Amy', '👍') });
/* ---- the town's road: dirt, then gravel, then concrete (S.roadLv, drawn by js/render3d.js). Owner, 25 Dec: "people should offer it slowly" and "Yes, build all
   three roads". Once the town has a road and has grown, one of the four offers it. "Not now" costs nothing and it comes up again some days later. It is laid
   overnight (S.roadTo) over every road at once; a tile laid later gets the same road for the same scrap. Check: tools/qa/road_check.js ---- */
const ROAD_UP = { 2: { lvl: 8, by: 'Marcus', t: 'Every time it rains the road is mud. We could put gravel down.', cost: (n) => ({ stone: Math.min(40, 6 + Math.ceil(n / 4)) }) },
  3: { lvl: 14, by: 'Marcus', t: "The gravel's done well. There's enough stone now to pour concrete.", cost: (n) => ({ stone: Math.min(60, 12 + Math.ceil(n / 3)), mat: Math.min(30, 6 + Math.ceil(n / 6)) }) } }, ROAD_MIN = 8, ROAD_WAIT = 6;
const roadNext = () => ROAD_UP[(S.roadLv || 1) + 1] || null, roadPrice = () => roadNext().cost(world.roads.size);
for (const k of [2, 3]) SL_ASK['road' + k] = () => { const U = ROAD_UP[k], c = U.cost(world.roads.size); return { who: hvBy(U.by), lines: [[hvBy(U.by), U.t]], opts: [
  { label: phoneOn() ? 'Go ahead' : `Go ahead (${costShort(c).trim()})`, gain: 'Laid by morning', lose: '−' + costShort(c).trim(), fn: () => { S.roadAt = S.day; if ((S.roadLv || 1) + 1 !== k || S.roadTo) return; if (!canPay(c)) { S.roadNo = k; say('Not enough for the road yet.'); return; } payCost(c); for (const [r, v] of Object.entries(c)) flow(r, 'Road', -v); S.roadTo = { lv: k, day: S.day + 1 }; } },
  { label: 'Not now', fn: () => { S.roadAt = S.day; S.roadNo = k; } }] }; };
const roadOpen = () => !!S.roadNo && !S.roadTo && !!roadNext() && S.roadNo === (S.roadLv || 1) + 1;   /* offered, and the answer was Not now */
function roadHour() {
  if (S.roadTo) { if (S.day > S.roadTo.day || S.day === S.roadTo.day && S.hour >= 6) { S.roadLv = S.roadTo.lv; S.roadAt = S.day; delete S.roadTo; say(S.roadLv === 3 ? 'The concrete road is done.' : 'The gravel road is done.', true); saveGame(); } return; }
  const C = scStore(), U = roadNext(), mine = /^road/.test(C.ask || '');
  if (mine) { if (!eventQueue.some((e) => e.ask === 'sl_' + C.ask) && !(modalOpen && curEv && curEv.ask === 'sl_' + C.ask)) delete C.ask; return; }   /* the game was closed over the open card: it is offered again on another day, by the same rules */
  if (fightNear() || !U || (S.lvl || 1) < U.lvl || world.roads.size < ROAD_MIN || C.ask || C.cur || C.sd === S.day || S.finale || S.day === S.nextBoss || !slDay(9, 18) || (S.roadAt && S.day < S.roadAt + ROAD_WAIT) || cardOpen() || sel || !canPay(roadPrice())) return;
  C.sd = S.day; slAsk('road' + ((S.roadLv || 1) + 1));
}
/* each hour, before scHour: the open question again after a load, the bodies once the town knows, the morning after, the week after the loft */
function slHour() {
  const C = scStore(); slRoad();
  if (C.ask && !eventQueue.some((e) => e.ask === 'sl_' + C.ask) && !(modalOpen && curEv && curEv.ask === 'sl_' + C.ask)) { if (C.ask === 'inspect') slInspect(); else if (SL_ASK[C.ask]) slAsk(C.ask); else delete C.ask; }
  if (chose('tell') === 'tell' && S.sv.some((x) => x.hp > 0 && !['down', 'hospital', 'away'].includes(x.mode))) for (const b of (S.bodies || []).slice()) if (!b.by) bodySee(b.id);
  if (S.hour === 8 && C.dug && S.day > C.dug) { delete C.dug; if (slFac('green')) facText('green', ['Heard you dug a hole. Gran says come to supper.']); }
  if (S.hour === 19 && C.keep && S.day > C.keep) { delete C.keep; const q = pickSv((x) => !HV_CAST[x.name.split(' ')[0]]), t = 'What were you four whispering about last night?'; if (q) { bark(q, null, {}, { line: t, pri: 3, f: 400 }); hvLog(q.name.split(' ')[0], t); } }
  if (S.hour === 9 && C.loft > S.day) for (const q of S.sv) { q.sat = Math.max(0, (q.sat || 0) - 2); moodAdd(q, -2, 'the week without the two beds'); }
}
