// drive.js: a phone in a box. Serves the game folder, opens it in Chromium and takes player actions over HTTP.
// node drive.js <game folder> <state folder> [port] [ready-made town level, first start only]      then:  node p.js <command> ...
// The game's clock stands still between commands. Nothing here reads or changes the game's own data, except the day and hour (also on the screen) for the log.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [root, dir, port = 8900, town = 0] = process.argv.slice(2), S = path.join(dir, 'shots'); fs.mkdirSync(S, { recursive: true });
const T = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
const web = http.createServer((q, r) => { const f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); if (f.endsWith('game.js')) d = String(d).replace('window.ZH = { BUILD_TAG,', 'window.ZH = { BUILD_TAG, ttLoad, ttIndex,'); r.end(d); }); });
const log = (o) => fs.appendFileSync(path.join(dir, 'log.jsonl'), JSON.stringify(o) + '\n'), real = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await new Promise((r) => web.listen(+port + 1, r));
  let ctx, p, T0 = 0, gone = 0, errs = [], n = fs.readdirSync(S).length, size = [390, 844];
  const open = async () => {
    ctx = await chromium.launchPersistentContext(path.join(dir, 'profile'), { headless: true, viewport: { width: size[0], height: size[1] }, hasTouch: true, isMobile: size[0] < 900, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-blink-features=AutomationControlled'] });
    p = ctx.pages()[0] || await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 400)));
    const tf = path.join(dir, 'clock.txt'), t0 = fs.existsSync(tf) ? +fs.readFileSync(tf, 'utf8') : Date.now(), sf = path.join(dir, 'start.txt'); if (!fs.existsSync(sf)) fs.writeFileSync(sf, t0 + ' 0'); [T0, gone] = fs.readFileSync(sf, 'utf8').split(' ').map(Number);
    await p.clock.install({ time: t0 }); await p.goto(`http://localhost:${+port + 1}/index.html`); await p.clock.pauseAt(await p.evaluate(() => Date.now()) + 1500); await run(6000);
  };
  const draw3d = (on) => p.evaluate((on) => { const z = window.ZH3D; if (!z || !z.frame) return; if (!z.__f) z.__f = z.frame; z.frame = on ? z.__f : () => {}; }, on).catch(() => {});
  // seen time: the game runs every step; the picture is drawn four times a second (software drawing is slow), with real pauses so files load and slides finish
  const run = async (ms) => { for (let k = 0; k < ms; k += 250) { await draw3d(false); await p.clock.runFor(210); await draw3d(true); await p.clock.runFor(40); await real(40); } fs.writeFileSync(path.join(dir, 'clock.txt'), String(await p.evaluate(() => Date.now()))); };
  const look = () => p.evaluate(() => {
    const W = innerWidth, H = innerHeight, vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 3 && r.height > 3 && r.bottom > 0 && r.right > 0 && r.top < H && r.left < W && c.visibility !== 'hidden' && +c.opacity > .05 ? r : null; };
    const tx = (e) => (e.innerText || e.getAttribute('aria-label') || e.title || e.value || e.id || '').replace(/\s+/g, ' ').trim(); const taps = [], seen = new Set();
    for (const e of document.body.querySelectorAll('*')) { if (!e.matches('button,a,input,select,textarea,[role=button]')) { if (e.closest('button,a,svg') || getComputedStyle(e).cursor !== 'pointer' || (e.parentElement && getComputedStyle(e.parentElement).cursor === 'pointer')) continue; } const r = vis(e); if (!r) continue; const x = Math.round(Math.max(1, Math.min(W - 2, r.left + r.width / 2))), y = Math.round(Math.max(1, Math.min(H - 2, r.top + r.height / 2))); const at = document.elementFromPoint(x, y), cov = !(at && (e.contains(at) || at.contains(e))); const s = `${tx(e).slice(0, 90)} @${x},${y} ${Math.round(r.width)}x${Math.round(r.height)}${e.disabled ? ' (off)' : ''}${cov ? ' (covered)' : ''}`; if (!seen.has(s)) { seen.add(s); taps.push(s); } }
    const txt = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const s = w.currentNode.nodeValue.trim(); if (s && w.currentNode.parentElement && !/SCRIPT|STYLE/.test(w.currentNode.parentElement.tagName) && vis(w.currentNode.parentElement)) txt.push(s); }
    return { text: txt.join(' | ').slice(0, 5000), taps }; });
  const when = () => p.evaluate(() => (window.ZH && ZH.S ? `day ${ZH.S.day} ${String(Math.floor(ZH.S.hour) % 24).padStart(2, '0')}:00` : '')).catch(() => '');
  // what makes a wait stop: any new card, alert or button, like a player looking up
  const sig = () => p.evaluate(() => [...document.querySelectorAll('button,[role=button],#eventModal,#nfBox')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3 && r.top < innerHeight && r.bottom > 0 && getComputedStyle(e).visibility !== 'hidden'; }).map((e) => (e.innerText || e.id || '').replace(/[\d.,:%\s]+/g, ' ').trim().slice(0, 60)));
  const C = {
    async shot([name = 'view', scale]) { await run(500); const f = `${String(++n).padStart(4, '0')}_${name}.jpg`; await p.screenshot({ path: path.join(S, f), type: 'jpeg', quality: 80, scale: scale === 'big' ? 'device' : 'css', timeout: 120000 }); return { shot: path.join(S, f) }; },
    async look() { return look(); },
    async tap([x, y]) { await p.touchscreen.tap(+x, +y); await run(750); return {}; },
    async press([t, k = 0]) { const m = (await look()).taps.filter((s) => s.toLowerCase().includes(t.toLowerCase()) && !s.includes('(covered)')); if (!m[+k]) return { error: 'no such visible button', near: m }; const [, x, y] = m[+k].match(/@(\d+),(\d+)/); await C.tap([x, y]); return { pressed: m[+k] }; },
    async hold([x, y, ms = 900]) { await p.mouse.move(+x, +y); await p.mouse.down(); await run(+ms); await p.mouse.up(); await run(500); return {}; },
    async drag([a, b, c, d]) { await p.mouse.move(+a, +b); await p.mouse.down(); for (let i = 1; i <= 8; i++) { await p.mouse.move(+a + (c - a) * i / 8, +b + (d - b) * i / 8); await p.clock.runFor(30); } await p.mouse.up(); await run(500); return {}; },
    async zoom([d, x = size[0] / 2, y = size[1] / 2]) { await p.mouse.move(+x, +y); for (let i = 0; i < 3; i++) { await p.mouse.wheel(0, d === 'in' ? -240 : 240); await p.clock.runFor(60); } await run(400); return {}; },
    async type([t]) { await p.keyboard.type(t); await run(300); return {}; },
    async watch([sec = 5]) { await run(Math.min(60, +sec) * 1000); return {}; },
    // wait H: up to H game hours with the drawing off; the game runs every step it would have run. "wait H all" does not stop for new things.
    async wait([h = 6, all]) { const a = await when(), t0 = Date.now(), H = () => p.evaluate(() => ZH.S.day * 24 + ZH.S.hour % 24), h0 = await H(); const base = new Set(await sig()); let news = [], idle = 0, last = h0; await draw3d(false);
      while (Date.now() - t0 < 100000) { await p.clock.runFor(1000); const q = await H(); if (q - h0 >= +h) break; idle = q === last ? idle + 1 : 0; last = q; if (idle > 18) { news = ['the clock is not moving (a menu, card or fight is open, or the game is stuck)']; break; } if (all !== 'all') { news = (await sig()).filter((s) => s && !base.has(s)); if (news.length) break; } }
      await run(500); return { from: a, stoppedFor: news.slice(0, 6), realSeconds: Math.round((Date.now() - t0) / 1000) }; },
    // away M: close the game for M real minutes and open it again. reload: close and reopen at once
    async away([m = 0]) { await p.goto('about:blank').catch(() => {}); await ctx.close(); const f = path.join(dir, 'clock.txt'); fs.writeFileSync(f, String(+fs.readFileSync(f, 'utf8') + m * 60000)); fs.writeFileSync(path.join(dir, 'start.txt'), T0 + ' ' + (gone + m * 60000)); await open(); return {}; },
    async size([w, h]) { size = [+w, +h]; await p.setViewportSize({ width: size[0], height: size[1] }); await run(800); return {}; },
    async quit() { await ctx.close(); setTimeout(() => process.exit(0), 200); return {}; },
  };
  const first = town > 0 && !fs.existsSync(path.join(dir, 'clock.txt')); await open();
  if (first) { await p.evaluate((l) => { ZH.ttIndex().then((x) => ZH.ttLoad(l, false, x)); }, +town); await real(3000); for (let k = 0; k < 40; k++) { try { await p.clock.runFor(500); if (await p.evaluate(() => !!(window.ZH && ZH.S && ZH.S.testTown))) break; } catch (e) { /* the page is changing over */ } await real(700); } await run(4000); }
  let busy = Promise.resolve();
  http.createServer((q, r) => { let b = ''; q.on('data', (c) => b += c); q.on('end', () => { busy = busy.then(async () => { const [c, ...a] = JSON.parse(b); let o; try { o = C[c] ? await C[c](a) : { error: 'commands: ' + Object.keys(C).join(' ') }; } catch (e) { o = { error: String(e).slice(0, 300) }; }
    if (c !== 'quit') { o.now = await when(); o.minutesPlayed = +(((await p.evaluate(() => Date.now()).catch(() => T0 + gone)) - T0 - gone) / 60000).toFixed(1); } if (errs.length) o.gameErrors = errs.splice(0); log({ at: new Date().toISOString(), do: [c, ...a].join(' '), ...o, taps: undefined, text: o.text && o.text.slice(0, 600) }); r.end(JSON.stringify(o, null, 1)); }); }); }).listen(+port); console.log('ready');
})();
