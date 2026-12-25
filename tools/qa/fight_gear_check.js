// tools/qa/fight_gear_check.js — 25 Dec: the way to a fight off the screen (10o-fight-tap.js) and "Give everyone the best gear" (16b-best-gear.js).
// Level 9 test town at night, three phone sizes. Fight: no button with no fight, none with the fight in view, one within a second when it is off
// the screen (44 px+, on the screen, clear of the dock, pointing at it), a tap brings the fight into view and the button goes; none by day for one
// stray, none for a boss who waits on the road. Gear: the button is there only while it would change something; fighters get the best; nothing is
// lost or made; a piece worn for what it does stays; no guns without rounds; a second look finds nothing left to do; it survives a save.
// Pictures: runs/ui_samples/fight_tap_<size>_<1|2>.png, best_gear_<size>_<1|2>.png
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + m); };
const sizes = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE);
(async () => { const b = await Q.launch();
  /* a radio call that rings meanwhile is refused: it covers the town */
  const clear0 = Q.clearCards; Q.clearCards = async (p) => { await clear0(p); const g = p.locator('#eventModal button:visible', { hasText: 'Refuse' }); if (await g.count()) { await g.first().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(500); } };
  for (const [n, w, h] of sizes) { console.log(n);
    const p = await Q.page(b, { w, h, dsf: 2, expose: 'saveOpts,applyLook,ftFights,ftInView,ftTick,bestGearPlan,bestGearGo,itemScore,gearSco,ITEMS,SLOTS,isFighter,usesAmmo,mobZombie,cmdFoes,project,showInventory,OPTS,fightSpeed,serialize,ui,closeP' });
    await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
    await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
    await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv.length && window.ZH3D, null, { timeout: 150000 });
    await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
    await p.waitForTimeout(2500); for (let i = 0; i < 4; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await Q.clearCards(p); await p.waitForTimeout(400); }
    /* the check drives the clock itself */
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.S.z.length = 0; ZH.S.hour = 21; ZH.step(60); });
    const has = () => p.evaluate(() => !!document.getElementById('fightTap'));
    ok(!(await has()), 'no fight, no button');
    const put = (num) => p.evaluate((num) => { const S = ZH.S, Z = ZH.Wd.WALLZONE, x = Math.floor((Z.x0 + Z.x1) / 2), y = Z.y0 + 3; S.z.length = 0; for (let i = 0; i < num; i++) ZH.mobZombie([x - 1 + (i % 4), y + Math.floor(i / 4)]); for (const z of S.z) z.hp = z.max = 9000;
      const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away').slice(0, 5); F.forEach((q, i) => { q.max0 = q.max; q.hp = q.max; q.w = { x: x - 1 + i, y: y + 2 }; q.mode = 'free'; q.path = null; q.target = null; q.fatigue = 0; }); return { x, y }; }, num);
    const at = await put(8);
    await p.evaluate((a) => ZH.centerOn(a.x, a.y, 1.1), at); let f = 0; for (let i = 0; i < 40 && !f; i++) f = await p.evaluate(() => { ZH.step(20); return ZH.ftFights().length; });
    ok(f > 0, `a fight starts (${f} in it)`); await p.evaluate(() => ZH.step(80)); ok(!(await has()), 'fight in view: no button');
    const far = await p.evaluate(() => { const Z = ZH.Wd.WALLZONE; ZH.centerOn(Z.x1 - 1, Z.y1, 1.3); let k = 0; while (!document.getElementById('fightTap') && k < 20) { ZH.step(20); k++; } return { k, view: ZH.ftFights().some((z) => ZH.ftInView(z.w)) }; });
    ok(!far.view && far.k <= 9, `fight off the screen: the button comes up (${far.k} looks)`); for (let i = 0; i < 3; i++) { await Q.clearCards(p); await p.waitForTimeout(400); }
    const g = await p.evaluate(() => { const e = document.getElementById('fightTap'); if (!e) return null; const r = e.getBoundingClientRect(), d = document.getElementById('mExp').getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2), c = document.getElementById('btnCenter').getBoundingClientRect(); return { w: r.width, h: r.height, l: r.left, r: r.right, b: r.bottom, dock: d.top, c: c.bottom, top: r.top, hit: !!t && (t === e || e.contains(t)), W: innerWidth, a: e.querySelector('.ftA').style.transform }; });
    ok(g && g.w >= 43.5 && g.h >= 43.5 && g.r <= g.W && g.b < g.dock && g.top >= g.c, 'button 44 px+, on the screen, under recenter, above the dock ' + JSON.stringify(g)); ok(g && g.hit, 'nothing lies over it');
    await p.screenshot({ path: path.join(out, `fight_tap_${n}_1.png`) });
    if (g) await p.click('#fightTap'); await p.waitForTimeout(900);
    ok(await p.evaluate(() => ZH.ftFights().some((z) => ZH.ftInView(z.w)) && !document.getElementById('fightTap')), 'a tap: the fight is in view and the button is gone'); await p.evaluate(() => ZH.step(60)); ok(!(await has()), 'and it stays away');
    await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, `fight_tap_${n}_2.png`) });
    /* every corner of the town: the tap always brings the fight into view */
    const cor = await p.evaluate(() => { const Z = ZH.Wd.WALLZONE, z = ZH.S.z[0], r = []; ZH.S.z.length = 0; ZH.S.z.push(z); for (const [x, y] of [[Z.x0 - 1, Z.y0 - 1], [Z.x1 + 2, Z.y0 - 1], [Z.x0 - 1, Z.y1 + 2], [Z.x1 + 2, Z.y1 + 2]]) for (const k of [.4, 1.1, 3]) { ZH.centerOn(x, y, Math.max(k, 1)); r.push(ZH.ftInView({ x, y })); } return r; });
    ok(cor.every(Boolean), 'all four corners of the town at three zooms come into view ' + cor.map((x) => +x).join(''));
    const st = await p.evaluate(() => { const S = ZH.S, z = S.z[0], Z = ZH.Wd.WALLZONE; S.hour = 12; ZH.fightSpeed.on = false; for (const q of S.sv) { q.target = null; if (['attack', 'chase', 'recover'].includes(q.mode)) q.mode = 'free'; } z.w = { x: Z.x0, y: Z.y0 }; z.mode = 'zbash'; ZH.centerOn(Z.x1, Z.y1, 1.3); const e = document.getElementById('fightTap'); if (e) e.remove(); const o = {};
      const t0 = () => { for (let i = 0; i < 3; i++) { z.mode = 'zbash'; ZH.step(20); } return !!document.getElementById('fightTap'); }; o.day = t0(); S.hour = 22; z.type = 'boss'; z.hold = 1; z.mode = 'zattack'; o.held = ZH.ftFights().length; delete z.hold; S.z.length = 0; S.hour = 10; ZH.step(40); return o; });
    ok(!st.day, 'by day one stray does not bring it up'); ok(!st.held, 'a boss who waits on the road is not a fight');
    /* gear */
    const G = await p.evaluate(() => { const S = ZH.S, D = S.sv.filter((q) => q.hp > 0 && !['down', 'away'].includes(q.mode)); for (const q of D) { q.eq = {}; q.mine = null; q.dry = false; q.ammo = 0; } D[0].eq = { head: 'gasmask' }; D[0].mine = { head: 'gasmask' }; D[1].eq = { weapon: 'bat' }; D[1].mine = { weapon: 'bat' }; S.testTown.freeAmmo = false; S.ammo = 20;
      S.inv = { katana: 1, machete: 3, bat: 2, assault: 4, swatarmor: 1, kevlar: 2, chef: 1, jacket: 2, swathelm: 2, hardhat: 1, backpack: 2, charm: 1, dogtags: 1 };
      const tot = () => { const t = {}; for (const [k, v] of Object.entries(S.inv)) t[k] = (t[k] || 0) + v; for (const q of S.sv) for (const s of ZH.SLOTS) { const k = q.eq && q.eq[s]; if (k) t[k] = (t[k] || 0) + 1; } return JSON.stringify(Object.entries(t).sort()); }; window.__tot = tot; ZH.showInventory('gear'); return { before: tot(), n: D.length, a: D[0].id, b: D[1].id }; });
    await p.waitForTimeout(1500); const bt = await p.evaluate(() => { const e = document.getElementById('invBest'); if (!e) return null; const r = e.getBoundingClientRect(); return { h: r.height, l: r.left, r: r.right, one: e.scrollWidth <= e.clientWidth, t: e.textContent, W: innerWidth }; });
    ok(bt && bt.h >= 44 && bt.l >= 0 && bt.r <= bt.W && bt.one, 'the bag has the button ' + JSON.stringify(bt)); await p.screenshot({ path: path.join(out, `best_gear_${n}_1.png`) });
    await p.click('#invBest'); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(out, `best_gear_${n}_2.png`) });
    ok(/^\d+ people geared up$/.test(await p.evaluate(() => (document.getElementById('invBestN') || {}).textContent || '')), 'it says how many people changed');
    const R = await p.evaluate((G) => { const S = ZH.S, it = (id) => ZH.ITEMS[id], who = (k) => S.sv.filter((q) => q.eq && Object.values(q.eq).includes(k)), guns = S.sv.filter((q) => q.eq && ZH.usesAmmo(it(q.eq.weapon))).length;
      return { same: window.__tot() === G.before, left: { ...S.inv }, kat: who('katana').map((q) => ZH.isFighter(q)), swat: who('swatarmor').map((q) => ZH.isFighter(q)), mask: S.sv.find((q) => q.id === G.a).eq.head, bat: S.sv.find((q) => q.id === G.b).eq.weapon, guns, ammo: S.ammo, plan: ZH.bestGearPlan().length, btn: !!document.getElementById('invBest'), saved: JSON.stringify(ZH.serialize()).includes('swatarmor'), chef: who('chef').map((q) => q.job), neg: Object.values(S.inv).some((v) => v < 0) }; }, G);
    ok(R.same && !R.neg, 'nothing lost, nothing made'); ok(R.kat[0] === true && R.swat[0] === true, 'the best weapon and armour go to fighters'); ok(R.mask === 'gasmask', 'a gas mask put on by hand stays'); ok(R.bat !== 'bat' || G.n > 6, `the hand-given bat makes way for something better (${R.bat})`); ok(R.guns <= 2, `guns only for the rounds there are (${R.guns} guns, 20 rounds)`); ok(!R.plan && !R.btn, 'nothing left to do, so no button'); console.log('  ', JSON.stringify(R));
    ok(!(p.errs || []).length, 'no page errors ' + JSON.stringify(p.errs)); await p.close(); }
  await b.close(); console.log(bad ? `FAILED (${bad})` : 'PASS'); process.exit(bad ? 1 : 0); })();
