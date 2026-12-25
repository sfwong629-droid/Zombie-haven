// tools/qa/early_close_check.js: closing or hiding the game while it is still loading must leave the saved town and its day backup alone
// (24 Dec bug hunt: until the menu pictures had loaded, saveGame wrote an empty Day 1 town over both).
// Saves a Day 92 town, opens the game again with its pictures held back, leaves the page during the load (title screen, then ?play=1), and
// compares the two saves. Then it lets the town load and checks that saving works again. Own web server. Exit 0 ok, 1 a check failed.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..');
const T = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1', async () => {
  const bad = [], u = `http://127.0.0.1:${srv.address().port}/index.html`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const up = () => p.waitForFunction(() => window.ZHG && document.getElementById('loading') && document.getElementById('loading').style.display === 'none', null, { timeout: 60000 });
  const leave = () => p.evaluate(() => dispatchEvent(new Event('pagehide')));
  const saves = () => p.evaluate(() => ['zombieHavenR1', 'zombieHavenR1_bak'].map((k) => { const d = JSON.parse(localStorage.getItem(k) || 'null'); return d ? `${d.S.townName} day ${d.S.day}, ${d.sv.length} people` : 'none'; }));
  await p.goto(u + '?play=1&nocut=1'); await up(); await p.evaluate(() => { delete ZHG.S.cut; ZHG.S.day = 92; ZHG.S.townName = 'Oldtown'; }); await leave();
  const first = await saves(); if (first.some((s) => !s.startsWith('Oldtown day 92'))) bad.push('the first save did not work: ' + first.join(' | '));
  let hold = true; await c.route(/\.(png|webp|jpg)(\?|$)/, async (r) => { for (let i = 0; hold && i < 100; i++) await new Promise((z) => setTimeout(z, 100)); r.continue().catch(() => {}); });
  for (const q of ['', '?play=1']) { hold = true; await p.goto(u + q, { waitUntil: 'commit' }); await p.waitForFunction(() => !!window.ZHG, null, { timeout: 60000 });
    const loading = await p.evaluate(() => document.getElementById('loading').style.display !== 'none'); if (!loading) bad.push('the game was not still loading, so this proves nothing ' + q);
    await leave(); const now = await saves(); if (now.join() !== first.join()) bad.push(`left while loading (${q || 'title'}): ${now.join(' | ')}`); hold = false; }
  await up(); await p.evaluate(() => { ZHG.S.day = 93; }); await leave(); const after = await saves(); if (!after[0].startsWith('Oldtown day 93')) bad.push('saving after the load does not work: ' + after.join(' | '));
  // the hours away: a building with 8 h of work left (levels have no clock any more), 3 h away; leaving again before the credit must not lose the 3 h, and they count once
  const age = () => p.evaluate(() => { const JOB = (h) => [{ type: 'barrel', x: 20, y: 20, rot: 0, w: 1, h: 1, need: {}, got: {}, inb: {}, id: 9999, cons: h * 216e3, dur: h * 216e3 }], k = 'zombieHavenR1', d = JSON.parse(localStorage.getItem(k)); d.S.sites = JOB(8); d.S.savedAt = Date.now() - 3 * 36e5; localStorage.setItem(k, JSON.stringify(d)); });
  const left = () => p.evaluate(() => ((ZHG.S.sites || []).length ? (ZHG.S.sites[0].cons / 216e3).toFixed(1) : 'none'));
  await p.goto(u.replace('index.html', 'css/')); await age(); await p.goto(u + '?play=1', { waitUntil: 'commit' });
  await p.waitForFunction(() => window.ZHG && ZHG.S.day === 93, null, { timeout: 60000, polling: 20 }); const l0 = await left(); await leave();
  if (l0 !== '8.0') bad.push('the credit was already given, so leaving early proves nothing: ' + l0);
  await p.goto(u + '?play=1'); await up(); await p.waitForTimeout(2500); let l1 = await left().catch(() => ''); for (let i = 0; i < 16 && l1 !== '5.0'; i++) { await p.waitForTimeout(500); l1 = await left().catch(() => ''); }   /* the page may open the town once more by itself (slotLost), just now: then the hours come a moment later */ if (l1 !== '5.0') bad.push(`3 h away with 8 h left, left early once: ${l1} h left, not 5.0`);
  await leave(); await p.goto(u + '?play=1'); await up(); await p.waitForTimeout(2500); const l2 = await left(); if (l2 !== '5.0') bad.push(`the 3 h were counted twice: ${l2} h left`);
  // hiding and coming back (events and clock simulated): 3 h away, hidden before the credit, back 5 h later = 8 h once; the same when it loads while hidden
  const age20 = () => p.evaluate(() => { const JOB = (h) => [{ type: 'barrel', x: 20, y: 20, rot: 0, w: 1, h: 1, need: {}, got: {}, inb: {}, id: 9999, cons: h * 216e3, dur: h * 216e3 }], k = 'zombieHavenR1', d = JSON.parse(localStorage.getItem(k)); d.S.sites = JOB(20); d.S.savedAt = Date.now() - 3 * 36e5; localStorage.setItem(k, JSON.stringify(d)); });
  await p.addInitScript(() => { const now = Date.now.bind(Date); window.shift = 0; Date.now = () => now() + window.shift; let hid = location.hash === '#bg'; Object.defineProperty(document, 'hidden', { get: () => hid }); window.setHidden = (v) => { hid = v; document.dispatchEvent(new Event('visibilitychange')); }; });
  await p.goto(u.replace('index.html', 'css/')); await age20(); await p.goto(u + '?play=1#bg'); await up(); await p.waitForTimeout(1600);   // opened in the background: no hide event ever comes
  await p.evaluate(() => { window.shift = 5 * 36e5; setHidden(false); }); { const h = await left(); if (h !== '12.0') bad.push(`opened in the background: ${h} h left, not 12.0`); }
  for (const mid of [false, true]) { const nm = mid ? 'hidden while loading' : 'hidden before the credit';
    await p.goto(u.replace('index.html', 'css/')); await age20(); hold = mid; await p.goto(u + '?play=1', { waitUntil: 'commit' });
    await p.waitForFunction((m) => window.ZHG && (m || ZHG.S.day === 93), mid, { timeout: 60000, polling: 20 });
    if (mid && await p.evaluate(() => ZHG.S.day === 93)) bad.push('the town was in too early, so this proves nothing: ' + nm);
    await p.evaluate(() => { setHidden(true); window.shift = 5 * 36e5; }); if (mid) { hold = false; await up(); }
    await p.evaluate(() => setHidden(false)); await p.waitForTimeout(1600); const h = await left(); if (h !== '12.0') bad.push(`${nm}: ${h} h left, not 12.0`);
    const st = await p.evaluate(() => { dispatchEvent(new Event('pagehide')); return (Date.now() - JSON.parse(localStorage.getItem('zombieHavenR1')).S.savedAt) / 36e5; }); if (st > .01) bad.push(`${nm}: the save still claims ${st.toFixed(1)} h away`); }
  console.log(bad.length ? 'FAIL: ' + bad.join('; ') : 'ok: leaving while the game loads keeps the town and its backup, saving works once it is in, and the hours away are credited once'); if (errs.length) console.log('page errors:', errs.slice(0, 3)); await b.close(); srv.close(); process.exit(bad.length ? 1 : 0);
});
