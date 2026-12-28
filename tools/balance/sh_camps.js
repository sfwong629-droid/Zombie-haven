// tools/balance/sh_camps.js — Balance thread, 20 Dec 2026: the six raid camps with the squads of sh_squads.js, a normal and a smart player, many seeds.
//   node tools/balance/sh_camps.js JOBS.json OUT.jsonl [SHARD] [SHARDS]
// JOBS.json: [{ map: 'raid_toll', tl, squad: 'weak'|'normal'|'strong', player: 'normal'|'smart', night: 0|1, seed }]
// The bot is sh_probe.js's camp bot, started directly (no practice page):
//   normal = goes for the outer and middle rings ('mid'), loots each building that falls, calls everyone out when the list is done, bags are full,
//            half the squad is down or 8 minutes pass; no medkits.
//   smart  = breaks in through the fence far from the guards ('sneakall'), works every ring, three medkits on anyone under 30%, also out at half down.
// A run 'won' = the squad got out (not wiped) with at least half the buildings on its list looted. Also: wiped, loot, leader down.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http'); const { squadOf } = require('./sh_squads.js');
const ROOT = path.join(__dirname, '..', '..'), TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const [, , JOBS, OUT, SH = '0', SHS = '1'] = process.argv; const jobs = JSON.parse(fs.readFileSync(JOBS)).filter((_, i) => i % +SHS === +SH);
const PLAN = JSON.parse(process.env.ZH_PLAN || '{}');   /* ZH_PLAN='{"toll":{"tough":1.2}}' tries other camp settings */
const BOT = `window.CBOT = (J, sq, plan) => { plan = { ...(plan || {}), ...(J.plan || {}) }; const old = {}; for (const k in plan) { old[k] = {}; for (const f in plan[k]) old[k][f] = ZH.CAMP_PLAN[k][f]; Object.assign(ZH.CAMP_PLAN[k], plan[k]); } const restore = () => { for (const k in old) Object.assign(ZH.CAMP_PLAN[k], old[k]); }; const S = ZH.S; if (S.sh) S.sh = null;
  let x = J.seed * 7919 + 101; const R0 = Math.random; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const mem = []; sq.forEach((d, i) => { const q = ZH.mk('Raid' + i, d.job, d.l, 0, 0, i); q.eq = { weapon: d.weapon, armor: d.armor, head: d.head, acc: null }; ZH.setMaxHp(q); q.hp = q.max; q.ammo = 99; q.id = 71000 + i; mem.push(q); });
  S.sv.push(...mem); const st = ZH.startStronghold(J.map, mem.map((q) => q.id), { practice: true, lv: J.tl, night: !!J.night, quiet: true, auto: true }); S.sv = S.sv.filter((q) => !mem.includes(q));
  if (!st.ok) { restore(); Math.random = R0; return { err: st.why }; } const H = S.sh; for (const u of H.units) { u.hp = u.max; u.ammo = 99; }
  const smart = J.player === 'smart', meds = smart ? 3 : 0; let strat = smart ? 'all' : 'mid'; const sneak = smart;
  const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), P = ZH.CAMP_PLAN[H.raid] || {}, ni = (P.inner || []).length, nm = (P.mid || []).length;
  const ring = (b) => b.i < ni ? 'inner' : b.i < ni + nm ? 'mid' : 'outer', want = (b) => !b.fence && (strat === 'all' || (strat === 'deep' ? ring(b) === 'inner' : strat === 'mid' ? ring(b) !== 'inner' : ring(b) === 'outer')) && (Object.values(b.loot || {}).some((v) => v > 0) || (b.items || []).length);
  let used = 0, alarmT = null; const guards0 = H.zs.length, listN = H.blds.filter(want).length;
  for (let t = 0; t < 60 * 480 && S.sh === H; t += 20) { ZH.step(20); if (S.sh !== H) break; if (H.alarm && alarmT == null) alarmT = H.t;
    const live = H.units.filter((u) => u.hp > 0); if (window.__dbg && t % 600 === 0) console.log('T', t, H.way, H.wayS, live.length, H.fx.length, H.zs.length, (H.log || []).length, JSON.stringify(live.map((u) => [u.w.x.toFixed(1), u.w.y.toFixed(1), u.mode, (u.path || []).length]))); if (!live.length) continue;
    for (const u of live) if (used < meds && u.hp < u.max * .3) { ZH.shBot.call('med:' + u.id); used++; }
    if (!H.camp || H.back) continue;
    if (sneak && !H.way) { const gs = H.zs.filter((z) => z.hp > 0 && !z.worker), o = ZH.shWorldOf(0, 0), CG = H.cg, tb = (x, y) => (ZH.campBack ? ZH.campBack(CG, x, y) : [x, y]), ta = (x, y) => ZH.shWorldOf(...(ZH.campAt ? ZH.campAt(CG, x, y) : [x, y])), gx = (w) => tb(w.x - o.x, w.y - o.y)[0], gy = (w) => tb(w.x - o.x, w.y - o.y)[1], far = (f) => Math.min(...gs.map((g) => D(g.w, f.w)));
      if (!H.wayF) { const X0 = CG.x0, Y0 = CG.y0, X1 = CG.x1, Y1 = CG.y1, GW = CG.W, GH = CG.H; const fs = Object.values(H.fence || {}).filter((f) => !f.dead && f.w && (Math.abs(gx(f.w) - X0 - .5) < 1.2 || Math.abs(gx(f.w) - X1 - .5) < 1.2) && gy(f.w) > Y0 + 3 && gy(f.w) < Y1 - 2); H.wayF = fs.sort((a, b) => far(b) - far(a))[0]; if (!H.wayF) { H.way = true; continue; } const west = gx(H.wayF.w) < (X0 + X1) / 2; H.wayX = west ? Math.max(.6, X0 - 1) + .0 : Math.min(GW - .6, X1 + 1.5); H.wayY = Math.min(GH - .6, Y1 + 1.5); H.wayS = 0; }
      const F = H.wayF, at = H.wayS === 0 ? ta(H.wayX - .5, H.wayY - .5) : ta(H.wayX - .5, gy(F.w) - .5);
      if (H.alarm || F.dead) { H.way = true; for (const u of live) u.moveTo = null; }
      else if (H.wayS < 2) { if (live.every((u) => D(u.w, at) < 1.8)) H.wayS++; else if (live.some((u) => !u.moveTo) && t - (H.wayT || -999) >= 120) { H.wayT = t; H.sel = live.map((u) => u.id); ZH.shBot.move(at); H.sel = []; } if (t > 60 * 90) H.way = true; H.fx.length = 0; continue; }
      else { const idle = live.filter((u) => u.order !== F); if (idle.length) { H.sel = idle.map((u) => u.id); ZH.shBot.act({ k: 'b', o: F }); H.sel = []; } continue; } }
    const list = H.blds.filter(want), todo = list.filter((b) => !b.looted);
    const full = Object.values(H.loot).reduce((q, v) => q + v, 0) >= 10 * H.units.length;
    if (!todo.length || full || live.length <= Math.floor(H.units.length / 2)) { ZH.shBot.call('back'); continue; }
    const c = { x: live.reduce((a, u) => a + u.w.x, 0) / live.length, y: live.reduce((a, u) => a + u.w.y, 0) / live.length };
    for (const b of todo.filter((b) => b.dead)) if (!live.some((u) => u.loot === b.i)) { H.sel = []; ZH.shBot.act({ k: 'b', o: b }); }
    const tgt = todo.filter((b) => !b.dead).sort((a, b) => D(a.w, c) - D(b.w, c))[0]; if (window.__dbg && t % 600 === 0) console.log('TGT', tgt && tgt.type, tgt && Math.round(tgt.hp), tgt && tgt.max, todo.length, live.map((u) => (u.order ? (u.order.type || u.order.fence ? 'F' : 'z') : '-') + ':' + u.mode).join(','), 'zs', H.zs.filter((z) => z.hp > 0).length); if (!tgt) continue;
    const idle = live.filter((u) => u.loot == null && (!u.order || u.order.dead || u.order.hp <= 0)); if (idle.length) { H.sel = idle.map((u) => u.id); ZH.shBot.act({ k: 'b', o: tgt }); H.sel = []; } }
  const boss = H.zs.find((z) => z.boss || z.leader), out = S.sh !== H; if (!out) S.sh = null; Math.random = R0; restore();
  const alive = H.units.filter((u) => u.hp > 0).length, looted = H.blds.filter((b) => b.looted && want(b)).length + H.blds.filter((b) => b.looted && !want(b)).length;
  return { power: H.power, t: Math.round(H.t / 60), ended: out, alive, n: H.units.length, wiped: alive === 0, downs: H.units.length - alive, hp: Math.round(100 * H.units.reduce((a, u) => a + Math.max(0, u.hp) / u.max, 0) / H.units.length),
    kills: H.kills, foes: guards0, medsUsed: used, alarmT: alarmT == null ? null : Math.round(alarmT / 60), rein: H.reinN || 0, loot: Object.values(H.loot).reduce((a, v) => a + v, 0), items: (H.items || []).length, listN, looted,
    leader: !!(boss && boss.hp <= 0), full: Object.values(H.loot).reduce((a, v) => a + v, 0) >= 10 * H.units.length, won: alive > 0 && (Object.values(H.loot).reduce((a, v) => a + v, 0) >= 10 * H.units.length || !H.blds.some((b) => want(b) && !b.looted)), rec: ZH.SH_DEFS[J.map].rec }; };`;
const serve = () => http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let body = fs.readFileSync(f); if (f.endsWith(path.join('js', 'game.js'))) body = body.toString('utf8').replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, setMaxHp,'); r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(body); });
(async () => { const srv = serve(); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const b = await chromium.launch(); const f = fs.openSync(OUT, 'a'); let p = null, used = 0;
  const open = async () => { if (p) await p.close().catch(() => 0); p = await b.newPage({ viewport: { width: 390, height: 844 } }); p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); if (process.env.CAMP_DEBUG) p.on('console', (m) => console.log(m.text().slice(0, 600)));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?test=shprobe&nocut=1'); await p.waitForFunction('window.ZH && ZH.S && ZH.S.sv.length > 0', null, { timeout: 60000 });
    await p.evaluate((bot) => { window.requestAnimationFrame = () => 0; eval(bot.b); window.__dbg = bot.d; }, { b: BOT, d: !!process.env.CAMP_DEBUG }); used = 0; };
  const t0 = Date.now(); let k = 0;
  for (const J of jobs) { if (!p || used >= 40) await open(); used++; k++; let r;
    try { r = await p.evaluate(([J, sq, plan]) => { document.querySelectorAll('#eventModal button').forEach((q) => q.click()); const r = window.CBOT(J, sq, plan); document.querySelectorAll('#eventModal button').forEach((q) => { if (/DONE/i.test(q.textContent)) q.click(); }); return r; }, [J, squadOf(J.tl, J.squad, true), PLAN]); }
    catch (e) { r = { err: String(e).slice(0, 200) }; p = null; }
    fs.writeSync(f, JSON.stringify({ ...J, ...r, errs: p ? p.errs.length : -1 }) + '\n');
    if (k % 20 === 0) console.log(`[${SH}] ${k}/${jobs.length} ${((Date.now() - t0) / k / 1000).toFixed(1)} s/run`); }
  fs.closeSync(f); await b.close(); srv.close(); })();
