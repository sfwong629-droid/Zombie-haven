"""Old-save check, part 2 (overnight 20 Dec): load saves made by older builds (make_saves.py) in THIS build and check nothing is lost.
    python3 tools/qa/oldsaves/load_check.py OUT.jsonl SAVE.json [SAVE.json ...]
Each save is loaded three ways: as it was left (base), after 9 hours away and after 3 days away (the game's own away credit).
For each: did it load (not the backup, not blocked), what changed between the old save and this build's first save after loading
(people, buildings, stock, keys), do the menus open, does it play 2 game days with the bot without errors or broken numbers,
and does a save -> load -> save round trip in this build give the same text back (anything that changes there is lost on every reload).
One JSON line per save and way. The game is not changed."""
import asyncio, sys, os, json, time, functools, http.server, socketserver, threading, re
from playwright.async_api import async_playwright

ROOT = os.environ.get('ZROOT') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
AP = open(os.path.join(ROOT, 'tools', 'balance', 'ap.js')).read()
VARIANTS = [v for v in os.environ.get('VARIANTS', 'base,away9h,away3d').split(',') if v]
AWAY = {'base': 0, 'away9h': 9 * 3600e3, 'away3d': 72 * 3600e3}
PLAY_H = int(os.environ.get('PLAY_H', '48'))
SETUP = """(sd)=>{let x=sd;Math.random=()=>{x=(x*1103515245+12345)%2147483648;return x/2147483648};const b0=Date.now(),t0=ZH.tick;Date.now=()=>b0+(ZH.tick-t0)*1000/60;
  const q=[];window.setTimeout=(fn,ms,...a)=>{q.push({t:ZH.tick+Math.ceil((ms||0)*60/1000),fn,a});return q.length;};window.clearTimeout=(id)=>{if(q[id-1])q[id-1]=null;};
  window.__terr=[];window.__flushTimers=()=>{for(let i=0;i<q.length;i++){const e=q[i];if(e&&e.t<=ZH.tick){q[i]=null;try{typeof e.fn==='function'&&e.fn(...e.a);}catch(err){if(__terr.length<20)__terr.push(String(err&&err.stack||err).slice(0,300));}}} if(q.length>5000&&q.every(e=>!e))q.length=0;};}"""
UI = """()=>{const out={};const Z=ZH;const tries={showTown:()=>Z.showTown(),showSurvivors:()=>Z.showSurvivors(),showBuild:()=>Z.showBuild(),showStash:()=>Z.showStash(),showGoals:()=>Z.showGoals(),showTrophies:()=>Z.showTrophies(),
  showMessages:()=>Z.showMessages&&Z.showMessages(),showExpedition:()=>Z.showExpedition&&Z.showExpedition(),unitPanel:()=>{for(const s of Z.S.sv.slice(0,40))Z.unitPanel(s)},buildingInfo:()=>{for(const b of Z.world.buildings)Z.showBuildingInfo&&Z.showBuildingInfo(b)},
  draw:()=>Z.draw(),ui:()=>Z.ui()};
  for(const [k,f] of Object.entries(tries)){try{f();out[k]='ok'}catch(e){out[k]=String(e&&e.stack||e).slice(0,300)}try{Z.closeP()}catch(e){}}return out}"""
PLAY = """(H)=>{const S=ZH.S,W=ZH.world;let err=null;const bad=[];
  for(let h=0;h<H;h++){for(let k=0;k<1000;k+=60){try{ZH.step(60);ZH.tripUpdate();AP.tick();}catch(e){err=String(e&&e.stack||e).slice(0,400);break;}__flushTimers();}
    if(err)break;try{AP.hour()}catch(e){err='AP.hour '+String(e&&e.stack||e).slice(0,300);break}
    for(const k of ['food','water','wood','stone','mat','fuel','meds','ammo','cloth','ren','rp','day','hour','lvl'])if(S[k]!=null&&(typeof S[k]!=='number'||!isFinite(S[k])))bad.push(k+'='+S[k]);
    for(const s of S.sv)if(!s.w||!isFinite(s.w.x)||!isFinite(s.w.y)||!isFinite(s.hp)||!isFinite(s.max))bad.push('survivor '+s.name+' hp '+s.hp+' at '+(s.w&&s.w.x));
    for(const z of S.z)if(z.hp>0&&(!z.w||!isFinite(z.w.x)))bad.push('zombie '+z.type+' position');
    if(bad.length)break;}
  let save=null,serr=null;try{save=ZH.serialize()}catch(e){serr=String(e&&e.stack||e).slice(0,300)}
  return {err,bad:[...new Set(bad)].slice(0,10),terr:__terr.splice(0),day:S.day,hour:S.hour,sv:S.sv.length,save,serr}}"""
GRAB = """()=>{let s=null,e=null;try{s=ZH.serialize()}catch(x){e=String(x&&x.stack||x).slice(0,300)}return {save:s,err:e,from:ZH.loadedFrom,blocked:ZH.saveBlocked,saveErr:ZH.saveErr,day:ZH.S.day,hour:ZH.S.hour,
  log:(ZH.S.log||[]).slice(-6).map(l=>typeof l==='string'?l:JSON.stringify(l)).map(x=>x.slice(0,160)),modal:(document.getElementById('eventModal')||{}).innerText||''}}"""

def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s, s.server_address[1]

VOLATILE = re.compile(r'^(sid|time|cam|S\.cam|S\.savedAt|S\.lastSave|version)$')
def diff(a, b, path='', out=None, lim=4000):
    """paths where a and b differ; arrays of objects with id are matched by id"""
    if out is None: out = []
    if len(out) >= lim or VOLATILE.match(path): return out
    if isinstance(a, dict) and isinstance(b, dict):
        for k in set(a) | set(b):
            p = (path + '.' if path else '') + str(k)
            if k not in b: out.append(('gone', p, short(a[k])))
            elif k not in a: out.append(('new', p, short(b[k])))
            else: diff(a[k], b[k], p, out, lim)
    elif isinstance(a, list) and isinstance(b, list):
        if a and all(isinstance(x, dict) and 'id' in x for x in a) and all(isinstance(x, dict) and 'id' in x for x in b):
            ia, ib = {x['id']: x for x in a}, {x['id']: x for x in b}
            for k in set(ia) | set(ib):
                p = f'{path}[id={k}]'
                if k not in ib: out.append(('gone', p, short(ia[k])))
                elif k not in ia: out.append(('new', p, short(ib[k])))
                else: diff(ia[k], ib[k], p, out, lim)
        elif len(a) != len(b): out.append(('len', path, f'{len(a)} -> {len(b)}'))
        else:
            for i, (x, y) in enumerate(zip(a, b)): diff(x, y, f'{path}[{i}]', out, lim)
    elif isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool) and not isinstance(b, bool):
        if abs(a - b) > 1e-6 * max(1, abs(a), abs(b)): out.append(('num', path, f'{short(a)} -> {short(b)}'))
    elif a != b: out.append(('val', path, f'{short(a)} -> {short(b)}'))
    return out
def short(v): s = json.dumps(v, default=str); return s if len(s) < 120 else s[:117] + '...'

def summary(d):
    S = d.get('S', {}); sv = d.get('sv', [])
    bt = {}
    for b in d.get('buildings', []): bt[b['type']] = bt.get(b['type'], 0) + 1
    res = {k: round(S[k], 2) for k in ['food', 'water', 'wood', 'stone', 'mat', 'fuel', 'meds', 'ammo', 'cloth', 'ren', 'rp', 'pickles'] if isinstance(S.get(k), (int, float))}
    inv = S.get('inv'); invn = sum(inv.values()) if isinstance(inv, dict) and all(isinstance(v, (int, float)) for v in inv.values()) else (len(inv) if inv else 0)
    return {'name': S.get('townName'), 'day': S.get('day'), 'lvl': S.get('lvl'), 'rank': S.get('rank'), 'people': sorted(f"{s.get('id')}:{s.get('name')}" for s in sv),
            'jobs': {str(s.get('id')): s.get('job') for s in sv}, 'buildings': bt, 'sites': len(S.get('sites') or []), 'roads': len(d.get('roads') or []), 'walls': len(d.get('walls') or []),
            'edges': len(d.get('edges') or []), 'traps': len(d.get('traps') or []), 'res': res, 'inv': invn, 'pets': len(S.get('pets') or []), 'kids': len(S.get('kids') or []),
            'trip': sorted(m.get('name', '?') for m in (S.get('trip') or {}).get('members', [])) if S.get('trip') else None, 'banners': len(S.get('banners') or []),
            'files': len(((S.get('files') or {}).get('p') or {})), 'hv': len(((S.get('hv') or {}).get('msgs') or [])), 'gear': {str(s.get('id')): s.get('eq') for s in sv}}

def compare(old, new):
    """what an older save lost or changed on its first load in this build (only things a player would notice)"""
    a, b = summary(old), summary(new); out = []
    if old.get('S', {}).get('shHome'):   # mid-stronghold: the squad is folded back into the town on load (intended)
        a['people'] = sorted(set(a['people']) | {f"{s.get('id')}:{s.get('name')}" for s in old['S']['shHome']})
    for k in ['name', 'day', 'lvl', 'rank', 'pets', 'kids', 'banners', 'traps', 'files', 'trip']:
        if a[k] != b[k]: out.append(f'{k}: {a[k]} -> {b[k]}')
    lost = set(a['people']) - set(b['people']); gained = set(b['people']) - set(a['people'])
    if lost: out.append(f'people lost: {sorted(lost)}')
    if gained: out.append(f'people new: {sorted(gained)}')
    for t in set(a['buildings']) | set(b['buildings']):
        if a['buildings'].get(t, 0) != b['buildings'].get(t, 0): out.append(f"buildings {t}: {a['buildings'].get(t, 0)} -> {b['buildings'].get(t, 0)}")
    for k in ['roads', 'walls', 'edges', 'sites']:
        if a[k] != b[k]: out.append(f'{k}: {a[k]} -> {b[k]}')
    for k, v in a['res'].items():
        w = b['res'].get(k)
        if w is None: out.append(f'stock {k} gone (was {v})')
        elif abs(w - v) > max(0.6, 0.02 * abs(v)): out.append(f'stock {k}: {v} -> {w}')
    if a['inv'] != b['inv']: out.append(f"stash items: {a['inv']} -> {b['inv']}")
    for i, j in a['jobs'].items():
        if i in b['jobs'] and b['jobs'][i] != j: out.append(f"job of {i}: {j} -> {b['jobs'][i]}")
    for i, g in a['gear'].items():
        if i in b['gear'] and g and b['gear'][i] != g: out.append(f"gear of {i}: {short(g)} -> {short(b['gear'][i])}")
    gone = sorted(k for k in old.get('S', {}) if k not in new.get('S', {}))
    if gone: out.append(f'S keys gone: {gone}')
    return out

async def load_one(br, port, save_text, ls, tag):
    ctx = await br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, is_mobile=True, has_touch=True)
    ls = dict(ls or {}); ls['zhSlot'] = '1'
    if save_text is not None: ls['zombieHavenR1'] = save_text
    await ctx.add_init_script("window.ZH_NO_LOAD_WAIT=1;window.requestAnimationFrame=()=>0;if(!sessionStorage.getItem('zhPut')){sessionStorage.setItem('zhPut','1');localStorage.clear();const L=" + json.dumps(ls) + ";for(const k in L)localStorage.setItem(k,L[k]);sessionStorage.setItem('zhSlot','1')}")
    pg = await ctx.new_page(); errs, warns = [], []
    pg.on('pageerror', lambda e: errs.append(str(e)[:400]))
    pg.on('console', lambda m: warns.append(m.text[:300]) if m.type in ('warning', 'error') and 'missing asset' not in m.text and 'Failed to load resource' not in m.text else None)
    await pg.goto(f'http://127.0.0.1:{port}/index.html?test={tag}&nocut=1')
    try: await pg.wait_for_function('window.ZH && ZH.S && ZH.world', timeout=60000)
    except Exception as e: errs.append('never started: ' + str(e)[:200])
    await pg.wait_for_timeout(1800)   # restoreAlerts (0 ms) and awayCredit (1200 ms) run on real timers
    await pg.evaluate("()=>{window.requestAnimationFrame=()=>0}")
    return ctx, pg, errs, warns

async def check(br, port, path, variant, seed):
    F = json.load(open(path)); old = json.loads(F['save']); now = int(time.time() * 1000)
    old['S']['savedAt'] = now - AWAY[variant]; text = json.dumps(old)
    if variant != 'base' and not old['S'].get('savedAt'): pass
    rec = {'file': path, 'build': F['build'], 'moment': F['moment'], 'variant': variant, 'oldDay': F['day'], 'oldHour': F['hour']}
    t0 = time.time()
    ctx, pg, errs, warns = await load_one(br, port, text, F.get('ls'), 'ld')
    try:
        g = await pg.evaluate(GRAB)
        rec.update({'from': g['from'], 'blocked': g['blocked'], 'saveErr': g['saveErr'], 'day': g['day'], 'hour': g['hour'], 'modal': g['modal'][:300], 'log': g['log']})
        if not g['save']: rec['serializeErr'] = g['err']
        else:
            new = json.loads(g['save']); rec['first'] = compare(old, new)
            if variant == 'base': rec['firstDiff'] = [list(x) for x in diff(old, new)][:300]
        rec['ui'] = {k: v for k, v in (await pg.evaluate(UI)).items() if v != 'ok'}
        rec['errsLoad'] = errs[:]; errs.clear()
        # round trip in this build: the text this build writes, loaded again, must give the same text back
        if g['save']:
            s1 = json.loads(g['save']); s1['S']['savedAt'] = int(time.time() * 1000)
            c2, p2, e2, w2 = await load_one(br, port, json.dumps(s1), None, 'rt')
            g2 = await p2.evaluate(GRAB)
            if g2['save']:
                rt = diff(s1, json.loads(g2['save'])); rec['roundTrip'] = [list(x) for x in rt][:300]
            else: rec['roundTripErr'] = g2['err']
            rec['rtFrom'] = g2['from']; rec['rtErrs'] = e2[:5]; await c2.close()
        await pg.evaluate(SETUP, seed); await pg.evaluate(AP); await pg.evaluate("()=>{AP.exp=true;AP.long=true}")
        p = await pg.evaluate(PLAY, PLAY_H)
        rec.update({'playErr': p['err'], 'bad': p['bad'], 'timerErrs': p['terr'][:5], 'endDay': p['day'], 'endPeople': p['sv'], 'endSerializeErr': p['serr']})
        if p['save'] and variant == 'base':   # after two days of play, one more round trip
            s1 = json.loads(p['save']); s1['S']['savedAt'] = int(time.time() * 1000)
            c2, p2, e2, w2 = await load_one(br, port, json.dumps(s1), None, 'rt2')
            g2 = await p2.evaluate(GRAB)
            if g2['save']: rec['roundTrip2'] = [list(x) for x in diff(s1, json.loads(g2['save']))][:300]
            await c2.close()
    except Exception as e:
        rec['harnessErr'] = str(e)[:400]
    rec['errs'] = errs[:10]; rec['warns'] = [w for w in warns if 'load failed' in w or 'Error' in w][:10]; rec['s'] = round(time.time() - t0, 1)
    await ctx.close(); return rec

async def main():
    out = sys.argv[1]; files = sys.argv[2:]; srv, port = serve()
    done = set()
    if os.path.exists(out):
        for l in open(out):
            try: r = json.loads(l); done.add((r['file'], r['variant']))
            except Exception: pass
    async with async_playwright() as p:
        br = await p.chromium.launch(); f = open(out, 'a')
        for i, path in enumerate(files):
            for v in VARIANTS:
                if (path, v) in done: continue
                try: rec = await check(br, port, path, v, 7 + i)
                except Exception as e: rec = {'file': path, 'variant': v, 'harnessErr': str(e)[:400]}
                f.write(json.dumps(rec) + '\n'); f.flush()
                print(os.path.basename(os.path.dirname(path)), os.path.basename(path), v, 'first:', len(rec.get('first') or []), 'rt:', len(rec.get('roundTrip') or []), 'errs:', len(rec.get('errs') or []) + len(rec.get('errsLoad') or []), rec.get('playErr') or '', rec.get('harnessErr') or '', rec.get('s'), flush=True)
                if (i + 1) % 15 == 0: await br.close(); br = await p.chromium.launch()
        await br.close()

asyncio.run(main())
