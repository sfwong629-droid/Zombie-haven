# Zombie Haven: handover to the new project coordinator (Planning chat, 16 Dec 2026)

> Owner, 16 Dec, 09:32: "Looks like there is a new feature in claude for project that is doing kind of the same function as you (project coordinator)... how do we transfer to that feature?" Owner, 16 Dec: "I do see the upgrade for the project." This page is for the coordinator of the upgraded project, so it can pick up where the Planning chat left off.

## Read first
1. `00-START-HERE.md`: where everything is, the rules, build and publish steps.
2. `44-HOW-WE-WORK-NOW.md`: the owner talks to one chat (now: the coordinator); workers do the jobs; a morning start at 07:00 and an evening round-up at 00:15, New York time.
3. `05-NOW.md`: every open item and what the owner is waiting on. `02-DECISIONS.md`: every decision.
4. The skills zh-ship-build, zh-sync-project-docs and zh-show-first (in the owner's account) hold the routines.

## The rules that matter most
- Repo `sfwong629-droid/Zombie-haven`. Work on branch **art-direction-b**; **never push to main**.
- Anything the owner judges by looking is built on a `-wip` branch, shown as pictures from the real build, and merged only after his yes.
- Publish only when the owner says so. Live game: slug `b7f9181b-346a-4ccb-85be-5f1f659593f9` (https://claude.ai/artifact/PidbC3srwbxmFqhfPkqJmn). Never republish F8sGocbQgVJxj4ed2fLdzu. After every publish, the iPhone copy: `python3 tools/build/offline.py /tmp/zh-offline --push`, then `node tools/qa/offline_check.js /tmp/zh-offline`.
- Claim numbers: `python3 tools/claim.py build` and `python3 tools/claim.py w`.
- Docs live twice: repo `docs/project/` (the master) and the Project's `zombie-haven/`.
- Report the repo and commit links after every push. Quote the owner exactly with dates and times (America/New_York).
- Never paste API keys. Leave sign-ins and passwords to the owner. Downloads to his PC need his yes: ask with buttons, not typing (owner, 14 Dec).
- Don't delete scheduled tasks without permission. Works offline; no AI service for characters.
- The owner reads on his phone: short replies, plain words, decisions as buttons with a recommended pick.

## Where things stand (16 Dec, about 11:30)
- **Live:** version 399 = 3D.535 (15 Dec).
- **Merged, not published:** 3D.540, the Digger (owner: "Yes, merge"), plus two QA checks brought up to date.
- **Test branches waiting:**

| Branch | Build | What | Waiting on |
|---|---|---|---|
| `farm-wip` | 3D.544 | The starting map is Ben's uncle's farm: Route 9, ramp, county road, stop sign, poles, mailbox (no name), gravel driveway, a small burned ruin, a short windmill over the dry well, 3 faint plots; **one land, one mode** (no land, difficulty or twist pickers; old saves keep theirs). The barn is a collapsed ruin nobody can shelter in, only its front wall and gutter standing (owner: "if there is a barn why would they build a camp?"); sheet sent 16 Dec as "The farm map collapsed barn.png" | the owner's yes |
| `opening2-wip` | 3D.541 | The slower opening (W321, `45-STORY-OPENING-SLOWER.md`): plays itself in four acts, about 4 minutes; look A bubbles; the choice about Denny | to be moved onto the farm map (use `Wd.FARM`), frame 6's tree and the plain-box wrecks fixed, then shown once |
| `chat-wip` | 3D.539 | The Haven chat rewrite (W322, `46-HAVEN-CHAT-REWRITE.md`), about 185 messages | the owner's yes on the pictures (`Haven chat new texts.png`); merge with the opening; the charger scene calls `hvOpen(true)` |

- **Order when merging:** farm → opening (rebased onto the farm) → chat. Each is a separate build number already; rebase and resolve, rerun their checks (`farm_map_check`, `opening2_check`, `prologue_check`, `opening_check`, `chat2_check`) and `python3 tests/run_tests.py` (flaky alone: expchoices, sound, living, sim; `saves` fails on clean art-direction-b too and needs a look).

## Waiting on the owner
- The farm map (pictures coming), then the opening on it, then the group chat.
- **Music (W323):** warm acoustic, made in Suno; he makes 4 free samples himself (Suno's check loops in the browser pane) with the style prompts given 16 Dec 00:45; waiting for his picks. Sound effects in ElevenLabs later.
- Publishing the Digger and the rest (on his word).

## Next jobs (in order)
1. The farm, the opening and the chat merged (above).
2. The Nurse (next new zombie, after the Digger; one kind per build, show first).
3. The 16 newcomer heads (after the opening; owner: "2 yes").
4. Denny's return scenes (approved, `45-STORY-OPENING-SLOWER.md` section 9) once the opening is in.
5. Earlier queue: Moth's on-air picture (PC job), the boss-night horde step 2 (W307), the Chef coat's grey patch (done, 3D.550), W300, W7 bugs.

## PC jobs
ChatGPT (chatgpt.com) and Tripo (studio.tripo3d.ai) run in the built-in browser pane of the owner's desktop app; Tripo has about 1,520 credits; one file per view, never one sheet. In the new projects, a thread can run on the owner's computer through Remote Control (desktop app, Settings > Code).

## Scheduled tasks
The Planning chat's evening round-up is booked for 17 Dec 00:15 (it comes back into the old chat). The new coordinator should set its own 07:00 start and 00:15 round-up; the owner decides whether the old one is cancelled.
