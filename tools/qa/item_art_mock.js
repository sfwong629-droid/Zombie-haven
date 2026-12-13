// tools/qa/item_art_mock.js — Planning chat, 13 Dec (the owner's review night; W296 waits on "on an item's page, is the look right?").
// Mockup only, nothing built: the long test's level 10 town, with the two trial item pictures that are already in assets/items/art/ (Crowbar, Riot Vest)
// put into ITEM_ART as the page loads. Pictures: the Inventory grid, the Crowbar's page, the Riot Vest's page, and the Crossbow's page as it is today (a 3D model).
// runs/ui_samples/itemart_<grid|crowbar|riot|today>.png, itemart_sheet.png.   Run: ZH_NOSERVER=1 node tools/qa/item_art_mock.js runs/sweep_13dec_lv/s13_d77.json
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const BAK = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'closeP, showInventory, showInvItem, ITEM_ART, ITEMS, stashAdd' });
  const save = JSON.stringify({ ...(BAK.save || BAK), sid: 'import', time: (BAK.save || BAK).time || Date.now() });
  await p.addInitScript((s) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); sessionStorage.setItem('zhPut', '1'); } } catch (e) { /* */ } }, save);
  await p.goto(Q.BASE + '/index.html?3d=1&play=1'); await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 240000 }); await p.waitForTimeout(4000);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await Q.clearCards(p); await p.waitForTimeout(1200); await Q.clearCards(p);
  const ids = await p.evaluate(() => { const id = (n) => Object.keys(ZH.ITEMS).find((k) => ZH.ITEMS[k].name === n); const c = id('Crowbar'), r = id('Riot Vest'), x = id('Crossbow'); ZH.ITEM_ART[c] = 'crowbar.webp'; ZH.ITEM_ART[r] = 'riot.webp'; ZH.stashAdd(c); ZH.stashAdd(r); return { c, r, x }; }); console.log(JSON.stringify(ids));
  const shot = async (n) => { await p.waitForTimeout(1800); await p.screenshot({ path: path.join(out, `itemart_${n}.png`), timeout: 200000 }); console.log('shot', n); };
  await p.evaluate(() => ZH.showInventory()); await shot('grid');
  for (const [n, k] of [['crowbar', ids.c], ['riot', ids.r], ['today', ids.x]]) { await p.evaluate(() => ZH.closeP()); await p.evaluate((q) => ZH.showInvItem(q), k); await shot(n); }
  const cap = { grid: 'The Inventory (unchanged)', crowbar: 'Crowbar · the trial picture', riot: 'Riot Vest · the trial picture', today: 'Crossbow · as every item is today' };
  fs.writeFileSync(path.join(out, 'ia.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:repeat(4,390px);gap:22px;padding:22px">${Object.keys(cap).map((k) => `<div><div style="font-size:17px;margin:0 0 8px">${cap[k]}</div><img src="itemart_${k}.png" width="390" style="border-radius:18px;display:block"></div>`).join('')}</div>`);
  const s = await Q.page(b, { w: 1692, h: 930 }); await s.goto(Q.BASE + '/runs/ui_samples/ia.html'); await s.waitForTimeout(900); await s.screenshot({ path: path.join(out, 'itemart_sheet.png') }); fs.unlinkSync(path.join(out, 'ia.html'));
  console.log('errs', p.errs.slice(0, 3)); await b.close(); })();
