/* ---------------- 3D.32 Zombie test page (?zoo): every zombie type lined up on the map, frozen, with name tags and a list.
   Since 3D.183 it shows one at a time (tap a card) with Stand / Walk / Run / Attack played on the spot; "Show all" is the line-up. Nothing is saved. */
const ZOO_ROWS = [['walker', 'crawler', 'runner', 'bloated', 'spitter', 'thrower', 'brute', 'sporehead', 'raider'], ['lasher', 'rotbomb', 'stalker', 'screamer', 'riot', 'burnt', 'dog', 'alpha', 'boss']], ZOO_GRID = [['lasher', 'rotbomb', 'stalker'], ['screamer', 'riot', 'burnt'], ['dog', 'alpha', 'boss'], ['walker', 'crawler', 'runner', 'bloated'], ['spitter', 'brute', 'sporehead', 'raider']];
/* 3D.182 the owner's 11 new models (16 Nov): looks only. Each stands in as a Walker (the Stag as a Dog) wearing the new model (z.mk); what they do in the game is not decided. */
const ZOO_BOSS = ['bloater', 'butcher', 'gatling'];   /* 3D.185 owner: the Bloater Queen, the Butcher and the Gatling Boss were missing from the page (the Mutant and the Stalker are in ZOO_ROWS) */
const zooBoss = (bk, x, y) => ({ type: 'boss', bk, boss: true, pw: 1, w: tc(x, y), hp: 260, max: 260, cool: 40, phase: 0, mode: 'zoo', stateTicks: 0, target: null, path: null, zoo: true });
const ZOO_NEW = [['digger', 'Digger'], ['lineman', 'Lineman'], ['splitter', 'Splitter'], ['stag', 'Stag'], ['bilespewer', 'Bile Spewer'], ['hazmat', 'Hazmat'], ['leaper', 'Leaper'], ['listener', 'Listener'], ['nurse', 'Nurse'], ['soldier_m', 'Soldier'], ['soldier_f', 'Soldier (f)']];
function zooLine() {
  S.z = []; ZOO_GRID.forEach((row, r) => row.forEach((t, i) => {
    const S0 = 11 + r * 2.1, D = -3 + (i - (row.length - 1) / 2) * 2.2, x = (S0 + D) / 2 + OFF, y = (S0 - D) / 2 + OFF;   /* a compact grid that runs across the screen (iso), north of the camp */
    if (t === 'raider') { const d = zombieTypes.raider; S.z.push({ type: 'raider', human: true, w: tc(x, y), home: tc(x, y), pw: 1, hp: d.hp, max: d.hp, cool: 40, phase: rnd() * 100, mode: 'zoo', stateTicks: 0, target: null, path: null, zoo: true }); return; }
    if (t === 'stalker') { S.z.push({ type: 'boss', bk: 'stalker', boss: true, pw: 1, w: tc(x, y), hp: 182, max: 182, cool: 40, phase: 0, mode: 'zoo', stateTicks: 0, target: null, path: null, zoo: true }); return; }   /* 3D.80 */
    if (t === 'boss') { S.z.push({ type: 'boss', boss: true, pw: 1, w: tc(x, y), hp: 260, max: 260, cool: 40, phase: 0, mode: 'zoo', stateTicks: 0, target: null, path: null, zoo: true }); return; }
    spawn(x, y, t); const z = S.z[S.z.length - 1]; z.zoo = true; z.mode = 'zoo'; z.hp = z.max;
  }));
  ZOO_NEW.forEach(([mk, name], n) => { const r = -1 - Math.floor(n / 4), row = Math.min(4, ZOO_NEW.length - Math.floor(n / 4) * 4), i = n % 4, S0 = 11 + r * 2.1, D = -3 + (i - (row - 1) / 2) * 2.2, x = (S0 + D) / 2 + OFF, y = (S0 - D) / 2 + OFF;   /* three more rows behind the others */
    for (const [tx, ty] of [...TREE_SPOTS, ...ROCK_SPOTS]) if (Math.abs(tx - x) < 1.6 && Math.abs(ty - y) < 1.6) { const t = treeNode(tx, ty); if (t.left) { t.left = 0; t.regrow = 1e9; if (window.ZH3D && ZH3D.dirty) ZH3D.dirty(); } }   /* no tree or rock in front of a new model */
    spawn(x, y, mk === 'stag' ? 'dog' : 'walker'); const z = S.z[S.z.length - 1]; z.zoo = true; z.mode = 'zoo'; z.hp = z.max; z.mk = mk; z.zn = name; });
  ZOO_BOSS.forEach((bk, i) => { const S0 = 11 - 4 * 2.1, D = -3 + (i - 1) * 3, x = (S0 + D) / 2 + OFF, y = (S0 - D) / 2 + OFF;   /* the three bosses stand behind everyone, wider apart */
    for (const [tx, ty] of [...TREE_SPOTS, ...ROCK_SPOTS]) if (Math.abs(tx - x) < 2 && Math.abs(ty - y) < 2) { const t = treeNode(tx, ty); if (t.left) { t.left = 0; t.regrow = 1e9; if (window.ZH3D && ZH3D.dirty) ZH3D.dirty(); } }
    S.z.push(zooBoss(bk, x, y)); });
}
/* ---------------- 3D.151 Gear test page (?gear): every weapon, armour, helmet and accessory in ITEMS, worn by a survivor.
   It reads ITEMS, so a new item shows up here by itself. Never saves. */
function gearGallery() {
  if ($('gearPanel')) return; const sp0 = simSpeed; simSpeed = 0; const a3 = (id) => !!(window.ZH3D && ZH3D.armor3d && ZH3D.armor3d(id));
  const TABS = [['armor', 'Armor'], ['head', 'Helmets'], ['weapon', 'Weapons'], ['acc', 'Accessories']], by = (sl) => Object.keys(ITEMS).filter((k) => ITEMS[k].slot === sl).sort((a, b) => (a3(b) ? 1 : 0) - (a3(a) ? 1 : 0) || (ITEMS[a].cost || 0) - (ITEMS[b].cost || 0));
  const fem = (q) => { try { return !!(window.ZHChars && ZHChars.look(q).sex === 'f'); } catch (e) { return false; } }, M = S.sv.find((q) => !fem(q)) || S.sv[0], F = S.sv.find((q) => fem(q)) || S.sv[1] || M;
  const fig = (s, id, pose) => { const it = ITEMS[id], old = s.eq; s.eq = { weapon: null, armor: null, head: null, acc: null, [it.slot]: id }; let u = null; try { u = ZH3D.figure(s, pose); } catch (e) { /* a broken item must not break the page */ } s.eq = old; return u; };
  const d = document.createElement('div'); d.id = 'gearPanel'; d.className = 'gearPanel'; let tab = 'armor', job = 0;
  d.innerHTML = `<div class="gh"><b>Gear test</b><span class="sm" id="gearN"></span><button class="act" id="gearExit">Exit</button></div><div class="gtabs">${TABS.map(([k, n]) => `<button class="gt" data-k="${k}">${n} <small>${by(k).length}</small></button>`).join('')}</div><div class="gbig" id="gearBig"></div><div class="ggrid" id="gearGrid"></div>`;
  document.body.appendChild(d);
  const big = (id) => { const it = ITEMS[id], poses = it.slot === 'weapon' ? [[M, 'ready'], [F, 'ready']] : [[M, 'ready'], [M, 'wave'], [M, 'cheer'], [F, 'ready'], [F, 'cheer']];
    $('gearBig').innerHTML = `<div class="gbf">${poses.map(([s, p]) => { const u = fig(s, id, p); return u ? `<img src="${u}" alt="">` : ''; }).join('')}</div><div class="gbt"><b>${esc(it.name)}</b> ${it.slot === 'armor' ? (a3(id) ? '<i class="g3">3D model</i>' : '<i class="g0">recolour only</i>') : ''}<br>${esc(itemText(it))} · ${it.cost} scrap${iQuip(id)}<br><span class="sm">id: ${id}${it.slot === 'weapon' ? ' · model: ' + (ZH3D.wModel(id) || 'bat') : it.shape ? ' · shape: ' + it.shape : ''}</span></div>`; $('gearBig').scrollIntoView({ block: 'nearest' }); };
  const show = (k) => { tab = k; const my = ++job, ids = by(k); d.querySelectorAll('.gt').forEach((b) => b.classList.toggle('on', b.dataset.k === k)); $('gearN').textContent = `${Object.keys(ITEMS).length} items · tap one to see it in every pose`; $('gearBig').innerHTML = '';
    $('gearGrid').innerHTML = ids.map((id) => `<button class="gc" data-id="${id}"><div class="gi" id="gi_${id}"></div><b>${esc(ITEMS[id].name)}</b>${ITEMS[id].slot === 'armor' && a3(id) ? '<i class="g3">3D</i>' : ''}<small>${esc(itemText(ITEMS[id]))}</small></button>`).join('');
    d.querySelectorAll('.gc').forEach((b) => { b.onclick = () => big(b.dataset.id); });
    let i = 0; const step = () => { if (my !== job) return; for (let n = 0; n < 2 && i < ids.length; n++, i++) { const u = fig(M, ids[i], 'ready'), el = $('gi_' + ids[i]); if (u && el) el.innerHTML = `<img src="${u}" alt="">`; } if (i < ids.length) setTimeout(step, 30); }; step(); };   /* two pictures per frame, so the page stays smooth */
  d.querySelectorAll('.gt').forEach((b) => { b.onclick = () => show(b.dataset.k); });
  $('gearExit').textContent = 'Back to the map'; $('gearExit').onclick = () => { job++; clearInterval(wait); d.remove(); simSpeed = sp0 || 1; };
  $('gearGrid').innerHTML = '<div class="sm" style="padding:20px">Loading the models…</div>';
  const wait = setInterval(() => { if (window.ZH3D && ZH3D.armorsReady() && ZH3D.figure(M, 'ready')) { clearInterval(wait); d.querySelectorAll('.gt small').forEach((e, i) => { e.textContent = by(TABS[i][0]).length; }); show('armor'); } }, 300);
}
/* 3D.152 the gear test on the map: one dummy survivor per item, lined up north of the camp, with a few Walkers to fight.
   Tabs pick the slot; the line-up reads ITEMS, so new gear appears by itself. Never saves. */
const GEAR_TABS = [['armor', 'Armor'], ['head', 'Helmets'], ['weapon', 'Weapons'], ['acc', 'Accessories']];
let gearTab = 'armor';
function gearLine() {
  const a3 = (id) => !!(window.ZH3D && ZH3D.armor3d && ZH3D.armor3d(id)), ids = Object.keys(ITEMS).filter((k) => ITEMS[k].slot === gearTab).sort((a, b) => (a3(b) ? 1 : 0) - (a3(a) ? 1 : 0) || (ITEMS[a].cost || 0) - (ITEMS[b].cost || 0));
  const per = 5, rows = Math.ceil(ids.length / per), S00 = 17.5 - rows * 2.5, spot = (r, i, n) => { const S0 = S00 + r * 2.5, D = -3 + (i - (n - 1) / 2) * 2; return [(S0 + D) / 2 + OFF, (S0 - D) / 2 + OFF]; };   /* four across so the name tags don't overlap; the last row sits just north of the camp */
  S.sv = []; S.z = []; S.inv = {}; S.mat = 0;
  { const pts = []; for (let r = 0; r <= rows + 1; r++) for (let i = 0; i < per; i++) pts.push(spot(r, i, per)); for (const [tx, ty] of [...TREE_SPOTS, ...ROCK_SPOTS]) if (pts.some(([x, y]) => Math.abs(tx - x) < 1.6 && Math.abs(ty - y) < 1.6)) { const n = treeNode(tx, ty); n.left = 0; n.regrow = 1e9; } if (window.ZH3D && ZH3D.dirty) ZH3D.dirty(); }   /* 3D.152 clear the trees and rocks off the line-up so nobody stands inside one */
  ids.forEach((id, k) => { const r = Math.floor(k / per), n = Math.min(per, ids.length - r * per), [x, y] = spot(r, k % per, n), q = mk(FIRST_NAMES[(k * 7 + 3) % FIRST_NAMES.length], 'Guard', 3, x, y, k);
    q.eq = { weapon: null, armor: null, head: null, acc: null, [gearTab]: id }; q.dummy = true; q.tag = ITEMS[id].name; q.gid = id; q.resident = true; q.max = 400; q.hp = 400; S.sv.push(q); });
  for (let i = 0; i < 4; i++) { const [x, y] = spot(rows + .6, i, 4); spawn(x, y, 'walker'); const z = S.z[S.z.length - 1]; z.zoo = true; z.mode = 'zoo'; z.hp = z.max; }   /* four Walkers in front of the line-up */
  if (typeof autoStaff === 'function') try { autoStaff(); } catch (e) { /* no posts for dummies */ }
  { const Sm = S00 + Math.max(0, rows - 1.6) * 2.5, D = -3; centerOn((Sm + D) / 2 + OFF, (Sm - D) / 2 + OFF, Math.max(.85, Math.min(1.2, VW / 360))); }   /* open on the front rows and the Walkers; drag up for the rest */
  const row = $('gearRow'); if (row) { row.innerHTML = ids.map((id) => `<button class="zc" data-id="${id}"><b>${esc(ITEMS[id].name)}</b>${gearTab === 'armor' && a3(id) ? '<i>3D</i>' : ''}<small>${esc(itemText(ITEMS[id])) || '—'}</small></button>`).join('');
    row.querySelectorAll('.zc').forEach((b) => { b.onclick = () => { const id = b.dataset.id, q = S.sv.find((v) => v.gid === id), it = ITEMS[id]; if (q) centerOn(q.w.x, q.w.y, 2.4); $('gearInfo').innerHTML = `<b>${esc(it.name)}</b> · ${esc(itemText(it))} · ${it.cost} scrap${iQuip(id)}`; }; }); }
  document.querySelectorAll('#gearMap .gt').forEach((b) => b.classList.toggle('on', b.dataset.k === gearTab));
  if ($('gearInfo')) $('gearInfo').innerHTML = 'Each dummy wears one item, with its name under the feet. Tap a card to fly to it. Four Walkers stand in front.';
}
function gearStart() {
  S.mission = null; simSpeed = 1;
  const d = document.createElement('div'); d.id = 'gearMap'; d.className = 'zooPanel';
  d.innerHTML = `<div class="zh"><b>Gear test</b><span class="sm">${Object.keys(ITEMS).length} items</span><button class="act" id="gmHide" style="margin-left:auto;min-height:30px;padding:0 12px;font-size:12px">Hide</button></div><div id="gmBody"><div class="gtabs">${GEAR_TABS.map(([k, n]) => `<button class="gt" data-k="${k}">${n}</button>`).join('')}</div><div class="zrow" id="gearRow"></div><div class="zinfo" id="gearInfo"></div><div class="zbtns"><button class="act" id="gmExit">Exit</button><button class="act" id="gmLine">Line up</button><button class="act" id="gmWalk">Walk about</button><button class="act go" id="gmGo">Walkers attack</button></div><div class="zbtns" style="margin-top:6px"><button class="act" id="gmGal">Open the picture gallery</button></div></div>`;
  $('world').appendChild(d);
  d.querySelectorAll('.gt').forEach((b) => { b.onclick = () => { gearTab = b.dataset.k; gearLine(); }; });
  $('gmExit').onclick = () => { const q = new URLSearchParams(location.search); q.delete('gear'); location.search = q.toString(); };
  $('gmLine').onclick = gearLine; $('gmGal').onclick = gearGallery; $('gmHide').onclick = () => { const b = $('gmBody'), h = !b.hidden; b.hidden = h; $('gmHide').textContent = h ? 'Show' : 'Hide'; };   /* fold the panel away to see the whole line-up */
  $('gmWalk').onclick = () => { for (const q of S.sv) if (q.dummy) { q.go = true; q.mode = 'free'; q.stateTicks = 0; } $('gearInfo').innerHTML = 'The dummies are living in the town now: walking, working and resting. "Line up" brings them back.'; };
  $('gmGo').onclick = () => { for (const q of S.sv) if (q.dummy) { q.go = true; q.mode = 'free'; q.stateTicks = 0; } const n = S.z.filter((z) => z.zoo).length; for (const z of S.z) { z.zoo = false; z.mode = 'appear'; z.stateTicks = 0; z.siege = true; } if (!n) for (let i = 0; i < 4; i++) { const q = S.sv[Math.floor(rnd() * S.sv.length)]; if (q) spawn(q.w.x + 3 + i * .6, q.w.y + 3, 'walker'); } $('gearInfo').innerHTML = 'The Walkers are loose and the dummies fight back. Tap again for four more Walkers.'; };
  gearLine(); const wait = setInterval(() => { if (window.ZH3D && ZH3D.armorsReady && ZH3D.armorsReady()) { clearInterval(wait); gearLine(); } }, 400);   /* line up again once every model is in, so the 3D tags and order are right */
}
/* 3D.183 owner: "too many of them in that map and when I let them attack, I can't follow them". The page now shows ONE zombie at a time, big,
   turning on the spot, with a survivor beside it for size (3D.184), and four buttons play it standing, walking, running or attacking in place (z.show; js/render3d.js draws it and the
   simulation still sees a frozen 'zoo' zombie). "Show all" brings the old line-up back; the buttons then work on every zombie in it. */
const ZOO_Z = 4.2;   /* how close these test pages look: their own number, not the player's limit */
let zooOne = null, zooAct = 'stand', zooTurn = true;
const ZOO_RUNS = (t) => ['runner', 'dog', 'stag', 'lasher', 'stalker'].includes(t);   /* the kinds that run in the game */
const zooIs = (q, t) => ZOO_NEW.some(([mk]) => mk === t) ? q.mk === t : !q.mk && (t === 'boss' ? q.type === 'boss' && !q.bk : q.type === t || q.bk === t);
const zooName = (t) => { const n = ZOO_NEW.find(([mk]) => mk === t); return n ? n[1] : ZOO_BOSS.includes(t) ? BOSS_KINDS[t].name + ' (boss)' : t === 'stalker' ? 'Stalker (boss)' : (zombieTypes[t] && zombieTypes[t].name) || 'Mutant Boss'; };
function zooApply() {   /* hand the chosen action to every zombie on show, and light the buttons */
  for (const z of S.z) if (z.zoo) z.show = { act: zooAct, turn: zooTurn, yaw: z.show ? z.show.yaw : null };
  const d = $('zooPanel'); if (!d) return;
  d.querySelectorAll('.zact .act[data-a]').forEach((b) => b.classList.toggle('on', b.dataset.a === zooAct)); $('zooTurn').classList.toggle('on', zooTurn); $('zooTurn').textContent = zooTurn ? 'Turning' : 'Turn';
  d.querySelectorAll('.zc').forEach((b) => b.classList.toggle('on', b.dataset.t === zooOne)); $('zooAll').textContent = zooOne ? 'Show all' : 'One at a time'; $('zooGo').textContent = zooOne ? 'Send it to town' : 'Let them attack';
}
function zooInfo(t) {
  const isNew = ZOO_NEW.some(([mk]) => mk === t), bk = ZOO_BOSS.includes(t) ? BOSS_KINDS[t] : null, def = zombieTypes[t] || (t === 'stalker' ? { hp: 182, atk: 15, chase: .009, desc: BOSS_KINDS.stalker.line } : bk ? { hp: Math.round(260 * bk.hp), atk: Math.round(14 * bk.atk), chase: .009 * bk.spd, desc: t === 'gatling' ? 'The one zombie with a weapon: the gun is part of his arm.' : 'One of the bosses that can come instead of the Mutant.' } : null);
  const what = isNew ? `new model, looks only<br>${t === 'stag' ? 'Moves like a Dog for now.' : 'Moves like a Walker for now.'} What it does in the game is not decided.`
    : `HP ${(def && def.hp) || 260} · ATK ${(def && def.atk) || 14} · speed ${def ? Math.round(def.chase * 1000) : 9}<br>${esc((def && def.desc) || (t === 'boss' ? 'The big mutant that comes every few nights.' : t === 'raider' ? 'Human enemy: steals from your stockpile and runs.' : 'A regular in every wave.'))}`;
  $('zooInfo').innerHTML = `<b>${esc(zooName(t))}</b> · ${what}${zooAct === 'run' && !ZOO_RUNS(t) ? '<br>This kind never runs in the game, so it keeps walking.' : ''}`;
}
function zooRef(x, y) {   /* 3D.184 owner: a survivor beside the zombie, for size. He stands still, faces the camera, and nobody fights */
  S.sv = S.sv.filter((q) => !q.zooRef); if (x == null) return;
  const q = mk('Sam', 'Guard', 1, x, y, 0); q.eq = { weapon: null, armor: null, head: null, acc: null }; q.dummy = true; q.zooRef = true; q.tag = 'Survivor'; q.resident = true; q.faceW = { x: q.w.x + 5, y: q.w.y + 5 }; S.sv.push(q);
}
function zooShow(t) {   /* one zombie alone, in the open, close up */
  for (const q of S.z) q.escaped = true;   /* the one before leaves at once, with no death fall */
  zooOne = t; zooLine(); let z = S.z.find((q) => zooIs(q, t)); S.z = [];
  if (!z && ZOO_BOSS.includes(t)) z = zooBoss(t, 0, 0);
  if (!z && zombieTypes[t]) { spawn(0, 0, t); z = S.z[S.z.length - 1]; z.zoo = true; z.mode = 'zoo'; z.hp = z.max; }   /* a kind the line-up has no room for (the Thrower) */
  S.z = z ? [z] : [];
  const S0 = 11 - 2 * 2.1, x = (S0 - 3) / 2 + OFF, y = (S0 + 3) / 2 + OFF; if (z) { z.w = tc(x, y); if (z.home) z.home = tc(x, y); }   /* open ground north of the town, away from the fence */
  for (const [tx, ty] of [...TREE_SPOTS, ...ROCK_SPOTS]) if (Math.abs(tx - x) < 3 && Math.abs(ty - y) < 3) { const n = treeNode(tx, ty); if (n.left) { n.left = 0; n.regrow = 1e9; if (window.ZH3D && ZH3D.dirty) ZH3D.dirty(); } }
  zooRef(x + .5, y - .5);
  centerOn(x + .75, y + .25, ZOO_Z); cam.y -= VH * .09; clampCam(); zooApply(); zooInfo(t);   /* the panel covers the lower half: the zombie stands in the upper one */
}
function zooAll() { for (const q of S.z) q.escaped = true; zooRef(); zooOne = null; zooLine(); centerOn(6.3 + OFF, 9.3 + OFF, Math.max(.95, Math.min(1.3, VW / 330))); zooApply(); $('zooInfo').innerHTML = 'Everyone lined up. The buttons work on all of them at once. Tap a card to see one alone.'; }
/* ---------------- 3D.190 Survivor test page (?svt): one survivor in the open, turning, playing whichever animation is tapped (owner, 17 Nov:
   "like the zombie test but for the survivor, where I can click through the animations"). Looks only: nothing here changes a real game. */
const SVT_GROUPS = [
  ['Moving', ['idle', 'walk', 'jog', 'run', 'walk_f', 'limp_walk', 'carry_idle', 'carry_walk', 'rescue', 'pickup']],
  ['Everyday', ['talk', 'wave', 'cheer', 'sit', 'sit_f', 'eat', 'sleep']],
  ['Work', ['work_chop', 'work_hammer', 'work_dig', 'work_tinker', 'work_barricade']],
  ['Melee', ['melee_hold_idle', 'melee_hold_walk', 'melee_hold_jog', 'punch', 'shove', 'melee_swing_a', 'melee_swing_b', 'melee_swing_c', 'melee_combo_1', 'melee_combo_2', 'melee_combo_3', 'melee_combo2h_1', 'melee_combo2h_2', 'melee_combo2h_3']],
  ['Two-handed', ['melee2h_hold_idle', 'melee2h_swing_a', 'melee2h_swing_b', 'melee2h_swing_c', 'spear_hold_idle', 'spear_stab']],
  ['Guns', ['gun_hold_idle', 'gun_hold_walk', 'gun_hold_jog', 'gun_fire', 'pistol_fire', 'gun_reload']],
  ['Hurt', ['hurt', 'melee_hold_hurt', 'gun_hold_hurt', 'grabbed', 'knockdown', 'collapse']]];
const SVT_NAME = { idle: 'Stand', walk: 'Walk', jog: 'Jog', run: 'Run', walk_f: 'Walk (woman, calm)', limp_walk: 'Limp', carry_idle: 'Carry, standing', carry_walk: 'Carry, walking', rescue: 'Pushing the rescue cart', pickup: 'Pick up',
  talk: 'Talk', wave: 'Wave', cheer: 'Cheer', sit: 'Sit', sit_f: 'Sit (woman)', eat: 'Eat', sleep: 'Sleep', work_chop: 'Chop', work_hammer: 'Hammer', work_dig: 'Dig', work_tinker: 'Tinker', work_barricade: 'Board up',
  melee_hold_idle: 'Melee stance', melee_hold_walk: 'Walk with melee weapon', melee_hold_jog: 'Jog with melee weapon', gun_hold_jog: 'Jog with gun', punch: 'Punch', shove: 'Shove', melee_swing_a: 'Swing 1', melee_swing_b: 'Swing 2', melee_swing_c: 'Swing 3 (rising)', melee2h_hold_idle: 'Two-hand stance', melee2h_swing_a: 'Two-hand A (level)', melee2h_swing_b: 'Two-hand B (backhand)', melee2h_swing_c: 'Two-hand C (overhead slam)', spear_hold_idle: 'Spear stance', spear_stab: 'Spear stab',
  melee_combo_1: 'Combo 1', melee_combo_2: 'Combo 2', melee_combo_3: 'Combo 3', melee_combo2h_1: 'Two-hand combo 1', melee_combo2h_2: 'Two-hand combo 2', melee_combo2h_3: 'Two-hand combo 3',
  gun_hold_idle: 'Gun stance', gun_hold_walk: 'Walk with gun', gun_fire: 'Fire rifle', pistol_fire: 'Fire pistol', gun_reload: 'Reload', hurt: 'Hurt', melee_hold_hurt: 'Hurt (melee)', gun_hold_hurt: 'Hurt (gun)', grabbed: 'Grabbed', knockdown: 'Knocked down', collapse: 'Collapse' };
const SVT_REAL = new Set(['run', 'carry_idle', 'talk', 'wave', 'melee_hold_idle', 'gun_hold_idle', 'gun_reload', 'idle', 'walk', 'walk_f', 'jog', 'carry_walk', 'melee_hold_walk', 'melee_hold_jog', 'gun_hold_walk', 'gun_hold_jog']);   /* the clips that are already recordings of real people; add to this as they are replaced (W63) */
const SVT_PART = new Set(['carry_idle', 'talk', 'wave', 'melee_hold_idle', 'gun_hold_idle', 'gun_reload']);   /* recorded body, old arms */
const SVT_TWO = new Set(['melee2h_swing_a', 'melee2h_swing_b', 'melee2h_swing_c', 'spear_stab']);   /* 3D.207 the body from a recording of a real person, both hands on the weapon; 3D.208: A a baseball swing, B the same swing mirrored (the backhand), C (3D.209) a real overhead chop, arms and weapon both from the recording, the stab a boxer's lunge */
const SVT_FIST = new Set(['punch', 'shove', 'hurt', 'melee_hold_hurt', 'gun_hold_hurt', 'grabbed', 'knockdown', 'collapse', 'work_chop', 'work_hammer', 'work_dig', 'work_tinker', 'work_barricade', 'cheer', 'pickup', 'limp_walk', 'rescue', 'sit', 'sit_f', 'eat', 'sleep']);   /* 3D.243 the everyday group too */   /* 3D.242 the work group too */   /* 3D.239 the hurt group too */   /* 3D.237 the old hand-made punch and shove, corrected (owner, 19 Nov: the recorded ones of 3D.236 were not good): feet on the ground; the shove's arms come in, then push out straight */
const SVT_SWING = new Set(['melee_swing_a', 'melee_swing_b', 'melee_swing_c']);   /* 3D.205: Swing 4 (overhead) taken out of the one-handed set (owner, 18 Nov); its clip stays in the model file, unused, for the two-handed set (W84). Swing 3 is a new rising cut. */   /* 3D.201 the old hand-made swings, corrected by tools/art/b3d/fixswing.py (owner, 18 Nov: the recorded swings of 3D.198 looked weak) */
let svtClip = 'walk', svtTurn = true, svtFem = false, svtList = [], svtTab = 0, svtFounder = null, svtBeside = false, svtArm = null, svtHat = null;
/* 3D.530 W319 (owner, 15 Dec: "Put the character into the character test in the game"): the four founders on this page. Who: a newcomer or Marcus, Lena, Ben, Amy
   (their own heads and looks, as in a town); Outfits and Hats tabs next to the animation groups; Beside puts a newcomer next to them, in the same clothes, for comparison. */
const SVT_FOUNDERS = { Marcus: ['Guard', 1, false], Lena: ['Scavenger', 3, true], Amy: ['Medic', 2, true], Ben: ['Farmer', 4, false] };
const SVT_WEAR = [['Outfits', 'armor'], ['Hats', 'head']];
const svtTabs = () => [...SVT_GROUPS.map((g) => g[0]), ...SVT_WEAR.map((w) => w[0])];
const svtAll = () => S.sv.filter((q) => q.svt || q.svt2);
const svtWho = () => S.sv.find((q) => q.svt);
const svtWearIds = (sl) => { const a3 = (id) => !!(window.ZH3D && ZH3D.armor3d && ZH3D.armor3d(id)); return Object.keys(ITEMS).filter((k) => ITEMS[k].slot === sl).sort((a, b) => (a3(b) ? 1 : 0) - (a3(a) ? 1 : 0) || (ITEMS[a].cost || 0) - (ITEMS[b].cost || 0)); };
function svtPut() {   /* (re)make the survivor (and the newcomer beside, if asked): new person objects, so the renderer builds the right body */
  const old = svtWho(), yaw = old && old.show ? old.show.yaw : null; S.sv = S.sv.filter((q) => !q.svt && !q.svt2); S.z = [];
  const S0 = 11 - 2 * 2.1, x = (S0 - 3) / 2 + OFF + .25, y = (S0 + 3) / 2 + OFF - .25, two = svtFounder && svtBeside, d = two ? .26 : 0;   /* the Zombie test's open spot north of the town */
  for (const [tx, ty] of [...TREE_SPOTS, ...ROCK_SPOTS]) if (Math.abs(tx - x) < 4 && Math.abs(ty - y) < 4) { const n = treeNode(tx, ty); if (n.left) { n.left = 0; n.regrow = 1e9; if (window.ZH3D && ZH3D.dirty) ZH3D.dirty(); } }
  const eq = () => ({ weapon: null, armor: svtArm, head: svtHat, acc: null });
  const nc = (px, py, mark) => { const q = mk(svtFem ? 'Maya' : 'Sam', 'Civilian', 1, px, py, 0); q.look = { sex: svtFem ? 'f' : 'm', skin: 1, hair: 2 }; q.eq = eq(); q.dummy = true; q[mark] = true; q.resident = true; q.tag = svtFem ? 'Newcomer (woman)' : 'Newcomer (man)'; q.show = { clip: svtClip, turn: svtTurn, yaw }; S.sv.push(q); };
  if (svtFounder) { const [job, i] = SVT_FOUNDERS[svtFounder], q = mk(svtFounder, job, 1, x - d, y + d, i); q.founder = svtFounder; q.eq = eq(); q.dummy = true; q.svt = true; q.resident = true; q.tag = svtFounder; q.show = { clip: svtClip, turn: svtTurn, yaw }; S.sv.push(q); if (two) nc(x + d, y - d, 'svt2'); }
  else nc(x, y, 'svt');
  svtAim();
}
/* 3D.200 the survivor stands in the middle of the part of the screen the panel leaves free (owner, 18 Nov: on the phone the menu covered the whole screen and the character could not be seen) */
let svtAimN = 0;
function svtAim() {
  const A = svtAll(), d = $('zooPanel'); if (!A.length) return; const q = { w: { x: A.reduce((t, v) => t + v.w.x, 0) / A.length, y: A.reduce((t, v) => t + v.w.y, 0) / A.length } };
  centerOn(q.w.x + .3, q.w.y + .3, ZOO_Z * (A.length > 1 ? 1.35 : 1.5)); if (!d || !(window.ZH3D && ZH3D.screenOf)) return;   /* one person fills the free part of the screen */
  /* where the survivor is on screen is measured (the 3D camera is tilted), then the view is slid until the survivor's middle sits a little below the middle of the free part */
  const my = ++svtAimN, mid = () => { const wr = $('world').getBoundingClientRect(); return (ZH3D.screenOf(q.w.x, q.w.y, 0).y + ZH3D.screenOf(q.w.x, q.w.y, 1.15).y) / 2 * wr.height; };
  const want = () => { const wr = $('world').getBoundingClientRect(); return Math.max(120, d.getBoundingClientRect().top - wr.top) * .55; };
  const wait = (fn) => setTimeout(() => requestAnimationFrame(fn), 280);   /* the camera eases to its place, so each look waits for it to settle */
  wait(() => { if (my !== svtAimN) return; const m0 = mid(); cam.y += 24; wait(() => { if (my !== svtAimN) return; const k = (mid() - m0) / 24; if (Math.abs(k) < .01) return;
    let n = 0; const fix = () => { if (my !== svtAimN) return; const e = want() - mid(); if (Math.abs(e) > 4 && n++ < 5) { cam.y += e / k; wait(fix); } }; fix(); }); });
}
function svtApply(again) {
  const q = svtWho(); for (const v of svtAll()) v.show = { clip: svtClip, turn: svtTurn, yaw: q && q.show ? q.show.yaw : null, again: !!again };
  const d = $('zooPanel'); if (!d) return; const i = svtList.indexOf(svtClip), info = (window.ZH3D && ZH3D.survivorClips ? ZH3D.survivorClips(svtFem) : []).find((c) => c.name === svtClip);
  const g = svtTab, wear = g - SVT_GROUPS.length;
  d.querySelectorAll('.zt[data-g]').forEach((b) => b.classList.toggle('on', +b.dataset.g === g));
  d.querySelectorAll('.zt[data-w]').forEach((b) => b.classList.toggle('on', b.dataset.w === (svtFounder || '')));
  $('svtBeside').classList.toggle('on', svtBeside); $('svtBeside').style.display = svtFounder ? '' : 'none';
  if (wear < 0) {
    $('svtRow').innerHTML = SVT_GROUPS[g][1].map((c) => `<button class="zc${c === svtClip ? ' on' : ''}" data-c="${c}"><b>${esc(SVT_NAME[c] || c)}</b>${SVT_REAL.has(c) || SVT_TWO.has(c) ? '<i>REAL</i>' : SVT_SWING.has(c) || SVT_FIST.has(c) ? '<i>FIXED</i>' : ''}</button>`).join('');
    $('svtRow').querySelectorAll('.zc').forEach((b) => { b.onclick = () => { svtClip = b.dataset.c; svtApply(true); }; if (b.dataset.c === svtClip) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  } else {
    const sl = SVT_WEAR[wear][1], cur = sl === 'armor' ? svtArm : svtHat, a3 = (id) => !!(window.ZH3D && ZH3D.armor3d && ZH3D.armor3d(id));
    $('svtRow').innerHTML = [null, ...svtWearIds(sl)].map((id) => `<button class="zc${id === cur ? ' on' : ''}" data-id="${id || ''}"><b>${id ? esc(ITEMS[id].name) : 'None'}</b>${sl === 'armor' && id && a3(id) ? '<i>3D</i>' : ''}</button>`).join('');
    $('svtRow').querySelectorAll('.zc').forEach((b) => { b.onclick = () => { if (sl === 'armor') svtArm = b.dataset.id || null; else svtHat = b.dataset.id || null; for (const v of svtAll()) v.eq = { weapon: null, armor: svtArm, head: svtHat, acc: null }; svtApply(); }; if (b.dataset.id === (cur || '')) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
  }
  $('svtTurn').classList.toggle('on', svtTurn); $('svtSex').textContent = svtFem ? 'Woman' : 'Man'; $('svtSex').style.display = !svtFounder || svtBeside ? '' : 'none';
  const who = svtFounder ? `<b>${svtFounder}</b>${svtBeside ? ' with a newcomer' : ''} · ` : '', worn = [svtArm && ITEMS[svtArm].name, svtHat && ITEMS[svtHat].name].filter(Boolean).join(', ');
  if (wear >= 0) { $('zooInfo').innerHTML = `${who}${worn ? 'wearing ' + esc(worn) : 'no outfit or hat'} · ${esc(SVT_NAME[svtClip] || svtClip)}`; return; }
  $('zooInfo').innerHTML = `${who}<b>${esc(SVT_NAME[svtClip] || svtClip)}</b> · ${i + 1} of ${svtList.length}${info ? ' · ' + info.dur.toFixed(1) + ' s' : ''} · ${SVT_TWO.has(svtClip) ? 'new: the body of a real person, both hands on the weapon' : /^melee2h|^spear/.test(svtClip) ? 'new: ready stance, both hands on the weapon' : SVT_FIST.has(svtClip) ? 'the old one, corrected: feet on the ground' : SVT_SWING.has(svtClip) ? 'the old swing, corrected: nothing passes through the head' : SVT_REAL.has(svtClip) ? (SVT_PART.has(svtClip) ? 'new: recorded body, old arms' : 'a real recording') : 'old, still to replace'}`;
}
function svtStart() {
  S.mission = null; simSpeed = 1; zooLine(); S.z = []; svtList = SVT_GROUPS.flatMap((g) => g[1]);
  const d = document.createElement('div'); d.id = 'zooPanel'; d.className = 'zooPanel svt';
  /* 3D.200 a short panel: one row of group tabs, one row with that group's animations, one line of facts, one row of buttons */
  d.innerHTML = `<div class="zh"><b>Survivor test</b><span class="sm">${svtList.length} animations</span><button class="act zs" id="svtSex">Man</button><button class="act zs" id="zooExit">Exit</button></div>` +
    `<div class="zrow ztabs">${['Newcomer', ...Object.keys(SVT_FOUNDERS)].map((n) => `<button class="zt" data-w="${n === 'Newcomer' ? '' : n}">${n}</button>`).join('')}<button class="zt" id="svtBeside">+ Beside</button></div><div class="zrow ztabs">${svtTabs().map((g, k) => [g, k]).sort((a, b) => (b[1] >= SVT_GROUPS.length) - (a[1] >= SVT_GROUPS.length)).map(([g, k]) => `<button class="zt" data-g="${k}">${g}</button>`).join('')}</div><div class="zrow" id="svtRow"></div>` +
    `<div class="zinfo" id="zooInfo"></div><div class="zbtns zact"><button class="act" id="svtPrev">◀ Back</button><button class="act" id="svtNext">Next ▶</button><button class="act" id="svtAgain">Again</button><button class="act" id="svtTurn">Turn</button></div>`;
  $('world').appendChild(d); $('app').classList.add('svtOn'); document.documentElement.classList.add('svtOn');   /* 3D.530 the radio card and the search pill stay off this page too */   /* 3D.200 nothing but the survivor and this panel: the game's own bars and buttons are hidden here */
  d.querySelectorAll('.zt[data-g]').forEach((b) => { b.onclick = () => { svtTab = +b.dataset.g; if (svtTab < SVT_GROUPS.length) svtClip = SVT_GROUPS[svtTab][1][0]; svtApply(true); }; });
  d.querySelectorAll('.zt[data-w]').forEach((b) => { b.onclick = () => { svtFounder = b.dataset.w || null; if (svtFounder) svtFem = SVT_FOUNDERS[svtFounder][2]; svtPut(); svtApply(true); }; });
  $('svtBeside').onclick = () => { svtBeside = !svtBeside; svtPut(); svtApply(true); };
  const step = (k) => { svtClip = svtList[(svtList.indexOf(svtClip) + k + svtList.length) % svtList.length]; svtTab = SVT_GROUPS.findIndex((x) => x[1].includes(svtClip)); svtApply(true); };
  $('svtPrev').onclick = () => step(-1); $('svtNext').onclick = () => step(1); $('svtAgain').onclick = () => svtApply(true);
  $('svtTurn').onclick = () => { svtTurn = !svtTurn; svtApply(); }; $('svtSex').onclick = () => { svtFem = !svtFem; svtPut(); svtApply(); };
  $('zooExit').onclick = () => { const q = new URLSearchParams(location.search); q.delete('svt'); location.search = q.toString(); };
  svtPut(); svtApply(); svtAim(); addEventListener('resize', () => setTimeout(svtAim, 60));
  const clean = () => { if (S.z.length) { for (const z of S.z) z.escaped = true; S.z = []; } requestAnimationFrame(clean); }; clean();   /* no zombies on the stage */
}
/* 3D.580 Stronghold test (?shlab=1, owner, 19 Dec: "can you do a stronghold test app in the game like the zombie and building and character. I don't want
   to mix it into the actual game"): the practice page with what is being tried for strongholds switched on (SHLAB): the gloom (the Clinic first), the
   closer camera and its zoom-out limit. The real game's strongholds and practice stay as they were. Never saves, like the other test pages. */
/* 3D.593 (owner, 20 Dec: "The strong hold test is not working at all. It is giving me an error"): the Tests sheet opened each test by clicking its title-screen button, and the live page's index.html has no Stronghold test or Building test button, so the tap threw. Each row now opens its test page itself. */
function ptGoTest(k) { const q = new URLSearchParams(location.search); q.set(k, '1'); location.search = q.toString(); }
function shlabStart() { S.mission = null; simSpeed = 1; S.z = []; const exit = () => { const q = new URLSearchParams(location.search); q.delete('shlab'); location.search = q.toString(); };
  expSel.pr = { map: 'clinic', n: 4, goal: 'loot', lv: prRecLv('clinic', 4), night: false }; document.documentElement.classList.add('shlabPage');   /* overnight 20 Dec: the level the Clinic recommends; the page hides the town's own top bar, mission and alerts (css/cozy.css) */ const open = () => { if (!worldOK) return setTimeout(open, 300); showShPractice(exit); const b = $('pBack'); if (b) b.dataset.t = 'Exit'; }; setTimeout(open, 600); }   /* after the world has loaded (the loading card covered it) */
/* Building test (?bld=1, owner, 18 Dec: "Put all of them into a new test like the survivor and zombie where I can view them", then "We need to
   show them on the actual map so we can see the scale and actual look"): every building stands on the real map, at the game's own scale and
   camera, beside the Camp, with the founders walking about. Tap a card, or Back / Next, and the camera goes to it; Zoom steps the camera in
   and out (pinch and drag work too); Close-up shows it alone, big, and Turn walks round it there. Old look / New look reloads the page with
   the study's look (?look=2) or the look the game has now (?look=1). Never saves, like the other test pages. */
let bldType = null, bldAng = 0, bldTimer = 0, bldClose = false, bldZ = 1.5; const bldAt = {};
const bldLook = () => (QS.get('look') === '2' || (QS.get('look') !== '1' && (() => { try { return localStorage.getItem('zhLook') !== '1'; } catch (e) { return true; } })()));   /* 3D.605: the new look is the default */
let BLD_LIST = [];
function bldLayout() {   /* every kind once, packed round the Camp with a tile between, on the biggest territory */
  Wd.setTerritory(Wd.TERRITORY.length - 1);
  const hq = world.buildings.find((b) => b.type === 'hq'); world.buildings = hq ? [hq] : []; world.sites = [];
  const B = Wd.BUILD, cx = hq ? hq.x + hq.w / 2 : (B.x0 + B.x1) / 2, cy = hq ? hq.y + hq.h / 2 : (B.y0 + B.y1) / 2, cand = [];
  for (let y = B.y0; y <= B.y1; y++) for (let x = B.x0; x <= B.x1; x++) cand.push([x, y, Math.hypot(x - cx, (y - cy) * 1.05)]);
  cand.sort((p, q) => p[2] - q[2]);
  const near = (x, y, w, h) => world.buildings.some((b) => !(x + w + 1 <= b.x || b.x + b.w + 1 <= x || y + h + 1 <= b.y || b.y + b.h + 1 <= y));
  const big = BLD_LIST.slice().sort((p, q) => (DEFS[q].w * DEFS[q].h) - (DEFS[p].w * DEFS[p].h));   /* the big ones first, nearest the Camp */
  for (const t of big) { if (t === 'hq' && hq) { bldAt[t] = hq; continue; } const d = DEFS[t];
    for (const [x, y] of cand) if (!near(x, y, d.w, d.h) && Wd.footprintCheck(world, x, y, d).ok) { const b = { type: t, x, y, w: d.w, h: d.h, rot: 0, hp: 100, max: 100, lvl: 1, q: d.q, a: d.a, staff: null, bldTest: true }; world.buildings.push(b); bldAt[t] = b; break; } }
  for (const [tx, ty] of [...TREE_SPOTS, ...ROCK_SPOTS]) if (world.buildings.some((b) => tx >= b.x - 1 && tx <= b.x + b.w && ty >= b.y - 1 && ty <= b.y + b.h)) { const n = treeNode(tx, ty); n.left = 0; n.regrow = 1e9; }   /* owner 19 Dec ("being blocked by the tree"): no tree or rock on or beside a test building */
  Wd.bump(world); if (window.ZH3D && ZH3D.dirty) ZH3D.dirty();
}
function bldGo() { const b = bldAt[bldType]; if (b) { centerOn(b.x + b.w / 2, b.y + b.h / 2, bldZ); selected = { kind: 'building', ref: b }; } }   /* the game's own selection ring marks it */
function bldDraw() {
  const st = $('bldStage'), im = $('bldImg'); if (!st || !im || !bldType) return; const D = DEFS[bldType] || {};
  $('zooInfo').innerHTML = `<b>${esc(D.name || bldType)}</b> · ${D.w || 1} × ${D.h || 1} tiles · ${BLD_LIST.indexOf(bldType) + 1} of ${BLD_LIST.length} · ${bldLook() ? 'new look' : 'the look now'}${bldAt[bldType] ? '' : ' · no room on the map for it'}`;
  document.querySelectorAll('#zooPanel .zc').forEach((b) => b.classList.toggle('on', b.dataset.t === bldType)); $('bldTurn').style.display = bldClose ? '' : 'none'; $('bldZoom').style.display = bldClose ? 'none' : ''; $('bldCU').textContent = bldClose ? 'On the map' : 'Close-up';
  st.style.display = bldClose ? 'block' : 'none'; if (!bldClose) return;
  const r = st.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(200, Math.round(r.width * dpr)), H = Math.max(150, Math.round(r.height * dpr));
  const u = window.ZH3D && ZH3D.bview ? ZH3D.bview(bldType, W, H, bldAng) : null;
  if (!u) { clearTimeout(bldTimer); bldTimer = setTimeout(bldDraw, 300); $('zooInfo').textContent = 'Loading the models…'; return; } im.src = u;
}
function bldShow(t) { bldType = t; bldAng = 0; bldGo(); bldDraw(); const b = document.querySelector(`#zooPanel .zc[data-t="${t}"]`); if (b) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
function bldStart() {
  S.mission = null; simSpeed = 1; S.z = []; BLD_LIST = Object.keys(DEFS).filter((t) => t !== 'house' && t !== 'inn'); bldLayout();   /* owner 19 Dec ("Yes, drop them"): the old hidden House and Shelter are left out */ S.veh = { car: {}, pickup: {}, van: {}, cart: {} };   /* owner 19 Dec: the Garage shows the vehicle the player owns; the test parks a pickup in it */
  const st = document.createElement('div'); st.id = 'bldStage'; st.innerHTML = '<img id="bldImg" alt="">';
  Object.assign(st.style, { display: 'none', position: 'absolute', left: '0', right: '0', top: 'env(safe-area-inset-top)', bottom: '0', zIndex: '21', background: 'radial-gradient(ellipse at 50% 62%, #6f8a4a 0%, #4a6236 45%, #1c2620 100%)', touchAction: 'none' });
  const d = document.createElement('div'); d.id = 'zooPanel'; d.className = 'zooPanel svt';
  Object.assign(d.style, { backdropFilter: 'none', webkitBackdropFilter: 'none', background: 'rgba(16, 22, 28, .88)' });   /* owner 18 Dec (lag on iPhone): no blur behind a big panel over the moving map */
  d.innerHTML = `<div class="zh"><b>Building test</b><span class="sm">${BLD_LIST.length} buildings · <span id="bldFps">…</span></span><button class="act zs" id="bldLook">${bldLook() ? 'Show old look' : 'Show new look'}</button><button class="act zs" id="zooExit">Exit</button></div>`
    + `<div class="zrow">${BLD_LIST.map((t) => `<button class="zc" data-t="${t}"><b>${esc((DEFS[t] || {}).name || t)}</b><small>${(DEFS[t] || {}).w || 1} × ${(DEFS[t] || {}).h || 1}</small></button>`).join('')}</div>`
    + `<div class="zinfo" id="zooInfo"></div><div class="zbtns zact"><button class="act" id="bldPrev">◀ Back</button><button class="act" id="bldNext">Next ▶</button><button class="act" id="bldZoom">Zoom</button><button class="act" id="bldTurn">Turn ⟳</button><button class="act" id="bldCU">Close-up</button></div>`;
  $('world').appendChild(st); $('world').appendChild(d); $('app').classList.add('svtOn'); document.documentElement.classList.add('svtOn');
  const im = $('bldImg'); Object.assign(im.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' });
  const fit = () => { st.style.bottom = (d.getBoundingClientRect().height + 16) + 'px'; bldDraw(); }; addEventListener('resize', () => setTimeout(fit, 60));
  d.querySelectorAll('.zc').forEach((b) => { b.onclick = () => bldShow(b.dataset.t); });
  const step = (k) => bldShow(BLD_LIST[(BLD_LIST.indexOf(bldType) + k + BLD_LIST.length) % BLD_LIST.length]);
  $('bldPrev').onclick = () => step(-1); $('bldNext').onclick = () => step(1); $('bldTurn').onclick = () => { bldAng += Math.PI / 4; bldDraw(); };
  $('bldZoom').onclick = () => { const Z = [1.5, 2.6, .9, .55]; bldZ = Z[(Z.indexOf(bldZ) + 1) % Z.length]; bldGo(); };
  $('bldCU').onclick = () => { bldClose = !bldClose; bldAng = 0; fit(); };
  $('bldLook').onclick = () => { const q = new URLSearchParams(location.search); q.set('look', bldLook() ? '1' : '2'); if (bldType) q.set('b', bldType); location.search = q.toString(); };
  $('zooExit').onclick = () => { const q = new URLSearchParams(location.search); q.delete('bld'); q.delete('b'); location.search = q.toString(); };
  { let x0 = null, a0 = 0, last = 0; st.addEventListener('pointerdown', (e) => { x0 = e.clientX; a0 = bldAng; st.setPointerCapture(e.pointerId); });
    st.addEventListener('pointermove', (e) => { if (x0 === null) return; const now = performance.now(); if (now - last < 70) return; last = now; bldAng = a0 + (e.clientX - x0) / 90; bldDraw(); });
    st.addEventListener('pointerup', () => { x0 = null; }); st.addEventListener('pointercancel', () => { x0 = null; }); }
  const t0 = QS.get('b'); bldType = BLD_LIST.includes(t0) ? t0 : BLD_LIST[0]; setTimeout(() => { fit(); bldShow(bldType); }, 50);
  setInterval(() => { const e = $('bldFps'); if (e && window.ZH3D && ZH3D.fps) e.textContent = Math.round(ZH3D.fps) + ' fps';
  }, 1000);   /* owner 18 Dec: frames a second on this phone (the game draws at most 30) */
  const clean = () => { S.hour = 10.5; if (S.z.length) { for (const z of S.z) z.escaped = true; S.z = []; } requestAnimationFrame(clean); }; clean();   /* daylight all the time, no zombies */
}
function zooStart() {
  S.mission = null; simSpeed = 1;
  const d = document.createElement('div'); d.id = 'zooPanel'; d.className = 'zooPanel';
  const card = (t) => { const z = zombieTypes[t] || (t === 'stalker' ? { name: 'Stalker (boss)', hp: 182, atk: 15, isNew: 1 } : { name: 'Mutant Boss' }); return `<button class="zc" data-t="${t}"><b>${esc(z.name || t)}</b>${z.isNew ? '<i>NEW</i>' : ''}<small>HP ${z.hp || 260} · ATK ${z.atk || 14}</small></button>`; };
  const bcard = (bk) => `<button class="zc" data-t="${bk}"><b>${esc(BOSS_KINDS[bk].name)}</b><small>boss · HP ${Math.round(260 * BOSS_KINDS[bk].hp)} · ATK ${Math.round(14 * BOSS_KINDS[bk].atk)}</small></button>`;
  d.innerHTML = `<div class="zh"><b>Zombie test</b><span class="sm">${ZOO_ROWS.flat().length + ZOO_BOSS.length} types · tap one to see it alone</span></div><div class="zrow">${[...ZOO_ROWS[1], ...ZOO_ROWS[0]].map(card).join('')}${ZOO_BOSS.map(bcard).join('')}</div><div class="zh"><b>New models</b><span class="sm">${ZOO_NEW.length} · looks only, no behaviour yet</span></div><div class="zrow">${ZOO_NEW.map(([mk, name]) => `<button class="zc" data-t="${mk}"><b>${esc(name)}</b><i>NEW</i><small>model only</small></button>`).join('')}</div><div class="zinfo" id="zooInfo"></div><div class="zbtns zact"><button class="act" data-a="stand">Stand</button><button class="act" data-a="walk">Walk</button><button class="act" data-a="run">Run</button><button class="act" data-a="attack">Attack</button><button class="act" id="zooTurn">Turning</button></div><div class="zbtns" style="margin-top:8px"><button class="act" id="zooExit">Exit</button><button class="act" id="zooAll">Show all</button><button class="act go" id="zooGo">Send it to town</button></div>`;
  $('world').appendChild(d);
  d.querySelectorAll('.zc').forEach((b) => { b.onclick = () => zooShow(b.dataset.t); });
  d.querySelectorAll('.zact .act[data-a]').forEach((b) => { b.onclick = () => { zooAct = b.dataset.a; zooApply(); if (zooOne) zooInfo(zooOne); }; });
  $('zooTurn').onclick = () => { zooTurn = !zooTurn; zooApply(); };
  $('zooExit').onclick = () => { const q = new URLSearchParams(location.search); q.delete('zoo'); location.search = q.toString(); };
  $('zooAll').onclick = () => { if (zooOne) zooAll(); else zooShow('walker'); };
  $('zooGo').onclick = () => { zooRef(); for (const z of S.z) { z.zoo = false; z.zooOut = true; z.show = null; z.mode = 'appear'; z.stateTicks = 0; z.siege = true; } $('zooInfo').innerHTML = 'Loose: heading for the town. Tap a card or "Show all" to bring them back.'; };
  zooShow('walker');
  const clean = () => { if (S.z.some((z) => !z.zoo && !z.zooOut)) S.z = S.z.filter((z) => z.zoo || z.zooOut || !(z.escaped = true)); requestAnimationFrame(clean); }; clean();   /* 3D.188 every frame (was every 0.4 s), so a roamer is gone before it is drawn */   /* the game's own zombies (the day's roamers) stay off the test page */
}
/* ---------------- V2.40 title screen and save slots (the DV2-style start flow, original look) ---------------- */
const goodRaw = (r) => { try { const d = JSON.parse(r); return validSave(d, false); } catch (e) { return false; } };
const lastGood = (r) => { const q = r && lastTry(r); return q && goodRaw(q) ? q : null; };   /* the same last mending the game does when it opens the town (loadGame): what opens is never called damaged */
function slotRaw(i) {   /* the copy the slot shows, and what is exported: the save, else its day backup, else either with its day mended, as it loads (24 Dec bug hunt) */
  const k = SLOT_KEYS[i], main = readKey(k), bak = readKey(BAK(k)), good = [main, bak].find((r) => r && goodRaw(r)); if (good) return good;
  return lastGood(main) || lastGood(bak) || main || bak || (i === 0 && (readKey(PREV_KEY) || readKey(OLD_KEY))) || null; }
function slotInfo(i) {   /* V2.42: a damaged slot shows its day backup if there is one */
  const k = SLOT_KEYS[i], main = readKey(k), bak = readKey(BAK(k)), raw = main || (i === 0 && (readKey(PREV_KEY) || readKey(OLD_KEY))) || bak; if (!raw) return null;
  const info = (r) => { try { const d = JSON.parse(r); if (!validSave(d, r !== main && r !== bak && !d.sv)) return null; const st = d.S || {}; return { name: st.townName || 'The Haven', day: st.day || 1, rank: st.rank || 1, pop: (d.sv || st.sv || []).length + (Array.isArray(st.shHome) ? st.shHome.length : 0), mat: Math.floor(st.mat || 0), time: d.time || 0, ver: d.version || '', diff: st.diff || 'normal', start: st.start || 'camp', won: !!st.won, finale: !!st.finale, test: !!st.testTown, hour: st.hour == null ? 8 : st.hour, food: Math.floor(st.food || 0), water: Math.floor(st.water || 0) }; } catch (e) { return null; } };
  const x = info(raw); if (x) return main || raw !== bak ? x : { ...x, fromBak: true };
  const y = bak && raw !== bak && info(bak); if (y) return { ...y, fromBak: true }; const m = lastGood(main) || lastGood(bak); return (m && info(m)) || { broken: true };
}
function clearSlot(i) { try { const k = SLOT_KEYS[i]; [k, BAK(k), BAD(k), k + '_shot'].forEach((q) => localStorage.removeItem(q)); if (i === 0) { localStorage.removeItem(PREV_KEY); localStorage.removeItem(OLD_KEY); } } catch (e) { /* ignore */ } }
const ago = (t) => { if (!t) return ''; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
function playSlot(i, newName, opts, { over, stay } = {}) {   /* stay: only choose the slot and write what the new town starts with; answers the slot. over: the player chose to start over in a slot whose save is damaged; else a damaged town counts as a town, and is never written over */
  if (newName != null) { const taken = (n) => { const x = slotInfo(n); return x && !(over && x.broken); }; if (taken(i)) { const e = [0, 1, 2].find((n) => n !== TT_SLOT && !slotInfo(n)) ?? [0, 1, 2].find((n) => !slotInfo(n)); if (e == null) { location.href = location.pathname + location.hash; return; } i = e; } }   /* 24 Dec bug hunt: a town made in this slot since (in another tab) was deleted: the new one takes an empty slot, and with none left nothing happens */
  try { localStorage.setItem('zhSlot', String(i + 1)); try { sessionStorage.setItem('zhSlot', String(i + 1)); } catch (e) { /* this tab only */ } if (newName != null) { clearSlot(i); localStorage.setItem('zhNewName', newName || 'The Haven'); localStorage.setItem('zhNewOpts', JSON.stringify(opts || {})); } } catch (e) { /* storage blocked: play without saving */ }
  if (stay) return i;
  location.href = location.pathname + '?play=1' + location.hash;   // V3D.19: keep #v2 (test character) when the game starts
}
/* 25 Dec (owner: "there are a loading screen between the news clip and the 1 year later. Ther shouldn't be one"): the page used to load again after the phone's story, and with it the
   whole 3D world. The title's page already holds a fresh new game (init runs the same start with titleOn, the clock standing still) and the 3D world, which loads behind the phone
   while the story plays: it becomes the opening's stage where it stands, in the slot the new town takes. The address and the stored choices are the same as after a page load, so
   a reload in the middle starts the scenes again, as before. False (then the page loads as it used to): not a plain title page. */
function keepSaves() { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then((p) => p || navigator.storage.persist()).catch(() => {}); } catch (e) { /* not supported */ } }   /* V2.42: ask the browser not to evict saves */
/* The title and the game it became share one page, so Back and Forward between them load it anew */
let pageQs = location.search; addEventListener('popstate', () => { if (location.search !== pageQs) location.reload(); });
function stageHere(i, opts) {
  if (!titleOn || !townIn || ZOO || S.stageOpen || saveBlocked || SLOT_UNREAD || ['start', 'diff', 'map', 'mods'].some((k) => QS.has(k)) || (S.map || 'farm') !== 'farm' || [0, 1, 2].every((n) => slotInfo(n))) return false;
  i = playSlot(i, 'The Haven', opts, { stay: 1 }); if (i == null) return false;
  SLOT = i + 1; SAVE_KEY = SLOT_KEYS[i]; slotMark = null; NEW_KEYS.add('zhNewOpts'); NEW_KEYS.add('zhNewName'); try { history.pushState(null, '', location.pathname + '?play=1' + location.hash); pageQs = location.search; } catch (e) { /* the address stays the title's */ }
  titleOn = false; document.getElementById('app').classList.remove('titleMode'); $('title').style.display = 'none'; $('slots').style.display = 'none'; ptClose();
  S.z.length = 0; S.townName = 'The Haven'; townAt = Date.now(); last = 0; acc = 0; setTimeout(slotWatch, 2500);
  openingStart(); autoStaff(); updateZoomLabel(); ui(); keepSaves(); return true;
}
function backToTitle() { saveGame(true); location.href = location.pathname + location.hash; }
function showTitle() {
  $('title').style.display = 'flex'; $('slots').style.display = 'none';
  const latest = [0, 1, 2].map((i) => [i, slotInfo(i)]).filter(([, x]) => x && !x.broken).sort((a, b) => b[1].time - a[1].time)[0];
  $('tCont').style.display = latest ? 'block' : 'none'; if (latest) { $('tCont').innerHTML = `Continue<small>${esc(latest[1].name)} · Day ${latest[1].day}</small>`; $('tCont').onclick = () => playSlot(latest[0]); }
  if (document.documentElement.classList.contains('cozy')) { const t = document.querySelector('.tLogo .tsub'); if (t) t.textContent = 'a cozy end of the world'; $('tStart').textContent = 'New game'; }
  ttButton();   /* 3D.379 W274 */
  $('tStart').onclick = showSlots; { const zb = $('tZoo'); if (zb) zb.onclick = () => { const q = new URLSearchParams(location.search); q.set('zoo', '1'); location.search = q.toString(); }; } { const sb = $('tSvt'); if (sb) sb.onclick = () => { const q = new URLSearchParams(location.search); q.set('svt', '1'); location.search = q.toString(); }; } { const gb = $('tGear'); if (gb) gb.onclick = () => { const q = new URLSearchParams(location.search); q.set('gear', '1'); location.search = q.toString(); }; } { const lb = $('tShlab'); if (lb) lb.onclick = () => { const q = new URLSearchParams(location.search); q.set('shlab', '1'); location.search = q.toString(); }; } { const bb = $('tBld'); if (bb) bb.onclick = () => { const q = new URLSearchParams(location.search); q.set('bld', '1'); location.search = q.toString(); }; }   /* Building test (owner, 18 Dec) */   /* 3D.151 */   /* 3D.32 */ { const R = Object.entries(records()).sort((a, b) => b[1].score - a[1].score)[0]; $('tVer').textContent = 'ver ' + VERSION + ((' · ' + BUILD_TAG)) + (R ? ` · 🏆 ${R[1].score} (${(STARTS[R[0].split('/')[0]] || STARTS.camp).name}, ${(DIFFS[R[0].split('/')[1]] || DIFFS.normal).name})` : ''); }
  if (phoneOn()) phTitle();   /* 3D.402 W280: the starting screen as a phone */
}
/* 3D.402 (W280 step 1, the starting screen; owner, 28 Nov: "C the first time, then B, with D behind a long press"; then "Start with the starting screen"):
   in the phone look the title is a phone. No town yet: the cover picture, a glowing phone lying on the road among the tins, "Tap to pick it up"
   (it starts a new town). A town saved: the lock screen of the town last played (its day, hour, people, food and water), "Swipe up to go back"
   continues it, "Start a new town" is a second notification. A long press (or the round Towns button) opens the home screen: every town is an app,
   New town, Saves, Test towns and the three test pages, Continue in the dock. The old title stays for the Glass look. */
const PT_CRACK = glassCrack('ptCrack', 268, 318, 90210);   /* the phone's broken glass (15-save.js) */
const ptTowns = () => [0, 1, 2].map((i) => [i, slotInfo(i)]).filter(([, x]) => x && !x.broken);
const ptLatest = () => ptTowns().filter(([, x]) => !x.test).sort((a, b) => b[1].time - a[1].time)[0] || null;
/* 3D.562: picking up the phone asks whose it is (the name stays with the phone, OPTS.me; Settings → Your name changes it).
   Owner, 21 Dec ("We need to ask for the player name to start. Dialogue like 'your call' should include the players name"): asked before every
   new town (the home screen's New town too, not only the phone on the road), and no Skip: Continue waits for a name.
   Owner, 28 Dec ("I didn't see the same for name when I start a new town"): a name already kept no longer hides the page; it is filled in, so one tap goes on. */
function meAsk(go, from) {   /* from: the page Cancel goes back to */
  if (OPTS.meTest || !phoneOn()) { go(); return; }   /* meTest: the checks in tools/qa start without a name (lib.js) */
  /* owner, 21 Dec: "maybe make a page that seems like starting of a phone set up to put the first and last name": a setup page, as Hello (the
     town's name) is; the four call you by your first name (OPTS.me), the last name is kept as OPTS.meLast. Cancel goes back to the phone. */
  const old = $('hlBox'); if (old) old.remove(); const box = document.createElement('div'); box.id = 'hlBox'; box.dataset.pg = 'me'; document.body.appendChild(box);
  const clean = (v) => (v || '').trim().replace(/[<>{}]/g, '').slice(0, 18);
  box.innerHTML = `<div class="hlBg"></div><div class="hlTop"><button id="meCancel">Cancel</button></div><div class="hlBody"><div class="meAv"><svg viewBox="0 0 24 24" width="46" height="46" fill="currentColor"><circle cx="12" cy="8.2" r="4.3"/><path d="M3.6 21.2c.6-4.6 4-7.4 8.4-7.4s7.8 2.8 8.4 7.4z"/></svg></div><h1 class="hlH1">Your Name</h1><div class="hlSub">${meName() ? '' : 'The others will call you by your first name.'}</div>`
    + `<div class="hlList meList"><label class="meRow"><span>First</span><input id="meIn" maxlength="18" placeholder="First name" autocomplete="given-name" autocapitalize="words" enterkeyhint="next" aria-label="First name"></label><label class="meRow"><span>Last</span><input id="meLast" maxlength="18" placeholder="Last name" autocomplete="family-name" autocapitalize="words" enterkeyhint="done" aria-label="Last name"></label></div></div>`
    + `<button class="hlGo" id="meOk">Continue</button>`;
  const f = $('meIn'), l = $('meLast'), ok = $('meOk'); f.value = meName(); l.value = clean(OPTS.meLast);
  const done = () => { const v = clean(f.value); if (!v) { box.querySelector('.hlSub').textContent = 'Type a first name to go on.'; f.focus(); return; } OPTS.me = v; OPTS.meLast = clean(l.value); OPTS.meAsked = 1; saveOpts(); box.remove(); go(); };
  ok.onclick = done;
  f.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); l.focus(); } }; l.onkeydown = (e) => { if (e.key === 'Enter') done(); };
  $('meCancel').onclick = () => { box.remove(); phTitle(from); }; if (!f.value) setTimeout(() => f.focus(), 60);   /* a kept name: no keyboard over Continue */
}
function ptNew(at) {   /* a new town in the first empty slot, after the prologue (Hello replaces the form in a later build); all full: the Saves list */
  const e = typeof at === 'number' ? at : [0, 1, 2].find((i) => i !== TT_SLOT && !slotInfo(i)); ptClose(); $('title').style.display = 'none';
  if (e == null) { phTitle('home'); return; }
  prologue((skipped) => { if (skipped && skipAll()) ptNewForm(e); else { const o = { start: 'camp', diff: 'normal', map: 'farm', opening: 1 }; if (!stageHere(e, o)) playSlot(e, 'The Haven', o); } });   /* W321: skipped = Hello at once; seen = Acts 2 to 4 in 3D, then Hello */
}
function ptNewForm(e) {
  if (phoneOn()) { helloSetup(e); return; }   /* 3D.404: Hello */
  $('title').style.display = 'none'; const box = $('slots'); box.style.display = 'flex'; box.querySelector('.sHead').textContent = 'New town'; newSlot(e);
}
/* 3D.404 (W280 step 3, Hello; owner, 29 Nov: of four mockups B, "Look good but just center the name symbol please"). In the phone look the
   new-town form is a phone's first setup, one question a page with dots: Name this place (the four under it, their letters centred), the land,
   the difficulty, the twists (and the legacy start when one is saved), then Start. Back on every page but the first (Cancel there),
   Skip setup starts at once with the name typed and the defaults (Roadside, Survivor, no twists). Same choices and same start as the old form. */
const HL_FOUR = [['Marcus', '#3b78d9', 1, 'Guard'], ['Lena', '#d9483b', 3, 'Scavenger'], ['Amy', '#9a5bd6', 2, 'Medic'], ['Ben', '#4a9d4f', 4, 'Farmer']];
/* review of 13 Dec (U93): the four's faces in the circles, their own 3D portraits (the same id, name and job as the town will give them, so the
   same look as in People); the letter shows until the 3D view is ready, then the faces replace it */
const hlFace = ([n, , id, job]) => { try { return OPTS.pics !== false && window.ZH3D && ZH3D.ready && ZH3D.portrait ? ZH3D.portrait({ id, name: n, job, eq: {} }) : null; } catch (e) { return null; } };
function hlFaces() { const B = $('hlBox'); if (!B || B.dataset.pg !== '0') return; const I = B.querySelectorAll('.hlFour i'); if (!I.length || I[0].querySelector('img')) return;
  const u = HL_FOUR.map(hlFace); if (u.some((x) => !x)) { setTimeout(hlFaces, 500); return; } I.forEach((e, k) => { e.classList.add('face'); e.innerHTML = `<img src="${u[k]}" alt="">`; }); }
const hlOpen = () => ({ opened: 1, ...(S.bittenMan ? { bitten: S.bittenMan } : {}), ...(S.escG ? { gear: 1 } : {}) });   /* W321: the town started through the new opening; the pick of Act 3 travels with it */
function helloSetup(slot, pg, nm) {
  /* 3D.436 (owner, 16 Dec: "no more land to choose from, no more difficult or different catch. Just one game mode."): Hello is one page now. Name this place,
     Start. Every new town gets the farm, the Survivor mode and no twists (the legacy start, when one is saved, is still a switch under the name). */
  pg = 0; nm = nm == null ? 'The Haven' : nm; const old = $('hlBox'); if (old) old.remove(); $('slots').style.display = 'none'; $('title').style.display = 'none';
  const box = document.createElement('div'); box.id = 'hlBox'; box.dataset.pg = pg; document.body.appendChild(box);
  const row = (attr, ic, b, sub, right) => `<button class="hlR" ${attr}><span class="hlIc">${ic}</span><span class="t"><b>${esc(b)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${right || ''}</button>`;
  const name = () => { const i = $('hlName'); return ((i ? i.value : nm) || '').trim() || 'The Haven'; };
  const lg = legacySaved();
  const body = `<div class="hlSub">The farm off Route 9.</div><input id="hlName" class="hlField" maxlength="22" value="${esc(nm)}" autocomplete="off" enterkeyhint="done" aria-label="Town name"><div class="hlFour">${HL_FOUR.map((F) => { const u = hlFace(F); return `<span><i${u ? ' class="face"' : ''} style="background:${F[1]}">${u ? `<img src="${u}" alt="">` : F[0][0]}</i>${F[0]}</span>`; }).join('')}</div>`
    + (lg ? `<div class="hlList" style="margin-top:12px">${row('id="hlLeg"', '🌳', 'Legacy start', `${lg.from} · ${(lg.vets || []).map((v) => v.name).join(', ')}`, `<span class="hlSw${newOpt.legacy ? ' on' : ''}"></span>`)}</div>` : '');
  box.innerHTML = `<div class="hlBg"></div><div class="hlTop"><button id="hlCancel">Cancel</button></div><h1 class="hlH1">Name this place</h1><div class="hlBody">${body}</div><button class="hlGo" id="hlGo">Start</button>`;
  const start = () => { const n = name(); box.remove(); const o = { start: 'camp', diff: 'normal', map: 'farm', legacy: !!(lg && newOpt.legacy), apps: ['build', 'more', 'people', 'town'], ...hlOpen() }; if (!stageToTown(slot, n, o)) playSlot(slot, n, o);   /* 16 Dec (owner: "People, more should not have to wait for unlock. These seems like normal function on a phone"): only Explore still arrives (Amy's road map) */ };   /* 3D.406: a new town set up through Hello starts with Build only */
  $('hlCancel').onclick = () => { if (S.stageOpen) { location.href = location.pathname; return; } box.remove(); phTitle(); };
  $('hlGo').onclick = start;
  if ($('hlLeg')) $('hlLeg').onclick = () => { newOpt.legacy = !newOpt.legacy; helloSetup(slot, 0, name()); };
  { const i = $('hlName'); i.onkeydown = (e) => { if (e.key === 'Enter') start(); }; hlFaces(); }
}
/* 3D.403 (W280 step 2, the two opening lock screens; owner, 28 Nov: "Ok do what you guess": B with D's photo). Before a new town, the phone
   a year ago: notifications drop in one at a time, the newest glowing until tapped; Forever Fresh plays V1, Channel 6 plays V8 (the clip from
   assets/video/ when it is there, else its subtitles on a dark screen), the clock jumping on; then the emergency alert and Mum's missed calls and
   Swipe up. Then ONE YEAR LATER: the same phone, cracked, 4%, no service, the four's photo as the wallpaper, 31 older notifications, Lena's text
   glowing; Swipe up to run. Skip on every screen. */
/* 3D.562 (owner, 17 Dec: "it is still showing forever fresh which is not right. Where is all the previous clip we makde from kling?"; 11 Dec:
   Forever Fresh "right at the beginning of the game, its too obvious", so V1 is a Sunnyside Foods feed post later in the game): the prologue has no
   Forever Fresh advert; Channel 6 plays the Kling V8 (approved 11 Dec; video-raw video/v8/V8_channel6_day_one.mp4, shrunk for phones, no sound: its
   voices are parked). Its subtitles are in the picture; the list below is only for a phone that cannot load it. */
const PL_CLIPS = {
  v8: { src: 'assets/video/V8_channel6_kling_phone.mp4', badge: ['#c0392b', '6', 'Channel 6 · Valley News'], /* 2 Jan: the picture has no sound of its own; what is heard, by the clip's own clock. A line = the newsreader, mumbled through a phone; [fx, far] = an effect */
    cues: [[.25, 'Good evening.'], [1.5, "We are getting reports from St. Mary's Hospital tonight."], [4, "We don't know yet what we are seeing."], [5.5, 'Police are asking people to stay indoors.'], [7.3, ['gasp']], [8.6, ['growl', .5]], [9.8, ['gasp']], [11.2, ['groan', .3]], [13.6, ['shriek', .25]], [14.6, ['growl', .2]], [16, ['yell', .4]], [18.2, ['shriek', .5]], [18.7, "If you're leaving, leave now."], [20.6, ['yell', .3]], [21.9, ['glass', .3]], [22.3, ['growl', 0]]],
    subs: ['Good evening.', "We are getting reports from St. Mary's Hospital tonight.", "We don't know yet what we are seeing.", 'Police are asking people to stay indoors.', "If you're leaving, leave now."] } };
function plWarm() {   /* 3D.409: start fetching the opening's clips while the player reads the lock screen */
  try { Object.values(PL_CLIPS).forEach((C) => { if (C.warm) return; const w = document.createElement('video'); w.preload = 'auto'; w.muted = true; w.src = C.src; C.warm = w; }); } catch (e) {}
  if (!plWarm.t) plWarm.t = setInterval(() => { const Z = window.ZH3D; if (!Z || !Z.ready) return; clearInterval(plWarm.t); Z.warmHeads(SC_HEADS); }, 500);   /* then the heads of the camp's people, once the 3D world itself is in */
}
function plClip(k, done) {   /* the phone's video player: the clip if it is there, else its subtitles one by one */
  const C = PL_CLIPS[k], box = document.createElement('div'); box.id = 'plVid'; document.body.appendChild(box); let end = false, tm = [], cue = 0; const say = (w, max) => { if (window.SND && SND.speak) SND.speak(w, 'Channel 6', { tv: 1, max }); };
  const ear = setInterval(() => { const e = $('plV'), Q = C.cues || []; if (!e || e.paused || !got) return; while (Q[cue] && e.currentTime >= Q[cue][0]) { const [t, x] = Q[cue++]; if (e.currentTime > t + .8) continue;   /* the picture jumped on: no sounds late */ if (typeof x === 'string') say(x, Q.slice(cue).reduce((a, q) => Math.min(a, typeof q[1] === 'string' ? q[0] - t : a), 3.2)); else if (window.SND) SND.play(x[0], 0, x[1] || 0); } }, 90);
  const close = () => { if (end) return; end = true; tm.forEach(clearTimeout); clearInterval(ear); if (window.SND && SND.shush) SND.shush(); box.remove(); done(); };
  box.innerHTML = `<button class="plX" id="plVX" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="plVf"><video id="plV" playsinline autoplay preload="auto"></video><div class="plVs"><span class="plVb" style="background:${C.badge[0]}">${C.badge[1]}</span><b>${C.badge[2]}</b><p id="plVt"></p></div></div>`;
  $('plVX').onclick = close; const v = $('plV'); let got = false;
  const subs = () => { box.classList.add('subs'); let t = 300; C.subs.forEach((w) => { tm.push(setTimeout(() => { const e = $('plVt'); if (e) e.textContent = w; say(w, Math.max(1500, w.length * 55) / 1000); }, t)); t += Math.max(1500, w.length * 55); }); tm.push(setTimeout(close, t + 600)); };
  v.onended = close; v.onerror = () => { if (!got) { box.classList.remove('wait'); subs(); } }; v.src = C.src; v.play && v.play().catch((e) => { if (e && e.name === 'NotAllowedError') { v.muted = true; v.play().catch(() => {}); } });
  /* 3D.409: the clip has 8 s to start (a phone loads it over the network); once it has started it is never swapped for the subtitles; a spinner while it loads */
  v.addEventListener('loadeddata', () => { got = true; box.classList.remove('wait'); }); v.addEventListener('playing', () => { got = true; box.classList.remove('wait'); }); box.classList.add('wait');
  tm.push(setTimeout(() => { if (!got && v.readyState < 2 && !box.classList.contains('subs')) { v.removeAttribute('src'); box.classList.remove('wait'); subs(); } }, 8000));
}
/* W321 (owner, 15 Dec: "Yes, go"; docs/project/45-STORY-OPENING-SLOWER.md, Act 1): the prologue plays itself, about 60 s, nobody has to tap. A year ago, an ordinary evening:
   Mum, the groceries and the school's group chat arrive one by one with their sounds, Channel 6 cuts in with V8 (3D.562: no Forever Fresh advert), the missed calls stack,
   the phone buzzes, the glass cracks, black. Then the first night and the year on the same phone (plFirstNight, plYear). A tap hurries what is on screen (never needed); Skip is always there.
   done(true) = Skip (Hello at once, as before); done(false) = the whole prologue was seen: the game starts and Acts 2 to 4 play in 3D (25b-scenes.js). */
/* 3D.562 (owner, 17 Dec: "It doesn't seem to explain how the player meet the 4 people. Its just kind of random."; picked "Lena found you on Route 9"):
   after the glass cracks, the phone wakes on the first night: Lena's texts from a number you don't know. She dragged you off Route 9, put her number in
   your phone, and in the morning tells you the tent: her, Marcus, Amy and Ben, you're the fifth. W326 (owner, 22 Dec: "going from a year before to a year after, it's just very hard to follow"): the four come with their faces, names and jobs; then the year itself goes by on the
   same phone, one day counter from Day 1 to Day 365 with three of her texts on the way (plYear), and the last one leads straight to the fire where the game's first
   scene opens (ONE YEAR LATER). The alarm text is no longer shown before that calm scene: it arrives inside it, when the bell rings (25b-scenes.js). Draft words (Lena all lower-case, as in the Haven chat). With your name ({me}): she asks it and you answer; without, those two are left out. */
const PL_NIGHT = [['d', 'Saturday, October 15 · 02:14'], ['l', "hey. it's Lena. the girl from the road"], ['l', 'you were passed out on Route 9, so i dragged you back to our camp'], ['l', "i put my number in your phone in case you wake up and don't know where you are"],
  ['d', '07:30'], ['l', "so what's your name?", 1], ['m', '{me}', 1], ['l', "come find us in tent 9. it's me, Marcus, Amy and Ben, and you make five"], ['f', 'four'], ['m', 'thank you for getting me out of there'], ['l', "you'd have done the same for me. i think lol"]];
const PL_YEAR = [[1, ''], [40, "you're on watch at 2am btw. don't fall asleep"], [212, "someone took a can of food again. i know it wasn't you"], [365, "it's been a year today. happy anniversary i guess", "can't sleep. come sit by the fire with us"]];
async function plFirstNight(box, sleep, sfx, gone) {
  if (!$('plNightCss')) document.head.insertAdjacentHTML('beforeend', `<style id="plNightCss">#plBox .plNight{position:absolute;inset:0;background:#0d0e11;display:flex;flex-direction:column;padding:calc(54px + env(safe-area-inset-top)) 14px 24px;box-sizing:border-box}
#plBox .plNh{display:flex;flex-direction:column;align-items:center;gap:4px;padding-bottom:10px;border-bottom:.5px solid rgba(255,255,255,.14)}#plBox .plNh i{width:44px;height:44px;border-radius:50%;background:#6b7180;display:flex;align-items:center;justify-content:center;font:600 20px -apple-system,system-ui,sans-serif;font-style:normal}#plBox .plNh b{font:600 13px -apple-system,system-ui,sans-serif;opacity:.85}
#plBox .plNl{flex:1;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:5px;padding-top:8px}#plBox .plNb{max-width:76%;padding:8px 12px;border-radius:18px;font:400 16px/1.25 -apple-system,system-ui,sans-serif;animation:plNin .25s ease-out}
#plBox .plNb.l{align-self:flex-start;background:#2c2d31}#plBox .plNb.m{align-self:flex-end;background:#2f7cf6}#plBox .plNd{align-self:center;font:600 11px -apple-system,system-ui,sans-serif;opacity:.5;margin:8px 0 2px;animation:plNin .25s ease-out}
#plBox .plNf{align-self:stretch;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:12px 6px;margin:3px 0;border-radius:18px;background:#1b1c20;animation:plNin .3s ease-out}#plBox .plNf>span{display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center}#plBox .plNf .hvF{border-radius:50%;overflow:hidden;display:block}#plBox .plNf .hvF>*{width:100%;height:100%}#plBox .plNf img{width:100%;height:100%;object-fit:cover;display:block}#plBox .plNf b{font:700 14px -apple-system,system-ui,sans-serif;margin-top:4px}#plBox .plNf small{font:500 12px -apple-system,system-ui,sans-serif;opacity:.7}
@keyframes plNin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}</style>`);
  const v = document.createElement('div'); v.className = 'plNight'; v.innerHTML = `<div class="plNh"><i>?</i><b class="plNw">+1 (555) 014-2290</b></div><div class="plNl"></div>`; box.appendChild(v);
  const L = v.querySelector('.plNl'), me = meName(); box.querySelector('.plBlack').classList.remove('on');
  for (const [k, t, needMe] of PL_NIGHT) { if (gone()) return; if (needMe && !me) continue;
    const e = document.createElement('div'); e.className = k === 'd' ? 'plNd' : k === 'f' ? 'plNf' : 'plNb ' + k; if (k === 'f') e.innerHTML = [['Lena', 'finds things'], ['Marcus', 'keeps watch'], ['Amy', 'the medic'], ['Ben', 'grows food']].map(([n, j]) => `<span>${hvFace(n, 58)}<b>${n}</b><small>${j}</small></span>`).join(''); else e.textContent = meSub(t); L.appendChild(e);
    if (k === 'l' && t.includes('tent 9')) { v.querySelector('.plNh i').textContent = 'L'; v.querySelector('.plNh i').style.background = '#d9483b'; v.querySelector('.plNw').textContent = 'Lena'; }   /* you saved her number */
    if (k !== 'd') sfx(k === 'l' ? 'ping' : 'tap'); await sleep(k === 'd' ? 900 : k === 'f' ? 3300 : Math.max(1400, 700 + t.length * 36)); }
  if (gone()) return; await sleep(1200); box.querySelector('.plBlack').classList.add('on'); await sleep(1100); v.remove();
}
/* W326: the year, on the same cracked phone: a day counter that runs from 1 to 365 and stops for a text; the sky behind it goes from autumn through winter and summer to autumn again */
async function plYear(box, sleep, sfx, gone) {
  if (!$('plYearCss')) document.head.insertAdjacentHTML('beforeend', `<style id="plYearCss">#plBox .plYear{position:absolute;inset:0;transition:background-color .9s linear;background-image:linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,.62))}#plBox .plYear .ptCrack{opacity:.4}
#plBox .plYd{position:absolute;left:0;right:0;top:25%;text-align:center;color:#fff}#plBox .plYd small{display:block;font:700 17px -apple-system,system-ui,sans-serif;letter-spacing:.3em;text-indent:.3em;opacity:.85}#plBox .plYd b{display:block;font:800 104px/1.05 -apple-system,system-ui,sans-serif;letter-spacing:-3px;font-variant-numeric:tabular-nums}#plBox .plYd span{display:block;font:600 17px -apple-system,system-ui,sans-serif;opacity:.8;margin-top:2px}
#plBox .plYt{position:absolute;left:14px;right:14px;top:56%;display:flex;flex-direction:column;gap:8px}#plBox .plYt .ptN{animation:plNin .3s ease-out}</style>`);
  const v = document.createElement('div'); v.className = 'plYear'; v.innerHTML = `${PT_CRACK}<div class="plYd"><small>DAY</small><b></b><span></span></div><div class="plYt"></div>`; box.appendChild(v);
  const n = v.querySelector('.plYd b'), m = v.querySelector('.plYd span'), T = v.querySelector('.plYt'), sky = ['#8a5a3c', '#5a4a50', '#3f5470', '#46607c', '#4f6a78', '#4f7560', '#5d8050', '#6f8a48', '#8f8a44', '#9a7a3e', '#96683a', '#8a5a3c', '#8a5a3c'];
  const paint = (d) => { const t = new Date(2001, 9, 14 + d); n.textContent = d; m.textContent = t.toLocaleString('en-US', { month: 'long' }); v.style.backgroundColor = sky[Math.min(12, Math.floor(d / 30.5))]; };
  paint(1); box.querySelector('.plBlack').classList.remove('on'); await sleep(1500); let at = 1;
  for (const [to, ...tx] of PL_YEAR.slice(1)) { const from = at, k = Math.max(9, Math.round((to - from) / 7)); T.innerHTML = '';
    for (let i = 1; i <= k; i++) { if (gone()) return; paint(Math.round(from + (to - from) * i / k)); if (i % 3 === 0) sfx('tap'); await sleep(75); } at = to;
    for (const t of tx) { if (gone()) return; T.insertAdjacentHTML('beforeend', `<div class="ptN"><span class="ptT" style="background:#d9483b">L</span><span class="t"><span class="a"><span>Lena</span><span>now</span></span><b>${esc(t)}</b></span></div>`); sfx('ping'); await sleep(Math.max(1700, 800 + t.length * 36)); } }
  if (gone()) return; await sleep(500); box.querySelector('.plBlack').classList.add('on'); await sleep(1000); v.remove();
}
function prologue(done) {
  if (!phoneOn()) { done(true); return; }
  plWarm();
  if (window.SND && SND.hush) SND.hush(true); const old = $('plBox'); if (old) old.remove(); const box = document.createElement('div'); box.id = 'plBox'; document.body.appendChild(box);
  let fin = false; const finish = (skip) => { if (fin) return; fin = true; if (box._wake) box._wake(); const v = $('plVid'); if (v) v.remove(); if (skip) { box.remove(); done(true); } else { try { done(false); } finally { box.classList.add('plOutNow'); setTimeout(() => box.remove(), 450); } } };
  const nf = (id, bg, ic, app, when, b, sub) => `<button class="ptN plN" id="${id}"><span class="ptT" style="background:${bg}">${ic}</span><span class="t"><span class="a"><span>${app}</span><span>${when}</span></span><b>${b}</b>${sub ? `<s>${sub}</s>` : ''}</span></button>`;
  const PLAY = '<i class="plPl">▶</i>', st = (l, pct, red) => `<span${red ? ' style="color:#ff6b5e"' : ''}>${l}</span><span${red ? ' style="color:#ff6b5e"' : ''}>${Math.round(pct * 100)}%<span class="plBat"><i style="width:${Math.max(2, Math.round(18 * pct))}px"></i></span></span>`;
  const sleep = (ms) => new Promise((r) => { const t = setTimeout(r, ms); box._wake = () => { clearTimeout(t); r(); }; });   /* a tap wakes the wait early */
  const clip = (k) => new Promise((r) => plClip(k, r));
  const sfx = (n) => { try { SFX(n); } catch (e) { /* silent */ } };
  const glow = (id) => box.querySelectorAll('.plN').forEach((e) => e.classList.toggle('glow', e.id === id));
  const ns = () => box.querySelector('.plNs'), add = (html, snd) => { const t = document.createElement('div'); t.innerHTML = html; ns().prepend(t.firstElementChild); sfx(snd || 'ping'); };
  const clock = (tm, pct) => { box.querySelector('.ptTm').textContent = tm; box.querySelector('.ptSt').innerHTML = st('Valley Mobile · LTE', pct); };
  box.className = 'pl then';
  box.innerHTML = `<div class="ptSt"></div><div class="ptD">Friday, October 14</div><div class="ptTm"></div><div class="plNs"></div><div class="plBlack"></div><button class="plSkip" id="plSkip">Skip</button>`;
  { const c = document.createElement('div'); c.className = 'plOpen'; c.innerHTML = '<b>Friday, October 14</b><span>The day it started</span>'; box.insertBefore(c, $('plSkip')); setTimeout(() => c.classList.add('go'), 2600); setTimeout(() => c.remove(), 3600); }   /* W326: a date to count the year from */
  clock('18:42', .87);
  $('plSkip').onclick = () => finish(true);
  box.addEventListener('pointerup', (e) => { if (!e.target.closest('#plSkip') && box._wake) box._wake(); });
  (async () => {
    await sleep(3400); if (fin) return;
    add(nf('plMum', '#5d6b7a', 'M', 'Mom', 'now', 'Sunday dinner?', esc(meSub('you coming{, me}? i’m doing the roast')))); await sleep(2300); if (fin) return;
    add(nf('plMk', '#3f9a5a', '🛒', 'Valley Market', 'now', 'Your order is ready', 'Collect from bay 4')); await sleep(2300); if (fin) return;
    add(nf('plGc', '#4a7fd0', '💬', 'St. Mary’s Parents', 'now', 'Who’s doing the bake sale list??', '12 new messages')); await sleep(2300); if (fin) return;
    clock('21:05', .64); box.querySelectorAll('.plN').forEach((e) => { const w = e.querySelector('.a span:last-child'); if (w) w.textContent = '2 h ago'; });
    add(nf('plMum2', '#5d6b7a', 'M', 'Mom', 'now', 'are you watching the news', 'call me')); await sleep(2300); if (fin) return;   /* 3D.562: in place of the Forever Fresh advert */
    add(nf('pl6', '#c0392b', '6', 'Channel 6', 'now', 'Breaking: stay indoors', 'Tap to watch' + PLAY)); glow('pl6'); await sleep(1700); if (fin) return;
    await clip('v8'); if (fin) return;
    clock('23:40', .41); box.querySelectorAll('.plN').forEach((e) => { const w = e.querySelector('.a span:last-child'); if (w) w.textContent = '2 h ago'; glow(''); });
    for (let n = 1; n <= 4; n++) { if (n === 1) add(nf('plMc', '#5d6b7a', 'M', 'Mom', 'now', 'Missed call (1)'), 'buzz'); else { const e = $('plMc'); e.querySelector('b').textContent = `Missed call (${n})`; e.classList.remove('plBump'); void e.offsetWidth; e.classList.add('plBump'); sfx('buzz'); } await sleep(850); if (fin) return; }
    add(nf('plEm', '#7d1f1f', '!', 'Emergency alert', 'now', 'Do not bring your dead to the hospital'), 'event'); await sleep(1500); if (fin) return;
    ns().classList.add('plBuzz'); sfx('buzz'); await sleep(900); if (fin) return; sfx('buzz'); await sleep(1000); if (fin) return;
    box.insertAdjacentHTML('beforeend', PT_CRACK.replace('class="ptCrack"', 'class="ptCrack draw"') + '<i class="ptFlash"></i>'); box.classList.add('hit'); sfx('glass'); await sleep(1700); if (fin) return;
    box.querySelector('.plBlack').classList.add('on'); await sleep(1900); if (fin) return;
    await plFirstNight(box, sleep, sfx, () => fin); if (fin) return;   /* 3D.562: how you met the four (owner, 17 Dec: "Lena found you on Route 9") */
    await plYear(box, sleep, sfx, () => fin); if (fin) return;   /* W326: then straight on to the camp: the first scene says ONE YEAR LATER */
    finish(false);
  })();
}
function ptClose() { const b = $('ptBox'); if (b) b.remove(); }
const ptPlaces = () => [0, 1, 2].filter((i) => i !== TT_SLOT || (slotInfo(i) && !slotInfo(i).test)).map((i) => { const x = slotInfo(i); return [i, x && !x.test ? x : null]; });   /* x.broken: a town that can't be opened, never shown as an empty place (starting there deleted it) */
function ptToast(m) { const b = $('ptBox'); if (!b) return; let t = $('ptToast'); if (!t) { t = document.createElement('div'); t.id = 'ptToast'; b.appendChild(t); } t.textContent = m; clearTimeout(t._t); t._t = setTimeout(() => t.remove(), 3500); }
function ptSheet(html, wire) { const b = $('ptBox'); ptSheetClose(); const s = document.createElement('div'); s.id = 'ptSheet'; s.innerHTML = `<div class="ptSD"></div><div class="ptSB">${html}</div>`; b.appendChild(s); s.querySelector('.ptSD').onclick = ptSheetClose; wire(s); return s; }
function ptSheetClose() { const s = $('ptSheet'); if (s) s.remove(); }
function ptTestsSheet() {
  const row = (id, bg, n, d) => `<button class="ptR" id="${id}"><span class="ptT" style="background:${bg};width:40px;height:40px;border-radius:10px"></span><span><b>${n}</b><small>${d}</small></span></button>`;
  ptSheet(`<h3>Tests</h3>${row('ptRw', 'linear-gradient(180deg,#c6a13a,#8a6a1c)', 'Review', 'The story, one moment at a time')}${row('ptTT', 'linear-gradient(180deg,#8a6fd0,#5a3fa3)', 'Test towns', 'Ready-made towns, up to level 20')}${row('ptZoo', 'linear-gradient(180deg,#7aa35a,#4f7a36)', 'Zombie test', 'Every zombie, one at a time')}${row('ptSvt', 'linear-gradient(180deg,#c75f80,#93405c)', 'Survivor test', 'A survivor and their moves')}${row('ptGear', 'linear-gradient(180deg,#cb7a42,#9a5528)', 'Gear test', 'Gear on a survivor')}${row('ptBld', 'linear-gradient(180deg,#5d8aa8,#3f6a86)', 'Building test', 'Every building, one at a time')}${row('ptShlab', 'linear-gradient(180deg,#5a5f6e,#2e323c)', 'Stronghold test', 'The new stronghold play, kept out of the game')}`, (s) => {
    s.querySelector('#ptRw').onclick = () => { ptSheetClose(); rwShow(); }; s.querySelector('#ptTT').onclick = () => { ptClose(); ttArm = null; showTestTowns(); }; s.querySelector('#ptZoo').onclick = () => ptGoTest('zoo'); s.querySelector('#ptSvt').onclick = () => ptGoTest('svt'); s.querySelector('#ptGear').onclick = () => ptGoTest('gear'); s.querySelector('#ptBld').onclick = () => ptGoTest('bld'); s.querySelector('#ptShlab').onclick = () => ptGoTest('shlab'); });
}
function ptRename(i, name) {   /* the town's name in its save (and the day backup, so a damaged save keeps it) */
  const k = SLOT_KEYS[i]; name = String(name || '').trim().slice(0, 22); if (!name) return false;
  for (const q of [k, BAK(k)]) { const raw = readKey(q); if (!raw) continue; try { const d = JSON.parse(raw); if (d && d.S) { d.S.townName = name; writeKey(q, JSON.stringify(d)); } } catch (e) { /* leave it */ } }
  return true;
}
function ptHoldWire(el, i) {   /* a tap opens the town; a hold of about 0.45 s opens its menu */
  let t = null, t0 = 0, x0 = 0, y0 = 0; const stop = () => { clearTimeout(t); t = null; }, fire = () => { stop(); el.dataset.held = 1; ptTownMenu(i, el); };
  el.addEventListener('pointerdown', (e) => { delete el.dataset.held; if (e.button > 0) return; stop(); x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); t = setTimeout(fire, 450); });
  el.addEventListener('pointerup', () => { if (t && performance.now() - t0 >= 450) fire(); else stop(); });   /* a slow timer still counts the hold */ el.addEventListener('pointercancel', stop); el.addEventListener('pointermove', (e) => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) stop(); });
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); if (!el.dataset.held) fire(); });   /* a right click on a PC opens the same menu */
  el.addEventListener('click', (e) => { if (el.dataset.held) { delete el.dataset.held; e.stopPropagation(); e.preventDefault(); return; } playSlot(i); });
}
function ptTownMenu(i, el) {
  const x = slotInfo(i); if (!x) return; closeHold(); ptSheetClose(); const ic = el.firstElementChild, r = ic.getBoundingClientRect(), W = 250, vw = innerWidth, vh = innerHeight;
  const L = [['Open', '', () => playSlot(i), '<path d="M8 5l11 7-11 7z" fill="#fff" stroke="none"/>'], ['Rename', '', () => ptRenameSheet(i), '<path d="M4 20l4-1 11-11-3-3L5 16z"/>'], ['Back up', '', () => ptBackup(i), '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>'], ['Delete town', '', () => ptDeleteSheet(i), '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', 1]];
  const box = document.createElement('div'); box.id = 'holdBox'; box.className = 'ptHold';
  box.innerHTML = `<div class="hDim"></div><div class="hM" style="left:${Math.min(vw - W - 10, Math.max(10, r.left + r.width / 2 - W / 2))}px;top:${Math.min(vh - 200, r.bottom + 34)}px;width:${W}px;transform-origin:50% 0">${L.map((q, n) => `<button class="hR${q[4] ? ' red' : ''}" data-i="${n}"><span><b>${q[0]}</b></span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${q[3]}</svg></button>`).join('')}</div>`
    + `<div class="hIc" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px">${ic.outerHTML}</div><div class="ptHn" style="left:${r.left - 10}px;top:${r.bottom + 4}px;width:${r.width + 20}px">${esc(x.name)}</div>`;
  document.body.appendChild(box); box.querySelector('.hDim').onclick = closeHold; box.querySelector('.hIc').onclick = closeHold;
  box.querySelectorAll('.hR').forEach((b) => { b.onclick = () => { const q = L[+b.dataset.i]; closeHold(); q[2](); }; });
}
function ptDamagedSheet(i) {
  ptSheet(`<h3>Damaged town</h3><p>It can't be opened. Back it up first.</p><div class="ptBt"><button id="ptBb" class="go">Back up</button><button id="ptBd" class="red">Delete</button></div>`, (s) => { s.querySelector('#ptBb').onclick = () => { ptSheetClose(); ptBackup(i); }; s.querySelector('#ptBd').onclick = () => ptDeleteSheet(i); });
}
async function ptBackup(i) { const m = await exportBackup(i, 'share'); ptToast(m); }
function ptRenameSheet(i) {
  const x = slotInfo(i); if (!x) return;
  ptSheet(`<h3>Rename town</h3><input id="ptRn" maxlength="22" value="${esc(x.name).replace(/"/g, '&quot;')}" autocomplete="off"><div class="ptBt"><button id="ptRc">Cancel</button><button id="ptRs" class="go">Save</button></div>`, (s) => {
    const inp = s.querySelector('#ptRn'), save = () => { if (ptRename(i, inp.value)) phTitle('home'); }; s.querySelector('#ptRc').onclick = ptSheetClose; s.querySelector('#ptRs').onclick = save; inp.onkeydown = (e) => { if (e.key === 'Enter') save(); }; setTimeout(() => { inp.focus(); inp.select(); }, 60); });
}
/* a question that deletes a town: a double tap on the button that asked it is not the answer */
let askAt = 0; const tooFast = () => performance.now() - askAt < 600;
function ptDeleteSheet(i) {
  const x = slotInfo(i); if (!x) return; askAt = performance.now();
  ptSheet(`<h3 id="ptDq">Delete ${x.broken ? 'the damaged town' : esc(x.name)}?</h3><p>This can't be undone.</p><div class="ptBt"><button id="ptDc">Cancel</button><button id="ptDx" class="red">Delete</button></div>`, (s) => { s.querySelector('#ptDc').onclick = ptSheetClose; s.querySelector('#ptDx').onclick = () => { if (tooFast()) return; clearSlot(i); phTitle('home'); }; });
}
const ptTile = (bg, sign) => `<span class="ptT" style="background:${bg}">${sign}</span>`;
/* On a PC there is no swipe: a lock screen also opens on Enter, Space, the up arrow, the scroll wheel or a click on its empty part, and says so. */
const hasMouse = () => !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
/* 25 Dec (owner: "the beginning screen to swipe up" still needs polishing): both lock screens share a light by the hour (the night blue of the
   cover, dawn, day, dusk) over a sharp picture of the town, and two arrows that rise above the words */
const lockSky = (h) => (h < 5 || h >= 21 ? 'night' : h < 8 ? 'dawn' : h < 17 ? 'day' : 'dusk');
const LOCK_UP = '<svg class="lkUp" viewBox="0 0 28 26" width="28" height="26" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l9-8 9 8"/><path d="M5 22l9-8 9 8"/></svg>';
function lockKeys(box, words, text, go) {
  if (hasMouse()) words.textContent = text;
  const key = (e) => { if (!box.isConnected) return removeEventListener('keydown', key, true); if (['Enter', ' ', 'ArrowUp'].includes(e.key) && !e.repeat && !/^(input|textarea)$/i.test(e.target.tagName) && !(box.contains(e.target) && e.target.closest('button'))) { e.preventDefault(); e.stopPropagation(); go(); } };   /* a button of the town behind the lock can still hold the focus: the key is for the lock, not for it */
  addEventListener('keydown', key, true); box.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > 3) go(); }, { passive: true });
  box.addEventListener('click', (e) => { if (e.pointerType === 'mouse' && !box.dataset.held && !e.target.closest('button')) go(); });
  const side = (e) => { if (!box.isConnected) return document.removeEventListener('click', side, true); if (e.pointerType === 'mouse' && !box.contains(e.target) && !e.target.closest('button, input') && e.clientX && (e.clientX < box.getBoundingClientRect().left || e.clientX > box.getBoundingClientRect().right)) go(); };
  document.addEventListener('click', side, true);   /* a PC: the dark sides beside the column open it too */
}
function phTitle(mode) {
  ptClose(); $('title').style.display = 'none'; $('slots').style.display = 'none';
  const L = ptLatest(), box = document.createElement('div'); box.id = 'ptBox'; box.className = 'pt'; document.body.appendChild(box);
  const lone = !L && ptPlaces().some(([, x]) => x);   /* only a damaged town here: the home screen shows it, not the phone on the road */
  mode = mode || (L ? 'lock' : lone ? 'home' : 'found'); box.dataset.mode = mode;
  const bars = '<span class="ptBars"><i></i><i></i><i></i><i></i></span>';
  if (mode === 'found') {
    /* the owner's cover picture (24 Dec: "Title A is good"): the name and the glowing phone are painted in it; the button lies over the phone. If it cannot load, the name is written instead. */
    box.innerHTML = `<div class="ptDim ptNight"></div><div class="ptArt"><img src="assets/title/cover.webp" alt="Best Before" draggable="false"><button class="ptFound" id="ptPick" aria-label="Pick up the phone"></button><div class="ptTap">Tap to pick it up</div></div>`;
    { const art = box.querySelector('.ptArt'), im = art.querySelector('img'), on = () => art.classList.add('on'); im.onload = on; im.onerror = () => { im.outerHTML = '<b class="ptName">Best Before</b>'; on(); }; if (im.complete && im.naturalWidth) on(); }   /* the glow and the words wait for the picture */
    $('ptPick').onclick = () => meAsk(() => ptNew());
  } else if (mode === 'lock') {
    const [i, x] = L, se = seasonOf(x.day), hh = String(x.hour).padStart(2, '0');
    const nf = (id, tile, app, when, b, sub) => `<button class="ptN" id="${id}">${tile}<span class="t"><span class="a"><span>${app}</span><span>${when}</span></span><b>${esc(b)}</b>${sub ? `<s>${sub}</s>` : ''}</span></button>`;
    let shot = null; try { shot = localStorage.getItem(SLOT_KEYS[i] + '_shot'); } catch (e) { /* none */ }   /* 3D.408 (owner: "C is ok"): the town as it was left */
    const W = (ic, v, l) => `<span class="ptW"><b>${ic} ${v}</b><small>${l}</small></span>`;
    box.dataset.sky = lockSky(x.hour);
    box.innerHTML = `<div class="ptDim${shot ? ' wp' : ''}"${shot ? ` style="background-image:url(${shot})"` : ''}></div><div class="lkSky"></div><div class="ptSt"><span>No service</span><span>${bars}FM</span></div><div class="ptD">Day ${x.day} · ${se ? se.name : ''}</div><div class="ptTm">${hh}:00</div>`
      + `<div class="ptWs">${W('👥', x.pop, 'People')}${W('🥕', x.food, 'Food')}${W('💧', x.water, 'Water')}</div>`
      + `<div class="ptNs">${nf('ptGo', srT('town', 40), 'Town', ago(x.time) || 'now', x.name, 'Swipe up to go back')}</div>`
      + `<button class="ptRound" id="ptHome" aria-label="All towns"><svg viewBox="0 0 24 24" width="22" height="22" fill="#fff"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg></button>`
      + `${LOCK_UP}<button class="ptSw" id="ptSw">Swipe up</button><div class="ptBrand l">BEST BEFORE</div>`;
    const go = () => { if (!box.isConnected || box.classList.contains('out')) return; box.classList.add('out'); playSlot(i); };
    $('ptGo').onclick = go; $('ptSw').onclick = go; $('ptHome').onclick = () => phTitle('home');
    let y0 = null; box.addEventListener('pointerdown', (e) => { y0 = e.clientY; }); box.addEventListener('pointerup', (e) => { if (y0 != null && y0 - e.clientY > 60) go(); y0 = null; });
    lockKeys(box, $('ptSw'), 'Click to go back', go); if (hasMouse()) box.querySelector('#ptGo s').textContent = 'Click to go back';
  } else {
    const app = (id, tile, n, sub) => `<button class="ptA" id="${id}">${tile}<span>${esc(n)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</button>`;
    /* 3D.501 (W314, B; owner, 13 Dec, 13:29: "Yeah, let's go with B."): one app per save place of the player (slots 1 and 2; slot 3 is the test slot, TT_SLOT,
       and shows here only while it holds a real town of the player's), a saved town with its own picture, an empty place as "+ New town", one Tests folder. */
    const places = ptPlaces(), shotOf = (i) => { try { return localStorage.getItem(SLOT_KEYS[i] + '_shot'); } catch (e) { return null; } };
    const tiles = places.map(([i, x]) => { if (!x) return app('ptP' + i, '<span class="ptT ptEmpty"><b class="ptPlus">+</b></span>', 'New town', 'place ' + (i + 1)); if (x.broken) return app('ptB' + i, '<span class="ptT ptDmg"><b>!</b></span>', 'Damaged', 'place ' + (i + 1)); const s = shotOf(i);
      return app('ptS' + i, s ? `<span class="srT ptShot" style="background-image:url(${s})"></span>` : srT('town', 62), x.name, 'Day ' + x.day); }).join('');
    const ver = `<div class="ptVer">${esc($('tVer').textContent || '')}</div>`;   /* above the Continue bar, whatever its height */
    const U = window.ZH_UPDATE;   /* the offline copy's Update app (owner, 20 Dec: "add an update button in this menu"): tap to look for a new build and load it */
    const folder = `<span class="ptT ptFolder"><i style="background:#8a6fd0"></i><i style="background:#7aa35a"></i><i style="background:#c75f80"></i><i style="background:#cb7a42"></i></span>`;
    box.innerHTML = `<div class="ptDim h"></div><div class="ptSt"><span>${L ? String(L[1].hour).padStart(2, '0') + ':00' : ''}</span><span>${bars}FM</span></div><div class="ptHd"><span>BEST BEFORE</span>${lone ? '' : '<button id="ptDone">Done</button>'}</div>`
      + `<div class="ptGrid">${tiles}${app('ptTests', folder, 'Tests')}${U ? app('ptUpd', ptUpdTile(), 'Update', ptUpdSub()) : ''}</div>`
      + (L ? `<div class="ptDock">${app('ptCont', ptTile('linear-gradient(180deg,#d4f55e,#9cc22a)', '<svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5l11 7-11 7z" fill="#1c2a08"/></svg>'), 'Continue', L[1].name)}${ver}</div>` : '')
      + (L ? '' : ver);
    places.forEach(([i, x]) => { if (x && x.broken) $('ptB' + i).onclick = () => ptDamagedSheet(i); else if (x) ptHoldWire($('ptS' + i), i); else $('ptP' + i).onclick = () => meAsk(() => ptNew(i), 'home'); });
    $('ptTests').onclick = ptTestsSheet;
    if (U) { $('ptUpd').onclick = () => U.run && U.run(); ptUpdWire(); }
    if (L) $('ptCont').onclick = () => playSlot(L[0]); if (!lone) $('ptDone').onclick = () => phTitle();
  }
  if (mode !== 'home') {   /* a long press anywhere opens the home screen */
    let t = null, t0 = 0; const stop = () => { clearTimeout(t); t = null; }, fire = () => { stop(); box.dataset.held = 1; phTitle('home'); };
    box.addEventListener('pointerdown', () => { stop(); t0 = performance.now(); t = setTimeout(fire, 600); });
    box.addEventListener('pointerup', () => { if (t && performance.now() - t0 >= 600) fire(); else stop(); });   /* a slow timer still counts the hold */ box.addEventListener('pointercancel', stop); box.addEventListener('pointermove', (e) => { if (Math.abs(e.movementY) > 3) stop(); });
    box.addEventListener('click', (e) => { if (box.dataset.held) { e.stopPropagation(); e.preventDefault(); } }, true);
    box.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
/* The Update app's icon and line under it: the build on the phone, or what it is doing (Checking…, 42%, Up to date), a red dot when a new build is ready. */
const ptUpdSub = () => { const U = window.ZH_UPDATE; return (U && (U.text || U.page)) || ''; };
const ptUpdTile = () => { const U = window.ZH_UPDATE || {};
  return `<span class="ptT ptUpd${U.state === 'busy' ? ' spin' : ''}"><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3.5V8h4.5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20.5V16h-4.5"/></svg>${U.avail && U.avail !== U.page ? '<i class="ptBadge"></i>' : ''}</span>`; };
let ptUpdOn = false;
function ptUpdWire() { if (ptUpdOn) return; ptUpdOn = true;
  addEventListener('zhupdate', () => { const b = $('ptUpd'); if (!b) return; b.querySelector('.ptT').outerHTML = ptUpdTile(); const sm = b.querySelector('small'); if (sm) sm.textContent = ptUpdSub(); }); }
let slotDel = null;
function showSlots() {
  $('title').style.display = 'none'; const box = $('slots'); box.style.display = 'flex'; box.querySelector('.sHead').textContent = 'Save Slots';
  const rows = [0, 1, 2].map((i) => { const x = slotInfo(i);
    if (!x) return `<div class="slot empty" data-i="${i}"><span class="snum">${i + 1}</span><span class="sinfo"><b>Empty</b><small>Tap to start a new game</small></span></div>`;
    if (x.broken) return `<div class="slot" data-i="${i}"><span class="snum">${i + 1}</span><span class="sinfo"><b>Damaged save</b><small>Tap to start over in this slot</small></span></div>`;
    return `<div class="slot" data-i="${i}" data-full="1"><span class="snum">${i + 1}</span><span class="sinfo"><b>${esc(x.name)}</b><small>${x.won ? '🏆 ' : x.finale ? '📻 ' : ''}Day ${x.day} · ${'★'.repeat(x.rank)} · 👥 ${x.pop} · ${(STARTS[x.start] || STARTS.camp).icon}${(DIFFS[x.diff] || DIFFS.normal).icon}</small><small class="sago">${x.fromBak ? '⚠ Damaged: day backup' : 'Saved ' + ago(x.time)}${x.ver ? ' · V' + esc(x.ver) : ''}</small></span><button class="sdel${slotDel === i ? ' arm' : ''}" data-del="${i}" title="Delete">${slotDel === i ? 'Delete?' : '🗑'}</button></div>`; }).join('');
  box.querySelector('.slist').innerHTML = rows;
  box.querySelectorAll('.slot').forEach((el) => { el.onclick = (e) => { if (e.target.closest('.sdel')) return; const i = +el.dataset.i; if (el.dataset.full) playSlot(i); else newSlot(i); }; });
  box.querySelectorAll('.sdel').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const i = +b.dataset.del; if (slotDel === i) { clearSlot(i); slotDel = null; } else slotDel = i; showSlots(); }; });
  $('sBack').onclick = () => { slotDel = null; showTitle(); }; $('sBak').style.display = ''; $('sBak').onclick = () => { slotDel = null; showBackups(); };
}
let newOpt = { start: 'camp', diff: 'normal', map: 'farm' };   /* 3D.436: one land, one mode */
function newSlot(i, keepName) {   /* V2.46: name, starting condition and difficulty */
  const box = $('slots'), nm = keepName ?? 'The Haven';
  box.querySelector('.slist').innerHTML = `<div class="card newGame" style="color:#2a2a5a;background:#f3f6f9"><b style="font-size:22px">Slot ${i + 1} · New haven</b>
    <div class="sm" style="margin:6px 0 2px;color:#5b6b7a">Name your town</div><input id="sName" maxlength="22" value="${esc(nm)}" style="width:100%;box-sizing:border-box;font:inherit;font-size:22px;padding:6px;border-radius:6px;border:2px solid #7f93a6;background:#f7fafc;color:#1f2a33;text-align:center">
    ${legacySaved() ? `<button class="act${newOpt.legacy ? ' go' : ''}" id="sLeg" style="margin-top:8px;width:100%">🌳 Legacy start: ${newOpt.legacy ? 'on' : 'off'}<small style="display:block;font-size:13px">${esc(legacySaved().from)} · ${(legacySaved().vets || []).map((v) => esc(v.name)).join(', ')}</small></button>` : ''}
    <div class="row" style="gap:8px;margin-top:10px;justify-content:center"><button class="act" id="sCancel">Cancel</button><button class="act go" id="sGo">Start</button></div></div>`;
  { const lb = $('sLeg'); if (lb) lb.onclick = () => { newOpt.legacy = !newOpt.legacy; newSlot(i, ($('sName').value || '').trim() || 'The Haven'); }; }
  const nmNow = () => ($('sName').value || '').trim() || 'The Haven';
  $('sCancel').onclick = showSlots; $('sGo').onclick = () => playSlot(i, nmNow(), { start: 'camp', diff: 'normal', map: 'farm', legacy: !!newOpt.legacy }, { over: 1 });
}
/* ---------------- V2.42 backups: export a slot to a file (or the clipboard / share sheet), import one into any slot ---------------- */
const BAK_T = 'zhBackupAt';
function backupText(i) {
  let raw = slotRaw(i); if (saveErr && i === SLOT - 1 && townIn && !titleOn && !saveBlocked && !S.cut) { try { raw = serialize(); } catch (e) { /* the last save, then */ } }   /* 24 Dec bug hunt: saving fails: the backup is the town as it is now, not the last one saved */
  if (!raw) return null; let save = null; try { save = JSON.parse(raw); } catch (e) { /* damaged: keep the text */ }
  const st = (save && save.S) || {}, o = { zhBackup: 1, game: 'Best Before', slot: i + 1, exported: new Date().toISOString(), version: VERSION, name: st.townName || 'The Haven', day: st.day || 1 };
  return JSON.stringify(save ? { ...o, save } : { ...o, rawText: raw });
}
const backupName = (i) => { const x = slotInfo(i) || {}; if (x.broken) return `best-before-damaged-town-${i + 1}.json`; return `best-before-${String(x.name || 'town').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'town'}-day${x.day || 1}.json`; };
function markExported(i) { try { const m = JSON.parse(localStorage.getItem(BAK_T) || '{}'); m[i] = Date.now(); localStorage.setItem(BAK_T, JSON.stringify(m)); } catch (e) { /* ignore */ } }
function exportedAt(i) { try { return (JSON.parse(localStorage.getItem(BAK_T) || '{}'))[i] || 0; } catch (e) { return 0; } }
async function exportBackup(i, how) {   /* how: 'share' (iPhone share sheet: Files, AirDrop, Notes…), 'file' (download) or 'copy' (clipboard) */
  const text = backupText(i); if (!text) return 'Nothing saved in this slot yet.'; const name = backupName(i);
  try {
    if (how === 'share') { const f = new File([text], name, { type: 'application/json' }); if (!(navigator.canShare && navigator.canShare({ files: [f] }))) return exportBackup(i, 'file'); await navigator.share({ files: [f], title: name }); markExported(i); return 'Backup shared.'; }
    if (how === 'copy') { if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(text); else { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } markExported(i); return 'Backup copied: paste it into Notes or a message to keep it.'; }
    const u = URL.createObjectURL(new Blob([text], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); markExported(i); return 'Backup saved as ' + name;
  } catch (e) { return e && e.name === 'AbortError' ? 'Canceled.' : 'Could not export (' + ((e && e.message) || e) + '). Try Copy.'; }
}
const verNum = (v) => String(v || '0').split('.').map((n) => +n || 0).reduce((a, n) => a * 1000 + n, 0);
function parseBackup(text) {
  let o; try { o = JSON.parse(String(text || '').trim()); } catch (e) { return { ok: false, why: 'That is not a Best Before backup (it could not be read).' }; }
  let save = o && o.zhBackup ? o.save : o; if (save && !validSave(save, false)) { const m = lastGood(JSON.stringify(save)); if (m) save = JSON.parse(m); }
  if (!save || !validSave(save, false)) return { ok: false, why: o && o.rawText ? 'That backup holds a damaged save: it cannot be imported.' : 'That file is not a Best Before save.' };
  mendAll(save);   /* mended here: the game opens the day backup before a save with a part missing, and after an import that is the town it replaced */
  const newer = verNum(save.version) > verNum(VERSION);
  return { ok: true, save, name: save.S.townName || 'The Haven', day: save.S.day || 1, ver: save.version || '', newer };
}
function importBackup(i, text, keepBak) {   /* keepBak: the day backup already there stays (26b ttPut) */
  const r = parseBackup(text); if (!r.ok) return r; if (r.newer) return { ok: false, why: `That backup is from V${r.ver}, newer than this game (V${VERSION}). Reload the page to update first.` };
  const k = SLOT_KEYS[i], old = readKey(k), data = JSON.stringify({ sid: 'import', ...r.save, sid: 'import', time: Date.now() });   /* sid first: an open tab on this slot sees the change and stops saving */
  const bak = readKey(BAK(k)), keep = keepBak ? null : !old || goodRaw(old) ? old : bak && goodRaw(bak) ? null : lastGood(old) || lastGood(bak); if (keep && writeKey(BAK(k), keep) !== true && (dropShots(), writeKey(BAK(k), keep) !== true)) return { ok: false, why: 'The browser storage is too full to keep a copy of the town this would replace, so nothing was changed. Delete a town you no longer need, then try again.' };   /* the town being replaced stays as this slot's day backup until it is played (24 Dec bug hunt: a damaged one never goes over a good backup; one with only its day broken is kept mended) */
  let w = writeKey(k, data); if (w !== true) { dropShots(); w = writeKey(k, data); } if (w !== true) { if (bak) writeKey(BAK(k), bak); else { try { localStorage.removeItem(BAK(k)); } catch (e) { /* ignore */ } } } if (w !== true) return { ok: false, why: 'The browser storage is full or blocked.' };
  if (i === 0) { try { localStorage.removeItem(PREV_KEY); localStorage.removeItem(OLD_KEY); } catch (e) { /* ignore */ } }
  return { ok: true, why: `Imported ${r.name} (Day ${r.day}) into slot ${i + 1}.` };
}
const BAK_HINT = 'Safari can clear website data when the game is not opened for 7 days. Add Best Before to your Home Screen, or export a backup now and then.';
function exportRowHtml(i) { return `<button class="act go" data-ex="share" data-i="${i}" style="width:100%;margin:6px 0 0">Export backup</button><div class="row" style="gap:6px;margin-top:6px"><button class="act" data-ex="file" data-i="${i}" style="flex:1 1 0;margin:0;white-space:nowrap">Download</button><button class="act" data-ex="copy" data-i="${i}" style="flex:1 1 0;margin:0;white-space:nowrap">Copy text</button></div>`; }
function wireExport(root, done) { root.querySelectorAll('[data-ex]').forEach((b) => { b.onclick = async () => { const m = await exportBackup(+b.dataset.i, b.dataset.ex); done(m); }; }); }
let bakView = null, bakArm = null, bakText = '';
function showBackups(msg) {   /* title screen → Start → Backups */
  $('sBak').style.display = 'none'; const box = $('slots'), list = box.querySelector('.slist'); box.querySelector('.sHead').textContent = 'Backups';
  if (bakView != null) { importView(bakView, msg); return; }
  list.innerHTML = (msg ? `<div class="card sm" id="bakMsg">${esc(msg)}</div>` : '') + [0, 1, 2].map((i) => { const x = slotInfo(i), t = exportedAt(i);
    return `<div class="card" style="color:#2a2a5a;background:#f3f6f9"><b>Slot ${i + 1} · ${x ? (x.broken ? 'Damaged save' : esc(x.name) + ' · Day ' + x.day) : 'Empty'}</b><div class="sm" style="color:#5b6b7a">${x ? 'Last export: ' + (t ? ago(t) : 'never') : 'Nothing to export'}</div>${x ? exportRowHtml(i) : ''}<button class="act" data-imp="${i}" style="width:100%;margin-top:6px">Import a backup into slot ${i + 1}</button></div>`; }).join('') + `<div class="sm" style="color:#e8e0c8">${BAK_HINT}</div>`;
  wireExport(list, (m) => showBackups(m)); list.querySelectorAll('[data-imp]').forEach((b) => { b.onclick = () => { bakView = +b.dataset.imp; bakArm = null; showBackups(); }; });
  $('sBack').onclick = () => { bakView = null; showSlots(); };
}
function importView(i, msg) {
  const list = $('slots').querySelector('.slist'), x = slotInfo(i);
  list.innerHTML = `<div class="card" style="color:#2a2a5a;background:#f3f6f9"><b>Import into slot ${i + 1}</b>${x && x.broken ? '<div class="sm" style="color:#b0402a">This deletes the damaged town here. Export it first.</div>' : x ? `<div class="sm" style="color:#b0402a">This replaces ${esc(x.name)} (Day ${x.day}). It is kept as the slot's day backup until you play.</div>` : ''}
    <label class="act" style="display:block;text-align:center;margin:8px 0">Choose a backup file<input type="file" id="impFile" accept=".json,application/json,text/plain" style="display:none"></label>
    <div class="sm" style="color:#5b6b7a">…or paste the backup text:</div><textarea id="impText" rows="4" style="width:100%;box-sizing:border-box;font:14px monospace;border:2px solid #7f93a6;border-radius:6px;background:#f7fafc;color:#1f2a33"></textarea>
    ${msg ? `<div class="sm" id="bakMsg" style="color:#b0402a">${esc(msg)}</div>` : ''}<button class="act go" id="impGo" style="width:100%;margin-top:6px">${bakArm === i ? 'Tap again to replace the town' : 'Import'}</button></div>`;
  const go = (text) => { const r = parseBackup(text); if (!r.ok) { bakArm = null; importView(i, r.why); $('impText').value = text; return; } if (x && bakArm === i && bakText === text && tooFast()) return; if (x && (bakArm !== i || bakText !== text)) { bakArm = i; bakText = text; askAt = performance.now(); $('impText').value = text; importView(i, `Ready: ${r.name}, Day ${r.day}${r.ver ? ' (V' + r.ver + ')' : ''}.`); $('impText').value = text; return; } const w = importBackup(i, text); bakArm = null; if (w.ok) { bakView = null; showBackups(w.why); } else importView(i, w.why); };
  $('impFile').onchange = (e) => { const f = e.target.files && e.target.files[0]; if (!f) return; if (f.size > 4e6) { importView(i, 'That file is too big to be a save.'); return; } const rd = new FileReader(); rd.onload = () => go(String(rd.result)); rd.onerror = () => importView(i, 'Could not read that file.'); rd.readAsText(f); };
  $('impGo').onclick = () => go($('impText').value);
  $('sBack').onclick = () => { bakView = null; bakArm = null; showBackups(); };
}
function showBackup(msg) {   /* in game (event log → Backup): export this town */
  endBuildMode(true); closeP(); saveGame(); $('it').textContent = 'BACKUP'; const i = SLOT - 1, t = exportedAt(i);
  $('ib').innerHTML = `<div class="card"><b>${esc(S.townName || 'The Haven')} · slot ${SLOT}</b><div class="sm">${saveErr ? '⚠ Saving is failing: ' + esc(saveErr) : saveBlocked ? '⚠ This tab is not saving' : 'Saved automatically'} · last export: ${t ? ago(t) : 'never'}</div></div>${exportRowHtml(i)}${msg ? `<div class="card sm">${esc(msg)}</div>` : ''}<div class="sm" style="margin-top:6px">To bring a backup back: main screen (🏠) → Start → Backups → Import.</div><div class="sm" style="margin-top:6px">${BAK_HINT}</div>`;
  wireExport($('ib'), (m) => showBackup(m)); showPanel();
}
// test / debug hook (no effect on gameplay)
window.ZH = { BUILD_TAG, sl: { start: slStart, lead: slLead, take: slTake, stay: slStay, press: slPress, set: (w, g, n) => { slWay = w; if (g) slWpn = g; if (n) slSqN = n; }, qd: { split: qdSplit, send: qdSend, go: qdGo, sign: qdSign, count: qdCount, move: qdMove }, get t() { return SLT; }, set t(v) { SLT = v; }, plan: shPlanStick }, tk: { get t() { return TK; }, lead: tkLead, take: tkTake, press: tkPress, come: tkCome, tap: tkTap, send: tkSend, sign: tkSign, count: tkCount, move: tkMove, up: tkUp, foes: tkFoes, fence: fenceBox, dom: tkDom, project: (x, y) => project(x, y), btn: tkBtn }, trk: { auto: trkAuto, wheel: trkWheel, ask: trkAsk, go: trkGo, can: trkCan, foes: trkFoes, turn: trkTurn, swap: trkSwap, back: trkBack, TRK, fence: fenceBox, spawn, project: (x, y) => project(x, y), save: serialize }, gtStart, gtDown, gtMove, gtUp, gtHurt, gt: () => GT, ltStart, ltView: { project: (x, y) => project(x, y) }, lt: () => LT, ld: () => LD, ldTest: () => { LD = { id: -1, x: 0, y: 0, x0: 0, y0: 0, t: 0, on: false }; ldGo(); }, cmd: () => CMD, halfDownWatch, quietOn, lqNow, lqSum, lqTick, lqEvery, deed, dcN, deedsFor, deedHave, deedNeed, deedRows, mustRows, LV_BAR, LV_REQ, LV_OLD, OLD_BAR, lvPlan, lvPhase, lvAdopt, trnUp, trnReach, kindsN, kindsLeft, bldKind, civicNew, roamOn, FINAL_LVL, showGift, giftGive, deedDawn, deedNight0, deedMark, deedTrip, lvReady: () => (rankConds() || []).every((r) => r.ok), fightSpeed, CLEAN, carts, burnAt, burnWhy, burnPick, bodies, bodyAdd, cleanSend, cleanLeft, cleanEst, showClean, pileSpot, pileHere, pileLight, pileCard, pileSeed, crewOf, cleanPill, isDaily, checkOk, checker, checkFor, checkGo, checksToday, mothNamed, fmName, RADIO_V, showFM, scHour, scStore, scTick, bleedBeat, bleedFrac, HEART_LOG, ORD_FX, ordFx, FIRST_NAMES, LAST_NAMES, STORY_NAMES, emote, carAlarm: (x, y) => carAlarm(x, y), alarmCands: (x, y) => alarmCands(x, y), facTier: (k) => facTier(k), facGear: (k) => facGear(k),  showGoals: () => showGoals(), showTrophies: () => showTrophies(), DF: () => DF(),  ARRIVE, TUNE,   /* balance knobs (tools/balance/README.md) */ shBot: { act: (c) => shAct(c), move: (at) => shMoveTo(at), call: (k) => shCall(k) },   /* 3D.130 orders without the screen, for the balance bot (tools/balance/sh_probe.py) */ CAMP_PLAN, campBack, campAt, get SH_ROOMS() { return SH_ROOMS; }, get SH_DOORS() { return SH_DOORS; }, SH_AX, SH_AY, shGridOf: () => shGrid(), shWorldOf: (x, y) => shWorld(x, y), showShPractice, shTap, showLegacy, legSel, crisisDaily, promoteSpec, promoteHyb, hybOptions, specWhy, needsBanner, setExpVeh: (k) => { expSel.veh = k || null; }, vehReady, VEH, vehArrive, vehBuildCart, vehRepair, vehDrive, unitPanel, raiderDown, spawn, spawnRaid, startStronghold, shCall, shEnd, shTick, SH_DEFS, shPower, STORY, fac, boom, upgradeTown, levelUpDone, earnBanner, rankConds, showUpgrade, showTown, supplyCap, matCap, scrapCap, zombieTypes, intro, INTRO, danger, powerTick, powered, gunners, tryTrap, trapAt, trapMap, trapMax, TRAP_DEFS, bcSide, bcStart, perimeterNow: () => Wd.perimeter(world), rearmAll, trapsSpent, helpReady, facilityRules, newJob, collectBonus, autoStaff, ECO, supplyCap, rationNeed, petCount, radioHelp, triggerTownEvent, foundryHour, allyDaily, threatNow, rollRaider, breatherWatch, graceOn, raidsOpen, FIRST_RAID_LVL, FIRST_BOSS_DAY, resMat, rpStarter, RP_STARTER, setHerbs, herbOn, HERB_RATE, collectBonus, BLEED_CALL, zPw, DAY_SLOW, DAY_WEAK, followPath, streetsFull, BOSS_WAIT_MAX, sweepOn, acquireEnemy, nearTown, townHurt, lvTick, sitesAway, arriveGap, visitorArrival, gateAway, firstGift, stageCheck, guideProgress, FIRST_GIFTS, earlyWood, STARTS, finaleTick, finaleHour, crisisTick, CRISES, crisisHour, hordeStart, helpTick, ageOf, newcomer, mk, impactFx, note, downAlert, alertHub, bark, barkSomeone, craftTool, TOOLS, radioOk, lootReveal, lootEntries, showStash, dropBag, openBag, hqTier, canPay, bCost, upgradeBuilding, upgradeCheck, startErrand: (k, ms, d) => startErrand(k, ms, d), jobList: () => jobList(), newSite: (t, x, y) => { const d = DEFS[t], nb = { type: t, x, y, rot: 0, w: d.w, h: d.h, q: d.q, a: d.a, staff: null }; (S.sites ||= []).push(newJob(nb, bCost(d))); world.sites = S.sites; Wd.bump(world); pushUnitsOut(nb); return nb; }, upgradeTown, holdEvent, showUpgrade, rankConds, TOWN_EVENTS, RANK_REQ, ui, showBuildingInfo, showBuild, showTown, showSurvivors, STORY, bondOf, popCap, popNow, BANDAGE: () => BANDAGE_COST, repairBurnt, traderArrive, traderBuy, traderTrade, givePet, S, world, Wd, cam, project, unproject, insideBuilding, tapAt, unitPanel, doResearch, craft, RESEARCH, researched, upkeepTotal, equip, stat, ITEMS, stashAdd, expandTerritory, spawnRaid, spawnBoss, changeProfession, gainXp, SKILLS, isNight, startTool, updatePreview, centerOn, draw, simTick, step(n) { for (let i = 0; i < n; i++) simTick(); }, spawn, mk, get sel() { return sel; }, get preview() { return preview; }, get selected() { return selected; }, get tick() { return tick; }, serialize, saveGame, closeP, expAutoSquad, startExpedition, tripUpdate, showExpedition, expLocked, EXP_DEFS, showEventPopup, autoStaff, tryWall, killSurvivor, useBandage, upgradeBuilding, upgradeCheck, hourlyProduction, supplyStats, isWorking, supplyCap, DEFS, setDebug(v) { debug = v; }, finaleTest: () => finaleHour(), legacyDone, signalReady, startFinale, scoreOf, tryPost, postMax, encOdds, get saveBlocked() { return saveBlocked; }, get saveErr() { return saveErr; }, get loadedFrom() { return loadedFrom; }, get advShown() { return advShown; }, militia, setPolicy, policy, onShift, wreckSpots, pixelCacheSize: () => pixelCache.size, pixelCacheMB: () => Math.round([...pixelCache.values()].reduce((t, c) => t + c.width * c.height * 4, 0) / 1e5) / 10, econ, showResource, ECO, get objMarks() { return objMarks; }, alerts, note, sendDefender, get simSpeed() { return simSpeed; }, get repairFirst() { return repairFirst; }, demolish, BASE_TW, get groundChunks() { return groundChunks; } };
Object.assign(window.ZH, { bestGearPlan, bestGearGo, SLOTS, isFighter, SCENES, errandsTick, scStart, scTick, scHour, scStore, slAsk, slHour, nemNews, finalLvl, renownGain, slSell, slFound, slSlow, tinsNow, tinHunger, chose, choose, NEM, showNem, nemAway, nemTraps, nemTrail, nemAmmo, nemHit, showEnding, endingLoad, winGame, bossDown, zSave, SL_ASK, showMemories, radioHour, radio, news, chatTip, facText, facUnread, facTierUp, TIP_SAY, INTRO_B, NF, hvSend, hvOpen, hvDusk, hvBurst, hvReact, hvFlush, hvLog, hvQuiet, hvStartCheck, rankRoom, bedCount, newRoom, popText, orderRescue, focusBoss, ai, cmdPill, showInventory, hvPrev, showMessages, openMapSoon, ttJump, roomWhy, popCap, ttRun, menuPaused, madeIt, hasApp, appInstall, HV, resForecast, econ, expSel, cmdStart, cmdPanel, cmdEnd, medkits, engage, pickGear, gearUpgrade, upgradeSpots, havenReview, weekStart, addLoot, keepCap, });   /* 3D.67 test hooks */
Object.assign(window.ZH, { forecastFor, STORY, BOSS_KINDS, quarDaily, quarClean, helixDaily, helixFree, helixStalkerDown, hollowDaily, facHour, foundryDaily });   /* V3D.17 test hooks */
Object.assign(window.ZH, { bnWords, morningCard, nightStart, cmdCan, ftFights, CLASS_LIST, EXP_ENC, FIELD_CAP, GOALS_DAILY, Iso, MISSION_DEFS, OPTS, SLOT, TILE_PX, TRAITS, TWs, advisorTips, advisorUpdate, alertsTick, assignRescue, atPost, autoRepair, awayCredit, backupText, beginMission, bestDefender, bleedMax, bondsDaily, burnDown, careTicks, claimGoal, comebackConvoy, confirmPreview, currentObjective, dayKey, ecoLast24, encChoose, encDefault, encPopup, encResolve, endBuildMode, engaged, eventQueue, eventSchedule, bossNear, bossGap, expEncounter, expTraitLoot, fieldNotesHtml, findGaps, fitBoost, genFuel, goalsHtml, goalsTick, hDay, hardshipCheck, hitBuilding, hungryPen, importBackup, legacyCheck, lureFire, medicFindPatient, missionProgress, moveBuilding, newPet, newProduce, parseBackup, patrolDest, postsAssign, prodMult, pushUnitsOut, rally, rangeOf, ration, reloadGun, kidName, removePost, retreatCheck, retreatPct, rollTrait, rush, rushCheck, showPost, slotInfo, startAid, startFire, townAppeal, traderLeave, traitRange, trapOkTile, tryRoad, wallBroken, weaponOf });   /* test hooks read only by tests/run_tests.py (they had been pruned from the list above; when running tools/dce/prune.js, pass tests/run_tests.py as a user file) */
init();
Object.assign(window.ZH, { EXP_RISK, feverRoll, tryEdgeWall, edgeOn, setEat, eatMode, tinsNow, buyPickles, pickleOk, pickleLeft, feverGive, bodySee, bodyTick, flOf, FL, FEVER, PICKLE_COST });   /* Balance chat, 5 Dec: hooks for the balance bot (food, pickles, bite fever, bodies); read only by tools/balance */
})();
