// tools/qa/needs_wrap_check.js [tag] — overnight UI hunt, 20 Dec (3D.585). In the phone look, a Needs you row with two buttons ("Ash down ·
// 70 s left" with Send rescue and Bandage; "East wall breached · 3 zombies" with Repair first and Send defender) squeezed its words to one word
// a line and pushed the second button off the sheet and off the screen (level 20 test town at 320x568). Checks at 390x844, 360x640 and 320x568:
// every button of every row is inside its row, the sheet and the screen, a tap at a button's right edge reaches that button (the second
// button's wider tap area reached over the first), and each row's words get at least 100 px (no word-a-line). Picture
// runs/ui_samples/needs_wrap_<size>.png. Serve the repo first (ZH_BASE) or ZH_NOSERVER=1. Exit 0 ok, 1 a check failed.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples'); const TAG = process.argv[2] || ''; let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'alertHub,note' }); await Q.newGame(p);
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { const x = [...document.querySelectorAll('#eventModal button')].find((b) => /no more tips/i.test(b.textContent)); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(400); }
  if (TAG) ok(await p.evaluate(() => ZH.BUILD_TAG) === TAG, 'build tag is ' + TAG);
  await p.evaluate(() => { const S = ZH.S, at = () => S.sv[0].w;
    ZH.note('critical', 'Ash is down · 70 s left · no rescuer: everyone is busy', { key: 'tdown', icon: '🩸', live: () => true, at, acts: [{ label: 'Send rescue 🛡', fn: () => {} }, { label: 'Bandage 🧵1', fn: () => {} }] });
    ZH.note('critical', 'East wall breached · 3 zombies near · repairing', { key: 'tbreach', icon: '🧱', live: () => true, at, acts: [{ label: 'Repair first', fn: () => {} }, { label: 'Send defender', fn: () => {} }] }); });
  for (const [w, h] of [[390, 844], [360, 640], [320, 568]]) { const n = `${w}x${h}`; await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(900); await Q.clearCards(p);
    await p.evaluate(() => { const pop = document.getElementById('alertPop'); if (pop) pop.remove(); const a = document.getElementById('alertBtn'); if (a) { a.click(); if (!document.getElementById('alertPop')) a.click(); } }); await p.waitForTimeout(700);
    const m = await p.evaluate(() => { const pop = document.getElementById('alertPop'); if (!pop) return null; const R = (e) => e.getBoundingClientRect(), pr = R(pop);
      return { phone: pop.classList.contains('phNote'), W: innerWidth, H: innerHeight, pop: { l: pr.left, r: pr.right }, rows: [...pop.querySelectorAll('.apRow')].filter((r) => r.querySelectorAll('.apA').length >= 2).map((r) => { const rr = R(r);
        return { t: r.querySelector('.apT').textContent, tw: Math.round(R(r.querySelector('.apT')).width), row: [Math.round(rr.left), Math.round(rr.right)], btns: [...r.querySelectorAll('.apA')].map((x) => { const q = R(x), hit = document.elementFromPoint(Math.min(q.right - 3, innerWidth - 1), (q.top + q.bottom) / 2); return { t: x.textContent, l: Math.round(q.left), r: Math.round(q.right), h: Math.round(q.height), own: !!hit && (hit === x || x.contains(hit)) }; }) }; }) }; });
    ok(m && m.phone, `${n}: Needs you opens in the phone look`); if (!m) continue;
    console.log(n, JSON.stringify(m.rows));
    ok(m.rows.length === 2, `${n}: both two-button rows are listed`);
    for (const r of m.rows) { ok(r.tw >= 100, `${n}: "${r.t}" gets ${r.tw} px for its words (100+)`);
      for (const x of r.btns) ok(x.own, `${n}: a tap just inside the right edge of "${x.t}" reaches it (not the button beside it)`);
      for (const x of r.btns) ok(x.l >= r.row[0] - 1 && x.r <= r.row[1] + 1 && x.r <= m.pop.r + 1 && x.r <= m.W, `${n}: "${x.t}" ${x.l}..${x.r} is inside its row ${r.row}, the sheet (..${Math.round(m.pop.r)}) and the screen (${m.W})`); }
    await p.screenshot({ path: path.join(out, `needs_wrap_${n}.png`) }); }
  ok(!(p.errs || []).length, 'no page errors ' + JSON.stringify((p.errs || []).slice(0, 3)));
  await b.close(); console.log(bad ? `FAILED (${bad})` : 'PASS'); process.exit(bad ? 1 : 0); })();
