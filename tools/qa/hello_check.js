// tools/qa/hello_check.js — UI chat, 3D.404 (W280 step 3, Hello; owner, 29 Nov: B, "Look good but just center the name symbol please").
// At three phone sizes, phone look, from the found phone (prologue skipped):
//  - page 1 of 4: "Name this place", the name field (Zombie Haven), the four with their letters centred in their circles, Cancel and Skip setup;
//  - Continue: the land (4 rows, Roadside ticked); a tap ticks another; Back keeps the typed name;
//  - the difficulty (3 rows, Survivor ticked); the twists (7 switches, a tap switches one on, opposites replace each other), Start;
//  - Start starts the town with the name, the land, the difficulty and the twists picked;
//  - Skip setup from page 1 starts with the typed name and the defaults; every button 44 px+, inside the screen (rows may scroll below it).
// Pictures: runs/ui_samples/hello_built_<1..4>_<size>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const T = 'http://localhost:8765/index.html?3d=1';
const view = (p) => p.evaluate(() => { const B = document.getElementById('hlBox'); if (!B) return null; const E = [...B.querySelectorAll('button, input')].filter((e) => e.getBoundingClientRect().height);
  return { pg: B.dataset.pg, h: B.querySelector('.hlH1').innerText, dots: [...B.querySelectorAll('.hlDots i')].map((e) => +e.classList.contains('on')).join(''), rows: [...B.querySelectorAll('.hlR')].map((e) => e.querySelector('b').innerText + (e.querySelector('.hlCk') ? '✓' : '') + (e.querySelector('.hlSw.on') ? '●' : '')), go: B.querySelector('#hlGo').innerText,
    small: E.filter((e) => e.getBoundingClientRect().height < 44).map((e) => e.id || e.className), out: E.filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || (r.bottom > innerHeight + 1 && !e.closest('.hlBody')); }).map((e) => e.id || e.className) }; });
const toHello = async (p) => { await p.goto(T); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 60000 }); await p.waitForTimeout(900); await p.click('#ptPick'); await p.waitForTimeout(400); await p.click('#plSkip'); await p.waitForTimeout(400); };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG' });
    await toHello(p);
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 404, 'build before 3D.404');
    let v = await view(p);
    ok(v && v.pg === '0' && v.h === 'Name this place' && v.dots === '1000' && v.go === 'Continue' && await p.inputValue('#hlName') === 'Zombie Haven', `${n}: page 1: ${JSON.stringify(v)}`);
    const c = await p.evaluate(() => [...document.querySelectorAll('.hlFour i')].map((i) => { const r = i.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(i); const t = g.getBoundingClientRect(); return { dx: Math.round((t.left + t.width / 2) - (r.left + r.width / 2)), dy: Math.round((t.top + t.height / 2) - (r.top + r.height / 2)), w: Math.round(r.width) }; }));
    ok(c.length === 4 && c.every((x) => Math.abs(x.dx) <= 2 && Math.abs(x.dy) <= 3 && x.w >= 44), `${n}: the four letters centred in their circles: ${JSON.stringify(c)}`);
    ok(v && !v.small.length && !v.out.length, `${n}: page 1 sizes: ${JSON.stringify(v && { small: v.small, out: v.out })}`);
    await p.screenshot({ path: path.join(out, `hello_built_1_${n}.png`) });
    await p.fill('#hlName', 'Rust Creek'); await p.click('#hlGo'); await p.waitForTimeout(200);
    v = await view(p); ok(v && v.h === 'Choose the land' && v.dots === '0100' && v.rows.length === 4 && v.rows[0] === 'Roadside✓', `${n}: page 2, the land: ${JSON.stringify(v && v.rows)}`);
    await p.click('[data-mp="pines"]'); await p.waitForTimeout(150); v = await view(p); ok(v.rows.includes('Pine Hollow✓') && !v.rows.includes('Roadside✓'), `${n}: a tap ticks Pine Hollow`);
    ok(!v.small.length && !v.out.length, `${n}: page 2 sizes: ${JSON.stringify({ small: v.small, out: v.out })}`);
    await p.screenshot({ path: path.join(out, `hello_built_2_${n}.png`) });
    await p.click('#hlBack'); await p.waitForTimeout(150); ok(await p.inputValue('#hlName') === 'Rust Creek', `${n}: Back keeps the name`);
    await p.click('#hlGo'); await p.waitForTimeout(150); await p.click('#hlGo'); await p.waitForTimeout(150);
    v = await view(p); ok(v && v.h === 'How rough?' && v.rows.length === 3 && v.rows[1] === 'Survivor✓', `${n}: page 3, the difficulty: ${JSON.stringify(v && v.rows)}`);
    await p.click('[data-df="hard"]'); await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, `hello_built_3_${n}.png`) }); await p.click('#hlGo'); await p.waitForTimeout(150);
    v = await view(p); ok(v && v.h === 'Twists' && v.rows.length >= 7 && v.go === 'Start' && !v.rows.some((r) => /●/.test(r)), `${n}: page 4, the twists: ${JSON.stringify(v && v.rows)}`);
    await p.click('[data-md="nights"]'); await p.waitForTimeout(120); await p.click('[data-md="bandit"]'); await p.waitForTimeout(120); await p.click('[data-md="quiet"]'); await p.waitForTimeout(120);
    v = await view(p); ok(v.rows.includes('Long Nights●') && v.rows.includes('Quiet Roads●') && !v.rows.includes('Bandit Country●'), `${n}: switches, opposites replace each other: ${JSON.stringify(v.rows)}`);
    ok(!v.small.length && !v.out.length, `${n}: page 4 sizes: ${JSON.stringify({ small: v.small, out: v.out })}`);
    await p.screenshot({ path: path.join(out, `hello_built_4_${n}.png`) });
    await p.click('#hlGo', { noWaitAfter: true });
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv && ZH.S.sv.length && ZH.S.townName === 'Rust Creek', null, { timeout: 150000 }).catch(() => {});
    const g = await p.evaluate(() => ({ name: ZH.S.townName, map: ZH.S.map, diff: ZH.S.diff, mods: ZH.S.mods, hl: !!document.getElementById('hlBox') }));
    ok(g.name === 'Rust Creek' && g.map === 'pines' && g.diff === 'hard' && (g.mods || []).join() === 'nights,quiet' && !g.hl, `${n}: Start starts the town as set up: ${JSON.stringify(g)}`);
    if (n === 'phone') {   /* Skip setup */
      const q = await Q.page(b, { w, h, look: '' }); await toHello(q); await q.fill('#hlName', 'Quick Town'); await q.click('#hlSkip', { noWaitAfter: true });
      await q.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv && ZH.S.sv.length && ZH.S.townName === 'Quick Town', null, { timeout: 150000 }).catch(() => {});
      const s = await q.evaluate(() => ({ name: ZH.S.townName, map: ZH.S.map, diff: ZH.S.diff, mods: ZH.S.mods }));
      ok(s.name === 'Quick Town' && s.map === 'road' && s.diff === 'normal' && !(s.mods || []).length, `Skip setup: the name and the defaults: ${JSON.stringify(s)}`); await q.close();
    }
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`);
    await p.close();
  }
  await b.close(); console.log(bad ? `hello_check: ${bad} FAIL` : 'hello_check: all ok'); process.exit(bad ? 1 : 0);
})();
