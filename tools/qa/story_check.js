// tools/qa/story_check.js — getting to know a few at a time (owner, 20 Dec: "Yes build it first"): each person's story, the story of the night
// at the top of the morning report, the 7:00 spotlight on two people with Follow, "A moment" for the followed, and "Their story" on the card.
// Three phone sizes; pictures runs/ui_samples/story_<what>_<size>.png. Off with window.ZH_STORY = 0.
// Usage: node tools/qa/story_check.js   (serve the repo on :8765 first)
const Q = require('./lib'), path = require('path'), OUT = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok ' + m); };
(async () => {
  const b = await Q.launch();
  for (const [tag, w, h] of [['phoneS', 360, 740], ['phone', 390, 844], ['phoneL', 430, 932]]) {
    console.log(tag, w + 'x' + h);
    const p = await Q.page(b, { w, h, look: '', expose: 'persOf,persHtml,morningReport,showEventPopup,addBond,BOND' });
    p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e)));
    await Q.newGame(p); await Q.clearCards(p); await p.waitForTimeout(800); await Q.clearCards(p);
    await p.addStyleTag({ content: '.radioCard,#radioLive,#alertPop{display:none!important}' });
    const r = await p.evaluate(() => { const S = ZH.S, H = window.ZH_HUMAN, out = {}; S.campAt = 0; S.day = 6; S.z.length = 0; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9;
      const [a, c, d, e] = S.sv; for (const q of S.sv) { q.pers = JSON.parse(JSON.stringify(ZH.persOf(q))); q.pers.story = []; q.rel = {}; } S.stNight = []; S.follow = null; S.spotD = 0;
      /* a night: a rescue, a cover, a new friendship */
      S.hour = 23; H.hbSaved(c, a); H.story(d, 'Covered ' + e.name + ' as they fell back', 3, d.name.split(' ')[0] + ' stepped in to cover ' + e.name.split(' ')[0] + '.', [d.id, e.id]); ZH.addBond(d, e, 60);
      out.night = (S.stNight || []).map((x) => x.t);
      S.hour = 6; const html = ZH.morningReport({ kills: S.kills || 0, h: [], st: null, by: {} }, 12, 0, [], [], 0, 'A quiet one.');
      out.report = { has: /The story of the night/.test(html), names: [a, c].every((q) => html.includes(q.name.split(' ')[0])), lines: (html.match(/class="phR tall"/g) || []).length, cleared: (S.stNight || []).length };
      out.card = /Their story/.test(ZH.persHtml(a, (i, x, y) => `<t>${x} ${y}</t>`, (x, y) => `<r>${x} ${y}</r>`)) && /Pulled out of a fight/.test(ZH.persHtml(a, (i, x, y) => `<t>${x} ${y}</t>`, (x, y) => `<r>${x} ${y}</r>`));
      document.querySelectorAll('#eventModal button').forEach((x) => x.click()); S.hour = 7; H.spotlight(); out.spotD = S.spotD === S.day;
      return out; });
    for (let k = 0; k < 6; k++) { await p.waitForTimeout(700); const t = await p.evaluate(() => { const m = document.getElementById('eventModal'); return m ? m.textContent : ''; }); if (/Today: /.test(t)) break; await p.evaluate(() => { const bs = [...document.querySelectorAll('#eventModal button')]; if (bs.length && !bs.some((x) => /Follow/.test(x.textContent))) bs[bs.length - 1].click(); }); }
    r.spot = await p.evaluate(() => { const m = document.getElementById('eventModal'); return { title: (m && m.textContent.match(/Today: \S+ and \S+?(?=[A-Z])/) || [''])[0], follow: !!(m && /Follow them today/.test(m.textContent)) }; });
    console.log(JSON.stringify(r));
    ok(r.night.length >= 2, 'night events become lines for the night story ' + r.night.length);
    ok(r.report.has && r.report.names && r.report.lines >= 2 && r.report.lines <= 4 && r.report.cleared === 0, 'morning report opens with the story of the night (named people, up to 3 lines) ' + JSON.stringify(r.report));
    ok(r.card, "the person's card shows their story");
    ok(/Today: /.test(r.spot.title) && r.spot.follow, '7:00: spotlight card on two people with Follow ' + JSON.stringify(r.spot));
    await p.waitForTimeout(1500); await Q.shot(p, `${OUT}/story_spot_${tag}.png`);
    /* the card fits on the screen */
    const fit = await p.evaluate(() => { const bx = document.querySelector('#eventModal .evBox') || document.querySelector('#eventModal > *'); if (!bx) return null; const r = bx.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, h: innerHeight, left: r.left, right: r.right, w: innerWidth }; });
    ok(fit && fit.top >= 0 && fit.bottom <= fit.h && fit.left >= 0 && fit.right <= fit.w, 'spotlight card fits the screen ' + JSON.stringify(fit));
    await p.evaluate(() => { const bt = [...document.querySelectorAll('#eventModal button')].find((x) => /Follow/.test(x.textContent)); if (bt) bt.click(); });
    await p.waitForTimeout(400);
    const f = await p.evaluate(() => { const S = ZH.S, H = window.ZH_HUMAN; const fo = S.follow; if (!fo) return null; const q = S.sv.find((x) => x.id === fo.ids[0]); S.hour = 14; q.momentT = 0; const m0 = (S.hbStat || {}).moment || 0; H.story(q, 'Answered a call for help', 2); return { ids: fo.ids.length, moment: ((S.hbStat || {}).moment || 0) - m0 }; });
    ok(f && f.ids === 2 && f.moment === 1, 'Follow: a moment banner when something happens to them by day ' + JSON.stringify(f));
    await p.waitForTimeout(700); await Q.shot(p, `${OUT}/story_moment_${tag}.png`);
    /* the morning report itself, in the phone look */
    await p.evaluate(() => { const S = ZH.S, H = window.ZH_HUMAN, [a, c, d, e] = S.sv; document.querySelectorAll('#eventModal button').forEach((x) => x.click()); S.hour = 22; H.hbSaved(c, a); H.story(d, 'Covered ' + e.name, 3, d.name.split(' ')[0] + ' stepped in to cover ' + e.name.split(' ')[0] + ' as they fell back.', [d.id, e.id]); H.story(e, 'Knocked down', 2, e.name.split(' ')[0] + ' was knocked down by the woodpile.');
      S.hour = 6; ZH.showEventPopup({ title: 'Last night', report: ZH.morningReport({ kills: S.kills || 0, h: [3, 9, 14, 20], st: null, by: {} }, 20, 0, [], [e.name], 0, 'They keep coming. So do we.'), buttons: [{ label: 'Good morning' }] }); });
    await p.waitForTimeout(1200); await Q.shot(p, `${OUT}/story_report_${tag}.png`);
    const off = await p.evaluate(() => { window.ZH_STORY = 0; const S = ZH.S, H = window.ZH_HUMAN; S.stNight = []; S.hour = 23; H.story(S.sv[0], 'x', 5, 'y'); const n = (S.stNight || []).length; S.spotD = 0; S.hour = 7; const m = document.getElementById('eventModal'); document.querySelectorAll('#eventModal button').forEach((x) => x.click()); H.spotlight(); const sp = !!(m && /Today: /.test(m.textContent)); delete window.ZH_STORY; return { n, sp }; });
    ok(off.n === 0 && !off.sp, 'ZH_STORY = 0 turns it off ' + JSON.stringify(off));
    ok(!p.errs.length, 'no page errors ' + p.errs.slice(0, 2).join(' | '));
    await p.close();
  }
  await b.close(); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
})();
