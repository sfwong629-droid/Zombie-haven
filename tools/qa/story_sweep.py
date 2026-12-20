"""Story-steps sweep (overnight bug hunt, 20 Dec 2026): which of the story's steps fire in a bot town, and on which day.
    python3 tools/qa/story_sweep.py SEED MAX_DAYS BUDGET_SECONDS OUT_DIR [helped|left|none]
The whole-game bug sweep (tools/qa/bug_sweep.py: the balance bot, its hourly bug checks, a save-and-load round trip every RT_EVERY days),
plus a story probe every game hour: the first day, hour and level each story step was seen. FAST_LVL=1 as in bug_sweep.
The town is made to look as if it came through the opening (S.sc2 = { charger: 1 }, the choice of the run in S.bittenMan), which the
bot's ?test= page skips; 'none' leaves it as the bot's page has it. The game is not changed.
Writes OUT_DIR/s<seed>.jsonl, s<seed>_bugs.json (as bug_sweep) and s<seed>_story.json (every step: day, hour, level; the list of steps never seen)."""
import asyncio, sys, os, json, time, re
HERE = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(HERE, 'bug_sweep.py')).read(); _src = _src[:_src.rindex('asyncio.run(main())')]   # only the last line: the file also names it inside a string
BS = {'__file__': os.path.join(HERE, 'bug_sweep.py'), '__name__': 'bug_sweep'}; exec(compile(_src, 'bug_sweep.py', 'exec'), BS)
BS['EXPOSE'] = BS['EXPOSE'] + ' STORY, SCENES, CUTS, HV, HV_FAC, playCut, fileStore, sceneEnd, eventQueue,'
SETUP, DAY, AP, BUG, R = BS['SETUP'], BS['DAY'], BS['AP'], BS['BUG'], BS['R']
from playwright.async_api import async_playwright

PROBE = r"""(pick) => {
  const Z = ZH, S = Z.S, P = window.SP = { seen: {}, order: [] };
  const mark = (k) => { if (P.seen[k]) return; P.seen[k] = { d: S.day, h: S.hour, lv: S.lvl || 1 }; P.order.push(k); };
  P.mark = mark;
  if (pick !== 'none') { S.sc2 = S.sc2 || { charger: 1 }; if (pick) S.bittenMan = pick; }
  /* every STORY event and every cut, when it runs */
  for (const [k, e] of Object.entries(Z.STORY)) { const r0 = e.run; e.run = function (...a) { mark('event:' + k); return r0.apply(this, a); }; }
  const pc = Z.playCut; P.cuts = []; Z.__playCut = pc;
  const ALL = () => {
    const out = [];
    for (const id of Object.keys(Z.SCENES)) out.push('scene:' + id);
    for (const k of Object.keys(Z.STORY)) out.push('event:' + k);
    for (const k of Object.keys(Z.HV)) { out.push('hv ask:' + k); out.push('hv done:' + k); }
    for (const k of Object.keys(Z.HV_FAC)) out.push('hv faction first text:' + k);
    for (const k of ['charger', 'dusk', 'dawn']) out.push('opening:' + k);
    out.push('hv:opened', 'hv:echo', 'hv:dusk');
    return out; };
  P.all = ALL;
  P.probe = () => {
    const sc = (S.sc || {}).done || {}; for (const id in sc) mark('scene:' + id);
    const H = S.hv || {}; for (const k in H.sent || {}) mark('hv ask:' + k); for (const k in H.doneK || {}) mark('hv done:' + k); for (const k in H.fac || {}) mark('hv faction first text:' + k);
    if (H.opened) mark('hv:opened'); if (H.echo) mark('hv:echo'); if (H.dusk) mark('hv:dusk');
    const D = S.sc2 || {}; for (const k of ['charger', 'dusk', 'dawn']) if (D[k]) mark('opening:' + k);
    for (const [k, c] of Object.entries(S.ch || {})) { mark('choice:' + k); for (const x of c.log || []) mark('choice:' + k + '=' + x[1]); }
    for (const [k, F] of Object.entries(S.fac || {})) { if (!F) continue; if (F.met) mark('faction met:' + k); if (F.ally) mark('faction ally:' + k); if (F.war) mark('faction war:' + k); if (F.beaten) mark('faction beaten:' + k); if (F.att >= 50) mark('faction friendly 50+:' + k); if (F.att <= -50) mark('faction hostile -50:' + k); if (F.taken) mark('faction taken:' + k); if (F.immune) mark('faction immune picked:' + k); if (F.june) mark('june jar:' + k); }
    const Fs = S.files || {}; for (const id in Fs.p || {}) mark('file:' + id.replace(/\.\d+$/, '') ); for (const id in Fs.ph || {}) mark('phone filed:' + id);
    if ((S.phones || []).length) for (const p of S.phones) mark('phone on the ground:' + p.k);
    if (S.denny) { mark('denny:' + S.denny.k); if (S.denny.open) mark('denny:A phone opened'); if (S.denny.pick) mark('denny:pick=' + S.denny.pick); if (S.denny.in) mark('denny:in the Haven'); }
    if (S.sv.some((q) => q.fever)) mark('fever:someone has bite fever'); if (S.sv.some((q) => q.fever && q.fever.pick)) mark('fever:pickles given'); if (S.sv.some((q) => q.fever && q.fever.med)) mark('fever:medicine given');
    if ((S.pickles || 0) > 0) mark('pickles in stock'); if ((S.bodies || []).length) mark('body to see to'); if (S.grave1) mark('first grave'); if ((S.graves || 0) > 0) mark('a grave');
    if (S.z.some((z) => z.turned)) mark('a body got up (turned)'); if (S.sv.some((q) => q.immune)) mark('immune survivor');
    for (const b of S.banners || []) mark('banner:' + (b.route || b.k || '?'));
    for (const [k, M] of Object.entries(S.shMem || {})) { if (M && (M.won || M.secured)) mark('stronghold won:' + k); if (M && M.doctor) mark('stronghold:' + k + ' doctor found'); if (M && M.unsealed) for (const r in M.unsealed) mark('stronghold room opened:' + k + '.' + r); }
    for (const k in S.keyItems || {}) mark('key item:' + k);
    if (S.finale) mark('finale started'); if (S.won) mark('won'); if (S.radioDone) mark('radio1 done flag');
    for (const k in (S.tut || {})) mark('tut:' + k);
    if (S.tins != null) mark('tins exist'); if (S.eat) mark('eat mode:' + S.eat);
  };
}"""

async def main():
    seed, maxd, budget, out = int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
    pick = sys.argv[5] if len(sys.argv) > 5 else 'helped'
    os.makedirs(out, exist_ok=True); t0 = time.time(); srv, port = R.serve()
    async with async_playwright() as p:
        br = await p.chromium.launch(); res = os.environ.get('RESUME')
        if res:
            b = json.load(open(res)); sv = b.get('save') or b; t_ = sv.get('time') or int(time.time() * 1000)
            if os.environ.get('TESTTOWN'): sv['S']['testTown'] = {'lvl': sv['S'].get('lvl'), 'build': ''}; sv['S']['townName'] = 'Test · Level %s' % sv['S'].get('lvl')   # TESTTOWN=1: as the title's Test towns loads it (assets/testtowns)
            ctx, pg, errs = await BS['open_game'](br, port, 'story%d' % seed, json.dumps({**sv, 'sid': 'import', 'time': t_}), t_)
        else: ctx, pg, errs = await BS['open_game'](br, port, 'story%d' % seed)
        await pg.evaluate(SETUP, seed)
        if res: await pg.evaluate("()=>{__awayMs=-ZH.tick*1000/60}")
        await pg.evaluate(AP); await pg.evaluate("()=>{AP.exp=true;AP.long=true;AP.expert=true}"); await pg.evaluate(BUG); await pg.evaluate(PROBE, pick)
        await pg.evaluate("()=>{const h0=AP.hour;AP.hour=function(){h0();try{SP.probe()}catch(e){SP.err=String(e)}if(ZH.S.cut&&ZH.S.cut.scene){SP.cutSkips=(SP.cutSkips||0)+1;ZH.sceneEnd(true)}};const t0=AP.tick;AP.tick=function(){t0();const ip=document.getElementById('infoPanel');if(ip&&ip.classList.contains('show')){SP.menuCloses=(SP.menuCloses||0)+1;ZH.closeP()}}}")   # a scene plays on requestAnimationFrame, which this page has off: the bot taps Skip. A menu left open (the bot taps the dawn card's "Open the map") holds every card behind a newcomer's for good: the bot closes it, as a player would
        await pg.evaluate("(v)=>{window.__fastLv=v}", os.environ.get('FAST_LVL') == '1')
        f = open(os.path.join(out, 's%d.jsonl' % seed), 'a' if res else 'w'); n = 0; rts = []
        def dump():
            pass
        while n < maxd and time.time() - t0 < budget:
            d = await pg.evaluate(DAY, 24); d['bug'] = await pg.evaluate("()=>BUG.dayOut()")
            d['errs'] = errs[:]; errs.clear()
            if d['errs']: await pg.evaluate("(e)=>{for(const x of e)BUG.flag('page error',x.slice(0,200)+' day '+ZH.S.day)}", d['errs'])
            for x in d.get('timerErrs') or []: await pg.evaluate("(x)=>BUG.flag('error in a timer',x.slice(0,200))", x)
            if d.get('stepErr'): await pg.evaluate("(x)=>BUG.flag('the game step threw',x.slice(0,200))", d['stepErr'])
            for x in d.get('issues') or []: await pg.evaluate("(x)=>BUG.flag('long-run check',x)", x)
            n += 1
            if n % int(os.environ.get('RT_EVERY', '15')) == 0:
                try: rt = await BS['round_trip'](br, port, pg, seed)
                except Exception as e: rt = ['round trip failed: ' + str(e)[:200]]
                d['roundTrip'] = rt; rts.append({'day': d['day'], 'diff': rt})
                for x in rt: await pg.evaluate("(x)=>BUG.flag('save and load',x.slice(0,240)+' day '+ZH.S.day)", x)
            d['story'] = await pg.evaluate("()=>SP.order.length"); d['cards'] = await pg.evaluate("()=>{const m=document.getElementById('eventModal');return {q:ZH.eventQueue.length,head:ZH.eventQueue.slice(0,3).map(e=>(e.title||e.short||'?').slice(0,30)),modal:m?m.innerHTML.replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').slice(0,80):'',cut:ZH.S.cut?(ZH.S.cut.scene||ZH.S.cut.ph||1):0,skips:SP.cutSkips||0,closes:SP.menuCloses||0}}")
            f.write(json.dumps(d) + '\n'); f.flush()
            if n % 10 == 0:
                try:
                    t = await pg.evaluate("()=>{ZH.saveGame&&ZH.saveGame();return ZH.backupText((ZH.SLOT||1)-1)}")
                    if t: open(os.path.join(out, 's%d_d%d.json' % (seed, d['day'])), 'w').write(t)
                except Exception as e: print('backup failed', e, flush=True)
            if n % 5 == 0 or n < 3:
                found = await pg.evaluate("()=>BUG.found.length")
                print('seed', seed, 'day', d['day'], 'level', d.get('lvl'), 'pop', d['sv'], 'ms', d['ms'], 'findings', found, 'story', d['story'], round(time.time() - t0), 's', flush=True)
            json.dump({'found': await pg.evaluate("()=>BUG.found"), 'roundTrips': rts, 'days': n, 'resumed': res}, open(os.path.join(out, 's%d_bugs%s.json' % (seed, '_r' if res else '')), 'w'), indent=0)
            st = await pg.evaluate("()=>{const all=SP.all();return {seen:SP.seen,order:SP.order,never:all.filter(k=>!SP.seen[k]),err:SP.err||null,day:ZH.S.day,lvl:ZH.S.lvl,pick:ZH.S.bittenMan||null}}")
            json.dump(st, open(os.path.join(out, 's%d_story%s.json' % (seed, '_r' if res else '')), 'w'), indent=0)
            if d.get('stepErr') or d.get('sv', 1) == 0: break
        await br.close()
    print('done seed', seed, 'days', n, 'in', round(time.time() - t0), 's')
asyncio.run(main())
