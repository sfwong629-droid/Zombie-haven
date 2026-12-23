// tools/qa/pickles_check.js — Video chat, story job 1, change 5 (W291): Pickles, a thing you trade for with Greenwater.
// At three phone sizes, phone look: no Pickles row and nothing to buy before Greenwater is warm to you (25); once warm, the card shows Pickles 0 and
// Greenwater's row in Factions sells a jar for 3 parts (paid in scrap, the resource the parts icon stands for, since 3D.430), two a day; the jar is counted on the card; a town from before (no tins) has none of it.
// A raid on Greenwater that loots a building brings twelve jars; one that takes nothing brings none.
// Picture: runs/ui_samples/pickles_built_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, ui, buyPickles, pickleOk, pickleLeft, foodPop, fac, showExplore, startStronghold, shEnd' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(2500); await p.evaluate(() => { const nf = document.getElementById('nfBox'); if (nf) nf.style.display = 'none'; const S = ZH.S; S.food = 22; S.tins = 14; S.mat = 7; ZH.ui(); });
    const cardT = async () => { await p.evaluate(() => { const c = document.getElementById('foodPop'); if (c) c.remove(); ZH.foodPop(); }); await p.waitForTimeout(200); return p.evaluate(() => { const c = document.getElementById('foodPop'); const r = c.getBoundingClientRect(); return { t: c.innerText.replace(/\s+/g, ' ').trim(), l: r.left, r: r.right, W: innerWidth, icons: c.querySelectorAll('svg.zi').length }; }); };
    let c = await cardT(); ok(!/Pickles/.test(c.t) && !(await p.evaluate(() => ZH.pickleOk() || ZH.buyPickles())), `${n}: before Greenwater is warm there are no pickles: ${c.t}`);
    await p.evaluate(() => { const F = ZH.fac('green'); F.met = true; F.att = 30; });
    c = await cardT(); ok(/Pickles ?0/.test(c.t) && c.icons === 3 && c.l >= 0 && c.r <= c.W, `${n}: once Greenwater is warm the card has a Pickles row: ${JSON.stringify(c)}`);
    await p.evaluate(() => { const c = document.getElementById('foodPop'); if (c) c.remove(); ZH.showExplore(); document.querySelector('[data-vm="raid_green"]').click(); }); await p.waitForTimeout(500);
    let r = await p.evaluate(() => { const x = document.getElementById('pkBuy'); if (!x) return null; x.scrollIntoView({ block: 'center' }); const q = x.getBoundingClientRect(); return { t: x.innerText, row: x.parentNode.innerText.replace(/\s+/g, ' '), l: q.left, r: q.right, W: innerWidth, dis: x.disabled }; });
    ok(r && /A jar · 3 parts/.test(r.t) && /you have 0/.test(r.row) && !r.dis && r.l >= 0 && r.r <= r.W, `${n}: Greenwater's row sells a jar for 3 parts: ${JSON.stringify(r)}`);
    await p.waitForTimeout(200); if (n === 'phone') await p.screenshot({ path: path.join(out, 'pickles_built_fac.png') });
    await p.click('#pkBuy'); await p.waitForTimeout(400); await p.click('#pkBuy'); await p.waitForTimeout(400);
    r = await p.evaluate(() => { const x = document.getElementById('pkBuy'), S = ZH.S; return { t: x && x.innerText, dis: x && x.disabled, pk: S.pickles, parts: S.mat, left: ZH.pickleLeft() }; });
    ok(r.pk === 2 && r.parts === 1 && r.left === 0 && r.dis && /None left today/.test(r.t), `${n}: two jars a day, 3 parts each: ${JSON.stringify(r)}`);
    r = await p.evaluate(() => { const S = ZH.S; S.day++; S.mat = 2; const a = ZH.pickleLeft(), bought = ZH.buyPickles(); return { a, bought, pk: S.pickles }; }); ok(r.a === 2 && !r.bought && r.pk === 2, `${n}: next day two more, but not without the parts: ${JSON.stringify(r)}`);
    await p.evaluate(() => { const x = document.querySelector('#ib .close, #infoClose, .phBack'); if (x) x.click(); }); await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    c = await cardT(); ok(/Pickles ?2/.test(c.t), `${n}: the jars are counted on the card: ${c.t}`);
    if (n === 'phone') await p.screenshot({ path: path.join(out, 'pickles_built_card.png'), clip: { x: 0, y: 0, width: w, height: 300 } });
    r = await p.evaluate(() => { const S = ZH.S; ZH.fac('green').att = 10; return { ok: ZH.pickleOk() }; }); ok(!r.ok, `${n}: no jars once Greenwater cools`);
    r = await p.evaluate(() => { const S = ZH.S; ZH.fac('green').att = 30; delete S.tins; return { ok: ZH.pickleOk() }; }); ok(!r.ok, `${n}: a town from before has no pickles`);
    if (n === 'phone') { const raid = (mark) => p.evaluate((mark) => { const S = ZH.S; S.lvl = 8; S.food = 99; S.tins = 14; S.pickles = 0; S.shTryDay = {}; for (const q of S.sv) q.max = q.hp = 99999; const g = ZH.startStronghold('raid_green', S.sv.slice(0, 4).map((q) => q.id), { quiet: true }); if (!g.ok) return g; const H = S.sh; H.alarm = true; if (mark) H.blds.find((b) => !b.looted).looted = true; ZH.shEnd(false, true); return { pk: S.pickles }; }, mark);
      await Q.clearCards(p); r = await raid(false); ok(r.pk === 0, `a Greenwater raid that takes nothing brings no jars: ${JSON.stringify(r)}`); await Q.clearCards(p); r = await raid(true); ok(r.pk === 12, `looting Greenwater brings twelve jars: ${JSON.stringify(r)}`); }
    await p.close();
  }
  if (!process.env.ONE) { fs.writeFileSync(path.join(out, 'pk.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:flex;gap:22px;padding:22px;align-items:flex-start">${[['pickles_built_fac.png', 'From the real build: once Greenwater is warm to you, their row sells a jar, two a day'], ['pickles_built_card.png', 'After two jars: the card counts them']].map((x) => `<div><div style="font-size:18px;font-weight:700;margin:0 0 10px;width:390px;min-height:66px">${x[1]}</div><img src="${x[0]}" style="width:390px;border-radius:18px;display:block"></div>`).join('')}</div></body>`);
    const s = await Q.page(b, { w: 846, h: 960, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/pk.html'); await s.waitForTimeout(400); await s.screenshot({ path: path.join(out, 'pickles_built_sheet.png') }); fs.unlinkSync(path.join(out, 'pk.html')); }
  await b.close(); console.log(bad ? `pickles_check: ${bad} FAILED` : 'pickles_check: all passed'); process.exit(bad ? 1 : 0);
})();
