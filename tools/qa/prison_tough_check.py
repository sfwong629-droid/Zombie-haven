"""Blackgate Prison's enemies (Balance chat, the overnight run of 8 Dec; stronghold probe tools/balance/sh_probe2.js): 'tough' is 0.75
(was 1.5, set for the old room plan; with the lever of 3D.278 opening every cell at once a squad left to itself never won).
Checks the number, and that a practice run's Warden has the health that goes with it (860 x 0.75 x the map's own factor).
    python3 tools/qa/prison_tough_check.py"""
import asyncio, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'tests'))
import run_tests as R
from playwright.async_api import async_playwright
JS = """()=>{const S=ZH.S;if(S.sh)S.sh=null;const sq=[];for(let i=0;i<6;i++){const q=ZH.mk('Chk'+i,'Guard',10,0,0,i);q.eq={weapon:'machete',armor:null,head:null,acc:null};q.ammo=99;q.id=81000+i;sq.push(q);}
  S.sv.push(...sq);const r=ZH.startStronghold('prison',sq.map(q=>q.id),{practice:true,lv:10,quiet:true});S.sv=S.sv.filter(q=>!sq.includes(q));if(!r.ok)return {err:r.why};
  const H=S.sh,b=H.zs.find(z=>z.boss),out={tough:ZH.SH_DEFS.prison.tough,planTough:H.plan.tough||1,boss:b&&b.max,name:b&&b.name,others:{clinic:ZH.SH_DEFS.clinic.tough,winter:ZH.SH_DEFS.sh_winter.tough}};S.sh=null;return out}"""
async def main():
    srv, port = R.serve()
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx, pg, errs = await R.open_game(br, port, 'prisontough', None)
        r = await pg.evaluate(JS); await ctx.close(); await br.close()
    srv.shutdown(); print(r); bad = []
    if r.get('err'): bad.append('the practice run did not start: ' + str(r['err']))
    else:
        if r['tough'] != .75: bad.append('tough is %s, expected 0.75' % r['tough'])
        want = round(860 * .75 * r['planTough'])
        if r['boss'] is None or abs(r['boss'] - want) > 1: bad.append("the Warden's health is %s, expected %d" % (r['boss'], want))
        if r['others'] != {'clinic': 1.2, 'winter': 1.4}: bad.append('another stronghold changed: ' + str(r['others']))
    if errs: bad.append('page errors: ' + str(errs[:3]))
    print('FAIL:\n  ' + '\n  '.join(bad) if bad else "ok: the Prison's enemies have half the health and damage they had (tough 0.75)"); sys.exit(1 if bad else 0)
asyncio.run(main())
