// tools/balance/sh_squads.js: the squad a town of a given level takes into a stronghold (weak / normal / strong), for sh_sweep.js and sh_camps.js
// the squad a town of level tl takes in (calibrated on towns_dec19: L3 4 people 7/7/4/3 with crowbar-katana-spear; L9 5 people 10/9/8/6/4, katanas, rifle, sledges, riot armour;
// L15 6 people 10/10/10/7/7/7, katanas and sledges, riot armour)
function squadOf(tl, kind, raid) {
  const lerp = (pts) => { const ks = Object.keys(pts).map(Number).sort((a, b) => a - b); if (tl <= ks[0]) return pts[ks[0]]; if (tl >= ks[ks.length - 1]) return pts[ks[ks.length - 1]]; for (let i = 0; i < ks.length - 1; i++) if (tl <= ks[i + 1]) { const f = (tl - ks[i]) / (ks[i + 1] - ks[i]), a = pts[ks[i]], b = pts[ks[i + 1]]; return a.map((v, j) => v + (b[j] - v) * f); } };
  const cap = Math.min(6, 4 + (tl >= 6 ? 1 : 0) + (tl >= 12 ? 1 : 0));   /* shCap: 4, +1 with a paid Barracks (normal towns have one by about level 6), +1 from level 12 */
  const veh = raid ? (tl >= 10 ? 2 : tl >= 5 ? 1 : 0) : 0, top = raid ? 8 : 6;   /* raids: +1 with a cart or pickup, +2 with the van (shCap) */
  const n = Math.min(top, (kind === 'weak' ? Math.max(3, cap - 1) : kind === 'strong' ? Math.min(6, cap + (tl >= 6 ? 0 : 1)) : cap) + veh);
  const LV = { 3: [7, 7, 4, 3, 2, 1], 9: [10, 9, 8, 6, 4, 3], 15: [10, 10, 10, 7, 7, 7], 20: [10, 10, 10, 10, 9, 8] };
  const lv = lerp(LV).map((v) => Math.round(v + (kind === 'weak' ? -2 : kind === 'strong' ? 1.5 : 0))).map((v) => Math.max(1, Math.min(10, v)));
  const atk = { weak: [['nailbat', 'bat', 'pistol', 'machete', 'bat', 'crowbar'], ['crowbar', 'spear', 'rifle', 'nailbat', 'crowbar', 'bow'], ['spear', 'axe', 'rifle', 'shovel', 'crowbar', 'crossbow'], ['katana', 'axe', 'rifle', 'spear', 'shovel', 'crossbow']],
    normal: [['crowbar', 'katana', 'spear', 'spear', 'nailbat', 'bow'], ['katana', 'katana', 'rifle', 'sledge', 'sledge', 'crossbow'], ['katana', 'katana', 'sledge', 'crossbow', 'katana', 'axe'], ['sledge', 'katana', 'shotgun', 'crossbow', 'katana', 'sledge']],
    strong: [['katana', 'axe', 'rifle', 'spear', 'katana', 'crossbow'], ['sledge', 'katana', 'shotgun', 'crossbow', 'sledge', 'rifle'], ['sledge', 'spiked', 'shotgun', 'crossbow', 'sledge', 'katana'], ['sledge', 'spiked', 'shotgun', 'crossbow', 'sledge', 'spiked']] }[kind];
  const wi = tl < 6 ? 0 : tl < 12 ? 1 : tl < 17 ? 2 : 3;
  const arm = { weak: [null, 'jacket', 'leather', 'riot'], normal: ['jacket', 'riot', 'riot', 'kevlar'], strong: ['leather', 'kevlar', 'tactical', 'military'] }[kind][wi];
  const head = { weak: [null, null, 'hardhat', 'tactcap'], normal: [null, 'tactcap', 'tactcap', 'riothelm'], strong: ['hardhat', 'riothelm', 'riothelm', 'swathelm'] }[kind][wi];
  const jobs = { weak: ['Guard', 'Scavenger', 'Medic', 'Farmer', 'Engineer', 'Mechanic'], normal: ['Guard', 'Guard', 'Medic', 'Scavenger', 'Scavenger', 'Farmer'], strong: ['Guard', 'Guard', 'Police Officer', 'Scavenger', 'Medic', 'Guard'] }[kind];
  return Array.from({ length: n }, (_, i) => ({ job: jobs[i % 6], l: lv[Math.min(i, 5)], weapon: atk[wi][i % 6], armor: i === 0 || wi > 0 || kind === 'strong' ? arm : null, head }));
}
// a random squad for the power study: size, levels, weapons, armour, helmets and jobs each drawn on their own around the town's level
function randSquad(tl, seed) { let x = seed * 2654435761 % 2147483648; const R = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }, pick = (a) => a[Math.floor(R() * a.length)];
  const W = ['bat', 'pistol', 'machete', 'crowbar', 'nailbat', 'bow', 'spear', 'rifle', 'axe', 'katana', 'shotgun', 'crossbow', 'sledge', 'spiked'], A = [null, 'jacket', 'leather', 'riot', 'kevlar', 'tactical', 'military'], HD = [null, 'hardhat', 'tactcap', 'army', 'riothelm', 'swathelm'];
  const J = ['Guard', 'Police Officer', 'Scavenger', 'Medic', 'Farmer', 'Engineer', 'Mechanic'], n = 3 + Math.floor(R() * 4), base = Math.max(1, Math.min(10, Math.round(tl * .55 + (R() - .5) * 6))), arm = Math.floor(R() * A.length), hd = Math.floor(R() * HD.length);
  return Array.from({ length: n }, () => ({ job: R() < .6 ? pick(J.slice(0, 3)) : pick(J.slice(3)), l: Math.max(1, Math.min(10, base + Math.round((R() - .5) * 5))), weapon: pick(W), armor: A[Math.max(0, Math.min(A.length - 1, arm + Math.round((R() - .5) * 2)))], head: HD[Math.max(0, Math.min(HD.length - 1, hd + Math.round((R() - .5) * 2)))] })); }
module.exports = { squadOf, randSquad };
