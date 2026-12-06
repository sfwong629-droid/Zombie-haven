"""Balance chat, 5 Dec: does the balance bot really play the story systems of 3D.411 to 3D.422?
    python3 tools/balance/story_bot_check.py
Checks, on a new town with the bot loaded: (1) a person with bite fever gets a jar of pickles, bought from Greenwater;
(2) with no pickles, medicine instead; (3) a body is seen to and does not get up; (4) the bot's wall ring stands on the lines between tiles
(walls on edges, none on tiles); (5) the food setting is fresh first. The game is not changed."""
import asyncio, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'tests'))
import run_tests as R
R.ROOT = os.environ.get('ZROOT', R.ROOT)
from playwright.async_api import async_playwright
AP = open(os.path.join(R.ROOT, 'tools', 'balance', 'ap.js')).read()

async def main():
    srv, port = R.serve(); bad = 0
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx, pg, errs = await R.open_game(br, port, 'storybot', None)
        await pg.evaluate(AP); await pg.evaluate("()=>{AP.exp=false;AP.long=true}")
        r = await pg.evaluate("""()=>{const S=ZH.S,o={};S.fac=S.fac||{};S.fac.green=Object.assign(S.fac.green||{},{met:true,att:40});S.parts=20;S.pickles=0;S.meds=0;
          const q=S.sv[1];q.fever={d:1,day:S.day};AP.tick();o.pkOk=ZH.pickleOk();o.pick=!!q.fever.pick;o.bought=AP.x.pkBought;
          const q2=S.sv[2];S.parts=0;S.pickles=0;S.meds=3;q2.fever={d:1,day:S.day};AP.tick();o.med=!!q2.fever.med&&!q2.fever.pick;
          for(const z of S.z)z.hp=0;const b={id:++S.seq,name:'Test Body',w:{...S.sv[0].w},t:S.day*24+S.hour+3};(S.bodies=S.bodies||[]).push(b);AP.tick();o.seen=!!b.by;
          ZH.step(60*60*5);ZH.bodyTick();o.left=(S.bodies||[]).length;o.risen=S.z.filter(z=>z.turned&&z.hp>0).length;
          o.eat=ZH.eatMode();return o}""")
        print(r)
        def ok(c, m):
            nonlocal bad
            print(('ok   ' if c else 'FAIL ') + m); bad += 0 if c else 1
        ok(r['pkOk'] and r['pick'] and r['bought'] >= 1, 'a person with bite fever gets a jar of pickles, bought from Greenwater')
        ok(r['med'], 'with no pickles and no parts, the bot gives medicine instead')
        ok(r['seen'] and r['left'] == 0 and r['risen'] == 0, 'a body is seen to and nobody gets up')
        ok(r['eat'] == 'fresh', 'the food setting is fresh first')
        w = await pg.evaluate("""()=>{const S=ZH.S,W=ZH.world;S.wood=400;S.mat=400;S.stone=200;S.rank=Math.max(S.rank,2);
          AP.walls(0);return {edges:W.edges?W.edges.size:0,tiles:W.walls.size,on:ZH.edgeOn(),sealed:ZH.Wd.perimeter(W).sealed}}""")
        print(w)
        ok(w['on'] and w['edges'] > 20 and w['tiles'] == 0, 'the bot builds its wall ring on the lines between tiles (%d pieces, %d tile walls)' % (w['edges'], w['tiles']))
        ok(not errs, 'no page errors %s' % errs[:1])
        await ctx.close(); await br.close()
    srv.shutdown(); print('ALL OK' if not bad else '%d FAILED' % bad); sys.exit(1 if bad else 0)
asyncio.run(main())
