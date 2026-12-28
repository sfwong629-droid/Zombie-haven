/* ---------------- 25 Dec the prize of a trip: what the squad goes after, and the moment they reach for it ----------------
   Measured before it (14,000 trips in the Test towns): 1 trip in 5 asked nothing of the player, 3 in 4 low-risk trips and nearly every other
   hurt somebody by a hidden roll, and a low-risk trip brought 6 food. Now a lead names one thing worth going for: gear for somebody who
   needs it, a big load of what the town is shortest of, or a person. At the last stop the squad stands in front of it and the player says how
   to take it, or to leave it. A first miss can be tried once more, at worse odds. What nobody took is still there with a later lead (once). ---- */
const PZ_BAND = { low: [4, 7], medium: [6, 11], high: [9, 16] }, PZ_HAUL = { low: [.18, 10, 30], medium: [.28, 16, 50], high: [.4, 24, 90] }, PZ_AGAIN = .1, PZ_TOP = .85;
const PZ_WHAT = { food: 'food', water: 'water', wood: 'wood', stone: 'stone', mat: 'scrap', cloth: 'cloth', meds: 'medicine', fuel: 'fuel', ammo: 'ammo' };
/* one line for the moment, two ways to do it: [text, [label, check], [label, check]] */
const PZ_SPOT = {
  houses: [['{it} is upstairs at number 14. So are three of the dead.', ['Go up the stairs', 'fight'], ['Climb in a window', 'agi']], ['{it} is behind a garage door. The door screams when it moves.', ['Lift it fast', 'str'], ['Oil the rail first', 'int']]],
  pharmacy: [['{it} is behind the counter. The night shift never left.', ['Rush the counter', 'fight'], ['Crawl past the shelves', 'agi']], ['{it} is in the locked ward. Something in there is knocking.', ['Break the door', 'str'], ['Listen, then go in', 'per']]],
  lumberyard: [['{it} is in the saw shed. Something is asleep on the belt.', ['Wake it up', 'fight'], ['Step around it', 'agi']], ['{it} is behind a fallen stack of beams.', ['Lift the beams', 'str'], ['Prop them up first', 'int']]],
  gasstation: [['{it} is in the repair bay. So is the mechanic, still at work.', ['Take him on', 'fight'], ['Slip in behind him', 'agi']], ['{it} is in the back office. The window is small.', ['Kick the door in', 'str'], ['Through the window', 'agi']]],
  military: [['{it} is in the last tent. The dead still walk their patrol.', ['Cut through them', 'fight'], ['Time their round', 'per']], ['{it} is in a locked army truck.', ['Pry it open', 'str'], ['Work the lock', 'int']]],
  quarrysite: [['{it} is in the site hut. The hut has company.', ['Clear the hut', 'fight'], ['In and out, quietly', 'agi']], ['{it} is at the bottom of the pit. The ladder is too.', ['Climb down', 'agi'], ['Rig a rope', 'int']]],
  mall: [['{it} is past the food court. The food court is full.', ['Straight through', 'fight'], ['Along the balcony', 'agi']], ['{it} is behind a steel shutter.', ['Force it up', 'str'], ['Find the switch', 'int']]],
  warehouse: [['{it} is at the far end. The aisle is moving.', ['Clear the aisle', 'fight'], ['Climb over the shelves', 'agi']], ['{it} is in the cage at the back.', ['Bend the bars', 'str'], ['Look for the key', 'per']]],
};
/* what a place can hold (owner, 25 Dec: "Shopping mall with riot gear is kind of weird. Just make sure the reward make sense"): prizes, finds on the
   way and the choice cards all draw from it. Police and army things only at the checkpoint; hunting and sports things at the mall; tools where people worked */
const PLACE_GEAR = {
  houses: ['alarmclock', 'marbles', 'harmonica', 'thermos', 'golf', 'bat', 'cleaver', 'hatchet', 'crowbar', 'scythe', 'pitchfork', 'leather', 'skisuit', 'raincoat', 'garden', 'bikehelm', 'football', 'glasses', 'charm', 'watch', 'shoes', 'backpack'],
  pharmacy: ['adrenaline', 'thermos', 'defib', 'exting', 'medic', 'hazmat', 'gasmask', 'medpouch', 'glasses', 'gloves', 'watch'],
  lumberyard: ['lantern', 'thermos', 'chainsaw', 'nailgun', 'hatchet', 'crowbar', 'spear', 'axe', 'sledge', 'hivis', 'hardhat', 'gloves', 'belt', 'toolbelt'],
  gasstation: ['smokebomb', 'lantern', 'crowbar', 'nailbat', 'roadsign', 'revolver', 'shotgun', 'exting', 'airhorn', 'flaregun', 'mechanic', 'biker', 'thorns', 'bandolier', 'leather', 'cap', 'glasses', 'charm', 'toolbelt'],
  military: ['smokebomb', 'adrenaline', 'flaregun', 'bombsuit', 'bandolier', 'shield', 'pistol', 'smg', 'rifle', 'assault', 'army', 'tactcap', 'gasmask', 'kevlar', 'military', 'tactical', 'hazmat', 'ghillie', 'dogtags', 'walkie', 'medpouch'],
  quarrysite: ['detector', 'lantern', 'iceaxe', 'nailgun', 'crowbar', 'shovel', 'sledge', 'hivis', 'hardhat', 'gloves', 'belt', 'kneepads', 'toolbelt'],
  mall: ['alarmclock', 'marbles', 'harmonica', 'detector', 'lantern', 'sheriff', 'defib', 'harpoon', 'airhorn', 'bat', 'golf', 'machete', 'bow', 'crossbow', 'rifle', 'katana', 'hockey', 'football', 'bikehelm', 'biker', 'skisuit', 'leather', 'hikerpack', 'shoes', 'watch', 'goggles', 'kneepads'],
  warehouse: ['smokebomb', 'thermos', 'exting', 'nailgun', 'harpoon', 'crowbar', 'shovel', 'nailbat', 'axe', 'sledge', 'spiked', 'hardhat', 'hivis', 'mechanic', 'plate', 'gloves', 'belt', 'toolbelt', 'walkie'],
};
const pzHas = (dest, id) => !PLACE_GEAR[dest] || PLACE_GEAR[dest].includes(id);   /* a place without a list (a stronghold, a season's place) keeps the old finds */
const PZ_FIND = { low: 5, medium: 8, high: 18 };
function placeFind(dest, risk) { const L = (PLACE_GEAR[dest] || []).filter((id) => ITEMS[id] && ITEMS[id].cost <= PZ_FIND[risk]); return L.length ? L[Math.floor(Math.random() * L.length)] : null; }
const pzRaider = (risk) => { const L = ['crowbar', 'machete', 'nailbat', 'leather', 'biker', 'thorns', 'spiked', 'revolver', 'shotgun'].filter((id) => ITEMS[id].cost <= PZ_FIND[risk]); return L[Math.floor(Math.random() * L.length)]; };   /* what raiders carry: no police or army gear */
const pzSeen = (t) => !!t.prize && (t.prize.spot !== undefined || !!t.prize.again);   /* the squad only knows what it is once they stand in front of it */
const pzPlace = (dest) => !!PZ_SPOT[dest] && !!EXP_DEFS[dest];
const pzPeople = () => S.sv.concat(S.trip ? S.trip.members : []).filter((q) => q.hp > 0 && !q.dummy);
function pzFor(id, who) {   /* who gains most from it: a fighter first; null when nobody would. who: the one it was promised to keeps it while it still helps them */
  const it = ITEMS[id]; if (!it) return null; let best = null, bv = 0; const P = who && pzPeople().find((q) => q.id === who); if (P && itemScore(it) > itemScore(itemOf(P, it.slot))) return { q: P, d: 1 };
  const L = pzPeople().map((q) => ({ q, d: (itemScore(it) - itemScore(itemOf(q, it.slot))) * (isFighter(q) ? 1.6 : 1) })).filter((x) => x.d > 0); for (const x of L) if (x.d > bv) { bv = x.d; best = x.q; }
  const near = who === undefined ? L.filter((x) => x.d >= bv * .8) : []; if (near.length) best = near[Math.floor(Math.random() * near.length)].q;   /* a new prize: not the same person every time */
  return best && { q: best, d: bv };
}
function pzGear(dest, risk) {   /* of what the place can hold, the thing that helps somebody most, out of three picked by chance; always better than the best spare in the bag, and in step with the town's level */
  const [lo, hi0] = PZ_BAND[risk], hi = Math.max(lo + 1, Math.min(hi0, 6 + (S.lvl || 1))), spare = {}; for (const id in S.inv || {}) if (S.inv[id] > 0 && ITEMS[id]) spare[ITEMS[id].slot] = Math.max(spare[ITEMS[id].slot] || 0, itemScore(ITEMS[id]));
  const L = Object.keys(ITEMS).filter((id) => { const it = ITEMS[id]; return pzHas(dest, id) && ['weapon', 'armor', 'head'].includes(it.slot) && it.cost >= lo && it.cost <= hi && it.name.length <= 18 && itemScore(it) > (spare[it.slot] || 0); });
  const got = L.map((id) => ({ id, w: pzFor(id) })).filter((x) => x.w).sort((a, b) => b.w.d - a.w.d).slice(0, 8);
  const g = got[Math.floor(Math.random() * got.length)]; return g ? { k: 'gear', id: g.id, who: g.w.q.id } : null;
}
function pzHaul(dest, risk) {   /* what the place has that the town is shortest of */
  const cap = (k) => (k === 'food' || k === 'water' ? supplyCap() : resCap(k)), ks = Object.keys(EXP_DEFS[dest].loot).filter((k) => PZ_WHAT[k]).sort((a, b) => (S[a] || 0) / cap(a) - (S[b] || 0) / cap(b)); if (!ks.length) return null;
  const k = ks[0], [f, lo, hi] = PZ_HAUL[risk]; return { k: 'haul', res: k, n: Math.round(Math.max(lo, Math.min(hi, cap(k) * f)) * (k === 'ammo' ? 2 : 1)), low: (S[k] || 0) < cap(k) * .2 };
}
function prizeMake(dest, risk) {
  if (!pzPlace(dest) || !PZ_BAND[risk]) return null; const g = pzGear(dest, risk), h = pzHaul(dest, risk), x = Math.random();
  if (S.expCount && x < .2 && newRoom() > 0) return { k: 'person' };   /* never the first trip: it teaches with a thing you can hold */
  if (h && (!g || x > (h.low ? .5 : .75))) return h; return g || h;
}
const pzName = (p) => (p.k === 'gear' ? ITEMS[p.id].name : p.k === 'person' ? 'A survivor' : `${p.n} ${PZ_WHAT[p.res]}`);
const pzTag = (p) => (p.k === 'gear' ? ITEMS[p.id].name : p.k === 'person' ? 'Survivor' : PZ_WHAT[p.res][0].toUpperCase() + PZ_WHAT[p.res].slice(1));
const pzAre = (p) => (p.k === 'gear' && /[^s]s$/.test(ITEMS[p.id].name) ? 'are' : 'is');   /* the Biker Leathers are upstairs */
const pzIt = (p) => (p.k === 'gear' ? 'The ' + ITEMS[p.id].name : p.k === 'person' ? 'Someone alive' : 'The ' + PZ_WHAT[p.res]);
function pzWhy(p) {   /* one short line: why it matters to this town, today */
  if (p.k === 'person') return newRoom() > 0 ? 'Waving from a window' : 'No room at home for them'; if (p.k === 'haul') { const v = Math.floor(S[p.res] || 0); return `You have ${v}`; }
  const w = pzFor(p.id, p.who || 0); if (!w) return 'A spare for the bag'; const cur = itemOf(w.q, ITEMS[p.id].slot), n = esc(w.q.name.split(' ')[0]), sl = ITEMS[p.id].slot;
  return `For ${n} · ${cur && (w.q.eq || {})[sl] !== 'pipe' ? 'has ' + esc(cur.name) : sl === 'weapon' ? 'nothing to fight with' : sl === 'armor' ? 'no armor' : 'no helmet'}`;
}
function pzPic(p) {   /* the picture: the item's own art, the resource's sign, or a person */
  if (p.k === 'gear') return `<span class="pzPic" style="--rc:${RARITY[itemRar(p.id)].c}">${ITEM_ART[p.id] ? `<img src="assets/items/art/${ITEM_ART[p.id]}" alt="">` : itemIcon(p.id)}</span>`;
  return `<span class="pzPic" style="--rc:${p.k === 'person' ? '#7fd35a' : RARITY[RES_RAR[p.res]].c}">${p.k === 'person' ? (window.ZHIcons ? ZHIcons.svg('people', 40) : '🙋') : RES_ICON[p.res]}</span>`;
}
const pzRow = (p, cls = '') => `<div class="pzRow ${cls}">${pzPic(p)}<span class="pzTx"><b>${esc(pzName(p))}</b><small>${pzWhy(p)}</small></span></div>`;
/* the moment itself: made like the other trip cards (EXP_ENC), from the place's own lines. The first way is loud: a miss hurts somebody. The second is quiet: a miss hurts nobody, and uses up a try */
function pzCard(t) {
  const p = t.prize, one = encLive(t).length < 2, [text, a, b] = PZ_SPOT[t.dest][p.spot || 0], w = (o, id, quiet) => ({ id, label: o[0], chk: o[1], job: o[1] === 'agi' ? { Scavenger: .1 } : o[1] === 'int' ? { Engineer: .1, Mechanic: .1 } : o[1] === 'str' ? { Guard: .05 } : null, win: { prize: 1 }, fail: quiet ? 'none' : o[1] === 'fight' ? 'hurt2' : 'hurt', miss: quiet ? 'miss: nobody hurt' : o[1] === 'fight' && !one ? 'miss: two hurt' : 'miss: hurt', winT: p.k === 'person' ? '{who} got them out. {got}.' : '{who} got it: {got}.', failT: quiet ? '{who} had to back off.' : '{who} got hurt and had to let go.' });
  return { title: pzName(p), text: (p.tries ? `${esc(p.hurt || 'The squad')} ${p.soft ? 'had to back off' : 'got hurt'}. ${pzIt(p)} ${pzAre(p)} still there.` : text.replace('{it} is', `${pzIt(p)} ${pzAre(p)}`)), opts: [w(a, 'a'), w(b, 'b', true), { id: 'back', label: `Go home without ${p.k === 'person' ? 'them' : 'it'}`, safe: true, recall: true, winT: `The squad left ${p.k === 'person' ? 'them' : 'it'} and turned for home.` }] };
}
const encDef = (en, t) => (en.k === 'prize' ? pzCard(t || S.trip) : EXP_ENC[en.k]);
function pzMoment(t) {
  if (!t.prize || t.prize.won || t.prize.gone || !encLive(t).length) return null; if (t.enc) encResolve(t, null); if (t.prize.spot === undefined) t.prize.spot = Math.floor(Math.random() * PZ_SPOT[t.dest].length);
  t.enc = { k: 'prize', stage: t.stage, opts: pzCard(t).opts.map((o) => { const od = encOdds(t, o); if (!o.safe) od.chance = Math.max(.1, Math.min(PZ_TOP, od.chance) - (t.prize.tries ? PZ_AGAIN : 0)); return { id: o.id, ...od }; }) }; return t.enc;
}
function pzTake(t, got) {   /* it is theirs: into the pack, and home with them */
  const p = t.prize; p.won = true; if (p.k !== 'person') got.push(pzName(p));
  if (p.k === 'gear') t.items = (t.items || []).concat(p.id); else if (p.k === 'haul') t.loot[p.res] = (t.loot[p.res] || 0) + p.n;
  else if (newRoom() > 0) { tripFollow(t); got.push('They will follow the squad home'); } else { p.full = true; t.loot.food += 6; t.ren = (t.ren || 0) + 3; got.push('No room at home, so they shared 6 food and went on to Greenwater'); }
}
const tripFollow = (t) => { t.recruitNow = (+t.recruitNow || 0) + 1; };   /* how many people follow the squad home (an older save has true: one) */
function pzMissed(t) {   /* they saw it and nobody took it, or nobody came back with it: a later lead can point there once more */
  const p = t.prize; if (!p || !pzSeen(t) || p.again || (p.won && (t.members.length || p.k === 'person'))) return; const L = { dest: t.dest, risk: t.risk, prize: Object.assign({}, p, { again: 1, tries: 0, hurt: '', gone: false, won: false }), d: S.day }; if (S.pzLeft) S.pzMore = [...(S.pzMore || []), L].slice(-3); else S.pzLeft = L;
}
function pzWaiting() {   /* the first one left behind that a lead can point at now, taken off the list (S.pzLeft, then S.pzMore); after 6 days they are gone */
  const A = [S.pzLeft].concat(S.pzMore || []).filter((q) => q && EXP_DEFS[q.dest]), i = A.findIndex((q) => !expLocked(q.dest) && !(S.leads || []).some((l) => l.dest === q.dest)), hit = i < 0 ? null : A.splice(i, 1)[0], rest = A.filter((q) => S.day - q.d <= 6);
  S.pzLeft = rest.shift() || null; if (rest.length) S.pzMore = rest; else delete S.pzMore; return hit;
}
function pzLead(l) {   /* a lead without a prize gets one (also the leads of an older save) */
  if (!l || l.prize !== undefined || !l.dest) return l; l.prize = prizeMake(l.dest, l.risk); return l;
}
function pzHome(t) {   /* on the report: the prize first, with one tap to hand it over */
  const p = t.prize; if (!p || !p.won || !t.members.length) return null; if (p.k === 'person') return { p, line: p.full ? 'No room at home: they went on' : 'Came home with the squad' };
  if (p.k === 'haul') return { p, line: p.kept === undefined || p.kept >= p.n ? 'In the store' : p.kept > 0 ? `Store full: ${p.kept} kept` : 'Store full: none kept' };
  const w = pzFor(p.id, p.who || 0); return { p, line: w ? pzWhy(p) : 'In the bag', give: w && S.sv.includes(w.q) && !['down', 'away'].includes(w.q.mode) ? w.q.id : 0, who: w ? w.q.name.split(' ')[0] : '' };
}
const pzRest = (t) => (t.prize && t.prize.won && t.prize.k === 'gear' ? (t.items || []).filter((id, i, L) => i !== L.indexOf(t.prize.id)) : t.items || []);   /* what else they carry: the prize has its own row */
