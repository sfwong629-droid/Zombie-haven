// tools/qa/night_play_check.js — ideas 1 and 5 of 51-HANDS-ON-PLAY.md (owner, 19 Dec 2026: "One is okay"; on the call: "Let's do it").
// Level 9 test town, the real game, on three phone sizes:
//  1. the field after the fight: at night a dropped bag stays lying (nobody goes for it); a tap on it picks it up with the bags close by;
//     a bag with a zombie right next to it can't be tapped; by day an idle survivor still fetches a bag;
//  2. the night shift: at night the Workshop (or Workbench) starts a job, the moon ring fills, the bubble waits; a tap gives the
//     research and the next job starts; by day no job starts.
// Pictures runs/ui_samples/night_{bags,shift}_<w>.png. ZH_NOSERVER=1 to serve itself. Exit 0 ok, 1 failed.
const Q = require('./lib'), path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const SIZES = [[390, 844], [375, 667], [430, 932]];
(async () => { const b = await Q.launch(); const bad = [], res = {};
  for (const [w, h] of SIZES) {
    const p = await Q.page(b, { w, h, expose: 'hitBag, tapBag, dropBag, collectNight, NIGHT_SHIFT, project, OPTS, applyLook, saveOpts, centerOn, cam' });
    await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForSelector('#tTT', { timeout: 120000 });
    await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 150000 });
    await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
    await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); ZH.S.z.length = 0; ZH.S.bags = []; ZH.S.hour = 23; ZH.S.bagHint = 1; ZH.S.nsHint = 1; });
    const r = {};
    // close ordinary cards and any radio call (Refuse), which would pause the town and take the taps
    const clear = async () => { await Q.clearCards(p); await p.evaluate(() => { for (let i = 0; i < 4; i++) { const b = document.querySelector('#eventModal .clBox button'); if (!b) break; b.click(); } }); await p.waitForTimeout(300); await Q.clearCards(p); };
    // the screen point of a world spot, as a page click point
    const click = async (wx, wy, lift = 6) => { const pt = await p.evaluate(([x, y, lift]) => { const c = document.getElementById('game'), q = ZH.project(x, y), rc = c.getBoundingClientRect(); return { x: rc.left + q.x, y: rc.top + q.y - lift }; }, [wx, wy, lift]); await p.mouse.click(pt.x, pt.y); await p.waitForTimeout(400); };
    // 1. bags at night
    const spot = await p.evaluate(() => { const B = ZH.Wd.BUILD, x = (B.x0 + B.x1) / 2 + .5, y = (B.y0 + B.y1) / 2 + .5; ZH.centerOn(x, y, 1.3); for (const q of ZH.S.sv) if (Math.hypot(q.w.x - x, q.w.y - y) < 3) q.w = { x: x + 6, y: y + 6 }; ZH.dropBag({ x, y }, 2, null); ZH.dropBag({ x: x + .6, y: y + .2 }, 1, null); ZH.dropBag({ x: x - 3, y: y + 2 }, 1, null); const G = ZH.S.bags; G[0].w = { x, y }; G[1].w = { x: x + .6, y: y + .2 }; G[2].w = { x: x - 3, y: y + 2 }; return { x, y }; });   /* set where they lie: a drop is tossed a random way */
    await p.waitForTimeout(5000); await clear(); await Q.shot(p, path.join(out, `night_bags_${w}.png`));
    const bags = () => p.evaluate(() => ZH.S.bags.filter((b) => !b.opened).map((b) => ({ x: b.w.x, y: b.w.y })));
    r.lyingAfter5s = (await bags()).length; const mat0 = await p.evaluate(() => ZH.S.mat);
    const first = (await bags()).sort((a, c) => Math.hypot(a.x - spot.x, a.y - spot.y) - Math.hypot(c.x - spot.x, c.y - spot.y))[0];
    await clear(); await p.evaluate(() => { ZH.S.z.length = 0; }); await click(first.x, first.y); r.leftAfterTap = (await bags()).length; r.matGain = Math.round((await p.evaluate(() => ZH.S.mat)) - mat0);
    r.guarded = await p.evaluate(() => { const B = ZH.S.bags.find((b) => !b.opened); ZH.S.z.push({ type: 'walker', hp: 10, max: 10, w: { x: B.w.x + .4, y: B.w.y }, mode: 'idle' }); ZH.tapBag(B); const still = !B.opened; ZH.S.z.length = 0; return still; });
    // by day an idle survivor fetches it
    // by day: someone goes for it, and once it has lain 1.5 hours of daylight it is counted as swept up (the cloud browser runs the game slowly, so the clock is moved on)
    await clear(); await p.evaluate(() => { ZH.S.hour = 10; }); let goer = false; for (let i = 0; i < 25 && !goer; i++) { await p.waitForTimeout(1000); if (i % 5 === 4) await clear(); goer = await p.evaluate(() => { ZH.S.hour = 10; const B = ZH.S.bags.find((b) => !b.opened); return !B || ZH.S.sv.some((q) => q.mode === 'loot' && q.lootId === B.id); }); } r.dayGoer = goer;
    await p.evaluate(() => { for (const b of ZH.S.bags) if (!b.opened) b.dayT = 1499; }); let fetched = false; for (let i = 0; i < 40 && !fetched; i++) { await p.waitForTimeout(1000); await p.evaluate(() => { ZH.S.hour = 10; }); fetched = (await bags()).length === 0; } r.dayFetched = fetched;
    // 2. the night shift
    const nb = await p.evaluate(() => { ZH.S.hour = 22; const b = ZH.world.buildings.find((b) => ZH.NIGHT_SHIFT[b.type] && b.staff && ZH.NIGHT_SHIFT[b.type].res === 'rp') || ZH.world.buildings.find((b) => ZH.NIGHT_SHIFT[b.type] && b.staff); if (!b) return null; ZH.centerOn(b.x + b.w / 2, b.y + b.h / 2, 1.3); return { type: b.type, i: ZH.world.buildings.indexOf(b) }; });
    if (!nb) { bad.push(w + ': no night-shift building with a worker in the test town'); await p.close(); continue; }
    await p.waitForTimeout(2500); await clear(); r.started = await p.evaluate((i) => !!ZH.world.buildings[i].ns, nb.i);
    await p.evaluate((i) => { const n = ZH.world.buildings[i].ns; if (n) n.t = n.T * .45; }, nb.i); await p.waitForTimeout(600); await Q.shot(p, path.join(out, `night_shift_ring_${w}.png`));
    await clear(); await p.evaluate((i) => { const n = ZH.world.buildings[i].ns; if (n) n.t = 1; }, nb.i); await p.waitForTimeout(1200);
    r.dbg = await p.evaluate((i) => { const b = ZH.world.buildings[i], m = document.getElementById('eventModal'); return { ns: b.ns, staff: b.staff && b.staff.mode, modal: !!(m && m.innerHTML.trim()), pn: document.getElementById('infoPanel').className }; }, nb.i); await Q.shot(p, path.join(out, `night_shift_${w}.png`));
    r.ready = await p.evaluate((i) => !!(ZH.world.buildings[i].ns && ZH.world.buildings[i].ns.ready), nb.i);
    const rp0 = await p.evaluate(() => ZH.S.rp || 0), bub = await p.evaluate((i) => { const c = ZH.world.buildings[i]._ns, cv = document.getElementById('game'), rc = cv.getBoundingClientRect(); return c ? { x: rc.left + c.x, y: rc.top + c.y } : null; }, nb.i);
    for (let k = 0; k < 3; k++) { await clear(); const c = await p.evaluate((i) => { const c = ZH.world.buildings[i]._ns, cv = document.getElementById('game'), rc = cv.getBoundingClientRect(); return c && c.ready ? { x: rc.left + c.x, y: rc.top + c.y } : null; }, nb.i); if (!c) break; await p.mouse.click(c.x, c.y); await p.waitForTimeout(500); if ((await p.evaluate(() => ZH.S.rp || 0)) > rp0) break; }   /* a radio call can pop up over it: close it and tap again */
    r.rpGain = Math.round(((await p.evaluate(() => ZH.S.rp || 0)) - rp0) * 10) / 10; r.want = await p.evaluate((t) => ZH.NIGHT_SHIFT[t].n, nb.type);
    await p.waitForTimeout(800); r.nextStarted = await p.evaluate((i) => !!(ZH.world.buildings[i].ns && !ZH.world.buildings[i].ns.ready), nb.i);
    r.dayNoJob = await p.evaluate(async (i) => { const b = ZH.world.buildings[i]; ZH.S.hour = 10; b.ns = null; await new Promise((ok) => setTimeout(ok, 1500)); return !b.ns; }, nb.i);
    res[w] = r; const e = (m) => bad.push(w + ': ' + m);
    if (r.lyingAfter5s !== 3) e('at night the bags did not stay lying (' + r.lyingAfter5s + ' of 3)'); if (r.leftAfterTap !== 1) e('a tap did not pick up the bag and its neighbour (' + r.leftAfterTap + ' left)');
    if (r.matGain < 3) e('the tap gave ' + r.matGain + ' scrap, not 3'); if (!r.guarded) e('a bag next to a zombie was picked up'); if (!r.dayGoer) e('by day nobody went for the last bag'); if (!r.dayFetched) e('by day the last bag was never swept up');
    if (!r.started) e('no night job started at 22:00'); if (!r.ready) e('the job did not finish'); if (r.rpGain !== r.want) e('the bubble gave ' + r.rpGain + ' research, not ' + r.want);
    if (!r.nextStarted) e('the next job did not start after the tap'); if (!r.dayNoJob) e('a job started by day');
    if (p.errs && p.errs.length) e('page errors: ' + p.errs.slice(0, 3).join(' | ')); await p.close();
  }
  console.log(JSON.stringify(res)); console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: bags lie at night and a tap picks them up; the night shift runs, waits for a tap and gives its research; nothing by day');
  await b.close(); process.exit(bad.length ? 1 : 0);
})();
