# Zombie Haven: a better look for the world (plan, 17 Dec 2026)

> Owner, 17 Dec: "The fire look sucks. Can you start thinking of a plan to make the map, car, tree and other item etc to be better, they also looks like too low poly?"
> (The four sitting in the air is a separate job in its own thread.)

**Status:** plan with a working study. Nothing in the game has changed. The study is on branch `claude/project-thread-wen7vl`,
switched off unless the page is opened with `?look=2` (or `localStorage.zhLook = '2'`). Pictures: `pictures/world-look/1-fire.jpg` to `5-trees.jpg`
(left: the game now, right: the study, same build, same moment). Made with `node tools/qa/look2_pics.js 1|2`.

## 1. Why it looks low-poly today
Everything in the world except the people, the zombies and the tent is built in `js/render3d.js` from plain boxes, 6 to 10 sided cylinders and
12 or 20 sided balls. Three things make that read as "low poly":
1. **Flat shading.** Every merged prop has its normals recomputed flat, so a barrel shows its 10 sides as 10 bands.
2. **The ink pass draws every crease.** The screen-space outline puts a dark line on every sharp edge, so each facet of a pine's inner cone, each
   side of a drum, each box corner gets a line. Lines from things *behind* a tree also show through its needles (the lines on the pine in the owner's screenshot).
3. **The fire is a solid orange cone** (the opening) or flat flame pictures (bonfire, burning buildings), with no light falling on anything round it.

## 2. What the study tried (all of it in code, no new files to download)
| Part | Now | Study |
|---|---|---|
| Fire | orange cone / flat sprites | three flame cards drawn by a noise shader (they lick and break up, white-yellow heart, orange, red tips), sparks that rise and wink out, a little smoke, and a real flickering warm light on the people, drums and ground |
| Shapes | sharp boxes, 6 to 10 sided cylinders, flat shading | slightly rounded boxes, 16 to 28 sided cylinders, smooth shading, a 5-step light ramp in place of 3 |
| Trees | pines show their inner cones as lines; lines from behind show through | twice the needle sprays, inner cones and trunk without ink, the leaves hide what stands behind them |
| Rocks, bushes, stones | 12 / 20 sided balls | smooth lumpy stones and bushes |
| Cars | stacked boxes | a shaped body (bonnet, boot, wheel arches), a glass cabin, round tyres with hubs, bumpers and lamps |

## 3. The options
**A. Polish it in code (what the study shows).** Keep the hand-made ink style and finish the study properly, one build each, show-first:
1. Fire everywhere: the opening's barrel and pit, the bonfire, burning buildings, the Fire Trench, explosions.
2. Round shapes and the softer light ramp for every prop and building.
3. Trees: pines and leafy trees, the leaves hiding the lines behind them, autumn and winter colours.
4. Cars and vehicles: the shaped car for every wreck and the opening's cars, then the van, truck, bus, jeep and tractor in the same way.
5. Rocks, bushes, crates, drums, tyres, fences.
6. The ground: ruts, puddles, leaf litter and soft dark patches under things, so props sit in the ground.
Free, works offline, no bigger download. Risk: more triangles and real lights cost phone speed; each build is checked on the iPhone copy, with a
Settings switch (Simple look) for older phones.

**B. Made models for the props (Tripo, like the survivors).** Cars, the truck, the bus, the tractor, tents, drums, crates and fences as 3D models.
Much more detail, but PC jobs on Tripo credits (roughly 20 to 30 models), a bigger download on the phone, and they must be made to match the ink
style. Trees and fire stay in code either way (they sway and flicker).

**C. Both, in order (recommended).** Do A first: the fire first (the part you called out), then shapes, trees, cars, props, ground. After that,
look at the pictures again and use Tripo only for the few big props that still look too simple (likely the cars, the bus and the tractor).

## 4. Next step
On the owner's pick, build 1 (the fire everywhere) is made on a `-wip` branch from `art-direction-b`, with pictures from the real build at night and
at day, and an iPhone speed check, before anything is merged.

## 5. Progress (17 Dec)
- Owner picked **A: code only**.
- **Fire (on by default on the test branch):** the opening's barrel and pit, bonfires and burning buildings. Owner: "natural fire has some wavy and curve to it": the flames now snake side to side as they rise, the tip sways, tongues break off the top (`pictures/world-look/wavy-fire.gif`). `?fire=old` shows the old fire.
- **Owner: "the ground, the road etc all needs to be looks at. Even all the new buildings"** (behind `?look=2`): grass blades, clover and small flowers, dry patches; dirt cracks, stones and pebbles; asphalt grain, tar patches and wear; every painted shape gets a soft mottle; wood-brown faces get plank seams and grain; dark sloped roofs get sheets or shingle rows (not pale canvas); plain walls get rain streaks; every wall's foot is darker so buildings sit in the ground. Pictures `6-roads.jpg`, `7-farm.jpg`, `8-buildings-*.jpg` (level-20 test town: all 25 kinds of building there), `9-camp.jpg`. Made with `node tools/qa/look2_town.js 1|2` and `look2_pics.js`.
- **Owner, 17 Dec: "Fire looks good."** Then: "very hard to see the change in the road... the road curb is still just a gray block the ground doesn't have much like texture. Add more details to the building. The windmill and the well next to the barn looks weird. Also the farm land has all these triangle shape". Second pass (behind `?look=2`): concrete curbs in short rounded lengths (chipped, now and then broken or tipped) with a gutter line and a gravel edge; asphalt with pale and dark chips, tar patch repairs, cracks and oil stains; stronger grass (blades, clumps, more flowers) and dirt; every cabin-built building gets shingle rows, a ridge cap, fascia, a gutter and downpipe, a stone footing, corner posts, framed windows with sills, shutters and a cross bar, a framed plank door with a handle, a chimney cap; the windmill is a steel lattice tower with an 18-blade wheel, tail vane, pump and trough; the well is a ring of fieldstones with boards and a winch; the fields have corn stalks, wheat clumps and weeds in place of the cones. Pictures `10-roads.jpg` to `14-buildings-3.jpg`.
- **Owner, 17 Dec: "Merge the tutorial only. I want you to skew me every building and their looks. Some of them are too bland. Like the scrap yard doesn't look like anything. Thegym is just showing a chest dress rack. Doing a upgrade on the terrain also"** ("skew" = show; the world look is not merged). Third pass (behind `?look=2`):
  - Every one of the 56 buildings pictured alone, now and new (`tools/qa/look2_gallery.js 1|2`). Sheets `15-redesigned.jpg`, `16-own-signs-1/2.jpg`, `17-the-rest-1/2.jpg`.
  - Redrawn as real places: Scrapyard (hoist, crushed car, tyres, sheet metal), Gym (roofed corner, bench press, squat rack, dumbbells, punch bag, tyre), Lumber Camp (logs, chopping block, woodshed), Quarry (stepped cut, blocks, winch), Archery Range (sandbag backstop, targets, bench), Obstacle Course (oval track, hurdles), Ammo Bench (press, shelves), Workbench (pegboard, sawhorse), Supply Crates (tarp roof), Pallet Yard, Garage (roller door, car inside).
  - The look-alike cabins each get a painted sign on the side wall (a picture of what happens inside) and their own things out front: Library (book cart, bench, lamp), Lounge (porch, awning, chairs and table), Canteen (serving hatch, stools), Mess Hall (long table, cooking pot), Barracks (sandbags, flag, footlockers, rifle rack), Storehouse (barn doors, hand cart, sacks), Warehouse (roller door, loading dock), Workshop (lean-to, anvil, vise bench, sawhorse), Armory (steel door, barred window, sandbags, rifle rack, ammo crates), Shelter (washing line, bedrolls), Ammo Factory (conveyor, hazard stripes, drums), Clinic (awning, stretcher, drip stand), Hospital (cross flag, stretchers, oxygen), School (chalkboard, swings, flag), Cold Store (heavy door, icicles, ice blocks, cooler).
  - Terrain: grass in visible clumps, a ragged edge where grass meets dirt, damp and dusty patches on the dirt, dry tufts and bigger stones with a lit top and a shadow. Pictures `18-ground-yard/ramp/fields.jpg`.
- **Owner, 17 Dec: "The 17 rest one doesn't seem to change much the rain collector, well fire pit etc still look the same. Do you have other design for them or make them better?"** Fourth pass (behind `?look=2`), sheets `19-rest-redone-1/2.jpg`: Rain Barrel (shed roof, gutter, barrel on blocks, tap, bucket, puddle), Rain Collector (blue tarp funnel on posts into a caged tank), Stone Well (fieldstone courses, shingled roof, crank, rope and bucket, trough), Campfire (two stone rings, log teepee, embers, log seats, cooking spit and pot, firewood), Camp (big tent with guy ropes, tarp over a map table and radio, fire ring, bedrolls, supplies), Lodge (roofed porch, rail, chair, lanterns, woodpile, fence), Fort (battlements, banners, watchtower with searchlight, stake palisade, sandbags), Tent, Stone House (flower box, ivy, woodpile, picket garden), Cabin (woodpile, chopping block, lantern, rain barrel), Garden Plot (raised beds, tomatoes, carrots, bean teepee, wheelbarrow), Fenced Farm (corn, wheat, scarecrow, hay bale), Irrigated Farm (raised tank, sprinklers, hose reel), Medical Tent (extras), Generator (diesel set under a tin roof), Radio Tower (guy wires, dishes, hut with solar panel), Electric Pump (borehole head, pressure tank, control box, trough), Greenhouse (brick knee wall, frames, panes, open vents, plant tables), Fuel Still (copper pot on a firebox, swan neck, coil barrel), Trading Post (striped awning, shelves of jars, counter and scales, cart), Town Hall (flower beds, lamps, notice board, bench), Market Square (striped stalls with goods, fountain, lanterns), Water Tower (braced legs, ladder, catwalk), Kennel (dog house, two dogs, bowls), Floodlight (lattice mast, four lamps, generator box), Wind Turbine (home-made lattice tower, three wooden blades, tail vane, battery box), Solar Array (cell grid, frames, battery bank, inverter), Power Pole (crossarms, insulators, transformer, step pegs), Sparring Ring (corner pads, centre circle, stools, steps). The House is a ready-made model and is unchanged.
- **Owner, 18 Dec: "Put all of them into a new test like the survivor and zombie where I can view them".** Building test page (`?bld=1`, on the title menu and the Tests sheet): every building alone and big, Back / Next or tap a card, Turn or drag to walk round it, a button to swap between the old look and the new look (`?look=1|2`). Check: `node tools/qa/bld_test_check.js`. A separate private test copy of this branch opens straight on it: https://claude.ai/artifact/Fe1W4Vcvhshxz2n5FBZZXj (no character heads, outfits, zombies or sound in it; the live game is not touched).
- **Owner, 18 Dec: "We need to show them on the actual map so we can see the scale and actual look".** The Building test now puts all 56 buildings on the real game map round the Camp (largest territory), at game scale and with the game camera. Back / Next or a card flies the camera to one and rings it; Zoom steps through four heights; Close-up keeps the old one-building view with Turn. Test copy updated (same link). Picture: `pictures/world-look/21-buildings-on-map.jpg`.
- **Owner, 18 Dec: "The building test town is super laggy. Is this issue going to happen when we have to tons of building? Find the issue and fix it".** Cause: every colour of a building was its own mesh (about 10 draws a building, twice with the ink pass), and every tree, bush and tuft of the whole map was drawn each frame. Fix (`js/render3d.js`): `Parts.build` merges a building into one vertex-coloured mesh (`toonVC`); `cullForest()` shows only the scatter near the view. Phone size, new look: Building test town 1086 to 162 draws and 7.1M to 2.1M triangles a frame; normal map 324 to 85 draws, 6.6M to 1.7M triangles. Pictures look the same. On this branch only, not merged.
