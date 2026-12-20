// tools/balance/sh_sweep.js — Balance thread, 20 Dec 2026 (overnight): every stronghold at every level it is played at, with weak, normal and
// strong squads and a normal and a smart player, many seeds. Built on sh_probe2.js / sh_town.js (same practice run, same bot orders).
//   node tools/balance/sh_sweep.js JOBS.json OUT.jsonl [SHARD] [SHARDS]
// JOBS.json: [{ map, plv, tl, squad: 'weak'|'normal'|'strong'|'town:L9', player: 'normal'|'smart', seed }, ...]
//   plv = the level the place is built at (sealed places keep their own size, SH_SIZE; seasonal places and the plant take the town's level)
//   tl  = the town's level, which sets the squad (size by shCap, survivor levels, weapons, armour; calibrated on the test towns of 19 Dec)
// Players (as sh_town.js): normal = only the orders a map needs (its botOrders); smart = also Focus on the boss once its room wakes, and three
// medkits on anyone under 30%.
// ZH_TUNE='{"clinic":{"tough":1.1}}' overrides SH_DEFS fields for a what-if (tough, more, moreLv, grow, rec). The game is not changed.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.join(__dirname, '..', '..'), TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const [, , JOBS, OUT, SH = '0', SHS = '1'] = process.argv; const jobs = JSON.parse(fs.readFileSync(JOBS)).filter((_, i) => i % +SHS === +SH);
const TUNE = JSON.parse(process.env.ZH_TUNE || '{}'); const TOWNS = {};
for (const k of ['L3', 'L9', 'L15']) { const f = path.join(__dirname, 'towns_dec19', k + '.json'); if (fs.existsSync(f)) { const bk = JSON.parse(fs.readFileSync(f)); let s = bk.save || bk; if (typeof s === 'string') s = JSON.parse(s); TOWNS[k] = s.sv.map((q) => ({ job: q.job, l: q.l, eq: q.eq, st: q.st, cls: q.cls, skills: q.skills, spec: q.spec, trait: q.trait, tp: q.tp, max: q.max })); } }
const { squadOf, randSquad } = require('./sh_squads.js');
const serve = () => http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let body = fs.readFileSync(f); if (f.endsWith(path.join('js', 'game.js'))) body = body.toString('utf8').replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, setMaxHp, SH_PLANS, shRecNow, shLvGrow,'); r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(body); });
(async () => { const srv = serve(); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const b = await chromium.launch(); const f = fs.openSync(OUT, 'a'); let p = null, used = 0;
  const open = async () => { if (p) await p.close(); p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?test=shprobe&nocut=1'); await p.waitForFunction('window.ZH && ZH.S && ZH.S.sv.length > 0', null, { timeout: 60000 });
    await p.evaluate((T) => { window.requestAnimationFrame = () => 0; for (const [k, o] of Object.entries(T)) Object.assign(ZH.SH_DEFS[k], o); }, TUNE); used = 0; };
  const t0 = Date.now(); let k = 0;
  for (const J of jobs) { if (!p || used >= 60) await open(); used++; k++;
    const sq = J.squad === 'rand' ? randSquad(J.tl, J.seed + 1000 * J.tl + 7 * J.map.length) : J.squad.startsWith('town:') ? TOWNS[J.squad.slice(5)].slice().sort((a, b) => (8 * b.l + 0) - (8 * a.l + 0)) : squadOf(J.tl, J.squad);
    let r; try { r = await p.evaluate(([J, sq, isTown]) => { const S = ZH.S; if (S.sh) S.sh = null; document.querySelectorAll('#eventModal button').forEach((q) => q.click());
      const R0 = Math.random; let x = J.seed * 7919 + 13; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
      let mem = []; if (isTown) { const I = ZH.ITEMS, pw = (q) => 8 * q.l + ((I[(q.eq || {}).weapon] || {}).atk || 0); const cap = Math.min(6, 4 + (J.tl >= 6 ? 1 : 0) + (J.tl >= 12 ? 1 : 0)); sq = sq.slice().sort((a, b) => pw(b) - pw(a)).slice(0, cap); }
      sq.forEach((d, i) => { const q = ZH.mk('Sweep' + i, d.job, d.l, 0, 0, i); if (isTown) { for (const k of ['st', 'cls', 'skills', 'spec', 'trait', 'tp']) if (d[k] != null) q[k] = JSON.parse(JSON.stringify(d[k])); q.eq = { ...d.eq }; } else q.eq = { weapon: d.weapon, armor: d.armor, head: d.head, acc: null }; if (ZH.setMaxHp) ZH.setMaxHp(q); q.hp = q.max; q.ammo = 99; q.id = 70000 + i; mem.push(q); });
      const D0 = ZH.SH_DEFS[J.map], old = {}; for (const [k, v] of Object.entries(J.tune || {})) { old[k] = D0[k]; D0[k] = v; }   /* a what-if for this run only */
      S.sv.push(...mem); const st = ZH.startStronghold(J.map, mem.map((q) => q.id), { practice: true, lv: J.plv, quiet: true, auto: true }); S.sv = S.sv.filter((q) => !mem.includes(q)); const recT = Math.round(D0.rec * (D0.raid ? 1 : ZH.shLvGrow(J.plv, D0.recGrow != null ? { grow: D0.recGrow } : D0)));
      const restore = () => { for (const [k, v] of Object.entries(old)) { if (v === undefined) delete D0[k]; else D0[k] = v; } };
      if (!st.ok) { restore(); Math.random = R0; return { err: st.why }; }
      const H = S.sh; for (const u of H.units) { u.hp = u.max; u.ammo = Math.max(u.ammo || 0, 99); }
      const orders = H.plan.botOrders || [], power = H.power, foes = H.zs.length, smart = J.player === 'smart'; let used = 0, t = 0, downs = 0, tasks = [], kills = 0, hp = 0, firstDown = null, bossHp = null;
      for (let i = 0; i < 60 * 60 * 9 && S.sh === H && H.phase !== 'done'; i += 60) { ZH.step(60); if (S.sh !== H) break;
        t = H.t; downs = H.units.filter((u) => u.hp <= 0).length; if (downs && firstDown == null) firstDown = Math.round(t / 60); kills = H.kills; tasks = H.tasks.map((T) => [T.label, !!T.done, !!T.opt]); hp = Math.round(100 * H.units.reduce((a, u) => a + Math.max(0, u.hp) / u.max, 0) / H.units.length);
        const bz = H.zs.find((z) => z.boss); if (bz) bossHp = Math.round(100 * Math.max(0, bz.hp) / bz.max);
        if (smart && H.woke && H.woke.B && !H.focus && ZH.shBot) { try { ZH.shBot.call('focus'); } catch (e) { } } if (smart) for (const u of H.units) if (u.hp > 0 && used < 3 && u.hp < u.max * .3 && ZH.shBot) { try { ZH.shBot.call('med:' + u.id); used++; } catch (e) { } }
        for (const s of H.units) if (s.hp > 0 && s.use == null && s.carry == null && !s.moveTo) { const ti = H.things.findIndex((T) => (T.use || T.carry) && !T.done && T.carried == null && !T.delivered && orders.includes(T.task) && !H.units.some((u) => u.use === H.things.indexOf(T)) && (!T.need || H.things.filter((q) => q.task === T.need).every((q) => q.done))); if (ti >= 0 && (i / 60) % 7 === 0) { s.use = ti; break; } } }
      const txt = [...document.querySelectorAll('#eventModal .evBox, .evBox')].map((e) => e.textContent).join(' | '); const timedOut = S.sh === H && H.phase !== 'done'; if (S.sh === H) S.sh = null;
      for (const q of document.querySelectorAll('#eventModal button')) if (/^done$/i.test(q.textContent.trim())) q.click(); Math.random = R0;
      const recPlv = recT; restore();
      return { won: /PRACTICE: CLEARED/.test(txt), timedOut, t: Math.round(t / 60), downs, n: H.units.length, hp, kills, foes, power, rec: recPlv, medsUsed: used, firstDown, bossHp, tasksDone: tasks.filter((q) => q[1]).length, tasksN: tasks.length,
        sq: H.units.map((u) => u.job.slice(0, 3) + u.l + ':' + ((u.eq || {}).weapon || '-') + '/' + ((u.eq || {}).armor || '-') + '/' + ((u.eq || {}).head || '-')).join(' ') }; }, [J, sq, J.squad.startsWith('town:')]); }
    catch (e) { r = { err: String(e).slice(0, 200) }; p = null; }
    fs.writeSync(f, JSON.stringify({ ...J, ...r, errs: p ? p.errs.length : -1 }) + '\n');
    if (k % 20 === 0) console.log(`[${SH}] ${k}/${jobs.length} ${((Date.now() - t0) / k / 1000).toFixed(1)} s/run`); }
  fs.closeSync(f); await b.close(); srv.close(); })();
