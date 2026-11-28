// tools/qa/weather_mock.js — UI chat, 28 Nov (idea 7, Weather; owner: "Do the weather too"). Mockup only, over the real game.
// The game already plans rain and snow spells each day (forecastFor, 11-town.js) and reads the forecast at 06:00; rain fills collectors 1.5×
// (heavy 2×), snow slows gardens. The plan, four parts, no app you have to keep checking:
// A the status strip's sign is the weather when it rains or snows (a cloud with rain, the word under the hour); B a forecast widget on the
// lock screen and the morning: today hour by hour; C More → Weather like the phone's own: the Haven, now, hour by hour, tomorrow, what it does;
// D danger as the phone's severe-weather alert: a boss night as "Horde warning" in a notification and on top of Weather.
// Pictures: runs/ui_samples/weather_<A..D>.png, weather_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const WS = { sun: '<circle cx="12" cy="12" r="4.2" fill="#ffd25a" stroke="#ffd25a"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12h2.4M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M5.4 18.6l1.7-1.7M16.9 7.1l1.7-1.7" stroke="#ffd25a"/>',
  cloud: '<path d="M7 18h10.5a4 4 0 0 0 .4-8 5.6 5.6 0 0 0-10.8-1A4.5 4.5 0 0 0 7 18z" fill="#fff" stroke="#fff"/>',
  rain: '<path d="M7 14.6h10.5a3.6 3.6 0 0 0 .4-7.2 5.2 5.2 0 0 0-10-.9A4 4 0 0 0 7 14.6z" fill="#fff" stroke="#fff"/><path d="M8.6 17.4l-1 2.6M12.4 17.4l-1 2.6M16.2 17.4l-1 2.6" stroke="#6cb8ff"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" fill="#fff" stroke="#fff"/>',
  warn: '<path d="M12 3.4l9.4 16.4H2.6z" fill="#fff" stroke="#fff"/><path d="M12 9.6v4.6" stroke="#d6362f" stroke-width="2.4"/><circle cx="12" cy="17" r="1.2" fill="#d6362f" stroke="none"/>' };
const ws = (k, z = 22, sw = 1.8) => `<svg viewBox="0 0 24 24" width="${z}" height="${z}" fill="none" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${WS[k]}</svg>`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'lockScreen, showMore, closeP, seasonOf, appTile' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.waitForTimeout(4500);
  const se = await p.evaluate(() => { const S = ZH.S; S.fc = S.fc || {}; S.fc[S.day] = [{ h0: 14, h1: 17, kind: 'rain' }]; S.fc[S.day + 1] = []; return ZH.seasonOf().name; });
  const HRS = [['Now', 'sun', '08'], ['10', 'sun'], ['12', 'cloud'], ['14', 'rain'], ['16', 'rain'], ['18', 'cloud'], ['20', 'moon']];
  await p.addStyleTag({ content: `#nfBox,#lpIsl{display:none!important}.wx{font-family:-apple-system,"SF Pro Text",system-ui,sans-serif;color:#fff}
    .wxW{margin:0 0 8px;border-radius:18px;background:rgba(40,48,60,.42);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);padding:10px 14px;margin:10px 14px 0}.wxW .h{font-size:12.5px;color:rgba(255,255,255,.75);display:flex;justify-content:space-between;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,.15)}
    .wxHr{display:flex;justify-content:space-between;padding-top:8px}.wxHr span{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:13px;font-weight:600;min-width:34px}.wxHr small{font-size:11.5px;color:#9fd0ff}
    .wxApp{border-radius:18px;overflow:hidden;background:linear-gradient(180deg,#4d6f93,#2f4560);padding:18px 14px 14px;text-align:center}.wxApp .loc{font-size:26px;font-weight:500}.wxApp .now{font-size:20px;margin-top:6px;display:flex;align-items:center;justify-content:center;gap:8px}.wxApp .se{font-size:14px;opacity:.75}
    .wxC{text-align:left;border-radius:14px;background:rgba(255,255,255,.12);padding:10px 12px;margin-top:10px}.wxC .h{font-size:12px;text-transform:uppercase;color:rgba(255,255,255,.65);font-weight:600;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,.14)}
    .wxC .r{display:flex;align-items:center;gap:10px;padding:8px 0;font-size:15px;border-bottom:1px solid rgba(255,255,255,.08)}.wxC .r:last-child{border:0}.wxC .r b{flex:1;font-weight:600}.wxC .r span{opacity:.8;font-size:14px}
    .wxAl{text-align:left;border-radius:14px;background:linear-gradient(180deg,#d6362f,#a8231d);padding:12px 14px;margin-top:2px}.wxAl b{display:flex;align-items:center;gap:8px;font-size:16px}.wxAl div{font-size:14px;margin-top:4px;opacity:.95}
    .wxNf{position:fixed;left:8px;right:8px;top:34px;z-index:9999;display:flex;gap:10px;border-radius:20px;padding:11px 13px;background:rgba(30,30,34,.78);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px)}.wxNf .i{width:38px;height:38px;border-radius:9px;background:linear-gradient(180deg,#e4473f,#b32a23);display:flex;align-items:center;justify-content:center;flex:none}.wxNf .t{flex:1;font-size:14.5px}.wxNf .t .a{display:flex;justify-content:space-between;font-size:12.5px;color:rgba(255,255,255,.6)}.wxNf b{display:block;font-size:15px}
    .wxZoom{position:fixed;left:10px;right:10px;top:300px;z-index:9999;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.6);border:2px solid rgba(255,255,255,.5)}.wxZoom .row{display:flex;align-items:center;background:#000;height:64px;padding:0 18px;gap:10px;font-size:24px;font-weight:600}.wxZoom .row small{font-size:15px;color:#9fd0ff;font-weight:600}.wxZoom .cap{background:rgba(0,0,0,.75);font-size:13.5px;padding:8px 14px;color:rgba(255,255,255,.8)}` });
  const hourly = `<div class="wxHr">${HRS.map(([h, k]) => `<span>${h}${ws(k, 22)}${k === 'rain' ? '<small>rain</small>' : '<small>&nbsp;</small>'}</span>`).join('')}</div>`;
  // A: the strip with the weather sign
  await p.evaluate(([r, z]) => { const st = document.getElementById('stStrip'); st.querySelector('.stIc').innerHTML = r; st.querySelector('.stTx').insertAdjacentHTML('beforeend', ' · <span style="color:#9fd0ff">Rain</span>');
    document.body.insertAdjacentHTML('beforeend', z); }, [ws('rain', 14), `<div class="wxZoom wx"><div class="row">${ws('rain', 30)} Day 1 · 14:00 <small>Rain</small><span style="margin-left:auto;font-size:14px;opacity:.6">FM ▮▮▮</span></div><div class="cap">Close up: while it rains, the sun on the left of the strip turns into rain, with the word beside the hour. Dry, it is the sun or moon as now.</div></div>`]);
  await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, 'weather_A.png') });
  await p.evaluate(() => { document.querySelectorAll('.wxZoom').forEach((e) => e.remove()); });
  // B: the lock screen with the forecast widget
  await p.evaluate((w) => { ZH.lockScreen(3 * 36e5, 3, { water: 6, food: 4 }, 1, 0); const box = document.getElementById('lkBox'); box.querySelector('.lkNs').insertAdjacentHTML('afterbegin', w.replace('margin:10px 14px 0', 'margin:0 0 8px')); }, `<div class="wxW wx"><div class="h"><span>${se} · Rain 14:00 to 17:00</span><span>Tomorrow dry</span></div>${hourly}</div>`);
  await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, 'weather_B.png') });
  await p.evaluate(() => { const b = document.getElementById('lkBox'); if (b) b.remove(); });
  // C: More → Weather
  const app = (alert) => `<div class="wx">${alert ? `<div class="wxAl"><b>${ws('warn', 20)} Horde warning · tonight</b><div>A boss night from 21:00. The horde comes with its boss. Man the walls before dark.</div></div>` : ''}
    <div class="wxApp" style="${alert ? 'margin-top:10px' : ''}"><div class="loc">The Haven</div><div class="now">${ws('sun', 28)} Dry now</div><div class="se">${se} · day 1 · rain later</div>
    <div class="wxC"><div class="h">Today · rain 14:00 to 17:00</div>${hourly}</div>
    <div class="wxC"><div class="h">Next days</div><div class="r">${ws('rain', 22)}<b>Today</b><span>Rain 14 to 17</span></div><div class="r">${ws('sun', 22)}<b>Tomorrow</b><span>Dry all day</span></div></div>
    <div class="wxC"><div class="h">What it does</div><div class="r">${ws('rain', 20)}<b>Rain</b><span>Collectors fill 1.5×</span></div><div class="r">${ws('rain', 20)}<b>Heavy rain</b><span>Collectors fill 2×</span></div><div class="r">${ws('cloud', 20)}<b>Snow (winter)</b><span>Gardens grow slower</span></div></div></div></div>`;
  await p.evaluate((h) => { ZH.closeP(); ZH.showMore(); document.getElementById('it').textContent = 'Weather'; document.getElementById('ib').innerHTML = h; }, app(false));
  await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, 'weather_C.png') });
  // D: the alert
  await p.evaluate((h) => { document.getElementById('ib').innerHTML = h; document.getElementById('ib').scrollTop = 0; }, app(true));
  await p.evaluate((n) => document.body.insertAdjacentHTML('beforeend', n), `<div class="wxNf wx"><span class="i">${ws('warn', 24)}</span><span class="t"><span class="a"><span>WEATHER · Severe alert</span><span>now</span></span><b>Horde warning tonight</b>A boss night from 21:00. Man the walls before dark.</span></div>`);
  await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, 'weather_D.png') });
  await b.close(); console.log('ok');
})();
