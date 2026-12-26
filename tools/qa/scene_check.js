// tools/qa/scene_check.js — Story build chat, overnight run of 8 Dec: era 1 playing in a town, the story's scenes.
// For every scene built so far (LIST below): its lines are read from docs/project/22-STORY-TEXTS.md and compared, word for word and in order, with
// the game's (SCENES); then the scene is played in a new town at three phone sizes: it starts at its moment, each line said in town shows as a speech
// bubble over its person and is kept in The Haven, texts and photos arrive in The Haven inside the screen, it plays once, and it does not play at
// the wrong level. ONLY=<id> plays one scene. Pictures: runs/ui_samples/scene_<id>.png (the bubble or the thread, from the real build).
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const nz = (a) => a.map((x) => x.replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').trim());   /* the game swaps some emoji for its own icons (icons.js), which have no text */
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const doc = fs.readFileSync(path.join(__dirname, '../../docs/project/22-STORY-TEXTS.md'), 'utf8');
// the quoted lines of one scene of the page, in order: [who, words]; a 📷 photo gives ['pic:who', caption]
function docLines(title) { const i = doc.indexOf('**' + title); if (i < 0) return null; let sec = doc.slice(i); const j = sec.indexOf('\n\n'); if (j > 0) sec = sec.slice(0, j); const L = [];
  for (const row of sec.split('\n').slice(1)) { if (/^\d+\. ↩︎|^- ↩︎|^\d+\. 📄|^- You get|^- \*\(/.test(row)) continue;
    const re = /(?:💬|✉️) ([\w{}]+)[^:"]*: (?:(📷) ([^·"]+?) · )?(?:"([^"]*)")?/g; let m; while ((m = re.exec(row))) { if (m[2]) L.push(['pic:' + m[1], m[3].trim()]); if (m[4] != null) L.push([m[1], m[4]]); } }
  return L; }
// id: the scene's title on the page, how the test sets the moment, and (take) which of the page's lines this scene plays (default: all)
const LIST = {
  beans: { title: 'Beans again', set: 'S.day = 2; S.hour = 8; S.lvl = 1;', wrong: 'S.day = 3; S.hour = 8;' },
  rot: { title: "They don't rot", set: 'S.day = 5; S.hour = 10; S.lvl = 2;', wrong: 'S.day = 5; S.hour = 10; S.lvl = 1;' },
  // "The first bite" is started by a bite fever, not by the hour (trig): its words are compared here; tools/qa/bite_check.js plays it
  bite: { title: 'The first bite', take: (L) => L.slice(0, 6), trig: true },
  bite2: { title: 'The first bite', take: (L) => L.slice(6), trig: true },
};
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  const ids = Object.keys(LIST).filter((k) => !process.env.ONLY || process.env.ONLY.split(',').includes(k));
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'SCENES, scStart, scTick, scHour, scStore, hv, showHaven, closeP, fac, ui' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(1200);
    const all = await p.evaluate(() => Object.fromEntries(Object.entries(ZH.SCENES).filter(([k, T]) => !T.sl && !/^denny|^mothOwn/.test(k) /* levels 6 to 20 and Denny's: tests/run_tests.py */).map(([k, T]) => [k, T.L.map((l) => l[0] === 'pic' ? ['pic:' + l[1], l[2]] : [l[1], l[2]])])));
    if (n === sizes[0][0]) ok(Object.keys(all).every((k) => LIST[k]), `every scene in the game is checked here: ${Object.keys(all).filter((k) => !LIST[k])}`);
    for (const id of ids) { const D = LIST[id]; let want = docLines(D.title); if (want && D.take) want = D.take(want);
      ok(want && want.length && JSON.stringify(all[id]) === JSON.stringify(want), `${n}: "${D.title}" has the page's words, in order:\n     game ${JSON.stringify(all[id])}\n     page ${JSON.stringify(want)}`); if (!want || D.trig) continue;
      // the wrong moment: nothing starts
      let r = await p.evaluate(([id, wrong]) => { const S = ZH.S; S.sc = { done: {} }; const keep = { day: S.day, hour: S.hour, lvl: S.lvl }; new Function('S', 'ZH', wrong)(S, ZH); for (const k in ZH.SCENES) if (k !== id) S.sc.done[k] = 1; ZH.scHour(); const cur = S.sc.cur; Object.assign(S, keep); S.sc = { done: {} }; return !cur; }, [id, D.wrong]);
      ok(r, `${n}: "${D.title}" does not start at the wrong moment`);
      // the right moment: it starts, and plays line by line
      r = await p.evaluate(([id, set]) => { const S = ZH.S; for (const m of document.querySelectorAll('#eventModal .evBox:not(.liveCard) button')) m.click(); new Function('S', 'ZH', set)(S, ZH); for (const k in ZH.SCENES) if (k !== id) S.sc.done[k] = 1;
        for (const q of S.sv) { q.sleeping = false; if (q.mode === 'useFacility' || q.mode === 'hospital') q.mode = 'free'; q.facility = null; q.bark = null; q.barkNext = 0; }
        const n0 = ZH.hv().msgs.length; ZH.scHour(); const started = !!(S.sc.cur && S.sc.cur.id === id); const said = []; let guard = 0;
        while (S.sc.cur && guard++ < 400) { const before = ZH.hv().msgs.length; ZH.scTick(); if (ZH.hv().msgs.length > before) { const m = ZH.hv().msgs[ZH.hv().msgs.length - 1]; const who = m.w === 'pic' ? m.t.split('|')[0] : m.w, q = S.sv.find((x) => x.name.split(' ')[0] === who); said.push({ w: m.w === 'pic' ? 'pic:' + who : m.w, t: m.w === 'pic' ? m.t.split('|').slice(1).join('|') : m.t, bub: !!(q && q.bark && q.bark.t.toLowerCase() === m.t.toLowerCase()) }); } }
        const kinds = ZH.SCENES[id].L.map((l) => l[0]); ZH.scHour(); return { started, said, kinds, done: !!S.sc.done[id], again: !!S.sc.cur, n0 }; }, [id, D.set]);
      ok(r.started && r.done && !r.again, `${n}: "${D.title}" starts at its moment and plays once: ${JSON.stringify({ s: r.started, d: r.done, a: r.again })}`);
      ok(JSON.stringify(r.said.map((x) => [x.w, x.t])) === JSON.stringify(want), `${n}: "${D.title}" is kept in The Haven, line by line: ${JSON.stringify(r.said)}`);
      ok(r.said.every((x, i) => r.kinds[i] !== 'say' || x.bub), `${n}: "${D.title}": each line said in town is a bubble over its person: ${JSON.stringify(r.said.map((x) => x.bub))}`);
      if (n === 'phone' && r.kinds.includes('say')) { await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, `scene_${id}_town.png`) }); }
      await p.evaluate(() => ZH.showHaven()); await p.waitForTimeout(500);
      r = await p.evaluate((want) => { const all = [...document.querySelectorAll('#ib .txB.them, #ib .hvPic')], tx = (x) => (x.classList.contains('hvPic') ? x.querySelector('.hvPicC').innerText : x.innerText), at = all.map(tx).lastIndexOf(want[0][1]), B = at < 0 ? all.slice(-want.length) : all.slice(at, at + want.length);   /* the scene's own lines: the town may text again after it */ return { t: B.map((x) => x.classList.contains('hvPic') ? x.querySelector('.hvPicC').innerText : x.innerText), in: B.every((x) => { const q = x.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth && q.width > 20 && (!x.classList.contains('hvPic') || (q.height >= 120 && x.querySelector('.hvPicC').getBoundingClientRect().height >= 14)); }) }; }, want);
      ok(JSON.stringify(nz(r.t)) === JSON.stringify(nz(want.map((x) => x[1]))) && r.in, `${n}: "${D.title}" reads in The Haven's thread, inside the screen: ${JSON.stringify(r).replace(/[^\x00-\x7f]/g, (c) => '\\u' + c.charCodeAt(0).toString(16))}`);
      if (n === 'phone') await p.screenshot({ path: path.join(out, `scene_${id}.png`) });
      if (n === 'phone' && id === 'rot') { await p.evaluate(() => { for (const e of document.querySelectorAll('#ib, #ib *')) if (e.scrollHeight > e.clientHeight + 20) e.scrollTop = e.scrollHeight; }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, 'scene_rot_end.png') }); }
      await p.evaluate(() => ZH.closeP()); await p.waitForTimeout(200);
    }
    ok(!p.errs.length, `${n}: no page errors: ${p.errs[0]}`); await p.close();
  }
  await b.close(); console.log(bad ? `scene_check: ${bad} FAILED` : `scene_check: all passed (${ids.join(', ')})`); process.exit(bad ? 1 : 0);
})();
