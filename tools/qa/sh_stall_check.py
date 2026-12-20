"""Stronghold stall check (overnight bug hunt, 20 Dec 2026). The whole-game bug sweep (bug_sweep.py seed 41) sent a squad into Blackgate
Prison on day 221 and it never came home: the town played on with 4 people short for 48 game days ("a stronghold fight longer than a game
day"). Cause: the balance bot (tools/balance/ap.js) starts strongholds with the old self-led squad ({auto: true}); that squad walks the
route yard > cell block > Warden's yard, but the Warden's gate only opens from the control room's lever (or a bomb), which is off the route,
and the bot never gave that order nor fell back. In the real game the squad is led by the player and ↩ Fall back is always there.

This check plays a level-12 test town (assets/testtowns/L12.json: control room open, no bombs, as in seed 41), lets the bot send its squad
into Blackgate Prison and drive it, and fails if the fight is still running after 12 minutes of fight time.

    python3 tools/qa/sh_stall_check.py [BACKUP.json]      (NO_ORDERS=1: the bot gives no orders, so only its fall-back can end the fight)
"""
import asyncio, sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'tests')); import run_tests as R
from playwright.async_api import async_playwright
_src = open(os.path.join(ROOT, 'tools', 'balance', 'long_study.py')).read().replace('asyncio.run(main())', '')
LS = {'__file__': os.path.join(ROOT, 'tools', 'balance', 'long_study.py')}; exec(compile(_src, 'long_study.py', 'exec'), LS)
LIMIT = 60 * 60 * 12   # fight ticks (H.t): the bot gives up at 9 minutes, then the walk out takes at most 20 s

async def main():
    bk = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'assets', 'testtowns', 'L12.json')
    b = json.load(open(bk)); sv = b.get('save') or b; t_ = sv.get('time') or 1.8e12
    save = json.dumps({**sv, 'sid': 'import', 'time': t_})
    srv, port = R.serve()
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        await ctx.add_init_script("(()=>{const n0=%d,p0=performance.now();Date.now=()=>n0+Math.round(performance.now()-p0);})();" % t_)
        await ctx.add_init_script("try{if(!sessionStorage.getItem('zhPut')){localStorage.setItem('zombieHavenR1'," + json.dumps(save) + ");localStorage.setItem('zhSlot','1');sessionStorage.setItem('zhPut','1');}}catch(e){}")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'http://127.0.0.1:{port}/index.html?test=shstall&nocut=1')
        await pg.wait_for_function('window.ZH && ZH.S && ZH.S.sv.length > 0', timeout=30000)
        await pg.evaluate("()=>{window.requestAnimationFrame=()=>0}")
        await pg.evaluate(LS['SETUP'], 41); await pg.evaluate("()=>{__awayMs=-ZH.tick*1000/60}")
        await pg.evaluate(LS['AP'])
        start = await pg.evaluate("""()=>{const S=ZH.S; S.shTryDay={}; const sq=ZH.expAutoSquad(4); const r=ZH.startStronghold('prison', sq.map(q=>q.id), {auto:true});
          return {ok:r.ok, why:r.why, squad:sq.map(q=>q.name), sealed:S.sh&&S.sh.sealed, ex:S.ex||null}}""")
        print('start', json.dumps(start))
        if not start['ok']: print('FAIL: could not start the fight'); sys.exit(1)
        if os.environ.get('NO_ORDERS'): await pg.evaluate("()=>{ZH.S.sh.plan.botOrders=[]}")   # NO_ORDERS=1: no lever, so only the bot's fall-back can end it
        res = await pg.evaluate("""(LIMIT)=>{const S=ZH.S, H=S.sh; let i=0, end=null; for(; i<LIMIT*2 && S.sh===H && H.t<LIMIT; i+=60){const hp=H.units.map(u=>u.hp); ZH.step(60); __flushTimers(); if(S.sh!==H){end=hp; break;} AP.tick();}
          return {ended: S.sh!==H, t:H.t, back:!!H.back, bossDown:!!H.bossDown, hpBefore:end, log:(S.log||[]).slice(-8).map(l=>(l.t||l.text||l.msg||JSON.stringify(l)).toString().slice(0,140)), lever:H.things.filter(T=>T.task==='cells').map(T=>!!T.done), tasks:(H.tasks||[]).map(T=>T.label+(T.done?' (done)':'')), events:AP.events.filter(e=>/stronghold/.test(e))}}""", LIMIT)
        print('result', json.dumps(res)); await br.close()
        if errs: print('page errors', errs[:3])
        if not res['ended']: print('FAIL: the squad is still inside Blackgate Prison after %d s of fight time' % (res['t'] // 60)); sys.exit(1)
        print('PASS: the fight ended after %d s (%s)' % (res['t'] // 60, 'won' if res['bossDown'] else 'fell back' if res['back'] else 'squad down')); sys.exit(0)
asyncio.run(main())
