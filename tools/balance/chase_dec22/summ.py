import json,glob,sys,collections,math
R=collections.defaultdict(list)
for f in sorted(glob.glob(sys.argv[1]+'/L*/s*.jsonl')):
    t,a,s=f.split('/')[-2].split('-'); D=[json.loads(l) for l in open(f)]
    if len(D)<7: continue
    D=D[:7]
    if any(d['stepErr'] or d['errs'] for d in D): print('ERR',f,[d['stepErr'] or d['errs'] for d in D if d['stepErr'] or d['errs']][:1])
    N=[n for d in D for n in d.get('nights') or []]
    R[t,a].append(dict(downs=sum(d['downs'] for d in D),deaths=sum(d['deathsDay'] for d in D[1:]),boss=sum(n['downs'] for n in N if n['boss']),other=sum(n['downs'] for n in N if not n['boss']),broke=sum(d['st']['broke'] for d in D),nopen=100*sum(d['st']['nopen'] for d in D)/max(1,sum(d['st']['night'] for d in D)),sv=D[-1]['sv']))
for t in ('L9','L15','L20','all'):
    for a in ('old','new'):
        X=[r for k,v in R.items() if k[1]==a and (t=='all' or k[0]==t) for r in v]; n=len(X)
        if n<2: continue
        def ms(k): m=sum(x[k] for x in X)/n; return m,math.sqrt(sum((x[k]-m)**2 for x in X)/(n-1)/n)
        print(t,a,n,'  '.join('%s %.1f±%.1f'%((k,)+ms(k)) for k in X[0]))
