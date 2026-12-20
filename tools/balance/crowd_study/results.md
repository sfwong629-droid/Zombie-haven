# Fighters lost in big crowds: 7 fighting ideas tested (20 Dec, overnight)

Branch: claude/project-thread-tcfojy (live 3D.585 plus the ideas behind `window.ZH_CROWD`, off in the game). Not merged, not published.
Test: the 19 Dec level 9 and level 15 towns, normal and smart bot player, 8 game days a run, 282 runs in all.
Runs with the same seed don't repeat exactly, so each idea is compared with 28 runs of today's game per level (unpaired).
"z" below is the change divided by its uncertainty: about 2 or more is a real effect, under 1.5 is noise.

## Knock-downs per 8 game days (both players)

| Idea | Runs per level | Level 9 (today 16.5) | Level 15 (today 21.2) | Deaths |
|---|---|---|---|---|
| **At most 3 zombies hitting one person + melee fighters give ground** | 12 | **12.7, -23% (z 2.8)** | **15.3, -28% (z 3.1)** | no change (1.7 / 1.3, today 1.7 / 1.2) |
| At most 2 zombies hitting one person | 12 | 14.2, -14% (z 1.8) | 16.3, -23% (z 2.5) | no change |
| At most 3 zombies hitting one person | 19-20 | 14.0, -15% (z 1.9) | 20.9, -1% | no change |
| Guard posts at the gates (a player move, no code) | 12 | 15.2, -8% | 21.4, +1% | no change |
| Give ground alone | 12 | 16.9, +3% | 20.0, -6% | more at L15 (2.1 vs 1.2) |
| Pick off stragglers (skip big packs) | 12 | 17.8, +8% | 21.5, +1% | no change |
| Field medic behind the fighters | 12 | 17.8, +8% | 23.8, +12% | no change |
| Raised posts (half damage, 2 zombies max on the holder, fight from the post) | 12 | 18.8, +14% | 22.2, +5% | no change |
| Rally line between the town and the crowd | 8 (stopped early) | 23.4, +42% (z 4.1) | 27.9, +31% (z 2.2) | worse (2.9 / 3.6) |

- The winner helps both players: L15 smart bot 20.7 to 11.5 downs (-44%), L15 normal 21.8 to 19.2, L9 normal 17.9 to 13.0, L9 smart 15.1 to 12.3.
- It cuts boss-night downs (L9 6.0 to 4.5, L15 5.5 to 3.7) and other-night downs (L15 8.1 to 5.5). Worker downs don't go up (L9 1.2 to 0.8, L15 2.2 to 1.7), unlike last night's rules.
- Downs that start in a crowd of 7+ fall in number (L9 7.6 to 6.9, L15 8.8 to 6.8), but their share stays near half: fighters still end up in crowds, they just last longer there.
- Neither half works well alone at L15: the cap only works when the fighter also steps back, so the waiting zombies don't simply take turns. Give ground alone lets the whole crowd follow and surround again.
- Ideas that keep fighters together or in place (rally line, raised posts, field medic) were worse. The horde-side thread found the same for its "hold the line" knob.
- Deaths did not fall with any idea. They are 1 to 2 per 8 days and too few to read in 12 runs.

## What the winner does (both are switches on the branch)
- slots: a zombie can only start a hit on someone who has fewer than 3 zombies already hitting them; the rest stand and wait (bosses exempt). This is a rule of the fight, so it also protects workers.
- giveground: a melee fighter with 3+ zombies within reach (2+ when under 60% health) backs off for about a second toward the town, once every ~2 seconds, then turns and fights again.

## Next steps I'd suggest
1. Confirm the winner with more runs (12 per level is enough to see it, not to size it) and at level 3.
2. Watch it in the game: the waiting zombies may look like they queue politely; a shuffle or growl while they wait would sell it.
3. Then decide whether to ship it as the rule for everyone, or as a gear or skill perk (e.g. "Shield": at most 2 on you).

Tools: tools/balance/crowd_study on the branch (run.sh TOWN PLAYER ARM SEED, summ.py for the table). Full table: table.txt next to this file.
