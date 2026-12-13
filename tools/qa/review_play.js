// tools/qa/review_play.js [days] — Planning chat, 13 Dec (owner's review, 00:16). Part 2 of the review's pictures: a new town started through Hello's Start
// (so the apps arrive one by one), played by the balance bot (tools/balance/ap.js) for [days] game days. A picture is taken of every card the game opens,
// before the bot answers it, and of the town at set hours; at the end every line the game said is written out.
// Pictures and words: runs/review_13dec/play_*.jpg, play_log.json, play_said.txt.   Run: ZH_NOSERVER=1 node tools/qa/review_play.js 3
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/review_13dec');
const DAYS = +(process.argv[2] || 3); const AP = fs.readFileSync(path.join(__dirname, '../balance/ap.js'), 'utf8'); const log = []; let n = 0;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'BUILD_TAG, closeP' });
  const shot = async (name) => { n++; const f = `play_${String(n).padStart(3, '0')}_${name}.jpg`; await p.waitForTimeout(1300); await p.screenshot({ path: path.join(out, f), type: 'jpeg', quality: 78, timeout: 200000 }).catch((e) => console.log('shot fail', e.message.slice(0, 60)));
    const t = await p.evaluate(() => { const m = document.getElementById('eventModal'); const nf = document.getElementById('nfBox'); return { day: ZH.S.day, hour: ZH.S.hour, lvl: ZH.S.lvl, card: m ? m.innerText.replace(/\n{2,}/g, '\n').slice(0, 900) : '', notif: nf ? nf.innerText.replace(/\n{2,}/g, '\n').slice(0, 300) : '' }; }); log.push({ f, ...t }); console.log(f, `d${t.day} ${Math.floor(t.hour)}h`, '|', (t.card || t.notif).replace(/\n/g, ' / ').slice(0, 300)); fs.writeFileSync(path.join(out, 'play_log.json'), JSON.stringify(log, null, 1)); };
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(900);
  await p.click('#ptPick'); await p.waitForTimeout(400); await p.click('#plSkip'); await p.waitForTimeout(400);
  for (let k = 0; k < 4; k++) { await p.click('#hlGo', { noWaitAfter: true }); await p.waitForTimeout(300); }
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 200000 }); await p.waitForTimeout(2500);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await p.waitForTimeout(2500);
  await shot('after_the_opening'); await p.waitForTimeout(4000); await shot('first_seconds');
  await p.evaluate(AP); let lastCard = '', lastNotif = '';
  const look = async (tag) => { const s = await p.evaluate(() => { const m = document.getElementById('eventModal'); const nf = document.getElementById('nfBox'); return { c: m ? m.innerText.trim().slice(0, 200) : '', nf: nf ? nf.innerText.trim().slice(0, 120) : '' }; });
    if (s.c && s.c !== lastCard) { lastCard = s.c; await shot('card'); } else if (s.nf && s.nf !== lastNotif && n < 150) { lastNotif = s.nf; await shot('notif'); } if (!s.c) lastCard = ''; };
  const at = { '1:9': 1, '1:12': 1, '1:17': 1, '1:20': 1, '1:22': 1, '2:2': 1, '2:6': 1, '2:8': 1, '2:11': 1, '2:21': 1, '3:9': 1, '3:22': 1 };
  for (let d = 0; d < DAYS; d++) for (let h = 0; h < 24; h++) {
    for (let k = 0; k < 4; k++) { await p.evaluate(() => { for (let i = 0; i < 5; i++) { ZH.step(50); ZH.tripUpdate(); AP.tick(); } }); await look(); }
    const s = await p.evaluate(() => ({ d: ZH.S.day, h: Math.floor(ZH.S.hour) })); if (at[s.d + ':' + s.h] || (s.d > 3 && s.h === 10)) await shot(`town_d${s.d}_${s.h}h`);
    await p.evaluate(() => AP.hour()); }
  const said = await p.evaluate(() => ({ log: (ZH.S.log || []).map((l) => typeof l === 'string' ? l : `d${l.d || ''} ${l.t || l.text || JSON.stringify(l).slice(0, 200)}`), hv: ZH.S.hv || null, nf: (window.NF && NF.list || []).map((x) => `${x.title}: ${x.body}`), day: ZH.S.day, lvl: ZH.S.lvl, pop: ZH.S.sv.length, built: AP.built }));
  fs.writeFileSync(path.join(out, 'play_said.json'), JSON.stringify(said, null, 1)); console.log('end', said.day, said.lvl, said.pop, 'log lines', said.log.length, 'errs', p.errs.slice(0, 3));
  await b.close(); })();
