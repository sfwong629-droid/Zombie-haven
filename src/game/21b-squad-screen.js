/* ---------------- 26 Dec: the squad screen (Sik Fai, on the card "Pick a squad screen to build": "A: faces in a row") ----------------
   Phone look only; the Glass look keeps the old list. The squad as faces, a sign for what each one does, what is missing, Pick for me, and up to three saved squads.
   A role is what the game really does with them: a Medic patches people up, a Scavenger opens locks faster and counts for a trip's loot, a Guard or a Police Officer
   fights with what they hold, and a Worker (shown by their job) hits half as hard (TUNE.nfDmg). A Scavenger hits as hard as a fighter, so one with a gun or a bow counts as a shooter too.
   Pick for me goes by the place. In about 350 test fights (project files: squad-makeup-dec26) one of each kind was the worst squad in a stronghold and fronts with
   shooters among the best, so a fight gets those two in equal parts and a medic as the fifth (the town's only one too: the picture Sik Fai chose has them in it); a supply trip gets one of each kind (each kind adds to the loot: expPreview). */
const SQ_ROLE = { Front: ['shield', '#8fc7ff'], Shooter: ['target', '#ffb36b'], Medic: ['medic', '#ff9d9d'], Scout: ['search', '#a8e08a'], Worker: ['worker', '#c9cdd2'] }, SQ_MAX = 3;
const sqRole = (s) => (s.job === 'Medic' ? 'Medic' : s.job === 'Scavenger' ? 'Scout' : !['Guard', 'Police Officer'].includes(s.job) ? 'Worker' : weaponOf(s).ranged ? 'Shooter' : 'Front');
const sqFight = (dest) => !!SH_DEFS[dest];
const sqShoots = (s) => isFighter(s) && !!weaponOf(s).ranged, sqWant = (cap) => Math.max(1, Math.floor((cap - (cap >= 5 ? 1 : 0)) / 2));   /* shooters a fight wants */
const sqKeep = (ids) => { const last = (S.shOrder || []).slice(0, ids.length); return ids.length && ids.every((id) => last.includes(id)) ? last : ids; };   /* the same people keep the teams they last fought in */
function sqPick(dest) {   /* the ids, in the order of the teams: a front and a shooter in each pair */
  if (!sqFight(dest)) return expAutoSquad().map((q) => q.id);
  const lim = Math.max(0, Math.min(expMax(), S.sv.length - EXP_HOME_MIN)), by = {}; for (const q of S.sv.filter((s) => expEligible(s) && (s.job === 'Medic' || !expKey(s))).sort((a, b) => expClean(a) - expClean(b) || shPower([b]) - shPower([a]))) (by[sqRole(q)] ||= []).push(q);
  const F = by.Front || [], bow = (by.Scout || []).filter(sqShoots), H = (by.Shooter || []).concat(bow), med = lim >= 5 && by.Medic ? 1 : 0, n = lim - med; let h = Math.min(H.length, Math.ceil(n / 2)); const f = Math.min(F.length, n - h); h = Math.min(H.length, n - f);
  const out = []; for (let i = 0; i < Math.max(f, h); i++) { if (i < f) out.push(F[i]); if (i < h) out.push(H[i]); }
  for (const q of (by.Scout || [])) if (out.length < n && !out.includes(q)) out.push(q);
  for (const q of (by.Medic || [])) if (out.length < lim && (med || !expKey(q))) out.push(q);   /* a squad of four leaves an only medic at home */
  if (out.length < 3) for (const q of expAutoSquad()) if (out.length < Math.min(3, lim) && !out.includes(q)) out.push(q);   /* a small town: whoever can, as before */
  /* 27 Dec playtest: a town short of fighters was sent to a stronghold with empty places and too little power. The strongest others fill up, only until the place's power is met */
  const rc = shRecNow(dest), low = () => out.length < lim && shPower(out) < rc; for (const q of Object.values(by).flat().sort((a, b) => expClean(a) - expClean(b) || shPower([b]) - shPower([a]))) if (low() && !out.includes(q) && !expKey(q)) out.push(q);
  return sqKeep(out.map((q) => q.id));
}
function sqNeed(dest, ms) {   /* [words, all well]: only what somebody at home could fill (two always stay there), and what a fight cannot do without */
  if (!ms.length) return ['', false]; const n = (k) => ms.filter((q) => sqRole(q) === k).length, free = S.sv.filter((q) => !ms.includes(q) && expEligible(q) && !expKey(q)), home = (k) => free.some((q) => sqRole(q) === k);
  if (sqFight(dest)) { const cap = expMax(), h = ms.filter(sqShoots).length, w = sqWant(cap), room = Math.min(cap - ms.length, S.sv.length - EXP_HOME_MIN - ms.length), arms = free.filter(isFighter).length, more = S.sv.length - EXP_HOME_MIN > ms.length; if (!h) return ['No shooter', false];
    if (h < w && more && free.some(sqShoots)) return [`${w - h} more shooter${w - h > 1 ? 's' : ''}`, false]; if (!n('Front') && more && home('Front')) return ['No front', false];
    const med = !n('Medic') && Math.min(cap, S.sv.length - EXP_HOME_MIN) >= 5 && S.sv.some((q) => q.job === 'Medic' && !ms.includes(q) && expEligible(q)) ? 1 : 0;   /* as Pick for me: a fight with five places keeps one for a medic, the town's only one too */
    if (room > med && arms) return [`Room for ${Math.min(room - med, arms)} more`, false]; if (n('Worker') && arms) return ['Swap in fighters', false]; if (med) return ['No medic', false];
    const pw = shPower(ms), rc = shRecNow(dest); return pw < rc * .85 ? ['Low power', false] : pw < rc ? ['A bit weak', false] : ['Good squad', true]; }
  if (!ms.some(isFighter)) return ['No fighter', false]; if (S.sv.length - EXP_HOME_MIN > ms.length) for (const k of ['Medic', 'Scout']) if (!n(k) && home(k)) return ['No ' + k.toLowerCase(), false];
  return ['Good mix', true];
}
/* ---- saved squads: S.squads = [{ n: name, ids }]. Somebody who left, or is hurt today, is only skipped, never taken out of it ---- */
const sqCan = (o) => o.ids.filter((id) => S.sv.some((q) => q.id === id && expEligible(q))).slice(0, expMax());
const sqSame = (a, b) => a.length > 0 && a.length === b.length && a.every((id) => b.includes(id));
function sqSave(dest, ids) {
  const L = (S.squads ||= []); if (!ids.length) return; if (L.length >= SQ_MAX) { expSel.sqFull = true; expMsg('Remove one first'); return; }
  const w = sqFight(dest) ? 'Fights' : 'Supplies'; let n = w; for (let i = 2; L.some((o) => o.n === n); i++) n = w + ' ' + i; L.push({ n, ids: ids.slice() }); saveGame();
}
function sqLoad(o) {
  const L = sqCan(o), out = o.ids.map((id) => S.sv.find((q) => q.id === id)).filter((q) => q && !expEligible(q)); if (!L.length) { expMsg('Nobody in it can go now'); return; }
  expSel.ids = L; expMsg.t = ''; const over = o.ids.filter((id) => S.sv.some((q) => q.id === id)).length - out.length > L.length;   /* somebody who died or left is not 'too many' */
  if (out.length) expMsg(`${out.map((q) => q.name).join(', ')} can’t go`); else if (over) expMsg(`Only ${expMax()} can go`);
}
const sqTeams = (ids) => { S.shOrder = [...ids, ...(S.shOrder || []).filter((id) => !ids.includes(id))]; };   /* the pairs on the screen are the teams in the fight (startStronghold sorts by it) */
/* ---- the screen ---- */
const sqVar = (s) => `--rc:${SQ_ROLE[sqRole(s)][1]}`;
function sqSlot(q) {
  if (!q) return '<button class="sqS" data-sqadd="1" aria-label="Add someone"><span class="sqE">+</span><span class="sqN">&nbsp;</span></button>';
  return `<button class="sqS" data-s="${q.id}" aria-label="${esc(q.name)}, ${sqRole(q)}. Tap to take out"><span class="sqF" style="${sqVar(q)}">${pplFace(q)}<em>${vmIc(SQ_ROLE[sqRole(q)][0], 16)}</em></span><span class="sqN">${esc(q.name)}</span></button>`; }
function sqHtml(d, dest, ids, members, pv, lootTxt, prz) {
  const st = sqFight(dest), cap = expMax(), sl = [...members, ...Array(Math.max(0, cap - members.length)).fill(null)], need = sqNeed(dest, members), why = expPreWhy(ids), ld = expSel.force ? null : (S.leads || []).find((l) => l.id === expSel.lead);
  let pairs = ''; for (let i = 0; i < sl.length; i += 2) { const p = sl.slice(i, i + 2); pairs += `<div class="sqP" style="flex-grow:${p.length}"><div class="sqR">${p.map(sqSlot).join('')}</div>${st ? `<i>${String.fromCharCode(65 + i / 2)}</i>` : ''}</div>`; }
  const pw = st ? shPower(members) : 0, rc = st ? shRecNow(dest) : 0, sub = ld ? `${EXP_RISK[expSel.risk].label} risk · ${Math.max(1, Math.round(ld.untilH - nowH()))} h left` : '';
  const full = expSel.sqFull, del = expSel.sqDel; expSel.sqFull = false; expSel.sqDel = null;   /* no place for a fourth: every saved squad shows its ✕ once, and the one just made is not lost */
  const same = (S.squads || []).map((o) => sqSame(sqCan(o), ids)), at = same[expSel.sqAt] ? expSel.sqAt : same.indexOf(true);   /* two can come down to the same people: one is lit */
  const saved = (S.squads || []).map((o, i) => { const L = sqCan(o), on = i === at; if (i === del) return `<span class="sqC del"><button class="sqX" data-sqy="${i}">Remove?</button></span>`; return `<span class="sqC${on ? ' on' : ''}${L.length ? '' : ' no'}"><button data-sq="${i}">${esc(o.n)}</button>${on || full || !L.length ? `<button class="sqX" data-sqx="${i}" aria-label="Remove ${esc(o.n)}">✕</button>` : ''}</span>`; }).join(''), isSaved = at >= 0;
  const miss = need[1] ? '' : /shooter/.test(need[0]) ? 'Shooter' : /medic/.test(need[0]) ? 'Medic' : /scout/.test(need[0]) ? 'Scout' : '', RK = ['Front', 'Shooter', 'Scout', 'Medic', 'Worker'], fits = (q) => +(miss === 'Shooter' ? sqShoots(q) : sqRole(q) === miss);
  const rest = S.sv.filter((q) => !ids.includes(q.id)).sort((a, b) => expEligible(b) - expEligible(a) || fits(b) - fits(a) || (st ? (sqRole(a) === 'Worker') - (sqRole(b) === 'Worker') : 0) || (b.l || 1) - (a.l || 1) || RK.indexOf(sqRole(a)) - RK.indexOf(sqRole(b)));
  return `<div id="sqAll"><div class="card expTop sqTop">${prz ? pzRow(prz, 'big') : ''}<div class="sqH"><b>${esc(d.name)}${sub ? `<small>${sub}</small>` : ''}</b>${st ? `<span class="sqPw" style="color:${pw >= rc ? '#9be28a' : pw >= rc * .85 ? '#ffb36b' : '#ff8a7a'}">${pw}<small> / ${rc} power</small></span>` : `<span class="sqPw">${ids.length}<small> / ${cap}</small></span>`}</div>`
    + `<div class="sqL${cap > 6 ? ' two' : ''}">${pairs}</div><div class="sqW"><span id="expWhy" class="${why || !need[1] ? '' : 'good'}">${esc(why || need[0])}</span><button class="act" id="sqPick">Pick for me</button></div>`
    + `<button class="act go" id="expGo" ${ids.length ? '' : 'disabled'}>${st ? 'Enter' : `Send squad · ${expGoHrs()}`}</button>`
    + `${vehCard()}${d.raid ? '<div class="etLine sm">Break in, take what you can, leave by the gate</div>' : ''}${st ? shVisitLine(dest) + shCardLine(dest) : ''}<div class="etLine"><span class="etK">Cost</span> 🥕${pv.need} 💧${pv.need}${pv.short ? ' <span style="color:var(--bad)">(short: riskier)</span>' : ''}</div><div class="etLine"><span class="etK">${prz ? 'Also' : 'Loot'}</span> ${lootTxt || '×' + pv.mult.toFixed(1)}</div>${st ? '' : tripCheck(dest, expSel.risk, members, pv)}</div>`
    + `<div class="sqSv">${saved}${ids.length && !isSaved && !full ? `<button class="sqAdd" id="sqSave" aria-label="Save squad">${saved && S.squads.length > 1 ? '+' : '+ Save'}</button>` : ''}</div>`
    + `<div class="sqLs" id="sqLs">${rest.map((q) => { const ok = expEligible(q), w = q.eq && q.eq.weapon; return `<button class="sqQ${ok ? '' : ' off'}" data-s="${q.id}" style="${sqVar(q)}">${pplFace(q)}<span class="n">${esc(q.name)}<small>${ok ? (sqRole(q) === 'Worker' ? q.job : sqRole(q)) + (expClean(q) ? ' · cleaning up' : '') : esc((expBlock(q) || 'busy').replace(/^./, (c) => c.toUpperCase()))}</small></span>${w ? itemIcon(w, 'weapon') : ''}<span class="l">Lv ${q.l || 1}</span><i>+</i></button>`; }).join('')}</div></div>`;
}
/* What comes under the finger after a redraw is not what was tapped, so the second half of a double tap (the same spot, soon after) does nothing; Go and ✕ wait
   a little longer. Two quick taps on two people both count. sqT: when this screen was last drawn, for whatever reason; sqP: where the last tap was. */
let sqT = 0, sqP = null, sqWas = [];   /* sqWas: where everybody was before the last redraw. The first of two quick taps moves the others up a place: the second still means who was there */
document.addEventListener('click', (e) => { if (!e.detail) return; const p = sqP, t = e.target; sqP = { x: e.clientX, y: e.clientY }; if (!p || !t.closest || !t.closest('#sqAll')) return;
  if (Math.hypot(p.x - sqP.x, p.y - sqP.y) > 28) { const w = e.timeStamp - sqT < 350 && sqWas.find((o) => e.clientX >= o.l && e.clientX <= o.r && e.clientY >= o.t && e.clientY <= o.b), b = t.closest('[data-s]'); if (!w || (b && b.dataset.s === w.id)) return;
    e.stopPropagation(); e.preventDefault(); const q = document.querySelector(`#sqAll [data-s="${w.id}"]`); if (q) q.click(); return; }
  if (e.timeStamp - sqT < (t.closest('#expGo, .sqX') ? 700 : 300)) { e.stopPropagation(); e.preventDefault(); } }, true);
const sqAgain = (keep) => { const ib = $('ib'), y = ib.scrollTop, was = [...ib.querySelectorAll('#sqAll [data-s]')].map((b) => { const o = b.getBoundingClientRect(); return { id: b.dataset.s, l: o.left, r: o.right, t: o.top, b: o.bottom }; }); showExpedition(); sqWas = was; if (keep && $('sqAll')) ib.scrollTop = y; };   /* showPanel goes to the top; adding people from the list, or picking a vehicle, stays where it was */
function sqLine() {   /* a refusal has been up for its five seconds: back to what is missing */
  const e = $('sqAll') && $('expWhy'); if (!e || (expMsg.t && performance.now() - expMsg.at < 5000)) return; const ms = (expSel.ids || []).map((id) => S.sv.find((q) => q.id === id)).filter(Boolean), why = expPreWhy(expSel.ids || []), need = sqNeed(expSel.dest, ms);
  e.textContent = why || need[0]; e.className = why || !need[1] ? '' : 'good';
}
function sqWire(dest, ids) {
  const pk = $('sqPick'), sv = $('sqSave'), all = (k, f) => $('ib').querySelectorAll(`[data-${k}]`).forEach((b) => { b.onclick = () => f(+b.dataset[k], b); });
  sqT = performance.now(); sqWas = [];
  pk.onclick = () => { expSel.ids = sqPick(dest); expMsg.t = ''; sqAgain(); }; if (sv) sv.onclick = () => { sqSave(dest, ids); sqAgain((S.squads || []).some((o) => sqSame(o.ids, ids))); };
  all('sq', (i) => { expSel.sqAt = i; sqLoad(S.squads[i]); sqAgain(); }); all('sqx', (i) => { expSel.sqDel = i; sqAgain(true); }); all('sqy', (i) => { S.squads.splice(i, 1); expSel.sqAt = null; saveGame(); sqAgain(true); });
  all('sqadd', () => $('sqLs').scrollIntoView({ block: 'start', behavior: 'smooth' }));
}
