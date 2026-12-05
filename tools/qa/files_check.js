// tools/qa/files_check.js — UI chat, 3D.420 (W282, story job 19): More → Files in the phone look (owner, 5 Dec: Claude's picks D and E, no Timeline
// or "What you decided"). Three sizes: Files in More; empty, it says where papers come from; with papers, a folder per thread started with "N of 6
// found" and a bar, the rest as one "N more folders" row; Drives, Phones, Photos; a red count of unread papers on the app and on the folder; a folder
// shows six pages, the found ones as small pages, the rest "?"; a page opens the paper and marks it read; back goes folder → Files → More; kept in
// the save. Pictures: runs/ui_samples/files_built_<size>_<front|folder|paper>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
(async () => { const b = await Q.launch();
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, fileAdd, fileNew, showMore, saveGame' }); await Q.newGame(p); await p.waitForTimeout(1500); await Q.clearCards(p);
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 420, 'build before 3D.420');
    const title = () => p.evaluate(() => (document.getElementById('it') || {}).textContent);
    await p.evaluate(() => ZH.showMore()); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !!document.getElementById('moFiles') && document.querySelector('#moFiles .moLbl').textContent === 'Files'), `${n}: Files in More`);
    await p.evaluate(() => document.getElementById('moFiles').click()); await p.waitForFunction(() => !/Opening/.test(document.getElementById('ib').innerText), null, { timeout: 8000 });
    ok(await title() === 'Files' && /No papers yet/.test(await p.evaluate(() => document.getElementById('ib').innerText)), `${n}: empty, Files says where papers come from`);
    await p.evaluate(() => { ZH.fileAdd('dawsons', 0); ZH.fileAdd('dawsons', 1); ['route9'].forEach((k) => [0, 1, 2].forEach((i) => ZH.fileAdd(k, i))); });
    ok(await p.evaluate(() => ZH.fileNew() === 5 && ZH.fileAdd('dawsons', 0) === false), `${n}: five unread, the same paper twice adds nothing`);
    await p.evaluate(() => ZH.showMore()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => (document.querySelector('#moFiles .moBdg') || {}).textContent) === '5', `${n}: the Files app shows 5 unread`);
    await p.evaluate(() => document.getElementById('moFiles').click()); await p.waitForFunction(() => document.querySelector('#ib .flRow[data-k]'), null, { timeout: 8000 });
    const F = await p.evaluate(() => { const ip = document.getElementById('infoPanel').getBoundingClientRect(); const R = [...document.querySelectorAll('#ib .flRow')];
      return { t: document.getElementById('ib').innerText, rows: R.filter((r) => r.dataset.k).map((r) => r.dataset.k).join(), tall: R.every((r) => r.getBoundingClientRect().height >= 44), inside: R.every((r) => { const q = r.getBoundingClientRect(); return q.left >= ip.left - 1 && q.right <= ip.right + 1; }), bars: document.querySelectorAll('#ib .flBar i').length, sw: document.getElementById('ib').scrollWidth - document.getElementById('ib').clientWidth }; });
    ok(F.rows === 'dawsons,route9' && /Papers · 5 of 72/i.test(F.t) && /2 of 6 found/.test(F.t) && /3 of 6 found/.test(F.t) && /10 more folders/.test(F.t) && F.bars === 2, `${n}: two folders started, the rest one row: ${F.rows} ${F.bars}`);
    ok(/Drives/.test(F.t) && /Phones/.test(F.t) && /Photos/.test(F.t) && !/Timeline|What you decided/.test(F.t), `${n}: Drives, Phones, Photos; no Timeline or What you decided`);
    ok(F.tall && F.inside && F.sw <= 1, `${n}: rows 44 px+ inside the sheet, nothing wider`);
    await p.screenshot({ path: path.join(out, `files_built_${n}_front.png`) });
    await p.evaluate(() => document.querySelector('#ib .flRow[data-k="dawsons"]').click()); await p.waitForFunction(() => document.querySelector('#ib .flGrid'), null, { timeout: 8000 });
    const G = await p.evaluate(() => ({ t: document.getElementById('it').textContent, found: document.querySelectorAll('#ib .flTile[data-i]').length, miss: document.querySelectorAll('#ib .flTile.flMiss').length, back: document.getElementById('pBack').dataset.t, milk: /Milk/.test(document.querySelector('#ib .flTile[data-i] .flPg').innerText), tall: [...document.querySelectorAll('#ib .flTile')].every((e) => e.getBoundingClientRect().height >= 44) }));
    ok(G.t === 'The Dawsons' && G.found === 2 && G.miss === 4 && G.milk && G.back === 'Files' && G.tall, `${n}: the folder, 2 pages and 4 "?": ${JSON.stringify(G)}`);
    await p.screenshot({ path: path.join(out, `files_built_${n}_folder.png`) });
    await p.evaluate(() => document.querySelector('#ib .flTile[data-i="0"]').click()); await p.waitForFunction(() => document.querySelector('#ib .flPaper'), null, { timeout: 8000 });
    const P = await p.evaluate(() => ({ t: document.getElementById('it').textContent, txt: document.querySelector('#ib .flPaper').innerText, foot: document.querySelector('#ib .flFoot').innerText, back: document.getElementById('pBack').dataset.t }));
    ok(P.t === "Paper 1 of 6" && /NO MORE BEANS/.test(P.txt) && /paper 1 of 6/.test(P.foot) && /Found: a house on a trip/.test(P.foot) && P.back === 'The Dawsons', `${n}: the paper opens: ${P.t} | ${P.foot}`);
    ok(await p.evaluate(() => ZH.fileNew() === 4), `${n}: reading it marks it read`);
    await p.screenshot({ path: path.join(out, `files_built_${n}_paper.png`) });
    await p.evaluate(() => document.getElementById('pBack').click()); await p.waitForTimeout(500); ok(await title() === 'The Dawsons', `${n}: back to the folder`);
    await p.evaluate(() => document.getElementById('pBack').click()); await p.waitForTimeout(500); ok(await title() === 'Files', `${n}: back to Files`);
    await p.evaluate(() => document.getElementById('pBack').click()); await p.waitForTimeout(500); ok(await title() === 'More', `${n}: back to More`);
    ok(await p.evaluate(() => { ZH.saveGame(true); const raw = localStorage.getItem('zombieHavenR1'); return !!raw && raw.includes('dawsons.1') && raw.includes('route9.2'); }), `${n}: kept in the save`);
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`); await p.close();
  }
  await b.close(); console.log(bad ? `files_check: ${bad} FAIL` : 'files_check: all ok'); process.exit(bad ? 1 : 0);
})();
