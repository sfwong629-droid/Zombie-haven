// tools/qa/short_answers_check.js — 25 Dec (Sik Fai: "there are a lot of words and reading"; "The mood or friendliness ... can be shown after the player rmake a choice").
// Every question a faction asks, phone look, in a ready-made town, at three phone sizes:
//  - no answer says how they or your people feel, no piece of a line has more than six words, the signs do not break a line, everything is inside the screen;
//  - each answer is then given: the chat says how they feel (and how your people feel, when that changed) exactly when it did change, once, before OK; OK closes the chat.
// Run: ZH_NOSERVER=1 node tools/qa/short_answers_check.js   (ONE=phone|phoneN|phoneL). Pictures: runs/ui_samples/answers_<size>_<question>.png
const Q = require('./lib'), path = require('path'), out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok   ' + m); };
const ASK = { toll1: ['toll', 2, 60], green1: ['green', 3, 20], green2: ['green', 2, 20], green3: ['green', 2, 60], quar2: ['quar', 3, 20], quar2high: ['quar', 3, 20], quar3: ['quar', 2, 60], helix2: ['helix', 3, 0], helix3: ['helix', 2, 60], foundry1: ['foundry', 3, 0], foundry2: ['foundry', 3, 20], foundry3: ['foundry', 2, 60], foundry4: ['foundry', 2, -50], june: ['green', 4, 0], denny: ['green', 2, 20] };
const PIC = ['toll1', 'helix2', 'green1', 'foundry2', 'quar3', 'june', 'green3', 'quar2high'];
async function size(b, [n, w, h]) {
  const p = await Q.page(b, { w, h, look: '', dsf: n === 'phone' ? 2 : 1, expose: 'STORY, fac, juneFirst, dennyThanks, showEventPopup, closeP, newRoom' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { state: 'attached', timeout: 150000 }); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('tTT').click());
  await p.waitForSelector('[data-tt="9"]', { state: 'attached', timeout: 60000 }); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('[data-tt="9"]').click());
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S && ZH.S.testTown && ZH3D.people().size, null, { timeout: 240000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { ZH.S.introOff = true; ZH.S.notesOff = true; const l = document.getElementById('lkSw'); if (l) l.click(); }); await p.waitForTimeout(1200); for (let i = 0; i < 5; i++) { await Q.clearCards(p); await p.waitForTimeout(200); }
  await p.evaluate(() => { const z = window.ZH3D; z.frame = () => {}; window.__sv = JSON.stringify(ZH.S.sv.map((q) => [q.id, q.sat])); });   /* the town is not drawn: software drawing is slow */
  const shut = async () => { for (let t = 0; t < 40 && await p.evaluate(() => !!document.getElementById('eventModal').innerHTML); t++) { await p.evaluate(() => { const B = [...document.querySelectorAll('#eventModal button:not(.tipMb)')].filter((x) => !x.disabled), x = document.querySelector('#eventModal .txOk') || B[B.length - 1]; if (x) x.click(); }); await p.waitForTimeout(250); } };
  const ask = async (k) => { await shut(); const [f, , att] = ASK[k]; await p.evaluate(([k, f, att]) => { const S = ZH.S; S.lvl = 10; S.day = Math.max(S.day, 40); S.mat = S.food = S.water = S.wood = S.stone = 200; S.meds = 20; S.tins = null; S.storyQ = []; S.z.length = 0; for (const q of S.sv) q.sat = 60; window.__old = new Set(S.sv.map((q) => q.id));
      const F = ZH.fac(f); Object.assign(F, { met: k !== 'foundry1', ally: false, att, next: 0, taken: false, inf: k === 'quar2high' ? 70 : 0, msgs: [] }); if (f === 'helix') { const q = S.sv[S.sv.length - 1]; q.immune = true; F.immune = q.name; q.hp = q.max; }
      const m = document.getElementById('eventModal'); if (m.innerHTML) throw new Error('a card is still open'); if (k === 'june') ZH.juneFirst(); else if (k === 'denny') { S.denny = { k: 'B' }; ZH.dennyThanks(); } else ZH.STORY[k.replace('high', '')].run(); }, [k, f, att]);
    await p.waitForFunction((nb) => document.querySelectorAll('.txRep .txO').length >= nb, ASK[k][1], { timeout: 30000 }); await p.waitForTimeout(250); };
  for (const k of Object.keys(ASK)) { if (process.env.ASK && !process.env.ASK.split(',').includes(k)) continue; const nb = ASK[k][1], f = ASK[k][0];
    for (let i = 0; i < nb; i++) { await ask(k);
      if (!i) { const r = await p.evaluate(() => ({ W: innerWidth, H: innerHeight, B: [...document.querySelectorAll('.txRep .txO')].map((x) => { const q = x.getBoundingClientRect(); return { t: x.innerText.replace(/\s+/g, ' ').trim(), sp: [...x.querySelectorAll('.txG span, .txL span')].map((s) => { const a = s.getBoundingClientRect(); return { w: s.innerText.trim().split(/\s+/).length, h: a.height, in: a.left >= q.left && a.right <= q.right }; }), q: [q.left, q.right, q.top, q.bottom] }; }), list: document.querySelector('.txList').clientHeight, top: document.querySelector('.txBox').getBoundingClientRect().top }));
        ok(!r.B.some((x) => /likes? you|trusts? you|pleased|happ(y|ier)/i.test(x.t)), `${n} ${k}: no feelings on the answers: ${r.B.map((x) => x.t).join(' | ')}`);
        ok(r.B.every((x) => x.sp.every((s) => s.w <= 6 && s.h <= 26 && s.in)), `${n} ${k}: short pieces, one line each ${JSON.stringify(r.B.flatMap((x) => x.sp.filter((s) => s.w > 6 || s.h > 26 || !s.in)))}`);
        ok(r.B.every((x) => x.q[0] >= 0 && x.q[1] <= r.W && x.q[2] >= 0 && x.q[3] <= r.H) && r.list >= 60 && r.top >= 0, `${n} ${k}: inside the screen, ${r.list} px left for their words`);
        if (PIC.includes(k)) await p.screenshot({ path: path.join(out, `answers_${n}_${k}.png`), timeout: 200000 }); }
      const was = await p.evaluate((f) => ({ att: ZH.fac(f).att, ally: !!ZH.fac(f).ally }), f), off = await p.evaluate((i) => { const b = document.querySelectorAll('.txRep .txO')[i]; if (b.disabled) return true; b.click(); return false; }, i);
      if (off) { console.log(`       ${n} ${k} answer ${i + 1} is greyed`); await p.evaluate(() => { const m = document.getElementById('eventModal'); [...m.querySelectorAll('.txO')].find((x) => !x.disabled).click(); }); }
      const now = await p.evaluate((f) => { const s = ZH.S.sv.filter((q) => __old.has(q.id)).map((q) => q.sat); return { att: ZH.fac(f).att, ally: !!ZH.fac(f).ally, sat: s.reduce((a, x) => a + x, 0) / s.length - 60 }; }, f);
      if (k === 'june' && !i) { await p.waitForFunction(() => document.querySelectorAll('.txRep .txO').length === 3, null, { timeout: 30000 }); await p.evaluate(() => document.querySelectorAll('.txRep .txO')[2].click()); }
      const ended = await p.waitForFunction(() => { const m = document.getElementById('eventModal'); return m.querySelector('.txOk') ? 'ok' : !m.innerHTML ? 'shut' : ''; }, null, { timeout: 30000 }).then((x) => x.jsonValue());
      const L = await p.evaluate(() => [...document.querySelectorAll('.txFelt')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
      if (!off && !(k === 'june' && !i)) { const d = now.att - was.att, want = (d || (now.ally && !was.ally) ? 1 : 0) + (Math.abs(now.sat) >= 1 ? 1 : 0), dirOk = !d || (now.ally && !was.ally) || L.some((x) => x.includes(d > 0 ? 'more' : 'less') && x.startsWith(d > 0 ? '▲ They' : '▼ They'));
        ok(!(await p.evaluate(() => [...document.querySelectorAll('.txFelt')].some((x) => x.offsetHeight > 36 || x.scrollWidth > x.clientWidth + 1))) && L.length === want && dirOk && (ended === 'ok' || !want), `${n} ${k} answer ${i + 1}: feeling ${d}, people ${Math.round(now.sat)}: ${JSON.stringify(L)}`);
        const dbl = await p.evaluate(() => [...document.querySelectorAll('.txGain')].map((x) => x.textContent).filter((t) => /likes? you|trusts? you|pleased|\+mood|less happy/i.test(t))); ok(!dbl.length, `${n} ${k} answer ${i + 1}: said once ${dbl}`); }
      if ((k === 'toll1' && i === 1) || (k === 'helix2' && i === 1)) { await p.waitForTimeout(400); await p.screenshot({ path: path.join(out, `answers_${n}_${k}_after.png`), timeout: 200000 }); }
      if (ended === 'ok') await p.evaluate(() => document.querySelector('.txOk').click()); await p.waitForTimeout(200);
await shut(); } }
  if (!process.env.ASK) { /* what an answer promises is true (the auditor, 25 Dec) */
    const txt = () => p.evaluate(() => [...document.querySelectorAll('.txRep .txO')].map((x) => [x.innerText.replace(/\s+/g, ' ').trim(), x.disabled]));
    const with_ = async (k, js) => { await shut(); await p.evaluate(js); await ask(k); const r = await txt(); await shut(); return r; };
    let r = await with_('quar2high', () => { for (const q of ZH.S.sv) { q.hp = q.max; q.wounded = false; } }); ok(!/treat/.test(r[0][0]), `${n} inspection, nobody hurt: ${r[0][0]}`);
    r = await with_('quar2high', () => { const q = ZH.S.sv[0]; q.hp = q.max; q.wounded = true; }); ok(/treat your worst case/.test(r[0][0]), `${n} inspection, one hurt: ${r[0][0]}`); await p.evaluate(() => { ZH.S.sv[0].wounded = false; });
    r = await with_('toll1', () => { ZH.fac('toll').defied = 0; ZH.fac('toll').leaderDue = false; }); ok(!/leader/.test(r[1][0]), `${n} toll, first refusal: ${r[1][0]}`);
    r = await with_('toll1', () => { ZH.fac('toll').defied = 1; ZH.fac('toll').leaderDue = false; }); ok(/Their leader comes next/.test(r[1][0]), `${n} toll, second refusal: ${r[1][0]}`);
    await shut(); await p.evaluate(() => { ZH.S.food = 1; ZH.juneFirst(); }); await p.waitForFunction(() => document.querySelectorAll('.txRep .txO').length === 4, null, { timeout: 30000 }); r = await txt(); ok(r[1][1] && r[2][1] && !r[0][1] && !r[3][1] && /short 5/.test(r[1][0]) && /short 4/.test(r[2][0]), `${n} June, one fresh food: ${JSON.stringify(r)}`); await shut();
    const room = await p.evaluate(() => ZH.newRoom()); r = await with_('quar3', () => {}); ok(room > 0 ? /A soldier joins/.test(r[0][0]) : /No room for their soldier/.test(r[0][0]) && !/joins/.test(r[0][0]), `${n} Safe Zone, room for ${room}: ${r[0][0]}`);
    r = await with_('quar3', () => { let i = 0; while (ZH.newRoom() > 0 && i++ < 60) ZH.S.sv.push({ ...ZH.S.sv[0], id: 'x' + i, w: { ...ZH.S.sv[0].w } }); }); ok(await p.evaluate(() => ZH.newRoom()) <= 0 && /No room for their soldier/.test(r[0][0]) && !/joins/.test(r[0][0]), `${n} Safe Zone, town full: ${r[0][0]}`);
  }
  ok(!p.errs.length, `${n}: no page errors ${p.errs.slice(0, 3)}`); await p.close(); }
(async () => { const b = await Q.launch(); for (const s of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneL', 430, 932]]) if (!process.env.ONE || process.env.ONE === s[0]) await size(b, s);
  await b.close(); console.log(bad ? `short_answers_check: ${bad} FAILED` : 'short_answers_check: PASS'); process.exit(bad ? 1 : 0); })().catch((e) => { console.error(e); process.exit(1); });
