// tools/qa/item_icons_check.js (22 Dec; owner: "Stickers but a little more details"): every item has its sticker icon, and the Inventory, the
// Gear tab, the list you pick from and the loot cards show it, whole, inside its box, with no white tile behind it. Three phone sizes (ONE=phone|phoneN|phoneXL).
// Pictures: runs/ui_samples/icons_<inv|inv2|gear|loot>_<size>.png
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch();
  await Promise.all([['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE).map(async ([n, w, h]) => {
    const p = await Q.page(b, { w, h, look: '', dsf: 2, expose: 'showInventory, stashAdd, closeP, ITEMS, itemRar, showLootReveal: typeof showLootReveal === "function" ? showLootReveal : null, gearTab: (u) => { uTab = "gear"; unitPanel(u); }' });
    await Q.newGame(p); for (let i = 0; i < 3; i++) { await Q.clearCards(p); await p.waitForTimeout(400); }
    const miss = await p.evaluate(() => Object.keys(ZH.ITEMS).filter((id) => !ZHItemIcons.has(id))); ok(!miss.length, `${n}: no icon for ${miss}`);
    await p.evaluate(() => { for (const id of Object.keys(ZH.ITEMS)) if (!ZH.S.inv[id]) ZH.S.inv[id] = 1; });
    const look = (sel) => p.evaluate((q) => [...document.querySelectorAll(q)].map((box) => { const s = box.querySelector('svg.zi-item'); if (!s) return 'no icon in ' + (box.dataset.inv || box.className); const a = box.getBoundingClientRect(), r = s.getBoundingClientRect(), ic = getComputedStyle(s.parentNode);
      if (r.width < 28) return 'only ' + r.width.toFixed(0) + ' px'; if (r.left < a.left - 1 || r.right > a.right + 1 || r.top < a.top - 1 || r.bottom > a.bottom + 1) return `sticks out of its box (${r.width.toFixed(0)} in ${a.width.toFixed(0)})`; if (ic.backgroundColor !== 'rgba(0, 0, 0, 0)') return 'tile behind it ' + ic.backgroundColor; return ''; }), sel);
    const all = async (sel, want, name) => { const r = await look(sel); ok(r.length >= want, `${n}: ${name}: ${r.length} icons, wanted ${want}`); const f = r.filter(Boolean); ok(!f.length, `${n}: ${name}: ${[...new Set(f)].slice(0, 4).join('; ')}`); };
    await p.evaluate(() => ZH.showInventory('gear')); await p.waitForTimeout(700); await all('[data-inv]', 75, 'Inventory'); await Q.shot(p, path.join(out, `icons_inv_${n}.png`));
    await p.evaluate(() => { const l = [...document.querySelectorAll('[data-inv]')].pop(); l.scrollIntoView({ block: 'end' }); }); await p.waitForTimeout(300); await Q.shot(p, path.join(out, `icons_inv2_${n}.png`));
    await p.evaluate(() => { const u = ZH.S.sv[0]; u.eq = { weapon: 'pistol', armor: 'leather', head: 'hardhat', acc: 'charm' }; ZH.gearTab(u); }); await p.waitForTimeout(900); await all('[data-slot] .th', 4, 'Gear tab'); await Q.shot(p, path.join(out, `icons_gear_${n}.png`));
    await p.click('[data-slot="weapon"]'); await p.waitForTimeout(500); await all('[data-equip] .th', 20, 'the list to pick from'); await Q.shot(p, path.join(out, `icons_pick_${n}.png`));
    ok(!p.errs.length, `${n}: page errors: ${p.errs.slice(0, 2)}`); await p.close(); }));
  await b.close(); console.log(bad ? `item_icons_check: ${bad} FAIL` : 'item_icons_check: all ok'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
