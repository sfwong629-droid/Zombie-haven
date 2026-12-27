/* ---------------- one button gives everyone the best gear in the bag (owner, 25 Dec: "yes to both") ---------------- */
/* Fighters choose first, then the highest level; what they take off goes to the next person. It only uses what is in the bag: nothing is bought and
   nothing is taken from anyone for somebody else. The same scores as the Armory (gearSco). This is the player's own order, so it also replaces gear
   they gave by hand (the Armory never does), except a piece worn for what it does (a gas mask, a headlamp). A gun goes out only when the town can
   fill its magazine and still keep 8 rounds for every gun (the bag's own "low" line), so nobody trades a good axe for an empty rifle.
   A shooter stays a shooter: a gun or bow that works only makes way for a better gun or bow (an outpost needs one), and a bow, which never
   runs out, only for a better bow. A Lead Pipe stays in the bag: worn, it counts as nothing and is gone when it comes off (equip). */
function bestGearPlan() {   /* [{ q, slot, id }]: what would change, nothing is touched */
  const inv = { ...(S.inv || {}) }, out = [], free = !!(S.testTown && S.testTown.freeAmmo);
  const who = S.sv.filter((q) => q.hp > 0 && !q.dummy && !['down', 'away'].includes(q.mode)).sort((a, b) => isFighter(b) - isFighter(a) || (b.l || 1) - (a.l || 1) || a.id - b.id);
  for (const slot of SLOTS) {
    const has = (q) => (q.eq || {})[slot] || null, on = new Map(who.map((q) => [q, has(q)])), isGun = (id) => !!(id && usesAmmo(ITEMS[id]));
    let guns = slot === 'weapon' ? gunners().length : 0, pool = Math.floor(S.ammo || 0);
    const inGun = (q, id) => (!isGun(id) ? 0 : id === has(q) ? Math.max(0, Math.floor(q.ammo || 0)) : ITEMS[id].mag);   /* the rounds that come back when it is put away */
    const loads = (q, id, cur) => free || !isGun(id) || pool + inGun(q, cur) >= ITEMS[id].mag + 8 * (guns + (isGun(cur) ? 0 : 1));
    const score = (q, id) => (!id || !ITEMS[id] ? -1 : isGun(id) && q.dry && !free && pool < 8 ? itemScore(GUN_BUTT) : gearSco(q, ITEMS[id]));   /* an empty slot takes anything, a gun with no rounds is a club */
    const shoots = (q, id) => !!(id && ITEMS[id] && ITEMS[id].ranged && !(isGun(id) && q.dry && !free && pool < 8));
    const kept = (q, cur) => !!(cur && q.mine && q.mine[slot] === cur && ITEMS[cur] && ITEMS[cur].fx);
    const others = (q, id) => { const job = GEAR_JOB[ITEMS[id].fx]; return !!job && q.job !== job && who.some((o) => o.job === job && !kept(o, on.get(o)) && gearSco(o, ITEMS[id]) > score(o, on.get(o)) + .01); };   /* the chef's whites wait for the Cook */
    for (let go = true, n = 0; go && n < 8; n++) { go = false;
      for (const q of who) { const cur = on.get(q); if (kept(q, cur)) continue;
        let best = null, bs = score(q, cur) + .01;
        for (const id of Object.keys(inv)) { if (!(inv[id] > 0) || id === 'pipe' || !ITEMS[id] || ITEMS[id].slot !== slot || (shoots(q, cur) && (!ITEMS[id].ranged || (isGun(id) && !isGun(cur) && !free)))) continue; const v = gearSco(q, ITEMS[id]); if (v > bs && loads(q, id, cur) && !others(q, id)) { bs = v; best = id; } }
        if (!best) continue; inv[best]--; if (cur && cur !== 'pipe') inv[cur] = (inv[cur] || 0) + 1;
        guns += isGun(best) - isGun(cur); pool += inGun(q, cur) - (isGun(best) ? ITEMS[best].mag : 0); on.set(q, best); go = true; } }
    for (const [q, id] of on) if (id !== has(q)) out.push({ q, slot, id });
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
