window.NB = (() => {
  const inside = (w) => { const B = Wd.BUILD; return w.x >= B.x0 && w.x <= B.x1 + 1 && w.y >= B.y0 && w.y <= B.y1 + 1; };
  const zs = () => S.z.filter((z) => z.hp > 0 && !z.human && !z.zoo && z.mode !== 'zleave' && z.mode !== 'appear' && !z.hold);
  const boss = () => S.z.find((z) => z.type === 'boss' && z.hp > 0 && z.mode !== 'zleave' && !z.hold);
  const closePops = () => { for (let i = 0; i < 6; i++) { const b = [...document.querySelectorAll('#eventModal button')]; if (!b.length) break; b[b.length - 1].click(); } };
  const sideOf = () => bcSide();
  function spot(side, o, al) { const B = Wd.BUILD, cx = Math.round((B.x0 + B.x1) / 2), cy = Math.round((B.y0 + B.y1) / 2); return side === 'n' ? [cx + al, B.y0 - o] : side === 's' ? [cx + al, B.y1 + o] : side === 'w' ? [B.x0 - o, cy + al] : [B.x1 + o, cy + al]; }
  function calm() {   /* the same start for every arm: 18:00 on a boss day, streets empty, nobody away, people as the save left them but on their feet */
    S.z.length = 0; S.vanguard = null; S.bossOn = null; S.mobLeft = 0; S.crisis = null; S.crisisNext = S.day + 9; S.dh = null; S.finale = null; S.nextRaid = S.day + 9; S.graceUntil = 0; S.trip = null;
    for (const q of S.sv) { if (['down', 'hospital', 'away', 'errand'].includes(q.mode) || q.hp <= 0) { q.mode = 'free'; q.stateTicks = 0; q.fever = null; } q.carrying = null; q.rescuing = null; q.rescuer = null; q.target = null; q.fleeT = 0; q.path = null; q.hp = Math.max(q.hp, q.max * .7); if (!q.w) q.w = tc(townCentre().x, townCentre().y); }
    S.hour = 6; tick -= tick % 1000; S.nextBoss = S.day; S.bossWaits = 2; S.bossSide = null; S.bossSideDay = null; bcSide(); S.food = Math.max(S.food, 30); S.water = Math.max(S.water, 30); S.help = { ...(S.help || {}), auto: S.day + 9 };
  }
  /* 27 Dec: the boss day is lived from 06:00 (a save is taken at any hour, with people worn out by a night that is then not slept off) */
  function day() { S.hour = 6; let n = 0; const d0 = S.day; while (S.hour < 18 && S.day === d0 && n++ < 20000) { simTick(); if (n % 20 === 0) { __flushTimers(); if (n % 60 === 0) { closePops(); if (bodyTick) bodyTick(); } } } }
  function ready() {   /* what a player who used the warning could have done by dusk */
    const side = sideOf(); for (const q of S.sv) if (!['down', 'hospital', 'away'].includes(q.mode)) q.hp = q.max;
    for (const e of allWalls()) { e.broken = false; e.open = 0; e.hp = e.max; }
    const B = Wd.BUILD; if (world.edges) { const E = [...world.edges.values()], h = side === 'n' || side === 's', L = E.filter((e) => e.s === (h ? 'h' : 'v')).map((e) => h ? e.y : e.x), at = side === 's' || side === 'e' ? Math.max(...L) : Math.min(...L); for (const e of E) if (e.type !== 'gate' && e.s === (h ? 'h' : 'v') && Math.abs((h ? e.y : e.x) - at) < 2.1) e.spk = 1; }
    S.meds = Math.max(S.meds || 0, 10); S.ammo = Math.max(S.ammo || 0, 400); for (const q of S.sv) if (weaponOf(q).mag) q.ammo = weaponOf(q).mag;
    if ((S.lvl || 1) >= 5) S.ex = { pipebomb: 2, molotov: 2, grenade: 0, ...(S.ex && S.ex.grenade ? { grenade: S.ex.grenade } : {}) };
    const kinds = ['log', 'spikes', 'log', 'wire', 'spikes', 'wire', 'firetrench', 'mine'].filter((k) => TRAP_DEFS[k] && (S.lvl || 1) >= 3); let n = 0; const max = Math.min(trapMax(), 10);
    for (const t of trapMap().values()) t.ch = TRAP_DEFS[t.type].ch;
    for (const o of [2, 3, 1, 4]) for (const al of [0, 1, -1, 2, -2, 3, -3]) { if (n >= max || !kinds.length) break; const [x, y] = spot(side, o, al); if (trapMap().has(x + ',' + y) || Wd.buildingAt(world, x, y) || Wd.wallAt(world, x, y) || !Wd.walkable(world, x, y, true)) continue; const k = kinds[n % kinds.length]; trapMap().set(x + ',' + y, { x, y, type: k, ch: TRAP_DEFS[k].ch }); n++; }
    S.posts = S.posts || []; for (const al of [-2, 2, 0, -4, 4]) { if (S.posts.filter((p) => p.nb).length >= Math.min(3, postMax())) break; const [x, y] = spot(side, 0, al); if (Wd.walkable(world, x, y, true) && !Wd.buildingAt(world, x, y)) S.posts.push({ x, y, holder: 'auto', sched: 'night', cur: null, nb: 1 }); }
    S.policy = 'defend'; Wd.bump(world); return n;
  }
  /* a good commander: everyone holds just inside where the horde comes in, focuses, uses medkits and throws, goes for the boss when it is close */
  let last = 0;
  function command() {
    if (tick - last < 60) return; last = tick; if (!CMD) { if (cmdCan()) cmdStart(); if (!CMD) return; }
    cmdJoinAll(); const F = cmdFighters(), Z = zs(), b = boss(), c = townCentre(); if (!F.length) return;
    const near = (q, r) => Z.filter((z) => dist(z.w, q.w) < r).length;
    const Zin = Z.filter((z) => nearTown(z.w)), hot = Zin.length ? Zin.slice().sort((a, z) => dist(a.w, c) - dist(z.w, c)).slice(0, 8) : [];
    for (let k = 0; k < 2; k++) { const low = F.filter((q) => q.hp < q.max * .5 && !insideBuilding(q)).sort((a, z) => a.hp / a.max - z.hp / z.max)[0]; if (low && (S.meds || 0) >= 1) cmdMed(low.id); }
    if (cmdExN() && !(S.exCD > tick)) { let best = null, bn = 0; for (const z of Zin) { const n = Zin.filter((o) => dist(o.w, z.w) < 1.4).length + (z.boss ? 4 : 0); if (n > bn && S.sv.every((q) => q.hp <= 0 || insideBuilding(q) || dist(q.w, z.w) > 1.4) && F.some((q) => dist(q.w, z.w) < 5.8 && !insideBuilding(q))) { bn = n; best = z; } } if (best && bn >= 5) cmdThrow({ ...best.w }); }
    const fight = F.filter((q) => near(q, 1.8)); if (fight.length >= 2) for (const q of fight) if (cmdAbil(q).k !== 'aim' && !cmdCdLeft(q) && q.hp > q.max * .5) cmdUseAbil(q); for (const q of F) if (cmdAbil(q).k === 'aim' && q.target && !cmdCdLeft(q)) cmdUseAbil(q);
    const goBoss = b && nearTown(b.w, 2);
    for (const q of F) { if (!cmdFit(q)) { if (q.cmd.st !== 'back') { q.cmd.st = 'back'; q.cmd.order = null; q.cmd.moveTo = null; } continue; }
      if (q.cmd.st === 'back' && q.hp > q.max * .6) { q.cmd.st = 'attack'; q.cmd.at = null; }
      if (goBoss && q.hp > q.max * .5) { if (q.cmd.order !== b) { q.cmd.order = b; q.cmd.moveTo = null; cmdCome(q); } continue; }
      if (q.cmd.order && q.cmd.order.hp > 0) continue;
      const t = hot.length ? hot.map((z) => [z, dist(z.w, q.w) + (F.filter((o) => o.cmd && o.cmd.order === z).length >= 3 ? 6 : 0) + z.hp / 80]).sort((a, z) => a[1] - z[1])[0][0] : null;   /* three to a zombie at most, the ones deepest in town first */
      if (t && inside(t.w)) { q.cmd.order = t; q.cmd.moveTo = null; cmdCome(q); } }
    cmdPanel();
  }

  /* 27 Dec: the player with the stick. stick: runs at the nearest zombie, steps back out of a crowd, touches nothing else (the other squads defend). lead: also medkits, skill, bomb, and sends the other squads to the thickest place and at the boss. rush: runs in and never steps back */
  let way = null, wayT = 0;
  function stick(who) {
    OPTS.stick = true; OPTS.squads = 2; if (!CMD) { if (!cmdCan()) return; cmdStart(); if (!CMD || !TK) return; NB.took = (NB.took || 0) + 1; NB.sq = TK.n; }
    if (!TK || !TK.real) { NB.odd = (NB.odd || 0) + 1; return; } const l = tkLead(); if (!l) { TK.bot = null; return; }
    const Z = tkFoes().filter((z) => !z.hold), inn = (z) => nearTown(z.w, 2), b = Z.find((z) => z.type === 'boss' && inn(z)), t = who === 'lead' && b && l.hp > l.max * .5 ? b : Z.filter(inn).sort((a, z) => dist(a.w, l.w) - dist(z.w, l.w))[0];
    if (!t) { TK.bot = null; } else { const d = dist(t.w, l.w), near = Z.filter((o) => dist(o.w, l.w) < 1.7).length, rng = !!weaponOf(l).ranged, u = { x: (t.w.x - l.w.x) / (d || 1), y: (t.w.y - l.w.y) / (d || 1) };
      if (who !== 'rush' && tick % 240 < 90 && (near > 2 || (who === 'lead' && l.hp < l.max * .4 && near))) TK.bot = { x: -u.x, y: -u.y }; else if (d < (rng ? 4 : 1.3)) TK.bot = null; else { if (!way || tick - wayT > 60) { way = Wd.findPath(world, tileOf(l.w), tileOf(t.w), false, 0); wayT = tick; } let v = u; if (way && way.length > 1) { const i = way.findIndex((q) => q.x === tileOf(l.w).x && q.y === tileOf(l.w).y), n = way[Math.min(way.length - 1, i + 1)]; if (n) { const dx = n.x + .5 - l.w.x, dy = n.y + .5 - l.w.y, m = Math.hypot(dx, dy) || 1; v = { x: dx / m, y: dy / m }; } } TK.bot = v; } }
    if (who !== 'lead' || tick - last < 60) return; last = tick;
    if (tkHeal() && tkHeal().hp < tkHeal().max * .5) tkBtn('heal'); const nb = Z.filter((z) => dist(z.w, l.w) < 5).length; if (nb >= 5 && cmdExN() && !(S.exCD > tick) && tkBombAt(l)) tkBtn('bomb'); if (nb >= 2 && !cmdCdLeft(l) && l.hp > l.max * .5) tkBtn('skill');
    if (b && TK.z[tkMe()] !== b && dist(b.w, l.w) < 9) { TK.z[tkMe()] = b; }
    if (tick % 300 < 60) for (const k of tkOthers()) { const M = tkUp(k).filter(cmdFit); if (!M.length) continue; if (b) { if (TK.z[k] !== b) tkSend(k, b); continue; } if (TK.job[k] !== 'def') continue; const far = Z.filter((z) => inn(z) && dist(z.w, l.w) > 9); if (far.length > 2) tkSend(k, far[0]); }
  }
  function run(arm) {
    const [prep, cmd, rule] = arm.split(':'); window.ZH_NO_REVEAL = true; if (document.getElementById('title')) titleOn = false;
    if (rule) RULES[rule].on(); const ORD = prep.startsWith('ord'); calm(); if (ORD) { S.nextBoss = S.day + 9; S.bossDay = S.day - 1; } day(); let traps = 0; if (prep.startsWith('tired')) for (const q of S.sv) q.hp = q.max * .5; if (prep === 'ready' || prep === 'ordready') traps = ready(); if (prep === 'tiredready') { S.meds = Math.min(S.meds || 0, 3); const m0 = S.meds; traps = ready(); let k = 0; for (const [key] of [...trapMap()]) if (k++ >= 4) trapMap().delete(key); S.meds = Math.max(m0, 2); S.ex = {}; for (const q of S.sv) q.hp = q.max * .6; } if (rule && RULES[rule].prep && prep.endsWith('ready')) RULES[rule].prep(sideOf());
    const d0 = S.day, k0 = S.kills, pop0 = S.sv.length, up0 = S.sv.filter((q) => q.hp > 0).length, bk0 = S.bossKills || 0, f0 = (S.fallen || []).length, bl0 = world.buildings.filter((b) => b.burnt).length, w0 = allWalls().filter((w) => w.broken).length, mat0 = S.mat, m0 = S.meds, a0 = S.ammo, ren0 = S.ren;
    const bh = () => world.buildings.reduce((a, b) => { bHp(b); return a + (b.burnt ? 0 : b.hp); }, 0), bh0 = bh(), wh = () => allWalls().reduce((a, w) => a + Math.max(0, w.broken ? 0 : w.hp), 0), wh0 = wh();
    window.TRB = 1; const o = { fb: fenceBox(), bb: { ...Wd.BUILD }, wl: allWalls().length, lvl: S.lvl, pop: pop0, fighters: S.sv.filter(isFighter).length, mob: bossMob(), side: sideOf(), sent: 0, peak: 0, traps, bossMax: 0, bossMin: 1, bossDead: null, bossIn: null, reach: 0, downs: 0, tl: [], win: null };
    const wasDown = new Set(), sentS = new WeakSet(), hurtB = new Set(); let n = 0; o.fpow = S.sv.filter(isFighter).reduce((a, q) => a + (q.lvl || q.level || 1), 0); o.avg = +avgLevel().toFixed(1);
    const FIN = prep.startsWith('fin'), pr = FIN ? prep.slice(3) : prep, HRS = FIN ? 79 : 31, nights = []; let nk = 0, hdone = -1;
    if (FIN) { S.nextBoss = S.day + 9; S.finale = { day: S.day, night: 0, lost0: 0, pop0: popAll() }; S.won = null; if (pr === 'ready') o.traps = ready(); }
    while ((S.day - d0) * 24 + S.hour < HRS && n++ < 70000) {
      if (FIN && hdone !== tick && tick % 1000 === 0) { hdone = tick; if (S.hour === 18 && S.day > d0 && pr === 'ready') { for (const q of S.sv) if (q.mode !== 'down' && q.hp > 0) q.hp = Math.min(q.max, q.hp + q.max * .3); const keep = S.sv.map((q) => q.hp); ready(); S.sv.forEach((q, i) => { q.hp = keep[i]; }); } if (S.hour === 7 && S.day > d0) { nights.push([S.kills - k0 - nk, S.sv.filter((q) => q.hp > 0 && q.mode !== 'down').length, S.sv.filter((q) => q.mode === 'down').length, S.nightSpawned0 || 0]); nk = S.kills - k0; } }
      if (TK) TK.last0 = TK.lead; simTick(); if (n % 20 === 0) { __flushTimers(); if (n % 60 === 0) { closePops(); if (bodyTick) bodyTick(); } }
      if (cmd === 'on') { if (n === 1) OPTS.stick = false; if (n % 20 === 0) command(); } else if (cmd !== 'off') { if (n % 6 === 0) stick(cmd); }
      if (rule && RULES[rule].tick) RULES[rule].tick(n);
      if (window.TRB && n % 200 === 0) { const B = S.z.find((z) => z.type === 'boss' && z.hp > 0); if (B) (o.trb = o.trb || []).push([+(S.hour + tick % 1000 / 1000).toFixed(1), +B.w.x.toFixed(1), +B.w.y.toFixed(1), +fenceGap(B.w).toFixed(1), B.mode, B.target ? 'T' : '', B.wallT ? 'W' + Math.round(B.wallT.hp) : '', B.raid ? 'R' + B.raid.t : '', townHurt() ? 'H' : '', Math.round(B.hp / B.max * 100), 'f' + S.sv.filter((q) => q.focusUntil > tick).length, 'e' + S.sv.filter((q) => q.target === B).map((q) => q.mode.slice(0, 2) + dist(q.w, B.w).toFixed(0)).join(','), 'F' + S.sv.filter((q) => isFighter(q)).map((q) => q.mode.slice(0, 4) + Math.round(100 * q.hp / q.max)).join(',')].join(' ')); }
      if (!rule && n % 20 === 0) { const B = S.z.find((z) => z.type === 'boss' && z.hp > 0); if (B) { const h = S.hour + tick % 1000 / 1000; if (B.held && o.held == null) o.held = h; if (B.come && o.turn == null) { o.turn = h; o.fell = (S.kills - k0) / o.mob; } if (B.lmp) o.lmp = 1; if (B.come && fenceGap(B.w) <= 0) o.inside = 1; if (B.raid) { o.raid = B.raid.n; o.rt = B.raid.t; } if (B.loot) { o.smash = 1; o.loot = B.loot; } } if (typeof BN === 'undefined') o.old = 1; }
      for (const q of S.sv) { const h = Math.max(0, q.hp); if (q.__h != null && h < q.__h) o.hpLost = (o.hpLost || 0) + (q.__h - h) / q.max; q.__h = h; } if (n % 30 === 0) { for (const z of S.z) if (z.mob && !sentS.has(z)) { sentS.add(z); o.sent++; } o.peak = Math.max(o.peak, S.z.filter((z) => z.hp > 0 && !z.human && !z.zoo && z.mode !== 'zleave').length); for (const q of world.buildings) if (q.burnt) hurtB.add(q.x + ',' + q.y); const b = boss(); if (b) { o.bossMax = Math.max(o.bossMax, b.max); o.bossMin = Math.min(o.bossMin, b.hp / b.max); if (o.bossIn == null && nearTown(b.w)) o.bossIn = S.hour; if (S.sv.some((q) => q.target === b && ['attack', 'recover'].includes(q.mode))) o.reach++; }
        if ((S.bossKills || 0) > bk0 && o.bossDead == null) o.bossDead = +(((S.day - d0) * 24 + S.hour) + (tick % 1000) / 1000).toFixed(1);
        for (const q of S.sv) { if (q.mode === 'down') { if (!wasDown.has(q.id)) { wasDown.add(q.id); o.downs++; (o.who = o.who || []).push((TK ? (q.id === TK.last0 ? 'L' : tkSq(q) == null ? (isFighter(q) ? 'P' : 'n') : tkSq(q) === tkMe() ? 'S' : 'D') : isFighter(q) ? 'f' : 'n') + (fenceGap(q.w) > 0 ? 'o' : 'i') + '@' + S.hour); } } else wasDown.delete(q.id); } }
      if (tick % 1000 === 0) { const F = S.sv.filter(isFighter); o.tl.push([S.hour, S.kills - k0, zs().length, F.filter((q) => q.hp > 0 && ['chase', 'attack', 'recover'].includes(q.mode)).length, F.filter((q) => ['hide', 'hiding', 'goFacility', 'useFacility', 'hospital'].includes(q.mode)).length, F.filter((q) => q.mode === 'down').length]); }
    }
    o.everB = hurtB.size - bl0; { const B = S.z.find((z) => z.type === 'boss'); } o.raided = S.nightLog && S.nightLog.bn ? S.nightLog.bn.k : (bnLast && bnLast.bn ? bnLast.bn.k : null); o.kills = S.kills - k0; o.dead = pop0 - S.sv.filter((q) => q.hp > 0 || q.mode === 'down').length; o.fallen = (S.fallen || []).length - f0; o.bdmg = Math.round(bh0 - bh()); o.btot = Math.round(bh0); o.wdmg = Math.round(wh0 - wh()); o.bk = S.lastBoss; o.wreck = world.buildings.filter((b) => b.burnt).length - bl0; o.walls = allWalls().filter((w) => w.broken).length - w0; o.left = zs().length; o.hp = +(S.sv.reduce((a, q) => a + Math.max(0, q.hp) / q.max, 0) / S.sv.length).toFixed(2); o.downAtEnd = S.sv.filter((q) => q.mode === 'down').length; o.scrap = Math.round(S.mat - mat0); o.meds = +(S.meds - m0).toFixed(1); o.ammo = Math.round(S.ammo - a0); o.ren = S.ren - ren0; o.nights = nights; o.conv = FIN ? !!S.won : undefined; o.terr = __terr.slice(0, 2);
    o.took = NB.took || 0; o.sq = NB.sq; o.odd = NB.odd; o.wound = +(o.hpLost || 0).toFixed(1);
    if (rule && RULES[rule].end) Object.assign(o, RULES[rule].end()); return o;
  }
  /* the horde turns when SH of it has been put down: no more come out of the dark, the boss comes to the fence at once, and the fighters go for him together by themselves (WK: he is weaker by that share if the town prepared) */
  let T = null;
  const turnRule = (SH, WK, AUTO) => ({ on() { T = { k0: S.kills, at: null, wk: false, prep: false }; }, prep() { T.prep = true; },
    tick(n) { if (n % 20) return; const b = boss(), mob = bossMob();
      if (T.at == null && (S.vanguard || S.bossOn != null) && (S.kills - T.k0) >= mob * SH) { T.at = S.hour; T.share = (S.kills - T.k0) / mob; if (S.vanguard) { const v = S.vanguard; v.left = 0; v.until = 0; } S.mobLeft = 0; }
      if (T.at != null && S.mobLeft) S.mobLeft = 0;
      if (b && WK && T.prep && !T.wk) { T.wk = true; b.max = Math.round(b.max * (1 - WK)); b.hp = Math.min(b.hp, b.max); }
      if (AUTO && b && T.at != null && !CMD && nearTown(b.w, 1) && !(S.focusT > tick) && n % 60 === 0) focusBoss(); },
    end() { return { turn: T.at, wk: T.wk }; } });
  /* 25 Dec, the story version: he stays on the road and drives the horde; when a third has fallen, or at 04:00, he comes himself; nothing new comes after him; set traps on his side make him limp (slower, and hits land harder: HK) */
  const storyRule = (HK, SH = .33) => ({ on() { T = { k0: S.kills, at: null, prep: false, in: 0, late: 0 }; BOSS_LAST.share = 99; BOSS_LAST.hours = 99; },
    prep() { T.prep = nTr() >= 4; },
    tick(n) { if (n % 20) return; const b = boss(), v = S.vanguard, mob = bossMob();
      if (v && T.at == null && (S.kills - T.k0) >= mob * SH) { T.at = S.hour + tick % 1000 / 1000; v.left = 0; v.until = 0; }
      else if (v && !T.late && S.hour >= 2 && S.hour < 6) { T.late = 1; v.left = 0; v.until = 0; }
      if (S.mobLeft) S.mobLeft = 0;
      if (b && !b.plc) { b.plc = 1; for (const o of [7, 6, 8, 5, 9]) { let ok = 0; for (const al of [0, 2, -2, 4, -4]) { const [x, y] = spot(sideOf(), o, al); if (Wd.inMap(x, y) && Wd.walkable(world, x, y, true) && !Wd.buildingAt(world, x, y)) { b.w = tc(x, y); b.path = null; ok = 1; break; } } if (ok) break; } }   /* he has been standing on the road in sight of the fence */
      if (b && T.prep && !b.lmp) { b.lmp = 1; b.slow3 = 1; b.max = Math.round(b.max / HK); b.hp = Math.min(b.hp, b.max); }
      if (b && inside(b.w)) T.in = 1; if (b && S.hour === 5 && inside(b.w)) T.end = 1; if (b && nearTown(b.w)) T.near = T.near ?? S.hour + tick % 1000 / 1000;
      if (b && !CMD && nearTown(b.w, 1) && !(S.focusT > tick) && n % 60 === 0) focusBoss(); },
    end() { return { turn: T.at, wk: T.prep, inside: T.in, smash: T.end || 0, near: T.near }; } });
  const nTr = () => [...trapMap().values()].filter((t) => t.ch > 0 && t.type !== 'lure' && t.type !== 'decoy').length;
  const RULES = {
    story: storyRule(1), story14: storyRule(1.4), story17: storyRule(1.67),
    weak: turnRule(9, .4, 0), turn: turnRule(.33, 0, 1), turnw: turnRule(.33, .4, 1), turn25: turnRule(.25, .4, 1),
    hold: { on() {}, tick(n) { if (n % 60 || CMD || !isNight()) return; const b = boss(), side = sideOf(), [x, y] = spot(side, -1, 0);   /* plan 1: the fighters stand together just inside the fence on that side */
        S.sv.filter((q) => cmdAble(q) && canFight(q) && !q.rescuing && !q.carrying).forEach((q, i) => { if (['chase', 'attack', 'recover', 'hiding', 'hide'].includes(q.mode) && dist(q.w, { x, y }) < 6) return; if (dist(q.w, { x, y }) > 3) { const c = Wd.nearestWalkable(world, x + (i % 5) - 2, y - (i > 4 ? 1 : 0)); if (c && !['chase', 'attack', 'recover'].includes(q.mode)) { enterFree(q, 0); q.dest = { x: c.x + .5, y: c.y + .5 }; q.mode = 'walk'; q.purpose = 'post'; q.stateTicks = 900; } } }); } },
    hunt: { on() {}, tick(n) { if (n % 60 || CMD) return; const b = boss(); if (b && nearTown(b.w, 1) && !(S.focusT > tick)) focusBoss(); } },   /* plan 2: all together on the leader once he is at the fence (today's Focus button, pressed for them) */
    hide: { on() {}, tick(n) { if (n % 60 || CMD || !isNight() || S.hour === 20) return; for (const q of S.sv) if (isFighter(q) && q.hp > 0 && !['down', 'hospital', 'hide', 'hiding', 'away'].includes(q.mode) && !q.carrying) { const z = nearestZombie(q); if (z && dist(z.w, q.w) < 14) { q.fleeT = 900; const g = hideGuard; startHide(q, z); hideGuard = g; } } } },   /* plan 3: lights out, everyone indoors */
  };
  return { run, RULES };
})();
