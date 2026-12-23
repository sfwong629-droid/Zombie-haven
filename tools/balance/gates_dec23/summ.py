import json,glob,sys,collections,math   # usage: summ.py OUTDIR DAYS
R=collections.defaultdict(list); N0=int(sys.argv[2]) if len(sys.argv)>2 else 7
for f in sorted(glob.glob(sys.argv[1]+'/L*/s*.jsonl')):
    t,a,s=f.split('/')[-2].split('-'); D=[json.loads(l) for l in open(f)]
    for d in D:
        if d['stepErr'] or d['errs']: print('ERR',f,d['stepErr'] or d['errs'])
        for i in d['issues']: print('ISSUE',t,a,s,str(i)[:160])
    if len(D)<N0: print('short',f,len(D)); continue
    D=D[:N0]; N=[n for d in D for n in d.get('nights') or []]; st=lambda k:sum(d['st'][k] for d in D)
    R[t,a].append(dict(downs=sum(d['downs'] for d in D),deaths=sum(d['deathsDay'] for d in D[1:]),bossNights=sum(1 for n in N if n['boss']),bossDowns=sum(n['downs'] for n in N if n['boss']),otherDowns=sum(n['downs'] for n in N if not n['boss']),broke=st('broke'),gates=st('gbroke'),push=st('push'),openMin=st('openT')*.06/max(1,st('push')),nopen=100*st('nopen')/max(1,st('night')),starveH=st('starve'),waitMax=max(d['st']['waitMax'] for d in D)*.06,sv=D[-1]['sv']))
T=sorted({k[0] for k in R})
for t in T+['all']:
    for a in ('old','new'):
        X=[r for k,v in R.items() if k[1]==a and (t=='all' or k[0]==t) for r in v]; n=len(X)
        if n<2: continue
        def ms(k): m=sum(x[k] for x in X)/n; return m,math.sqrt(sum((x[k]-m)**2 for x in X)/(n-1)/n)
        print(t,a,n,'  '.join('%s %.1f±%.1f'%((k,)+ms(k)) for k in X[0]))
