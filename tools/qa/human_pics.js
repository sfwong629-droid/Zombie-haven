// tools/qa/human_pics.js — pictures of human behaviour steps 6 to 11 from the real build (owner, 20 Dec: "it should all be very human like").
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
    await Q.shot(p, `${OUT}/human_${n}.png`); console.log(n, JSON.stringify(at));
  };
  const prep = `const S = ZH.S, H = window.ZH_HUMAN; S.z.length = 0; for (const q of S.sv) { q.bark = null; q.emo = null; q.mode = 'free'; q.sleeping = false; q.facility = null; q.fleeT = 0; q.barkNext = 0; q.hp = q.max; q.bleed = null; q.rescuer = null; }
    const set = (s, f) => { const q = JSON.parse(JSON.stringify(ZH.persOf(s))); f(q); s.pers = q; return s; }; const say = (s, line, style) => ZH.bark(s, 'x', {}, { pri: 3, line, style: style || 'talk', f: 600 });
    const [a, c, d, e] = S.sv; const W = ZH.Wd.BUILD, cx = (W.x0 + W.x1) / 2 + .5, cy = W.y1 + 2.2; a.w = { x: cx, y: cy }; c.w = { x: cx + 1.3, y: cy + .2 }; d.w = { x: cx - 2.5, y: cy - 3 }; e.w = { x: cx + 3, y: cy - 3 };`;
  await scene('fear', new Function(`${prep}
    set(a, (q) => { q.d.nerve = -1; }); a.job = 'Farmer'; c.w = { x: cx + 9, y: cy + 9 };
    const P = [[2.2, -.9], [2.6, .3], [1.9, 1.2], [3.1, -.2]]; for (const [dx, dy] of P) { ZH.spawn(Math.floor(cx), Math.floor(cy), 'walker'); const z = S.z[S.z.length - 1]; z.w = { x: cx + dx, y: cy + dy }; z.mode = 'zchase'; z.target = a; z.stateTicks = 0; }
    a.fear = 80; say(a, 'Too many of them!', 'shout'); ZH.emote(c, '😨', 200, true); return { x: cx + 1.3, y: cy };`));
  await scene('hold', new Function(`${prep}
    set(a, (q) => { q.d.nerve = 1; }); set(c, (q) => { q.d.nerve = -1; });
    for (const [dx, dy] of [[3, -.8], [3.4, .4], [2.9, 1.3]]) { ZH.spawn(Math.floor(cx), Math.floor(cy), 'walker'); const z = S.z[S.z.length - 1]; z.w = { x: cx + dx, y: cy + dy }; z.mode = 'zchase'; z.target = c; z.stateTicks = 0; }
    say(a, 'Hold together! Back to back!', 'shout'); ZH.emote(c, '😤', 400, true); return { x: cx + 1, y: cy };`));
  await scene('raid', new Function(`${prep}
    set(a, (q) => { q.d.nerve = -1; }); set(c, (q) => { q.d.heart = -1; }); say(a, "Raiders! I'm getting inside."); ZH.emote(a, '😰', 400, true);
    say(c, 'Hey! Put our food down!', 'shout'); return { x: cx + .6, y: cy };`));
  await scene('drag', new Function(`${prep}
    c.mode = 'down'; c.hp = 0; c.bleed = 3000; c.w = { x: cx + 1, y: cy + .3 }; say(a, "I've got you. Hold on.", 'shout'); return { x: cx + .5, y: cy };`));
  await scene('tired', new Function(`${prep}
    a.fightT = 3000; say(a, 'I need a breather.'); ZH.emote(c, '💪', 400, true); return { x: cx + .6, y: cy };`));
  await scene('memory', new Function(`${prep}
    set(a, (q) => { q.d.nerve = -1; }); say(a, "Not going back there. That's where they got me."); return { x: cx + .6, y: cy };`));
  await scene('checkin', new Function(`${prep}
    say(c, 'You okay after last night?'); setTimeout(() => {}, 0); ZH.emote(a, '😔', 400, true); return { x: cx + .6, y: cy };`));
  await p.waitForTimeout(300);
  await scene('checkin2', new Function(`${prep}
    say(a, "I didn't sleep. But I'm here."); ZH.emote(c, '🤝', 400, true); return { x: cx + .6, y: cy };`));
  await scene('share', new Function(`${prep}
    set(a, (q) => { q.d.heart = 1; }); say(a, 'Here, take half. I ate earlier.'); ZH.emote(c, '🍞', 400, true); return { x: cx + .6, y: cy };`));
  await scene('grumble', new Function(`${prep}
    set(a, (q) => { q.d.heart = -1; }); say(a, "Who's been eating double?"); ZH.emote(c, '😒', 400, true); return { x: cx + .6, y: cy };`));
  await scene('party', new Function(`${prep}
    S.hour = 20; say(a, 'Nobody went down last night!', 'shout'); ZH.emote(c, '🎉', 400, true); ZH.emote(d, '🎉', 400, true); d.w = { x: cx - .4, y: cy + 1 }; return { x: cx + .5, y: cy + .3 };`));
  console.log(p.errs.slice(0, 3)); await b.close();
})();
