// Auto-player: a sensible player's decisions, run once per game hour. Installed as window.AP.
(() => {
  const Z = window.ZH, S = Z.S, W = Z.world, Wd = Z.Wd, D = Wd.DEFS;
  const AP = window.AP = { log: [], built: [], events: [], off: new Set() }; window.ZH_NO_REVEAL = true;
  const on = (k) => !AP.off.has(k) && !AP.off.has('all');   /* skill study: switch single player habits off ('all' = an idle player who only answers popups and move-in requests) */
  const cnt = (t) => W.buildings.filter((b) => b.type === t).length;
  const fam = (f) => W.buildings.filter((b) => D[b.type].fam === f).length;
  const ok = (t) => { const d = D[t]; return d && S.rank >= (d.rank || 1) && (d.role === 'hq' || (d.tier || 1) <= Z.hqTier()) && Z.researched(d.res); };
  /* V3D.23: tiers. have(t) = a building of t's family at t's tier or higher; get(t) places a tier-1 site or upgrades the family's best building */
  const have = (t) => { const d = D[t]; return W.buildings.filter((b) => b.type === t || (!!d.fam && d.fam !== 'hq' && D[b.type].fam === d.fam && (D[b.type].tier || 1) >= (d.tier || 1)) || (d.role === 'hq' && D[b.type].role === 'hq' && D[b.type].tier >= d.tier)).length; };
  const busy = () => (S.sites || []).length + W.buildings.filter((b) => b.upg).length;
  function place(t) {
    const d = D[t]; if (AP.holdWood && t !== 'hq2' && (d.wood || 0) > 0) return false; if (!ok(t) || busy() >= 2 || (S.sites || []).some((q) => q.type === t) || W.buildings.some((q) => q.upg && q.upg.to === t)) return false;
    if (d.up) {   // upgrade the lowest building of the family that leads here
      const prev = Object.keys(D).find((k) => D[k].next === t); const b = prev && W.buildings.find((q) => q.type === prev && !q.upg && !q.burnt);
      if (!b || !Z.canPay(Z.bCost(d)) || !Z.upgradeCheck(b).ok) return false;
      if (AP.long && d.w * d.h !== b.w * b.h) {   /* AP.long (21 Nov): an upgrade with a bigger footprint (Clinic 2x1, Workshop...) must be placed by the player; the old bot could not, and its whole plan waited behind the Clinic for good */
        let spot = null; for (let rot = 0; rot < 4 && !spot; rot++) { const rd = Wd.rotDef(d, rot); for (let y = b.y - rd.h + 1; y <= b.y + b.h - 1 && !spot; y++) for (let x = b.x - rd.w + 1; x <= b.x + b.w - 1 && !spot; x++) if (Wd.placementCheck(W, x, y, rd, b).ok) spot = { x, y, rot, w: rd.w, h: rd.h }; }
        if (!spot) { if (!AP.noRoom) AP.noRoom = {}; if (!AP.noRoom[t]) { AP.noRoom[t] = S.day; AP.events.push('no room to grow into ' + t + '@d' + S.day); } return false; }
        if (!Z.upgradeBuilding(b, spot)) return false; AP.built.push('^' + t + '@d' + S.day); return true; }
      Z.upgradeBuilding(b); AP.built.push('^' + t + '@d' + S.day); return true;
    }
    if (!Z.canPay(Z.bCost(d))) return false;
    const B = Wd.BUILD, cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2; let best = null, bd = 1e9;
    for (let y = B.y0; y <= B.y1 - d.h + 1; y++) for (let x = B.x0; x <= B.x1 - d.w + 1; x++) {
      if (!Wd.placementCheck(W, x, y, d, null).ok) continue; const dd = Math.hypot(x + d.w / 2 - cx, y + d.h / 2 - cy); if (dd < bd) { bd = dd; best = { x, y }; } }
    if (!best) { AP.full = true; return false; }
    Z.newSite(t, best.x, best.y); AP.built.push(t + '@d' + S.day); return true;
  }
  const PLAN = ['barrel', 'farm', 'tent', 'medic', 'bench', 'hq2', 'scrapyard', 'water', 'tent', 'lumber', 'crates', 'farm', 'quarry', 'pallet', 'armory', 'gym', 'cabin', 'library', 'storage', 'field', 'clinic', 'workshop'];
  const LATE = ['garage', 'kennel', 'tradepost', 'school', 'turbine', 'solar', 'hq3', 'well', 'generator', 'stonehouse', 'irrig', 'fuelstill', 'radio', 'greenhouse', 'barracks', 'hospital', 'pump', 'mess', 'warehouse', 'ammofactory', 'coldstore', 'track', 'range', 'sparring', 'lounge', 'tent', 'cabin', 'scrapyard'];   /* 3D.77 power for growth, fuel and ammo */
  const RES = ['blades', 'salvage', 'walls', 'medicine', 'gadgets', 'bodyArmor', 'firearms', 'stockpile'];
  function ring() {   /* wood ring on the WALLZONE border, gates next to roads */
    const Zn = Wd.WALLZONE, out = [];
    for (let x = Zn.x0; x <= Zn.x1; x++) out.push([x, Zn.y0], [x, Zn.y1]);
    for (let y = Zn.y0 + 1; y < Zn.y1; y++) out.push([Zn.x0, y], [Zn.x1, y]);
    return out;
  }
  /* Balance chat, 5 Dec: since 3D.375 every town's walls stand on the lines between tiles (W269). The ring is the build zone's border lines,
     a gate where a road crosses; built with the game's own one-tap placing (tryEdgeWall). The old tile ring below stays for towns switched back. */
  function edgeRing() {   /* the build zone's own border lines (a wall on a line takes no land, so the ring hugs the land it guards) */
    const Zn = Wd.BUILD, out = [];
    for (let x = Zn.x0; x <= Zn.x1; x++) { out.push({ s: 'h', x, y: Zn.y0, t: [x, Zn.y0], o: [x, Zn.y0 - 1] }); out.push({ s: 'h', x, y: Zn.y1 + 1, t: [x, Zn.y1], o: [x, Zn.y1 + 1] }); }
    for (let y = Zn.y0; y <= Zn.y1; y++) { out.push({ s: 'v', x: Zn.x0, y, t: [Zn.x0, y], o: [Zn.x0 - 1, y] }); out.push({ s: 'v', x: Zn.x1 + 1, y, t: [Zn.x1, y], o: [Zn.x1 + 1, y] }); }
    return out;
  }
  function edgeWalls(reserve) {
    let n = 0; const r = edgeRing(), set = new Set(r.map((e) => Wd.ekey(e.s, e.x, e.y))); if (!W.edges) W.edges = new Map(); const E = W.edges;
    if ((S.wood || 0) >= 30 && [...E.values()].some((e) => !set.has(Wd.ekey(e.s, e.x, e.y)))) { for (const e of [...E.values()]) if (!set.has(Wd.ekey(e.s, e.x, e.y))) E.delete(Wd.ekey(e.s, e.x, e.y)); Wd.bump(W); }   /* the land grew: the old inner ring comes down once the new one can be afforded */
    r.sort((a, b) => a.t[1] - b.t[1]);   /* north side first */
    for (const e of r) {
      if (S.mat < reserve || (S.wood || 0) < 4 + Math.min(10, AP.saveW || 0)) break;
      const ex = Wd.edgeAt(W, e.s, e.x, e.y); if (ex && ex.type !== 'wood') continue;
      const gate = Wd.isRoad(W, e.t[0], e.t[1]) || Wd.isRoad(W, e.o[0], e.o[1]), m0 = S.mat + (S.wood || 0) + (S.stone || 0);
      if (!ex) Z.tryEdgeWall(e, gate ? 'gate' : 'wood'); else if (S.rank >= 2 && S.mat > reserve + 20) Z.tryEdgeWall(e, 'metal');
      if (S.mat + (S.wood || 0) + (S.stone || 0) < m0) n++;
    }
    return n;
  }
  AP.walls = (r) => walls(r);   /* for tools/balance/story_bot_check.py */
  const allWalls = () => [...W.walls.values()].concat(W.edges ? [...W.edges.values()] : []);
  function walls(reserve) {
    if (Z.edgeOn && Z.edgeOn()) return edgeWalls(reserve);
    let n = 0; const r = ring(), set = new Set(r.map(([x, y]) => x + ',' + y));
    if ((S.wood || 0) >= 30 && [...W.walls.values()].some((wl) => !set.has(wl.x + ',' + wl.y))) {   /* 3D.128: only once the new ring can be afforded (a player would not tear the fence down with nothing to replace it) */ for (const wl of [...W.walls.values()]) if (!set.has(wl.x + ',' + wl.y)) W.walls.delete(wl.x + ',' + wl.y); Wd.bump(W); AP.ringDone = false; }   /* old inner ring after expanding: removed */
    r.sort((a, b) => a[1] - b[1]);   /* north side first: most zombies come from the north */
    for (const [x, y] of r) {
      if (S.mat < reserve || (S.wood || 0) < 4 + Math.min(10, AP.saveW || 0)) break;   /* V3D.23: walls cost wood now; keep wood for the build plan */ const ex = Wd.wallAt(W, x, y); if (ex && ex.type !== 'wood') continue;
      const gate = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => Wd.isRoad(W, x + dx, y + dy));
      if (!ex) { const m0 = S.mat + (S.wood || 0); Z.tryWall(x, y, gate ? 'gate' : 'wood'); if (S.mat + (S.wood || 0) < m0) n++; }
      else if (S.rank >= 2 && S.mat > reserve + 20) { const m0 = S.mat; Z.tryWall(x, y, 'metal'); if (S.mat < m0) n++; }
    }
    return n;
  }
  /* skill study: an attentive player's live decisions, checked every tick the auto-player runs */
  function expertTick() {
    const hurt = S.sv.filter((q) => q.hp < q.max * .5 && !['away', 'errand'].includes(q.mode)).length, night = Z.isNight(), zin = S.z.filter((z) => z.hp > 0 && !z.human && Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y))).length;
    const want = hurt >= 2 && !zin ? 'recover' : night || zin ? 'defend' : 'produce';   /* defend at night or under attack, heal when people are hurt, push production on quiet days */
    const xo = AP.xoff || new Set();
    if (!xo.has('policy') && Z.policy() !== want && (S.polT || 0) + 600 < Z.tick) { Z.setPolicy(want); S.polT = Z.tick; }
    AP.xt = (AP.xt || 0) + 1;
    if (!xo.has('breach')) for (const wl of allWalls()) { const cx = wl.edge ? wl.cx : wl.x + .5, cy = wl.edge ? wl.cy : wl.y + .5; if (wl.broken && S.z.some((z) => z.hp > 0 && !z.human && Math.hypot(z.w.x - cx, z.w.y - cy) < 6) && !(wl.sentT > Z.tick - 900)) { if (Z.sendDefender({ x: cx, y: cy })) wl.sentT = Z.tick; }   /* answers every breach alert */ }
    if (!xo.has('rescue') && Z.orderRescue) for (const q of S.sv) if (q.mode === 'down' && !q.ordered && !q.rescuer) Z.orderRescue(q);   /* taps Send rescue on every down alert */
    if (!xo.has('focus') && Z.focusBoss && S.z.some((z) => z.type === 'boss' && z.hp > 0) && !(S.focusT > Z.tick)) Z.focusBoss();   /* taps Focus the boss */
    if (!xo.has('militia') && Z.militia && AP.xt % 2 === 0 && S.sv.some((q) => q.mode === 'down')) Z.militia();
  }
  AP.deaths = []; AP.nf = 0; AP.downs = []; const last = new Map();
  /* Balance chat, 5 Dec: the story systems of 3D.411 to 3D.422, played the way the owner chose ("Fresh first, pickles"):
     the food setting stays on fresh first; a person with bite fever gets a jar of pickles (bought from Greenwater when they sell),
     or medicine when there are no pickles; from level 10, when the Freshlock bar shows, the one or two people furthest past the line
     get a jar a day while two jars are kept back for fevers; a body is seen to once the fighting near it is over, or with an hour left.
     X counts what happened, for the day line. */
  const X = AP.x = { pkBought: 0, pkFever: 0, medFever: 0, feverStart: 0, feverDied: 0, feverBroke: 0, bodies: 0, bodiesSeen: 0, risen: 0, train: {}, trainN: 0, causes: {} };
  const xFever = new WeakSet(), xRisen = new WeakSet(), xBody = new Set(), xTrain = new WeakMap();
  function storyTick() {
    if (Z.bodyTick) Z.bodyTick();   /* the game runs this on a real-time interval; the bot steps game time, so it runs it every step */
    if (on('food') && Z.eatMode && S.tins != null && Z.eatMode() !== 'fresh') Z.setEat('fresh');
    const pkOk = Z.pickleOk && Z.pickleOk(), buy = () => { if (!pkOk || Z.pickleLeft() <= 0 || !Z.canPay(Object.fromEntries(Object.entries(Z.PICKLE_COST).map(([k, v]) => [k, v + 2])))) return false; const n0 = S.pickles || 0; Z.buyPickles(); if ((S.pickles || 0) > n0) { X.pkBought++; return true; } return false; };
    for (const q of S.sv) {
      if (q.fever && !xFever.has(q)) { xFever.add(q); X.feverStart++; }
      if (q.fever && !q.fever.pick && on('pickles')) {
        if ((S.pickles || 0) < 1) buy();
        if ((S.pickles || 0) >= 1) { if (Z.feverGive('pick', q.id)) X.pkFever++; }
        else if (!q.fever.med && (S.meds || 0) >= 1) { if (Z.feverGive('med', q.id)) X.medFever++; }
      }
    }
    if (on('pickles') && S.fl && (S.lvl || 1) >= Z.FL.show && S.hour === 9 && AP.pkDay !== S.day) { AP.pkDay = S.day;
      while ((S.pickles || 0) < 4 && buy()) {}
      const past = S.sv.filter((q) => Z.flOf(q) >= Z.FL.line).sort((a, b) => Z.flOf(b) - Z.flOf(a)), room = Math.max(0, Math.min(2, Math.floor((S.pickles || 0) - 2)));
      S.sv.forEach((q) => { q.jar = false; }); past.slice(0, room).forEach((q) => { q.jar = true; }); }
    for (const b of (S.bodies || [])) { if (!xBody.has(b.id)) { xBody.add(b.id); X.bodies++; }
      if (!b.by && on('bodies')) { const near = S.z.some((z) => z.hp > 0 && !z.human && Math.hypot(z.w.x - b.w.x, z.w.y - b.w.y) < 8), left = b.t - (S.day * 24 + S.hour);
        if ((!near || left < 1.2) && Z.bodySee(b.id)) X.bodiesSeen++; } }
    for (const z of S.z) if (z.turned && !xRisen.has(z)) { xRisen.add(z); if (S.fl) X.risen++; }
    for (const q of S.sv) if (q.trainDay === S.day) { const was = xTrain.get(q) || { d: -1, n: 0 }, n0 = was.d === S.day ? was.n : 0;
      if ((q.trainN || 0) > n0) { const k = (q.facility || q.lastFacility || {}).type || '?'; X.train[k] = (X.train[k] || 0) + (q.trainN - n0); X.trainN += q.trainN - n0; } xTrain.set(q, { d: S.day, n: q.trainN || 0 }); }
  }
  /* 19 Dec (combat and timeline study; owner: "they wouldn't all be empty handed"): a normal player arms the town. Twice a game day,
     fighters first: put on anything better from the stash, buy basic gear at the Armory when there is one (the game's own gearUpgrade,
     which keeps the town's scrap reserve), and make a better weapon at the Workshop when research allows and scrap is spare.
     The old "crafting: weapons for fighters" line had no code under it, so every bot town fought bare-handed. */
  const FIGHT = new Set(['Guard', 'Police Officer', 'Scavenger', 'Soldier']);
  const CRAFT_W = ['sledge', 'katana', 'axe', 'crossbow', 'shotgun', 'rifle', 'spear', 'nailbat'];   /* best first */
  const wantAtk = () => ((S.lvl || 1) >= 12 ? 32 : (S.lvl || 1) >= 7 ? 27 : 20);   /* Dec 19 owner: by level 15 a player has long since moved past crowbars */
  function gearTick() {
    const order = [...S.sv].filter((q) => q.hp > 0 && !['away', 'errand'].includes(q.mode)).sort((a, b) => (FIGHT.has(b.job) ? 1 : 0) - (FIGHT.has(a.job) ? 1 : 0));
    const armory = W.buildings.some((b) => b.type === 'armory' || (D[b.type] && D[b.type].fam === 'armory'));
    for (const q of order) for (let n = 0; n < 4; n++) { const g = Z.gearUpgrade(q); if (!g) break; if (g.buy) { if (!armory) break; const c = Z.ITEMS[g.id].cost; if (S.mat < c + 20) break; S.mat -= c; S.inv = S.inv || {}; S.inv[g.id] = (S.inv[g.id] || 0) + 1; X.gearBought = (X.gearBought || 0) + 1; } if (!Z.equip(q, g.id)) break; X.gearOn = (X.gearOn || 0) + 1; }
    if ((S.lvl || 1) >= 6 && !have('workshop') && ok('workshop')) place('workshop');   /* crafting needs the Workshop (the Workbench grown up) */
    if (Z.craft) for (let k = 0; k < 8 && S.mat > 60; k++) { const atk = (q) => (Z.ITEMS[(q.eq || {}).weapon] || {}).atk || 0, worst = order.filter((q) => atk(q) < wantAtk()).sort((a, b) => (FIGHT.has(b.job) - FIGHT.has(a.job)) || atk(a) - atk(b))[0]; if (!worst) break; let made = false;
      for (const id of CRAFT_W) { if (Z.ITEMS[id].atk <= atk(worst) || S.mat < Math.ceil(Z.ITEMS[id].cost * 1.3) + 1 + 40) continue; if (Z.craft(id)) { X.crafted = (X.crafted || 0) + 1; Z.equip(worst, id); made = true; break; } } if (!made) break; }
  }
  /* smart player (AP.smart, also turns on AP.expert): what a player does with Take command and the warnings. During a fight, the Medkit on
     the most hurt fighter (half their health back for 1 medicine, the command bar's rule, at most one every 10 game minutes); when a Rush,
     a day horde or a boss night is announced, traps re-armed and spikes laid on that side, and the most broken walls on that side sent for repair. */
  function smartTick() {
    const zin = S.z.some((z) => z.hp > 0 && !z.human && Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y)));
    if (zin && (S.meds || 0) >= 1 && Z.tick - (AP.medT || -1e9) > 170) { const f = S.sv.filter((q) => FIGHT.has(q.job) && q.hp > 0 && q.mode !== 'down' && q.hp < q.max * .4).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
      if (f) { f.hp = Math.min(f.max, f.hp + f.max * .5); S.meds -= 1; AP.medT = Z.tick; X.medkit = (X.medkit || 0) + 1; } }
    const warned = (S.rush && !S.rush.came && S.rush.side) || (S.dh && S.dh.day === S.day && !S.dh.came && S.dh.side) || (S.day === S.nextBoss && S.hour >= 12 && S.hour < 21 && 'n');
    if (warned && AP.prepFor !== S.day * 24 + S.hour && Z.tryTrap) { AP.prepFor = S.day * 24 + S.hour; if (Z.rearmAll && Z.trapsSpent().length && S.mat > 10) Z.rearmAll();
      const Zn = Wd.WALLZONE, cx = Math.round((Zn.x0 + Zn.x1) / 2), cy = Math.round((Zn.y0 + Zn.y1) / 2); let n = 0;
      for (let k = -3; k <= 3 && S.mat > 20 && n < 4; k++) { const at = warned === 'n' ? [cx + k, Zn.y0 - 2] : warned === 's' ? [cx + k, Zn.y1 + 2] : warned === 'e' ? [Zn.x1 + 2, cy + k] : [Zn.x0 - 2, cy + k]; if (Z.tryTrap(at[0], at[1], 'spikes').ok) { n++; X.prepTraps = (X.prepTraps || 0) + 1; } } }
  }
  /* Normal player, Dec 19: wood. A player who is short of wood marks the trees nearest the town (the game's own Mark: a free survivor chops
     a marked tree next, at any distance), turns Gather on for two workers, and sends a fighter to clear zombies off the work spots by day. */
  function woodTick() {
    const G = window.ZHG; if (!G || !G.nodeList) return; const B = Wd.BUILD, town = { x: (B.x0 + B.x1 + 1) / 2, y: (B.y0 + B.y1 + 1) / 2 };
    const need = Z.jobList().reduce((a, { j }) => a + Math.max(0, (j.need.wood || 0) - (j.got.wood || 0)), 0), want = (Z.hqTier() < 2 ? 40 : 30) + need, low = (S.wood || 0) < want;
    const zNear = (p, r) => S.z.some((z) => z.hp > 0 && !z.human && z.mode !== 'appear' && Math.hypot(z.w.x - p.x, z.w.y - p.y) < r);
    if (low) { let marked = 0; const trees = G.nodeList().filter((n) => n.k === 'tree' || n.k === 'plank').map((n) => ({ n, d: Math.hypot(n.x + .5 - town.x, n.y + .5 - town.y), st: G.nodeState(n.x, n.y) }));
      marked = trees.filter((t) => t.st === 'marked').length;
      for (const t of trees.filter((t) => t.st === 'full' && !zNear({ x: t.n.x + .5, y: t.n.y + .5 }, 6)).sort((a, b) => a.d - b.d)) { if (marked >= 4) break; S.nodes ||= {}; const k = t.n.x + ',' + t.n.y; S.nodes[k] ||= { left: 3, regrow: 0, mark: false }; S.nodes[k].mark = true; S.nodeVer = (S.nodeVer || 0) + 1; marked++; AP.x.marks = (AP.x.marks || 0) + 1; } }
    const work = S.sv.filter((q) => q.post && q.job !== 'Guard' && q.hp > q.max * .5).sort((a, b) => (b.chop === true) - (a.chop === true));
    work.forEach((q, i) => { if (low && i < 2) q.chop = true; else if (!low && q.chop === true && q.apChop) q.chop = undefined; if (q.chop === true) q.apChop = 1; });
    if (S.hour >= 7 && S.hour < 19) { const spots = S.sv.filter((q) => q.gatherAt).map((q) => q.w).concat(Object.entries(S.nodes || {}).filter(([, n]) => n.mark).map(([k]) => { const [x, y] = k.split(',').map(Number); return { x: x + .5, y: y + .5 }; }));
      let sent = 0; for (const p of spots) if (sent < 2 && zNear(p, 7) && Z.sendDefender(p)) { sent++; AP.x.clears = (AP.x.clears || 0) + 1; } }
  }
  AP.tick = function () {
    storyTick();
    if (AP.smart) AP.expert = true;
    if (AP.expert) expertTick();
    if (AP.smart) smartTick();
    if (on('wood') && Z.tick % 1000 < 60) woodTick();
    if (on('gear') && Z.tick % 1000 < 60 && (S.hour === 9 || S.hour === 18)) gearTick();
    if (S.sh && on('stronghold')) { const H = S.sh, D = Z.SH_DEFS[H.dest]; if (H.woke && H.woke.B && !H.focus) Z.shCall('focus'); const low = H.units.find((q) => q.hp > 0 && q.hp < q.max * .3) || H.units.find((q) => q.hp <= 0); if (low && (S.meds || 0) > 0 && !(AP.medT > Z.tick)) { Z.shCall('med'); AP.medT = Z.tick + 300; }
      /* 20 Dec (overnight bug hunt, seed 41): the self-led squad never pulls a lever, so in Blackgate Prison it waited at the Warden's gate for 48 game days. Give the orders the map needs (its plan's botOrders, as tools/balance/sh_probe2.js does), and fall back when nothing has changed for a minute of fight or after 9 minutes, as a player would */
      if (H.plan && !H.back && !H.practice) { const ord = H.plan.botOrders || [], idx = (T) => H.things.indexOf(T); for (const s of H.units) if (s.hp > 0 && s.use == null && s.carry == null && !s.moveTo) { const T = H.things.find((T) => (T.use || T.carry) && !T.done && T.carried == null && !T.delivered && ord.includes(T.task) && !(H.sealed || {})[T.room] && !(AP.shNoReach || {})[idx(T)] && !H.units.some((u) => u.use === idx(T)) && (!T.need || H.things.filter((q) => q.task === T.need).every((q) => q.done))); if (!T) break; s.use = idx(T); AP.shUse = { s, i: idx(T), t: H.t }; break; }
        if (AP.shUse && AP.shUse.s.use == null && !H.things[AP.shUse.i].done && H.t - AP.shUse.t < 30) (AP.shNoReach = AP.shNoReach || {})[AP.shUse.i] = 1;   /* "can't get to it": don't order it again this visit */
        const prog = H.kills + '|' + H.things.filter((T) => T.done || T.delivered).length + '|' + (H.tasks || []).filter((T) => T.done).length;
        if (AP.shProg !== prog || AP.shH !== H) { AP.shProg = prog; AP.shProgT = H.t; AP.shH = H; } else if (H.t - AP.shProgT > 3600 || H.t > 60 * 60 * 9) { Z.shCall('back'); AP.events.push('stronghold fall back (stalled) ' + H.dest + '@d' + S.day); } }
      if (!AP.shSeen) { AP.shSeen = true; AP.shNoReach = {}; AP.shUse = null; AP.shWins = S.shCleared ? Object.values(S.shCleared).reduce((a, b) => a + b, 0) : 0; } }   /* a town loaded from a backup already has wins: count from here, or a loss reads as 'stronghold WON' */ else if (AP.shSeen) { AP.shSeen = false; AP.events.push((S.shCleared && Object.values(S.shCleared).reduce((a, b) => a + b, 0) > (AP.shWins || 0) ? 'stronghold WON' : 'stronghold lost') + '@d' + S.day); AP.shWins = S.shCleared ? Object.values(S.shCleared).reduce((a, b) => a + b, 0) : 0; }
    if (on('radio') && Z.radioHelp && Z.helpReady && AP.radio !== false && S.sv.filter((q) => q.mode === 'down').length >= 2 && Z.helpReady()) { Z.radioHelp(); AP.events.push('radio@d' + S.day); }   /* 3D.64: a player radios for help when two are down */
    for (const s of S.sv) { const prev = last.get(s);
      if (s.mode === 'down' && prev && prev.mode !== 'down') { let zt = null, zd = 9; for (const z of S.z) if (z.hp > 0) { const d = Math.hypot(z.w.x - s.w.x, z.w.y - s.w.y); if (d < zd) { zd = d; zt = z.type + (z.human ? '' : '') ; } }
        const B = Wd.BUILD; AP.downs.push({ d: S.day, h: S.hour, who: s.job + ' L' + s.l, was: prev.mode + (prev.purpose ? '/' + prev.purpose : '') + (prev.why ? ' (' + prev.why + ')' : ''), inTown: s.w.x >= B.x0 && s.w.x <= B.x1 + 1 && s.w.y >= B.y0 && s.w.y <= B.y1 + 1, by: zt, broken: [...W.walls.values()].filter((w) => w.broken).length, walls: W.walls.size }); }
      last.set(s, { mode: s.mode, purpose: s.purpose, why: s.why }); }
  };
  AP.hour = function () {
    if (on('trays') && Z.collectBonus && S.hour % 2 === 0) for (const b of W.buildings) if (b.bonus) Z.collectBonus(b);   /* 3D.58: production waits in trays until collected, as a player taps them */
    // V2.33: hold a town event at noon when it is affordable, and upgrade the town when the rating conditions are met
    if (on('events') && Z.holdEvent && S.hour === 12 && Z.RANK_REQ[S.rank] && (S.eventsHeld || 0) < Z.RANK_REQ[S.rank].events) {   /* only as many events as the next star needs */ for (const k of ['bonfire', 'sports', 'market']) { const e = Z.TOWN_EVENTS[k], c = e.cost; if (Object.entries(c).every(([r, v]) => S[r] >= v + 6)) { if (Z.holdEvent(k)) break; } } }
    if (on('events') && Z.holdEvent && S.hour === 13 && S.rank >= 3 && (S.lastEventDay ?? -1) < S.day && S.food > Z.supplyCap() * .75 && S.water > Z.supplyCap() * .7) Z.holdEvent('caravan');   /* V2.38: trade a full pantry for parts */
    if (on('rank') && Z.upgradeTown) Z.upgradeTown();
    if (on('finale') && Z.signalReady && AP.finale !== false && S.hour === 8 && Z.signalReady()) { Z.startFinale(); AP.events.push('signal@d' + S.day); }   // V2.46: call the convoy as soon as it is possible
    // V2.45: guard posts once the town has two stars: one night watch north of the centre, one day watch south, as a player would put them by the gates
    if (on('posts') && Z.tryPost && AP.posts !== false && S.rank >= 2 && S.hour === 9 && (S.posts || []).length < Math.min(2, Z.postMax()) && S.mat > 20) {
      const B = Wd.BUILD, cx = Math.round((B.x0 + B.x1) / 2), cand = (S.posts || []).length ? [[cx, B.y1], [cx - 1, B.y1], [cx + 1, B.y1], [cx, B.y1 - 1], [cx - 2, B.y1 - 1]] : [[cx, B.y0], [cx - 1, B.y0], [cx + 1, B.y0], [cx, B.y0 + 1], [cx + 2, B.y0 + 1]];
      for (const [x, y] of cand) { const r = Z.tryPost(x, y); if (r.ok) { if (S.posts.length === 2) r.post.sched = 'day'; AP.events.push('post ' + x + ',' + y + '@d' + S.day); break; } }
    }
    // answer story popups with a random choice (and close plain ones)
    for (let i = 0; i < 8; i++) { const bs = [...document.querySelectorAll('#eventModal button')]; if (!bs.length) break; const wel = AP.welcome && bs.find((q) => q.textContent.trim() === 'Welcome' && !q.disabled); (wel || bs[Math.floor(Math.random() * bs.length)]).click(); }   /* 20 Dec (early-game balance): AP.welcome = a player who says Welcome to every newcomer at the gate; the random pick turned two in three away and held the first levels back */
    if ((S.fallen || []).length > AP.nf) { const zs = S.z.filter((z) => z.hp > 0); const ty = {}; zs.forEach((z) => ty[z.type] = (ty[z.type] || 0) + 1);
      for (const f of S.fallen.slice(AP.nf)) { const c = /fever/.test(f.cause || '') ? 'fever' : /bled/.test(f.cause || '') ? 'bled' : (f.cause || '?').slice(0, 30); X.causes[c] = (X.causes[c] || 0) + 1; if (c === 'fever') X.feverDied++; } for (const f of S.fallen.slice(AP.nf)) AP.deaths.push({ d: S.day, h: S.hour, who: f.job + ' L' + f.l, cause: f.cause, trait: f.trait, z: ty, broken: allWalls().filter((w) => w.broken).length, down: S.sv.filter((q) => q.mode === 'down').length, med: S.sv.filter((q) => q.mode === 'hospital').length });
      AP.nf = S.fallen.length; }
    // accept move-in requests (a player would)
    let g = 0; while (S.requests.length && document.getElementById('acceptReq') && g++ < 10) document.getElementById('acceptReq').click();
    // expeditions: one squad out at a time
    if (on('exp') && AP.exp && !S.trip && S.sv.length >= 5 && (AP.long ? S.food > Math.max(20, .4 * Z.supplyCap()) && S.water > Math.max(20, .4 * Z.supplyCap()) : S.food > 12 && S.water > 12)) {   /* AP.long (21 Nov): a trip only from a pantry that is 40% full; at 12 the trips' own supplies kept water near 10 for 100 days */
      const sq = Z.expAutoSquad(3).map((q) => q.id), lvl = S.sv.reduce((a, q) => a + q.l, 0) / S.sv.length;
      const jn = (r) => Z.jobList().some((x) => (x.j.need[r] || 0) > (x.j.got[r] || 0)) && (S[r] || 0) < 3;
      const dest = (jn('meds') || (AP.long && (S.meds || 0) < 8)) && !Z.expLocked('pharmacy') ? 'pharmacy' : jn('fuel') && !Z.expLocked('gasstation') ? 'gasstation' : (S.wood || 0) < 15 && !Z.expLocked('lumberyard') ? 'lumberyard' : Z.hqTier() >= 2 && (S.stone || 0) < 15 && !Z.expLocked('quarrysite') ? 'quarrysite' : !Z.expLocked('warehouse') ? 'warehouse' : !Z.expLocked('pharmacy') ? 'pharmacy' : 'houses', risk = dest === 'warehouse' || dest === 'quarrysite' || dest === 'gasstation' ? 'medium' : lvl >= 4 && dest === 'pharmacy' ? 'medium' : 'low';
      if (sq.length >= 2) { const r = Z.startExpedition(dest, risk, sq); if (r.ok) AP.events.push('exp ' + dest + '/' + risk + '@d' + S.day); }
    }
    /* 3D.110 the newer systems, as a sensible player uses them */
    if (on('veh') && Z.VEH) { if (!(S.veh || {}).cart && (S.wood || 0) > 20 && S.mat > 12) Z.vehBuildCart(); for (const k of ['pickup', 'van', 'cart']) if ((S.veh || {})[k] && S.veh[k].broken && S.mat > 25) Z.vehRepair(k);
      const vk = ['van', 'pickup', 'cart'].find((k) => Z.vehReady(k) && (k === 'cart' || (S.fuel || 0) >= Z.VEH[k].fuel + 4)); Z.setExpVeh(vk || null); }
    if (on('class') && Z.promoteSpec && S.hour === 11) { for (const q of S.sv) if (!q.spec && !Z.specWhy(q)) Z.promoteSpec(q); if (Z.hybOptions) for (const q of S.sv) if (q.spec && !q.hyb) { const o = Z.hybOptions(q)[0]; if (o) Z.promoteHyb(q, o.k); } }
    if (on('stronghold') && Z.startStronghold && !S.sh && !S.trip && S.hour === 10 && Z.needsBanner() && !(S.banners || []).some((b) => !b.used)) {
      const dest = (S.lvl || 1) >= 10 ? 'prison' : 'clinic', sq = Z.expAutoSquad(4); if (sq.length >= 3 && S.sv.length - sq.length >= 2 && !Z.expLocked(dest) && (S.shTryDay || {})[dest] !== S.day - 1) { const pw = Z.shPower(sq), rec = Z.SH_DEFS[dest].rec;
        if (pw >= rec * .9 || S.day > (AP.shWait || 0) + 6) { const r = Z.startStronghold(dest, sq.map((q) => q.id), { auto: true }); if (r.ok) { AP.events.push('stronghold ' + dest + ' p' + pw + '@d' + S.day); AP.shWait = S.day; } } } }
    // bandage the downed
    if (on('bandage')) for (const s of S.sv) if (s.mode === 'down' && ((S.cloth || 0) >= 1 || S.mat >= Z.BANDAGE() * 2) && s.bleed < 900 && !s.bandaged) { if (Z.useBandage(s)) s.bandaged = 1; }
    for (const s of S.sv) if (s.mode !== 'down') s.bandaged = 0;
    // repair burnt buildings
    if (on('repair')) for (const b of W.buildings) if (b.burnt) Z.repairBurnt(b);   /* 3D.61: repairBurnt checks the wood / stone / scrap it needs */
    // keep at least 2 fighters: retrain the best unassigned survivor as a Guard
    const FIGHT = ['Guard', 'Police Officer', 'Scavenger'];
    if (AP.lockJobs) { for (const q of S.sv) if (AP.lockJobs.includes(q.job) && Z.changeProfession) Z.changeProfession(q, 'Civilian'); }   /* profession study: keep the roster as set, and keep the removed job out */
    else if (on('jobs') && S.hour === 8 && S.sv.filter((q) => FIGHT.includes(q.job) && q.hp > 0).length < 2) { const c = S.sv.filter((q) => !FIGHT.includes(q.job) && !q.post && q.hp > q.max * .5 && !['down', 'hospital', 'away'].includes(q.mode)).sort((a, b) => b.l - a.l)[0]; if (c && Z.changeProfession(c, 'Guard')) AP.events.push('guard ' + c.name + '@d' + S.day); }
    // give civilians (grown-up children, newcomers) a useful job
    if (on('jobs') && S.hour === 9 && !AP.lockJobs) for (const c of S.sv.filter((q) => q.job === 'Civilian' && q.hp > q.max * .5 && !['down', 'hospital', 'away'].includes(q.mode))) { const fighters = S.sv.filter((q) => FIGHT.includes(q.job)).length; Z.changeProfession(c, fighters < 3 ? 'Guard' : !S.sv.some((q) => q.job === 'Farmer') ? 'Farmer' : !S.sv.some((q) => q.job === 'Engineer') ? 'Engineer' : 'Scavenger'); }
    /* AP.long (21 Nov): a roster a player would keep in a town that lasts months: one in three a Guard, a Farmer per three farms and water buildings, a Medic, a Cook, an Engineer; one change a day */
    if (AP.long && on('jobs') && S.hour === 9 && !AP.lockJobs && Z.changeProfession) { const n = (j) => S.sv.filter((q) => q.job === j).length, P = S.sv.length, farms = W.buildings.filter((b) => ['farm', 'food', 'water'].includes(D[b.type].fam)).length;
      const wantJ = n('Guard') + n('Police Officer') < Math.max(2, Math.round(P / 3)) ? 'Guard' : n('Farmer') < Math.max(1, Math.ceil(farms / 3)) ? 'Farmer' : P >= 6 && !n('Medic') ? 'Medic' : P >= 7 && !n('Cook') ? 'Cook' : !n('Engineer') ? 'Engineer' : null;
      const spare = wantJ && S.sv.filter((q) => (q.job === 'Civilian' || (q.job === 'Scavenger' && n('Scavenger') > Math.max(1, Math.floor(P / 5))) || (q.job === 'Medic' && n('Medic') > 1 && wantJ !== 'Medic') || (q.job === 'Engineer' && n('Engineer') > 1 && wantJ !== 'Engineer')) && !q.spec && !q.post && q.hp > q.max * .5 && !['down', 'hospital', 'away'].includes(q.mode))[0];
      if (spare && Z.changeProfession(spare, wantJ)) AP.events.push('job ' + wantJ + '@d' + S.day); }
    // beds: a sensible player makes room before the town is full (newcomers only come with a free bed)
    if (on('plan') && S.hour === 10 && Z.popNow() >= Z.popCap() - 1 && Z.bedCount() <= Z.rankRoom()) { if (!place('cabin')) place('tent'); }
    // research
    { const nx = Z.RANK_REQ[S.rank], want = nx && Z.DEFS[nx.build] && Z.DEFS[nx.build].res; let goal = null;   /* V2.38: research toward the next star's building first (its chain), then the usual order */
      if (want && !Z.researched(want)) { let r = want; while (r && !Z.researched(Z.RESEARCH[r].need)) r = Z.RESEARCH[r].need; goal = r; }
      const order = goal ? [goal, ...RES.filter((k) => k !== goal)] : RES;
      if (on('research') && S.mat > 30 + (AP.saving || 0)) for (const k of order) if (!Z.researched(k)) { if (Z.doResearch(k)) AP.events.push('res ' + k + '@d' + S.day); break; } }   /* V3D.26: research only from spare scrap */
    // V3D.26 tools: steel first, then power tools once there is fuel to spare
    if (on('tools') && Z.hqTier() >= 2) for (const k of ['axe', 'bar', 'pick']) { const cur = (S.tools || {})[k] || 0, nx = Z.TOOLS[k].tiers[cur + 1]; if (nx && (nx.cost.fuel || 0) <= Math.max(0, (S.fuel || 0) - 4) && (S.mat - (nx.cost.mat || 0)) >= 12 + (AP.saving || 0) && (S.wood || 0) - (nx.cost.wood || 0) >= (AP.saveW || 0) && Z.canPay(nx.cost)) { if (Z.craftTool(k)) AP.events.push('tool ' + nx.n + '@d' + S.day); break; } }
    // food / water emergencies first
    const st = Z.supplyStats(); const reserve = 6 + 2 * Z.upkeepTotal();
    /* Normal player, Dec 19: the Lodge first. Once it can be built, wood is kept for it: nothing else that costs wood is started until the Lodge is up */
    AP.holdWood = on('lodge') && ok('hq2') && !have('hq2'); if (AP.holdWood && !W.buildings.some((b) => b.upg && b.upg.to === 'hq2') && place('hq2')) AP.events.push('lodge@d' + S.day);
    if (S.hour === 12) { AP.wTrend = S.water - (AP.w12 ?? S.water); AP.fTrend = S.food - (AP.f12 ?? S.food); AP.w12 = S.water; AP.f12 = S.food; }
    const needW = st.wNet < .5 || (S.water < 25 && (AP.wTrend || 0) < 0), needF = st.fNet < .5 || (S.food < 25 && (AP.fTrend || 0) < 0);
    const famN = (f) => W.buildings.filter((b) => D[b.type].fam === f).length + (S.sites || []).filter((q) => D[q.type].fam === f).length;
    if (on('supply') && needW) { if (!place('well') && !place('water') && famN('water') < 3 + Math.floor(S.sv.length / 4)) place('barrel'); }   /* 3D.110: water grows with the town, as a player would build it */
    if (on('supply') && needF) { if (!place('irrig') && !place('field') && famN('farm') < 4) place('farm'); }
    /* 3D.301 herb beds: a player short of medicine with food to spare turns one garden over to herbs, and back when medicine is plentiful or food runs short */
    if (on('herbs') && Z.setHerbs && S.hour === 10) { const farms = W.buildings.filter((b) => D[b.type].fam === 'farm' && !b.burnt), herb = farms.filter((b) => b.herbs);
      if (!herb.length && farms.length >= 2 && (S.meds || 0) < 6 && !needF && S.food > 30) Z.setHerbs(farms.sort((a, b) => D[a.type].out - D[b.type].out)[0], true);
      else if (herb.length && ((S.meds || 0) > 15 || needF)) for (const b of herb) Z.setHerbs(b, false); }
    if (on('supply') && needW && S.water < 8 && S.trader && S.trader.mode === 'stay') Z.traderTrade(3);
    // the building the next town star needs (Upgrade Town "Build X" condition)
    if (on('rank')) { const rq = Z.RANK_REQ && Z.RANK_REQ[S.rank]; if (rq && !have(rq.build) && ok(rq.build) && S.mat - D[rq.build].mat >= reserve * .5) place(rq.build); }
    /* Normal player, Dec 19: a level that needs a Banner. Before (or after losing) a stronghold, a player takes the peaceful routes too:
       the Founders' Festival when the town qualifies, and the Radio Tower (Civic Banner) ahead of the rest of the plan */
    if (on('banner') && Z.needsBanner && Z.needsBanner() && !(S.banners || []).some((b) => !b.used)) {
      if (Z.holdEvent && S.hour === 12 && (S.lastEventDay ?? -1) < S.day && Z.holdEvent('festival')) AP.events.push('festival@d' + S.day);
      if (!have('radio') && ok('radio') && !(S.sites || []).some((q) => q.type === 'radio') && place('radio')) AP.events.push('radio tower@d' + S.day); }
    // build plan
    const blocked = (t) => AP.long && D[t] && ['meds', 'cloth', 'fuel'].some((r) => (Z.bCost(D[t])[r] || 0) > (S[r] || 0));   /* AP.long: a player skips a building he has no medicine, cloth or fuel for and builds the next one (the old bot waited for a Clinic's 2 medicine for 80 days) */
    let next = null; const want = {}; if (on('plan')) for (const t of (AP.plan || PLAN)) { want[t] = (want[t] || 0) + 1; if (blocked(t)) continue; if (have(t) < want[t]) { if (AP.long) { if (S.mat - D[t].mat >= reserve * .5 && place(t)) break; if (ok(t) && !Z.canPay(Z.bCost(D[t])) && !next) next = t; continue; }   /* AP.long: what cannot be built now does not hold up the rest; scrap and wood are saved for the first one that is only short of materials */ next = t; if (S.mat - D[t].mat >= reserve * .5) { place(t); next = null; } break; } }
    AP.saving = next ? D[next].mat + reserve * .5 : 0; AP.saveW = next ? D[next].wood || 0 : 0; AP.core = ['barrel', 'farm', 'tent', 'bench'].every((t) => have(t) > 0);
    if (on('plan') && (AP.long || PLAN.every((t, i) => !ok(t) || blocked(t) || have(t) >= PLAN.slice(0, i + 1).filter((q) => q === t).length))) for (const t of LATE) if (ok(t) && !blocked(t) && have(t) < (t === 'tent' ? 5 : t === 'cabin' ? 3 : t === 'scrapyard' ? 2 : 1)) { if (S.mat - D[t].mat >= reserve && place(t)) break; if (!AP.long) break; }
    // walls from day 2
    if (on('walls') && S.day >= 2 && AP.core && Z.hqTier() >= 2 && !AP.nowalls)   /* V3D.26: walls once the Lodge stands (before that, wood goes to buildings) */ walls(Math.max(reserve + 6, AP.saving));   /* V3D.26: walls once the Lodge stands */   /* economy first; walls only from spare parts */
    // territory
    const n = Wd.TERRITORY[(S.terr || 0) + 1]; if (on('territory') && n && S.ren >= n.ren && S.mat >= n.mat + (AP.full ? 4 : reserve + 15)) { if (Z.expandTerritory()) { AP.full = false; AP.ringDone = false; } if (S.terr && !AP.events.includes('expand ' + S.terr)) AP.events.push('expand ' + S.terr + '@d' + S.day); }
    // 3D.77 ammo: gunners need rounds: an Ammo Bench and a Mechanic to run it (a second bench when ammo runs low)
    if (on('ammo') && Z.gunners) { const g = Z.gunners().length, nb = have('ammobench') + (S.sites || []).filter((q) => q.type === 'ammobench').length;
      if (g && ok('ammobench') && (nb === 0 || (nb < 2 && (S.ammo || 0) < 6 * g && S.hour === 14)) && S.mat - D.ammobench.mat >= reserve * .5) place('ammobench');
      const needM = W.buildings.filter((b) => ['ammobench', 'ammofactory', 'fuelstill', 'generator', 'pump'].includes(b.type)).length;
      if (S.hour === 9 && Z.changeProfession && S.sv.filter((q) => q.job === 'Mechanic').length < Math.min(2, needM)) { const c = S.sv.filter((q) => (q.job === 'Civilian' || q.job === 'Cook') && q.hp > q.max * .5 && !['down', 'hospital', 'away'].includes(q.mode))[0]; if (c) Z.changeProfession(c, 'Mechanic'); } }
    // 3D.76 traps (an attentive player): spikes and wire on the north side, re-armed and a lure set on boss days
    if (on('traps') && AP.expert && Z.tryTrap && S.rank >= 2 && S.hour === 16) { const Zn = Wd.WALLZONE, cx = Math.round((Zn.x0 + Zn.x1) / 2); let n = Z.trapMap().size;
      for (let dx = -3; dx <= 3 && n < Math.floor(Z.trapMax() * .7) && S.mat > 24; dx++) for (const [t, dy] of [['spikes', 2], ['wire', 1]]) { if (n >= Math.floor(Z.trapMax() * .7)) break; const r = Z.tryTrap(cx + dx, Zn.y0 - dy, t); if (r.ok) n++; }
      if (S.day === S.nextBoss && S.rank >= 3 && Z.tryTrap) Z.tryTrap(cx, Math.max(0, Zn.y0 - 4), 'lure');
      if (Z.rearmAll && Z.trapsSpent().length && S.mat > 16) Z.rearmAll(); }
    // crafting: weapons for fighters with only a pipe
    // trader
    if (on('trader') && S.trader && S.trader.mode === 'stay') {
      if (on('gear')) S.trader.stock.forEach((o, i) => { const it = o.k === 'item' && !o.sold && Z.ITEMS[o.id]; if (!it || it.slot !== 'weapon') return; const bare = S.sv.find((q) => !(q.eq || {}).weapon || ((Z.ITEMS[q.eq.weapon] || {}).atk || 0) < it.atk); if (bare && S.mat > (o.cost.mat || 0) + 25 && S.food > 15 && Z.traderBuy(i)) { Z.equip(bare, o.id); X.traderW = (X.traderW || 0) + 1; } });   /* Normal player, Dec 19: before the Armory, the trader's weapons go to whoever fights bare-handed */
      const pi = S.trader.stock.findIndex((o) => o.k === 'pet' && !o.sold); if (pi >= 0 && S.food > 18 && S.water > 18) { if (Z.traderBuy(pi)) AP.events.push('pet@d' + S.day); }
      const owner = S.sv.find((q) => !q.pet); if ((S.pets || []).length && owner) Z.givePet(owner, 0);
      if (S.food > Z.supplyCap() * .8) Z.traderTrade(0); if (S.water > Z.supplyCap() * .8) Z.traderTrade(1);
    }
  };
  AP.extra = function () {   /* Balance chat, 5 Dec: the new measurements for the day line */
    const F = (q) => (Z.flOf ? Z.flOf(q) : 0), sv = S.sv, fams = {}, up = { t1: 0, t2: 0, t3: 0 };
    for (const b of W.buildings) { const d = D[b.type]; if (!d || !d.fam) continue; const ladder = Object.values(D).filter((x) => x.fam === d.fam).length; if (ladder < 2) continue; up['t' + Math.min(3, d.tier || 1)]++; }
    const lv = sv.map((q) => q.l || 1), broken = allWalls().filter((w) => w.broken).length;
    return { tins: Z.tinsNow ? Z.tinsNow() : null, eat: Z.eatMode ? Z.eatMode() : null, pickles: +(S.pickles || 0).toFixed(1), parts: Math.round(S.parts || 0), pkOk: !!(Z.pickleOk && Z.pickleOk()),
      fl: sv.length ? Math.round(sv.reduce((a, q) => a + F(q), 0) / sv.length) : 0, flPast: sv.filter((q) => F(q) >= (Z.FL ? Z.FL.line : 55)).length, jars: sv.filter((q) => q.jar).length, fever: sv.filter((q) => q.fever).length, graves: S.graves || 0,
      x: JSON.parse(JSON.stringify(X)), up, lvAvg: lv.length ? +(lv.reduce((a, b) => a + b, 0) / lv.length).toFixed(1) : 0, lv5: lv.filter((l) => l >= 5).length, lv10: lv.filter((l) => l >= 10).length,
      trainPts: S.trainPts || 0, wBroken: broken, edges: W.edges ? W.edges.size : 0, tileWalls: W.walls.size, meds: +(S.meds || 0).toFixed(1), cloth: +(S.cloth || 0).toFixed(1) };
  };
  AP.seen = new Set(S.sv); AP.joins = {};
  AP.snap = function () {
    for (const q of S.sv) if (!AP.seen.has(q)) { AP.seen.add(q); { const k = q.src || 'other'; AP.joins[k] = (AP.joins[k] || 0) + 1; } }
    const sv = S.sv, per = Wd.perimeter(W), wl = allWalls();
    return { d: S.day, sv: sv.length, fallen: (S.fallen || []).length, down: sv.filter((q) => q.mode === 'down' || q.mode === 'hospital').length,
      food: Math.round(S.food), water: Math.round(S.water), sup: Z.supplyCap ? Z.supplyCap() : null, need: Z.rationNeed ? Z.rationNeed() : null, ffam: W.buildings.filter((b) => D[b.type].fam === 'food' && !b.burnt).map((b) => b.type).join('+'), wfam: W.buildings.filter((b) => D[b.type].fam === 'water' && !b.burnt).map((b) => b.type).join('+'), mat: Math.round(S.mat), wood: Math.round(S.wood || 0), stumps: Object.values(S.nodes || {}).filter((n) => n.left <= 0).length, rp: Math.round(S.rp || 0), ren: S.ren, rank: S.rank, terr: S.terr || 0,
      leg: Z.legacyDone ? Z.legacyDone() : 0, fin: S.finale ? S.finale.night : null, won: S.won ? S.won.day : null, score: S.won ? S.won.score : null,
      kills: S.kills, cap: Z.popCap(), joins: { ...AP.joins }, nb: W.buildings.length, walls: wl.length, sealed: per.sealed, wallHp: wl.length ? Math.round(100 * wl.reduce((a, w) => a + w.hp / w.max, 0) / wl.length) : 0,
      inc: S.incidents || 0, burnt: W.buildings.filter((b) => b.burnt).length, boss: S.bossKills || 0, unpaid: W.buildings.filter((b) => b.unpaid).length, upkeep: +Z.upkeepTotal().toFixed(1),
      lvl: +(sv.reduce((a, q) => a + q.l, 0) / Math.max(1, sv.length)).toFixed(1), sat: Math.round(sv.reduce((a, q) => a + (q.sat || 0), 0) / Math.max(1, sv.length)),
      hpAvg: Math.round(100 * sv.reduce((a, q) => a + q.hp / q.max, 0) / Math.max(1, sv.length)), z: S.z.filter((z) => z.hp > 0).length, res: Object.keys(S.res || {}).length,
      grade: S.lastReview ? S.lastReview.grade + S.lastReview.total : '', hl: S.lvl || 0, lvUp: S.lvUp ? Math.round(S.lvUp.left / 1000) : null, ban: (S.banners || []).map((b) => b.route[0] + (b.used ? '·' : '')).join(''), fac: S.fac ? Object.entries(S.fac).map(([k, f]) => k[0] + Math.round(f.att || 0) + (f.ally ? 'A' : '') + (f.beaten ? 'B' + f.beaten : '')).join(' ') : '', ex: S.ex ? Object.values(S.ex).reduce((a, b) => a + b, 0) : 0, spec: S.sv.filter((q) => q.spec).length, hyb: S.sv.filter((q) => q.hyb).length, veh: Object.keys(S.veh || {}).join('+'), fuel: Math.round(S.fuel || 0), dogs: (S.pets || []).length, stone: Math.round(S.stone || 0), meds: Math.round(S.meds || 0), ammo: Math.round(S.ammo || 0),
      friends: (() => { let f = 0, c = 0; for (const a of sv) for (const [id, v] of Object.entries(a.rel || {})) if (+id > a.id) { if (v >= 80) c++; else if (v >= 50) f++; } return f + '/' + c; })(), couples: sv.filter((q) => q.partner).length / 2 | 0, kids: (S.kids || []).length, born: S.born || 0, pop: sv.length + (S.kids || []).length + '/' + Z.popCap() };
  };
})();
