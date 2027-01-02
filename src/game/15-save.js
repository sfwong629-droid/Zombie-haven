/* ---------------- save / load / migration ---------------- */
const SKIP = new Set(['ctAt', 'kd', 'fcAt', 'fcOwn', 'act', 'actAt', 'actN', 'gateW', 'gateT', 'gateGo', 'gateNo', 'gateSaid', 'shutG', 'shutN', 'opOn', 'opSeen', 'opHot', 'opNo', 'opGo', 'chP', 'cmd', 'fixW', 'fixWAt', 'skipZ', 'sentZ', 'noReach', 'noWork', 'fixB', 'order', 'moveTo', 'para', 'aidTo', 'aidBy', 'aidT', 'comboZ', 'comboQ', 'comboStep', 'reloadT', 'avoid', 'visits', 'stays', 'emo', 'chatWith', 'chatLines', 'chatStep', 'chatT', 'faceW', 'fire', 'helpAt', 'helpT', '_lastKills', 'lootId', '_lvT', '_ghost', '_ghostHold', 'post', 'target', 'facility', 'rescuer', 'rescuing', 'carrying', 'path', 'pathGoal', 'pathVer', 'lastFacility', 'moving', 'stuck', 'lastD', 'hideAt', 'fireAt', 'careAt', 'fixB', 'careTo', 'arrG', 'prog', 'nearT', 'talk', 'talkBy']);   /* 3D.58: fixB (a building) broke saves while someone was repairing */   /* V2.36: hideAt / fireAt are building links too: saving while someone hid in a staffed building failed silently */
/* Overnight bug hunt, 20 Dec: what a building holds was lost at every load: an upgrade under way and what had been carried to it (b.upg), its
   damage (b.hp: a reload repaired it), who lives in it (b.res) or owns it (b.owner, a House), a Garden Plot's herbs, "Nobody works here"
   (noStaff, manual), and its tray of goods (bonus). bKeep copies them both ways; a building lifted for a move (moving) is saved at its old place.
   Check: tests/run_tests.py bldsave. The old-save check (20 Dec) adds the day of fire safety after a repair (safeUntil) and the worker hours (wh);
   an upgrade's materials still on the way (inb) start again from zero, as nobody is carrying them after a load (checks: savekeep, oldring). */
const B_KEEP = ['brl', 'brlD', 'brlW', 'upg', 'hp', 'max', 'res', 'owner', 'herbs', 'noStaff', 'manual', 'bonus', 'bonusRes', 'trayCap', 'trayFull', 'safeUntil', 'wh', 'chk', 'chkBy', 'gOn', 'veh'];   /* veh: which vehicle stands in this Garage */
function oneTile(b) {   /* 26 Dec: a Garage is one tile now. An older one (2 x 1) keeps the tile behind its door, so the way to it stays free */
  if (!b || b.type !== 'garage' || (b.w || 1) * (b.h || 1) !== 2) return b; const a = Wd.approachTile(b), [u, v] = [[0, -1], [-1, 0], [0, 1], [1, 0]][(b.rot | 0) & 3]; return { ...b, x: a.x + u, y: a.y + v, w: 1, h: 1 }; }
function bKeep(b) { const o = {}; for (const k of B_KEEP) if (b[k] != null && b[k] !== false) o[k] = k === 'upg' ? { ...JSON.parse(JSON.stringify(b.upg)), inb: {} } : Array.isArray(b[k]) ? b[k].slice() : b[k]; return o; }
/* owner, 22 Dec ("Yeah, go ahead... one and two"): zombies are saved. Until now S.z was emptied on every load, so a reload mid boss night kept
   3 of 46 zombies and the night was over; a day horde, raiders and Denny's walker vanished the same way. Each zombie is saved as its own plain
   fields; links to people, buildings, walls and other zombies (target, path, the building it bashes...) are left out and found again after the
   load. A Digger under the ground (S.dig, out of S.z) comes back on top, where it went under. */
const Z_DROP = new Set(['target', 'path', 'pathGoal', 'pathVer', 'prog', 'stuck', 'lastD', 'moving', 'bldT', 'wallT', 'faceB', 'dest', 'reroute', 'nearT', 'dig', 'goal', 'goalT', 'prey', 'preyT', 'brk', 'brkT', 'chF', 'chT', 'chG', 'chW', 'gtF', 'gtUp', 'gtRoll', 'ramT', 'bite', 'on']);   /* prey to chW: who or which gate it is after (10i-chase.js), picked again */
function zSave() {
  const refs = new Set([...S.sv, ...world.buildings, ...S.z, ...world.walls.values()]);
  const plain = (v, d) => { if (v === null || typeof v !== 'object') return typeof v !== 'function'; if (d > 3 || refs.has(v)) return false; if (Array.isArray(v)) return v.length <= 64 && v.every((x) => plain(x, d + 1)); if (Object.getPrototypeOf(v) !== Object.prototype) return false; for (const k in v) if (!plain(v[k], d + 1)) return false; return true; };
  const all = [...(S.z || []), ...(S.dig || []).map((e) => e && e.z)];
  return all.filter((z) => z && (z.hp > 0 || (z.type === 'rotbomb' && z.fuseT > 0 && !z.burst)) && !z.zoo && !z.escaped && z.w && Number.isFinite(z.w.x) && Number.isFinite(z.w.y) && zombieTypes[z.type]).slice(0, 800).map((z) => { const o = {}; for (const k in z) { if (Z_DROP.has(k)) continue; const v = z[k]; if (typeof v === 'function' || (v !== null && typeof v === 'object' && !plain(v, 0))) continue; o[k] = v; } return o; });
}
const Z_KEEP_MODE = new Set(['zleave', 'rflee', 'appear', 'zfuse']);
function zLoad(list) {   /* back into S.z: no links, standing still for a moment, then picking a target as any zombie does ('idle') */
  return list.filter((z) => z && zombieTypes[z.type] && z.w && Number.isFinite(z.w.x) && Number.isFinite(z.w.y) && (z.hp > 0 || (z.type === 'rotbomb' && z.fuseT > 0))).map((z) => ({ ...z, w: { x: z.w.x, y: z.w.y }, hp: Math.min(z.hp, z.max || z.hp), target: null, path: null, dest: null, goal: null, goalT: 0, wallT: null, bldT: null, faceB: null, moving: false, blocked: 0,
    mode: Z_KEEP_MODE.has(z.mode) && (z.mode !== 'zleave' || z.leaveTo) ? z.mode : 'idle', stateTicks: Z_KEEP_MODE.has(z.mode) ? z.stateTicks || 0 : 10 }));
}
function serialize() { qrSweep();   /* 20h-quarantine.js */
  S.mapOff = OFF;   /* 3D.101: this save uses the 40x42 map */
  S.tk = tick;
  delete S.raidKeep; delete S.bossKeep;   /* owner, 22 Dec ("one and two": save the zombies): every zombie, raider and the boss is saved in zs (below); raidKeep and bossKeep are only read from older saves */
  const sv = S.sv.concat(trkSaved()).map((s) => { const o = {}; for (const k in s) if (!SKIP.has(k)) o[k] = s[k]; if (s.mode === 'hospital' && s.careAt && world.buildings.includes(s.careAt)) o.careB = [s.careAt.x, s.careAt.y]; return o; });   /* 24 Dec bug hunt: careB: where a patient lies. Without it everyone came out as from the camp's tent (55% health) after a load */
  { const L = heldIn.concat(heldCards()); if (L.length) S.held = L; else delete S.held; }   /* 31 Dec: cards still waiting for the end of a fight */
  if (S.sh) shMemSave(S.sh);   /* 3D.302 a game saved with a squad inside keeps what they have done there */
  const zs = zSave(); const { requests, sv: _sv, z: _z, sh: _sh, dig: _dig, ...rest } = S; if (trkRide().length) rest.veh = { ...rest.veh, [GT.k]: trkWear() };   /* in the middle of a drive: home, with the damage so far */ if (rest.truck && rest.truck.medics) rest.truck = { ...rest.truck, medics: rest.truck.medics.map(({ carrying, target, path, pathGoal, pathVer, arrG, ...m }) => m) };   /* 3D.306: a medic is saved without its links to people (it finds its patient again by carryId) */ if (rest.frnd) rest.frnd = frSave(rest.frnd); if (rest.qsq) rest.qsq = frSave(rest.qsq); if (rest.lnf) rest.lnf = frSave(rest.lnf); if (_sh && !_sh.practice) { rest.shHome = _sh.units.filter((s) => !s.ally).map((s) => { const o = {}; for (const k in s) if (!SKIP.has(k) && k !== 'target' && k !== 'shHome') o[k] = s[k]; return o; }); rest.shLeft = { dest: _sh.dest, raid: _sh.raid || null, defend: _sh.defend || undefined, t: _sh.t }; try { const sn = shSnap(_sh); if (sn) rest.shSnap = sn; } catch (e) { console.warn('the fight could not be packed', e); } }   /* 3D.125: a practice squad is never saved into the town */   /* 3D.108 the people inside, and since 27 Dec the whole fight (shSnap, 19d): shHome is for when it can't be opened again */
  return JSON.stringify({ sid: SID, version: VERSION, S: rest, sv, zs, roads: [...world.roads], walls: [...world.walls.values()].map((w) => [w.x, w.y, w.type, Math.round(w.hp), w.broken ? 1 : 0]), edges: edgesSave(), traps: [...trapMap().values()].map((t) => [t.x, t.y, t.type, t.ch]), buildings: (moving && !world.buildings.includes(moving) ? [...world.buildings, moving] : world.buildings).map((b) => ({ type: b.type, x: b.x, y: b.y, rot: (b.rot | 0) & 3, w: b.w, h: b.h, q: b.q, a: b.a, unpaid: !!b.unpaid, fire: b.fire || 0, burnt: !!b.burnt, rushT: b.rushT || 0, rushes: b.rushes || 0, staffId: b.staff ? b.staff.id : null, ...bKeep(b) })), cam: { x: cam.x, y: cam.y, z: cam.z }, time: Date.now() });
}
function writeKey(key, data) { try { localStorage.setItem(key, data); return true; } catch (e) { return e || new Error('blocked'); } }
function readKey(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
/* V2.40: the title screen's background town is never saved over a slot. V2.42: failures are reported, storage-full drops this slot's day backup and retries,
   a save that could not be loaded (or was changed by another tab) is never overwritten. */
let savedAtMs = 0;
/* 3D.39 HUD layout B (owner pick): the side column is gone. Speed + find sit in one slim dock on the right; the 5th tab is "More",
   which holds the Guide and a Settings sheet (save, music, sound effects, event log, advisor tips, normal speed in fights, how to play, main menu). */
const HUD_B = typeof document !== 'undefined' && document.documentElement.classList.contains('glass');
/* 3D.343 (owner, 24 Nov, W249: "ok next"): More and Settings in the phone look: grouped lists, a small coloured square with a plain white sign on each row,
   switches on the right, chevrons on rows that open something. Same ids as the old lists, so the same wiring serves both looks. */
const PH_SG = { msg: '<path d="M4 5.500h16a1.500 1.500 0 0 1 1.500 1.500v8.500a1.500 1.500 0 0 1-1.500 1.500H10l-4.500 3.500V17H4a1.500 1.500 0 0 1-1.500-1.500V7A1.500 1.500 0 0 1 4 5.500z"/><path d="M7 10h10M7 13h6"/>', radio: '<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M7 9 17 4"/><circle cx="15" cy="14.500" r="2.500"/><path d="M6 13h4M6 16h4"/>', music: '<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>', tune: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>', sfx: '<path d="M4 10v4h3l5 4V6l-5 4z"/><path d="M16 9a4 4 0 0 1 0 6M18.500 6.500a7.500 7.500 0 0 1 0 11"/>', chat: '<path d="M5 6h14v10H10l-4 3v-3H5z"/>', tips: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V15h7v-1.100A6 6 0 0 0 12 3z"/>', stick: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.500"/>', slow: '<path d="M5 6l6 6-6 6zM13 6l6 6-6 6z"/>', drop: '<path d="M12 3.500c3 4 5.500 7 5.500 10a5.500 5.500 0 0 1-11 0c0-3 2.500-6 5.500-10z"/>', face: '<circle cx="12" cy="9" r="3.500"/><path d="M5 20a7 7 0 0 1 14 0"/>', phone: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 18h2"/>', ink: '<path d="M4 20l4-1 10-10-3-3L5 16z"/>', moon: '<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500z"/>', track: '<path d="M3 12h4l2-6 4 12 2-6h6"/>', save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>', log: '<path d="M7 3h10v18H7zM10 8h4M10 12h4M10 16h2"/>', help: '<circle cx="12" cy="12" r="8.500"/><path d="M9.700 9.500a2.400 2.400 0 1 1 3.400 2.200c-.800.400-1.100.900-1.100 1.800M12 16.800v.1"/>', home: '<path d="M4 11l8-7 8 7M6 10v10h12V10"/>', guide: '<path d="M5 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H5zM19 5h-4a2 2 0 0 0-2 2"/><path d="M19 5v12h-4a2 2 0 0 0-2 2"/>', jobs: '<rect x="3.500" y="7.500" width="17" height="12" rx="2.500"/><path d="M9 7.500V5.500a1.500 1.500 0 0 1 1.500-1.500h3A1.500 1.500 0 0 1 15 5.500v2"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>' };
const phSI = (k, col) => `<span class="phIc" style="background:${col}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PH_SG[k]}</svg></span>`;
/* 3D.389 (owner, 27 Nov: "Should 'more' open to a bunch more icons like how iPhone and other smart phone has it? Like a bunch of icons in the standard grid.
   You can just convert what you have now to it. We can add message icon for those chat with the faction."): More is a home screen of app icons, four to a row,
   a red badge where something waits; Messages lists every faction that has texted, newest first, and opens the whole thread. */
/* 3D.390 (owner, 27 Nov: "Detailed A is good but filled the icon more for the one like map, people radio etc. those have bigger image. Use just the three dots for more."):
   (owner, 27 Nov, 17:44: Explore 2, People 2, Town 2, a real claw hammer, Messages 2, Moth FM 1, Jobs 2, Guide 2, Event log 1, Settings 2 of
   runs/ui_samples/iconre_sheet.png: two line weights, the outline heavy and the details thin, small marks filled.)
   one set of app icons for the dock and More: a white line sign with a little detail on a coloured gradient tile (A's colours); each sign's viewBox is cut
   to its own drawing so every sign fills its tile the same; More is just three dots. appTile(k, px) gives the tile's inside. */
const APP_SG = {"explore": "<path d=\"M4 5.2l5.4-1.6 5.2 1.8 5.4-1.6v14.4l-5.4 1.6-5.2-1.8L4 19.6z\"/><g data-t><path d=\"M9.4 3.6V18M14.6 5.4v14.4\"/><path d=\"M5.6 17.2c2-1.4 2.4-3.6 4.6-4s3.4.8 5.2-1.2\" stroke-dasharray=\"1.1 1.4\"/><path d=\"M5.8 7.6l1.4 1.4M7.2 7.6L5.8 9\"/></g><path d=\"M16.8 6.6a2.3 2.3 0 0 1 2.3 2.3c0 1.8-2.3 3.8-2.3 3.8s-2.3-2-2.3-3.8a2.3 2.3 0 0 1 2.3-2.3z\" fill=\"#fff\" stroke=\"none\"/><circle cx=\"16.8\" cy=\"8.9\" r=\".85\" fill=\"var(--hole)\" stroke=\"none\"/>", "people": "<circle cx=\"8.6\" cy=\"8.4\" r=\"3.2\"/><circle cx=\"15.4\" cy=\"8.4\" r=\"3.2\"/><path d=\"M2.4 20.4c0-3.4 2.8-5.6 6.2-5.6 1.4 0 2.6.4 3.4 1\"/><path d=\"M21.6 20.4c0-3.4-2.8-5.6-6.2-5.6s-6.2 2.2-6.2 5.6\"/><g data-t><path d=\"M5.6 7.6c.9-1.8 3.8-2.4 6-.6\"/><path d=\"M12.4 7.4c.5-1.5 3.6-2.6 6 0\"/><path d=\"M14 15l1.4 1.6 1.4-1.6\"/></g><circle cx=\"14.3\" cy=\"8.8\" r=\"0.5\" fill=\"#fff\" stroke=\"none\"/><circle cx=\"16.5\" cy=\"8.8\" r=\"0.5\" fill=\"#fff\" stroke=\"none\"/>", "town": "<path d=\"M3.2 10.4L12 3.6l8.8 6.8\"/><path d=\"M5.2 9v11.4h13.6V9\"/><g data-t><rect x=\"7\" y=\"11.4\" width=\"3.2\" height=\"3.2\" rx=\".4\"/><rect x=\"13.8\" y=\"11.4\" width=\"3.2\" height=\"3.2\" rx=\".4\"/><path d=\"M8.6 11.4v3.2M15.4 11.4v3.2\"/><path d=\"M10.6 20.4v-4.6h2.8v4.6\"/><path d=\"M9.6 21.4h4.8\"/></g><circle cx=\"12\" cy=\"7.6\" r=\"1.1\" fill=\"#fff\" stroke=\"none\"/>", "more": "<circle cx=\"6\" cy=\"12\" r=\"1.9\" fill=\"#fff\" stroke=\"none\"/><circle cx=\"12\" cy=\"12\" r=\"1.9\" fill=\"#fff\" stroke=\"none\"/><circle cx=\"18\" cy=\"12\" r=\"1.9\" fill=\"#fff\" stroke=\"none\"/>", "build": "<g transform=\"rotate(40 12 12)\"><path d=\"M10 3.6l4.6.3.6.6h2.2v-.9h2.2c.5 0 .8.3.8.8v3.6c0 .5-.3.8-.8.8h-2.2v-1.2h-2.2l-.6.8h-4.4C8 7 5.4 6.6 3 7.6 4.6 5 7 3.6 10 3.6z\"/><path d=\"M11.4 8.4l.3 6.6c-.3 2-.7 3.6-.7 5.2a1.6 1.6 0 0 0 1.6 1.6h.2a1.6 1.6 0 0 0 1.6-1.6c0-1.6-.4-3.2-.7-5.2l.3-6.6\"/><g data-t><path d=\"M4 7.2l4-1.6\"/><path d=\"M18.4 3.6v5.2\"/><path d=\"M12.6 9.8v4.2\"/><path d=\"M11.6 16.8h2.2M11.3 18.6h2.8\"/></g></g>", "moMsg": "<path d=\"M12 3.6c5 0 9 3.3 9 7.4s-4 7.4-9 7.4c-1 0-2-.1-2.9-.4L4.6 20.2l1-3.8C4 15 3 13.1 3 11c0-4.1 4-7.4 9-7.4z\"/><circle cx=\"8.4\" cy=\"11\" r=\"1.1\" fill=\"#fff\" stroke=\"none\"/><circle cx=\"12\" cy=\"11\" r=\"1.1\" fill=\"#fff\" stroke=\"none\"/><circle cx=\"15.6\" cy=\"11\" r=\"1.1\" fill=\"#fff\" stroke=\"none\"/>", "moFm": "<rect x=\"2.6\" y=\"8\" width=\"18.8\" height=\"12.6\" rx=\"2.5\"/><path d=\"M7 8l9.8-4.8\"/><circle cx=\"17.3\" cy=\"3\" r=\"1\" fill=\"#fff\" stroke=\"none\"/><circle cx=\"8.4\" cy=\"14.3\" r=\"3.6\"/><g data-t><circle cx=\"8.4\" cy=\"14.3\" r=\"1.9\"/><rect x=\"13.6\" y=\"10.6\" width=\"5.4\" height=\"3.2\" rx=\".6\"/><path d=\"M14.6 10.6v.9M16.3 10.6v1.3M18 10.6v.9\"/><circle cx=\"14.6\" cy=\"17.2\" r=\"1.1\"/><circle cx=\"17.9\" cy=\"17.2\" r=\"1.1\"/><path d=\"M5 20.6v.9M19 20.6v.9\"/></g><circle cx=\"8.4\" cy=\"14.3\" r=\"0.6\" fill=\"#fff\" stroke=\"none\"/>", "moJobs": "<rect x=\"2.6\" y=\"7.6\" width=\"18.8\" height=\"12.6\" rx=\"2.2\"/><path d=\"M9.2 7.6V5.4a1.4 1.4 0 0 1 1.4-1.4h2.8a1.4 1.4 0 0 1 1.4 1.4v2.2\"/><path d=\"M2.6 11.6c3 1.6 6 2.4 9.4 2.4s6.4-.8 9.4-2.4\"/><rect x=\"5.8\" y=\"12.4\" width=\"2.4\" height=\"2.8\" rx=\".5\" fill=\"#fff\" stroke=\"none\"/><rect x=\"15.8\" y=\"12.4\" width=\"2.4\" height=\"2.8\" rx=\".5\" fill=\"#fff\" stroke=\"none\"/><g data-t><path d=\"M7 15.2v2.4M17 15.2v2.4\"/></g>", "moGuide": "<path d=\"M5.4 3h12.2a1 1 0 0 1 1 1v15.2H6.6a1.6 1.6 0 0 0 0 3.2h12\"/><path d=\"M5.4 3A1.6 1.6 0 0 0 3.8 4.6v16.2\"/><g data-t><path d=\"M8 7.2h7M8 9.6h7M8 12h4.6\"/></g><path d=\"M14.6 3v5.4l1.4-1.2 1.4 1.2V3z\" fill=\"#fff\" stroke=\"none\"/>", "moLog": "<rect x=\"4.4\" y=\"3.6\" width=\"15.2\" height=\"17.6\" rx=\"2.4\"/><rect x=\"8.8\" y=\"2.2\" width=\"6.4\" height=\"2.8\" rx=\"1\" fill=\"#fff\"/><g data-t><path d=\"M7.2 9.1l1 1 1.7-1.9M7.2 13.1l1 1 1.7-1.9\"/><rect x=\"7.2\" y=\"16\" width=\"2.6\" height=\"2.4\" rx=\".4\"/><path d=\"M11.6 9.6h5M11.6 13.6h5M11.6 17.2h3.4\"/></g>", "moSet": "<path d=\"M18.32 8.55L20.98 9.22A9.4 9.4 0 0 1 20.98 14.78L18.32 15.45A7.2 7.2 0 0 1 18.15 15.75L18.15 15.75L18.90 18.39A9.4 9.4 0 0 1 14.08 21.17L12.17 19.20A7.2 7.2 0 0 1 11.83 19.20L11.83 19.20L9.92 21.17A9.4 9.4 0 0 1 5.10 18.39L5.85 15.75A7.2 7.2 0 0 1 5.68 15.45L5.68 15.45L3.02 14.78A9.4 9.4 0 0 1 3.02 9.22L5.68 8.55A7.2 7.2 0 0 1 5.85 8.25L5.85 8.25L5.10 5.61A9.4 9.4 0 0 1 9.92 2.83L11.83 4.80A7.2 7.2 0 0 1 12.17 4.80L12.17 4.80L14.08 2.83A9.4 9.4 0 0 1 18.90 5.61L18.15 8.25A7.2 7.2 0 0 1 18.32 8.55z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>", "moWal": "<path d=\"M4.6 7.4h14.8a2 2 0 0 1 2 2v9.4a2 2 0 0 1-2 2H4.6a2 2 0 0 1-2-2V9.4a2 2 0 0 1 2-2z\"/><g data-t><path d=\"M4.4 7.4l1-2.6a1.2 1.2 0 0 1 1.4-.7l11.6 2.8\"/><path d=\"M6.6 4.2l.8-1.8a1.2 1.2 0 0 1 1.4-.6l9.8 3.2\"/></g><path d=\"M21.4 12.2h-4a1.8 1.8 0 0 0 0 3.6h4\"/><circle cx=\"17.6\" cy=\"14\" r=\".9\" fill=\"#fff\" stroke=\"none\"/>", "moFiles": "<path d=\"M2.8 6.4a1.8 1.8 0 0 1 1.8-1.8h4.6l2 2.4h8.2a1.8 1.8 0 0 1 1.8 1.8v9.8a1.8 1.8 0 0 1-1.8 1.8H4.6a1.8 1.8 0 0 1-1.8-1.8z\"/><g data-t><path d=\"M2.8 9.6h18.4\"/><path d=\"M7.4 13.2h6.2M7.4 15.8h4.2\"/></g>", "moMem": "<g data-t><path d=\"M5.8 2.4h14.4a1.8 1.8 0 0 1 1.8 1.8v11.4\"/></g><rect x=\"2.4\" y=\"5\" width=\"17.2\" height=\"14.6\" rx=\"2.4\"/><g data-t><path d=\"M2.6 16.8l5-5.2 3.8 3.8 2.4-2.4 6 6\"/></g><circle cx=\"14.8\" cy=\"9.4\" r=\"1.7\" fill=\"#fff\" stroke=\"none\"/>"};
const APP_VB = {"explore": "3.10 2.80 17.80 17.80", "people": "1.60 2.40 20.80 20.80", "town": "2.30 2.80 19.40 19.40", "more": "0 0 24 24", "build": "2.95 -1.02 22.87 22.87", "moMsg": "2.20 2.10 19.60 19.60", "moFm": "1.45 1.20 21.10 21.10", "moJobs": "1.80 1.90 20.40 20.40", "moGuide": "0.70 2.20 21.00 21.00", "moLog": "1.70 1.40 20.60 20.60", "moSet": "1.80 1.80 20.40 20.40", "moMem": "0.60 -0.40 23.00 23.00", "moWal": "1.40 0.80 21.20 21.20", "moFiles": "1.40 1.20 21.20 21.20"};
const APP_COL = {"explore": "#4a82c8", "people": "#c75f80", "town": "#cf9a3d", "more": "#8373bd", "build": "#cb7a42", "moMsg": "#4f9c5e", "moFm": "#cf9a3d", "moJobs": "#cb7a42", "moGuide": "#4a82c8", "moLog": "#8373bd", "moSet": "#777f87", "moMem": "#3fa39a", "moWal": "#3d4250", "moFiles": "#3f7fd0"};
function appShade(h, k) { const n = parseInt(h.slice(1), 16), f = (c) => Math.max(0, Math.min(255, Math.round(c * k))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join(''); }
function appTile(k, px) { const c = APP_COL[k]; return `<span class="apT" style="background:linear-gradient(180deg,${appShade(c, 1.12)},${appShade(c, .8)})"><svg viewBox="${APP_VB[k]}" width="${k === 'more' ? Math.round(px * 1.15) : px}" height="${k === 'more' ? Math.round(px * 1.15) : px}" fill="none" stroke="#fff" stroke-width="${(1.9 * parseFloat(APP_VB[k].split(' ')[2]) / 24).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" style="--hole:${appShade(c, .96)}" aria-hidden="true">${APP_SG[k].replace(/<g data-t>/g, `<g stroke-width="${(1.0 * parseFloat(APP_VB[k].split(' ')[2]) / 24).toFixed(2)}">`)}</svg></span>`; }
const MO_APPS = [['moMsg', 'msg', '#5fae6e', '#3f8a4f', 'Messages'], ['moFm', 'radio', '#e0a64a', '#b87a24', 'Moth FM'], ['moJobs', 'jobs', '#e3955a', '#b8642c', 'Jobs'], ['moGuide', 'guide', '#5d9be0', '#3369b0', 'Guide'],
  ['moMem', 'mem', '', '', 'Memories'], ['moWal', 'wal', '', '', 'Wallet'], ['moFiles', 'files', '', '', 'Files'], ['moLog', 'log', '#9a8ad0', '#6b5aa6', 'Event log'], ['moSet', 'gear', '#8f979f', '#5e666e', 'Settings']];
function showMorePhone() {
  endBuildMode(true); closeP(); const e = slotBs().filter((b) => !b.staff).length;
  const app = ([id, ic, c1, c2, t]) => { const n = id === 'moJobs' ? e : id === 'moFiles' ? fileNew() : id === 'moMsg' ? facUnread() : 0;
    return `<button class="moApp" id="${id}"><span class="moTile">${appTile(id, 40)}${n ? `<i class="moBdg${id === 'moMsg' ? '' : ' am'}">${n}</i>` : ''}</span><span class="moLbl">${id === 'moFm' ? fmName() : t}</span></button>`; };
  $('ib').innerHTML = `<div class="moGrid">${MO_APPS.map(app).join('')}</div>`;
  $('moGuide').onclick = () => { showGuide(); panelBack = showMore; $('pBack').style.display = 'block'; }; $('moFm').onclick = () => showFM(null, showMore); $('moSet').onclick = () => showSettings(showMore); $('moJobs').onclick = () => showJobs(showMore);
  $('moLog').onclick = () => { showLog(); panelBack = showMore; $('pBack').style.display = 'block'; }; $('moMsg').onclick = () => showMessages(showMore); $('moMem').onclick = () => showMemories(showMore); $('moWal').onclick = () => showWallet(showMore); $('moFiles').onclick = () => showFiles(showMore);
  showPanel('More');
}
/* Story build list, the factions, change 1 (W291; owner, 5 Dec: "Yes it's right"): each faction's standing in words (friend, neutral, enemy),
   "Friends: N of 5" on top of Messages, and a page per faction that says what it gives or costs you today. Only what the game really does is listed;
   the new effects (the Foundry's prices, the Kings' roads, a dead leader, the Kings as friends) are added to FAC_FX as each is built. */
const FAC5 = ['green', 'foundry', 'toll', 'quar', 'helix'], FAC_EN = { green: -25, foundry: -25, toll: -25, quar: -50, helix: -20 };
function facStand(k) { const F = (S.fac || {})[k]; if (!F || !F.met) return ''; if (F.goneUntil > S.day) return 'beaten'; if (F.ally || F.att >= 50) return 'friend'; if (F.war || F.hunt || F.refuse || F.att <= (FAC_EN[k] != null ? FAC_EN[k] : -25)) return 'enemy'; return 'neutral'; }
const FAC_ST = { friend: 'Friend', neutral: 'Neutral', enemy: 'Enemy', beaten: 'Beaten', '': 'Not met' };
/* 25 Dec (Sik Fai: "there are a lot of words and reading"; on the picture: "Yes, build it"): each line is a sign and a few words, and every line is what the game does (each was checked against
   14-missions-events.js). What is true now stands first and open; the other two standings open on a tap. A row's third part, when it has one, says when the row counts. f friend, n neutral, e enemy,
   up and down: what they like and hate. Check: tools/qa/faction_page_check.js */
const FC_TOLL = [['🛡️', 'Toll paid: no raids for 4 days'], ['⚔️', 'Toll refused: they attack'], ['👑', 'Refused twice: their leader comes']], FC_SICK = ['🔥', 'Infection 60%: no trips. 80%: fire'], fcTins = () => S.tins != null, fcWar = () => !!fac('foundry').war, fcAlly = (k) => !!fac(k).ally;
const FC_DROP = ['📦', () => (fcAlly('quar') ? 'Few sick: double supplies every 4 days' : 'Few sick: supplies every 5 days')], FC_ORDER = ['🪵', 'Gear for wood and stone'];
/* Helix wants one person: here, carried off, or gone */
const fcHxWho = () => helixWho() || (fac('helix').immune && [...((S.trip || {}).members || []), ...((S.sh && !S.sh.practice && S.sh.units) || []), ...trkRide()].find((q) => q.immune)) || null;   /* also while they are away with a squad */
const fcHx = (t) => [['⚔️', () => `They hunt ${fcHxWho().name.split(' ')[0]} every 5 days`, () => !t && !!fcHxWho()], ['🩸', 'Blood for research and medicine', () => !!fcHxWho()], ['🧬', () => `They have ${fac('helix').taken.name.split(' ')[0]}: raid their lab`, () => !!fac('helix').taken], ['🧬', 'They want nobody here now', () => !fcHxWho() && !fac('helix').taken]];
const FAC_FX = {
  green: { f: [['🥒', 'Pickles for 3 scrap, 2 a day', fcTins], ['🤝', 'Allies: a Banner, food and water']], n: [['💧', 'Trade: 6 food for 10 water'], ['🥒', 'Pickles, once they like you more', () => fcTins() && !pickleOk()], ['🥒', 'Pickles for 3 scrap, 2 a day', pickleOk]], e: [['💧', 'Trade: 6 food for 10 water'], ['🥒', 'No pickles', fcTins], ['⚔️', 'Raid them and they hit back']], up: 'trade, share food, send medicine', down: 'raids, being sent away' },
  foundry: { f: [['🛡️', 'Gear for 10 scrap, every 3 days'], [...FC_ORDER, () => !fcAlly('foundry')], ['🤝', 'Allies: a Banner, free gear']], n: [['🛡️', 'Gear for 16 scrap, every 3 days'], FC_ORDER], e: [['🛡️', 'Gear for 28 scrap', () => !fcWar()], [...FC_ORDER, () => !fcWar() && !(fac('foundry').att <= -40)], ['🔧', 'Sabotage every 3 days', () => !fcWar()], ['⚔️', () => (fcWar() ? 'War: no sales, raids every 4 days' : 'If it gets worse: war, raids')], ['🔨', 'Raids can take a building']], up: 'buy gear, fill orders', down: 'high prices, raids' },
  toll: { f: [['⚙️', 'They still want the toll'], ...FC_TOLL], n: FC_TOLL, e: FC_TOLL, up: 'the toll, paid', down: 'the toll, refused' },
  quar: { f: [['🪖', 'Bad night: they come to help', () => qrOn()], FC_DROP, ['🔍', 'Inspections', () => !fcAlly('quar')], ['🤝', 'Allies: a Banner, a soldier'], ['📦', 'Allies: double supplies', () => !fcAlly('quar')], FC_SICK], n: [['🪖', 'Bad night: they come to help', () => qrOn()], ['🔫', 'Then they want your guns', () => qrOn()], ['📦', 'Few sick: supplies every 5 days'], ['🔍', 'Inspections'], FC_SICK], e: [['⚔️', 'Raids for your guns', () => (S.lvl || 1) >= QR.lvl], ['⚔️', 'Raids', () => (S.lvl || 1) < QR.lvl], ['🪖', 'No help on a bad night'], ['🤝', 'Hand in your guns: peace', () => askOpen('quar5')], FC_SICK], up: 'few sick, handing in guns', down: 'many sick, keeping guns' },
  helix: { f: [['🤝', 'Allies: a Banner and a vaccine'], ['💊', () => (S.vaccine ? 'Vaccine: half as many wounds' : 'Allies: half as many wounds')], ['🎁', 'Allies: gear and medicine']], n: fcHx(1), e: fcHx(0), up: 'blood samples', down: 'being sent away, raids' }
};
function showFaction(k, back) { const FX = FACTIONS[k] || {}, V = RADIO_V[k] || {}, st = facStand(k), X = FAC_FX[k]; if (!X) return; endBuildMode(true); closeP();
  const row = ([i, t]) => `<div class="fcR"><span>${i}</span><em>${esc(typeof t === 'function' ? t() : t)}</em></div>`, box = ([key, title, L]) => { const now = st === key; return `<div class="fcB ${key}${now ? ' now' : ' fold'}"><div class="fcTt"${now ? '' : ' role="button"'}><u></u><b>${title}</b> ${now ? '<i>NOW</i>' : `<s>${phG('ch', 14)}</s>`}</div><div class="fcL"${now ? '' : ' hidden'}>${L.filter((r) => !r[2] || r[2]()).map(row).join('')}</div></div>`; };
  const B = [['friend', 'As your friend', X.f], ['neutral', st === 'neutral' ? facWord(k) : 'Neutral', X.n], ['enemy', 'As your enemy', X.e]].sort((a, b) => (b[0] === st) - (a[0] === st)); if (st === 'beaten') B.unshift(['beaten', 'Beaten', [['⏰', `Back on day ${fac(k).goneUntil}`]]]);
  $('ib').innerHTML = `<div class="fcPg"><div class="fcH"><span class="txAv" style="--txc:${V.col || '#888'}">${FX.icon || ''}</span><div><b>${esc(V.who || FX.name || k)}</b></div><em class="fcSt ${st}">${facWord(k)}</em></div>${k === 'foundry' && fac(k).took ? `<div class="fcB mv">${row(['🔨', `They have your ${fdNm(fac(k).took)}`])}</div>` : ''}${k === 'quar' && qrPage().length ? `<div class="fcB mv">${qrPage().map(row).join('')}</div>` : ''}${B.map(box).join('')}<div class="fcB mv">${row(['🙂', 'They like: ' + X.up])}${row(['😠', 'They hate: ' + X.down])}</div></div>`;
  $('ib').querySelectorAll('.fcTt[role]').forEach((e) => { e.onclick = () => { e.nextElementSibling.hidden = e.parentNode.classList.toggle('fold'); }; });
  showPanel(FX.name || 'Faction', back || (() => showMessages())); $('pBack').dataset.t = 'Messages'; }
function facStrip() {   /* 28 Dec (owner: "will helix ever be the players friend if the player is trying to expose the true story?"): this row is who stands with the town on the Loudest Night, so the fifth is the small camps, not Helix */
  const L5 = FAC5.filter((k) => k !== 'helix'), cp = lnCamps(), met = L5.filter((k) => facStand(k)); if (!met.length) return ''; const n = L5.filter((k) => facStand(k) === 'friend').length + (cp ? 1 : 0);
  return `<div class="phCard fcF"><div class="fcT">Friends<i>${n} of ${L5.length + 1}</i></div><div class="fcD">${L5.map((k) => { const st = facStand(k), FX = FACTIONS[k], V = RADIO_V[k] || {}; return `<span class="fcDot ${st || 'no'}" ${st ? `role="button" data-fc="${k}"` : ''}><u class="txAv" style="--txc:${st ? V.col || '#888' : '#555'}">${st ? FX.icon : '?'}</u>${st ? ({ green: 'Greenwater', foundry: 'Foundry', toll: 'Kings', quar: 'Army', helix: 'Helix' })[k] : '???'}</span>`; }).join('')}<span class="fcDot ${cp ? 'friend' : 'no'}"><u class="txAv" style="--txc:${cp ? '#5a8fd0' : '#555'}">${cp ? '📺' : '?'}</u>${cp ? 'Camps' : '???'}</span></div></div>`; }
/* 3D.483 bug B50: the Haven's row showed raw code for an app-installed card ("app: town|Marcus|how the Haven is doing.") and for the dawn photo.
   Every kind of message now has its own short preview */
function hvPrev(hm) {
  const w = hm.w, t = String(hm.t || '');
  if (w === 'me') return 'You: ' + esc(t); if (w === 'sys' || w === 'note') return esc(t); if (w === 'snip') return 'Picture'; if (w === 'call') return 'Video call'; if (w === 'fm') return 'Dusk Radio: ' + esc(t);
  if (w === 'paper' || w === 'phone' || w === 'photo') return 'Photo'; if (w === 'pic') return esc(t.split('|')[0]) + ': Photo';
  if (w === 'app') { const [ak, by] = t.split('|'), A = (typeof APP_IN !== 'undefined' && APP_IN[ak]) || [ak]; return esc(by || 'The Haven') + ': ' + esc(A[0]) + ' installed'; }
  if (t.includes('|')) return esc(w) + ': ' + esc(t.split('|').pop());
  return esc(w) + ': ' + esc(t); }
function showMessages(back) {
  endBuildMode(true); closeP(); const ch = `<i class="phChv">${phG('ch', 14)}</i>`;
  const th = Object.keys(S.fac || {}).filter((k) => FACTIONS[k] && (S.fac[k].msgs || []).length).map((k) => ({ k, m: S.fac[k].msgs.filter((x) => x.w === 'them' || x.w === 'me').pop() || S.fac[k].msgs[S.fac[k].msgs.length - 1] }))   /* W330: the row shows what was said, not the small line under it */.sort((a, b) => (b.m.n || 0) - (a.m.n || 0) || (b.m.d - a.m.d) || (b.m.h - a.m.h));
  const when = (r) => r.d === S.day ? String(r.h).padStart(2, '0') + ':00' : r.d === S.day - 1 ? 'Yesterday' : 'Day ' + r.d;
  const rows = th.map(({ k, m }) => { const V = RADIO_V[k] || {}, FX = FACTIONS[k]; return `<div class="phR msRow" role="button" data-k="${k}"><span class="txAv" style="--txc:${V.col || '#888'}">${FX.icon}</span><span class="tx"><b>${S.fac[k].un ? '<i class="msUn"></i>' : ''}${esc(FX.name)}</b><span class="msSub"><small>${m.w === 'me' ? 'You: ' : ''}${esc(m.t)}</small>${facStand(k) ? `<em class="fcSt ${facStand(k)}">${facWord(k)}</em>` : ''}</span></span>${facStand(k) ? '' : `<span class="v">${when(m)}</span>`}${ch}</div>`; }).join('');   /* the standing sits on the second line, so a long name ("Quarantine Command") is never cut short */
  const hm = S.hv && S.hv.msgs && S.hv.msgs.length ? S.hv.msgs[S.hv.msgs.length - 1] : null;   /* 3D.405: The Haven group chat on top */
  const hrow = hm ? `<div class="phR msRow" role="button" data-k="haven"><span class="txAv hvGrpAv">${hvFace('Ben', 22)}${hvFace('Lena', 22)}</span><span class="tx"><b>The Haven</b><small>${hvPrev(hm)}</small></span><span class="v">${when(hm)}</span>${ch}</div>` : '';
  $('ib').innerHTML = `<div class="phSet msSheet">${facStrip()}${rows || hrow ? `<div class="phCard">${hrow}${rows}</div>` : '<div class="phCard"><div class="phR msEmpty">No messages yet. Factions text you when they visit.</div></div>'}</div>`;
  $('ib').querySelectorAll('[data-fc]').forEach((r) => { r.onclick = () => showFaction(r.dataset.fc, () => showMessages(back)); });
  $('ib').querySelectorAll('.msRow').forEach((r) => { r.onclick = () => (r.dataset.k === 'haven' ? showHaven(() => showMessages(back)) : showThread(r.dataset.k, back)); });
  showPanel('Messages', back || null); if (back) $('pBack').dataset.t = 'More';
}
function showThread(k, back) {
  endBuildMode(true); closeP(); fac(k).un = 0; const V = RADIO_V[k] || {}, FX = FACTIONS[k] || {};
  $('ib').innerHTML = `<div class="msThread"><div class="txHd"${FAC_FX[k] ? ' role="button" id="txHdGo"' : ''}><span class="txAv" style="--txc:${V.col || '#888'}">${FX.icon || ''}</span><div class="txWho"><b>${esc(FX.name || k)}</b><small>${esc(V.who || '')}${FAC_FX[k] ? '' : `<span class="txMood">${txMood(k)}</span>`}</small></div>${FAC_FX[k] ? `<em class="fcSt ${facStand(k)}">${facWord(k)} ›</em>` : ''}</div><div class="txList">${txRows(fac(k).msgs || [])}</div>${((h) => (h ? `<div class="txRep">${h}</div>` : ''))(askBtns(k))}</div>`; askWire($('ib'));
  { const g = $('txHdGo'); if (g) g.onclick = () => showFaction(k, () => showThread(k, back)); }
  showPanel('Messages', () => showMessages(back)); $('pBack').dataset.t = 'Messages'; const L = $('ib').querySelector('.txList'); if (L) L.scrollTop = L.scrollHeight; $('ib').scrollTop = $('ib').scrollHeight;   /* the newest words, and an offer that is still open, are at the end */
}
/* 3D.420: More → Files (W282, story job 19; owner, 5 Dec: Claude's picks, D's folders with E's pages; the Timeline and "What you decided" left out: "It seem to
   break the immersion"). The twelve file threads' 72 papers (25-STORY-FILES.md) come from assets/story/papers.json, made by tools/story/papers_json.py.
   S.files.p['dawsons.0'] = { d: day found, n: 1 while unread }. Nothing gives papers yet: the story's finds (the scanner, trips) call fileAdd(). */
let FILES_D = null, FILES_P = null;
function filesData() { if (FILES_D) return Promise.resolve(FILES_D); if (!FILES_P) FILES_P = fetch('assets/story/papers.json?v=' + BUILD_TAG).then((r) => r.json()).then((d) => (FILES_D = d)).catch(() => { FILES_P = null; return []; }); return FILES_P; }
/* Review of 13 Dec (U92): a paper is in Files as soon as its photo reaches The Haven (u: 1, not scanned yet); Scan still reads it and clears u.
   A town saved before this files the papers still waiting (F.w) on load, the first time Files is touched. */
function fileStore() { if (!S.files) S.files = { p: {} }; const F = S.files; if (!F.p) F.p = {}; if (!F.wf) { F.wf = 1; (F.w || []).forEach((x) => { if (!F.p[x.id]) F.p[x.id] = { d: x.d || S.day, n: 1, u: 1 }; }); } return F; }
const paperH = (p) => p.h.replace(/<span class="fpNote" data-f="(\w+)">.*?<\/span>/g, (m, k) => (slFac(k) ? m : ''));   /* 27 Dec: what June or Okafor says about a paper, only while they are on good terms with the town */
function fileAdd(k, i, u) { const F = fileStore(), id = k + '.' + i; if (F.p[id]) return false; F.p[id] = u ? { d: S.day, n: 1, u: 1 } : { d: S.day, n: 1 }; return true; }
const paperScanned = (id) => { const f = fileStore().p[id]; return !!(f && !f.u); };
function fileNew(k) { const P = (S.files && S.files.p) || {}; return Object.keys(P).filter((id) => P[id].n && (!k || id.split('.')[0] === k)).length; }
function filesBox(html, title, back, bt) { $('ib').innerHTML = `<div class="phSet flSheet">${html}</div>`; showPanel(title, back || null); if (back) $('pBack').dataset.t = bt || 'More'; if (title.length > 9) $('infoPanel').classList.add('flLong'); }
function showFiles(back) {
  endBuildMode(true); closeP(); const ch = `<i class="phChv">${phG('ch', 14)}</i>`;
  filesBox('<div class="phCard"><div class="phR msEmpty">Opening…</div></div>', 'Files', back);
  filesData().then((D) => { if (!$('infoPanel').classList.contains('show')) return;
    const P = fileStore().p, have = (k) => D.find((t) => t.k === k).p.map((_, i) => !!P[k + '.' + i]).filter(Boolean).length;
    const got = D.filter((t) => have(t.k)), all = Object.keys(P).length, tot = D.reduce((a, t) => a + t.p.length, 0);
    const fold = (c) => `<svg class="flFold" viewBox="0 0 48 40" width="34" height="28"><path d="M3 7a4 4 0 0 1 4-4h11l4 5h19a4 4 0 0 1 4 4v21a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="${c}"/><path d="M3 13h42v20a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z" fill="${c}" opacity=".78"/></svg>`;
    const rows = got.map((t) => { const h = have(t.k), nw = fileNew(t.k); return `<div class="phR flRow" role="button" data-k="${t.k}">${fold('#4f8ff7')}<span class="tx"><b>${esc(t.n)}</b><small>${h} of ${t.p.length} found</small><i class="flBar"><i style="width:${Math.round(100 * h / t.p.length)}%"></i></i></span>${nw ? `<i class="flNew">${nw}</i>` : ''}${ch}</div>`; }).join('');
    const rest = D.length - got.length;
    const more = [['Drives', 'drv', 'Videos on drives you plugged in'], ['Phones', 'phn', 'Phones found on the dead'], ['Photos', 'pho', 'Photos the four send you']];
    filesBox(`<div class="phSec">Papers · ${all} of ${tot}</div><div class="phCard">${wpRow()}${rows}${rest ? `<div class="phR flRow flOff">${fold('#3a3d46')}<span class="tx"><b>${got.length ? rest + ' more folders' : 'No papers yet'}</b><small>${got.length ? 'not found yet' : 'Papers you find on trips are kept here'}</small></span></div>` : ''}</div>
      <div class="phSec">More</div><div class="phCard">${more.map(([n, k, s]) => `<div class="phR flRow" role="button" data-m="${n}">${fold({ drv: '#6b7180', phn: '#c9533f', pho: '#e09a32' }[k])}<span class="tx"><b>${n}</b><small>${k === 'phn' && phonesN() ? 'Who it was · ' + phonesN() + ' of ' + PHONE_ALL : 'None yet'}</small></span>${ch}</div>`).join('')}</div>`, 'Files', back);
    $('ib').querySelectorAll('.flRow[data-k]').forEach((r) => { r.onclick = () => showFolder(r.dataset.k, back); }); wpWire();
    $('ib').querySelectorAll('.flRow[data-m]').forEach((r) => { const m = more.find((x) => x[0] === r.dataset.m); r.onclick = m[1] === 'phn' ? () => showPhones(back) : () => filesBox(`<div class="phCard"><div class="phR msEmpty">Nothing here yet. ${m[2]} are kept here.</div></div>`, m[0], () => showFiles(back), 'Files'); });
  });
}
function showFolder(k, back) {
  closeP(); filesData().then((D) => { const T = D.find((t) => t.k === k); if (!T) return showFiles(back); const P = fileStore().p, h = T.p.filter((_, i) => P[k + '.' + i]).length;
    const tile = (p, i) => { const f = P[k + '.' + i]; return f ? `<button class="flTile" data-i="${i}"><span class="flPg">${paperH(p).split('<br>').slice(0, 7).join('<br>')}</span>${f.n ? '<i class="flDot"></i>' : ''}<b>${esc(p.t)}</b><small>Day ${f.d}</small></button>`
      : `<div class="flTile flMiss"><span class="flPg">?</span><b>Paper ${i + 1}</b><small>not found yet</small></div>`; };
    filesBox(`<div class="flCount">${h} of ${T.p.length} found</div><div class="flGrid">${T.p.map(tile).join('')}</div>`, T.n, () => showFiles(back), 'Files');
    $('ib').querySelectorAll('.flTile[data-i]').forEach((b) => { b.onclick = () => showPaper(k, +b.dataset.i, back); });
  });
}
function showPaper(k, i, back) {
  closeP(); filesData().then((D) => { const T = D.find((t) => t.k === k), p = T && T.p[i], f = fileStore().p[k + '.' + i]; if (!p || !f) return showFiles(back);
    f.n = 0;
    filesBox(`<div class="flPaper">${paperH(p)}</div><div class="flFoot"><b>${esc(p.t)}</b><small>${esc(T.n)} · paper ${i + 1} of ${T.p.length}${p.x ? ' · ' + esc(p.x) : ''}</small><small>Found: ${esc(paperWhere(p.w))} · Day ${f.d}</small></div>`, 'Paper ' + (i + 1) + ' of ' + T.p.length, () => showFolder(k, back), T.n);
  });
}
/* 3D.427 (W282, story job 19; owner, 7 Dec: "Yes scanner looks fine, rules are ok also"): papers come home from trips and you scan them.
   A finished trip (not called back, someone standing) brings home one paper about 1 time in 3: the next paper of a thread (in order) whose
   Haven level is reached and whose place fits where the trip went (PAPER_AT; papers tied to a story scene come from that scene instead,
   when the Features chat builds it). Whoever led the squad sends a photo of it in The Haven with a lime Scan; the scanner finds the page in a
   yellow frame and takes it by itself (Auto) or on the shutter; the clean page shows "Saved to Files · thread · N of 6" with Done and Open.
   A paper not scanned waits in the thread (S.files.w). */
const PAPER_PL = { town: ['lumberyard', 'gasstation', 'warehouse', 'quarrysite', 'military'], road: ['gasstation', 'warehouse', 'military'], army: ['military', 'raid_quar'], fair: ['sh_autumn'], lab: ['raid_helix'] };
const PAPER_AT = { 'dawsons.0': 'town', 'dawsons.1': 'town', 'dawsons.2': 'town', 'dawsons.3': 'town', 'dawsons.4': 'town',
  'route9.0': ['gasstation'], 'route9.1': 'road', 'route9.2': ['gasstation'], 'route9.3': ['warehouse', 'gasstation'],
  'stmarys.0': 'road', 'stmarys.1': 'road', 'stmarys.2': 'road', 'stmarys.3': 'road',
  'ch6.0': 'road', 'ch6.1': 'road', 'ch6.2': ['military'], 'ch6.3': 'army', 'larder.1': 'road',
  'harlan.0': ['military'], 'harlan.1': ['military'], 'harlan.2': 'army', 'harlan.4': 'army', 'harlan.5': 'army',
  'lab7.0': 'lab', 'lab7.1': 'lab', 'take212.0': 'fair', 'take212.1': 'fair', 'take212.2': 'fair', 'take212.3': 'fair', 'take212.4': 'fair' };
const PAPER_ODDS = 1 / 3;
const paperFits = (id, dest) => { const a = PAPER_AT[id]; return !!a && (Array.isArray(a) ? a : PAPER_PL[a] || []).includes(dest); };
const paperWhere = (w) => String(w || '').replace(/ on a trip$/, '').replace(/ on the highway$/, '');
function paperPick(D, dest) {   /* the next paper of each thread, in order; the first that fits this trip and this level */
  const F = fileStore(), wait = (F.w || []).map((x) => x.id), L = S.lvl || 1, ok = [];
  for (const T of D) { const i = T.p.findIndex((p, j) => !F.p[T.k + '.' + j] && !wait.includes(T.k + '.' + j) && PAPER_AT[T.k + '.' + j]); if (i < 0) continue;
    const id = T.k + '.' + i; if (T.p[i].l <= L && paperFits(id, dest)) ok.push({ T, i, id }); }
  return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
}
/* 3D.539: the game-made texts in the four voices (Lena all lower-case, Marcus short with full stops, Amy whole sentences, Ben warm), and an answer from someone else about
   every other time (chosen from the day and the text count, so a test town is the same every run) */
const HV_PAPER = { Lena: [(p) => `we're back from ${p}`, (w) => `i found this in ${w}`, 'can you scan it? might be nothing'], Marcus: [(p) => `Back from ${p}. Everyone's in one piece.`, (w) => `We found this in ${w}.`, 'Can you scan it? It might be useful.'],
  Amy: [(p) => `We're back from ${p}. No one's hurt.`, (w) => `I found this in ${w}, and I thought you should see it.`, 'Can you scan it when you have a minute?'], Ben: [(p) => `We're back from ${p}! Everyone's fine.`, (w) => `I found this in ${w}.`, "Could you scan it? It might be nothing, I'm not sure."] };
const HV_PHONE = { Lena: [(n) => `the ${n} by the wall had a phone in its pocket`, "it's locked but it still turns on"], Marcus: [(n) => `That ${n} by the wall last night had a phone on it.`, "It's locked, but it still works."],
  Amy: [(n) => `The ${n} by the wall had a phone on it, so I picked it up.`, "It's locked, but it still works. Can we look at it together?"], Ben: [(n) => `The ${n} by the wall had a phone on it. Poor soul.`, "It's locked, but it still turns on."] };
const HV_PAPER_RE = [['Marcus', "Good. Let's see what it says."], ['Amy', 'Please be careful with it. It looks old.'], ['Lena', 'ooh what does it say'], ['Ben', "Show me when you have a minute! I'm making soup"]];
const HV_PHONE_RE = [['Amy', "That belonged to somebody. Let's look after it."], ['Lena', "that's creepy. i'm still going to look though"], ['Marcus', "See if there's anything useful on it."]];
const hvVoice = (T, who) => T[who] || T.Lena;
function hvAnswer(P, who) { const n = (S.day || 0) + (S.txN || 0); if (n % 2) return []; const o = P.filter((x) => x[0] !== who && hvLive(x[0])); return o.length ? [o[(S.day || 0) % o.length]] : []; }
function paperTrip(dest, names, force) {   /* from expFinish: maybe a paper came home with the squad */
  if (!phoneOn() || (!force && Math.random() >= PAPER_ODDS)) return; const d = EXP_DEFS[dest] || { name: 'the trip' };
  filesData().then((D) => { const pk = paperPick(D, dest); if (!pk) return; const F = fileStore(); F.w = F.w || [];
    const who = names.find((n) => HV_CAST[n]) || names[0] || 'Lena', p = pk.T.p[pk.i];
    F.w.push({ id: pk.id, who, d: S.day }); fileAdd(pk.T.k, pk.i, 1);   /* U92: in Files at once; still waiting for its Scan */
    const V = hvVoice(HV_PAPER, who), pl = d.name.replace(/^Raid: /, '').replace(/^(The )?(?!the |Greenwater|Checkpoint|Blackgate|Helix)/, 'the '); hvBurst([[who, V[0](pl)], [who, V[1](paperWhere(p.w))], { w: 'paper', t: pk.id + '|' + who }, [who, V[2]], ...hvAnswer(HV_PAPER_RE, who)]);   /* 3D.539: each of the four in their own voice, and sometimes another answers */
    const go = () => { if (cardOpen()) return setTimeout(go, 700); NF.list.unshift({ app: 'moMsg', title: 'The Haven', body: who + ': sent a photo', who: null, n: 1, at: performance.now(), hv: 1 }); if (NF.list.length > 5) NF.list.length = 5; nfRender(); clearTimeout(NF.t); NF.t = setTimeout(nfTick, 600); };
    setTimeout(go, 600); });
}
function paperCard(id) {   /* the photo in the thread, with Scan until it is scanned */
  const [k, j] = id.split('.'), i = +j, T = FILES_D && FILES_D.find((t) => t.k === k), p = T && T.p[i], done = paperScanned(id);
  if (!p) return '';
  return `<div class="scCard" data-pp="${id}"><div class="scPhoto"><div class="scPg" style="width:150px;font-size:7px;transform:rotate(-5deg)">${paperH(p)}</div></div><div class="row"><span><b>A paper</b><small>${esc(paperWhere(p.w))}</small></span>${done ? '<button class="scGo off" data-open="1">Scanned ✓</button>' : '<button class="scGo" data-scan="1">Scan</button>'}</div></div>`;
}
const scanOpen = () => !!(typeof document !== 'undefined' && document.getElementById('scBox'));
function scanPaper(id, back) {   /* the phone's document scanner */
  const [k, j] = id.split('.'), i = +j; filesData().then((D) => { const T = D.find((t) => t.k === k), p = T && T.p[i]; if (!p) return;
    closeP(); const old = $('scBox'); if (old) old.remove(); let auto = true, found = false, took = false;
    const box = document.createElement('div'); box.id = 'scBox'; box.className = 'scF scCam';
    box.innerHTML = `<div class="top" id="scTop">Hold still · finding the page</div><div class="cam"><div class="scPg scBig" style="transform:rotate(-4deg)">${paperH(p)}</div><div class="frm" id="scFrm"></div></div><div class="bot"><button id="scCancel">Cancel</button><button class="sh" id="scShot" aria-label="Take the scan"><i></i></button><button id="scAuto" class="on">Auto</button></div>`;
    document.body.appendChild(box);
    const frm = $('scFrm'), pg = box.querySelector('.scBig'), cam = box.querySelector('.cam');
    const fit = () => { frm.style.left = (pg.offsetLeft - 3) + 'px'; frm.style.top = (pg.offsetTop - 3) + 'px'; frm.style.width = pg.offsetWidth + 'px'; frm.style.height = pg.offsetHeight + 'px'; };   /* the page's own box, turned with it */
    frm.style.left = '6%'; frm.style.top = '4%'; frm.style.width = '88%'; frm.style.height = '92%';
    const take = () => { if (took) return; took = true; fileAdd(k, i); const F = fileStore(); F.w = (F.w || []).filter((x) => x.id !== id); delete F.p[id].u;
      if (typeof SFX === 'function') SFX('pop'); box.className = 'scF scDone';
      box.innerHTML = `<div class="flash"></div><div class="pg"><div class="scPg">${paperH(p)}</div></div><div class="scTst"><span class="tk">✓</span><span><b>Saved to Files</b><small>${esc(T.n)} · ${i + 1} of ${T.p.length}</small></span><span class="btns"><button id="scDone">Done</button><button class="go" id="scOpen">Open</button></span></div>`;
      $('scDone').onclick = () => { box.remove(); showHaven(back); }; $('scOpen').onclick = () => { box.remove(); showPaper(k, i, () => showHaven(back)); }; saveGame(); ui(); };
    setTimeout(() => { if (!box.isConnected || took) return; fit(); found = true; $('scTop').textContent = auto ? 'Page found · hold still' : 'Page found · tap the shutter'; box.classList.add('found');
      setTimeout(() => { if (auto && box.isConnected) take(); }, 1100); }, 900);
    $('scCancel').onclick = () => { box.remove(); showHaven(back); };
    $('scShot').onclick = () => { if (!found) fit(); take(); };
    $('scAuto').onclick = () => { auto = !auto; $('scAuto').classList.toggle('on', auto); if (found && !took) $('scTop').textContent = auto ? 'Page found · hold still' : 'Page found · tap the shutter'; if (auto && found) setTimeout(() => { if (auto && box.isConnected) take(); }, 900); };
  });
}
/* 3D.428 (W282, found phones, "Who it was"; owner, 8 Dec: "Do what you suggested for the phone"): a zombie put down in town now and then
   leaves its phone where it fell (A): a glinting marker, "A phone · Walker"; a tap opens the phone on its own lock screen (C): cracked, No service,
   the day and the time it stopped, the last text it sent, its photo; Keep puts it in Files → Phones (E, "Who it was · N of 16"). Not tapped by
   06:00, someone picks it up and sends it in The Haven (B), with Look. One kind, one phone; at most one lying in town; from day 3; the odds are
   for the Balance chat. Words from 22-STORY-TEXTS.md ("Who it was"); the photos are stand-ins (a sign on the colour) until the Art chat draws
   them; the four with a video (V21 to V24) get their "Last recorded" tile when the Video chat has made them. */
const PHONE_KIND = {
  walker: { e: '🧊', c: '#7f8c93', w: 'a fridge door with a shopping list', to: 'Mom', t: 'beans beans beans. did we get milk' },
  runner: { e: '⌚', c: '#45707f', w: 'a running watch, 10 km', to: 'Run club', t: 'one more lap' },
  crawler: { e: '🚗', c: '#2c3550', w: 'a jammed highway at night', to: 'Dad', t: 'not moving at all. stay home' },
  bloated: { e: '🥫', c: '#8f6247', w: 'a Taste Team group photo', to: 'Taste Team', t: 'stew again' },
  spitter: { e: '🥤', c: '#6f7d5e', w: 'a row of paper cups', to: 'Tasting room', t: 'never swallow' },
  thrower: { e: '⚾', c: '#456a38', w: 'the Sunnyside Canners, a team photo', to: 'Coach', t: 'pitching tonight' },
  brute: { e: '📦', c: '#6a5a4a', w: "the Foundry's loading bay", to: 'Shift lead', t: 'double shift double rations' },
  screamer: { e: '🎙️', c: '#3a3946', w: 'a recording booth', to: 'Studio B', t: 'one more take of the jingle' },
  riot: { e: '🛡️', c: '#2e3b4e', w: 'a riot shield', to: 'Sarge', t: 'crowd control. why are they so slow' },
  burnt: { e: '🏭', c: '#6a3a2a', w: 'the Freshlock Works sign', to: 'Station 4', t: "they say the fire's out. i don't think it is" },
  alpha: { e: '🏆', c: '#76663a', w: 'a "Manager of the Month" plaque', to: 'All staff', t: 'everyone follow me' },
  sporehead: { e: '🎩', c: '#58496a', w: "a mascot's locker room", to: 'Events team', t: "the hat won't come off" },
  rotbomb: { e: '🎈', c: '#a05a74', w: 'a birthday party', to: 'Party 🎂', t: 'who wants a balloon 🎈' },
  bloater: { e: '🥄', c: '#9c7f36', w: 'a gold spoon', to: 'The board', t: 'approved. approved. approved.' },
  butcher: { e: '🍲', c: '#7a3a32', w: 'the Beef Stew line', to: 'Line 4', t: 'old recipe. back by demand' },
  gatling: { e: '🎖️', c: '#4a5a3a', w: 'a gun crew photo', to: 'Crew', t: 'never standing down' },
  /* 3D.554: one man's phone, not a kind (45 §9, Path A). It does not count in "N of 16"; "To Home" is a draft (the page gives the text, not who it went to) */
  denny: { e: '🍽️', c: '#8a7a5a', w: 'a school tray with a face made of peas', to: 'Home', t: "400 trays done. i'm not even hungry. weird", story: 1 } };
const PHONE_KINDS = Object.keys(PHONE_KIND).filter((k) => !PHONE_KIND[k].story), PHONE_ALL = PHONE_KINDS.length;
const PHONE_ODDS = 1 / 25, PHONE_BOSS = 1 / 2;
const phoneName = (k) => k === 'denny' ? 'Denny Marsh' : (BOSS_KINDS[k] || zombieTypes[k] || { name: k }).name.replace(/ Zombie$/, '').replace(/^The /, '');
const PH_DAYS = ['Monday, October 10', 'Tuesday, October 11', 'Tuesday, October 11', 'Wednesday, October 12', 'Thursday, October 13', 'Friday, October 14', 'Saturday, October 15'];
function phoneWhen(k) { let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) % 9973; return { d: PH_DAYS[k === 'riot' ? 5 : h % 7], t: String(17 + (h % 6)).padStart(2, '0') + ':' + String((h * 7) % 60).padStart(2, '0') }; }
/* 2 Jan (Sik Fai: "the crack on the screen, maybe we can improve that a little"): broken phone glass, drawn once from a seed. One point of impact with crushed glass round it, jagged cracks running out of it
   that fork and thin away, arcs between them like a web, and a few splinters that catch the light. Every crack is a dark line with a bright one beside it, as light falls on an edge. x, y: the impact, on 390 x 844 */
function glassCrack(cls, x, y, seed, o) {
  o = o || {}; let n = seed; const rn = () => { n = (n * 16807) % 2147483647; return (n - 1) / 2147483646; }, rr = (a, b) => a + rn() * (b - a), f = (v) => Math.round(v * 10) / 10, at = (a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r], P = (L) => 'M' + L.map(([a, b]) => f(a) + ' ' + f(b)).join('L');
  const R = o.rays || 13, rays = [], W = [[], [], []], far = o.far || 900, web = [16, 34, 58, 92, 140, 205];
  for (let i = 0; i < R; i++) { const a0 = (i + rr(-.3, .3)) / R * 6.2832, end = rn() < .62 ? far : rr(150, 420); let a = a0, r = rr(5, 10); const L = [[r, a]]; while (r < end) { r += rr(10, 26) + r * .1; a += rr(-.085, .085) * Math.min(1.5, 60 / r + .35); L.push([r, a]); } rays.push(L); }
  const on = (L, r) => { for (let i = 1; i < L.length; i++) if (L[i][0] >= r) { const [r0, a0] = L[i - 1], [r1, a1] = L[i]; return at(a0 + (a1 - a0) * (r - r0) / (r1 - r0 || 1), r); } return null; };
  for (const L of rays) { const q = L.map(([r, a]) => [...at(a, r), r]); W.forEach((w, k) => { const lo = [0, 70, 210][k], hi = [70, 210, 1e9][k], s = q.filter((p, i) => (p[2] >= lo && p[2] <= hi) || (q[i + 1] && q[i + 1][2] >= lo && p[2] < lo) || (q[i - 1] && q[i - 1][2] <= hi && p[2] > hi)); if (s.length > 1) w.push(P(s)); });
    for (let i = 3; i < L.length - 2; i++) if (rn() < .2) { let [r, a] = L[i], d = a + (rn() < .5 ? -1 : 1) * rr(.45, .8), [px, py] = at(a, r); const B = [[px, py]], k = Math.round(rr(2, 6)); for (let j = 0; j < k; j++) { const s = rr(12, 34) * (1 + r / 500); px += Math.cos(d) * s; py += Math.sin(d) * s; d += rr(-.3, .3); B.push([px, py]); } W[r < 110 ? 1 : 2].push(P(B)); } }
  const arcs = [], fac = []; web.forEach((r, k) => rays.forEach((L, i) => { const N = rays[(i + 1) % R], a = on(L, r * rr(.9, 1.1)), b = on(N, r * rr(.9, 1.1)); if (!a || !b || rn() > [1, .95, .8, .6, .42, .28][k]) return; const m = [(a[0] + b[0]) / 2 + rr(-2, 2) * (1 + k * .6), (a[1] + b[1]) / 2 + rr(-2, 2) * (1 + k * .6)]; (k < 3 ? arcs : W[2]).push(P([a, m, b]));
    if (rn() < (k < 3 ? .6 : .34)) { const r2 = web[k + 1] || r * 1.5, c = on(N, r2), d = on(L, r2); if (c && d) fac.push(`<path d="${P([a, m, b, c, d])}Z" fill="${rn() < .25 ? '#0a1016' : '#fff'}" opacity="${f(rr(.3, 1.6)) / 10}"/>`); } }));
  for (let i = 0; i < 16; i++) { const a = rn() * 6.2832, r = rr(1, 13), [cx, cy] = at(a, r), s = rr(2.5, 6.5); fac.push(`<path d="${P([0, 1, 2].map((j) => [cx + Math.cos(a + j * 2.1 + rr(-.4, .4)) * s, cy + Math.sin(a + j * 2.1) * s]))}Z" fill="#fff" opacity="${f(rr(2.5, 8)) / 10}"/>`); }   /* crushed glass */
  const d0 = W[0].join('') + arcs.join(''), d1 = W[1].join(''), d2 = W[2].join('');
  return `<svg class="${cls}" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" fill="none" stroke-linejoin="round" stroke-linecap="round" style="--cx:${f(x / 3.9)}%;--cy:${f(y / 8.44)}%"><g>${fac.join('')}</g><g stroke="#05080b" transform="translate(1.1 1.3)" opacity=".6"><path d="${d0}" stroke-width="2"/><path d="${d1}" stroke-width="1.7"/><path d="${d2}" stroke-width="1.2"/></g><g stroke="#fff"><path d="${d0}" stroke-width="1.3" opacity=".95"/><path d="${d1}" stroke-width="1" opacity=".85"/><path d="${d2}" stroke-width=".7" opacity=".62"/></g></svg>`;
}
const PH_CRACK = glassCrack('fpCr', 292, 168, 4217, { rays: 11 });
function phoneLock(k, extra) {   /* the found phone's lock screen; the same markup full screen or shrunk in a thumbnail. Review of 13 Dec (U93, W297):
     its photo is the approved picture assets/phone/lock/<kind>.webp; the sign on the colour stays under it, shown only if the file is missing */
  const P = PHONE_KIND[k], W = phoneWhen(k);
  return `<div class="fpL"><div class="fpWall" style="background:radial-gradient(ellipse at 50% 58%,${P.c},#0d0e11 88%)"><span>${P.e}</span><img src="assets/phone/lock/${k}.webp" alt="" draggable="false" onerror="this.remove()"></div><div class="fpTint"></div>${PH_CRACK}<div class="fpTop"><span>No service</span><span>▮▯▯</span></div><div class="fpDate">${W.d}</div><div class="fpTime">${W.t}</div><div class="fpN"><div class="fpNh"><span>Messages · Sent</span><span>a year ago</span></div><b>To ${esc(P.to)}</b><span>${esc(P.t)}</span></div>${extra || ''}</div>`;
}
/* Review of 13 Dec (U92): a phone is in Files → Phones as soon as it reaches The Haven (u: 1, not looked at yet); Look opens it and clears u.
   A town saved before this files the phones already in its chat, once. */
function phoneStore() { const F = fileStore(); F.ph = F.ph || {}; if (!F.phf) { F.phf = 1; ((S.hv && S.hv.msgs) || []).forEach((m) => { const k = m.w === 'phone' && m.t.split('|')[0]; if (k && PHONE_KIND[k] && !F.ph[k]) F.ph[k] = { d: m.d || S.day, u: 1 }; }); } return F.ph; }
const phoneSeen = (k) => { const P = phoneStore()[k]; return !!(P && !P.u); };
const phonesN = () => Object.keys(phoneStore()).filter((k) => PHONE_KIND[k] && !PHONE_KIND[k].story).length;
function phoneDrop(z) {   /* from the main loop: a zombie just put down */
  if (!phoneOn() || z.human || z.zoo || z.escaped || z.type === 'raider' || (S.day || 1) < 3 || !z.w) return;
  if (dennyDrop(z)) return;
  const k = z.type === 'boss' ? z.bk : z.type; if (!PHONE_KIND[k] || phoneStore()[k]) return; S.phones = S.phones || [];
  if (S.phones.length || (S.hv && (S.hv.msgs || []).some((m) => m.w === 'phone' && m.t.split('|')[0] === k))) return;
  if (!Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y)) || Math.random() >= (z.boss ? PHONE_BOSS : PHONE_ODDS)) return;
  S.phones.push({ k, w: { x: z.w.x, y: z.w.y }, d: S.day });
}
/* 3D.553 (45 §9, Path A): the run kept going past the bitten man. At level 3 or 4, one Walker in a night wave is Denny (3D.558: tagged when it
   comes in, z.denny, so it wears his hairnet, apron and name tag), and his phone always falls where he is put down in town. It is picked up in the
   morning by his scene (dennyA1), not by the usual texts. If he walks off, another Walker may be him on another night. */
const dennyNight = () => { const h = S.hour || 0, lv = S.lvl || 1; return S.bittenMan === 'left' && !S.denny && lv >= 3 && lv <= 4 && (h >= 20 || h < 6); };
function dennyTag(z) { if (!z || z.type !== 'walker' || !dennyNight() || !phoneOn() || S.z.some((q) => q.denny)) return; z.denny = 1; }
function dennyDrop(z) {
  if (!z.denny || S.denny || S.bittenMan !== 'left' || !Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y))) return false;
  S.denny = { k: 'A', d: S.day }; S.phones = (S.phones || []).filter((p) => p.k !== 'walker'); S.phones.push({ k: 'denny', w: { x: z.w.x, y: z.w.y }, d: S.day }); return true; }
function phonePickUp() {   /* at 06:00 a phone still lying in town is picked up and sent in The Haven */
  const L = S.phones || []; if (!L.length || !((S.hour || 0) >= 6 && (S.hour || 0) < 20)) return;
  for (const p of L.splice(0)) { if (p.d >= S.day || p.k === 'denny') { L.push(p); continue; }   /* Denny's is picked up by his scene */ const alive = Object.keys(HV_CAST).filter((n) => S.sv.some((q) => q.name === n && q.hp > 0)), who = alive[Math.floor(Math.random() * alive.length)] || 'Lena', n = phoneName(p.k).toLowerCase();
    const V = hvVoice(HV_PHONE, who); if (PHONE_KIND[p.k] && !phoneStore()[p.k]) phoneStore()[p.k] = { d: S.day, u: 1 }; hvBurst([[who, V[0](n)], { w: 'phone', t: p.k + '|' + who }, [who, V[1]], ...hvAnswer(HV_PHONE_RE, who)]);
    NF.list.unshift({ app: 'moMsg', title: 'The Haven', body: who + ': sent a photo', who: null, n: 1, at: performance.now(), hv: 1 }); if (NF.list.length > 5) NF.list.length = 5; nfRender(); clearTimeout(NF.t); NF.t = setTimeout(nfTick, 600); }
}
function phoneCard(k) {   /* the phone in The Haven, with Look until it is kept */
  if (!PHONE_KIND[k]) return ''; const kept = phoneSeen(k);
  return `<div class="scCard fpCard" data-ph="${k}"><div class="fpPh">${phoneLock(k)}</div><div class="row"><span><b>A phone</b><small>${esc(phoneName(k))}</small></span>${kept ? '<button class="scGo off">Kept ✓</button>' : '<button class="scGo">Look</button>'}</div></div>`;
}
const phoneOpen_ = () => !!(typeof document !== 'undefined' && document.getElementById('fpBox'));
function phoneOpen(k, from, back) {   /* the found phone, full screen; from: 'ground', 'chat' or 'files' */
  const old = $('fpBox'); if (old) old.remove(); closeP(); if (k === 'denny' && S.denny) { S.denny.open = 1; if (scStore().done.dennyA1) scStart('dennyA2'); }   /* 3D.554: his phone, looked at */ const st = phoneStore()[k], fresh = !!(st && st.u), kept = !!st, name = phoneName(k);
  if (fresh) { delete st.u; saveGame(); }   /* U92: already in Files; looking at it is what clears its dot */
  const box = document.createElement('div'); box.id = 'fpBox';
  box.innerHTML = phoneLock(k, `<div class="fpBar">${fresh ? '<span class="tk">✓</span>' : ''}<div class="fpBt"><b>${fresh ? 'In Files' : kept ? esc(name) : 'Found phone'}</b><small>${fresh ? `Phones · Who it was · ${phonesN()} of ${PHONE_ALL}` : kept ? 'Who it was · ' + esc(PHONE_KIND[k].w) : esc(name) + " · it's locked"}</small></div><div class="fpBb">${kept ? '<button id="fpClose" class="go">Done</button>' : '<button id="fpClose">Close</button><button id="fpKeep" class="go">Keep</button>'}</div></div>`);
  document.body.appendChild(box);
  const done = () => { box.remove(); if (from === 'chat') showHaven(back); else if (from === 'files') showPhones(back); };
  $('fpClose').onclick = done;
  if ($('fpKeep')) $('fpKeep').onclick = () => { phoneStore()[k] = { d: S.day }; S.phones = (S.phones || []).filter((p) => p.k !== k); saveGame();
    const bar = box.querySelector('.fpBar'); bar.innerHTML = `<span class="tk">✓</span><div class="fpBt"><b>Kept in Files</b><small>Phones · Who it was · ${phonesN()} of ${PHONE_ALL}</small></div><div class="fpBb"><button id="fpDone" class="go">Done</button></div>`; $('fpDone').onclick = done; ui(); };
}
function showPhones(back) {   /* Files → Phones */
  closeP(); const have = phoneStore(), K = Object.keys(PHONE_KIND).filter((k) => !PHONE_KIND[k].story || have[k]);
  const kept = K.filter((k) => have[k]).sort((a, b) => have[a].d - have[b].d), miss = PHONE_ALL - kept.filter((k) => !PHONE_KIND[k].story).length;
  filesBox(`<div class="flCount">Who it was · ${phonesN()} of ${PHONE_ALL}</div><div class="fpGrid">${kept.map((k) => `<button class="fpT" data-k="${k}"><span class="fpTh">${phoneLock(k)}</span><b>${esc(phoneName(k))}</b><small>Day ${have[k].d}</small></button>`).join('')}${Array.from({ length: Math.min(miss, Math.max(3, 6 - kept.length)) }, () => '<div class="fpT miss"><span class="fpTh">?</span><small>not found yet</small></div>').join('')}</div>`, 'Phones', () => showFiles(back), 'Files');
  $('ib').querySelectorAll('.fpTh').forEach((t) => { const L = t.querySelector('.fpL'); if (L) L.style.transform = `scale(${t.offsetWidth / 390})`; });   /* each thumbnail is the whole lock screen, shrunk to its tile */
  $('ib').querySelectorAll('.fpT[data-k]').forEach((b) => { b.onclick = () => phoneOpen(b.dataset.k, 'files', back); });
}
function phoneDraw() {   /* the phones lying in town, like the bodies' markers */
  let box = document.getElementById('fpMks'); const L = (typeof S === 'object' && S && S.phones) || [];
  if (!L.length || !phoneOn()) { if (box) box.innerHTML = ''; return; } if (!window.ZH3D || !ZH3D.screenOf) return;
  if (!box) { box = document.createElement('div'); box.id = 'fpMks'; $('app').appendChild(box);   /* with the HUD, so its place under the buttons counts */
   box.addEventListener('click', (e) => { const t = e.target.closest('[data-fp]'); if (t) phoneOpen(t.dataset.fp, 'ground'); }); }
  const ibR = ($('ib') || document.body).getBoundingClientRect(), open = (typeof modalOpen !== 'undefined' && modalOpen) || ($('ib') && ibR.height > 40 && ibR.top < innerHeight - 40) || phoneOpen_() || (typeof cardOpen === 'function' && cardOpen()) || hubOpen; let o = '';   /* hubOpen: the Needs you list */
  if (!open) for (const p of L) { let q; try { q = townXY(p.w.x, p.w.y, .2); } catch (e) { continue; } if (!q) continue; o += `<button class="fpMk" data-fp="${p.k}" style="left:${Math.round(q.x)}px;top:${Math.round(q.y)}px" aria-label="A phone"><i><svg width="20" height="26" viewBox="0 0 22 28"><rect x="2" y="1" width="18" height="26" rx="4" fill="#33363d" stroke="#fff" stroke-width="1.6"/><path d="M6 6l6 5-3 4 6 6" stroke="#fff" stroke-width="1" fill="none" opacity=".7"/></svg></i><b>A phone · ${esc(phoneName(p.k))}</b></button>`; }
  if (box.innerHTML !== o) box.innerHTML = o;
}
setInterval(() => { try { if (typeof S === 'object' && S && S.sv) { phonePickUp(); phoneDraw(); } } catch (e) {} }, 250);
/* 3D.455 (W282 way 3, the squad's live video call; owner, 8 Dec: "Yes that ok next", on Claude's pick): what the squad sees right now comes
   as a video call. It rings over the town (A: "The Haven · Live video", the caller's picture, a small preview, Decline and a lime Answer; the
   game waits); answered, full screen (B: LIVE, the caller, the time, the words as captions, mute, end, small); small, a window over the town
   while the game goes on (C), a tap makes it big again; after it, or missed, the call stays in The Haven (D: "Video call · 0:08", where, Watch
   again). The story jobs call liveCall('V4') (C21; the Features chat); V20, V29, V30 are added when the Video chat has made them. Until a clip
   is made the call shows a drawn stand-in and its captions. */
const LV_SUNNY = '<svg viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="lvSk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1020"/><stop offset=".55" stop-color="#2a2340"/><stop offset="1" stop-color="#0c0c10"/></linearGradient><radialGradient id="lvGl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient></defs><rect width="390" height="700" fill="url(#lvSk)"/><g fill="#121218"><rect x="40" y="250" width="300" height="140"/><rect x="250" y="190" width="40" height="70"/><rect x="90" y="210" width="26" height="45"/></g>' + Array.from({ length: 24 }, (_, i) => `<rect x="${55 + (i % 8) * 34}" y="${272 + Math.floor(i / 8) * 34}" width="18" height="12" fill="${i % 5 === 2 ? '#1c1c22' : '#ffcf6a'}" opacity=".9"/>`).join('') + '<ellipse cx="195" cy="320" rx="230" ry="110" fill="url(#lvGl)"/><rect x="120" y="226" width="150" height="22" rx="3" fill="#e9e2c8"/><text x="195" y="242" text-anchor="middle" font-family="Georgia" font-size="14" font-weight="700" fill="#b8352b">SUNNYSIDE</text><path d="M0 700 L170 400 L220 400 L390 700 Z" fill="#17171c"/><path d="M195 410 L195 440 M195 470 L195 510 M195 550 L195 610" stroke="#c9c2a0" stroke-width="4"/></svg>';
const LIVE_CALLS = {
  V4: { who: 'Marcus', where: 'Sunnyside, from the road', len: 8, src: null, sc: LV_SUNNY, still: [[0, 'v4_wall'], [2.7, 'v4_billboard'], [5.4, 'v4_queue']],   /* review of 13 Dec (W297): the three approved stills in turn, "a far call: still pictures, his words under them" */
    cap: [{ at: .4, t: 'Are you seeing this? There are people in there.' }, { at: 3.2, by: 'the loudspeaker', t: 'Welcome to Sunnyside! Dinner is served at six.' }], after: [['Amy', "They're still eating that food."], ['Ben', "Hasn't anyone told them what's in it?"], ['Amy', "I don't think so. Please don't eat anything while you're there, Marcus."], ['Marcus', "We're not staying. We'll be back on the road in ten minutes."]] } };
let LV = null;
const lvOpen = () => !!(LV && (LV.st === 'ring' || LV.st === 'full'));
const lvTime = (n) => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0');
function lvPic(C, cls) { return C.src ? `<video class="lvV ${cls || ''}" src="${C.src}?v=${BUILD_TAG}" playsinline muted preload="auto"></video>` : C.still ? `<div class="lvV lvSc lvSt ${cls || ''}">${C.still.map(([, f], i) => `<img src="assets/phone/call/${f}.webp" alt="" draggable="false"${i ? '' : ' class="on"'}>`).join('')}</div>` : `<div class="lvV lvSc ${cls || ''}">${C.sc || ''}</div>`; }
const lvStill = (C, box, t) => { if (!C.still) return; let k = 0; C.still.forEach(([at], i) => { if (t >= at) k = i; }); box.querySelectorAll('.lvSt img').forEach((im, i) => { const on = i === k; if (im.classList.contains('on') !== on) im.classList.toggle('on', on); }); };
function liveCall(id) {   /* an incoming video call from the squad; false if it can't ring now */
  const C = LIVE_CALLS[id]; if (!C || !phoneOn() || LV || ctOn()) return false; closeP();
  LV = { id, st: 'ring' }; const box = document.createElement('div'); box.id = 'lvBox'; box.className = 'lvF lvRing';
  box.innerHTML = `<div class="lvWho"><small>The Haven · Live video</small><b>${esc(hvBy(C.who))}</b>${hvFace(hvBy(C.who), 104)}</div><div class="lvPrev">${lvPic(C)}</div><div class="lvBtns"><button id="lvNo"><i class="no"><svg viewBox="0 0 24 24" width="28" height="28" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></i>Decline</button><button id="lvYes"><i class="yes"><svg viewBox="0 0 24 24" width="28" height="28"><path d="M8 5l11 7-11 7z" fill="#1d2a05"/></svg></i>Answer</button></div>`;
  document.body.appendChild(box); const pv = box.querySelector('video'); if (pv) { pv.loop = true; pv.play && pv.play().catch(() => {}); }
  if (typeof SFX === 'function') SFX('radio');
  const miss = () => { if (!LV || LV.st !== 'ring') return; box.remove(); LV = null; hvBurst([[hvBy(C.who), C.who === 'Lena' ? 'call me back when you can' : 'Call me back when you can.'], { w: 'call', t: id + '|missed' }]); saveGame(); ui(); };
  LV.miss = setTimeout(miss, 30000); $('lvNo').onclick = () => { clearTimeout(LV.miss); miss(); };
  $('lvYes').onclick = () => { clearTimeout(LV.miss); lvPlay(id, false); };
  return true;
}
function lvPlay(id, rec, back) {   /* the call full screen (B); rec: watching it again from The Haven */
  const C = LIVE_CALLS[id]; if (!C) return; const old = $('lvBox'); if (old) old.remove(); closeP();
  LV = { id, st: 'full', rec, t0: performance.now(), back }; const box = document.createElement('div'); box.id = 'lvBox'; box.className = 'lvF lvFull';
  box.innerHTML = `${lvPic(C)}<div class="lvTop"><span class="lvLive${rec ? ' rec' : ''}">${rec ? 'VIDEO' : 'LIVE'}</span><b>${esc(hvBy(C.who))}</b><small id="lvT">0:00</small></div><div class="lvCap" id="lvCap"></div><div class="lvCtl"><button id="lvMute" aria-label="Mute"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="2"><path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff"/><path d="M17 9l4 6M21 9l-4 6"/></svg></button><button id="lvEnd" class="end" aria-label="End"><svg viewBox="0 0 24 24" width="26" height="26" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><button id="lvSmall" aria-label="Make it small"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M14 10l6-6M20 9V4h-5M10 14l-6 6M4 15v5h5"/></svg></button></div><div class="lvPipT"><span class="lvLive${rec ? ' rec' : ''}">${rec ? 'VIDEO' : 'LIVE'}</span><b>${esc(hvBy(C.who))}</b></div>`;
  document.body.appendChild(box); const v = box.querySelector('video');
  if (v) { v.muted = false; v.currentTime = 0; v.play && v.play().catch((e) => { if (e && e.name === 'NotAllowedError') { v.muted = true; v.play().catch(() => {}); } }); v.onended = () => lvEnd(); }
  let muted = false; $('lvMute').onclick = () => { muted = !muted; if (v) v.muted = muted; $('lvMute').classList.toggle('on', muted); };
  $('lvEnd').onclick = () => lvEnd(); $('lvSmall').onclick = (e) => { e.stopPropagation(); box.className = 'lvF lvPip'; LV.st = 'pip'; };
  box.onclick = () => { if (LV && LV.st === 'pip') { box.className = 'lvF lvFull'; LV.st = 'full'; } };
  const tick = () => { if (!LV || !box.isConnected) return; const t = v && v.readyState >= 1 ? v.currentTime : (performance.now() - LV.t0) / 1000;
    const tl = $('lvT'); if (tl) tl.textContent = lvTime(t); const c = C.cap.filter((k) => k.at <= t).pop(), cp = $('lvCap');
    if (cp) { const h = c ? `<span>${c.by ? `<i>${esc(c.by)}:</i> ` : ''}${esc(c.t)}</span>` : ''; if (cp.innerHTML !== h) cp.innerHTML = h; } lvStill(C, box, t);
    if (!v && t >= C.len) return lvEnd(); LV.raf = requestAnimationFrame(tick); };
  tick();
}
function lvEnd() {   /* the call is over: kept in The Haven */
  if (!LV) return; const { id, rec, back } = LV, C = LIVE_CALLS[id]; cancelAnimationFrame(LV.raf); const box = $('lvBox'); if (box) box.remove(); LV = null;
  if (rec) { showHaven(back); return; }
  S.calls = S.calls || {}; S.calls[id] = { d: S.day }; hvBurst([{ w: 'call', t: id }, ...(C.after || [])]); saveGame(); ui();
}
function callCard(t) {   /* the call in The Haven (D) */
  const [id, how] = t.split('|'), C = LIVE_CALLS[id]; if (!C) return ''; const missed = how === 'missed';
  return `<div class="scCard lvCard" data-lv="${id}"><div class="lvTh">${lvPic(C)}<i>▶</i><em>${lvTime(C.len)}</em></div><div class="row"><span><b>${missed ? 'Missed video call' : 'Video call'}</b><small>${esc(C.where)}</small></span><button class="scGo${missed ? '' : ' off'}">Watch</button></div></div>`;
}
function showMore() {
  if (phoneOn()) return showMorePhone();
  endBuildMode(true); closeP(); const I = (n) => (window.ZHIcons ? ZHIcons.svg(n, 30) : '');
  $('ib').innerHTML = `<button class="moreRow" id="moGuide"><span class="moI">${I('guide')}</span><span class="moT"><b>Guide</b><small>Goals, how things work, the story so far</small></span><span class="moA">›</span></button>`
    + `<button class="moreRow" id="moJobs"><span class="moI">${I('worker')}</span><span class="moT"><b>Jobs</b><small>${(() => { const e = slotBs().filter((b) => !b.staff).length; return e ? e + ' empty workplace' + (e > 1 ? 's' : '') + ' · promotions' : 'Who works where, promotions'; })()}</small></span><span class="moA">›</span></button>`
    + `<button class="moreRow" id="moLog"><span class="moI">📜</span><span class="moT"><b>Event log</b><small>Every message, news line and radio call, including the ones you missed</small></span><span class="moA">›</span></button>`
    + `<button class="moreRow" id="moSet"><span class="moI">${I('parts')}</span><span class="moT"><b>Settings</b><small>Save, sound, event log, tips, main menu</small></span><span class="moA">›</span></button>`;
  $('moGuide').onclick = () => { showGuide(); panelBack = showMore; $('pBack').style.display = 'block'; }; $('moSet').onclick = () => showSettings(showMore); $('moJobs').onclick = () => showJobs(showMore); $('moLog').onclick = () => { showLog(); panelBack = showMore; $('pBack').style.display = 'block'; };
  showPanel('MORE');
}
const DAYMUS = { sunny: ['Sunny Patch', 'A bouncy farm tune: flute, plucked bass and vibraphone'], meadow: ['Meadow', 'A storybook waltz: flute over harp and strings'], morning: ['Morning Road', 'A walking tune: guitar and flute'], fair: ['Village Fair', 'Accordion over plucked strings'], rain: ['Rain on the Roof', 'Slow piano, then cello'], harvest: ['Harvest Song', 'Oboe and harp, rolling'], mix: ['Mix', 'A different tune each day'], slow: ['Slow mix', 'Only Meadow and Rain on the Roof'] };   /* Music chat: the Ghibli day tunes (owner-approved, 18 Nov) */
/* 3D.396 (W249, idea 4; owner, 28 Nov: "A is ok but I like the icon in D better and D show what each of the items are"): Control Center,
   pulled down from the right of the status strip (or tapped there): the phone's own layout (a dark blur, rounded tiles) with round, labelled
   switches: Pause, Speed, Music, Sound; the day music with back and next; Night lights, Tips, Pictures, Save. A tap outside or a swipe up closes it.
   Pause holds the game until it is switched off (the game also waits while Control Center is open). */
let CC_PAUSE = false;
const ccPaused = () => CC_PAUSE || !!(typeof document !== 'undefined' && document.getElementById('ccBox'));
const CC_I = {
  pause: '<rect x="6.5" y="5" width="3.6" height="14" rx="1" fill="#fff" stroke="none"/><rect x="13.9" y="5" width="3.6" height="14" rx="1" fill="#fff" stroke="none"/>',
  speed: '<path d="M4 6l7 6-7 6zM12 6l7 6-7 6z" fill="#fff" stroke="none"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="#fff"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" fill="#fff" stroke="none"/>',
  tips: '<path d="M9 15.6c-1.8-1.3-3-3.4-3-5.7a6 6 0 0 1 12 0c0 2.3-1.2 4.4-3 5.7v1.8H9z"/><path d="M9.6 19.8h4.8"/>',
  pics: '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.6-3.6 3.4-5.6 7-5.6s6.4 2 7 5.6"/>',
  save: '<path d="M12 4v10M7.5 10l4.5 4.5 4.5-4.5"/><path d="M5 17v2.5h14V17"/>',
  prev: '<path d="M18 6l-8 6 8 6z" fill="#fff" stroke="none"/><path d="M7.5 6v12"/>', next: '<path d="M6 6l8 6-8 6z" fill="#fff" stroke="none"/><path d="M16.5 6v12"/>' };
const ccIc = (k, px = 22) => `<svg viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CC_I[k]}</svg>`;
function showCC() {
  if (!phoneOn() || cardOpen()) return; endBuildMode(true); closeP(); let box = $('ccBox'); if (!box) { box = document.createElement('div'); box.id = 'ccBox'; document.body.appendChild(box); }
  const m = window.SND ? SND.mode : 'off', dm = window.SND && SND.setDayMusic ? SND.dayMusic : null, D = dm && DAYMUS[dm];
  const rb = (id, ic, label, on) => `<button class="ccB${on ? ' on' : ''}" id="${id}" aria-pressed="${!!on}"><span class="c">${ic}</span><span class="l">${label}</span></button>`;
  box.innerHTML = `<div class="ccDim"></div><div class="ccG">`
    + `<div class="ccT ccQ">${rb('ccPause', ccIc('pause'), CC_PAUSE ? 'Paused' : 'Pause', CC_PAUSE)}${rb('ccSpeed', `<b>${simSpeed}×</b>`, `Speed ${simSpeed}×`, simSpeed > 1)}${rb('ccMusic', ccIc('music'), 'Music', m === 'all')}${rb('ccSound', ccIc('sound'), 'Sound', m !== 'off')}</div>`
    + `<div class="ccT ccNP">${D ? `<div class="np1"><span class="npI">${ccIc('music', 20)}</span><span class="npT"><b>${esc(D[0])}</b><small>Day music</small></span></div><div class="npC"><button id="ccPrev" aria-label="Previous tune">${ccIc('prev', 22)}</button><button id="ccNext" aria-label="Next tune">${ccIc('next', 22)}</button></div>` : '<div class="npT"><b>No music</b></div>'}</div>`
    + `<div class="ccT ccRow">${rb('ccLights', ccIc('moon'), 'Night lights', !!OPTS.nightLights)}${rb('ccTips', ccIc('tips'), 'Tips', !!OPTS.advisor)}${rb('ccPics', ccIc('pics'), 'Pictures', OPTS.pics !== false)}${rb('ccSave', ccIc('save'), 'Save', false)}</div>`
    + `</div><div class="ccGrab"></div>`;
  const re = () => showCC(), snd = (mode) => { if (!window.SND) return; SND.unlock(); SND.setMode(mode); re(); };
  $('ccPause').onclick = () => { CC_PAUSE = !CC_PAUSE; re(); };
  $('ccSpeed').onclick = () => { $('btnSpeed').click(); re(); };
  $('ccMusic').onclick = () => snd(m === 'all' ? 'sfx' : 'all'); $('ccSound').onclick = () => snd(m === 'off' ? 'sfx' : 'off');
  const tune = (d) => { const k = Object.keys(DAYMUS), n = k[(k.indexOf(SND.dayMusic) + d + k.length) % k.length]; SND.setDayMusic(n); SND.unlock(); re(); };
  if ($('ccPrev')) { $('ccPrev').onclick = () => tune(-1); $('ccNext').onclick = () => tune(1); }
  $('ccLights').onclick = () => { OPTS.nightLights = !OPTS.nightLights; saveOpts(); re(); }; $('ccTips').onclick = () => { OPTS.advisor = !OPTS.advisor; saveOpts(); advisorUpdate(); re(); };
  $('ccPics').onclick = () => { OPTS.pics = OPTS.pics === false; saveOpts(); re(); };
  $('ccSave').onclick = () => { const ok = saveGame(); const l = $('ccSave').querySelector('.l'); l.textContent = ok ? 'Saved' : 'Not saved'; $('ccSave').classList.toggle('on', !!ok); };
  let y0 = null; box.querySelector('.ccDim').onclick = closeCC; box.querySelector('.ccGrab').onclick = closeCC;
  box.onpointerdown = (e) => { y0 = e.clientY; }; box.onpointerup = (e) => { if (y0 != null && y0 - e.clientY > 40) closeCC(); y0 = null; };
}
function closeCC() { const b = $('ccBox'); if (b) { b.classList.add('out'); setTimeout(() => b.remove(), 180); } }
function ccWire() {   /* the right of the status strip opens it: a tap, or a pull down */
  const st = $('stStrip'); if (!st || st.dataset.cc) return; st.dataset.cc = 1; let y0 = null;
  const z = document.createElement('span'); z.className = 'stCC'; z.setAttribute('aria-label', 'Control Center'); z.setAttribute('role', 'button'); st.appendChild(z);
  z.addEventListener('pointerdown', (e) => { y0 = e.clientY; });
  z.addEventListener('pointerup', () => { if (y0 != null) showCC(); y0 = null; });
  window.addEventListener('pointermove', (e) => { if (y0 != null && e.clientY - y0 > 30) { y0 = null; showCC(); } });
}
/* 3D.398 (W249, idea 8; owner, 28 Nov: "Let's do A"): press and hold a dock icon for shortcuts, the phone's own menu: the town dims and blurs,
   the icon lifts, a list of shortcuts above it, each with its word, a small line when useful and a sign on the right. A tap on a shortcut does it,
   a tap anywhere else closes it; a short tap on the icon still opens its menu as before. */
const HOLD_SG = { find: '<circle cx="11" cy="11" r="6"/><path d="M15.5 15.5L20 20"/>', aid: '<path d="M12 5v14M5 12h14"/>', all: '<circle cx="9" cy="9" r="3"/><circle cx="16" cy="10" r="2.5"/><path d="M3.5 19c.5-3 2.7-4.6 5.5-4.6s5 1.6 5.5 4.6M14.5 14.6c2.6-.3 4.7 1 5.2 4"/>',
  repair: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.6 17.1a1.8 1.8 0 0 0 2.6 2.6l5.7-5.7a4 4 0 0 0 5.1-5.4l-2.4 2.4-2.3-.6-.6-2.3z"/>', build: '<path d="M12 5v14M5 12h14"/>', map: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  boot: '<path d="M7 4h5v8l6 2.5a2 2 0 0 1 1.5 2V19H6z"/>', pin: '<path d="M12 21s-6-5.6-6-10a6 6 0 0 1 12 0c0 4.4-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>', up: '<path d="M12 19V5M6 11l6-6 6 6"/>', shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/>',
  wall: '<rect x="3" y="7" width="18" height="11" rx="1"/><path d="M3 12.5h18M9 7v5.5M15 12.5V18"/>', msg: '<path d="M4 5h16v11H10l-4 3v-3H4z"/>', radio: '<rect x="3" y="8.5" width="18" height="11.5" rx="2.4"/><path d="M7 8.5l9.6-4.6"/><circle cx="8.6" cy="14.2" r="3"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>' };
function holdItems(id) {
  const o = [], it = (t, sub, k, fn, red) => o.push({ t, sub, k, fn, red });
  if (id === 'mSurv') { const down = S.sv.filter((q) => q.hp <= 0 || q.bleed != null), hurt = S.sv.filter((q) => q.hp > 0 && q.hp < q.max * .5).sort((a, b) => a.hp / a.max - b.hp / b.max);
    if (hurt.length || down.length) { const q = down[0] || hurt[0]; it('Find the hurt', `${down.length + hurt.length} hurt`, 'find', () => swAct(q.id, 'find'), true); }
    if (down[0]) it(`Rescue ${down[0].name}`, 'Down', 'aid', () => { orderRescue(down[0]); ui(); });
    it('Everyone', `${S.sv.length} people`, 'all', () => showSurvivors()); }
  if (id === 'mBuild') { const seen = []; for (let i = world.buildings.length - 1; i >= 0 && seen.length < 3; i--) { const t = world.buildings[i].type; if (DEFS[t] && !/camp|base|haven/i.test(t + DEFS[t].name) && !seen.includes(t) && !(DEFS[t].unique)) seen.push(t); }
    seen.forEach((t, i) => it(DEFS[t].name, i ? '' : 'Built last', 'build', () => startTool({ kind: 'building', type: t })));
    const dmg = world.buildings.filter((b) => !b.burnt && b.max && b.hp < b.max * .7).sort((a, b) => a.hp / a.max - b.hp / b.max);
    if (dmg.length) it('Repair damaged', `${dmg.length} building${dmg.length > 1 ? 's' : ''}`, 'repair', () => showBuildingInfo(dmg[0]));
    it('All buildings', '', 'build', () => showBuild()); }
  if (id === 'mExp') { if (S.trip) it('Squad', S.trip.phase === 'back' ? 'Coming home' : 'Out', 'boot', () => $('mExp').click());
    leadsTidy(); const L = (S.leads || []).slice(-1)[0]; if (L) it('Newest lead', (EXP_DEFS[L.dest] || {}).name || '', 'pin', () => $('mExp').click());
    it('The map', '', 'map', () => $('mExp').click()); }
  if (id === 'mTown') { it('Upgrade', S.rankReady ? 'Ready' : `Level ${(S.lvl || 1) + 1}`, 'up', () => showUpgrade('rank')); it('Defense', '', 'shield', () => showTown('defense')); it('Walls', 'Place walls', 'wall', () => startTool({ kind: 'wall', wtype: 'wood' })); }
  if (id === 'mGuide') { it('Messages', '', 'msg', () => showMessages()); it(fmName(), '', 'radio', () => showFM(null)); it('Settings', '', 'gear', () => showSettings()); }
  return o;
}
function showHold(id) {
  const btn = $(id), ic = btn && btn.querySelector('.dkI'); if (!ic || !phoneOn()) return; const L = holdItems(id); if (!L.length) return;
  closeHold(); endBuildMode(true); closeP(); const r = ic.getBoundingClientRect(), W = 250, vw = innerWidth, vh = innerHeight;
  const box = document.createElement('div'); box.id = 'holdBox';
  box.innerHTML = `<div class="hDim"></div><div class="hM" style="left:${Math.min(vw - W - 10, Math.max(10, r.left + r.width / 2 - W / 2))}px;bottom:${vh - r.top + 14}px;width:${W}px">${L.map((x, i) => `<button class="hR${x.red ? ' red' : ''}" data-i="${i}"><span><b>${esc(x.t)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${HOLD_SG[x.k] || ''}</svg></button>`).join('')}</div>`
    + `<div class="hIc" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px">${ic.innerHTML.replace(/<span class="dkB[^>]*>[^<]*<\/span>/, '')}</div>`;
  document.body.appendChild(box);
  box.querySelector('.hDim').onclick = closeHold; box.querySelector('.hIc').onclick = closeHold;
  box.querySelectorAll('.hR').forEach((b) => { b.onclick = () => { const x = L[+b.dataset.i]; closeHold(); try { x.fn(); } catch (e) { /* the shortcut's screen may not be ready */ } }; });
}
function closeHold() { const b = $('holdBox'); if (b) b.remove(); }
let HOLD_ON = false;
/* 3D.401 (W249, idea 10, Search; owner, 28 Nov: "Do search", then "Yes looks goods so it's for the search": A with C): like the phone's search.
   A pull down (or a tap) on the left of the status strip, or the small Search pill above the dock, opens it: the town blurs, a field on top with Cancel;
   before typing, Suggestions (four apps), Needs you (the hurt, the mission) and Recent searches; typing finds people, buildings in town, buildings to
   build, items in the stash, Guide pages, messages, places and the apps, a Top hit first. A tap opens it. The game waits while it is open. */
const SR_MAG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/></svg>';
const srT = (k, px) => `<span class="srT" style="width:${px}px;height:${px}px">${appTile(k, px)}</span>`;
const srOpen = () => !!(typeof document !== 'undefined' && document.getElementById('srBox'));
const SR_APPS = () => [['explore', 'Explore', () => $('mExp').click()], ['people', 'People', () => showSurvivors()], ['town', 'Town', () => showTown()], ['build', 'Build', () => showBuild()],
  ['moMsg', 'Messages', () => showMessages()], ['moFm', fmName(), () => showFM(null)], ['moJobs', 'Jobs', () => showJobs()], ['moGuide', 'Guide', () => showGuide()], ['moMem', 'Memories', () => showMemories()],
  ['moWal', 'Wallet', () => showWallet()], ['moFiles', 'Files', () => showFiles()], ['moLog', 'Event log', () => showLog()], ['moSet', 'Settings', () => showSettings()]];
function srIndex() {   /* everything Search can find: { k (kind), t, sub, ic, go } */
  const o = [], add = (k, t, sub, ic, go) => o.push({ k, t, sub, ic, go });
  for (const q of S.sv) add('People', q.name, `${q.job || ''} · ${Math.max(0, Math.round(q.hp))}/${Math.round(q.max || 100)}`, `<span class="srF">${pplFace(q)}</span>`, () => { uTab = 'stats'; unitPanel(q); });
  const seen = {}; for (const b of world.buildings) { const d = DEFS[b.type]; if (!d || seen[b.type]) continue; seen[b.type] = 1; const n = world.buildings.filter((x) => x.type === b.type).length; add('In town', d.name, n > 1 ? `${n} in town` : 'In town', srT('town', 36), () => showBuildingInfo(world.buildings.find((x) => x.type === b.type && x.burnt) || b)); }   /* 24 Dec: the wrecked one first */
  for (const q of S.sites || []) if (DEFS[q.type]) add('In town', DEFS[q.type].name, 'Being built', srT('build', 36), () => { shToTown(); centerOn(q.x + q.w / 2, q.y + q.h / 2); });   /* 24 Dec: a second Radio Tower was placed because Search did not know the first */
  for (const [, , ks] of BFOLD) for (const t of ks) if (DEFS[t] && !seen[t]) add('Build', DEFS[t].name, 'Build', srT('build', 36), () => buildDetail(t));
  for (const id of Object.keys(S.inv || {})) if (S.inv[id] > 0 && ITEMS[id]) add('Items', ITEMS[id].name, S.inv[id] > 1 ? `In the stash · ×${S.inv[id]}` : 'In the stash', `<span class="srI">${itemIcon(id)}</span>`, () => showInvItem(id));
  GUIDE_TXT.forEach(([t], i) => add('Guide', t, 'Guide', srT('moGuide', 36), () => { showGuide(); const r = $('ib').querySelector(`[data-topic="${i}"]`); if (r) r.click(); }));
  for (const k of Object.keys(S.fac || {})) if ((S.fac[k].msgs || []).length && FACTIONS[k]) add('Messages', FACTIONS[k].name, 'Messages', srT('moMsg', 36), () => showThread(k));
  for (const id of Object.keys(S.known || {})) if (EXP_DEFS[id]) add('Places', EXP_DEFS[id].name, 'On the map', srT('explore', 36), () => $('mExp').click());
  for (const [k, t, go] of SR_APPS()) if (!APP_BTN[k] || hasApp(k)) add('Apps', t, 'App', srT(k, 36), go);   /* 3D.406: only apps the town has */
  return o;
}
function srFind(q) {   /* names that start with it first, then a word that starts with it, then anywhere */
  q = q.trim().toLowerCase(); if (!q) return [];
  const sc = (t) => { t = t.toLowerCase(); return t.startsWith(q) ? 3 : t.split(/[\s\-']+/).some((w) => w.startsWith(q)) ? 2 : t.includes(q) ? 1 : 0; };
  return srIndex().map((x) => ({ ...x, s: sc(x.t) })).filter((x) => x.s).sort((a, b) => b.s - a.s || (a.k === 'People' ? -1 : b.k === 'People' ? 1 : 0));
}
function srRow(x, i, big) { return `<div class="srR${big ? ' big' : ''}" role="button" data-sr="${i}">${x.ic}<span class="t"><b>${esc(x.t)}</b><small>${esc(x.sub)}</small></span></div>`; }
function srRender() {
  const box = $('srBox'); if (!box) return; const q = $('srQ').value, R = $('srRes'); let L = [];
  if (!q.trim()) {   /* before typing: Suggestions, Needs you, Recent */
    const A = SR_APPS(), pick = ['people', 'build', 'moMsg', 'explore'].map((k) => A.find((a) => a[0] === k));
    const hurt = S.sv.filter((p) => p.hp <= 0 || p.bleed != null || p.hp < (p.max || 100) * .5).sort((a, b) => a.hp - b.hp).slice(0, 2);
    hurt.forEach((p) => L.push({ t: p.hp <= 0 || p.bleed != null ? `${p.name} is down` : `${p.name} is hurt`, sub: `Health ${Math.max(0, Math.round(p.hp))}/${Math.round(p.max || 100)}`, ic: `<span class="srF">${pplFace(p)}</span>`, go: () => swAct(p.id, 'find') }));
    const o = currentObjective(); if (o) { const m = /^Build an? (.+)$/i.exec(o.desc || ''), t = m && Object.keys(DEFS).find((k) => DEFS[k].name.toLowerCase() === m[1].toLowerCase());
      L.push({ t: o.desc || o.name, sub: 'Your mission', ic: srT(t ? 'build' : 'town', 36), go: () => (t ? buildDetail(t) : showGoals()) }); }
    const rec = (S.srRecent || []).slice(0, 4);
    R.innerHTML = `<div class="srH">Suggestions</div><div class="srApps">${pick.map(([k, t], i) => `<button class="srA" data-app="${i}">${srT(k, 56)}<span>${t}</span></button>`).join('')}</div>`
      + (L.length ? `<div class="srH">Needs you</div><div class="srC">${L.map((x, i) => srRow(x, i)).join('')}</div>` : '')
      + (rec.length ? `<div class="srH">Recent<button class="srClr" id="srClr">Clear</button></div><div class="srC">${rec.map((r) => `<div class="srR rec" role="button" data-rec="${esc(r)}"><span class="srM">${SR_MAG}</span><span class="t"><b>${esc(r)}</b></span></div>`).join('')}</div>` : '');
    R.querySelectorAll('[data-app]').forEach((e) => { e.onclick = () => { closeSearch(); pick[+e.dataset.app][2](); }; });
    R.querySelectorAll('[data-rec]').forEach((e) => { e.onclick = () => { $('srQ').value = e.dataset.rec; srRender(); }; });
    if ($('srClr')) $('srClr').onclick = () => { S.srRecent = []; srRender(); };
  } else {
    L = srFind(q).slice(0, 30);
    if (!L.length) R.innerHTML = `<div class="srNone">No results for “${esc(q.trim())}”</div>`;
    else { const top = L[0], g = {}; L.slice(1).forEach((x, i) => (g[x.k] = g[x.k] || []).push([x, i + 1]));
      R.innerHTML = `<div class="srH">Top hit</div><div class="srC">${srRow(top, 0, true)}</div>` + Object.entries(g).map(([k, a]) => `<div class="srH">${k}</div><div class="srC">${a.slice(0, 5).map(([x, i]) => srRow(x, i)).join('')}</div>`).join(''); }
  }
  R.querySelectorAll('[data-sr]').forEach((e) => { e.onclick = () => { const x = L[+e.dataset.sr]; if (!x) return; const qq = $('srQ').value.trim();
    if (qq) { S.srRecent = [qq].concat((S.srRecent || []).filter((r) => r.toLowerCase() !== qq.toLowerCase())).slice(0, 6); } closeSearch(); x.go(); }; });
}
function showSearch() {
  if (!phoneOn() || cardOpen()) return; endBuildMode(true); closeP(); closeCC(); let box = $('srBox'); if (box) box.remove();
  box = document.createElement('div'); box.id = 'srBox';
  box.innerHTML = `<div class="srDim"></div><div class="srIn"><div class="srTop"><label class="srF0">${SR_MAG}<input id="srQ" type="search" placeholder="Search the Haven" autocomplete="off" enterkeyhint="search" aria-label="Search"></label><button id="srX">Cancel</button></div><div id="srRes"></div></div>`;
  document.body.appendChild(box);
  $('srQ').oninput = srRender; $('srX').onclick = closeSearch; box.querySelector('.srDim').onclick = closeSearch;
  $('srQ').onkeydown = (e) => { if (e.key === 'Enter') { const f = $('srRes').querySelector('[data-sr]'); if (f) f.click(); } if (e.key === 'Escape') closeSearch(); };
  srRender(); setTimeout(() => { try { $('srQ').focus(); } catch (e) { /* no keyboard */ } }, 60);
}
function closeSearch() { const b = $('srBox'); if (b) { b.classList.add('out'); b.id = 'srBoxOut'; setTimeout(() => b.remove(), 180); } }
function srWire() {   /* the left of the strip opens Search (a tap or a pull down), like the right opens Control Center; and the pill above the dock */
  const st = $('stStrip'); if (st && !st.dataset.sr) { st.dataset.sr = 1; let y0 = null; const z = document.createElement('span'); z.className = 'stSR'; z.setAttribute('aria-label', 'Search'); z.setAttribute('role', 'button'); st.appendChild(z);
    z.addEventListener('pointerdown', (e) => { y0 = e.clientY; }); z.addEventListener('pointerup', () => { if (y0 != null) showSearch(); y0 = null; });
    window.addEventListener('pointermove', (e) => { if (y0 != null && e.clientY - y0 > 30) { y0 = null; showSearch(); } }); }
  let pill = $('srPill'); if (!pill) { pill = document.createElement('button'); pill.id = 'srPill'; pill.innerHTML = `${SR_MAG}<span>Search</span>`; pill.onclick = showSearch; document.body.appendChild(pill); }
  const nb = $('nBot'), busy = !!(nb && [...nb.children].some((e) => e.offsetParent && e.getBoundingClientRect().height > 4 && +getComputedStyle(e).opacity > .1));
  const dk = $('lmenu'); if (dk) { const t = dk.getBoundingClientRect().top; if (t > 0) pill.style.bottom = Math.round(innerHeight - t + 10) + 'px'; }   /* 10 px over the dock, whatever its size */
  pill.classList.toggle('hide', !!S.cut || busy || cardOpen() || !!$('infoPanel') && $('infoPanel').classList.contains('show') || !!sel || !!moving);
}
function holdWire() {   /* 0.45 s on a dock icon opens its shortcuts; the click that follows is swallowed. One listener on the page, wired once. */
  if (HOLD_ON) return; HOLD_ON = true; const H = { t: null, fired: false, x: 0, y: 0, id: null };
  const ids = ['mExp', 'mSurv', 'mTown', 'mGuide', 'mBuild'], btnOf = (e) => { const b = e.target && e.target.closest && e.target.closest('#lmenu .lm'); return b && ids.includes(b.id) ? b : null; };
  document.addEventListener('pointerdown', (e) => { const b = btnOf(e); if (!b || !phoneOn()) return; H.fired = false; H.x = e.clientX; H.y = e.clientY; H.id = b.id; clearTimeout(H.t); H.t = setTimeout(() => { H.fired = true; showHold(H.id); }, 450); }, true);
  const stop = () => clearTimeout(H.t); document.addEventListener('pointerup', stop, true); document.addEventListener('pointercancel', stop, true);
  document.addEventListener('pointermove', (e) => { if (H.t && Math.abs(e.clientX - H.x) + Math.abs(e.clientY - H.y) > 12) stop(); }, true);
  document.addEventListener('click', (e) => { if (H.fired && btnOf(e)) { H.fired = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', (e) => { if (btnOf(e)) e.preventDefault(); }, true);
}
function showSettings(back) {
  endBuildMode(true); closeP(); const m = window.SND ? SND.mode : 'off', ago = savedAtMs ? Math.round((Date.now() - savedAtMs) / 60000) : -1;
  const tg = (id, on, label, sub) => `<div class="setRow"><span class="moT"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><button class="tgl${on ? ' on' : ''}" id="${id}" role="switch" aria-checked="${on}" aria-label="${label}"></button></div>`;
  if (phoneOn()) {
    const ch = `<i class="phChv">${phG('ch', 14)}</i>`, sec = (t) => `<div class="phSec">${t}</div>`, grp = (x) => `<div class="phCard">${x}</div>`;
    const sw = (id, on, ic, col, label, sub) => `<div class="phR${sub ? ' tall' : ''}">${phSI(ic, col)}<span class="tx"><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><button class="tgl${on ? ' on' : ''}" id="${id}" role="switch" aria-checked="${on}" aria-label="${label}"></button></div>`;
    const go = (id, ic, col, label, val) => `<div class="phR" id="${id}" role="button">${phSI(ic, col)}<span class="k">${label}</span><span class="v">${val || ''}</span>${ch}</div>`;
    $('ib').innerHTML = `<div class="phSet">`
      + grp(`<div class="phR tall">${phSI('save', '#3fae7c')}<span class="tx"><b>Save game</b><small>${ago < 0 ? 'Saves on its own as you play' : ago === 0 ? 'Saved just now' : `Saved ${ago} min ago`}</small></span><button class="act go phMini" id="stSave">Save</button></div>`)
      + sec('Sound') + grp(sw('stMusic', m === 'all', 'music', '#e0457b', 'Music') + (window.SND && SND.setDayMusic ? `<div class="phR tall" id="stDayMus" role="button">${phSI('tune', '#b0508f')}<span class="tx"><b>Day music</b><small>${DAYMUS[SND.dayMusic] ? DAYMUS[SND.dayMusic][1] : ''}</small></span><span class="v">${DAYMUS[SND.dayMusic] ? DAYMUS[SND.dayMusic][0] : 'Mix'}</span>${ch}</div>` : '') + sw('stSfx', m !== 'off', 'sfx', '#e0683a', 'Sound effects'))
      + sec('Game') + grp(`<div class="phR">${phSI('face', '#d9483b')}<span class="k">First name</span><input id="stMe" class="stMe" maxlength="18" placeholder="Your name" autocomplete="off" enterkeyhint="done" aria-label="Your name" value="${esc(meName())}"></div><div class="phR">${phSI('face', '#d9483b')}<span class="k">Last name</span><input id="stMeL" class="stMe" maxlength="18" placeholder="Last name" autocomplete="off" enterkeyhint="done" aria-label="Last name" value="${esc(OPTS.meLast || '')}"></div>` + sw('stSwear', OPTS.swear !== false, 'chat', '#8d6fe0', 'Swearing in chat', 'Off shows it as f**k') + sw('stAdv', OPTS.advisor, 'tips', '#e0a52e', 'Advisor tips') + sw('stSlow', OPTS.fightSlow, 'slow', '#3d8fe0', 'Normal speed in fights', 'Drops to 1× when a fight starts') + sw('stStick', stickOn(), 'stick', '#3d8fe0', 'Stick in fights'))
      + sec('Look') + grp(sw('stPics', OPTS.pics !== false, 'face', '#2fa5a0', 'Survivor pictures', 'Off shows the first letter of their name') + sw('stLook', true, 'phone', '#6b7686', 'Phone look', 'Off shows the old look')
        + sw('stLights', OPTS.nightLights, 'moon', '#4a5bb0', 'Night lights', 'Off runs faster on older phones')
        + sw('stBlood', OPTS.blood !== false, 'drop', '#a8322b', 'Blood', 'Where someone is hit, until morning')
        + ($('btnInk') ? sw('stInk', $('btnInk').style.opacity !== '.45', 'ink', '#5a6a3a', 'Ink outlines', 'Dark outlines around people and zombies') : '') + ($('btnInk') ? sw('stThinInk', OPTS.thinInk === true, 'ink', '#7a8a5a', 'Thinner outlines', 'Half as thick and a little lighter') : '') + (window.ZH3D && ZH3D.trackPanel ? sw('stTrack', !!(ZH3D.track && ZH3D.track.on), 'track', '#a0564a', 'Animation tracker', 'Shows what each survivor is doing and flags sliding') : ''))
      + (testTown() ? sec('Test town') + grp(go('stTT', 'tune', '#8a6fd0', 'Test town tools')) : '')   /* 3D.424 W274 step 3 */
      + sec('Help') + grp(go('stLog', 'log', '#6b7686', 'Event log') + go('stHow', 'help', '#3d8fe0', 'How to play') + go('stMenu', 'home', '#6b7686', 'Main menu'))
      + `<div class="phFootN">Music: instrument samples from the FluidR3 GM sound font by Frank Wen (CC BY 3.0); percussion from the Versilian Community Sample Library (CC0). A woman's hurt voice: "Female Gruntwork - 1" by PlumpDev (CC BY-SA 4.0). Breaking glass: cmusounddesign, Tomlija and lsprice on Freesound (CC BY 3.0). Other recorded sounds: CC0.</div><button class="act go phWide" id="stResume">Resume</button></div>`;
  } else
  $('ib').innerHTML = `<div class="setRow"><span class="moT"><b>Save game</b><small>${ago < 0 ? 'Saves on its own as you play' : ago === 0 ? 'Saved just now' : `Saved ${ago} min ago`}</small></span><button class="act go" id="stSave">Save</button></div>`
    + tg('stMusic', m === 'all', 'Music') + (window.SND && SND.setDayMusic ? `<div class="setRow"><span class="moT"><b>Day music</b><small>${DAYMUS[SND.dayMusic] ? DAYMUS[SND.dayMusic][1] : ''}</small></span><button class="act" id="stDayMus">${DAYMUS[SND.dayMusic] ? DAYMUS[SND.dayMusic][0] : 'Mix'}</button></div>` : '') + tg('stSfx', m !== 'off', 'Sound effects')
    + `<button class="setRow link" id="stLog"><span class="moT"><b>Event log</b></span><span class="moA">›</span></button>`
    + `<div class="setRow"><span class="moT"><b>Your name</b><small>The others call you by it</small></span><input id="stMe" class="stMe" maxlength="18" placeholder="Your name" autocomplete="off" aria-label="Your name" value="${esc(meName())}"></div>` + tg('stSwear', OPTS.swear !== false, 'Swearing in chat', 'Off shows it as f**k') + tg('stAdv', OPTS.advisor, 'Advisor tips') + tg('stSlow', OPTS.fightSlow, 'Normal speed in fights', 'Drops to 1× when a fight starts') + tg('stStick', stickOn(), 'Stick in fights', '')
    + (OPTS.look !== 'glass' ? tg('stPics', OPTS.pics !== false, 'Survivor pictures', 'Show each person\'s picture in lists. Off shows the first letter of their name') : '')
    + tg('stBlood', OPTS.blood !== false, 'Blood', 'On the ground where someone is hit, until morning')
    + tg('stLook', OPTS.look !== 'glass', 'Phone look', 'Off shows the old look')
    + ($('btnInk') ? tg('stInk', $('btnInk').style.opacity !== '.45', 'Ink outlines', 'Dark outlines around people and zombies') : '')
    + ($('btnInk') ? tg('stThinInk', OPTS.thinInk === true, 'Thinner outlines', 'Half as thick and a little lighter') : '')
    + (window.ZH3D && ZH3D.trackPanel ? tg('stTrack', !!(ZH3D.track && ZH3D.track.on), 'Animation tracker', 'Shows what each survivor is doing') : '')
    + (testTown() ? `<button class="setRow link" id="stTT"><span class="moT"><b>Test town tools</b></span><span class="moA">›</span></button>` : '')   /* 3D.424 */
    + `<button class="setRow link" id="stHow"><span class="moT"><b>How to play</b></span><span class="moA">›</span></button>`
    + `<div class="sm" style="margin-top:10px;opacity:.7">Music: instrument samples from the FluidR3 GM sound font by Frank Wen (CC BY 3.0); percussion from the Versilian Community Sample Library (CC0). A woman's hurt voice: "Female Gruntwork - 1" by PlumpDev (CC BY-SA 4.0). Breaking glass: cmusounddesign, Tomlija and lsprice on Freesound (CC BY 3.0). Other recorded sounds: CC0.</div>`
    + `<div class="setFoot"><button class="act" id="stMenu">Main menu</button><button class="act go" id="stResume">Resume</button></div>`;
  const re = () => showSettings(back), snd = (mode) => { if (!window.SND) return; SND.unlock(); SND.setMode(mode); re(); };
  $('stSave').onclick = () => { if (saveGame()) { banner('💾 SAVED'); re(); } else say(saveBlocked ? 'This tab is not saving (see the alert).' : 'Saving failed: see the alert.'); };
  if ($('stDayMus')) $('stDayMus').onclick = () => { const k = Object.keys(DAYMUS), n = k[(k.indexOf(SND.dayMusic) + 1) % k.length]; SND.setDayMusic(n); SND.unlock(); re(); };
  $('ib').querySelectorAll('.setRow, .phSet .phR').forEach((r) => { const t = r.querySelector('.tgl'); if (t) { r.style.cursor = 'pointer'; r.onclick = (e) => { if (!e.target.closest('.tgl')) t.click(); }; } });   /* 3D.268 (W202, U48): tapping a setting's words flips its switch */
  $('stMusic').onclick = () => snd(m === 'all' ? 'sfx' : 'all'); $('stSfx').onclick = () => snd(m === 'off' ? 'sfx' : 'off');
  if ($('stTT')) $('stTT').onclick = () => { closeP(); ttSheet('tools'); };   /* 3D.424 */
  $('stLog').onclick = () => { showLog(); panelBack = re; $('pBack').style.display = 'block'; };
  { const me = $('stMe'); if (me) { const keep = () => { const v = (me.value || '').trim().replace(/[<>{}]/g, '').slice(0, 18); if (v && v !== meName()) { OPTS.me = v; OPTS.meAsked = 1; saveOpts(); } me.value = meName(); }; me.onchange = keep; me.onblur = keep; me.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') me.blur(); }; } } { const ml = $('stMeL'); if (ml) { const keepL = () => { OPTS.meLast = (ml.value || '').trim().replace(/[<>{}]/g, '').slice(0, 18); saveOpts(); }; ml.onchange = keepL; ml.onblur = keepL; ml.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') ml.blur(); }; } }   /* owner, 21 Dec: the player's name, changed here (kept when left empty) */
  $('stSwear').onclick = () => { OPTS.swear = OPTS.swear === false; saveOpts(); re(); };
  $('stAdv').onclick = () => { OPTS.advisor = !OPTS.advisor; saveOpts(); advisorUpdate(); re(); }; $('stSlow').onclick = () => { fightSlowSet(!OPTS.fightSlow); re(); }; $('stStick').onclick = () => { stickSet(!stickOn()); re(); };
  if ($('stPics')) $('stPics').onclick = () => { OPTS.pics = OPTS.pics === false; saveOpts(); re(); };   /* 3D.335 */
  $('stLook').onclick = () => { OPTS.look = OPTS.look !== 'glass' ? 'glass' : 'phone'; saveOpts(); applyLook(); re(); };   /* 3D.317; on by default from 3D.333 */
  if ($('stLights')) $('stLights').onclick = () => { OPTS.nightLights = !OPTS.nightLights; saveOpts(); re(); };
  if ($('stBlood')) $('stBlood').onclick = () => { OPTS.blood = OPTS.blood === false; saveOpts(); re(); };   /* W307 step 3 (3D.557): blood on the ground, a switch to turn it off */   /* 3D.368: moved here from the Event log */
  if ($('stInk')) $('stInk').onclick = () => { $('btnInk').click(); re(); };
  if ($('stThinInk')) $('stThinInk').onclick = () => { OPTS.thinInk = OPTS.thinInk !== true; saveOpts(); re(); };   /* owner 23 Dec ("Let me do thinner line as a setting option so I can switch it on and off later"): off by default, shows at once */
  if ($('stTrack')) $('stTrack').onclick = () => { ZH3D.trackPanel(!ZH3D.track.on); re(); };   /* 3D.58 */
  $('stHow').onclick = () => { showGuide(); panelBack = re; $('pBack').style.display = 'block'; };
  $('stMenu').onclick = () => { closeP(); if (!titleOn) backToTitle(); }; $('stResume').onclick = closeP;
  showPanel(phoneOn() ? 'Settings' : 'SETTINGS', back);
}
let shotAt = 0;
/* overnight save check (20 Dec): the new game's choices (zhNewOpts, zhNewName) and the legacy (zhLegacy) were deleted as the page read them, but nothing
   saves during the opening, so closing the app then started a plain default town and the legacy was gone for good. They go after the first save. */
const NEW_KEYS = new Set();
/* 24 Dec bug hunt: until init() has loaded the town (or started a new one) S is an empty Day 1 town. Closing or hiding the page in that moment
   (the menu pictures still loading, before the title is up) saved that empty town over the slot and over its day backup. No save before townIn. */
let townIn = false, townAt = 0;
/* 24 Dec, save safety: which save this page may write over. slotMark is the save it opened (or wrote last), told by its length, start (sid) and end (time).
   A save in the slot that is not that one was made by another page: this page never writes over it. Before, only the browser's "storage" message told, and it
   went wrong both ways: after a reload the old page's last save often arrived late and the new page stopped saving; a tab that slept through the message wrote
   its old town over the newer one; and a slot that could not be read at the start got a new Day 1 town. Check: tools/qa/save_owner_check.js. */
const NO_STORE = 'the browser blocked storage (private browsing?)'; let slotMark = null; const markOf = (raw) => (raw == null ? null : raw.length + raw.slice(0, 24) + raw.slice(-40));
function slotCheck() {   /* '' the slot is ours (or empty), 'tab' another page saved here, 'read' our town could not be read when the game opened, 'blocked' it cannot be read now */
  let raw; try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { return 'blocked'; }
  if (SLOT_UNREAD && slotMark === '?') { try { if (SLOT_KEYS.some((k) => localStorage.getItem(k) != null)) return 'read'; } catch (e) { return 'blocked'; } }   /* which town was open could not be read: any town here may be the one */
  if (raw == null && slotMark === '?') { try { return localStorage.getItem(BAK(SAVE_KEY)) == null ? '' : 'read'; } catch (e) { return 'blocked'; } }   /* only the day backup is there, and it was not readable: that is the town */
  return raw == null || markOf(raw) === slotMark ? '' : slotMark === '?' ? 'read' : 'tab';
}
let leaving = false;   /* the page is going away: the browser ignores a reload now, and it can come back (Back button) */
function slotLost(kind) {   /* stop saving here. In the first 10 seconds nothing has been played yet: open the right save by itself, once a minute at most */
  if (saveBlocked) return; const fresh = Date.now() - townAt < 10000; let go = false;
  if (saveErr) { saveErr = ''; renderAlerts(); }   /* one alert, the true one */
  if (fresh && !leaving) try { go = Date.now() - (+sessionStorage.getItem('zhReopen') || 0) > 60000; if (go) sessionStorage.setItem('zhReopen', String(Date.now())); } catch (e) { go = false; }
  if (go) { saveBlocked = kind; location.reload(); } else blockSaves(kind);
}
function slotWatch() { if (!townIn || titleOn || ZOO || saveBlocked) return; const k = slotCheck(); if (k === 'blocked') { if (slotMark === '?') saveFail(NO_STORE); } else if (k) slotLost(k); }
/* the same hunt: the time away is credited 1.2 s after a load. A save before that (or a second one while hidden) was stamped "now" and the hours away
   were gone. Until they are credited, a save keeps the time they started from. */
let awayFrom = 0; const saveStamp = () => awayFrom || hiddenAt || Date.now();
/* one place gives the hours since awayFrom (the 1.2 s timer, or coming back before it ran), so no hour counts twice */
function creditAway() { if (!awayFrom) return; const now = Date.now(), ms = now - awayFrom; awayFrom = 0; if (hiddenAt) hiddenAt = now; awayCredit(ms); }
/* save safety, second build: one stray link (somebody's note that points at a person, a building or a zombie) made packing fail, and nothing was saved from then on.
   Then the town is packed once more with such links left out, and everything else is kept. */
function packSafe() {
  const live = new Set([...S.sv, ...world.buildings, ...(S.z || []), ...world.walls.values()]), real = JSON.stringify;
  JSON.stringify = (v) => { const up = []; return real(v, function (k, x) { while (up.length && up[up.length - 1] !== this) up.pop(); if (x && typeof x === 'object') { if (live.has(x) || up.includes(x)) return undefined; up.push(x); } return x; }); };
  try { return serialize(); } finally { JSON.stringify = real; }
}
function saveGame(force) {
  if (ZOO || rwStage || rwTown()) return;   /* the Review page's town and stage are never saved (26c) */   /* 3D.32 the test page never touches your saves */
  if (!townIn || titleOn || saveBlocked) return false;
  if ((GT && !GT.real) || LT || (SLT && !SLT.real) || (TK && !TK.real)) return false;   /* the gun truck test is never saved */
  if (S.cut) return false;   /* 3D.102 never save half-way through the opening cutscene (the camp is not up yet) */
  { const k = slotCheck(); if (k === 'blocked') { saveFail(NO_STORE); return false; } if (k) { slotLost(k); return false; } }
  S.savedAt = saveStamp(); let data; try { data = serialize(); } catch (e) { try { data = packSafe(); } catch (x) { saveFail('the town could not be packed (' + e.message + ')'); return false; } }
  let r = writeKey(SAVE_KEY, data); if (r !== true) { dropShots(); r = writeKey(SAVE_KEY, data); }   /* the menu pictures go first */
  if (r !== true) { const bak = readKey(BAK(SAVE_KEY)); try { localStorage.removeItem(BAD(SAVE_KEY)); localStorage.removeItem(BAK(SAVE_KEY)); } catch (e) { /* ignore */ } r = writeKey(SAVE_KEY, data); if (r !== true && bak) writeKey(BAK(SAVE_KEY), bak); }   /* no room even so: the day backup goes back, it can be the only good copy */
  if (r !== true && S.sh && !S.sh.practice) { try { const d = JSON.parse(data); if (d.S.shSnap) { delete d.S.shSnap; const small = JSON.stringify(d); r = writeKey(SAVE_KEY, small); if (r === true) data = small; } } catch (e) { /* the message below */ } }   /* 27 Dec: no room for the fight itself: the town is saved without it, and after a load the squad is home */
  if (r !== true) { saveFail(/quota/i.test(r.name + r.message) ? 'the browser storage is full' : 'the browser blocked storage (private browsing?)'); return false; }
  slotMark = markOf(data); if (saveErr) { saveErr = ''; renderAlerts(); }
  if (NEW_KEYS.size) { for (const k of NEW_KEYS) { try { localStorage.removeItem(k); } catch (x) { /* ignore */ } } NEW_KEYS.clear(); }
  S.lastSave = tick; savedAtMs = Date.now(); if (S.bakDay !== S.day && (writeKey(BAK(SAVE_KEY), data) === true || (bakTry !== S.day && (bakTry = S.day, dropShots(), writeKey(BAK(SAVE_KEY), data) === true)))) S.bakDay = S.day;   /* first save of each day becomes the backup */
  if (phoneOn() && window.ZH3D && ZH3D.townShot && (force || (typeof document !== 'undefined' && document.hidden && Date.now() - shotAt > 5000))) { for (const w of [860, 480]) { const u = ZH3D.townShot(w); if (!u) break; try { localStorage.setItem(SAVE_KEY + '_shot', u); shotAt = Date.now(); break; } catch (e) { /* no room: the smaller picture, or the lock screen keeps the title's town */ } } }   /* 3D.408: the lock screen's wallpaper. Owner, 22 Dec ("one and two": fix the stutter): taken only when the game goes to the background or back to the title, no longer by the autosave once a minute inside a game step (a full extra 3D render and a JPEG: 380 ms to 1 s with a big horde) */
  return true;
}
function saveFail(why) { const first = !saveErr; saveErr = why; if (first) note('critical', `Saving failed: ${why}`, { key: 'savefail', icon: '💾', live: () => !!saveErr, dyn: () => `Saving failed: ${saveErr}. Export a backup now.`, acts: [{ label: 'Backup', fn: () => showBackup() }] }); }
function blockSaves(kind, gone) {   /* gone: the town was deleted in another tab */
  if (saveBlocked) return; saveBlocked = kind;
  if (kind === 'tab' || kind === 'read') {   /* the alert's strip shows for 3 seconds, and a tab in the background or a scene hid it: a card holds the game until it is answered, in front of any other card */
    eventQueue.unshift({ title: '💾 NOT SAVING HERE', text: gone ? 'This town was deleted in another tab or window, so nothing you do here will be kept.' : kind === 'tab' ? 'This town was opened in another tab or window, and that one has a newer save. <b>Your town is safe</b>, but nothing you do here will be kept.' : 'Your saved town could not be read when the game opened. <b>Your town is safe</b>, but this one is not being saved.', buttons: gone ? [{ label: 'MAIN SCREEN', rec: true, fn: () => { location.href = location.pathname; } }, { label: 'LOOK AROUND' }] : [{ label: 'RELOAD', rec: true, fn: () => location.reload() }, { label: 'LOOK AROUND' }] }); setTimeout(nextEventPopup, 0); }
  if (kind === 'tab') note('critical', gone ? 'This town was deleted in another tab: this tab stopped saving' : 'This town was opened in another tab: this tab stopped saving', { key: 'savetab', icon: '💾', live: () => saveBlocked === 'tab', acts: [{ label: 'Reload', fn: () => location.reload() }] });
  if (kind === 'read') note('critical', 'Your saved town could not be read when the game opened. It is safe, and this one is not being saved', { key: 'savetab', icon: '💾', live: () => saveBlocked === 'read', acts: [{ label: 'Reload', fn: () => location.reload() }] });
}
window.addEventListener('storage', (e) => {   /* another tab wrote (or deleted) this slot: stop saving here so the two never overwrite each other */
  if (titleOn || saveBlocked || !townIn || e.key !== SAVE_KEY) return; if (e.newValue === null && slotMark && readKey(SAVE_KEY) === null) blockSaves('tab', true); else slotWatch();   /* the message can come late, from the page before this one: what is in the slot now decides */
});
const OLD_JOB = { Paramedic: 'Medic', SWAT: 'Police Officer' };   /* 3D.77: the Mechanic is back */   /* 3D.67: retired professions in old saves */
function relinkSurvivor(s) {
  if (OLD_JOB[s.job]) { s.job = OLD_JOB[s.job]; }
  if (!s.last) s.last = pickLast();   /* V3D.17 */
  if ((s.eq) && s.eq.weapon === 'pipe') s.eq.weapon = null;   /* V3D.15: the old default pipe goes; equipment is shown only when given */
  if (!s.st) s.st = rollStats(s.job, s.l); if (!s.tp) s.tp = {}; if (!s.eq) { const nm = s.weapon && s.weapon[0], id = Object.keys(ITEMS).find((k) => ITEMS[k].name === nm) || 'pipe'; s.eq = { weapon: id, armor: null, acc: null }; } delete s.weapon;   /* V2.14 save upgrade: stats + gear slots */
  if (!s.cls) { s.cls = { [s.job]: { l: s.l || 1, xp: s.mastery || 0 } }; } if (!s.skills) s.skills = []; learnSkills(s, true); syncClass(s); { const m = baseMax(s); if (!Number.isFinite(s.max)) { s.max = m; s.hp = Math.min(s.hp, m); } if (m > s.max) { if (s.hp > 0) s.hp += m - s.max; s.max = m; } }   /* 3D.259 bug B19: someone down (0 health) stays down when the town is loaded */   /* V2.12 save upgrade: class levels + earned skills */
  if (!TRAITS[s.trait]) { s.trait = rollTrait(s); const m = baseMax(s); if (m > s.max) { s.hp += m - s.max; s.max = m; } }   /* V2.43 save upgrade: everyone gets a personality */
  s.post = null; s.target = s.facility = s.rescuer = s.rescuing = s.carrying = null; s.path = null; s.moving = false; s.why = s.why || 'Back from a break'; s.purpose = null; s.idleBubble = '';
  const onErrand = s.errand != null && (S.errands || []).some((e) => e.id === s.errand) && (s.mode === 'errand' || s.mode === 'away');   /* overnight save check: a load used to call everyone off an errand, and the errand then ended with nobody (the scout came back with nothing) */
  if (s.hp <= 0) s.mode = 'down'; else if (!onErrand && !['free', 'wait', 'down', 'hospital', 'postCombat'].includes(s.mode)) { s.mode = 'free'; s.stateTicks = 80; s.activity = null; s.dest = null; }
  if (s.haul) { S[s.haul.r] = (S[s.haul.r] || 0) + s.haul.n; s.haul = null; } else if (s.carriedLoot && s.carryAmt > 0 && RES_ICON[s.carriedLoot]) { const k = s.carriedLoot; S[k] = Math.max(S[k] || 0, Math.min(resCap(k), (S[k] || 0) + s.carryAmt)); }   /* 24 Dec bug hunt: what a gatherer was bringing home vanished at a load */ s.carriedLoot = null; s.carryAmt = 0; s.gjob = null; s.hammerJob = null; s.gatherAt = null;   /* V3D.23 */
  if (s.mode === 'postCombat') { s.mode = 'free'; s.stateTicks = 40; } if (!s.id) s.id = ++S.seq;
  if (s.founder) s.resident = true;   /* 3D.618: the four were asked "wants to stay for good" in older towns */
  if (s.requested && !s.resident) { s.requested = false; s.askDay = s.askDay || S.day || 1; /* they have asked: the button on their page stays (stayAsk) */ }   /* overnight save check: the waiting "can I stay?" card is not saved, so they ask again (they never did) */
}
/* V2.42: try the slot, then its day backup; only a slot with no save at all falls back to the pre-V2.6 keys. A save that fails to load is copied aside and the slot is
   locked against autosave, so a bug or a damaged file can never be replaced by a fresh town. */
const S_INIT = JSON.stringify(S), ROADS_INIT = [...world.roads];
function resetState() { ctReset(); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, JSON.parse(S_INIT)); world.roads = new Set(ROADS_INIT); world.buildings = []; world.walls = new Wd.KMap(); world.edges = new Wd.EMap(); world.traps = new Map(); Wd.setTerritory(0); if (EDGE_Q) S.edgeWalls = true; Wd.bump(world); }
/* the copy that would not open is put aside before the day backup is played on. No room: the menu pictures go first; still no room: this town does not save, so the copy stays where it is */
let bakTry = 0;   /* the day the pictures last made room for the day backup: once a day is enough */
const dropShots = () => { for (const k of SLOT_KEYS) { try { localStorage.removeItem(k + '_shot'); } catch (e) { /* ignore */ } } };
let badHere = false;   /* no room to put it aside: the damaged copy is still in the slot */
function keepBad(raw) {
  if (writeKey(BAD(SAVE_KEY), raw) === true) return true; dropShots();
  return writeKey(BAD(SAVE_KEY), raw) === true;
}
function loadGame() {
  ctReset();
  const tries = [[SAVE_KEY, 'main'], [BAK(SAVE_KEY), 'bak']]; /* V3D.22: no carry-over from the scrap-only saves */
  let had = false, failedMain = null, noRead = false; const texts = {};   /* each copy is read once: what is loaded is what slotMark describes. Any copy that cannot be read ('?') means a later save must not go over it */
  for (const [key] of tries) { try { texts[key] = localStorage.getItem(key); } catch (e) { texts[key] = null; if (key === SAVE_KEY || !texts[SAVE_KEY]) noRead = true; } }
  slotMark = noRead || SLOT_UNREAD ? '?' : markOf(texts[SAVE_KEY]);
  for (const [key, kind] of tries) {
    const raw = texts[key]; if (!raw) continue; if ((kind === 'prev' || kind === 'legacy') && had) break; had = true;
    const d = applySave(raw, kind === 'legacy', kind === 'prev', true); if (d) { loadedFrom = kind; if (kind === 'bak' && failedMain && !keepBad(failedMain)) { badHere = true; blockSaves('load'); } return d; }
    if (kind === 'main') failedMain = raw; resetState();
  }
  for (const [key, kind] of had ? tries : []) { const raw = lastTry(texts[key]), d = raw && applySave(raw, false, false); if (d) { loadedFrom = kind; if (failedMain && !keepBad(failedMain) && kind === 'bak') { badHere = true; blockSaves('load'); } return d; } if (raw) resetState(); }   /* no whole copy with a good day: the town opens mended, on the best guess of its day */
  if (had) { if (failedMain) writeKey(BAD(SAVE_KEY), failedMain); blockSaves('load'); }
  return false;
}
function validSave(d, legacy) { return !!(d && typeof d.S === 'object' && d.S && (legacy || (Array.isArray(d.sv) && d.sv.every((q) => q && typeof q === 'object') && Array.isArray(d.buildings || []) && (d.S.day === undefined || (Number.isFinite(d.S.day) && d.S.day >= 0))))); }   /* 24 Dec bug hunt: a save whose day is broken crashed after it loaded: its day backup is used instead */
/* 24 Dec bug hunt: one broken value (a number saved as null, a list that is not one) loaded and then crashed the game or spread. It is put right here, the town is kept. */
function dayFix(raw) {   /* a save that is whole except for its day: the same save with the day it last noted (its last day backup, or its goals), or null */
  try { const d = typeof raw === 'string' ? JSON.parse(raw) : raw; if (!d || !d.S || validSave(d, false)) return null; const D = d.S, g = [parseFloat(D.day), D.bakDay, D.goals && D.goals.day].find((v) => Number.isFinite(v) && v >= 1); D.day = Math.floor(g || 1); return validSave(d, false) ? JSON.stringify(d) : null; } catch (e) { return null; }
}
/* no whole copy to open: this one without its empty people (at home or on a trip), and with a good day */
function lastTry(raw) {
  try { const d = JSON.parse(raw), o = (v) => v && typeof v === 'object', T = d.S.trip; if (Array.isArray(d.sv) && d.sv.some(o)) d.sv = d.sv.filter(o); if (o(T)) T.members = Array.isArray(T.members) ? T.members.filter(o) : []; return dayFix(d) || JSON.stringify(d); } catch (e) { return raw; }
}
/* something the player made is gone from this save, and the day backup may still have it */
function lostPart(d) {
  const o = (v) => v && typeof v === 'object', bad = (v) => v !== undefined && !(Array.isArray(v) && v.every(o));
  return bad(d.buildings) || (d.buildings || []).some((b) => typeof b.type !== 'string') || bad(d.S.kids) || ['walls', 'edges', 'traps', 'roads'].some((k) => d[k] !== undefined && !Array.isArray(d[k]));
}
function mendAll(d) {   /* save safety, second build: one empty entry in a list (a trap, a wall, a bag, a child, a building site), or a person without a place or health, crashed the game after the load or sent the player back to yesterday's backup */
  const o = (v) => v && typeof v === 'object', D = d.S;
  if (d.roads === null) delete d.roads;
  for (const k of ['roads', 'walls', 'edges', 'traps', 'buildings']) if (d[k] !== undefined) d[k] = Array.isArray(d[k]) ? d[k].filter((v) => (k === 'roads' ? v != null : k === 'buildings' ? o(v) && typeof v.type === 'string' : Array.isArray(v))) : [];
  for (const k of ['kids', 'bags', 'log', 'posts', 'banners', 'pets', 'fallen', 'bodies', 'errands', 'mods']) if (k in D && !Array.isArray(D[k])) delete D[k];
  for (const k of ['intro', 'inv', 'tut', 'lesK']) if (k in D && (!o(D[k]) || Array.isArray(D[k]))) delete D[k];
  for (const k of ['kids', 'bags', 'sites', 'tripUse', 'posts', 'bodies', 'pets', 'errands', 'fallen', 'log', 'banners', 'leads']) if (Array.isArray(D[k])) D[k] = D[k].filter((v) => v != null);
  for (const k of D.kids || []) if (!Array.isArray(k.parents)) k.parents = [];
  if (Array.isArray(D.sites)) D.sites = D.sites.map(oneTile);
  if (Array.isArray(D.sites)) for (const j of D.sites) for (const k of ['need', 'got', 'inb']) if (!o(j[k])) j[k] = {};
  if (D.trader && (!D.trader.w || !Number.isFinite(D.trader.w.x) || !Number.isFinite(D.trader.w.y))) D.trader = null;
  if (D.guide === null) delete D.guide;
  if (o(D.fac)) for (const k of Object.keys(D.fac)) if (!o(D.fac[k])) delete D.fac[k];
  for (const q of d.sv || []) { if (q.mLog != null) q.mLog = Array.isArray(q.mLog) ? q.mLog.filter(o) : []; if (q.pers && !(o(q.pers.d) && Array.isArray(q.pers.likes) && Array.isArray(q.pers.habits))) delete q.pers;   /* made again, the same: it comes from the person */ if (typeof q.name !== 'string') q.name = 'Sam'; if (!q.w || !Number.isFinite(q.w.x) || !Number.isFinite(q.w.y)) q.w = tc(7 + OFF, 10 + OFF); if (!Number.isFinite(q.max) && q.max !== undefined) delete q.max; if (!Number.isFinite(q.hp)) q.hp = Number.isFinite(q.max) ? q.max : 100; }
}
function mendSave(D) {
  for (const k of ['food', 'water', 'mat', 'meds', 'wood']) if (!Number.isFinite(D[k]) && (k in D || k === 'meds')) D[k] = Number.isFinite(parseFloat(D[k])) ? parseFloat(D[k]) : 0;
  if ('hour' in D && !Number.isFinite(D.hour)) D.hour = 8;
  if (D.weather != null && (typeof D.weather !== 'object' || typeof D.weather.kind !== 'string')) D.weather = null;
  for (const k of ['leads', 'sites']) if (k in D && !Array.isArray(D[k])) delete D[k];
  if (D.lvUp != null && (typeof D.lvUp !== 'object' || !Number.isFinite(D.lvUp.to))) D.lvUp = null;
  if (D.lq != null && (typeof D.lq !== 'object' || !Number.isFinite(D.lq.to) || !Number.isFinite(D.lq.ev) || !['must', 'done', 'base'].every((k) => D.lq[k] && typeof D.lq[k] === 'object'))) delete D.lq; else if (D.lq && 'alt' in D.lq && (!D.lq.alt || typeof D.lq.alt !== 'object')) delete D.lq.alt;
  if ('dc' in D && (!D.dc || typeof D.dc !== 'object' || Array.isArray(D.dc))) delete D.dc; if ('lvGifts' in D && !Array.isArray(D.lvGifts)) delete D.lvGifts;
  for (const k of ['trn', 'civ']) if (k in D && (!D[k] || typeof D[k] !== 'object' || Array.isArray(D[k]))) delete D[k]; if ('lvOld' in D && !Number.isFinite(D.lvOld)) delete D.lvOld;
}
/* and no save without its ID counter gives a new person an ID that is taken */
function mendSeq() { const L = (v) => (Array.isArray(v) ? v : []), ids = [...L(S.sv), ...trkRide(), ...L(S.trip && S.trip.members), ...L(S.shHome), ...L(S.bodies), ...L(S.kids)].map((q) => q && +q.id).filter(Number.isFinite); S.seq = Math.max(Number.isFinite(S.seq) ? S.seq : 0, ...ids); }
/* 3D.101: a save from before the map grew: move everything OFF tiles east and south (every {x, y} point, "x,y" keys, road, wall and
   trap rows); the camera recentres. */
function shiftSave(d) {
  const sk = (k) => (/^-?\d+,-?\d+$/.test(k) ? k.split(',').map((v) => +v + OFF).join(',') : k);
  const walk = (o) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach(walk); return; } if (typeof o.x === 'number' && typeof o.y === 'number') { o.x += OFF; o.y += OFF; } for (const [k, v] of Object.entries(o)) if (k !== 'cam') walk(v); };
  walk(d.S); walk(d.sv); walk(d.buildings);
  if (d.S.nodes) d.S.nodes = Object.fromEntries(Object.entries(d.S.nodes).map(([k, v]) => [sk(k), v]));
  d.roads = (d.roads || []).map((r) => (Array.isArray(r) ? [r[0] + OFF, r[1] + OFF] : sk(r)));
  d.walls = (d.walls || []).map((w) => [w[0] + OFF, w[1] + OFF, ...w.slice(2)]); d.edges = (d.edges || []).map((e) => [e[0] + OFF, e[1] + OFF, ...e.slice(2)]); d.traps = (d.traps || []).map((t) => [t[0] + OFF, t[1] + OFF, ...t.slice(2)]);
  delete d.cam; delete d.S.cam; d.S.mapOff = OFF;
}
function applySave(raw, legacy, prev, whole) {   /* whole: not if a child, a building or a whole list of walls is missing from it (loadGame looks at the day backup first) */
  try {
    const d = JSON.parse(raw); if (!validSave(d, legacy) || (whole && lostPart(d))) return false; if (!legacy) { mendAll(d); mendSave(d.S); }
    if (!legacy && d.S && !d.S.mapOff) shiftSave(d);
    if (legacy) {   // V2.4 saves stored positions in screen-ish pixels (TW≈42, TH≈0.4TW); convert to tile units and clamp. Buildings were already tile based.
      Object.assign(S, d.S); S.sv = (d.S.sv || []).map((s) => { const a = (s.w?.x || 0) / 21, b = (s.w?.y || 0) / 8.4; const x = Math.max(0.5, Math.min(COLS - .5, (a + b) / 2)), y = Math.max(0.5, Math.min(ROWS - .5, (b - a) / 2)); return { ...s, w: { x, y }, weapon: s.weapon || weapons[0], path: null }; });
      d.buildings = (d.S.b || []).map((b) => ({ ...b })); d.roads = null; delete S.b;
    } else { Object.assign(S, d.S); S.sv = d.sv || []; }
    mendSeq();
    for (const m of [...((S.hv || {}).msgs || []), ...((S.hv || {}).pend || []), ...Object.values(S.fac || {}).flatMap((F) => (F && F.msgs) || [])]) if (m && typeof m.t === 'string') m.t = m.t.replace(/\b([Tt])in(s|ned)?\b/g, (_, t, e) => (t === 'T' ? 'C' : 'c') + 'an' + (e || ''));   /* owner, 23 Dec: "can we replace tin with can": texts already on a saved town's phone too */
    { const t = Number.isFinite(S.tk) ? S.tk : Number.isFinite(S.lastSave) ? S.lastSave : 0; if (t > tick) tick = t; }   /* overnight save check: carry the tick count on (S.lastSave for saves made before S.tk) */
    if (legacy || prev) {   // V2.5 / V2.4 -> V2.6: money no longer exists. Leftover money becomes scrap (capped), income becomes supplies produced, missions reset.
      const m = Number(d.S.money) || 0; S.mat = (Number(S.mat) || 0) + Math.min(40, Math.floor(m / 60)); S.produced = Math.floor((Number(d.S.earned) || 0) / 10);
      delete S.med; S.food = Number(S.food) || 0; S.water = Number(S.water) || 0; S.mission = null; S.missionStart = { kills: S.kills || 0, produced: S.produced, built: S.builtCount || 0 };
      delete S.money; delete S.earned; S.sv.forEach((q) => { delete q.money; });
    }
    if (S.produced === undefined) S.produced = 0; delete S.med;
    if (d.roads) world.roads = new Set(d.roads.map((r) => (Array.isArray(r) ? r.join(',') : r))); { /* save safety, second build: a building this copy of the game does not know (the town was played on a newer copy) is kept aside in the save and comes back once the game knows it; it was dropped for good */
      const cur = d.buildings || [], kept = (Array.isArray(d.S.later) ? d.S.later : []).filter((b) => b && b.type), hit = (b, q) => b.x < q.x + (q.w || 1) && q.x < b.x + (b.w || 1) && b.y < q.y + (q.h || 1) && q.y < b.y + (b.h || 1);
      const back = kept.filter((b) => DEFS[b.type] && ![...cur, ...(d.S.sites || [])].some((q) => q && hit(b, q)));   /* its place has been built on since: it goes on waiting */
      for (const b of back) { if (cur.some((q) => q && q.staffId && q.staffId === b.staffId)) delete b.staffId; if (Array.isArray(b.res)) b.res = b.res.filter((id) => !cur.some((q) => q && Array.isArray(q.res) && q.res.includes(id))); }   /* its worker or its people have another place by now */
      S.later = [...cur.filter((b) => !DEFS[b.type]), ...kept.filter((b) => !back.includes(b))]; if (!S.later.length) delete S.later; d.buildings = [...cur, ...back]; }
    world.buildings = (d.buildings || []).filter((b) => DEFS[b.type]).map(oneTile).map((b) => ({ type: b.type, x: b.x, y: b.y, rot: (b.rot | 0) & 3, w: b.rot & 1 ? DEFS[b.type].h : DEFS[b.type].w, h: b.rot & 1 ? DEFS[b.type].w : DEFS[b.type].h, q: b.q ?? DEFS[b.type].q, a: b.a ?? DEFS[b.type].a, unpaid: !!b.unpaid, fire: b.fire || 0, burnt: !!b.burnt, rushT: b.rushT || 0, rushes: b.rushes || 0, staff: null, _staffId: b.staffId || null, ...bKeep(b) }));
    world.traps = new Map(); for (const [x, y, type, ch] of (d.traps || [])) if (TRAP_DEFS[type]) world.traps.set(x + ',' + y, { x, y, type, ch: Math.max(0, Math.min(TRAP_DEFS[type].ch, ch | 0)) });
    world.walls = new Wd.KMap(); for (const [x, y, type, hp, br] of (d.walls || [])) { const def = Wd.WALL_DEFS[type]; if (def) { const mx = Math.round(def.hp * (researched('walls') ? 1.3 : 1)); world.walls.set(x + ',' + y, { x, y, type, hp: Math.max(0, Math.min(mx, hp)), max: mx, broken: !!br || hp <= 0 }); } }
    edgesLoad(d.edges);   /* 3D.351 walls on the lines between tiles */
    if ((S.trip) && S.trip.t0 > 1e11) { const t = S.trip; t.t0 = expNow() - Math.min(t.stage, 2) / 3 * EXP_HOURS[t.risk] * EXP_HMS; t.dur = EXP_HOURS[t.risk] * EXP_HMS; if (t.phase === 'back') { t.backFrom = expNow(); t.backPos = .5; t.backAt = expNow() + .5 * EXP_HMS; } }   /* V3D.18: old real-time trip → game time */
    if (!isFinite(S.ren)) S.ren = 20 * (S.lvl || 1); S.ren = Math.round(S.ren);   /* 3D.110 repair saves hit by the NaN renown bug */
    clearDoorways();   /* 3D.120 saves where a fence blocks a doorway */
    if (S.shHome && !shWake(S.shSnap, S.shLeft, S.shHome)) { for (const m of S.shHome) { m.w = tc(7 + OFF, 10 + OFF); m.mode = 'free'; m.hp = Math.max(1, Math.round(m.hp || 1)); m.target = null; shUnpick(m); S.sv.push(m); }   /* 27 Dec: the fight itself is opened again (19d). Only when that can't be (an older save, or the place was rebuilt since) are they home, as they were: no longer a rout (3D.125) */
      if (!(S.shLeft || {}).defend) setTimeout(() => say('The squad is home. That fight could not be opened again.'), 1500); }
    delete S.shHome; delete S.shLeft; delete S.shSnap;   /* a defence cut short: they are home, and the friend calls again (20b) */
    if (S.res && typeof S.res === 'object') for (const k of Object.keys(S.res)) if (!RESEARCH[k]) delete S.res[k];   /* overnight save check: research retired in 3D.23 (deepWells, irrigation...) no longer counts toward "N of 8 done" */
    convertItemIds(S); convertItemIds(S.sv);   /* W319: removed armours become the kept armour closest in defence (equipped, stock, trips, trader) */
    S.z = Array.isArray(d.zs) ? zLoad(d.zs) : []; S.dig = []; S.requests = []; setMap(S.map); S.sv.forEach(relinkSurvivor); kidsRename();   /* a town saved before the babies' names were fixed: anyone called "Kid 3" gets a real name on load */ if (S.ammo === undefined) S.ammo = 24; S.terr = S.terr || 0; if (!S.lvl) S.lvl = 1 + 3 * Math.max(0, (S.rank || 1) - 1); S.banners = S.banners || []; S.terr = Math.max(S.terr, terrOfLvl(S.lvl)); Wd.setTerritory(S.terr); edgesSwitch();   /* 3D.351 */   /* 3D.104 old saves: each old star = 3 levels */ S.inv = S.inv || {}; for (const w of (S.spare || [])) { const id = Object.keys(ITEMS).find((k) => ITEMS[k].name === (w && w[0])); if (id && id !== 'pipe') stashAdd(id); } S.spare = []; if (S.nextRaid === undefined) S.nextRaid = S.day + 1.6; if (S.nextBoss === undefined) S.nextBoss = Math.max(3, Math.ceil(S.day / 3) * 3); S.pets = S.pets || []; S.posts = (S.posts || []).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y)); S.log = S.log || []; S.kids = S.kids || []; if (S.nextTrader === undefined) S.nextTrader = S.day + 1; if (S.trader) { S.trader.path = null; S.trader.ex = S.trader.ex || [0, 0, 0, 0]; } if (S.trip) S.trip.members.forEach((m) => { if (!TRAITS[m.trait]) m.trait = rollTrait(m); });
    for (const b of world.buildings) { if (b._staffId) { const q = S.sv.find((x) => x.id === b._staffId); if (q) { b.staff = q; q.post = b; } } delete b._staffId; }
    for (const q of S.sv) if (q.careB) { const [x, y] = q.careB, b = world.buildings.find((o) => o.x === x && o.y === y); if (b && q.mode === 'hospital') q.careAt = b; delete q.careB; }
    vehLoad(); ftkLoad(); hxLoad(); hwLoad();
    if ((S.owed || []).length) setTimeout(owedLoad, 1500); if ((S.obit || []).length) setTimeout(obitLoad, 1500); setTimeout(endingLoad, 1600); heldIn = Array.isArray(S.held) ? S.held : []; if (heldIn.length) setTimeout(heldLoad, 1500);
    if (!(d.buildings || []).some((b) => b.res)) fillBeds(null);   /* overnight bug hunt, 20 Dec: a save from before residents were kept (every save up to 3D.585, the test towns) has empty Tents; filled at once, not at the next hour, or everyone who goes to bed before then sleeps rough all night */
    genRun = S.power ? gens().filter((g) => g.gOn !== 0) : [];   /* only the Generators that had fuel this hour run (and smoke) after a load; an older save doesn't say, so all of them do */
    powerGrid();   /* audit: power after staff are relinked */
    for (const q of S.sv) if (q.ammo == null && usesAmmo(itemOf(q, 'weapon'))) { q.ammo = 0; reloadGun(q); }   /* audit: guns from older saves load from the stock, not a free magazine */
    { const G = (S.fac || {}).green, T = (S.fac || {}).toll; if (G && G.juneUp) { G.met = false; delete G.juneUp; } if (T && T.tollUp) { T.next = S.day; delete T.tollUp; } }   /* June's first visit and the Toll Kings' toll, open when the app closed: they come again */
    if (S.radioUp === 1) { S.radioDone = false; delete S.radioUp; } else if (S.radioUp === 2) { delete S.radioUp; setTimeout(() => STORY.radio2.run(null), 0); }   /* the radio-signal cards: the first is offered again, the bunker card comes back */
    if (S.help && S.help.owe) delete S.help.owe.asked; if (S.rankReady && !S.lvUp) S.rankReady = false;   /* overnight save check: a favour call or an "Update ready" card open when the app closed is asked again */
    { const RK = S.raidKeep; delete S.raidKeep; if (!Array.isArray(d.zs) && Array.isArray(RK) && RK.length) setTimeout(() => { for (const g of RK) { if (!g || !g.fk || !(g.n > 0)) continue; const k0 = S.z.length; spawnRaid(g.fk, !!g.leader, true); const add = S.z.slice(k0); let extra = add.length - g.n; for (const z of add) { if (extra <= 0) break; if (z.leader || z.esc) continue; z.hp = 0; extra--; } S.z = S.z.filter((z) => !(add.includes(z) && z.hp <= 0)); } }, 0); }
    { const BK = S.bossKeep; delete S.bossKeep; if (!Array.isArray(d.zs) && Array.isArray(BK) && BK.length) setTimeout(() => { for (const k of BK) { if (S.z.some((z) => z.type === 'boss' && z.hp > 0 && z.bk === k.bk)) continue; spawnBoss(BOSS_KINDS[k.bk] ? k.bk : null, true); const b = S.z.filter((z) => z.type === 'boss' && z.hp > 0).pop(); if (b && k.max > 0) { b.max = k.max; b.hp = Math.max(1, Math.min(k.hp, k.max)); b.helix = k.helix; b.alpha = k.alpha; } } }, 0); }   /* the boss that was in town when the game was closed, at the health it had, with a third of a horde */
    Wd.bump(world); guideSkipDone(); alerts.clear(); setTimeout(restoreAlerts, 0); { const away = S.savedAt ? Date.now() - S.savedAt : 0; awayFrom = away > 0 ? S.savedAt : 0; if (away > 0) setTimeout(creditAway, 1200); } return d;
  } catch (e) { console.warn('load failed', e); return false; }
}

