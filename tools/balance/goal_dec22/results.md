# People as a reward, 24 at most, and empty workplaces (22 and 23 Dec 2026)

What the owner chose: people are a level's reward and no goal; "Maybe maximum 24 total and no newcoming but child that grow into adult can be unlimited"; workplaces with nobody in them make half; electric buildings run on a short daily check. All runs are the balance bot. The scripts here hold this machine's paths.

## Goals
Levels 1 to 5 ask for buildings (and the Banner). From level 6 a second goal counts buildings that were upgraded: 1 at level 6, one more each level, 14 at level 19.
- It first started at 2. The first upgrade has to be the Lodge (20 wood), so 2 held level 6 towns up. It starts at 1 now, and the goal's line says to begin with the Camp.
- New towns reach levels 2 to 4 at the same game day as before.

## Empty workplaces: half, the same at every level
The first build eased it in (80, 70, 60% at levels 6 to 8). The owner, 23 Dec: "It's weird for the empty building rule to change at low level... I want it to be all the way the same across all level". Now a Rain Barrel, garden, farm, scrapyard, Lumber Camp or Quarry with nobody assigned makes half at every level. A garden that grows half drinks half, and Farmers move to whichever of food and water is short (never one the player placed by hand).

Half from day 1 left 2 of the first 4 new towns badly short of water (216 and 234 hours), so a Rain Barrel makes 4 (was 3) and a Garden Plot drinks 1 (was 2).

| New towns, 18 game days, 4 seeds | Level at the end |
|---|---|
| live game | 12, 11, 11, 10 |
| **half + barrel 4 + garden drinks 1 (built)** | 10, 10, 10, 9 (water short 70, 7, 23, 27 h) |
| half + barrel 4 only | 11, 6, 10, 10 |
| half + garden drinks 1 only | 6, 10, 10, 8 |

Later towns, 8 days, built against live, 2 runs: level 5 start 10, 9 against 8, 9; level 12 start 16, 16 against 17, 17; level 15 start 18, 18 against 18, 18. The level 9 test town stays at 9 either way (no wood).

## Electric buildings: a short daily check
The owner, 23 Dec: "for the worker to only work on the electric building for a little bit in a day and it will have full output the whole day". Generator, Electric Pump, Water Tower, Greenhouse and Ammo Factory keep no fixed worker. A Mechanic walks round them between 6:00 and 20:00, half a game hour at each. The check lasts 30 hours and the next round starts after 18. Missed: half output (a Generator gives 2 power, not 4). An Engineer, then a Civilian, stands in; a Farmer goes to the Greenhouse first. At most 6 checks a person a day.

One Mechanic, 24 people, no Engineer to stand in, 4 days each, some workplaces turned into electric ones to reach the count. "Full" is the share of hours at full output.

| Town | Buildings | Full | Walking a day | Checking a day |
|---|---|---|---|---|
| Level 15 | 4 | 96% | 3.2 h | 1.5 h |
| Level 15 | 6 | 98% | 4.4 h | 2.2 h |
| Level 15 | 8 | 84% | 6.4 h | 2.3 h |
| Level 12 (the Mechanic started on 0 health) | 4 | 77% | 2.5 h | 1.1 h |
| Level 12 (same Mechanic, 2 days in hospital) | 6 | 41% | 1.0 h | 0.5 h |
| Level 20 (raids all day) | 4 | 87% | 5.3 h | 0.7 h |
| Level 20 | 6 | 78% | 9.4 h | 1.2 h |
| Level 20, 2 Mechanics | 8 | 83% | 8.8 h both | 2.0 h both |

The rule that sends a stand-in to a building 26 hours after its last check came after these runs, so real towns with an Engineer should do better.
Whole towns, 4 days, one run each, before and after the daily check: level 15 ended at 15 before, 16 after; level 20 stayed at 20 both ways with no food or water shortage.

## How big towns get with children not limited
30 game days, one run each. A baby needs a free bed.

| Start | Beds as the bot builds them | Beds never short |
|---|---|---|
| Level 15 | 33 people | 46 |
| Level 20 | 40 people | 59 |

Growth was still speeding up when beds were never short. Food and water held, apart from 10 hours short of water in one run. Almost everyone in those towns was born there.
Frame work without the drawing itself, on this machine: 3.0 ms at 24 people, 3.8 at 43, 4.3 at 60 (slowest 5% of frames: 5, 11 and 14 ms). Not measured on a phone, and the drawing cost is not in it.

## Limits
- The bot's trips waited for a store 40% full in the runs before `lv2.py` used `ap2.patch`, so those towns had almost no wood. Every table here is from after that fix.
- 1 to 4 runs per row; single runs differ by a level or two by luck.
