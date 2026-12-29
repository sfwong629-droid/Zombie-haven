/* ---- Quarantine saves you, then wants your guns (Sik Fai, 29 Dec: "Quarantine command should be helping the surivior outside in the dark. Maybe they are asking for Marshall law or take away their guns?",
   "if u refer and fight them back, they wouldn't come help you"; on the pictures: "Yes, build it all"; 15-STRONGHOLDS.md section 23).
   On a bad night (many of yours down, the dead still in town) their truck drives in and soldiers fight beside you. When it is quiet Major Okafor asks for the town's guns.
   Yes: the guns go into their armory, soldiers stand at the fence every night, and after three nights with nobody lost (or once they are friends, or when a squad wins at Checkpoint Bravo) the same guns come home.
   No: they come for the guns, once. Fight them and they are enemies: a raid for the guns every few days, no help on a bad night, until the guns are handed in (Messages), Vance falls, or it is too late in the story.
   Guns are the weapons that use ammo. Bows, crossbows, blades and tools are never touched.
   fac('quar'): guns = [{ id, who }] in their armory; deal = { safe, on, lost, back } while the town has handed them over; ask = the question is still open; refuse = said no, they are on their way;
   hunt = fought them; vance = Okafor is gone; qrNext = no rescue before that day.
   S.qsq = the soldiers in town: { job: 'save' | 'guard', leg, ppl, calm }. S.ftk with job 'help' is their truck. z.guns, S.ftk.guns = guns on their way out; S.ftk.qn, qmax = how many they have, and will take. ---- */
const QR = { lvl: 8, part: .2, min: 2, foes: 3, rest: 4, men: 4, guard: 3, dmg: 1.05, calm: 240, end: 7000, from: 19, nights: 3, raid: 2, gap: 5, after: 9, hold: 2, grab: 70, load: 220, late: 17, lateDays: 5, hard: 15, ammo: 12, stay: 5200 };   /* part, min: how many must be down or lost for a bad night; gap, after: days between raids, and after one that got guns; hold: guns one soldier carries; late: from this level on a town that stays their enemy gets Vance for good */
const QR_MEN = ['Cpl. Reyes', 'Pvt. Lowe', 'Pvt. Diaz', 'Sgt. Boone', 'Pvt. Kerr', 'Pvt. Shaw'];
Object.assign(RAIDER_KINDS, { taker: { name: 'Soldier', icon: '🪖', hp: 1.1, atk: 1, flee: .15, guns: true } }); RAIDER_WPN.taker = ['bat', 'crowbar', 'crowbar', 'crowbar'];
Object.assign(RADIO_L, { quarGuns: ['Major Okafor here. You held your town. Your guns are on the truck.'], quarTake: ["Captain Vance here. The Major asks. I don't. We're coming for those guns."], quarGot: ['Your guns are safe with us now. Stay out of our way.'], quarVance: ['This is Captain Vance. Major Okafor has been relieved. There is nobody left to talk to.'] });
const qrGun = (id) => usesAmmo(ITEMS[id]);
const qrF = () => (S.fac || {}).quar;
const qrIn = (q) => (q.hp > 0 || q.mode === 'down') && !['away', 'errand'].includes(q.mode);
const qrGuns = () => { const L = []; for (const [id, n] of Object.entries(S.inv || {})) if (qrGun(id)) for (let i = 0; i < n; i++) L.push({ id }); for (const q of S.sv) if (qrIn(q) && qrGun((q.eq || {}).weapon)) L.push({ id: q.eq.weapon, who: q.id }); return L; };
const qrPal = () => { const F = qrF(); return !!F && (F.ally || F.att >= 50); };
const qrOn = () => { const F = facLive('quar'); return !!F && (S.lvl || 1) >= QR.lvl && !F.hunt && !F.refuse && !F.vance && !F.war && !F.revenge && F.att > -50; };   /* they help */
const qrFoe = (z) => z.hp > 0 && !z.zoo && !z.escaped && !z.ab && z.fac !== 'quar' && z.mode !== 'zleave' && nearTown(z.w);
const qrHot = () => S.z.filter((z) => qrFoe(z) && !z.hold && world.buildings.some((b) => Math.abs(z.w.x - b.x - b.w / 2) < 4.5 && Math.abs(z.w.y - b.y - b.h / 2) < 4.5)).length > 1 || S.sv.some((q) => q.mode === 'down' && S.z.some((z) => qrFoe(z) && dist(z.w, q.w) < 5));   /* a stray one at the far fence is no fight */
function qrOff(q) {   /* a gun out of somebody's hands: the rounds in it stay in town */
  const id = q.eq.weapon, r = S.testTown && S.testTown.freeAmmo ? 0 : Math.max(0, Math.floor(q.ammo || 0)); S.ammo = (S.ammo || 0) + r; q.ammo = 0; q.dry = false; q.reloadT = 0; q.eq.weapon = null; if (q.mine) delete q.mine.weapon; setMaxHp(q); return { id, who: q.id }; }
function qrHome(L) {   /* guns come home: back into the same hands, or into the stash */
  for (const g of L || []) { stashAdd(g.id); const q = g.who && S.sv.find((s) => s.id === g.who && qrIn(s)); if (q && !(q.mine && q.mine.weapon && q.mine.weapon === (q.eq || {}).weapon) && !qrGun((q.eq || {}).weapon)) equip(q, g.id); } }
const qrN = (n) => `${n} gun${n === 1 ? '' : 's'}`;

/* ---- a bad night ---- */
function qrBad() {
  if (!qrOn() || !isNight() || S.finale || S.sh || S.cut || titleOn || S.day < (qrF().qrNext || 0) || (S.qsq && S.qsq.save)) return false; const T = S.sv.filter(qrIn), lost = S.nightLog ? Math.max(0, (S.fallen || []).length - S.nightLog.fallen) : 0;
  return T.filter((q) => q.mode === 'down').length + lost >= Math.max(QR.min, Math.ceil((T.length + lost) * QR.part)) && S.z.filter(qrFoe).length >= QR.foes; }
function qrMan(i, lv, w, n0) { const q = mk(QR_MEN[(n0 + i) % QR_MEN.length], 'Guard', lv, 0, 0, i); return { ...q, id: 97001 + n0 + i, human: true, frnd: true, dk: QR.dmg, eq: { weapon: 'rifle', armor: ITEMS.military ? 'military' : null, head: ITEMS.army ? 'army' : null, acc: null }, hp: q.max, post: null, w: { ...w }, stand: { ...w }, mode: 'free', stateTicks: 0, stuck: 0, target: null, path: null, moving: false }; }
const qrLv = () => Math.max(6, Math.min(16, (S.lvl || 1) - 1));
const qrNum = (n) => n + ((S.lvl || 1) >= 14 ? 1 : 0) + ((S.lvl || 1) >= 18 ? 1 : 0);
function qrCome() {   /* by truck; on foot when another truck is in the way */
  const F = qrF(), G = S.qsq ||= { job: 'save', leg: 'stay', ppl: [] }; F.qrNext = S.day + QR.rest; G.save = 1; G.t0 = tick; G.calm = 0; if (S.ftk && S.ftk.leg === 'wreck') S.ftk = null; const e = hwyEnd(), T = S.ftk || S.truck ? null : ftkNew('quar', 'help', { x: e[0], y: e[1] }, FTK.gap);
  if (T) { S.ftk = T; G.wait = 1; } else qrOut(null); note('important', 'The army is coming to help!', { key: 'qrsave', icon: '🪖', at: () => (S.ftk && S.ftk.job === 'help' ? S.ftk.w : S.qsq && S.qsq.ppl[0] ? S.qsq.ppl[0].w : null), live: () => !!(S.qsq && S.qsq.save && !S.qsq.calm) }); SFX('horn'); }
function qrOut(T) {   /* the soldiers: out of the truck, or in from the road. Their medic keeps the fallen alive */
  const G = S.qsq, r = frRoad(), n0 = G.ppl.length; for (let i = 0; i < qrNum(QR.men); i++) G.ppl.push(qrMan(i, qrLv(), T ? ftkSide(T, i) : { x: r.x - i * .4, y: r.y + (i % 2) * .4 }, n0)); G.wait = 0; qrStand(G); frSay(G.ppl[n0], 'Get behind us!'); for (const q of S.sv) if (q.mode === 'down') q.stable = true; }
function qrStand(G) {   /* where the dead are thickest, on this side of the fence, each on a spot of their own */
  const c = frMid(), L = S.z.filter((z) => qrFoe(z) && !z.hold && !zGone(z)), D = S.sv.filter((q) => q.mode === 'down'), from = D.length ? D[0].w : c, z = L.sort((a, b) => dist(a.w, from) - dist(b.w, from))[0]; let P;
  if (z) { const d = Math.max(.01, dist(z.w, c)), far = frReach(c, z.w), k = Math.max(0, Math.min(d - 3.4, far < d ? far - 1.3 : d)) / d; P = frSpots({ x: c.x + (z.w.x - c.x) * k, y: c.y + (z.w.y - c.y) * k }, c, Math.max(3, d), G.ppl.length); } else P = frPosts(G.ppl.length);
  G.ppl.forEach((q, i) => { if (!q.target && dist(P[i], q.stand) > 1.5) q.stand = P[i]; }); }
function qrSquad() {   /* every tick: the soldiers in town */
  const G = S.qsq, T = S.ftk && S.ftk.job === 'help' ? S.ftk : null; if (!G) return; if (G.wait) { if (!T) qrOut(null); return; }
  const road = T && T.leg === 'stop' ? T.w : frRoad(); for (const q of G.ppl) frAI(q, G, road); G.ppl = G.ppl.filter((q) => !q.gone); if (!G.ppl.length) { S.qsq = null; return; } if (G.leg === 'out' || tick % 20 !== 7) return;
  if (tick % 120 === 7) qrStand(G); if (!qrOn() || S.finale) { G.leg = 'out'; return; }
  if (G.save) { for (const q of S.sv) if (q.mode === 'down') q.stable = true; G.calm = qrHot() ? 0 : (G.calm || 0) + 20; if (G.calm < QR.calm && tick - G.t0 < QR.end && (isNight() || G.calm < 40)) return; G.save = 0; const F = qrF(); if (qrGuns().length && !qrPal()) F.ask = 1; else { frSay(G.ppl[0], 'All clear, Haven.'); if (!F.deal) G.leg = 'out'; } return; }
  if (qrF().ask) return; if (!qrF().deal || !(isNight() || S.hour >= QR.from)) G.leg = 'out'; }
function qrTruck(T) {   /* ftkTick: their truck. It waits for them and takes them home */
  if (T.leg === 'in') { if (!ftkStep(T, FTK.v * 1.25, FTK.acc * 1.5, true)) return; T.leg = 'stop'; T.t = 0; T.v = 0; SFX('truck_stop', T.w); if (S.qsq) qrOut(T); return; }
  if (T.leg === 'stop') { if (!S.qsq || (!S.qsq.save && !qrF().ask && S.qsq.leg !== 'out' && T.t > 200)) ftkOut(T); return; }
  if (ftkStep(T, FTK.v, FTK.acc * .6, false)) S.ftk = null; }

/* ---- the question, and what follows ---- */
const qrAskMsgs = () => ["That was close, Haven. My soldiers held this one.", "I've watched armed towns fall. They think their guns will save them, so they never call us. Then we have to fight everyone who lived there.", "Hand your guns over. We keep them locked up, and my soldiers guard your nights."];
STORY.quar4 = { chain: true, run: () => { const n = qrGuns().length; showEventPopup({ ask: 'quar4', thread: 'quar', ctx: 'The street is quiet. Major Okafor climbs out of the truck.', msgs: qrAskMsgs(), title: '🪖 YOUR GUNS', text: `"${qrAskMsgs().join(' ')}"`, buttons: [
  { id: 'yes', label: 'Hand them over', say: 'Take them.', gain: 'Soldiers guard your nights', lose: `−${qrN(n)}, for now`, fn: () => { qrHand(); result('🪖 HANDED OVER', 'The crates go onto the truck.', `Hold ${QR.nights} nights with nobody lost and they come back`, ['Thank you. That was the hard part.', `Hold ${QR.nights} nights with nobody lost, and you get them back.`]); } },
  { id: 'no', label: 'Keep our guns', say: 'The guns stay here.', lose: 'They come for them', fn: () => { qrRefuse(); result('🪖 REFUSED', 'She looks at your people for a while. Then she gets back in the truck.', `They come for the guns in ${QR.raid} days`, ["I'm sorry to hear that.", "It won't be me who comes next."]); } }] }); } };
function qrAsk() { const F = qrF(); if (!F || !F.ask) return; if (!qrOn() || !qrGuns().length || qrPal()) { F.ask = 0; return; } if (modalOpen || S.sh || S.cut || titleOn || S.finale || qrHot() || eventQueue.some((e) => e.ask === 'quar4')) return; STORY.quar4.run(); }
function qrTakeAll() {   /* everybody's guns, and those in the stash; each empty hand gets something to hold */
  const F = qrF(), L = qrGuns(); for (const g of L) { if (g.who) { const q = S.sv.find((s) => s.id === g.who); qrOff(q); let id = 'machete', b = gearSco(q, ITEMS.machete); for (const k of Object.keys(S.inv || {})) if (S.inv[k] > 0 && ITEMS[k] && ITEMS[k].slot === 'weapon' && !qrGun(k) && gearSco(q, ITEMS[k]) > b) { b = gearSco(q, ITEMS[k]); id = k; } if (id === 'machete' && !(S.inv || {}).machete) stashAdd(id); equip(q, id); } else stashTake(g.id); }
  F.guns = [...(F.guns || []), ...L]; return L.length; }
function qrHand() { const F = qrF(); qrTakeAll(); F.ask = F.refuse = F.hunt = 0; F.deal = { safe: 0, on: 0, lost: (S.fallen || []).length }; F.att = Math.max(F.att || 0, Math.min(45, (F.att || 0) + 15)); if (S.openAsk) delete S.openAsk.quar5; if (S.qsq && S.qsq.leg !== 'out') S.qsq.job = 'guard'; logEvent('🪖 You handed your guns to Quarantine Command. Their soldiers guard your nights.', 'important'); saveGame(); ui(); }
function qrRefuse() { const F = qrF(); F.ask = 0; F.deal = null; F.refuse = 1; F.ally = false; facAdd('quar', -15); F.raidAt = S.day + QR.raid; F.warNext = F.raidAt + QR.gap; F.warN = (F.warN || 0) + 1; if (S.qsq) S.qsq.leg = 'out'; radio('quar', rLine('quarTake'), { level: 'important', more: `They come for your guns in ${QR.raid} days` }); saveGame(); }
/* peace, from their page in Messages, as long as Okafor is there */
OPEN_ASK.quar5 = { f: 'quar', label: 'Hand in your guns', re: ['Okafor here. You want to talk?', 'Hand in your guns and I call Vance back. My soldiers guard your nights again.'], ok: (F) => !!(F.hunt || F.refuse) && !F.vance };
const qrRaidOn = () => !!(S.ftk && S.ftk.k === 'quar' && S.ftk.job === 'raid' && S.ftk.leg !== 'wreck') || S.z.some((z) => z.fac === 'quar' && z.hp > 0 && !z.escaped);
STORY.quar5 = { chain: true, run: () => { if (qrRaidOn()) { say('Not while her soldiers are here.', true); return; } const n = qrGuns().length; showEventPopup({ ask: 'quar5', thread: 'quar', msgs: askRe('quar5'), title: '🪖 PEACE', text: askRe('quar5').join(' '), buttons: [
  { id: 'yes', label: 'Hand them in', say: 'Take them. Truce?', gain: 'The raids stop · Soldiers guard your nights', lose: n ? `−${qrN(n)}, for now` : '', fn: () => { const F = qrF(); F.raidAt = F.revenge = 0; F.war = false; F.att = -10; qrHand(); if (!(F.guns || []).length) F.deal = null; result('🪖 A TRUCE', 'Major Okafor calls her soldiers back.', F.deal ? `Hold ${QR.nights} nights with nobody lost and your guns come back` : 'The raids stop', ['Truce.', ...(F.deal ? [`Hold ${QR.nights} nights with nobody lost, and you get them back.`] : [])]); } },
  { id: 'no', label: 'Not yet', say: 'Not yet.', fn: () => {}, ans: ['Then watch your fence.'] }] }); } };
function qrBack() {   /* the guns are home (ftkDrop, their fall, a squad that won) */
  const F = qrF(), n = (F && F.guns || []).length; if (!F) return 0; const L = F.guns || []; F.guns = []; F.deal = null; qrHome(L); if (n) ui(); return n; }
function qrSend() { const F = qrF(); if (!F.deal || F.deal.back) return; F.deal.back = S.day; ftkGift({ k: 'quar', line: 'quarGuns', key: 'qguns', more: `Your ${qrN(F.guns.length)} came home`, guns: 1, say: ['Take them back.'] }); }
function qrHour() {   /* facHour: the nights that count */
  const F = qrF(), D = F && F.deal; if (!D) return; if (S.hour === 20) { D.on = 1; D.lost = (S.fallen || []).length; } if (S.hour !== 6) return; if (D.on) { D.on = 0; D.safe = (S.fallen || []).length > D.lost ? 0 : D.safe + 1; } if (D.safe >= QR.nights || qrPal()) { if (D.back && D.back < S.day - 1) D.back = 0; if (!D.back && !(S.ftkQ || []).some((g) => g.guns)) facAdd('quar', 6); qrSend(); } }
function qrDaily() {   /* before quarDaily */
  const F = qrF(); if (!F || !F.met) return; if (F.goneUntil > S.day) { F.ask = F.refuse = F.hunt = 0; const n = qrBack(); if (n) note('important', `Your ${qrN(n)} came home`, { icon: '🔫', log: `Quarantine Command scattered and left your ${qrN(n)} behind.` }); return; }
  if (F.hunt) { F.huntD = (F.huntD || 0) + 1; if (!F.vance && (S.lvl || 1) >= QR.late && F.huntD >= QR.lateDays) { F.vance = 1; radio('quar', rLine('quarVance'), { level: 'important' }); } } else F.huntD = 0; }
function qrWon(H) { const F = qrF(); if (!F || H.raid !== 'quar' || H.practice || !(F.guns || []).length || !(H.bossDown || H.blds.some((b) => b.type === 'armory' && !b.wasRuin && (b.looted || b.dead)))) return 0; return qrBack(); }   /* Checkpoint Bravo: their armory, or Vance himself */
function qrTick() {   /* every tick, after the truck's own */
  qrSquad(); if (tick % 60 !== 17) return; const F = qrF(); if (!F || !F.met) return; if ((F.hunt || F.refuse) && !F.vance && !(S.openAsk || {}).quar5) (S.openAsk ||= {}).quar5 = S.day;
  if (qrBad()) qrCome(); qrAsk(); if (F.deal && !F.deal.back && !S.qsq && qrOn() && !S.finale && !S.sh && !titleOn && !S.cut && (S.hour >= QR.from || S.hour < 5)) qrGuard(); }
function qrGuard() { const r = frRoad(), G = S.qsq = { job: 'guard', leg: 'stay', ppl: [] }; for (let i = 0; i < qrNum(QR.guard); i++) G.ppl.push(qrMan(i, qrLv(), { x: r.x - i * .5, y: r.y + (i % 2) * .4 }, 0)); const P = frPosts(G.ppl.length); G.ppl.forEach((q, i) => { q.stand = P[i]; }); frSay(G.ppl[0], 'We have the gate. Rest.'); }

/* ---- the raid for the guns ---- */
function qrArrive(Z) {   /* spawnRaid('quar'): from now on they are enemies. With a truck, and guns to take, some of them are here for the guns */
  if (S.crisis) return; const F = fac('quar'), T = S.ftk; F.hunt = 1; F.refuse = F.ask = 0; F.deal = null; F.ally = false; F.att = Math.min(F.att || 0, -60); if (S.qsq) S.qsq.leg = 'out'; const n = qrGuns().length; if (!n || !T || T.k !== 'quar' || T.job !== 'raid' || !Z.some((z) => z.ftk)) return;
  T.qmax = Math.max(1, Math.ceil(n / 2)); T.qn = 0; T.guns = []; const L = Z.filter((z) => z.ftk && !z.leader && !z.esc), k = Math.max(1, Math.ceil(L.length / 2)); L.forEach((z, i) => { z.kind = i < k ? 'taker' : 'brute'; z.hp = z.max = Math.round(zombieTypes.raider.hp * danger() * FAC_RAID.quar.hp * RK(z).hp * (1 + Math.max(0, (S.lvl || 1) - QR.hard) * .1)); z.wpn = raiderWeapon(z.kind); z.pw = (1 + (danger() - 1) * .5) * FAC_RAID.quar.pw * raiderHit(z.wpn); }); }
const qrTaking = () => !!(S.ftk && S.ftk.k === 'quar' && S.ftk.job === 'raid' && S.ftk.qmax && S.ftk.leg !== 'wreck');
const qrStore = () => { const L = world.buildings.filter((b) => !b.burnt); return L.find((b) => b.type === 'armory') || L.find((b) => DEFS[b.type].role === 'storage') || L.find((b) => DEFS[b.type].role === 'hq') || null; };   /* where the spare guns lie */
const qrOwnGuns = () => { const L = []; for (const z of S.z) if (z.guns && z.hp > 0 && !z.escaped) L.push(...z.guns); return L.concat(S.ftk && S.ftk.guns || []); };
function qrGot(z, g) { const T = S.ftk; (z.guns ||= []).push(g); T.qn++; floats.push({ w: { ...z.w }, t: `−1 🔫`, col: '#ff8a7a', a: 80 }); SFX('coin'); if (!T.qsaid) { T.qsaid = 1; ftkSay(z, 'Weapon secured!', true); } ui(); }
function qrGo(z) {   /* rai: one of the soldiers who came for the guns. true: nothing else to do */
  const T = S.ftk; if (!RK(z).guns || !z.ftk || z.mode === 'rflee' || !T || T.leg !== 'stop' || !T.qmax) return false; const v = zombieTypes.raider.chase, has = (z.guns || []).length;
  if (has >= QR.hold || T.qn >= T.qmax) { z.mode = 'rflee'; z.path = null; z.target = null; return false; }
  const f = S.sv.find((s) => tollUp(s) && s.target === z && dist(s.w, z.w) < 1.3); if (f) { z.target = f; z.mode = 'zchase'; z.path = null; return true; }
  const d = S.sv.filter((q) => q.mode === 'down' && qrGun((q.eq || {}).weapon) && !(q.rescuer && q.rescuer.mode === 'rescueCarry') && !(z.no || []).includes(q.id) && !S.z.some((o) => o !== z && o.qD === q.id && o.hp > 0 && !o.escaped && o.mode !== 'rflee') && !(has && dist(q.w, z.w) > 6)).sort((a, b) => dist(a.w, z.w) - dist(b.w, z.w))[0], spare = !d && !(has && !z.qB) && Object.keys(S.inv || {}).find((k) => S.inv[k] > 0 && qrGun(k)), b = spare ? qrStore() : null, at = d ? d.w : b && !z.noB ? Wd.doorPoint(b) : null;
  z.qD = d ? d.id : null; z.qB = d ? 0 : b ? 1 : 0;   /* each of them goes for another gun; with one on his back only for one close by */
  if (at) { if (dist(z.w, at) > .85) { z.qT = 0; z.mode = 'rsneak'; const r = followPath(z, at, v * 1.2); z.moving = r === 'moving'; if (r === 'fail') { z.path = null; if ((z.ftkF = (z.ftkF || 0) + 1) > 4) { z.ftkF = 0; if (d) (z.no ||= []).push(d.id); else z.noB = 1; } } if (r !== 'arrived' || dist(z.w, at) > 1.6) return true; }
    z.moving = false; z.path = null; z.mode = 'rsteal'; z.stateTicks = 40; if ((z.qT = (z.qT || 0) + 1) < (d ? QR.grab : QR.load)) return true; z.qT = 0; if (d) qrGot(z, qrOff(d)); else if (stashTake(spare)) qrGot(z, { id: spare }); return true; }
  if (has) { z.mode = 'rflee'; z.path = null; return false; }
  let t = null, td = 1e9; for (const s of S.sv) if (tollUp(s)) { const q = dist(s.w, z.w) - (qrGun((s.eq || {}).weapon) ? 5 : 0); if (q < td) { td = q; t = s; } }   /* no gun lies about: they go for the ones who hold one */
  if (!t) { z.moving = false; return true; } if (dist(t.w, z.w) > 4.4) { z.mode = 'rsneak'; const r = followPath(z, t.w, v); z.moving = r === 'moving'; if (r === 'fail') { z.path = null; return false; } } else { z.target = t; z.mode = 'zchase'; z.path = null; } return true; }
function qrDrop(z) { if (!z.guns || !z.guns.length) return; const T = S.ftk, L = z.guns; z.guns = null; if (T && T.qn) T.qn = Math.max(0, T.qn - L.length); qrHome(L); floats.push({ w: { ...z.w }, t: `+${L.length} 🔫`, col: '#9fe58a', a: 80 }); }   /* beaten: he drops them */
function qrLoad(z, T) { if (!z.guns || !z.guns.length) return; (T.guns ||= []).push(...z.guns); z.guns = null; if (!T.said) { T.said = 1; ftkSay(T, 'Weapons secured!', true); } }
function qrStop(T) {   /* the truck is stopped, or left standing: every gun back, and some of theirs */
  if (T.k !== 'quar' || !T.qmax) return ''; const L = T.guns || []; T.guns = []; for (const z of S.z) if (z.guns && z.hp > 0 && !z.escaped) { L.push(...z.guns); z.guns = null; } qrHome(L); const lv = S.lvl || 1, w = [lv >= 12 ? 'rifle' : 'pistol', ...(lv >= 16 ? ['pistol'] : [])]; for (const id of w) stashAdd(id); addLoot({ ammo: QR.ammo }, 'Quarantine Command'); T.qmax = 0; return `${L.length ? `Your ${qrN(L.length)} came back. ` : ''}From their truck: ${w.map((id) => ITEMS[id].name).join(', ')}, ${QR.ammo} ammo. `; }
function qrLost(L) {   /* off the map with them */
  if (!L || !L.length) return; const F = fac('quar'); F.guns = [...(F.guns || []), ...L]; F.warNext = Math.max(F.warNext || 0, S.day + QR.after); note('important', `The army took ${qrN(L.length)}`, { key: 'qrlost', icon: '🔫', log: `Quarantine Command drove off with ${qrN(L.length)}: ${L.map((g) => ITEMS[g.id].name).join(', ')}. Raid Checkpoint Bravo to win them back, or make peace.` }); radio('quar', rLine('quarGot'), { key: 'qgot' }); }
const qrAlert = () => note('critical', 'The army wants your guns', { key: 'raidQr', icon: '🔫', threats: true, log: 'Soldiers are coming for your guns. They take them from the fallen and from the store.', at: () => (S.ftk ? S.ftk.w : null), live: qrTaking, dyn: () => { const n = qrOwnGuns().length; return n ? `The army has ${qrN(n)}! Stop the truck` : 'The army wants your guns'; } });
const qrPage = () => { const F = qrF(), n = (F && F.guns || []).length, D = F && F.deal; return !n ? [] : [['🔫', `They have your ${qrN(n)}`], ...(D ? [['🌙', D.back ? 'Your guns are on their way' : `Safe nights: ${Math.min(D.safe, QR.nights)} of ${QR.nights}`]] : [])]; };
/* the two buttons in a test town */
function qrArm() { if (qrGuns().length >= 4) return; for (const q of S.sv.filter((s) => qrIn(s) && isFighter(s)).slice(0, 4)) { stashAdd('rifle'); equip(q, 'rifle'); } stashAdd('pistol', 2); S.ammo = Math.max(S.ammo || 0, 120); }
function qrTest() { const F = fac('quar'); Object.assign(F, { met: true, ally: false, goneUntil: 0, hunt: 0, refuse: 0, vance: 0, war: false, revenge: 0, raidAt: 0, att: 0, qrNext: 0, deal: null, ask: 0 }); qrArm(); if (!isNight()) S.hour = 22; const c = frMid(); for (let i = S.z.filter(qrFoe).length; i < 8; i++) { spawn(null, null, 'walker'); const z = S.z[S.z.length - 1]; z.w = { x: c.x + (i % 4 - 1.5) * 1.2, y: Wd.BUILD.y0 + .5 + (i >> 2) }; z.siege = true; z.mode = 'idle'; z.stateTicks = 10; }
  const L = S.sv.filter((q) => qrIn(q) && q.mode !== 'down'), n = Math.max(QR.min, Math.ceil(L.length * QR.part)); for (const q of L.slice(-n)) q.hp = 0; return 'A bad night. The army is on its way.'; }
