/* ---------------- one tap to a fight that is off the screen (owner, 25 Dec: "yes to both") ---------------- */
/* A red button under the recenter button. It shows only while people or walls are being hit and none of it is on the part of the screen you can
   see (the edges under the bars and buttons do not count), at night, or by day once a real fight is on (fightTick). A tap moves the view to the
   biggest of the fights, a boss inside the town first. Nothing is saved. */
const FT_ON = 2, FT_OFF = 6;   /* looks (three a second) before it comes up, and before it goes once the hitting stops: a fight pauses between blows */
let ftSeen = 0, ftGone = 0, ftAt = null;
const ftBoss = (z) => z.type === 'boss' && ((z.raid && !z.raid.over) || z.come);   /* the boss night: he comes to the fence himself, or is after a store */
function ftFights() {   /* every zombie or raider in a fight now */
  const hit = new Set(); for (const s of S.sv) if (s.hp > 0 && (s.mode === 'attack' || s.mode === 'recover') && s.target) hit.add(s.target);
  return S.z.filter((z) => z.hp > 0 && !z.zoo && !z.hold && !['zleave', 'appear', 'rsneak', 'rflee'].includes(z.mode) && (ftBoss(z) || hit.has(z) || ['zattack', 'zrecover', 'zbash', 'zbreak'].includes(z.mode)));
}
function ftInView(w) { const p = project(w.x, w.y), u = UI_U; return p.x > 24 * u && p.x < VW - 72 * u && p.y > 130 * u && p.y < VH - 150 * u; }
function ftSpot(L) {   /* the middle of the biggest group; a boss who is coming or raiding first */
  const b = L.find((z) => z.type === 'boss' && z.raid && !z.raid.over) || L.find(ftBoss); if (b) return { x: b.w.x, y: b.w.y };
  const step = Math.ceil(L.length / 40); let best = null; for (let i = 0; i < L.length; i += step) { const z = L[i], g = L.filter((q) => dist(q.w, z.w) < 4); if (!best || g.length > best.length) best = g; }
  return { x: best.reduce((a, z) => a + z.w.x, 0) / best.length, y: best.reduce((a, z) => a + z.w.y, 0) / best.length };
}
function ftGo() { const L = ftFights(), p = L.length ? ftSpot(L) : ftAt; ftHide(); if (p) centerOn(p.x, p.y, Math.max(cam.z, 1)); }
function ftHide() { ftSeen = ftGone = 0; ftAt = null; const el = $('fightTap'); if (el) el.remove(); }
function ftTick() {   /* three times a second */
  if (tick % 20 !== 13) return;
  if (S.sh || S.cut || titleOn || ZOO || LES || sel || moving || !(isNight() || fightSpeed.on)) { ftHide(); return; }
  const L = ftFights(); if (L.some((z) => ftInView(z.w))) { ftHide(); return; }
  if (!L.length) { if (!ftAt || ++ftGone >= FT_OFF || ftInView(ftAt)) ftHide(); else ftDraw(); return; }
  ftGone = 0; ftAt = ftSpot(L); if (++ftSeen >= FT_ON) ftDraw();
}
function ftDraw() {
  let el = $('fightTap'); const bar = $('bottom'); if (!bar) return;
  if (!el) {
    if (ftSeen < FT_ON) return; el = document.createElement('button'); el.id = 'fightTap'; el.className = 'bb'; el.setAttribute('aria-label', 'Go to the fight');
    el.innerHTML = `<i class="ftA"></i>${window.ZHIcons ? ZHIcons.svg('fight', 20) : '⚔'}<small>Fight</small>`; bar.appendChild(el); el.onclick = (e) => { e.stopPropagation(); ftGo(); };
  }
  const p = project(ftAt.x, ftAt.y); el.querySelector('.ftA').style.transform = `rotate(${Math.round(Math.atan2(p.y - VH * .46, p.x - VW / 2) * 180 / Math.PI)}deg)`;
}
