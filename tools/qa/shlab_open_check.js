// tools/qa/shlab_open_check.js — 3D.593 (owner, 20 Dec: "The strong hold test is not working at all. It is giving me an error"):
// on the phone look, the home screen's Tests sheet opens the Stronghold test (and the Building test) with no page error,
// also with the live page's index.html, which has no Stronghold test or Building test button on the title screen.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), HOST = 'http://zh.test';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.txt': 'text/plain', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg' };
const bad = []; const fail = (m) => { bad.push(m); console.log('FAIL: ' + m); }, ok = (m) => console.log('ok: ' + m);
(async () => { const b = await chromium.launch();
  for (const strip of [false, true]) for (const [row, key, ready] of [['ptShlab', 'shlab', () => !!document.querySelector('.shlabPage, html.shlabPage') || document.documentElement.classList.contains('shlabPage')], ['ptBld', 'bld', () => true]]) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } }); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(() => { try { const o = JSON.parse(localStorage.getItem('zombieHavenOpts') || '{}'); o.look = 'phone'; localStorage.setItem('zombieHavenOpts', JSON.stringify(o)); } catch (e) {} });
    await p.route(HOST + '/**', (r) => { const u = new URL(r.request().url()); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
      let body = fs.readFileSync(f); if (u.pathname.endsWith('/js/game.js')) body = body.toString('utf8').replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, ptTestsSheet,');
      if (strip && f.endsWith('index.html')) body = body.toString('utf8').replace(/<button[^>]*id="tShlab"[^>]*>[^<]*<\/button>/, '').replace(/<button[^>]*id="tBld"[^>]*>[^<]*<\/button>/, '');   /* the live page's index.html */
      r.fulfill({ body, contentType: TYPES[path.extname(f)] || 'application/octet-stream' }); });
    await p.goto(HOST + '/index.html'); await p.waitForFunction(() => window.ZH && ZH.ptTestsSheet, null, { timeout: 60000 });
    await p.evaluate(() => ZH.ptTestsSheet()); await p.waitForSelector('#' + row, { timeout: 10000 });
    await Promise.all([p.waitForURL((u) => new URL(u).searchParams.get(key) === '1', { timeout: 20000 }).catch(() => {}), p.click('#' + row)]);
    const url = p.url(); await p.waitForTimeout(6000); const on = await p.evaluate(ready).catch(() => false);
    const tag = `${strip ? 'live index' : 'repo index'}, ${row}`; if (strip && key === 'shlab' && process.argv[2]) await p.screenshot({ path: process.argv[2] });
    if (!new URL(url).searchParams.get(key)) fail(`${tag}: the tap did not open ?${key}=1 (${url}) ${errs.join(' | ')}`); else if (errs.length) fail(`${tag}: page errors: ${errs.slice(0, 3).join(' | ')}`); else if (!on) fail(`${tag}: the test page did not show`); else ok(`${tag}: opens ?${key}=1 with no page error`);
    await p.close(); }
  await b.close(); if (bad.length) { console.log(`FAIL: ${bad.length} problem(s)`); process.exit(1); } console.log('ok: the Tests sheet opens the Stronghold test and the Building test on the phone look, also with the live index.html'); })();
