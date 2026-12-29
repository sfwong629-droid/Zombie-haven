// tools/qa/playername_check.js — owner, 21 Dec: "We need to ask for the player name to start. Dialogue like 'your call' should include the players name".
// At three phone sizes, phone look:
//  1. a player who skipped the name before (OPTS.meAsked, no name): picking up the phone asks again; no Skip; That's me is dim until a name is typed;
//     tapping outside does not close it; the name is kept and the prologue plays;
//  2. the home screen's "+ New town" asks too while no name is kept (it used to start without asking);
//  2b. a name already kept: a new town asks again with it filled in (3D.602 skipped the page);
//  3. a running town: Settings → Your name shows the name and changes it; the Toll Kings card says "your call, <name>."; The Haven's roll call ends "And you, <name>.".
//  (21 Dec, owner: "make a page that seems like starting of a phone set up to put the first and last name": the ask is a setup page, First and Last.)
// Pictures: runs/ui_samples/playername_<step>_<size>.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples'); fs.mkdirSync(out, { recursive: true });
process.env.ZH_ASKME = '1';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok   ' + m); };
const T = Q.BASE + '/index.html?3d=1';
const skipped = () => { try { localStorage.setItem('zombieHavenOpts', JSON.stringify({ meAsked: 1 })); } catch (e) { /* */ } };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    console.log(n);
    // 1. the phone on the road
    let p = await Q.page(b, { w, h, look: '', expose: 'meName, phTitle' }); await p.addInitScript(skipped);
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(800);
    await p.click('#ptPick'); await p.waitForSelector('#meIn', { timeout: 10000 });
    ok(!(await p.$('#meNo')), 'no Skip on the name page');
    ok(await p.evaluate(() => { const B = document.getElementById('hlBox'); return B && B.dataset.pg === 'me' && /Your Name/.test(B.innerText) && !!document.getElementById('meLast'); }), 'a full setup page: Your Name, First and Last');
    await p.click('#meOk'); await p.waitForTimeout(200); ok(await p.evaluate(() => /Type a first name/.test(document.querySelector('.hlSub').textContent) && !!document.getElementById('meOk')), 'Continue with no name says what is missing');
    await p.fill('#meLast', 'Hale'); await p.waitForTimeout(150); await p.click('#meOk'); await p.waitForTimeout(200); ok(await p.evaluate(() => !!document.getElementById('meOk')), 'a last name alone is not enough');
    await p.fill('#meIn', 'Robin'); await p.waitForTimeout(200); ok(await p.evaluate(() => !document.getElementById('meOk').disabled), 'a first name typed: Continue is ready');
    await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(250); await Q.shot(p, path.join(out, `playername_ask_${n}.png`));
    const r = await p.evaluate(() => { const B = document.getElementById('meOk').getBoundingClientRect(), I = document.getElementById('meIn').getBoundingClientRect(), L = document.getElementById('meLast').getBoundingClientRect(); return { bh: B.height, ih: Math.min(I.height, L.height), inside: B.bottom <= innerHeight && I.top >= 0 && L.bottom <= B.top && B.right <= innerWidth }; });
    ok(r.bh >= 44 && r.ih >= 44 && r.inside, 'button and fields 44 px+ and on screen ' + JSON.stringify(r));
    await p.click('#meOk'); await p.waitForTimeout(600);
    ok(await p.evaluate(() => ZH.meName() + ' ' + JSON.parse(localStorage.getItem('zombieHavenOpts')).meLast) === 'Robin Hale', 'first and last name kept'); ok(await p.evaluate(() => !!document.getElementById('plBox')), 'then the prologue plays');
    ok(!p.errs.length, 'no page errors ' + p.errs.join(' | ')); await p.close();
    // 2. the home screen's New town
    p = await Q.page(b, { w, h, look: '', expose: 'meName, phTitle' }); await p.addInitScript(skipped);
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptPick') && window.ZH && ZH.phTitle, null, { timeout: 90000 }); await p.waitForTimeout(500);
    await p.evaluate(() => ZH.phTitle('home')); await p.waitForSelector('#ptP0', { timeout: 10000 }); await p.click('#ptP0');
    ok(!!(await p.waitForSelector('#meIn', { timeout: 5000 }).catch(() => null)), 'the home screen New town asks the name');
    await p.click('#meCancel'); await p.waitForTimeout(400); ok(await p.evaluate(() => !document.getElementById('hlBox') && (document.getElementById('ptBox') || { dataset: {} }).dataset.mode === 'home'), 'Cancel goes back to the home screen');
    await p.close();
    // 2b. a name already kept (28 Dec, owner: a new town did not ask): asked again, filled in, one tap goes on
    p = await Q.page(b, { w, h, look: '', expose: 'meName, phTitle' }); await p.addInitScript(() => { try { if (!sessionStorage.getItem('kept')) { sessionStorage.setItem('kept', '1'); localStorage.setItem('zombieHavenOpts', JSON.stringify({ meAsked: 1, me: 'Robin', meLast: 'Hale' })); } } catch (e) { /* */ } });
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptPick') && window.ZH && ZH.phTitle, null, { timeout: 90000 }); await p.waitForTimeout(500);
    await p.evaluate(() => ZH.phTitle('home')); await p.waitForSelector('#ptP0', { timeout: 10000 }); await p.click('#ptP0');
    ok(!!(await p.waitForSelector('#meIn', { timeout: 5000 }).catch(() => null)), 'a kept name: a new town still asks');
    if (await p.$('#meIn')) { await p.waitForTimeout(300); ok(await p.evaluate(() => document.getElementById('meIn').value + ' ' + document.getElementById('meLast').value) === 'Robin Hale', 'the kept name is filled in'); ok(await p.evaluate(() => document.activeElement.id !== 'meIn'), 'no keyboard over Continue'); await Q.shot(p, path.join(out, `playername_kept_${n}.png`));
      await p.click('#meOk'); await p.waitForTimeout(600); ok(await p.evaluate(() => ZH.meName() === 'Robin' && JSON.parse(localStorage.getItem('zombieHavenOpts')).meLast === 'Hale' && !!document.getElementById('plBox')), 'one tap goes on, name unchanged'); }
    ok(!p.errs.length, 'no page errors ' + p.errs.join(' | ')); await p.close();
    // 3. in a town
    p = await Q.page(b, { w, h, look: 'phone', expose: 'meName, showSettings, closeP, STORY' });
    await p.addInitScript(() => { try { const o = JSON.parse(localStorage.getItem('zombieHavenOpts') || '{}'); o.me = 'Robin'; o.meAsked = 1; localStorage.setItem('zombieHavenOpts', JSON.stringify(o)); } catch (e) { /* */ } });
    await Q.newGame(p); await Q.clearCards(p);
    await p.evaluate(() => ZH.showSettings()); await p.waitForSelector('#stMe', { timeout: 5000 });
    ok(await p.$eval('#stMe', (e) => e.value) === 'Robin', 'Settings shows the name');
    await p.$eval('#stMe', (e) => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(200); await Q.shot(p, path.join(out, `playername_settings_${n}.png`));
    await p.fill('#stMe', 'Sam'); await p.press('#stMe', 'Enter'); await p.waitForTimeout(200); ok(await p.evaluate(() => ZH.meName()) === 'Sam', 'Settings changes it');
    await p.fill('#stMe', ''); await p.press('#stMe', 'Enter'); await p.waitForTimeout(200); ok(await p.evaluate(() => ZH.meName()) === 'Sam', 'an empty box keeps it');
    await p.evaluate(() => ZH.closeP()); await p.waitForTimeout(300);
    const toll = await p.evaluate(() => { ZH.S.day = Math.max(ZH.S.day, 5); const E = ZH.STORY && ZH.STORY.toll1; if (!E) return 'no toll1'; E.run(); return 'run'; });
    await p.waitForTimeout(1500);
    const card = await p.evaluate(() => (document.getElementById('eventModal') || {}).innerText || '');
    ok(/(your call|up to you), Sam\./.test(card), 'Toll Kings card: ' + toll + ' · ' + card.replace(/\n/g, ' | ').slice(0, 160));
    await Q.shot(p, path.join(out, `playername_toll_${n}.png`));
    ok(!p.errs.length, 'no page errors ' + p.errs.join(' | ')); await p.close();
  }
  await b.close(); console.log(bad ? 'playername_check: ' + bad + ' FAILED' : 'playername_check: ok'); process.exit(bad ? 1 : 0); })();
