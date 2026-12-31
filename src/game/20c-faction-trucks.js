/* ---- The factions' own trucks (Sik Fai, 26 Dec: "Other faction should also have trucks and vehicle", pictures approved the same day: "they stand in the camps, friends drive in
   to visit, and raiders drive off with your things unless you stop the truck"; 15-STRONGHOLDS.md section 17).
   Raid: they drive in off the highway, stop short of the fence and climb out. A Thief carries what he took back to the truck. Once no Thief is left outside, it drives off with the load.
   Stop the truck (the button over it, or a tap on it under Take command) and everything comes back, with some scrap from the wreck. Beat them all while it stands there: the same.
   Visit: a friend's gift comes on their truck in the daytime, not out of nowhere at midnight. If the truck can't come that day, the gift is there all the same.
   S.ftk = the one truck in town: { k: faction, job: 'raid' | 'visit', leg: 'in' | 'stop' | 'go' | 'out' | 'wreck', path, i, v, w, yaw, hp, max, load, tiles, end, t, ppl }.
   It is not in S.z: it bites nobody, counts as no raider, and nobody goes for it unless the player says so. Its raiders are (z.ftk; z.ab: sitting in it).
   S.ftkQ = gifts on their way. The models are facVeh in js/render3d.js; nothing here knows how they look. ---- */
const FTK = { v: .055, acc: .0009, out: .042, outAcc: .00016, gap: 2, visit: 2, go: 420, wait: 6500, last: 900, tough: 1.1, stay: 520, wreck: 5000, send: 4, hp: 130, hpL: 10, from: 8, to: 17 };
const FTK_BY = {   /* hp: how tough the truck is; say: a friend's words when they stop */
  toll: { hp: 1, go: 'Load it up!' },
  green: { hp: .8, go: 'Load it up!', job: 'Farmer', who: ['June', 'Will'], head: 'strawhat', say: ['We brought carrots!', 'Fresh from the field!', 'Eat something green!'] },
  foundry: { hp: 1.4, go: 'Load the furnace!', job: 'Engineer', who: ['Ada', 'Finn'], head: 'hardhat', say: ['Steel, still warm!', 'Mind your toes!'] },
  quar: { hp: 1.3, go: 'Cargo secured!', job: 'Guard', who: ['Pvt. Lowe', 'Pvt. Shaw'], armor: 'military', head: 'army', say: ['Supplies. Sign here.', 'Stay healthy, Haven.'] },
  helix: { hp: 1.15, go: 'Samples secured.', job: 'Medic', who: ['Tech Orr', 'Tech Vale'], armor: 'hazmat', say: ['Delivery from the lab.', 'Mostly harmless.'] },
  hollow: { hp: .75, go: 'They provide.' },
};
const ftkLive = () => { const T = S.ftk; return !!(T && (T.job === 'raid' || hwRide(T)) && T.hp > 0 && ['stop', 'go', 'out'].includes(T.leg)); };   /* there to be stopped */
const ftkCrew = () => S.z.filter((z) => z.ftk && z.hp > 0 && !z.escaped);
const ftkFull = (T) => Object.values(T.load || {}).reduce((a, n) => a + n, 0);
const ftkList = (L) => Object.entries(L).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${k === 'mat' ? 'scrap' : k}`).join(', ');
const ftkLine = (P) => vehLine(P).map(([x, y, a]) => ({ x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000, a: Math.round(a * 1000) / 1000 }));
function ftkRoad(from, gap) {   /* the tiles of the way in, up to `gap` tiles short of where it would go through the fence; null: no road for a truck */
  const c = campB(), to = c ? Wd.approachTile(c) : tileOf(townCentre()), p = to && entryRoute(from, to); if (!p || !p.length) return null;
  const L = [{ x: from.x, y: from.y }]; for (const q of p) { const a = L[L.length - 1], w = { x: q.x + .5, y: q.y + .5 }; if (fenceGap(w) <= 0 || !Wd.walkable(world, q.x, q.y) || Wd.edgeBetween(world, a.x, a.y, q.x, q.y)) break; L.push({ x: q.x, y: q.y }); }
  L.splice(L.length - gap); if (L.length < 7) return null;
  for (let n = L.length; n > L.length - 6 && n > 3; n--) if (!ftkTree(L[n - 1])) return L.slice(0, n); return L; }   /* not behind a tree: a little further back, it can be seen */
const ftkTree = (q) => TREE_SPOTS.some(([x, y]) => { const a = x - q.x, b = y - q.y; return a >= 0 && b >= 0 && a + b > 0 && a + b < 9 && Math.abs(a - b) < 2 && treeState(x, y) === 'tree'; });
function ftkNew(k, job, from, gap) {
  const tiles = ftkRoad(from, gap); if (!tiles) return null; const P = tiles.map((q) => ({ x: q.x + .5, y: q.y + .5 })), path = ftkLine([P[0], ...mids(P), P[P.length - 1]]); if (path.length < 8) return null;
  return { k, job, type: 'raider', human: true, mode: 'truck', leg: 'in', path, tiles, i: 0, v: FTK.v, t: 0, w: { x: path[0].x, y: path[0].y }, yaw: path[0].a, load: {} }; }
function ftkStep(T, vmax, acc, brake) {   /* one tick along its line; true at the end */
  const N = T.path.length - 1, want = brake ? Math.min(vmax, Math.sqrt(2 * FTK.acc * Math.max(0, N - T.i) * .2) + .003) : vmax; T.v = T.v < want ? Math.min(want, T.v + acc) : want; T.i = Math.min(N, T.i + T.v / .2);
  const p = driveAt(T); T.w.x = p.x; T.w.y = p.y; T.yaw = p.yaw; return T.i >= N - .001; }
function ftkOut(T) {   /* turns round where it stands and takes the same road back */
  const all = T.tiles.map((q) => ({ x: q.x + .5, y: q.y + .5 })), at = all.reduce((b, q, i) => (dist(q, T.w) < dist(all[b], T.w) ? i : b), 0), back = all.slice(0, at + 1).reverse().filter((q) => dist(q, T.w) > 1.6), p = { x: T.w.x, y: T.w.y, yaw: T.yaw };
  const d = back.length > 1 && vehBend(p, (...L) => ({ cut: -1, path: ftkLine([...L.slice().reverse(), ...back]) })); T.path = d ? d.path : ftkLine([T.w, ...(back.length ? back : [{ x: T.tiles[0].x + .5, y: T.tiles[0].y + .5 }])]); T.i = 0; T.v = 0; T.leg = 'out'; T.t = 0; if (T.k !== 'hollow') SFX('horn', T.w); }
const ftkClear = (a, b) => vehOpen(a, b) && Wd.stepOk(world, Math.floor(a.x), Math.floor(a.y), Math.floor(b.x), Math.floor(b.y), true);   /* stepOk: past a corner of the fence too */
function ftkSide(T, i) {   /* a free spot beside it */
  const c = Math.cos(T.yaw), n = Math.sin(T.yaw), s = i % 2 ? 1 : -1; for (const [a, b] of [[-.1 - .5 * (i >> 1), .62 * s], [.5 - .4 * (i >> 1), -.62 * s], [-1.1, .3 * s], [1.2, .3 * s]]) { const p = { x: T.w.x + c * a - n * b, y: T.w.y + n * a + c * b }; if (vehFree(p) && ftkClear(T.w, p)) return p; } return { x: T.w.x, y: T.w.y }; }
function ftkTurn() {   /* half the town is down: a truck still on its way in turns round, unless its leader is in it */
  const T = S.ftk; if (T && T.job === 'raid' && T.leg === 'in' && !ftkCrew().some((z) => z.leader || z.esc)) ftkOut(T); }
const ftkSay = (T, t, shout) => { T.bark = { t, st: shout ? 'shout' : 'talk', f: 210, f0: 210, pri: 2 }; };

/* ---- the raid ---- */
function ftkRaid(fk, from, zs) {   /* called by spawnRaid: true if they come by truck */
  if (S.ftk && S.ftk.leg === 'wreck') S.ftk = null;   /* an old wreck makes room */
  if (!FTK_BY[fk] || S.ftk || S.truck || !zs.length) return false; let gap = fk === 'foundry' ? 1 : FTK.gap, T = ftkNew(fk, 'raid', { x: from[0], y: from[1] }, gap); if (!T) { const e = hwyEnd(); T = ftkNew(fk, 'raid', { x: e[0], y: e[1] }, gap); } if (!T) return false;   /* started right by the fence: from the end of the road, then */
  T.hp = T.max = Math.round((FTK.hp + FTK.hpL * (S.lvl || 1)) * (fk === 'toll' ? tollHp() : FTK_BY[fk].hp)); S.ftk = T; for (const z of zs) { z.ftk = 1; z.tk = 1; z.ab = 1; z.w = { x: T.w.x, y: T.w.y }; if (RK(z).steal) z.hp = z.max = Math.round(z.max * FTK.tough); } if (fk === 'hollow') ftkPull(T); return true; }
const ftkGrab = () => (S.ftk && S.ftk.leg === 'stop' ? 2 + Math.floor((S.lvl || 1) / 4) : 1);   /* with a truck to put it in, a Thief grabs two armfuls, bigger in a bigger town */
const ftkJob = (z) => RK(z).steal || RK(z).seek || RK(z).lift || RK(z).guns;   /* the ones the others wait for */
const ftkRun = (z) => (z.ftk && RK(z).steal && !z.leader ? 1.2 : 1);   /* a Thief with a truck waiting makes a run for it: he does not turn away from every fighter he sees. On foot they did, and hardly ever got to the store */
const ftkFlee = (z) => (z.ftk && RK(z).steal ? .25 : RK(z).flee);
const ftkRetry = (z) => { if (!z.ftk || (z.ftkF = (z.ftkF || 0) + 1) > 6) return false; z.path = null; return true; };   /* somebody was in the way: try again */
function ftkAboard(z) {   /* zai: sitting in the truck. true: nothing else to do */
  if (!z.ab) return false; if (z.hwAb) return hwAboard(z);   /* 20i-hollow-night.js */ const T = S.ftk; if (!T || T.job !== 'raid') { z.ab = 0; z.ftk = 0; z.mode = 'rflee'; z.path = null; return false; }
  z.w.x = T.w.x; z.w.y = T.w.y; z.moving = false; z.mode = 'appear'; z.stateTicks = 30; z.target = null; z.path = null; return true; }
function ftkHome(z) {   /* a raider has reached the truck: his haul goes in, and he climbs in after it. false: no truck there */
  const T = S.ftk; if (!z.ftk || !T || T.job !== 'raid' || !['stop', 'go'].includes(T.leg) || T.hp <= 0) return false; const d = dist(z.w, T.w); if (d > 1.7 && !(d < 4 && (dist(z.w, z.home) < .7 || z.ftkF > 6))) return false;   /* the last ones out stand further off: their own spot counts too. Some vanished beside the truck with what they carried */
  qrLoad(z, T); let n = 0; for (const k of ['food', 'water', 'mat']) if (z.loot[k]) { T.load[k] = (T.load[k] || 0) + z.loot[k]; n += z.loot[k]; z.loot[k] = 0; } z.carried = 0; if (z.part) { z.part = 0; const h = fdHave(); T.fdIn = (T.fdIn || 0) + 1; if (!h && fdHave()) ftkSay(T, FTK_BY[T.k].go, true); } if (n && !T.said) { T.said = 1; ftkSay(T, FTK_BY[T.k].go, true); }
  z.ab = 1; z.path = null; for (const s of S.sv) if (s.target === z) s.target = null; return true; }
function ftkPull(T) {   /* the Hollow have no engine: two of their dead pull the hearse (they are only looks while they pull) */
  T.pull = [0, 1].map((i) => ({ type: 'walker', cv: 3 + i * 9, hp: 40, max: 40, w: { ...T.w }, phase: i * 17, mode: 'zmarch', stateTicks: 0, moving: true })); ftkHaul(T); }
function ftkHaul(T) { const c = Math.cos(T.yaw), n = Math.sin(T.yaw); T.pull.forEach((z, i) => { z.w = { x: T.w.x + c * 1.15 - n * (i ? .2 : -.2), y: T.w.y + n * 1.15 + c * (i ? .2 : -.2) }; z.moving = T.v > .004; }); }
function ftkLoose(T) { if (!T.pull) return; for (const p of T.pull) { if (S.z.filter((z) => z.hp > 0).length >= 60) break; spawn(null, null, 'walker'); const z = S.z[S.z.length - 1]; if (z && !z.human) { z.w = { ...p.w }; z.mode = 'idle'; z.stateTicks = 20; } } T.pull = null; }
const ftkForget = (s, T) => { if (s.sentZ === T) s.sentZ = null; if (s.cmd && s.cmd.order === T) s.cmd.order = null; if (s.target === T) s.target = null; };
function ftkWon(T, left) {   /* stopped, or left standing with nobody to drive it: all of it comes back */
  if (T.job === 'hw') hwStop(T);   /* 20i-hollow-night.js: first of all, whoever is in it wakes up */
  if (T.rider) { T.rider = 0; hxFree(ftkSide(T, 3)); }   /* 20d-helix-night.js */
  T.leg = 'wreck'; T.t = 0; T.v = 0; T.bark = null; T.left = left ? 1 : 0; const L = { ...T.load }; let bonus = 6 + 2 * (S.lvl || 1); T.load = {};
  for (const z of S.z) if (z.tk && z.human && z.hp > 0 && !z.escaped && z.loot) { for (const k of ['food', 'water', 'mat']) if (z.loot[k]) { L[k] = (L[k] || 0) + z.loot[k]; z.loot[k] = 0; } z.carried = 0; }   /* the ones still on their way to it drop what they carry */
  if (T.k === 'toll') tollBack(L.mat); for (const [k, n] of Object.entries(L)) if (n) S[k] += n;   /* it was theirs already: no limit */ { const m0 = S.mat; S.mat = Math.max(m0, Math.min(scrapCap(), m0 + bonus)); bonus = Math.round(S.mat - m0); } if (bonus) flow('mat', 'A raider truck', bonus);
  const guns = qrStop(T);   /* 20h-quarantine.js */
  const back = ftkList(L); if (bonus) floats.push({ w: { ...T.w }, t: `+${bonus} ⚙`, col: '#ffe06b', a: 110, big: true }); SFX(left ? 'reward' : T.k === 'hollow' ? 'kill' : 'wreck', T.w); renownGain(3, 'Stopped their truck');
  ftkCrew().filter((z) => z.ab).forEach((z, i) => { z.ab = 0; z.w = { ...ftkSide(T, i) }; z.mode = 'rflee'; z.stateTicks = 0; z.path = null; z.home = { x: T.tiles[0].x + .5, y: T.tiles[0].y + .5 }; }); for (const z of ftkCrew()) { z.ftk = 0; z.home = { x: T.tiles[0].x + .5, y: T.tiles[0].y + .5 }; if (!z.leader && !z.esc && z.mode !== 'rflee') { z.mode = 'rflee'; z.target = null; z.path = null; } }   /* nothing to carry it off in: they run */
  ftkLoose(T); for (const s of S.sv) ftkForget(s, T);
  note('important', left ? 'They left their truck' : T.k === 'hollow' ? 'Hearse stopped!' : 'Truck stopped!', { icon: '🛻', at: { ...T.w }, log: `${left ? `${FACTIONS[T.k].name} left their truck behind.` : T.k === 'hollow' ? 'You stopped the hearse.' : `You stopped the truck of ${FACTIONS[T.k].name}.`} ${back ? `Back in the store: ${back}. ` : ''}${guns}${bonus ? `+${bonus} scrap from ${T.k === 'hollow' ? 'it' : 'the truck'}.` : ''}` }); ui(); }
function ftkAway(T) {   /* off the map with what they took */
  if (T.rider) { T.rider = 0; hxLost(); }
  for (const z of ftkCrew()) if (z.ab) { z.escaped = true; z.hp = 0; } const l = ftkList(T.load); if (l) note('important', `Their truck got away: −${l}`, { icon: '🛻', log: `${FACTIONS[T.k].name} drove off with ${l}.` }); for (const s of S.sv) ftkForget(s, T); S.ftk = null; tollGone(T); fdOver(T); qrLost(T.guns); }
function ftkSend() {   /* the button over the truck: the nearest fit fighters go for it, shooters first */
  const T = S.ftk; if (!ftkLive()) return 0; const F = S.sv.filter((q) => q.sentZ !== T && ftkFit(q)).sort((a, b) => dist(a.w, T.w) - (weaponOf(a).ranged ? 4 : 0) - dist(b.w, T.w) + (weaponOf(b).ranged ? 4 : 0)).slice(0, Math.max(0, FTK.send - ftkTeam(T).filter((q) => !ftkHelps(q)).length));
  if (!F.length && ftkTeam(T).length) return 0; if (!F.length) { say('No fighter is free to go.', true); return 0; } if (F[0]) bark(F[0], 'raid', {}, { pri: 2, line: "That's ours!", style: 'shout' });
  for (const q of F) ftkGo(q, T); SFX('click'); return F.length; }
const ftkTold = (q) => !!S.ftk && q.sentZ === S.ftk;   /* sent to stop it: no time to catch their breath */
const ftkFit = (q, on) => !hxKept(q) && isFighter(q) && (canFight(q) || (on && q.fleeT > 0 && canFight({ ...q, fleeT: 0 }))) && q.hp > q.max * .4 && !q.carrying && !q.rescuing && !(q.opOn && opUp(q)) && !['down', 'away', 'errand', 'hospital', 'rescueTo', 'rescueCarry'].includes(q.mode) && q.w;
const ftkHelps = (q) => !!(q.carrying || q.rescuing) || ['rescueTo', 'rescueCarry', 'fieldAid'].includes(q.mode);   /* somebody fell: that comes first, then back to the truck */
const ftkTeam = (T) => S.sv.filter((q) => q.sentZ === T && q.hp > 0);
function ftkGo(q, T) { if (insideBuilding(q)) q.w = { ...Wd.approachPoint(insideBuilding(q)) }; if (q.mode === 'chat') endChat(q); if (q.mode === 'pitch') endPitch(q); q.sleeping = false; q.skipZ = null; q.chP = null; q.sentZ = T; engage(q, T); q.why = 'Stopping the truck'; }
function ftkKeep(T) {   /* those sent stay on it: one who broke off for breath, or for a raider in the way, goes back; one who is badly hurt, or told something else, is let go */
  for (const q of ftkTeam(T)) { if (q.target === T || ftkHelps(q)) continue; if (!ftkFit(q, true) || (cmdLed(q) && cmdTold(q.cmd) && q.cmd.order !== T)) { q.sentZ = null; continue; } if (['chase', 'attack', 'recover'].includes(q.mode) && q.target && q.target.hp > 0 && q.target.target === q && dist(q.w, q.target.w) < 1.4 || q.fleeT > 0 || q.mode === 'hide') continue; ftkGo(q, T); } }
const ftkOn = () => { const T = S.ftk; return T ? S.sv.filter((q) => q.target === T && q.hp > 0).length : 0; };

/* ---- the visit ---- */
function ftkGift(d) {   /* a friend's gift: { k, line, key, more, food, water, mat, item, loot, rp }. It rides in on their truck today */
  (S.ftkQ ||= []).push({ ...d, day: S.day, foe: facStand(d.k) === 'enemy' }); if (!FTK_BY[d.k] || !FTK_BY[d.k].say) ftkDrop(S.ftkQ.pop()); }
function ftkDrop(d) {   /* into the store */
  if (d.food) S.food = keepCap(supplyCap(), S.food, d.food, 'food'); if (d.water) S.water = keepCap(supplyCap(), S.water, d.water, 'water'); if (d.mat) S.mat += d.mat; if (d.item) stashAdd(d.item); if (d.loot) addLoot(d.loot, FACTIONS[d.k].name); if (d.rp) S.rp = (S.rp || 0) + d.rp;
  if (d.guns && !qrBack()) return; radio(d.k, rLine(d.line), { key: d.key, more: d.more }); ui(); }
const ftkOff = (d) => { const st = facStand(d.k); return st === 'beaten' || (st === 'enemy' && !d.foe); };
const ftkCalm = () => !S.sh && !S.cut && !titleOn && !S.truck && !S.drive && !GT && !S.trader && !S.frnd && !zInTown() && !(S.alert > 0) && !S.z.some((z) => z.human && z.hp > 0) && !(typeof dhToday === 'function' && dhToday());
function ftkQueue() {   /* twice a second */
  const Q = S.ftkQ; if (!Q || !Q.length || S.sh || S.cut || titleOn) return; const d = Q[0]; if (ftkOff(d)) { Q.shift(); return; }   /* no friends any more: nothing comes */
  if (S.day > d.day || S.hour >= FTK.to) { Q.shift(); ftkDrop(d); return; } if (S.ftk || S.hour < FTK.from || !ftkCalm()) return;
  Q.shift(); const e = hwyEnd(), T = ftkNew(d.k, 'visit', { x: e[0], y: e[1] }, FTK.visit); if (!T) { ftkDrop(d); return; } T.gift = d; S.ftk = T; }
function ftkFolk(T) { const B = FTK_BY[T.k], c = townCentre(); T.ppl = B.who.map((n, i) => { const q = mk(n, B.job, 5, 0, 0, i), p = ftkSide(T, i), a = Math.atan2(c.y - p.y, c.x - p.x), st = { x: p.x + Math.cos(a) * .7, y: p.y + Math.sin(a) * .7 };
    return { ...q, id: 95101 + i, human: true, frnd: true, eq: { weapon: null, armor: ITEMS[B.armor] ? B.armor : null, head: ITEMS[B.head] ? B.head : null, acc: null }, hp: q.max, post: null, w: { ...p }, in: p, stand: vehFree(st) && ftkClear(p, st) ? st : p, faceW: { x: c.x, y: c.y }, mode: 'free', stateTicks: 0, target: null, path: null, moving: false }; }); }
function ftkWalk(q, to) { const d = dist(q.w, to); if (d < .06) { q.moving = false; return true; } const s = Math.min(d, .02); q.w.x += (to.x - q.w.x) / d * s; q.w.y += (to.y - q.w.y) / d * s; q.moving = true; return false; }

/* ---- every tick ---- */
function ftkTick() {
  if (tick % 30 === 9) ftkQueue(); foundryTick(); const T = S.ftk; if (!T) return; if (!T.path || T.path.length < 2 || !T.w || !FTK_BY[T.k]) { S.ftk = null; return; } T.t++; if (T.bark && --T.bark.f <= 0) T.bark = null; if (T.hitT > 0) T.hitT--;
  if (T.leg === 'wreck') { if (T.t > FTK.wreck && (T.t > FTK.wreck * 3 || !ftInView(T.w))) S.ftk = null; return; }
  if (T.job === 'raid') ftkRaidTick(T); else if (T.job === 'help') qrTruck(T); else if (T.job === 'hw') hwTruck(T); else ftkVisitTick(T); if (S.ftk === T && T.pull) ftkHaul(T); }
function ftkRaidTick(T) {
  const C = ftkCrew(); if (T.hp <= 0) { ftkWon(T, false); return; } if (tick % 20 === 11 && ftkLive()) ftkKeep(T);
  if (!C.length) { ftkWon(T, true); return; }   /* nobody left to drive it */
  if (T.leg === 'in') { if (!ftkStep(T, FTK.v, FTK.acc, true)) return; T.leg = 'stop'; T.t = 0; T.v = 0; if (T.k !== 'hollow') SFX('truck_stop', T.w); if (S.fdB) fdRam(T);   /* 20g-foundry-takes.js */
    C.sort((a, b) => (ftkJob(a) ? 1 : 0) - (ftkJob(b) ? 1 : 0)).forEach((z, i) => {   /* the fighters jump out first and draw the town's people; the Thieves run after them */ const p = ftkSide(T, i); z.ab = 0; z.w = { ...p }; z.home = { ...p }; z.mode = 'appear'; z.stateTicks = 8 + i * 26 + (RK(z).steal ? 90 : 0); z.path = null; }); return; }
  if (T.leg === 'stop') { if (tick % 20) return; if (T.k === 'toll') tollPlan(T);   /* 20e-toll-kings.js */ const out = C.filter((z) => !z.ab), cart = out.some((z) => z.hxC), thief = cart || out.some((z) => ftkJob(z) && !z.esc && !z.leader), rest = out.filter((z) => !z.leader && !z.esc), late = !(out.some((z) => z.leader) && !(T.k === 'toll' && T.t > TOLL.lead)) && (T.t > (T.qmax ? QR.stay : FTK.wait) + (cart || S.fdB ? 4500 : 0) || T.t > (T.end || 1e9)) || (T.rider && (T.rT = (T.rT || 0) + 20) > 1500) || (T.k === 'helix' && S.hx && S.hx.on && T.t > 6000 && !cart);   /* the one they came for is aboard: nobody stays to fight. Otherwise a leader stays to fight it out: the truck waits for him */
    if (thief) { T.end = 0; T.th = 1; } else T.end ||= T.t + FTK.last * (T.th ? 1 : 3);   /* it does not wait long for the ones still fighting */
    if ((T.th && !thief) || late) for (const z of late ? out : rest) if (z.mode !== 'rflee' && z.mode !== 'appear') { z.mode = 'rflee'; z.target = null; z.path = null; }   /* the haul is in, or there is nobody left to steal: everyone back to the truck. A raid that never had a Thief gets its time to fight */
    if (C.some((z) => z.ab) && (late || (!out.length && T.t > 120))) { T.leg = 'go'; T.t = 0; note('important', T.rider ? 'Their truck is leaving! Stop it' : fdHave() ? `Their truck is leaving with your ${fdNm(S.fdB)}!` : (T.guns || []).length ? 'Their truck is leaving with your guns!' : ftkFull(T) ? 'Their truck is leaving with your things' : 'Their truck is leaving', { icon: '🛻', at: () => (S.ftk ? S.ftk.w : T.w), live: ftkLive }); } return; }
  if (T.leg === 'go') { if (T.t > FTK.go) { for (const z of C) if (!z.ab) { z.ftk = 0; z.home = { x: T.tiles[0].x + .5, y: T.tiles[0].y + .5 }; z.path = null; } ftkOut(T); } return; }   /* whoever is not in by now runs for the road, with what he carries */   /* the engine takes a moment to start */
  if (ftkStep(T, FTK.out, FTK.outAcc, false)) ftkAway(T); }
function ftkVisitTick(T) {
  if (T.gift && ftkOff(T.gift)) { T.gift = null; if (T.leg === 'in') { ftkOut(T); return; } T.t = Math.max(T.t, FTK.stay); }
  if (T.leg === 'in') { if (!ftkStep(T, FTK.v, FTK.acc, true)) return; T.leg = 'stop'; T.t = 0; T.v = 0; ftkFolk(T); SFX(T.k === 'hollow' ? 'chime' : 'truck_stop', T.w); return; }
  if (T.leg === 'stop') { const L = T.ppl || []; if (T.t < FTK.stay) for (const q of L) ftkWalk(q, q.stand); if (T.gift && T.t > 70) { const d = T.gift, W = d.say || FTK_BY[T.k].say; T.gift = null; ftkSay(T, W[Math.floor(rnd() * W.length)]); ftkDrop(d); barkSomeone('greet', {}, { pri: 1, line: 'Thank you!' }, T.w); }
    if (T.t >= FTK.stay) { const back = L.map((q) => ftkWalk(q, q.in)); if (back.every(Boolean) || T.t > FTK.stay + 400) { T.ppl = null; ftkOut(T); } } return; }
  if (ftkStep(T, FTK.v, FTK.acc * .6, false)) S.ftk = null; }
function ftkLoad() {   /* after a load: the truck is where it was; if its people are all gone, the next tick gives the load back */
  const T = S.ftk; if (!T) return; if (!T.w || !T.path || !FTK_BY[T.k]) { S.ftk = null; return; } }

/* ---- on the screen: its health, its words, and one button over it ---- */
const ftkSh = () => !!(S.sh && S.sh.view);   /* looking at a squad elsewhere; back in the town view the truck is there as ever */
function ftkDraw() { const T = S.ftk; if (!T || ftkSh()) return; const p = project(T.w.x, T.w.y), y = p.y - CHAR_H * TWs() * 1.25; if (ftkLive() && (T.hp < T.max || ftkOn())) hpPill(T, p.x, y, { col: '#f6c445', w: 54 }); if (T.bark) drawBark(T, p, y - 6); }
let ftkBtn = null;
const ftkMore = (T) => { const n = ftkTeam(T).filter((q) => !ftkHelps(q)).length; return n < FTK.send && (!n || S.sv.some((q) => q.sentZ !== T && ftkFit(q))); };   /* up to four can go: the button is there while there is somebody to add */
let ftkRm = null, ftkRmN = 0;
function ftkRoom() {   /* what the button must keep clear of: the buttons along the bottom, and the column on the right */
  if (ftkRm && ftkRmN-- > 0) return ftkRm; ftkRmN = 5; const o = cv.getBoundingClientRect(), box = (id) => { const e = $(id), r = e && e.getBoundingClientRect(); return r && r.width > 4 && r.height > 4 ? r : null; }; let y = VH - 90;
  for (const id of ['lmenu', 'cmdPill', 'trkPill', 'expBar', 'srPill', 'hvHead', 'fdWait', 'skipDawn', 'shPanel', 'radioCard']) { const r = box(id); if (r && r.top - o.top > VH * .4) y = Math.min(y, r.top - o.top); } for (const e of ($('nBot') || {}).children || []) { const r = e.getBoundingClientRect(); if (r.height > 4 && r.top - o.top > VH * .4) y = Math.min(y, r.top - o.top); }
  const top = [box('alertBtn'), box('quest'), box('gauge'), ...[...($('nTop') || {}).children || []].map((e) => e.getBoundingClientRect())].filter((r) => r && r.height > 4 && r.top - o.top < VH * .4).map((r) => ({ x0: r.left - o.left, x1: r.right - o.left, y: r.bottom - o.top }));
  const b = box('bottom'); return ftkRm = { y, top, r: b && b.left - o.left > VW / 2 ? { x: b.left - o.left, y0: b.top - o.top, y1: b.bottom - o.top } : null }; }
function ftkFrame() {
  const show = ftkLive() && !ftkSh() && !S.cut && !titleOn && !modalOpen && !hubOpen && !sel && !CMD && !moving && !LES && !gtCtl() && !ctOn() && !menuPaused() && ftkMore(S.ftk), T = S.ftk; if (!show) { if (ftkBtn) { ftkBtn.remove(); ftkBtn = null; } return; }
  const p = project(T.w.x, T.w.y); if (p.x < 0 || p.x > VW || p.y < 90 || p.y > VH - 60) { if (ftkBtn) ftkBtn.style.display = 'none'; return; }
  const R = ftkRoom(), up = p.y - CHAR_H * TWs() * 1.25 - 52; let y = p.y + 16; if (y + 52 > R.y) y = Math.min(up, R.y - 52); y = Math.max(100, y); for (const q of R.top.sort((a, c) => a.y - c.y)) if (y < q.y + 6 && Math.max(76, Math.min(VW - 76, p.x)) + 74 > q.x0 && Math.max(76, Math.min(VW - 76, p.x)) - 74 < q.x1) y = q.y + 6; const side = R.r && y + 44 > R.r.y0 - 6 && y < R.r.y1 + 6, x = Math.max(76, Math.min((side ? R.r.x : VW) - 76, p.x));   /* under the truck; over it when it stands low on the screen */
  if (!ftkBtn) { ftkBtn = document.createElement('button'); ftkBtn.id = 'ftkStop'; ftkBtn.textContent = T.k === 'hollow' ? 'Stop the hearse' : 'Stop the truck'; ftkBtn.onclick = (e) => { e.stopPropagation(); ftkSend(); }; worldEl.appendChild(ftkBtn); }
  ftkBtn.style.display = ''; ftkBtn.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translateX(-50%)`; }
const ftkTap = (px, py) => { if (!ftkLive()) return false; const T = S.ftk, p = project(T.w.x, T.w.y); return Math.hypot(px - p.x, py - (p.y - CHAR_H * TWs() * .35)) < Math.max(30, .7 * TWs()); };
