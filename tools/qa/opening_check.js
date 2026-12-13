// tools/qa/opening_check.js — Story build chat, 13 Dec (W313 and the story build list: the opening's run to the farm, step 3b of 22-STORY-TEXTS.md).
// Plays the real opening scene of a new town (the found phone, Skip, Hello's four steps; the scene is NOT skipped) at phone size, phone look, and
// watches it every 50 ms while it plays:
//  - the words: every line shown is read from the subtitle; they must be the approved lines of "Step 3b · The escape, played", read from
//    docs/project/22-STORY-TEXTS.md, word for word and in order, each one shown once, with the speaker's name and job;
//  - each line is shown once on screen: no speech bubble of the four carries a line while the subtitle shows it (a name tag over the head only);
//  - the Search pill (and the chat head) are never visible during the scene;
//  - the clock (W313): the scene starts at about 04:40 (the light follows the scene's clock), the clock only runs forward, and the scene ends at
//    sunrise; then the clock reads 06:00 of day 1;
//  - the walkers: at least four chase the four on the road and are on screen in most looks of the run, none of the four loses health during the
//    scene, and none of the scene's walkers is left after it;
//  - the props (build 3): the overturned truck is on screen when Marcus says "...That's a Route 9 truck.", the barn's door and the boots when
//    Ben says "Those are my uncle's."; they are in the 3D scene only while the scene plays;
//  - Skip: jumps to the built camp at 06:00, day 1, with none of the scene's walkers left;
//  - after the scene: the camp is up, no page errors.
// Pictures from the real build, one every few seconds through the scene: runs/ui_samples/opening_<tag>_<n>.png and the sheet
// runs/ui_samples/opening_<tag>_sheet.jpg (TAG=<tag>, default "built"). Run: ZH_NOSERVER=1 node tools/qa/opening_check.js
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok   ' + m.split(':')[0]); };
const TAG = process.env.TAG || 'built', EVERY = +(process.env.EVERY || 4000);
const doc = fs.readFileSync(path.join(__dirname, '../../docs/project/22-STORY-TEXTS.md'), 'utf8');
function docLines(title) { const i = doc.indexOf('**' + title); if (i < 0) return null; let sec = doc.slice(i); const j = sec.indexOf('\n\n'); if (j > 0) sec = sec.slice(0, j); const L = [];
  for (const row of sec.split('\n').slice(1)) { const re = /💬 ([\w]+)[^:"]*: "([^"]*)"/g; let m; while ((m = re.exec(row))) L.push([m[1], m[2]]); } return L; }
const JOBS = { Marcus: 'guard', Lena: 'scavenger', Amy: 'medic', Ben: 'farmer' };
(async () => { const want = docLines('Step 3b · The escape, played'); ok(want && want.length === 7, `the page has step 3b's seven lines: ${JSON.stringify(want)}`);
  const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '', expose: 'project' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(900);
  await p.click('#ptPick'); await p.waitForTimeout(400); await p.click('#plSkip'); await p.waitForTimeout(400); for (let k = 0; k < 4; k++) { await p.click('#hlGo', { noWaitAfter: true }); await p.waitForTimeout(300); }
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.cut && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 });
  // the recorder: runs inside the page every 50 ms while the scene plays
  await p.evaluate(() => { const R = window.__op = { subs: [], dup: [], pill: 0, head: 0, n: 0, ph: [], t0: performance.now(), end: null, hours: [], hp0: null, hurt: 0, zsee: 0, zrun: 0, zmax: 0, zids: null, truckSeen: 0, truckLooks: 0, bootsSeen: 0, bootsLooks: 0, propsIn: 0 };
    const vis = (id) => { const e = document.getElementById(id); return !!(e && e.offsetParent !== null && e.getBoundingClientRect().height > 2 && getComputedStyle(e).visibility !== 'hidden'); };
    const iv = setInterval(() => { const S = ZH.S, C = S.cut; if (!C) { if (!R.end) { R.end = performance.now(); R.after = { line: 0, pill: 0, ov: 0, n: 0 }; }   /* 3D.499: the last screen: the "Day 1." line and the Search pill, looked at for 4 s */
        const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none'), sy = document.getElementById('say'), pl = document.getElementById('srPill'), A = R.after;
        const line = sy && vis(sy) && +getComputedStyle(sy).opacity > .1 && /Day 1/.test(sy.textContent) ? sy.getBoundingClientRect() : null, pill = pl && vis(pl) ? pl.getBoundingClientRect() : null;
        if (line) A.line++; if (pill) A.pill++; if (line && pill && line.left < pill.right && pill.left < line.right && line.top < pill.bottom && pill.top < line.bottom) A.ov++; if (++A.n > 80) clearInterval(iv); return; } R.n++;
      const sb = document.getElementById('cutSub'), h = sb ? sb.innerHTML : ''; const last = R.subs[R.subs.length - 1];
      if (h && (!last || last.h !== h)) R.subs.push({ h, txt: sb.innerText, ph: C.ph, at: performance.now() - R.t0 });
      const words = sb ? sb.innerText.toLowerCase() : '';
      for (const q of S.sv) if (q.bark && q.bark.t && words.includes(q.bark.t.toLowerCase())) R.dup.push(q.name + ': ' + q.bark.t);
      if (vis('srPill')) R.pill++; if (vis('hvHead')) R.head++;
      if (R.ph[R.ph.length - 1] !== C.ph) R.ph.push(C.ph);
      R.hours.push(C.hr != null ? C.hr : null);
      const inF = (x, y) => { const s = ZH.project(x, y), H = innerHeight; return s.x > 10 && s.x < innerWidth - 10 && s.y > H * .12 && s.y < H * .84; };
      if (window.ZH3D && ZH3D.scene && (typeof ZH3D.scene === 'function' ? ZH3D.scene() : ZH3D.scene).getObjectByName('opening')) R.propsIn++;
      if (C.props && /route 9 truck/.test(words)) { R.truckLooks++; if (inF(C.props.truck.x, C.props.truck.y)) R.truckSeen++; }
      if (C.props && /my uncle's\./.test(words)) { R.bootsLooks++; if (inF(C.props.barn.x + 1.3 / 2.4, C.props.barn.y + 2.6 / 2.4)) R.bootsSeen++; }
      const crew = S.sv.slice(0, 4); if (!R.hp0) R.hp0 = crew.map((q) => q.hp); if (crew.some((q, i) => q.hp < R.hp0[i])) R.hurt++;
      if (!R.zids && C.zs) { R.zids = 1; window.__opZs = C.zs.slice(); }
      const zs = S.z.filter((z) => z.cut && z.hp > 0); R.zmax = Math.max(R.zmax, zs.length);
      if (C.ph === 'run' && !crew.every((q) => q.cutWp >= 2)) { R.zrun++; const H = innerHeight; if (zs.filter((z) => { const s = ZH.project(z.w.x, z.w.y); return s.x > 0 && s.x < innerWidth && s.y > H * .12 && s.y < H * .84; }).length >= 2) R.zsee++; }
    }, 50); });
  // pictures every few seconds while it plays
  const shots = []; for (let i = 0; i < 40; i++) { const live = await p.evaluate(() => !!ZH.S.cut); if (!live) break; const f = `opening_${TAG}_${shots.length + 1}.png`;
    const info = await p.evaluate(() => { const S = ZH.S, C = S.cut, sb = document.getElementById('cutSub'); return { ph: C && C.ph, sub: sb ? sb.innerText.replace(/\n/g, ' · ') : '', hr: C && C.hr != null ? C.hr : S.hour + (ZH.tick % 1000) / 1000, z: S.z.filter((z) => z.hp > 0).length }; });
    await p.screenshot({ path: path.join(out, f), timeout: 200000 }); shots.push({ f, ...info }); console.log('  shot', shots.length, JSON.stringify(info)); await p.waitForTimeout(EVERY); }
  await p.waitForFunction(() => window.__op.end, null, { timeout: 300000 }).catch(() => {}); await p.waitForTimeout(1500);
  const R = await p.evaluate(() => window.__op);
  const shown = R.subs.map((s) => { const [head, ...rest] = s.txt.split('\n'); const who = head.trim().split(/\s+/)[0]; return [who, rest.join(' ').trim(), head.trim()]; });
  console.log('  lines shown:', JSON.stringify(shown.map((x) => x[2] + ': ' + x[1])));
  ok(JSON.stringify(shown.map((x) => [x[0], x[1]])) === JSON.stringify(want), `the subtitles are step 3b's lines, word for word, in order, each once:\n     game ${JSON.stringify(shown.map((x) => [x[0], x[1]]))}\n     page ${JSON.stringify(want)}`);
  ok(shown.every((x) => x[2] === x[0] + ' the ' + JOBS[x[0]]), `each line has the speaker's name and job: ${JSON.stringify(shown.map((x) => x[2]))}`);
  ok(!R.dup.length, `no line is also a speech bubble (each line shown once): ${JSON.stringify(R.dup.slice(0, 3))}`);
  ok(R.n > 100 && !R.pill && !R.head, `the Search pill and the chat head stay hidden during the scene (${R.n} looks; pill seen ${R.pill}, head ${R.head})`);
  const H = R.hours.filter((h) => h != null), mono = H.every((h, i) => !i || h >= H[i - 1] - 1e-9);
  ok(H.length > 50 && H[0] >= 4.6 && H[0] <= 4.8 && mono && H[H.length - 1] >= 5.95, `the scene runs from about 04:40 to sunrise, forward only: first ${H[0] && H[0].toFixed(3)}, last ${H[H.length - 1] && H[H.length - 1].toFixed(3)}, forward ${mono}`);
  ok(R.zmax >= 4 && R.zrun > 20 && R.zsee / R.zrun >= .6, `walkers chase the four and are on screen: ${R.zmax} walkers; 2+ on screen in ${R.zsee} of ${R.zrun} looks of the run`);
  ok(R.propsIn > 50 && R.truckLooks > 3 && R.truckSeen >= R.truckLooks * .8 && R.bootsLooks > 3 && R.bootsSeen >= R.bootsLooks * .8, `the truck is on screen at Marcus's truck line, the boots at Ben's line: ${JSON.stringify({ props: R.propsIn, truck: [R.truckSeen, R.truckLooks], boots: [R.bootsSeen, R.bootsLooks] })}`);
  ok(!R.hurt, `nobody is hurt during the scene (${R.hurt} looks with less health)`);
  // 3D.499: the light and the last screen. The scene's first picture (04:40) must be much darker than the screen after it (06:00); the Search pill must not sit on the "Day 1." line
  const lum = async (f) => { const b64 = fs.readFileSync(path.join(out, f)).toString('base64'); return p.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const y0 = Math.round(im.height * .12), h = Math.round(im.height * .68), d = g.getImageData(0, y0, im.width, h).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; return t / (d.length / 4) / 255; }, b64); };
  const lastShot = shots.length ? shots[shots.length - 1] : null;
  const O = await p.evaluate(() => window.__op.after || { line: 0, pill: 0, ov: 0 }); const seenLine = O.line, seenPill = O.pill, overlap = O.ov;
  await p.screenshot({ path: path.join(out, `opening_${TAG}_after.png`), timeout: 200000 });
  const lum0 = shots.length ? await lum(shots[0].f) : 1, lum1 = await lum(`opening_${TAG}_after.png`);
  console.log('  brightness: 04:40 ' + lum0.toFixed(3) + ', 06:00 ' + lum1.toFixed(3) + ', ratio ' + (lum0 / lum1).toFixed(2) + `; the Day 1 line seen in ${seenLine} looks, the Search pill in ${seenPill}, overlapping in ${overlap}`);
  ok(lum0 < .45 * lum1, `the scene is dark at 04:40 (brightness ${lum0.toFixed(3)}) next to 06:00 (${lum1.toFixed(3)}): under 45% of it`);
  ok(seenLine >= 1 && !overlap, `the Search pill does not sit on the "Day 1. Build up..." line: line seen ${seenLine} looks, overlap ${overlap}`);
  const after = await p.evaluate(() => ({ cut: !!ZH.S.cut, hq: ZH.world.buildings.some((b) => b.type === 'hq'), day: ZH.S.day, hour: ZH.S.hour, clock: (document.getElementById('clock') || {}).textContent, left: (window.__opZs || []).filter((z) => ZH.S.z.includes(z)).length, cutZ: ZH.S.z.filter((z) => z.cut).length, light: ZH.S.hour + (ZH.tick % 1000) / 1000, props: !!(window.ZH3D && ZH3D.scene && (typeof ZH3D.scene === 'function' ? ZH3D.scene() : ZH3D.scene).getObjectByName('opening')) }));
  ok(after.day === 1 && after.hour === 6 && after.light < 6.2 && !after.left && !after.cutZ && !after.props, `after the scene: 06:00 of day 1, the scene's walkers gone: ${JSON.stringify(after)}`);
  ok(!after.cut && after.hq, `the scene ends and the camp is up: ${JSON.stringify(after)}`);
  fs.writeFileSync(path.join(out, `opening_${TAG}_last.json`), JSON.stringify({ R, shots }, null, 1));
  // the sheet: every picture, with its moment
  const cols = Math.min(6, shots.length), html = `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:repeat(${cols},300px);gap:16px;padding:18px">${shots.map((s, i) => { const hh = Math.floor(s.hr), mm = Math.floor((s.hr - hh) * 60); return `<div><div style="font-size:13px;margin:0 0 6px;height:34px;overflow:hidden">${i + 1} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · ${s.ph}${s.z ? ' · ' + s.z + ' walkers' : ''}</div><img src="${s.f}" width="300" style="border-radius:14px;display:block"></div>`; }).join('')}</div>`;
  fs.writeFileSync(path.join(out, 'oc.html'), html); const rows = Math.ceil(shots.length / cols);
  const s = await Q.page(b, { w: 36 + cols * 316, h: 36 + rows * (650 + 56) }); await s.goto(Q.BASE + '/runs/ui_samples/oc.html'); await s.waitForTimeout(1200); await s.screenshot({ path: path.join(out, `opening_${TAG}_sheet.jpg`), fullPage: true, quality: 80 }); fs.unlinkSync(path.join(out, 'oc.html'));
  ok(!p.errs.length, `no page errors: ${p.errs.slice(0, 3).join(' | ')}`);
  // Skip, a few seconds in
  const k = await Q.page(b, { w: 390, h: 844, look: '' }); await k.goto(Q.BASE + '/index.html?3d=1'); await k.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await k.waitForTimeout(900);
  await k.click('#ptPick'); await k.waitForTimeout(400); await k.click('#plSkip'); await k.waitForTimeout(400); for (let i = 0; i < 4; i++) { await k.click('#hlGo', { noWaitAfter: true }); await k.waitForTimeout(300); }
  await k.waitForFunction(() => window.ZH && ZH.S && ZH.S.cut && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 }); await k.waitForTimeout(3000);
  const zs0 = await k.evaluate(() => { window.__kz = ZH.S.cut.zs.slice(); return { n: window.__kz.length, hr: ZH.S.cut.hr }; }); await k.click('#cutSkip'); await k.waitForTimeout(1500);
  const sk = await k.evaluate(() => ({ cut: !!ZH.S.cut, day: ZH.S.day, hour: ZH.S.hour, left: window.__kz.filter((z) => ZH.S.z.includes(z)).length, hq: ZH.world.buildings.some((b) => b.type === 'hq') }));
  ok(zs0.n >= 4 && !sk.cut && sk.hq && sk.day === 1 && sk.hour === 6 && !sk.left, `Skip: the camp at 06:00 of day 1, the walkers gone: ${JSON.stringify({ zs0, sk })}`);
  ok(!k.errs.length, `Skip: no page errors: ${k.errs.slice(0, 3).join(' | ')}`);
  await b.close(); console.log(bad ? `opening_check: ${bad} FAILED` : 'opening_check: all passed'); process.exit(bad ? 1 : 0);
})();
