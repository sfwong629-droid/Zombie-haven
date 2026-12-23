# python3 lv.py ROOT TAG START(json|fresh) SEED DAYS HELP(0/1) : level pace; waits for levels 5+ skipped
import asyncio,sys,json,os
root,tag,start,seed,days,hlp=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6])
sys.path.insert(0,'/home/user/zombie-haven/tests'); import run_tests as R; R.ROOT=root
from playwright.async_api import async_playwright
Z='/home/user/zombie-haven/'
SETUP=open(Z+'tools/balance/long_study.py').read().split('SETUP = """')[1].split('"""')[0]; AP=open('/home/user/pop/ap2.js').read()
async def main():
    srv,port=R.serve()
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--no-sandbox'])
        init=None
        if start!='fresh':
            import time; bk=json.load(open(start)); sv=json.dumps({**(bk.get('save') or bk),'sid':'import','time':int(time.time()*1000)})
            init="try{if(!sessionStorage.getItem('zhPut')){localStorage.setItem('zombieHavenR1',"+json.dumps(sv)+");localStorage.setItem('zhSlot','1');sessionStorage.setItem('zhPut','1');}}catch(e){}"
        c,pg,e=await R.open_game(b,port,'lv%d'%seed,init)
        await pg.evaluate(SETUP,seed); await pg.evaluate(AP); await pg.evaluate("()=>{AP.long=true;AP.finale=false;AP.exp=true;AP.needFarm=true}"); await pg.evaluate('(e)=>{if(e!=="ramp")window.ZH_BAL=Object.assign(window.ZH_BAL||{},{empty:+e})}',os.environ.get('EMPTY','0.5')); await pg.evaluate('([o,f])=>{const D=ZH.Wd.DEFS;for(const x of o.split(",").filter(Boolean)){const [k,v]=x.split("="),[t,p]=k.split(".");if(t==="S"){if(f)ZH.S[p]=+v;}else D[t][p]=+v;}}',[os.environ.get('OUT',''),start=='fresh'])
        r=await pg.evaluate("""([days,N,NM])=>{const S=ZH.S,D=ZH.Wd.DEFS,M=ZH.world;S.kids=[];S.sv.length=Math.min(24,S.sv.length);S.sv.forEach((q,i)=>q.i=i);const E=['generator','pump','greenhouse','ammofactory','watertower'];
          let el=M.buildings.filter(b=>D[b.type].daily);const seq=['generator','pump','generator','watertower','ammofactory','generator','pump','generator'];let k=0;
          for(const b of [...M.buildings].reverse()){if(el.length>=N)break;if(D[b.type].slot&&['scrap','lumber','quarry','water','fuel','ammo','pallet'].includes(D[b.type].fam)&&b.w*b.h===1){if(b.staff)b.staff.post=null;b.staff=null;b.type=seq[k++%8];el.push(b);}}
          while(el.length>N){const b=el.pop();M.buildings.splice(M.buildings.indexOf(b),1);}
          const ms=S.sv.filter(q=>q.job==='Mechanic');ms.slice(NM).forEach(q=>q.job='Guard');for(const q of S.sv)if(S.sv.filter(x=>x.job==='Mechanic').length<NM&&q.job==='Civilian')q.job='Mechanic';for(const q of S.sv)if(q.job==='Engineer'||q.job==='Civilian')q.job='Scavenger';if(S.sv.filter(x=>x.job==='Mechanic').length<NM)S.sv.find(q=>q.job==='Scavenger').job='Mechanic';
          for(const q of S.sv){if(q.post&&!0)q.post=q.post;}for(const b of el){b.chk=S.day*24+S.hour-19;}ZH.autoStaff();const Q=S.sv.filter(q=>q.job==='Mechanic');const out=[];let t={un:0,all:0,go:0,ck:0,wk:0,n:0};
          for(let h=0;h<days*24;h++){S.fuel=Math.max(S.fuel,20);S.food=Math.max(S.food,60);S.water=Math.max(S.water,60);for(let k=0;k<1000;k+=20){ZH.step(20);t.n++;for(const q of Q){if(q.purpose==='check-go'&&q.mode==='walk')t.go++;if(q.purpose==='check'&&q.mode==='wait')t.ck++;if(q.mode==='work')t.wk++;}if(k%60===0){ZH.tripUpdate();__flushTimers();for(const b of document.querySelectorAll('#eventModal button'))if(/Turn away|OK|Later/.test(b.textContent)){b.click();break;}}}
            for(const b of el){t.all++;if(!ZH.checkOk(b))t.un++;}
            if(S.hour===20){out.push([S.day,Q.map(q=>q.name+' '+ZH.checksToday(q)+' '+q.mode+' hp'+Math.round(q.hp)).join(', ')]);}}
          return {el:el.map(b=>b.type).join(' '),out,un:(t.un/t.all*100).toFixed(1)+'% hours unchecked',hoursADay:{walk:(t.go/t.n*24).toFixed(1),check:(t.ck/t.n*24).toFixed(1),otherwork:(t.wk/t.n*24).toFixed(1)}}}""",[days,hlp,int(os.environ.get('NM','1'))])
        print(tag,json.dumps(r),e[:1]); await b.close()
asyncio.run(main())
