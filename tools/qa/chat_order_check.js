// tools/qa/chat_order_check.js — W331 (owner, 23 Dec, a screenshot of Messages: "This sentence shouldn't be part of this message or in this order.
// Why would she say that after we have a cook and then talk about something else."). One conversation at a time in The Haven, in REAL time (ZH_HVSLOW):
//  - the owner's case: a Cook joins in the middle of the talk about the bodies (scene rot); the cook's two texts land after the scene's last line;
//  - the same with the chat open (the clock stands still there): the rest of the scene comes in with typing dots, then the cook, then the answer to how?;
//  - a scene that starts while texts are on their way waits for them;
//  - every scene of the game with a text sent in its middle: the scene's lines stay together.
// On an old build (ZH_OVERRIDE="js/game.js=<old game.js>") the first and the last must fail. Picture: runs/ui_samples/chat_order.png
const Q = require('./lib'); const path = require('path'); let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', dsf: 2, expose: 'SCENES, scStart, scTick, scStore, hv, hvBurst, hvFlush, chatTip, TIP_SAY, hvSend, showHaven, closeP, hvIsOpen, cardOpen, phoneOn' });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); await p.addInitScript(() => { window.ZH_HVSLOW = 1; });
  await Q.newGame(p); await p.evaluate(() => { ZH.hvFlush(); ZH.closeP(); window.requestAnimationFrame = () => 0; });   /* the town stands still: only this check moves the scenes (and no card or tutorial ask comes in between) */ await p.waitForTimeout(500);
  /* the game's own cards and tutorial asks are kept out of the way; lines() are the texts since the mark */
  const quiet = () => p.evaluate(() => { for (let i = 0; i < 6 && ZH.cardOpen(); i++) { const x = document.querySelector('#eventModal .evBox button'); if (!x) break; x.click(); } });
  const reset = async () => { await quiet(); await p.evaluate(() => { const S = ZH.S; ZH.closeP(); S.z.length = 0; S.tut = { camp: 1, start: 1, move: 1, demo: 1, gear: 1, lead: 1, fight: 1 }; S.stage = 2; S.hour = 12; S.day = 2; S.sc = { done: Object.fromEntries(Object.keys(ZH.SCENES).map((k) => [k, 1])) }; S.introOff = false; S.hvOff = 0; const H = ZH.hv(); H.opened = 1; ZH.hvFlush(); H.pend = []; window.__n = S.txN || 0; S.lvl = 2; }); };
  const lines = () => p.evaluate(() => ZH.hv().msgs.filter((m) => m.n > window.__n).map((m) => m.w + ': ' + m.t));
  const tickTo = async (id, n) => { await quiet(); return p.evaluate(([id, n]) => { const S = ZH.S; for (let k = 0; k < 400 && S.sc.cur && S.sc.cur.id === id && S.sc.cur.i < n; k++) ZH.scTick(); }, [id, n]); };
  const settle = async (ms = 25000) => { for (let t = 0; t < ms; t += 250) { await quiet(); const d = await p.evaluate(() => { for (let k = 0; k < 8; k++) ZH.scTick(); return !(ZH.S.sc.cur || (ZH.hv().pend || []).length); }); if (d) break; await p.waitForTimeout(250); } };
  const cook = 'Lena: we have a COOK', rotEnd = 'Ben: Not near the garden, please 🌱';

  await reset(); await p.evaluate(() => { delete ZH.S.sc.done.rot; ZH.scStart('rot'); }); await tickTo('rot', 4);
  await p.evaluate(() => ZH.chatTip(ZH.TIP_SAY['job:Cook'])); await p.waitForTimeout(3500); await settle(); let L = await lines();
  ok(L.length > 9, `the talk about the bodies and the cook were both told: ${L.length}`);
  ok(L.indexOf(rotEnd) >= 0 && L.indexOf(cook) === L.indexOf(rotEnd) + 1 && /canteen/.test(L[L.indexOf(cook) + 1]), `the owner's case: the cook comes after the bodies: ${JSON.stringify(L.slice(3))}`);

  await reset(); await p.evaluate(() => { delete ZH.S.sc.done.rot; ZH.scStart('rot'); }); await tickTo('rot', 4);
  await p.evaluate(() => { ZH.showHaven(); ZH.chatTip(ZH.TIP_SAY['job:Cook']); }); let dots = false; const open = await p.evaluate(() => ZH.hvIsOpen());
  for (let k = 0; k < 160; k++) { await quiet(); const s = await p.evaluate(() => ({ d: !!document.querySelector('#ib .txTy'), e: !(ZH.S.sc.cur || (ZH.hv().pend || []).length) })); dots = dots || s.d; if (s.e) break; await p.waitForTimeout(200); } L = await lines();
  ok(open && dots && L.indexOf(rotEnd) > 0 && L.indexOf(cook) === L.indexOf(rotEnd) + 1 && /canteen/.test(L[L.indexOf(cook) + 1]), `the chat open and the clock standing still: the scene ends there, then the cook (dots ${dots}): ${JSON.stringify(L.slice(-4))}`);
  const rows = await p.evaluate(() => [...document.querySelectorAll('#ib .txB.them:not(.txTy)')].map((e) => e.innerText)); ok(/canteen/.test(rows[rows.length - 1]) && rows[rows.length - 3].startsWith('Not near the garden'), `the thread shows the same order: ${JSON.stringify(rows.slice(-3))}`);
  await p.waitForTimeout(600); await Q.shot(p, path.join(__dirname, '../../runs/ui_samples/chat_order.png'));

  await reset(); await p.evaluate(() => { const S = ZH.S; delete S.sc.done.rot; ZH.scStart('rot'); }); await tickTo('rot', 4);
  await p.evaluate(() => { ZH.S.hv.sent = {}; ZH.S.hv.asked = {}; ZH.S.hv.doneK = {}; ZH.S.hv.cur = null; ZH.hvSend('Research'); }); await settle(30000); L = await lines(); const iR = L.findIndex((x) => /labelling the jars/.test(x));
  ok(L.indexOf(rotEnd) > 0 && iR === L.indexOf(rotEnd) + 1, `a goal's ask waits for the scene too: ${JSON.stringify(L.slice(L.indexOf(rotEnd)))}`);

  await reset(); await p.evaluate(() => { ZH.hvBurst([['Lena', 'one'], ['Ben', 'two'], ['Amy', 'three']]); delete ZH.S.sc.done.rot; ZH.scStart('rot'); }); await settle(); L = await lines();
  ok(L.slice(0, 3).join('|') === 'Lena: one|Ben: two|Amy: three' && /the zombies we killed/.test(L[3]) && L[L.length - 1] === rotEnd, `texts already on their way land before the scene: ${JSON.stringify(L.slice(0, 5))}`);

  const ids = await p.evaluate(() => Object.keys(ZH.SCENES).filter((k) => ZH.SCENES[k].L.length > 1)); let n = 0;
  for (const id of ids) { await reset(); await p.evaluate((id) => { const S = ZH.S; delete S.sc.done[id]; if (/^bite/.test(id)) { const q = S.sv.find((x) => !/^(Lena|Marcus|Amy|Ben)\b/.test(x.name)) || S.sv[0]; S.sc.bid = q.id; S.sc.bitten = q.name.split(' ')[0]; q.fever = q.fever || { d: 1 }; } ZH.scStart(id); }, id);
    await tickTo(id, 1); const mid = await p.evaluate(() => { const m = !!ZH.S.sc.cur; ZH.hvBurst([['Lena', 'XX one'], ['Lena', 'XX two']]); return m; }); await p.waitForTimeout(300); await settle(40000); L = await lines(); const i = L.indexOf('Lena: XX one');
    if (mid) n++; ok(i >= 0 && L[i + 1] === 'Lena: XX two' && (!mid || i === L.length - 2), `scene ${id}: its ${L.length - 2} lines stay together${mid ? '' : ' (over at once)'}`); }
  ok(n > 4, `scenes met in their middle: ${n} of ${ids.length}`); ok(!errs.length, `no page errors ${errs.slice(0, 2).join(' | ')}`);
  console.log(`chat_order_check: ${bad ? bad + ' FAILED' : 'all passed'}`); await b.close(); process.exit(bad ? 1 : 0); })();
