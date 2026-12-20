# python3 tools/balance/power_fit.py RUNS.jsonl [...]: which squad power number predicts a stronghold win best?
# Today's shPower: sum over the squad of 8*level + weapon attack (armour and fighter/non-fighter ignored; non-fighters deal half damage, TUNE.nfDmg).
# Tries power' = sum((8*level + atk) * (fighter ? 1 : F)) + A * armour defence, per place a logistic fit win ~ power', and reports the total log-likelihood.
import json, sys, math, collections
ATK = dict(knife=1, smg=1, pipe=5, cleaver=5, pistol=7, golf=7, assault=8, hatchet=9, machete=14, bat=16, revolver=16, bow=18, crowbar=20, nailbat=20, spear=27, shovel=27, magnum=27, rifle=30, axe=32, katana=32, roadsign=32, shotgun=34, crossbow=34, sledge=36, spiked=36)
DEF = dict(jacket=2, leather=4, hockey=5, biker=5, riot=7, kevlar=8, military=11, plate=10, tactical=9, swatarmor=12, knight=10, samurai=9, hoodie=1)
FIGHT = {'Gua', 'Pol', 'Sca'}
HDEF = dict(hardhat=2, bikehelm=3, football=4, army=5, riothelm=6, tactcap=2, swathelm=8, gasmask=1)
rows = [json.loads(l) for f in sys.argv[1:] for l in open(f) if l.strip()]; rows = [r for r in rows if not r.get('err') and r.get('sq')]
def units(r):
    out = []
    for u in r['sq'].split(' '):
        jl, gear = u.split(':'); g = gear.split('/'); w, a = g[0], g[1]; h = g[2] if len(g) > 2 else '-'; out.append((jl[:3] in FIGHT, int(jl[3:]), ATK.get(w, 0), DEF.get(a, 0), HDEF.get(h, 0)))
    return out
for r in rows: r['_u'] = units(r)
def pw(r, F, A, L=8): return sum((L * l + atk) * (1 if f else F) + A * (d + hd) for f, l, atk, d, hd in r['_u'])
def ll(F, A, L=8, player='normal'):
    tot = 0; G = collections.defaultdict(list)
    for r in rows:
        if r['player'] == player: G[(r['map'], r['plv'])].append((pw(r, F, A, L), 1 if r['won'] else 0))
    for pts in G.values():
        m = sum(p for p, _ in pts) / len(pts); s = (sum((p - m) ** 2 for p, _ in pts) / len(pts)) ** .5 or 1; a = b = 0.0
        X = [((p - m) / s, w) for p, w in pts]
        for _ in range(400):
            ga = gb = 0
            for x, w in X: q = 1 / (1 + math.exp(-(a + b * x))); ga += w - q; gb += (w - q) * x
            a += 1.0 * ga / len(X); b += 1.0 * gb / len(X)
        for x, w in X: q = min(1 - 1e-6, max(1e-6, 1 / (1 + math.exp(-(a + b * x))))); tot += math.log(q if w else 1 - q)
    return tot
print('today (F=1, A=0):', round(ll(1, 0)))
best = None
for F in [1, .8, .7, .6, .5, .4]:
    for A in [0, 5, 10, 15, 20, 30]:
        v = ll(F, A); print(f'F={F} A={A}: {round(v)}'); best = max(best or (v, F, A), (v, F, A))
print('best', best)
