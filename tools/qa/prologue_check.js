// tools/qa/prologue_check.js — UI chat, 3D.403 (W280 step 2, the two opening lock screens; owner, 28 Nov: "Ok do what you guess": B with D's photo).
// At three phone sizes, phone look, from the found phone:
//  - picking it up opens the phone a year ago: Friday, 14 October, 18:42, one notification (Forever Fresh, glowing), Swipe up dim, Skip;
//  - a tap on it opens the video player (the clip, or its subtitles when the clip file is not there); when it ends (or ✕) the clock is 21:05 and
//    Channel 6 drops in, glowing; its clip, then 23:40: Mum's missed calls and the emergency alert, Swipe up glowing;
//  - a swipe up: ONE YEAR LATER, 23:17, No service, 4%, the four's photo, 31 older notifications, Lena's text glowing;
//  - a swipe up (or a tap on Lena) opens the new-town form; Skip from the first screen does too;
//  - every button 44 px+ and inside the screen.
// Pictures: runs/ui_samples/prologue_built_<1..4|vid>_<size>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const T = 'http://localhost:8765/index.html?3d=1';
const view = (p) => p.evaluate(() => { const B = document.getElementById('plBox'); if (!B) return null; const E = [...B.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().height);
  return { step: B.dataset.step, cls: B.className, t: (B.querySelector('.ptTm') || {}).innerText, d: ((B.querySelector('.ptD') || B.querySelector('.plCard')) || {}).innerText, st: (B.querySelector('.ptSt') || {}).innerText.replace(/\s+/g, ' '),
    ns: [...B.querySelectorAll('.plN')].map((e) => e.id + (e.classList.contains('glow') ? '*' : '')), sw: B.querySelector('#plSw').className, four: !!B.querySelector('.plFour'), old: (B.querySelector('.plOld') || {}).innerText,
    small: E.filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44; }).map((e) => e.id), out: E.filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1; }).map((e) => e.id) }; });
const swipe = async (p, w, h) => { await p.mouse.move(w / 2, h - 80); await p.mouse.down(); await p.mouse.move(w / 2, h - 300, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(400); };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG' });
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 60000 }); await p.waitForTimeout(1200);
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 403, 'build before 3D.403');
    await p.click('#ptPick'); await p.waitForTimeout(500);
    let v = await view(p);
    ok(v && v.step === '1' && v.d === 'Friday, 14 October' && v.t === '18:42' && v.ns.join() === 'plFF*' && /off/.test(v.sw) && /Valley Mobile/.test(v.st), `${n}: a year ago, step 1: ${JSON.stringify(v)}`);
    ok(v && !v.small.length && !v.out.length, `${n}: step 1 sizes: ${JSON.stringify(v && { small: v.small, out: v.out })}`);
    await p.screenshot({ path: path.join(out, `prologue_built_1_${n}.png`) });
    await p.click('#plFF'); await p.waitForTimeout(2200);
    const vid = await p.evaluate(() => { const V = document.getElementById('plVid'); return V && { subs: V.classList.contains('subs'), t: (document.getElementById('plVt') || {}).innerText, x: document.getElementById('plVX').getBoundingClientRect().height }; });
    ok(vid && (vid.subs ? /Forever Fresh|FREE FOR A YEAR|outlast/.test(vid.t) : true) && vid.x >= 44, `${n}: Forever Fresh opens the player: ${JSON.stringify(vid)}`);
    await p.screenshot({ path: path.join(out, `prologue_built_vid_${n}.png`) });
    await p.waitForFunction(() => !document.getElementById('plVid'), null, { timeout: 30000 }).catch(() => {});
    v = await view(p); ok(v && v.step === '2' && v.t === '21:05' && v.ns.join() === 'pl6*,plFF', `${n}: the clip ends by itself, step 2: ${JSON.stringify(v && { step: v.step, t: v.t, ns: v.ns })}`);
    await p.screenshot({ path: path.join(out, `prologue_built_2_${n}.png`) });
    await p.click('#pl6'); await p.waitForTimeout(800); await p.click('#plVX'); await p.waitForTimeout(400);
    v = await view(p); ok(v && v.step === '3' && v.t === '23:40' && v.ns.join() === 'plMum,plEm,pl6,plFF' && /glow/.test(v.sw), `${n}: ✕ closes Channel 6, step 3: ${JSON.stringify(v && { step: v.step, t: v.t, ns: v.ns, sw: v.sw })}`);
    await p.screenshot({ path: path.join(out, `prologue_built_3_${n}.png`) });
    await swipe(p, w, h);
    v = await view(p); ok(v && v.step === '4' && v.d === 'ONE YEAR LATER' && v.t === '23:17' && /No service/.test(v.st) && /4%/.test(v.st) && v.four && /31 notifications/.test(v.old) && v.ns.join() === 'plLena*', `${n}: one year later: ${JSON.stringify(v)}`);
    ok(v && !v.small.length && !v.out.length, `${n}: step 4 sizes: ${JSON.stringify(v && { small: v.small, out: v.out })}`);
    await p.screenshot({ path: path.join(out, `prologue_built_4_${n}.png`) });
    await swipe(p, w, h);
    ok(await p.evaluate(() => !document.getElementById('plBox') && !!(document.getElementById('sName') || document.getElementById('hlName'))), `${n}: swipe up to run opens the new-town form`);
    // Skip from the first screen
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 60000 }); await p.waitForTimeout(800);
    await p.click('#ptPick'); await p.waitForTimeout(400); await p.click('#plSkip'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !document.getElementById('plBox') && !!(document.getElementById('sName') || document.getElementById('hlName'))), `${n}: Skip opens the new-town form`);
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`);
    await p.close();
  }
  await b.close(); console.log(bad ? `prologue_check: ${bad} FAIL` : 'prologue_check: all ok'); process.exit(bad ? 1 : 0);
})();
