// tools/qa/made_check.js — UI chat, 3D.407 (W280 step 6, "You made it" at the first 06:00; owner, 29 Nov: "Yes do that": A, then C's texts).
// At three phone sizes, phone look, a town set up through Hello (Start):
//  - the first morning: a card "You made it." (DAY 2 · 06:00, a tick for each first step done with its number, New app · Explore) with
//    The night's report; Explore is installed; the report follows, its button "Open the map" (lime) opens the valley map;
//  - The Haven gets Lena's "we made it.", a photo of the four at dawn and Marcus's "Still standing. Good." (3D.539: with the others' answers);
//  - only once; a town started with Skip setup gets the plain report.
// Pictures: runs/ui_samples/made_built_<card|report|chat>_<size>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const T = 'http://localhost:8765/index.html?3d=1';
const night = (p) => p.evaluate(() => { const S = ZH.S; S.introOff = true; S.stage = 1; S.nightLog = { kills: S.kills || 0, fallen: (S.fallen || []).length, ids: S.sv.map((q) => q.id), dmg: 0, h: Array(10).fill(0), by: {} }; S.kills = (S.kills || 0) + 6; S.day = 2; S.hour = 6; ZH.morningCard(); });
const card = (p) => p.evaluate(() => { const m = document.getElementById('eventModal'); if (!m || getComputedStyle(m).display === 'none') return null; const B = m.querySelector('.mdBox'); return { made: !!B, h: B && B.querySelector('.mdH').innerText, ck: B ? [...B.querySelectorAll('.mdCk')].map((e) => e.innerText.trim()) : [], app: B && (B.querySelector('.mdApp') || {}).innerText, rp: !!m.querySelector('.rpBox') && !B, bt: [...m.querySelectorAll('button')].map((e) => e.innerText.trim() + (e.classList.contains('go') ? '*' : '')), small: [...m.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().height < 44).length }; });
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, ui, morningCard, showHaven, closeP' });
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 60000 }); await p.waitForTimeout(800);
    await p.click('#ptPick'); await p.waitForTimeout(300); await p.click('#plSkip'); await p.waitForTimeout(300);
    for (let k = 0; k < 4; k++) { await p.click('#hlGo', { noWaitAfter: true }); await p.waitForTimeout(250); }
    await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 150000 }); await p.waitForTimeout(2500);
    await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await p.waitForTimeout(1500);
    for (let k = 0; k < 6; k++) { await p.evaluate(() => { ZH.S.introOff = true; const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 407, 'build before 3D.407');
    await night(p); await p.waitForTimeout(500);
    let c = await card(p);
    ok(c && c.made && c.h === 'You made it.' && c.ck.includes('Water') && c.ck.includes('The first night · 6 put down') && /New app · Explore/.test(c.app || '') && c.bt.join() === "The night's report*" && !c.small, `${n}: the card: ${JSON.stringify(c)}`);
    ok(await p.evaluate(() => ZH.S.apps.includes('explore')), `${n}: Explore installed`);
    await p.screenshot({ path: path.join(out, `made_built_card_${n}.png`) });
    await p.click('#eventModal button'); await p.waitForTimeout(600);
    c = await card(p); ok(c && c.rp && c.bt.join() === 'Open the map*', `${n}: the report follows, Open the map: ${JSON.stringify(c)}`);
    await p.screenshot({ path: path.join(out, `made_built_report_${n}.png`) });
    await p.click('#eventModal button'); await p.waitForTimeout(900);
    ok(await p.evaluate(() => document.getElementById('infoPanel').classList.contains('show') && !!document.querySelector('#ib .vmMap, #ib svg, #ib canvas')), `${n}: Open the map opens Explore`);
    await p.evaluate(() => { ZH.closeP(); ZH.showHaven(); const L = document.querySelector('#ib .txList'); if (L) L.scrollTop = L.scrollHeight; }); await p.waitForTimeout(400);
    const ch = await p.evaluate(() => ({ b: [...document.querySelectorAll('#ib .txB')].map((e) => e.innerText), ph: !!document.querySelector('#ib .hvPhoto img, #ib .hvPhoto svg') }));
    ok(ch.b.includes('we made it.') && ch.b.includes("We made it through the night. Good work, everyone.") && ch.ph, `${n}: The Haven: ${JSON.stringify(ch)}`);
    await p.screenshot({ path: path.join(out, `made_built_chat_${n}.png`) });
    await p.evaluate(() => ZH.closeP()); await night(p); await p.waitForTimeout(400); c = await card(p);
    ok(c && !c.made && c.rp && c.bt.join() === 'Good morning', `${n}: only once: ${JSON.stringify(c)}`);
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`);
    await p.close();
  }
  { const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'morningCard' }); await Q.newGame(p); await night(p); await p.waitForTimeout(400); const c = await card(p);
    ok(c && !c.made && c.rp && c.bt.join() === 'Good morning', `Skip setup: the plain report: ${JSON.stringify(c)}`); await p.close(); }
  await b.close(); console.log(bad ? `made_check: ${bad} FAIL` : 'made_check: all ok'); process.exit(bad ? 1 : 0);
})();
