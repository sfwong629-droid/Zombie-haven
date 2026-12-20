# python3 tools/balance/sweep_jobs.py SEEDS OUT.json [MAP ...] : the job list for sh_sweep.js, every stronghold at every level it is played at
import json, sys
SEEDS = int(sys.argv[1]); out = sys.argv[2]; only = set(sys.argv[3:])
# map: (plan level or None = the town's level, town levels it is met at)
CELLS = {'clinic': (6, range(3, 11)), 'prison': (9, range(9, 15)), 'lab7': (17, range(17, 21)), 'records': (18, range(18, 21)), 'mast': (19, range(19, 21)),
         'sh_spring': (None, range(15, 21)), 'sh_summer': (None, range(15, 21)), 'sh_autumn': (None, range(15, 21)), 'sh_winter': (None, range(15, 21)),
         'plant_gate': (None, [20]), 'plant_line': (None, [20]), 'plant_tanks': (None, [20])}
TOWN = {'clinic': [(3, 'L3'), (9, 'L9')], 'prison': [(9, 'L9')], 'sh_spring': [(15, 'L15')], 'sh_summer': [(15, 'L15')], 'sh_autumn': [(15, 'L15')], 'sh_winter': [(15, 'L15')]}
J = []
for m, (plv, tls) in CELLS.items():
    if only and m not in only: continue
    for tl in tls:
        for sq in ['weak', 'normal', 'strong']:
            for p in ['normal', 'smart']:
                for s in range(SEEDS): J.append(dict(map=m, plv=plv or tl, tl=tl, squad=sq, player=p, seed=s + 1))
    for tl, t in TOWN.get(m, []):
        for p in ['normal', 'smart']:
            for s in range(SEEDS): J.append(dict(map=m, plv=plv or tl, tl=tl, squad='town:' + t, player=p, seed=s + 1))
json.dump(J, open(out, 'w')); print(len(J), 'jobs')
