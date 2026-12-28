# Zombie Haven: equipment list and balance (V3D.16)

Four slots per survivor: **Weapon, Armor, Hat, Accessory**. Everyone starts bare-handed; whatever you equip shows on the 3D model (weapons in hand, heavy armor as the armored body, hats on the head).

Cost is in parts (the same cost drives crafting: `ceil(cost × 1.3) + 1`).

## How the balance test works

The test is a Python copy of the game's combat formulas, in `tools/balance/sim2.py` (`python3 sim2.py items.json out.json`; hats and accessories: `acc.py`). A level-3 Guard (all stats 5) fights 5 set fights, 300 runs each:

| Fight | Enemies |
|---|---|
| S1 | 1 walker |
| S2 | 3 walkers arriving together |
| S3 | 2 runners |
| S4 | brute + 2 walkers |
| S5 | 1 raider |

**Power** = (1 / time to clear) × share of health kept × win rate, averaged over the 5 fights.

**Rule:** an item may not beat the cost curve `power ≈ 0.075 + 0.0085 × cost` by more than 10%. Pricier means better, but never by more than you paid.

Hats and accessories are small bonuses, so a second test smooths out "lucky hit" breakpoints. It averages zombie toughness from ×0.8 to ×1.6 and damage bonus from 2.2 to 3.8, and measures each item's gain in % per part.

### What changed

- **Before:** guns were 2–6× stronger than melee for the same cost (range was free). Low armour did nothing, because damage was rounded down.
- **After:**
  - Guns have real-style magazines and reloads.
  - Weapons carry their own attack speed.
  - Zombie hits use fair rounding, so every point of armour counts.
  - Every weapon is within ±10% of the curve.

## Gear with its own rule (27 Dec 2026)

Fifteen items that play differently instead of having bigger numbers (sets of four, three and four; then four pieces of armor and four weapons). Code: `src/game/03b-new-gear.js` (all numbers in `NEWFX`). Checks: `tools/qa/new_gear_check.js`, `armor4_check.js`, `weapons4_check.js`. Balance: `tools/balance/new_gear_dec27/results.md`, `armor_dec27/results.md`, `weapons_dec27/results.md`.

| Item | Slot | Stats | Cost | Rule |
|---|---|---|---|---|
| Riot Shield | weapon, blunt | ATK 9, rate 1.1 | 8 | Holder takes half of every hit (not on top of Taunt). Every half second, up to 4 ordinary zombies within 1.8 tiles turn on the holder |
| Scythe | weapon, blade | ATK 18, rate 1.35 | 9 | A swing also cuts up to 3 more near the target, at 70% |
| Fire Extinguisher | weapon | ATK 0, rate 1.3, reach .9 | 6 | Pushes ordinary zombies in front back .7 tile and dazes them for 1.25 s, each at most once in 5 s. Fires go out 2.5 times faster |
| Spiked Jacket | armor | DEF 4 | 7 | Whatever bites the wearer loses 3 health |
| Nail Gun | weapon, range 2.8 | ATK 3, rate 1.1, 12 rounds, 2 s reload | 10 | No ammo. A hit holds an ordinary zombie on the spot for 3 s, each at most once in 8 s; the shooter then turns to one that still walks |
| Harpoon Gun | weapon, range 4.2 | ATK 22, rate 2.4, 1 round, 3 s reload | 13 | No ammo. Goes on through up to 2 more in the same line, at 80% |
| Air Horn | accessory | | 5 | With 3 ordinary zombies on the wearer it goes off by itself and stuns all of them for about 2 s, once a minute |
| Bomb Suit | armor | DEF 6, AGI -3 | 15 | No single hit takes more than 4 health (7 in strongholds and camps, where everything hits about three times as hard) |
| Defib Vest | armor | DEF 4 | 10 | Whoever goes down in it gets up after 1.5 s with 30% health, once a day (Wounded, like after field aid), and the ordinary dead around them are dazed for 2 s. The last one standing in a visit gets up at once |
| Sheriff's Coat | armor | DEF 4, CHA +1 | 9 | Everyone else within 3 tiles hits 15% harder. Two coats count as one |
| Bandolier Vest | armor | DEF 5 | 8 | Any gun, bow or crossbow is loaded again in half the time |
| Chainsaw | weapon, blade | ATK 10, rate .75, AGI -1 | 14 | Every hit in a row on the same target adds 30%, up to 2.8 times. Another target or a pause of 7 s starts it over; two people sawing the same target each have their own row. Needs no fuel |
| Ice Axe | weapon, blade | ATK 5, rate 1.1 | 9 | The first Ice Axe hit on each zombie does three times the harm, twice on a boss |
| Pitchfork | weapon, blade | ATK 16, rate 1.1, reach 1.1 | 9 | Reaches more than twice as far as other hand weapons, over fences and walls in town and in camps, not through buildings |
| Flare Gun | weapon, range 3.6 | ATK 4, rate 1.6, 1 round, 3 s reload | 11 | No ammo. Sets the target on fire: ten small burns over 5 s, each 16% of the shot. The fire jumps to ordinary zombies within .9 tile, at most twice removed. Each one catches fire at most once in 8 s |

A boss, Brute, Alpha or Digger is never pushed, drawn, held or stunned. The rules work the same in town, strongholds and camps.

Where they come from:
- **Crafting:** Blades (scythe), Body Armor (shield, jacket, bandolier, defib, bomb suit), Firearms (harpoon), Gadgets (extinguisher, nail gun, air horn).
- **Places:** houses (scythe), pharmacy, gas station and warehouse (extinguisher), gas station (jacket), military (shield), lumberyard, quarry and warehouse (nail gun), warehouse and mall (harpoon), gas station and mall (air horn).
- **The four armors:** military (bomb suit, bandolier), gas station (bandolier), pharmacy and mall (defib), mall (sheriff's coat, never crafted).
- **The four weapons:** lumberyard (chainsaw), quarry (ice axe), houses (pitchfork), gas station and military (flare gun); all four can be crafted.
- **Factions:** each of them is a gift or good of one of them.

## Things to carry that do something (28 Dec 2026)

Eight accessories. A person carries one, and it works by itself, the same in the town, in strongholds and in camps. Code: `src/game/03c-field-kit.js` (all numbers in `KIT`). Check: `tools/qa/field_kit_check.js`. Balance: `tools/balance/field_kit_dec28/results.md`.

| Item | Cost | What it does |
|---|---|---|
| Alarm Clock | 5 | With 2 ordinary zombies on the wearer it is thrown clear of everyone; up to 6 zombies go to it and mill round it for 7 s. Struck from right beside it, one turns back. Once a minute |
| Smoke Bomb | 6 | Under 40% health with something close by: a cloud for 7 s. Nothing but a boss finds anybody inside it. Once a day |
| Bag of Marbles | 4 | With 2 ordinary ones on the wearer: a patch of marbles for 8 s. Whoever walks over it falls for 2 s, once each. Raiders too. Once a minute |
| Adrenaline Shot | 8 | Under 45% health in a fight: for 8 s twice as fast, no falling back, and no hit takes the wearer down. Once a day |
| Camping Lantern | 5 | In the dark: +2 PER for the wearer and everyone within 3 tiles. In a dark room of a stronghold the dead are seen from 5.5 tiles instead of 3. Its light is seen on the ground |
| Harmonica | 3 | From 18:00, with two others close by and no zombie near: a tune. Everyone within 3.5 tiles gets +4 mood and is less afraid. Once a day |
| Metal Detector | 6 | By day, out of doors, it digs up a bag once a day: 4 to 8 scrap and something else (ammo, cloth, fuel, medicine, now and then an item). 40% more scrap from a trip; one detector counts |
| Thermos | 3 | Gets tired and thirsty half as fast |

The big ones (a boss, a Brute, an Alpha, a Digger) hear no clock and do not slip. A raider is not fooled by a clock. Once a day and once a minute hold for each one the town owns: handing one round does not make it work again. The Metal Detector works for people at work too, more often after 14:00. Blows come twice as fast with the Adrenaline Shot in the pause between them, about 1.6 times over a fight.

## Weapons

`rate` is time between attacks: lower means faster (1.0 = normal).

### Melee

| Weapon | Type | ATK | Speed | Cost | Notes |
|---|---|---|---|---|---|
| Fists | — | — | normal | 0 | Everyone starts here |
| Lead Pipe | blunt | 5 | normal | 1 | |
| Kitchen Knife | blade | 1 | fast (.7) | 2 | Many small cuts |
| Baseball Bat | blunt | 16 | normal | 4 | Reference weapon |
| Crowbar | blunt | 20 | normal | 5 | |
| Machete | blade | 14 | fast (.8) | 6 | |
| Nail Bat | blunt | 20 | normal | 6 | |
| Scrap Spear | blade | 27 | normal | 7 | +1 PER |
| Fire Axe | blade | 32 | slow (1.15) | 9 | −1 AGI |
| Sledgehammer | blunt | 36 | slow (1.45) | 11 | −2 AGI |
| Katana | blade | 32 | fast (.7) | 15 | Best melee |

### Ranged

Magazine sizes and reload times follow the real guns: one magazine swap, a speed-loader, or shells loaded one at a time. A few are rounded to suit a 60-tick game.

| Weapon | ATK | Range | Magazine | Reload | Cost | Real-world basis |
|---|---|---|---|---|---|---|
| Hunting Bow | 18 | 4.2 | — (nock per shot) | — | 7 | Slow draw (rate 1.6), +1 PER |
| Pistol | 7 | 3.4 | 12 | 1.8 s | 8 | Mag swap (about 1.5–2 s) |
| Revolver | 16 | 3.6 | 6 | 3.0 s | 10 | 6-shot cylinder, speed-loader |
| Crossbow | 34 | 4.6 | 1 | 2.4 s | 11 | Cock and load a bolt every shot |
| Hunting Rifle | 30 | 4.8 | 5 | 3.0 s | 12 | Bolt-action, 5-round box |
| Shotgun | 34 | 2.4 | 6 | 4.5 s | 13 | Pump tube, about 0.75 s per shell; −1 AGI |
| SMG | 1 | 3.6 | 30 | 2.5 s | 13 | 30-round stick mag, very fast fire |
| Assault Rifle | 8 | 4.4 | 30 | 2.6 s | 18 | 30-round mag, fast fire |

**Reload in the game:**
- When the magazine runs dry, the shooter stops firing for the reload time. Zombies can still hit them.
- The gun tips down and rattles, and a small ring over their head fills up and shows the magazine size. Then a 👌 bubble shows.
- In a lull between fights, a gun that is half empty or less gets reloaded early, like a real tactical reload. The rounds already in it are kept until the reload finishes.
- Reloads keep counting down while walking or chasing, just not while swinging or firing.

## Armor (body)

Each point of DEF cuts 3% of zombie and raider damage. Damage reduction is capped at 60% in total, including the hat. Every part spent saves about 3 HP over the test fights.

| Armor | DEF | Cost | Notes |
|---|---|---|---|
| Work Jacket | 2 | 2 | |
| Leather Jacket | 4 | 4 | |
| Hockey Pads | 5 | 5 | −1 AGI |
| Biker Leathers | 5 | 6 | +1 CHA |
| Riot Vest | 7 | 7 | −1 AGI; shows as armored body |
| Kevlar Vest | 8 | 10 | Armored body |
| Scrap Plate | 10 | 11 | −2 AGI |
| Military Armor | 11 | 14 | −1 AGI |

## Hats

Hats show on the head in 3D. Soft hats give a stat; helmets give DEF.

| Hat | DEF | Bonus | Cost | Gain / part |
|---|---|---|---|---|
| Bandana | 0 | +1 CHA | 1 | (social) |
| Baseball Cap | 0 | +1 PER | 3 | 2.2% for gunners |
| Beanie | 0 | +1 END | 2 | 0.6% (+ stamina) |
| Straw Hat | 0 | +1 CHA, +1 END | 2 | 0.6% (+ social) |
| Hard Hat | 2 | — | 2 | 1.1% |
| Bike Helmet | 3 | — | 3 | 1.1% |
| Football Helmet | 4 | −1 PER | 5 | 0.9% melee, worse for gunners |
| Army Helmet | 5 | — | 6 | 0.8% |
| Riot Helmet | 6 | −1 PER | 7 | 0.9% melee, worse for gunners |

## Accessories

| Accessory | Bonus | Cost | Gain / part |
|---|---|---|---|
| Lifting Gloves | +2 STR | 3 | 2.9% (melee) |
| Back Brace | +2 END | 3 | 0.8% (+ stamina, work) |
| Running Shoes | +2 AGI | 3 | 1.1% (+ faster) |
| Scope Goggles | +2 PER | 5 | 2.8% (guns) |
| Reading Glasses | +2 INT | 3 | No combat effect (research and work) |
| Lucky Charm | +2 CHA | 3 | No combat effect (social, trading) |
| Dog Tags | +1 STR, END, PER | 6 | 1.2% |

### Balance fixes from this test

- **Scope Goggles:** cost raised from 3 → 5. At 3 they gave gunners +14% for 3 parts, which made them the strongest buy in the game.
- **Baseball Cap:** cost raised from 2 → 3. At 2 it gave +6.5% to gunners.
- **Hat costs** (hard hat 2, bike 3, football 5, army 6, riot 7) were set so a point of DEF costs the same in a hat as in body armour.
- **Glasses, charm, bandana:** these stay non-combat on purpose. Their value is in work, research and social stats.

## New gear (3D.29) — inspired by Last Day on Earth

25 new items, picked from Last Day on Earth's weapon and armour lists (golf club, cleaver, shovel, road sign, spiked club, magnum; hazmat suit, firefighter coat, ghillie suit, tactical plate carrier, SWAT gear, gas mask, backpacks). All passed the same balance test.

- **Weapons:** −7% to +9% of the cost curve (rule is ±10%).
- **Hats and accessories:** 0.3–1.1% combat gain per part, the same range as the existing ones. Most of their value is a special effect, not fighting.

### Weapons

| Weapon | Type | ATK | Speed | Cost | Notes |
|---|---|---|---|---|---|
| Golf Club | blunt | 7 | fast (.9) | 3 | Starter |
| Hatchet | blade | 9 | fast (.85) | 4 | Starter |
| Cleaver | blade | 5 | fast (.7) | 4 | Many quick chops |
| Shovel | blunt | 27 | normal | 7 | |
| Road Sign | blunt | 32 | slow (1.3) | 9 | −1 AGI |
| Spiked Club | blunt | 36 | slow (1.15) | 13 | |
| Magnum | gun | 27 | slow (1.4) | 14 | range 3.8, 6 rounds, 3.2 s reload |

### Clothing

| Clothing | DEF | Cost | Bonus / effect |
|---|---|---|---|
| Hoodie | 1 | 2 | +1 END |
| Raincoat | 1 | 2 | Happy in rain (no rain mood) |
| Firefighter Coat | 5 | 6 | Puts out fires 60% faster |
| Hazmat Suit | 3 | 6 | Spitter and bloated damage −60% |
| Ghillie Suit | 2 | 6 | +2 AGI |
| Tactical Plate Carrier | 9 | 12 | +1 PER |
| SWAT Armor | 12 | 16 | −1 AGI |

### Hats

| Hat | DEF | Cost | Bonus / effect |
|---|---|---|---|
| Headlamp | 0 | 3 | +2 PER at night |
| Gas Mask | 1 | 4 | Spitter and bloated damage −60% |
| Tactical Cap | 2 | 4 | +1 PER |
| SWAT Helmet | 8 | 9 | −1 PER |

### Accessories

| Accessory | Cost | Bonus / effect |
|---|---|---|
| School Backpack | 4 | Carries +1 per trip (haul +2) |
| Hiking Backpack | 8 | +1 END, carries +2 per trip (haul +4) |
| Tool Belt | 4 | Builds 30% faster |
| Medic Pouch | 5 | +1 INT, slowly heals out of a fight (2% HP about every 10 s) |
| Wristwatch | 4 | +1 AGI, +1 PER |
| Knee Pads | 3 | DEF 2 (accessory DEF now counts) |
| Walkie-Talkie | 4 | +2 CHA, help calls reach 18 tiles instead of 9 |

### Where they come from

- **Armory:** golf club, hatchet, cleaver, hoodie, raincoat, headlamp, tactical cap, backpack, watch, knee pads, tool belt.
- **Crafting:** Blades adds shovel, road sign and spiked club. Firearms adds the magnum. Body Armor adds the firefighter coat, hazmat, ghillie, tactical plate carrier, SWAT armour, gas mask and SWAT helmet. Gadgets adds the hiking pack, medic pouch and walkie.
- **Loot:** accessory finds and expedition loot can drop the packs, watch, walkie, medic pouch, headlamp, gas mask, the new coats, shovel and road sign.
- **Trader:** sells anything costing 4 or more, as before.

### Looks

Each item shows on the 3D model and in the portrait:
- Clothing recolours the shirt. The tactical plate carrier and SWAT armour also add plates.
- Hats are new toon shapes: a lamp band, a mask with lenses and a filter, a cap, and a helmet with a visor.
- Accessories are small pieces on the bones: a pack on the back, pouches on the belt, a watch, knee pads, and a radio on the chest.

Sources: [LDoE armour list](https://www.gamerevolution.com/guides/343349-last-day-earth-survival-list-every-armor), [LDoE weapon list](https://www.gamerevolution.com/guides/343341-last-day-earth-survival-weapon-list).

## Where items come from

- **Armory stock**
  - Weapons: knife, bat, crowbar, machete, pistol, bow.
  - Armor: jacket, leather, hockey, riot.
  - Hats: bandana, cap, beanie, hard hat, bike helmet.
- **Crafting, unlocked by research**
  - Blades: machete, nail bat, spear, axe, sledge, katana.
  - Firearms: pistol, revolver, rifle, shotgun, crossbow, SMG.
  - Body armor: biker, riot, kevlar, plate, military, plus the football, army and riot helmets.
- **Expedition loot pool:** now also drops straw hats, army helmets and football helmets.
