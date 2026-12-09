"""tools/qa/old_builds_save_check.py OUT_DIR 3D.233 3D.280 ...   (Bugs chat, 8 Dec 2026, W274's question: does a town survive an update?)
For each build named: check that build out of the git history (a worktree under OUT_DIR/old), start a town in it, add six buildings, play 3 game days and save;
then open today's build with that browser storage and compare people, buildings, walls, stocks, day; play 2 more game days and report any error.
Result of 8 Dec on 3D.440: towns from 3D.233, 280, 330, 351, 375, 402 and 428 all load whole (walls 12 -> 13 and +2 wood on saves from before 3D.375: the move to walls on the lines, as designed)."""
import asyncio, sys, os, json, subprocess, functools, http.server, socketserver, threading, time
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); S=sys.argv[1]; os.makedirs(S+'/old', exist_ok=True); BUILDS=sys.argv[2:]
def serve(d):
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self,*a): pass
    s=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=d)); s.daemon_threads=True; threading.Thread(target=s.serve_forever,daemon=True).start(); return s.server_address[1]
SUM = """() => { const S = ZH.S, W = ZH.world; return { build: ZH.BUILD_TAG, day: S.day, hour: S.hour, lvl: S.lvl || S.rank, people: S.sv.map((s) => s.name).sort().join(','), n: S.sv.length, bld: W.buildings.map((b) => b.type).sort().join(','), nb: W.buildings.length,
  walls: (W.walls ? W.walls.size : 0) + (W.edges ? W.edges.size : 0), food: Math.round(S.food), water: Math.round(S.water), wood: Math.round(S.wood), stone: Math.round(S.stone || 0), mat: Math.round(S.mat), ammo: Math.round(S.ammo || 0), ren: Math.round(S.ren || 0), kids: (S.kids || []).length, stash: JSON.stringify(S.stash || S.inv || {}).length, gear: S.sv.map((s) => Object.values(s.eq || {}).filter(Boolean).length).reduce((a, b) => a + b, 0), bad: S.sv.filter((s) => !isFinite(s.hp) || !isFinite(s.w.x)).length }; }"""
PLAY = """(days) => { const S = ZH.S, W = ZH.world, Wd = ZH.Wd, B = Wd.BUILD; const put = (t) => { const D = Wd.DEFS[t]; if (!D) return; for (let y = B.y0; y <= B.y1; y++) for (let x = B.x0; x <= B.x1; x++) if (Wd.placementCheck(W, x, y, D, null).ok) { const b = { type: t, x, y, w: D.w, h: D.h, q: D.q, a: D.a, staff: null }; W.buildings.push(b); Wd.bump(W); ZH.pushUnitsOut && ZH.pushUnitsOut(b); ZH.autoStaff && ZH.autoStaff(); return; } };
  for (const t of ['tent', 'barrel', 'farm', 'tent', 'scrapyard', 'medic']) put(t); S.food += 60; S.water += 60; const k0 = ZH.tick; let err = null; try { while (ZH.tick - k0 < days * 24000) ZH.step(50); } catch (e) { err = String(e); } ZH.saveGame && ZH.saveGame(); return err; }"""
async def main():
    out = {}
    async with async_playwright() as p:
        br = await p.chromium.launch(); today = serve(ROOT)
        for b in BUILDS:
            sha = subprocess.check_output(['git','-C',ROOT,'log','--format=%H','--grep=^%s:' % b,'-1']).decode().strip(); d = f'{S}/old/{b}'
            if not os.path.isdir(d): subprocess.check_call(['git','-C',ROOT,'worktree','add','-f','--detach',d,sha], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            port = serve(d); r = {'sha': sha[:8]}
            try:
                ctx = await br.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True); pg = await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
                await pg.goto(f'http://127.0.0.1:{port}/index.html?test=old&nocut=1'); await pg.wait_for_function('window.ZH && ZH.S && ZH.S.sv.length > 0', timeout=30000); await pg.evaluate("()=>{window.requestAnimationFrame=()=>0}")
                r['playErr'] = await pg.evaluate(PLAY, 3); r['old'] = await pg.evaluate(SUM); ls = await pg.evaluate("()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o}")
                r['keys'] = {k: len(v) for k, v in ls.items()}; r['oldErrs'] = errs[:2]; await ctx.close()
                open(f'{S}/old/{b}.save.json','w').write(json.dumps(ls))
                ctx = await br.new_context(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
                await ctx.add_init_script("try{if(!sessionStorage.getItem('zhPut')){const o=" + json.dumps(ls) + ";for(const k in o)localStorage.setItem(k,o[k]);sessionStorage.setItem('zhPut','1');}}catch(e){}")
                pg = await ctx.new_page(); errs2=[]; pg.on('pageerror', lambda e: errs2.append(str(e)[:200]))
                await pg.goto(f'http://127.0.0.1:{today}/index.html?test=new&nocut=1'); await pg.wait_for_function('window.ZH && ZH.S && ZH.S.sv.length > 0', timeout=30000); await pg.evaluate("()=>{window.requestAnimationFrame=()=>0}")
                r['new'] = await pg.evaluate(SUM); r['stepErr'] = await pg.evaluate("()=>{try{const k0=ZH.tick;while(ZH.tick-k0<48000)ZH.step(50);return null}catch(e){return String(e)}}"); r['after2d'] = await pg.evaluate(SUM); r['newErrs'] = errs2[:3]; await ctx.close()
            except Exception as e: r['fail'] = str(e)[:300]
            out[b] = r; o, n = r.get('old') or {}, r.get('new') or {}
            diff = {k: (o.get(k), n.get(k)) for k in o if k not in ('build','hour','stash') and o.get(k) != n.get(k)}
            print(b, r['sha'], 'saved by', o.get('build'), '-> loaded in', n.get('build'), '| day', o.get('day'), 'people', o.get('n'), '->', n.get('n'), 'buildings', o.get('nb'), '->', n.get('nb'), '| differences:', json.dumps(diff)[:600], '| errors:', r.get('playErr'), r.get('oldErrs'), r.get('stepErr'), r.get('newErrs'), r.get('fail'), '| 2 days on: people', (r.get('after2d') or {}).get('n'), 'buildings', (r.get('after2d') or {}).get('nb'), flush=True)
        json.dump(out, open(f'{S}/old/result.json','w'), indent=1); await br.close()
asyncio.run(main())
