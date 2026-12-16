// tools/qa/shoulders_check.js — 3D.535 (owner, 15 Dec: "whats with the imbalance should also?"): every survivor's shoulders are level.
// Real game renderer, a man (Marcus) and a woman (Lena) on the two bodies (m3, f3). Each pose is measured twice in the game's own skeleton: with the original keys (ZH3D.shoulderSet(true)) and with the fix.
// Asserts: the fix applied to all its tracks (none skipped); at idle (and the carry / gun / melee / two-hand holds, talk, wave) the two upper-arm joints are the same height within TOL at every moment (the original is printed);
// walks and runs lose their mean tilt (within TOL); at idle the two arms hang the same distance from their shoulders (GAP); the head keeps its orientation (HEAD degrees); with the rifle and the crate (they sit on the chest) the hands stay
// where they were relative to the chest (PROP cm); in the other clips (work, sit, swings, hurt, ...) nothing moved at all; the hands move at most HAND cm in the clips that were levelled. The pictures: SH_SHEET=<file.jpg> writes the before/after sheet.
// Serve the repo (python3 -m http.server 8765) or ZH_NOSERVER=1.   Lengths in cm.
const Q = require('./lib'), fs = require('fs'), path = require('path'); const TOL = 0.5, GAP = 1.0, HEAD = 0.5, PROP = 0.5, HAND = 3.0, fails = [];
const ck = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails.push(msg); };
const LEVEL = ['idle', 'carry_idle', 'gun_hold_idle', 'melee_hold_idle', 'melee2h_hold_idle', 'spear_hold_idle', 'talk', 'wave'], MEAN = ['walk', 'run', 'jog', 'melee_hold_walk', 'gun_hold_walk'];
const UNTOUCHED = ['work_chop', 'work_hammer', 'work_dig', 'work_tinker', 'work_barricade', 'pickup', 'eat', 'sit', 'sleep', 'cheer', 'hurt', 'collapse', 'rescue', 'punch', 'melee_swing_a', 'melee_swing_d', 'gun_fire', 'gun_reload', 'carry_walk', 'melee_combo_1', 'shove'];
(async () => {
  const b = await Q.launch(), p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'ui' }); await Q.newGame(p); await Q.clearCards(p);
  await p.waitForFunction(() => ZH3D.armorsReady && ZH3D.armorsReady(), null, { timeout: 120000 }); await p.waitForTimeout(3000);
  const fx = await p.evaluate(() => window.ZH_SHOULDERFIX ? { applied: window.ZH_SHOULDERFIX.applied, skipped: window.ZH_SHOULDERFIX.skipped } : null);
  ck(!!fx && fx.applied === 2 * 16 && fx.skipped === 0, 'shoulder fix applied to 2 bodies x 16 clips, none skipped: ' + JSON.stringify(fx));
  const sw = await p.evaluate(() => window.ZH_SWINGFIX ? { applied: window.ZH_SWINGFIX.applied, skipped: window.ZH_SWINGFIX.skipped } : null);
  ck(!!sw && sw.applied === 18 && sw.skipped === 0, 'the swing fix is still applied alongside it: ' + JSON.stringify(sw));
  const probe = (name, clip, orig, weapon) => p.evaluate(({ name, clip, orig, weapon }) => ZH3D.shoulderProbe(ZH.S.sv.find((q) => q.name === name), clip, 24, orig, weapon).rows, { name, clip, orig, weapon });
  const dz = (r) => r.map((x) => (x.uL[1] - x.uR[1]) * 100), gap = (r) => r.map((x) => ((x.hL[0] - x.uL[0]) - (x.uR[0] - x.hR[0])) * 100), mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
  const ang = (a, c) => { const d = Math.abs(a[0] * c[0] + a[1] * c[1] + a[2] * c[2] + a[3] * c[3]); return 2 * Math.acos(Math.min(1, d)) * 180 / Math.PI; };
  const dist = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]) * 100, f1 = (v) => v.toFixed(1);
  for (const [name, body] of [['Marcus', 'm3'], ['Lena', 'f3']]) {
    for (const clip of LEVEL.concat(MEAN)) {
      const wp = clip.startsWith('gun_') ? 'rifle' : clip.startsWith('melee') || clip.startsWith('spear') ? 'bat' : clip.startsWith('carry') ? null : null;
      const o = await probe(name, clip, true, wp), n = await probe(name, clip, false, wp), T = body + ' ' + clip + ': '; const dzo = dz(o), dzn = dz(n);
      if (LEVEL.includes(clip)) { const w = Math.max(...dzn.map(Math.abs)); ck(w <= TOL, T + 'shoulder joints (left minus right) worst ' + f1(w) + ' cm (original: mean ' + f1(mean(dzo)) + ', worst ' + f1(Math.max(...dzo.map(Math.abs))) + ') (max ' + TOL + ')'); }
      else { const m = Math.abs(mean(dzn)); ck(m <= TOL, T + 'mean shoulder tilt ' + f1(mean(dzn)) + ' cm (original ' + f1(mean(dzo)) + ', swing now ' + f1(Math.min(...dzn)) + '..' + f1(Math.max(...dzn)) + ' was ' + f1(Math.min(...dzo)) + '..' + f1(Math.max(...dzo)) + ') (max ' + TOL + ')'); }
      const h = Math.max(...o.map((x, i) => ang(x.hq, n[i].hq))); ck(h <= HEAD, T + 'head orientation changes at most ' + h.toFixed(2) + ' degrees (max ' + HEAD + ')');
      const hm = Math.max(...o.map((x, i) => Math.max(dist(x.hL, n[i].hL), dist(x.hR, n[i].hR)))); const prop = Math.max(...o.map((x, i) => Math.max(dist(x.hLc, n[i].hLc), dist(x.hRc, n[i].hRc))));
      if (['carry_idle', 'gun_hold_idle', 'gun_hold_walk'].includes(clip)) ck(prop <= PROP, T + 'hands stay put relative to the chest (the ' + (clip.startsWith('gun') ? 'rifle' : 'crate') + ' sits on it): moved at most ' + prop.toFixed(2) + ' cm (max ' + PROP + ')');
      else ck(hm <= HAND, T + 'hands move at most ' + hm.toFixed(1) + ' cm in the world (max ' + HAND + ')');
      if (clip === 'idle') { const g = Math.abs(mean(gap(n))); ck(g <= GAP, T + 'arm gap (left hand out from its shoulder minus right): original ' + f1(mean(gap(o))) + ' cm, now ' + f1(mean(gap(n))) + ' cm (max ' + GAP + ')'); }
    }
    for (const clip of UNTOUCHED) { const o = await probe(name, clip, true, null), n = await probe(name, clip, false, null);
      const mv = Math.max(...o.map((x, i) => Math.max(...['uL', 'uR', 'hL', 'hR', 'neck', 'head'].map((k) => dist(x[k], n[i][k]))))); ck(mv < 0.001, body + ' ' + clip + ': not changed (largest joint move ' + mv.toFixed(4) + ' cm)'); }
  }
  if (process.env.SH_SHEET) await sheet(b, p);
  ck(!p.errs.length, 'no page errors' + (p.errs.length ? ' ' + p.errs[0] : '')); await b.close(); console.log(fails.length ? 'FAILED ' + fails.length : 'ALL OK'); process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

// the before / after sheet: front view, idle and mid-walk, original keys and corrected keys side by side, with a thin guide line at the level of the corrected shoulder joints (and a dot on each joint)
async function sheet(b, p) {
  const W = 200, H = 300, HALF = .62, DY = .6;
  const figs = [['Newcomer man', { base: 'Ben', name: 'Joe', plain: 1 }, null], ['Newcomer woman', { base: 'Amy', name: 'Kim', plain: 1 }, null], ['Marcus', { base: 'Marcus' }, null], ['Lena', { base: 'Lena' }, null],
    ['Newcomer man in Kevlar', { base: 'Ben', name: 'Joe', plain: 1, armor: 'kevlar' }, null], ['Newcomer woman with a bat', { base: 'Amy', name: 'Kim', plain: 1, weapon: 'bat' }, 'bat']];
  const cells = [];
  for (const [label, spec, wp] of figs) {
    const clips = wp ? [['melee_hold_idle', .3], ['melee_hold_walk', .12]] : [['idle', .3], ['walk', .12]], row = { label, cells: [] };
    for (const orig of [true, false]) {
      const r = await p.evaluate(async ({ spec, clips, orig, W, H, HALF, DY }) => {
        const q = ZH.S.sv.find((v) => v.name === spec.base), s = { ...q, name: spec.name || q.name, founder: spec.plain ? null : q.founder, eq: { ...q.eq, armor: spec.armor || null, acc: null, weapon: spec.weapon || null, head: null } };
        ZH3D.shoulderSet(orig); let u; try { for (let k = 0; k < 2; k++) { u = ZH3D.snapSeq(s, { W, H, half: HALF, dy: DY, yaw: 0, frames: clips }); if (k) break; await new Promise((r) => setTimeout(r, 700)); } } finally { ZH3D.shoulderSet(false); }
        const pr = clips.map(([c, t]) => ZH3D.shoulderProbe(s, c, [t], false, spec.weapon || null).rows[0]), pro = clips.map(([c, t]) => ZH3D.shoulderProbe(s, c, [t], true, spec.weapon || null).rows[0]);
        return { u, pr, pro }; }, { spec, clips, orig, W, H, HALF, DY });
      row.cells.push({ orig, u: r.u, pr: r.pr, pro: r.pro });
    }
    cells.push(row);
  }
  // pixel position of a point in the actor's frame (front view, orthographic camera 5 units back and .25 up looking at (0, DY, 0))
  const sy = (Y) => H / 2 - (Y - DY) * 0.9988 * (H / 2) / HALF, sx = (X) => W / 2 + X * (W / 2) / (HALF * W / H);
  const cell = (u, pts, lineY, lab) => `<div class=c><img src="${u}"><div class=ln style="top:${lineY.toFixed(1)}px"></div>${pts.map((q) => `<b style="left:${(sx(q[0]) - 3).toFixed(1)}px;top:${(sy(q[1]) - 3).toFixed(1)}px"></b>`).join('')}<i>${lab}</i></div>`;
  let h = '<div class=h>Level shoulders (in-game renderer, front view): the thin red line is the height of the corrected shoulder joints; the dots are the two shoulder joints. For each: idle, then mid-walk; before (left) and after (right).</div><div class=g>';
  for (const row of cells) { h += `<div class=o><div class=t>${row.label}</div><div class=r>`;
    for (let k = 0; k < 2; k++) { const pa = row.cells[1].pr[k], ly = sy((pa.uL[1] + pa.uR[1]) / 2);
      for (const c of row.cells) { const pp = c.orig ? c.pro[k] : c.pr[k]; h += cell(c.u[k], [pp.uL, pp.uR], ly, (k ? 'walk ' : 'idle ') + (c.orig ? 'before' : 'after')); } }
    h += '</div></div>'; }
  const css = '<style>body{margin:0;background:#2f353c;color:#fff;font:600 14px system-ui}.h{padding:10px 12px;font-size:15px}.g{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;padding:8px}.o{background:#3b424a;border-radius:8px;padding:6px}.t{padding:0 4px 4px}.r{display:flex}.c{position:relative;width:200px;height:300px}.c img{display:block;width:200px;height:300px}.c i{position:absolute;left:5px;bottom:4px;font-style:normal;opacity:.9;font-size:12px}.ln{position:absolute;left:0;right:0;height:0;border-top:1px solid #ff3b3b}.c b{position:absolute;width:6px;height:6px;border-radius:3px;background:#ffe14a;border:1px solid #000}</style>';
  const p2 = await b.newPage({ viewport: { width: 1760, height: 800 } }); await p2.setContent(css + h + '</div>'); await p2.waitForTimeout(600);
  const out = process.env.SH_SHEET; fs.mkdirSync(path.dirname(out), { recursive: true }); await p2.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: 88 }); await p2.close(); console.log('wrote', out);
}
