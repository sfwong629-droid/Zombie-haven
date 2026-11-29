// tools/qa/apps_check.js — UI chat, 3D.406 (W280 step 5, apps arrive; owner, 29 Nov: "Do what you recommend": A with D's card).
// At three phone sizes, phone look:
//  - a town set up through Hello (Start) has Build only: Explore, People, Town and More are dashed empty places that can't be tapped;
//  - water in (stage 1): More installs (a ring over its icon, a notification "More installed"); the first walker down: People; the first goal:
//    Town; the first morning: Explore; one at a time, the dock full at the end;
//  - The Haven has a card for each, from whoever sent it, Installed ✓; a tap on People's card opens People;
//  - a town started with Skip setup (or from before) has every app.
// Pictures: runs/ui_samples/apps_built_<start|install|chat>_<size>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const T = 'http://localhost:8765/index.html?3d=1';
const dock = (p) => p.evaluate(() => Object.fromEntries([['explore', 'mExp'], ['people', 'mSurv'], ['town', 'mTown'], ['more', 'mGuide'], ['build', 'mBuild']].map(([k, id]) => { const e = document.getElementById(id); return [k, e.classList.contains('noApp') ? (getComputedStyle(e).pointerEvents === 'none' ? 'empty' : 'empty-tappable') : 'app']; })));
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, ui, closeP, showHaven, appsTick' });
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 60000 }); await p.waitForTimeout(800);
    await p.click('#ptPick'); await p.waitForTimeout(300); await p.click('#plSkip'); await p.waitForTimeout(300);
    for (let k = 0; k < 4; k++) { await p.click('#hlGo', { noWaitAfter: true }); await p.waitForTimeout(250); }
    await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 150000 }); await p.waitForTimeout(2500);
    await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await p.waitForTimeout(1500);
    for (let k = 0; k < 6; k++) { await p.evaluate(() => { ZH.S.introOff = true; const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 406, 'build before 3D.406');
    await p.evaluate(() => { ZH.S.stage = 0; ZH.S.kills = 0; ZH.S.day = 1; ZH.S.hour = 9; ZH.ui(); }); await p.waitForTimeout(300);
    let d = await dock(p); ok(JSON.stringify(await p.evaluate(() => ZH.S.apps)) === '["build"]' && d.build === 'app' && ['explore', 'people', 'town', 'more'].every((k) => d[k] === 'empty'), `${n}: Build only, the rest empty: ${JSON.stringify(d)}`);
    await p.screenshot({ path: path.join(out, `apps_built_start_${n}.png`) });
    const order = [];
    const step = async (fn, k) => { await p.evaluate(fn); await p.waitForFunction((k) => ZH.S.apps.includes(k), k, { timeout: 40000 }).then(() => order.push(k), () => order.push('!' + k)); };
    await step(() => { ZH.S.stage = 1; }, 'more');
    const ins = await p.evaluate(() => ({ ring: !!document.querySelector('#mGuide .instR'), nf: [...document.querySelectorAll('#nfBox .nfT, #nfBox b')].map((e) => e.innerText).join(' | ') }));
    ok(ins.ring && /More installed/i.test(ins.nf), `${n}: More installs with a ring and a notification: ${JSON.stringify(ins)}`);
    await p.screenshot({ path: path.join(out, `apps_built_install_${n}.png`) });
    ok(!(await p.evaluate(() => ZH.S.apps.includes('people'))), `${n}: one at a time (People waits for the first walker)`);
    await step(() => { ZH.S.kills = 1; }, 'people');
    await step(() => { ZH.S.stage = 2; }, 'town');
    await step(() => { ZH.S.day = 2; ZH.S.hour = 6; }, 'explore');
    d = await dock(p); ok(order.join() === 'more,people,town,explore' && Object.values(d).every((x) => x === 'app'), `${n}: the order and a full dock: ${order} ${JSON.stringify(d)}`);
    await p.evaluate(() => { document.getElementById('nfBox') && (document.getElementById('nfBox').innerHTML = ''); ZH.showHaven(); }); await p.waitForTimeout(400);
    const cards = await p.evaluate(() => [...document.querySelectorAll('#ib .hvApp')].map((e) => e.dataset.app + ':' + e.innerText.replace(/\s+/g, ' ')));
    ok(cards.length === 4 && cards.every((c) => /Installed/.test(c)) && /^more:More/.test(cards[0]), `${n}: The Haven's app cards: ${JSON.stringify(cards)}`);
    await p.evaluate(() => { const L = document.querySelector('#ib .txList'); if (L) L.scrollTop = L.scrollHeight; }); await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(out, `apps_built_chat_${n}.png`) });
    await p.click('#ib .hvApp[data-app="people"]'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => /People/.test(document.getElementById('it').innerText) && document.getElementById('infoPanel').classList.contains('show')), `${n}: People's card opens People`);
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`);
    await p.close();
  }
  { const p = await Q.page(b, { w: 390, h: 844, look: '' }); await Q.newGame(p); const d = await dock(p);
    ok(Object.values(d).every((x) => x === 'app') && await p.evaluate(() => !ZH.S.apps), `Skip setup: every app: ${JSON.stringify(d)}`); await p.close(); }
  await b.close(); console.log(bad ? `apps_check: ${bad} FAIL` : 'apps_check: all ok'); process.exit(bad ? 1 : 0);
})();
