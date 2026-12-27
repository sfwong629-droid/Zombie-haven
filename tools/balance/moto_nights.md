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

## The real game's motorcycle (27 Dec, 18e-bait.js)

One boss night replayed from a saved town, 7 or 8 nights each, automatic players. "Lost": nights with a building burnt (they were repaired later in the night). "Circles": round and round near the fence. "Leads away": to a far corner, then shakes them off at full speed. Everybody else is led with Take command, except during the ride: riding and leading cannot be done at once.

| Town | No motorcycle | Circles | Leads away |
|---|---|---|---|
| Level 12, unprepared | 3 of 7 lost, 28 kills | 2 of 7, 23 kills | 0 of 7, 32 kills |
| Level 12, prepared | 0 of 7, 70 kills | 0 of 7, 73 kills | 0 of 7, 67 kills |
| Level 17, unprepared | 0 of 7, 50 kills | 0 of 7, 21 kills | 0 of 7, 24 kills |
| Level 17, prepared | 0 of 7, 50 kills | 0 of 7, 55 kills | 0 of 7, 57 kills |
| Level 9, unprepared | 2 of 7 lost, 39 kills | 7 of 7, 24 kills | 7 of 7, 27 kills |
| Level 9, prepared | 0 of 7, 45 kills | 5 of 7, 42 kills | 0 of 7, 46 kills |

- **First version:** the crowd followed the rider home and came in at once. Now who is left behind 4 tiles or more from the fence loses the town for 2.5 to 5 hours, and nearer for up to 2.5 hours, so they come back in ones and twos.
- **A small town pays for the ride:** a level 9 camp has hardly any fence, and its people lose the leader for about two hours. So the motorcycle is found from level 10.
- **It does not raise kills by much:** it buys time.
- **The rider** fell in 8 of 86 nights, mostly at level 17 while leading them away.

Raw rows: project files, vehicles-plan/moto-test/real_game_nights.jsonl.
