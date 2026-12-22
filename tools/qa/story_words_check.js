// tools/qa/story_words_check.js — Story build chat, overnight run of 8 Dec: Day 1 and the missions say the approved words.
// Reads docs/project/22-STORY-TEXTS.md and compares, word for word: the thirteen lines that ask for a mission ("The missions" table, in order) with the
// Haven chat's lines (HV); Marcus's Hello line and Ben's charger line with the first two texts in The Haven; the three radio lines of Day 1, step 5 with
// the broadcast at 19:00 on day 1. At three phone sizes every asking line fits the chat head inside the screen. Picture: runs/ui_samples/story_words_built.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const doc = fs.readFileSync(path.join(__dirname, '../../docs/project/22-STORY-TEXTS.md'), 'utf8');
const tbl = doc.split('## The missions')[1].split('**Story missions:**')[0].split('\n').filter((l) => /^\| .* \| 💬/.test(l)).map((l) => { const m = l.match(/💬 (\w+): "(.*)" \|$/); return [m[1], m[2]]; });
const KEYS = ['start', 'fight', 'Grow Food', 'A Second Barrel', 'A Second Garden', 'A Place to Rest', 'Scrap Economy', 'Grow the Camp', 'Gear Up', 'Train Up', 'Research', 'Hold the Line', 'Go Out There', 'More Land'];
const quote = (re) => { const m = doc.match(re); return m ? m[1] : null; };
const hello = quote(/💬 Marcus, to you: "(You got us out[^"]*)"/), charger = quote(/hand-crank charger: "([^"]*)"/);
const dusk = doc.split('**Step 5 · A signal at dusk**')[1].split('**Step 6')[0].split('\n').filter((l) => /^\d\. 📻/.test(l)).map((l) => l.match(/📻 "(.*?)"(?: \*\*\w+\*\*)?$/)[1]);
(async () => { ok(tbl.length === 14 && hello && charger && dusk.length === 3, `the page was read: ${tbl.length} missions, hello ${!!hello}, charger ${!!charger}, dusk ${dusk.length}`);
  const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'HV, hvSend, hv, hvHead, DUSK_1, radioHour, showHaven' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(1500);
    const g = await p.evaluate(() => ({ hv: Object.fromEntries(Object.entries(ZH.HV).map(([k, T]) => [k, [T.who, T.t]])), first: (ZH.S.hv && ZH.S.hv.msgs || []).slice(0, 3).map((m) => [m.w, m.t]), dusk: ZH.DUSK_1 }));
    KEYS.forEach((k, i) => ok(g.hv[k] && g.hv[k][0] === tbl[i][0] && g.hv[k][1] === tbl[i][1], `${n}: "${k}" asks in the approved words: ${JSON.stringify(g.hv[k])} against ${JSON.stringify(tbl[i])}`));
    ok(Object.keys(g.hv).length === 15, `${n}: fourteen missions and the camp ask: ${Object.keys(g.hv).length}`);
    ok(JSON.stringify(g.dusk) === JSON.stringify(dusk), `${n}: the radio's three lines at dusk on day 1: ${JSON.stringify(g.dusk)}`);
    let worst = null; for (const k of KEYS) { await p.evaluate(() => { document.querySelectorAll('#eventModal button').forEach((x) => { if (/got it|ok|later|close/i.test(x.textContent)) x.click(); }); const m = document.getElementById('eventModal'); if (m && !m.classList.contains('live')) m.innerHTML = ''; }); const r = await p.evaluate((k) => { const em = document.getElementById('eventModal'); if (em && !em.classList.contains('live')) em.innerHTML = '';   /* a game card (a new zombie) between the two steps hides the head */ const H = ZH.hv(); delete H.sent[k]; ZH.hvSend(k); const e = document.getElementById('hvHead'); if (!e) return null; const q = e.getBoundingClientRect(), t = e.querySelector('.t'), tq = t.getBoundingClientRect(), bs = [...e.querySelectorAll('.hvBs button')].map((x) => x.getBoundingClientRect()); return { disp: getComputedStyle(e).display, em: ((document.getElementById('eventModal') || {}).innerText || '').slice(0, 80), k, l: q.left, r: q.right, top: q.top, bot: q.bottom, W: innerWidth, H: innerHeight, th: tq.height, cut: t.scrollWidth > t.clientWidth + 1, bin: bs.every((x) => x.left >= q.left && x.right <= q.right + .5 && x.height >= 44), txt: t.firstChild.textContent }; }, k);
      ok(r && r.l >= 0 && r.r <= r.W && r.top >= 0 && r.bot <= r.H && !r.cut && r.bin && r.txt === tbl[KEYS.indexOf(k)][1], `${n}: the chat head shows "${k}" whole, inside the screen: ${JSON.stringify(r)}`); if (r && (!worst || r.th > worst.th)) worst = r; await p.waitForTimeout(60); }
    g.first = await p.evaluate(() => (ZH.S.hv && ZH.S.hv.msgs || []).slice(0, 3).map((m) => [m.w, m.t]));
    const ask0 = await p.evaluate(() => (ZH.S.hv.msgs.find((m) => m.a && m.k === 'start') || {}).t);   /* 3D.539: the opener (Marcus, Ben, the group, the roll call) comes first; the ask is one message of its own */
    ok(g.first[0] && g.first[0][0] === 'Marcus' && g.first[0][1] === hello && g.first[1][0] === 'Ben' && g.first[1][1] === charger && ask0 === tbl[0][1], `${n}: The Haven starts with Marcus's and Ben's lines, and the first mission is asked in its own message: ${JSON.stringify(g.first)} ${ask0}`);
    if (n !== 'phoneXL') { await p.evaluate((k) => { const H = ZH.hv(); delete H.sent[k]; ZH.hvSend(k); }, 'Scrap Economy'); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, n === 'phone' ? 'story_words_built.png' : 'story_words_built_small.png') }); }
    if (n === 'phone') { await p.evaluate(() => ZH.showHaven()); await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, 'story_words_thread.png') }); }
    const heard = await p.evaluate(() => { const S = ZH.S; S.fm = []; S.day = 1; S.hour = 19; ZH.radioHour(); const a = (S.fm || []).map((x) => x.t).join(' '); S.fm = []; S.day = 2; ZH.radioHour(); const b2 = (S.fm || []).map((x) => x.t).join(' '); S.day = 1; S.hour = 9; return { a, b2 }; });
    ok(dusk.every((l) => heard.a.includes(l)) && !heard.b2.includes(dusk[0]), `${n}: broadcast at 19:00 on day 1 only: ${JSON.stringify(heard).slice(0, 200)}`);
    ok(!p.errs.length, `${n}: no page errors: ${p.errs[0]}`); await p.close();
  }
  await b.close(); console.log(bad ? `story_words_check: ${bad} FAILED` : 'story_words_check: all passed'); process.exit(bad ? 1 : 0);
})();
