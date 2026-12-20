# python3 tools/balance/scan_sum.py RUNS.jsonl: a 'tough' scan (jobs with k = multiplier on today's tough): wins by k, and the k where the
# normal player wins half and the smart player 8 in 10 (straight line between the two nearest k)
import json, sys, collections
R = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]; R = [r for r in R if not r.get('err')]
G = collections.defaultdict(lambda: [0, 0])
for r in R: g = G[(r['map'], r['plv'], r['tl'], r['k'], r['player'])]; g[0] += 1; g[1] += r['won']
def cross(pts, target):   # pts [(k, pct)] in k order, pct falling with k
    for (k0, p0), (k1, p1) in zip(pts, pts[1:]):
        if p0 >= target >= p1 and p0 != p1: return round(k0 + (k1 - k0) * (p0 - target) / (p0 - p1), 2)
    return '<' + str(pts[0][0]) if pts and pts[0][1] < target else '>' + str(pts[-1][0]) if pts else None
for key in sorted(set(k[:3] for k in G), key=lambda x: (x[0], x[2])):
    ks = sorted(set(k[3] for k in G if k[:3] == key)); line = []; P = {}
    for pl in ['normal', 'smart']:
        P[pl] = [(k, round(100 * G[key + (k, pl)][1] / G[key + (k, pl)][0])) for k in ks if G[key + (k, pl)][0]]
    print(f"{key[0]} built lv {key[1]}, town lv {key[2]}: " + '  '.join(f"k{k}:{a}/{b}" for (k, a), (_, b) in zip(P['normal'], P['smart'])))
    print(f"    normal 50% at k={cross(P['normal'], 50)}, smart 80% at k={cross(P['smart'], 80)}, normal 30% at k={cross(P['normal'], 30)}, smart 90% at k={cross(P['smart'], 90)}")
