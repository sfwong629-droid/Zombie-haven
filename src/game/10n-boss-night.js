/* ---------------- the boss night as a story (owner, 25 Dec: "Yes, build it") ---------------- */
/* Owner, 25 Dec: "Does it make sense logic wise? I don't want the player to feel like it's very mechanical". What decides a boss night is something the player can see
   happen, never a bar or a number:
   1. He sends them in. At 21:00 the boss walks in with his horde and stops on the road, in sight of the fence (z.hold). Each roar sends more of the horde.
   2. He comes himself (bnCome). When four in ten of the ones he has sent in are down he has had enough and walks up to the fence. Up to level 13 nobody else comes from the road
      then; from level 14 (BN.flood) the rest of the horde walks in behind him, or a prepared town never saw most of it (balance check, 27 Dec: 33 of 240). If the
      town only holds on, he comes at 02:00 anyway. Somebody who goes out and hits him on the road makes him come at once, with the rest of the horde behind him. Traps
      that catch him on the way in make him limp (z.lmp): slower, and easier to hurt. The fighters go for him by themselves once he is at the fence.
   3. He dies and the horde breaks (bossWatch), or he leaves at dawn (owner, 23 Nov). From 02:00 (04:00 when he limps), once he is in or at the fence, he goes for the stores (z.raid): left
      alone there until 05:00 he smashes one and walks off with a tenth of the food and scrap. A badly hurt town is spared that. They go after him while he carries it off, and
      killed with it on him he drops it.
   Zombies already here stay until they are put down (owner, 19 Nov). Only the level's own boss night works like this: a crisis, a faction's boss and the last stand do not.
   S.vanguard = { mob, left, until, tr: traps set at 21:00, grp: how many this roar still sends, roarT, bn: he is on the road }, saved with the town.
   Check: tests/run_tests.py bossnight, tools/qa/boss_last_check.js */
const BN = { fell: 1 / 3, sick: .4, sore: .85, late: 5, out: 8, side: 1.9, pace: 2, send: .25, gap: 420, roar: 110, limp: 3.5, nerve: 5, near: 2.6, meet: 3, raid: 2, done: 5, reach: 5, stand: .7, flee: 3, off: 5000, stride: 1.5, rush: .026, hobble: .012, take: .1, bash: 170, flood: 14,
  hp: { 5: .7, 6: .7, 7: .6, 8: .65, 9: .6, 10: .62, 11: .55, 12: .6, 13: .75, 14: .9 } };   /* hp: his health on a boss night by the town's level. A town that got ready but was not led killed him on 1 night in 9 at levels 9 to 11, and he still grows with every few levels (27 Dec, docs/project/08-BALANCE.md) */
const bnBoss = () => S.z.find((z) => z.type === 'boss' && z.lead && z.hp > 0 && !zGone(z)) || null;
const zGone = (z) => z.mode === 'zleave' && !(z.lead && z.loot);   /* walking off, and let go; not the boss with the town's food on his back: they go after him */
const bnUp = (s) => s.focusUntil > tick && !!s.target && !!s.target.come && !!(s.target.raid || s.target.loot || s.target.lmp) && s.hp >= s.max * BN.stand;   /* he limps, or he is at the stores or making off with them: whoever is fit stays on him however many are close (hbCrowd) */
const bnSpare = () => { const P = S.sv.filter((q) => q.mode !== 'away'), up = P.filter((q) => q.hp > 0 && !svDH(q.mode)); return P.length > 0 && (up.length * 2 <= P.length || P.reduce((a, q) => a + (up.includes(q) ? q.hp / q.max : 0), 0) / P.length < HURT_LINE); };   /* a badly hurt town keeps its stores; somebody who is down counts as nothing (townHurt leaves them out) */
const bnHe = (z) => (z.bk === 'bloater' ? 'She' : 'He'), bnHis = (z) => (z.bk === 'bloater' ? 'her' : 'his'), bnHim = (z) => (z.bk === 'bloater' ? 'herself' : 'himself');
const bnName = (z) => z.nm || 'The ' + BOSS_KINDS[z.bk].name.replace(/^The /, '');
const bnSay = (z, line) => { z.say = barkSomeone('boss', {}, { pri: 2, line, style: 'shout' }, z.w) ? null : { line, t: z.say && z.say.line === line ? z.say.t : tick + 1200 }; };   /* nobody free to say it: it is tried again for a while (bnStep) */
const bnOpen = (x, y) => { const a = Math.floor(x), b = Math.floor(y); return Wd.inMap(a, b) && Wd.walkable(world, a, b, true) && !Wd.buildingAt(world, a, b) && !wallAtTile(a, b); };
const bnTraps = () => [...trapMap().values()].filter((t) => t.ch > 0 && t.type !== 'lure' && t.type !== 'decoy').map((t) => [t.x, t.y]);
function bnSpot() {   /* where he stops: beside the horde's road, BN.out tiles before the fence */
  const C = S.col; if (C) { let at = 0; const L = C.L[C.L.length - 1]; while (at < L && fenceGap(bcAt(at + .5)) >= BN.out) at += .5;   /* the first time the road comes that near: it may run on round the fence to a gate */
    for (; at >= 0; at -= .5) { const p = bcAt(at); for (const o of [BN.side, -BN.side, 0]) { const x = p.x - p.dy * o, y = p.y + p.dx * o; if (bnOpen(x, y)) return { x, y }; } } }
  const a = tc(S.mobAt[0], S.mobAt[1]), c = townCentre(); if (!C) for (let k = 0; k < 1; k += .02) { const p = { x: c.x + (a.x - c.x) * k, y: c.y + (a.y - c.y) * k }; if (fenceGap(p) >= BN.out && bnOpen(p.x, p.y)) return p; }
  return a;
}
function bnWait(v) {   /* hordeStart: he walks in with them. A town saved in the middle of a boss night of the old kind gets him here too */
  const z = bossBody(null, true).z; z.hold = bnSpot(); v.bn = 1; v.tr = bnTraps(); v.grp = 0; v.until = S.hour >= 12 ? S.day + (21 + BN.late) / 24 : S.day + (21 + BN.late - 24) / 24;
  S.bossOn = S.bossKills || 0; S.mobLeft = 0; return z;
}
function bnRoar(z) { z.roarT = tick + BN.roar; SFX('boss'); hitFx.push({ k: 'scream', w: { ...z.w }, t0: tick, r: 2.6 }); }
const bnFallen = (v) => v.mob - v.left - (S.col ? S.col.q : 0) - S.z.filter((z) => z.mob && z.hp > 0).length;   /* how many of the horde are down; whatever put them down, and nobody else's */
const bnEnough = (v) => Math.min(v.mob * BN.fell, Math.max(8, (v.mob - v.left - (S.col ? S.col.q : 0)) * BN.sick));   /* he counts the ones he has sent in, not the ones still behind him: with 240 on the road and room for 60 a third of them all never fell before 02:00 */
function bnTick() {   /* every tick, from monsterGeneration */
  const v = S.vanguard, z = v && !v.bn ? bnWait(v) : bnBoss(); if (!z) { if (v) { S.vanguard = null; if (S.col) S.col.q = 0; } return; }   /* he fell on the road: nobody is left to send them */
  if (!v) { if (z.come) bnAtTown(z); return; }
  if (z.hp < z.max * (1 - (1 - BN.sore) / (z.hk || 1)) || (z.hp < z.max && S.sv.some((q) => q.target === z && ['attack', 'recover', 'chase'].includes(q.mode)))) return bnCome(z, true);   /* a trap out on the road only costs him blood, and his leg; how much he shrugs off goes by the health he would have without BN.hp (z.hk) */
  bnLimp(z);
  if ((tick % 20 === 0 && bnFallen(v) >= bnEnough(v)) || nowD() >= v.until || !isNight()) return bnCome(z);
  const room = activeZ() < mobCap() && !(S.col && S.col.open && S.col.q > 0);   /* W307: the rest wait until the column is on the road */
  if (z.held && tick >= (v.roarT || 0) && (!v.said || (v.left > 0 && v.grp <= 0 && room))) { bnRoar(z); v.grp = Math.ceil(v.mob * BN.send); v.roarT = tick + BN.gap; if (!v.said) { v.said = 1; bnSay(z, `${bnHe(z)}'s sending them in!`); } }
  if (v.left > 0 && v.grp > 0 && room && tick % mobGap() === 0) { mobZombie(S.mobAt || spawnPoint()); v.left--; v.grp--; S.nightSpawned = (S.nightSpawned || 0) + 1; }
}
function bnCome(z, hurt) {   /* he comes himself; hurt: somebody went out and hit him, so the rest of the horde comes along, as it always does from level BN.flood; from there on they stay away when half the town is down (halfDownWatch) */
  const v = S.vanguard, C = S.col; S.vanguard = null; S.mobLeft = ((S.lvl || 1) >= BN.flood ? !quietOn() && !halfHurt() : hurt) ? v.left + (C ? C.q : 0) : 0; if (C) C.q = 0;
  z.hold = null; z.held = 0; z.come = 1; z.trs = v.tr; z.mode = 'zmarch'; z.siege = true; z.goalT = 0; z.path = null; bnRoar(z); bossShow(z, `${bnHe(z)}'s coming ${bnHim(z)}!`, !S.mobLeft && v.left > 0); bnSay(z, `${bnHe(z)}'s coming ${bnHim(z)}!`);
}
function bnLimp(z) {   /* a trap he walks past gets his leg */
  if (!z.lmp && tick % 5 === 0) for (const [x, y] of [...(z.trs || (S.vanguard && S.vanguard.tr) || []), ...bnTraps()]) if (Math.hypot(x + .5 - z.w.x, y + .5 - z.w.y) < BN.near) {   /* a trap set at 21:00 counts even when his horde has worn it out since: it was set for him */
    z.lmp = 1; z.slow3 = 1; z.hitT = 12; SFX('hit'); bnSay(z, `The traps got ${bnHis(z)} leg!`); break; }
}
function bnAtTown(z) {   /* he is on his way in, or in */
  bnLimp(z);
  if (tick % 60 === 0 && (!CMD || tkOn()) && !(S.focusT > tick + 900) && fenceGap(z.w) < BN.meet) focusBoss(true);   /* every ten seconds: some have broken off to hide or to get patched up */
  if (!z.raid && S.hour >= BN.raid + (z.lmp ? 2 : 0) && S.hour < 6 && tick % 30 === 0 && fenceGap(z.w) < BN.reach && (!z.target || S.hour > BN.raid) && !bnSpare()) {
    const far = (q) => dist(q, z.w) + (DEFS[q.type].fam === 'storage' ? 0 : DEFS[q.type].role === 'hq' ? 6 : 3), b = [...bOf('storage'), ...bOf('canteen'), ...world.buildings.filter((q) => DEFS[q.type].role === 'hq')].filter((q) => !q.burnt).sort((p, q) => far(p) - far(q))[0], p = b && bashSpot(z, b); if (!p) return;
    z.raid = { x: b.x, y: b.y, p: { x: p.x, y: p.y }, n: 0 }; z.target = null; z.path = null; z.wallT = null; z.bldT = null; z.mode = 'zmarch';
  }
}
function bnRaidStep(z) {   /* straight for a store late in the night, through a fence if one is in the way; a few blows, and off with what he can carry. True while he is at it */
  const R = z.raid, b = R.over ? null : world.buildings.find((q) => q.x === R.x && q.y === R.y && !q.burnt); if (!b) { if (!R.over) { R.over = 1; z.mode = 'zmarch'; z.goalT = 0; z.path = null; } return false; }
  if (z.mode === 'zbreak') return false;
  { const q = S.sv.find((o) => o.target === z && o.hp > 0 && !svDH(o.mode) && !insideBuilding(o) && dist(o.w, z.w) < 1.5); if (q) { if (!['zchase', 'zattack', 'zrecover'].includes(z.mode)) { z.target = q; z.mode = 'zchase'; z.path = null; z.bldT = null; } return false; } }   /* whoever stands and fights him keeps him off the stores */
  if (z.mode === 'zattack' || z.mode === 'zrecover') return false;
  if (dist(z.w, R.p) > (R.n ? 2 : .4)) { z.mode = 'zmarch'; z.target = null; zMarchStep(z, R.p, z.lmp ? BN.hobble : BN.rush); if (!R.said && fenceGap(z.w) <= 0 && dist(z.w, R.p) < 5) { R.said = 1; bnSay(z, `${bnHe(z)}'s at the stores!`); } return true; }
  z.mode = 'zbash'; z.target = null; z.bldT = b; z.bpt = R.p; z.moving = false; z.faceB = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  if (!R.said) { R.said = 1; bnSay(z, `${bnHe(z)}'s at the stores!`); }
  if (++R.n % 50 === 0) { z.punchT = tick; impactFx(z, { x: (z.w.x * 3 + z.faceB.x) / 4, y: (z.w.y * 3 + z.faceB.y) / 4 }); SFX('wall_wood', z.w); }
  if (R.n >= BN.bash && S.hour >= BN.done) { if (bnSpare()) { R.over = 1; z.mode = 'zmarch'; z.bldT = null; z.goalT = 0; } else bnTake(z, b); } return true;
}
function bnTake(z, b) {
  const food = Math.floor((S.food || 0) * BN.take), mat = Math.floor((S.mat || 0) * BN.take), nm = DEFS[b.type].name; z.raid.over = 1; S.food -= food; S.mat -= mat; if (food) flow('food', 'The boss', -food); if (mat) flow('mat', 'The boss', -mat); if (food || mat) z.loot = { food, mat };
  floats.push({ w: { x: b.x + b.w / 2, y: b.y + b.h / 2 }, t: [food && `−${food} food`, mat && `−${mat} scrap`].filter(Boolean).join('  ') || 'nothing left to take', col: '#ff9d7a', a: 150, big: true });
  if (DEFS[b.type].role !== 'hq') wreck(b, bnName(z)); logEvent(`${bnName(z)} broke into the ${nm} ${z.loot ? `and left with ${food} food and ${mat} scrap` : 'and found nothing to take'}.`, 'important'); if (S.nightLog) S.nightLog.bn = { k: 'raid', nm: bnName(z), b: nm, food, mat };
  bnLeave(z); if (z.loot) bnSay(z, `${bnHe(z)}'s got our ${food ? 'food' : 'scrap'}!`); S.mobLeft = 0; S.calmUntil = S.day + 6 / 24;
}
function bnLeave(z) { const p = S.mobAt || spawnPoint(); z.mode = 'zleave'; z.retreat = true; z.siege = false; z.target = null; z.path = null; z.wallT = null; z.bldT = null; z.leaveTo = tc(Math.round(p[0]), Math.round(p[1])); }
function bnWayOut(z) {   /* the edge of the map with the shortest walk from where he is: from the middle of town his own road can be the long way round the fence */
  const t = tileOf(z.w), X = Math.max(0, Math.min(COLS - 1, t.x)), Y = Math.max(0, Math.min(ROWS - 1, t.y)); let best = null, bl = 1e9;
  for (const [ex, ey, dx, dy] of [[X, 0, 1, 0], [X, ROWS - 1, 1, 0], [0, Y, 0, 1], [COLS - 1, Y, 0, 1]]) for (let k = 0; k < 24; k++) {   /* the open tile of that side nearest to him */
    const o = (k + 1 >> 1) * (k % 2 ? 1 : -1), x = ex + dx * o, y = ey + dy * o; if (!Wd.inMap(x, y) || !bnOpen(x, y)) continue;
    const p = Wd.findPath(world, t, { x, y }, true, 160); if (p && p.length < bl) { bl = p.length; best = tc(x, y); } break; }
  return best;
}
function bnWalkOff(z, d) {   /* zai0, 'zleave': he walks all the way to the edge of the map, limping or not, and breaks out if the fence is whole again; before, a slow or crowded one counted as stuck and was gone in plain sight. False: he is there, or it has taken him too long (BN.off) */
  if (!z.off) { z.leaveTo = bnWayOut(z) || z.leaveTo; if (!z.loot) bnSay(z, `${bnHe(z)}'s leaving.`); }
  z.off = (z.off || 0) + 1; if (!z.leaveTo || dist(z.w, z.leaveTo) < 1.4) return false; if (z.off > BN.off) { z.leaveTo = { ...z.w }; return false; }
  zMarchStep(z, z.leaveTo, d.chase * (z.loot ? BN.stride : BN.flee) * (isNight() ? 1 : 1 / DAY_SLOW)); return true;   /* daylight does not hold a leaving boss back: at half speed and limping he was in town till the evening */
}
const bnLog = () => S.nightLog || (bnLast && S.day - bnLast.day <= 1 ? bnLast : null);
function bnLeft(z) { const L = z.lead && z.type === 'boss' && bnLog(); if (L && !L.bn) L.bn = { k: 'left', nm: bnName(z) }; }   /* dawn, and he takes nothing with him: the morning report says that too */
function bnFell(z) {   /* bossDown: he drops what he was carrying off, and the morning report says so */
  if (!z.lead) return; const back = !!(z.loot && (z.loot.food || z.loot.mat)); if (back) logEvent(`${bnName(z)} is dead. ${z.loot.food} food and ${z.loot.mat} scrap are back in the stores.`, 'important'); if (z.loot) { S.food += z.loot.food; S.mat += z.loot.mat; if (z.loot.food) flow('food', 'The boss', z.loot.food); if (z.loot.mat) flow('mat', 'The boss', z.loot.mat); floats.push({ w: { ...z.w }, t: 'the stores are back', col: '#C6FF4D', a: 120, big: true }); z.loot = null; }
  const L = bnLog(); if (L) L.bn = { k: 'dead', nm: bnName(z), back };
}
function bnStep(z) {   /* zai: on the road he only walks to his spot and stands there; on the way to the stores only somebody who fights him stops him */
  if (z.say && tick % 20 === 0) { if (tick > z.say.t) z.say = null; else bnSay(z, z.say.line); }
  if (z.type !== 'boss' || z.mode === 'appear' || z.mode === 'zleave') return false;
  if (z.roarT > tick && (z.held || z.come)) { z.moving = false; return true; }   /* he stands while he roars */
  if (z.off && z.mode !== 'zbreak') { z.mode = 'zleave'; z.target = null; return false; }   /* through the fence, and on */
  if (z.raid) return bnRaidStep(z);
  if (!z.hold) return false;
  if (!z.held) { z.mode = 'zmarch'; const r = dist(z.w, z.hold) < .3 ? 'arrived' : followPath(z, z.hold, zombieTypes.walker.chase * .8 * BN.pace); if (r === 'arrived' || (r === 'fail' && (z.lost = (z.lost || 0) + 1) > 5)) z.held = 1; else return true; }
  z.mode = 'zhold'; z.moving = false; z.faceB = townCentre(); return true;
}
let bnLast = null;   /* last night's log, kept after the morning report took it */
const bnWords = (N) => `${esc(N.nm)} ${N.k === 'dead' ? (N.back ? 'is dead, stores recovered' : 'is dead') : N.k === 'left' ? 'left at dawn' : !N.food && !N.mat ? 'broke in, took nothing' : S.z.some((z) => z.lead && z.loot && z.hp > 0) ? 'is escaping with your stores' : 'robbed the stores'}`;
const bnRow = (row, L) => { const N = L.bn; return !N ? '' : row('☠', bnWords(N), [N.food && `🥕 −${N.food}`, N.mat && `⚙ −${N.mat}`].filter(Boolean).join(' '), '', N.k === 'dead' ? 'good' : 'bad'); };   /* the signs of "Stock overnight" below it: in words the numbers were cut off on a phone */
