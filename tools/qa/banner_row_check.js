// tools/qa/banner_row_check.js [tag] — overnight UI hunt, 20 Dec (3D.585). Upgrade Town's Banners row in the phone look wrote "🏚 raised  ⚔ raised
// 🤝 raised" one after the other, so in a level 20 town it ran off the card on a 320x568 phone (the words cut at the card's edge). Checks at 390x844,
// 360x640 and 320x568, with three and with five Banners (some raised, some ready): the row's words fit inside the row (nothing cut, no "…"),
// every Banner's sign is there and "raised" / "ready" each show once. Serve the repo first (ZH_BASE) or ZH_NOSERVER=1. Exit 0 ok, 1 a check failed.
const Q = require('./lib'); const TAG = process.argv[2] || ''; let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '' }); await Q.newGame(p);
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { const x = [...document.querySelectorAll('#eventModal button')].find((b) => /no more tips/i.test(b.textContent)); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(400); }
  if (TAG) ok(await p.evaluate(() => ZH.BUILD_TAG) === TAG, 'build tag is ' + TAG);
  const sets = { three: [['stronghold', 1], ['faction', 1], ['ally', 1]], five: [['stronghold', 1], ['faction', 1], ['ally', 0], ['civic', 0], ['community', 1]] };
  for (const [w, h] of [[390, 844], [360, 640], [320, 568]]) { const n = `${w}x${h}`; await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(600);
    for (const [k, B] of Object.entries(sets)) {
      const m = await p.evaluate((B) => { ZH.S.banners = B.map(([route, used]) => ({ route, used: !!used, day: 1 })); ZH.showUpgrade();
        const row = [...document.querySelectorAll('#ib .phR')].find((r) => /^Banners/.test(r.textContent.trim())); if (!row) return null; const v = row.querySelector('.v'), rr = row.getBoundingClientRect(), vr = v.getBoundingClientRect(), card = row.closest('.phCard').getBoundingClientRect();
        return { t: v.textContent, cut: v.scrollWidth > v.clientWidth + 1, vr: Math.round(vr.right), rr: Math.round(rr.right), cr: Math.round(card.right), vl: Math.round(vr.left), kr: Math.round(row.querySelector('.k').getBoundingClientRect().right) }; }, B);
      ok(!!m, `${n} ${k}: Upgrade has a Banners row`); if (!m) continue; console.log(n, k, JSON.stringify(m));
      ok(!m.cut && m.vr <= m.cr + 1 && m.vl >= m.kr, `${n} ${k}: "${m.t}" fits in the row (ends ${m.vr}, card ${m.cr})`);
      const used = B.filter((x) => x[1]).length, ready = B.length - used;
      ok((used ? /raised/.test(m.t) : true) && (ready ? /ready/.test(m.t) : !/ready/.test(m.t)) && (m.t.match(/raised/g) || []).length <= 1, `${n} ${k}: says raised / ready once each ("${m.t}")`); }
    await p.evaluate(() => { try { ZH.closeP(); } catch (e) {} }); }
  ok(!(p.errs || []).length, 'no page errors ' + JSON.stringify((p.errs || []).slice(0, 3)));
  await b.close(); console.log(bad ? `FAILED (${bad})` : 'PASS'); process.exit(bad ? 1 : 0); })();
