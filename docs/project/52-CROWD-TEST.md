# 52. Crowd test: 300 and 500 zombies (19 Dec 2026)

Owner, 19 Dec: "I also want to see what 300 zombie or 500 zombie will looks like in the game. Show me in a separate test and figure out a way to make sure it doesn't lag."

Test branch only (`claude/project-thread-yf6hkk`, from art-direction-b at 3D.577). Nothing merged, nothing published to the game.

## What was slow
1. Drawing. Every zombie is its own animated model (about 20,000 triangles, its own skeleton and animation player) drawn twice (colour and the ink outline's normals pass).
2. Thinking. When the town changes (a wall breaks, a building goes up) every zombie searched a new route in the same moment: at 500 zombies a freeze of 100 to 400 ms.

## The fixes (test only)
- `js/crowd3d.js`: each zombie model's walk, run, idle, attack and fall are recorded once as still poses (16 for the walk), a lighter copy keeps a third of the triangles (meshoptimizer, `vendor/meshopt`), and all zombies in the same pose are drawn in one batch. Takes about 0.3 s once per model when it loads.
- `js/render3d.js` (`?crowd` or sessionStorage `zhCrowd=1`): Walkers, Runners and the Burnt in town use the crowd way; the 16 fighting nearest the middle of the screen, bosses and special kinds keep the full model. `ZH3D.crowd.set(false)` switches back for a side by side.
- `src/game/06-movement-survivors.js` PATH_BUDGET: at most 8 zombie route searches a tick; the rest keep their old route or wait their turn.

## Numbers (cloud, software graphics: compare the ways, not the frame rates)
In the game, zombies marching on the haven, phone-size screen:

| | Today's way | Crowd way |
|---|---|---|
| 300, game zoom: main-thread ms a frame | 19.5 | 3.8 |
| 300, zoomed out | 25.9 | 4.4 |
| 500, game zoom | 51 to 59 | 4.3 to 20 |
| 500, zoomed out | 55 to 72 | 21 to 27 |
| 500, zoomed out: draw calls / triangles | 850 / 10.4M | 464 / 6.4M (most is the town itself) |

Route-search freezes at 500: worst tick 100 to 430 ms today, 4 to 30 ms with the budget (one 330 ms tick remains when all 500 appear in the same tick, which the game never does).

Separate test page (no town), 500 zombies, whole horde in view: 1,239 draw calls and 11.8M triangles today, 253 and 1.7M the crowd way.

## Where it is
- Test page: https://claude.ai/artifact/TRxNnPgT5KuZXbGDmPxsms (source `crowd-test.html`; 30 to 1000 zombies, Today's way / Crowd way, Benchmark button)
- Pictures: project files `pictures/crowd-test/`

## Not done
- Real-graphics-card frame rates (press Benchmark on the phone or PC).
- In the game, crowd zombies do not get the lying-until-06:00 bodies, blood splash or Denny; they fall, lie 3.5 s and sink.
- Kinds other than Walker, Runner and Burnt keep the full model.
