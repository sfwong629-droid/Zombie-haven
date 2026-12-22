# python3 tools/balance/cscan_sum.py RUNS.jsonl: a raid camp 'tough' scan (k = multiplier on today's CAMP_PLAN tough): wins by k
import json, sys, collections
R = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]; R = [r for r in R if not r.get('err')]
G = collections.defaultdict(lambda: [0, 0, 0])
for r in R: g = G[(r['map'], r['tl'], r['k'], r['player'])]; g[0] += 1; g[1] += r['won']; g[2] += r['loot']
for key in sorted(set(k[:2] for k in G)):
    ks = sorted(set(k[2] for k in G if k[:2] == key))
    print(key[0], 'lv', key[1], '  '.join(f"k{k}:{round(100*G[key+(k,'normal')][1]/max(1,G[key+(k,'normal')][0]))}/{round(100*G[key+(k,'smart')][1]/max(1,G[key+(k,'smart')][0]))}" for k in ks))
