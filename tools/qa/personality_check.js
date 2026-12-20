// tools/qa/personality_check.js — personality, step 1 (owner, 20 Dec 2026: "add personalities", "Yes, start with step 1 now").
// Every survivor has five dials, a sleep type, habits, likes and a dislike (s.pers), made once from the name and id; the founders are set by hand.
// The poster shows at most three words; the About tab has a Personality section. Nothing about how anyone plays changes.
// Usage: node tools/qa/personality_check.js [sizes]   (serve the repo on :8765 first, or ZH_NOSERVER=1)
const Q = require('./lib'); const path = require('path'), fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples'); fs.mkdirSync(out, { recursive: true });
const sizes = (process.argv[2] || 'phone:390x844,phoneN:320x568,phoneL:430x932').split(',').map((s) => { const [n, d] = s.split(':'), [w, h] = d.split('x').map(Number); return { n, w, h }; });
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else if (process.env.V) console.log('  ok ' + m); };
(async () => {
  const b = await Q.launch(); let first = true;
  for (const z of sizes) {
    console.log(z.n, z.w + 'x' + z.h);
    const p = await Q.page(b, { w: z.w, h: z.h, look: '', dsf: process.env.DSF ? +process.env.DSF : 1, expose: 'showSurvivors,unitPanel,unitExtra,persOf,persWords,makePers,PDIALS,HABITS,LIKES,TRAITS,TRAIT_KEYS' });
    p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e)));
    await Q.newGame(p); await Q.clearCards(p); await p.waitForTimeout(1500); await Q.clearCards(p);
    if (first) {   /* the rules, once: 400 made-up people of every trait */
      const r = await p.evaluate(() => { const fails = []; const seen = {}; let two = 0;
        for (let i = 0; i < 400; i++) { const tr = ZH.TRAIT_KEYS[i % ZH.TRAIT_KEYS.length], s = { name: 'Test' + i, id: 1000 + i, trait: tr }, a = ZH.makePers(s), b2 = ZH.makePers({ ...s });
          if (JSON.stringify(a) !== JSON.stringify(b2)) fails.push('not the same twice ' + i);
          const out = Object.values(a.d).filter((v) => v).length; if (out < 1 || out > 3) fails.push('stand-out dials ' + out + ' for ' + i); if (out >= 2) two++;
          if (!['early', 'regular', 'owl'].includes(a.sleep)) fails.push('sleep ' + a.sleep);
          if (!a.habits.length || a.habits.length > 3 || a.habits.some((h) => !ZH.HABITS[h]) || new Set(a.habits).size !== a.habits.length) fails.push('habits ' + a.habits);
          if ((a.habits.includes('light') && a.habits.includes('heavy')) || (a.habits.includes('neat') && a.habits.includes('messy'))) fails.push('clashing habits ' + a.habits);
          if (a.likes.length !== 2 || a.likes[0] === a.likes[1] || !a.dislike || a.likes.includes(a.dislike) || [...a.likes, a.dislike].some((k) => !ZH.LIKES[k])) fails.push('likes ' + a.likes + ' / ' + a.dislike);
          const want = { brave: () => a.d.nerve === 1, cautious: () => a.d.nerve === -1, diligent: () => a.d.drive === 1, loner: () => a.d.social === -1, owl: () => a.sleep === 'owl', caring: () => a.habits.includes('caring'), eater: () => a.habits.includes('eater'), scrounger: () => a.habits.includes('scrounger') }[tr];
          if (want && !want()) fails.push('trait ' + tr + ' not on its dial or habit');
          for (const [k, v] of Object.entries(a.d)) seen[k + v] = (seen[k + v] || 0) + 1; }
        const q = ZH.makePers({ name: 'Quinn', id: 77, trait: 'eater', quirk: 'Afraid of the dark' }), q2 = ZH.makePers({ name: 'Rae', id: 78, trait: 'diligent', quirk: 'Up before dawn, every day' });
        if (!q.habits.includes('dark')) fails.push('a newcomer\'s "Afraid of the dark" is not a habit'); if (q2.sleep !== 'early') fails.push('"Up before dawn" is not an early bird');
        const every = ZH.PDIALS.every((x) => seen[x.k + '1'] > 20 && seen[x.k + '-1'] > 20);
        return { fails: fails.slice(0, 8), n: fails.length, two, every }; });
      ok(!r.n, 'the rules hold for 400 made-up people ' + JSON.stringify(r.fails)); ok(r.every, 'every dial turns up at both ends'); ok(r.two > 150 && r.two < 370, 'most stand out on two dials (two in three, plus the trait\'s own) (' + r.two + ' of 400)');
    }
    /* the town's own people */
    const ppl = await p.evaluate(() => ZH.S.sv.map((s) => ({ name: s.name, founder: s.founder || '', w: ZH.persWords(s), p: JSON.parse(JSON.stringify(ZH.persOf(s))) })));
    ok(ppl.length >= 3, 'people in town: ' + ppl.map((x) => x.name + ' (' + x.w.join(', ') + ')').join('; '));
    ok(ppl.every((x) => x.w.length >= 1 && x.w.length <= 3), 'everyone shows one to three words');
    const M = ppl.find((x) => x.founder === 'Marcus'), B = ppl.find((x) => x.founder === 'Ben');
    if (M) ok(M.w.join() === 'Steady,Big-hearted,Cheerful' && M.p.sleep === 'early', 'Marcus is set by hand from the story (' + M.w + ')');
    if (B) ok(B.p.d.drive === 1 && B.p.habits.includes('green'), 'Ben is set by hand: hard-working, green thumb');
    /* saved with the town, and the same after a reload of the save */
    const sv = await p.evaluate(() => { const o = JSON.parse(JSON.stringify(ZH.serialize())); const s0 = ZH.S.sv[0]; const keep = JSON.stringify(s0.pers); delete s0.pers; const again = JSON.stringify(ZH.persOf(s0)); return { saved: (o.sv || (o.S && o.S.sv) || []).every((q) => q.pers && q.pers.d), same: keep === again }; });
    ok(sv.saved, 'the personality is in the save'); ok(sv.same, 'made again from the name and id it comes out the same');
    for (const who of [0, 1, 2, 3].slice(0, Math.min(4, ppl.length))) {
      await p.evaluate((i) => { window.__who = ZH.S.sv[i]; ZH.unitPanel(ZH.S.sv[i]); }, who); await p.waitForTimeout(700); await Q.clearCards(p);
      const m = await p.evaluate(() => { const r = (e) => { const q = e.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height, r: q.right, b: q.bottom }; }, l = document.querySelector('.phPoster .phPersL'), po = document.querySelector('.phPoster');
        return { l: l && l.textContent.trim(), lr: l && r(l), po: po && r(po), h2: po && r(po.querySelector('h2')), vw: innerWidth }; });
      const want = ppl[who].w.join(' · ');
      ok(m.l && m.l.startsWith(want), ppl[who].name + ': the poster line reads "' + want + '" (' + m.l + ')');
      ok(m.lr && m.po && m.lr.x >= m.po.x && m.lr.r <= m.po.r + 1 && m.lr.b <= m.po.b + 1 && m.lr.h <= 24, ppl[who].name + ': the line fits on one row inside the poster ' + JSON.stringify(m.lr));
      ok(m.h2 && m.lr && m.h2.y >= m.po.y + 20, ppl[who].name + ': the name still sits on the poster');
      if (who === 0) await p.screenshot({ path: path.join(out, `personality_${z.n}_poster.png`) });
      await p.evaluate(() => document.querySelector('#unitExtra [data-tab="about"]').click()); await p.waitForTimeout(400); await Q.clearCards(p);
      const a = await p.evaluate(() => { const ip = document.getElementById('infoPanel').getBoundingClientRect(), secs = [...document.querySelectorAll('#unitExtra .phSec')], ps = secs.find((e) => e.textContent === 'Personality'), card = ps && ps.nextElementSibling;
        const rows = card ? [...card.querySelectorAll('.phR')].map((e) => { const q = e.getBoundingClientRect(); return { t: e.textContent, h: q.height, x: q.left, r: q.right }; }) : [];
        return { secs: secs.map((e) => e.textContent), rows, ipx: ip.left, ipr: ip.right, traitRows: [...document.querySelectorAll('#unitExtra .phR')].filter((e) => { const s = ZH.S.sv.find((q) => q === window.__who), t = s && ZH.TRAITS[s.trait]; return t && e.textContent.includes(t.bad); }).length, dbg: document.querySelectorAll('#unitExtra .phR').length + ':' + [...document.querySelectorAll('#unitExtra small')].map((e) => e.textContent.slice(0, 12)).join('|') }; });
      ok(a.secs.includes('Personality') && a.secs.indexOf('Personality') < a.secs.indexOf('Family and friends'), ppl[who].name + ': About has Personality before Family and friends (' + a.secs + ')');
      ok(a.rows.length >= 4 && a.rows.some((x) => /^Likes/.test(x.t)) && a.rows.some((x) => /^Dislikes/.test(x.t)) && a.rows.some((x) => /Sleep/.test(x.t)), ppl[who].name + ': dials, sleep, habits, likes and dislikes are listed');
      ok(a.rows.every((x) => x.h >= 44 && x.x >= a.ipx && x.r <= a.ipr + 1), ppl[who].name + ': every row is 44 px+ and inside the sheet');
      ok(a.traitRows === 1, ppl[who].name + ': the trait\'s effects are told once (' + a.traitRows + ' ' + a.dbg + ')');
      if (who < 2) { await p.evaluate(() => { const e = [...document.querySelectorAll('#unitExtra .phSec')].find((x) => x.textContent === 'Personality'); e.scrollIntoView({ block: 'start' }); }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, `personality_${z.n}_about_${who}.png`) }); }
      await p.evaluate(() => document.querySelector('#unitExtra [data-tab="stats"]').click()); await p.waitForTimeout(200);
    }
    ok(!p.errs.length, 'no page errors ' + JSON.stringify(p.errs.slice(0, 3)));
    await p.close(); first = false;
  }
  await b.close(); console.log(bad ? `FAILED (${bad})` : 'PASS'); process.exit(bad ? 1 : 0);
})();
