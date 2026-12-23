# python3 lv.py ROOT TAG START(json|fresh) SEED DAYS HELP(0/1) : level pace; waits for levels 5+ skipped
import asyncio,sys,json,os
root,tag,start,seed,days,hlp=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6])
sys.path.insert(0,'/home/user/zombie-haven/tests'); import run_tests as R; R.ROOT=root
from playwright.async_api import async_playwright
Z='/home/user/zombie-haven/'
SETUP=open(Z+'tools/balance/long_study.py').read().split('SETUP = """')[1].split('"""')[0]; AP=open(Z+'tools/balance/ap.js').read()
async def main():
    srv,port=R.serve()
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args=['--no-sandbox'])
        init=None
        if start!='fresh':
            import time; bk=json.load(open(start)); sv=json.dumps({**(bk.get('save') or bk),'sid':'import','time':int(time.time()*1000)})
            init="try{if(!sessionStorage.getItem('zhPut')){localStorage.setItem('zombieHavenR1',"+json.dumps(sv)+");localStorage.setItem('zhSlot','1');sessionStorage.setItem('zhPut','1');}}catch(e){}"
        c,pg,e=await R.open_game(b,port,'lv%d'%seed,init)
        await pg.evaluate(SETUP,seed); await pg.evaluate(AP); await pg.evaluate("()=>{AP.long=true;AP.finale=false;AP.exp=true}")
        for part in range(days//5):
         r=await pg.evaluate("""([days,beds])=>{const S=ZH.S,D=ZH.Wd.DEFS,M=ZH.world,out=[];let err=null;if(beds>1&&!window.__bd&&(window.__bd=1))for(const k in D)if(D[k].cap&&D[k].role==='house'||['tent','cabin','stonehouse'].includes(k))D[k].cap=(D[k].cap||2)*beds;
          let sf=0,sw=0,ms=0,join=0;const src=()=>{const c={};for(const q of S.sv)c[q.src||'start']=(c[q.src||'start']||0)+1;return c};
          for(let h=0;h<days*24&&!err;h++){ if(S.lvUp&&S.lvUp.to>4)S.lvUp.left=1; const t0=performance.now();
            for(let k=0;k<1000;k+=60){try{ZH.step(60);ZH.tripUpdate();AP.tick();}catch(x){err=String(x&&x.stack||x);break;}__flushTimers();const g=ZHG.guest;if(g&&g.mode==='greet')document.getElementById('infoPanel').classList.remove('show');const w=[...document.querySelectorAll('#eventModal button')].find(b=>b.textContent==='Welcome');if(w)w.click();}
            ms+=performance.now()-t0;AP.hour();if(S.food<10)sf++;if(S.water<10)sw++;
            if(h%120===119){out.push([S.day,'L'+S.lvl,'pop'+ZH.popNow(),'kids'+(S.kids||[]).length,'beds'+ZH.bedCount(),'fd'+Math.round(S.food),'wt'+Math.round(S.water),'shortF'+sf,'shortW'+sw,'ms/h'+Math.round(ms/120),'dead'+(S.fallen||[]).length,'left'+(S.left||0),'mood'+Math.round(S.sv.reduce((a,q)=>a+(q.sat||0),0)/Math.max(1,S.sv.length))]);sf=sw=ms=0;}}
          return {out,src:src(),born:S.born||0,grown:S.grown||0,err}}""",[5,hlp])
         print(tag,os.path.basename(start),'beds x'+str(hlp),'seed',seed,'born',r['born'],'grown',r['grown'],r['src'],r['err'],e[:1]);[print('   ',' '.join(map(str,o))) for o in r['out']]; sys.stdout.flush()
        await b.close()
asyncio.run(main())
