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

