// perf: a big fight, off and on in turns.  args: HR, WX, N
return await p.evaluate(([HR,WX,N])=>{const S=ZH.S,R=ZH3D.renderer,pn=__pn;STAGE({hour:HR,people:[],z:[],at:[22,16],keepAll:1,zoom:.9,weather:WX?{kind:'rain-heavy',h:9}:null});
 const T=T0;S.sv.forEach(s=>{s.max=s.hp=1e6});for(let i=0;i<N;i++)ZH.spawn(14+Math.random()*16,9+Math.random()*13,['walker','runner','walker','burnt'][i%4]);for(const z of S.z)z.max=z.hp=1e7;
 const nz=S.z.length;let f=0;const res={};const ev=()=>{f++;const Z=S.z;for(let i=0;i<6;i++){const z=Z[(f*7+i*31)%Z.length];z.hp-=5;z.hitT=9}for(let i=0;i<3;i++){const a=S.sv[(f+i)%S.sv.length],z=Z[(f*5+i*17)%Z.length];ZH.shots.push({a:{...a.w},b:{...z.w},t:6})}for(let i=0;i<24;i++)Z[i].burnT=100;if(f%45===0)ZH.boom({x:18+Math.random()*8,y:12+Math.random()*8},0,1.9,f%90===0);if(f%60===5)ZH.hitFx.push({k:'burst',w:{x:20,y:14},t0:ZHG.tick(),bits:[]})};
 const set=v=>{for(const k in ZFX.on)ZFX.on[k]=v;ZFX.clear()};const gl=R.getContext(),px=new Uint8Array(4);R.info.autoReset=false;
 const run=(v,n,draw)=>{const o=[],c=[],q=[];for(let i=0;i<n;i++){S.hour=HR;ZH.cam.z=.9;ZH.centerOn(22,16);ev();R.info.reset();const t=pn();T(draw,1000/30);if(draw)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);o.push(pn()-t);c.push(R.info.render.calls);q.push(ZFX.n())}return[o,c,q]};
 const m=a=>{a=a.slice().sort((x,y)=>x-y);return a.length?+a[a.length>>1].toFixed(2):0},p95=a=>{a=a.slice().sort((x,y)=>x-y);return +a[Math.floor(a.length*.95)].toFixed(2)};
 const J={0:[[],[],[]],1:[[],[],[]]},D={0:[[],[],[]],1:[[],[],[]]};run(0,40,false);
 for(let k=0;k<K;k++)for(const v of k%2?[1,0]:[0,1]){set(v);run(v,20,false);const r=run(v,40,false);r.forEach((x,i)=>J[v][i].push(...x));const d=run(v,DR,true);d.forEach((x,i)=>D[v][i].push(...x))}
 set(1);R.info.autoReset=true;const out={z:nz,HR,WX,tick:ZHG.tick()};for(const v of[0,1])out[v?'on':'off']={js:m(J[v][0]),js95:p95(J[v][0]),full:m(D[v][0]),calls:m(D[v][1]),sprites:Math.max(...J[v][2])};return out},[HR,WX,N]);
