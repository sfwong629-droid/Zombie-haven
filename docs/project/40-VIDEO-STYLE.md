# Zombie Haven: the video style, locked

The look of every story clip people filmed (V8 and the others in `video/CLIPS-PHONE.md` that are "made new"), and how each clip is made so the style stays the same. Locked by the owner, 10 Dec, 23:22: **"can you please find a way to lock down the style to be consistent. save the style somehow in our documents for future reference"** (W306).

Pictures for the phone (found phones, thread photos, call stills) and item pictures keep their own look (`02-DECISIONS.md`, Art and assets, 9 Dec; `39-ITEM-ART.md`). This page is only for the clips.

## 1. The style in one line
A detailed 2D animated horror look: hand-drawn, clean dark ink outlines, flat colour with one simple shadow tone, expressive faces, full hands with fingers, dark grim night atmosphere with harsh light and long shadows, gore shown plainly. Not 3D, not CGI, not painterly, not 1950s.

## 2. The reference pictures (attach these, never describe them in words alone)
- **The style reference:** the bite picture redrawn in ChatGPT to match the cast sheets (owner, 10 Dec, 23:27: "maybe redo the bite image to match these three new one"; 23:35: "looks good"), `docs/ref/video/style_bite_v2.png` (941 × 1672; from ChatGPT, chat "Create Hal Character Sheet"). It is the **only** style picture attached when making a clip's picture. No other style picture goes in. The first bite picture, made in Kling (`docs/ref/video/style_bite.png`; owner, 22:08: "the second is a little better"), is kept only as history; its clip (22:27: "That clip is really dark but i like it") is a test and is made again from the new picture.
- **The cast** (character sheets, each approved by the owner; files in `docs/ref/video/cast/`, 941 × 1672, from ChatGPT, chat "Create Hal Character Sheet"; the owner's copies are in `Zombie Haven\Kling`):
  - **The Walker** (the zombie in the bite picture): grey-green skin, messy grey hair, blank white eyes, broken teeth, torn blue shirt, blue trousers, brown boots, bloody hands with long nails. Drawn from the game's Walker model, for look and size only.
  - **The bitten woman** (the bite picture): blonde hair in a bun, mustard yellow T-shirt, jeans, brown boots.
  - **Hal**, the Channel 6 anchor (owner, 23:15: "the first one is ok. Its only a little more details which is needed"): living man about 50, short brown hair grey at the sides, light stubble, a few face lines, dark grey suit, white shirt, dark red tie pulled loose, pale and sweating, papers in both hands. `cast/hal.png`.
  - **The night nurse** (owner, 23:19: "yes looks good"): living woman about 30, warm brown skin, dark curly hair tied back, blue scrubs, white sneakers, a blank ID badge, a small watch pinned to her top; terrified, both hands over her mouth. `cast/nurse.png`.
  - **The father and his daughter** (owner, 23:22: "yes"): living man about 35, short black hair, stubble, dark green zip-up jacket, grey T-shirt, jeans, brown work boots, running and shouting; the girl about 5, brown pigtails, red pyjamas with white stars, one pink sock and one bare foot, a worn teddy bear, clinging to his neck, crying. `cast/father_daughter.png`.
- **The level of detail** is Hal's first version: a little more than the woman in the bite picture (light stubble, a few lines), never more.

## 3. How a clip is made (the steps, in order)
1. **Cast first.** Any new person gets a character sheet in ChatGPT (alone, full body, plain dark grey background, 9:16), with the style reference attached. The owner approves it before any scene uses that person.
2. **The scene's start picture in ChatGPT**, with the style reference and the sheets of everyone in it attached. Pictures in ChatGPT cost no Kling credits, so they are redone until right.
3. **Claude checks the picture** against section 4 before showing it; the owner approves it.
4. **Kling makes the clip** from the approved picture only: Video Generation → Kling 4.0 → Keyframes, the picture as First frame, 720p, 5 s, ratio Adaptive, 1 clip (**50 credits**, 10 Dec). The motion prompt says to keep the exact 2D style of the picture, "no 3D", and asks for no dialogue, no words, no text.
5. **Finishing:** Kling's own sound is removed (no generated voices); the clip is shrunk for phones and kept on `video-raw`; it goes in the game only after the owner's yes.

Kling's own picture making (Kling Image O1, 2 credits for two) is used only if ChatGPT's daily picture limit has run out, and with the same references and checks.

## 4. The check on every prompt and picture (before sending, and again before showing)
- **Style:** "match the attached style picture exactly: the same 2D look, outlines, flat colour with one shadow tone, the same level of detail as Hal's first version"; "not 3D, no CGI".
- **Alive or dead, said for every person:** a living person is "NOT a zombie: normal human skin (say the colour), normal human eyes with dark pupils, no wounds, nothing green or grey on the skin". A zombie is described as the Walker. Never leave it to Kling or ChatGPT to guess (the nurse with human hands and a zombie face, 10 Dec).
- **Nothing copied by mistake:** "do not copy the people in the style picture" unless the shot is meant to show them (Kling put the bite couple into the highway shot, 10 Dec).
- **No 3D pictures attached**, not even for the layout (they pulled the look to 3D, 10 Dec).
- **Frame and words:** vertical 9:16; "no text, no words, no logo" (a channel's small "6" only where the shot needs it).
- **Where the camera stands:** someone filming on a phone stands where a real person could be and would dare to be: behind a door, at a window across the street, in a stuck car; never right beside the dead or inside the action (owner, 11 Dec, 11:16: "it looks like the person is filiming right next to the zombie body bag, same with the bite and the other one"). Say in the prompt who is filming and from where. A closer view is a second picture as the phone zooms in, not the filmer walking up.
- **Looking at the result:** faces and hands read at phone size; who is alive and who is dead is clear at a glance; the detail matches the cast sheets; nothing from another shot has crept in.

## 5. The shots of V8 (Channel 6, Day One), first clip made this way
1. Hal at the news desk (cast: Hal). Start picture: **approved** (the simpler monitor, 10 Dec).
2. The hospital corridor: a body bag on a trolley moving, the nurse frozen at the far end (cast: the nurse). Start picture: **approved** (walls with some detail, owner: "maybe not plain wall, at least add some detail").
3. The street bite (cast: the Walker, the woman). Start picture: **approved** (the new style reference, 23:35). Kling clip from it rejected (11 Dec: "the zombie is like kissing the woman"); **made as a layered motion comic with a second picture of the bite, approved 11 Dec, 09:54** (`video-raw`, `video/motion/V8_3_bite_layers.mp4`).
4. The highway: stuck cars, people running, zombies between the cars (cast: the father and daughter, a running woman, Walkers). Start picture: **approved** (no camera overlay).

## 6. Motion comic (decided 11 Dec, W306)

The story clips are **layered motion comics**, not Kling clips (owner, 11 Dec: "this is the right direction"; shot 3 approved 09:54, "ok thats better"). For each shot: as many approved ChatGPT pictures of the same shot as it needs (owner, 11 Dec, 10:05: "2 is not the limit. You can do multiple picture and stack them"), each a later moment, such as the bite itself, cut together hard; made from the approved picture as the base, in a fresh ChatGPT chat if an old one has too much gore in it (ChatGPT refused Hal's in the bite chat); Claude cuts the moving parts into layers (heads, hands, arms) and fills the plate behind them; each layer turns from its own joint (neck, wrist, elbow). A hand that holds something moves with it as one piece, and an arm bends smoothly to the elbow; never cut a limb into two layers that meet at a joint (it looks broken or doubled). Movement is slow: about one pull a second, not two (owner: "a little too rapid"). On top: a slow push-in with depth, a little handheld shake, light flicker, a hard cut with a jolt and a short red flash on the key moment. Made in code (`video-raw`, `video/motion/`); no Kling credits.

## 7. Every clip shows where it was filmed from (decided 11 Dec, W306)

Owner, 11 Dec, 11:09: **"there shot need to match where it is suppose to shot from. If its shotting from someone's phone maybe show the phone UI. Review that for all the created clip and future clips"**. So every clip, and every shot inside a clip, is framed as the thing it really is: a TV broadcast has the channel's graphics, a phone video has the phone camera's screen, a video call has the call's screen, a file from a drive plays in the phone's video player. The framing is drawn by Claude in code over the finished shot (`video-raw`, `video/motion/broadcast.py`), never asked of ChatGPT or Kling (rule: no text in their pictures). Captions sit clear of the framing.

**The framings:**
- **TV, studio:** LIVE pill, the 6 bug, a lower third (BREAKING NEWS and one line), the news ticker.
- **TV, a viewer's video:** the phone camera's screen as it was recorded (REC timer, frame corners, a low battery), a yellow VIEWER VIDEO tag, plus the channel's bug, lower third and ticker on top.
- **TV, live from the road:** LIVE, the place and time, lower third, ticker.
- **A phone video** (in a thread, or a phone's camera roll): the phone's video player: who sent it or the date it was filmed, a scrubber, the length.
- **A live video call:** the call's screen: the caller's name, LIVE and the call time, mute and end buttons, a small picture of you.
- **A file from a flash drive:** the phone's player with the file name (ch6_day9.mov) and a scrubber; inside it the film's own look (Sunnyside's 1950s film with grain; Helix's lab camera with CAM 2, the date and REC).
- **A Memory:** the phone's Memories look: a title and date over the first picture, soft slow movement, no player controls.
- **A found phone's last video:** the found phone's cracked screen around its player.

**Every clip, where it comes from and its framing** (from `video/CLIPS-PHONE.md`):
| Clip | Where it comes from | Framing |
|---|---|---|
| V1 an ordinary advert | a TV advert, a notification a year ago | TV advert: full frame, a small "Ad" tag, the end card |
| V8 Channel 6, Day One | Channel 6's broadcast | Hal: TV studio; the hospital and the street: viewer videos; the highway: live from the road |
| V10, V9, V2, V11 | Sunnyside's and Command's films on flash drives | file from a drive; the 1950s film inside |
| V26 Subject 14, V13 Unlock | Helix's files on drives | file from a drive; the lab camera inside (V26), a sales film (V13) |
| V12 Channel 6, Day Nine | a TV in a guard hut, filmed on a soldier's phone (found phone) | found phone's last video: a phone filming a TV screen |
| V17 the last broadcast | on Moth's TV, inside Marcus's live call | live video call, the TV behind Marcus |
| V3 Amy's old phone, V16 Rook's phone, V19 June's phone | old phone videos sent in a thread | phone video, with the date it was filmed |
| V5a, V5c, V5d "is it true?" | videos sent in threads | phone video, with who sent it |
| V7a the line stops | sent to The Haven | phone video |
| V4 Sunnyside from the road, V20 the hills turn | live video calls | live video call |
| V6 the night nobody came, V7b the chimneys go dark | Memories | Memory |
| V21 to V24, who it was | found phones | found phone's last video |

**Clips made so far, to bring into line:** V8's four shots (now, before V8 is joined); V6 (the rain version in `assets/video/`) gets the Memory framing when K4 is built; V1 and the old V8 in the game are replaced by the remakes.

## 8. Lessons from V8's phone shots (11 Dec, W306)

Owner, 11:54: **"too much zooming in and out and lot of smudge and cut in picture. zombie are way too detailed. It should match the character. They don't looks like recorded video at all."**
- **Attach the cast sheet of every dead person in every picture request**, even a redraw from a new angle (the Walker, `style_bite_v2.png`; the highway zombies). Without it ChatGPT draws them far more detailed than the cast.
- **No zooming** in or out inside a shot.
- **Prefer smooth bends to cut-out layers**: a soft round region of the picture moves (`bend()` in `video/motion/v8_phone_shots2.py`), so there is no edge to smudge. Cut-outs only where the cut is clean and the move is small.
- **Phone footage goes through `video/motion/phonecam.py`**: uneven frame rate, a frightened hand's drift and tremor with motion blur, lifted blacks, grain and colour noise, bloom on lights, dark corners, the phone's sharpening and compression.

## 9. Kling, the cheap way (decided 11 Dec, W306)

Owner, 14:38: "lets go back to Kling" and "limit the amount of credit usage". After the motion study (`41-MOTION-STUDY.md`) the clips are made in Kling from **two approved pictures**: **Video Generation → Kling 3.0 → Keyframes**, the first picture as **First Frame**, the next approved picture as **Last frame**, 720p, 5 s, 9:16, 1 output, **Native Audio off** = **30 credits** (sound on is 45; Kling 4.0 is 50; Kling 4.0 Flash is cheaper but has no last frame). Native Audio switches itself back on after a page reload: check the price reads 30 before pressing Generate. The last frame keeps Kling on-model (V8: hospital, street, highway all stayed in the 2D style; the street bite read as a bite). One test clip first; more only once the owner has seen it.

Every clip then gets the **same finish** (owner, 14:55: "you need to maintain consistence of how the video appears in the game"): the recorded-phone look (`video/motion/phonecam.py`) for phone footage and the framing of where it was filmed from (`video/motion/broadcast.py`, section 7), so every clip of one kind looks the same in the game.

## 10. Voices and screams (changed 11 Dec, W306)

Owner, 11 Dec, 15:31: **"these audio is no good. I would prefer some speaking voice for hal and some screaming voice etc for the nurse."** This replaces the clip rule "no generated voices" for the story clips: people may speak and scream. Made in Kling, cheaply:
- **Speech:** Kling **Lip Sync** on the clip with Kling's text-to-speech (Hal: the voice *Michael*, emotion *Fearful*, 1.1×); 5 credits per 5 s of video. It redraws the mouth to match. Lines over footage (an anchor's voice-over) are made the same way and only the sound is kept.
- **Screams, groans and the place's sound:** Kling **Video to Audio** on the clip, with a written description of the sounds (who screams, what breaks, the rain); 4 credits for four takes; the owner picks the take by ear.
- Claude's own made-in-code sound (`video/motion/v8_sound.py`) was turned down ("no good").
- **Free speech:** Kling makes the text-to-speech before charging for Lip Sync (Lip Sync → type the line → Audio Track Adjustment). That sound file can be kept on its own at **0 credits**, for anyone too small on screen to lip sync (the nurse, the street woman) and for voice-overs. Voices: Michael (Hal), Mary (nurse), Diana (street woman), David (a man on the highway); emotion Fearful, 1.1×.
- **Every moment of fear has a sound** (owner, 15:45: "no noise or voice when he do the side turn scared face"): a gasp or a line, never silence.
- **Sound matches where it is filmed from** (owner, 15:45: "The noise should be muffled too if its film through a window"): through a window = heavily muffled; inside a car = lightly muffled; behind a door = a little muffled and echoing; the studio and the anchor's voice-over = clear.
- **Parked, 11 Dec, 16:13** (owner: "ok lets leave that for later. i dont want to keep paying for more. Do the next clip but keep in mind of we need to add voice and dialogue"): Kling's speech was judged "so bad"; the voices are to be redone later with a voice AI that can act (Claude's pick: ElevenLabs Starter, $5 a month; the owner buys it, if and when). Until then every clip is **made ready for voices**: the words are written in the plan, a speaker's face is clear and turned to the camera while they talk (for lip sync later), and each line has its own time in the clip.
- **Pictures with children:** ChatGPT refuses a request that has the bite picture (gore) attached beside children (V1, 11 Dec). For a scene with no horror in it, attach the cast sheets (Hal, the nurse) as the style instead of the bite picture.
- **Before Kling, check every new cast sheet beside the cast** (owner, 11 Dec, 17:10: "you need to review them to match the style before we commit to Kling"): realistic proportions (adults' heads about a seventh of their height; children like the father's daughter, never big-headed), small almond eyes with coloured irises (never big round cartoon eyes with dot pupils), the same outlines and detail. Put the new sheet next to Hal's, the nurse's and the father and daughter's, and look, before any picture or clip is made from it. Attach those three sheets to the request for a new person.
- **A clip reaches the player through something on the phone, never as a cut scene** (owner, 11 Dec, 16:21: "The player shouldn't be seeing random cut scene. Remember that the player is suppose to play game through a phone UI"). V1 is a sponsored post in the phone's feed (owner, 16:32: "I like A"), `video/motion/feedpost.py`.
- **Eyes, from the next clip** (style check of 11 Dec, 21:21, after V1 and V10): plain eyes like the nurse's and Hal's, a simple outline with a coloured iris and a dark pupil, **no drawn lashes, no eyeliner**, and the line as thick and dark as V8's. V1's and V10's women have lashes and eyeliner; small, kept as made.

## 11. The clips beside the game's look (decided 12 Dec, W309)

Owner, 12 Dec, 11:54: "I am trying not to redo the clips"; 14:14: **"Yes to 1-3"**. The finished clips stay as they are. For **new** clips:
- **The dead of the first nights look freshly dead** (grey, like real corpses), as in V8. **The dead a year or more after the fall look like the game's own kinds**: attach the Walker (or that kind's) look from the game as a cast sheet, keep its green-grey skin, clothes and shape, drawn at the clips' level of detail. The story says why they changed (Freshlock grows the dead flesh over; a line for the Story chat).
- **Attach the Taste Team picture** (`docs/ref/style_flat_tasteteam.png`) beside the bite picture in every picture request, asking for slightly thicker outlines and flatter shading, so new clips sit a step closer to the phone pictures. Proportions, faces and mood stay as the cast sheets have them.
- No clip already made is redone.
