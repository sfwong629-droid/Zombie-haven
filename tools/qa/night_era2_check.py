"""W295 (Balance chat, the overnight run of 8 Dec; decided by the owner's permission of 8 Dec): ordinary nights at town levels 6 to 10
are about a third smaller (NIGHT_ERA2 = 0.65 in src/game/10-enemies-walls.js). Levels 1 to 5 and 11 up are as they were.
Checks the night's crowd (S.nightCap) the game sets at each level against the old rule, in the same town.
    python3 tools/qa/night_era2_check.py"""
import asyncio, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'tests'))
import run_tests as R
from playwright.async_api import async_playwright
THREAT = [0, 1, 3, 5, 7, 9, 12, 14, 16, 18, 20, 23, 26, 29, 32, 35, 36, 37, 38, 39, 40]
JS = """(lv)=>{const S=ZH.S;S.lvl=lv;S.z.length=0;S.graceUntil=0;S.bossOn=null;S.vanguard=null;S.calmUntil=0;S.nextBoss=S.day+9;S.hour=21;S.wasNight=false;S.nightCap=0;
  for(let i=0;i<3&&!S.nightCap;i++)ZH.step(1);return {cap:S.nightCap,terr:S.terr||0,hour:S.hour,diff:S.diff}}"""
async def main():
    srv, port = R.serve(); bad = []; rows = []
    async with async_playwright() as p:
        br = await p.chromium.launch(); ctx, pg, errs = await R.open_game(br, port, 'nightera2', None)
        for lv in [3, 5, 6, 8, 10, 11, 15]:
            r = await pg.evaluate(JS, lv); tr, hd = r['terr'], THREAT[lv]; base = 6 + tr + int(hd / 2.2)
            old = min(int(base * 1.35 + .5), 14 + 2 * tr, 6 + hd); want = int(old * (.65 if 6 <= lv <= 10 else 1) + .5)
            rows.append((lv, old, r['cap'], want))
            if r['cap'] != want: bad.append('level %d: the night crowd is %s, expected %d (old rule %d)' % (lv, r['cap'], want, old))
        off = await pg.evaluate("(lv)=>{window.ZH_BAL={night2:1};const r=(" + JS + ")(lv);window.ZH_BAL={};return r}", 8)   # the study switch gives the old size back
        tr = off['terr']; old8 = min(int((6 + tr + int(16 / 2.2)) * 1.35 + .5), 14 + 2 * tr, 22)
        if off['cap'] != old8: bad.append('the study switch ZH_BAL.night2 = 1 gives %s at level 8, expected the old %d' % (off['cap'], old8))
        await ctx.close(); await br.close()
    srv.shutdown()
    for lv, old, cap, want in rows: print('level %2d: night crowd %2d (old rule %2d)' % (lv, cap, old))
    if errs: bad.append('page errors: ' + str(errs[:3]))
    print('FAIL:\n  ' + '\n  '.join(bad) if bad else 'ok: ordinary nights are about a third smaller at levels 6 to 10 and unchanged at the others'); sys.exit(1 if bad else 0)
asyncio.run(main())
