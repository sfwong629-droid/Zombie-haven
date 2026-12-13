// tools/qa/filed_check.js — UI chat, the review of 13 Dec, job 4 part 1 (U92): papers and phones are filed when they reach The Haven.
// At three phone sizes, phone look, in a new town:
//  - a trip brings home a paper: its photo in The Haven still has Scan, and it is in Files at once (Papers · 1 of N, its folder, its page opens);
//  - a phone picked up at dawn: its card in The Haven still has Look, and it is in Files → Phones at once (Who it was · 1 of 16);
//  - Scan still reads the paper (the scanner, "Saved to Files"), and the card then says Scanned ✓; Look opens the phone ("In Files"), then Kept ✓;
//  - a town saved before this: the papers still waiting and the phones in its chat are filed when it is loaded;
//  - no page errors.
// SHOTS=before takes the same pictures with no checks. Pictures: runs/ui_samples/filed_<before|after>_<chat|files|phones|look>_<size>.png; filed_sheet.png.
// Run: ZH_NOSERVER=1 node tools/qa/filed_check.js   (ONE=phone for one size)
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const MODE = process.env.SHOTS === 'before' ? 'before' : 'after', CHECK = MODE === 'after';
let bad = 0; const ok = (c, m) => { if (!CHECK) return; if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const shot = async (p, k) => { for (let i = 0; i < 4; i++) { await Q.clearCards(p); await p.waitForTimeout(250); } await p.waitForTimeout(500); await p.screenshot({ path: path.join(out, `filed_${MODE}_${k}_${n}.png`), timeout: 200000 }); };
    const p = await Q.page(b, { w, h, look: '', expose: 'paperTrip, fileStore, phoneStore, phoneDrop, phonePickUp, showHaven, showFiles, showPhones, closeP, hvLog' });
    await Q.newGame(p); await Q.clearCards(p); await p.waitForTimeout(600); await Q.clearCards(p);
    await p.evaluate(() => { ZH.S.lvl = 2; ZH.paperTrip('lumberyard', ['Lena', 'Ben'], true); }); await p.waitForTimeout(1500);
    await p.evaluate(() => { const S = ZH.S, rnd = Math.random; S.day = Math.max(S.day, 4); Math.random = () => 0; ZH.phoneDrop({ type: 'screamer', hp: 0, w: { ...S.sv[0].w } }); Math.random = rnd; if (S.phones[0]) S.phones[0].d = S.day - 1; S.hour = 7; ZH.phonePickUp(); });
    await Q.clearCards(p); await p.waitForTimeout(400);
    const F = await p.evaluate(() => ({ p: ZH.fileStore().p['dawsons.0'] || null, ph: ZH.phoneStore().screamer || null, msgs: ZH.S.hv.msgs.map((m) => m.w).join() }));
    ok(F.p && F.p.u === 1 && F.ph && F.ph.u === 1 && /paper/.test(F.msgs) && /phone/.test(F.msgs), `${n}: the paper and the phone are filed as they reach The Haven: ${JSON.stringify(F)}`);
    await p.evaluate(() => { const nb = document.getElementById('nfBox'); if (nb) nb.innerHTML = ''; ZH.closeP(); ZH.showHaven(); }); await p.waitForTimeout(500);
    await p.evaluate(() => { const c = document.querySelector('#ib [data-pp]'); if (c) c.scrollIntoView({ block: 'start' }); });
    const C = await p.evaluate(() => ({ pp: (document.querySelector('#ib [data-pp] button') || {}).innerText, ph: (document.querySelector('#ib [data-ph] button') || {}).innerText }));
    ok(C.pp === 'Scan' && C.ph === 'Look', `${n}: Scan and Look stay in The Haven: ${JSON.stringify(C)}`);
    await shot(p, 'chat');
    await p.evaluate(() => { ZH.closeP(); ZH.showFiles(); }); await p.waitForFunction(() => !/Opening/.test(document.getElementById('ib').innerText), null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(300);
    const Fi = await p.evaluate(() => document.getElementById('ib').innerText.replace(/\s+/g, ' '));
    ok(/Papers · 1 of \d+/i.test(Fi) && /The Dawsons/.test(Fi) && /1 of 6 found/.test(Fi) && /Who it was · 1 of 16/.test(Fi), `${n}: Files has both: ${Fi}`);
    await shot(p, 'files');
    await p.evaluate(() => { ZH.closeP(); ZH.showPhones(); }); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.querySelectorAll('.fpT[data-k="screamer"]').length === 1), `${n}: Files → Phones shows the Screamer's phone`);
    await shot(p, 'phones');
    if (CHECK) {
      await p.evaluate(() => { ZH.closeP(); ZH.showHaven(); }); await p.waitForTimeout(400);
      await p.evaluate(() => document.querySelector('#ib [data-pp] button').click()); await p.waitForSelector('#scBox.scDone', { timeout: 8000 });
      const D = await p.evaluate(() => ({ t: document.getElementById('scBox').innerText, u: (ZH.fileStore().p['dawsons.0'] || {}).u, w: (ZH.fileStore().w || []).length }));
      ok(/Saved to Files/.test(D.t) && /1 of 6/.test(D.t) && !D.u && D.w === 0, `${n}: Scan still reads it: ${JSON.stringify(D)}`);
      await p.evaluate(() => document.getElementById('scDone').click()); await p.waitForTimeout(400);
      ok(await p.evaluate(() => /Scanned/.test(document.querySelector('#ib [data-pp] button').innerText)), `${n}: the card says Scanned`);
    }
    await p.evaluate(() => { ZH.closeP(); ZH.showHaven(); }); await p.waitForTimeout(300);
    await p.evaluate(() => document.querySelector('#ib [data-ph] button').click()); await p.waitForSelector('#fpBox'); await p.waitForTimeout(300);
    const Lk = await p.evaluate(() => ({ t: document.getElementById('fpBox').innerText.replace(/\s+/g, ' '), u: (ZH.phoneStore().screamer || {}).u, keep: !!document.getElementById('fpKeep') }));
    ok(/In Files/.test(Lk.t) && /Who it was · 1 of 16/.test(Lk.t) && /one more take of the jingle/.test(Lk.t) && !Lk.u && !Lk.keep, `${n}: Look opens it, already in Files: ${JSON.stringify(Lk)}`);
    await shot(p, 'look');
    if (CHECK) {
      await p.evaluate(() => document.getElementById('fpClose').click()); await p.waitForTimeout(400);
      ok(await p.evaluate(() => /Kept/.test(document.querySelector('#ib [data-ph] button').innerText)), `${n}: the phone's card says Kept`);
      /* a town saved before this build */
      const O = await p.evaluate(() => { const F = ZH.S.files; F.w = [{ id: 'dawsons.1', who: 'Ben', d: 3 }]; delete F.wf; delete F.phf; ZH.hvLog('phone', 'runner|Ben'); const a = ZH.fileStore().p['dawsons.1'], b2 = ZH.phoneStore().runner; return { a, b2 }; });
      ok(O.a && O.a.u === 1 && O.a.d === 3 && O.b2 && O.b2.u === 1, `${n}: an older save files what was waiting: ${JSON.stringify(O)}`);
    }
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`);
    await p.close();
  }
  if (MODE === 'after' && fs.existsSync(path.join(out, 'filed_before_chat_phone.png'))) {
    const K = [['chat', 'The Haven'], ['files', 'Files'], ['phones', 'Files → Phones'], ['look', 'Look']];
    const row = (m) => `<div style="font-size:22px;margin:14px 0 8px;font-weight:700">${m === 'before' ? 'Before (3D.492)' : 'After (this build)'}</div><div style="display:grid;grid-template-columns:repeat(4,300px);gap:16px">${K.map(([k, c]) => `<div><div style="font-size:15px;margin:0 0 6px;opacity:.85">${c}</div><img src="filed_${m}_${k}_phone.png" width="300" style="border-radius:16px;display:block"></div>`).join('')}</div>`;
    fs.writeFileSync(path.join(out, 'filed_sheet.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff;padding:10px 22px 22px">${row('before')}${row('after')}</body>`);
    const s = await Q.page(b, { w: 1320, h: 1520, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/filed_sheet.html'); await s.waitForTimeout(1200); await s.screenshot({ path: path.join(out, 'filed_sheet.png'), fullPage: true }); fs.unlinkSync(path.join(out, 'filed_sheet.html'));
  }
  await b.close(); console.log(!CHECK ? 'filed_check: pictures taken (before)' : bad ? `filed_check: ${bad} FAIL` : 'filed_check: all ok'); process.exit(bad ? 1 : 0);
})();
