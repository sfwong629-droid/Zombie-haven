# A swarm pushes an opened gate: easier or harder? (23 Dec)

The level 12, 15 and 20 test towns as they are (a closed wall, four gates), the balance bot as a normal player, 7 game days, 4 seeds. old = window.ZH_GATES = 0.
Mean ± standard error per run, 24 runs.

```
L12 old 4 downs 13.8±1.5  deaths 0.2±0.2  bossNights 1.0±0.0  bossDowns 1.0±0.0  otherDowns 9.5±1.7  broke 8.5±0.5  gates 4.8±0.8  push 0.0±0.0  openMin 0.0±0.0  nopen 70.0±4.4  starveH 0.0±0.0  waitMax 0.0±0.0  sv 22.2±0.2
L12 new 4 downs 14.2±2.1  deaths 0.0±0.0  bossNights 1.0±0.0  bossDowns 1.2±0.6  otherDowns 8.8±1.8  broke 6.0±1.1  gates 2.8±0.9  push 4.0±0.4  openMin 349.5±77.2  nopen 60.4±6.5  starveH 0.0±0.0  waitMax 0.0±0.0  sv 22.2±0.5
L15 old 4 downs 26.8±6.9  deaths 0.0±0.0  bossNights 0.8±0.2  bossDowns 1.5±0.6  otherDowns 18.8±4.0  broke 7.8±0.5  gates 3.2±0.6  push 0.0±0.0  openMin 0.0±0.0  nopen 69.0±3.1  starveH 0.0±0.0  waitMax 0.0±0.0  sv 27.2±0.2
L15 new 4 downs 16.2±1.4  deaths 0.2±0.2  bossNights 1.5±0.3  bossDowns 2.2±1.0  otherDowns 8.2±1.9  broke 5.8±0.5  gates 2.2±0.6  push 6.8±1.2  openMin 472.5±185.1  nopen 53.6±6.9  starveH 0.0±0.0  waitMax 0.9±0.9  sv 27.2±0.9
L20 old 4 downs 25.5±4.6  deaths 0.8±0.5  bossNights 1.5±0.3  bossDowns 4.8±1.9  otherDowns 10.8±2.9  broke 6.2±0.5  gates 3.5±0.6  push 0.0±0.0  openMin 0.0±0.0  nopen 70.9±3.5  starveH 0.0±0.0  waitMax 0.0±0.0  sv 32.2±1.0
L20 new 4 downs 26.0±2.7  deaths 1.8±0.2  bossNights 1.5±0.3  bossDowns 3.8±1.9  otherDowns 7.5±1.3  broke 5.0±0.8  gates 2.5±0.3  push 5.8±0.9  openMin 653.3±285.6  nopen 44.5±7.4  starveH 0.0±0.0  waitMax 5.4±5.4  sv 31.2±0.6
all old 12 downs 22.0±3.1  deaths 0.3±0.2  bossNights 1.1±0.1  bossDowns 2.4±0.8  otherDowns 13.0±2.0  broke 7.5±0.4  gates 3.8±0.4  push 0.0±0.0  openMin 0.0±0.0  nopen 70.0±1.9  starveH 0.0±0.0  waitMax 0.0±0.0  sv 27.2±1.3
all new 12 downs 18.8±1.9  deaths 0.7±0.3  bossNights 1.3±0.1  bossDowns 2.4±0.8  otherDowns 8.2±0.9  broke 5.6±0.5  gates 2.5±0.3  push 5.5±0.6  openMin 491.8±111.7  nopen 52.8±4.1  starveH 0.0±0.0  waitMax 2.1±1.8  sv 26.9±1.2
```
push = gates pushed open; openMin = game minutes one stays open; gates = gates broken down; nopen = % of night hours with a piece of wall broken; starveH = person-hours at 100 hunger or thirst;
waitMax = the longest anyone waited outside, in game minutes.

- About as hard as before: knock-downs 22.0 ± 3.1 before, 18.8 ± 1.9 now; on boss nights 2.4 and 2.4; deaths 0.3 ± 0.2 and 0.7 ± 0.3 a week. All within the noise of 12 runs a side.
- 5 or 6 gates are pushed open in a week, and 2.5 are broken down instead of 3.8.
- A gate that stays open for most of a day comes after a lost night: nearly everyone is hiding, hurt or carrying somebody, as after a breach.
- Nobody reached 100 hunger or thirst, and the longest wait outside was about 20 game minutes: with four gates there is nearly always a quiet one. A town with one gate is covered by gate_push_check.js (every gate with a swarm at it), not by these runs.
- After these runs one thing changed: a gate with nothing at it falls shut by itself after about two hours even with a zombie a few tiles away.

Run: `tools/balance/gates_dec23/run.sh L15 new 1 7 OUT` (new or old), then `python3 tools/balance/gates_dec23/summ.py OUT 7`.
