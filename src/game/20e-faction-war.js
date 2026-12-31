/* ---- Helix attacks Greenwater (Sik Fai, 28 Dec: "the helix could attack green water etc . The fraction could be fighting each other and one side request the player to help",
   then "Yes, Helix against Greenwater" on the picture; 15-STRONGHOLDS.md section 20).
   Once in a game, at level 12 or 13, before June brings the barrel: Helix wants what is in her cellar. It is a friend's call like the herd's (20b-friend-calls.js: the same
   call, the same page to pick who goes, the same map), with S.fcall.hx = 1. If Helix likes the town, Dr. Voss rings an hour later and asks them to stay home.
   The fight: soldiers climb out of the Helix truck in four groups. The ones with a sack go for the cellar, take a crate each and carry it to the truck; the others cover them.
   Beat a carrier and the crate is back. All five crates in the truck: lost. Greenwater keeps the barrel itself whatever happens, so the story goes on (slScene barrel).
   S.fwar = { d: the day it was over, a: 'won' | 'lost' | 'left' | 'no' | 'helix' (stayed home because Voss asked) | 'gone' (Helix was scattered before the night), few: only one home lost, until: the barrel waits for the call up to this day }. ---- */
const FW = { lvl: 12, top: 14.5, hold: 5, crates: 5, far: 7.5, grab: 80, see: 3, n: [7, 9, 11, 14], every: 18, gapS: 9, firstS: 18, hp: 1.5, atk: .55, sly: .85, run: 1.35, haul: 1.25, warm: 25, meds: 3, cool: 20, peace: 3, bare: 3, cross: 12 };
const fwMay = () => !(S.fwar && S.fwar.d) && !slDone('barrel') && !(S.sc && S.sc.cur && S.sc.cur.id === 'barrel') && !!facLive('helix') && shAllyOf('green') && facOk('green');
const fwCanRing = () => (S.lvl || 1) >= FW.lvl && fwMay() && !hxToday() && !hwToday() && fcCanRing();
const fwWarm = () => { const F = facLive('helix'); return !!F && (F.ally || (F.att || 0) >= FW.warm); };
function fwHold() {   /* June's barrel waits a few days for this call, never longer: a town that is never free for it still gets the barrel */
  if (S.fwar && S.fwar.d && S.day <= S.fwar.d + 2 && (S.day === S.fwar.d || (S.storyQ || []).some((q) => q.id === 'fwarNo'))) return true;   /* you said no: Helix comes tonight, and June tells you about it before she brings the barrel */
  if ((S.lvl || 1) < FW.lvl || !fwMay()) return false; const W = (S.fwar ||= {}); W.until ||= S.day + FW.hold; return S.day < W.until || !!(S.fcall && S.fcall.hx && (S.fcall.st === 'go' || S.fcall.st === 'fight')); }
const fwBare = () => { const W = S.fwar; return !!W && ['no', 'helix', 'lost', 'left'].includes(W.a) && S.day >= W.d + (W.a === 'lost' || W.a === 'left' ? 0 : 1) && S.day <= W.d + FW.bare; };   /* the cellar is empty: no pickles to buy for a few days */
function fwVoss() {   /* they like the town: he asks for a favour */
  fcUp = true; const V = RADIO_V.helix; showEventPopup({ title: 'Helix is calling', text: '"Stay home tonight. Nobody has to know I asked."', call: { who: V.who, from: 'Helix Biotech', icon: '🧬', col: V.col, via: 'Radio call', line: '"Stay home tonight. Nobody has to know I asked."', sub: `+${FW.meds} medicine · Greenwater loses homes` }, buttons: [
    { label: 'Stay home', fn: () => { fcUp = false; fcS().voss = 1; addLoot({ meds: FW.meds }, 'Helix Biotech'); facAdd('helix', 6); fwRefuse('helix'); } },
    { label: 'Help June', fn: () => { fcUp = false; fcS().voss = 1; saveGame(); } }] }); }
function fwOver(a) { S.fwar = { d: S.day, a }; choose('fwar', a); }
function fwRefuse(a) { fwOver(a); fcCool(); fcRuin(FC.ruin); fcRest(); storyLater('fwarNo', 1); saveGame(); ui(); }
function fwTurn() {   /* you stood in their way: a friend no more */
  const F = fac('helix'), was = fwWarm(); F.ally = false; F.att = Math.max(-100, Math.min((F.att || 0) - FW.cool, -25)); F.teamNext = Math.max(F.teamNext || 0, S.day + FW.peace); F.next = Math.max(F.next || 0, S.day + FW.cross);   /* no friendly blood van for a while */ S.fwar.was = was ? 1 : 0; storyLater('fwarHx', 1); }
STORY.fwarNo = { chain: true, run: () => showEventPopup({ thread: 'green', msgs: ['They emptied our cellar. They took every single jar', "They were looking for something else. They didn't find it", S.fwar && S.fwar.few ? 'One home burned' : 'Three homes burned'], title: '🌿 HELIX CAME', text: '"They emptied our cellar. They took every single jar."', buttons: [{ label: 'OK', say: "I'm sorry, June", fn: () => {} }] }) };
STORY.fwarHx = { chain: true, run: () => { if (!facLive('helix')) return; const w = S.fwar && S.fwar.was; showEventPopup({ thread: 'helix', msgs: w ? ['We saw your people at Greenwater', 'I told everyone you were our friends. That was embarrassing for me', "We won't be asking nicely again 🙂"] : ['We saw your people at Greenwater', "We'll remember that 🙂"], title: '🧬 HELIX SAW YOU', text: '"We saw your people at Greenwater."', buttons: [{ label: 'OK', say: 'Good', fn: () => {} }] }); } };
const fwBarrel = () => { const a = (S.fwar || {}).a; return !a || a === 'gone' ? [] : [['say', 'June', a === 'no' || a === 'helix' ? "This is what they came for. They'll be back. You weren't there that night, but you've got walls." : "This is what they came for. They'll be back, and it's not safe on the farm. Will you keep it here?"]]; };   /* why the barrel comes to the Haven */

/* ---- the fight, on Greenwater's map: set up after fcSetup has closed the hedge but for its two gaps ---- */
function fwSetup(H) { const G = H.cg, F1 = G.y1, g = H.grid, from = shWorld(G.gx, F1 + 3), way = (b) => fcWay(from, campSpot(b, { w: from }));
  H.war = 1; for (const b of H.blds) { b.home = false; b.looted = true; }
  const near = (b) => Math.min(...H.gaps.map((k) => dist(b.w, shWorld(k.x - .5, F1)))), L = H.blds.filter((b) => !b.dead && !b.special && DEFS[b.type].role !== 'hq' && way(b)), sd = DEFS.storage,
    c = L.filter((b) => b.bw === sd.w && b.bh === sd.h).sort((a, b) => Math.abs(near(a) - FW.far) - Math.abs(near(b) - FW.far))[0] || L[0] || H.blds[0];   /* near enough that the gaps and the cellar are one fight; the storehouse further in is another one */
  if (c.bw === sd.w && c.bh === sd.h) c.type = 'storage'; c.name = 'cellar'; c.icon = '🥒'; c.home = true; c.looted = false; H.homes = [c]; H.crates = FW.crates; H.gone = 0;
  /* the truck stands on the road between the two gaps, close enough to be in the first view, and never in the way of either */
  const at = () => { const TY = F1 + 4, o = H.gaps.find((k) => Math.abs(k.x - .5 - G.gx) > 1.5) || H.gaps[1], sd = o.x - .5 < G.gx ? -1 : 1; for (const d of [2, 3, 1, 4, 0, -1, -2, -3]) { const x = G.gx + d * sd, cells = [[x, TY], [x, TY + 1]]; if (!cells.every(([a, b]) => g[b] && g[b][a] === 'o')) continue; for (const [a, b] of cells) g[b][a] = 'P'; const T = shWorld(x, TY + 2);
    if (H.gaps.every((k) => fcWay(T, shWorld(k.x - .5, F1 - 1)))) return x; for (const [a, b] of cells) g[b][a] = 'o'; } return G.gx; }, tx = at();
  H.deco.push({ k: 'ck_truck', vk: 'helix', x: tx, y: F1 + 4.5, yaw: Math.PI / 2 }); H.truck = shWorld(tx, F1 + 6);
  const nar = innerWidth < 360; H.cy += nar ? .9 : 1.1; H.cx -= nar ? .5 : .3; H.cz *= .77; H.view0 = { cx: H.cx, cy: H.cy, cz: H.cz };
  const lv = Math.min(FW.top, H.lvl || FW.lvl), k = (.55 + .11 * H.units.filter((s) => !s.ally).length) * Math.min(1.2, 1 + .025 * (lv - FW.lvl)); H.wv = { i: 0, n: FW.n.map((n) => Math.max(3, Math.round(n * k))), q: [], at: H.t + 60 * FW.firstS, said: false }; }
function fwPut(H, gate, i, boss) { const lv = Math.min(FW.top, H.lvl || FW.lvl), zd = zombieTypes.raider, gun = !boss && i % 5 === 4, take = !boss && i % 5 < 3, hp = Math.round(zd.hp * FW.hp * (1 + .06 * (lv - FW.lvl)) * (boss ? 3 : take ? 1 : 1.15)), T = H.truck;
  H.zs.push({ type: 'raider', human: true, fk: 'helix', fac: 'helix', name: boss ? 'Helix captain' : 'Helix soldier', wpn: gun ? 'rifle' : boss ? 'sledge' : ['machete', 'crowbar', 'bat'][i % 3], ranged: gun, room: 'y', w: { x: T.x + (i % 2 ? 1.2 : -1.2), y: T.y + .4 }, gate, take, sly: take && rnd() < FW.sly, hp, max: hp, atk: zd.atk * FW.atk * (1 + .04 * (lv - FW.lvl)) * (boss ? 1.6 : 1), spd: (zd.chase || .012) * 1.35, off: (rnd() - .5) * 1.4, mode: 'idle', stateTicks: 0, target: null, moving: false, phase: rnd() * 100, carried: 0 }); }
const fwKept = (H) => FW.crates - H.gone;
function fwTick(H, live) { if (H.order && !(H.order.hp > 0)) H.order = null; const W = H.wv, F1 = H.cg.y1, c = H.homes[0], june = live.find((q) => q.ally && q.name.startsWith('June')) || live.find((q) => q.ally);
  for (const z of H.zs) if (z.carried && z.hp <= 0) { z.carried = 0; H.crates++; fcMark(z.w, '🥒 Saved!', '#7be08a'); shPanelTick(); }
  if (H.zs.some((z) => z.escaped)) { for (const s of H.units) { if (s.target && s.target.escaped) s.target = null; if (s.order && s.order.escaped) s.order = null; } if (H.order && H.order.escaped) H.order = null; H.zs = H.zs.filter((z) => !z.escaped); }
  if (H.gone >= FW.crates) return shEnd(false);
  const up = H.zs.filter((z) => z.hp > 0), sum = up.reduce((a, z) => a + z.hp, 0) + W.q.length * 1e6 + H.gone * 1e5 + H.crates * 1e4; if (W.sum !== sum) { W.sum = sum; W.sumAt = H.t; } W.slow = H.t - W.sumAt > 60 * 15;
  if (W.i < 4 && !W.said && H.t >= W.at - 60 * 5) { W.said = true; for (const k of fcGapsOf(W.i)) fcMark(shWorld(H.gaps[k].x - .5, F1), '❗ Here'); if (june) fcMark(june.w, ['They\'re at the gate!', `Now ${H.gaps[1].nm}!`, 'They\'re at both gaps!', 'Here come the rest!'][W.i], '#ffffff'); SFX('alarm'); shPanelTick(); }
  if (W.i < 4 && H.t >= W.at && !W.q.length && W.said) { const gs = fcGapsOf(W.i); for (let k = 0; k < W.n[W.i]; k++) W.q.push([k, gs[(k >> 1) % gs.length], H.t + k * FW.every, W.i === 3 && k === 1 ? 1 : 0]); W.i++; W.said = false; W.at = 1e12; }
  while (W.q.length && W.q[0][2] <= H.t && up.length < 40) { const [i, k, , boss] = W.q.shift(); fwPut(H, k, i, boss); break; }
  if (W.at > 1e11 && !W.q.length) { const n = H.zs.filter((z) => z.hp > 0).length; if (W.i < 4) { if (n <= 2 || W.slow) W.at = H.t + 60 * FW.gapS; } else if (!n) return shEnd(true);
    else if (!H.quit && (W.slow || !H.zs.some((z) => z.hp > 0 && z.take))) { H.quit = 1; const z = H.zs.find((q) => q.hp > 0); fcMark(z.w, 'Fall back!', '#ffffff'); shPanelTick(); } }   /* nobody left to carry: the others go home */
  if (W.i < 2 && H.t % 240 === 60) { c.fcHit = H.t; fcMark(c.w, '🥒 The cellar', '#ffffff'); }   /* where it is, until the second group */
  if (H.t % 90 === 0 && c && H.zs.some((z) => z.hp > 0 && z.mode === 'rsteal')) c.fcHit = H.t; }
function fwZed(z, live) { const H = S.sh, c = H.homes[0]; if (z.stuckT > H.t) { z.moving = false; return; }
  const busy = z.mode === 'zattack' || z.mode === 'zrecover', hit = z.hitT > 0; if (hit) z.hitT--; if (hit && !z.carried && !z.sly) z.madT = H.t + 200;
  const out = z.carried || H.quit || (z.take && !H.crates && z.mode !== 'rsteal');   /* on the way back to the truck */
  const see = out ? (z.carried ? .6 : .9) : z.take ? ((z.madT || 0) > H.t ? 1.8 : z.sly ? .7 : 1) : FW.see + (z.ranged ? 1 : 0), near = live.filter((s) => dist(s.w, z.w) < see + (busy ? .5 : 0));
  if (busy || (near.length && !(z.carried && z.madN > 1))) { if (z.mode === 'rsteal') { z.mode = 'idle'; z.goalB = null; } if (z.mode === 'zrecover' && z.stateTicks === 1 && z.carried) z.madN = (z.madN || 0) + 1; if (z.mode === 'patrol' || z.mode === 'rflee') z.mode = 'idle'; shZombieAI(z, near.length ? near : live); return; }   /* somebody in his way: he fights; with a crate on his back he hits twice at most and runs on */
  z.target = null;
  if (out) { z.mode = 'rflee'; z.goalB = null; if (dist(z.w, H.truck) < 1.1) { z.escaped = true; z.moving = false; if (z.carried) { z.carried = 0; H.gone++; fcMark(H.truck, '🥒 They got one!', '#ff6e62'); shPanelTick(); } return; }
    if (shGo(z, H.truck, z.spd * (z.carried ? FW.haul : FW.run), 'z')) z.escaped = !z.carried; return; }
  if (!z.inn) { const gp = H.gaps[z.gate || 0], to = shWorld(gp.x - .5 + z.off * .5, gp.y - 1), k = shCell(to); if (z.w.y > to.y + .4 && shOpen(k.x, k.y, 'z') === true) { z.mode = 'zchase'; if (!shGo(z, to, z.spd, 'z') && z.path) return; } z.inn = 1; z.path = null; }
  if (campDist(z, c) < (z.take ? 1.05 : 1.9)) { z.moving = false; if (!z.take) { z.mode = 'patrol'; z.faceW = { ...H.gaps[z.gate || 0], ...shWorld(H.gaps[z.gate || 0].x, H.cg.y1) }; return; }
    if (z.mode !== 'rsteal') { z.mode = 'rsteal'; z.goalB = { x: SH_AX + c.x, y: SH_AY + c.y, w: c.bw, h: c.bh }; z.grabT = 0; c.fcHit = H.t; } if (++z.grabT >= FW.grab) { z.goalB = null; z.mode = 'rflee'; if (H.crates > 0) { H.crates--; z.carried = 8; fcMark(z.w, '🥒 Got a crate!', '#ff6e62'); shPanelTick(); } } return; }
  if (z.mode === 'rsteal') { z.mode = 'idle'; z.goalB = null; } z.mode = 'zchase'; if (!z.cAt) z.cAt = campSpot(c, z); shGo(z, z.cAt, z.spd, 'z'); if (!z.path && campDist(z, c) >= 1.05) z.cAt = null; }
function fwTop(H) { const W = H.wv, s = Math.max(0, Math.ceil((W.at - H.t) / 60)), up = H.zs.filter((z) => z.hp > 0).length + W.q.length; return `<span class="sm">🥒 ${fwKept(H)}/${FW.crates} · ${W.at < 1e11 ? `Group ${W.i + 1}/4 · 0:${String(Math.min(59, s)).padStart(2, '0')}` : `Group ${W.i}/4 · ${up} left`}</span>${W.i < 2 && !H.units.some((q) => !q.ally && (q.fcOwn || q.shPost)) ? '<span class="sm fcSay">Send your teams to the two gaps</span>' : ''}`; }
function fwEnd(H, won, fled, hurt) {   /* fcEnd has brought everyone home */
  const n = won ? fwKept(H) : 0; fwOver(won ? 'won' : fled ? 'left' : 'lost'); fwTurn(); fcRest(won); let gift = null;
  if (won) { gift = { food: 4 + 3 * n, meds: n === FW.crates ? 4 : 2, cloth: 2 }; addLoot(gift, 'Greenwater'); facAdd('green', 12); renownGain(FC.ren, 'Greenwater defended'); } else { fcRuin(FC.ruin); if (fled) fcCool(); else facAdd('green', 4); }
  autoStaff(); statAdd('exp'); const ctx = hurt.length ? `${hurt.join(', ')} came home hurt.` : 'Everyone came home.';
  const msgs = won ? [n === FW.crates ? "They didn't get a single jar 😭" : `They got ${FW.crates - n} of our crates, but not the one thing they came for`, 'I need to show you what they were looking for. I\'ll come by soon', 'And we\'ll be there for your next boss night'] : fled ? ['You left. We saw', 'They took every jar, and three homes burned. They still didn\'t find what they came for'] : ['It was too many. You still came', 'Once your people were down, they took every jar, and three homes burned. They still didn\'t find what they came for'];
  showEventPopup({ now: 1, thread: 'green', ctx, msgs, title: won ? '🌿 GREENWATER STANDS' : '🌿 GREENWATER IS HURT', text: `${ctx} "${msgs.slice(0, 2).join('. ')}."`, gains: won ? `🥕 +${gift.food} · ✚ +${gift.meds} · 🧵 +${gift.cloth} · They join your next boss night` : '', buttons: [{ label: 'OK', say: won ? 'What did they come for?' : 'I\'m sorry, June', fn: () => {} }] });
  logEvent(won ? `🌿 The squad held Greenwater against Helix: ${n} of ${FW.crates} crates kept.` : '🌿 Helix emptied Greenwater\'s cellar.', 'important'); saveGame(); ui(); }

