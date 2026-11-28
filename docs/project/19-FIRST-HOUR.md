# Zombie Haven: the first hour, "it's your phone" (Planning chat, 28 Nov 2026)

**A plan and mockups. Nothing is built. Waiting on the owner: W280.** Owner, 28 Nov: "think of a way to immerse the player from the start of the game and give it a tutorial that help ... utilized the UI to put the player as if he is part of the zombie apocalypse. If we should add feature to make this happen, show me what it should be. Mock up and plan before pushing anything."

Pictures: `runs/ui_samples/immersion_1.png` to `immersion_8.png`, sheets `immersion_sheet_1.png` and `_2.png`, made by `tools/qa/immersion_mock.js` over the real game.

## 1. The idea
The game already looks like a phone. So say it: **this is your phone, and you are the fifth survivor**, the one holding the group's only working phone. You are never seen (the rule: no founder's face in video stays) and the four call you "you". Everything the game has to teach arrives the way a phone tells you things: a text, a call, an alert, a new app. No tutorial pop-ups, no radio paragraphs.

## 2. The opening (about 2 minutes, Skip on every screen)
It keeps W273's opening (`09-STORY.md`, section 17) and changes how its first part is shown.
| # | Screen | What the player does | Picture |
|---|---|---|---|
| 1 | **A year ago.** An ordinary lock screen, full signal. Notifications pile up: Forever Fresh "FREE FOR A YEAR!", Channel 6 "stay indoors", an emergency alert, missed calls from Mum | A tap on the advert plays V1, on Channel 6 plays V8 (in place of W273's TV). Swipe up moves on | 1 |
| 2 | **One year later.** The same phone: cracked, 4%, no service, Mum's missed calls still there. Lena texts: "THEY'RE THROUGH THE WIRE" | **Swipe up to run**: the first thing the player does, and it teaches the lock screen | 2 |
| 3 | The highway camp, the run, the lorry, the fight, the farm | Watches (W273, parts 2 to 5, unchanged) | - |
| 4 | **Hello.** The phone sets itself up on the farm: name this place, the four faces | Types the name (today's naming step), Start | 3 |

## 3. The first day: the four teach by texting (about 10 minutes)
One text, one glowing thing to tap, one reward. Texts are one short line (W270). The dock starts with **one app** and the rest arrive when the town can use them.
| Step | Who texts | The player does | Then |
|---|---|---|---|
| 1 | Ben: "water first" | Build glows → Rain Barrel → place it | ✓ and a reward (W183's first-goal rewards) |
| 2 | Amy: "wrecks = scrap" | Taps a wreck | ✓, a crowbar |
| 3 | Lena: "i need a job" | **People installs** → gives her a job | ✓ |
| 4 | Marcus: "fence before dark" | Build → Wood Fence, drag along the lines, Confirm | ✓, **Town installs** |
| 5 | Dusk: **an unknown voice calls on 98.6 FM** (DJ Moth's first call, W273 part 6) | Listen: "They come at dinner time." | Night falls |
| 6 | Lena: "they're here. stay close" | Watches the first night; the live pill counts them | - |
| 7 | 06:00: **"You made it."** A tick for each step, and **Explore installs** ("Amy found a road map") | Open the map | The goal list carries on as texts in the same chat |
Pictures: 4 (the first text and one app), 5 (the group chat), 6 (an app installing), 7 (the call), 8 (the first morning).

## 4. What would be new (each its own build, shown first)
1. **The prologue lock screens** (a year ago, one year later). The lock screen exists (3D.397).
2. **Hello**: the naming step as a phone's first set-up.
3. **The Haven group chat**: a thread in Messages (3D.388, 3D.389) where the four text the first goals; everything said is kept. It replaces the tutorial's radio texts (`TUT` in `src/game/13-goals-advisor.js`).
4. **Show me**: one lime ring on the thing to tap, the rest dimmed. Never more than one at a time.
5. **Apps arrive**: a new town's dock holds Build only; People, Town, Explore and More install (a ring on the icon, then a notification) at their step.
6. **Moth's first call** on the call screen the game already has.
7. **"You made it"** at the first 06:00, with the Haven report behind it.

Later, only if the owner wants them:
8. **The battery tells the story**: 4% on the run, it climbs once the town has power. Dressing only, it changes nothing in play.
9. **Found phones**: now and then a zombie drops a phone with one photo or one last text: its "Who it was" (W206).

## 5. Rules
- Skip on every opening screen; **Skip setup** on Hello gives a full dock and no texts, for returning players.
- Towns saved before this keep every app.
- One text at a time, six words or fewer; nothing a player can't do yet is on screen.
- Works offline; the texts are written lines, no AI.

## 6. Who would build it
Story chat: the words of every text and the two prologue screens. UI chat: builds 1 to 5 and 7. Features chat: the scene player and W273's parts, and build 6. One change per build, each shown as a picture first.
