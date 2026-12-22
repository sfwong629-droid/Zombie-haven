// tools/qa/chat2_check.js — 3D.539 (W322; owner, 15 Dec: "I want you to enhance and review the texting in the group chat too ... Yes, build it").
// The Haven chat as real texts, played in REAL time (window.ZH_HVSLOW = 1: the tests otherwise land a burst at once), at three phone sizes:
//  - 17 Dec: the opener waits until you open the chat (one notification, a head with Open; shut half way, the rest waits); then it opens with Ben handing the phone back (the group line, the roll call), the ask comes after its line before it ("First job. Water."), one notification for
//    the whole opener, never one per text; typing dots show while a text is on its way; the chat head shows the ask ("Well's dry...") with how? and Show me, and it
//    stays the ask when Lena's answers land after it; Show me still rings Build (a ring on the Build icon, the head gone);
//  - how? gives the steps in Ben's own voice and a snip; on it gets Marcus's thumb under it; a goal done brings the reactions, then the grey tick;
//  - the next ask is its own message, the level lock is its own message ("Not yet. Haven level 2 first."); the queue is saved (S.hv.pend) and a past burst needs no dots;
//  - the chat keeps 240 texts; the day 2 echoes of the run's choice come only when S.story.bittenMan is set, and Marcus answers Lena;
//  - the four voices of the game-made texts (paper, phone) are the table's.
// Pictures (390x844): runs/ui_samples/chat2_01_open.png .. chat2_06_morning.png; tools/qa/chat2_sheet.py joins them into chat2_sheet.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
(async () => { const b = await Q.launch();
  for (const [n, w, h] of sizes) {
    const p = await Q.page(b, { w, h, look: '', expose: 'cardOpen, hv, ui, closeP, showMessages, hvSend, hvDone, hvOpen, hvDusk, hvBurst, hvFlush, hvLog, showHaven, tutTick, hvHead, hvEchoTick, appInstall, madeIt, NF, HV, HV_ECHO, hvPump, hvVoice, HV_PAPER, HV_PHONE' });
    await p.addInitScript(() => { window.ZH_HVSLOW = 1; });
    await Q.newGame(p); if (n === 'phone') await p.addStyleTag({ content: 'html.phone .hvThread .txB { animation: none !important; }' });   /* the cloud draws a frame a second: a text sliding in would be caught half way in a picture */
    const shot = async (f) => { if (n !== 'phone') return; for (let k = 0; k < 4; k++) { await tips(); await Q.clearCards(p); await p.waitForTimeout(200); await Q.shot(p, path.join(out, f)); if (!await p.evaluate(() => !!document.querySelector('#eventModal .evBox'))) return; } };   /* a game card (a new zombie) may cover it: again */
    const tips = async () => { for (let k = 0; k < 3; k++) { await p.evaluate(() => { const g = [...document.querySelectorAll('#eventModal button')].find((x) => /got it|later|ok\b/i.test(x.textContent)); if (g) g.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); } };
    const texts = () => p.evaluate(() => ZH.S.hv.msgs.map((m) => m.w + ': ' + m.t));
    const st = (f) => p.evaluate(f);
    /* a new town, tips on, nothing sent yet */
    await p.evaluate(() => { const S = ZH.S; S.introOff = false; S.hvOff = 0; S.tut = {}; S.stage = 0; S.hv = null; S.sc2 = null; ZH.NF.list.length = 0; });   /* 16 Dec: the chat on its own, without the opening's Day 1 scenes (opening2_check plays those) */ await tips();
    await p.evaluate(() => { ZH.tutTick(); ZH.ui(); });
    /* 17 Dec: the opener waits for you. Only the group line lands; one notification and the chat head ask you in */
    const seen = new Set(); for (let k = 0; k < 30; k++) { await Q.clearCards(p); (await st(() => ZH.NF.list.filter((x) => x.hv).map((x) => x.body + '|' + x.at))).forEach((x) => seen.add(x)); await p.waitForTimeout(200); }   /* a notification goes after a few seconds; it waits while a game card (a new zombie) is up */
    let a = await st(() => ({ n: ZH.S.hv.msgs.length, w: ZH.S.hv.msgs.map((m) => m.w), pend: ZH.S.hv.pend.length, nf: ZH.NF.list.filter((x) => x.hv).map((x) => x.body), hd: (document.querySelector('#hvHead .hvHt .t') || {}).innerText || '', open: !!document.getElementById('hvOpenB') }));
    ok(a.pend > 8 && a.n <= 1 && a.w.every((w) => w === 'note'), `${n}: nothing is said until the chat is open: ${JSON.stringify(a)}`);
    ok(seen.size === 1 && /added you/.test([...seen][0]), `${n}: one notification asks you in: ${JSON.stringify([...seen])}`);
    ok(/added you/.test(a.hd) && a.open, `${n}: the chat head says Ben added you, with Open: ${JSON.stringify(a)}`);
    await shot('chat2_00_waiting.png');
    await p.evaluate(() => document.getElementById('hvOpenB').click()); await p.waitForTimeout(400);
    a = await st(() => ({ head: !!document.getElementById('hvHead'), rows: document.querySelectorAll('#ib .txB.them:not(.txTy)').length, dots: !!document.querySelector('#ib .txTy') }));
    ok(!a.head && a.rows === 0 && a.dots, `${n}: Open shows the thread empty but for the group line, someone already typing: ${JSON.stringify(a)}`);
    await shot('chat2_00b_typing.png');
    await p.waitForTimeout(1900);
    a = await st(() => ({ dots: !!document.querySelector('#ib .txTy'), rows: document.querySelectorAll('#ib .txB.them:not(.txTy)').length, nf: ZH.NF.list.filter((x) => x.hv).length }));
    ok(a.rows >= 1 && a.rows < 6, `${n}: the texts come in while you watch: ${JSON.stringify(a)}`);
    let sawDots = a.dots; for (let k = 0; k < 14 && !sawDots; k++) { await p.waitForTimeout(250); sawDots = await st(() => !!document.querySelector('#ib .txTy')); } ok(sawDots, `${n}: typing dots show while a text is on its way`);
    await p.waitForTimeout(3000);
    /* shut it half way: the rest waits */
    await p.evaluate(() => ZH.closeP()); await p.waitForTimeout(2600); const m0 = await st(() => ZH.S.hv.msgs.length); await p.waitForTimeout(3000);
    a = await st(() => ({ n: ZH.S.hv.msgs.length, pend: ZH.S.hv.pend.length, hd: (document.querySelector('#hvHead .hvHt .t') || {}).innerText || '' }));
    ok(a.n === m0 && a.pend > 0 && /added you/.test(a.hd), `${n}: shut half way, the rest waits and the head asks you back: ${JSON.stringify(a)} (was ${m0})`);
    await p.evaluate(() => ZH.showHaven());
    for (let k = 0; k < 60; k++) { if (!await st(() => ZH.S.hv.pend.length)) break; await p.waitForTimeout(500); }
    await shot('chat2_01_open.png');
    a = await st(() => ({ nf: ZH.NF.list.filter((x) => x.hv).length }));
    ok(a.nf <= 1, `${n}: no more notifications while the chat is open: ${a.nf}`);
    await p.evaluate(() => { ZH.closeP(); ZH.ui(); });   /* the ask came in while the chat was open: it waits over the town once it is shut */
    let T = await texts(); const iAsk = T.indexOf("Ben: The well's dry. Can we build a rain barrel?");
    ok(T[0] === "Marcus: You got us out of there. So you tell us what we do next." && T[1].startsWith('Ben: My uncle kept an old wind-up charger.') && T[2] === 'note: Ben created the group "The Haven"' && T[3] === "Ben: Okay, your phone's at forty percent. Try not to drop it again 🙂" && T.includes("Ben: Me too! I'm in the barn."), `${n}: the chat opens with Ben handing the phone back: ${JSON.stringify(T.slice(0, 5))}`);
    ok(iAsk > 0 && T[iAsk - 1] === "Marcus: The first thing we need is water." && T[iAsk + 1] === "Lena: good idea. it rains all the time out here" && T[iAsk + 2] === "Ben: That's the one thing this farm was always good for 😅", `${n}: the ask has its line before it and the answers after it: ${JSON.stringify(T.slice(iAsk - 1, iAsk + 3))}`);
    ok(await st(() => !ZH.S.hv.msgs.some((m) => m.w === 'Ben' && /Well's dry/.test(m.t) && /barrel under the gutter would do\.\S/.test(m.t))), `${n}: the ask is on its own`);
    await p.evaluate(() => { ZH.closeP(); ZH.ui(); }); await tips(); await p.waitForTimeout(400);
    const hd = await st(() => { const e = document.getElementById('hvHead'); if (!e) return null; const r = e.getBoundingClientRect(), d = document.getElementById('lmenu').getBoundingClientRect(); return { t: e.querySelector('.hvHt .t').innerText.split('\n')[0], bs: [...e.querySelectorAll('button')].map((x) => [x.innerText.trim(), Math.round(x.getBoundingClientRect().height)]), above: r.bottom <= d.top, inside: r.left >= 0 && r.right <= innerWidth }; });
    ok(hd && hd.t === "The well's dry. Can we build a rain barrel?" && hd.above && hd.inside && hd.bs.some((x) => x[0] === 'Show me') && hd.bs.some((x) => x[0] === 'how?') && hd.bs.every((x) => x[1] >= 44), `${n}: the chat head shows the ask, not the last text: ${JSON.stringify(hd)}`);
    await shot('chat2_02_ask.png');
    await tips(); await p.evaluate(() => document.getElementById('hvShowB').click()); await p.waitForTimeout(300); await tips(); await p.evaluate(() => ZH.ui()); await p.waitForTimeout(250);
    const rg = await st(() => { const r = document.getElementById('hvRing'), b = document.querySelector('#mBuild .dkI') || document.getElementById('mBuild'); if (!r) return null; const a = r.getBoundingClientRect(), c = b.getBoundingClientRect(); return { cx: Math.round(a.left + a.width / 2 - (c.left + c.width / 2)), cy: Math.round(a.top + a.height / 2 - (c.top + c.height / 2)), head: !!document.getElementById('hvHead') }; });
    ok(rg && Math.abs(rg.cx) <= 2 && Math.abs(rg.cy) <= 2 && !rg.head, `${n}: Show me still rings Build: ${JSON.stringify(rg)}`);
    await shot('chat2_03_showme.png');
    /* how? and on it */
    await p.evaluate(() => { ZH.S.hvShow = null; ZH.showHaven(); }); await p.waitForTimeout(300); await p.click('#hvHow2'); await p.waitForTimeout(500);
    for (let k = 0; k < 30; k++) { if (!await st(() => ZH.S.hv.pend.length)) break; await p.waitForTimeout(400); }
    T = await texts(); ok(T.includes("Ben: Tap Build, then Rain Barrel.") && T.includes("Ben: Put it inside the fence. We'll carry the wood.") && T.includes('snip: build|barrel|inside the fence') && T.includes('me: how?'), `${n}: how? gives the steps in Ben's voice: ${JSON.stringify(T.slice(-5))}`);
    ok(await st(() => !document.getElementById('hvHow2') && !!document.getElementById('hvOn')), `${n}: how? is not offered twice; on it is`);
    await p.click('#hvOn'); await p.waitForTimeout(1600); await p.evaluate(() => ZH.showHaven()); await p.waitForTimeout(400);
    ok(await st(() => { const r = [...document.querySelectorAll('#ib .hvMe')].pop(); return !!r && /on it/.test(r.innerText) && !!r.querySelector('.hvRx'); }), `${n}: on it gets Marcus's thumb`);   /* (the game swaps 👍 for its own icon: no text) */
    /* done: the reactions, then the grey tick; the next ask */
    await p.evaluate(() => { ZH.closeP(); ZH.hvDone('start'); }); for (let k = 0; k < 30; k++) { if (!await st(() => ZH.S.hv.pend.length)) break; await p.waitForTimeout(300); }
    T = await texts(); const iD = T.indexOf("Ben: The barrel's up! Now we just need some rain 😅"); ok(iD > 0 && T[iD + 1] === "Marcus: Nice work. That's one less thing to worry about." && T[iD + 2] === 'sys: ✓ Water', `${n}: a goal done: ${JSON.stringify(T.slice(-3))}`);
    await p.evaluate(() => { ZH.S.stage = 1; ZH.tutTick(); }); for (let k = 0; k < 40; k++) { if (!await st(() => ZH.S.hv.pend.length)) break; await p.waitForTimeout(300); }
    ok(await st(() => (document.querySelector('#hvHead .hvHt .t') || { innerText: '' }).innerText.split('\n')[0] === "there's three zombies at the fence. i'll take two"), `${n}: the head shows Lena's ask`);
    await p.evaluate(() => ZH.showHaven()); await p.waitForTimeout(400); await shot('chat2_04_walkers.png');
    T = await texts(); const iF = T.indexOf("Lena: there's three zombies at the fence. i'll take two"); ok(iF > 0 && T[iF - 1] === "Lena: guys!!" && T[iF + 1] === "Marcus: I'll get the third one.", `${n}: the walkers exchange: ${JSON.stringify(T.slice(iF - 1, iF + 2))}`);
    await p.evaluate(() => { ZH.closeP(); ZH.ui(); }); await p.waitForTimeout(300);
    /* reactions: Grow Food done */
    await p.evaluate(() => { const H = ZH.S.hv; H.cur = 'Grow Food'; H.doneK = {}; ZH.hvDone('Grow Food', '+ something'); }); for (let k = 0; k < 40; k++) { if (!await st(() => ZH.S.hv.pend.length)) break; await p.waitForTimeout(300); }
    ok(await st(() => { const m = ZH.S.hv.msgs.find((x) => x.t === "The first garden is planted 🌱"); return !!m && m.r && m.r[0][0] === 'Marcus' && m.r[0][1] === '👍'; }), `${n}: Marcus's thumb on Ben's first bed (hvReact)`);
    await p.evaluate(() => ZH.showHaven()); await p.waitForTimeout(400); await shot('chat2_05_reactions.png');
    ok(await st(() => !!document.querySelector('#ib .hvRx')), `${n}: the emoji tag shows under the text`);
    /* the level lock: its own message */
    await p.evaluate(() => { ZH.closeP(); const H = ZH.S.hv; H.cur = null; ZH.hvSend('Grow the Camp', ' It opens at Haven level 2: get there first.'); ZH.hvFlush(); });
    T = await texts(); ok(T.includes("Marcus: If we're staying, we need a proper building. Let's upgrade the camp.") && T.includes("Marcus: We can't do it yet, though. We need to reach Haven level 2 first.") && !T.some((x) => /let's stay\. It opens/.test(x)), `${n}: the level lock is its own message`);
    /* an app installing */
    await p.evaluate(() => { ZH.S.apps = ['build', 'town', 'more', 'explore']; ZH.appInstall('people'); }); for (let k = 0; k < 40; k++) { if (!await st(() => ZH.S.hv.pend.length)) break; await p.waitForTimeout(300); }
    T = await texts(); const iP = T.findIndex((x) => x.startsWith('app: people|')); ok(iP > 2 && T[iP - 2] === "Lena: i put the people app on your phone. it shows what everyone's doing" && T[iP - 1] === "Lena: so you can stop asking me where marcus is" && T[iP + 1] === "Marcus: I'm at the fence. I'm always at the fence.", `${n}: an app arrives with its texts: ${JSON.stringify(T.slice(iP - 2, iP + 2))}`);
    await p.evaluate(() => ZH.showHaven()); await p.waitForTimeout(400); await shot('chat2_06_app.png');
    /* the first morning */
    await p.evaluate(() => { ZH.closeP(); const S = ZH.S; S.made = 0; S.day = 2; S.hour = 6; ZH.madeIt(3); }); await tips(); await Q.clearCards(p);
    for (let k = 0; k < 60; k++) { if (!await st(() => ZH.S.hv.pend.length)) break; await p.waitForTimeout(300); }
    T = await texts(); const iM = T.indexOf('Lena: we made it.'); ok(iM > 0 && T[iM + 2] === "Lena: don't look at my hair in this lol" && T[iM + 3] === "Marcus: We made it through the night. Good work, everyone." && T[iM + 8] === "Ben: No coffee, sorry 😅 Only tea.", `${n}: the first morning: ${JSON.stringify(T.slice(iM, iM + 9))}`);
    await p.evaluate(() => ZH.showHaven()); await p.waitForTimeout(400); await p.waitForTimeout(600); await shot('chat2_07_morning.png');
    /* the thread fits the screen */
    ok(await st(() => { const L = document.querySelector('#ib .txList').getBoundingClientRect(); return [...document.querySelectorAll('#ib .txB, #ib .hvRx')].every((e) => { const r = e.getBoundingClientRect(); return r.width === 0 || (r.left >= 0 && r.right <= innerWidth + 1); }); }), `${n}: every text and tag is inside the screen`);
    /* storage: 240 */
    await p.evaluate(() => { for (let i = 0; i < 300; i++) ZH.hvLog('Lena', 'filler ' + i); }); ok(await st(() => ZH.S.hv.msgs.length === 240), `${n}: the chat keeps 240 texts`);
    /* the queue is saved: a closed game goes on from there */
    ok(await st(() => { ZH.hvBurst([['Ben', 'one'], ['Ben', 'two']]); const k = JSON.parse(JSON.stringify(ZH.S.hv)); return Array.isArray(k.pend) && k.pend.length === 2; }), `${n}: the queue is part of the save`);
    await p.evaluate(() => ZH.hvFlush());
    /* Day 2 echoes */
    for (const [pick, want, no] of [[undefined, null, null], ['left', "Ben: I keep thinking about that man we left on the road.", "Lena: don't tell marcus i said that"], ['helped', "Marcus: I'm in this chat, Lena.", "Ben: I keep thinking about that man we left on the road."]]) {
      await tips(); await Q.clearCards(p); await p.evaluate(() => { const m = document.getElementById('eventModal'); if (m && !m.classList.contains('live')) m.innerHTML = ''; });
      const r = await p.evaluate((pick) => { const S = ZH.S, H = ZH.hv(); if (ZH.cardOpen && ZH.cardOpen()) return ['card open']; H.echo = 0; H.pend = []; S.story = pick ? { bittenMan: pick } : {}; S.day = 2; S.hour = 9; S.hvOff = 0; if (S.sc) S.sc.cur = null; const n0 = S.txN; ZH.hvEchoTick(); ZH.hvFlush(); return H.msgs.filter((m) => m.n > n0).map((m) => m.w + ': ' + m.t); }, pick);   /* (the chat is full: 240) */
      if (!want) ok(r.length === 0, `${n}: no pick, no echo: ${JSON.stringify(r)}`); else ok(r.includes(want) && !r.includes(no), `${n}: the echo of "${pick}": ${JSON.stringify(r)}`);
      if (pick === 'helped') ok(r.indexOf("Marcus: I'm in this chat, Lena.") === r.indexOf("Lena: don't tell marcus i said that") + 1, `${n}: Marcus answers Lena right after`);
    }
    /* the voices of the game-made texts */
    const v = await p.evaluate(() => ({ L: ZH.hvVoice(ZH.HV_PAPER, 'Lena')[0]('Dawson Farm'), M: ZH.hvVoice(ZH.HV_PAPER, 'Marcus')[0]('Dawson Farm'), A: ZH.hvVoice(ZH.HV_PAPER, 'Amy')[2], B: ZH.hvVoice(ZH.HV_PHONE, 'Ben')[0]('walker') }));
    ok(v.L === "we're back from Dawson Farm" && v.M === "Back from Dawson Farm. Everyone's in one piece." && v.A === "Can you scan it when you have a minute?" && v.B === 'The walker by the wall had a phone on it. Poor soul.', `${n}: four voices: ${JSON.stringify(v)}`);
    ok(!p.errs.length, `${n}: no page errors: ${p.errs.slice(0, 2).join(' | ')}`);
    await p.close();
  }
  await b.close(); console.log(bad ? `chat2_check: ${bad} FAILED` : 'chat2_check: all passed'); process.exit(bad ? 1 : 0);
})();
