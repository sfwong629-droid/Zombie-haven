# The bait rider on boss nights: why prepared towns lost buildings (26 Dec)

Simulated boss nights, town prepared, the test bot leading. In the first study (3D.692) the level 9 town lost 11 buildings in 10 nights with the rider out, none without.

| Level 9 town, 3D.692 and 3D.700 | Nights | Nights with a building lost |
|---|---|---|
| No rider | 34 | 0 |
| Rider leads them to a far corner and leaves them | 40 | 6 |
| Rider circles over the traps | 34 | 0 |
| Rider leads them far, but whoever loses the engine goes back the way they came | 14 | 0 |

(The second row counts 12 nights in which the rider's fighter also stayed home: 4 of the 6 losses. So a missing fighter is not the cause.)

- **What went wrong:** led away, they missed the traps, so fewer had died by 23:00. Let go in the far corner, they came in by the west, where there were no traps. Without a rider almost none did.
- **What fixes it:** lead them over the traps, and whoever loses the engine goes back to where they were heading. Both are in the playable test (src/game/18d-moto.js).
- **Not shown:** that the rider kills more. Prepared towns killed about as many without one. The level 12 town lost nothing in any of its 18 nights.
- **Limits:** the rider could not be hurt in these nights, and these are small numbers.

The bot, the runs and how to repeat them: project files, vehicles-plan/moto-test/.
