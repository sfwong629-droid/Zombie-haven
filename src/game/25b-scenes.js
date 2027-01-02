/* ---------------- W321 step 1 (owner, 15 Dec: "Yes, go"): the scene player for the slower opening (docs/project/45-STORY-OPENING-SLOWER.md).
   A scene is a row of CUTS: shots (where the camera goes, how long it takes) with lines {who, text} under them. The player plays it by
   itself: each line stays about 2.5 s + 45 ms a character; a tap hurries the line (never needed); letterbox bars, no HUD, the game paused
   (it reuses S.cut, which already does all three); Skip is always there. Two looks for a spoken line, to be chosen from pictures:
   A = a bubble over the speaker's head with the name above the words; B = a glass box at the bottom with the speaker's 3D face, name and
   the words typing in. ?cut=test plays the test scene at the Camp (?cutlook=A|B picks the look; ZHCUT.look('A') switches it while it plays).
   The opening of today (cutStart, 3D.102 / W313) is not touched: it is ported in a later step. ---------------- */
const CUTS = {
  /* shots: cam {x, y (tiles), z (times the opening's zoom), move (s to get there)}, pre (s of quiet before the first line), post (s after the last);
     lines: who = a founder's first name (Marcus, Amy, Lena, Ben). The words of this scene are placeholders to look at, not story. */
  test: { title: 'Scene player · test', hr: 19.2, spots: [[14.35, 14.05], [13.55, 14.45], [15.15, 14.35], [14.6, 14.9]],   /* where Marcus, Amy, Lena and Ben stand: on the open ground in front of the Camp's gate */
    shots: [
      { cam: { x: 14.4, y: 14.4, z: 2.3, move: 0 }, pre: 1.2, lines: [{ who: 'Marcus', text: 'Test line one. North fence is holding, for tonight.' }, { who: 'Amy', text: 'Test line two. Everyone is counted and everyone is here.' }] },
      { cam: { x: 14.2, y: 14.3, z: 3.2, move: 2.2 }, pre: .6, post: 1.2, lines: [{ who: 'Lena', text: 'Test line three. A long one, to see how a longer line wraps and how long it stays on the screen.' }, { who: 'Ben', text: 'Test line four.' }] },
    ] },
};
const CUT_BOY = { Marcus: 0, Amy: 1, Lena: 2, Ben: 3 };   /* the camp start's order */
let cutLook = 'A';   /* owner, 15 Dec: look A (a bubble over the head, the name above the words) is the only look the scenes use; B's code stays, unused (ZHCUT.look('B') still switches it for a picture) */
/* 2 Jan (Sik Fai: "don't even play the background music at all", of the beginning): no music from picking up the phone to the first morning in the town (js/sound.js, hush) */
const openQuiet = () => !!(S.stageOpen || $('plBox') || $('hlBox') || document.querySelector('#ptBox[data-mode="found"]'));
const scSay = (C, e) => { const q = e.q || sceneWho(e.who); return window.SND && SND.speak ? SND.speak(meSub(e.text), e.who, { max: C.timer / 1000 * .9, shout: e.shout, sex: q && q.look && q.look.sex }) : 0; };   /* mumbled, not words */
const scCry = (C, n, w) => { if (!C.mute) SFX(n, w); }, scScream = (C, q) => scCry(C, q.look && q.look.sex === 'f' ? 'shriek' : 'yell', { ...q.w });
const scSeen = (w) => { try { const p = ZH3D.screenOf(w.x, w.y, .8); return p && p.x > -.15 && p.x < 1.15 && p.y > -.1 && p.y < 1.1; } catch (e) { return false; } };
function scPanic(C, secs, cries, growls) {   /* the camp while it falls: people cry out and the dead growl, each from where they are in the picture */
  for (let i = 0; i < cries; i++) scLater(C, (i + .2 + Math.random() * .6) * secs * 1000 / cries, () => { const L = C.extras.filter((q) => q.folk && q.hp > 0 && q.mode !== 'down' && scSeen(q.w)); if (L.length) scScream(C, L[Math.floor(Math.random() * L.length)]); });
  for (let i = 0; i < growls; i++) scLater(C, (i + .1 + Math.random() * .7) * secs * 1000 / growls, () => { const L = C.zs.filter((z) => z.hp > 0 && scSeen(z.w)); if (L.length) scCry(C, 'growl', { ...L[Math.floor(Math.random() * L.length)].w }); }); }
const cutRead = (t) => 2500 + 45 * t.length;   /* ms a line stays: about 2.5 s + 45 ms a character */
const sceneWho = (n) => { const x = S.cut && (S.cut.extras || []).find((q) => q.cutName === n); if (x) return x; const crew = S.sv.slice(0, 4); return crew.find((q) => (q.name || '').split(' ')[0] === n) || crew[CUT_BOY[n]] || crew[0]; };
function playCut(id, o) {
  const D = CUTS[id]; if (!D || (S.cut && !(o && o.chain)) || S.sh || gtCtl() || ctOn() || trkRide().length) return false; o = o || {};
  const crew = S.sv.slice(0, 4), ev = [];
  const C = S.cut = { ph: 'scene', scene: id, t: 0, line: 0, lineT: 0, z0: cutZoom(), cam0: o.cam0 || { x: cam.x, y: cam.y, z: cam.z }, extras: [], later: [], back: o.back || crew.map((q) => ({ w: { ...q.w }, mode: q.mode })), ev, last: 0, timer: 0, cur: null, hr: D.hr != null ? D.hr : null, then: o.then || null, after: o.after || null, props: null, walks: [], zw: [], zs: [] };
  if (o.from) { C.props = o.from.props; C.zs = o.from.zs; C.extras = o.from.extras; C.lift = o.from.lift; C.hr = o.from.hr; }   /* the next act: everything stays as it was until its first cut */
  if (D.spots) crew.forEach((q, i) => { q.w = { x: D.spots[i][0], y: D.spots[i][1] }; q.pv = { ...q.w }; q.path = null; q.dest = null; q.moving = false; q.mode = 'cutIdle'; q.bark = null; });
  else crew.forEach((q) => { q.path = null; q.dest = null; q.moving = false; q.mode = 'cutIdle'; q.bark = null; q.pv = { ...q.w }; });
  if (D.setup) D.setup(C, crew);   /* W326: after everyone has stopped what they were doing, so a pose given here stays */
  const ctr = () => ({ x: crew.reduce((a, q) => a + q.w.x, 0) / crew.length, y: crew.reduce((a, q) => a + q.w.y, 0) / crew.length });
  const rc = (c) => { if (typeof c === 'function') return c(); if (c.x !== 'crew') return c; const m = ctr(); return { ...c, x: m.x + (c.dx || 0), y: m.y + (c.dy || 0) }; };
  C.rc = rc; D.shots.forEach((sh) => ev.push(...shotEv(C, sh)));
  const c0 = rc(D.shots[0].cam); C.cx = c0.x; C.cy = c0.y; C.cz = C.z0 * c0.z; if (!o.from) centerOn(C.cx, C.cy, C.cz);
  if (window.SND && !o.chain) SND.music(true, S.day);
  document.getElementById('app').classList.add('cutMode'); cutUi(true); sceneUi(D); return true;
}
/* one shot as a row of events. W326: cam.to + cam.secs = one slow, even move for the whole shot (a dolly beside people who run, or a small push in);
   card {a, b, c} = a title card over the shot; dip = black for a moment while people are put in their new places, so nobody is seen jumping; choice(k) = Act 3's question */
function shotEv(C, sh) {
  const ev = []; if (sh.dip) ev.push({ k: 'black', on: 1, ms: sh.dip === 1 ? 260 : sh.dip });
  (sh.set || []).forEach((fn) => ev.push({ k: 'do', fn })); if (sh.cam) ev.push({ k: 'do', fn: () => { C.eye = null; C.close = 0; } }, { k: 'cam', cam: C.rc(sh.cam) }); if (sh.eye) ev.push({ k: 'do', fn: () => { if (scTalk === 'eye') { const e = typeof sh.eye === 'function' ? sh.eye() : sh.eye; C.eye = { ...e, lx: e.at.x, ly: e.at.y, lh: e.at.h, tx: e.at.x, ty: e.at.y, th: e.at.h }; } else C.close = scTalk === 'close' ? 1 : 0; } }); if (sh.hr != null) ev.push({ k: 'do', fn: (c) => { c.hr = sh.hr; c.hrV = sh.hrV || 0; } });
  if (sh.dip) ev.push({ k: 'wait', ms: 140 }, { k: 'black', on: 0, ms: 0 });
  if (sh.card) ev.push({ k: 'do', fn: () => sceneCard(sh.card) });
  (sh.do || []).forEach((fn) => ev.push({ k: 'do', fn })); ev.push({ k: 'wait', ms: (sh.pre != null ? sh.pre : .8) * 1000, still: sh.still });
  (sh.lines || []).forEach((l, i) => { if (i) ev.push({ k: 'wait', ms: 350 }); ev.push({ k: 'line', ...l }); }); ev.push({ k: 'wait', ms: (sh.post != null ? sh.post : .5) * 1000 });
  if (sh.play) ev.push({ k: 'play', fn: sh.play }); if (sh.choice) ev.push({ k: 'choice', fn: sh.choice }); return ev;
}
const sceneShots = (C, shots) => C.ev.unshift(...shots.flatMap((sh) => shotEv(C, sh)));   /* a branch: these shots come next */
const scLater = (C, ms, fn) => C.later.push({ t: ms, fn });
function sceneBlack(on) { const b = document.getElementById('scBlk'); if (b) b.classList.toggle('on', !!on); }
function sceneCard(c) { const box = document.getElementById('cutBox'); if (!box) return; const o = box.querySelector('.ocCard'); if (o) o.remove(); const e = document.createElement('div'); e.className = 'ocCard'; e.style.setProperty('--d', (c.secs || 4.2) + 's'); e.innerHTML = `<b>${esc(c.a)}</b>${c.b ? `<span>${esc(c.b)}</span>` : ''}`; box.appendChild(e); if (loadScreen.go) { e.style.animationDelay = '-.6s'; loadScreen.go(); } }
function sceneNote(who, b, t) { const box = document.getElementById('cutBox'); if (!box || box.classList.contains('play')) return; const e = document.createElement('div'); e.className = 'ocNote'; e.innerHTML = `<i>${esc(who[0])}</i><span><small>${esc(who)} · now</small><b>${esc(b)}</b><em>${esc(t)}</em></span>`; box.appendChild(e); SFX('buzz'); if (S.cut && S.cut.later) scLater(S.cut, 3600, () => { e.style.transition = 'opacity .4s'; e.style.opacity = 0; }); }
function sceneUi(D) {
  const box = document.getElementById('cutBox'); if (!box) return;
  if (!document.getElementById('scCss')) { const st = document.createElement('style'); st.id = 'scCss'; st.textContent = `
#cutBox .scB{position:absolute;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom,0px));display:flex;gap:12px;align-items:center;min-height:98px;padding:10px 16px 10px 10px;border-radius:22px;background:rgba(16,22,28,.66);-webkit-backdrop-filter:blur(14px) saturate(1.3);backdrop-filter:blur(14px) saturate(1.3);border:1px solid rgba(255,255,255,.22);box-shadow:0 8px 24px rgba(0,0,0,.3);color:#fff;font-family:Manrope,system-ui,sans-serif;transition:opacity .25s,transform .25s}
#cutBox .scB.off{opacity:0;transform:translateY(6px);pointer-events:none}#cutBox .scBub.off{opacity:0;pointer-events:none}#cutBox .scB .scFace{flex:0 0 78px;width:78px;height:78px;border-radius:18px;overflow:hidden;background:radial-gradient(circle at 50% 35%,#4a5a5e,#1d2628);border:1px solid rgba(255,255,255,.22)}#cutBox .scFace img{width:100%;height:100%;display:block;object-fit:cover}
#cutBox .scB .scNm{font:800 13px/1 Manrope,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#C6FF4D;margin-bottom:6px}#cutBox .scB .scNm i{font-style:normal;color:#C9D1D9;font-weight:700;letter-spacing:.04em;margin-left:6px}
#cutBox .scB .scTx{font:700 16px/1.35 Manrope,system-ui,sans-serif;color:#fff}#cutBox .scTx .h{visibility:hidden}#cutBox .scB .scTxt{flex:1;min-width:0}
#cutBox .scBub{position:absolute;width:max-content;max-width:min(240px,64vw);padding:8px 12px 9px;border-radius:16px;background:#fff;color:#1b2227;box-shadow:0 4px 14px rgba(0,0,0,.35);font-family:Manrope,system-ui,sans-serif;transform:translate(-50%,-100%);transition:opacity .25s;pointer-events:none}
#cutBox .scBub::after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:#fff}#cutBox .scBub b{display:block;font:800 11px/1 Manrope,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#3f7a12;margin-bottom:4px}#cutBox .scBub span{font:700 14px/1.3 Manrope,system-ui,sans-serif;display:block}
#cutBox .scBub.shout{background:#E5483A;color:#fff}#cutBox .scBub.shout::after{border-top-color:#E5483A}#cutBox .scBub.shout b{color:#ffe3de}#cutBox .scBub.nm{padding:3px 10px;border-radius:999px;background:rgba(13,10,7,.62);box-shadow:none;transform:translate(-50%,0)}#cutBox .scBub.nm::after{display:none}#cutBox .scBub.nm span{display:none}#cutBox .scBub.nm b{margin:0;color:#f3e6c8}\n#cutBox .scCh{position:absolute;left:18px;right:18px;bottom:calc(46px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:10px}#cutBox .scCh button{min-height:54px;border-radius:16px;border:2px solid #C6FF4D;background:rgba(16,22,28,.86);color:#fff;font:800 17px Manrope,system-ui,sans-serif;letter-spacing:.02em;box-shadow:0 6px 18px rgba(0,0,0,.4)}\n#cutBox .ttl.sc{opacity:.85}
#cutBox .scBub::after{left:calc(50% + var(--tx,0px))}#cutBox .scBub b i{font-style:normal;color:#7b858c;letter-spacing:.02em;text-transform:none;font-weight:700;margin-left:6px}#cutBox .scBub.shout b i{color:#ffd0c8}
#cutBox .scBlk{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .22s;pointer-events:none}#cutBox .scBlk.on{opacity:1}#cutBox .skip{z-index:3}
#cutBox .ocCard{position:absolute;left:0;right:0;top:20%;text-align:center;color:#fff;pointer-events:none;text-shadow:0 2px 14px rgba(0,0,0,.9),0 0 3px rgba(0,0,0,.8);opacity:0;animation:ocCard var(--d,4.2s) ease both}#cutBox .ocCard b{display:block;font:800 30px/1.1 Manrope,system-ui,sans-serif;letter-spacing:.05em}#cutBox .ocCard span{display:block;margin-top:8px;font:700 15px/1.3 Manrope,system-ui,sans-serif;color:#f3e6c8}@keyframes ocCard{0%{opacity:0}14%{opacity:1}80%{opacity:1}100%{opacity:0}}
#cutBox .ocNote{position:absolute;left:14px;right:14px;top:calc(18% + env(safe-area-inset-top,0px));display:flex;gap:11px;align-items:center;padding:12px 14px;border-radius:20px;background:rgba(240,240,243,.95);color:#16181b;box-shadow:0 10px 30px rgba(0,0,0,.5);animation:ocNote .35s ease-out,scShake .5s linear .35s 2;pointer-events:none;font-family:-apple-system,system-ui,sans-serif}#cutBox .ocNote i{flex:0 0 40px;height:40px;border-radius:50%;background:#d9483b;color:#fff;display:grid;place-items:center;font:700 19px system-ui;font-style:normal}#cutBox .ocNote small{display:block;font-size:12px;color:#5d646b}#cutBox .ocNote b{display:block;font-size:16px;line-height:1.25}#cutBox .ocNote em{font-style:normal;font-size:15px}@keyframes ocNote{from{transform:translateY(-40px);opacity:0}}@keyframes scShake{25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}\n#cutBox .bar{transition:height .45s}#cutBox.play .bar{height:0!important}#cutBox.play .scBub{display:none!important}#cutBox .scPl{position:absolute;inset:0;touch-action:none;font-family:Manrope,system-ui,sans-serif}
#cutBox .scHc{position:absolute;left:10px;right:10px;top:calc(10px + env(safe-area-inset-top,0px));padding:10px 14px 12px;border-radius:22px;background:#fdfdf8;color:#1b2227;box-shadow:0 8px 24px rgba(0,0,0,.35)}#cutBox .scHc .lsTop{display:flex;gap:9px;align-items:center;font:700 14px/1.25 Manrope,system-ui,sans-serif;color:#4a5359}#cutBox .scHc .lsTop>:first-child{flex:none}#cutBox .scDo{display:block;margin-top:6px;font:800 19px/1.2 Manrope,system-ui,sans-serif}
#cutBox.play .skip{top:auto;bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:5}#cutBox .scRing{position:absolute;width:64px;height:64px;margin:-32px 0 0 -32px;border:4px solid #C6FF4D;border-radius:50%;box-sizing:border-box;box-shadow:0 0 14px rgba(198,255,77,.6);animation:scPulse 1s ease-in-out infinite;pointer-events:none}#cutBox .scRing.set{border-color:#ff6b5e;box-shadow:0 0 14px rgba(255,107,94,.6);animation:none}#cutBox .scPop{position:absolute;width:0;height:0;pointer-events:none;z-index:4}#cutBox .scPop u{position:absolute;width:76px;height:76px;margin:-38px 0 0 -38px;border-radius:50%;box-sizing:border-box;border:7px solid #fff;animation:scPopU .34s ease-out both}#cutBox .scPop i{position:absolute;left:0;top:0}#cutBox .scPop s{position:absolute;left:14px;top:-3px;width:26px;height:7px;border-radius:7px;background:#ffd23e;animation:scPopS .36s ease-out both}#cutBox .scPop.big u{width:120px;height:120px;margin:-60px 0 0 -60px;border-color:#C6FF4D}#cutBox .scPop.big s{background:#C6FF4D;width:34px}#cutBox .scPop.small{zoom:.6}#cutBox .scPop.dust u{width:44px;height:44px;margin:-22px 0 0 -22px;border-color:rgba(214,196,160,.75);border-width:4px}#cutBox .scPop b{position:absolute;left:0;top:-64px;transform:translateX(-50%);font:800 24px/1 Manrope,system-ui,sans-serif;color:#C6FF4D;text-shadow:0 2px 0 #16200a,0 0 8px #000;white-space:nowrap;animation:scPopB .6s ease-out both}#cutBox .scPk.up{animation:scUp .35s ease-out}@keyframes scUp{40%{transform:scale(1.12);background:#3f6a12}}@keyframes scPopU{from{transform:scale(.25);opacity:1}to{transform:scale(1);opacity:0}}@keyframes scPopS{from{transform:translateX(-6px) scaleX(.5);opacity:1}to{transform:translateX(24px);opacity:0}}@keyframes scPopB{0%{margin-top:16px;opacity:0}25%{margin-top:0;opacity:1}100%{margin-top:-22px;opacity:0}}@keyframes scPulse{50%{transform:scale(1.14)}}
#cutBox .scPk{position:absolute;left:14px;bottom:calc(22px + env(safe-area-inset-bottom,0px));padding:12px 16px;border-radius:999px;background:rgba(16,22,28,.85);color:#fff;font:800 14px/1 Manrope,system-ui,sans-serif;white-space:nowrap}#cutBox .scPk span{display:inline-block;vertical-align:middle;width:84px;height:8px;margin-left:9px;border-radius:9px;background:rgba(255,255,255,.22);overflow:hidden}#cutBox .scPk span i{display:block;height:100%;width:0;background:#C6FF4D}
#cutBox .scFd{position:absolute;width:0;height:0;pointer-events:none;z-index:4}#cutBox .scFd span{position:absolute;left:-36px;top:-36px;width:72px;height:72px;border-radius:50%;background:rgba(16,22,28,.86);border:3px solid #C6FF4D;box-sizing:border-box;display:grid;place-items:center;animation:scFd 2.6s ease-out both}#cutBox .scFd b{position:absolute;left:20px;top:12px;padding:3px 8px;border-radius:99px;background:#C6FF4D;color:#16200a;font:800 15px/1 Manrope,system-ui,sans-serif;animation:scFd 2.6s ease-out both}@keyframes scFd{0%{transform:translateY(20px) scale(.2);opacity:0}12%{transform:none;scale:1.15;opacity:1}20%{scale:1}86%{opacity:1}100%{opacity:0}}
#cutBox .scHc .scPk{position:static;display:block;margin-top:9px;padding:0;background:none;color:#4a5359;font-size:13px}#cutBox .scHc .scPk span{background:#dfe3dc}#cutBox .scHc .scPk span i{background:#6fae1b}#cutBox .scPk.up span{animation:scUp .35s ease-out}#cutBox .scDo small{font:800 13px/1 Manrope,system-ui,sans-serif;color:#7b858c;margin-right:8px}
#cutBox .scCmd{position:absolute;left:0;right:0;width:max-content;margin:0 auto;bottom:calc(env(safe-area-inset-bottom,0px) + 112px);display:flex;align-items:center;gap:8px;min-height:52px;padding:0 20px;border:0;border-radius:26px;background:#d93a2b;color:#fff;font:700 17px Manrope,system-ui,sans-serif;white-space:nowrap;animation:scCmd 1.1s ease-in-out infinite;cursor:pointer;z-index:5}#cutBox .scCmd small{font-weight:600;font-size:14px;opacity:.85}@keyframes scCmd{0%,100%{box-shadow:0 6px 20px rgba(0,0,0,.45),0 0 0 4px #C6FF4D}50%{box-shadow:0 6px 20px rgba(0,0,0,.45),0 0 0 11px rgba(198,255,77,.35)}}#cutBox .scCmd.no{animation:scShake .3s linear 2,scCmd 1.1s ease-in-out infinite}
#cutBox .scStk{position:absolute;width:96px;height:96px;margin:-48px 0 0 -48px;border-radius:50%;border:2px solid #ffffff90;background:#0a0d1273;box-sizing:border-box;pointer-events:none}#cutBox .scStk.low{margin-bottom:0}#cutBox .scStk i{position:absolute;left:50%;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:#ffffffc0}#cutBox .scStk.ask{border-color:#C6FF4D;animation:scCmdR 1.1s ease-in-out infinite}@keyframes scCmdR{0%,100%{box-shadow:0 0 0 2px rgba(198,255,77,.9)}50%{box-shadow:0 0 0 12px rgba(198,255,77,.25)}}
#cutBox .scYou{position:absolute;transform:translate(-50%,-100%);color:#16200a;background:#C6FF4D;border-radius:99px;padding:3px 9px;font:800 12px/1 Manrope,system-ui,sans-serif;pointer-events:none}#cutBox .scYou::after{content:'';position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:#C6FF4D}
#cutBox .scTr{position:absolute;left:12px;right:12px;bottom:calc(74px + env(safe-area-inset-bottom,0px));padding:16px 14px 14px;border-radius:26px;background:rgba(16,22,28,.92);color:#fff;box-shadow:0 12px 34px rgba(0,0,0,.45);animation:ocNote .35s ease-out}#cutBox .scTr h3{margin:0 0 9px 4px;font:800 21px/1.1 Manrope,system-ui,sans-serif}#cutBox .scIt{display:flex;align-items:center;gap:12px;min-height:62px;padding:5px 14px 5px 10px;margin-bottom:8px;border-radius:18px;background:rgba(255,255,255,.09)}#cutBox .scIt span{width:46px;height:46px}#cutBox .scIt b{flex:1;font:800 17px/1.2 Manrope,system-ui,sans-serif}#cutBox .scIt small{font:700 13px/1 Manrope,system-ui,sans-serif;color:#c3ccd3}#cutBox .scGo{width:100%;min-height:54px;margin-top:3px;border:0;border-radius:18px;background:#C6FF4D;color:#16200a;font:800 clamp(15px,4.4vw,17px)/1.2 Manrope,system-ui,sans-serif;padding:8px 10px}
#cutBox .scCh .scQ{color:#fff;text-align:center;font:800 18px/1.2 Manrope,system-ui,sans-serif;text-shadow:0 2px 6px #000}#cutBox .scCh .scT{height:8px;border-radius:9px;background:rgba(255,255,255,.25);overflow:hidden}#cutBox .scCh .scT i{display:block;height:100%;background:#E5483A;transform-origin:left;animation:scT 12s linear both}@keyframes scT{to{transform:scaleX(0)}}@media (max-height:620px){#cutBox .scIt{min-height:48px;margin-bottom:6px}#cutBox .scIt span{width:38px;height:38px}#cutBox .scTr{padding:11px 12px}#cutBox .scTr h3{font-size:18px;margin-bottom:6px}}@media (min-width:520px){#cutBox .scHc,#cutBox .scTr,#cutBox .scCh{left:50%;right:auto;width:420px;margin-left:-210px}}@media (min-width:520px) and (max-height:520px){#cutBox .scHc{left:12px;width:230px;margin-left:0}#cutBox .scTr,#cutBox .scCh{left:auto;right:12px;margin-left:0;width:270px}#cutBox .scGo{font-size:15px;white-space:normal}#cutBox .scIt b{font-size:15px}#cutBox .scPk{left:14px;margin-left:0}}`; document.head.appendChild(st); }
  const t = box.querySelector('.ttl'); if (t) { t.textContent = D.title || ''; t.classList.add('sc'); } const sub = box.querySelector('#cutSub'); if (sub) sub.remove();
  if (!document.getElementById('scBub')) box.insertAdjacentHTML('beforeend', `<div class="scB off" id="scB"><div class="scFace"><img alt="" id="scImg"></div><div class="scTxt"><div class="scNm" id="scNm"></div><div class="scTx" id="scTx"></div></div></div><div class="scBlk" id="scBlk"></div><div class="scBub off" id="scBub"><b id="scBn"></b><span id="scBt"></span></div>`);
  if (!box.dataset.sc) { box.dataset.sc = 1; box.addEventListener('click', (e) => { if (e.target.closest('#cutSkip') || e.target.closest('.scCh')) return; const C = S.cut; if (C && !C.scene) { if (C.cur) C.lineT = Math.min(C.lineT, 20); return; } if (!C || !C.scene || C.cur && C.cur.still) return; if (C.cur && C.cur.k === 'line') { if (C.typed < C.cur.text.length) { C.typed = C.cur.text.length; C.timer = Math.min(C.timer, 900); } else C.timer = 0; } else if (!C.cur || C.cur.k !== 'choice') C.timer = Math.min(C.timer, 0); }); }   /* a tap hurries the line; nobody has to tap. A shot marked still plays out: it comes straight after the tapping fight, and one tap too many threw it away */
  sceneLook();
}
function sceneLook() { const b = document.getElementById('scB'), u = document.getElementById('scBub'); if (!b || !u) return; b.style.display = cutLook === 'B' ? '' : 'none'; u.style.display = cutLook === 'A' ? '' : 'none'; sceneShow(); }
const sceneFace = (q) => { const z = window.ZH3D; if (!z || !z.snap) return ''; try { return z.snap(q, { key: 'scface', half: .2, W: 192, H: 192, yaw: -.25, elev: .08 }) || ''; } catch (e) { return ''; } };
function sceneShow() {   /* paint the current line in the look that is on */
  const C = S.cut, L = C && C.cur && C.cur.k === 'line' ? C.cur : null, b = document.getElementById('scB'), u = document.getElementById('scBub'); if (!b || !u) return;
  b.classList.toggle('off', !L); u.classList.toggle('off', !L); if (!L) return;
  const q = L.q || sceneWho(L.who), nm = L.q || q.cutName ? L.who : (q.name || L.who).split(' ')[0], n = Math.max(0, Math.min(L.text.length, Math.floor(C.typed || 0)));
  if (cutLook === 'B') { if (b.dataset.q !== String(q.id)) { b.dataset.q = q.id; document.getElementById('scImg').src = sceneFace(q); document.getElementById('scNm').innerHTML = `${esc(nm)}<i>${esc(q.job || '')}</i>`; }
    const html = `<span class="v">${esc(L.text.slice(0, n))}</span><span class="h">${esc(L.text.slice(n))}</span>`; const tx = document.getElementById('scTx'); if (tx.dataset.h !== html) { tx.dataset.h = html; tx.innerHTML = html; } }
  else { document.getElementById('scBn').innerHTML = esc(nm) + (L.job ? `<i>${esc(L.job)}</i>` : ''); document.getElementById('scBt').textContent = meSub(L.text); u.classList.toggle('shout', !!L.shout); u.classList.toggle('nm', !L.text);
    let p = null; const nmOnly = !L.text; try { p = ZH3D.screenOf(q.w.x, q.w.y, nmOnly ? -.12 : q.mode === 'campfire' ? 1.12 : 1.3); } catch (e) { /* not drawn yet */ } if (p) { const R = worldEl.getBoundingClientRect(), px = R.left + p.x * R.width, py = R.top + p.y * R.height, w = u.offsetWidth || 200, x = Math.max(R.left + w / 2 + 8, Math.min(R.right - w / 2 - 8, px));   /* 24 Dec: on a PC the town is a column in the middle, not the whole window */ const hh = u.offsetHeight || 60, y = nmOnly ? Math.max(.11 * innerHeight + 8, Math.min(.85 * innerHeight - hh - 6, py + 2)) : Math.max(.11 * innerHeight + hh + 8, Math.min(.85 * innerHeight - 6, py - sceneClear(q, R, py, x, w, hh))); u.style.setProperty('--tx', Math.round(Math.max(20 - w / 2, Math.min(w / 2 - 20, px - x))) + 'px'); u.style.left = Math.round(x) + 'px'; u.style.top = Math.round(y) + 'px'; }   /* inside the picture, between the letterbox bars */ }
}
function sceneClear(q, R, y0, x, w, hh) {   /* W326: the bubble goes above any other head it would cover (45 px at most), its tail pointing at the speaker */
  let up = 0; for (const o of scCast(S.cut)) { if (o === q || !o.w) continue; let h = null; try { h = ZH3D.screenOf(o.w.x, o.w.y, o.mode === 'campfire' ? 1.0 : 1.3); } catch (e) { return 0; } if (!h) continue; const hx = R.left + h.x * R.width, hy = R.top + h.y * R.height; if (Math.abs(hx - x) < w / 2 + 6 && hy < y0 && hy > y0 - hh - 30) up = Math.max(up, y0 - hy); } return Math.min(45, up); }
/* 25 Dec (owner: "All four of them were just staying there"): who does what while they talk. A line's a: is what its speaker does (ACTS in js/render3d.js; talk when it has none),
   at: who or where they look; everyone else in the picture turns to the speaker, or does what the line's others: says. Between lines the ones at a fire warm their hands. */
const scActor = (q, act, at) => { if (q.act !== act) q.actN = (q.actN || 0) + 1; q.act = act; q.actAt = at || null; };
const scCast = (C) => S.sv.slice(0, 4).concat((C.extras || []).filter((q) => !q.folk));   /* the camp's other people (scFolk) mind their own business while the four talk */
const scStill = (q) => q.mode === 'cutIdle' || q.mode === 'campfire';
function scAct(C, L) {
  const who = L && (L.q || sceneWho(L.who)), ot = (L && L.others) || {}, spot = (v) => (typeof v === 'string' ? sceneWho(v).w : v);
  scCast(C).forEach((q, i) => { const n = q.cutName || q.name.split(' ')[0], run = q.moving || !scStill(q);
    if (q === who) { const you = C.eye && (!L.at || L.at === 'you'), to = you ? { x: C.eye.x, y: C.eye.y } : spot(L.at === 'you' ? null : L.at) || (S.sv.slice(0, 4).find((o) => o !== q && !o.moving && dist(o.w, q.w) < 5) || {}).w; scActor(q, run ? (L.shout && q.mode !== 'gather' ? 'shout' : 'look') : L.a || (L.shout ? 'shout' : 'talk'), run && q.mode === 'gather' ? null : to); return; }
    if (q.mode === 'gather') return scActor(q, null); if (ot[n]) return scActor(q, ot[n], who && who.w);
    if (who && dist(who.w, q.w) < 7) return scActor(q, run ? 'look' : 'listen', who.w);
    scActor(q, q.mode === 'campfire' && i % 2 ? 'warm' : null); });
}
/* 27 Dec (Sik Fai: "Maybe we will zoom in or more of a pov view for the beginning cut scene so it looks like the character to talking to the player?"): the talk at the fires and
   before the choice. A shot with eye: { x, y, h, fov, at } is seen through the player's eyes, from the fifth place in the ring: whoever speaks is looked at, and looks back.
   scTalk 'close' = the same talk as close-ups from the usual side; 'far' = as before. ZHCUT.talk('eye' | 'close' | 'far') switches, for pictures. */
let scTalk = 'eye';
function scEye(C, dt) {   /* the head turns to the speaker, easily; dt 0 = at once */
  const E = C.eye; if (!E) return; const L = C.cur && C.cur.k === 'line' ? C.cur : null; if (L) { const q = L.q || sceneWho(L.who), w = .9; E.tx = E.at.x + (q.w.x - E.at.x) * w; E.ty = E.at.y + (q.w.y - E.at.y) * w; E.th = q.mode === 'campfire' ? E.at.h : E.at.h + (E.stand || 0); }
  const k = dt ? 1 - Math.exp(-dt / 420) : 1; E.lx += (E.tx - E.lx) * k; E.ly += (E.ty - E.ly) * k; E.lh += (E.th - E.lh) * k; }
function scClose(C, L) {   /* a close-up of the one who speaks */
  const q = L.q || sceneWho(L.who), up = q.mode === 'campfire' ? .2 : .3; C.camTo = null; C.cx = q.w.x - up; C.cy = q.w.y - up; C.cz = C.z0 * 6; centerOn(C.cx, C.cy, C.cz); }
function scRest(C) { scCast(C).forEach((q, i) => { if (q.act !== 'scared' && q.act !== 'sad') scActor(q, q.mode === 'campfire' && i % 2 === 0 ? 'warm' : q.act === 'warm' ? 'warm' : null); }); }
const scCalm = (C) => { for (const q of S.sv.slice(0, 4).concat(C.extras || [])) { delete q.act; delete q.actAt; delete q.actN; } };   /* nothing of it goes into the town or its save */
function sceneTick() {
  const C = S.cut, now = performance.now(), dt = Math.min(120, C.last ? now - C.last : 16); C.last = now; C.t += dt;
  if (C.camTo) { C.camK = Math.min(1, C.camK + dt / 1000 / C.camTo.move); const k = C.camTo.lin ? C.camK : C.camK * C.camK * (3 - 2 * C.camK), f = C.camFrom, o = C.camTo; C.cx = f.x + (o.x - f.x) * k; C.cy = f.y + (o.y - f.y) * k; C.cz = f.z + (o.z - f.z) * k; if (C.camK >= 1) C.camTo = null; centerOn(C.cx, C.cy, C.cz); }
  if (C.hrV) { C.hr = Math.min(C.hrMax || 24, C.hr + C.hrV * dt / 1000); S.hour = Math.floor(C.hr); }
  if (C.eye) scEye(C, dt);
  for (const l of C.later.slice()) if ((l.t -= dt) <= 0) { C.later.splice(C.later.indexOf(l), 1); try { l.fn(C); } catch (er) { console.warn('scene later', er); } }
  for (const w of C.walks) if (!w.done) {   /* W321: who is walking where. W326: they start and stop over a step, not at full speed at once; via = the points on the way */
    w.k = Math.min(1, (w.k || (w.go ? 1 : .15)) + dt / 420); const to = w.pts[0], last = w.pts.length === 1, left = Math.hypot(to.x - w.q.w.x, to.y - w.q.w.y), r = stepToward(w.q, to, w.spd * w.k * (last && !w.go ? Math.min(1, .35 + left / .5) : 1) * dt / 16.67); w.q.pv = { ...w.q.w };
    if (r) { w.pts.shift(); if (!w.pts.length) { w.done = true; w.q.moving = false; if (w.then) w.then(); } } }
  for (const w of C.zw) if (!w.done) { w.z.pv = { ...w.z.w }; w.z.moving = true; if (stepToward(w.z, w.to, w.spd * dt / 16.67)) { w.done = true; w.z.moving = false; if (w.then) w.then(); } }   /* W326: the scene's dead shamble in a straight line and never reach anyone */
  if (C.ph === 'out') { if ((C.timer -= dt) <= 0) sceneEnd(false); return; }
  if (C.play) { if (C.play(dt)) return; C.play = null; C.cur = null; C.timer = 0; }   /* the player's turn (25c-escape.js) */
  if (C.cur && C.cur.k === 'line') C.typed = Math.min(C.cur.text.length, (C.typed || 0) + dt * .034);   /* about 34 characters a second */
  if (C.cur && (C.timer -= dt) > 0) { if (C.cur.k === 'line') sceneShow(); return; }
  if (C.pickFn) { C.pickFn('keep'); return; }
  if (C.cur && C.cur.k === 'line' && window.SND && SND.shush) SND.shush();   /* the next thing has begun: the last speaker is done */
  C.cur = C.ev.shift(); if (!C.cur) { C.ph = 'out'; C.timer = C.then ? 200 : 700; const bx = document.getElementById('cutBox'); if (bx && !C.then) bx.classList.add('out'); sceneShow(); return; }
  const e = C.cur;
  if (e.k === 'cam') { const m = e.cam.move || 0; C.timer = 0; if (m <= 0) { C.camTo = null; C.cx = e.cam.x; C.cy = e.cam.y; C.cz = C.z0 * e.cam.z; centerOn(C.cx, C.cy, C.cz); if (e.cam.to) { C.camFrom = { x: C.cx, y: C.cy, z: C.cz }; C.camTo = { x: e.cam.to.x ?? C.cx, y: e.cam.to.y ?? C.cy, z: C.z0 * (e.cam.to.z || e.cam.z), move: e.cam.secs || 8, lin: 1 }; C.camK = 0; } } else { C.camFrom = { x: C.cx, y: C.cy, z: C.cz }; C.camTo = { x: e.cam.x, y: e.cam.y, z: C.z0 * e.cam.z, move: m }; C.camK = 0; } }
  else if (e.k === 'wait') { C.timer = e.ms; if (C.talked && e.ms > 600) { scRest(C); C.talked = 0; } } else if (e.k === 'black') { C.timer = e.ms; sceneBlack(e.on); }
  else if (e.k === 'play') { C.timer = 0; C.play = e.fn(C); }
  else if (e.k === 'choice') { C.timer = 12000; scQuiet = performance.now() + 1500; C.pickFn = cutChoice((k) => { if (S.cut !== C) return; C.pick = k; C.pickFn = null; C.cur = null; C.timer = 0; e.fn(C, k); }); }   /* no answer in 12 s: Keep running (below) */
  else if (e.k === 'line') { if (C.close) scClose(C, e); if (e.text) { scAct(C, e); C.talked = 1; } C.typed = 0; C.timer = e.hold || cutRead(e.text) * (C.quick || 1); if (e.text && !scSay(C, e)) SFX('click'); }
  else if (e.k === 'do') { C.timer = 0; try { e.fn(C); } catch (er) { console.warn('scene do', er); } }
  sceneShow();
}
/* 25 Dec (Sik Fai: "thats ok", on "make Skip jump only the scene you're watching"): two of three new players pressed Skip in the first minutes and never saw the fight,
   the choice or the truck. In the opening, Skip now ends only the piece on screen: a played piece or the question ends (the question as Keep running, the truck gives its gear);
   talk jumps on to the next played piece or question, or to the next act when none is left. Everything the skipped shots set up still happens, at once. */
const skipAll = () => typeof navigator !== 'undefined' && !!navigator.webdriver && !window.ZH_SKIP1;   /* the checks and bots keep the old jump straight to Hello; window.ZH_SKIP1 = 1 gives them the player's Skip */
function sceneSkip(C) {
  if (C.ph === 'out') return; if (C.pickFn) { if (performance.now() >= (C.skipQ || 0)) C.pickFn('keep'); return; }   /* skipQ: a second quick tap on Skip does not answer a question nobody has read */
  if (C.play) { if (C.playEnd) C.playEnd(); scPlayOff(); C.play = C.playEnd = null; C.cur = null; C.timer = 0; return; }
  const flush = () => { for (const w of C.walks) if (!w.done) { const p = w.pts[w.pts.length - 1]; w.q.w = { x: p.x, y: p.y }; w.q.pv = { ...w.q.w }; w.done = true; w.q.moving = false; if (w.then) w.then(); } for (const l of C.later.splice(0)) { try { l.fn(C); } catch (er) { console.warn('scene later', er); } } };
  C.mute = 1; if (window.SND && SND.shush) SND.shush(); flush(); let e;
  while ((e = C.ev[0]) && e.k !== 'play' && e.k !== 'choice') { C.ev.shift();
    if (e.k === 'do') { try { e.fn(C); } catch (er) { console.warn('scene do', er); } flush(); }
    else if (e.k === 'cam') { C.camTo = null; C.cx = e.cam.x; C.cy = e.cam.y; C.cz = C.z0 * e.cam.z; centerOn(C.cx, C.cy, C.cz); } }
  C.mute = 0; if (e && e.k === 'choice') C.skipQ = performance.now() + 1500;
  sceneBlack(false); { const o = document.querySelector('#cutBox .ocCard'); if (o) o.remove(); document.querySelectorAll('#cutBox .ocNote').forEach((n) => n.remove()); } C.cur = null; C.timer = 0; C.typed = 0; sceneShow();
  if (!C.ev.length) sceneEnd(false);
}
function sceneEnd(skip) {
  const C = S.cut; if (!C || !C.scene) return; const crew = S.sv.slice(0, 4); if (window.SND && SND.shush) SND.shush();
  if (skip && S.stageOpen) return skipAll() ? openingToHello() : sceneSkip(C);   /* Skip in Acts 2 to 4. 25 Dec: only what is on screen now (sceneSkip) */
  for (const w of C.zs || []) { const k = S.z.indexOf(w); if (k >= 0) { S.z.splice(k, 1); w.escaped = true; } }
  if (C.then && !skip) { const f = C.then; S.cut = null; f(C); return; }   /* the next act, without the bars going away */
  scCalm(C); crew.forEach((q, i) => { const b = C.back[i]; if (b) { q.w = b.w; q.pv = { ...b.w }; } q.mode = 'free'; q.moving = false; q.path = null; q.dest = null; q.cutTag = null; });
  S.cut = null; cutUi(false); cam.x = C.cam0.x; cam.y = C.cam0.y; cam.z = C.cam0.z; clampCam(); updateZoomLabel(); if (window.SND) SND.music(false, S.day);
  missionNext(); ui(); if (C.after) C.after(skip);
}

/* ---------------- W321 the new opening (docs/project/45-STORY-OPENING-SLOWER.md; the words are section 8, approved 15 Dec) ----------------
   Act 1 is the phone (prologue, 27-test-pages-title-backups.js). The game then starts as a STAGE (S.stageOpen: it is never saved; zhNewOpts.opening):
   Act 2 the highway camp, Act 3 the run, Act 4 the farm at sunrise, then Hello (naming); Start reloads into the real game (opts.opened, opts.bitten)
   where the camp is raised and Day 1 begins. The camp and the fire pit are drawn from the game's own pieces (js/render3d.js, syncOpening). Skip ends only the piece on screen (sceneSkip, 25 Dec).
   W326 (owner, 22 Dec: "it's just very hard to follow", "the camera, it's kind of a little bit all over the place", "three of them is not even facing the fire",
   "it seems to glitch around the zombies"): told again as one line of time, in fixed shots. The rules:
   - one idea a shot; the camera stands still, pushes in slowly, or runs beside the people at exactly their pace; it never chases or swings from one to the next;
   - people always run the same way across the screen (up the road, to the left), the dead always come from the right;
   - nobody is moved while they can be seen: a new place is a cut, black for a moment (dip);
   - feet match the ground: walks at SC_WALK and runs at SC_RUN, the speeds the clips were made for. */
const SC_C = { x: 31, y: 4.6 };   /* the camp's fire, on the north-east highway */
const SC_WALK = .0068, SC_RUN = .0165, SC_LIMP = .0036, SC_DEAD = .0042;   /* tiles a tick (60 a second); a tile is 2.4 of the clips' units: walk .91 a second, run 2.2, limp .35, the dead's shamble .55 */
const SC_FOUR = ['Marcus', 'Amy', 'Lena', 'Ben'], SC_BM = 'Bandaged man';
const scPose = (who, mode, o) => { const q = sceneWho(who); q.mode = mode; q.moving = false; Object.assign(q, o || {}); return q; };
const scStop = (C, q) => { C.walks = C.walks.filter((w) => w.q !== q); q.moving = false; };
function scPut(C, who, x, y, face, mode) {   /* place someone (only while the picture is black): standing there, already facing that way */
  const q = typeof who === 'string' ? sceneWho(who) : who; scStop(C, q); q.w = { x, y }; q.pv = { x, y }; q.mode = mode || 'cutIdle'; q.path = null; q.dest = null; q.bark = null; q.faceW = face || null; q.cutFace = face || null; q.cutSnap = 1; q.act = null; q.actAt = null; if (q.para) q.para = 0; return q; }
const scLook = (who, at) => { const q = sceneWho(who); q.faceW = typeof at === 'string' ? sceneWho(at).w : at; return q; };
function scGo(C, who, pts, spd, o) {   /* walk or run through these points; o.go = already moving at full speed when the shot opens; o.then = what they do there */
  const q = typeof who === 'string' ? sceneWho(who) : who; o = o || {}; q.mode = o.mode || (spd >= .015 ? 'cutRun' : 'cutIdle'); q.moving = true; if (o.go) q.cutFace = { x: pts[0][0], y: pts[0][1] };
  C.walks = C.walks.filter((w) => w.q !== q); C.walks.push({ q, pts: pts.map(([x, y]) => ({ x, y })), spd, go: o.go, then: o.then }); return q; }
const scSeat = (c, i) => { const a = [160, 203, 247, 290][i] * Math.PI / 180; return { x: c.x + Math.cos(a) * 1.05, y: c.y + Math.sin(a) * 1.05 }; };   /* four seats in a half ring on the far side of a fire: everyone faces it, and the camera sees every face. Left to right: Marcus, Lena, Amy, Ben */
const scSeatEye = (c) => ({ x: c.x + 1.12, y: c.y + 1.12, h: 1.0, fov: 42, near: 2.2, stand: .3, at: { x: c.x - .75, y: c.y - .75, h: .82 } });   /* the fifth place: opposite the four, the fire between */
const SC_SEAT = { Marcus: 0, Lena: 1, Amy: 2, Ben: 3 };
const scSit = (C, who, c) => { const p = scSeat(c, SC_SEAT[who]); return scPut(C, who, p.x, p.y, { x: c.x, y: c.y }, 'campfire'); };
const scRing = (c) => SC_FOUR.forEach((n) => scSit(S.cut, n, c));
function scBandaged(C) {   /* the man Amy looks after at the camp, and who calls after them on the road: Denny Marsh, who comes back later (45-STORY-OPENING-SLOWER.md, section 9). A person of the scene, never in the town's list; he wears his own cook's apron, so he is known again */
  const q = mk('Denny Marsh', 'Civilian', 1, 29, 7, 9); q.denny = 1; q.cutName = SC_BM; q.mode = 'cutIdle'; q.moving = false; q.max = 100; q.hp = 20; C.extras.push(q); return q; }
function scWalkers(C, list) { return list.map(([x, y]) => { spawn(x, y, 'walker'); const z = S.z[S.z.length - 1]; z.w = { x, y }; z.pv = { x, y }; z.mode = 'zchase'; z.moving = false; z.stateTicks = 0; z.siege = false; z.cut = true; z.target = null; C.zs.push(z); return z; }); }
const scNoDead = (C, keep = []) => { for (const z of C.zs) { if (keep.includes(z)) continue; const k = S.z.indexOf(z); if (k >= 0) { S.z.splice(k, 1); z.escaped = true; /* gone with the picture, not dropping dead in the next one */ } } C.zs = C.zs.filter((z) => keep.includes(z)); C.zw = C.zw.filter((w) => keep.includes(w.z)); };
const scDead = (C, list, dx, spd, keep) => { scNoDead(C, keep); scWalkers(C, list).forEach((z, k) => C.zw.push({ z, to: { x: z.w.x + dx, y: z.w.y }, spd: (spd || SC_DEAD) * (1 + (k % 3) * .09) })); };

/* 27 Dec (Sik Fai: "At the beginning cut scene the camp should be shown more people and the 4 of them get away while the other are running too and some being attacked"):
   the camp's other people. They live in the scene only (C.extras, folk: their number), never in the town's list. Before the bell they sit, talk and walk about; then everybody
   runs, and some do not get away. Six heads for the twelve of them, fetched while the phone's story plays (plWarm), so nobody pops in late. */
const SC_F2 = { x: 31.9, y: 7.3 };   /* the camp's second fire, on the grass */
const SC_HEADS = ['nm1', 'nm4', 'nm6', 'nw1', 'nw3', 'nw6'];
const f2 = (deg, r = 1.05) => [SC_F2.x + Math.cos(deg * Math.PI / 180) * r, SC_F2.y + Math.sin(deg * Math.PI / 180) * r];
const SC_FOLK = [   /* name, head, clothes, where, what they do, what they look at, and (go) which way they run when the bell rings */
  { n: 'Walt', h: 'nm4', job: 'Mechanic', at: f2(185), sit: 1, go: [[29.6, 8.9], [27, 9.3]] }, { n: 'Joan', h: 'nw3', job: 'Guard', at: f2(240), sit: 1, go: [[30.4, 5.9], [30.2, 4], [26, 2.7]] },
  { n: 'Pete', h: 'nm1', job: 'Engineer', at: f2(295), sit: 1, act: 'talk', go: [[30.9, 5.7], [30.1, 3.9], [26, 2.4]] }, { n: 'Carla', h: 'nw6', job: 'Medic', at: f2(20), sit: 1, go: [[33.4, 5.5], [30.8, 3.4], [27, 2.1]] },
  { n: 'Ray', h: 'nm6', job: 'Mechanic', at: [33.1, 5.3], act: 'talk', look: [33.75, 5.65], go: [[31.2, 3.1], [26, 2.9]] }, { n: 'Dee', h: 'nw1', job: 'Scavenger', at: [33.75, 5.65], act: 'listen', look: [33.1, 5.3], go: [[31.7, 3.3], [27, 3]] },
  { n: 'Gus', h: 'nm1', job: 'Guard', at: [28.7, 3.1], work: 1, look: [28.1, 3.7], go: [[23, 2.7]] }, { n: 'Nell', h: 'nw3', job: 'Medic', at: [30.4, 8.7], act: 'talk', look: [29.7, 8.9], go: [[27.5, 9.4]] },
  { n: 'Hank', h: 'nm4', job: 'Scavenger', at: [29.7, 8.9], act: 'listen', look: [30.4, 8.7], go: [[26.9, 9.2]] }, { n: 'Trish', h: 'nw6', job: 'Engineer', at: [30.9, 2.3], walk: [[27.2, 2.2]], go: [[23, 2.4]] },
  { n: 'Lou', h: 'nm6', job: 'Scavenger', at: [28.6, 6.6], act: 'warm', look: [29.2, 6.9], go: [[29.6, 7.9], [27.6, 8.9]] }, { n: 'Mina', h: 'nw1', job: 'Medic', at: [33.6, 7.0], walk: [[31.2, 5.95]], go: [[30.4, 4.6], [27, 2.6]] }];
const scF = (C, n) => C.extras.find((q) => q.folk === n);
const scFolkOff = (C) => { C.walks = C.walks.filter((w) => !w.q.folk); C.extras = C.extras.filter((q) => !q.folk); };
function scFolk(C) {   /* everyone in their place, the camp still at peace */
  SC_FOLK.forEach((F) => { const q = mk(F.n, F.job, 1, 29, 7, 9); q.look = { sex: F.h[1] === 'w' ? 'f' : 'm', skin: 1, hair: 2 }; q.headK = F.h; q.folk = F.n; q.max = q.hp = 100; C.extras.push(q);
    scPut(C, q, F.at[0], F.at[1], F.sit ? SC_F2 : F.look ? { x: F.look[0], y: F.look[1] } : null, F.sit ? 'campfire' : F.work ? 'gather' : 'cutIdle'); if (F.work) q.gatherK = 'bin'; if (F.act) scActor(q, F.act, F.look ? { x: F.look[0], y: F.look[1] } : SC_F2); else if (F.sit) scActor(q, 'warm');
    if (F.walk) scGo(C, q, F.walk, SC_WALK, { go: 1 }); }); }
function scFolkRun(C) {   /* the bell: up, a look round, and away */
  SC_FOLK.forEach((F, i) => { const q = scF(C, F.n); if (!q) return; scStop(C, q); scLater(C, 200 + (i * 7 % 5) * 170, () => { if (q.ran) return; q.mode = 'cutIdle'; q.faceW = { x: 40, y: 4 }; scActor(q, 'scared'); }); scLater(C, 1050 + (i * 5 % 7) * 210, () => { if (q.ran) return; q.act = null; scGo(C, q, F.go, SC_RUN); }); }); }
function scRunner(C, n, pts, k, o) { const q = scF(C, n); if (!q) return null; q.ran = 1; scPut(C, q, pts[0][0], pts[0][1]); scGo(C, q, pts.slice(1), SC_RUN * (k || 1), { go: 1, ...o }); return q; }   /* running already as the picture opens */
function scCaught(C, q, zs, ms) {   /* the dead have hold of someone: a struggle, then down, and the dead bend over them */
  if (!q) return; scStop(C, q); q.mode = 'cutIdle'; q.act = null; q.para = 1e6; q.faceW = zs[0].w; const mine = q.held = (q.held || 0) + 1; q.by = zs; scCry(C, 'growl', { ...zs[0].w }); scLater(C, 180, () => { if (q.held === mine) scScream(C, q); });
  for (const z of zs) { C.zw = C.zw.filter((w) => w.z !== z); z.moving = false; z.mode = 'zattack'; z.target = q; }
  scLater(C, ms, () => { if (q.held !== mine || !q.para) return; q.para = 0; q.mode = 'down'; for (const z of zs) { z.act = 'maul'; z.actN = (z.actN || 0) + 1; } }); }
const scStay = (C, names) => { SC_FOLK.forEach((F) => { if (!names.includes(F.n)) scPut(C, scF(C, F.n), 20, 20); }); return names.flatMap((n) => scF(C, n).by || []); };   /* the next picture shows the same ground: these lie where they fell, the dead still over them; everyone else is put away */
function scHunt(C, n, from, zs, ms, k) {   /* n runs (or stands) from[0] to the last point, where the dead close in on them as they get there; zs: where each of those starts */
  const end = from[from.length - 1], Z = scWalkers(C, zs), q = scF(C, n); if (!q) return; let len = 0; for (let i = 1; i < from.length; i++) len += Math.hypot(from[i][0] - from[i - 1][0], from[i][1] - from[i - 1][1]);
  const secs = Math.max(.6, len / (SC_RUN * (k || 1) * 60)); Z.forEach((z) => { const d = Math.hypot(end[0] - z.w.x, end[1] - z.w.y), t = Math.max(0, d - .55) / Math.max(d, .01); C.zw.push({ z, to: { x: z.w.x + (end[0] - z.w.x) * t, y: z.w.y + (end[1] - z.w.y) * t }, spd: Math.max(.002, d * t / secs / 60) }); });
  if (from.length > 1) scRunner(C, n, from, k, { then: () => scCaught(C, q, Z, ms) }); else { q.ran = 1; scPut(C, q, end[0], end[1], { ...Z[0].w }); scActor(q, 'scared'); scLater(C, secs * 1000, () => scCaught(C, q, Z, ms)); } }

/* ---- Act 2: the camp. One place, one fire. Who the four are, what a year has been like, and the man with the bandage. */
const SC_DN = { x: 29.55, y: 7.0 };
CUTS.camp = { title: '', hr: 4.72,
  setup(C) { C.props = { camp: { x: SC_C.x, y: SC_C.y, f2: SC_F2 } }; C.fire = 1; C.quick = .8; C.lift = .45; ['Marcus', 'Lena', 'Ben'].forEach((n) => scSit(C, n, SC_C)); const d = scBandaged(C); scPut(C, d, SC_DN.x, SC_DN.y, { x: SC_DN.x + .6, y: SC_DN.y - .5 }, 'campfire'); scPut(C, 'Amy', SC_DN.x + .42, SC_DN.y - .36, SC_DN, 'gather').gatherK = 'bin'; scFolk(C); },
  shots: [
    { cam: { x: 30.2, y: 5.2, z: 1.35, to: { z: 1.55 }, secs: 7 }, card: { a: 'ONE YEAR LATER', b: 'The highway camp, before sunrise', secs: 3.8 }, pre: 3.6, post: 0 },
    { cam: { x: 29.5, y: 6.35, z: 3 }, pre: .8, post: .9, lines: [{ who: SC_BM, text: "It's only a scratch, honest. Thank you.", a: 'worry', at: 'Amy' }] },
    { cam: { x: 29.5, y: 6.35, z: 3 }, pre: .9, post: 0, do: [(C) => { scPose('Amy', 'cutIdle'); scLook('Amy', SC_DN); scActor(sceneWho('Amy'), 'worry', SC_DN); }] },   /* she looks at it a second too long */
    { dip: 1, cam: { x: 30.55, y: 4.15, z: 2.55, to: { z: 2.68 }, secs: 34 }, eye: scSeatEye(SC_C), pre: 1.5, post: .3,
      set: [(C) => { scPut(C, 'Amy', 29.9, 5.9, SC_C); const p = scSeat(SC_C, SC_SEAT.Amy); scGo(C, 'Amy', [[29.35, 4.4], [29.7, 3.2], [p.x, p.y]], SC_WALK * 1.25, { go: 1, then: () => scPose('Amy', 'campfire', { faceW: { ...SC_C } }) }); }],
      lines: [{ who: 'Lena', job: 'Scavenger', text: "we're missing a can of food. i counted them twice.", a: 'count', others: { Ben: 'warm' } }, { who: 'Marcus', job: 'Guard', text: 'Then we make it last. Everyone eats a bit less today.', a: 'talk', at: 'you', others: { Ben: 'sad' } }, { who: 'Ben', job: 'Farmer', text: "When this is over, I'm going to grow so much food we'll never have to count it again.", a: 'dream' }, { who: 'Lena', text: 'Amy, do you ever miss your old job?', at: 'Amy', others: { Marcus: 'warm' } }, { who: 'Amy', job: 'Medic', text: 'No. Not even for a day. Now eat, before it gets cold.', a: 'no', at: 'Lena' }] },
    { pre: 1, post: .1, do: [(C) => { SFX('alarm'); scFolkRun(C); scLater(C, 700, () => scCry(C, 'gasp')); scPanic(C, 3.6, 3, 1); [['Marcus', 350], ['Lena', 700], ['Amy', 900], ['Ben', 1250]].forEach(([n, ms]) => scLater(C, ms, () => { scPose(n, 'cutIdle'); scLook(n, { x: 40, y: 4 }); scActor(sceneWho(n), 'scared'); })); }], lines: [{ who: 'Marcus', text: "That's the alarm bell! Grab your packs, we're leaving!", shout: true, hold: 2800, others: { Lena: 'scared', Amy: 'scared', Ben: 'scared' } }] },
    { dip: 1, cam: { x: 38.2, y: 3.4, z: 1.7 }, set: [(C) => { C.lift = .85; C.fire = 0; scDead(C, [[38.9, 3.5], [39.4, 4.3], [39.9, 3.7], [40.4, 4.5], [40.8, 3.4], [41.3, 4.1]], -9, SC_DEAD * 1.15); scHunt(C, 'Lou', [[38.0, 5.1], [37.3, 4.6]], [[38.2, 3.9], [38.4, 4.9]], 1500); scRunner(C, 'Ray', [[38.6, 2.9], [34, 2.5]]); scRunner(C, 'Mina', [[39.0, 3.3], [38, 3.0], [34, 2.9]], .95); }], pre: 1.2, post: 2.6, do: [(C) => { scCry(C, 'groan'); scPanic(C, 3.6, 1, 3); scLater(C, 900, () => sceneNote('Lena', 'THEY GOT THROUGH THE FENCE', meSub('run{, me}! now!'))); }], lines: [] },
    { dip: 1, cam: { x: 35.2, y: 4.25, z: 2.1 }, set: [(C) => { C.lift = .95; scNoDead(C); scPut(C, 'Marcus', 34.3, 4.5, { x: 40, y: 4.5 }); scPut(C, 'Lena', 34.5, 3.4, { x: 40, y: 3.4 }); scPut(C, 'Amy', 33.8, 3.1, { x: 33.4, y: 3.6 }, 'gather').gatherK = 'bin'; scPut(C, 'Ben', 33.1, 2.9, { x: 33.4, y: 3.6 }, 'gather').gatherK = 'bin'; SC_FOLK.forEach((F) => scPut(C, scF(C, F.n), 20, 20));   /* out of the picture; some run past behind Marcus and Lena */
      C.passers = () => [['Walt', 0], ['Joan', 700], ['Pete', 2600], ['Carla', 5200], ['Nell', 5900], ['Hank', 9000]].forEach(([n, ms]) => scLater(C, ms, () => { scRunner(C, n, [[38.1, 2.25], [33, 2.15], [29, 2.7]], .95 + ms % 7 * .01, { then: () => scPut(C, scF(C, n), 20, 20) }); }));   /* called as the played piece starts, so Skip before it does not use them up */ }], pre: .3, post: 0, lines: [], play: scHold },
  ] };

/* ---- Act 3: the run, up the empty highway. x falls as they go; the camera goes with them. */
const SC_LANE = { Marcus: [-1.05, 4.15], Lena: [-.3, 3.6], Ben: [.35, 4.55], Amy: [1.15, 3.95] };   /* where each runs, from the middle of the four */
const scRunAll = (C, x, far) => SC_FOUR.forEach((n) => { const [dx, y] = SC_LANE[n]; scPut(C, n, x + dx, y); scGo(C, n, [[x + dx - far, y]], SC_RUN, { go: 1 }); });
const scPace = (x, y, z, secs) => ({ x, y, z, to: { x: x - SC_RUN * 60 * secs }, secs });   /* a dolly at the runners' own speed */
const SC_STOP = { Marcus: [11.3, 3.7], Ben: [11.95, 4.5], Amy: [11.95, 3.3], Lena: [12.65, 4.1] };   /* the four, stopped and turned round */
const SC_CH = 11.7;   /* where the four stop */
const SC_TWO = { x: 13.95, y: 3.7, z: 1.36 };   /* the picture of the choice: the four on the left, the man in the middle, the dead behind him on the right */
const SC_TK = { Marcus: [19.75, 9.35], Lena: [19.1, 8.55], Amy: [19.85, 7.85], Ben: [19.0, 9.5] };
/* 2 Jan (Sik Fai: "show the animation of searching for them ... maybe it's like an Amazon truck where they can get different stuff"): a delivery truck, its parcels all over the road. They come to it, Marcus and Lena go
   through the boxes, each holds up what they find, then the gear is given (scSearch) and Ben names the farm */
const SC_DIG = { Lena: [[21.02, 11.3], { x: 21.31, y: 11.0 }], Marcus: [[22.55, 11.0], { x: 22.3, y: 10.45 }], Amy: [[22.0, 12.1], { x: 18, y: 13.5 }], Ben: [[23.3, 11.2], { x: 26, y: 12 }] };
function scFound(who, id, n) {   /* what somebody found, held up over their head for a moment */
  const box = document.getElementById('cutBox'), q = sceneWho(who); if (!box || !S.cut || S.cut.mute) return; const e = document.createElement('div'); e.className = 'scFd'; e.innerHTML = `<span>${window.ZHItemIcons && ZHItemIcons.has(id) ? ZHItemIcons.svg(id, 54) : ''}</span><b>×${n}</b>`; box.appendChild(e); SFX('get_scrap');
  const t0 = performance.now(), C = S.cut, put = () => { if (!e.isConnected || S.cut !== C || performance.now() - t0 > 2600) { e.remove(); return; } try { const p = ZH3D.screenOf(q.w.x, q.w.y, .35), r = cv.getBoundingClientRect(); e.style.left = r.left + p.x * r.width + 52 + 'px'; e.style.top = r.top + p.y * r.height + 'px'; } catch (er) { /* not drawn yet */ } requestAnimationFrame(put); }; put(); }
const scTruck = [
  { dip: 1, hr: 5.6, hrV: .006, cam: { x: 19.9, y: 8.7, z: 1.9 }, pre: 2.9, post: .6,
    set: [(C) => { scNoDead(C); C.props = { truck: { ...Wd.FARM.truck } }; C.lift = .35; SC_FOUR.forEach((n, i) => { const [x, y] = SC_TK[n]; scPut(C, n, 19.5 + (i % 2) * .7, 5.6 - i * .45); scGo(C, n, [[x, y]], n === 'Marcus' ? .0145 : .0125, { go: 1, mode: 'cutRun', then: () => { scPose(n, 'cutIdle'); scLook(n, Wd.FARM.truck); if (n === 'Amy') scActor(sceneWho(n), 'scared'); } }); }); }],
    lines: [{ who: 'Marcus', text: "That's a delivery truck. I used to drive one just like it. There could be anything in the back.", a: 'point', at: Wd.FARM.truck, others: { Amy: 'scared' } }] },
  { dip: 1, cam: { x: 21.95, y: 10.9, z: 2.7, to: { z: 2.9 }, secs: 12 }, pre: 3.1, post: 0,
    set: [(C) => { for (const n of SC_FOUR) { const [[x, y], at] = SC_DIG[n]; scPut(C, n, x, y, at, n === 'Lena' || n === 'Marcus' ? 'gather' : 'cutIdle').gatherK = 'bin'; } scActor(sceneWho('Amy'), 'look', { x: 18, y: 13.5 }); }],
    do: [(C) => { [150, 900, 1600, 2300].forEach((ms, i) => scLater(C, ms, () => scCry(C, 'rummage', { ...sceneWho(i % 2 ? 'Marcus' : 'Lena').w }))); }], lines: [] },
  { pre: .5, post: .2, do: [() => { const q = scPose('Lena', 'cutIdle'); scLook('Lena', { x: 24, y: 14 }); scActor(q, 'count'); scFound('Lena', 'bat', 2); }], lines: [{ who: 'Lena', text: 'ooh, two baseball bats. these are mine now', a: 'count', at: { x: 24, y: 14 } }] },
  { pre: .3, post: .4, do: [(C) => { scCry(C, 'rummage', { ...sceneWho('Marcus').w }); scLater(C, 250, () => { const q = scPose('Marcus', 'cutIdle'); scLook('Marcus', { x: 24, y: 14 }); scActor(q, 'talk'); scFound('Marcus', 'jacket', 2); }); }], lines: [{ who: 'Marcus', text: 'And two work jackets. Thick ones. Put one on, Lena.', a: 'talk', at: 'Lena' }], play: (C) => scSearch(C) },
  { pre: .5, post: 1.4, lines: [{ who: 'Ben', text: 'My uncle has a farm near here. We could be safe there.', a: 'point', at: { x: 14, y: 12 } }] }];
const scOnward = (lines) => ({ dip: 1, hr: 5.45, hrV: .006, cam: scPace(9, 3.9, 2, 8), set: [(C) => { scNoDead(C); C.lift = .55; C.extras.length = 0; scRunAll(C, 9, 12); }], pre: 1.2, post: 1, lines });
const SC_KEEP = [
  { cam: SC_TWO, pre: 3.6, post: .3, do: [(C) => { SC_FOUR.forEach((n, i) => scLater(C, 150 + i * 190, () => scGo(C, n, [[SC_STOP[n][0] - 7, SC_STOP[n][1]]], SC_RUN))); scStop(C, sceneWho(SC_BM)); }], lines: [] },   /* they go; he stops. The dead are still behind him when it cuts */
  scOnward([{ who: 'Amy', text: 'We had to leave him. I feel awful about it.' }]), ...scTruck];
const SC_HELP = [
  { cam: SC_TWO, pre: .3, post: .5, do: [(C) => { const b = sceneWho(SC_BM); scStop(C, b); scGo(C, 'Amy', [[b.w.x - .62, b.w.y - .1]], SC_RUN * .8, { then: () => { scPose('Amy', 'cutIdle'); scLook('Amy', b.w); } }); C.zw.forEach((w) => { w.spd *= .45; }); }], lines: [{ who: 'Marcus', text: 'Okay, but be quick! Ten seconds, then we have to go!', a: 'shout', at: { x: 17, y: 4.1 } }] },
  { dip: 1, cam: { x: 13.1, y: 3.7, z: 2.6, to: { z: 2.85 }, secs: 18 }, pre: .5, post: .4,
    set: [(C) => { const b = sceneWho(SC_BM); scPut(C, b, 13.6, 4.0, { x: 13, y: 4.2 }); scPut(C, 'Amy', 12.95, 4.2, b.w, 'gather').gatherK = 'bin'; scPut(C, 'Marcus', 12.0, 4.6, { x: 18, y: 4 }); scPut(C, 'Lena', 10.9, 3.5, b.w); scPut(C, 'Ben', 10.6, 4.5, b.w); scDead(C, [[17.5, 3.5], [17.8, 4.5], [18.5, 3.9], [18.9, 4.6]], -3.1, SC_LIMP * .72); }]   /* they come into the picture as Marcus says Time */,
    lines: [{ who: 'Amy', text: "You're the man I bandaged at the camp. Hold still for me." }, { who: SC_BM, text: "I'm still me, I swear. I've seen people turn, and it doesn't look like this.", a: 'plead', at: 'Amy' }, { who: 'Amy', text: "I can't cure a bite. All I can do is wrap it. Keep it clean, alright?" }, { who: SC_BM, text: "You're the only ones who stopped for me. Now go. I'd only slow you down.", a: 'sad' }] },
  { pre: .3, post: 1.3, do: [(C) => { scPose('Amy', 'cutIdle'); const b = sceneWho(SC_BM); scGo(C, b, [[13.2, 5.6], [12.6, 8]], SC_LIMP * 1.5); }], lines: [{ who: 'Marcus', text: "Time's up! They're almost here, move!", a: 'shout', at: { x: 18, y: 4 } }] },
  scOnward([]), ...scTruck];
CUTS.run = { title: '', hr: 4.8,
  setup(C) { C.props = { camp: { x: SC_C.x, y: SC_C.y, f2: SC_F2 } }; C.lift = .4; C.later.length = 0; },
  shots: [
    /* the camp is lost: the four run right through it, past the fire, while the others scatter and some are pulled down */
    { dip: 1, hr: 4.95, cam: { x: 33.1, y: 5.5, z: 1.45, to: { x: 27.6, y: 3.7 }, secs: 8.4 }, pre: 7.6, post: 0, still: 1, set: [(C) => { C.lift = .95; scNoDead(C); scPut(C, SC_BM, 20, 20); SC_FOLK.forEach((F) => scPut(C, scF(C, F.n), 20, 20));
      [['Marcus', 33.2, 5.45], ['Lena', 33.9, 5.7], ['Ben', 34.5, 5.35], ['Amy', 35.1, 5.65]].forEach(([n, x, y]) => { scPut(C, n, x, y); const j = y - 5.5; scGo(C, n, [[30.9 + j, 5.55 + j * .5], [30.1 + j, 4.3], [29.2, 3.1 + j], [22, 2.7 + j]], SC_RUN, { go: 1 }); });
      scDead(C, [[36.2, 5.1], [36.6, 5.8], [37.2, 5.3], [37.7, 5.9], [35.7, 6.7], [36.4, 7.6]], -9, SC_DEAD * 1.6);
      scHunt(C, 'Walt', [[33.4, 7.9], [32.3, 6.5]], [[31.3, 6.3], [32.9, 6.0]], 1700); scHunt(C, 'Carla', [[31.0, 8.9], [30.7, 7.4]], [[29.7, 7.9]], 2300, .8); scHunt(C, 'Pete', [[33.6, 2.3], [30.9, 2.2]], [[29.9, 1.4], [30.0, 2.1]], 2200, .8); scHunt(C, 'Nell', [[28.1, 4.7], [27.3, 5.1], [26.4, 4.9]], [[25.6, 4.4], [25.9, 5.7]], 1800, .62);
      scRunner(C, 'Joan', [[31.9, 3.9], [29.2, 2.4], [22, 2.2]]); scRunner(C, 'Ray', [[30.2, 6.1], [27.6, 9.0], [25, 9.4]]); scRunner(C, 'Dee', [[34.6, 6.4], [31.2, 6.0], [30.3, 6.2], [28.6, 8.6]], .95); scRunner(C, 'Gus', [[30.0, 3.1], [26, 2.5], [22, 3.4]], .97); scRunner(C, 'Trish', [[29.3, 2.2], [27.5, .4], [25, -1.5]]); scRunner(C, 'Mina', [[36.2, 5.4], [31, 5.6], [30.1, 4.2], [29, 2.9], [24, 2.5]], .94); }], do: [(C) => scPanic(C, 7.6, 5, 5)], lines: [] },
    /* the way out, up the road: the four get through, the ones behind them do not all */
    { dip: 1, hr: 5.05, cam: { x: 23.6, y: 3.7, z: 1.75 }, pre: 6.2, post: 0, still: 1, set: [(C) => { scNoDead(C, scStay(C, ['Nell'])); SC_FOUR.forEach((n) => { const [dx, y] = SC_LANE[n]; scPut(C, n, 25.6 + dx, y); scGo(C, n, [[17 + dx, y]], SC_RUN, { go: 1 }); });
      scDead(C, [[29.2, 3.4], [29.6, 4.4], [30.2, 3.8], [30.7, 4.7], [31, 3.1]], -9, SC_DEAD * 1.9, scF(C, 'Nell').by);
      scHunt(C, 'Joan', [[27.3, 2.7], [24.3, 2.9]], [[23.4, 1.7], [24.9, 1.6]], 1900, .95); scHunt(C, 'Hank', [[28.0, 6.3], [25.4, 6.4], [23.7, 6.0]], [[23.0, 7.2], [24.4, 7.4]], 1500, .98);
      scRunner(C, 'Gus', [[23.4, 5.2], [21.5, 6.2], [18, 9]]); scRunner(C, 'Trish', [[25.0, 2.6], [22.4, 1.9], [19, -1]], .97); scRunner(C, 'Mina', [[28.9, 2.7], [26, 3.0], [18, 3.9]], .96); scRunner(C, 'Ray', [[29.9, 2.5], [26, 2.9], [18, 4.3]], .98); }], do: [(C) => scPanic(C, 6, 3, 4)], lines: [] },
    { dip: 1, hr: 5.2, hrV: .003, cam: scPace(21.6, 3.9, 1.9, 12.5) /* further up the road, past the car: not the same stretch run twice */, set: [(C) => { C.lift = .95; scRunAll(C, 21.4, 16); const b = scPut(C, SC_BM, 23.5, 4.3); scGo(C, b, [[12, 4.3]], SC_RUN * .86, { go: 1 }); b.hp = 100; const over = scStay(C, ['Nell', 'Joan', 'Hank']); scRunner(C, 'Mina', [[23.0, 3.0], [19, 2.6], [15.5, -.5]]); scRunner(C, 'Ray', [[21.6, 5.3], [18.5, 5.7], [14, 9]]);   /* the last two leave the road, each their own way */ scDead(C, [[27.2, 3.7], [28, 4.5], [28.6, 3.9], [29.5, 4.4], [30, 3.6]], -20, 0, over); }], pre: .8, post: .3,
      lines: [{ who: 'Marcus', text: 'The north fence is down. I know these roads, so stay close to me.' }, { who: 'Lena', text: "i grabbed two packs of food. that's all i could carry" }] },
    { dip: 1, cam: { x: 17.1, y: 3.7, z: 2.15 }, set: [(C) => { scFolkOff(C); const b = sceneWho(SC_BM); b.hp = 20; scPut(C, b, 17.3, 4.1); scGo(C, b, [[SC_CH + 2.9, 4.1]], SC_LIMP, { go: 1 }); SC_FOUR.forEach((n) => { const [dx, y] = SC_LANE[n]; scPut(C, n, 14.4 + dx, y); scGo(C, n, [[SC_CH + dx, y]], SC_RUN, { go: 1 }); }); scDead(C, [[19.1, 3.5], [19.4, 4.5], [20.1, 3.9], [20.6, 4.6], [21, 3.3]], -3.5, SC_LIMP * .85); }], pre: 1.2, post: .4,
      lines: [{ who: SC_BM, text: "I'm not one of them! Please, wait for me!", shout: 1, a: 'plead', hold: 4200 }] },
    { dip: 1, cam: { x: 11.75, y: 3.6, z: 2.4 }, eye: { x: 13.75, y: 3.85, h: 1.12, fov: 44, near: 2, at: { x: 11.95, y: 3.9, h: 1 } }, set: [(C) => SC_FOUR.forEach((n) => scPut(C, n, ...SC_STOP[n], { x: 17, y: 4.1 }))], pre: .7, post: .3,
      lines: [{ who: 'Amy', text: "He's been bitten. I'm sorry, but we can't stop for him.", a: 'no', others: { Ben: 'scared', Lena: 'worry' } }, { who: 'Marcus', text: "It's your call{, me}. Do we stop for him or keep running?", a: 'point', at: scTalk === 'eye' ? 'you' : { x: 17, y: 4.1 }, others: { Amy: 'sad', Ben: 'scared' } }] },
    { cam: SC_TWO, pre: .2, post: 0, lines: [], choice(C, k) { S.bittenMan = k === 'help' ? 'helped' : 'left'; sceneShots(C, k === 'help' ? SC_HELP : SC_KEEP); } },
  ] };

/* ---- Act 4: the farm at sunrise. Three still pictures: the place, the boots, the fire. */
const SC_YARD = { Ben: [12.75, 11.0], Marcus: [14.5, 11.6], Lena: [13.55, 12.1], Amy: [14.9, 12.6] };
CUTS.farm = { title: '', hr: 5.72,
  setup(C) { C.hrMax = 6; },
  shots: [
    { dip: 500, hr: 5.8, hrV: .008, cam: { x: 14.2, y: 11.9, z: 1.15, to: { z: 1.28 }, secs: 7 }, card: { a: "BEN'S UNCLE'S FARM", b: 'Sunrise', secs: 5 }, pre: 6.2, post: 0, set: [(C) => { C.props = {}; C.lift = .1; SC_FOUR.forEach((n, i) => { const [x, y] = SC_YARD[n]; scPut(C, n, x + 2.6, y + .35); scGo(C, n, [[x, y]], SC_WALK * (n === 'Ben' ? 1.05 : .95 - i * .02), { go: 1, then: () => scLook(n, { x: 12.6, y: 10 }) }); }); }] },
    { dip: 1, cam: { x: 13.35, y: 11.15, z: 2.55 }, pre: 1.6, post: 1.4, set: [(C) => { SC_FOUR.forEach((n) => scPut(C, n, SC_YARD[n][0], SC_YARD[n][1], n === 'Ben' ? Wd.FARM.barn.boots : sceneWho('Ben').w)); }], lines: [{ who: 'Ben', text: "Those are my uncle's boots. I really thought he'd be here.", a: 'sad', at: Wd.FARM.barn.boots, others: { Amy: 'worry', Marcus: 'sad' } }] },
    { dip: 600, hr: 5.9, hrV: .004, cam: () => { const c = cutPit(); return { x: c.x - .4, y: c.y - .4, z: 2.5, to: { z: 2.7 }, secs: 26 }; }, eye: () => scSeatEye(cutPit()), pre: 1.6, post: .6, set: [(C) => { const c = cutPit(); C.props = { pit: { ...c, lit: 1 } }; scRing(c); }],
      lines: [{ who: 'Ben', text: "This is my uncle's fire pit. We used to sit out here every summer.", a: 'dream', others: { Lena: 'warm' } }, { who: 'Lena', text: "everyone else from the camp is gone. it's just us now.", a: 'sad', others: { Marcus: 'sad', Ben: 'warm' } }, { who: 'Amy', text: "There are five of us. That's enough to start again.", a: 'count' }] },
    { hr: 5.98, hrV: .01, pre: .8, post: 2.2, do: [() => { SFX('dawn'); if (window.SND) SND.music(false, S.day); }], lines: [{ a: 'point', who: 'Marcus', text: 'You got us out of there{, me}. So you tell us what we do next.' }] },
  ] };
CUTS.charger = { title: '', hr: null, shots: [{ cam: { x: 'crew', y: 0, z: 2.5, move: 0 }, pre: .9, post: 1.0, lines: [{ who: 'Ben', text: "My uncle kept an old wind-up charger. Give me your phone and I'll get it going.", a: 'plead' }] }] };
CUTS.dawn = { title: 'Day 2 · 06:00', hr: null,
  setup(C, crew) { const h = world.buildings.find((b) => b.type === 'hq') || { x: 14, y: 17, w: 3, h: 3 }, px = h.x + h.w + 1.3, py = h.y + h.h * .5; C.props = { pit: { x: px, y: py, lit: 1 } };
scRing({ x: px, y: py });  C.pit = { x: px, y: py }; },
  shots: [{ cam: { x: 'crew', y: 0, z: 2.5, move: 0 }, pre: .6, post: 1.0, 
    lines: [{ who: 'Marcus', text: 'We made it through the night. Good work, everyone.', a: 'dream' }, { who: 'Lena', text: "i normally hate mornings. i'll take this one though" }, { who: 'Amy', text: 'Is anyone hurt? Let me take a look at everyone before you eat.' }, { who: 'Ben', text: "The kettle's on. Tea in five minutes!", a: 'point' }] }] };
/* the stage: Act 2 begins, and each act hands over to the next */
function openingStart() {
  S.stageOpen = 1; S.hour = 23; const crew = S.sv.slice(0, 4);
  const hi = world.buildings.findIndex((b) => b.type === 'hq'); if (hi >= 0) { S.stageHq = world.buildings.splice(hi, 1)[0]; Wd.bump(world); }
  playCut('camp', { then: (C) => playCut('run', { chain: 1, back: C.back, cam0: C.cam0, from: C, then: (D) => playCut('farm', { chain: 1, back: D.back, cam0: D.cam0, from: D, then: () => (rwStage ? rwStageEnd() : openingToHello()) }) }) });
}
function openingToHello() { if (rwStage) return rwStageEnd();   /* Skip, or Act 4's last line: clean the stage, show Hello over the paused view; Start reloads into the real game */
  scCalm({});
  for (const z of S.z.slice()) if (z.cut) { const k = S.z.indexOf(z); if (k >= 0) S.z.splice(k, 1); }
  S.hour = 6;
  S.cut = { ph: 'hello', t: 0, z0: cutZoom(), props: null }; cutUi(false); document.getElementById('app').classList.add('cutMode'); if (window.SND) SND.music(false, 1);
  helloSetup(SLOT - 1);
}
/* 24 Dec: Start used to load the whole page again (a second loading screen, right after the story). The stage is a fresh new game that has not run yet, so it
   becomes the town where it stands. False (then Start loads the page as before): another slot, a legacy start, or the slot was taken in the meantime. */
function stageToTown(slot, name, o) {
  if (!S.stageOpen || slot !== SLOT - 1 || o.legacy || (S.map || 'farm') !== 'farm') return false; if (slotInfo(slot)) return false; clearSlot(slot);   /* a damaged town counts too: playSlot finds the new one another place */
  delete S.stageOpen; if (S.stageHq) { world.buildings.push(S.stageHq); delete S.stageHq; } S.nodeVer = (S.nodeVer || 0) + 1; Wd.bump(world);
  S.townName = (name || 'The Haven').slice(0, 22); S.apps = o.apps.slice(); appsDock(); S.sc2 = {}; S.z.length = 0; S.hour = 6; S.cut = null;
  S.sv.slice(0, 4).forEach((q, i) => { q.w = { ...CUT_SPOT[i] }; q.pv = { ...q.w }; q.bark = null; q.cutTag = null; q.cutFace = null; q.faceW = null; });
  cutStart('build'); ui(); return true;
}
/* the choice of Act 3: two buttons in the game's style; the scene (sceneTick) picks Keep running after 12 s of no answer */
function cutChoice(cb) {
  const box = document.getElementById('cutBox'); if (!box) { cb('keep'); return; } let done = false; const el = document.createElement('div'); el.className = 'scCh'; el.id = 'scCh';
  el.innerHTML = '<div class="scQ">Do we stop for him?</div><div class="scT"><i></i></div><button data-k="keep">Keep running</button><button data-k="help">Help him</button>'; box.appendChild(el);
  const t0 = performance.now(); let ready = t0 + 900; el.querySelectorAll('button').forEach((b) => { b.style.animation = 'scChIn .25s .65s backwards'; });   /* the question first, then the answers: whoever was tapping the talk along must not answer it. More tapping holds it a little longer, 2.5 s at most */
  const pick = (k) => { if (done) return; done = true; el.remove(); cb(k); }; el.querySelectorAll('button').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const now = performance.now(); if (now < ready) { ready = Math.min(t0 + 2500, Math.max(ready, now + 600)); return; } pick(b.dataset.k); }; }); return pick;
}
/* Day 1's scenes: only in a safe moment (nobody of the dead near the four, no card open); once each; only in a town that started through Hello (S.sc2) */
function scSafe() { if (S.cut || S.sh || S.trip && S.trip.enc || cardOpen() || modalOpen || sel || moving || CMD || gtCtl() || ctOn() || trkRide().length) return false;   /* W328: nor while you are placing a building or leading the fighters */ if (typeof radioOn !== 'undefined' && radioOn) return false; const crew = S.sv.slice(0, 4); if (crew.some((q) => ['away', 'down', 'hospital'].includes(q.mode))) return false;   /* W328: the scene stands the four up and sends them back to town, so it waits until they are all there and on their feet */
  return !S.z.some((z) => !z.ab && z.hp > 0 && !z.zoo && crew.some((q) => dist(q.w, z.w) < 12)); }
function scDay1Tick() {
  const D = S.sc2; if (!D || S.cut) return;
  if (!D.dusk && (S.day > 1 || S.hour >= 19)) { D.dusk = 1; if (S.day === 1 && phoneOn()) hvDusk(); }   /* W332: texts, not a scene. radioHour sends them at 19:00; this is for a town saved between then and the old scene */
}
function scAfterHello() { const D = S.sc2; if (D && !D.charger) { D.charger = 1; setTimeout(() => { if (!S.cut) playCut('charger', { after: () => { hvOpen(true); if (fdOn()) tutTick(); } }); }, 600);   /* 16 Dec: then the chat opens with Ben handing the phone back (W322) */ } }
function scDawn(again) {   /* the first 06:00: the four by the fire, one line each, then "You made it" (morningCard) */
  const D = S.sc2; if (!D || D.dawn || S.day < 2 || S.day > 3 || !scSafe()) return false; D.dawn = 1; return playCut('dawn', { after: again }) ;
}
window.ZHCUT = { len: (id) => { const D = CUTS[id]; let ms = 0; D.shots.forEach((sh) => { ms += (sh.pre != null ? sh.pre : .8) * 1000; (sh.lines || []).forEach((l, i) => { if (i) ms += 350; ms += l.hold || cutRead(l.text); }); ms += (sh.post != null ? sh.post : .5) * 1000; }); return ms / 1000; }, play: (id) => playCut(id || 'test'), look: (v) => { if (v === 'A' || v === 'B') { cutLook = v; sceneLook(); } return cutLook; }, talk: (v) => (v ? (scTalk = v) : scTalk), state: () => S.cut && S.cut.scene ? { scene: S.cut.scene, ph: S.cut.ph, ev: S.cut.ev.length, cur: S.cut.cur, typed: S.cut.typed } : null, hurry: () => { const C = S.cut; if (C && C.scene) C.timer = 0; }, CUTS };
