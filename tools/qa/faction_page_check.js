// tools/qa/faction_page_check.js — 25 Dec (Sik Fai, on the picture of the shorter faction page: "Yes, build it"). On three phone sizes, for all five factions in each standing:
// what is true now stands first and open, the other two are folded and open and close on a tap; each row is a sign and at most eight words on at most two lines, inside the screen;
// the Foundry at war does not offer gear; pickles show only in a town that has the cans; the page is at most 60 words. ONE=phone runs one size.
// Pictures: runs/ui_samples/faction_page_<size>.png and _open.png.
const Q = require('./lib'), path = require('path'), out = path.join(__dirname, '../../runs/ui_samples'); let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'showFaction, fac, facStand, FAC_FX' }); await Q.newGame(p); await p.evaluate(() => { ZH.S.introOff = true; }); await p.waitForTimeout(800); await Q.clearCards(p);
    const read = () => p.evaluate(() => { const g = document.querySelector('.fcPg'), W = innerWidth; return { words: g.innerText.trim().split(/\s+/).length, box: [...g.querySelectorAll('.fcB:not(.mv)')].map((x) => ({ k: x.className, open: !!x.querySelector('.fcL').offsetHeight, rows: [...x.querySelectorAll('.fcL em')].map((e) => e.textContent) })),
      rows: [...g.querySelectorAll('.fcR')].filter((e) => e.offsetHeight).map((e) => { const q = e.getBoundingClientRect(), m = e.querySelector('em'); return { t: m.textContent, in: q.left >= 0 && q.right <= W && m.getBoundingClientRect().right <= q.right, lines: Math.round(m.offsetHeight / (parseFloat(getComputedStyle(m).fontSize) * 1.3)), sign: e.querySelector('span').offsetWidth > 10 && (e.querySelector('span').textContent + e.querySelector('span').innerHTML).length > 0 }; }) }; });
    for (const k of ['green', 'foundry', 'toll', 'quar', 'helix']) for (const [st, o] of [['friend', { att: 60 }], ['neutral', { att: 0 }], ['enemy', { att: -55 }], ['beaten', { att: 0, gone: 1 }]]) {
      await p.evaluate(([k, o]) => { Object.assign(ZH.fac(k), { met: true, ally: false, war: false, att: o.att, goneUntil: o.gone ? ZH.S.day + 9 : 0 }); ZH.showFaction(k); }, [k, o]); await p.waitForTimeout(120);
      let r = await read(); const id = `${n} ${k} ${st}`;
      ok(r.box[0].k.includes(st) && r.box[0].k.includes('now') && r.box[0].open && r.box[0].rows.length && r.box.slice(1).every((x) => !x.open && !x.k.includes('now')), `${id}: now is first and open, the rest folded: ${JSON.stringify(r.box.map((x) => [x.k, x.open]))}`);
      ok(r.words <= 60, `${id}: ${r.words} words`);
      await p.evaluate(() => document.querySelectorAll('.fcTt[role]').forEach((e) => e.click())); r = await read();
      ok(r.box.every((x) => x.open), `${id}: a tap opens the others`); ok(r.rows.every((x) => x.in && x.sign && x.lines <= 2 && x.t.split(/\s+/).length <= 9), `${id}: rows fit: ${JSON.stringify(r.rows.filter((x) => !(x.in && x.sign && x.lines <= 2 && x.t.split(/\s+/).length <= 9)))}`);
      if (k === 'foundry' && st === 'neutral') await p.screenshot({ path: path.join(out, `faction_page_${n}_open.png`) });
      await p.evaluate(() => document.querySelectorAll('.fcTt[role]').forEach((e) => e.click())); ok((await read()).box.slice(1).every((x) => !x.open), `${id}: a second tap closes them`);
      if (k === 'foundry' && st === 'neutral') await p.screenshot({ path: path.join(out, `faction_page_${n}.png`) }); }
    const s = await p.evaluate(() => { const t = (k) => { ZH.showFaction(k); return document.querySelector('.fcB.now').textContent; }, S = ZH.S, o = {}, was = S.tins; Object.assign(ZH.fac('foundry'), { att: -70, war: true, goneUntil: 0 }); o.war = t('foundry'); Object.assign(ZH.fac('green'), { att: 60, goneUntil: 0 }); S.tins = 5; o.cans = t('green'); S.tins = null; o.noCans = t('green'); ZH.fac('green').att = 30; S.tins = 5; o.warm = t('green'); S.tins = was; return o; });
    ok(!/28 scrap/.test(s.war) && /War/.test(s.war), `${n}: at war, no gear: ${s.war}`); ok(/Pickles/.test(s.cans) && !/Pickles/.test(s.noCans) && /2 jars/.test(s.warm), `${n}: pickles only with the cans: ${JSON.stringify(s)}`);
    ok(!p.errs.length, `${n}: no page errors: ${p.errs[0]}`); await p.close(); }
  await b.close(); console.log(bad ? `faction_page_check: ${bad} FAILED` : 'faction_page_check: PASS'); process.exit(bad ? 1 : 0); })();
