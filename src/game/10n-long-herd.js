/* ---------------- 25 Dec: the Long Herd, a small playable test (Sik Fai, on the card "Should I build a small test of the new Long Herd for you to play?": "Build a small test") ----------------
   Hundreds of the dead walk past the town in one night. Before that, on the Long Herd as first drawn: "how do you keep quiet for the long herd? This doesn't seem like
   there is anything needed from the player". So the player acts all night, and there is no noise bar: rings on the ground and turning heads show it.
   Test towns only (Test > Jump to > The Long Herd, or a page with window.ZH_HERD, which opens it by itself). While it runs, the town's own clock work stands still
   (simTick hands over to lhTick) and nothing is saved.
     eve    19:00 to 21:00: tap what gives the town away; somebody walks over and deals with it. Anyone still outside comes in and is one more pair of hands.
     night  21:00 on: the herd walks along the highway. Something makes a sound: tap it and the nearest free person hushes it. Missed, a few of the dead leave the road
            for the fence. The bat is quiet; a gun drops three at once but more of them hear it. Each car by the road can sound its alarm once and pull them back.
     fight  too many at the fence: they come in, and the town's own night fight takes over with them in it. The rest of the herd walks on.
     dawn   what they dropped lies on the road. */
const LHC = { from: 19, pass: 21, lane: [3.15, 4.85], v: .0118, gap: 23, lastH: 26.6, fence: 7.5, in: 8.6, workT: 520, hushT: 75, fuse: 560, slow: .4, bang: 1000, turn: 9, strayV: .0125, runK: 1.75, alarmT: 520 };
let LH = null, lhArm = !!window.ZH_HERD;
const lhCtl = () => !!LH && LH.ph !== 'fight';   /* the test runs the clock */
const lhZs = () => (LH ? LH.z : []);
const lhDark = (b) => !!(LH && LH.ph !== 'fight' && LH.ph !== 'dawn' && LH.out.has(b));   /* the renderer: this building's lamp is out */
const lhQuiet = () => !!(LH && LH.ph === 'night');   /* the renderer: no flashlights while they pass */
const lhH = () => (S.hour < 18 ? S.hour + 24 : S.hour) + (tick % 1000) / 1000;
const lhB = (type, n = 0) => world.buildings.filter((b) => b.type === type)[n];
const lhAt = (b) => { const t = Wd.approachTile(b); return { x: t.x + .5, y: t.y + .5 }; };
const lhNews = (t, hot) => { LH.news = { t, hot: !!hot, at: performance.now() }; };
const lhFloat = (w, t, col = '#fff') => floats.push({ w: { ...w }, t, col, a: 80, big: true });
const lhName = (s) => s.name.split(' ')[0];

function lhStart() {
  if (!testTown() || S.sh || S.cut) return 'Only in a test town.';
  if (LH) lhPeopleBack(); awayFrom = 0; { const l = $('lkBox'); if (l) l.remove(); }   /* no "while you were away" screen over it */
  eventQueue.length = 0; { const m = $('eventModal'); if (m) { m.innerHTML = ''; m.className = ''; } } modalOpen = false; closePick(); closeP(); if (CMD) cmdEnd(true);
  S.z.length = 0; S.trader = null; S.dh = null; S.crisis = null; S.bags = []; selected = null; sel = null; speedSet(1);
  tick += 1000 - tick % 1000; S.hour = LHC.from;
  LH = { ph: 'card', card: 'start', z: [], out: new Set(), tasks: [], ev: [], cars: [], loot: [], keep: [], n: 0, hushed: 0, missed: 0, stray: 0, downed: 0, got: 0, news: null, seen: { drift: 0 }, spawnT: 0, evT: 0, evN: 0, driftT: 0, lateT: 0, shots: 0, pause: false };
  /* who is up: three pairs of hands and two people still outside; the rest are in bed */
  const able = S.sv.slice().sort((a, b) => (isFighter(b) - isFighter(a)) || a.id - b.id), hands = able.slice(0, 3), late = able.filter((s) => !hands.includes(s) && s.pet && s.pet.kind === 'dog').slice(0, 2);
  const dogs = able.filter((s) => !hands.includes(s) && !late.includes(s) && s.pet && s.pet.kind === 'dog').slice(0, 2);
  const spots = [[14.5, 14.5], [18.5, 16.5], [12.5, 20.5]], outs = [[27.5, 25.5], [24.5, 11.5]], kennel = lhB('kennel'), dogAt = [kennel ? lhAt(kennel) : { x: 18.5, y: 22.5 }, { x: 27.5, y: 21.5 }];
  for (const s of S.sv) {
    LH.keep.push({ s, wpn: (s.eq || (s.eq = {})).weapon });
    s.hp = s.max; s.para = 0; s.bleed = 0; s.hunger = s.thirst = 0; enterFree(s, 0); s.lhPet = null; s.lh = null; s.why = '';
    const h = hands.indexOf(s), o = late.indexOf(s), d = dogs.indexOf(s);
    if (h >= 0 || o >= 0) { const p = h >= 0 ? spots[h] : outs[o], t = Wd.nearestWalkable(world, Math.floor(p[0]), Math.floor(p[1])); s.w = { x: t.x + .5, y: t.y + .5 }; s.eq.weapon = 'bat'; s.lh = { hand: h >= 0, late: o >= 0, job: null }; }
    else { s.mode = 'away'; if (d >= 0) s.lhPet = dogAt[d]; }
  }
  LH.dogs = dogs;
  /* what gives the town away */
  const T = (k, w, label, done, o = {}) => LH.tasks.push({ k, w, label, done, ...o });
  const add = (k, b, label, done, noise) => { if (b) T(k, lhAt(b), label, done, { b: Array.isArray(b) ? b : [b], noise, light: !noise }); };
  add('kitchen', lhB('canteen'), 'Kitchen fire', 'Fire out'); add('camp', lhB('hq2'), 'Camp lamps', 'Lamps out'); add('medic', lhB('medic'), 'Medical lamp', 'Lamp out');
  add('trade', lhB('tradepost'), 'Trading post lamp', 'Lamp out'); add('gym', lhB('gym'), 'Gym lamp', 'Lamp out'); add('pump', lhB('water'), 'Water pump', 'Pump off', 'chug chug');
  add('still', lhB('scrapyard', 1) || lhB('scrapyard'), 'Loose metal', 'Tied down', 'clank'); add('tent', lhB('tent', 6), 'Tent lantern', 'Lantern out');
  late.forEach((s, i) => T('late' + i, s.w, 'Call ' + lhName(s) + ' in', lhName(s) + ' is in', { who: s }));
  /* the small lamps nobody has to see to */
  for (const b of world.buildings) if (!LH.tasks.some((t) => t.b && t.b.includes(b))) LH.out.add(b);
  for (const [x, y, r] of [[11.6, 5.95, .1], [27.4, 5.95, -.12]]) LH.cars.push({ w: { x, y }, r, used: false, t: 0 });
  document.documentElement.classList.add('lhOn'); lhDom(); floats.length = 0; centerOn(14.5, 15.5, Math.max(.62, Math.min(1, VW / 500))); return 'The Long Herd';
}
/* ---- people ---- */
const lhHands = () => S.sv.filter((s) => s.lh && s.lh.hand);
const lhFree = () => lhHands().filter((s) => !s.lh.job);
const lhNear = (w, L) => L.slice().sort((a, b) => dist(a.w, w) - dist(b.w, w))[0];
function lhGive(s, job) { s.lh.job = job; job.by = s; s.path = null; s.pathGoal = null; s.arrG = null; s.target = null; s.mode = 'walk'; s.purpose = 'lh'; job.t = 0; job.fail = 0; }
function lhDrop(s) { if (s.lh.job) s.lh.job.by = null; s.lh.job = null; enterFree(s, 0); }
function lhSend(job) {   /* the nearest free person; with nobody free it waits for the next one */
  if (job.by) return true; const s = lhNear(job.w, lhFree()); if (!s) { if (!LH.ev.concat(LH.tasks).includes(job)) return false; job.want = true; return false; }
  job.want = false; lhGive(s, job); return true;
}
function lhPerson(s) {
  const J = s.lh.job; if (s.recT > 0) s.recT--;
  if (s.lh.late && s.lh.called) { const at = { x: 15.5, y: 14.5 }, r = followPath(s, at, WALK * LHC.runK); s.mode = 'walk';
    if (r !== 'moving') { if (r === 'fail') { const t = Wd.nearestWalkable(world, 15, 14); s.w = { x: t.x + .5, y: t.y + .5 }; } s.lh.late = false; s.lh.hand = true; enterFree(s, 0); const t = LH.tasks.find((q) => q.who === s); if (t) t.ok = true; for (const e of LH.ev) if (e.task === t) e.end = true; lhFloat(s.w, '✓ ' + lhName(s) + ' can help', '#a9e8a0'); SFX('click'); }
    return; }
  if (!J) { s.moving = false; s.mode = 'free'; return; }
  const z = J.kind === 'hit' ? J.z : null;
  if (z && (!LH.z.includes(z) || z.st === 'lure' || z.st === 'join' || z.hp <= 0)) { const n = LH.z.filter((q) => (q.st === 'bang' || q.st === 'out') && Math.abs(q.gx - s.w.x) < 3.2 && !(q.by && q.by !== s)).sort((a, b) => Math.abs(a.gx - s.w.x) - Math.abs(b.gx - s.w.x))[0]; lhDrop(s); if (n) lhHit(n, s, J.gun && false); return; }   /* the next one along the fence, if it is close */
  const goal = z ? { x: z.gx, y: LHC.in + (J.gun ? 1 : 0) } : J.w, near = dist(s.w, goal) < (z ? .35 : .75);
  if (!near && !J.on) { s.mode = 'walk'; const r = followPath(s, goal, WALK * LHC.runK); if (r === 'fail' && ++J.fail > 2) { const t = Wd.nearestWalkable(world, Math.floor(goal.x), Math.floor(goal.y)); if (dist(s.w, tc(t.x, t.y)) < 2.2) J.on = true; else { lhDrop(s); return; } } if (r === 'arrived') J.on = true; return; }
  J.on = true; s.moving = false; J.t++;
  if (z) { if (z.st !== 'bang') { s.mode = 'wait'; J.t = 0; return; }   /* ready at the fence, waiting for it */
    s.target = z; const per = J.gun ? 44 : 40, k = J.t % per; s.mode = 'attack'; s.stateTicks = Math.max(1, 26 - k); if (k === 24) lhBlow(s, J, z); return; }
  s.mode = J.kind === 'task' ? 'hammer' : 'chat'; if (J.t >= (J.kind === 'task' ? LHC.workT : LHC.hushT)) lhDone(s, J);
}
function lhDone(s, J) {
  if (J.kind === 'task') { J.ok = true; for (const b of J.b || []) LH.out.add(b); for (const e of LH.ev) if (e.task === J) e.end = true; lhFloat(s.w, '✓ ' + J.done, '#a9e8a0'); SFX('click'); }
  else { J.end = true; LH.hushed++; lhFloat(J.w, J.task ? '✓ ' + J.task.done : 'Shh…', '#a9e8a0'); if (J.task) { J.task.ok = true; for (const b of J.task.b || []) LH.out.add(b); } SFX('click'); }
  lhDrop(s);
}
function lhHit(z, s, gun) { const p = s || lhNear({ x: z.gx, y: LHC.in }, lhFree()); if (!p) { lhNews('Everyone is busy. Wait for a free pair of hands.', true); return false; } if (!s && lhOff(z.gx, 8.6)) lhLook(z.gx, 10); z.by = p; p.eq.weapon = gun ? 'rifle' : 'bat'; if (gun) p.ammo = 5; lhGive(p, { kind: 'hit', z, gun: !!gun, w: { x: z.gx, y: LHC.in } }); return true; }
function lhBlow(s, J, z) {
  if (J.gun) { SFX('shot_rifle'); LH.shots++; const L = LH.z.filter((q) => (q.st === 'bang' || q.st === 'out') && Math.abs(q.gx - z.gx) < 2.6).sort((a, b) => Math.abs(a.gx - z.gx) - Math.abs(b.gx - z.gx)).slice(0, 3); for (const q of L) lhKill(q); lhFloat(s.w, 'BANG', '#ff8a78'); lhRing({ x: s.w.x, y: LHC.fence }, '#ff8a78', 9); lhCall({ x: s.w.x, y: 8 }, 4); lhNews('The road heard that shot.', true); lhDrop(s); s.eq.weapon = 'bat'; return; }
  s.swingN = (s.swingN || 0) + 1; SFX('hit'); z.hits = (z.hits || 0) + 1; z.hitT = 9; if (z.hits >= 2) lhKill(z);
}
function lhKill(z) { z.hp = 0; z.bid = null; LH.z = LH.z.filter((q) => q !== z); LH.downed++; }
/* ---- the dead ---- */
function lhSpawn() {
  const w = { x: .25, y: LHC.lane[0] + rnd() * (LHC.lane[1] - LHC.lane[0]) }, z = { type: 'walker', w, hp: 60, max: 60, mode: 'walk', moving: true, st: 'herd', lane: w.y, v: LHC.v * (.93 + rnd() * .14), phase: rnd() * 100, cool: 40, pw: 1, stateTicks: 0, lhZ: 1 }; LH.z.push(z); LH.n++;
}
function lhZed(z) {
  z.lhFace = null; z.mode = 'walk'; if (z.st !== 'bang' && z.lhUp > 0) z.lhUp = Math.max(0, z.lhUp - .05);
  if (z.st === 'herd') { const e = LH.ev.find((q) => !q.end && q.heard > LHC.fuse * .3 && Math.abs(q.w.x - z.w.x + 2) < 3.6);   /* close to a sound: it slows down and turns its head */
    const turn = e && z.phase < 100 * Math.min(.75, e.heard / LHC.fuse); if (turn) { z.moving = false; z.lhFace = e.w; z.look = tick; return; }
    z.moving = true; z.w.x += z.v; z.w.y += (z.lane - z.w.y) * .02; return; }
  if (z.st === 'join') { z.moving = true; const d = z.lane - z.w.y; z.w.y += Math.sign(d) * Math.min(Math.abs(d), LHC.strayV); z.w.x += z.v * .6; if (Math.abs(d) < .1) z.st = 'herd'; return; }
  if (z.st === 'lure') { const c = z.car, a = z.phase * .063, g = { x: c.w.x + Math.cos(a) * 1.5, y: c.w.y + Math.sin(a) * 1.05 - .1 }, d = dist(z.w, g); z.moving = d > .1; if (z.moving) { z.w.x += (g.x - z.w.x) / d * LHC.strayV * 1.5; z.w.y += (g.y - z.w.y) / d * LHC.strayV * 1.5; } else z.lhFace = c.w; if (tick > c.t) { z.st = 'join'; z.by = null; } return; }
  if (z.st === 'out') { const g = { x: z.gx, y: LHC.fence }, d = dist(z.w, g); z.moving = true; if (d < .05) { z.st = 'bang'; z.t = 0; return; } const k = Math.min(1, LHC.strayV / d); z.w.x += (g.x - z.w.x) * k; z.w.y += (g.y - z.w.y) * k; return; }
  z.t++; z.lhUp = Math.min(1, z.t / 45) - .07 * Math.abs(Math.sin(z.t * .09)) * Math.min(1, z.t / 45); z.moving = false; z.mode = 'zbash'; z.faceB = { x: z.gx, y: 8.6 };   /* at the fence */
  if (z.t % 90 === 40) SFX('hit');
  if (z.t % LHC.bang === LHC.bang - 1) { lhRing({ x: z.gx, y: 8 }, '#ffb27a', 5); lhCall({ x: z.gx, y: 8 }, 1); if (!LH.seen.bang) { LH.seen.bang = 1; lhNews('Their banging brings more. Stop them at the fence.', true); } }
}
function lhCall(w, n) {   /* the nearest n on the road leave it for the fence */
  const L = LH.z.filter((z) => z.st === 'herd' && z.w.x > 1).sort((a, b) => Math.abs(a.w.x - w.x) - Math.abs(b.w.x - w.x)).slice(0, n); let i = 0;
  for (const z of L) { let gx = Math.max(9, Math.min(24.5, w.x + (i++ - (L.length - 1) / 2) * .75)); if (gx > 18.3 && gx < 20.7) gx = gx < 19.5 ? 18.2 : 20.8; z.st = 'out'; z.gx = gx; z.hits = 0; z.by = null; LH.stray++; }
  if (L.length) { const x = L.reduce((a, z) => a + z.gx, 0) / L.length; if (lhOff(x, 8.6)) lhLook(x, 10); }   /* they are always seen at the fence */
  return L.length;
}
function lhLook(x, y) { const f = { x: cam.x, y: cam.y }; centerOn(x, y, cam.z); LH.pan = { f, g: { x: cam.x, y: cam.y }, t: performance.now(), at: f }; cam.x = f.x; cam.y = f.y; }   /* the view slides there; a finger on the map stops it */
function lhPan() { const P = LH.pan; if (!P) return; if (Math.abs(cam.x - P.at.x) + Math.abs(cam.y - P.at.y) > .01) { LH.pan = null; return; }
  const k = Math.min(1, (performance.now() - P.t) / 700), q = k * k * (3 - 2 * k); cam.x = P.f.x + (P.g.x - P.f.x) * q; cam.y = P.f.y + (P.g.y - P.f.y) * q; P.at = { x: cam.x, y: cam.y }; if (k >= 1) LH.pan = null; }
const lhOff = (x, y) => { const p = project(x, y); return p.x < 50 || p.x > VW - 50 || p.y < 130 || p.y > VH - 90; };
function lhRing(w, col, r) { (LH.rings ||= []).push({ w: { ...w }, col, r, t: performance.now() }); }
/* ---- sounds ---- */
function lhSound() {   /* the next thing that gives the town away: first what was left on, then the people and the dogs */
  const busy = new Set(LH.ev.map((e) => e.key)), left = LH.tasks.filter((t) => !t.ok && !t.by && !busy.has(t.k)), tents = world.buildings.filter((b) => b.type === 'tent' && !b.burnt), med = lhB('medic'), can = lhB('canteen');
  const pool = [...LH.dogs.map((s, i) => ({ key: 'dog' + i, w: s.lhPet, say: 'Woof! Woof!', verb: 'Hush ' + s.pet.name, sfx: 'dog', news: s.pet.name + ' is barking. Tap the dog.' })),
    ...tents.slice(0, 5).map((b, i) => [{ say: 'Waaah!', verb: 'Calm the baby', news: 'The baby is crying.' }, { say: 'No! Get off me!', verb: 'Wake them', news: 'Somebody is having a nightmare.' }, { say: 'Hrrrnk', verb: 'Turn them over', news: 'That snoring carries.' }, { say: 'Ah-CHOO', verb: 'Bring a blanket', news: 'Somebody has a cold. Of all nights.' }, { say: 'Are we dead?', verb: 'Whisper back', news: 'The kids are awake.' }].map((q) => ({ ...q, key: 'tent' + i, w: lhAt(b) }))[i]),
    ...(med ? [{ key: 'med', w: lhAt(med), say: 'cough cough', verb: 'Give water', news: 'Coughing in Medical.' }] : []), ...(can ? [{ key: 'can', w: lhAt(can), say: 'CLANG', verb: 'Hold the pans', sfx: 'hammer', news: 'A pan fell in the kitchen.' }] : [])].filter((q) => !busy.has(q.key) && LH.lastKey !== q.key);
  const useLeft = left.length && (LH.evN % 2 === 1 || !pool.length); let e;
  if (useLeft) { const t = left[Math.floor(rnd() * left.length)]; e = { key: t.k, task: t, w: t.who ? t.who.w : t.w, say: t.who ? 'Hello? Where is everyone?' : t.noise || '', light: !!t.light, verb: t.who ? t.label : t.light ? 'Put it out' : 'Stop it', news: t.who ? `${lhName(t.who)} is still outside.` : t.light ? `${t.label}: they can see it from the road.` : `${t.label}: they can hear it from the road.` }; }
  else { if (!pool.length) return; e = LH.evN === 0 ? pool[0] : pool[Math.floor(rnd() * pool.length)]; }
  LH.lastKey = e.key; LH.evN++; LH.ev.push({ kind: 'ev', heard: 0, by: null, born: tick, ...e }); if (e.sfx) SFX(e.sfx); lhNews(e.news);
}
function lhEvTick(e) {
  if (e.end) return; e.heard += e.by || (e.task && e.task.who && e.task.who.lh.called) ? LHC.slow : 1; if (e.want && !e.by) lhSend(e); if (e.sfx && (tick - e.born) % 110 === 60 && !(e.by && e.by.lh.job.on)) SFX(e.sfx);
  if (e.heard < LHC.fuse) return; e.end = true; if (e.by) lhDrop(e.by); LH.missed++; const n = lhCall(e.w, 2 + (LH.missed % 2) + (LH.missed > 4 ? 1 : 0)); lhFloat(e.w, 'They heard', '#ff8a78');
  if (n) lhNews(LH.seen.stray ? `${n} more leave the road.` : `${n} leave the road. A bat is quiet. A gun is not.`, true); LH.seen.stray = 1; SFX('alarm');
}
function lhAlarm(c) {
  const L = LH.z.filter((z) => z.st === 'bang' || z.st === 'out'); if (c.used || !L.length) return; c.used = true; c.t = tick + LHC.alarmT; for (const z of L) { z.st = 'lure'; z.car = c; z.by = null; }
  SFX('caralarm'); lhFloat(c.w, 'WEE-OO WEE-OO', '#ff8a78'); lhNews(`${L.length} go back for the car.`); LH.alarms = (LH.alarms || 0) + 1;
}
/* ---- the clock ---- */
function lhTick() {
  for (const o of S.sv) pvMark(o); for (const o of LH.z) pvMark(o); tick++;
  if (LH.ph === 'card' || LH.ph === 'end') { for (const s of S.sv) if (s.lh) s.moving = false; tick--; return; }
  if (tick % 1000 === 0) { S.hour = (S.hour + 1) % 24; if (S.hour === 20) SFX('night'); else if (S.hour === 6) SFX('dawn'); }
  if (tick % 60 === 30 && window.SND) { SND.music(isNight(), S.day); SND.danger(false, false); }
  for (const s of S.sv) if (s.lh) lhPerson(s);
  if (LH.ph === 'eve') { for (const t of LH.tasks) if (t.want && !t.by && !t.ok) lhSend(t); if (S.hour >= LHC.pass) lhNight(); return; }
  const h = lhH();
  if (LH.ph === 'night') {
    if (h < LHC.lastH && tick % LHC.gap === 0) lhSpawn();
    for (const z of LH.z) lhZed(z); LH.z = LH.z.filter((z) => z.w.x < COLS - .25 || (z.escaped = true, false));
    for (const e of LH.ev) lhEvTick(e); LH.ev = LH.ev.filter((e) => !e.end);
    const over = LH.z.length && LH.z.every((z) => z.w.x > 27) && h > LHC.lastH; if (!over && LH.z.some((z) => z.w.x > 9) && --LH.evT <= 0 && LH.ev.length < 4) { lhSound(); LH.evT = Math.max(230, 440 - LH.evN * 12 - LH.tasks.filter((t) => !t.ok).length * 15); }
    if (!over && h > 21.9 && --LH.driftT <= 0) { LH.driftT = 1150; const x = 12 + rnd() * 13, n = lhCall({ x, y: 8 }, 1 + (h > 24 ? 1 : 0)); if (n) lhNews(LH.seen.drift++ ? 'Another one wanders over.' : 'One wanders off by itself. Meet it at the fence.', true); }   /* even a quiet town has the fence to watch */
    if (h > LHC.lastH && !LH.z.some((z) => z.st === 'herd')) { if (++LH.lateT > 900) for (const z of LH.z) if (z.st === 'bang' || z.st === 'out') { if (z.by && z.by.lh && z.by.lh.job) lhDrop(z.by); z.by = null; z.st = 'join'; } }   /* the last ones give up and follow: the night always ends */
    const at = LH.z.filter((z) => z.st === 'bang').length; if (at >= 4 && !LH.seen.car && LH.cars.some((c) => !c.used)) { LH.seen.car = 1; lhNews('Too many at the fence. Tap a car by the road.', true); }
    if (at >= LHC.turn) { lhTurn(); return; }
    if (h > LHC.lastH && !LH.z.length) lhDawn();
    return;
  }
  if (LH.ph === 'dawn' && (LH.loot.every((l) => l.got) || tick > LH.dawnT)) { LH.ph = 'end'; LH.card = 'won'; SFX('reward'); }
}
function lhNight() { LH.ph = 'night'; LH.evT = 60; for (const t of LH.tasks) { if (t.by && !t.by.lh.job.on) lhDrop(t.by); t.want = false; }   /* what is half done gets finished */
  const n = LH.tasks.filter((t) => !t.ok).length; lhNews(n ? `Here they come. ${n} thing${n > 1 ? 's' : ''} still give${n > 1 ? '' : 's'} you away.` : 'Here they come. Not a light on.'); centerOn(15.5, 12.5, cam.z); }
function lhDawn() { LH.ph = 'dawn'; LH.ev = []; S.hour = 6; tick += 1000 - tick % 1000; SFX('dawn'); centerOn(19, 5.5, cam.z); LH.dawnT = tick + 1500; for (const s of lhHands()) if (s.lh.job) lhDrop(s);
  const R = [['🧵', 'cloth', 2], ['⚙️', 'mat', 8], ['💊', 'meds', 1], ['🥫', 'tins', 3], ['🔋', 'fuel', 2], ['⚙️', 'mat', 8], ['🧵', 'cloth', 2]]; R.forEach(([ic, k, n], i) => LH.loot.push({ ic, k, n, w: { x: 14 + i * 1.6, y: 3.4 + (i * 7 % 5) * .3 }, got: false })); lhNews('They are gone. Tap what they dropped.'); }
/* ---- it went wrong: they come in, and the town's own night takes over ---- */
function lhPeopleBack() {
  for (const k of LH.keep) { const s = k.s; s.eq.weapon = k.wpn; delete s.lh; delete s.lhPet; if (s.mode === 'away') { const t = Wd.nearestWalkable(world, 13 + (s.id * 3) % 7, 14 + (s.id * 5) % 8); s.w = { x: t.x + .5, y: t.y + .5 }; } enterFree(s, 0); }
}
function lhTurn() {
  const near = LH.z.filter((z) => z.st === 'bang' || z.st === 'out' || z.st === 'lure'), more = LH.z.filter((z) => z.st === 'herd').sort((a, b) => Math.abs(a.w.x - 19) - Math.abs(b.w.x - 19)).slice(0, Math.max(0, 22 - near.length)), L = near.concat(more);
  LH.z = LH.z.filter((z) => !L.includes(z)); for (const z of L) { const at = z.w.y > 5 ? z.w : { x: z.w.x, y: 5.2 }; Object.assign(z, { mode: 'idle', siege: true, target: null, path: null, dest: null, goal: null, goalT: 0, wallT: null, blocked: 0, w: { ...at }, by: null, lhFace: null, hp: Math.round(zombieTypes.walker.hp * danger()), st: null }); z.max = z.hp; z.pw = 1; delete z.lhZ; delete z.lhUp; delete z.faceB; S.z.push(z); }
  lhPeopleBack(); LH.in = L; LH.ph = 'fight'; LH.ev = []; S.calmUntil = S.day + 2; S.bossOn = null; document.documentElement.classList.remove('lhOn'); SFX('alarm'); ui(); note('critical', `🧟 They heard you · ${L.length} are coming in`, { key: 'lherd' });
}
function lhFight() {   /* beside the town's own tick */
  for (const o of LH.z) pvMark(o); for (const z of LH.z) { if (z.st !== 'herd') z.st = 'join'; lhZed(z); } LH.z = LH.z.filter((z) => z.w.x < COLS - .25 || (z.escaped = true, false));
  const left = LH.in.filter((z) => S.z.includes(z) && z.hp > 0).length; if (tick % 60 === 0 && (!left || (S.hour >= 10 && S.hour < 18))) { LH.ph = 'end'; LH.card = 'lost'; LH.news = { t: left ? 'Morning, and they are still here.' : 'The town is quiet again.', hot: false, at: 0 }; LH.beat = LH.in.length; LH.left = left; for (const s of S.sv) s.lh = null; document.documentElement.classList.add('lhOn'); lhDom(); }
}
function lhLeave() { if (!LH) return; if (LH.card !== 'lost') lhPeopleBack(); LH = null; S.calmUntil = S.day + 1; S.hour = 7; const o = $('lh'); if (o) o.remove(); document.documentElement.classList.remove('lhOn'); ui(); }
/* ---- what the player sees and taps ---- */
function lhDom() {
  if (!$('lhCss')) { const c = document.createElement('style'); c.id = 'lhCss'; c.textContent = `html.lhOn body *:not(canvas):not(:has(canvas)):not(#lh):not(#lh *):not(#worldLoad):not(#worldLoad *):not(#crash):not(#crash *){visibility:hidden!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
    #lh{position:fixed;inset:0;z-index:70;pointer-events:none;font:700 15px Manrope,Nunito,sans-serif;color:#fff;overflow:hidden}#lh button{font:inherit;color:inherit;border:0;pointer-events:auto;touch-action:manipulation}
    #lh .top{position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top) + 10px);display:flex;gap:8px;align-items:stretch}#lh .news{flex:1;min-height:48px;display:flex;align-items:center;gap:10px;background:#161a21e8;border:1px solid #ffffff2b;border-radius:17px;padding:8px 14px;line-height:1.25}#lh .news b{font-variant-numeric:tabular-nums;color:#ffd66b}#lh .news.hot{border-color:#ff8a78}
    #lh .rb{width:48px;min-height:48px;border-radius:17px;background:#161a21e8;border:1px solid #ffffff2b;font-size:17px}
    #lh .p{position:absolute;left:0;top:0;display:flex;gap:6px;will-change:transform}#lh .p button{min-height:44px;min-width:44px;padding:0 13px;border-radius:15px;background:#161a21ea;border:1.5px solid #ffffff59;white-space:nowrap;box-shadow:0 3px 10px #0006}
    #lh .p button.t{border-color:#ffd66b;color:#ffe39a}#lh .p button.go{background:#c6ff4d;color:#1c2410;border-color:#c6ff4d}#lh .p button.wait{background:#161a21c0;border-color:#8be28f;color:#a9e8a0}#lh .p button.q{border-color:#7f8896;color:#c5cbd6}#lh .p button.red{border-color:#ff8a78;color:#ffc2b8}
    #lh .card{position:absolute;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom) + 20px);margin:auto;max-width:430px;background:#161a21f2;border:1px solid #ffffff33;border-radius:26px;padding:20px;pointer-events:auto;font-weight:600;line-height:1.4}#lh .card h2{margin:0 0 6px;font-size:25px;font-weight:800;line-height:1.15}#lh .card p{margin:0 0 12px;color:#dbe0e8}#lh .card .r{display:flex;gap:10px}#lh .card .r button{flex:1;min-height:52px;border-radius:17px;background:#ffffff24;font-weight:800}#lh .card .r .go{background:#c6ff4d;color:#1c2410}`; document.head.appendChild(c); }
  let o = $('lh'); if (o) o.remove(); o = document.createElement('div'); o.id = 'lh'; o.innerHTML = '<div class="top"><div class="news"><b></b><span></span></div><button class="rb" id="lhPause" aria-label="Pause">⏸</button></div><div class="pins"></div>'; document.body.appendChild(o);
  $('lhPause').onclick = () => { LH.pause = !LH.pause; $('lhPause').textContent = LH.pause ? '▶' : '⏸'; $('lhPause').setAttribute('aria-label', LH.pause ? 'Go on' : 'Pause'); }; lhDom.pins = new Map(); lhDom.card = null;
}
const LH_CARDS = {
  start: () => ({ h: 'The Long Herd', p: 'Hundreds of the dead walk past tonight at 21:00. They hunt by sound and light.<br><br>Tap what gives the town away. Somebody will go and see to it. There isn’t time for everything.', b: [['Start', () => { LH.ph = 'eve'; LH.card = null; lhNews('They pass at 21:00. Tap what gives you away.'); }, 1]] }),
  won: () => ({ h: 'They walked on', p: `About ${LH.n} went past. You hushed ${LH.hushed} sound${LH.hushed === 1 ? '' : 's'}. ${LH.stray ? `${LH.stray} left the road, and you stopped ${LH.downed} at the fence.` : 'Not one left the road.'}`, b: [['Leave', lhLeave], ['Play again', lhStart, 1]] }),
  lost: () => ({ h: 'They heard you', p: `${LH.beat} came in and the town ${LH.left ? 'is still fighting ' + LH.left + ' of them' : 'fought them off'}. The rest walked on.`, b: [['Leave', lhLeave], ['Play again', lhStart, 1]] }) };
function lhPins() {   /* what can be tapped now: { key, w, up, btn: [[words, class, what it does]] } */
  const P = [];
  if (LH.ph === 'eve') for (const t of LH.tasks) { if (t.ok) continue; const w = t.who ? t.who.w : t.w, go = t.who ? t.who.lh.called : t.by; P.push({ key: 't' + t.k, w, up: 26, btn: [[go ? (t.who ? 'Coming in' : `${lhName(t.by)} is on it`) : t.want ? 'Next' : t.label, go || t.want ? 'wait' : 't', () => lhTapTask(t)]] }); }
  if (LH.ph === 'night') {
    for (const e of LH.ev) { const go = e.by || (e.task && e.task.who && e.task.who.lh.called); P.push({ key: 'e' + e.key, w: e.w, up: -34, btn: [[go ? (e.by ? lhName(e.by) + ' is going' : 'Coming in') : e.want ? 'Waiting for someone' : e.verb, go || e.want ? 'wait' : 'go', () => lhTapEv(e)]] }); }
    const L = LH.z.filter((z) => z.st === 'bang' || z.st === 'out').sort((a, b) => a.gx - b.gx), G = []; for (const z of L) { const g = G[G.length - 1]; if (g && z.gx - g[g.length - 1].gx < 1.7) g.push(z); else G.push([z]); }
    G.forEach((g, i) => { const m = g[Math.floor(g.length / 2)], by = g.find((z) => z.by); P.push({ key: 'z' + i, w: { x: m.gx, y: 8.6 }, up: -46, btn: by ? [[`${lhName(by.by)}: ${by.by.lh && by.by.lh.job && by.by.lh.job.gun ? 'gun' : 'bat'}`, 'wait', () => {}]] : [[`Bat${g.length > 1 ? ' · ' + g.length : ''}`, 'go', () => lhHit(m, null, false)], ['Gun', 'red', () => lhHit(m, null, true)]] }); });
    if (L.length > 1) LH.cars.forEach((c, i) => { if (!c.used) P.push({ key: 'c' + i, w: c.w, up: 34, btn: [['Car alarm', 'red', () => lhAlarm(c)]] }); });
  }
  if (LH.ph === 'dawn') LH.loot.forEach((l, i) => { if (!l.got) P.push({ key: 'l' + i, w: l.w, up: 0, btn: [[l.ic + ' ' + l.n, 't', () => { l.got = true; S[l.k] = (S[l.k] || 0) + l.n; SFX('coin'); lhFloat(l.w, '+' + l.n, '#a9e8a0'); }]] }); });
  return P;
}
function lhTapTask(t) { if (t.ok || t.by) return; if (t.who) { t.who.lh.called = true; t.who.path = null; t.who.pathGoal = null; return; } t.kind = 'task'; if (t.want) { t.want = false; return; } if (!lhSend(t)) lhNews('Everyone is busy. It is next in line.'); }
function lhTapEv(e) { if (e.end || e.by) return; if (e.task && e.task.who) { lhTapTask(e.task); return; } if (!lhSend(e)) lhNews('Everyone is busy. The next free person goes.', true); }
function lhDraw() {   /* the test's own picture over the 3D town: no signs, bars or numbers of the ordinary day */
  const now = performance.now(); for (const f of floats) { if (!f.a0) { f.a0 = f.a; f.dx = 1; f.t0 = now; } f.a = f.a0 - (now - f.t0) * .06; }   /* by the clock: a slow phone must not keep them up longer */
  for (let i = floats.length - 1; i >= 0; i--) if (floats[i].a <= 0) floats.splice(i, 1); for (const f of floats) floatCozy(f, project(f.w.x, f.w.y));
  lhFrame();
}
function lhFrame() {   /* every drawn frame, on top of the town */
  if (!LH) { if (lhArm && testTown() && townIn && worldOK) { lhArm = false; lhStart(); } return; }
  lhPan(); const now = performance.now(), tw = BASE_TW / 2 * cam.z, th = BASE_TH / 2 * cam.z, oval = (w, r, col, a, lw) => { const p = project(w.x, w.y); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * tw * 1.4, r * th * 1.4, 0, 0, 7); ctx.stroke(); };
  ctx.save();
  if (LH.ph === 'night') { for (const e of LH.ev) { const k = Math.min(1, e.heard / LHC.fuse), col = k > .66 ? '#ff8a78' : e.light ? '#ffd66b' : '#ffffff', n = e.by && e.by.lh.job.on ? 1 : 3; for (let i = 0; i < n; i++) { const q = ((now / 1500 + i / n) % 1); oval(e.w, .3 + q * (1.6 + k * 4.4), col, (1 - q) * .85, 3); } }
    ctx.textAlign = 'center'; ctx.font = '800 17px Manrope, sans-serif'; for (const z of LH.z) if (z.look === tick || z.st === 'out' || z.st === 'bang') { const p = project(z.w.x, z.w.y); ctx.globalAlpha = 1; ctx.fillStyle = z.st !== 'herd' ? '#ff8a78' : '#ffd66b'; ctx.strokeStyle = '#000a'; ctx.lineWidth = 3; ctx.strokeText('!', p.x, p.y - CHAR_H * TWs() * (1.05 + (z.lhUp || 0) * .5)); ctx.fillText('!', p.x, p.y - CHAR_H * TWs() * (1.05 + (z.lhUp || 0) * .5)); }
    ctx.font = '800 15px Manrope, sans-serif'; for (const e of LH.ev) if (e.say && !(e.by && e.by.lh.job.on)) { const p = project(e.w.x, e.w.y), y = p.y - 44 * Math.max(.8, cam.z), w = ctx.measureText(e.say).width / 2 + 10; if (p.x + w > 0 && p.x - w < VW) p.x = Math.max(w + 6, Math.min(VW - w - 6, p.x)); ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(p.x - w, y - 14, w * 2, 28, 13); ctx.fill(); ctx.fillStyle = '#20242b'; ctx.fillText(e.say, p.x, y + 5); } }
  if (lhCtl()) for (const c of LH.cars) if (c.t > tick) for (let i = 0; i < 3; i++) { const q = (now / 900 + i / 3) % 1; oval(c.w, .8 + q * 4, '#ff8a78', 1 - q, 3.5); }
  LH.rings = (LH.rings || []).filter((r) => now - r.t < 1100); for (const r of LH.rings) { const q = (now - r.t) / 1100; oval(r.w, .4 + q * r.r, r.col, 1 - q, 4); }
  ctx.restore(); ctx.globalAlpha = 1; if (LH.ph === 'fight') { const o = $('lh'); if (o) o.remove(); return; }
  const o = $('lh'); if (!o) return; const top = o.firstChild, nw = LH.news, hh = Math.floor(lhH()) % 24, mm = Math.floor((tick % 1000) / 1000 * 6) * 10, clk = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  { const n = top.firstChild, t = nw ? nw.t : ''; if (n.firstChild.textContent !== clk) n.firstChild.textContent = clk; if (n.lastChild.textContent !== t) n.lastChild.textContent = t; n.classList.toggle('hot', !!(nw && nw.hot)); }
  const pins = o.children[1], r = cv.getBoundingClientRect(), seen = new Set(), W = r.width, H = r.height, B = [];
  if (!LH.card) for (const p of lhPins()) { seen.add(p.key); let el = lhDom.pins.get(p.key); const sig = p.btn.map((b) => b[0] + '|' + b[1]).join(); if (!el) { el = document.createElement('div'); el.className = 'p'; pins.appendChild(el); lhDom.pins.set(p.key, el); }
    el.acts = p.btn; if (el.sig !== sig) { el.sig = sig; el.innerHTML = p.btn.map((b, i) => `<button class="${b[1]}" data-i="${i}"></button>`).join(''); [...el.children].forEach((b, i) => { b.textContent = p.btn[i][0]; b.onclick = () => { if (!LH || LH.pause) return; const a = el.acts[i]; if (a) { SFX('click'); a[2](); } }; }); el.ww = el.offsetWidth; el.hh = el.offsetHeight; }
    const q = project(p.w.x, p.w.y); let x = Math.max(8, Math.min(W - el.ww - 8, q.x - el.ww / 2)), y = Math.max(72, Math.min(H - el.hh - 16, q.y - el.hh / 2 - (p.up || 0) * Math.max(.8, cam.z)));
    for (let k = 0; k < 6; k++) { const c = B.find((b) => x < b.x + b.w + 5 && b.x < x + el.ww + 5 && y < b.y + b.h + 5 && b.y < y + el.hh + 5); if (!c) break; y = c.y + c.h + 6; } B.push({ x, y, w: el.ww, h: el.hh });   /* never one on top of another */
    el.style.transform = `translate(${Math.round(r.left + x)}px,${Math.round(r.top + y)}px)`; }
  for (const [k, el] of lhDom.pins) if (!seen.has(k)) { el.remove(); lhDom.pins.delete(k); }
  if (lhDom.card !== LH.card) { lhDom.card = LH.card; const c0 = o.querySelector('.card'); if (c0) c0.remove(); if (LH.card) { const C = LH_CARDS[LH.card](), c = document.createElement('div'); c.className = 'card'; c.innerHTML = `<h2>${C.h}</h2><p>${C.p}</p><div class="r">${C.b.map((b, i) => `<button class="${b[2] ? 'go' : ''}" data-i="${i}">${b[0]}</button>`).join('')}</div>`; o.appendChild(c); c.querySelectorAll('button').forEach((b) => { b.onclick = () => { SFX('click'); C.b[+b.dataset.i][1](); }; }); } }
}
