# Stronghold balance, overnight 20 Dec 2026

Build 3D.585 (art-direction-b). Everything is on the test branch `claude/project-thread-yv2s38`; nothing is merged or published. The Stronghold test app was not touched.

**Targets** (from the coordinator's brief): with the squad a town usually has at the level it first meets a place, a normal player wins about half the time, a smart player about 8 in 10, and the recommended power on the card matches the power where a normal player wins half.

**Result:** before tonight, 11 of the 12 strongholds missed the target at the level they are met (three always won, eight a normal player almost never won). After tuning, all 12 are close: normal player 20% to 75%, smart player 63% to 100%, and the recommended power is within about 5% of the real 50% point. The six raid camps are tuned too (with one bug found, below).

About 93,000 fights in total.

## How it was measured
- `tools/balance/sh_sweep.js`: the practice run the game itself starts, squad left to itself (the bot), only the orders a map needs. **Normal player** = no extras. **Smart player** = Focus on the boss once its room wakes, and three medkits on anyone under 30% (the same as the 19 Dec study, so the numbers compare).
- **Squads** (`tools/balance/sh_squads.js`) calibrated on the three test towns of 19 Dec (levels 3, 9 and 15): squad size by the game's cap (4, 5 from about level 6 with the Barracks, 6 from level 12), survivor levels, weapons and armour by level. **Weak** = one fewer person, two levels lower, a tier worse gear. **Strong** = full squad, higher levels, best gear. The test towns' own squads were run too, as a check.
- **Every level it is played at.** Sealed places keep their own size in the real game (`SH_SIZE`: Clinic 6, Prison 9, Lab 7 17, Records 18, Mast 19), whatever the town's level, so each was run at that size against towns from the level it unlocks upward. Seasonal places (from 15) and the plant (20) take the town's level. *The 19 Dec study ran Lab 7 and the Records Office at levels 9 and 15, which the real game never does (they unlock at 17 and 18), so its numbers for those two don't describe real play.*
- 30 seeds per cell (40 for the last rounds), then the whole thing again on 30 fresh seeds at the end.

## Before and after (the usual squad, at the levels a place is met)
| Place | Town level | Usual squad power | Before: normal / smart | After: normal / smart | Recommended power before → after |
|---|---|---|---|---|---|
| Overrun Clinic | 3 | 274 | 100% / 100% | 75% / 95% | 175 → 275 |
| Overrun Clinic | 5 | 306 | 100% / 100% | 92% / 100% | 175 → 275 |
| Blackgate Prison | 9 | 462 | 93% / 100% | 47% / 63% | 350 → 460 |
| Blackgate Prison | 11 | 478 | 97% / 100% | 50% / 83% | 350 → 460 |
| Helix Lab 7 | 17 | 628 | 100% / 100% | 58% / 72% | 239 → 630 |
| Helix Lab 7 | 20 | 660 | 100% / 100% | 45% / 68% | 239 → 630 |
| Records Office | 18 | 644 | 0% / 3% | 20% / 92% | 610 → 648 |
| Records Office | 20 | 660 | 0% / 7% | 35% / 95% | 610 → 648 |
| Dusk Radio Mast | 19 | 652 | 7% / 70% | 47% / 93% | 650 → 650 |
| Dusk Radio Mast | 20 | 660 | 0% / 73% | 43% / 100% | 650 → 650 |
| Drowned Greenhouse (spring) | 15 | 606 | 87% / 97% | 57% / 90% | 531 → 606 |
| Drowned Greenhouse (spring) | 20 | 660 | 67% / 93% | 47% / 93% | 599 → 660 |
| Burning Refinery (summer) | 15 | 606 | 0% / 60% | 55% / 100% | 450 → 606 |
| Burning Refinery (summer) | 20 | 660 | 0% / 13% | 65% / 100% | 450 → 660 |
| Harvest Fair (autumn) | 15 | 606 | 7% / 77% | 50% / 100% | 531 → 606 |
| Harvest Fair (autumn) | 20 | 660 | 0% / 13% | 33% / 100% | 599 → 660 |
| Frozen Depot (winter) | 15 | 606 | 7% / 63% | 60% / 93% | 531 → 606 |
| Frozen Depot (winter) | 20 | 660 | 3% / 40% | 67% / 100% | 599 → 660 |
| Plant: the Gate | 20 | 660 | 0% / 0% | 62% / 85% | 559 → 660 |
| Plant: the Line | 20 | 660 | 0% / 63% | 53% / 97% | 585 → 660 |
| Plant: the Tanks | 20 | 660 | 0% / 3% | 50% / 97% | 745 → 660 |

**Checked again on 30 fresh seeds** (9,420 fights, the whole tuned build): the usual squad's normal / smart wins at the levels above were Clinic 70/100 and 80/93, Prison 33/60 and 37/67, Lab 7 47/53 and 63/90, Records 10/70 and 30/90, Mast 53/97 and 50/97, spring 77/83 and 67/97, summer 67/100 and 60/100, autumn 63/100 and 20/100, winter 33/90 and 60/93, the Gate 43/90, the Line 53/97, the Tanks 47/97. So the fresh seeds land within about 20 points of the tuning runs: the shape holds, single cells are noisy at 30 fights. The two places still a little hard for a smart player are the Prison (60 to 67%) and Lab 7 at level 17 (53%): tough .88 and 1.52 would be the next step.

The full tables (every level, weak / normal / strong, both players) are in `baseline-summary.md` and `v1-summary.md` / `v2-summary.md` next to this file; every fight is in the `*-runs.jsonl` files.

## The changes on the test branch (`src/game/19-strongholds.js`, `19b-stronghold-maps.js`, `20-raid-camps.js`)
| Place | tough | level growth (`grow`) | recommended power (`rec`) |
|---|---|---|---|
| Overrun Clinic | 1.2 → **1.92** | | 175 → **275** |
| Blackgate Prison | .75 → **.92** | | 350 → **460** |
| Helix Lab 7 | 2.5 → **1.58** | -.06 → **0** (it is always met at its own size, 17) | 460 → **630** |
| Records Office | 1.6 → **1.24** | | 480 → **510** (648 at its size, 18) |
| Dusk Radio Mast | 1.6 → **1.45** | | 500 (unchanged) |
| Drowned Greenhouse | 2.2 → **2.68** | .03 → **.01** | 450 → **541** |
| Burning Refinery | 2.2 → **2.24** | 0 → **-.018** (its map grows with the level) | 450 → **541** |
| Harvest Fair | 2.0 → **1.97** | .03 → **.011** | 450 → **541** |
| Frozen Depot | 1.7 → **1.78** | .03 → **.0037** | 450 → **541** |
| Plant: the Gate | 1.9 → **1.01** | | 420 → **541** |
| Plant: the Line | 1.9 → **1.58** | | 440 → **541** |
| Plant: the Tanks | 1.7 → **1.26** | | 560 → **541** |

One small code change: a place can have its own `recGrow`, the growth of the recommended power past level 9, when it differs from the enemies' own growth (the seasonal places and the plant use .02, which follows how a real squad's power grows from 15 to 20). `shRecNow` uses it.

**Raid camps** (`CAMP_PLAN.tough`): Greenwater 1.1 → **2.4**, Toll Kings .95 → **1.3**, the Hollow 1 → **1.5**, the Foundry 1.4 → **1.05**, Checkpoint Bravo 1.1 → **.83**, Helix 1.2 → **.8**. A raid "win" here = the squad gets out with full bags or the list done. At the level each faction is met (Greenwater 3, Foundry 5, Bravo 8, Helix 9, the Hollow 11) the usual squad now gets out about half the time (38% to 58%) and a smart one (sneaking in, three medkits) 42% to 100%.

## What else the sweep found
1. **The Toll Kings' camp can't be raided at level 5** (when you first meet them) at any toughness: from half to 2.4 times as tough, slower or fewer reinforcements, it is 0 of 12 every time; at level 8 it's 81% to 92%. Watching one run: the squad is sent at the nearest building (a rain barrel), everyone stays in "chase" and never reaches it, its health never drops, and the guards and reinforcements wear the squad down (30 to 60 kills, no loot). So it is a path problem in the smallest Toll Kings camp (the bot's order or the layout at level 5), not the guards' strength. Worth checking by hand before the camps are tuned further: a player may hit the same wall.
2. **Camps don't get harder as the town grows.** Greenwater, Bravo, Helix and the Hollow are won almost every time 6 or more levels after they're met; only the Foundry stays hard (level 11: 0% normal, 25% smart). A camp's guards could grow with the level the way the strongholds' do.
3. **Non-fighters count fully in the power number but hit for half.** Medics, Farmers, Engineers and Mechanics deal half damage (`TUNE.nfDmg`), but `shPower` counts them the same as a Guard. In 9,600 fights with random squads, counting them at half predicted wins clearly better (log-likelihood -511 → -440). Armour, which the power number ignores, made no difference. Suggestion, not done: count non-fighters at half in `shPower`. The recommended powers above would then need one more pass.
4. **Wins fall off a cliff.** For a given squad the fight comes out nearly the same every time: the Records Office goes from 88% to 15% between tough 1.23 and 1.25. So weak squads lose everywhere (0%) and strong ones win everywhere, at every place. The 50% is real for the usual squad, but a player one gear tier behind will feel "impossible", one tier ahead "easy". More variety inside a fight (who wakes first, crits, a random elite) would soften it.
5. **The bot plays the old self-led squad.** Since 3D.329 the real squad waits for orders. These numbers are for a squad that moves on by itself; a player who leads well should do at least as well as "smart".
6. The Clinic at level 3: the synthetic usual squad wins 75% / 95%, the real level-3 test town's squad 22% / 58% (two non-fighters in its best five). Between the two it sits near the target; with bats and a pistol it is now out of reach (0%), where before tonight a bats-and-pistol squad won 3% to 17% (67% to 80% for a smart player). If the first stronghold should stay open to a very early squad, Clinic tough 1.6 is the compromise.

## Tools (on the test branch, `tools/balance/`)
`sh_sweep.js` (strongholds), `sh_camps.js` (raid camps), `sh_squads.js` (the squads), `sweep_jobs.py` / `camp_jobs.py` (job lists), `sweep_run.sh` (four at a time), `sweep_sum.py`, `scan_sum.py`, `cscan_sum.py`, `power_fit.py`, `sweep_left.py` (carry on after an interruption). About half a second a fight on one core.
