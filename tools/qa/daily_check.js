// tools/qa/daily_check.js — personality, steps 3 and 4: personality in what they do, and getting along (owner, 20 Dec 2026: "they should react like human", "add more work").
// Drive and mood change work a little; habits on the right job help; likes and dislikes move mood with a reason on the card;
// clashing pairs bicker, sulk until morning and make up; newcomers get a hello; friends eat together. Off on day 1 and with window.ZH_CLOCK = 0.
// Usage: node tools/qa/daily_check.js   (serve the repo on :8765 first)
const Q = require('./lib');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok ' + m); };
(async () => {
  const b = await Q.launch();
  const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'clockOn,persOf,persWork,persDrive,persSocial,persHour,persSocialHour,clashOf,persBondMul,sulking,friendHere,addBond,bondOf,traitWork,LIKES' });
  p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e)));
  await Q.newGame(p); await Q.clearCards(p); await p.waitForTimeout(1200); await Q.clearCards(p);
  const r = await p.evaluate(() => { const S = ZH.S, out = {};
    const base = (s) => JSON.parse(JSON.stringify(ZH.persOf(s)));
    const set = (s, f) => { const q = base(s); f(q); s.pers = q; return s; };
    const [a, c, d, e] = S.sv; S.campAt = 0; S.day = 1; out.off1 = ZH.persWork(a) === 0 && ZH.persDrive(a) === 1;
    S.day = 4; const farm = ZH.world.buildings.find((x) => ZH.DEFS[x.type] && ZH.DEFS[x.type].fam === 'farm');
    set(a, (q) => { q.d.drive = 1; q.habits = ['green']; }); a.sat = 85; a.post = farm || { type: 'farm' };
    set(c, (q) => { q.d.drive = -1; q.habits = ['jokes']; }); c.sat = 20; c.post = null;
    out.work = { hard: ZH.persWork(a), easy: ZH.persWork(c), drive: [ZH.persDrive(a), ZH.persDrive(c)] };
    set(d, (q) => { q.habits = ['neat']; q.d.social = 1; q.d.outlook = 0; q.likes = ['fire', 'radio']; }); set(e, (q) => { q.habits = ['messy']; q.d.social = 1; q.d.outlook = 0; q.likes = ['farm', 'dogs']; });
    out.clash = [ZH.clashOf(d, e), ZH.clashOf(a, d)]; out.mul = [ZH.persBondMul(d, e), ZH.persBondMul(a, c)];
    out.social = [ZH.persSocial(d), ZH.persSocial(c)];
    /* a like met: by the campfire */
    S.hour = 21; d.mode = 'campfire'; d.sleeping = false; const s0 = d.sat = 50; d.mLog = []; ZH.persHour(); out.like = { sat: d.sat - s0, why: (d.mLog || []).map((x) => x.why) };
    /* a row: neat and messy, both idle and close, in the afternoon */
    S.hour = 15; for (const q of [d, e]) { q.mode = 'free'; q.purpose = null; q.chatWith = null; q.sulk = null; q.argued = {}; q.sleeping = false; } e.w = { x: d.w.x + 1, y: d.w.y };
    let n = 0; while (!d.sulk && n++ < 200) { for (const q of [d, e]) { if (q.mode === 'chat') { q.mode = 'free'; q.chatWith = null; } q.purpose = null; } e.w = { x: d.w.x + 1, y: d.w.y }; ZH.persSocialHour(); }
    out.row = { sulk: !!d.sulk && !!e.sulk, sulking: ZH.sulking(d, e), talk: d.mode === 'chat' && d.chatWith === e ? d.chatLines : null, tries: n };
    /* next morning they make up */
    S.day += 1; S.hour = 7; for (const q of [d, e]) { q.mode = 'free'; q.chatWith = null; q.purpose = null; } ZH.persSocialHour(); out.makeup = { d: d.sulk, e: e.sulk, lines: d.chatWith === e ? d.chatLines : null };
    /* a newcomer is greeted */
    const nw = set(S.sv[S.sv.length - 1], () => {}); nw.daysHere = 0; nw.greeted = 0; nw.founder = null; for (const q of S.sv) if (q !== nw) { q.daysHere = 3; q.mode = 'free'; q.chatWith = null; q.purpose = null; q.sleeping = false; } set(a, (q) => { q.d.social = 1; }); nw.mode = 'free'; nw.chatWith = null;
    ZH.persSocialHour(); out.greet = { greeted: !!nw.greeted, lines: nw.chatLines };
    window.ZH_CLOCK = 0; out.off = ZH.persWork(a) === 0 && ZH.persBondMul(d, e) === 1 && !ZH.clashOf(d, e); delete window.ZH_CLOCK;
    return out; });
  console.log('  ' + JSON.stringify(r));
  ok(r.off1, 'nothing changes on day 1');
  ok(r.work.hard > .15 && r.work.easy < -.05 && r.work.drive[0] > 1 && r.work.drive[1] < 1, 'hard-working, happy, green thumb on the farm works better; easy-going and unhappy works slower');
  ok(r.clash[0] === 'neat-messy' && !r.clash[1], 'a neat freak and a messy one clash');
  ok(r.mul[0] < 1, 'clashing pairs become friends slower');
  ok(r.social[0] > 1 && r.social[1] <= 1, 'outgoing people chat more');
  ok(r.like.sat > 0 && r.like.why.some((w) => /likes the campfire/.test(w)), 'a like met cheers them up, with the reason on the card');
  ok(r.row.sulk && r.row.sulking && r.row.talk && r.row.talk.length === 2, 'they bicker in two lines and sulk ' + JSON.stringify(r.row.talk));
  ok(!r.makeup.d && !r.makeup.e && r.makeup.lines, 'next morning they make up ' + JSON.stringify(r.makeup.lines));
  ok(r.greet.greeted && r.greet.lines && /Welcome/.test(r.greet.lines[0]), 'a newcomer gets a hello ' + JSON.stringify(r.greet.lines));
  ok(r.off, 'ZH_CLOCK = 0 gives the old rules');
  ok(p.errs.length === 0, 'no page errors ' + p.errs.slice(0, 3));
  await b.close(); console.log(bad ? `FAILED (${bad})` : 'PASS'); process.exit(bad ? 1 : 0);
})();
