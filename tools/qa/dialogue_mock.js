// tools/qa/dialogue_mock.js — the dialogue pass (16 Dec): pictures from the real build of the new words.
//  1 survivors talking in town (the new lines), 2 the radio man's morning card, 3 Moth FM's list of broadcasts, 4 June's thread from Greenwater.
// Pictures: runs/ui_samples/dlg_1_town.png ... dlg_4_june.png. Also prints a few checks.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
(async () => { const b = await Q.launch(); const np = b.newPage.bind(b); b.newPage = (o) => np({ ...o, deviceScaleFactor: 2 });
  const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'radio, RADIO_L, rLine, showFM, bark, STORY, fac, closeP, TUT' });
  await Q.newGame(p);
  const clear = async () => { for (let k = 0; k < 10; k++) { const n = await p.evaluate(() => { ZH.S.introOff = true; const x = document.querySelector('#eventModal .evBox button, #eventModal button'); if (x) { x.click(); return 1; } return 0; }); if (!n) break; await p.waitForTimeout(400); } };
  await clear(); await p.waitForTimeout(1500); await clear();
  const w = await p.evaluate(() => { const B = window.ZH_BARKS, all = Object.values(B).flatMap((x) => x.lines || x.pairs.flat()).join('\n');
    return { gone: ['ngl', 'rizz', 'boomer', "'Nam", 'bussin', 'Upgrade done', 'more farms', 'last of the coffee'].filter((x) => all.includes(x)),
      moth: ZH.RADIO_L.morning.length, joke: ZH.RADIO_L.morning.some((x) => /Statistically|chance of teeth/.test(x)), tut: ZH.TUT.start[0] }; });
  ok(!w.gone.length, 'no caricature or menu words left in what people say (' + w.gone.join(', ') + ')');
  ok(w.moth === 24 && !w.joke, "the radio man's 24 approved mornings are in");
  ok(/^Hello, whoever's out there/.test(w.tut), "the radio's tutorial opens with the approved words");
  // 1 people talking in town
  await p.evaluate(() => { const L = ["Who finished the tea? Seriously?", "Beans again. Still good.", 'B|My knees knew it would rain before I did.', 'Measure twice, hammer once.'];
    ZH.S.z = []; const sv = ZH.S.sv.filter((q) => q.hp > 0).slice(0, 4); sv.forEach((q, i) => ZH.bark(q, 'x', {}, { line: L[i].replace(/^[BZS]\|/, ''), pri: 3, f: 9000 })); });
  await clear(); await p.waitForTimeout(500); await Q.shot(p, path.join(out, 'dlg_1_town.png'));
  // 2 the radio man in the morning
  await p.evaluate(() => { ZH.S.z = []; ZH.S.day = 3; ZH.radio('dj', ZH.RADIO_L.morning[0].replace('{day}', 3) + ' ' + ZH.RADIO_L.tip[0] + ' a jacket stops more teeth than you\'d think.', { key: 'm' }); });
  await p.waitForTimeout(6500); await Q.shot(p, path.join(out, 'dlg_2_radio.png'));
  // 3 Moth FM: a few days of broadcasts
  await p.evaluate(() => { const F = (ZH.S.fm = []); const add = (d, h, v, t) => F.push({ d, h, v, t });
    add(1, 19, 'dj', ZH.RADIO_L.dusk[1]); add(2, 8, 'dj', ZH.RADIO_L.morning[7].replace('{day}', 2)); add(2, 19, 'dj', ZH.RADIO_L.dusk[7]);
    add(3, 8, 'dj', ZH.RADIO_L.morning[4]); add(3, 12, 'dj', ZH.RADIO_L.trader[1]); add(3, 15, 'green', ZH.RADIO_L.greenGift[0]); add(3, 19, 'dj', ZH.RADIO_L.dusk[4]);
    add(4, 8, 'dj', ZH.RADIO_L.morning[9].replace('{day}', 4)); add(4, 9, 'foundry', ZH.RADIO_L.foundryJeal[1]); add(4, 12, 'dj', ZH.RADIO_L.level[0].replace('{n}', 4)); ZH.S.day = 4; ZH.showFM(); });
  await p.waitForTimeout(1500); await Q.shot(p, path.join(out, 'dlg_3_fm.png'));
  // 4 June's thread
  await p.evaluate(() => { ZH.closeP(); ZH.fac('green').att = 0; ZH.fac('green').met = true; ZH.STORY.green1.run(); }); await p.waitForTimeout(300);
  await p.waitForFunction(() => document.querySelector('.txO'), null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(600);
  const t = await p.evaluate(() => [...document.querySelectorAll('#eventModal .txB.them:not(.txTy)')].map((x) => x.innerText));
  ok(t.length && /^Hi! June/.test(t[0]), 'June writes in sentences, with capitals (' + t[0] + ')');
  await Q.shot(p, path.join(out, 'dlg_4_june.png'));
  await b.close(); console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
})();
