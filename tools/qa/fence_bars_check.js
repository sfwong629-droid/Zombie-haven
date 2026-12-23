// tools/qa/fence_bars_check.js — W310 (owner, 12 Dec: "Do C") on a town with an Electric Fence: a shock from the fence must not bring up a zombie's health bar.
// Loads a test town (default level 20), starts Boss night, runs to a crowded fight and draws the same instant three ways:
// old = the rules before W310, live = W310 with each fence shock counted as a hit (3D.525 to 3D.623), new = this build.
// Then it hits a zombie that has no bar, which must bring its bar up. Counts at three phone sizes; pictures at 390x844 go to OUT (default runs/ui_samples).
// Run: ZH_NOSERVER=1 [OUT=/tmp/x] node tools/qa/fence_bars_check.js [20]      Exit 0 if every rule holds.
const Q=require('./lib'),fs=require('fs'),path=require('path');const ROOT=path.resolve(__dirname,'../..');const lvl=+(process.argv[2]||20),OUT=process.env.OUT||path.join(ROOT,'runs/ui_samples');
let t=fs.readFileSync(path.join(ROOT,'js/game.js'),'utf8');const r=(a,b)=>{if(t.split(a).length!==2)throw Error('swap '+a.slice(0,60));t=t.replace(a,()=>b)};
r('window.ZH = { BUILD_TAG,',"window.ZH = { BUILD_TAG, ui, OPTS, applyLook, saveOpts, isFighter, floats, engagedQ: (z) => engaged(z), selSet: (s) => { selected = s ? { kind: 'unit', ref: s } : null; }, ");
r('Math.min(100, t - last)','Math.min(0, t - last)');
r('function zNum(z, s, dmg, pre, col, a) {',"function zNum(z, s, dmg, pre, col, a) { floats.push({ w: { ...z.w }, t: pre + '-' + dmg, col, a, oldOnly: 1 });");
r('function wallNum(b, dmg) {',"function wallNum(b, dmg) { floats.push({ w: { x: b.x + b.w / 2, y: b.y + b.h / 2 }, t: '-' + dmg, col: '#ffb27a', a: 45, oldOnly: 1 });");
r("((fighting && (s.hp < s.max || hit0)) || s.hp < s.max * .7","((fighting && (window.__old || s.hp < s.max || hit0)) || s.hp < s.max * .7");
r("lv: selU ? s.l || 1 : 0 }","lv: selU || window.__old ? s.l || 1 : 0 }");
r("!(ic === '⚔️' && !selU) && ","!(ic === '⚔️' && !selU && !window.__old) && ");
r("if (zm.cut || !(zm._lh > tick - 120 ||","if (zm.cut || !((window.__old && engaged(zm)) || (window.__live && zm._lz > tick - 120) || zm._lh > tick - 120 ||");
r('drawSites(); drawBagFx(); for (const f of floats) {',"drawSites(); drawBagFx(); for (const f of floats) { if (window.__old ? f.num : f.oldOnly) continue; if (window.__c && /-\\d+$/.test(f.t) && !/^[+]/.test(f.t)) window.__c.nums++;");
r('function hpPill(o, x, y, opt = {}) {',"function hpPill(o, x, y, opt = {}) { { const c = window.__c; if (c) { if (opt.lv !== undefined) { c.fighter++; if (opt.lv) c.lv++; } else c.zombie++; } }");
r('if (zm._zap === zm.hitT) zm._zap--;','if (zm._zap === zm.hitT) { zm._zap--; zm._lz = tick; }');
(async()=>{const b=await Q.launch(),p=await Q.page(b,{w:390,h:844,dsf:2});
 await p.addInitScript(()=>{let s=777;Math.random=()=>(s=(s*16807)%2147483647)/2147483647;});
 await p.route(/js\/game\.js/,x=>x.fulfill({body:t,contentType:'application/javascript'}));
 await p.goto(Q.BASE+'/index.html?3d=1');await p.waitForSelector('#tTT',{timeout:40000});await p.click('#tTT');await p.waitForTimeout(1200);await p.click(`[data-tt="${lvl}"]`,{noWaitAfter:true});
 await p.waitForFunction(()=>window.ZH&&ZH.S&&ZH.S.testTown&&ZH.S.sv.length,null,{timeout:150000});
 await p.waitForFunction(()=>{const e=document.getElementById('worldLoad');return !e||getComputedStyle(e).display==='none'},null,{timeout:90000}).catch(()=>{});
 await p.waitForTimeout(2500);await Q.clearCards(p);for(let i=0;i<3;i++){const g=p.locator('button:visible',{hasText:'No more tips'});if(await g.count())await g.first().click().catch(()=>{});await p.waitForTimeout(400);}
 await p.evaluate(()=>{ZH.OPTS.look='phone';ZH.saveOpts();ZH.applyLook();ZH.S.z.length=0;ZH.S.hour=10;});await p.click('#ttJump');await p.waitForTimeout(500);await p.click('[data-ttj="boss"]');await p.waitForTimeout(400);await Q.clearCards(p);
 // stop at the first moment with a crowded fight
 const at=await p.evaluate(()=>{const S=ZH.S;let best=0;for(let i=0;i<2100;i++){ZH.step(10);const e=S.z.filter(z=>z.hp>0&&ZH.engagedQ(z)),f=S.sv.filter(q=>q.hp>0&&ZH.isFighter(q)&&['attack','chase','recover'].includes(q.mode));best=Math.max(best,Math.min(e.length,f.length*3));
   if(e.length>=9&&f.length>=3){const q=f.find(q=>q.target&&q.target.hp>0)||f[0];ZH.selSet(q);
     // centre on the thickest part of the fight
     let c=e[0],n=-1;for(const a of e){const k=e.filter(o=>Math.hypot(o.w.x-a.w.x,o.w.y-a.w.y)<4).length;if(k>n){n=k;c=a}}ZH.cam.z=1;ZH.centerOn(c.w.x,c.w.y);return{i,engaged:e.length,fighters:f.length,alive:S.z.filter(z=>z.hp>0).length,hour:S.hour,near:n}}}return{none:best}});
 console.log('at',lvl,JSON.stringify(at));if(at.none!==undefined)process.exit(2);
 await Q.clearCards(p);
 const st=await p.addStyleTag({content:'#eventModal,#lootRev,#nfBox{display:none!important}'});
 const cnt=async(mode,shot)=>{const c=await p.evaluate(async m=>{window.__old=m==='old';window.__live=m==='live';const raf=()=>new Promise(requestAnimationFrame);await raf();await raf();window.__c={zombie:0,fighter:0,lv:0,nums:0};const c=window.__c;await raf();window.__c=null;return c},mode);if(shot)await p.screenshot({path:shot,timeout:120000});return c};
 const bad=[];
 const aim=()=>p.evaluate(()=>{const Z=ZH.S.z.filter(z=>z.hp>0),k=a=>Z.reduce((n,o)=>n+(Math.hypot(o.w.x-a.w.x,o.w.y-a.w.y)<5?(o._lz>0?3:o._lh>0?1:0):0),0);const c=Z.reduce((m,z)=>k(z)>k(m)?z:m);ZH.centerOn(c.w.x,c.w.y);});
 // fight on, drawn (bars left from the undrawn run fade), with the camera on the thickest fighting, up to a moment the fence is busy
 for(let k=0;k<30;k++){if(k%4===0)await aim();const only=await p.evaluate(async()=>{ZH.step(15);await new Promise(requestAnimationFrame);const Z=ZH.S.z.filter(z=>z.hp>0),now=Math.max(0,...Z.map(z=>Math.max(z._lz||0,z._lh||0)));return Z.filter(z=>z._lz>now-120&&!(z._lh>now-120)).length});if(k>=8&&(only>=6||lvl<17))break;}
 await aim();
 for(const [w,h] of [[390,844],[360,740],[430,932]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(500);const R={};
  for(const m of ['old','live','new'])R[m]=await cnt(m,w===390&&path.join(OUT,`fence_bars_${lvl}_${m}.png`));
  console.log(`L${lvl} ${w}x${h}`,JSON.stringify(R));if(R.new.zombie>R.live.zombie||R.live.zombie>R.old.zombie)bad.push(w+': bars not fewer');if(R.new.lv>1)bad.push(w+': level badges');}
 const hit=await p.evaluate(async()=>{const raf=()=>new Promise(requestAnimationFrame);window.__old=window.__live=false;const n=async()=>{await raf();window.__c={zombie:0,fighter:0,lv:0,nums:0};const c=window.__c;await raf();window.__c=null;return c.zombie};
  const q=ZH.S.z.filter(z=>z.hp>0&&!['boss','alpha'].includes(z.type)&&!(z._lh>0)&&!(z.hitT>0));const a=await n();for(const z of q)z.hitT=z._zap=9;const s=await n();for(let i=0;i<12;i++)await n();for(const z of q)z.hitT=12;const b=await n();return{before:a,shocked:s,hit:b,zombies:q.length}});
 console.log('same zombies shocked, then hit',JSON.stringify(hit));if(hit.shocked>hit.before)bad.push('a fence shock shows a bar');if(!(hit.hit>hit.before))bad.push('a real hit shows no bar');
 if(p.errs.length)bad.push('errors '+p.errs[0]);
 await b.close();console.log(bad.length?'FAIL: '+bad.join('; '):'ok');process.exit(bad.length?1:0)})().catch(e=>{console.log('ERR',e.message);process.exit(1)});
