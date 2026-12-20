// tools/qa/human_clips.js — short clips of the human behaviour upgrade, from the real build (owner, 20 Dec: "Show me short clips forst").
// Each scene sets people and zombies in place, then lets the game's own rules play: the sim is stepped a few ticks per frame and a frame
// is captured each time. Writes runs/ui_samples/clips/<scene>/f0000.png ...; tools/qa/human_clips.sh turns them into mp4s.
const Q = require('./lib'), path = require('path'), fs = require('fs'), OUT = path.join(__dirname, '../../runs/ui_samples/clips');
(async () => { const b = await Q.launch(); const only = process.argv[2];
  const p = await Q.page(b, { expose: 'centerOn,cam,bark,emote,spawn,persOf,engage' });
  /* the game's own loop runs off the frame clock; during a clip the clock moves 100 ms per captured frame, so the clip plays at true speed at 10 fps */
  await p.addInitScript(() => { window.__clockOn = false; window.__clockT = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf((t) => cb(window.__clockOn ? window.__clockT : t)); });
  await Q.newGame(p); await Q.clearCards(p);
  await p.addStyleTag({ content: '.radioCard,#radioLive,#hvHead,#hvRing,#alertPop,#tipsBar,.tipsBar{display:none!important}' });
  const kill = () => p.evaluate(() => { document.querySelectorAll('#eventModal button').forEach((x) => x.click()); const e = document.getElementById('eventModal'); if (e) e.style.display = 'none'; });
  await p.evaluate(() => { const S = ZH.S; S.day = 5; S.campAt = 0; S.hour = 11; S.z.length = 0; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; S.nextRaid = 1e9; });
  const prep = `const S = ZH.S, H = window.ZH_HUMAN; S.z.length = 0; S.hour = 11; S.hbLeadT = 0;
    for (const q of S.sv) { q.bark = null; q.emo = null; q.mode = 'free'; q.stateTicks = 60; q.sleeping = false; q.facility = null; q.fleeT = 0; q.barkNext = 0; q.hp = q.max; q.bleed = null; q.rescuer = null; q.rescuing = null; q.carrying = null; q.target = null; q.path = null; q.fear = 0; q.fightT = 0; q.helpT = 0; q.warnT = 0; q.partner = null; q.dest = null; q.purpose = null; q.gatherAt = null; q.hunger = 10; q.thirst = 10; q.fatigue = 10; }
    const set = (s, f) => { const q = JSON.parse(JSON.stringify(ZH.persOf(s))); q.d = { nerve: 0, drive: 0, social: 0, heart: 0, outlook: 0 }; f(q); s.pers = q; s.trait = null; return s; };
    const W = ZH.Wd.BUILD, cx = (W.x0 + W.x1) / 2 + .5, cy = W.y1 + 2.2; const far = { x: W.x0 + 1.5, y: W.y0 + 1.5 };
    for (const q of S.sv) q.w = { ...far };
    const Z = (x, y, t) => { ZH.spawn(Math.floor(cx), Math.floor(cy), 'walker'); const z = S.z[S.z.length - 1]; z.w = { x, y }; z.mode = 'zchase'; z.target = t; z.stateTicks = 0; z.cool = 30; return z; };
    const [a, c, d, e] = S.sv;`;
  const clip = async (n, setup, frames, ticks = 8) => {
    if (only && only !== n) return; const dir = path.join(OUT, n); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    await p.evaluate(() => { window.__clockOn = true; window.__clockT = performance.now(); });
    let at = await p.evaluate(new Function(prep + setup)); await kill();
    for (let i = 0; i < frames; i++) {
      await p.evaluate((a) => { window.__clockT += 100; ZH.cam.z = a.z || 1.9; const fol = ZH.S.sv.filter((q) => (a.ids || []).includes(q.id)); if (fol.length) { const mx = fol.reduce((t, q) => t + q.w.x, 0) / fol.length, my = fol.reduce((t, q) => t + q.w.y, 0) / fol.length; a.fx = a.fx == null ? mx : a.fx + (mx - a.fx) * .25; a.fy = a.fy == null ? my : a.fy + (my - a.fy) * .25; ZH.centerOn(a.fx, a.fy); } else ZH.centerOn(a.x, a.y); window.__at = a; document.querySelectorAll('#eventModal button').forEach((x) => x.click()); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(a)))); }, at).then((a) => { at.fx = a.fx; at.fy = a.fy; });
      await p.screenshot({ path: path.join(dir, 'f' + String(i).padStart(4, '0') + '.png') });
    }
    console.log(n, frames, JSON.stringify(await p.evaluate(() => ZH.S.hbStat || {})));
  };
  /* 1: a farmer working outside is grabbed by a zombie and calls for help; the Guard drops what they're doing and comes */
  await clip('help', `a.job = 'Farmer'; set(a, () => {}); c.job = 'Guard'; set(c, () => {}); a.w = { x: cx, y: cy }; c.w = { x: cx - 5, y: cy - 1.5 }; c.mode = 'wait'; c.stateTicks = 9999;
    a.mode = 'wait'; a.stateTicks = 9999; Z(cx + .9, cy + .2, a); return { x: cx - 1.8, y: cy, ids: [a.id, c.id] };`, 70);
  /* 2: a jumpy Guard meets a crowd, gets scared and falls back toward the buildings; a steady Guard steps in to cover ("Go! I've got you!") */
  await clip('fallback', `set(a, (q) => { q.d.nerve = -1; }); a.job = 'Guard'; set(c, (q) => { q.d.nerve = 1; }); c.job = 'Guard'; a.w = { x: cx, y: cy + 1 }; c.w = { x: cx - 3, y: cy - .5 }; c.mode = 'wait'; c.stateTicks = 9999;
    const zs = [[2.2, 1], [2.6, .2], [2.4, 1.9], [3.2, 1.3], [3.4, .5]].map(([dx, dy]) => Z(cx + dx, cy + dy, a)); a.fear = 60; ZH.engage(a, zs[0]); return { x: cx, y: cy + .6, ids: [a.id, c.id] };`, 80);
  /* 3: someone goes down; a friend runs over and drags them back in */
  await clip('rescue', `set(a, () => {}); set(c, (q) => { q.d.heart = 1; }); a.rel = { [c.id]: 70 }; c.rel = { [a.id]: 70 }; a.w = { x: cx + 1.5, y: cy + 1.2 }; a.hp = 0; a.mode = 'down'; a.bleed = 6000; a.downN = 1;
    c.w = { x: cx - 3.5, y: cy - 1 }; c.job = 'Farmer'; d.w = { x: cx - 6, y: cy - 2 }; return { x: cx - 1, y: cy, ids: [a.id, c.id] };`, 170, 12);
  /* 4: zombies come into town by day; someone steady shouts "Everyone inside!" and the workers near them run in */
  await clip('inside', `set(a, (q) => { q.d.nerve = 1; q.d.social = 1; }); a.job = 'Guard'; for (const q of [c, d, e].filter(Boolean)) { set(q, () => {}); q.job = 'Farmer'; }
    const mx = (W.x0 + W.x1) / 2 + .5, my = (W.y0 + W.y1) / 2 + .5; a.w = { x: mx, y: my }; c.w = { x: mx + 1.5, y: my + 1 }; if (d) d.w = { x: mx - 1.4, y: my + 1.3 }; if (e) e.w = { x: mx + .4, y: my - 1.5 };
    for (let k = 0; k < 6; k++) Z(mx + 4 + (k % 3) * .6, my + 2 + (k >> 1) * .4, c); return { x: mx + 1, y: my + .6, ids: [a.id, c.id] };`, 70);
  console.log(p.errs ? p.errs.slice(0, 3) : ''); await b.close();
})();
