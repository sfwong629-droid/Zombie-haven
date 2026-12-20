# python3 regear.py in.json out.json : a quiet spell where the player builds the Workshop and crafts better weapons with the scrap the town has
import asyncio, sys, os, json, time
sys.path.insert(0, '/home/user/adb/tests'); import run_tests as R
from playwright.async_api import async_playwright
AP = open('/home/user/adb/tools/balance/ap.js').read()
async def main():
    src, dst = sys.argv[1], sys.argv[2]; srv, port = R.serve()
    bk = json.load(open(src)); sv = json.dumps({**(bk.get('save') or bk), 'sid': 'import', 'time': int(time.time() * 1000)})
    init = "try{if(!sessionStorage.getItem('zhPut')){localStorage.setItem('zombieHavenR1'," + json.dumps(sv) + ");localStorage.setItem('zhSlot','1');sessionStorage.setItem('zhPut','1');}}catch(e){}"
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx, pg, errs = await R.open_game(br, port, 'regear', init)
        await pg.evaluate(AP); await pg.evaluate("()=>{AP.long=true;AP.finale=false;AP.off=new Set(['all']);}")
        r = await pg.evaluate("""()=>{const Z=ZH,S=Z.S,W=Z.world,D=Z.DEFS;const log=[];const hasWS=()=>W.buildings.some(b=>b.type==='workshop');
          
          log.push('workshop '+hasWS()+' day '+S.day);
          const lvl=S.lvl||1,want=lvl>=12?32:lvl>=7?27:20,FIGHT=['Guard','Police Officer','Scavenger','Soldier'],CR=['sledge','katana','axe','crossbow','shotgun','rifle','spear','nailbat'];
          const atk=q=>(Z.ITEMS[(q.eq||{}).weapon]||{}).atk||0; let made=0;
          for(let k=0;k<60;k++){const w=S.sv.filter(q=>atk(q)<want).sort((a,b)=>(FIGHT.includes(b.job)-FIGHT.includes(a.job))||atk(a)-atk(b))[0]; if(!w)break; let ok=false;
            const rot=CR.slice(k%CR.length).concat(CR.slice(0,k%CR.length)); for(const id of rot){if(Z.ITEMS[id].atk<=atk(w)||S.mat<Math.ceil(Z.ITEMS[id].cost*1.3)+1+60)continue; if(Z.craft(id)){Z.equip(w,id);made++;ok=true;break;}} if(!ok)break;}
          log.push('crafted '+made+' scrap left '+Math.round(S.mat)); const c={}; for(const q of S.sv){const k=(q.eq||{}).weapon||'none';c[k]=(c[k]||0)+1;} log.push(JSON.stringify(c)); return log;}""")
        print(r)
        t = await pg.evaluate("()=>{ZH.saveGame&&ZH.saveGame();return ZH.backupText?ZH.backupText((ZH.SLOT||1)-1):null}")
        open(dst, 'w').write(t); print('errs', errs[:3]); await br.close()
    srv.shutdown()
asyncio.run(main())
