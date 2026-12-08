"""3D.433 (Balance chat, W292; owner: "Make the trip safer"): a trip loses people half as often on medium (0.5% a person a stage)
and less on high (1.5%); low never kills. Checks the chance a person is lost at each stage, for each risk.
    python3 tools/qa/trip_risk_check.py"""
import asyncio, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'tests'))
import run_tests as R
from playwright.async_api import async_playwright
async def main():
    srv, port = R.serve()
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx, pg, errs = await R.open_game(br, port, 'triprisk', None)
        r = await pg.evaluate("""()=>{const R=ZH.EXP_RISK;return {low:R.low.death,med:R.medium.death,high:R.high.death}}""")
        await ctx.close(); await br.close()
    srv.shutdown(); ok = r['low'] == 0 and r['med'] == .005 and r['high'] == .015 and not errs
    print(r); print('ok: trips lose people less often: medium 0.5%, high 1.5% a person a stage, low never' if ok else 'FAIL'); sys.exit(0 if ok else 1)
asyncio.run(main())
