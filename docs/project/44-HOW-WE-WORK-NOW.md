# Zombie Haven: how we work from 13 Dec 2026 (Planning chat)

> Owner, 13 Dec, 11:01: "All these chats is ok to divide the work but I feel like it is still a bit disorganized... Sometime the work between chat is overlapping. And it's a hassle to keep switching between text especially when I am on the phone." 11:12: "I prefer to not use my weekly limit that quickly." 11:15: "Yes that works for me... Morning probably around 7 and evening at 1215."

**Approved.** Owner, 13 Dec, 11:44, after the PC jobs were explained: "Ok that's fine" (Claude's reading: yes to the whole page, the plan in section 3 and the map in section 4 included). The routine started the same day.

## 1. The routine
- **The owner talks to the Planning chat only.** The other chats are no longer places the owner visits: the Planning chat starts their work as workers and brings the results back.
- **07:00, the morning start.** The Planning chat starts the day's jobs from the plan (section 3), as workers inside its own session.
- **00:15, the evening round-up** (Claude's reading of "evening at 1215": a quarter past midnight). One message: what was done, one sheet of pictures, and numbered decisions, each one line with Claude's pick. The owner answers like "1 yes, 2 B, 3 later".
- **Free time.** When the owner writes "free for an hour" (or anything like it), the Planning chat brings every waiting decision at once, starts work on the answers straight away, and uses the rest of the time for quick mockup loops.
- **Ideas and bugs** go to the Planning chat any time; it turns them into jobs.
- Each round-up schedules the next morning start, and each morning start the next round-up, so the chain keeps itself going.

## 2. Rules that do not change
- Show-first: anything judged by looking is built on its own branch (`<job>-wip`) with pictures from the real build, and reaches `art-direction-b` only after the owner's yes. Nothing is published without the owner's word.
- Never push to main. Never paste API keys. Never delete scheduled tasks without permission. The game works offline; no AI service for characters.
- One change per build, each with a scripted check. Docs live twice (repo `docs/project/`, Project `zombie-haven/`); the Planning chat mirrors them.
- **PC jobs.** Pictures made in ChatGPT and clips made in Kling go through the owner's own accounts, in the browser pane of the Claude desktop app on the owner's PC (as on 9 Dec). Workers run in the cloud and cannot reach it, so the Planning chat does PC jobs itself, at a time the owner has the PC on with the desktop app open (or in a free hour). Workers prepare everything first (prompts, the reference pictures to attach, the file names and sizes), so the PC time is only making and saving the pictures; the files then come into the repo through the app. The round-up says when a PC job is ready and roughly how long it takes.

## 3. The plan to a finished game (in order; workers take the next job)
1. **The review's jobs** (started 13 Dec, `05-NOW.md`, "From the review of 13 Dec"): pictures already made, B55 to B58, the mystery's question, papers filed when found, the Wallet, the opening at dawn.
2. **The story through level 10:** the next scenes of the approved story as chat scenes (`36-STORY-V6-BUILD-LIST.md`; the review's section 1), with a line from one of the four under each paper that matters. Then levels 11 to 20.
3. **Decided work already queued:** fewer bars and numbers in a crowd (W310), the boss-night mob, bodies and blood (W307, steps 2 to 5), the new zombies one per build (the Digger next).
4. **The ending:** the Broadcast and the Loudest Night in place of the Signal and the convoy (build list, job 5).
5. **Pictures and films:** the twenty most-seen item pictures in one hand (W296), the clips still wanted (W306), the phone's own sounds.
6. **Balance across the whole game:** W295, W299, W300, the level-11 Banner wall the long test found, with the bot.
7. **A fresh player plays the first hour** (ChatGPT agent, then the owner), before any wider sharing.

## 4. Who owns what (one worker per area at a time)
| Area | Files | Worker |
|---|---|---|
| Bugs | wherever the bug is; rows in `03-BUGS.md` | Bugs |
| Screens and phone apps | `css/`, the panels (`src/game/15-save.js`, `24-panels.js`, `27-test-pages-title-backups.js`), `04-UI.md` | UI |
| Story words | `22-STORY-TEXTS.md`, `09-STORY.md` | Story |
| Story built into the game | `SCENES`, `CUT_LINES`, story events (`src/game/14-missions-events.js`, `25-field-notes.js`) | Story build |
| Zombies, fights, nights | `src/game/10*-*.js`, `js/render3d.js` | Features |
| Numbers | `TUNE`, costs, odds; `08-BALANCE.md` | Balance |
| Strongholds and raid maps | `src/game/19*-*.js`, `20-raid-camps.js` | Strongholds |
| Art, video, music | `assets/`, `tools/art/`, `video-raw`, `js/sound.js` | Art, Video, Music |

Two jobs that touch the same files never run at the same time; the second waits for the first to be merged.

## 5. Models and usage (owner, 13 Dec, 11:12: "I prefer to not use my weekly limit that quickly")
- **Sonnet** by default: bug fixes with a known cause, wiring in finished pictures, docs, checks.
- **Opus or Fable** only for hard jobs: story writing, design mockups, the ending, balance studies.
- **Haiku** for small word fixes and tidying lists.
- One or two workers at a time; small jobs (one build, then stop); no overnight runs unless asked; before anything big the Planning chat says roughly how heavy it is.
- Scheduled sessions take the model the Planning chat is on when they are made, so the routine uses workers inside the Planning chat's own session, where the model is chosen per job. (The four sessions of 13 Dec, 11:02 to 11:08, run on Opus 5.5.)

## Asking the owner
- **Downloads and other yes or no asks come as buttons**, not a question to type an answer to (owner, 14 Dec, 00:01: "when you ask if you can download, just generate a yes button so i dont need to type yes out"). The ask still names the file, where it comes from and its size.
