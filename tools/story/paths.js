// tools/story/paths.js — shoots tools/story/paths.html to runs/story/paths.png.  Run: ZH_NOSERVER=1 node tools/story/paths.js
const Q = require('../qa/lib'); const path = require('path');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 1080, h: 1400, look: '' }); await p.goto(Q.BASE + '/tools/story/paths.html'); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(__dirname, '../../runs/story/paths.png'), fullPage: true }); await b.close(); console.log('ok'); })();
