// tools/qa/foundry_price_check.js — Story build chat, overnight run of 8 Dec (story build list, the factions, W291): the Foundry's prices.
// At three phone sizes, phone look: nothing to buy before the Foundry is met; once met, its card on the Explore map sells a piece of Foundry gear for scrap,
// one piece every three days; the price follows the standing (friend 10, neutral 16, enemy 28); at war or beaten there is no sale; the faction's page says the prices.
// Picture: runs/ui_samples/foundry_price_built.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'ui, buySteel, steelOk, steelPrice, steelWait, fac, facStand, showExplore, showFaction, STEEL_PRICE' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(2000); await p.evaluate(() => { const nf = document.getElementById('nfBox'); if (nf) nf.style.display = 'none'; ZH.S.mat = 40; ZH.ui(); });
    const stashN = () => p.evaluate(() => JSON.stringify(ZH.S.stash || ZH.S.inv || []).length);
    let r = await p.evaluate(() => { ZH.showExplore(); return { ok: ZH.steelOk(), buy: ZH.buySteel(), row: !!document.getElementById('stBuy') }; });
    ok(!r.ok && !r.buy && !r.row, `${n}: before the Foundry is met there is nothing to buy: ${JSON.stringify(r)}`);
    const s0 = await stashN();
    await p.evaluate(() => { const F = ZH.fac('foundry'); F.met = true; F.att = 0; F.ren = 999; ZH.showExplore(); document.querySelector('[data-vm="raid_foundry"]').click(); }); await p.waitForTimeout(500);
    r = await p.evaluate(() => { const x = document.getElementById('stBuy'); if (!x) return null; x.scrollIntoView({ block: 'center' }); const q = x.getBoundingClientRect(), R = x.parentNode.getBoundingClientRect(); return { t: x.innerText, row: x.parentNode.innerText.replace(/\s+/g, ' '), l: q.left, r: q.right, rl: R.left, rr: R.right, W: innerWidth, dis: x.disabled }; });
    ok(r && /^16 scrap/.test(r.t) && /Foundry gear/.test(r.row) && !r.dis && r.rl >= 0 && r.l >= r.rl && r.r <= r.rr && r.r <= r.W, `${n}: neutral, the Foundry's row sells a piece for 16 scrap: ${JSON.stringify(r)}`);
    await p.waitForTimeout(200); if (n === 'phone') await p.screenshot({ path: path.join(out, 'foundry_price_built.png') }); if (n === 'phoneN') await p.screenshot({ path: path.join(out, 'foundry_price_built_small.png') });
    await p.click('#stBuy'); await p.waitForTimeout(500);
    r = await p.evaluate(() => { const x = document.getElementById('stBuy'), S = ZH.S; return { t: x && x.innerText, dis: x && x.disabled, mat: S.mat, wait: ZH.steelWait(), att: ZH.fac('foundry').att, again: ZH.buySteel() }; }); const s1 = await stashN();
    ok(r.mat === 24 && r.wait === 3 && r.dis && /In 3 days/.test(r.t) && r.att === 2 && !r.again && s1 > s0, `${n}: one piece bought for 16 scrap, in the stash; the next in three days; they warm by 2: ${JSON.stringify(r)} stash ${s0}->${s1}`);
    r = await p.evaluate(() => { const S = ZH.S, F = ZH.fac('foundry'), o = {}; S.day += 3; o.wait = ZH.steelWait(); F.att = 60; o.friend = ZH.steelPrice(); F.att = 0; F.ally = true; o.ally = ZH.steelPrice(); F.ally = false; F.att = -30; o.enemy = ZH.steelPrice(); o.enemyOk = ZH.steelOk(); F.war = true; o.war = ZH.steelOk(); F.war = false; F.goneUntil = S.day + 2; o.beaten = ZH.steelOk(); F.goneUntil = 0;
      S.mat = 27; o.short = ZH.buySteel(); S.mat = 28; o.paid = !!ZH.buySteel(); o.mat = S.mat; return o; });
    ok(r.wait === 0 && r.friend === 10 && r.ally === 10 && r.enemy === 28 && r.enemyOk && !r.war && !r.beaten && !r.short && r.paid && r.mat === 0, `${n}: friend 10, enemy 28, no sale at war or beaten, none without the scrap: ${JSON.stringify(r)}`);
    await p.evaluate(() => { ZH.S.day += 3; ZH.S.mat = 5; ZH.showExplore(); if (!document.getElementById('stBuy')) document.querySelector('[data-vm="raid_foundry"]').click();   /* the map keeps the open card, and a second tap closes it */ }); await p.waitForTimeout(400);
    r = await p.evaluate(() => { const x = document.getElementById('stBuy'); return x ? { t: x.innerText, dis: x.disabled } : null; }); ok(r && /^28 scrap/.test(r.t) && r.dis, `${n}: an enemy sees 28 scrap, greyed without the scrap: ${JSON.stringify(r)}`);
    await p.evaluate(() => ZH.showFaction('foundry')); await p.waitForTimeout(400);
    r = await p.evaluate(() => { const g = document.querySelector('.fcPg'); return g ? { t: g.textContent.replace(/\s+/g, ' '), in: [...g.querySelectorAll('.fcB')].every((x) => { const q = x.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth; }) } : null; });
    ok(r && /10 scrap/.test(r.t) && /16 scrap/.test(r.t) && /28 scrap/.test(r.t) && r.in, `${n}: the Foundry's page says the three prices: ${JSON.stringify(r).slice(0, 300)}`);
    if (n === 'phone') await p.screenshot({ path: path.join(out, 'foundry_price_page.png') });
    ok(!p.errs.length, `${n}: no page errors: ${p.errs[0]}`); await p.close();
  }
  await b.close(); console.log(bad ? `foundry_price_check: ${bad} FAILED` : 'foundry_price_check: all passed'); process.exit(bad ? 1 : 0);
})();
