// tools/qa/build_ring_check.js — 17 Dec (owner: "for the hint, i click on build and the button area is still blinking. The thing i should be
// building should be blinking instead"). Phone look, a new town, Show me pointing at the current goal's building (the Rain Barrel in a new town; the Garden Plot in the owner's picture), the last Build category left on Defence:
//  - before Build opens the ring is on the Build button;
//  - tapping Build (no game tick after: the game is paused in menus) opens the category that holds the Garden Plot and moves the ring onto its tile;
//  - another category chosen by hand: the ring goes to the chip that holds it; closing Build puts the ring back on the button.
// Pictures: runs/ui_samples/build_ring_<before|open>_<size>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const on = (p, sel) => p.evaluate((sel) => { const r = document.getElementById('hvRing'), t = document.querySelector(sel); if (!r || !t) return { r: !!r, t: !!t };
  const a = r.getBoundingClientRect(), c = t.getBoundingClientRect(); return { dx: Math.round(a.left + a.width / 2 - (c.left + c.width / 2)), dy: Math.round(a.top + a.height / 2 - (c.top + c.height / 2)), vis: c.top >= 0 && c.bottom <= innerHeight }; }, sel);
const near = (x) => x && Math.abs(x.dx) <= 2 && Math.abs(x.dy) <= 2;
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'ui, closeP, showBuildPhone, hvRing, hvFlush, hvShowMe, tutTick' });
    const tips = async () => { for (let k = 0; k < 4; k++) { await p.evaluate(() => { const g = [...document.querySelectorAll('#eventModal button')].find((x) => /got it/i.test(x.textContent)); if (g) g.click(); }); await Q.clearCards(p); await p.waitForTimeout(250); } };
    await Q.newGame(p); await p.waitForTimeout(500); await p.evaluate(() => ZH.hvFlush()); await Q.clearCards(p);
    const k = await p.evaluate(() => { ZH.S.introOff = false; ZH.S.hvOff = 0; ZH.tutTick(); ZH.hvFlush(); ZH.showBuildPhone('defend'); ZH.closeP(); ZH.hvShowMe(); return ZH.S.hvShow && ZH.S.hvShow[1]; }); await p.waitForTimeout(300); await tips(); await p.evaluate(() => ZH.hvRing()); await p.waitForTimeout(200);
    ok(k && k !== 'post' && !String(k).startsWith('wall:'), `${n}: Show me points inside Build at a building: ${k}`);
    let r = await on(p, '#mBuild .dkI'); ok(near(r), `${n}: before, the ring is on Build: ${JSON.stringify(r)}`);
    await p.screenshot({ path: path.join(out, `build_ring_before_${n}.png`) });
    await tips(); await p.evaluate(() => ZH.hvRing()); await p.click('#mBuild', { force: true }); await p.waitForTimeout(900);
    const chip = await p.evaluate(() => (document.querySelector('#bChips .on') || {}).dataset?.chip);
    r = await on(p, `#bMain [data-b="${k}"]`); ok(near(r) && r.vis && chip !== 'defend', `${n}: Build opens with the ring on ${k} (chip ${chip}): ${JSON.stringify(r)}`);
    await p.screenshot({ path: path.join(out, `build_ring_open_${n}.png`) });
    await p.evaluate(() => document.querySelector('#bChips [data-chip="power"]').click()); await p.waitForTimeout(300);
    const f = chip;
    r = await on(p, `#bChips [data-chip="${f}"]`); ok(near(r), `${n}: on Power, the ring is on the ${f} chip: ${JSON.stringify(r)}`);
    await p.evaluate(() => ZH.closeP()); await p.waitForTimeout(200);
    r = await on(p, '#mBuild .dkI'); ok(near(r), `${n}: Build closed, the ring is back on Build: ${JSON.stringify(r)}`);
    await p.close();
  }
  await b.close(); console.log(bad ? `build_ring_check: ${bad} FAIL` : 'build_ring_check: all OK'); process.exit(bad ? 1 : 0);
})();
