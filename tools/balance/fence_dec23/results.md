# Fighters stay by the fence, zombies come to it: easier or harder? (23 Dec)

The level 3, 9, 15 and 20 test towns as they are, the balance bot as a normal player, 7 game days each, 4 seeds (3 for the new rule at level 20).
old = window.ZH_FENCE = 0. Mean ± standard error per run. 31 runs.

| Town | Knocked down, old | Knocked down, new | Deaths, old | Deaths, new |
|---|---|---|---|---|
| Level 3 | 1.8 | 1.8 | 0 | 0 |
| Level 9 | 17.0 ± 3.3 | 17.5 ± 2.1 | 0 | 0.2 |
| Level 15 | 13.5 ± 3.0 | 14.8 ± 3.3 | 0.5 | 0.2 |
| Level 20 | 20.2 ± 3.0 | 24.3 ± 3.8 | 1.2 | 0.7 |
| All | 13.1 ± 2.2 | 13.9 ± 2.4 | 0.4 | 0.3 |

About the same: every difference is within the noise. Level 20 leans harder in knock-downs, not in deaths; 3 or 4 runs a side cannot settle a difference that small.

How far past the fence and buildings a fighter fought over two days, before: up to 10 tiles at level 3, 17 at level 9. Now `tools/qa/fence_range_check.js` measures 3.3 and 4.7.

Run: `tools/balance/fence_dec23/run.sh L9 new 1 7 OUT` (new or old), then `python3 tools/balance/chase_dec22/summ.py OUT` (its broke and nopen columns are not measured here).
