/* ---------------- 26 Dec: the squad screen (Sik Fai, on the card "Pick a squad screen to build": "A: faces in a row") ----------------
   Phone look only; the Glass look keeps the old list. The squad as faces, a sign for what each one does, what is missing, Pick for me, and up to three saved squads.
   A role is what the game really does with them: a Medic patches people up, a Scavenger opens locks faster and counts for a trip's loot, a Guard or a Police Officer
   fights with what they hold, and everybody else hits half as hard (TUNE.nfDmg).
   Pick for me goes by the place. In about 350 test fights (project files: squad-makeup-dec26) one of each kind was the worst squad in a stronghold and fronts with
   shooters among the best, so a fight gets those two in equal parts and a medic as the fifth (the town's only one too: the picture Sik Fai chose has them in it); a supply trip gets one of each kind (each kind adds to the loot: expPreview). */
const SQ_ROLE = { Front: ['shield', '#8fc7ff'], Shooter: ['target', '#ffb36b'], Medic: ['medic', '#ff9d9d'], Scout: ['search', '#a8e08a'], Worker: ['worker', '#c9cdd2'] }, SQ_MAX = 3;
const sqRole = (s) => (s.job === 'Medic' ? 'Medic' : s.job === 'Scavenger' ? 'Scout' : !['Guard', 'Police Officer'].includes(s.job) ? 'Worker' : weaponOf(s).ranged ? 'Shooter' : 'Front');
const sqFight = (dest) => !!SH_DEFS[dest];
const sqWant = (cap) => Math.max(1, Math.floor(Math.min(cap, 4) / 2));   /* shooters a fight wants */
function sqPick(dest) {   /* the ids, in the order of the teams: a front and a shooter in each pair */
  if (!sqFight(dest)) return expAutoSquad().map((q) => q.id);
  const lim = Math.max(0, Math.min(expMax(), S.sv.length - EXP_HOME_MIN)), by = {}; for (const q of S.sv.filter((s) => expEligible(s) && (s.job === 'Medic' || !expKey(s))).sort((a, b) => shPower([b]) - shPower([a]))) (by[sqRole(q)] ||= []).push(q);
  const F = by.Front || [], H = by.Shooter || [], med = lim >= 5 && by.Medic ? 1 : 0, n = lim - med; let h = Math.min(H.length, Math.ceil(n / 2)); const f = Math.min(F.length, n - h); h = Math.min(H.length, n - f);
  const out = []; for (let i = 0; i < Math.max(f, h); i++) { if (i < f) out.push(F[i]); if (i < h) out.push(H[i]); }
  for (const q of (by.Scout || [])) if (out.length < n) out.push(q);
  if (by.Medic) for (const q of by.Medic) if (out.length < Math.max(n, lim >= 5 ? n + 1 : 0)) out.push(q);
  if (out.length < 3) for (const q of expAutoSquad()) if (out.length < Math.min(3, lim) && !out.includes(q)) out.push(q);   /* a small town: whoever can, as before */
  return out.map((q) => q.id);
}
function sqNeed(dest, ms) {   /* [words, all well]: only what somebody at home could fill, and what a fight cannot do without */
  if (!ms.length) return ['', false]; const n = (k) => ms.filter((q) => sqRole(q) === k).length, home = (k) => S.sv.some((q) => !ms.includes(q) && expEligible(q) && !expKey(q) && sqRole(q) === k);
  if (sqFight(dest)) { const h = n('Shooter'), w = sqWant(expMax()); if (!h) return ['No shooter', false]; if (h < w && home('Shooter')) return [`${w - h} more shooter${w - h > 1 ? 's' : ''}`, false]; return ['Good mix', true]; }
  if (!n('Front') && !n('Shooter') && (home('Front') || home('Shooter'))) return ['No fighter', false]; for (const k of ['Medic', 'Scout']) if (!n(k) && home(k)) return ['No ' + k.toLowerCase(), false];
  return ['Good mix', true];
}
/* ---- saved squads: S.squads = [{ n: name, ids }]. Somebody who left, or is hurt today, is only skipped, never taken out of it ---- */
const sqCan = (o) => { const L = o.ids.filter((id) => S.sv.some((q) => q.id === id && expEligible(q))).slice(0, expMax()), last = (S.shOrder || []).slice(0, L.length); return L.length && L.every((id) => last.includes(id)) ? last : L; };   /* the same people keep the teams they last fought in */
const sqSame = (a, b) => a.length > 0 && a.length === b.length && a.every((id) => b.includes(id));
function sqSave(dest, ids) {
  const L = (S.squads ||= []); if (!ids.length) return; if (L.length >= SQ_MAX) { expMsg('Remove a saved squad first'); return; }
  const w = sqFight(dest) ? 'Fights' : 'Supplies'; let n = w; for (let i = 2; L.some((o) => o.n === n); i++) n = w + ' ' + i; L.push({ n, ids: ids.slice() }); saveGame();
}
function sqLoad(o) {
  const L = sqCan(o), out = o.ids.map((id) => S.sv.find((q) => q.id === id)).filter((q) => q && !expEligible(q)); if (!L.length) { expMsg('Nobody in it can go now'); return; }
  expSel.ids = L; expMsg.t = ''; const over = o.ids.length - out.length - L.length > 0 && L.length === expMax();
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
  const saved = (S.squads || []).map((o, i) => { const L = sqCan(o), on = sqSame(L, ids); return `<span class="sqC${on ? ' on' : ''}${L.length ? '' : ' no'}"><button data-sq="${i}">${esc(o.n)}</button>${on ? `<button class="sqX" data-sqx="${i}" aria-label="Remove ${esc(o.n)}">✕</button>` : ''}</span>`; }).join(''), isSaved = (S.squads || []).some((o) => sqSame(sqCan(o), ids));
  const miss = need[1] ? '' : /shooter/.test(need[0]) ? 'Shooter' : /medic/.test(need[0]) ? 'Medic' : /scout/.test(need[0]) ? 'Scout' : '', RK = ['Front', 'Shooter', 'Scout', 'Medic', 'Worker'];
  const rest = S.sv.filter((q) => !ids.includes(q.id)).sort((a, b) => expEligible(b) - expEligible(a) || (sqRole(b) === miss) - (sqRole(a) === miss) || (st ? (sqRole(a) === 'Worker') - (sqRole(b) === 'Worker') : 0) || (b.l || 1) - (a.l || 1) || RK.indexOf(sqRole(a)) - RK.indexOf(sqRole(b)));
  return `<div class="card expTop sqTop">${prz ? pzRow(prz, 'big') : ''}<div class="sqH"><b>${esc(d.name)}${sub ? `<small>${sub}</small>` : ''}</b>${st ? `<span class="sqPw" style="color:${pw >= rc ? '#9be28a' : pw >= rc * .85 ? '#ffb36b' : '#ff8a7a'}">${pw}<small> / ${rc} power</small></span>` : `<span class="sqPw">${ids.length}<small> / ${cap}</small></span>`}</div>`
    + `<div class="sqL${cap > 6 ? ' two' : ''}">${pairs}</div><div class="sqW"><span id="expWhy" class="${why || !need[1] ? '' : 'good'}">${esc(why || need[0])}</span><button class="act" id="sqPick">Pick for me</button></div>`
    + `<button class="act go" id="expGo" ${ids.length ? '' : 'disabled'}>${st ? 'Enter' : `Send squad · ${expHrs(expSel.risk)} h`}</button>`
    + `${vehCard()}${d.raid ? '<div class="etLine sm">Break in, take what you can, leave by the gate</div>' : ''}${st ? shVisitLine(dest) + shCardLine(dest) : ''}<div class="etLine"><span class="etK">Cost</span> 🥕${pv.need} 💧${pv.need}${pv.short ? ' <span style="color:var(--bad)">(short: riskier)</span>' : ''}</div><div class="etLine"><span class="etK">${prz ? 'Also' : 'Loot'}</span> ${lootTxt || '×' + pv.mult.toFixed(1)}</div>${st ? '' : tripCheck(dest, expSel.risk, members, pv)}</div>`
    + `<div class="sqSv">${saved}${ids.length && !isSaved ? '<button class="sqAdd" id="sqSave">+ Save</button>' : ''}</div>`
    + `<div class="sqLs" id="sqLs">${rest.map((q) => { const ok = expEligible(q), w = q.eq && q.eq.weapon; return `<button class="sqQ${ok ? '' : ' off'}" data-s="${q.id}" style="${sqVar(q)}">${pplFace(q)}<span class="n">${esc(q.name)}<small>${ok ? sqRole(q) : esc((expBlock(q) || 'busy').replace(/^./, (c) => c.toUpperCase()))}</small></span>${w ? itemIcon(w, 'weapon') : ''}<span class="l">Lv ${q.l || 1}</span><i>+</i></button>`; }).join('')}</div>`;
}
function sqWire(dest, ids) {
  const again = () => showExpedition(), pk = $('sqPick'), sv = $('sqSave');
  pk.onclick = () => { expSel.ids = sqPick(dest); expMsg.t = ''; again(); }; if (sv) sv.onclick = () => { sqSave(dest, ids); again(); };
  $('ib').querySelectorAll('[data-sq]').forEach((b) => { b.onclick = () => { sqLoad(S.squads[+b.dataset.sq]); again(); }; });
  $('ib').querySelectorAll('[data-sqx]').forEach((b) => { b.onclick = () => { S.squads.splice(+b.dataset.sqx, 1); saveGame(); again(); }; });
  $('ib').querySelectorAll('[data-sqadd]').forEach((b) => { b.onclick = () => $('sqLs').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
}
