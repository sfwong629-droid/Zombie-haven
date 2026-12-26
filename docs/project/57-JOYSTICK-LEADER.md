# 57 · Lead one survivor in a stronghold (test, 26 Dec 2026)

Sik Fai asked how a joystick would work for a survivor and the squad, and for at least three reviews: melee weapons, automatic behaviour, and switching between one survivor and the squad. This is a test page only. The live game changes only after a yes.

Code: `src/game/19d-stick-lead.js`, on with `window.ZH_STICK` or `?stick=1` in a test town. Checks: `tools/qa/stick_lead_check.js`. Automatic players: `tools/balance/stick_lead.js`.

## The rules
- One leader. The other five come along on the leader's trail and fight what is near. They break off when the leader is more than 4.5 tiles away.
- The leader never acts alone except to fight within reach. Walking always wins over fighting. There is no Attack button.
- Melee: push at a zombie to hit it, push away to step back. A blow begun on the leader hits the leader or nobody.
- Guns shoot on the run, at 70% of the pace, and only with a clear line.
- Come / Wait for everyone. A team chip, then one tap, sends a pair to hold; the same chip twice brings it back.
- A name in the Squad list takes over. If the leader is down, a "Lead" button does.
- Sleepers are never attacked by themselves.

## What the three reviews changed
| Review | Found | Changed |
|---|---|---|
| 1. Fights, automatic behaviour | Stepping back failed by a hair; friends blocked the way back; an Attack button added nothing | Longer first reach, the leader is never pushed, direction means intent |
| 2. Thumbs, switching | Menu buttons ignored a second finger; the team card opened under the thumb; the view left the leader | Fixed; the card stays shut while leading; the view stays with the leader |
| 3. All 12 strongholds, 6 camps | Fits about half of them. Taps are better for holding spots, working things, camps and splitting teams | Optional, beside taps; "hold the ground" added to compare |

## Automatic players
"Taps" stops the squad and marks the zombie half a second after one comes near. "Leads" never steps back; "dodges" does, a quarter of a second after a blow begins. Machete, hammer and rifle, 30 runs each. Hold and Stick share the same legs, so they are one row.

| | As on the page | Enemies 15% tougher |
|---|---|---|
| Taps | 90 of 90 | 64 of 90 |
| Leads | 87 of 90 | 80 of 90 |
| Leads and dodges | 90 of 90 | 83 of 90 |
| Taps, never stops to fight | 72 of 90 | 0 of 90 |

Leading takes about 25 to 35% longer. A squad sent by a tap does not fight while it walks; that is the last row, and much of the gain is that the others fight as they come along. Machete and hammer lead as well as a rifle.

## What the two auditors found (all fixed)
Slow taps lost in Hold; a resting thumb or an early finger stopped the stick; Bomb took over the stick; Focus the boss blocked Come; messages hidden; Help hid Use when the medkits ran out; Hold steered wrong with the screen's safe area; followers ran on the spot; leaving read as a loss; and four smaller ones.

## Before it could go live
Stairs and other floors, the big maps, camps, the cold and fire places. Kill it if Sik Fai doesn't pick it unprompted, or if taps feel as good: then only Come / Wait is worth keeping.
