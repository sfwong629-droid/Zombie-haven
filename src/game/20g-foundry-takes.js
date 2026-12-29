/* ---- The Foundry takes a building (Sik Fai, 29 Dec, on a broken fence alone: "It seems kind of petty and useless that they just break the fence. Their raid has to have some impact"; on the picture: "Yes, build it"; 15-STRONGHOLDS.md section 22).
   Their truck rams the fence or the gate. The Breakers take one useful building apart, each carries a piece of it to the truck, and they drive off with it. The others hold you off with shields.
   Stop the truck, or enough of the ones who carry, and the building goes back up. If it gets away the building is gone: it stands in their camp until a squad goes through it there (or their leader falls, or
   there is a truce), or the town pays for a new one. One building at a time, never the headquarters, homes, food, water, storage or care, and a rest of some days after it is back.
   When there is nothing to take, no truck, or a crisis, a Foundry raid is what it was: Thieves, Brutes and Firebugs.
   S.fdB = the building they are after, while their truck is in town: { type, x, y, work, need, no, up, parts }. up: taken apart, all of it kept (fdPack), parts: pieces made of it. S.ftk.fdIn = pieces on the truck.
   fac('foundry').took = the one they have, .fdNext = no more of this before that day. ---- */
const FD = { need: 2400, lvl: 30, rest: 6, slow: .66, guard: 4, cover: 8, ram: 2.4, part: .5, hour: 16, hull: 1.25 };   /* need + lvl x level: ticks of work for one Breaker, shared by all of them; slow: how fast he runs with a piece; guard, cover: how near somebody must come to the building or the truck, or to one who carries, before a shield goes for them; ram: tiles in front of the truck; part: how much of the building must be on the truck for them to keep it; hull: this truck is tougher than the others */
const FD_TAKE = ['generator', 'ammofactory', 'armory', 'workshop', 'ammobench', 'turbine', 'fuelburn', 'tradepost', 'fuelstill', 'quarry', 'lumber', 'bench', 'gym', 'range', 'library', 'pallet', 'scrapyard'];   /* what they would want, best first */
Object.assign(RAIDER_KINDS, { breaker: { name: 'Breaker', icon: '🔨', hp: 1.2, atk: 1, flee: .15, lift: true } }); RAIDER_WPN.breaker = ['hatchet', 'axe', 'sledge', 'sledge'];
const fdMan = (z) => !!z.human && !!z.ftk && z.fac === 'foundry';
const fdNm = (o) => (DEFS[o.type] || { name: 'building' }).name;
const fdLive = () => { const P = S.fdB; return P && !P.up ? world.buildings.find((b) => b.x === P.x && b.y === P.y && b.type === P.type && !b.burnt) || null : null; };
const fdClear = () => { for (const b of world.buildings) if (b.fdQ != null) delete b.fdQ; };   /* it stands whole again */
const fdCrew = () => S.z.filter((z) => z.hp > 0 && !z.escaped && fdMan(z) && RK(z).lift);
const fdUsed = (b) => S.sv.some((q) => q.careAt === b || (insideBuilding(q) === b && (q.sleeping || ['down', 'hospital', 'hiding'].includes(q.mode)))) || !!(S.hx && S.hx.b === hxKey(b));
function fdPick(from, no = []) {   /* the one they want: worth having, not far, few fighters round it */
  let best = null, bs = 1e9; for (const b of world.buildings) { const i = FD_TAKE.indexOf(b.type); if (i < 0 || b.burnt || b.unpaid || b.upg || b.veh || b.fire > 0 || no.includes(b.x + ',' + b.y) || fdUsed(b)) continue; const d = Wd.doorPoint(b), s = i * 1.2 + dist(from, d) * .5 + tollEyes(d, 4) * 3 + rnd() * 4; if (s < bs) { bs = s; best = b; } } return best; }
function fdPack(b) { const { upg, ...k } = bKeep(b); return { ...(b.staff ? { who: b.staff.id } : {}), type: b.type, x: b.x, y: b.y, rot: (b.rot | 0) & 3, w: b.w, h: b.h, q: b.q, a: b.a, ...k }; }
function fdArrive(Z) {   /* spawnRaid: who they are today */
  const F = fac('foundry'), T = S.ftk; if (F.took || S.day < (F.fdNext || 0) || S.crisis || !T || T.k !== 'foundry' || T.job !== 'raid' || !Z.some((z) => z.ftk)) return; const b = fdPick(T.path[T.path.length - 1]); if (!b) return; T.max = Math.round(T.max * FD.hull); T.hp = T.max;
  S.fdB = { type: b.type, x: b.x, y: b.y, work: 0, need: FD.need + FD.lvl * (S.lvl || 1), no: [] }; const L = Z.filter((z) => z.ftk && !z.leader && !z.esc), n = Math.max(1, Math.floor(L.length / 3));
  L.forEach((z, i) => { z.kind = i < n ? 'brute' : 'breaker'; z.hp = z.max = Math.round(zombieTypes.raider.hp * danger() * FAC_RAID.foundry.hp * RK(z).hp); z.wpn = i < n ? 'shield' : raiderWeapon('breaker'); z.pw = (1 + (danger() - 1) * .5) * raiderHit(z.wpn); }); }
function fdRam(T) {   /* the truck has stopped: whatever stands right in front of it is hit. Stone (its key is still 'metal') and the Electric Fence hold, and hurt the truck */
  const p = { x: T.w.x + Math.cos(T.yaw) * FD.ram / 2, y: T.w.y + Math.sin(T.yaw) * FD.ram / 2 }, L = allWalls().filter((wl) => !wl.broken && dist(wc(wl), p) < FD.ram / 2 + .1).sort((a, b) => dist(wc(a), p) - dist(wc(b), p)).slice(0, 2); if (!L.length) return;
  T.hitT = 12; SFX('ram', T.w); for (const wl of L) { wl.hit = 14; if (wl.type === 'metal' || wl.type === 'efence') { wl.hp = Math.max(1, wl.hp - wl.max * .5); T.hp = Math.max(1, T.hp - T.max * .12); } else { wl.hp = 0; wallBroken(wl); } } }
function fdSide(b, z) {   /* a free spot beside it, not all in the same place */
  const L = []; for (let y = b.y - 1; y <= b.y + b.h; y++) for (let x = b.x - 1; x <= b.x + b.w; x++) { const in1 = (x >= b.x && x < b.x + b.w) || (y >= b.y && y < b.y + b.h); if (Iso.footprintContains(b, x + .5, y + .5) || !in1 || !Wd.walkable(world, x, y) || world.buildings.some((q) => Iso.footprintContains(q, x + .5, y + .5))) continue; L.push({ x: x + .5 + (b.x + b.w / 2 > x + .5 ? .2 : -.2) * (x < b.x || x >= b.x + b.w ? 1 : 0), y: y + .5 + (b.y + b.h / 2 > y + .5 ? .2 : -.2) * (y < b.y || y >= b.y + b.h ? 1 : 0) }); }
  const C = fdCrew(); return L.length ? L[Math.max(0, C.indexOf(z)) * 2 % L.length] : Wd.doorPoint(b); }
function fdLost(z) {   /* no way to it, or it burned down, or a patient lies in it: another one, twice at most */
  const P = S.fdB; if (!P || P.up) return; fdClear(); P.no.push(P.x + ',' + P.y); const b = P.no.length > 2 ? null : fdPick(z.w, P.no); for (const q of fdCrew()) { q.fdS = null; q.fdD = 0; q.path = null; q.ftkF = 0; if (!b) q.mode = 'rflee'; }
  if (b) Object.assign(P, { type: b.type, x: b.x, y: b.y, work: 0 }); else S.fdB = null; }
function fdGo(z) {   /* rai: a Breaker, or a shield. true: nothing else to do */
  const T = S.ftk, P = S.fdB; if (!fdMan(z) || z.leader || z.esc || z.mode === 'rflee' || !P || !T || T.leg !== 'stop') return false; if (!RK(z).lift) return fdGuard(z);
  if (P.up) { z.mode = 'rflee'; z.path = null; return false; }
  const f = S.sv.find((s) => tollUp(s) && s.target === z && dist(s.w, z.w) < 1.3); if (f) { z.target = f; z.mode = 'zchase'; z.path = null; return true; }   /* hit back, then go on */
  const b = fdLive(); if (!b || (!P.work && fdUsed(b))) { fdLost(z); return true; }
  if (!z.fdS) z.fdS = fdSide(b, z);
  if (dist(z.w, z.fdS) > .35 && !z.fdD) { z.mode = 'rsneak'; const r = followPath(z, z.fdS, zombieTypes.raider.chase * 1.2); z.moving = r === 'moving'; if (r === 'fail') { if ((z.ftkF = (z.ftkF || 0) + 1) < 5) { z.path = null; z.fdS = z.ftkF > 2 ? { ...Wd.doorPoint(b) } : null; } else fdLost(z); } else if (r === 'arrived') z.fdD = 1; return true; }
  if (z.fdD && dist(z.w, z.fdS) > 1) { z.fdD = 0; z.path = null; return true; }
  z.fdD = 1; z.goalB = b; z.moving = false; z.path = null; z.mode = 'rsmash'; if (!(z.stateTicks > 91)) z.stateTicks = 250; z.stateTicks--; tollShout(T, z, 'fd', 'Take the whole thing!'); P.work++; if (z.stateTicks % 40 === 0) { b.hitT = 8; SFX('wall_wood', { x: b.x + b.w / 2, y: b.y + b.h / 2 }); }
  const q = P.work > 60 ? Math.max(0, 3 - Math.floor(P.work / P.need * 4)) : null; if (q !== null) b.fdQ = q; if (P.work >= P.need) fdLift(b); return true; }
function fdLift(b) {   /* it is in pieces: each of them takes one, and runs */
  const P = S.fdB, T = S.ftk, C = fdCrew().filter((z) => !z.ab && z.mode !== 'rflee'); P.up = fdPack(b); releasePost(b); P.parts = C.length; for (const q of S.sv) if (q.mode === 'hiding' && q.hideAt === b) slipOut(q, b); world.buildings = world.buildings.filter((q) => q !== b); Wd.bump(world); if (selected && selected.ref === b) { selected = null; closeP(); }
  for (const z of C) { z.part = 1; z.goalB = null; z.fdS = null; z.fdD = 0; z.mode = 'rflee'; z.target = null; z.path = null; z.ftkF = 0; } tollShout(T, C[0], 'fdUp', 'Got it! Go!'); SFX('breach');
  note('critical', `They have your ${fdNm(P)}!`, { key: 'fdUp', icon: '🔨', log: `The Foundry took the ${fdNm(P)} apart and is carrying it to their truck. Stop the truck and it goes back up.`, at: () => (S.ftk ? S.ftk.w : null), live: () => !!(S.fdB && S.fdB.up), dyn: () => `They have your ${fdNm(P)}! Stop the truck` }); ui(); }
const fdHave = () => { const P = S.fdB, T = S.ftk; return !!(P && P.up && T && (T.fdIn || 0) >= Math.max(1, Math.ceil(P.parts * FD.part))); };   /* enough of it is on the truck */
function fdGuard(z) {   /* a shield: between you and the ones who work or carry, or back at the truck when you go for it */
  const T = S.ftk, P = S.fdB, b = fdLive(), v = zombieTypes.raider.chase, load = S.z.filter((q) => q.part && q.hp > 0 && !q.ab), c = b ? { x: b.x + b.w / 2, y: b.y + b.h / 2 } : T.w; let t = null, td = 1e9;
  for (const s of S.sv) if (tollUp(s)) { const near = s.target === T ? dist(s.w, T.w) < 6 : load.includes(s.target) ? dist(s.w, s.target.w) < FD.cover : s.target === z ? dist(s.w, z.w) < 5 : dist(s.w, c) < FD.guard; if (near) { const d = dist(s.w, z.w); if (d < td) { td = d; t = s; } } }
  if (t) { tollShout(T, z, 'fdG', 'Hold them off!'); if (td > 4.4) { const r = followPath(z, t.w, v * 1.25); z.moving = r === 'moving'; z.mode = 'rsneak'; if (r !== 'fail') return true; } else { z.target = t; z.mode = 'zchase'; z.path = null; return true; } }
  z.mode = 'rsneak'; const i = Math.max(0, S.z.filter((q) => fdMan(q) && q.kind === 'brute').indexOf(z)), at = b && !P.up ? (z.fdS && z.fdK === b.x + ',' + b.y ? z.fdS : (z.fdK = b.x + ',' + b.y, z.fdS = (() => { const d = Wd.doorPoint(b), k = tc(Math.floor(d.x + (i % 2 ? 1 : -1)), Math.floor(d.y + 1)); return Wd.walkable(world, Math.floor(k.x), Math.floor(k.y)) ? k : { ...d }; })())) : z.home;
  if (dist(z.w, at) > .6) { const r = followPath(z, at, v * 1.1); z.moving = r === 'moving'; if (r === 'fail') { z.path = null; if (at === z.fdS) z.fdS = { ...Wd.doorPoint(b || c) }; } } else { z.moving = false; z.path = null; } return true; }
const fdFits = (type, x, y, d, rot) => { const s0 = sel; sel = { type }; const ok = placeChk(x, y, rot).ok; sel = s0; return ok; };   /* with the Outposts and the guard posts */
const fdBusy = (b) => { const P = S.fdB, T = S.ftk; if (!P || !T || T.leg !== 'stop' || fdLive() !== b) return false; say('The Foundry is taking it! Fight them off first.', true); return true; };   /* moved, taken down or built up under their hands, it would be a free way out of the raid */
function fdBack(o, why) {   /* it goes up again: on its own spot, or the nearest free one. No room, or there is a new one and one is all a town has: what it cost */
  if (!o || !DEFS[o.type]) return false; const D = DEFS[o.type], d = Wd.rotDef(D, o.rot), nm = D.name, dup = D.one && world.buildings.concat(S.sites || []).some((b) => b.type === o.type); let at = null;
  if (!dup) for (let r = 0; r < 14 && !at; r++) for (let y = o.y - r; y <= o.y + r && !at; y++) for (let x = o.x - r; x <= o.x + r && !at; x++) if (Math.max(Math.abs(x - o.x), Math.abs(y - o.y)) === r && fdFits(o.type, x, y, d, o.rot)) at = { x, y };
  if (!at) { refundCost(bCost(D), 1); note('important', `${nm}: back in parts`, { icon: '🔨', log: `${why} There is no place for the ${nm}, so what it is made of went to the store.` }); ui(); return true; }
  const b = { ...o, x: at.x, y: at.y, w: d.w, h: d.h, staff: null }, s = S.sv.find((q) => q.id === o.who && q.hp > 0 && (!q.post || (o.manual && !q.post.manual))); delete b.who; if (s) { if (s.post) s.post.staff = null; b.staff = s; s.post = b; } world.buildings.push(b); Wd.bump(world); pushUnitsOut(b); autoStaff(); (window.ZH_BURSTS ||= []).push({ x: b.x + b.w / 2, y: b.y + b.h / 2, t: performance.now() }); SFX('build');
  note('important', `Your ${nm} is back`, { icon: '🔨', log: why + ` The ${nm} stands again.`, at: { x: b.x + b.w / 2, y: b.y + b.h / 2 } }); ui(); return true; }
function fdOver(T) {   /* the truck is stopped, left behind or gone */
  const P = S.fdB, F = fac('foundry'); if (!P) return; fdClear(); const got = P.up && T && T.leg === 'out' && (T.fdIn || 0) >= Math.max(1, Math.ceil(P.parts * FD.part)); S.fdB = null; for (const z of S.z) if (z.part) z.part = 0; if (!P.up) return;
  if (!got) { fdBack(P.up, 'The Foundry did not get away with it.'); F.fdNext = Math.max(F.fdNext || 0, S.day + 2); return; }
  F.took = P.up; F.tookDay = S.day; note('important', `The Foundry took your ${fdNm(P)}`, { icon: '🔨', log: `The Foundry drove off with the ${fdNm(P)}. Raid their camp to win it back.` });
  facText('foundry', [`Nice ${fdNm(P).toLowerCase()}. It's ours now.`, 'Come and get it, if you dare.'], { more: `Raid the Foundry to win back your ${fdNm(P)}` }); }
function fdFree(why) { const F = fac('foundry'), o = F.took; if (!o) return ''; F.took = null; F.fdNext = S.day + FD.rest; fdBack(o, why); return fdNm(o); }   /* they no longer have it */
function fdPeace(why) {   /* a truce, an alliance or their leader's fall while they are at it: they drop it and go */
  const P = S.fdB, F = fac('foundry'); if (!P) return; if (P.up) fdBack(P.up, why); S.fdB = null; fdClear(); F.fdNext = S.day + FD.rest; for (const z of S.z) if (fdMan(z)) { z.part = 0; if (z.hp > 0) { z.mode = 'rflee'; z.target = null; z.path = null; z.goalB = null; } } }
function fdDaily() { const F = (S.fac || {}).foundry; if (F && F.took && (F.goneUntil > S.day || F.ally)) fdFree(F.ally ? 'The Foundry brought it back.' : 'The Foundry scattered and left it behind.'); }
function fdTick() {   /* every tick, before the truck's own */
  const P = S.fdB, T = S.ftk; if (!P) return; if (!T || T.k !== 'foundry' || T.job !== 'raid' || T.leg === 'wreck') { fdOver(T); return; } { const F = fac('foundry'); if (F.ally || F.goneUntil > S.day) { fdPeace(F.ally ? 'The Foundry put it back.' : 'The Foundry scattered and left it behind.'); return; } }
  if (tick % 20 === 3 && P.up && T.leg === 'stop') { const n = (T.fdIn || 0) + S.z.filter((z) => z.part && z.hp > 0 && !z.escaped).length; if (n < Math.max(1, Math.ceil(P.parts * FD.part))) { fdOver(null); } }   /* too few of them left to bring it in */
  else if (tick % 20 === 3 && !P.up && P.work && !fdCrew().length) { fdClear(); } }
/* their camp: it stands among their own (campBuild, after the camp is turned), and a squad that goes through it, or brings it down, takes it home */
function fdCamp(H) { const F = fac('foundry'), o = H.raid === 'foundry' && !H.practice && F.took; if (!o || !DEFS[o.type]) return; const d = DEFS[o.type], sz = (a, b) => Math.max(a, b) + ',' + Math.min(a, b), k = sz(d.w, d.h), L = H.blds.filter((b) => !b.dead && !b.special && !b.pris && !b.zcage && !b.keys && DEFS[b.type].role !== 'hq' && sz(b.bw, b.bh) === k); if (!L.length) return;
  const b = L.find((q) => q.type === o.type) || L[Math.floor(L.length / 3)]; Object.assign(b, { type: o.type, name: 'Our ' + d.name, icon: '⭐', ours: 1, loot: { mat: 4 }, items: [], looted: false }); }
const fdWon = (H) => (H.raid === 'foundry' && !H.practice && fac('foundry').took && (H.bossDown || H.blds.some((b) => b.ours && (b.looted || b.dead))) ? fdFree('The squad won it back.') : '');   /* the name of what came home */
