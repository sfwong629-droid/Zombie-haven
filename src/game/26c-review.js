/* ---------------- the Review page (Sik Fai, 31 Dec: "break the game up so i only review all the story aspect"; on the card: "Yes, story first") ----------------
   Tests → Review: one part of the game at a time, as a list of its moments. A tap opens a moment: its words, Good, Fix (with a note) and Play. Good leaves the
   list until the moment's own words or code change (rwSig: a short sum of its source); Copy notes puts every mark into one text. The marks are the reviewer's,
   not a town's: localStorage zhReview. The first part is the story.
   Play loads a review town (the level 5 test town, S.testTown.rv) into place 3, as Test towns does, and starts the moment with the game's own code. In it the
   clock stands still, nobody comes, nothing is saved, and every moment starts from the same state (rwReset), so none depends on another. When a moment is over
   its page opens again. The two openings play from the title, on the game's own stage, and never touch a save. Nothing here exists outside a review town, but
   for the page itself and slScene's raw. Check: tools/qa/review_check.js */
const RW_KEY = 'zhReview', RW_GO = 'zhReviewGo', RW_LVL = 5, RW_FOUR = ['Marcus', 'Amy', 'Lena', 'Ben'];
let RW = null, rwArm = '', rwAll = false, rwStage = false;
const rwTown = () => !!(S && S.testTown && S.testTown.rv), rwOpen = () => !!(typeof document !== 'undefined' && document.getElementById('rwBox'));
/* ---- the moments ---- */
const rwSrc = (x) => JSON.stringify(x, (k, v) => (typeof v === 'function' ? v.toString() : v)) || '';
const rwSum = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
const rwScene = (id) => { const T = SCENES[id], d = Object.getOwnPropertyDescriptor(T, 'L'); return rwSrc(T.raw || [d.get || d.value, T.end]); };
const rwLines = (L) => (L || []).map((l) => (Array.isArray(l) ? l : [l.w, l.t])).filter((l) => l[1]);
const rwSay = (id) => { try { return SCENES[id].L.map(([k, w, t]) => [w === '{bitten}' ? 'The one who was bitten' : w, k === 'pic' ? '📷 ' + t : k === 'phone' ? '📱 A phone' : String(t).split('{bitten}').join('Noah')]); } catch (e) { return []; } };
const rwCut = (shots) => shots.flatMap((s) => (s.lines || []).map((l) => [l.who, l.text]));
const RW_WHO = { green: 'June', toll: 'The Toll Kings', foundry: 'Forgemaster Hale', quar: 'Major Okafor', helix: 'Dr. Voss' };
/* a moment's words in its own state, whichever town is open (or none): the same made-up town every time, and the cards, texts and banners are caught, not shown. S (a const) lends its fields for the moment of the call and has every one back after it */
function rwIn(m, fn) {
  const S0 = { ...S }, swap = (o) => { for (const k of Object.keys(S)) if (!(k in o)) delete S[k]; Object.assign(S, o); }, keep = [showEventPopup, facText, hvBurst, radio, banner, say, logEvent, saveGame, ui], L = [], O = [];
  const at = { x: 14, y: 17 }, q = (name, i) => ({ id: 9000 + i, name, l: 2, hp: 100, max: 100, sat: 70, mode: 'free', w: { ...at }, pv: { ...at }, eq: {}, sk: {}, job: 'Civilian' });
  try {
    swap({ ...S0, day: 12, hour: m.hr || 10, lvl: m.lv || 5, sv: ['Marcus', 'Amy', 'Lena', 'Ben', 'Noah', 'Rosa', 'Ivy', 'Finn', 'Nora'].map(q), fac: {}, ch: {}, sc: { done: {} }, hv: { msgs: [], sent: {}, asked: {}, opened: 1, echo: 1 }, fm: [], fallen: [], kids: [], storyQ: [], openAsk: {}, goneN: {}, files: { p: {} }, keyItems: {}, denny: null, eat: null, bittenMan: null, tins: 14, food: 40, water: 40, mat: 60, wood: 60, meds: 10, testTown: { rv: 1 } });
    const txt = (T, who) => T.forEach((t) => (Array.isArray(t) ? L.push(t) : t && t.t ? L.push([t.w === 'fm' ? 'The radio man' : t.w, t.t]) : typeof t === 'string' && L.push([who, t])));
    showEventPopup = (o) => { const w = RW_WHO[o.thread] || ''; if (o.ctx) L.push(['', o.ctx.trim()]); if (o.msgs) txt(o.msgs, w); else if (o.lines) txt(o.lines, ''); else L.push(['', o.text]); if (o.gains) L.push(['', o.gains]); (o.buttons || []).forEach((b) => { if (b.label !== 'OK') O.push({ label: (o.thread && b.say) || b.label, gain: b.gain, lose: b.lose, ans: b.ans }); else if (b.fn) b.fn(); }); };
    facText = (k, T) => txt(T, RW_WHO[k]); hvBurst = (T) => txt(T, ''); radio = (k, t) => txt([].concat(t), RW_WHO[k] || 'The radio'); banner = (t) => { const c = String(t).replace(/^.*? · /, ''), i = c.indexOf(': '); L.push(i > 0 ? [c.slice(0, i), c.slice(i + 2)] : ['', c]); }; say = logEvent = saveGame = ui = () => {};
    if (m.pre) m.pre(); return fn(L, O);
  } finally { swap(S0); [showEventPopup, facText, hvBurst, radio, banner, say, logEvent, saveGame, ui] = keep; }
}
const rwPeek = (m, run) => { try { return rwIn(m, (L, O) => { run(); return { L: L.filter((l, i) => !L.some((n, j) => j > i && n[0] === l[0] && n[1].startsWith(l[1]))), O }; }); } catch (e) { return { L: [], O: [] }; } };
const rwAsk = (id, m = {}) => { try { return rwIn(m, () => { const A = SL_ASK[id](); return { lines: A.lines, opts: A.opts.map((o) => ({ label: o.label, gain: o.gain, lose: o.lose })) }; }); } catch (e) { return { lines: [], opts: [] }; } };
const rwCall = (id) => { const C = LIVE_CALLS[id]; return C.cap.map((c) => [c.by || C.who, c.t]).concat(rwLines(C.after)); };
const rwFac = (o) => { for (const [k, att] of Object.entries(o)) { const F = fac(k); F.met = true; F.att = att; F.goneUntil = 0; F.ally = att >= 70; } };
const rwChat = () => showHaven(() => closeP());
const rwTell = (id) => () => { S.sc.done = {}; if (!scStart(id) || !S.sc.cur) return; if (!SCENES[id].L.length || SCENES[id].L[0][0] === 'say') { S.sc.cur.w = 1; return; } scStep(); rwChat(); };   /* said in town: the town plays it; texts: in the open chat */
/* a scene of the town: o.pre sets up what it needs, o.ask is the question it ends with, o.more are lines that come after */
const rwS = (g, id, t, o = {}) => ({ id: 's.' + id, g, t, lv: SCENES[id].lv[0], sig: () => rwScene(id) + (o.ask ? rwSrc(SL_ASK[o.ask]) : '') + (o.sig ? o.sig() : ''), pre: o.pre, hr: o.hr, run: [rwTell(id)],
  say() { const A = o.ask ? rwAsk(o.ask, this) : null, L = rwSay(id); return { L: L.concat(o.end ? rwPeek(this, () => o.end()).L : [], A ? A.lines.filter((a) => !L.some((l) => l[1] === a[1])) : []), O: A ? A.opts : [] }; } });
const rwE = (g, id, t, o = {}) => ({ id: 'e.' + id, g, t, lv: o.lv || 5, fac: o.fac, say() { const P = rwPeek(this, () => STORY[id].run()); if (o.fac) P.L.push(HV_FAC[o.fac]); return P; }, sig() { return rwSrc(this.say().L) + rwSrc(STORY[id].run) + (o.fac ? rwSrc(HV_FAC[o.fac]) : '') + (o.sig ? o.sig() : ''); }, pre: o.pre, hr: o.hr, run: [() => { STORY[id].run(); if (o.chat) rwChat(); if (o.wait) RW.idle = -o.wait; }] });
const rwBite = (d) => { const q = S.sv.find((x) => !RW_FOUR.includes(x.name.split(' ')[0])); q.fever = { d, day: S.day }; Object.assign(S.sc, { bid: q.id, bitten: q.name.split(' ')[0], ben: 0 }); S.pickles = 1; return q; };
const rwDenny = (o) => { S.denny = { k: 'B', b1: S.day - 3, ...o }; S.bittenMan = 'helped'; rwFac({ green: 40 }); while (newRoom() < 1 && S.sv.length > 5) S.sv.pop(); };
const RW_G = ['The opening', 'Levels 1 to 5', 'Levels 6 to 10', 'Levels 11 to 15', 'Levels 16 to 20', 'Found papers', 'More to read'];
let rwList = null;
function rwStory() {
  if (rwList) return rwList; const [O, A, B, C, D, P, M] = RW_G;
  const L = [
    { id: 'o.phone', g: O, t: 'The day it started', at: 'title', sig: () => prologue.toString() + rwSrc([PL_NIGHT, PL_YEAR, PL_CLIPS.v8.subs]), say: () => ({ L: [['Channel 6', PL_CLIPS.v8.subs.join(' ')], ...PL_NIGHT.filter((l) => l[0] === 'l' || l[0] === 'm').map((l) => [l[0] === 'l' ? 'Lena' : 'You', l[1]]), ...PL_YEAR.flatMap((y) => y.slice(1).filter(Boolean).map((t) => ['Lena, day ' + y[0], t]))], O: [] }) },
    { id: 'o.camp', g: O, t: 'The camp, the run and the farm', at: 'title', sig: () => rwSrc([CUTS.camp, CUTS.run, CUTS.farm, SC_KEEP, SC_HELP]), say: () => ({ L: [...rwCut(CUTS.camp.shots), ...rwCut(CUTS.run.shots), ['If you help him', ''], ...rwCut(SC_HELP), ['If you keep running', ''], ...rwCut(SC_KEEP), ['The farm', ''], ...rwCut(CUTS.farm.shots)], O: [] }) },
    { id: 'o.chat', g: O, t: 'Ben makes the group chat', sig: () => rwSrc(HV_OPEN), say: () => ({ L: rwLines(HV_OPEN).map(([w, t]) => [w === 'note' ? '' : w, t]), O: [] }), run: [() => { S.hv = { msgs: [], sent: {}, asked: {} }; hvOpen(false); rwChat(); }] },
    { id: 'o.dawn', g: O, t: 'The first morning', hr: 6, sig: () => rwSrc(CUTS.dawn), say: () => ({ L: rwCut(CUTS.dawn.shots), O: [] }), run: [() => playCut('dawn')] },
    rwS(A, 'beans', "It's beans again"),
    { id: 'e.june', g: A, t: 'June says hello', fac: 'green', sig: () => rwSrc([JUNE, HV_FAC.green]) + juneFirst.toString(), pre: () => { S.fac.green = { att: 10, met: true }; }, run: [() => juneFirst()], say: () => ({ L: JUNE.slice(0, 2).map((t) => ['June', t]).concat([HV_FAC.green]), O: [] }) },
    rwS(A, 'rot', "They don't rot", { sig: () => rwSrc(SCENES.rot.said) }),
    rwS(A, 'bite', 'The first bite', { pre: () => rwBite(1) }),
    rwS(A, 'bite2', 'The pickles worked', { pre: () => { rwBite(1).fever = null; } }),
    { id: 'r.first', g: O, t: 'The radio man, the first night', hr: 19, sig: () => rwSrc(DUSK_1) + hvDusk.toString(), say() { return rwPeek(this, () => hvDusk()); }, run: [() => { hvDusk(); rwChat(); }] },
    ...['left', 'helped'].map((k) => ({ id: 'o.' + k, g: O, t: k === 'left' ? 'The morning after you left him' : 'The morning after you helped him', hr: 8, sig: () => rwSrc(HV_ECHO[k]), say: () => ({ L: HV_ECHO[k], O: [] }), run: [() => { hvBurst(HV_ECHO[k]); rwChat(); }] })),
    rwE(A, 'toll1', 'The Toll Kings want a toll', { fac: 'toll', pre: () => { S.fac.toll = { att: -20, met: false }; } }),
    { ...rwE(A, 'tollAfter', 'After you pay', { chat: 1, pre: () => choose('toll', 'pay') }), id: 'e.tollPay' },
    { ...rwE(A, 'tollAfter', 'After you refuse', { chat: 1, pre: () => choose('toll', 'refuse') }), id: 'e.tollNo' },
    rwS(A, 'dennyA1', 'The zombie with a hairnet', { pre: () => { S.denny = { k: 'A', d: S.day - 1 }; S.bittenMan = 'left'; } }),
    rwS(A, 'dennyA2', "What was on Denny's phone", { pre: () => { S.denny = { k: 'A', d: S.day - 2, open: 1 }; S.bittenMan = 'left'; } }),
    rwS(A, 'dennyB1', 'The bitten man lived', { pre: () => { S.bittenMan = 'helped'; rwFac({ green: 40 }); } }),
    { id: 'e.dennyB2', g: A, t: "Denny's thank-you", say() { return rwPeek(this, () => dennyThanks()); }, sig: () => dennyThanks.toString(), pre: () => rwDenny({}), run: [() => dennyThanks()] },
    rwS(A, 'dennyB3', 'Denny moves in', { pre: () => { rwDenny({ pick: 'come', pd: S.day - 1 }); dennyHour(); } }),
    { id: 'e.dennyB4', g: A, t: 'Denny stays at Greenwater', say() { return rwPeek(this, () => SCENES.dennyB4.end()); }, sig: () => rwScene('dennyB4'), pre: () => rwDenny({ pick: 'stay', pd: S.day - 1 }), run: [() => SCENES.dennyB4.end()] },
    { id: 'r.name', g: A, t: 'The radio man says his name', hr: 8, sig: () => rwSrc(MOTH_NAME), say: () => ({ L: MOTH_NAME.map((t) => ['Moth', t.replace('{day}', 12)]), O: [] }), run: [() => rwRadio(MOTH_NAME, 'Dusk Radio')] },
    rwE(A, 'foundry1', 'The Foundry sends word', { fac: 'foundry', pre: () => { S.fac.foundry = { att: 0, met: false }; } }),
    rwS(B, 'fresh', 'Is it the canned food?', { ask: 'eat' }),
    rwE(B, 'quar1', 'The army makes contact', { lv: 7, fac: 'quar', pre: () => { S.fac.quar = { att: 0, met: false }; } }),
    { id: 's.inspect', g: B, t: 'The inspection', lv: 7, say() { return rwPeek(this, () => slInspect()); }, sig: () => slInspect.toString(), pre: () => rwFac({ quar: 0 }), run: [() => slInspect()] },
    rwS(B, 'packed', 'The date on the can', { end: () => SCENES.packed.end && SCENES.packed.end(), pre: () => rwFac({ foundry: 10 }) }),
    rwS(B, 'crows', "The crows won't eat it"),
    rwE(B, 'helix1', 'The bite that heals', { lv: 9, pre: () => { S.fac.helix = { att: 0, met: false }; } }),
    rwE(B, 'helix2', "Dr. Voss's offer", { lv: 9, fac: 'helix', pre: () => { rwFac({ helix: 0 }); const q = S.sv.find((x) => !RW_FOUR.includes(x.name.split(' ')[0])); q.immune = true; S.fac.helix.immune = q.name; } }),
    ...[['give', 'After you give blood'], ['sell', 'After you sell them'], ['refuse', 'After you send Voss away']].map(([k, t]) => ({ ...rwE(B, 'vossAfter', t, { lv: 9, wait: 12, pre: () => { choose('voss', k).who = 'Noah'; } }), id: 'e.voss.' + k })),
    rwS(B, 'rations', "The army's contract"),
    rwS(B, 'pit', 'What is in the cans'),
    { id: 's.nobody', g: B, t: 'Who already knew', sig: () => rwScene('nobody') + rwScene('nobody2'), pre: () => rwFac({ green: 40, foundry: 10, toll: 0, quar: 0 }), run: [() => { SCENES.nobody.end(); showMessages(); }, () => rwTell('nobody2')()], say: () => ({ L: rwPeek({ pre: () => rwFac({ green: 40, foundry: 10, toll: 0, quar: 0 }) }, () => SCENES.nobody.end()).L.concat(rwSay('nobody2')), O: [] }) },
    rwS(B, 'marcus', "Marcus's door", { hr: 19 }),
    rwS(B, 'store', 'What to do with the cans', { ask: 'store' }),
    rwS(B, 'tell', 'Do we tell the town?', { ask: 'tell', pre: rwCrowd }),
    rwS(C, 'farmer', 'The man who walks with the dead', { pre: () => rwFac({ hollow: -60 }) }),
    rwE(C, 'hollow1', 'The Hollow', { lv: 11, pre: () => { S.fac.hollow = { att: 0, met: false }; } }),
    rwS(C, 'loft', "The seed from the loft", { ask: 'loft' }),
    rwS(C, 'loft2', 'Ben digs up the beds', { hr: 18 }),
    { id: 'c.ch6', g: C, t: 'The Channel 6 studio', sig: () => rwSrc([LIVE_CALLS.ch6, SL_ASK.ch6, EXP_ENC.hal]), pre: () => rwFac({ quar: 10 }), run: [() => liveCall('ch6'), () => slAsk('ch6')], say: () => { const Q = rwAsk('ch6', { lv: 13 }); return { L: rwCall('ch6').concat(Q.lines), O: Q.opts }; } },
    rwS(C, 'barrel', "June's barrel", { pre: () => rwFac({ green: 70 }) }),
    { id: 'c.harlan', g: C, t: 'Fort Harlan', sig: () => rwSrc([LIVE_CALLS.harlan, SL_ASK.harlan, EXP_ENC.patrol]), pre: () => rwFac({ quar: 10 }), run: [() => liveCall('harlan'), () => slAsk('harlan')], say: () => { const Q = rwAsk('harlan', { lv: 13 }); return { L: rwCall('harlan').concat(Q.lines), O: Q.opts }; } },
    rwS(C, 'breakin', 'The break-in', { ask: 'phone' }),
    { id: 'r.own', g: C, t: 'The radio man owns up', hr: 8, sig: () => rwSrc(MOTH_OWN) + rwScene('mothOwn'), say: () => ({ L: MOTH_OWN.map((t) => ['Moth', t]).concat(rwSay('mothOwn')), O: [] }), pre: () => { S.moth = { n: 1, c: S.day }; }, run: [() => rwRadio(MOTH_OWN, 'Moth FM'), () => rwTell('mothOwn')()] },
    rwS(C, 'proof2', "Amy's memo"),
    rwS(C, 'proof3', "Sunnyside's files"),
    rwS(C, 'paper', 'We need paper', { ask: 'paper', hr: 18 }),
    { id: 'c.V4', g: D, t: 'Sunnyside from the road', sig: () => rwSrc(LIVE_CALLS.V4), say: () => ({ L: rwCall('V4'), O: [] }), run: [() => liveCall('V4')] },
    { id: 'x.cast', g: D, t: 'The broadcast', hr: 20, sig: () => lnScript.toString() + rwSrc([LN_TEXTS, lnSheet]), pre: rwCast, say: () => ({ L: rwIn({ pre: rwCast }, () => lnScript().map((l) => [l[3] ? l[0] : '', l[1]])).concat(rwLnEnd()), O: [] }), run: [() => { S.ln = { d: S.day, st: 'on' }; lnSheet(); }] },
    { id: 'x.castAmy', g: D, t: 'The broadcast, Amy reading', hr: 20, sig: () => lnScript.toString() + rwSrc([LN_TEXTS, lnSheet]), pre: () => { rwProof(); choose('paper', 'amy'); }, say() { return { L: rwIn(this, () => lnScript().map((l) => [l[3] ? l[0] : '', l[1]])).concat(rwLnEnd()), O: [] }; }, run: [() => { S.ln = { d: S.day, st: 'on' }; lnSheet(); }] },
    { id: 'x.end', g: D, t: 'The ending, after the broadcast', sig: () => rwSrc([enHead, enSay]), say: () => rwEndSay({ ln: 1 }), run: [() => rwEnd({ ln: 1 })] },
    { id: 'x.endAmy', g: D, t: 'The ending, after Amy reads', sig: () => rwSrc([enHead, enSay]), say: () => rwEndSay({ ln: 1, amy: 1 }), run: [() => rwEnd({ ln: 1, amy: 1 })] },
    { id: 'x.door', g: D, t: 'The ending, door to door', sig: () => rwSrc([enHead, enSay]), say: () => rwEndSay({ ln: 1, door: 1 }), run: [() => rwEnd({ ln: 1, door: 1 })] },
    ...(FILES_D || []).map((T) => ({ id: 'p.' + T.k, g: P, t: T.n, sig: () => rwSrc(T.p), html: () => T.p.map((p) => `<div class="flPaper">${paperH(p)}</div>`).join('') })),
    { id: 't.jobs', g: M, t: 'What the four ask you to do', sig: () => rwSrc(Object.values(HV).map((T) => { const o = {}; for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(T))) o[k] = d.get || d.value; return o; })),
      say: () => ({ L: rwIn({}, () => Object.values(HV).flatMap((T) => { try { return [['', '•'], ...rwLines([...(T.pre || []), [T.who, T.t], ...(T.post || []), ...(T.done || [])])]; } catch (e) { return []; } })), O: [] }) },
    { id: 't.quiet', g: M, t: 'Quiet mornings', sig: () => Object.keys(SCENES).filter((k) => /^q\d+$/.test(k)).map(rwScene).join(), say: () => ({ L: Object.keys(SCENES).filter((k) => /^q\d+$/.test(k)).flatMap((k) => [['', 'Level ' + k.slice(1)], ...rwSay(k)]), O: [] }) },
    { id: 't.phones', g: M, t: 'Found phones', sig: () => rwSrc(PHONE_KIND), html: () => `<div class="rwPh">${Object.keys(PHONE_KIND).map((k) => `<span><i class="fpTh">${phoneLock(k)}</i><b>${esc(phoneName(k))}</b></span>`).join('')}</div>` },
  ];
  if (FILES_D) rwList = L; return L;
}
function rwRadio(L, title) { const l = L.map((t) => t.replace('{day}', S.day)); radioOpen({ voice: 'dj', text: l.join(' '), lines: l, title, more: null, act: null }); }
function rwCast() { rwProof(); choose('ch6', 'radio'); }   /* with Hal's tape before it */
function rwProof() { S.keyItems = { proof1: 1, proof2: 1, proof3: 1 }; rwFac({ green: 80, foundry: 10, toll: 0, quar: 80 }); }
function rwCrowd() { ['Wade', 'Tess', 'Hugo', 'Fern', 'Otis', 'Cleo'].forEach((n) => { const c = S.sv[0].w, q = mk(n, 'Civilian', 2, c.x, c.y, S.sv.length); q.w = { ...c }; q.pv = { ...c }; S.sv.push(q); }); }   /* enough people for two of them to leave */
const rwLnEnd = () => LN_TEXTS.map((l) => [l[1], l[2]]).concat([['Lena', "they can hear it. all of them. they're coming"]]);
const rwEndSay = (W) => ({ L: [['', 'Held out for 12 days'], ['', enHead(W)], ...rwIn({}, () => enSay(W))], O: [] });
function rwEnd(o) { S.won = { day: S.day, score: 1200, alive: S.sv.length, lost: (S.fallen || []).length, scr: 1, ...o }; showEnding(); }
/* ---- the marks ---- */
function rwMarks() { try { const o = JSON.parse(readKey(RW_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
const rwHash = (m) => { if (m.h) return m.h; let t = m.id; try { t = m.sig(); } catch (e) { /* its id, then */ } return (m.h = rwSum(t)); };
const rwState = (m, K = rwMarks()) => { const k = K[m.id]; return !k ? '' : k.v === 'fix' ? 'fix' : k.v && k.h !== rwHash(m) ? 'new' : k.v; };   /* '' not looked at, good, fix, new: a good one that changed. One to fix stays, with its note, until it is marked good */
const rwNew = (m, K) => !!(K[m.id] && K[m.id].v && K[m.id].h !== rwHash(m));
function rwMark(m, v, n) { const K = rwMarks(), o = K[m.id] || {}; if (n == null) n = o.n || ''; if (v || n) K[m.id] = { v, n, h: v === 'fix' && o.v === 'fix' ? o.h : rwHash(m), b: BUILD_TAG };   /* the note is kept under Good too */ else delete K[m.id]; return writeKey(RW_KEY, JSON.stringify(K)) === true; }
function rwNotes() { const K = rwMarks(), L = rwStory(), good = L.filter((m) => rwState(m, K) === 'good').length, F = L.filter((m) => rwState(m, K) === 'fix');
  return `Review notes: Story, ${BUILD_TAG}\nGood: ${good} of ${L.length}\n` + (F.length ? 'Fix:\n' + F.map((m) => `- ${m.t} (${m.g})${K[m.id].n ? ': ' + K[m.id].n : ''}`).join('\n') : 'Nothing to fix.'); }
async function rwCopy() { const text = rwNotes(); try { await navigator.clipboard.writeText(text); return true; } catch (e) { try { const t = document.createElement('textarea'); t.value = text; $('rwBox').appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch (x) { return false; } } }
/* ---- the page ---- */
const RW_CSS = `#rwBox{position:fixed;inset:0;z-index:9000;background:#14171c;color:#eef2f6;font:500 16px/1.4 Manrope,system-ui,sans-serif;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)}
#rwBox button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}#rwBox button:focus-visible{outline:2px solid #7fb4ff}#rwBox .rwC{width:100%;max-width:560px;margin:0 auto;box-sizing:border-box;padding:0 16px}
#rwBox .rwH{display:flex;align-items:center;gap:8px;min-height:56px}#rwBox .rwH h1{flex:1;min-width:0;margin:0;font-size:22px;font-weight:800;line-height:1.2;color:#fff}#rwBox .rwX{min-width:44px;height:44px;font-size:17px;color:#7fb4ff;display:flex;align-items:center}
#rwBox .rwL{flex:1;overflow:auto;-webkit-overflow-scrolling:touch}#rwBox .rwSeg{display:flex;padding:3px;background:#ffffff14;border-radius:11px;margin-bottom:6px}#rwBox .rwSeg button{flex:1;height:38px;border-radius:9px;text-align:center;font-weight:700;font-size:14px;color:#a9b4c0}#rwBox .rwSeg .on{background:#ffffff2e;color:#fff}
#rwBox h2{margin:18px 4px 6px;font-size:13px;font-weight:700;color:#9fb0bd}#rwBox .rwG{background:#ffffff0f;border-radius:14px;overflow:hidden}#rwBox .rwR{display:flex;align-items:center;border-top:1px solid #ffffff12}#rwBox .rwR:first-child{border-top:0}
#rwBox .rwO{flex:1;min-width:0;min-height:52px;display:flex;align-items:center;gap:10px;padding:6px 4px 6px 14px}#rwBox .rwO i{width:22px;flex:none;font-style:normal;font-weight:800;text-align:center}#rwBox .good i{color:#7fd48a}#rwBox .fix i{color:#ffb35c}#rwBox .rwO small{color:#ffb35c;font-weight:700;margin-left:auto}
#rwBox .rwP{width:52px;height:52px;display:grid;place-items:center;color:#c6ff4d;font-size:18px}#rwBox .rwB{display:flex;gap:10px;padding:10px 16px calc(12px + env(safe-area-inset-bottom))}#rwBox .rwB button{flex:1;height:50px;border-radius:14px;background:#ffffff1c;text-align:center;font-weight:800}#rwBox .rwB .good.on{background:#2f7a41}#rwBox .rwB .fix.on{background:#9a5a16}
#rwBox .rwGo{padding:0 18px;height:44px;border-radius:22px;background:#c6ff4d;color:#1c2410;font-weight:800;display:flex;align-items:center}#rwBox .rwT{margin:0 0 10px}#rwBox .rwT b{display:block;font-size:13px;color:#9fb0bd}#rwBox .rwT p{margin:0;font-size:17px}#rwBox .rwK{border:1px solid #ffffff2a;border-radius:12px;padding:8px 12px;margin:8px 0}#rwBox .rwK small{display:block;font-size:14px}#rwBox .rwK p{margin:4px 0 0}#rwBox .rwK .g{color:#8fdc9a}#rwBox .rwK .l{color:#ff9d90}
#rwBox textarea{width:100%;box-sizing:border-box;min-height:84px;border-radius:12px;border:1px solid #ffffff30;background:#0d0f13;color:#fff;font:inherit;padding:10px 12px;margin:0}#rwBox .rwM{color:#ffb35c;margin:6px 4px}#rwBox .flPaper{background:#f4efe1;color:#2c2a26;border-radius:4px;padding:18px 16px;margin:0 0 14px;font:14.5px/1.55 Georgia,serif}
#rwBox .rwPh{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}#rwBox .rwPh b{display:block;text-align:center;font-size:14px;margin-top:4px}#rwBox .fpTh{display:block}#rwPill{position:fixed;z-index:30;left:10px;top:calc(env(safe-area-inset-top) + 262px);height:44px;padding:0 14px;border-radius:22px;border:1px solid #ffffff40;background:#5a3fa3e6;color:#fff;font:700 14px Manrope,system-ui,sans-serif}`;
function rwBoxNew(html) { if (!$('rwCss')) document.head.insertAdjacentHTML('beforeend', `<style id="rwCss">${RW_CSS}</style>`); const o = $('rwBox'); if (o) o.remove(); const b = document.createElement('div'); b.id = 'rwBox'; b.innerHTML = html; document.body.appendChild(b); if (RW) RW.on = false; return b; }
function rwClose() { const o = $('rwBox'); if (o) o.remove(); }
let rwY = 0;
function rwShow(msg) {   /* the list */
  const old = $('rwBox') && $('rwBox').dataset.pg === 'list'; if (!FILES_D) filesData().then(() => { if ($('rwBox') && $('rwBox').dataset.pg === 'list' && FILES_D) { rwList = null; rwShow(); } });
  if (old) rwY = $('rwBox').querySelector('.rwL').scrollTop; const K = rwMarks(), L = rwStory(), st = new Map(L.map((m) => [m, rwState(m, K)])), good = L.filter((m) => st.get(m) === 'good').length, V = rwAll ? L : L.filter((m) => st.get(m) !== 'good');
  const row = (m) => { const s = st.get(m); return `<div class="rwR"><button class="rwO ${s}" data-m="${m.id}"><i>${s === 'good' ? '✓' : s === 'fix' ? '!' : ''}</i><span>${esc(m.t)}</span>${rwNew(m, K) ? '<small>Changed</small>' : ''}</button>${m.run || m.at ? `<button class="rwP" data-p="${m.id}" aria-label="Play ${esc(m.t)}">▶</button>` : ''}</div>`; };
  const b = rwBoxNew(`<div class="rwC rwH"><h1>Story</h1><button class="rwX" id="rwX">${titleOn ? 'Close' : 'Back to town'}</button></div><div class="rwL"><div class="rwC"><div class="rwSeg"><button data-a="0" class="${rwAll ? '' : 'on'}">To review ${L.length - good}</button><button data-a="1" class="${rwAll ? 'on' : ''}">All ${L.length}</button></div>${msg ? `<div class="rwM">${esc(msg)}</div>` : ''}`
    + RW_G.map((g) => { const G = V.filter((m) => m.g === g); return G.length ? `<h2>${g}</h2><div class="rwG">${G.map(row).join('')}</div>` : ''; }).join('') + (V.length ? '' : '<h2>All reviewed.</h2>') + '<br></div></div>' + (Object.keys(K).length ? '<div class="rwC rwB"><button id="rwN">Copy notes</button></div>' : ''));
  b.dataset.pg = 'list'; b.querySelector('.rwL').scrollTop = rwY; $('rwX').onclick = () => { rwArm = ''; rwClose(); };
  b.querySelectorAll('[data-a]').forEach((e) => { e.onclick = () => { rwAll = e.dataset.a === '1'; rwY = 0; b.querySelector('.rwL').scrollTop = 0; rwShow(); }; });
  b.querySelectorAll('[data-m]').forEach((e) => { e.onclick = () => rwPage(e.dataset.m); }); b.querySelectorAll('[data-p]').forEach((e) => { e.onclick = () => rwPlay(e.dataset.p); });
  if ($('rwN')) $('rwN').onclick = async () => { const ok = await rwCopy(); if ($('rwN')) $('rwN').textContent = ok ? 'Copied' : 'Could not copy'; };
}
function rwPage(id, msg) {   /* one moment */
  { const o = $('rwBox'); if (o && o.dataset.pg === 'list') rwY = o.querySelector('.rwL').scrollTop; }
  const L = rwStory(), m = L.find((x) => x.id === id); if (!m) return rwShow(msg); const k = rwMarks()[id], s = rwState(m), T = m.html ? null : m.say ? m.say() : null;
  const me = (t) => esc(meSub(String(t))), li = T ? T.L.map(([w, t]) => `<div class="rwT">${w ? `<b>${esc(w)}</b>` : ''}${t ? `<p>${me(t)}</p>` : ''}</div>`).join('') + T.O.map((o) => `<div class="rwK">${esc(o.label)}${o.gain ? `<small class="g">${esc(o.gain)}</small>` : ''}${o.lose ? `<small class="l">${esc(o.lose)}</small>` : ''}${(o.ans || []).map((t) => `<p>${me(t)}</p>`).join('')}</div>`).join('') : m.html ? m.html() : '<div class="rwT"><p>Play it to see it.</p></div>';
  const b = rwBoxNew(`<div class="rwC rwH"><button class="rwX" id="rwBk" aria-label="Back to the list">‹ List</button><h1></h1>${m.run || m.at ? '<button class="rwGo" id="rwGo">▶ Play</button>' : ''}</div><div class="rwL"><div class="rwC"><div class="rwH"><h1>${esc(m.t)}</h1></div>${msg ? `<div class="rwM">${esc(msg)}</div>` : ''}${s === 'fix' ? `<textarea id="rwTa" maxlength="600" placeholder="What should change?">${esc(k.n || '')}</textarea><div class="rwM" id="rwErr"></div>` : ''}${li}<br></div></div><div class="rwC rwB"><button class="good${s === 'good' ? ' on' : ''}" id="rwOk">Good</button><button class="fix${s === 'fix' ? ' on' : ''}" id="rwFx">Fix</button><button id="rwNx">Next</button></div>`);
  b.dataset.pg = id; const next = () => { const i = L.indexOf(m), N = L.slice(i + 1).concat(L.slice(0, i)).find((x) => rwState(x) !== 'good' && rwState(x) !== 'fix'); rwArm = ''; if (N) rwPage(N.id); else rwShow(); }, full = 'Could not save: the browser storage is full.';
  $('rwBk').onclick = () => { rwArm = ''; rwShow(); }; if ($('rwGo')) $('rwGo').onclick = () => rwPlay(id); $('rwNx').onclick = next;
  const t0 = performance.now(); $('rwOk').onclick = () => { if (performance.now() - t0 < 400) return;   /* a double tap must not pass the next one unread */ if (s === 'good') { rwMark(m, ''); return rwPage(id); } if (!rwMark(m, 'good')) return rwPage(id, full); next(); };
  $('rwFx').onclick = () => { if (s === 'fix') { if (!$('rwTa').value.trim()) { rwMark(m, ''); return rwPage(id); } return $('rwTa').focus(); } if (!rwMark(m, 'fix')) return rwPage(id, full); rwPage(id); const t = $('rwTa'); if (t) t.focus(); };
  if ($('rwTa')) $('rwTa').oninput = () => { $('rwErr').textContent = rwMark(m, 'fix', $('rwTa').value.trim()) ? '' : full; };
  b.querySelectorAll('.fpTh').forEach((t) => { const f = t.querySelector('.fpL'); if (f) f.style.transform = `scale(${t.offsetWidth / 390})`; });
}
/* ---- playing one ---- */
function rwBack() {   /* on the title, before it is drawn: a review town in place 3 goes, and the player's own town it stood over comes back */
  try { const K = SLOT_KEYS[TT_SLOT], raw = readKey(K), T = raw && JSON.parse(raw).S.testTown; if (!T || !T.rv) return; const bak = readKey(BAK(K)); if (ttKind(BAK(K)) === 'own' && goodRaw(bak)) writeKey(K, bak); } catch (e) { /* leave it */ } }
async function rwPlay(id) {
  const m = rwStory().find((x) => x.id === id); if (!m) return; const go = () => writeKey(RW_GO, JSON.stringify({ id, t: Date.now() }));
  if (m.at === 'title') { if (titleOn) { rwClose(); return rwOpening(id); } go(); location.href = location.pathname; return; }
  if (rwTown() && !titleOn) { rwClose(); return rwRun(m); }
  const x = slotInfo(TT_SLOT), mine = x && x.broken; if (mine && rwArm !== id) { rwArm = id; askAt = performance.now(); return rwPage(id, 'This deletes the damaged town in place 3. Press Play again.'); } if (mine && tooFast()) return;
  if ($('rwGo')) $('rwGo').textContent = 'Loading'; let w; try { w = await ttPut(RW_LVL, await ttIndex(), true); } catch (e) { w = { ok: false, why: 'The review town could not be loaded.' }; } rwArm = ''; if (!w.ok) return rwPage(id, w.why); go(); playSlot(TT_SLOT);
}
const RW_BASE = ['ch', 'sc', 'fac', 'files', 'keyItems', 'banners', 'calls', 'moth', 'denny', 'bittenMan', 'phones', 'fallen', 'goneN', 'eat', 'won', 'ln', 'finale', 'lnf', 'pickles', 'tins', 'tinStore', 'food', 'water', 'mat', 'wood', 'meds', 'ammo', 'stash', 'bodies', 'asks', 'hw', 'day', 'fm', 'radioUp', 'lvl', 'storyQ', 'openAsk'];
function rwReset(hr) {   /* the same start for every moment: the people, their health, the factions and the story as they were when the town came in */
  closeP(); { const l = $('lkBox'); if (l) l.remove(); } awayFrom = 0; clearTimeout(hvTm); hvTm = 0; hvTy = null; hvLast = null; for (const i of ['lvBox', 'lnBox', 'endBox', 'fpBox', 'scBox']) { const e = $(i); if (e) e.remove(); } LV = null; if (LN) clearTimeout(LN.tm); LN = null;
  eventQueue.length = 0; { const e = $('eventModal'); if (e) { e.innerHTML = ''; e.className = ''; } } modalOpen = false; radioQ.length = 0; NF.list.length = 0; nfRender();
  if (!RW) { S.trip = null; S.errands = []; S.trader = null; S.dh = null; S.crisis = null; S.bossOn = null; S.nextBoss = S.day + 99; S.introOff = true; S.tut = { ...(S.tut || {}) }; S.sc = { done: {} }; S.ch = {}; S.denny = null; S.eat = null; S.tins = 14; S.food = 40; S.water = 40; S.meds = 10; S.mat = 60; S.wood = 60; S.fallen = []; S.files = { p: {} }; S.fm = [];
    S.sv.sort((a, b) => { const r = (q) => (RW_FOUR.indexOf(q.name.split(' ')[0]) + 9) % 9; return r(a) - r(b); }); const B = {}; for (const k of RW_BASE) B[k] = S[k] === undefined ? undefined : JSON.stringify(S[k]); RW = { base: B, sv: S.sv.slice(), on: false, id: '', q: [], idle: 0 }; }
  for (const k of RW_BASE) { if (RW.base[k] === undefined) delete S[k]; else S[k] = JSON.parse(RW.base[k]); }
  S.hv = { msgs: [], sent: {}, asked: {}, opened: 1, echo: 1 }; S.z.length = 0; S.alert = 0; S.trip = null; S.errands = []; S.sv.length = 0; S.sv.push(...RW.sv); S.hour = hr || 10; simSpeed = 1;
  const h = hqB() || { x: 14, y: 17, w: 2, h: 2 }; S.sv.forEach((q, i) => { q.hp = q.max; q.fever = null; q.bark = null; q.sat = Math.max(60, q.sat || 0); q.hunger = q.thirst = 0; q.facility = null; q.jar = false; q.immune = false; if (i < 4) { const p = Wd.nearestWalkable(world, h.x + h.w + 1 + (i % 2), h.y + (i >> 1)) || q.w; q.w = { x: p.x + .5, y: p.y + .5 }; q.pv = { ...q.w }; } enterFree(q, 900); });
  centerOn(S.sv[0].w.x, S.sv[0].w.y, NEAR_Z); }
function rwRun(m) { rwReset(m.hr); RW.id = m.id; if (m.lv) S.lvl = m.lv; S.hv.fac = {}; for (const k in HV_FAC) if (k !== m.fac) S.hv.fac[k] = 1;   /* what the four say at a faction's first text: only in its own moment */ tapT = performance.now(); if (m.pre) m.pre(); RW.q = m.run.slice(); RW.on = true; RW.idle = 0; rwStep(); /* o.wait: a banner alone gets time to be read */ ui(); }
function rwStep() { const f = RW.q.shift(); tapT = performance.now(); if (f) f(); }
const rwBusy = () => !!((S.sc && (S.sc.cur || S.sc.ask)) || eventQueue.length || modalOpen || LV || lnOpen() || S.cut || endingOn() || radioOn || menuOpenNow() || phoneOpen_() || scanOpen() || (S.hv && S.hv.pend && S.hv.pend.length) || S.sv.slice(0, 5).some((q) => q.bark && RW.id.startsWith('s.')));
function rwTick() {   /* every 400 ms: the next step once the last is over, then the moment's page */
  if (typeof S !== 'object' || !S) return; const show = rwTown() && !titleOn && !rwOpen(); let p = $('rwPill');
  if (show && !p) { rwCssIn(); p = document.createElement('button'); p.id = 'rwPill'; p.textContent = 'Review'; p.onclick = () => (RW && RW.id ? rwPage(RW.id) : rwShow()); document.body.appendChild(p); } if (p) p.style.display = show && !menuOpenNow() && !modalOpen && !LV && !S.cut && !lnOpen() && !endingOn() ? '' : 'none';
  if (!RW || !RW.on || rwOpen()) return; if (rwBusy()) { RW.idle = 0; return; } if (++RW.idle < 3) return; RW.idle = 0; if (RW.q.length) return rwStep(); RW.on = false; rwPage(RW.id); }
function rwCssIn() { if (!$('rwCss')) document.head.insertAdjacentHTML('beforeend', `<style id="rwCss">${RW_CSS}</style>`); }
/* ---- the openings, from the title: the phone's story, or the stage of the camp, the run and the farm. No place is taken and nothing is saved ---- */
function rwOpening(id) { if (id === 'o.phone') return prologue(() => { const b = $('plBox'); if (b) b.remove(); rwPage(id); }); rwStage = id;
  titleOn = false; document.getElementById('app').classList.remove('titleMode'); $('title').style.display = 'none'; $('slots').style.display = 'none'; ptClose(); S.z.length = 0; last = 0; acc = 0; openingStart(); ui(); }
function rwStageEnd() { writeKey(RW_GO, JSON.stringify({ id: rwStage, t: Date.now(), back: 1 })); location.href = location.pathname; }
function rwBoot() {   /* after a page load: play what was asked for, or show its page again */
  let g = null; try { g = JSON.parse(readKey(RW_GO) || 'null'); } catch (e) { /* nothing */ } if (!g) g = { id: '', t: Date.now(), back: 1 }; const t = setInterval(() => { if (!townIn || (!titleOn && !worldOK)) return; clearInterval(t); try { localStorage.removeItem(RW_GO); } catch (e) { /* blocked */ } if (Date.now() - g.t > 18e4) return;
    filesData().then(() => { rwList = null; const m = rwStory().find((x) => x.id === g.id); if (titleOn) { if (!m) return; if (g.back) return rwPage(m.id); if (m.at === 'title') rwOpening(m.id); return; } if (!rwTown()) return; if (m && m.run) rwRun(m); else { rwReset(); rwShow(); } }); }, 300); }
if (typeof document !== 'undefined') { setInterval(() => { try { rwTick(); } catch (e) { /* the game is still starting */ } }, 400); setTimeout(rwBoot, 0); }
