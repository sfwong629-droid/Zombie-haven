import json,glob,os,collections,math
FJ=('Guard','Police Officer','Scavenger')
R=collections.defaultdict(lambda: collections.defaultdict(list))
for d in glob.glob('/home/user/nr/hz/L*-*-*-*'):
    if d.endswith('.log'): continue
    T,P,A,SD=os.path.basename(d).split('-')
    js=glob.glob(d+'/s*.jsonl'); en=glob.glob(d+'/s*_end.json')
    if not js or not en: continue
    days=[json.loads(l) for l in open(js[0])]
    if len(days)<8: continue
    e=json.load(open(en[0])); d0=days[0]['day']
    r=R[(T,P,A)]
    r['downs'].append(len(e['downs']))
    r['deaths'].append(sum(1 for x in e['deaths'] if not (x['d']==d0 and x['h']<=12 and T=='L15')))
    r['workers'].append(sum(1 for x in e['downs'] if x['who'].rsplit(' ',1)[0] not in FJ))
    bn=[n for x in days for n in x.get('nights',[]) if n['boss']]
    r['bossdowns'].append(sum(n['downs'] for n in bn)/max(1,len(bn)))
    dc=[0]*4
    for x in days:
        for i,v in enumerate((x.get('st') or {}).get('dcrowd',[])): dc[i]+=v
    r['dc7'].append(dc[3]); r['dcn'].append(sum(dc))
    r['wallHp'].append(days[-1].get('wallHp') or 0)
def m(v): return sum(v)/len(v) if v else float('nan')
def se(v):
    if len(v)<2: return 0
    mu=m(v); return math.sqrt(sum((x-mu)**2 for x in v)/(len(v)-1)/len(v))
print('town player arm | runs | downs per run (±se) | deaths per run | worker downs | downs per boss night | downs from 7+ crowds %')
for k in sorted(R, key=lambda k:(k[0],k[1],['base','cap','capX','aggro','aggroX','waves','station','combo'].index(k[2]))):
    r=R[k]
    print('%-4s %-6s %-8s | %d | %5.1f ±%.1f | %4.1f ±%.1f | %4.1f | %4.1f | %3.0f' % (k[0],k[1],k[2],len(r['downs']),m(r['downs']),se(r['downs']),m(r['deaths']),se(r['deaths']),m(r['workers']),m(r['bossdowns']),100*sum(r['dc7'])/max(1,sum(r['dcn']))))
