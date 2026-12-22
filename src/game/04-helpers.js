/* ---------------- helpers ---------------- */
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/* speed study (20 Dec): farOff(a, b, r) is true only when a point a exists and is r or more away from b on one axis, so dist(a, b) >= r for sure
   (Math.hypot is never less than the larger gap). The zombies' survivor scans skip such a survivor before reading anything else about them:
   the same survivors pass, at a fraction of the cost (300 zombies x 33 people a tick). */
const farOff = (a, b, r) => !!a && !(a.x - b.x < r && a.x - b.x > -r && a.y - b.y < r && a.y - b.y > -r);
const tileOf = (w) => ({ x: Math.max(0, Math.min(COLS - 1, Math.floor(w.x))), y: Math.max(0, Math.min(ROWS - 1, Math.floor(w.y))) });
const tc = (x, y) => ({ x: x + .5, y: y + .5 });
const rnd = () => Math.random();
/* ======================= 3D.135 RADIO CALLS (owner: tips and news read like a monotone; make them a radio call, funny or at least interesting) =======================
   radio(voice, text, { more, act, key }): a small card slides in above the tab bar with a named voice and one short line.
   Tap it for the details (more = text for a card, act = a function), or let it fade. One at a time, queued (3 at most), every call goes to the event log.
   Voices: dj = Dusk Radio (tips, level-ups, the morning show), toll = the Toll Kings (threats), green = Greenwater Commune (friendly news). */
const RADIO_V = { dj: { name: 'Dusk Radio', get who() { return mothNamed() ? 'DJ Moth' : 'the radio man'; }, col: '#f2b84a' }, toll: { name: 'Toll Kings', who: 'the Collector', col: '#e8584a' }, green: { name: 'Greenwater', who: 'Sister June', col: '#7fd35a' }, foundry: { name: 'The Foundry', who: 'Forgemaster Hale', col: '#c9a36a' },
  quar: { name: 'Quarantine Command', who: 'Major Okafor', col: '#8fb7a0' }, helix: { name: 'Helix Biotech', who: 'Dr. Voss', col: '#7fc8e8' }, hollow: { name: 'The Hollow', who: 'the Shepherd', col: '#b49ad6' } };
/* MOTHN (owner, 20 Dec: "Name at level 5, confession at 15"; story audit item 10): the radio man has no name until he gives it on a morning show
   at level 5 (S.moth.n, the day). Until then the card says "the radio man" and the app is Dusk Radio; from then DJ Moth and Moth FM. At level 15,
   on a morning that is not a boss day, he owns up to Forever Fresh Radio (S.moth.c, the day; 22-STORY-TEXTS.md "The radio man owns up", line 2
   without "My name's Moth", which he said at level 5), and Lena and Marcus answer in town (SCENES.mothOwn). Between, now and then a slip at dusk
   (S.moth.sl, the level of the last one). Check: tests/run_tests.py mothname */
const mothNamed = () => !!(typeof S !== 'undefined' && S && S.moth && S.moth.n);
const fmName = () => mothNamed() ? 'Moth FM' : 'Dusk Radio';
const MOTH_NAME = ["Morning, whoever's out there. Day {day}. A caller asked me yesterday what my name is. Nobody has asked me that in a long time.", "It's Moth. Call me Moth. That's all you're getting for now."];
const MOTH_OWN = ["Somebody asked what I did before all this. I've been ducking that one for a year.", "This was Forever Fresh Radio. I read their ads. Every hour, on the hour. That was me. That was Moth.", "I never ate the stuff. I worked nights and ate at the station. My wife had the free crates. She's out on the hill now with the rest of them. I can see her from my window."];
const MOTH_SLIP = ["Brought to you by Forev... by nobody. Sorry. Shut your gates, everyone.", "Hm hm hmm. Sorry. Old song. Get inside, all of you.", "Caller wants to know what I did before. Next caller. Is your gate shut?"];
function mothHour() {   /* from radioHour: true when the morning show or the dusk sign-off was his own story */
  const M = S.moth || (S.moth = {}), lv = S.lvl || 1;
  if (S.hour === 8 && S.day > 1 && lv >= 5 && !M.n) { M.n = S.day; radio('dj', MOTH_NAME.map((l) => l.replace('{day}', S.day)), { key: 'morning', title: 'Dusk Radio' }); return true; }
  if (S.hour === 8 && lv >= 15 && M.n && M.n < S.day && !M.c && !bossNear()) { M.c = S.day; radio('dj', MOTH_OWN, { key: 'morning', level: 'important', title: 'Moth FM' }); return true; }
  if (S.hour === 19 && S.day > 1 && lv >= 5 && lv < 15 && M.n && M.n < S.day && (M.sl || 0) < lv && rnd() < .3) { M.sl = lv; radio('dj', MOTH_SLIP[(lv - 5) % MOTH_SLIP.length], { key: 'dusk' }); return true; }
  return false;
}
const RADIO_L = {   /* W136 (owner, 19 Nov: approved; built 16 Dec in the dialogue pass): the radio man's lines from 09-STORY.md section 12, a man talking to people he can't see */
  morning: ["Morning, whoever's out there. Day {day}. I hope you're safe. Here's what I've got for you today.", "Day {day}. If you can hear this, you made it through the night. Good. Let's keep it that way.", "Good morning, survivors, wherever you are. This is Dusk Radio, day {day}. Still on the air.", "Day {day}. Some info for anyone out there: clouds coming in from the west. Keep your rain barrels open.", "Morning. A caller by the river says the dead can't climb fences. So build one, if you haven't.", "Day {day}. Whoever's listening: count your people before breakfast. Then eat something.", "Morning, everyone. The highway's quiet today, just a few walkers. If you're travelling, go now.", "Day {day}. If this is your first time hearing me: hello. You're not alone out there.", "Good morning. A tip from a listener: walls first, then food, then sleep. Day {day}. Let's go.", "Day {day}. Breakfast here was crackers again. I hope yours is better. I hope you've got some.", "Morning. Something leaned on my fence all night. It's gone now. I hope your night was quieter.", "Day {day}. If you've got a fighter, keep them near the gate this morning. Stragglers about.", "Morning, all. Somebody wrote in to say this show keeps them going. It keeps me going too. Thank you.", "Day {day}. Go and check your fence. Nothing's wrong. It just helps to look.", "Good morning, survivors. Day {day}. If you lost someone last night, I'm sorry. Look after who's left.", "Morning. Word from a caller in the hills: a gate holds better than a fence. Worth the scrap.", "Day {day}. Something's chewing on somebody's gate out there this morning. Have a look at yours.", "Morning. Good news: you're still alive. Bad news: it's still the end of the world. Stay safe out there.", "Day {day}. The dead don't sleep. You have to. Take turns on watch and get some rest.", "Morning. If you've got a radio, you've got a friend. That's me. Day {day}.", "Day {day}. If you're heading out today, pick up any scrap you see. You always end up needing it.", "Good morning. Shake your boots out before you put them on. Learned that one the hard way.", "Day {day}. Drink some water, eat something, and try not to get bitten. That's the whole plan.", "Morning, whoever's out there. I don't know your names, but I'm glad you're listening."],
  dusk: ["Sun's going down, folks. Wherever you are, shut the gate and count everyone.", "That's the day. Whoever's out there: get inside, stay together. I'll be on all night.", "Getting dark. If something knocks tonight, don't answer it. Stay safe out there.", 'Evening. Get your fighters to the fence, and get everyone else indoors.', "That's the sun gone. I hope I hear from you in the morning. I mean it.", "Evening, all. They're gathering at the bottom of my hill. Probably near you too. Stay close.", "Night's coming. Look after each other out there. That's all I've got tonight.", "Last call, whoever's listening: is your gate shut? Go and look. I'll wait.", "Nights are when they come. Keep a light low, keep a weapon close, keep your people near.", "Goodnight, survivors. If you can't sleep, I'm here. Leave the radio on."],
  level: ["Callers keep telling me about a camp off the north-east highway. Level {n} now, they say. Good for you, whoever you are.", "Word is there's a camp out there that's reached level {n}. If that's you: well done. Really.", "Level {n}, I'm told. A bigger town is a bigger target. Keep those walls up.", "Somebody out there just reached level {n}. More people sleeping safe tonight. That's what it's all for.", "Level {n}. If you're the folks by the highway: you're giving the rest of us hope.", "News from the highway: a camp at level {n}. That's practically a town. Next you'll want a mayor.", "Folks keep asking me if that highway camp is real. Level {n} now. I tell them yes.", "Level {n}, whoever you are. The dead will have noticed too. Stay sharp."],
  trader: ["Some info for anyone near the highway: there's a trader heading your way. Prices will be terrible. Have a look anyway.", "A trader's on the road toward you. Be polite: they're the only shop for miles."],
  guest: ["Whoever's by the highway: someone's walking up your road. Walking properly, not shuffling. I'd open the gate.", "A living person on the road, heading your way. Go and say hello. We need all the friends we can get."],
  boss: ["Listen, everyone. Scouts say something big is leading tonight's crowd. It'll reach the walls at 21:00. Please be ready.", "I don't like reading this one. A boss is coming with tonight's horde, 21:00. Heal up and stay together."],
  convoy: ["A convoy just reached a camp by the highway, people and supplies. Be kind to them. It's been a long road."],
  goal: ["Whoever's out there, here's what I'd do next:", "A tip for anyone just starting out:", "If I were running a camp:", "A little job for today:"],
  note: ["Some info for the survivors out there:", "Callers are warning about this one:", "Heads up, everyone:"],
  tip: ["Some info for the survivors out there:", "A listener sent this in:", "Something I've learned:"],
  tollRev: ["you took from the Kings. the Kings collect. see you real soon 👑"], tollBack: ["miss us? we're back on the highway. the toll went up"],
  foundryRev: ["You broke our furnace. We make hammers. We have a lot of hammers."], foundryBack: ["The furnace is lit again. We've been busy. You'll see."],
  foundrySab: ["Heard you had a bad night. Terrible luck. Could happen again.", "Rough night at your place? We wouldn't know anything about that.", "Small towns have accidents all the time. It'd be a shame if you had another one."],
  foundryJeal: ["People keep talking about the Haven. Fine. You earned it. Don't let it go to your head.", "The lads on the furnace floor keep talking about you. They're impressed. I'm watching."],
  foundryWar: ["That's enough. We're coming to see how strong your walls really are.", "We asked nicely. Next time we ask in armour."],
  foundryGift: ["Crate of steel at your gate. Sister towns look after each other."],
  quarMeet: ["This is Quarantine Command. All civilians are to stay indoors. ...Wait. Somebody's out there? Hold your position. We're sending a team."],
  quarDrop: ["Quarantine Command to Haven. Your numbers are clean. Supply crate at your gate.", "Clean bill of health, Haven. Crate's at the gate. Wash your hands anyway."],
  quarWarn: ["Command to Haven. Your infection numbers are going up. Treat your sick. We're asking nicely, for now.", "Command to Haven. We count the sick. You have too many. Get them treated."],
  quarCordon: ["Command to Haven. You are under cordon. Nobody leaves. Anyone who tries will be turned back. Firmly."],
  quarFire: ["Final notice, Haven. Infection is over the line. Bring it down by tomorrow night, or we burn one of your buildings. We choose which."],
  quarBurn: ["We warned you, Haven. One building sterilised. Get your numbers down."], quarOk: ["Command to Haven. Numbers are back under the line. Cordon lifted. Good work."],
  quarRev: ["You fired on soldiers, Haven. Captain Vance is on his way to discuss it."], quarBack: ["Quarantine Command is back on the air. New officers. Same rules."],
  quarGift: ["Command to Safe Zone Haven. Weekly crate is at your gate. Carry on."],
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
  greenRev: ["You took what was ours. We're coming to get it back, and we won't be bringing vegetables."], greenGift: ["June here 🌿 We left some food and water at your gate. Don't thank us. Just eat it."],
};
const radioQ = []; let radioOn = null;
const rLine = (k, v = {}) => { const L = RADIO_L[k]; return L[Math.floor(Math.random() * L.length)].replace(/\{(\w+)\}/g, (_, n) => v[n] ?? ''); };
/* 3D.571 a zombie's picture on a card: while its model's file is still loading the picture is left empty (ZPIC_NONE) and drawn as soon as the file is in, never the old repainted survivor */
const ZPIC_NONE = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function zPicLater(mk, draw) { const Z = window.ZH3D; if (!Z || !Z.zWhen) return; const fix = () => { for (const im of document.querySelectorAll(`img[data-zpic="${mk}"]`)) if (im.src === ZPIC_NONE) { const u = draw(im); if (u) im.src = u; } };
  Z.zWhen(mk).then(() => { fix(); for (const t of [1, 3, 8, 20, 60]) setTimeout(fix, t * 1000); }).catch(() => {}); }   /* again over the next minute: a card still waiting in line is drawn when it opens */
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
  const quip = lost ? 'We light a candle and get back to work.' : hurt.length ? 'Bandages first, breakfast second.' : dmgB ? "Grab a hammer, we've got things to fix." : k === 0 ? 'Quiet night. Suspiciously quiet. Enjoy it.' : 'Not a scratch on anyone. The tea is still terrible.';   /* 3D.161 it said "Not a scratch" under a list of hurt people */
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
  const st = L.st, d = st ? [['food', '🥕'], ['water', '💧'], ['wood', '🪵'], ['mat', '⚙']].map(([key, ic]) => [ic, Math.round((S[key] || 0) - (st[key] || 0))]).filter(([, v]) => v) : [];
  const best = Object.entries(L.by || {}).map(([id, n]) => [sv(id), n]).filter(([q]) => q).sort((a, b) => b[1] - a[1])[0];
  return `<div class="rpHd">Haven report · Day ${S.day}</div><div class="rpT1">Last night</div><div class="rpBig"><b>${k}</b> put down</div>${bars}`
    + storyNightHtml() + `<div class="phCard">${rows}</div>`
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
  showPanel(fmName(), back || null);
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
  if (mothHour()) return;   /* MOTHN */
  if (S.hour === 8 && S.day > 1) { const t = OPTS.advisor && !S.introOff ? advisorTips()[0] : null; radio('dj', rLine('morning', { day: S.day }) + (t ? ` ${rLine('tip')} ${radioTip(t.text)}` : ''), { key: 'morning', act: t && t.act ? t.act : null }); }
  if (S.hour === 19) radio('dj', S.day === 1 ? DUSK_1 : rLine('dusk'), { key: 'dusk' });   /* day 1: the signal at dusk, the approved words (22-STORY-TEXTS.md, Day 1, step 5) */
}
/* 3D.159 owner (UI check: the radio, the speech line and the top notifications overlapped): two layers that stack their messages instead of
   each one sitting at its own fixed spot. nTop hangs under the Mission / Day row (the small news, newest on top, two at a time);
   nBot sits on the tab bar (the radio card, then the speech line and the requests above it), so they push each other up and never overlap. */
/* 3D.562 (owner, 17 Dec: "We should ask for the player's name also. All the game text will then address to the play'ers name where appropriate"):
   the name typed when the phone is picked up (OPTS.me). In a line, {, me} is ", Sam" (or nothing when no name was given), {me} is "Sam". */
const meName = () => { try { return String((OPTS && OPTS.me) || '').trim().slice(0, 18); } catch (e) { return ''; } };
const meSub = (t) => (typeof t === 'string' && t.indexOf('{') >= 0 ? t.replace(/\{([^{}]*?)me([^{}]*?)\}/g, (m, a, b) => { const n = meName(); return n ? a + n + b : ''; }) : t);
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
