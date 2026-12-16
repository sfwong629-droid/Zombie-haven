/* ---------------- helpers ---------------- */
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const tileOf = (w) => ({ x: Math.max(0, Math.min(COLS - 1, Math.floor(w.x))), y: Math.max(0, Math.min(ROWS - 1, Math.floor(w.y))) });
const tc = (x, y) => ({ x: x + .5, y: y + .5 });
const rnd = () => Math.random();
/* ======================= 3D.135 RADIO CALLS (owner: tips and news read like a monotone; make them a radio call, funny or at least interesting) =======================
   radio(voice, text, { more, act, key }): a small card slides in above the tab bar with a named voice and one short line.
   Tap it for the details (more = text for a card, act = a function), or let it fade. One at a time, queued (3 at most), every call goes to the event log.
   Voices: dj = Dusk Radio (tips, level-ups, the morning show), toll = the Toll Kings (threats), green = Greenwater Commune (friendly news). */
const RADIO_V = { dj: { name: 'Dusk Radio', who: 'DJ Moth', col: '#f2b84a' }, toll: { name: 'Toll Kings', who: 'the Collector', col: '#e8584a' }, green: { name: 'Greenwater', who: 'Sister June', col: '#7fd35a' }, foundry: { name: 'The Foundry', who: 'Forgemaster Hale', col: '#c9a36a' },
  quar: { name: 'Quarantine Command', who: 'Major Okafor', col: '#8fb7a0' }, helix: { name: 'Helix Biotech', who: 'Dr. Voss', col: '#7fc8e8' }, hollow: { name: 'The Hollow', who: 'the Shepherd', col: '#b49ad6' } };
const RADIO_L = {
  morning: ["Good morning, survivors. Day {day}. The sky is the colour of old soup. Lovely.", "Day {day} and you're still breathing. Statistically, that's showing off.", "This is Dusk Radio, the only station left, which makes us number one. Day {day}.", "Weather for day {day}: cloudy, with a chance of teeth.",
    "Day {day}. Reminder: zombies can't climb fences. Probably. Nobody has checked twice.", "Rise and shine. The dead got up early, so you might as well.", "Day {day} traffic report: one highway, zero cars, several pedestrians. Do not offer them a lift.", "Morning. If you can hear this, your radio works. If you can't, well.",
    "Day {day}. Today's lucky number is however many of you are left. Keep it.", "Good morning. Breakfast is whatever didn't run away.",
    "Day {day}. Horoscope for everyone: avoid tall, quiet strangers who drool.", "Morning. Coffee ran out years ago. We are all just like this now.", "Day {day}. Dusk Radio's listener survey is in: both of you love the show.", "Up you get. That fence won't stare nervously at itself.",
    "Day {day}. Property values in your area are, frankly, incredible. No neighbours.", "Good morning. Today's word is 'perimeter'. Use it in a sentence. Then build one.", "Day {day}. Somebody out there is having a worse morning, and it's chewing on your gate.", "Morning news: still the apocalypse. Sport: running. Weather: outside.",
    "Day {day}. Fun fact: zombies never sleep in. Be more like... no, don't.", "Rise and shine. If the rooster's quiet, check on the rooster.", "Day {day}. This broadcast is brought to you by scrap. Scrap: it's what everything is made of now.", "Good morning. Check your boots for spiders and your yard for uncles.",
    "Day {day}. I had a dream the phones worked. It was mostly spam.", "Morning. Hydrate, stretch, and try not to get bitten. In that order."],
  dusk: ["Sun's going. Lock the gate, count your people, then count them again.", "Dusk Radio signing off. We're called that because this is when it gets bad.", "Night's coming. If something knocks, it is not the post.", "Dark soon. Fighters to the fence. Everyone else, pretend to be furniture.", "That's the sun done for today. Try to be here when it comes back.",
    "Evening. Tonight's film is 'Things At The Fence'. It's a long one.", "Sun's clocking off. The night shift is hungrier and has worse manners.", "Getting dark. Now's a bad time to remember you left the gate open.", "Bedtime story: once upon a time everyone stayed inside. The end.",
    "Dusk. If you've got a favourite weapon, go and stand near it."],
  level: ["Word on the road: the Haven hit level {n}. Somebody out there is actually organised.", "Level {n}! I'd send a cake, but I ate it. Years ago.", "The Haven is level {n} now. Bigger town, bigger target. Congratulations, I think.", "Level {n}. At this rate you'll have a parking problem by spring.", "Level {n}. Somebody tell the zombies you've gone upmarket.", "Level {n}! That's practically a town. Next you'll want a mayor, and then you'll be sorry.", "Hearing good things about the Haven. Level {n}. Do you do tours?", "Level {n}. The zombies have noticed too. They're your biggest fans."],
  trader: ["Trader on the highway, heading your way. Hide the good stuff. No, wait. Show the good stuff.", "A trader's coming. Prices are terrible, but so is everything."],
  guest: ["Somebody's walking up your road. Two legs, normal speed. Promising.", "Visitor on the highway. Walking, not shambling. I'd open the gate."],
  boss: ["Scouts say something big is leading tonight's crowd. Big as in 'bring friends'. 21:00.", "Bad news with a time on it: a boss comes with the horde at 21:00. Sharpen something."],
  convoy: ["A convoy rolled into the Haven with people and supplies. Be nice. They have a truck."],
  goal: ["Listener request:", "Free advice, worth every penny:", "If I were you, and I'm glad I'm not:", "Today's homework:"],
  note: ["New on the dial:", "Fresh gossip:", "Heard about this one?"],
  tip: ["Word is:", "A little bird says:", "Between you and me:"],
  tollRev: ["You took from the Kings. The Kings collect. See you very soon."], tollBack: ["Miss us? The Toll Kings are back on the highway. The toll went up."],
  foundryRev: ["You broke our furnace. We make hammers, you know. Lots of hammers."], foundryBack: ["The Foundry is lit again. We've been busy. You'll see."],
  foundrySab: ["Funny thing happened at your place last night. Terrible luck. Could happen again.", "Heard you had a rough night. We wouldn't know anything about that.", "Small towns have accidents. Smaller is safer. Think about it."],
  foundryJeal: ["People keep talking about the Haven. Fine. You've earned it. Don't let it go to your head.", "Word of the Haven reached our furnace floor. The lads are impressed. I'm merely interested."],
  foundryWar: ["Enough. The Foundry is coming to see how well your walls were welded.", "We asked nicely. Now we're asking with armour on."],
  foundryGift: ["Foundry here. A crate of steel is at your gate. Sister towns look after each other."],
  quarMeet: ["This is Quarantine Command. Stay in your homes. ...Wait. Somebody's actually out there? Hold position. We're sending a team."],
  quarDrop: ["Quarantine Command. Your numbers look clean. Supply drop at your gate. Don't make us regret it.", "Clean bill of health, Haven. Crate's at the gate. Wash your hands anyway."],
  quarWarn: ["Haven, your infection numbers are climbing. Fix it. This is the polite version of this call.", "Command to Haven: we count the sick. You have too many. Get them treated."],
  quarCordon: ["Haven is under cordon. Nobody leaves. Anyone who tries gets a very stern talking-to, followed by warning shots."],
  quarFire: ["Final notice, Haven. Infection is past the line. You have until tomorrow night, or we sterilise a building. Our choice of building."],
  quarBurn: ["We did warn you. Sterilisation complete. Sorry about the mess."], quarOk: ["Numbers are back under the line. Cordon lifted. Good work, Haven."],
  quarRev: ["You fired on soldiers. Captain Vance is on his way to discuss it."], quarBack: ["Quarantine Command is back on the air. New officers. Same rules."],
  quarGift: ["Safe Zone Haven, this is Command. Weekly crate is at your gate. Carry on."],
  helixMeet: ["Hello! Dr. Voss, Helix Biotech. We've had a look at your bite records. One of them is... interesting. We'd love a chat."],
  helixAsk: ["Helix again. Just a small blood sample. Barely a cupful. Science will thank you.", "Dr. Voss here. Our offer stands, and so does our van. It's parked quite close, actually."],
  helixTeam: ["We did ask nicely. A retrieval team is on its way. Please have our asset ready by the gate.", "Helix Asset Recovery is inbound. Nothing personal. It's in the contract you never signed."],
  helixTaken: ["Thank you for your cooperation. The asset is comfortable. Mostly."], helixStalk: ["A test subject seems to have left the lab. It has your friend's scent. We'd stay indoors for about three nights."],
  helixRev: ["That lab was expensive. Recovery teams are authorised to be less polite."], helixBack: ["Helix Biotech has reopened its regional office. We look forward to working on you. With you."],
  helixGift: ["Partner delivery from Helix: supplies and something from the lab. Side effects are unlikely."],
  hollowMeet: ["Shhh. Do you hear them at the fence? They are not angry. They are lonely. So are some of your people. We will be listening."],
  hollowWhisper: ["Someone in your town cried last night. We heard. We always hear.", "Unhappy people leave doors open. We like doors."],
  hollowNight: ["Tonight the flock walks with a shepherd. Leave the gate. It will be easier.", "We are bringing friends tonight. So many friends."],
  hollowRev: ["You burnt our chapel. The flock is very upset. The flock is also very large."], hollowBack: ["Did you think we were gone? We were only walking."],
  hollowAlpha: ["The Shepherd has called the Alpha. It leads the whole flock to you tonight. Be flattered."],
  greenRev: ["That was ours. We're coming to get it back, and we won't be bringing vegetables."], greenGift: ["Greenwater here. We left food and water at your gate. Don't thank us. Just don't raid us."],
};
const radioQ = []; let radioOn = null;
const rLine = (k, v = {}) => { const L = RADIO_L[k]; return L[Math.floor(Math.random() * L.length)].replace(/\{(\w+)\}/g, (_, n) => v[n] ?? ''); };
function radio(voice, text, o = {}) {   /* 3D.147 text can be a list of lines: they are spoken one after another on the same card */
  const lines = (Array.isArray(text) ? text : [text]).filter(Boolean); text = lines.join(' ');
  const V = RADIO_V[voice] || RADIO_V.dj; logEvent(`📻 ${V.name}: ${text}`, o.level || 'routine');
  if (typeof titleOn === 'undefined' || !titleOn) { (S.fm = S.fm || []).push({ d: S.day, h: S.hour, v: voice, t: text, ti: o.title || null }); if (S.fm.length > 60) S.fm.splice(0, S.fm.length - 60); }   /* 3D.387 Moth FM's old broadcasts */
  if (typeof document === 'undefined' || S.cut || titleOn) return; if (o.key && (radioQ.some((q) => q.key === o.key) || (radioOn && radioOn.key === o.key))) return;
  radioQ.push({ voice, text, lines, more: o.more || null, act: o.act || null, key: o.key || null, title: o.title || null, urgent: o.urgent || o.level === 'important' || o.level === 'critical' }); if (radioQ.length > 3) radioQ.shift(); radioNext();
}
/* 3D.221 (owner, 16 Nov rule, U23): nothing floats over an open menu. A radio message waits while a menu is open; one that is already
   playing when a menu opens is stopped, put back at the front of the queue and plays again from the start when the menu closes
   (it types out on a real-time clock, so hiding it would let it run on unseen). */
const menuOpenNow = () => { const p = $('infoPanel'); return !!(p && p.classList.contains('show')); };
function radioHold() {
  if (!radioOn) return; const c = radioOn, el = $('radioCard'); clearTimeout(radioNext.t); clearTimeout(radioNext.ty); radioOn = null;
  if (el) el.classList.remove('in', 'talk'); radioQ.unshift(c); if (radioQ.length > 3) radioQ.pop(); clearTimeout(radioNext.wt); radioNext.wt = setTimeout(radioNext, 800);
}
function radioNext() {
  if (!radioNext.mo && window.MutationObserver && $('infoPanel')) { radioNext.mo = new MutationObserver(() => { if (menuOpenNow()) radioHold(); }); radioNext.mo.observe($('infoPanel'), { attributes: true, attributeFilter: ['class'] }); }
  if (radioOn || !radioQ.length) return; const w = nStack('nBot'); if (!w) return; if (menuOpenNow() || cardOpen() || (!radioQ[0].urgent && fightOn())) { clearTimeout(radioNext.wt); radioNext.wt = setTimeout(radioNext, 800); return; }   /* 3D.159 the radio waits while a card is open, and ordinary chatter waits out a fight */ const c = radioQ.shift(), V = RADIO_V[c.voice] || RADIO_V.dj; radioOn = c; radioLast = c; radioBtn();
  let el = $('radioCard'); if (!el) { el = document.createElement('button'); el.id = 'radioCard'; w.appendChild(el); } else if (el.parentElement !== w) w.appendChild(el);
  if (phoneOn()) return radioLive(el, c, V);   /* 3D.349 */
  const tap = true;   /* 3D.159 the card shows 2 lines: a tap always opens the full words (or the action) */
  el.className = 'radioCard v-' + c.voice; el.style.setProperty('--rc', V.col);
  el.innerHTML = `<span class="rcI">${window.ZHIcons ? ZHIcons.svg('radio', 30) : '📻'}<i></i><i></i><i></i></span><span class="rcT"><small>${esc(V.name)} · ${esc(V.who)}</small><b></b></span>${tap ? '<span class="rcA">›</span>' : ''}<span class="rcX" role="button" aria-label="Close the radio message">✕</span>`;   /* 3D.224 (owner, 19 Nov, W126): the card stays until it is tapped away: the ✕ closes it, a tap on the card opens the full words */
  const close = () => { clearTimeout(radioNext.t); clearTimeout(radioNext.ty); el.classList.remove('in', 'talk'); radioOn = null; setTimeout(() => { if (!radioOn) radioNext(); }, 350); };
  el.querySelector('.rcX').onclick = (e) => { e.stopPropagation(); close(); };
  el.onclick = (e) => { e.stopPropagation(); close(); showEventPopup({ title: `📻 ${(c.title || V.name).toUpperCase()}`, text: c.more ? `${esc(c.text)}<br><br>${c.more}` : esc(c.text), buttons: c.act ? [{ label: 'Show me', rec: true, fn: c.act }, { label: 'OK' }] : undefined }); };   /* 3D.228 (owner, 19 Nov, bug): a tap always shows the full message; a message that points somewhere (the morning tip, the trader, a guest) gets a Show me button instead of jumping there unread */
  requestAnimationFrame(() => el.classList.add('in')); SFX('radio');
  /* 3D.147 owner: the words come out in order, as if someone is talking, not all at once. Each line types out word by word, a breath between lines */
  const box = el.querySelector('.rcT b'), lines = c.lines && c.lines.length ? c.lines : [c.text], quiet = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const done = () => { el.classList.remove('talk'); };   /* 3D.224 (W126): no timer; the message stays until it is tapped away (it used to close itself after 3 to 9 s) */
  if (quiet) { box.innerHTML = lines.map((l) => `<span class="rcL">${esc(l)}</span>`).join(' '); done(); return; }
  el.classList.add('talk');   /* each word has its own due time; a slow frame shows the late ones together instead of stretching the speech */
  const toks = []; let at = 380; lines.forEach((l, li) => { if (li) at += 520; String(l).split(/(\s+)/).forEach((w) => { if (!w) return; toks.push({ li, w, at }); if (!/\s/.test(w)) at += 40 + w.length * 28 + (/[,:;]$/.test(w) ? 160 : /[.!?]$/.test(w) ? 260 : 0); }); });
  const spans = [], t0 = performance.now(); let k = 0;
  const step = () => { if (radioOn !== c) return; const now = performance.now() - t0;
    while (k < toks.length && toks[k].at <= now) { const q = toks[k++]; if (!spans[q.li]) { if (q.li) box.appendChild(document.createTextNode(' ')); spans[q.li] = box.appendChild(Object.assign(document.createElement('span'), { className: 'rcL' })); } spans[q.li].appendChild(document.createTextNode(q.w)); }
    if (k >= toks.length) { done(); return; } radioNext.ty = setTimeout(step, 45); };
  radioNext.ty = setTimeout(step, 45);   /* a moment of static first */
}
/* 3D.159 the UX study: the night ends with ONE morning card (walkers stopped, damage, who is hurt, who was lost or arrived)
   instead of scattered messages. Facts first, the joke last. */
const allIds = () => S.sv.map((q) => q.id).concat(S.trip ? S.trip.members.map((m) => m.id) : [], S.sh && S.sh.units ? S.sh.units.map((m) => m.id) : []);   /* 3D.161 a squad out on a trip still lives here */
function nightStart() { S.nightLog = { day: S.day, kills: S.kills || 0, dmg: 0, ids: allIds(), fallen: (S.fallen || []).length, st: { food: S.food || 0, water: S.water || 0, wood: S.wood || 0, mat: S.mat || 0 }, h: [] }; }
/* 3D.481 bug B48: "Open the map" tapped the Explore button 0.2 s later, which did nothing if another card was in the way (seen during a fight).
   It now opens Explore itself, as soon as no card is showing (up to 20 s) */
function openMapSoon(n = 0) { const m = $('eventModal'); if ((m && m.innerHTML.trim()) || S.cut) { if (n < 100) setTimeout(() => openMapSoon(n + 1), 200); return; } showExplore(); }
function morningCard() {
  const L = S.nightLog; S.nightLog = null; if (!L || S.cut || titleOn) return;
  if (scDawn(() => morningCard())) { S.nightLog = L; return; }   /* W321: the four by the fire, then the card */
  const k = (S.kills || 0) - L.kills, lost = Math.max(0, (S.fallen || []).length - (L.fallen || 0));   /* 3D.161 play-test: squads coming home were counted as "Joined" and squads out as "Lost" */
  const joined = S.sv.filter((q) => !L.ids.includes(q.id)).map((q) => q.name), hurt = S.sv.filter((q) => q.hp < q.max * .6).map((q) => q.name);
  const dmgB = world.buildings.filter((b) => b.max && b.hp < b.max).length;
  const rows = [`🧟 Walkers stopped: ${k}`, `🏚 Buildings damaged: ${dmgB}${L.dmg ? ` (${L.dmg} damage)` : ''}`, `🩹 Hurt: ${hurt.length ? hurt.join(', ') : 'nobody'}`];
  if (lost) rows.push(`🕯 Lost: ${lost}`); if (joined.length) rows.push(`👋 Joined: ${joined.join(', ')}`);
  { const sad = S.sv.filter((q) => q.resident && (q.sat || 0) < 15).sort((a, b) => (a.sat || 0) - (b.sat || 0)); if (sad.length) rows.push(`💔 Unhappy: ${sad.slice(0, 2).map((q) => `${q.name} ${moodLine(q)}`).join('; ')}${sad.length > 2 ? ` and ${sad.length - 2} more` : ''}`); }   /* 3D.168 */
  const quip = lost ? 'We light a candle and get back to work.' : hurt.length ? 'Bandages first, breakfast second.' : dmgB ? 'Grab a hammer, the fence has opinions.' : k === 0 ? 'Quiet night. Suspiciously quiet. Enjoy it.' : 'Not a scratch. The coffee is still terrible.';   /* 3D.161 it said "Not a scratch" under a list of hurt people */
  memMorning(L, k, lost, joined);   /* 3D.392: the night's moments for Memories */
  const made = phoneOn() && madeIt(k);   /* 3D.407: the first morning, "You made it" first */
  if (phoneOn()) { showEventPopup({ title: 'Last night', report: morningReport(L, k, lost, joined, hurt, dmgB, quip), buttons: [{ label: made ? 'Open the map' : 'Good morning', rec: !!made, fn: made ? () => openMapSoon() : undefined }] }); memWeek(); return; }   /* 3D.381; 3D.392 a week's Memories after the report */
  showEventPopup({ title: `🌅 MORNING · DAY ${S.day}`, text: rows.map(esc).join('<br>') + `<br><br><i>${quip}</i>`, buttons: [{ label: 'Good morning' }] });
}
/* 3D.392 (W249, fun idea 11, Memories; owner, 23 Nov: "I like 1 to 6"; 27 Nov: "Yes ok push and next"): the town keeps its moments
   (S.mem: who joined, who was lost, each level, each Banner or new friends, the first of each building) and each night's kills (S.memN).
   Every seventh morning in the phone look, after the report, "Memories · Week N" plays like the phone's photo memories: a cover, one slide per
   moment (the person's picture or a big sign, the day, a line), the week's longest night, then the week in numbers; bars on top, it moves on
   by itself, tap right for next, left for back, ✕ to close. More → Memories plays any week again. */
function memAdd(k, t, sub, o) { S.mem = S.mem || []; S.mem.push(Object.assign({ d: S.day, k, t, s: sub || '' }, o || {})); if (S.mem.length > 160) S.mem.splice(0, S.mem.length - 160); }
function memMorning(L, k, lost, joined) {
  try { S.memN = S.memN || []; const best = Object.entries(L.by || {}).sort((a, b) => b[1] - a[1])[0]; S.memN.push({ d: L.day != null ? L.day : S.day - 1, k, id: best ? +best[0] : null, n: best ? best[1] : 0 }); if (S.memN.length > 60) S.memN.splice(0, S.memN.length - 60);
    for (const nm of joined) { const q = S.sv.find((x) => x.name === nm); memAdd('joined', `${nm} joined`, q ? q.job : '', { id: q ? q.id : null }); }
    for (const f of (S.fallen || []).slice(-lost)) if (lost) memAdd('lost', f.name, `${f.job || ''}${f.l ? ' · level ' + f.l : ''}`);
    S.memKinds = S.memKinds || null; const kinds = [...new Set(world.buildings.filter((b) => !b.burnt && !b.upg && DEFS[b.type]).map((b) => b.type))];
    if (S.memKinds) { for (const t of kinds) if (!S.memKinds.includes(t)) { S.memKinds.push(t); memAdd('build', `First ${DEFS[t].name}`, '', { b: t }); } } else S.memKinds = kinds;
  } catch (e) { /* never block the morning */ }
}
const MEM_ORDER = { level: 0, ally: 1, banner: 2, lost: 3, joined: 4, build: 5 };
function memSlides(w) {
  const a = (w - 1) * 7 + 1, z = w * 7, M = (S.mem || []).filter((m) => m.d >= a && m.d <= z), N = (S.memN || []).filter((x) => x.d >= a && x.d <= z);
  const pick = M.slice().sort((x, y) => (MEM_ORDER[x.k] ?? 9) - (MEM_ORDER[y.k] ?? 9) || x.d - y.d).slice(0, 7).sort((x, y) => x.d - y.d);
  const sl = [{ k: 'cover', t: `Week ${w}`, s: `Day ${a} to ${z}` }].concat(pick);
  const top = N.filter((x) => x.k > 0).sort((x, y) => y.k - x.k)[0]; if (top) { const q = top.id != null && S.sv.find((s) => s.id === top.id); sl.push({ k: 'night', d: top.d, t: `${top.k} put down in one night`, s: q ? `${q.name} got ${top.n} of them` : 'Everyone pitched in', id: q ? q.id : null }); }
  const kills = N.reduce((t, x) => t + (x.k || 0), 0), joined = M.filter((m) => m.k === 'joined').length;
  sl.push({ k: 'end', t: `Week ${w}`, s: '', rows: [[`${S.sv.length}`, 'people'], [`${world.buildings.filter((b) => !b.burnt).length}`, 'buildings'], [`${kills}`, 'put down'], [`${joined}`, 'joined']], joke: ['Same time next week. Bring snacks.', 'Nobody looked at the camera. Classic.', 'Filed under: we\'re still here.', 'Photos by whoever was holding the torch.'][w % 4] });
  return { w, sl };
}
function memWeek() { const w = Math.floor((S.day - 1) / 7); if (!phoneOn() || w < 1 || S.memShown === w) return; S.memShown = w; const W = memSlides(w); if (W.sl.length < 4) return; showEventPopup({ title: 'Memories', mem: W, buttons: [{ label: 'Close' }] }); }
const MEM_TINT = { cover: ['#4a82c8', '#2b4f80'], joined: ['#c75f80', '#7a3550'], lost: ['#5a5f6a', '#2c2f36'], level: ['#cf9a3d', '#7d5a1c'], ally: ['#4f9c5e', '#2b5a34'], banner: ['#cb7a42', '#7a4520'], build: ['#cb7a42', '#6e3f1d'], night: ['#3c4b7a', '#151b30'], end: ['#8373bd', '#3f3570'] };
const MEM_SIGN = { cover: 'town', level: 'town', build: 'build', joined: 'people', ally: 'moMsg', banner: 'explore', end: 'moMem' };
function memPic(x) {
  const q = x.id != null && S.sv.find((s) => s.id === x.id); if (q) return pplFace(q, 'mmFace');
  if (x.k === 'lost') return '<span class="mmSign mmCandle">🕯</span>'; if (x.k === 'night') return '<span class="mmSign">🌙</span>';
  return `<span class="mmTile">${appTile(MEM_SIGN[x.k] || 'town', 64)}</span>`;
}
function memSlide(x) {
  const t = MEM_TINT[x.k] || MEM_TINT.cover;
  return `<div class="mmS mmS_${x.k}" style="--m1:${t[0]};--m2:${t[1]}"><div class="mmPic">${memPic(x)}</div>${x.d ? `<div class="mmD">Day ${x.d}</div>` : '<div class="mmD">Memories</div>'}<div class="mmT">${esc(x.t)}</div>${x.s ? `<div class="mmSub">${esc(x.s)}</div>` : ''}`
    + (x.rows ? `<div class="mmRows">${x.rows.map(([n, l]) => `<div><b>${n}</b><small>${l}</small></div>`).join('')}</div>` : '') + (x.joke ? `<div class="mmJoke">${esc(x.joke)}</div>` : '') + '</div>';
}
function memPlay(m, W, close) {   /* the player, inside #eventModal */
  const n = W.sl.length; let i = 0, tm = null; m.classList.add('mmA');
  m.innerHTML = `<div class="mmBox" role="dialog"><div class="mmBars">${W.sl.map(() => '<i><b></b></i>').join('')}</div><button class="mmX" aria-label="Close"><svg viewBox="0 0 24 24" width="18" height="18" stroke="#fff" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="mmStage"></div><button class="mmL" aria-label="Back"></button><button class="mmR" aria-label="Next"></button><button class="act go mmDone">Done</button></div>`;
  const st = m.querySelector('.mmStage'), bars = [...m.querySelectorAll('.mmBars i')], done = m.querySelector('.mmDone');
  const end = () => { clearTimeout(tm); m.classList.remove('mmA'); close(); };
  const show = (k) => { i = Math.max(0, Math.min(n - 1, k)); clearTimeout(tm); st.innerHTML = memSlide(W.sl[i]); bars.forEach((b, j) => { b.className = j < i ? 'on' : j === i ? 'run' : ''; });
    done.style.display = i === n - 1 ? '' : 'none'; if (i < n - 1) tm = setTimeout(() => { if (!m.querySelector('.mmBox').dataset.hold) show(i + 1); }, 3400); };   /* data-hold: a check holds the slide */
  m.querySelector('.mmX').onclick = end; done.onclick = end; m.querySelector('.mmR').onclick = () => (i < n - 1 ? show(i + 1) : null); m.querySelector('.mmL').onclick = () => show(i - 1);
  show(0); SFX('chime');
}
function showMemories(back) {   /* More → Memories: every week kept, newest first. 3D.491 bug B58 (review of 13 Dec): "1 moments"; check: tests/run_tests.py memcount */
  endBuildMode(true); closeP(); const ch = `<i class="phChv">${phG('ch', 14)}</i>`, wk = Math.floor((S.day - 1) / 7), rows = [];
  for (let w = wk; w >= 1; w--) { const W = memSlides(w), mn = W.sl.length - 2; const first = W.sl.find((x) => x.id != null && S.sv.some((s) => s.id === x.id)); rows.push(`<div class="phR msRow mmRow" role="button" data-w="${w}">${first ? pplFace(S.sv.find((s) => s.id === first.id)) : `<span class="txAv" style="--txc:#8373bd">📷</span>`}<span class="tx"><b>Week ${w}</b><small>Day ${(w - 1) * 7 + 1} to ${w * 7} · ${mn} moment${mn === 1 ? '' : 's'}</small></span>${ch}</div>`); }
  const thisW = (S.mem || []).filter((m) => m.d > wk * 7).length;
  $('ib').innerHTML = `<div class="phSet msSheet">${rows.length ? `<div class="phCard">${rows.join('')}</div>` : ''}<div class="phFootN">${rows.length ? '' : 'Your first week plays on the morning of day 8. '}This week so far: ${thisW} moment${thisW === 1 ? '' : 's'}.</div></div>`;
  $('ib').querySelectorAll('.mmRow').forEach((r) => { r.onclick = () => { closeP(); showEventPopup({ title: 'Memories', mem: memSlides(+r.dataset.w), buttons: [{ label: 'Close' }] }); }; });
  showPanel('Memories', back || null); if (back) $('pBack').dataset.t = 'More';
}
/* 3D.381 (W249, fun idea 9, "Yesterday at the Haven"): in the phone look the morning card is a short report like the phone's weekly screen-time
   report: how many were put down, large, with a bar for each hour of the night; then one line for each thing that matters (hurt, lost, joined,
   damaged, unhappy: only when there are any, the names on a tap), the stock overnight as signs and numbers, who put down the most, and the joke
   last in small grey. Same facts as the old card. */
function morningReport(L, k, lost, joined, hurt, dmgB, quip) {
  const h = (L.h || []).slice(), per = h.map((v, i) => Math.max(0, v - (i ? h[i - 1] : L.kills))), mx = Math.max(1, ...per), sv = (id) => S.sv.find((q) => q.id === +id);
  const bars = per.length ? `<div class="rpBars">${per.map((v, i) => `<i style="height:${v ? Math.max(6, Math.round(v / mx * 100)) : 2}%" title="${(20 + i) % 24}:00 · ${v}"></i>`).join('')}</div><div class="rpAx"><span>20:00</span><span>00:00</span><span>06:00</span></div>` : '';
  const row = (ic, t, v, dt, cls) => `<div class="phR rpR${dt ? ' rpT' : ''}" ${dt ? 'role="button"' : ''}><span class="rpI">${ic}</span><span class="tx"><b>${t}</b>${dt ? `<small class="dt">${esc(dt)}</small>` : ''}</span><span class="v ${cls || ''}">${v}</span></div>`;
  const sad = S.sv.filter((q) => q.resident && (q.sat || 0) < 15);
  let rows = (hurt.length ? row('🩹', 'Hurt', hurt.length, hurt.join(', '), 'bad') : '') + (lost ? row('🕯', 'Lost', lost, '', 'bad') : '') + (joined.length ? row('👋', 'Joined', joined.length, joined.join(', '), 'good') : '')
    + (dmgB ? row('🏚', 'Damaged', `${dmgB} building${dmgB > 1 ? 's' : ''}`, '', 'bad') : '') + (sad.length ? row('💔', 'Unhappy', sad.length, sad.map((q) => q.name).join(', '), 'bad') : '');
  if (!rows) rows = row('✓', 'Everyone safe', '', '', 'good');
  const st = L.st, d = st ? [['food', '🍖'], ['water', '💧'], ['wood', '🪵'], ['mat', '⚙']].map(([key, ic]) => [ic, Math.round((S[key] || 0) - (st[key] || 0))]).filter(([, v]) => v) : [];
  const best = Object.entries(L.by || {}).map(([id, n]) => [sv(id), n]).filter(([q]) => q).sort((a, b) => b[1] - a[1])[0];
  return `<div class="rpHd">Haven report · Day ${S.day}</div><div class="rpT1">Last night</div><div class="rpBig"><b>${k}</b> put down</div>${bars}`
    + `<div class="phCard">${rows}</div>`
    + (d.length ? `<div class="phSec">Stock overnight</div><div class="phCard"><div class="phR rpSt">${d.map(([ic, v]) => `<span class="${v > 0 ? 'good' : 'bad'}">${ic} ${v > 0 ? '+' : '−'}${Math.abs(v)}</span>`).join('')}</div></div>` : '')
    + (best ? `<div class="phSec">Most put down</div><div class="phCard"><div class="phR tall rpBest">${pplFace(best[0])}<span class="tx"><b>${esc(best[0].name)}</b><small>${esc(best[0].job)}</small></span><span class="v">${best[1]}</span></div></div>` : '')
    + `<div class="rpQ">${esc(quip)}</div>`;
}
let radioLast = null;
/* 3D.349 (owner, 24 Nov, W270: "Yes on the radio. It will show up like an iPhone radio"): in the phone look a radio message no longer types out on
   a card. A slim "now playing" capsule shows who is on air (the station, the speaker, moving bars) while the message would be spoken, then goes;
   the radio button keeps a lime dot until it is heard. A tap on the capsule or the button opens the words. */
let radioUnread = null;
function radioOpen(c) {
  const V = RADIO_V[c.voice] || RADIO_V.dj; radioUnread = null; radioDot();
  if (phoneOn()) { showFM(c); return; }
  showEventPopup({ title: `📻 ${(c.title || V.name).toUpperCase()}`, text: `<span class="rcWho">${esc(V.who)}</span>` + (c.more ? `${esc(c.text)}<br><br>${c.more}` : esc(c.text)), buttons: c.act ? [{ label: 'Show me', rec: true, fn: c.act }, { label: 'OK' }] : undefined });
}
/* 3D.387 (W249, fun idea 4; owner, 23 Nov: "I like 1 to 6"; 26 Nov: "Next"): Moth FM, the radio as a station. In the phone look the radio button,
   the now-playing capsule and More → Moth FM open a sheet: a Now playing card (the station, who speaks, moving bars, the words coming in sentence
   by sentence, Show me when the message has a place), then every earlier broadcast like a podcast's episodes, grouped by day, newest first;
   a tap plays one again in the card. S.fm keeps the last 60 (saved with the town). */
const FM_SPLIT = (t) => String(t).split(/(?<=[.!?…"”])\s+(?=[A-Z"“'(])/).filter(Boolean);
function showFM(c, back) {
  endBuildMode(true); closeP(); const L = (S.fm || []).slice().reverse(); c = c || (L[0] ? { voice: L[0].v, text: L[0].t, title: L[0].ti } : null);
  const day = (d) => d === S.day ? 'Today' : d === S.day - 1 ? 'Yesterday' : `Day ${d}`, hh = (h) => String(Math.floor(h)).padStart(2, '0') + ':00';
  let now = '<div class="phCard fmNow"><div class="phR fmEmpty">Nothing on air yet</div></div>';
  if (c) { const V = RADIO_V[c.voice] || RADIO_V.dj;
    now = `<div class="fmNow" style="--rc:${V.col}"><div class="fmSt"><span class="fmI">${window.ZHIcons ? ZHIcons.svg('radio', 26) : '📻'}</span><span class="fmW"><small>Now playing · ${esc(c.title || V.name)}</small><b>${esc(V.who)}</b></span><span class="rcEq"><i></i><i></i><i></i><i></i></span></div>`
      + `<div class="fmWords">${FM_SPLIT(c.text).map((x, i) => `<p style="animation-delay:${(i * .9).toFixed(1)}s">${esc(x)}</p>`).join('')}</div>${c.more ? `<div class="fmMore">${c.more}</div>` : ''}${c.act ? '<button class="act go fmGo" id="fmGo">Show me</button>' : ''}</div>`; }
  const rows = L.filter((e) => !c || e.t !== c.text).slice(0, 40); let list = '', g = null;
  rows.forEach((e, i) => { const V = RADIO_V[e.v] || RADIO_V.dj, k = day(e.d); if (k !== g) { list += `${g ? '</div>' : ''}<div class="phSec">${k}</div><div class="phCard">`; g = k; }
    list += `<div class="phR fmRow" role="button" data-i="${i}"><i class="fmDot" style="background:${V.col}"></i><span class="tx"><b>${esc(V.who)}</b><small>${esc(e.t)}</small></span><span class="v">${hh(e.h)}</span></div>`; });
  if (g) list += '</div>';
  $('ib').innerHTML = `<div class="phSet fmSheet">${now}${list}</div>`;
  if (c && c.act) $('fmGo').onclick = () => { closeP(); c.act(); };
  $('ib').querySelectorAll('.fmRow').forEach((r) => { r.onclick = () => { const e = rows[+r.dataset.i]; SFX('radio'); showFM({ voice: e.v, text: e.t, title: e.ti }, back); }; });
  showPanel('Moth FM', back || null);
}
function radioDot() { const b = $('radioBtn'); if (b) b.classList.toggle('unread', !!radioUnread); }
function radioLive(el, c, V) {
  el.className = 'radioCard rcLive v-' + c.voice; el.style.setProperty('--rc', V.col);
  el.innerHTML = `<span class="rcI">${window.ZHIcons ? ZHIcons.svg('radio', 22) : '📻'}</span><span class="rcT"><small>${esc(V.name)}</small><b>${esc(V.who)}</b></span><span class="rcEq"><i></i><i></i><i></i><i></i></span>`;
  const words = String(c.text).split(/\s+/).length, ms = Math.max(4000, Math.min(12000, 900 + words * 260));
  const close = (open) => { clearTimeout(radioNext.t); el.classList.remove('in', 'talk'); radioOn = null; if (!open) { radioUnread = c; radioDot(); } setTimeout(() => { if (!radioOn) radioNext(); }, 350); };
  el.onclick = (e) => { e.stopPropagation(); close(true); radioOpen(c); };
  requestAnimationFrame(() => el.classList.add('in', 'talk')); SFX('radio'); radioNext.t = setTimeout(() => { if (radioOn === c) close(false); }, ms);
}
const fightOn = () => S.z.some((z) => z.hp > 0 && !z.human && z.target && z.mode !== 'zleave');
function radioBtn() {   /* 3D.159 a small radio under the ⚠ button: plays the DJ's last message again */
  if (typeof document === 'undefined') return; const w = $('world'); if (!w || !radioLast) return; let b = $('radioBtn');
  if (!b) { b = document.createElement('button'); b.id = 'radioBtn'; b.className = 'alertBtn radioBtn'; b.title = 'Play the last radio message again'; b.innerHTML = `<span class="abI">${window.ZHIcons ? ZHIcons.svg('radio', 28) : '📻'}</span>`; w.appendChild(b);
    b.onclick = (e) => { e.stopPropagation(); if (phoneOn()) { const c = radioOn || radioUnread || radioLast; if (!c) return; if (radioOn) { clearTimeout(radioNext.t); const el = $('radioCard'); if (el) el.classList.remove('in', 'talk'); radioOn = null; } radioOpen(c); return; } if (radioOn || !radioLast) return; radioQ.unshift({ ...radioLast, urgent: true, key: null }); radioNext(); }; }
  b.style.display = 'flex'; alertHub();
}
const DUSK_1 = ["...if anybody's still out there: they come when it gets dark. Get behind a wall. Stay quiet.", "This is Dusk Radio. If your phone says DuskNet, that's my mast. It carries texts, and it carries me. That's about all it does.", "I'll be here all night. I'm always here all night."];
/* 3D.490 bug B57 (review of 13 Dec): Moth read "Word is: rain Collector has no Farmer: change someone's profession." The tip's first letter was
   lower-cased, a building's or a person's name too, and the tip's own colon followed the lead-in's. A name keeps its capital; the tip's colons
   become full stops. Check: tests/run_tests.py radiotip */
function radioTip(text) { let s = String(text).trim().replace(/[.:]+$/, '');
  const proper = Object.values(DEFS).some((d) => d && d.name && s.startsWith(d.name)) || S.sv.some((q) => s.startsWith(q.name + ' ') || s.startsWith(q.name + "'"));
  if (!proper) s = s.charAt(0).toLowerCase() + s.slice(1);
  return s.replace(/:\s+(\S)/g, (m, c) => '. ' + c.toUpperCase()) + '.'; }
function radioHour() {   /* the morning show (08:00) and the sign-off at dusk (19:00) */
  if (S.hour === 8 && S.day > 1) { const t = OPTS.advisor && !S.introOff ? advisorTips()[0] : null; radio('dj', rLine('morning', { day: S.day }) + (t ? ` ${rLine('tip')} ${radioTip(t.text)}` : ''), { key: 'morning', act: t && t.act ? t.act : null }); }
  if (S.hour === 19) radio('dj', S.day === 1 ? DUSK_1 : rLine('dusk'), { key: 'dusk' });   /* day 1: the signal at dusk, the approved words (22-STORY-TEXTS.md, Day 1, step 5) */
}
/* 3D.159 owner (UI check: the radio, the speech line and the top notifications overlapped): two layers that stack their messages instead of
   each one sitting at its own fixed spot. nTop hangs under the Mission / Day row (the small news, newest on top, two at a time);
   nBot sits on the tab bar (the radio card, then the speech line and the requests above it), so they push each other up and never overlap. */
function cardOpen() { try { return modalOpen && !($('eventModal') || {}).classList?.contains('live'); } catch (e) { return false; } }
function nStack(id) {
  if (typeof document === 'undefined') return null; let e = $(id); if (e) return e; const w = $('world'), fx = $('fx'); if (!w || !fx) return null;
  e = document.createElement('div'); e.id = id; e.className = 'nStack';
  if (id === 'nTop') fx.appendChild(e); else { w.appendChild(e); for (const k of ['requestBox', 'say']) { const c = $(k); if (c) e.appendChild(c); } }
  return e;
}
function say(t, log = false) { nStack('nBot'); if (log) logEvent(t, 'important'); const e = $('say'); e.textContent = t; e.style.opacity = 1; clearTimeout(say.t); say.t = setTimeout(() => (e.style.opacity = 0), 1700); document.body.classList.add('sayOn'); clearTimeout(say.t2); const off = () => { if (+getComputedStyle(e).opacity > .05) { say.t2 = setTimeout(off, 150); return; } document.body.classList.remove('sayOn'); }; say.t2 = setTimeout(off, 2000); }   /* 3D.499: sayOn keeps the Search pill off the line while it shows and fades; 3D.502: it waits until the line has really faded (a busy phone could run the timers before the fade) */
function screenToast(t, log) { note('important', t, log ? { log } : {}); }
function renownGain(n, why = '') { if (!isFinite(n)) n = 0; if (!isFinite(S.ren)) S.ren = 0; S.ren += n; const el = $('ren'); if (el) { el.parentElement.classList.remove('renFlash'); void el.offsetWidth; el.parentElement.classList.add('renFlash'); } note(n >= 5 ? 'important' : 'routine', `★ RENOWN +${n}${why ? ' · ' + why : ''}`); ui(); }   /* V2.34: small gains only flash the Renown wheel and go to the log */
