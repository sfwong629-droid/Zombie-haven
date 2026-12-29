/* ---------------- 28 Dec: things to carry that do something (Alarm Clock, Smoke Bomb, Bag of Marbles, Adrenaline Shot, Camping Lantern, Harmonica, Metal Detector, Thermos) ----------------
   All of them go in the accessory slot, so a person carries one. They work by themselves, the same in town, in strongholds and in camps:
     clock    thrown clear of everyone when 2 ordinary zombies are on the wearer; up to 6 of them go to it and mill there; once a minute
     smoke    badly hurt with something close by: a cloud in which nothing but a boss finds anybody; once a day
     marbles  spilled when 2 ordinary ones are on the wearer: whoever walks over them falls, once each; once a minute
     rush     badly hurt in a fight: for 8 seconds the wearer strikes twice as fast, does not fall back and no hit takes them down; once a day
     lamp     in the dark the wearer and everyone within 3 tiles sees better (+2 PER), and a dark room is lit for 5.5 tiles instead of 3
     tune     on a quiet evening they play: everyone within 3.5 tiles is happier and less afraid; once a day
     find     digs up something in the town once a day; 40% more scrap from a trip (one detector counts)
     warm     tires and gets thirsty half as fast
   The big ones (gearBig) hear no clock and do not slip. Raiders slip and lose people in smoke, but no clock fools them.
   Check: tools/qa/field_kit_check.js; numbers: tools/balance/field_kit_dec28/results.md */
const KIT = { rest: 3600, on: 2, near: 1.6, clockPull: 6, clockReach: 3.4, clockFar: [3.2, 2.7, 2.2], clockClear: 1.7, clockFor: 420, smokeAt: .4, smokeR: 1.5, smokeFor: 420, slipR: 1.15, slipFor: 480, slipDown: 120,
  rushAt: .45, rushFor: 480, rush: .5, lampR: 3, lampPer: 2, lampRoom: 5.5, tuneR: 3.5, tuneFor: 780, tuneMood: 4, tuneFear: 40, digs: .02, scrap: 1.4, warm: .5 };
let kitOut = [], kitLamps = [];   /* what lies about in the town: { k: 'clock' | 'smoke' | 'marbles', w, t, u }; who carries a lantern there */
const kitNow = (H) => (H ? H.t : tick), kitList = (H) => (H ? H.kitL || (H.kitL = []) : kitOut);
const kitPut = (k, w, n, H) => { const o = { k, w: { x: w.x, y: w.y }, t: kitNow(H), u: kitNow(H) + n, id: k + (S.kitN = (S.kitN || 0) + 1) }; kitList(H).push(o); return o; };
const KIT_ID = { clock: 'alarmclock', marbles: 'marbles', smoke: 'smokebomb', rush: 'adrenaline', tune: 'harmonica', find: 'detector' };
const kitFolk = () => new Set([...S.sv, ...trkRide(), ...(S.trip && S.trip.members || []), ...(S.sh && !S.sh.practice ? S.sh.units : [])]);   /* whoever is out is not in S.sv */
const kitOwn = (k) => { let n = (S.inv || {})[KIT_ID[k]] || 0; for (const o of kitFolk()) if (o.eq && o.eq.acc === KIT_ID[k]) n++; return n; };   /* the town has this many */
const kitUsed = (k) => { const u = S.kitUse; return !!u && u.day === S.day && (u[k] || 0) >= kitOwn(k); }, kitUse = (k) => { const u = S.kitUse && S.kitUse.day === S.day ? S.kitUse : (S.kitUse = { day: S.day }); u[k] = (u[k] || 0) + 1; };   /* once a day for each one owned: passing one round does not help */
const kitWait = (q, k, H) => { const now = kitNow(H); return H ? (H.kitT || (H.kitT = {}))[k + q.id] > now : q[k + 'T'] > now || S.sv.reduce((n, o) => n + (o[k + 'T'] > now ? 1 : 0), 0) >= kitOwn(k); };
const kitRest = (q, k, H) => { if (H) (H.kitT || (H.kitT = {}))[k + q.id] = H.t + KIT.rest; else q[k + 'T'] = tick + KIT.rest; };
const kitSpent = (q, k, H) => (H && H.practice ? !!(H.kitD || {})[k + q.id] : q[k + 'Day'] === S.day || kitUsed(k)), kitSpend = (q, k, H) => { if (H && H.practice) (H.kitD || (H.kitD = {}))[k + q.id] = 1; else { q[k + 'Day'] = S.day; kitUse(k); } };
const kitHid = (s, H) => { const L = H ? H.kitL : kitOut; if (!L || !L.length) return false; const now = kitNow(H); for (const o of L) if (o.k === 'smoke' && now < o.u && dist(o.w, s.w) < KIT.smokeR) return true; return false; };   /* in a cloud of smoke */
function kitGrope(z, H) {   /* a visit: nobody to be seen for the smoke, so it feels its way about */
  if (!(z.gropeT > H.t)) { z.gropeT = H.t + 50 + Math.floor(rnd() * 50); z.grope = null; for (let i = 0; i < 6 && !z.grope; i++) { const a = rnd() * 6.283, w = { x: z.w.x + Math.cos(a) * 1.1, y: z.w.y + Math.sin(a) * 1.1 }, c = shCell(w); if (shOpen(c.x, c.y, 'z') === true && gearSees(z.w, w, H)) z.grope = w; } }
  if (z.grope && dist(z.w, z.grope) > .15) { z.mode = 'zchase'; shGo(z, z.grope, z.spd * .45, 'z'); } else { z.mode = 'idle'; z.moving = false; }
}
const rushOn = (s, H = S.sh && S.sh.units.includes(s) ? S.sh : null) => (H ? ((H.rush || {})[s.id] || 0) > H.t : (s.rushU || 0) > tick);
const kitRate = (s, H) => (rushOn(s, H) ? KIT.rush : 1);
function kitLamp(s) {   /* somebody with a lantern this close, in the dark */
  const H = S.sh && S.sh.units.includes(s) ? S.sh : null; if (H ? H.camp && !H.night : !isNight()) return false; for (const q of H ? H.lamps || [] : kitLamps) if (q.hp > 0 && q.w && s.w && dist(q.w, s.w) < KIT.lampR) return true; return false;
}
const kitSees = (H, z) => (H.lamps || []).some((q) => { const d = dist(q.w, z.w); return q.hp > 0 && d < KIT.lampRoom && shSee(q.w, z.w); });
function kitClock(q, L, H) {   /* somewhere near in plain sight, as far from everyone as it goes */
  const all = (H ? H.units : S.sv).filter((o) => o !== q && o.hp > 0 && o.w && (H || !['away', 'hospital', 'errand'].includes(o.mode))); let at = null, bd = KIT.clockClear;
  for (const r of KIT.clockFar) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, w = { x: q.w.x + Math.cos(a) * r, y: q.w.y + Math.sin(a) * r }; if (H ? shOpen(shCell(w).x, shCell(w).y, 'z') !== true || !gearSees(q.w, w, H) : !openLine(q.w, w)) continue; const d = Math.min(r, ...all.map((o) => dist(o.w, w))); if (d > bd + .01) { bd = d; at = w; } }
  if (!at) return false; const go = L.filter((o) => !o.human && !o.clk && dist(o.w, q.w) < KIT.clockReach && (H ? o.mode !== 'sleep' && gearSees(o.w, at, H) : openLine(o.w, at))).sort((a, b) => dist(a.w, q.w) - dist(b.w, q.w)).slice(0, KIT.clockPull); if (go.length < KIT.on) return false;
  const o = kitPut('clock', at, KIT.clockFor, H); o.from = { ...q.w }; for (const z of go) { z.clk = { x: at.x, y: at.y, u: o.u }; z.target = null; z.path = null; z.wallT = null; z.bldT = null; z.mode = 'idle'; z.stateTicks = 0; z.hbT = 0; } SFX('clock'); return true;
}
function kitCall(z, H) {   /* one that goes to the clock: on its way, or milling round it. Struck by someone right beside it, it turns on them */
  const c = z.clk; if (kitNow(H) >= c.u || (z.hitT >= 8 && (H ? H.units : S.sv).some((s) => s.hp > 0 && s.w && dist(s.w, z.w) < .95))) { z.clk = null; return false; }
  if (dist(z.w, c) > .8) { if (H) { z.mode = 'zchase'; shGo(z, c, z.spd, 'z'); } else moveSlide(z, c, zDef(z).chase * .9); } else { z.moving = false; if (H) z.mode = 'idle'; z.faceB = z.faceW = { x: c.x, y: c.y }; } return true;
}
function kitSlip(o, H) {   /* off its feet: render3d.js plays the fall and the getting up */
  const now = kitNow(H); o.downT = now; o.stunT = o.downTo = now + KIT.slipDown; o.kdH = !!H; if (H) o.stuckT = o.stunT; o.moving = false; o.path = null; o.clk = null; if (o.mode === 'zattack') { o.mode = 'zrecover'; o.stateTicks = o.recDur = 20; }
}
function kitStep(H) {   /* every tick, while something lies about */
  const L = H ? H.kitL : kitOut; if (!L || !L.length) return; const now = kitNow(H); let F = null;
  for (const o of L) { if (o.k === 'marbles') { F = F || gearFoes(H); for (const z of F) if (z.kitSl !== o.id && dist(z.w, o.w) < KIT.slipR && !gearBig(z) && !z.leap && !z.gtF && !z.on && z.mode !== 'sleep' && !OFF_GROUND.has(z.mode) && z.mode !== 'zperch' && !(z.stunT > now)) { z.kitSl = o.id; o.n = (o.n || 0) + 1; kitSlip(z, H); } } }
  if (!H && L.some((o) => o.k === 'smoke')) for (const z of S.z) if (z.target && z.target.w && z.type !== 'boss' && !z.lash && S.sv.includes(z.target) && kitHid(z.target)) { z.target = z.prey = z.path = null; if (['zchase', 'zattack', 'zrecover'].includes(z.mode)) { z.mode = 'idle'; z.stateTicks = 45; } }
  const left = L.filter((o) => now < o.u && o.t <= now); if (left.length !== L.length) { if (H) H.kitL = left; else kitOut = left; }
}
function kitTick(L, H) {   /* looked at twice a second: whose thing goes off */
  const lamps = L.filter((q) => q.hp > 0 && q.w && gearFx(q, 'lamp')); if (H) H.lamps = lamps; else kitLamps = lamps; let F = null;
  for (const q of L) { const it = q.hp > 0 && q.w && itemOf(q, 'acc'), fx = it && it.fx; if (!fx || !KIT_FX.has(fx) || (!H && (q.gtRide != null || insideBuilding(q) || ['down', 'hospital', 'away', 'errand'].includes(q.mode)))) continue;
    if (fx === 'tune') { if (!H) kitTune(q); continue; } if (fx === 'find') { if (!H) kitDig(q); continue; }
    if (fx === 'clock' || fx === 'marbles' ? kitWait(q, fx, H) : kitSpent(q, fx, H)) continue; const hurt = q.hp / q.max; if ((fx === 'smoke' && hurt >= KIT.smokeAt) || (fx === 'rush' && hurt >= KIT.rushAt)) continue;
    F = F || gearFoes(H); const on = F.filter((o) => dist(o.w, q.w) < KIT.near && o.mode !== 'sleep' && !o.clk && !(o.stunT > kitNow(H)) && gearFrom(q, o.w, H));
    if (fx === 'smoke') { if (!on.length || kitHid(q, H)) continue; kitSpend(q, fx, H); kitPut('smoke', q.w, KIT.smokeFor, H); SFX('smoke'); }
    else if (fx === 'rush') { if (!on.length || (!H && !isFighter(q) && !['chase', 'attack', 'recover'].includes(q.mode))) continue;   /* wasted on somebody who runs */ kitSpend(q, fx, H); if (H) (H.rush || (H.rush = {}))[q.id] = H.t + KIT.rushFor; else { q.rushU = tick + KIT.rushFor; q.fleeT = 0; if (['hide', 'goFacility'].includes(q.mode)) enterFree(q, 0); } SFX('rush'); if (H) shFx(q.w, '💉', '#ff8a6a'); else emote(q, '💉', 90, true); }
    else { const N = on.filter((o) => !gearBig(o) && (fx !== 'clock' || !o.human)); if (N.length < KIT.on) continue;
      if (fx === 'clock') { if (!kitClock(q, F.filter((o) => !gearBig(o) && !o.leap && !o.gtF && !o.on && !o.lash && (H || (!OFF_GROUND.has(o.mode) && !['zperch', 'zbrush', 'zleave'].includes(o.mode)))), H)) continue; }
      else { const c = N.reduce((a, o) => ({ x: a.x + o.w.x / N.length, y: a.y + o.w.y / N.length }), { x: 0, y: 0 }); kitPut('marbles', { x: q.w.x + (c.x - q.w.x) * .7, y: q.w.y + (c.y - q.w.y) * .7 }, KIT.slipFor, H); SFX('marbles'); }
      kitRest(q, fx, H); } }
}
const KIT_FX = new Set(['clock', 'smoke', 'marbles', 'rush', 'tune', 'find']);
function kitTune(q) {   /* the Harmonica: from 18:00, somewhere quiet with two others by (one is enough from 21:00) */
  const h = S.hour % 24; if (h < 18 || q.tuneDay === S.day || kitUsed('tune') || !['free', 'campfire', 'wait'].includes(q.mode) || q.moving || q.sleeping || S.cut || S.z.some((z) => z.hp > 0 && !z.zoo && z.mode !== 'zleave' && dist(z.w, q.w) < 8)) return;
  const L = S.sv.filter((s) => s !== q && s.hp > 0 && s.w && !s.sleeping && !insideBuilding(s) && !['down', 'hospital', 'away', 'errand'].includes(s.mode) && dist(s.w, q.w) < KIT.tuneR); if (L.length < (h >= 21 ? 1 : 2)) return;
  q.tuneDay = S.day; kitUse('tune'); q.tuneU = tick + KIT.tuneFor; q.stateTicks = Math.max(q.stateTicks || 0, KIT.tuneFor); SFX('harmonica'); for (const s of [q, ...L]) { persMood(s, KIT.tuneMood, 'a tune on the harmonica'); s.fear = Math.max(0, (s.fear || 0) - KIT.tuneFear); if (s !== q) emote(s, '🎵', 110); }
}
const KIT_FINDS = [[.35, { ammo: 6 }], [.2, { cloth: 3 }], [.2, { fuel: 1 }], [.15, { meds: 1 }], [.1, null]], KIT_ODD = ['watch', 'dogtags', 'charm', 'glasses', 'hatchet', 'crowbar'];
const KIT_DIGS = new Set(['free', 'walk', 'wait', 'chat', 'campfire', 'goWork', 'work', 'gather', 'hammer', 'goFacility']);
function kitDig(q) {   /* the Metal Detector: by day, out of doors, nothing near */
  if (q.digDay === S.day || kitUsed('find') || isNight() || !KIT_DIGS.has(q.mode) || S.cut || rnd() > KIT.digs * (S.hour % 24 > 14 ? 5 : 1) || S.z.some((z) => z.hp > 0 && !z.zoo && z.mode !== 'zleave' && dist(z.w, q.w) < 6)) return;
  q.digDay = S.day; kitUse('find'); let r = rnd(), x = null; for (const [k, v] of KIT_FINDS) { if (r < k) { x = v || { item: KIT_ODD[Math.floor(rnd() * KIT_ODD.length)] }; break; } r -= k; } dropBag(q.w, 4 + Math.floor(rnd() * 5), null, x, x && x.item ? 'rare' : 'uncommon'); q.digN = (q.digN || 0) + 1; SFX('beeps'); emote(q, '❗', 90, true); note('routine', `${q.name}'s Metal Detector found something in the ground.`);
}
const kitScrap = (ms) => (ms.some((m) => m.hp > 0 && gearFx(m, 'find')) ? KIT.scrap : 1);

