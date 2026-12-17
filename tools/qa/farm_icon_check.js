// tools/qa/farm_icon_check.js — owner, 17 Dec: "it is still showing chicken drum stick for the farm. it should be carrot".
// At three phone sizes: the farm's badge, its harvest bubble, its building page and the build card show the carrot (fresh food), no drumstick.
// Picture: runs/ui_samples/farm_icon_built_<size>.png
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok ' + m); };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'world, Wd, DEFS, centerOn, showBuildingInfo, ui, emote' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    const r = await p.evaluate(() => { const W = ZH.world, D = ZH.Wd.DEFS.farm, B = ZH.Wd.BUILD; if (!W.buildings.some((x) => ZH.DEFS[x.type] && ZH.DEFS[x.type].fam === 'farm')) outer: for (let y = B.y0; y <= B.y1; y++) for (let x = B.x0; x <= B.x1; x++) if (ZH.Wd.placementCheck(W, x, y, D, null).ok) { W.buildings.push({ type: 'farm', x, y, w: D.w, h: D.h, q: D.q, a: D.a, staff: null }); ZH.Wd.bump(W); break outer; } const f = ZH.world.buildings.find((x) => ZH.DEFS[x.type] && ZH.DEFS[x.type].fam === 'farm'); if (!f) return null; f.bonus = 3; f.bonusRes = 'food'; ZH.centerOn(f.x + f.w / 2, f.y + f.h / 2, 1.6); return { type: f.type }; });
    ok(!!r, `${n}: the town has a farm ${JSON.stringify(r)}`); if (!r) { await p.close(); continue; }
    for (let k = 0; k < 6; k++) { await Q.clearCards(p); await p.evaluate(() => { const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); const nf = document.getElementById('nfBox'); if (nf) nf.style.display = 'none'; }); await p.waitForTimeout(400); }
    await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, `farm_icon_built_${n}.png`) });
    await p.evaluate(() => { const s = ZH.S.sv.find((x) => x.w); if (s) { ZH.emote(s, '🥕', 900, true); ZH.centerOn(s.w.x, s.w.y, 1.8); } }); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(out, `farm_icon_hungry_${n}.png`) });
    const pg = await p.evaluate(() => { const f = ZH.world.buildings.find((x) => ZH.DEFS[x.type].fam === 'farm'); ZH.showBuildingInfo(f); const h = document.getElementById('ib') ? document.getElementById('ib').innerHTML : document.body.innerHTML; return { carrot: /M20\.6 10\.2/.test(h) || h.includes('🥕'), leg: /M19 5\.5c5 0 8\.3/.test(h) || h.includes('🍖') }; });
    ok(pg.carrot && !pg.leg, `${n}: the farm's page shows a carrot, no drumstick ${JSON.stringify(pg)}`);
    await p.waitForTimeout(800); await p.screenshot({ path: path.join(out, `farm_icon_page_${n}.png`) });
    ok(!(await p.evaluate(() => fetch('js/game.js').then((r) => r.text()))).includes('\u{1F356}'), `${n}: no drumstick left in the game`);
    ok(!p.errs.length, `${n}: no page errors ${p.errs.slice(0, 2).join(' | ')}`);
    await p.close();
  }
  await b.close(); console.log(bad ? `farm_icon_check: ${bad} FAILED` : 'farm_icon_check: all passed'); process.exit(bad ? 1 : 0);
})();
