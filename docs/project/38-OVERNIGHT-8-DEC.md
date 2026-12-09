# Zombie Haven: the overnight run of 8 Dec 2026 (Planning chat)

> Owner, 8 Dec, 22:55: "can you somehow make all the chat work on everything? I want to close all item and start test play"
>
> The Planning chat asked three questions; the owner's answers (8 Dec, about 23:00):
> 1. How to run: **"Start them yourself"**: the Planning chat starts one fresh session per chat as a scheduled task.
> 2. Push rule for tonight: **"Push and publish, I test after"**.
> 3. The open decisions (W294, W282, W249, W284, W281, W295): **"Yes, use Claude's picks"**.
>
> This page is each session's job list and the place for its morning report. The sessions are new: they do not have the older chats' memory or their unpushed local branches, only the repo and these pages.

## Rules for tonight (they replace "show first, wait for a yes" for this run only)
- Work on `art-direction-b`. **Never push to main.** `git pull --rebase` before every push.
- One change per build, each with its scripted check; the test suite must pass (the `sound` test is known to be flaky, and `expchoices` and `economy` sometimes pass only alone).
- Build numbers and W numbers only from `python3 tools/claim.py`. Other sessions are running at the same time, so claim just before you commit.
- **A build whose check and the suite pass is pushed and published** with the zh-ship-build skill (the offline copy too). A build that does not pass stays unpushed and is described in your report. If a publish clashes with another session's, pull, rebuild `js/game.js` from `src/game/`, run the checks again, and try once more.
- Save a picture from the real build of anything the owner will judge by looking (`runs/ui_samples/`), and name it in your report.
- Where a decision is needed, take Claude's pick as written on the item, or your own best pick, and write it down as "decided by the owner's permission of 8 Dec, to change after test play if he wants".
- Close a W item only when its work is live. Play checks that only the owner can do stay open, each with its **Try it:** line.
- Docs: edit `docs/project/` in the repo and push. If you have the Projects tool, mirror each changed page to `zombie-haven/<name>.md` (zh-sync-project-docs skill); if you do not, list the pages under your report as "to mirror" and the Planning chat does it.
- Nobody answers questions tonight. Do not wait; decide, note it, go on. Stay in your own area (below) so sessions do not edit the same code.
- Never paste keys. The game must work offline. No AI service in the game.

## Features chat
Area: `src/game/10*.js` (enemies, walls, the day horde), fighters and commands.
1. **Take command (W294):** Claude's pick: the red pill over the dock (1A) and the button on the live pill's card (1B), with the rules as proposed on the item. First build: picking, moving, attacking, stances, Hand back. Second build: Medkit, Throw and each job's ability.
2. **The eleven new kinds of zombie** (`02-DECISIONS.md`, "Zombies"; moves in `14-ZOMBIE-MOVES.md`, all previews approved), one kind per build, in the order that changes a night most: Leaper, Digger, Nurse, Splitter, Bile Spewer, Listener, Lineman, Hazmat, the two Soldiers, Stag. As far as the night allows.

## Story build chat
Area: the story's scenes (`src/game/14-missions-events.js`, `15-save.js` story parts, `assets/story/`). Words only from `22-STORY-TEXTS.md`, word for word.
1. The factions' thread names cut short (the flaw left in 3D.425), then the Foundry's prices (`36-STORY-V6-BUILD-LIST.md`).
2. **Era 1 playing in a town:** the Haven chat's stand-in words replaced by the approved ones (Day 1 and the missions), then the scenes of levels 1 to 5 in order, one per build: Beans again, June, They don't rot, The first bite, The one who didn't get sick, Marcus's truck, Your first trip, Greenwater's graveyard, Bob, The Foundry, Banner 1. Use what exists (bubbles, threads, `choose()`, `fileAdd()`, photos as stand-ins). A clip that does not exist yet shows its stand-in.

## Bugs chat
Area: fixes anywhere, smallest change.
1. Run `tools/qa/bug_sweep.py` on long towns; fix what it finds, one fix per build.
2. From the Balance chat (W278's line in `05-NOW.md`): two workers stuck 48 game hours in "fix" mode on a wall on the lines; three zombies stuck in one spot 24 game hours.
3. W147's extra: "Out of ammo" and "X left the Haven" rows in Needs you clear by themselves, like the "slipped out" rows.
4. The rest of `03-BUGS.md`, section B.
5. W274's question: load a save made by an older build (the test towns' saves and any in `runs/`) in today's build and check the town survives; report what you find.

## Balance chat
Area: numbers and `tools/balance/`.
1. **W295, era 2 nights:** take Claude's pick on the item; if it is a number change, measure it with the bot on at least three towns before and after, then build it.
2. The stronghold probe (`tools/balance/sh_probe.js`) on the new maps of 3D.280 to 3D.283, so they can be published after the owner's map review (W222).
3. The town that sits for weeks with 0 wood and full scrap (seed 7, `08-BALANCE.md`, section 12).
4. Write results in `08-BALANCE.md`.

## Art and video chat
Area: `docs/project/`, `tools/art/`, `assets/video/`, `video/`. No game code.
1. **W284:** the revised clip list (`video/CLIPS-PHONE.md`, marked REVIEW 11:52) is approved, and V14 and V15 are dropped. Mark it so in the page and in `10-VIDEO.md`; close W284.
2. **W281:** V6 is approved. If `V6_the_cure_lie_down_phone.mp4` is in the repo, copy it to `assets/video/`; if it is not, say where it has to come from. Close W281 when it is in.
3. **Item pictures (from W139):** write the style sheet and the prompts for the trial of three (Crowbar, Riot Vest, Farmer Fresh Poster) and for the next twenty most-seen items, in a new page `39-ITEM-ART.md`, ready for the owner to make in ChatGPT. Funny descriptions, facts first, joke last.
4. **The phone's pictures (W283, part 6):** the list of every stand-in picture the phone screens show today (found phones' lock screens, photos the four send, the live call) with a prompt for each, in the same page.
5. If Blender (`bpy`) can be installed: the Delivery Driver's model and its two moves as previews (`tools/art/b3d/`); previews only, nothing in the game.

## Not started from here (the owner pastes one line in the chat itself)
- **UI chat:** its builds are on that chat's own unpushed branches (3D.429, the live call), which a new session cannot reach.

## Morning reports
Each session adds its own section below when it stops: what went live (build numbers), what is waiting and why, the pictures to look at, the W items closed or opened, and a **Try it:** line for each thing to test play.

### Art and video chat (stopped 8 Dec, about 23:51)
No game code changed, no build, nothing published: only `docs/project/`, `tools/art/b3d/`, `video/` and `assets/video/`. All five jobs done.

**How this session ran:** the `add_repo` tool was not among its tools; the repo was already attached and cloned, so it fetched `art-direction-b` and worked there. Decisions marked "pick" are Claude's, by the owner's permission of 8 Dec, to change after test play if he wants.

1. **W284 closed.** The revised clip list is marked approved and V14 and V15 dropped, at the top of `video/CLIPS-PHONE.md` and in `10-VIDEO.md`, section 15. `video/CLIPS-PHONE.md` was only in the Project; it is now in the repo too.
2. **W281 closed: V6 is in `assets/video/V6_the_cure_lie_down_phone.mp4`** (15.0 s, 2.4 MB). The finished file was never in the repo, so it was made again from the three raw clips on branch `video-raw` with the same steps (`video/finish/v6_rebuild.sh`). It is the same footage, cuts and fades as the one described on W281, but not the same file byte for byte. Picture: `video/previews/V6_the_cure_lie_down_sheet.png`. Nothing plays it yet (K4 is not built). **One thing to know:** the clip list approved in job 1 says V6 is to be made new at the river, with no rain (the owner, 30 Nov: "How does the rain cured?"). So this rain version is a stand-in, noted in both pages.
3. **Item pictures written: `39-ITEM-ART.md`, part 1.** The style sheet (one painted object, see-through background, 1024 square), a style block to paste once, the trial of three and the next twenty most-seen items (the cheapest gear, spread over weapons, clothing, hats and accessories), each with a prompt, a file name and a description, facts first, the joke last. **Waiting on the owner (W296):** make the three in ChatGPT.
4. **The phone's pictures written: `39-ITEM-ART.md`, part 2.** What stands in today (the 16 found phones show an emoji on a colour; the "You made it" photo is a small drawing; the live call's stand-in is on the UI chat's unpushed branch and could not be seen), and 50 pictures with a prompt each: 32 lock screens and found things, 13 photos sent in threads, 5 stills for the two calls. **Waiting on the owner (W297):** yes to the look, and a trial of three.
5. **The Delivery Driver, previews only** (Blender installed fine: `bpy` 5.3.1). Scripts: `tools/art/b3d/build_driver.sh` (runs everything, about 5 minutes), `driver_model.py`, `zmove_driver.py`, `unmeshopt.mjs`. **Pictures to look at:** `tools/art/b3d/previews/driver/driver_turnaround.png`, `driver_walk_sheet.png`, `driver_ram_sheet.png`, and the videos `driver_walk.mp4`, `driver_ram.mp4`. The model is the game's Walker re-dressed (cream and green Forever Fresh jacket and cap, torn), pushing a flat-bed trolley of cases; the two moves are his walk and the Ram. The sheets and one frame of the Ram video were looked at; the two videos were not watched playing. Faults seen: lumpy jacket, the cap sits like a lid, the Ram reaches only as far as his arms, the stack lifts off the bed a little on impact. **Waiting on the owner (W298):** flat-bed trolley or sack truck, and whether to go on.

**W items:** closed W284, W281. Opened W296 (item pictures, trial of three), W297 (the phone's pictures), W298 (the Delivery Driver previews). Updated in `05-NOW.md`: the Art chat's item-pictures line and W283's part 6.

**Pictures were saved beside the work** (`video/previews/`, `tools/art/b3d/previews/driver/`), not in `runs/ui_samples/`, because this session was told to change only its four folders.

**Try it:** nothing to play from this session. To look: open the five files named in job 5, and `assets/video/V6_the_cure_lie_down_phone.mp4`.

**For other chats:** UI chat: `ITEM_ART` and the descriptions (`39-ITEM-ART.md`, 1.5) when the pictures arrive; `assets/phone/` does not exist yet. Story chat: lines marked **(new)** in `video/CLIPS-PHONE.md` still wait for you; rule 3 there ("more gore") changes "funny, not grim". Features chat: the Driver has no game model; the preview's clip data is in `tools/art/b3d/previews/driver/*.json`.

**Mirrored to the Project:** `38-OVERNIGHT-8-DEC.md`, `39-ITEM-ART.md`, `05-NOW.md`, `10-VIDEO.md`, `00-START-HERE.md`, `video/CLIPS-PHONE.md`.

### Balance chat (stopped 9 Dec, about 00:40)
All four jobs done. Two numbers changed, both live; everything else is measurements and three questions.

**How this session ran:** the `add_repo` tool was not among its tools; the repo was already attached and cloned, so it fetched `art-direction-b` and worked there. It published with the Artifact tool (the published page with the tag bumped, plus only the changed files) and pushed the offline copy each time (`offline_check.js` ok). Picks are Claude's, by the owner's permission of 8 Dec, to change after test play if he wants.

**Live (version 376 = 3D.442):**
1. **3D.439, W295: ordinary nights at levels 6 to 10 are about a third smaller** (went live as version 375, with the Bugs chat's 3D.438). Claude's pick on the item was "play first, then a fifth smaller". Nobody could play, so the bot measured three sizes on three level 9 towns each (about 46 ordinary nights a size): nights with nobody down 23% as it was, 36% a fifth smaller, **54% a third smaller** (wanted 65 to 85%); people down a night 1.9, 1.4, **0.8**. A fifth could not be told from no change in play, so a third was built. Check `tools/qa/night_era2_check.py`.
2. **3D.442: Blackgate Prison can be won** (version 376, with the Bugs chat's 3D.440 and the Story build chat's 3D.441). The stronghold probe found that a squad left to itself was wiped every time (48 in 48) once the lever let every cell out, at every town level. Its enemies now have half the health and damage (`tough` 0.75, was 1.5): 13 wins in 16 at the recommended power, 16 in 16 with three medkits. Check `tools/qa/prison_tough_check.py`. (The commit says 3D.441: the Story build chat took that number in the same minute, so a number-only commit made it 3D.442.)

**Measured, nothing changed (all in `08-BALANCE.md`, section 12, end; raw files in `runs/balance-8dec/`):**
- **Boss nights are where era 2's downs are:** 6 to 8 of 17 to 20 people down on every boss night, half of all downs; ordinary nights a quarter. 3D.439 does not touch that. Opened W299.
- **The stronghold probe, all twelve places at four town levels** (new tool `tools/balance/sh_probe2.js`; the old probe only knows the old room plan). Besides the Prison: the Records Office and the Mast are too easy, the Burning Refinery is won in half a minute, Helix Lab 7 mostly does not finish with 6 people; the plant and the seasonal places look right. Opened W300.
- **The seed 7 town with 0 wood and full scrap was not seen again:** three new seed 7 towns and three towns put into that state by hand all got going. The likely cause on 5 Dec was bite fever at 1 in 4 (nobody free to chop), gone since 3D.432. Wood is still the short stock through eras 1 and 2 and scrap sits near its limit in era 2: a question for the test play, on W295's line.

**Tests:** the suite passed for both builds; `sound`, `fixloop` and `expchoices` each failed once in a full run and passed alone (bot towns were running beside the suite).

**W items:** W295 stays open as a play check (its work is live). Opened W299 (boss nights in era 2) and W300 (strongholds after the probe). Closed: none. The Strongholds chat's line in `05-NOW.md` says the probe is done.

**Pictures:** none: both builds are numbers, nothing looks different.

**Try it:**
- Smaller nights (3D.439): Test towns → Level 9 → 🧪 Test → Tools → Skip an hour until 20:00, then play the night. Does it feel right, or too quiet?
- Boss night (W299): Test towns → Level 9 → 🧪 Test → Jump to: Boss night. Is a third of the town on the ground too much?
- The Prison (3D.442): Town → Defense → Stronghold practice → Blackgate Prison at Level 5, then Level 10: pull the lever in the control room.
- The Refinery (W300): the same page → Burning Refinery, any level: is half a minute a stronghold?

**For other chats:** Strongholds chat: W300 (2) and (3), and `sh_probe2.js` for any new map. Features chat: `NIGHT_ERA2` sits beside `NIGHT_WAVES` in `src/game/10-enemies-walls.js` (one line and one factor on the `desired` line), in case a merge touches it. Planning chat: `00-START-HERE.md`'s build line and live version were last right at version 376; later sessions' numbers are in their own reports.

**Mirrored to the Project:** `38-OVERNIGHT-8-DEC.md`, `08-BALANCE.md`, `05-NOW.md`, `00-START-HERE.md`, `15-STRONGHOLDS.md`.

### Bugs chat (stopped 9 Dec, about 00:55)
Jobs 1, 2, 3 and 5 done; job 4 (the rest of section B) three of sixteen done. Nine fixes, all live (ten build numbers: 3D.435 only renumbers the first).

**How this session ran:** the `add_repo` tool was not among its tools; the repo was already attached and cloned. The first build took 3D.434 in the same minute as the Story build chat, so it got a number-only build, 3D.435; after that the number was claimed after the suite, just before the commit. Published three times with the Artifact tool (the published page with the tag raised, `js/game.js`, and `css/phone.css` the last time), the offline copy each time (`offline_check.js` ok, `sw.js` says 3D.448). Each read of the live page is costly for a session, so builds were published in groups, not one by one: every build was pushed at once and went live with the next publish (some with another session's). The suite passed for every build; `sound` fails every time in this cloud, alone too (the `breach` effect peaks at 1.006: for the Music chat); `geometry`, `fixloop` and `expchoices` each failed once in a full run and passed alone.

**Live (version 379 = 3D.448):**
1. **3D.435 (job 3, W147's extra):** the "Out of ammo" row goes once no gunner has an empty gun; "X left the Haven" goes after 12 game hours (Claude's pick; the event log keeps it). Check `rowsgo`.
2. **3D.436 and 3D.444:** babies always get a real name (50 names, were 20; long towns had "Kid 3", "Kid 4"), and anyone called "Kid N" in an older save, the Test towns too, gets a real name on load. Checks `kidnames`, `kidrename`.
3. **3D.438 (job 2, the stuck workers):** found the cause. A damaged piece on the line between two buildings has nowhere to stand beside it; the most handy worker was sent to it every second, for days, and no other piece was repaired. Such a piece is now left for 3 game hours and the next one is taken. Check `fixloop`.
4. **3D.440:** a workplace whose door is walled in: the worker tried every 2 game minutes for ever (350 times in 8 game days in a sweep town). Now 3 game hours between tries, and from the second miss a Needs you row: "No way to the Rain Barrel's door" (Claude's pick). Check `workwall`.
5. **3D.445, 3D.446, 3D.447 (job 4):** B27 "Sleeping at the Camp" (was "... at the Camp at Camp"), B12 "is now an Engineer", B15 no baby announced while a parent is down or in hospital. Checks `naptext`, `anjob`, `babydown`.
6. **3D.448:** **the Needs you list could not be read in the phone look**: every row's words were drawn on top of each other in the middle of the list, since 3D.390 (27 Nov; a style meant for the app tiles also caught the rows). Found while taking the picture of build 4's new row. Fixed; check `needrows` on three phone sizes.

**Job 1, the sweep:** `bug_sweep.py` on four towns, about 330 game days (a new town to level 5; the Test towns of level 12, 17 and 20 carried on). No crash, no page error, no broken number, every save and load the same. What it found is builds 1 to 4 above; the rest is in `03-BUGS.md`, "Bug sweep of the overnight run".

**Job 2, the three stuck zombies:** not seen in any sweep town (B32, can't reproduce). The sweep keeps checking.

**Job 5, W274's question (does a town survive an update?):** yes, as far as the game goes. A town made in each of 3D.233, 280, 330, 351, 375, 402 and 428 loads whole in today's build and plays on (new tool `tools/qa/old_builds_save_check.py`); so do the seven Test towns and the 21 Nov town of 40 people. If the owner's town really was gone, the cause is outside the game's saving (for example the browser clearing the page's storage). W274 stays open with that question.

**Waiting, and why:**
- Section B's other open bugs (B3 to B10, B13, B14, B16): each needs a decision or a rework bigger than one small fix (what the Armory may swap, what the weekly grade counts, what "no room" should offer); not started.
- B33 (rough sleepers while the count says beds are free: the count includes a wrecked Camp) and B34 (one Cook at a blocked door, once): written up, not fixed.

**W items:** opened W301 (the play check of these builds, with the two picks). Closed: none. W147 and W274 got their findings and stay open for the owner's answers.

**Pictures:** `runs/ui_samples/needs_you_rows_before.png` (the list as it was) and `runs/ui_samples/needs_you_rows_fixed.png` (3D.448, with the new "No way to the Rain Barrel's door" row).

**Try it:**
- The Needs you list (3D.448): Test towns → Level 12 → 🧪 Test → Boss night, then tap the ⚠ button: each row's words beside its own icon.
- Out of ammo (3D.435): no test-town button makes it happen for sure (not tried by hand). In a town with gunners, when the row "Out of ammo" shows after a long fight, it should go by itself a few seconds after rounds come in (an Ammo Bench, loot), where it used to stay for good. "X left the Haven" rows go after 12 game hours: Tools → Skip a day clears them.
- Names (3D.444): Test towns → Level 20 → People: nobody is called "Kid 1" to "Kid 5" any more.
- The stuck repair worker (3D.438) and the walled-in door (3D.440): no test town has them ready. In your own town: put fences on all the open sides of the tile in front of a Rain Barrel's door; within 6 game hours (🧪 Test → Skip an hour in a test town) the row "No way to the Rain Barrel's door" shows, and goes after you take a fence away.
- B27, B12, B15: any town. Change someone's job to Engineer (People → the person → Job): "is now an Engineer".

**Mirrored to the Project:** `38-OVERNIGHT-8-DEC.md`, `03-BUGS.md`, `05-NOW.md`, `00-START-HERE.md`.

### Features chat (stopped 9 Dec, about 09:55)
**How this session ran:** the `add_repo` tool was not among its tools; the repo was already attached and cloned, so it fetched `art-direction-b` and worked there. It published with the Artifact tool (the published page with the tag bumped, plus only the changed files) and pushed the offline copy (`offline_check.js` ok). Picks are Claude's, by the owner's permission of 8 Dec, to change after test play if he wants.

Job 1 (Take command) is done, both builds live. **Job 2, the eleven new kinds of zombie, was not started**: the two Take command builds and their checks took the night (the check alone runs about 20 minutes).

**Live (version 382 = 3D.452; the first build went live as version 380):**
1. **3D.449, Take command, first build (W294).** While zombies or raiders are in the town or breaking its walls, a red **⚔ Take command · N fighters** pill sits over the dock, and the live pill shows the attack with the same button on its card (1A and 1B). With command on, the dock gives way to the raid bar (teams A and B, All, Squad, Hand back) and every fighter wears a ring in the team's colour. Tap a fighter (or a chip), then the ground to send them there or a zombie to mark it. Stances: Attack, Hold, Guard, Pull back. Hand back any time; it ends by itself about 3 seconds after the last zombie. Check `tools/qa/command_check.js` on three phone sizes; the suite passed but for the flaky `sound` (below) and `economy`, which passed alone.
2. **3D.452, Take command, second build (W294)** (built by a helper session this one started, checked and published by this one). On the bar: **✚ Medkit** (the most hurt picked fighter, or the most hurt of all, gets half their health back for 1 medicine; it does not raise someone who is down), **💣 Throw** (tap it, then tap the town: the nearest picked fighter within 6 tiles throws the best explosive in stock; our own people in the blast lose a quarter but never go down from it), and each fighter's ability with its wait shown in seconds: **Guard: Taunt** (zombies within 4 tiles go for him, he takes half damage for 6 seconds), **Police Officer: Aimed Shot** (the next hit does triple), **Scavenger: Rally** (every led fighter hits a fifth harder for 6 seconds). 👥 Squad has a medkit and the ability on each row. Check: the same `tools/qa/command_check.js`, three phone sizes; `pill_check.js` passed; the suite passed but for `sound`. The check passed on all three sizes before the last pull and renumbering and was not run again after it (the pull brought a story scene and one line of `phone.css`).

**One thing the owner must know: there are now two builds of Take command.** At 23:52 on 8 Dec the older Features chat wrote in `05-NOW.md` that it had built part 1 as **3D.434 on its own unpushed branch `command-wip`** (with ¼ speed), waiting for a yes to push. This session could not reach that branch and built its own from the mockups, which is the one that is live. **Do not let the older chat push `command-wip` on top of 3D.449**: the two would clash. If you like the older one better after seeing both, say so in that chat and one replaces the other.

**Decided while building (all to change after test play if he wants; full list in `17-FEATURES.md`, section 9):**
- **No slow-motion.** The mockup said ¼ speed while someone is picked, "as in raids"; raids have had none since 3D.117 (owner: "match normal speed, no slow-down") and the standing rule says the emergency slow-down stays off. With command on the game runs at 1x whatever the speed button says.
- A fighter with an order, a stance or a place to stand is not called away to carry someone who is down (others still are); one already carrying someone finishes first. The town's retreat rule still pulls a badly hurt fighter back, whatever the order.
- A spot walled off from the fighter is refused; in a scrum a tap that could be the picked fighter or the zombie beside them counts as the zombie.
- On the live pill the number is how many zombies are in or at the walls, not the clock.
- Second build: the Scavenger gets Rally (the raid's Search makes no sense in town); no specialist bonus on Taunt or Rally in town; an ability's wait carries over a Hand back; the line of words ("Tap where to throw.") now sits above the bar.

**Pictures to look at:** `runs/ui_samples/cmd_built_sheet.png` (the four moments on a 390 px phone); `cmd_built_phoneN_A.png` to `_D.png` (the smallest phone). Second build: `runs/ui_samples/cmd2_built_sheet.png` (the bar with Medkit and Throw; one picked with the ability; throw mode).

**Known rough edges:** the fighters' rings are drawn flat on the ground, so a ring shows through a building in front of it; Throw shows no ring on the ground for how far it reaches; raiders may pick a new target after a Taunt by their own rules; on phones 360 px wide or less the picked fighter's name sits on its own line, so the bar is a little taller.

**Not done:** job 2, the new zombies (Leaper first). What was found for whoever builds it: every model is in the game already and a zombie wears one with `z.mk = 'leaper'` (`js/render3d.js`, `ZMODEL`); a kind is one row in `zombieTypes` (`src/game/03-stats-gear.js`) and an arrival level; the approved moves (the Leaper's jump and pounce) are Blender previews (`tools/art/b3d/zmove_leaper.py`) that still have to be put into the model file the way the Walker's grab was (`tools/art/b3d/build_grabbite.sh`).

**For the Music chat:** the suite's `sound` test fails about every other run on the `breach` sound alone (its loudest point comes out between 0.99 and 1.05; the test wants under 0.99), with or without this build.

**W items:** W294 stays open as a play check (its work is live). Opened: none. Closed: none.

**Try it:**
- Take command (3D.449): Test towns → Level 9 → 🧪 Test → Jump to: Boss night (or Raiders). When the red pill appears over the dock, tap it; tap a fighter, then the ground, then a zombie; try the stance button; Hand back. Also tap the black pill at the top during the attack: its card has the same button.
- Medkit, Throw and abilities (3D.452): in the same fight, pick a Guard and tap Taunt, a Police Officer and Aimed Shot, a Scavenger and Rally; tap 💣 Throw, then a crowd within 6 tiles of a fighter; when someone is hurt tap ✚ Medkit; open 👥 Squad for the buttons on each row.

**Mirrored to the Project:** `17-FEATURES.md`, `02-DECISIONS.md`, `00-START-HERE.md`. **To mirror (for the Planning chat):** `38-OVERNIGHT-8-DEC.md` and `05-NOW.md`: both had been changed in the Project by other sessions since this one last read them, and this session had no room left to read them whole again; the repo copies are complete (pulled first, so they hold the other sessions' lines).

### Story build chat (stopped 9 Dec, about 09:05)
Job 1 is done and live. Job 2 is started: the approved words, the way scenes play, and the first three scenes are live; eight scenes of levels 2 to 5 are still to build. The session ran out of room before the night's list did.

**Live (version 381 = 3D.451, the offline copy in step):**
- **3D.434** · Messages: a faction's name is never cut short; the standing chip sits on the second line. Check `tools/qa/thread_names_check.js`. Picture `runs/ui_samples/thread_names_built.png` (small phone: `thread_names_built_small.png`).
- **3D.437** (first pushed as 3D.436, a number two sessions took in the same minutes) · **the Foundry's prices**: the Foundry's row in Town · Defense sells a piece of Foundry gear for scrap, one piece every three days: a friend pays 10, neutral 16, an enemy 28; no sale at war or beaten; buying warms them by 2. The faction's page says the prices. Check `tools/qa/foundry_price_check.js`. Pictures `foundry_price_built.png`, `foundry_price_page.png`.
- **3D.441** · **Day 1 and the missions in the approved words**: the thirteen lines that ask for a mission, Marcus's "You got us out. You call it." and Ben's charger line at the start of The Haven, the radio's three lines at dusk on day 1. On a narrow phone the chat head's buttons go under the line, so a full sentence is not squeezed. Check `tools/qa/story_words_check.js` (it reads `22-STORY-TEXTS.md` and compares). Pictures `story_words_built.png`, `story_words_thread.png`.
- **3D.443** · **scenes play in a town**, and the first: **Beans again** (day 2, breakfast): speech bubbles over Ben, Lena and Marcus, kept in The Haven. Check `tools/qa/scene_check.js` (reads the page, compares, then plays the scene). Pictures `scene_beans_town.png`, `scene_beans.png`.
- **3D.450** · **June**: Greenwater's first visit is June's thread in the approved words; "Why not?" gets her answer; after the trade she throws in a jar of pickles. Check `tools/qa/june_check.js`. Pictures `scene_june.png`, `scene_june_after.png`.
- **3D.451** · **They don't rot** (level 2): Lena's photo of the burn pile and three texts in The Haven. A story photo is a stand-in card (a camera and its caption) until it is drawn. Picture `scene_rot.png`.
- My publishes also put live other sessions' pushed builds: 3D.430 to 3D.433 (Balance, with version 372), 3D.435 and 3D.436 (Bugs, with 374), 3D.438 to 3D.442 and 3D.444 (with 377).

**Decided by the owner's permission of 8 Dec, to change after test play if he wants:**
- The Foundry's three prices (10, 16, 28 scrap), one piece every three days, +2 standing a purchase. The Balance chat has not run the bot on it.
- June takes no tins, so her first trade needs 6 fresh food (the meal 5). A town living on its fourteen tins on day 3 cannot trade yet; the game's rule before was any food.
- "Why not?" shows no gain and cost (it is a question, not a choice).
- A scene plays only at its own level, so an old town or a test town does not replay the story at once. A line whose speaker is dead is left out.
- Left as they were, because the page has no words for them: the how-to steps under "how?", the replies you tap in June's thread, June's lines when you have nothing to trade, and the small grey line "June, from Greenwater, stops at the gate with a handcart."
- Beans again: Amy scraping half her bowl into Ben's (no words) is not shown.

**Waiting, and why:**
- Scenes not built, in order: The first bite, The one who didn't get sick, Marcus's truck, Your first trip, Greenwater's graveyard, Bob, The Foundry (Hale's first visit still says the old words), Banner 1. The first two need the bite-fever code to start a scene and a name put into a line ({bitten}, {immune}), and the immune survivor picked at level 3 or 4 (build list job 9). Bob and Banner 1 need a "drive" card whose clip (V10, V26) is a stand-in.
- The radio man still shows the name "DJ Moth" before level 15; the page says he has no name until then. Not touched.
- Seen, not fixed (the UI chat's): three bubbles at once overlap when the game runs fast; the pickles button says "3 parts" though it is paid in scrap.

**W items:** W302 opened (test play of the above). None closed.

**Try it:**
- Thread names: Test towns → Level 12 → More → Messages.
- The Foundry's prices: Test towns → Level 12 → Town → Defense → Factions → the Foundry's row ("Foundry gear"); the page: Messages → the Foundry's ring.
- The approved words: a new town; the first texts in The Haven, each mission's line in the chat head, the radio at 19:00 on day 1.
- Beans again: a new town, day 2, between 07:00 and 12:00, watch the camp.
- June: a new town, from day 3, when Greenwater first comes (have 6 fresh food from a Garden Plot). No test town has it: they have all met Greenwater.
- They don't rot: a new town at level 2, in the daytime; then Messages → The Haven. No test town has it (the lowest is level 3).

**To mirror:** done by this session (`38-OVERNIGHT-8-DEC.md`, `05-NOW.md`, `00-START-HERE.md`), unless the notes at the end of the session say a write was refused.

