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
  ttIndex().then((idx) => { const x = slotInfo(TT_SLOT), keep = x && !x.broken && !x.test;
    list.innerHTML = (msg ? `<div class="card sm" id="ttMsg" style="color:#b0402a">${esc(msg)}</div>` : '') + `<div class="card sm" id="ttNote" style="color:#2a2a5a;background:#f3f6f9">Towns played ahead by the bot. One loads into <b>slot 3</b>${keep ? `, in place of ${esc(x.name)} (Day ${x.day}), which is kept as the slot's backup` : ''}. Slot 1 is never touched.</div>`
      + idx.towns.map((t) => `<div class="slot" data-tt="${t.lvl}"><span class="snum">${t.lvl}</span><span class="sinfo"><b>Level ${t.lvl}</b><small>Day ${t.day} · 👥 ${t.pop} · 🏠 ${t.bld}</small><small class="sago">${ttArm === t.lvl ? 'Tap again to replace slot 3' : 'Made with ' + esc(idx.build || '?')}</small></span></div>`).join('');
    list.querySelectorAll('[data-tt]').forEach((el) => { el.onclick = () => ttLoad(+el.dataset.tt, keep, idx); });
  }).catch((e) => { list.innerHTML = `<div class="card sm" id="ttMsg">The test towns could not be loaded (${esc(String(e && e.message || e))}).</div>`; });
}
async function ttLoad(lvl, keep, idx) {
  if (keep && ttArm !== lvl) { ttArm = lvl; showTestTowns(); return; }
  const t = idx.towns.find((q) => q.lvl === lvl); let o;
  try { const r = await fetch(TT_DIR + t.file, { cache: 'no-cache' }); if (!r.ok) throw new Error('HTTP ' + r.status); o = await r.json(); } catch (e) { showTestTowns('Could not load the level ' + lvl + ' town (' + (e && e.message || e) + ').'); return; }
  const sv = o.zhBackup ? o.save : o; if (!sv || !sv.S) { showTestTowns('The level ' + lvl + ' town file is damaged.'); return; }
  sv.S.testTown = { lvl, build: idx.build || '' }; sv.S.townName = 'Test · Level ' + lvl;
  const w = importBackup(TT_SLOT, JSON.stringify(o.zhBackup ? { ...o, save: sv } : sv)); ttArm = null; if (!w.ok) { showTestTowns(w.why); return; }
  playSlot(TT_SLOT);
}
/* 3D.423 W274 step 2: jump buttons in a test town. A small "Test" button (only in a test town, hidden while a menu is open) opens a sheet of
   moments to jump to; each sets the moment up with the game's own code and says what to watch for. Nothing here exists outside test towns. */
const ttStrong = () => Object.keys(EXP_DEFS).filter((k) => EXP_DEFS[k].stronghold && !expLocked(k))[0] || Object.keys(EXP_DEFS).find((k) => EXP_DEFS[k].stronghold);
const ttInTown = (q) => q.hp > 0 && !['down', 'hospital', 'away', 'errand'].includes(q.mode);
const TT_JUMPS = [
  { k: 'boss', ic: '💀', t: 'Boss night', s: 'The horde comes in about a minute', go() { S.nextBoss = S.day; S.bossWaits = 0; S.bossOn = null; if (S.hour < 18 || S.hour >= 21) S.hour = 18; return 'Boss night: the horde comes at 21:00, in about a minute. The boss walks in behind it.'; } },
  { k: 'down', ic: '🚑', t: 'Everyone down', s: "Greenwater's truck comes for them", go() { S.help = { ...(S.help || {}), auto: 0, coming: 0 }; let n = 0; for (const q of S.sv) if (ttInTown(q) && Wd.inTown(Math.floor(q.w.x), Math.floor(q.w.y))) { q.hp = 0; n++; } if (n && S.sv.some((q) => q.hp > 0)) S.help = { ...S.help, coming: tick + 300, auto: S.day + AUTO_HELP_DAYS, self: true };   /* someone is away on a trip, so the game's own 'nobody left standing' never fires: call the truck the same way */ return n ? `Everyone in town is down (${n}). Greenwater's truck should come off the highway in a few seconds.` : 'Nobody is in town to knock down.'; } },
  { k: 'roam', ic: '🧟', t: 'Daytime roamers', s: 'A group wanders outside the walls', go() { if (S.hour < 7 || S.hour >= 18) S.hour = 10; const n = roamGroup(4); return n ? `${n} zombies are roaming outside the walls. A banner says which side.` : 'No room for a roaming group right now (too many zombies about).'; } },
  { k: 'raid', ic: '🏴', t: 'Raiders', s: 'Toll Kings at the gate', go() { spawnRaid('toll'); return 'Raiders are coming in off the highway.'; } },
  { k: 'guest', ic: '👋', t: 'Newcomer', s: 'Someone walks up and waves', go() { if (guest) return 'Someone is already at the gate.'; if (zInTown()) return 'Not while zombies are in town: newcomers wait for a clear street.'; if (popNow() >= popCap()) return `The town is full (${popNow()} of ${popCap()}): nobody new can come until there is a bed.`; S.food = Math.max(S.food || 0, 5); S.water = Math.max(S.water || 0, 5); visitorArrival(true); return guest ? `${guest.name} is walking up the highway. Their card shows when they reach the town.` : 'Nobody came this time.'; } },
  { k: 'strong', ic: '⚔', t: 'Stronghold ready', s: 'A lead on the map, ready to plan', go() { const d = ttStrong(); if (!d) return 'No stronghold this town can reach.'; leadsTidy(); S.leads = (S.leads || []).filter((l) => l.dest !== d); S.leads.push({ id: 'tt' + Date.now(), dest: d, risk: 'high', text: 'Test town: a way in.', untilH: nowH() + 48 }); setTimeout(() => showExplore(), 50); return `${EXP_DEFS[d].name} is on the map as a lead: tap it, then Plan a trip.`; } },
];
const ttGuest = () => guest;   /* for the check */
function ttJump(k) { const j = TT_JUMPS.find((q) => q.k === k); if (!j || !testTown()) return ''; ttSheetClose(); const m = j.go(); say(m, true); ui(); return m; }
function ttSheetClose() { const o = $('ttSheet'); if (o) o.remove(); }
function ttSheet() {
  ttSheetClose(); const o = document.createElement('div'); o.id = 'ttSheet';
  o.style.cssText = 'position:fixed;inset:0;z-index:60;background:#0006;display:flex;align-items:flex-end;justify-content:center';
  o.innerHTML = `<div style="width:min(100%,460px);background:#1b2430ee;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid #ffffff30;border-radius:22px 22px 0 0;padding:14px 14px calc(18px + env(safe-area-inset-bottom));color:#eef4f8;font:600 15px Manrope,Nunito,sans-serif">
    <div style="display:flex;align-items:center;justify-content:space-between;margin:2px 4px 10px"><b style="font-size:22px">Jump to</b><button id="ttX" aria-label="Close" style="width:44px;height:44px;border-radius:22px;border:0;background:#ffffff1a;color:#cfd8df;font-size:20px">✕</button></div>
    <div style="font-size:12px;color:#9fb0bd;margin:0 6px 6px;text-transform:uppercase;letter-spacing:.06em">Test town · Level ${(S.testTown || {}).lvl || S.lvl}</div>
    <div style="background:#ffffff10;border-radius:14px;overflow:hidden">${TT_JUMPS.map((j, i) => `<button data-ttj="${j.k}" style="display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:8px 12px;border:0;${i ? 'border-top:1px solid #ffffff14;' : ''}background:none;color:inherit;font:inherit;text-align:left"><span style="width:34px;height:34px;border-radius:9px;background:#8a6fd0;display:grid;place-items:center;font-size:18px">${j.ic}</span><span style="flex:1"><span style="display:block">${j.t}</span><small style="color:#9fb0bd;font-weight:600">${j.s}</small></span><span style="color:#6f8090">›</span></button>`).join('')}</div></div>`;
  document.body.appendChild(o); o.onclick = (e) => { if (e.target === o) ttSheetClose(); }; $('ttX').onclick = ttSheetClose;
  o.querySelectorAll('[data-ttj]').forEach((b) => { b.onclick = () => ttJump(b.dataset.ttj); });
}
function ttJumpBtn() {   /* every half second: the button shows in a test town, while playing, with no menu or sheet open */
  let b = $('ttJump'); const show = testTown() && /[?&]play=1/.test(location.search) && !menuOpenNow() && !$('ttSheet') && !(S.sh);
  if (!b) { if (!show) return; b = document.createElement('button'); b.id = 'ttJump'; b.textContent = '🧪 Test'; b.setAttribute('aria-label', 'Test town: jump to a moment');
    b.style.cssText = 'position:fixed;z-index:30;left:10px;top:calc(env(safe-area-inset-top) + 262px);min-width:64px;height:44px;padding:0 12px;border-radius:22px;border:1px solid #ffffff40;background:#5a3fa3e6;color:#fff;font:700 14px Manrope,Nunito,sans-serif;box-shadow:0 4px 14px #0006';
    b.onclick = ttSheet; document.body.appendChild(b); }
  b.style.display = show ? '' : 'none';
}
setInterval(() => { try { ttJumpBtn(); } catch (e) { /* the game is still starting */ } }, 500);
