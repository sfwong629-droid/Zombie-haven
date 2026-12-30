/* ---------------- panels (V2.27: DV2-style, big text, less clutter) ---------------- */
let panelBack = null;
function showPanel(title, back) {
  $('infoPanel').classList.remove('phPerson', 'scr', 'flLong'); $('ib').onscroll = null; $('pBack').dataset.t = 'Back'; $('say').style.opacity = 0; if (title) $('it').textContent = title; panelBack = back || null; $('pBack').style.display = panelBack ? 'block' : 'none';
  $('infoPanel').classList.add('show'); $('ib').scrollTop = 0; tabTop(); titleFit(); delete $('ib').dataset.bd;
  if (typeof hvRing === 'function' && S.hvShow) setTimeout(hvRing, 0);   /* 3D.618 (fresh-player check): a sheet that opens moves or clears the ring (it stayed where the dock icon was, over "Title screen") */
}
/* overnight 20 Dec: in the phone look the large title was cut with "…" when long for the phone ("Upgrade T…", "Obstacle Co…": 23 titles on a
   320-wide phone, 11 on 360, 2 on 390). A long title is drawn smaller to fit; one that would need under 19 px goes on two lines, as small as it
   takes for its longest word to fit between the ‹ and the ✕ ("Greenwater Commune" with ‹ on a 320-wide phone). Check: tools/qa/title_fit_check.js */
function titleFit() {
  const it = $('it'), P = $('infoPanel'); if (!it || !P) return; it.style.fontSize = ''; P.classList.remove('tTwo'); if (!phoneOn() || P.classList.contains('flLong')) return;
  const rg = document.createRange(); rg.selectNodeContents(it); const fits = () => { const bx = it.getBoundingClientRect(), r = rg.getBoundingClientRect(); return it.scrollWidth <= it.clientWidth && it.scrollHeight <= it.clientHeight + 2 && r.left >= bx.left - .5 && r.right <= bx.right + .5; };
  if (!it.clientWidth || fits()) return;
  const px = parseFloat(getComputedStyle(it).fontSize) || 28; let f = Math.floor(px * it.clientWidth / Math.max(1, it.scrollWidth) * 2) / 2;
  for (; f >= 19; f -= .5) { it.style.fontSize = f + 'px'; if (fits()) return; }
  P.classList.add('tTwo'); for (f = 22; f >= 13; f--) { it.style.fontSize = f + 'px'; if (fits()) return; }
}
/* 3D.222 (owner, 19 Nov; W118): a tab row at the top of a menu sits outside the scrolling list, on the menu's own glass, so nothing
   scrolls under it and it needs no dark backing of its own. It stays in #ib (every [data-tab] wiring still finds it); the menu gets
   the class tabTop, the row is placed under the title and the list starts below it (glass.css). */
function tabTop() {
  const P = $('infoPanel'), ib = $('ib'); if (!P || !ib) return;
  if (!tabTop.mo && window.MutationObserver) { tabTop.mo = new MutationObserver(() => tabTop()); tabTop.mo.observe(ib, { childList: true }); window.addEventListener('resize', () => tabTop()); ib.addEventListener('scroll', tabStuck, { passive: true }); }
  const t = ib.firstElementChild, on = !!(t && t.classList.contains('tabs')); P.classList.toggle('tabTop', on); tabStuck(); if (!on) return;
  const ph = P.querySelector('.ph'); P.style.setProperty('--tabTop', (ph.offsetTop + ph.offsetHeight) + 'px'); P.style.setProperty('--tabH', t.offsetHeight + 'px');
}
/* a tab row further down (survivor details) sticks to the top while the list scrolls: only then does it get a backing, so the list
   does not show through it; otherwise it sits on the menu's glass like the rest */
function tabStuck() {
  const ib = $('ib'); if (!ib) return; const top = ib.getBoundingClientRect().top;
  for (const r of ib.querySelectorAll('.tabs')) r.classList.toggle('stuck', ib.scrollTop > 0 && getComputedStyle(r).position === 'sticky' && r.getBoundingClientRect().top <= top + 1);
}
const BDESC = {   /* 3D.134 owner: funny first, facts second, and short. The first sentence is also the toast when it is built. Numbers live in the Makes / Uses table. */
  townhall: 'Meetings, but with a roof. +3 renown a day and one more Specialist and Hybrid slot.', market: 'Capitalism survived the apocalypse. A trader comes every day.', watertower: 'A very tall drink. Pumps 30 water a day with power, a quarter without.',
  catapult: 'Physics is on our side. When the dead come, pull back and let go. Barrels knock them down; your fighters do the rest. Refilled every morning, two scrap a barrel.',
  garage: 'Smells of oil and bad decisions. Holds one vehicle and fixes up the wrecks your squads find.',
  hq: 'Home, sort of. Upgrade it to unlock better buildings.', hq2: 'Now with actual walls. Unlocks Timber buildings.', hq3: 'Good luck knocking on this door. Unlocks the Stone tier.',
  tent: 'Two beds and one zipper that sticks. Upgrade to a Cabin, then a Stone House.', cabin: 'Three beds and a door that shuts. Luxury.', stonehouse: 'Four beds, zero drafts. People wake up nearly cheerful.',
  house: 'One long-time resident, one front door, no roommates.', inn: 'Four beds and a guest book nobody signs.',
  bonfire: 'Light, warmth and ghost stories. Lights the camp about 4 tiles around at night.',
  barrel: 'It rains, you drink. Upgrade to a Rain Collector, then a Stone Well.', water: 'A bigger bucket with ambitions. A Farmer makes it collect more.', well: 'A hole, but the useful kind. The most water.',
  farm: 'Vegetables that never asked to be here. A Farmer grows more.', field: 'Nearly twice the food, and twice the weeding.', irrig: 'Thirsty rows, huge harvest.',
  medic: 'Bandages, tape and optimism. Slower without a Medic on staff.', clinic: 'Real beds and fewer rusty tools. Faster healing.', hospital: 'Almost like the old days. The best care; with power it can operate.',
  canteen: 'Today\'s special: whatever we found. A Cook makes every meal more filling.', mess: 'Seats 4. Seconds are allowed.',
  crates: 'Boxes. Glorious boxes. Holds more food, water, wood and stone.', storage: 'A shed full of things you might need one day.', warehouse: 'So big you could lose a zombie in it. Holds the most.',
  bench: 'Where good ideas and thumbs get hammered. Research and craft gear.', workshop: 'More tools, fewer bruises. Engineers work fastest.',
  armory: 'Pointy things, priced to move. Survivors buy basic gear with spare scrap.',
  scrapyard: 'One person\'s junk is still junk, but useful. A Scavenger gets more out of it.', lumber: 'Trees go in, planks come out. A Scavenger chops faster.', pallet: 'Old crates, pallets and someone\'s dining table: now planks. A Scavenger turns 6 scrap into 4 wood a day; it waits when scrap runs low.', quarry: 'Hitting rocks, professionally. An Engineer digs faster.',
  gym: 'Lift the heavy thing. Put it down. Repeat. Trains Strength.', library: 'Quiet, please. Trains Intelligence; every visit adds research.', lounge: 'A couch that survived everything. Trains Charisma and lifts the mood.',
  range: 'Empty cans never shoot back. Trains Perception.', track: 'Run now, so you can run later. Trains Agility.', sparring: 'Friendly punches only. Trains Endurance.',
  barracks: 'Bunks, boots and snoring. Next to an Armory, gear gets cheaper.',
  generator: 'Loud, smelly, wonderful. Gives 4 power and +20% output to buildings within 5 tiles.',
  radio: 'Mostly static, sometimes hope. With power: newcomers come 30% sooner, and it can send the rescue signal.',
  pump: 'Water, without the bucket. Needs power and a check by a Mechanic once a day.',
  greenhouse: 'Summer in a box. Grows food all year; 40% more with power.',
  coldstore: 'The world\'s last cold drink. With power it stores 40 more food and water.',
  fuelburn: 'Burns bodies in its furnace and turns the fat into fuel. 8 bodies make 1 fuel, twice as fast as wood. A Mechanic turns 2 wood into 1 fuel when there is no fat. Do not drink it.',
  fuelstill: 'Do not drink it. A Mechanic turns 2 wood into 1 fuel. Light a burn pile and it runs on the fat first: 8 bodies make 1 fuel, twice as fast.',
  ammobench: 'Bullets, made with love. A Mechanic loads 16 rounds a day.',
  tradepost: 'Open for business, closed for zombies. Traders come twice as often and pay 20% more.', kennel: 'Good dogs wanted. Keeps two dogs; strays turn up while there is room.', school: 'Homework survived too. Trains Intelligence; children grow up in 3 days, not 5.',
  floodlight: 'Zombies hate paparazzi. With power, zombies within 5 tiles are slowed at night.', turbine: 'Free power, slightly squeaky. +2 power, day and night.', solar: 'Sunshine, finally useful. +3 power in daylight.', pole: 'A stick with a job. Carries the Generator\'s boost 5 tiles further.',
  ammofactory: 'For when one bench is not enough. With power and a daily check it makes 64 rounds a day.',
};
const BCAT = [['live', 'Living', ['tent', 'bonfire', 'barrel', 'farm', 'canteen', 'crates', 'bench', 'scrapyard', 'tradepost', 'kennel', 'garage', 'townhall', 'market', 'watertower', 'lumber', 'pallet', 'quarry', 'generator', 'turbine', 'solar', 'pole', 'fuelburn', 'radio', 'pump', 'greenhouse', 'coldstore']], ['care', 'Care', ['medic']],
  ['train', 'Train', ['gym', 'library', 'school', 'lounge', 'range', 'track', 'sparring']], ['defend', 'Defend', ['road', 'wall:wood', 'wall:spk', 'wall:palisade', 'wall:metal', 'wall:efence', 'wall:gate', 'outpost', 'post', 'trap:decoy', 'trap:log', 'catapult', 'floodlight', 'trap:spikes', 'trap:wire', 'trap:lure', 'trap:trench', 'trap:mine', 'armory', 'ammobench', 'ammofactory', 'barracks']]];
let bCat = 'live';
function bImg(k, bw, bh) {   /* a picture of the 3D building, fitted to a box (empty until the 3D view is ready) */
  const u = window.ZH3D && ZH3D.ready && ZH3D.bthumb && ZH3D.bthumb(k, Math.round(bw * 2), Math.round(bh * 2));
  return u ? `<img src="${u}" style="width:${bw}px;height:${bh}px;object-fit:contain" alt="">` : `<span style="display:inline-block;width:${bw}px;height:${bh}px"></span>`;
}
function buildLock(k) { const d = DEFS[k]; if (d.lvl && (S.lvl || 1) < d.lvl) return `Level ${d.lvl}${d.lvl > 15 ? ' (the City)' : ''}`; if (d.one && world.buildings.concat(S.sites || []).some((b) => b.type === k)) return 'One is enough'; if ((d.tier || 1) > hqTier()) return 'Needs ' + hqName(d.tier); if (S.rank < d.rank) return `Level ${lvlOfRank(d.rank)}`; if (!researched(d.res)) return 'Research: ' + (RESEARCH[d.res] ? RESEARCH[d.res].name : d.res); return ''; }
function propPic(k, fb) {   /* 3D.103 Build menu: the real 3D look of walls, gates, roads, posts and traps (falls back to the flat icon) */
  const u = (window.ZH3D) && ZH3D.ready && ZH3D.pthumb && ZH3D.pthumb(k, 208, 156); return u ? `<img src="${u}" style="width:104px;height:78px;object-fit:contain" alt="">` : fb; }
const opLock = () => (Wd.WALL_DEFS.metal.tier > hqTier() ? hqName(Wd.WALL_DEFS.metal.tier) : '');   /* an Outpost comes with the Stone Wall */
const toolTap = (k) => { if (k === 'outpost' && opLock()) { say(`${OP_DEF.name} needs the ${opLock()}.`); return; } startTool({ kind: k }); };
function wallIcon(t) { if (GLASS && window.ZHIcons) return ZHIcons.svg(t === 'gate' ? 'door' : t === 'metal' ? 'wall' : 'wood', 64); return t === 'gate' ? '🚪' : t === 'metal' ? '🧱' : '🪵'; }
/* 3D.341 (owner, 23 Nov, W249: the five menu targets, then "Yes for the same pattern"): Build in the phone look. A search field, a row of chips (For your mission, then six
   categories), a grid of big pictures with the name and the cost (locked ones last, with what they need), and a Manage list (the base, Demolish, Re-arm).
   The Glass look keeps the tabbed grid. */
const BFOLD = [['shelter', 'Shelter', ['hq', 'tent', 'bonfire', 'medic', 'crates', 'townhall']], ['food', 'Food & water', ['barrel', 'farm', 'canteen', 'watertower', 'pump', 'greenhouse', 'coldstore']],
  ['defend', 'Defense', ['wall:wood', 'wall:spk', 'wall:palisade', 'wall:metal', 'wall:efence', 'wall:gate', 'outpost', 'post', 'trap:decoy', 'trap:log', 'catapult', 'floodlight', 'trap:spikes', 'trap:wire', 'trap:lure', 'trap:trench', 'trap:mine', 'armory', 'ammobench', 'ammofactory', 'barracks']],
  ['work', 'Work', ['bench', 'scrapyard', 'lumber', 'pallet', 'quarry', 'road', 'tradepost', 'market', 'garage']], ['power', 'Power', ['generator', 'turbine', 'solar', 'pole', 'fuelburn', 'radio']],
  ['fun', 'Fun & training', ['lounge', 'kennel', 'gym', 'library', 'school', 'range', 'track', 'sparring']]];
function bItem(k) {   /* one thing the Build menu offers, whatever its kind: name, picture, cost, what locks it, how many the town has, and the attribute its tap is wired by. The picture is only drawn when asked for: a list of 55 to pick six from froze a phone (24 Dec) */
  const pp = (key, fb) => { const u = window.ZH3D && ZH3D.ready && ZH3D.pthumb && ZH3D.pthumb(key, 208, 156); return u ? `<img src="${u}" alt="">` : fb; }, ic = (n) => (window.ZHIcons ? ZHIcons.svg(n, 30) : '');
  if (lesHid(k)) return null;   /* 23 Dec: taught by a lesson that hasn't come yet */
  if (k === 'road') return { k, name: 'Road', get pic() { return pp('road', ic('road')); }, cost: '⚙ ' + Wd.ROAD_COST, lock: '', have: 0, attr: 'data-tool="road"' };
  if (k === 'post') return { k, name: 'Guard Post', get pic() { return pp('post', ic('post')); }, cost: '⚙ ' + POST_COST, lock: '', have: gpList().length, max: postMax(), attr: 'data-tool="post"' };
  if (k === 'outpost') return { k, name: OP_DEF.name, get pic() { return pp('outpost', ic('wall')); }, cost: costShort(bCost(OP_DEF)), lock: opLock(), have: opList().length, max: opMax(), attr: 'data-tool="outpost"' };
  if (k.startsWith('trap:')) { const t = k.slice(5), td = TRAP_DEFS[t]; return { k, name: td.name, get pic() { return pp(k, td.icon); }, cost: costShort(bCost(td)), lock: trapOpen(td) ? '' : 'Level ' + trapLvl(td), have: 0, attr: `data-trap="${t}"` }; }
  if (k.startsWith('wall:')) { const t = k.slice(5), wd = Wd.WALL_DEFS[t]; return { k, name: wd.name, get pic() { return pp(k, ic(t === 'gate' ? 'door' : t === 'metal' ? 'wall' : 'wood')); }, cost: costShort(bCost(wd)), lock: (wd.need || 1) > (S.lvl || 1) ? 'Level ' + wd.need : (wd.tier || 1) > hqTier() ? hqName(wd.tier) : S.rank < wd.rank ? 'Level ' + lvlOfRank(wd.rank) : '', have: 0, attr: `data-wall="${t}"` }; }
  const d = DEFS[k]; if (!d || (d.hidden && !(k === 'hq' && campOpen()))) return null;
  return { k, name: d.name, get pic() { const u = window.ZH3D && ZH3D.ready && ZH3D.bthumb && ZH3D.bthumb(k, 208, 156); return u ? `<img src="${u}" alt="">` : ''; }, cost: costShort(bCost(d)), lock: buildLock(k).replace('Research: ', '').replace(/^Needs /, ''), have: bOf(k).length, attr: `data-b="${k}"`, b: true };
}
function bSuggest() {   /* up to six: the building the current goal names (ringed), then open buildings the town has none of */
  const o = currentObjective(), all = BFOLD.flatMap((f) => f[2]).map(bItem).filter((x) => x && x.b && !x.lock), txt = o ? (o.desc || '') + ' ' + (o.name || '') : '';
  const m = all.filter((x) => txt.includes(x.name)).sort((a, b) => b.name.length - a.name.length)[0], rest = all.filter((x) => x !== m && !x.have);
  return { mission: m || null, list: (m ? [m] : []).concat(rest).slice(0, 6) };
}
let bChip = 'sug';
function showBuildPhone(chip) {   /* layout B (owner, 23 Nov, 21:53: "go with B"): category chips that wrap so all show (owner: "2 is ok"), then a grid of big pictures: every building one tap away */
  endBuildMode(true); closeP(); if (chip) bChip = chip; else hvBuildChip(); const ch = `<i class="phChv">${phG('ch', 14)}</i>`, here = () => showBuildPhone();
  const rows = (ks) => ks.map(bItem).filter(Boolean), sg = bSuggest(), F = BFOLD.find((f) => f[0] === bChip); if (!F && (bChip !== 'sug' || !sg.list.length)) bChip = sg.list.length ? 'sug' : BFOLD[0][0];
  const tile = (x, rec) => `<button class="phTile${x.lock ? ' lock' : ''}${rec ? ' rec' : ''}" ${x.attr}><span class="phApp">${x.pic}${x.have ? `<i>${x.max ? x.have + '/' + x.max : '×' + x.have}</i>` : ''}</span><b>${esc(x.name)}</b><small>${x.lock ? '🔒 ' + esc(x.lock) : x.cost}</small></button>`;
  const grid = (xs, rec) => `<div class="phGrid">${xs.filter((x) => !x.lock).concat(xs.filter((x) => x.lock)).map((x) => tile(x, x === rec)).join('')}</div>`;
  const cur = bChip === 'sug' ? grid(sg.list, sg.mission) : grid(rows((BFOLD.find((f) => f[0] === bChip) || BFOLD[0])[2])), hb = hqB(), hn = hb && DEFS[DEFS[hb.type].next], sp = trapsSpent().length;
  $('ib').innerHTML = `<div class="phBuild"><label class="phSearch"><span class="phMag"></span><input id="bQ" type="search" placeholder="Build something" autocomplete="off"></label><div id="bRes" style="display:none"></div><div id="bMain">`
    + `<div class="phChips" id="bChips">${(sg.list.length ? [['sug', sg.mission ? 'For your mission' : 'For you']] : []).concat(BFOLD.map((f) => [f[0], f[1]])).map(([k, t]) => `<button data-chip="${k}" class="${k === bChip ? 'on' : ''}"><span>${t}</span></button>`).join('')}</div>${cur}`
    + `<div class="phSec">Manage</div><div class="phCard">${hb ? `<div class="phR tall" id="bHQ" role="button"><span class="tx"><b>${esc(DEFS[hb.type].name)}</b><small>${hb.upg ? 'Upgrading to ' + esc(DEFS[hb.upg.to].name) : hn ? `Next: ${esc(hn.name)} · ${costShort(bCost(hn))}` : 'Top tier'}</small></span>${ch}</div>` : ''}`
    + `<div class="phR" id="bDemo" role="button"><span class="k">Demolish</span><span class="v">Anything built</span>${ch}</div>${sp ? `<div class="phR" id="bRearm" role="button"><span class="k">Re-arm ${sp} spent trap${sp > 1 ? 's' : ''}</span><span class="v">${costShort(rearmCost())}</span>${ch}</div>` : ''}</div></div></div>`;
  showPanel('Build');
  const wire = (root) => {
    root.querySelectorAll('[data-b]').forEach((b) => { b.onclick = () => buildDetail(b.dataset.b, here); });
    root.querySelectorAll('[data-wall]').forEach((b) => { b.onclick = () => { const t = b.dataset.wall; if ((Wd.WALL_DEFS[t].need || 1) > (S.lvl || 1)) { say(`${Wd.WALL_DEFS[t].name} needs Haven level ${Wd.WALL_DEFS[t].need}.`); return; } if (S.rank < Wd.WALL_DEFS[t].rank) { say(`${Wd.WALL_DEFS[t].name} needs Haven level ${lvlOfRank(Wd.WALL_DEFS[t].rank)}.`); return; } if ((Wd.WALL_DEFS[t].tier || 1) > hqTier()) { say(`${Wd.WALL_DEFS[t].name} needs the ${hqName(Wd.WALL_DEFS[t].tier)}.`); return; } startTool({ kind: 'wall', wtype: t }); }; });
    root.querySelectorAll('[data-trap]').forEach((b) => { b.onclick = () => { const t = b.dataset.trap; if (!trapOpen(TRAP_DEFS[t])) { say(`${TRAP_DEFS[t].name} needs Haven level ${trapLvl(TRAP_DEFS[t])}.`); return; } startTool({ kind: 'trap', ttype: t }); }; });
    root.querySelectorAll('[data-tool]').forEach((b) => { b.onclick = () => toolTap(b.dataset.tool); });
  };
  wire($('ib')); $('ib').querySelectorAll('[data-chip]').forEach((b) => { b.onclick = () => showBuildPhone(b.dataset.chip); });
  hvRingFollow();   /* 3D.563 the Show me ring moves from the Build button onto the thing to build (owner, 17 Dec) */
  { const h = $('bHQ'); if (h && hb) h.onclick = () => showBuildingInfo(hb); const dm = $('bDemo'); if (dm) dm.onclick = () => startTool({ kind: 'demolish' }); const rb = $('bRearm'); if (rb) rb.onclick = rearmTap; }
  const q = $('bQ'); q.oninput = () => { const v = q.value.trim().toLowerCase(), res = $('bRes'), xs = v ? rows(BFOLD.flatMap((f) => f[2])).filter((x) => x.name.toLowerCase().includes(v)) : [];
    $('bMain').style.display = v ? 'none' : ''; res.style.display = v ? '' : 'none'; res.innerHTML = v ? (xs.length ? grid(xs) : '<p class="sm phFoot">Nothing by that name.</p>') : ''; wire(res); };
}
function showBuild() {
  if (phoneOn()) return showBuildPhone();
  endBuildMode(true); closeP(); const cat = BCAT.find((c) => c[0] === bCat) || BCAT[0];
  const cards = cat[2].map((k) => {
    if (k === 'road') return `<button class="bcard" data-tool="road"><div class="im" style="font-size:46px">${propPic('road', GLASS && window.ZHIcons ? ZHIcons.svg('road', 64) : '🛣️')}</div><div class="nm">Road</div><div class="co">⚙ ${Wd.ROAD_COST}</div></button>`;
    if (k === 'post') return `<button class="bcard" data-tool="post"><div class="im">${propPic('post', GLASS && window.ZHIcons ? ZHIcons.svg('post', 64) : `<img class="pix" src="${postIcon()}" style="width:84px" alt="">`)}</div><div class="nm">Guard Post</div><div class="co">⚙ ${POST_COST} · ${gpList().length}/${postMax()}</div></button>`;
    if (k === 'outpost') { const lk = opLock(); return `<button class="bcard${lk ? ' lock' : ''}" data-tool="outpost"><div class="im" style="font-size:46px">${propPic('outpost', wallIcon('metal'))}</div><div class="nm">${OP_DEF.name}</div><div class="co">${lk ? '🔒 ' + lk : costShort(bCost(OP_DEF)) + ' · ' + opList().length + '/' + opMax()}</div></button>`; }
    if (k.startsWith('trap:')) { const t = k.slice(5), td = TRAP_DEFS[t], lk = !trapOpen(td); return `<button class="bcard${lk ? ' lock' : ''}" data-trap="${t}"><div class="im" style="font-size:46px">${propPic('trap:' + t, td.icon)}</div><div class="nm">${td.name}</div><div class="co">${lk ? '🔒 Level ' + trapLvl(td) : costShort(bCost(td))}</div></button>`; }
    if (k.startsWith('wall:')) { const t = k.slice(5), wd = Wd.WALL_DEFS[t], lk = (wd.need || 1) > (S.lvl || 1) || S.rank < wd.rank || (wd.tier || 1) > hqTier(); return `<button class="bcard${lk ? ' lock' : ''}" data-wall="${t}"><div class="im" style="font-size:46px">${propPic('wall:' + t, wallIcon(t))}</div><div class="nm">${wd.name}</div><div class="co">${lk ? '🔒 ' + ((wd.need || 1) > (S.lvl || 1) ? 'Level ' + wd.need : (wd.tier || 1) > hqTier() ? hqName(wd.tier) : 'Level ' + lvlOfRank(wd.rank)) : costShort(bCost(wd))}</div></button>`; }
    const d = DEFS[k]; if (!d || d.hidden) return ''; const lk = buildLock(k);
    return `<button class="bcard${lk ? ' lock' : ''}" data-b="${k}"><div class="im">${bImg(k, 104, 78)}</div><div class="nm">${d.name}</div><div class="co">${lk ? '🔒 ' + lk.replace('Research: ', '') : costShort(bCost(d))}</div></button>`;
  }).join('');
  const hb = hqB(), hn = hb && DEFS[DEFS[hb.type].next], hqCard = hb ? `<div class="card row" id="bHQ" style="cursor:pointer;gap:8px;margin-bottom:6px"><span class="sp"><b>${hqTier() >= 3 ? '🏰' : hqTier() >= 2 ? '🏡' : '🏕'} ${DEFS[hb.type].name}</b> <span class="sm">base tier ${hqTier()}</span><br><small>${hb.upg ? 'Upgrading to ' + DEFS[hb.upg.to].name : hn ? `Next: ${hn.name} (${costShort(bCost(hn))}) unlocks tier ${hn.tier} buildings` : 'Top tier'}. Higher tiers come from upgrading a building: tap it.</small></span><span style="color:var(--gold)">›</span></div>` : '';   /* V3D.23 */
  $('ib').innerHTML = tabBar(BCAT.map((c) => [c[0], c[1], { live: 'living', care: 'care', train: 'train', defend: 'defend' }[c[0]]]), bCat) + hqCard + `<button class="act" id="bDemo" style="width:100%;margin:2px 0 8px;display:flex;align-items:center;justify-content:center;gap:6px">${uiIcon('demolish')} Demolish: buildings, roads, walls, posts</button>${bCat === 'defend' && trapsSpent().length ? `<button class="act" id="bRearm" style="width:100%;margin:0 0 8px">Re-arm ${trapsSpent().length} spent trap${trapsSpent().length > 1 ? 's' : ''} · ${costShort(rearmCost())}</button>` : ''}<div class="bgrid">${cards}</div>`;   /* V2.41: Demolish lives in the Build menu */
  showPanel('Build');
  $('ib').querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { bCat = b.dataset.tab; showBuild(); }; });
  $('ib').querySelectorAll('[data-b]').forEach((b) => { b.onclick = () => buildDetail(b.dataset.b); }); { const h = $('bHQ'); if (h && hb) h.onclick = () => showBuildingInfo(hb); }
  $('ib').querySelectorAll('[data-wall]').forEach((b) => { b.onclick = () => { const t = b.dataset.wall; if ((Wd.WALL_DEFS[t].need || 1) > (S.lvl || 1)) { say(`${Wd.WALL_DEFS[t].name} needs Haven level ${Wd.WALL_DEFS[t].need}.`); return; } if (S.rank < Wd.WALL_DEFS[t].rank) { say(`${Wd.WALL_DEFS[t].name} needs Haven level ${lvlOfRank(Wd.WALL_DEFS[t].rank)}.`); return; } if ((Wd.WALL_DEFS[t].tier || 1) > hqTier()) { say(`${Wd.WALL_DEFS[t].name} needs the ${hqName(Wd.WALL_DEFS[t].tier)}.`); return; } startTool({ kind: 'wall', wtype: t }); }; });
  $('ib').querySelectorAll('[data-trap]').forEach((b) => { b.onclick = () => { const t = b.dataset.trap; if (!trapOpen(TRAP_DEFS[t])) { say(`${TRAP_DEFS[t].name} needs Haven level ${trapLvl(TRAP_DEFS[t])}.`); return; } startTool({ kind: 'trap', ttype: t }); }; });
  { const rb = $('bRearm'); if (rb) rb.onclick = rearmTap; }
  $('ib').querySelectorAll('[data-tool]').forEach((b) => { b.onclick = () => toolTap(b.dataset.tool); });
  $('bDemo').onclick = () => startTool({ kind: 'demolish' });
}
function buildDetail(k, back) {
  const d = DEFS[k], lk = buildLock(k), have = bOf(k).length, afford = canPay(bCost(d)), size = d.w === 1 && d.h === 1 ? 'Small 1×1' : d.w * d.h === 4 ? 'Large 2×2' : 'Medium 2×1';
  const fx = [];
  /* 3D.133 owner: "+4 food / day · -2" read as one muddle, and nobody knew what upkeep was. One small table: what it makes a day, what it uses a day
     (running cost = the scrap every building needs each midnight; unpaid buildings work at half speed). Icons, not words. */
  const mk = [], us = []; if (d.out && d.fam === 'water') mk.push(`💧 +${d.out}`); if (d.out && d.fam === 'farm') { mk.push(`🥕 +${d.out}`); if (d.waterUse) us.push(`💧 −${d.waterUse}`); }
  if (d.fam === 'scrap') mk.push(`⚙ +${d.out}`); if (d.fam === 'lumber') mk.push(`🪵 +${d.out}`); if (d.fam === 'pallet') mk.push(`🪵 +${d.out}`); if (d.fam === 'quarry') mk.push(`🪨 +${d.out}`); { const u = (UPKEEP[k] ?? .3) + (d.fam === 'pallet' ? d.out * PALLET_RATE : 0); if (u > 0) us.push(`⚙ −${u.toFixed(1)}`); }
  const perDay = `<div class="perDay"><div><small>Each day</small></div>${mk.length ? `<div><span>Makes</span><b class="good">${mk.join('  ')}</b></div>` : ''}${us.length ? `<div><span>Uses</span><b class="bad">${us.join('  ')}</b></div>` : ''}</div>`;
  if (d.cap > 1 && d.role === 'inn') fx.push(`🛏 beds for ${d.cap}`); if (d.tier) fx.push(['', '⛺ Camp tier', '🪵 Timber tier', '🪨 Stone tier'][d.tier]); if (d.fam === 'research') fx.push('🔬 research + crafting'); if (d.train) fx.push(`📈 trains ${STAT_NAME[d.train]}`);
  if (d.role === 'home') fx.push('🛏 +2 people'); if (d.role === 'medical') fx.push(`💊 treats ${d.cap}`); if (d.slot) { const js = STAFF_JOBS[d.fam] || [], fr = freeFor(js).length; fx.push('👷 1 worker: ' + js.join(' / ') + (fr ? ` (${fr} free)` : ' (none free)')); }
  /* 3D.344 (owner, 24 Nov, W249: "looks good. next"): the building's own page in the phone look: the picture in a wide tile, the note, then grouped lists
     (To build, Each day, What it does) and one wide lime Build button; a locked building says what it needs instead. Same id (bdGo). */
  if (phoneOn()) { const row = (kk, v, cls) => `<div class="phR"><span class="k">${kk}</span><span class="v${cls ? ' ' + cls : ''}">${v}</span></div>`, sec = (t) => `<div class="phSec">${t}</div>`, grp = (x) => `<div class="phCard">${x}</div>`;
    $('ib').innerHTML = `<div class="phBP"><div class="phHero">${bImg(k, 300, 160)}</div><p class="phNote">${BDESC[k] || ''}</p>`
      + sec('To build') + grp(row('Cost', costShort(bCost(d))) + row('Size', size) + (have ? row('You have', have) : ''))
      + (mk.length || us.length ? sec('Each day') + grp((mk.length ? row('Makes', mk.join('  '), 'good') : '') + (us.length ? row('Uses', us.join('  '), 'bad') : '')) : '')
      + (fx.length ? sec('What it does') + grp(fx.map((x) => `<div class="phR"><span class="k">${x}</span></div>`).join('')) : '')
      + (lk ? `<div class="phLock">Needs ${esc(lk.replace(/^Needs /, ''))}</div>` : `<button class="act go phWide" id="bdGo">${afford ? 'Build' : 'Place site · still need ' + missText(bCost(d))}</button>`) + '</div>';
  } else
  $('ib').innerHTML = `<div class="bdetail"><div class="big">${bImg(k, 300, 140)}</div>
    <div class="row" style="justify-content:center;gap:14px;font-size:21px"><span><b>${costShort(bCost(d))}</b></span><span>${size}</span></div>
    <p class="desc">${BDESC[k] || ''}</p>${perDay}<div class="desc">${fx.map((x) => `<div>${x}</div>`).join('')}</div>
    ${have ? `<div class="desc sm" style="margin-top:6px">You have ${have}</div>` : ''}
    ${lk ? `<p style="color:var(--bad)">🔒 Needs ${lk}</p>` : `<button class="act go" id="bdGo" style="width:70%;margin-top:10px">${afford ? 'Build' : 'Place site · still need ' + missText(bCost(d))}</button>`}</div>`;
  showPanel(d.name, back || showBuild);
  const g = $('bdGo'); if (g) g.onclick = () => startTool({ kind: 'building', type: k });
  $('ib').dataset.bd = k; if (typeof hvRingFollow === 'function' && S.hvShow) { if (g && S.hvShow[1] === k && g.scrollIntoView) g.scrollIntoView({ block: 'nearest' }); hvRingFollow(); }   /* 3D.618: the ring moves to this page's Build button (it stayed on the Cost row) */
}
const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const meter = (v, cls = '') => `<div class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div>`;
const SLOT_EMOJI = { weapon: '🗡️', armor: '🦺', head: '🧢', acc: '💍' };
function itemIcon(id, slot) { if ((window.ZHItemIcons) && ZHItemIcons.has(id)) return `<div class="icon clayItem">${ZHItemIcons.svg(id, 38)}</div>`; if ((!id) && window.ZHItemIcons) return `<div class="icon clayItem empty">${ZHItemIcons.svg({ weapon: 'bat', armor: 'jacket', head: 'cap', acc: 'dogtags' }[slot] || 'bat', 38)}</div>`; const it = ITEMS[id]; const src = it && window.ZHItems && ZHItems.icon(id); return `<div class="icon">${src ? `<img class="pix" src="${src}" alt="">` : `<span style="font-size:24px">${SLOT_EMOJI[slot || (it && it.slot)] || '❔'}</span>`}</div>`; }
function portrait(s) {   /* V3D.12: in 3D mode a chest-up shot of the survivor's own 3D model (outfit, hat, weapon, armour) */
  const u3 = (window.ZH3D) && ZH3D.portrait && ZH3D.portrait(s); if (u3) return `<div class="portrait p3d"><img src="${u3}" alt=""></div>`;
  return `<div class="portrait"><span style="font-size:30px">🧑</span></div>`; }   /* shown only until the 3D view is ready */
/* V2.36 what a survivor is doing, where, and why it comes first (used by the survivor panel) */
const PRIO = { emergency: ['Emergency', '#ff8a7a'], fight: ['Defending', '#ff8a7a'], shift: ['Shift work', '#7fd35a'], urgent: ['Urgent need', '#ffb36b'], sleep: ['Sleep', '#9fb8ff'], care: ['Recovering', '#9fb8ff'], free: ['Free time', '#e6d3a8'], away: ['Expedition', '#e6d3a8'] };
function unitNow(u) {
  const bn = (b) => (b && DEFS[b.type] ? 'the ' + DEFS[b.type].name : 'somewhere'), m = u.mode; let prio = 'free', dest = null, destB = null;
  if (m === 'down') prio = 'emergency';
  else if (m === 'away') prio = u.hxc || u.hwW ? 'emergency' : 'away';
  else if (m === 'hospital') { prio = 'care'; destB = medSite(); dest = medSite() ? bn(medSite()) : 'a safe spot'; }
  else if (['rescueTo', 'rescueCarry'].includes(m)) { prio = 'emergency'; if (m === 'rescueTo' && u.rescuing) dest = u.rescuing.name; else { destB = medSite(); dest = destB ? bn(destB) : 'a safe spot'; } }
  else if (['goFire', 'fightFire'].includes(m)) { prio = 'emergency'; destB = u.fireAt; dest = bn(u.fireAt); }
  else if (['chase', 'attack', 'recover', 'postCombat'].includes(m)) { prio = 'fight'; if (u.target && u.target.hp > 0) dest = 'a ' + (zombieTypes[u.target.type] || {}).name; }
  else if (['hide', 'hiding'].includes(m)) { prio = 'emergency'; destB = u.hideAt; dest = bn(u.hideAt); }
  else if (['goWork', 'work'].includes(m)) { prio = 'shift'; destB = u.post; dest = bn(u.post); }
  else if (['goFacility', 'useFacility'].includes(m)) { const r = u.facility && facilityRules[u.facility.type]; prio = u.sleeping || (r && r.need === 'fatigue' && isNight()) ? 'sleep' : u.returnToWork ? 'urgent' : 'free'; destB = u.facility; dest = bn(u.facility); }
  else if (m === 'wait' && u.sleeping === 'rough') prio = 'sleep';
  else if (m === 'walk' && u.dest) dest = u.purpose === 'patrol' ? 'the north road' : u.purpose && u.purpose.startsWith('scav') ? 'outside the walls' : 'the road';
  return { prio, dest, destB };
}
function activityText(u) { return u.mode === 'down' ? 'Bleeding out!' : u.mode === 'hospital' ? (u.fever ? 'Bite fever' : 'In care') : u.mode === 'away' ? (u.rideIn || u.hxc || u.hwW ? u.why : 'On expedition') : u.why || u.mode; }
const bar = (f, col) => `<div style="height:7px;background:#1d242b;border-radius:4px;margin:3px 0;position:relative"><i style="position:absolute;left:0;top:0;bottom:0;width:${Math.round(100 * Math.max(0, Math.min(1, f)))}%;background:${col};border-radius:4px"></i></div>`;
function careLine(u) {   /* V2.36: rescue and treatment progress, from the real timers */
  if (u.fever) return `<div class="fvWrap">${feverLine(u)}</div>`;   /* story job 3 */
  if (u.wounded && !['down', 'hospital'].includes(u.mode)) return `<div style="color:var(--warn,#f0b44c)">🩹 Wounded: patched up in the field. Heals no further than ${Math.round(FIELD_CAP * 100)}% until treated at a medical building.</div>`;
  if (u.mode === 'down') { const left = Math.max(0, Math.ceil((u.bleed || 0) / 60)), r = u.rescuer; return `<div style="color:var(--bad)">Bleeding out: ${left} s left</div>${bar((u.bleed || 0) / bleedMax(), '#d84d48')}<div class="sm">${r ? (r.carrying === u ? `${esc(r.name)} is wheeling them to ${medSite() ? 'the ' + DEFS[medSite().type].name : 'safety'}` : `${esc(r.name)} is on the way`) : 'No rescuer: ' + esc(noRescueWhy(u))}</div>`; }
  if (u.mode === 'hospital') { const tot = u.careTotal || careTicks(), f = 1 - (u.stateTicks || 0) / tot, m = u.careAt || medSite(); return `<div>Recovering${m ? ' at the ' + DEFS[m.type].name : ''}: ${Math.round(f * 100)}% · about ${Math.ceil((u.stateTicks || 0) / 1000 * 10) / 10} h left</div>${bar(f, '#7fd35a')}<div class="sm">${m && isWorking(m) ? `${esc(m.staff.name)} is treating patients (faster)` : m && DEFS[m.type].slot ? 'No medic on duty: slower recovery' : ''}</div>`; }
  if (u.mode === 'useFacility' && u.facility && facilityRules[u.facility.type] && facilityRules[u.facility.type].need === 'injury') return `<div class="sm">Being patched up at the ${DEFS[u.facility.type].name}</div>`;
  return '';
}
function patientsHtml(b) {   // medical building: who is in care here and how far along
  const P = S.sv.filter((q) => (q.mode === 'hospital' && (q.careAt === b || (!q.careAt && medSite() === b))) || (q.facility === b && q.mode === 'useFacility')); if (!P.length) return '';
  return `<div class="card"><b>Patients (${P.length})</b>${P.map((q) => { const tot = q.mode === 'hospital' && !q.fever ? (q.careTotal || careTicks()) : 0, f = tot ? 1 - (q.stateTicks || 0) / tot : null;
    return `<div data-u="${S.sv.indexOf(q)}" style="cursor:pointer"><div class="row"><span class="sp">${esc(q.name)} <span class="sm">${q.fever ? 'bite fever' : q.mode === 'hospital' ? 'recovering after a collapse' : 'patching up'}</span></span><span class="sm">${f != null ? Math.round(f * 100) + '%' : ''} ›</span></div>${f != null ? bar(f, '#7fd35a') : ''}</div>`; }).join('')}</div>`;
}
function nowCard(u) {   /* V2.36: the "Now" card: priority, destination, reason, workplace + shift, needs, gear */
  const n = unitNow(u), [pl, pc] = PRIO[n.prio], need = (k, v) => `<span class="need" style="flex:1">${SI(k)}<b style="color:${v >= 75 ? 'var(--bad)' : v >= 50 ? '#ffb36b' : 'var(--good)'}">${Math.round(v)}</b><span class="nbar"><i style="width:${Math.max(0, Math.min(100, v))}%;background:${v >= 75 ? 'var(--bad)' : v >= 50 ? '#ffb36b' : 'var(--good)'}"></i></span></span>`, why = u.why || activityText(u);
  const sh = SHIFT.map(([a, b]) => `${a}–${b}`).join(', '), post = u.post && world.buildings.includes(u.post) ? u.post : null, w = weaponOf(u), ar = itemOf(u, 'armor');
  const jobs = Object.entries(STAFF_JOBS).filter(([, l]) => l.includes(u.job)).map(([f]) => f), canWork = jobs.length > 0;
  return `<div class="card" id="uNow"><div class="row" style="gap:6px"><span style="background:${pc};color:#241a10;border-radius:4px;padding:0 6px;font-size:16px">${pl}</span>${n.dest ? `<span class="sp"${n.destB ? ' id="uDest" style="cursor:pointer"' : ''}>→ ${esc(n.dest)}${n.destB ? ' <span style="color:var(--gold)">›</span>' : ''}</span>` : '<span class="sp"></span>'}</div>`
    + (why && why !== activityText(u) ? `<div class="sm" style="margin:3px 0">${esc(why)}</div>` : '') + careLine(u)
    + `<div class="row" style="gap:8px;margin:4px 0">${need('hunger', u.hunger)}${need('thirst', u.thirst)}${need('fatigue', u.fatigue)}</div>`
    + `<div class="sm" style="color:${(u.sat || 0) < 25 ? 'var(--bad)' : '#ff9fbd'}">${esc(moodLine(u))}</div>`   /* 3D.168 mood and why */
    + `<div class="sm" style="margin-top:3px">${post ? `👷 <b id="uPost" style="cursor:pointer;color:var(--gold)">${DEFS[post.type].name} ›</b> · ${sh}${onShift(u) ? ' · <span style="color:var(--good)">on shift</span>' : ''}` : canWork ? `No workplace yet: ${/^[AEIOU]/.test(u.job) ? 'an' : 'a'} ${u.job} can staff ${jobs.map((f) => ({ water: 'water', farm: 'farms', medical: 'medical', kitchen: 'the canteen', scrap: 'the scrapyard', research: 'the workshop' })[f] || f).join(', ')} buildings` : `${u.job}s have no workplace: they ${isFighter(u) ? 'patrol and defend' : 'train and help out'} in their free time`}</div>`
    + `<div class="sm">⚔ ${esc(w.name)}${ar ? ' · 🛡 ' + esc(ar.name) : ''}</div></div>`;
}
function refreshNow() {   // keep the open survivor's "Now" card live
  const el = $('uNow'); if (!el || !selected || selected.kind !== 'unit') return; const u = selected.ref, h = nowCard(u); if (el.outerHTML === h) return;
  el.outerHTML = h; wireSI($('uNow')); const nd = unitNow(u), dd = $('uDest'), pp = $('uPost'); if (dd && nd.destB) dd.onclick = () => showBuildingInfo(nd.destB); if (pp) pp.onclick = () => showBuildingInfo(u.post);
}
function traitCard(u) { const t = TRAITS[u.trait], vn = voiceName(u); return (`<div class="card traitCard"><b>Age ${ageOf(u)}</b>${vn ? ` · ${vn} voice` : ''}${persLine(u) ? `<div class="sm">${esc(persLine(u))} ${habitIcons(u)}</div>` : ''}</div>`) + (t ? `<div class="card traitCard"><b>${t.icon} ${t.name}</b><div class="sm">✔ ${traitGood(u)}</div><div class="sm">✖ ${t.bad}</div></div>` : ''); }
/* 25 Dec (new-player playtest: "Needs help: Lena, Hurt", and her page had nothing to press): a hurt person's page offers the medkit, as the Take command bar does (cmdMed) */
const unitHurt = (u) => u.hp > 0 && u.hp < u.max * .5 && !['down', 'hospital', 'away'].includes(u.mode);
function unitMed(u) { if (!unitHurt(u) || medkits() < 1) return false; const add = Math.round(u.max * .5); S.meds--; u.hp = Math.min(u.max, u.hp + add); floats.push({ w: { ...u.w }, t: '+' + add, col: '#7be08a', a: 60 }); say(`${u.name} used a medkit.`, true); saveGame(); ui(); return true; }
function unitPanel(u) {   /* 3D.134 owner: the panel was a wall of cards. Now: who they are and what they are doing, then the tabs right under it
     (Status, Gear, Job, About). The class path moved into Job (short) and the full list of everybody's job is under More > Jobs. */
  const keepBack = phoneOn() && selected && selected.kind === 'unit' && selected.ref === u && $('infoPanel').classList.contains('show') && panelBack ? [panelBack, $('pBack').dataset.t] : null;   /* 3D.340: a switch or a gear change redraws the page: the back link stays */
  selected = { kind: 'unit', ref: u }; closeP();
  if (phoneOn()) {   /* 3D.340 (owner, 23 Nov, W249: "how to make it more like iPhone?", then "yes that is a good direction"): a poster header: the person's colour edge to edge,
       the half-body picture standing in it, the name large over it; the back link and the close button float over it (css/phone.css); the parts and lists come from unitExtra */
    const c = PPL_COL[(u.id || 0) % PPL_COL.length], pic = OPTS.pics !== false && window.ZH3D && ZH3D.snap && ZH3D.snap(u, { key: 'kneesup', W: 208, H: 256, half: .54, dy: .67 });
    $('ib').innerHTML = `<div class="phPoster" style="--c:${c}">${pic ? `<img src="${pic}" alt="">` : `<b>${esc((u.name || '?')[0].toUpperCase())}</b>`}<div class="phPn"><h2>${esc(fullName(u))}${u.immune ? ' 🧬' : ''}${u.resident ? ' 🏠' : ''}${u.partner ? ' 💑' : ''}</h2><small>${esc(u.job)} · Level ${u.l}${abilStar(u)}${u.spec && SPECS[u.spec] ? ' · ' + SPECS[u.spec].name : ''}</small>${persLine(u) ? `<div class="phPersL">${esc(persLine(u))} <span>${habitIcons(u)}</span></div>` : ''}</div></div>`
      + (u.mode === 'down' ? `<div class="phDown"><b>Bleeding out: ${Math.ceil((u.bleed ?? 0) / 60)} s left</b><button class="act go" id="bandage">Bandage +60 s (${(S.cloth || 0) >= 1 ? '🧵 1' : '⚙ ' + BANDAGE_COST * 2})</button></div>` : unitHurt(u) ? `<div class="phDown"><b>Hurt: ${Math.round(u.hp)} of ${u.max}</b>${medkits() >= 1 ? `<button class="act go" id="uMed">Medkit +${Math.round(u.max * .5)} (✚ ${medkits()})</button>` : '<span class="sm">No medkit. A Medical Tent heals.</span>'}</div>` : '');
    showPanel(u.name.toUpperCase()); $('it').dataset.n = u.name; $('infoPanel').classList.add('phPerson'); $('ib').onscroll = () => $('infoPanel').classList.toggle('scr', $('ib').scrollTop > 150); if (keepBack) { panelBack = keepBack[0]; $('pBack').style.display = 'block'; $('pBack').dataset.t = keepBack[1]; }
    const bd = $('bandage'); if (bd) bd.onclick = () => { if (useBandage(u)) unitPanel(u); }; { const md = $('uMed'); if (md) md.onclick = () => { if (unitMed(u)) unitPanel(u); }; } unitExtra(u); return;
  }
  $('ib').innerHTML = `<div class="card row">${portrait(u)}<div class="sp"><div style="font-size:24px;line-height:22px">${esc(fullName(u))} ${u.immune ? '🧬' : ''}${u.resident ? '🏠' : ''}${u.partner ? '💑' : ''}</div><div class="sm">${u.job} · Lv.${u.l}${u.spec && SPECS[u.spec] ? ' · ' + SPECS[u.spec].name : ''}</div>
    <div class="row"><span class="sm">HP</span><div class="sp">${meter(u.hp / u.max * 100, 'hp')}</div><span class="sm">${Math.ceil(u.hp)}/${u.max}</span></div></div></div>
    <div style="margin:-2px 0 6px">${esc(activityText(u))}</div>`
    + (u.mode === 'down' ? `<div class="card"><b style="color:var(--bad)">Bleeding out: ${Math.ceil((u.bleed ?? 0) / 60)} s left</b><br><button class="act go" id="bandage">Bandage +60 s (${(S.cloth || 0) >= 1 ? '🧵 1' : '⚙ ' + BANDAGE_COST * 2})</button></div>` : '');
  showPanel(u.name.toUpperCase()); const bd = $('bandage'); if (bd) bd.onclick = () => { if (useBandage(u)) unitPanel(u); }; unitExtra(u);
}
/* 3D.104 CLASS TIERS (Professions and Class Tiers Study, approved): Specialists from Haven level 4 (level 5 in the profession, scrap + cloth,
   limited slots: 2 + 1 per 2 Haven levels) and Hybrids from Haven level 9 (mastery, level 10, in two professions; 1 per 3 Haven levels, at most
   2 of the same combo). A Specialist works 25% better at the job, or fights 20% better; a Hybrid gives the whole town a perk. */
const SPECS = { Guard: { k: 'swat', name: 'SWAT', icon: '🛡', desc: 'Front-line tank: fights 20% better and takes 20% less damage' }, 'Police Officer': { k: 'marksman', name: 'Marksman', icon: '🎯', desc: 'Fights 20% better; a third of shots use no ammo' },
  Scavenger: { k: 'ranger', name: 'Ranger', icon: '🧭', desc: 'Works 25% better; expeditions with a Ranger are safer' }, Medic: { k: 'surgeon', name: 'Surgeon', icon: '🩺', desc: 'Works 25% better; patients heal faster' },
  Engineer: { k: 'architect', name: 'Architect', icon: '📐', desc: 'Works 25% better; builds and upgrades faster' }, Mechanic: { k: 'electrician', name: 'Electrician', icon: '⚡', desc: 'Works 25% better; a Generator they check gives 2 more power' },
  Farmer: { k: 'agronomist', name: 'Agronomist', icon: '🌱', desc: 'Works 25% better at farms, greenhouses and pumps' }, Cook: { k: 'quartermaster', name: 'Quartermaster', icon: '📦', desc: 'Works 25% better; the stores hold 20 more food and water' },
  Civilian: { k: 'leader', name: 'Leader', icon: '📣', desc: 'Everyone is a little happier every day; newcomers come more often' } };
const HYBRIDS = [{ k: 'combatmedic', a: 'Guard', b: 'Medic', name: 'Combat Medic', icon: '⛑', desc: 'Downed friends bleed out half as fast' }, { k: 'fortifier', a: 'Guard', b: 'Engineer', name: 'Fortifier', icon: '🧱', desc: 'Walls and gates take 20% less damage' },
  { k: 'sapper', a: 'Guard', b: 'Mechanic', name: 'Sapper', icon: '💣', desc: 'Traps hit 30% harder; one free explosive a week' }, { k: 'gunsmith', a: 'Police Officer', b: 'Mechanic', name: 'Gunsmith', icon: '🔧', desc: '+16 rounds of ammo a day' },
  { k: 'pathfinder', a: 'Scavenger', b: 'Guard', name: 'Pathfinder', icon: '🥾', desc: 'Every expedition is safer' }, { k: 'tracker', a: 'Police Officer', b: 'Scavenger', name: 'Tracker', icon: '👣', desc: 'Every expedition is safer; more leads come in' },
  { k: 'salvager', a: 'Scavenger', b: 'Mechanic', name: 'Salvager', icon: '♻', desc: '+3 scrap and a chance of fuel every day' }, { k: 'homesteader', a: 'Farmer', b: 'Cook', name: 'Homesteader', icon: '🏡', desc: '+4 food a day' },
  { k: 'herbalist', a: 'Farmer', b: 'Medic', name: 'Herbalist', icon: '🌿', desc: '+1 medicine a day' }, { k: 'caretaker', a: 'Medic', b: 'Cook', name: 'Caretaker', icon: '💗', desc: 'Everyone happier; the wounded heal a little every day' }];
const SPEC_COST = { mat: 12, cloth: 3 }, HYB_COST = { mat: 20, cloth: 4, meds: 2 };
const specSlots = () => (S.lvl || 1) >= 4 ? 2 + Math.floor((S.lvl || 1) / 2) + bOf('townhall').length : 0, hybSlots = () => (S.lvl || 1) >= 9 ? Math.floor((S.lvl || 1) / 3) + bOf('townhall').length : 0;   /* 3D.113 the Town Hall: +1 of each */
const townAll = () => S.sv.concat(trkRide(), S.trip ? S.trip.members : [], S.sh && !S.sh.practice && S.sh.units ? S.sh.units.filter((q) => !q.ally) : []);   /* everyone who lives here, a squad that is out and the truck's crew too */
const specsUsed = () => townAll().filter((q) => q.spec).length, hybsUsed = () => townAll().filter((q) => q.hyb).length;
const hasSpec = (q, k) => !!(q && q.spec && SPECS[q.spec] && SPECS[q.spec].k === k);
const townHyb = (k) => S.sv.some((q) => q.hp > 0 && q.hyb === k);
const clsL = (q, j) => ((q.cls && q.cls[j]) || (q.job === j ? { l: q.l } : { l: 0 })).l || 0;
function specWhy(q) { const sp = SPECS[q.job]; if (!sp) return 'No specialist for this profession'; if (q.spec) return ''; if ((S.lvl || 1) < 4) return 'Needs Haven level 4'; if (clsL(q, q.job) < 5) return `Needs ${q.job} level 5 (now ${clsL(q, q.job)})`; if (specsUsed() >= specSlots()) return `All ${specSlots()} specialist slots are taken`; if (!canPay(SPEC_COST)) return 'Needs ' + missText(SPEC_COST); return ''; }
function promoteSpec(q) { if (specWhy(q)) return false; payCost(SPEC_COST); q.spec = q.job; SFX('rankup'); deed('spec'); renownGain(4, 'Specialist'); banner(`${SPECS[q.job].icon} ${q.name.toUpperCase()} IS NOW A ${SPECS[q.job].name.toUpperCase()}`); saveGame(); return true; }
function hybOptions(q) { return HYBRIDS.filter((h) => [h.a, h.b].includes(q.job) || (clsL(q, h.a) >= 1 && clsL(q, h.b) >= 1)); }
function hybWhy(q, h) { if (q.hyb) return 'Already a hybrid'; if ((S.lvl || 1) < 9) return 'Needs Haven level 9'; if (clsL(q, h.a) < 10 || clsL(q, h.b) < 10) return `Needs level 10 as ${h.a} (${clsL(q, h.a)}) and ${h.b} (${clsL(q, h.b)})`; if (hybsUsed() >= hybSlots()) return `All ${hybSlots()} hybrid slots are taken`; if (townAll().filter((o) => o.hyb === h.k).length >= 2) return 'Two of these already'; if (!canPay(HYB_COST)) return 'Needs ' + missText(HYB_COST); return ''; }
function promoteHyb(q, k) { const h = HYBRIDS.find((x) => x.k === k); if (!h || hybWhy(q, h)) return false; payCost(HYB_COST); q.hyb = k; SFX('rankup'); deed('hyb'); renownGain(8, 'Hybrid'); banner(`${h.icon} ${q.name.toUpperCase()} BECOMES A ${h.name.toUpperCase()}`); saveGame(); return true; }
function classHtml(u) {   /* profession level → Specialist → Hybrid, as three chips; a button only when a promotion is open */
  const sp = SPECS[u.job], c = clsL(u, u.job), sw = specWhy(u), hy = hybOptions(u).filter((h) => !hybWhy(u, h)).slice(0, 3), hb = u.hyb && HYBRIDS.find((h) => h.k === u.hyb);
  const step = (on, t) => `<span style="padding:2px 7px;border-radius:9px;background:${on ? 'var(--gold)' : 'rgba(255,255,255,.12)'};color:${on ? '#1b1206' : 'inherit'}">${t}</span>`;
  return `<div class="card"><div class="row" style="gap:4px;flex-wrap:wrap">${step(true, `${u.job} ${c}`)} › ${step(!!u.spec, sp ? `${sp.icon} ${sp.name}` : '—')} › ${step(!!u.hyb, hb ? hb.icon + ' ' + hb.name : 'Hybrid')}</div>`
    + (sp && !u.spec ? (sw ? `<div class="sm" style="margin-top:4px">🔒 ${esc(sw)}</div>` : `<button class="act go" id="uSpec" style="margin-top:6px">${sp.icon} ${sp.name} · ${costShort(SPEC_COST)}</button>`) : '')
    + hy.map((h) => `<button class="act go" data-hyb="${h.k}" style="margin-top:6px">${h.icon} ${h.name} · ${costShort(HYB_COST)}</button>`).join('')
    + `<button class="act" id="uJobs" style="margin-top:6px">All jobs ›</button></div>`;
}
function hybDaily() {   /* the town perks of Hybrids */
  if (townHyb('gunsmith')) S.ammo = Math.min(ammoCap(), (S.ammo || 0) + 16); if (townHyb('salvager')) { S.mat += 3; if (rnd() < .3) S.fuel = (S.fuel || 0) + 1; }
  if (townHyb('homesteader')) S.food = keepCap(supplyCap(), S.food, 4, 'food', 'the homestead'); if (townHyb('herbalist')) S.meds = Math.min(rareCap(), (S.meds || 0) + 1);
  if (townHyb('caretaker') || S.sv.some((q) => q.hp > 0 && hasSpec(q, 'leader'))) for (const q of S.sv) { q.sat = Math.min(100, (q.sat || 0) + 3); moodAdd(q, 3, 'a good leader'); if (townHyb('caretaker') && q.hp > 0 && q.mode !== 'down') q.hp = Math.min(q.max, q.hp + Math.round(q.max * .05)); }
  if (townHyb('sapper') && S.day % 7 === 0) exAdd('pipebomb', 1);
}
function nextSkillText(s, job) {   // e.g. "next: Tough at Lv.5"
  const c = (s.cls && s.cls[job]) || { l: 1 }; const nx = Object.values(SKILLS).filter((k) => k.from === job && k.at > c.l).sort((a, b) => a.at - b.at)[0];
  return nx ? `Next skill: ${nx.name} at Lv.${nx.at}` : 'All skills learned';
}
const itemText = (it) => !it ? '—' : [it.atk ? `ATK ${it.atk}${it.ranged ? ' (range)' : ''}` : '', it.slot === 'weapon' && it.rate ? (it.rate < .85 ? 'Fast' : it.rate > 1.2 ? 'Slow' : '') : '', it.mag ? (it.fx ? '' : `${it.mag} ${it.mag > 1 ? 'rounds' : 'bolt'} · `) + `${it.reload}s reload` : '', it.def ? `DEF ${it.def}` : '', ...Object.entries(it.st || {}).map(([k, v]) => `${v > 0 ? '+' : ''}${v} ${k.toUpperCase()}`), FX_TEXT[it.fx] || ''].filter(Boolean).join(' · ');
const FX_TEXT = { shield: 'Takes half damage · Draws zombies', sweep: 'Hits up to 4 at once', spray: 'Blasts crowds back · Puts out fires faster', thorns: 'Hurts what bites it', pin: 'Pins zombies for 3 s · No ammo', pierce: 'Hits 3 in a line · No ammo', horn: 'Stuns a crowd · Once a minute', ramp: 'Cuts deeper with every hit in a row', first: 'First hit on each zombie: 3x', reach: 'Long reach · Stabs over fences', flame: 'Sets zombies on fire · Spreads · No ammo', cap: 'Big hits do little', zap: 'Gets back up on their own · Once a day', led: 'Friends close by hit 15% harder', quick: 'Reloads twice as fast', clock: 'Lures zombies away · Once a minute', smoke: 'Badly hurt: hides in smoke · Once a day', marbles: 'Trips a crowd · Once a minute', rush: 'Badly hurt: hits faster, can’t go down · Once a day', lamp: 'Lights dark rooms · At night +2 PER for all close by', tune: 'Evenings: cheers up everyone close by', find: 'Digs up a find once a day · 40% more scrap on trips', warm: 'Tires and gets thirsty half as fast', cook: 'Cooking at a kitchen: meals fill 25% more', medic: 'Treating patients: care 20% faster', fix: 'Repairs walls 50% more per visit', farm: 'Working a garden or field: 25% more food', hivis: 'Builds 25% faster', blunt: 'Brute punches do 30% less', rubble: 'Thrown rubble does half damage', wall: 'At a post: shoves every attacker back', pop: 'The first hit in 30 s does nothing (pop!)', hide: 'Standing still: zombies walk past', rest: 'Sleeps rough at full rest', bite: 'Bites do 20% less', bounce: 'Shoves attackers back', float: 'Downed: bleeds out 50% slower', charge: 'Melee: 1 in 4 hits knocks a zombie off balance', aloha: 'Friendships grow 25% faster', clang: 'Stuns the zombie that hits it (0.5 s)', carry1: 'Carries +1', carry2: 'Carries +2', build: 'Builds 30% faster', fire: 'Puts out fires faster', gas: 'Spit & gas hurt 60% less', night: '+2 PER at night', rain: 'Happy in rain', regen: 'Slowly heals', radio: 'Calls help from twice as far' };   /* 3D.28 */

function statsHtml(u) {
  const rows = ['str', 'agi', 'int', 'end', 'per', 'cha'].map((k) => { const base = (u.st && u.st[k]) || 5, tot = stat(u, k), main = (JOB_STATS[u.job] || []).includes(k);
    return `<div class="statC${main ? ' main' : ''}">${SI(k)}${phoneOn() ? `<em class="stN">${SI_LABEL[k]}</em>` : ''}<b>${tot}</b>${tot !== base ? `<small>${tot > base ? '+' : ''}${tot - base}</small>` : ''}</div>`; }).join('');
  const w = weaponOf(u), dmg = Math.round(4 + w.atk * .55 + (w.ranged ? stat(u, 'per') : stat(u, 'str')) * .6 + (professions[u.job]?.combat || 0) + skillDmg(u));
  return `<div class="statG">${rows}</div><div class="row" style="gap:16px;margin-top:6px"><span>⚔ ${phoneOn() ? 'Total damage ' : ''}<b>${dmg}</b></span><span>🛡 ${phoneOn() ? 'Armor ' : ''}<b>${Math.round(dmgReduce(u) * 100)}%</b></span><span class="sm" style="margin-left:auto">${phoneOn() ? `gold = ${u.job}` : `gold = ${u.job} stats`}</span></div>`;
}
function gearHtml(u, picking) {
  if (picking) {
    const ids = Object.keys(S.inv || {}).filter((id) => ITEMS[id] && ITEMS[id].slot === picking);
    return `<div class="lst">${ids.length ? ids.map((id) => `<div class="card" data-equip="${id}">${itemIcon(id)}<div class="sp">${ITEMS[id].name} <span class="sm">×${S.inv[id]}</span><div class="sm">${itemText(ITEMS[id])}${iQuip(id)}</div></div></div>`).join('') : '<p class="sm">Nothing for this slot in the stash. The Armory sells basics; expeditions and crafting find more.</p>'}</div>`
      + `${itemOf(u, picking) && u.eq[picking] !== 'pipe' ? '<button class="act" data-unequip="1">Take off</button>' : ''}<button class="act" data-gearcancel="1">Back</button>`;
  }
  return '<div class="lst">' + SLOTS.map((sl) => { const it = itemOf(u, sl), id = u.eq && u.eq[sl]; return `<div class="card" data-slot="${sl}">${it ? itemIcon(id, sl) : itemIcon(null, sl)}<div class="sp"><span class="sm">${SLOT_NAME[sl]}</span><div>${it ? it.name : 'Empty'}</div><div class="sm">${it ? itemText(it) : 'Tap to equip'}</div></div><span class="sm">›</span></div>`; }).join('') + '</div>';
}
/* 3D.340: a survivor's page in the phone look. Plain one-colour line signs for the four parts (the game's stickers stay for things: food, water, items);
   every part is grouped lists: a small grey title, rows 44 px high, the label left, the value right in grey, a chevron only when the row opens something. */
const PH_G = { stats: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.600-7 10-7 10z"/>', gear: '<path d="M12 3l7 3v6c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z"/>', skills: '<rect x="3.500" y="7.500" width="17" height="12" rx="2.500"/><path d="M9 7.500V5.500a1.500 1.500 0 0 1 1.500-1.500h3A1.500 1.500 0 0 1 15 5.500v2M3.500 13h17"/>', about: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.700v.1"/>', ch: '<path d="M9 5l7 7-7 7"/>' };
const phG = (k, z = 22) => `<svg viewBox="0 0 24 24" width="${z}" height="${z}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PH_G[k]}</svg>`;
function phUnitBody(u, picking, gearPick, busy) {
  const ch = `<i class="phChv">${phG('ch', 14)}</i>`, sec = (t) => `<div class="phSec">${t}</div>`, grp = (h) => `<div class="phCard phGrp2">${h}</div>`, note = (t) => t ? `<div class="phFootN">${t}</div>` : '';
  const row = (k, v, id) => `<div class="phR"${id ? ` id="${id}" role="button"` : ''}><span class="k">${k}</span><span class="v">${v}</span>${id ? ch : ''}</div>`;
  const tall = (icon, t, sub, attr, right) => `<div class="phR tall" ${attr || ''}>${icon ? `<span class="th">${icon}</span>` : ''}<span class="tx"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right || ''}</div>`;
  if (uTab === 'stats') {   /* bars, never rings (owner: "no ring, use bar"); health stays a count; food, water, rest and mood say it in words */
    const I = (n) => (window.ZHIcons ? ZHIcons.svg(n, 20) : ''), bar = (ic, t, v, col, w) => `<div class="phR phBar"><span class="ic">${I(ic)}</span><b>${t}</b><span class="phBarT"><i style="width:${Math.max(0, Math.min(100, Math.round(v)))}%;background:${col}"></i></span><em>${w}</em></div>`;
    const hu = u.hunger || 0, th = u.thirst || 0, fa = u.fatigue || 0, sa = u.sat || 0, n = unitNow(u), home = homeOf(u), post = u.post && world.buildings.includes(u.post) ? u.post : null, doing = u.why || activityText(u);
    return sec('Needs') + grp(bar('heart', 'Health', u.hp / u.max * 100, '#ff5b6b', Math.ceil(u.hp) + '/' + u.max) + bar('food', 'Food', 100 - hu, '#f0a24a', hu >= 100 ? 'Starving' : hu >= 75 ? 'Very hungry' : hu >= 50 ? 'Getting hungry' : 'Fed') + bar('water', 'Water', 100 - th, '#5db4ff', th >= 100 ? 'Dying of thirst' : th >= 75 ? 'Very thirsty' : th >= 50 ? 'Thirsty' : 'Fine') + bar('bed', 'Rest', 100 - fa, '#7fd6a8', fa >= 75 ? 'Exhausted' : fa >= 50 ? 'Tired' : 'Rested') + bar('happy', 'Mood', sa, '#b79bff', sa < 25 ? 'Unhappy' : sa < 50 ? 'Low' : sa < 75 ? 'Content' : 'Happy'))
      + note(esc(moodLine(u))) + '<div id="phNow">' + careLine(u) + `<div class="flWrap">${flLine(u)}</div>`
      + sec('Today') + grp(row('Now', esc(PRIO[n.prio][0] + (doing ? ' · ' + doing : ''))) + (n.dest ? row('Going to', esc(n.dest), n.destB ? 'uDest' : '') : '') + row('Works at', post ? esc('the ' + DEFS[post.type].name) + (onShift(u) ? ' · on shift' : '') : 'No workplace', post ? 'uPost' : '') + row('Lives in', home ? esc('the ' + DEFS[home.type].name) : 'No home of their own')) + '</div>'
      + sec('Orders') + grp(`<div class="phR gTog"><span class="k on">Gather when free</span><span class="v"></span><button class="tgl${chopOn(u) ? ' on' : ''}" id="uChop" aria-pressed="${chopOn(u)}" aria-label="Gather when free"><i></i></button></div>`)
      + (stayAsk(u) ? '<button class="act go phWide" id="uStay">Let them stay for good</button>' : '');
  }
  if (uTab === 'gear') {
    if (gearPick) {
      const ids = Object.keys(S.inv || {}).filter((id) => ITEMS[id] && ITEMS[id].slot === gearPick);
      return sec(SLOT_NAME[gearPick] + ': in the stash') + (ids.length ? grp(ids.map((id) => tall(itemIcon(id), esc(ITEMS[id].name) + ` <span class="n">×${S.inv[id]}</span>`, itemText(ITEMS[id]) + iQuip(id), `data-equip="${id}" role="button"`)).join('')) : note('Nothing for this slot in the stash. The Armory sells basics; expeditions and crafting find more.'))
        + `${itemOf(u, gearPick) && u.eq[gearPick] !== 'pipe' ? '<button class="act" data-unequip="1">Take off</button>' : ''}<button class="act" data-gearcancel="1">Back</button>`;
    }
    /* 3D.629 (owner, 22 Dec: "the weapon should be above"; "Gear is ok but icon too big"): the weapon first and widest, then what they wear in three tiles */
    const w = itemOf(u, 'weapon'), I = (n) => (window.ZHIcons ? ZHIcons.svg(n, 18) : '');
    const wear = (sl) => { const it = itemOf(u, sl); return `<div class="gT${it ? '' : ' none'}" data-slot="${sl}" role="button"><span class="gI">${itemIcon(it ? u.eq[sl] : null, sl)}</span><b>${it ? esc(it.name) : SLOT_NAME[sl]}</b></div>`; };
    return `<div class="phCard gW" data-slot="weapon" role="button"><span class="gI">${itemIcon(w ? u.eq.weapon : null, 'weapon')}</span><span class="tx"><b>${w ? esc(w.name) : 'No weapon'}</b>${w ? `<small><span>${I('fight')}${w.atk || 0}</span>${usesAmmo(w) ? `<span>${I('ammo')}${Math.floor(S.ammo || 0)}</span>` : ''}</small>` : ''}</span><span class="gS">${w ? 'Swap' : 'Choose'}</span></div>`
      + `<div class="gG">${['armor', 'head', 'acc'].map(wear).join('')}</div>`
      + (u.pet ? sec('Pet') + grp(tall('', esc(u.pet.name), '', '', '<button class="act phMini" data-petoff="1">Leave in town</button>'))
        : (S.pets || []).length ? sec('Pet') + grp((S.pets || []).map((p, i) => tall('', 'Adopt ' + esc(p.name), PETS[p.kind].name + ' · ' + PETS[p.kind].desc, `data-pet="${i}" role="button"`, ch)).join('')) : '');
  }
  if (uTab === 'about') { const t = TRAITS[u.trait], vn = voiceName(u);
    return sec('Stats') + `<div class="phCard phPad">${statsHtml(u)}</div>` + sec('About') + grp(row('Age', ageOf(u)) + (vn ? row('Voice', esc(vn)) : '') + (t && !TRAIT_HOME[u.trait] ? tall('', t.icon + ' ' + t.name, '✔ ' + traitGood(u) + '<br>✖ ' + t.bad) : '')) + persHtml(u, tall, row) + sec('Family and friends') + `<div class="phCard phPad phBonds">${bondsHtml(u)}</div>`; }
  if (picking) return sec('Change job') + grp(CLASS_LIST.map((j) => { const c = u.cls[j]; return tall('', j, (isFighter({ job: j }) ? 'Fights zombies' : 'Hides from zombies') + (clockOn() && likesJob(u, j) ? ' · ❤️ Likes this' : ''), `data-job="${j}" role="button"${j === u.job ? ' style="opacity:.45"' : ''}`, `<span class="v">${j === u.job ? 'Now · ' : ''}Level ${c ? c.l : 1}</span>`); }).join('')) + note('Levels and skills are kept when switching.') + '<button class="act" id="chgCancel">Back</button>';
  const sk = (u.skills || []).map((k) => tall('', SKILLS[k].name, esc(SKILLS[k].desc))).join(''), xp = u.l >= LEVEL_CAP ? 100 : u.mastery / xpNeed(u) * 100, other = CLASS_LIST.filter((j) => u.cls[j] && j !== u.job);
  return sec('Job') + grp(`<div class="phR"${busy ? '' : ' id="chgJob" role="button"'}><span class="k">Job</span><span class="v">${esc(u.job)}${busy ? ' · can\'t change while hurt' : ''}</span>${busy ? '' : ch}</div>`
      + `<div class="phR phBar"><b class="w">Level ${u.l}${u.l >= LEVEL_CAP ? ' (max)' : ''}</b><span class="phBarT"><i style="width:${Math.round(xp)}%;background:#e6d36a"></i></span></div>`) + note(esc(nextSkillText(u, u.job)))
    + (ABIL_TXT[u.job] ? sec('Ability') + grp(tall('', ABIL_TXT[u.job].name + (abilStar(u) || ''), esc(abilRank(u) ? ABIL_TXT[u.job].d(abilRank(u) - 1) : `At job level ${ABIL_LV}`))) : '')
    + sec('Path') + classHtml(u)
    + sec('Skills') + (sk ? grp(sk) : note('No skills yet: reach level 3 in any job.'))
    + (other.length ? sec('Other jobs') + grp(other.map((j) => row(j, 'Level ' + u.cls[j].l)).join('')) : '');
}
let uTab = 'stats';
function unitExtra(u, picking = false, gearPick = null, tab = null) {
  syncClass(u); const box = document.createElement('div'); box.id = 'unitExtra';
  if (tab) uTab = tab; if (picking) uTab = 'skills'; if (gearPick) uTab = 'gear';
  const busy = ['down', 'hospital'].includes(u.mode) || u.hp <= 0, xpNeedU = xpNeed(u);
  let body = '';
  if (uTab === 'bonds') uTab = 'about';
  const ph = phoneOn();
  if (ph) body = phUnitBody(u, picking, gearPick, busy);
  else
  if (uTab === 'stats') body = statsHtml(u) + nowCard(u) + `<div class="card row gTog"><span class="sp"><b>${window.ZHIcons ? ZHIcons.svg('wood', 20) : '🪵'} Gather</b><div class="sm">${chopOn(u) ? 'Chops and gathers when free' : 'Never gathers'}</div></span><button class="tgl${chopOn(u) ? ' on' : ''}" id="uChop" aria-pressed="${chopOn(u)}"><i></i></button></div>` + (stayAsk(u) ? '<button class="act go" id="uStay">Let them stay for good</button>' : '');
  else if (uTab === 'about') body = traitCard(u) + bondsHtml(u);
  else if (uTab === 'gear') {
    body = gearHtml(u, gearPick);
    if (!gearPick) body += `<div class="card"><span class="sm">Pet</span><br>` + (u.pet ? `${esc(u.pet.name)} the ${PETS[u.pet.kind].name} <span class="sm">${PETS[u.pet.kind].desc}</span><br><button class="act" data-petoff="1">Leave in town</button>` : ((S.pets || []).length ? (S.pets || []).map((p, i) => `<button class="act" data-pet="${i}">Adopt ${esc(p.name)} (${PETS[p.kind].name})</button>`).join('') : '<span class="sm">None. The trader sometimes brings dogs and cats.</span>')) + '</div>';
  } else if (!picking) {
    const sk = (u.skills || []).map((k) => `<div class="card"><b>${SKILLS[k].name}</b><div class="sm">${esc(SKILLS[k].desc)}</div></div>`).join('') || '<p class="sm">No skills yet: reach Lv.3 in any job.</p>';
    body = classHtml(u) + `<div style="margin-top:6px">${u.job} Lv.${u.l}${u.l >= LEVEL_CAP ? ' (max)' : ''}</div>${meter(u.l >= LEVEL_CAP ? 100 : u.mastery / xpNeedU * 100, 'xp')}<div class="sm">${nextSkillText(u, u.job)}</div>
      <div style="margin-top:6px">${sk}</div><button class="act" id="chgJob" ${busy ? 'disabled' : ''}>Change job${busy ? ' (not while hurt)' : ''}</button>
      <div class="sm" style="margin-top:6px">Other jobs: ${CLASS_LIST.filter((j) => u.cls[j] && j !== u.job).map((j) => `${j} Lv.${u.cls[j].l}`).join(' · ') || 'none yet'}</div>`;
  } else body = '<div class="sm">Levels and skills are kept when switching.</div><div class="lst">' + CLASS_LIST.map((j) => { const c = u.cls[j]; return `<div class="card" data-job="${j}" style="${j === u.job ? 'opacity:.45' : ''}"><div class="sp">${j} <span class="sm">Lv.${c ? c.l : 1}</span><div class="sm">${isFighter({ job: j }) ? '⚔ fights zombies' : '🏃 hides from zombies'}</div></div></div>`; }).join('') + '</div><button class="act" id="chgCancel">Back</button>';
  box.innerHTML = (ph ? `<div class="phActs">${[['stats', 'Status'], ['gear', 'Gear'], ['skills', 'Job'], ['about', 'About']].map(([k, t]) => `<button data-tab="${k}" class="${k === uTab ? 'on' : ''}">${phG(k)}<span>${t}</span></button>`).join('')}</div>` : tabBar([['stats', 'Status'], ['gear', 'Gear'], ['skills', 'Job'], ['about', 'About']], uTab)) + body;
  const old = $('unitExtra'); if (old) old.remove(); $('ib').appendChild(box); wireSI(box); wireSI($('ib'));
  { const us = $('uSpec'); if (us) us.onclick = () => { if (promoteSpec(u)) unitPanel(u); }; box.querySelectorAll('[data-hyb]').forEach((b) => { b.onclick = () => { if (promoteHyb(u, b.dataset.hyb)) unitPanel(u); }; }); const uj = $('uJobs'); if (uj) uj.onclick = () => showJobs(() => unitPanel(u));
    const st = $('uStay'); if (st) st.onclick = () => { residentYes(u); saveGame(); unitPanel(u); };
    const cb = $('uChop'); if (cb) cb.onclick = () => { u.chop = !chopOn(u); if (!u.chop && (u.purpose === 'gath-out' || u.mode === 'gather')) { u.gatherAt = null; enterFree(u, 10); } saveGame(); unitPanel(u); }; const nd = unitNow(u), dd = $('uDest'), pp = $('uPost'); if (dd && nd.destB) dd.onclick = () => showBuildingInfo(nd.destB); if (pp) pp.onclick = () => showBuildingInfo(u.post); }
  box.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => unitExtra(u, false, null, b.dataset.tab); });
  const cj = $('chgJob'); if (cj && !busy) cj.onclick = () => unitExtra(u, true);
  box.querySelectorAll('[data-slot]').forEach((b) => { b.onclick = () => unitExtra(u, false, b.dataset.slot); });
  box.querySelectorAll('[data-equip]').forEach((b) => { b.onclick = () => { if (pickGear(u, b.dataset.equip)) { saveGame(); unitPanel(u); } }; });
  box.querySelectorAll('[data-unequip]').forEach((b) => { b.onclick = () => { if (unequip(u, gearPick)) { saveGame(); unitPanel(u); } }; });
  box.querySelectorAll('[data-pet]').forEach((b) => { b.onclick = () => { if (givePet(u, +b.dataset.pet)) { saveGame(); unitPanel(u); } }; });
  box.querySelectorAll('[data-petoff]').forEach((b) => { b.onclick = () => { if (takePet(u)) { saveGame(); unitPanel(u); } }; });
  box.querySelectorAll('[data-gearcancel]').forEach((b) => { b.onclick = () => unitExtra(u, false); });
  const cc = $('chgCancel'); if (cc) cc.onclick = () => unitExtra(u, false);
  box.querySelectorAll('[data-job]').forEach((b) => { b.onclick = () => { if (b.dataset.job !== u.job && changeProfession(u, b.dataset.job)) { ui(); saveGame(); unitPanel(u); } }; });
}
/* 3D.134 owner: every list of people can be filtered and sorted (People, the expedition squad, Jobs). One small bar, remembered while you play. */
const PF = { f: 'all', s: 'lvl' };
const PF_F = [['all', 'All'], ['fight', '⚔'], ['work', '👷'], ['hurt', '❤']], PF_S = [['lvl', 'Level'], ['job', 'Job'], ['hp', 'Health'], ['name', 'A–Z']];
function pfBar() { return `<div class="pfBar"><div class="pfSeg">${PF_F.map(([k, l]) => `<button data-pff="${k}" class="${PF.f === k ? 'on' : ''}">${l}</button>`).join('')}</div><button class="pfSort" data-pfs="1">↕ ${PF_S.find(([k]) => k === PF.s)[1]}</button></div>`; }
function pfList(L) {
  const f = PF.f, o = L.filter((q) => f === 'all' || (f === 'fight' ? isFighter(q) : f === 'work' ? !isFighter(q) : q.hp < q.max * .7 || q.wounded));
  const by = { lvl: (a, b) => (b.l || 1) - (a.l || 1) || a.name.localeCompare(b.name), job: (a, b) => a.job.localeCompare(b.job) || (b.l || 1) - (a.l || 1), hp: (a, b) => a.hp / a.max - b.hp / b.max, name: (a, b) => a.name.localeCompare(b.name) }[PF.s];
  return o.sort(by);
}
function pfWire(root, again) { root.querySelectorAll('[data-pff]').forEach((b) => { b.onclick = () => { PF.f = b.dataset.pff; again(); }; }); const sb = root.querySelector('[data-pfs]'); if (sb) sb.onclick = () => { PF.s = PF_S[(PF_S.findIndex(([k]) => k === PF.s) + 1) % PF_S.length][0]; again(); }; }
/* 3D.335 (owner, 23 Nov, W249: "yes those looks right"): People in the phone look is a contact list: a search field, All / Fighters / Workers
   with counts, and the people grouped by what they are doing; each row a round picture (or the first letter, Settings -> Survivor pictures),
   the name, job and what they are doing, a small health bar and a chevron. The Glass look keeps the old list below. */
const PPL_GROUPS = [['help', 'Needs help'], ['fight', 'In a fight'], ['duty', 'On duty'], ['trip', 'Out on a trip'], ['rest', 'Resting']];
function pplGroup(s) { if (s.mode === 'down' || s.mode === 'hospital' || s.fever || s.hp < s.max * .5 || (s.thirst || 0) >= 100 || (s.hunger || 0) >= 100) return 'help';   /* 3D.618: "Dying of thirst" was listed under Resting */ if (s.mode === 'away') return s.hxc || s.hwW ? 'help' : 'trip'; const pr = unitNow(s).prio; return pr === 'emergency' || pr === 'care' ? 'help' : pr === 'fight' ? 'fight' : pr === 'sleep' || pr === 'free' ? 'rest' : pr === 'away' ? 'trip' : 'duty'; }
const PPL_COL = ['#f0a24a', '#ff8fb8', '#b79bff', '#7fd6a8', '#4cc3ff', '#ff7a59', '#e6d36a'];
function pplFace(s, cls) {   /* the person's picture, or their first letter when Survivor pictures is off (owner, 23 Nov: "just have the 'M' for marcus") */
  const c = PPL_COL[(s.id || 0) % PPL_COL.length], u3 = OPTS.pics !== false && window.ZH3D && ZH3D.portrait && ZH3D.portrait(s);
  return `<span class="phFace ${cls || ''}" style="--c:${c}">${u3 ? `<img src="${u3}" alt="">` : `<b>${esc((s.name || '?')[0].toUpperCase())}</b>`}</span>`; }
/* 3D.629 (owner, 22 Dec: "do a little better on the layout and reduce some of these, kind of reading"): a row is the face with a job badge, the name, one
   word and the health bar. Search and the filters come when there are PPL_FIND people or more. Two groups: Needs help, then everyone else. Someone
   down has Rescue and Bandage on the row itself (they were behind a swipe that nobody found: fresh-player check, 20 Dec, no. 8). */
const PPL_FIND = 12, JOB_BADGE = { Civilian: 'person', Guard: 'shield', 'Police Officer': 'target', Medic: 'medic', Scavenger: 'stash', Engineer: 'wrench', Mechanic: 'parts', Cook: 'meal', Farmer: 'sprout' };
function pplWord(s) {
  if (s.mode === 'down') return `${Math.ceil((s.bleed ?? 0) / 60)} s left`; if (s.fever) return 'Bite fever';   /* 27 Dec (playtest): a dying patient only read "In care" */ if (s.mode === 'hospital') return 'In care'; if ((s.thirst || 0) >= 100) return 'No water'; if ((s.hunger || 0) >= 100) return 'Starving';
  const g = pplGroup(s); return g === 'help' ? 'Hurt' : g === 'fight' ? 'Fighting' : g === 'trip' ? 'Away' : g === 'duty' ? 'Working' : s.mode === 'clean' ? 'Cleaning up' : unitNow(s).prio === 'sleep' ? 'Sleeping' : 'Resting';
}
function showPeoplePhone() {
  endBuildMode(true); closeP(); const all = S.sv.slice(), find = all.length >= PPL_FIND; if (PF.f === 'hurt' || !find) PF.f = 'all'; if (!find) PF.q = '';
  const ord = PPL_GROUPS.map((g) => g[0]), nF = all.filter(isFighter).length, L = all.filter((q) => PF.f === 'all' || (PF.f === 'fight') === isFighter(q)).sort((a, b) => ord.indexOf(pplGroup(a)) - ord.indexOf(pplGroup(b)) || (b.l || 1) - (a.l || 1) || a.name.localeCompare(b.name));
  const row = (s) => { const hp = Math.max(0, Math.min(1, s.hp / s.max)), dn = s.mode === 'down', bad = pplGroup(s) === 'help';
    return `<div class="phRow" data-sv="${s.id}" data-n="${esc(fullName(s).toLowerCase())}"><span class="pjW">${pplFace(s)}<i class="pjB">${window.ZHIcons ? ZHIcons.svg(JOB_BADGE[s.job] || 'person', 15) : ''}</i></span><div class="phTx"><b>${esc(s.name)}${abilStar(s)}</b>${dn ? `<small class="low">${pplWord(s)}</small>` : ''}</div>`
      + (dn ? '<button class="act go phMini" data-dn="rescue">Rescue</button><button class="act phMini" data-dn="bandage">Bandage</button>' : `<span class="pjS${bad ? ' low' : ''}">${pplWord(s)}</span><span class="phHp${hp < .35 ? ' low' : hp < .7 ? ' mid' : ''}"><i style="width:${Math.round(hp * 100)}%"></i></span>`) + '</div>'; };
  /* 3D.378 (W249): slide a row to the left for quick actions, like the phone's mail list: Find (show them on the map), Job */
  const sw = (s) => `<div class="phSw" data-swid="${s.id}"><div class="phSwT">${row(s)}<div class="phSwA">${[['find', 'Find', 'blue'], ['job', 'Job', 'grey']].map(([k, t, c]) => `<button class="phSwB ${c}" data-swa="${k}">${t}</button>`).join('')}</div></div></div>`;
  const H = L.filter((s) => pplGroup(s) === 'help'), R = L.filter((s) => pplGroup(s) !== 'help'), part = (k, t, g) => (g.length ? `<div class="phGrp" data-g="${k}">${t ? `<div class="phSec${k === 'help' ? ' low' : ''}">${t}</div>` : ''}<div class="phCard">${g.map(sw).join('')}</div></div>` : '');
  const groups = part('help', 'Needs help', H) + part('rest', H.length ? 'Everyone else' : '', R);
  $('ib').innerHTML = `<div class="phList">` + (find ? `<label class="phSearch"><span class="phMag"></span><input id="pplQ" type="search" placeholder="Search" autocomplete="off" value="${esc(PF.q || '')}"></label>`
    + `<div class="phSeg">${[['all', 'All', all.length], ['fight', 'Fighters', nF], ['work', 'Workers', all.length - nF]].map(([k, t, n]) => `<button data-pff="${k}" class="${PF.f === k ? 'on' : ''}">${t} ${n}</button>`).join('')}</div>` : '')
    + (groups || '<p class="sm">Nobody fits this filter.</p>') + `<p class="phNone sm" style="display:none">Nobody by that name.</p>${trkRide().length ? `<div class="phCard phRec"><div class="phR" id="pplTrk"><span class="k">In the truck</span><span class="v" style="white-space:normal;text-align:right">${trkRide().map((q) => esc(q.name.split(' ')[0])).join(', ')}</span></div></div>` : ''}<div class="phCard phRec"><div class="phR" id="pplRec" role="button"><span class="k">Town records</span><span class="v">${popText()} people</span><i class="phChv">${phG('ch', 14)}</i></div></div></div>`;
  showPanel('People'); pfWire($('ib'), showSurvivors);
  const q = $('pplQ'), filt = () => { const v = (PF.q = q.value).trim().toLowerCase(); let any = false; $('ib').querySelectorAll('.phGrp').forEach((g) => { let n = 0; g.querySelectorAll('.phRow').forEach((r) => { const ok = !v || r.dataset.n.includes(v); r.closest('.phSw').style.display = ok ? '' : 'none'; if (ok) n++; }); g.style.display = n ? '' : 'none'; if (n) any = true; }); const no = $('ib').querySelector('.phNone'); if (no) no.style.display = any || !groups ? 'none' : ''; };
  if (q) { q.oninput = filt; if (PF.q) filt(); }
  $('pplRec').onclick = () => showTown('records');
  $('ib').querySelectorAll('[data-dn]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); swAct(+b.closest('[data-swid]').dataset.swid, b.dataset.dn); }; });
  $('ib').querySelectorAll('[data-sv]').forEach((el) => { el.onclick = () => { if (swOpen) { swShut(); return; } if (swJust) return; const s = S.sv.find((x) => x.id === +el.dataset.sv); if (s) { centerOn(s.w.x, s.w.y); unitPanel(s); panelBack = showSurvivors; $('pBack').style.display = 'block'; $('pBack').dataset.t = 'People'; } }; });
  swWire($('ib'));
}
/* 3D.378 (W249): swiping a People row. A drag left of more than a third of the buttons' width opens them, less springs back; one row open at a time;
   a tap anywhere else in the list closes it. Vertical drags scroll the list as before (touch-action: pan-y). The first time People opens, the first row
   slides open a little and back, so the player sees that rows move (OPTS.swHint). */
let swOpen = null, swJust = false;
function swShut() { if (swOpen) { swOpen.querySelector('.phSwT').style.transform = ''; swOpen.classList.remove('open'); swOpen = null; } }
function swWire(root) {
  swOpen = null;
  root.querySelectorAll('.phSw').forEach((w) => { const t = w.querySelector('.phSwT'), aw = () => w.querySelector('.phSwA').offsetWidth; let x0 = 0, y0 = 0, base = 0, drag = false, dx = 0, id = null;
    t.addEventListener('pointerdown', (e) => { if (e.target.closest('.phSwB')) return; x0 = e.clientX; y0 = e.clientY; base = w === swOpen ? -aw() : 0; drag = false; dx = 0; id = e.pointerId; });
    t.addEventListener('pointermove', (e) => { if (id !== e.pointerId) return; const mx = e.clientX - x0, my = e.clientY - y0;
      if (!drag) { if (Math.abs(mx) > 8 && Math.abs(mx) > Math.abs(my) * 1.3) { drag = true; if (swOpen && swOpen !== w) swShut(); t.style.transition = 'none'; try { t.setPointerCapture(id); } catch (_) {} } else if (Math.abs(my) > 10) { id = null; return; } else return; }
      dx = Math.max(-aw() * 1.15, Math.min(0, base + mx)); t.style.transform = `translateX(${dx}px)`; e.preventDefault(); });
    const end = () => { if (id === null) return; id = null; if (!drag) return; t.style.transition = ''; swJust = true; setTimeout(() => { swJust = false; }, 80);
      if (dx < -aw() / 3) { swOpen = w; w.classList.add('open'); t.style.transform = `translateX(${-aw()}px)`; } else { if (swOpen === w) swOpen = null; w.classList.remove('open'); t.style.transform = ''; } };
    t.addEventListener('pointerup', end); t.addEventListener('pointercancel', end);
    w.querySelectorAll('.phSwB').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); swAct(+w.dataset.swid, b.dataset.swa); }; }); });
  if (!root._swW) { root._swW = 1; root.addEventListener('pointerdown', (e) => { if (swOpen && !swOpen.contains(e.target)) { swShut(); swJust = true; setTimeout(() => { swJust = false; }, 400); } }, true); }
  if (!OPTS.swHint && !LES) { const f = root.querySelector('.phSw .phSwT'); if (f) { OPTS.swHint = 1; try { saveOpts(); } catch (_) {} setTimeout(() => { f.style.transform = 'translateX(-64px)'; setTimeout(() => { if (!f.closest('.phSw.open')) f.style.transform = ''; }, 700); }, 450); } }
}
function swAct(id, k) {
  const s = S.sv.find((x) => x.id === id); if (!s) return;
  if (k === 'find') { closeP(); shToTown(); centerOn(s.w.x, s.w.y); selected = { kind: 'unit', ref: s }; return; }
  if (k === 'job') { uTab = 'skills'; unitPanel(s); panelBack = showSurvivors; $('pBack').style.display = 'block'; $('pBack').dataset.t = 'People'; return; }
  if (k === 'rescue') orderRescue(s); else if (k === 'bandage') useBandage(s);
  ui(); showPeoplePhone();
}
function showSurvivors() {
  if (phoneOn()) return showPeoplePhone();
  endBuildMode(true); closeP(); const L = pfList(S.sv.slice());
  $('ib').innerHTML = `<div class="sm" style="margin-bottom:6px">👥 ${popText('/')} · 🛏 ${bedCount()}${trkRide().length ? ` · 🛻 ${trkRide().length}` : ''}</div>` + pfBar() + '<div class="lst">' + (L.map((s) => `<div class="card" data-sv="${s.id}">${portrait(s)}<div class="sp" style="min-width:0"><div>${esc(fullName(s))} <span title="${TRAITS[s.trait] ? TRAITS[s.trait].name : ''}">${traitIcon(s)}</span> <span class="sm">${s.job} Lv.${s.l}</span></div>${meter(s.hp / s.max * 100, 'hp')}<div class="sm" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><span style="color:${(s.sat || 0) < 25 ? 'var(--bad)' : '#ff9fbd'}">♥${Math.round(s.sat || 0)}</span> · ${esc(activityText(s))}</div></div><span class="sm">›</span></div>`).join('') || '<p class="sm">Nobody fits this filter.</p>') + '</div>';
  showPanel('People'); pfWire($('ib'), showSurvivors);
  $('ib').querySelectorAll('[data-sv]').forEach((el) => { el.onclick = () => { const s = S.sv.find((q) => q.id === +el.dataset.sv); if (s) { centerOn(s.w.x, s.w.y); unitPanel(s); panelBack = showSurvivors; $('pBack').style.display = 'block'; $('pBack').dataset.t = 'People'; } }; });
}
/* 3D.169 (play-test round 1, Builder): a staffing view. Which job works each building, who is there, and one button to fill the empty slots */
const slotBs = () => world.buildings.filter((b) => DEFS[b.type] && DEFS[b.type].slot && !b.burnt);
const freeFor = (jobs) => S.sv.filter((q) => jobs.includes(q.job) && !q.post && q.hp > 0 && !['down', 'hospital', 'away', 'errand'].includes(q.mode));
function fillSlots() {   /* clears "nobody works here" too: the player asked for every slot. Matching job first, then a Civilian (autoStaff's own order) */
  const empty = slotBs().filter((b) => !b.staff); if (!empty.length) { say('Every workplace is staffed.'); return; }
  for (const b of empty) b.noStaff = false; autoStaff();
  const filled = empty.filter((b) => b.staff).length, left = empty.filter((b) => !b.staff), need = [...new Set(left.flatMap((b) => STAFF_JOBS[DEFS[b.type].fam] || []))];
  say(filled ? `Filled ${filled} workplace${filled > 1 ? 's' : ''}` + (left.length ? ` · ${left.length} still empty: no free ${need.join(' or ')}` : '.') : `Nobody free to fill them: needs a ${need.join(' or ')}`, true);
  saveGame();
}
function workplacesHtml() {
  const L = slotBs().sort((x, y) => (!!x.staff - !!y.staff) || DEFS[x.type].name.localeCompare(DEFS[y.type].name)), empty = L.filter((b) => !b.staff).length;
  const fitTxt = (b) => { const f = fitOf(b, b.staff); return f === 'match' ? `<span style="color:var(--good)">+${Math.round(workBoost(b.staff) * 100)}%</span>` : f === 'civ' ? '<span class="sm">Civilian helping +25%</span>' : '<span style="color:var(--bad)">wrong job −25%</span>'; };
  const row = (b) => { const d = DEFS[b.type], jobs = STAFF_JOBS[d.fam] || [], fr = freeFor(jobs).length;
    return `<div class="card row" data-wp="${world.buildings.indexOf(b)}" style="cursor:pointer;gap:8px"><div style="width:46px;height:40px;display:flex;align-items:flex-end;justify-content:center">${bImg(b.type, 46, 40)}</div><div class="sp" style="min-width:0"><div><b>${esc(d.name)}</b> <span class="sm">· ${jobs.join(' / ')}</span></div><div class="sm">${b.staff ? `👷 ${esc(b.staff.name)} (${b.staff.job} Lv.${b.staff.l}) · ${fitTxt(b)}` : `<span style="color:var(--bad)">Empty</span> · ${b.noStaff ? 'set to nobody' : fr ? fr + ' ' + jobs.join('/') + ' free' : 'no free ' + jobs.join(' or ')}`}</div></div><span style="color:var(--gold)">›</span></div>`; };
  const need = {}; for (const b of L) if (!b.staff) for (const j of STAFF_JOBS[DEFS[b.type].fam] || []) need[j] = (need[j] || 0) + 1;
  const short = Object.entries(need).filter(([j, n]) => freeFor([j]).length < n).map(([j, n]) => `${n - freeFor([j]).length} ${j}${n - freeFor([j]).length > 1 ? 's' : ''}`);
  return `<div class="card"><div class="row"><b class="sp">Workplaces ${L.length - empty}/${L.length} staffed</b>${empty ? (L.some((b) => !b.staff && (freeFor(STAFF_JOBS[DEFS[b.type].fam] || []).length || (FAMRES(DEFS[b.type].fam) && freeFor(['Civilian']).length))) ? `<button class="act go" id="wpFill">Fill empty slots (${empty})</button>` : '<button class="act" disabled>Nobody free</button>') : ''}</div><div class="sm">Each building takes one worker. The right job adds +50% (more with level); a Civilian adds +25%; anyone else makes it slower. Empty food, water, scrap, wood and stone buildings make half. Electric buildings need no worker, only a short check by a Mechanic once a day; without it they make half.${short.length ? ` <b>Short of:</b> ${short.join(', ')} (change someone's profession in their Job tab).` : ''}</div></div>`
    + (L.length ? `<div class="lst">${L.map(row).join('')}</div>` : '<div class="sm">No workplaces yet: a Rain Barrel, Garden Plot or Scrapyard each take a worker.</div>')
    + `<details class="card"><summary><b>Which job works where</b></summary>${Object.entries(Object.entries(STAFF_JOBS).reduce((a, [f, js]) => { for (const j of js) (a[j] = a[j] || new Set()).add(f); return a; }, {})).map(([j, fs]) => `<div class="sm" style="margin-top:4px"><b>${j}</b>: ${[...new Set([...fs].flatMap((f) => Object.values(DEFS).filter((d) => d.fam === f && d.slot).map((d) => d.name)))].join(', ')}</div>`).join('')}</details>`;
}
let jTab = 'people';
/* 3D.358 (owner, 24 Nov, W249: "do next screen"; W270: less reading): Jobs in the phone look. People: who can be promoted first, then everyone under
   their job, one line each (name, level, Specialist or Hybrid icon). Workplaces: a staffed bar and one Fill button, then Empty and Staffed lists,
   a second line only when something is wrong (no one free, wrong job). The rules are behind "How it works ›". Same ids as the old screen. */
let wpOpen = {};   /* the ×n rows left open, so coming back from a building keeps your place */
function jobsPhone(back, bk) {
  const ch = `<i class="phChv">${phG('ch', 14)}</i>`, sec = (t) => `<div class="phSec">${t}</div>`, grp = (x) => `<div class="phCard">${x}</div>`;
  const slots = slotBs(), emp = slots.filter((b) => !b.staff).length;
  let h = `<div class="phJobs"><div class="phSeg">${[['people', 'People'], ['work', 'Workplaces' + (emp ? ` <i class="phBadge">${emp}</i>` : '')]].map(([k, t]) => `<button data-tab="${k}" class="${k === jTab ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  if (jTab === 'work') {
    const L = slots.slice().sort((x, y) => DEFS[x.type].name.localeCompare(DEFS[y.type].name)), E = L.filter((b) => !b.staff), F = L.filter((b) => b.staff);
    const canFill = E.some((b) => freeFor(STAFF_JOBS[DEFS[b.type].fam] || []).length || (FAMRES(DEFS[b.type].fam) && freeFor(['Civilian']).length));
    const th = (b) => `<span class="th">${bImg(b.type, 46, 40)}</span>`;
    const eGrp = [...E.reduce((m, b) => { const k = b.type + (b.noStaff ? '-' : ''); (m.get(k) || m.set(k, []).get(k)).push(b); return m; }, new Map()).values()];   /* five empty barrels are one row, ×5; a tap lists them in place */
    const eRow = ([b, ...rest]) => { const n = rest.length + 1, fold = n > 1 && b.type + (b.noStaff ? '-' : ''); const jobs = STAFF_JOBS[DEFS[b.type].fam] || [], fr = freeFor(jobs).length;
      return `<div class="phR tall" ${fold ? `data-wpg="${fold}" aria-expanded="${!!wpOpen[fold]}"` : `data-wp="${world.buildings.indexOf(b)}"`} role="button">${th(b)}<span class="tx"><b>${esc(DEFS[b.type].name)}${n > 1 ? ` <span class="n">×${n}</span>` : ''}</b>${fr ? '' : `<small class="bad">No free ${jobs.join(' or ')}</small>`}</span><span class="v">${b.noStaff ? 'Off' : fr ? `${fr} free` : ''}</span>${ch}</div>${fold ? `<div class="wpIn"${wpOpen[fold] ? '' : ' hidden'}>${[b, ...rest].map((q, i) => `<div class="phR" data-wp="${world.buildings.indexOf(q)}" role="button"><span class="k">${esc(DEFS[q.type].name)} ${i + 1}</span><span class="v"></span>${ch}</div>`).join('')}</div>` : ''}`; };
    const fRow = (b) => { const f = fitOf(b, b.staff);
      return `<div class="phR tall" data-wp="${world.buildings.indexOf(b)}" role="button">${th(b)}<span class="tx"><b>${esc(DEFS[b.type].name)}</b>${f === 'wrong' ? `<small class="bad">Wrong job: slower</small>` : ''}</span><span class="v">${esc(b.staff.name)}</span>${ch}</div>`; };
    const DL = world.buildings.filter((b) => isDaily(b) && !b.burnt).sort((x, y) => checkOk(x) - checkOk(y) || DEFS[x.type].name.localeCompare(DEFS[y.type].name));
    const pct = L.length ? Math.round(F.length / L.length * 100) : 0;
    h += grp(`<div class="phR phBar"><b>Staffed</b><span class="phBarT"><i style="width:${pct}%;background:${emp ? '#f0a24a' : '#7fd6a8'}"></i></span><em>${F.length} of ${L.length}</em></div>`)
      + (emp ? (canFill ? `<button class="act go phWide" id="wpFill">Fill ${emp} empty</button>` : '') : '')
      + (L.length ? (E.length ? sec('Empty') + grp(eGrp.map(eRow).join('')) : '') + (F.length ? sec('Staffed') + grp(F.map(fRow).join('')) : '') : `<div class="phFootN">No workplaces yet.</div>`)
      + (DL.length ? sec('Daily checks') + grp(DL.map((b) => `<div class="phR tall" data-wp="${world.buildings.indexOf(b)}" role="button">${th(b)}<span class="tx"><b>${esc(DEFS[b.type].name)}</b>${checkOk(b) ? '' : `<small class="bad">Half output</small>`}</span><span class="v">${checker(b) ? esc(checker(b).name) : checkOk(b) ? 'Running' : 'Not checked'}</span>${ch}</div>`).join('')) : '')
      + sec('') + grp(`<div class="phR" id="jHow" role="button"><span class="k">How it works</span><span class="v"></span>${ch}</div>`)
      + `<div class="phHow" style="display:none">${grp(`<div class="phPad">Each workplace takes one worker. The right job: +50%. A Civilian: +25%. Anyone else: slower. Empty food, water, scrap, wood and stone buildings make half. Electric buildings need no worker, only a short check by a Mechanic once a day; without it they make half.</div>` + Object.entries(Object.entries(STAFF_JOBS).reduce((a, [f, js]) => { for (const j of js) (a[j] = a[j] || new Set()).add(f); return a; }, {})).map(([j, fs]) => `<div class="phR tall"><span class="tx"><b>${j}</b><small>${[...new Set([...fs].flatMap((f) => Object.values(DEFS).filter((d) => d.fam === f && d.slot).map((d) => d.name)))].join(', ')}</small></span></div>`).join(''))}</div>`;
  } else {
    const ready = (q) => { const sp = SPECS[q.job]; return (sp && !q.spec && !specWhy(q)) || (!q.hyb && hybOptions(q).some((hh) => !hybWhy(q, hh))); };
    const badge = (q) => { const hb = q.hyb && HYBRIDS.find((x) => x.k === q.hyb); return hb ? hb.icon : q.spec && SPECS[q.spec] ? SPECS[q.spec].icon : ''; };
    const row = (q) => `<div class="phR tall" data-sv="${q.id}" role="button">${pplFace(q)}<span class="tx"><b>${esc(fullName(q))} <span class="n">${badge(q)}</span></b></span><span class="v">${ready(q) ? '<b class="go">Promote</b>' : `${q.job} · ${q.l}`}</span>${ch}</div>`;
    const all = S.sv.slice().sort((a, b) => (b.l || 1) - (a.l || 1) || a.name.localeCompare(b.name)), R = all.filter(ready), jobs = [...new Set(all.map((q) => q.job))].sort();
    h += (specSlots() + hybSlots() ? grp(`<div class="phR"><span class="k">Specialists</span><span class="v">${specsUsed()} of ${specSlots()}</span></div>` + (hybSlots() ? `<div class="phR"><span class="k">Hybrids</span><span class="v">${hybsUsed()} of ${hybSlots()}</span></div>` : '')) : '')
      + (R.length ? sec('Ready to promote') + grp(R.map(row).join('')) : '')
      + (R.length < all.length ? sec('Job and level') + grp(jobs.map((j) => all.filter((q) => q.job === j && !R.includes(q)).map(row).join('')).join('')) : '')   /* one list in the order of the jobs: most jobs have one or two people, so a heading each made it twice as long */
      + sec('') + grp(`<div class="phR" id="jHow" role="button"><span class="k">How it works</span><span class="v"></span>${ch}</div>`)
      + `<div class="phHow" style="display:none">${sec('Specialists · Haven level 4 · job level 5 · ' + costShort(SPEC_COST))}${grp(Object.entries(SPECS).map(([j, sp]) => `<div class="phR tall"><span class="tx"><b>${sp.icon} ${sp.name}</b><small>${j}: ${sp.desc}</small></span></div>`).join(''))}${sec('Hybrids · Haven level 9 · level 10 in two jobs · ' + costShort(HYB_COST))}${grp(HYBRIDS.map((x) => `<div class="phR tall"><span class="tx"><b>${x.icon} ${x.name}</b><small>${x.a} + ${x.b}: ${x.desc}</small></span></div>`).join(''))}</div>`;
  }
  $('ib').innerHTML = h + '</div>'; showPanel('Jobs', bk);
  $('ib').querySelectorAll('[data-tab]').forEach((x) => { x.onclick = () => showJobs(back, x.dataset.tab); });
  { const f = $('wpFill'); if (f) f.onclick = () => { fillSlots(); showJobs(back, 'work'); }; }
  { const w = $('jHow'), hw = $('ib').querySelector('.phHow'); if (w && hw) w.onclick = () => { const o = hw.style.display === 'none'; hw.style.display = o ? '' : 'none'; w.classList.toggle('open', o); if (o) hw.scrollIntoView({ block: 'nearest' }); }; }
  $('ib').querySelectorAll('[data-wpg]').forEach((el) => { el.onclick = () => { const x = el.nextElementSibling; wpOpen[el.dataset.wpg] = x.hidden; x.hidden = !x.hidden; el.setAttribute('aria-expanded', !x.hidden); }; });
  $('ib').querySelectorAll('[data-wp]').forEach((el) => { el.onclick = () => { const b = world.buildings[+el.dataset.wp]; if (b) { showBuildingInfo(b); panelBack = () => showJobs(back, 'work'); $('pBack').style.display = 'block'; } }; });
  $('ib').querySelectorAll('[data-sv]').forEach((el) => { el.onclick = () => { const q = S.sv.find((x) => x.id === +el.dataset.sv); if (q) { uTab = 'skills'; unitPanel(q); panelBack = () => showJobs(back); $('pBack').style.display = 'block'; $('pBack').dataset.t = 'Jobs'; } }; });
}
function showJobs(back, tab) {   /* More > Jobs: who does what, who can be promoted, and what each Specialist and Hybrid gives */
  if (tab) jTab = tab;
  endBuildMode(true); closeP(); const L = pfList(S.sv.slice()), bk = back || showMore;
  if (phoneOn()) return jobsPhone(back, bk);
  if (jTab === 'work') {
    const emp = slotBs().filter((b) => !b.staff).length;
    $('ib').innerHTML = tabBar([['people', 'People'], ['work', 'Workplaces' + (emp ? ' (' + emp + ' empty)' : '')]], 'work') + workplacesHtml(); showPanel('Jobs', bk);
    $('ib').querySelectorAll('[data-tab]').forEach((x) => { x.onclick = () => showJobs(back, x.dataset.tab); });
    { const f = $('wpFill'); if (f) f.onclick = () => { fillSlots(); showJobs(back, 'work'); }; }
    $('ib').querySelectorAll('[data-wp]').forEach((el) => { el.onclick = () => { const b = world.buildings[+el.dataset.wp]; if (b) { showBuildingInfo(b); panelBack = () => showJobs(back, 'work'); $('pBack').style.display = 'block'; } }; });
    return;
  }
  const row = (q) => { const sp = SPECS[q.job], hb = q.hyb && HYBRIDS.find((h) => h.k === q.hyb), ready = sp && !q.spec && !specWhy(q), hr = !q.hyb && hybOptions(q).some((h) => !hybWhy(q, h));
    return `<div class="card" data-sv="${q.id}">${portrait(q)}<div class="sp" style="min-width:0"><div>${esc(q.name)} <span class="sm">${q.job} Lv.${q.l}</span></div><div class="sm">${hb ? hb.icon + ' ' + hb.name : q.spec && SPECS[q.spec] ? SPECS[q.spec].icon + ' ' + SPECS[q.spec].name : sp ? `next: ${sp.icon} ${sp.name}` : ''}</div></div>${ready || hr ? '<span class="jbUp">⬆</span>' : '<span class="sm">›</span>'}</div>`; };
  { const emp = slotBs().filter((b) => !b.staff).length; $('ib').innerHTML = tabBar([['people', 'People'], ['work', 'Workplaces' + (emp ? ' (' + emp + ' empty)' : '')]], 'people') + `<div class="sm" style="margin-bottom:6px">Specialists ${specsUsed()}/${specSlots()} · Hybrids ${hybsUsed()}/${hybSlots()}</div>` + pfBar() + `<div class="lst">${L.map(row).join('')}</div>`
    + `<details class="card"><summary><b>Specialists</b> <span class="sm">Haven level 4 · job level 5 · ${costShort(SPEC_COST)}</span></summary>${Object.entries(SPECS).map(([j, sp]) => `<div class="sm" style="margin-top:4px">${sp.icon} <b>${sp.name}</b> (${j}): ${sp.desc}</div>`).join('')}</details>`
    + `<details class="card"><summary><b>Hybrids</b> <span class="sm">Haven level 9 · level 10 in two jobs · ${costShort(HYB_COST)}</span></summary>${HYBRIDS.map((h) => `<div class="sm" style="margin-top:4px">${h.icon} <b>${h.name}</b> (${h.a} + ${h.b}): ${h.desc}</div>`).join('')}</details>`;
  } showPanel('Jobs', bk); pfWire($('ib'), () => showJobs(back)); $('ib').querySelectorAll('[data-tab]').forEach((x) => { x.onclick = () => showJobs(back, x.dataset.tab); });
  $('ib').querySelectorAll('[data-sv]').forEach((el) => { el.onclick = () => { const q = S.sv.find((x) => x.id === +el.dataset.sv); if (q) { uTab = 'skills'; unitPanel(q); panelBack = () => showJobs(back); $('pBack').style.display = 'block'; $('pBack').dataset.t = 'Jobs'; } }; });
}
function perimText() {
  const p = Wd.perimeter(world); if (!p.walls) return 'No walls yet: zombies walk straight in.';
  return `${p.walls} wall tiles, ${p.gates} gate${p.gates === 1 ? '' : 's'}: ` + (p.sealed ? '<b style="color:var(--good)">SEALED</b>' + (shutIn() ? '<div class="sm">No gate: people inside can\'t get out.</div><button class="act" id="perGaps">Add a gate</button>' : '') : '<b style="color:var(--bad)">OPEN</b>' + (p.ring ? `<div class="sm">Only ${p.inside} of ${p.total} buildings are inside a closed wall${p.inside >= Math.ceil(p.total * .75) ? ' and the HQ is not' : ''}. Sealed means the HQ and at least 3 in 4 buildings: wall the outer line.</div>` : '') + ((() => { const g = findGaps(GAP_MAX); return g.length ? `<div class="sm">${g.length}${g.length >= GAP_MAX ? '+' : ''} gap${g.length > 1 ? 's' : ''}${g.some((q) => q.why) ? ': ' + [...new Set(g.map((q) => q.why).filter(Boolean))].slice(0, 3).join(' · ') : ' in the wall ring'}</div><button class="act" id="perGaps">Show the gaps</button>` : '<span class="sm">(close every gap)</span>'; })())) + (p.weakest ? `<div class="sm">Weakest: ${Math.ceil(p.weakest.hp)}/${p.weakest.max} HP</div>` : '');
}
function expandInfo() { const t = (S.terr || 0) + 1, n = Wd.TERRITORY[t]; return n ? { n, hqOk: t <= hqTier(), ok: t <= hqTier() && S.ren >= n.ren && canPay(bCost(n)) } : null; }
function expandTerritory() {   /* V2.13: more land to build on, more zombies to hold off */
  const e = expandInfo(); if (!e || !e.ok) return false; payCost(bCost(e.n)); S.terr = (S.terr || 0) + 1; Wd.setTerritory(S.terr); Wd.bump(world); landGrewNote();   /* 3D.100: traps inside the new walls stay (they go anywhere now) */
  banner('🗺 TERRITORY EXPANDED'); say(`The Haven claimed more land (tier ${S.terr}). More zombies will come, from more directions.`, true); lqDue = true; renownGain(3, 'Territory expanded'); saveGame(); ui(); return true;
}
/* 3D.342 (owner, 23 Nov, W249: the five menu targets, "Yes for the same pattern", "next"): Town in the phone look opened on the town's four bars, Food, Water, Beds, Walls (owner: "no ring, use bar"), each with a few words, then what would
   fill them as rows that open the right building; everything else is grouped lists. Same ids as the old panel, so showTown wires both. */
function townBars(st) {
  const n = S.sv.length, hl = Math.min(n, Math.max(0, unhoused().length - campCap()));   /* a bed is a home, a place in housing, or room at the Camp (bedFor) */ let hp = 0, mx = 0, broken = 0; for (const w of allWalls()) { hp += Math.max(0, w.hp); mx += w.max; if (w.broken) broken++; }
  const p = Wd.perimeter(world), dv = (k, d, net) => (supplyLow(k, d, net) && !(net < 0) ? Math.min(20, 20 * (S[k] || 0) / Math.max(1, rationNeed()[k === 'food' ? 'f' : 'w'])) : d === Infinity || net >= 0 ? 100 : Math.min(100, d / 5 * 100));
  return { food: { v: dv('food', st.fDays, st.fNet), w: supplyWord('food', st.fDays, st.fNet, true), low: supplyLow('food', st.fDays, st.fNet) }, water: { v: dv('water', st.wDays, st.wNet), w: supplyWord('water', st.wDays, st.wNet, true), low: supplyLow('water', st.wDays, st.wNet) },
    beds: { v: n ? (n - hl) / n * 100 : 100, w: hl ? `${n - hl} of ${n} have one` : 'Everyone has one', low: hl > 0 },
    walls: { v: mx ? hp / mx * 100 : 0, w: !p.walls ? 'No walls yet' : broken ? `${broken} broken` : !p.sealed ? 'Open: gaps in the ring' : hp / mx < .7 ? 'Damaged' : 'Sealed', low: !p.walls || broken > 0 || !p.sealed, none: !p.walls, gaps: !!p.walls && !p.sealed } };
}
/* 3D.629 (owner, 22 Dec: "upgrading the Haven, the town defense, that is just so much to look at"; "Town B, Update is A, Defense B"): Town in the phone look
   is one screen with no tabs: the level, a tile each for food, water, beds and walls, and rows for the rest. A tile that needs something is orange with
   one button. Defense is four tiles. What is set once in a while has its own page: Fight settings, Policy, Events. Raids and factions are on the Explore
   map (their buttons too: facActs); residents, pets and the memorial are People › Town records; save, log and title are More › Settings. */
const tpIc = (n, z = 26) => (window.ZHIcons ? ZHIcons.svg(n, z) : '');
const tpCh = () => `<i class="phChv">${phG('ch', 14)}</i>`, tpGrp = (x) => `<div class="phCard">${x}</div>`;
const tpGo = (id, ic, t, v = '', bad) => `<div class="phR" id="${id}" role="button"><span class="ic">${tpIc(ic, 24)}</span><span class="k">${t}</span><span class="v${bad ? ' low' : ''}">${v}</span>${tpCh()}</div>`;
const tpRow = (k, v) => `<div class="phR"><span class="k">${k}</span><span class="v">${v}</span></div>`;
const tpTile = (k, ic, t, v, bad, fix, label) => `<div class="tpT${bad ? ' bad' : ''}" data-tile="${k}" role="button"><span class="tpH">${tpIc(ic)}${t}</span><b>${v}</b>${fix ? `<button class="act go tpFix" data-fill="${fix}">${label || 'Fix'}</button>` : ''}</div>`;
function wallTile() {   /* the walls in two words, and what the button does: build the first fence, or go to the gaps */
  const p = Wd.perimeter(world), br = allWalls().filter((w) => w.broken).length;
  if (!p.walls) return tpTile('walls', 'wall', 'Walls', 'None', true, 'wall', 'Build');
  if (!p.sealed) { const g = gapCount(); if (g.n || !shutIn()) return tpTile('walls', 'wall', 'Walls', g.n ? `${g.txt} gap${g.n === 1 ? '' : 's'}` : p.outsideB.length ? `${p.outsideB.length} outside` : 'Open', true, g.n ? 'gaps' : ''); }
  if (shutIn()) return tpTile('walls', 'wall', 'Walls', 'No gate', true, 'gaps');
  return tpTile('walls', 'wall', 'Walls', br ? `${br} broken` : 'Closed', br > 0);
}
function townPhoneHtml(st) {
  const note = (t) => (t ? `<div class="phFootN">${t}</div>` : ''), sec = (t) => `<div class="phSec">${t}</div>`; let h = '<div class="phTown tp">';
  if (tTab === 'defense') {
    const F = S.sv.filter((q) => isFighter(q) && q.hp > 0 && !['down', 'hospital', 'away'].includes(q.mode)).length, ex = Object.keys(EX_DEFS).reduce((a, k) => a + ((S.ex || {})[k] || 0), 0), c = S.crisis, C = c && CRISES[c.k];
    h += (C ? tpGrp(`<div class="phR crisis"><span class="em">${C.icon}</span><span class="k">${esc(C.name)}</span><span class="v bad">Now</span></div><div class="phR cdesc">${esc(C.desc)}</div>` + (C.act ? `<div class="phR"><button class="act go phWide in" id="crisisAct">${esc(C.actLabel)}</button></div>` : '')) : '')
      + `<div class="tpG">${wallTile()}${tpTile('fighters', 'person', 'Fighters', F, !F)}${tpTile('ammo', 'ammo', 'Ammo', Math.floor(S.ammo || 0), (S.ammo || 0) < 1)}${tpTile('ex', 'bomb', 'Explosives', ex)}</div>`
      + tpGrp((S.nem ? tpGo('tNem', 'skull', esc(S.nem.nm), 'Back on day ' + S.nextBoss) : '') + tpGo('tFight', 'fight', 'Fight settings') + tpGo('shPrac', 'target', 'Practice'));
  } else if (tTab === 'fight') {
    h += tpGrp(`<div class="phR"><span class="k">Fall back at</span><input class="sp" type="range" id="retreatR" min="15" max="60" step="5" value="${S.retreat}" aria-label="Fighters fall back at this much health"><span id="retreatV">${S.retreat}%</span></div>`
        + `<div class="phR gTog"><span class="k">Throw explosives</span><span class="v"></span><button class="tgl${S.exAuto === false ? '' : ' on'}" id="tExAuto" aria-pressed="${S.exAuto !== false}" aria-label="Auto-throw"><i></i></button></div>`)
      + sec('Explosives') + tpGrp(Object.entries(EX_DEFS).map(([k, e]) => tpRow(`${e.icon} ${e.name}`, `${(S.ex || {})[k] || 0} of ${exCap()}`)).join(''))
      + sec('Raiders') + tpGrp(tpRow('Next raid', raidsOpen() ? 'About day ' + Math.ceil(S.nextRaid || 0) : 'From level ' + FIRST_RAID_LVL))
      + sec('') + tpGrp(`<div class="phR" id="tDefHow" role="button"><span class="k">How it works</span><span class="v"></span>${tpCh()}</div>`)
      + `<div class="phHow" style="display:none">${tpGrp(`<div class="phPad"><b>Explosives.</b> Pipe bombs come from a staffed Ammo Bench, molotovs from a staffed Fuel Still (one a day each), grenades from traders and the Military Checkpoint. Fighters throw them at a crowd of 4 or more or a boss, never near our own people.<br><br><b>Land.</b> The Haven claims more land as it levels up: levels 4, 7, 11 and 16 (the City).<br><br><b>Raids.</b> Hit a faction camp with up to ${shCap(true)} people, from the Explore map: steal their stockpile, free their prisoners or take out their leader. They will remember.<br><br><b>Crises.</b> From Haven level ${CRISIS_LVL}, a faction crisis each week: sieges, plagues, refugees. Overcome one for a Crisis Medal.</div>`)}</div>`;
  } else if (tTab === 'policy') {
    h += tpGrp(Object.entries(POLICIES).map(([k, q]) => `<div class="phR" data-pol="${k}" role="button"><span class="k">${q.icon} ${q.name}</span><span class="v"></span>${policy() === k ? '<i class="phTick"></i>' : ''}</div>`).join('')) + note(esc(POLICIES[policy()].desc));
  } else if (tTab === 'records') {
    const pets = S.sv.filter((q) => q.pet), B = S.banners || [];
    h += tpGrp(tpRow('People', `${popText()}`) + tpRow('Residents', residents()) + tpRow('Couples', S.sv.filter((q) => q.partner).length / 2 | 0) + tpRow('Children', (S.kids || []).length))
      + (pets.length || (S.pets || []).length ? sec('Pets') + tpGrp(pets.map((q) => tpRow(esc(q.pet.name), 'with ' + esc(q.name))).join('') + ((S.pets || []).length ? tpRow('Waiting for someone', S.pets.length) : '')) : '')
      + sec('The Haven') + tpGrp(tpRow('Weekly review', S.lastReview ? `Week ${S.lastReview.week}: ${S.lastReview.grade}` : 'Day 8') + ((t) => (t ? tpRow('Title', esc(t)) : ''))((S.lastReview && S.lastReview.title) || (S.titles || []).slice(-1)[0]) + (B.length ? tpRow('Banners', B.map((b) => (BANNER_ROUTES[b.route] || {}).icon || '🚩').join('')) : '') + (S.medals ? tpRow('Crisis medals', S.medals) : ''))
      + (S.fallen.length ? sec('Memorial') + tpGrp(S.fallen.map((f) => tpRow(esc(f.name), `${f.job}, day ${f.day}`)).join('')) : '');
  } else {
    const L = S.lvl || 1, rc = rankConds(), left = rc ? rc.filter((r) => !r.ok).length : 0, b = townBars(st), unpaid = world.buildings.filter((x) => x.unpaid).length, n = S.sv.length, hl = Math.min(n, Math.max(0, unhoused().length - campCap()));
    h += `<div class="phCard tpLv"><span><b>Level ${L}</b><small>${!rc ? 'Highest level' : left ? `${lqSum().tot} of ${lqSum().bar} renown` : `Ready for level ${L + 1}`}</small></span>${rc ? `<button class="act${!left ? ' go' : ''}" id="tUpg">Upgrade</button>` : (S.lvGifts || []).length ? '<button class="act go" id="tUpg">Gift</button>' : ''}</div>`
      + `<div class="tpG">${tpTile('food', 'meal', 'Food', supplyWord('food', st.fDays, st.fNet), b.food.low, b.food.low ? 'farm' : '')}${tpTile('water', 'water', 'Water', supplyWord('water', st.wDays, st.wNet), b.water.low, b.water.low ? 'barrel' : '')}${tpTile('beds', 'bed', 'Beds', `${n - hl} of ${n}`, b.beds.low, b.beds.low ? 'tent' : '')}${wallTile()}</div>`
      + tpGrp((unpaid ? tpGo('tUnpaid', 'parts', 'Not enough scrap', `${unpaid} at half speed`, true) : '') + (S.trader ? tpGo('tTrade', 'shop', 'Trader', S.trader.mode === 'leave' ? 'Leaving' : 'Until 19:00') : '') + (repNeed().n ? tpGo('tRepAll', 'wrench', 'Repair all', S.repAll ? repWait() || 'Under way' : `${repNeed().n} damaged`, repNeed().a > 0) : '') + tpGo('tDef', 'shield', 'Defense') + tpGo('tEvents', 'party', 'Events') + tpGo('tPol', 'flag', 'Policy', POLICIES[policy()].name));
  }
  return h + '</div>';
}
function repAllCard() {   /* what is damaged, what it takes, one button (11b-trained.js) */
  const N = repNeed(); if (!N.n) return showTown('overview'); const C = repCost();
  $('ib').innerHTML = `<div class="phTown tp">${tpGrp([[N.a, 'Wrecks'], [N.b, 'Damaged buildings'], [N.c, 'Damaged walls']].filter((x) => x[0]).map((x) => tpRow(x[1], x[0])).join(''))}<div class="phSec">Cost</div>${tpGrp(Object.entries(C).map(([k, v]) => `<div class="phR"><span class="k">${RES_ICON[k] || ''} ${RES_NAME[k] || k}</span><span class="v${(S[k] || 0) < v ? ' low' : ''}">${Math.floor(S[k] || 0)} / ${v}</span></div>`).join(''))}<button class="act go phWide" id="repGo">${S.repAll ? repWait() || 'Under way' : 'Repair all'}</button>${S.repAll ? '<button class="act phWide" id="repStop">Stop repairs</button>' : ''}</div>`;
  showPanel('Repair all', () => showTown('overview')); $('pBack').dataset.t = 'Town'; const g = $('repGo'); g.disabled = !!S.repAll; g.onclick = () => { repairAll(); showTown('overview'); }; { const x = $('repStop'); if (x) x.onclick = () => { S.repAll = 0; say('Only the usual repairs now.'); showTown('overview'); }; }
}
const TP_PAGE = { defense: ['Defense', 'overview', 'Town'], fight: ['Fight settings', 'defense', 'Defense'], policy: ['Policy', 'overview', 'Town'], records: ['Town records', null, 'People'] };
function townPhoneWire() {   /* the title and the way back, and the taps the old Town panel does not have */
  const pg = TP_PAGE[tTab]; showPanel(pg ? pg[0] : 'Town', pg ? (pg[1] ? () => showTown(pg[1]) : showSurvivors) : null); if (pg) $('pBack').dataset.t = pg[2];
  const on = (id, fn) => { const e = $(id); if (e) e.onclick = fn; };
  on('tDef', () => showTown('defense')); on('tRepAll', repAllCard); on('tFight', () => showTown('fight')); on('tNem', () => showNem()); on('tPol', () => showTown('policy')); on('tEvents', () => showUpgrade('events')); on('tUnpaid', () => showResource('mat'));
  const T = { food: () => showResource('food'), water: () => showResource('water'), beds: () => buildDetail('tent', () => showTown('overview')), walls: () => { if (gapCount().n || shutIn()) showGaps(); else { say(outsideText() || 'The wall is closed.'); outsideGo(); } }, fighters: () => { PF.f = 'all'; showSurvivors(); }, ammo: () => showInventory(), ex: () => showTown('fight') };
  $('ib').querySelectorAll('[data-tile]').forEach((e) => { e.onclick = (ev) => { if (ev.target.closest('button')) return; const k = e.dataset.tile, f = e.querySelector('[data-fill]'); if (k === 'walls' && f) f.click(); else T[k](); }; });
}
let tTab = 'overview';
const progRow = (label, have, need) => `<div class="row"><span style="width:96px">${label}</span><div class="sp">${meter(have / Math.max(1, need) * 100, have >= need ? '' : 'xp')}</div><span class="sm" style="width:74px;text-align:right">${Math.floor(have)}/${need}</span></div>`;
function showTown(tab) {
  endBuildMode(true); closeP(); if (typeof tab === 'string') tTab = tab; else if (phoneOn()) tTab = 'overview';   /* the dock passes its tap event here: it opened Town on the More tab */ const nx = rankRules[S.rank], st = supplyStats();
  const net = (n) => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(1), days = (d) => (d === Infinity ? 'stable' : `${d.toFixed(1)} days`);
  let h = phoneOn() ? '' : tabBar([['overview', 'Haven', 'haven'], ['defense', 'Defense', 'defense'], ['people', 'People', 'people'], ['more', 'More', 'more']], tTab);
  if (phoneOn()) h = townPhoneHtml(st);
  else if (tTab === 'overview') {
    h += `<div class="card"><b>Town policy</b><div class="row" style="gap:4px;flex-wrap:wrap;margin:4px 0">${Object.entries(POLICIES).map(([k, q]) => `<button class="act${policy() === k ? ' go' : ''}" data-pol="${k}" style="flex:1 1 45%;margin:0;padding:6px 4px;font-size:17px">${q.icon} ${q.name}</button>`).join('')}</div><div class="sm">${POLICIES[policy()].desc}</div></div>`;
    h += `<div class="card"><div style="font-size:23px">Level ${S.lvl || 1} <span class="sm">· Era ${eraOf().n}: ${eraOf().name} · threat ☠${threatNow()}</span></div>`
      + (rankConds() ? `<div class="sm">Level ${(S.lvl || 1) + 1}: ${lqSum().tot} of ${lqSum().bar} renown</div><button class="act${S.rankReady ? ' go' : ''}" id="tUpg">🏡 Upgrade the Haven</button>` : '<div>Highest level reached.</div>') + '</div>'
      + `<div class="card"><div class="kv"><div><span>🥕 Food</span><span style="color:${st.fNet < 0 ? 'var(--bad)' : 'var(--good)'}">${net(st.fNet)}/day</span></div><div><span class="sm">lasts</span><span>${S.food < 1 ? 'none left' : days(st.fDays)}</span></div>
         <div><span>💧 Water</span><span style="color:${st.wNet < 0 ? 'var(--bad)' : 'var(--good)'}">${net(st.wNet)}/day</span></div><div><span class="sm">lasts</span><span>${S.water < 1 ? 'none left' : days(st.wDays)}</span></div>
         <div><span>⚙ Upkeep</span><span>−${upkeepTotal().toFixed(1)}/day</span></div><div><span class="sm">storage cap</span><span>${supplyCap()}</span></div></div>
         ${world.buildings.some((b) => b.unpaid) ? `<div style="color:var(--bad)">${world.buildings.filter((b) => b.unpaid).length} building(s) unpaid: half output</div>` : ''}</div>`
      + (S.mission ? `<div class="card"><b>${S.mission.name}</b><div class="sm">${S.mission.desc}</div>${progRow('Progress', S.mission.progress, S.mission.goal)}</div>` : '');
  } else if (tTab === 'defense') {
    const e = expandInfo();
    h += `<div class="card"><b>Walls</b><div>${perimText()}</div></div>
      <div class="card"><b>Explosives</b> <span class="sm">limited stock, ${exCap()} of each at most</span><div>${Object.entries(EX_DEFS).map(([k, e]) => `${e.icon} ${e.name} ×${(S.ex || {})[k] || 0}`).join(' · ')}</div><div class="sm">Pipe bombs come from a staffed Ammo Bench, molotovs from a staffed Fuel Still (one a day each), grenades from traders and the Military Checkpoint. Fighters throw them at a crowd of 4+ or a boss, never near our own people.</div><button class="act${S.exAuto === false ? '' : ' go'}" id="tExAuto">${S.exAuto === false ? 'Auto-throw: off' : 'Auto-throw: on'}</button></div>${factionsHtml()}
      <div class="card"><b>Retreat</b><div class="row"><span class="sm">Fighters fall back at</span><input class="sp" type="range" id="retreatR" min="15" max="60" step="5" value="${S.retreat}"><span id="retreatV">${S.retreat}%</span></div></div>
      <div class="card"><b>Territory</b> <span class="sm">tier ${S.terr || 0}/${Wd.TERRITORY.length - 1}</span><div class="sm">The Haven claims more land as it levels up: levels 4, 7, 11 and 16 (the City).</div></div>
      <div class="card"><span class="sm">${raidsOpen() ? 'Next raid ≈ day ' + Math.ceil(S.nextRaid || 0) : 'No raiders before level ' + FIRST_RAID_LVL}${('')}</span></div>`;
  } else if (tTab === 'people') {
    h += `<div class="card"><div class="kv"><div><span>People</span><span>${popText('/')}</span></div><div><span>Residents</span><span>${residents()}</span></div>
      <div><span>Couples</span><span>${S.sv.filter((q) => q.partner).length / 2 | 0}</span></div><div><span>Children</span><span>${(S.kids || []).length}</span></div></div>
      <div class="sm">More Houses = more room.</div></div>`
      + `<div class="card"><b>Pets</b><div>${S.sv.filter((q) => q.pet).map((q) => esc(q.pet.name) + ' <span class="sm">(' + esc(q.name) + ')</span>').join(', ') || '<span class="sm">none</span>'}${(S.pets || []).length ? ` · ${S.pets.length} waiting` : ''}</div></div>`
      + `<div class="card"><b>Memorial</b><div>${S.fallen.length ? S.fallen.map((f) => `${esc(f.name)} <span class="sm">${f.job}, day ${f.day}</span>`).join('<br>') : '<span class="sm">No one lost yet.</span>'}</div></div>`;
  } else {
    h += `<div class="card"><b>Research</b><div>${Math.floor(S.rp || 0)} RP · ${Object.keys(S.res || {}).length}/${Object.keys(RESEARCH).length} done</div><div class="sm">${bOf('workshop').length ? 'Tap a Workshop to research.' : 'Build a Workshop to research.'}</div></div>
      <div class="card"><b>Weekly Review</b><div>${S.lastReview ? `Week ${S.lastReview.week}: grade <b>${S.lastReview.grade}</b>` : 'First review on day 8'}</div>${(S.titles || []).length ? `<div class="sm">Titles: ${S.titles.join(', ')}</div>` : ''}</div>
      <div class="card"><b>Trader</b><div>${S.trader ? 'In town until 19:00 <button class="act go" id="tTrade">Trade</button>' : `Next visit ≈ day ${S.nextTrader || 2}`}</div></div>
      <button class="act" id="tSave">Save now</button><button class="act" id="tLog">📜 Event log</button><button class="act" id="tTitle">🏠 Title screen (saves first)</button>`;
  }
  $('ib').innerHTML = h; if (phoneOn()) townPhoneWire(); else showPanel('Town');
  $('ib').querySelectorAll('[data-fill]').forEach((b) => { b.onclick = () => { const k = b.dataset.fill; if (k === 'gaps') showGaps(); else if (k === 'wall') { closeP(); startTool({ kind: 'wall', wtype: 'wood' }); } else buildDetail(k, () => showTown()); }; });
  { const tm = $('tMission'); if (tm) tm.onclick = () => { closeP(); if ($('objBox')) $('objBox').click(); }; }
  $('ib').querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => showTown(b.dataset.tab); });
  $('ib').querySelectorAll('[data-pol]').forEach((b) => { b.onclick = () => { setPolicy(b.dataset.pol); showTown(phoneOn() ? 'policy' : 'overview'); lesKnow('policy'); }; });
  const rr = $('retreatR'); if (rr) rr.oninput = (e) => { S.retreat = +e.target.value; $('retreatV').textContent = S.retreat + '%'; }; if (rr) rr.onchange = () => { saveGame(); lesKnow('fightset'); };
  const ts = $('tSave'); if (ts) ts.onclick = () => { say(saveGame() ? 'Saved.' : 'Not saved: see the alert.'); };
  const tl = $('tLog'); if (tl) tl.onclick = showLog; { const pg = $('perGaps'); if (pg) pg.onclick = () => showGaps(); }
  const tt = $('tTrade'); if (tt) tt.onclick = showTrader;
  const tx = $('tExpand'); if (tx) tx.onclick = () => { if (expandTerritory()) showTown(); };
  { const ea = $('tExAuto'); if (ea) ea.onclick = () => { S.exAuto = S.exAuto === false; showTown(phoneOn() ? 'fight' : 'defense'); }; }
  { const pr = $('shPrac'); if (pr) pr.onclick = () => showShPractice(() => showTown('defense')); const qc = $('quarClean'); if (qc) qc.onclick = () => { quarClean(); showTown('factions'); }; askWire($('ib')); const pk = $('pkBuy'); if (pk) pk.onclick = () => { buyPickles(); showTown('defense'); }; { const st = $('stBuy'); if (st) st.onclick = () => { buySteel(); showTown('defense'); }; } $('ib').querySelectorAll('[data-raid]').forEach((b) => { b.onclick = () => { expSel.force = b.dataset.raid; expSel.ids = null; showExpedition(); }; }); }
  { const ca = $('crisisAct'); if (ca) ca.onclick = () => { const c = S.crisis; if (c && CRISES[c.k].act && CRISES[c.k].act()) showTown('defense'); }; }
  { const w = $('tDefHow'), hw = $('ib').querySelector('.phHow'); if (w && hw) w.onclick = () => { const o = hw.style.display === 'none'; hw.style.display = o ? '' : 'none'; if (o) hw.scrollIntoView({ block: 'nearest' }); }; }   /* 3D.371 */
  const tu = $('tUpg'); if (tu) tu.onclick = () => showUpgrade('rank');
  const tTi = $('tTitle'); if (tTi) tTi.onclick = backToTitle;
}
