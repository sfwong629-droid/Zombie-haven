// The later lessons (24 Dec): the Outpost, Fight settings, Town policy. Real game, level 9 test town, real taps on the ringed thing.
// Run: ZH_NOSERVER=1 [ONE=phone] [PART=outpost|fight|policy|skip] node tools/qa/late_lesson_check.js. Pictures: runs/ui_samples/late_<o1..o5|f1..f5|p1..p4>_<size>.png
process.env.ZH_NOSERVER = '1';
const Q = require('./lib'), fs = require('fs'), path = require('path'), out = path.join(__dirname, '../../runs/ui_samples'); fs.mkdirSync(out, { recursive: true });
const bk = JSON.parse(fs.readFileSync(path.join(__dirname, '../balance/towns_dec19/L9.json'), 'utf8')), save = JSON.stringify({ ...(bk.save || bk), sid: 'import', time: Date.now() });
let bad = 0; const ok = (c, m) => { console.log((c ? '  ok ' : '  FAIL ') + m); if (!c) bad++; };
const st = (p) => p.evaluate(() => { const g = (i) => document.getElementById(i), c = g('lesCard'), r = g('lesRing'), b = r && r.getBoundingClientRect(), x = b && b.left + b.width / 2, y = b && b.top + b.height / 2, cc = c && c.getBoundingClientRect();
  return { on: !!c, k: c && c.dataset.k, n: c && (c.querySelector('.lsN') || {}).textContent, w: c && ((c.querySelector('.lsStep b') || c.querySelector('.lsDone b') || {}).textContent), sub: c && (c.querySelector('.lsSub') || {}).textContent, end: !!(c && c.classList.contains('end')), paused: ZH.lesOn(), ring: b && { x, y, w: b.width }, seen: !b || y > 0 && y < innerHeight && x > 0 && x < innerWidth && !(cc && y > cc.top && y < cc.bottom) }; });
const shot = async (p, n, k) => { if (process.env.NOPICS) return; await p.evaluate(() => { window.__draw = 1; return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); }); await p.screenshot({ path: path.join(out, `late_${k}_${n}.png`), timeout: 100000 }); await p.evaluate(() => { window.__draw = 0; }); };
const tapRing = async (p) => { const s = await st(p); if (s.ring) await p.mouse.click(s.ring.x, s.ring.y); await p.waitForTimeout(900); return st(p); };
const wait = async (p, k) => { let s; for (let i = 0; i < (k === 'x' ? 5 : 20); i++) { await Q.clearCards(p); await p.evaluate(() => { ZH.tutTick(); ZH.hvFlush(); }); await p.waitForTimeout(350); s = await st(p); if (s.k === k) return s; } return s; };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneL', 430, 932], ['pc', 1280, 800]].filter((x) => !process.env.ONE || x[0] === process.env.ONE)) {
    console.log(n); const errs = [], p = await Q.page(b, { w, h, look: "", dsf: process.env.DSF ? +process.env.DSF : 1, expose: 'centerOn, lesOn, lesStop, hvFlush, tutTick, opList, opLock, lesOpSpot, opGunner, isFighter, policy, setPolicy, endBuildMode' }); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await p.addInitScript((sv) => { try { localStorage.setItem('zombieHavenR1', sv); localStorage.setItem('zhSlot', '1'); } catch (e) {} }, save);
    await p.goto(Q.BASE + '/index.html?3d=1&play=1'); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length && window.ZH3D && ZH3D.ready, null, { timeout: 90000 }); await p.waitForTimeout(2000);
    for (let i = 0; i < 12 && (i < 2 || await p.locator('#lkBox').isVisible().catch(() => false)); i++) { await p.evaluate(() => { const k = document.getElementById('lkSw'); if (k) k.click(); }); await p.waitForTimeout(600); }
    await p.evaluate(() => { const R = ZH3D.renderer, r0 = R.render; R.render = function () { return window.__draw || R.getRenderTarget() ? r0.apply(this, arguments) : undefined; }; });   /* drawn only for the pictures */
    await p.evaluate(() => { const S = ZH.S; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; S.nextBoss = 999; S.lvUp = null; S.z.length = 0; S.dead = []; S.pile = null; S.dh = null; S.day = 30; S.hour = 9; S.speed = 0; S.introOff = false; S.hvOff = 0; S.won = null; S.guide = 99; S.stage = 2;
      S.sc = { done: Object.fromEntries(Object.keys(ZH.SCENES || {}).map((k) => [k, 1])) }; S.hv = S.hv || { msgs: [], sent: {}, asked: {} }; S.hv.opened = 1; S.hv.cur = null; S.hv.pend = []; S.tut = S.tut || {}; for (const k of ['clean', 'burn', 'gate', 'move', 'demo', 'fever', 'camp', 'start', 'gear', 'lead', 'fight']) { S.tut[k] = 1; S.hv.sent[k] = 1; } S.lesK = S.lesK || {}; S.lesNew = 0; S.campAt = null; S.lesAt = null; S.lesX = 0;
      Object.assign(S, { wood: 60, mat: 60, stone: 60 }); S.posts = (S.posts || []).filter((q) => !q.op); ZH.world.edges.get('v28,17').type = 'metal'; ZH.world.edges.get('v28,17').broken = false; S.sv.find((q) => ZH.isFighter(q)).eq.weapon = 'pistol'; window.ZH_LES = 1; window.ZH_LES_GATE = 1; });
    const part = (x) => !process.env.PART || process.env.PART === x; let s;
    const young = (d) => p.evaluate((d) => { const S = ZH.S; S.lesNew = 1; S.day = d; S.hour = 9; S.z.length = 0; S.lesAt = null; S.lesX = 0; S.retreat = 35; S.policy = 'balanced'; }, d);
    if (part('outpost')) {
    /* the Outpost: any town with the wall and a shooter for it */
    s = await p.evaluate(() => [ZH.opLock(), !!ZH.lesOpSpot()]); ok(!s[0] && s[1], `${n}: the town can build one: ${JSON.stringify(s)}`);
    s = await wait(p, 'outpost'); ok(s.k === 'outpost' && s.n === '1/4' && s.paused && s.seen, `${n}: the Outpost lesson, paused: ${JSON.stringify(s)}`); await shot(p, n, 'o1');
    for (let i = 0; i < 3 && s.n !== '3/4'; i++) { s = await tapRing(p); if (s.n === '2/4') await shot(p, n, 'o2'); } ok(s.n === '3/4' && s.seen && s.ring, `${n}: 3/4 ${s.w}`); await shot(p, n, 'o3');
    await p.evaluate(() => ZH.centerOn(5, 5)); await p.waitForTimeout(5000); s = await st(p); ok(s.n === '3/4' && s.seen && s.ring.x > 0 && s.ring.x < w, `${n}: dragged away: the map comes back to the wall`);
    await p.evaluate(() => { document.getElementById('noBuild').click(); ZH.centerOn(5, 5); }); await p.waitForTimeout(600); for (let i = 0; i < 4 && (await st(p)).n !== '3/4'; i++) await tapRing(p); s = await st(p); ok(s.n === '3/4' && s.seen && s.ring && s.ring.x > 0 && s.ring.x < w, `${n}: Done and back in: the wall is on the screen again`);
    s = await tapRing(p); ok(s.n === '4/4' && s.seen, `${n}: 4/4 ${s.w}`); await shot(p, n, 'o4');
    s = await tapRing(p); ok(s.end && /built/.test(s.w) && await p.evaluate(() => ZH.opList().length === 1), `${n}: ${s.w}: ${s.sub}`); await shot(p, n, 'o5');
    await p.click('#lesPlay'); await p.waitForTimeout(500); ok(!(await st(p)).on && await p.evaluate(() => getComputedStyle(document.getElementById('confirmBar')).display === 'none'), `${n}: Play: the bar is gone`);
    /* an older town gets nothing else */
    await p.evaluate(() => { ZH.S.day = 31; ZH.S.lesAt = null; }); await wait(p, 'x'); s = await p.evaluate(() => [!!ZH.S.hv.sent.fightset, !!ZH.S.hv.sent.policy]); ok(!s[0] && !s[1], `${n}: an older town is not taught Fight settings or Policy`);
    }
    /* Fight settings, a young town after the first boss night */
    if (part('fight')) {
    await p.evaluate(() => { ZH.S.tut.outpost = 1; });
    await young(4); await wait(p, 'x'); ok(!(await p.evaluate(() => ZH.S.hv.sent.fightset)), `${n}: not before the first boss night is over`);
    await young(5); await p.evaluate(() => { const d = document.createElement('div'); d.id = 'lootRev'; document.body.appendChild(d); }); await wait(p, 'x'); ok(!(await st(p)).on, `${n}: no lesson over a loot box`); await p.evaluate(() => document.getElementById('lootRev').remove());
    s = await wait(p, 'fightset'); ok(s.k === 'fightset' && s.n === '1/4' && s.paused && s.seen, `${n}: Fight settings: ${JSON.stringify(s)}`); await shot(p, n, 'f1');
    for (const [i, re] of [[2, /Defense/], [3, /Fight settings/], [4, /Slide/]]) { s = await tapRing(p); ok(s.n === `${i}/4` && re.test(s.w) && s.seen, `${n}: ${s.n} ${s.w}`); await shot(p, n, 'f' + i); }
    const r = await p.locator('#retreatR').boundingBox(); await p.mouse.move(r.x + r.width * .44, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + r.width * .7, r.y + r.height / 2, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(700); s = await st(p);
    const v = await p.evaluate(() => ZH.S.retreat); ok(s.end && v > 35 && s.w.includes(v + '%'), `${n}: ${v}: ${s.w}: ${s.sub}`); await shot(p, n, 'f5'); await p.click('#lesPlay'); await p.waitForTimeout(400);
    ok(!(await st(p)).on && await p.evaluate(() => !document.getElementById('infoPanel').classList.contains('show')), `${n}: Play shuts the page`); await wait(p, 'x'); ok(!(await p.evaluate(() => ZH.S.hv.sent.policy)), `${n}: one a day`);
    }
    /* Policy */
    if (part('policy')) { await p.evaluate(() => { Object.assign(ZH.S.tut, { outpost: 1, fightset: 1 }); });
    await young(6); s = await wait(p, 'policy'); ok(s.k === 'policy' && s.n === '1/3' && s.seen, `${n}: Policy: ${JSON.stringify(s)}`); for (const [i, re] of [[2, /Policy/], [3, /first/]]) { s = await tapRing(p); ok(s.n === `${i}/3` && re.test(s.w) && s.seen, `${n}: ${s.n} ${s.w}`); await shot(p, n, 'p' + i); }
    const q = await p.locator('[data-pol="recover"]').boundingBox(); await p.mouse.click(q.x + 60, q.y + q.height / 2); await p.waitForTimeout(700); s = await st(p); ok(s.end && /Recover/.test(s.w) && await p.evaluate(() => ZH.policy() === 'recover'), `${n}: ${s.w}: ${s.sub}`); await shot(p, n, 'p4');
    /* closed on the last card: not taught again */
    await p.evaluate(() => { const S = ZH.S; ZH.lesStop(true); delete S.hv.doneK.policy; S.hv.cur = 'policy'; ZH.setPolicy('balanced'); }); await wait(p, 'x'); s = await st(p); ok(!s.on && await p.evaluate(() => !!ZH.S.hv.doneK.policy), `${n}: closed on the last card: it is not taught again`);
    }
    /* skip */
    if (part('skip')) { await p.evaluate(() => { Object.assign(ZH.S.tut, { outpost: 1, fightset: 1, policy: 1 }); });
    for (const [k, d] of [['fightset', 7], ['policy', 8], ['outpost', 9]]) { await p.evaluate((k) => { const S = ZH.S; delete S.hv.sent[k]; delete S.hv.doneK[k]; delete S.lesK[k]; delete S.tut[k]; S.posts = S.posts.filter((q) => !q.op); if (k !== 'outpost') S.tut.outpost = 1; else delete S.tut.outpost; }, k); await young(d); s = await wait(p, k); const on = s.k; await tapRing(p); await tapRing(p); await p.click('#lesSkip'); await p.waitForTimeout(400); s = await st(p); ok(on === k && !s.on && await p.evaluate(() => !document.getElementById('infoPanel').classList.contains('show') && getComputedStyle(document.getElementById('confirmBar')).display === 'none'), `${n}: Skip in the middle of ${k} leaves nothing open (${on})`); }
    }
    ok(!errs.length, `${n}: no page errors ${JSON.stringify(errs)}`); await p.close();
  }
  await b.close(); console.log(bad ? `late_lesson_check: ${bad} FAIL` : 'late_lesson_check: all OK'); process.exit(bad ? 1 : 0);
})();
