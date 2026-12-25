// tools/perf/phone_load.js — what a phone loads and holds (24 Dec 2026): time to ready, bytes, model files, texture and picture memory, JS heap.
//   ZH_BASE=http://localhost:8765 node tools/perf/phone_load.js [L20|L3|new] [megabits a second, 0 = no limit] [picture.png]   (LIST=1 names the models)
const { chromium } = require('playwright'); const fs=require('fs');
const [,,TOWN='L20',MBPS='0',SHOT='']=process.argv; const BASE=process.env.ZH_BASE||'http://localhost:8765',ROOT=require('path').resolve(__dirname,'..','..');
const hook=()=>{ const G=WebGL2RenderingContext.prototype, st=window.__gm={tex:new Map(),rb:new Map(),buf:new Map(),cur:{},up:0};
 const bpp=(f)=>({0x881A:8,0x8058:4,0x8C43:4,0x8814:16,0x8229:1,0x822B:2,0x81A6:4,0x81A5:2,0x88F0:4,0x8CAC:4,0x1908:4,0x8815:12,0x822D:2,0x822E:4,0x8C3A:4}[f]||4);
 const w=(n,f)=>{const o=G[n];G[n]=function(...a){const r=o.apply(this,a);try{f.call(this,a,r)}catch(e){}return r}};
 let act=0; const bound={}; w('activeTexture',(a)=>{act=a[0]}); w('bindTexture',(a)=>{bound[act+'_'+a[0]]=a[1]}); const T=(t)=>bound[act+'_'+(t>=0x8515&&t<=0x851A?0x8513:t)];
 w('texStorage2D',([t,l,f,x,y])=>{st.tex.set(T(t),x*y*bpp(f)*(l>1?4/3:1))}); w('texStorage3D',([t,l,f,x,y,z])=>{st.tex.set(T(t),x*y*z*bpp(f))});
 w('texImage2D',(a)=>{const t=T(a[0]);if(a[1]!==0)return;let x,y;if(a.length>=9){x=a[3];y=a[4]}else{x=a[5].width;y=a[5].height}st.tex.set(t,x*y*bpp(a[2]))});
 w('generateMipmap',(a)=>{const t=T(a[0]);if(st.tex.has(t)&&!t.__m){t.__m=1;}});
 w('deleteTexture',(a)=>{st.tex.delete(a[0])}); let rb=null; w('bindRenderbuffer',(a)=>{rb=a[1]}); w('renderbufferStorage',([,f,x,y])=>{st.rb.set(rb,x*y*bpp(f))}); w('renderbufferStorageMultisample',([,s,f,x,y])=>{st.rb.set(rb,s*x*y*bpp(f))}); w('deleteRenderbuffer',(a)=>{st.rb.delete(a[0])});
 const bb={}; w('bindBuffer',(a)=>{bb[a[0]]=a[1]}); w('bindVertexArray',()=>{delete bb[0x8893]}); w('bufferData',(a)=>{st.buf.set(bb[a[0]]||Symbol(),typeof a[1]==='number'?a[1]:a[1].byteLength)}); w('deleteBuffer',(a)=>{st.buf.delete(a[0])});
 const cs=window.__cv=[]; const ce=document.createElement.bind(document); document.createElement=function(n,...r){const e=ce(n,...r);if(/^canvas$/i.test(n))cs.push(new WeakRef(e));return e};
 const bs=window.__bm=[]; const cib=window.createImageBitmap.bind(window); window.createImageBitmap=async(...a)=>{const b=await cib(...a);window.__dec=(window.__dec||0)+b.width*b.height;bs.push(new WeakRef(b));return b};
 window.__long=[]; try{new PerformanceObserver((l)=>{for(const e of l.getEntries())__long.push(e.duration)}).observe({type:'longtask',buffered:true})}catch(e){} };
(async()=>{ const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info','--js-flags=--expose-gc']});
 const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true}); const errs=[];p.on('pageerror',e=>errs.push(e.message));
 let bytes=0,n=0,glb=0; const list=[]; p.on('requestfinished',async r=>{n++;const u=r.url();try{const s=(await r.sizes()).responseBodySize;bytes+=s;if(/\.glb/.test(u)){glb++;list.push(u.split('/').pop().split('?')[0])}}catch(e){}});
 let s=null; if(TOWN!=='new'){const bak=JSON.parse(fs.readFileSync(ROOT+'/assets/testtowns/'+TOWN+'.json','utf8'));const sv=bak.save||bak;s=JSON.stringify({...sv,sid:'import',time:Date.now()});}
 await p.addInitScript(hook); await p.addInitScript(s=>{try{if(s)localStorage.setItem('zombieHavenR1',s);localStorage.setItem('zhSlot','1');localStorage.setItem('zombieHavenOpts',JSON.stringify({meAsked:1,tips:false}))}catch(e){}},s);
 const cdp=await p.context().newCDPSession(p); await cdp.send('Performance.enable'); if(+MBPS){await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:40,downloadThroughput:+MBPS*125000,uploadThroughput:1e6});}
 const t0=Date.now(); await p.goto(BASE+'/index.html?3d=1&play=1'); 
 await p.waitForFunction(()=>window.ZH3D&&window.ZH&&ZH.S&&ZH3D.ready,null,{timeout:600000,polling:100}); const tr=(Date.now()-t0)/1000; const atReady={bytes,n,glb};
 await p.waitForFunction(()=>ZH3D.people().size,null,{timeout:300000}); await p.waitForTimeout(+process.env.WAIT||12000);
 await p.evaluate(()=>{ZH3D.frame=()=>{};if(window.gc){gc();gc()}}); await p.waitForTimeout(800);
 const m=await p.evaluate(()=>{const sum=(m)=>[...m.values()].reduce((a,b)=>a+b,0)/1048576;let cpx=0,cn=0;for(const r of __cv){const c=r.deref();if(c&&c.width*c.height>4096){cpx+=c.width*c.height;cn++}}let bpx=0,bn=0;for(const r of __bm){const c=r.deref();if(c&&c.width){bpx+=c.width*c.height;bn++}}
  return{gpuTexMB:sum(__gm.tex)|0,texN:__gm.tex.size,gpuRbMB:sum(__gm.rb)|0,gpuBufMB:sum(__gm.buf)|0,canvasMB:cpx*4/1048576|0,canvasN:cn,bitmapMB:bpx*4/1048576|0,bitmapN:bn,decodedMpx:(window.__dec||0)/1e6|0,heapMB:performance.memory.usedJSHeapSize/1048576|0,longMs:__long.reduce((a,b)=>a+b,0)|0,longMax:Math.max(0,...__long)|0,dom:document.querySelectorAll('*').length,build:ZH.BUILD_TAG}});
 const g=(await cdp.send('Performance.getMetrics')).metrics.reduce((o,x)=>(o[x.name]=x.value,o),{});
 console.log(JSON.stringify({town:TOWN,mbps:MBPS,readyS:tr,atReadyMB:+(atReady.bytes/1e6).toFixed(1),reqs:atReady.n,glb:atReady.glb,totMB:+(bytes/1e6).toFixed(1),scriptS:+g.ScriptDuration.toFixed(1),taskS:+g.TaskDuration.toFixed(1),...m,errs:errs.slice(0,3)})); if(process.env.LIST)console.log(list.join(' '));
 if(SHOT)await p.screenshot({path:SHOT}); await b.close(); })();
