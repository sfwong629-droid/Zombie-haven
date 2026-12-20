# python3 tools/balance/sweep_sum.py OUT_DIR/all.jsonl [--md] : the tables from sh_sweep.js
# For each place and town level: wins in % for weak / normal / strong squads, normal player then smart player; the squad's power; the
# recommended power; and, per place, the power at which a normal player wins half the time and a smart one 8 in 10 (logistic fit).
import json, sys, math, collections
rows = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]
bad = [r for r in rows if r.get('err')]; rows = [r for r in rows if not r.get('err')]
if bad: print('errors:', len(bad), collections.Counter(r['err'][:60] for r in bad).most_common(3))
C = collections.defaultdict(list)
for r in rows: C[(r['map'], r['tl'], r['squad'], r['player'])].append(r)
def pct(l): return round(100 * sum(1 for r in l if r['won']) / len(l)) if l else None
maps = list(dict.fromkeys(r['map'] for r in rows)); SQ = ['weak', 'normal', 'strong']
def fit(pts):   # logistic fit win ~ a + b*power; returns power at p=.5 and p=.8
    if len(set(p for p, _ in pts)) < 2: return None, None
    a, b = 0.0, 0.0; m = sum(p for p, _ in pts) / len(pts); s = (sum((p - m) ** 2 for p, _ in pts) / len(pts)) ** .5 or 1
    X = [((p - m) / s, w) for p, w in pts]
    for _ in range(3000):
        ga = gb = 0
        for x, w in X: q = 1 / (1 + math.exp(-(a + b * x))); ga += w - q; gb += (w - q) * x
        a += .5 * ga / len(X); b += .5 * gb / len(X)
    if b <= 0.05: return None, None
    at = lambda pr: round(m + s * (math.log(pr / (1 - pr)) - a) / b)
    return at(.5), at(.8)
out = []
for m in maps:
    tls = sorted(set(r['tl'] for r in rows if r['map'] == m)); plv = sorted(set(r['plv'] for r in rows if r['map'] == m))
    out.append(f"\n### {m} (built at level {'= town level' if len(plv) > 1 else plv[0]})")
    out.append('| Town lv | rec | weak pw | normal pw | strong pw | weak N/S | normal N/S | strong N/S | downs (normal sq, N) | town squad N/S |')
    out.append('|---|---|---|---|---|---|---|---|---|---|')
    for tl in tls:
        g = lambda sq, p: C.get((m, tl, sq, p), [])
        pw = lambda sq: round(sum(r['power'] for r in g(sq, 'normal')) / max(1, len(g(sq, 'normal')))) if g(sq, 'normal') else '-'
        rec = next((r['rec'] for r in rows if r['map'] == m and r['tl'] == tl), '-')
        town = [k for k in C if k[0] == m and k[1] == tl and k[2].startswith('town')]
        tw = ' '.join(f"{k[2][5:]} {pct(C[(m, tl, k[2], 'normal')])}/{pct(C[(m, tl, k[2], 'smart')])} (pw {C[(m, tl, k[2], 'normal')][0]['power']})" for k in town if k[3] == 'normal')
        dn = g('normal', 'normal'); dd = round(sum(r['downs'] for r in dn) / max(1, len(dn)), 1) if dn else '-'
        out.append(f"| {tl} | {rec} | {pw('weak')} | {pw('normal')} | {pw('strong')} | " + ' | '.join(f"{pct(g(sq, 'normal'))}/{pct(g(sq, 'smart'))}" for sq in SQ) + f" | {dd} | {tw} |")
    for p in ['normal', 'smart']:
        pts = [(r['power'], 1 if r['won'] else 0) for r in rows if r['map'] == m and r['player'] == p and len(plv) == 1]
        if pts: f5, f8 = fit(pts); out.append(f"- {p} player, power for 50%: {f5}, for 80%: {f8}")
    if len(plv) > 1:
        for tl in tls:
            s = []
            for p in ['normal', 'smart']:
                pts = [(r['power'], 1 if r['won'] else 0) for r in rows if r['map'] == m and r['player'] == p and r['tl'] == tl]
                f5, f8 = fit(pts); s.append(f"{p} 50% at {f5}, 80% at {f8}")
            out.append(f"- level {tl}: " + '; '.join(s))
print('\n'.join(out)); print('\nruns', len(rows))
