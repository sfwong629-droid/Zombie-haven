# Zombie Haven: what is still missing (Planning chat, 8 Dec 2026)

> Owner, 8 Dec, 14:51: "I want you to review the game overall. What are some core items, we are still missing. I know at least the graphic for items are still missing and the video from luma which I think it's important."
>
> A review from the project pages and the code on `art-direction-b` (3D.428 live, version 371). Claude read the docs and the code and did not play the game. Nothing is changed by this page; it is a list to pick from.

## The short answer
The town game (build, defend, explore, factions) is there and the phone look is finished. What is missing is mostly **the story actually playing in a town**, **an ending**, and **the pictures and films the new phone screens were built to show**. The plumbing for all three exists; the content does not.

## 1. The story does not play yet
- **Approved:** every line (`22-STORY-TEXTS.md`, version 6) and the 22-job build list (`36-STORY-V6-BUILD-LIST.md`).
- **Built:** the opening lock screens, Hello, the Haven chat that teaches, tins and fresh food and pickles, remembered choices (the toll, Voss, the factions' questions), bite fever, getting up after death, the factions' standings, Files, the scanner, found phones; the live video call is built and waiting (3D.429).
- **Missing:** almost none of the scenes from level 1 to 20 fire in a town. No "Beans again", no June, no Banner scenes, no Amy's pit, no Rook, no barrel, no Moth owning up. The played escape (step 3b) is not built. The Haven chat's teaching words are still stand-ins. Of the build list, still to do: the rest of the factions (a dead leader's successor, the Kings through Lena, Foundry steel, friends on your wall), Sunnyside answering what you do, the four as special people, story moments on trips, the Brewery, the horns, the last night and the six endings, and the three new places (St. Mary's, Channel 6, Fort Harlan).
- **Why it is first:** Files, the scanner, the live call and found phones have little to show until scenes hand them things.

## 2. There is no ending
- The game still ends with the old Signal and a convoy. The Broadcast, the Loudest Night in three waves, door to door and the six endings are not built.
- Shut the Line's maps exist (3D.280 to 3D.283) but are not published: they wait for the owner's review of the maps (W222).
- The Brewery and the cure are not built (only the stronghold maps mention them).

## 3. The films
- In the game's files: V1, V2, V3, V4, V8. Only V1 and V8 are played. V2 to V4 were finished in the old look and are not used.
- Still wanted by the story: about fifteen more clips, the Hunger film (now V26 "Subject 14") and the four "Who it was" memories (V21 to V24).
- **Blocked on two things:** (1) the owner's yes to the revised clip list, darker and in today's world (W284); (2) how they are made. Luma's plan ended on 21 Nov; clips drawn in code were turned down (1 Dec: "Way too cartoon like"). The offer on the table: pictures made in ChatGPT from the game's models and animated by Claude, Luma renewed, or both.
- The flash drive, the live call and Moth FM with picture are screens built for these films; today they show stand-ins.

## 4. The pictures
- **Item pictures:** none. `ITEM_ART` is empty and `assets/items/art/` does not exist; an item's page shows a still of its 3D model. The trial of three (Crowbar, Riot Vest, Farmer Fresh Poster) was approved on 19 Nov and never made: the Art chat's style sheet and prompts are the next step.
- **Stand-ins in the phone screens:** the found phones' lock-screen photos, the photos the four send, the live call's picture.
- **Models not made:** the Delivery Driver, the seven new buildings, the Brewery, a graveyard, the horns, the barn on the home map, the five stronghold models (`15-STRONGHOLDS.md`, section 7), the highway camp and the wrecked truck for the played escape.

## 5. The zombies
- The game has 16 kinds. The eleven new kinds approved on 17 Nov (Stag, Leaper, Splitter, Digger, Bile Spewer, Lineman, Listener, Hazmat, Nurse and the two Soldiers) are not in it, nor is the Delivery Driver; the strongholds use Walkers as stand-ins. The eleven have models; the Driver has none.
- The new moves and extra moves (W216, W239) are all approved as previews, and most are not in the game yet (`14-ZOMBIE-MOVES.md`: "Not built yet").

## 6. Balance
- Daily-player towns lose 10 to 18 people before level 15; the aim is 3 to 8. Two bugs found (pickles cannot be bought; the big horde overfills) and one tuning wait for the owner's yes (W292).
- Nights are busier than before 21 Nov and the cause is not found yet.
- No road of the story has been played by the bot, because the roads are not built.

## 7. Sound
- The phone's own sounds (message, ringtone, hang-up, USB, scanner, a found phone buzzing): the Music chat's list is not started.
- The clips have no sound. The game has no volume setting.

## 8. Approved systems, not built
- Crafting with parts (`11-CRAFTING.md`, approved 20 Nov).
- The long game's goals (`13-LONG-GAME.md`: deeds, the Bell, Legend ranks).
- The seven new buildings and the buildings spread over levels 1 to 10.
- Take command (mockups sent, W294). The grace period for newcomers.

## 9. Nobody new has played it
- Full tester rounds have been frozen since 16 Nov; round 4 stopped half way. Since then the look, the opening, food, fever and death all changed. No fresh player has played the first hour as it is now.
- Still open from the owner's own play: does a town survive an update (W274), the hot phone (W271).
- Under the hood: step 2 of splitting `js/game.js` is not started; every chat still edits shared variables.

## Claude's suggested order
1. **Balance first:** say yes or no on W292, so towns stop dying while everything else is built on top.
2. **One era of story, end to end:** levels 1 to 5 playing in a real town (the escape, day 1, the scenes, Banner 1), with the real words. It proves the whole chain and shows what is still awkward.
3. **The new zombies and the approved moves into the game**, one kind per build. The models and moves are done; only the building is left.
4. **Decide the films and the item pictures together:** the revised clip list (W284), how they are made, and the Art chat's three trial item pictures. Both are waiting on a way of making pictures the owner likes.
5. **The ending:** the horns, the Broadcast, the six endings; then Shut the Line and the cure.
6. **A fresh-player test** of the first hour once step 2 is in.
