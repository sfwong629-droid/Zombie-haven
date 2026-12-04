// tools/qa/story1_mock.js — Video chat, 4 Dec (W291, build list job 1 and 4; owner: "I am ok with all of them start them give me mock up if need for approval").
// Mockup only, nothing built. Drawn over the real town in the phone look: A the stock with food in two kinds and pickles; B the setting "The town's food";
// C a story choice in a Messages thread, each reply showing what it gives (green) and what it costs (red), asked by one of the four.
// Pictures: runs/ui_samples/story1_<A..C>.png, story1_sheet.png.
const Q = require('./lib'); const path = require('path'); const fs = require('fs'); const out = path.join(__dirname, '../../runs/ui_samples');
const CSS = `#nfBox,#lpIsl,.srPill{display:none!important}
.s1dim{position:fixed;inset:0;z-index:9990;background:rgba(10,14,20,.35);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.s1{position:fixed;left:0;right:0;bottom:0;top:74px;z-index:9991;border-radius:22px 22px 0 0;background:rgba(242,242,247,.94);-webkit-backdrop-filter:blur(30px);backdrop-filter:blur(30px);font-family:-apple-system,"SF Pro Text",system-ui,sans-serif;color:#111;overflow:hidden}
.s1 .grab{width:38px;height:5px;border-radius:3px;background:#c7c7cc;margin:8px auto 4px}.s1 .nav{display:flex;align-items:center;justify-content:space-between;padding:6px 16px 10px}.s1 .nav b{font-size:17px}.s1 .nav span{color:#0a7aff;font-size:17px}
.s1 h3{margin:14px 20px 6px;font-size:13px;font-weight:500;color:#6d6d72;text-transform:uppercase;letter-spacing:.3px}
.s1 .grp{margin:0 16px;border-radius:12px;background:#fff;overflow:hidden}.s1 .row{display:flex;align-items:center;gap:12px;padding:11px 14px;border-top:.5px solid #e2e2e6}.s1 .row:first-child{border-top:0}
.s1 .ic{width:30px;height:30px;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:17px;flex:none}.s1 .t{flex:1;min-width:0}.s1 .t b{display:block;font-size:16px;font-weight:500}.s1 .t i{display:block;font-style:normal;font-size:13px;color:#6d6d72;line-height:1.25;margin-top:1px}
.s1 .v{font-size:16px;color:#6d6d72;font-variant-numeric:tabular-nums}.s1 .ck{color:#0a7aff;font-size:19px;font-weight:700;width:18px;text-align:center}
.s1 .foot{margin:7px 20px 0;font-size:13px;color:#6d6d72;line-height:1.3}
.s1 .bar{height:8px;border-radius:4px;background:#e5e5ea;overflow:hidden;display:flex;margin-top:6px}.s1 .bar u{display:block;height:100%}
.th{position:fixed;inset:0;top:26px;z-index:9991;background:#fff;font-family:-apple-system,"SF Pro Text",system-ui,sans-serif;color:#111;display:flex;flex-direction:column}
.th .hd{padding:8px 0 8px;text-align:center;border-bottom:.5px solid #d8d8dc;background:rgba(248,248,250,.96)}.th .av{width:44px;height:44px;border-radius:50%;background:linear-gradient(#b0b4bd,#7d828d);margin:0 auto 3px;display:flex;align-items:center;justify-content:center;font-size:22px}.th .hd b{font-size:12px;font-weight:500}
.th .msgs{flex:1;padding:12px 12px 0;display:flex;flex-direction:column;gap:5px}.th .ts{align-self:center;font-size:11px;color:#8e8e93;margin:4px 0}
.th .in{align-self:flex-start;max-width:76%;background:#e9e9eb;border-radius:18px;padding:8px 12px;font-size:16px;line-height:1.25}.th .who{font-size:11px;color:#8e8e93;margin:6px 0 -2px 12px}
.th .rep{padding:10px 12px 22px;border-top:.5px solid #e2e2e6;background:#f7f7f9}.th .rep small{display:block;text-align:center;font-size:12px;color:#8e8e93;margin-bottom:8px}
.th .ch{border:1.5px solid #0a7aff;border-radius:16px;padding:9px 12px;margin-top:8px;background:#fff}.th .ch b{display:block;color:#0a7aff;font-size:16px;font-weight:600;margin-bottom:4px}
.th .ch p{margin:2px 0 0;font-size:13.5px;line-height:1.25;display:flex;gap:6px}.th .ch p span{flex:none;width:15px;height:15px;border-radius:50%;color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;margin-top:1px}.th .g span{background:#34a853}.th .r span{background:#e0443a}.th .g{color:#1c6b36}.th .r{color:#a3271f}`;
const A = `<div class="s1dim"></div><div class="s1"><div class="grab"></div><div class="nav"><span>‹ Town</span><b>Stock</b><span style="opacity:0">Done</span></div>
<h3>Food · 6 days for 9 people</h3><div class="grp">
<div class="row"><span class="ic" style="background:#e7f6ea">🥕</span><span class="t"><b>Fresh food</b><i>From your gardens. Eaten first.</i></span><span class="v">18</span></div>
<div class="row"><span class="ic" style="background:#fdeedd">🥫</span><span class="t"><b>Tins</b><i>Forever Fresh. Best before: never.</i></span><span class="v">14</span></div>
<div class="row"><span class="ic" style="background:#eaf3e2">🥒</span><span class="t"><b>Pickles</b><i>Greenwater's. Break a bite fever overnight.</i></span><span class="v">3 jars</span></div></div>
<div class="foot">Today your people ate 7 fresh and 2 tins.<div class="bar"><u style="width:78%;background:#34a853"></u><u style="width:22%;background:#f0a23b"></u></div></div>
<h3>The town's food</h3><div class="grp"><div class="row"><span class="t"><b>Fresh first</b><i>Tins only when the garden runs short</i></span><span class="v">›</span></div></div>
<h3>Other stock</h3><div class="grp"><div class="row"><span class="ic" style="background:#e3f0fb">💧</span><span class="t"><b>Water</b></span><span class="v">22</span></div><div class="row"><span class="ic" style="background:#eee">🔩</span><span class="t"><b>Scrap</b></span><span class="v">31</span></div><div class="row"><span class="ic" style="background:#fde8e8">💊</span><span class="t"><b>Medicine</b></span><span class="v">4</span></div></div></div>`;
const B = `<div class="s1dim"></div><div class="s1"><div class="grab"></div><div class="nav"><span>‹ Stock</span><b>The town's food</b><span style="opacity:0">Done</span></div>
<h3>What your people eat</h3><div class="grp">
<div class="row"><span class="ck"></span><span class="t"><b>Eat tins</b><i>Food is never short. People are always hungry and eat more.</i></span></div>
<div class="row"><span class="ck">✓</span><span class="t"><b>Fresh first</b><i>The garden first. Tins only when it runs short.</i></span></div>
<div class="row"><span class="ck"></span><span class="t"><b>No tins</b><i>Your gardens must feed everyone. If they can't, people go hungry.</i></span></div></div>
<div class="foot">You can change this at any time. Tins you don't eat stay in the store, to trade or to bury.</div>
<h3>This week</h3><div class="grp"><div class="row"><span class="t"><b>Gardens grow</b></span><span class="v">8 a day</span></div><div class="row"><span class="t"><b>Your people eat</b></span><span class="v">9 a day</span></div><div class="row"><span class="t"><b>Short by</b><i>Made up from tins while "Fresh first" is on</i></span><span class="v" style="color:#c0392b">1 a day</span></div></div>
<div class="foot">Ben: "Two more plots and it's all of us."</div></div>`;
const C = `<div class="th"><div class="hd"><div class="av">🏍</div><b>The Toll Kings ›</b></div><div class="msgs"><span class="ts">Day 5 · 09:12</span>
<div class="in">This road's ours. You use it, you pay.</div><div class="in">12 scrap. Every week.</div>
<span class="who">Lena · at the gate</span><div class="in" style="background:#dff1e3">pay them or don't. your call.</div></div>
<div class="rep"><small>Your reply</small>
<div class="ch"><b>"Fine. Take it."</b><p class="g"><span>+</span>A quiet road. Trips are safe from the Kings.</p><p class="r"><span>−</span>12 scrap now, and every week.</p></div>
<div class="ch"><b>"Not a chance."</b><p class="g"><span>+</span>You keep your scrap.</p><p class="r"><span>−</span>They come back with more bikes. Trips are robbed on the road.</p></div></div></div>`;
(async () => { const b = await Q.launch(); const p = await Q.page(b, { w: 390, h: 844, look: '' }); await Q.newGame(p);
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { try { ZH.S.introOff = true; } catch (e) {} const x = document.querySelector('#eventModal button:not(.tipMb)'); if (x) x.click(); }); await Q.clearCards(p); await p.waitForTimeout(150); }
  await p.waitForTimeout(4500); await p.addStyleTag({ content: CSS });
  for (const [k, h] of [['A', A], ['B', B], ['C', C]]) { await p.evaluate((h) => { document.querySelectorAll('.s1,.s1dim,.th').forEach((e) => e.remove()); document.body.insertAdjacentHTML('beforeend', h); }, h); await p.waitForTimeout(350); await p.screenshot({ path: path.join(out, `story1_${k}.png`) }); }
  const lab = { A: 'A · The stock: food in two kinds, and pickles', B: 'B · The setting: the town\'s food', C: 'C · A story choice: what it gives, what it costs' };
  fs.writeFileSync(path.join(out, 'story1_sheet.html'), `<meta charset="utf-8"><body style="margin:0;background:#15181d;font-family:system-ui;color:#fff"><div style="display:flex;gap:24px;padding:24px">${['A', 'B', 'C'].map((k) => `<div><div style="font-size:19px;font-weight:700;margin:0 0 10px;width:390px">${lab[k]}</div><img src="story1_${k}.png" width="390" style="border-radius:26px;display:block"></div>`).join('')}</div></body>`);
  const s = await Q.page(b, { w: 1290, h: 930, look: '' }); await s.goto(Q.BASE + '/runs/ui_samples/story1_sheet.html'); await s.waitForTimeout(500); await s.screenshot({ path: path.join(out, 'story1_sheet.png') });
  fs.unlinkSync(path.join(out, 'story1_sheet.html')); await b.close(); console.log('ok');
})();
