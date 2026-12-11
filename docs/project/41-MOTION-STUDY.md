# Zombie Haven: how to make the story clips move (a study)

W306, Video chat, 11 Dec. Owner, 14:16: **"ok these are not working. Looks at these. in the running scence, the zombie head keep getting cut off. Think of a solution for this. Do a study of what can work."**

The look is settled: the style (`40-VIDEO-STYLE.md`), the cast, the camera spots, the recorded-phone look and the news framing are all approved. What is not working is **how the people and the dead move**. This page compares the ways tried and the ways left, with what went wrong, a test of the most promising one, and a pick.

## 1. What has been tried, and why each went wrong

| # | Way | What the owner said | The real cause |
|---|---|---|---|
| 1 | **Kling clip** from a picture (image to video) | Road bite: "really dark but i like it"; street bite: "the zombie is like kissing the woman" | Kling decides the motion itself; it can go off-model or read wrong. 50 credits a try. |
| 2 | **Bending the whole picture** (soft round warps) | "the effect that seem like a bubble which doesn't work" | A warp has no idea where a body ends, so everything near it swells and swims. |
| 3 | **Cut-outs from one finished picture** that turn at a joint | Hal and shot 3: approved. Phone shots: "smudge and cut in picture", "the zombie head keep getting cut off", her head broken (the red circle) | Whatever was **behind** the moving piece was never drawn. When a piece moves, that hidden part has to be guessed (painted in), and the guess shows: smudges, heads behind cut off. It only works when the piece is big, the move is small and plain colour is behind it (Hal against the studio wall). |
| 4 | **Swapping pose drawings** a few times a second | "you are just flipping between frames now" | Real poses, but nothing moves in between; it reads as a slideshow. |

**The common cause of 3:** the pictures are flat. A motion comic is made from **layers**: every character drawn whole on its own, the background drawn empty. Then a character can move anywhere and nothing behind it is ever missing.

## 2. The ways left

| # | Way | Good | Bad | Cost |
|---|---|---|---|---|
| A | **Layers drawn whole on green** (ChatGPT draws the empty background, each character alone on flat green, and the foreground, such as the car's inside; Claude keys out the green and stacks them; each layer moves from its joints) | Nothing behind anyone is ever invented: no smudges, no cut-off heads. Depth for free: the dead behind, the family in front, the windscreen and wiper over all. Every layer can also be cut into parts (head, arm) cleanly, because the character stands alone. | ChatGPT draws each layer at its own size: Claude places and sizes them (done in the test). A layer can differ slightly from the approved picture. More pictures to save (one file per scene). | Free (ChatGPT). |
| B | **A with pose drawings** (A, plus a second drawing of a character in the next pose, on green) | Real limbs moving (a running stride, a hand clawing) **and** smooth movement between, because each pose also moves as a layer. Fixes 4's slideshow look. | Two drawings per moving character. | Free. |
| C | **Kling Keyframes, start and end frame**: two of our approved pictures (a pose and the next one), Kling fills in the motion between | Kling has to land on our end picture, so it cannot drift off-model like 1. Real, fluid movement. | Still Kling's motion in between (a bite could still read wrong); 50 credits per 5 s; Kling adds sound and its logo to strip. | 50 credits a clip (572 left on Standard, about 11 clips). Needs the owner's yes before spending. |
| D | **Puppet rigging** (a mesh with pins on a layered character, as After Effects or Live2D do) | Smooth bending of arms and bodies. | Needs A's layers first; a lot of setup per character; stiff unless done with care. | Free, slow. |
| E | **Hand-drawn frames** (many drawings per second) | True animation. | Far too many pictures for ChatGPT to keep consistent. | Not practical. |

## 3. The test of A (the running scene)

ChatGPT (chat "Draw Background Layer") drew five layers from the approved running picture, first try each: the empty highway (no people), the father and girl on green, the woman on green, the dead on green (**each one complete, heads and all**), and the car's inside with the windscreen green. Claude keyed out the green, sized and placed each to match the approved picture, and moved them: the dead shamble closer, the woman and the father bob with each stride and come at the car, the wiper and windscreen stay in front, rain on the glass, then the phone camera and the news framing. Files: `video-raw`, `video/motion/study_highway_layers.py`, `greenlayer.py`; the test clip `study_layers_highway.mp4`.

**Result:** no smudges, no cut-off heads, the dead stay whole behind the family, depth reads right. What it still lacks: the legs do not change stride (one drawing each), which is what B adds.

## 4. The pick

**B: layers drawn whole on green, with a second pose drawing where a limb must really move**, for every story clip. C (Kling start and end frames) is kept for a moment that needs fluid motion a layer cannot give, one clip at a time, with the owner's yes for the credits.

For each shot: (1) the approved picture stays the reference; (2) ChatGPT draws the empty background, each character alone on flat green (with the cast sheet attached), any foreground on green, and a second pose of a character where needed; (3) Claude keys, places and moves the layers, then the phone camera and the framing. One file to save per shot.

Waiting: the owner's yes to B (and whether C may be tried on one shot).
