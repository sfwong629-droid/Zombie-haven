// tools/qa/lock_pause_check.js — coming back to a town after hours away (overnight horde run, 20 Dec 2026).
// 1) Phone look: the lock screen ("Swipe up to play", 3D.397) replaced the While you were away card. The old card paused the game; the lock
//    screen did not, so the town played on under it (the night's fights included) while its clock stood at the hour it opened on. Steps must
//    not move for 8 s while it shows; after Swipe up to play they must.
// 2) Both looks: the loading screen ("Loading the world…") must go once the world has loaded, even while the lock screen or the away card holds
//    the clock. The game only checked the world while it was running, so a card that opened during loading kept the loading screen over it for
//    good (Glass look: the away card under it could not be tapped; phone look with 1: the same for the lock screen).
// Loads the level 15 test town at 22:00 as if left 5 hours ago. Serve the repo first (python3 -m http.server 8765, or ZH_BASE). Exit 0 ok, 1 failed.
const Q = require('./lib'); const fs = require('fs'), path = require('path');
async function open(b, look) {
  const p = await Q.page(b, { w: 390, h: 844, look });
  const o = JSON.parse(fs.readFileSync(path.join(__dirname, '../../assets/testtowns/L15.json'), 'utf8')), sv = o.save || o;
  const away = Date.now() - 5 * 3600e3; sv.S.savedAt = away; sv.S.hour = 22; sv.S.testTown = { lvl: 15, build: 'check' };
  const save = JSON.stringify({ ...sv, sid: 'import', time: away });
  await p.addInitScript((s) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', s); localStorage.setItem('zhSlot', '1'); localStorage.setItem('zhSpeed', '1'); sessionStorage.setItem('zhPut', '1'); } } catch (e) { /* */ } }, save);
  await p.goto(Q.BASE + '/index.html?3d=1&play=1');
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 300000 });
  return p;
}
const loaded = (p) => p.waitForFunction(() => window.ZH3D && ZH3D.ready && !(ZH3D.zWaitingAny && ZH3D.zWaitingAny(ZH.S.z)), null, { timeout: 300000 }).then(() => p.waitForTimeout(3000));
(async () => { const b = await Q.launch(); const bad = [];
  { const p = await open(b, '');
    await p.waitForFunction(() => !!document.getElementById('lkBox'), null, { timeout: 60000 }).catch(() => {});
    const shown = await p.evaluate(() => { const e = document.getElementById('lkBox'); return !!e && getComputedStyle(e).display !== 'none'; });
    if (!shown) bad.push('phone: no lock screen after 5 hours away');
    else { await loaded(p);
      if (await p.evaluate(() => !!document.getElementById('worldLoad'))) bad.push('phone: the loading screen still covers the lock screen after the world has loaded');
      const t0 = await p.evaluate(() => ZH.tick); await p.waitForTimeout(8000); const t1 = await p.evaluate(() => ZH.tick);
      console.log('phone: lock screen up: steps', t0, '->', t1);
      if (t1 - t0 > 2) bad.push(`phone: the game ran ${t1 - t0} steps under the lock screen in 8 s (it should hold, as the While you were away card does)`);
      await p.click('#lkSw', { timeout: 10000 }).catch(() => bad.push('phone: Swipe up to play could not be tapped'));
      await p.waitForTimeout(3000); const u0 = await p.evaluate(() => ZH.tick); await p.waitForTimeout(8000); const u1 = await p.evaluate(() => ZH.tick);
      console.log('phone: after Swipe up to play: steps', u0, '->', u1); if (!(u1 - u0 > 10)) bad.push(`phone: after Swipe up to play the game did not run (${u1 - u0} steps in 8 s)`);
      if (await p.evaluate(() => { const e = document.getElementById('lkBox'); return !!e && !e.classList.contains('out'); })) bad.push('phone: the lock screen is still there after Swipe up to play'); }
    if (p.errs.length) bad.push('phone: page errors: ' + p.errs.slice(0, 3).join(' | ')); await p.close(); }
  { const p = await open(b, 'glass');
    await p.waitForFunction(() => /WHILE YOU WERE AWAY/.test((document.querySelector('#eventModal .evBox') || {}).textContent || ''), null, { timeout: 60000 }).catch(() => bad.push('glass: no While you were away card'));
    await loaded(p);
    if (await p.evaluate(() => !!document.getElementById('worldLoad'))) bad.push('glass: the loading screen still covers the While you were away card after the world has loaded');
    const ok = p.locator('#eventModal .evBox button').last(); await ok.click({ timeout: 10000 }).catch(() => bad.push('glass: the card\'s OK could not be tapped'));
    await p.waitForTimeout(3000); const u0 = await p.evaluate(() => ZH.tick); await p.waitForTimeout(8000); const u1 = await p.evaluate(() => ZH.tick);
    console.log('glass: after OK: steps', u0, '->', u1); if (!(u1 - u0 > 10)) bad.push(`glass: after OK the game did not run (${u1 - u0} steps in 8 s; ` + await p.evaluate(() => JSON.stringify({ paused: ZHG.paused(), load: !!document.getElementById('worldLoad'), card: [...document.querySelectorAll('#eventModal .evBox')].map((e) => e.textContent.slice(0, 60)) })) + ')');
    if (p.errs.length) bad.push('glass: page errors: ' + p.errs.slice(0, 3).join(' | ')); await p.close(); }
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: the lock screen and the away card hold the clock, the loading screen clears under them, and both let the game run again');
  await b.close(); process.exit(bad.length ? 1 : 0); })();
