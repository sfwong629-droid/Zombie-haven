/* ---- the Event log in few words ----
   25 Dec (Sik Fai: "Too much text in the game"; the drawing 5-event-log.jpg: "Yes, build it"): a row of the phone's Event log is a sign and a few words. The same news about
   several people is one row; a tap shows the full lines, as they were written. S.log keeps the full lines, so old saves read the same way. A line no rule knows shows its first
   sentence. Check: tools/qa/log_short_check.js */
const LOG_IC = { Food: '🥕', Water: '💧', Wood: '🪵', Scrap: '⚙️', Stone: '🪨' };
const logList = (a, many = 'people') => (a.length === 1 ? a[0] : a.length === 2 ? `${a[0]} and ${a[1]}` : `${a.length} ${many}`);
const logWho = (words) => ({ names: 1, one: (m) => m[1], say: (a) => `${logList(a)} ${words}` });
/* [what the line looks like, sign, how it reads, key, whole day]. "How it reads" is a text ($1 = the first part), a function of the match, or { one, say }: who or what each line
   is about, and the words for all of them together (names: a tap on three or more people lists just their names). Lines with the same key are one row: in the same hour, the whole day with a 1 at the end,
   or with a 2 while they keep coming (no more than two hours apart), so that old trouble is not told as new. A key without { one, say } shows the newest line. */
const LOG_RULES = [
  [/^(.+) is dying of thirst$/, '💧', logWho('dying of thirst'), 'thirst', 2],
  [/^(.+) is starving$/, '🥕', logWho('starving'), 'starve', 2],
  [/^Out of (food|water): rations/, '⚠️', { one: (m) => m[1], say: (a) => 'Out of ' + [...a].sort().join(' and ') }, 'rations'],
  [/^(\w+) runs out in about (\d+) h$/, (m) => LOG_IC[m[1]], (m) => `${m[1]} for ${m[2]} hour${m[2] === '1' ? '' : 's'}`, 'left$1', 1],
  [/^(\w+) is going down by .* about ([\d.]+) days left/, (m) => LOG_IC[m[1]], (m) => `${m[1]} for ${+m[2]} day${+m[2] === 1 ? '' : 's'}`, 'left$1', 1],
  [/^⚠ (FOOD|WATER): under 1 day left/, (m) => LOG_IC[m[1][0] + m[1].slice(1).toLowerCase()], (m) => `${m[1][0] + m[1].slice(1).toLowerCase()} for less than a day`],
  [/^(\w+) storage is full/, '📦', '$1 storage is full'],
  [/^Upkeep at midnight is/, '⚙️', 'Not enough scrap for tonight'],
  [/^Not enough scrap for upkeep: (\d+ buildings?)/, '⚙️', '$1 at half speed'],
  [/^Day (\d+) · Food/, '📜', 'Day $1 in numbers'],
  /* hurt, rescued, dead */
  [/^(.+) collapsed! Rescue/, '🩸', logWho('collapsed'), 'down'],
  [/^(.+) is bleeding out!$/, '🩸', logWho('bleeding out'), 'bleed'],
  [/^🩸 Nobody is reaching (.+?): /, '🩸', { one: (m) => m[1], say: (a) => `Nobody is reaching ${logList(a)}` }, 'noreach', 2],
  [/^(.+) is rescuing (.+)\.$/, '🩹', '$1 went to rescue $2', 'resc$2', 1],
  [/^(.+) picked up (.+)\.$/, '🩹', '$1 picked up $2', 'resc$2', 1],
  [/^(.+) reached (safety|the .+?)(?: \(no medical bed free.*)?\.$/, '🩹', '$1 got to $2', 'resc$1', 1],
  [/^(.+) recovered and returned\.$/, '❤️', logWho('recovered'), 'well', 1],
  [/^(.+) stabili[sz]ed (.+) \(/, '🩹', '$2 needs a medical bed', 'resc$2', 1],
  [/^(.+) got (.+) back on their feet/, '🩹', '$1 got $2 up again', 'resc$2', 1],
  [/^(?:.+) is trapped in the (.+) while .+ breaks in/, '🚪', { one: (m) => m[0].split(' is trapped')[0], say: (a, m) => `${logList(a)} trapped in the ${m[1]}` }, 'trap$1'],
  [/^(?:.+) slipped out of the (.+) before it fell/, '🚪', { one: (m) => m[0].split(' slipped out')[0], say: (a, m) => `${logList(a)} escaped the ${m[1]}` }, 'esc$1'],
  [/^(.+) died: (.+)\.$/, '☠️', '$1 died: $2'],
  [/^💀 (.+) did not come back from (.+)$/, '💀', '$1 did not come back'],
  [/^🧟 (.+) rose again as a zombie/, '🧟', '$1 rose as a zombie'],
  [/^(.+) got up: nobody saw/, '🧟', '$1 got up as a zombie'],
  [/^(?:.+) saw to (.+)'s body\.$/, '☠️', { one: (m) => m[1], say: (a) => (a.length === 1 ? `${a[0]}'s body is taken care of` : `${a.length} bodies are taken care of`) }, 'body', 1],
  [/^(.+) has bite fever\.$/, '🤒', { one: (m) => m[1], say: (a) => `${logList(a)} ${a.length === 1 ? 'has' : 'have'} bite fever` }, 'fever', 1],
  [/^(.+)'s fever broke/, '❤️', "$1's fever is gone"],
  /* who came, who left */
  [/^(.+) \((.+) Lv\.(\d+)\) joined the Haven/, '🎒', '$1 joined, a level $3 $2'],
  [/^(.+) couldn't take another day without (food|water) and left/, '🚪', '$1 left the town: no $2'],
  [/^(.+) left the Haven after hearing about the cans/, '🚪', logWho('left: the cans'), 'cans', 1],
  [/^(.+) left\. They heard what is in the cans/, '🚪', { one: (m) => m[1].split(' and '), say: logWho('left: the cans').say }, 'cans', 1],
  [/^(.+) was turned away at the gate/, '🚪', '$1 was turned away'],
  [/^(.+) got food for the road/, '🥕', '$1 got food and walked on'],
  [/^(.+) walked out to join the Hollow/, '🚪', '$1 joined the Hollow'],
  [/^(.+) was sold to Helix/, '🧬', '$1 was sold to Helix'],
  [/^Helix carried (.+) off/, '🧬', 'Helix took $1'],
  /* life in town */
  [/^(.+) and (.+) are now (close )?friends\.$/, '🙂', { one: (m) => `${m[1]} and ${m[2]}: ${m[3] || ''}friends`, say: (a) => { const n = new Set(a.map((w) => w.split(':')[0])).size; return n === 1 ? a[0] : `${n} new friendships`; } }, 'friends', 1],
  [/^(.+) scrounged some scrap/, '⚙️', logWho('found scrap'), 'scrounge', 1],
  [/^(.+) learned (.+) \(kept/, '⭐', '$1 learned $2'],
  [/^(.+)'s (.+) rose to (\d+)\.$/, '📈', { one: (m) => m[1], say: (a, m, n) => (n === 1 ? `${m[1]}: ${m[2]} ${m[3]}` : `${logList(a)} improved`) }, 'stat', 1],
  [/^🎓 (.+) mastered (.+)!$/, '🏅', '$1 mastered $2'],
  [/^★+ (.+?): (.+?)\. /, '⭐', '$1: $2'],
  [/^(.+) (?:took|bought) (an? .+?) at the Armory/, '🛡️', { one: (m) => m[1], say: (a, m, n) => (n === 1 ? `${m[1]} got ${m[2].replace(/^a (?=[AEIOU])/, 'an ')}` : `${logList(a)} got new gear`) }, 'gear', 1],
  [/^(.+) moved into a free bed/, '🛏️', logWho('got a bed'), 'bed', 1],
  [/^(.+) moved into a House/, '🏡', logWho('got a House'), 'house', 1],
  [/^(.+) now works at the (.+)\.$/, '👷', '$1 works at the $2'],
  [/^(.+) (?:moves to|will staff|lends a hand at) the (.+)\.$/, '👷', { one: (m) => m[1], say: (a, m, n) => (n === 1 ? `${m[1]} works at the ${m[2]}` : `${logList(a)} changed jobs`) }, 'jobs', 1],
  /* buildings */
  [/^(.+) upgraded to (.+)\.$/, '🔨', '$2 is ready'],
  [/^([^.]+) built\.$/, '🔨', { one: (m) => m[1], say: (a, m, n) => (n > 2 || n > a.length ? `${n} buildings are ready` : `${a.join(' and ')} built`) }, 'built', 1],
  [/^(.+): all materials are in/, '🔨', '$1: work started'],
  [/^(?:.+) wrecked the (.+?)\. It does nothing/, '🏚️', '$1 wrecked'],
  [/^The (.+) burned down\. /, '🔥', '$1 burned down'],
  [/(?:^|: )[Tt]he (.+) is on fire!/, '🔥', 'Fire at the $1', 'fire$1'],
  [/^Fire at the (.+)$/, '🔥', 'Fire at the $1', 'fire$1'],
  [/^The fire at the (.+) is out/, '✅', 'Fire out at the $1'],
  [/^A zombie broke into the (.+)! Fighters/, '🧟', 'A zombie in the $1'],
  [/^The gate broke! /, '🚪', 'The gate broke'],
  [/^A wall section broke! /, '🧱', 'A wall broke', 'wallbroke'],
  [/^A swarm pushed the gate open/, '🚪', 'Gate pushed open'],
  [/^The perimeter is sealed/, '🛡️', 'The wall is closed'],
  [/^The perimeter is open/, '⚠️', 'The wall has a gap'],
  [/^The wall closes, but only (\d+) of (\d+)/, '🛡️', 'Wall closed, $1 of $2 buildings inside'],
  [/^A closed wall has no gate/, '🚪', 'A wall has no gate'],
  [/^⚡ The generator ran out of fuel/, '⚡', 'The generator is out of fuel'],
  [/^⚡ (?:Not enough|No) power: (.+) (?:is|are) off/, '⚡', '$1: no power'],
  [/^Research complete: (.+?) — /, '🔬', 'Research done: $1'],
  [/^Town policy set to (.+?): /, '📜', 'New rule: $1'],
  /* nights and fights */
  [/^Night falls at 20:00/, '🌙', 'Night in 1 hour'], [/^Night falls: /, '🌙', 'Night fell'], [/^Dawn: fewer zombies/, '☀️', 'Dawn'],
  [/^🌅 Dawn: (\d+) zombies/, '☀️', '$1 zombies walked off at dawn'],
  [/^A horde of (\d+) zombies comes at the Haven from the (.+?)\./, '🧟', 'Horde of $1, from the $2'],
  [/^(.+?) has appeared! /, '👑', '$1 came'],
  [/^Wave (\d) of (\d)/, '🚨', 'Wave $1 of $2'],   /* the Loudest Night (15e) */
  [/^New place\. (.+)$/, '🧭', 'New place: $1'],   /* the Channel 6 studio, Fort Harlan (21c, 21d) */
  [/^From Fort Harlan's armory: (.+)\.$/, '🔫', 'Fort Harlan: $1'],
  [/^More of them are coming out of the dark/, '🧟', 'Another wave'],
  [/^With its leader dead/, '☠️', 'The horde broke'],
  [/^(\d+) zombies are coming to the fence from the (.+?)\./, '🧟', '$1 zombies, from the $2'],
  [/^(\d+) zombies are still about from the night/, '🧟', '$1 zombies left in town'],
  [/^(\d+) raiders are sneaking/, '🏴', '$1 raiders came'],
  [/^A raider escaped with (.+)\.$/, '🏴', 'A raider stole $1'],
  [/^⚔ RALLY: FIGHTERS MOVE TO COVER (.)(.*)$/, '⚔️', (m) => 'Fighters cover ' + (m[1] + m[2]).toLowerCase().replace(/(^|[\s-])\S/g, (c) => c.toUpperCase())],
  [/^(.+) got away\. It will be back on day (\d+)/, '👑', '$1 got away, back on day $2'],
  [/^After last night \(/, '🌙', 'Two quieter nights ahead'],
  [/^\d+ of \d+ people are down or badly hurt/, '🩸', 'Half the town is down'],
  [/^(?:The town is badly hurt\. The boss|\d+ zombies from before still walk)/, '🧟', 'The boss waits a day'],
  [/^At first light what is left of the boss/, '👑', 'The boss horde left at first light'],
  [/^After so many losses the survivors hold a vigil/, '🕯️', 'The Haven mourns'],
  [/^💥 A Rotbomb burst and hurt (\d+)/, '💣', 'A Rotbomb hurt $1'],
  [/^📻 A daytime horde of about (\d+) is coming from the (.+?);/, '🧟', 'Day horde of $1, from the $2'],
  [/^The day horde turned off/, '✅', 'The day horde turned away'], [/^The day horde is an hour out/, '🧟', 'Day horde in 1 hour'], [/^The day horde reaches/, '🧟', 'The day horde is here'],
  [/^🛡️ The day horde is beaten: (\d+)/, '✅', 'Day horde beaten, $1 down'], [/^(\d+) from the day horde are still about/, '🧟', '$1 of the day horde left'],
  [/^(\d+) down, too few left to fight/, '😨', 'The last ones standing hide'],
  [/^Greenwater's truck is coming/, '🚑', "Greenwater's truck is coming"],
  [/^(?:The Haven went quiet on the radio|Someone is bleeding out where nobody)/, '🚑', 'Greenwater sends help'],
  [/burn pile(?: was lit)?: (\d+) bod/, '🔥', 'Burn pile lit: $1 bodies'],
  [/^All clear: (\d+) bodies/, '✅', 'Cleaned up: $1 bodies'],
  /* trips, goals, messages */
  [/^New lead: (.+?) \(/, '🧭', { one: (m) => m[1], say: (a) => (a.length === 1 ? `New place: ${a[0]}` : `${a.length} new places to search`) }, 'lead', 1],
  [/^Squad back from (.+?): .*?(?: · lost ([^·]+?))?(?: · ([^·]+) carried home)?\.?$/, '🧭', (m) => `Squad back from ${m[1]}${m[2] ? `, lost ${m[2]}` : ''}${m[3] ? `, ${m[3]} carried home` : ''}`],
  [/^(.+) left for (.+)\.$/, '🧭', 'Squad left for $2'],
  [/^(.+): done! Claim the reward/, '🎯', 'Goal done: $1'],
  [/^A gift for the goal: (.+?)(?: \(in the stash\))?\.$/, '🎁', 'A gift: $1'],
  [/^The renown bar reached a gift/, '🎁', 'A gift to pick'],
  [/^HAVEN LEVEL (\d+)!/, '⭐', 'Haven level $1'],
  [/^Weather report: /, '🌤', 'Weather report'], [/^(\w+) has come\./, (m) => ({ Winter: '❄️', Spring: '🌱', Summer: '☀️' })[m[1]] || '🍂', '$1 is here'],
  [/^💬 (.+?): Command to Haven\. (?:Your infection|We count the sick)/, '💬', '$1: too many sick here'],
  [/^💬 (.+?): /, '💬', 'Message from $1', 'msg$1', 1],
  [/^📻 FINAL STAND · NIGHT (\d+) OF (\d+)/, '🧟', 'Final stand, night $1 of $2: horde at 21:00'],
  [/^📻 (.+?): /, '📻', 'Radio: $1', 'fm$1', 1],
  [/^📞 Voicemail from (.+?) \(/, '📞', 'Voicemail from $1'],
];
const LOG_LEAD = /^((?:\p{Extended_Pictographic}|[★☠⚔⚙⚠✊])\uFE0F?)\s*/u;
const logFirst = (t) => t.split(/(?<=.{12}[.!?])\s+(?=[A-Z"“0-9])/)[0].replace(/([^.])\.$/, '$1');
function logRead(t, l) {   /* one full line -> { ic, m, r } (r: its rule) or { ic, x } (no rule: its first sentence) */
  t = String(t || ''); { const m = l && l !== 'routine' && /^(💬|📻) (?!FINAL|A daytime)(.+?): (.+)$/su.exec(t); if (m) return { ic: m[1], x: `${m[2]}: ${logFirst(m[3])}` }; }   /* an important message (a war, a last warning) keeps its first sentence */
  for (const r of LOG_RULES) { const m = r[0].exec(t); if (m) return { r, m, ic: (typeof r[1] === 'function' ? r[1](m) : r[1]) || '📜' }; }
  const e = LOG_LEAD.exec(t); let x = logFirst(e ? t.slice(e[0].length) : t); if (/[A-Z]{4}/.test(x) && x === x.toUpperCase()) x = x[0] + x.slice(1).toLowerCase();
  return { ic: e ? e[1] : '', x };
}
const logFill = (s, m) => s.replace(/\$(\d)/g, (_, i) => m[+i] || '');
function logRows(L) {   /* the lines of one day, newest first -> rows { e (the newest line), ic, t, all (every full line), n (how often, when the words do not say it) } */
  const M = new Map(), R = [], esc1 = new Map();
  for (const e of L) {
    const q = logRead(e.t, e.l), say = q.r && q.r[2] && q.r[2].say; let k = q.r && q.r[3] ? logFill(q.r[3], q.m) + (q.r[4] ? '' : '@' + e.h) : '=' + e.t;
    if (q.r && q.r[3] === 'esc$1') esc1.set(q.r[2].one(q.m) + '|' + q.m[1], k); else if (q.r && q.r[3] === 'trap$1') { const w = q.r[2].one(q.m) + '|' + q.m[1]; if (esc1.has(w)) { M.get(esc1.get(w)).all.push(e); esc1.delete(w); continue; } }   /* trapped, then out: one row */
    let g = M.get(k); if (g && q.r && q.r[4] === 2 && g.all[g.all.length - 1].h - e.h > 2) g = null; if (!g) { g = { e, q, l: e.l, all: [], who: [], c: 0 }; M.set(k, g); R.push(g); }
    g.all.push(e); g.c++; if (e.l === 'critical' || (e.l === 'important' && g.l !== 'critical')) g.l = e.l; if (say) for (const w of [q.r[2].one(q.m)].flat()) if (!g.who.includes(w)) g.who.push(w);
  }
  for (const g of R) { const { r, m, x } = g.q, h = r && r[2]; g.ic = g.q.ic || (g.l === 'critical' ? '⚠️' : '📜'); g.t = !r ? x : h.say ? h.say(g.who, m, g.c) : typeof h === 'function' ? h(m) : logFill(h, m); g.n = r && r[3] && !/^(msg|fm|wallbroke)/.test(r[3]) ? 1 : g.c; }
  return R;
}
