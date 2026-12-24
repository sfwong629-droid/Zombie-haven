// tools/qa/longer_game_check.js — the longer game, step 1: what the audit of 24 Dec found, kept fixed (no server: ZH_NOSERVER=1). Exit 0 ok, 1 failed.
const Q = require('./lib.js');
(async () => { const b = await Q.launch(); let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
  const p = await Q.page(b, { w: 375, h: 667, film: true, expose: 'hordeStart, eventSchedule, dayHordeHour, repAllCard, repairAll, repWait, repNeed, allWalls, showTown, showUpgrade, saveOpts, applyLook, closeP, eventQueue, expFinish, facHour, triggerTownEvent, repAllTick, earnBanner, spawnBoss, rankConds, showEventPopup, signalReady, graceOn, trapMap' });
  const errs = []; p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 }); await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="12"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv.length, null, { timeout: 150000 }); await p.waitForTimeout(4000); await p.evaluate(() => { window.__film = 1; ZH.OPTS.look = 'phone'; ZH.OPTS.advisor = false; ZH.saveOpts(); ZH.applyLook(); });
  const r = await p.evaluate(() => { const S = ZH.S, o = {}, html = () => document.getElementById('ib').innerText, down = (n) => S.sv.forEach((q, i) => { q.hp = i < n ? 1 : q.max; q.mode = 'free'; }), reset = () => { S.z.length = 0; S.vanguard = null; S.bossOn = null; S.mobLeft = 0; S.dh = null; S.quietUntil = S.graceUntil = S.halfDownAt = 0; S.bossDay = 0; };
    /* half the town goes down at 19:00 on a boss day: no horde at 21:00, it comes a day later */
    reset(); S.nextBoss = S.day; S.nextDH = S.day + 9; S.hour = 19; down(S.sv.length); const d = S.day; ZH.eventSchedule(); S.hour = 21; ZH.eventSchedule(); o.boss = [!!S.vanguard, S.nextBoss - d];
    reset(); down(0); S.nextBoss = S.day; S.hour = 21; ZH.eventSchedule(); o.bossUsual = !!S.vanguard;
    reset(); S.nextBoss = S.day + 5; S.nextDH = S.day; S.hour = 8; ZH.eventSchedule(); o.warned = !!S.dh; down(S.sv.length); S.hour = 10; ZH.eventSchedule(); S.hour = 14; ZH.eventSchedule(); o.dayHorde = [!!S.dh, S.z.filter((z) => z.dh).length, S.nextDH - S.day];
    /* the traps are counted when the horde comes, not when the boss walks in behind it */
    reset(); down(0); S.nem = { bk: 'butcher', nm: 'Red Apron', n: 1, d: S.day, prep: {} }; const M = ZH.trapMap(); M.clear(); for (let i = 0; i < 6; i++) M.set('t' + i, { type: 'spikes', ch: 3, x: i, y: 0 }); o.nt = ZH.nemTraps(); ZH.hordeStart(); M.clear(); S.vanguard = null; ZH.spawnBoss(null, false, { mob: 20, left: 0 }); const z = S.z.find((q) => q.type === 'boss'); o.slow = !!(z && z.slow3); S.nem = null; reset();
    /* Repair all says what it waits for and can be stopped */
    const w = ZH.allWalls()[0]; w.hp = w.max * .5; for (const k of ['wood', 'stone', 'mat']) S[k] = 0; for (const x of ZH.world.buildings) x.burnt = false; S.sv.forEach((q) => { q.mode = 'free'; }); ZH.repairAll(); ZH.repAllCard(); o.rep = html(); document.getElementById('repStop').click(); o.stopped = !S.repAll;
    /* a wreck there was not enough for is mended when there is, and only then is it over */
    for (const x of ZH.allWalls()) x.hp = x.max; for (const x of ZH.world.buildings) x.hp = x.max; const wr = ZH.world.buildings.find((x) => x.type === 'barrel' || x.type === 'tent'); wr.burnt = true; for (const k of ['wood', 'stone', 'mat']) S[k] = 0; S.sv.forEach((q) => { q.mode = 'free'; }); ZH.repairAll(); o.wreck = [S.repAll, ZH.repWait()]; for (const k of ['wood', 'stone', 'mat']) S[k] = 60;
    for (let i = 0; i < 700; i++) ZH.step(1); o.wreck.push(!!wr.burnt, S.repAll);
    /* a boss night that waits never lands on a crisis night */
    reset(); S.crisis = { k: 'siege', night: S.day + 1, day0: S.day, lost: 0 }; S.nextBoss = S.day; S.graceUntil = S.day + 9; S.hour = 17; ZH.eventSchedule(); o.clash = S.nextBoss - S.crisis.night; S.crisis = null; reset();
    /* the shepherd and the Toll Collector wait for the quiet day to end */
    reset(); S.fac = S.fac || {}; S.fac.hollow = { ...(S.fac.hollow || {}), met: true, att: -10, nightAt: S.day, goneUntil: 0 }; S.quietUntil = S.day + 2; S.hour = 21; ZH.facHour(); o.shep = [S.fac.hollow.nightAt - S.day, S.z.length]; S.nextBoss = S.day + 6; const q0 = S.storyQ; S.storyQ = [{ id: 'toll3', day: S.day }]; ZH.triggerTownEvent(); o.toll = [S.z.length, S.storyQ.length]; S.storyQ = q0; reset();
    /* gifts at the last level */
    const l = S.lvl; S.lvl = 20; S.lvGifts = [{ to: 20, wpn: 'bat', job: 'Guard', l: 5 }]; ZH.showUpgrade('rank'); o.gift = !!document.getElementById('uGift'); ZH.showTown('overview'); o.town = !!document.getElementById('tUpg'); S.lvl = l; S.lvGifts = []; ZH.closeP();
    /* a town that had met every old goal is ready at once; one that had not is not */
    const adopt = (n) => { delete S.lqv; delete S.lvOld; delete S.trn; S.lq = null; S.banners = [{ route: 'civic', used: false }]; const B = ZH.world.buildings, keep = B.slice(); if (n) while (B.length < 80) B.push({ type: 'hq2', x: 0, y: 0, w: 1, h: 1, hp: 9, max: 9 }); else B.length = 3; ZH.lvAdopt(); const x = (ZH.rankConds() || []).every((c) => c.ok); B.length = 0; B.push(...keep); return x; }; o.old = [adopt(1), adopt(0)];
    /* food from a trip is in cans */
    S.eat = 'fresh'; S.tins = 5; S.food = 20; S.fPrev = 20; ZH.slFound(10); o.cans = S.tins; S.lq = null;
    S.banners = []; ZH.eventQueue.length = 0; o.civic = [ZH.earnBanner('civic', 'a'), ZH.earnBanner('civic', 'b'), ZH.earnBanner('ally', 'a'), ZH.earnBanner('ally', 'b')]; return o; });
  console.log(JSON.stringify(r).slice(0, 900));
  ok(!r.boss[0] && r.boss[1] === 1, 'half the town down at 19:00 on a boss day: the horde comes a day later'); ok(r.bossUsual, 'a town on its feet gets its boss night'); ok(r.warned && !r.dayHorde[0] && !r.dayHorde[1] && r.dayHorde[2] >= 1, 'a warned day horde turns off when half the town is down');
  ok(r.nt === 6 && r.slow, 'six traps when the horde comes slow the boss behind it'); ok(/Waiting for (scrap|wood|stone)/.test(r.rep) && r.stopped, 'Repair all says what it waits for, and stops'); ok(r.wreck[0] === 1 && /^Waiting for/.test(r.wreck[1]) && !r.wreck[2] && !r.wreck[3], 'Repair all goes back to a wreck when there is enough, then ends'); ok(r.shep[0] === 1 && !r.shep[1] && !r.toll[0] && r.toll[1] === 1, 'the shepherd and the Toll Collector wait out the quiet day'); ok(r.clash === 2, 'a boss night that waits keeps clear of a crisis night'); ok(r.gift && r.town, 'a gift can be picked at level 20'); ok(r.old[0] && !r.old[1], 'an old town that was ready stays ready'); ok(r.cans === 15, 'found food is cans'); ok(r.civic.join() === 'true,true,true,false', 'a second civic project gives its own Banner'); ok(!errs.length, 'no page errors ' + errs.slice(0, 2));
  await b.close(); console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
})();
