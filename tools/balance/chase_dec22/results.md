# Zombies go after people, not walls: does it make towns easier or harder? (22 Dec)

Test: the level 9, 15 and 20 test towns with their ring of walls closed (Log Palisade at 9, Stone Wall at 15 and 20, a gate in the middle of
each side; with a hole in the ring the new rule changes nothing), the balance bot as a normal player, 7 game days each, two boss nights.
old = window.ZH_CHASE = 0. Runs with one seed don't repeat exactly, so the arms are compared as groups. Mean ± standard error per run.

```
L9 old 7 downs 14.3±2.2  deaths 0.0±0.0  boss 2.1±0.9  other 4.7±1.0  broke 11.0±1.0  nopen 66.9±3.2  sv 17.6±0.3
L9 new 7 downs 10.6±1.5  deaths 0.1±0.1  boss 1.9±0.6  other 3.0±0.9  broke 6.9±0.4  nopen 35.9±4.3  sv 17.3±0.6
L15 old 6 downs 18.0±2.4  deaths 0.8±0.3  boss 2.2±0.9  other 11.0±1.4  broke 12.2±1.6  nopen 79.3±1.6  sv 27.5±0.2
L15 new 6 downs 16.5±1.2  deaths 0.0±0.0  boss 4.0±0.8  other 9.0±1.0  broke 8.0±0.6  nopen 61.6±4.1  sv 27.3±0.2
L20 old 6 downs 21.7±3.3  deaths 1.8±0.6  boss 1.8±0.7  other 9.3±2.5  broke 12.3±0.6  nopen 84.2±1.7  sv 32.0±1.0
L20 new 6 downs 24.7±1.8  deaths 1.3±0.6  boss 2.7±0.9  other 11.2±2.2  broke 8.2±0.3  nopen 68.5±3.3  sv 32.8±1.0
all old 19 downs 17.8±1.6  deaths 0.8±0.3  boss 2.1±0.5  other 8.2±1.1  broke 11.8±0.6  nopen 76.3±2.2  sv 25.3±1.5
all new 19 downs 16.9±1.6  deaths 0.5±0.2  boss 2.8±0.5  other 7.5±1.1  broke 7.6±0.3  nopen 54.3±4.0  sv 25.4±1.6
```
downs = people knocked down; boss / other = of those, on boss nights / on ordinary nights; broke = wall pieces broken; nopen = % of night hours with a hole in the wall.

- Knock-downs over all three towns are about the same (17.8 before, 16.9 now; 38 runs). Per town the differences (fewer at 9 and 15, more at 20) are within or near the noise.
- About a third fewer wall pieces break, and the wall stands whole for more of the night: the crowd moves with people instead of finishing a piece.
- Speed, the closed level 20 town with 300 zombies (game logic only, no drawing, no phone): about the same, 3.5 to 8.4 ms a step now, 4.0 to 7.2 before, on a busy machine.
- Measured on 3D.619 with the rule as built; the merge with 3D.620 and the later fix for a wall built tight round a building came after, and so did the test towns' own new walls (3D.621), which are better than the rings used here.

Run: `tools/balance/chase_dec22/run.sh L15 new 1 7 OUT` (new or old), then `python3 tools/balance/chase_dec22/summ.py OUT`.
