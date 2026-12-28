/* ---------------- Personality, step 1: who they are, on the card (owner, 20 Dec: "add personalities", "Add more personality", then "Yes, start with step 1 now") ----------------
   Design: docs/project/53-SURVIVOR-BEHAVIOUR.md, "Daily life and personalities". Step 1 changes what the card shows, not how anyone plays:
   - five dials (Nerve, Drive, Social, Heart, Outlook), each low (-1), middle (0) or high (1); most people stand out on one or two;
   - a sleep type (early bird, regular, night owl); one or two habits; two likes and one dislike.
   Made once from the name and id (same person every time, same town for every seed of the balance bot), saved as s.pers.
   Today's trait sets the matching dial or habit (Brave = steady, Cautious = jumpy, Hard-working = hard-working, Loner = private,
   Night Owl = night owl, Caring / Big Eater / Scrounger = habits), and a newcomer's line ("Afraid of the dark") becomes its habit.
   The founders and Denny are set by hand from the story (09-STORY: Leader Marcus, Thinker Amy, Fighter Lena, Farmer Ben; 45: Denny). */
const PDIALS = [
  { k: 'nerve', name: 'Nerve', lo: 'Jumpy', hi: 'Steady' },
  { k: 'drive', name: 'Drive', lo: 'Easy-going', hi: 'Hard-working' },
  { k: 'social', name: 'Social', lo: 'Private', hi: 'Outgoing' },
  { k: 'heart', name: 'Heart', lo: 'Tight-fisted', hi: 'Big-hearted' },
  { k: 'outlook', name: 'Outlook', lo: 'Gloomy', hi: 'Cheerful' },
];
const PSLEEP = { early: 'Early bird', regular: 'Regular sleeper', owl: 'Night owl' };
const HABITS = {
  hums: { icon: '🎶', name: 'Hums while working' }, jokes: { icon: '🤡', name: 'Tells terrible jokes' }, dark: { icon: '🕯️', name: 'Afraid of the dark' },
  notes: { icon: '📓', name: 'Writes everything down' }, animals: { icon: '🐔', name: 'Talks to the animals' }, green: { icon: '🌱', name: 'Green thumb' },
  tinker: { icon: '🔧', name: 'Tinkerer' }, light: { icon: '👂', name: 'Light sleeper' }, heavy: { icon: '😴', name: 'Heavy sleeper' },
  neat: { icon: '🧹', name: 'Neat freak' }, messy: { icon: '🧦', name: 'Messy' }, sweet: { icon: '🍬', name: 'Sweet tooth' },
  lucky: { icon: '🍀', name: 'Superstitious' }, stories: { icon: '🔥', name: 'Storyteller' }, worry: { icon: '😟', name: 'Worrier' },
  books: { icon: '📚', name: 'Bookworm' }, caps: { icon: '🧢', name: 'Collects bottle caps' }, cook: { icon: '🍳', name: 'Keen cook' },
  radio: { icon: '📻', name: 'Keeps the radio on' }, boots: { icon: '🥾', name: 'Sleeps with boots on' },
  caring: { icon: '❤️', name: 'Caring', trait: 'caring' }, eater: { icon: '🥕', name: 'Big eater', trait: 'eater' }, scrounger: { icon: '🔍', name: 'Scrounger', trait: 'scrounger' },
};
const HABIT_PICK = Object.keys(HABITS).filter((k) => !HABITS[k].trait);
const LIKES = { fire: ['🔥', 'the campfire'], rain: ['🌧️', 'rain'], radio: ['📻', 'the radio'], music: ['🎶', 'music'], cooking: ['🍳', 'cooking'], dogs: ['🐕', 'dogs'],
  quiet: ['🤫', 'peace and quiet'], crowds: ['👥', 'a crowd'], farm: ['🌾', 'the farm'], tinker: ['🔧', 'tinkering'], cards: ['🃏', 'card games'], stories: ['📖', 'stories'],
  sunrise: ['🌅', 'sunrise'], watch: ['🌙', 'night watch'], outside: ['🌲', 'working outside'], sweets: ['🍬', 'anything sweet'] };
const LIKE_KEYS = Object.keys(LIKES);
const QUIRK_HABIT = { 'Afraid of the dark': 'dark', 'Hums while working': 'hums', 'Tells terrible jokes': 'jokes', 'Writes everything down': 'notes', 'Talks to the chickens': 'animals',
  'Collects bottle caps': 'caps', 'Cannot cook, will not stop trying': 'cook', 'Sleeps with boots on': 'boots' };
const PERS_STORY = {   /* hand-set from the story; at most a few stand-out dials each */
  Marcus: { d: { nerve: 1, heart: 1, outlook: 1 }, sleep: 'early', habits: ['stories', 'radio'], likes: ['fire', 'radio'], dislike: 'quiet' },
  Amy: { d: { drive: 1, social: -1, outlook: -1 }, sleep: 'regular', habits: ['caring', 'notes'], likes: ['quiet', 'stories'], dislike: 'crowds' },
  Lena: { d: { nerve: 1, social: -1 }, sleep: 'owl', habits: ['scrounger', 'light'], likes: ['watch', 'outside'], dislike: 'crowds' },
  Ben: { d: { drive: 1, outlook: 1 }, sleep: 'early', habits: ['green', 'animals'], likes: ['farm', 'sunrise'], dislike: 'rain' },
  'Denny Marsh': { d: { heart: 1, outlook: 1, social: 1 }, sleep: 'early', habits: ['cook', 'radio'], likes: ['cooking', 'radio'], dislike: 'quiet' },
};
function persHash(s, salt) { let h = 2166136261 >>> 0; for (const c of salt + ':' + String(s.name) + ':' + (s.id || 0)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16; return h >>> 0; }   /* a final mix, so the low bits are fair */
function makePers(s) {
  const st = (s.founder && PERS_STORY[s.founder]) || (s.denny || /^Denny( Marsh)?$/.test(s.name) ? PERS_STORY['Denny Marsh'] : null);
  if (st) return { d: { nerve: 0, drive: 0, social: 0, heart: 0, outlook: 0, ...st.d }, sleep: st.sleep, habits: [...st.habits], likes: [...st.likes], dislike: st.dislike, v: 1 };
  const r = (salt, n) => persHash(s, salt) % n, d = { nerve: 0, drive: 0, social: 0, heart: 0, outlook: 0 };
  /* one or two dials stand out (two in three people have two) */
  const keys = PDIALS.map((x) => x.k), a = keys[r('d1', 5)], rest = keys.filter((k) => k !== a), b = r('n', 3) ? rest[r('d2', 4)] : null;
  d[a] = r('s1', 2) ? 1 : -1; if (b) d[b] = r('s2', 2) ? 1 : -1;
  let sleep = ['early', 'regular', 'regular', 'owl'][r('sl', 4)];
  const habits = [];
  /* today's trait sets its dial or habit */
  const T = s.trait;
  if (T === 'brave') d.nerve = 1; else if (T === 'cautious') d.nerve = -1; else if (T === 'diligent') d.drive = 1; else if (T === 'loner') d.social = -1; else if (T === 'owl') sleep = 'owl';
  else if (T === 'caring') { habits.push('caring'); d.heart = 1; } else if (T === 'eater') habits.push('eater'); else if (T === 'scrounger') habits.push('scrounger');
  /* a newcomer's line becomes a habit */
  if (s.quirk && QUIRK_HABIT[s.quirk]) habits.push(QUIRK_HABIT[s.quirk]);
  if (s.quirk === 'Up before dawn, every day') sleep = 'early';
  if (habits.includes('light') || habits.includes('boots')) { const i = habits.indexOf('heavy'); if (i >= 0) habits.splice(i, 1); }
  const clash = { light: 'heavy', heavy: 'light', neat: 'messy', messy: 'neat' };
  for (let k = 0; habits.length < (r('hn', 3) ? 1 : 2) + (habits.length && HABITS[habits[0]].trait ? 1 : 0) && k < 9; k++) { const h = HABIT_PICK[r('h' + k, HABIT_PICK.length)]; if (!habits.includes(h) && !habits.includes(clash[h])) habits.push(h); }
  const likes = []; for (let k = 0; likes.length < 2 && k < 12; k++) { const l = LIKE_KEYS[r('l' + k, LIKE_KEYS.length)]; if (!likes.includes(l)) likes.push(l); }
  let dislike = null; for (let k = 0; !dislike && k < 12; k++) { const l = LIKE_KEYS[r('x' + k, LIKE_KEYS.length)]; if (!likes.includes(l)) dislike = l; }
  const swap = (x, y) => { if (dislike === x && !likes.includes(y)) dislike = y; };   /* an outgoing person doesn't hate a crowd; a private one doesn't love one */
  if (d.social === 1) swap('crowds', 'quiet'); if (d.social === -1 && likes.includes('crowds') && !likes.includes('quiet') && dislike !== 'quiet') likes[likes.indexOf('crowds')] = 'quiet';
  return { d, sleep, habits: habits.slice(0, 3), likes, dislike, v: 1 };
}
function persOf(s) { if (!s) return null; if (!s.pers || !s.pers.d) s.pers = ((s.parents || []).length && !s.founder && persFromParents(s)) || makePers(s); return s.pers; }
const persWord = (k, v) => { const x = PDIALS.find((q) => q.k === k); return !x || !v ? '' : v > 0 ? x.hi : x.lo; };
/* the card's line: up to three words, only what stands out (round 2 of the polish: no more on a phone) */
function persWords(s) {
  const p = persOf(s); if (!p) return []; const w = PDIALS.filter((x) => p.d[x.k]).map((x) => persWord(x.k, p.d[x.k]));
  if (p.sleep !== 'regular') w.push(PSLEEP[p.sleep]); return w.slice(0, 3);
}
const persLine = (s) => persWords(s).join(' · ');
const habitIcons = (s) => (persOf(s).habits || []).map((h) => (HABITS[h] ? HABITS[h].icon : '')).join('');
/* the About tab's Personality section (phone): only the dials that stand out, the sleep type, habits, likes and the dislike.
   Today's trait keeps its effects; they are told on the row it now lives on (Brave on Nerve, Night Owl on the sleep row, Caring on its habit). */
const TRAIT_HOME = { brave: 'nerve', cautious: 'nerve', diligent: 'drive', loner: 'social', owl: 'sleep', caring: 'h:caring', eater: 'h:eater', scrounger: 'h:scrounger' };
function persHtml(u, tall, row) {
  const p = persOf(u), t = TRAITS[u.trait], home = TRAIT_HOME[u.trait], fx = t ? '✔ ' + traitGood(u) + '<br>✖ ' + t.bad : '';
  const sub = (key) => (home === key ? fx : '');
  let h = '';
  for (const x of PDIALS) if (p.d[x.k]) h += sub(x.k) ? tall('', `${x.name}: ${persWord(x.k, p.d[x.k])}`, sub(x.k)) : row(x.name, persWord(x.k, p.d[x.k]));
  h += sub('sleep') ? tall('', `Sleep: ${PSLEEP[p.sleep]}`, sub('sleep')) : row('Sleep', PSLEEP[p.sleep]);
  for (const k of p.habits) { const hb = HABITS[k]; if (hb) h += tall(hb.icon, hb.name, sub('h:' + k)); }
  h += row('Likes', p.likes.map((k) => LIKES[k][0] + ' ' + LIKES[k][1]).join(', '));
  if (p.dislike) h += row('Dislikes', LIKES[p.dislike][0] + ' ' + LIKES[p.dislike][1]);
  for (const c of p.chg || []) h += tall('🌱', c.t, 'Day ' + c.d);
  if (grieving(u)) h += tall('🕯️', 'Quieter since losing ' + p.grief.n, 'For about two weeks');
  if (p.kid) h += row('Takes after', 'Both parents');
  return `<div class="phSec">Personality</div><div class="phCard">${h}</div>` + storyHtml(u, tall);
}
/* Personality step 2: own clocks (study "Survivor behaviour", design section; owner, 20 Dec: "Yes, start with step 1 now", then "add more work").
   Early birds wake from 5:00 and work 6-11 / 12-17; night owls stay up past midnight, wake about 7:00 and work 8-13 / 14-19; everyone else as before.
   Offsets move a shift, never lengthen it, so output is the same. Only after the camp tutorial (day 2 on, camp built); window.ZH_CLOCK = 0 turns it off. */
const clockOn = () => !S.campAt && (S.day || 1) >= 2 && window.ZH_CLOCK !== 0;
const p35 = () => clockOn() && window.ZH_P35 !== 0;   /* steps 3 to 5 alone off (window.ZH_P35 = 0), for A/B runs */
const sleepOf = (s) => (clockOn() && s && s.name ? persOf(s).sleep : 'regular');
const shiftOff = (s) => (window.ZH_NOSHIFT ? 0 : { early: -1, owl: 1 }[sleepOf(s)] || 0);
const myShifts = (s) => { const o = s ? shiftOff(s) : 0; return o ? shifts().map(([a, b]) => [Math.max(5, a + o), Math.min(19, b + o)]) : shifts(); };
const myShiftNow = (s) => myShifts(s).find(([a, b]) => S.hour >= a && S.hour < b);
function clockWake(s) { const t = sleepOf(s), k = (s.id * 263) % 1500; return t === 'early' ? -1000 + (k % 700) : t === 'owl' ? 600 + (k % 700) : k - 500; }   /* ticks after 6:00: early 5:00-5:42, regular 5:30-7:00, owl 6:36-7:18 (later than 7:18 cost small towns their daylight gathering; level 3 tests, 20 Dec) */
const nightAlert = () => S.day === S.nextBoss || S.bossOn != null || activeZ() >= 8;   /* a boss night or a crowd at the walls: nobody turns in early */
function bedBar(s) {   /* how tired before bed at night (the old rule when clocks are off) */
  const t = sleepOf(s) === 'early' && nightAlert() ? 'regular' : sleepOf(s), late = S.hour >= 22 || S.hour < 5, j = (s.id * 7) % 12;
  if (t === 'early' && !window.ZH_EARLYBED) return 35 - (S.hour >= 21 || S.hour < 5 ? 40 : 0) + j;   /* early birds turn in from 21:00 (from 20:00 cost small towns building time: level 3 runs, 20 Dec) */
  if (t === 'owl') return clockOn() ? (S.hour < 5 ? 15 : S.hour >= 23 ? 80 : 100) + j : 60 - (late ? 30 : 0) + j;   /* owls stay up until about midnight to 1:00 */
  return (hasT(s, 'owl') ? 60 : 35) - (late ? 30 : 0) + j;
}
function wakeText(s) { const m = Math.round(Math.max(0, 6 * 60 + wakeOff(s) * .06)), h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60 / 15) * 15; return `${h}:${String(mm).padStart(2, '0')}`; }
function napNow(s) {   /* one short nap a day in their own bed, when really tired by day and off shift */
  if (!clockOn() || isNight() || s.napDay === S.day || s.fatigue < 65 || urgentNeed(s) === 'Hungry' || urgentNeed(s) === 'Thirsty' || zInTown()) return false;
  const bed = bedFor(s); if (!bed || facilityUsers(bed) >= useCap(bed)) return false;
  s.napDay = S.day; s.facility = bed; s.mode = 'goFacility'; s.stateTicks = 9999; s.dest = null; s.path = null; s.why = `Worn out: a short nap at the ${DEFS[bed.type].name}`; emote(s, '🥱', 90); return true;
}
/* Personality step 3: personality in what they do (same study; owner, 20 Dec: "they should react like human", "add more work").
   Small, visible effects; nothing here gives orders, and everything shows as a bubble or a mood reason on the card.
   - Drive: hard-working people work 5% better and need more before leaving a shift; easy-going ones the reverse.
   - Mood and work: very happy (♥ 80+) +3%, unhappy (under 30) -5%. Habits on the right job: Green thumb on a farm +10%, Tinkerer at scrap or power +5%, Writes everything down at research +10%.
   - Social: outgoing people start more chats and go to the fire; private ones less (unless they like the fire).
   - Outlook: cheerful people's mood comes back faster, gloomy ones' drifts down a little.
   - Likes and dislikes: a like met gives a little mood each hour, a dislike costs a little (reason on the card: "likes the campfire").
   - Habits you can see: humming at work (🎶, workmates cheer up a little), the worrier fretting when food or water is short (😟),
     jokes at the fire (🤡: cheerful people laugh, gloomy ones groan), the storyteller drawing a crowd (friendships grow faster),
     notes in free time (📓), early birds watching the sunrise (🌅). */
const dl = (s, k) => (clockOn() && s && s.name ? (k === 'outlook' && grieving(s) ? -1 : persOf(s).d[k] || 0) : 0);
const hasH = (s, h) => clockOn() && s && s.name && persOf(s).habits.includes(h);
const famAt = (s) => (s && s.post && DEFS[s.post.type] ? DEFS[s.post.type].fam : '');
function persWork(s) {
  if (!p35() || !s || !s.name) return 0; const f = famAt(s), sat = s.sat || 0;
  return dl(s, 'drive') * .05 + (sat >= 80 ? .03 : sat < 30 ? -.05 : 0) + (hasH(s, 'green') && (f === 'farm' || f === 'greenhouse') ? .1 : 0)
    + (hasH(s, 'tinker') && ['scrap', 'power', 'pump', 'fuel', 'ammo'].includes(f) ? .05 : 0) + (hasH(s, 'notes') && f === 'research' ? .1 : 0) + (likesJob(s, s.job) && s.post ? .05 : 0);
}
const persDrive = (s) => (p35() ? 1 + dl(s, 'drive') * .08 : 1);   /* how much it takes to walk off the job */
const persSocial = (s) => (p35() ? 1 + dl(s, 'social') * .5 : 1);   /* chat chance */
const persFireOk = (s) => { if (!p35()) return true; const p = persOf(s); if (p.likes.includes('fire')) return true; if (p.sleep === 'early' && S.hour >= 20) return false; return dl(s, 'social') >= 0 || rnd() < .4; };
const LIKE_ON = {   /* is this like met right now? */
  fire: (s) => s.mode === 'campfire', rain: () => !!(S.weather && S.weather.kind.startsWith('rain')), radio: () => world.buildings.some((b) => isT(b, 'radio') && !b.burnt),
  music: (s) => S.sv.some((q) => q !== s && hasH(q, 'hums') && q.mode === 'work' && dist(q.w, s.w) < 5), cooking: (s) => famAt(s) === 'kitchen' && s.mode === 'work',
  dogs: (s) => !!(s.pet && s.pet.kind === 'dog') || S.sv.some((q) => q.pet && q.pet.kind === 'dog' && dist(q.w, s.w) < 4),
  quiet: (s) => !isNight() && S.sv.filter((q) => q !== s && q.w && dist(q.w, s.w) < 5).length <= 1, crowds: (s) => S.sv.filter((q) => q !== s && q.w && dist(q.w, s.w) < 5).length >= 5,
  farm: (s) => ['farm', 'greenhouse'].includes(famAt(s)) && s.mode === 'work', tinker: (s) => ['scrap', 'power', 'pump', 'fuel', 'ammo', 'research'].includes(famAt(s)) && s.mode === 'work',
  cards: (s) => s.mode === 'chat' || !!s.talk, stories: (s) => s.mode === 'campfire' && S.sv.some((q) => q !== s && q.mode === 'campfire' && hasH(q, 'stories')),
  sunrise: (s) => S.hour === 6 && !s.sleeping, watch: (s) => isNight() && s.purpose === 'post', outside: (s) => s.post && OPEN_AIR.has(s.post.type) && s.mode === 'work',
  sweets: () => !!S.trader,
};
const LIKE_HATE = { crowds: (s) => S.sv.filter((q) => q !== s && q.w && dist(q.w, s.w) < 4).length >= 6, quiet: (s) => !isNight() && S.sv.filter((q) => q !== s && q.w && dist(q.w, s.w) < 6).length === 0 };   /* a dislike bites a little harder to trigger */
const persMood = (s, v, why) => { s.sat = Math.max(0, Math.min(100, (s.sat || 0) + v)); moodAdd(s, v, why); };
function persHour() {   /* once a game hour */
  if (!p35()) return; if (S.hour % 24 === 6) persDawn(); persSocialHour(); const lowFood = (() => { try { const r = rationNeed(); return S.food < r.f * 1.2 || S.water < r.w * 1.2; } catch (e) { return false; } })();
  for (const s of S.sv) { if (!s.w || s.hp <= 0 || ['away', 'down', 'hospital', 'errand'].includes(s.mode) || s.sleeping) continue; const p = persOf(s);
    for (const k of p.likes) if (LIKE_ON[k] && LIKE_ON[k](s)) { persMood(s, .5, 'likes ' + LIKES[k][1]); if (rnd() < .3) emote(s, LIKES[k][0], 80); }
    if (p.dislike && (LIKE_HATE[p.dislike] || LIKE_ON[p.dislike])(s)) { persMood(s, -.3, 'dislikes ' + LIKES[p.dislike][1]); if (rnd() < .25) emote(s, '😒', 80); }
    const o = dl(s, 'outlook'); if (o > 0 && s.sat < 70) persMood(s, .3, 'cheerful'); if (o < 0 && s.sat > 50) persMood(s, -.1, 'gloomy');
    if (p.habits.includes('hums') && s.mode === 'work') { if (rnd() < .5) emote(s, '🎶', 90); for (const q of S.sv) if (q !== s && q.w && q.mode === 'work' && dist(q.w, s.w) < 4) persMood(q, .2, s.name + "'s humming"); }
    if (p.habits.includes('worry') && lowFood) { persMood(s, -.5, 'worrying about supplies'); if (rnd() < .4) emote(s, '😟', 90); }
    if (p.habits.includes('jokes') && s.mode === 'campfire') { emote(s, '🤡', 90); for (const q of S.sv) if (q !== s && q.mode === 'campfire') { const qo = dl(q, 'outlook'); if (qo > 0) { persMood(q, .5, s.name + "'s jokes"); emote(q, '😂', 70); } else if (qo < 0) { persMood(q, -.3, s.name + "'s jokes"); emote(q, '🙄', 70); } } }
    if (p.habits.includes('stories') && s.mode === 'campfire') { emote(s, '🔥', 90); for (const q of S.sv) if (q !== s && q.mode === 'campfire') addBond(s, q, 1); }
    if (p.habits.includes('notes') && ['free', 'wait'].includes(s.mode) && rnd() < .4) emote(s, '📓', 90);
    if (p.habits.includes('books') && ['free', 'wait'].includes(s.mode) && rnd() < .4) emote(s, '📚', 90);
    if (p.sleep === 'early' && S.hour === 6 && rnd() < .5) emote(s, '🌅', 90);
  }
}
/* Personality step 4: getting along (same study). Funny, not grim: nobody fights, nobody leaves over it.
   - Friends faster: a like in common, or the same Social and Outlook, makes bonds grow 30% faster; a clashing pair 30% slower.
   - Meals with friends: a hungry or thirsty person prefers the spot where a friend is already eating.
   - Clashes: a neat freak and a messy one, a joker and a worrier, a hummer and a light sleeper. Now and then (at most once in
     three days per pair) they bicker in two lines, sulk until morning (no chats between them) and make up at breakfast.
   - Greeting newcomers: on a newcomer's first day an outgoing or big-hearted resident comes over to say hello (👋, a first bond). */
const CLASH = [['neat', 'messy'], ['jokes', 'worry'], ['hums', 'light']];
const ARGUE = {
  'neat-messy': [['Why is there a wrench in the cooking pot?', "Oh, that's where I left it!"], ['Can you please put your things away?', 'Why? I know where everything is!'], ["Is that a sock on the stove?", "It's only drying! It's clean!"]],
  'jokes-worry': [["Why did the zombie cross the road?", "Please, not today. I'm not in the mood."], ["Knock knock.", "If it's a walker, I'm not answering."], ["Cheer up, it could be worse!", "Don't say that, you'll jinx it."]],
  'hums-light': [['Do you have to hum in the middle of the night?', "Sorry, I didn't know I was doing it."], ["That's the fourth time you've hummed that song today.", "It's a good song!"], ['Your humming kept me up all night.', 'Really? I thought it was relaxing!']],
};
const MAKEUP = [["Sorry about yesterday.", "It's fine. I've already forgotten about it."], ['I made you some tea. Are we still friends?', '...Yeah. Of course we are.'], ["We good?", "We're good."]];
const clashOf = (a, b) => { if (!clockOn() || !a || !b) return null; const A = persOf(a).habits, B = persOf(b).habits; for (const [x, y] of CLASH) if ((A.includes(x) && B.includes(y)) || (A.includes(y) && B.includes(x))) return x + '-' + y; return null; };
function persBondMul(a, b) {
  if (!p35() || !a || !b || !a.name || !b.name) return 1; if (clashOf(a, b)) return .7; const P = persOf(a), Q = persOf(b);
  return P.likes.some((k) => Q.likes.includes(k)) || ((P.d.social || 0) === (Q.d.social || 0) && (P.d.outlook || 0) === (Q.d.outlook || 0)) ? 1.3 : 1;
}
const sulking = (a, b) => !!(a && b && ((a.sulk && a.sulk.w === b.id && a.sulk.t > tick) || (b.sulk && b.sulk.w === a.id && b.sulk.t > tick)));
function friendHere(s, b) { if (!p35() || !s.rel) return false; return S.sv.some((q) => q !== s && (q.facility === b) && ['useFacility', 'goFacility'].includes(q.mode) && (s.rel[q.id] || 0) >= BOND.friend); }
const freeNow = (q) => ['free', 'wait'].includes(q.mode) && !q.purpose && !q.chatWith && !q.sleeping && !insideBuilding(q);
function persSay(a, b, pair) {   /* a two-line exchange through the chat code: they walk up to each other and talk in turn */
  const mid = { x: (a.w.x + b.w.x) / 2, y: (a.w.y + b.w.y) / 2 };
  for (const [x, y, side] of [[a, b, -1], [b, a, 1]]) { x.mode = 'chat'; x.chatWith = y; x.chatLines = pair; x.chatTxt = 'talk'; x.chatStep = side < 0 ? 0 : 1; x.chatT = side < 0 ? 30 : 75; x.dest = chatSpot(x, { x: mid.x + side * .32, y: mid.y + side * .12 }); x.path = null; x.stateTicks = 900; x.purpose = null; x.why = `Talking with ${y.name}`; }
}
function persSocialHour() {
  if (!clockOn() || isNight()) return;
  for (const s of S.sv) { if (!s.w || s.hp <= 0 || ['away', 'down', 'hospital', 'errand'].includes(s.mode) || s.sleeping) continue;
    /* make up at breakfast */
    if (s.sulk && S.hour >= 6 && s.sulk.d < S.day) { const q = S.sv.find((x) => x.id === s.sulk.w); if (S.hour >= 11 || !q || !q.w || q.hp <= 0) { s.sulk = null; if (q && q.sulk && q.sulk.w === s.id) q.sulk = null; continue; } if (freeNow(s) && freeNow(q)) { s.sulk = null; if (q.sulk && q.sulk.w === s.id) q.sulk = null; persSay(s, q, MAKEUP[Math.floor(rnd() * MAKEUP.length)]); emote(s, '🤝', 90); } continue; }
    /* bicker */
    if (!s.sulk && rnd() < .25) { const q = freeNow(s) && S.sv.find((x) => x !== s && x.w && x.hp > 0 && freeNow(x) && !x.sulk && dist(x.w, s.w) < 6 && clashOf(s, x)); const k = q && clashOf(s, q);
      if (q && k) { s.argued ||= {}; if ((s.argued[q.id] || -9) <= S.day - 3) { s.argued[q.id] = S.day; (q.argued ||= {})[s.id] = S.day; const L = ARGUE[k], first = { 'neat-messy': 'neat', 'jokes-worry': 'jokes', 'hums-light': 'light' }[k], s1 = persOf(s).habits.includes(first) ? s : q; persSay(s1, s1 === s ? q : s, L[Math.floor(rnd() * L.length)]);   /* the neat one, the joker or the light sleeper starts it */
        s.sulk = { w: q.id, d: S.day, t: tick + 24000 }; q.sulk = { w: s.id, d: S.day, t: tick + 24000 }; emote(q, '😤', 100); const b = bondOf(s, q); s.rel ||= {}; q.rel ||= {}; s.rel[q.id] = q.rel[s.id] = Math.max(0, b - 6);   /* the talk itself gives +3 back */
        persMood(s, -1, 'a fight with ' + q.name); persMood(q, -1, 'a fight with ' + s.name); } } }
    /* greet a newcomer */
    if (!s.greeted && !s.founder && (s.daysHere || 0) < 1 && S.day > 1) { const g = S.sv.filter((q) => q !== s && q.w && q.hp > 0 && !q.sleeping && (q.daysHere || 0) >= 1 && freeNow(q) && freeNow(s) && ((persOf(q).d.social || 0) > 0 || (persOf(q).d.heart || 0) > 0) && !((S.wary || 0) > S.day && (persOf(q).d.heart || 0) <= 0)).sort((x, y) => dist(x.w, s.w) - dist(y.w, s.w))[0];
      if (g) { s.greeted = 1; emote(g, '👋', 110); addBond(g, s, 6); persMood(s, 2, g.name + ' said hello'); persSay(g, s, [`Welcome. I'm ${g.name}. Shout if you need anything.`, 'Thanks. Really.']); } }
  }
}
/* Personality step 5: people change, slowly (same study). The card says why.
   - Hardened: a jumpy person who lives through five nights of fighting becomes middling ("Hardened: five hard nights").
   - Opened up: a private person with three close friends becomes middling ("Opened up: three close friends").
   - A loss: someone whose partner or close friend dies is quieter (gloomy) for about two weeks, then comes back.
   - Children who grow up take each dial from one parent or the other, the sleep type of one, and a habit of their own. */
const grieving = (s) => !!(s && s.pers && s.pers.grief && s.pers.grief.until > S.day);
function persLoss(q, s) {   /* from bondsOnDeath, before the bonds are cleared */
  if (!q || !s || q === s || !q.name) return; const v = bondOf(q, s); if (q.partner !== s.id && v < BOND.close) return;
  persOf(q).grief = { n: s.name, until: S.day + 14 }; story(q, `Lost ${s.name}`, 5, `${fn1(q)} lost ${fn1(s)}.`);
}
const persChg = (s, k, txt) => { const p = persOf(s); p.chg ||= []; if (p.chg.some((c) => c.k === k)) return false; p.chg.push({ k, t: txt, d: S.day }); if (p.chg.length > 4) p.chg.shift(); return true; };
function persDawn() {   /* 6:00 */
  hbDawn();
  const fought = S.barkFought === S.day || S.barkFought === S.day - 1;
  for (const s of S.sv) { if (!s.name || s.hp <= 0 || s.mode === 'away') continue; const p = persOf(s);
    if (fought) p.hard = (p.hard || 0) + 1;
    if (p.d.nerve === -1 && (p.hard || 0) >= 5 && persChg(s, 'hard', 'Hardened: five hard nights')) { p.d.nerve = 0; note('routine', `${s.name} isn't as jumpy anymore: five hard nights.`, { at: s.w, float: '🌱 HARDENED', col: '#b6f0ff' }); }
    if (p.d.social === -1) { const close = Object.entries(s.rel || {}).filter(([id, v]) => v >= BOND.close && S.sv.some((q) => q.id === +id)).length; if (close >= 3 && persChg(s, 'open', 'Opened up: three close friends')) { p.d.social = 0; note('routine', `${s.name} has opened up: three close friends.`, { at: s.w, float: '🌱 OPENED UP', col: '#b6f0ff' }); } }
    if (p.grief && p.grief.until <= S.day) { const n = p.grief.n; p.grief = null; if (p.d.outlook > 0) note('routine', `${s.name} is smiling again. They still talk about ${n}.`, { at: s.w }); }
  }
}
function persFromParents(s) {   /* a grown child: each dial from one parent or the other */
  const P = (s.parents || []).map((id) => S.sv.find((q) => q.id === id)).filter(Boolean); if (!P.length) return null;
  const r = (salt, n) => persHash(s, salt) % n, d = {}; for (const x of PDIALS) d[x.k] = persOf(P[r('p' + x.k, P.length)]).d[x.k] || 0;
  const own = makePers({ ...s, parents: null }); return { ...own, d, sleep: persOf(P[r('psl', P.length)]).sleep, habits: own.habits.slice(0, 1), v: 1, kid: 1 };
}
/* More of the design (overnight run, 20 Dec): a job they like, fear of the dark, the morning after a hard night. */
const LIKE_JOB = { farm: ['Farmer'], cooking: ['Cook'], tinker: ['Mechanic', 'Engineer'], watch: ['Guard', 'Police Officer'], outside: ['Scavenger', 'Farmer'] };
const HABIT_JOB = { green: ['Farmer'], cook: ['Cook'], tinker: ['Mechanic'], caring: ['Medic'], notes: ['Engineer'], books: ['Engineer'], animals: ['Farmer'] };
function likesJob(u, j) { if (!u || !u.name) return false; const p = persOf(u); return p.likes.some((k) => (LIKE_JOB[k] || []).includes(j)) || p.habits.some((h) => (HABIT_JOB[h] || []).includes(j)); }
function persStayIn(s) {   /* a reason not to go out gathering right now, or null */
  if (!p35()) return null;
  if (hasH(s, 'dark') && S.hour >= 18) return 'Afraid of the dark: not going out after 18:00';
  if (dl(s, 'nerve') < 0 && S.hour < 12 && (S.barkFought === S.day || S.barkFought === S.day - 1)) return 'Shaken after last night: staying close until noon';
  return null;
}
function persSkip(s) {   /* very unhappy (♥ under 15): may skip one shift, at most once in two days, only while the game runs; the card says why and what helps */
  if (!p35() || !onShift(s) || (s.sat || 0) >= 15 || (s.skipD ?? -9) > S.day - 2 || (s.noWork && s.noWork.t > tick)) return false;
  const sh = myShiftNow(s); if (!sh || S.hour !== sh[0]) return false;
  s.skipD = S.day; s.noWork = { b: s.post, t: tick + (sh[1] - S.hour) * 1000 }; s.why = 'Too low to work this shift (♥ under 15): a friend, a House of their own or the campfire would help'; emote(s, '😞', 120); return true;
}
window.ZH_PERS = { persSkip, likesJob, persStayIn, persDawn, persLoss, grieving, persFromParents, clashOf, persBondMul, persSocialHour, persWork, persHour, persDrive, persSocial, persOf, clockOn, sleepOf, myShifts, bedBar, wakeText };   /* for checks and the balance census */
