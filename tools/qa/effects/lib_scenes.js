// scenes: name -> [stage spec as string fn, prerun, frames, step]
H.S=H.S||{};
H.go=async(name,fn,pre,frames,step,clip={x:45,y:150,width:300,height:300})=>{await p.evaluate(`(()=>{const S=ZH.S;for(const s of S.sv){s.bark=null;s.emo=null;s.barkNext=1e9}ZH.OPTS.tips=false;(${fn})();RUN(${pre},false)})()`);await H.seq(name,frames,step,clip)};
const HIT=`const hit=(z,n,tk=9)=>{z.hp-=n;z.hitT=tk;ZH.floats.push({w:{...z.w},t:'-'+n,col:z.job!==undefined?'#ff6e62':'#fff',a:45,num:1,n})};`;
const TR=(L)=>`(()=>{const M=ZH.trapMap();M.clear();for(const [t,x,y] of ${JSON.stringify(L)})M.set(x+','+y,{x,y,type:t,ch:ZH.TRAP_DEFS[t].ch});ZH.Wd.bump(ZH.world)})();`;
const SC={
traps:[`()=>{${HIT}${TR([['spikes',24,13],['trench',26,13],['wire',25,14],['mine',25,12],['log',23,14]])}STAGE({hour:HR,z:[{x:-.5,y:.5},{x:1.5,y:.5}],zoom:1.9,step:n=>{if(n===24){hit(CAST[0][0],15);hit(CAST[1][0],22)}}})}`,23,8,3],
mine:[`()=>{${TR([['mine',25,13]])}STAGE({hour:HR,z:[{x:.5,y:.5}],zoom:1.9,step:n=>{if(n===24){ZH.boom({x:25.5,y:13.5},70,1.5);ZH.trapMap().get('25,13').ch=0;ZH.Wd.bump(ZH.world)}}})}`,23,8,3],
house:[`()=>{STAGE({hour:HR,at:[22,18],zoom:1.5});const b=ZH.world.buildings.find(b=>b.type==='garage');b.fire=3;b.hp=b.max||100;window.UNF=b}`,20,4,6],
rain:[`()=>{STAGE({hour:HR,at:[25,13.5],people:[{x:-1,y:-.6,w:'rifle',face:[1,0]},{x:.6,y:.2,w:'bat',face:[-1,0]}],zoom:1.8,weather:{kind:'rain-heavy',h:9}})}`,90,2,6],
town:[`()=>{STAGE({hour:HR,at:[18,18],zoom:1.1,keepAll:1})}`,60,1,6],
crowd:[`()=>{${HIT}const z=[];for(let i=0;i<16;i++)z.push({x:(i%4)*.8-.4,y:((i/4)|0)*.8-1.4,t:['walker','runner'][i%2]});STAGE({hour:HR,people:[-1.4,-.5,.4,1.3].map((y,i)=>({x:-1.6-(i%2)*.4,y,w:['rifle','smg','bat','pistol'][i],face:[1,0]})),z,zoom:1.7,step:n=>{for(let i=0;i<4;i++){const a=CAST[i][0],z=CAST[4+((n*7+i*5)%16)][0];if((n+i*3)%9===0){if(i!==2)ZH.shots.push({a:{...a.w},b:{...z.w},t:6});hit(z,3)}}if(n%31===5)ZH.boom({x:25.8,y:13},4,1.9,false)}})}`,23,8,2],
gun:[`()=>{${HIT}STAGE({hour:HR,people:[{x:-.6,y:.7,w:'rifle',face:[1,-1]}],z:[{x:.8,y:-.7}],zoom:2.2,step:n=>{const a=CAST[0][0],z=CAST[1][0];if(n===24)ZH.shots.push({a:{...a.w},b:{...z.w},t:6});if(n===25)hit(z,20)}})}`,23,8,1],
melee:[`()=>{${HIT}STAGE({hour:HR,people:[{x:-.5,y:0,w:'bat',face:[1,0]}],z:[{x:.5,y:0}],zoom:2.8,step:n=>{const a=CAST[0][0],z=CAST[1][0];if(n===24)hit(z,20);if(n===30)hit(a,8);if(n===36)hit(z,90)}})}`,23,8,2],
boom:[`()=>{STAGE({hour:HR,people:[{x:-3,y:0,w:'rifle',face:[1,0]}],z:[{x:0,y:0},{x:.7,y:.4},{x:-.6,y:.5},{x:.2,y:-.8},{x:.9,y:-.5}],zoom:1.7,step:n=>{if(n===24)ZH.boom({x:25,y:13},75,1.9,false)}})}`,23,12,2],
molo:[`()=>{STAGE({hour:HR,people:[{x:-3,y:0,w:'rifle',face:[1,0]}],z:[{x:0,y:0},{x:.7,y:.4},{x:-.6,y:.5},{x:.2,y:-.8},{x:.9,y:-.5}],zoom:1.7,step:n=>{if(n===24)ZH.boom({x:25,y:13},26,1.4,true)}})}`,23,8,4],
spit:[`()=>{${HIT}STAGE({hour:HR,people:[{x:1,y:-.6,w:'bat',face:[-1,0]}],z:[{x:-1.2,y:.6,t:'spitter'}],zoom:2.2,step:n=>{const a=CAST[0][0],z=CAST[1][0];if(n===24)ZH.spits.push({a:{...z.w},b:{...a.w},t0:ZHG.tick(),dur:14,seed:.3});if(n===32)hit(a,9)}})}`,24,8,2],
rot:[`()=>{STAGE({hour:HR,people:[{x:1.6,y:0,w:'bat',face:[-1,0]}],z:[{x:0,y:0}],zoom:2.0,step:n=>{if(n===24)ZH.hitFx.push({k:'burst',w:{x:25,y:13},t0:ZHG.tick(),bits:Array.from({length:14},()=>({a:Math.random()*6.28,v:.4+Math.random()*.8,s:Math.random()}))})}})}`,24,8,3],
scream:[`()=>{STAGE({hour:HR,people:[{x:1.6,y:0,w:'bat',face:[-1,0]}],z:[{x:0,y:0,t:'screamer'}],zoom:1.8,step:n=>{if(n===24)ZH.impactFx(CAST[1][0],CAST[1][0].w)}})}`,24,8,3],
smash:[`()=>{STAGE({hour:HR,people:[{x:1.6,y:0,w:'bat',face:[-1,0]}],z:[{x:0,y:0,t:'boss'}],zoom:1.8,step:n=>{if(n===24)ZH.hitFx.push({k:'smash',w:{x:25,y:13},t0:ZHG.tick(),r:1.8})}})}`,24,8,3],
lvl:[`()=>{STAGE({hour:HR,people:[{x:0,y:0,w:'bat',face:[-1,1]}],zoom:2.4,step:n=>{if(n===24){ZH.levelUpFx(CAST[0][0])}}})}`,24,8,8],
conf:[`()=>{STAGE({hour:HR,at:[22,18],people:[],zoom:1.5,step:n=>{if(n===24)(window.ZH_BURSTS||=[]).push({x:22,y:17.5})}})}`,24,8,6],
burn:[`()=>{STAGE({hour:HR,people:[],z:[{x:0,y:0,t:'burnt'},{x:1,y:.6,t:'burnt'},{x:-1,y:.8}],zoom:2.4,step:n=>{CAST[2][0].burnT=100}})}`,24,4,6],
};
