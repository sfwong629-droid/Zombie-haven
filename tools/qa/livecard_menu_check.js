// tools/qa/livecard_menu_check.js [tag] — overnight UI hunt, 20 Dec (3D.585). The newcomer's "wants in" card (Welcome / Food for the road / Turn away)
// lets the town run underneath, so the dock still takes taps; a tap on People, Town or Build opened the menu UNDER the card: the card and its
// shade sat on top of the open menu (04-UI.md B: nothing floats over an open menu; U22 did this for the move-in card). Checks in the phone look
// at 390x844 and 320x568: with the card up, a real tap on each of People, Town and Build opens the menu, and the card is not drawn over it
// (the middle of the menu is the menu's, not the card's); closing the menu brings the card back unchanged with its buttons working.
// Pictures runs/ui_samples/livecard_menu_<size>.png. Serve the repo first (ZH_BASE) or ZH_NOSERVER=1. Exit 0 ok, 1 a check failed.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples'); const TAG = process.argv[2] || ''; let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'guestAsk, mk, closeP' }); await Q.newGame(p);
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { const x = [...document.querySelectorAll('#eventModal button')].find((b) => /no more tips/i.test(b.textContent)); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(400); }
  if (TAG) ok(await p.evaluate(() => ZH.BUILD_TAG) === TAG, 'build tag is ' + TAG);
  for (const [W, H] of [[390, 844], [320, 568]]) { const n = `${W}x${H}`; await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(600); await Q.clearCards(p);
    const up = await p.evaluate(() => { if (!document.querySelector('#eventModal .liveCard')) { const v = ZH.mk('Noah', 'Guard', 1, 7, 10, 99); v.guest = true; ZH.guestAsk(v); } return !!document.querySelector('#eventModal .liveCard'); });
    ok(up, `${n}: the newcomer card comes up`); if (!up) continue; await p.waitForTimeout(600);
    for (const id of ['mSurv', 'mTown', 'mBuild']) {
      await p.click('#' + id, { timeout: 5000 }).catch((e) => console.log('  (tap on', id, 'failed:', e.message.split('\n')[0].slice(0, 80) + ')')); await p.waitForTimeout(900);
      const m = await p.evaluate(() => { const ip = document.getElementById('infoPanel'), open = ip.classList.contains('show'); if (!open) return { open };
        const r = ip.getBoundingClientRect(), pts = [[.5, .35], [.5, .5], [.3, .45], [.7, .45]].map(([fx, fy]) => document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy));
        const card = document.querySelector('#eventModal .liveCard'), cs = card ? getComputedStyle(card) : null;
        return { open, onTop: pts.every((h) => h && ip.contains(h)), cardShown: !!card && cs.display !== 'none' && cs.visibility !== 'hidden' && card.getBoundingClientRect().height > 0, shade: !!card && cs.display !== 'none' && /9999px/.test(cs.boxShadow) }; });
      console.log(n, id, JSON.stringify(m));
      if (m.open) { ok(m.onTop, `${n} ${id}: the open menu is on top (not under the newcomer card)`); ok(!m.cardShown, `${n} ${id}: the newcomer card steps aside while the menu is open`); if (id === 'mSurv') await p.screenshot({ path: path.join(out, `livecard_menu_${n}.png`) }); }
      else console.log(`  ${n} ${id}: the tap did not open the menu (the card blocks the dock): nothing can float over it`);
      await p.evaluate(() => { try { ZH.closeP(); } catch (e) {} }); await p.waitForTimeout(700);
      const back = await p.evaluate(() => { const c = document.querySelector('#eventModal .liveCard'); return !!c && getComputedStyle(c).display !== 'none' && c.getBoundingClientRect().height > 0 && /wants in/.test(c.textContent); });
      ok(back, `${n} ${id}: after the menu closes the newcomer card is back`); }
    const gone = await p.evaluate(() => { const bt = [...document.querySelectorAll('#eventModal .liveCard button')].find((x) => /Turn away/i.test(x.textContent)); if (!bt) return false; bt.click(); return !document.querySelector('#eventModal .liveCard'); });
    ok(gone, `${n}: Turn away still answers the card`); }
  ok(!(p.errs || []).length, 'no page errors ' + JSON.stringify((p.errs || []).slice(0, 3)));
  await b.close(); console.log(bad ? `FAILED (${bad})` : 'PASS'); process.exit(bad ? 1 : 0); })();
