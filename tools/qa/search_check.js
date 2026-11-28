// tools/qa/search_check.js — UI chat, 3D.401 (W249, idea 10, Search; owner, 28 Nov: "Yes looks goods so it's for the search": A with C).
// At three phone sizes, phone look:
//  - the Search pill sits above the dock, inside the screen, 44 px tap; hidden while a menu is open; a tap opens Search;
//  - Search: the town blurred, a field and Cancel on top; before typing: Suggestions (4 apps), Needs you (a hurt person, the mission);
//    the game waits while it is open;
//  - typing the first letters of a survivor: the Top hit is that survivor; a tap opens their page and closes Search; the words go to Recent;
//  - a building, an app (Settings) and the Guide are found; nonsense says No results; Cancel closes; rows 44 px+, inside the screen;
//  - a tap on the left of the status strip opens Search, the right still opens Control Center;
//  - the old look has no pill.
// Pictures: runs/ui_samples/search_built_<size>.png (before typing), search_res_<size>.png (results).
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, ui, closeP, menuPaused, showMore' });
    await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 401, 'build before 3D.401');
    await p.evaluate(() => { const S = ZH.S; S.sv[1].hp = Math.round((S.sv[1].max || 100) * .3); ZH.ui(); });
    await p.waitForFunction(() => { const e = document.getElementById('srPill'); return e && !e.classList.contains('hide') && e.getBoundingClientRect().height > 0; }, null, { timeout: 15000 }).catch(() => {});
    const pl = await p.evaluate(() => { const e = document.getElementById('srPill'), r = e ? e.getBoundingClientRect() : null, d = document.getElementById('lmenu').getBoundingClientRect();
      return r && { vis: !e.classList.contains('hide') && r.height > 0, above: r.bottom <= d.top - 2, inside: r.left >= 0 && r.right <= innerWidth, hit: r.height + 16 >= 44, t: e.innerText.trim() }; });
    ok(pl && pl.vis && pl.above && pl.inside && pl.hit && pl.t === 'Search', `${n}: the Search pill above the dock: ${JSON.stringify(pl)}`);
    await p.evaluate(() => { ZH.showMore(); ZH.ui(); }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => document.getElementById('srPill').classList.contains('hide')), `${n}: the pill hides while a menu is open`);
    await p.evaluate(() => { ZH.closeP(); ZH.ui(); }); await p.waitForTimeout(300);
    await p.click('#srPill'); await p.waitForTimeout(300);
    const s0 = await p.evaluate(() => { const B = document.getElementById('srBox'); if (!B) return null; const R = [...B.querySelectorAll('.srR, .srA, #srX, .srF0')].map((e) => e.getBoundingClientRect());
      return { focus: document.activeElement && document.activeElement.id === 'srQ', blur: getComputedStyle(B.querySelector('.srDim')).backdropFilter || getComputedStyle(B.querySelector('.srDim')).webkitBackdropFilter, heads: [...B.querySelectorAll('.srH')].map((e) => e.innerText.split('\n')[0].trim().toUpperCase()), apps: B.querySelectorAll('.srA').length,
        rows: [...B.querySelectorAll('.srR')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()), small: R.filter((r) => r.height < 44).length, out: [...B.querySelectorAll('.srR, .srA, #srX, .srF0')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1; }).map((e) => e.className || e.id + ':' + Math.round(e.getBoundingClientRect().right)).length ? [...B.querySelectorAll('.srR, .srA, #srX, .srF0')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth + 1; }).map((e) => (e.className || e.id) + ':' + Math.round(e.getBoundingClientRect().left) + '-' + Math.round(e.getBoundingClientRect().right)) : 0, paused: ZH.menuPaused() }; });
    ok(s0 && /blur/.test(s0.blur) && s0.apps === 4 && s0.heads[0] === 'SUGGESTIONS' && s0.heads.includes('NEEDS YOU'), `${n}: before typing: ${JSON.stringify(s0)}`);
    ok(s0 && s0.rows.some((r) => / is hurt/.test(r)) && s0.rows.some((r) => /Your mission/.test(r)) && !s0.small && !s0.out && s0.paused, `${n}: Needs you, sizes, paused: ${JSON.stringify(s0 && { rows: s0.rows, small: s0.small, out: s0.out, paused: s0.paused })}`);
    await p.screenshot({ path: path.join(out, `search_built_${n}.png`) });
    const nm = await p.evaluate(() => ZH.S.sv[0].name);
    await p.fill('#srQ', nm.slice(0, 2)); await p.waitForTimeout(250);
    const s1 = await p.evaluate(() => { const B = document.getElementById('srBox'); return { top: (B.querySelector('.srR.big b') || {}).innerText, heads: [...B.querySelectorAll('.srH')].map((e) => e.innerText.trim().toUpperCase()) }; });
    ok(s1.top === nm && s1.heads[0] === 'TOP HIT', `${n}: "${nm.slice(0, 2)}" → top hit ${JSON.stringify(s1)}`);
    await p.screenshot({ path: path.join(out, `search_res_${n}.png`) });
    await p.click('.srR.big'); await p.waitForTimeout(400);
    const s2 = await p.evaluate(() => ({ box: !!document.getElementById('srBox'), open: document.getElementById('infoPanel').classList.contains('show'), txt: document.getElementById('infoPanel').innerText.slice(0, 400), rec: ZH.S.srRecent }));
    ok(!s2.box && s2.open && s2.txt.includes(nm) && s2.rec && s2.rec[0] === nm.slice(0, 2), `${n}: the top hit opens ${nm}'s page: ${JSON.stringify({ box: s2.box, open: s2.open, rec: s2.rec })}`);
    await p.evaluate(() => { ZH.closeP(); ZH.ui(); }); await p.waitForTimeout(300);
    await p.click('#srPill'); await p.waitForTimeout(250);
    ok(await p.evaluate((q) => [...document.querySelectorAll('#srBox [data-rec]')].some((e) => e.dataset.rec === q), nm.slice(0, 2)), `${n}: Recent shows the search`);
    const find = async (q) => { await p.fill('#srQ', q); await p.waitForTimeout(200); return p.evaluate(() => [...document.querySelectorAll('#srBox .srR')].map((e) => e.innerText.replace(/\s+/g, ' ').trim())); };
    let r = await find('camp'); ok(r.some((x) => /^Camp/.test(x) && /In town/.test(x)), `${n}: "camp" finds the Camp in town: ${r.slice(0, 4).join(' | ')}`);
    r = await find('rain'); ok(r.some((x) => /Rain Barrel/.test(x)), `${n}: "rain" finds the Rain Barrel: ${r.slice(0, 4).join(' | ')}`);
    r = await find('zzqx'); ok(!r.length && await p.evaluate(() => /No results/.test(document.getElementById('srRes').innerText)), `${n}: nonsense: no results`);
    r = await find('sett'); ok(r[0] && /^Settings/.test(r[0]), `${n}: "sett" → Settings first: ${r.slice(0, 3).join(' | ')}`);
    await p.click('.srR.big'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !document.getElementById('srBox') && /Settings/.test(document.getElementById('it').innerText)), `${n}: Settings opens from Search`);
    await p.evaluate(() => { ZH.closeP(); ZH.ui(); }); await p.waitForTimeout(250);
    await p.click('#srPill'); await p.waitForTimeout(200); await p.click('#srX'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !document.getElementById('srBox')), `${n}: Cancel closes`);
    const st = await p.evaluate(() => { const r = document.querySelector('#stStrip .stSR').getBoundingClientRect(); return { x: r.left + 20, y: r.top + r.height / 2 }; });
    await p.mouse.click(st.x, st.y); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!document.getElementById('srBox')), `${n}: the left of the strip opens Search`);
    await p.click('#srX'); await p.waitForTimeout(300);
    const cc = await p.evaluate(() => { const r = document.querySelector('#stStrip .stCC').getBoundingClientRect(); return { x: r.right - 20, y: r.top + r.height / 2 }; });
    await p.mouse.click(cc.x, cc.y); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !!document.getElementById('ccBox') && !document.getElementById('srBox')), `${n}: the right still opens Control Center`);
    await p.close();
  }
  { const p = await Q.page(b, { w: 390, h: 844, look: 'glass' }); await Q.newGame(p); await p.waitForTimeout(1500);
    ok(await p.evaluate(() => { const e = document.getElementById('srPill'); return !e || !e.getBoundingClientRect().height; }), 'old look: no Search pill'); await p.close(); }
  await b.close(); console.log(bad ? `search_check: ${bad} FAIL` : 'search_check: all ok'); process.exit(bad ? 1 : 0);
})();
