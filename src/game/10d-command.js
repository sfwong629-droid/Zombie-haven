/* ---------------- 3D.449 Take command (W294): lead the fighters yourself while the town is attacked ---------------- */
/* Vision and decisions (16 Nov): "a Take command button when the town is attacked, fighters only, the same controls as raids, optional".
   Mockups W294 (runs/ui_samples/command_sheet.png); the owner's permission of 8 Dec: Claude's picks, 1A (a red pill over the dock) and 1B (the
   button on the live pill's card), with the rules as proposed:
   - the button shows while zombies or raiders are inside the town or breaking its walls and at least one fighter is in town;
   - fighters are Guards, Police Officers and Scavengers; someone on a guard post stays on it unless picked and given an order;
   - tap a fighter or a team chip to pick, the ground to move, a zombie to attack; stances Attack, Hold, Guard, Pull back;
   - an order is kept until it is done, then they fight on their own; Hand back any time; command ends by itself when the attack is over;
   - menus still pause the game. The town's own retreat rule still applies: a badly hurt fighter falls back whatever the order.
   - a fighter with an order, a stance or a place to stand is not called away to rescue someone (the others still are); one already
     carrying someone finishes that first; an order pulls a fighter off repairing a wall.
   Decided on the night of 8 Dec (to change after test play): no slow-motion while someone is picked. Raids have had none since 3D.117
   (owner: "match normal speed, no slow-down") and the standing rule says the emergency slow-down stays off, so with command on the game
   runs at 1x whatever the town's speed is. Nothing here is saved: a town loaded again has command off. */
const CMD_STANCE = { attack: { icon: '⚔', name: 'Attack', why: '' }, hold: { icon: '✋', name: 'Hold', why: 'Holding this spot' }, guard: { icon: '🫂', name: 'Guard', why: 'Guarding' }, back: { icon: '↩', name: 'Pull back', why: 'Pulled back to the middle of town' } };
const CMD_COL = ['#7cc8ff', '#f7b267'], CMD_END = 9;   /* command ends after 9 looks (3 seconds) with nothing left to fight */
let CMD = null, cmdN = 0, cmdPeak = 0, cmdSig = '';
const cmdState = () => CMD;
const cmdAble = (q) => q.hp > 0 && isFighter(q) && !q.dummy && S.sv.includes(q) && !['down', 'hospital', 'away', 'errand'].includes(q.mode);
const cmdFighters = () => S.sv.filter(cmdAble);
const cmdFoes = () => S.z.filter((z) => z.hp > 0 && !z.zoo && !['zleave', 'appear', 'rsneak', 'rflee'].includes(z.mode) && (nearTown(z.w) || ['zbreak', 'zbash'].includes(z.mode)));
const cmdCan = () => !S.sh && !S.cut && !titleOn && !ZOO && cmdFoes().length > 0 && cmdFighters().length > 0;
const cmdSel = () => (CMD ? cmdFighters().filter((q) => CMD.sel.includes(q.id)) : []);
const cmdTeam = (i) => cmdFighters().filter((q) => q.cmd && q.cmd.tm === i);
function cmdJoin(q) { const n = [0, 1].map((i) => cmdTeam(i).length); q.cmd = { st: 'attack', tm: n[1] < n[0] ? 1 : 0 }; }
function cmdStart() {
  if (CMD || !cmdCan()) return false; CMD = { sel: [], quiet: 0, list: false, mark: null }; cmdSig = '';
  for (const q of S.sv) delete q.cmd; for (const q of cmdFighters().sort((a, b) => a.id - b.id)) cmdJoin(q);
  closePick(); closeP(); selected = null; if (typeof LIVE !== 'undefined') LIVE.open = null;
  document.documentElement.classList.add('cmdOn'); cmdPill(false); cmdPanel(); if (phoneOn()) liveUpdate();
  say('Tap a fighter or a team, then the ground to move or a zombie to attack.', true); return true;
}
function cmdEnd(auto) {
  if (!CMD) return; for (const q of S.sv) if (q.cmd) { if ((q.mode === 'walk' && q.purpose === 'cmd') || (q.mode === 'wait' && q.cmd.stand)) enterFree(q, 0); delete q.cmd; }
  CMD = null; document.documentElement.classList.remove('cmdOn'); const el = $('cmdPanel'); if (el) el.remove();
  banner(auto === 'none' ? '⚔ Fighters · Nobody left to lead' : auto ? '⚔ The attack is over · They fight on their own again' : '⚔ Fighters · They fight on their own again');
  cmdPill(cmdCan()); if (phoneOn()) liveUpdate();
}
function cmdTick() {   /* three times a second: show or hide the button, end command when the attack is over */
  if (++cmdN % 20) return; const foes = cmdFoes().length, can = cmdCan(); cmdPeak = foes ? Math.max(cmdPeak, foes) : 0;
  if (CMD) {
    if (S.sh || S.cut) { cmdEnd(true); return; } if (!cmdFighters().length) { cmdEnd('none'); return; }
    if (can) CMD.quiet = 0; else if (++CMD.quiet >= CMD_END) { cmdEnd(true); return; }
    for (const q of cmdFighters()) if (!q.cmd) cmdJoin(q);   /* a fighter who is back on their feet joins the smaller team */
    for (const q of S.sv) if (q.cmd && !cmdAble(q)) delete q.cmd;
    CMD.sel = CMD.sel.filter((id) => cmdFighters().some((q) => q.id === id)); cmdPanel();
  }
  cmdPill(can);
}
function cmdPill(can) {   /* 1A: the red pill over the dock */
  let el = $('cmdPill'); const show = can && !CMD && !sel;
  if (!show) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('button'); el.id = 'cmdPill'; document.body.appendChild(el); el.onclick = (e) => { e.stopPropagation(); cmdStart(); }; }
  const n = cmdFighters().length, t = `⚔ Take command <small>· ${n} fighter${n > 1 ? 's' : ''}</small>`; if (el.dataset.t !== t) { el.dataset.t = t; el.innerHTML = t; }
}
function cmdLive(o) {   /* 1B: the live pill shows the attack; its card holds Take command (or Hand back) */
  if (!CMD && !cmdCan()) return; const foes = cmdFoes(), n = foes.length, f = cmdFighters().length, raid = foes.some((z) => z.human) && !foes.some((z) => !z.human);
  o.unshift({ k: 'attack', sign: 'horde', col: '#ff6961', txt: String(n), title: S.bossOn ? 'Boss night' : raid ? 'Raiders' : dhToday() && S.dh.came && !isNight() ? 'Day horde' : 'Under attack', sub: `${n} in or at the walls · ${f} fighter${f === 1 ? '' : 's'}`,
    bar: cmdPeak ? Math.max(0, Math.min(1, 1 - n / cmdPeak)) : 0, go: () => (CMD ? cmdEnd(false) : cmdStart()), act: CMD ? 'Hand back' : '⚔ Take command', red: !CMD });
}
/* 3D.452 Take command, second build (W294): Medkit, Throw and each fighter's ability on the bar, as in raids (19-strongholds.js).
   Medkit: 1 medicine heals the most hurt picked fighter (or the most hurt led fighter with nobody picked) by half their health; it does not
   raise someone who is down (the town's rescue does that). Throw: the next tap throws the best explosive in stock (grenade, pipe bomb,
   molotov) from the nearest picked fighter within 6 tiles; the blast is the town's own (boom, as when a fighter throws by themselves), and our
   own people in it are hurt by a quarter, as in raids, but never below 1 health. Abilities: Guard Taunt, Police Officer Aimed Shot.
   Decided by the owner's permission of 8 Dec, to change after test play if he wants: "Search" makes no sense in town, so the Scavenger
   gets the raid's Rally (every led fighter hits 20% harder for 6 s). Cooldowns are the raid's (SH_ABIL), counted on the game's tick,
   kept for the session by fighter (so Hand back and Take command again does not reset them), never saved. */
let cmdCd = {};
const cmdAbil = (q) => (q.job === 'Guard' || q.job === 'Police Officer' ? SH_ABIL[q.job] : SH_ABIL._);
const cmdCdLeft = (q) => { const t = (cmdCd[q.id] || 0) - tick; return t > 0 && t <= cmdAbil(q).cd ? t : 0; };
const cmdExN = () => ['grenade', 'pipebomb', 'molotov'].reduce((a, k) => a + ((S.ex || {})[k] || 0), 0);
const cmdHit = (s) => { const c = s.cmd; if (!c || !CMD) return 1; let m = c.rallyT > tick ? 1.2 : 1; if (c.aim) { c.aim = false; m *= 3; floats.push({ w: { ...s.w }, t: '🎯', col: '#ffd56b', a: 45 }); } return m; };   /* a led fighter's hit: Rally, and Aimed Shot once */
const cmdHurt = (t) => (CMD && t && t.cmd && t.cmd.tauntT > tick ? .5 : 1);   /* a taunting Guard takes half */
const cmdAbLabel = (q, short) => { const A = cmdAbil(q), cd = cmdCdLeft(q), s = Math.ceil(cd / 60); return short ? A.icon + (cd ? `<i>${s}</i>` : '') : `${A.icon} ${A.name}${cd ? ` ${s}s` : ''}`; };
function cmdUseAbil(q) {
  if (!CMD || !q || !q.cmd || !cmdAble(q)) return false; const A = cmdAbil(q), left = cmdCdLeft(q); if (left) { say(`${A.name} is ready in ${Math.ceil(left / 60)} s.`); return false; }
  cmdCd[q.id] = tick + A.cd; const fx = (t, col) => floats.push({ w: { ...q.w }, t, col, a: 70 });
  if (A.k === 'taunt') { q.cmd.tauntT = tick + 360; for (const z of S.z) if (z.hp > 0 && !z.zoo && !['zleave', 'appear', 'rsneak', 'rflee'].includes(z.mode) && dist(z.w, q.w) < 4) { z.target = q; if (!['zattack', 'zrecover'].includes(z.mode)) { z.mode = 'zchase'; z.path = null; z.blocked = 0; } } fx('🛡 TAUNT', '#9fd8ff'); }
  else if (A.k === 'aim') { q.cmd.aim = true; fx('🎯 AIM', '#ffd56b'); }
  else { for (const o of cmdFighters()) if (o.cmd) o.cmd.rallyT = tick + 360; fx('📣 RALLY!', '#ffd56b'); }
  SFX('click'); return true;
}
function cmdMed(id) {
  if (!CMD) return false; if ((S.meds || 0) < 1) { say('No medicine left in the stash.'); return false; }
  const one = id != null ? cmdFighters().filter((q) => q.id === id) : null, pool = one || (cmdSel().length ? cmdSel() : cmdFighters()), q = pool.filter((o) => o.hp < o.max).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
  if (!q) { say(one && one[0] ? `${one[0].name} is not hurt.` : 'Nobody is hurt.'); return false; }
  const add = Math.round(q.max * .5); S.meds--; q.hp = Math.min(q.max, q.hp + add); floats.push({ w: { ...q.w }, t: '+' + add, col: '#7be08a', a: 60 }); say(`${q.name} used a medkit.`, true); ui(); return true;
}
function cmdThrow(at) {
  if (!CMD) return false; const k = ['grenade', 'pipebomb', 'molotov'].find((x) => (S.ex || {})[x] > 0); if (!k) { CMD.throwMode = false; say('No explosives in stock.'); return false; }
  const L = cmdSel(), thr = (L.length ? L : cmdFighters()).filter((q) => !insideBuilding(q)).sort((a, b) => dist(a.w, at) - dist(b.w, at))[0]; if (!thr || dist(thr.w, at) > 6) { say('Too far: get someone within 6 tiles.'); return false; }
  const E = EX_DEFS[k]; S.ex[k]--; S.exCD = tick + 240; const n = boom(at, E.dmg, E.r, E.burn);   /* the town's own blast: the same numbers, effects and bookkeeping as a fighter's own throw */
  for (const s of S.sv) if (s.hp > 0 && s.w && !insideBuilding(s) && !['away', 'errand', 'hospital', 'down'].includes(s.mode) && dist(s.w, at) < E.r * .8) { const kk = Math.min(Math.round(E.dmg * .25), Math.max(0, Math.ceil(s.hp) - 1)); if (kk > 0) { s.hp -= kk; s.hitT = 9; floats.push({ w: { ...s.w }, t: '-' + kk, col: '#ff6e62', a: 50 }); } }
  CMD.throwMode = false; bark(thr, 'kill', {}, { pri: 2, line: k === 'molotov' ? 'Light them up!' : 'Fire in the hole!', style: 'shout' }); say(`${E.icon} ${thr.name} threw a ${E.name}: ${n} hit.`, true); return true;
}
/* orders */
function cmdCall(k) {
  if (!CMD) return; const F = cmdFighters(), ks = Object.keys(CMD_STANCE);
  const setSt = (L, st) => { for (const q of L) { q.cmd.st = st; q.cmd.stand = false; if (st === 'hold') q.cmd.at = { ...q.w }; } if (L[0]) floats.push({ w: { ...L[0].w }, t: CMD_STANCE[st].icon + ' ' + CMD_STANCE[st].name, col: '#ffe9b8', a: 60 }); };
  if (k === 'back') { cmdEnd(false); return; }
  if (k === 'list') CMD.list = !CMD.list;
  else if (k === 'clear') CMD.sel = [];
  else if (k === 'all') CMD.sel = CMD.sel.length === F.length ? [] : F.map((q) => q.id);
  else if (k.startsWith('team:')) { const T = cmdTeam(+k.slice(5)).map((q) => q.id), on = T.length && T.length === CMD.sel.length && T.every((id) => CMD.sel.includes(id)); CMD.sel = on ? [] : T; }
  else if (k.startsWith('sel:')) { const id = +k.slice(4); CMD.sel = CMD.sel.length === 1 && CMD.sel[0] === id ? [] : [id]; }
  else if (k === 'st') { const L = cmdSel(); if (L.length) setSt(L, ks[(ks.indexOf(L[0].cmd.st) + 1) % ks.length]); }
  else if (k.startsWith('st:')) { const q = F.find((x) => x.id === +k.slice(3)); if (q) setSt([q], ks[(ks.indexOf(q.cmd.st) + 1) % ks.length]); }
  else if (k === 'med') cmdMed(null); else if (k.startsWith('med:')) cmdMed(+k.slice(4));
  else if (k === 'throw') { if (!CMD.throwMode && !cmdExN()) say('No explosives in stock.'); else { CMD.throwMode = !CMD.throwMode; if (CMD.throwMode) say('Tap where to throw.'); } }
  else if (k.startsWith('ab:')) cmdUseAbil(F.find((x) => x.id === +k.slice(3)));
  cmdPanel();
}
function cmdTap(px, py) {   /* a tap on the town while command is on: a fighter picks, a zombie is attacked, the ground is walked to */
  const r = Math.max(26, .45 * TWs()), body = (o) => { const p = project(o.w.x, o.w.y); return Math.hypot(px - p.x, py - (p.y - CHAR_H * TWs() * .5)); };
  const near = (L) => L.map((o) => [o, body(o)]).filter(([, d]) => d < r).sort((a, b) => a[1] - b[1]).map(([o]) => o)[0];
  if (CMD.throwMode) { cmdThrow(unproject(px, py)); cmdPanel(); return true; }   /* 3D.452: the tap is where the throw lands */
  const u = near(cmdFighters().filter((q) => !insideBuilding(q))), L = cmdSel(), z0 = near(S.z.filter((q) => q.hp > 0 && !q.zoo));
  const z = z0 && L.length && (!u || body(z0) < body(u) || CMD.sel.includes(u.id)) ? z0 : null;   /* in a scrum the zombie wins the tap over the fighter already picked */
  if (u && !z) { CMD.sel = CMD.sel.length === 1 && CMD.sel[0] === u.id ? [] : [u.id]; SFX('click'); cmdPanel(); return true; }
  if (!L.length) { say('Pick a fighter or a team first.', true); return true; }
  if (z) { for (const q of L) { ordFx(q.w, z.w, CMD_COL[q.cmd.tm] || CMD_COL[0], true); q.cmd.order = z; q.cmd.moveTo = null; q.cmd.stand = false; } CMD.mark = null; SFX('click'); floats.push({ w: { ...z.w }, t: '⚔', col: '#ff8a7a', a: 45 }); cmdPanel(); return true; }
  const t = unproject(px, py); if (!nearTown(t, 4)) { say('Too far from the Haven.', true); return true; }
  let n = 0; L.forEach((q, i) => { let w = { x: t.x + (L.length > 1 ? ((i % 3) - 1) * .7 : 0), y: t.y + Math.floor(i / 3) * .7 }, gx = Math.floor(w.x), gy = Math.floor(w.y);
    if (!Wd.walkable(world, gx, gy)) { const c = Wd.nearestWalkable(world, gx, gy); if (!c) return; w = { x: c.x + .5, y: c.y + .5 }; }
    if (!Wd.findPath(world, tileOf(q.w), tileOf(w), false, 0)) return;   /* walled off from there */
    ordFx(q.w, w, CMD_COL[q.cmd.tm] || CMD_COL[0]); q.cmd.moveTo = w; q.cmd.order = null; q.cmd.go = false; q.cmd.goT = 0; q.cmd.stand = false; n++; });
  if (n) { CMD.mark = { ...(L[0].cmd.moveTo || t) }; SFX('click'); } else say("They can't get there.", true);
  return true;
}
/* a led fighter's turn. true: nothing else to do this tick; false: the usual fighting and falling back carry on */
function cmdAi(s) {
  const c = s.cmd; if (!CMD || !cmdAble(s)) { delete s.cmd; return false; }
  const told = !!(c.moveTo || c.order || c.at || (c.st && c.st !== 'attack'));   /* given an order, a stance or a place: the player decides, so they are not called away to carry someone (others still are) */
  if (told) { s.noRescueT = Math.max(s.noRescueT || 0, tick + 90); if (s.mode === 'rescueTo' && s.rescuing && !s.carrying) { if (s.rescuing.rescuer === s) s.rescuing.rescuer = null; s.rescuing = null; enterFree(s, 0); } }
  if (s.fleeT > 0 || s.carrying || s.rescuing || ['hide', 'rescueTo', 'rescueCarry', 'fieldAid'].includes(s.mode)) return false;   /* falling back hurt, or already carrying someone: that comes first */
  const fight = ['chase', 'attack', 'recover'].includes(s.mode) && s.target && s.target.hp > 0;
  if (c.moveTo) {   /* the player's order comes first: walk there, whatever is near */
    if (!c.go) { c.go = true; if (s.mode === 'chat') endChat(s); if (s.mode === 'pitch') endPitch(s); enterFree(s, 0); s.path = null; }
    s.mode = 'walk'; s.purpose = 'cmd'; s.target = null; s.why = 'Going where you sent them';
    const r = followPath(s, c.moveTo, CHASE); if (r === 'arrived' || r === 'fail' || ++c.goT > 2400) {   /* 40 seconds on the way is enough: they stay where they got to */ c.at = { ...s.w }; c.moveTo = null; c.go = false; s.purpose = null; s.mode = 'free'; s.stateTicks = 0; s.moving = false; if (CMD.mark && !cmdSel().some((q) => q.cmd.moveTo)) CMD.mark = null; }
    return true;
  }
  if (c.order) {   /* the zombie the player marked: kept until it is down or gone */
    const z = c.order; if (z.hp <= 0 || !S.z.includes(z) || z.mode === 'zleave') c.order = null;
    else if (s.skipZ && s.skipZ.z === z && s.skipZ.t > tick) { c.order = null; say(`${s.name} can't get to that one.`, true); }
    else { if (!canFight(s)) return false; if (!fight || s.target !== z) { engage(s, z); if (s.mode === 'chase') s.why = `Attacking the ${(zombieTypes[z.type] || zombieTypes.walker).name.toLowerCase()} you marked`; } return false; }
  }
  const st = c.st || 'attack', reach = rangeOf(s); let A, lim, stand, why;
  if (st === 'attack') { if (!c.at || s.mode === 'fix') return false; A = c.at; lim = 6; stand = 1.2; why = 'Waiting where you sent them'; }   /* sent somewhere: they stay around it and take on what comes near */
  else if (st === 'hold') { A = c.at || (c.at = { ...s.w }); lim = reach + .5; stand = .45; why = CMD_STANCE.hold.why; }
  else if (st === 'guard') { const W = S.sv.filter((q) => q !== s && q.hp > 0 && !insideBuilding(q) && !['away', 'errand', 'hospital'].includes(q.mode)), ward = W.filter((q) => q.mode === 'down' || !isFighter(q)).sort((a, b) => dist(a.w, s.w) - dist(b.w, s.w))[0] || W.sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
    if (!ward) return false; A = ward.w; lim = 2.5; stand = 1.6; why = 'Guarding ' + ward.name; }
  else { const B = Wd.BUILD; if (!c.home) { const cx = Math.floor((B.x0 + B.x1) / 2), cy = Math.floor((B.y0 + B.y1) / 2), t = Wd.walkable(world, cx, cy) ? { x: cx, y: cy } : Wd.nearestWalkable(world, cx, cy) || { x: cx, y: cy }; c.home = { x: t.x + .5 + ((s.i % 3) - 1) * .6, y: t.y + .5 + (Math.floor(s.i / 3) % 3 - 1) * .6 }; } A = c.home; lim = -1; stand = 1; why = CMD_STANCE.back.why; }
  const inLim = (z) => (lim < 0 ? dist(z.w, s.w) <= reach + .4 : dist(z.w, A) <= lim);
  if (fight && st === 'hold' && dist(s.w, A) > 1.2) { s.target = null; s.path = null; s.mode = 'walk'; s.purpose = 'cmd'; s.why = why; followPath(s, A, CHASE); return true; }   /* pushed or stepped off the spot (a shooter backs away from a zombie up close): back onto it first */
  if (fight) { if (s.mode === 'chase' && !inLim(s.target) && dist(s.target.w, s.w) > reach + .4) { s.target = null; s.mode = 'free'; s.path = null; } else return false; }
  if (canFight(s)) { let z = null, bd = 1e9; for (const q of S.z) if (q.hp > 0 && !q.zoo && q.mode !== 'zleave' && q.mode !== 'appear' && inLim(q) && !(s.skipZ && s.skipZ.z === q && s.skipZ.t > tick)) { const d = dist(q.w, s.w); if (d < bd) { bd = d; z = q; } }
    if (z) { c.stand = false; engage(s, z); return false; } }
  if (dist(s.w, A) > stand) { s.mode = 'walk'; s.purpose = 'cmd'; s.target = null; s.why = why; c.stand = false; const r = followPath(s, A, CHASE); if (r === 'fail') { if (st === 'hold' || st === 'attack') c.at = { ...s.w }; else if (st === 'back') c.home = { ...s.w }; } return true; }
  s.moving = false; s.mode = 'wait'; s.purpose = null; s.stateTicks = 30; s.why = why; c.stand = true; return true;
}
/* the bar: who is picked, the teams, Squad and Hand back (the raid bar's own styles) */
function cmdPanel() {
  let el = $('cmdPanel'); if (!CMD) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'cmdPanel'; el.className = 'shPanel cmdPanel'; document.body.appendChild(el); el.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { e.stopPropagation(); cmdCall(b.dataset.c); } }); cmdSig = ''; }
  const F = cmdFighters(), L = cmdSel(), pc = (q) => Math.max(0, Math.round(q.hp / q.max * 20) * 5), St = (q) => CMD_STANCE[q.cmd.st || 'attack'];
  const exN = cmdExN(), sig = [CMD.list ? 1 : 0, CMD.throwMode ? 1 : 0, medkits(), exN, CMD.sel.join(','), F.map((q) => q.id + q.cmd.st + q.cmd.tm).join('|')].join('/');
  if (sig === cmdSig) { for (const e of el.querySelectorAll('[data-hp]')) { const k = e.dataset.hp, T = k[0] === 't' ? cmdTeam(+k.slice(1)) : F.filter((q) => q.id === +k), v = T.length ? Math.round(T.reduce((a, q) => a + q.hp / q.max, 0) / T.length * 100) + '%' : '0%'; if (e.style.width !== v) e.style.width = v; }
    for (const e of el.querySelectorAll('[data-cd]')) { const q = F.find((x) => x.id === +e.dataset.cd); if (!q) continue; const t = cmdAbLabel(q, e.classList.contains('ab')), off = cmdCdLeft(q) > 0; if (e.dataset.t !== t) { e.dataset.t = t; e.innerHTML = t; } if (e.disabled !== off) e.disabled = off; } return; }   /* only the health bars move: a rebuilt button would lose the tap on it */
  cmdSig = sig;
  let ctx0 = '';
  if (L.length === 1) { const q = L[0]; ctx0 = `<div class="shSel"><span class="nm">${esc(q.name)}<em><b data-hp="${q.id}" style="width:${pc(q)}%"></b></em></span><button data-c="st" title="Stance">${St(q).icon} ${St(q).name}</button><button data-c="ab:${q.id}" data-cd="${q.id}" data-t="${esc(cmdAbLabel(q))}" ${cmdCdLeft(q) ? 'disabled' : ''} title="${cmdAbil(q).desc}">${cmdAbLabel(q)}</button><button data-c="med:${q.id}" class="med" title="Use a medkit on ${esc(q.name)}">💊</button><button data-c="clear" class="x" aria-label="Let go">✕</button></div>`; }
  else if (L.length > 1) ctx0 = `<div class="shSel"><span class="nm">${L.length} picked</span><button data-c="st" title="Stance">${St(L[0]).icon} ${St(L[0]).name}</button><button data-c="clear" class="x" aria-label="Let go">✕</button></div>`;
  const list = CMD.list ? `<div class="shList"><div class="shLHead"><b>Fighters</b><small class="shPairTip">Tap a name to pick</small><button data-c="all">${L.length > 1 && L.length === F.length ? 'Let go' : 'Pick all'}</button><button data-c="list" class="x" aria-label="Close">✕</button></div>${F.map((q) => `<div class="shU ${CMD.sel.includes(q.id) ? 'sel' : ''}" data-c="sel:${q.id}" data-id="${q.id}"><button class="shPair" style="--tc:${CMD_COL[q.cmd.tm]}" tabindex="-1">${'AB'[q.cmd.tm]}</button><span class="nm">${esc(q.name)}<small>${esc(q.job)}</small></span><em><b data-hp="${q.id}" style="width:${pc(q)}%"></b></em><span class="ctl"><button data-c="st:${q.id}" title="Stance: ${St(q).name}">${St(q).icon}</button><button data-c="ab:${q.id}" class="ab" data-cd="${q.id}" data-t="${esc(cmdAbLabel(q, true))}" ${cmdCdLeft(q) ? 'disabled' : ''} title="${cmdAbil(q).name}: ${cmdAbil(q).desc}">${cmdAbLabel(q, true)}</button><button data-c="med:${q.id}" class="med" title="Use a medkit on ${esc(q.name)}">💊</button></span></div>`).join('')}</div>` : '';
  const chips = CMD.list ? '' : `<div class="shTeams">${[0, 1].map((i) => { const T = cmdTeam(i); if (!T.length) return ''; const on = T.length === L.length && T.every((q) => CMD.sel.includes(q.id)); return `<button data-c="team:${i}" class="shT ${on ? 'on' : ''}" style="--tc:${CMD_COL[i]}"><b>${'AB'[i]}</b><span><i><u>${T.length === 1 ? esc(T[0].name.split(' ')[0]) : T.length + ' fighters'}</u><em><s data-hp="t${i}" style="width:${Math.round(T.reduce((a, q) => a + q.hp / q.max, 0) / T.length * 100)}%"></s></em></i></span></button>`; }).join('')}${F.length > 1 ? `<button data-c="all" class="shT all ${L.length > 1 && L.length === F.length ? 'on' : ''}"><b>All</b></button>` : ''}</div>`;
  el.innerHTML = list + (CMD.list ? '' : ctx0) + chips + `<div class="shBtns"><button data-c="list" class="${CMD.list ? 'on' : ''}">👥 Squad</button><button data-c="med" ${medkits() >= 1 ? '' : 'disabled'}>✚ Medkit <small>${medkits()}</small></button><button data-c="throw" class="${CMD.throwMode ? 'on' : ''}" ${exN ? '' : 'disabled'}>💣 Throw <small>${exN}</small></button><button data-c="back" class="cmdBack">Hand back</button></div>`;
  document.documentElement.style.setProperty('--cmdH', Math.round((innerHeight - el.getBoundingClientRect().top + 8) / (typeof UI_U === 'number' && UI_U > 0 ? UI_U : 1)) + 'px');   /* 3D.452: the line of text ("Tap where to throw.") sits above the bar, not under it */
}
/* 3D.532 (W320; owner, 15 Dec: "B: dot trail"): an order shows once and fades. A short trail of small dots in the team's colour runs from the fighter to the
   target and goes out within about a second, ending in a ring on the ground that fades too (a red ring on the zombie for an attack order). No line stays while a
   fighter is picked. Used by Take command in town and by the stronghold and raid squads' tap to walk (19-strongholds.js). */
const ORD_FX = [], ORD_LIFE = 1.15, ORD_INK = '#161616', ORD_RED = '#E0482F';
function ordFx(from, to, col, atk, sh) { if (!from || !to) return; ORD_FX.push({ t0: performance.now(), F: { x: from.x, y: from.y }, T: { x: to.x, y: to.y }, col, atk: !!atk, sh: !!sh }); if (ORD_FX.length > 24) ORD_FX.shift(); }
function ordFxDraw(sh, pr) {   /* pr(x, y) gives the screen point of a ground spot; ellipses are sized from the ground's own scale so they lie flat like the game's rings */
  for (let i = ORD_FX.length - 1; i >= 0; i--) if ((performance.now() - ORD_FX[i].t0) / 1000 > ORD_LIFE) ORD_FX.splice(i, 1);
  const list = ORD_FX.filter((o) => !!o.sh === !!sh); if (!list.length) return; const cl = (v) => Math.max(0, Math.min(1, v)), lw = Math.max(.8, Math.min(1.3, hudU() / 1.1)); ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const sc = (x, y) => { const o = pr(x, y), a = pr(x + 1, y), b = pr(x, y + 1); return o && a && b ? { o, rx: Math.hypot(a.x - o.x, a.y - o.y), ry: Math.hypot(b.x - o.x, b.y - o.y) } : null; };
  for (const o of list) { const t = (performance.now() - o.t0) / 1000, col = o.atk ? ORD_RED : o.col, dx = o.T.x - o.F.x, dy = o.T.y - o.F.y, L = Math.hypot(dx, dy) || 1, N = Math.max(6, Math.round(L * 2.2));
    for (let i = 0; i < N; i++) { const k = .1 + .9 * (i + 1) / (N + 1), ap = .45 * i / N, a = t < ap ? 0 : cl(1 - (t - ap - .22) / .5); if (a <= 0) continue; const g = sc(o.F.x + dx * k, o.F.y + dy * k); if (!g) continue; const r = .055 + .035 * (i / N); ctx.globalAlpha = a;
      for (const [m, c] of [[1.42, '#fff'], [1.18, ORD_INK], [1, col]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(g.o.x, g.o.y, Math.max(1.4, r * g.rx * m), Math.max(.8, r * g.ry * m), 0, 0, 7); ctx.fill(); } }
    const ra = t < .35 ? cl(t / .15) : cl(1 - (t - .65) / .4), g = sc(o.T.x, o.T.y), pop = o.atk ? 1 : 1 + .55 * cl(1 - t / .22); if (!g || ra <= 0) continue; const r = (o.atk ? .5 : .42) * pop; ctx.globalAlpha = ra;
    ctx.fillStyle = col; ctx.globalAlpha = ra * (o.atk ? .2 : .16); ctx.beginPath(); ctx.ellipse(g.o.x, g.o.y, r * g.rx, r * g.ry, 0, 0, 7); ctx.fill(); ctx.globalAlpha = ra;
    for (const [w, c] of [[9.5, '#fff'], [6.6, ORD_INK], [3.4, col]]) { ctx.strokeStyle = c; ctx.lineWidth = w * lw / 1.6; ctx.beginPath(); ctx.ellipse(g.o.x, g.o.y, r * g.rx, r * g.ry, 0, 0, 7); ctx.stroke(); }
    if (o.atk) for (let d = 0; d < 4; d++) { const c = Math.cos(d * Math.PI / 2), s = Math.sin(d * Math.PI / 2); for (const [w, cc] of [[7, '#fff'], [4.4, ORD_INK]]) { ctx.strokeStyle = cc; ctx.lineWidth = w * lw / 1.6; ctx.beginPath(); ctx.moveTo(g.o.x + c * r * g.rx * 1.18, g.o.y + s * r * g.ry * 1.18); ctx.lineTo(g.o.x + c * r * g.rx * 1.55, g.o.y + s * r * g.ry * 1.55); ctx.stroke(); } } }
  ctx.restore(); }
/* on the town: a ring in the team's colour under every led fighter, the letter beside it; for the picked: where they go and what they attack */
function drawCmd() {
  ordFxDraw(false, project); if (!CMD) return; const tw = TWs(), u = hudU(); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const q of cmdFighters()) { if (!q.cmd || insideBuilding(q)) continue; const p = project(q.w.x, q.w.y), on = CMD.sel.includes(q.id), col = CMD_COL[q.cmd.tm] || CMD_COL[0];
    ctx.strokeStyle = on ? '#c6f24e' : col; ctx.lineWidth = (on ? 4 : 2.5) * u; ctx.shadowColor = on ? '#c6f24e' : col; ctx.shadowBlur = 6 * u; ctx.beginPath(); ctx.ellipse(p.x, p.y, (on ? .36 : .3) * tw, (on ? .18 : .15) * tw, 0, 0, 7); ctx.stroke(); ctx.shadowBlur = 0;
    const bx = p.x + .34 * tw, by = p.y + .1 * tw, r = 9 * u; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.font = `800 ${Math.round(12 * u)}px system-ui, sans-serif`; ctx.fillText('AB'[q.cmd.tm] || 'A', bx, by + .5);
    if (q.cmd.st && q.cmd.st !== 'attack') { ctx.font = `600 ${Math.round(12 * u)}px system-ui, sans-serif`; ctx.fillStyle = '#fff'; ctx.fillText(CMD_STANCE[q.cmd.st].icon, p.x - .36 * tw, by); } }
  ctx.restore();
}
