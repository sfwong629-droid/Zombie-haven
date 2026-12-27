# 55. Speed study: the game on phones (night of 19-20 Dec 2026)

Owner, 20 Dec: use the spare weekly usage overnight. Test branch only: `claude/project-thread-81szhb` (from art-direction-b at 3D.585).
Nothing merged, nothing published.

## Result
Same game, less work per frame. On the level 20 test town (33 people, 56 buildings, walls), desktop CPU, frame clock driven at 30 fps, 1x:

| Scene | Before: ms a frame (avg / p95 / worst) | After | Change |
|---|---|---|---|
| Day | 8.9 / 13.5 / 20.7 | 5.6 / 8.5 / 18 | -37% |
| Night (3D part only*) | 6.8 / 8.4 | 3.5 / 5.2 | -49% |
| 300 zombies attacking | 30.8 / 52.3 / 302 | 11.9 / 17.4 / 164 | -61% |
| 500 zombies (3D part*) | 28-30 / 37.6 | 6.5-6.8 / 15-18 | -77% |
| 500 zombies (game thinking, ms a tick) | 4.99 | 1.95 | -61% |

*In some runs a card paused the game clock, so only the drawing ran; those rows compare drawing only.
A phone is roughly 4 to 6 times slower than this desktop core, so 300 zombies went from about 120-180 ms a frame (5-8 fps) to about 50-70 ms;
an ordinary day from about 35-50 ms to about 22-34 ms. The cloud has no graphics card, so the GPU's own time is not measured.

## Gameplay unchanged: how it was checked
`tools/perf/sim_hash_det.js` plays a test town with fixed dice, clock and timers and fingerprints the whole save every 500 ticks.
Base and new give identical fingerprints for 6,000 ticks in: L20 day, L20 night, L20 300-zombie horde, L9 night (and L20 500 horde in
the zombie worker's runs). The stronghold changes have their own check (`tools/perf/sh_hash.js`): identical on clinic, prison, lab7,
sh_winter, mast and records. The 3D changes were checked by comparing canvas pixels frame by frame (identical), and the "Needs you"
button and list by snapshots of the real page (identical apart from the CSS pulse animation, which differs base against base too).

## What changed (all keep the game identical)
1. Zombie AI and routes (biggest): number keys instead of "x,y" strings for walls, wall pieces, paths and the building table; the route
   search on flat typed tables with the same heap rules (same tie-breaks, same paths); the crowd push-apart sorted into cells once a tick;
   cheap distance checks before expensive ones (bashTarget, siegeGoal, postLure, roamStep). 300-zombie horde: 2.5 -> 0.97 ms a tick.
2. "Needs you" list: the perimeter flood fill and wall-gap search are kept until the map the zombies see changes (it ran twice a second);
   no DOM writes when nothing changed; the button's layout reads moved to once at the end of the frame. Survivor AI: less garbage per tick
   (positions reused, counts instead of filtered lists). About -20% of the town's thinking time.
3. Drawing: hidden weapon and armour parts (each figure carries ~35) skip the per-frame matrix update; the ink outline's second pass reuses
   the first pass's matrices and bone uploads; walkers wholly off screen are skipped for that frame's render; portrait outlines (inkEdge)
   drawn ~10x faster with the same pixels. Drawing in a 300 horde: 21 -> 5-8 ms a frame.
4. Strongholds: route search and the solid/separation checks on number grids: stronghold tick -48%.

## Findings, not changed (owner to decide)
- Saves grow with people and buildings, not with days: ~125K characters for the L20 town (~2.9K a person). Three big towns plus their day
  backups and lock-screen pictures stay well under iPhone Safari's 5 MB. Only `S.fallen` has no cap (~70 characters a death).
- Possible save trims (change the save format): round decimals (-8%), store relationships once per pair (-7%), keep only 3 days of each
  person's memory log (up to -12%), skip emote cooldowns (-5%).
- The lock-screen picture (`townShot`, up to once a minute while saving in the phone look) renders an extra frame and encodes a JPEG on the
  main thread: likely the biggest hitch left on a phone. Taking it only when leaving to the title or hiding the app would remove it.
- A new zombie's tip card renders a portrait and reads pixels back from the GPU (a pipeline stall): a one-off hitch per new kind.
- Memory with drawing grows about 1 MB a game day in a 6-day run; not yet known whether it levels off.
- The earlier crowd test (branch claude/project-thread-yf6hkk: batched crowd drawing, route-search budget) is separate and would stack
  on top of this; it changes the look and zombie timing, so it was not used here.

## Tools (tools/perf/)
`bench.js` (frame time under load), `sim_hash_det.js` (the gate; `sim_hash.js` is the first version, which is not repeatable on a busy
machine), `sh_hash.js` / `sh_bench.js` / `sh_path_eq.js` (strongholds), `long_probe.js` (growth per game day), `save_bench.js`, `top.py`.

# Phones, 24 December 2026 (loading, memory, freezes)
Measured on a test machine without a graphics card, at phone size, so read the numbers as shares and not as a phone's own speed. The live build was 3D.669.

| | Before | After |
|---|---|---|
| Downloaded before a level 20 town opens | 104.7 MB, 95 models | 40 MB, 37 models |
| The same for a level 3 town | 104.7 MB | 22.9 MB, 18 models |
| Decoded pictures held, level 20 | 254 MB and 161 MB of canvases | 78 MB and 9 MB |
| JavaScript memory, level 20 | 255 MB | 183 MB |
| Gate swings, wall breaks, trap fires | 514 ms freeze | 1 ms |
| A building goes up / comes down | 516 / 547 ms | 113 / 213 ms |
| Triangles a frame, level 20 town | 2.6 million | 0.9 million |
| Triangles a frame, level 20 Clinic, with the stronghold art build | 2.6 million | 1.1 million |
| First open of Build (55 pictures) | 1.6 s | 0.6 s, or 0.2 s after a pause |
| First open of People (30 faces) | 2.7 s | 0.05 s after a pause (as before with no pause first) |

- **The wardrobe** (`WARD` in js/render3d.js): heads, faction armour and outfits load when somebody first needs them. A newcomer appears once dressed (8 s at most); changed clothes stay as they were until the
  new ones are in; a picture taken too early is taken again. `ZH3D.armorsReady()` still loads everything: the test pages and checks use it. `ZH3D.wardrobe()` says what is in.
- **Ground, farm and forest** are rebuilt only when what they show has changed (`landKey`, `farmUnder`), not at every change of the world's version.
- **Fewer faces at normal zoom** (`LOD`): a shorter list of the same model's triangles, never moving an edge by more than a fifth of a screen pixel; the full model zoomed in and in pictures. `?lod=0` turns it off.
  Uses `vendor/three/addons/libs/meshopt_simplifier.module.js` (meshoptimizer 1.3.0, MIT). **It must be published with the build**; without it the game works, only with the full models.
- **Work for a quiet moment** (`quietWork`): the lists, and the pictures of People and Build, are made while the lock screen, a menu or a card stops the town.
  One piece at a time, never within 0.7 s of a touch, and a picture is drawn first and collected later, once the graphics card says it is finished. With the town's own drawing taken out,
  the longest hold-up of a tap on the test machine went from 915 to about 170 ms, and reading a picture back from 250 ms to 1 ms.
- Gameplay is unchanged: `sim_hash_det.js` gives the same fingerprints, day and night. Pictures of the same moment match except where a figure stands a step elsewhere (dice drawn while dressing).
- Long play: memory grows in the first days as new kinds of zombies are seen. What is still not freed is small (about 30 tiny shapes a game day).
- `tools/perf/phone_load.js` measures loading and memory.

# Big fights, 27 December 2026 (freezes)
Measured on a test machine without a graphics card, against 3D.721: only the shares count. Not measured on a phone: the graphics chip's own work, heat, and a real phone's frame rate.

| | Before | After |
|---|---|---|
| A building catches fire: shaders made, slowest frame | 32, 660 ms | 2, 69 ms |
| A second is wrecked | 26, 549 ms | 0, 49 ms |
| A third is wrecked | 27, 618 ms | 0, 51 ms |
| Two more catch fire (after: four, then four more) | 29, 591 ms | 0, 24 ms |
| 300 zombies at level 20, 600 frames: over 33 ms / over 100 ms / worst | 71 / 4 / 899 ms | 44 / 1 / 254 ms |
| Ordinary boss nights at levels 9 and 15 | no freezes | the same |

- **Fires keep the number of lights steady** (`steadyLights`): three.js makes every shader again when that number changes. The scene now always holds 12 lamps, the fires that shine lend them their light, and the shader's loop
  (patched in `THREE.ShaderChunk.lights_fragment_begin`) stops at the first dark one, so a town without a fire pays nothing that could be measured. A freeze is left only at a 13th and a 25th fire at once. If three.js is updated, check that the patch still takes.
- **The fence is remade by stretches of 10 tiles** (`WALL_CELL`), not whole, when a piece is hurt, breaks or is mended.
- **The farm** is no longer rebuilt at each change of season. **Bodies**: cheaper keys in `lieLighter`, and one new lying shape a frame at most. **Outlines**: the skip list and the hulls are one walk. **Bounds** of a body are worked out once per kind.
- Not done: the first snow of winter changes every material at once; the first use of a headpiece's picture; soft shadows on building badges (`drawBonus`); `endOfDay`; the zombies' own thinking with 300 of them.
- Tools: `tools/perf/fight.js` (frame times of a real fight), `fire_freeze.js` (shaders made when buildings burn), `same_look.js` (old and new build compared pixel by pixel).
