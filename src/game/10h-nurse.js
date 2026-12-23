/* ---------------- 3D.548 the Nurse (02-DECISIONS, Zombies; moves in 14-ZOMBIE-MOVES, previews approved 7 Dec) ----------------
   The third of the eleven new kinds. Staff of Sunnyside's clinic, still doing her rounds: while she is up, a zombie that falls near her stays lying
   (fallen, up to NURSE.keep ticks) instead of sinking away, and she walks over, kneels, pumps its chest and pulls it back onto its feet (clip
   nurse_raise, 5 s; the body plays the second half of its own knockdown clip). It gets up with half its health and goes on; a body is raised at most
   NURSE.max times. Then she waits NURSE.cool before the next. Weak and slow, so she ends up at the back of the crowd; her own attack is a weak
   scratch (nurse_scratch). Beat her by killing her first: a raise she has not finished leaves the body down. From threat day 24 (level 12).
   Extra move: she takes her own pulse, waits, shakes her head and shrugs (nurse_pulse). */
const NURSE = { look: 5, keep: 900, raise: 300, up: 186, cool: 360, stop: .3, lie: .23, pulse: 192, max: 2, hp: .5 };   /* ticks at 60 a second, in time with the clips; up = ticks left when the body starts to rise */
const fallen = [];   /* bodies a Nurse can get back up: { z, w, t (ticks left lying), by (the Nurse raising it) }; not saved, like the corpses */
const NURSE_SKIP = new Set(['nurse', 'rotbomb', 'raider', 'crawler', 'dog', 'stag', 'boss', 'alpha', 'splitter']);
const nurseUp = (w, r) => S.z.some((q) => q.type === 'nurse' && q.hp > 0 && !q.zoo && !q.escaped && dist(q.w, w) < r);
function nurseFall(z) {   /* each zombie that has just died: kept lying if a Nurse is about */
  if (z.zoo || z.human || z.boss || z.escaped || z.burst || z.fuseT > 0 || NURSE_SKIP.has(z.type) || (z.raised || 0) >= NURSE.max || fallen.some((f) => f.z === z) || !nurseUp(z.w, NURSE.look * 2)) return;
  fallen.push({ z, w: { ...z.w }, t: NURSE.keep, by: null });
}
function nurseTick() {   /* every tick, after the zombies: bodies left lying too long, or with no Nurse about, are let go */
  for (let i = fallen.length - 1; i >= 0; i--) { const f = fallen[i];
    if (f.by && (f.by.hp <= 0 || f.by.mode !== 'zraise' || f.by.raiseF !== f)) f.by = null;   /* she was put down, or pulled away: it stays down */
    if (f.by) continue;
    if (--f.t <= 0 || (tick % 30 === 0 && !nurseUp(f.w, NURSE.look * 2))) fallen.splice(i, 1);
  }
}
function nurseSeek(z) {   /* the nearest body nobody is raising, within her look */
  let best = null, bd = NURSE.look; for (const f of fallen) if (!f.by && f.t > NURSE.raise) { const dd = dist(f.w, z.w); if (dd < bd) { bd = dd; best = f; } }
  return best;
}
function nurseStep(z, d) {   /* from zai0, for a Nurse: true when this tick is hers */
  if (z.type !== 'nurse') return false;
  if (z.mode === 'zraise') { z.moving = false; const f = z.raiseF;
    if (!f || !fallen.includes(f)) { z.raiseF = null; z.mode = 'idle'; z.stateTicks = 30; z.faceB = null; return true; }
    if (z.stateTicks <= 0) {   /* back on its feet */
      fallen.splice(fallen.indexOf(f), 1); const q = f.z; q.hp = Math.max(1, Math.round((q.max || zombieTypes[q.type].hp) * NURSE.hp)); q.raised = (q.raised || 0) + 1;
      q.w = { ...f.w }; q.mode = q.siege ? 'zmarch' : 'idle'; q.stateTicks = 30; q.target = null; q.path = null; q.wallT = null; q.bldT = null; q.moving = false; q.hitT = 0; q.goalT = 0; q.escaped = false; q.burnT = 0; q.fuseT = undefined; q.nurseUp = tick;
      bodyUp(q); S.z.push(q); S.raised = (S.raised || 0) + 1; floats.push({ w: { ...q.w }, t: '✚ Back up!', col: '#9fe8d0', a: 70 });
      z.raiseF = null; z.faceB = null; z.nurseCd = tick + NURSE.cool; z.mode = z.siege ? 'zmarch' : 'idle'; z.stateTicks = 20; }
    return true; }
  if (z.mode === 'znurse') { const f = z.raiseF;
    if (!f || !fallen.includes(f) || f.by) { z.raiseF = null; z.mode = z.siege ? 'zmarch' : 'idle'; z.stateTicks = 20; return true; }
    const near = S.sv.find((s) => s.hp > 0 && s.w && !['down', 'hospital'].includes(s.mode) && !insideBuilding(s) && !boxHid(s) && dist(s.w, z.w) < ZREACH);
    if (near) { z.raiseF = null; z.target = near; z.mode = 'zchase'; z.path = null; return true; }   /* someone right on her: she scratches */
    const dx = f.w.x - z.w.x, dy = f.w.y - z.w.y, d0 = Math.hypot(dx, dy) || 1; let l = d0;
    if (!z.nuProg || tick - z.nuProg.t >= 60) { const stuck = z.nuProg && z.nuProg.f === f && z.nuProg.l - l < .05; z.nuProg = { f, l, t: tick };   /* no closer for a second: a fence or a wall between them */
      if (stuck && l >= 1) { f.t = Math.min(f.t, NURSE.raise); z.raiseF = null; z.nuProg = null; z.mode = z.siege ? 'zmarch' : 'idle'; z.stateTicks = 20; return true; }   /* out of her reach: she leaves it */
      if (stuck) l = 0; }   /* within a step: she kneels where she is, and it lies in front of her */
    if (l > NURSE.stop + .08) { const to = { x: f.w.x - dx / d0 * NURSE.stop, y: f.w.y - dy / d0 * NURSE.stop }; if (l < 1.6) moveSlide(z, to, d.chase); else if (followPath(z, to, d.chase) !== 'moving') zWalk(z, to, d.chase, true); return true; }   /* the last steps straight to her spot (a path counts 1.3 tiles off as there) */
    /* there: she kneels at its side; the body lies across in front of her (NURSE.lie ahead), as in the approved preview */
    f.by = z; z.nuProg = null; f.w = { x: z.w.x + dx / d0 * NURSE.lie, y: z.w.y + dy / d0 * NURSE.lie }; z.faceB = { ...f.w }; z.mode = 'zraise'; z.stateTicks = NURSE.raise; z.moving = false; z.path = null;
    S.raises = (S.raises || 0) + 1; return true; }
  if (z.mode === 'zpulse') { z.moving = false;
    if (S.sv.some((s) => s.hp > 0 && s.w && !['down', 'hospital'].includes(s.mode) && !insideBuilding(s) && !boxHid(s) && dist(s.w, z.w) < d.aggro) || nurseSeek(z)) { z.mode = 'idle'; z.stateTicks = 10; return true; }
    if (z.stateTicks <= 0) { z.mode = z.siege ? 'zmarch' : 'idle'; z.stateTicks = 30; } return true; }
  if (['idle', 'zmarch', 'zchase'].includes(z.mode) && !(z.nurseCd > tick) && tick % 15 === (z.phase | 0) % 15) {
    const busy = z.mode === 'zchase' && z.target && z.target.w && dist(z.target.w, z.w) < ZREACH + .6;
    const f = busy ? null : nurseSeek(z); if (f) { z.raiseF = f; z.mode = 'znurse'; z.target = null; z.path = null; z.col = null; return true; }
  }
  if (z.mode === 'idle' && !z.siege && !fallen.length && tick % 60 === ((z.phase | 0) + 11) % 60 && rnd() < .08 && !S.sv.some((s) => s.hp > 0 && s.w && !insideBuilding(s) && dist(s.w, z.w) < d.aggro * 1.4)) { z.mode = 'zpulse'; z.stateTicks = NURSE.pulse; z.moving = false; return true; }   /* the extra move: idle, nobody near, now and then */
  return false;
}
