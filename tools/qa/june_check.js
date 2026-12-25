// tools/qa/june_check.js — Story build chat, overnight run of 8 Dec: the scene "June" (level 1, Greenwater's first trade), in June's thread.
// The words are read from docs/project/22-STORY-TEXTS.md and compared word for word. At three phone sizes, in a new town: Greenwater's first visit is
// June's two lines; the replies are inside the screen, each with what it gives and costs; "Why not?" gets her answer and the offer stays; the trade
// needs fresh food (tins are not taken and not touched); after it she writes the pickles line and a jar is in the store; the next visit, and a town
// that met Greenwater before, get the ordinary visit. Picture: runs/ui_samples/scene_june.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const doc = fs.readFileSync(path.join(__dirname, '../../docs/project/22-STORY-TEXTS.md'), 'utf8'); const sec = doc.slice(doc.indexOf('**June** · level 1')).split('\n\n')[0];
const W = [...sec.split('\n').slice(1).join('\n').matchAll(/✉️ June[^:]*: "([^"]*)"/g)].map((m) => m[1]), why = (sec.match(/↩︎ "([^"]*)"/) || [])[1], grey = (sec.match(/greyed out: "([^"]*)"/) || [])[1];
(async () => { ok(W.length === 4 && why === 'Why not?' && !!grey, `the page was read: ${JSON.stringify(W)} ${why} ${grey}`);
  const b = await Q.launch(); const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
  const box = (p) => p.evaluate(() => { const m = document.querySelector('#eventModal .txBox'); if (!m) return null; const M = ZH.fac('green').msgs || []; return { them: M.filter((x) => x.w === 'them').map((x) => x.t), me: M.filter((x) => x.w === 'me').map((x) => x.t), shown: m.querySelectorAll('.txB.them:not(.txTy)').length, rep: [...m.querySelectorAll('.txO')].map((x) => { const q = x.getBoundingClientRect(); return { t: (x.querySelector('span') || x).innerText, g: (x.querySelector('.txG') || {}).innerText || '', l: (x.querySelector('.txL') || {}).innerText || '', all: x.innerText, in: q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight }; }) }; });
  const waitO = (p, nb) => p.waitForFunction((nb) => document.querySelectorAll('#eventModal .txO').length >= nb, nb, { timeout: 20000 }).then(() => p.waitForTimeout(250));
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'STORY, JUNE, chose, fac, ui, tinsNow' }); await Q.newGame(p);
    for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
    await p.waitForTimeout(1500);
    ok(JSON.stringify(await p.evaluate(() => ZH.JUNE)) === JSON.stringify(W), `${n}: June's four lines are the page's, word for word`);
    await p.evaluate(() => { const S = ZH.S; S.day = 3; S.food = 14; S.tins = 14; S.fPrev = 14; S.water = 5; S.pickles = 0; ZH.STORY.green1.run(); }); await waitO(p, 4);
    let g = await box(p);
    ok(g && g.them.slice(-2).join('|') === W[0] + '|' + W[1] && g.rep.length === 4 && g.rep[0].t === why && g.rep.every((x) => x.in) && g.rep.slice(1, 3).every((x) => x.g.length > 3 && x.l.length > 3), `${n}: the first visit is June's two lines, four replies inside the screen, the trade and the meal with a gain and a cost: ${JSON.stringify(g)}`);
    ok(g && g.rep[1].all.includes(grey), `${n}: the trade says of the tins "${grey}": ${g && g.rep[1].all}`);
    if (n === 'phone') await p.screenshot({ path: path.join(out, 'scene_june.png') }); if (n === 'phoneN') await p.screenshot({ path: path.join(out, 'scene_june_small.png') });
    await p.click('#eventModal .txO[data-i="0"]'); await p.waitForTimeout(1200); await waitO(p, 3); g = await box(p);
    ok(g && g.me.slice(-1)[0] === why && g.them.slice(-1)[0] === W[2] && g.rep.length === 3 && !g.rep.some((x) => x.t === why) && g.rep.every((x) => x.in), `${n}: "Why not?" gets her answer and the offer stays: ${JSON.stringify(g)}`);
    // only tins in the store: no trade
    await p.click('#eventModal .txO[data-i="0"]'); await p.waitForSelector('#eventModal .txOk', { timeout: 20000 }); 
    let r = await p.evaluate(() => { const S = ZH.S; return { food: S.food, tins: ZH.tinsNow(), water: S.water, pk: S.pickles || 0, met: ZH.fac('green').met }; });
    ok(r.food === 14 && r.tins === 14 && r.water === 5 && r.pk === 0 && r.met, `${n}: with only tins there is no trade: ${JSON.stringify(r)}`);
    await p.click('#eventModal .txOk'); await p.waitForTimeout(500);
    // a second first visit with fresh food (the scene is put back for the test)
    await p.evaluate(() => { const S = ZH.S, F = ZH.fac('green'); F.met = false; F.msgs = []; S.food = 24; S.tins = 14; S.fPrev = 24; S.water = 5; ZH.STORY.green1.run(); }); await waitO(p, 4);
    await p.click('#eventModal .txO[data-i="1"]'); await p.waitForSelector('#eventModal .txOk', { timeout: 20000 }); g = await box(p);
    r = await p.evaluate(() => { const S = ZH.S; return { food: S.food, tins: ZH.tinsNow(), water: S.water, pk: S.pickles || 0, ch: ZH.chose('green1') }; });
    ok(r.food === 18 && r.tins === 14 && r.water === 15 && r.pk === 1 && r.ch === 'trade' && g.them.slice(-1)[0] === W[3], `${n}: the trade takes 6 fresh food and no tins, gives 10 water and a jar, and June writes the pickles line: ${JSON.stringify(r)} ${JSON.stringify(g.them.slice(-1))}`);
    if (n === 'phone') await p.screenshot({ path: path.join(out, 'scene_june_after.png') });
    await p.click('#eventModal .txOk'); await p.waitForTimeout(500);
    await p.evaluate(() => { ZH.fac('green').att = 0; ZH.STORY.green1.run(); }); await waitO(p, 3); g = await box(p);
    ok(g && g.rep.length === 3 && !g.them.slice(-3).includes(W[0]), `${n}: the next visit is an ordinary one: ${JSON.stringify(g && g.them.slice(-3))}`);
    await p.click('#eventModal .txO[data-i="2"]'); await p.waitForTimeout(2500); await p.evaluate(() => { const k = document.querySelector('#eventModal .txOk'); if (k) k.click(); });
    ok(!p.errs.length, `${n}: no page errors: ${p.errs[0]}`); await p.close();
  }
  await b.close(); console.log(bad ? `june_check: ${bad} FAILED` : 'june_check: all passed'); process.exit(bad ? 1 : 0);
})();
