// tools/balance/sh_probe_lab.js — overnight 20 Dec (owner: "give each a boss or something big to face"; the polish pass): the stronghold probe of
// sh_probe2.js, run in the Stronghold test (window.ZH_SHLAB = true) unless ZH_REAL=1.
//   node tools/balance/sh_probe_lab.js OUT.jsonl [TRIALS] [MAP:LV:N:MEDS ...]       default: records:18:6:3
// The squad: the practice page's jobs and weapons, kevlar, level = town level (capped at 12 by the game), people who can die. Left to itself (the old
// self-led squad) with only the orders a map needs (its botOrders); MEDS medkits used on anyone under 30% health. Unlike sh_bosses_check's autoRun, no more crate orders once the carry task is done (ZH_OLDORDERS=1 for the old way). One JSON line per run:
// won, seconds, people down, where the last one fell (wipe room), whether the boss was reached and put down, tasks. The game is not changed.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..', '..'), TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const [, , OUT, TR, ...specs] = process.argv; const TRIALS = +(TR || 8), REAL = !!process.env.ZH_REAL, SEED0 = +(process.env.ZH_SEED || 1);
(async () => { const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    let body = fs.readFileSync(f); if (f.endsWith(path.join('js', 'game.js'))) body = body.toString('utf8').replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, setMaxHp, SH_PLANS, shRoomAt,'); r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(body); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
  if (!REAL) await p.addInitScript(() => { window.ZH_SHLAB = true; });
  await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?test=shprobe&nocut=1'); await p.waitForFunction('window.ZH && ZH.S && ZH.S.sv.length > 0', null, { timeout: 30000 }); await p.evaluate(() => { window.requestAnimationFrame = () => 0; ZH.S.shCoached = true; });
  if (process.env.ZH_OLDORDERS) await p.evaluate(() => { window.__oldOrders = true; });   /* the boss check's way: keeps fetching crates after the task is done */
  if (process.env.ZH_TRACE) await p.evaluate(() => { window.__trace = true; });
  if (process.env.ZH_EVAL) await p.evaluate(process.env.ZH_EVAL);
  const clear = () => p.evaluate(() => { document.querySelectorAll('#eventModal button').forEach((q) => q.click()); }); const f = fs.openSync(OUT, 'a');
  const list = (specs.length ? specs : ['records:18:6:3']).map((s) => s.split(':')).map(([m, lv, n, meds]) => [m, +lv, +(n || 6), +(meds || 0)]);
  let seed = SEED0;
  for (const [map, lv, n, meds] of list) for (let i = 0; i < TRIALS; i++) { await clear();
    const r = await p.evaluate(([map, lv, n, meds, seed]) => { const S = ZH.S; if (S.sh) S.sh = null;
      const R0 = Math.random; let x = seed * 7919; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
      const jobs = ['Guard', 'Police Officer', 'Medic', 'Scavenger', 'Mechanic', 'Engineer', 'Guard', 'Police Officer'], wp = ['machete', 'rifle', 'pistol', 'crossbow', 'sledge', 'shotgun', 'katana', 'rifle'];
      const sq = []; for (let i = 0; i < n; i++) { const q = ZH.mk('Probe' + i, jobs[i], lv, 0, 0, i); q.eq = { weapon: wp[i], armor: 'kevlar', head: null, acc: null }; if (ZH.setMaxHp) ZH.setMaxHp(q); q.hp = q.max; q.ammo = 99; q.id = 80000 + i; sq.push(q); }
      S.sv.push(...sq); const st = ZH.startStronghold(map, sq.map((q) => q.id), { practice: true, lv, quiet: true, auto: true }); S.sv = S.sv.filter((q) => !sq.includes(q));
      if (!st.ok) { Math.random = R0; return { map, lv, n, meds, seed, err: st.why }; }
      const H = S.sh, orders = H.plan.botOrders || [], foes = H.zs.length, boss0 = H.zs.find((z) => z.boss); let used = 0, t = 0, downs = 0, tasks = [], kills = 0, lastRoom = null, bossMin = boss0 ? 1 : null, bossSeen = false, firstDown = null, bossFight = null;
      for (let i = 0; i < 60 * 60 * 12 && S.sh === H && H.phase !== 'done'; i += 60) { ZH.step(60); if (S.sh !== H) break;
        t = H.t; downs = H.units.filter((u) => u.hp <= 0).length; if (downs && firstDown == null) firstDown = Math.round(t / 60); kills = H.kills; tasks = H.tasks.map((T) => [T.label, !!T.done, !!T.opt]);
        const live = H.units.filter((u) => u.hp > 0); if (live.length) lastRoom = ZH.shRoomAt(live[0].w) || lastRoom;
        if (window.__trace && i % 300 === 0) { const aw = {}; for (const z of H.zs) if (z.hp > 0) { const k = (ZH.shRoomAt(z.w) || z.room) + (z.mode === 'sleep' ? 's' : ''); aw[k] = (aw[k] || 0) + 1; } (window.__tr = window.__tr || []).push(Math.round(t / 60) + 's units ' + H.units.map((u) => (ZH.shRoomAt(u.w) || '?') + ':' + Math.round(100 * Math.max(0, u.hp) / u.max)).join(' ') + ' | foes ' + JSON.stringify(aw)); }
        const bz = H.zs.find((z) => z.boss); if (bz) { bossMin = Math.min(bossMin == null ? 1 : bossMin, Math.max(0, bz.hp) / bz.max); if (bz.mode !== 'sleep' && bz.mode !== 'idle' && !bossSeen) { bossSeen = true; bossFight = { t: Math.round(t / 60), live: live.length, hp: Math.round(100 * live.reduce((a, u) => a + u.hp / u.max, 0) / Math.max(1, live.length)) }; } }
        for (const u of H.units) if (u.hp > 0 && used < meds && u.hp < u.max * .3 && ZH.shBot) { try { ZH.shBot.call('med:' + u.id); used++; } catch (e) { } }
        for (const s of H.units) if (s.hp > 0 && s.use == null && s.carry == null && !s.moveTo) { const ti = H.things.findIndex((T) => (T.use || T.carry) && !T.done && T.carried == null && !T.delivered && orders.includes(T.task) && (window.__oldOrders || !H.tasks.some((K) => K.id === T.task && K.done)) && !H.units.some((u) => u.use === H.things.indexOf(T)) && (!T.need || H.things.filter((q) => q.task === T.need).every((q) => q.done))); if (ti >= 0 && (i / 60) % 7 === 0) { s.use = ti; break; } } }
      const txt = [...document.querySelectorAll('#eventModal .evBox, .evBox')].map((e) => e.textContent).join(' | '); const timedOut = S.sh === H && H.phase !== 'done'; if (S.sh === H) S.sh = null;
      for (const q of document.querySelectorAll('#eventModal button')) if (/^done$/i.test(q.textContent.trim())) q.click(); Math.random = R0;
      return { map, lv, n, meds, seed, won: /PRACTICE: CLEARED/.test(txt), timedOut, t: Math.round(t / 60), downs, firstDown, kills, foes, lastRoom, boss: boss0 ? { hp: boss0.max, atk: Math.round(boss0.atk), seen: bossSeen, left: Math.round(100 * bossMin), fight: bossFight } : null, medsUsed: used, trace: window.__tr, tasks: tasks.map((q) => (q[1] ? '✓' : '✗') + q[0]).join('; ') }; }, [map, lv, n, meds, seed++]);
    r.errs = p.errs.length; fs.writeSync(f, JSON.stringify(r) + '\n'); console.log(JSON.stringify(r)); }
  if (p.errs.length) console.log('page errors:', p.errs.slice(0, 5)); fs.closeSync(f); await b.close(); srv.close(); })();
