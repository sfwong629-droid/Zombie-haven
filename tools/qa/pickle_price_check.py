"""Fix A (Balance chat, 5 Dec): a jar of pickles is paid in scrap. With Greenwater warm, 10 scrap buys a jar and leaves 7;
two jars a day at most; with 2 scrap nothing is bought.   python3 tools/qa/pickle_price_check.py"""
import asyncio, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'tests'))
import run_tests as R
from playwright.async_api import async_playwright
async def main():
    srv, port = R.serve()
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx, pg, errs = await R.open_game(br, port, 'pkprice', None)
        r = await pg.evaluate("""()=>{const S=ZH.S;S.fac=S.fac||{};S.fac.green=Object.assign(S.fac.green||{},{met:true,att:40});S.pickles=0;S.mat=10;const o={};
          o.a=ZH.buyPickles();o.p1=S.pickles;o.m1=S.mat;ZH.buyPickles();ZH.buyPickles();o.p2=S.pickles;S.day+=1;S.mat=2;o.c=ZH.buyPickles();o.p3=S.pickles;return o}""")
        await ctx.close(); await br.close()
    srv.shutdown(); ok = r['a'] and r['p1'] == 1 and r['m1'] == 7 and r['p2'] == 2 and not r['c'] and r['p3'] == 2 and not errs
    print(r); print('ok: a jar of pickles costs 3 scrap, two a day' if ok else 'FAIL'); sys.exit(0 if ok else 1)
asyncio.run(main())
