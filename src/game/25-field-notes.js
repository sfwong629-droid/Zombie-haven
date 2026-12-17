/* ---------------- 3D.79 Field Notes (owner, Nov 8): the first time a feature, a zombie type or a profession shows up, a short card
   says what it is and what to do about it. The game pauses while it is open. Every note stays readable in Guide → Field Notes. ---------------- */
const INTRO = {
  // zombies
  'z:walker': ['🧟', 'Walker', 'Weak alone, a problem in a crowd, and they pile up at night. Slow, dim and very, very persistent.', 'Fighters handle them. Close the walls so they have to break through; keep non-fighters inside when a crowd comes.'],
  'z:crawler': ['🧟', 'Crawler', 'The slowest zombie, and easy to miss in the grass. Lost its legs, kept its appetite.', 'Look before sending workers out: it gets the people who think the coast is clear.'],
  'z:runner': ['🏃', 'Runner', 'Fast, fragile, and at the door before you are. Did cardio before the end and never stopped.', 'Guards and Police on watch catch them; walls slow them. Keep workers near a door at night.'],
  'z:bloated': ['🤢', 'Bloated', 'Tough, slow, and hits like a fridge. Ate well before it died.', 'Gang up on it with two fighters. A Gas Mask or Hazmat Suit cuts its damage.'],
  'z:spitter': ['🤮', 'Spitter', 'Spits from a few tiles away. Acid reflux, weaponised.', 'Close in fast or shoot it first. A Gas Mask or Hazmat Suit cuts the acid.'],
  'z:brute': ['💪', 'Brute', 'Breaks walls and buildings fast and hits like a truck. Never skipped arm day.', 'Focus it with your best fighters and guns. Stone walls hold it longer than wood.'],
  'z:thrower': ['🪨', 'Thrower', 'From about four tiles: slow to wind up, hits hard. Throws rubble like it is angry at the rubble.', 'Rush it between throws, or outrange it with rifles. Walls block its line.'],
  'z:sporehead': ['🍄', 'Sporehead', 'Every attack is a three-hit combo: claw, claw, headbutt. Has a mushroom where the brain was.', 'Keep your distance between its combos, or fight it with ranged weapons.'],
  'z:screamer': ['😱', 'Screamer', 'The shriek hurts everyone close and calls more zombies. Knows one note and uses it.', 'Kill it from range before it screams, and don\'t let your people bunch up near it.'],
  'z:riot': ['🛡️', 'Riot Zombie', 'Blades and knives do half damage. Still on duty. Still in riot gear.', 'Use blunt weapons or guns on it.'],
  'z:burnt': ['🔥', 'Burnt Zombie', 'Sets any building it hits on fire. Still smouldering, still cranky.', 'Keep it away from buildings. A Firefighter Turnout Gear puts fires out faster, and rain helps.'],
  'z:lasher': ['🪢', 'Lasher', 'Hooks anyone with a gun, bow or crossbow from 2 tiles, drags them in and paralyses them for about 8 seconds. Arms far too long and a grudge against archers.', 'Kill it first. Keep melee fighters near your shooters; Guards often brace and hold their ground.'],
  'z:rotbomb': ['💥', 'Rotbomb', 'It bursts on death and hurts everyone and every wall close by, zombies too. A clown full of rot. Nobody laughs when it pops.', 'Shoot it at range or let it die outside the walls. Gas masks halve the damage.'],
  'z:dog': ['🐕', 'Infected Dog', 'Fast and low; goes for workers out at the trees and rocks. Still a good boy at heart. The heart is not in charge.', 'Gather in pairs, keep a fighter nearby, and walls keep it out.'],
  'z:leaper': ['🦘', 'Leaper', 'Jumps Wood Fences and Gates and lands inside. A Log Palisade or anything stronger stops it. Weak and fast. The hurdler off the Go-Bars wrapper, still going for a personal best.', 'Upgrade the fence where it comes over, and keep a fighter inside the walls.'],
  'z:digger': ['⛏', 'Digger', 'Digs under a wall instead of breaking it, then bursts up out of the ground on the far side. A dirt mound shows where, a few seconds before. Tough and slow. Ate his lunch tin down the quarry for ten years, and still has not come up for air.', 'Post a fighter at the mound before it opens. Walls do not stop it: keep fighters inside, and hit it as it rises.'],
  'z:nurse': ['✚', 'Nurse', 'Gets a fallen zombie near her back on its feet: she kneels, pumps its chest and pulls it up by the arm, every few seconds. Weak and slow, so she hangs back. Staff of the Sunnyside Rest Home, still doing her rounds; every box on her chart is ticked.', 'Find her at the back and put her down first. A body she has not finished with stays down.'],
  'z:alpha': ['👑', 'The Alpha', 'Zombies near it move 20% faster. Middle management of the dead.', 'Kill it and the horde breaks. Use Focus the boss on it.'],
  'z:raider': ['🏴', 'Raiders', 'They slip in through the gate, steal supplies, start fires and run. The living, and worse company.', 'Police Officers spot and hit raiders best. Keep fighters near the stores and gate; a beaten raider drops what they took.'],
  'boss:mutant': ['☠', 'Boss: Mutant Zombie', 'While it lives, no other zombies join the night. Huge, ugly and in charge tonight.', 'Kill the boss and the night goes quiet. Traps, a Noise Lure and Focus the boss all help. Scouts warn you at noon on boss days.'],
  'boss:bloater': ['☠', 'Boss: Bloater Queen', 'Slow, enormous and very hard to kill. Royalty, by sheer volume.', 'Wear it down from range; keep fighters spread out.'],
  'boss:stalker': ['☠', 'Boss: Stalker', 'Patient, fast, and fond of anyone walking alone.', 'Keep everyone inside or in groups and bring it down with several fighters at once.'],
  'boss:butcher': ['☠', 'Boss: The Butcher', 'Hits harder than anything else out there, and knows it.', 'Don\'t trade blows with it alone. Traps, walls and guns.'],
  // professions
  'job:Guard': ['🛡️', 'Guard', '20% more HP, 20% less damage taken. Stands in the way for a living.', 'Put Guards on guard posts and at the gate. Every town needs at least two fighters.'],
  'job:Police Officer': ['👮', 'Police Officer', 'Longer range, spots sneaking raiders sooner and hits raiders harder. Still reads raiders their rights. Shoots anyway.', 'Give them a gun, and keep ammo coming.'],
  'job:Scavenger': ['🎒', 'Scavenger', 'Fights a little, brings in scrap and wood, runs the Scrapyard and Lumber Camp. Finds treasure in other people\'s bins.', 'Send them on expeditions and to the wrecks around town.'],
  'job:Medic': ['⚕️', 'Medic', 'Patches people up in the field and gets the downed back on their feet. Has seen worse.', 'Keep one near the fighting. Care is slower without a Medic on staff.'],
  'job:Engineer': ['🔧', 'Engineer', 'Researches at the Workbench and Workshop, digs stone at the Quarry, builds and repairs fastest. Fixes things by looking at them sternly.', 'Staff the Workshop to unlock gear and buildings.'],
  'job:Mechanic': ['⚙️', 'Mechanic', 'Runs the Generator (a quarter less fuel), Fuel Still, Ammo Bench, Factory and Electric Pump. Speaks fluent engine.', 'Without a Mechanic those buildings run at a quarter. One Mechanic per machine building is ideal.'],
  'job:Farmer': ['🌾', 'Farmer', 'Grows food and draws water: Garden Plots, Farms, Rain Collectors, Wells, the Greenhouse. Talks to the plants. The plants are the only ones who listen.', 'Food and water first: a hungry town stops growing and people leave.'],
  'job:Cook': ['🍳', 'Cook', 'Every Canteen meal fills more, so rations go further. Can make beans taste like more beans.', 'One Cook on shift saves a lot of food in a big town.'],
  'job:Civilian': ['🙂', 'Civilian', 'Fills any job a bit below the right worker, and carries twice the load. Very keen, no qualifications.', 'Give them a profession from the survivor panel when the town needs one.'],
  // features
  'f:night': ['🌙', 'Nights', 'At dusk a horde comes in three waves: the big one first, then two smaller pushes. Kill them all and the night goes quiet.', 'Get people inside before dark, keep fighters at the walls, and heal up during the day.'],
  'f:down': ['🩸', 'Downed survivors', 'A survivor knocked to 0 HP is down: they bleed out unless someone carries them to medical care in time.', 'Tap Send rescue on the alert. A medical building and a Medic give them much longer.'],
  'f:boss': ['☠', 'Boss night', 'Scouts saw a boss gathering a horde. It attacks tonight at 21:00.', 'Re-arm the traps, set a Noise Lure, give the gunners ammo and heal the hurt (a Medical Tent: hurt fighters go there before dark). Anyone downed: tap them, then Bandage or Send rescue.'],
  'f:rank': ['🏡', 'Levelling up the Haven', 'The Haven grows through 20 levels. Each needs enough people and buildings; then press Upgrade and wait (3x faster while you play).', 'Each level unlocks buildings and beds, and lets the zombies get tougher too. Upgrade when you are ready.'],
  'f:ceiling': ['☠', 'The threat follows your level', 'Zombies grow with your Haven level, never just because days pass.', 'If the nights feel too hard, hold off on the next upgrade and build up first.'],
  'f:explore': ['🧭', 'Expeditions', 'Send a squad out to scavenge places on the map: food, scrap, medicine, fuel, ammo, and sometimes survivors.', 'Higher risk brings more loot and more danger. Always keep a fighter at home.'],
  'f:power': ['⚡', 'Power', 'Generators burn fuel and each gives 4 power. Powered buildings take it in order: water first, the Ammo Factory last.', 'Keep fuel coming (Gas Station trips, wrecks, a Fuel Still). Food and water never depend on power.'],
  'f:ammo': ['🔸', 'Ammo', 'Guns now use rounds from the town stock (the 🔸 count). Out of ammo, a gunner clubs with the empty gun.', 'A Mechanic at an Ammo Bench makes about 16 rounds a day. Crossbows and melee never need ammo.'],
  'f:traps': ['🔺', 'Traps', 'Spike Strips, Barbed Wire and (rank 3) the Noise Lure go on any open ground, inside or outside the walls: best on the paths zombies come along.', 'They wear out: re-arm them with scrap before the night, especially on boss days.'],
  'f:convoy': ['🚚', 'The comeback convoy', 'When the town is down to its last few people, a convoy sometimes finds it with help and supplies.', 'Use the second chance: food and water first, then beds.'],
  'f:fire': ['🔥', 'Fire', 'A burning building spreads fire and stops working.', 'People rush to put it out; Firefighter Turnout Gear helps. Burnt buildings can be repaired.'],
  'f:trader': ['🛒', 'The trader', 'A travelling trader visits by day with goods to swap.', 'Trade spare food or water for what you lack. They leave at dusk.'],
};
const introOff = () => !!S.introOff || (/[?&]test=/.test(location.search) && !window.ZH_INTRO);
function intro(key) {   /* show a Field Note once per game */ if (ZOO) return;   /* 3D.152 no tips on the test pages */
  S.intro = S.intro || {}; if (S.intro[key]) return false; const d = INTRO[key] || (key.startsWith('b:') && DEFS[key.slice(2)] && [ '🏗️', DEFS[key.slice(2)].name, BDESC[key.slice(2)] || '', 'Tap it to see how it is doing, who works there and what it needs.' ]); if (!d) return false;
  S.intro[key] = S.day || 1; if (introOff()) return true;
  if (!key.startsWith('z:') && !key.startsWith('boss:')) { radio('dj', `${rLine(/^f:(night|down|boss|ceiling|fire)$/.test(key) ? 'note' : 'tip')} ${d[1]}. ${String(d[2]).split('. ')[0].replace(/\.$/, '')}.`, { key: 'fn' + key, title: d[1], more: `<div style="text-align:left"><b>What it is</b><br>${d[2]}<br><br><b>What to do</b><br>${d[3]}</div><div class="sm" style="margin-top:8px">Guide → Field Notes keeps every note.</div>` }); return true; }   /* 3D.135 */
  let pic = '';   /* 3D.102: a new zombie gets its picture, seen from the game's iso angle, in the middle of the card */
  if (key.startsWith('z:') || key.startsWith('boss:')) { try { const zi = window.ZH3D && ZH3D.zombieIso, bk = key.startsWith('boss:') && (BOSS_KINDS[key.slice(5)] || BOSS_KINDS.mutant), mk = bk ? (ZH3D.bossModel ? ZH3D.bossModel(key.slice(5)) : bk.look) : key.slice(2) /* 3D.571 owner, 17 Dec: the Mutant's card showed the old zombie (bk.look 'boss' has no model of its own): a boss kind is drawn with its own model */, u = key === 'z:raider' ? (window.ZH3D && ZH3D.raiderIso ? ZH3D.raiderIso((S.z.find((z) => z.type === 'raider' && z.hp > 0 && z.wpn) || {}).wpn) : null) /* 3D.178 bug A5: a raider is a person, not a walker; 3D.187: holding the weapon of the raider that came */ : zi && zi(mk); if (u || (zi && key !== 'z:raider')) { pic = `<div style="text-align:center;margin:-4px 0 6px"><img src="${u || ZPIC_NONE}" data-zpic="${key === 'z:raider' ? '' : mk}" alt="" style="width:170px;height:170px;object-fit:contain;filter:drop-shadow(0 6px 4px rgba(0,0,0,.35))"></div>`; if (!u) zPicLater(mk, () => ZH3D.zombieIso(mk)); } } catch (e) { pic = ''; } }
  if (phoneOn()) {   /* 3D.372 (W249, W270 rule 6): the tip card says one line; what it is and the rest behind More */
    const one = String(d[3]).split(/(?<=\.)\s/)[0], kind = key.startsWith('boss:') ? 'New boss' : key === 'z:raider' ? 'New enemy' : 'New zombie';
    showEventPopup({ title: '', text: `<div class="tipP">${pic || `<div class="tipEm">${d[0]}</div>`}<small class="tipK">${kind}</small><b class="tipN">${esc(d[1])}</b><div class="tipL">${one}</div>`
      + `<div class="tipMore"><button class="tipMb" type="button" onclick="this.parentNode.classList.toggle('open')">More <i>›</i></button><div class="tipF"><b>What it is</b><br>${d[2]}<br><br><b>What to do</b><br>${d[3]}</div></div></div>`,
      buttons: [{ label: 'Got it', rec: true }, { label: 'No more tips', fn: () => { S.introOff = true; hvQuiet(); say('Tips are off. Turn them back on in Guide → Field Notes.', true); } }] });
    return true;
  }
  showEventPopup({ title: `${d[0]} NEW: ${d[1].toUpperCase()}`, text: `${pic}<div style="text-align:left"><b>What it is</b><br>${d[2]}<br><br><b>What to do</b><br>${d[3]}</div><div class="sm" style="margin-top:8px">Field Notes keeps every note: Guide → Field Notes.</div>`,
    buttons: [{ label: 'Got it' }, { label: 'No more tips', fn: () => { S.introOff = true; hvQuiet(); say('Tips are off. Turn them back on in Guide → Field Notes.', true); } }] });
  return true;
}
/* 3D.102 the opening cutscene of a new game (owner): four survivors run off the north-east highway with two zombies on their heels,
   lose them, find a broken-down farm (a 5x5 wood fence with gaps) in the middle of the map, see the scrap lying around and put the
   camp up there. The camera follows them zoomed in; the HUD is hidden behind letterbox bars; Skip jumps straight to the built camp.
   W313 (owner, 13 Dec: "W313 yes"): the run starts before dawn, at 04:40, and ends at sunrise; five walkers chase the four along the road and
   down to the ramp, and turn back as the sky lightens (staged: they hurt nobody and are gone when the scene ends). Then the clock reads 06:00, day 1. */
const CUT_HR0 = 4 + 40 / 60, CUT_HR_RATE = .0004, CUT_HR_HOLD = 5.93;   /* the scene's clock: 04:40, then about 1.3 game hours over the run; it waits just short of sunrise for the last line */
const CUT_ZY = [-.3, .55, .1, .75, -.1];   /* the walkers' places across the road, behind the last of the four */
const CUT_FENCE = (() => { const o = [], x0 = 11, y0 = 14, N = 8;   /* 16 Dec (owner: "maybe the fence shouldn't be in that shape"): the uncle's old stock pen, a plain 8 x 8 square (two tiles clear round the Camp, so people can pass each other and build beside it) with the Camp in the middle (STARTS hq 8,11 + OFF = 14,17) */ for (let i = 0; i < N; i++) { o.push([x0 + i, y0], [x0 + i, y0 + N - 1]); if (i > 0 && i < N - 1) o.push([x0, y0 + i], [x0 + N - 1, y0 + i]); } return o; })();
const CUT_GAP = new Set(['14,14', '15,14']);   /* the pen's open gateway, north, facing the yard and the driveway */
const CUT_RUBBLE = new Set();   /* 16 Dec: no fallen panels; the pen reads as one square (some boards still weak, see hp below) */
const CUT_SPOT = [[14.6, 16.4], [13.5, 16.5], [15.6, 16.2], [13.4, 17.6]].map(([x, y]) => ({ x, y }));   /* Marcus, Amy, Lena, Ben: just north of the camp site */
/* W313 (the story build list, 22-STORY-TEXTS.md, step 3b "The escape, played"): the approved words in place of the old lines of 3D.102.
   Each line is [job, words]: the speaker is found by job among the four. Each line is shown once, as the subtitle with the speaker's name and
   job; over the speaker's head only a name tag (no speech bubble, so the words are never on screen twice). */
const CUT_LINES = {   /* W321: Act 3 and Act 4 (owner, 15 Dec: "Yes, use them", 45-STORY-OPENING-SLOWER.md section 8). '@bm' = the bitten man */
  run1: [['Guard', 'North fence is down. I know these roads. Stay on me.'], ['Scavenger', 'got two packs. no time for more']],
  bit: [['@bm', "I'm not turned! Please, wait for me!", { shout: 1, hold: 5600 }]],
  amy: [['Medic', "Don't stop for anyone who's been bitten. I'm sorry. Don't."]],
  call: [['Guard', 'Your call{, me}. Be quick.']],
  keepR: [['Medic', "That was right. It doesn't feel right."]],
  helpR: [['Guard', 'Ten seconds. Then we go.']],
  ben: [['Farmer', "I know a place. My uncle's farm. It's not far."]],
  truck: [['Guard', "...That's a Route 9 truck."]],
  farm: [['Farmer', "Those are my uncle's boots."]],
  pit: [['Scavenger', 'that was the whole camp. now it\'s us.'], ['Farmer', "Uncle's fire pit. Still has his last fire in it."], ['Medic', 'Four is enough to start with.']],
  done: [['Guard', 'You got us out{, me}. You call it.']],
};
const CUT_PIT0 = { x: 14.6, y: 17.6 };   /* the uncle's fire pit, inside the old fence */
const cutPit = () => (Wd.farmIsOn() ? { x: Wd.FARM.pit.x + 1, y: Wd.FARM.pit.y + 1 } : CUT_PIT0);   /* 16 Dec: on the farm, the farm's own pit (Wd.FARM.pit, where the Camp goes up), in the middle of the stock pen */
const CUT_BOOTS = [[12.3, 11.3], [12.9, 11.8], [13.7, 11.5], [13.5, 11.0]];   /* 16 Dec: on the farm the four stop in the yard in front of the barn ruin, Ben nearest the boots (Wd.FARM.barn.boots) */
const CUT_TRUCK = [[20.3, 9.1], [20.9, 9.6], [20.0, 9.9], [20.7, 8.8]];   /* 16 Dec: and at the ramp's foot they stop beside the Route 9 truck (Wd.FARM.truck) for Marcus's line */
const CUT_RS = .011;   /* the run's pace (tiles a tick): a jog, so the words keep up with the road */
const CUT_JOB0 = { Guard: 0, Medic: 1, Scavenger: 2, Farmer: 3 };   /* Marcus, Amy, Lena, Ben: the camp start's order, if a job is not found */
const cutWho = (job) => { const crew = S.sv.slice(0, 4); return crew.find((q) => q.job === job) || crew[CUT_JOB0[job]]; };
function clearDoorways() {   /* 3D.120 owner's video: the old farm fence ran across the Camp's doorway, so tired people walked up, failed to get in, and shuffled in front of it forever. Nothing but a gate may stand on a building's doorway */
  let n = 0; for (const b of world.buildings) { const t = Wd.approachTile(b), k = t.x + ',' + t.y, w = world.walls.get(k); if (w && w.type !== 'gate') { world.walls.delete(k); n++; } } if (n) Wd.bump(world); return n; }
function cutFence() {   /* the broken farm fence: placed on any new game (with or without the cutscene) */
  const door = new Set(world.buildings.map((b) => { const t = Wd.approachTile(b); return t.x + ',' + t.y; }));
  for (const [x, y] of CUT_FENCE) { const k = x + ',' + y; if (CUT_GAP.has(k) || door.has(k) || world.walls.has(k) || Wd.buildingAt(world, x, y)) continue; const def = Wd.WALL_DEFS.wood, h = (x * 7 + y * 13) % 5;
    const hp = CUT_RUBBLE.has(k) ? 0 : Math.round(def.hp * (h < 2 ? .45 : h < 4 ? .7 : 1)); world.walls.set(k, { x, y, type: 'wood', hp, max: def.hp, ...(CUT_RUBBLE.has(k) ? { broken: true } : {}) }); }
  if (edgeOn()) wallsToEdges(false);   /* 3D.375 the old farm fence stands on the lines too (it was free: nothing to refund) */
  Wd.bump(world); for (const q of S.sv) if (q.w && solidWall(q.w.x, q.w.y)) { const t = Wd.nearestWalkable(world, Math.floor(q.w.x), Math.floor(q.w.y)); if (t) q.w = { x: t.x + .5, y: t.y + .5 }; }   /* 3D.106: nobody starts inside the fence line */
}
const cutZoom = () => Math.max(.7, Math.min(1.1, VW / 430)) * ((1.25));
function cutStart(mode) {
  const run = mode === 'run', C = S.cut = { lift: 0, ph: run ? 'run' : 'build', t: 0, line: 0, lineT: 0, cx: 0, cy: 0, hq: null, z0: cutZoom(), build: !run };
  const crew = S.sv.slice(0, 4), y = Wd.HWY_Y + .5;
  if (!run) {   /* the real game after Hello: the camp is raised, then Day 1 */
    const hi = world.buildings.findIndex((b) => b.type === 'hq'); if (hi >= 0) C.hq = world.buildings.splice(hi, 1)[0]; Wd.bump(world);
    if (C.hq && campLesson()) { S.campAt = { x: C.hq.x, y: C.hq.y, rot: C.hq.rot | 0 }; C.hq = null; return cutEnd(false); }   /* 17 Dec: no camp raised by itself: the player builds it (campLesson) */
    crew.forEach((q, i) => { q.w = { ...CUT_SPOT[i] }; q.mode = 'hammer'; q.path = null; q.dest = null; q.moving = false; q.pv = { ...q.w }; q.cutGo = i; });
    S.hour = 6; C.hr = null; if (window.SND) SND.music(false, S.day); SFX('build'); centerOn(CUT_SPOT[0].x - .5, CUT_SPOT[0].y + .2, C.z0 * 1.9); C.cx = CUT_SPOT[0].x - .5; C.cy = CUT_SPOT[0].y + .2;
    document.getElementById('app').classList.add('cutMode'); cutUi(true); return;
  }
  crew.forEach((q, i) => { q.w = { x: 33.2 + i * .55, y: y + (i % 2 ? .95 : .15) }; q.mode = 'cutRun'; q.path = null; q.dest = null; q.moving = true; q.cutWp = 0; q.pv = { ...q.w }; });
  C.props = { camp: { x: SC_C.x, y: SC_C.y }, truck: Wd.farmIsOn() ? { ...Wd.FARM.truck } : { x: 15.5, y: 11.4, ry: .5 }, ...(Wd.farmIsOn() ? {} : { barn: { x: 11.2, y: 13.4, ry: 0 } }), pit: { ...cutPit() } };   /* W313 / 3D.436: on the farm the barn is the real one (Wd.FARM.barn) and the truck sits at the ramp's foot (Wd.FARM.truck); the highway camp and the fire pit are the opening's own props (js/render3d.js, syncOpening) */
  C.hr = CUT_HR0; S.hour = Math.floor(CUT_HR0); if (window.SND) SND.music(true, S.day);
  C.zs = [36.3, 37.0, 37.8, 38.7, 39.5].map((x, k) => { const yy = y + .5 + CUT_ZY[k]; spawn(x, yy, 'walker'); const z = S.z[S.z.length - 1]; z.w = { x, y: yy }; z.pv = { ...z.w }; z.mode = 'zchase'; z.stateTicks = 0; z.siege = false; z.cut = true; z.cutK = k; return z; });
  { const x = 35.4, yy = y + .6; spawn(x, yy, 'raider'); const m = S.z[S.z.length - 1]; m.w = { x, y: yy }; m.pv = { ...m.w }; m.human = true; m.mode = 'cutIdle'; m.stateTicks = 0; m.siege = false; m.cut = true; m.target = null; m.hp = m.max = 30; C.bm = m; }   /* the bitten man: runs with them, then falls behind */
  C.cx = 34.2; C.cy = y + .5; centerOn(C.cx, C.cy, C.z0 * 1.5);
  document.getElementById('app').classList.add('cutMode'); cutUi(true); sceneUi({ title: 'The run' }); const t = document.querySelector('#cutBox .ttl'); if (t) t.textContent = 'The run';
}
function cutUi(on) {
  let el = document.getElementById('cutBox');
  if (!on) { if (el) el.remove(); document.getElementById('app').classList.remove('cutMode'); return; }
  if (!document.getElementById('cutCss')) { const st = document.createElement('style'); st.id = 'cutCss'; st.textContent = `#app.cutMode #plaque,#app.cutMode #quest,#app.cutMode #adv,#app.cutMode #lmenu,#app.cutMode #gauge,#app.cutMode #btnHome,#app.cutMode #zoom,#app.cutMode #alerts,#app.cutMode #bottom,#app.cutMode #requestBox,#app.cutMode #nudge{display:none!important}
#cutBox{position:fixed;inset:0;z-index:60;pointer-events:auto;touch-action:none}#cutBox .bar{position:absolute;left:0;right:0;height:calc(11% + 120px + env(safe-area-inset-top,0px));background:#0d0a07;border-radius:0;transition:height .6s}/* 3D.376 (W277): the black bars run 120 px above and 200 px below the box, so on the iPhone's Home Screen copy (where iOS reports a shorter screen) nothing shows past them */ #cutBox .bar.t{top:-120px}#cutBox .bar.b{bottom:-200px;height:calc(15% + 200px + env(safe-area-inset-bottom,0px))}
#cutBox .sub{position:absolute;left:0;right:0;bottom:calc(3% + env(safe-area-inset-bottom,0px));padding:0 max(16px,env(safe-area-inset-left,0px));text-align:center;font:600 clamp(15px,2.4vw,21px)/1.3 system-ui,sans-serif;color:#f3e6c8;text-shadow:0 2px 0 #000;min-height:2.6em}#cutBox .sub b{color:#f0b84a}#cutBox .sub i{font-style:normal;font-weight:500;color:#bfae8a;font-size:.8em}body:has(#cutBox) #srPill,body:has(#cutBox) #hvHead,body:has(#cutBox) #hvRing{display:none!important}/* W313: the Search pill (and the chat head) stay hidden during the scene */
#cutBox .ttl{position:absolute;top:calc(2.6% + env(safe-area-inset-top,0px));left:0;right:0;text-align:center;font:800 clamp(14px,2vw,18px)/1 system-ui,sans-serif;letter-spacing:.2em;color:#bfae8a;text-transform:uppercase}
#cutBox .skip{position:absolute;right:max(14px,env(safe-area-inset-right,0px));top:calc(11% + env(safe-area-inset-top,0px) + 10px);background:rgba(13,10,7,.75);color:#f3e6c8;border:1.5px solid #6d5a3c;border-radius:8px;padding:7px 14px;font:700 14px system-ui,sans-serif;cursor:pointer}
#cutBox.out .bar{height:0}#cutBox.out .sub,#cutBox.out .ttl,#cutBox.out .skip{opacity:0;transition:opacity .4s}`; document.head.appendChild(st); }
  if (!el) { el = document.createElement('div'); el.id = 'cutBox'; el.innerHTML = `<div class="bar t"></div><div class="bar b"></div><div class="ttl">${esc(S.townName || 'Zombie Haven')} · Day 1</div><div class="sub" id="cutSub"></div><button class="skip" id="cutSkip">Skip ▸▸</button>`; document.body.appendChild(el); el.querySelector('#cutSkip').onclick = (e) => { e.stopPropagation(); cutEnd(true); }; }
}
function cutSay(set) {   /* the next line of this set (a bubble over the speaker's head, the name above the words, look A), once the last one has had time to be read; true when the set is done */
  const C = S.cut, L = CUT_LINES[set]; if (C.set !== set) { C.set = set; C.line = 0; C.lineT = 0; }
  if (C.lineT > 0) { C.lineT--; if (C.lineT < 14) C.cur = null; return false; } if (C.line >= L.length) return true;
  const [job, t0, o] = L[C.line++], t = meSub(t0), bm = job === '@bm', q = bm ? C.bm : cutWho(job);
  if (q) { C.cur = { k: 'line', who: bm ? 'Bitten man' : q.name.split(' ')[0], text: t, q: bm ? q : null, shout: !!(o && o.shout) }; C.typed = t.length; C.lineT = Math.round(((o && o.hold) || (2500 + 45 * t.length)) / 16.67) + 60; }
  return false;
}
function cutTick() {
  if (S.cut.scene) return sceneTick();   /* W321: a scene of the player (25b-scenes.js) */
  const C = S.cut; if (C.ph === 'hello') return; C.t++; const crew = S.sv.slice(0, 4);
  const rampTop = { x: Wd.HWY_RAMP_X + 1, y: Wd.HWY_Y + 1.5 }, rampBot = { x: Wd.HWY_RAMP_X + .9, y: Wd.HWY_Y + 5.4 };
  if (C.ph === 'run') {
    let home = 0; const off = crew.every((q) => q.cutWp >= 2);
    const FM = Wd.farmIsOn(); crew.forEach((q, i) => { const p3 = FM ? (C.truckDone ? { x: CUT_BOOTS[i][0], y: CUT_BOOTS[i][1] } : { x: CUT_TRUCK[i][0], y: CUT_TRUCK[i][1] }) : CUT_SPOT[i], wp = [{ x: rampTop.x + (i % 2) * .5 + i * .15, y: rampTop.y - (i % 2) * .7 }, { x: rampBot.x + (i % 2) * .5, y: rampBot.y + i * .2 }, p3];   /* 16 Dec: on the farm, the truck first, then the barn */
      if (FM && q.cutWp >= 3 && !C.truckDone) { q.moving = false; q.mode = 'cutIdle'; return; }   /* by the truck until Marcus has said it */
      if (FM && C.truckDone && q.cutWp >= 3 && !q.cutBarn) { q.cutBarn = 1; q.cutWp = 2; }
      if (q.cutWp >= wp.length) { q.moving = false; q.mode = 'cutIdle'; home++; return; }
      if (C.hold) { if (C.beat === 4 && !C.pick) { const bk = crew.reduce((a, r) => (r.w.x > a.w.x ? r : a), crew[0]); if (q !== bk) { const o = [[-1.3, -.5], [-.9, .8], [-.4, -.9], [-1.6, .3]][i % 4]; q.moving = !stepToward(q, { x: bk.w.x + o[0], y: bk.w.y + o[1] }, .04); q.pv = { ...q.w }; return; } } q.moving = false; return; }   /* at the choice the four close up, so they are seen together */   /* W321: the choice, and the truck: they stop */
      const r = q.cutWp < 2 ? (stepToward(q, wp[q.cutWp], CUT_RS - i * .0004) ? 'arrived' : 'moving') : followPath(q, wp[2], .026 - (i === 3 ? .002 : 0));
      if (r === 'arrived' || (q.cutWp < 2 && dist(q.w, wp[q.cutWp]) < .25)) q.cutWp++; else if (r === 'fail') { q.w = { ...wp[2] }; q.cutWp = 3; } });
    /* the beats: Marcus and Lena on the road, the bitten man falls behind and calls, Amy, "Your call", the choice, the reaction, Ben, the truck */
    const b = C.beat || 0;
    if (b === 0) { if (C.t >= 560 && cutSay('run1')) C.beat = 1; }   /* W321: first a few seconds of the run with no words */
    else if (b === 1) { if (C.t >= 600 && cutSay('bit')) C.beat = 2; }
    else if (b === 2) { if (cutSay('amy')) C.beat = 3; }
    else if (b === 3) { if (cutSay('call')) { C.beat = 4; C.hold = true; C.chT = 0; C.pickFn = cutChoice((k) => { C.pick = k; S.bittenMan = k === 'help' ? 'helped' : 'left'; C.beat = 5; C.hold = k === 'help'; C.pickT = C.t; }); } }
    else if (b === 4) { if (!C.pick && C.pickFn && ++C.chT > 600) C.pickFn('keep'); }   /* ten seconds of game time with no answer: Keep running */
    else if (b === 5) { if (C.pick === 'help' && C.t - C.pickT > 200) C.hold = false; if (cutSay(C.pick === 'help' ? 'helpR' : 'keepR') && (C.pick !== 'help' || !C.hold)) { C.hold = false; C.beat = 6; } }
    else if (b === 6) { if (cutSay('ben')) C.beat = 7; }
    else if (b === 7 && (FM ? crew.every((q) => q.cutWp >= 3) : off) && !C.truckDone) { if (!C.focus) { C.focus = cutWho('Guard'); C.hold = true; } if (cutSay('truck')) { C.beat = 8; C.holdT = C.t; } }
    else if (b === 8 && C.t - C.holdT > 300) { C.hold = false; C.focus = null; C.truckDone = true; C.beat = 9; }
    if (home === crew.length && C.truckDone) { crew.forEach((q) => { delete q.cutBarn; }); C.ph = 'farm'; C.lineT = 30; C.t = 0; C.set = null; }   /* W313: no fight any more (step 3b has none): the walkers fall behind */
  } else if (C.ph === 'farm') { crew.forEach((q) => { q.moving = false; }); if (cutSay('farm')) { C.ph = 'rise'; C.t = 0; } }
  else if (C.ph === 'rise') { crew.forEach((q) => { q.moving = false; }); if (C.t >= 960) { C.ph = 'pit'; C.t = 0; C.set = null; C.lineT = 0; } }   /* the camera rises over the farm while the sun comes up */
  else if (C.ph === 'pit') {
    const PT = cutPit(), spot = (i) => ({ x: PT.x + Math.cos([3.6, 2.2, 5.2, .9][i]) * 1.1, y: PT.y + Math.sin([3.6, 2.2, 5.2, .9][i]) * 1.1 }); let seated = 0;
    crew.forEach((q, i) => { if (C.t > (Wd.farmIsOn() ? 1100 : 300)) { q.mode = 'campfire';   /* on the farm the walk from the barn round to the pen's gateway is longer */ q.moving = false; seated++; return; } const r = Wd.farmIsOn() ? followPath(q, spot(i), .03 + i * .0005) === 'arrived' || dist(q.w, spot(i)) < .2 : stepToward(q, spot(i), .02 + i * .0005); q.mode = 'cutIdle'; if (r) {   /* on the farm they walk round by the pen's gateway */ q.mode = 'campfire'; q.moving = false; seated++; } });
    if (seated === 4 && !C.lit) { C.lit = 1; C.props = { ...C.props, pit: { ...cutPit(), lit: 1 } }; SFX('reward'); C.lineT = 40; }
    if (C.lit && cutSay('pit')) { C.ph = 'done'; C.t = 0; C.lineT = 20; C.set = null; }
  } else if (C.ph === 'build') {
    const b = C.hq, site = b ? [{ x: b.x - .45, y: b.y + .5 }, { x: b.x + b.w + .45, y: b.y + 1 }, { x: b.x + 1, y: b.y - .45 }, { x: b.x + .3, y: b.y + b.h + .45 }] : CUT_SPOT;
    crew.forEach((q, i) => { const r = followPath(q, site[i], CHASE); if (r !== 'moving') q.moving = false; });
    if (C.t % 50 === 0 && b) floats.push({ w: { x: b.x + 1, y: b.y + 1 }, t: '🔨', col: '#f0d9a0', a: 50 });
    if (C.t >= 330) { cutPlaceHq(); C.ph = 'done'; C.t = 0; C.lineT = 50; crew.forEach((q) => { q.mode = 'cutIdle'; q.moving = false; q.path = null; }); }
  } else if (C.ph === 'done') { if ((C.build || cutSay('done')) && C.t > 240) { C.ph = 'out'; C.t = 0; C.cur = null; const bx = document.getElementById('cutBox'); if (bx) bx.classList.add('out'); } }
  else if (C.ph === 'out') { if (C.t >= 70) { if (S.stageOpen) return openingToHello(); return cutEnd(false); } }
  cutClock(); cutBitten(crew); cutWalkers(crew, rampTop); if (document.getElementById('scBub')) sceneShow();
  /* camera: follows the middle of the group, a little ahead of them; zooms back out at the end */
  const choosing = C.ph === 'run' && C.beat === 4 && !C.pick;
  const bm = C.bm && !C.bmGone && (C.beat || 0) <= 5 ? C.bm : null, n = crew.length + (bm ? 1 : 0), foc = C.focus;
  const cx = foc ? foc.w.x : choosing && C.bm ? (crew.reduce((a, q) => a + q.w.x, 0) / crew.length + C.bm.w.x) / 2 : (crew.reduce((a, q) => a + q.w.x, 0) + (bm ? bm.w.x : 0)) / n, cy = foc ? foc.w.y : choosing && C.bm ? (crew.reduce((a, q) => a + q.w.y, 0) / crew.length + C.bm.w.y) / 2 : (crew.reduce((a, q) => a + q.w.y, 0) + (bm ? bm.w.y : 0)) / n, k = foc ? .05 : choosing ? .12 : C.ph === 'run' ? .06 : .03;
  const lx = foc ? 0 : C.ph === 'run' ? .35 : C.ph === 'farm' ? -.8 : 0, ly = foc ? 0 : choosing ? .9 : C.ph === 'run' ? .4 : C.ph === 'farm' ? 0 : .5;   /* the farm: the frame takes in the barn's door and Ben */ C.cx += (cx + lx - C.cx) * k; C.cy += (cy + ly - C.cy - (C.ph === 'rise' ? Math.min(3, C.t / 310) : 0)) * k;
  C.lift += ((choosing ? .5 : C.ph === 'run' ? .22 : 0) - C.lift) * .04;   /* W321: at the choice the frame closes in and the night lifts */
  const zt = choosing ? C.z0 * 2.2 :   /* 16 Dec: closer at the choice, so the four and the bitten man fill the frame and the pines fall outside it */ C.ph === 'out' ? C.z0 : foc ? C.z0 * 2.4 : C.ph === 'rise' ? C.z0 * Math.max(.95, 1.9 - C.t / 940) : C.ph === 'run' ? C.z0 * (bm ? 1.4 : 1.5) : C.z0 * 1.9; cam.z += (zt - cam.z) * (C.ph === 'out' ? .08 : .02); centerOn(C.cx, C.cy);
}
function cutBitten(crew) {   /* the man who runs with them, falls behind, and is left or is helped */
  const C = S.cut, m = C.bm; if (!m || C.bmGone) return; const back = crew.reduce((a, q) => (q.w.x > a.w.x ? q : a), crew[0]), b = C.beat || 0, off = crew.every((q) => q.cutWp >= 2);
  const kill = () => { const i = S.z.indexOf(m); if (i >= 0) S.z.splice(i, 1); C.bmGone = true; };
  if (C.pick === 'keep') { if (!C.down) { C.down = C.t; m.moving = false; } if (C.t - C.down > 170) kill(); return; }
  if (C.pick === 'help' && b >= 7) return kill();   /* he parts from them at the farm road */
  if (b >= 4 && !C.pick) { if (dist(m.w, back.w) > 3.2) { stepToward(m, { x: back.w.x + 3.0, y: back.w.y + .2 }, .09); m.pv = { ...m.w }; } else m.moving = false; return; }   /* he kneels close enough to be seen with the four */   /* waiting for the answer, on his knees on the road */
  const spd = C.pick === 'help' ? CUT_RS * 1.8 : b >= 1 ? CUT_RS * .55 : CUT_RS * 1.02, to = { x: back.w.x + (C.pick === 'help' ? 1.3 : 1.1), y: back.w.y - .2 };
  if (C.pick === 'help' && C.hold) { stepToward(m, { x: back.w.x + 1.0, y: back.w.y + .3 }, spd); return; }
  if (C.pick === 'help' && dist(m.w, to) < .4) { m.moving = true; m.w.x -= CUT_RS * (back.moving ? 1 : 0); m.pv = { ...m.w }; return; }
  stepToward(m, b >= 1 && !C.pick ? { x: m.w.x - 5, y: m.w.y } : to, spd); m.pv = { ...m.w };
}
function cutClock() {   /* W313: 04:40 to sunrise. The light follows C.hr (js/render3d.js); the rooster and the day's music come with the last line */
  const C = S.cut; if (C.hr == null) return;
  if (C.ph !== 'done' && C.ph !== 'out' && C.ph !== 'rise' && C.ph !== 'pit') C.hr = Math.min(CUT_HR_HOLD, C.hr + CUT_HR_RATE);
  else if (C.hr < 6) { C.hr = Math.min(6, C.hr + .0015); if (C.hr >= 6) { SFX('dawn'); if (window.SND) SND.music(false, S.day); S.hour = 6; try { ui(); } catch (e) { /* the clock only */ } } }
  S.hour = Math.floor(C.hr);
}
/* W313: the walkers chase the last of the four along the road, a step slower than them; once the four are off the road they stop at the top
   of the ramp, and from about 05:30 they turn and shamble back east along the road, out of the map. Staged: no zombie AI runs during the
   scene, so they never reach or hurt anyone. */
function cutWalkers(crew, rampTop) {
  const C = S.cut; if (!C.zs) return; let back = crew.reduce((a, q) => (q.w.x > a.w.x ? q : a), crew[0]); if (C.bm && !C.bmGone && C.beat >= 1 && !(C.pick === 'help' && C.beat >= 5) && C.bm.w.x > back.w.x) back = C.bm; const off = crew.every((q) => q.cutWp >= 2);
  if (C.hr >= 5.5 && C.ph !== 'run') C.zBack = true;
  for (const z of C.zs) { if (!S.z.includes(z)) continue; const k = z.cutK || 0; z.mode = 'zchase'; z.target = null;
    if (C.zBack) { stepToward(z, { x: Wd.COLS + 2, y: Wd.HWY_Y + .5 + CUT_ZY[k] }, .016 + k * .001); if (z.w.x > Wd.COLS - .6) { const i = S.z.indexOf(z); if (i >= 0) S.z.splice(i, 1); } }
    else if (!off) { z.target = back; const to = { x: back.w.x + .9 + k * .38, y: back.w.y + CUT_ZY[k] }; if (!C.hold || dist(z.w, to) > 1.2) stepToward(z, to, dist(z.w, to) > .3 ? CUT_RS * 1.35 : CUT_RS * .97 - k * .0003); else z.moving = false; }   /* close behind: on screen with the four */
    else { const to = { x: rampTop.x + .7 + k * .45, y: Wd.HWY_Y + .5 + CUT_ZY[k] * .8 }; stepToward(z, to, .022); if (dist(z.w, to) < .05) z.moving = false; }
  }
}
function cutPlaceHq() {
  const C = S.cut; if (!C || !C.hq) return; if (!world.buildings.includes(C.hq)) world.buildings.push(C.hq); Wd.bump(world);
  (window.ZH_BURSTS ||= []).push({ x: C.hq.x + C.hq.w / 2, y: C.hq.y + C.hq.h / 2, t: performance.now() }); SFX('reward'); banner('⛺ THE CAMP IS UP'); C.hq = null;
}
function cutEnd(skip) {
  if (S.cut && S.cut.scene) return sceneEnd(skip);   /* W321 */
  if (S.stageOpen && S.cut && S.cut.ph !== 'hello') return openingToHello();   /* W321: Skip in the run or the farm: Hello */
  const C = S.cut; if (!C) return; cutPlaceHq(); const crew = S.sv.slice(0, 4);
  crew.forEach((q, i) => { if (skip || !Wd.walkable(world, Math.floor(q.w.x), Math.floor(q.w.y))) q.w = { ...CUT_SPOT[i] }; q.pv = { ...q.w }; q.mode = 'free'; q.moving = false; q.path = null; q.dest = null; q.bark = null; q.cutTag = null; q.cutWp = undefined; q.target = null; q.faceW = null; q.cutSw = undefined; q.stateTicks = 30 + i * 20; });
  for (const z of C.zs || []) { const k = S.z.indexOf(z); if (k >= 0) S.z.splice(k, 1); }   /* W313: the scene's walkers never stay in town */
  S.hour = 6; tick += (1000 - tick % 1000) % 1000; if (window.SND) SND.music(false, S.day);   /* W313: sunrise; the clock reads 06:00 of day 1 and runs on from there */
  S.cut = null; cutUi(false); cam.z = C.z0; centerOn(7.5 + OFF, 10 + OFF); updateZoomLabel();
  spawn(5 + OFF, 3 + OFF, 'walker'); spawn(9 + OFF, 3 + OFF, 'crawler'); spawn(12 + OFF, 4 + OFF, 'walker');
  if (!S.mission) beginMission(); say('Day 1. Build up the camp before night falls.'); saveGame(); ui();
  if (S.sc2) { if (skip) S.sc2.charger = 1; else scAfterHello(); }   /* W321: Ben and the charger, right after Hello */
}
const INTRO_B = ['generator', 'fuelstill', 'ammobench', 'ammofactory', 'pump', 'greenhouse', 'coldstore', 'radio', 'armory', 'workshop', 'barracks', 'hospital', 'quarry', 'lumber', 'pallet'];
function introTick() {   /* every few seconds: what is new on screen? */
  if (tick % 60) return; try { scTick(); scDay1Tick(); } catch (e) { /* a scene never stops the game */ } S.intro = S.intro || {}; if (tick % 240 === 120) { hvStartCheck(); tutTick(); }
  if (S.day <= 1 && S.hour < 9) for (const q of S.sv) S.intro['job:' + q.job] = S.intro['job:' + q.job] || 1;   /* the starting crew needs no introduction */
  for (const z of S.z) if (z.hp > 0 && !z.zoo && z.mode !== 'appear') { if (z.type === 'boss') { if (intro('boss:' + (z.bk || 'mutant'))) return; } else if (intro('z:' + z.type)) return; }
  for (const q of S.sv) if (intro('job:' + q.job)) return;
  for (const b of world.buildings) if (INTRO_B.includes(b.type) && intro('b:' + b.type)) return;
  if (isNight() && intro('f:night')) return;
  if (S.sv.some((q) => q.mode === 'down') && intro('f:down')) return;
  if (S.day === S.nextBoss && S.hour >= 12 && S.hour < 21 && intro('f:boss')) return;
  if (rankConds() && S.day >= 2 && intro('f:rank')) return;
  if ((S.rank || 1) >= 2 && intro('f:ceiling')) return;
  if (S.day >= 2 && Object.keys(EXP_DEFS).some((k) => !expLocked(k)) && intro('f:explore')) return;
  if (gens().length && intro('f:power')) return;
  if (gunners().length && intro('f:ammo')) return;
  if ((S.rank || 1) >= 2 && intro('f:traps')) return;
  if ((S.convoys || 0) > 0 && intro('f:convoy')) return;
  if (world.buildings.some((b) => b.fire) && intro('f:fire')) return;
  if (S.trader && intro('f:trader')) return;
}
function fieldNotesHtml() {
  const seen = Object.keys(S.intro || {}).filter((k) => INTRO[k] || k.startsWith('b:'));
  const rows = seen.map((k) => { const d = INTRO[k] || ['🏗️', DEFS[k.slice(2)] ? DEFS[k.slice(2)].name : k, BDESC[k.slice(2)] || '', '']; return `<details class="card"><summary style="font-size:19px;color:var(--gold)">${d[0]} ${d[1]}</summary><div style="margin-top:4px">${d[2]}${d[3] ? '<br><b>Tip:</b> ' + d[3] : ''}</div></details>`; }).join('');
  return `<div class="card"><b>📓 Field Notes</b> <span class="sm">${seen.length} found</span><br><button class="act" id="gTips">${S.introOff ? 'Turn tips back on' : 'Turn tips off'}</button></div>` + (rows || '<div class="sm">Nothing yet: notes appear as you meet new zombies, people and buildings.</div>');
}
const GUIDE_TXT = [
  ['Moving around', 'Drag to look around, pinch to zoom. ⌖ jumps back to the town. 1× / 2× / 3× changes the game speed.'],
  ['Building', 'Build → pick a building → Build. Tap the ground where its front corner goes, nudge it with the arrows, ↻ turns it so the entrance faces the other way, then tap Build. Buildings cost wood, scrap and (later) stone, and a little scrap upkeep each day.'],
  ['Food and water', 'Everyone eats a daily ration: half food, half water. Rain Barrels and Collectors make water, Garden Plots make food. Watch the Town panel to see how many days you have left.'],
  ['Workers', 'Buildings with a work slot are staffed automatically by the right job (Farmer, Engineer, Medic, Cook…). A green dot means someone is on shift.'],
  ['Walls', 'Build → Defend: Wood Fence, Log Palisade (Lodge), Stone Wall (Fort) or Gate, then tap or drag along the lines between tiles round the town and press Confirm. Walls take no land. Put a stronger wall on a weaker one to upgrade it. Close every gap to SEAL the perimeter. Broken walls turn to rubble; workers repair them. Zombies are bad at doors.'],
  ['Fighting', 'Guards, Police and Scavengers fight; everyone else very sensibly runs inside. A survivor knocked down bleeds out unless someone carries them to a medic in time, or a Medic treats them where they fell.'],
  ['Running the town', 'Beds give people a place to sleep; the Haven\'s level sets how many it can take in, so level up to grow. Hungry or thirsty people work at 70% and hit softer, and after two days with an empty store they start leaving. Newcomers come sooner to a town with spare beds, food and water. Someone down? Tap Send rescue. A boss? Tap Focus the boss (+30% damage). More people, more buildings, fewer zombies inside.'],
  ['Professions', 'Guards hold the line (+20% HP, 20% less damage). Police shoot further and hit raiders harder. Scavengers fetch wood and scrap. Medics patch people up (to 75%). Engineers build fastest. Cooks stretch rations. Farmers grow food and water. Mechanics run the machines. Civilians fill any job and carry twice the load. The wrong job works at 75%. Everyone is good at something.'],
  ['Gear', 'Tap a survivor → Gear to equip weapons, clothes and accessories from the stash. The Armory, crafting, the trader and expeditions bring new gear. Dress for the apocalypse you want.'],
  ['Explore', 'Send a squad from the Explore button; trips run in real time, even with the game closed. Losses are permanent. The world outside is big and rude.'],
  ['Renown and levels', 'Building, goals and victories earn Renown. The Haven grows through 20 levels in four eras (the City from level 16). A level needs enough people and buildings; then press Upgrade and wait (faster while you play). Levels 5→6 and 10→11 also need a Banner: clear a stronghold, beat or ally with a faction, or finish a civic project. Fame, apocalypse edition.'],
  ['The threat follows your level', 'The dead grow with your Haven level: each level brings slightly bigger nights, and new kinds turn up as you climb. Waiting never makes them stronger. Level up when you are ready for it.'],
  ['Power', 'Generators burn fuel (a Mechanic saves a quarter) for 4 power each. Water gets power first, the Ammo Factory last. Food and water never depend on it: a pump without power works by hand. Electricity: the luxury of kings.'],
  ['Ammo', 'They use rounds from the town stock (🔸); crossbows and melee never do. Out of ammo, a gunner clubs with the empty gun. An Ammo Bench with a Mechanic makes about 16 a day, a powered Ammo Factory about 64. Raiders and the Military Checkpoint drop rounds. Guns are hungry.'],
  ['Traps', 'Build → Defend: Spike Strips, Barbed Wire and the Noise Lure go on any open ground, best on the zombies\' paths. They wear out: re-arm with scrap before night. Scouts warn you at noon when a boss is coming. Rude surprises, on purpose.'],
];
/* 3D.365 (owner, 25 Nov, W249 "Ok next"; W270 less reading): the Guide in the phone look, like the iPhone's Tips: Goals and the Event log on top,
   then Field Notes (the tips switch and one row per note found), then How to play (one row per topic, a sign and a title); a row opens its
   page, where the words are (rule 5: how-it-works on its own page). The topics' text is unchanged. */
const GUIDE_IC = ['map', 'build', 'food', 'worker', 'wall', 'fight', 'town', 'people', 'crowbar', 'explore', 'renown', 'zombie', 'power', 'ammo', 'bomb'];
function guidePhone() {
  const I = (n, c) => `<span class="phIc gIc" style="background:${c}">${window.ZHIcons ? ZHIcons.svg(n, 22) : ''}</span>`, ch = `<i class="phChv">${phG('ch', 14)}</i>`;
  const row = (id, ic, c, t, v = '') => `<div class="phR" id="${id}" role="button">${I(ic, c)}<span class="k">${t}</span><span class="v">${v}</span>${ch}</div>`;
  const seen = Object.keys(S.intro || {}).filter((k) => INTRO[k] || k.startsWith('b:'));
  const note = (k) => INTRO[k] || ['🏗️', DEFS[k.slice(2)] ? DEFS[k.slice(2)].name : k, BDESC[k.slice(2)] || '', ''];
  const g = GUIDE[S.guide || 0];
  $('ib').innerHTML = `<div class="phSet phGuide"><div class="phCard">${row('gGoals', 'target', '#e0563b', 'Goals', g && guideActive() ? esc(g.name || '') : '')}${row('gLog2', 'log', '#8a6cd8', 'Event log')}</div>`
    + `<div class="phSec">Field Notes · ${seen.length}</div><div class="phCard"><div class="phR">${I('bell', '#e0a42e')}<span class="k">Tips</span><span class="v"></span><button class="tgl${S.introOff ? '' : ' on'}" id="gTips" role="switch" aria-checked="${!S.introOff}" aria-label="Tips"><i></i></button></div>`
    + (seen.length ? seen.map((k) => `<div class="phR" data-note="${esc(k)}" role="button"><span class="phIc gEm">${note(k)[0]}</span><span class="k">${esc(note(k)[1])}</span><span class="v"></span>${ch}</div>`).join('') : `<div class="phR"><span class="k dim">None yet</span></div>`) + `</div>`
    + `<div class="phSec">How to play</div><div class="phCard">${GUIDE_TXT.map(([t], i) => `<div class="phR" data-topic="${i}" role="button">${I(GUIDE_IC[i] || 'question', ['#3d8fe0', '#e08a2e', '#4caf6d', '#d0a030', '#8d8f96', '#e0563b', '#5aa0c8', '#d0609a', '#7a6cd0', '#3a9a8a', '#d4a72c', '#6e7b4f', '#e0b030', '#b0703a', '#c04848'][i % 15])}<span class="k">${t}</span><span class="v"></span>${ch}</div>`).join('')}</div>`
    + `<div class="phFootN">Version ${VERSION}</div></div>`;
  showPanel('Guide');
  $('gGoals').onclick = () => { showGoals(); panelBack = showGuide; $('pBack').style.display = 'block'; $('pBack').dataset.t = 'Guide'; };
  $('gLog2').onclick = () => { showLog(); panelBack = showGuide; $('pBack').style.display = 'block'; $('pBack').dataset.t = 'Guide'; };
  $('gTips').onclick = () => { S.introOff = !S.introOff; if (S.introOff) hvQuiet(); showGuide(); };
  $('ib').querySelectorAll('[data-topic]').forEach((e) => { e.onclick = () => { const [t, x] = GUIDE_TXT[+e.dataset.topic]; $('ib').innerHTML = `<div class="phSet phGuide"><div class="gHero">${window.ZHIcons ? ZHIcons.svg(GUIDE_IC[+e.dataset.topic] || 'question', 64) : ''}</div><div class="phCard"><div class="phPad">${x}</div></div></div>`; showPanel(t, showGuide); }; });
  $('ib').querySelectorAll('[data-note]').forEach((e) => { e.onclick = () => { const d = note(e.dataset.note); $('ib').innerHTML = `<div class="phSet phGuide"><div class="gHero"><span class="gEmBig">${d[0]}</span></div><div class="phCard"><div class="phPad">${d[2]}${d[3] ? `<div class="phFootN in">${d[3]}</div>` : ''}</div></div></div>`; showPanel(d[1], showGuide); }; });
}
function showGuide() {
  endBuildMode(true); closeP();
  if (phoneOn()) return guidePhone();
  $('ib').innerHTML = `<details class="card"><summary style="font-size:21px;color:var(--gold)">📓 Field Notes</summary><div style="margin-top:6px">${fieldNotesHtml()}</div></details>` + GUIDE_TXT.map(([t, x], i) => `<details class="card"${i === 0 ? ' open' : ''}><summary style="font-size:21px;color:var(--gold)">${t}</summary><div style="margin-top:4px">${x}</div></details>`).join('') + `<button class="act" id="gGoals">🎯 Goals</button><button class="act" id="gLog2">📜 Event log</button><div class="sm" style="margin-top:8px">V${VERSION}</div>`;
  showPanel('Guide'); $('gGoals').onclick = showGoals; $('gLog2').onclick = showLog; { const tb = $('gTips'); if (tb) tb.onclick = () => { S.introOff = !S.introOff; if (S.introOff) hvQuiet(); showGuide(); }; }
}
/* V2.20 tabbed panels */
let UIM = null; const uiIconCache = {};
/* V2.47 stat and need icons (assets/ui/stats.png, tools/art/build_stat_icons.py): 16-px pixel art; until the sheet exists, short text */
const SI_NAMES = ['str', 'agi', 'int', 'end', 'per', 'cha', 'hunger', 'thirst', 'fatigue'], SI_LABEL = { str: 'Strength', agi: 'Agility', int: 'Intelligence', end: 'Endurance', per: 'Perception', cha: 'Charisma', hunger: 'Hunger', thirst: 'Thirst', fatigue: 'Tired' }, SI_TEXT = { str: 'STR', agi: 'AGI', int: 'INT', end: 'END', per: 'PER', cha: 'CHA', hunger: 'Hunger', thirst: 'Thirst', fatigue: 'Tired' }, siCache = {};
function SI(k) {
  if (GLASS && window.ZHIcons) { const n = { str: 'strong', agi: 'speed', int: 'research', end: 'heart', per: 'search', cha: 'chat', hunger: 'fresh', thirst: 'water', fatigue: 'sleep' }[k]; if (n) return `<span class="si zi-si" data-si="${k}" title="${SI_LABEL[k]}">${ZHIcons.svg(n, 22)}</span>`; }
  if (siCache[k] !== undefined) return siCache[k]; const im = IMG.statIcons, i = SI_NAMES.indexOf(k); if (i < 0 || !okImg(im)) return `<span class="siT" data-si="${k}">${SI_TEXT[k] || k}</span>`;
  const c = document.createElement('canvas'), Z = 2; c.width = c.height = 16 * Z; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, i * 16, 0, 16, 16, 0, 0, 16 * Z, 16 * Z);
  return (siCache[k] = `<img class="pix si" data-si="${k}" src="${c.toDataURL()}" alt="${SI_LABEL[k]}" title="${SI_LABEL[k]}">`);
}
function wireSI(root) { root.querySelectorAll('[data-si]').forEach((e) => { const t = e.closest('.statC, .need') || e; t.onclick = (ev) => { ev.stopPropagation(); say(SI_LABEL[e.dataset.si] || e.dataset.si); }; }); }   /* 3D.268 (W202, U49): in a survivor's stat grid and need bars the whole box takes the tap */
function uiIcon(name) {   /* V2.32: DV2-style menu icons (assets/ui/icons.png), 2x crisp */
  if (GLASS && window.ZHIcons) { const n = { living: 'home', care: 'medic', train: 'train', defend: 'shield', road: 'road', demolish: 'demolish', events: 'bang', trader: 'shop', rating: 'star', supplies: 'box', haven: 'town', defense: 'shield', people: 'people', more: 'menu', gear: 'fight' }[name]; if (n) return `<span class="ti zi-ti">${ZHIcons.svg(n, 24)}</span>`; }   /* 3D.28 Glass: sticker icons, no pixel art */
  if (uiIconCache[name] !== undefined) return uiIconCache[name]; const im = IMG.uiIcons, i = UIM ? UIM.icons.indexOf(name) : -1; if (i < 0 || !okImg(im)) return '';
  const n = UIM.n, Z = 2, c = document.createElement('canvas'); c.width = c.height = n * Z; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, i * n, 0, n, n, 0, 0, n * Z, n * Z);
  return (uiIconCache[name] = `<img class="pix ti" src="${c.toDataURL()}" alt="">`);
}
function tabBar(list, cur) { return `<div class="tabs">${list.map(([k, l, ic]) => `<button data-tab="${k}" class="${k === cur ? 'on' : ''}">${ic ? uiIcon(ic) : ''}${l}</button>`).join('')}</div>`; }
/* V2.35 building status: one place that says what a building is doing and why, used by its panel and the resource panel */
function staffNote(b) {   // explicit staffing wording, from the real rule: only the listed professions can staff it; without one it runs at base output
  const d = DEFS[b.type], jobs = STAFF_JOBS[d.fam] || []; if (!d.slot || b.staff) return '';
  const have = S.sv.filter((q) => jobs.includes(q.job)), free = have.filter((q) => !q.post && q.hp > 0 && !['down', 'hospital', 'away', 'errand'].includes(q.mode));
  if (!have.length) return `No ${jobs.join(' or ')} in town. It runs at base output; change a survivor's profession (People → survivor → Profession) to staff it.`;
  if (!free.length) return `No ${jobs.join(' or ')} free: ${have.map((q) => esc(q.name) + (q.post ? ' works at the ' + DEFS[q.post.type].name : q.mode === 'away' ? ' is on an expedition' : ' is recovering')).join(', ')}.`;
  return `${esc(free[0].name)} (${free[0].job}) will take it shortly.`;
}
function bOutput(b) {   // expected per-day output and inputs (same formulas as the simulation, with the worker's measured share of the day)
  const d = DEFS[b.type], m = expectedMult(b), o = { out: [], use: [] };
  if (d.fam === 'water') o.out.push(['💧', d.out * m, '']); if (d.fam === 'farm') { o.out.push(herbOn(b) ? ['💊', d.out * HERB_RATE * m, ''] : ['🥕', d.out * m, '']); o.use.push(['💧', d.waterUse, '🌱']); }
  if (d.fam === 'pallet') { const v = d.out * m * palletK(b); o.out.push(['🪵', v, '']); o.use.push(['⚙', v * PALLET_RATE, '']); }
  if (d.fam === 'scrap') o.out.push(['⚙', d.out * m * (researched('salvage') ? 1.25 : 1), '']); if (d.fam === 'research') o.out.push(['🔬', (d.out * workShare(b) + 4 * (1 - workShare(b))) * prodMult(b, false), 'research points']);
  const u = upkeepOf(b); if (u > 0) o.use.push(['⚙', u, '🔧']); return o;
}
function bStatus(b) {
  const d = DEFS[b.type];
  if (b.fire) return { c: '#ff9a3a', t: `On fire (${Math.round(b.fire)}%): no output until it is out` };
  if (b.burnt) return { c: 'var(--bad)', t: 'Burnt down: no output until repaired' };
  if (b.unpaid) return { c: 'var(--bad)', t: 'Half output: yesterday\'s upkeep was not paid' };
  if (d.fam === 'pallet' && b.palletWait) return { c: '#c98a1e', t: `Waiting: scrap is under ${palletFloor()} (it keeps that much for repairs)` };
  if (d.fam === 'farm' && b.dry) return { c: '#ffb36b', t: 'Short of water: the plants are not fully irrigated' };
  if (d.slot && !FAM_ICON[d.fam]) return b.staff ? (isWorking(b) ? { c: 'var(--good)', t: `${esc(b.staff.name)} on duty: ${d.fam === 'medical' ? 'faster, better care' : 'better meals'}` } : { c: 'var(--muted)', t: `Open, no one on duty: ${esc(b.staff.name)} is away (${esc(b.staff.why || b.staff.mode)})` }) : { c: '#ffb36b', t: 'Open, but no one is assigned to work here' };
  if (d.slot && !b.staff) return { c: '#ffb36b', t: 'Base output: no worker assigned' };
  if (d.slot && isWorking(b)) return { c: 'var(--good)', t: `Working: ${esc(b.staff.name)} adds +${Math.round((prodMult(b, true) / prodMult(b, false) - 1) * 100)}% right now` };
  if (d.slot) return { c: 'var(--muted)', t: `Base output right now: ${esc(b.staff.name)} is away (${esc(b.staff.why || b.staff.mode)})` };
  return { c: 'var(--good)', t: 'Open' };
}
function nextTier(b) { const d = DEFS[b.type]; return Object.entries(DEFS).filter(([, n]) => n.fam === d.fam && (n.tier || 1) > (d.tier || 1)).sort((a, z) => (a[1].tier || 1) - (z[1].tier || 1))[0] || null; }
let bTab = 'overview', bTabRef = null;
/* 3D.377 (W249, W270): a placed building's Details, Research and Craft tabs in the phone look: grouped rows, one line each, the price on a button
   (lime when it can be paid), what a thing does on a tap, the descriptions and tips behind How it works. Same data-res / data-craft as the old tabs. */
function bTabPhone(b, d, cb) {
  const ch = `<i class="phChv">${phG('ch', 14)}</i>`, grp = (x) => `<div class="phCard">${x}</div>`, sec = (t) => `<div class="phSec">${t}</div>`;
  const row = (k, v) => `<div class="phR"><span class="k">${k}</span><span class="v">${v}</span></div>`;
  const how = (t) => sec('') + grp(`<div class="phR bHow" role="button"><span class="k">How it works</span><span class="v"></span>${ch}</div>`) + `<div class="phHow" style="display:none">${grp(`<div class="phPad">${t}</div>`)}</div>`;
  const pc = (rp, m) => (rp ? `<span class="pc">🔬${rp}</span> ` : '') + (m ? `<span class="pc">⚙${m}</span>` : rp ? '' : '<span class="pc">Free</span>');
  let h = '';
  if (bTab === 'details') {
    const users = S.sv.filter((q) => q.facility === b && ['goFacility', 'useFacility'].includes(q.mode));
    h += sec('This building') + grp(row('Running cost', `⚙ ${f1(upkeepOf(b))} a day`) + row('In use', `${facilityUsers(b)} of ${cap(b)}`) + row('Quality', b.q) + row('Appeal', b.a));
    if (users.length) h += sec('Using it now') + grp(users.map((q) => `<div class="phR tall">${pplFace(q)}<span class="k">${esc(q.name)}</span></div>`).join(''));
    if (cb.names.length) h += sec('Neighbour bonuses') + grp(cb.names.map((n) => `<div class="phR"><span class="k">★ ${n}</span></div>`).join(''));
    h += how(`${BDESC[b.type] || ''}${BDESC[b.type] ? '<br><br>' : ''}Related buildings next to each other give bonuses. Quality and Appeal make survivors who use it happier.`);
  } else if (bTab === 'research') {
    const L = Object.entries(RESEARCH), open = L.filter(([k, r]) => !researched(k) && researched(r.need)), lock = L.filter(([k, r]) => !researched(k) && !researched(r.need)), done = L.filter(([k]) => researched(k));
    h += grp(row('Research points', `🔬 ${Math.floor(S.rp || 0)}`) + row('Each day', `<span class="good">+${f1((isWorking(b) ? d.out : 4) * prodMult(b))}</span>`) + row('Scrap', `⚙ ${Math.floor(S.mat)}`));
    const one = ([k, r]) => { const m = resMat(k), ok = (S.rp || 0) >= r.rp && S.mat >= m, need = { rp: Math.max(0, Math.ceil(r.rp - (S.rp || 0))), mat: Math.max(0, m - Math.floor(S.mat)) };
      return `<div class="phR tall trO" role="button"><span class="tx"><b>${r.name}</b>${ok ? '' : `<small class="bad">Need ${pc(need.rp, need.mat)}</small>`}<small class="dt">${esc(r.desc)}</small></span><button class="act phMini${ok ? ' go' : ' off'}"${ok ? ` data-res="${k}"` : ''}>${pc(r.rp, m)}</button></div>`; };
    if (open.length) h += sec('Ready to research') + grp(open.map(one).join('')); else if (!lock.length) h += grp(row('Everything is researched', '✓'));
    if (lock.length) h += sec('Locked') + grp(lock.map(([, r]) => `<div class="phR tall trO lk" role="button"><span class="tx"><b>${r.name}</b><small>Needs ${RESEARCH[r.need].name}</small><small class="dt">${esc(r.desc)}</small></span></div>`).join(''));
    if (done.length) h += sec(`Done · ${done.length}`) + grp(done.map(([, r]) => `<div class="phR trO" role="button"><span class="tx"><b>${r.name}</b><small class="dt">${esc(r.desc)}</small></span><span class="v good">✓</span></div>`).join(''));
    h += how('The Workshop makes research points each day, more with an Engineer on shift. A project costs research points and scrap (the first one costs no scrap). Tap a project to see what it does.');
  } else if (bTab === 'craft') {
    const ico = (id) => window.ZHItemIcons && ZHItemIcons.has(id) ? ZHItemIcons.svg(id, 34) : (window.ZHItems && ZHItems.icon(id) ? `<img class="pix" src="${ZHItems.icon(id)}" alt="">` : '📦');
    const SETS = { blades: 'Blades', firearms: 'Firearms', bodyArmor: 'Armour', gadgets: 'Gadgets' }, sets = Object.entries(RECIPES).filter(([k]) => researched(k));
    h += grp(row('Scrap', `⚙ ${Math.floor(S.mat)}`) + row('Goes to', 'the stash'));
    h += sets.map(([k, l]) => sec(SETS[k] || RESEARCH[k].name) + grp(l.map((id) => { const c = craftCost(id), ok = S.mat >= c;
      return `<div class="phR tall trO" role="button"><span class="th">${ico(id)}</span><span class="tx"><b>${esc(ITEMS[id].name)}</b>${ok ? '' : `<small class="bad">Need ⚙${c - Math.floor(S.mat)}</small>`}<small class="dt">${itemText(ITEMS[id])}${iQuip(id)}</small></span><button class="act phMini${ok ? ' go' : ' off'}"${ok ? ` data-craft="${id}"` : ''}><span class="pc">⚙${c}</span></button></div>`; }).join(''))).join('');
    if (!sets.length) h += sec('Nothing to craft yet') + grp(`<div class="phR"><span class="k">Research a set first</span><span class="v"></span></div><div class="phR" data-tab="research" role="button"><span class="k">Go to Research</span><span class="v"></span>${ch}</div>`);
    h += how('Research Bladesmithing, Firearms, Body Armor or Gadgets to unlock what can be made here. Crafting costs scrap and the item goes to the stash. Tap an item to see its numbers.');
  }
  return `<div class="phTrade phWs">${h}</div>`;
}
function showBuildingInfo(b, tab) {
  const d = DEFS[b.type], r = facilityRules[b.type]; selected = { kind: 'building', ref: b }; closeP();
  if (tab) bTab = tab; else if (bTabRef !== b) bTab = 'overview'; bTabRef = b;
  const tabs = [['overview', 'Info'], ['details', 'Details']]; if (isT(b, 'workshop')) tabs.push(['research', 'Research'], ['craft', 'Craft']);
  if (!tabs.some(([k]) => k === bTab)) bTab = 'overview';
  const jobs = STAFF_JOBS[d.fam] || [], cb = combos(b);
  const out = d.fam === 'lumber' || d.fam === 'quarry' ? `${d.fam === 'lumber' ? '🪵' : '🪨'} <b>+${(d.out * prodMult(b)).toFixed(1)}</b> ${d.fam === 'lumber' ? 'wood' : 'stone'} / day` : d.fam === 'scrap' ? `⚙ <b>+${(d.out * prodMult(b) * (researched('salvage') ? 1.25 : 1)).toFixed(1)}</b> scrap / day` : d.fam === 'research' ? `🔬 <b>+${((isWorking(b) ? d.out : 4) * prodMult(b)).toFixed(1)}</b> research / day` : d.train ? `📈 Trains <b>${STAT_NAME[d.train]}</b>` : d.fam === 'water' ? `💧 <b>+${(d.out * prodMult(b)).toFixed(1)}</b> water / day` : d.fam === 'farm' ? `🥕 <b>+${(d.out * prodMult(b)).toFixed(1)}</b> food / day <span class="sm">(💧 −${d.waterUse})</span>` : r ? `🛎 ${r.label}` : '';
  const staff = d.slot ? (b.staff ? `👷 ${esc(b.staff.name)} <span class="sm">${b.staff.job} Lv.${b.staff.l} · ${isWorking(b) ? (fitOf(b, b.staff) === 'wrong' ? '−25% (wrong job)' : '+' + Math.round((fitOf(b, b.staff) === 'civ' ? .25 : workBoost(b.staff)) * 100) + '%') : 'off shift'}</span>` : `👷 <span style="color:var(--bad)">No worker</span> <span class="sm">needs ${jobs.join(' / ')}</span>`) : '';
  const ph = phoneOn(); let h = ph ? `<div class="phSeg">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${k === bTab ? 'on' : ''}">${l}</button>`).join('')}</div>` : tabBar(tabs, bTab);   /* 3D.345 */
  if (bTab === 'overview') {
    let status = ''; const st = bStatus(b), io = bOutput(b), sn = staffNote(b);
    if ((!b.burnt)) { const hp = bHp(b); status += `<div class="row" style="gap:8px;align-items:center"><span class="sm">Health</span><div style="flex:1;height:10px;border:2px solid var(--cocoa);border-radius:99px;background:#fff8ec;overflow:hidden"><div style="height:100%;width:${Math.round(hp / b.max * 100)}%;background:${hp / b.max > .5 ? '#7fbf5a' : hp / b.max > .25 ? '#f2b84a' : '#e8584a'}"></div></div><span class="sm">${Math.ceil(hp)}/${b.max}</span></div>`; if (hp < b.max) status += `<button class="act go" id="bFix" ${canPay(fixCost(b)) ? '' : 'disabled'}>Repair now (${costShort(fixCost(b))})</button>`; }
    if (b.burnt) status += `${b.wrecked ? '<div style="color:var(--bad)">Wrecked by zombies</div>' : ''}<button class="act go" id="bRepair" ${canPay(repairCost(b)) ? '' : 'disabled'}>Repair (${costShort(repairCost(b))})</button>`;
    const hpCut = status.length;
    { const at = Wd.approachTile(b), blk = Wd.buildingAt(world, at.x, at.y); if (blk && blk !== b) status += `<div style="color:var(--bad)">🚪 Entrance blocked by the ${esc(DEFS[blk.type].name)}: move one of them</div>`; }   /* V2.34: older towns can still have this */
    if (DEFS[b.type].fam === 'research') status += toolsCard();   /* V3D.26 */
    if (isHousing(b) && !b.burnt) { const rs = (b.res || []).map((id) => S.sv.find((q) => q.id === id)).filter(Boolean), c = cap(b);   /* 3D.30 residents */
      status += `<div class="card"><div class="row"><b class="sp">Residents ${rs.length}/${c}</b>${rs.length < c && unhoused().length ? '<button class="act" id="hFill">Fill beds</button>' : ''}</div><div class="resRow">${rs.map((q) => `<div class="resP" data-rid="${q.id}">${portrait(q)}<span>${esc(q.name)}</span></div>`).join('')}${Array.from({ length: c - rs.length }, () => '<div class="resP empty" data-add="1"><div class="portrait">+</div><span>Empty bed</span></div>').join('')}</div></div>`; }
    if (DEFS[b.type].role === 'hq' && !b.burnt) { const n = unhoused().length, c = campCap(), over = n > c;   /* 3D.30 camp beds */
      status += `<div class="card campBeds${over ? ' over' : ''}"><div class="row"><b class="sp">Sleeping at the ${d.name}</b><b class="cbN">${n}/${c}</b></div><div class="sm">${over ? `${n - c} survivor${n - c > 1 ? 's' : ''} sleep rough (tired and unhappy). Build or upgrade housing and assign residents.` : 'Everyone without housing sleeps here.'}</div>${n ? '<button class="act" id="campHouse">Assign housing</button>' : ''}</div>`; }
    if (d.fam === 'pallet' && !b.burnt) status += `<div class="card"><div class="row" style="gap:8px;align-items:center"><span class="sp"><b>Keep at least ⚙ ${palletFloor()} scrap</b><div class="sm">Below that it stops, so repairs and upkeep come first.</div></span><button class="act" id="pfDn" style="min-width:44px">−</button><button class="act" id="pfUp" style="min-width:44px">+</button></div></div>`;
    if (b.type === 'generator') status += `<div class="card"><b>⚡ ${S.power ? 'Running' : 'Off: no fuel'}</b><div class="sm">${gens().length} generator${gens().length > 1 ? 's' : ''} burn ${(gens().length * 3).toFixed(0)} fuel a day · you have ⛽ ${Math.floor(S.fuel || 0)}${S.power ? ` (about ${Math.floor((S.fuel || 0) / (gens().length * 3))} days)` : ''}.</div></div>`;
    if (b.type === 'radio') status += `<div class="card"><b>📻 ${S.won ? 'The convoy came' : S.finale ? 'Signal on air: hold out!' : radioOk() ? 'Ready to transmit' : 'No power'}</b><div class="sm">${S.won ? '' : S.finale ? `Night ${S.finale.night} of ${FINALE_NIGHTS}.` : `To call the convoy: ★5 (you: ★${S.rank}), ${LEGACY_NEED} legacy goals (${legacyDone()} done) and a running Generator${radioOk() ? ' ✓' : ''}.`}</div>${signalReady() ? '<button class="act go" id="bSignal" style="width:100%">📻 Call for the convoy</button>' : ''}</div>`;
    { const d0 = DEFS[b.type], n = d0.next && DEFS[d0.next];   /* V3D.23 upgrades */
      if (b.upg) { const u = b.upg, m = jobMiss(u); status += `<div class="card"><b>⬆ Upgrading to ${DEFS[u.to].name}</b><div class="sm">${Object.keys(m).length ? 'Waiting for ' + costShort(m) + ': builders bring it from the stockpile, idle survivors gather what is missing.' : 'All materials in: building… ' + Math.round(100 * (1 - u.cons / u.dur)) + '%'}</div><button class="act" id="bUpX">Cancel upgrade</button></div>`; }
      else if (n) { const c = upgradeCheck(b); status += `<div class="card"><b>⬆ ${n.name}</b> <span class="sm">${costShort(bCost(n))}</span><div class="sm">${esc(BDESC[n.key] || '')}</div><button class="act${c.ok ? ' go' : ''}" id="bUp" ${c.ok ? '' : 'disabled'}>${c.ok ? 'Upgrade' + (canPay(bCost(n)) ? '' : ' (start now, gather the rest)') : '🔒 ' + esc(c.why)}</button></div>`; } }
    const worker = d.slot ? (b.staff ? `<div class="row" id="bWorker" style="gap:6px;cursor:pointer"><span>👷</span><span class="sp"><b>${esc(b.staff.name)}</b> <span class="sm">${b.staff.job} Lv.${b.staff.l} · on the job ${Math.round(workShare(b) * 100)}% of the day</span></span><span style="color:var(--gold)">›</span></div>`
      : `<div>👷 <span style="color:var(--bad)">No ${(STAFF_JOBS[d.fam] || []).join(' or ')} assigned</span><div class="sm">${sn}</div></div>`) : '';
    const assignBtn = d.slot ? `<button class="act go" id="bAssign" style="margin-top:6px">👷 ${b.staff ? 'Change worker' : 'Assign a worker'}</button> <button class="act" id="bWp" style="margin-top:6px">All workplaces</button>` : '';
    const fmt = (l, sign) => l.map(([ic, v, what]) => `<div>${ic} <b style="color:${sign > 0 ? 'var(--good)' : '#ffb36b'}">${sign > 0 ? '+' : '−'}${f1(v)}</b> <span class="sm">${what ? what + ' ' : ''}/ day</span></div>`).join('');
    const nt = nextTier(b), pd = (l, sign) => l.map(([ic, v]) => `${ic} ${sign > 0 ? '+' : '−'}${f1(v)}`).join('  ');   /* 3D.134 the same Makes / Uses table as the Build menu: icons, no words */
    /* 3D.345 (owner, 24 Nov, W249: "Looks good. Next."): a placed building's page in the phone look: the picture with what it is doing, the tabs as a segmented control,
       then grouped lists (Condition with Health as a bar and a count, Each day, Worker, Manage); the special cards (residents, camp beds, upgrade, generator, radio) keep their insides. Same ids. */
    if (ph) { const chv = `<span class="phChv">${phG('ch', 14)}</span>`, sec = (t) => `<div class="phSec">${t}</div>`, grp = (x) => `<div class="phCard">${x}</div>`, hp = b.burnt ? 0 : bHp(b), fr = b.max ? hp / b.max : 0;
      h = `<div class="phHero low">${bImg(b.type, 300, 120)}</div><div class="phStat" style="color:${st.c}">● ${st.t}</div>` + h
        + sec('Condition') + grp(`<div class="phR phBar"><b class="w">Health</b><span class="phBarT"><i style="width:${Math.round(fr * 100)}%;background:${fr > .5 ? '#7fd45f' : fr > .25 ? '#f2b84a' : '#ff6b5e'}"></i></span><em>${Math.ceil(hp)} of ${b.max}</em></div>`
          + (b.wrecked ? '<div class="phR"><span class="k" style="color:#ff8b97">Wrecked by zombies</span></div>' : '') + (cb.names.length ? `<div class="phR"><span class="k">Neighbour bonuses</span><span class="v">${cb.names.length}</span></div>` : ''))
        + (b.burnt ? `<button class="act go phWide" id="bRepair" ${canPay(repairCost(b)) ? '' : 'disabled'}>Repair (${costShort(repairCost(b))})</button>` : hp < b.max ? `<button class="act go phWide" id="bFix" ${canPay(fixCost(b)) ? '' : 'disabled'}>Repair now (${costShort(fixCost(b))})</button>` : '')
        + (io.out.length || io.use.length ? sec('Each day') + grp((io.out.length ? `<div class="phR"><span class="k">Makes</span><span class="v good">${pd(io.out, 1)}</span></div>` : '') + (io.use.length ? `<div class="phR"><span class="k">Uses</span><span class="v bad">${pd(io.use, -1)}</span></div>` : '')) : out ? sec('Each day') + grp(`<div class="phR"><span class="k">${out}</span></div>`) : '')
        + (d.slot ? sec('Worker') + grp((b.staff ? `<div class="phR tall" id="bWorker">${pplFace(b.staff)}<span class="tx"><b>${esc(b.staff.name)}</b><small>${b.staff.job} Lv.${b.staff.l} · on the job ${Math.round(workShare(b) * 100)}% of the day</small></span>${chv}</div>`
            : `<div class="phR tall"><span class="tx"><b style="color:#ff8b97">No ${(STAFF_JOBS[d.fam] || []).join(' or ')} assigned</b><small>${sn}</small></span></div>`)
          + `<div class="phR" id="bAssign"><span class="k">${b.staff ? 'Change worker' : 'Assign a worker'}</span><span class="v"></span>${chv}</div><div class="phR" id="bWp"><span class="k">All workplaces</span><span class="v"></span>${chv}</div>`) : '')
        + `<div class="phOld">${status.slice(hpCut)}${['medic', 'clinic', 'hospital'].includes(b.type) ? patientsHtml(b) : ''}</div>`
        + (nt ? `<div class="phFootN">Better in this family: <b>${nt[1].name}</b>${nt[1].out ? ` (${nt[1].out} / day base vs ${d.out || 0})` : ''}${buildLock(nt[0]) ? ' · ' + buildLock(nt[0]).replace(/^Needs/, 'needs') : DEFS[nt[0]].up ? ' · upgrade this building' : ' · available in Build'}</div>` : '');
    } else
    h += `<div class="card row"><div style="width:84px;height:76px;display:flex;align-items:flex-end;justify-content:center">${bImg(b.type, 84, 76)}</div><div class="sp"><div style="color:${st.c}">● ${st.t}</div>${io.out.length || io.use.length ? `<div class="perDay" style="margin:4px 0 0"><div><small>Each day</small></div>${io.out.length ? `<div><span>Makes</span><b class="good">${pd(io.out, 1)}</b></div>` : ''}${io.use.length ? `<div><span>Uses</span><b class="bad">${pd(io.use, -1)}</b></div>` : ''}</div>` : ''}${!io.out.length && out ? `<div>${out}</div>` : ''}${cb.names.length ? `<div class="sm">★ ${cb.names.length} neighbour bonus${cb.names.length > 1 ? 'es' : ''}</div>` : ''}</div></div>`
      + (worker ? `<div class="card">${worker}${assignBtn}</div>` : '') + status + (['medic', 'clinic', 'hospital'].includes(b.type) ? patientsHtml(b) : '')
      + (nt ? `<div class="sm">Better in this family: <b>${nt[1].name}</b>${nt[1].out ? ` (${nt[1].out} / day base vs ${d.out || 0})` : ''}${buildLock(nt[0]) ? ' · ' + buildLock(nt[0]).replace(/^Needs/, 'needs') : DEFS[nt[0]].up ? ' · upgrade this building' : ' · available in Build'}</div>` : '');
    if (RUSH_FAMS.includes(d.fam) && !b.burnt) { const rc = rushCheck(b); h += `<button class="act" id="bRush" ${rc.ok ? '' : 'disabled'}>⚡ Rush · ${Math.round(rushRisk(b) * 100)}% fire risk</button>${rc.ok ? '' : `<div class="sm">${esc(rc.why)}</div>`}`; }
    if (ph && d.fam === 'farm' && !b.burnt) h += `<div class="phSec">Crop</div><div class="phCard"><div class="phR"><span class="k">Growing</span><span class="v">${herbOn(b) ? 'Herbs (medicine)' : 'Food'}</span></div><div class="phR" id="bHerbs"><span class="k">${herbOn(b) ? 'Switch to food' : 'Switch to herbs'}</span><span class="v">${herbOn(b) ? '' : `💊 +${f1(d.out * HERB_RATE * expectedMult(b))} a day`}</span><span class="phChv">${phG('ch', 14)}</span></div></div>`; else
    if (d.fam === 'farm' && !b.burnt) h += `<div class="card row"><span class="sp">${herbOn(b) ? '🌿 Growing herbs: medicine instead of food' : '🥕 Growing food'}</span><button class="act" id="bHerbs">${herbOn(b) ? '🥕 Grow food' : `🌿 Grow herbs (💊 +${f1(d.out * HERB_RATE * expectedMult(b))}/day)`}</button></div>`;   /* 3D.301 herb beds */
    if (ph) h += `<div class="phSec">Manage</div><div class="phCard"><div class="phR" id="bMove"><span class="k">Move</span><span class="v"></span><span class="phChv">${phG('ch', 14)}</span></div></div>`; else
    h += `<div><button class="act" id="bMove">Move</button></div>`;
  } else if (ph) { h += bTabPhone(b, d, cb); /* 3D.377 (W249, W270): Details, Research and Craft in the phone look */
  } else if (bTab === 'details') {
    const users = S.sv.filter((q) => q.facility === b && ['goFacility', 'useFacility'].includes(q.mode)).map((q) => esc(q.name));
    h += `<div class="sm">${BDESC[b.type] || ''}</div><div class="kv card"><div><span>Running cost</span><span>⚙ ${upkeepOf(b).toFixed(1)} / day</span></div><div><span>Capacity</span><span>${facilityUsers(b)}/${cap(b)}</span></div><div><span>Quality</span><span>${b.q}</span></div><div><span>Appeal</span><span>${b.a}</span></div></div>`
      + (users.length ? `<div class="sm">Using it now: ${users.join(', ')}</div>` : '')
      + (cb.names.length ? `<div class="card"><b>Neighbour bonuses</b><br>★ ${cb.names.join('<br>★ ')}</div>` : '<div class="sm">Tip: related buildings next to each other give bonuses.</div>');
  } else if (bTab === 'research') {
    const rs = Object.entries(RESEARCH).map(([k, rr]) => { const done = researched(k), lock = !researched(rr.need), ok = !done && !lock && (S.rp || 0) >= rr.rp && S.mat >= resMat(k);
      return done ? '' : `<div class="card" ${ok ? `data-res="${k}"` : ''} style="${ok ? 'cursor:pointer' : 'opacity:.5'}"><div class="row"><span class="sp">${rr.name}</span><span class="sm">🔬${rr.rp} ${resMat(k) ? '⚙' + resMat(k) : 'first one free'}</span></div><div class="sm">${rr.desc}${lock ? ' · needs ' + RESEARCH[rr.need].name : ''}</div></div>`; }).join('');
    const doneL = Object.entries(RESEARCH).filter(([k]) => researched(k)).map(([, rr]) => rr.name);
    h += `<div>🔬 <b>${Math.floor(S.rp || 0)}</b> research <span class="sm">(+${((isWorking(b) ? d.out : 4) * prodMult(b)).toFixed(1)}/day)</span></div>${rs || '<div class="sm">Everything is researched.</div>'}${doneL.length ? `<div class="sm">✔ ${doneL.join(', ')}</div>` : ''}`;
  } else if (bTab === 'craft') {
    const rc = Object.entries(RECIPES).filter(([k]) => researched(k)).flatMap(([, l]) => l).map((id) => `<div class="card row" data-craft="${id}" style="${S.mat >= craftCost(id) ? 'cursor:pointer' : 'opacity:.5'}">${itemIcon(id)}<div class="sp">${ITEMS[id].name}<div class="sm">${itemText(ITEMS[id])}${iQuip(id)}</div></div><span>⚙${craftCost(id)}</span></div>`).join('');
    h += `<div class="sm">Crafted gear goes to the stash.</div>${rc || '<div class="sm">Research Bladesmithing, Firearms, Body Armor or Gadgets to unlock recipes.</div>'}`;
  }
  $('ib').innerHTML = ph ? `<div class="phBld">${h}</div>` : h; showPanel(d.name);
  $('ib').querySelectorAll('[data-tab]').forEach((x) => { x.onclick = () => showBuildingInfo(b, x.dataset.tab); });
  /* 3D.540 bug B36: after a craft the panel was drawn again and the list jumped to the top, so a quick second tap bought whatever was then
     under the finger (School Backpack, then a Scrap Spear). The list now keeps its place, and a tap within half a second of the redraw is ignored */
  const keep = (fn) => (e) => { e.stopPropagation(); if (Date.now() - (window.__bldRedrawT || 0) < 500) return; const sc = []; for (let el = $('ib'); el; el = el.parentElement) if (el.scrollTop) sc.push([el, el.scrollTop]);
    if (fn()) { showBuildingInfo(b); sc.forEach(([el, t]) => { el.scrollTop = t; }); window.__bldRedrawT = Date.now(); } };
  $('ib').querySelectorAll('[data-res]').forEach((x) => { x.onclick = keep(() => doResearch(x.dataset.res)); });
  $('ib').querySelectorAll('[data-craft]').forEach((x) => { x.onclick = keep(() => craft(x.dataset.craft)); });
  $('ib').querySelectorAll('.phWs .trO').forEach((r) => { r.onclick = () => r.classList.toggle('open'); });
  $('ib').querySelectorAll('.phWs .phMini.off').forEach((x) => { x.onclick = (e) => { e.stopPropagation(); x.closest('.trO').classList.toggle('open'); }; });
  { const w = $('ib').querySelector('.bHow'), hw = $('ib').querySelector('.phWs .phHow'); if (w && hw) w.onclick = () => { const o = hw.style.display === 'none'; hw.style.display = o ? '' : 'none'; if (o) hw.scrollIntoView({ block: 'nearest' }); }; }
  const rb = $('bRush'); if (rb) rb.onclick = () => { if (rush(b)) showBuildingInfo(b); };
  const hb = $('bHerbs'); if (hb) hb.onclick = () => { setHerbs(b, !herbOn(b)); saveGame(); ui(); showBuildingInfo(b); };
  const rp = $('bRepair'); if (rp) rp.onclick = () => { if (repairBurnt(b)) showBuildingInfo(b); };
  { const fx = $('bFix'); if (fx) fx.onclick = () => { const c = fixCost(b); if (!canPay(c)) return; payCost(c); for (const [k, v] of Object.entries(c)) flow(k, 'Repairs', -v); b.hp = b.max; screenToast('🔨 ' + DEFS[b.type].name.toUpperCase() + ' REPAIRED'); ui(); showBuildingInfo(b); }; }
  $('ib').querySelectorAll('[data-u]').forEach((el) => { const q = S.sv[+el.dataset.u]; if (q) el.onclick = () => unitPanel(q); });
  const ba = $('bAssign'); if (ba) ba.onclick = () => showAssign(b); { const dn = $('pfDn'), up = $('pfUp'); if (dn) dn.onclick = () => { S.palletFloor = Math.max(0, palletFloor() - 5); showBuildingInfo(b); }; if (up) up.onclick = () => { S.palletFloor = Math.min(200, palletFloor() + 5); showBuildingInfo(b); }; } { const w = $('bWp'); if (w) w.onclick = () => showJobs(() => showBuildingInfo(b), 'work'); }
  { const hf = $('hFill'); if (hf) hf.onclick = () => { fillBeds(b); saveGame(); showBuildingInfo(b); }; $('ib').querySelectorAll('.resP').forEach((el) => { el.onclick = () => showResidents(b); });
    const ch = $('campHouse'); if (ch) ch.onclick = () => { const h = world.buildings.find((q) => isHousing(q) && !q.burnt && (q.res || []).length < cap(q)); if (h) showResidents(h); else { say('No empty beds: build or upgrade a Tent'); bCat = 'live'; showBuild(); } }; }
  const bw = $('bWorker'); if (bw && b.staff) bw.onclick = () => { const q = b.staff; closeP(); selected = { kind: 'unit', ref: q }; unitPanel(q); };   /* V2.35: tap the worker to open their panel */
  $('ib').querySelectorAll('[data-ctool]').forEach((x) => { x.onclick = () => { craftTool(x.dataset.ctool); showBuildingInfo(b); }; }); { const sg = $('bSignal'); if (sg) sg.onclick = () => { closeP(); startFinale(); }; }
  { const up = $('bUp'); if (up) up.onclick = () => { upgradeBuilding(b); showBuildingInfo(b); }; const ux = $('bUpX'); if (ux) ux.onclick = () => { cancelUpgrade(b); showBuildingInfo(b); }; }
  const mv = $('bMove'); if (mv) mv.onclick = () => moveBuilding(b); const dm = $('bDem'); if (dm) dm.onclick = () => demolish(b);
}

