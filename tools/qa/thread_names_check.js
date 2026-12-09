// tools/qa/thread_names_check.js — Story build chat, overnight run of 8 Dec (the flaw left in 3D.425): in Messages a faction's name is never cut short.
// At three phone sizes, phone look, with all five factions met and texting: every thread row shows the faction's full name (no "…"), its standing chip
// sits on the second line beside the last message, inside the row and the screen. Picture: runs/ui_samples/thread_names_built.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'facStand, showMessages, fac, FACTIONS' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(1200);
    await p.evaluate(() => { const S = ZH.S, set = (k, o) => Object.assign(ZH.fac(k), { met: true, ally: false, war: false, goneUntil: 0, msgs: [{ w: k, t: 'A long last message from ' + k + ', long enough to run off the end of the row.', d: S.day, h: 9, n: 1 }] }, o);
      set('green', { att: 60 }); set('foundry', { att: 10 }); set('toll', { att: -30 }); set('quar', { att: 55 }); set('helix', { att: -20 }); ZH.showMessages(); });
    await p.waitForTimeout(600);
    const r = await p.evaluate(() => [...document.querySelectorAll('.msRow[data-k]')].filter((x) => x.dataset.k !== 'haven').map((x) => { const B = x.querySelector('.tx b'), c = x.querySelector('.fcSt'), q = c && c.getBoundingClientRect(), R = x.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(B); const t = g.getBoundingClientRect(), bb = B.getBoundingClientRect();
      return { k: x.dataset.k, name: B.innerText, want: ZH.FACTIONS[x.dataset.k].name, whole: B.scrollWidth <= B.clientWidth && t.right <= bb.right + .5, chip: c ? c.innerText : '', in: !!q && q.left >= R.left && q.right <= R.right && q.right <= innerWidth && q.top >= bb.bottom - 2 }; }));
    ok(r.length === 5, `${n}: five threads are listed: ${r.length}`);
    for (const x of r) { ok(x.name === x.want && x.whole, `${n}: "${x.want}" is shown whole: ${JSON.stringify(x)}`); ok(x.chip && x.in, `${n}: ${x.k}'s standing sits on the second line, inside the row: ${JSON.stringify(x)}`); }
    if (n === 'phoneN') await p.screenshot({ path: path.join(out, 'thread_names_built_small.png') }); if (n === 'phone') await p.screenshot({ path: path.join(out, 'thread_names_built.png') });
    ok(!p.errs.length, `${n}: no page errors: ${p.errs[0]}`); await p.close();
  }
  await b.close(); console.log(bad ? `thread_names_check: ${bad} FAILED` : 'thread_names_check: all passed'); process.exit(bad ? 1 : 0);
})();
