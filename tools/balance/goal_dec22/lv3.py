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
        r=await pg.evaluate("""([days,hlp])=>{const S=ZH.S,D=ZH.Wd.DEFS,lv=[],W={},M=ZH.world;let L=S.lvl||1,err=null,h=0;const up=()=>M.buildings.filter(b=>!b.burnt&&D[b.type]&&D[b.type].up).length;const l0=L,u0=up(),n0=ZH.popNow(),b0=M.buildings.length;
          for(;h<days*24&&!err;h++){ if((S.lvl||1)%5===0&&!(S.banners||[]).some(b=>!b.used))(S.banners=S.banners||[]).push({route:'civic',day:S.day,used:false}); if(S.lvUp&&S.lvUp.to>4)S.lvUp.left=1; if(!S.lvUp)for(const r of ZH.rankConds()||[])if(!r.ok){const k=(S.lvl||1)+' '+r.name.slice(0,14);W[k]=(W[k]||0)+1;}
            {const w=window.__sh=window.__sh||{};if(S.food<5)w.f=(w.f||0)+1;if(S.water<5)w.w=(w.w||0)+1;}if(hlp){const R=ZH.rankConds()||[],u=R.find(r=>r.k==='up'),bl=R.find(r=>r.k==='bld');AP.plan=u&&!u.ok&&bl&&bl.ok?(ZH.hqTier()<2?['hq','hq2']:['hq2']):undefined;}if(hlp&&h%3===0){const g=(ZH.rankConds()||[]).find(r=>/upgraded/.test(r.name)&&!r.ok);if(g&&M.buildings.filter(b=>b.upg).length<2){const T=M.buildings.filter(b=>!b.upg&&!b.burnt&&D[b.type].next&&ZH.upgradeCheck(b).ok&&ZH.canPay(ZH.bCost(D[D[b.type].next]))&&(()=>{const n=D[D[b.type].next];return n.w*n.h===b.w*b.h})()).sort((a,b)=>(D[a.type].up?1:0)-(D[b.type].up?1:0));if(T[0])ZH.upgradeBuilding(T[0]);}}
            for(let k=0;k<1000;k+=60){try{ZH.step(60);ZH.tripUpdate();AP.tick();}catch(x){err=String(x);break;}__flushTimers();const g=ZHG.guest;if(g&&g.mode==='greet')document.getElementById('infoPanel').classList.remove('show');const w=[...document.querySelectorAll('#eventModal button')].find(b=>b.textContent==='Welcome');if(w)w.click();
              if((S.lvl||1)>L){L=S.lvl;lv.push([+(h/24).toFixed(1),L,ZH.popNow(),M.buildings.length,up()]);}} AP.hour();}
          return {start:[l0,n0,b0,u0],lv,W,end:[S.lvl,ZH.popNow(),M.buildings.length,up()],res:[S.wood,S.mat,S.stone].map(x=>Math.round(x||0)),hq:ZH.hqTier(),hqWhy:(()=>{const b=M.buildings.find(b=>D[b.type].role==='hq');return b&&ZH.upgradeCheck(b).why})(),short:window.__sh,fallen:(S.fallen||[]).length,left:S.left||0,err}}""",[days,hlp])
        print(tag,os.path.basename(start),seed,json.dumps(r),e[:1],flush=True); await b.close()
asyncio.run(main())
