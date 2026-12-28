// tools/qa/start_check.js — UI chat, 3D.402 (W280 step 1, the starting screen; owner, 28 Nov: "Start with the starting screen: a found phone for a
// player with no town, the lock screen of the last town otherwise, the home screen of towns behind a long press").
// At three phone sizes, phone look:
//  - no town saved: the found phone (the cover picture, 3D.660, "Tap to pick it up"); no old title buttons, no Save Slots;
//    a tap on it starts the prologue (3D.403), whose Skip opens the new-town form; the old title is hidden;
//  - a town saved (made by playing one): back on the title, the lock screen of that town: its day and season, hour, People / Food / Water,
//    a notification with its name and "Swipe up to go back", "Start a new town", the round Towns button; everything inside the screen, taps 44 px+;
//  - a long press opens the home screen: the town as an app with its day, New town, Saves, Test towns and the three tests, Continue in the dock;
//    Done goes back to the lock screen; Saves opens the old slot list and its Back comes back to the lock screen;
//  - a swipe up on the lock screen goes back into the town (the game starts with it loaded);
//  - the Glass look keeps the old title.
// Pictures: runs/ui_samples/start_found_<size>.png, start_lock_<size>.png, start_home_<size>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const T = (process.env.ZH_BASE || 'http://localhost:8765') + '/index.html?3d=1';
const sizes = (r) => r.evaluate(() => { const B = document.getElementById('ptBox'); const E = [...B.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().height);
  return { small: E.filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 && r.width < 44; }).map((e) => e.id || e.className), out: E.filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1; }).map((e) => e.id || e.className) }; });
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, saveGame' });
    if (process.env.DBG) p.on('framenavigated', (f) => console.log('NAV', f.url()));
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptBox'), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(9000);
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 402, 'build before 3D.402');
    const f = await p.evaluate(() => { const B = document.getElementById('ptBox'); return B && { mode: B.dataset.mode, txt: B.innerText.replace(/\s+/g, ' '), art: (B.querySelector('.ptArt img') || {}).alt, title: getComputedStyle(document.getElementById('title')).display, slots: getComputedStyle(document.getElementById('slots')).display }; });
    ok(f && f.mode === 'found' && /Tap to pick it up/.test(f.txt) && f.art === 'Best Before' && f.title === 'none' && f.slots === 'none', `${n}: no town: the found phone: ${JSON.stringify(f)}`);
    let z = await sizes(p); ok(!z.small.length && !z.out.length, `${n}: found phone sizes: ${JSON.stringify(z)}`);
    await p.screenshot({ path: path.join(out, `start_found_${n}.png`) });
    await p.click('#ptPick'); await p.waitForTimeout(500); ok(await p.evaluate(() => !!document.getElementById('plBox')), `${n}: picking it up starts the prologue (3D.403)`); await p.click('#plSkip'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !document.getElementById('ptBox') && !!document.getElementById('hlName')), `${n}: picking it up opens the new-town setup (Hello, 3D.404)`);
    // play a town, then come back to the title
    await p.fill('#hlName', 'Pine Hollow'); await p.click('#hlGo', { noWaitAfter: true });   /* Hello: Start */
    await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 150000 }); await p.waitForTimeout(2500);
    await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await p.waitForTimeout(1500);
    await p.evaluate(() => { ZH.S.day = 4; ZH.S.hour = 19; ZH.saveGame(); });
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptBox'), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(9000);
    const l = await p.evaluate(() => { const B = document.getElementById('ptBox'); return B && { mode: B.dataset.mode, d: (B.querySelector('.ptD') || {}).innerText, tm: (B.querySelector('.ptTm') || {}).innerText, ws: [...B.querySelectorAll('.ptW')].map((e) => e.innerText.replace(/\s+/g, ' ')), ns: [...B.querySelectorAll('.ptN')].map((e) => e.innerText.replace(/\s+/g, ' ')), round: !!document.getElementById('ptHome') }; });
    ok(l && l.mode === 'lock' && /^Day 4 · \w+/.test(l.d) && l.tm === '19:00' && l.ws.length === 3 && /People/.test(l.ws[0]) && l.round, `${n}: the lock screen: ${JSON.stringify(l)}`);
    ok(l && /Pine Hollow/i.test(l.ns[0]) && /(Swipe up|Click) to go back/.test(l.ns[0]) && l.ns.length === 1 && !/Start a new town|Another phone/.test(l.ns.join(' ')), `${n}: its notification, and no "Start a new town": ${JSON.stringify(l && l.ns)}`);
    z = await sizes(p); ok(!z.small.length && !z.out.length, `${n}: lock screen sizes: ${JSON.stringify(z)}`);
    await p.screenshot({ path: path.join(out, `start_lock_${n}.png`) });
    // a long press
    const c = { x: w / 2, y: Math.round(h * .42) }; await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.waitForTimeout(2500); await p.mouse.up(); await p.waitForTimeout(400);
    const hm = await p.evaluate(() => { const B = document.getElementById('ptBox'); return B && { mode: B.dataset.mode, apps: [...B.querySelectorAll('.ptGrid .ptA')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()), dock: (B.querySelector('.ptDock') || {}).innerText }; });
    ok(hm && hm.mode === 'home' && /Pine Hollow Day 4/.test(hm.apps[0]) && hm.apps.some((x) => /New town place \d/.test(x.replace(/^\+ /, ''))) && hm.apps.some((x) => x === 'Tests') && !hm.apps.some((x) => /Saves|Test towns|Zombie test/.test(x)) && /Continue/.test(hm.dock || ''), `${n}: a long press opens the home screen: ${JSON.stringify(hm)}`);
    ok(await p.evaluate(() => !document.getElementById('ptSv') && !document.querySelector('#ptBox #ptNw')), `${n}: no Saves app`);
    z = await sizes(p); ok(!z.small.length && !z.out.length, `${n}: home screen sizes: ${JSON.stringify(z)}`);
    await p.screenshot({ path: path.join(out, `start_home_${n}.png`) });
    if (process.env.DBG) console.log('STEP tests', await p.evaluate(() => document.getElementById('ptBox') && document.getElementById('ptBox').dataset.mode));
    // the Tests folder
    await p.click('#ptTests'); await p.waitForTimeout(300);
    const tt = await p.evaluate(() => [...document.querySelectorAll('#ptSheet .ptR b')].map((e) => e.innerText)); ok(tt.join('|') === 'Test towns|Zombie test|Survivor test|Gear test|Building test|Stronghold test', `${n}: the Tests folder lists six: ${tt}`);
    z = await sizes(p); ok(!z.small.length && !z.out.length, `${n}: Tests sheet sizes: ${JSON.stringify(z)}`);
    await p.screenshot({ path: path.join(out, `start_tests_${n}.png`) }); await p.mouse.click(w / 2, 40); await p.waitForTimeout(200); ok(await p.evaluate(() => !document.getElementById('ptSheet')), `${n}: tap outside closes the Tests sheet`);
    if (process.env.DBG) console.log('STEP hold', await p.evaluate(() => location.href + document.getElementById('ptBox').dataset.mode + !!document.getElementById('ptSheet')));
    // press and hold a town
    const pr = await p.evaluate(() => { const r = document.querySelector('#ptS0').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 30 }; });
    if (process.env.DBG) await p.evaluate(() => { for (const t of ['pointerdown','pointerup','click','pointercancel']) document.addEventListener(t, (e) => console.log('EV', t, e.target.className || e.target.id), true); }), p.on('console', (m) => console.log(m.text())), p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.mouse.move(pr.x, pr.y); await p.mouse.down(); await p.waitForTimeout(800); await p.mouse.up(); await p.waitForTimeout(300);
    const hr = await p.evaluate(() => [...document.querySelectorAll('#holdBox .hR')].map((e) => e.innerText.trim())); ok(hr.join('|') === 'Open|Rename|Back up|Delete town' && await p.evaluate(() => !!document.querySelector('#ptBox') && !!document.querySelector('#holdBox .hR.red')), `${n}: the hold menu: ${hr}`);
    ok(await p.evaluate(() => [...document.querySelectorAll('#holdBox .hR')].every((e) => { const r = e.getBoundingClientRect(); return r.height >= 44 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })), `${n}: hold menu fits the screen`);
    await p.screenshot({ path: path.join(out, `start_hold_${n}.png`) });
    await p.click('#holdBox .hR.red'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => /^Delete Pine Hollow\?/.test((document.getElementById('ptDq') || {}).innerText || '') && /can't be undone/.test(document.getElementById('ptSheet').innerText) && !!localStorage.getItem('zombieHavenR1')), `${n}: Delete asks first and the town is still there`);
    await p.screenshot({ path: path.join(out, `start_delete_${n}.png`) });
    await p.click('#ptDc'); await p.waitForTimeout(200); ok(await p.evaluate(() => !document.getElementById('ptSheet') && !!document.querySelector('#ptS0')), `${n}: Cancel keeps the town`);
    // rename, then back
    for (const nm of ['Oak Ridge', 'Pine Hollow']) { await p.mouse.move(pr.x, pr.y); await p.mouse.down(); await p.waitForTimeout(800); await p.mouse.up(); await p.waitForTimeout(200); await p.click('#holdBox .hR:nth-child(2)'); await p.waitForTimeout(200); await p.fill('#ptRn', nm); await p.click('#ptRs'); await p.waitForTimeout(300);
      ok(await p.evaluate((q) => document.querySelector('#ptS0').innerText.includes(q), nm), `${n}: Rename to ${nm}`); }
    await p.click('#ptDone'); await p.waitForTimeout(300); ok(await p.evaluate(() => document.getElementById('ptBox').dataset.mode === 'lock'), `${n}: Done goes back to the lock screen`);
    await p.click('#ptHome'); await p.waitForTimeout(300); ok(await p.evaluate(() => document.getElementById('ptBox').dataset.mode === 'home'), `${n}: the round button opens the home screen`); await p.click('#ptDone'); await p.waitForTimeout(300);
    // swipe up
    await p.mouse.move(w / 2, h - 60); await p.mouse.down(); await p.mouse.move(w / 2, h - 260, { steps: 6 }); await p.mouse.up();
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.townName && /Pine Hollow/i.test(ZH.S.townName) && !document.getElementById('ptBox') && ZH.S.sv.length, null, { timeout: 90000 }).then(() => ok(true), () => ok(false, `${n}: a swipe up goes back into the town`));
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`);
    await p.close();
  }
  { const p = await Q.page(b, { w: 390, h: 844, look: 'glass' }); await p.goto(T); await p.waitForTimeout(10000);
    ok(await p.evaluate(() => !document.getElementById('ptBox') && getComputedStyle(document.getElementById('title')).display !== 'none'), 'Glass look: the old title'); await p.close(); }
  await b.close(); console.log(bad ? `start_check: ${bad} FAIL` : 'start_check: all ok'); process.exit(bad ? 1 : 0);
})();
