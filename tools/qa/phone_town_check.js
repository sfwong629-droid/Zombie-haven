// tools/qa/phone_town_check.js — 3D.629 (owner, 22 Dec: "way too complicated"; "Town B, Update is A, Defense B"). In the phone look:
//  - the dock's Town button opens Town (its tap event used to open the More tab): the level with Upgrade, tiles Food, Water, Beds, Walls, rows Defense,
//    Events, Policy; no tabs, 40 words at most in a normal town, and it fits a 390x844 screen without scrolling;
//  - a tile that is short is orange with a button that opens the right building; a tap on Food opens its page;
//  - Defense is four tiles, Fight settings and Practice; the retreat slider and auto-throw work; a crisis shows with its button;
//  - Policy, Fight settings, Defense and Town records have a way back; residents, pets and the memorial are in Town records, from People;
//  - every row 44 px+, inside the sheet, nothing cut; the old tabbed panel with the look off.
// Usage: node tools/qa/phone_town_check.js [sizes] [tag]
const Q = require('./lib'); const path = require('path'); const out = path.join(__dirname, '../../runs/ui_samples');
const sizes = (process.argv[2] || 'phone:390x844,phoneN:320x568,phoneL:430x932').split(',').map((s) => { const [n, d] = s.split(':'), [w, h] = d.split('x').map(Number); return { n, w, h }; });
const TAG = process.argv[3] || ''; let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } };
(async () => {
  const b = await Q.launch(), p = await Q.page(b, { look: '', expose: 'showTown,BUILD_TAG,OPTS,policy,showSurvivors' }); await Q.newGame(p); await p.evaluate(() => { ZH.S.introOff = true; }); await Q.clearCards(p); await p.waitForTimeout(1500); await Q.clearCards(p);
  if (TAG) ok(await p.evaluate(() => ZH.BUILD_TAG) === TAG, 'build tag is ' + TAG);
  await p.evaluate(() => { ZH.S.apps = ['build', 'more', 'people', 'town', 'explore']; });
  const click = async (s) => { await p.evaluate((s) => document.querySelector(s).click(), s); await p.waitForTimeout(250); await Q.clearCards(p); };
  const read = () => p.evaluate(() => { const ip = document.getElementById('infoPanel').getBoundingClientRect(), ib = document.getElementById('ib'), vis = (s) => [...ib.querySelectorAll(s)].filter((e) => e.offsetParent);
    return { title: document.getElementById('it').textContent, back: document.getElementById('pBack').style.display === 'block' ? document.getElementById('pBack').dataset.t : '', words: ib.innerText.trim().split(/\s+/).length, scroll: ib.scrollHeight - ib.clientHeight, side: ib.scrollWidth - ib.clientWidth, tabs: vis('.phSeg, .tabs').length,
      tiles: Object.fromEntries(vis('.tpT').map((e) => [e.dataset.tile, { t: e.querySelector('b').textContent, bad: e.classList.contains('bad'), fix: (e.querySelector('[data-fill]') || { dataset: {} }).dataset.fill || '' }])), rows: vis('.phR .k').map((e) => e.textContent),
      fit: vis('.phR, .tpT').every((e) => { const q = e.getBoundingClientRect(); return q.height >= 44 && q.left >= ip.left && q.right <= ip.right + 1; }), cut: vis('b, .k, .v, small').filter((e) => getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent) }; });
  const good = (m, what) => ok(m.fit && m.side <= 1 && !m.cut.length, `${what}: rows and tiles 44 px+, inside the sheet, nothing cut ${JSON.stringify(m.cut)}`);
  for (const z of sizes) {
    console.log(z.n, z.w + 'x' + z.h); await p.setViewportSize({ width: z.w, height: z.h }); await p.waitForTimeout(300); const shot = (k) => p.screenshot({ path: path.join(out, `phone_town_${z.n}_${k}.png`) });
    await p.evaluate(() => { ZH.S.food = 60; ZH.S.water = 60; }); await click('#mTown'); let m = await read();
    ok(m.title === 'Town' && !m.tabs && Object.keys(m.tiles).join() === 'food,water,beds,walls', 'the dock opens Town: four tiles, no tabs ' + JSON.stringify([m.title, m.tabs, Object.keys(m.tiles)])); ok(['Defense', 'Events', 'Policy'].every((r) => m.rows.includes(r)), 'rows ' + m.rows);
    ok(m.words <= 40, m.words + ' words'); if (z.h >= 800) ok(m.scroll <= 1, 'no scrolling'); good(m, 'Town'); await shot('haven');
    await p.evaluate(() => { ZH.S.food = 2; ZH.S.water = 1; ZH.showTown(); }); await p.waitForTimeout(200); m = await read(); ok(m.tiles.water.bad && m.tiles.water.fix === 'barrel', 'water short: orange, with a button ' + JSON.stringify(m.tiles.water)); good(m, 'Town, short');
    await click('[data-fill="barrel"]'); ok((await read()).title === 'Rain Barrel', 'Fix opens the Rain Barrel'); await click('#pBack'); ok((await read()).title === 'Town', 'and back');
    await click('[data-tile="food"]'); ok(/food/i.test((await read()).title), 'a tap on Food opens its page'); await p.evaluate(() => ZH.showTown());
    await click('#tDef'); m = await read(); ok(m.title === 'Defense' && m.back === 'Town' && Object.keys(m.tiles).join() === 'walls,fighters,ammo,ex' && m.rows.join() === 'Fight settings,Practice' && m.words <= 25, 'Defense: four tiles, two rows ' + JSON.stringify(m)); good(m, 'Defense'); await shot('defense');
    await click('#tFight'); m = await read(); ok(m.title === 'Fight settings' && m.back === 'Defense', 'Fight settings'); good(m, 'Fight settings');
    const a0 = await p.evaluate(() => document.getElementById('tExAuto').classList.contains('on')); await click('#tExAuto'); ok(await p.evaluate(() => document.getElementById('tExAuto').classList.contains('on')) === !a0 && (await read()).title === 'Fight settings', 'auto-throw switches and stays on the page'); await click('#tExAuto');
    ok(await p.evaluate(() => { const r = document.getElementById('retreatR'); r.value = 50; r.oninput({ target: r }); return ZH.S.retreat === 50 && document.getElementById('retreatV').textContent === '50%'; }), 'the retreat slider'); await click('#tDefHow'); ok(await p.evaluate(() => document.querySelector('#ib .phHow').offsetHeight > 0), 'How it works opens');
    await click('#pBack'); await click('#pBack'); ok((await read()).title === 'Town', 'back twice is Town');
    await click('#tPol'); await click('[data-pol="defend"]'); ok(await p.evaluate(() => ZH.policy() === 'defend' && !!document.querySelector('#ib [data-pol="defend"] .phTick')), 'a policy is picked and ticked'); m = await read(); good(m, 'Policy'); await click('[data-pol="balanced"]'); await click('#pBack');
    await click('#tEvents'); m = await read(); ok(m.title === 'Events' && m.back === 'Town', 'Events, with a way back'); good(m, 'Events'); await p.evaluate(() => ZH.showTown()); await click('#tUpg'); ok(/^Level/.test((await read()).title), 'Upgrade opens the goals');
    await p.evaluate(() => ZH.showSurvivors()); await click('#pplRec'); m = await read(); ok(m.title === 'Town records' && m.back === 'People' && ['Residents', 'Weekly review'].every((r) => m.rows.includes(r)), 'Town records, from People ' + m.rows); good(m, 'Town records');
    await p.evaluate(() => { const S = ZH.S; S.crisis = { k: 'blight', until: S.day + 3, need: { food: 25, meds: 6 } }; S.food = 99; S.meds = 9; ZH.showTown('defense'); }); await p.waitForTimeout(200); m = await read(); ok(m.rows.some((r) => /Blight/.test(r)) && await p.evaluate(() => document.getElementById('crisisAct').textContent === 'Send the aid'), 'a crisis shows with its button'); good(m, 'Defense, crisis'); await p.evaluate(() => { ZH.S.crisis = null; });
  }
  await p.evaluate(() => { ZH.OPTS.look = 'glass'; document.documentElement.classList.remove('phone'); ZH.showTown('overview'); }); await p.waitForTimeout(300); ok(await p.evaluate(() => !!document.querySelector('#ib .tabs') && !document.querySelector('#ib .phTown')), 'look off: the old tabbed panel');
  ok(!(p.errs || []).length, 'no page errors ' + JSON.stringify(p.errs || [])); await b.close(); console.log(bad ? `FAILED (${bad})` : 'PASS'); process.exit(bad ? 1 : 0);
})();
