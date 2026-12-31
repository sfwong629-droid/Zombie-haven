/* ---------------- Human behaviour, steps 6 to 11 (owner, 20 Dec: "it should all be very human like"; plan in docs/project/53-SURVIVOR-BEHAVIOUR.md) ----------------
   Every rule reads the personality on the card: Nerve (Jumpy to Steady) sets fear, Heart (Tight-fisted to Big-hearted) sets helping,
   Drive sets pushing on, and friends come from the bonds. Off with window.ZH_HB = 0 (and with all personality steps, ZH_CLOCK / ZH_P35 = 0).
   6  Fear: builds with zombies close, a friend going down, a boss and (for those afraid of it) the dark; falls inside and next to friends.
      It sets how many zombies make someone back off (Jumpy 3, middling 5, Steady 7), raises the hurt bar, and makes the scared slower to
      step in. Steady people call "Hold together!" and calm the scared near them. Boxed in on every side, people stand and fight.
      The crowd retreat from the combat study (fall back toward the open side) will replace hbCrowd's simple fall-back when it goes in.
   7  Raiders: fighters and the steady go out; the jumpy hide; the big-hearted take the hurt in first; the tight-fisted go for raiders
      carrying our things. The jumpy give up a chase sooner. Afterwards the town is wary for three days (cooler welcome, talk at meals).
   8  Sticking together: friends pick the zombie a friend is fighting, step in for a friend from farther, and are more willing to drag a
      downed friend out (the big-hearted for anyone; loners less). The morning after, a friend checks on the shaken.
   9  Tired and hurt: long fights wear people out (hit 15% weaker, recover slower, catch their breath when nothing is on them, need rest at
      dawn); hard workers hold on to lower health, the jumpy and easy-going pull back sooner.
   10 Memory: someone knocked down at a spot won't gather near it for a few days (Jumpy 5, middling 3, Steady 1).
   11 Work and each other: friends on the same job work faster; an experienced worker teaches a newer one; when food is short the
      big-hearted share and the tight-fisted grumble; after a fight night with nobody hurt badly, a small celebration at the fire. */
const hb = () => p35() && window.ZH_HB !== 0;
const HB_COMBAT = ['chase', 'attack', 'recover'];
const hbOut = (s) => s && s.w && s.hp > 0 && !['away', 'down', 'hospital', 'errand'].includes(s.mode) && !s.sleeping;
const hbZ = (z) => z.hp > 0 && !z.human && !z.zoo && z.mode !== 'zleave' && z.mode !== 'appear';
const hbFriend = (a, b) => a && b && a !== b && (bondOf(a, b) >= BOND.friend || a.partner === b.id);
const fearOf = (s) => (hb() && s && s.fear) || 0;
/* 6: fear */
function hbFear(s) {
  if (insideBuilding(s) || s.mode === 'useFacility' && !OPEN_AIR.has((s.facility || {}).type)) { s.fear = Math.max(0, (s.fear || 0) - 6); return; }
  let zc = 0, boss = false; for (const z of S.z) { if (!hbZ(z)) continue; const d = dist(z.w, s.w); if (d < 4) zc++; if (z.type === 'boss' && d < 8) boss = true; }
  let t = zc * 14 + (boss ? 25 : 0) + (hasH(s, 'dark') && isNight() ? 10 : 0);
  if (S.sv.some((q) => q.mode === 'down' && q !== s && dist(q.w, s.w) < 7 && hbFriend(s, q))) t += 30;
  if (t > 0) { const nf = S.sv.filter((q) => q !== s && hbOut(q) && dist(q.w, s.w) < 3 && hbFriend(s, q)).length; t -= Math.min(24, nf * 12); }
  const n = dl(s, 'nerve'); t *= (n < 0 ? 1.4 : n > 0 ? .65 : 1) * (hasT(s, 'brave') ? .8 : 1);
  const f = s.fear || 0, was = f; s.fear = Math.max(0, Math.min(100, t > f ? f + (t - f) * .35 : f - 3));
  if (was < 70 && s.fear >= 70 && (s.fearSaid || 0) < tick) { s.fearSaid = tick + 3000; emote(s, '😨', 90, true); if (n < 0) { bark(s, 'fear', {}, { pri: 1, line: ['Too many of them!', "I can't hold this!", 'They just keep coming!'][Math.floor(rnd() * 3)], style: 'shout' }); hbScream(s); } }
  if (n > 0 && s.fear < 40 && HB_COMBAT.includes(s.mode) && (S.hbHold || 0) < tick) {   /* a steady head calms the scared around them */
    const sc = S.sv.filter((q) => q !== s && hbOut(q) && (q.fear || 0) >= 50 && dist(q.w, s.w) < 4);
    if (sc.length) { S.hbHold = tick + 3000; bark(s, 'hold', {}, { pri: 1, line: ['Hold together! Back to back!', 'Steady! Stay with me!', 'Breathe. We do this together.'][Math.floor(rnd() * 3)], style: 'shout' }); for (const q of sc) { q.fear = Math.max(0, q.fear - 20); emote(q, '😤', 70); } }
  }
}
const hbCrowdN = (s) => { const n = dl(s, 'nerve'); return (n < 0 ? 3 : n > 0 ? 7 : 5) + (hasT(s, 'brave') ? 1 : 0) + (s.focusUntil > tick || hwSent(s) ? BN.nerve : 0); };   /* how many zombies close make someone back off; more while they go for the boss together */
function hbBoxed(s) { const q = [0, 0, 0, 0]; for (const z of S.z) if (hbZ(z) && dist(z.w, s.w) < 3.5 && !wallCut(s.w, z.w)) q[(z.w.x >= s.w.x ? 1 : 0) + (z.w.y >= s.w.y ? 2 : 0)] = 1; return q[0] + q[1] + q[2] + q[3] === 4; }
function hbCrowd(s) {   /* from retreatCheck: too many close and scared enough → fall back for a few seconds */
  if (!hb() || lastStand() || bnUp(s) || s.fleeT > 0 || (s.fear || 0) < 50 || tick % 15 !== s.i % 15) return false;
  let zs = S.z.filter((z) => hbZ(z) && dist(z.w, s.w) < 3); if (zs.length < hbCrowdN(s)) return false; zs = zs.filter((z) => !wallCut(s.w, z.w)); if (zs.length < hbCrowdN(s)) return false;   /* a swarm behind a standing wall is no reason to leave it */
  if (hbBoxed(s)) { if ((s.boxSaid || 0) < tick) { s.boxSaid = tick + 1500; s.why = 'Boxed in on every side: fighting'; emote(s, '😠', 70, true); } return false; }
  const z = zs.sort((a, b) => dist(a.w, s.w) - dist(b.w, s.w))[0]; s.fleeT = 360; s.target = null; s.path = null; startHide(s, z);
  if (s.mode === 'hide') { s.why = `Too many (${zs.length}) close: falling back`; emote(s, '😨', 70, true); hbN('fallBack'); hbCover(s, z); return true; } return false;
}
const hbRetreat = (s) => { if (!hb() || cmdLed(s)) return 0; const f = s.fear || 0; return (f >= 70 ? 12 : f >= 45 ? 6 : 0) + (dl(s, 'drive') > 0 ? -5 : dl(s, 'drive') < 0 ? 5 : 0) + (dl(s, 'nerve') < 0 ? 5 : 0); };   /* steps 6 and 9: added to the player's retreat bar */
const hbRange = (s) => (hb() && (s.fear || 0) >= 50 ? .8 : 1);
/* 7: raiders */
function hbRaidRole(q, raiders) {   /* null = go out as before; 'hide' = stay out of it; a raider = go for that one */
  if (!hb() || isFighter(q)) return null;
  if (dl(q, 'nerve') < 0) return 'hide';
  if (dl(q, 'heart') > 0 && !hbBusy(q)) { const hurt = S.sv.find((x) => x !== q && hbOut(x) && !hbBusy(x) && x.hp < x.max * .5 && !insideBuilding(x) && dist(x.w, q.w) < 6); if (hurt) return 'help'; }
  if (dl(q, 'heart') < 0) { const t = raiders.filter((z) => z.carried).sort((a, b) => dist(a.w, q.w) - dist(b.w, q.w))[0]; if (t) return t; }
  return null;
}
function hbRaidHide(q, raiders, help) {
  if (hbBusy(q)) return;   /* audit, 20 Dec: not while carrying or rescuing someone */
  const z = raiders.slice().sort((a, b) => dist(a.w, q.w) - dist(b.w, q.w))[0]; if (!z || q.mode === 'hide') return;
  if (help) { const hurt = S.sv.filter((x) => x !== q && hbOut(x) && !hbBusy(x) && x.hp < x.max * .5 && !insideBuilding(x) && dist(x.w, q.w) < 6 && !isFighter(x)); for (const x of hurt) if (x.mode !== 'hide') { startHide(x, z); if (x.mode === 'hide') x.why = q.name + ' got them inside, away from the raiders'; } }
  startHide(q, z); if (q.mode === 'hide') { q.why = help ? 'Getting the hurt inside, away from the raiders' : 'Jumpy: hiding from the raiders'; if (!help && rnd() < .5) emote(q, '😰', 80); }
}
const hbChaseGive = (s) => (hb() && s.target && s.target.human && dl(s, 'nerve') < 0 ? 300 : 600);
function hbRaidOver() { if (!hb()) return; S.wary = S.day + 3; for (const s of S.sv) if (s.hp > 0 && s.name) persMood(s, dl(s, 'nerve') > 0 ? -1 : -3, 'raiders came'); }
const RAID_TALK = [["Did you see the one with the crowbar?", "I see him every time I close my eyes."], ["They knew where the food was.", "Then someone told them. Or watched us."], ["Next time I'm not hiding.", "Next time let's just lock the gate earlier."], ["We should be kinder to strangers.", 'Not until we know we can trust them.']];
/* 8: sticking together */
const hbPairSc = (s, z) => (hb() && S.sv.some((q) => q !== s && q.target === z && HB_COMBAT.includes(q.mode) && hbFriend(s, q)) ? -1.5 : 0);
const hbHelpR = (s, q) => (hb() && hbFriend(s, q) ? 6 : 4);
const hbRescueSc = (r, q) => { if (!hb()) return 0; return (hbFriend(r, q) ? 10 : 0) + dl(r, 'heart') * 4 + (dl(r, 'social') < 0 ? -4 : 0); };
const hbRescueCrowd = (r, q) => (hb() && hbFriend(r, q) && dl(r, 'nerve') >= 0 ? 1 : 0);
/* 9: tired */
const hbTired = (s) => hb() && (s.fightT || 0) > 4000 * (dl(s, 'drive') > 0 ? 1.3 : dl(s, 'drive') < 0 ? .8 : 1);
const hbDmg = (s) => (hbTired(s) ? .85 : 1) * (hb() && (s.rageT || 0) > tick ? 1.15 : 1);
const hbRec = (s) => (hbTired(s) ? 1.15 : 1);
function hbBreath(s) {   /* from retreatCheck: worn out and nothing on them → a short breather */
  if (!hbTired(s) || s.fleeT > 0 || ftkTold(s) || hwSent(s) || (s.breathT || 0) > tick || tick % 15 !== s.i % 15 || lastStand()) return false;
  if (S.z.some((z) => !z.ab && z.hp > 0 && dist(z.w, s.w) < 4)) return false;
  hbN('breath'); s.breathT = tick + 4000; s.fleeT = 240; s.target = null; s.path = null; enterFree(s, 240); s.why = 'Worn out: catching their breath'; emote(s, '😮‍💨', 90, true);
  if (rnd() < .5) bark(s, 'tired', {}, { pri: 1, line: ['I need a breather.', 'My arms are so heavy.', 'Give me a minute.'][Math.floor(rnd() * 3)] }); return true;
}
/* 10: memory */
function hbDowned(s) { if (!hb() || !s.w || !s.name) return; hbN('down'); story(s, 'Knocked down in a fight', 2, `${fn1(s)} was knocked down.`); S.hbDown = tick; const n = dl(s, 'nerve'); persOf(s).bad = { x: s.w.x, y: s.w.y, until: S.day + (n < 0 ? 5 : n > 0 ? 1 : 3) }; }
function hbAvoid(s, w) { if (!hb()) return false; const b = s.pers && s.pers.bad; if (!b || b.until <= S.day) return false; if (dist(w, b) >= 5) return false;
  if ((s.badSaid || -1) !== S.day) { s.badSaid = S.day; if (rnd() < .6) bark(s, 'bad', {}, { pri: 1, line: ["Not going back there.", "That's where I got hurt last time.", "I'll take the long way."][Math.floor(rnd() * 3)] }); } return true; }
/* 11: work and each other */
function hbWorkMul(s) { if (!hb() || s.mode !== 'work' || !s.facility) return 0; return S.sv.some((q) => q !== s && q.mode === 'work' && q.facility === s.facility && hbFriend(s, q)) ? .05 : 0; }
function hbHour() {   /* once a game hour, after persHour */
  if (!hb()) return; const h = S.hour % 24; hbThanks(); if (h >= 18 && h <= 21) hbComfort(); if (h === 2) hbNightmare(); if (h >= 7 && h <= 16 && S.spotTry !== S.day && !townBusy() && (window.ZH_NO_HOLD || !fightHold())) { S.spotTry = S.day; if (!((S.griefUntil || 0) > nowH())) spotlight(); }   /* 24 Dec: not in the middle of a fight, and not while the town mourns */
  /* teach: an experienced worker and a newer one on the same job */
  for (const s of S.sv) { if (s.mode !== 'work' || !s.facility) continue; const t = S.sv.find((q) => q !== s && q.mode === 'work' && q.facility === s.facility && (q.mastery || 0) >= (s.mastery || 0) + 30); if (t) { gainXp(s, 1); if (rnd() < .25) { emote(t, '📘', 80); emote(s, '💡', 80); } } }
  /* food short: share or grumble */
  let low = false; try { const r = rationNeed(); low = S.food < r.f * 1.2; } catch (e) {}
  if (low) for (const s of S.sv) { if (!hbOut(s)) continue; const hd = dl(s, 'heart');
    if (hd > 0 && (s.hunger || 0) < 60) { const q = S.sv.find((x) => x !== s && hbOut(x) && (x.hunger || 0) > 70 && dist(x.w, s.w) < 5); if (q) { q.hunger -= 8; s.hunger = (s.hunger || 0) + 8; addBond(s, q, 2); persMood(q, 1, s.name + ' shared their food'); emote(s, '🍞', 90); } }
    if (hd < 0 && rnd() < .3) { emote(s, '😒', 90); bark(s, 'grumble', {}, { line: ["Who's been eating double?", 'The portions are getting smaller again.', "There's a can missing. Who took it?"][Math.floor(rnd() * 3)] }); for (const q of S.sv) if (q !== s && hbOut(q) && dist(q.w, s.w) < 4) persMood(q, -.3, s.name + ' grumbling about food'); } }
  /* the morning after: a friend checks on the shaken; talk about the raid at meals */
  if (h === 7 || h === 8) for (const s of S.sv) { if (!hbOut(s) || dl(s, 'nerve') >= 0 || !(S.barkFought === S.day || S.barkFought === S.day - 1) || s.checked === S.day || !freeNow(s)) continue;
    const f = S.sv.find((q) => q !== s && hbOut(q) && freeNow(q) && hbFriend(q, s) && dist(q.w, s.w) < 8); if (f) { s.checked = S.day; persMood(s, 2, f.name + ' checked on them'); addBond(s, f, 2); persSay(f, s, [['You okay after last night?', 'Not really. But thanks for asking.'], ['Rough one, huh?', "I didn't sleep at all."], ['Come and sit with me for a bit.', 'Thanks. I needed that.']][Math.floor(rnd() * 3)]); } }
  if ((S.wary || 0) > S.day && (h === 12 || h === 18) && (S.waryTalk || 0) !== S.day * 24 + h) { const a = S.sv.find((q) => hbOut(q) && freeNow(q)), b = a && S.sv.find((q) => q !== a && hbOut(q) && freeNow(q) && dist(q.w, a.w) < 8); if (a && b) { S.waryTalk = S.day * 24 + h; persSay(a, b, RAID_TALK[Math.floor(rnd() * RAID_TALK.length)]); } }
  /* a small celebration at the fire after a fight night with nobody downed */
  if (h === 19 && S.hbParty === S.day) { note('routine', '🎉 Nobody went down last night: a small celebration at the fire.'); }
  if (h >= 19 && h <= 22 && S.hbParty === S.day) for (const s of S.sv) if (s.mode === 'campfire') { persMood(s, 1, 'the celebration'); if (rnd() < .4) emote(s, '🎉', 90); }
}
function hbDawn() {   /* 6:00, from persDawn */
  if (!hb()) return; const fought = S.barkFought === S.day || S.barkFought === S.day - 1;
  if (fought && !(S.hbDown && S.hbDown > tick - 12000)) S.hbParty = S.day;
  for (const s of S.sv) { if ((s.fightT || 0) > 1500) { s.fatigue = Math.min(100, (s.fatigue || 0) + 20); } s.fightT = 0; }   /* a hard night's fighting: rest sooner today */
}
/* ---- round 1 beyond the plan (owner, 20 Dec: "What about like calling for help and working together? ... Go beyond what I told you") ----
   Calling for help: someone with zombies on them shouts; the nearest fit fighters, and brave enough friends, drop what they're doing and come.
   Covering: when someone falls back from a crowd, a steady fighter close by steps in ("Go! I've got you!").
   Warning: someone who sees a zombie creeping up on a person working outside shouts a warning; the warned person runs in (or turns to fight).
   Thanks: someone pulled out of a fight thanks their rescuer the next time both are free (a big bond).
   Comfort: in the evening a friend sits with someone who is grieving; each talk shortens the grief by a day. */
const hbN = (k) => { const t = S.hbStat || (S.hbStat = {}); t[k] = (t[k] || 0) + 1; };
const hbOnMe = (s) => S.z.filter((z) => hbZ(z) && z.target === s && ['zchase', 'zattack', 'zrecover'].includes(z.mode) && dist(z.w, s.w) < 1.6);
const hbBusy = (q) => ['down', 'hospital', 'away', 'errand', 'rescueTo', 'rescueCarry', 'hide', 'hiding'].includes(q.mode) || q.rescuing || q.carrying || q.fleeT > 0 || (q.carriedLoot && q.carryAmt);
function hbCallHelp(s) {
  const on = hbOnMe(s); if (!on.length || (s.helpT || 0) > tick || lastStand()) return;
  const fighter = isFighter(s); if (fighter && (on.length < 2 || s.hp > s.max * .6)) return;   /* round 2: a fighter calls only when two are on them and they're hurt */ s.helpT = tick + 1200;
  const n = dl(s, 'nerve'); bark(s, 'help', {}, { pri: 2, line: n < 0 ? 'Help me! Please!' : n > 0 ? 'Need a hand over here!' : 'Help! Over here!', style: 'shout' }); hbN('callHelp');
  const z = on[0]; let k = 0;
  const crowd = S.z.filter((y) => hbZ(y) && dist(y.w, s.w) < 3).length;   /* round 2: answer only from outside a fight, and not into a crowd bigger than your nerve */
  for (const q of S.sv.filter((x) => x !== s && hbOut(x) && !hbBusy(x) && !HB_COMBAT.includes(x.mode) && dist(x.w, s.w) < 7 && crowd < hbCrowdN(x) + 1).sort((a, b) => dist(a.w, s.w) - dist(b.w, s.w))) {
    if (k >= 2) break; if (hbOnMe(q).length || (fenceOn() && !mayChase(q, z))) continue;
    const ok = isFighter(q) ? canFight(q) : hbFriend(q, s) && dl(q, 'nerve') >= 0 && q.hp > q.max * .6 && on.length === 1 && (q.fear || 0) < 50; if (!ok) continue;
    engage(q, z); q.why = `Answering ${s.name}'s call for help`; story(q, `Answered ${s.name}'s call for help`, 2, `${fn1(s)} called for help and ${fn1(q)} came running.`, [s.id, q.id]); story(s, `${q.name} came when they called for help`, 2); if (!k) bark(q, 'coming', {}, { pri: 2, line: ['Coming!', "Hold on, I'm coming!", 'On my way!'][Math.floor(rnd() * 3)], style: 'shout' }); k++; hbN('answer');
  }
}
function hbCover(s, z) {   /* after s falls back from a crowd */
  const q = S.sv.filter((x) => x !== s && hbOut(x) && !hbBusy(x) && isFighter(x) && canFight(x) && dl(x, 'nerve') >= 0 && (x.fear || 0) < 50 && dist(x.w, s.w) < 5 && hbOnMe(x).length < 2 && (!fenceOn() || mayChase(x, z))).sort((a, b) => (hbFriend(b, s) ? 1 : 0) - (hbFriend(a, s) ? 1 : 0) || dist(a.w, s.w) - dist(b.w, s.w))[0];
  if (!q) return; engage(q, z); q.why = `Covering ${s.name} while they fall back`; story(q, `Covered ${s.name} as they fell back`, 3, `${fn1(s)} fell back from a crowd and ${fn1(q)} stepped in to cover.`, [s.id, q.id]); story(s, `Fell back from a crowd; ${q.name} covered them`, 3); bark(q, 'cover', {}, { pri: 2, line: ['Go! I\'ve got you!', 'Fall back, I\'ll cover!', 'Move! I\'m on it!'][Math.floor(rnd() * 3)], style: 'shout' }); hbN('cover');
}
function hbWarn(s) {
  if (HB_COMBAT.includes(s.mode) || hbBusy(s) || (s.warnT || 0) > tick || insideBuilding(s)) return;
  const z = S.z.find((z) => hbZ(z) && dist(z.w, s.w) < 3 && (z.target === s || dist(z.w, s.w) < 2.2) && z.mode !== 'zattack'); if (!z) return;
  const q = S.sv.find((x) => x !== s && hbOut(x) && !x.sleeping && dist(x.w, s.w) < 8 && dist(x.w, z.w) > 1.5); if (!q) return;
  s.warnT = tick + 1500; bark(q, 'warn', {}, { pri: 2, line: [`Behind you, ${s.name.split(' ')[0]}!`, `${s.name.split(' ')[0]}, watch out!`, `Zombie! ${s.name.split(' ')[0]}, move!`][Math.floor(rnd() * 3)], style: 'shout' }); hbN('warn');
  s.fear = Math.min(100, (s.fear || 0) + 20);
  if (isFighter(s) && canFight(s)) { engage(s, z); s.why = `Warned by ${q.name}: turning to fight`; }
  else { startHide(s, z); if (s.mode === 'hide') s.why = `Warned by ${q.name}: running inside`; }
}
function hbSaved(r, q) { if (!hb() || !r || !q || r === q || !q.name) return; persOf(q).saved = { id: r.id, n: r.name, d: S.day }; hbN('saved'); story(q, `Pulled out of a fight by ${r.name}`, 4, `${fn1(q)} went down and ${fn1(r)} got them out.`, [q.id, r.id]); story(r, `Pulled ${q.name} out of a fight`, 4); }
function hbThanks() {
  for (const q of S.sv) { const sv = q.pers && q.pers.saved; if (!sv || !hbOut(q) || !freeNow(q) || q.hp < q.max * .5) continue; if (sv.d < S.day - 3) { q.pers.saved = null; continue; }
    const r = S.sv.find((x) => x.id === sv.id); if (!r || !hbOut(r) || !freeNow(r) || dist(r.w, q.w) > 10) continue;
    q.pers.saved = null; addBond(q, r, 12); story(q, `Thanked ${r.name} for saving them`, 3); story(r, `${q.name} thanked them for the rescue`, 2); persMood(q, 2, r.name + ' saved them'); persSay(q, r, [['You pulled me out. Thank you.', 'You would have done the same.'], ['I owe you my life.', "Do my dishes for a week and we're even."], ['Thanks for coming back for me.', 'I was never going to leave you there.']][Math.floor(rnd() * 3)]); hbN('thanks'); return; }
}
function hbComfort() {
  for (const s of S.sv) { if (!grieving(s) || !hbOut(s) || !freeNow(s) || s.comfortD === S.day) continue;
    const f = S.sv.find((q) => q !== s && hbOut(q) && freeNow(q) && hbFriend(q, s) && dist(q.w, s.w) < 8); if (!f) continue;
    s.comfortD = S.day; s.pers.grief.until -= 1; story(s, `${f.name} sat with them in their grief`, 2); story(f, `Sat with ${s.name}, who is grieving`, 2); persMood(s, 2, f.name + ' sat with them'); addBond(s, f, 3); const n = s.pers.grief.n.split(' ')[0];
    persSay(s, f, [[`I keep thinking about ${n}.`, 'Me too. I really miss them.'], [`${n} would have laughed at that.`, 'They really would. They laughed at everything.'], ["I can't sleep.", "I'll stay up with you, then."]][Math.floor(rnd() * 3)]); hbN('comfort'); return; }
}
/* ---- round 2 (same ask): what round 1's runs showed, and three more human things ----
   Round 1 runs: fighters dropped their own fights to answer calls and piled into crowds (more knock-downs), and the breather fired about
   16 times a day. Now: only people not already fighting answer, never into a crowd bigger than their nerve, a fighter calls only when two
   are on them and they are hurt, and the breather comes after a longer fight with nothing within 4 tiles.
   New: someone steady takes charge when zombies come into town ("Everyone inside!") and the workers near them go in; a partner under
   attack makes their partner forget fear and hit harder for a few seconds; a jumpy person who was knocked down has nightmares. */
function hbLead() {
  if ((S.hbLeadT || 0) > tick || S.z.filter((z) => hbZ(z) && Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y))).length < 5) return;
  const L = S.sv.filter((q) => hbOut(q) && !hbBusy(q) && dl(q, 'nerve') >= 0).sort((a, b) => (dl(b, 'nerve') + dl(b, 'social')) - (dl(a, 'nerve') + dl(a, 'social')))[0]; if (!L) return;
  const go = S.sv.filter((q) => q !== L && hbOut(q) && !hbBusy(q) && !isFighter(q) && !HB_COMBAT.includes(q.mode) && !insideBuilding(q) && S.z.some((z) => hbZ(z) && dist(z.w, q.w) < 8)); if (!go.length) return;
  S.hbLeadT = tick + 6000; story(L, 'Called everyone inside when zombies came', 2, `${fn1(L)} called everyone inside when zombies got into town.`); bark(L, 'lead', {}, { pri: 2, line: ['Everyone inside! Fighters with me!', 'Get inside! Now!', 'Inside, all of you! We hold here!'][Math.floor(rnd() * 3)], style: 'shout' }); hbN('lead');
  for (const q of go) { const z = S.z.filter(hbZ).sort((a, b) => dist(a.w, q.w) - dist(b.w, q.w))[0]; if (!z) continue; startHide(q, z); if (q.mode === 'hide') { q.why = `${L.name} called everyone inside`; hbN('ledIn'); } }
}
function hbRage(s) {   /* a partner under attack close by */
  if (!s.partner || hbBusy(s) || (s.rageT && s.rageT > tick - 1200)) return;   /* audit, 20 Dec: never drop someone they are carrying */ const p = S.sv.find((q) => q.id === s.partner); if (!p || !p.w || dist(p.w, s.w) > 6) return;
  if (!(p.mode === 'down' || hbOnMe(p).length)) return; s.rageT = tick + 600; s.fear = 0; hbN('rage'); story(s, `Defended ${p.name}`, 3, `${fn1(s)} charged in to defend ${fn1(p)}.`, [s.id, p.id]);
  bark(s, 'rage', {}, { pri: 2, line: `Get away from ${p.name.split(' ')[0]}!`, style: 'shout' }); if (isFighter(s) && canFight(s) && !HB_COMBAT.includes(s.mode)) { const z = hbOnMe(p)[0] || S.z.filter((y) => hbZ(y) && dist(y.w, p.w) < 4).sort((a, b) => dist(a.w, p.w) - dist(b.w, p.w))[0]; if (z && (!fenceOn() || mayChase(s, z))) { engage(s, z); s.why = `Defending ${p.name}`; } }
}
function hbNightmare() {
  for (const s of S.sv) { const b = s.pers && s.pers.bad; if (!s.sleeping || !b || b.until <= S.day || dl(s, 'nerve') >= 0 || rnd() > .5) continue;
    s.fatigue = Math.min(100, (s.fatigue || 0) + 10); persMood(s, -1, 'nightmares'); emote(s, '😱', 120, true); hbN('nightmare'); }
}
/* ---- round 3 (same ask) ----
   Fear spreads: a scream makes people close by more nervous (the jumpy most), the way a calm voice settles them.
   Never alone out there: when a jumpy person sets off to gather, a free friend close by comes along and gathers next to them. */
function hbScream(s) { for (const q of S.sv) if (q !== s && hbOut(q) && dist(q.w, s.w) < 5) q.fear = Math.min(100, (q.fear || 0) + (dl(q, 'nerve') < 0 ? 15 : dl(q, 'nerve') > 0 ? 3 : 8)); hbN('scream'); }
let hbBuddyOn = false;
function hbBuddy(s) {
  if (!hb() || hbBuddyOn || dl(s, 'nerve') >= 0) return;
  const q = S.sv.find((x) => x !== s && hbOut(x) && ['free', 'wait'].includes(x.mode) && !x.gatherAt && !hbBusy(x) && hbFriend(s, x) && dist(x.w, s.w) < 6 && !urgentNeed(x) && x.job !== 'Guard'); if (!q) return;
  hbBuddyOn = true; q.buddyAt = s.dest ? { ...s.dest } : { ...s.w }; let ok = false; try { ok = tryGather(q); } finally { hbBuddyOn = false; q.buddyAt = null; }
  if (ok) { q.why = `Going along with ${s.name}: nobody gathers alone`; emote(s, '🤝', 90); hbN('buddy'); addBond(s, q, 1); }
}
/* ---- Getting to know a few at a time (owner, 20 Dec, on a call: "with so many survivors, you can't really get engaged with so many
   different stories or, like, how they feel"; mockups approved: "Yes build it first") ----
   Each person keeps a short story (the last 12 things that mattered: rescues, thanks, falling back, a loss, a new friend). What happens
   at night becomes the story of the night at the top of the morning report (3 lines about named people). At 7:00 a spotlight card picks
   the 2 people with the most going on; "Follow them today" sends a small "A moment" banner when something happens to them that day.
   Each person's card shows their story. Off with window.ZH_STORY = 0 (or with ZH_HB = 0). */
const stOn = () => hb() && window.ZH_STORY !== 0;
const stNight = () => S.hour >= 20 || S.hour < 6;
const fn1 = (q) => (q && q.name ? q.name.split(' ')[0] : 'someone');
function story(s, t, w = 1, line = null, ids = null) {   /* t: the line on their own card; line: the sentence for the night story */
  if (!stOn() || !s || !s.name) return; const p = persOf(s), L = p.story || (p.story = []);
  if (L.length && L[L.length - 1].t === t && L[L.length - 1].d === S.day) return; L.push({ t, d: S.day, w }); if (L.length > 12) L.shift();
  if (line) { if (stNight()) { const N = S.stNight || (S.stNight = []); if (!N.some((x) => x.t === line)) { N.push({ t: line, w, ids: ids || [s.id] }); if (N.length > 30) N.shift(); } } }
  const F = S.follow; if (F && F.d === S.day && F.ids.includes(s.id) && w >= 2 && !stNight() && (s.momentT || 0) < tick) { s.momentT = tick + 3000; note('important', `⭐ A moment: ${fn1(s)}: ${t}`, { at: s.w, who: s }); hbN('moment'); }
}
function stBond(a, b, k) { if (!stOn()) return; const c = k === 'close'; story(a, `${c ? 'Close friends' : 'Became friends'} with ${b.name}`, c ? 3 : 2, `${fn1(a)} and ${fn1(b)} ${c ? 'are close friends now' : 'became friends'}.`, [a.id, b.id]); story(b, `${c ? 'Close friends' : 'Became friends'} with ${a.name}`, c ? 3 : 2); }
function storyNightHtml() {   /* for the morning report: up to 3 lines, the weightiest first; then the list starts again */
  const N = (S.stNight || []).slice(); S.stNight = []; if (!stOn() || !N.length) return '';
  const top = N.map((x, i) => ({ ...x, i })).sort((a, b) => b.w - a.w || a.i - b.i).slice(0, 3).sort((a, b) => a.i - b.i);
  const rows = top.map((x) => { const q = S.sv.find((y) => y.id === x.ids[0]); return `<div class="phR tall">${q ? pplFace(q) : ''}<span class="tx" style="white-space:normal">${esc(x.t)}</span></div>`; }).join('');
  hbN('nightStory'); return `<div class="phSec">The story of the night</div><div class="phCard">${rows}</div>`;
}
function spotlight() {   /* 7:00: the two with the most going on in the last two days */
  if (!stOn() || S.spotD === S.day || S.day < 3 || (S.sv || []).length < 4) return;
  const sc = (q) => ((q.pers && q.pers.story) || []).filter((e) => e.d >= S.day - 1).reduce((t, e) => t + e.w, 0);
  const c = S.sv.filter((q) => q.name && q.hp > 0 && !['away', 'errand'].includes(q.mode)).map((q) => [q, sc(q)]).filter(([, v]) => v >= 2).sort((a, b) => b[1] - a[1]);
  if (c.length < 2 || c[0][1] < 3) return; S.spotD = S.day;
  const [a, b] = [c[0][0], c[1][0]], last = (q) => { const L = (q.pers.story || []).filter((e) => e.d >= S.day - 1); return L.sort((x, y) => y.w - x.w)[0]; };
  const dial = (q) => PDIALS.filter((x) => persOf(q).d[x.k]).map((x) => persWord(x.k, persOf(q).d[x.k])).slice(0, 2).join(' · ') || PSLEEP[persOf(q).sleep];
  const face = (q) => `<div style="text-align:center;width:124px"><div style="transform:scale(1.45);margin:14px 0 18px;display:grid;justify-items:center">${pplFace(q)}</div><b>${esc(fn1(q))}</b><div style="font-size:12px;opacity:.8">${esc(dial(q))}</div></div>`;
  const line = (q) => { const e = last(q); return e ? `<b>${esc(fn1(q))}:</b> ${esc(e.t)}` : ''; };
  hbN('spotlight');
  showEventPopup({ title: `Today: ${fn1(a)} and ${fn1(b)}`, text: `<div style="display:flex;gap:12px;justify-content:center;margin:6px 0 10px">${face(a)}${face(b)}</div><div style="font-size:15px;line-height:1.45;text-align:left">${line(a)}<br>${line(b)}</div>`,
    buttons: [{ label: '⭐ Follow them today', rec: true, fn: () => { S.follow = { ids: [a.id, b.id], d: S.day }; } }, { label: 'Not today' }] });
}
function storyHtml(u, tall) {   /* the person's card: their story, newest first */
  if (!stOn() || !u.pers) return ''; const L = (u.pers.story || []).slice(-6).reverse(); if (!L.length) return '';
  const f = S.follow && S.follow.d === S.day && S.follow.ids.includes(u.id);
  return `<div class="phSec">${f ? '⭐ ' : ''}Their story</div><div class="phCard">${L.map((e) => tall('', esc(e.t), 'Day ' + e.d)).join('')}</div>`;
}
function hbTick() {   /* every 15 ticks */
  if (!hb()) { if (tick % 600 === 7) for (const s of S.sv) s.fear = 0; return; }
  for (const s of S.sv) { if (!hbOut(s)) { if (s.mode !== 'away') s.fear = Math.max(0, (s.fear || 0) - 6); continue; } hbFear(s); if (tick % 30 === 7) { hbCallHelp(s); hbWarn(s); hbRage(s); } s.fightT = Math.max(0, (s.fightT || 0) + (HB_COMBAT.includes(s.mode) ? 15 : insideBuilding(s) ? -20 : -5)); }
  if (tick % 60 === 7) hbLead();
  const r = S.z.some((z) => z.human && z.hp > 0 && !z.escaped && Wd.inTown(Math.floor(z.w.x), Math.floor(z.w.y)));
  if (r) S.hbRaid = 1; else if (S.hbRaid) { S.hbRaid = 0; hbRaidOver(); }
}
window.ZH_HUMAN = { hb, hbFear, hbCrowdN, hbBoxed, hbCrowd, hbRetreat, hbRange, hbRaidRole, hbChaseGive, hbRaidOver, hbPairSc, hbHelpR, hbRescueSc, hbRescueCrowd, hbTired, hbDmg, hbRec, hbBreath, hbDowned, hbAvoid, hbWorkMul, hbHour, hbDawn, hbTick, fearOf, hbCallHelp, hbCover, hbWarn, hbSaved, hbThanks, hbComfort, hbLead, hbRage, hbNightmare, hbScream, hbBuddy, story, stBond, storyNightHtml, spotlight, storyHtml };
