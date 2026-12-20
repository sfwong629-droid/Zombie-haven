import asyncio,sys,os,json
sys.path.insert(0,'/home/user/zombie-haven/tests'); import run_tests as R
from playwright.async_api import async_playwright
async def main():
  srv,port=R.serve()
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx,pg,errs=await R.open_game(b,port,'probe')
    r=await pg.evaluate(sys.argv[1]); print(r if isinstance(r,str) else json.dumps(r,indent=0)[:20000]); await b.close()
  srv.shutdown()
asyncio.run(main())
