// tools/qa/lock_room_check.js: on the lock screen every number keeps 7 px of its box free on each side, "100%" on Walls too, on the
// phones 320 to 480 wide. Pictures: <folder>/lock_room_<width>.png when a folder is given:  node tools/qa/lock_room_check.js [folder]
const Q = require('./lib'), path = require('path'), out = process.argv[2]; let bad = 0;
(async () => { const b = await Q.launch();
  const p = await Q.page(b, { w: 360, h: 740, look: '', expose: 'awayCredit' }); await Q.newGame(p);
  await p.evaluate(() => { ZH.S.introOff = true; ZH.awayCredit(3 * 36e5); }); await p.waitForSelector('#lkBox .lkWg');
  for (const [w, h] of [[320, 568], [351, 740], [359, 740], [360, 740], [375, 667], [390, 844], [393, 852], [412, 915], [430, 932], [441, 932], [480, 932]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
    const r = await p.evaluate(() => [...document.querySelectorAll('#lkBox .lkWg')].map((g, i) => { const e = g.querySelector('b'), t = [...e.childNodes].filter((n) => n.nodeType === 3).pop(); if (i === 3) t.data = ' 100%';
      const R = document.createRange(); R.selectNodeContents(e); const a = R.getBoundingClientRect(), c = g.getBoundingClientRect(); return [g.querySelector('small').innerText, +(a.left - c.left).toFixed(1), +(c.right - a.right).toFixed(1)]; }));
    for (const [n, l, q] of r) if (l < 7 || q < 7) { bad++; console.log(`  FAIL ${w}: ${n} has ${l} px left and ${q} px right`); }
    console.log(w, JSON.stringify(r)); if (out) await p.screenshot({ path: path.join(out, `lock_room_${w}.png`) });
  }
  await b.close(); console.log(bad ? `lock_room_check: ${bad} FAIL` : 'lock_room_check: all passed'); process.exit(bad ? 1 : 0);
})();
