# 57 · Lead one survivor in a stronghold (test, 26 Dec 2026)

Sik Fai asked how a joystick would work for a survivor and the squad, and for at least three reviews: melee weapons, automatic behaviour, and switching between one survivor and the squad. This is a test page only. The live game changes only after a yes.

Code: `src/game/19d-stick-lead.js` (leading) and `src/game/19e-lead-squad.js` (the squad and the buttons), on with `window.ZH_STICK` or `?stick=1` in a test town. Checks: `tools/qa/stick_lead_check.js`. Automatic players: `tools/balance/stick_lead.js`.

## The rules
- One leader. The other five come along on the leader's trail and fight what is near. They break off when the leader is more than 4.5 tiles away.
- The leader never acts alone except to fight within reach. Walking always wins over fighting. There is no Attack button.
- Melee: push at a zombie to hit it, push away to step back. A blow begun on the leader hits the leader or nobody.
- Guns shoot on the run, at 70% of the pace, and only with a clear line.
- Sleepers are never attacked by themselves.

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
