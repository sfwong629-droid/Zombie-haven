# Zombie Haven: review of build 3D.487, start to end (Planning chat, 13 Dec 2026)

> Owner, 13 Dec, 00:16: "Can we run some test or review on the latest game version similar to what ChatGPT did? From the beginning to the end of the game, focus on how the story is being told. Is it told in a good way? Does it make sense. Is it clear to the player. Then check for UI friendliness, any UI changes that will help. Review how the game look. Does it seem fun tot he player. Any graphic item that needs improvement? Are the items looks good. Etc"
>
> 00:18: "Run any long term test like from level  1 to 20 while I go to sleep." 00:19: "Don't ask me any question until 7am. Just do something that will help improve the game and progress the game."

Nothing in the game was changed. This page is a review; the bugs it found are in `03-BUGS.md` (B55 to B61) and the UI points in `04-UI.md` (U81 to U96).

## How it was done, and what it can't tell you
- **The real 3D game, build 3D.487, phone size (390 by 844), phone look.** ChatGPT's two playtests could not draw 3D, so this review looked mostly at what they could not: the town, the opening scene, fights, pictures.
- **Start:** the first screen, the found phone's prologue, the four setup pages and the opening scene, untouched, one picture every five seconds (`tools/qa/review_open.js`).
- **Days 1 to 4:** a new town started the way a new player starts it (apps arrive one by one), played by the balance bot, with a picture of every card and notification (`tools/qa/review_play.js`).
- **Levels 4 and 10:** the long test's own saved towns, opened in 3D: the town near, far, by day and by night, and every app and page (`tools/qa/review_apps.js`).
- **Level 20:** the level 20 test town: town, Upgrade, map, Build, and a boss night (`tools/qa/review_tt.js`).
- **The ending:** read in the code (`src/game/10-enemies-walls.js`), not played.
- **Pictures:** 19 sheets in `runs/review_13dec/sheets/`. The words on every screen are in `runs/review_13dec/*_log.json`.

**Limits.** A bot played and Claude looked at the pictures and read the words; nobody played with their fingers, so "is it fun" below is a judgement from watching, not from playing. The cloud has no graphics card, so nothing here says how smoothly the game runs on a phone. Sound and music were not heard. The bot answers cards at random, so its town is not a well-played town.

## The short answers
| Your question | Answer |
|---|---|
| Is the story told in a good way? | **The first hour and the first three weeks: yes, very.** The found phone, the group chat and the Dawson family's papers are the best thing in the game. **From level 6 nobody talks about it any more:** the story shrinks to a paper or a phone now and then, and the ending is still the old one. |
| Does it make sense? | Mostly. Four things break it: the opening scene is in daylight after a prologue at 23:17; newcomers can be called June or Rook; the ending is a convoy, which the approved story says can't happen; the Wallet names the ending and the leaders you can kill before you meet them. |
| Is it clear to the player? | The clues are clear. **The question is not.** Nobody ever asks out loud "why don't they rot?" or "what is in the tins?", so a player can read every clue and not know there is a mystery to solve. |
| Is the UI friendly? | Yes for menus: clean, consistent, easy to read. The first five minutes are busy, and a few things sit on top of each other on the town screen. |
| How does it look? | The town looks good, by day and by night. The weak spots are the opening scene, stand-in pictures on the phone, the one card still in the old look, and item pictures. |
| Does it seem fun? | Day 1 does: clear goals, apps arriving, a first night, "You made it." The long middle is the risk: a level takes one to two and a half real days from level 6, and nothing in the story fills that time. |
| Do the items look good? | Not yet. In the Inventory they are small dark 3D models. The three trial pictures are in the repo and look good, but the game does not show them. |

## 1. The story, from the first screen to the end

### The first screen and the prologue: the strongest part (sheets 01, 02)
A cracked phone in the dark: "LENA: where are you??", "BATTERY 4% left", "Tap to pick it up". Then the same phone a year ago, on Friday 14 October: the Forever Fresh advert at 18:42 ("FREE FOR A YEAR!"), Channel 6 at 21:05 ("people getting up at their own funerals"), then 23:40: "MUM · Missed call (4)" and "EMERGENCY ALERT · Do not bring your dead to hospital". Swipe: "ONE YEAR LATER", no service, 4%, "LENA: THEY'RE THROUGH THE WIRE. run. now."

This works. It tells the whole set-up in under a minute with no narrator, it puts the player inside the phone, and it plants the tins in the first ten seconds. Keep it as it is.

Two small things: the photo of the four on the "ONE YEAR LATER" screen is four black shapes, and the four on "Name this place" are letters in circles (M, L, A, B). Both are the first time the player meets the people the story is about. The approved phone pictures and the survivor pictures exist; use them here.

### The setup pages (sheet 02)
After "run. now." the player gets four pages: name, land, "How rough?", and seven "Twists". The words are clear, but a first-time player has just been told to run and now has to choose between Quarry Ridge and Thin Blood without knowing what any of it means. "Skip setup" is there, in small blue text.

**Suggestion:** on a first game, show only "Name this place" and start. Put land, difficulty and twists behind a "Customize" row on that page, and show all four pages from the second town on.

### The opening scene: the weakest link (sheet 03)
The four run down a road and into a fenced farm. Problems, in order of weight:
1. **It is bright daylight, "DAY 1 · 08:00".** The prologue ended at 23:17 at night with "run. now." Lena then says "I've been wanting to hit something all day." The night is missing: either they ran all night (say so: one line, or a dawn sky) or the scene should start in the dark and end at sunrise.
2. **No zombies are on screen** in any of the 15 pictures (one every five seconds, so some could have passed between two pictures), while Lena shouts "They're right behind us!". As far as the pictures show, the scene tells the danger and does not show it.
3. **The tone flips.** The prologue is dread ("Do not bring your dead to hospital"). The scene is jokes ("Maybe they hate grass!" / "They do NOT hate grass!"). Either is fine alone; back to back the jokes undo the prologue. One joke, late, would keep both.
4. **Amy: "The whole world's turning to shit..."** It turned a year ago. She would not say it as news.
5. **Every line is shown twice:** in a speech bubble over the head and again as a subtitle under the picture.
6. **A "Search" button sits in the scene** (bottom middle), and the people are very small: the picture is a narrow band with black above and below and the camera is far away.

### Day 1: good (sheets 04, 05)
- The group chat "The Haven" opens with "Marcus: You got us out. You call it." and "Ben: Uncle never threw anything out. Hand me your phone. It winds up." In two lines the player knows who they are (the one who leads), where they are (Ben's uncle's farm) and why a phone works. Very good.
- Ben's first job comes as a text over the dock: "Well's dry. A barrel under the gutter would do." with "how?" and "Show me". This is the right way to teach: a person asks, in the story's voice.
- Apps arrive one at a time with a notification ("People installed · see who does what."). It reads as the phone waking up and it keeps the first screen simple.
- The dawn card: "DAY 2 · 06:00 · You made it." with four ticks and "New app · Explore · Amy found a road map." A real reward for the first night.
- DJ Moth's first broadcast explains the phone network and the nights in one breath: "they come when it gets dark. Get behind a wall... If your phone says DuskNet, that's my mast."

### Days 2 to 21: the trail of clues, the best writing in the game (sheet 11)
In the long test's town the chat showed, in order:
- Day 2: "Ben: Beans again." / "Lena: you say that like there's a menu" / "Marcus: A year of beans. I've stopped tasting them. Doesn't stop me being hungry."
- Day 4: "the walker by the wall last night had a phone on it": a lock screen, a year old, "To Mum: beans beans beans. did we get milk".
- Day 11: Lena's photo "last week's pile" / "Ben: Crows still won't go near them." / "Marcus: Burn them anyway."
- Day 12: a shopping list from a house: "Beans NO MORE BEANS, we still have 40 tins from the free box!! — K" and, in a child's pencil, "cookys. and a dinasor".
- Day 21: a school letter: "From Monday, school lunch is free for every child, thanks to our new partner." and Karen Dawson's answer on the slip: "Does he have to? He says it all tastes the same. I'll keep packing his. Also he lost a blue coat."

This is excellent. Nobody explains anything; a family appears out of scraps and the player works it out. The Dawsons' child, who "says it all tastes the same", is the kind of detail people remember.

### What is unclear in that stretch
1. **The mystery is never asked.** The clues answer a question the game has not put: the dead don't rot, the crows won't touch them, everyone ate the free tins. One line would do it, early, from the one who would say it. For example Amy, the medic, after the burn pile: "A year. They should be bones." Then every later clue lands on that.
2. **Papers and phones wait for a tap that looks optional.** A paper in the chat ends with "Scan" and "scan it. might be nothing". The bot never tapped it, and after 76 days Files said "PAPERS · 0 OF 72 · No papers yet" and "Phones · None yet" with six papers and four phones sitting in the chat. A real player who reads the paper in the chat and moves on has the same empty Files. The story's main collection should not depend on a button that says it might be nothing. **Suggestion:** file every paper and phone when it is found, and let "Scan" be the thing that reveals something extra.
3. **A newcomer can be called June, or Rook.** `FIRST_NAMES` (`src/game/06-movement-survivors.js` line 103) and two shorter lists hold both. On day 1 of the review's town "June Larsen wants in"; in the long test's town a survivor called June got the first bite, so the approved scene would read "Bite fever. June's burning up." followed by "Ben: June said put pickles on anything bleeding." June is Greenwater's voice and Rook leads the Toll Kings. Bug B55.
4. **The radio has two names:** the app is "Moth FM", the station is "Dusk Radio".
5. **Moth's morning line carries a machine's tip:** "Morning. Coffee ran out years ago. We are all just like this now. Word is: rain Collector has no Farmer: change someone's profession." The same tip came four mornings running. It makes the story's most human voice talk like a status screen (and "rain" has lost its capital: bug B57). **Suggestion:** keep tips out of Moth's mouth, or let him say them as himself, once ("Somebody's rain collector is standing idle. Not naming names.").
6. **Moth is still mostly jokes.** The story now makes him a man who lost his wife (build list, job 21, Story chat). Every broadcast on the level 10 town's radio page is a joke, or a notice told as one.

### Levels 6 to 20: the story goes quiet
The scenes, where the four talk about what they are living through, exist for levels 1 to 5 only ("Beans again", "They don't rot", "The first bite", "June"). After that the story reaches the player in one way: a paper or a phone found now and then, with the same two lines each time ("this was in a doctor's office" / "scan it. might be nothing") and nobody saying what it means.

In the long test's town the chat got:
- days 22 to 30: the last goal lines and one phone;
- **days 31 to 70: nothing at all, 40 game days**, while the town sat at level 5;
- days 71 to 76 (level 10, new places on the map): a phone and four papers, from a doctor's office, an ambulance wreck, the funeral home and a Channel 6 news van. These are good, and they are the Dawsons and the hospital again;
- days 77 to 123 (levels 10 to 20): two phones, nothing else.

By level 20 the town had found **6 of the 72 papers**. Memories shows weeks 6 to 10 with one moment each. The faction threads (the Toll Kings, Greenwater, the Foundry, Quarantine Command, Helix) carry on and are well written, but they are the older, separate stories: none of them mentions the tins.

This is where the game needs the most story and has the least, because the levels now take real time: a day each from level 6, a day and a half from 11, two and a half from 16. **Levels 6 to 20 are about 25 real days of waiting** (`LV_MIN`, `src/game/14-missions-events.js` line 487). The approved story has what is needed for that stretch (the Clipboard, Count the Tins, Amy's Pit, the Barrel, Moth's Confession); none of it is in the game yet. And a paper lands much harder when someone reacts to it: one line from Amy under the funeral home's paper would do more than the paper alone.

### The ending: still the old one
At the top level the Upgrade page says "The Haven is at the highest level." The ending in the game is the Signal, and it can come as early as level 15: the long test's town sent it on day 98 at level 15, held three nights and met the convoy on day 101 (score 6,022, nobody lost), then played on to level 20 with nothing left to aim at. The Signal: build the Radio Tower, hold three nights, and "THE CONVOY ARRIVES" with a score. The approved story (version 6) ends with the Broadcast on one Loudest Night and says nobody can cross the army's fence, so no convoy can come. Until the new ending is built (build list, job 5), the game's last scene contradicts its own story, and the truth about the tins is never told to the player at all.

The **Wallet** makes it worse. It hides factions the player has not met ("???"), which is right. But for every faction they have met it shows a card to earn by killing its leader, friendly Greenwater included ("Elder Maren · Beat the leader of Greenwater Commune"), and it names the ending from the start: "The Convoy · The ending · Call the convoy and hold out". **Suggestion:** show the ending as "???" until it happens, and show a leader's card only once that faction is an enemy.

### Story: what to do, in order
1. **Ask the question out loud** (one line, levels 1 to 2). Small, Story chat.
2. **Keep June and Rook out of the newcomer names** (B55). Tiny, Bugs chat.
3. **Fix the opening scene's time of day and show the chasers.** Small to medium, Story chat with the Features chat.
4. **File papers and phones when found.** Small, UI chat.
5. **Hide the ending in the Wallet, and a friendly faction's "beat the leader" card.** Small, UI chat.
6. **Fill levels 6 to 10 first:** the next four or five scenes of the approved story as chat scenes, the way "Beans again" was done. This is the biggest gain for the least work, because the system exists and the words are approved. With it: one line from one of the four under each paper that matters. Story build chat.
7. **The new ending** replaces the convoy (build list, job 5). Large; it needs the choices and the three proofs first.

## 2. Is it friendly to use?
**What works.** The phone look is consistent and calm: People, a person's four tabs, Town, Build, Explore, Messages, Files, Memories, the Wallet, the radio and Settings all read the same way, with one main thing per row and big buttons. "PAUSED" over an open menu is clear. The dock's empty places with dashed outlines tell a new player that more is coming. "What would fill the bars" on the Town page is exactly the right help.

**New points** (U81 to U96 in `04-UI.md`; the ChatGPT playtests' U59 to U80 are not repeated here):
- **The first minute is three things at once** (sheet 04): a fight ("Zombie! West side!"), a red "Take command · 2 fighters" button, and a "NEW ZOMBIE · Walker" card, before Ben has asked for anything. ChatGPT said the same (U71). After the prologue, the player's first minute should be one job: Ben's barrel.
- **"No more tips" on day 1 leaves Ben's first line over the dock for good** (seen in the bot's town, then repeated on purpose: on day 3, with four water buildings standing, "Well's dry" is still there: bug B56).
- **With six stocks in three figures the top bar is wider than the screen** (sheet 16): the food icon is cut on the left and the bag on the right.
- **"Search" sits on top of the trip strip** (sheet 16): it covers the squad's faces and the right half of the bar.
- **On the map, "Horde · 2 days" covers the Toll Kings' name** (sheet 16).
- **A level 20 town is a carpet of "FULL" drops** (sheet 16): one bubble to tap for every collector, 30 or more. "Collect all" exists only on the "While you were away" card. The test town had never been collected, so a played town shows fewer, but the chore grows with the town.
- **The trip's return card is still in the old look** (sheet 17): cream paper, brown outline, a green "Collect" button, "EXPEDITION BACK" in the old lettering, over a phone-look screen.
- **Counts that read as broken:** Jobs says "Specialists 9 of 7" (level 10) and "7 of 4" (level 4); Town says "People 22 of 21"; Upgrade says "22 of 17" and "42 of 29" for things where more is better. A player reads "9 of 7" as a mistake.
- **A person's About tab shows six stats as icons with no names** ("11 +2", "1 -1"), and the only help is "gold = Farmer stats".
- **"REPAIRED" floats over the fence in big letters** again and again in the first hours of day 1, while the four mend it by themselves.
- **Small words:** "1 moments" in Memories (bug B58).

## 3. How it looks
**Good** (sheets 06, 10, 13). The town is the game's best asset: buildings are easy to tell apart, the dirt and grass read well, winter looks different from autumn, and the night with its warm windows is lovely. Zoomed in, the people are charming. A level 10 town looks like a place somebody built.

**To improve:**
1. **The opening scene** (above): far camera, narrow band, tiny people. It is the first 3D the player sees and it is the least attractive view of the game.
2. **Stand-in pictures on the phone.** The dawn photo in the chat ("we made it.") is four black shapes on an orange square, and so is the lock screen's photo. All 51 approved phone pictures are in the repo (W297, closed 9 Dec) waiting for the UI chat to show them. This is the cheapest visible gain in this whole list.
3. **Fights** read as bars and numbers over a crowd. Already decided and waiting for the UI chat (W310, C).
4. **The old-look loot card** (U87).
5. **At the normal zoom a face is about ten pixels.** The story is about four people the player rarely sees up close. The chat's round faces carry them; a short look at whoever is talking (the camera easing in for a scene) would do more.

## 4. The items (sheets 09, 11, 15)
- **In the Inventory grid** each item is a small 3D model in a dark square, about 45 pixels, with a count in tiny figures ("×53"). Several are hard to name without tapping: a brown stick, a dark band, two grey dots.
- **On an item's own page** the picture is the same model, bigger, on a dark blue panel: the Crossbow is a thin brown stick with two grey lines. Low contrast, no charm. The words under it are good ("A bow that went to the gym.").
- **The three trial pictures** (Crowbar, Riot Vest, Farmer Fresh poster; `assets/items/art/`) are in the repo and **not shown**: `ITEM_ART` in `src/game/16-loot-expeditions.js` (line 50) is still empty. They look good. The poster is exactly right and belongs to the story. The crowbar and the vest are painted more realistically than anything else in the game, which is flat and chunky; on a phone's item page that reads as "a photo of the thing" and is fine, as long as every item gets one in the same hand. A half-and-half Inventory (some painted, some dark models) would look worse than either.
- **Suggestion:** wire the three in now so you can judge them on the page (W296 is waiting on exactly that look), then do the twenty most-seen items in one batch, and until an item has its picture, give the 3D model a light background so it can at least be seen.

### Mockups made the same night (nothing built)
- **The two trial pictures on their item pages** beside today's Crossbow: `runs/ui_samples/itemart_sheet.png` (`tools/qa/item_art_mock.js`). Both read well, and far better than the model.
- **The opening scene before dawn, with walkers behind the four:** `runs/ui_samples/opening_dawn_sheet.png` (`tools/qa/opening_dawn_mock.js`). The game already gives the four torches in the dark, so the scene looks right with no new art: the clock is the only change, plus walkers that chase. W313.

## 5. Does it seem fun?
- **The first day is.** There is always one clear next thing, something new arrives every few minutes, the night is a real threat and the morning card pays it off.
- **The first three weeks have the story pulling you on.** So do the days when a new place opens and papers come home.
- **The middle has two problems together:** the level timers (a real day or more each) and a story nobody talks about. In the long test's town, level 5 took 6 real hours and the Upgrade page offered "2 h sooner · 25 renown" and "Finish now · 50 renown" with 1,832 renown in hand, so a player can skip it; but what they skip to is the next wait. The game needs something to look forward to each real day from level 6: the next scene, the next paper, the next person.
- **Late on,** the level 20 town's boss night looked the part (a packed crowd at the fence), and "The Haven is at the highest level." is where the game stops giving goals. The ending needs to be the thing level 20 opens.

## 6. The long test (level 1 to 20)
`tools/qa/bug_sweep.py`, seed 13: one bot town from day 1, with bug checks every game hour and a save-and-load check every 15 game days.

- **Run 1, as the game is:** day 1 to day 81. The town reached **level 5 and stopped there**, because levels now take real time (level 6 needs a real day). No bot can play to level 20 in a night any more. 25 findings.
- **Run 2, level waits skipped** (`FAST_LVL=1`, added to the tool tonight): carried on from day 71. It reached **level 20 on day 119** and was at day 175 when the night ended, with 43 people, 10 dead and 10,995 zombies put down. It sent the Signal at level 15 and met the convoy on day 101 (score 6,022). 123 findings.
- **Run 3, a second town (seed 7) with the waits skipped from day 1:** at day 125 and level 10 when the night ended (level 5 on day 15, level 10 on day 56), 24 people, 2 dead. 136 findings.
- **No crash, no page error, no broken number** in either run.
- **What it flagged** (each needs a look by the Bugs chat before it counts as a bug; B59, B60 and the list in `03-BUGS.md`):
  - two buildings on one tile, the Workshop over the Kennel (B59: the overlap is in the save);
  - a rescuer carrying someone, stopped for 3 game hours, eight times at the same spot in the first town (B60); a survivor at 0 health still fighting, four times (B61); in the second town three more stuck walkers: a Guard taking a load "round to another" door, and a Guard on the way to a Rain Barrel for a drink, twice at the same tile (14,18);
  - after a save and load some hurt people come back changed, in both towns (the same four at every check in the first);
  - 4 to 9 people sleeping rough with 28 beds for 27 people (days 102 to 104); one in the second town;
  - people "in one spot and one state for 48 game hours" while free (seven people in the first town);
  - a Blackgate Prison fight longer than a game day, in both towns;
  - Needs you rows that stayed 48 game hours ("10 jobs need a worker", "No backup this week"): 16 and 23;
  - "couldn't reach" the same thing six times in a day: 62 and 73 (it was 19 in run 1).
- **The second town did not get past level 10** in 124 game days: it never earned the Banner that level 11 asks for ("A Banner over the Haven 0/1"). The first town earned its Banners. Worth a look: a player can sit there too.
- **A note for the Balance chat:** with the waits skipped the town's level runs ahead of its people and walls, so its nights are harder than a real player's. From level 10 the clock sat at dawn for two to four game days at a time while zombies were still inside. Treat run 2 as a bug hunt, not as a balance result.

## 7. What I would do next, in order
| # | What | Size | Chat |
|---|---|---|---|
| 1 | Show the 51 approved phone pictures and the three trial item pictures (already in the repo) | small | UI |
| 2 | B55 to B58: June and Rook as newcomers, Ben's stuck line, the radio tip's wording, "1 moments" | tiny | Bugs |
| 3 | Ask the mystery's question in one line; file papers and phones when found; hide the ending in the Wallet | small | Story, UI |
| 4 | The opening scene: night to dawn, chasers on screen, one joke, no doubled lines, no Search button | medium | Story, Features |
| 5 | Fewer bars and numbers in a crowd (W310, decided) and the mob, bodies and blood (W307, decided) | medium | UI, Features |
| 6 | The next scenes of the approved story for levels 6 to 10, as chat scenes | medium | Story build |
| 7 | First game: one setup page; the first minute is Ben's barrel only (with U62, U71) | medium | UI, Features |
| 8 | The top bar, Search over the trip strip, the map's covered name, the old loot card, "9 of 7" (U83 to U90) | small each | UI |
| 9 | Item pictures: the twenty most seen, in one hand | medium | Art, UI |
| 10 | The new ending in place of the convoy | large | Features, Story |
