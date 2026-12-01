// tools/story/paths.js — shoots tools/story/<name>.html to runs/story/<name>.png.  Run: ZH_NOSERVER=1 node tools/story/paths.js [paths|depth]
const Q = require('../qa/lib'); const path = require('path');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 1080, h: 1400, look: '' }); const n = process.argv[2] || 'paths'; await p.goto(Q.BASE + '/tools/story/' + n + '.html'); await p.waitForTimeout(300);
  await p.screenshot({ path: path.join(__dirname, '../../runs/story/' + n + '.png'), fullPage: true }); await b.close(); console.log('ok'); })();
