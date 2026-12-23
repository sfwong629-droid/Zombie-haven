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
        await pg.evaluate(SETUP,seed); await pg.evaluate(AP); await pg.evaluate("()=>{AP.long=true;AP.finale=false;AP.exp=true;AP.needFarm=true}"); await pg.evaluate('(e)=>{window.ZH_BAL=Object.assign(window.ZH_BAL||{},{empty:+e})}',os.environ.get('EMPTY','0.5'))
        r=await pg.evaluate("""([days,hlp])=>{const S=ZH.S,D=ZH.Wd.DEFS,M=ZH.world,out=[];S.lvl=Math.max(S.lvl,6);const E={};let pw=S.wood||0,pa=S.water,ev=[];
          for(let h=0;h<days*24;h++){const R=ZH.rankConds()||[],u=R.find(r=>r.k==='up'),bl=R.find(r=>r.k==='bld');AP.plan=u&&!u.ok&&bl&&bl.ok?(ZH.hqTier()<2?['hq','hq2']:['hq2']):undefined;
            const w0=S.wood||0,n0=(AP.built||[]).length;let bot=0;
            for(let k=0;k<1000;k+=60){ZH.step(60);ZH.tripUpdate();const a=S.wood||0;AP.tick();bot+=(S.wood||0)-a;__flushTimers();const g=ZHG.guest;if(g&&g.mode==='greet')document.getElementById('infoPanel').classList.remove('show');const w=[...document.querySelectorAll('#eventModal button')].find(b=>b.textContent==='Welcome');if(w)w.click();}
            const a=S.wood||0;AP.hour();bot+=(S.wood||0)-a;ev.push([bot,(S.wood||0)-w0-bot]);
            if(h%24===23){const st=M.buildings.filter(b=>D[b.type].slot);out.push(['d'+S.day,'pop'+ZH.popNow(),'bld'+M.buildings.length,'staffed'+st.filter(b=>b.staff).length+'/'+st.length,'burnt'+M.buildings.filter(b=>b.burnt).length,'wood'+Math.round(S.wood),'botSpent'+Math.round(ev.reduce((x,e)=>x+e[0],0)),'other'+Math.round(ev.reduce((x,e)=>x+e[1],0)),'food'+Math.round(S.food),'water'+Math.round(S.water),'mat'+Math.round(S.mat),(AP.built||[]).slice(-4).join(' '),(()=>{const x=ZH.supplyStats();return 'fNet'+x.fNet.toFixed(1)+' wNet'+x.wNet.toFixed(1)})()]);ev=[];}}
          return {out,types:M.buildings.map(b=>b.type+(b.staff?'*'+b.staff.job[0]:'')).join(' '),jobs:S.sv.map(q=>q.job).join(' ')}}""",[days,hlp])
        print(tag);[print('  ',*o) for o in r['out']];print(r['types'],'|',r['jobs']); await b.close()
asyncio.run(main())
