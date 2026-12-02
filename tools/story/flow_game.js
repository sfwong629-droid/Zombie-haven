// tools/story/flow_game.js — shoots tools/story/flow_game.html?part=1..5 to runs/story/flow_game_<n>.png.  Run: ZH_NOSERVER=1 node tools/story/flow_game.js
const Q = require('../qa/lib'); const path = require('path');
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 1080, h: 1400, look: '' });
  for (let n = 1; n <= 5; n++) { await p.goto(Q.BASE + '/tools/story/flow_game.html?part=' + n); await p.waitForTimeout(300); await p.screenshot({ path: path.join(__dirname, '../../runs/story/flow_game_' + n + '.png'), fullPage: true }); }
  await b.close(); console.log('ok'); })();
