// tools/balance/sh_probe2.js — Balance chat, 9 Dec 2026 (the overnight run of 8 Dec, job 2): the stronghold probe for the maps of 3D.277 to 3D.283.
//   node tools/balance/sh_probe2.js OUT.jsonl [TRIALS] [MAP:LV:N ...]      default: every redone stronghold at town level 5, 10, 15 and 20, squad of 6, 8 trials
// sh_probe.js clicks the old practice page and knows only the old room plan; this one starts the same practice run the page starts
// (the page's own squad: its jobs, weapons, armour by level, level = town level, capped at 12 by the game) on the plan maps.
// Two players per map: "unled" = the squad left to itself, with only the orders a map needs to be finished at all (its plan's botOrders:
// a switch, a thing to carry); "meds" = the same with three medkits used on anyone under 30% health (the old probe's "near certain" player).
// One JSON line per run: won, seconds, people down at the end, squad power against the place's recommended power, goals done.
// Starts its own small web server. The game is not changed.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..', '..'), TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const [, , OUT, TR, ...specs] = process.argv; const TRIALS = +(TR || 8);
(async () => { const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    let body = fs.readFileSync(f); if (f.endsWith(path.join('js', 'game.js'))) body = body.toString('utf8').replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, setMaxHp, SH_PLANS,'); r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(body); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?test=shprobe&nocut=1'); await p.waitForFunction('window.ZH && ZH.S && ZH.S.sv.length > 0', null, { timeout: 30000 }); await p.evaluate((no) => { window.requestAnimationFrame = () => 0; window.__noOrders = no[0]; for (const [k, v] of Object.entries(no[1])) ZH.SH_DEFS[k].tough = v; }, [!!process.env.ZH_NOORDERS, JSON.parse(process.env.ZH_TOUGH || '{}')]);   /* ZH_NOORDERS=1: not even the orders a map needs (the Prison's lever). ZH_TOUGH='{"prison":1.2}': a what-if for a place's 'tough' (enemy health and damage) */
  const Q = { clearCards: (p) => p.evaluate(() => { document.querySelectorAll('#eventModal button').forEach((q) => q.click()); }) }; const f = fs.openSync(OUT, 'a');
  const maps = await p.evaluate(() => Object.keys(ZH.SH_DEFS).filter((d) => !ZH.SH_DEFS[d].raid && ZH.SH_PLANS[d]));
  const list = specs.length ? specs.map((s) => s.split(':')).map(([m, lv, n]) => [m, +lv, +(n || 6)]) : maps.flatMap((m) => [5, 10, 15, 20].map((lv) => [m, lv, 6]));
  let seed = 1;
  for (const [map, lv, n] of list) for (const meds of [0, 3]) for (let i = 0; i < TRIALS; i++) { await Q.clearCards(p);
    const r = await p.evaluate(([map, lv, n, meds, seed]) => { const S = ZH.S, G = window.ZHG || {}, I = G.ITEMS || ZH.ITEMS || {}; if (S.sh) S.sh = null;
      const R0 = Math.random; let x = seed; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
      const jobs = ['Guard', 'Police Officer', 'Medic', 'Scavenger', 'Mechanic', 'Engineer', 'Guard', 'Police Officer'], wp = ['machete', 'rifle', 'pistol', 'crossbow', 'sledge', 'shotgun', 'katana', 'rifle'], ar = lv >= 9 ? 'kevlar' : lv >= 6 ? 'leather' : null;
      const sq = []; for (let i = 0; i < n; i++) { const q = ZH.mk('Probe' + i, jobs[i], lv, 0, 0, i); q.eq = { weapon: wp[i], armor: ar, head: null, acc: null }; if (ZH.setMaxHp) ZH.setMaxHp(q); q.hp = q.max; q.ammo = 99; q.id = 80000 + i; sq.push(q); }
      S.sv.push(...sq); const st = ZH.startStronghold(map, sq.map((q) => q.id), { practice: true, lv, quiet: true, auto: true }); S.sv = S.sv.filter((q) => !sq.includes(q));
      if (!st.ok) { Math.random = R0; return { map, lv, n, meds, seed, err: st.why }; }
      const H = S.sh, orders = window.__noOrders ? [] : (H.plan.botOrders || []), power = H.power, foes = H.zs.length; let used = 0, t = 0, downs = 0, tasks = [], kills = 0, hp = 0;
      for (let i = 0; i < 60 * 60 * 9 && S.sh === H && H.phase !== 'done'; i += 60) { ZH.step(60); if (S.sh !== H) break;
        t = H.t; downs = H.units.filter((u) => u.hp <= 0).length; kills = H.kills; tasks = H.tasks.map((T) => [T.label, !!T.done, !!T.opt]); hp = Math.round(100 * H.units.reduce((a, u) => a + Math.max(0, u.hp) / u.max, 0) / H.units.length);
        for (const u of H.units) if (u.hp > 0 && used < meds && u.hp < u.max * .3 && ZH.shBot) { try { ZH.shBot.call('med:' + u.id); used++; } catch (e) { } }
        for (const s of H.units) if (s.hp > 0 && s.use == null && s.carry == null && !s.moveTo) { const ti = H.things.findIndex((T) => (T.use || T.carry) && !T.done && T.carried == null && !T.delivered && orders.includes(T.task) && !H.units.some((u) => u.use === H.things.indexOf(T)) && (!T.need || H.things.filter((q) => q.task === T.need).every((q) => q.done))); if (ti >= 0 && (i / 60) % 7 === 0) { s.use = ti; break; } } }
      const txt = [...document.querySelectorAll('#eventModal .evBox, .evBox')].map((e) => e.textContent).join(' | '); const timedOut = S.sh === H && H.phase !== 'done'; if (S.sh === H) S.sh = null;
      for (const q of document.querySelectorAll('#eventModal button')) if (/^done$/i.test(q.textContent.trim())) q.click(); Math.random = R0;
      return { map, lv, n, meds, seed, won: /PRACTICE: CLEARED/.test(txt), timedOut, t: Math.round(t / 60), downs, hp, kills, foes, power, rec: ZH.SH_DEFS[map].rec, medsUsed: used, tasks }; }, [map, lv, n, meds, seed++]);
    r.errs = p.errs.length; fs.writeSync(f, JSON.stringify(r) + '\n'); }
  if (p.errs.length) console.log('page errors:', p.errs.slice(0, 5)); fs.closeSync(f); await b.close(); srv.close(); })();
