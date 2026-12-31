// tools/qa/review_check.js — the Review page (26c-review.js): Tests → Review, with real taps.
//   PART=page   the list, a moment's page, Good, Fix with a note, Changed after the words change, Copy notes
//   PART=words  every moment's page has its words, and fits
//   PART=slot   a town of the player's in place 3 is kept, also after a second Play, and is back on the title
//   PART=play   every moment that plays in the review town, one after another: it starts, shows something, throws nothing; nothing is saved. SHARD=0/3 takes a third
//   PART=open   the two openings from the title: they start, a Skip ends them on the moment's page, no place is taken
// W, H: the phone (390 844). Usage: ZH_NOSERVER=1 PART=play SHARD=0/3 node tools/qa/review_check.js      Pictures: runs/review/
const Q = require('./lib'), fs = require('fs'), PART = process.env.PART || 'page', W = +process.env.W || 390, H = +process.env.H || 844, D = 'runs/review/'; fs.mkdirSync(D, { recursive: true });
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok ' : '  FAIL ') + m); if (!c) bad++; };
const X = 'rwStory,rwMarks,rwNotes,rwShow,rwPage,rwBusy,rwState,rwTown,SCENES,rwRun,rwClose,eventQueue,lnOpen,endingOn,menuOpenNow,filesData';
const title = async (p) => { await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => window.ZH && document.getElementById('ptBox'), null, { timeout: 60000 }); await p.waitForTimeout(1500); };
const open = async (p) => { await p.evaluate(() => { if (!document.getElementById('ptTests')) document.getElementById('ptHome') && document.getElementById('ptHome').click(); }); if (await p.$('#ptTests')) { await p.click('#ptTests'); await p.click('#ptRw'); } else { ok(true, 'no home screen on a phone without a town: the page is opened directly'); await p.evaluate(() => ZH.rwShow()); } await p.waitForSelector('#rwBox [data-m^="p."]'); };
const town = (name, day) => JSON.stringify({ sid: 'x', version: '2.57.0', time: Date.now(), S: { townName: name, day, rank: 2, sv: [] }, sv: [{ id: 1 }], buildings: [], walls: [], roads: [] });
(async () => { const b = await Q.launch(), p = await Q.page(b, { w: W, h: H, look: '', expose: X, dsf: +process.env.DSF || 1 }); await p.addInitScript(() => { window.ZH_HVSLOW = 1; }); await title(p);
  if (PART === 'page') {
    await p.evaluate(([a, c]) => { localStorage.setItem('zombieHavenR1', a); localStorage.setItem('zombieHavenR1_s3', c); }, [town('My Town', 12), town('Spare Town', 4)]); await title(p); await open(p);
    const n = await p.$$eval('#rwBox [data-m]', (e) => e.length); ok(n > 60, n + ' moments listed'); await Q.shot(p, D + `list_${W}.png`);
    const wide = () => p.evaluate(() => { const L = document.querySelector('#rwBox .rwL'); return document.documentElement.scrollWidth <= innerWidth && L.scrollWidth <= L.clientWidth; }); ok(await wide(), 'nothing runs off the side');
    await p.click('[data-m="s.beans"]'); ok((await p.innerText('#rwBox')).includes('beans again'), 'the words are on the page'); await p.click('#rwOk'); ok((await p.$eval('#rwBox', (e) => e.dataset.pg)) === 'e.june', 'Good goes on to the next');
    await p.click('#rwFx'); await p.fill('#rwTa', 'June sounds too cheerful'); await p.click('#rwBk'); ok(!(await p.$('[data-m="s.beans"]')), 'a good one leaves the list'); ok(await p.$eval('[data-m="e.june"]', (e) => e.classList.contains('fix')), 'the one to fix is marked');
    const notes = await p.evaluate(() => ZH.rwNotes()); ok(/Good: 1 of/.test(notes) && notes.includes('June sounds too cheerful'), 'notes: ' + notes.replace(/\n/g, ' | '));
    await p.click('[data-m="s.fresh"]'); await p.waitForTimeout(200); await Q.shot(p, D + `moment_${W}.png`); ok(await wide(), 'a moment fits'); await p.click('#rwBk');
    await title(p); await open(p); ok(!(await p.$('[data-m="s.beans"]')), 'the marks are kept after a reload'); await p.evaluate(() => { const K = JSON.parse(localStorage.zhReview); K['s.beans'].h = K['e.june'].h = 'old'; localStorage.zhReview = JSON.stringify(K); ZH.rwShow(); }); ok((await p.innerText('[data-m="s.beans"]')).includes('Changed'), 'a changed one comes back'); ok((await p.evaluate(() => ZH.rwNotes())).includes('too cheerful'), 'a note stays when its moment changes');
  }
  if (PART === 'words') {   /* every moment's page: its words are there, nothing wider than the phone */
    await p.evaluate(() => ZH.rwShow()); await p.waitForSelector('#rwBox [data-m^="p."]');
    for (const id of await p.evaluate(() => ZH.rwStory().map((m) => m.id))) { const e = await p.evaluate((i) => { ZH.rwPage(i); const L = document.querySelector('#rwBox .rwL'); return { t: L.innerText.length, w: L.scrollWidth - L.clientWidth, u: /undefined|\[object|NaN|\{\w+\}/.exec(L.innerText) }; }, id); if (e.t < 40 || e.w > 0 || e.u) ok(false, id + ' ' + JSON.stringify(e)); }
    { const T = await p.evaluate(() => Object.fromEntries(ZH.rwStory().map((m) => [m.id, m.html ? 'html' : JSON.stringify(m.say())]))); const none = Object.keys(T).filter((k) => T[k].length < 45 && T[k] !== 'html'); ok(!none.length, 'every moment has its words ' + none);
      ok(T['s.tell'].includes('Two people leave') && T['s.loft'].includes('+90'), 'choices as they are at that level'); ok(T['e.helix2'].includes('blood') && T['s.nobody'].includes('already knew'), 'the cards and the texts are read'); fs.writeFileSync('/tmp/words.json', JSON.stringify(T, null, 1)); }
    for (const [id, f] of [['p.dawsons', 'paper'], ['t.phones', 'phones'], ['s.tell', 'ask']]) { await p.evaluate((i) => ZH.rwPage(i), id); await p.waitForTimeout(700); await Q.shot(p, D + `${f}_${W}.png`); }
  }
  if (PART === 'slot') {   /* the player's own towns: place 1 untouched, place 3 kept as its backup, also after a second Play */
    await p.evaluate(([a, c]) => { localStorage.setItem('zombieHavenR1', a); localStorage.setItem('zombieHavenR1_s3', c); }, [town('My Town', 12), town('Spare Town', 4)]); await title(p);
    await p.evaluate(() => ZH.rwShow()); await p.click('[data-p="s.beans"]'); await p.waitForFunction(() => window.ZH && ZH.rwTown && ZH.rwTown() && ZH.S.sc && ZH.S.sc.cur, null, { timeout: 100000 }); ok(true, 'the review town plays it');
    ok(await p.evaluate((a) => { const x = JSON.parse(localStorage.zombieHavenR1); return x.S.townName === 'My Town'; }), 'place 1 untouched'); ok(await p.evaluate(() => Object.keys(localStorage).some((k) => k !== 'zombieHavenR1_s3' && k.startsWith('zombieHavenR1_s3') && localStorage[k].includes('Spare Town'))), 'the town of place 3 is kept as its backup');
    await title(p); await p.evaluate(() => { ZH.rwPage('s.rot'); }); await p.click('#rwGo'); await p.waitForFunction(() => window.ZH && ZH.rwTown && ZH.rwTown() && ZH.S.sc && ZH.S.sc.cur, null, { timeout: 60000 });
    ok(await p.evaluate(() => Object.keys(localStorage).some((k) => k !== 'zombieHavenR1_s3' && k.startsWith('zombieHavenR1_s3') && localStorage[k].includes('Spare Town'))), 'and still kept after a second Play from the title'); await title(p); ok(await p.evaluate(() => JSON.parse(localStorage.zombieHavenR1_s3).S.townName === 'Spare Town'), 'back on the title it is in place 3 again');
    await p.evaluate(() => localStorage.removeItem('zombieHavenR1')); await title(p); ok((await p.innerText('body')).includes('Spare Town'), 'the title shows it');
    await p.waitForTimeout(3000); await Q.shot(p, D + `play_${W}.png`);
  }
  if (PART === 'play') {
    const [k, n] = (process.env.SHARD || '0/1').split('/').map(Number); await p.evaluate(() => ZH.rwShow()); await p.waitForSelector('#rwBox [data-m^="p."]'); await p.click('[data-p="s.beans"]');
    await p.waitForFunction(() => window.ZH && ZH.rwTown && ZH.rwTown() && ZH.S.sc && ZH.S.sc.cur, null, { timeout: 100000 }); await p.waitForTimeout(2500); const save = await p.evaluate(() => localStorage.zombieHavenR1_s3.length + ':' + JSON.parse(localStorage.zombieHavenR1_s3).time);
    const ids = (await p.evaluate(() => ZH.rwStory().filter((m) => m.run).map((m) => m.id))).filter((x, i) => i % n === k && (!process.env.ONLY || process.env.ONLY.split(',').includes(x)));
    for (const id of ids) { p.errs.length = 0; const seen = new Set(); let end = false, last = '', shot = 0;
      await p.evaluate((i) => { ZH.rwClose(); ZH.rwPage(i); }, id); await p.click('#rwGo');
      for (let t = 0; t < 60 && !end; t++) { await p.waitForTimeout(450);
        const r = await p.evaluate(() => { const S = ZH.S, vis = (e) => e && e.getBoundingClientRect().height > 0, out = [], bx = document.getElementById('rwBox'); if (bx) return { end: bx.dataset.pg };
          const M = document.getElementById('eventModal'); if (M.innerHTML) { out.push('card:' + M.innerText.replace(/\s+/g, ' ').slice(0, 160)); const B = [...M.querySelectorAll('button:not(:disabled)')]; if (B.length) setTimeout(() => B[0].isConnected && B[0].click(), 600); }
          const lv = document.getElementById('lvBox'); if (lv) { out.push('call:' + lv.innerText.replace(/\s+/g, ' ').slice(0, 60)); const y = document.getElementById('lvYes'); if (y) setTimeout(() => y.click(), 500); }
          for (const e of document.querySelectorAll('#banner,#nfBox .nfC')) if (vis(e) && e.innerText.trim() && +getComputedStyle(e).opacity > .3) out.push('banner:' + e.innerText.replace(/\s+/g, ' ').slice(0, 90)); if (S.cut) { out.push('scene'); if (window.__cuts = (window.__cuts || 0) + 1, window.__cuts > 8) { const k = document.getElementById('cutSkip'); if (k) k.click(); } } if (ZH.lnOpen()) { out.push('broadcast'); setTimeout(() => { const g = document.querySelector('.lnGo'); if (g) g.click(); }, 700); } if (ZH.endingOn()) { out.push('ending'); setTimeout(() => { const g = document.getElementById('enGo'); if (g) g.click(); }, 700); }
          if (ZH.menuOpenNow()) { out.push('page:' + document.getElementById('ib').innerText.replace(/\s+/g, ' ').slice(-200)); if (!ZH.S.sc.cur && !(S.hv.pend || []).length) setTimeout(() => { document.getElementById('infoPanel').classList.remove('show'); }, 900); }
          if (!ZH.menuOpenNow()) { if (S.sc && S.sc.cur) { S.sc.cur.w = Math.min(S.sc.cur.w, 1); ZH.step(60); } const q = S.sv.find((x) => x.bark && ['Marcus', 'Amy', 'Lena', 'Ben'].includes(x.name)); if (q) out.push('town:' + q.name + ': ' + String(q.bark.text || q.bark.t || '').slice(0, 60)); } if (S.sv.some((q) => q.bark)) for (const q of S.sv) if (q.bark && !(S.sc && S.sc.cur)) q.bark = null; return { out, hour: S.hour, n: S.sv.length }; });
        if (r.end) { end = r.end === id; break; } for (const x of r.out) seen.add(x); if (r.out.length && !shot && process.env.SHOTS) { shot = 1; await Q.shot(p, D + `m_${id}.png`); } }
      ok(end && seen.size > 0 && !p.errs.length, `${id}: ${seen.size + ' things, last: ' + ([...seen].pop() || '').slice(-150) }${end ? '' : ' (did not end)'} ${p.errs.join(';')}`); }
    ok(save === await p.evaluate(() => localStorage.zombieHavenR1_s3.length + ':' + JSON.parse(localStorage.zombieHavenR1_s3).time), 'the review town was never saved');
  }
  if (PART === 'open') { const keys = () => p.evaluate(() => Object.keys(localStorage).filter((k) => /^zombieHavenR1/.test(k) || k === 'zhNewName').join());
    const k0 = await keys(); await p.evaluate(() => ZH.rwShow()); await p.click('[data-p="o.phone"]'); await p.waitForSelector('#plSkip'); await p.waitForTimeout(1500); await p.click('#plSkip'); await p.waitForSelector('#rwBox'); ok(await p.$eval('#rwBox', (e) => e.dataset.pg) === 'o.phone', 'the phone opening comes back to its page');
    await p.click('#rwBk'); await p.click('[data-p="o.camp"]'); await p.waitForFunction(() => ZH.S.cut && ZH.S.cut.scene === 'camp', null, { timeout: 60000 }); await p.waitForTimeout(6000); await Q.shot(p, D + 'camp.png'); await p.waitForFunction(() => { const k = document.getElementById('cutSkip'); if (k && !document.getElementById('rwBox')) k.click(); return document.getElementById('rwBox'); }, null, { timeout: 90000, polling: 900 }).catch(async () => { await p.waitForSelector('#rwBox', { timeout: 30000 }); });
    ok(await p.$eval('#rwBox', (e) => e.dataset.pg) === 'o.camp', 'the camp comes back to its page'); ok(k0 === await keys(), 'no place taken'); }
  ok(!p.errs.length, 'no page errors ' + p.errs.join(' | ')); await b.close(); console.log(bad ? `review_check ${PART}: ${bad} FAIL` : `review_check ${PART}: all ok`); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('  FAIL ' + e.message); process.exit(1); });
