# python3 tools/balance/camp_jobs.py SEEDS OUT.json [CAMP ...]: jobs for sh_camps.js (the six raid camps at town levels 5 to 20; night only for the normal squad)
import json, sys
SEEDS = int(sys.argv[1]); out = sys.argv[2]; only = set(sys.argv[3:]); J = []
for m in ['raid_green', 'raid_toll', 'raid_hollow', 'raid_foundry', 'raid_quar', 'raid_helix']:
    if only and m not in only: continue
    for tl in [5, 8, 11, 14, 17, 20]:
        for sq in ['weak', 'normal', 'strong']:
            for p in ['normal', 'smart']:
                for night in ([0, 1] if sq == 'normal' else [0]):
                    for s in range(SEEDS): J.append(dict(map=m, tl=tl, squad=sq, player=p, night=night, seed=s + 1))
json.dump(J, open(out, 'w')); print(len(J), 'jobs')
