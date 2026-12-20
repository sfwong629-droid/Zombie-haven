# Early-game balance overnight, 20 Dec 2026

Branch: claude/project-thread-54326v (live game 3D.585 + test switches). Nothing merged, nothing published.
About 3,600 simulated stronghold fights and about 200 simulated towns (fresh towns from day 1 and the 19 Dec level 3 test town; idle, normal and smart test players).
All new game numbers sit behind `window.ZH_BAL` switches that are off by default, so the branch plays exactly like 3D.585 unless a test turns them on.

## 0. Test-player fix (changes every earlier early-game number)
The test player answered every card with a random button, so it turned 2 of 3 newcomers away at the gate. With `AP.welcome` it says Welcome.
Fresh towns played straight through, 30 game days:

| | Level 3 reached | Level 4 reached | Lodge built by day 30 |
|---|---|---|---|
| Old test player (4 towns) | day 10 to 16 (avg 12.8) | avg day 24 | 2 of 4 |
| Welcomes newcomers (8 towns) | day 3 in all 8 | avg day 17 | 5 of 8 |

Day 3 is about 20 minutes of open play, so the first-sitting target (level 3 in about 30 minutes) is met. The "Lodge on day 18 to 24" from the 19 Dec study was mostly this bug.

## 1. Level 3 too easy
Level 3 test town (19 Dec), 10 to 12 game days per run (the town reaches level 4 partway), test player welcomes newcomers. Round 2, 6 towns per player.

| Version | Knocked down per boss night (idle / normal / smart) | Deaths per 10 days (idle / normal / smart) | Ordinary nights with nobody down, normal |
|---|---|---|---|
| Today | 0.42 / 0.91 / 0.75 | 0.17 / 0.17 / 0 | 70% |
| **Pick (B)**: full-strength boss from level 3, big hordes 48 / 56 / 64 at levels 3 / 4 / 5 (were 32 / 40 / 48) | 1.04 / 1.63 / 1.52 | 0 / 0 / 0.33 | 78% |
| F: B + horde zombies 50% health (were 33%) | 1.36 / 1.48 / 1.43 | 0 / 0 / 0 | 71% |
| G: hordes 56 / 60 / 64, 43% health, 15% runners | 1.00 / 1.73 / 1.75 | 0 / 0 / 0.2 | 62% |

Round 1 (old test player, 4 towns each, 60 runs) agreed: of five versions, only the ones with the full-strength boss from level 3 moved boss nights.
- B roughly doubles the knockdowns on a boss night and keeps deaths rare; ordinary nights stay about 3 in 4 comfortable (target).
- G bites harder but makes ordinary nights tense too often (62% quiet).
- Idle towns still mostly lose people by hunger (they walk away: 20 to 30 leave per 6 towns), not in fights.
- The smart test player is no better than the normal one at level 3 (its extra habits are traps and medkits, which barely matter here).
- Code: `ZH_BAL.early = 2` (the boss's 60% health and 75% hit now end after level 2, was level 5) and `ZH_BAL.mob = {3:48,4:56,5:64}` (MOB_LVL).

## 2. Early wood
Fresh towns, normal player that welcomes newcomers, 30 game days, 8 towns per version (4 and 3 for the last two; the night ran out).

| Version | Lodge built by day 30 | Days with under 3 wood | Average wood in stock | Level 4 reached |
|---|---|---|---|---|
| Today | 5 of 8 | 43% | 7.6 | day 17.1 |
| W1: +2 wood per load kept to level 5 (was level 3) | 7 of 8 | 38% | 9.6 | day 17.1 |
| W2: trees used with zombies 4 tiles away (was 6) | 6 of 8 | 42% | 5.8 | day 16.6 |
| W3: W1 + W2 | 6 of 8 | 39% | 6.8 | day 17.5 |
| **W4: upkeep paid from scrap first, wood only for what scrap can't cover** | 4 of 4, on the day level 4 arrives | 22% | 21.5 | day 15.8 |
| W5: W4 + W1 | 3 of 3 | 19% | 20.2 | day 15.3 |

Why: after day 2 a town chops about 5 wood a day and upkeep takes about 4 of it (half of every building's upkeep is wood), while scrap piles up to 200+. Scrap-first upkeep moves the shortage onto the stock that is overflowing. Code: `ZH_BAL.upkScrap = 1` in payUpkeep.

## 3. All fixes together
Fresh towns from day 1, 24 game days, B + W4 + W1:

| | Lodge built by day 24 | Days with under 3 wood | Average wood | Knocked down per boss night | Deaths |
|---|---|---|---|---|---|
| Today (8 towns) | 5 of 8 | 41% | 8.2 | 0.38 | 0 |
| All fixes (6 towns) | 6 of 6 | 26% | 15.6 | 1.07 | 1 |

Level 3 still comes on day 3 and level 4 on about day 17.

## 4. Refinery at level 9
Committed for real (not a switch): one more burnt zombie in the Gate Yard (4 + level/5) and one runner in the Control Room. 3,360 fights; details in tools/balance/refinery_dec20/results.md.

| | Before: won | After: won |
|---|---|---|
| L9 normal | 77% | 53% |
| L9 smart | 92% | 78% |
| L15 normal | 99% | 81% |
| L15 smart | 100% | 98% |

Test suite: ALL PASSED (95 tests) after the Refinery change.

## Limits
- 4 to 8 towns per version; results swing from town to town, so treat them as a direction.
- The test player plays continuously; real players check in. Lodge and level days are game days of open play.
- The smart test player doesn't outperform the normal one early; a better "smart" bot is still needed for skill-gap targets.
