import json,glob,statistics as st,sys
def load(d):
    out={}
    for f in sorted(glob.glob(f'/tmp/study/{d}/s*.jsonl')):
        out[f]=[json.loads(l) for l in open(f)]
    return out
def summ(name,runs,maxday=None):
    R=[]
    for f,days in runs.items():
        if maxday: days=[x for x in days if x['day']<=maxday]
        hrs=[h for x in days for h in (x.get('st') or {}).get('hrs',[])]
        dayh=[h for h in hrs if 7<=h['h']<=19 and True]
        # skip game day 1
        dayh2=[h for x in days if x['day']>=3 for h in (x.get('st') or {}).get('hrs',[]) if 7<=h['h']<=19]
        nighth=[h for x in days if x['day']>=3 for h in (x.get('st') or {}).get('hrs',[]) if h['h']>=21 or h['h']<=5]
        arrD=sum(sum(x['spawn'].values()) for x in days); arrN=sum(sum(x['night'].values()) for x in days)
        hordes=[h for x in days for h in x.get('hordes',[])]
        lvlh=[h for h in hordes if h.get('lvlBoss')]
        dirlog=[l for x in days for l in ((x.get('st') or {}).get('dir') or {}).get('log',[])]
        rushes=[l for l in dirlog if l['k']=='rush']
        dhdays=len({x['day'] for x in days for h in (x.get('st') or {}).get('hrs',[]) if h.get('dh')})
        rushdays=len({x['day'] for x in days for h in (x.get('st') or {}).get('hrs',[]) if h.get('rush')==2})
        nd=len(days)
        R.append(dict(run=f.split('/')[-1],days=nd,lvl=days[-1]['lvl'],people=days[-1].get('sv'),deaths=sum(x.get('deathsDay',0) for x in days),downs=sum(x.get('downs',0) for x in days),
          dayHoursWithZ=round(100*sum(1 for h in dayh2 if h['c']>0)/max(1,len(dayh2))),nightHoursWithZ=round(100*sum(1 for h in nighth if h['c']>0)/max(1,len(nighth))),
          arrDayPerDay=round(arrD/nd,1),arrNightPerDay=round(arrN/nd,1),bossEvents=len(hordes),levelHordes=len(lvlh),hordeSizes=[h['n'] for h in lvlh],
          rushes=len(rushes),rushSizes=[r['n'] for r in rushes],dayHordeDays=dhdays,
          peakDay=max(x.get('peak',0) for x in days),peakNight=max(x.get('peakNight',0) for x in days),msPerDay=round(st.mean(x.get('ms',0) for x in days)),
          errs=sum(1 for x in days if x.get('stepErr')), issues=sum(len(x.get('issues',[])) for x in days)))
    print('==',name)
    for r in R: print(json.dumps(r))
    return R
md=int(sys.argv[1]) if len(sys.argv)>1 else None
b=summ('base',load('base'),md); d=summ('dir',load('dir'),md)
