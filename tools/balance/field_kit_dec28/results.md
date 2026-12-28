# Field kit: balance runs, 28 December 2026

Eight accessories (`src/game/03c-field-kit.js`, numbers in `KIT`). A person wears one accessory, so each one also costs them the Watch, the Air Horn and the rest.

## Open-ground fights
`tools/balance/new_gear_dec27/arena.js`: three axe fighters in Biker Leathers, all three with the same accessory, 24 fights each, 90 seconds at most. "Taken" is health lost, "down" is people down a fight, "kills" out of the crowd.

| Accessory | L5, 10 zombies: won / taken / down | L5, 16 zombies: won / taken / down / kills | L9, 16 zombies: taken / down |
|---|---|---|---|
| none | 67% / 39% / .29 | 0% / 50% / .67 / 4.0 | 53% / .62 |
| Watch | 83% / 31% / .21 | 4% / 46% / .88 / 3.2 | |
| Air Horn | 92% / 27% / .08 | 4% / 45% / .54 / 6.1 | 44% |
| Alarm Clock | 88% / 18% / .08 | 17% / 25% / .12 / 8.7 | 34% / .42 |
| Smoke Bomb | 79% / 26% / .08 | 8% / 39% / .38 / 6.8 | 45% / .21 |
| Bag of Marbles | 83% / 22% / .08 | 17% / 31% / .29 / 9.7 | 38% |
| Adrenaline Shot | 83% / 26% / .17 | 0% / 45% / .71 / 4.4 | 50% / .12 |

At L9 nobody cleared 16 zombies in the 90 seconds, with any accessory.

## Boss nights in the town
24 nights each on two boss towns; the three main fighters (axe, spear, shotgun, Biker Leathers) all wear it.

| Accessory | Boss killed | Zombies killed | Downs | Fighters' health left |
|---|---|---|---|---|
| none | 67% | 44.8 | 1.83 | 69% |
| Air Horn | 58% | 47.5 | 1.79 | 75% |
| Alarm Clock | 54% | 44.8 | 1.58 | 76% |
| Smoke Bomb | 71% | 55.0 | 1.54 | 78% |
| Bag of Marbles | 67% | 46.9 | 1.29 | 78% |
| Adrenaline Shot | 62% | 53.2 | 1.58 | 77% |

The boss column moves by about 10 points by chance at 24 nights (one standard error), so none of those differences count.

## Reading
All four fighting items sit in the Air Horn's range. The Alarm Clock and the Marbles are the best against a crowd in the open; on a boss night none of them decides the night. A clock in the field needs no wall, which is why it does more there. Numbers kept as they are.

The Camping Lantern, Harmonica, Metal Detector and Thermos do not change a fight in the open; their rules are checked one by one in `tools/qa/field_kit_check.js`.
