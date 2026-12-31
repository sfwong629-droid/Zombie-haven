/* ---------------- the boss that comes back (longer game, step 1) ---------------- */
/* Owner, 24 Dec: "17 hours, in steps". From level 10 the leader of a boss night who is still standing at dawn is not forgotten: it walks off as it always did (owner,
   23 Nov: "Boss leaves at dawn"; "Boss should not lose HP"), and leads the next boss night too, under a name, with the marks of the last fight on it and at FULL health.
   It is weaker only by what the town does in between, on its page (Defense): enough set traps slow it, someone who follows its trail finds where it is hurt (hits on it
   land harder), and heavy rounds make guns bite. It comes back until it is beaten. Only a boss night's own leader (z.lead) counts: never a crisis, a faction's boss or the
   last stand. S.nem = { bk, nm, n: times it got away, d: the day it last left, prep: { trail, ammo } }, saved with the town; the boss itself carries nem and nm, saved with
   the zombies. Beating one adds to S.nemKills (the deed) and S.nemLog. Check: tests/run_tests.py comesback */
const NEM = { lvl: 10, traps: 6, hit: 1.15, gun: 1.15, ammo: 20, hours: 6, ren: 25 };
const NEM_NAME = { mutant: ['Old Gravel', 'Split Jaw'], bloater: ['The Weeping Queen', 'Old Swamp'], stalker: ['Longshadow', 'Thin Tom'], butcher: ['Red Apron', 'Hook Hand'], gatling: ['Rattlebones', 'Brass Belly'] };
const nemTimes = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times');
const nemTraps = () => [...trapMap().values()].filter((t) => t.ch > 0 && t.type !== 'lure' && t.type !== 'decoy').length;
function nemAway(z) {   /* it has walked off the map (zai0, 'zleave') */
  if (!z.lead || z.zoo || (S.lvl || 1) < NEM.lvl || S.finale || !BOSS_KINDS[z.bk]) return; const o = S.nem && z.nem ? S.nem : null, L = NEM_NAME[z.bk] || [BOSS_KINDS[z.bk].name], used = (S.nemLog || []).filter((x) => x.bk === z.bk).length;
  S.nem = { bk: z.bk, nm: o ? o.nm : L[used % L.length], n: (o ? o.n : 0) + 1, d: S.day, prep: {} }; saveGame();
  const N = S.nem, t = `The ${BOSS_KINDS[N.bk].name.replace(/^The /, '')} walked off ${z.loot && z.loot.food ? 'with your food' : z.loot && z.loot.mat ? 'with your scrap' : 'at dawn'}. ${N.n > 1 ? `That is ${nemTimes(N.n)} now.` : `Your people call it ${N.nm}.`}`; logEvent(`${N.nm} got away. It will be back on day ${S.nextBoss}.`, 'important');
  nemOwe({ away: t });
}
function nemAwayCard(t) { const N = S.nem; if (!N) return;
  showEventPopup({ nem: 1, now: 1 /* it has waited in S.nemMsg, which is saved */, valid: () => !!S.nem, stage: { scene: 'boss', boss: N.bk, nem: N.n, nm: N.nm, head: `${N.nm} got away` }, title: N.nm.toUpperCase() + ' GOT AWAY', short: t, text: t, chips: [`Back on day ${S.nextBoss}`, 'At full health'], buttons: [{ label: 'Get ready', rec: true, fn: () => showNem() }, { label: 'Later' }] });
}
/* its two cards wait until the fight is over (S.nemMsg), at most as long as other news waits (waitOver) */
function nemOwe(m) { S.nemMsg = { ...m, w: 0 }; nemNews(); }
function nemNews() { const m = S.nemMsg; if (!m || (fightHold() && (++m.w < 134 || hordeOn()))) return; delete S.nemMsg; if (m.away) nemAwayCard(m.away); else nemDeadCard(m); }
function nemDue(lead) { return lead && S.nem && BOSS_KINDS[S.nem.bk] && !S.finale ? S.nem : null; }   /* spawnBoss: who leads tonight */
function nemDress(z) { const N = S.nem; z.nem = N.n; z.nm = N.nm; if (N.prep.traps || nemTraps() >= NEM.traps) z.slow3 = 1; if (N.prep.trail) z.hurtAt = 1; if (N.prep.ammo) z.heavy = 1; }   /* its health is the full health of tonight's boss */
const nemHit = (z, ranged) => (z.hurtAt ? NEM.hit : 1) * (z.heavy && ranged ? NEM.gun : 1) * (z.lmp ? BN.limp : 1);   /* a fighter's hit on it (09-posts-survivor-ai.js) */
function nemDown(z) {   /* beaten (bossDown) */
  if (!z.nem) return; const N = S.nem; S.nemKills = (S.nemKills || 0) + 1; (S.nemLog = S.nemLog || []).push({ bk: z.bk, nm: z.nm, n: z.nem, d: S.day }); if (N && N.nm === z.nm) S.nem = null; renownGain(NEM.ren, z.nm + ' is dead');
  const it = { mutant: 'samurai', bloater: 'plate', stalker: 'katana', butcher: 'cleaver', gatling: 'assault' }[z.bk], id = ITEMS[it] ? it : 'katana'; stashAdd(id);
  nemOwe({ nm: z.nm, n: z.nem, id });
}
function nemDeadCard(z) { const id = ITEMS[z.id] ? z.id : 'katana';
  showEventPopup({ now: 1, stage: { scene: 'party', head: `${z.nm} is dead`, icon: '☠️', badge: 'It got away ' + nemTimes(z.n), hero: S.sv.find((q) => isFighter(q) && q.hp > 0) || S.sv[0], crowd: S.sv.filter((q) => isFighter(q) && q.hp > 0).slice(1, 3) }, title: z.nm.toUpperCase() + ' IS DEAD', short: 'It will not be back.', text: 'It will not be back.', chips: [`+${NEM.ren} Renown`, ITEMS[id].name] });
}
const nemErrand = () => ({ out: 'edge', hours: NEM.hours, why: 'Following its trail', done(e, ms) { const N = S.nem; if (!N || !ms.length) return; N.prep.trail = 1; news('town', `${ms[0].name} found where ${N.nm} is hurt`, 'Every hit on it lands harder.', () => showNem()); } });
const nemSent = () => { const e = (S.errands || []).find((x) => x.kind === 'trail'); return e ? S.sv.find((q) => q.errand === e.id) || null : null; };
function nemWho() { return errandTeam('scout', 1)[0] || null; }
function nemTrail() { const N = S.nem, q = nemWho(); if (!N || N.prep.trail || nemSent()) return; if (!nemTime()) { say('Too close to the fight. Nobody goes out now.'); return; } if (!q) { say('Nobody is fit to go.'); return; } startErrand('trail', [q]); say(`${q.name} is following the trail.`); showNem(); }
const nemTime = () => (S.nextBoss - S.day) * 24 + 21 - S.hour >= NEM.hours + 4;
function nemAmmo() { const N = S.nem; if (!N || N.prep.ammo) return; if ((S.ammo || 0) < NEM.ammo) { say(`You need ${NEM.ammo} ammo.`); return; } S.ammo -= NEM.ammo; N.prep.ammo = 1; SFX('build'); saveGame(); ui(); showNem(); }
function showNem() {
  const N = S.nem; if (!N) return showTown('defense'); endBuildMode(true); closeP(); const Z = window.ZH3D, src = Z && Z.zombieFigure ? Z.zombieFigure(Z.bossModel ? Z.bossModel(N.bk) : N.bk, 0, false, N.n) : null, tr = nemTraps(), out = nemSent(), q = nemWho();
  const row = (id, t, sub, done, act, off) => `<div class="phR nmR"><span class="k"><b>${t}</b><small>${sub}</small></span>${done ? '<i class="phTick"></i>' : act ? `<button class="act" id="${id}"${off ? ' disabled' : ''}>${act}</button>` : `<span class="v">${off || ''}</span>`}</div>`;
  $('ib').innerHTML = `<div class="phTown tp"><div class="phCard nmTop">${src ? `<img src="${src}" alt="">` : ''}<div><b>It got away ${nemTimes(N.n)}</b><small>The ${BOSS_KINDS[N.bk].name.replace(/^The /, '')}. Back on day ${S.nextBoss}, from the ${bcSideName[bcSide()]}, at full health.</small></div></div>`
    + `<div class="phSec">What makes it weaker</div><div class="phCard">`
    + row('nmTr', `${NEM.traps} set traps`, 'It is slower. Near its road, it limps', tr >= NEM.traps, tr >= NEM.traps ? '' : 'Build', false).replace('</small>', ` · you have ${tr}</small>`)
    + row('nmTl', 'Follow its trail', `Find where it is hurt${out ? ` · ${esc(out.name)} is out` : !N.prep.trail && q ? ` · ${esc(q.name)}, about ${NEM.hours} hours` : ''}`, N.prep.trail, out ? '' : 'Send', !q || !nemTime())
    + row('nmAm', 'Heavy rounds', `Bullets that go through its hide · ${NEM.ammo} ammo`, N.prep.ammo, 'Load', (S.ammo || 0) < NEM.ammo) + '</div><div class="phFootN">It waits on the road and sends its horde in. When enough of them are down, it comes itself.</div></div>';
  showPanel(N.nm, () => showTown('defense')); $('pBack').dataset.t = 'Defense'; const on = (id, f) => { const e = $(id); if (e) e.onclick = f; }; on('nmTr', () => { closeP(); showBuild(); }); on('nmTl', nemTrail); on('nmAm', nemAmmo);
}
