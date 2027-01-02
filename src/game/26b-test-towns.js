/* ---------------- 3D.379 W274 step 1: test towns (owner, 25 Nov: "A large part of the game I am not able to test because it will take time to
   reach the level or area"; "w274 yes to plan"). Title screen → Test towns: ready-made towns the balance bot played up to levels 3 to 20
   (assets/testtowns/, remade by tools/build/test_towns.py when saves change). One loads into slot 3, never slot 1: the town that was in slot 3
   stays as that slot's day backup, as with Backups → Import. A test town is marked (S.testTown): it never sets a trophy record or leaves a
   legacy, and its name says it is a test. ---------------- */
const TT_DIR = 'assets/testtowns/', TT_SLOT = 2;
const testTown = () => !!(S && S.testTown);
let ttArm = null;
async function ttIndex() { const r = await fetch(TT_DIR + 'index.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }
function ttButton() {   /* the title's button, made here so the published page (its own index.html) gets it too */
  if ($('tTT')) return; const g = $('tGear') || $('tSvt'); if (!g) return; const b = document.createElement('button'); b.className = 'act tbtn'; b.id = 'tTT'; b.textContent = 'Test towns'; g.after(b); b.onclick = () => { ttArm = null; showTestTowns(); };
}
function showTestTowns(msg) {
  $('title').style.display = 'none'; const box = $('slots'); box.style.display = 'flex'; box.querySelector('.sHead').textContent = 'Test towns'; $('sBak').style.display = 'none';
  const list = box.querySelector('.slist'); list.innerHTML = '<div class="card sm">Loading…</div>'; $('sBack').onclick = () => { ttArm = null; showTitle(); };
  ttIndex().then((idx) => { const x = slotInfo(TT_SLOT), keep = x && !x.test;   /* a damaged town counts: it goes only on a second tap */
    list.innerHTML = (msg ? `<div class="card sm" id="ttMsg" style="color:#b0402a">${esc(msg)}</div>` : '') + `<div class="card sm" id="ttNote" style="color:#2a2a5a;background:#f3f6f9">Loads into <b>${phoneOn() ? 'place' : 'slot'} 3</b>.${keep && x.broken ? ' Deletes the damaged town there.' : keep ? ` ${esc(x.name)} (Day ${x.day}) is kept as a backup.` : ''}</div>`
      + idx.towns.map((t) => `<div class="slot" data-tt="${t.lvl}"><span class="snum">${t.lvl}</span><span class="sinfo"><b>Level ${t.lvl}</b><small>Day ${t.day} · 👥 ${t.pop} · 🏠 ${t.bld}</small><small class="sago">${ttArm === t.lvl ? 'Tap again to replace' : 'Made with ' + esc(idx.build || '?')}</small></span></div>`).join('');
    list.querySelectorAll('[data-tt]').forEach((el) => { el.onclick = () => ttLoad(+el.dataset.tt, keep, idx); });
  }).catch((e) => { list.innerHTML = `<div class="card sm" id="ttMsg">The test towns could not be loaded (${esc(String(e && e.message || e))}).</div>`; });
}
const ttKind = (k) => { try { const r = readKey(k); return !r ? '' : JSON.parse(r).S.testTown ? 'test' : 'own'; } catch (e) { return 'own'; } };
async function ttPut(lvl, idx, rv) {   /* a ready-made town into slot 3; answers { ok, why }; file: 1 when the file itself was the trouble */
  const t = idx.towns.find((q) => q.lvl === lvl); let o;
  try { const r = await fetch(TT_DIR + t.file, { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); o = await r.json(); } catch (e) { return { ok: false, file: 1, why: 'Could not load the level ' + lvl + ' town (' + (e && e.message || e) + ').' }; }
  const sv = o.zhBackup ? o.save : o; if (!sv || !sv.S) { return { ok: false, file: 1, why: 'The level ' + lvl + ' town file is damaged.' }; }
  sv.S.testTown = { lvl, build: idx.build || '' }; sv.S.townName = 'Test · Level ' + lvl; if (rv) { sv.S.testTown.rv = 1; sv.S.townName = 'Review'; }   /* 26c-review.js */
  const kind = ttKind, K = SLOT_KEYS[TT_SLOT];   /* 3D.760: a test town going over a test town leaves the player's own town in the backup */
  return importBackup(TT_SLOT, JSON.stringify(o.zhBackup ? { ...o, save: sv } : sv), kind(K) === 'test' && kind(BAK(K)) === 'own');
}
async function ttLoad(lvl, keep, idx) {
  if (keep && ttArm !== lvl) { ttArm = lvl; askAt = performance.now(); showTestTowns(); return; } if (keep && tooFast()) return;
  const w = await ttPut(lvl, idx); if (!w.file) ttArm = null; if (!w.ok) { showTestTowns(w.why); return; }
  playSlot(TT_SLOT);
}
/* 3D.423 W274 step 2: jump buttons in a test town. A small "Test" button (only in a test town, hidden while a menu is open) opens a sheet of
   moments to jump to; each sets the moment up with the game's own code and says what to watch for. Nothing here exists outside test towns. */
const ttStrong = () => Object.keys(EXP_DEFS).filter((k) => EXP_DEFS[k].stronghold && !expLocked(k))[0] || Object.keys(EXP_DEFS).find((k) => EXP_DEFS[k].stronghold);
const ttInTown = (q) => q.hp > 0 && !['down', 'hospital', 'away', 'errand'].includes(q.mode);
const TT_JUMPS = [
  { k: 'boss', ic: '💀', t: 'Boss night', s: 'The horde comes in about a minute', go() { S.nextBoss = S.day; S.bossWaits = 0; S.bossOn = null; if (S.hour < 18 || S.hour >= 21) S.hour = 18; return 'Boss night: the horde comes at 21:00, in about a minute. The boss waits on the road and sends it in.'; } },
  { k: 'down', ic: '🚑', t: 'Everyone down', s: "Greenwater's truck comes for them", go() { S.help = { ...(S.help || {}), auto: 0, coming: 0 }; let n = 0; for (const q of S.sv) if (ttInTown(q) && Wd.inTown(Math.floor(q.w.x), Math.floor(q.w.y))) { q.hp = 0; n++; } if (n && S.sv.some((q) => q.hp > 0)) S.help = { ...S.help, coming: tick + 300, auto: S.day + AUTO_HELP_DAYS, self: true };   /* someone is away on a trip, so the game's own 'nobody left standing' never fires: call the truck the same way */ return n ? `Everyone in town is down (${n}). Greenwater's truck should come off the highway in a few seconds.` : 'Nobody is in town to knock down.'; } },
  { k: 'roam', ic: '🧟', t: 'Daytime roamers', s: 'A group comes to the fence', go() { if (S.hour < 7 || S.hour >= 18) S.hour = 10; const n = roamGroup(4); return n ? `${n} zombies are coming to the fence. A banner says which side.` : 'No room for a roaming group right now (too many zombies about).'; } },
  { k: 'dayhorde', ic: '☀️', t: 'Day horde', s: 'Warned now, at the fence in an hour', go() { if (S.hour < 7 || S.hour >= 18) S.hour = 8; S.dh = null; S.z = S.z.filter((z) => !z.dh); dhStart(S.hour + 1); return `Day horde: about ${S.dh.n} from the ${dhSideName[S.dh.side]} at ${String(S.dh.at).padStart(2, '0')}:00.`; } },
  ...[100, 200, 300, 400, 500].map((n) => ({ k: 'h' + n, ic: '🧟', t: 'Horde of ' + n, s: n === 500 ? 'The biggest crowd the game was tested with' : n + ' zombies come at night from every side', go: () => ttHorde(n) })),   /* 3D.594 (owner, 20 Dec: "where can I test the 300 zombie"); 3D.596 100, 200 and 400 too ("Can you generate town with 100, 200, and 400 zombie test also") */
  { k: 'heap', ic: '🧗', t: 'Body pile', s: 'Watch it grow, then they climb', go: () => heapTest() },
  { k: 'hwnight', ic: '🔔', t: "The Hollow's night", s: 'The horde finds your weak spot', go: () => hwTest() },
  { k: 'fcall', ic: '🌿', t: 'A friend calls', s: 'Greenwater needs a squad tonight', go() { const F = fac('green'); F.met = true; F.ally = true; F.att = Math.max(70, F.att || 0); F.goneUntil = 0; S.fcall = { st: '', next: 0, d: 0 }; fcRing(); return 'Say yes and pick who goes.'; } },
  { k: 'fwar', ic: '🧬', t: 'Helix at Greenwater', s: 'June asks for help against Helix', go() { const F = fac('green'); F.met = true; F.ally = true; F.att = Math.max(70, F.att || 0); F.goneUntil = 0; const X = fac('helix'); X.met = true; X.goneUntil = 0; S.fwar = null; S.fcall = { st: '', next: 0, d: 0, hx: 1 }; if (S.hour < 9 || S.hour > 16) S.hour = 10; fcRing(); return 'Say yes and pick who goes.'; } },
  { k: 'gtruck', ic: '🛻', t: 'Truck', s: 'Drive, shoot and run them over', go: () => gtStart() },   /* 18b-gun-truck.js */
  { k: 'lead', ic: '🏃', t: 'Lead a survivor', s: 'Hold to run, they shoot as they go', go: () => ltStart() },   /* 10q-lead.js */
  { k: 'raid', ic: '🏴', t: 'Raiders', s: 'Toll Kings at the gate', go() { spawnRaid('toll'); return 'Raiders are coming in off the highway.'; } },
  { k: 'fdraid', ic: '🔨', t: 'Foundry raid', s: 'They want one of your buildings', go() { const F = fac('foundry'); F.met = true; F.ally = false; F.goneUntil = 0; F.took = null; F.fdNext = 0; if (S.hour < 8 || S.hour > 17) S.hour = 12; spawnRaid('foundry'); return S.fdB ? `They want your ${fdNm(S.fdB)}.` : 'Nothing here is worth taking: a plain raid.'; } },
  { k: 'qrsave', ic: '🪖', t: 'The army helps', s: 'A bad night, then they want your guns', go: () => qrTest() },
  { k: 'qrraid', ic: '🔫', t: 'The army raids', s: 'Soldiers come for your guns', go() { const F = fac('quar'); F.met = true; F.goneUntil = 0; qrArm(); spawnRaid('quar'); return 'They want your guns.'; } },
  { k: 'guest', ic: '👋', t: 'Newcomer', s: 'Someone walks up and waves', go() { if (guest) return 'Someone is already at the gate.'; if (zInTown()) return 'Not while zombies are in town: newcomers wait for a clear street.'; if (newRoom() <= 0) return `The town is full (${popText()}): ${roomWhy().k === 'beds' ? 'nobody new can come until there is a bed' : roomWhy().t}.`; S.food = Math.max(S.food || 0, 5); S.water = Math.max(S.water || 0, 5); visitorArrival(true); return guest ? `${guest.name} is walking up the highway. Their card shows when they reach the town.` : 'Nobody came this time.'; } },
  { k: 'strong', ic: '⚔', t: 'Stronghold ready', s: 'A lead on the map, ready to plan', go() { const d = ttStrong(); if (!d) return 'No stronghold this town can reach.'; leadsTidy(); S.leads = (S.leads || []).filter((l) => l.dest !== d); S.leads.push({ id: 'tt' + Date.now(), dest: d, risk: 'high', text: 'Test town: a way in.', untilH: nowH() + 48 }); setTimeout(() => showExplore(), 50); return `${EXP_DEFS[d].name} is on the map as a lead: tap it, then Plan a trip.`; } },
];
/* 3D.594: the speed study's horde (tools/perf/bench.js horde300/horde500) as a test-town jump: it turns 22:00 and n zombies of the common kinds come in from the map's edges, at their normal strength, so it is a real fight as well as a speed test */
function ttHorde(n) { S.hour = 22; S.heapN = heapNight(); S.heapTold = S.heapOver = null;   /* the dead pile up at the wall as on a boss night (10r-body-heap) */ const kinds = ['walker', 'runner', 'walker', 'burnt']; for (let i = 0; i < n; i++) spawn(null, null, kinds[i % 4]); return `🧟 A horde of ${n}: it is 22:00 and they are coming from every side.`; }
/* 3D.596: every survivor gets SWAT armor and helmet, dog tags and a top weapon (in turn: assault rifle, katana, shotgun, hunting rifle, magnum, machete), full health and full ammo. Their old gear goes to the stash. */
const TT_WPN = ['assault', 'katana', 'shotgun', 'rifle', 'magnum', 'machete'];
function ttGearUp() { let n = 0; for (const q of S.sv) { if (q.hp <= 0 && q.mode === 'down') continue; q.eq = q.eq || {}; const want = { weapon: TT_WPN[n % TT_WPN.length], armor: 'swatarmor', head: 'swathelm', acc: 'dogtags' };
    for (const [k, id] of Object.entries(want)) { if (!ITEMS[id]) continue; const old = q.eq[k]; if (old && old !== 'pipe' && old !== id) stashAdd(old); q.eq[k] = id; (q.mine = q.mine || {})[k] = id; }   /* mine: the Armory leaves it on */
    const w = ITEMS[q.eq.weapon]; if (w && w.mag) { q.ammo = w.mag; q.dry = false; q.reloadT = 0; }   /* 3D.598 (owner, 20 Dec: "The top gear button should also max out the ammo"): a full magazine each, free; before, each gun was loaded from the town's stock before it was filled, so in a town with little ammo the guns came up empty */ setMaxHp(q); q.hp = q.max; n++; }
  S.ammo = ammoCap(); S.testTown.freeAmmo = true; return `🛡 ${n} people in SWAT armor and helmets with top weapons, at full health, every gun loaded, and the guns never run out in this town. Now call a horde from Jump to.`; }
const ttGuest = () => guest;   /* for the check */
function ttJump(k) { const j = TT_JUMPS.find((q) => q.k === k); if (!j || !testTown()) return ''; ttSheetClose(); const m = j.go(); say(m, true); ui(); return m; }
function ttSheetClose() { const o = $('ttSheet'); if (o) o.remove(); }
/* 3D.424 W274 step 3: tester tools, on the same sheet (Jump to | Tools) and from Settings → Test town tools. Skip an hour or a day runs the
   real game fast (fights, meals, building and the level timer all happen), a frame at a time with a progress line; Fill the stock tops
   every store up to its cap; Level up finishes the next level at once (no conditions); Spawn zombies puts three of any kind (one of a boss)
   just outside the town, north side. Test towns only. */
let ttBusy = false;
const ttKinds = () => Object.keys(zombieTypes).filter((k) => zombieTypes[k] && zombieTypes[k].name).sort((a, b) => zombieTypes[a].name.localeCompare(zombieTypes[b].name));
function ttRun(hours) {   /* the real game, fast, for this many game hours */
  if (ttBusy) return 'Already skipping.'; ttBusy = true; const abs = () => S.day * 24 + S.hour, goal = abs() + hours, total = hours * 1000 + 5, d0 = S.day; let done = 0;   /* to the top of the hour: an hour from 10:40 lands on 11:00 */
  const frame = () => { if (!testTown()) { ttBusy = false; return; }
    if (menuPaused()) { say('⏸ Skipping waits while a menu is open.'); requestAnimationFrame(frame); return; }   /* 3D.477 bug B42: the skip ran on behind an open menu (the clock crossed midnight, a boss card opened over Messages); menus stop the clock in play */
    const t0 = performance.now(); while (abs() < goal && done < total && performance.now() - t0 < 30) { simTick(); done++; }
    if (abs() < goal && done < total) { say(`⏩ Skipping ${hours === 1 ? 'an hour' : 'a day'}… ${Math.min(99, Math.floor(done / (hours * 1000) * 100))}%`); requestAnimationFrame(frame); return; }
    ttBusy = false; ui(); say(`⏩ Day ${S.day} · ${String(S.hour).padStart(2, '0')}:00. ${S.sv.filter((q) => q.hp > 0).length} standing, ${S.z.filter((z) => z.hp > 0).length} zombies about.`, true); };
  requestAnimationFrame(frame); return `⏩ Skipping ${hours === 1 ? 'an hour' : 'a day'}…`;
}
const TT_TOOLS = [
  { k: 'hour', ic: '⏩', t: 'Skip an hour', s: 'The game runs fast for one hour', go: () => ttRun(1) },
  { k: 'day', ic: '⏭', t: 'Skip a day', s: 'The game runs fast for 24 hours', go: () => ttRun(24) },
  { k: 'fill', ic: '📦', t: 'Fill the stock', s: 'Every store up to its cap', go() { S.food = supplyCap(); S.water = supplyCap(); S.wood = matCap(); S.stone = matCap(); S.mat = scrapCap(); S.cloth = rareCap(); S.meds = rareCap(); S.fuel = rareCap(); S.ammo = ammoCap(); return 'The stores are full.'; } },
  { k: 'level', ic: '⬆', t: 'Level up', s: 'The next level now, no conditions', go() { if ((S.lvl || 1) >= LV_MAX) return 'Already at the top level.'; const to = (S.lvUp && S.lvUp.to) || (S.lvl || 1) + 1; S.lvUp = { to, left: 1, total: 1, rt: true, banner: false }; levelUpDone(); return `The Haven is level ${S.lvl}.`; } },
  { k: 'gear', ic: '🛡', t: 'Gear everyone up', s: 'Top armor, helmet and weapon for all', go: ttGearUp },   /* 3D.596 (owner, 20 Dec: "I also want a town with geared up surivior to see how they handle the zombies horde") */
  { k: 'spawn', ic: '🧟', t: 'Spawn zombies', s: 'Any kind, just outside the town', sub: true },
];
const ttOne = (k) => k === 'boss' || (zombieTypes[k].hp || 0) >= 200;   /* a boss or an alpha comes alone */
function ttSpawn(kind) {
  const Z = Wd.WALLZONE, x0 = Math.floor((Z.x0 + Z.x1) / 2), y0 = Math.max(1, Z.y0 - 3), boss = ttOne(kind), n = boss ? 1 : 3; let made = 0;
  for (let i = 0; i < n; i++) { const t = Wd.nearestWalkable(world, x0 - 1 + i, y0) || { x: x0, y: y0 }; spawn(t.x, t.y, kind); made++; }
  return `🧟 ${zombieTypes[kind].name} ×${made}, just north of the town.`;
}
function ttTool(k, kind) { if (!testTown()) return ''; let m; if (k === 'spawn') m = ttSpawn(kind); else { const t = TT_TOOLS.find((q) => q.k === k); if (!t || t.sub) return ''; m = t.go(); } ttSheetClose(); say(m, true); ui(); return m; }
function ttSheet(tab = 'jump', sub = null) {
  ttSheetClose(); const o = document.createElement('div'); o.id = 'ttSheet'; o.dataset.tab = tab;
  o.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0006;display:flex;align-items:flex-end;justify-content:center';
  const row = (attr, ic, t, sub2, i) => `<button ${attr} style="display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:8px 12px;border:0;${i ? 'border-top:1px solid #ffffff14;' : ''}background:none;color:inherit;font:inherit;text-align:left"><span style="width:34px;height:34px;border-radius:9px;background:#8a6fd0;display:grid;place-items:center;font-size:18px">${ic}</span><span style="flex:1"><span style="display:block">${t}</span>${sub2 ? `<small style="color:#9fb0bd;font-weight:600">${sub2}</small>` : ''}</span><span style="color:#6f8090">›</span></button>`;
  const seg = (k, t) => `<button data-tttab="${k}" style="flex:1;height:34px;border:0;border-radius:9px;font:700 14px inherit;font-family:inherit;${tab === k ? 'background:#ffffff2e;color:#fff' : 'background:none;color:#9fb0bd'}">${t}</button>`;
  const list = sub === 'spawn' ? ttKinds().map((k, i) => row(`data-ttz="${k}"`, '🧟', zombieTypes[k].name, ttOne(k) ? 'Just one' : 'Three of them', i)).join('')
    : (tab === 'tools' ? TT_TOOLS.map((j, i) => row(j.sub ? 'data-ttsub="spawn"' : `data-ttt="${j.k}"`, j.ic, j.t, j.s, i)) : TT_JUMPS.map((j, i) => row(`data-ttj="${j.k}"`, j.ic, j.t, j.s, i))).join('');
  o.innerHTML = `<div style="width:min(100%,460px);max-height:86vh;overflow:auto;background:#1b2430ee;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid #ffffff30;border-radius:22px 22px 0 0;padding:14px 14px calc(18px + env(safe-area-inset-bottom));color:#eef4f8;font:600 15px Manrope,Nunito,sans-serif">
    <div style="display:flex;align-items:center;justify-content:space-between;margin:2px 4px 10px">${sub ? `<button id="ttBack" style="border:0;background:none;color:#7fb4ff;font:600 16px inherit;font-family:inherit;min-height:44px">‹ Tools</button>` : `<b style="font-size:22px">${tab === 'tools' ? 'Tools' : 'Jump to'}</b>`}<button id="ttX" aria-label="Close" style="width:44px;height:44px;border-radius:22px;border:0;background:#ffffff1a;color:#cfd8df;font-size:20px">✕</button></div>
    ${sub ? '<div style="font-size:22px;font-weight:800;margin:0 6px 8px">Spawn zombies</div>' : `<div style="display:flex;gap:4px;padding:3px;margin:0 2px 10px;background:#ffffff12;border-radius:11px">${seg('jump', 'Jump to')}${seg('tools', 'Tools')}</div>`}
    <div style="font-size:12px;color:#9fb0bd;margin:0 6px 6px;text-transform:uppercase;letter-spacing:.06em">Test town · Level ${(S.testTown || {}).lvl || S.lvl}${S.lvl && (S.testTown || {}).lvl !== S.lvl ? ' · now ' + S.lvl : ''}</div>
    <div style="background:#ffffff10;border-radius:14px;overflow:hidden">${list}</div></div>`;
  document.body.appendChild(o); o.onclick = (e) => { if (e.target === o) ttSheetClose(); }; $('ttX').onclick = ttSheetClose; if ($('ttBack')) $('ttBack').onclick = () => ttSheet('tools');
  o.querySelectorAll('[data-tttab]').forEach((b) => { b.onclick = () => ttSheet(b.dataset.tttab); });
  o.querySelectorAll('[data-ttj]').forEach((b) => { b.onclick = () => ttJump(b.dataset.ttj); });
  o.querySelectorAll('[data-ttt]').forEach((b) => { b.onclick = () => ttTool(b.dataset.ttt); });
  o.querySelectorAll('[data-ttsub]').forEach((b) => { b.onclick = () => ttSheet('tools', b.dataset.ttsub); });
  o.querySelectorAll('[data-ttz]').forEach((b) => { b.onclick = () => ttTool('spawn', b.dataset.ttz); });
}
function ttJumpBtn() {   /* every half second: the button shows in a test town, while playing, with no menu or sheet open */
  let b = $('ttJump'); const show = testTown() && !rwTown() && /[?&]play=1/.test(location.search) && !menuOpenNow() && !$('ttSheet') && !(S.sh) && !($('eventModal') && $('eventModal').innerHTML);   /* 3D.426: not over a card */
  if (!b) { if (!show) return; b = document.createElement('button'); b.id = 'ttJump'; b.textContent = '🧪 Test'; b.setAttribute('aria-label', 'Test town: jump to a moment');
    b.style.cssText = 'position:fixed;z-index:30;left:10px;top:calc(env(safe-area-inset-top) + 262px);min-width:64px;height:44px;padding:0 12px;border-radius:22px;border:1px solid #ffffff40;background:#5a3fa3e6;color:#fff;font:700 14px Manrope,Nunito,sans-serif;box-shadow:0 4px 14px #0006';
    b.onclick = () => ttSheet(); document.body.appendChild(b); }
  b.style.display = show ? '' : 'none';
}
setInterval(() => { try { ttJumpBtn(); } catch (e) { /* the game is still starting */ } }, 500);
