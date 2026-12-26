/* ---------------- 24 Dec (the longer game, step 1): what a trained person can do, and Repair all ----------------
   A person at job level 5 gets an ability, stronger at job level 10 (their skills from job levels 3, 5 and 10 stay as they were).
   Medic: a hurt fighter with zombies about shows a medicine bubble. A tap spends 1 medicine and gives PATCH_UP of their health back.
   Engineer and Mechanic: a wall being broken shows a wrench bubble. A tap spends BRACE_COST scrap and gives BRACE of its health back.
   Guard, Police Officer, Scavenger: their Take command ability is ready again sooner (abilCd, 10d-command.js).
   A bonus on top: a town that never taps plays as before. Ideas 8 and 9 of 51-HANDS-ON-PLAY.md. Check: tools/qa/trained_check.js */
const ABIL_LV = 5, PATCH_UP = [.4, .6], PATCH_WAIT = 3000, PATCH_BAR = .6, BRACE = [.25, .4], BRACE_COST = 3, BRACE_WAIT = 1000, BRACE_BAR = .7, ABIL_SHOW = 3;
const abilRank = (s) => ((s && s.l) || 1) >= LEVEL_CAP ? 2 : ((s && s.l) || 1) >= ABIL_LV ? 1 : 0;
const abilStar = (s) => (abilRank(s) ? `<i class="abStar" aria-label="Trained">${'★'.repeat(abilRank(s))}</i>` : '');
const abilCd = (s) => [1, .75, .5][abilRank(s)];
const ABIL_TXT = {
  Medic: { name: 'Patch up', icon: 'meds', d: (r) => `Tap a hurt fighter in a fight: ${r ? 'heals most of the way' : 'heals them'} for 1 medicine` },
  Engineer: { name: 'Brace', icon: 'wrench', d: (r) => `Tap a wall under attack: ${r ? 'a big' : 'a quick'} repair for ${BRACE_COST} scrap` },
  Guard: { name: 'Quick taunt', icon: 'shield', d: (r) => `Taunt is ready ${r ? 50 : 25}% sooner` },
  'Police Officer': { name: 'Quick aim', icon: 'target', d: (r) => `Aimed Shot is ready ${r ? 50 : 25}% sooner` },
  Scavenger: { name: 'Quick rally', icon: 'stash', d: (r) => `Rally is ready ${r ? 50 : 25}% sooner` },
};
ABIL_TXT.Mechanic = ABIL_TXT.Engineer;
function abilWho(jobs) {   /* the best trained person who can help now */
  let b = null; for (const s of S.sv) if (jobs.includes(s.job) && abilRank(s) && s.hp > 0 && !['down', 'hospital', 'away', 'errand'].includes(s.mode) && (!b || s.l > b.l)) b = s; return b;
}
const waits = (t, n) => t != null && tick - t >= 0 && tick - t < n;   /* a tick from before a load counts as long ago */
let abilList = [];
function abilTick() {   /* six times a second: who and what can be helped with a tap */
  if (tick % 10) return; const L = []; if (S.cut || S.sh || titleOn || !S.z.length) { abilList = L; return; }
  const m = (S.meds || 0) >= 1 && abilWho(['Medic']);
  if (m) L.push(...S.sv.filter((q) => q !== m && isFighter(q) && q.hp > 0 && q.hp < q.max * PATCH_BAR && !['down', 'hospital', 'away', 'errand'].includes(q.mode) && !insideBuilding(q) && !waits(q.patchUpT, PATCH_WAIT) && zNear(q.w, 8))
    .sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, ABIL_SHOW).map((q) => ({ k: 'patch', q, by: m })));
  const e = (S.mat || 0) >= BRACE_COST && abilWho(['Engineer', 'Mechanic']);
  if (e) { const W = new Set(); for (const z of S.z) if (z.hp > 0 && z.mode === 'zbreak' && z.wallT && !z.wallT.broken && z.wallT.hp > 0 && z.wallT.hp < z.wallT.max * BRACE_BAR && !waits(z.wallT.braceT, BRACE_WAIT)) W.add(z.wallT);
    L.push(...[...W].sort((a, b) => a.hp / a.max - b.hp / b.max).slice(0, ABIL_SHOW).map((w) => ({ k: 'brace', q: w, by: e }))); }
  if (L.length && !S.abilHint) { S.abilHint = 1; note('important', L[0].k === 'patch' ? `${L[0].by.name} can patch up hurt fighters: tap the bubble` : `${L[0].by.name} can brace a wall: tap the bubble`, { banner: L[0].k === 'patch' ? '★ Tap the bubble to patch them up' : '★ Tap the bubble to brace the wall' }); }
  abilList = L;
}
const abilAt = (a) => { const w = a.k === 'patch' ? a.q.w : wc(a.q), p = project(w.x, w.y), z = signZ(); return { x: p.x, y: p.y - (a.k === 'patch' ? CHAR_H * TWs() + 44 * z : 46 * z), r: 18 * z }; };
const abilSpots = () => { const L = []; for (const a of abilList) { const c = abilAt(a); while (L.some((o) => Math.hypot(o.c.x - c.x, o.c.y - c.y) < c.r * 2.3)) c.x += c.r * 2.4; L.push({ a, c }); } return L; };   /* side by side when two would cover each other */
function hitAbil(px, py) { let best = null, bd = 1e9; for (const { a, c } of abilSpots()) { const d = Math.hypot(px - c.x, py - c.y); if (d < Math.max(TAP_R, c.r * 1.4) && d < bd) { bd = d; best = a; } } return best; }
function useAbil(a) {
  if (!a || !abilList.includes(a)) return false; const r = abilRank(a.by) - 1, w = a.k === 'patch' ? { ...a.q.w } : wc(a.q); let add = 0;
  if (r < 0 || a.by.hp <= 0) return false;
  if (a.k === 'patch') { if ((S.meds || 0) < 1 || a.q.hp <= 0 || a.q.mode === 'down') return false; S.meds -= 1; flow('meds', 'Patch up', -1); add = Math.min(a.q.max - a.q.hp, Math.round(a.q.max * PATCH_UP[r])); a.q.hp += add; a.q.patchUpT = tick; gainXp(a.by, 1); }
  else { if ((S.mat || 0) < BRACE_COST || a.q.broken || a.q.hp <= 0) return false; S.mat -= BRACE_COST; flow('mat', 'Bracing walls', -BRACE_COST); add = Math.min(a.q.max - a.q.hp, Math.round(a.q.max * BRACE[r])); a.q.hp += add; a.q.braceT = tick; gainXp(a.by, 1); }
  abilList = abilList.filter((x) => x !== a); S.abilTaps = (S.abilTaps || 0) + 1;
  floats.push({ w, t: `+${Math.round(add)} ${a.by.name}`, col: a.k === 'patch' ? '#7be08a' : '#ffd45c', a: 90, big: true }); SFX('reward'); ui(); return true;
}
function drawAbil() {   /* a white bubble like the others, gold rim, the trained person's stars on it */
  if (S.cut || !window.ZHIcons) return;
  for (const { a, c } of abilSpots()) { const z = signZ(), x = c.x, y = c.y + Math.sin(tick / 5 + (a.by.id || 0)) * 2.5 * z, r = c.r, im = ZHIcons.img(a.k === 'patch' ? 'meds' : 'wrench'); if (x < -40 || x > VW + 40 || y < -40 || y > VH + 40) continue;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 8 * z; ctx.shadowOffsetY = 3 * z; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2.5 * z; ctx.strokeStyle = '#ffc93c'; ctx.beginPath(); ctx.arc(x, y, r + 1.5 * z, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 5 * z, y + r - 1); ctx.lineTo(x, y + r + 7 * z); ctx.lineTo(x + 5 * z, y + r - 1); ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.fill();
    if (im && im.complete) ctx.drawImage(im, x - 13 * z, y - 13 * z, 26 * z, 26 * z);
    const t = '★'.repeat(abilRank(a.by)); ctx.font = `800 ${Math.round(12 * z)}px Manrope, system-ui, sans-serif`; const tw = ctx.measureText(t).width + 9 * z;
    ctx.beginPath(); ctx.roundRect(x + r * .4, y - r - 5 * z, tw, 17 * z, 8.5 * z); ctx.fillStyle = '#5a3f31'; ctx.fill(); ctx.fillStyle = '#ffd45c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, x + r * .4 + tw / 2, y - r + 3.8 * z); ctx.restore(); }
}
function abilNew(s) {   /* job level 5 or 10 just reached: say what they can do now */
  const A = ABIL_TXT[s.job]; if (!A || (s.l !== ABIL_LV && s.l !== LEVEL_CAP)) return; const r = abilRank(s) - 1;
  note('important', `${'★'.repeat(r + 1)} ${s.name}: ${A.name}. ${A.d(r)}`, { who: s, banner: `${'★'.repeat(r + 1)} ${s.name}: ${A.name}` });
}
/* Repair all (playtest, 24 Dec: there was no such button): wrecked buildings are paid for and stand again as their own Repair button does it; for damaged
   buildings and walls the crew grows to REP_CREW and anybody free helps, not only Engineers. It ends by itself. */
const REP_CREW = 6;
const repBurnt = () => world.buildings.filter((b) => b.burnt && !b.fire), repHurt = () => world.buildings.filter((b) => !b.burnt && !b.fire && bHp(b) < b.max), repWalls = () => allWalls().filter((w) => w.hp < w.max);
const repNeed = () => { const a = repBurnt().length, b = repHurt().length, c = repWalls().length; return { a, b, c, n: a + b + c }; };
function repCost() {   /* what it all takes, about: the wrecks' own price, one of a building's materials per 12 health, and scrap for the walls */
  const C = {}, add = (k, v) => { if (v > 0) C[k] = (C[k] || 0) + v; }; for (const b of repBurnt()) for (const [k, v] of Object.entries(repairCost(b))) add(k, v);
  for (const b of repHurt()) add(repStep(b), Math.ceil((b.max - b.hp) / 12)); let w = 0; for (const x of repWalls()) w += (x.max - x.hp) / x.max * Wd.WALL_DEFS[x.type].mat * .6; add('mat', Math.ceil(w)); return C;
}
/* what it stands still for: nobody is on it and a material is gone */
const repWait = () => {
  if (!S.repAll || S.sv.some((q) => q.mode === 'fix')) return ''; const need = [...repHurt().map((b) => [repStep(b), 1]), ...(repWalls().length ? [['mat', 1]] : []), ...repBurnt().flatMap((b) => Object.entries(repairCost(b)))], k = need.find(([x, n]) => (S[x] || 0) < n);
  return k ? 'Waiting for ' + (k[0] === 'mat' ? 'scrap' : (RES_NAME[k[0]] || k[0]).toLowerCase()) : '';
};
function repairAll() {
  const N = repNeed(); if (!N.n) { say('Nothing needs repair.'); return false; } let done = 0, short = 0;
  for (const b of repBurnt().sort((a, b) => !!b.staff - !!a.staff)) if (repairBurnt(b)) done++; else short++;
  S.repAll = N.b + N.c + short > 0 ? 1 : 0; say(short ? `Not enough for ${short} wreck${short > 1 ? 's' : ''} yet.` : S.repAll ? 'Everyone free is on repairs.' : `${done} repaired.`, true); ui(); return true;
}
/* a piece nobody can get to (fixSkipped, 10-enemies-walls.js) does not keep it going */
function repAllTick() {
  if (S.repAll && tick % 300 === 0) for (const b of repBurnt()) if (repairBurnt(b)) break;   /* a wreck there was not enough for: as soon as there is */
  if (S.repAll && tick % 300 === 0 && !repBurnt().length && !repHurt().length && repWalls().every(fixSkipped) && !S.sv.some((q) => q.mode === 'fix')) { S.repAll = 0; screenToast('🔨 ALL REPAIRED'); } }
