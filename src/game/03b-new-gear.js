/* ---------------- 27 Dec: gear that plays its own way (Riot Shield, Scythe, Fire Extinguisher, Spiked Jacket) ----------------
   Each has one rule (ITEMS[..].fx) that no other item has, the same in town, in strongholds and in camps:
     shield  the holder takes half of every hit, and the dead near the fight turn on them instead of on a friend, 4 at a time
     sweep   one swing also cuts up to 3 more in front, at 70%
     spray   a blast pushes back every ordinary zombie in front and leaves it dazed, the same one at most once in 5 seconds; it also puts fires out faster
     thorns  whatever bites the wearer is hurt back
   The big ones (a boss, a Brute, an Alpha, a Digger) are not pushed; a boss is never finished off by a second-hand hit, so his own ending always plays.
   Check: tools/qa/new_gear_check.js; numbers: tools/balance/new_gear_dec27/results.md */
const NEWFX = { guard: .5, draw: 1.8, drawEach: 30, arc: .85, reach: 1.3, more: 3, share: .7, cone: .7, blow: 1.9, push: .7, daze: 75, slide: 12, again: 300, hold: 4, prick: 3 };
const wFx = (s) => { const w = weaponOf(s); return w && w.fx; };
const wPower = (w) => (w ? (w.atk || 0) + (w.plus || 0) : 0);   /* trips and squad numbers: the attack, and what its own rule is worth */
const gearBig = (z) => !!z.boss || ['boss', 'brute', 'alpha', 'digger'].includes(z.type);
const gearHurt = (t, taunting) => (t && t.job !== undefined && !taunting && wFx(t) === 'shield' ? NEWFX.guard : 1);   /* a taunting Guard already takes half: the two don't add up */
const gearFoes = (H) => (H ? H.zs.filter((o) => o.hp > 0 && !o.frozen && !o.passive && !o.worker && !(o.tame && !o.angry)) : S.z.filter((o) => o.hp > 0 && !o.zoo && !o.ab && !o.hold && !zGone(o) && o.mode !== 'appear' && o.mode !== 'zunder'));
const gearSees = (a, b, H) => { if (!H) return !wallCut(a, b); if (H.plan && H.plan.solids) return shSee(a, b); const n = Math.ceil(dist(a, b) / .2); for (let i = 1; i < n; i++) { const c = shCell({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }); if (shOpen(c.x, c.y, 'z') !== true) return false; } return true; };   /* a camp has no rooms to look through: only its fence and buildings are in the way */
function gearExtra(z, s, dmg, H) {   /* second-hand damage: the ones a sweep also cuts, or a zombie that bit into spikes */
  dmg = Math.max(1, dmg); if (z.boss || z.type === 'boss') dmg = Math.min(dmg, z.hp - 1); if (dmg <= 0) return; z.hp -= dmg; z.hitT = 9; if (z.mode === 'sleep') z.mode = 'idle';
  if (H) shFx(z.w, '-' + dmg, '#ffffff'); else zNum(z, null, dmg, '', '#ffffff', 45); if (z.hp > 0) return;
  if (H) { H.kills++; if (H.order === z) H.order = null; for (const q of H.units) if (q.order === z) q.order = null; if (!H.practice) { S.kills++; if (z.human && H.camp) S.raiderKills = (S.raiderKills || 0) + 1; gainXp(s, 2); } return; }
  S.kills++; if (S.nightLog) { const b = S.nightLog.by || (S.nightLog.by = {}); b[s.id] = (b[s.id] || 0) + 1; } SFX('kill'); gainXp(s, 2); raiderDown(z);   /* the same find and stars as any other kill */
  const pd = PART_DROP[z.type] || PART_DROP.walker, zd = zombieTypes[z.type] || zombieTypes.walker, zx = {}; for (const [ch, k, n] of ZDROP[z.type] || []) if (rnd() < ch) zx[k] = (zx[k] || 0) + n; const parts = rnd() < pd[0] ? pd[1] : 0, more = Object.keys(zx).length; if (parts || more) dropBag(z.w, parts, s, more ? zx : null);
  if (z.human) { renownGain(zd.ren, zd.name + ' defeated'); say(s.name + ' defeated a ' + zd.name + '!'); } else { S.ren += zd.ren; lqEvery(zd.ren); floats.push({ w: { x: z.w.x, y: z.w.y - .3 }, t: '+' + zd.ren + '★', col: '#ffd56b', a: 50 }); }
}
function gearHit(s, z, dmg, H) {   /* right after a blow lands: the scythe's sweep, the extinguisher's blast */
  const fx = wFx(s); if (fx !== 'sweep' && fx !== 'spray') return;
  if (fx === 'sweep') { const L = gearFoes(H).filter((o) => o !== z && dist(o.w, z.w) < NEWFX.arc && dist(o.w, s.w) < NEWFX.reach && gearSees(s.w, o.w, H)).sort((a, b) => dist(a.w, z.w) - dist(b.w, z.w)).slice(0, NEWFX.more); for (const o of L) gearExtra(o, s, Math.round(dmg * NEWFX.share * (o.type === 'riot' ? .5 : 1)), H); s.sweepN = (s.sweepN || 0) + 1; return; }
  const a = Math.atan2(z.w.y - s.w.y, z.w.x - s.w.x); (s.sprayN = (s.sprayN || 0) + 1); s.sprayTo = { ...z.w }; const now = H ? H.t : tick;
  for (const o of gearFoes(H)) { if (gearBig(o) || dist(o.w, s.w) > NEWFX.blow || o.leap || now - (o.blownT ?? -1e9) < NEWFX.again) continue;   /* a Leaper in the air lands first */ const b = Math.atan2(o.w.y - s.w.y, o.w.x - s.w.x), off = Math.abs(((b - a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); if (off > NEWFX.cone || !gearSees(s.w, o.w, H)) continue;
    o.blownT = now; o.shv = { x: Math.cos(b) * NEWFX.push / NEWFX.slide, y: Math.sin(b) * NEWFX.push / NEWFX.slide, n: NEWFX.slide }; o.path = null; if (o.mode === 'rflee') continue;   /* a raider on the run keeps running */ o.hbT = 0;   /* friend calls: its blow at a home is lost */ o.mode = 'zrecover'; o.stateTicks = o.recDur = NEWFX.daze; }
}
function gearShove(L, H) {   /* those the blast has hit slide back over a few ticks, never through a wall */
  for (const o of L) { const v = o.shv; if (!v) continue; const to = { x: o.w.x + v.x, y: o.w.y + v.y }, ok = H ? ((c) => shOpen(c.x, c.y, 'z') === true)(shCell(to)) : Wd.walkable(world, Math.floor(to.x), Math.floor(to.y), true) && !wallCut(o.w, to); if (ok && o.hp > 0) { o.w.x = to.x; o.w.y = to.y; } if (!ok || --v.n <= 0 || o.hp <= 0) delete o.shv; }
}
function gearBitten(t, z, H) { if (z.hp > 0 && z.type !== 'spitter' && z.type !== 'thrower' && !z.ranged && dist(z.w, t.w) < 1.6 && gearFx(t, 'thorns')) gearExtra(z, t, NEWFX.prick, H); }
function gearTick() {   /* town, every tick */
  gearShove(S.z, null); if (tick % NEWFX.drawEach) return; let L = null;
  for (const q of S.sv) { if (q.hp <= 0 || !q.w || !['chase', 'attack', 'recover'].includes(q.mode) || wFx(q) !== 'shield' || insideBuilding(q)) continue;
    L = L || gearFoes(null); let on = L.filter((o) => o.target === q).length;
    for (const o of L) if (on >= NEWFX.hold) break; else if (!o.human && !gearBig(o) && o.mode === 'zchase' && o.target && o.target !== q && o.target.hp > 0 && wFx(o.target) !== 'shield' && dist(o.w, q.w) < NEWFX.draw && !wallCut(o.w, q.w)) { o.target = q; o.path = null; on++; } }
}
