// tools/qa/spotlight_mock.js — quick look at "getting to know a few survivors at a time" (owner, 20 Dec, on a call: "with so many survivors,
// you can't really get engaged with so many different stories"; "do a quick quick one for that ... See what it looks like").
// Mockups drawn inside the real game with its own cards and faces; nothing here is a game feature yet.
const Q = require('./lib'), path = require('path'), OUT = path.join(__dirname, '../../runs/ui_samples');
(async () => { const b = await Q.launch();
  const p = await Q.page(b, { expose: 'showEventPopup,pplFace,centerOn,cam,bark,emote', look: '', dsf: 2 }); await Q.newGame(p); await Q.clearCards(p);
  await p.addStyleTag({ content: '.radioCard,#radioLive,#alertPop,#tipsBar{display:none!important}' });
  await p.evaluate(() => { const S = ZH.S; S.day = 12; S.hour = 7; S.z.length = 0; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; });
  const close = () => p.evaluate(() => { document.querySelectorAll('#eventModal button').forEach((x) => x.click()); document.querySelectorAll('.mockToast').forEach((x) => x.remove()); });
  const names = await p.evaluate(() => ZH.S.sv.slice(0, 4).map((q) => q.name.split(' ')[0]));
  const [A, M, D, L] = names;
  const face = (i) => `ZH.pplFace(ZH.S.sv[${i}], '')`;
  /* 1: the morning spotlight: two people to watch today, and why */
  await close(); await p.evaluate(new Function(`const f = (i) => ZH.pplFace(ZH.S.sv[i], ''); ZH.showEventPopup({ title: "Today: ${A} and ${M}", text:
    '<div style="display:flex;gap:14px;justify-content:center;margin:6px 0 10px">' + [0, 1].map((i) => '<div style="text-align:center;width:96px"><div style="transform:scale(1.5);margin:14px 0 18px">' + f(i) + '</div><b>' + ZH.S.sv[i].name.split(' ')[0] + '</b><div style="font-size:12px;opacity:.8">' + ['Jumpy · Big-hearted', 'Steady · Private'][i] + '</div></div>').join('') + '</div>' +
    '<div style="font-size:15px;line-height:1.45">${M} pulled ${A} out of the crowd last night. ${A} hasn\\'t said thank you yet.<br><br>${A} is shaken this morning and staying close to the walls.</div>',
    buttons: [{ label: '⭐ Follow them today', rec: true }, { label: 'Later' }] });`)); await p.waitForTimeout(1800); await Q.shot(p, `${OUT}/spot_1_morning.png`);
  /* 2: a moment, as it happens: a small card at the top, the game keeps running */
  await close(); await p.evaluate(new Function(`const S = ZH.S, [a, m] = S.sv; const W = ZH.Wd.BUILD, cx = (W.x0 + W.x1) / 2 + .5, cy = W.y1 + 2.2; a.w = { x: cx, y: cy }; m.w = { x: cx + 1.2, y: cy + .2 }; for (const q of S.sv) { q.mode = 'free'; q.bark = null; q.barkNext = 0; }
    S.hour = 14; ZH.cam.z = 2; ZH.centerOn(cx + .6, cy); ZH.bark(a, 'x', {}, { pri: 3, line: 'You pulled me out. Thank you.', f: 900 }); ZH.emote(m, '🙂', 900, true);
    const d = document.createElement('div'); d.className = 'mockToast'; d.style.cssText = 'position:fixed;left:12px;right:12px;top:118px;z-index:99;background:rgba(18,22,28,.9);color:#fff;border-radius:18px;padding:10px 12px;display:flex;gap:10px;align-items:center;font:14px/1.35 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.12)';
    d.innerHTML = '<div style="display:flex">' + ZH.pplFace(a, '') + ZH.pplFace(m, '') + '</div><div style="flex:1"><b style="color:#ffd56b">⭐ A moment</b><br>${A} finally thanked ${M} for last night. They\\'re friends now.</div><div style="font-size:20px">›</div>';
    document.body.appendChild(d);`)); await p.waitForTimeout(2500); await Q.shot(p, `${OUT}/spot_2_moment.png`);
  /* 3: the story of the night, three short lines about named people, instead of numbers only */
  await close(); await p.evaluate(new Function(`const f = (i) => ZH.pplFace(ZH.S.sv[i], ''); const row = (i, t) => '<div style="display:flex;gap:10px;align-items:flex-start;margin:8px 0;text-align:left">' + f(i) + '<div style="flex:1;font-size:14px;line-height:1.4">' + t + '</div></div>';
    ZH.showEventPopup({ title: 'The story of night 12', text: row(0, '<b>${A}</b> shouted <i>"I can\\'t hold this!"</i> and fell back. <b>${M}</b> stepped in to cover.') + row(2, '<b>${D}</b> went down by the woodpile. <b>${L}</b> dragged ${D} to the clinic.') + row(1, 'Nobody died. <b>${D}</b> won\\'t go near the woodpile for a few days.') + '<div style="font-size:12px;opacity:.7;margin-top:8px">🧟 41 stopped · 🩹 2 hurt · 🏚 1 damaged</div>',
    buttons: [{ label: 'Good morning', rec: true }] });`)); await p.waitForTimeout(1800); await Q.shot(p, `${OUT}/spot_3_night.png`);
  /* 4: someone's own story, a short timeline on their card */
  await close(); await p.evaluate(new Function(`const s = ZH.S.sv[0]; const ev = [['Day 3', 'Arrived with nothing but a kitchen knife'], ['Day 5', 'Became friends with ${D} over the radio'], ['Day 9', 'Hid from raiders in the storehouse'], ['Day 12', 'Pulled out of a crowd by ${M}'], ['Day 12', 'Thanked ${M}. Friends now']];
    ZH.showEventPopup({ title: s.name + "'s story", text: '<div style="display:flex;justify-content:center;margin:4px 0 12px"><div style="transform:scale(1.6);margin:12px">' + ZH.pplFace(s, '') + '</div></div><div style="text-align:left">' + ev.map(([d, t], i) => '<div style="display:flex;gap:10px;margin:7px 0"><div style="width:52px;font-size:12px;opacity:.7;padding-top:2px">' + d + '</div><div style="flex:1;font-size:14px;line-height:1.35;border-left:2px solid ' + (i >= 3 ? '#ffd56b' : 'rgba(255,255,255,.25)') + ';padding-left:10px">' + t + '</div></div>').join('') + '</div>',
    buttons: [{ label: '⭐ Following', rec: true }, { label: 'Close' }] });`)); await p.waitForTimeout(1800); await Q.shot(p, `${OUT}/spot_4_story.png`);
  console.log(names, p.errs ? p.errs.slice(0, 3) : ''); await b.close();
})();
