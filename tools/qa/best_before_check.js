// tools/qa/best_before_check.js — the game's new name, Best Before (owner, 22 Dec: "I think best before", "Do a cover of the cover screen").
// At three phone sizes, phone look, no town saved: the found phone shows the Best Before cover at the top, inside the screen, clear of the
// phone and of "Tap to pick it up"; the page title says Best Before. The save keys (zombieHavenR1...) are not renamed, so old towns still open.
// Pictures: runs/ui_samples/best_before_<size>.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
fs.mkdirSync(out, { recursive: true });
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  FAIL ' + m); } else console.log('  ok   ' + m); };
const T = (process.env.ZH_BASE || 'http://localhost:8765') + '/index.html?3d=1';
(async () => { const b = await Q.launch();
  for (const [n, w, h] of [['phone', 390, 844], ['phoneN', 320, 568], ['phoneXL', 430, 932]]) {
    const p = await Q.page(b, { w, h, look: '' });
    await p.goto(T); await p.waitForFunction(() => document.getElementById('ptBox'), null, { timeout: 60000 }).catch(() => {}); await p.waitForTimeout(5000);
    const r = await p.evaluate(() => { const R = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
      const L = document.querySelector('.ptLogo b');
      return { title: document.title, logo: L && L.innerText.replace(/\s+/g, ' '), lb: R('.ptLogo'), ph: R('.ptFound'), tap: R('.ptTap'), old: /zombie haven/i.test(document.getElementById('ptBox').innerText) }; });
    ok(/^Best Before/.test(r.title), `${n}: page title "${r.title}"`);
    ok(r.logo === 'Best Before' && !r.old, `${n}: the cover says Best Before, no Zombie Haven on screen`);
    ok(r.lb && r.lb.t >= 0 && r.lb.l >= 0 && r.lb.r <= w, `${n}: the cover is inside the screen ${JSON.stringify(r.lb)}`);
    ok(r.lb && r.ph && r.lb.b <= r.ph.t + 24, `${n}: the cover clears the phone (cover bottom ${Math.round(r.lb.b)}, phone top ${Math.round(r.ph.t)})`);
    ok(r.ph && r.tap && r.ph.b <= r.tap.t + 24, `${n}: the phone clears "Tap to pick it up"`);
    await p.screenshot({ path: path.join(out, `best_before_${n}.png`) });
    await p.close();
  }
  await b.close(); process.exit(bad ? 1 : 0); })();
