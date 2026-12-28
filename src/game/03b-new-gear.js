/* ---------------- 27 Dec: gear that plays its own way (Riot Shield, Scythe, Fire Extinguisher, Spiked Jacket) ----------------
   Each has one rule (ITEMS[..].fx) that no other item has, the same in town, in strongholds and in camps:
     shield  the holder takes half of every hit, and the dead near the fight turn on them instead of on a friend, 4 at a time
     sweep   one swing also cuts up to 3 more in front, at 70%
     spray   a blast pushes back every ordinary zombie in front and leaves it dazed, the same one at most once in 5 seconds; it also puts fires out faster
     thorns  whatever bites the wearer is hurt back
     pin     (Nail Gun) a hit nails an ordinary zombie to the ground for 3 seconds, the same one at most once in 8; the shooter then turns to one that still walks
     pierce  (Harpoon Gun) the shot goes on through up to 2 more in the same line, at 80%
     horn    (Air Horn) with 3 ordinary zombies on the wearer it goes off and dazes all of them; once a minute
     ramp    (Chainsaw) every hit in a row on the same one cuts deeper, up to 2.8 times; a pause of 7 seconds or another target starts it over; everyone with a saw has a row of their own
     first   (Ice Axe) the first hit on each one that no Ice Axe has touched yet does three times the harm (twice on a boss)
     reach   (Pitchfork) reaches 1.1 tiles instead of .45, over a fence or a town wall too, also a camp's, never through a building
     flame   (Flare Gun) sets fire to whoever it hits: ten small burns over 5 seconds; the fire jumps to one ordinary zombie close by at a time, twice removed at most
     cap     (Bomb Suit) no single hit takes more than 4 health; 7 in strongholds and camps, where everything hits about three times as hard
     zap     (Defib Vest) someone who goes down gets up again by themselves after a moment, once a day, and the dead around them are dazed
     led     (Sheriff's Coat) everyone else within 3 tiles of the wearer hits harder; two coats count as one
     quick   (Bandolier Vest) a gun, bow or crossbow is loaded again in half the time
   The big ones (a boss, a Brute, an Alpha, a Digger) are not pushed, nailed or dazed; a boss is never finished off by a second-hand hit, so his own ending always plays.
   Check: tools/qa/new_gear_check.js; numbers: tools/balance/new_gear_dec27/results.md */
const NEWFX = { guard: .5, draw: 1.8, drawEach: 30, arc: .85, reach: 1.3, more: 3, share: .7, cone: .7, blow: 1.9, push: .7, daze: 75, slide: 12, again: 300, hold: 4, prick: 3,
  pin: 180, pinAgain: 480, line: .36, beyond: 1.9, through: 2, thruShare: .8, horn: 3, hornNear: 1.2, hornReach: 1.9, hornDaze: 110, hornRest: 3600,
  ramp: .3, rampMax: 6, rampGap: 420, first: 3, firstBoss: 2, burnN: 10, burn: .16, burnGap: .9, burnAgain: 480, burnGen: 2, reachIn: { town: .45, visit: .8 },
  cap: 4, capH: 7, zapWait: 90, zapHp: .3, zapReach: 1.6, zapDaze: 120, led: 1.15, ledReach: 3, quick: .5 };
const wFx = (s) => { const w = weaponOf(s); return w && w.fx; };
const wPower = (w) => (w ? (w.atk || 0) + (w.plus || 0) : 0);   /* trips and squad numbers: the attack, and what its own rule is worth */
const gearBig = (z) => !!z.boss || !!z.leader || ['boss', 'brute', 'alpha', 'digger'].includes(z.type);
const gearHurt = (t, taunting) => (t && t.job !== undefined && !taunting && wFx(t) === 'shield' ? NEWFX.guard : 1);   /* a taunting Guard already takes half: the two don't add up */
const gearFoes = (H) => (H ? H.zs.filter((o) => o.hp > 0 && !o.frozen && !o.passive && !o.worker && !(o.tame && !o.angry)) : S.z.filter((o) => o.hp > 0 && !o.zoo && !o.ab && !o.hold && !zGone(o) && o.mode !== 'appear' && o.mode !== 'zunder'));
const gearSees = (a, b, H) => { if (!H) return !wallCut(a, b); if (H.plan && H.plan.solids) return shSee(a, b); const n = Math.ceil(dist(a, b) / .2); for (let i = 1; i < n; i++) { const c = shCell({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }); if (shOpen(c.x, c.y, 'z') !== true) return false; } return true; };   /* a camp has no rooms to look through: only its fence and buildings are in the way */
const gearFrom = (q, w, H) => (!H && opUp(q) ? true : gearSees(q.w, w, H));   /* from an Outpost's deck they see over the wall */
function gearExtra(z, s, dmg, H, col = '#ffffff') {   /* second-hand damage: the ones a sweep also cuts, or a zombie that bit into spikes */
  dmg = Math.max(1, dmg); if (z.boss || z.type === 'boss') dmg = Math.min(dmg, z.hp - 1); if (dmg <= 0) return; z.hp -= dmg; z.hitT = 9; if (z.mode === 'sleep') z.mode = 'idle';
  if (H) shFx(z.w, '-' + dmg, col); else zNum(z, null, dmg, '', col, 45); if (z.hp > 0) return;
  if (H) { H.kills++; if (H.order === z) H.order = null; for (const q of H.units) if (q.order === z) q.order = null; if (!H.practice) { S.kills++; if (z.human && H.camp) S.raiderKills = (S.raiderKills || 0) + 1; gainXp(s, 2); } return; }
  if (GT && GT.real && s.gtRide != null) GT.shot++; S.kills++; if (S.nightLog) { const b = S.nightLog.by || (S.nightLog.by = {}); b[s.id] = (b[s.id] || 0) + 1; } SFX('kill'); gainXp(s, 2); raiderDown(z);   /* the same find and stars as any other kill */
  const pd = PART_DROP[z.type] || PART_DROP.walker, zd = zombieTypes[z.type] || zombieTypes.walker, zx = {}; for (const [ch, k, n] of ZDROP[z.type] || []) if (rnd() < ch) zx[k] = (zx[k] || 0) + n; const parts = rnd() < pd[0] ? pd[1] : 0, more = Object.keys(zx).length; if (parts || more) dropBag(z.w, parts, s, more ? zx : null);
  if (z.human) { renownGain(zd.ren, zd.name + ' defeated'); say(s.name + ' defeated a ' + zd.name + '!'); } else { S.ren += zd.ren; lqEvery(zd.ren); floats.push({ w: { x: z.w.x, y: z.w.y - .3 }, t: '+' + zd.ren + '★', col: '#ffd56b', a: 50 }); }
}
function gearHit(s, z, dmg, H) {   /* right after a blow lands: the scythe's sweep, the extinguisher's blast */
  const fx = wFx(s); if (!fx) return; if (fx === 'ramp') { const now = H ? H.t : tick, k = Math.min(NEWFX.rampMax, sawRow(s, z, now) + 1); (z.saw || (z.saw = {}))[s.id] = { n: k, t: now }; s.sawAt = now; s.sawN = (s.sawN || 0) + 1; s.sawK = k; return; }
  if (fx === 'first') { if (!z.icd) { z.icd = 1; if (z.hp > 0) { const x = iceFirst(z) + 'x'; if (H) shFx({ x: z.w.x, y: z.w.y - .35 }, x, '#9fe0ff'); else floats.push({ w: { x: z.w.x, y: z.w.y - .4 }, t: x, col: '#9fe0ff', a: 50 }); } } return; } if (fx === 'flame') return gearLight(z, s, Math.max(2, Math.round(dmg * NEWFX.burn)), H, 0);
  if (fx === 'pin') return gearPin(s, z, H); if (fx === 'pierce') return gearPierce(s, z, dmg, H); if (fx !== 'sweep' && fx !== 'spray') return;
  if (fx === 'sweep') { const L = gearFoes(H).filter((o) => o !== z && dist(o.w, z.w) < NEWFX.arc && dist(o.w, s.w) < NEWFX.reach && gearSees(s.w, o.w, H)).sort((a, b) => dist(a.w, z.w) - dist(b.w, z.w)).slice(0, NEWFX.more); for (const o of L) gearExtra(o, s, Math.round(dmg * NEWFX.share * (o.type === 'riot' ? .5 : 1)), H); s.sweepN = (s.sweepN || 0) + 1; return; }
  const a = Math.atan2(z.w.y - s.w.y, z.w.x - s.w.x); (s.sprayN = (s.sprayN || 0) + 1); s.sprayTo = { ...z.w }; const now = H ? H.t : tick;
  for (const o of gearFoes(H)) { if (gearBig(o) || dist(o.w, s.w) > NEWFX.blow || o.leap || now - (o.blownT ?? -1e9) < NEWFX.again) continue; const b = Math.atan2(o.w.y - s.w.y, o.w.x - s.w.x), off = Math.abs(((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); if (off > NEWFX.cone || !gearSees(s.w, o.w, H)) continue;
    o.blownT = now; o.shv = { x: Math.cos(b) * NEWFX.push / NEWFX.slide, y: Math.sin(b) * NEWFX.push / NEWFX.slide, n: NEWFX.slide }; o.path = null; gearDaze(o, NEWFX.daze); }
}
const iceFirst = (z) => (z.boss || z.type === 'boss' ? NEWFX.firstBoss : NEWFX.first);
const sawRow = (s, z, now) => { const k = z.saw && z.saw[s.id]; return k && k.t === s.sawAt && now - k.t < NEWFX.rampGap ? k.n : 0; };   /* how many times in a row this person has just sawn this one: their last hit must have been on it. The gap is long because in a big town the last to join strike only every 5 seconds */
function gearMult(s, z, H) {   /* what the Chainsaw and the Ice Axe add to a blow that is about to land */
  const fx = wFx(s); if ((fx !== 'ramp' && fx !== 'first') || z.type === 'bld' || z.bld || z === S.ftk) return 1; if (fx === 'first') return z.icd ? 1 : iceFirst(z);
  return 1 + NEWFX.ramp * sawRow(s, z, H ? H.t : tick);
}
function reachCut(s, z, H) {   /* the Pitchfork reaches over a fence, not through a house or a stronghold's wall */
  if (wFx(s) !== 'reach' || dist(s.w, z.w) <= (H ? NEWFX.reachIn.visit : NEWFX.reachIn.town)) return false; if (H && !H.camp) return !gearSees(s.w, z.w, H);
  const n = Math.ceil(dist(s.w, z.w) / .1); if (H) { const g = shGrid(); for (let i = 1; i < n; i++) { const c = shCell({ x: s.w.x + (z.w.x - s.w.x) * i / n, y: s.w.y + (z.w.y - s.w.y) * i / n }); if ((g[c.y] && g[c.y][c.x]) !== 'W' && shOpen(c.x, c.y, 'u') !== true) return true; } return false; }   /* in a camp: over its fence, not through its buildings */
  for (let i = 1; i < n; i++) { const x = Math.floor(s.w.x + (z.w.x - s.w.x) * i / n), y = Math.floor(s.w.y + (z.w.y - s.w.y) * i / n); if (!Wd.walkable(world, x, y, true) && !Wd.wallAt(world, x, y)) return true; } return false;
}
function gearLight(z, s, d, H, g) {   /* the Flare Gun: set alight, once in 8 seconds */
  const now = H ? H.t : tick; if (z.hp <= 0 || z.bld || z.type === 'burnt' || now - (z.flmAt ?? -1e9) < NEWFX.burnAgain) return; z.flmAt = now; z.flm = { n: NEWFX.burnN, d, by: s.id, g }; if (z.mode === 'sleep') z.mode = 'idle';
}
function gearBurn(H, crew) {   /* twice a second: everyone who burns is hurt, and may set fire to one more close by */
  const lit = (H ? H.zs : S.z).filter((o) => o.flm); if (!lit.length) return; const all = gearFoes(H), L = lit.filter((o) => { if (all.includes(o) || (o.worker && !o.passive && o.hp > 0)) return true; o.flm = null; return false; });   /* a camp's worker who was shot burns too; whoever gave up or walked away is put out */
  for (const z of L) { const f = z.flm, s = crew.find((q) => q.id === f.by) || crew[0]; if (!s || --f.n < 0) { z.flm = null; continue; }
    if (f.g < NEWFX.burnGen && f.n < NEWFX.burnN - 1) { const now = H ? H.t : tick, o = all.find((q) => q !== z && !q.flm && !gearBig(q) && dist(q.w, z.w) < NEWFX.burnGap && !(now - (q.flmAt ?? -1e9) < NEWFX.burnAgain) && gearSees(z.w, q.w, H)); if (o) gearLight(o, s, f.d, H, f.g + 1); }
    gearExtra(z, s, f.d, H, '#ffb060'); if (z.hp <= 0) z.flm = null; }
}
function gearDaze(o, n) { if (o.mode === 'rflee' || o.leap) return;   /* a raider on the run keeps running, a Leaper in the air lands first */ o.hbT = 0;   /* friend calls: its blow at a home is lost */ o.mode = 'zrecover'; o.stateTicks = o.recDur = n; }
function gearPin(s, z, H) {   /* the Nail Gun: its feet stay where they are (gearShove holds them); it can still bite whoever stands next to it */
  const now = H ? H.t : tick; if (z.hp <= 0) return; if (!gearBig(z) && !z.bld && !z.leap && !z.gtF && !(now - (z.pinAt ?? -1e9) < NEWFX.pinAgain)) { z.pinAt = now; z.pinW = { ...z.w }; delete z.shv; if (H) shFx(z.w, '📌', '#ffd56b'); else floats.push({ w: { x: z.w.x, y: z.w.y - .3 }, t: '📌', col: '#ffd56b', a: 60 }); }
  if (H || (s.cmd && s.cmd.order) || s.focusUntil > tick) return; const up = opUp(s), r = rangeOf(s) - (up ? .1 : 0);   /* on an Outpost they shoot over the wall */
  s.target = pinTurn(s, z, gearFoes(null), (o) => dist(o.w, s.w) < r && o.mode !== 'rsneak' && (up || (['zchase', 'zmarch', 'zbreak'].includes(o.mode) && !wallCut(s.w, o.w))));
}
function pinTurn(s, z, L, ok) {   /* who the Nail Gun shoots next: while its target is held, the nearest one in reach that still walks */
  if (!z || !z.pinW || wFx(s) !== 'pin') return z; let t = z, bd = 1e9; for (const o of L) { if (o.hp <= 0 || o.pinW || gearBig(o)) continue; const d = dist(o.w, s.w); if (d < bd && ok(o)) { bd = d; t = o; } } return t;
}
function pierceLine(s, z, L, H) {   /* the Harpoon Gun: whoever stands in the line of the shot, before the target or behind it, the nearest to the target first */
  const D = dist(s.w, z.w) || 1, ux = (z.w.x - s.w.x) / D, uy = (z.w.y - s.w.y) / D, on = [];
  for (const o of L) { if (o === z) continue; const dx = o.w.x - s.w.x, dy = o.w.y - s.w.y, t = dx * ux + dy * uy; if (t < .2 || t > D + NEWFX.beyond || Math.abs(dx * uy - dy * ux) > NEWFX.line || !gearFrom(s, o.w, H)) continue; on.push([t, o]); }
  const hit = on.sort((a, b) => Math.abs(a[0] - D) - Math.abs(b[0] - D)).slice(0, NEWFX.through), end = Math.max(D, ...hit.map((h) => h[0])); s.thruTo = { x: s.w.x + ux * end, y: s.w.y + uy * end }; return hit.map((h) => h[1]);
}
const gearPierce = (s, z, dmg, H) => { for (const o of pierceLine(s, z, gearFoes(H), H)) gearExtra(o, s, Math.round(dmg * NEWFX.thruShare), H); };
const shotTo = (s, z, w) => { const t = w.fx === 'pierce' && s.thruTo; s.thruTo = null; return t ? { ...t } : { ...z.w }; };   /* where the shot is seen to end */
function gearHorn(L, H) {   /* the Air Horn on the belt, looked at twice a second */
  const now = H ? H.t : tick; let F = null;
  for (const q of L) { if (q.hp <= 0 || !q.w || now < ((H ? (H.hornT || (H.hornT = {}))[q.id] : q.hornT) || 0) || !gearFx(q, 'horn') || (!H && (insideBuilding(q) || ['down', 'hospital', 'away'].includes(q.mode)))) continue;
    F = F || gearFoes(H).filter((o) => !gearBig(o)); const near = F.filter((o) => dist(o.w, q.w) < NEWFX.hornReach && !o.gtF && !((o.hornU || 0) > now && o.hornU <= now + NEWFX.hornDaze) && gearFrom(q, o.w, H)); if (near.filter((o) => dist(o.w, q.w) < NEWFX.hornNear && o.mode !== 'sleep').length < NEWFX.horn) continue;
    if (H) H.hornT[q.id] = now + NEWFX.hornRest; else q.hornT = now + NEWFX.hornRest; q.hornN = (q.hornN || 0) + 1; SFX('airhorn'); for (const o of near) { o.path = null; o.hornU = now + NEWFX.hornDaze;   /* one horn at a time: a friend's waits until these are over it */ if (o.on) o.stunT = now + NEWFX.hornDaze;   /* one that hangs on the truck */ gearDaze(o, NEWFX.hornDaze); } if (H) shFx(q.w, '📣', '#ffd56b'); else emote(q, '📣', 90, true); }
}
const gearCap = (t, dmg) => { if (!t || t.job === undefined) return dmg; if (gearFx(t, 'cap')) dmg = Math.min(dmg, S.sh && S.sh.units.includes(t) ? NEWFX.capH : NEWFX.cap); return rushOn(t) ? Math.max(0, Math.min(dmg, Math.ceil(t.hp) - 1)) : dmg; };   /* the Bomb Suit; and nobody goes down on adrenaline (03c-field-kit.js) */
const gearReload = (s, w, d) => Math.round((w.reload || d || 1) * 60 * (s && s.job !== undefined && gearFx(s, 'quick') ? NEWFX.quick : 1));   /* ticks to load again */
function gearLed(s, H) {   /* what the Sheriff's Coat of a friend close by does for s */
  const L = H ? H.units : GT && GT.real && GT.ph === 'drive' ? [...S.sv, ...GT.crew] : S.sv; for (const q of L) if (q !== s && q.hp > 0 && q.w && s.w && gearFx(q, 'led') && dist(q.w, s.w) < NEWFX.ledReach && (H || !['down', 'hospital', 'away'].includes(q.mode))) return NEWFX.led; return 1;
}
const gearRises = (q) => q.mode === 'down' && !!q.zapOn && q.zapDay !== S.day && gearFx(q, 'zap') && !beingCarried(q);   /* town: this one will get up by themselves. zapOn: they had the vest on when they fell (knockDown); one put on somebody lying down does nothing */
function gearZap(L, H) {   /* the Defib Vest: whoever went down in one lies still for a moment, then it goes off. In a visit it goes off at once for the last one standing */
  let last = !!H && !L.some((q) => q.hp > 0 && !q.ally);
  for (const q of L) { if (q.hp > 0 || !q.w || !gearFx(q, 'zap')) { q.zapT = 0; continue; } if (H ? (H.practice ? (H.zapped || {})[q.id] : q.zapDay === S.day) : !gearRises(q)) continue;
    if ((q.zapT = (q.zapT || 0) + 1) < NEWFX.zapWait && !last) continue; q.zapT = 0; last = false; if (H && H.practice) (H.zapped || (H.zapped = {}))[q.id] = 1; else q.zapDay = S.day;
    q.hp = Math.max(1, Math.round(q.max * NEWFX.zapHp)); q.hitT = 0; SFX('zap');
    if (H) { q.mode = 'free'; q.stateTicks = 0; q.target = null; q.path = null; delete q.downT; shFx(q.w, '⚡ BACK UP', '#7fd35a'); say(`${q.name} is back up!`); }
    else { const r = q.rescuer; q.rescuer = null; q.bleed = null; q.warned = false; q.stable = false; q.wounded = !(q.immune || (S.vaccine && rnd() < .5)); if (r && !r.medic) { r.rescuing = null; endAid(r); if (r.hp > 0) enterFree(r, 30); }   /* Greenwater's medics turn back by themselves */ enterFree(q, 20); q.why = 'Back on their feet (Wounded)'; floats.push({ w: { ...q.w }, t: '⚡ BACK UP', col: '#7fd35a', a: 80 }); note('routine', `${q.name}'s Defib Vest got them back on their feet. ${q.name} is Wounded until treated.`); }
    for (const o of gearFoes(H)) if (!gearBig(o) && dist(o.w, q.w) < NEWFX.zapReach && !o.gtF && gearSees(q.w, o.w, H)) { o.path = null; gearDaze(o, NEWFX.zapDaze); } }
}
function gearShove(L, H) {   /* those the blast has hit slide back over a few ticks, never through a wall */
  const now = H ? H.t : tick; for (const o of L) { if (o.pinW) { if (o.hp <= 0 || o.gtF || !(now - o.pinAt < NEWFX.pin)) delete o.pinW; else { o.w.x = o.pinW.x; o.w.y = o.pinW.y; o.moving = false; delete o.shv; continue; } } const v = o.shv; if (!v) continue; const to = { x: o.w.x + v.x, y: o.w.y + v.y }, ok = H ? ((c) => shOpen(c.x, c.y, 'z') === true)(shCell(to)) : Wd.walkable(world, Math.floor(to.x), Math.floor(to.y), true) && !wallCut(o.w, to); if (ok && o.hp > 0) { o.w.x = to.x; o.w.y = to.y; } if (!ok || --v.n <= 0 || o.hp <= 0) delete o.shv; }
}
function gearBitten(t, z, H) { if (z.hp > 0 && z.type !== 'spitter' && z.type !== 'thrower' && !z.ranged && dist(z.w, t.w) < 1.6 && gearFx(t, 'thorns')) gearExtra(z, t, NEWFX.prick, H); }
function gearTick() {   /* town, every tick */
  gearShove(S.z, null); gearZap(S.sv, null); kitStep(null); if (tick % NEWFX.drawEach) return; kitTick(S.sv, null); gearBurn(null, GT && GT.real && GT.ph === 'drive' ? [...S.sv, ...GT.crew] : S.sv); gearHorn(GT && GT.real && GT.ph === 'drive' ? [...S.sv, ...GT.crew] : S.sv, null); let L = null;
  for (const q of S.sv) { if (q.hp <= 0 || !q.w || !(['chase', 'attack', 'recover'].includes(q.mode) || (q.mode === 'walk' && CMD && tkLead() && q.cmd && q.purpose === 'cmd')) || wFx(q) !== 'shield' || insideBuilding(q)) continue;
    L = L || gearFoes(null); let on = L.filter((o) => o.target === q).length;
    for (const o of L) if (on >= NEWFX.hold) break; else if (!o.human && !gearBig(o) && o.mode === 'zchase' && o.target && o.target !== q && o.target.hp > 0 && wFx(o.target) !== 'shield' && dist(o.w, q.w) < NEWFX.draw && !wallCut(o.w, q.w)) { o.target = q; o.path = null; on++; } }
}
