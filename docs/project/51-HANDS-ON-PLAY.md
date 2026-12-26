# Zombie Haven: making play more hands-on (ideas, version 2, 19 Dec 2026)

> Owner, 18 Dec: "Now I want to focus a little on the game play. Can you think of some way to make it more interactive, like the resource has to be collected. Especially at night time, all the survivor go to sleep and there isn't much to do it look at"
>
> Owner, 19 Dec, 01:03 to 01:05 (voice): "One is okay." On 5 and 6: "What's the point of having the fire lit? ... It doesn't have any positive or negative effect. So why would the player be bother trying to keep it, you know, lit?" "Do the same for all the other options ... like Fallout ... they make you tap each of the rooms to collect the power or water or whatever, so that's constant."

**Ideas 1 and 5 are live: 3D.614, version 445** (owner, 19 Dec: "Let's do it"; 22 Dec: "Start and make it go live"). Check `tools/qa/night_play_check.js`. **Ideas 8 and 9 are built, not live** (24 Dec, the longer game, step 1): they need a trained Engineer or Mechanic, and a trained Medic, at job level 5 (`src/game/11b-trained.js`). The rest are ideas only. Every other idea now says what it actually does for the town. Numbers are first guesses for the Balance chat to tune.

## The rule for every idea
- Each tap has a real payoff: more stock, fewer people hurt, faster kills, or a new person or lead.
- It is a bonus on top. A town nobody watches still wins a fair night (`01-VISION.md`), so nothing gets worse than today if you do not tap.
- At night there should always be something worth tapping, every 10 to 20 seconds, like Fallout Shelter's rooms.

## A. Collecting by hand
1. **The field after the fight (APPROVED, owner 19 Dec).** Zombies drop parts, cloth and the odd item where they fall, not straight into stock. Tap or drag to pick them up; survivors sweep up the rest by day. Pickups inside the walls can be tapped during the night too, so every kill gives you something to grab.
2. **Something shiny.** A few times a day a glint on the map (car boot, mailbox, bag). Tap to send someone. Payoff: 3 to 8 stock, sometimes a rare part, a paper or a found phone.
3. **Ripe now.** Crops glow for about 30 seconds when ripe. Tap in time: +25% from that harvest.
4. **Moth's drop.** The radio announces a crate. Send a runner before the Toll Kings get it. Payoff: a crate of rare parts and medicine you can't make yet.

## B. At night (each with what it does)
5. **The night shift (new, the Fallout Shelter idea).** At night the Workshop, the research table and the Clinic keep working with whoever is awake. Their trays fill **twice as fast** but hold only about an hour's worth, so they need a tap every 20 seconds or so. Payoff: about 30% more parts, research and medicine a day for a player who taps through the night. Not tapped: the tray just stops at full; nothing is lost from today.
6. **The phone's torch (reworked).** Tap a zombie in the dark to shine on it: it is dazzled for 2 seconds (stops attacking) and guards hit it **50% harder** while it is lit. Leapers and Diggers show up early instead of getting a free first hit. About 8 shines a night, recharged by day. Payoff: faster kills, fewer bites, more drops for idea 1.
7. **Keep the fires lit (reworked).** A lit fire or wall torch gives guards near it **+30% range and accuracy** and lets sleepers near it wake with **+10 mood**. Each burns about an hour, so you tap to add 1 wood several times a night. Not tapped: the fire goes out and things are as they are today.
8. **Brace the wall (new).** When zombies hit a wall it shows cracks. Tap the crack to brace it with wood or stone: it gets back **a quarter of its health at once**, instead of waiting for an Engineer in the morning. Payoff: walls that hold through the third wave; fewer breaches, fewer people hurt.
9. **Patch them up (new).** A hurt fighter shows a bandage. Tap it to use 1 medicine: they get **40% health back** on the spot and keep fighting instead of falling back. Payoff: fewer people down, fewer rescues in the dark.
10. **Lures.** Set a car alarm or a firework before dark; tap it at night. The next wave goes to it for about 30 seconds. Payoff: pull the wave onto traps and the best guard post, and away from the farm and the weak wall.
11. **Something at the fence.** Between waves, a noise at a wall. Tap to look: a raccoon (+3 food), a stranger asking in (a new survivor), a lone zombie (a free kill and drop), or a Toll King scout (send him off and the next raid is a day later). A short card.
12. **The scanner.** Between waves, tune the phone's radio (a small dial game). Payoff: tells you which side the next wave comes from (move your posts), or gives a stash marker for tomorrow (5 to 15 stock), or a story paper.
13. **Night talk.** Night Owls sit up by the fire. Tap to listen in. Payoff: **+10 bond** between the two talking and +5 XP each; sometimes a side-story line or a tip about a stash.

## Claude's pick, after idea 1
- **5, the night shift**: the closest to Fallout Shelter's steady tapping, and it fills the quiet stretches between waves.
- **8 and 9, brace the wall and patch them up**: something worth tapping during the waves themselves.
- Then 6 (the torch) and 7 (the fires).

One idea per build, each shown first and checked.

## Noted for later (not to build now)
- **Faction traders at the Market Square** (owner, 19 Dec, 01:37, on the call: "Maybe we can add other fractions ... green water or like other fraction, maybe they will come too. Is that a good idea?"). The Market Square (level 17) could bring traders from the other factions, such as Greenwater, each with its own goods and tied to how you stand with them.
