# The Burning Refinery (sh_summer) at level 9: 20 Dec 2026

Goal: the Refinery a little harder at town level 9 (the normal player won about 80%), without breaking it at level 15.
Target at L9: normal player wins about half (45-60%), smart player clearly more (75-85%).

Tool: `node tools/balance/sh_town.js TOWN.json OUT.jsonl TRIALS sh_summer`, test towns `tools/balance/towns_dec19/L9.json` (squad of 5) and `L15.json` (squad of 6).
'normal' = only the orders the map needs (valves, recipe); 'smart' = also Focus the boss and 3 medkits on anyone under 30%.
sh_town.js changes kept with this commit: `ZH_SEED=N` starts the trial seeds at N+1 so a second run adds new fights; the squad is picked once at full health and
kept, and its walk-in order is shuffled by each fight's seed. Each run file holds normal fights on seeds N+1..N+T and smart fights on N+T+1..N+2T.

## The change

`src/game/19b-stronghold-maps.js`, shPlanSummer: one more burnt zombie in the Gate Yard (`4 + floor(lv/5)`, was `3 + ...`) and a runner in the Control Room
(was two burnt only). Both rooms are on the squad's path. The place's `more: 1.4` still multiplies the counts (gate burnt at L9: 6 -> 7; the control runner stays 1).

## Before / after (pooled over all seed sets run on that code)

| level | player | before: won | mean s | mean downs | after: won | mean s | mean downs |
|---|---|---|---|---|---|---|---|
| L9  | normal | 130/168 (77%) | 76.8 | 3.29 | 128/240 (53%) | 71.7 | 3.58 |
| L9  | smart  | 154/168 (92%) | 79.2 | 2.62 | 188/240 (78%) | 78.6 | 3.16 |
| L15 | normal | 166/168 (99%) | 85.3 | 3.34 | 194/240 (81%) | 84.4 | 4.01 |
| L15 | smart  | 168/168 (100%) | 84.6 | 2.51 | 235/240 (98%) | 87.1 | 3.23 |

Before = `g0_base` (seeds 20001+, 72 per player) + `h_base` (seeds 60001+, 96 per player).
After = `g1_gate1ctlR` (seeds 30001+ and 40001+, 72 each) + `h_final` (seeds 60001+, 96 per player, the confirmation run, same seeds as h_base).

Confirmation run alone (h_final vs h_base, 96 fights per player per level, same seeds):

| level | player | before | after |
|---|---|---|---|
| L9  | normal | 74/96 (77%) | 51/96 (53%) |
| L9  | smart  | 88/96 (92%) | 74/96 (77%) |
| L15 | normal | 95/96 (99%) | 74/96 (77%) |
| L15 | smart  | 96/96 (100%) | 95/96 (99%) |

## Candidates (same seeds 30001+ for all; the three closest also 40001+)

| run | change | L9 normal | L9 smart | L15 normal | L15 smart |
|---|---|---|---|---|---|
| g1_gate1ctlR | gate +1 burnt, control +1 runner (**picked**) | 77/144 (53%) | 114/144 (79%) | 120/144 (83%) | 140/144 (97%) |
| g2 | g1 + boss Cinder atk 17 -> 19 | 35/72 (49%) | 55/72 (76%) | 60/72 (83%) | 70/72 (97%) |
| g3_racksR1 | one more runner in the pipe racks | 88/144 (61%) | 118/144 (82%) | 118/144 (82%) | 140/144 (97%) |
| g4 | gate +1 burnt and tough 2.2 -> 2.25 | 25/72 (35%) | 41/72 (57%) | 24/72 (33%) | 48/72 (67%) |
| g5_gateRbomb | a rotbomb in the gate yard | 87/144 (60%) | 118/144 (82%) | 133/144 (92%) | 142/144 (99%) |

Notes:
- g2 gave exactly the same fights as g1, fight for fight: the boss's attack never mattered. At L9 after the change, losses are wipes (63 of 67 with 4 of the 5 down): about 60% early, at 32-50 s on the way in, the rest at 67-91 s.
- 'tough' is very steep here: +0.05 (g4) dropped both levels by 20-50 points. Counts move it more gently.
- g3 and g5 sit at the top edge of the L9 normal target; g5 barely touches L15. g1 lands mid-target at L9 and takes L15 normal from a near-sure win (99%) to about 80%.
- The L15 smart player still wins almost always (98%); the 6-strong level-15 squad is the reason (a level-9 town brings 5).

## Earlier round (same night, a session that stopped before committing)

Files base4_*, d*_*, e*_*, f*_* (seeds 1001+ / 5001+) and old_tool/ (before the squad-order shuffle) are from a first attempt at this job that stopped
before writing this file. Its f2_gate1ctlR runs are the same change as g1 and agree: L9 normal 36/72 and 41/72, smart 64/72 and 61/72; L15 normal 59/72 and 57/72, smart 71/72 and 70/72.
Its 'd1_t230' = tough 2.3, 'd2_t240' = tough 2.4, 'd3_m155' = more 1.55 (names read from the file names; that session left no notes).

Fights in this round (g*, h*): 3,360.
