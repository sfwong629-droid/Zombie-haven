// The Outpost, the platform behind a Stone Wall that a shooter climbs and fires down from (22 Dec). Real game, level 9 test town, real taps.
//   node tools/qa/outpost_check.js [OUT_DIR]     one phone size only: SIZE=0, 1 or 2
// On each phone size: Build > Defence shows it; a tap on a Stone Wall plans it and Confirm builds and charges it; a wood wall refuses it;
// the shooter climbs, shoots over the wall and is not bitten from outside; the platform falls with its wall, and is back once it is repaired;
// a save and a reload keep it.
process.env.ZH_NOSERVER = '1';
const Q = require('./lib'), fs = require('fs'), path = require('path');
const SIZES = [[360, 640], [390, 844], [430, 932]], out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
const bk = JSON.parse(fs.readFileSync(path.join(__dirname, '../balance/towns_dec19/L9.json'), 'utf8')), save = JSON.stringify({ ...(bk.save || bk), sid: 'import', time: Date.now() });
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok   ' : '  FAIL ') + m); if (!c) bad++; };
const calm = async (p) => { for (let i = 0; i < 12 && (i < 2 || await p.locator('#lkBox').isVisible().catch(() => false)); i++) { await p.evaluate(() => { const k = document.getElementById('lkSw'); if (k) k.click(); }); await p.waitForTimeout(700); } for (let i = 0; i < 3; i++) { await Q.clearCards(p); await p.waitForTimeout(250); } };
(async () => {
  const b = await Q.launch();
  for (const [w, h] of process.env.SIZE ? [SIZES[+process.env.SIZE]] : SIZES) {
    console.log(`${w} x ${h}`);
    const p = await Q.page(b, { w, h, look: '', expose: 'startTool, updatePreview: (x, y) => updatePreview(x, y), previewOf: () => preview, opClear, nodeState, opWhy, opTile, treeSpots: TREE_SPOTS, project, centerOn, cam, tryOutpost, opUp, opList, showBuild, showPost, wallBroken, simTick, endBuildMode, saveGame, spawnAt: (x, y, t) => { spawn(x, y, t); const z = S.z[S.z.length - 1]; z.mode = "zmarch"; z.siege = true; return z; }' });
    await p.addInitScript((sv) => { try { if (!sessionStorage.getItem('zhPut')) { localStorage.setItem('zombieHavenR1', sv); localStorage.setItem('zhSlot', '1'); localStorage.setItem('zhTips', '0'); sessionStorage.setItem('zhPut', '1'); } } catch (e) {} }, save);
    const t0 = Date.now(), lap = (m) => process.env.TIMES && console.log(`       ${m} ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    const open = async () => { await p.goto(Q.BASE + '/index.html?3d=1&play=1'); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length && window.ZH3D && ZH3D.ready, null, { timeout: 60000 }); await p.waitForTimeout(2500); await calm(p); };
    await open(); lap('loaded');
    // two wall lines to tap: a Stone Wall and a wood one, with room behind both
    const set = await p.evaluate(() => { const S = ZH.S; S.z.length = 0; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; S.nextBoss = 999; S.lvUp = null; S.hour = 12; Object.assign(S, { wood: 60, mat: 60, stone: 60, ammo: 200 }); S.posts = (S.posts || []).filter((q) => !q.op);
      ZH.world.edges.get('v28,17').type = 'metal'; ZH.world.edges.get('v28,17').broken = false; ZH.world.edges.get('v28,20').type = 'wood'; ZH.cam.z = 1.6; return { wood: S.wood, mat: S.mat }; });
    await p.evaluate(() => { ZH.showBuild(); }); await p.waitForTimeout(700);
    const chip = p.locator('#ib button', { hasText: /^\W*Defen[cd]e?/ }).first(); if (await chip.count()) await chip.click(); await p.waitForTimeout(500);
    const card = p.locator('[data-tool="outpost"]').first(); ok(await card.count() === 1, 'Build > Defence has the Outpost'); await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(1200);
    ok(await card.locator('img').count() > 0 && await card.locator('img').first().evaluate((i) => i.naturalWidth > 20), 'its card has the 3D picture'); if (out) await Q.shot(p, `${out}/menu_${w}.png`);
    await card.click(); await p.waitForTimeout(500);
    const bar = () => p.locator('#confirmName').innerText(); console.log('       bar: ' + await bar());
    const tapWall = async (x, y) => { await p.evaluate(([x, y]) => ZH.centerOn(x, y), [x, y]); await p.waitForTimeout(400); const q = await p.evaluate(([x, y]) => { const r = document.querySelector('canvas').getBoundingClientRect(), a = ZH.project(x, y); return { x: a.x + r.left, y: a.y + r.top }; }, [x, y]); await p.mouse.click(q.x, q.y); await p.waitForTimeout(500); };
    await tapWall(28, 20.5); ok(/OUTPOST/.test(await bar()), 'a wood wall is refused');
    await tapWall(28, 17.5); const planned = await bar(); ok(/1 to build/.test(planned), 'a tap on the Stone Wall plans it: ' + planned); if (out) await Q.shot(p, `${out}/plan_${w}.png`);
    const box = await p.locator('#confirmBar').boundingBox(); ok(box.x >= 0 && box.x + box.width <= w + 1 && box.y + box.height <= h + 1, 'the Confirm bar is on the screen');
    await p.click('#yesBuild'); await p.waitForTimeout(500);
    const made = await p.evaluate(() => ({ n: ZH.opList().length, x: (ZH.opList()[0] || {}).x, wood: ZH.S.wood, mat: ZH.S.mat })); ok(made.n === 1 && made.x === 27, 'Confirm builds it on the town side'); ok(set.wood - made.wood === 8 && set.mat - made.mat === 4, 'it costs 8 wood and 4 scrap');
    await tapWall(28, 17.5); await p.waitForTimeout(400); const page = await p.evaluate(() => document.body.innerText); ok(/Outpost/.test(page) && /climb|shoot|platform/i.test(page), 'a tap on it opens its page'); ok(await p.locator('#it').innerText() === 'Outpost', 'the page is called Outpost'); if (out) await Q.shot(p, `${out}/page_${w}.png`);
    await p.evaluate(() => { for (const x of document.querySelectorAll('#yesBuild,#noBuild')) x.blur(); ZH.endBuildMode(true); });
    lap('built');
    // the fight: ticks run here, not by the clock
    const f = await p.evaluate(() => { const S = ZH.S, o = ZH.opList()[0], e = ZH.world.edges.get('v28,17'), r = {}; o.sched = 'all'; e.hp = 1e6; S.z.length = 0;
      { const g = S.sv.find((q) => q.id === o.cur); if (g) { g.w = { x: 24.5, y: 17.5 }; g.path = null; g.hunger = g.thirst = g.fatigue = 0; g.sleeping = false; g.mode = 'free'; g.facility = null; } }   /* spare the check the walk across town */
      for (let i = 0; i < 5000 && !S.sv.some((s) => ZH.opUp(s)); i++) ZH.simTick();
      const s = S.sv.find((q) => ZH.opUp(q)); r.up = !!s; if (!s) { const g = S.sv.find((q) => q.id === o.cur); r.name = 'nobody; holder ' + (g ? [g.name, g.mode, g.purpose, g.why, 'hp ' + Math.round(g.hp) + '/' + g.max, g.w.x.toFixed(1) + ',' + g.w.y.toFixed(1), 'opNo ' + ((g.opNo || 0) - ZH.tick), 'carrying ' + !!g.carrying, 'cmd ' + !!g.cmd, 'flee ' + (g.fleeT || 0)].join(' | ') : 'none: ' + S.sv.map((q) => q.name + ' ' + q.mode).join(', ')); return r; } r.name = s.name; r.gun = true; s.hp = s.max; const hp = s.hp;
      const z = []; for (let i = 0; i < 5; i++) { const q = ZH.spawnAt(29 + i * .4, 16.6 + i * .4, 'walker'); q.hp = q.max = 60; z.push(q); } const h0 = z.reduce((a, q) => a + q.hp, 0); let shotUp = 0, low = hp;
      for (let i = 0; i < 700; i++) { ZH.simTick(); e.hp = 1e6; if (ZH.opUp(s) && s.mode === 'attack') shotUp++; low = Math.min(low, s.hp); }
      r.dealt = h0 - z.reduce((a, q) => a + Math.max(0, q.hp), 0); r.shotUp = shotUp; r.lost = hp - low; r.stayed = !!ZH.opUp(s); r.id = s.id; return r; });
    ok(f.up, `a shooter climbs it (${f.name})`); ok(f.shotUp > 60 && f.dealt > 60, `they shoot from it (${Math.round(f.dealt)} damage)`); ok(f.lost <= 0, 'walkers outside the wall never bite them'); ok(f.stayed, 'they stay up through the fight');
    const c = await p.evaluate((id) => { const S = ZH.S, s = S.sv.find((q) => q.id === id), e = ZH.world.edges.get('v28,17'), o = ZH.opList()[0]; S.z.length = 0; const hp = s.hp; ZH.wallBroken(e); const fell = !ZH.opUp(s) && hp - s.hp === 10; for (let i = 0; i < 200; i++) ZH.simTick(); const off = e.broken ? !S.sv.some((q) => ZH.opUp(q)) : true; e.broken = false; e.hp = e.max || 400; s.hp = s.max; S.z.length = 0; s.w = { x: 24.5, y: 17.5 }; s.path = null; s.target = null; s.mode = 'free'; /* this town has no gate: with the wall whole again, someone outside could not get back in */ for (let i = 0; i < 5000 && !S.sv.some((q) => ZH.opUp(q)); i++) ZH.simTick(); const g = S.sv.find((q) => q.id === o.cur); return { who: g ? [g.name, g.mode, g.purpose, g.why, 'hp ' + Math.round(g.hp) + '/' + g.max, g.w.x.toFixed(1) + ',' + g.w.y.toFixed(1), 'hunger ' + Math.round(g.hunger), 'thirst ' + Math.round(g.thirst), 'tired ' + Math.round(g.fatigue), 'broken ' + e.broken, 'S.z ' + S.z.length, 'opNo ' + ((g.opNo || 0) - ZH.tick)].join(' | ') : 'nobody', fell, off, back: S.sv.some((q) => ZH.opUp(q)), kept: ZH.opList().length === 1 }; }, f.id);
    ok(c.fell, 'the wall breaks: the platform falls, 10 health lost'); ok(c.off, 'nobody stands on the wreck'); ok(c.kept && c.back, 'the wall is repaired: a shooter goes back up (' + c.who + ')');
    // space: nothing is built over it, no door opens onto it, no tree stands through it, none goes on a doorway
    const sp = await p.evaluate(() => { const S = ZH.S, W = ZH.world, Wd = ZH.Wd, r = {}; W.buildings = W.buildings.filter((b) => !(b.x + b.w > 22 && b.y + b.h > 13 && b.y < 23)); Wd.bump(W); S.z.length = 0;
      const pre = (x, y, rot) => { ZH.startTool({ kind: 'building', type: 'tent', rot }); ZH.updatePreview(x, y); const v = ZH.previewOf(); return v ? (v.ok ? 'ok' : v.why || 'no') : 'none'; };
      r.over = pre(27, 17, 0); r.door = pre(26, 17, 1); r.other = pre(26, 17, 3); ZH.endBuildMode(true);
      ZH.treeSpots.push([27, 17], [28, 17], [26, 17]); r.tree = [ZH.nodeState(27, 17), ZH.nodeState(28, 17), ZH.nodeState(26, 17)]; ZH.treeSpots.length -= 3;
      const d = Wd.rotDef(ZH.DEFS ? ZH.DEFS.tent : { w: 1, h: 1 }, 1); W.edges.get('v28,19').type = 'metal'; W.edges.get('v28,19').broken = false; W.buildings.push({ type: 'tent', x: 26, y: 19, w: 1, h: 1, rot: 1, hp: 9, max: 9, lvl: 1 }); Wd.bump(W); r.way = ZH.opWhy(ZH.opTile(W.edges.get('v28,19'))); W.buildings.pop(); Wd.bump(W); r.n = ZH.opList().length; return r; });
    ok(/Outpost is in the way/.test(sp.over), 'a building over it is refused: ' + sp.over); ok(/door would open/.test(sp.door), 'a door onto it is refused: ' + sp.door); ok(sp.other === 'ok', 'a building on the next tile is fine: ' + sp.other);
    ok(sp.tree[0] === null && sp.tree[1] === null && sp.tree[2] === 'full', 'trees are cleared from it and in front of it only'); ok(/doorway/.test(sp.way), 'none goes on a doorway: ' + sp.way); ok(sp.n === 1, 'it still stands');
    lap('fought');
    await p.evaluate(() => ZH.saveGame(true)); await p.waitForTimeout(500); await open();
    const again = await p.evaluate(() => { for (let i = 0; i < 5; i++) ZH.simTick(); return ZH.opList().map((o) => [o.x, o.op.s, o.op.x, o.op.y, o.op.side, o.sched].join()); }); ok(again.length === 1 && again[0] === '27,v,28,17,-1,all', 'it is there after a reload: ' + again);
    ok(!p.errs.length, 'no page errors ' + p.errs.slice(0, 2)); await p.close();
  }
  await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
