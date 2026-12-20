import json,sys,collections
p=json.load(open(sys.argv[1])); n={x['id']:x for x in p['nodes']}
self=collections.Counter(); tot=collections.Counter()
par={}
for x in p['nodes']:
    for c in x.get('children',[]): par[c]=x['id']
def name(x): cf=x['callFrame']; return f"{cf['functionName'] or '(anon)'} {cf['url'].split('/')[-1].split('?')[0]}:{cf['lineNumber']+1}"
for sid,dt in zip(p['samples'],p['timeDeltas']):
    self[name(n[sid])]+=dt
    seen=set(); i=sid
    while i in n:
        k=name(n[i])
        if k not in seen: tot[k]+=dt; seen.add(k)
        i=par.get(i)
N=int(sys.argv[2]) if len(sys.argv)>2 else 25
T=sum(p['timeDeltas'])
print('total ms',T/1000)
print('--- self'); [print(f"{v/1000:9.1f} {k}") for k,v in self.most_common(N)]
print('--- inclusive'); [print(f"{v/1000:9.1f} {k}") for k,v in tot.most_common(N)]
