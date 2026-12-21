"""Old-save check, part 1 (overnight 20 Dec): play one build of the game with the balance bot and keep its save at many moments.
    ZROOT=/path/to/old/build python3 tools/qa/oldsaves/make_saves.py OUT_DIR SEED MAX_DAYS BUDGET_S
ZROOT is a checkout of any older build (git worktree). The build's own tools/balance/ap.js plays it. Each moment is kept the first time it
happens: OUT_DIR/<moment>.json holds {build, moment, day, hour, save (the text the game writes to localStorage), ls (every zombieHaven key)}.
Moments: fresh, d3, d8, d15, d25, d40, night (zombies at the walls), boss, trip (out), tripback, site, fire, down, lvup, trader, sh (a squad
inside a stronghold), end (the last day played, saved with the game's own saveGame)."""
import asyncio, sys, os, json, time, functools, http.server, socketserver, threading
from playwright.async_api import async_playwright

ROOT = os.environ['ZROOT']
SETUP = """(sd)=>{let x=sd;Math.random=()=>{x=(x*1103515245+12345)%2147483648;return x/2147483648};const b0=Date.now();window.__awayMs=0;Date.now=()=>b0+ZH.tick*1000/60+__awayMs;
  const q=[];window.setTimeout=(fn,ms,...a)=>{q.push({t:ZH.tick+Math.ceil((ms||0)*60/1000),fn,a});return q.length;};window.clearTimeout=(id)=>{if(q[id-1])q[id-1]=null;};
  window.__terr=[];window.__flushTimers=()=>{for(let i=0;i<q.length;i++){const e=q[i];if(e&&e.t<=ZH.tick){q[i]=null;try{typeof e.fn==='function'&&e.fn(...e.a);}catch(err){if(__terr.length<20)__terr.push(String(err&&err.stack||err).slice(0,300));}}} if(q.length>5000&&q.every(e=>!e))q.length=0;};}"""
# one game hour of play; returns the moments that happened for the first time this hour
HOUR = """(seen)=>{const S=ZH.S,W=ZH.world,got=[];let err=null;
  const want=(k,c)=>{if(!seen.includes(k)&&!got.includes(k)&&c)got.push(k)};
  for(let k=0;k<1000;k+=60){try{ZH.step(60);ZH.tripUpdate&&ZH.tripUpdate();AP.tick&&AP.tick();}catch(e){err=String(e&&e.stack||e).slice(0,400);break;} __flushTimers();
    const zs=S.z.filter(z=>z.hp>0&&!z.human);
    want('night',S.day>=4&&(S.hour>=21||S.hour<5)&&zs.length>=3);
    want('boss',zs.some(z=>z.boss||z.type==='boss'));
    want('trip',S.trip&&S.trip.phase!=='back');want('tripback',S.trip&&S.trip.phase==='back');
    want('site',(S.sites||[]).length>0&&S.day>=2);want('fire',W.buildings.some(b=>b.fire>0));
    want('down',S.sv.some(q=>q.mode==='down'));want('lvup',!!S.lvUp);want('trader',!!S.trader&&S.day>=3);
    if(got.length)break;}
  if(!err){try{AP.hour&&AP.hour()}catch(e){err='AP.hour '+String(e&&e.stack||e).slice(0,300)}}
  return {got,err,day:S.day,hour:S.hour,sv:S.sv.length,b:W.buildings.length,lvl:S.lvl||S.rank,terr:__terr.splice(0)}}"""
GRAB = """()=>{let s=null,e=null;try{s=ZH.serialize()}catch(x){e=String(x&&x.stack||x).slice(0,300)}const ls={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^zombieHaven|^zh/.test(k)&&!/_shot$/.test(k))ls[k]=localStorage.getItem(k)}
  return {save:s,err:e,ls,day:ZH.S.day,hour:ZH.S.hour}}"""
SH = """()=>{const S=ZH.S;if(!ZH.startStronghold||!ZH.SH_DEFS)return {why:'no strongholds in this build'};const ids=S.sv.filter(q=>q.hp>0&&q.mode!=='down').slice(0,4).map(q=>q.id);
  for(const k of Object.keys(ZH.SH_DEFS)){let r;try{r=ZH.startStronghold(k,ids)}catch(e){return {why:'threw '+String(e).slice(0,200),k}}if(r&&r.ok!==false&&S.sh)return {ok:1,k};if(S.sh)return {ok:1,k}}return {why:'none started'}}"""

def serve():
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s, s.server_address[1]

async def main():
    out, seed, maxd, budget = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), float(sys.argv[4])
    os.makedirs(out, exist_ok=True); t0 = time.time(); srv, port = serve()
    build = open(os.path.join(ROOT, 'js', 'game.js')).read().split("BUILD_TAG = '")[1].split("'")[0]
    log = open(os.path.join(out, '_log.txt'), 'a')
    def P(*a):
        s = ' '.join(str(x) for x in a); print(build, s, flush=True); log.write(s + '\n'); log.flush()
    seen = [f[:-5] for f in os.listdir(out) if f.endswith('.json')]
    async def keep(pg, name, extra=None):
        g = await pg.evaluate(GRAB)
        if not g['save']: P('could not save at', name, g['err']); seen.append(name); open(os.path.join(out, '_nosave_' + name + '.txt'), 'w').write(str(g['err'])); return
        json.dump({'build': build, 'moment': name, 'seed': seed, 'day': g['day'], 'hour': g['hour'], 'save': g['save'], 'ls': g['ls'], **(extra or {})}, open(os.path.join(out, name + '.json'), 'w'))
        seen.append(name); P('kept', name, 'day', g['day'], 'hour', g['hour'], 'bytes', len(g['save']))
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await pg.goto(f'http://127.0.0.1:{port}/index.html?test=old{seed}&nocut=1')
        await pg.wait_for_function('window.ZH && ZH.S && ZH.S.sv.length > 0', timeout=60000)
        await pg.evaluate("()=>{window.requestAnimationFrame=()=>0}")
        await pg.evaluate(SETUP, seed)
        await pg.evaluate(open(os.path.join(ROOT, 'tools', 'balance', 'ap.js')).read())
        await pg.evaluate("()=>{AP.exp=true;AP.long=true}")
        await pg.evaluate("()=>{ZH.step(2000);__flushTimers()}")
        if 'fresh' not in seen: await keep(pg, 'fresh')
        days = {3: 'd3', 8: 'd8', 15: 'd15', 25: 'd25', 40: 'd40', 60: 'd60', 80: 'd80'}; shTried = False; h = 0
        while time.time() - t0 < budget:
            r = await pg.evaluate(HOUR, seen); h += 1
            if r['terr']: P('timer errors', r['terr'][:2])
            for k in r['got']: await keep(pg, k)
            for d, k in days.items():
                if r['day'] >= d and k not in seen: await keep(pg, k)
            if r['err']: P('step error', r['err']); break
            if r['sv'] == 0: P('town wiped out day', r['day']); break
            if not shTried and r['day'] >= 6 and 12 <= r['hour'] <= 14 and 'sh' not in seen:
                shTried = True; s = await pg.evaluate(SH); P('stronghold', s)
                if s.get('ok'):
                    await pg.evaluate("()=>{for(let i=0;i<20;i++){try{ZH.step(30)}catch(e){}__flushTimers()}}"); await keep(pg, 'sh', {'shDest': s['k']})
                    await pg.evaluate("()=>{try{ZH.shEnd&&ZH.shEnd(false)}catch(e){}}")
            if h % 24 == 0: P('day', r['day'], 'lvl', r['lvl'], 'people', r['sv'], 'buildings', r['b'], 'errs', len(errs), round(time.time() - t0), 's')
            if r['day'] > maxd: break
        await pg.evaluate("()=>{try{ZH.saveGame(true)}catch(e){}}"); await keep(pg, 'end')
        bk = await pg.evaluate("()=>{try{return ZH.backupText?ZH.backupText(0):null}catch(e){return 'ERR '+e}}")
        if bk: open(os.path.join(out, '_backup.txt'), 'w').write(bk)
        json.dump(errs[:50], open(os.path.join(out, '_errors.json'), 'w'))
        P('done', 'page errors', len(errs), errs[:3]); await br.close()

asyncio.run(main())
