// tools/qa/title_fit_check.js [tag] — overnight UI hunt, 20 Dec (3D.585). In the phone look a menu's large title is cut with "…" when it is long
// for the phone: "Upgrade T…" on a 320x568 phone (level 20 test town), and long building names on their pages. Checks at 390x844, 360x640 and
// 320x568, with and without the ‹ back link: every menu title the game uses (showPanel's fixed titles, every building's name, long faction
// names) is shown whole (not cut with …, and its words inside the title bar, not over its top or bottom edge).
// Serve the repo first (ZH_BASE) or ZH_NOSERVER=1. Exit 0 ok, 1 a check failed.
const Q = require('./lib'); const TAG = process.argv[2] || ''; let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
const FIXED = ['Assign worker', 'Build', 'Event log', 'Explore', 'Guard Post', 'Guide', 'Inventory', 'Jobs', 'More', 'Memories', 'Messages', 'Moth FM', 'People', 'Stronghold practice', 'Town', 'Trader', 'Upgrade Town', 'Wallet', 'Control Center', 'Settings', 'Field Notes', 'How to play'];
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'showPanel' }); await Q.newGame(p);
  for (let i = 0; i < 6; i++) { await p.evaluate(() => { const x = [...document.querySelectorAll('#eventModal button')].find((b) => /no more tips/i.test(b.textContent)); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(400); }
  if (TAG) ok(await p.evaluate(() => ZH.BUILD_TAG) === TAG, 'build tag is ' + TAG);
  const titles = FIXED.concat(await p.evaluate(() => Object.values(ZH.Wd.DEFS).filter((d) => d && d.name && !d.hidden).map((d) => d.name)));
  for (const [w, h] of [[390, 844], [360, 640], [320, 568]]) { const n = `${w}x${h}`; await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700);
    const cut = await p.evaluate((T) => { const out = []; for (const back of [null, () => {}]) for (const t of T) { ZH.showPanel(t, back); const e = document.getElementById('it'), ph = e.parentElement.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(e); const rr = rg.getBoundingClientRect();
      if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) out.push(`${t}${back ? ' (with ‹)' : ''} (${e.scrollWidth}>${e.clientWidth})`);
      else if (rr.top < ph.top - 1 || rr.bottom > ph.bottom + 1) out.push(`${t}${back ? ' (with ‹)' : ''} words ${Math.round(rr.top)}..${Math.round(rr.bottom)} outside the title bar ${Math.round(ph.top)}..${Math.round(ph.bottom)}`);
      else { const hb = e.getBoundingClientRect(), bk = document.getElementById('pBack'), bv = bk && getComputedStyle(bk).display !== 'none' ? bk.getBoundingClientRect().right : -1e9, cx = document.getElementById('closeInfo').getBoundingClientRect().left;
        const lines = new Set([...rg.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top))).size; if (lines > 1 && getComputedStyle(e).overflow !== 'visible') out.push(`${t}${back ? ' (with ‹)' : ''} on ${lines} lines in a box that clips (the first letters lose their left edge)`);
        else if (rr.left < Math.max(hb.left, bv) - 1.5 || rr.right > Math.min(hb.right, cx) + 1.5) out.push(`${t}${back ? ' (with ‹)' : ''} words ${Math.round(rr.left)}..${Math.round(rr.right)} reach past the title's room ${Math.round(Math.max(hb.left, bv))}..${Math.round(Math.min(hb.right, cx))}`); } } try { ZH.closeP(); } catch (e) {} return out; }, titles.concat(['Greenwater Commune', 'Quarantine Command', 'The Overrun Clinic']));
    console.log(n, titles.length, 'titles,', cut.length, 'cut:', cut.join('; '));
    ok(!cut.length, `${n}: every title shown whole (${cut.length} cut)`);
    if (w === 320) for (const [f, fn] of [['upgrade', () => ZH.showUpgrade()], ['practice', () => ZH.showPanel('Stronghold practice')], ['obstacle', () => ZH.showPanel('Obstacle Course')]]) { for (let i = 0; i < 4; i++) { await p.evaluate(() => { const x = [...document.querySelectorAll('#eventModal button')].find((b) => /no more tips/i.test(b.textContent)); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(200); } await p.evaluate(`(${fn})()`); await p.waitForTimeout(400);
      const o = await p.evaluate(() => { const r = (e) => e.getBoundingClientRect(), t = r(document.getElementById('it')), x = r(document.getElementById('closeInfo')), ib = r(document.getElementById('ib')); return { tb: Math.round(t.bottom), ibt: Math.round(ib.top), tr: Math.round(t.right), xl: Math.round(x.left) }; });
      ok(o.tb <= o.ibt + 1 && o.tr <= o.xl + 1, `${n} ${f}: the title stays above the list and left of the close (${JSON.stringify(o)})`);
      await p.screenshot({ path: require('path').join(__dirname, `../../runs/ui_samples/title_fit_${f}_${n}.png`) }); } }
  ok(!(p.errs || []).length, 'no page errors ' + JSON.stringify((p.errs || []).slice(0, 3)));
  await b.close(); console.log(bad ? `FAILED (${bad})` : 'PASS'); process.exit(bad ? 1 : 0); })();
