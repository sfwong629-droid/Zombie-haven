"""Save and load at awkward moments (overnight bug hunt, 20 Dec 2026).
    python3 tools/qa/save_moments.py OUT_DIR [moment ...]
For each moment: a town (a Test town file, or a new ?test= town) is set up at that moment with the game's own code, saved
(ZH.saveGame, then ZH.backupText as Backup -> Copy text gives it), loaded in a fresh page the way Import leaves it (the save in
the slot), compared with what was there before (people, health, modes, jobs, buildings, sites, upgrades, stock, story flags,
trips, the truck, the trader, the boss, zombies), then played GAME_HOURS game hours (default 3) with a look every hour
(page errors, the step throwing, broken numbers, a state that should have ended). No 3D: the sim only, as bug_sweep.py.
Writes OUT_DIR/moments.json and prints one block per moment. The game is not changed."""
import asyncio, sys, os, json, time, re
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'tests'))
import run_tests as R
from playwright.async_api import async_playwright
EXPOSE = 'backupText, importBackup, moveBuilding, TT_JUMPS, ttGuest, scStart, scStore, hvBurst, hvSend, feverStart, dhStart, roamGroup, newcomer, guestCard: () => guest, getMoving: () => moving, endBuildMode, bossNear, levelUpStart: (typeof lvStart === "function" ? lvStart : null), fileStore, SCENES, HV, OFF,'
TT = os.path.join(ROOT, 'assets', 'testtowns')
GAME_HOURS = int(os.environ.get('GAME_HOURS', '3'))

SNAP = r"""() => { const S = ZH.S, W = ZH.world; const r = (v) => typeof v === 'number' ? Math.round(v * 10) / 10 : v;
  const md = (m) => m;
  return {
    clock: { day: S.day, hour: S.hour, lvl: S.lvl, rank: S.rank },
    sv: Object.fromEntries(S.sv.map((s) => [s.id, { name: s.name, job: s.job, hp: Math.round(s.hp), max: Math.round(s.max), l: s.l, mode: ['down', 'hospital', 'away', 'errand', 'carried'].includes(s.mode) ? s.mode : 'up', fever: s.fever ? JSON.stringify(s.fever) : '', eq: s.eq ? [s.eq.weapon, s.eq.armor, s.eq.acc, s.eq.head].join('|') : '', skills: (s.skills || []).length, pet: s.pet ? s.pet.kind : '', immune: s.immune ? 1 : 0, sat: Math.round(s.sat || 0), house: (ZH.world.buildings.find((b) => (b.res || []).includes(s.id) || b.owner === s.id) || {}).type || '' }])),
    b: W.buildings.map((b) => b.type + '@' + b.x + ',' + b.y + 'r' + ((b.rot | 0) & 3) + (b.burnt ? '!' : '') + (b.upg ? '^' + b.upg.to : '') + (b.staff ? '#' + b.staff.id : '')).sort(),
    walls: W.walls.size, edges: W.edges ? W.edges.size : 0,
    sites: (S.sites || []).map((j) => (j.type || (j.b && j.b.type) || '?') + '@' + (j.x != null ? j.x + ',' + j.y : '')).sort(),
    stock: Object.fromEntries(['food', 'water', 'wood', 'stone', 'mat', 'fuel', 'meds', 'ammo', 'cloth', 'ren', 'rp', 'tins', 'pickles'].map((k) => [k, r(S[k])])),
    trip: S.trip ? { dest: S.trip.dest, risk: S.trip.risk, phase: S.trip.phase, stage: S.trip.stage, members: S.trip.members.map((m) => m.id + ':' + Math.round(m.hp)).sort(), veh: S.trip.veh || null } : null,
    sh: S.sh ? { dest: S.sh.dest, units: S.sh.units.length } : null,
    truck: S.truck ? { mode: S.truck.mode || null, medics: (S.truck.medics || []).length } : null, help: S.help ? JSON.stringify(S.help) : null,
    boss: { bossOn: S.bossOn, nextBoss: S.nextBoss, bossDay: S.bossDay || null, vanguard: !!S.vanguard, dh: S.dh ? JSON.stringify(S.dh).slice(0, 120) : null, finale: S.finale ? JSON.stringify(S.finale) : null },
    lq: S.lq ? { to: S.lq.to, ev: S.lq.ev, must: S.lq.must, done: S.lq.done, base: S.lq.base, gifts: S.lq.gifts } : null, lvGifts: S.lvGifts || [],
    trader: S.trader ? { mode: S.trader.mode, stock: (S.trader.stock || []).length } : null,
    fac: Object.fromEntries(Object.entries(S.fac || {}).map(([k, F]) => [k, F ? [F.met ? 1 : 0, Math.round(F.att || 0), F.ally ? 1 : 0, F.war ? 1 : 0, F.next || 0, F.raidUntil || 0] : null])),
    story: { ch: JSON.stringify(S.ch || {}), sc: JSON.stringify((S.sc || {}).done || {}), scCur: S.sc && S.sc.cur ? S.sc.cur.id + ':' + S.sc.cur.i : null, scQ: (S.sc && S.sc.q || []).join(','), hvSent: Object.keys((S.hv || {}).sent || {}).sort().join(','), hvDone: Object.keys((S.hv || {}).doneK || {}).sort().join(','), hvPend: ((S.hv || {}).pend || []).length, hvMsgs: ((S.hv || {}).msgs || []).length, storyQ: JSON.stringify(S.storyQ || []), denny: JSON.stringify(S.denny || null), files: Object.keys((S.files || {}).p || {}).length, bodies: (S.bodies || []).length, grave1: S.grave1 || null, sc2: JSON.stringify(S.sc2 || null), mission: S.mission ? String(S.mission.name || S.mission.text || '').slice(0, 40) : null, tut: JSON.stringify(S.tut || {}) },
    misc: { inv: Object.keys(S.inv || {}).length, banners: (S.banners || []).length, fallen: (S.fallen || []).length, kids: (S.kids || []).length, pets: (S.pets || []).length, posts: (S.posts || []).length, leads: (S.leads || []).length, res: Object.keys(S.res || {}).length, veh: JSON.stringify(S.veh || {}).slice(0, 200), shMem: Object.keys(S.shMem || {}).sort().join(','), keyItems: Object.keys(S.keyItems || {}).sort().join(','), requests: (S.requests || []).length, guest: ZH.guestCard ? (ZH.guestCard() ? ZH.guestCard().name : null) : '?', moving: ZH.getMoving && ZH.getMoving() ? ZH.getMoving().type : null },
    z: (() => { const o = {}; for (const z of S.z) if (z.hp > 0) { const k = z.human ? 'human' : z.type; o[k] = (o[k] || 0) + 1; } return o; })(),
  } }"""

def diff(a, b, path=''):
    out = []
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            out += diff(a.get(k), b.get(k), path + '.' + k if path else k)
    elif isinstance(a, list) and isinstance(b, list):
        sa, sb = [json.dumps(x) for x in a], [json.dumps(x) for x in b]
        lost, new = [x for x in sa if x not in sb], [x for x in sb if x not in sa]
        if lost or new: out.append('%s: lost %s; new %s' % (path, lost[:6], new[:6]))
    elif a != b:
        if isinstance(a, (int, float)) and isinstance(b, (int, float)) and abs(a - b) <= max(1, abs(a) * .02): return out
        out.append('%s: %s -> %s' % (path, str(a)[:200], str(b)[:200]))
    return out

def town(lv):
    d = json.load(open(os.path.join(TT, 'L%d.json' % lv))); sv = d.get('save') or d
    sv['S']['testTown'] = {'lvl': lv, 'build': ''}; return sv

async def open_game(br, port, tag, save=None, now=None):
    ctx = await br.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, is_mobile=True, has_touch=True)
    async def expose(route):
        res = await route.fetch(); t = (await res.text()).replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, ' + EXPOSE, 1)
        await route.fulfill(body=t, content_type='application/javascript')
    await ctx.route(re.compile(r'js/game\.js'), expose)
    if now: await ctx.add_init_script("(()=>{const n0=%d,p0=performance.now();Date.now=()=>n0+Math.round(performance.now()-p0);})();" % now)
    if save: await ctx.add_init_script("try{if(!sessionStorage.getItem('zhPut')){localStorage.setItem('zombieHavenR1'," + json.dumps(save) + ");localStorage.setItem('zhSlot','1');sessionStorage.setItem('zhPut','1');}}catch(e){}")
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    await pg.goto(f'http://127.0.0.1:{port}/index.html?test={tag}&nocut=1')
    await pg.wait_for_function('window.ZH && ZH.S && ZH.S.sv.length > 0', timeout=30000)
    await pg.evaluate("()=>{window.requestAnimationFrame=()=>0}")
    return ctx, pg, errs

CLOSE = "()=>{for(let i=0;i<10;i++){const bs=[...document.querySelectorAll('#eventModal button')];if(!bs.length)break;(bs.find(b=>/ok|got it|later|close|good|turn away|not now|leave/i.test(b.textContent))||bs[bs.length-1]).click();}}"

# each moment: base town (level or None for a new town), setup JS (returns a note), then 'until' JS polled every 60 ticks (up to max ticks), then 'after' JS run after the
# load and the game hours (returns a list of problems)
M = {
  'trip_out': (9, "()=>{const S=ZH.S;S.food=S.water=200;const sq=ZH.expAutoSquad(3).map(q=>q.id);const r=ZH.startExpedition('houses','low',sq);return JSON.stringify(r)}",
     "()=>!!ZH.S.trip&&ZH.S.trip.stage>=1", 3000,
     "()=>{const S=ZH.S,o=[];if(S.trip)o.push('trip still out after the hours: '+S.trip.phase+' stage '+S.trip.stage);return o}"),
  'trip_coming_back': (9, "()=>{const S=ZH.S;S.food=S.water=200;const sq=ZH.expAutoSquad(3).map(q=>q.id);return JSON.stringify(ZH.startExpedition('houses','low',sq))}",
     "()=>!!ZH.S.trip&&ZH.S.trip.phase==='back'", 9000, "()=>{const S=ZH.S,o=[];if(S.trip)o.push('trip still out: '+S.trip.phase);return o}"),
  'stronghold_fight': (12, "()=>{const S=ZH.S;S.food=S.water=200;S.shTryDay={};const d=Object.keys(ZH.SH_DEFS||{}).length?null:null;const sq=S.sv.filter(q=>q.hp>0&&q.mode!=='down').slice(0,4).map(q=>q.id);let r;for(const d of ['prison','clinic','lab7','records','mast','mall','sh_spring','sh_summer','sh_autumn','sh_winter']){r=ZH.startStronghold(d,sq,{quiet:true});if(r&&r.ok)return d+' '+JSON.stringify(r)}return JSON.stringify(r)}",
     "()=>!!ZH.S.sh&&ZH.S.sh.zs.some(z=>z.hp<=0)", 4000, "()=>{const S=ZH.S,o=[];if(S.sh)o.push('stronghold still on after load');if(S.sv.some(q=>q.hp>q.max+0.5))o.push('hp over max');return o}"),
  'boss_night_fight': (9, "()=>{ZH.TT_JUMPS.find(j=>j.k==='boss').go();return 'boss jump'}",
     "()=>ZH.S.z.some(z=>z.type==='boss'&&z.hp>0)", 9000,
     "()=>{const S=ZH.S,o=[];return o}"),
  'everyone_down_truck': (9, "()=>{return ZH.TT_JUMPS.find(j=>j.k==='down').go()}",
     "()=>!!ZH.S.truck&&(ZH.S.truck.medics||[]).some(m=>m.carrying||m.mode==='rescueCarry')", 6000,
     "()=>{const S=ZH.S,o=[];const d=S.sv.filter(q=>q.mode==='down');if(d.length)o.push(d.length+' still down after the hours: '+d.map(q=>q.name).join(','));if(S.truck)o.push('truck still here: '+JSON.stringify(S.truck).slice(0,200));return o}"),
  'one_down_being_carried': (9, "()=>{const S=ZH.S,q=S.sv.find(q=>q.hp>0&&q.mode!=='down'&&q.job!=='Medic');q.hp=0;S.z=[];return q.name}",
     "()=>ZH.S.sv.some(q=>q.rescuing||q.carrying)", 3000,
     "()=>{const S=ZH.S,o=[];const d=S.sv.filter(q=>q.mode==='down');if(d.length)o.push(d.length+' still down: '+d.map(q=>q.name+' '+q.why).join(';'));return o}"),
  'building_upgrade_running': (9, "()=>{const S=ZH.S;S.wood=S.mat=S.stone=999;const b=ZH.world.buildings.find(b=>ZH.DEFS[b.type].next&&ZH.upgradeCheck(b).ok&&ZH.upgradeBuilding(b));return b?b.type:'none'}",
     "()=>ZH.world.buildings.some(b=>b.upg&&b.upg.got&&Object.keys(b.upg.got).length)||ZH.tick>900", 4000,
     "()=>{return []}"),
  'building_site': (9, "()=>{const S=ZH.S,W=ZH.world,Wd=ZH.Wd,D=Wd.DEFS,B=Wd.BUILD;S.wood=S.mat=S.stone=999;for(const t of ['tent','crates','barrel','farm']){const d=D[t];for(let y=B.y0;y<=B.y1-d.h+1;y++)for(let x=B.x0;x<=B.x1-d.w+1;x++){if(Wd.placementCheck(W,x,y,d,null).ok){ZH.newSite(t,x,y);return t+'@'+x+','+y}}}return 'none'}",
     "()=>true", 300, "()=>{return []}"),
  'building_being_moved': (9, "()=>{const W=ZH.world,b=W.buildings.find(b=>b.type==='tent')||W.buildings.find(b=>b.type!=='hq');ZH.moveBuilding(b);return b.type+'@'+b.x+','+b.y}",
     "()=>true", 30, "()=>{return []}"),
  'trader_visit': (9, "()=>{ZH.traderArrive();return 'trader'}", "()=>ZH.S.trader&&(ZH.S.trader.mode==='stay'||ZH.tick>1500)", 3000,
     "()=>{return []}"),
  'newcomer_card': (9, "()=>{const S=ZH.S;S.z=[];S.food=S.water=99;return ZH.TT_JUMPS.find(j=>j.k==='guest').go()}", "()=>!!document.querySelector('#eventModal .liveCard')", 3000,
     "()=>{return []}"),
  'raiders_in_town': (9, "()=>{ZH.spawnRaid('toll');return 'raid'}", "()=>ZH.S.z.some(z=>z.human&&z.hp>0&&ZH.Wd.inTown(Math.floor(z.w.x),Math.floor(z.w.y)))", 4000,
     "()=>{return []}"),
  'day_horde': (9, "()=>{return ZH.TT_JUMPS.find(j=>j.k==='dayhorde').go()}", "()=>ZH.S.z.some(z=>z.dh&&z.hp>0)", 4000,
     "()=>{const S=ZH.S;return S.dh&&S.hour>=20?['day horde still on at night: '+JSON.stringify(S.dh).slice(0,150)]:[]}"),
  'gift_waiting': (9, "()=>{const S=ZH.S;S.giftSeen=1;S.__g=(S.lvGifts||[]).length+1;ZH.giftGive((S.lvl||1)+1);return 'gift'}", "()=>true", 60,
     "()=>{const S=ZH.S;return (S.lvGifts||[]).length>=S.__g?[]:['the gift is gone']}"),
  'story_card_open': (5, "()=>{ZH.showEventPopup({thread:'green',msgs:['Hello'],title:'GREENWATER',text:'\"Hello\"',short:'June texts.',buttons:[{label:'Yes',fn:()=>{ZH.S.__yes=1}},{label:'No'}]});return 'card'}",
     "()=>!!document.getElementById('eventModal').innerHTML", 60, "()=>{return []}"),
  'scene_playing': (3, "()=>{const S=ZH.S;S.lvl=2;S.hour=10;ZH.scStore().done={};ZH.scStart('rot');ZH.step(120);return JSON.stringify(S.sc.cur)}", "()=>!!ZH.S.sc&&!!ZH.S.sc.cur&&ZH.S.sc.cur.i>=2", 2000,
     "()=>{const S=ZH.S,o=[];if(!(S.sc.done||{}).rot)o.push('the scene never finished after the load: '+JSON.stringify(S.sc.cur));return o}"),
  'chat_burst_pending': (3, "()=>{ZH.hvBurst([['Lena','one'],['Ben','two'],['Amy','three']]);return ((ZH.S.hv||{}).pend||[]).length+''}", "()=>true", 1, "()=>{const H=ZH.S.hv||{};return (H.pend||[]).length?['chat texts still waiting after load: '+H.pend.length]:[]}"),
  'bite_fever': (5, "()=>{const S=ZH.S,q=S.sv.find(q=>q.hp>0&&q.mode!=='down');ZH.feverStart(q);return q.name}", "()=>true", 30, "()=>{return []}"),
  'body_to_see_to': (9, "()=>{const S=ZH.S;const b={id:++S.seq,name:'Test Body',w:{...S.sv[0].w},t:S.day*24+S.hour+3};(S.bodies=S.bodies||[]).push(b);return 'body'}", "()=>true", 30,
     "()=>{const S=ZH.S;return (S.bodies||[]).length?['body still waiting: '+JSON.stringify(S.bodies[0]).slice(0,150)]:[]}"),
  'phone_on_ground': (5, "()=>{const S=ZH.S;(S.phones=S.phones||[]).push({k:'walker',w:{...S.sv[0].w},d:S.day-1});return 'phone'}", "()=>true", 30, "()=>{return []}"),
  'hospital_stay': (9, "()=>{const S=ZH.S,q=S.sv.find(q=>q.hp>0&&q.mode!=='down');q.hp=0;q.mode='down';S.help={...(S.help||{}),coming:ZH.tick+60,auto:S.day+30,self:true};return q.name}", "()=>ZH.S.sv.some(q=>q.mode==='hospital')", 6000, "()=>{return []}"),
  'denny_walker': (3, "()=>{const S=ZH.S;S.bittenMan='left';S.lvl=3;S.hour=21;ZH.step(1500);return JSON.stringify({dz:S.z.filter(z=>z.denny).length})}", "()=>ZH.S.z.some(z=>z.denny&&z.hp>0)", 3000,
     "()=>{const S=ZH.S;return []}"),
  'denny_thanks_card': (5, "()=>{const S=ZH.S;S.z=[];S.food=S.water=200;S.hour=10;S.bittenMan='helped';S.tins=S.tins||0;const F=ZH.fac('green');F.met=true;F.att=Math.max(F.att||0,30);F.ally=F.ally||false;S.denny={k:'B',b1:S.day-3};ZH.scStore().done.dennyB1=S.day-3;delete ZH.scStore().done.dennyB2;S.hv=S.hv||{msgs:[],sent:{},asked:{}};S.hv.pend=[];return 'denny B'}",
     "()=>ZH.eventQueue.some(e=>e.ask==='denny')||/Greenwater/.test(document.getElementById('eventModal').textContent)", 6000,
     "()=>{const S=ZH.S,o=[];if(!S.denny||!S.denny.pick){const seen=ZH.eventQueue.some(e=>e.ask==='denny')||/Greenwater/.test(document.getElementById('eventModal').textContent);if(!seen)o.push('Denny thank-you card lost: '+JSON.stringify(S.denny)+' dennyB2 done '+((S.sc||{}).done||{}).dennyB2)}return o}"),
  'helix_card_open': (9, "()=>{const S=ZH.S;S.z=[];const F=ZH.fac('helix');F.met=false;S.day=Math.max(S.day,25);S.lvl=Math.max(S.lvl,9);ZH.STORY.helix1.run();return F.immune||'?'}",
     "()=>!!document.getElementById('eventModal').innerHTML", 60, "()=>{const S=ZH.S;return S.sv.some(q=>q.immune)?[]:['no immune survivor after load']}"),
  'night_horde': (9, "()=>{const S=ZH.S;S.hour=22;return 'night'}", "()=>ZH.S.z.filter(z=>z.hp>0).length>8", 6000,
     "()=>{return []}"),
  'finale_night': (20, "()=>{const S=ZH.S;S.finale={day:S.day,night:1,lost0:(S.fallen||[]).length,pop0:S.sv.length};S.nextBoss=S.day+6;S.hour=20;return 'finale night 2 at 21:00'}",
     "()=>ZH.S.finale&&ZH.S.finale.night>=2&&ZH.S.z.filter(z=>z.hp>0&&z.mob).length>10", 9000,
     "()=>{const S=ZH.S,o=[];if(!S.finale&&!S.won)o.push('finale gone after load');return o}"),
  'boss_vanguard': (9, "()=>{ZH.TT_JUMPS.find(j=>j.k==='boss').go();return 'boss jump'}",
     "()=>!!ZH.S.vanguard&&ZH.S.z.filter(z=>z.hp>0&&z.mob).length>5", 9000,
     "()=>{const S=ZH.S,o=[];if(!S.bossKills&&S.bossOn==null&&!S.vanguard&&!S.z.some(z=>z.type==='boss'))o.push('the boss never came after a load mid-vanguard: bossOn '+S.bossOn+' kills '+S.bossKills);return o}"),
  'trip_encounter': (9, "()=>{const S=ZH.S;S.food=S.water=200;const sq=ZH.expAutoSquad(3).map(q=>q.id);return JSON.stringify(ZH.startExpedition('warehouse','medium',sq))}",
     "()=>!!ZH.S.trip&&!!ZH.S.trip.enc", 30000, "()=>{const S=ZH.S,o=[];if(S.trip&&S.trip.enc)o.push('trip encounter still waiting after the hours: '+JSON.stringify(S.trip.enc).slice(0,120));return o}"),
  'new_town_day1': (None, "()=>{const S=ZH.S;S.sc2={charger:1};ZH.hvSend&&ZH.hvSend('start');return JSON.stringify({pend:((S.hv||{}).pend||[]).length,msgs:((S.hv||{}).msgs||[]).length})}", "()=>true", 30,
     "()=>{const H=ZH.S.hv||{};return []}"),
  'level20': (20, "()=>'L20'", "()=>true", 30, "()=>{return []}"),
  'level17_play': (17, "()=>'L17'", "()=>true", 30, "()=>{return []}"),
  'finale_running': (20, "()=>{const S=ZH.S;const ok=ZH.signalReady&&ZH.signalReady();if(!ok)return 'signal not ready';ZH.startFinale();return 'finale'}", "()=>true", 60, "()=>{return []}"),
}

async def run_moment(br, port, name, spec, now0):
    lv, setup, until, maxt, after = spec
    save = json.dumps({**town(lv), 'sid': 'import', 'time': now0}) if lv else None
    ctx, pg, errs = await open_game(br, port, 'mo_' + name, save, now0 if lv else None)
    res = {'moment': name, 'town': lv, 'problems': []}
    try:
        await pg.evaluate("()=>{ZH.S.hour=Math.max(ZH.S.hour,9)}") if name not in ('boss_night_fight',) else None
        await pg.evaluate(CLOSE)
        res['setup'] = await pg.evaluate(setup)
        reached = False; t = 0
        while t < maxt:
            if await pg.evaluate(until): reached = True; break
            await pg.evaluate("()=>ZH.step(60)"); t += 60
            if name not in ('newcomer_card', 'story_card_open', 'denny_thanks_card', 'helix_card_open', 'trip_encounter'): await pg.evaluate(CLOSE)
        res['reached'] = reached; res['ticks'] = t
        a = await pg.evaluate(SNAP)
        ok = await pg.evaluate("()=>ZH.saveGame()"); res['saveGame'] = ok
        raw = await pg.evaluate("()=>ZH.backupText((ZH.SLOT||1)-1)")
        if not raw: res['problems'].append('no backup text'); return res
        bk = json.loads(raw); sv = bk.get('save') or bk; now = await pg.evaluate("()=>Date.now()")
        # the Import path too: importBackup into slot 2 must accept the backup text
        imp = await pg.evaluate("(t)=>{try{const r=ZH.importBackup(1,t);return r&&r.ok?'ok':JSON.stringify(r)}catch(e){return 'threw '+e}}", raw)
        if imp != 'ok': res['problems'].append('importBackup refused the backup text: ' + imp)
        res['errsBefore'] = errs[:]
        if os.environ.get('CONTROL') != '1':   # CONTROL=1: no load, the same page plays on (what the hours look like without a save and load)
            await ctx.close()
            ctx, pg, errs = await open_game(br, port, 'mo2_' + name, json.dumps({**sv, 'sid': 'import', 'time': now}), now)
            await pg.wait_for_timeout(1500)
        b = await pg.evaluate(SNAP); res['diff'] = diff(a, b); res['before'] = a; res['afterLoad'] = b
        hours = []
        for h in range(GAME_HOURS):
            try: await pg.evaluate("()=>{for(let k=0;k<1000;k+=60)ZH.step(60)}")
            except Exception as e: res['problems'].append('step threw: ' + str(e)[:300]); break
            await pg.evaluate(CLOSE)
            c = await pg.evaluate("()=>{const S=ZH.S,o=[];for(const q of S.sv){if(!isFinite(q.hp)||!isFinite(q.w.x))o.push('broken number '+q.name);if(q.hp<=0&&q.mode!=='down')o.push(q.name+' at 0 hp not down');}for(const k of ['food','water','wood','mat','meds','ammo'])if(!isFinite(S[k])||S[k]<-0.01)o.push('stock '+k+' '+S[k]);return {d:S.day,h:S.hour,o,z:S.z.filter(z=>z.hp>0).length,down:S.sv.filter(q=>q.mode==='down').length}}")
            hours.append(c); res['problems'] += c['o']
        res['hours'] = hours
        res['problems'] += await pg.evaluate(after)
        res['end'] = await pg.evaluate(SNAP)
        res['errsAfter'] = errs[:]
        if errs: res['problems'].append('page errors after load: ' + ' | '.join(errs[:3]))
    except Exception as e:
        res['problems'].append('harness: ' + str(e)[:300])
    finally:
        await ctx.close()
    return res

async def main():
    out = sys.argv[1]; names = sys.argv[2:] or list(M)
    os.makedirs(out, exist_ok=True); srv, port = R.serve(); allr = []
    async with async_playwright() as p:
        br = await p.chromium.launch()
        for n in names:
            t0 = time.time(); r = await run_moment(br, port, n, M[n], int(time.time() * 1000)); r['secs'] = round(time.time() - t0)
            allr.append(r)
            print('==', n, 'town L%s' % r['town'], 'reached' if r.get('reached') else 'NOT REACHED', 'save', r.get('saveGame'), r['secs'], 's', '| setup', str(r.get('setup'))[:80])
            for x in r.get('diff', []): print('   diff ', x[:300])
            for x in r['problems']: print('   PROBLEM', x[:300])
            json.dump(allr, open(os.path.join(out, 'moments.json'), 'w'), indent=1)
        await br.close()
asyncio.run(main())
