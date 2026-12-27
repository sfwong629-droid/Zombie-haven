// tools/qa/sh_card_tap_check.js: 3D.699. A card that opens during a stronghold visit can be pressed with a real tap (the stronghold's tap layer lay over it: the button did
// nothing and the game stood still), and a Clinic visit remembered from the old rooms says "has changed" once and then why the theatre is shut. No server needed.
const Q = require('./sh_lib');
(async () => { const b = await Q.launch(); let bad = 0; const ok = (c, m) => { console.log((c ? 'ok:   ' : 'FAIL: ') + m); if (!c) bad++; };
  for (const [w, h] of [[375, 667], [430, 932]]) { const p = await Q.open(b, { w, h, look: 'phone', expose: 'showEventPopup, shCardLine' }); await Q.newGame(p); await Q.clearCards(p);
    const press = async () => { const r = await p.evaluate(() => { const e = document.querySelector('#eventModal button'); if (!e) return null; const q = e.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }); if (r) await p.mouse.click(...r); await p.waitForTimeout(300); return p.evaluate(() => !document.getElementById('eventModal').textContent); };
    const text = () => p.evaluate(() => document.getElementById('eventModal').textContent);
    const line = await p.evaluate(() => { const S = ZH.S; for (const q of S.sv) q.max = q.hp = 300; S.shMem = S.shMem || {}; S.shMem.clinic = { doors: [[1, 0, 0]], dead: ['a', 'b'], left: 31 }; const l = ZH.shCardLine('clinic'); ZH.startStronghold('clinic', S.sv.slice(0, 3).map((q) => q.id), { auto: false }); return l; });
    ok(/new rooms/.test(line) && !/31 still/.test(line), `${w}x${h}: the trip card says the rooms are new, not the old count`);
    const till = (id, re) => p.waitForFunction(([i, r]) => new RegExp(r).test(document.getElementById(i).textContent), [id, re], { timeout: 25000 }).catch(() => 0);   /* the first drawing of a big place takes a while on a busy computer */
    await till('eventModal', 'has changed'); ok(/has changed/.test(await text()), `${w}x${h}: a card says the Clinic has changed`); ok(await press(), `${w}x${h}: its button works with a real tap`);
    await till('say', 'Shut for now'); ok(/Shut for now/.test(await p.evaluate(() => document.getElementById('say').textContent)), `${w}x${h}: then the line about the theatre`);
    await p.evaluate(() => ZH.showEventPopup({ title: 'Test', text: 'Test', buttons: [{ label: 'Got it' }] })); await p.waitForTimeout(500); ok(await press(), `${w}x${h}: any other card during a visit can be pressed too`);
    ok(await p.evaluate(() => { const e = document.getElementById('shPanel'); return !!e && getComputedStyle(e).display !== 'none' && getComputedStyle(document.getElementById('shTap')).pointerEvents !== 'none'; }), `${w}x${h}: afterwards the squad's bar and the taps on the map are back`);
    ok(!p.errs.length, `${w}x${h}: no page errors ${p.errs[0] || ''}`); await p.close(); }
  await b.close(); console.log(bad ? `FAILED (${bad})` : 'ALL PASSED'); process.exit(bad ? 1 : 0); })();
