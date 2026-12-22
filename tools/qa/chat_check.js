// tools/qa/chat_check.js — UI chat, 3D.405 (W280 step 4, the Haven group chat that teaches; owner, 29 Nov: "Ok do it. If teaching something it
// should be send snip also. Show picture to teach").
// At three phone sizes, phone look, a new town with tips on:
//  - the first step comes as Ben's text in a chat head above the dock ("Well's dry. A barrel under the gutter would do."), with how? and Show me (44 px+), inside the screen;
//  - Show me rings the Build icon (the rest dimmed) and hides the head; Build opens with the ring on the Rain Barrel's tile;
//  - More → Messages lists The Haven first; its thread has Marcus's and Ben's texts; how? adds the steps as texts and a snip picture
//    (the Build icon, then the Rain Barrel's own picture, then "inside the fence", the last ringed); how? is not offered twice;
//  - a goal done adds a ✓ line; the next step comes as a new text; tips off: no chat head (the radio as before).
// Pictures: runs/ui_samples/chat_built_<head|ring|build|thread>_<size>.png.
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const p = await Q.page(b, { w, h, look: '', expose: 'BUILD_TAG, ui, closeP, showMore, showMessages, hvSend, hvDone, showHaven, tutTick' });
    await Q.newGame(p);
    if (n === 'phone') ok(+String(await p.evaluate(() => ZH.BUILD_TAG)).split('.')[1] >= 405, 'build before 3D.405');
    await p.evaluate(() => { ZH.S.introOff = false; ZH.S.hvOff = 0; ZH.S.tut = {}; ZH.S.stage = 0; ZH.tutTick(); ZH.ui(); });
    const tips = async () => { for (let k = 0; k < 4; k++) { await p.evaluate(() => { const g = [...document.querySelectorAll('#eventModal button')].find((x) => /got it/i.test(x.textContent)); if (g) g.click(); }); await Q.clearCards(p); await p.waitForTimeout(250); } };
    await tips();
    const hd = await p.evaluate(() => { const e = document.getElementById('hvHead'); if (!e) return null; const r = e.getBoundingClientRect(), d = document.getElementById('lmenu').getBoundingClientRect();
      return { t: e.querySelector('.hvHt .t').innerText.split('\n')[0], who: (e.querySelector('small') || {}).innerText, bs: [...e.querySelectorAll('button')].map((x) => [x.innerText.trim(), Math.round(x.getBoundingClientRect().height)]), above: r.bottom <= d.top, inside: r.left >= 0 && r.right <= innerWidth }; });
    ok(hd && hd.t === "The well's dry. Can we build a rain barrel?" && /Ben/.test(hd.who) && hd.above && hd.inside && hd.bs.some((x) => x[0] === 'Show me') && hd.bs.some((x) => x[0] === 'how?') && hd.bs.every((x) => x[1] >= 44), `${n}: the chat head: ${JSON.stringify(hd)}`);
    await p.screenshot({ path: path.join(out, `chat_built_head_${n}.png`) });
    await tips(); await p.evaluate(() => document.getElementById('hvShowB').click());   /* a new tip card may hide the head for a moment */ await p.waitForTimeout(300); await tips(); await p.evaluate(() => ZH.ui()); await p.waitForTimeout(200);
    const rg = await p.evaluate(() => { const r = document.getElementById('hvRing'), b = document.querySelector('#mBuild .dkI') || document.getElementById('mBuild'); if (!r) return null; const a = r.getBoundingClientRect(), c = b.getBoundingClientRect(); return { cx: Math.round(a.left + a.width / 2 - (c.left + c.width / 2)), cy: Math.round(a.top + a.height / 2 - (c.top + c.height / 2)), head: !!document.getElementById('hvHead') }; });
    ok(rg && Math.abs(rg.cx) <= 2 && Math.abs(rg.cy) <= 2 && !rg.head, `${n}: Show me rings Build: ${JSON.stringify(rg)}`);
    await p.screenshot({ path: path.join(out, `chat_built_ring_${n}.png`) });
    await tips(); await p.click('#mBuild', { force: true }); await p.waitForTimeout(700); await tips(); await p.evaluate(() => ZH.ui()); await p.waitForTimeout(300);
    const rb = await p.evaluate(() => { const r = document.getElementById('hvRing'), t = document.querySelector('#ib [data-b="barrel"]'); if (!r || !t) return { r: !!r, t: !!t }; const a = r.getBoundingClientRect(), c = t.getBoundingClientRect(); return { dx: Math.round(a.left + a.width / 2 - (c.left + c.width / 2)), dy: Math.round(a.top + a.height / 2 - (c.top + c.height / 2)) }; });
    ok(rb && Math.abs(rb.dx) <= 2 && Math.abs(rb.dy) <= 2, `${n}: in Build the ring is on the Rain Barrel: ${JSON.stringify(rb)}`);
    await p.screenshot({ path: path.join(out, `chat_built_build_${n}.png`) });
    await p.evaluate(() => { ZH.S.hvShow = null; ZH.closeP(); ZH.showMessages(); }); await p.waitForTimeout(300);
    const ms = await p.evaluate(() => [...document.querySelectorAll('#ib .msRow')].map((r) => r.dataset.k + ':' + r.innerText.replace(/\s+/g, ' ')));
    ok(ms[0] && /^haven:The Haven/.test(ms[0]), `${n}: Messages lists The Haven first: ${JSON.stringify(ms)}`);
    await tips(); await p.click('#ib .msRow[data-k="haven"]'); await p.waitForTimeout(300);
    let th = await p.evaluate(() => ({ b: [...document.querySelectorAll('#ib .txB')].map((e) => e.innerText), how: !!document.getElementById('hvHow2'), back: document.getElementById('pBack').dataset.t }));
    ok(th.b.includes("You got us out of there. So you tell us what we do next.") && th.b.includes("The well's dry. Can we build a rain barrel?") && th.how && th.back === 'Messages', `${n}: the thread: ${JSON.stringify(th)}`);
    await p.click('#hvHow2'); await p.waitForTimeout(300); await tips();
    th = await p.evaluate(() => { const s = document.querySelector('#ib .hvSnip'); return { b: [...document.querySelectorAll('#ib .txB')].map((e) => e.innerText), how: !!document.getElementById('hvHow2'),
      snip: s && [...s.querySelectorAll('.hvSt')].map((e) => (e.querySelector('b') || e).innerText.trim() + (e.classList.contains('on') ? '*' : '') + (e.querySelector('img') ? '[img]' : '') + (e.querySelector('.apT') ? '[app]' : '')) }; });
    ok(th.b.includes('how?') && th.b.includes('Tap Build, then Rain Barrel.') && !th.how && th.snip && th.snip.length === 3 && /^Build.*\[app\]/.test(th.snip[0]) && /Rain Barrel.*\[img\]/.test(th.snip[1]) && /inside the fence\*/.test(th.snip[2]), `${n}: how? gives the steps and a picture: ${JSON.stringify(th)}`);
    const sz = await p.evaluate(() => [...document.querySelectorAll('.hvReply button')].map((e) => Math.round(e.getBoundingClientRect().height)));
    ok(sz.length && sz.every((x) => x >= 44), `${n}: reply buttons 44 px+: ${sz}`);
    await p.screenshot({ path: path.join(out, `chat_built_thread_${n}.png`) });
    await p.evaluate(() => { ZH.closeP(); ZH.hvDone('start'); ZH.S.stage = 1; ZH.tutTick(); ZH.ui(); }); await p.waitForTimeout(300);
    const nx = await p.evaluate(() => ({ sys: ZH.S.hv.msgs.filter((m) => m.w === 'sys').map((m) => m.t), head: (document.querySelector('#hvHead .hvHt .t') || {}).innerText }));
    ok(nx.sys.includes('✓ Water') && /three zombies at the fence/.test(nx.head || ''), `${n}: a goal done, then the next step: ${JSON.stringify(nx)}`);
    await p.evaluate(() => { ZH.S.introOff = true; ZH.S.hv.head = 0; ZH.S.tut = {}; ZH.S.stage = 0; ZH.tutTick(); ZH.ui(); }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !document.getElementById('hvHead')), `${n}: tips off: no chat head`);
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`);
    await p.close();
  }
  await b.close(); console.log(bad ? `chat_check: ${bad} FAIL` : 'chat_check: all ok'); process.exit(bad ? 1 : 0);
})();
