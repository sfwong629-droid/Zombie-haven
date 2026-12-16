# Zombie Haven: every other chat and dialogue, made to sound human (16 Dec 2026)

> Owner, 16 Dec, 13:28: "group chat rewrite is fine. This should apply to all the other chats and dialogue. make sure they make sense and sound human."
> The Haven group chat itself (W322, `46-HAVEN-CHAT-REWRITE.md`, branch `chat-wip`) and the opening (`opening2-wip`) are not touched here.
> **Build 3D.552** (pushed as 3D.547, then 3D.550, which the Chef coat took at the same minute; owner, 16 Dec: "Yes, merge it"), merged into art-direction-b after the group chat. Also: Amy's road map line now says "Found a road map in the shed." (the farmhouse is a burned ruin since the farm map). Test suite: all passed. Pictures: `runs/ui_samples/dlg_sheet.png` (from the real build). Check: `tools/qa/dialogue_mock.js`.
> Marks: ⚑ = a line the owner had approved before, changed here (needs his yes).

## What was wrong
1. **The radio man still told one-liner gags** ("Statistically, that's showing off", "Weather: cloudy, with a chance of teeth"). The owner called them "a little non-human" on 19 Nov and approved a rewrite (W136, `09-STORY.md` section 12) that was never built.
2. **The radio man said things he can't know**: "The new Workbench came with a box of old notes", "At your fence by 14:00", "The next level needs a Banner over the Haven".
3. **Survivors' speech bubbles leaned on caricature**: the young ones talked in internet slang ("ngl", "rizz", "no cap", "okay boomer", "main character energy"), the older ones in jokes about 'Nam and firm handshakes. Real people under stress don't.
4. **Some lines broke the story**: "Who drank the last of the coffee?" a year after the tins (Ben's line is "Tea. Don't get excited."); "Wonder if the internet still works" a year in; "Moth kept the radio warm" before he has a name (level 15).
5. **Some lines were the menu talking**: "Upgrade done!", "We need more farms", "Storage is full", "Building the Workbench", "Practice pays off".
6. **June didn't sound like June**: her texts were lower-case ("hi!! Greenwater here") although her own approved line is "Hi neighbors 👋 June, from Greenwater."; one said the opposite of what it meant ("ok! safe travels to us 🌿"); the radio had her saying "Don't thank us. Just don't raid us."
7. **Faction voices drifted from `22-STORY-TEXTS.md`** ("Toll Kings lowercase and smug, June warm with 'hon', Okafor short and formal, Hale gruff").

## What changed
### The radio man (W136, approved 19 Nov, built now)
- All 24 mornings, 10 dusks, 8 level-ups, the trader, guest, boss and convoy calls, the words before a goal, a tip and a note: word for word from `09-STORY.md` section 12.
- The radio's tutorial (when the phone look is off) and the car-alarm tip: the approved words. Two small updates to match today's game: Hold the Line says "Drag along the lines round your town, then Confirm" (the approved line said "tap the tiles in the glowing ring", the old way); Go Out There says "Tap Explore" (was "Expedition").
- Field Notes: "Callers are warning about this one:" is used only for dangers (nights, the downed, boss nights, the threat, fire); the others start with a tip ("A listener sent this in:"), so he never "warns" about the trader.
- **New lines in his voice** (need a yes): the daytime horde "Heads up, whoever's near the north road: a big crowd of them, moving in broad daylight. About 40. If that's your way, they'll reach your fence by 14:00, give or take." · the Banner "A tip for camps on the way up: nobody takes a place seriously until there's a Banner over the gate. / Clear the Overrun Clinic, or finish a Trading Post or a Radio Tower, and raise one." (the plain steps stay behind More) · the first research "A tip for anyone who's just set up a Workbench: start small. / Your first project won't cost you any scrap." · a faction's better kit, the approved line, with a second version for the first tier.
- The While-you-were-away report: "Moth kept the radio warm for you." → "The radio man talked the whole time. Nobody answered."

### Factions on the radio (their own voices)
- Toll Kings lower-case: "you took from the Kings. the Kings collect. see you real soon 👑" · "miss us? we're back on the highway. the toll went up"
- Hale short and gruff: "You broke our furnace. We make hammers. We have a lot of hammers." · "The lads on the furnace floor keep talking about you. They're impressed. I'm watching." · "Crate of steel at your gate. Sister towns look after each other."
- Okafor formal, call-sign first: "Command to Haven. Your infection numbers are climbing. Treat your sick. This is the polite call." · "Final notice, Haven. Infection is over the line. Bring it down by tomorrow night, or we burn one of your buildings. We choose which." · "We warned you, Haven. One building sterilised. Get your numbers down." (was "Sorry about the mess")
- June: "June here 🌿 Left some food and water at your gate. Don't thank us, hon. Just eat it." · "That was ours, hon. We're coming to get it back. We won't be bringing vegetables."
- Dr. Voss and the Hollow: kept (they already sounded like themselves).

### June's texts (Greenwater thread)
- Capitals and full sentences, "hon" where she would say it: "Hi! June, from Greenwater. The commune by the river 🌿" · "Oh, you're out of food? No worries, hon. Another time 👋" · "That's ok, hon. Another time 🌿" (was "ok! safe travels to us 🌿") · "Deal! Your water's coming over 💧" · "Don't argue, hon. The cart's already on the road" · "They're reading over my shoulder. Say yes 🙈".
- Her two calls when people are down: "…of yours are down, hon." · "Truck's outside, hon. Horn off this time."
- The Toll Kings', Okafor's, Voss's and Hale's threads: kept; they read as texts already.

### What survivors say out loud (`js/barks.js`) ⚑
The voices the owner asked for on 21 to 22 Nov stay (swearing, Southern, older, young). About 60 of 540 lines changed. Examples:
| Before | After |
|---|---|
| Who drank the last of the coffee? Seriously? | Who finished the tea? Seriously? |
| Z\|Lowkey slept okay ngl. | Z\|Okay. I actually slept. |
| B\|Back in 'Nam it was worse. Probably. | B\|Steady. Steady now. |
| Z\|Bro. Bro. That's so many. | Z\|That's so many. That's so many. |
| Z\|That's a big boy, no cap. | B\|God help us. |
| Z\|Ratio'd. / Z\|Skill issue. | Z\|Oh my God. I did it. / Z\|Did you see that? |
| B\|That's what I call a firm handshake. | B\|Sorry, friend. Rest now. |
| We need more farms. Like, now. | We need more in the ground. Now. |
| Upgrade done! | The Workbench's bigger now! |
| Storage is full. | We're out of room. |
| I'm getting good at this. / Practice pays off. | I'm getting the hang of this. / Huh. That was easier this time. |
| Z\|Wonder if the internet still works. | Z\|I still check my phone for bars. |
| B\|Kids these days and their phones. Well. Not anymore. | B\|I keep reaching for my glasses. Lost them in March. |
| Z\|This apocalypse is mid, honestly. | Z\|I used to think the world ending would be exciting. |
| B\|Good to meet you, young man. Or lady. Whatever. | B\|Come in, come in. Have you eaten? |
| Z\|Bro, this place slaps. / B\|Slaps? Son, it's a shed. | Z\|I like it here. Is that weird? / B\|No. It's not weird. |
| B\|Back in my day we fixed things. / Z\|Okay boomer. Hand me the wrench. | B\|Hold it like this. Thumb out of the way. / Z\|Like this? Oh. Oh, that's easier. |
| Z\|That zombie had rizz. / B\|I don't know what that means and I'm glad. | Z\|How do you stay so calm? / B\|I don't. I just hide it better. |
| Do they hate rain? / Let's hope. | They're slower in the rain, right? / Let's hope. |

## Not changed
- The Haven group chat, the scenes in it, the found phones and the game-made texts (all in W322, `chat-wip`).
- The opening and its spoken lines (`opening2-wip`).
- The papers (Files) and the event cards' narration: they are written documents and captions, not people talking.
- Which apps are on the phone from the start (the owner's second point, 16 Dec): handled in the planning thread with the group chat.

## Checks
- `tools/qa/dialogue_mock.js` (new): no caricature or menu words left; the 24 approved mornings are in; the tutorial's approved opening; June writes in sentences; four pictures.
- `tools/qa/texts_check.js`: updated for June's new "no" answer. Its "Messages" row count and `radio_live_check.js`'s "a tap opens the words" fail the same way on art-direction-b (old checks, not this change).
