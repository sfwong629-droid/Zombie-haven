// tools/qa/farm_pics.js — 3D.542 pictures of the farm map for the owner (real build): the whole map from above (straight down, and zoomed out in the game's own view),
// the ramp + stop sign + county road, the mailbox and driveway, the farmyard (barn, burned house, silo, windmill, shed and tractor), the fields,
// and the new-game setup without the land / mode / twist pickers. Writes runs/ui_samples/farm_*.png (390x844 unless noted); farm_sheet.py makes the sheet.
const Q = require('./lib'), path = require('path'), OUT = path.join(__dirname, '../../runs/ui_samples');
(async () => { const b = await Q.launch(); const only = process.argv[2];
  const p = await Q.page(b, { expose: 'centerOn, cam' }); await Q.newGame(p); await Q.clearCards(p);
  const kill = () => p.evaluate(() => { document.querySelectorAll('#eventModal button').forEach((x) => x.click()); const e = document.getElementById('eventModal'); if (e) e.style.display = 'none'; ZH.S.z.length = 0;
    for (const el of document.querySelectorAll('div,button,span')) if (el.children.length < 4 && /^(Level \d+ · step|Dusk Radio|DUSK RADIO)/i.test(el.textContent.trim()) && el.textContent.length < 120) { const c = el.closest('[id]'); (c && c.id !== 'app' && c.id !== 'world' ? c : el).style.display = 'none'; } });
  await p.addStyleTag({ content: '.radioCard,#radioLive,#hvHead,#hvRing,#alertPop{display:none!important}' });
  await p.evaluate(() => { const S = ZH.S; S.hour = 10; S.z.length = 0; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; });
  const z0 = await p.evaluate(() => ZH.cam.z);
  const go = async (n, x, y, z) => { if (only && only !== n) return; await p.evaluate(([x, y, z]) => { ZH.cam.z = z; ZH.centerOn(x, y); }, [x, y, z]); await kill(); await p.waitForTimeout(2200); await kill(); await Q.shot(p, `${OUT}/farm_${n}.png`); };
  await go('yard', 11, 9.2, 1.7);         // the burned farmhouse ruin and the small red barn
  await go('yard2', 11, 9.8, z0);         // the same, at the game's normal zoom
  if (!only || only === 'scale') {         // a Camp, a Tent and a Cabin beside the barn and the ruin, at the normal zoom
    await p.evaluate(() => { const W = ZH.world, mk = (type, x, y, w, h) => { const b = { type, x, y, w, h, rot: 0, hp: 50, max: 50, lvl: 1, q: 10, a: 8, staff: null }; W.buildings.push(b); return b; };
      window.__sc = [mk('hq', 7, 12, 2, 2), mk('tent', 10, 12, 1, 1), mk('cabin', 12, 12, 1, 1)]; ZH.Wd.bump(W); });
    await go('scale', 11.6, 11.0, z0);
    await p.evaluate(() => { const W = ZH.world; for (const b of window.__sc) W.buildings.splice(W.buildings.indexOf(b), 1); ZH.Wd.bump(W); }); }
  await go('ramp', 20.3, 8.7, 1.8);        // the ramp's foot, the stop sign, the county road
  await go('mailbox', 22.6, 10.4, 2.0);  // the mailbox and the gravel driveway
  await go('fields', 14.5, 6.8, 1.7);
  await go('map', 20, 21, .42);           // the whole map in the game's own view, zoomed right out
  if (!only || only === 'top') {            // straight down, wide
    await p.setViewportSize({ width: 1500, height: 1400 }); await p.addStyleTag({ content: '#app{max-width:none!important}#app>:not(#world){display:none!important}#world>:not(canvas){display:none!important}#game{visibility:hidden!important}' }); await p.evaluate(() => window.dispatchEvent(new Event('resize'))); await p.waitForTimeout(1500);
    await p.evaluate(() => { ZH3D.topDown = { x: 20, y: 21, ppu: 32 }; }); await p.waitForTimeout(2500); await Q.shot(p, `${OUT}/farm_top.png`); }
  console.log(p.errs.slice(0, 3)); await b.close();
  if (!only || only === 'setup') {          // the new-game setup (Hello): the name and Start, nothing else
    const b2 = await Q.launch(), q = await Q.page(b2, { look: '' }); await q.goto(Q.BASE + '/index.html?3d=1'); await q.waitForTimeout(12000);
    const pt = await q.evaluate(() => { const x = document.getElementById('ptBox'); return x ? x.dataset.mode : ''; });
    if (pt) { await q.click(pt === 'found' ? '#ptPick' : '#ptNew'); await q.waitForTimeout(600); if (await q.$('#plSkip')) await q.click('#plSkip'); await q.waitForTimeout(1500); }
    else { await q.getByText('New game').click(); await q.waitForTimeout(1500); await q.getByText('Tap to start a new game').first().click(); await q.waitForTimeout(1500); }
    await q.waitForSelector('#hlBox, #slots .newGame', { timeout: 30000 }); await q.waitForTimeout(2500); await Q.shot(q, `${OUT}/farm_setup.png`); console.log(q.errs.slice(0, 3)); await b2.close(); }
})();
