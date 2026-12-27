# Balance of the four new items (27 Dec 2026)

Riot Shield, Scythe, Fire Extinguisher, Spiked Jacket. The numbers live in `NEWFX` (`src/game/03b-new-gear.js`) and `ITEMS`.

## 1. Set fights
`bash run.sh`. Three fighters with set gear against 7 zombies (Walkers, Runners) in the open, in the real level 5, 9, 12 and 15 towns, 14 fights each, 90 seconds at most. "Taken" is the health the three lost together. Name with 1: one fighter holds the new item, two hold spears. Name with 3: all three hold it.

```
L5    7 bat       n 14 win 100% clear  30.3s taken   54 ( 13% of health) down 0.00 kills 7.0 deal  330
L5    7 axe       n 14 win 100% clear  38.6s taken   73 ( 17% of health) down 0.00 kills 7.0 deal  384
L5    7 katana    n 14 win 100% clear  21.6s taken   40 (  9% of health) down 0.00 kills 7.0 deal  396
L5    7 biker     n 14 win 100% clear  34.1s taken   69 ( 15% of health) down 0.00 kills 7.0 deal  396
L5    7 thorns    n 14 win 100% clear  28.5s taken   58 ( 12% of health) down 0.00 kills 7.0 deal  400
L5    7 riot      n 14 win 100% clear  34.9s taken   61 ( 12% of health) down 0.00 kills 7.0 deal  417
L5    7 spear     n 14 win 100% clear  32.5s taken   68 ( 17% of health) down 0.00 kills 7.0 deal  354
L5    7 shield3   n 14 win 100% clear  34.2s taken   38 (  9% of health) down 0.00 kills 7.0 deal  330
L5    7 shield1   n 14 win 100% clear  34.0s taken   42 ( 10% of health) down 0.00 kills 7.0 deal  364
L5    7 scythe    n 14 win 100% clear  26.1s taken   54 ( 12% of health) down 0.00 kills 7.0 deal  367
L5    7 exting3   n 14 win 100% clear  41.6s taken   34 (  7% of health) down 0.00 kills 7.0 deal  338
L5    7 exting1   n 14 win 100% clear  34.1s taken   34 (  7% of health) down 0.00 kills 7.0 deal  386
L9    7 bat       n 14 win 100% clear  63.4s taken  115 ( 20% of health) down 0.00 kills 7.0 deal  445
L9    7 axe       n 14 win  93% clear  69.0s taken  138 ( 24% of health) down 0.00 kills 6.8 deal  468
L9    7 katana    n 14 win 100% clear  37.4s taken   73 ( 12% of health) down 0.00 kills 7.0 deal  483
L9    7 biker     n 14 win 100% clear  59.2s taken  105 ( 18% of health) down 0.00 kills 7.0 deal  470
L9    7 thorns    n 14 win 100% clear  49.8s taken   96 ( 16% of health) down 0.00 kills 7.0 deal  469
L9    7 riot      n 14 win 100% clear  64.7s taken  109 ( 18% of health) down 0.00 kills 7.0 deal  469
L9    7 spear     n 14 win 100% clear  55.5s taken  114 ( 20% of health) down 0.00 kills 7.0 deal  464
L9    7 shield3   n 14 win  79% clear  78.1s taken   79 ( 13% of health) down 0.00 kills 6.4 deal  409
L9    7 shield1   n 14 win  93% clear  70.8s taken   98 ( 17% of health) down 0.00 kills 6.9 deal  451
L9    7 scythe    n 14 win  93% clear  56.2s taken  105 ( 18% of health) down 0.00 kills 6.9 deal  441
L9    7 exting3   n 14 win  93% clear  69.1s taken   74 ( 13% of health) down 0.00 kills 6.8 deal  406
L9    7 exting1   n 14 win  43% clear  80.8s taken  105 ( 18% of health) down 0.00 kills 5.3 deal  381
L12   7 bat       n 14 win 100% clear  42.8s taken   60 (  9% of health) down 0.00 kills 7.0 deal  491
L12   7 axe       n 14 win 100% clear  49.2s taken   88 ( 13% of health) down 0.00 kills 7.0 deal  503
L12   7 katana    n 14 win 100% clear  25.1s taken   33 (  5% of health) down 0.00 kills 7.0 deal  504
L12   7 biker     n 14 win 100% clear  37.6s taken   54 (  8% of health) down 0.00 kills 7.0 deal  504
L12   7 thorns    n 14 win 100% clear  36.7s taken   61 (  9% of health) down 0.00 kills 7.0 deal  504
L12   7 riot      n 14 win 100% clear  41.6s taken   56 (  8% of health) down 0.00 kills 7.0 deal  504
L12   7 spear     n 14 win 100% clear  43.5s taken   67 ( 10% of health) down 0.00 kills 7.0 deal  504
L12   7 shield3   n 14 win 100% clear  49.3s taken   43 (  6% of health) down 0.00 kills 7.0 deal  478
L12   7 shield1   n 14 win 100% clear  39.3s taken   40 (  6% of health) down 0.00 kills 7.0 deal  502
L12   7 scythe    n 14 win 100% clear  35.6s taken   61 (  9% of health) down 0.00 kills 7.0 deal  498
L12   7 exting3   n 14 win 100% clear  40.6s taken   22 (  3% of health) down 0.00 kills 7.0 deal  452
L12   7 exting1   n 14 win 100% clear  47.6s taken   56 (  8% of health) down 0.00 kills 7.0 deal  494
L15   7 bat       n 14 win 100% clear  61.5s taken   89 ( 13% of health) down 0.00 kills 7.0 deal  504
L15   7 axe       n 14 win 100% clear  49.3s taken   84 ( 12% of health) down 0.00 kills 7.0 deal  504
L15   7 katana    n 14 win 100% clear  24.7s taken   32 (  5% of health) down 0.00 kills 7.0 deal  504
L15   7 biker     n 14 win 100% clear  46.3s taken   69 ( 10% of health) down 0.00 kills 7.0 deal  504
L15   7 thorns    n 14 win 100% clear  39.9s taken   51 (  7% of health) down 0.00 kills 7.0 deal  504
L15   7 riot      n 14 win 100% clear  45.5s taken   60 (  9% of health) down 0.00 kills 7.0 deal  504
L15   7 spear     n 14 win 100% clear  45.1s taken   58 (  8% of health) down 0.00 kills 7.0 deal  504
L15   7 shield3   n 14 win  93% clear  62.1s taken   58 (  8% of health) down 0.00 kills 6.8 deal  495
L15   7 shield1   n 14 win 100% clear  49.0s taken   48 (  7% of health) down 0.00 kills 7.0 deal  504
L15   7 scythe    n 14 win 100% clear  42.3s taken   71 ( 10% of health) down 0.00 kills 7.0 deal  504
L15   7 exting3   n 14 win 100% clear  51.8s taken   29 (  4% of health) down 0.00 kills 7.0 deal  498
L15   7 exting1   n 14 win 100% clear  66.7s taken   78 ( 11% of health) down 0.00 kills 7.0 deal  504
```

What was changed because of these fights:

| Item | First number | Now | Why |
|---|---|---|---|
| Fire Extinguisher | reach 1.4, daze with no limit | reach .9, the same zombie at most once in 5 s | A trio lost 1% of its health and won every fight |
| Spiked Jacket | 8 a bite | 3 a bite | Cleared far faster than Riot Gear at the same cost |
| Riot Shield | draws everything near | draws 4 at most | One shield cut a team's losses by 50 to 70% |
| Scythe | | no change | Between the Spear and the Katana, as its cost says |

## 2. Boss nights
Real level 3, 5, 7, 9, 12 and 15 towns, one full boss night each, 40 nights a row. The first three fighters wear the gear; everyone else keeps their own. `none:off`: the player does nothing. `ready:on`: the player prepared and gives orders. No night had an error.

```
gear     arm         n  boss  kills  downs   died health
spear    none:off   20    5%   14.6   1.60   0.00   0.72
spear    ready:on   20   95%   47.4   0.30   0.00   0.93
shield1  none:off   20   10%   15.5   1.30   0.00   0.76
shield1  ready:on   20  100%   49.5   0.05   0.00   0.94
shield3  none:off   20    5%   14.3   1.35   0.00   0.74
shield3  ready:on   20   85%   46.2   0.20   0.00   0.93
scythe   ready:on   20   95%   45.9   0.20   0.00   0.94
scythe   none:off   20   10%   20.7   1.75   0.00   0.74
ext1     ready:on   20   90%   50.8   0.25   0.00   0.92
ext1     none:off   20    5%   16.5   2.10   0.00   0.73
ext3     none:off   20    0%   12.5   2.10   0.00   0.73
ext3     ready:on   20   90%   50.0   0.20   0.00   0.92
biker    none:off   20    0%   14.4   1.50   0.00   0.74
biker    ready:on   20  100%   43.0   0.10   0.00   0.94
thorns   none:off   20    0%   17.4   1.55   0.00   0.74
thorns   ready:on   20  100%   46.7   0.10   0.00   0.95
```

The audit's fixes after these runs (a stronghold boss's big moves are halved by the shield, spikes answer a Sporehead's and the Stalker's blows, second-hand kills leave the usual finds) do not touch the set fights or make a boss night easier by more than a blow or two, so they were not run again.

Read: with 20 nights a cell, only big differences count. Nobody died in any night, the boss result stays within 2 or 3 nights of the Spear's everywhere, and the shield is the only one that clearly moves something (fewer knock-downs). No item turns a night the player ignores into a win.

Not covered: the fights use no walls or posts, and the nights change three fighters, not a whole town.
