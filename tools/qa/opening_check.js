// tools/qa/opening_check.js — Story build chat, 13 Dec (W313 and the story build list: the opening's run to the farm, step 3b of 22-STORY-TEXTS.md).
// Plays the real opening scene of a new town (the found phone, Skip, Hello's four steps; the scene is NOT skipped) at phone size, phone look, and
// watches it every 50 ms while it plays:
//  - the words: every line shown is read from the subtitle; they must be the approved lines of "Step 3b · The escape, played", read from
//    docs/project/22-STORY-TEXTS.md, word for word and in order, each one shown once, with the speaker's name and job;
//  - each line is shown once on screen: no speech bubble of the four carries a line while the subtitle shows it (a name tag over the head only);
//  - the Search pill (and the chat head) are never visible during the scene;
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
  const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForFunction(() => document.getElementById('ptPick'), null, { timeout: 90000 }); await p.waitForTimeout(900);
  await p.click('#ptPick'); await p.waitForTimeout(400); await p.click('#plSkip'); await p.waitForTimeout(400); for (let k = 0; k < 4; k++) { await p.click('#hlGo', { noWaitAfter: true }); await p.waitForTimeout(300); }
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.cut && window.ZH3D && ZH3D.people().size, null, { timeout: 240000 });
  // the recorder: runs inside the page every 50 ms while the scene plays
  await p.evaluate(() => { const R = window.__op = { subs: [], dup: [], pill: 0, head: 0, n: 0, ph: [], t0: performance.now(), end: null, hours: [] };
    const vis = (id) => { const e = document.getElementById(id); return !!(e && e.offsetParent !== null && e.getBoundingClientRect().height > 2 && getComputedStyle(e).visibility !== 'hidden'); };
    const iv = setInterval(() => { const S = ZH.S, C = S.cut; if (!C) { R.end = performance.now(); clearInterval(iv); return; } R.n++;
      const sb = document.getElementById('cutSub'), h = sb ? sb.innerHTML : ''; const last = R.subs[R.subs.length - 1];
      if (h && (!last || last.h !== h)) R.subs.push({ h, txt: sb.innerText, ph: C.ph, at: performance.now() - R.t0 });
      const words = sb ? sb.innerText.toLowerCase() : '';
      for (const q of S.sv) if (q.bark && q.bark.t && words.includes(q.bark.t.toLowerCase())) R.dup.push(q.name + ': ' + q.bark.t);
      if (vis('srPill')) R.pill++; if (vis('hvHead')) R.head++;
      if (R.ph[R.ph.length - 1] !== C.ph) R.ph.push(C.ph);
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
  const after = await p.evaluate(() => ({ cut: !!ZH.S.cut, hq: ZH.world.buildings.some((b) => b.type === 'hq') }));
  ok(!after.cut && after.hq, `the scene ends and the camp is up: ${JSON.stringify(after)}`);
  fs.writeFileSync(path.join(out, `opening_${TAG}_last.json`), JSON.stringify({ R, shots }, null, 1));
  // the sheet: every picture, with its moment
  const cols = Math.min(6, shots.length), html = `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:grid;grid-template-columns:repeat(${cols},300px);gap:16px;padding:18px">${shots.map((s, i) => { const hh = Math.floor(s.hr), mm = Math.floor((s.hr - hh) * 60); return `<div><div style="font-size:13px;margin:0 0 6px;height:34px;overflow:hidden">${i + 1} · ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · ${s.ph}${s.z ? ' · ' + s.z + ' walkers' : ''}</div><img src="${s.f}" width="300" style="border-radius:14px;display:block"></div>`; }).join('')}</div>`;
  fs.writeFileSync(path.join(out, 'oc.html'), html); const rows = Math.ceil(shots.length / cols);
  const s = await Q.page(b, { w: 36 + cols * 316, h: 36 + rows * (650 + 56) }); await s.goto(Q.BASE + '/runs/ui_samples/oc.html'); await s.waitForTimeout(1200); await s.screenshot({ path: path.join(out, `opening_${TAG}_sheet.jpg`), fullPage: true, quality: 80 }); fs.unlinkSync(path.join(out, 'oc.html'));
  ok(!p.errs.length, `no page errors: ${p.errs.slice(0, 3).join(' | ')}`);
  await b.close(); console.log(bad ? `opening_check: ${bad} FAILED` : 'opening_check: all passed'); process.exit(bad ? 1 : 0);
})();
