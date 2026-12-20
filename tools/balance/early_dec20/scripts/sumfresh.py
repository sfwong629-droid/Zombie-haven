import json,glob,sys,os,statistics as st
def load(f): return [json.loads(x) for x in open(f)]
rows=[]
for pat in sys.argv[1:]:
  for f in sorted(glob.glob(pat)):
    L=load(f)
    if not L: continue
    lodge=next((x['day'] for x in L if 'hq2' in x.get('btypes',{}) or 'hq3' in x.get('btypes',{})),None)
    lv={}
    for x in L:
      lv.setdefault(x['lvl'],x['day'])
    deaths=sum(x.get('deathsDay',0) for x in L); downs=sum(x.get('downs',0) for x in L)
    w=[x.get('wood',0) for x in L]
    zero=sum(1 for x in w if x<3)
    rows.append((f,len(L),lodge,lv.get(3),lv.get(4),lv.get(5),lv.get(6),deaths,downs,L[-1]['sv'],L[-1].get('left',0),zero,round(st.mean(w),1),L[-1]['lvl']))
print('file days lodgeDay L3 L4 L5 L6 deaths downs pop left woodLow<3days meanWood lvlEnd')
for r in rows: print(*r)
