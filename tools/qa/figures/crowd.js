// crowd before/after at play zoom, day and night; same people, spots and poses
await p.evaluate(()=>{ST.cx=12.2;ST.cy=29.6});
await p.evaluate(()=>{const r=(i,k)=>((Math.sin(i*12.9898+k*78.233)*43758.5453)%1+1)%1;const L=[];const N=SV0.map(s=>s.name);const hats=[null,'hardhat',null,'gasmask','army',null,'strawhat',null,'bandana',null,null,'cap',null,'headlamp','bikehelm',null],wp=['knife',null,'machete',null,'rifle','pistol',null,'katana',null,'bat','pipe','pistol','spear',null,'knife',null];
 N.forEach((n,i)=>{const w=wp[i],g=['rifle','pistol'].includes(w);L.push({n,x:-2.1+(i%4)*.5+r(i,1)*.2,y:-.9+Math.floor(i/4)*.5+r(i,2)*.2,yaw:.5+r(i,3)*1.2,eq:{head:hats[i]},wp:w?ZH3D.wModel(w):undefined,clip:w?(g?'gun_hold_idle':w==='spear'?'spear_hold_idle':'melee_hold_idle'):['idle','walk','talk'][i%3],t:r(i,4)*.8})});
 const K=['walker','walker','walker_f','runner','walker_f','runner_f','crawler','walker','runner','walker_f'];for(let i=0;i<24;i++){const k=K[i%10];L.push({z:k.replace(/_f$/,''),clip:k==='crawler'?'crawl':/runner/.test(k)?'zombie_run':'zombie_walk',t:r(i,5)*.7,x:.6+(i%6)*.36+r(i,6)*.2,y:-1.2+Math.floor(i/6)*.55+r(i,7)*.3,yaw:-1.57+r(i,8)*.9-.2})}
 ST.crowd=L;});
const on={clothes:1,hats:1,heads:1,weapons:1,horde:1,shadow:1};
for(const [t,fg] of [['a',{}],['b',on]])for(const [h,hr] of [['d',11],['n',23]]){
 const u=await p.evaluate(async([fg,hr])=>{let sd=7;const R=Math.random;Math.random=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};try{window.FG=fg;ZFIG.set(fg);ZH.S.hour=hr;ST.set(ST.crowd,{hour:hr});ST.fix();ZH.S.hour=hr;ZH3D.frame();ST.fix();const o=[];for(const z of [3.1]){ZH.S.hour=hr;ST.shot(z,.1,.1);ZH3D.frame();ST.pose();ZH3D.frame();o.push(ST.gl().toDataURL())}return o}finally{Math.random=R}},[fg,hr]);
 save(`cr_${t}${h}1.png`,u[0]);}
return p.errs.slice(0,4)
