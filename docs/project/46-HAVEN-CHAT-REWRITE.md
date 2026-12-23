# Zombie Haven: the Haven chat rewrite (W322, approved by the owner, 15 Dec: "Yes, build it")

# The Haven group chat: review and rewrite (Story worker, 15 Dec 2026)

> Owner, 15 Dec, 22:59: "I want you to enhance and review the texting in the group chat too. They don't sound natural or sound like normal text. You can alwaus add more text to make it natural if needed."
> Words only, no code. Sources read: `src/game/13-goals-advisor.js` (HV, TUT, madeIt, APP_IN), `14-missions-events.js` (SCENES beans/rot/bite/bite2, the faction threads), `15-save.js` (paper trips, phones, calls), `22-STORY-TEXTS.md`, `45-STORY-OPENING-SLOWER.md` section 8.
> Marks: **keep** = word for word, **new** = a line added, `today → new` = a line changed, ⚑ = a change to a line 22-STORY-TEXTS marks approved or polished (needs the owner's yes; 22 is updated only after it).

---

## 1. The review: why it does not sound like a group chat

The words are good story lines. They are bad *texts*, because of how they are arranged, not what they say.

1. **Every job is one announcement to "you", and nobody answers.** Ben: "Well's dry. A barrel under the gutter would do." Then silence until the next job. Real friends in a chat answer each other, tease, ask "what?".
2. **Nobody reacts when you do the job.** Today you finish the barrel and the chat shows a grey `✓ Water`. The next ask arrives. It reads like a task list with four faces.
3. **Every message is a finished little sentence with a capital and a full stop, and they all have the same shape.** Amy: "Nobody sleeps on the dirt again. Please." Marcus: "Everything here is held together with wire. We need more wire." They are speech-bubble lines, composed. Nobody sends two short bursts, a "wait", or a "lol".
4. **The how-steps are a manual in a person's name.** Ben: "Build, then Garden Plot." / "a farmer works it." (half capitalised, half lower-case, and Ben never types lower-case). Lena: "tap Explore, pick a place." / "leave a fighter at home."
5. **System text is glued onto human lines, and the voices slip.** Marcus: "If we're staying, let's stay. It opens at Haven level 2: get there first." (a tooltip inside a person's message). Marcus's morning text is "night one. done." (lower-case, but Marcus is the one with capitals and full stops). The game-made texts ("back from X." / "this was in a glovebox" / "scan it. might be nothing") are identical whichever of the four sends them. Lena's approved line "...I'll never get used to it" has a capital I.
6. **They only talk about jobs, and only to you.** No small talk, no one saying where they are, no jokes between jobs. The four never speak to each other in the chat, so it reads as four notifications, not a friend group.

What the rewrite does, in one line: **each job becomes a short exchange (a line before, the approved ask, a quick answer, how? in the asker's own voice, and a reaction when you finish).** The approved ask stays word for word as the line in the chat head, so the teaching is still one glance and Show me.

---

## 2. Style rules: how each one texts

They are spread over the farm, each at a job, so texting is natural. They are all in this one chat and they read it all.

| | Look | Habits |
|---|---|---|
| **Lena** | all lower-case, almost no full stops, no apostrophes sometimes ("dont" only when rushing; mostly keeps them), `??`, `lol`, `ugh`, `wait`, `ok` | 2 to 3 short messages in a row, sends the thought in pieces ("guys" / "three by the fence"), teases, says what the others won't. Emoji rare: 😎 😭 🙃. Never ends on a full stop. |
| **Marcus** | Capitals, full stops, 1 to 6 words, no emoji, never "lol" | One message, rarely two. Answers with a word: "Good." "Done." "Noted." "No." Reacts with 👍 more than words. Orders and cares in the same breath ("Eat something."). |
| **Amy** | Proper sentences, commas, "Please", "Thank you"; the only one who writes a longer message | Careful, kind, notices who is hurt. Uses a first name to stop someone ("Ben." / "Lena."). Corrects. Dodges anything about Helix with a short "Later." Reacts with ❤️ or 👍. |
| **Ben** | Capitals, warm, a little long, "haha", "..." , `!`; typos allowed rarely and fixed with a star ("barrell* barrel") | Rambles a line, then a second message "sorry, long one". Farm, food, Uncle. Emoji: 🌱 🥫 🙂 😅. Asks questions. |
| **You** | the player's replies are only `how?`, `on it`, and (new) 👍 | Never asked to type. |

**Group-chat behaviours to use (in this order of importance):**
1. **Bursts:** a person sends 2 or 3 short messages in a row (one face, no repeated name); the thread shows them close together.
2. **Answers between the four:** at least one reply per job that is *not* to the player ("ben." / "I know.").
3. **Reactions:** 👍 ❤️ 😂 as a small tag under a message, mainly from Marcus (👍) and Amy (❤️/👍).
4. **Small talk between jobs:** a line or two about hunger, beds, the barn cat-less farm, beans, the radio. Never more than three lines in a row without a job being in sight.
5. **Typing pauses:** dots before a burst (see section 4).
6. **Where they are:** one line now and then ("on the roof", "in the barn") so it feels like people at work.

**Teaching rules that stay:**
- The *ask* is always the approved line and always sits on its own as one message (this is what the chat head shows with `how?` and `Show me`).
- The *how* (after `how?`) is the plain instruction in the asker's own voice: what to tap, in order, at most 2 short messages, then the picture.
- Banter goes **around** the ask, never inside it, and never has the instruction in it.
- A system fact (a level lock, a cost) is a separate short message, in the voice of whoever asked.

---

## 3. The rewrite, in order

Format: `[id]` is the key in code. `today → new`. Lines marked **keep** are unchanged.

### 3.0 Day 1: when the chat opens (13-goals-advisor.js, `hvSend` first send; 45 section 8 "Hello")

1. [open] Marcus · **keep**: "You got us out. You call it."
2. [open] Ben · **keep** *(approved, "Day 1" step 4)*: "Uncle never threw anything out. Hand me your phone. It winds up."
3. [open] **new** (grey line): *Ben created the group "The Haven"*
4. [open] **new** Ben: "There. Forty percent. Try not to drop it again 🙂"
5. [open] **new** Lena: "wait it works??"
6. [open] **new** Lena: "no bars but it works"
7. [open] **new** Marcus: "Short range. Reaches the whole farm. Good enough."
8. [open] **new** Lena: "ok so now i can yell at you from the roof"
9. [open] **new** Marcus: "Keep it short. Battery."
10. [open] **new** Amy: "Roll call. Marcus, Lena, Ben, me. And you."
11. [open] **new** Lena: "here"
12. [open] **new** Ben: "Here! Barn."
13. [open] **new** Marcus: "Here."

*(Line 7 is a small lore fix: Moth's radio at dusk says his mast "carries texts". This says the phones reach each other on the farm by themselves, so the chat can work on Day 1. Needs the owner's yes.)*
*(Order, a question for the builder: 45 puts Ben's crank scene "after the first build". The chat opener above assumes the phone is charged first. If the scene moves, lines 2 to 13 go after the scene and the first ask follows them.)*

### 3.1 Water first · `HV.start` (Ben) · the first goal

14. [start] **new** Marcus: "First job. Water."
15. [start] Ben · **keep** *(approved, "Water first" · this is the ask in the chat head, with Show me)*: "Well's dry. A barrel under the gutter would do."
16. [start] **new** Lena: "gutter on the barn is solid. i leaned on it"
17. [start] **new** Lena: "it held. mostly"
- **how?** today Ben: "Build, then Rain Barrel." / "put it inside the fence. we carry the wood." → **new** Ben: "Tap Build, then Rain Barrel." / "Put it inside the fence. We'll carry the wood." + snip *(same picture)*
- **on it** (you) → **new** reaction: Marcus 👍
- **done** today: grey `✓ Water` → keep the grey line, and **new** before it:
18. [start done] **new** Ben: "Barrel's up! Now we wait for rain 😅"
19. [start done] **new** Marcus: "Good. Next."

### 3.2 First blood · `HV.fight` (Lena) · stage 1, the first walkers

20. [fight] **new** Lena: "guys"
21. [fight] Lena · **keep** *(approved, "Three in the yard")*: "three by the fence. I'll take two" ⚑ → **new** "three by the fence. i'll take two" *(lower-case i; she is the lower-case one)*
22. [fight] **new** Marcus: "Third one's mine."
- **how?** today Lena: "fighters go by themselves." / "keep the rest near the camp. three down." → **new** Lena: "we go by ourselves. you don't need to do anything" / "just keep everyone else near the camp until it's three down"
- **done** today `✓ First blood` →
23. [fight done] **new** Lena: "that's three 😎"
24. [fight done] **new** Amy: "Anyone scratched? Tell me."
25. [fight done] **new** Lena: "no"
26. [fight done] **new** Lena: "...a bit"
27. [fight done] **new** Amy: "Lena."

### 3.3 Grow Food · `HV['Grow Food']` (Ben)

28. [Grow Food] **new** Lena: "dinner?"
29. [Grow Food] Ben · **keep** *(approved; the numbers are the town's own)*: "Fourteen cans, five of us. I'm planting something."
30. [Grow Food] **new** Lena: "planting what"
31. [Grow Food] **new** Ben: "There's a bag of seeds in Uncle's shed. Beans, mostly."
32. [Grow Food] **new** Lena: "ben"
33. [Grow Food] **new** Ben: "I know. I KNOW."
- **how?** today "Build, then Garden Plot." / "a farmer works it." → **new** Ben: "Tap Build, then Garden Plot." / "Anyone can work it, but a farmer grows more. That's me 🙋"
- **done:** **new** Ben: "First bed's in 🌱" · **new** Lena: "ben looks so happy it's weird" · **new** Marcus: 👍 on Ben's line.

### 3.4 A Second Garden · `HV['A Second Garden']` (Ben)

34. **new** Amy: "Ben, how long until we eat from it?"
35. **new** Ben: "Weeks."
36. **new** Ben: "...Months."
37. **new** Amy: "I see."
38. Ben · **keep** *(approved, "More mouths")*: "One bed of beans won't do it."
- **how?** today "Build another Garden Plot." → **new** Ben: "Another Garden Plot. Same as before."
- **done:** **new** Ben: "Two beds! Look at us" · **new** Lena: "farm life 😭"

### 3.5 A Place to Rest · `HV['A Place to Rest']` (Amy)

39. **new** Lena: "my back"
40. **new** Amy: "I know, Lena."
41. **new** Lena: "im not complaining. im reporting" *(the one place she drops the apostrophes: she is tired)*
42. Amy · **keep** *(approved, "Off the ground")*: "Nobody sleeps on the dirt again. Please."
- **how?** today "Build, then Tent. two beds each." → **new** Amy: "Build, then Tent. Two beds each." / **new** Amy: "Tired people sleep badly. It matters."
- **done:** **new** Amy: "Thank you. Real beds make a difference." · **new** Ben: "Two beds each, Lena. Share." · **new** Lena: "no"

### 3.6 Scrap Economy · `HV['Scrap Economy']` (Marcus)

43. Marcus · **keep** *(approved, "Scrap")*: "Everything here is held together with wire. We need more wire."
44. **new** Lena: "the barn is held together with wire"
45. **new** Marcus: "That's my point."
- **how?** today "Build, then Scrapyard." / "a scavenger works it." → **new** Marcus: "Build, then Scrapyard." / **new** Lena: "scavenger's me. i'll work it"
- **done:** **new** Lena: "scrapyard's open. i have a system" · **new** Marcus: "What system." · **new** Lena: "it's a pile"

### 3.7 Grow the Camp · `HV['Grow the Camp']` (Marcus)

46. **new** Ben: "So are we staying? Just asking"
47. Marcus · **keep** *(approved, "A real roof")*: "If we're staying, let's stay."
- level lock today: "If we're staying, let's stay. It opens at Haven level 2: get there first." → **new**, a separate message (the ask stays clean): Marcus: "Not yet. Haven level 2 first."
- **how?** today "tap Town, then Upgrade." / "it needs wood and scrap." → **new** Marcus: "Town. Then Upgrade." / "It needs wood and scrap. We'll fetch it."
- **done:** **new** Lena: "we have a LODGE" · **new** Marcus: "It's a roof. Don't get used to it."

### 3.8 Gear Up · `HV['Gear Up']` (Lena)

48. **new** Amy: "Who got scratched at the fence?"
49. **new** Lena: "me. sleeve took it"
50. Lena · **keep** *(approved, "Thicker sleeves")*: "a jacket stops more teeth than you'd think"
- **how?** today "Build, then Armory." / "they buy basic gear there." → **new** Lena: "build an armory" / "we buy basic gear there ourselves. or tap one of us and pick something"
- **done:** **new** Lena: "ok i look good in this" · **new** Amy: "You look like you'll live. Better."

### 3.9 Train Up · `HV['Train Up']` (Amy)

51. **new** Lena: "im so bored i counted the cans. twice"
52. Amy · **keep** *(approved, "Stay sharp")*: "We need something to do besides wait for dark."
- **how?** today "Build a Gym, a Library or a Lounge." / "we train in our free time." → **new** Amy: "Build a Gym, a Library or a Lounge. Any one will do." / "We train in our free time. It adds up."
- **done:** **new** Lena: "gym. finally. i'll beat marcus at pushups" · **new** Marcus: "No." · **new** Lena: "😭"

### 3.10 Research · `HV.Research` (Amy)

53. **new** Ben: "Amy's labelling the jars again"
54. **new** Amy: "Someone has to."
55. Amy · **keep** *(approved, "Work it out")*: "Give me a bench and I'll stop guessing."
- **how?** today "Build, then Workbench." / "tap it to pick a project." → **new** Amy: "Build, then Workbench. Tap it to pick a project."
- **done:** **new** Amy: "First project done. It works. I'm... pleased." · **new** Lena: "amy is pleased. mark the calendar" · **new** Amy: "Lena."

### 3.11 Hold the Line · `HV['Hold the Line']` (Marcus)

56. Marcus · **keep** *(approved, "A fence that holds")*: "They come from the north. Let's make that harder."
- **how?** today "Build, then Wood Fence." / "drag along the lines, then Confirm." → **new** Marcus: "Build. Wood Fence." / "Drag along the lines, then Confirm. Ten pieces for now."
- **done:** **new** Marcus: "Ten pieces. It holds." · **new** Ben: "Can I still reach the barn?" · **new** Marcus: "There's a gate."

### 3.12 Go Out There · `HV['Go Out There']` (Lena)

57. **new** Lena: "i've picked this yard clean"
58. Lena · **keep** *(approved, "See what's left")*: "we can't live on what's in this yard"
- **how?** today "tap Explore, pick a place." / "leave a fighter at home." → **new** Lena: "tap Explore, pick a place" / **new** Marcus: "Leave a fighter at home." *(Marcus breaks in: the teaching line is his, and it is how he cares)*
- **done:** **new** Lena: "bag's packed 🎒" · **new** Amy: "Be careful. Please." · **new** Marcus: "Back before dark."

### 3.13 More Land · `HV['More Land']` (Marcus)

59. **new** Ben: "Ow."
60. **new** Lena: "sorry!!"
61. **new** Ben: "That was my foot"
62. Marcus · **keep** *(approved, "Room to grow")*: "We're tripping over each other."
- **how?** today "tap Town, then Expand territory." → **new** Marcus: "Town. Expand territory." / "It costs renown, wood and scrap."
- **done:** **new** Ben: "Room! ...and more fence to watch" 

### 3.14 Apps arriving (the cards in the chat · `APP_IN`)
Each card keeps its icon and "Installed ✓"; the line before it is new, in the sender's voice. The notification text stays (`More installed · the chat lives in Messages.`).
- [more] today card by Marcus "the chat lives in Messages." → **new** Marcus: "Added a shortcut. The chat's in Messages now." + card
- [people] today card by Lena "see who does what." → **new** Lena: "put 'people' on your phone. see who does what" · **new** Lena: "so you stop asking where marcus is" · **new** Marcus: "I'm at the fence."
- [town] today card by Marcus "how the Haven is doing." → **new** Marcus: "Town's on there. How the Haven is doing." 
- [explore] today card by Amy "Amy found a road map." → **new** Amy: "I found a road map in the house. It's on your phone now." · **new** Lena: "ooh. adventure"

### 3.15 Dusk · Moth's first call (45, "Day 1") · echo in the chat
- Lena · **keep** *(approved)*: "who talks like that? ...i kind of like him."
- Marcus · **keep** *(approved)*: "He's right about the dark. Walls up."
- **new** Ben: "Sounds like Uncle's old radio. Same hum."
- **new** Amy: "He can't hear us. He talks anyway."
- **new** Lena: "that's sad. i like him more"

### 3.16 You made it · the first 06:00 · `madeIt()`
today: Lena "we made it." · photo · Marcus "night one. done."
- Lena · **keep**: "we made it."
- photo · **keep** (the four at dawn)
- **new** Lena: "dont look at my hair"
- Marcus: today "night one. done." → **new** (the approved line of 45): "Still standing. Good." ⚑ *(replaces a stand-in line, and gets Marcus's capitals back)*
- **new** Lena (approved, 45): "i hate mornings. this one's ok."
- **new** Amy (approved, 45): "Everyone breathing. Count again anyway."
- **new** Ben (approved, 45): "Kettle's on. No hurry."
- **new** Lena: "ben is it coffee"
- **new** Ben: "Tea. Don't get excited."

*(The four lines from 45 are approved but are not in the chat yet: counted here as **new** in the chat, not as new words.)*

### 3.17 Echoes of the run's choice · Day 2 (45, "Act 3")
**If you kept running:**
- Ben · **keep** *(approved, 45)*: "I keep hearing that man on the road. We did what we had to." → ⚑ split in two: "I keep hearing that man on the road." / "We did what we had to."
- **new** Amy: "We did. It doesn't make it quiet."
- **new** Marcus: "Eat something. All of you."

**If you helped him:**
- Lena · approved, 45: "you stopped for that man. i'd have kept running. don't tell marcus" → ⚑ split: "you stopped for that man. i'd have kept running" / "don't tell marcus"
- **new** Marcus: "I'm in this chat, Lena."
- **new** Lena: "yeah i know. hi marcus 🙃"
- **new** Marcus: "Ten seconds. It was ten seconds."
*(⚑ Question for the owner: "don't tell marcus" is a joke only if Marcus can read it. In the group chat he can, so he answers. If you want it to stay a secret, it becomes a private thread, Lena to you, with the first two lines only.)*

### 3.18 Act 2 to 4 spoken lines (camp, farm) · no change
The camp, run and farm lines of 45 section 8 are spoken in the scene, before the chat exists, so they are not chat texts. They are kept as approved. Not counted.

---

### 3.19 Day 2 and after: the scenes in code (`SCENES`, 14-missions-events.js)

**beans** (spoken at the fire, kept in the chat)
- Ben **keep**: "Beans again." · Lena **keep**: "you say that like there's a menu" · Marcus **keep** *(approved, owner kept it)*: "A year of beans. I've stopped tasting them. Doesn't stop me being hungry."
- **new** Ben: "Amy gave me half of hers again"
- **new** Amy: "I wasn't hungry."
- **new** Marcus: "Eat it."

**rot** (Lena on patrol; texts)
1. [photo] Lena · **keep**: "last week's pile"
2. Lena · **keep**: "burn pile's ready"
3. **new** Ben: "Oh. That's... a lot."
4. Amy · **keep**: "They didn't look like that at first. They were grey."
5. Lena: "a year and they still don't smell. I'll never get used to it" ⚑ → "a year and they still don't smell. i'll never get used to it" *(case only)*
6. Ben · **keep**: "Crows still won't go near them."
7. Amy · **keep**: "A year in the open. They should be bones."
8. Marcus · **keep**: "Burn them anyway."
9. **new** Lena: "on it 🔥"
10. **new** Ben: "Upwind of the garden, please 🌱"

**bite** (spoken, kept in the chat; level 1 to 5)
- Amy · **keep**: "Bite fever. {bitten}'s burning up. It runs three days. Some don't wake." · Marcus · **keep**: "We lost two at the camp to it." · Ben · **keep** (only if there is a jar): "June said put pickles on anything bleeding. I'm trying it."
- **new** Lena: "pickles??"
- **new** Ben: "June's gran swears by it"
- **new** Lena: "that's a salad ben not medicine"

**bite2** (the next morning)
- {bitten} · **keep**: "I feel fine. Starving, though." · Amy · **keep**: "Huh."
- **new** Lena: "PICKLES"
- **new** Ben: "Told you 🥒"
- **new** Marcus: "Amy. Write that down."
- **new** Amy: "I am."

### 3.20 Era 1, the rest (22-STORY-TEXTS, levels 1 to 5; not yet in the build)

**Marcus's truck** (level 3, ✉️ Haven)
- [photo] Marcus **keep**: a logbook, "Route 9 · Driver: M. Reyes" · Marcus **keep**: "Went back to that truck." · Marcus **keep**: "It's mine. Was mine. I drove that route eleven years." · Ben **keep**: "You okay?" · Marcus **keep**: "Fine. Got the toolbox out."
- **new** Amy: "Take a minute if you need one."
- **new** Marcus: "Not needed."

**Your first trip** (✉️ Haven)
- Lena: [photo] **keep**: "house on mill road. nobody home. there's a list" · 📄 **keep** · Ben **keep**: "Everyone got that box. So did we."
- **new** Lena: "forty cans and they still wrote NO MORE BEANS"
- **new** Lena: "ben. it's us"

**Greenwater's graveyard** (level 4)
- Lena **keep**: [photo] "greenwater's chapel. look" · "nobody guarding it. they just bury them?" · Marcus **keep**: "And they stay down?" · Lena: "nothing's dug its way out that I can see" ⚑ → "nothing's dug its way out that i can see"
- **new** Amy: "Don't go inside."
- **new** Lena: "im outside the gate amy"

**Bob** (level 5)
- Lena **keep**: [photo] "big guy from last night had a name tag. TASTE TEAM, 10 YEARS. what's a taste team" · Amy **keep**: "People who eat the product all day. Quality control." · Lena **keep**: "this was in his apron" 💾 · Lena **keep**: "oh no. that's him. that's bob"
- **new** Ben: "Who's Bob?"
- **new** Marcus: "Come home, Lena."

**Banner 1** (level 5, the evening; spoken, kept in the chat)
- Marcus **keep**: "Something they can see from the road. So people know somebody's still here."
- Lena: "Dead guy in a lab coat out by the highway. Helix badge. He had this." ⚑ → "dead guy in a lab coat out by the highway. helix badge. he had this"
- Ben **keep**: "...What did we just watch?" · Amy **keep**: "Turn it off."
- Lena: "June won't eat cans. The Kings won't either. I'm just saying." ⚑ → "june won't eat cans. the kings won't either. i'm just saying" · Marcus **keep**: "We don't know anything yet."

**The toll, next morning** (Lena)
- paid · Lena **keep** *(polished)*: "road's quiet this morning. so is the scrap pile" · **new** Ben: "Quiet's worth something." · **new** Marcus: "We'll see."
- refused · Lena **keep** *(polished)*: "bikes on the ridge this morning. they're counting us" · **new** Marcus: "I see them. Eyes up." · **new** Amy: "Everyone inside the wall tonight."

**After the first faction visit** (optional, one each, from whoever is in town)
- Toll Kings' first text · **new** Lena: "did the bikers just text us. 'lots of pressure actually'"
- Greenwater's first text · **new** Ben: "June texted! She's lovely. I'd marry her cart"
- Quarantine Command · **new** Marcus: "Cooperate. Say nothing extra."
- Helix · **new** Amy: "Do not answer that one."
- Foundry · **new** Lena: "hale texts like he talks. in capitals"

### 3.21 Quiet mornings (22, "Quiet mornings", 08:00, one a level). Spoken lines keep; a short answer is new.

| Lv | Today | New answer(s) |
|---|---|---|
| 2 | Ben **keep**: "Something came up in the garden. It's a weed. I'm proud of it anyway 🌱" | **new** Lena: "it's literally a weed" / **new** Ben: "A proud weed." |
| 3 | Lena **keep**: "who keeps eating the last pickle" · Ben **keep**: "Medicinal." | **new** Amy: "I'm counting them." |
| 5 | Marcus **keep**: "Walls held. Good work, everyone." | **new** Lena: "yes sir" |
| 6 | Amy **keep**: "Wash your hands. Not for them. For you." | **new** Lena: "yes mum" / **new** Amy: "I'm not your mother. Wash." |
| 7 | ✉️ Lena **keep**: "saw a deer eating a can lid. we're not eating deer" | **new** Ben: "Is it OK?" / **new** Lena: "the deer's fine. the lid's not" |
| 8 | Ben **keep**: "First real tomatoes 🍅 No labels on them." | **new** Lena: "ben. send one" / **new** Amy: "Wash them first." |
| 10 | Marcus **keep**: "Ten levels. I didn't think we'd see one." | **new** Lena: "marcus is being sentimental" / **new** Marcus: "Don't get used to it." |
| 11 | Lena **keep**: "the fog's back. I hate the fog" ⚑ → "the fog's back. i hate the fog" | **new** Marcus: "Stay in sight of the wall." |
| 12 | Marcus **keep**: "She runs. Mostly." | **new** Lena: "which means no" / **new** Marcus: "Mostly." |
| 13 | Amy **keep**: "Pickle count: 41. Ben, stop eating them." | **new** Ben: "Medicinal." *(Ben's own line from level 3)* |
| 15 | Ben **keep**: "Planted an apple tree. Someone here will eat from it." | **new** Lena: "that takes like 5 years" / **new** Ben: "Then we stay 5 years." |
| 16 | ✉️ Lena **keep**: "sunnyside's billboard is still smiling at us" | **new** Marcus: "Don't wave back." |
| 17 | Amy **keep**: "I keep counting the years in my head. Stop me." | **new** Marcus: "Amy. Eat something." / **new** Ben: "Come sit. I'll talk about tomatoes." |
| 19 | Marcus **keep**: "Almost there. Rest tonight." | **new** Ben: "Kettle's on." / **new** Amy: 👍 |

*(Levels 4, 9, 14 and 18 are Moth's radio; no founder speaks, so no chat change.)*

### 3.22 Later ✉️ Haven texts (eras 2 to 4; the words are kept, a reaction is added)
- **Packed twelve days ago** (L8, Ben) · Ben **keep**: [photo] "Marcus. Look at the date." · Marcus **keep**: "That's a misprint." → **new** Ben: "It's on every can in the crate" · **new** Marcus: "Keep looking, then." · Ben **keep**: [photo] "There's a line running out back. I can hear it."
- **Army rations** (L10, Lena) · all Lena, Amy lines **keep** · after Amy's "That contract is dated eleven years ago." **new** Lena: "eleven YEARS??" · after Lena's last line **new** Marcus: "Bring it home. All of it."
- **Rook** (L12) · Lena **keep**: "you know what's in them and you still sell them" / "got one." *(the thread is Rook's; no change)*
- **Proof 2** (L17, Amy) · Amy **keep**: "Got it. My name's on this. Good." · **new** Lena: "amy?" · **new** Amy: "Later."
- **Proof 3** (L18, Lena) · Lena **keep**: "got it. 'do not say zombie. say product issue.' unreal" · Lena **keep**: "that's why they never stopped..." · **new** Marcus: "Photograph all of it."
- **What your friends do next** (L20) · Lena **keep**: "queue at their hatch is half what it was"

### 3.23 The game-made texts: paper trips, phones, calls (`15-save.js`)
Today every founder says the same words. New: each speaks in their voice. `{place}`, `{where}`, `{kind}` are filled by the game as now.

**A trip brings a paper back** (today: "back from {place}." / "this was in {where}" / [paper] / "scan it. might be nothing")
| | 1 | 2 | 3 (after the paper) |
|---|---|---|---|
| Lena | "back from {place}" | "this was in {where}" | **keep** "scan it. might be nothing" |
| Marcus | "Back from {place}. Everyone's in one piece." | "This was in {where}." | "Scan it. Could be nothing." |
| Amy | "We're back from {place}. No one's hurt." | "This was in {where}. I thought you should see it." | "Scan it when you can. It may be nothing." |
| Ben | "Back from {place}! Everyone's fine." | "Found this in {where}." | "Scan it? Might be nothing, I don't know." |
- **new** reply (half the time, a different founder, from this pool): Marcus: "Good. Bring it in." · Amy: "Careful with it." · Lena: "ooh" · Ben: "Is anyone hungry? I'm making soup"

**A phone picked up at 06:00** (today: "the {kind} by the wall last night had a phone on it" / [phone] / "locked. still works")
| | 1 | 3 (after the phone) |
|---|---|---|
| Lena | "the {kind} by the wall had a phone on it" | "locked. still turns on" |
| Marcus | "The {kind} by the wall last night had a phone on it." | "Locked. Still works." |
| Amy | "The {kind} by the wall had a phone. I have it." | "It's locked. It still works. Don't read it without me." |
| Ben | "The {kind} by the wall had a phone on it. Poor soul." | "Locked but it still turns on." |
- **new** reply (pool): Amy: "Keep it safe. Someone loved them." · Lena: "creepy. i'm looking anyway" · Marcus: "Noted."

**Missed live call** · Marcus **keep**: "call me back when you can" ⚑ → "Call me back when you can." (Marcus: capital and full stop)
**After the Sunnyside call (V4)** · Amy **keep**: "They're still eating it." · **new** Ben: "Eating what?" · **new** Amy: "The product." · **new** Marcus: "Back on the road in ten."

### 3.24 Faction threads (Messages, `FACTIONS`, 3D.388/389) · no change
June, the Toll Kings, Quarantine Command, Okafor, Voss, Hale, Penhallow already text in short messages with "typing..." (3D.389). Their words are kept. The founders' reactions after a first visit are in 3.20.

---

## 4. What a builder would need (nothing is built)

1. **A burst of messages with typing dots.** One call that takes a list: `hvBurst([{who, t, k, delay}], …)`. Each message shows the speaker's dots (the faction threads already have this: `txTy`, 14-missions-events.js `seq`). A message takes about 0.9 s plus about 14 ms a character; a quick reply by someone else 0.5 to 1.2 s. Opened later from Messages, a past burst shows at once, no dots.
2. **The chat head shows the ask, not the last message.** Today `hvHead` shows the last message with the goal's key `k`; with banter around the ask it must show `T.t` (the approved line). Banter and reactions carry no `k`; only the ask, the how, and the done lines do.
3. **Replies between founders:** nothing special, only order. A line is skipped if its speaker is dead, away or on a trip (as `scWho` already does); a `fallback` speaker (named in the table) takes it.
4. **Emoji reactions:** `hvLog` returns the message; a new `hvReact(msg, who, emoji)` adds a small tag under it (👍 Marcus). Used for "on it" (Marcus 👍), and the few reaction-only lines above. Row view: a small pill at the bubble's bottom-right edge.
5. **A burst makes one notification, not one per message.** The banner says the first line (or "3 new messages"), as the Messages list preview does. `15-save.js` line 79 shows the last message of the chat in the Messages list: it should show the last *text*, not a reaction tag.
6. **Storage:** the chat keeps only the last 80 messages (`hvLog`). With about three times as many it needs about 240, or drops old banter first and keeps asks, photos and papers.
7. **Voice tables:** the game-made texts (paper, phone) need a 4-person table of lines, picked by who is speaking (the table in 3.23), plus the reply pool.
8. **The generated lines:** the `Grow Food` numbers (14 cans, five of us) and the level lock stay generated; the lock is now its own message.
9. **Tips off (`hvOff`)** stops the banter too, not only the asks. A setting "Chatter off" is not needed.
10. **The QA check:** `tools/qa/scene_check.js` compares the scene words with `22-STORY-TEXTS.md` word for word. Every ⚑ change and every new line in a scene (beans, rot, bite) must go into 22 in the same push, or that check fails. Banter around the jobs is chat text, not scene text: put it in a new "Haven chat" section of 22 so the check can cover it.
11. **Old saves:** the old texts already in a saved chat stay as they are (they are stored as text). The new lines apply to messages not yet sent.
12. **Where the chat opens** (see 3.0): with the opening of 45, the opener should arrive after the charger scene, once.
