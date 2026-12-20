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
function persOf(s) { if (!s) return null; if (!s.pers || !s.pers.d) s.pers = makePers(s); return s.pers; }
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
  return `<div class="phSec">Personality</div><div class="phCard">${h}</div>`;
}
