// tools/qa/wood_first_check.js: with the wood nearly out, free people chop before they clear the bodies (woodFirst in src/game/10l-cleanup.js). The simulation only.
//  1. wood 0 and bodies about: the free ones who chop go for wood, a Guard clears; with enough wood they clear; 2. an order from the player (Clean up) comes first;
//  3. wood paused in the Wood panel: they clear; 4. a cart of their own is brought in first.
// Serve the repo first, or ZH_NOSERVER=1. Exit 0 ok, 1 failed.
const Q = require('./lib');
(async () => { const b = await Q.launch(), p = await Q.page(b, { expose: 'woodFirst, chooseLifePurpose, bodies, carts, tryGather' }), bad = [], ok = (c, m) => { console.log(c ? '  ok ' : '  BAD', m); if (!c) bad.push(m); };
  await p.goto(Q.BASE + '/index.html?test=sim&nocut=1'); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length > 3, null, { timeout: 60000 });
  const r = await p.evaluate(() => { const S = ZH.S, o = {}; window.requestAnimationFrame = () => 0;
    const set = (wood, f) => { S.hour = 11; S.wood = wood; S.food = S.water = 90; S.mat = 40; S.z.length = 0; S.crew = null; S.carts = []; S.cleanOff = null; S.gatherPause = null; S.dead = []; for (let i = 0; i < 12; i++) S.dead.push({ i: 900 + i, x: 10.5 + i * .7, y: 25.5, t: 'walker', d: S.day });
      for (const q of S.sv) { q.mode = 'free'; q.post = null; q.hp = q.max; q.hunger = q.thirst = q.fatigue = 5; q.hyg = 0; q.clL = q.clP = q.clB = q.clC = null; q.gatherAt = null; q.purpose = null; q.noClean = 0; q.wounded = false; q.w = { x: 14.5, y: 19.5 }; } for (const b of ZH.world.buildings) b.staff = null; if (f) f();
      return S.sv.map((q) => { q.mode = 'free'; ZH.chooseLifePurpose(q); return { job: q.job, clean: q.mode === 'clean', wood: q.purpose === 'gath-out' && q.gatherK === 'tree', id: q.id }; }); };
    o.low = set(0); o.rich = set(60); o.order = set(0, () => { S.crew = { ids: S.sv.map((q) => q.id), d: S.day }; }); o.paused = set(0, () => { S.gatherPause = { wood: 1 }; }); const own = S.sv.find((q) => q.job !== 'Guard'); o.cart = set(0, () => { S.carts = [{ i: 1, x: 16.5, y: 25.5, L: [{ i: 1, t: 'walker' }], by: own.id, t: ZH.tick }]; }).find((q) => q.id === own.id); return o; });
  console.log(JSON.stringify(r)); const ch = r.low.filter((q) => q.job !== 'Guard'), gd = r.low.filter((q) => q.job === 'Guard');
  ok(ch.length && ch.every((q) => q.wood), 'no wood: everybody free who chops goes for wood'); ok(gd.length && gd.every((q) => q.clean), 'and a Guard clears the bodies'); ok(!r.rich.some((q) => q.wood) && r.rich.some((q) => q.clean), 'enough wood: the bodies come first, as before');
  ok(r.order.every((q) => q.clean), "the player's order comes first"); ok(!r.paused.some((q) => q.wood) && r.paused.some((q) => q.clean), 'wood paused: they clear'); ok(r.cart.clean, 'their own cart is brought in first');
  if (p.errs.length) bad.push('page errors: ' + [...new Set(p.errs)].slice(0, 3).join(' | ')); console.log(bad.length ? 'FAILED\n - ' + bad.join('\n - ') : 'wood_first_check ok'); await b.close(); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
