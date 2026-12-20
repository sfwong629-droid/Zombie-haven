// tools/qa/jumps_soak.js TOWN [jumps=boss,down,roam,dayhorde,raid,guest,strong] — every Test town "Jump to", played out in the real 3D game
// (overnight horde run, 20 Dec 2026). For each jump the town is loaded fresh (a test town L12..L20 or a backup file), the jump is pressed through
// the game's own ttJump, and the game runs on (extra steps between frames, SPEED env for the speed button, 1 to 3) until the moment is over or
// a time limit in game hours passes. Over means: boss: the boss came and fell, or the night ended, with no horde left to come; down: nobody
// left lying in town; roam: no roamers left; dayhorde: beaten or joined the night; raid: no raider left; guest: the card answered (Welcome)
// and the newcomer in; strong: a squad sent to the stronghold lead and the trip under way. Every 5 s: page errors, people whose figure is
// missing, zombies inside a wall, people 'walking' who have not moved for 3 samples, and the A1 frozen-pose tracker. Prints one line a jump.
// Serve the repo first (ZH_BASE). Exit 0 when every jump ended, 1 otherwise.
const Q = require('./lib'); const fs = require('fs'), path = require('path');
const arg = process.argv[2] || 'L20', JUMPS = (process.argv[3] || 'boss,down,roam,dayhorde,raid,guest,strong').split(','), SPEED = +(process.env.SPEED || 1), BUDGET = +(process.env.BUDGET || 55);
const file = /^L\d+$/.test(arg) ? path.join(__dirname, '../../assets/testtowns', arg + '.json') : arg;
const BAK = JSON.parse(fs.readFileSync(file, 'utf8'));
const LIMIT = { boss: 16, down: 14, roam: 10, dayhorde: 14, raid: 10, guest: 5, strong: 6 };
async function one(b, jump) {
  const p = await Q.page(b, { w: 390, h: 844, look: '' }); const sv = JSON.parse(JSON.stringify(BAK.save || BAK)); sv.S.testTown = { lvl: sv.S.lvl, build: 'jumps' };
  const save = JSON.stringify({ ...sv, sid: 'import', time: Date.now() });
  await p.route(/js\/game\.js/, async (r) => { const t = (await (await r.fetch()).text()).replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, ttJump, testTown, menuPaused, get modalOpen() { return modalOpen; }, get guest() { return guest; }, expAutoSquad, startExpedition, EXP_RISK,'); r.fulfill({ body: t, contentType: 'application/javascript' }); });
  await p.addInitScript(([s, sp]) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); localStorage.setItem('zhSpeed', String(sp)); sessionStorage.setItem('zhPut', '1'); } } catch (e) { /* */ } }, [save, SPEED]);
  await p.goto(Q.BASE + '/index.html?3d=1&play=1');
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 300000 }); await p.waitForTimeout(4000);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); const l = document.getElementById('lkSw'); if (l) l.click(); }); await Q.clearCards(p);
  const r0 = await p.evaluate(([jump, BUDGET]) => { const S = ZH.S; ZH3D.track.on = true; ZH3D.track.log.length = 0;
    window.__J = { jump, h0: S.day * 24 + S.hour, sv0: S.sv.length, log: [], cards: [], boss: null, seenBoss: false, steps: 0 };
    setInterval(() => { for (let i = 0; i < 8; i++) { const box = document.querySelector('#eventModal .evBox'); if (!box) break; const bs = [...box.querySelectorAll('button')]; if (!bs.length) break;
      const t = (box.textContent || '').replace(/\s+/g, ' ').slice(0, 90); if (__J.cards[__J.cards.length - 1] !== t) __J.cards.push(t);
      (bs.find((x) => /welcome|got it|ok|good|later|no more|close|continue/i.test(x.textContent)) || bs[0]).click(); } }, 700);
    setInterval(() => { if (ZH.menuPaused() || ZH.modalOpen) return; const t = performance.now(); while (performance.now() - t < BUDGET) { ZH.simTick(); __J.steps++; } }, 100);   /* game time faster than this machine draws */
    const before = { z: S.z.filter((z) => z.hp > 0).length, up: S.sv.filter((q) => q.hp > 0 && q.mode !== 'down').length };
    const msg = ZH.ttJump(jump); __J.h0 = S.day * 24 + S.hour; return { msg, before, at: S.day + ':' + S.hour }; }   /* hours count from after the jump (it moves the clock) */, [jump, BUDGET]);
  const t0 = Date.now(); let res = null; const stuck = new Map(), notes = new Set();
  while (!res) { await p.waitForTimeout(5000);
    const s = await p.evaluate((jump) => { const S = ZH.S, J = __J, h = S.day * 24 + S.hour - J.h0, live = S.z.filter((z) => z.hp > 0), boss = live.find((z) => z.type === 'boss');
      if (boss) { J.seenBoss = true; J.boss = boss.bk || boss.type; }
      const out = { h, hour: S.day + ':' + S.hour, z: live.length, raiders: live.filter((z) => z.human).length, roam: live.filter((z) => z.roam).length, dhz: live.filter((z) => z.dh).length, boss: !!boss, bossOn: S.bossOn, vang: !!S.vanguard, mobLeft: S.mobLeft || 0,
        down: S.sv.filter((q) => q.mode === 'down').length, up: S.sv.filter((q) => q.hp > 0 && !['down', 'hospital', 'away'].includes(q.mode)).length, hosp: S.sv.filter((q) => q.mode === 'hospital').length, sv: S.sv.length, help: S.help ? { coming: S.help.coming || 0 } : null,
        dh: S.dh ? { came: S.dh.came, over: !!S.dh.over, left: S.dh.left } : null, guest: !!ZH.guest, trip: !!S.trip, sh: !!S.sh, steps: J.steps, paused: ZH.menuPaused() || !!ZH.modalOpen };
      let done = null;
      if (jump === 'boss' && J.seenBoss && !boss && S.bossOn == null && !S.vanguard && !(S.mobLeft > 0)) done = 'boss came and fell (' + J.boss + ')';
      if (jump === 'boss' && !done && h >= 4 && !J.seenBoss && !S.vanguard && S.bossOn == null && S.hour >= 6 && S.hour < 20) done = 'NO BOSS CAME';
      if (jump === 'boss' && !done && J.seenBoss && S.hour >= 7 && S.hour < 20 && h > 8) done = boss ? 'boss still standing in the day (' + J.boss + ')' : 'night over';
      if (jump === 'down' && out.down === 0 && h >= 1) done = 'nobody left down (' + out.up + ' up, ' + out.hosp + ' in hospital)';
      if (jump === 'roam' && out.roam === 0 && h >= 1) done = 'roamers gone';
      if (jump === 'dayhorde' && (!S.dh || S.dh.over)) done = S.dh ? 'day horde over' : 'no day horde';
      if (jump === 'raid' && out.raiders === 0 && h >= .5) done = 'raiders gone';
      if (jump === 'guest' && !ZH.guest && h >= .2) done = S.sv.length > J.sv0 ? 'newcomer joined' : 'newcomer gone, not joined';
      if (jump === 'strong' && !J.sent) { const L = (S.leads || []).find((l) => /^tt/.test(l.id)); const p = document.getElementById('infoPanel'); if (p && p.classList.contains('show')) { const x = document.getElementById('closeInfo'); if (x) x.click(); }
        if (L) { const ids = ZH.expAutoSquad(4).map((q) => q.id); const r = ZH.startExpedition(L.dest, Object.keys(ZH.EXP_RISK).pop(), ids); J.sent = r && r.ok ? 'sent ' + ids.length + ' to ' + L.dest : 'refused: ' + (r && r.why); } else J.sent = 'no lead'; }
      if (jump === 'strong' && J.sent && (S.sh || /refused|no lead/.test(J.sent) || (S.trip && h >= 2))) done = J.sent + (S.sh ? ', inside the stronghold' : S.trip ? ', trip under way' : '');
      /* stuck checks */
      const W = ZH.world, Wd = ZH.Wd, st = (window.__st ||= new Map()), fl = [];
      for (const q of S.sv) { if (!q.w || q.hp <= 0 || ['away', 'hospital', 'down', 'errand'].includes(q.mode)) continue; const r = st.get(q) || { x: q.w.x, y: q.w.y, still: 0 };
        r.still = Math.hypot(q.w.x - r.x, q.w.y - r.y) < .05 && q.moving ? r.still + 1 : 0; r.x = q.w.x; r.y = q.w.y; st.set(q, r); if (r.still === 3) fl.push(`${q.name} 'walking' in place 15 s at ${q.w.x.toFixed(1)},${q.w.y.toFixed(1)} mode ${q.mode} why "${(q.why || '').slice(0, 50)}"`); }
      for (const z of live) { if (!z.w) continue; const wl = Wd.wallAt(W, Math.floor(z.w.x), Math.floor(z.w.y)); const r = st.get(z) || { n: 0 }; r.n = wl && !wl.broken && wl.type !== 'gate' ? r.n + 1 : 0; st.set(z, r); if (r.n === 3) fl.push(`${z.type} inside a wall at ${Math.floor(z.w.x)},${Math.floor(z.w.y)} mode ${z.mode}`); }
      const P = ZH3D.people(); const miss = S.sv.filter((q) => !['away', 'hospital', 'errand'].includes(q.mode) && !P.has(q)).map((q) => q.name + ' ' + q.mode); if (miss.length) fl.push('figure missing: ' + miss.join(', '));
      out.flags = fl; out.done = done; return out; }, jump);
    for (const f of s.flags) notes.add(f); delete s.flags;
    if (process.env.VERBOSE) console.log('   ', jump, JSON.stringify(s));
    if (s.done) res = { jump, result: s.done, gameHours: s.h, end: s }; else if (s.h >= LIMIT[jump]) res = { jump, result: 'NOT OVER after ' + s.h + ' game hours', gameHours: s.h, end: s };
    else if (Date.now() - t0 > 25 * 60000) res = { jump, result: 'TIMEOUT (real 25 min) at ' + s.h + ' game hours', gameHours: s.h, end: s }; }
  const extra = await p.evaluate(() => ({ cards: __J.cards.slice(0, 12), frozen: [...new Set(ZH3D.track.log.filter((e) => /FROZEN/.test(e.flag)).map((e) => e.name + ' ' + e.mode + ' ' + e.clip))].slice(0, 8) }));
  Object.assign(res, { msg: r0.msg, start: r0.at, errors: p.errs.slice(0, 5), flags: [...notes].slice(0, 12), ...extra, realMin: +((Date.now() - t0) / 60000).toFixed(1) });
  if (process.env.SHOTS) await Q.shot(p, `${process.env.SHOTS}_${path.basename(arg, '.json')}_${jump}.png`).catch(() => {});
  await p.close(); return res; }
(async () => { const b = await Q.launch(); const out = []; let bad = 0;
  for (const j of JUMPS) { let r; try { r = await one(b, j); } catch (e) { r = { jump: j, result: 'HARNESS ERROR ' + (e.message || e).slice(0, 200) }; }
    out.push(r); if (!/^(boss came|night over|nobody left|roamers gone|day horde over|raiders gone|newcomer joined|sent )/.test(r.result) || (r.errors || []).length) bad++;
    console.log('JUMP', JSON.stringify(r)); }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
  console.log(bad ? `${bad} jump(s) did not end cleanly` : 'ok: every jump ended'); await b.close(); process.exit(bad ? 1 : 0); })();
