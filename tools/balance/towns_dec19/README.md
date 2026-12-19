# Balance test towns, 19 Dec 2026

Played by the balance bot as a normal player (tools/balance/ap.js with the Dec 19 habits: weapons from the trader, Armory and Workshop;
trees marked and Gather on when wood is short; the Lodge first; the peaceful Banner routes). Made with
`FAST_LVL=1 SAVE_LVLS=3,9,15 AP_INIT="$(cat apinit_town.js)" python3 tools/balance/long_study.py SEED 160 5000 OUT` (no ASSIST_BUILD).

| Town | Seed | Day | People | Buildings | Walls (edges) | Weapons |
|---|---|---|---|---|---|---|
| L3 | 5 | 19 | 6 | 23, Camp | 24 wood | 6 of 6 armed |
| L9 | 13 | 38 | 14 | 43, Fort | 64 metal, 22 wood | 14 of 14 armed |
| L15 | 13 | 68 | 27 | 48, Fort | 23 metal, 37 wood | 27 of 27 armed |

Pictures: `node tools/balance/townshot.js town.json out` (needs three@0.160.0 in node_modules next to the script, and the repo served on :8799).
