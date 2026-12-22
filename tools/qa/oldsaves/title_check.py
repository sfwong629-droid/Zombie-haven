"""Old-save check, part 4 (overnight 20 Dec): the way a player really meets an old save. For each older build: its last save in slot 1 and a
mid-game save in slot 2, the title screen opens (slot cards read the old saves), the build's own exported backup (Backups -> Export) is read
and imported into slot 3, and slots 1 and 3 are played from the title (?play=1 with the slot chosen), as the Continue button does.
    python3 tools/qa/oldsaves/title_check.py OUT.json SAVE_DIR [SAVE_DIR ...]"""
import asyncio, sys, os, json, time, importlib.util
from playwright.async_api import async_playwright
spec = importlib.util.spec_from_file_location('lc', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'load_check.py'))
src = open(spec.origin).read().split('\nasync def main():')[0]; LC = {'__file__': spec.origin}; exec(compile(src, 'load_check', 'exec'), LC)

async def page(br, port, ls, url):
    ctx = await br.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    await ctx.add_init_script("window.ZH_NO_LOAD_WAIT=1;if(!sessionStorage.getItem('zhPut')){sessionStorage.setItem('zhPut','1');localStorage.clear();const L=" + json.dumps(ls) + ";for(const k in L)localStorage.setItem(k,L[k]);if(L.zhSlot)sessionStorage.setItem('zhSlot',L.zhSlot)}")
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    await pg.goto(f'http://127.0.0.1:{port}/index.html' + url)
    try: await pg.wait_for_function('window.ZH && ZH.S', timeout=60000)
    except Exception as e: errs.append('never started ' + str(e)[:100])
    await pg.wait_for_timeout(2500); return ctx, pg, errs

async def main():
    out = sys.argv[1]; dirs = sys.argv[2:]; srv, port = LC['serve'](); res = []
    async with async_playwright() as p:
        br = await p.chromium.launch()
        for d in dirs:
            r = {'dir': d}
            try:
                end, mid = json.load(open(os.path.join(d, 'end.json'))), None
                for m in ['d15', 'd8', 'd3', 'fresh']:
                    if os.path.exists(os.path.join(d, m + '.json')): mid = json.load(open(os.path.join(d, m + '.json'))); break
                ls = dict(end.get('ls') or {}); ls['zombieHavenR1'] = end['save']; ls['zombieHavenR1_s2'] = mid['save']; ls.pop('zombieHavenR1_s3', None); ls['zhSlot'] = '1'
                bk = open(os.path.join(d, '_backup.txt')).read() if os.path.exists(os.path.join(d, '_backup.txt')) else None
                ctx, pg, errs = await page(br, port, ls, '')
                r['title'] = await pg.evaluate("""(bk)=>{const o={};try{o.slots=[0,1,2].map(i=>{const x=ZH.slotInfo(i);return x&&{name:x.name,day:x.day,broken:!!x.broken}})}catch(e){o.slotErr=String(e)}
                  o.cards=document.querySelectorAll('#slots .slot, .slot').length;o.titleShown=!!document.getElementById('title')&&getComputedStyle(document.getElementById('title')).display!=='none';
                  if(bk){try{const b=ZH.parseBackup(bk);o.parse={ok:b.ok,why:b.why,day:b.day,newer:b.newer};const w=ZH.importBackup(2,bk);o.imp={ok:w.ok,why:w.why}}catch(e){o.impErr=String(e).slice(0,200)}}return o}""", bk)
                r['titleErrs'] = errs; await ctx.close()
                exp = {'s1': json.loads(end['save'])['S'].get('day'), 's2': json.loads(mid['save'])['S'].get('day')}; r['expect'] = exp
                for slot in ['1', '3'] if bk else ['1']:
                    ls2 = dict(ls); ls2['zhSlot'] = slot
                    if slot == '3': ls2['zombieHavenR1_s3'] = json.dumps({**json.loads(bk)['save'], 'sid': 'import'}) if json.loads(bk).get('save') else None
                    ls2 = {k: v for k, v in ls2.items() if v is not None}
                    ctx, pg, errs = await page(br, port, ls2, '?play=1&nocut=1')
                    r['play' + slot] = await pg.evaluate("()=>({day:ZH.S.day,name:ZH.S.townName,sv:ZH.S.sv.length,b:ZH.world.buildings.length,from:ZH.loadedFrom,blocked:ZH.saveBlocked,modal:((document.getElementById('eventModal')||{}).innerText||'').slice(0,200)})")
                    r['play' + slot + 'Errs'] = errs; await ctx.close()
            except Exception as e: r['harnessErr'] = str(e)[:300]
            res.append(r); print(json.dumps(r)[:400], flush=True)
        await br.close()
    json.dump(res, open(out, 'w'), indent=1)

asyncio.run(main())
