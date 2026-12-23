# People as a reward, 24 at most, and empty workplaces (22 and 23 Dec 2026)

What the owner chose: people are a level's reward and no goal; "Maybe maximum 24 total and no newcoming but child that grow into adult can be unlimited"; "Yes, half from level 6" for workplaces with nobody in them. All runs are the balance bot. The scripts here hold this machine's paths.

## Goals
Levels 1 to 5 ask for buildings (and the Banner). From level 6 a second goal counts buildings that were upgraded: 1 at level 6, one more each level, 14 at level 19.
- It first started at 2. The first upgrade has to be the Lodge (20 wood), so 2 held level 6 towns up. It starts at 1 now, and the goal's line says to begin with the Camp.
- New towns reach levels 2 to 4 at the same game day as before.

## Empty workplaces: eased in
A level 5 town played for 10 game days, 5 runs each. Runs differ a lot from each other, so only the big gap counts.

| Empty workplace makes | Level at the end, each run | Average |
|---|---|---|
| all of it (before) | 8, 8, 10, 12, 10 | 9.6 |
| half from level 6 | 8, 9, 7, 8, 8 | 8.0 |
| **80%, 70%, 60% at levels 6 to 8, half from 9 (built)** | 10, 10, 7, 10, 9 | 9.2 |

Why straight to half was hard: less water means no trips, no trips means no wood, no wood means no Lodge. Three things were built to help: the easing in, a farm that grows half drinks half, and Farmers who move to whichever of food and water is short (before, they all stood in the gardens while the barrels were empty; nobody the player placed by hand is moved).
Levels 12 to 17 with half: slower than before (level 12 towns gained 2 to 3 levels in 8 days instead of 3; level 15 towns 0 to 2 instead of 1 to 3) and no town ran dry for long. These later runs were done before trips worked in the test (see below), with straight half, which is the built share at those levels.
The level 9 test town gets no further in 8 days with or without the rule: it has no wood.

## How big towns get with children not limited
30 game days, one run each. A baby needs a free bed.

| Start | Beds as the bot builds them | Beds never short |
|---|---|---|
| Level 15 | 33 people | 46 |
| Level 20 | 40 people | 59 |

Growth was still speeding up when beds were never short. Food and water held, apart from 10 hours short of water in one run. Almost everyone in those towns was born there.
Frame work without the drawing itself, on this machine: 3.0 ms at 24 people, 3.8 at 43, 4.3 at 60 (slowest 5% of frames: 5, 11 and 14 ms). Not measured on a phone, and the drawing cost is not in it.

## Limits
- The bot's trips waited for a store 40% full in the runs before `lv2.py` used `ap2.patch`, so those towns had almost no wood. The table of level 5 towns is from after that fix.
- 1 to 5 runs per row.
