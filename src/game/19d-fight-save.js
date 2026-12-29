/* ---------------- a fight inside is kept when the page closes (27 Dec) ----------------
   Owner, 27 Dec, "Yes to both": "I'd save the fight and reopen it paused, so nobody is punished and nobody escapes for free." Phones close pages by
   themselves, and until now a load during a visit brought the squad home on half health with nothing (3D.125).
   shSnap packs the whole visit (S.sh) into one text in the save: a tree, with whatever is linked from two places (a target, a door being bashed)
   kept once and pointed at. The place's plan is not packed: it is built again from its name and level, and its print (shPrint) must match, or the
   squad is simply home, unhurt (a later build may have moved a wall). shWake puts it back, paused. A practice visit is never saved.
   Check: tools/qa/sh_resume_check.js. */
const SH_NOPACK = new Set(['plan', 'fx', 'view', 'list', 'panAt', 'throwMode', 'holdMode', 'aimFor', 'ring']);   /* on the visit itself: built again, or only the screen's */
const SH_NOWALK = new Set(['path', 'pathTo', 'pathT', 'fine', 'fineT', 'fineN', 'gone', 'goneAt', 'shHome', 'chatWith', 'chatLines']);   /* on a person or an enemy: a way is found again at the first step */
const shPrint = (P) => { const s = JSON.stringify([P.rooms, P.doors.map((d) => d.slice(0, 7)), P.start, P.exit, P.solids, (P.things || []).map((t) => [t.k, t.x, t.y]), (P.tasks || []).map((t) => t.label)]); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h; };
function shSnap(H) {
  if (!H || H.practice || H.phase !== 'fight') return null;
  const town = new Set([...S.sv, ...world.buildings, ...(S.z || []), ...world.walls.values()]), seen = new Map(), T = [];
  const skip = (o, k, v) => typeof v === 'function' || v === undefined || (o === H ? SH_NOPACK.has(k) : o.hp != null && o.w && SH_NOWALK.has(k)) || (v && typeof v === 'object' && (town.has(v) || ![Object.prototype, Array.prototype].includes(Object.getPrototypeOf(v))));
  const count = (o) => { if (seen.has(o)) { if (seen.get(o) < 0) return; seen.set(o, -1); return; } seen.set(o, 0); for (const k in o) { const v = o[k]; if (v && typeof v === 'object' && !skip(o, k, v)) count(v); } }; count(H);
  const val = (v) => (v && typeof v === 'object' ? pack(v) : typeof v === 'number' && !Number.isFinite(v) ? { $n: String(v) } : v === undefined ? null : v);
  const body = (o) => { if (Array.isArray(o)) return o.map((v, i) => (skip(o, i, v) ? null : val(v))); const r = {}; for (const k in o) if (!skip(o, k, o[k])) r[k] = val(o[k]); return r; };
  const pack = (o) => { const n = seen.get(o); if (n === 0) return body(o); if (n < 0) { const i = T.length; seen.set(o, i + 1); T.push(null); T[i] = body(o); return { $: i }; } return { $: n - 1 }; };
  const h = pack(H); return JSON.stringify({ v: 1, dest: H.dest, lvl: H.lvl, print: H.plan ? shPrint(H.plan) : 0, dk: H.plan ? H.plan.doors.map((d) => d[7] || 0) : 0, wv: H.plan ? (H.plan.waves || []).map((w) => (w.sent ? 1 : 0)) : 0, h, T });
}
function shWake(raw, left, home) {   /* true: the squad is back inside, and everything waits for ▶. When the visit itself (S.sh) gets a field it can't do without, raise v in both places */
  if (!raw || typeof raw !== 'string') return false;
  try {
    const d = JSON.parse(raw), made = d.T.map((o) => (Array.isArray(o) ? [] : {})), plan = d.print ? shMakePlan(d.dest, d.lvl) : null; if (!SH_DEFS[d.dest] || d.v !== 1 || (plan && shPrint(plan) !== d.print)) return false;
    if (plan) { plan.doors.forEach((q, i) => { if ((q[7] || 0) !== d.dk[i]) q[7] = d.dk[i] || null; }); (plan.waves || []).forEach((w, i) => { if (d.wv[i]) w.sent = true; }); }   /* the two things a visit changes in its plan: a heavy gate Amy knows the code to, a wave already sent */
    const val = (v) => { if (!v || typeof v !== 'object') return v; if (typeof v.$ === 'number') return made[v.$]; if (v.$n) return Number(v.$n); return fill(Array.isArray(v) ? [] : {}, v); }, fill = (to, from) => { for (const k in from) to[k] = val(from[k]); return to; };
    d.T.forEach((o, i) => fill(made[i], o)); const H = val(d.h); if (!H || H.phase !== 'fight' || H.t !== (left || {}).t || !Array.isArray(H.zs) || !Array.isArray(H.units) || H.units.filter((u) => u && !u.ally).map((u) => u.id).join() !== home.map((u) => u.id).join() || !['doors', 'things', 'sel'].every((k) => Array.isArray(H[k])) || !H.rev || (plan ? H.doors.length !== plan.doors.length : !Array.isArray(H.grid)) || ![...H.units, ...H.zs].every((o) => o && o.w && Number.isFinite(o.w.x) && Number.isFinite(o.w.y) && Number.isFinite(o.hp))) return false;
    for (const u of H.units) if (!u.ally) u.shHome = { w: { ...u.w }, mode: 'free' };
    S.sh = null; if (plan) shSetPlan(plan); else shUseLayout(d.dest); Object.assign(H, { plan, fx: [], view: true, paused: true, throwMode: false, holdMode: false }); H.cz = Math.max(H.cz || 0, shZMin(H)); S.sh = H; return true;
  } catch (e) { console.warn('the fight could not be opened', e); S.sh = null; return false; }
}
