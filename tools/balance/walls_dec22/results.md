# Test towns with the best walls their level allows (22 Dec 2026)

Branch `claude/project-thread-6qzs72` (from 3D.619). Not merged, not published. No game code changed.

## What was wrong
- The balance bot (`tools/balance/ap.js`) knew only the Wood Fence and the Stone Wall. It never built a Log Palisade or an Electric Fence.
- It put gates only where a road crosses the wall. No test town has a road, so none had a gate. The level 15 and 17 test towns were closed all round: nobody could walk out until zombies broke a piece.

## Towns now
| Town | Before | After |
|---|---|---|
| 3, 5, 9 | 24 Wood Fence | unchanged: these towns still have the Camp, so Wood Fence is all they can build |
| 12 | 52 Wood Fence, open | 96 Log Palisade, 4 gates, sealed |
| 15 | 100 Wood Fence, no gate | 96 Log Palisade, 4 gates, sealed |
| 17 | 100 Wood Fence, no gate | 112 Electric Fence, 4 gates, sealed |
| 20 | 74 Wood Fence, 42 Stone Wall, no gate, 2 broken | 112 Electric Fence, 4 gates, sealed |

The wall materials were given for free. Everything else in each save is identical (compared field by field).

## Does it change balance results? Yes, for town fights
8 game days a run, 4 seeds per version. "Old" is the old walls and old bot; "new" is the new walls, gates and bot together, so the two effects are not separated.

| Town | Knocked down, old | Knocked down, new | Deaths, old / new |
|---|---|---|---|
| 19 Dec study town, level 9 | 12.2 (8 to 15) | 6.8 (5 to 9) | 1.5 / 1.0 |
| 19 Dec study town, level 15 | 17.5 (9 to 22) | 9.8 (8 to 12) | 3.8 / 2.8 |
| Level 20 test town | 39.5 (36 to 42) | 32.2 (24 to 39) | 6.5 / 6.5 |

- The night-rules, horde and crowd-fight studies used the 19 Dec level 9 and 15 towns. Their absolute numbers are for towns with poorer walls and no gates. Both sides of each comparison had the same walls, but the size of an effect may differ behind good walls; not re-run.
- The early-game study is affected least: a Camp town can only build Wood Fence. Its later days (after the Lodge) used the old bot.
- Stronghold and raid camp results are not affected: those fights don't use the town's walls.
- 4 seeds per version is enough to see a large change, not to size it exactly.

The bot also upgrades by itself, with no free materials: the old level 12 town went from all Wood Fence to mostly Log Palisade and some Electric Fence in 12 days (2 runs).

## Is a real player told? Not clearly
Read in the code of 3D.619; the Defense page and the wall tool were also seen on screen.
1. The Lodge's completion card lists what opened but not the Log Palisade. The Fort's card names Stone Walls but not the Electric Fence.
2. Every shortcut to the wall tool (Town's Walls shortcut, the gap finder, the wall mission) opens on Wood Fence, even in a level 20 town. Only Build, Defence shows the others.
3. "Put a stronger wall on a weaker one to upgrade it" is only in the Field Notes, which leave out the Electric Fence.
4. Town, Defense shows the number of pieces and the weakest one's health, not what kind they are or that a better kind is open.

## Checks
- `tools/qa/test_town_walls_check.py` (new), `tools/qa/test_towns_check.js`, `tools/balance/story_bot_check.py`: pass.
- `tests/run_tests.py kidrename oldbeds` (the two that read test towns): both fail, and fail the same way on 3D.619 without this change. The rest of the suite was not run, as no game code changed.

Compare with the old bot: `AP.oldWalls = true`. Redo the walls: `python3 tools/build/test_towns.py walls`.
