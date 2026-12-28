/* ---------------- a swarm pushes an opened gate; people mind the gates ----------------
   Owner, 23 Dec: "When the gate open, the zombie will come in too if there is a swarm of them at that gate, the gate will be pushed open. Update the
   human behavior to interact with this."
   - The swarm: zombies within GP.r of a gate add up (a Brute, a Riot or an Alpha counts 2, a boss 3). GP.crowd or more is a swarm; one or two strays are
     not, and the gate shuts behind whoever slips through, as before.
   - The push: when one of our people steps through a gate with a swarm at it, the gate is thrown wide (e.open = the tick). Until it is shut
     again it is no wall to a zombie (Wd.edgeShuts) and those close by come in. A gate nobody opens still has to be broken.
   - Shutting it: fighters near by go for the zombies at it; once none is close somebody leans on it (mode 'fix', s.shutG) and it is shut. With nobody
     free and nothing about for a long while it falls shut by itself, and after GP.held ticks even with zombies about, at the first moment none of them is
     in the gateway (at twice that, whatever is there): on a horde night there is always one near, and it stood open for hours.
   - Looking first: a gate with a swarm at it (e.hold) is no way through for our people's route finder. They take another gate. With no other way:
       inside, they stay in and do something else; fighters gather behind the gate and go out together once there are enough of them;
       outside and unnoticed, they stop, keep their distance and call for help, GP.wait at most, then make a run for it;
       outside with zombies after them, they take cover on their side if a building is near, else they run for the gate.
     Nobody waits who is starving, carrying or fetching somebody, or under the player's orders.
   Whoever the player leads but has given no order follows all of this as well.
   A town whose walls have a hole hardly notices any of this. window.ZH_GATES = 0 is the rule from before (for studies). */
const GP = { crowd: 3, r: 1.7, calm: 2, wait: 900, far: 5.5, fight: 3.2, clear: 2.1, shut: 45, fall: 1800, held: 2000, team: 1.5, rush: 7, detour: 14 };   /* calm: under this many the swarm has gone; far: how far those waiting outside keep from it; team: zombies each fighter behind the gate takes on; detour: tiles further somebody chased will run to reach a quiet gate */
const GP_W = { brute: 2, riot: 2, alpha: 2 }, GP_OFF = new Set(['appear', 'zleave', 'zleap', 'zdig', 'zunder', 'zsurface']);
const gpOn = () => window.ZH_GATES !== 0 && !!world.edges && world.edges.size > 0;
const GPM = { w: null, ver: -1, n: -1, list: [], held: 0 };
function gpGates() { if (GPM.w !== world || GPM.ver !== world.ver || GPM.n !== world.edges.size) { GPM.w = world; GPM.ver = world.ver; GPM.n = world.edges.size; GPM.list = [...world.edges.values()].filter((e) => e.type === 'gate' && !e.broken); } return GPM.list; }
const gpZ = (z) => z.hp > 0 && !z.human && !z.zoo && !GP_OFF.has(z.mode);
function gpCrowd(c, r) { let n = 0; for (const z of S.z) { const dx = z.w.x - c.x, dy = z.w.y - c.y; if (dx > r || dx < -r || dy > r || dy < -r || !gpZ(z) || Math.hypot(dx, dy) > r) continue; n += z.boss || z.type === 'boss' ? 3 : GP_W[z.type] || 1; } return n; }
const gpOut = (w) => fenceGap(w) > 0;
const gpSide = (e, w) => (e.s === 'v' ? w.x - e.x : w.y - e.y) < 0 ? -1 : 1;
function gateTick() {   /* every tick, after everyone has moved */
  if (!gpOn()) { if (GPM.held) { for (const e of GPM.list) e.hold = 0; GPM.held = 0; } return; } const L = gpGates(); if (!L.length) { GPM.held = 0; return; }
  if (tick % 10 === 0) { let h = 0; for (const e of L) { const n = gpCrowd(wc(e), GP.r); e.hold = n >= GP.crowd || (e.hold && n >= GP.calm) ? n : 0; if (e.hold) h++; } GPM.held = h; }
  for (const s of S.sv) { const p = s.pv; if (!p || s.hp <= 0 || !s.w) continue; const ax = Math.floor(p.x), ay = Math.floor(p.y), bx = Math.floor(s.w.x), by = Math.floor(s.w.y);
    if ((ax === bx && ay === by) || Math.abs(ax - bx) > 1 || Math.abs(ay - by) > 1 || ['away', 'down', 'hospital'].includes(s.mode)) continue;
    for (const e of ax !== bx && ay !== by ? [Wd.edgeBetween(world, ax, ay, bx, ay), Wd.edgeBetween(world, bx, ay, bx, by), Wd.edgeBetween(world, ax, ay, ax, by), Wd.edgeBetween(world, ax, by, bx, by)] : [Wd.edgeBetween(world, ax, ay, bx, by)])
      if (e && e.type === 'gate' && !e.broken && !e.open) { const n = gpCrowd(wc(e), GP.r); if (n >= GP.crowd && s.mode === 'chase' && isFighter(s) && !gpMust(s) && !gpOut(p)) { s.w = { x: p.x, y: p.y }; s.path = null; s.pathGoal = null; e.hold = n; GPM.held = Math.max(1, GPM.held); break; }   /* the swarm came to it while they were in the last step: a fighter nobody sent stops short and holds it (gateRoute) */
        s.gateT = 0; if (n >= GP.crowd) { gatePushed(e, s); break; } } }
  if (tick % 30 === 11) for (const e of L) if (e.open) gateMind(e);
}
function gatePushed(e, s) {
  const c = wc(e); let side = 0; for (const z of S.z) if (gpZ(z) && dist(z.w, c) < GP.r) side += gpSide(e, z.w);
  e.open = tick || 1; e.openDir = side > 0 ? -1 : 1; e.quiet = 0; e.openN = 0; e.hold = 0; Wd.bump(world); S.alert = Math.max(S.alert, 1800); SFX('gate_push', c); hbN('gatePushed');
  for (const z of S.z) if (gpZ(z) && dist(z.w, c) < GP.rush && ['idle', 'zmarch', 'zbreak'].includes(z.mode)) { z.siege = true; z.mode = 'zmarch'; z.wallT = null; z.path = null; z.goal = null; z.goalT = 0; z.blocked = 0; }
  if (s && s.name) bark(s, 'gate', {}, { pri: 2, line: ["They're pushing in! The gate!", "I can't hold it! They're coming in!", 'The gate! Help me with the gate!'][Math.floor(rnd() * 3)], style: 'shout' });
  gateAlert(e); gateFight(e); ui();
}
function gateAlert(e) {
  const c = wc(e), near = () => S.z.filter((z) => z.hp > 0 && !z.human && dist(z.w, c) < 6).length;
  note('critical', 'Gate pushed open', { key: 'gate' + wallId(e), icon: '🚪', at: c, threats: true, log: 'A swarm pushed the gate open as someone came through. Zombies walk in until somebody shuts it.', live: () => !!e.open && !e.broken && wallLive(e),
    dyn: () => { const n = near(); return `Gate pushed open · ${n ? n + ' zombie' + (n > 1 ? 's' : '') + ' near' : 'shutting it'}`; },
    acts: [{ label: 'Send defender', ok: () => near() > 0 && !!bestDefender(c), fn: () => sendDefender(c) }] });
}
function gateShut(e, s) { e.open = 0; e.openDir = 0; e.quiet = 0; Wd.bump(world); SFX('gate_shut', wc(e)); floats.push({ w: wc(e), t: 'GATE SHUT', col: '#9fe58a', a: 60 }); hbN('gateShut'); if (s && s.name) { gainXp(s, 1); if (rnd() < .5) bark(s, 'gate', {}, { pri: 1, line: ["It's shut!", 'Got it. Gate is shut.', 'That was too close.'][Math.floor(rnd() * 3)] }); } ui(); }
function gateFight(e) {   /* fighters near by go for the zombies at the gate, as many as it takes */
  const c = wc(e), zs = S.z.filter((z) => gpZ(z) && dist(z.w, c) < GP.fight); if (!zs.length) return;
  let n = S.sv.filter((q) => HB_COMBAT.includes(q.mode) && q.target && zs.includes(q.target)).length; const want = Math.min(6, Math.ceil(gpCrowd(c, GP.fight) / GP.team));
  for (const q of S.sv.filter((q) => isFighter(q) && hbOut(q) && canFight(q) && !hbBusy(q) && !HB_COMBAT.includes(q.mode) && !cmdHeld(q) && !q.opOn && dist(q.w, c) < 16).sort((a, b) => dist(a.w, c) - dist(b.w, c))) { if (n >= want) break;
    const z = zs.filter((z) => mayChase(q, z)).sort((a, b) => dist(a.w, q.w) - dist(b.w, q.w))[0]; if (!z) continue; engage(q, z); if (q.target === z) { q.why = 'Fighting to get the gate shut'; n++; } }
}
function gateMind(e) {   /* twice a second for a gate that was pushed open */
  const c = wc(e), n = gpCrowd(c, GP.clear); for (const z of S.z) if (gpZ(z) && z.mode === 'idle' && !z.roam && dist(z.w, c) < 4) { z.siege = true; z.mode = 'zmarch'; z.goal = null; z.goalT = 0; }   /* those who turn up later walk in too */
  e.openN = (e.openN || 0) + 30; if (e.openN >= GP.held && (e.openN >= GP.held * 2 || !gpCrowd(c, .5))) { gateShut(e); return; }
  if (n) { e.quiet = 0; if (tick % 60 === 11) gateFight(e); return; }
  e.quiet = (e.quiet || 0) + 30; if (e.quiet >= GP.fall) { gateShut(e); return; }
  const on = S.sv.find((q) => q.mode === 'fix' && q.shutG && q.fixW && Wd.edgeAt(world, q.fixW.s, q.fixW.x, q.fixW.y) === e), far = (q) => dist(q.w, c) + (gpOut(q.w) ? 6 : 0) + (q.sleeping ? 8 : 0); if (on && far(on) < 5) return;
  const who = S.sv.filter((q) => (hbOut(q) || (q.sleeping && q.hp > 0 && q.mode === 'useFacility')) && !hbBusy(q) && !cmdHeld(q) && !q.opOn && !HB_COMBAT.includes(q.mode) && !['fix', 'fieldAid', 'goFire', 'fightFire', 'loot'].includes(q.mode) && !q.haul && !threatOf(q) && q.hp > q.max * .3).sort((a, b) => far(a) - far(b))[0]; if (!who || (on && far(who) > far(on) - 4)) return;   /* somebody much nearer takes over; sleepers are woken when nobody else is near */
  if (on) { on.fixW = null; on.fixWAt = null; on.shutG = false; enterFree(on, 30); }
  if (who.mode === 'chat') endChat(who); if (who.mode === 'pitch') endPitch(who); who.facility = null; who.activity = null; who.purpose = null; who.dest = null; who.gatherAt = null; who.sleeping = false; if (who.fixW) who.fixW = null;
  who.mode = 'fix'; who.shutG = true; who.shutN = 0; who.fixB = null; who.fixW = { s: e.s, x: e.x, y: e.y }; who.fixWAt = null; who.path = null; who.why = 'Running to shut the gate';
}
function gateShutTick(s, e) {   /* from fixWallTick: true while they are at it */
  const c = wc(e); if (!s.fixWAt) { const p = edgeFixSpot(e, s); if (!p) return false; s.fixWAt = p; }
  const r = followPath(s, s.fixWAt, CHASE); if (r === 'moving') return true; if (r === 'fail') return false;
  s.moving = false; s.activity = 'Building'; s.faceW = c; s.why = 'Leaning on the gate to shut it'; if (S.z.some((z) => gpZ(z) && dist(z.w, c) < .8)) return true;
  if (++s.shutN >= GP.shut) gateShut(e, s); return true;
}
/* ---- before they open one ---- */
const gpHeld = () => GPM.held > 0 && GPM.w === world && gpOn();
const gpAfter = (s) => S.z.some((z) => gpZ(z) && ((z.target === s && ['zchase', 'zattack', 'zrecover'].includes(z.mode) && dist(z.w, s.w) < 5) || dist(z.w, s.w) < 2.2));
const gpMust = (s) => !!(cmdSent(s) || s.rescuing || s.carrying || s.sentZ && s.target === s.sentZ || s.focusUntil > tick || s.hunger >= 92 || s.thirst >= 92 || (s.gateGo || 0) > tick);
function gateAhead(s) {   /* the first gate on their route with a swarm at it, unless they are already in it */
  if (!s.path) return null; let a = tileOf(s.w), d = 0; for (const p of s.path) { const b = tileOf(p), e = Wd.edgeBetween(world, a.x, a.y, b.x, b.y); if (e && e.hold && e.type === 'gate' && !e.broken) return dist(s.w, wc(e)) < .6 ? null : e; a = b; if (++d > 40) break; } return null;
}
function gateOn(from, p) { let a = from; for (let i = 0; i < p.length; i++) { const e = Wd.edgeBetween(world, a.x, a.y, p[i].x, p[i].y); if (e && e.hold && e.type === 'gate' && !e.broken) return { e, i, at: a }; a = p[i]; } return null; }
function gateRoute(s, from, gt, wallCost) {   /* a new route while some gate has a swarm at it: { pp } to walk, or { r } what followPath answers this tick */
  const all = personPath(from, gt, wallCost); if (!all.p) return { pp: all }; const G = gateOn(from, all.p); if (!G) return { pp: all };
  const quiet = personPath(from, gt, wallCost, null, true), must = gpMust(s), chased = !must && gpOut(s.w) && gpAfter(s), fight = s.mode === 'chase' && isFighter(s);   /* a fighter doesn't walk round the whole town to the zombies at this gate */
  if (quiet.p && (!(must || chased || fight) || quiet.p.length <= all.p.length + GP.detour)) { if ((s.gateSaid || 0) < tick) { s.gateSaid = tick + 2500; hbN('gateRound'); if (rnd() < .5) bark(s, 'gate', {}, { pri: 1, line: ['Too many at that gate. Other way.', "Not that gate. I'll go around.", "They're all over that gate."][Math.floor(rnd() * 3)] }); } return { pp: quiet }; }
  if (must || chased || (G.e.open && fight)) { hbN('gateRun'); return { pp: all }; }
  if (!gpOut(s.w)) { if (fight) { s.gateW = { e: G.e, at: G.at, t: tick, next: tick + 30, side: gpSide(G.e, tc(G.at.x, G.at.y)), in: true }; hbN('gateHold'); return { r: gateWait(s) }; } s.gateNo = tick; hbN('gateStay'); return { r: 'fail' }; }
  if (!s.gateT || tick - s.gateT > GP.wait * 3) s.gateT = tick; if (tick - s.gateT > GP.wait) { s.gateT = 0; s.gateGo = tick + 900; hbN('gateRunLate'); return { pp: all }; }
  if (!s.gateW) hbN('gateWait'); s.gateW = { e: G.e, t: s.gateT, next: tick + 30, in: false }; return { r: gateWait(s) };
}
function gateWait(s) {   /* one tick of waiting. 'moving' to followPath's callers: the trip is still on */
  const W = s.gateW, c = wc(W.e); s.path = null; s.pathGoal = null; s.stuck = 0; s.prog = null; s.moving = false; s.faceW = null;
  if (!W.in) {   /* outside: out of their sight, and a shout for the fighters */
    if (dist(s.w, c) < GP.far) { const l = dist(s.w, c) || 1; moveSlide(s, { x: s.w.x + (s.w.x - c.x) / l, y: s.w.y + (s.w.y - c.y) / l }, WALK); }
    s.why = 'Waiting outside: zombies at the gate'; if ((s.helpT || 0) < tick) { s.helpT = tick + 1200; bark(s, 'help', {}, { pri: 2, line: ["I can't get in! Zombies at the gate!", 'Somebody clear the gate!', "I'm stuck out here!"][Math.floor(rnd() * 3)], style: 'shout' }); gateFight(W.e); } return 'moving'; }
  const v = W.e.s === 'v', j = ((s.i * 7) % 5 - 2) * .17, spot = v ? { x: c.x + W.side * .3, y: c.y + j } : { x: c.x + j, y: c.y + W.side * .3 }, d = dist(s.w, spot); s.chP = null;
  if (d > 1.2) { const at = tc(W.at.x, W.at.y); W.in = false; const keep = s.gateW; s.gateW = null; const r = followPath0(s, at, CHASE); s.gateW = keep; W.in = true; if (r === 'fail') { s.gateW = null; return 'fail'; } }
  else { if (d > .08) moveSlide(s, spot, WALK); else { s.moving = false; s.faceW = c; }
    const z = S.z.filter((z) => gpZ(z) && dist(z.w, s.w) <= rangeOf(s)).sort((a, b) => dist(a.w, s.w) - dist(b.w, s.w))[0]; if (z && z !== s.target) s.target = z; }   /* one that leans over it is hit from here */
  s.why = 'Holding the gate until there are enough of us';
  if (tick % 20 === s.i % 20) { const M = S.sv.filter((q) => q.gateW && q.gateW.in && q.gateW.e === W.e && q.mode === 'chase' && dist(q.w, c) < 1.8), n = gpCrowd(c, GP.r + .8);
    if (M.length * GP.team >= n) { for (const q of M) { q.gateGo = tick + 400; q.gateW = null; q.why = 'Going out together'; } bark(s, 'gate', {}, { pri: 2, line: ['Ready? Open it!', 'Together. Now!', 'On three. Go!'][Math.floor(rnd() * 3)], style: 'shout' }); hbN('gateSally'); }
    else if (tick - W.t > 600) { s.gateW = null; s.skipZ = { z: s.target, t: tick + 400 }; return 'fail'; } }
  return 'moving';
}
function gateLook(s) {   /* from followPath0, for our people, before anything else: null = walk on */
  if (s.gateW && s.gateW.in && gpMust(s)) { s.gateW = null; s.path = null; s.pathGoal = null; return null; }   /* the player's order came while they stood at the gate */
  if (s.gateW) { const W = s.gateW; if (W.in && s.mode !== 'chase') s.gateW = null; else if (W.next > tick) { if (!W.in && tick % 5 === 0 && gpAfter(s)) { s.gateW = null; s.path = null; s.pathGoal = null; return null; } return gateWait(s); } else if (W.in && W.e.hold && !W.e.open && !W.e.broken) { W.next = tick + 30; return gateWait(s); } else { const t = s.gateW.t; s.gateW = null; if (!W.in) s.gateT = t; } }
  if (gpHeld() && s.path && tick % 8 === s.i % 8 && !gpMust(s) && gateAhead(s) && !(gpOut(s.w) && gpAfter(s))) { s.path = null; s.pathGoal = null; }
  return null;
}
function gateCover(s, b) {   /* from startHide: is this building on the far side of a gate with a swarm at it? */ const from = tileOf(s.w), p = personPath(from, tileOf(Wd.doorPoint(b)), 0).p; return !!p && !!gateOn(from, p); }

