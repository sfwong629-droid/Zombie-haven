"""Fix C (Balance chat, 5 Dec): when the big horde arrives, its first group fills only what is left under the limit of zombies standing.
With 20 already standing at level 12 (limit 60), the horde's arrival leaves at most 60 standing.   python3 tools/qa/horde_cap_check.py"""
import asyncio, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'tests'))
import run_tests as R
from playwright.async_api import async_playwright
async def main():
    srv, port = R.serve()
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx, pg, errs = await R.open_game(br, port, 'hcap', None)
        r = await pg.evaluate("""()=>{const S=ZH.S;S.lvl=12;S.z.length=0;for(let i=0;i<20;i++)ZH.spawn(null,null,'walker');const before=S.z.filter(z=>z.hp>0&&!z.human).length;
          ZH.hordeStart();const after=S.z.filter(z=>z.hp>0&&!z.human).length;return {before,after,left:S.vanguard&&S.vanguard.left}}""")
        await ctx.close(); await br.close()
    srv.shutdown(); ok = r['before'] == 20 and r['after'] <= 60 and r['after'] > 20 and not errs
    print(r); print('ok: the horde arrives up to the limit of 60 standing, counting who already stands' if ok else 'FAIL'); sys.exit(0 if ok else 1)
asyncio.run(main())
