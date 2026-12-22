"""Old-save check, part 3 (overnight 20 Dec): many reloads in a row. The bot plays this build; every H game hours the town is saved, the page is
thrown away, and the save is loaded in a new page (as when iOS kills the tab). Right after each load the town is saved again and compared with
the save before: anything that differs was changed or lost by the reload.
    python3 tools/qa/oldsaves/stress.py OUT.json SEED DAYS HOURS_BETWEEN [START_SAVE.json]
OUT.json: every difference path (ids and indexes folded) with how many reloads showed it and one example. The game is not changed."""
import asyncio, sys, os, json, re, time, importlib.util
from playwright.async_api import async_playwright
spec = importlib.util.spec_from_file_location('lc', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'load_check.py'))
src = open(spec.origin).read().split('\nasync def main():')[0]; LC = {'__file__': spec.origin}; exec(compile(src, 'load_check', 'exec'), LC)

# what a reload resets on purpose (people pick up a fresh task; zombies, paths and walking state are not saved)
NOISE = re.compile(r'^(S\.nodeVer|S\.log.*|S\.arrivalClock|S\.lvUp\.left|S\.trader\.(path|look|job)|S\.tk|S\.lastSave|S\.bakDay|'
                   r'sv\[\]\.(mode|stateTicks|activity|dest|idleBubble|purpose|why|carriedLoot|carryAmt|gjob|gatherAt|hammerJob|hitT|moving|path|sleeping|faceW|pv|pause|wanderT|cls\..*\.xp|arrived|atHome|_.*)|'
                   r'buildings\[\]\.(wh|_.*))$')
fold = lambda p: re.sub(r'\[(id=)?[^\]]*\]', '[]', p)

async def main():
    out, seed, days, every = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4]); start = sys.argv[5] if len(sys.argv) > 5 else None
    srv, port = LC['serve'](); agg = {}; n = 0; t0 = time.time(); errs_all = []
    async with async_playwright() as p:
        br = await p.chromium.launch()
        if start: F = json.load(open(start)); save = F['save'] if 'save' in F and isinstance(F['save'], str) else json.dumps(F.get('save', F))
        else:
            ctx, pg, errs, w = await LC['load_one'](br, port, None, {}, 'st0')   # a new town
            save = (await pg.evaluate(LC['GRAB']))['save']; await ctx.close()
        d0 = json.loads(save)['S'].get('day', 1); day = d0
        while day < d0 + days:
            s0 = json.loads(save); s0['S']['savedAt'] = int(time.time() * 1000)
            ctx, pg, errs, w = await LC['load_one'](br, port, json.dumps(s0), None, 'st')
            g = await pg.evaluate(LC['GRAB'])
            if not g['save']: errs_all.append('serialize after load: ' + str(g['err'])); break
            s1 = json.loads(g['save']); n += 1
            for kind, path, ex in LC['diff'](s0, s1):
                f = fold(path)
                if NOISE.match(f): continue
                a = agg.setdefault(kind + ' ' + f, {'n': 0, 'ex': ex, 'day': s0['S'].get('day')}); a['n'] += 1
            await pg.evaluate(LC['SETUP'], seed + n); await pg.evaluate(LC['AP']); await pg.evaluate("()=>{AP.exp=true;AP.long=true}")
            r = await pg.evaluate(LC['PLAY'], every)
            errs_all += [f"day {r['day']}: {e}" for e in errs + ([r['err']] if r['err'] else []) + r['bad'] + r['terr']][:5]
            await ctx.close()
            if not r['save'] or r['err']: break
            save = r['save']; day = r['day']
            if r['sv'] == 0: errs_all.append('town wiped out'); break
            if n % 10 == 0:
                print('reloads', n, 'day', day, 'kinds', len(agg), round(time.time() - t0), 's', flush=True)
                json.dump({'reloads': n, 'day': day, 'errs': errs_all, 'diffs': dict(sorted(agg.items(), key=lambda kv: -kv[1]['n']))}, open(out, 'w'), indent=1)
        await br.close()
    json.dump({'reloads': n, 'day': day, 'errs': errs_all, 'diffs': dict(sorted(agg.items(), key=lambda kv: -kv[1]['n']))}, open(out, 'w'), indent=1)
    print('done', n, 'reloads', 'day', day, len(agg), 'kinds', len(errs_all), 'errors')

asyncio.run(main())
