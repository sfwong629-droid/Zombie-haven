// tools/qa/title_mock.js — Planning chat, 28 Nov (owner: "Can we rework the starting screen to make it immerse too? Right now with the
// start game new game etc, is not good"). Mockup only, nothing in the game. Today's title and slot screens, then four ways to open as a phone:
// A the phone is off (hold to turn on, then B); B the lock screen is the title (your town behind it, swipe up to continue);
// C a phone found on the road (tap to pick it up); D a home screen where every town is an app.
// Pictures: runs/ui_samples/title_today.png, title_slots.png, title_<A..D>.png, title_sheet.png. Needs the local server on 8765.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const CSS = `#nfBox,#lpIsl{display:none!important}.tm{font-family:Manrope,system-ui,sans-serif;color:#fff;box-sizing:border-box}.tm *{box-sizing:border-box}
.tmF{position:fixed;inset:0;z-index:9990;overflow:hidden}
.tmSt{position:absolute;top:0;left:0;right:0;height:24px;display:flex;justify-content:space-between;align-items:center;padding:0 16px;font-size:12px;font-weight:700}
.tmBat{display:inline-block;width:24px;height:11px;border:1.5px solid currentColor;border-radius:4px;position:relative;vertical-align:-1px;margin-left:6px}.tmBat i{position:absolute;left:1px;top:1px;bottom:1px;border-radius:2px;background:currentColor}
.tmD{position:absolute;top:34px;left:0;right:0;text-align:center;font-size:17px;font-weight:700;opacity:.92}.tmT{position:absolute;top:50px;left:0;right:0;text-align:center;font-size:96px;font-weight:800;letter-spacing:-2px;line-height:1.05}
.tmN{display:flex;gap:11px;align-items:center;border-radius:22px;padding:12px 13px;background:rgba(38,34,30,.62);-webkit-backdrop-filter:blur(22px);backdrop-filter:blur(22px);margin:0 10px 8px}
.tmN .i{flex:0 0 40px;height:40px;border-radius:10px;display:grid;place-items:center;font-size:21px;font-weight:800}.tmN .t{flex:1;min-width:0}.tmN .a{display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;letter-spacing:.6px;opacity:.62;text-transform:uppercase}.tmN b{display:block;font-size:15px;font-weight:800;line-height:1.25}.tmN s{display:block;text-decoration:none;font-size:14px;font-weight:600;opacity:.9}
.tmSw{position:absolute;left:0;right:0;bottom:26px;text-align:center;font-size:14px;font-weight:700}.tmSw:after{content:'';display:block;width:134px;height:5px;border-radius:3px;background:#fff;margin:9px auto 0}
.tmW{width:62px;height:62px;border-radius:50%;background:rgba(40,36,30,.55);display:inline-grid;place-items:center;text-align:center;font-size:17px;font-weight:800;line-height:1.05;margin:0 5px}.tmW small{display:block;font-size:10px;font-weight:700;opacity:.8}
.tmA{width:74px;text-align:center;font-size:12px;font-weight:700}.tmA i{font-style:normal;display:grid;place-items:center;width:62px;height:62px;border-radius:15px;margin:0 auto 6px;font-size:28px;font-weight:800;box-shadow:0 4px 12px rgba(0,0,0,.3)}`;
const st = (l, r, pct, col) => `<div class="tmSt" style="color:${col || '#fff'}"><span>${l}</span><span>${r}<span class="tmBat"><i style="width:${Math.round(18 * pct)}px"></i></span></span></div>`;
const nf = (ic, bg, app, when, b, s) => `<div class="tmN"><span class="i" style="background:${bg}">${ic}</span><span class="t"><span class="a"><span>${app}</span><span>${when}</span></span><b>${b}</b>${s ? `<s>${s}</s>` : ''}</span></div>`;
const crack = `<svg viewBox="0 0 390 844" style="position:absolute;inset:0;width:100%;height:100%;opacity:.45" fill="none" stroke="#fff" stroke-width="1.1"><path d="M318 0l-22 96 34 58-58 92 22 70M296 96l-70 44-40-12M330 154l60 22M272 246l-96 30-44 78M272 246l40 120 78 30M176 276l-88-40-88 12"/></svg>`;
const phone = (inner, rot) => `<div style="position:absolute;left:50%;top:50%;width:210px;height:430px;margin:-235px 0 0 -105px;transform:rotate(${rot}deg);border-radius:34px;background:#0b0b0d;border:3px solid #2a2a2e;box-shadow:0 30px 60px rgba(0,0,0,.65),0 0 60px rgba(200,240,74,.12);overflow:hidden">${inner}</div>`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'closeP' });
  await p.goto('http://localhost:8765/index.html?3d=1'); await p.waitForTimeout(12000); await p.screenshot({ path: path.join(out, 'title_today.png') });
  await p.getByText('New game').click(); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, 'title_slots.png') });
  await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.waitForTimeout(4500); await p.addStyleTag({ content: CSS });
  const put = (h) => p.evaluate((x) => document.body.insertAdjacentHTML('beforeend', x), h);
  const shot = async (k) => { await p.waitForTimeout(350); await p.screenshot({ path: path.join(out, `title_${k}.png`) }); await p.evaluate(() => document.querySelectorAll('.tm').forEach((e) => e.remove())); };
  // A. The phone is off. Black glass, a faint reflection, one thing to do. Holding it boots (a logo, a buzz), then the lock screen (B).
  await put(`<div class="tm tmF" style="background:radial-gradient(120% 80% at 30% 10%,#1a1c1f 0%,#060607 60%)">${crack}
    <div style="position:absolute;left:0;right:0;top:330px;text-align:center"><div style="width:86px;height:86px;border-radius:50%;margin:0 auto 22px;border:2.5px solid rgba(255,255,255,.75);display:grid;place-items:center;box-shadow:0 0 0 12px rgba(255,255,255,.05),0 0 0 26px rgba(255,255,255,.025)"><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M12 3v9"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/></svg></div>
    <div style="font-size:16px;font-weight:800;letter-spacing:.3px">Hold to turn on</div></div>
    <div style="position:absolute;left:0;right:0;bottom:34px;text-align:center;font-size:11px;font-weight:700;letter-spacing:3px;opacity:.35">ZOMBIE HAVEN</div></div>`); await shot('A');
  // B. The lock screen is the title. Your own town is the wallpaper; the menu is its notifications.
  await put(`<div class="tm tmF" style="background:rgba(20,16,10,.38);-webkit-backdrop-filter:blur(9px);backdrop-filter:blur(9px)">${st('📻 FM · 1 station', '64%', .64)}
    <div class="tmD">Day 12 · Autumn</div><div class="tmT">06:40</div>
    <div style="position:absolute;left:0;right:0;top:176px;text-align:center"><span class="tmW">9<small>People</small></span><span class="tmW">31<small>Food</small></span><span class="tmW">82%<small>Walls</small></span></div>
    <div style="position:absolute;left:0;right:0;bottom:96px">
    ${nf('⛺', '#c98a3a', 'Haven', 'now', 'They held the night', 'Swipe up to go back')}
    ${nf('+', '#4a9d4f', 'Another phone', '', 'Start a new town')}
    </div><div class="tmSw">Swipe up</div>
    <div style="position:absolute;left:18px;bottom:30px;font-size:11px;font-weight:800;letter-spacing:2px;opacity:.5">ZOMBIE HAVEN</div></div>`); await shot('B');
  // C. A phone lying on Route 9 among the tins. The first tap is picking it up. (New players; returning players get B.)
  await put(`<div class="tm tmF" style="background:radial-gradient(90% 60% at 50% 46%,rgba(60,52,40,.55),rgba(8,8,8,.93));-webkit-backdrop-filter:blur(5px) saturate(.5);backdrop-filter:blur(5px) saturate(.5)">
    <div style="position:absolute;left:44px;top:560px;font-size:44px;transform:rotate(-24deg);opacity:.85">🥫</div><div style="position:absolute;right:38px;top:214px;font-size:36px;transform:rotate(40deg);opacity:.7">🥫</div><div style="position:absolute;right:70px;top:640px;font-size:30px;transform:rotate(100deg);opacity:.6">🥫</div>
    ${phone(`<div style="position:absolute;inset:0;background:linear-gradient(180deg,#23201c,#3a2c20)"></div><svg viewBox="0 0 390 844" style="position:absolute;inset:0;width:100%;height:100%;opacity:.5" fill="none" stroke="#fff" stroke-width="2.5"><path d="M318 0l-22 96 34 58-58 92 22 70M296 96l-70 44-40-12M330 154l60 22M272 246l-96 30-44 78M272 246l40 120 78 30"/></svg>
      <div style="position:absolute;top:44px;left:0;right:0;text-align:center;font-size:54px;font-weight:800;letter-spacing:-1px">23:17</div>
      <div style="position:absolute;left:10px;right:10px;top:170px;border-radius:14px;background:rgba(60,54,48,.85);padding:9px 10px;font-size:11px;font-weight:800"><span style="color:#ff8a7c">LENA</span><br>where are you??</div>
      <div style="position:absolute;left:10px;right:10px;top:226px;border-radius:14px;background:rgba(60,54,48,.85);padding:9px 10px;font-size:11px;font-weight:800"><span style="opacity:.6">BATTERY</span><br>4% left</div>`, -14)}
    <div style="position:absolute;left:0;right:0;bottom:70px;text-align:center;font-size:17px;font-weight:800">Tap to pick it up</div>
    <div style="position:absolute;left:0;right:0;bottom:34px;text-align:center;font-size:11px;font-weight:700;letter-spacing:3px;opacity:.4">ZOMBIE HAVEN</div></div>`); await shot('C');
  // D. A home screen: every saved town is an app, with a + for a new one; Settings and the test pages are apps too.
  const app = (ic, bg, n, sub) => `<span class="tmA"><i style="background:${bg}">${ic}</i>${n}${sub ? `<br><span style="opacity:.65;font-weight:600">${sub}</span>` : ''}</span>`;
  await put(`<div class="tm tmF" style="background:rgba(20,16,10,.45);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)">${st('06:40', '📻 FM · 64%', .64)}
    <div style="position:absolute;left:0;right:0;top:70px;text-align:center;font-size:13px;font-weight:800;letter-spacing:3px;opacity:.7">ZOMBIE HAVEN</div>
    <div style="position:absolute;left:24px;right:24px;top:130px;display:flex;flex-wrap:wrap;gap:22px 15px">
      ${app('⛺', 'linear-gradient(180deg,#d99a45,#a8672a)', 'Haven', 'Day 12')}${app('🏚', 'linear-gradient(180deg,#7d8794,#4d5560)', 'Dusty Fork', 'Day 3')}${app('+', 'rgba(255,255,255,.14)', 'New town')}${app('🧪', 'linear-gradient(180deg,#8a6fd0,#5a3fa3)', 'Test towns')}
      ${app('⚙', 'linear-gradient(180deg,#9aa0a8,#5f646b)', 'Settings')}${app('🏆', 'linear-gradient(180deg,#3a3a40,#17171a)', 'Wallet')}
    </div>
    <div style="position:absolute;left:14px;right:14px;bottom:26px;border-radius:30px;background:rgba(60,56,48,.5);padding:14px 0 10px;display:flex;justify-content:center">${app('▶', 'linear-gradient(180deg,#d4f55e,#9cc22a)', '<b>Continue</b>', 'Haven')}</div></div>`); await shot('D');
  await b.close(); console.log('ok');
})();
