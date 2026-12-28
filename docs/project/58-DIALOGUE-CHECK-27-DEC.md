# Zombie Haven: dialogue check, 27 Dec 2026 (build 3D.743)

> Owner, 27 Dec: "Run a review and check on all existing dialogue and text of the survivor. Check to see if they make sense and consistency in style and language. Audit every conservation to make sure they sound human. Do this minimum 3 times and with an auditor"

302 lines changed. Three full passes: (1) sense, facts and grammar; (2) a separate auditor read every conversation and listed 36 points, all fixed; (3) everything read again for style and each survivor's voice. A second, fresh auditor then checked the finished build: two real problems and eleven small ones, all fixed. Two more audits followed, each time it was joined with the newer live builds; the last one found nothing that had to be fixed.

**What was wrong**
1. **Level 6 to 19.** The two earlier checks had polished the first days; many later scenes were still short riddles. They are now whole, ordinary sentences.
2. **Papers found on trips showed our own working notes** ("Owner, 2 Dec, 07:34 ... Approved", "The pay-off: ..."). `tools/story/papers_json.py` now keeps only the paper and what the four say about it.
3. **Facts that did not agree.** The outbreak was in March in one place and October in another (now October). Ben's seeds came from a shed and from a loft (now the loft). June had told everybody and had told nobody. "Last week" was said on day 2.
4. **Mixed British and American English.** Now American everywhere, as the place and the item names already were (armor, neighbor, elevator, Defense).
5. **Lines said by a stand-in** (when somebody is gone) now follow the speaker: Lena types in lower case, the others do not (`hvVox` in `13-goals-advisor.js`).

**The rules for any new line** are in `56-DIALOGUE-CHECK-22-DEC.md`; add: American spelling, and one fact in one place.

The papers' own changes are in `25-STORY-FILES.md` (spelling, plain American words, clear place names, Tyler is nine).

## Level 6 to 19: the story in town

| Before | After |
|---|---|
| It's your town. How do we eat? | It's your town. What should everyone eat? |
| ok i'll say it. what if it's the cans | ok i'm just going to say it. what if it's the canned food? the hunger, the bodies that never rot. all of it |
| It's a guess. I'm not burying a year of food on a guess. | That's only a guess, Lena. I'm not throwing away a year of food because of a guess. |
| Then eat from the garden first, and open cans only when it runs short. It costs us nothing. | Then let's eat from the garden first, and only open cans when it runs short. It doesn't cost us anything. |
| Major Okafor, Quarantine Command. Routine check. Line up, sleeves up. | Major Okafor, Quarantine Command. This is a routine check. Line up and roll up your sleeves. |
| "Major Okafor, Quarantine Command. Routine check. Line up, sleeves up." | "Major Okafor, Quarantine Command. This is a routine check. Line up and roll up your sleeves." |
| Then I write that down too. | Then I write down that you said no. |
| Fill it in by Friday. Every settlement gets one. | Fill in that form by Friday. Every settlement gets one. |
| And nobody crosses the wire. The valley is closed. | And nobody goes past the wire. The valley is closed. |
| Marcus. Look at the date. | Marcus, I'm at the Foundry. Look at the date on this can. It was packed twelve days ago. |
| That's a misprint. | That has to be a misprint. |
| It's on every can in the crate | It's the same on every can in the crate. |
| Keep looking, then. | Then keep looking around. Be careful. |
| There's a line running out back. I can hear it. | There are drums of Freshlock out back, and I can hear a canning machine running. |
| Your farmer's nosy. Yes, we can them. People are hungry. You're welcome. | Your farmer was snooping around our yard. Yes, we fill the cans here. People are hungry, and we feed them. You're welcome. |
| Crows went through every bed last night. Every one but these two. | The crows ate from every garden bed last night, except these two. |
| maybe they're full | maybe they were full |
| Fussy birds. | Maybe. It's strange, though. They didn't even land on them. |
| army supply truck in the ditch at the checkpoint. same farmer on the pack as on our cans | there's an army supply truck in the ditch by the checkpoint. the farmer on these ration packs is the same one that's on our cans |
| dead quartermaster had a document case | there was a dead officer in the cab with a case full of papers. one of them is a contract |
| That contract is dated eleven years ago. | Lena, look at the date on it. That contract is eleven years old. |
| so the army ate it before anybody. and now the army's got us fenced in | so the army was eating this stuff before any of us were. and now they've got us fenced in |
| Bring it home. All of it. | Bring all of those papers home. |
| We're forty cans short in the store. Third time. | We're forty cans short in the store again. That's the third time. |
| Tracks go out to the old fence. Small boots. | I found small boot prints going out to the old fence. Somebody's been digging there. |
| The ones with the red stamp are the strongest. I've been burying them. | That was me. I've been burying the cans with the red stamp, because those are the strongest. |
| How would you know that? | The strongest what? How would you know that? |
| Because I worked at Helix. I helped make what's in them. | Because I used to work at Helix. I helped make what's in them. |
| you watched us eat it. | and you just sat there and watched us eat it? |
| There was nothing else to eat. I buried the worst and gave you the rest. | There was nothing else to eat. I buried the worst ones and gave you the rest. |
| A year. You said nothing for a year. | We've lived with you for a year, Amy. You never said a word. |
| At the camp they beat a man half to death for a Sunnyside badge. I wanted to live. | At the camp they nearly beat a man to death because he had a Sunnyside badge. I was scared. |
| It's called Freshlock. It builds up in you. It doesn't hurt you while you're alive. It's what you become after. Past a certain amount, when you die, of anything, you get up. | It's called Freshlock. It builds up in your body, and it doesn't hurt you while you're alive. But once there's enough of it in you, you get up again after you die. It doesn't matter what you die of. |
| I need to know how much each of you ate. Before all this. | We've all had a year of it. What matters is how much you ate before that. |
| Hardly any. We grew our own. | Hardly any. My family grew our own food. |
| some. when mum was working | some. mostly when my mom was working late |
| Canteen lunch. Every working day. Eleven years. | I had lunch in the company cafeteria every workday, for eleven years. |
| ...Then you're past it, Marcus. | ...Then you already have enough of it in you, Marcus. |
| Meaning what. | Enough for what? |
| Meaning when you die, you get up. Unless we find something that clears it. | Enough that you'll get up again when you die. Unless we find something that clears it out of you. |
| We know, hon. We tried telling people the first month. They laughed. Then they stopped answering. | We saw the photo of that contract. We already knew it was the cans. We told some people in the first month, but they laughed at us. After that we kept quiet, and I'm not proud of it. |
| Prove it. | I got the photo of your contract. That's one old piece of paper. Prove it. |
| everybody dies of something | saw your photo about the cans. everybody dies of something |
| One old army contract won't do it. They won't take our word either. We need the company's own paper. | Nobody believes us. One old army contract isn't enough. We need papers from the company itself. |
| Ben. Put a bar across this frame. On the outside. | Ben, I need you to put a bar across my door tonight. On the outside. |
| Marcus... | On the outside? Marcus... |
| On the outside, Ben. | Yes, on the outside. Please. |
| If I die in my sleep, I get up. If that happens, you put me down. | Lena, if I die in my sleep, I'll get up again. If that happens, I need you to put me down. |
| You. Not Ben. Don't let it be Ben. He'd never get over it. | It has to be you. Don't let Ben do it. He'd never get over it. |
| ok. | don't talk like that |
| ok, marcus. | ...ok. i promise |
| so do we sell them? like rook does? your call. | so what do we do with all these cans? do we keep selling them, now that we know what's in them? it's your call |
| Everyone here ate what I ate. Do we tell them? | Everyone here has eaten the same cans as me. Do we tell them what it does? |
| A year I've done this and never once asked why. | Almost everyone who died this year got back up, and we had to put them down. I never once asked why. |
| There's a man out there. Walking with them. | There's a man out there, and he's walking with the zombies! |
| they're not touching him | they're not even touching him |
| Is that... the farmer off the label? | Is that... the farmer from the label on the cans? |
| He's eaten so much of it they take him for one of theirs. | It is. He's eaten so much of it that they think he's one of them. |
| It's my uncle's seed. I can't be the one to say. You say. | It's my uncle's seed, so I can't decide this on my own. What do you think we should do with those beds? |
| These were in the loft. I planted two beds from them, the second day. | Remember the bags of seed I found in the loft? I planted two beds with them on our second day here. |
| The two beds the crows wouldn't touch. It's these. | They're the two beds the crows wouldn't touch. |
| This one's sat on the windowsill a month. Not a mark on it. | I picked a bean from them a month ago and left it on the windowsill. It still looks like I picked it today. |
| He wrote that the week it all started. | This contract was up there too. My uncle was growing for Sunnyside. He wrote that note on it the week it all started. |
| Best empty field I ever dug. | I dug both beds up today. I'm hungry already, but I feel better about it. |
| This barrel's a hundred years old. My family's kept it going the whole time. Gran's rule: never eat anything that can't spoil. | This pickle barrel is a hundred years old, and my family has kept it going the whole time. My gran's rule is to never eat anything that can't go bad. |
| It's alive. Bacteria. They're eating the Freshlock. | It's alive! There are bacteria in here, and they're eating the Freshlock. |
| A bite puts a dead mouth's worth of it into you at once. That's the fever. The pickles eat it before it takes hold. | When a zombie bites you, a lot of Freshlock gets into your blood at once. That's what the fever is. The pickles eat it before it can do any harm. |
| Marcus. A jar a day. Starting now. | Marcus, I want you to eat a jar a day, starting today. |
| How long? | A whole jar? For how long? |
| Months. I don't know. Eat. | Months, maybe. I don't know yet. Please just eat them. |
| Would it work on the ones already walking? | Would it work on people who have already turned? |
| Not like this, hon. You'd need it far stronger. | Not like this, no. You'd need something much stronger. |
| Six of them, over the east wall. They went straight for the papers. Never touched the food. | Six people climbed over the east wall last night. They went straight for our papers and didn't touch the food. |
| one dropped his phone | one of them dropped his phone |
| On his phone, to him | A message on the thief's phone |
| Got it. My name's on this. Good. | I found the memo where Helix says nobody tested the cans past eight years. My name is on it, right next to Dr. Voss's. |
| amy? | amy? are you ok? |
| Later. | Not really. I'll tell you about it later. |
| got it. 'do not say zombie. say product issue.' unreal | got their files. there's a rule in here that says 'do not say zombie. say product issue.' unreal |
| that's why they never stopped. cans are the only money left. and they sell them past the wire under a new name | and they never stopped making it, because cans are worth more than money now. they even sell them outside the valley under a different name |
| Photograph all of it. | Take photos of every page. |
| Wash your hands. Not for them. For you. | Please wash your hands before breakfast, everyone. You too, Lena. |
| yes mum | yes mom |
| I'm not your mother. Wash. | I'm not your mom. But yes, wash them. |
| saw a deer eating a can lid. we're not eating deer | i just saw a deer trying to eat the lid of a can |
| Is it OK? | Oh no. Is it okay? |
| the deer's fine. the lid's not | the deer's fine. the lid isn't |
| First real tomatoes 🍅 No labels on them. | Our first real tomatoes 🍅 And they didn't come out of a can! |
| ben. send one | ben i need one right now |
| Wash them first. | Wash it first, please. |
| Ten levels. I didn't think we'd see one. | I didn't think we'd last a week out here. Look at this place now. |
| marcus is being sentimental | aww marcus is getting sentimental |
| Stay in sight of the wall. | Then stay close to the wall today. |
| She runs. Mostly. | The pickup is running again. Mostly. |
| which means no | so that's a no |
| Mostly. | I said mostly. |
| Pickle count: ${Math.floor((typeof S === 'object' && S.pickles) / 41)}. Ben, stop eating them. | We only have ${((n) => n + (n === 1 ? ' jar' : ' jars'))(Math.floor((typeof S === 'object' && S.pickles) / 41))} of pickles left. Ben, please stop eating them. |
| Medicinal. | It's medicine, Amy! |
| Planted an apple tree. Someone here will eat from it. | I planted an apple tree this morning. One day somebody here will pick an apple from it. |
| that takes like 5 years | doesn't that take like 5 years |
| Then we stay 5 years. | Then I guess we're staying for 5 years. |
| sunnyside's billboard is still smiling at us | the farmer on sunnyside's billboard is still smiling at us |
| I keep counting the years in my head. Stop me. | I keep thinking about all the years I worked for them. I can't stop. |
| Amy. Eat something. | Come and have breakfast with us, Amy. |
| Come sit. I'll talk about tomatoes. | You can sit next to me. I'll tell you all about my tomatoes. |
| Almost there. Rest tonight. | We're almost there. Everyone should get some rest tonight. |
| Kettle's on. | Good idea. I'll make us all some tea. |
| Every time it rains the road is mud. We could put gravel down. | Every time it rains, our roads turn to mud. Should we put some gravel down? |
| The gravel's done well. There's enough stone now to pour concrete. | The gravel has held up well, and now we have enough stone for concrete. Should we pour it? |
| Heard you dug a hole. Gran says come to supper. | I heard you buried all your cans. That can't have been easy. Gran says you should all come over for dinner 🌿 |

## The first days and the goals

| Before | After |
|---|---|
| Build → Wood Fence or Gate, then tap or drag along the lines round the town and press Confirm. Most zombies come from the north. A broken piece turns to rubble and is repaired automatically. | Build → Wood Fence or Gate, then tap or drag along the lines around the town and press Confirm. Most zombies come from the north. A broken piece turns to rubble and is repaired automatically. |
| Tap Build, then Wood Fence or Gate. Drag along the lines round your town, then Confirm. Ten pieces will do for now. | Tap Build, then Wood Fence or Gate. Drag along the lines around your town, then Confirm. Ten pieces will do for now. |
| Set it off, and the dead go and shout at the car instead of your walls. | Set it off, and the dead will go for the car instead of your walls. |
| tap it and set it off. they'll go and shout at the car instead of our fence | tap it and set it off. they'll all go for the car instead of our fence |
| Good. Now you know how. | That's better. And we got some of the wood back. |
| They look through the pockets too. Sometimes there is something we can use. | Whoever goes checks the pockets too. Sometimes there's something in there we can use. |
| A jar of pickles breaks it overnight. Medicine helps, but it does not break it. | A jar of pickles cures it overnight. Medicine helps them hang on, but it won't cure it. |
| One of those nights will go badly. How hurt should we be before we fall back? | One of these nights is going to go badly. How badly hurt should we be before we fall back? |
| good idea. it rains all the time out here | does it even rain enough out here |
| That's the one thing this farm was always good for 😅 | All the time! That's the one thing this farm was always good for 😅 |
| I found a bag of seeds in the shed. It's mostly beans. | I found a bag of seeds up in my uncle's loft. It's mostly beans. |
| The garden drinks as much as we do. Can we put up a second rain barrel? | The garden drinks as much water as we do. Can we put up a second rain barrel? |
| Amy, are you labelling the jars again? | Amy, are you labeling the jars again? |
| omg amy used an exclamation mark | omg amy used an exclamation point |
| Then we make it last. Everyone eats a bit less tonight. | Then we make it last. Everyone eats a bit less today. |
| We had to leave him. I still feel awful about it. | We had to leave him. I feel awful about it. |

## Friends, factions and the story scenes

| Before | After |
|---|---|
| The lads on the furnace floor keep talking about you. They're impressed. I'm watching. | The guys on the furnace floor keep talking about you. They're impressed. I'm watching. |
| We asked nicely. Next time we ask in armour. | We asked nicely. Next time we ask in armor. |
| We warned you, Haven. One building sterilised. Get your numbers down. | We warned you, Haven. One building sterilized. Get your numbers down. |
| That lab was expensive. Recovery teams are authorised to be less polite. | That lab was expensive. Recovery teams are now authorized to be less polite. |
| You burnt our chapel. The flock is very upset. The flock is also very large. | You burned our chapel. The flock is very upset. The flock is also very large. |
| Photos by whoever was holding the torch. | Photos by whoever was holding the flashlight. |
| The Foundry has declared war. Expect armoured raids every few days until their Forgemaster falls or you buy a truce. | The Foundry has declared war. Expect armored raids every few days until their Forgemaster falls or you buy a truce. |
| ${q.name} is unhappy, and has been seen at the fence at night talking to someone. Cheer ${q.name} up (a Lounge, a good meal, a bed of their own) before the Hollow talk ${q.name} round. | ${q.name} is unhappy, and has been seen at the fence at night talking to someone. Cheer ${q.name} up (a Lounge, a good meal, a bed of their own) before the Hollow talk ${q.name} into leaving. |
| Riders in road-sign armour block the highway ramp. | Riders in road-sign armor block the highway ramp. |
| hey neighbour 👋 Toll Kings here | hey neighbor 👋 Toll Kings here |
| Riders in road-sign armour block the highway ramp. "This road belongs to the Toll Kings. ${toll} scrap, and your people come and go in peace. Or don't pay, and see what happens." | Riders in road-sign armor block the highway ramp. "This road belongs to the Toll Kings. ${toll} scrap, and your people come and go in peace. Or don't pay, and see what happens." |
| We're sending a cart of veg and blankets | We're sending a cart of vegetables and blankets |
| This is Quarantine Command. Your settlement is now under observation. | We have found you. Your settlement is now under observation. |
| An army truck stops well short of the gate. A soldier in a gas mask reads from a clipboard. "By order of Quarantine Command this settlement is under observation. Keep your sick treated and your dead buried and we get along. Let it rot and we come back with fire." | An army truck stops well short of the gate. A soldier in a gas mask reads from a clipboard. "By order of Quarantine Command this settlement is under observation. Treat your sick and bury your dead, and we'll get along fine. If the infection spreads, we'll come back and burn it out." |
| A Quarantine Command team is at the gate with swabs, clipboards and no sense of humour. Infection stands at ${inf}%. | A Quarantine Command team is at the gate with swabs, clipboards and no sense of humor. Infection stands at ${inf}%. |
| Major Okafor comes in person. "Cleanest town in the district. Command wants to put you on the map as a Safe Zone. You get supplies and one of my people. We get somewhere to point survivors." | Major Okafor comes in person. "You're the healthiest town in the district. Command wants to make you an official Safe Zone. We'd send you supplies and one of my soldiers. In return, we'd have somewhere safe to send survivors." |
| ${q.name} hid it for two days. The bite is deep and it is definitely a bite. And it is healing. No fever, no grey skin, nothing. ${q.name} asks everyone to stop staring. | ${q.name} hid it for two days. The bite is deep and it is definitely a bite. And it is healing. No fever, no gray skin, nothing. ${q.name} asks everyone to stop staring. |
| "You've been so helpful," says the speaker on the van, "that Legal has approved a partnership. You keep your friend. We send supplies, lab results and the serum. Everyone signs nothing." | "You've been so helpful," says the speaker on the van, "that Legal has approved a partnership. You keep your friend. We send supplies, lab results and the serum. And there is nothing to sign." |
| Six people in home-made plate armour clank up to the gate. | Six people in homemade plate armor clank up to the gate. |
| We make weapons and armour, and you look like you could use some. | We make weapons and armor, and you look like you could use some. |
| Six people in home-made plate armour clank up to the gate. Their leader lifts a welding mask. "Forgemaster Hale, from the Foundry, two valleys over. We make weapons and armour, and you look like you could use some. Let's do business." | Six people in homemade plate armor clank up to the gate. Their leader lifts a welding mask. "Forgemaster Hale, from the Foundry, two valleys over. We make weapons and armor, and you look like you could use some. Let's do business." |
| A Foundry carter pulls up with an empty wagon. "New furnace. We need ${w} wood and ${st} stone, and we pay in steel." | A Foundry carter pulls up with an empty wagon. "We're building a new furnace and we need ${w} wood and ${st} stone. We'd pay you in steel for it." |
| You don't have it. The carter sighs and turns the wagon round. | You don't have it. The carter sighs and turns the wagon around. |
| Forgemaster Hale comes in person, without the armour for once. "Two towns are harder to beat than one, so I think we should team up. Sister towns?" | Forgemaster Hale comes in person, without the armor for once. "Two towns are harder to beat than one, so I think we should team up. Sister towns?" |
| Give us ${c} scrap and we'll stop the raids. | Give us ${c} scrap and we'll ${F.war ? 'stop the raids' : 'leave your town alone'}. |
| A travelling medic asks for shelter for the night. | A traveling medic asks for shelter for the night. |
| Defences: | Defenses: |
| I've eaten beans for a year. I can't even taste them any more, and I'm still hungry after. | I've eaten beans for a year. I can't even taste them anymore, and I'm still hungry after. |
| the zombies we killed last week | all the zombies we killed so far |
| They were grey when we killed them. Now look at the colour of them. | They were gray when we killed them. Now look at the color of them. |
| I saw the bite back then, and I didn't tell anyone. | I saw the bite that night at the camp, and I didn't tell anyone until we were on the road. |
| him too? | so moth used to read the ads for sunnyside. for the cans |
| He's been making up for it longer than we have. | And I drove their trucks for eleven years. At least he's spent the whole year trying to make up for it. |
| Denny's been with us a month now. He cooks for everyone 🥒 | Denny's all better now, and he cooks for everyone 🥒 |
| June, from Greenwater: Denny's been here a month. He sends a recipe. | June, from Greenwater: Denny's all better now. He sends a recipe. |
| It's my gran's rule. Never eat anything that can't go bad. We used to tell people, but nobody listened, so I don't bring it up any more. | It's my gran's rule. Never eat anything that can't go bad. We used to tell people, but nobody listened, so I don't bring it up anymore. |
| You want to talk? ${truceCost()} scrap and we'll stop the raids. | You want to talk? ${truceCost()} scrap and we'll ${(facLive('foundry') / {}).war ? 'stop the raids' : 'leave your town alone'}. |
| Everyone's sleeping in the meeting house. Will snores | Everyone's sleeping in the meeting house. My neighbor Will snores 😅 |
| Will is bringing the shovel. He won't put it down | My neighbor Will is bringing his shovel. He won't put it down |

## Papers, photos, calls and messages

| Before | After |
|---|---|
| Be careful with it, it looks old. | Please be careful with it. It looks old. |
| Show me when you get in! I'm making soup | Show me when you have a minute! I'm making soup |
| Mum | Mom |
| fire's out. don't think it's out | they say the fire's out. i don't think it is |
| a mascot changing room | a mascot's locker room |
| Monday 11 March | Monday, October 10 |
| Tuesday 12 March | Tuesday, October 11 |
| Wednesday 13 March | Wednesday, October 12 |
| Thursday 14 March | Thursday, October 13 |
| Friday 15 March | Friday, October 14 |
| Saturday 16 March | Saturday, October 15 |
| Why, what's wrong with it? | Hasn't anyone told them what's in it? |
| I'll explain later. Just please don't eat anything from there. | I don't think so. Please don't eat anything while you're there, Marcus. |
| The new look, built screen by screen. So far: the town screen. Off shows the old look | Off shows the old look |
| Shows what each survivor is doing and flags sliding. Tap Copy log and paste it to me | Shows what each survivor is doing |

## People, fever and town notes

| Before | After |
|---|---|
| Neighbourhood (+1 ♥ per visit) | Neighborhood (+1 ♥ per visit) |
| Barrel's got water in it. | The rain barrel has some water in it now. |
| nothing comes in by itself. learned that the hard way | yeah it won't bring itself in. i waited |
| First beans are up. | Our first beans are ready to pick 🌱 |
| nothing else goes in till someone taps it | it can't hold any more until you tap it and bring it in |
| There was a box of old research notes in the new ${wn}. | I found a box of old research notes in the new ${wn}. |
| ${(other / 'the edge of town').toLowerCase()} on every side. Clear round it, or move the ${DEFS[b.type].name} (tap it, then Move: it's free). | ${(other / 'the edge of town').toLowerCase()} on every side. Clear around it, or move the ${DEFS[b.type].name} (tap it, then Move: it's free). |
| Upgrade cancelled: delivered materials went back to the stockpile. | Upgrade canceled: delivered materials went back to the stockpile. |
| a row with | a fight with |
| ${s.name} isn't as jumpy any more: five hard nights. | ${s.name} isn't as jumpy anymore: five hard nights. |
| ${s.name} stabilised ${q.name} (down twice today: needs a medical bed). | ${s.name} stabilized ${q.name} (down twice today: needs a medical bed). |
| No pickles. Greenwater sells them once they are warm to you. | No pickles. Greenwater sells them once they like you more. |
| The Haven · ${lena ? 'Lena: ' : ''}${n} got up. inside the walls | The Haven · ${lena ? 'Lena: ' : ''}${n} got up again. inside the walls!! |
| After so many losses the survivors hold a vigil. The horde pulls back for a while — rebuild your defences. | After so many losses the survivors hold a vigil. The horde pulls back for a while — rebuild your defenses. |

## What people say out loud

| Before | After |
|---|---|
| S/Gonna be a hot one. | S/Gonna be a long one. |
| B/My knees knew it would rain before I did. | B/My knees say it's going to rain. |
| Bloody rain. | Damn rain. |
| Snow. Brilliant. | Snow. Just great. |
| B/I need a sit-down. Just a short one. | B/I need to sit down. Just for a minute. |
| Not bad. Not bad at all. | We might actually be okay this winter. |
| Today doesn't suck. | I can't believe nobody took this. |
| B/Now that's proper work. | B/Now that's real work. |
| Good luck at the {dest}. | Good luck, all of you. |
| B/I keep reaching for my glasses. Lost them in March. | B/I keep reaching for my glasses. Lost them the week it started. |
| B/Miss my newspaper and coffee. | B/I miss reading the paper with my coffee. |
| Z/Mum would hate my hair right now. | Z/My mom would hate my hair right now. |
| How's the {b} coming? | The {b} turned out well. |
| Slowly. Like everything. | It did. Took us long enough. |

## Trips, strongholds, gear and menus

| Before | After |
|---|---|
| Red lacquered plates laced with blue cord. The honour is not included, the cord is. | Red lacquered plates laced with blue cord. The honor is not included, the cord is. |
| Quiet, reusable, judgemental. | Quiet, reusable, judgmental. |
| Bin lids, but hopeful. | Trash can lids, but hopeful. |
| Not running away. Running towards safety. | Not running away. Running toward safety. |
| Still has a maths book in it. | Still has a math book in it. |
| Sets buildings it hits on fire; a Firefighter Coat and rain help. Still smouldering. | Sets buildings it hits on fire; a Firefighter Coat and rain help. Still smoldering. |
| Goes for workers at the trees and rocks; fences and Agility help. Not a good boy any more. | Goes for workers at the trees and rocks; fences and Agility help. Not a good boy anymore. |
| Hooks a shooter from 2 tiles and paralyses them for about 8 s. Kill it first; Guards often brace and hold. Arms too long, grudge against archers. | Hooks a shooter from 2 tiles and paralyzes them for about 8 s. Kill it first; Guards often brace and hold. Arms too long, grudge against archers. |
| ${downN} of your people are down and the rest are hiding. Greenwater is on the radio: "We can have the truck there in ${bOf('radio').length ? 'half an hour' : 'an hour'}. Two medics in the back, a horn on the roof that the dead can't resist. In two days we'll ask a favour: ${HELP_COST.food} food and ${HELP_COST.water} water." | ${downN} of your people are down and the rest are hiding. Greenwater is on the radio: "We can have the truck there in ${bOf('radio').length ? 'half an hour' : 'an hour'}. Two medics in the back, a horn on the roof that the dead can't resist. In two days we'll ask a favor: ${HELP_COST.food} food and ${HELP_COST.water} water." |
| A favour in two days: ${HELP_COST.food} 🥕 ${HELP_COST.water} 💧 | A favor in two days: ${HELP_COST.food} 🥕 ${HELP_COST.water} 💧 |
| Greenwater says you still owe them a favour. | Greenwater says you still owe them a favor. |
| The streets were clear and nobody was down by the time they got here. "Looks like you managed. No charge this time." They turn the truck round. | The streets were clear and nobody was down by the time they got here. "Looks like you managed. No charge this time." They turn the truck around. |
| ${self ? 'Nobody answered the radio, so they came anyway. ' : ''}${led ? `Horn blaring, they are leading ${led} zombie${led === 1 ? '' : 's'} out of town down the highway` : 'The streets were clear'}, and their medics ${S.truck ? 'are carrying' : 'carried'} ${saved} of your people into care. "Two days from now, we'll come by for that favour." | ${self ? 'Nobody answered the radio, so they came anyway. ' : ''}${led ? `Horn blaring, they are leading ${led} zombie${led === 1 ? '' : 's'} out of town down the highway` : 'The streets were clear'}, and their medics ${S.truck ? 'are carrying' : 'carried'} ${saved} of your people into care. "Two days from now, we'll come by for that favor." |
| "Our truck's outside, horn off this time. We've come for that favour you owe us." | "Our truck's outside, horn off this time. We've come for that favor you owe us." |
| 📻 NO MORE FAVOURS | 📻 NO MORE FAVORS |
| 🚚 GREENWATER CAME FOR THE FAVOUR | 🚚 GREENWATER CAME FOR THE FAVOR |
| That door is blocked: taking the load round to another | That door is blocked: taking the load around to another |
| Prioritise Production | Prioritize Production |
| Two garden plots and a full pantry, but only three people and few scrap. Strong food, weak defence. | Two garden plots and a full pantry, but only three people and few scrap. Strong food, weak defense. |
| The defences finished off the | The defenses finished off the |
| PARALYSED | PARALYZED |
| Not that gate. Going round. | Not that gate. I'll go around. |
| Give one person a weapon and armour | Give one person a weapon and armor |
| In Build, under Defence | In Build, under Defense |
| Armour for every fighter | Armor for every fighter |
| A weapon and armour each | A weapon and armor each |
| now: ${cur ? esc(cur.name) : 'nothing'} · armour ${a} → ${it.def / 0} | now: ${cur ? esc(cur.name) : 'nothing'} · armor ${a} → ${it.def / 0} |
| In the operating theatre, something huge is waiting. | In the operating room, something huge is waiting. |
| Steel, fuel, and the hardest camp on the map. They forged their own armour and their own rules. | Steel, fuel, and the hardest camp on the map. They forged their own armor and their own rules. |
| Sandbags, rifles and the best armoury for miles. They shoot first and do the paperwork later. | Sandbags, rifles and the best armory for miles. They shoot first and do the paperwork later. |
| Blackgate Prison: the guards locked themselves in with the dead. Whoever clears it takes the armoury | Blackgate Prison: the guards locked themselves in with the dead. Whoever clears it takes the armory |
| {who} led them round by the back alleys. | {who} led them around by the back alleys. |
| Run round it for the timber | Run around it for the timber |
| {who} got round before it rolled: {got}. | {who} got around it before it rolled: {got}. |
| Go round the long way | Go around the long way |
| The squad went round the long way. | The squad went around the long way. |
| The hand pump on the underground tank is stuck half way. There is fuel down there. | The hand pump on the underground tank is stuck halfway. There is fuel down there. |
| The squad took the long way round. | The squad took the long way around. |
| A heavy crate under a tarp, half buried in mud. Stencilled letters, mostly numbers. | A heavy crate under a tarp, half buried in mud. Stenciled letters, mostly numbers. |
| 🏈 A SPORTS SHOP | 🏈 A SPORTING GOODS STORE |
| A sports shop with the shutter jammed a foot off the floor. | A sporting goods store with the shutter jammed a foot off the floor. |
| The squad left the shop alone. | The squad left the store alone. |
| The Operating Theatre | The Operating Room |
| The armoury | The armory |
| / Everything went black.../ ${pr ? 'They would come' : 'The squad came'} round at the Haven's gate the next morning. Nobody died. | / Everything went black.../ ${pr ? 'They would wake up' : 'The squad woke up'} at the Haven's gate the next morning. Nobody died. |
| They would come | They would wake up |
| The squad came | The squad woke up |
| The Theatre Corridor | The Surgery Corridor |
| Theatre 2 | Operating Room 2 |
| The Lift Lobby | The Elevator Lobby |
| Lights on, and the lift runs: from the ground floor straight up to the theatre | Lights on, and the elevator runs: from the ground floor straight up to the operating room |
| Side: start the boiler (the lift) | Side: start the boiler (the elevator) |
| 🪪 Staff keycard: the theatre doors open | 🪪 Staff keycard: the operating room doors open |
| Find the staff keycard (the Long Ward): it opens the theatre | Find the staff keycard (the Long Ward): it opens the operating room |
| The Butcher is on the top floor. The stairs are at opposite ends, so you cross every floor, or start the boiler in the basement and take the lift straight up. Patients sleep in some of the beds and get up when someone walks past. A gunshot wakes every one of the dead near it: quiet weapons are safer. | The Butcher is on the top floor. The stairs are at opposite ends, so you cross every floor, or start the boiler in the basement and take the elevator straight up. Patients sleep in some of the beds and get up when someone walks past. A gunshot wakes every one of the dead near it: quiet weapons are safer. |
| The lift is dead. It needs the power on. | The elevator is dead. It needs the power on. |
| The boiler rumbles, the lights come up, and the lift starts to hum. | The boiler rumbles, the lights come up, and the elevator starts to hum. |
| The Armoury | The Armory |
| the armoury | the armory |
| Clear out the armoury | Clear out the armory |
| Side: clear out the armoury (below) | Side: clear out the armory (below) |
| The recipe is in the control room's fire safe, and it stays shut while the fuel lines burn. One valve is at the far end of the pipe racks, the other up on the walkways round the cracking tower. | The recipe is in the control room's fire safe, and it stays shut while the fuel lines burn. One valve is at the far end of the pipe racks, the other up on the walkways around the cracking tower. |
| Lights on, and the goods lift runs from the ice vault up to the cold store | Lights on, and the freight elevator runs from the ice vault up to the cold store |
| Side: start the generator (the goods lift) | Side: start the generator (the freight elevator) |
| Away from the burning barrels the cold slowly hurts. The ice is in the bunker under the hangar: start its generator and the goods lift brings you up in the cold store. Some of the dead are frozen in the ice: a blast near them thaws them out. The Gatling Boss spins up before he fires: get behind cover or out of his line. | Away from the burning barrels the cold slowly hurts. The ice is in the bunker under the hangar: start its generator and the freight elevator brings you up in the cold store. Some of the dead are frozen in the ice: a blast near them thaws them out. The Gatling Boss spins up before he fires: get behind cover or out of his line. |
| The Post Room | The Mail Room |
| Lights on, the lift runs to the third floor, and every security door opens: the cages too | Lights on, the elevator runs to the third floor, and every security door opens: the cages too |
| No power: the tower is dark. The generator in the basement turns the lights on, runs the lift up to the cold floor and opens every security door, and the cages with them. The code to the vault is in the Director's office, at the top. On the sealed floor a service duct runs behind Containment, for those who would rather not meet what is in there. | No power: the tower is dark. The generator in the basement turns the lights on, runs the elevator up to the cold floor and opens every security door, and the cages with them. The code to the vault is in the Director's office, at the top. On the sealed floor a service duct runs behind Containment, for those who would rather not meet what is in there. |
| The dish swings round to the valley. Now the line in Moth's shed can be fixed. | The dish swings around to the valley. Now the line in Moth's shed can be fixed. |
| The theatre is bolted from the inside. Somebody who worked here would know the staff way in: she may still be in the wards | The operating room is bolted from the inside. Somebody who worked here would know the staff way in: she may still be in the wards |
| A ward door opens from the inside. ${W.name}: "You're alive! I locked the operating theatre myself, with that thing still inside. I can show you the staff way in. Just please take me with you after." | A ward door opens from the inside. ${W.name}: "You're alive! I locked the operating room myself, with that thing still inside. I can show you the staff way in. Just please take me with you after." |
| The ${e} gate crashes down. Their bikes will have to go round to the ${m} gate: patrols come slower. | The ${e} gate crashes down. Their bikes will have to go around to the ${m} gate: patrols come slower. |
| Site cancelled. | Site canceled. |
| Four beds, zero draughts. People wake up nearly cheerful. | Four beds, zero drafts. People wake up nearly cheerful. |
| Defence | Defense |
| Spits from a few tiles away. Acid reflux, weaponised. | Spits from a few tiles away. Acid reflux, weaponized. |
| Sets any building it hits on fire. Still smouldering, still cranky. | Sets any building it hits on fire. Still smoldering, still cranky. |
| Hooks anyone with a gun, bow or crossbow from 2 tiles, drags them in and paralyses them for about 8 seconds. Arms far too long and a grudge against archers. | Hooks anyone with a gun, bow or crossbow from 2 tiles, drags them in and paralyzes them for about 8 seconds. Arms far too long and a grudge against archers. |
| A travelling trader visits by day with goods to swap. | A traveling trader visits by day with goods to swap. |
| The hurt get back on their feet faster with a medic around. | People who get hurt are back on their feet faster with a medic around. |
| They go round everything electric once a day. Skip a day and it only makes half. | They go around everything electric once a day. Skip a day and it only makes half. |
| Re-arm the traps and get the hurt patched up. | Re-arm the traps, and get anyone who is hurt patched up. |
| If the nights are too hard, wait with the next upgrade and build up first. | If the nights are too hard, hold off on the next upgrade and build up our defenses first. |
| Build → Defend: Wood Fence, Log Palisade (Lodge), Stone Wall (Headquarters) or Gate, then tap or drag along the lines between tiles round the town and press Confirm. Walls take no land. Put a stronger wall on a weaker one to upgrade it. Close every gap to SEAL the perimeter. Broken walls turn to rubble; workers repair them. Zombies are bad at doors. | Build → Defend: Wood Fence, Log Palisade (Lodge), Stone Wall (Headquarters) or Gate, then tap or drag along the lines between tiles around the town and press Confirm. Walls take no land. Put a stronger wall on a weaker one to upgrade it. Close every gap to SEAL the perimeter. Broken walls turn to rubble; workers repair them. Zombies are bad at doors. |
| Build → Defence: Scarecrows, Spike Strips, Barbed Wire and the Swinging Log go on any open ground, best on the zombies' paths. They wear out: re-arm with scrap and wood before night. Wall Spikes go on a wall and hurt whatever hits it. Scouts warn you at noon when a boss is coming. Rude surprises, on purpose. | Build → Defense: Scarecrows, Spike Strips, Barbed Wire and the Swinging Log go on any open ground, best on the zombies' paths. They wear out: re-arm with scrap and wood before night. Wall Spikes go on a wall and hurt whatever hits it. Scouts warn you at noon when a boss is coming. Rude surprises, on purpose. |
| Neighbour bonuses | Neighbor bonuses |
| Armour | Armor |
| / Neighbour bonuses/ ${cb.names.length}/ | / Neighbor bonuses/ ${cb.names.length}/ |
| / ${bImg(b.type, 84, 76)}/ ● ${st.t}/ ${io.out.length / io.use.length ? `/ Each day/ ${io.out.length ? `/ Makes/ ${out}/ ` : ''}${cb.names.length ? `/ ★ ${cb.names.length} neighbour bonus${cb.names.length > 1 ? 'es' : ''}/ ` : ''}/ | / ${bImg(b.type, 84, 76)}/ ● ${st.t}/ ${io.out.length / io.use.length ? `/ Each day/ ${io.out.length ? `/ Makes/ ${out}/ ` : ''}${cb.names.length ? `/ ★ ${cb.names.length} neighbor bonus${cb.names.length > 1 ? 'es' : ''}/ ` : ''}/ |
| / ★ ${cb.names.length} neighbour bonus${cb.names.length > 1 ? 'es' : ''}/ | / ★ ${cb.names.length} neighbor bonus${cb.names.length > 1 ? 'es' : ''}/ |
| / Neighbour bonuses/ ★ ${cb.names.join('/ ★ ')}/ | / Neighbor bonuses/ ★ ${cb.names.join('/ ★ ')}/ |
| 🛡 ${n} people in SWAT armour and helmets with top weapons, at full health, every gun loaded, and the guns never run out in this town. Now call a horde from Jump to. | 🛡 ${n} people in SWAT armor and helmets with top weapons, at full health, every gun loaded, and the guns never run out in this town. Now call a horde from Jump to. |
| Top armour, helmet and weapon for all | Top armor, helmet and weapon for all |
| Cancelled. | Canceled. |
