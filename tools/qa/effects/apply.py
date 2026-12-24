import re
P='/home/user/zombie-haven/';f=P+'js/render3d.js';s=open(f).read()
def rep(a,b,n=1):
    global s
    assert s.count(a)>=1,(a[:80]);s=s.replace(a,b,n)
if 'const FXON' in s:
    i=s.index('// ---------------------------------------------------------------- effects (24 Dec, effects review)');j=s.index("window.ZFX = {",i);j=s.index('\n',j)+1
    s=s[:i]+open('/tmp/fx/fx3d.js').read()+s[j:]
    open(f,'w').write(s);raise SystemExit
i=s.index('// ---------------------------------------------------------------- portraits (V3D.12)')
s=s[:i]+open('/tmp/fx/fx3d.js').read()+s[i:]
rep("syncShots(adt); fireT += dt;","syncShots(adt); syncFx(adt); fireT += dt;")
rep("else { showHulls(true); renderer.render(scene, cam); } showOff();","else { showHulls(true); renderer.render(scene, cam); drawFx(null); } showOff();")
rep("  renderer.render(inkScene, inkCam);\n}","  renderer.render(inkScene, inkCam); drawFx(inkRT.depthTexture);\n}")
rep("    else { const f = new THREE.Sprite(flashMat);","    else if (FXON.gun) fxGun(a, b, dir);\n    else { const f = new THREE.Sprite(flashMat);")
rep("const b = X.shift(), x = b.x * T, z = b.y * T;   /* 3D.104","const b = X.shift(), x = b.x * T, z = b.y * T; if (FXON.boom && !b.burn || FXON.burn && b.burn) { fxBoom(x, z, b.r * T * .55, b.burn); continue; }   /* 3D.104")
rep("    for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(dustMat.clone()); const a = i / 10 * 6.283;","    if (FXON.build) { const q = G.world.buildings.find((o) => b.x >= o.x && b.x <= o.x + o.w && b.y >= o.y && b.y <= o.y + o.h); fxDone(x, z, (q ? q.w : 1) * T, (q ? q.h : 1) * T); continue; }\n    for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(dustMat.clone()); const a = i / 10 * 6.283;")
rep("if (on && e.next <= 0) { e.next = .35 + Math.random() * .4; const sp","if (on && e.next <= 0 && FXON.build) { e.next = .5 + Math.random() * .3; fxWork(at); } else if (on && e.next <= 0) { e.next = .35 + Math.random() * .4; const sp")
rep("transparent: true, opacity: { water: .5, fire: .45, gas: .35, cold: .22, heat: .3, ice: .35, shred: .55 }[k] || .35, depthWrite: false }));","transparent: true, opacity: { water: .5, fire: .45, gas: .35, cold: .22, heat: .3, ice: .35, shred: .55 }[k] * (FXON.zone && ['fire', 'gas', 'cold'].includes(k) ? .4 : 1) || .35, depthWrite: false }));")
# trench board, loot beam
rep("if (live) P.put(box(1.3, .02, .3), '#ff8a3a',","if (live) P.put(box(1.3, .02, .3), FXON.burn ? '#a8401a' : '#ff8a3a',")
open(f,'w').write(s)
f=P+'src/game/02-draw.js';s=open(f).read()
rep("function hitSpark(o, p) {\n  if (!(o.hitT > 0)) return;","const zfx = (k) => !!(window.ZFX && ZFX.on[k]);   /* effects review mock-ups (js/render3d.js, FXON): the 3D effect takes over from the flat one here */\nfunction hitSpark(o, p) {\n  if (!(o.hitT > 0)) return; if (zfx('hit')) { o.hitT--; return; }")
rep("function fxDraw(g, f, q, p, tw, H, k = FX_STRENGTH) {","function fxDraw(g, f, q, p, tw, H, k = FX_STRENGTH) { if (f.k === 'burst' && zfx('rot')) { if (!f._fx) { f._fx = 1; ZFX.rot(f.w.x, f.w.y); } return; }")
rep("    const g = spits[i], k = (tick - g.t0) / g.dur,","    const g = spits[i]; if (zfx('spit')) { if (!g._fx) { g._fx = 1; ZFX.spit(g); } if (tick - g.t0 > g.dur + 40) spits.splice(i, 1); continue; }\n    const k = (tick - g.t0) / g.dur,")
rep("if (zm.type === 'burnt') { ctx.save();","if (zm.type === 'burnt' && !zfx('burn')) { ctx.save();")
rep("ctx.save(); ctx.globalAlpha = .55 * fade; ctx.strokeStyle = '#ffe58a';","ctx.save(); const soft = zfx('level'); if (soft && !b._fx) { b._fx = 1; ZFX.level(b.s); } if (!soft) { ctx.globalAlpha = .55 * fade; ctx.strokeStyle = '#ffe58a';")
rep("hudStar(fp.x + Math.cos(sp.a) * 22 * u * sp.r, fp.y - tt * 64 * u - 8 * u, 4 * u * (1 - tt / 2.2), tt * 3); ctx.fill(); }\n","hudStar(fp.x + Math.cos(sp.a) * 22 * u * sp.r, fp.y - tt * 64 * u - 8 * u, 4 * u * (1 - tt / 2.2), tt * 3); ctx.fill(); } }\n")
open(f,'w').write(s)
f=P+'src/game/23-build-traps.js';s=open(f).read()
rep("  floats.push({ w: { ...at }, t: burn ? '🔥' : '💥', col: '#ffd070', a: 60, big: true });","  if (!zfx(burn ? 'burn' : 'boom')) floats.push({ w: { ...at }, t: burn ? '🔥' : '💥', col: '#ffd070', a: 60, big: true });")
open(f,'w').write(s)
