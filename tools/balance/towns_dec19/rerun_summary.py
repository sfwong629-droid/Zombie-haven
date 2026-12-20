import json,glob,os,sys
rows=[]
for d in sorted(glob.glob(sys.argv[1]+'/L*-*-*')):
    if d.endswith('.log'): continue
    fs=glob.glob(d+'/s*.jsonl')
    if not fs: continue
    days=[json.loads(l) for l in open(fs[0])]
    if len(days)<20: continue
    T,P,A=os.path.basename(d).split('-')
    hordes=[h for x in days for h in x.get('hordes',[])]
    dirlog=[l for x in days for l in ((x.get('st') or {}).get('dir') or {}).get('log',[])]
    rushes=[l for l in dirlog if l['k']=='rush']
    hrs=[h for x in days for h in (x.get('st') or {}).get('hrs',[]) if 7<=h['h']<=19]
    e0=days[0]; e1=days[-1]
    rows.append(dict(town=T,player=P,arm=A,deaths=sum(x.get('deathsDay',0) for x in days),downsPerDay=round(sum(x.get('downs',0) for x in days)/len(days),1),
      ppl=f"{e0.get('sv')}->{e1.get('sv')}",lvl=f"{e0['lvl']}->{e1['lvl']}",crowd=len(hordes),bigHorde=[h['n'] for h in hordes if h.get('lvlBoss')],rush=len(rushes),
      dayZ=round(100*sum(1 for h in hrs if h['c']>0)/max(1,len(hrs))),peakDay=max(x.get('peak',0) for x in days),peakNight=max(x.get('peakNight',0) for x in days),
      burnt=max(x.get('burnt',0) or 0 for x in days),wallHp=e1.get('wallHp'),food=e1.get('food'),mat=e1.get('mat')))
for r in sorted(rows,key=lambda r:(r['town'],r['player'],r['arm'])): print(r)
