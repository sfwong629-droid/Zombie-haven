import json,glob,os,collections
FJ=('Guard','Police Officer','Scavenger')
R=collections.defaultdict(lambda: collections.Counter())
for d in sorted(glob.glob('/home/user/nr/out/L*-*-*-*')+glob.glob('/home/user/nr/out2/L*-*-*-*')):
    if d.endswith('.log'): continue
    T,P,A,SD=os.path.basename(d).split('-')
    if 'out2' in d: A='all'
    elif A=='on': A='rules'
    js=glob.glob(d+'/s*.jsonl'); en=glob.glob(d+'/s*_end.json')
    if not js or not en: continue
    days=[json.loads(l) for l in open(js[0])]
    if len(days)<8: continue
    days=days[-8:]
    e=json.load(open(en[0])); d0=days[0]['day']
    k=(T,P,A); c=R[k]; c['runs']+=1; c['days']+=len(days)
    for x in e['downs']:
        night=x['h']>=20 or x['h']<6; job=x['who'].rsplit(' ',1)[0]; f=job in FJ
        c['downs']+=1; c['fighter']+=f; c['night']+=night; c['out']+= (not x['inTown']); c['fNightOut']+= f and night and not x['inTown']
        c['retreat']+= any(w in x['was'] for w in ('Cornered','Badly hurt','hide','fight is lost'))
        c['worker']+= not f; c['scav']+= job=='Scavenger'
    c['deaths']+=sum(1 for x in e['deaths'] if not (x['d']==d0 and x['h']<=12 and T=='L15'))
    for x in days:
        st=x.get('st') or {}
        for i,v in enumerate(st.get('dcrowd',[])): c['dc%d'%i]+=v
        for i,v in enumerate(st.get('crowd',[])): c['cr%d'%i]+=v
        c['fN']+=st.get('fN',0); c['fOut']+=st.get('fOut',0); c['fAlone']+=st.get('fAlone',0)
    c['kills']+=0
    c['lvl']+=days[-1]['lvl']-days[0]['lvl']
print('town player arm | runs days | downs/10d deaths/10d | fighter% night% outside% retreat% | worker downs scav downs | night fight-hours: outside% alone% | levels gained')
for k in sorted(R):
    c=R[k]; n=c['downs'] or 1; per=10/c['days']
    print(k, c['runs'], c['days'], '|', round(c['downs']*per,1), round(c['deaths']*per,1), '|', *(round(100*c[x]/n) for x in ('fighter','night','out','retreat')), '|', c['worker'], c['scav'], '|', round(100*c['fOut']/max(1,c['fN'])), round(100*c['fAlone']/max(1,c['fN'])), c['fN'], '|', c['lvl'])

print('\ncrowd within 4 tiles: share of fight time [1,2-3,4-6,7+] | share of downs')
for k in sorted(R):
    c=R[k]; cr=[c['cr%d'%i] for i in range(4)]; dc=[c['dc%d'%i] for i in range(4)]
    if sum(dc): print(k,[round(100*x/max(1,sum(cr))) for x in cr],[round(100*x/sum(dc)) for x in dc], sum(dc))
