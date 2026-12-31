# Zombie Haven: item pictures and the phone's pictures (Art and video chat, 8 Dec 2026)

> Written on the overnight run of 8 Dec (`38-OVERNIGHT-8-DEC.md`, Art and video chat, jobs 3 and 4). Nobody could be asked, so every choice below marked **(pick)** was made by Claude under the owner's permission of 8 Dec ("Yes, use Claude's picks"), **to change after test play if he wants**. Nothing here is in the game: this page is prompts for the owner to make in ChatGPT, and lists for the UI and Story build chats.
>
> Part 1: item pictures (from W139). Part 2: the phone's pictures (W283, part 6).

## How to use this page (owner)
1. Open ChatGPT, start a new chat, paste the **style block** of the part you are making (1.2 for items, 2.2 for phone pictures) once.
2. Paste one prompt at a time. Ask for the size written on it.
3. If a picture is wrong, say what is wrong in one line ("no hand", "background must be see-through", "the words are misspelt") and let it try again. Three tries is normal for pictures with words on them.
4. Save each file under the **file name** written with its prompt and send them to the Art chat. The Art chat cuts them to size; the UI chat drops them in.
5. **Start with the trial of three** (1.3). Look at them on an item's page before making the twenty.

---

# Part 1 · Item pictures

## 1.1 What is decided
- Owner, 19 Nov (W139): yes to a trial of three, **Crowbar, Riot Vest, Farmer Fresh Poster**; the made picture **replaces** the turning 3D view on an item's page, a still picture, no turning (built in 3D.232); the item's description must be funny, **facts first, the joke last**.
- Where the picture goes: `ITEM_ART` in `src/game/16-loot-expeditions.js` (item id → file name), files in `assets/items/art/`. The page shows it on a dark stage 240 px tall, the picture fitted whole inside it (`.reStage.art img`, `object-fit: contain`), over a dark blue-grey glow.
- The small grid icons stay as they are (owner, 19 Nov: "the icon is ok"). Only the big picture on an item's own page changes.

## 1.2 The style sheet (pick)
One look for every item, so the Inventory reads as one set.

| | The rule | Why |
|---|---|---|
| Subject | **One object, alone.** No hand, no person, no mannequin, no scenery. Clothing is shown empty, as if on an invisible stand, a little puffed out so it keeps its shape. | It sits on the game's own dark stage; anything else fights it. |
| View | Three-quarter view from slightly above, the object turned about 30° so the long side runs from bottom left to top right. It fills about 80% of the picture, nothing cut off. | The same angle as today's still of the 3D model, so swapping one for the other is not a jolt. |
| Drawing | A hand-painted game-item illustration: chunky, slightly exaggerated shapes, a clean dark outline, soft painted shading with two or three steps of tone, small painted highlights. **Not a photo, not pixel art, not flat vector, not a 3D render.** | Close to the game's models but richer, the way Last Day on Earth's item pictures sit beside its world. |
| Wear | Used, never new: scratches, dents, tape, rust at the edges, a few dry dark-red specks on weapons. No dripping blood, no gore on items. | A year after the fall. The gore lives in the videos and the strongholds, not on what you hold. |
| Colour | Muted and a little warm: steel grey, worn leather brown, olive, faded navy. **One** brighter colour per item (the Crowbar's red paint, the Hard Hat's yellow). Sunnyside things use the brand's **cream and green**. | Reads on the dark stage; the rarity colour is the frame's job, not the picture's. |
| Light | From the top left, soft. A faint cool rim light on the right edge. | Matches the stage's glow. |
| Background | **Fully see-through (transparent PNG).** No floor, no shadow, no frame, no glow, no vignette. | The game draws the stage and the shadow itself. |
| Words | **None**, unless the prompt lists the exact words. No brand names from the real world, no logos. | ChatGPT invents words otherwise. |
| Size | 1024 × 1024, PNG. The Art chat saves it as `assets/items/art/<id>.webp`, 640 px, under about 120 KB. | Must work offline and stay small on the phone. |

**The style block to paste first (items):**

```
I am making item pictures for a mobile survival game. Keep this style for every picture in this chat.
STYLE: a hand-painted game item illustration. Chunky, slightly exaggerated shapes, a clean dark outline, soft painted shading in two or three steps of tone, small painted highlights. It is a painting, not a photo, not pixel art, not flat vector art and not a 3D render.
SUBJECT: one object alone. No hands, no people, no mannequin, no scenery, no other objects.
VIEW: three-quarter view from slightly above, the object turned about 30 degrees so its long side runs from the bottom left to the top right. It fills about 80% of the picture and nothing is cut off.
WEAR: it has been used hard for a year after a disaster: scratches, dents, worn edges, a little rust or tape. Never brand new. No dripping blood, no gore.
COLOUR: muted and slightly warm (steel grey, worn brown, olive, faded navy) with one brighter colour that I will name.
LIGHT: soft light from the top left, a faint cool rim light on the right edge.
BACKGROUND: fully transparent. No floor, no cast shadow, no frame, no glow, no vignette, no text.
WORDS: no words, letters, logos or brand names anywhere unless I give the exact words.
SIZE: square, 1024 x 1024, PNG with a transparent background.
Reply "ready" and wait for my first item.
```

## 1.3 The trial of three
Each has: the file name, the prompt, and the description for the item's page (facts first, the joke last). The numbers on the page still come from the game; the description is the one line under them.

**1. Crowbar** · `crowbar.png` · uncommon weapon (blunt, attack 20)
```
ITEM: a crowbar. A heavy hexagonal steel bar about as long as a forearm and a half, a curved claw at the top with a split tip, a flat chisel end at the bottom. Most of it was painted red once: the paint is chipped down to bare grey steel along the edges and worn off completely where a hand grips it. A strip of grubby white tape is wound round the grip. A few small dry dark-red specks near the claw. The one brighter colour is the chipped red paint.
```
Description: *A steel pry bar. Hits hard, swings at a fair pace, and gets you through a locked door without a key. Opens doors and arguments.*

**2. Riot Vest** · `riot.png` · uncommon clothing (defence 7, Agility −1)
```
ITEM: a police riot vest, shown empty and upright as if on an invisible stand, slightly puffed so it keeps its shape. Thick black padded front and back panels joined by wide shoulder straps and side buckles, a high padded collar, hard dark-grey shoulder caps. Across the chest a pale rectangle where a patch has been ripped off, with loose threads round it, and no word on it. Scuffed, one strap mended with grey tape, a row of shallow tooth dents on one shoulder cap. The one brighter colour is a faded navy blue lining showing at the collar and arm holes.
```
Description: *Padded police armour for the chest and shoulders. Stops a lot of teeth and slows you down a little. Previously owned by the law.*

**3. Farmer Fresh Poster** · `poster.png` · story paper (Recall Notice 1, found on Warehouse District trips)
This one is different: it is a paper, so it is **upright (1024 × 1536)**, seen flat from the front, and it has words. Tell ChatGPT "this one breaks the style block: it is a flat paper with words". Check the words letter by letter.
```
ITEM: an old advertising poster, seen flat and straight from the front, upright, on a transparent background. The paper is creased in four from being folded, a corner is torn off, there is a tape mark at each top corner and a brown water stain along the bottom edge.
The poster itself is a cheerful 1950s American food advert, flat printed colours, cream and leaf green with a warm yellow sun. A round-faced smiling farmer in a straw hat and blue dungarees stands in a sunny field and holds up a tin of food beside his face. He winks. The tin has a cream and green label.
WORDS, exactly these and no others. In big friendly script across the top: "Forever Fresh". Under the farmer, in bold capitals: "IT'LL OUTLAST YOU." In very small print in the bottom right corner: "Contains Freshlock™."
No other words, no dates, no real brand names.
```
Description: *A Sunnyside Foods poster: Farmer Fresh, a tin and a wink. "Forever Fresh. It'll outlast you." The small print says "Contains Freshlock™". He has, so far, outlasted most of the valley.*

Notes on the poster: the words are the approved ones (`09-STORY.md`, 10.5, Recall Notice 1). It follows the clips' rule that hints stay small (`video/CLIPS-PHONE.md`, rule 1): a tin and a slogan, nothing about the dead. The farmer must look like the label and the billboard: once one poster is right, keep it as the reference picture for everything else with Farmer Fresh on it.

**What to check in the trial (owner):** on an item's page, does the painted picture sit well on the dark stage beside the 3D town? Too cartoony, too real, about right? If the answer is "about right", the twenty below use the same block unchanged.

## 1.4 The next twenty (pick)
Chosen as the items a player looks at most in the first weeks: the cheapest gear, which trips and zombies drop most and which every new person is handed (common and low uncommon: cost 1 to 6 in `ITEMS`, `src/game/03-stats-gear.js`), spread over the four slots so each Inventory filter gets pictures at once. Eight weapons, four clothes, four hats, four accessories.

Each prompt starts with `ITEM:` and goes after the style block. File name = the item's id.

### Weapons
**4. Lead Pipe** · `pipe.png` · common (blunt, attack 5)
```
ITEM: a length of old grey lead water pipe, about as long as a forearm, slightly bent, one end still wearing a brass threaded joint, the other end sawn off rough. Dull grey with white scale and a green stain near the joint. A rag is tied round one end as a grip. The one brighter colour is the brass joint.
```
Description: *A bit of pipe. Light, weak and always there when nothing else is. Plumbing, repurposed.*

**5. Kitchen Knife** · `knife.png` · common (blade, attack 1, very fast)
```
ITEM: a kitchen chef's knife with a broad steel blade and a black riveted handle. The blade is scratched, the tip is slightly chipped, the edge has been sharpened unevenly many times. A dark stain near the handle. The one brighter colour is a strip of yellow tape round the handle.
```
Description: *A chef's knife. Barely scratches them, but it is the fastest thing in the drawer. Still smells of onions.*

**6. Baseball Bat** · `bat.png` · common (blunt, attack 16)
```
ITEM: a wooden baseball bat, pale ash wood gone grey and dented along the barrel, a crack near the top bound with wire, the grip wrapped in worn black tape. A few small dry dark-red specks on the barrel. No words or logos on it. The one brighter colour is a faded red ring painted round the barrel.
```
Description: *A wooden bat. Good damage at an even pace, and no ammo to find. Batter up.*

**7. Golf Club** · `golf.png` · common (blunt, attack 7)
```
ITEM: a golf club, an iron, with a thin steel shaft bent slightly near the head, a scratched steel club head and a worn black rubber grip. The one brighter colour is a small pale-blue paint smear on the club head.
```
Description: *A seven iron. Quick and light, and bends a little more each night. Fore!*

**8. Hatchet** · `hatchet.png` · common (blade, attack 9)
```
ITEM: a small camping hatchet. A short curved wooden handle, darkened where it is held, and a small steel axe head with a nicked edge and rust on the cheek. A leather loop hangs from the end of the handle. The one brighter colour is orange paint on the lower half of the handle, mostly worn off.
```
Description: *A camp hatchet. Quicker than an axe and half the bite. Small axe, big plans.*

**9. Cleaver** · `cleaver.png` · common (blade, attack 5, very fast)
```
ITEM: a butcher's cleaver. A wide rectangular steel blade with a round hanging hole in the top corner and a thick wooden handle with three brass rivets. The blade is stained and scratched, the edge freshly ground bright. The one brighter colour is the brass of the rivets.
```
Description: *A butcher's cleaver. Light hits, very fast. The butcher's best friend.*

**10. Machete** · `machete.png` · uncommon (blade, attack 14, fast)
```
ITEM: a machete. A long broad blade widening towards a blunt tip, dull steel with a bright sharpened edge and patches of rust, and a black moulded grip with a cord lanyard. The one brighter colour is the olive-green cord.
```
Description: *A long farm blade. Fast, with fair damage, and it never runs out. Gardening, but angrier.*

**11. Pistol** · `pistol.png` · uncommon (gun, 12 rounds)
```
ITEM: a plain semi-automatic service pistol, seen from its left side in three-quarter view, an invented design with no maker's marks or lettering. Worn black steel with silver showing on the edges and corners, a chequered grip with a chip out of it. No hand, no bullets, no muzzle flash. The one brighter colour is a small strip of blue tape on the bottom of the magazine.
```
Description: *A 12-round handgun. Shoots from three tiles away and reloads quickly. Small, loud, hungry for ammo.*

### Clothing
**12. Work Jacket** · `jacket.png` · common (defence 2)
```
ITEM: a canvas work jacket, shown empty and upright as if on an invisible stand, slightly puffed so it keeps its shape. Tan canvas with a brown corduroy collar, four big front pockets, brass press studs, frayed cuffs, an elbow patched with a square of darker cloth. No name tag, no words. The one brighter colour is the brass of the studs.
```
Description: *A canvas work jacket. A little protection and no weight to speak of. Pockets for days.*

**13. Hoodie** · `hoodie.png` · common (defence 1, Endurance +1)
```
ITEM: a zip-up hooded sweatshirt, shown empty and upright as if on an invisible stand, hood up and slightly puffed. Faded grey cotton, the cuffs stretched, one drawstring missing, a small burn hole on one sleeve. No print, no words. The one brighter colour is a faded teal lining inside the hood.
```
Description: *A zip-up hoodie. Hardly any protection, but whoever wears it tires more slowly. Hood up, problems down.*

**14. Leather Jacket** · `leather.png` · common (defence 4)
```
ITEM: a brown leather jacket, shown empty and upright as if on an invisible stand, slightly puffed so it keeps its shape. Cracked, creased leather, a wide collar, a steel zip, knitted cuffs, a row of shallow tooth marks pressed into one forearm that did not go through. No patches, no words. The one brighter colour is a dark red quilted lining showing at the collar.
```
Description: *A leather jacket. Real protection with nothing taken off your speed. Cool, and a bit bite-proof.*

**15. Hockey Pads** · `hockey.png` · uncommon (defence 5, Agility −1)
```
ITEM: ice hockey shoulder and chest pads, shown empty and upright as if on an invisible stand. Hard white plastic shoulder caps and a segmented chest plate on padded cloth, laced at the front, elastic straps at the sides. Yellowed, scuffed, one cap cracked and held with tape. No team name, no numbers, no words. The one brighter colour is royal blue padding between the plates.
```
Description: *Hockey shoulder and chest pads. Solid protection, a little slower on your feet. Body-checks the dead.*

### Hats
**16. Bandana** · `bandana.png` · common (Charisma +1)
```
ITEM: a cotton bandana, shown tied as it would sit on a head (a rolled band with the knot and two tails at the back), empty, no head inside. Washed-out cloth with a simple pale paisley pattern, a frayed edge. The one brighter colour is the cloth itself: a faded red.
```
Description: *A tied cotton bandana. No protection at all, but people warm to whoever wears it. Instant charm, no washing required.*

**17. Beanie** · `beanie.png` · common (Endurance +1)
```
ITEM: a knitted wool beanie hat with a turned-up cuff, shown empty and slightly rounded as if on an invisible head. Chunky ribbed knit, bobbled with wear, one small darned hole. No badge, no words. The one brighter colour is the wool itself: a mustard yellow.
```
Description: *A wool hat. No protection; the wearer lasts a little longer. Warm head, warm heart.*

**18. Baseball Cap** · `cap.png` · common (Perception +1)
```
ITEM: a baseball cap, shown empty, seen from the front left in three-quarter view. A faded navy cotton cap with a curved peak, sweat-stained band, a frayed edge on the peak and a plain blank front panel with no logo and no words. The one brighter colour is a red button on the top.
```
Description: *A peaked cap. Keeps the sun out of your eyes, so you spot them sooner. Shade for the eyes, focus for the aim.*

**19. Hard Hat** · `hardhat.png` · common (defence 2)
```
ITEM: a builder's hard hat, shown empty, seen from the front left in three-quarter view. A moulded plastic safety helmet with a short peak and a ridge along the top, scratched and scuffed, a dent on one side, a strip of silver reflective tape round it. No stickers, no words. The one brighter colour is the helmet itself: safety yellow.
```
Description: *A builder's helmet. A little protection for the one part you can't replace. Safety first. Zombies second.*

### Accessories
**20. Lifting Gloves** · `gloves.png` · common (Strength +2)
```
ITEM: a pair of fingerless weight-lifting gloves, laid one overlapping the other, empty. Black leather palms worn grey and shiny, mesh backs, wide wrist straps. No logos, no words. The one brighter colour is the red wrist straps.
```
Description: *Fingerless gym gloves. Two points of Strength for whoever wears them. Grip it and rip it.*

**21. Back Brace** · `belt.png` · common (Endurance +2)
```
ITEM: a wide elasticated back support belt as worn by warehouse workers, shown curved round as if on an invisible waist, empty, with two shoulder braces hanging loose. Black elastic and a broad fastening panel, fraying at the edges. No labels, no words. The one brighter colour is the orange stitching.
```
Description: *A warehouse back support. Two points of Endurance. Lift with your legs anyway.*

**22. Running Shoes** · `shoes.png` · common (Agility +2)
```
ITEM: a pair of running shoes, one in front of the other, empty. Mesh trainers, muddy, the soles worn smooth at the heel, one lace replaced with a piece of string. No logos, no stripes of any real brand, no words. The one brighter colour is the shoes themselves: a dirty lime green.
```
Description: *A pair of trainers. Two points of Agility. Not running away. Running towards safety.*

**23. Lucky Charm** · `charm.png` · common (Charisma +2)
```
ITEM: a lucky charm on a short loop of knotted cord: a small tarnished brass horseshoe with a tiny four-leaf clover charm hanging beside it. Worn smooth from being rubbed. No words. The one brighter colour is the green enamel of the clover.
```
Description: *A brass horseshoe and a clover on a cord. Two points of Charisma. Luck you can wear.*

## 1.5 After the twenty
The other 60 or so items use the same block; the Art chat writes each `ITEM:` line when the trial is approved. Order: the rest of the common gear, then uncommon, rare and epic, then the job outfits. Story papers (the other eleven Recall Notices) are not item pictures: they are drawn by the game as scanned pages (3D.427, `assets/story/papers.json`), and only the Poster, which is a picture, is made here.

**For the UI chat when the files arrive:** add each to `ITEM_ART` (`crowbar: 'crowbar.webp'`, and so on); the item's description under the numbers is today `IQUIP` (the joke alone, `src/game/03-stats-gear.js`). The descriptions above put the facts in front of that joke, as the owner asked. The Farmer Fresh Poster is a paper, not an `ITEMS` entry: its picture belongs on the paper's page in Files (Recall Notice 1), upright.

---

# Part 2 · The phone's pictures (W283, part 6)

## 2.1 What the phone shows today, and what stands in
| Where on the phone | In the game today | What stands in |
|---|---|---|
| **Found phones' lock screens** (Files → Phones, "Who it was"; 3D.428, live) | 16 kinds | An emoji on a glow of one colour, under the crack, the date and the last text (`PHONE_KIND` in `src/game/15-save.js`). No photo. |
| **Photos the four send in threads** | One: the group photo at "You made it" (3D.407) | A small drawn picture (four figures at dawn, `MADE_PHOTO`). The other photos in the approved texts are not in the game yet; the Story build chat is putting era 1's scenes in tonight with stand-ins. |
| **The live call** (3D.429, the UI chat's unpushed branch; not live) | V4, Sunnyside from the road | "A drawn stand-in until the clip is remade" (`18-PHONE-LOOK.md`). This session could not see that branch, so the stand-in itself is not described here. |
| The opening's lock screens and wallpaper | Done (3D.403, 3D.408: your own town) | Nothing stands in. Not in this list. |
| Papers | Done as scanned pages (3D.427) | Nothing stands in. Not in this list. |

Counts: **32 lock-screen and found-thing photos** (16 in the game now, 10 for kinds the Features chat is adding, 6 for the kinds with no phone), **13 photos sent in threads**, **5 stills for the two calls**. 50 pictures in all.

## 2.2 The look (pick)

> **Changed 9 Dec (owner, 10:17):** the first trial (L1, L4, T2) came out "too 3D". The owner: "They should be match the thick line style of the game. Not the 3D look. Maybe match the pictures style of the poster, just not 1950s." **Locked 9 Dec, 10:29: the Taste Team picture (L4, `docs/ref/style_flat_tasteteam.png`) is the reference for the look of the game's pictures and video** (`02-DECISIONS.md`). The phone pictures are now **flat illustrations**: thick clean outlines, flat colour with at most one shadow tone, a light print grain, present-day. The style block below is updated; where the bullets under it say "stylised, painted", read "flat, thick-lined". Also decided the same morning: the **items** keep the painted style of 1.2, and the **poster style** (1950s print) is for everything Sunnyside made: labels, Farmer Fresh, the billboard, posters, signs.
`video/CLIPS-PHONE.md` (approved 8 Dec) sets two kinds of footage: Sunnyside's own films in the 1950s cartoon, and **what people film with their phones: the world as it is today**. Photos follow the second kind.

- **A phone snapshot, not an illustration:** slightly off-level, a little soft, ordinary indoor light or flash, sometimes a thumb at the edge. Drawn in the game's own world (a stylised, slightly chunky, painted look, like a still from the game's 3D town seen close up), **not** the 1950s cartoon and **not** a real photograph of real people.
- **Before the fall** (every found phone's lock screen was taken a year ago or more): ordinary, warm, alive. No dead, no blood, no ruin. That is what makes them sad.
- **After the fall** (what the four send now): today's valley. Overgrown, dusty, poor light, often dusk. The dead, where they appear, look like the game's own zombie models: grey-green rotting skin, torn clothes, blood round the mouth and hands. Never cartoon zombies, never a joke in the picture; the joke is in the text under it.
- **Hints stay small** (rule 1 of `video/CLIPS-PHONE.md`): a tin may be in a picture; no picture shows what makes the dead rise or what cures it.
- **Faces:** people in lock-screen photos are strangers; keep faces small, turned or cropped. The four founders must match their game models: until the Art chat supplies a reference picture of each, photos avoid showing the four (they are the ones holding the phone).
- **Words:** only the exact words listed. Everything else on signs, lists and labels is left blank or too small to read.
- **Sizes:** lock screens **upright, 1024 × 1536**; the subject sits in the **middle third** (the clock covers the top third, the last-text card the bottom third, and a dark tint and a crack lie over everything, so keep it simple and bright in the middle). Thread photos and call stills **1536 × 1024 lying down** unless marked upright. Saved by the Art chat as webp, about 480 px wide for threads and 540 px for lock screens, under about 60 KB each (50 pictures ≈ 3 MB).
- **File names:** `assets/phone/lock/<kind>.webp`, `assets/phone/photo/<name>.webp`, `assets/phone/call/<name>.webp` (pick; the folder does not exist yet, the UI chat makes it when the first pictures arrive).

**The style block to paste first (phone pictures):**

```
I am making the photos that appear on phones inside a mobile survival game. Keep this style for every picture in this chat.
STYLE: each picture is a snapshot somebody took on their phone, drawn as a flat illustration, like a printed poster or a modern graphic-novel panel. Thick, clean dark outlines on everything. Flat areas of colour with at most one flat shadow tone, no soft 3D shading, no depth-of-field blur, no glossy highlights. Simple, chunky shapes. A light printed paper grain over the colours. Warm, slightly muted colours. Present-day small-town America: not 1950s, no retro advert styling, no halftone sunbursts. Not 3D, not a photo, not painterly, not pixel art.
CAMERA: a casual phone photo. Slightly off-level, a little soft, ordinary room light, daylight or phone flash. Nothing posed like an advert.
PEOPLE: strangers, invented. Keep faces small, turned away or cropped. No real people, no celebrities.
WORDS: no readable words, logos or brand names anywhere unless I give the exact words. Other signs and labels are blank or too small to read.
I will tell you for each picture: BEFORE (taken before a disaster: ordinary, warm, alive, nothing wrong in it) or AFTER (a year after: overgrown, dusty, poor light, quiet and uneasy).
LOCK SCREEN pictures are upright, 1024 x 1536, with the subject in the middle third and plain, calm areas in the top third and the bottom third.
PHOTO pictures are 1536 x 1024 lying down.
Reply "ready" and wait for my first picture.
```

## 2.3 Found phones' lock screens
All **BEFORE**, upright. The last text is shown by the game over the picture; it is given here so the picture and the text make the small sad joke together. Words from `22-STORY-TEXTS.md` ("Found phones"), unchanged.

### In the game today (16)
| # | Kind · file | Stands in today | Last text | Prompt (after "LOCK SCREEN, BEFORE:") |
|---|---|---|---|---|
| L1 | Walker · `walker` | 🧊 on grey | "beans beans beans. did we get milk" | A white fridge door in a family kitchen, seen straight on. A hand-written shopping list held by a round magnet, a child's crayon drawing beside it, a takeaway menu. The list's writing is too small to read. Warm evening light. |
| L2 | Runner · `runner` | ⌚ on teal | "one more lap" | A wrist held up in front of a park path at sunrise, a sports watch on it. On the watch face, exactly: "10.00 km". Blurred trees and an empty path behind. |
| L3 | Crawler · `crawler` | 🚗 on navy | "not moving at all. stay home" | Taken through a car windscreen at night: a highway jammed with cars, three lanes of red tail lights as far as the hills, a hand on the steering wheel at the bottom edge. Light rain on the glass. Nothing else wrong. |
| L4 | Bloated | 🥫 on brown | "stew again" | A works canteen group photo: nine cheerful, well-fed factory workers in cream aprons and green caps crowd together, arms round shoulders, each holding up a spoon. A long table with bowls behind them. A banner above with exactly: "TASTE TEAM". File `bloated`. |
| L5 | Spitter · `spitter` | 🥤 on olive | "never swallow" | A stainless steel counter in a white tasting room: a neat row of ten small white paper cups, each a third full of brown stew, a steel spit bucket at the end of the row, a clipboard with a blank score sheet. |
| L6 | Thrower · `thrower` | ⚾ on green | "pitching tonight" | A small-town amateur baseball team photo on a dusty field at dusk: two rows of players in cream shirts with green caps, the pitcher in the middle holding a ball up, a wooden fence behind. Faces small. On a hand-painted board at their feet, exactly: "SUNNYSIDE CANNERS". |
| L7 | Brute · `brute` | 📦 on dun | "double shift double rations" | A foundry loading bay seen from inside: a huge roller door open on a yard, pallets of steel bars, a forklift, sparks glowing deep in the dark behind. One very big worker seen from behind, hands on hips. |
| L8 | Screamer · `screamer` | 🎙️ on slate | "one more take of the jingle" | A small recording booth seen through the control room glass: a microphone with a round pop shield, headphones hung on a music stand, foam on the walls, a red light above the door, switched on. Nobody in the booth. |
| L9 | Riot Zombie · `riot` | 🛡️ on navy | "crowd control. why are they so slow" | A clear plastic police riot shield leaning against a locker room bench, a helmet with a visor on the bench beside it, a row of grey lockers behind. On the shield, exactly: "POLICE". |
| L10 | Burnt · `burnt` | 🏭 on rust | "fire's out. don't think it's out" | A factory gate on a bright day: a tall cream sign on two posts with a green border, behind it silver tanks and pipework and one thin chimney. A fire engine parked small by the gate. On the sign, exactly: "FRESHLOCK WORKS". |
| L11 | The Alpha · `alpha` | 🏆 on gold | "everyone follow me" | A wooden wall plaque with a brass plate, hung on an office wall beside a pot plant, photographed a little too close with flash glare on the brass. On the plate, exactly: "MANAGER OF THE MONTH". |
| L12 | Souphead (sporehead) · `sporehead` | 🎩 on purple | "the hat won't come off" | A cramped staff changing room in a supermarket: a big round mushroom-shaped mascot head sitting on a bench, as large as an armchair, the rest of the padded costume on a hanger, a mirror with bulbs, a half-eaten sandwich. Nobody in the picture. |
| L13 | Fizzbomb (rotbomb) · `rotbomb` | 🎈 on pink | "who wants a balloon 🎈" | A child's birthday party in a back garden: a table with a cake and paper cups, bunting, a big bunch of bright balloons held by a party clown seen from behind, children's hands reaching up. Sunny. |
| L14 | Bloater Queen (bloater) · `bloater` | 🥄 on gold | "approved. approved. approved." | A single gold tasting spoon lying on a folded white napkin on a dark polished boardroom table, a row of small covered dishes out of focus behind it. Rich, quiet, very tidy. |
| L15 | The Butcher · `butcher` | 🍲 on dark red | "old recipe. back by demand" | A food factory line: a long steel conveyor of open tins passing under a row of nozzles filling them with brown stew, steam, a worker in a white coat and hairnet seen from behind. On a hanging sign over the line, exactly: "LINE 4 · BEEF STEW". |
| L16 | Gatling Boss · `gatling` | 🎖️ on olive | "never standing down" | Five soldiers in olive uniforms posing round a heavy machine gun on a tripod behind sandbags at a road checkpoint, one very large man in the middle with his arms folded. Daylight, a little stiff, like a unit photo. Faces small under helmets. |

### For the kinds being added (10)
The Features chat is building these kinds; each needs its phone when it arrives (`PHONE_KIND` gets a row per kind).
| # | Kind · file | Last text | Prompt (after "LOCK SCREEN, BEFORE:") |
|---|---|---|---|
| L17 | Leaper · `leaper` | "personal best!!" | A school athletics track on a sunny day: a low three-step winners' podium on the grass, a gold medal on a ribbon held up close to the camera in one hand, a row of hurdles behind. |
| L18 | Listener · `listener` | "is moth still on?" | A small old pocket radio with its aerial up, standing on a bedside table beside a lamp and a glass of water, at night, the dial softly lit. |
| L19 | Digger · `digger` | "same name on the sheet twice??" | An iron cemetery gate standing half open on a gravel path, neat headstones and a yew tree beyond, a wheelbarrow with a spade in it just inside. Overcast morning. Calm. |
| L20 | Lineman · `lineman` | "cutting the power for repairs. back soon" | A wooden power pole against an orange sunset, seen from below, cables running off both ways, a climbing belt and a hard hat hooked on the lowest step. |
| L21 | Nurse · `nurse` | "mrs h is up again. she died tuesday" | A rest-home lounge in the afternoon: a half circle of high-backed armchairs, old people seen from behind watching a television, a tray on every lap, on each tray a bowl and an opened tin with a cream and green label. Soft, warm, tidy. |
| L22 | Bile Spewer · `bilespewer` | "smells like it's in my lungs" | The inside of a giant empty steel vat in a food factory, seen from the hatch at the top looking down: a ladder, a long-handled scrubbing brush, a bucket, and a tiny worker in a white suit waving up from the bottom. |
| L23 | Hazmat · `hazmat` | "missed a spot" | A clipboard held in a yellow rubber glove in front of a white tiled corridor. On the sheet, exactly: "CLEAN-UP CHECKLIST", with a column of boxes under it, all ticked but the last one. The other writing is too small to read. |
| L24 | Delivery Driver · `driver` | "route 9 done. see you tomorrow" | Taken inside a delivery lorry's cab at the end of a day: two drivers in cream and green jackets and green caps squeezed together on the bench seat, grinning, one holding the phone at arm's length, paper cups on the dashboard, a depot yard through the windscreen. Faces part hidden by the cap peaks. *(One of the two is Marcus: remake this one with Marcus's reference picture when the Art chat has it.)* |
| L25 | Soldier · `soldier` | "one meal any war lol" | A mess tent: long trestle tables, soldiers eating from open ration packs, one holding his pack up to the camera with a thumbs up, his face behind it. Olive canvas, daylight through the tent door. |
| L26 | Soldier (medic) · `soldier_medic` | "patching them up. they keep getting up" | An army medic's field kit unrolled on the bonnet of a jeep: rows of bandages, scissors, small bottles, gloves, all very tidy. A red cross on the bag's flap. |

### Kinds with no phone: the thing they drop, photographed by whoever found it (6)
All **AFTER**, **PHOTO** size (lying down): a hand holding the thing, or the thing on the ground where it fell.
| # | Kind · file | Prompt (after "PHOTO, AFTER:") |
|---|---|---|
| L27 | Stalker · `band_stalker` | A dirty white plastic hospital wristband lying in an open palm, cut through. Printed on it, exactly: "SUBJECT 1 · DO NOT FEED". Dusk, grass behind. |
| L28 | Mutant · `band_mutant` | The same kind of wristband, stretched and split, lying on cracked concrete beside a boot. Printed on it, exactly: "SUBJECT 2". |
| L29 | Lasher · `band_lasher` | A wristband and a folded, stained sheet of paper held together in one hand. On the wristband, exactly: "TRIAL U". The paper's writing is too small to read; a signature at the bottom. |
| L30 | Splitter · `band_splitter` | Two identical white wristbands laid side by side on a tailgate, one with a green stripe and one with a blue stripe, no words on either. |
| L31 | Infected Dog · `collar` | A worn leather dog collar held up by one finger, the ring where a name tag should hang empty. Overgrown verge behind, out of focus. |
| L32 | Stag · `antler` | A shed deer antler lying in long grass with a round tin lid jammed over one point, the lid rusty, a scrap of cream and green label still stuck to it. |

## 2.4 Photos the four send (and others) in threads
From the approved words (`22-STORY-TEXTS.md`), in story order. **PHOTO** size unless marked. None is in the game yet except T0.
| # | Scene · who sends it | The text with it | File | Prompt (after "PHOTO, AFTER:" unless marked) |
|---|---|---|---|---|
| T0 | "You made it", the first 06:00 (in the game: a drawn stand-in) | (the scene's own words) | `made_it` | Four tired people seen from behind, sitting in a row on a low wall of planks and scrap at dawn, looking out at an orange sunrise over a valley, a watchtower and a few rooftops to one side, mugs in their hands. No faces. Hopeful. |
| T1 | They don't rot · Lena | "burn pile's ready" | `burn_pile` | A stacked pile of bodies of the dead at the edge of a field outside a scrap wall, grey-green skin, torn clothes, ready to burn, a fuel can and a rake beside it. Flat daylight. They look a week dead, not a year: not rotted, no flies. Grim and plain, not gory close-up. |
| T2 | Marcus's truck · Marcus | "Went back to that truck." | `logbook` | A driver's logbook open on a lorry's steering wheel, pages of ruled columns in neat handwriting too small to read. On the cover flap, in block capitals, exactly: "ROUTE 9 · DRIVER: M. REYES". A cracked windscreen and weeds beyond. |
| T3 | Your first trip · Lena | "house on mill road. nobody home. there's a list" | `fridge_list` | A fridge door in an abandoned kitchen, dusty, a dead plant on the sill: a hand-written shopping list still under a round magnet, a child's faded crayon drawing beside it. On the list, exactly three lines: "beans", "beans", "milk?". *(The same fridge as the Walker's lock screen, L1, a year on.)* |
| T4 | Greenwater's graveyard · Lena | "greenwater's chapel. look" | `churchyard` | A small white wooden chapel and its churchyard on a green hillside, well kept: mown grass, three fresh graves with new wooden crosses and jars of fresh flowers, older headstones standing straight and undisturbed. Soft daylight. Peaceful. |
| T5 | Bob · Lena | "big guy from last night had a name tag. TASTE TEAM, 10 YEARS. what's a taste team" | `name_tag` | A plastic name badge with a pin, grubby and blood-smeared, lying in an open gloved palm. On the badge, exactly: "BOB" in big letters and under it "TASTE TEAM · 10 YEARS". A cream background on the badge with a green border. |
| T6 | Banner 1 · Major Okafor | "Fill it in by Friday. Every settlement gets one." | `form` | An official printed form on a clipboard held against a sandbag wall, an army stamp in the corner. Two lines on it are large enough to read, exactly: "Bites: __" and "Tins per person, per week: __". The rest is small grey print. |
| T7 | The Foundry · Ben | "Marcus. Look at the date." | `tin_date` | The bottom of a food tin held up close in a dirty hand, bright new metal. Stamped on it, exactly: "PACKED: 12 days ago". A crate of the same tins, cream and green labels, out of focus behind. |
| T8 | The Foundry · Ben | "There's a line running out back. I can hear it." | `drum` | A blue steel drum standing in the shadow of a brick factory yard, a hose clamped to its lid. Stencilled on its side, exactly: "FRESHLOCK CONCENTRATE · SUNNYSIDE". Taken from behind a wall, half the frame blocked by brick, as if in secret. |
| T9 | The contract · Lena | "army supply truck in the ditch at the checkpoint. same farmer on the pack as on our tins" | `ration_pack` | An olive army ration pack held in one hand, a ditch and an army truck on its side behind. On the pack a small round picture of a smiling farmer in a straw hat. Printed on the pack, exactly: "RATION PACK FOREVER". |
| T10 | Rook rides off · Rook | (no words) | `refund` | A huge heap of unopened food tins dumped against a tall gate made of shipping containers, at dawn. Across the heap, sprayed in dripping red paint, exactly one word: "REFUND". Motorbike tracks in the dust. |
| T11 | K4, the river · Ben | "That's the last barrel. It's all in the river." | `weir` | A stone weir on a wide river at dusk: four iron-bound wooden barrels lying tipped on the bank, cloudy pale brine spreading in the dark water below, a farm truck parked above. No people, no dead. |
| T12 | Cage 1 (raid) · Lena | "so this is where that thing came from" | `cage_sign` | Inside a white field-lab tent, a steel cage with its door torn off its hinges, straw and a food bowl inside. A laminated sign wired to the bars, exactly: "SUBJECT 1 · DO NOT FEED". Flash photo, hard shadows. |
| T13 | If Rook died · found on him (upright, **LOCK SCREEN, BEFORE**) | Lena: "I'm going to bury him. I'll be a week." | `lock/rook` | An old, faded snapshot of two children, a boy of about ten and a smaller girl of about seven, sitting on the bonnet of a rusty car by a roadside, sharing a bag of crisps, squinting into the sun, both grinning. Scruffy clothes. Late 1990s feel. |

The contract Lena photographs and sends to every faction (The contract; Okafor's "Read 23:14") is the scanned paper the game already draws (Recall Notice 6): no new picture.

## 2.5 The live calls
- **V4, Sunnyside from the road** (level 16, a call from Marcus). The approved words make it "a far call: still pictures, his words under them", and `video/CLIPS-PHONE.md` (approved) adds the queue at the hatch. So the stand-in for V4 can simply become **these stills**, until or instead of a moving clip. Upright (1024 × 1536: a call fills the phone), **AFTER**, each taken through a truck's dirty windscreen with the dashboard at the bottom edge.

| # | File | Prompt (after "CALL STILL, upright, AFTER, through a truck windscreen:") |
|---|---|---|
| C1 | `call/v4_wall` | A long straight road ending at a wall of stacked shipping containers three high, razor wire on top, a steel gate in the middle, factory chimneys smoking behind it. Grey afternoon. |
| C2 | `call/v4_billboard` | Closer: beside the gate a giant billboard, sun-bleached, of a smiling farmer in a straw hat holding up a tin, cheerful 1950s advert style, flat printed colours. Under him on the billboard, exactly: "Forever Fresh". A loudspeaker on a pole beside it. |
| C3 | `call/v4_queue` | Closer again: a hatch in the container wall with a queue of families waiting at it, parents and children, thin, quiet, orderly; a hand reaches out of the hatch giving a tin to a child at the front. Seen from far enough that faces are small. |

- **V20, the hills turn** (a call from Lena, then the alert for The Loudest Night). A moving clip is the point (they all turn at once). Until it is made, two stills, upright, **AFTER**, from the top of a radio tower at night.

| # | File | Prompt (after "CALL STILL, upright, AFTER, looking down from a radio tower at night:") |
|---|---|---|
| C4 | `call/v20_hills` | Moonlit hills round a small walled town far below, the slopes dotted with hundreds of tiny dark standing figures, scattered, facing every which way. The tower's steel frame at the edge of the picture, a red warning light glowing on it. |
| C5 | `call/v20_turn` | The same view a moment later: every one of the tiny figures now faces the camera, pale faces turned up toward the red light, the nearest starting to walk. The red light brighter. |

- **The Channel 6 studio and Fort Harlan** (28 Dec; owner: "some of these things you create like fort harlan seems to have only rough art. Those will be polished correct?"). **Made 28 Dec and in the game** (`assets/phone/call/c6_studio.webp`, `c6_hal.webp`, `fh_chapel.webp`; larger PNGs in the project's files, pictures/story-calls-dec28). Before that both calls and Hal's card showed a drawn stand-in (`C6_STUDIO`, `C6_HAL` in `src/game/21c-channel6.js`, `FH_CHAPEL` in `21d-fort-harlan.js`). They must be replaced by made pictures before the build goes live. To wire one in: `LIVE_CALLS.ch6.still = [[0, 'c6_studio']]`, `LIVE_CALLS.harlan.still = [[0, 'fh_chapel']]`; Hal's picture goes in `EXP_ENC.hal.text`.

| # | File | Prompt |
|---|---|---|
| C6 | `call/c6_studio` | CALL STILL, upright, AFTER, held phone in a dark room: a small local TV news studio lit by one bare hanging bulb. An empty news desk, two old studio cameras on tripods with their red tally lights still on. On the wall, ninety-six chalk tally marks in rows. Dust, stacked pallets of tins at the edge. Nobody in the picture. |
| C7 | `call/c6_hal` (square, for a trip card) | AFTER: a dead TV newsreader in his sixties, grey suit and a red tie still neatly knotted, standing in a studio doorway with a torch in his hand, the bulb behind him. Seen from the chest up, not gory. |
| C8 | `call/fh_chapel` | CALL STILL, upright, AFTER, held phone by torchlight: inside a small army base chapel, seven plain coffins in a row on the floor, each strapped shut with belts of rifle ammunition. Six are scuffed and dented from inside; the seventh is still and clean. A plain cross window above. Nobody in the picture. |

## 2.6 Order to make them (pick)
1. A trial of three, to settle the look before the rest: **L1** (the fridge, no words to speak of), **L4** (the Taste Team: people and a banner) and **T2** (the logbook: exact words). Shown on a found phone and in a thread by the UI chat.
2. The other fifteen lock screens that are in the game today (L2 to L16), since their stand-ins are live now.
3. Era 1's thread photos, in the order the Story build chat is building the scenes: T1, T2, T3, T4, T5, T6, T7, T8.
4. The rest as their scenes and kinds are built.

## 2.7 What this page does not cover
- **Flash drives** with their hand-written labels, and the papers as pages: the game draws both itself today (More → Files; the papers since 3D.427). If the owner wants photographed drives later, they follow 2.2.
- **The four founders in photos** (L24 with Marcus; any later selfie): they wait for a reference picture of each founder made from the game's model, so ChatGPT can keep the face. The Art chat makes those four reference pictures when the trial is approved.
- **Moth**: no picture of him anywhere (the radio is words only; his face is kept for level 25). V15 is dropped (8 Dec).
