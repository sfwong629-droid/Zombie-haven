"""3D.432 (Balance chat, W292 fix B): someone brought down by a zombie up close gets bite fever 1 time in 10 (was 1 in 4).
Rolls 4000 bites on a person and expects 7 to 13% fevers; the immune one and the first two days still never get one.
    python3 tools/qa/fever_odds_check.py"""
import asyncio, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'tests'))
import run_tests as R
from playwright.async_api import async_playwright
async def main():
    srv, port = R.serve()
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx, pg, errs = await R.open_game(br, port, 'fevodds', None)
        r = await pg.evaluate("""()=>{const S=ZH.S,q=S.sv[1];S.day=5;let n=0;const N=4000;
          for(let i=0;i<N;i++){q.hitBy={t:ZH.tick,h:false,d:1};q.fever=null;q.bit=false;if(ZH.feverRoll(q))n++;}
          q.immune=true;let im=0;for(let i=0;i<500;i++){q.hitBy={t:ZH.tick,h:false,d:1};if(ZH.feverRoll(q))im++;}q.immune=false;
          S.day=2;let early=0;for(let i=0;i<500;i++){q.hitBy={t:ZH.tick,h:false,d:1};if(ZH.feverRoll(q))early++;}
          return {share:n/N,im,early}}""")
        await ctx.close(); await br.close()
    srv.shutdown(); ok = .07 <= r['share'] <= .13 and r['im'] == 0 and r['early'] == 0 and not errs
    print(r); print('ok: 1 bite in 10 becomes a fever; never the immune one, never before day 3' if ok else 'FAIL'); sys.exit(0 if ok else 1)
asyncio.run(main())
