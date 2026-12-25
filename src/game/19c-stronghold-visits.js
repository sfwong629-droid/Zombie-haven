/* ---------------- strongholds in reach (longer game, step 2, build 1) ----------------
   Owner, 25 Dec, on the card "Make strongholds winnable for a normal squad with visits and friends?": "Yes, visits and friends". No place is made easier.
   1. A sealed place already remembers between visits (3D.302: killed is killed), but the game never said so. Now the top pill counts the dead put down,
      the way out reads "Pull back" and says what is kept, the result says it again, and the map card shows how far the place is (the planning screen already did: shCardLine).
   2. A faction that trusts you (an ally, or attitude 60 and up) sends two fighters on a visit to a stronghold. They fight beside the squad and go home
      to their own people afterwards (the friendly units of 3D.283). Not into faction camps, not in practice, not to the plant, which brings its own friends. They do not carry on alone: when every one of the
      town's own is down the visit is over (shTick), and the Medkit button picks one of the town's own unless the player picks a friend.
   Nothing here is saved: the counts are read from S.shMem and from the visit. */
function shProgOf(dest) {   /* { k, n, day }: of the dead that were in a remembered place, how many are put down. null: never been in, or secured */
  const M = shRemembers(dest) ? shMemOf(dest) : null; if (!M || !M.doors || M.secured || (M.layout || 1) !== shLayoutOf(dest, M.lvl)) return null; const k = (M.dead || []).length, n = k + (M.left || 0); return n > 0 ? { k, n, day: M.day } : null; }
const SH_LAYOUT_N = {};   /* a place's layout number (a plan's P.layout): a visit remembered from an older layout is dropped when the squad goes in (shMemLoad), so it is not counted here either */
function shLayoutOf(dest, lv) { const k = dest + ':' + (lv || 0); if (SH_LAYOUT_N[k] == null) { let n = 1; try { if (SH_PLANS[dest]) n = SH_PLANS[dest](lv || SH_SIZE[dest] || 1).layout || 1; } catch (e) { n = 1; } SH_LAYOUT_N[k] = n; } return SH_LAYOUT_N[k]; }
function shProgNow(H) {   /* the same, in the middle of a visit */
  if (!H || H.practice || H.camp || !shRemembers(H.dest)) return null; const M = shMemOf(H.dest), was = new Set((M && M.doors && (M.layout || 1) === (H.plan && H.plan.layout || 1) && M.dead) || []); let k = was.size, left = (H.shutZs || []).length;
  for (const z of H.zs) { if (!z.key || was.has(z.key)) continue; if (z.hp <= 0) k++; else left++; } return k + left > 0 ? { k, n: k + left } : null; }
function shProgPill(H) { const p = shProgNow(H); return p ? `<span class="shGoal shProg" title="What the squad kills here stays dead">☠ <i>${p.k} of ${p.n}</i></span>` : ''; }
function shProgTick(H) { const el = document.querySelector('#shTop .shProg i'); if (!el) return; const p = shProgNow(H); if (p) { const t = `${p.k} of ${p.n}`; if (el.textContent !== t) el.textContent = t; } }
const shKeeps = (H) => !!(H && !H.practice && !H.camp && shRemembers(H.dest));
function shKeptLine(H, short) { if (!shKeeps(H)) return ''; const p = shProgOf(H.dest); return p ? ` ☠ ${p.k} of ${p.n} stay dead.` : ''; }   /* 25 Dec, owner: less text */
function shVisitLine(dest) {   /* the planning screen: who comes along. (How far the place is, is already there: shCardLine's "Inside" line) */
  const fk = shFriendOf(dest); return fk ? `<div class="etLine shVis"><span class="etK">Friends</span> ${FACTIONS[fk].icon} +2 fighters</div>` : ''; }
/* who sends people: the friendliest faction that trusts you. The Hollow do not fight the dead */
const SH_FRIENDS = { green: [['Farmer', 'bow', 'Tam of Greenwater'], ['Farmer', 'spear', 'Odell of Greenwater']], toll: [['Scavenger', 'machete', 'Jax of the Kings'], ['Scavenger', 'nailbat', 'Mo of the Kings']],
  quar: [['Guard', 'rifle', 'Cpl. Reyes'], ['Guard', 'rifle', 'Pvt. Shaw']], foundry: [['Mechanic', 'sledge', 'Bram of the Foundry'], ['Mechanic', 'crowbar', 'Ida of the Foundry']], helix: [['Guard', 'pistol', 'Lin of Helix'], ['Medic', 'pistol', 'Oro of Helix']] };
function shFriendOf(dest) { const D = SH_DEFS[dest]; if (!D || D.raid || dest.startsWith('plant_') || expLocked(dest) || shSecured(dest)) return null;   /* the plant brings its own friends (3D.283) */ let best = null, ba = -1e9;
  for (const k of Object.keys(SH_FRIENDS)) { const F = (S.fac || {})[k]; if (!F || !F.met || !shAllyOf(k) || (F.goneUntil || 0) > S.day || (F.revenge || 0) > S.day) continue; const a = (F.att || 0) + (F.ally ? 1000 : 0); if (a > ba) { ba = a; best = k; } } return best; }
function shFriends(H, opts) { if (!H || H.practice || H.camp || !H.plan || (opts && opts.noFriends) || H.units.some((u) => u.ally)) return; const fk = shFriendOf(H.dest); if (!fk) return;
  const own = H.units.slice(); shAllies(H, SH_FRIENDS[fk].map(([job, wpn, nm]) => [job, wpn, nm, fk])); H.friends = fk;
  H.units.filter((u) => u.ally).forEach((u, i) => { const o = own[i % own.length]; if (o) u.w = { x: o.w.x + .02 * (i + 1), y: o.w.y }; }); }   /* 3D.691 audit: they start where the squad stands (the plant's spot put them in the next room, a wall or the first door on other maps) */
/* 3D.691 audit: the town's medkits go to the town's own people; to a friend only when nobody else is picked */
function shMedPool(H, L) { const own = L.filter((q) => !q.ally); return own.length ? own : L; }   /* no line: their two chips are on screen */
