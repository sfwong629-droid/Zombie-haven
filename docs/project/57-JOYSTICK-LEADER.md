# 57 · Lead one survivor in a stronghold (test, 26 Dec 2026)

Sik Fai asked how a joystick would work for a survivor and the squad, and for at least three reviews: melee weapons, automatic behaviour, and switching between one survivor and the squad. It began as a test page; it is in the live game since **3D.741** (27 Dec 2026).

Code: `src/game/19d-stick-lead.js` (leading), `src/game/19e-lead-squad.js` (the squad and the buttons) and `src/game/19f-lead-squads.js` (two or three squads), on with `window.ZH_STICK` or `?stick=1` in a test town. Checks: `tools/qa/stick_lead_check.js`, `tools/qa/lead_squads_check.js`. Automatic players: `tools/balance/stick_lead.js`.

## The rules
- One leader. The other five come along on the leader's trail and fight what is near. They break off when the leader is more than 4.5 tiles away.
- The leader never acts alone except to fight within reach. Walking always wins over fighting. There is no Attack button.
- Melee: push at a zombie to hit it, push away to step back. A blow begun on the leader hits the leader or nobody.
- Guns shoot on the run, at 70% of the pace, and only with a clear line.
- Sleepers are never attacked by themselves.

## Two or three squads (27 Dec)
Sik Fai, on the simple version: "What about if I want like 2 or 3 different squads? That is too simple or lack of control. Do a minimum few review on this and have auditor review the ideas. How does this work in regular map also?" Then, on the card with the drawings: "Strongholds first".

You steer one squad. Each other squad has one job and keeps it: with you, holding, going somewhere, or after one zombie.
- **A round button for each other squad:** its colour, faces, health and a sign (flag: holding, arrow: going, ! and red: in trouble, grey: down). Tap it, then the map: they go and hold, attack that zombie, or work that switch. Tap it twice: you lead them, and yours holds.
- **Stay / Come:** for the picked squad, or for all others. Your own face cancels a pick. While one is picked, a drag looks around.
- **Pause:** 1, 2 (from 4 people) or 3 squads (from 6), and who is in which.
- **By themselves:** they fight what is within 2 tiles on the way, leave a fight when told to, step out of a slam, and stop at the door of a room nobody has entered until told again.
- With 1 squad the screen is the simple one below. Two rules got better there as well: people told to stay step out of slams, and no longer shoot through walls.

| Review of the idea | Found | Changed |
|---|---|---|
| 1. Hands and head | A menu on each button leaned back to the 11-button version | No menu: pick, then tap |
| 2. Every place | Pairs alone die in a room of 8; nobody dodged while holding; camps and Greenwater have no leader code | Stop at unopened doors, dodge first; camps last |
| 3. The town map | Works, but only in attacks; the crossing takes 12 to 28 s; gates and command ending need rules | A second build, after this one |
| Auditor of the idea | Come pulled everybody back; a tap with nobody picked was unclear | Come for the picked squad; unpicked taps are for your own |

Automatic players (15 runs each for machete and rifle, no bombs or skill): all together with 1, 2, 3 squads 27, 26, 25 of 30; sending the other squads ahead to each room 30 of 30 with 2 and with 3 squads.

The auditor of the build found: a worker you left stopped working for good; the text in Pause over the squads; the second tap at a shut door needed a new pick; Come counted dead squads; and five smaller ones. All fixed but one left on purpose: a squad picked before Pause can be ordered while paused.

A second auditor, on the fixed build: two squads blocked each other in a doorway; the view jumped back between the two taps at a shut door; with Hold you could not walk after such a stop; orders to a far room went back and forth. All fixed, with a check for each of the first two. No auditor has seen these last fixes.

The town map (not built): the same stick and buttons after Take command, fighters only, everybody without a job defends as today, posts are kept. The idea in full: project files, joystick-lead/squads/squads-final.md.

## The squad, made simple (26 Dec, evening)
Sik Fai, after playing: "I feel like the squad control is getting a little too complex and it kind of not very intuitive. The joystick element is good though I like that. Think of some recommendation review it 4 times and polish a better control UI for the s squad"

You are one person; the others are one group that follows and fights by itself. Before: 11 buttons and about 8 hidden rules. Now:
- **Always there (4):** the stick, your skill, Stay / Come, Pause (Leave is in it).
- **Only when they apply:** Heal (someone under half health; the pulsing face is who gets it), Bomb (two awake zombies or the boss in reach; it finds a spot that hits none of yours; grey: too close), Use / Open (also starts by itself after a second of standing there).
- **Faces:** a tap makes you that person. The others never move because of it. You go down: you are the nearest one.
- **Stay:** those with you hold where they stand. It reads Come once nobody follows.
- **Extra:** a tap on a zombie sends everybody at it, and a tapped boss takes 30% more damage.
- **By themselves:** they hit what bites them, then what you fight; step out of a slam; Patch, Aim, Taunt and Rally. Never Search, Breach or Peek.
- **Gone:** teams, the Squad list, team skills, the bottom bar, Focus, Follow, swapping letters, aiming flags.

| Review | Found | Changed |
|---|---|---|
| 1. A new player | Too many fixed buttons, drags, one button with two meanings | 4 fixed buttons, no drags |
| 2. Every stronghold and camp | Runaway followers, waking sleepers, unsafe bombs | Limits on each, without a new button |
| 3. The real screens | Lime meant six things, Heal read as a name, buttons over the fight sideways, no way shown | One goal with an arrow, a marker over you, buttons beside the picture |
| 4. Three played runs | The boss needed no player, biting zombies ignored, Bomb and Heal flickered | Tougher boss, biters first, steadier buttons |

Automatic players now (30 runs for each of 3 weapons): stick and Heal only 83 of 90, with Bomb and skill 89 of 90; enemies 15% tougher: 66 and 81 of 90.

Where taps must stay: faction camps (no leader code) and the Greenwater defence (two gaps at once). One group cannot be split 3 and 3; only you and the rest.

Auditors found: a freeze when you went down while leaving, Leave twice cancelled itself, the other thumb's slip lost the view, a pinch could turn into the stick. All fixed. Not tried on a real iPhone.

## What the first three reviews changed
| Review | Found | Changed |
|---|---|---|
| 1. Fights, automatic behaviour | Stepping back failed by a hair; friends blocked the way back; an Attack button added nothing | Longer first reach, the leader is never pushed, direction means intent |
| 2. Thumbs, switching | Menu buttons ignored a second finger; the team card opened under the thumb; the view left the leader | Fixed; the card stays shut while leading; the view stays with the leader |
| 3. All 12 strongholds, 6 camps | Fits about half of them. Taps are better for holding spots, working things, camps and splitting teams | Optional, beside taps; "hold the ground" added to compare |

## Automatic players (the first version)
"Taps" stops the squad and marks the zombie half a second after one comes near. "Leads" never steps back; "dodges" does, a quarter of a second after a blow begins. Machete, hammer and rifle, 30 runs each. Hold and Stick share the same legs, so they are one row.

| | As on the page | Enemies 15% tougher |
|---|---|---|
| Taps | 90 of 90 | 64 of 90 |
| Leads | 87 of 90 | 80 of 90 |
| Leads and dodges | 90 of 90 | 83 of 90 |
| Taps, never stops to fight | 72 of 90 | 0 of 90 |

Leading takes about 25 to 35% longer. A squad sent by a tap does not fight while it walks; that is the last row, and much of the gain is that the others fight as they come along. Machete and hammer lead as well as a rifle.

## What the first auditors found (all fixed)
Slow taps lost in Hold; a resting thumb or an early finger stopped the stick; Bomb took over the stick; Focus the boss blocked Come; messages hidden; Help hid Use when the medkits ran out; Hold steered wrong with the screen's safe area; followers ran on the spot; leaving read as a loss; and four smaller ones.

## Before it could go live
Stairs and other floors, the big maps, camps, the cold and fire places. Kill it if Sik Fai doesn't pick it unprompted, or if taps feel as good: then only Come / Wait is worth keeping.

## 27 Dec: "Switch", and the town map test

Sik Fai: "It's not bad. My issue is the word lead when I click on the squad is kind of misleading." The picked squad's button reads **Switch** now.

The town map test is on the same page as the clinic (start card: Clinic / Town map; `window.ZH_STICK = 'town'` opens the town first). Code: `src/game/10r-town-stick.js`, test page only. Three attacks from two sides on the level 12 town, the last with a boss.
- The rules are the idea's (above). Different from the clinic: a squad without a job **defends by itself** (shield sign), so the second word of the Come button is **Defend**, not Stay. A squad that killed the zombie it was sent at defends again. Badly hurt: you become the nearest healthy fighter, and the hurt one goes to be treated.
- While you lead, no fighter goes to bed and nobody else throws bombs.
- Checks: `tools/qa/town_stick_check.js [2|3] [outDir] [WxH]` (real touches), `tools/balance/town_stick.js none|stand|easy|squads [runs] [squads]`.
- Two build audits. First: end count, taking over a hurt or carrying person, the view while a squad is picked. Second: the town menu could open behind the start card and freeze the clinic; the refusal word was out of sight. All fixed; the last fixes passed the checks but no auditor saw them again.
- Not done, for a live version: boss nights that wait on the road, raiders who sneak or flee (Take command must stay on), the gun truck's pill, "everyone on the boss" for free squads.


## 27 Dec: in the real game (built, waiting for Sik Fai's yes)
Owner: "The squad control is good. The amount of loot icon on the screen is too much. The color should be consistent for all the squad", and "Make sure to run balancing test on all the new content".

- **One color per squad**: blue, orange, purple; white is you, red is danger. No loot marks or loot numbers while you lead; they come back after.
- **Town**: Take command opens the stick (`tkReal`, 10r). **Strongholds**: a watched visit is led (`shStick`, 19d). Raid camps and the defence of Greenwater keep the taps, their maps have their own rules.
- **Settings > Stick in fights**: on for a touch screen. Off: the taps, as before (10d, 10p).
- The first fight's lesson: Take command, Drag the stick to run, Beat them all.
- A card, a menu or a scene over the game: the stick steps aside (`tkHush`, `slDom`). Nothing of it is saved but the number of squads and the switch.

What only the automatic players found:
- The stick could not climb stairs (the test was on one floor). Now: a button beside them, **Up, Down or Lift** (`slStairs`), and the goal arrow leads to the stairs (`slWay2`).
- The leader got caught on benches (`slWalk`: along the piece, the short way round).
- In a small town you fought alone, the other fighters being on guard. Fewer than 4 others: the guards come too (`TK.posts`).
- What you carry: the arrow shows where it goes, and with full hands you can't fight, as for everyone.

### Balance
Strongholds, all 12, a squad of the recommended strength (`tools/balance/sh_stick.js`):

| Player | Won | Health left | Down |
|---|---|---|---|
| Nobody leads | 47% | 13% | 4.0 |
| Taps, three medkits | 84% | 56% | 1.0 |
| Stick, nothing but steering, before | 91% | 76% | 0.6 |
| Stick, nothing but steering, now | 84% | 66% | 1.2 |
| Stick, played well, now | 95% | 78% | 0.4 |

A weak squad: taps 39%, only steering 8%, played well 42%. The change: the dead hit 75% harder while a squad is led by hand (`SLC.bite`).

Town, one night in each of 28 towns from level 1 to 20 (the boss-night kit of 27 Dec with the player in `tools/balance/stick_dec27/bot.js`), people down per night, and boss nights with the boss killed:

| Player | Ordinary night | Boss, unprepared | Boss, prepared |
|---|---|---|---|
| Nobody leads | 2.1 | 1.9, 3% | 1.3, 42% |
| Only steering | 1.3 | 2.5, 11% | 2.2, 40% |
| Played well | 1.4 | 0.7, 34% | 0.9, 81% |
| Taps, a perfect commander | 0.7 | 0.8, 50% | 0.2, 100% |

So a led night is not easier than with taps, and somebody who only steers and never heals does no better on a boss night than a town left alone. The change: whoever runs with you falls back at 15 points more health (`TKC.early`).

### What the auditors found in the real build (27 Dec) and what was done

- **Sideways, the stick in town did nothing** (the ring lies beside the picture): the page takes that touch too now (`26-input-loop-init.js`). `squads_real_check.js` drags on the ring itself.
- **A gate too heavy to force** (Blackgate Prison) gave no button and no words, and the arrow led to it. Now: with a bomb a "Blow up" button with two seconds to step back; without one "Locked", and the arrow leads to the lever that opens it (`slHeavy`, `slKey`, `slGoal0`). A squad sent there says "Too heavy". Check: `tools/qa/stick_gate_check.js`. The test player follows the arrow too: level 12, normal squad, played well: won 3 of 3 (it stood at the gate for good before).
- Floor buttons stand on the left under the faces while leading, and are away in Pause. A place's advice goes to the Log. Heal counts whole medkits. Messages stay under the faces on small phones too (`--u`).
- A fight you lead is kept when the page closes (3D.725's save) and opens with the same leader and squads: `tools/qa/stick_resume_check.js`.
- Known, on purpose: in stronghold visits led by hand the dead hit 1.75 times as hard (`SLC.bite`), so that every visit isn't won.

### Only low on the screen (Sik Fai, 27 Dec: "only use the lower area for joystick control. It was very hard to zoom because upper part of the screen is also joystick")

- The stick starts only in the lowest 36% of the screen (`SLC.top` .64) and the left 56% of its width. Above that one finger looks around and never steers.
- Two fingers zoom wherever they come down, also with one of them in the stick's corner (`slZone`, `slPinch`, `tkBoth`). Only a thumb on the ring itself, or one that already steers, stays the stick.
- The same line for the truck and the motorcycle: `STK.top` in `18d-stick.js` (the motorcycle thread). Check: `fingers()` in `tools/qa/squads_real_check.js`. A truck that drives itself keeps its button while you lead, and a breakdown makes you one of the crew: `tools/qa/stick_truck_check.js`.
