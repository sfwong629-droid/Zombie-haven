// tools/qa/immersion_mock.js — Planning chat, 28 Nov (owner: "think of a way to immerse the player from the start of the game and give it a
// tutorial that help ... utilized the UI to put the player as if he is part of the zombie apocalypse ... Mock up and plan before pushing").
// Mockup only: nothing here is in the game. Eight screens drawn over the real game (390x844), in play order:
// 1 the phone a year ago; 2 one year later (Lena's text, swipe up to run); 3 Hello (name the Haven); 4 the first text and one app on the dock;
// 5 the group chat that teaches; 6 an app installing; 7 Moth's first call at dusk; 8 the first morning, setup complete.
// Pictures: runs/ui_samples/immersion_<1..8>.png. Needs the local server on 8765.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const CSS = `#nfBox,#lpIsl{display:none!important}
.im{font-family:Manrope,system-ui,sans-serif;color:#fff;box-sizing:border-box}.im *{box-sizing:border-box}
.imFull{position:fixed;inset:0;z-index:9990;overflow:hidden}
.imSt{position:absolute;top:0;left:0;right:0;height:24px;display:flex;justify-content:space-between;align-items:center;padding:0 16px;font-size:12px;font-weight:700}
.imBat{display:inline-block;width:24px;height:11px;border:1.5px solid currentColor;border-radius:4px;position:relative;vertical-align:-1px;margin-left:6px}.imBat i{position:absolute;left:1px;top:1px;bottom:1px;border-radius:2px;background:currentColor}
.imD{position:absolute;top:34px;left:0;right:0;text-align:center;font-size:17px;font-weight:700;opacity:.92}
.imT{position:absolute;top:50px;left:0;right:0;text-align:center;font-size:96px;font-weight:800;letter-spacing:-2px;line-height:1.05}
.imN{display:flex;gap:11px;align-items:center;border-radius:22px;padding:12px 13px;background:rgba(38,34,30,.62);-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px);margin:0 10px 8px}
.imN .i{flex:0 0 40px;height:40px;border-radius:10px;display:grid;place-items:center;font-size:21px;font-weight:800}
.imN .t{flex:1;min-width:0}.imN .a{display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;letter-spacing:.6px;opacity:.62;text-transform:uppercase}.imN b{display:block;font-size:15px;font-weight:800;line-height:1.25}.imN s{display:block;text-decoration:none;font-size:14px;font-weight:600;opacity:.9;line-height:1.25}
.imSw{position:absolute;left:0;right:0;bottom:26px;text-align:center;font-size:14px;font-weight:700}.imSw:after{content:'';display:block;width:134px;height:5px;border-radius:3px;background:#fff;margin:9px auto 0}
.imFace{display:inline-grid;place-items:center;border-radius:50%;font-weight:800;color:#fff;flex:0 0 auto}
.imBtn{display:block;width:100%;border:0;border-radius:16px;padding:15px;font:800 17px Manrope,sans-serif;background:#c8f04a;color:#1c2408;text-align:center}
.imRing{position:fixed;z-index:9995;border-radius:20px;border:3px solid #c8f04a;box-shadow:0 0 0 6px rgba(200,240,74,.3),0 0 0 2000px rgba(8,10,6,.55);pointer-events:none}
.imDim{position:fixed;inset:0;z-index:9989;background:rgba(8,10,6,.52)}
.imBub{max-width:76%;padding:9px 14px;border-radius:19px;font-size:15px;font-weight:700;line-height:1.3;margin:0 0 6px;background:rgba(50,52,60,.92);width:fit-content}
.imBub.me{background:#2f7cf6;margin-left:auto}.imWho{font-size:11.5px;font-weight:800;margin:8px 0 3px 40px;opacity:.8}
.imRow{display:flex;gap:8px;align-items:flex-end}.imSys{text-align:center;font-size:12.5px;font-weight:700;opacity:.7;margin:10px 0}
.imChip{display:inline-block;border-radius:18px;padding:10px 18px;font-size:15px;font-weight:800;background:rgba(255,255,255,.14);margin-right:8px}.imChip.go{background:#c8f04a;color:#1c2408}
.imCard{position:fixed;left:14px;right:14px;z-index:9993;border-radius:28px;padding:20px 18px 16px;background:rgba(28,28,32,.84);-webkit-backdrop-filter:blur(26px);backdrop-filter:blur(26px);box-shadow:0 12px 40px rgba(0,0,0,.45)}
.imCk{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:700;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.09)}.imCk i{font-style:normal;width:24px;height:24px;border-radius:50%;background:#c8f04a;color:#1c2408;display:grid;place-items:center;font-size:14px;font-weight:900}`;
const face = (n, c, z = 32) => `<span class="imFace" style="width:${z}px;height:${z}px;background:${c};font-size:${Math.round(z * .44)}px">${n[0]}</span>`;
const P = { Lena: '#d9483b', Marcus: '#3b78d9', Amy: '#9a5bd6', Ben: '#4a9d4f' };
const st = (l, r, pct, col) => `<div class="imSt" style="color:${col || '#fff'}"><span>${l}</span><span>${r}<span class="imBat"><i style="width:${Math.round(18 * pct)}px"></i></span></span></div>`;
const nf = (ic, bg, app, when, b, s) => `<div class="imN"><span class="i" style="background:${bg}">${ic}</span><span class="t"><span class="a"><span>${app}</span><span>${when}</span></span><b>${b}</b>${s ? `<s>${s}</s>` : ''}</span></div>`;
const crack = `<svg viewBox="0 0 390 844" style="position:absolute;inset:0;width:100%;height:100%;opacity:.5" fill="none" stroke="#fff" stroke-width="1.1"><path d="M318 0l-22 96 34 58-58 92 22 70M296 96l-70 44-40-12M330 154l60 22M272 246l-96 30-44 78M272 246l40 120 78 30M176 276l-88-40-88 12" stroke-opacity=".85"/><path d="M226 140l-20 60M132 354l-60 18M312 366l-30 88" stroke-opacity=".5"/></svg>`;

(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'closeP' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.waitForTimeout(4500); await p.addStyleTag({ content: CSS });
  const put = (h) => p.evaluate((x) => document.body.insertAdjacentHTML('beforeend', x), h);
  const wipe = () => p.evaluate(() => { document.querySelectorAll('.im,.imRing,.imDim').forEach((e) => e.remove()); document.querySelectorAll('.lm').forEach((e) => { e.style.cssText = ''; }); const s = document.getElementById('imTmp'); if (s) s.remove(); });
  const shot = async (k) => { await p.waitForTimeout(350); await p.screenshot({ path: path.join(out, `immersion_${k}.png`) }); await wipe(); };

  // 1. The phone, a year ago: an ordinary lock screen that fills with the end of the world. Tapping a notification plays its clip (V1, V8).
  await put(`<div class="im imFull" style="background:linear-gradient(180deg,#27406b 0%,#8a5a78 48%,#e59a62 100%)">${st('Valley Mobile · LTE', '87%', .87)}
    <div class="imD">Friday, 14 October</div><div class="imT">18:42</div>
    <div style="position:absolute;left:0;right:0;top:236px">
    ${nf('🥫', '#e8b23a', 'Forever Fresh', 'now', 'FREE FOR A YEAR!', 'Tap to watch')}
    ${nf('6', '#c0392b', 'Channel 6', '3 min ago', 'Breaking: stay indoors', 'Tap to watch')}
    ${nf('!', '#7d1f1f', 'Emergency alert', '9 min ago', 'Do not bring your dead to hospital')}
    ${nf('M', '#5d6b7a', 'Mum', '21 min ago', 'Missed call (4)')}
    </div><div class="imSw">Swipe up</div></div>`); await shot(1);

  // 2. One year later: same phone, cracked, almost flat, no network. Lena's text is the first thing the player acts on.
  await put(`<div class="im imFull" style="background:rgba(14,10,8,.74);-webkit-backdrop-filter:blur(13px) saturate(.6);backdrop-filter:blur(13px) saturate(.6)">${st('No service', '4%', .08, '#ff6b5e')}
    <div class="imD">One year later</div><div class="imT">23:17</div>${crack}
    <div style="position:absolute;left:0;right:0;bottom:92px">
    ${nf('M', '#5d6b7a', 'Mum', '1 year ago', 'Missed call (4)')}
    ${nf('L', P.Lena, 'Lena', 'now', 'THEY’RE THROUGH THE WIRE', 'run. now.')}
    </div><div class="imSw">Swipe up to run</div></div>`); await shot(2);

  // 3. Hello: the phone sets itself up on the farm. The only typing in the tutorial: the town's name.
  await put(`<div class="im imFull" style="background:rgba(12,14,10,.6);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)">${st('📻 FM · 1 station', '12%', .14)}
    <div style="position:absolute;left:0;right:0;top:150px;text-align:center"><div style="font-size:54px;font-weight:800;letter-spacing:-1px">Hello.</div>
    <div style="font-size:16px;font-weight:700;opacity:.8;margin-top:6px">Day 1 · the old farm</div></div>
    <div style="position:absolute;left:22px;right:22px;top:330px">
      <div style="font-size:12px;font-weight:800;letter-spacing:.7px;opacity:.6;margin:0 0 7px 6px">NAME THIS PLACE</div>
      <div style="border-radius:16px;background:rgba(255,255,255,.13);padding:16px 18px;font-size:20px;font-weight:800">Haven<span style="opacity:.6;font-weight:400">|</span></div>
      <div style="display:flex;gap:10px;margin:22px 0 0;justify-content:center">${Object.keys(P).map((n) => `<span style="text-align:center;font-size:12px;font-weight:700">${face(n, P[n], 52)}<br><span style="display:block;margin-top:5px">${n}</span></span>`).join('<span style="width:8px"></span>')}</div>
    </div>
    <div style="position:absolute;left:22px;right:22px;bottom:54px"><span class="imBtn">Start</span></div></div>`); await shot(3);

  // 4. The first minute of play: one app on the dock, one text, one glowing thing to tap.
  await p.evaluate(() => { ['mExp', 'mSurv', 'mTown', 'mGuide'].forEach((id) => { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; });
    const m = document.querySelector('.mission,#missionCard,[class*=mis]'); });
  const r = await p.evaluate(() => { const q = document.getElementById('mBuild').querySelector('.dkI').getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height }; });
  await put(`<div class="im" style="position:fixed;left:0;right:0;top:34px;z-index:9996">${nf('B', P.Ben, 'Ben', 'now', 'water first', 'build a rain barrel 👇')}</div>
    <div class="imRing" style="left:${r.x - 7}px;top:${r.y - 7}px;width:${r.w + 14}px;height:${r.h + 14}px"></div>`);
  await shot(4);
  await p.evaluate(() => ['mExp', 'mSurv', 'mTown', 'mGuide', 'mBuild'].forEach((id) => { const e = document.getElementById(id); if (e) e.style.cssText = ''; }));

  // 5. The group chat: the four teach by texting. One line each, a tick when a step is done, a lime "Show me".
  const who = (n, lines) => `<div class="imWho" style="color:${P[n]}">${n}</div><div class="imRow">${face(n, P[n])}<div style="flex:1">${lines.map((l) => `<div class="imBub">${l}</div>`).join('')}</div></div>`;
  await put(`<div class="im" style="position:fixed;left:8px;right:8px;top:118px;bottom:8px;z-index:9992;border-radius:34px;background:rgba(26,28,24,.8);-webkit-backdrop-filter:blur(26px);backdrop-filter:blur(26px);border:1px solid rgba(255,255,255,.14);padding:16px 14px;display:flex;flex-direction:column">
    <div style="display:flex;align-items:center;gap:10px;padding:0 4px 10px;border-bottom:1px solid rgba(255,255,255,.1)"><span style="display:flex">${Object.keys(P).map((n, i) => `<span style="margin-left:${i ? -9 : 0}px">${face(n, P[n], 30)}</span>`).join('')}</span><span><b style="font-size:19px;font-weight:800;display:block">The Haven</b><span style="font-size:12px;font-weight:700;opacity:.6">4 people · you</span></span></div>
    <div style="flex:1;overflow:hidden;padding-top:4px">
    ${who('Ben', ['water first', 'rain barrel. i’ll dig'])}
    <div class="imBub me">On it.</div>
    <div class="imSys">✓ Rain Barrel built · +5 🪵</div>
    ${who('Amy', ['wrecks = scrap', 'tap one, i’ll strip it'])}
    <div class="imSys">✓ Scrap gathered · +1 🔧 Crowbar</div>
    ${who('Marcus', ['fence before dark', 'north side is wide open'])}
    ${who('Lena', ['i’ll take the gate. give me a bat 🏏'])}
    </div>
    <div style="padding:10px 2px 2px"><span class="imChip go">Show me</span><span class="imChip">Later</span></div></div>`); await shot(5);

  // 6. Apps arrive as the town can use them: People installs when someone needs a job. The rest of the dock is still empty.
  await p.evaluate(() => { ['mExp', 'mTown', 'mGuide'].forEach((id) => { const e = document.getElementById(id); if (e) e.style.visibility = 'hidden'; });
    const s = document.getElementById('mSurv'); const t = s.querySelector('.apT'); t.style.filter = 'grayscale(1) brightness(.4)'; t.style.position = 'relative';
    t.insertAdjacentHTML('beforeend', '<svg class="im" viewBox="0 0 50 50" style="position:absolute;inset:0;width:100%;height:100%"><circle cx="25" cy="25" r="15" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="3.5"/><path d="M25 10a15 15 0 1 1-14.3 10.4" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></svg>'); });
  await put(`<div class="im" style="position:fixed;left:0;right:0;top:34px;z-index:9994">${nf('L', P.Lena, 'Lena', 'now', 'i need a job', 'People is installing…')}</div>`); await shot(6);
  await p.evaluate(() => { ['mExp', 'mTown', 'mGuide'].forEach((id) => { const e = document.getElementById(id); if (e) e.style.cssText = ''; }); const t = document.querySelector('#mSurv .apT'); t.style.cssText = t.style.cssText.replace(/filter:[^;]+;?/, ''); });

  // 7. Dusk: the first voice from outside. Moth's first broadcast comes as a call on the one station the phone can hear.
  await put(`<div class="im imFull" style="background:linear-gradient(180deg,rgba(38,22,44,.82),rgba(92,44,30,.8));-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)">${st('📻 FM · 1 station', '31%', .31)}
    <div style="position:absolute;left:0;right:0;top:190px;text-align:center"><div style="font-size:12px;font-weight:800;letter-spacing:1.2px;opacity:.7">INCOMING · 98.6 FM</div>
    <div style="width:104px;height:104px;border-radius:50%;margin:16px auto 14px;background:#f0a23a;display:grid;place-items:center;font-size:48px;box-shadow:0 0 0 12px rgba(240,162,58,.22),0 0 0 26px rgba(240,162,58,.1)">📻</div>
    <div style="font-size:32px;font-weight:800">Unknown voice</div><div style="font-size:15px;font-weight:700;opacity:.7;margin-top:2px">Day 1 · 19:40</div></div>
    <div style="position:absolute;left:36px;right:36px;bottom:120px;display:flex;justify-content:space-between;text-align:center;font-size:13px;font-weight:800">
      <span><span style="display:grid;place-items:center;width:70px;height:70px;border-radius:50%;background:#e35b4f;font-size:28px;margin-bottom:8px">✕</span>Ignore</span>
      <span><span style="display:grid;place-items:center;width:70px;height:70px;border-radius:50%;background:#c8f04a;color:#1c2408;font-size:28px;margin-bottom:8px">📞</span>Listen</span></div></div>`); await shot(7);

  // 8. 06:00, the first morning: the tutorial ends the way a phone finishes setting up, and the map arrives.
  await put(`<div class="imDim"></div><div class="im imCard" style="top:196px"><div style="text-align:center"><div style="font-size:12px;font-weight:800;letter-spacing:1px;opacity:.6">DAY 2 · 06:00</div>
    <div style="font-size:30px;font-weight:800;margin:4px 0 12px">You made it.</div></div>
    <div class="imCk"><i>✓</i>Water</div><div class="imCk"><i>✓</i>A fence</div><div class="imCk"><i>✓</i>Everyone has a job</div><div class="imCk" style="border:0"><i>✓</i>The first night · 6 put down</div>
    <div style="display:flex;align-items:center;gap:12px;margin:14px 0 16px;padding:12px;border-radius:16px;background:rgba(255,255,255,.08)"><span style="width:44px;height:44px;border-radius:11px;background:linear-gradient(180deg,#5b8fe8,#3a62b8);display:grid;place-items:center;font-size:22px">🗺</span><span><b style="display:block;font-size:16px;font-weight:800">New app · Explore</b><span style="font-size:13.5px;font-weight:600;opacity:.75">Amy found a road map</span></span></div>
    <span class="imBtn">Open the map</span></div>`); await shot(8);
  await b.close(); console.log('ok');
})();
