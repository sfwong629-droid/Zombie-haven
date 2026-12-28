/* ---- A friend calls for help (Sik Fai, 25 Dec: "sending squad to help greenwater if they are in needed", picture approved the same day; W234, 15-STRONGHOLDS.md 10.9).
   Greenwater first. June calls in the daytime: a herd reaches them tonight. Say yes, pick up to four, and at 20:00 you lead them on Greenwater's own map
   (raid_green, opts.defend) with three of its farmers beside you, holding two gaps in the hedge against four waves. What the dead reach, they break: the
   homes that still stand decide the thanks. Win, and three of them stand at your fence on your next boss night (S.frnd). Say no, and they lose homes and cool a little.
   Rules: it never rings while the player is away, about once in six real days, never on a boss day or the day before; nobody dies on it; the size of the herd
   follows the town's level, never the day count.
   S.fcall = { next: real time (ms) of the next call at the earliest, d: game day it may ring from, st: '' | 'ring' | 'go' | 'fight', day, ids, owed: 1 while they owe you a night } ---- */
const FC = { lvl: 5, wait: 6 * 864e5, days: 6, max: 4, home: 3, homes: 5, homeHp: 260, ren: 12, ruin: 3, see: 3, gapS: 14, every: 10, hold: 2.3, firstS: 20, n0: 66, last: 3, wait0: 2, sly: .7, share: [.18, .22, .28, .32] };
const FC_WHO = [['June', 'crossbow'], ['Will', 'shovel'], ['Nell', 'bow']];
const fcS = () => (S.fcall ||= { next: 0, d: S.day + 2, st: '' });
const fcFit = (q) => q.hp > q.max * .5 && !['down', 'hospital', 'away', 'errand', 'rescueTo', 'rescueCarry'].includes(q.mode);
const fcCap = () => Math.max(1, Math.min(FC.max, S.sv.length - FC.home));
const fcBest = () => S.sv.filter(fcFit).sort((a, b) => (isFighter(b) - isFighter(a)) || shPower([b]) - shPower([a])).slice(0, fcCap()).map((q) => q.id);
const fcBusy = () => !!(S.sh || GT || S.cut || S.finale || S.crisis || titleOn || skipping || graceOn() || dhToday() || (S.help && (S.help.owe || S.help.coming)));
const fcCanRing = () => (S.lvl || 1) >= FC.lvl && facOk('green') && shAllyOf('green') && !bossNear() && !fcBusy() && S.sv.length >= FC.home + 2 && S.sv.filter(fcFit).length >= FC.home + 1;
function fcHour() {   /* every game hour, from facHour */
  if (!S.fcall && !shAllyOf('green')) return; const C = fcS();
  if (C.st === 'fight' && !S.sh) C.st = 'go';   /* the app closed in the middle: June asks again */
  if (C.st === 'go') { if (!alerts.has('fcall')) fcNote(); if ((S.day > C.day || S.hour >= 20) && !S.sh && !S.cut) fcLeave(); return; }
  if (C.st === 'ring') { if (S.hour >= 9 && S.hour <= 17 && fcCanRing()) fcRing(); return; }
  if (S.hour >= 10 && S.hour <= 16 && S.day >= (C.d || 0) && Date.now() >= (C.next || 0) && fcCanRing()) fcRing();
}
const fcCallCard = (line, sub, buttons) => showEventPopup({ title: 'Greenwater is calling', text: line, call: { who: RADIO_V.green.who, from: 'Greenwater', icon: '🌿', col: RADIO_V.green.col, via: 'Radio call', line, sub }, buttons });
let fcUp = false;   /* a call card is open or waiting in this session: never two */
function fcRing() { if (fcUp) return; const C = fcS(); C.st = 'ring'; fcUp = true;
  fcCallCard('"There\'s a herd on our road. It\'ll be here tonight. Can you send anyone?"', '', [
    { label: 'Send a squad', fn: () => { fcUp = false; C.st = 'go'; C.day = S.day; C.ids = fcBest(); choose('fcall', 'yes'); fcNote(); saveGame(); fcPick(); } },
    { label: 'We can\'t', fn: () => { fcUp = false; choose('fcall', 'no'); fcRefuse(); } }]); }
const fcNote = () => note('critical', 'Greenwater needs you at 20:00', { key: 'fcall', icon: '🌿', log: '🌿 A squad goes to defend Greenwater tonight at 20:00.', live: () => !!S.fcall && S.fcall.st === 'go', acts: [{ label: 'Who goes', ok: () => true, fn: () => fcPick() }] });
function fcRest(owed) { S.fcall = { ...(S.fcall || {}), st: '', ids: null, day: 0, next: Date.now() + FC.wait, d: S.day + FC.days, owed: owed ? 1 : (S.fcall || {}).owed || 0 }; alerts.delete('fcall'); renderAlerts(); }
function fcRuin(n) {   /* n of their homes gone for a while: they stand in ruins on their map for ten days */
  const F = fac('green'); F.ruins = [...(F.ruins || []).filter((r) => S.day - r.d < 10), ...Array.from({ length: n }, () => ({ t: 'cabin', d: S.day }))]; }
const fcCool = () => { const F = fac('green'), a = F.att || 0; F.att = Math.max(Math.min(a, 60), a - 8); };   /* a little cooler, never so cold that a friend stops calling */
function fcQuit() { showEventPopup({ title: '🌿 LEAVE GREENWATER?', text: 'Greenwater will lose homes.', buttons: [{ label: 'Stay', rec: true, fn: () => {} }, { label: 'Leave', fn: () => { if (S.sh && S.sh.defend) shEnd(false, true); } }] }); }
function fcRefuse() { fcCool(); fcRuin(FC.ruin); fcRest(); storyLater('fcallNo', 1); saveGame(); ui(); }
STORY.fcallNo = { chain: true, run: () => { if (!shAllyOf('green') && !fac('green').met) return; showEventPopup({ thread: 'green', msgs: ['We got through the night. Three homes didn\'t', 'Everyone\'s sleeping in the meeting house. My neighbor Will snores 😅'], title: '🌿 GREENWATER HELD ON', text: '"We got through the night. Three homes didn\'t."', buttons: [{ label: 'OK', say: 'I\'m sorry, June', fn: () => {} }] }); } };
/* who goes: the best are already ticked, so closing the page is fine */
function fcPick() { const C = fcS(); if (C.st !== 'go') return; C.ids = (C.ids || []).filter((id) => S.sv.some((q) => q.id === id)); const cap = fcCap(), L = S.sv.filter((q) => fcFit(q) || C.ids.includes(q.id)).sort((a, b) => C.ids.includes(b.id) - C.ids.includes(a.id) || shPower([b]) - shPower([a]));
  if (!fcPick.order || !panelIs('fcall')) fcPick.order = L.map((q) => q.id); L.sort((a, b) => fcPick.order.indexOf(a.id) - fcPick.order.indexOf(b.id));   /* a tap never makes the rows jump */
  const row = (q) => { const on = C.ids.includes(q.id); return `<div class="phR tall fcR${on ? ' on' : ''}" data-q="${q.id}" role="button"><span class="th">${hvFace(q.name, 34)}</span><span class="tx"><b>${esc(q.name)}</b><small>${esc(q.job)} · ${esc((weaponOf(q) || {}).name || 'Pipe')}${q.hp < q.max * .95 ? ` · ${Math.round(q.hp / q.max * 100)}% health` : ''}</small></span><i class="fcT">${on ? '✓' : ''}</i></div>`; };
  $('ib').innerHTML = `<div class="phSet fcP"><div class="phSec">${C.ids.length} of ${cap} · ${S.day > C.day || S.hour >= 20 ? 'leave now' : 'leave 20:00'}</div><div class="phCard">${L.map(row).join('')}</div><button class="act go phWide" id="fcOk">Ready</button></div>`;
  const sc = $('ib').scrollTop; showPanel('Who goes?'); $('ib').dataset.pg = 'fcall'; $('ib').scrollTop = sc;
  $('ib').querySelectorAll('[data-q]').forEach((el) => { el.onclick = () => { const id = +el.dataset.q, i = C.ids.indexOf(id); if (i >= 0) { if (C.ids.length < 2) return say('Someone has to go.'); C.ids.splice(i, 1); } else { if (C.ids.length >= cap) return say(cap < FC.max ? `Keep ${FC.home} at home.` : 'Four at most.'); C.ids.push(id); } const y = $('ib').scrollTop; fcPick(); $('ib').scrollTop = y; }; });
  $('fcOk').onclick = () => { closeP(); saveGame(); if (S.day > C.day || S.hour >= 20) fcLeave(); }; }
const panelIs = (k) => $('infoPanel').classList.contains('show') && !!$('ib').querySelector('.fcP') && k === 'fcall';
function fcLeave() { if (fcUp || GT) return;   /* the truck is out: they leave once it is home (asked again every hour) */
  const C = fcS(); if (!shAllyOf('green') || !facOk('green') || S.finale) { fcRest(); return; }   /* things changed since the call */
  const cap = fcCap(), want = Math.min(cap, Math.max(1, (C.ids || []).length)); C.ids = (C.ids || []).filter((id) => S.sv.some((q) => q.id === id && fcFit(q))).slice(0, cap); for (const id of fcBest()) if (C.ids.length < want && !C.ids.includes(id)) C.ids.push(id);   /* someone hurt or away since: the next best takes the place, and the card says who goes */
  if (!C.ids.length) { fcRest(); fcRuin(1); logEvent('🌿 Nobody was fit to go to Greenwater. June says they will manage.', 'important'); return; }
  fcUp = true; fcCallCard('"We can hear them. There are two gaps in the hedge and not enough of us."', `Going: ${C.ids.map((id) => esc(S.sv.find((q) => q.id === id).name)).join(', ')}`, [
    { label: 'We\'re coming', fn: () => { fcUp = false; fcStart(); } }, { label: 'Who goes', fn: () => { fcUp = false; fcPick(); } },
    { label: 'We can\'t', fn: () => { fcUp = false; choose('fcall', 'broke'); fcRefuse(); } }]); }
function fcStart() { const C = fcS(); closeP(); const r = startStronghold('raid_green', C.ids, { defend: 'green', night: true, quiet: true }); if (!r.ok) { say(r.why); return false; } C.st = 'fight'; alerts.delete('fcall'); renderAlerts(); saveGame(); return true; }

/* ---- the defence, on their map ---- */
const fcWay = (a, b) => shPath(a, b, 'z');
function fcSetup() { const H = S.sh, G = H.cg, g = H.grid, F1 = G.y1; H.alarm = true; H.reinAt = 0; H.zs = []; H.goal = null; H.night = true; H.zones = []; H.lights = [];
  const fHp = (Wd.WALL_DEFS.wood || { hp: 80 }).hp, D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], edge = (x, y) => campIn(G, x, y) && D8.slice(0, 4).some(([a, b]) => !campIn(G, x + a, y + b)),
    hedge = (x, y) => { g[y][x] = 'W'; H.fence[x + ',' + y] = { d: D8.filter(([a, b]) => edge(x + a, y + b) && (!a || !b || (!edge(x + a, y) && !edge(x, y + b)))).slice(0, 2), n: D8.reduce((q, [a, b]) => (campIn(G, x + a, y + b) ? q : [q[0] + a, q[1] + b]), [0, 0]), bld: true, fence: true, type: 'wood', name: 'hedge', x, y, bw: 1, bh: 1, hp: fHp, max: fHp, dead: false, looted: true, loot: {}, items: [], w: shWorld(x, y) }; };
  for (let y = G.y0; y <= F1; y++) for (let x = G.x0; x <= G.x1; x++) if (g[y][x] === 'y' && edge(x, y)) hedge(x, y);   /* tonight the hedge is whole but for two gaps: the gate and one more */
  const clear = (x) => x > G.x0 + 1 && x + 1 < G.x1 - 1 && [0, 1].every((i) => [-2, -1, 1, 2, 3].every((d) => ['y', 'o'].includes(g[F1 + d] && g[F1 + d][x + i]))), at = [6, 7, -6, -7, 8, -5, -8, 9].map((d) => G.gx + d).find(clear) ?? G.gx - 6;
  for (const x of [at, at + 1]) { for (const d of [-2, -1, 1, 2, 3]) if (g[F1 + d] && g[F1 + d][x] === 'P') { g[F1 + d][x] = d < 0 ? 'y' : 'o'; H.props = H.props.filter((p) => !(p.x === x && p.y === F1 + d)); H.deco = H.deco.filter((q) => !(Math.abs(q.x - x) < 1 && Math.abs(q.y - F1 - d) < 1)); } g[F1][x] = 'y'; delete H.fence[x + ',' + F1]; }
  H.gaps = [{ x: G.gx + .5, y: F1, nm: 'the gate' }, { x: at + .5, y: F1, nm: at < G.gx ? 'the left gap' : 'the right gap' }];
  const from = shWorld(G.gx, F1 + 3), tight = (b) => (H.gaps.some((k) => dist(b.w, shWorld(k.x - .5, F1)) < 5.2) ? 1 : 0),   /* a home right behind a gap falls before anyone can help: only if there is no other */ near = (L) => L.filter((b) => !b.dead && fcWay(from, campSpot(b, { w: from }))).sort((a, b) => tight(a) - tight(b) || dist(a.w, from) - dist(b.w, from)), isHome = (b) => ['cabin', 'house'].includes(b.type), hs = near(H.blds.filter(isHome)).slice(0, FC.homes), cd = DEFS.cabin;
  if (hs.length < FC.homes) for (const b of near(H.blds.filter((q) => !isHome(q) && !q.special && q.bw === cd.w && q.bh === cd.h && DEFS[q.type].role !== 'hq'))) { if (hs.length >= FC.homes) break; b.type = 'cabin'; b.name = cd.name; b.icon = ''; hs.push(b); }   /* a small camp has room for only two or three cabins: some of its other lots are homes tonight, so five always stand */
  H.homes = hs; for (const b of H.blds) { b.looted = true; b.loot = {}; b.items = []; b.keys = null; } for (const b of hs) { b.home = true; b.hp = b.max = FC.homeHp; b.looted = false; }
  const mid = (H.gaps[0].x + H.gaps[1].x) / 2 - .5, open = (x, y) => shOpen(Math.round(x), Math.round(y), 'u') === true, u = H.units; H.safe = [5, 4, 6, 3].flatMap((d) => [0, 1, -1, 2, -2].map((e) => [Math.round(mid) + e, F1 - d])).filter(([x, y]) => open(x, y)).map(([x, y]) => shWorld(x, y))[0] || shWorld(G.gx, F1 - 3);   /* "Play safe" backs off to here, not out of the gate */
  const spots = (at < G.gx ? [[-1, 3], [-2, 3], [-1, 4], [-2, 4], [0, 3], [0, 4], [-3, 3], [0, 5]] : [[2, 2], [3, 2], [2, 3], [1, 3], [0, 3], [3, 3], [1, 4], [2, 4]]).map(([e, d]) => [G.gx + e, F1 - d]).filter(([x, y]) => open(x, y));   /* they come in by the gate and wait there with June's people: the other gap is empty until somebody is sent */
  u.forEach((s, i) => { const c = spots[i] || spots[0] || [G.gx, F1 - 2]; s.w = shWorld(c[0], c[1]); s.stance = 'attack'; s.fcAt = null; s.fcOwn = false; });
  shAllies(H, FC_WHO.map(([n, w]) => ['Farmer', w, n, 'green']), shWorld); u.slice(-3).forEach((s, i) => { s.w = shWorld(H.gaps[0].x - 1.4 + i * .9, F1 - 2); s.eq.head = ITEMS.strawhat ? 'strawhat' : null; });
  const nn = Math.round(FC.n0 * Math.min(1, .75 + .0625 * Math.max(0, (H.lvl || 5) - 5)) * (.63 + .0925 * u.filter((s) => !s.ally).length)); H.wv = { i: 0, n: FC.share.map((k) => Math.max(3, Math.round(nn * k))), q: [], at: H.t + 60 * FC.firstS, said: false, big: 1 + Math.floor((H.lvl || 5) / 7) };
  const nar = innerWidth < 360, side = at < G.gx ? .4 : 0; H.cx = SH_AX + mid + (nar ? 3.2 : 1.35) + side; H.cy = SH_AY + F1 + (nar ? 3.2 : 1.35) - side; H.cz = nar ? .92 : 1.25; H.free = true; H.view0 = { cx: H.cx, cy: H.cy, cz: H.cz }; H.away = false; }   /* both gaps in view; and they stay there when you pick a team */
const fcGapsOf = (i) => (i === 0 ? [0] : i === 1 ? [1] : [0, 1]);
const fcMark = (at, t, col = '#ffe9b8') => { S.sh.fx.push({ w: { ...at }, t, col, a: 150 }); };
function fcTick(H, live) { if (H.order && !(H.order.hp > 0)) H.order = null;   /* it is down: everyone goes back to the ground they hold */
  const W = H.wv, F1 = H.cg.y1, up = H.zs.filter((z) => z.hp > 0).length, sum = up * 1e4 + H.homes.reduce((a, b) => a + Math.max(0, b.hp), 0) + W.q.length * 1e6; if (W.sum !== sum) { W.sum = sum; W.sumAt = H.t; } W.slow = H.t - W.sumAt > 60 * 15;   /* fifteen seconds with nobody down and no home hit: a wave never hangs on a few that stand about */
  if (W.i < 4 && !W.said && H.t >= W.at - 60 * 6) { W.said = true; for (const k of fcGapsOf(W.i)) fcMark(shWorld(H.gaps[k].x - .5, F1), '❗ Here'); const june = live.find((q) => q.ally && q.name.startsWith('June')) || live.find((q) => q.ally), nm = H.gaps[1].nm;
    const t = ['They\'re at the gate!', `Now ${nm}!`, 'They\'re at both gaps!', 'Here come the rest!'][W.i]; if (june) fcMark(june.w, t, '#ffffff'); SFX('alarm'); shPanelTick(); }
  if (W.i < 4 && H.t >= W.at && !W.q.length && W.said) { const n = W.n[W.i], gs = fcGapsOf(W.i), lv = H.lvl || 5;
    for (let k = 0; k < n; k++) W.q.push([W.i === 3 && k >= 4 && k < 4 + W.big ? 'brute' : k % 5 === 4 && lv >= 7 ? 'runner' : k % 7 === 6 ? 'bloated' : 'walker', gs[k % gs.length], H.t + k * FC.every]); W.i++; W.said = false; W.at = 1e12; }
  while (W.q.length && W.q[0][2] <= H.t && up < 45) { const [ty, k] = W.q.shift(), gp = H.gaps[k], zd = zombieTypes[ty] || zombieTypes.walker, x = Math.max(1, Math.min(H.gw - 2, gp.x - .5 + (rnd() - .5) * 5)), gr = 1 + .015 * Math.max(0, (H.lvl || 5) - 5);
    let w = shWorld(x, H.gh - 1); { const c = shCell(w); if (shOpen(c.x, c.y, 'z') !== true) w = shWorld(gp.x - .5, H.gh - 1); }
    H.zs.push({ type: ty, human: false, room: 'y', w, gate: k, hp: Math.round(zd.hp * gr), max: Math.round(zd.hp * gr), atk: zd.atk * gr, spd: (zd.chase || .012) * (1.1 + rnd() * .35), off: (rnd() - .5) * 3.4, sly: rnd() < FC.sly, mode: 'idle', stateTicks: 0, target: null, moving: false, phase: rnd() * 100 }); break; }
  if (W.at > 1e11 && !W.q.length && (up <= 2 || (W.i < 4 && (W.slow || (H.t % 60 === 0 && up <= 5))))) { if (W.i < 4) W.at = H.t + 60 * FC.gapS; else if (!up) return shEnd(true); }
  if (H.homes.length && H.homes.every((b) => b.dead)) return shEnd(false); }
function fcZed(z, live) { const H = S.sh; if (z.stuckT > H.t) { z.moving = false; return; }
  if (z.hbT > 0) { z.moving = false; if (--z.hbT > 0) return; const b = z.hb; if (b && !b.dead && campDist(z, b) < 1.5) { b.hp -= Math.max(1, Math.round(z.atk)); b.hitT = 9; b.fcHit = H.t; SFX('hit'); if (b.hp <= 0) { b.hp = 0; b.dead = true; fcMark(b.w, '💥 A home is gone', '#ff6e62'); shPanelTick(); } } z.mode = 'zrecover'; z.stateTicks = 45; z.target = null; return; }
  const busy = z.mode === 'zattack' || z.mode === 'zrecover', eye = (z.eyeT || 0) > H.t, near = live.filter((s) => dist(s.w, z.w) < (z.hitT > 0 || busy ? FC.see + 1.6 : (z.sly ? 1.1 : FC.see) + (eye ? 1.6 : 0))); if (z.hitT > 0) z.hitT--;   /* whoever it has seen it keeps after for a while: it never paces at the edge of its sight */
  if (near.length) { if (!eye) z.eyeT = H.t + 300; if (z.mode === 'patrol') z.mode = 'idle'; shZombieAI(z, near); return; }
  if (z.mode === 'zrecover' && --z.stateTicks > 0) { z.moving = false; return; }
  if (!z.inn) { const gp = H.gaps[z.gate || 0], to = shWorld(gp.x - .5 + z.off, gp.y + 1.3), c = shCell(to); if (z.w.y > to.y + .4 && shOpen(c.x, c.y, 'z') === true) { z.target = null; z.mode = 'zchase'; if (!shGo(z, to, z.spd, 'z')) { if (z.path) return; } } z.inn = 1; z.path = null; }   /* a crowd, not a queue: each comes at the gap on its own line */
  if (!z.hb || z.hb.dead) { z.hb = H.homes.filter((b) => !b.dead).sort((a, b) => dist(a.w, z.w) - dist(b.w, z.w))[0] || null; z.hbAt = z.hb && campSpot(z.hb, z); } const b = z.hb; if (!b) { z.moving = false; return; }
  if (campDist(z, b) < 1.05) { z.mode = 'zattack'; z.hbT = 26; z.moving = false; z.target = b; z.faceW = { ...b.w }; return; }
  z.target = null; z.mode = 'zchase'; shGo(z, z.hbAt, z.spd, 'z'); if (!z.path && campDist(z, b) >= 1.05) z.hb = null; }
function fcUnit(s, zs, live) {   /* they hold the ground you give them: a blade steps out about two tiles and comes back. Only the last few of the herd are hunted down wherever they are. June's people hold the gate until you send them somewhere */
  const H = S.sh; if (s.moveTo) { s.fcAt = { ...s.moveTo }; s.fcOwn = true; } if (s.order || H.order) s.fcOwn = true; if (s.ally && !s.fcAt) { const g = H.gaps[0], k = H.units.filter((q) => q.ally).indexOf(s); s.fcAt = shWorld(g.x - 1.4 + k * .9, g.y - 2); }
  if (s.shPost && H.wv.slow && H.wv.i > 3 && !H.wv.q.length && zs.length) { s.shPost = null; s.shPostDoor = null; }
  if (s.shPost) { s.fcAt = { ...s.shPost }; s.fcOwn = true; campUnitAI(s, zs, live); return; }   /* told to hold a spot: the combat menu's own rule */
  if (!s.fcAt) s.fcAt = { ...s.w }; const w = weaponOf(s), far = !(s.fcOwn || s.ally) ? FC.wait0 : !w.ranged ? FC.hold : s.fcOwn ? 9 : 4.5,   /* nobody sent them anywhere yet: they only fight what comes at them */ W = H.wv, end = W.i > 3 && !W.q.length && zs.length && (zs.length <= FC.last || W.slow), L = s.order || H.order || end ? zs : zs.filter((z) => dist(z.w, s.fcAt) < far); if (s.target && s.target.hp > 0 && s.mode === 'chase' && !L.includes(s.target)) s.target = null;
  campUnitAI(s, L, live); if (end && s.hp > 0 && s.mode === 'free' && !s.moveTo && !s.order && !(s.reloadT > 0)) { const z = zs.reduce((a, b) => (dist(b.w, s.w) < dist(a.w, s.w) ? b : a)); if (dist(z.w, s.w) > 1.2) { s.mode = 'walk'; shGo(s, z.w, .03, 'u'); } return; }
  if (s.hp > 0 && s.mode === 'free' && !s.moveTo && !s.order && !H.order && !(s.reloadT > 0) && dist(s.w, s.fcAt) > .6) { s.mode = 'walk'; if (!shGo(s, s.fcAt, .024, 'u') && !s.path) s.fcAt = { ...s.w }; } }
/* a home that is being broken outside the view: a red mark at the edge of the screen; a tap on it shows the home, and "Both gaps" brings the first view back */
function fcEdge(H) { const top = 118, low = ($('shPanel') ? $('shPanel').getBoundingClientRect().top : VH) - 78, out = [], gp = (H.gaps || []).map((g) => ZH3D.shProject(SH_AX + g.x, SH_AY + g.y - 1, .8)).filter(Boolean); for (const b of H.homes || []) { if (b.dead || !(H.t - (b.fcHit ?? -1e9) < 240)) continue; const p = ZH3D.shProject(b.w.x, b.w.y, .8); if (!p || (p.x > 24 && p.x < VW - 24 && p.y > top - 24 && p.y < low + 24)) continue;
  const m = { b, x: Math.max(28, Math.min(VW - 28, p.x)), y: Math.max(top, Math.min(low, p.y)) }; for (const g of gp) if (Math.hypot(g.x - m.x, g.y - m.y) < 95) m.y = g.y - 95 > top ? g.y - 95 : g.y + 95;   /* never over the people at a gap */ m.a = Math.atan2(p.y - m.y, p.x - m.x); const up = m.y > (top + low) / 2 ? -42 : 42; for (let i = 0; i < 5 && out.some((q) => Math.hypot(q.x - m.x, q.y - m.y) < 40); i++) m.y += up; out.push(m); } return out; }
function fcEdgeDraw(H) { for (const m of fcEdge(H)) { ctx.save(); ctx.translate(m.x, m.y); ctx.fillStyle = '#e8584a'; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 17, m.a + .5, m.a + Math.PI * 2 - .5); ctx.lineTo(Math.cos(m.a) * 25, Math.sin(m.a) * 25); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.font = '17px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('🏠', 0, 1); ctx.restore(); } }
function fcEdgeTap(H, x, y) { const m = fcEdge(H).find((q) => Math.hypot(q.x - x, q.y - y) < 26); if (!m) return false; const v = H.view0; H.cx = m.b.w.x + (v.cx - SH_AX - (H.gaps[0].x + H.gaps[1].x) / 2 + .5); H.cy = m.b.w.y + (v.cy - SH_AY - H.cg.y1); H.away = true; shPanel(); return true; }
function fcView(H) { Object.assign(H, H.view0); H.away = false; H.free = true; shPanel(); }
const fcLeft = (H) => (H.homes || []).filter((b) => !b.dead).length;
function fcTop(H) { const W = H.wv, s = Math.max(0, Math.ceil((W.at - H.t) / 60)), up = H.zs.filter((z) => z.hp > 0).length + W.q.length; return `<span class="sm">🏠 ${fcLeft(H)}/${H.homes.length} · ${W.at < 1e11 ? `Wave ${W.i + 1}/4 · 0:${String(Math.min(59, s)).padStart(2, '0')}` : `Wave ${W.i}/4 · ${up} left`}</span>${W.i < 3 && !H.units.some((q) => !q.ally && (q.fcOwn || q.shPost)) ? '<span class="sm fcSay">Send your teams to the two gaps</span>' : ''}`; }
function fcEnd(H, won, fled) {   /* everyone comes home; what still stands decides the thanks */
  const C = fcS(), n = H.homes.length, left = Math.max(0, fcLeft(H) - (won ? 0 : FC.ruin)), lostN = n - left, F = fac('green'), hurt = [], entry = (() => { for (const w of world.walls.values()) if (w.type === 'gate' && w.y < Wd.BUILD.y0) return tc(w.x, w.y + 1); return tc(7 + OFF, 7 + OFF); })();
  for (const [i, s] of H.units.filter((q) => !q.ally).entries()) { if (s.hp <= 0) { s.hp = Math.max(1, Math.round(s.max * .2)); hurt.push(s.name); }
    s.w = { x: entry.x + (i % 3 - 1) * .3, y: entry.y + Math.floor(i / 3) * .3 }; s.mode = 'free'; s.target = null; s.moving = false; s.reloadT = 0; s.moveTo = null; s.order = null; s.path = null; delete s.shHome; delete s.fcAt; delete s.fcOwn; delete s.shPost; delete s.shPostDoor; delete s.shAim; s.stateTicks = 60; S.sv.push(s); if (won) gainXp(s, 10); }
  S.sh = null; shPanel(); if (lostN) fcRuin(lostN); fcRest(won); let gift = null;
  if (won) { gift = { food: 4 + 3 * left, meds: left === n ? 3 : 1, cloth: left >= 3 ? 2 : 0 }; addLoot(gift, 'Greenwater'); facAdd('green', 12); renownGain(FC.ren, 'Greenwater defended'); choose('fcallEnd', 'won'); } else { if (fled) fcCool(); else facAdd('green', 2); choose('fcallEnd', fled ? 'left' : 'lost'); }
  autoStaff(); statAdd('exp'); const hm = (k) => ['No homes', 'One home', 'Two homes', 'Three homes', 'Four homes', 'Five homes'][k] || k + ' homes';
  const msgs = won ? [left === n ? 'Every home is still standing. EVERY one 😭' : `${hm(left)} still standing. We'd have lost them all`, 'Put your next boss night on our calendar. We\'re coming', 'My neighbor Will is bringing his shovel. He won\'t put it down'] : fled ? ['You left. We saw', `${hm(lostN)} gone. The rest of us are okay`] : ['It was too many. You still came', `${hm(lostN)} gone. Everyone's alive`];
  const ctx = hurt.length ? `${hurt.join(', ')} came home hurt.` : 'Everyone came home.';
  showEventPopup({ thread: 'green', ctx, msgs, title: won ? '🌿 GREENWATER STANDS' : '🌿 GREENWATER IS HURT', text: `${ctx} "${msgs.slice(0, 2).join('. ')}."`, gains: won ? `🥕 +${gift.food} · ✚ +${gift.meds}${gift.cloth ? ` · 🧵 +${gift.cloth}` : ''} · They join your next boss night` : '', buttons: [{ label: 'OK', say: won ? 'That\'s what friends are for 💚' : 'I\'m sorry, June', fn: () => {} }] });
  logEvent(won ? `🌿 The squad held Greenwater: ${left} of ${n} homes still stand.` : `🌿 Greenwater lost ${lostN} of ${n} homes.`, 'important'); saveGame(); ui(); }

/* ---- your next boss night: they come and stand at your fence ----
   S.frnd = { leg: 'in' | 'stay' | 'out', ppl }. They are guests: not residents, so they never eat, sleep, fill a bed or count in a goal; the dead do not hunt them,
   but whatever stands next to them hurts them, and someone badly hurt walks off. */
const FR = { hour: 17, spd: .045, rng: 5.4, near: 2.6, dmg: .7 };
const frMid = () => { const L = world.buildings; if (!L.length) return townCentre(); return { x: L.reduce((a, b) => a + b.x + b.w / 2, 0) / L.length, y: L.reduce((a, b) => a + b.y + b.h / 2, 0) / L.length }; };   /* the middle of what is built: a young town fills only a corner of its land */
function frReach(a, b, near = .6) {   /* how far along the line from a to b before a standing wall is in the way */
  const d = dist(a, b), W = allWalls().filter((w) => !w.broken).map(wc); for (let t = 0; t <= d; t += .25) { const p = { x: a.x + (b.x - a.x) * t / Math.max(.01, d), y: a.y + (b.y - a.y) * t / Math.max(.01, d) }; if (W.some((w) => dist(w, p) < near)) return t; } return d; }
function frSpots(at, c, far) {   /* three free tiles by this point, on the town's side of it */
  const L = []; for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const x = Math.floor(at.x) + dx, y = Math.floor(at.y) + dy; if (!Wd.inMap(x, y) || !Wd.walkable(world, x, y, true) || Wd.wallAt(world, x, y)) continue; const p = { x: x + .5, y: y + .5 }; if (dist(p, c) < far) L.push(p); }
  L.sort((p, q) => dist(p, at) - dist(q, at)); const out = []; for (const p of L) { if (out.length >= 3) break; if (out.every((q) => dist(p, q) > 1.2) && frReach(at, p, .55) >= dist(at, p) - .01) out.push(p); } return [0, 1, 2].map((i) => out[i] || out[0] || at); }
function frPosts() { const side = bcSide(), B = Wd.BUILD, c = frMid(), sp = { n: { x: c.x, y: B.y0 }, s: { x: c.x, y: B.y1 + 1 }, w: { x: B.x0, y: c.y }, e: { x: B.x1 + 1, y: c.y } }[side] || { x: c.x, y: B.y0 }, gt = (w) => dist(wc(w), sp) - (w.type === 'gate' ? 5 : 0);
  const ws = allWalls().filter((w) => !w.broken && dist(wc(w), sp) < dist(c, sp) - 1).sort((a, b) => gt(a) - gt(b)), t = { x: c.x + (sp.x - c.x) * .6, y: c.y + (sp.y - c.y) * .6 }, a = ws.length ? wc(ws[0]) : t, d = Math.max(.01, dist(a, c)); return frSpots({ x: a.x + (c.x - a.x) / d * 1.5, y: a.y + (c.y - a.y) / d * 1.5 }, c, d - .4); }
function frShift(G) {   /* nothing in reach for a while: they walk to where the dead are pressing, on the inside */
  const m = G.ppl.find((q) => !q.leave); if (!m || G.ppl.some((q) => q.target)) return; const c = frMid(); let z = null, bd = 16; for (const o of S.z) { if (o.ab || o.hp <= 0 || o.zoo || o.hold || zGone(o)) continue; const d = dist(o.w, c); if (d < bd) { bd = d; z = o; } } if (!z) return;
  const far = frReach(c, z.w), k = Math.max(0, Math.min(bd - 3.8, far < bd ? far - 1.3 : bd)) / Math.max(.01, bd), P = frSpots({ x: c.x + (z.w.x - c.x) * k, y: c.y + (z.w.y - c.y) * k }, c, Math.max(2, bd - 2)); G.ppl.forEach((q, i) => { if (dist(P[i], q.stand) > 2) q.stand = P[i]; }); }
const frRoad = () => { const p = truckRoute(); return p ? p[0] : tc(COLS - 1, Wd.HWY_Y); };
function frCome(now) { const P = frPosts(), r = frRoad(), lv = Math.max(3, Math.min(12, (S.lvl || 1) - 1));
  S.frnd = { k: 'green', day: S.day, leg: now ? 'stay' : 'in', ppl: FC_WHO.map(([n, w], i) => { const q = mk(n, 'Farmer', lv, 0, 0, i); return { ...q, id: 95001 + i, human: true, frnd: true, eq: { weapon: ITEMS[w] ? w : 'bat', armor: null, head: ITEMS.strawhat ? 'strawhat' : null, acc: null }, hp: q.max, post: null, stand: P[i], w: now ? { ...P[i] } : { x: r.x - i * .5, y: r.y + (i % 2) * .4 }, mode: 'free', stateTicks: 0, target: null, path: null, moving: false }; }) };
  banner('🌿 Greenwater is coming to stand with you'); }
function frndTick() { const G = S.frnd, C = S.fcall; if (!G) { if (tick % 60 === 0 && C && C.owed && !S.sh && !S.cut && !titleOn && S.day === S.nextBoss && S.hour >= FR.hour && S.hour < 21 && !graceOn()) frCome(false); return; }
  const night = S.vanguard || S.bossOn != null || S.z.some((z) => z.type === 'boss' && z.hp > 0);
  if (C && C.owed && (S.vanguard || S.bossOn != null)) C.owed = 0;
  if (G.leg !== 'out' && !night && S.hour >= 6 && S.hour < FR.hour) { G.leg = 'out'; const q = G.ppl.find((x) => x.hp > 0); if (q) frSay(q, 'Tell us when you need us.'); }
  if (G.leg === 'stay' && night && tick % 180 === 0) frShift(G);
  const r = frRoad(); for (const q of G.ppl) frAI(q, G, r); G.ppl = G.ppl.filter((q) => !q.gone); if (!G.ppl.length) S.frnd = null; }
const frSay = (q, t) => { q.bark = { t: GLASS ? t : t.toUpperCase(), st: 'say', f: 260, f0: 260, pri: 2 }; };
function frHurts(q) { if (tick % 45 !== q.id % 45) return; const z = S.z.find((o) => o.hp > 0 && !o.zoo && o.mode !== 'appear' && dist(o.w, q.w) < 1.05); if (!z) return; const dm = Math.max(1, Math.round((zDef(z).atk || 4) * zPw(z))); q.hp = Math.max(1, q.hp - dm); q.hitT = 9; if (q.hp < q.max * .25 && !q.leave) { q.leave = true; frSay(q, 'I\'m hurt! Falling back!'); } }
function frAI(q, G, road) { if (q.bark && --q.bark.f <= 0) q.bark = null; if (q.hitT > 0) q.hitT--; const w = weaponOf(q);
  if (q.leave || G.leg === 'out') { q.mode = 'walk'; q.target = null; if (followPath(q, road, FR.spd * 1.2) !== 'moving' && (dist(q.w, road) < 1.5 || ++q.stuck > 600)) q.gone = true; else if (q.moving) q.stuck = 0; return; }
  frHurts(q); if (q.mode === 'attack') { q.moving = false; if (--q.stateTicks > 0) return; const z = q.target; if (z && z.hp > 0 && dist(z.w, q.w) < (w.ranged ? FR.rng : 1) + .5) { const dm = Math.max(1, Math.round((4 + w.atk * .55 + (w.ranged ? stat(q, 'per') : stat(q, 'str')) * .6) * FR.dmg)); z.hp -= dm; z.hitT = 9; zNum(z, null, dm, '', '#ffffff'); if (w.ranged) shots.push({ a: { ...q.w }, b: { ...z.w }, t: 6, bow: true }); if (z.hp <= 0) { S.kills++; G.kills = (G.kills || 0) + 1; } } q.mode = 'recover'; q.stateTicks = 54; return; }
  if (q.mode === 'recover') { q.moving = false; if (--q.stateTicks > 0) return; q.mode = 'free'; }
  let t = null, bd = w.ranged ? FR.rng : FR.near; for (const z of S.z) { if (z.hp <= 0 || z.zoo || z.hold || zGone(z) || ['appear', 'rflee', 'zunder', 'zdig'].includes(z.mode)) continue;   /* a boss who waits on the road is not a fight yet (10n-boss-night.js) */ const d = dist(z.w, q.w); if (d < bd && (w.ranged || (dist(z.w, q.stand) < 4 && !chApart(q, z)))) { bd = d; t = z; } }
  if (t) { q.target = t; if (w.ranged || bd < 1) { q.mode = 'attack'; q.stateTicks = 14; q.moving = false; q.faceW = { ...t.w }; return; } q.mode = 'chase'; followPath(q, t.w, FR.spd); return; }
  q.target = null; if (dist(q.w, q.stand) > .5) { q.mode = 'walk'; if (followPath(q, q.stand, FR.spd) === 'fail') q.w = { ...q.stand }; return; }
  q.mode = 'free'; q.moving = false; if (G.leg === 'in' && G.ppl.every((o) => o.leave || dist(o.w, o.stand) < .8)) { G.leg = 'stay'; frSay(G.ppl[1] || q, 'You came for us.'); } }
const frSave = (G) => ({ ...G, ppl: G.ppl.map(({ target, path, pathGoal, pathVer, arrG, bark, prog, faceW, ...q }) => ({ ...q, mode: 'free' })) });
