// tools/story/cards.js — shoots tools/story/cards.html?part=1..3 to runs/story/cards_<n>.png.  Run: ZH_NOSERVER=1 node tools/story/cards.js
const Q = require('../qa/lib'); const path = require('path');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 1080, h: 1400, look: '' });
  for (let n = 1; n <= 3; n++) { await p.goto(Q.BASE + '/tools/story/cards.html?part=' + n); await p.waitForTimeout(300); await p.screenshot({ path: path.join(__dirname, '../../runs/story/cards_' + n + '.png'), fullPage: true }); }
  await b.close(); console.log('ok'); })();
