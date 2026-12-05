// tools/qa/foodsign_check.js — Video chat, story job 1, change 4 (W291; owner, 4 Dec: "maybe indicate it there also to show what the survivor are eating"; "I like a and d").
// Phone look, three sizes: at the morning rations (and after a meal at a Kitchen or Canteen) a bubble over each person shows what they ate, in the game's sticker icons:
// the fresh food goes round first, so the first people get a carrot and the rest a tin; all tins on "Eat tins"; all carrots on "No tins"; no sign in a town from before (no tins).
// Picture: runs/ui_samples/foodsign_built.png (two people after a meal, one on fresh food, one on tins).
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, ui, mealSigns, setEat' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(2500); await p.evaluate(() => { const nf = document.getElementById('nfBox'); if (nf) nf.style.display = 'none'; });
    // the morning rations: four people, each eats half a ration of food
    const morning = (set) => p.evaluate((set) => { const S = ZH.S; if (set.eat) ZH.setEat(set.eat); if ('tins' in set) { if (set.tins === null) { delete S.tins; delete S.eat; } else S.tins = set.tins; } if ('food' in set) S.food = set.food; ZH.ui();
      for (const q of S.sv) { q.emo = null; q.bark = null; q.emoT = {}; q.emoAny = -1e9; } ZH.mealSigns(); return S.sv.map((q) => (q.emo ? q.emo.t : '-')).join(''); }, set);
    const E = await p.evaluate(() => ({ c: window.ZHIcons.EMOJI['🥕'], t: window.ZHIcons.EMOJI['🥫'], img: !!(window.ZHIcons.img('fresh') && window.ZHIcons.img('tins')), n: ZH.S.sv.length })); ok(E.c === 'fresh' && E.t === 'tins' && E.img && E.n === 4, `${n}: the carrot and the tin are sticker icons: ${JSON.stringify(E)}`);
    let r = await morning({ eat: 'fresh', food: 22, tins: 14 }); ok(r === '🥕🥕🥕🥕', `${n}: Fresh first with fresh food for all: carrots: ${r}`);
    r = await morning({ food: 16, tins: 14 }); ok(/^(🥕)+(🥫)+$/u.test(r) && r.includes('🥕') && r.includes('🥫'), `${n}: fresh food for some: the first get a carrot, the rest a tin: ${r}`);
    if (n === 'phone') { await p.waitForTimeout(450); await p.screenshot({ path: path.join(out, 'foodsign_built.png') }); }
    r = await morning({ food: 14, tins: 14 }); ok(r === '🥫🥫🥫🥫', `${n}: only tins left: tins: ${r}`);
    r = await morning({ eat: 'tins', food: 22, tins: 14 }); ok(r === '🥫🥫🥫🥫', `${n}: Eat tins: tins: ${r}`);
    r = await morning({ eat: 'none' }); ok(r === '🥕🥕🥕🥕', `${n}: No tins: carrots: ${r}`);
    r = await morning({ eat: 'fresh', tins: null, food: 20 }); ok(r === '----', `${n}: a town from before shows no such sign: ${r}`);
    await p.close();
  }
  await b.close(); console.log(bad ? `foodsign_check: ${bad} FAILED` : 'foodsign_check: all passed'); process.exit(bad ? 1 : 0);
})();
