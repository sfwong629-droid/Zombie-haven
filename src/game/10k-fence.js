/* ---------------- fighters clean up along the fence; zombies come to it ----------------
   Owner, 23 Dec: "limit and try not to make them go too far out ... the zombies should be like automatically stop roaming around. Maybe try to
   direct them towards the camp where possible. And the fighters will most likely just be cleaning up around the fence", "unless the player
   direct them to take command and go further out".
   The edge used to be the whole build zone plus 2.5 tiles, plus 6 more by day (the dawn sweep), however small the camp's own fence was: at level 3 a
   fighter chased a daytime zombie up to 10 tiles past the fence, at level 9 up to 17.
   - The line is the box round the fence and the buildings; a guard post further out counts as a spot of its own. A fighter goes FENCE.out tiles past it, FENCE.help for
     somebody in trouble or a raider, and shoots at what is in range from there. What the player orders (Take command, a sent rescue or
     defender, all together on the boss) has no such limit, and nor does clearing the way to somebody who is down.
   - A wandering zombie outside the line, and by day every roaming group, walks to the nearest stretch of it and stays about there
     (a group no longer moves off after a few hours). By day a group still does not try the walls.
   window.ZH_FENCE = 0 is the rule from before (for studies). */
const FENCE = { out: 3.5, help: 5, slack: 1, self: 3, on: 1.6, bag: 4, stand: 1.1, near: 1.6, pace: .6 };   /* self: a zombie after this fighter is met this far off; on: far out it has to be right on them, or one after the other drew them further out; slack: a chase already on goes this much further, so nobody turns back and forth at the edge; stand: how far outside the line a zombie stops; near: one this near has arrived; pace: share of its chase speed on the way */
const fenceOn = () => window.ZH_FENCE !== 0;
const FBOX = { w: null, ver: -1, at: -1e9, b: null };
function fenceBox() {   /* the town's line: { x0, y0, x1, y1 } in tiles, worked out twice a second at most */
  if (FBOX.b && FBOX.w === world && FBOX.ver === world.ver && tick >= FBOX.at && tick - FBOX.at < 30) return FBOX.b;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const add = (a, b, c, d) => { if (a < x0) x0 = a; if (b < y0) y0 = b; if (c > x1) x1 = c; if (d > y1) y1 = d; };
  if (world.edges) for (const e of world.edges.values()) e.s === 'h' ? add(e.x, e.y, e.x + 1, e.y) : add(e.x, e.y, e.x, e.y + 1);
  for (const w of world.walls.values()) add(w.x, w.y, w.x + 1, w.y + 1);
  for (const b of world.buildings) add(b.x, b.y, b.x + b.w, b.y + b.h);
  if (x1 < x0) { const B = Wd.BUILD; add(B.x0, B.y0, B.x1 + 1, B.y1 + 1); }
  FBOX.w = world; FBOX.ver = world.ver; FBOX.at = tick; return FBOX.b = { x0, y0, x1, y1 };
}
const fenceGap = (w) => { const b = fenceBox(); return Math.max(b.x0 - w.x, w.x - b.x1, b.y0 - w.y, w.y - b.y1, 0); };   /* tiles outside the line; 0 inside */
const guardGap = (w) => { let g = fenceGap(w); if (g > 0) for (const p of S.posts || []) g = Math.min(g, Math.max(0, Math.hypot(p.x + .5 - w.x, p.y + .5 - w.y) - .7)); return g; };   /* the same for the fighters: a guard post the player put further out is held too */
function mayChase(s, z, slack = 0) {   /* may this person go after this one? */
  const c = s.cmd; if (CMD && c && (c.order === z || c.at || (c.st && c.st !== 'attack'))) return true;
  if (s.sentZ === z || (z.type === 'boss' && s.focusUntil > tick)) return true;
  const d = dist(s.w, z.w); if ((weaponOf(s).ranged && d <= rangeOf(s) - .3) || (z.target === s && d < (guardGap(z.w) > FENCE.help + slack ? FENCE.on : FENCE.self))) return true;   /* in range from where they stand, or on them; keeping up with one who runs off is not enough (a thief led three of them 12 tiles out) */
  const t = z.target, help = z.human || (t && t !== s && t.hp > 0 && S.sv.includes(t));
  return guardGap(z.w) <= (help ? FENCE.help : FENCE.out) + slack;
}
function fenceBack(s) {   /* a fight that ended out past the line: back to it before catching breath (standing out there drew the next zombie, and the next) */
  if (!fenceOn() || !isFighter(s) || s.cmd || s.carrying || s.rescuing || !s.w || (cleanOut() && S.cleanOff !== S.day && carts().some((c) => c.by === s.id)) || guardGap(s.w) <= FENCE.out) return false;
  const b = fenceBox(), n = Wd.nearestWalkable(world, Math.floor(Math.max(b.x0 + .5, Math.min(b.x1 - .5, s.w.x))), Math.floor(Math.max(b.y0 + .5, Math.min(b.y1 - .5, s.w.y)))); if (!n) return false;
  s.mode = 'walk'; s.purpose = 'fence-back'; s.dest = tc(n.x, n.y); s.path = null; s.stateTicks = 900; s.why = 'Heading back to the fence'; return true;
}
function fenceSpot(z) {   /* where this zombie stops: outside the line, at the stretch nearest to it, spread a little along it */
  const b = fenceBox(), j = ((z.phase * 7.3) % 1 - .5) * 3, k = FENCE.stand, x = z.w.x, y = z.w.y, cx = Math.max(b.x0, Math.min(b.x1, x)), cy = Math.max(b.y0, Math.min(b.y1, y));
  const w = Math.abs(x - cx) >= Math.abs(y - cy) ? { x: x < b.x0 ? b.x0 - k : b.x1 + k, y: Math.max(b.y0, Math.min(b.y1, cy + j)) } : { x: Math.max(b.x0, Math.min(b.x1, cx + j)), y: y < b.y0 ? b.y0 - k : b.y1 + k };
  const n = Wd.nearestWalkable(world, Math.floor(w.x), Math.floor(w.y), true); if (!n) return null; const p = tc(n.x, n.y); return fenceGap(p) > 0 ? p : null;
}
const fencePace = (z, d) => d.chase * FENCE.pace / (!z.dh && !isNight() ? DAY_SLOW : 1);   /* followPath halves it by day: on the way in it walks the same day and night, or a group would need half the day to arrive */
function fenceCome(z, d) {   /* an idle zombie out past the line walks to it. True: on its way this tick */
  if (!fenceOn() || fenceGap(z.w) <= FENCE.near) { z.fenceTo = null; return false; }
  if (!z.fenceTo || !(z.fenceT > tick)) { z.fenceTo = fenceSpot(z); z.fenceT = tick + 600; }
  if (!z.fenceTo || dist(z.w, z.fenceTo) < .5) return false;
  if (followPath(z, z.fenceTo, fencePace(z, d)) === 'fail') { z.fenceTo = null; z.fenceT = tick + 300; return false; }
  z.dest = null; return true;
}
let fenceTown = null, fenceTownK = '';
function fenceAvoid() { const b = fenceBox(), k = [b.x0, b.y0, b.x1, b.y1].join(); if (k !== fenceTownK) { fenceTownK = k; fenceTown = new Set(); for (let x = Math.floor(b.x0); x < b.x1; x++) for (let y = Math.floor(b.y0); y < b.y1; y++) fenceTown.add(x + ',' + y); } return fenceTown; }   /* a roaming group walks round the town, not through it */
