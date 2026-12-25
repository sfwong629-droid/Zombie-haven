// tools/qa/feel_check.js — what survivors do and feel (FEELS in js/render3d.js; docs/project/14-ZOMBIE-MOVES.md, "Survivors"): nothing jumps, the feet stay put, hands stay out of the head,
// the clip's own pose comes back, and people react to what happens near them. node tools/qa/feel_check.js [poses | town]   (no word: both)
const F = require('./motion/film'), part = process.argv[2] || 'all'; let bad = 0;
const say = (ok, t) => { console.log((ok ? 'ok   ' : 'FAIL ') + t); if (!ok) bad++; };
(async () => {
  const p = await F.open({ w: 200, h: 200 });
  await p.evaluate(() => { clear(); look(0, 0, .8); ZH3D.renderer.render = () => {}; window.wait = (t) => { for (let i = 0; i < t * 30; i++) step(1 / 30); };
    window.bones = (a) => { if (a.tb) return a.tb; const B = a.tb = {}; a.o.traverse((n) => { if (n.isBone) B[n.name] = n; }); return B; };
    window.at = (a, n) => { const v = bones(a)[n].getWorldPosition(a.o.position.clone()); return a.o.worldToLocal(v); };
    window.sg = (a) => (a.fe && a.fe.t >= 0 ? a.fe.k : a.md || ''); });
  if (part !== 'town') {
    const R = await p.evaluate(() => { const o = { jump: [], feet: [], head: [], nan: [], back: [], n: 0 }, P = { bare: person(0, 0, 0), her: person(1, 1, 0), bat: person(2, 0, 1, { eq: { weapon: 'bat' } }), gun: person(3, 1, 1, { eq: { weapon: 'rifle' } }) }; look(.5, .5, 1); wait(.5);
      const Q = (a) => { const m = {}; for (const k of ['handL', 'handR', 'head', 'footL', 'footR', 'chest']) m[k] = at(a, k); return m; };
      for (const k of ZH3D.feels()) { for (const s of Object.values(P)) { const a = ZH3D.actorOf(s); a.fe = null; a.habT = -99; } wait(.6);
        const st = {}; for (const [n, s] of Object.entries(P)) { const a = ZH3D.actorOf(s); st[n] = { a, f0: Q(a), last: null, top: 0, ft: 0, hd: 9 }; ZH3D.feelNow(s, k); }
        for (let i = 0; i < 100; i++) { step(1 / 30); for (const [n, q] of Object.entries(st)) { q.a.habT = -99; q.a.o.updateMatrixWorld(true); const m = Q(q.a); if (!Number.isFinite(m.handL.x + m.head.y)) o.nan.push(k + ' ' + n);
          if (i === 55 && q.a.fe && !q.a.fe.d) q.a.fe = null; if (q.last) for (const b of ['handL', 'handR', 'head']) q.top = Math.max(q.top, m[b].distanceTo(q.last[b])); for (const b of ['footL', 'footR']) q.ft = Math.max(q.ft, m[b].distanceTo(q.f0[b])); if (n === 'bare' || n === 'her') for (const b of ['handL', 'handR']) { const h = m[b].clone().sub(m.head); h.y -= .09; q.hd = Math.min(q.hd, h.length()); } q.last = m; } }
        for (const [n, q] of Object.entries(st)) { o.n++; if (q.top > .18) o.jump.push(`${k} ${n} ${q.top.toFixed(2)}`); if (q.ft > .03) o.feet.push(`${k} ${n} ${q.ft.toFixed(3)}`); if (q.hd < .09) o.head.push(`${k} ${n} ${q.hd.toFixed(3)}`); } }
      for (const s of Object.values(P)) ZH3D.actorOf(s).fe = null; wait(1.5); for (const [n, s] of Object.entries(P)) { const a = ZH3D.actorOf(s); a.habT = -99; if (a.actOn && a.actS) o.back.push(n + ' ' + sg(a)); } return o; });
    say(!R.nan.length, `${R.n} poses, all sound ${[...new Set(R.nan)].slice(0, 6)}`); say(!R.jump.length, 'no hand or head jumps from one picture to the next ' + R.jump.slice(0, 12)); say(!R.feet.length, 'the feet stay where they stand ' + R.feet.slice(0, 12)); say(!R.head.length, 'no hand goes into the head ' + R.head.slice(0, 12)); say(!R.back.length, 'afterwards the clip has the body to itself again ' + R.back); }
  if (part !== 'poses') {
    const T = await p.evaluate(() => { const o = {}, S = ZH.S; const fresh = () => { S.sv.length = 0; for (const z of S.z) z.hp = 0; S.z.length = 0; S.dead = []; wait(.6); }; const see = (L, t) => { const r = L.map(() => new Set()); for (let i = 0; i < t * 30; i++) { step(1 / 30); L.forEach((s, k) => { const g = sg(ZH3D.actorOf(s)); if (g) r[k].add(g); }); } return r.map((q) => [...q]); };
      const calm = (s) => Object.assign(s, { hunger: 5, thirst: 5, fatigue: 5, sat: 60, fear: 0, chatWith: null, talk: null, talkBy: null, held: 1 }); window.__led = () => true; S.griefUntil = 0;
      fresh(); let a = calm(person(0, 0, 0)), b = calm(person(1, 1, 0)), c = calm(person(2, 0, 1, { eq: { weapon: 'bat' } })); const Z = [0, 1, 2].map((i) => zed('walker', 9, i)); wait(1); for (const z of Z) z.hp = 0; o.win = see([a, b, c], 3.5);
      fresh(); a = calm(person(0, 0, 0)); b = calm(person(1, 1, 0)); wait(1); a.mode = 'down'; a.bleed = 9000; o.down = see([b], 5); o.face = Math.abs(Math.atan2(Math.sin(ZH3D.actorOf(b).yaw - Math.atan2(-1, 0)), Math.cos(ZH3D.actorOf(b).yaw - Math.atan2(-1, 0))));
      fresh(); a = calm(person(0, 0, 0)); b = calm(person(1, .7, 0)); a.mode = b.mode = 'chat'; a.chatWith = b; b.chatWith = a; a.faceW = b.w; b.faceW = a.w; wait(.3); a.bark = { t: 'You okay after last night?', st: 'talk', f: 200, f0: 200, pri: 1 }; o.ask = see([a, b], 1.2); a.bark = null; b.bark = { t: 'Never again.', st: 'talk', f: 200, f0: 200, pri: 1 }; o.no = see([a, b], 1); o.clip = [ZH3D.actorOf(a).name, ZH3D.actorOf(b).name];
      fresh(); a = calm(person(0, 0, 0)); a.fatigue = 90; b = calm(person(1, 2, 0)); b.hp = b.max * .3; c = calm(person(2, 4, 0)); c.sat = 5; const d = calm(person(3, 6, 0)); d.fear = 60; o.mood = see([a, b, c, d], .5);
      fresh(); a = calm(person(0, 0, 0, { mode: 'work', post: { type: 'farm' } })); a.held = 1; wait(.5); { const q = ZH3D.actorOf(a); q.wkN = 0; q.wkT = 1; o.stop = see([a], 1); o.stopClip = q.name; q.wkN = 99; wait(3); o.after = q.name; }
      fresh(); a = calm(person(0, 0, 0)); b = calm(person(1, 1, 0)); wait(.5); b._lvT = 200; o.up = see([a], 2); b._lvT = 0;
      fresh(); a = calm(person(0, 0, 0)); a.emo = { t: '😢', f: 100, f0: 100 }; o.emo = see([a], 1); a.mode = 'attack'; const z = zed('walker', 1, 0); a.target = z; wait(.3); o.fight = sg(ZH3D.actorOf(a)); a.mode = 'free'; a.target = null; a.emo = null;
      fresh(); window.ZH_FEEL = 0; a = calm(person(0, 0, 0)); a.emo = { t: '😂', f: 100, f0: 100 }; o.off = see([a], 1); window.ZH_FEEL = 1; return o; });
    const j = JSON.stringify; say(T.win.every((r) => r.some((k) => ['win', 'relief', 'sigh', 'clap'].includes(k))), 'the last zombie falls: they cheer or breathe out ' + j(T.win)); say(T.down[0].includes('shock') && T.down[0].includes('fret') && T.face < .4, 'a friend goes down: shock, then worry, turned to them ' + j(T.down));
    say(T.ask[0].includes('ask') && T.ask[1].includes('hear'), 'one asks, the other listens ' + j(T.ask)); say(T.no[1].includes('no') && T.clip[0] === 'idle' && T.clip[1] === 'talk', 'a no shakes the head; only the speaker talks with the hands ' + j([T.no, T.clip]));
    say(j(T.mood) === j([['tired'], ['ache'], ['down'], ['afraid']]), 'tired, hurt, low and scared show ' + j(T.mood)); say(/wipe|ease/.test(T.stop) && T.stopClip === 'idle' && /^work_/.test(T.after), 'a short stop at work, then on with it ' + j([T.stop, T.after]));
    say(T.up[0].includes('clap'), 'a level up: the others clap ' + j(T.up)); say(T.emo[0].includes('weep') && !T.fight, 'the emoji shows in the body, but never in a fight ' + j([T.emo, T.fight])); say(!T.off[0].length, 'window.ZH_FEEL = 0 turns it off'); }
  say(!p.errs.length, 'no errors ' + p.errs.slice(0, 3)); await p.browser_.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
