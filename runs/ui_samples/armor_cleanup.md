# Armour clean-up (W319, build 3D.518)

Owner, 14 Dec: "Yes, do it". 15 armours removed, 23 left. Old saves, stock, trader stock, expedition and stronghold item lists, and test towns convert on load.

## Removed armour: what it becomes

| Removed | Def | Becomes | Def |
|---|---|---|---|
| Pillow Armour | 3 | Builder's Hi-Vis | 3 |
| Bubble Wrap | 2 | Work Jacket | 2 |
| Cardboard Box Armour | 3 | Ghillie Suit (it gets the hide effect) | 2 |
| Mattress Vest | 5 | Sports Pads | 5 |
| Phone Book Armour | 6 | Firefighter Turnout Gear | 5 |
| Tyre Armour | 6 | Riot Gear | 7 |
| Barrel Armour | 8 | Scrap Plate | 10 |
| Duct Tape Suit | 6 | Biker Leathers | 5 |
| Cookware Cuirass | 8 | Kevlar Vest | 8 |
| Hawaiian Shirt | 1 | Hoodie | 1 |
| Life Jacket | 3 | Mechanic's Coveralls | 3 |
| Car Door | 9 | Scrap Plate | 10 |
| Goalie Pads | 9 | Sports Pads | 5 |
| Football Pads | 7 | Sports Pads | 5 |
| Beekeeper Suit | 4 | Hazmat Suit | 3 |

Goalie, Football and Car Door/Barrel follow your plan (Sports Pads, Scrap Plate) even where the defence gap is large. The first nine rows pick the nearest defence. Item counts in the stock add up (two Pillows and two Hi-Vis become four Hi-Vis).

## Effects: where they went

| Effect | What it did | Now |
|---|---|---|
| hide | zombies walk past a survivor standing still | Ghillie Suit (was Cardboard) |
| rubble | throwers do half damage | Scrap Plate (was Barrel, Car Door) |
| wall | a survivor on a post stuns attackers longer | Sports Pads (was Goalie Pads) |
| gas | spitters and bloaters do less, rot cloud halved | Hazmat Suit only (Gas Mask keeps its own) |
| bite | 20% less damage | Knight Armor only (Phone Book's copy gone) |
| charge | shoulder charge knocks a zombie off balance | Samurai Armor only (Football Pads' copy gone) |
| blunt, pop, rest, bounce, float, aloha, clang | | dropped, code removed |
| regen | slow health regain | Medic Pouch keeps it (an accessory); Duct Tape Suit's copy gone |

## Other changes

- Winter Parka inventory icon is dark green, not orange.
- Football Pads and Cookware Cuirass leave the Scrap Armour craft list; the Armory stock now offers Hazmat Suit instead of Beekeeper, and no Hawaiian Shirt or Life Jacket.
- Removed from the expedition item reward pool and the epic crate (Car Door became Scrap Plate there).
- 15 model files deleted: `assets/characters/ai3d_v2/armor_<id>_m3.glb` for each removed armour. Nothing else used them.
- Fit tooling files (`tools/art/b3d/fits/<id>_tripo.json`) are kept; their entries in `specs.json` are gone.
