// tools/qa/prologue_check.js — W321 (owner, 15 Dec: "Yes, go"; 45-STORY-OPENING-SLOWER.md, Act 1): the prologue plays itself.
// At three phone sizes, phone look, from the found phone, WITHOUT a single tap (except where a tap is the thing tested):
//  - Mum, the groceries and the group chat arrive one by one (each with a sound call), in that order, a few seconds apart; no Forever Fresh (3D.562);
//  - then the clock is 21:05, Mum asks "are you watching the news", Channel 6 arrives and its V8 (the Kling clip) opens by itself;
//  - 23:40: Mum's missed calls count 1 to 4, the emergency alert, a buzz, the glass cracks, black;
//  - the first night: Lena's texts, and the four with their faces, names and jobs; then the year: one day counter that only goes up, 1 to 365, with her texts on the way (W326);
//  - it opens on a black card with the date; then it hands over: the page goes on into the game (?play=1), where Act 2 starts; the whole thing lasts about a minute (the clips as subtitles when the file is not there);
//  - nothing is bigger than the screen; a tap hurries what is on screen (the one-size run); Skip goes to Hello (name this place).
// Pictures: runs/ui_samples/prologue_built_<n>_<size>.png.  Run: ZH_NOSERVER=1 node tools/qa/prologue_check.js   (ONE=phone for one size)
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok   ' + m.split(':')[0]); };
const T = Q.BASE + '/index.html?3d=1';
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 360, 640], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG' });
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(1000);
    await p.addInitScript(() => {}); await p.click('#ptPick'); const t0 = Date.now();
    await p.evaluate(() => { const R = window.__pl = { seen: [], clips: [], clocks: [], calls: [], crack: 0, black: 0, over: [], sfx: [] }; const box = () => document.getElementById('plBox');
      setInterval(() => { const B = box(); if (!B) return; const t = (Date.now()); for (const e of B.querySelectorAll('.plN')) if (!R.seen.find((x) => x.id === e.id)) R.seen.push({ id: e.id, at: t });
        const v = document.getElementById('plVid'); if (v && !R.clips.find((c) => c.open && !c.close && c.n === R.clips.length)) { if (!R.vopen) { R.vopen = 1; R.clips.push({ at: t }); } } else if (!v) R.vopen = 0;
        const c = (B.querySelector('.ptTm') || {}).textContent; if (c && R.clocks[R.clocks.length - 1] !== c) R.clocks.push(c);
        const m = document.getElementById('plMc'); if (m) { const k = m.querySelector('b').textContent; if (R.calls[R.calls.length - 1] !== k) R.calls.push(k); }
        if (B.querySelector('.ptCrack.draw')) R.crack = 1; const bl = B.querySelector('.plBlack'); if (bl && bl.classList.contains('on')) R.black = 1;
        const o = B.querySelector('.plOpen'); if (o) R.open = o.innerText.replace(/\s+/g, ' '); const f = B.querySelector('.plNf'); if (f) { R.four = f.innerText.replace(/\s+/g, ' '); R.faces = [...f.querySelectorAll('.hvF')].filter((e) => e.getBoundingClientRect().width > 40 && e.children.length).length; }
        const y = B.querySelector('.plYd b'); if (y) { R.days = R.days || []; if (R.days[R.days.length - 1] !== +y.textContent) R.days.push(+y.textContent); for (const e of B.querySelectorAll('.plYt .t b')) if (!(R.year = R.year || []).includes(e.textContent)) R.year.push(e.textContent); const r = B.querySelector('.plYt').getBoundingClientRect(); if (r.bottom > innerHeight) R.over.push('year texts'); }
        for (const e of B.querySelectorAll('.plN, .plSkip')) { const r = e.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1) R.over.push(e.id || 'skip'); } }, 120); });
    let shot = 0; const snap = async (tag) => p.screenshot({ path: path.join(out, `prologue_built_${tag}_${n}.png`) });
    await p.waitForFunction(() => window.__pl.seen.some((x) => x.id === 'plGc'), null, { timeout: 120000 }); await snap('1');
    await p.waitForFunction(() => window.__pl.seen.some((x) => x.id === 'pl6'), null, { timeout: 120000 }); await p.waitForTimeout(300); await snap('2');
    await p.waitForFunction(() => document.getElementById('plVid'), null, { timeout: 30000 }); await p.waitForTimeout(2500); await snap('vid');
    await p.waitForFunction(() => window.__pl.calls.length >= 4, null, { timeout: 90000 }); await snap('3');
    await p.waitForFunction(() => window.__pl.crack, null, { timeout: 30000 }); await p.waitForTimeout(500); await snap('crack');
    await p.waitForFunction(() => window.__pl.four, null, { timeout: 90000 }); await p.waitForTimeout(500); await snap('four');
    await p.waitForFunction(() => (window.__pl.year || []).length >= 4, null, { timeout: 120000 }); await p.waitForTimeout(400); await snap('4'); await p.evaluate(() => sessionStorage.setItem('__pl', JSON.stringify(window.__pl)));
    await p.waitForFunction(() => !document.getElementById('plBox') || location.search.includes('play=1'), null, { timeout: 40000 }).catch(() => {});
    await p.waitForTimeout(800); const secs = Math.round((Date.now() - t0) / 1000);
    const R = await p.evaluate(() => window.__pl || JSON.parse(sessionStorage.getItem('__pl'))).catch(() => null);
    const url = p.url(); console.log('  length', secs, 's', url.slice(-14));
    if (R) {
      const ids = R.seen.map((x) => x.id); ok(['plMum', 'plMk', 'plGc', 'plMum2', 'pl6'].every((id, i) => ids[i] === id) && !ids.includes('plFF'), `${n}: they arrive one by one in order: ${ids.join()}`);
      const gaps = R.seen.slice(1, 3).map((x, i) => x.at - R.seen[i].at); ok(gaps.every((g) => g >= 2000), `${n}: a few seconds apart: ${gaps.join()}`);
      ok(R.clips.length === 1, `${n}: V8 opens by itself, the only clip: ${R.clips.length}`);
      ok(R.clocks.join() === '18:42,21:05,23:40', `${n}: the clock: ${R.clocks.join()}`);
      ok(R.calls.join() === 'Missed call (1),Missed call (2),Missed call (3),Missed call (4)', `${n}: missed calls stack: ${R.calls.join()}`);
      ok(R.crack && R.black, `${n}: the glass cracks, then black`);
      ok(R.open === 'Friday, 14 October The day it started', `${n}: it opens on the date: ${R.open}`);
      ok(R.four === 'Lena finds things Marcus keeps watch Amy the medic Ben grows food' && R.faces === 4, `${n}: the four are introduced, with faces: ${R.four} (${R.faces})`);
      ok(R.days && R.days[0] === 1 && R.days[R.days.length - 1] === 365 && R.days.every((d, i) => !i || d > R.days[i - 1]), `${n}: one year, day 1 to 365, only forwards: ${R.days}`);
      ok(R.year && R.year.join('|') === "you're on watch at 2am btw. don't fall asleep|someone took a can of food again. i know it wasn't you|it's been a year today. happy anniversary i guess|can't sleep. come sit by the fire with us", `${n}: her texts through the year: ${R.year}`);
      ok(!R.over.length, `${n}: nothing outside the screen: ${[...new Set(R.over)].join()}`);
    }
    ok(secs >= 40 && secs <= 200, `${n}: about a minute and a half on a phone (${secs} s here, on a slow machine; clips as subtitles)`);
    ok(/play=1/.test(url), `${n}: hands over to the game: ${url}`);
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`);
    await p.close();
    if (n === 'phone') {   // a tap hurries; Skip goes to Hello
      const q = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG' }); await q.goto(T); await q.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await q.waitForTimeout(800);
      await q.click('#ptPick'); await q.waitForTimeout(2300); const n0 = await q.evaluate(() => document.querySelectorAll('.plN').length);
      await q.mouse.click(200, 400); await q.waitForTimeout(700); const n1 = await q.evaluate(() => document.querySelectorAll('.plN').length);
      ok(n1 > n0, `a tap hurries the next notification: ${n0} -> ${n1}`);
      await q.click('#plSkip'); await q.waitForTimeout(500);
      ok(await q.evaluate(() => !document.getElementById('plBox') && !!document.getElementById('hlName')), 'Skip goes to Hello');
      await q.close();
    }
  }
  await b.close(); console.log(bad ? `prologue_check: ${bad} FAIL` : 'prologue_check: all ok'); process.exit(bad ? 1 : 0);
})();
