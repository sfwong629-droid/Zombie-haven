"""tools/qa/test_town_walls_check.py: the test towns' walls (owner, 22 Dec, on the level 20 town: "they don't even use like the higher tier wall").
From the Lodge up every town in assets/testtowns is sealed, whole, built of the best wall it has unlocked (Log Palisade with the Lodge; Electric Fence with
the Fort and power), and has gates a person can walk out through. Needs no server: python3 tools/qa/test_town_walls_check.py. Exit 0 ok, 1 a check failed."""
import asyncio, collections, json, os, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); sys.path.insert(0, os.path.join(ROOT, 'tests'))
import run_tests as R
from playwright.async_api import async_playwright
LOOK = """()=>{const Z=ZH,W=Z.world,Wd=Z.Wd,B=Wd.BUILD,s=Wd.nearestWalkable(W,(B.x0+B.x1)>>1,(B.y0+B.y1)>>1,false),seen=new Set([s.x+','+s.y]),q=[s];let out=false;
  while(q.length&&!out){const c=q.pop();if(!c.x||!c.y||c.x===Wd.COLS-1||c.y===Wd.ROWS-1)out=true;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=c.x+dx,y=c.y+dy,k=x+','+y;if(!seen.has(k)&&Wd.inMap(x,y)&&Wd.walkable(W,x,y)&&Wd.stepOk(W,c.x,c.y,x,y)){seen.add(k);q.push({x,y});}}}
  return{tier:Z.hqTier(),power:Z.S.power,sealed:Wd.perimeter(W).sealed,out,broken:[...W.edges.values()].filter(e=>e.broken).length};}"""


async def main():
    srv, port = R.serve(); bad = 0; d = os.path.join(ROOT, 'assets', 'testtowns')
    async with async_playwright() as p:
        br = await p.chromium.launch()
        for t in json.load(open(os.path.join(d, 'index.json')))['towns']:
            sv = json.load(open(os.path.join(d, t['file'])))['save']; put = json.dumps({**sv, 'sid': 'import', 'time': int(time.time() * 1000)})
            ctx, pg, errs = await R.open_game(br, port, 'ttw%d' % t['lvl'], "try{localStorage.setItem('zombieHavenR1'," + json.dumps(put) + ")}catch(e){}")
            r = await pg.evaluate(LOOK); await ctx.close(); kinds = collections.Counter(e[3] for e in sv['edges'])
            best = 'efence' if r['tier'] >= 3 and r['power'] else 'metal' if r['tier'] >= 3 else 'palisade' if r['tier'] >= 2 else 'wood'
            ok = r['out'] and not errs and (r['tier'] < 2 or (r['sealed'] and not r['broken'] and kinds['gate'] and set(kinds) == {best, 'gate'}))
            bad += not ok; print('ok  ' if ok else 'FAIL', 'level', t['lvl'], dict(kinds), r, errs[:1])
        await br.close()
    srv.shutdown(); sys.exit(1 if bad else 0)
asyncio.run(main())
