/* ---------------- V2.19 guided goals (one system at a time, then random missions) + event log ---------------- */
let LES = null;   /* the lesson on now (17 Dec, see lesTick): { k: the ask, b: the thing to build, end: 1 on the last card } */
const GUIDE = [   /* tip: the short answer to How? on the Goals page (25 Dec, less text); hint: the long one, for the radio's More and the old look */
  { name: 'Grow Food', tip: 'Build → Garden Plot. A Farmer makes it grow more.', desc: 'Build a Garden Plot', hint: 'Build → Garden Plot. Every survivor eats a daily ration of food and water. A Farmer staffs it automatically (green dot) and makes it produce more.', done: () => bOf('farm').length + bOf('field').length > 0, parts: 3, ren: 4 },
  { name: 'A Second Barrel', tip: 'Build → Rain Barrel. Gardens drink water too.', get desc() { return bOf('barrel').length ? 'Build a second Rain Barrel' : 'Build a Rain Barrel'; },   /* 24 Dec: it asked for a second one in a town that had lost its first */ hint: 'Gardens drink water too, and every person drinks each day. One Rain Barrel will not keep up as the town grows. A second barrel (or a Rain Collector) keeps water ahead. Tap the water number to see where it goes.', done: () => world.buildings.filter((b) => DEFS[b.type] && ['water', 'pump'].includes(DEFS[b.type].fam)).length >= 2, parts: 2, ren: 3 },   /* 3D.619 (fresh-player check, 20 Dec, problem 5: barrel, garden, second garden and tent left all four players about 10 water a day short, and nothing said "build a second barrel") */
  { name: 'A Second Garden', tip: 'Build → Garden Plot. One does not feed a growing camp.', desc: 'Build a second Garden Plot', hint: 'One garden rarely feeds a growing camp. A second Garden Plot (and a Farmer to work it) keeps food ahead of new mouths. New gardens grow half as much again for the first 10 days.', done: () => bOf('farm').length + bOf('field').length >= 2, parts: 3, ren: 4 },   /* 3D.104 early food help; 3D.110 its renown was missing (turned Renown into NaN) */
  { name: 'A Place to Rest', tip: 'Build → Tent. Two beds each.', desc: 'Build a Tent', hint: 'Tired survivors sleep in Tents (2 beds each). Without a free bed they sleep rough and rest badly. Upgrade a Tent to a Cabin (after the Lodge) for more beds.', done: () => bOf('inn').length >= 1, parts: 3, ren: 4 },
  { name: 'Scrap Economy', tip: 'Build → Scrapyard. A Scavenger makes scrap there.', desc: 'Build a Scrapyard', hint: 'Every building costs a little upkeep in scrap each day (a building that can\'t be paid runs at half output). A Scrapyard staffed by a Scavenger makes scrap. Kills, missions and expeditions also bring scrap.', done: () => bOf('scrapyard').length > 0, parts: 4, ren: 5 },
  { name: 'Grow the Camp', get tip() { return S.rank >= (DEFS.hq2.rank || 1) ? 'Tap your Camp, then Upgrade. It needs wood and scrap.' : 'Level up first: tap Level below. Then upgrade your Camp.'; }, get desc() { return S.rank >= (DEFS.hq2.rank || 1) ? 'Upgrade the Camp to a Lodge' : `Upgrade the Camp at level ${lvlOfRank(DEFS.hq2.rank)}`; },   /* 3D.618 (fresh-player check): a mission that could not be done for days read as something to do now */ hint: 'Tap your Camp → Upgrade. It needs wood and scrap: idle survivors chop trees and salvage wrecks on their own, and builders carry everything over. The Lodge unlocks Timber buildings and more land.', done: () => hqTier() >= 2, parts: 4, ren: 6 },
  { name: 'Gear Up', tip: 'Build an Armory, or tap a person, then Gear.', desc: 'Armor for one person', hint: 'Build an Armory: survivors buy basic gear there on their own when you have spare scrap. Or tap a survivor → Gear to pick from the stash.', done: () => S.sv.some((q) => q.eq && q.eq.armor), parts: 4, ren: 5 },
  { name: 'Train Up', tip: 'Build one. People train there and get stronger.', desc: 'A Gym, Library or Lounge', hint: 'Survivors train in their free time: 100% training = +1 permanent stat. Strength helps fighters and farmers, Intelligence helps medics and research, Charisma helps happiness and trading.', done: () => ['gym', 'library', 'lounge', 'range', 'track', 'sparring'].some((t) => bOf(t).length), parts: 4, ren: 5 },
  { name: 'Research', tip: 'Build a Workbench, tap it and pick a project.', desc: 'Finish a research project', hint: 'Build a Workbench and tap it. An Engineer working there makes research points faster. Research unlocks gear recipes and town upgrades.', done: () => Object.keys(S.res || {}).length >= 1, parts: 5, ren: 6 },
  { name: 'Hold the Line', tip: 'Build → Wood Fence. Drag along the lines, then Confirm.', desc: 'Build 10 wall pieces', hint: 'Build → Wood Fence or Gate, then tap or drag along the lines around the town and press Confirm. Most zombies come from the north. A broken piece turns to rubble and is repaired automatically.', done: () => wallCount() >= 10, parts: 5, ren: 6 },
  { name: 'Go Out There', tip: 'Tap Explore, pick a place, then a squad.', desc: 'Send a squad out', hint: 'EXPEDITION → pick a place, a risk level and a squad. Trips run while you play and bring back supplies, scrap and sometimes gear or new survivors.', done: () => !!S.trip || (S.expCount || 0) > 0, parts: 5, ren: 6 },
  { name: 'More Land', tip: 'Land grows by itself as your Haven levels up.', desc: 'Get more land', hint: 'Every few Haven levels, the land grows by itself. More land to build on, and more zombies, from more directions.', done: () => (S.terr || 0) >= 1, parts: 6, ren: 8 },
];
const guideActive = () => { if (!S.guideV41) { S.guideV41 = 1; if ((S.guide || 0) > 2) S.guide--; } if (!S.guideV619) { S.guideV619 = 1; if ((S.guide || 0) >= 1 && (S.stage || 0) >= 2) S.guide++; } return S.stage >= 2 && (S.guide || 0) < GUIDE.length; };   /* 3D.41: 'Make It Home' (move-in) goal removed; old saves past it shift back one. 3D.619: 'A Second Barrel' added as step 2; old saves past 'Grow Food' shift on one */
/* 3D.147 owner: the radio is the tutorial. DJ Moth talks the player through each step in two or three short lines; the full hint is one tap away */
const TUT = {   /* W136 (approved 19 Nov; built in the dialogue pass, 16 Dec): the radio man's words, 09-STORY.md section 12; the steps are today's */
  start: ["Hello, whoever's out there. This is Dusk Radio. If you're just starting out, I'll talk you through the first few days.", 'First thing is water. Tap Build, pick a Rain Barrel, and put it down inside the fence.', 'Your people carry the wood and scrap over and build it themselves. You just point.'],
  fight: ['Water, done. Good. Now the hard part: walkers wander in at the edge of town.', 'Your fighters go for them on their own. Let them put down three, and keep everyone else near the camp.'],
  'Grow Food': ['Next, food. Tap Build, then Garden Plot, and put it on open ground.', 'A Farmer works it best. No Farmer? Anyone can, just slower.'],
  'A Second Barrel': ['Gardens get thirsty, and so do people.', 'Put down a second Rain Barrel before you plant again, or the water runs out first.'],
  'A Second Garden': ["A tip from a caller: one garden won't feed a growing camp.", 'Put down a second Garden Plot before the new mouths turn up.'],
  'A Place to Rest': ['Tired people sleep wherever they drop, and they wake up grumpy.', 'Build a Tent: two beds each. You can upgrade it to a Cabin later.'],
  'Scrap Economy': ['Every building eats a bit of scrap each day to keep running.', 'Build a Scrapyard and give it a Scavenger. Kills and trips bring scrap in too.'],
  'Grow the Camp': ['Time to move up. Tap your Camp, then Upgrade.', 'It needs wood and scrap. Anyone with nothing to do will chop trees and strip wrecks.'],
  'Gear Up': ["Some info for anyone out there: a jacket stops more teeth than you'd think.", 'Build an Armory and people buy basic gear themselves. Or tap a survivor, then Gear, and pick from the stash.'],
  'Train Up': ["Brains and muscles both go soft if you don't use them. Build a Gym, a Library or a Lounge.", 'People train there in their free time. Every full bar is a point they keep for good.'],
  Research: ['Build a Workbench and tap it to pick a project.', 'An Engineer works it fastest. Research unlocks gear recipes and town upgrades.'],
  'Hold the Line': ['Callers say most of the dead come from the north. Give them something to bump into.', 'Tap Build, then Wood Fence or Gate. Drag along the lines around your town, then Confirm. Ten pieces will do for now.'],
  'Go Out There': ["There's a whole world of supplies out there. It bites, but it's there.", 'Tap Explore, pick a place, a risk and a squad. Trips keep going with the game closed. Leave a fighter at home, please.'],
  'More Land': ['Feeling cramped? Level up your Haven, and the land grows with it.', 'More room to build. More sides for trouble to come from, too. Still worth it.'],
};
const guideLock = (g) => (g && g.name === 'Grow the Camp' && S.rank < (DEFS.hq2.rank || 1) ? ` It opens at Haven level ${lvlOfRank(DEFS.hq2.rank)}: get there first.` : '');   /* 3D.169 round 2 (four testers): the radio sent them to upgrade before they could */
function guideIntro() { const g = GUIDE[S.guide]; if (g && lesOK() && !S.won && !lesRest(LES_GAP) && !lesLong()) { S.guideW = 1; return; } S.guideW = 0;   /* 24 Dec: the next goal is asked for a few hours later (13b-lessons-spread.js); tutTick sends it */
  if (g && phoneOn() && !S.introOff && !S.hvOff && HV[g.name]) { hvSend(g.name, guideLock(g)); return; } if (g) radio('dj', [`${rLine('goal')} ${g.desc.charAt(0).toLowerCase() + g.desc.slice(1)}.${guideLock(g)} ⚙ ${g.parts}  🪵 ${g.parts * 2}  ★ ${g.ren}`, ...(S.introOff ? [] : TUT[g.name] || [])], { key: 'goal', title: 'Next goal · ' + g.name, more: g.hint, act: () => showGoals() }); }   /* 3D.135 was a pop-up in the middle of the screen */
function tutTick() { if (S.guideW && lesOK() && modalOpen && !lesLong()) return;   /* a card is up: nothing new is asked, or the goal would go before the fence */
  if (S.guideW && S.won) { S.guideW = 0; guideIntro(); } if (S.cut || S.won) return; if (S.guideW && guideActive() && lesOK() && !S.introOff && lesExtra(true)) return; if (S.guideW && guideActive() && (!lesOK() || lesRest(LES_GAP) && !lesAsked() || lesLong())) { S.guideW = 0; guideIntro(); return; } if (S.introOff) return; S.tut = S.tut || {}; if (S.stage === 1 && !S.tut.d1) S.tut.d1 = S.day;   /* the first two steps come before the goal list */
  if (S.campAt && !S.tut.camp && !hqB()) { S.tut.camp = 1; hvSend('camp'); }   /* 17 Dec: a town that starts with no camp: the four ask for one first */
  else if (S.campAt) return;   /* water waits until the camp stands */
  else if ((S.stage || 0) === 0 && !S.tut.start && S.day <= 2) { S.tut.start = 1; if (phoneOn() && !S.hvOff) hvSend('start'); else radio('dj', TUT.start, { key: 'tut', title: 'Getting started', more: 'Build → Rain Barrel, then tap a spot inside the fence. Builders carry the wood and scrap over and put it up.' }); }
  else if (!S.tut.alarm && S.day >= 3 && isNight() && tick % 960 === 120) { const w = nodeList().find((n) => n.k === 'wreck' && nodeState(n.x, n.y) && alarmCands(n.x, n.y).length >= 3); if (w) { S.tut.alarm = 1; radio('dj', ["Company at your fence? Here's a trick a caller taught me.", 'Tap a wreck near them. Most of those old cars still have a working alarm.', 'Set it off, and the dead will go for the car instead of your walls.'], { chat: [['Lena', 'see that old car near them? i bet the alarm still works'], ['Lena', "tap it and set it off. they'll all go for the car instead of our fence"]], key: 'tut', title: 'Car alarms', more: 'Tap a wreck with zombies near it, then Set it off: up to 6 of them (never a boss) walk to the wreck and stay there a while, unless someone comes close. Each wreck works once a day.' }); } }
  /* 24 Dec (owner: "try to scatter the tutorial a bit so the player doesn't feel overbearing"): day 1 is the camp, water, gear and the first fight, with hours between
     them; the gate, moving, Demolish, the clean-up and bite fever come later, one at a time (lesExtra) */
  else if (fdOn() && !fdNight()) return;   /* the first day has its own order (13c-first-day.js) */
  else if (lesHold() && !S.tut.gear && lesFighter() && lesRest(3)) { S.tut.gear = 1; lesGearGift(); hvSend('gear'); }   /* 23 Dec: a bat and a jacket, then a small horde to lead the fighters against */
  else if (lesHold() && S.tut.gear && !S.tut.lead && lesDoneK('gear') && !isNight() && cmdFighters().length && lesRest(2)) { S.tut.lead = 1; hvSend('lead'); }
  else if (lesHold()) return;
  else if (S.stage === 1 && !S.tut.fight && !S.tut.lead) { S.tut.fight = 1; if (phoneOn() && !S.hvOff) hvSend('fight'); else radio('dj', TUT.fight, { key: 'tut', title: 'First blood', more: 'Guards, Police and Scavengers fight walkers on their own. Defeat 3 to finish this goal. Everyone else runs inside when zombies come close.' }); }
  else if (lesOK()) lesExtra(); }   /* 3D.135 was a pop-up in the middle of the screen */
/* 3D.405 (W280 step 4, the Haven group chat that teaches; owner, 29 Nov: "Ok do it. If teaching something it should be send snip also.
   Show picture to teach"; B with D's "how?"). In the phone look the four text the first goals in a group chat, The Haven, in place of
   DJ Moth's radio lines (TUT): a chat head over the town above the dock with the line, Show me and how?; how? (or a tap on the line) opens
   the thread, where the steps come as texts with a picture of what to tap (a snip: the app icon, then the building, ringed); Show me puts one
   lime ring on the thing to tap, the rest dimmed, and follows into the Build menu to the building. Every text is kept in Messages.
   Story build chat, overnight run of 8 Dec: the line that asks (t) and the two lines before the first one are the approved words of
   22-STORY-TEXTS.md ("The missions", "The opening" Hello, "Day 1" step 4), word for word; the how-to steps (how) are still teaching stand-ins. */
const HV_NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const hvNum = (n, cap) => { const w = n >= 0 && n <= 20 ? HV_NUM[n] : String(n); return cap ? w[0].toUpperCase() + w.slice(1) : w; };
const HV_CAST = { Marcus: '#3b78d9', Lena: '#d9483b', Amy: '#9a5bd6', Ben: '#4a9d4f' };
/* 3D.539 (W322; owner, 15 Dec: "I want you to enhance and review the texting in the group chat too. They don't sound natural or sound like normal text.
   You can alwaus add more text to make it natural if needed." then "Yes, build it"): the Haven chat reads like a group chat. Every job is a short exchange: the
   line before it (pre), the approved ask (t, one message on its own: it is what the chat head shows), the answers after it (post), how? in the asker's own
   voice (how: a line is the asker's, or [who, line]) and a reaction when you finish (done). The words are those of /home/claude/fire/haven_chat_review.md
   (docs/project/22-STORY-TEXTS.md, "The Haven chat", v7, owner 15 Dec). Banter is around the ask, never in it, and never carries the instruction. */
const HV = {
  move: { aside: 1, who: 'Ben', t: "The rain barrel is in an awkward spot. Can you move it?", pre: [['Lena', 'i walked into the barrel again']], how: ['Tap the barrel, then Move.', 'Pick a new spot. The round arrow turns it.'], done: [['Ben', 'That looks much better.'], ['Lena', "i'll still find a way to walk into it"]] },   /* 23 Dec (owner: "We should also teach them about demo and moving the building and rotating also"); stand-in words for the Story chat */
  demo: { aside: 1, who: 'Marcus', t: "If something is in the wrong place for good, we can take it down.", how: ['Tap Build, then Demolish, then tap the building.', 'Tap it a second time to take it down. We get half the wood and scrap back.'], done: [['Marcus', "That's better. And we got some of the wood back."]] },
  /* 24 Dec (owner: "start step by step lessions"): the clean-up, the burn pile and bite fever; aside: 1 = asked beside the goal, which stays open. Stand-in words for the Story chat */
  clean: { aside: 1, who: 'Amy', t: "We can't leave them lying there. Can someone clear the bodies away?", pre: [['Lena', "um. nobody's picking up the dead zombies??"]], how: ['Tap Clean up at the top, then pick who goes.', "Whoever goes checks the pockets too. Sometimes there's something in there we can use."], done: [['Lena', 'why is it always me'], ['Amy', 'Because you do it well. Wear gloves, please.']] },
  burn: { aside: 1, who: 'Marcus', t: "There's a big pile of them out there now. Light it when you're ready.", how: ['Tap Light the pile at the top, then Light it. It takes a little wood.'], done: [['Lena', 'ok that is a big fire 🔥'], ['Marcus', "Good. That's done properly."]] },
  fever: { aside: 1, get who() { return (S.tut || {}).feverBy || 'Amy'; }, t: "One of us has bite fever. Please look at what we can give them.", get how() { return ['Tap People, then the one who is sick.', scStore().done.bite2 ? "A jar of pickles cures it overnight. Medicine helps them hang on, but it won't cure it." : `Medicine helps them hang on, but it won't cure it. ${((S.fac || {}).green || {}).met ? 'June' : 'Ben'} says pickles help with bites, so it's worth a try.`]; }, get done() { return [[this.who, "Thank you. I'll sit with them tonight."]]; } },
  fightset: { aside: 1, who: 'Marcus', t: "One of these nights is going to go badly. How badly hurt should we be before we fall back?", how: ['Tap Town, then Defense, then Fight settings.', 'A higher number gets us out sooner. A lower one keeps us in the fight.'], done: [['Marcus', "Understood. I'll tell the others."], ['Lena', "i'm still not running from a walker"]] },
  policy: { aside: 1, who: 'Amy', t: "We can't do everything at once. What should come first, the work, the fighting or some rest?", how: ['Tap Town, then Policy, then pick one.', 'You can change it any day.'], done: [['Amy', "Thank you. It's easier when everyone knows."]] },
  outpost: { aside: 1, who: 'Marcus', t: "This wall is strong enough to stand on now. Let's put a platform behind it, so one of us can shoot down.", how: ['Tap Build, then Outpost, then a piece of Stone Wall or Electric Fence.', 'Only someone with a gun or a bow goes up. Tap the Outpost to pick who, and when.'], done: [['Lena', 'dibs'], ['Marcus', 'We take turns, Lena.']], show: ['build', 'outpost'] },
  gear: { who: 'Lena', t: "i found two bats and two old jackets in the shed. let's put them on", pre: [['Lena', 'guys look what i found']], post: [['Marcus', 'Good. A bat beats a bit of pipe.']], how: ['tap one of us, then Gear', 'tap the weapon slot to pick a bat. then Clothing for the jacket'], done: [['Lena', 'the other bat is mine. and the cooler jacket'], ['Ben', "Aren't they the same jacket?"], ['Lena', 'no']] },   /* 23 Dec (owner: "Do a tutorial about combat also. Let the player learn how to equip weapon. Give out some bat and weak armor to learn and then add a small horde of zombie to let the player take command to attack them."); stand-in words for the Story chat */
  lead: { who: 'Marcus', t: "There's a small group of them coming at us. You call it, we'll hit them.", pre: [['Lena', 'um guys. we have company']], get how() { return stickOn() ? ['Tap Take command, then drag the stick to run.', "Your squad follows and fights. Tap a squad's round button, then the ground: they go there."] : ['Tap Take command, then All.', "Tap a zombie and we'll go for it. Tap the ground and we'll walk there."]; }, done: [['Lena', 'we got them all 😎'], ['Amy', 'Did anyone get hurt? Please be honest.'], ['Lena', 'no'], ['Lena', 'ok maybe a scratch'], ['Amy', 'Lena. Come here and let me see it.']] },
  camp: { who: 'Marcus', t: "Let's set up a camp here before it gets dark.", pre: [['Lena', 'so where are we sleeping tonight']], post: [['Ben', 'My uncle has an old tent in the shed. We can use that.'], ['Lena', 'ooh a tent. fancy']], how: ['Tap Build, then Camp.', "Put it anywhere inside the fence. We'll build it for you."], done: [['Marcus', "The camp's ready. We can all sleep here tonight."], ['Lena', 'home sweet home i guess'], ['Ben', "It's leaning a bit. Is it supposed to do that?"], ['Marcus', "It'll hold. Get some rest."]], snip: ['build', 'hq'], show: ['build', 'hq'] },   /* 17 Dec (owner: "The four could arrive at the site and then say let's build a camp and the player go through the tutorial of using the build button"); stand-in words for the Story chat */
  start: { who: 'Ben', t: "The well's dry. Can we build a rain barrel?", pre: [['Marcus', 'The first thing we need is water.']], post: [['Lena', 'does it even rain enough out here'], ['Ben', "All the time! That's the one thing this farm was always good for 😅"]], how: ['Tap Build, then Rain Barrel.', "Put it inside the fence. We'll carry the wood."], done: [['Ben', "The barrel's up! Now we just need some rain 😅"], ['Marcus', "Nice work. That's one less thing to worry about."]], snip: ['build', 'barrel', 'inside the fence'], show: ['build', 'barrel'] },
  fight: { who: 'Lena', t: "there's three zombies at the fence. i'll take two", pre: [['Lena', 'guys!!']], post: [['Marcus', "I'll get the third one."]], how: ["we'll handle them{, me}. you don't need to do anything", 'just keep everyone else near the camp until all three are dead'], done: [['Lena', 'we got all three 😎'], ['Amy', 'Did anyone get hurt? Please be honest.'], ['Lena', 'no'], ['Lena', 'ok maybe a scratch'], ['Amy', 'Lena. Come here and let me see it.']] },
  'Grow Food': { who: 'Ben', get t() { return `We've got ${hvNum(Math.floor(S.tins || 0))} cans of food for ${hvNum(S.sv.length + 1)} people. We should grow our own.`; },   /* 3D.475 bug B40: the approved line with the town's own counts (it said fourteen and five whatever the town had); at the start it reads as approved */
    pre: [['Lena', "what's for dinner"]], post: [['Lena', 'grow what exactly'], ['Ben', "I found a bag of seeds up in my uncle's loft. It's mostly beans."], ['Lena', 'Ben no. more beans??'], ['Ben', "I know, I know. But fresh ones taste so much better than canned!"]], how: ['Tap Build, then Garden Plot.', "Anyone can look after it, but a farmer grows more. That's me 🙋"], done: [['Ben', 'The first garden is planted 🌱'], { rx: ['Marcus', '👍'] }, ['Lena', "Ben hasn't stopped smiling since. it's kind of sweet"]], snip: ['build', 'farm'], show: ['build', 'farm'] },
  'A Second Barrel': { who: 'Ben', get t() { return bOf('barrel').length ? "The garden drinks as much water as we do. Can we put up a second rain barrel?" : "We don't have a rain barrel anymore. Can we put one up?"; }, pre: [['Amy', "The water's going down faster than it comes in."]], post: [['Lena', 'the beans are stealing our water??'], ['Ben', 'Plants get thirsty too, Lena.']], how: ['Tap Build, then Rain Barrel, same as the first one.', 'Tap the water number at the top any time to see where it goes.'], done: [['Ben', 'Two barrels. Now we can plant more 💧'], { rx: ['Amy', '👍'] }], snip: ['build', 'barrel'], show: ['build', 'barrel'] },   /* 3D.619: new lines in the chat's voices (Claude's words, for the owner to check) */
  'A Second Garden': { who: 'Ben', t: "One garden won't feed all of us. Can we plant another?", pre: [['Amy', 'Ben, will one garden be enough for everyone?'], ['Ben', 'I thought so, but then I saw how much Lena eats'], ['Lena', 'hey']], how: ['Tap Build, then Garden Plot, same as last time.'], done: [['Ben', "Two gardens! Look at us, we're real farmers"], ['Lena', "there's dirt in my hair. there's dirt in my BED 😭"]], snip: ['build', 'farm'], show: ['build', 'farm'] },
  'A Place to Rest': { who: 'Amy', t: "We can't keep sleeping on the ground. Can we build a tent, please?", pre: [['Lena', 'my back is killing me'], ['Amy', "That's what happens when you sleep on the ground."], ['Lena', "i'm not complaining. ok i am a bit"]], how: ['Tap Build, then Tent. Each one sleeps two people.', 'Tired people make mistakes, and out here that gets them hurt.'], done: [['Amy', 'Thank you. Everyone will feel better after a night in a real bed.'], ['Ben', "There are two beds in a tent, Lena, so you'll have to share."], ['Lena', 'only if they don\'t snore']], snip: ['build', 'tent'], show: ['build', 'tent'] },
  'Scrap Economy': { who: 'Marcus', t: 'Everything here is falling apart. We need scrap to fix it.', post: [['Lena', 'the barn is literally held up with wire'], ['Marcus', "Exactly. That's why we need the scrap."]], how: ['Tap Build, then Scrapyard.', ['Lena', "i'll run it. finding junk is what i do"]], done: [['Lena', "the scrapyard's open! i have a whole system"], ['Marcus', "What's the system?"], ['Lena', "it's one big pile"]], snip: ['build', 'scrapyard'], show: ['build', 'scrapyard'] },
  'Grow the Camp': { who: 'Marcus', get t() { return S.rank >= (DEFS.hq2.rank || 1) ? "If we're staying, we need a proper building. Let's upgrade the camp." : `If we're staying, we need a proper building. The Haven has to reach level ${lvlOfRank(DEFS.hq2.rank)} first.`; }, pre: [['Ben', 'So are we staying here for good? Just asking']], get how() { return S.rank >= (DEFS.hq2.rank || 1) ? ['Tap the Camp, then Upgrade.', "It takes wood and scrap. We'll go and get it."] : ['First the Haven has to reach level 4. Town shows how close we are.', 'Then tap the Camp and pick Upgrade.']; },   /* 3D.618 (fresh-player check): it said "Tap Town, then Upgrade", which raises the Haven's level, not the Camp: the goal never ticked */
    done: [['Lena', 'we have a LODGE'], ['Marcus', "It's got a real roof. That'll do for me."]], snip: ['Camp', 'Upgrade'], show: ['town'] },
  'Gear Up': { who: 'Lena', t: 'we need thicker clothes. a good jacket can stop a bite', pre: [['Amy', 'Lena, is that a bite on your arm?'], ['Lena', "no it only got my sleeve. i'm ok"]], how: ['tap Build, then Armory', "we'll get basic gear there on our own. or you can tap one of us and pick something"], done: [['Lena', 'ok i look really good in this'], ['Amy', "You look safer. That's what I care about."]], snip: ['build', 'armory'], show: ['build', 'armory'] },
  'Train Up': { who: 'Amy', t: 'We need something to do in the evenings. How about a gym or a library?', pre: [['Lena', "i'm so bored i played cards against myself. and lost"]], how: ['Tap Build and pick a Gym, a Library or a Lounge. Any of them will do.', "We'll use it in our free time, and we'll slowly get better at things."], done: [['Lena', 'finally something to do. Marcus i bet i can beat you at pushups'], ['Marcus', "You really can't."], ['Lena', 'wow ok 😭']], snip: ['build', 'gym'], show: ['build', 'gym'] },
  Research: { who: 'Amy', t: 'I need a workbench, so I can test things properly.', pre: [['Ben', 'Amy, are you labeling the jars again?'], ['Amy', "Someone has to. Half of these don't say what's in them."]], how: ["Tap Build, then Workbench. Once it's up, tap it to pick a project."], done: [['Amy', 'My first project is finished, and it actually works!'], ['Lena', 'omg Amy used an exclamation point'], ['Amy', "I'm allowed to be happy, Lena."]], snip: ['build', 'bench'], show: ['build', 'bench'] },
  gate: { who: 'Marcus', t: "We need a way in and out. Let's put a gate in the fence.", aside: 1, how: ['Tap Build, then Gate.', 'Tap a line in the fence. The gate takes the place of that piece.'], done: [['Marcus', 'Good. Now we can get in and out without climbing.'], ['Lena', 'i was getting good at climbing though']], show: ['build', 'wall:gate'] },   /* 23 Dec (owner: "Teach player to build a gate too"): right after the fence lesson; stand-in words */
  'Hold the Line': { who: 'Marcus', t: 'Most of them come from the north. We should build a fence there.', how: ['Tap Build, then Wood Fence.', 'Drag along the lines, then Confirm. Leave no gaps before the first boss night.'], done: [['Marcus', "That's ten pieces of fence up. It should slow them down."], ['Ben', 'Can I still get to the barn?'], ['Marcus', "Yes, Ben. We'll put a gate in."]], snip: ['build', 'wall:wood'], show: ['build', 'wall:wood'] },
  'Go Out There': { who: 'Lena', t: "there's nothing left to find here. we need to go out and look", pre: [['Lena', "i've searched this whole yard like three times"]], how: ['tap Explore, pick a place', ['Marcus', 'And leave a fighter here to guard the place.']], done: [['Lena', "ok we're heading out 🎒"], ['Amy', 'Please be careful out there.'], ['Marcus', 'Try to be back before dark.']], snip: ['explore', 'a place'], show: ['explore'] },
  'More Land': { who: 'Marcus', t: "We're running out of room. We'll get more land as the town grows.", pre: [['Ben', 'Ow! Lena, that was my foot'], ['Lena', "sorry!! there's no space in here"]], how: ['Every few Haven levels, the land grows by itself.', 'Tap Goals, then Level, to see what the next one needs.'], done: [['Ben', "Look at all this space! It's more fence to guard, but still"]], snip: ['more', 'Guide', 'Goals'], show: ['more'] },
};
/* the chat opens (3D.539): Ben hands the phone back and makes the group. hvOpen(true) when the charger scene has already said the first two lines aloud. */
const HV_OPEN = [['Marcus', 'You got us out of there{, me}. So you tell us what we do next.'], ['Ben', "My uncle kept an old wind-up charger. Give me your phone and I'll get it going."], { w: 'note', t: 'Ben created the group "The Haven"' },
  ['Ben', "Okay, your phone's at forty percent. Try not to drop it again{, me} 🙂"], ['Lena', 'a whole year of texting you one by one and now we get a group chat'], ['Marcus', "It works anywhere on the farm, same as it did at the camp."], ['Lena', 'so i can annoy all of you at once. perfect'], ['Marcus', 'Only for important things, Lena. We need to save the battery.'], ['Amy', 'Is everyone in here? Marcus, Lena, Ben, me, and you{, me}?'], ['Lena', "i'm here"], ['Ben', "Me too! I'm in the barn."], ['Marcus', 'Here.']];
const HV_DOCK = { build: ['mBuild', 'Build'], town: ['mTown', 'Town'], explore: ['mExp', 'Explore'], people: ['mSurv', 'People'], more: ['mGuide', 'More'] };
const hv = () => (S.hv = S.hv || { msgs: [], sent: {}, asked: {} });
function hvLog(w, t, k) { t = meSub(t); const H = hv(); S.txN = (S.txN || 0) + 1; const m = { n: S.txN, d: S.day, h: Math.floor(S.hour || 0), w, t, k }; H.msgs.push(m); if (H.msgs.length > 240) H.msgs.splice(0, H.msgs.length - 240); return m; }   /* 3D.539: 240 (it was 80), with about three times the texts */
function hvFace(n, z) { const p = S.sv.find((q) => q.name === n); if (p && OPTS.pics !== false) return `<span class="hvF" style="width:${z}px;height:${z}px">${pplFace(p)}</span>`; return `<span class="hvF hvL" style="width:${z}px;height:${z}px;background:${HV_CAST[n] || '#777'};font-size:${Math.round(z * .45)}px">${(n || '?')[0]}</span>`; }
/* 3D.539 bursts: a person sends two or three short texts in a row, with typing dots before each (the faction threads' seq/typing, 3D.389), then the next
   person answers. hvBurst([[who, text], {w, t, k, a, hd}, {rx: [who, emoji], on: 'prev'}, {w: 'sys' | 'note' | 'me' | 'app' | ..., t}, {wait: ms}], { notif })
   puts the items in the queue S.hv.pend (it is saved: a town closed in the middle goes on from there); hvPump lands one at a time. Opened later from Messages
   a past burst is simply there. A speaker who has died or is away says nothing. One notification per burst, not one per text. Under a webdriver (the
   tests) every burst lands at once; window.ZH_HVSLOW = 1 keeps the real timing there. hvReact adds a small emoji tag under a message. */
let hvTm = 0, hvTy = null, hvLast = null, hvBack = null;
const HV_RAW = { fm: 1, sys: 1, note: 1, me: 1, app: 1, pic: 1, photo: 1, snip: 1, paper: 1, phone: 1, call: 1 };
const hvFast = () => typeof navigator !== 'undefined' && navigator.webdriver && !window.ZH_HVSLOW;
const hvLive = (n) => { const q = S.sv.filter((x) => (x.name || '').split(' ')[0] === n); return q.length ? q.some((x) => x.hp > 0 && x.mode !== 'away') : !hvGone(n) && !(((S.fac || {}).hollow || {}).flock || []).some((x) => (x.name || '').split(' ')[0] === n); };
/* Claude's playtest, 24 Dec: Amy bled out on day 7 and still asked for a workbench on days 8, 13 and 15 (somebody who was no longer in the town counted as there).
   Gone: died, or left for good, and nobody of that name is in town, on a trip or held by Helix. hvBy: who says it instead, one of the four, or else anybody who is up. */
const hvGone = (n) => goneFirst().has(n) && !takenFirst().has(n);
const hvBy = (n) => (!hvGone(n) ? n : ['Marcus', 'Lena', 'Amy', 'Ben'].find((x) => !hvGone(x) && hvLive(x)) || (S.sv.find((q) => q.hp > 0 && q.mode !== 'away') || { name: n }).name.split(' ')[0]);
/* 27 Dec (dialogue review): a line said by somebody else than it was written for: Lena types in lower case, the others in sentences */
/* 2 Jan (Sik Fai: "some of the name is not capped"): in Lena's typing only a sentence's first word and "I" go small. A capital further on is a name and stays; HV_NAMES: names that may come first */
const HV_NAMES = ['Marcus', 'Lena', 'Amy', 'Ben', 'June', 'Moth', 'Denny', 'Sunnyside', 'Helix', 'Greenwater', 'Dr', 'Route', 'Rook', 'Toll', 'Quarantine', 'Foundry', 'Hollow'], HV_WORDS = new Set(['Will', 'May', 'Hope', 'Grace', 'Rose', 'Iris', 'Art', 'Mark', 'Bill', 'Pat', 'Drew', 'Dawn', 'Ivy', 'Hazel', 'Faith', 'Joy', 'Sky', 'Ray', 'Gene']);   /* names that are words too */
const hvLow = (t) => { const N = new Set(HV_NAMES); for (const q of S.sv || []) { const n = String(q.name || '').split(' ')[0]; if (!HV_WORDS.has(n)) N.add(n); } const me = meName(); return t.replace(/\bI\b/g, 'i').replace(/(^|(?<!\b(?:Dr|Mr|Mrs|St))[.!?…] +|\n)(["“']?)(\p{Lu}[\p{L}]*)/gu, (m, a, b, w, at) => (N.has(w) || (w.length > 1 && w === w.toUpperCase()) || (me && t.startsWith(me, at + a.length + b.length)) ? m : a + b + w[0].toLowerCase() + w.slice(1))); };
const hvVox = (from, by, t) => (typeof t !== 'string' || from === by || (from !== 'Lena' && by !== 'Lena') ? t
  : by === 'Lena' ? hvLow(t.replace(/([^.])\.$/, '$1'))
  : (t.replace(/(^|[.!?] +)([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\bi\b/g, 'I')
    .replace(/([^.!?]*[a-z\d])$/i, (m) => m + (/^\W*(so |but |and |wait |ben |grow )?(doesn't|isn't|aren't|who|what|why|where|when|how|is|are|do|does|did|can|could|should|would|will)\b/i.test(m) ? '?' : '.'))));
const hvIsOpen = () => !!($('ib') && $('infoPanel') && $('infoPanel').classList.contains('show') && $('ib').querySelector('.hvThread'));
function hvBurst(items, o) {
  const H = hv(), L = (items || []).map((x) => (Array.isArray(x) ? { w: x[0], t: x[1] } : x)).filter((x) => x && (x.w || x.rx || x.wait));
  const T = L.filter((x) => x.w && !HV_RAW[x.w]); if (o && o.notif && T.length) T[0].nf = T.length;
  H.pend = (H.pend || []).concat(L); hvPump();
}
/* W330: a tip comes from the four in The Haven, not from Moth. L: [[who, text], ...]; someone who is away or dead is spoken for by another of the four.
   False when there is no chat to say it in (tips or the chat off, or the first day before Ben makes the group): the caller sends a notification. */
function chatTip(L) {
  if (!phoneOn() || S.introOff || S.hvOff) return false; const H = hv(); if (!H.opened && !H.msgs.length && S.day <= 1) return false;
  const live = ['Marcus', 'Lena', 'Amy', 'Ben'].filter(hvLive); if (!live.length) return false; const sub = {};
  hvBurst(L.map(([w, t]) => { const by = live.includes(w) ? w : (sub[w] = sub[w] || live[0]); return [by, hvVox(w, by, t)]; }), { notif: true }); return true;
}
function hvReact(m, who, emoji) { if (!m || !hvLive(who)) return; m.r = m.r || []; if (!m.r.some((x) => x[0] === who && x[1] === emoji)) m.r.push([who, emoji]); }
const HV_PACE = 1.6;   /* 3D.600 (owner, 21 Dec: "The text after popping way too fast in the group chat. Slow it down a little."): every text and reaction in The Haven waits 1.6 times as long (a second text from the same person about 0.6 s to 2.4 s, an answer 0.8 s to 1.9 s, a reaction about 1 s) */
function hvWait(it) {
  if (it.wait) return it.wait; if (it.rx) return Math.round(650 * HV_PACE); if (!it.w || HV_RAW[it.w]) return it.w === 'fm' ? 2200 : it.w === 'snip' ? 450 : it.w === 'me' ? 250 : 350;
  const n = String(it.t || '').length; return Math.round(HV_PACE * (hvLast === it.w ? Math.min(1500, 350 + 10 * n) : hvLast ? Math.min(1200, 500 + 8 * n) : Math.min(2400, 900 + 14 * n)));   /* the first text of a burst: 0.9 s and 14 ms a letter; an answer from someone else: 0.5 to 1.2 s; all times HV_PACE */
}
function hvNote(n, w, t) {   /* the one notification of a burst: the first line, or "3 new messages" */
  if (hvIsOpen()) return; nfPush({ app: 'moMsg', title: 'The Haven', body: n >= 3 ? n + ' new messages' : (w === 'fm' ? 'Dusk Radio' : w) + ': ' + t, ok: () => !hvIsOpen(), go: () => showHaven(() => showMessages()), hv: 1 });
}
function hvPut(it) {
  const H = hv(); if (it.wait) return; hvLast = it.w && !HV_RAW[it.w] ? it.w : hvLast;
  if (it.rx) { const m = H.msgs[H.msgs.length - 1]; if (m && m.w !== 'sys') hvReact(m, it.rx[0], it.rx[1]); return hvThreadUpd(); }
  if (it.w && !HV_RAW[it.w] && !it.a && !hvLive(it.w)) return;   /* nobody there to say it (the ask is always sent) */
  const by = it.a ? hvBy(it.w) : it.w, m = hvLog(by, hvVox(it.w, by, it.t), it.k); if (it.a) m.a = 1;
  if (it.hd && H.cur === it.k && !(H.doneK && H.doneK[it.k])) { H.head = hvIsOpen() ? 0 : 1; H.headBack = hvIsOpen() ? it.k : 0; S.hvShow = null; hvHead(); if (typeof SFX === 'function') SFX('pop'); }
  if (it.nf) hvNote(it.nf, m.w, m.t); hvThreadUpd();
}
function hvPump() {
  if (hvTm) return; if (scMid()) { if (!hvScene()) return; }   /* W331: a scene is being told; the queue waits for its end */
  const H = S.hv; if (!H || !H.pend || !H.pend.length) return;
  if (hvFast()) { while (H.pend.length) hvPut(H.pend.shift()); hvTy = null; hvLast = null; return; }
  while (H.pend.length && H.pend[0].w && !HV_RAW[H.pend[0].w] && !H.pend[0].a && !hvLive(H.pend[0].w)) H.pend.shift();
  if (!H.pend.length) { hvTy = null; hvLast = null; hvThreadUpd(); return; }
  if (H.pend[0].hold && !hvIsOpen()) { hvTy = null; hvLast = null; hvHoldNote(); hvHead(); hvThreadUpd(); return; }   /* 3D.565, 17 Dec: the opener waits for the player to open the chat */
  const it = H.pend[0]; hvTy = it.w && !HV_RAW[it.w] ? (it.a ? hvBy(it.w) : it.w) : null; hvThreadUpd();
  hvTm = setTimeout(() => { hvTm = 0; const G = S.hv; if (!G || !G.pend || G.pend[0] !== it || (it.hold && !hvIsOpen())) return hvPump(); G.pend.shift(); hvTy = null; hvPut(it); if (!G.pend.length) hvLast = null; hvPump(); }, hvWait(it));
}
function hvScene() {   /* W331: true when the queue may go on. Chat shut: the town plays the scene (scTick). Chat open: it goes on here, at the pace of a text */
  if (!hvIsOpen()) { hvTy = null; return false; } if (hvFast()) { while (scMid()) scStep(); return true; } if (cardOpen()) return false;
  const cur = S.sc.cur, l = scNext(); hvTy = l && l.w; hvThreadUpd();
  hvTm = setTimeout(() => { hvTm = 0; hvTy = null; if (S.sc && S.sc.cur === cur && scMid() && hvIsOpen() && !cardOpen()) { hvLast = l && l.w; scStep(); if (!scMid()) hvLast = null; hvThreadUpd(); } hvPump(); }, l ? hvWait(l) : 0);
  return false;
}
function hvFlush() { clearTimeout(hvTm); hvTm = 0; while (scMid()) scStep(); const H = S.hv; if (H && H.pend) while (H.pend.length) hvPut(H.pend.shift()); hvTy = null; hvLast = null; hvThreadUpd(); }
const hvScroller = (L) => { for (let e = L; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 2) return e; } return L; };   /* in the thread the list itself does not scroll: its sheet does */
let hvCore = '';   /* the rows the open thread shows now, so a new text is only added at the end (the rest does not flash again) */
function hvThreadUpd() {   /* the open thread follows the queue: new rows, the dots of whoever is typing, the chips of the ask now up */
  if (!hvIsOpen()) return; const L = $('ib').querySelector('.txList'); if (!L) return; const sc = hvScroller(L), bottom = sc.scrollHeight - sc.scrollTop - sc.clientHeight < 90, core = hvRows(true), ty = hvRows().slice(core.length);
  const t0 = L.querySelector('.hvTyW'); if (t0) t0.remove();
  if (hvCore && core.startsWith(hvCore)) { if (core.length > hvCore.length) L.insertAdjacentHTML('beforeend', `<div class="hvNew">${core.slice(hvCore.length)}</div>`); } else L.innerHTML = core;
  hvCore = core; if (ty) L.insertAdjacentHTML('beforeend', `<div class="hvTyW">${ty}</div>`); if (bottom) sc.scrollTop = sc.scrollHeight;
  const th = $('ib').querySelector('.hvThread'), old = th.querySelector('.hvReply'), n = hvChips(); if ((old ? old.outerHTML : '') !== n.trim()) { if (old) old.remove(); if (n) th.insertAdjacentHTML('beforeend', n); hvWire(); }
}
function hvOpen(spoken) {   /* the chat opens, once; spoken: the charger scene has already said the first two lines out loud */
  const H = hv(); if (H.opened) return; H.opened = 1; hvBurst(HV_OPEN.slice(spoken ? 2 : 0).map((x) => (Array.isArray(x) ? { w: x[0], t: x[1], hold: 1 } : x)));
}
/* 17 Dec (owner: "when i started the game, it already have 10 message. I think its better to have the player open the message app and then the message
   starts coming in so the player can almost be like they are involved in the actual conversation"): the opener's texts carry hold. Only "Ben created the
   group" lands on its own; one notification and the chat head ask you in, and the texts start, with their typing dots, once the thread is open. Shut it
   half way and the rest waits for you; anything queued after the opener (the first ask) waits behind it. Under a webdriver (the tests) nothing is held. */
const hvHeld = () => { const H = S.hv; return !!(H && H.pend && H.pend.length && H.pend[0].hold && !hvFast()); };
function hvHoldNote() {
  const H = hv(); if (H.holdNf || typeof NF === 'undefined') return; H.holdNf = 1; let tries = 0;
  const go = () => { if (hvIsOpen() || !hvHeld()) return; if (cardOpen() && tries++ < 12) return setTimeout(go, 700); NF.list.unshift({ app: 'moMsg', title: 'The Haven', body: 'Ben added you to the group', who: null, n: 1, at: performance.now(), hv: 1 }); if (NF.list.length > 5) NF.list.length = 5; nfRender(); clearTimeout(NF.t); NF.t = setTimeout(nfTick, 600); if (typeof SFX === 'function') SFX('pop'); }; setTimeout(go, 400);
}
function hvSend(k, extra) {
  const H = hv(), T = HV[k]; if (!T || H.sent[k]) return; H.sent[k] = 1;
  if (lesOK()) lesNow(); if (lesAside(k) && H.cur && H.cur !== k && !H.doneK?.[H.cur]) { if (!lesAside(H.cur)) { H.under = H.cur; H.underHd = H.head; } }   /* 24 Dec: the goal waits under it (hvDone brings it back) */
  else if (H.cur && H.cur !== k && !H.doneK?.[H.cur]) hvDone(H.cur, null, lesAside(H.cur) ? 'skip' : true);
  if (!H.opened) { if (!H.msgs.length) hvOpen(!!(S.sc2 && S.sc2.charger)); else H.opened = 1; }   /* 16 Dec: a town that came through the new opening has heard Marcus's and Ben's first two lines out loud (the opening's end, the charger scene) */
  const lv = extra && /level (\d+)/.exec(extra), L = (T.pre || []).map((x) => ({ w: x[0], t: x[1] }));
  H.cur = k; H.head = 0; S.hvShow = null; hvHead();
  L.push({ w: hvBy(T.who), t: T.t, k, a: 1, hd: 1 }); (T.post || []).forEach((x) => L.push({ w: x[0], t: x[1] })); if (lv) L.push({ w: hvBy(T.who), t: `We can't do it yet, though. We need to reach Haven level ${lv[1]} first.` });   /* the level lock is its own message: the ask stays clean */
  hvBurst(L);
}
function hvDone(k, gift, quiet) {
  const H = hv(); H.doneK = H.doneK || {}; if (H.doneK[k]) return; H.doneK[k] = 1; const T = HV[k], L = [];
  if (T && T.done && !quiet && !S.hvOff) T.done.forEach((x) => L.push(Array.isArray(x) ? { w: x[0], t: x[1] } : x));
  if (quiet !== 'skip') L.push({ w: 'sys', t: '✓ ' + (k === 'move' ? 'Moving and turning' : k === 'demo' ? 'Demolish' : k === 'clean' ? 'Clean-up' : k === 'burn' ? 'Burn pile' : k === 'fever' ? 'Bite fever' : k === 'policy' ? 'Town policy' : k === 'fightset' ? 'Fight settings' : k === 'outpost' ? 'Outpost' : k === 'gear' ? 'Weapon and armor' : k === 'lead' ? 'Take command' : k === 'camp' ? 'Camp' : k === 'gate' ? 'Gate' : k === 'start' ? 'Water' : k === 'fight' ? 'First blood' : k) + (gift ? ' · ' + gift : '') });
  if (H.cur === k) { H.head = 0; S.hvShow = null; if (lesAside(k) && H.under && !H.doneK[H.under]) { H.cur = H.under; H.head = H.underHd ? 1 : 0; } if (lesAside(k)) H.under = null; hvHead(); hvRing(); } hvBurst(L);
}
/* 3D.539: Day 2, the four answer the choice of the run (S.story.bittenMan, 'left' or 'helped', set by the opening; unset: neither is sent). Marcus answers Lena. */
const HV_ECHO = { left: [['Ben', 'I keep thinking about that man we left on the road.'], ['Ben', 'I know we had to. I just feel bad.'], ['Amy', "So do I, Ben. I don't think that goes away."], ['Marcus', "If we'd stopped, we'd all be dead. Come and get some breakfast."]],
  helped: [['Lena', "i can't believe you stopped for that man{, me}. i would've kept running"], ['Lena', "don't tell Marcus i said that"], ['Marcus', "I'm in this chat, Lena."], ['Lena', 'oh. hi Marcus 🙃'], ['Marcus', "It was the right thing to do. Just don't make a habit of it."]] };
function hvEchoTick() { const H = S.hv, pick = S.bittenMan || (S.story && S.story.bittenMan);   /* 3D.554: the opening keeps the pick in S.bittenMan; S.story was never set, so neither was sent */ if (!H || H.echo || !HV_ECHO[pick] || (S.day || 1) < 2 || (S.hour || 0) < 8 || S.hvOff || cardOpen() || (S.sc && S.sc.cur) || (H.pend && H.pend.length)) return; H.echo = 1; hvBurst(HV_ECHO[pick], { notif: true }); }
/* W332 (owner, 23 Dec: "The introduce of moth radio doesn't need to be a cut scenes. Use the messaging app if anything"): dusk of day 1. The radio man's first
   words come in as texts (his mast carries them to every phone: 'fm' rows, no face), then the four answer. Once per town; the words also stay in the station's old broadcasts. */
function hvDusk() {
  const H = hv(); if (H.dusk) return; H.dusk = 1; (S.fm = S.fm || []).push({ d: S.day, h: S.hour, v: 'dj', t: DUSK_1.join(' '), ti: null });
  hvBurst([...DUSK_1.map((t, i) => ({ w: 'fm', t, nf: i ? 0 : 1 })), { wait: 1800 }, ['Lena', 'who is this guy? he sounds so lonely. i kind of like him'], ['Marcus', "He's right, they come when it gets dark." + (S.fd && S.fd.gap ? '' : ' We need a fence up.')], ['Ben', "My uncle had the radio on out here every night. It's nice to hear one again."], ['Amy', "He doesn't even know if anyone's listening. He just keeps talking."], ['Lena', "ok that's sad. now i like him even more"]]);
}
/* 3D.539: the first time a faction texts, one of the four says what they think of it, a little later */
const HV_FAC = { toll: ['Lena', 'did a biker gang just text us?? with a wave emoji??'], green: ['Ben', 'June from Greenwater just texted! She seems really nice'], quar: ['Marcus', "That's the army. Be polite, and don't tell them more than they ask."], helix: ['Amy', "Please be careful with that one. I don't trust them."], foundry: ['Lena', 'who signs a text with their full job title lol'] };
function hvFacFirst(k) { const H = S.hv, T = HV_FAC[k]; if (!H || !T || S.hvOff) return; H.fac = H.fac || {}; if (H.fac[k]) return; H.fac[k] = 1; hvBurst([{ wait: 7000 }, T]); }
/* 3D.489 bug B56 (review of 13 Dec): with "No more tips" no later line was sent, so Ben's first line ("Well's dry...") stayed over the dock for good,
   with how? and Show me. Switching tips off now puts the open line away (it stays in Messages), placing a water building puts Ben's away, and
   once water is secured 'start' is closed (also in a town saved stuck). Check: tests/run_tests.py tipsoff */
function hvQuiet(k) { const H = S.hv; if (!H || !H.head || (k && H.cur !== k)) return; H.head = 0; S.hvShow = null; hvHead(); hvRing(); }
/* 23 Dec (owner: "after start building the camp, the build button is still flashing because the building is still being built"): once the site of what an ask
   wants is marked, by the lesson or by hand after a Skip, the ask goes quiet: no chat head, no Show me, no ring on Build while it goes up */
const hvSiteUp = (k) => { const T = HV[k], t = T && T.show && T.show[0] === 'build' && T.show[1]; return !!t && !t.startsWith('wall:') && (S.sites || []).some((q) => q.type === t || (k === 'start' && DEFS[q.type] && DEFS[q.type].fam === 'water')); };
function hvAskPlaced() { const H = S.hv; if (!H || !H.cur || !hvSiteUp(H.cur)) return; H.head = 0; H.headBack = 0; S.hvShow = null; hvHead(); hvRing(); }
function hvStartCheck() { const H = S.hv; if (H && H.cur === 'start' && !(H.doneK && H.doneK.start) && (S.stage || 0) >= 1) hvDone('start'); }
function hvSnip(sn) {   /* a picture of what to tap: the app icon, then the building (its own picture), the last step ringed */
  const st = sn.map((x, i) => { const last = i === sn.length - 1; let pic = '', lb = x;
    if (HV_DOCK[x]) { pic = `<span class="srT" style="width:44px;height:44px">${appTile(x, 44)}</span>`; lb = HV_DOCK[x][1]; }
    else if (DEFS[x] || x.startsWith('wall:')) { const it = bItem(x); pic = `<span class="hvPic">${it && it.pic ? it.pic : ''}</span>`; lb = it ? it.name : DEFS[x] ? DEFS[x].name : x; }
    else pic = `<span class="hvPic hvTx">${esc(x)}</span>`, lb = '';
    return `<span class="hvSt${last ? ' on' : ''}">${pic}${lb ? `<b>${esc(lb)}</b>` : ''}</span>`; });
  return `<div class="hvSnip" data-snip="${esc(sn.join('|'))}">${st.join('<i class="hvArr">›</i>')}</div>`;
}
const hvReq = () => { const b = $('requestBox'); return !!b && !!b.innerHTML; };   /* review, 24 Dec: the head sat on Accept and Not yet of "Wants to stay for good"; it waits until you answer */
const hvCmd = () => hvReq() || !!document.querySelector('#eventModal.live .evBox') || !!CMD || (!!$('cmdPill') && !(S.hv && S.hv.cur === 'lead'));   /* an attack on: the head sat on the Take command button and on the fighters' bar, and a tap on Attack or Hold opened the chat; it waits. The Take command lesson's own ask stays */
function hvSpot(el) {   /* above the dock and as wide as it: on a PC it used to run across the whole window */
  const d = $('lmenu'), r = d && d.getBoundingClientRect(); if (!r || !(r.top > 0) || !(r.width > 0)) return;
  const x = el.id !== 'expBar' && $('expBar'), xr = x && x.getBoundingClientRect(), top = xr && xr.height > 0 ? xr.top : r.top;   /* 25 Dec: over the trip bar when a squad is out, and the bar itself sits on the dock */
  el.style.bottom = Math.round(innerHeight - top + (el.id === 'expBar' ? 7 : 10)) + 'px'; el.style.left = Math.round(Math.max(10, r.left)) + 'px'; el.style.right = Math.round(Math.max(10, innerWidth - r.right) + (innerWidth > innerHeight && innerHeight <= 500 ? 58 : 0)) + 'px';   /* a phone held sideways: the speed and centre buttons stand right beside it */
}
function hvHead() {   /* the chat head over the town, above the dock */
  document.body.classList.toggle('placing', !!sel || !!moving);   /* the stay card waits from the moment a tool is in hand (glass.css) */
  let el = $('hvHead'); const H = S.hv, T = H && H.cur && HV[H.cur];
  if (phoneOn() && hvHeld() && !S.hvOff && !titleOn && !S.sh && !hvIsOpen() && !sel && !hvCmd() && !trkRide().length && !LES && !$('cmdPill') && !fdWaitOn && !(fdOn() && S.fd.ph === 'fight')) {   /* 17 Dec: the opener waits: the head asks you in */
    if (!el) { el = document.createElement('div'); el.id = 'hvHead'; document.body.appendChild(el); }
    hvSpot(el);
    if (el.dataset.sig === 'hold') return; el.dataset.sig = 'hold';
    el.innerHTML = `<button class="hvHt" id="hvOpen">${hvFace('Ben', 40)}<span class="t">Ben added you to the group<small>The Haven · new</small></span></button><span class="hvBs"><button class="go" id="hvOpenB">Open</button></span>`;
    $('hvOpen').onclick = () => showHaven(); $('hvOpenB').onclick = () => showHaven(); return;
  }
  if (H && H.headBack && !hvIsOpen()) { if (H.headBack === H.cur && !(H.doneK && H.doneK[H.cur]) && !S.hvShow) H.head = 1; H.headBack = 0; }   /* 17 Dec: an ask that came in while you read the thread waits over the town when you shut it */
  if (!phoneOn() || !H || !H.head || !T || titleOn || S.sh || LES || sel || hvCmd() || trkRide().length || S.sv.some((q) => q.mode === 'down') || hvSiteUp(H.cur)) { if (el) el.remove(); return; }   /* 3D.618 (fresh-player check, 20 Dec): the head sat on the placement and fence bars (Cancel, Build, Confirm could not be tapped); it waits while you place */
  if (!el) { el = document.createElement('div'); el.id = 'hvHead'; document.body.appendChild(el); }
  const last = [...H.msgs].reverse().find((m) => m.k === H.cur && m.a), sig = H.cur + '|' + (last ? last.n : '') + '|' + hvBy(T.who);   /* 3D.539: the ask, not the last text */
  hvSpot(el);
  if (el.dataset.sig === sig) return; el.dataset.sig = sig;   /* only redraw when the text changes */
  el.innerHTML = `<button class="hvHt" id="hvOpen">${hvFace(hvBy(T.who), 40)}<span class="t">${esc(last ? last.t : T.t)}<small>${esc(hvBy(T.who))} · The Haven</small></span></button><span class="hvBs">${T.how ? '<button id="hvHow">how?</button>' : ''}${T.show ? '<button class="go" id="hvShowB">Show me</button>' : '<button id="hvOk">ok</button>'}</span>`;
  $('hvOpen').onclick = () => showHaven(); if ($('hvHow')) $('hvHow').onclick = () => { hvAsk(); showHaven(); };
  if ($('hvShowB')) $('hvShowB').onclick = () => hvShowMe(); if ($('hvOk')) $('hvOk').onclick = () => { H.head = 0; hvHead(); };
}
function hvAsk() { const H = hv(), k = H.cur, T = HV[k]; if (!T || H.asked[k]) return; H.asked[k] = 1; const L = [{ w: 'me', t: 'how?' }];
  T.how.forEach((l) => L.push(typeof l === 'string' ? { w: hvBy(T.who), t: hvVox(T.who, hvBy(T.who), l), k } : { w: l[0], t: l[1], k })); if (T.snip) L.push({ w: 'snip', t: T.snip.join('|'), k }); hvBurst(L); }
function hvShowMe() { const H = hv(), T = HV[H.cur]; if (!T || !T.show) return; if (!hasApp(T.show[0])) appInstall(T.show[0]); S.hvShow = T.show.slice(); H.head = 0; H.headBack = 0; hvHead(); closeP(); hvRing(); }
function hvRing() {   /* one lime ring on the thing to tap; the dock icon first, then the building inside Build */
  let r = $('hvRing'); if (S.hvShow && S.hv && hvSiteUp(S.hv.cur)) S.hvShow = null; const sh = S.hvShow; if (!phoneOn() || !sh || LES || titleOn || cardOpen()) { if (r) r.remove(); return; }   /* a card on top: no ring until it goes */
  let el = null; const open = $('infoPanel') && $('infoPanel').classList.contains('show');
  if (open && sh[1]) { el = $('ib').dataset.bd === sh[1] ? $('bdGo') : hvBuildTile(sh[1]);
    if (!el) { const f = hvBuildFold(sh[1]); el = f && $('ib').querySelector(`[data-chip="${f}"]`); } }   /* another category is open: ring the chip that holds it */
  else if (open) { S.hvShow = null; if (r) r.remove(); return; }   /* the menu it pointed at is open: done */
  else if (typeof sel !== 'undefined' && sel) { S.hvShow = null; if (r) r.remove(); return; }   /* placing it now */
  else { const b = $((HV_DOCK[sh[0]] || [])[0]); el = b && (b.querySelector('.dkI') || b); }
  if (!el) { if (r) r.remove(); return; }
  if (!r) { r = document.createElement('div'); r.id = 'hvRing'; document.body.appendChild(r); }
  const q = el.getBoundingClientRect(); Object.assign(r.style, { left: q.left - 5 + 'px', top: q.top - 5 + 'px', width: q.width + 10 + 'px', height: q.height + 10 + 'px' });
}
/* 3D.563, 17 Dec (owner: "i click on build and the button area is still blinking. The thing i should be building should be blinking instead"):
   the game is paused while Build is open, so the hourly tick never moved the ring. Build now opens on the category that holds the thing
   to build, scrolls it into view, and the ring follows the sheet as it slides up and scrolls; closing Build puts it back on the button. */
function hvBuildFold(k) { const sg = typeof bSuggest === 'function' ? bSuggest() : null; if (sg && sg.mission && sg.mission.k === k) return 'sug'; const f = BFOLD.find((x) => x[2].includes(k)); return f ? f[0] : null; }
function hvBuildTile(k) { const m = $('bMain') || $('ib'), q = k.startsWith('wall:') ? `[data-wall="${k.slice(5)}"]` : k === 'outpost' ? '[data-tool="outpost"]' : `[data-b="${k}"]`; return m && m.offsetParent !== null ? m.querySelector(q) : $('ib').querySelector(q); }
function hvBuildChip() { const sh = typeof LES !== 'undefined' && LES ? ['build', LES.b] : S.hvShow; if (!phoneOn() || !sh || sh[0] !== 'build' || !sh[1]) return; const f = hvBuildFold(sh[1]); if (f) bChip = f; }
function hvRingFollow() {
  const sh = S.hvShow; if (!phoneOn() || !sh || !sh[1]) { hvRing(); return; }
  const t = hvBuildTile(sh[1]); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest' });
  $('ib').onscroll = () => hvRing(); hvRing(); const t0 = performance.now(), step = () => { hvRing(); if (performance.now() - t0 < 700 && $('hvRing')) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
/* 3D.406 (W280 step 5, apps arrive; owner, 29 Nov: "Do what you recommend": A with D's card). A town set up through Hello starts with Build
   only; the rest are dashed empty places in the dock. Each app installs when the town needs it (a ring fills over its icon, then a
   notification), and whoever asked sends it in The Haven as a card: More (Messages) once the water is in, People for the first walkers,
   Town when the first goal comes, Explore the first morning. One at a time. Towns from before (no S.apps) and Skip setup keep every app.
   16 Dec (owner): Build, More, People and Town are on the phone from the start; only Explore arrives now. */
const APP_BTN = { explore: 'mExp', people: 'mSurv', town: 'mTown', more: 'mGuide', build: 'mBuild' };
const APP_IN = { more: ['More', 'Marcus', 'the chat lives in Messages.', () => (S.stage || 0) >= 1, [['Marcus', "I put this chat on your phone. You'll find it in Messages."]], []],   /* 3D.539: [name, who, card line, when, texts before the card, texts after it] */
  people: ['People', 'Lena', 'see who does what.', () => (S.stage || 0) >= 1 && (S.kills || 0) >= 1 || (S.stage || 0) >= 2, [['Lena', "i put the people app on your phone{, me}. it shows what everyone's doing"], ['Lena', 'so you can stop asking me where Marcus is']], [['Marcus', "I'm at the fence. I'm always at the fence."]]],
  town: ['Town', 'Marcus', 'how the Haven is doing.', () => (S.stage || 0) >= 2, [['Marcus', "You've got the Town app now too. It shows how we're all doing."]], []],
  explore: ['Explore', 'Amy', 'Amy found a road map.', () => (S.day || 1) >= 2 && (S.hour || 0) >= 6, [['Amy', 'I found a road map in the shed{, me}, so I put it on your phone.']], [['Lena', "ooh let's go somewhere"]]] };
const hasApp = (k) => !S.apps || S.apps.includes(k);
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#lmenu .lm.noApp'); if (!b) return; e.stopPropagation(); e.preventDefault(); say(b.id === 'mExp' ? 'Explore opens on day 2, when somebody finds a map.' : 'This opens a little later.', true); }, true);
function appsDock() { for (const [k, id] of Object.entries(APP_BTN)) { const b = $(id); if (b) b.classList.toggle('noApp', !hasApp(k)); } }
let appT = 0;
function appsTick() {   /* one app at a time, at least 12 s apart */
  if (!S.apps || titleOn || S.cut) return; const now = performance.now(); if (now - appT < 12000) return;
  for (const k of ['more', 'people', 'town', 'explore']) if (!hasApp(k) && APP_IN[k][3]()) { appInstall(k); appT = now; break; }
}
function appInstall(k) {
  if (hasApp(k)) return; const [nm, who, line] = APP_IN[k]; S.apps.push(k); appsDock();
  const b = $(APP_BTN[k]), d = b && b.querySelector('.dkI');
  if (d) { const r = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); r.setAttribute('viewBox', '0 0 50 50'); r.setAttribute('class', 'instR');
    r.innerHTML = '<rect width="50" height="50" fill="rgba(0,0,0,.45)"/><circle cx="25" cy="25" r="11" fill="none" stroke="rgba(255,255,255,.3)" stroke-width="3.5"/><circle class="p" cx="25" cy="25" r="11" fill="none" stroke="#fff" stroke-width="3.5" stroke-dasharray="70" transform="rotate(-90 25 25)"/>';
    d.appendChild(r); setTimeout(() => r.remove(), 1500); }
  if (typeof notif === 'function') { notif({ t: `${nm} installed · ${line}`, who: null }); if (NF.list[0]) { NF.list[0].app = { more: 'more', people: 'people', town: 'town', explore: 'explore' }[k]; nfRender(); } } else banner(`${nm} installed`);   /* the notification wears the new app's own icon */
  if (S.hv || phoneOn()) { const A = APP_IN[k]; hvBurst([...(A[4] || []), { w: 'app', t: [k, who, line].join('|') }, ...(A[5] || [])]); }
}
/* 3D.407 (W280 step 6, "You made it" at the first 06:00; owner, 29 Nov: "Yes do that": A, then C's texts and photo). A town that started
   through the phone's first hour (The Haven or apps arriving) gets, on its first morning, a card like a phone finishing its setup: a lime
   tick, Day 2 · 06:00, "You made it.", a tick for each first step done with its number, New app · Explore; then the night's report, whose
   button opens the map. The four text it in The Haven with a photo of them at dawn. Once per town. */
const MADE_PHOTO = '<img class="hvPh" src="assets/phone/photo/made_it.webp" alt="The four at dawn" draggable="false">';   /* review of 13 Dec (U93, W297): the approved picture (T0) in place of the drawn stand-in */
const PIC_ART = { "last week's pile": 'burn_pile', 'the zombies we killed last week': 'burn_pile', 'all the zombies we killed so far': 'burn_pile' };   /* review of 13 Dec (W297): a story photo's caption -> its approved picture in assets/phone/photo/; a caption with none keeps the stand-in */
function madeIt(nightKills) {
  if (!(S.hv || S.apps) || S.hvOff || S.made || (S.day || 1) > 3) return false; S.made = 1;
  const first = Math.max(0, (S.kills || 0) - (nightKills || 0)), jobs = S.sv.length && S.sv.every((q) => q.job);
  const T = [(S.stage || 0) >= 1 ? 'Water' : null, first ? `First blood · ${first} put down` : null, jobs ? 'Everyone has a job' : null, `The first night · ${nightKills || 0} put down`].filter(Boolean);
  const newApp = !hasApp('explore') && !((S.stat || {}).exp > 0); if (!hasApp('explore')) appInstall('explore');   /* 3D.476 bug B41: only announce Explore when it is new to the player (not after a trip on day 1) */
  const ck = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#1c2408" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  showEventPopup({ title: 'You made it', report: `<div class="mdBox"><div class="mdTick">${ck.replace('width="14" height="14"', 'width="34" height="34"')}</div><div class="mdWhen">DAY ${S.day} · 06:00</div><div class="mdH">You made it.</div>${T.map((t) => `<div class="mdCk"><i>${ck}</i>${esc(t)}</div>`).join('')}${newApp ? `<div class="mdApp"><span class="srT" style="width:44px;height:44px">${appTile('explore', 44)}</span><span><b>New app · Explore</b><small>Amy found a road map.</small></span></div>` : ''}</div>`, buttons: [{ label: "The night's report", rec: true }] });
  hvBurst([['Lena', 'we made it.'], { w: 'photo', t: 'dawn' }, ['Lena', "don't look at my hair in this lol"], ...((S.sc2 || {}).dawn ? [] : [['Marcus', 'We made it through the night. Good work, everyone.'], ['Lena', "i normally hate mornings. i'll take this one though"], ['Amy', 'Is anyone hurt? Let me take a look at everyone before you eat.'], ['Ben', "The kettle's on. Tea in five minutes!"]]),   /* already said aloud when the dawn scene has just played */
     ['Lena', 'Ben is there any coffee'], ['Ben', 'No coffee, sorry 😅 Only tea.']]);
  return true;
}
const hvRx = (m) => `<span class="hvRx">${m.r.map((x) => `${x[1]}<b>${esc(x[0][0])}</b>`).join('')}</span>`;   /* a small tag under a text: the emoji and the first letter of who gave it */
function hvRows(noTy) {
  const H = hv(); let o = '', d = null, prev = '';
  for (const m of H.msgs) { if (m.d !== d) { d = m.d; o += `<div class="txDay">${d === S.day ? 'Today' : d === S.day - 1 ? 'Yesterday' : 'Day ' + d}</div>`; prev = ''; }
    if (m.w === 'sys') { o += `<div class="txGain">${esc(m.t)}</div>`; prev = ''; continue; }
    if (m.w === 'fm') { o += `${prev !== 'fm' ? '<div class="hvWho">Dusk Radio</div>' : ''}<div class="hvRow">${prev !== 'fm' ? `<span class="hvF" style="position:relative;width:28px;height:28px">${appTile('moFm', 28)}</span>` : '<span class="hvF0"></span>'}<div class="txB them">${esc(m.t)}</div></div>`; prev = 'fm'; continue; }   /* W332: the radio man's texts to every phone */
    if (m.w === 'note') { o += `<div class="hvNote">${esc(m.t)}</div>`; prev = ''; continue; }   /* 3D.539: "Ben created the group" */
    if (m.w === 'me') { o += m.r && m.r.length ? `<div class="hvMe"><div class="txB me">${esc(m.t)}</div>${hvRx(m)}</div>` : `<div class="txB me">${esc(m.t)}</div>`; prev = 'me'; continue; }
    if (m.w === 'call') { o += `<div class="hvRow"><span class="hvF0"></span>${callCard(m.t)}</div>`; continue; }
    if (m.w === 'phone') { o += `<div class="hvRow"><span class="hvF0"></span>${phoneCard(m.t.split('|')[0])}</div>`; continue; }
    if (m.w === 'paper') { o += `<div class="hvRow"><span class="hvF0"></span>${paperCard(m.t.split('|')[0])}</div>`; continue; }
    if (m.w === 'pic') { const [by, cap] = m.t.split('|'); o += `${prev !== by ? `<div class="hvWho">${esc(by)}</div>` : ''}<div class="hvRow">${prev !== by ? hvFace(by, 28) : '<span class="hvF0"></span>'}<div class="hvPic">${PIC_ART[cap] ? `<img class="hvPicP" src="assets/phone/photo/${PIC_ART[cap]}.webp" alt="" draggable="false">` : '<div class="hvPicI">📷</div>'}<div class="hvPicC">${esc(cap)}</div>${PIC_ART[cap] === 'burn_pile' && S.pile && S.pile.n && !S.pile.lit ? '<button class="hvPileB">See the pile</button>' : ''}</div></div>`; prev = by; continue; }   /* a photo from the story, a stand-in with its caption */
    if (m.w === 'photo') { o += `<div class="hvRow"><span class="hvF0"></span><div class="hvPhoto">${MADE_PHOTO}</div></div>`; continue; }
    if (m.w === 'app') { const [ak, by, ln] = m.t.split('|'), A = APP_IN[ak] || [ak]; o += `<div class="hvWho">${esc(by)}</div><div class="hvRow">${hvFace(by, 28)}<button class="hvApp" data-app="${ak}"><span class="srT" style="width:40px;height:40px">${appTile(ak, 40)}</span><span class="t"><b>${esc(A[0])}</b><small>${esc(ln)}</small></span><span class="ok">Installed ✓</span></button></div>`; prev = ''; continue; }
    if (m.w === 'snip') { o += `<div class="hvRow">${hvFace(prev && prev !== 'me' ? prev : 'Ben', 28)}${hvSnip(m.t.split('|'))}</div>`; continue; }
    o += `${prev !== m.w ? `<div class="hvWho">${esc(m.w)}</div>` : ''}<div class="hvRow">${prev !== m.w ? hvFace(m.w, 28) : '<span class="hvF0"></span>'}${m.r && m.r.length ? `<div class="hvBub"><div class="txB them">${esc(m.t)}</div>${hvRx(m)}</div>` : `<div class="txB them">${esc(m.t)}</div>`}</div>`; prev = m.w; }
  if (!noTy && hvTy && ((hv().pend && hv().pend.length) || scMid())) o += `${prev !== hvTy ? `<div class="hvWho">${esc(hvTy)}</div>` : ''}<div class="hvRow">${prev !== hvTy ? hvFace(hvTy, 28) : '<span class="hvF0"></span>'}<div class="txB them txTy"><i></i><i></i><i></i></div></div>`;   /* the dots of whoever is typing */
  return o;
}
function hvChips() { const H = hv(), T = HV[H.cur]; return T && !(H.doneK || {})[H.cur] && (H.msgs.some((m) => m.k === H.cur && m.a) || !(H.pend || []).some((m) => m.a && m.k === H.cur)) ?   /* no how? and Show me until the ask has come in */ `<div class="hvReply">${T.how && !H.asked[H.cur] ? '<button id="hvHow2">how?</button>' : ''}${T.show ? '<button class="go" id="hvShow2">Show me</button>' : ''}<button id="hvOn">on it</button></div>` : ''; }
function hvWire() {
  const H = hv(), back = hvBack;
  if ($('hvHow2')) $('hvHow2').onclick = () => { hvAsk(); if (!hvFast()) hvThreadUpd(); else showHaven(back); };
  { const pb = [...$('ib').querySelectorAll('.hvPileB')]; for (const b of pb) b.onclick = () => pileShow(); }   /* the burn pile Lena means */
  if ($('hvShow2')) $('hvShow2').onclick = () => hvShowMe();
  if ($('hvOn')) $('hvOn').onclick = () => { const m = H.msgs[H.msgs.length - 1]; if (!m || m.t !== 'on it') { hvBurst([{ w: 'me', t: 'on it' }, { rx: ['Marcus', '👍'] }]); } H.head = 0; H.headBack = 0; hvHead(); closeP(); };   /* 3D.539: Marcus puts a thumb on it */
}
function showHaven(back) {
  if (!FILES_D && (S.hv && S.hv.msgs || []).some((m) => m.w === 'paper')) return filesData().then(() => showHaven(back));
  endBuildMode(true); closeP(); hvRing(); const H = hv(), core = hvRows(true), ty = hvRows().slice(core.length); hvBack = back;
  $('ib').innerHTML = `<div class="msThread hvThread"><div class="txHd"><span class="hvGrp">${['Marcus', 'Lena', 'Amy', 'Ben'].filter((n) => !hvGone(n)).map((n) => hvFace(n, 22)).join('')}</span><div class="txWho"><b>The Haven</b><small>${['Marcus', 'Lena', 'Amy', 'Ben'].filter((n) => !hvGone(n)).concat('you').join(', ')}</small></div></div><div class="txList">${core}${ty ? `<div class="hvTyW">${ty}</div>` : ''}</div>${hvChips()}</div>`; hvCore = core;
  $('ib').querySelectorAll('[data-lv]').forEach((c) => { c.onclick = () => lvPlay(c.dataset.lv, true, back); });
  $('ib').querySelectorAll('[data-ph]').forEach((c) => { c.querySelector('button').onclick = () => phoneOpen(c.dataset.ph, 'chat', back); });
  $('ib').querySelectorAll('[data-pp]').forEach((c) => { const id = c.dataset.pp; c.querySelector('button').onclick = () => (paperScanned(id) ? showPaper(id.split('.')[0], +id.split('.')[1], () => showHaven(back)) : scanPaper(id, back)); });
  $('ib').querySelectorAll('.hvApp').forEach((e) => { e.onclick = () => { const b = $(APP_BTN[e.dataset.app]); closeP(); if (b) b.click(); }; });
  H.head = 0; H.headBack = 0; hvHead();
  showPanel('Messages', back || (() => showMessages())); $('pBack').dataset.t = 'Messages'; hvWire(); const L = $('ib').querySelector('.txList'), down = () => { if (L && L.isConnected) { const sc = hvScroller(L); sc.style.scrollBehavior = 'auto'; sc.scrollTop = sc.scrollHeight; } };
  if ((H.pend && H.pend.length && H.pend[0].hold) || scMid()) { hvPump(); hvHead(); }   /* 17 Dec: the opener starts now; its head goes */
  down(); requestAnimationFrame(down); setTimeout(down, 150); setTimeout(down, 450);   /* 3D.539: a long thread opens at its end (the sheet is not laid out on the first try) */
}
/* 3D.295 (overnight branch; owner, 21 Nov, W183, first-30-minute fix 1 in 13-LONG-GAME 3a: a reward for each of the first goals, so
   something pays out every few minutes, as Fallout Shelter's lunchboxes do). The first goals already paid a little scrap, wood and renown;
   now each of the first six also hands over one thing you can see and use: supplies, a weapon, gear. It goes to the stash and is named on
   the goal banner. */
const FIRST_GIFTS = { water: { food: 6, water: 6, line: '6 food and 6 water from Dusk Radio' }, walkers: { item: 'bat', line: 'a Baseball Bat for your best fighter' },
  'Grow Food': { item: 'strawhat', line: 'a Straw Hat for the farmer' }, 'A Second Garden': { food: 10, line: '10 food from Greenwater, to tide you over' },
  'A Place to Rest': { item: 'jacket', line: 'a Work Jacket' }, 'Scrap Economy': { item: 'gloves', line: 'Lifting Gloves' } };
function firstGift(k) { const g = FIRST_GIFTS[k]; S.gifts = S.gifts || {}; if (!g || S.gifts[k]) return ''; S.gifts[k] = 1;
  if (g.item && ITEMS[g.item]) stashAdd(g.item); if (g.food) S.food = (S.food || 0) + g.food; if (g.water) S.water = (S.water || 0) + g.water;
  note('important', '🎁 ' + g.line.charAt(0).toUpperCase() + g.line.slice(1), { log: 'A gift for the goal: ' + g.line + (g.item ? ' (in the stash).' : '.') }); return g.line; }
function guideProgress() {
  const g = GUIDE[S.guide || 0]; if (!g || !g.done()) return;
  S.mat += g.parts; S.wood = Math.min(matCap(), (S.wood || 0) + g.parts * 2); renownGain(g.ren, g.name); SFX('reward'); const gift = firstGift(g.name); if (phoneOn() && S.hv) hvDone(g.name, gift, !!S.guideW || (g.name === LES_FENCE && !!(S.tut && S.tut.fence) && !lesFenceUp() && 'skip'));   /* met before it was asked for: no thanks for it in the chat */ banner('✔ GOAL COMPLETE · ' + g.name.toUpperCase() + (gift ? ' · 🎁' : '')); questFlash(); say(`Goal complete: ${g.name} (+${g.parts} scrap).`, true);
  S.guide = (S.guide || 0) + 1; if (S.guide < GUIDE.length && !GUIDE[S.guide].done()) guideIntro(); else if (S.guide >= GUIDE.length) { say('All guide goals done — missions from here on.'); missionNext(); }   /* a mission under way keeps its count */
  ui();
}
function guideSkipDone() { if (S.guide === undefined) S.guide = 0; while (S.stage >= 2 && S.guide < GUIDE.length && GUIDE[S.guide].done()) S.guide++; }   /* old saves: no rewards for goals already met */
/* ---------------- V2.34 actionable objectives: tap the objective line for what to do, what is missing, where on the map, and a shortcut ---------------- */
let objMarks = null;   // { spots: [{x, y, label}], until }
function suggestSpot(type) {   // the free, valid spot nearest the town centre (tapped tile = south tile, like the player would)
  const d = DEFS[type]; if (!d) return null; let best = null, bd = 1e9; const cx = (Wd.BUILD.x0 + Wd.BUILD.x1) / 2, cy = (Wd.BUILD.y0 + Wd.BUILD.y1) / 2;
  for (let y = Wd.BUILD.y0; y <= Wd.BUILD.y1; y++) for (let x = Wd.BUILD.x0; x <= Wd.BUILD.x1; x++) { const dd = Math.hypot(x - cx, y - cy); if (dd >= bd || !Wd.placementCheck(world, x, y, d, null).ok) continue; bd = dd; best = { x, y }; }
  return best && { x: best.x, y: best.y, sx: best.x + d.w - 1, sy: best.y + d.h - 1 };
}
/* 3D.169 (play-test round 1: "the wall line is full but not sealed", no hint why). findGaps started from the old town centre (before the
   3D.103 map offset), outside the ring, so it never found a gap. Each gap now says what keeps it open. */
function gapWhy(x, y) {
  const wl = Wd.wallAt(world, x, y); if (wl && wl.broken) return 'a broken section: a worker repairs it, or rebuild it';
  if (Wd.isRoad(world, x, y)) return 'a road: close it with a Gate';
  const bl = world.buildings.find((b) => { const t = Wd.approachTile(b); return t.x === x && t.y === y; }); if (bl) return `the ${DEFS[bl.type].name}'s doorway: a Gate fits there`;
  if (postAt(x, y)) return 'a guard post: move it or wall around it';
  const Zn = Wd.WALLZONE; if (x === Zn.x0 || x === Zn.x1 || y === Zn.y0 || y === Zn.y1) return 'an open tile in the outer wall line';
  return Wd.inWallZone(x, y) ? 'an open tile in an inner fence' : 'outside the wall area';
}
function findGaps(max = 8) {   // where the zombies' way in is: trace the shortest escape from the town to the map edge, pick the gap tile on it, pretend it is walled, repeat
  if (edgeOn()) return findGapsEdge(max);   /* 3D.359 walls on the lines */
  let seed = Wd.nearestWalkable(world, 7 + Wd.OFF, 10 + Wd.OFF, true); if (!seed) return [];
  { const per = Wd.perimeter(world); if (per.ring && per.outsideB.length) { const b = per.outsideB.find((q) => DEFS[q.type].fam !== 'hq') || per.outsideB[0], t = Wd.approachTile(b); seed = Wd.walkable(world, t.x, t.y, true) ? t : Wd.nearestWalkable(world, t.x, t.y, true) || seed; } }   /* 3D.172: the camp fence is closed but buildings are still outside: look for the gap from one of them */ const plug = new Set(), gaps = [];
  const open = (x, y) => Wd.inMap(x, y) && !plug.has(x + ',' + y) && Wd.walkable(world, x, y, true);
  const wallN = (x, y) => { let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && ((Wd.wallAt(world, x + dx, y + dy) && !Wd.wallAt(world, x + dx, y + dy).broken) || plug.has((x + dx) + ',' + (y + dy)))) n++; return n; };
  for (let it = 0; it < max; it++) {
    const prev = new Map([[seed.x + ',' + seed.y, null]]), q = [seed]; let end = null;
    for (let i = 0; i < q.length && !end; i++) { const c = q[i]; if (c.x === 0 || c.y === 0 || c.x === COLS - 1 || c.y === ROWS - 1) { end = c; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = c.x + dx, ny = c.y + dy, k = nx + ',' + ny; if (!prev.has(k) && open(nx, ny)) { prev.set(k, c); q.push({ x: nx, y: ny }); } } }
    if (!end) break; const path = []; for (let c = end; c; c = prev.get(c.x + ',' + c.y)) path.push(c);
    const Zr = Wd.WALLZONE, onLine = (c) => c.x === Zr.x0 || c.x === Zr.x1 || c.y === Zr.y0 || c.y === Zr.y1;   /* 3D.172 round 3: only the outer wall line (or a broken section). Hints to close the little camp fence walled the HQ's door in (Collector: supplies never arrived) */
    const cand = path.filter((c) => Wd.inWallZone(c.x, c.y) && onLine(c) && !Wd.buildingAt(world, c.x, c.y) && !(c.x === seed.x && c.y === seed.y)); if (!cand.length) break;   /* 3D.169: never the start tile (it kept picking the town centre) */
    const Zn = Wd.WALLZONE, ring = (c) => (c.x === Zn.x0 || c.x === Zn.x1 || c.y === Zn.y0 || c.y === Zn.y1 ? .5 : 0);   /* ties go to the outer wall line */
    const solid = (x, y) => plug.has(x + ',' + y) || !!Wd.buildingAt(world, x, y) || !!(Wd.wallAt(world, x, y) && !Wd.wallAt(world, x, y).broken);
    const sc = (c) => { const w = Wd.wallAt(world, c.x, c.y); return (w && w.broken ? 4 : 0) + ((solid(c.x - 1, c.y) && solid(c.x + 1, c.y)) || (solid(c.x, c.y - 1) && solid(c.x, c.y + 1)) ? 3 : 0) + wallN(c.x, c.y) * .1 + ring(c); };   /* a hole in a line: a broken section, or a tile with wall on both sides */
    let pick = cand[0], pn = -1; for (const c of cand) { const n = sc(c); if (n > pn) { pn = n; pick = c; } }   /* path runs edge → town: ties go to the outer line */
    plug.add(pick.x + ',' + pick.y); gaps.push({ x: pick.x, y: pick.y, label: Wd.isRoad(world, pick.x, pick.y) || /doorway/.test(gapWhy(pick.x, pick.y)) ? 'gate' : Wd.wallAt(world, pick.x, pick.y) ? 'rebuild' : 'gap', why: gapWhy(pick.x, pick.y) });
  }
  return gaps;
}
const buildObj = (type, extra = {}) => () => { const d = DEFS[type], lock = buildLock(type), sp = lock ? null : suggestSpot(type);
  return { reqs: [{ label: `${d.name}: ${costShort(bCost(d))}`, ok: canPay(bCost(d)), detail: canPay(bCost(d)) ? `you have 🪵 ${Math.floor(S.wood || 0)}  ⚙ ${Math.floor(S.mat)}` : `missing ${missText(bCost(d))}: chop trees for wood; wrecks, missions and kills bring scrap` }, ...(lock ? [{ label: 'Unlocked', ok: false, detail: lock }] : []), ...(lock || sp ? [] : [{ label: 'Free space', ok: false, detail: 'no free spot fits it: demolish or move something' }])],
    spots: sp ? [{ x: sp.sx + .5, y: sp.sy + .5, label: 'free spot' }] : [], act: lock ? null : { label: `Build ${d.name}`, fn: () => { closeP(); startTool({ kind: 'building', type }); if (sp) { updatePreview(sp.x, sp.y); centerOn(sp.sx + .5, sp.sy + .5); } } }, ...extra }; };
const zSpots = (f) => S.z.filter((z) => z.hp > 0 && f(z)).slice(0, 6).map((z) => ({ x: z.w.x, y: z.w.y, label: z.human ? 'raider' : 'zombie', live: z }));
const bSpots = (types) => world.buildings.filter((b) => types.includes(b.type)).map((b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2, label: DEFS[b.type].name }));
const OBJ_GUIDE = {
  'Grow Food': buildObj('farm'), 'A Second Barrel': buildObj('barrel'), 'A Place to Rest': buildObj('house'),
  'Make It Home': () => { const happy = S.sv.filter((q) => !q.resident && (q.sat || 0) >= 35); return { reqs: [{ label: 'A happy survivor (♥ 35+)', ok: happy.length > 0, detail: happy.length ? happy.map((q) => q.name).join(', ') : 'meals, rest, friends and fun raise ♥' }, { label: 'A free home', ok: popNow() <= bedCount(), detail: `${popNow()} people, ${bedCount()} beds` }],
    spots: happy.map((q) => ({ x: q.w.x, y: q.w.y, label: q.name, live: q })), act: S.requests.length ? { label: 'See the request', fn: () => { closeP(); showNextRequest(); } } : null }; },
  'Scrap Economy': buildObj('scrapyard'),
  'Gear Up': () => bOf('armory').length ? { reqs: [{ label: 'Spare scrap for gear', ok: S.mat >= 4, detail: `${Math.floor(S.mat)} scrap` }], spots: bSpots(['armory']), act: { label: 'Open People', fn: () => { closeP(); showSurvivors(); } } } : buildObj('armory')(),
  'Train Up': () => ({ reqs: [{ label: 'Any one of: Gym, Library or Lounge', ok: ['gym', 'library', 'lounge'].some((t) => canPay(bCost(DEFS[t]))), detail: 'You only need one. Each trains a different stat: Gym = Strength, Library = Intelligence, Lounge = Charisma.' }], spots: [], act: { label: 'Pick one to build', fn: () => { bCat = 'train'; showBuild(); } } }),   /* 3D.30: any one counts */
  'Research': () => { const ws = bOf('workshop')[0]; return ws ? { reqs: [{ label: 'Research points', ok: (S.rp || 0) >= Math.min(...Object.values(RESEARCH).map((r) => r.rp)), detail: `${Math.floor(S.rp || 0)} RP: the workshop makes more` }], spots: bSpots(['workshop']), act: { label: 'Open the Workshop', fn: () => showBuildingInfo(ws, 'research') } } : buildObj('workshop')(); },
  'Hold the Line': () => { const wd = Wd.WALL_DEFS.wood; return { reqs: [{ label: `Walls: ${wallCount()}/10`, ok: wallCount() >= 10 }, { label: `Wood Fence: ${costShort(bCost(wd))} each`, ok: canPay(bCost(wd)), detail: `you have 🪵 ${Math.floor(S.wood || 0)}` }], spots: [], act: { label: 'Place walls', fn: () => { closeP(); startTool({ kind: 'wall', wtype: 'wood' }); } } }; },
  'Go Out There': () => ({ reqs: [{ label: 'A free squad member', ok: S.sv.some((q) => q.hp > q.max * .5 && !['down', 'away', 'errand', 'hospital'].includes(q.mode)) }], spots: [], act: { label: 'Open Explore', fn: () => { closeP(); showExplore(); } } }),
  'More Land': () => ({ reqs: [{ label: 'Haven level 4', ok: (S.lvl || 1) >= 4, detail: `now ${S.lvl || 1}` }], spots: [], act: { label: 'Open Goals', fn: () => showGoals() } }),
};
const OBJ_MISSION = {
  clear: () => ({ reqs: [], spots: zSpots((z) => !z.human), act: null, tip: 'Your fighters attack zombies that come near. Walls and a Guard help; you can also tap a survivor to see who they are fighting.' }),
  produce: () => { const p = world.buildings.filter((b) => ['water', 'farm'].includes(DEFS[b.type].fam) || ['water', 'well', 'farm', 'field'].includes(b.type)), idle = p.filter((b) => DEFS[b.type].slot && !b.staff); return { reqs: [{ label: 'Food and water buildings', ok: p.length > 0, detail: p.length + ' built' }, { label: 'All of them staffed', ok: !idle.length, detail: idle.length ? idle.map((b) => DEFS[b.type].name).join(', ') + ' has no worker' : 'staffed buildings make more' }], spots: bSpots(['water', 'well', 'farm', 'field']), act: { label: 'Open Build', fn: () => { closeP(); showBuild(); } } }; },
  build: () => ({ reqs: [], spots: [], act: { label: 'Open Build', fn: () => { closeP(); showBuild(); } } }),
  research: () => OBJ_GUIDE.Research(),
  train: () => ({ reqs: [], spots: bSpots(['gym', 'library', 'lounge', 'range', 'track', 'sparring']), act: null, tip: 'Survivors train on their own in their free time.' }),
  raiders: () => ({ reqs: [], spots: zSpots((z) => z.human), act: null, tip: 'Raiders come every few days; your fighters chase them. Pets bark when they sneak in.' }),
  expedition: () => OBJ_GUIDE['Go Out There'](),
  friends: () => ({ reqs: [], spots: bSpots(['lounge', 'canteen']), act: null, tip: 'Survivors make friends while eating, relaxing and fighting side by side.' }),
  stockpile: () => { const g = S.mission ? S.mission.goal : 40; return { reqs: [{ label: `Food ${g}`, ok: S.food >= g, detail: `${Math.floor(S.food)} now` }, { label: `Water ${g}`, ok: S.water >= g, detail: `${Math.floor(S.water)} now` }, { label: `Storage room for ${g}`, ok: supplyCap() >= g, detail: `cap ${supplyCap()}` }], spots: bSpots(['storage']), act: null }; },
  seal: () => { const gaps = findGaps(), wd = Wd.WALL_DEFS.wood; return { reqs: [{ label: gaps.length ? `${gaps.length} gap${gaps.length > 1 ? 's' : ''} found` : outsideB().length ? `No gaps left, ${outsideB().length} outside` : 'No gaps left', ok: !gaps.length, detail: gaps.some((g) => g.label === 'gate') ? 'a road needs a Gate, not a wall' : 'zombies walk in through them' }, { label: `Wood for ${gaps.length} wall${gaps.length === 1 ? '' : 's'}`, ok: (S.wood || 0) >= gaps.length * wd.wood, detail: `about 🪵 ${gaps.length * wd.wood}, you have ${Math.floor(S.wood || 0)}` }],
    spots: gaps, act: { label: gaps.some((g) => g.label === 'gate') ? 'Place walls / gates' : 'Place walls', fn: () => showGaps() } }; },
};
function currentObjective() {
  if (S.stage === 0 && S.campAt) return { name: 'A Camp', desc: 'Set up a camp', how: 'Somewhere to sleep first. The four put it up themselves once it is marked.', prog: [0, 1], reward: '', reqs: [], spots: [], act: null };   /* 23 Dec: the camp comes before the water */
  if (S.stage === 0) return { name: 'Water First', desc: 'Build a Rain Barrel', how: 'Every survivor drinks a daily ration. A Rain Barrel makes water; staffed, it makes more. Upgrade it later to a Rain Collector and a Stone Well.', prog: [0, 1], reward: '', ...buildObj('barrel')() };
  if (S.stage === 1 && fdOn()) return { name: 'The first night', desc: fdQuest(), how: 'Zombies come after 20:00. Marcus and Lena fight, and you lead them.', prog: [0, 1], reward: '+10 Renown', reqs: [], spots: [], act: null };
  if (S.stage === 1) return { name: 'First Blood', desc: 'Defeat 3 Walkers', how: 'Your fighters attack zombies that come close. Watch them work, or tap a survivor to see what they are doing.', prog: [Math.min(S.kills, 3), 3], reward: '+10 Renown', reqs: [], spots: zSpots((z) => !z.human), act: null };
  if (guideActive() && lesFenceNow()) return { ...OBJ_GUIDE[LES_FENCE](), name: LES_FENCE, desc: 'Close the gaps in the fence', how: 'Before the first boss night. Tap Show gaps, then each glowing line, then Confirm.', prog: [0, 1], reward: '', reqs: [{ label: `Left: ${lesGaps()}`, ok: false }], act: { label: 'Show gaps', fn: () => showGaps() } };
  if (guideActive() && S.guideW) return { name: 'Look after the Haven', desc: 'Nothing new to build for now', how: 'The next goal comes in a few hours.', prog: [0, 1], reward: '', reqs: [], spots: [], act: null };   /* 24 Dec: the goals are spread out; its building is not in Build yet */
  if (guideActive()) { const g = GUIDE[S.guide], f = OBJ_GUIDE[g.name]; return { name: g.name, desc: g.desc, how: g.hint + guideLock(g), prog: [0, 1], reward: `+${g.parts} scrap, +${g.parts * 2} wood, +${g.ren} Renown`, reqs: [], spots: [], act: null, ...(f ? f() : {}) }; }
  if (S.mission) { const m = S.mission, f = OBJ_MISSION[m.id], o = f ? f() : {}; return { name: m.name, desc: m.desc, how: o.tip || '', prog: [Math.floor(m.progress), m.goal], reward: `+${m.rewardParts} scrap, +${m.rewardParts} wood, +${m.rewardRen} Renown`, reqs: [], spots: [], act: null, ...o }; }
  return null;
}
function showObjMarks(spots) { objMarks = { spots, until: performance.now() + 12000 }; }
/* 3D.618 (fresh-player check, 20 Dec: "4 gaps in the wall" could not be closed: the marks went after 12 s, the whole tile was marked but
   the gap is one line of it, the camera stayed put, and the count, capped at 4 here and 6 in Defense, never went down). Show the gaps:
   the wall tool opens, the camera goes to the first gap, each gap's own line glows and a tap anywhere on its tile walls that line; the
   marks stay while the tool is open and follow the count down, one gap at a time. One count everywhere (gapCount). */
const GAP_MAX = 12;
const gapCount = () => { const n = findGaps(GAP_MAX).length; return { n, txt: n >= GAP_MAX ? GAP_MAX + '+' : String(n) }; };
const gapAt = (g) => g.edge ? (g.edge.s === 'v' ? { x: g.edge.x, y: g.edge.y + .5 } : { x: g.edge.x + .5, y: g.edge.y }) : { x: g.x + .5, y: g.y + .5 };
/* the buildings a closed wall leaves out: "No gaps left" alone told the player the town was safe */
const outsideB = () => Wd.perimeter(world).outsideB;
function outsideText() { const o = outsideB(), nm = [...new Set(o.map((b) => DEFS[b.type].name))], many = o.length > 1; return o.length ? `The wall is closed, but ${o.length} building${many ? 's stand' : ' stands'} outside it: ${nm.slice(0, 3).join(', ')}${nm.length > 3 ? ' and more' : ''}. Move ${many ? 'them' : 'it'} inside, or build a wall around ${many ? 'them' : 'it'}.` : ''; }
function outsideGo() { const b = outsideB()[0]; if (b) centerOn(b.x + b.w / 2, b.y + b.h / 2); }
function showGaps() {
  closeP(); if (!findGaps(1).length && shutIn()) { showNoGate(); return; } startTool({ kind: 'wall', wtype: 'wood' }); const g = gapSpots(); objMarks = { spots: g, gaps: g.length, until: Infinity, t: performance.now() };
  if (!g.length) { say(outsideText() || 'No gaps: the wall ring is closed.'); outsideGo(); return; }
  if (edgeOn()) edgePlanBar(); const p = gapAt(g[0]); centerOn(p.x, p.y); say(`${g.length >= GAP_MAX ? GAP_MAX + '+' : g.length} gap${g.length > 1 ? 's' : ''}: tap a glowing line to ${g.length === 1 && g[0].label === 'gate' ? 'put a gate in' : 'wall'} it, then Confirm.`);
}
const gapGateUp = () => allWalls().some((w) => w.type === 'gate' && !w.broken), gapGateIn = () => gapGateUp() || [...edgePlan.values()].some((p) => p.type === 'gate' && p.op !== 'del');
const gapSpots = () => { const g = findGaps(GAP_MAX); if (g.length === 1 && !gapGateUp()) g[0].label = 'gate'; return g; };   /* the last gap of a wall with no gate is where the gate goes */
function gapTool(e, type) {   /* what a tap on a marked gap puts there: a road's gap and the last one of a wall with no gate take a Gate, the rest the wall in hand */
  if (type === 'spk' || type === 'gate' || !objMarks || !objMarks.gaps) return type; const k = (q) => Wd.ekey(q.s, q.x, q.y), G = objMarks.spots.filter((q) => q.edge), g = G.find((q) => k(q.edge) === k(e)); if (!g || edgePlan.has(k(e))) return type;
  if (g.label === 'gate') return 'gate'; const ex = world.edges.get(k(e)); if (ex && ex.broken) return ex.type;   /* a broken piece in a gap is built again as it was */
  if (objMarks.gaps >= GAP_MAX || gapGateIn() || LES || G.some((q) => q !== g && !edgePlan.has(k(q.edge)))) return type;
  say('The last gap gets a Gate, so your people can get in and out.', true); return 'gate';
}
function gapPrice() {   /* what closing every marked gap costs, the gate in the last one included (gapTool), and whether there is one; null when it depends on the order of the taps */
  const M = objMarks, G = M.spots.filter((q) => q.edge); if (M.gaps >= GAP_MAX || LES || G.length !== M.gaps || G.some((q) => { const x = world.edges.get(Wd.ekey(q.edge.s, q.edge.x, q.edge.y)); return x && x.broken; })) return null;
  const n = G.filter((q) => q.label === 'gate').length || (gapGateIn() ? 0 : 1), c = {}; for (let i = 0; i < G.length; i++) for (const [r, v] of Object.entries(bCost(Wd.WALL_DEFS[i < n ? 'gate' : sel.wtype]))) c[r] = (c[r] || 0) + v; return { c, gate: n > 0 };
}
function gapHint() {   /* what the wall tool's bar says while gaps are marked: the bar lies over the message line on a phone, so the message alone was not seen */
  const M = objMarks; if (!M || !M.gaps) return ''; const gate = M.gate || (M.spots.length === 1 && M.spots[0].label === 'gate'), c = costShort(bCost(Wd.WALL_DEFS[gate ? 'gate' : sel.wtype])), all = M.gate || gate ? null : gapPrice();
  return M.gate ? `NO GATE · ${c} · people inside can't get out: tap ${M.spots.length ? 'the glowing piece, or any other,' : 'a piece of the wall,'} then Confirm` : gate ? `LAST GAP · GATE · ${c} · tap the glowing line, then Confirm` : `${M.gaps >= GAP_MAX ? GAP_MAX + '+' : M.gaps} GAP${M.gaps > 1 ? 'S' : ''} · ${all ? costShort(all.c) + (all.gate ? ', with a gate' : '') : c + ' a piece'} · tap a glowing line, then Confirm`;
}
let planT = 0;
function gapEdgeAt(wx, wy) {   /* a tap on a marked gap's tile (or right by its line) walls that gap's line */
  if (!objMarks || !objMarks.gaps || !edgeOn()) return null; let best = null, bd = .6;
  for (const g of objMarks.spots) { if (!g.edge) continue; if (Math.floor(wx) === g.x && Math.floor(wy) === g.y) return { ...g.edge, d: 0 }; const m = gapAt(g), d = Math.hypot(wx - m.x, wy - m.y); if (d < bd) { bd = d; best = g; } }
  return best ? { ...best.edge, d: 0 } : null;
}
function gapMarksTick() {   /* the marks stay while the wall tool is open and follow the count down */
  if (sel && sel.kind === 'road' && performance.now() - planT > 700) { planT = performance.now(); roadBar(); }
  if (edgePlan.size && !edgeDraft && sel && sel.kind === 'wall' && performance.now() - planT > 700) { planT = performance.now(); edgePlanBar(); }   /* stock that comes in opens Confirm again */
  if (!objMarks || !objMarks.gaps) return; if (!(sel && sel.kind === 'wall')) { objMarks = null; return; }
  const now = performance.now(); if (now - objMarks.t < 700) return; objMarks.t = now;
  if (objMarks.gate) { if (!shutIn()) { if (gapGateIn()) say('The gate is in. Your people can get in and out.', true); objMarks = null; if (edgeOn()) edgePlanBar(); } return; }
  const g = gapSpots(); if (g.length >= objMarks.gaps) { objMarks.spots = g; return; }
  objMarks.spots = g; objMarks.gaps = g.length;
  if (!g.length) { if (shutIn() && !LES) { showNoGate(); return; } const o = outsideText(); say(o || 'Wall ring closed. No gaps left.', true); if (o) outsideGo(); objMarks = null; if (edgeOn()) edgePlanBar(); return; }
  say(`${g.length >= GAP_MAX ? GAP_MAX + '+' : g.length} gap${g.length > 1 ? 's' : ''} left.${g.length === 1 && g[0].label === 'gate' ? ' It takes a Gate, so your people can get in and out.' : ''}`); if (edgeOn()) edgePlanBar(); const p = gapAt(g[0]); centerOn(p.x, p.y);
}
/* ---------------- V2.35 resource panel: tap food / water / scrap in the top-left plaque ---------------- */
const f1 = (n) => (Math.abs(n) < .05 ? 0 : Math.round(n * 10) / 10).toFixed(1), sgn = (n) => (n >= 0 ? '+' : '−') + f1(Math.abs(n));
function resForecast(e) {   // one plain-language line about where the stock is heading
  if (e.cap && e.full && e.net > 0) return { t: 'Storage full: extra production is wasted. Build Storage to hold more.', c: 'var(--gold)' };
  if (e.stock < 1 && (e.net < -1e-6 || e.k === 'food' || e.k === 'water')) { const p = (e.producers || [])[0];   /* 3D.474 bug B39: at 0 it said "Runs out in under a day (1 h)" while Needs you said "Out of food" */
    const nt = world.buildings.filter((b) => TAP_COLLECT && b.trayFull && b.bonusRes === e.k && (b.bonus || 0) >= 1), fl = nt.length;   /* 24 Dec: people starved beside full trays */
    if (fl) return { t: `Empty now · ${fl === 1 ? `the ${DEFS[nt[0].type].name} is full: tap its bubble in town to collect` : `${fl} buildings are full of it: tap their bubbles in town to collect`}`, c: 'var(--bad)' };
    return { t: 'Empty now' + (p ? ` · the next comes from the ${p.name}` : ` · nothing is making any: ${e.k === 'food' ? 'build a Garden Plot or send a trip' : e.k === 'water' ? 'build a Rain Barrel' : 'build what makes it'}`), c: 'var(--bad)' }; }
  if (e.stock < 1 && e.net < 1e-6 && ['wood', 'stone', 'mat'].includes(e.k)) return { t: 'None left · ' + (e.k === 'mat' ? 'a Scrapyard or a trip brings more' : S.gatherPause && S.gatherPause[e.k] ? `${e.k === 'wood' ? 'chopping trees' : 'breaking rocks'} is paused below` : `idle people ${e.k === 'wood' ? 'chop trees' : 'break rocks'}`), c: 'var(--bad)' };   /* 27 Dec (playtest): 0 in stock and nothing coming said "Steady", in green */
  if (e.net < -1e-6) { const d = e.days; return { t: d < 1 ? `Runs out in under a day (${Math.max(1, Math.round(d * 24))} h)` : `Runs out in about ${d < 10 ? d.toFixed(1) : Math.round(d)} days`, c: d < 2 ? 'var(--bad)' : '#ffb36b' }; }
  if (e.fullIn) return { t: `Storage full in about ${e.fullIn < 10 ? e.fullIn.toFixed(1) : Math.round(e.fullIn)} days`, c: 'var(--good)' };
  return { t: e.net > 1e-6 ? 'Growing' : 'Steady', c: 'var(--good)' };
}
let rTab = 'food';
function showResource(k) {
  if (k) rTab = k; endBuildMode(true); closeP(); $('it').textContent = RES_TITLE[rTab].toUpperCase();
  const E = econ(), e = E[rTab], fc = resForecast(e), L = ecoLast24(rTab);
  const row = (q, sign) => `<div class="row" style="gap:6px"${q.b ? ` data-b="${world.buildings.indexOf(q.b)}"` : ''}><span class="sp">${esc(q.name)}${q.b && DEFS[q.b.type].slot ? ` <small style="color:${q.b.staff ? 'var(--good)' : 'var(--bad)'}">${q.b.staff ? esc(q.b.staff.name) + ' · ' + Math.round(workShare(q.b) * 100) + '% of the day' : 'no worker'}</small>` : ''}</span><span style="color:${sign > 0 ? 'var(--good)' : '#ffb36b'}">${sign > 0 ? '+' : '−'}${f1(q.v)}</span>${q.b ? '<span style="color:var(--gold)">›</span>' : ''}</div>`;
  const grp = (list) => { const g = new Map(); for (const q of list) { if (q.group) { const o = g.get(q.group) || { name: q.group + ` (${list.filter((x) => x.group === q.group).length} buildings)`, v: 0 }; o.v += q.v; g.set(q.group, o); } else g.set(Symbol(), q); } return [...g.values()]; };
  const last = Object.entries(L.by).filter(([, v]) => Math.abs(v) > .05).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  $('ib').innerHTML = tabBar([['food', 'Food'], ['water', 'Water'], ['wood', 'Wood'], ['stone', 'Stone'], ['mat', 'Scrap']], rTab)
    + (rTab === 'food' ? eatCard() : '')   /* story job 1, change 3: the town's food */
    + `<div class="card"><div class="kv"><div><span>In stock</span><span><b>${Math.floor(e.stock)}</b>${e.cap ? ' / ' + e.cap : ''}</span></div><div><span>Produced / day</span><span style="color:var(--good)">${sgn(e.prod)}</span></div><div><span>Used / day</span><span style="color:#ffb36b">−${f1(e.use)}</span></div><div><span><b>Net / day</b></span><span style="color:${e.net >= 0 ? 'var(--good)' : 'var(--bad)'}"><b>${sgn(e.net)}</b></span></div></div>`
    + (e.cap ? `<div style="height:8px;background:#1d242b;border-radius:4px;margin:5px 0;position:relative"><i style="position:absolute;left:0;top:0;bottom:0;width:${Math.min(100, 100 * e.stock / e.cap)}%;background:${e.full ? 'var(--gold)' : '#6fb3e0'};border-radius:4px"></i></div>` : '')
    + `<div style="color:${fc.c}">${fc.t}</div>` + (rTab === 'wood' || rTab === 'stone' ? `<div class="card row gTog" style="gap:10px;align-items:center"><span class="sp"><b>${rTab === 'wood' ? 'Chop trees' : 'Break rocks'}</b><div class="sm">${S.gatherPause && S.gatherPause[rTab] ? `Paused: nobody ${rTab === 'wood' ? 'chops trees' : 'breaks rocks'} (a Lumber Camp or Quarry keeps working)` : `Idle survivors ${rTab === 'wood' ? 'chop trees' : 'break rocks'} when the town needs ${rTab}`}</div></span><button class="tgl${S.gatherPause && S.gatherPause[rTab] ? '' : ' on'}" id="gPause" role="switch" aria-label="${rTab === 'wood' ? 'Chop trees' : 'Break rocks'}"></button></div>` : '') + (rTab === 'mat' ? '<div class="sm">Scrap also comes from zombie kills, missions and expeditions, and goes to repairs, gear and building. Those swing day to day, so they are in the list of the last hours below, not in the daily rate.</div>' : rTab === 'stone' ? '<div class="sm">Stone comes from rock outcrops around the town (survivors break them with a pick) and from a staffed Quarry. Rocks you tap get mined first. Broken rocks come back after about 4 days. Stone builds the stone tier (Headquarters, Stone House, Stone Well…).</div>' : rTab === 'wood' ? '<div class="sm">Wood comes from chopping trees: idle survivors chop on their own in the daytime, and you can tap a tree to mark it (marked trees go first, even far ones). Chopped trees leave a stump that grows back in about 3 days. Storage holds more.</div>' : '') + '</div>'
    + (e.issues.length ? `<div class="card" style="border-color:#c0574a"><b style="color:var(--bad)">Problems</b>${e.issues.map((i) => `<div class="row" data-b="${world.buildings.indexOf(i.b)}" style="gap:6px"><span class="sp">⚠ ${esc(i.t)}</span><span style="color:var(--gold)">›</span></div>`).join('')}</div>` : '')
    + `<div class="card"><b>Producers</b>${e.producers.length ? e.producers.map((q) => row(q, 1)).join('') : `<div class="sm">None yet: ${rTab === 'food' ? 'build a Garden Plot' : rTab === 'water' ? 'build a Rain Barrel' : rTab === 'wood' ? 'idle survivors chop trees; a Lumber Camp chops all day' : rTab === 'stone' ? 'idle survivors break rocks; a Quarry digs all day' : 'build a Scrapyard'}.</div>`}</div>`
    + `<div class="card"><b>Users</b>${e.consumers.length ? grp(e.consumers).map((q) => row(q, -1)).join('') : '<div class="sm">Nothing uses it every day.</div>'}</div>`
    + `<div class="card"><b>Last ${L.hours || 24} h (what really happened)</b>${last.length ? last.map(([n, v]) => `<div class="row"><span class="sp">${esc(n)}</span><span style="color:${v >= 0 ? 'var(--good)' : '#ffb36b'}">${sgn(v)}</span></div>`).join('') : '<div class="sm">Nothing recorded yet: this fills in hour by hour.</div>'}</div>`
    + `<div class="sm">Rates are per game day and use each worker's measured share of the day on the job.</div>`;
  showPanel();
  $('ib').querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => showResource(b.dataset.tab); });
  $('ib').querySelectorAll('[data-eat]').forEach((el) => { el.onclick = () => { setEat(el.dataset.eat); showResource('food'); }; });
  { const gp = $('gPause'); if (gp) gp.onclick = () => { const r = rTab; S.gatherPause = S.gatherPause || {}; S.gatherPause[r] = !S.gatherPause[r]; if (S.gatherPause[r]) for (const q of S.sv) if (q.gatherAt && q.gatherK && NODE[q.gatherK] && NODE[q.gatherK].res === r && !q.carriedLoot) { q.gatherAt = null; enterFree(q, 10); } say(S.gatherPause[r] ? (r === 'wood' ? 'Chopping paused.' : 'Mining paused.') : (r === 'wood' ? 'Chopping back on.' : 'Mining back on.')); saveGame(); showResource(r); }; }
  $('ib').querySelectorAll('[data-b]').forEach((el) => { const b = world.buildings[+el.dataset.b]; if (b) { el.style.cursor = 'pointer'; el.onclick = () => showBuildingInfo(b); } });
}
/* ---------------- V2.39 Town Advisor: one line under the objective with the most urgent strategic issue (emergencies stay in the red alerts) ---------------- */
let advShown = null;
function advisorTips() {
  const T = [], E = econ(), add = (key, pri, icon, text, act) => T.push({ key, pri, icon, text, act });
  { const c = S.crisis, C = c && CRISES[c.k]; if (C && C.act) add('crisis', 120, C.icon, `${C.name}: ${c.until - S.day > 1 ? c.until - S.day + ' days left' : 'last day'}`, () => showTown('defense')); }   /* 24 Dec: after Later it was only on Town > Defense */
  for (const k of ['food', 'water']) { const e = E[k]; if (e.stock >= 1 && e.net < -1e-6 && e.days < 3) add('short' + k, 90 - e.days * 10, k === 'food' ? '🥕' : '💧', `${RES_TITLE[k]} runs out in about ${e.days < 1 ? Math.max(1, Math.round(e.days * 24)) + ' h' : e.days.toFixed(1) + ' days'}`, () => showResource(k)); }
  { const full = world.buildings.filter((b) => TAP_COLLECT && b.trayFull && (b.bonus || 0) >= 1); if (full.length) add('tray', full.some((b) => (b.bonusRes === 'water' || b.bonusRes === 'food') && E[b.bonusRes].days < 3) ? (S.food < 1 || S.water < 1 ? 130 : 95) : 75, '👆', full.length === 1 ? `${DEFS[full[0].type].name} is full: tap its bubble to collect` : `${full.length} buildings are full: tap their bubbles to collect`, () => { const b = full[0]; closeP(); shToTown(); centerOn(b.x + b.w / 2, b.y + b.h / 2); }); }   /* 3D.30 */
  const up = upkeepTotal(); if (S.mat + (S.wood || 0) < up) add('upkeep', 70, '⚙', `Not enough wood and scrap for tonight's upkeep (${f1(up)})`, () => showResource('mat'));
  for (const b of world.buildings) { const d = DEFS[b.type]; if (!d.slot || b.staff || !FAMRES(d.fam)) continue; const free = S.sv.find((q) => (STAFF_JOBS[d.fam] || []).includes(q.job) && !q.post && q.hp > 0); add('staff' + b.x + ',' + b.y, 60, '👷', free ? `${d.name} has no worker: ${free.name} could take it` : `${d.name} has no ${(STAFF_JOBS[d.fam] || []).join(' or ')}: change someone's profession`, () => showBuildingInfo(b, 'overview')); }
  if ((S.lvGifts || []).length) add('gift', 72, '🎁', 'A gift waits: pick one of three', () => { showUpgrade('rank'); showGift(); });
  if (!S.lvUp && !fdOn() && (S.rankReady || (rankConds() && rankConds().every((r) => r.ok)))) add('rank',   /* 3D.478 bug B45: not while the level-up is already running */ 85, '⭐', 'The Haven can reach the next level', () => showUpgrade('rank'));
  if (wallCount() >= 8 && !Wd.perimeter(world).sealed) { const g = gapCount(); if (g.n) add('gaps', 45, '🧱', `Your wall ring has ${g.txt} gap${g.n > 1 ? 's' : ''}`, () => showGaps()); }
  if (!LES && shutIn()) add('noGate', 88, '🚪', (hasGate() ? 'A walled yard has no gate' : 'Your wall has no gate') + ': people inside can\'t get out', () => showNoGate());
  { const n = unhoused().length, c = campCap(), eb = world.buildings.filter((b) => isHousing(b) && !b.burnt && (b.res || []).length < cap(b));   /* 3D.30 housing */
    if (n && eb.length) add('emptyBeds', 55, '🛏', `${eb.reduce((a, b) => a + cap(b) - (b.res || []).length, 0)} empty bed${eb.length > 1 || cap(eb[0]) - (eb[0].res || []).length > 1 ? 's' : ''}: choose who moves in`, () => showResidents(eb[0]));
    else if (c && n > c) add('campFull', 65, '⛺', `Camp is over capacity: ${n}/${c}. Build housing`, () => { bCat = 'live'; showBuild(); }); }
  const rough = S.sv.filter((q) => q.sleeping === 'rough').length; if (rough >= 2) add('beds', 40, '🛏', `${rough} survivors sleep rough: build a Shelter`, () => { bCat = 'live'; showBuild(); });
  for (const k of ['food', 'water']) if (E[k].full && E[k].net > .2) add('full' + k, 30, '📦', `${RES_TITLE[k]} storage is full: build Storage${S.rank >= 3 ? ' or hold a Trade Caravan' : ''}`, () => showResource(k));
  const q = RANK_REQ[S.rank];
  const ws = bOf('workshop')[0]; if (ws) { const r = Object.entries(RESEARCH).find(([k, x]) => !researched(k) && researched(x.need) && (S.rp || 0) >= x.rp && S.mat >= resMat(k)); if (r) add('res', 25, '🔬', `Research ready: ${r[1].name}`, () => showBuildingInfo(ws, 'research')); }
  if (S.rank >= 2 && !(S.posts || []).length && S.sv.some((q) => isFighter(q)) && S.mat >= POST_COST) add('post', 22, '🛡️', 'Build a guard post: a fighter on watch draws zombies away from your workers', () => { closeP(); startTool({ kind: 'post' }); });   /* V2.45 */
  if (S.day >= 4 && Date.now() - exportedAt(SLOT - 1) > 7 * 864e5) add('backup', 15, '💾', 'No backup this week: export one (Safari can clear old site data)', () => showBackup());   /* V2.42 */
  const day = S.day, mute = S.advMute || {}; return T.filter((t) => mute[t.key] !== day && (S.stage >= 2 || t.pri >= 70)).sort((a, b) => b.pri - a.pri);   /* during the opening goals only serious issues */
}
function layoutTop() {   // the left menu and the alerts sit just under the plaque, whatever its height
  const pl = $('plaque'), w = $('world'); if (!pl || !w) return; const y = Math.round(pl.getBoundingClientRect().bottom - w.getBoundingClientRect().top + 6);
  for (const id of GLASS ? ['alerts'] : ['lmenu', 'alerts']) { const e = $(id); if (e && e.style.top !== y + 'px') e.style.top = y + 'px'; }   /* 3D.28 Glass: the menu is the bottom tab bar */
  if (GLASS) { const ck = $('clock'), y2 = ck && ck.offsetParent ? Math.round(ck.getBoundingClientRect().bottom - w.getBoundingClientRect().top + 6) : y, g = $('gauge'), h = $('btnHome'), bt = $('bottom'); const U = UI_U; if (g) g.style.top = Math.round(y2 / U) + 'px'; if (h) h.style.top = Math.round(y2 / U + 44) + 'px'; if (bt && !HUD_B) bt.style.top = Math.round(y2 / U + 102) + 'px'; { const nt = nStack('nTop'); if (nt && g) nt.style.top = Math.round((g.getBoundingClientRect().bottom - w.getBoundingClientRect().top + 8) / U) + 'px'; }   /* 3D.159 the news hangs just under the Renown chip, however tall the clock is */ if (bt && HUD_B) bt.style.setProperty('top', Math.round(Math.max(y2 / U + 50, w.getBoundingClientRect().height * .44 / U - bt.offsetHeight / 2)) + 'px', 'important'); }   /* 3D.159 the dock stays at mid-height, but never above the bottom of the Renown chip (it covered Renown on a short screen) */   /* 3D.159 these are drawn at --u: their top is in their own pixels */   /* the right column hangs off the clock card, so tips and notifications under the mission card never push it down */
}
function advisorUpdate() {
  if (GLASS) { const e0 = $('adv'); if (e0) e0.style.display = 'none'; alertHub(); return; }
  const el = $('adv'); if (!el) return; if (!OPTS.advisor) { el.style.display = 'none'; layoutTop(); return; }
  const t = advisorTips()[0]; advShown = t || null; if (!t) { el.style.display = 'none'; layoutTop(); return; }
  el.style.display = 'flex'; const txt = `${t.icon} ${t.text}`; if (el.dataset.k !== t.key || el.firstChild.textContent !== txt) { el.dataset.k = t.key; el.firstChild.textContent = txt; } layoutTop();
}
function showObjective() {
  const o = currentObjective(); if (!o) { showGoals(); return; }
  endBuildMode(true); closeP(); $('it').textContent = 'OBJECTIVE';
  const [c, g] = o.prog, pct = Math.round(100 * Math.min(1, c / (g || 1)));
  $('ib').innerHTML = `<div class="card"><div style="font-size:24px;color:var(--gold)">${esc(o.name)}</div><div style="font-size:20px">${esc(o.desc)}</div>`
    + (g > 1 ? `<div class="gbar" style="position:relative;height:10px;background:#1d242b;border-radius:5px;margin:6px 0"><i style="position:absolute;left:0;top:0;bottom:0;width:${pct}%;background:#7fd35a;border-radius:5px"></i></div><div class="sm">${c}/${g}</div>` : '')
    + (o.how ? `<div class="sm" style="margin-top:4px">${esc(o.how)}</div>` : '') + (o.reward ? `<div class="sm" style="color:var(--good)">Reward: ${o.reward}</div>` : '') + '</div>'
    + (o.reqs.length ? `<div class="card">${o.reqs.map((r) => `<div class="row" style="gap:6px"><span style="width:22px;color:${r.ok ? '#7fd35a' : '#ff8a7a'}">${r.ok ? '✔' : '✘'}</span><span class="sp">${esc(r.label)}${r.detail ? ` <small style="color:var(--muted)">· ${esc(r.detail)}</small>` : ''}</span></div>`).join('')}</div>` : '')
    + `<div class="row" style="gap:6px">${o.spots.length ? '<button class="act" id="oShow" style="flex:1">📍 Show on map</button>' : ''}${o.act ? `<button class="act go" id="oAct" style="flex:1">${esc(o.act.label)}</button>` : ''}</div><button class="act" id="oAll">All goals</button>`;
  showPanel();
  if ($('oShow')) $('oShow').onclick = () => { closeP(); shToTown(); showObjMarks(o.spots); const p = o.spots[0]; centerOn(p.x, p.y); };
  if ($('oAct')) $('oAct').onclick = () => o.act.fn(); $('oAll').onclick = showGoals;
}
function drawObjMarks() {
  gapMarksTick(); if (!objMarks) return; if (performance.now() > objMarks.until) { objMarks = null; return; }
  const t = performance.now() / 1000, pulse = .5 + .5 * Math.sin(t * 5);
  for (const sp of objMarks.spots) { const w = sp.live ? sp.live.w : sp; if (sp.live && (sp.live.hp <= 0)) continue;
    if (sp.edge) {   /* 3D.618: a gap on the lines: its own line glows, the tile behind it faintly */
      const e = sp.edge, a = project(e.x, e.y), b = e.s === 'v' ? project(e.x, e.y + 1) : project(e.x + 1, e.y); ctx.save(); tilePath(sp.x, sp.y); ctx.fillStyle = `rgba(255,225,69,${.08 + .1 * pulse})`; ctx.fill();
      ctx.lineCap = 'round'; ctx.strokeStyle = `rgba(255,225,69,${.65 + .35 * pulse})`; ctx.lineWidth = Math.max(5, TWs() * .09); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore();
      statusTag((a.x + b.x) / 2, (a.y + b.y) / 2 - 10 - 4 * pulse, sp.label === 'gate' ? 'GATE' : 'GAP', '#ffe38a'); continue; }
    const tx = Math.floor(w.x), ty = Math.floor(w.y); ctx.save(); tilePath(tx, ty); ctx.fillStyle = `rgba(255,225,69,${.18 + .2 * pulse})`; ctx.fill(); ctx.strokeStyle = '#ffe145'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
    const p = project(tx + .5, ty + .5); statusTag(p.x, p.y - TWs() * .32 - 6 * pulse, sp.label.toUpperCase(), '#ffe38a'); }
}
function questFlash() { const q = $('quest'); if (!q) return; q.classList.remove('qDone'); void q.offsetWidth; q.classList.add('qDone'); objMarks = null; }
/* The menus tidied (owner, 24 Dec: "some menus are still cluttered"): Goals in the phone look. What can be done now, today and this week, one line each with
   what it gives; the long lists (first steps, legacy goals, the Signal, the founders' legacy) are one row each with a count and open in place. */
const goalsOpen = {};
function goalsPhone() {
  goalsTick(); legacyCheck();
  const ch = `<i class="phChv">${phG('ch', 14)}</i>`, sec = (t) => `<div class="phSec">${t}</div>`, grp = (x) => (x ? `<div class="phCard">${x}</div>` : ''), tick = '<b class="go">✔</b>';
  const line = (t, v, dim) => `<div class="phR gSub${dim ? ' dim' : ''}"><span class="k">${t}</span><span class="v">${v}</span></div>`;
  const doneRow = (n) => (n ? line(`${n} done`, tick, true) : '');   /* 25 Dec (Sik Fai, on the picture: "Yes, build it"): what is finished is one line; what is left keeps its own */
  const fold = (id, ic, t, v, inner, sub) => `<div class="phR gFold${goalsOpen[id] ? ' open' : ''}" data-fold="${id}" role="button" aria-expanded="${!!goalsOpen[id]}"><span class="ic">${ic}</span><span class="${sub ? 'tx' : 'k'}">${sub ? `<b>${t}</b><small>${sub}</small>` : t}</span><span class="v">${v}</span>${ch}</div><div class="gIn"${goalsOpen[id] ? '' : ' hidden'}>${inner}</div>`;
  const claims = (L, set, t) => (L || []).filter((g) => set[g.id]).sort((a, b) => (a.claimed ? 2 : a.done ? 0 : 1) - (b.claimed ? 2 : b.done ? 0 : 1)).map((g) => { const d = set[g.id];
    return `<div class="phR tall${g.claimed ? ' dim' : ''}"><span class="ic">${d.icon}</span><span class="tx"><b>${d.desc(g.n)}</b>${g.claimed ? '' : `<small>${rewardText(d.reward)}</small>`}</span>${g.claimed ? `<span class="v">${tick}</span>` : g.done ? `<button class="act go" data-claim="${t}:${g.id}">Claim</button>` : `<span class="v">${Math.min(Math.floor(goalProgress(g, set)), g.n)}/${g.n}</span>`}</div>`; }).join('');
  const gi = S.guide || 0, st = S.stage || 0, all = [{ desc: 'Build a Rain Barrel', done: st >= 1 }, { desc: 'Defeat 3 Walkers', done: st >= 2 }, ...GUIDE.map((g, i) => ({ desc: g.desc, done: st >= 2 && i < gi, g }))], nDone = all.filter((q) => q.done).length;
  const cur = all.find((q) => !q.done), wait = cur && cur.g && S.guideW && lesOK();   /* the next step is held for a lesson */
  const now = (cur && !wait ? `<div class="phR tall gNow${goalsOpen.now ? ' open' : ''}"${cur.g ? ` data-fold="now" role="button" aria-expanded="${!!goalsOpen.now}"` : ''}><span class="ic">🎯</span><span class="tx"><b>${cur.desc}</b>${cur.g ? `<small>⚙ ${cur.g.parts} · 🪵 ${cur.g.parts * 2} · ★ ${cur.g.ren}</small>` : ''}</span>${cur.g ? `<span class="v">How?</span>${ch}` : ''}</div>${cur.g ? `<div class="gIn"${goalsOpen.now ? '' : ' hidden'}><div class="phPad">${cur.g.tip}</div></div>` : ''}` : '')
    + (S.mission ? `<div class="phR"><span class="ic">⚔</span><span class="k">${S.mission.desc}</span><span class="v">${Math.floor(S.mission.progress)}/${S.mission.goal}</span></div>` : '');
  const left = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); return Math.max(1, Math.ceil((m - n) / 36e5)); }, G = S.goals || {};
  const leg = LEGACY.filter((g) => !(S.legacy || {})[g.id]).map((g) => { const [a, b] = g.prog(); return line(g.desc, `${Math.min(a, b)}/${b}`); }).join('') + doneRow(legacyDone()) + line('Difficulty', `${DF().icon} ${DF().name}${modTag()}`, true);
  const tower = world.buildings.some((b) => b.type === 'radio'), need = [S.signalAgain ? ['The radio can call again', S.day >= S.signalAgain, `Day ${S.signalAgain}`] : [`Haven level ${finalLvl()}`, (S.lvl || 1) >= finalLvl(), `Now ${S.lvl}`], [`${LEGACY_NEED} legacy goals`, legacyDone() >= LEGACY_NEED, `${legacyDone()}/${LEGACY_NEED}`], ['Radio Tower on air', radioOk(), tower ? 'No power' : 'None']];
  if (wpDoor()) need.pop(); else need.push(['One proof to read', wpProofs() >= 1, 'None']);   /* 29 Dec: nothing to read, nothing to broadcast; door to door needs no tower (21e) */
  const sig = S.won ? `<div class="phPad">${S.won.ln ? 'Held' : 'Convoy'} on day ${S.won.day}. Score ${S.won.score}.</div>` : S.finale ? `<div class="phPad">${S.finale.ln ? `Wave ${S.finale.wave} of ${LNW.waves}.` : `Hold out until dawn after night ${FINALE_NIGHTS}.`}</div>`
    : need.map(([t, ok, v]) => line(t, ok ? tick : v, ok)).join('') + `<div class="phPad">${lnWord('Then the broadcast: one night, three waves.', 'Then door to door: three waves of guards.', `Then call the convoy: ${FINALE_NIGHTS} horde nights, and the ending.`)}</div>`;
  const end = !S.won && ((S.lvl || 1) >= finalLvl() || !!S.finale), sigRow = fold('sig', '📻', 'The Signal', S.won ? 'Done' : S.finale ? (S.finale.ln ? `Wave ${S.finale.wave}/${LNW.waves}` : `Night ${S.finale.night}/${FINALE_NIGHTS}`) : `${need.filter((q) => q[1]).length}/${need.length}`, sig);   /* 27 Dec (playtest): at the last level nothing said how the story ends; the Signal moves up to Now */
  const T = trophyList(), sv = legacySaved(), lq = lqSum(), lqD = lq && Object.keys((S.lq || {}).done || {}).length, gifts = (S.lvGifts || []).length;
  /* 24 Dec: the level's bar and its deeds, one row that opens the level screen */
  const lvRow = lq ? `<div class="phR tall" id="lvOpen" role="button"><span class="ic">⬆</span><span class="tx"><b>Level ${(S.lvl || 1) + 1}</b><small>${gifts ? 'A gift is waiting' : `${Math.min(lqD, lvPlan(lq.to || S.lvl + 1).need)}/${lvPlan(lq.to || S.lvl + 1).need} deeds`}</small></span><span class="v">${(rankConds() || []).every((r) => r.ok) ? 'Ready' : `${Math.floor(lq.tot)}/${lq.bar}`}</span>${ch}</div>` : '';
  $('ib').innerHTML = `<div class="phSet phGoals">${signalReady() ? '<button class="act go phWide" id="gSignal">' + lnBtn() + '</button>' : ''}`
    + (now || lvRow || end ? sec('Now') + grp((end ? sigRow : '') + now + lvRow) : '') + sec(`Today · ${left()} h`) + grp(claims(G.daily, GOALS_DAILY, 'd')) + sec('This week') + grp(claims(G.weekly, GOALS_WEEKLY, 'w'))
    + sec('Long run') + grp((nDone < all.length ? fold('first', '🧭', 'First steps', `${nDone}/${all.length}`, all.filter((q) => !q.done).map((q) => line(q.desc, '')).join('') + doneRow(nDone)) : '')
      + fold('leg', '🏅', 'Legacy goals', `${legacyDone()}/${LEGACY.length}`, leg, 'Each ★ 15 ⚙ 10')
      + (end ? '' : sigRow)
      + `<div class="phR" id="trOpen" role="button"><span class="ic">🏆</span><span class="k">Trophies</span><span class="v">${T.filter((t) => t.n > 0).length}/${T.length}</span>${ch}</div>`
      + (legacyReady() ? `<div class="phR" id="legOpen" role="button"><span class="ic">🌳</span><span class="k">Founders' legacy</span><span class="v">Ready</span>${ch}</div>` : fold('found', '🌳', "Founders' legacy", 'Level 15', `<div class="phPad">For your next town: 2 people, an heirloom, perks.${sv ? ` Saved: ${esc(sv.from)}.` : ''}</div>`))) + '</div>';
  showPanel('Goals'); const ib = $('ib');
  ib.querySelectorAll('[data-fold]').forEach((r) => { r.onclick = () => { const k = r.dataset.fold, o = goalsOpen[k] = !goalsOpen[k], x = r.nextElementSibling; r.classList.toggle('open', o); r.setAttribute('aria-expanded', o); x.hidden = !o; if (o) x.scrollIntoView({ block: 'nearest' }); }; });
  ib.querySelectorAll('[data-claim]').forEach((el) => { el.onclick = () => { const back = panelBack, bt = $('pBack').dataset.t, y = ib.scrollTop, [t, id] = el.dataset.claim.split(':'), g = ((t === 'd' ? G.daily : G.weekly) || []).find((q) => q.id === id); claimGoal(g, t === 'd' ? GOALS_DAILY : GOALS_WEEKLY); showGoals(); if (back) { panelBack = back; $('pBack').style.display = 'block'; if (bt) $('pBack').dataset.t = bt; } ib.scrollTop = y; }; });
  { const lo = $('lvOpen'); if (lo) lo.onclick = () => { showUpgrade('rank'); panelBack = showGoals; $('pBack').style.display = 'block'; $('pBack').dataset.t = 'Goals'; }; }
  $('trOpen').onclick = () => { showWallet(showGoals); $('pBack').dataset.t = 'Goals'; }; { const lo = $('legOpen'); if (lo) lo.onclick = showLegacy; } { const gs = $('gSignal'); if (gs) gs.onclick = () => { closeP(); convoyAsk(); }; }
}
function showGoals() {
  endBuildMode(true); closeP(); if (phoneOn()) return goalsPhone(); $('it').textContent = 'GOALS'; const gi = S.guide || 0;
  const first = [['Water', 'Build a Rain Barrel', S.stage >= 1], ['First Blood', 'Defeat 3 Walkers', S.stage >= 2]];
  const rows = first.map(([n, d, ok]) => `<div style="opacity:${ok ? .6 : 1}">${ok ? '✔' : '▶'} <b>${n}</b> — ${d}</div>`).join('')
    + GUIDE.map((g, i) => { const done = S.stage >= 2 && i < gi, cur = S.stage >= 2 && i === gi && !(S.guideW && lesOK()); return `<div style="opacity:${done ? .6 : cur ? 1 : .45};${cur ? 'border:1px solid #ffe38a;border-radius:4px;padding:3px;margin:2px 0' : ''}">${done ? '✔' : cur ? '▶' : '·'} <b>${g.name}</b> — ${g.desc}${cur ? `<br><small>${g.hint}</small><br><small>Reward: +${g.parts} scrap, +${g.parts * 2} wood, +${g.ren} Renown</small>` : ''}</div>`; }).join('');
  legacyCheck(); const lg = `<div class="card" style="margin-top:8px"><b>🏅 Legacy goals</b> <span class="sm">${legacyDone()}/${LEGACY.length} · ${DF().icon} ${DF().name}${modTag()}</span>${LEGACY.map((g) => { const d = (S.legacy || {})[g.id], [a, b] = g.prog(); return `<div style="opacity:${d ? .6 : 1}">${d ? '✔' : g.icon} <b>${g.name}</b> — ${g.desc} <span class="sm">${d ? 'day ' + d : Math.min(a, b) + '/' + b}</span></div>`; }).join('')}<div class="sm">Each: +15 Renown, +10 scrap.</div></div>
    <div class="card"><b>📻 The Signal</b><div class="sm">${S.won ? `The convoy came on day ${S.won.day}. Score ${S.won.score}. The town is yours to keep building.` : S.finale ? `Final stand under way: night ${S.finale.night} of ${FINALE_NIGHTS}. Hold out until dawn after night ${FINALE_NIGHTS}.` : `${S.signalAgain ? `The radio can call again from day ${S.signalAgain}. Finish` : `Reach Haven level ${finalLvl()} and finish`} ${LEGACY_NEED} legacy goals, build a Radio Tower with a running Generator, then call for the convoy: ${FINALE_NIGHTS} nights of hordes, then the ending and your score. (Level ${S.lvl || 1}/${finalLvl()} · ${legacyDone()}/${LEGACY_NEED} goals · ${radioOk() ? '📻 radio on air' : world.buildings.some((b) => b.type === 'radio') ? '📻 radio needs power' : '📻 no Radio Tower yet'})`}</div>${signalReady() ? '<button class="act go" id="gSignal" style="width:100%">' + lnBtn() + '</button>' : ''}</div>`;
  $('ib').innerHTML = goalsHtml() + (gi >= GUIDE.length ? lg + rows : rows + lg) + trophyCard() + legacyCard() + (S.mission ? `<br><b>Mission:</b> ${S.mission.name} — ${S.mission.desc} (${Math.floor(S.mission.progress)}/${S.mission.goal})` : '') + '<br><button class="act" id="gLog">📜 Event log</button>';
  showPanel(); $('gLog').onclick = showLog; { const tb = $('trOpen'); if (tb) tb.onclick = showTrophies; } { const lo = $('legOpen'); if (lo) lo.onclick = showLegacy; } $('ib').querySelectorAll('[data-claim]').forEach((el) => { el.onclick = () => { const [t, id] = el.dataset.claim.split(':'), G = S.goals || {}, g = (t === 'd' ? G.daily : G.weekly || []).find((q) => q.id === id); claimGoal(g, t === 'd' ? GOALS_DAILY : GOALS_WEEKLY); showGoals(); }; }); const gs = $('gSignal'); if (gs) gs.onclick = () => { closeP(); convoyAsk(); };
}
function logEvent(t, lvl = 'routine') { if (!t || /^★ RENOWN|^Goal complete:|^\+\d+ SCRAP · mission/.test(t)) return;   /* skip echoes of toasts */ S.log = S.log || []; const last = S.log[S.log.length - 1]; if (last && last.t === t) return; S.log.push({ d: S.day, h: S.hour, t: String(t), l: lvl }); if (S.log.length > 60) S.log.splice(0, S.log.length - 60); }
let logOnlyKey = false;
function logPhone() {   /* 3D.368 (W249, W270): the Event log like the phone's notification history */
  const L = (S.log || []).slice().reverse().filter((e) => !logOnlyKey || e.l === 'critical' || e.l === 'important'), ch = `<i class="phChv">${phG('ch', 14)}</i>`;
  const day = (d) => d === S.day ? 'Today' : d === S.day - 1 ? 'Yesterday' : `Day ${d}`, groups = [];
  L.forEach((e) => { const g = groups[groups.length - 1]; if (g && g.d === e.d) g.r.push(e); else groups.push({ d: e.d, r: [e] }); });
  const hh = (e) => String(e.h).padStart(2, '0') + ':00';   /* the hour shows once for the rows that share it */
  groups.forEach((g) => { g.r = logRows(g.r); });   /* a sign and a few words; the same news is one row (13d-log-lines.js). A tap shows the full lines */
  const same = (a) => String(a || '').replace(LOG_LEAD, '').replace(/\.$/, '');   /* nothing more to say: no second line */
  const full = (g) => { if (g.all.length === 1 && same(g.e.t) === same(g.t)) return ''; const T = new Map(), one = new Set(g.all.map(hh)).size === 1, r = g.q.r;
    if (r && r[2].names && g.who.length > 2) { for (const e of g.all) { const w = [r[2].one(r[0].exec(e.t) || [])].flat(), A = T.get(hh(e)) || []; T.set(hh(e), [...new Set([...A, ...w])]); } return [...T].map(([h, a]) => `<small class="also">${one ? '' : `<b>${h}</b> `}${esc(a.join(', '))}</small>`).join(''); }
    g.all.forEach((e) => { T.set(e.t, [...new Set([...(T.get(e.t) || []), hh(e)])]); }); return [...T].map(([t, at]) => `<small class="also">${one ? '' : `<b>${at.join(', ')}</b> `}${esc(t)}</small>`).join(''); };
  const row = (g, i, R) => `<div class="phR lg${g.l === 'critical' ? ' crit' : g.l === 'important' ? ' imp' : ''}" role="button"><span class="t">${i && hh(R[i - 1].e) === hh(g.e) ? '' : hh(g.e)}</span><span class="ei">${esc(g.ic)}</span><span class="k">${esc(g.t)}${full(g)}</span>${g.n > 1 ? `<span class="n">×${g.n}</span>` : ''}</div>`;
  $('ib').innerHTML = `<div class="phSet phLog"><div class="phSeg">${[[0, 'All'], [1, 'Important']].map(([k, t]) => `<button data-lf="${k}" class="${+logOnlyKey === k ? 'on' : ''}">${t}</button>`).join('')}</div>`
    + (groups.length ? groups.map((g) => `<div class="phSec">${day(g.d)}</div><div class="phCard">${g.r.map(row).join('')}</div>`).join('') : `<div class="phCard" style="margin-top:14px"><div class="phR"><span class="k dim">Nothing yet</span></div></div>`)
    + `<div class="phSec">Town</div><div class="phCard"><div class="phR" id="logBak" role="button">${phSI('save', '#3fae7c')}<span class="k">Backup this town</span>${ch}</div></div></div>`;
  showPanel('Event log');
  $('ib').querySelectorAll('[data-lf]').forEach((b) => { b.onclick = () => { logOnlyKey = b.dataset.lf === '1'; showLog(); }; });
  $('ib').querySelectorAll('.phR.lg').forEach((r) => { r.onclick = () => r.classList.toggle('open'); });
  $('logBak').onclick = () => showBackup();
}
function showLog() {
  endBuildMode(true); closeP(); if (phoneOn()) return logPhone(); $('it').textContent = 'EVENT LOG';
  const L = (S.log || []).slice().reverse().filter((e) => !logOnlyKey || e.l === 'critical' || e.l === 'important'), C = document.documentElement.classList.contains('cozy') ? { critical: '#b85a47', important: '#a8682a' } : { critical: '#ff9a84', important: '#ffe08a' };
  $('ib').innerHTML = `<div class="row" style="gap:6px;margin-bottom:6px"><button class="act" id="logFilt" style="flex:1">${logOnlyKey ? 'Showing: alerts + important' : 'Showing: everything'}</button><button class="act" id="logSlow" style="flex:1">1× in fights: ${OPTS.fightSlow ? 'ON' : 'OFF'}</button></div><div class="row" style="gap:6px;margin-bottom:6px"><button class="act" id="logLights" style="flex:1">Night lights: ${OPTS.nightLights ? 'ON' : 'OFF (faster)'}</button><button class="act" id="logAdv" style="flex:1">Town advisor: ${OPTS.advisor ? 'ON' : 'OFF'}</button></div><button class="act" id="logBak" style="width:100%;margin-bottom:6px">💾 Backup this town</button>`
    + (L.length ? L.map((e) => `<div style="padding:2px 0;border-bottom:1px solid ${document.documentElement.classList.contains('cozy') ? '#e2cfb0' : '#3e4a56'}${e.l === 'routine' || !e.l ? ';opacity:.8' : ''}"><small style="color:var(--muted)">Day ${e.d} · ${String(e.h).padStart(2, '0')}:00</small> <span style="color:${C[e.l] || 'inherit'}">${e.l === 'critical' ? '⚠ ' : ''}${esc(e.t)}</span></div>`).join('') : '<small>Nothing yet.</small>');
  $('logFilt').onclick = () => { logOnlyKey = !logOnlyKey; showLog(); }; $('logSlow').onclick = () => { fightSlowSet(!OPTS.fightSlow); showLog(); }; $('logLights').onclick = () => { OPTS.nightLights = !OPTS.nightLights; saveOpts(); showLog(); }; $('logAdv').onclick = () => { OPTS.advisor = !OPTS.advisor; saveOpts(); advisorUpdate(); showLog(); }; $('logBak').onclick = () => showBackup();
  showPanel();
}
function stageCheck() { if (S.stage === 1 && S.kills >= 3 && !lesHold()) { S.stage = 2; S.guide = 0; questFlash(); renownGain(10, 'Goal complete'); firstGift('walkers'); say('Goal complete!'); guideSkipDone(); if (phoneOn() && S.hv && !S.hvOff && !S.introOff) hvDone('fight', null, !!(S.tut && S.tut.lead)); guideIntro(); } }   /* 3D.618 (fresh-player check): the four's "we got all three" was never sent: the next ask closed First Blood quietly */
/* 17 Dec (owner: "if tutorial think like learning to build. We should stop the game and make the player learn it step by step."): a lesson.
   When one of the four asks for something to build in The Haven (an ask with Show me into Build), the game stops and a coach card at the top
   walks the player through it one tap at a time: Build, the building, Build on its page, the lit spot, Build to place it (walls: the fence,
   a line, Confirm). Only the ringed thing can be tapped; the rest is dimmed. The step is read from what is on screen, so a wrong turn just
   shows the step again. Placing it ends the lesson: a last card says the people take it from here, and Play starts the clock again.
   Skip puts the ask back on the chat head (Show me as before). Each ask teaches once (S.lesK). Tips off or the chat off: no lessons.
   Under a webdriver (the tests) lessons are off unless window.ZH_LES = 1. Check: tools/qa/lesson_check.js */
const lesOn = () => !!LES && (!LES.run || !!LES.end);   /* the clock stops; not while the lesson's fight is on (LES.run) */
const LES_OWN = ['move', 'demo', 'gear', 'lead', 'clean', 'burn', 'fever', 'policy', 'fightset'];   /* lessons that are not a building or Explore */
const lesB = (k) => { if (LES_OWN.includes(k)) return k; const T = HV[k]; return T && T.show && T.show[0] === 'build' && T.show[1] ? T.show[1] : T && T.show && T.show[0] === 'explore' ? 'explore' : null; };   /* 17 Dec (owner: "tutorial is needed for the explore"): Explore is taught the same way */
const lesExp = () => LES && LES.b === 'explore';
const lesLead = () => { leadsTidy(); const L = (S.leads || []).find((l) => VM_P[l.dest] && EXP_DEFS[l.dest] && !expLocked(l.dest)); return L || null; };
function lesCan() {
  if (typeof navigator !== 'undefined' && navigator.webdriver && !window.ZH_LES) return null;
  if (!phoneOn() || titleOn || S.introOff || S.hvOff || S.cut || S.won || S.sh || sel || modalOpen || lockOn() || lootOn() || (S.sc && S.sc.cur) || (typeof CMD !== 'undefined' && CMD && !(S.hv && S.hv.cur === 'lead'))) return null;   /* 3D.618: never start a lesson in the middle of placing (it threw the placement away) */
  const H = S.hv, k = H && H.cur; if (!k || !lesB(k) || (H.doneK || {})[k] || (S.lesK || {})[k]) return null;
  if (!fdOn() && !H.msgs.some((m) => m.k === k && m.a)) return null;   /* the ask has come in */
  if (fdGuest && S.fd && S.fd.gate) return null;   /* the first morning: first the one at the gate, then the next lesson */
  if (lesB(k) === 'barrel' ? (S.stage || 0) >= 1 : false) return null;
  if (lesB(k) === 'hq' && !campOpen()) return null;
  if (k === 'move' && !lesMoveB()) return null;
  if (k === 'demo' && !world.buildings.length) return null;
  if (k === 'gear' && !(lesFighter() && (S.inv || {}).bat && S.inv.jacket)) return null;
  if (k === 'lead') { lesHorde(); if (!cmdCan() || !S.z.some((z) => z.tut && z.hp > 0) || S.z.some((z) => z.tut && z.mode === 'appear')) return null; }   /* they have to be up and on their feet first */
  { const w = lesB(k), wd = w.startsWith('wall:') && Wd.WALL_DEFS[w.slice(5)]; if (wd && !canPay(bCost(wd))) return null; }   /* a piece of fence is paid for at once: the lesson waits for the wood */
  if (LES_X[k] && !LES_X[k].can()) return null; if (!['camp', 'start', 'gate', 'lead'].includes(k) && !lesCalm() || k === 'gate' && !lesSafe()) return null;   /* asked for just before dark, or an attack has come: the lesson waits */
  if (lesB(k) === 'explore' && (S.trip || !lesLead())) return null;   /* a trip needs a lead on the map: the lesson waits for one */
  return k;
}
function lesTick() {
  if (testHas() || gtCtl() || ctOn()) return;   /* a playable test, or a drive in the truck: no lessons over it */
  if (LES) { lesDraw(); return; }
  const k = lesCan(); if (!k) return;
  LES = { k, b: lesB(k) }; if (fdOn()) { if (k === 'camp') LES.quick = 1; if (k === 'lead') LES.fn = 1; } if (k === 'move') { const mb = lesMoveB(); LES.tb = mb; LES.x0 = mb.x; LES.y0 = mb.y; LES.r0 = mb.rot | 0; centerOn(mb.x + mb.w / 2, mb.y + mb.h / 2); } if (k === 'gear') { LES.tb = lesFighter(); uTab = 'stats'; centerOn(LES.tb.w.x, LES.tb.w.y); } if (k === 'lead') LES.z = S.z.filter((z) => z.tut && z.hp > 0); if (LES_X[k]) LES_X[k].go(); if (LES.b === 'explore' && !hasApp('explore')) appInstall('explore'); S.hvShow = null; const H = S.hv; H.head = 0; hvHead(); const r = $('hvRing'); if (r) r.remove();
  endBuildMode(true); closeP(); if (LES.b.startsWith('wall:')) lesFenceView(); if (typeof SFX === 'function') SFX('pop'); lesDraw();
}
function lesStop(skip) {
  const L = LES; LES = null; ['lesCard', 'lesRing', 'lesSpot'].forEach((id) => { const e = $(id); if (e) e.remove(); });
  if (!L) return; if (L.quick && sel) endBuildMode(true); if (L.b === 'demo' && sel && sel.kind === 'demolish') endBuildMode(true); (S.lesK = S.lesK || {})[L.k] = 1; if ((L.b.startsWith('wall:') && sel && sel.kind === 'wall' || L.b === 'outpost' && sel)) endBuildMode(true); if (L.k === 'gear' || LES_X[L.k]) closeP(); if (L.k === 'gear' && !skip) lesGearRest(); if (!skip && (LES_OWN.includes(L.k) || L.k === 'gate')) hvDone(L.k); lesNow();
  if (L.k === LES_FENCE && S.tut && S.tut.fence) lesFenceBack();
  else if (skip && HV[L.k] && HV[L.k].aside) hvDone(L.k, null, 'skip');   /* skipped: the goal it sat beside comes back; how? stays in Messages */
  if (skip) { const H = S.hv; if (H && H.cur === L.k && !(H.doneK || {})[L.k] && !(L.k === 'lead' && fdOn())) { H.head = 1; hvHead(); } }
  saveGame();
}
function lesPlaced() { if (!LES || LES.end) return; if (LES.quick) { SFX('chime'); endBuildMode(true); return lesStop(false); } LES.end = 1; (S.lesK = S.lesK || {})[LES.k] = 1; saveGame(); if (typeof SFX === 'function') SFX('chime'); lesDraw(); }   /* the site is marked: the last card */
const lesWall = () => LES && LES.b.startsWith('wall:');
const lesTool = () => LES && (LES.b === 'move' || LES.b === 'demo');
const lesName = () => { if (lesExp()) return 'Squad'; if (LES.b === 'move') return LES.tb ? DEFS[LES.tb.type].name : 'Building'; if (LES.b === 'demo') return 'Demolish'; if (LES_END[LES.b]) return LES_END[LES.b][0]; const it = bItem(LES.b); return it ? it.name : DEFS[LES.b] ? DEFS[LES.b].name : LES.b; };
const lesPanel = () => $('infoPanel') && $('infoPanel').classList.contains('show');
function lesStep() {   /* [n, of, words, the element or a {x, y, w, h} box to ring, may the map be tapped] */
  const nm = lesName();
  if (lesExp()) {   /* Explore: the map, a place with a lead, Plan a trip, Send squad */
    const open = lesPanel() && expOpen;
    if (open && $('expGo')) return [4, 4, 'Tap Send squad', $('expGo')];
    if (open && $('vmGo')) return [3, 4, 'Tap Plan a trip', $('vmGo')];
    if (open && $('ib').querySelector('.vmMap')) { const L = lesLead(), pin = L && $('ib').querySelector(`[data-vm="${L.dest}"]`); return [2, 4, L ? `Tap ${VM_SHORT[L.dest] || EXP_DEFS[L.dest].name}` : 'Tap a place', pin && (pin.querySelector('.vmDot') || pin)]; }
    return [1, 4, 'Tap Explore', $('mExp') && ($('mExp').querySelector('.dkI') || $('mExp'))];
  }
  if (LES.quick) return fdStep();
  if (LES.b === 'move') {   /* the building, Move, a new spot, turn it, Build */
    const b = LES.tb;
    if (sel && sel.kind === 'building' && moving === b) {
      const away = preview && (preview.x !== LES.x0 || preview.y !== LES.y0), turned = ((sel.rot | 0) & 3) !== (LES.r0 & 3);
      if (!away) return [3, 5, 'Tap any open spot for it', null, 1];
      if (!preview.ok) return [3, 5, "That spot won't work. Try another", null, 1];
      if (!turned) return [4, 5, 'Tap ↻ to turn it', $('rotBuild')];
      return [5, 5, 'Tap Build to put it there', $('yesBuild')];
    }
    if (lesPanel() && $('bMove') && selected && selected.ref === b) return [2, 5, 'Tap Move', $('bMove')];
    if (lesPanel()) closeP();   /* another building's page: back to the map */
    return [1, 5, `Tap the ${nm}`, lesFoot(b), 1];
  }
  if (LES.b === 'demo') {   /* Build, Demolish, a building, then take it down or keep it */
    if (sel && sel.kind === 'demolish') { if (demoPick) { LES.picked = 1; return [4, 4, 'Tap it again to take it down, or Done to keep it', $('noBuild'), 1]; } return [3, 4, 'Tap any building', null, 1]; }
    if (LES.picked) { lesPlaced(); return [4, 4, '', null]; }
    if (lesPanel() && $('bDemo')) return [2, 4, 'Tap Demolish', $('bDemo')];
    return [1, 4, 'Tap Build', $('mBuild') && ($('mBuild').querySelector('.dkI') || $('mBuild'))];
  }
  if (LES.b === 'gear') return lesGearStep();
  if (LES.b === 'lead') return lesLeadStep();
  if (LES_X[LES.b]) return LES_X[LES.b].step();
  if (lesWall()) {
    if (sel && sel.kind === 'wall') return edgePlan.size ? [4, 4, LES.b === 'wall:gate' ? 'Tap Confirm' : 'Tap Confirm, or add more first', $('yesBuild'), 1] : [3, 4, LES.b === 'wall:gate' ? 'Tap a piece of the fence for the gate' : 'Tap an empty line by the fence', null, 1];
    if (lesPanel() && $('bMain')) { const t = hvBuildTile(LES.b); if (t) return [2, 4, `Tap ${nm}`, t]; const f = hvBuildFold(LES.b); return [2, 4, `Tap ${nm}`, f && $('ib').querySelector(`[data-chip="${f}"]`)]; }
    return [1, 4, 'Tap Build', $('mBuild') && ($('mBuild').querySelector('.dkI') || $('mBuild'))];
  }
  if (sel && sel.kind === 'building' && sel.type === LES.b) {
    if (preview && preview.ok) return [5, 5, 'Tap Build to place it', $('yesBuild')];
    if (!LES.spot) LES.spot = LES.b === 'hq' && S.campAt && Wd.placementCheck(world, S.campAt.x, S.campAt.y, DEFS.hq, null).ok ? { x: S.campAt.x, y: S.campAt.y } : suggestSpot(LES.b);   /* only where the camera looks first */
    return [4, 5, preview && !preview.ok ? "That spot won't work. Try another" : LES.b === 'barrel' || LES.b === 'hq' ? 'Tap any spot inside the fence' : 'Tap any open spot', null, 1];   /* 23 Dec (owner: "the tutorial should not lock where the building will go"): no lit tile, no snapping; any open spot */
  }
  if (lesPanel() && $('bdGo')) return [3, 5, 'Tap Build', $('bdGo')];
  if (lesPanel() && $('bMain')) { const t = hvBuildTile(LES.b); if (t) return [2, 5, `Tap ${nm}`, t]; const f = hvBuildFold(LES.b); return [2, 5, `Tap ${nm}`, f && $('ib').querySelector(`[data-chip="${f}"]`)]; }
  return [1, 5, 'Tap Build', $('mBuild') && ($('mBuild').querySelector('.dkI') || $('mBuild'))];
}
function lesDraw() {
  if (!LES) return; const T = HV[LES.k]; let c = $('lesCard'); if (!c) { c = document.createElement('div'); c.id = 'lesCard'; document.body.appendChild(c); } c.dataset.k = LES.k;
  const hide = lesCardUp(); c.style.display = hide ? 'none' : ''; { const r0 = $('lesRing'); if (r0) r0.style.display = hide ? 'none' : ''; } if (hide) return;   /* a card on top: the lesson waits under it */
  if (LES.end) {
    const sig = 'end'; ['lesRing', 'lesSpot'].forEach((id) => { const e = $(id); if (e) e.remove(); });
    if (c.dataset.sig !== sig) { c.dataset.sig = sig; c.className = 'end';
      c.innerHTML = `<div class="lsDone"><i>✓</i><b>${LES_END[LES.b] ? esc(lesName()) : LES.b === 'demo' ? "That's Demolish" : esc(lesName()) + (LES.b === 'move' ? ' moved' : lesExp() ? ' sent' : lesWall() ? ' is up' : ' marked')}</b></div><div class="lsSub">${LES_END[LES.b] ? LES_END[LES.b][1] : LES.b === 'move' ? 'Moving is free.' : LES.b === 'demo' ? 'You get half the wood and scrap back.' : lesExp() ? 'They come back even with the game closed.' : LES.b === 'hq' ? 'They build it. You just point.' : LES.k === LES_FENCE && lesFenceMore() ? `${lesGaps()} left. Close the fence before the first boss night.` : LES.k === LES_FENCE && !findGaps(1).length ? 'No gaps left.' : lesWall() ? LES.b === 'wall:gate' ? 'Your people can go in and out.' : 'Zombies have to break it to get in.' : 'They build it. You just point.'}</div><button class="act go" id="lesPlay">Play</button>`;
      $('lesPlay').onclick = () => lesStop(false); }
    return;
  }
  const [n, of, words, tg, map] = lesStep(), sig = `${n}|${words}`; if (LES.end) return;   /* the step itself can end the lesson (Demolish: Done) */
  if (c.dataset.sig !== sig) { c.dataset.sig = sig; c.className = LES.low ? 'low' : '';
    if (LES.n0 == null) LES.n0 = n; const say = n === LES.n0, skip = '<button id="lesSkip">Skip</button>';   /* 25 Dec (Sik Fai, less text: "Yes, build it"): who asks speaks on the first step only; after it, just what to tap */
    c.innerHTML = `${say ? `<div class="lsTop">${hvFace(hvBy(T.who), 34)}<span class="lsAsk">${esc(hvBy(T.who))}: ${esc(T.t)}</span>${skip}</div>` : ''}<div class="lsStep${say ? '' : ' one'}"><span class="lsN">${n}/${of}</span><b>${esc(words)}</b>${say ? '' : skip}</div>${LES.run && !TK ? `<div class="lsSub">Tap the next zombie to send them at it.${LES.fn && FD_PICK[S.fd.pick] ? ' ' + FD_PICK[S.fd.pick].sub : ''}</div>` : ''}`;
    $('lesSkip').onclick = () => { if (LES && LES.b === 'burn' && lesPile()) { const x = document.querySelector('#eventModal button[data-i="1"]'); if (x) x.click(); } endBuildMode(true); closeP(); { const k = LES && fdOn() && LES.k; lesStop(true); if (k) fdSkip(k); } }; }
  if (map && n === 4 && !lesWall() && !lesTool() && LES.spot && !LES.cen) { LES.cen = 1; const d = DEFS[LES.b]; centerOn(LES.spot.x + d.w / 2, LES.spot.y + d.h / 2); }
  if ((n === 2 || LES.b === 'gear') && tg && tg.scrollIntoView && LES.sc !== sig) { LES.sc = sig; tg.scrollIntoView({ block: LES.b === 'gear' ? 'center' : 'nearest' }); }
  if ((LES_X[LES.b] || LES.b === 'move') && lesPanel() && tg && tg.scrollIntoView && (LES.scN || 0) < 20) { const a = tg.getBoundingClientRect(); if (a.top < c.getBoundingClientRect().bottom || a.bottom > innerHeight - 8) { LES.scN = (LES.scN || 0) + 1; tg.scrollIntoView({ block: 'center' }); } }   /* the ringed thing always shows, also after the page redraws itself */
  const q = tg && (tg.getBoundingClientRect ? tg.getBoundingClientRect() : { left: tg.x, top: tg.y, width: tg.w, height: tg.h });
  LES.box = q && q.width ? q : null; LES.map = !!map; LES.el = tg && tg.getBoundingClientRect ? tg : null;
  let r = $('lesRing'); if (!LES.box) { if (r) r.remove(); return; }
  if (!r) { r = document.createElement('div'); r.id = 'lesRing'; document.body.appendChild(r); }
  const isBox = !!map && !LES.el; r.classList.toggle('spot', isBox); r.classList.toggle('open', isBox);   /* a button keeps the plain ring, even when the map can be tapped too */
  Object.assign(r.style, { left: q.left - 5 + 'px', top: q.top - 5 + 'px', width: q.width + 10 + 'px', height: q.height + 10 + 'px' });
}
const lesViews = () => !!LES && !LES.end && LES.b === 'lead' && !CMD;   /* 2 Jan (Sik Fai: "the zooming is not working" in the first night): the lesson still asks for Take command, and two fingers zoom, one looks around; a tap does nothing */
function lesGate(e) {   /* while a lesson is on, only the ringed thing (or the map, on the map step) and the coach card take a tap */
  if (!LES || gtCtl() || ctOn() || !e.isTrusted && !window.ZH_LES_GATE || lesCardUp()) return; const t = e.target; if (t && t.closest && t.closest('#lesCard')) return;
  if (e.type === 'pointerup' && (pointers.has(e.pointerId) || (TK && TK.fin && TK.fin.id === e.pointerId))) return;   /* 2 Jan: a finger the map or the stick already has must be let go there, or it stayed behind unseen: the stick kept running and every later pinch counted three fingers */
  if (LES.end) { e.stopPropagation(); e.preventDefault(); return; }
  if (lesViews() && t === cv) return;
  if ((LES.map && (t === cv || t.tagName === 'CANVAS')) || (sel && t && t.closest && t.closest('#confirmBar'))) return;   /* placing: the map step takes the map; the bar (Build, Confirm, Cancel) always works */
  if (LES.run && t && t.closest && t.closest('#cmdPanel, #cmdPill, #sl')) return;   /* the lesson's fight: the whole command bar works */
  if (!LES.look && LES.el && t && LES.el.contains && LES.el.contains(t)) return;
  const b = LES.box, pt = e.touches ? e.touches[0] || e.changedTouches && e.changedTouches[0] : e, x = pt && pt.clientX, y = pt && pt.clientY;
  if (b && x != null && x >= b.left - 6 && x <= b.left + b.width + 6 && y >= b.top - 6 && y <= b.top + b.height + 6) { if (LES.look && e.type === 'click') { e.stopPropagation(); e.preventDefault(); lesPlaced(); } return; }   /* LES.look: something to read, a tap on it goes on */
  e.stopPropagation(); e.preventDefault();
}
if (typeof window !== 'undefined') { ['pointerdown', 'pointerup', 'click', 'touchstart'].forEach((ev) => window.addEventListener(ev, lesGate, { capture: true, passive: false })); setInterval(lesTick, 250); }
/* 17 Dec (owner: "let's not just have the camp build automatically at the beginning ... There is only one camp so it will disappear from the build menu when it's built"):
   a town that starts through Hello with the lessons on has no camp at first (S.campAt keeps where the farm meant it). The Camp is in Build, under Shelter,
   only while the town has no camp and no camp site; Marcus asks for it, the lesson teaches Build with it, and once it stands the water comes next. */
const campOpen = () => !hqB() && !(S.sites || []).some((q) => DEFS[q.type] && DEFS[q.type].role === 'hq');
function campLesson() { return phoneOn() && !S.introOff && !S.hvOff && !!S.sc2 && !(typeof navigator !== 'undefined' && navigator.webdriver && !window.ZH_LES); }
function campBuilt(b) { if (!S.campAt || !b || DEFS[b.type].role !== 'hq') return; S.campAt = null; banner('⛺ THE CAMP IS UP'); if (S.hv) hvDone('camp'); }
/* 23 Dec (owner: "We should also teach them about demo and moving the building and rotating also"): once the water is in, Ben asks to move the barrel
   (tap it, Move, any new spot, ↻ to turn it, Build) and then Marcus shows Demolish (Build, Demolish, tap a building, then take it down or Done to keep it;
   the camp is never taken down in the lesson). Only with the lessons on (lesOK); the first fight waits for both, done or skipped. */
function lesOK() { return phoneOn() && !S.introOff && !S.hvOff && !(typeof navigator !== 'undefined' && navigator.webdriver && !window.ZH_LES); }
/* 23 Dec (owner: "For building that is in the tutorial, do not show the building in the build menu until the player built it through the tutorial because the player
   might be able to build it ahead of time"): in a town that began with the camp lesson (S.lesNew) and with the lessons on, a building a lesson teaches stays out of
   Build until its ask comes in; after that it stays. Older towns, tips off: everything shows. */
const LES_TEACH = (() => { const m = { library: 'Train Up', lounge: 'Train Up' }; for (const [k, T] of Object.entries(HV)) { const t = T.show && T.show[0] === 'build' && T.show[1]; if (t && t !== 'hq' && !m[t]) m[t] = k; } return m; })();
function lesHid(k) { const a = LES_TEACH[k], H = S.hv; return !!a && !!S.lesNew && lesOK() && S.day < LES_OPEN && !(H && (H.sent[a] || (H.doneK || {})[a])) && !(a === LES_FENCE && S.day >= 2 && !findGaps(1).length /* 25 Dec: no fence lesson comes for a closed fence, so the fence is in Build */); }
const lesDoneK = (k) => !!((S.hv && S.hv.doneK || {})[k] || (S.lesK || {})[k]);
const lesMoveB = () => bOf('barrel').find((b) => !b.burnt) || null;
function lesFoot(b) { if (!b) return null; const pts = [project(b.x, b.y), project(b.x + b.w, b.y), project(b.x + b.w, b.y + b.h), project(b.x, b.y + b.h)], xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), c = cv.getBoundingClientRect(), hgt = (Math.max(...xs) - Math.min(...xs)) * .9;
  return { x: c.left + Math.min(...xs), y: c.top + Math.min(...ys) - hgt, w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) + hgt }; }   /* the building's ground and its height above it */
/* 23 Dec (owner: "Do a tutorial about combat also. Let the player learn how to equip weapon. Give out some bat and weak armor to learn and then add a small
   horde of zombie to let the player take command to attack them."): after Demolish, two more lessons, in new towns only (the first fight, stage 1).
   gear: Lena finds two Baseball Bats and two Work Jackets (they replace the bat the first fight used to give); the player puts one of each on a fighter
   (the fighter, Gear, Weapon, the bat, Clothing, the jacket) and the other fighter takes the rest.
   lead: by day, five weak Walkers come up north of the town; the clock stops while the player learns Take command (the red button, All, a zombie), then
   runs for the fight itself (LES.run) and the last card comes when all five are down. The goal "Defeat 3 Walkers" waits for the lesson (lesHold), and the
   old first-fight text is only sent when the lessons are off or two days have gone by. Check: tools/qa/combat_lesson_check.js */
const LES_HORDE = 5;
const LES_END = { gear: ['Armed and ready', 'To change gear, tap anyone, then Gear.'], lead: ["That's Take command", 'Look for the red button at every attack.'],
  outpost: ['Outpost built', 'A shooter goes up when needed. Tap it to pick who.'],
  get policy() { return [POLICIES[policy()].name, 'Change it any day: Town, then Policy.']; }, get fightset() { return [`Fall back at ${S.retreat}%`, 'Below that health, they leave the fight.']; },
  get clean() { return ['On their way', `Bodies go to ${S.burn && S.burn.st ? 'the furnace at the Fuel Still' : 'the ring of stones outside the fence'}.`]; }, burn: ['Up in smoke', 'Everyone feels better once the bodies burn.'], get fever() { return LES && LES.none ? ['Three days in bed', 'Pickles break the fever. Greenwater has them, once they like you.'] : LES && LES.med ? ['Medicine given', 'It helps. Pickles break the fever: Greenwater has them.'] : ['Pickles given', 'The fever should break by morning.']; } };
const lesHold = () => lesOK() && S.stage === 1 && !!S.tut && !S.tut.fight && !lesDoneK('lead') && S.day <= (S.tut.d1 || S.day) + 2;   /* two days at most: a lesson that cannot start never holds the town back */
const lesFighter = () => { const L = cmdFighters().filter((q) => !insideBuilding(q) && !(q.eq && q.eq.weapon === 'bat')); return L.find((q) => q.job === 'Guard') || L[0] || null; };
function lesGearGift() { S.gifts = S.gifts || {}; S.gifts.walkers = 1; stashAdd('bat', 2); stashAdd('jacket', 2); }
function lesGearRest() {   /* the other fighter takes the second bat and jacket, if they are better than what they have */
  for (const q of cmdFighters()) for (const id of ['bat', 'jacket']) if ((S.inv || {})[id] && itemScore(ITEMS[id]) > itemScore(itemOf(q, ITEMS[id].slot))) equip(q, id);
}
function lesBody(o) { const p = project(o.w.x, o.w.y), c = cv.getBoundingClientRect(), r = Math.max(26, .45 * tapTW()); return { x: c.left + p.x - r, y: c.top + p.y - CHAR_H * TWs() * .5 - r, w: r * 2, h: r * 2 }; }   /* what a tap on a person or a zombie reaches (cmdTap) */
function lesTapUnit(px, py) {   /* the gear lesson's first tap: only the ringed fighter, never the chooser */
  const u = LES.tb, p = project(u.w.x, u.w.y); if (Math.hypot(px - p.x, py - (p.y - CHAR_H * TWs() * .5)) < Math.max(34, .6 * tapTW())) unitPanel(u);
}
function lesGearStep() {   /* the fighter, Gear, Weapon, the bat, Clothing, the jacket */
  const u = LES.tb, nm = u.name.split(' ')[0], on = (k) => u.eq && u.eq[k] === (k === 'weapon' ? 'bat' : 'jacket'), q = (x) => $('ib').querySelector(x);
  if (on('weapon') && on('armor')) { lesPlaced(); return [6, 6, '', null]; }
  if (!lesPanel() || !selected || selected.ref !== u) { if (lesPanel()) closeP(); return [1, 6, `Tap ${nm}`, lesBody(u), 1]; }
  if (uTab !== 'gear') return [2, 6, 'Tap Gear', q('[data-tab="gear"]')];
  const slot = on('weapon') ? 'armor' : 'weapon', id = slot === 'armor' ? 'jacket' : 'bat', n = slot === 'armor' ? 5 : 3;
  if (q(`[data-equip="${id}"]`)) return [n + 1, 6, `Tap the ${ITEMS[id].name}`, q(`[data-equip="${id}"]`)];
  if (q('[data-gearcancel]')) return [n, 6, 'Tap Back', q('[data-gearcancel]')];
  return [n, 6, slot === 'armor' ? 'Now tap Clothing' : 'Tap the weapon slot', q(`[data-slot="${slot}"]`)];
}
function lesHorde() {   /* five weak Walkers just north of the town; once, or again if a reload lost them */
  if (fdNight() || S.z.some((z) => z.tut && z.hp > 0)) return; const B = Wd.BUILD, cx = Math.floor((B.x0 + B.x1) / 2); let n = 0;
  for (let i = 0; i < 40 && n < LES_HORDE; i++) { const x = cx + [0, 1, -1, 2, -2, 3, -3, 4][i % 8], y = B.y0 - 1 - Math.floor(i / 8); if (!Wd.walkable(world, x, y, true) || !nearTown({ x: x + .5, y: y + .5 })) continue;
    spawn(x, y, 'walker'); const z = S.z[S.z.length - 1]; z.tut = 1; z.pw *= .6; z.hp = z.max = Math.round(z.max * .8); z.stateTicks = 20 + n * 6; n++; }
}
function lesLeadStep() {   /* Take command, All, a zombie, then the fight */
  const left = LES.z.filter((z) => z.hp > 0 && S.z.includes(z)), F = cmdFighters();
  if (!left.length || (LES.run && (!F.length || tick - LES.t0 > (LES.fn ? 10800 : 7200)))) { lesPlaced(); return [4, 4, '', null]; }   /* all down; nobody left to lead, or two minutes gone: it never hangs */
  if (LES.run && tkOn() && !LES.went) { const l = tkLead(); if (l && !LES.w0) LES.w0 = { ...l.w }; if (l && dist(l.w, LES.w0) > 1.2) LES.went = 1; else return [2, 3, 'Drag the stick to run', $('sl') && $('sl').querySelector('.stk'), 1]; }
  if (LES.run) return [TK ? 3 : 4, TK ? 3 : 4, LES.fn ? `The first night: ${left.length} of ${FD_HORDE} left` : `Beat them all: ${left.length} left`, null, 1];
  if (!CMD) { cmdPill(cmdCan()); return [1, stickOn() ? 3 : 4, 'Tap Take command', $('cmdPill')]; }
  if (F.some((q) => q.cmd && q.cmd.order)) { LES.run = 1; LES.t0 = tick; return lesLeadStep(); }
  if (TK) { LES.run = 1; LES.t0 = tick; return lesLeadStep(); }   /* the stick: nothing to pick first, so the fight is on */
  const P = $('cmdPanel'); if (!cmdSel().length) return F.length > 1 ? [2, 4, F.length === 2 ? 'Tap All to pick both' : 'Tap All to pick them', P && P.querySelector('[data-c="all"]')] : [2, 4, `Tap ${F[0] ? F[0].name.split(' ')[0] : 'your fighter'}`, P && P.querySelector('[data-c^="team:"]')];
  const m = F[0].w, z = LES.tz && LES.tz.hp > 0 ? LES.tz : (LES.tz = left.sort((a, b) => dist(a.w, m) - dist(b.w, m))[0]); if (!LES.cen) { LES.cen = 1; centerOn(z.w.x, z.w.y); }
  return [3, 4, 'Tap a zombie to attack it', lesBody(z), 1];
}
