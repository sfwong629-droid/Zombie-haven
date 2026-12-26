// tools/qa/w300_check.js — W300 (owner, 13 Dec, 12:08: "6 yes"): the strongholds after the probe.
// (1) more of the dead at the Records Office (its first two floors) and at the Dusk Radio Mast (the waves while the line is held);
// (2) the Burning Refinery's recipe is behind the valves: locked until both are shut, and one valve is at the far end of the pipe racks, the other up on the walkways;
// (3) Helix Lab 7: someone who goes down lets go of the job they were on, so the tables can be taken by someone else.
// The win rates are measured with tools/balance/sh_probe2.js (numbers in docs/project/08-BALANCE.md, section 12, W300); this check only guards the changes.
const Q = require('./sh_lib');
(async () => { const b = await Q.launch(); const p = await Q.open(b, { look: '' }); await p.goto(Q.HOST + '/index.html?test=w300&nocut=1'); await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.sv.length > 0, null, { timeout: 60000 }); await p.evaluate(() => { window.requestAnimationFrame = () => 0; }); const bad = [];
  const r = await p.evaluate(() => { const P = ZH.SH_PLANS; const out = {};
    const rec = P.records(15), cnt = (l) => (l || []).reduce((a, q) => a + q[1], 0); out.recLand0 = cnt(rec.spawn.land0); out.recFloor01 = ['land0', 'a0', 'b0', 'c0', 'land1', 'a1', 'c1'].reduce((a, k) => a + cnt(rec.spawn[k]), 0);
    const m = P.mast(20); out.mastWaves = m.waves.reduce((a, w) => a + cnt(w.list), 0); out.mastBrutes = m.waves.reduce((a, w) => a + cnt(w.list.filter((q) => q[0] === 'brute')), 0);
    const f = P.sh_summer(10), recipe = f.things.find((t) => t.task === 'recipe'), valves = f.things.filter((t) => t.task === 'valves'), racks = f.rooms.racks;
    out.recipeNeed = recipe.need; out.recipeText = !!recipe.needText; out.valvesFar = valves.some((v) => v.room === 'racks' && v.x >= racks[0] + racks[2] - 2) && valves.some((v) => v.room === 'ring'); out.valveN = valves.length; return out; });
  if (r.recLand0 < 10) bad.push(`Records Office: ${r.recLand0} dead at Reception (want 10)`);
  if (r.recFloor01 < 30) bad.push(`Records Office: ${r.recFloor01} dead on the first two floors (want 30 or more)`);
  if (r.mastWaves < 50 || r.mastBrutes < 4) bad.push(`Mast at level 20: ${r.mastWaves} in the waves, ${r.mastBrutes} Brutes (want 50 or more and 4)`);
  if (r.recipeNeed !== 'valves' || !r.recipeText) bad.push('Refinery: the recipe does not wait for the valves');
  if (!r.valvesFar || r.valveN !== 2) bad.push('Refinery: the valves are not at the far end of the pipe racks and up on the walkways');
  /* the recipe can't be taken until both valves are shut */
  const st = await Q.practice(p, 'sh_summer', 10, 4, true); if (!st.ok) bad.push('Refinery: practice did not start');
  const ref = await p.evaluate(() => { const H = ZH.S.sh, ready = (t) => !t.need || H.things.filter((q) => q.task === t.need).every((q) => q.done), rc = H.things.find((t) => t.task === 'recipe'); const a = ready(rc); H.things.filter((t) => t.task === 'valves').forEach((t) => { t.done = true; }); const b = ready(rc); ZH.S.sh = null; return { a, b }; });
  if (ref.a || !ref.b) bad.push(`Refinery: recipe ready before the valves ${ref.a}, after ${ref.b}`);
  /* Lab 7: a downed survivor lets go of the tables */
  const st2 = await Q.practice(p, 'lab7', 12, 4, false); if (!st2.ok) bad.push('Lab 7: practice did not start');
  const lab = await p.evaluate(() => { const H = ZH.S.sh, ti = H.things.findIndex((t) => t.task === 'tables'), u = H.units[0]; u.use = ti; u.hp = 0; ZH.step(5); const held = H.units.some((q) => q.use === ti); ZH.S.sh = null; return { held, ti }; });
  if (lab.ti < 0 || lab.held) bad.push(`Lab 7: the tables stay booked to a downed survivor (${JSON.stringify(lab)})`);
  console.log(JSON.stringify({ ...r, ref, lab }));
  console.log(bad.length ? 'FAIL\n- ' + bad.join('\n- ') : 'PASS'); await b.close(); process.exit(bad.length ? 1 : 0); })();
