/* ---- The Toll Kings come for scrap (Sik Fai, 28 Dec: "Let do it one at a time. For toll kings, they ask for parts right? So maybe they steal parts?"; 15-STRONGHOLDS.md section 21).
   Every enemy sent the same mix of Thieves, Brutes and Firebugs, and a Thief took whatever was there. The Toll Kings now come to collect: nearly all of them are Thieves, each goes to a
   place of its own that has scrap in it, fills one big sack and runs for the truck. A full sack is heavy, so he can be caught. They touch nothing else and light no fires. Beat one and his sack is yours again; stop the truck and
   everything is (20c-faction-trucks.js). If they drive off with a full toll, they call it paid.
   Tactics (Sik Fai, the same day: "Try to make them smart too. They will have tactical"): a Thief picks the place with the fewest fighters round it, and another one if somebody turns up there.
   One Brute picks a fight in town while the others work; the rest stay by the truck. A Thief who is chased with a full sack gets a Brute to hold his chaser up. If you go for the truck, up to half
   of them come back to defend it, those with no sack yet. When half the Thieves are down, the others take what they have and leave. ---- */
const TOLL = { fill: 170, foot: .35, part: .6, min: 4, share: .12, calm: 4, heavy: .62, guard: 4, eye: 5, cover: 7, lead: 9000 };   /* fill: ticks to fill a sack; foot: what of it he takes with no truck to throw it in; part: a sack against the toll they ask for; share: never more than this much of the store in one sack; calm: days of peace once they have their toll; heavy: how fast he runs with a full sack; guard: how near the truck somebody must come for the Brutes to go for them, in tiles; eye: a fighter near a place counts as this many tiles further to walk; cover: how close a chaser must be before a Brute comes; lead: ticks until the Collector goes home too */
const TOLL_AT = ['scrapyard', 'storage', 'workshop', 'bench', 'tradepost'];   /* where scrap lies about; the headquarters too */
const tollAsk = () => 6 + 2 * (S.lvl || 1);   /* what they ask for on the highway */
const tollMan = (z) => !!z.human && (z.fac || z.fk) === 'toll';
const tollKind = (i) => ((S.lvl || 1) >= 3 && i % 4 === 0 ? 'brute' : 'thief');   /* one in four looks after the others */
const tollSay = (z, t) => { z.bark = { t, st: 'shout', f: 200, f0: 200, pri: 2 }; };
const tollEyes = (w, n) => S.sv.filter((s) => s.hp > 0 && s.w && isFighter(s) && !s.sleeping && !insideBuilding(s) && !['down', 'hospital', 'away', 'errand'].includes(s.mode) && !(s.target && s.target.hp > 0) && dist(s.w, w) < n).length;   /* fighters there with nothing else on their hands */
function tollSpot(z) {   /* the place with scrap that is near, that none of the others has picked, and that few fighters stand round. Not one he found no way to, or two of the others */
  const all = S.z.filter((q) => q.hp > 0 && tollMan(q)).flatMap((q) => q.no || []), no = (k) => (z.no || []).includes(k) || all.filter((q) => q === k).length > 1, L = world.buildings.filter((b) => !b.burnt && !no(b.x + ',' + b.y) && (TOLL_AT.some((t) => isT(b, t)) || b === campB())), taken = new Set(S.z.filter((q) => q !== z && q.hp > 0 && tollMan(q) && q.goalB).map((q) => q.goalB)), free = L.filter((b) => !taken.has(b));
  let best = null, bs = 1e9; for (const b of free.length ? free : L) { const d = Wd.doorPoint(b), s = dist(z.w, d) + TOLL.eye * tollEyes(d, 4); if (s < bs) { bs = s; best = b; } } return best; }
const tollBad = (b) => !b || b.burnt || !world.buildings.includes(b);
const tollSack = (z) => Math.min(Math.floor(S.mat), Math.max(1, Math.floor(Math.min(Math.max(TOLL.min, tollAsk() * TOLL.part), S.mat * TOLL.share) * (z.ftk ? 1 : TOLL.foot))));   /* what one sack holds today: something, as long as there is any scrap */
const tollBack = (n) => { if (n) flow('mat', 'The Toll Kings', n); };
const tollHp = () => Math.min(1.5, .8 + .07 * (S.lvl || 1));   /* their truck: 1 at level 3, 1.5 from level 10 */
function tollLost(z) {   /* rai: no way to the place he picked. true: he tries another, twice at most */
  if (!tollMan(z) || !z.goalB || (z.no || []).length > 1) return false; (z.no ||= []).push(z.goalB.x + ',' + z.goalB.y); z.goalB = null; z.path = null; z.ftkF = 0; return true; }
function tollGrab(z) {   /* rai: at the store. The sack fills while everyone can see it, then he runs */
  z.moving = false; if (tollBad(z.goalB)) { z.goalB = null; z.sackT = null; z.mode = 'rsneak'; z.path = null; return; }   /* it burned down, or was taken down, under his hands */
  if (z.sackT == null) { z.sackT = TOLL.fill; if (z.ftk && S.ftk) tollShout(S.ftk, z, 'fill', 'Just the scrap!'); }
  z.sackF = (1 - z.sackT / TOLL.fill) * Math.min(1, tollSack(z) / 9);   /* how full it looks: as full as it will be on his back */
  if (z.sackT-- > 0) return; const n = tollSack(z); z.sackT = null; z.mode = 'rflee'; z.path = null;
  if (n < 1) { tollSay(z, 'There\'s nothing here!'); return; }
  S.mat -= n; flow('mat', 'The Toll Kings', -n); z.loot.mat += n; z.carried += n; floats.push({ w: { ...z.w }, t: `−${n} ` + SHORT_ICON.mat + ' stolen', col: '#ff8a7a', a: 70 }); }
const tollLoot = (z) => (z.part || (z.carried > 0 && tollMan(z))) && !z.ab;   /* on the run with a sack: Take command and the Fight button know him (10d, 10o) */
const tollRun = (z) => (z.part ? FD.slow : z.carried > 0 && tollMan(z) ? (z.ftk ? TOLL.heavy : .85) : 1);
const tollUp = (s) => s && s.hp > 0 && s.w && !['down', 'hospital', 'away', 'errand'].includes(s.mode) && !insideBuilding(s);
function tollShout(T, z, k, line) { (T.sd ||= {}); if (T.sd[k] || !z) return; T.sd[k] = 1; tollSay(z, line); }   /* each of them once a raid */
function tollPlan(T) {   /* twice a second while the truck stands there: who does what */
  if (S.crisis && S.crisis.k === 'siege') T.siege = 1;
  const C = S.z.filter((z) => z.ftk && !z.ab && z.hp > 0 && !z.escaped && tollMan(z) && z.mode !== 'appear'), TH = C.filter((z) => z.kind === 'thief' && !z.leader && !z.esc), BR = C.filter((z) => z.kind === 'brute' && !z.leader && !z.esc); const left = S.z.filter((z) => z.ftk && z.kind === 'thief' && z.hp > 0 && !z.escaped && !z.leader && !z.esc).length; T.th0 = Math.max(T.th0 || 0, left);
  const wake = (z) => { if (!(z.target && z.target.hp > 0 && dist(z.w, z.target.w) < 1.6)) { z.mode = 'rsneak'; z.target = null; z.path = null; } };
  if (BR.length > 1 && !BR.some((z) => z.bait)) { const z = BR[0]; z.bait = 1; wake(z); tollShout(T, z, 'decoy', 'Hey! Over here!'); }
  const at = S.sv.filter((s) => tollUp(s) && s.target === T && dist(s.w, T.w) < 6).length;   /* somebody is at the truck: as many as they are, half the Thieves at most (one, below level 6), come back to it; the others go on */
  if (!at) { for (const z of TH) if (z.def) { z.def = 0; wake(z); } }
  else { const D = TH.filter((z) => z.def), F = TH.filter((z) => !z.def && !(z.carried > 0) && z.sackT == null && z.mode !== 'rflee').sort((a, b) => dist(a.w, T.w) - dist(b.w, T.w)); for (const z of F.slice(0, Math.max(0, Math.min(at, (S.lvl || 1) < 6 ? 1 : Math.ceil(T.th0 / 2)) - D.length))) { z.def = 1; z.goalB = null; wake(z); tollShout(T, z, 'def', 'The truck! Get back!'); } }
  for (const z of BR) if (z.cov && !(tollUp(z.cov) && dist(z.w, z.cov.w) < 12)) z.cov = null;
  for (const z of TH) { if (!(z.carried > 0)) continue; const s = S.sv.find((q) => tollUp(q) && q.target === z && dist(q.w, z.w) < TOLL.cover); if (!s || BR.some((b) => b.cov === s)) continue;
    const b = BR.filter((q) => !q.cov).sort((p, q) => dist(p.w, s.w) - dist(q.w, s.w))[0]; if (b) { b.cov = s; wake(b); tollShout(T, b, 'cov', "Run! I've got this one!"); } }
  for (const z of TH) if (z.mode === 'rsneak' && z.goalB && (z.sw || 0) < 2) { const d = Wd.doorPoint(z.goalB); if (dist(z.w, d) > 2.5 && tollEyes(d, 3)) { const b = tollSpot(z); if (b && b !== z.goalB) { z.goalB = b; z.path = null; z.sw = (z.sw || 0) + 1; } } }   /* somebody is waiting there: somewhere else, then */
  if (T.th0 > 1 && left <= T.th0 / 2) for (const z of TH) if (z.mode !== 'rflee') { z.mode = 'rflee'; z.target = null; z.path = null; z.sackT = null; tollShout(T, z, 'out', 'Leave it! Go!'); } }
function tollGuard(z) {   /* rai: a Brute, or a Thief called back to the truck. true: nothing else to do */
  const T = S.ftk; if (z.leader || z.esc || z.mode === 'rflee' || !z.ftk || !tollMan(z) || !T || T.leg !== 'stop' || (z.kind !== 'brute' && !z.def)) return false;
  const v = zombieTypes.raider.chase; let t = tollUp(z.cov) ? z.cov : null; if (!t && z.bait) return false;   /* the decoy goes for whoever is nearest, as Brutes always did */
  if (!t) { let td = 1e9; for (const s of S.sv) if (tollUp(s) && (s.target === T ? dist(s.w, T.w) < 6 : s.target === z ? dist(s.w, z.w) < 6 : dist(s.w, T.w) < TOLL.guard)) { const n = dist(s.w, z.w); if (n < td) { td = n; t = s; } } }
  if (t && dist(z.w, t.w) > 4.4) { const r = followPath(z, t.w, v * 1.2); z.moving = r === 'moving'; z.mode = 'rsneak'; if (r !== 'fail') return true; t = null; z.cov = null; }
  if (t) { z.target = t; z.mode = 'zchase'; z.path = null; return true; }
  z.mode = 'rsneak'; if (dist(z.w, z.home) > .5) z.moving = followPath(z, z.home, v) === 'moving'; else { z.moving = false; z.path = null; } return true; }
function tollGone(T) {   /* their truck is off the map: if a full toll is in it, that is the toll paid */
  const F = fac('toll'), day = S.day + TOLL.calm + 1, due = F.revenge || (S.storyQ || []).some((q) => q.id === 'toll3'); if (T.k !== 'toll' || ((T.load || {}).mat || 0) < tollAsk() || !facOk('toll') || !F.met || T.siege || (S.crisis && S.crisis.k === 'siege') || S.z.some((z) => z.hp > 0 && !z.escaped && !z.tk && tollMan(z))) return; S.nextRaid = Math.max(S.nextRaid, due ? day + 1.4 : S.day + S.hour / 24 + TOLL.calm); F.next = Math.max(F.next || 0, day + 1); F.paid = S.day + TOLL.calm;
  if (F.revenge) F.revenge = Math.max(F.revenge, day); for (const q of S.storyQ || []) if (q.id === 'toll3') q.day = Math.max(q.day, day);   /* a promise is a promise: the Collector waits too, and no other raid comes before him, or he would be put off again and again */
  facText('toll', [`${T.load.mat} scrap. let's call that the toll`, 'next time just pay, it\'s less running for everyone'], { more: `No raids for ${TOLL.calm} days` }); }

