/* ---------------- one button gives everyone the best gear in the bag (owner, 25 Dec: "yes to both") ---------------- */
/* Fighters choose first, then the highest level; what they take off goes to the next person. It only uses what is in the bag: nothing is bought and
   nothing is taken from anyone for somebody else. The same scores as the Armory (gearSco). This is the player's own order, so it also replaces gear
   they gave by hand (the Armory never does), except a piece worn for what it does (a gas mask, a headlamp). Guns go out only while there are
   rounds for them (8 a gun, the bag's own "low" line). */
function bestGearPlan() {   /* [{ q, slot, id }]: what would change, nothing is touched */
  const inv = { ...(S.inv || {}) }, out = [], free = S.testTown && S.testTown.freeAmmo;
  const who = S.sv.filter((q) => q.hp > 0 && !q.dummy && !['down', 'away'].includes(q.mode)).sort((a, b) => isFighter(b) - isFighter(a) || (b.l || 1) - (a.l || 1) || a.id - b.id);
  for (const slot of SLOTS) {
    const on = new Map(who.map((q) => [q, (q.eq || {})[slot] || null])), isGun = (id) => !!(id && usesAmmo(ITEMS[id]));
    let guns = slot === 'weapon' ? gunners().length : 0; const rounds = (n) => free || (S.ammo || 0) >= 8 * n;
    const score = (q, id) => (!id || !ITEMS[id] ? -1 : isGun(id) && q.dry && !free ? itemScore(GUN_BUTT) : gearSco(q, ITEMS[id]));   /* an empty slot takes anything, a gun with no rounds is a club */
    for (let go = true, n = 0; go && n < 6; n++) { go = false;
      for (const q of who) { const cur = on.get(q); if (cur && q.mine && q.mine[slot] === cur && ITEMS[cur] && ITEMS[cur].fx) continue;
        let best = null, bs = score(q, cur) + .01;
        for (const id of Object.keys(inv)) { if (!(inv[id] > 0) || !ITEMS[id] || ITEMS[id].slot !== slot || (isGun(id) && !rounds(guns + (isGun(cur) ? 0 : 1)))) continue; const v = gearSco(q, ITEMS[id]); if (v > bs) { bs = v; best = id; } }
        if (!best) continue; inv[best]--; if (cur && cur !== 'pipe') inv[cur] = (inv[cur] || 0) + 1; guns += isGun(best) - isGun(cur); on.set(q, best); go = true; } }
    for (const [q, id] of on) if (id !== ((q.eq || {})[slot] || null)) out.push({ q, slot, id });
  }
  return out;
}
function bestGearGo() {   /* everything comes off first, then goes on, so two people can swap; the rounds in a gun that is put away go back to the town */
  const P = bestGearPlan();
  for (const { q, slot } of P) { const w = slot === 'weapon' && itemOf(q, slot), r = usesAmmo(w) && !(S.testTown && S.testTown.freeAmmo) ? Math.max(0, Math.floor(q.ammo || 0)) : 0;
    if (r) { S.ammo = (S.ammo || 0) + r; q.ammo = 0; flow('ammo', 'Reloads', r); } if (q.mine) delete q.mine[slot]; unequip(q, slot); }
  for (const { q, id } of P) equip(q, id);
  const n = new Set(P.map((o) => o.q)).size; if (n) { ui(); saveGame(); } return n;
}
let bestGearN = 0;   /* how many people the last tap changed: shown once, in the button's place */
function bestGearBtn() {   /* the button is there only while it would change something */
  const n = bestGearN; bestGearN = 0; if (n) return `<div id="invBestN" role="status">${n} ${n > 1 ? 'people' : 'person'} geared up</div>`;
  return bestGearPlan().length ? '<button class="act go" id="invBest">Give everyone the best gear</button>' : '';
}
function bestGearWire() { const b = $('invBest'); if (b) b.onclick = () => { bestGearN = bestGearGo(); showInventory(); }; }
