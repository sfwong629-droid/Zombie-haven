// tools/qa/weather_check.js — UI chat, 3D.400 (W249, idea 7, Weather; owner, 28 Nov: "Way too detailed...", then "For weather, do what you suggested": A with B).
// At three phone sizes, phone look:
//  - dry: the status strip shows the sun by day (the moon at night), no weather sign;
//  - rain falling (S.weather): the strip's sign is the rain cloud; snow: the snow cloud; back to the sun when it stops;
//  - the lock screen's date line: "Rain now" while it rains, "Rain later" when a spell is still to come today, "Snow later" in snow,
//    nothing more when the day is dry; the line stays one line inside the screen.
// Pictures: runs/ui_samples/weather_built_<size>.png (strip in rain), weather_lock_<size>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, ui, lockScreen' });
    await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 400, 'build before 3D.400');
    const sign = (wx, hour) => p.evaluate(([wx, hour]) => { const S = ZH.S; if (hour != null) S.hour = hour; S.weather = wx; ZH.ui(); const ic = document.querySelector('#stStrip .stIc'); const sv = ic && ic.querySelector('svg');
      return { wx: sv && sv.dataset.wx || '', sun: !!(sv && sv.querySelector('circle[r="5"]')), moon: !!(sv && !sv.dataset.wx && sv.querySelector('path') && !sv.querySelector('circle')), w: ic ? ic.getBoundingClientRect().width : 0 }; }, [wx, hour]);
    let s = await sign(null, 10); ok(s.sun && !s.wx, `${n}: dry by day shows the sun: ${JSON.stringify(s)}`);
    s = await sign({ kind: 'rain', h: 2 }, 10); ok(s.wx === 'rain' && s.w > 10, `${n}: rain shows the rain sign: ${JSON.stringify(s)}`);
    await p.waitForTimeout(150); await p.screenshot({ path: path.join(out, `weather_built_${n}.png`), clip: { x: 0, y: 0, width: w, height: 120 } });
    s = await sign({ kind: 'rain-heavy', h: 2 }, 11); ok(s.wx === 'rain', `${n}: heavy rain shows the rain sign: ${JSON.stringify(s)}`);
    s = await sign({ kind: 'snow', h: 2 }, 12); ok(s.wx === 'snow', `${n}: snow shows the snow sign: ${JSON.stringify(s)}`);
    s = await sign(null, 13); ok(s.sun && !s.wx, `${n}: the rain stops, the sun is back: ${JSON.stringify(s)}`);
    s = await sign(null, 22); ok(s.moon && !s.wx, `${n}: dry at night shows the moon: ${JSON.stringify(s)}`);
    const lock = (wx, fc) => p.evaluate(([wx, fc]) => { const S = ZH.S; S.hour = 8; S.weather = wx; S.fc = S.fc || {}; S.fc[S.day] = fc; ZH.lockScreen(3 * 36e5, 3, { water: 6 }, 0, 0);
      const d = document.querySelector('#lkBox .lkD'), r = d.getBoundingClientRect(), t = d.innerText.replace(/\s+/g, ' ').trim(), x = d.querySelector('.lkWx svg');
      const res = { t, wx: x && x.dataset.wx || '', one: r.height < 40, inside: r.left >= 0 && r.right <= innerWidth };
      return res; }, [wx, fc]);
    let L = await lock(null, [{ h0: 14, h1: 17, kind: 'rain' }]); ok(/· Rain later$/.test(L.t) && L.wx === 'rain' && L.one && L.inside, `${n}: lock screen, rain later: ${JSON.stringify(L)}`);
    await p.waitForTimeout(200); await p.screenshot({ path: path.join(out, `weather_lock_${n}.png`) });
    await p.evaluate(() => document.getElementById('lkBox').remove());
    L = await lock({ kind: 'rain', h: 2 }, [{ h0: 7, h1: 9, kind: 'rain' }]); ok(/· Rain now$/.test(L.t) && L.wx === 'rain', `${n}: lock screen, rain now: ${JSON.stringify(L)}`); await p.evaluate(() => document.getElementById('lkBox').remove());
    L = await lock(null, [{ h0: 15, h1: 18, kind: 'snow-heavy' }]); ok(/· Snow later$/.test(L.t) && L.wx === 'snow', `${n}: lock screen, snow later: ${JSON.stringify(L)}`); await p.evaluate(() => document.getElementById('lkBox').remove());
    L = await lock(null, [{ h0: 3, h1: 5, kind: 'rain' }]); ok(!/Rain|Snow/.test(L.t) && !L.wx, `${n}: lock screen, the spell is over: nothing: ${JSON.stringify(L)}`); await p.evaluate(() => document.getElementById('lkBox').remove());
    L = await lock(null, []); ok(/^Day \d+ · \w+$/.test(L.t), `${n}: lock screen, a dry day: only the day: ${JSON.stringify(L)}`); await p.evaluate(() => document.getElementById('lkBox').remove());
    await p.close();
  }
  await b.close(); console.log(bad ? `weather_check: ${bad} FAIL` : 'weather_check: all ok'); process.exit(bad ? 1 : 0);
})();
