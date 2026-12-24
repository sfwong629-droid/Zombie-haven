// tools/qa/wallet_secret_check.js — UI chat, the review of 13 Dec, job 4 part 2 (U91): the Wallet hides the ending and the leaders.
// At three phone sizes, phone look, a town where Greenwater is a friend, the Toll Kings are an enemy, the Foundry is met and neutral, Quarantine,
// Helix and the Hollow are not met:
//  - the ending's card is "???" ("Not yet"), not "The Convoy · Call the convoy and hold out"; opened, its story says "Not yet." only;
//  - Greenwater (friend) and the Foundry (neutral) show their faction's name and "???" for the leader, "Not your enemy" (no "Elder Maren");
//  - the Toll Kings (enemy) show their leader's card: the leader's name, "Beat the leader of The Toll Kings";
//  - Quarantine, Helix and the Hollow (not met) stay "???" "???";
//  - once the convoy has come (S.won), the ending's card is The Convoy; once the Foundry has been beaten, its leader's card shows;
//  - no page errors.
// SHOTS=before takes the same pictures with no checks. Pictures: runs/ui_samples/walsec_<before|after>_<stack|ending|after>_<size>.png; walsec_sheet.png.
// Run: ZH_NOSERVER=1 node tools/qa/wallet_secret_check.js   (ONE=phone for one size)
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const MODE = process.env.SHOTS === 'before' ? 'before' : 'after', CHECK = MODE === 'after';
let bad = 0; const ok = (c, m) => { if (!CHECK) return; if (!c) { bad++; console.log('  FAIL ' + m); } };
const cards = async (p) => { const [L, words] = await p.evaluate(() => [ZH.walOrder().map((t, i) => ({ i, b: t.name, s: t.sub, how: t.how, n: t.n })), document.getElementById('ib').innerText]);   /* 24 Dec: the secret ones are one row with a count, so the list itself is read and the page must not name them */
  if (CHECK && (L.filter((t) => !t.n && t.b === '???').length || 0) !== +((words.match(/(\d+)(?: more)?\s+Secret for now/) || [])[1] || 0)) { bad++; console.log('  FAIL secret count: ' + words.slice(-200)); } return L; };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    const shot = async (p, k) => { await p.waitForTimeout(600); await p.screenshot({ path: path.join(out, `walsec_${MODE}_${k}_${n}.png`), timeout: 200000 }); };
    const p = await Q.page(b, { w, h, look: '', expose: 'walOrder, showWallet, showWalletCard, closeP, FACTIONS, SH_DEFS' });
    await Q.newGame(p); for (let k = 0; k < 6; k++) { await Q.clearCards(p); await p.waitForTimeout(200); }
    const lead = await p.evaluate(() => { const S = ZH.S; S.fac = S.fac || {}; const f = (k, o) => { S.fac[k] = Object.assign(S.fac[k] || {}, o); };
      f('green', { met: true, att: 70 }); f('toll', { met: true, att: -70, war: true }); f('foundry', { met: true, att: 0 }); f('quar', { met: false }); f('helix', { met: false });
      const L = {}; for (const k of ['green', 'toll', 'foundry']) { const D = ZH.SH_DEFS['raid_' + k]; L[k] = D && D.areas[2] && D.areas[2].boss ? D.areas[2].boss.name : ''; } return L; });
    await p.evaluate(() => { ZH.closeP(); ZH.showWallet(); }); await p.waitForTimeout(400);
    let C = await cards(p); if (process.env.DBG) console.log(JSON.stringify(C));     const isEnd = (c) => c.how === 'Not yet' || /convoy/i.test(c.b + c.how), end = C.find(isEnd);
    ok(end && end.b === '???' && end.s === '???' && end.how === 'Not yet' && !C.some((c) => /convoy/i.test(c.b + c.s + c.how)), `${n}: the ending is ???: ${JSON.stringify(end)}`);
    const names = await p.evaluate(() => ({ green: ZH.FACTIONS.green.name, toll: ZH.FACTIONS.toll.name, foundry: ZH.FACTIONS.foundry.name }));
    const g = C.find((c) => c.s === names.green), fo = C.find((c) => c.s === names.foundry), t = C.find((c) => c.s === names.toll);
    ok(g && g.b === '???' && g.how === 'Not your enemy' && fo && fo.b === '???' && fo.how === 'Not your enemy' && !C.some((c) => lead.green && c.b === lead.green), `${n}: a friend and a neutral faction hide their leader: ${JSON.stringify({ g, fo, lead })}`);
    ok(t && t.b === lead.toll && /Beat the leader of The Toll Kings/.test(t.how), `${n}: the enemy's leader card shows: ${JSON.stringify(t)}`);
    const um = C.filter((c) => /not met yet/.test(c.how)); ok(um.length === 3 && um.every((c) => c.b === '???' && c.s === '???'), `${n}: the three factions not met stay ???: ${JSON.stringify(um)}`);
    await shot(p, 'stack');
    await p.evaluate((i) => { ZH.showWalletCard(i); }, end.i); await p.waitForTimeout(300);
    const st = await p.evaluate(() => [...document.querySelectorAll('#ib .wlBack')].map((x) => x.innerText.replace(/\s+/g, ' ')));
    ok(st.length === 1 && /Not yet\.$/.test(st[0]) && !/convoy/i.test(st[0]), `${n}: the ending's card opened: ${JSON.stringify(st)}`);
    await shot(p, 'ending');
    await p.evaluate(() => { const S = ZH.S; S.won = { day: 120, score: 9999, alive: 9, lost: 1 }; S.fac.foundry.beaten = 1; ZH.closeP(); ZH.showWallet(); }); await p.waitForTimeout(400);
    C = await cards(p);
    const e2 = C.find((c) => /convoy/i.test(c.b + c.how) || c.b === 'The Convoy'), f2 = C.find((c) => c.s === names.foundry);
    ok(e2 && e2.b === 'The Convoy' && /Day 120/.test(e2.s) && f2 && f2.b === lead.foundry, `${n}: after the ending and the Foundry beaten: ${JSON.stringify({ e2, f2 })}`);
    await p.evaluate(() => document.getElementById('ib').scrollTo(0, 0)); await shot(p, 'after');
    ok(!p.errs.length, `${n}: page errors: ${p.errs.join(' | ')}`);
    await p.close();
  }
  if (MODE === 'after' && fs.existsSync(path.join(out, 'walsec_before_stack_phone.png'))) {
    const K = [['stack', 'The Wallet (Greenwater a friend, the Toll Kings an enemy)'], ['ending', 'The ending\'s card'], ['after', 'After the convoy, the Foundry beaten']];
    const row = (m) => `<div style="font-size:22px;margin:14px 0 8px;font-weight:700">${m === 'before' ? 'Before (3D.493)' : 'After (this build)'}</div><div style="display:grid;grid-template-columns:repeat(3,320px);gap:16px">${K.map(([k, c]) => `<div><div style="font-size:14px;margin:0 0 6px;opacity:.85;height:36px">${c}</div><img src="walsec_${m}_${k}_phone.png" width="320" style="border-radius:16px;display:block"></div>`).join('')}</div>`;
    fs.writeFileSync(path.join(out, 'walsec_sheet.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff;padding:10px 22px 22px">${row('before')}${row('after')}</body>`);
    const s = await Q.page(b, { w: 1050, h: 1600, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/walsec_sheet.html'); await s.waitForTimeout(1200); await s.screenshot({ path: path.join(out, 'walsec_sheet.png'), fullPage: true }); fs.unlinkSync(path.join(out, 'walsec_sheet.html'));
  }
  await b.close(); console.log(!CHECK ? 'wallet_secret_check: pictures taken (before)' : bad ? `wallet_secret_check: ${bad} FAIL` : 'wallet_secret_check: all ok'); process.exit(bad ? 1 : 0);
})();
