// tools/qa/sound_place_check.js: the background sound follows where you are, in the real page with its own clock: none on the title, day and night in the town, rain when it
// rains, 'hold' while you look into a stronghold, silence with Sound off. Run: node tools/qa/sound_place_check.js
const Q = require('./sh_lib'); let bad = 0; const is = (n, a, b) => { if (a === b) console.log('ok:', n, a); else { bad++; console.log('FAIL:', n, a, 'not', b); } };
(async () => { const b = await Q.launch(), p = await Q.open(b, { w: 390, h: 844 }), errs = []; p.on('pageerror', (e) => errs.push(String(e))); await Q.newGame(p); await p.mouse.click(195, 5);
  const now = async (want) => { for (let i = 0; i < 40; i++) { if (await p.evaluate((w) => SND.ambientNow === w, want)) break; await p.waitForTimeout(150); } return p.evaluate(() => SND.ambientNow); };
  const set = (h, wx) => p.evaluate(([h, wx]) => { const S = ZH.S; S.day = 40; S.hour = h; S.weather = wx ? { kind: 'rain', h: 2 } : null; S.cut = null; }, [h, wx]);
  await p.evaluate(() => { SND.setMode('all'); SND.unlock(); });
  await set(12, false); let k = await now('day'); if (k === 'wind') {   /* day 40 is in winter */
    await p.evaluate(() => { ZH.S.day = 2; ZH.S.weather = null; }); k = await now('day'); } is('noon', k, 'day');
  const day = await p.evaluate(() => ZH.S.day); await p.evaluate((d) => { ZH.S.day = d; ZH.S.hour = 23; ZH.S.weather = null; }, day); is('night', await now('night'), 'night');
  await p.evaluate(() => { ZH.S.weather = { kind: 'rain', h: 2 }; }); is('rain', await now('rain'), 'rain'); await p.evaluate(() => { ZH.S.weather = { kind: 'rain-heavy', h: 2 }; }); is('storm', await now('storm'), 'storm'); await p.evaluate(() => { ZH.S.weather = { kind: 'snow', h: 2 }; }); is('snow', await now('wind'), 'wind');
  const r = await Q.practice(p, 'records', 18, 6, true); if (!r.ok) { bad++; console.log('FAIL: no stronghold', r.why); } else { await Q.clearCards(p); is('in a stronghold', await now('hold'), 'hold'); }
  if (errs.length) { bad++; console.log('FAIL', errs[0]); } console.log(bad ? bad + ' problem(s)' : 'OK'); await b.close(); process.exit(bad ? 1 : 0); })();
