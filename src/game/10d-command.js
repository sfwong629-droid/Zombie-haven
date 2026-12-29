/* ---------------- 3D.449 Take command (W294): lead the fighters yourself while the town is attacked ---------------- */
/* Vision and decisions (16 Nov): "a Take command button when the town is attacked, fighters only, the same controls as raids, optional".
   Mockups W294 (runs/ui_samples/command_sheet.png); the owner's permission of 8 Dec: Claude's picks, 1A (a red pill over the dock) and 1B (the
   button on the live pill's card), with the rules as proposed:
   - the button shows while zombies or raiders are inside the town or breaking its walls and at least one fighter is in town;
   - fighters are Guards, Police Officers and Scavengers; someone on a guard post stays on it unless picked and given an order;
   - tap a fighter or a team chip to pick, the ground to move, a zombie to attack; orders Attack, Hold a spot, Stay back (25 Dec: Guard is gone,
     the owner's yes to the review of the combat menus; the bar itself is built in 10p-combat-bar.js, the same as in a stronghold);
   - an order is kept until it is done, then they fight on their own; Hand back any time; command ends by itself when the attack is over;
   - menus still pause the game. The town's own retreat rule still applies: a badly hurt fighter falls back whatever the order.
   - (owner, 23 Dec: "I was playing the boss night, the fighter keep going to the camp even when I took command") that rule is the only thing that
     sends a led fighter in: no running for cover from fear, a crowd, tiredness or a fight going badly, and no bed, meal, treatment or work
     while command is on. With no order they stay awake where they are and fight what comes close.
   - a fighter with an order, a stance or a place to stand is not called away to rescue someone (the others still are); one already
     carrying someone finishes that first; an order pulls a fighter off repairing a wall.
   - the gate rules (10l-gates.js) hold for a led fighter too, unless the player's order takes them through (cmdSent): with no order they wait behind a gate
     with a swarm at it, and help to clear and shut one that was pushed open.
   Decided on the night of 8 Dec (to change after test play): no slow-motion while someone is picked. Raids have had none since 3D.117
   (owner: "match normal speed, no slow-down") and the standing rule of the time said the emergency slow-down stays off (fights go to 1x by themselves since 24 Dec: fightTick), so with command on the game
   runs at 1x whatever the town's speed is. Nothing here is saved: a town loaded again has command off. */
const CMD_STANCE = { attack: { icon: '⚔', name: 'Attack', why: '' }, hold: { icon: '✋', name: 'Hold a spot', why: 'Holding this spot' }, back: { icon: '↩', name: 'Stay back', why: 'Pulled back to the middle of town' } };
const CMD_COL = ['#7cc8ff', '#f7b267'], CMD_END = 9;   /* command ends after 9 looks (3 seconds) with nothing left to fight */
let CMD = null, cmdN = 0, cmdPeak = 0;
const cmdState = () => CMD;
const cmdAble = (q) => q.hp > 0 && !hxKept(q) && isFighter(q) && !q.dummy && S.sv.includes(q) && !['down', 'hospital', 'away', 'errand'].includes(q.mode);
const cmdFighters = () => S.sv.filter(cmdAble);
const cmdFoes = () => S.z.filter((z) => z.hp > 0 && !z.zoo && !zGone(z) && (!['appear', 'rsneak', 'rflee'].includes(z.mode) || tollLoot(z)) && (z.hold ? S.sv.some((q) => q.cmd && q.cmd.order === z) : nearTown(z.w) || (z.lead && z.loot) || ['zbreak', 'zbash'].includes(z.mode)));
const cmdCan = () => !S.sh && !S.cut && !titleOn && !ZOO && (cmdFoes().length > 0 || tkOut()) && cmdFighters().length > 0;
const cmdLed = (q) => !!(CMD && q && q.cmd);
const cmdBar = (q) => Math.max(5, Math.min(95, retreatPct() + traitRetreat(q) + tkEarly(q))) / 100, cmdFit = (q) => q.hp >= q.max * cmdBar(q);   /* above the bar at which retreatCheck2 sends them to be treated */
const cmdTold = (c) => !!(c.moveTo || c.order || c.at || (c.st && c.st !== 'attack'));
const cmdSent = (q) => !!(CMD && q.cmd && (q.cmd.moveTo || (q.cmd.order && q.cmd.order === q.target) || (q.mode === 'walk' && q.purpose === 'cmd' && !(TK && tkGoes(q) && tkLead() && !gpOut(tkLead().w)))));   /* on the way where the player sent them */
const cmdHeld = (q) => !!(CMD && q.cmd && cmdTold(q.cmd));   /* has an order, a stance or a place to stand: not called to a gate */
const cmdStays = (q) => cmdLed(q) && (tkIs(q) || (cmdFit(q) && (cmdTold(q.cmd) || !lastStand())));   /* a led fighter who does not run for cover; the last two standing still hide by themselves, unless the player says otherwise */
function cmdOut(q) {   /* out of cover, bed or the canteen, and back under orders */
  q.fleeT = 0; const b = insideBuilding(q); if (b) q.w = { ...Wd.approachPoint(b) };
  if (q.mode === 'chat') endChat(q); if (q.mode === 'pitch') endPitch(q); q.hideAt = null; q.facility = null; q.gatherAt = null; q.stays = 0; enterFree(q, 0);
}
const CMD_IDLE = new Set(['goFacility', 'useFacility', 'goWork', 'work', 'walk', 'free', 'wait', 'chat', 'campfire', 'pitch', 'gather', 'hammer', 'clean']);
function cmdReady(s) {   /* Attack with no order: awake and on their feet where they are, on what comes close. true: standing ready this tick */
  if (!CMD_IDLE.has(s.mode) || s.opOn || !cmdFit(s) || (s.mode === 'walk' && s.carriedLoot && s.carryAmt)) return false;   /* a load on its way home is dropped off first */
  { const need = s.thirst >= 100 && S.water >= 1 ? 'thirst' : s.hunger >= 100 && S.food >= 1 ? 'hunger' : null;   /* dying of it: a drink or a bite first, and nothing else */
    if (need) { const at = ['goFacility', 'useFacility'].includes(s.mode) && s.facility && facilityRules[s.facility.type]; if (at && at.need === need) return false;
      const b = chooseFacility(s, false, need); if (b) { cmdOut(s); s.facility = b; s.mode = 'goFacility'; s.stateTicks = 9999; s.cmd.stand = false; s.why = `${need === 'thirst' ? 'A drink' : 'A bite'}, then back to the fight`; return false; } } }
  const gp = myPost(s); if (gp && postActive(gp)) { if ((s.purpose === 'post' || s.purpose === 'post-hold') && ['walk', 'wait'].includes(s.mode)) return false; cmdOut(s); s.dest = postPt(gp); s.mode = 'walk'; s.purpose = 'post'; s.stateTicks = 900; s.why = `Heading to the ${postName(gp)}`; return false; }   /* whoever holds a guard post goes on holding it */
  if (!s.cmd.stand || s.mode !== 'wait') cmdOut(s);
  const th = threatOf(s); if (th) { s.cmd.stand = false; engage(s, th); return false; }
  if (tick % 10 === s.i % 10 && acquireEnemy(s)) { s.cmd.stand = false; return false; }
  if (tick % 30 === s.i % 30 && downedUnassigned().length) { assignRescue(); if (s.mode === 'rescueTo') return false; }
  s.moving = false; s.mode = 'wait'; s.purpose = null; s.stateTicks = 30; s.why = 'Ready for your order'; s.cmd.stand = true; return true;
}
const cmdSel = () => (CMD ? cmdFighters().filter((q) => CMD.sel.includes(q.id)) : []);
const cmdTeam = (i) => cmdFighters().filter((q) => q.cmd && q.cmd.tm === i);
function cmdJoin(q) { const n = [0, 1].map((i) => cmdTeam(i).length); q.cmd = { st: 'attack', tm: n[1] < n[0] ? 1 : 0 }; }
const cmdJoinAll = () => { if (TK) { tkJoin(); return; } for (const q of cmdFighters()) if (!q.cmd) cmdJoin(q); };   /* someone back on their feet since the last look: a tap or the bar must find their team */
function cmdStart() {
  if (CMD || (!cmdCan() && !LT)) return false; CMD = { sel: [], quiet: 0, list: false, mark: null, holdMode: false, paused: false }; if (S.bn) S.bn.lead = 1; tkReal();
  for (const q of S.sv) delete q.cmd; if (TK) tkBegin(); else for (const q of cmdFighters().sort((a, b) => a.id - b.id)) cmdJoin(q);
  closePick(); closeP(); selected = null; ftLead(); if (typeof LIVE !== 'undefined') LIVE.open = null;
  document.documentElement.classList.add('cmdOn'); cmdPill(false); cmdPanel(); hvHead(); if (phoneOn()) liveUpdate();
  if (!TK) say('Tap a fighter or a team, then the ground to move or a zombie to attack.', true); return true;
}
function cmdEnd(auto) {
  if (!CMD) return; for (const q of S.sv) if (q.cmd) { if ((q.mode === 'walk' && q.purpose === 'cmd') || (q.mode === 'wait' && q.cmd.stand)) enterFree(q, 0); delete q.cmd; if (q.mode === 'free') fenceBack(q); }
  CMD = null; tkGone(); document.documentElement.classList.remove('cmdOn'); layoutTop();   /* the right-hand column is whole again: centre it, or Fight lands behind Take command */ const el = $('cmdPanel'); if (el) el.remove();
  banner(auto === 'none' ? '⚔ Fighters · Nobody left to lead' : auto ? '⚔ The attack is over · They fight on their own again' : '⚔ Fighters · They fight on their own again');
  cmdPill(cmdCan()); hvHead(); if (phoneOn()) liveUpdate();
}
function cmdTick() {   /* three times a second: show or hide the button, end command when the attack is over */
  if (++cmdN % 20) return; const foes = cmdFoes().length, can = cmdCan(); cmdPeak = foes ? Math.max(cmdPeak, foes) : 0;
  if (CMD) {
    if (S.sh || S.cut) { cmdEnd(true); return; } if (!cmdFighters().length) { cmdEnd('none'); return; }
    if (can || LT) CMD.quiet = 0; else if (++CMD.quiet >= CMD_END) { cmdEnd(true); return; }
    cmdJoinAll();   /* a fighter who is back on their feet joins the smaller team */
    for (const q of S.sv) if (q.cmd && !cmdAble(q)) delete q.cmd;
    CMD.sel = CMD.sel.filter((id) => cmdFighters().some((q) => q.id === id)); if (!CMD.sel.length) CMD.holdMode = false; cmdPanel();
  }
  if (foes >= 3 && !can && !CMD && !S.sh && !S.cut && !titleOn && !ZOO && S.sv.length) { if (cmdNone !== S.day) { cmdNone = S.day; banner('⚔ Fighters · Nobody is fit to fight right now, so nobody can be led'); } }   /* 24 Dec: Take command went away without a word */
  cmdPill(can); trkPill(can && trkCan()); ctBtn();
}
/* 24 Dec (owner, on the card "Should fights drop to normal speed by themselves, against your rule from 14 November?": "Yes, drop to normal speed"):
   when a fight starts at 2x or 3x the game goes to 1x. The player can press the speed button again and that choice holds for the rest of the fight;
   if they leave it, their own speed comes back once the fight has been over for FIGHT_END. The slow-down never touches the saved speed (zhSpeed).
   A fight: a boss, raiders, or FIGHT_MIN zombies in the town or at its walls (cmdFoes). One or two strays don't slow the day. Settings: Normal speed in fights. */
const FIGHT_MIN = 3, FIGHT_END = 600, fightSpeed = { on: false, was: 0, quiet: 0 };   /* was: the speed to go back to, 0 = nothing to undo */
const speedSet = (n) => { simSpeed = n; const b = $('btnSpeed'); if (b) b.textContent = n + '×'; };
function fightBack() { const w = fightSpeed.was; fightSpeed.was = 0; if (w > 1 && simSpeed === 1) { speedSet(w); banner(`⏱ Fight over · Back to ${w}×`); } }
function fightSlowSet(on) { OPTS.fightSlow = on; saveOpts(); if (!on) fightBack(); }
function fightTick() {   /* every third of a second of town time */
  if (tick % 20 !== 7 || skipping || S.sh || S.cut || titleOn || ZOO) return;   /* a stronghold keeps its own pace; Skip night stops by itself when anything turns up */
  const F = cmdFoes();
  if (F.length >= FIGHT_MIN || F.some((z) => z.human || z.type === 'boss')) {
    fightSpeed.quiet = 0; if (fightSpeed.on) return; fightSpeed.on = true;
    if (OPTS.fightSlow && simSpeed > 1) { const w = simSpeed; speedSet(1); fightSpeed.was = w; banner('⏱ A fight has started · Normal speed'); }
  } else if (fightSpeed.on && (fightSpeed.quiet += 20) >= FIGHT_END) { fightSpeed.on = false; fightBack(); }
}
let cmdNone = -1;
const cmdWho = () => { const F = cmdFighters(), n = F.length, ok = F.filter(cmdFit).length; return ok < n ? `${ok} ready, ${n - ok} hurt` : `${n} fighter${n === 1 ? '' : 's'}`; };   /* 25 Dec: the button counted people too badly hurt to take an order */
function cmdPill(can) {   /* 1A: the red pill over the dock */
  let el = $('cmdPill'); const show = can && !CMD && !sel;
  if (!show) { if (el) { el.remove(); hvHead(); } return; }
  if (!el) { el = document.createElement('button'); el.id = 'cmdPill'; document.body.appendChild(el); el.onclick = (e) => { e.stopPropagation(); cmdStart(); }; hvHead(); }
  const t = `⚔ Take command <small>· ${cmdWho()}</small>`; if (el.dataset.t !== t) { el.dataset.t = t; el.innerHTML = t; }
}
function cmdLive(o) {   /* 1B: the live pill shows the attack; its card holds Take command (or Hand back) */
  if (!CMD && !cmdCan()) return; const foes = cmdFoes(), n = foes.length, raid = foes.some((z) => z.human) && !foes.some((z) => !z.human);
  o.unshift({ k: 'attack', sign: 'horde', col: '#ff6961', txt: String(n), title: S.bossOn ? 'Boss night' : raid ? 'Raiders' : dhToday() && S.dh.came && !isNight() ? 'Day horde' : 'Under attack', sub: `${n} in or at the walls · ${cmdWho()}`,
    bar: cmdPeak ? Math.max(0, Math.min(1, 1 - n / cmdPeak)) : 0, go: () => (CMD ? cmdEnd(false) : cmdStart()), act: CMD ? 'They fight' : '⚔ Take command', red: !CMD });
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
function cmdUseAbil(q) {
  if (!CMD || !q || !q.cmd || !cmdAble(q)) return false; const A = cmdAbil(q), left = cmdCdLeft(q); if (left) { say(`${A.name} is ready in ${Math.ceil(left / 60)} s.`); return false; }
  cmdCd[q.id] = tick + Math.round(A.cd * abilCd(q)); const fx = (t, col) => floats.push({ w: { ...q.w }, t, col, a: 70 });
  if (A.k === 'taunt') { q.cmd.tauntT = tick + 360; for (const z of S.z) if (z.hp > 0 && !z.zoo && !['zleave', 'appear', 'rsneak', 'rflee'].includes(z.mode) && dist(z.w, q.w) < 4) { z.target = q; if (!['zattack', 'zrecover'].includes(z.mode)) { z.mode = 'zchase'; z.path = null; z.blocked = 0; } } fx('🛡 TAUNT', '#9fd8ff'); }
  else if (A.k === 'aim') { q.cmd.aim = true; fx('🎯 AIM', '#ffd56b'); }
  else { for (const o of cmdFighters()) if (o.cmd) o.cmd.rallyT = tick + 360; fx('📣 RALLY!', '#ffd56b'); }
  SFX('click'); return true;
}
function cmdMed(id) {
  if (!CMD) return false; if ((S.meds || 0) < 1) { say('No medicine left in the stash.'); return false; }
  const one = id != null ? cmdFighters().filter((q) => q.id === id) : null, pool = one || (cmdSel().length ? cmdSel() : cmdFighters()), q = pool.filter((o) => o.hp < o.max).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
  if (!q) { say(one && one[0] ? `${one[0].name} is not hurt.` : !one && cmdSel().length && cmdFighters().some((o) => o.hp < o.max) ? 'Nobody picked is hurt.' : 'Nobody is hurt.'); return false; }
  const add = Math.round(q.max * .5); S.meds--; q.hp = Math.min(q.max, q.hp + add); floats.push({ w: { ...q.w }, t: '+' + add, col: '#7be08a', a: 60 }); say(`${q.name} used a medkit.`, true); ui(); return true;
}
function cmdThrow(at) {
  if (!CMD) return false; const k = ['grenade', 'pipebomb', 'molotov'].find((x) => (S.ex || {})[x] > 0); if (!k) { CMD.throwMode = false; say('No explosives in stock.'); return false; }
  const L = cmdSel(), thr = (L.length ? L : cmdFighters()).filter((q) => !insideBuilding(q)).sort((a, b) => dist(a.w, at) - dist(b.w, at))[0]; if (!thr || dist(thr.w, at) > 6) { say('Too far: get someone within 6 tiles.'); return false; }
  const E = EX_DEFS[k]; S.ex[k]--; S.exCD = tick + 240; const n = boom(at, E.dmg, E.r, E.burn);   /* the town's own blast: the same numbers, effects and bookkeeping as a fighter's own throw */
  for (const s of S.sv) if (s.hp > 0 && s.w && !insideBuilding(s) && !['away', 'errand', 'hospital', 'down'].includes(s.mode) && dist(s.w, at) < E.r * .8) { const kk = Math.min(gearCap(s, Math.round(E.dmg * .25)), Math.max(0, Math.ceil(s.hp) - 1)); if (kk > 0) { s.hp -= kk; s.hitT = 9; floats.push({ w: { ...s.w }, t: '-' + kk, col: '#ff6e62', a: 50 }); } }
  CMD.throwMode = false; bark(thr, 'kill', {}, { pri: 2, line: k === 'molotov' ? 'Light them up!' : 'Fire in the hole!', style: 'shout' }); say(`${E.icon} ${thr.name} threw a ${E.name}: ${n} hit.`, true); return true;
}
/* orders */
function cmdCall(k) {
  if (!CMD) return; cmdJoinAll(); const F = cmdFighters();
  const setSt = (L, st) => { for (const q of L) { q.cmd.st = st; q.cmd.stand = false; if (st === 'hold') q.cmd.at = { ...q.w }; } if (L[0]) floats.push({ w: { ...L[0].w }, t: CMD_STANCE[st].icon + ' ' + CMD_STANCE[st].name, col: '#ffe9b8', a: 60 }); };
  if (k === 'back') { cmdEnd(false); return; }
  if (k === 'list') CMD.list = !CMD.list;
  else if (k === 'clear') CMD.sel = [];
  else if (k === 'all') CMD.sel = CMD.sel.length === F.length ? [] : F.map((q) => q.id);
  else if (k.startsWith('team:')) { const T = cmdTeam(+k.slice(5)).map((q) => q.id), on = T.length && T.length === CMD.sel.length && T.every((id) => CMD.sel.includes(id)); CMD.sel = on ? [] : T; cmdShow(); }
  else if (k.startsWith('sel:')) { const id = +k.slice(4); CMD.sel = CMD.sel.length === 1 && CMD.sel[0] === id ? [] : [id]; if (LT) CMD.list = false; cmdShow(); }
  else if (k.startsWith('set:')) { const L = cmdSel(), s = k.slice(4); if (L.length && CMD_STANCE[s]) { for (const q of L) { q.cmd.moveTo = null; q.cmd.go = false; q.cmd.order = null; q.cmd.at = null; if (q.mode === 'walk' && q.purpose === 'cmd') enterFree(q, 0); } setSt(L, s); } CMD.holdMode = CMD.throwMode = false; }
  else if (k === 'hold') { const L = cmdSel(); CMD.throwMode = false; if (CMD.holdMode) { cmdCall('set:hold'); return; } CMD.holdMode = L.length > 0; }   /* the next tap on the ground posts them there; a second tap on the button: right where they stand */
  else if (k === 'pause') CMD.paused = !CMD.paused;
  else if (k === 'follow') cmdShow(true);
  else if (k.startsWith('pair:')) { const q = F.find((x) => x.id === +k.slice(5)); if (q) { q.cmd.tm = q.cmd.tm ? 0 : 1; SFX('chime'); } }   /* a tap on the letter: over to the other team */
  else if (k.startsWith('skill:')) for (const q of cbSkillWho(cmdSkillL(cmdSel()), k.slice(6))) cmdUseAbil(q);
  else if (k === 'med' || k === 'med:sel') cmdMed(null); else if (k.startsWith('med:')) cmdMed(+k.slice(4));
  else if (k === 'throw') { if (!CMD.throwMode && !cmdExN()) say('No explosives in stock.'); else { CMD.throwMode = !CMD.throwMode; CMD.holdMode = false; if (CMD.throwMode) say('Tap where to throw.'); } }
  else if (k.startsWith('ab:')) cmdUseAbil(F.find((x) => x.id === +k.slice(3)));
  if (!CMD.sel.length) CMD.holdMode = false;
  cmdPanel();
}
const cmdSkillL = (L) => L.map((q) => ({ q, A: cmdAbil(q), left: cmdCdLeft(q) }));
/* the picked are out of sight: the view goes to them (not within 20 s of the player's own drag: they are looking at where to send them; ⌖ over the bar does it) */
let cmdPanT = 0; const cmdPanned = () => { if (!CMD) return; if (TK) { TK.free = true; return; } CMD.panAt = performance.now(); if (CMD.paused && !cmdPanT) cmdPanT = setTimeout(() => { cmdPanT = 0; cmdPanel(); }, 150); };   /* paused: nothing else writes the bar, and Show them belongs on it now */
function cmdSeen(q) { const p = project(q.w.x, q.w.y), r0 = cv.getBoundingClientRect(), el = $('cmdPanel'), y1 = el ? el.getBoundingClientRect().top - r0.top : VH; return p.x > 0 && p.x < VW && p.y > 70 && p.y < y1 + 10; }
function cmdShow(now) { if (!CMD) return; const L = cmdSel(); if (!L.length || L.some(cmdSeen) || (!now && performance.now() - (CMD.panAt || -1e9) < 20000)) return; const q = L.slice().sort((a, b) => cmdFit(b) - cmdFit(a))[0]; centerOn(q.w.x, q.w.y); CMD.panAt = 0; }
function cmdTap(px, py) { if (TK) return tkTap(px, py);   /* a tap on the town while command is on: a fighter picks, a zombie is attacked, the ground is walked to */
  cmdJoinAll(); const r = Math.max(26, .45 * tapTW()), body = (o) => { const p = project(o.w.x, o.w.y); return Math.hypot(px - p.x, py - (p.y - CHAR_H * TWs() * .5)); };
  const near = (L) => L.map((o) => [o, body(o)]).filter(([, d]) => d < r).sort((a, b) => a[1] - b[1]).map(([o]) => o)[0];
  if (CMD.throwMode) { cmdThrow(unproject(px, py)); cmdPanel(); return true; }   /* 3D.452: the tap is where the throw lands */
  if (CMD.holdMode && cmdSel().length) { cmdSend(unproject(px, py), true); cmdPanel(); return true; }   /* 25 Dec: the tap is the spot to hold, whoever stands on it */
  const u = near(cmdFighters().filter((q) => !insideBuilding(q))), L = cmdSel(), z0 = near(S.z.filter((q) => q.hp > 0 && !q.zoo && !q.ab)) || (ftkTap(px, py) ? S.ftk : null);
  const z = z0 && L.length && (!u || body(z0) < body(u) || CMD.sel.includes(u.id)) ? z0 : null;   /* in a scrum the zombie wins the tap over the fighter already picked */
  if (u && !z) { CMD.sel = CMD.sel.length === 1 && CMD.sel[0] === u.id ? [] : [u.id]; SFX('click'); cmdPanel(); return true; }
  if (!L.length) { say('Pick a fighter or a team first.', true); return true; }
  if (z) { const F = L.filter(cmdFit); if (F.length < L.length) say(F.length ? `${L.length - F.length} of them ${L.length - F.length > 1 ? 'are' : 'is'} too badly hurt to fight.` : L.length > 1 ? 'They are too badly hurt to fight. Use a medkit.' : `${L[0].name} is too badly hurt to fight. Use a medkit.`, true); if (!F.length) return true;
    for (const q of F) { ordFx(q.w, z.w, CMD_COL[q.cmd.tm] || CMD_COL[0], true, false, z); q.cmd.order = z; q.cmd.moveTo = null; if (q.cmd.st !== 'attack') { q.cmd.st = 'attack'; q.cmd.at = null; } q.cmd.stand = false; cmdCome(q); } CMD.mark = null; SFX('click'); floats.push({ w: { ...z.w }, t: '⚔', col: '#ff8a7a', a: 45 }); cmdPanel(); return true; }
  cmdSend(unproject(px, py), false); cmdPanel(); return true;
}
function cmdSend(t, hold) {   /* the picked walk there: to fight around it, or to hold it */
  const L = cmdSel(); if (!nearTown(t, 4)) { say('Too far from the Haven.', true); return true; } CMD.holdMode = false;
  let n = 0; L.forEach((q, i) => { let w = { x: t.x + (L.length > 1 ? ((i % 3) - 1) * .7 : 0), y: t.y + Math.floor(i / 3) * .7 }, gx = Math.floor(w.x), gy = Math.floor(w.y);
    if (!Wd.walkable(world, gx, gy)) { const c = Wd.nearestWalkable(world, gx, gy); if (!c) return; w = { x: c.x + .5, y: c.y + .5 }; }
    if (!Wd.findPath(world, tileOf(q.w), tileOf(w), false, 0)) return;   /* walled off from there */
    ordFx(q.w, w, TK ? QD.col[tkSq(q) || 0] : CMD_COL[q.cmd.tm] || CMD_COL[0]); q.cmd.moveTo = w; q.cmd.st = hold ? 'hold' : 'attack'; q.cmd.at = null; q.cmd.order = null; q.cmd.go = false; q.cmd.goT = 0; q.cmd.tries = 0; q.cmd.stand = false; cmdCome(q); n++; });
  if (n) { CMD.mark = { ...(L[0].cmd.moveTo || t) }; SFX('click'); if (hold) floats.push({ w: { ...CMD.mark }, t: '🚩 Hold here', col: '#ffe9b8', a: 60 }); } else say("They can't get there.", true);
  return true;
}
function cmdCome(q) { q.gateW = null; if (q.skipZ && q.skipZ.z === q.cmd.order) q.skipZ = null;   /* an order ends the waiting at a gate, and a zombie they gave up on a moment ago is tried again */ q.cmd.force = !cmdFit(q); if (!q.carrying && !q.rescuing && (q.fleeT > 0 || q.mode === 'hide' || q.mode === 'hiding')) cmdOut(q); }   /* an order brings them out of cover at once */
/* a led fighter's turn. true: nothing else to do this tick; false: the usual fighting and falling back carry on */
function cmdAi(s) {
  const c = s.cmd; if (!CMD || !cmdAble(s)) { delete s.cmd; return false; }
  if (LT && ldAi(s)) return true;   /* 10q-lead.js: the finger is down */ if (TK) { const r = tkAi(s); if (r != null) return r; }   /* 10r-town-stick.js */
  if (s.rescuing && !s.carrying && (s.rescuing.mode !== 'down' || !['rescueTo', 'fieldAid', 'chase', 'attack', 'recover'].includes(s.mode))) { if (s.rescuing.rescuer === s) s.rescuing.rescuer = null; s.rescuing = null; if (s.mode === 'rescueTo') enterFree(s, 0); }   /* a rescue that is over or was broken off: it kept them deaf to every order */
  const told = cmdTold(c);   /* given an order, a stance or a place: the player decides, so they are not called away to carry someone (others still are) */
  if (told) { s.noRescueT = Math.max(s.noRescueT || 0, tick + 90); if (s.mode === 'rescueTo' && s.rescuing && !s.carrying) { if (s.rescuing.rescuer === s) s.rescuing.rescuer = null; s.rescuing = null; enterFree(s, 0); } }
  if (!s.carrying && !s.rescuing && (s.fleeT > 0 || s.mode === 'hide' || s.mode === 'hiding') && s.hp > s.max * Math.max(.5, cmdBar(s) + .05) && cmdStays(s)) cmdOut(s);   /* canFight's bar, without the flee time */
  if (s.fleeT > 0 || s.carrying || s.rescuing || ['hide', 'rescueTo', 'rescueCarry', 'fieldAid'].includes(s.mode)) return false;   /* falling back hurt, or already carrying someone: that comes first */
  const fight = ['chase', 'attack', 'recover'].includes(s.mode) && s.target && s.target.hp > 0;
  if (c.moveTo) {   /* the player's order comes first: walk there, whatever is near */
    if (!c.go) { c.go = true; if (s.mode === 'chat') endChat(s); if (s.mode === 'pitch') endPitch(s); enterFree(s, 0); s.path = null; }
    s.mode = 'walk'; s.purpose = 'cmd'; s.target = null; s.why = 'Going where you sent them';
    if (LT || TK) ldShoot(s); let r = followPath(s, c.moveTo, TK ? CHASE * TKC.run : CHASE); if (r === 'fail' && dist(s.w, c.moveTo) > 1.3 && (c.tries = (c.tries || 0) + 1) <= 5) { s.path = null; r = 'moving'; }   /* somebody in the way: try again before giving the order up */ if (r === 'arrived' || r === 'fail' || ++c.goT > 2400) {   /* 40 seconds on the way is enough: they stay where they got to */ c.at = { ...s.w }; c.moveTo = null; c.go = false; s.purpose = null; s.mode = 'free'; s.stateTicks = 0; s.moving = false; if (CMD.mark && !cmdSel().some((q) => q.cmd.moveTo)) CMD.mark = null; }
    return true;
  }
  if (c.order) {   /* the zombie the player marked: kept until it is down or gone */
    const z = c.order; if (z.hp <= 0 || !(S.z.includes(z) || (z === S.ftk && ftkLive())) || zGone(z)) c.order = null;
    else if (s.skipZ && s.skipZ.z === z && s.skipZ.t > tick) { c.order = null; say(`${s.name} can't get to that one.`, true); }
    else { if (!cmdFit(s)) return false; if (!fight || s.target !== z) { engage(s, z); if (s.mode === 'chase') s.why = z === S.ftk ? 'Stopping the truck' : `Attacking the ${(zombieTypes[z.type] || zombieTypes.walker).name.toLowerCase()} you marked`; } return false; }
  }
  if (!cmdFit(s) && !c.force) return false;   /* badly hurt: to be treated, unless the player sent them somewhere after that */
  const st = c.st || 'attack', reach = rangeOf(s); let A, lim, stand, why;
  if (st === 'attack') { if (!c.at) return s.mode === 'fix' ? false : cmdReady(s); A = c.at; lim = c.lim || 6; stand = 1.2; why = 'Waiting where you sent them'; }   /* sent somewhere: they stay around it and take on what comes near */
  else if (st === 'hold') { A = c.at || (c.at = { ...s.w }); lim = reach + .5; stand = .45; why = CMD_STANCE.hold.why; }
  else { const B = Wd.BUILD; if (!c.home) { const cx = Math.floor((B.x0 + B.x1) / 2), cy = Math.floor((B.y0 + B.y1) / 2), t = Wd.walkable(world, cx, cy) ? { x: cx, y: cy } : Wd.nearestWalkable(world, cx, cy) || { x: cx, y: cy }; c.home = { x: t.x + .5 + ((s.i % 3) - 1) * .6, y: t.y + .5 + (Math.floor(s.i / 3) % 3 - 1) * .6 }; } A = c.home; lim = -1; stand = 1; why = CMD_STANCE.back.why; }
  const past = (z) => lim < 0 && wallCut(s.w, z.w);   /* Pull back: one behind a wall or a shut gate is left there */
  const inLim = (z) => (lim < 0 ? dist(z.w, s.w) <= reach + .4 && !past(z) : dist(z.w, A) <= lim);
  if (fight && st === 'hold' && dist(s.w, A) > 1.2) { s.target = null; s.path = null; s.mode = 'walk'; s.purpose = 'cmd'; s.why = why; followPath(s, A, CHASE); return true; }   /* pushed or stepped off the spot (a shooter backs away from a zombie up close): back onto it first */
  if (fight) { if (past(s.target) || (s.mode === 'chase' && !inLim(s.target) && dist(s.target.w, s.w) > reach + .4)) { s.gateW = null; s.target = null; s.mode = 'free'; s.path = null; } else return false; }
  if (canFight(s)) { let z = null, bd = 1e9; for (const q of S.z) if (q.hp > 0 && !q.zoo && !zGone(q) && q.mode !== 'appear' && inLim(q) && !(s.skipZ && s.skipZ.z === q && s.skipZ.t > tick)) { const d = dist(q.w, s.w); if (d < bd) { bd = d; z = q; } }
    if (z) { c.stand = false; engage(s, z); return false; } }
  { const th = threatOf(s); if (th && dist(th.w, s.w) <= reach + .4 && !past(th)) { c.stand = false; engage(s, th); return false; } }   /* too hurt to pick a fight, but not to hit back */
  if (dist(s.w, A) > stand) { s.mode = 'walk'; s.purpose = 'cmd'; s.target = null; s.why = why; c.stand = false; const r = followPath(s, A, CHASE); if (r === 'fail') { if (st === 'hold' || st === 'attack') c.at = { ...s.w }; else if (st === 'back') c.home = { ...s.w }; } return true; }
  s.moving = false; s.mode = 'wait'; s.purpose = null; s.stateTicks = 30; s.why = why; c.stand = true; return true;
}
/* the bar (10p-combat-bar.js): who is picked and what they do, the teams, Squad, Heal, Bomb, Pause, They fight */
function cmdLine(L) {   /* what the picked are doing now, in a few words */
  const one = (q) => { const c = q.cmd; if (!cmdFit(q) && !c.moveTo) return 'Too badly hurt to fight'; if (c.moveTo) return c.st === 'hold' ? 'Going to hold a spot' : 'Going where you sent them'; if (c.order) return c.order === S.ftk ? 'Stopping the truck' : `Attacking the ${(zombieTypes[c.order.type] || zombieTypes.walker).name.toLowerCase()} you marked`;
    return c.st === 'hold' ? 'Holding this spot' : c.st === 'back' ? 'Waiting in the middle of town' : c.at ? 'Fighting around this spot' : 'Fighting what comes close'; };
  const T = new Map(); for (const q of L) { const t = one(q); T.set(t, (T.get(t) || 0) + 1); } if (T.size === 1) return [...T.keys()][0]; const hurt = T.get('Too badly hurt to fight'); T.delete('Too badly hurt to fight'); const rest = T.size === 1 ? [...T.keys()][0] : 'Different orders'; return hurt ? `${rest} · ${hurt} too hurt` : rest; }
function cmdPanel() { if (TK) return;   /* 10r-town-stick.js draws its own */
  let el = $('cmdPanel'); if (!CMD) { if (el) el.remove(); return; } cmdJoinAll();
  if (!el) { el = document.createElement('div'); el.id = 'cmdPanel'; el.className = 'shPanel cmdPanel'; document.body.appendChild(el); el.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { e.stopPropagation(); cmdCall(b.dataset.c); } }); }
  const F = cmdFighters(), L = cmdSel(), exN = cmdExN(), all = L.length > 1 && L.length === F.length, tm = [0, 1].find((i) => { const T = cmdTeam(i); return T.length && T.length === L.length && T.every((q) => CMD.sel.includes(q.id)); });
  let card = ''; if (L.length && !CMD.list) { const st = L.every((q) => (q.cmd.st || 'attack') === (L[0].cmd.st || 'attack')) ? L[0].cmd.st || 'attack' : '', hurt = L.filter((q) => q.hp < q.max).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
    card = cbCard({ name: L.length === 1 ? L[0].name : all ? 'Everyone' : tm != null ? 'Team ' + 'AB'[tm] : `${L.length} picked`, one: L.length === 1 ? L[0] : null, line: cmdLine(L),
      orders: Object.entries(CMD_STANCE).map(([k, s]) => (k === 'hold' ? cbB('hold', s.icon, CMD.holdMode ? 'Tap a spot' : s.name, { on: st === k && !CMD.holdMode, cls: CMD.holdMode ? 'amber' : '' }) : cbB('set:' + k, s.icon, s.name, { on: st === k && !CMD.holdMode }))).join(''),
      skills: cbSkills(cmdSkillL(L)) + (hurt ? cbB('med:sel', cbMedIcon(), 'Heal ' + hurt.name.split(' ')[0], { dis: medkits() < 1 }) : '') }); }
  const list = CMD.list ? `<div class="shList"><div class="shLHead"><b>Squad</b><small class="shPairTip">Tap a letter to change team</small><button data-c="all">${all ? 'Let go' : 'Pick all'}</button><button data-c="list" class="x" aria-label="Close">✕</button></div>${F.map((q) => cbRow({ q, job: q.job, team: 'AB'[q.cmd.tm], col: CMD_COL[q.cmd.tm], tip: 'Change team', sel: CMD.sel.includes(q.id), A: cmdAbil(q), left: cmdCdLeft(q) })).join('')}</div>` : '';
  const chip = (i) => { const T = cmdTeam(i); if (!T.length) return ''; const ok = T.filter(cmdFit).length, h = T.length - ok; return `<button data-c="team:${i}" class="shT ${tm === i ? 'on' : ''}" style="--tc:${CMD_COL[i]}"><b>${'AB'[i]}</b><span><i><u data-k="w">${T.length === 1 ? esc(T[0].name.split(' ')[0]) + (h ? ' <span class="hurt">hurt</span>' : '') : `${ok ? ok + ' ready' : ''}${ok && h ? ' ' : ''}${h ? `<span class="hurt">${h} hurt</span>` : ''}`}</u><em><b data-k="t" style="width:${Math.round(T.reduce((a, q) => a + Math.max(0, q.hp / q.max), 0) / T.length * 100)}%"></b></em></i></span></button>`; };
  cbPut(el, 'top', L.length && !L.some(cmdSeen) ? `<div class="cbTop"><i></i>${cbB('follow', '⌖', 'Show them')}</div>` : '');
  cbPut(el, 'main', list || card);
  cbPut(el, 'teams', CMD.list ? '' : `<div class="shTeams">${chip(0)}${chip(1)}${F.length > 1 ? `<button data-c="all" class="shT all ${all ? 'on' : ''}"><b>All</b></button>` : ''}</div>`);
  cbPut(el, 'bar', `<div class="shBtns cbBar">${cbB('list', '👥', 'Squad', { on: !!CMD.list })}${cbB('med', cbMedIcon(), 'Heal', { n: medkits(), dis: medkits() < 1 })}${cbB('throw', '💣', 'Bomb', { n: exN, dis: !exN, cls: CMD.throwMode ? 'amber' : '' })}${cbPause(CMD.paused)}${cbB('back', '👍', 'They fight', { cls: 'cmdBack', title: 'They fight on their own again' })}</div>`);
  document.documentElement.style.setProperty('--cmdH', Math.round((innerHeight - el.getBoundingClientRect().top + 8) / (typeof UI_U === 'number' && UI_U > 0 ? UI_U : 1)) + 'px');   /* 3D.452: the line of text ("Tap where to throw.") sits above the bar, not under it */
}
/* 3D.532 (W320; owner, 15 Dec: "B: dot trail"): an order shows once and fades: small dots in the team's colour run from the fighter to the target, ending in a
   mark on the ground (a red one under the zombie for an attack order). Used by Take command in town and by the stronghold and raid squads' tap to walk.
   Owner, 22 Dec ("it seems to be just like paste on top of it", "make it seems like it's on the ground"; the rings "just so huge"): the dots, the marks and the
   rings under led fighters are painted on the 3D ground (render3d.js, syncOrders), so people, props and walls cover them; the dots follow the way the
   fighter will really walk; the rings are the width of the fighter's feet. This file only says what to paint (ordMarks). */
const ORD_FX = [], ORD_LIFE = 1.15, ORD_RED = '#E0482F', ORD_STEP = .36;
function ordStepOk(sh, a, b) { return sh ? !!shOpen(b.x, b.y, 'u') : Wd.walkable(world, b.x, b.y) && Wd.stepOk(world, a.x, a.y, b.x, b.y); }
function ordClear(sh, p, q) {   /* a straight line on open ground, tile by tile */
  const cell = sh ? shCell : tileOf, n = Math.max(1, Math.ceil(dist(p, q) / .08)); let c = cell(p);
  for (let i = 1; i <= n; i++) { const d = cell({ x: p.x + (q.x - p.x) * i / n, y: p.y + (q.y - p.y) * i / n }); if (d.x === c.x && d.y === c.y) continue;
    if (d.x !== c.x && d.y !== c.y) { const m = { x: d.x, y: c.y }, k = { x: c.x, y: d.y }; if (!ordStepOk(sh, c, m) || !ordStepOk(sh, m, d) || !ordStepOk(sh, c, k) || !ordStepOk(sh, k, d)) return false; }
    else if (!ordStepOk(sh, c, d)) return false; c = d; }
  return true; }
function ordRoute(from, to, sh) {   /* the way there: the walkers' own path, pulled straight where the ground is open, its corners rounded; null when there is none */
  let P; if (sh) P = shPath(from, to, 'u'); else { const q = Wd.findPath(world, tileOf(from), tileOf(to), false, 0); P = q && q.map((t) => ({ x: t.x + .5, y: t.y + .5 })); if (P) { P.pop(); P.push({ x: to.x, y: to.y }); } }
  if (!P) return null; P = [{ x: from.x, y: from.y }, ...P]; const out = [P[0]];
  for (let i = 0; i < P.length - 1;) { let j = P.length - 1; while (j > i + 1 && !ordClear(sh, P[i], P[j])) j--; out.push(P[j]); i = j; }
  let R = out; for (let r = 0; r < 2 && R.length > 2; r++) { const N = [R[0]]; for (let i = 1; i < R.length - 1; i++) for (const [o, k] of [[R[i - 1], .25], [R[i + 1], .25]]) N.push({ x: R[i].x + (o.x - R[i].x) * k, y: R[i].y + (o.y - R[i].y) * k }); N.push(R[R.length - 1]); R = N; }
  return R; }
function ordDots(R, end) {   /* evenly spaced dots along the way, clear of the fighter's feet and of the mark at the end */
  const L = []; let len = 0; for (let i = 1; i < R.length; i++) len += dist(R[i - 1], R[i]);
  const room = len - .34 - end; if (room <= 0) return L; const n = Math.min(40, Math.floor(room / ORD_STEP) + 1), gap = n > 1 ? room / (n - 1) : 0; let i = 1, at = 0;
  for (let k = 0; k < n; k++) { const d = .34 + gap * k; while (i < R.length - 1 && at + dist(R[i - 1], R[i]) < d) { at += dist(R[i - 1], R[i]); i++; } const l = dist(R[i - 1], R[i]) || 1, f = Math.min(1, (d - at) / l); L.push({ x: R[i - 1].x + (R[i].x - R[i - 1].x) * f, y: R[i - 1].y + (R[i].y - R[i - 1].y) * f }); }
  return L; }
function ordFx(from, to, col, atk, sh, z) { if (!from || !to) return; const R = ordRoute(from, to, !!sh); ORD_FX.push({ t0: performance.now(), F: { x: from.x, y: from.y }, T: { x: to.x, y: to.y }, z, col, atk: !!atk, sh: !!sh, dots: R ? ordDots(R, atk ? .34 : .26) : [] }); if (ORD_FX.length > 24) ORD_FX.shift(); }
function ordMarks() {   /* what lies on the ground this frame: { k: dot | ring | aim, x, y, r (tiles), col, a }; asked for by the 3D view */
  const now = performance.now(), sh = !!(S.sh && S.sh.view), out = [], cl = (v) => Math.max(0, Math.min(1, v)); for (let i = ORD_FX.length - 1; i >= 0; i--) if ((now - ORD_FX[i].t0) / 1000 > ORD_LIFE) ORD_FX.splice(i, 1);
  if (!sh && TK) tkRings(out); else if (!sh && CMD) for (const q of cmdFighters()) { if (!q.cmd || insideBuilding(q)) continue; const on = CMD.sel.includes(q.id); out.push({ k: 'ring', x: q.w.x, y: q.w.y, r: on ? .19 : .165, col: on ? '#c6f24e' : CMD_COL[q.cmd.tm] || CMD_COL[0], a: on ? .9 : .5 }); }
  for (const o of ORD_FX) { if (o.sh !== sh) continue; const t = (now - o.t0) / 1000, col = o.atk && !TK ? ORD_RED : o.col, N = o.dots.length;
    o.dots.forEach((d, i) => { const ap = .4 * i / N, a = t < ap ? 0 : cl((t - ap) / .08) * cl(1 - (t - ap - .25) / .45); if (a > 0) out.push({ k: 'dot', x: d.x, y: d.y, r: .06, col, a: a * .92 }); });
    const a = t < .35 ? cl(t / .15) : cl(1 - (t - .7) / .4); const at = o.z && o.z.w && o.z.hp > 0 ? o.z.w : o.T; if (a > 0) out.push({ k: o.atk ? 'aim' : 'ring', x: at.x, y: at.y, r: (o.atk ? .27 : .18) * (1 + .4 * cl(1 - t / .22)), col, a: a * .9 }); }
  return out; }
/* on the town: the team's letter by every led fighter's feet and their stance (the ring under them is on the ground, ordMarks) */
function drawCmd() {
  if (!CMD) return; if (TK) { tkDraw(); return; } ldRing(); ldArrow(); const tw = TWs(), u = hudU(); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const q of cmdFighters()) { if (!q.cmd || insideBuilding(q)) continue; const p = project(q.w.x, q.w.y), col = CMD_COL[q.cmd.tm] || CMD_COL[0], bx = p.x + .16 * tw + 2 * u, by = p.y + .07 * tw;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx, by, 6 * u, 0, 7); ctx.fill(); ctx.fillStyle = '#111'; ctx.font = `800 ${Math.round(8.5 * u)}px system-ui, sans-serif`; ctx.fillText('AB'[q.cmd.tm] || 'A', bx, by + .5);
    if (q.cmd.st && q.cmd.st !== 'attack') { ctx.font = `600 ${Math.round(12 * u)}px system-ui, sans-serif`; ctx.fillStyle = '#fff'; ctx.fillText(CMD_STANCE[q.cmd.st].icon, p.x - .19 * tw - 6 * u, by); } }
  if (CMD.paused) { ctx.textBaseline = 'alphabetic'; cbPaused(shBotY() - 112, true); }
  ctx.restore();
}
