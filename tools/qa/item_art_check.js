// tools/qa/item_art_check.js — Planning chat, 3D.503 (W296; owner, 13 Dec, 13:07: "the items picture is okay"):
// every one of the 22 items in ITEM_ART opens its page with its own picture, assets/items/art/<id>.webp, loaded; an item without one (Crossbow) shows its own large drawing (25 Dec; before, a still of its 3D model).
// At three phone sizes, phone look. Pictures: runs/ui_samples/itemart_<id>_<size>.png; sheet (phone size) runs/ui_samples/itemart_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const SHOW = ['pipe', 'pistol', 'jacket', 'hardhat', 'gloves', 'shoes', 'charm', 'riot'];
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'showInvItem, stashAdd, closeP, ITEM_ART' });
    await Q.newGame(p); await Q.clearCards(p); await p.waitForTimeout(600); await Q.clearCards(p);
    const ids = await p.evaluate(() => Object.keys(ZH.ITEM_ART));
    ok(ids.length === 22, `${n}: 22 items have a picture: ${ids.length}`);
    for (const k of ids.concat('crossbow')) {
      await p.evaluate((q) => { ZH.closeP(); ZH.stashAdd(q); ZH.showInvItem(q); }, k); await p.waitForTimeout(350);
      const src = await p.evaluate(async () => { const i = document.querySelector('#ib .reStage img'); if (!i) return null; if (!i.complete) await new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 3000); }); return { src: i.getAttribute('src').slice(0, 60), w: i.naturalWidth }; });
      if (k === 'crossbow') ok(!src && await p.evaluate(() => !!document.querySelector("#ib .reStage svg.zi-big")), `${n}: the Crossbow shows its own large drawing: ${JSON.stringify(src)}`);
      else ok(src && src.src === `assets/items/art/${k}.webp` && src.w === 640, `${n}: the ${k} page shows its picture: ${JSON.stringify(src)}`);
      if (SHOW.includes(k) && n === 'phone') await p.screenshot({ path: path.join(out, `itemart_${k}_${n}.png`) });
    }
    await p.close();
  }
  await b.close(); console.log(bad ? `item_art_check: ${bad} FAIL` : 'item_art_check: all ok'); process.exit(bad ? 1 : 0);
})();
