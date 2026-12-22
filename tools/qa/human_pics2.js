// tools/qa/human_pics2.js — pictures of human behaviour steps 6 to 11 from the real build (owner, 20 Dec: "it should all be very human like").
// Each scene puts a survivor in town, triggers the real rule (or its line), centres the camera and takes a phone-sized shot.
// Writes runs/ui_samples/human_<scene>.png; tools/qa/human_sheet.py makes the sheet.
const Q = require('./lib'), path = require('path'), OUT = path.join(__dirname, '../../runs/ui_samples');
(async () => { const b = await Q.launch();
  const p = await Q.page(b, { expose: 'centerOn,cam,bark,emote,spawn,persSay,persOf,startHide' }); await Q.newGame(p); await Q.clearCards(p);
  await p.addStyleTag({ content: '.radioCard,#radioLive,#hvHead,#hvRing,#alertPop{display:none!important}' });
  const kill = () => p.evaluate(() => { document.querySelectorAll('#eventModal button').forEach((x) => x.click()); const e = document.getElementById('eventModal'); if (e) e.style.display = 'none'; });
  await p.evaluate(() => { const S = ZH.S; S.day = 5; S.campAt = 0; S.hour = 11; S.z.length = 0; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; });
  const scene = async (n, fn) => {
    const at = await p.evaluate(fn); await kill(); await p.evaluate((a) => { ZH.cam.z = 2.1; ZH.centerOn(a.x, a.y); }, at); await p.waitForTimeout(900); await kill();
    await Q.shot(p, `${OUT}/human2_${n}.png`); console.log(n, JSON.stringify(at));
  };
  const prep = `const S = ZH.S, H = window.ZH_HUMAN; S.z.length = 0; for (const q of S.sv) { q.bark = null; q.emo = null; q.mode = 'free'; q.sleeping = false; q.facility = null; q.fleeT = 0; q.barkNext = 0; q.hp = q.max; q.bleed = null; q.rescuer = null; }
    const set = (s, f) => { const q = JSON.parse(JSON.stringify(ZH.persOf(s))); f(q); s.pers = q; return s; }; const say = (s, line, style) => ZH.bark(s, 'x', {}, { pri: 3, line, style: style || 'talk', f: 600 });
    const [a, c, d, e] = S.sv; const W = ZH.Wd.BUILD, cx = (W.x0 + W.x1) / 2 + .5, cy = W.y1 + 2.2; a.w = { x: cx, y: cy }; c.w = { x: cx + 1.3, y: cy + .2 }; d.w = { x: cx - 2.5, y: cy - 3 }; e.w = { x: cx + 3, y: cy - 3 };`;
  await scene('help', new Function(`${prep}
    a.job = 'Farmer'; c.job = 'Guard'; c.w = { x: cx + 2.6, y: cy + .3 }; ZH.spawn(Math.floor(cx), Math.floor(cy), 'walker'); const z = S.z[S.z.length - 1]; z.w = { x: cx + .7, y: cy - .2 }; z.mode = 'zchase'; z.target = a;
    say(a, 'Help! Over here!', 'shout'); say(c, "Hold on, I'm coming!", 'shout'); return { x: cx + 1.2, y: cy };`));
  await scene('cover', new Function(`${prep}
    set(a, (q) => { q.d.nerve = -1; }); set(c, (q) => { q.d.nerve = 1; }); a.w = { x: cx - .8, y: cy + .4 }; c.w = { x: cx + 1, y: cy - .1 };
    for (const [dx, dy] of [[2.4, -.7], [2.8, .4], [2.2, 1.1], [3.2, -.1]]) { ZH.spawn(Math.floor(cx), Math.floor(cy), 'walker'); const z = S.z[S.z.length - 1]; z.w = { x: cx + dx, y: cy + dy }; z.mode = 'zchase'; z.target = c; }
    say(c, "Go! I've got you!", 'shout'); ZH.emote(a, '😨', 400, true); return { x: cx + 1, y: cy };`));
  await scene('warn', new Function(`${prep}
    a.w = { x: cx - .5, y: cy }; c.w = { x: cx + 2, y: cy - .4 }; ZH.spawn(Math.floor(cx), Math.floor(cy), 'walker'); const z = S.z[S.z.length - 1]; z.w = { x: cx + 2.9, y: cy + .7 }; z.mode = 'zchase'; z.target = c;
    say(a, 'Behind you, ' + c.name.split(' ')[0] + '!', 'shout'); ZH.emote(c, '😱', 400, true); return { x: cx + 1.1, y: cy };`));
  await scene('lead', new Function(`${prep}
    set(a, (q) => { q.d.nerve = 1; q.d.social = 1; }); say(a, 'Everyone inside! Fighters with me!', 'shout'); ZH.emote(c, '🏃', 400, true); ZH.emote(d, '🏃', 400, true); d.w = { x: cx - .8, y: cy + 1 }; return { x: cx + .4, y: cy + .3 };`));
  await scene('rage', new Function(`${prep}
    a.partner = c.id; c.partner = a.id; c.w = { x: cx + 1.6, y: cy + .2 }; ZH.spawn(Math.floor(cx), Math.floor(cy), 'walker'); const z = S.z[S.z.length - 1]; z.w = { x: cx + 2.3, y: cy + .2 }; z.mode = 'zchase'; z.target = c;
    say(a, 'Get away from ' + c.name.split(' ')[0] + '!', 'shout'); return { x: cx + 1, y: cy };`));
  await scene('thanks', new Function(`${prep}
    say(a, 'You pulled me out. Thank you.'); ZH.emote(c, '🙂', 400, true); return { x: cx + .6, y: cy };`));
  await scene('comfort', new Function(`${prep}
    S.hour = 20; say(a, 'I keep thinking about Sam.'); ZH.emote(c, '🫂', 400, true); return { x: cx + .6, y: cy };`));
  await scene('buddy', new Function(`${prep}
    set(a, (q) => { q.d.nerve = -1; }); say(a, 'Come with me? I hate going out alone.'); ZH.emote(c, '🤝', 400, true); return { x: cx + .6, y: cy };`));
  console.log(p.errs.slice(0, 3)); await b.close();
})();
