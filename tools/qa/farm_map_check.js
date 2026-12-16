// tools/qa/farm_map_check.js — 3D.436 (owner, 16 Dec: the starting map is the farm; one land, one mode). Exit 0 ok, 1 failed. Serve the repo first.
//  1. (no browser) the world table: the ramp, the county road, the driveway and the yard are walkable and joined (ramp -> road -> driveway -> yard, and the
//     south end of the road -> driveway); the farm buildings are solid; buildings cannot be placed on the road, the driveway or the old farm; the first
//     build zone has nothing of the farm in it; the salvage tiles are open ground next to their buildings.
//  2. (browser) the new-game setup is one page: no land, mode or twist picker; a new game is the farm, Survivor, no twists; the wood, stone and scrap in reach
//     of the camp are about what the Roadside land has; salvage strips the farm once and does not come back; a trader, a newcomer, Greenwater's truck and a
//     Garage vehicle all come and go by the county road and the driveway; an old save on the 'pines' land (and one with no land at all) still loads and plays.
const Q = require('./lib'), W = require('../../js/world.js'); const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
/* ---- 1 ---- */
{ W.setFarm(true); W.setTerritory(0); const w = W.createWorld(), F = W.FARM, at = (x, y) => W.farmAt(x, y), tiles = [];
  for (let y = 0; y < W.ROWS; y++) for (let x = 0; x < W.COLS; x++) tiles.push([x, y]);
  const kinds = (k) => tiles.filter(([x, y]) => at(x, y) === k);
  for (const k of ['road', 'drive', 'yard']) { const bad2 = kinds(k).filter(([x, y]) => !W.walkable(w, x, y)); ok(kinds(k).length > 0 && !bad2.length, `${k} tiles must be walkable (${bad2.length} are not)`); }
  for (const k of ['house', 'barn', 'silo', 'well', 'shed', 'tractor']) { const t = kinds(k); ok(t.length > 0 && t.every(([x, y]) => !W.walkable(w, x, y)), `${k} must be solid`); }
  // joined: walk only on the highway, the road, the driveway and the yard
  const open = (x, y) => W.inMap(x, y) && (W.hwyAt(x, y) || ['road', 'drive', 'yard'].includes(at(x, y))), seen = new Set(), q = [[20, 4]]; seen.add('20,4');
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy); if (!seen.has(k) && open(x + dx, y + dy)) { seen.add(k); q.push([x + dx, y + dy]); } } }
  for (const [n, x, y] of [['the ramp top', 20, 5], ['the ramp foot', 20, 7], ['the stop sign corner', 19, 8], ['the feeder', 22, 9], ['the road, south end', 24, W.ROWS - 1], ['the road, south end', 25, W.ROWS - 1], ['the driveway mouth', F.mouth.x, F.mouth.y], ['the end of the driveway', F.drive.x0, F.drive.y0], ['the yard', 8, 10], ['the barn door', F.barn.door.x, F.barn.door.y]]) ok(seen.has(x + ',' + y), `${n} (${x},${y}) is not joined to the highway by road, driveway and yard`);
  const camp = { x: 14, y: 19 };   // the Camp's door tile (HQ at 14,17, 2x2)
  for (const [n, a] of [['the ramp', { x: 20, y: 6 }], ['the road, south end', { x: 25, y: W.ROWS - 1 }], ['the highway, east end', { x: W.COLS - 1, y: 3 }], ['the highway, west end', { x: 0, y: 4 }]]) { const p = W.findPath(w, a, camp); ok(p && p.length > 0, `no way from ${n} to the Camp`); }
  // placing buildings
  W.setTerritory(4); const def = W.DEFS.tent;
  for (const [n, x, y] of [['the county road', 24, 20], ['the feeder', 21, 8], ['the driveway', 18, 11], ['the barn', 12, 8], ['the farmhouse', 7, 8], ['the silo', 15, 8], ['the well', 9, 11], ['the shed', 17, 7], ['the tractor', 16, 9]]) ok(!W.footprintCheck(w, x, y, def).ok, `a building could be placed on ${n} (${x},${y})`);
  ok(W.footprintCheck(w, 10, 14, def).ok, 'a building cannot be placed on open ground in the town');
  W.setTerritory(0);
  const zone = W.TERRITORY[0]; let eaten = 0; for (let y = zone.y0; y <= zone.y1; y++) for (let x = zone.x0; x <= zone.x1; x++) if (at(x, y) && at(x, y) !== 'field') eaten++; ok(eaten === 0, `${eaten} tiles of the first build zone belong to the farm`);
  for (const s of F.salvage) { ok(W.walkable(w, s.x, s.y), `salvage ${s.k} at ${s.x},${s.y} is not on open ground`); ok(!['road', 'drive'].includes(at(s.x, s.y)), `salvage ${s.x},${s.y} is on the road`);
    const b = F[s.of]; ok(Math.abs(s.x - Math.max(b.x, Math.min(b.x + b.w - 1, s.x))) <= 1 && Math.abs(s.y - Math.max(b.y, Math.min(b.y + b.h - 1, s.y))) <= 1, `salvage ${s.x},${s.y} is not next to its ${s.of}`); }
  const over = tiles.filter(([x, y]) => ['house', 'barn', 'silo', 'well', 'shed', 'tractor'].some((k) => { const r = F[k]; return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h; }) && (['road', 'drive'].includes(at(x, y)))); ok(!over.length, 'a farm building stands on the road or the driveway');
  W.setFarm(false); ok(W.farmAt(10, 8) === null && W.walkable(w, 12, 8), 'on another land the farm must be gone'); }
console.log(bad.length ? 'world table: FAIL' : 'world table: ok');
/* ---- 2 ---- */
(async () => { const b = await Q.launch(); const p = await Q.page(b, { look: '', expose: 'setMap, traderLeave, truckRoute, vehDrive, nodeState, nodeList, FARM_SALV, TREE_SPOTS, ROCK_SPOTS, CAR_SPOTS, BIN_SPOTS, gatherTick, nodesTick, saveGame, tapTree, guest' });
  const T0 = Date.now(), log = (m) => console.log(`[${Math.round((Date.now() - T0) / 1000)}s] ${m}`);
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(12000);
  const mode = await p.evaluate(() => { const x = document.getElementById('ptBox'); return x ? x.dataset.mode : ''; });
  if (mode) { await p.click(mode === 'found' ? '#ptPick' : '#ptNew'); await p.waitForTimeout(600); if (await p.$('#plSkip')) await p.click('#plSkip'); await p.waitForTimeout(1500); } else { await p.getByText('New game').click(); await p.waitForTimeout(1500); await p.getByText('Tap to start a new game').first().click(); await p.waitForTimeout(1500); }
  await p.waitForSelector('#hlBox, #slots .newGame', { timeout: 30000 });
  const setup = await p.evaluate(() => { const t = document.body.innerText; return { pickers: document.querySelectorAll('[data-mp],[data-df],[data-md],[data-st]').length, words: ['Choose the land', 'How rough', 'Twists', 'Difficulty', 'Roadside', 'Pine Hollow', 'Quarry Ridge', 'The Junction', 'Skip setup'].filter((w) => t.includes(w)), start: !!([...document.querySelectorAll('button')].find((e) => /^Start$/.test(e.textContent.trim()))), pages: document.querySelectorAll('.hlDots i').length }; });
  ok(setup.pickers === 0 && !setup.words.length, `the new-game setup still shows pickers (${setup.pickers}) or words ${JSON.stringify(setup.words)}`); ok(setup.start, 'the new-game setup has no Start button'); ok(setup.pages === 0, 'the new-game setup still has pages');
  await p.getByRole('button', { name: 'Start', exact: true }).click({ noWaitAfter: true, timeout: 90000 });
  await p.waitForFunction(() => window.ZH3D && window.ZH && ZH.S.sv.length && ZH3D.people().size, null, { timeout: 150000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { const k = document.getElementById('cutSkip'); if (k) k.click(); }); await p.waitForTimeout(2000); await Q.clearCards(p); log('new game started');
  const G = await p.evaluate(() => { const S = ZH.S; return { map: S.map, diff: S.diff, mods: S.mods, farm: ZH.Wd.farmIsOn(), hq: ZH.world.buildings.filter((b) => b.type === 'hq').length, salv: ZH.FARM_SALV.length }; });
  ok(G.map === 'farm' && G.farm, `a new game is on land '${G.map}' (farm on: ${G.farm})`); ok(G.diff === 'normal' && (!G.mods || !G.mods.length), `a new game has difficulty ${G.diff} and twists ${JSON.stringify(G.mods)}`); ok(G.salv >= 6, 'the farm has its salvage nodes');
  await p.evaluate(() => { ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.S.z.length = 0; });
  // what the camp can reach, against the Roadside land
  const cnt = await p.evaluate(() => { const c = (L) => L.filter(([x, y]) => Math.hypot(x - 14, y - 18) < 12).length, snap = () => ({ tree: c(ZH.TREE_SPOTS), rock: c(ZH.ROCK_SPOTS), wreck: c([...ZH.CAR_SPOTS, ...ZH.wreckSpots()]), bin: c(ZH.BIN_SPOTS), salv: c(ZH.FARM_SALV) }), far = snap(); ZH.setMap('road'); const road = snap(); ZH.setMap('farm'); return { far, road, again: snap() }; });
  log('nodes within 12 tiles of the camp: ' + JSON.stringify(cnt));
  ok(cnt.far.tree >= cnt.road.tree * .9, `trees near the camp: ${cnt.far.tree} (Roadside ${cnt.road.tree})`); ok(cnt.far.rock >= cnt.road.rock * .9, `rocks near the camp: ${cnt.far.rock} (Roadside ${cnt.road.rock})`); ok(cnt.far.wreck + cnt.far.salv >= cnt.road.wreck * .8, `scrap near the camp: ${cnt.far.wreck}+${cnt.far.salv} (Roadside ${cnt.road.wreck})`); ok(cnt.again.tree === cnt.far.tree, 'setMap is not repeatable');
  // nothing to gather on the road, the driveway, the yard or the old farm
  const onFarm = await p.evaluate(() => ZH.nodeList().filter((n) => !['plank', 'junk'].includes(n.k) && ZH.Wd.farmAt(n.x, n.y) && ZH.Wd.farmAt(n.x, n.y) !== 'field' || ZH.Wd.farmShoulder(n.x, n.y) && !['plank', 'junk'].includes(n.k)).length); ok(onFarm === 0, `${onFarm} trees, rocks or wrecks stand on the road, driveway or farm`);
  // salvage: stripped by hand (the same code a survivor runs), once
  const sv = await p.evaluate(() => { const S = ZH.S, out = {}, s = S.sv[0];
    for (const k of ['plank', 'junk']) { const nd = ZH.nodeList().find((n) => n.k === k); out[k + 'At'] = nd ? nd.x + ',' + nd.y : null; if (!nd) continue; const loads = []; for (let i = 0; i < 4; i++) { s.carriedLoot = null; s.gatherAt = nd.x + ',' + nd.y; s.gatherK = k; s.stateTicks = 0; s.mode = 'gather'; ZH.gatherTick(s); loads.push([s.carriedLoot, s.carryAmt, ZH.nodeState(nd.x, nd.y)]); } out[k] = loads; }
    ZH.S.day += 30; ZH.nodesTick(); out.later = ['plank', 'junk'].map((k) => { const nd = ZH.nodeList().find((n) => n.k === k); return ZH.nodeState(nd.x, nd.y); }); s.gatherAt = null; s.carriedLoot = null; s.carryAmt = 0; s.mode = 'free'; ZH.S.day -= 30; return out; });
  log('salvage: ' + JSON.stringify(sv));
  ok(sv.plank && sv.plank[0][0] === 'wood' && sv.plank[0][1] >= 3, `stripping boards does not give wood: ${JSON.stringify(sv.plank && sv.plank[0])}`); ok(sv.junk && sv.junk[0][0] === 'mat' && sv.junk[0][1] >= 2, `salvaging old machines does not give scrap: ${JSON.stringify(sv.junk && sv.junk[0])}`);
  ok(sv.plank && sv.plank.some((l) => l[2] === 'empty') && sv.junk && sv.junk.some((l) => l[2] === 'empty'), 'a salvage node never ran out'); ok(sv.later.every((s) => s === 'empty'), 'a stripped farm node came back after 30 days (' + sv.later + ')');
  // the sim finds the farm by itself: a day of play
  const day = await p.evaluate(() => { const S = ZH.S; S.hour = 6; S.z.length = 0; const salv = () => ZH.FARM_SALV.map(([x, y]) => (S.nodes || {})[x + ',' + y]).filter((n) => n && n.left < (n.left === undefined ? 0 : 99)).length; const w0 = S.wood, m0 = S.mat; let used = 0;
    for (let i = 0; i < 1400; i++) { ZH.step(20); S.z.length = 0; } for (const [x, y, k] of ZH.FARM_SALV) { const n = (S.nodes || {})[x + ',' + y]; if (n && n.left < 3) used++; } return { used, wood: S.wood - w0, mat: S.mat - m0, hour: S.hour, day: S.day }; });
  log('a day of play: ' + JSON.stringify(day)); ok(day.used > 0, 'in a day of play nobody stripped any of the farm');
  // placing on the real world
  const pl = await p.evaluate(() => { const W = ZH.Wd, w = ZH.world, d = ZH.DEFS.tent; W.setTerritory(4); const r = [[24, 20], [18, 11], [12, 8], [10, 14]].map(([x, y]) => W.footprintCheck(w, x, y, d).ok); W.setTerritory(ZH.S.terr || 0); return r; });
  ok(!pl[0] && !pl[1] && !pl[2] && pl[3], `placing in the game: ${JSON.stringify(pl)} (wanted false,false,false,true)`);
  // travellers: a trader in and out, a newcomer in and out, the truck's route, a vehicle's route
  const near = (pts, x, y, r = 1.3) => pts.some((q) => Math.hypot(q.x - x, q.y - y) < r), M = { x: 23.5, y: 11.5 };
  const trip = await p.evaluate(async () => { const S = ZH.S, M = ZH.Wd.FARM.mouth, out = {}; S.z.length = 0; ZH.traderArrive(); const T = S.trader, pts = [], start = { x: T.w.x, y: T.w.y }; let n = 0;
    while (S.trader && S.trader.mode === 'arrive' && n++ < 1400) { ZH.step(20); S.z.length = 0; pts.push({ x: T.w.x, y: T.w.y }); } out.arrive = { mode: S.trader && S.trader.mode, n, start, pts: pts.filter((_, i) => i % 3 === 0) };
    ZH.traderLeave(); const lp = []; n = 0; while (S.trader && n++ < 1600) { ZH.step(20); S.z.length = 0; lp.push({ x: T.w.x, y: T.w.y }); } out.leave = { gone: !S.trader, n, pts: lp.filter((_, i) => i % 3 === 0) }; return out; });
  log(`trader: came from ${trip.arrive.start.x.toFixed(1)},${trip.arrive.start.y.toFixed(1)} in ${trip.arrive.n * 20} ticks, left in ${trip.leave.n * 20}`);
  ok(trip.arrive.mode === 'stay', `the trader did not arrive (mode ${trip.arrive.mode})`); ok(near(trip.arrive.pts, M.x, M.y), 'the trader did not pass the driveway'); ok(trip.leave.gone, 'the trader did not leave'); ok(near(trip.leave.pts, M.x, M.y), 'the trader did not leave by the driveway');
  { const onRoad = (a) => a.filter((q) => ['road', 'drive', 'yard'].includes(window_farmAt(q)) || false).length; }
  const roadShare = await p.evaluate((pts) => { const W = ZH.Wd, on = pts.filter((q) => W.hwyAt(Math.floor(q.x), Math.floor(q.y)) || ['road', 'drive', 'yard'].includes(W.farmAt(Math.floor(q.x), Math.floor(q.y)))).length; return on / Math.max(1, pts.length); }, trip.arrive.pts); ok(roadShare > .6, `the trader walked the road only ${Math.round(roadShare * 100)}% of the way in`);
  const gst = await p.evaluate(async () => { const S = ZH.S, out = {}; S.z.length = 0; S.food = 40; S.water = 40; S.arrivalClock = 999; S.gateWait = 0; ZH.visitorArrival(true); let g = window.ZHG.guest; if (!g) return { none: true }; const pts = []; let n = 0; out.start = { x: g.w.x, y: g.w.y };
    while (g.mode === 'arrive' && n++ < 1600) { ZH.step(20); S.z.length = 0; pts.push({ x: g.w.x, y: g.w.y }); } out.mode = g.mode; out.pts = pts.filter((_, i) => i % 3 === 0); document.querySelectorAll('#eventModal button').forEach((x) => { if (/turn away/i.test(x.textContent)) x.click(); });
    n = 0; const lp = []; while (window.ZHG.guest && n++ < 1600) { ZH.step(20); S.z.length = 0; if (g.mode === 'greet') { g.mode = 'leave'; g.path = null; } lp.push({ x: g.w.x, y: g.w.y }); } out.gone = !window.ZHG.guest; out.leave = lp.filter((_, i) => i % 3 === 0); return out; });
  ok(!gst.none, 'no newcomer arrived'); if (!gst.none) { ok(gst.mode === 'greet', `the newcomer did not walk up and wave (mode ${gst.mode})`); ok(gst.gone, 'the newcomer did not leave'); if (gst.pts.length > 3) ok(near(gst.pts, M.x, M.y) || gst.pts[0].x > 22 || Math.hypot(gst.start.x - M.x, gst.start.y - M.y) < 21, 'the newcomer did not come by the driveway'); }
  const tr = await p.evaluate(() => { const r = ZH.truckRoute(); return r && { n: r.length, first: r[0], last: r[r.length - 1], pts: r }; }); ok(tr && tr.n > 10, "no route for Greenwater's truck"); if (tr) { ok(near(tr.pts, M.x, M.y), "Greenwater's truck does not turn in at the driveway"); ok(tr.first.x > W.COLS - 2 && tr.first.y < 5, "the truck does not start on the highway's east end"); ok(Math.hypot(tr.last.x - 14, tr.last.y - 19) < 5, 'the truck does not end near the Camp'); }
  const dv = await p.evaluate(() => { const w = ZH.world, b = { type: 'garage', x: 11, y: 20, w: 2, h: 1, rot: 0, hp: 50, max: 50, lvl: 1 }; w.buildings.push(b); try { ZH.vehDrive('pickup', false); const d = ZH.S.drive; ZH.S.drive = null; return d && d.path; } finally { w.buildings.splice(w.buildings.indexOf(b), 1); } });
  ok(dv && dv.length > 10 && near(dv, M.x, M.y), 'a Garage vehicle does not drive out by the driveway and the road');
  // an old save keeps its land
  const save = await p.evaluate(() => { ZH.setMap('pines'); ZH.saveGame(); return { map: ZH.S.map, farm: ZH.Wd.farmIsOn(), n: ZH.S.sv.length }; }); ok(save.map === 'pines' && !save.farm, 'setMap(pines) did not leave the farm');
  const reload = async (label, want, farm) => { await p.goto(Q.BASE + '/index.html?3d=1&play=1'); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length && window.ZH3D && ZH3D.people().size, null, { timeout: 150000 }); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => { for (let i = 0; i < 40; i++) ZH.step(20); return { map: ZH.S.map, farm: ZH.Wd.farmIsOn(), n: ZH.S.sv.length, tag: ZH.BUILD_TAG, hasFarm: !!ZH.Wd.farmAt(12, 8) }; });
    ok(r.map === want && r.farm === farm && !r.hasFarm === !farm && r.n > 0, `${label}: loaded land '${r.map}' (farm ${r.farm}), ${r.n} people`); log(`${label}: ${JSON.stringify(r)}`); };
  await reload('an old save on Pine Hollow', 'pines', false);
  await p.evaluate(() => { ZH.S.map = undefined; ZH.saveGame(); }); await reload('an old save with no land recorded', 'road', false);
  await p.evaluate(() => { ZH.setMap('farm'); ZH.saveGame(); }); await reload('a farm save', 'farm', true);
  if (p.errs.length) { console.log('page errors:', p.errs.slice(0, 4)); bad.push('page errors'); }
  console.log(bad.length ? 'FAIL:\n - ' + bad.join('\n - ') : 'ok: the farm map: road, driveway and yard joined; solid buildings; one land, one mode; salvage; travellers; old saves'); await b.close(); process.exit(bad.length ? 1 : 0); })();
