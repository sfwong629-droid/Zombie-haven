const Q=require('/home/user/zombie-haven/tools/qa/lib'),fs=require('fs');
const BAK=JSON.parse(fs.readFileSync('/home/user/zombie-haven/assets/testtowns/L20.json','utf8'));
(async()=>{const b=await Q.launch();for(const N of (process.argv[2]||'24,43,60,24').split(',').map(Number)){const p=await Q.page(b,{look:''});const sv=JSON.parse(JSON.stringify(BAK.save||BAK));sv.S.testTown={lvl:20,build:'x'};
 await p.addInitScript(s=>{try{if(!sessionStorage.getItem('zhPut')){localStorage.setItem('zombieHavenR1',s);localStorage.setItem('zhSlot','1');sessionStorage.setItem('zhPut','1');}}catch(e){}},JSON.stringify({...sv,sid:'import',time:Date.now()}));
 await p.goto(Q.BASE+'/index.html?3d=1&play=1');await p.waitForFunction(()=>window.ZH3D&&window.ZH&&ZH.S&&ZH.S.sv.length&&ZH3D.people().size,null,{timeout:300000});await p.waitForTimeout(3000);await p.evaluate(()=>{const k=document.getElementById('cutSkip');if(k)k.click();});await Q.clearCards(p);
 const r=await p.evaluate(async(N)=>{const S=ZH.S;S.kids=[];S.z.length=0;S.food=S.water=200;const names=new Set();while(S.sv.length<N){const o=S.sv[S.sv.length%12];const q=Object.assign({},o,{id:9000+S.sv.length,rel:{},partner:null,post:null,path:null,target:null,use:null,mode:'free',w:{x:o.w.x+Math.random()*3,y:o.w.y+Math.random()*3},pv:{...o.w}});S.sv.push(q);}S.sv.length=N;
  const R=ZH3D.renderer,pn=performance.now.bind(performance),raf=window.requestAnimationFrame.bind(window);let q=[],t=pn();window.requestAnimationFrame=cb=>{q.push(cb);return q.length};performance.now=()=>t;const rr=R.render.bind(R);R.render=()=>{};await new Promise(r=>raf(r));
  let ms=[];const run=(n,rec)=>{for(let i=0;i<n;i++){t+=1000/60;const c=q;q=[];const a=pn();for(const f of c)f(t);if(rec)ms.push(pn()-a);}};
  for(let k=0;k<12;k++){run(30);await new Promise(r=>setTimeout(r,300));}
  for(let k=0;k<20;k++){run(30,1);await new Promise(r=>setTimeout(r,20));}
  let calls=0,tri=0;R.render=(...a)=>{rr(...a);calls+=R.info.render.calls;tri+=R.info.render.triangles;};{const r0=R.info.autoReset;R.info.autoReset=false;R.info.reset();for(let i=0;i<4;i++){R.info.reset();run(1);calls=Math.max(calls,R.info.render.calls);tri=Math.max(tri,R.info.render.triangles);}R.info.autoReset=r0;}ms=ms.filter(x=>x>.3).sort((x,y)=>x-y);
  return {N:S.sv.length,shown:ZH3D.people().size,cbs:q.length,median:+ms[ms.length>>1].toFixed(2),p95:+ms[Math.floor(ms.length*.95)].toFixed(2),mean:+(ms.reduce((a,b)=>a+b)/ms.length).toFixed(2),calls,tri};},N);console.log(JSON.stringify(r));await p.close();}
await b.close();})();
