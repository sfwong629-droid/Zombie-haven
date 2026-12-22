"""Test towns (W274, 25 Nov 2026): ready-made towns at levels 3, 5, 9, 12, 15, 17 and 20 for the title screen's Test towns.

    python3 tools/build/test_towns.py make [WORK_DIR]   play three bot towns up to level 20 and pick (about 1 to 2 hours; the 25 Nov towns: seed 5 reached level 20 on game day 233)
    python3 tools/build/test_towns.py pick WORK_DIR     only pick from towns already played into WORK_DIR
    python3 tools/build/test_towns.py walls             only put the walls of the towns in assets/testtowns up to the best their level allows (pick does this too)

The balance bot (tools/balance/long_study.py) plays each town as an open-game player; FAST_LVL=1 skips the wait for a level once it
is started (people, buildings and Banners are still earned by playing), ASSIST_BUILD=1 starts one cheap building when the bot's
plan has run out and only "Buildings standing" is missing (it stalls at about 33 at level 12 otherwise), SAVE_LVLS keeps the town the first time it reaches each level.
For each level the town with the most people standing is kept as assets/testtowns/L<level>.json, and assets/testtowns/index.json lists
them with the build they were made with. Run `make` again when a build changes saves in a way old towns can't load (old saves are
converted on load, so most builds don't need it). The game is not changed.

Walls (22 Dec 2026, owner on the level 20 town: "they don't even use like the higher tier wall"): the bot spends its wood as it comes, so a town is
saved with whatever walls it could pay for that day. From the Lodge up, `walls` closes the ring, with a Gate in the middle of each side, and builds the best wall the town has unlocked
(Log Palisade from the Lodge; from the Fort the Electric Fence, or the Stone Wall when the power is not steady), whole and unbroken, with the
balance bot's own wall code and the game's own rules. The materials are a gift: the town's stock, people and buildings stay exactly as they were
saved. Towns still on the Camp keep the Wood Fence they have, the only wall that is open to them."""
import asyncio, collections, json, os, subprocess, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LEVELS = [3, 5, 9, 12, 15, 17, 20]
SEEDS = [5, 7, 13]
OUT = os.path.join(ROOT, 'assets', 'testtowns')


def build_tag():
    s = open(os.path.join(ROOT, 'src', 'game', '01-core.js')).read()
    i = s.index("BUILD_TAG = '") + len("BUILD_TAG = '")
    return s[i:s.index("'", i)]


def make(work):
    os.makedirs(work, exist_ok=True)
    env = {**os.environ, 'FAST_LVL': '1', 'ASSIST_BUILD': '1', 'SAVE_LVLS': ','.join(map(str, LEVELS))}
    procs = [subprocess.Popen([sys.executable, os.path.join(ROOT, 'tools', 'balance', 'long_study.py'), str(sd), '400', '7200', work],
                              env=env, stdout=open(os.path.join(work, 'log%d.txt' % sd), 'w'), stderr=subprocess.STDOUT) for sd in SEEDS]
    for p in procs: p.wait()


def pick(work):
    os.makedirs(OUT, exist_ok=True)
    towns = []
    for lv in LEVELS:
        best = None
        for sd in SEEDS:
            f = os.path.join(work, 's%d_L%d.json' % (sd, lv))
            if not os.path.exists(f): continue
            o = json.load(open(f)); sv = o['save']; pop = len(sv.get('sv') or [])
            if not best or pop > best[0]: best = (pop, sd, o)
        if not best: print('no town reached level', lv); continue
        pop, sd, o = best; sv = o['save']; S = sv['S']
        name = 'L%d.json' % lv
        json.dump(o, open(os.path.join(OUT, name), 'w'), separators=(',', ':'))
        towns.append({'lvl': lv, 'file': name, 'day': S.get('day', 1), 'pop': pop, 'bld': len(sv.get('buildings') or []), 'seed': sd})
        print('level', lv, 'from seed', sd, 'day', S.get('day'), 'people', pop, 'buildings', len(sv.get('buildings') or []))
    json.dump({'build': build_tag(), 'made': time.strftime('%Y-%m-%d'), 'towns': towns}, open(os.path.join(OUT, 'index.json'), 'w'), indent=1)
    print('wrote', len(towns), 'towns to', OUT)


WALLS = """()=>{const Z=ZH,S=Z.S,W=Z.world; if(Z.hqTier()<2)return null;
  AP.saveW=AP.saveS=0; let n=1; for(let i=0;i<40&&n;i++){S.wood=S.stone=S.mat=5000;n=AP.walls(6);}
  for(const e of W.edges.values()){e.hp=e.max;e.broken=false;} Z.Wd.bump(W); const p=Z.Wd.perimeter(W);
  return {left:n,sealed:p.sealed,inside:p.inside,total:p.total,best:AP.wallLadder()[0],edges:[...W.edges.values()].map(e=>[e.x,e.y,e.s,e.type,Math.round(e.hp),0])};}"""


async def walls_all():
    sys.path.insert(0, os.path.join(ROOT, 'tests')); import run_tests as R
    from playwright.async_api import async_playwright
    ap = open(os.path.join(ROOT, 'tools', 'balance', 'ap.js')).read(); srv, port = R.serve()
    async with async_playwright() as p:
        br = await p.chromium.launch()
        for t in json.load(open(os.path.join(OUT, 'index.json')))['towns']:
            f = os.path.join(OUT, t['file']); o = json.load(open(f)); sv = o['save']
            put = json.dumps({**sv, 'sid': 'import', 'time': int(time.time() * 1000)})
            ctx, pg, errs = await R.open_game(br, port, 'ttwalls%d' % t['lvl'], "try{localStorage.setItem('zombieHavenR1'," + json.dumps(put) + ");localStorage.setItem('zhSlot','1')}catch(e){}")
            await pg.evaluate(ap); r = await pg.evaluate(WALLS); await ctx.close()
            if errs: raise SystemExit('level %d: page errors %s' % (t['lvl'], errs[:2]))
            kinds = lambda es: dict(collections.Counter(e[3] for e in es))
            if not r: print('level', t['lvl'], 'still on the Camp: walls kept', kinds(sv['edges'])); continue
            if r['left']: raise SystemExit('level %d: the walls were not finished' % t['lvl'])
            print('level', t['lvl'], kinds(sv['edges']), '->', kinds(r['edges']), 'sealed' if r['sealed'] else 'NOT SEALED', '%d of %d buildings inside' % (r['inside'], r['total']))
            sv['edges'] = r['edges']; sv['S']['sealed'] = r['sealed']   # nothing else in the save changes
            json.dump(o, open(f, 'w'), separators=(',', ':'))
        await br.close()
    srv.shutdown()


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'make'
    work = sys.argv[2] if len(sys.argv) > 2 else '/tmp/zh-testtowns'
    if cmd == 'make': make(work)
    if cmd != 'walls': pick(work)
    asyncio.run(walls_all())
