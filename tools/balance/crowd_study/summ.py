import json,glob,os,collections,sys,math,random
FJ=('Guard','Police Officer','Scavenger')
root=sys.argv[1] if len(sys.argv)>1 else '/home/user/cr/out'
ND=8
runs={}
for d in sorted(glob.glob(root+'/L*-*-*-*')):
    if d.endswith('.log'): continue
    T,P,A,SD=os.path.basename(d).split('-')
    js=glob.glob(d+'/s*.jsonl'); en=glob.glob(d+'/s*_end.json')
    if not js or not en: continue
    days=[json.loads(l) for l in open(js[0])]
    if len(days)<ND: continue
    days=days[:ND]; e=json.load(open(en[0])); d0=days[0]['day']
    r=collections.Counter()
    for x in e['downs']:
        f=x['who'].rsplit(' ',1)[0] in FJ; r['downs']+=1; r['fdowns']+=f; r['wdowns']+=not f
        r['night']+= x['h']>=20 or x['h']<6
    r['deaths']=sum(1 for x in e['deaths'] if not (x['d']==d0 and x['h']<=12 and T=='L15'))
    for x in days:
        st=x.get('st') or {}
        dc=st.get('dcrowd',[0,0,0,0]); r['c7']+=dc[3] if len(dc)>3 else 0; r['cAll']+=sum(dc)
        for k,v in (st.get('cn') or {}).items(): r['n_'+k]+=v
        for nt in x.get('nights') or []:
            r['bossN']+=nt['boss']; r['bossDowns']+=nt['downs'] if nt['boss'] else 0; r['otherDowns']+=0 if nt['boss'] else nt['downs']
    r['end_sv']=days[-1].get('sv',0); r['lvl']=days[-1]['lvl']-days[0]['lvl']
    runs[(T,P,A,int(SD))]=r
arms=sorted({k[2] for k in runs}, key=lambda a:(a!='base',a))
M=['downs','fdowns','wdowns','deaths','c7','bossDowns','otherDowns']
def stats(xs):
    n=len(xs); m=sum(xs)/n; sd=math.sqrt(sum((x-m)**2 for x in xs)/(n-1)) if n>1 else 0; return m, sd/math.sqrt(n) if n else 0
print('Per run of 8 game days. base: mean +- SE. arms: mean, change vs base, z = change / SE of the difference (|z|>2 ~ real).')
for T in ('L9','L15'):
  for P in ('normal','smart','both'):
    print(f'\n== {T} {P}')
    print('arm'.ljust(22), 'n'.rjust(3), ' '.join(m.rjust(18) for m in M), ' crowd7%')
    for A in arms:
        keys=[k for k in runs if k[0]==T and k[2]==A and (P=='both' or k[1]==P)]
        if not keys: continue
        row=[]
        bkeys=[k for k in runs if k[0]==T and k[2]=='base' and (P=='both' or k[1]==P)]
        for m in M:
            mm,se=stats([runs[k][m] for k in keys])
            if A=='base' or len(bkeys)<2 or len(keys)<2: row.append(f'{mm:6.1f}+-{se:4.1f}'.rjust(18)); continue
            bm,bse=stats([runs[k][m] for k in bkeys]); dd=mm-bm; ds=math.sqrt(se**2+bse**2)
            row.append(f'{mm:5.1f} {100*dd/max(.1,bm):+4.0f}%({dd/max(ds,1e-9):+.1f}z)'.rjust(18))
        c7=sum(runs[k]['c7'] for k in keys); ca=sum(runs[k]['cAll'] for k in keys)
        print(A.ljust(22), str(len(keys)).rjust(3), ' '.join(row), f'{100*c7/max(1,ca):5.0f}')
print('\ncounters (per run):')
for A in arms:
    keys=[k for k in runs if k[2]==A]; c=collections.Counter()
    for k in keys: c.update({x:v for x,v in runs[k].items() if x.startswith('n_')})
    print(A, {k[2:]:round(v/len(keys),1) for k,v in c.items()})
