# Zombie Haven: telling the story through the phone (W283, UI chat, 29 Nov 2026)

Owner, 29 Nov, 19:16: "We need to do a deep dive into how the stories is being told since we are keeping our iPhone UI look. Most likely our video will have to be redo. Remake prompt that's we will need too send to each chat."

The game is now "it's your phone" (W280, `19-FIRST-HOUR.md`): the player is the fifth survivor holding the group's only working phone. Everything the story shows has to arrive the way a phone gets it. Decided so far (W282, `05-NOW.md`):
- **Notifications**: only before the fall (V1 the advert and V8 Channel 6 in the opening; live, 3D.409). After the fall there is no TV or signal.
- **Flash drives**: only files someone kept (company and army films: V2, V9, V10, V11, V13, V14, V18). A drive is plugged into the phone: "USB drive connected", its video as a file. Kept in More → Files → Drives.
- **Found phones**: a broadcast survives only if someone filmed it (V12 on a soldier's phone from the checkpoint). Found phones also carry "Who it was" (W206).
- **The squad's live video call**: what they see right now (V4 Sunnyside from the road, V20 the hills turn, V29, V30; V17 Hal's last broadcast on Moth's set in his shed).
- **Moth FM with picture**: V5 radios across the valley, V15 his old studio.
- **A memory someone sends**: an old video from their own phone (Amy V3, Rook V16, June V19).
- **The ending as the phone's Memories**: V6, V7.
- **Papers** (Recall Notices, the proofs, logbooks): photographed or scanned with the phone's document scanner, kept in More → Files → Papers (mockups `runs/ui_samples/papers_sheet.png`; waiting on the owner's pick).

Order: the Story chat goes first (the scene-by-scene plan). The Video, Features, UI, Music and Art chats start their part only after the owner approves the Story chat's plan. The prompts the owner pastes into each chat are below.

## 1. Story chat (first)
Deep dive: how the story is told now that the game is a phone, from the first minute to the end game. Read `00-START-HERE.md`, `09-STORY.md`, `19-FIRST-HOUR.md`, `20-PHONE-STORY.md` and W280, W282 in `05-NOW.md`.
1. Go through every scene (C0 to C27, the first visits P1 to P6, the endings K and S, the found tapes and Recall Notices) and for each one write: what the player learns; how it reaches them on the phone (a text in The Haven or a faction's thread, a call, a live video call, a notification, Moth FM, a flash drive, a found phone, a scanned paper, a Memories film); who sends it; and where it is kept to see again.
2. The story was written as cutscenes with a camera. On a phone there is no camera: rewrite each scene as what appears on the screen, in order. Keep every scene short (W270, less reading).
3. Check the world fits: phones, flash drives and a 1950s-advert look together. Say what Forever Fresh's retro look is (the brand's style, the world modern?) and what needs changing.
4. Pacing: gaps, long silences, too much at once, anything confusing or missing, from day 1 to level 20 and after.
5. List every video the new plan needs: keep, change (and how: filmed off a TV, phone camera, a corporate file), new or dropped. Same for papers and found phones.
6. A short list of fixes in order. Plan only, nothing built; the owner approves before any other chat starts.

## 2. Video chat (after the Story chat's plan is approved)
Read `10-VIDEO.md`, `20-PHONE-STORY.md` and the Story chat's approved plan. The clips are now seen on a phone, so each clip's look has to match where it came from:
- a company or army file on a flash drive: a clean digital video, the company's own film (no old-TV look unless it was a recorded broadcast);
- a broadcast someone filmed off a TV with their phone: the TV in the frame, a little shake, the room's light;
- the squad's live video call: vertical, held by hand, the person filming sometimes in frame (never a founder's face);
- a memory from someone's old phone: their old video, a little worn;
- an ending as Memories: clean, calm.
1. For every clip (V1 to V30 and the spares) say: keep as it is, re-finish from the raw clips (a new look over the same footage), or remake; and why.
2. Re-finishing is cheapest: say which clips can be saved by a new finish alone.
3. For remakes: Luma has ended (W207); say whether Claude makes them by hand in look D (`video/hand/`) or Luma is renewed, with the cost.
4. One clip at a time, each shown to the owner first; approved clips go to `assets/video/` on art-direction-b.

## 3. Features chat (after the plan is approved)
Read `17-FEATURES.md`, `20-PHONE-STORY.md` and the Story chat's approved plan. The story was planned for a scene player with camera shots; now it arrives through the phone. Plan, then build one change per build:
1. The story's engine: when each story step fires (level, visit, kill, morning), and that it hands the phone a message, a call, a drive, a paper or a clip, never a cutscene with a camera.
2. Which story items become phone things (drives, papers, found phones) and how they are saved, so old saves keep what they found.
3. What is dropped from the scene-player plan (W273's TV opening is already replaced by the phone's opening, 3D.403).
Work with the UI chat: the UI chat builds the phone screens, the Features chat triggers them.

## 4. UI chat (this chat)
Build the phone screens the plan needs, one per build, each shown as a picture first: the flash drive (decided: the drive in the chat, Plug in, "USB drive connected"), the document scanner and More → Files (Papers, Drives, Photos), the found phone, the squad's live video call, Moth FM with picture, a memory sent in a thread, the ending as Memories.

## 5. Music chat (after the plan is approved)
Read `06-ASSETS.md` section 8, `20-PHONE-STORY.md` and the Story chat's approved plan. The story now arrives through the phone, so it needs the phone's own sounds, in the game's Ghibli style, no real phone maker's sounds: a message arriving, a notification, a ringtone for calls and for video calls, hanging up, a USB drive connecting, the scanner's shutter, a found phone buzzing; and the clips' sound (the Forever Fresh jingle, Channel 6's news theme, room sound for a TV filmed by a phone). A list first, then one sound at a time for the owner.

## 6. Art chat (after the plan is approved)
Read `06-ASSETS.md`, `20-PHONE-STORY.md` and the Story chat's approved plan. List the pictures the phone story needs: flash drives (each with its hand-written label), found phones (cracked, a lock screen photo), the papers (Recall Notices, the contract, the memo, the files) as clean pages, photos the four send. Pictures, not 3D models, unless a thing must also appear in the town. A list first; nothing made until the owner approves.

## 7. Planning chat
Add W283 to `05-NOW.md` and `02-DECISIONS.md`: the story is told through the phone ("it's your phone"); the order is Story chat first, then Video, Features, UI, Music and Art. Track each chat's part until done.
