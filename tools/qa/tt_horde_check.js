// tools/qa/tt_horde_check.js — 3D.594 (owner, 20 Dec: "where can I test the 300 zombie"; "Yes please add that"): a test town's Jump to sheet
// has Horde of 300 and Horde of 500; each brings that many zombies at 22:00, at normal strength, with no page error. Serve the repo first
// (python3 -m http.server 8765, or ZH_BASE). Pictures: node tools/qa/tt_horde_check.js [OUTDIR]
const Q = require('./lib'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), OUT = process.argv[2]; const bad = []; const fail = (m) => { bad.push(m); console.log('FAIL: ' + m); }, ok = (m) => console.log('ok: ' + m);
(async () => { const b = await Q.launch();
  for (const n of [100, 400]) { const p = await Q.page(b, { w: 390, h: 844, look: '' }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.route(/js\/game\.js/, async (r) => { const t = (await (await r.fetch()).text()).replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, ttSheet, testTown, ttTool, ITEMS,'); r.fulfill({ body: t, contentType: 'application/javascript' }); });
    const bak = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/testtowns/L20.json'), 'utf8')); const sv = bak.save || bak; sv.S.testTown = { lvl: 20, build: 'check' };
    const save = JSON.stringify({ ...sv, sid: 'import', time: sv.time || Date.now() });
    await p.addInitScript((s) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); sessionStorage.setItem('zhPut', '1'); } } catch (e) { /* */ } }, save);
    await p.goto(Q.BASE + '/index.html?3d=1&play=1');
    await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 300000 }); await p.waitForTimeout(4000);
    await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); const l = document.getElementById('lkSw'); if (l) l.click(); }); await Q.clearCards(p);
    if (n === 400) { const g = await p.evaluate(() => { ZH.S.ammo = 0; const m = ZH.ttTool('gear'); const sv = ZH.S.sv.filter((q) => q.hp > 0); return { m, all: sv.every((q) => q.eq.armor === 'swatarmor' && q.eq.head === 'swathelm' && q.eq.weapon), full: sv.every((q) => q.hp === q.max), wp: [...new Set(sv.map((q) => q.eq.weapon))], loaded: sv.every((q) => { const w = ZH.ITEMS[q.eq.weapon]; return !w.mag || q.ammo === w.mag; }), store: ZH.S.ammo, free: !!ZH.S.testTown.freeAmmo }; });
      if (!g.all || !g.full || !g.loaded || !(g.store >= 60) || !g.free) fail('Gear everyone up: ' + JSON.stringify(g)); else ok('Gear everyone up: ' + g.m + ' weapons ' + g.wp.join(', ')); }
    await p.evaluate(() => ZH.ttSheet('jump')); const row = await p.$(`[data-ttj="h${n}"]`); if (!row) { fail(`no Horde of ${n} on the Jump to sheet`); await p.close(); continue; }
    const z0 = await p.evaluate(() => ZH.S.z.length); await row.click(); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ z: ZH.S.z.length, hour: ZH.S.hour, hp: ZH.S.z.slice(-5).map((z) => z.hp) }));
    const t0 = Date.now(); let fr = 0; while (Date.now() - t0 < 8000) { await p.evaluate(() => new Promise((res) => requestAnimationFrame(() => res()))); fr++; }
    const after = await p.evaluate(() => ({ z: ZH.S.z.filter((z) => z.hp > 0).length, hour: ZH.S.hour }));
    if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await Q.shot(p, path.join(OUT, `horde-${n}.png`)); }
    if (r.z - z0 < n) fail(`Horde of ${n}: only ${r.z - z0} zombies came`); else if (r.hour !== 22) fail(`Horde of ${n}: the hour is ${r.hour}`); else if (r.hp.some((h) => h > 1e5)) fail(`Horde of ${n}: zombies have test-strength health`);
    else if (errs.length) fail(`Horde of ${n}: page errors ${errs.slice(0, 3).join(' | ')}`); else ok(`Horde of ${n}: ${r.z - z0} zombies at 22:00 (health ${r.hp.join(', ')}); ${after.z} still up after 8 s; about ${(fr / 8).toFixed(1)} frames a second here`);
    await p.close(); }
  await b.close(); if (bad.length) { console.log(`FAIL: ${bad.length} problem(s)`); process.exit(1); } console.log('ok: a test town can call a horde of 100 to 500 from the Jump to sheet, and gear everyone up'); })();
