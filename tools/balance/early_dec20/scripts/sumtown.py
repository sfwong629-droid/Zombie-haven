import json,glob,sys,os,collections,statistics as st
# sumtown.py DIR [DIR...]: group runs by town-player; per run deaths, downs, left, boss-night downs
G=collections.defaultdict(list)
for d in sys.argv[1:]:
  for f in glob.glob(d+'/*/s*.jsonl'):
    run=os.path.basename(os.path.dirname(f)); T,P,S=run.split('-')
    L=[json.loads(x) for x in open(f)]
    if len(L)<3: continue
    deaths=sum(x.get('deathsDay',0) for x in L); downs=sum(x.get('downs',0) for x in L)
    bossd=sum(n['downs'] for x in L for n in x.get('nights',[]) if n['boss']); bossn=sum(1 for x in L for n in x.get('nights',[]) if n['boss'])
    nights=[n for x in L for n in x.get('nights',[]) if not n['boss']]; quiet=sum(1 for n in nights if n['downs']==0)
    hordes=[h for x in L for h in x.get('hordes',[])]
    G[(os.path.basename(d),T,P)].append(dict(days=len(L),deaths=deaths,downs=downs,left=L[-1].get('left',0),pop=f"{L[0]['sv']}>{L[-1]['sv']}",lvl=f"{L[0]['lvl']}>{L[-1]['lvl']}",bossN=bossn,bossDowns=bossd,quiet=f"{quiet}/{len(nights)}",hordeN=[h['n'] for h in hordes],food=L[-1]['food']))
for k in sorted(G):
  R=G[k]; n=len(R); days=sum(r['days'] for r in R)
  print(k,'runs',n,'days',days,'| deaths/10d %.2f'%(10*sum(r['deaths'] for r in R)/days),'downs/10d %.1f'%(10*sum(r['downs'] for r in R)/days),'runs w/death',sum(1 for r in R if r['deaths']),'| boss nights',sum(r['bossN'] for r in R),'downs on them',sum(r['bossDowns'] for r in R),'| quiet ordinary nights',sum(int(r['quiet'].split('/')[0]) for r in R),'/',sum(int(r['quiet'].split('/')[1]) for r in R),'| left',sum(r['left'] for r in R))
  for r in R: print('   ',r)
