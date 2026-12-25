# Zombie Haven: the story cards, version 6, and the build list (Video chat, 3 Dec 2026, W291)

> Owner, 3 Dec, 12:58: "Ok I agree with your suggestions. Do another run of review with a maximum of 10 times."
>
> **Done.** All 29 suggestions of `35-STORY-VS-GAME.md` are in the cards (version 6: `tools/story/story.txt`, `choices.txt`; page https://claude.ai/artifact/A2WD7SJmbt3BuMUnM6p2Rw). Then the review ran again, this time against the game's code. **Four rounds; the fourth found nothing new.** What is left over is a build list of 22 jobs by chat (first tab of the page, "Build list"; source `tools/story/gamecheck.txt`). Nothing is built. Claude read the code and did not play the game; no balance numbers were run.

## What version 6 changed (the 29 suggestions)
- **Driving is back** (Claude's mistake in check 8): Marcus drives a Pickup Truck once one is found (trips, from level 3) and restored in a Garage; on foot until then.
- **The game's own places and names** (new rule 14): Marcus sleeps in a Tent of his own by the gate (no shed exists); tins are kept in "the store" (Supply Crates, Storehouse, Warehouse); the old barn is scenery (the model exists); the plant's third part is the tanks; the Chairman's papers are in the Records Office's Board Room; the count of friends is shown in Messages.
- **Greenwater:** Elder Maren leads, June is her granddaughter. A raid kills Maren; June takes over and never forgives (no nephew).
- **The four's jobs** as in the game: Marcus the guard who drove every road, Lena the scavenger, Amy the medic, Ben the farmer.
- **Killing a leader** pays at once (a Victory Banner and their best gear, as the game does) and costs at the ending.
- **The Foundry** has something only it has: Foundry steel, for the best armor and the cure's vat. It still turns jealous by itself; work for Hale's people cools it.
- **The ending** is one Loudest Night in three waves, scored afterwards; no convoy.
- **Numbers:** selling the papers pays 80 scrap; Lena is away three days with one boss night.

## The review rounds
1. **Round 1 (9 findings, from reading more of the code):** the cure's twelve steps already name what they need (four seasonal feeds, salt from the Larder, Helix glass, a Foundry vat, the Shepherd's tin, the plant's last tank): now on the cure card. The Bloated first come at level 5, so "Bob" moved from 4 to 5. There is no "Soldier zombie": the quartermaster is found on a trip to the Military Checkpoint, which exists. The home map has no barn or farmhouse: the farmhouse "burned long ago" and the barn is scenery. The Records Office already has a Board Room. The army's supply drop to a friendly town is ration packs, which are tins. The game picks the immune survivor at level 9, the story at 3 or 4 (build list). The "convoy" that saves a dying town can't cross the fence (build list: reword). "Contacts" does not exist: Messages.
2. **Round 2 (3):** if you killed the Shepherd for his tin, his congregation comes at the end in his place. If the wall falls on the Loudest Night, Greenwater's rescue truck comes only if Greenwater is your friend. Your town has children, who ate the same tins: said on "Tell the town".
3. **Round 3 (1):** "The armory" at Fort Harlan read like your own Armory building: now "Fort Harlan's armory".
4. **Round 4:** nothing new.

## The build list

### Features chat
1. **Two kinds of food, pickles, and the town's food setting.** *Needs:* Tins and fresh food kept apart; Pickles as a thing you trade for; the setting "Eat tins / Fresh first / No tins"; after level 10 the four refuse tins unless you open the store. *Has:* Food is one number. *Job:* The first job, because most story choices act on it. Old towns keep their food as fresh food.
2. **Getting up after death, and clearing.** *Needs:* Each person carries a hidden amount of Freshlock: tins raise it, a jar of pickles a day lowers it. Someone who dies above the line leaves a body that becomes a walker inside your walls unless it is seen to in time. "The first grave" marks the first death that stays down. *Has:* A dead survivor is removed and the town holds a vigil. *Job:* New. It makes every death more dangerous, so the Balance chat tests it before it is switched on.
3. **Bite fever.** *Needs:* A wound from a bite can turn into three days of fever, which can kill. Pickles break it overnight. Fevers count toward the army's tally of how sick your town is. *Has:* Wounds and medical buildings exist. The army already counts how sick the town is and stops your trips when it is too high. *Job:* Add fever as one more state of a wound, and feed it into the tally that is already there.
4. **Remembering your choices.** *Needs:* Seventeen choices whose results come a day later and again many levels later. *Has:* The game can ask a question by text with reply buttons, and continue some days later. It does not keep the answers. *Job:* One store for every answer, read by later scenes and by the ending.
5. **The last night, three ways, and six endings.** *Needs:* Moth reads it or Amy reads it: one Loudest Night in three waves. Nobody broadcasts: Sunnyside's guards come to your wall. The deal: a contract to sign after four weeks. Then one of six endings. *Has:* "The Signal": a Radio Tower and four long-term goals, then three nights of hordes and a convoy that scores your town. *Job:* Rebuild the Signal as the Broadcast: the three proofs replace the four goals as the key (the Mast already asks for all three), three nights become three waves in one night, the convoy goes, the score stays.
6. **Leaders who die, and who takes over.** *Needs:* Elder Maren dead: June leads and never forgives. Hale dead: the workers. Rook dead: road gangs. Voss dead: nobody inside. A faction whose leader you killed can never be your friend. The Toll Kings can become allies through Lena. After the truth is out, each friend acts only if you gave it a reason. Messages shows "Friends: 3 of 5". *Has:* A beaten faction goes quiet for some days and comes back weaker under the same leader. Four factions can be allies; the Toll Kings cannot. *Job:* A "leader is dead" state for each faction, an alliance for the Toll Kings, and the count in Messages.
7. **The Brewery.** *Needs:* Twelve stages that grow the brine stronger, using a feed from each seasonal stronghold, salt from the Larder, Helix lab glass, a Foundry steel vat, the Shepherd's tin and the plant's last tank. A friend hands its item over; from an enemy you take it in a raid. *Has:* Every one of those items already exists as something the squad brings home. The Brewery itself was never built. *Job:* Build the Brewery and its twelve stages, and let allies give their item.
8. **The horns.** *Needs:* Storm horns fitted to the Radio Tower, with their own mission. *Has:* The Radio Tower exists. *Job:* An add-on to the tower.
9. **The four as special people.** *Needs:* Marcus moves into a tent of his own by the gate. Each of the four can do one thing nobody else can (rule 6). Your immune survivor is found at level 3 or 4. *Has:* The four start as a Guard, a Medic, a Scavenger and a Farmer and are otherwise like anyone else. The immune survivor is picked when Helix arrives, at level 9. *Job:* Mark the four, add their rules, and pick the immune survivor earlier.
10. **Story moments on trips.** *Needs:* Hollis's cellar, Sunnyside seen from the road, Greenwater's graveyard, the quartermaster at the Military Checkpoint, the wrecked delivery truck. *Has:* Trips exist, with the Military Checkpoint among them, and a wrecked pickup can be found from level 3. *Job:* These are text and a picture during a trip, not new maps.
11. **Sunnyside answers what you do.** *Needs:* The buyer, the squeeze on prices, the night break-in, the offer and its weekly crate, the raid that costs her, the hungry people after the plant shuts. *Has:* Sunnyside is only a place you raid at the end. *Job:* New events, on the text-thread system the game already has.
12. **The "convoy" that saves a dying town.** *Needs:* Nobody may cross the army's fence. *Has:* A town down to its last few people is sent "a small convoy at dawn". *Job:* Keep the rule, change the words: they are stragglers from the highway camps.

### Strongholds chat
13. **Three new places.** *Needs:* St. Mary's Hospital, the Channel 6 studio, Fort Harlan. All three are optional. *Has:* Not built. The Overrun Clinic and Blackgate Prison are the nearest. *Job:* St. Mary's as the main building behind the Overrun Clinic, so one map serves both. The other two are new maps and can come last.

### Balance chat
14. **Something only the Foundry has.** *Needs:* The best armor (plate, military, SWAT) and the cure's vat need Foundry steel: by trade as a friend, or by a raid on their yard each time. *Has:* Armor comes from your Armory, your Workshop, trips and traders. Beating Hale gives a Banner and his best kit. So as an enemy the Foundry costs you almost nothing. *Job:* Add Foundry steel to those recipes and test both roads.
15. **Pickles: how many, and from where.** *Needs:* A jar a day clears one person in about five levels. A raid on Greenwater yields twelve jars. Without Greenwater, a bite can kill. *Has:* Nothing yet. *Job:* Set the numbers so that a town at odds with Greenwater suffers but can still finish the game.
16. **Numbers behind the words.** *Needs:* "Hordes shrink", "fights worse", "mood drops", "a week". *Has:* Horde size follows your level; mood exists; a boss comes about every third night; a toll is about 28 scrap at level 11. *Job:* Proposal: "hordes shrink" is the horde of two levels lower; "fights worse" is a quarter less damage for that night; "a week" is seven game days. Selling the papers pays 80 scrap, not 400. Lena is away three days, not two weeks.
17. **Is any road simply the best?.** *Needs:* Three roads, six endings, seventeen choices. *Has:* Not built, so not testable. *Job:* Before any of it is published, the balance bot plays every road. On paper the "kind" answers (give the blood, bury the tins, tell the town, let Rook go) cost too little; each should cost something you feel that week.
18. **The Foundry's jealousy against the story.** *Needs:* Hale's friendship is yours to win or lose. *Has:* The Foundry turns jealous by itself when your town outgrows it, and ends at war. *Job:* Let work for Hale's people and Bob's badge cool the jealousy, so the story can hold him as a friend.

### UI chat
19. **Files, the food setting, and choices that show their price.** *Needs:* A Files app: papers in folders, drives, found phones, the timeline, "What you decided". A screen for the town's food. Every choice shows what it gives and what it costs before you answer. *Has:* Messages, Memories and the radio's old broadcasts exist. The things the squad brings home sit in a hidden list. *Job:* One screen at a time, each shown first.

### Art chat
20. **The barn, the graveyard, the horns, and small things.** *Needs:* The old barn on your land (the loft, where Amy hides, where the charger is found). A graveyard. Horns on the tower. Tins and pickle jars as pictures. A bar on Marcus's tent. *Has:* A barn model exists already: it stands in Greenwater's camp. The rest is new. *Job:* Reuse the barn as scenery on the home map. The others are small models.

### Story chat
21. **The words.** *Needs:* Version 6 of the cards. *Has:* The walkthrough's dialogue is still the old version. The approved story page still has the old dates. About half of Moth's radio lines today are jokes ("cloudy, with a chance of teeth"), and he is now a man who lost his wife. *Job:* Rewrite the walkthrough to version 6; correct the story page; go through Moth's lines and keep the jokes that a tired man would still make.
22. **June and Elder Maren.** *Needs:* Elder Maren leads Greenwater; June, her granddaughter, trades and talks. "Gran's rule" is hers. *Has:* June is the voice in texts and on the radio. Elder Maren is the boss of the raid on Greenwater. Nothing connects them. *Job:* A few lines in June's texts, and Maren's name on the barrel.

## 4 Dec: approved, and the order (owner, 05:44: "I am ok with all of them start them give me mock up if need for approval")
All 22 jobs are approved to start. Each is still shown as a picture first where it has a screen, and built one change per build. **Order, by what depends on what:**
1. **Two kinds of food, pickles, the town's food setting** (Features, UI). Everything else acts on it. **Mockups sent 4 Dec:** `runs/ui_samples/story1_sheet.png` (`tools/qa/story1_mock.js`): A the stock (fresh food, tins, pickles, what was eaten today); B the setting (Eat tins, Fresh first, No tins); C a story choice in a Messages thread, each reply showing what it gives and what it costs, asked by one of the four.
2. **Remembering your choices**, and the first two choices, which the game already half has: the toll (level 3) and Voss's blood sample (level 9).
3. **Bite fever**, tied to the army's count of how sick the town is.
4. **Getting up after death, and clearing** (the Balance chat's bot tests it before it is switched on).
5. **Factions:** a dead leader's successor, the Toll Kings as allies through Lena, "Friends: 3 of 5" in Messages, Foundry steel, the Foundry's jealousy.
6. **Sunnyside answers what you do** (the buyer, the squeeze, the break-in, the offer).
7. **The four as special people**, story moments on trips, the reworded "convoy".
8. **The Brewery**, then **the horns**.
9. **The last night three ways, and the six endings.**
10. **The three new places** (Strongholds chat), last.
Alongside, not blocking: the Files app (UI); the barn, graveyard, horns and icons (Art); the words and Moth's lines (Story); the numbers and the bot run of every road (Balance).


## Step 2 of the longer game (levels 6 to 15): what is built, and the choices kept for later builds (25 Dec)

Built on `claude/project-thread-c3uhmt`, not live. Code: `src/game/15b-story-level11.js` (level 11) and `src/game/15c-story-places.js` (the places). Checks: `tools/qa/level11_check.js`, `tools/qa/places_check.js`. A later build reads a choice with `chose('<name>')` and the day of a scene with `slDone('<name>')`.

| Scene | Level | `chose()` name and answers | What it does now | Waits for a later build |
|---|---|---|---|---|
| St. Mary's | 9 | `stmarys`: `come`, `stay` | come: seven join as beds allow, Jo Mercer heals the wounded 2% an hour, two are too ill to work (`q.frail`), 2 medicine a week. stay: 5 medicine now, a squad home from a trip gets 30% health back | The hospital as a map to walk through |
| The buyer | 11 | `buyer`: `refuse`, `sell` | refuse: trader prices +25% for 14 days, the next toll doubled, a search. sell: 80 scrap, 6 medicine, 4 fuel, `deals.*` leave Files, no break-in | "Proof 0 of 3" and the second copy of the contract |
| Hollis | 11 | `hollis`: `tell`, `quiet` | tell: four join. quiet: Marcus at 85%, the nine come nine levels on (`S.sc.holAt`) | The night of "the Hollis five" after `tell` |
| Rook | 12 | `rook`: `let`, `fight` | let: Kings +20, boss hordes +8% (`S.sc.rookCans`). fight: no more tolls (`S.sc.noToll`), 40 cans, a raid and revenge, Lena hits at 80% for a week | The thread renamed "Rook", clip V16, the scene if Rook died in a raid before this, riders on the Loudest Night |
| Lena · the crown | 13 to 15 | `crown`: `stay`, `go` | go: Lena away 72 hours with a boss night inside them; home: Kings allies, no toll, four riders join | |
| The leak | 13 | `leak`: `leave`, `stay`; the person is `S.sc.leak` (id), `q.leak` | leave: they go, mood +5. stay: a jar a day, mood down three days | Helix's raid night (the factions build) reads it and sets `fac('helix').barrelNight = S.day` |
| Voss quits | 14 | none | Not built: it plays the morning after `fac('helix').barrelNight`, which nothing sets yet | The raid night; clip V13 and the plant's plans |
| Channel 6 | 12 | `ch6` (planned): `radio`, `okafor` | Not built | Both answers promise the Loudest Night or a squad at the gate |
| Fort Harlan | 14 | `harlan` (planned) | Not built | One answer promises the Loudest Night |
| "We need paper" | 15 | `paper` (planned): `moth`, `amy`, `nobody` | Not built | All three roads (the Mast, the broadcast, the Loudest Night) |

New words, not yet approved by the owner: Lena's "st mary's still has a light on upstairs. i'm going to look" (the storylevels test fails on this line until it is on the approved page), and Quarantine Command's "Document inspection. Stand aside." (the search after refusing the buyer).
