// tools/qa/best_before_check.js — the cover of Best Before and the app icon (owner, 22 Dec: "I think best before"; 24 Dec, on the painted cover:
// "Title A is good", and on the icon: "A"). Phone look, no town saved, at the phone sizes below and in a PC window: the picture loads, its painted name is
// inside the screen and below the notch, the button lies over the painted phone, "Tap to pick it up" clears it, the page title says Best Before, a tap starts
// the prologue, a long press opens the home screen, and without the picture the name still shows. The icon files load from the page and the manifest.
// The save keys (zombieHavenR1...) are not renamed, so old towns still open. Pictures: runs/ui_samples/best_before_<size>.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
fs.mkdirSync(out, { recursive: true });
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok   ' + m); };
const T = (process.env.ZH_BASE || 'http://localhost:8765') + '/index.html?3d=1';
// where the name and the phone are painted, as parts of the picture (941 x 1672)
const NAME = { l: 172 / 941, r: 787 / 941, t: 114 / 1672, b: 446 / 1672 }, PHONE = { l: 303 / 941, r: 668 / 941, t: 1108 / 1672, b: 1368 / 1672 };
const SIZES = [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932], ['phoneTall', 360, 880], ['phoneShort', 360, 560], ['phoneSmall', 320, 454], ['sideways', 844, 390], ['tablet', 768, 1024], ['pc', 1280, 800]];
const open = async (b, w, h, prep) => { const p = await Q.page(b, { w, h, look: '', dsf: w < 500 ? 2 : 1 }); if (prep) await prep(p); await p.goto(T, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('#ptBox', { timeout: 60000 }); return p; };
(async () => { const b = await Q.launch();
  for (const [n, w, h] of SIZES) {
    const p = await open(b, w, h); await p.waitForFunction(() => { const i = document.querySelector('.ptArt img'); return i && i.complete; }, null, { timeout: 30000 });
    const r = await p.evaluate(() => { const R = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }, g = document.createRange(); g.selectNodeContents(document.querySelector('.ptTap')); const t = g.getBoundingClientRect();
      return { title: document.title, nat: document.querySelector('.ptArt img').naturalWidth, art: R('.ptArt'), btn: R('.ptFound'), tap: { l: t.left, r: t.right, t: t.top, b: t.bottom }, old: /zombie haven/i.test(document.getElementById('ptBox').innerText) }; });
    const at = (q) => { const W = r.art.r - r.art.l, H = r.art.b - r.art.t; return { l: r.art.l + q.l * W, r: r.art.l + q.r * W, t: r.art.t + q.t * H, b: r.art.t + q.b * H }; }, nm = at(NAME), ph = at(PHONE), px = (q) => Object.values(q).map(Math.round).join(' ');
    ok(/^Best Before/.test(r.title) && !r.old && r.nat === 941, `${n}: the picture loaded, page title "${r.title}"`);
    ok(nm.l >= 8 && nm.r <= w - 8 && nm.t >= h * 0.06 - 1, `${n}: the painted name is inside the screen (${px(nm)} of ${w} x ${h})`);
    ok(r.btn.l <= ph.l && r.btn.r >= ph.r && r.btn.t <= ph.t && r.btn.b >= ph.b && r.btn.l >= 0 && r.btn.r <= w, `${n}: the button covers the painted phone (${px(r.btn)} over ${px(ph)})`);
    ok(r.tap.t >= ph.b + 4 && r.tap.b <= h - 16, `${n}: "Tap to pick it up" is under the phone (${Math.round(ph.b)} to ${Math.round(r.tap.t)})`);
    ok(r.art.t <= 0.5 && r.art.b >= h - 0.5 && (w / h > 0.57 || (r.art.l <= 0.5 && r.art.r >= w - 0.5)), `${n}: the picture fills the screen`);
    await p.waitForTimeout(700); await p.screenshot({ path: path.join(out, `best_before_${n}.png`) });
    if (n === 'phoneN') { const x = (ph.l + ph.r) / 2, y = (ph.t + ph.b) / 2; await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(900); await p.mouse.up(); ok(await p.evaluate(() => (document.getElementById('ptBox') || { dataset: {} }).dataset.mode) === 'home', `${n}: a long press opens the home screen`); }
    else { await p.mouse.click((ph.l + ph.r) / 2, (ph.t + ph.b) / 2); await p.waitForTimeout(500); ok(await p.evaluate(() => !!document.getElementById('plBox') && !document.getElementById('ptBox')), `${n}: a tap on the phone starts the prologue`); }
    if (n === 'phone') {
      const ic = await p.evaluate(async () => { const m = await (await fetch(document.querySelector('link[rel=manifest]').href)).json(), L = [...document.querySelectorAll('link[rel=icon],link[rel=apple-touch-icon]')].map((e) => [e.href, e.sizes.value || '180x180']).concat(m.icons.map((i) => [new URL(i.src, location.href).href, i.sizes]));
        return Promise.all(L.map(([u, s]) => new Promise((go) => { const i = new Image(); i.onload = () => go([u.split('/').pop(), s, `${i.naturalWidth}x${i.naturalHeight}`]); i.onerror = () => go([u, s, 'missing']); i.src = u; }))); });
      ok(ic.length === 4 && ic.every((x) => x[1] === x[2]), `the icons load at their sizes: ${JSON.stringify(ic)}`);
    }
    ok(!p.errs.length, `${n}: no page errors ${p.errs.join('; ')}`); await p.close();
  }
  { let go; const held = new Promise((r) => { go = r; }), p = await open(b, 390, 844, (q) => q.route(/cover\.webp/, async (r) => { await held; await r.abort(); }));   /* first held back, then failed */
    const vis = () => p.evaluate(() => getComputedStyle(document.querySelector('.ptTap')).visibility); ok(await vis() === 'hidden', 'the words wait for the picture'); go(); await p.waitForSelector('.ptName', { timeout: 10000 });
    const a = await p.evaluate(() => [document.querySelector('.ptName').innerText, !!document.querySelector('.ptArt img')]); ok(a[0] === 'Best Before' && !a[1] && await vis() === 'visible', `without the picture the name is written: ${JSON.stringify(a)}`);
    await p.screenshot({ path: path.join(out, 'best_before_nopicture.png') }); await p.click('#ptPick'); await p.waitForTimeout(400); ok(await p.evaluate(() => !!document.getElementById('plBox')), 'and the button still works'); await p.close(); }
  await b.close(); console.log(bad ? `${bad} FAILED` : 'best_before_check: all ok'); process.exit(bad ? 1 : 0); })();
