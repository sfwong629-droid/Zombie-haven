// tools/qa/downtimer_mock.js — owner, 15 Dec 13:25: "The down timer, can we do something else instead of the number with the yellow around it?
// Think of something that match our style and play style. The one right now is a weird font also." Mockup only, nothing built, no game file touched.
// Over the REAL level 9 test town at night (phone look, 390x844 at 2x), a fight at the north fence, fighters knocked down (hp 0, so the game's own
// down state, bleed timer and ring run). Row 0 is today's ring as the game draws it; rows A-D are drawn over the picture with the game's real ring
// switched off (s.bleed hidden for one frame): A heart sticker that drains + beats faster, B medic badge with a draining ring (m:ss on tap),
// C the person's own "Help!" bubble with a bar that empties, D a ground ring that shrinks + a small cross sticker.
// Each shown: one down (2:10), three down at once, the last 30 seconds. Text is Manrope 800, the font of the game's bubbles and status tags.
// Pictures: runs/ui_samples/downtimer_<row>_<state>.png, sheet runs/ui_samples/downtimer_mock.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const INK = '#161616', RED = '#E0482F', CREAM = '#FFFDF4', PAPER = '#F6ECD2';
const CSS = `.dm{position:fixed;z-index:9990;pointer-events:none;font-family:Manrope,system-ui,sans-serif}
.dm svg{display:block;overflow:visible}
.dmHeart{filter:drop-shadow(0 2.5px 0 rgba(0,0,0,.32))}
@keyframes dmBeat{0%,100%{transform:scale(1)}18%{transform:scale(1.18)}34%{transform:scale(.96)}50%{transform:scale(1.1)}70%{transform:scale(1)}}
@keyframes dmPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}
@keyframes dmShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-1.5px)}75%{transform:translateX(1.5px)}}
.dmBadge{filter:drop-shadow(0 2.5px 0 rgba(0,0,0,.32))}
.dmPill{padding:1px 8px 2px;border-radius:99px;background:${CREAM};border:2.2px solid ${INK};box-shadow:2px 2px 0 ${INK};color:${INK};font:800 12px Manrope,system-ui,sans-serif;white-space:nowrap}
.dmPill i{font-style:normal;color:${RED}}
.dmBub{position:relative;background:${CREAM};border:2.4px solid ${INK};border-radius:10px;box-shadow:2.6px 2.6px 0 ${INK};padding:3px 9px 5px;color:${INK};font:800 13px Manrope,system-ui,sans-serif;text-align:center;min-width:46px}
.dmBub:after{content:"";position:absolute;left:50%;bottom:-9px;margin-left:-6px;width:12px;height:9px;background:${CREAM};clip-path:polygon(0 0,100% 0,45% 100%)}
.dmBub:before{content:"";position:absolute;left:50%;bottom:-12px;margin-left:-8px;width:16px;height:12px;background:${INK};clip-path:polygon(0 0,100% 0,45% 100%);z-index:-1;transform:translate(1.5px,1px)}
.dmBub .bar{height:5px;margin-top:3px;border-radius:3px;background:${PAPER};border:1.6px solid ${INK};overflow:hidden;box-sizing:content-box}
.dmBub .bar u{display:block;height:100%;background:${RED}}
.dmGround{border-radius:50%;box-sizing:border-box}`;
const NAMES = ['A', 'B', 'C'];
(async () => { const b = await Q.launch(); const b2 = { newPage: (o) => b.newPage({ ...o, deviceScaleFactor: 2 }) };
  const p = await Q.page(b2, { w: 390, h: 844, expose: 'banner, ui, mobZombie, closeP, OPTS, applyLook, saveOpts, isFighter' });
  await p.goto(Q.BASE + '/index.html?3d=1'); await p.waitForTimeout(7000);
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('zombieHavenR1_s3')) localStorage.removeItem(k); });
  await p.click('#tTT'); await p.waitForTimeout(1200); await p.click('[data-tt="9"]', { noWaitAfter: true });
  await p.waitForFunction(() => window.ZH && ZH.S && ZH.S.testTown && ZH.S.sv && ZH.S.sv.length, null, { timeout: 200000 });
  await p.waitForFunction(() => { const e = document.getElementById('worldLoad'); return !e || getComputedStyle(e).display === 'none'; }, null, { timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(2500); await Q.clearCards(p); for (let i = 0; i < 3; i++) { const g = p.locator('button:visible', { hasText: 'No more tips' }); if (await g.count()) await g.first().click().catch(() => {}); await p.waitForTimeout(500); }
  /* night, a horde inside the north fence, fighters gathered there, the fight run for a while */
  const info = await p.evaluate(() => { const S = ZH.S; ZH.ARRIVE.low = ZH.ARRIVE.high = 1e9; ZH.OPTS.look = 'phone'; ZH.saveOpts(); ZH.applyLook(); S.z.length = 0; S.hour = 21;
    const Wd = window.ZHWorld || ZH.Wd, Z = Wd.WALLZONE, x = Math.floor((Z.x0 + Z.x1) / 2), y = Z.y0 + 3;
    for (let i = 0; i < 12; i++) ZH.mobZombie([x - 3 + (i % 6), y - 1 + Math.floor(i / 6)]);
    const F = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away').slice(0, 7); F.forEach((q, i) => { q.w = { x: x - 3 + i * 1.1, y: y + 3 + (i % 2) }; });
    ZH.step(240); return { x, y, n: F.length, cls: document.documentElement.className, font: getComputedStyle(document.body).fontFamily, bleedMax: ZH.bleedMax ? ZH.bleedMax() : null }; });
  console.log(JSON.stringify(info));
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'ccBox'; d.style.display = 'none'; document.body.appendChild(d); });   /* the game waits (as with Control Center open) */
  /* knock three fighters down in a row near the middle of the fight, zombies around them */
  const setup = await p.evaluate(() => { const S = ZH.S; const live = S.sv.filter((q) => q.hp > 0 && ZH.isFighter(q) && q.mode !== 'away'); const c = live.reduce((a, o) => ({ x: a.x + o.w.x / live.length, y: a.y + o.w.y / live.length }), { x: 0, y: 0 });
    const D = live.slice(0, 3), others = live.slice(3), pos = [[-1.1, .5], [0, -.3], [1.1, .6]]; c.x -= 3; c.y -= 3;
    D.forEach((q, i) => { q.w = { x: c.x + pos[i][0], y: c.y + pos[i][1] }; q.hp = 0; });
    others.forEach((q, i) => { q.w = { x: c.x + (i % 2 ? 2.6 : -2.6) + (i > 1 ? (i % 2 ? 1 : -1) : 0), y: c.y + .8 + i * .5 }; });
    const Zs = S.z.filter((z) => z.hp > 0); Zs.slice(0, 5).forEach((z, i) => { z.w = { x: c.x + [-1.8, -.5, .8, 2, 0.2][i], y: c.y + [-1, -1.2, -.9, -.7, -1.8][i] }; });
    ZH.step(3); S.sv.forEach((q) => { q.bark = null; }); try { ZH.cam.z = 1.7; ZH.centerOn(c.x, c.y); } catch (e) {} ZH.ui();
    window.__D = D; return { c, down: D.map((q) => q.mode + ':' + q.bleed), max: ZH.bleedMax ? ZH.bleedMax() : null, cz: ZH.cam && ZH.cam.z }; });
  console.log(JSON.stringify(setup)); await Q.clearCards(p); await p.waitForTimeout(1500); await p.addStyleTag({ content: CSS + '#ttJump{display:none!important}' });
  const fonts = await p.evaluate(() => document.fonts.ready.then(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + f.weight)));
  console.log('fonts', JSON.stringify(fonts));
  const proj = () => p.evaluate(() => { const S = ZH.S, keep = S.sh; S.sh = { view: true }; const r = window.__D.map((q) => ({ g: ZH3D.shProject(q.w.x, q.w.y, 0), h: ZH3D.shProject(q.w.x, q.w.y, .55), t: ZH3D.shProject(q.w.x, q.w.y, 1.15) })); S.sh = keep; return r; });
  const P = await proj(); console.log(JSON.stringify(P)); const BM = setup.max || 12000;
  const add = (h) => p.evaluate((h) => document.body.insertAdjacentHTML('beforeend', h), h);
  const clear = () => p.evaluate(() => document.querySelectorAll('.dm').forEach((e) => e.remove()));
  /* who is down (the real state) and their bleed, per state */
  const STATES = [{ k: 'one', who: [0], secs: [130], lbl: 'One down · 2:10 left' }, { k: 'three', who: [0, 1, 2], secs: [200, 105, 50], lbl: 'Three down at once' }, { k: 'last', who: [0, 1, 2], secs: [26, 14, 5], lbl: 'The last 30 seconds' }];
  const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const heart = (f, last, sz) => { const id = 'h' + Math.random().toString(36).slice(2, 7), top = 34 - 30 * f, beat = (1.15 - .8 * (1 - f)).toFixed(2); const d = 'M20 35.5C6 26 2.5 16.5 7.5 11.2 11.8 6.8 18 8 20 13.2 22 8 28.2 6.8 32.5 11.2 37.5 16.5 34 26 20 35.5Z';
    return `<div class="dmHeart" style="width:${sz}px;height:${sz}px;animation:dmBeat ${last ? .42 : beat}s infinite;transform-origin:50% 60%"><svg viewBox="0 0 40 40" width="${sz}" height="${sz}"><defs><clipPath id="${id}"><rect x="0" y="${top}" width="40" height="${40 - top}"/></clipPath></defs><path d="${d}" fill="#fff" stroke="#fff" stroke-width="7.4" stroke-linejoin="round"/><path d="${d}" fill="${PAPER}"/><path d="${d}" fill="${last ? '#EA3A22' : RED}" clip-path="url(#${id})"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M11 13.6c1.6-2.2 4.2-2.6 6-1.2" fill="none" stroke="${CREAM}" stroke-width="2.6" stroke-linecap="round" opacity="${f > .12 ? 1 : .3}"/></svg></div>`; };
  const badge = (f, last, sz) => { const C = 2 * Math.PI * 17, id = 'b' + Math.random().toString(36).slice(2, 7);
    return `<div class="dmBadge" style="width:${sz}px;height:${sz}px;${last ? 'animation:dmPulse .5s infinite' : ''}"><svg viewBox="0 0 44 44" width="${sz}" height="${sz}"><circle cx="22" cy="22" r="20.5" fill="#fff"/><circle cx="22" cy="22" r="17" fill="none" stroke="${INK}" stroke-width="6.6"/><circle cx="22" cy="22" r="17" fill="none" stroke="${PAPER}" stroke-width="3.6"/><circle cx="22" cy="22" r="17" fill="none" stroke="${last ? '#EA3A22' : RED}" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="${(C * f).toFixed(1)} ${C}" transform="rotate(-90 22 22)"/><circle cx="22" cy="22" r="12" fill="${CREAM}" stroke="${INK}" stroke-width="2.2"/><path d="M19.6 14.8h4.8v4.8h4.8v4.8h-4.8v4.8h-4.8v-4.8h-4.8v-4.8h4.8z" transform="translate(0 -.4)" fill="${RED}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/><path d="M14.6 18.5a8 8 0 0 1 3-3.4" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".9"/></svg></div>`; };
  const CROSS = await p.evaluate(() => (window.ZHIcons ? ZHIcons.svg('meds', 26) : ''));
  const html = {
    A: (pp, f, s, last, i) => `<div class="dm" style="left:${pp.t.x}px;top:${pp.h.y - 38}px;transform:translate(-50%,-50%)">${heart(f, last, 40)}</div>`,
    B: (pp, f, s, last, i, tap) => `<div class="dm" style="left:${pp.t.x}px;top:${pp.h.y - 40}px;transform:translate(-50%,-50%)">${badge(f, last, 46)}</div>` + (tap ? `<div class="dm" style="left:${pp.t.x}px;top:${pp.h.y - 40 + 34}px;transform:translate(-50%,0)"><div class="dmPill">${mmss(s)}</div></div>` : ''),
    C: (pp, f, s, last, i) => `<div class="dm" style="left:${pp.t.x}px;top:${pp.h.y - 20}px;transform:translate(-50%,-100%);${last ? 'animation:dmShake .18s infinite' : ''}"><div class="dmBub">${last ? 'Help!!' : 'Help!'}<div class="bar" style="width:44px"><u style="width:${Math.round(f * 100)}%;${last ? 'background:#EA3A22' : ''}"></u></div></div></div>`,
    D: (pp, f, s, last, i) => { const w = 150 * (.26 + .74 * f), h = w * .5; return `<div class="dm dmGround" style="left:${pp.g.x}px;top:${pp.g.y + 4}px;width:${w}px;height:${h}px;transform:translate(-50%,-50%);background:radial-gradient(ellipse at center,rgba(224,72,47,.10),rgba(224,72,47,${last ? .42 : .30}));border:3.4px solid ${last ? '#EA3A22' : RED};box-shadow:0 0 0 2px #fff,0 0 0 3.6px ${INK};${last ? 'animation:dmPulse .5s infinite' : ''}"></div><div class="dm" style="left:${pp.t.x}px;top:${pp.h.y - 34}px;transform:translate(-50%,-50%);filter:drop-shadow(0 2.5px 0 rgba(0,0,0,.3))">${CROSS}</div>`; } };
  
  const rows = [['today', 'Today: yellow ring + number (Fredoka, in seconds)'], ['A', 'A · Heart sticker: drains red to empty, beats faster, no number'], ['B', 'B · Medic badge + draining ring; m:ss on tap'], ['C', 'C · The person\'s own "Help!" bubble + a bar that empties'], ['D', 'D · Soft ring on the ground that shrinks + small cross sticker']];
  const shots = [];
  for (const [rk] of rows) for (const st of STATES) {
    await clear();
    await p.evaluate(({ st, rk, BM }) => { const D = window.__D, S = ZH.S; D.forEach((q, i) => { const on = st.who.includes(i); if (on) { q.hp = 0; q.mode = 'down'; q.bleed = rk === 'today' ? st.secs[st.who.indexOf(i)] * 60 : null; q.__s = st.secs[st.who.indexOf(i)] * 60; } else { q.mode = 'free'; q.hp = q.max; q.bleed = null; q.stable = false; q.__s = 0; } }); ZH.ui(); }, { st, rk, BM });
    await p.waitForTimeout(700);
    const pr = await proj();
    if (rk !== 'today') { let h = ''; st.who.forEach((i, j) => { const s = st.secs[j], f = Math.max(0, Math.min(1, s * 60 / BM)); h += html[rk](pr[i], f, s, st.k === 'last', i, rk === 'B' && ((st.k === 'one') || (st.k === 'three' && j === 1))); }); await add(h); }
    await p.waitForTimeout(350);
    const g = st.who.map((i) => pr[i]), xs = g.flatMap((q) => [q.g.x]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = g.reduce((a, q) => a + q.g.y, 0) / g.length - 30;
    const W = 340, H = 300, x0 = Math.max(0, Math.min(390 - W, cx - W / 2)), y0 = Math.max(0, Math.min(844 - H, cy - H / 2));
    const f = path.join(out, `downtimer_${rk}_${st.k}.png`); await p.screenshot({ path: f, clip: { x: x0, y: y0, width: W, height: H } }); shots.push([rk, st.k]);
  }
  /* restore the real state so the check of the mock leaves the town as it was */
  await clear();
  const sheet = `<meta charset="utf-8"><style>@font-face{font-family:Manrope;font-weight:700 800;src:url('../../assets/fonts/Manrope-800.woff2')}body{margin:0;background:#1b1712;color:#FFFDF4;font-family:Manrope,system-ui,sans-serif}.h{padding:18px 22px 4px;font-size:21px;font-weight:800}.h small{display:block;font-size:13px;font-weight:700;color:#cdbf9f;margin-top:3px}.r{padding:8px 22px 14px;border-top:2px solid #3a3226}.r>b{display:block;font-size:17px;margin:6px 0 8px;font-weight:800}.g{display:grid;grid-template-columns:repeat(3,340px);gap:12px}.g div{font-size:12.5px;font-weight:700;color:#cdbf9f}.g img{display:block;width:340px;height:300px;border-radius:14px;margin-top:4px}</style>
<div class="h">Down timer, four ways · real build, level 9, a fight at the north fence<small>Phone size (390 wide, shown at 2x). Zoom is the game's own. Row 0 is what the game draws today.</small></div>` + rows.map(([rk, t]) => `<div class="r"><b>${t}</b><div class="g">${STATES.map((st) => `<div>${st.lbl}<img src="downtimer_${rk}_${st.k}.png"></div>`).join('')}</div></div>`).join('');
  fs.writeFileSync(path.join(out, 'dt.html'), sheet);
  const s = await Q.page({ newPage: (o) => b.newPage({ ...o, deviceScaleFactor: 2 }) }, { w: 1140, h: 1000 }); await s.goto(Q.BASE + '/runs/ui_samples/dt.html'); await s.waitForTimeout(1500); await s.screenshot({ path: path.join(out, 'downtimer_mock.png'), fullPage: true }); fs.unlinkSync(path.join(out, 'dt.html'));
  if (p.errs.length) console.log('page errors:', p.errs.slice(0, 3)); await b.close(); console.log('downtimer_mock: done'); })();
