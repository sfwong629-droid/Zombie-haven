# Zombie Haven: the first hour, "it's your phone" (Planning chat, 28 Nov 2026)

**Approved 28 Nov (W280, owner: "Yea that's fine. Do as per your suggestion"): built in the UI chat, each build shown first. Step 6, "You made it", is live: 3D.407, version 354 (`runs/ui_samples/made_built_sheet.png`). Step 5, apps arrive, is live: 3D.406, version 353 (`runs/ui_samples/apps_built_sheet.png`). Step 4, the Haven group chat with picture snips (owner: "If teaching something it should be send snip also"), is live: 3D.405, version 352 (`runs/ui_samples/chat_built_sheet.png`). Step 3, Hello, is live: 3D.404, version 351 (`runs/ui_samples/hello_built_sheet.png`). Step 2, the two opening lock screens, is live: 3D.403, version 350 (`runs/ui_samples/prologue_built_sheet.png`); the clips V1 and V8 are in `assets/video/` (Video chat, 29 Nov) and play in it from 3D.409, live, version 356 (`runs/ui_samples/clips_built.png`). Step 1, the starting screen, is live: 3D.402, version 349 (`runs/ui_samples/start_built_sheet.png`). The player's own town as the lock screen's wallpaper, at the hour it was left (owner, 29 Nov: "C is ok"), is live: 3D.408, version 355 (`runs/ui_samples/wallpaper_built.png`).** Owner, 28 Nov: "think of a way to immerse the player from the start of the game and give it a tutorial that help ... utilized the UI to put the player as if he is part of the zombie apocalypse. If we should add feature to make this happen, show me what it should be. Mock up and plan before pushing anything."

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

### 3a. The escape is played since 24 Dec (`src/game/25c-escape.js`, 3D.675)
- **Hold the gap** (after the camp's alarm): since 24 Dec every tap on a zombie is a hit of the player's own, in the same moment (burst, sound, knocked back, three put it down), and it also sends Marcus and Lena there, while Amy and Ben pack. 24 seconds at most, each kill the player led brings the packs nearer; it cannot be lost and needs no tap.
- **The choice** asks "Do we stop for him?" with a bar that runs out in 12 s (no answer: Keep running).
- **The truck**: two Baseball Bats and two Work Jackets, one tap gives them to Marcus and Lena, who wear them in the town (`S.escG`). By itself after 25 s. Skipped (25 Dec, with the new Skip): the gear is given all the same. Only the checks' old Skip, straight to Hello, still leaves it for the first night.
- Skip works all along, but takes nothing in the first 1.5 s of a played piece or while a tapping streak goes on (`scSkipHeld`).
- **25 Dec (owner: "thats ok"; live in 3D.684): Skip ends only the piece on screen** (`sceneSkip`): talk jumps to the next played piece or question, the fight ends, the question is Keep running, the truck still gives its gear. Before, any Skip went straight to Hello, and two of three new players missed the whole escape that way.

### 3b. The first day since 24 Dec (`src/game/13c-first-day.js`)
Only in a town that starts through the opening with the lessons on; older towns, tips off and the chat off go on as before. `S.fd.ph` says where it is.
1. **Start turns the stage into the town** (`stageToTown`): no second loading screen, except with a legacy start.
2. **The camp in two taps** (a spot, Build), then the Rain Barrel with the full Build lesson. No zombies and no zombie cards by day.
3. **One thing before dark**: close the gap (a gate and a piece of fence), a Scarecrow, or a Medical Tent. What it costs is topped up, so it never waits for wood. **Wait until dark** runs to 20:00, this evening only.
4. **The first night**: ten weak Walkers from the north; Marcus and Lena have the two bats and jackets already, and the Take command lesson is taught in this fight. The Medical Tent heals each fighter once below 75%. Nobody bleeds out in it, and nobody else comes that night.
5. **The first morning**: one card (what was picked, the man on the road, Haven level 2, days to the boss night), then a newcomer stands at the gate. Nobody else before day 3, and no town event on day 2.
Not taught any more on day 1: the gear lesson (it stays for towns that skip the first day's order). The other lessons keep their spread.

## 4. What would be new (each its own build, shown first)
1. **The prologue lock screens** (a year ago, one year later). The lock screen exists (3D.397).
2. **Hello**: the naming step as a phone's first set-up.
3. **The Haven group chat**: a thread in Messages (3D.388, 3D.389) where the four text the first goals; everything said is kept. It replaces the tutorial's radio texts (`TUT` in `src/game/13-goals-advisor.js`).
4. **Show me**: one lime ring on the thing to tap, the rest dimmed. Never more than one at a time.
5. **Apps arrive**: a new town's dock holds Build only; People, Town, Explore and More install (a ring on the icon, then a notification) at their step.
6. **Moth's first call** on the call screen the game already has.
7. **"You made it"** at the first 06:00, with the Haven report behind it.

Owner, 28 Nov, 18:30: **"Yes on W280"**: both are in; the battery with the first-hour builds, found phones later with "Who it was":
8. ~~**The battery tells the story**~~: dropped (owner, 29 Nov, 14:09: "Do 1"; a phone near empty through the early levels made no sense). The 4% stays only in the opening's one-year-later screen (3D.403).
9. **Found phones**: now and then a zombie drops a phone with one photo or one last text: its "Who it was" (W206).

## 5. Rules
- Skip on every opening screen (from 25 Dec each Skip ends only the piece on screen, see 3a); **Skip setup** on Hello gives a full dock and no texts, for returning players.
- Towns saved before this keep every app.
- One text at a time, six words or fewer; nothing a player can't do yet is on screen.
- Works offline; the texts are written lines, no AI.

## 6. Who would build it
Story chat: the words of every text and the two prologue screens. UI chat: builds 1 to 5 and 7. Features chat: the scene player and W273's parts, and build 6. One change per build, each shown as a picture first.

## 7. The starting screen (owner, 28 Nov, 17:35: "Can we rework the starting screen to make it immerse too? Right not with the start game knew game etc, is not good")
Today: the logo over a town and a list of buttons (New game, Zombie test, Survivor test, Gear test, Test towns), then "Save Slots" 1 to 3 (`title_today_sheet.png`). Four mockups, nothing built (`runs/ui_samples/title_sheet.png`, `title_A.png` to `title_D.png`; `tools/qa/title_mock.js`):
- **A, the phone is off.** Black cracked glass, "Hold to turn on". It boots (a buzz, the screen lights), then the lock screen of B.
- **B, the lock screen is the title.** Your own town, as you left it, is the wallpaper; its day and hour large, three widgets (people, food, walls); "Haven · They held the night · Swipe up to go back" is Continue; "Start a new town" is a second notification.
- **C, a found phone.** A cracked phone lying among Forever Fresh tins, Lena's "where are you??" on it, 4%. "Tap to pick it up" starts the opening (section 2).
- **D, a home screen.** Every saved town is an app (name and day under it), a + for a new town, Test towns, Settings and the Wallet as apps, Continue in the dock.

**Claude's pick: C the first time, then B.** A new player has no town, so the game opens on the found phone and picking it up runs into the opening with no menu at all. After that the game opens on B, the lock screen of the town last played. A long press on B (or a small button) opens D for the other towns, a new town, Settings and the test pages, so "Save Slots" and the test buttons leave the front. A is a nice two seconds before B, but it is one more tap every time the game opens.

**Decided (owner, 28 Nov, 17:42: "Yea that's fine. Do as per your suggestion"):** C the first time, then B, with D behind a long press; A is left out.
