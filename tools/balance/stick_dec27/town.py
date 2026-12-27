import json,collections,sys
G=collections.defaultdict(list)
for f in sys.argv[1:]:
 for l in open(f):
  r=json.loads(l)
  if 'fail' in r: print(r['town'],r['arm'],r['fail'][:200]);continue
  b='1-5' if r['lv']<=5 else '7-12' if r['lv']<=12 else '15-20'
  for k in (b,'all'): G[(k,r['arm'].split(':')[0],r['arm'].split(':')[1])].append(r)
for k,L in sorted(G.items()): n=len(L); f=lambda k:sum(x.get(k) or 0 for x in L)/n; print('%-6s %-6s %-6s'%k,n,'boss %3d%%'%(100*sum(x['bossDead'] is not None for x in L)/n),'downs %.2f fallen %.2f kills %.0f wound %.1f hp %.2f bldg %.1f meds %.1f'%tuple(f(k) for k in 'downs fallen kills wound hp everB meds'.split()))
