// tools/qa/apps_check.js — UI chat, 3D.406 (W280 step 5, apps arrive; owner, 29 Nov: "Do what you recommend": A with D's card).
// At three phone sizes, phone look:
//  - 16 Dec (owner: "People, more should not have to wait for unlock. These seems like normal function on a phone"): a town set up through Hello
//    has Build, More, People and Town from the start; only Explore is a dashed empty place, and it installs on the first morning (Amy's road map),
//    with a ring, a notification and The Haven's one app card.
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
    await p.click('#hlGo', { noWaitAfter: true }).catch(() => {}); await p.waitForTimeout(250);   /* 3D.542: Hello is one page */
    await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 150000 }); await p.waitForTimeout(2500);
    await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await p.waitForTimeout(1500);
    for (let k = 0; k < 6; k++) { await p.evaluate(() => { ZH.S.introOff = true; const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.evaluate(() => { ZH.S.stage = 0; ZH.S.kills = 0; ZH.S.day = 1; ZH.S.hour = 9; ZH.ui(); }); await p.waitForTimeout(300);
    let d = await dock(p); ok(JSON.stringify(await p.evaluate(() => ZH.S.apps)) === '["build","more","people","town"]' && ['build', 'more', 'people', 'town'].every((k) => d[k] === 'app') && d.explore === 'empty', `${n}: Build, More, People and Town from the start, Explore empty: ${JSON.stringify(d)}`);
    await p.screenshot({ path: path.join(out, `apps_built_start_${n}.png`) });
    await p.evaluate(() => { ZH.S.stage = 2; ZH.S.kills = 1; }); await p.waitForTimeout(13000);
    ok(JSON.stringify(await p.evaluate(() => ZH.S.apps)) === '["build","more","people","town"]', `${n}: nothing new installs before the first morning`);
    await p.evaluate(() => { ZH.S.day = 2; ZH.S.hour = 6; }); const ex = await p.waitForFunction(() => ZH.S.apps.includes('explore'), null, { timeout: 40000 }).then(() => true, () => false);
    const ins = await p.evaluate(() => ({ ring: !!document.querySelector('#mExp .instR'), nf: [...document.querySelectorAll('#nfBox .nfT, #nfBox b')].map((e) => e.innerText).join(' | ') }));
    ok(ex && /Explore installed/i.test(ins.nf), `${n}: Explore arrives on the first morning, with a notification: ${JSON.stringify(ins)}`);
    await p.screenshot({ path: path.join(out, `apps_built_install_${n}.png`) });
    d = await dock(p); ok(Object.values(d).every((x) => x === 'app'), `${n}: a full dock: ${JSON.stringify(d)}`);
    await p.evaluate(() => { document.getElementById('nfBox') && (document.getElementById('nfBox').innerHTML = ''); ZH.showHaven(); }); await p.waitForTimeout(400);
    const cards = await p.evaluate(() => [...document.querySelectorAll('#ib .hvApp')].map((e) => e.dataset.app + ':' + e.innerText.replace(/\s+/g, ' ')));
    ok(cards.length === 1 && /^explore:Explore/.test(cards[0]) && /Installed/.test(cards[0]), `${n}: The Haven's one app card, Explore: ${JSON.stringify(cards)}`);
    await p.evaluate(() => { const L = document.querySelector('#ib .txList'); if (L) L.scrollTop = L.scrollHeight; }); await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(out, `apps_built_chat_${n}.png`) });
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`);
    await p.close();
  }
  await b.close(); console.log(bad ? `apps_check: ${bad} FAIL` : 'apps_check: all ok'); process.exit(bad ? 1 : 0);
})();
