/* ---------------- one tap to a fight that is off the screen (owner, 25 Dec: "yes to both") ---------------- */
/* A red button under the recenter button. It shows only while none of the fight is on the part of the screen you can see (the edges under the bars
   and buttons do not count): people or walls being hit at night, or any time Take command is lit or on (three new players of 25 Dec took command
   and never found the zombies). A tap moves the view to the biggest of the fights, a boss first; Take command does the same by itself when there is
   nothing to see. It looks three times a second of real time, so it is right while the game is paused too. Nothing is saved. */
const FT_ON = 3, FT_OFF = 6;   /* looks before it comes up, and before it goes once the hitting stops: a fight pauses between blows */
let ftSeen = 0, ftGone = 0, ftAt = null, ftT = 0;
function ftFights() {   /* every zombie or raider in a fight now; with none, those Take command is lit for. A boss who waits on the road (z.hold, the boss night) is neither */
  const hit = new Set(); for (const s of S.sv) if (s.hp > 0 && (s.mode === 'attack' || s.mode === 'recover') && s.target) hit.add(s.target);
  const L = S.z.filter((z) => z.hp > 0 && !z.zoo && !z.hold && !zGone(z) && (!['appear', 'rsneak', 'rflee'].includes(z.mode) || tollLoot(z)) && ((z.come && z.mode !== 'zleave') || (z.lead && z.loot) || tollLoot(z) || (z.raid && !z.raid.over) || hit.has(z) || ['zattack', 'zrecover', 'zbash', 'zbreak'].includes(z.mode) || (z.mode === 'zchase' && z.target && z.target.w && dist(z.w, z.target.w) < 3)));
  if (L.length && (isNight() || fightSpeed.on)) return L; if (!CMD && !cmdCan()) return [];
  return L.length ? L : cmdFoes().filter((z) => !z.hold);
}
const ftBar = () => { const el = CMD && $('cmdPanel'); return el ? Math.min(VH * .55, cv.getBoundingClientRect().top + VH - el.getBoundingClientRect().top) : 0; };   /* leading: what is under the command menu is not seen (it is taller while a team is picked) */
function ftInView(w) { const p = project(w.x, w.y), u = UI_U; return p.x > 24 * u && p.x < VW - 72 * u && p.y > Math.min(130 * u, VH * .3) && p.y < VH - Math.max(Math.min(150 * u, VH * .3), ftBar()); }
function ftSpot(L) {   /* a boss (one inside a store first), or the zombie nearest the middle of the biggest group */
  const b = L.find((z) => z.type === 'boss' && (z.loot || (z.raid && !z.raid.over))) || L.find((z) => z.type === 'boss'); if (b) return { x: b.w.x, y: b.w.y };
  const step = Math.ceil(L.length / 40); let best = null; for (let i = 0; i < L.length; i += step) { const z = L[i], g = L.filter((q) => dist(q.w, z.w) < 4); if (!best || g.length > best.length) best = g; }
  const x = best.reduce((a, z) => a + z.w.x, 0) / best.length, y = best.reduce((a, z) => a + z.w.y, 0) / best.length;
  const m = best.reduce((a, z) => (dist(z.w, { x, y }) < dist(a.w, { x, y }) ? z : a)); return { x: m.w.x, y: m.w.y };   /* the one nearest the middle, not the middle: zoomed in close, that can be empty ground */
}
function ftGo() { const L = ftFights(), p = L.length ? ftSpot(L) : ftAt; ftHide(); if (p) centerOn(p.x, p.y, Math.max(Math.min(cam.z, NEAR_Z), 1)); }
function ftLead() { const L = ftFights(); if (L.length && ![...L, ...cmdFoes()].some((z) => !z.hold && ftInView(z.w))) ftGo(); }   /* Take command: the view goes to the zombies if none is in it */
function ftHide() { ftSeen = ftGone = 0; ftAt = null; const el = $('fightTap'); if (el) { el.remove(); layoutTop(); } }
function ftFrame(t) { if (t - ftT < 330 && t >= ftT) return; ftT = t; ftTick(); }
function ftTick() {
  if (S.sh || S.cut || titleOn || ZOO || LES || sel || moving) { ftHide(); return; }
  const L = ftFights(); if (L.some((z) => ftInView(z.w))) { ftHide(); return; }
  if (!L.length) { if (!ftAt || ++ftGone >= FT_OFF || ftInView(ftAt)) ftHide(); else ftDraw(); return; }
  ftGone = 0; ftAt = ftSpot(L); if (++ftSeen >= FT_ON) ftDraw();
}
function ftDraw() {
  let el = $('fightTap'); const bar = $('bottom'); if (!bar) return;
  if (!el) {
    if (ftSeen < FT_ON) return; el = document.createElement('button'); el.id = 'fightTap'; el.className = 'bb'; el.setAttribute('aria-label', 'Go to the fight');
    el.innerHTML = `<i class="ftA"></i>${window.ZHIcons ? ZHIcons.svg('fight', 20) : '⚔'}<small>Fight</small>`; bar.appendChild(el); el.onclick = (e) => { e.stopPropagation(); ftGo(); }; layoutTop();   /* the column is centred on its height: move it now, or on a small phone with a trip out the button came up behind Take command */
  }
  const p = project(ftAt.x, ftAt.y), r = `rotate(${Math.round(Math.atan2(p.y - VH * .46, p.x - VW / 2) * 180 / Math.PI)}deg)`, a = el.querySelector('.ftA'); if (a.style.transform !== r) a.style.transform = r;
}
