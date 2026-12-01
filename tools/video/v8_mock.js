// tools/video/v8_mock.js — Video chat, 1 Dec (W285). Stills of V8 from tools/video/v8_mock.html, for the owner's review before any video is made.
// Run from the repo root:  ZH_NOSERVER=1 node tools/video/v8_mock.js [shots...]   Pictures: runs/video/v8_mock_<n>.png
const Q = require('../qa/lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/video');
(async () => {
  const b = await Q.launch(); const p = await Q.page(b, { w: 720, h: 1280, look: '' });
  p.on('pageerror', (e) => console.log('page error:', e.message));
  for (const s of (process.argv.slice(2).length ? process.argv.slice(2) : ['1', '2', '3', '4'])) {
    await p.goto(Q.BASE + '/tools/video/v8_mock.html?shot=' + s); await p.waitForFunction('window.DONE', null, { timeout: 120000 }); await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(out, 'v8_mock_' + s + '.png') }); console.log('shot', s);
  }
  await b.close();
})();
