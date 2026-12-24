await p.evaluate(()=>{const s0=ST.set;ST.set=(l,o)=>{s0(l,o);for(const q of ST.sv){q.pet=null}}});
await p.evaluate(async()=>{for(const m of ['walker','walker_f','runner','runner_f'])await ZH3D.zLoad(m)});
const N=await p.evaluate(()=>SV0.map(s=>s.name)),H=['bandana','cap','beanie','strawhat','hardhat','bikehelm','football','army','riothelm','headlamp','gasmask','tactcap','swathelm'],W=['knife','machete','katana','spear','hatchet','crowbar','pistol','revolver','magnum','smg'];
const run=async(name,fg,items,o)=>{await p.evaluate(f=>{window.FG=f;ZFIG.set(f)},fg);save(name,await p.evaluate(async([i,o])=>{let sd=11;const R=Math.random;Math.random=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};try{return await ST.sheet(i,o)}finally{Math.random=R}},[items,o]))};
const P=N.map(n=>({n})), hp=H.map((h,i)=>({n:['Milo','Finn','Tess','Ivy','Ben'][i%5],eq:{head:h},lab:h,yaw:.75}));
for(const [t,on] of [['a',0],['b',1]]){
 await run('B2'+t+'.png',on?{clothes:1}:{},P,{z:6.6,w:112,h:180,cols:16,hh:.62,lab:false,one:1});
 await run('B3'+t+'.png',on?{hats:1}:{},hp,{z:12,w:140,h:180,cols:13,hh:1.06,lab:false,one:1});
 await run('B4'+t+'.png',on?{heads:1}:{},['Marcus','Lena','Ben','Amy','Kai','Ivy','Pip','Tess'].filter(n=>N.includes(n)).map((n,i)=>({n,clip:i%3===1?'talk':'idle',t:.6,yaw:.7})),{z:12,w:200,h:270,cols:7,hh:.72,lab:false,one:1});
 await run('B6'+t+'.png',on?{weapons:1}:{},W.map(w=>({n:'Finn',wp:({magnum:'magnum'})[w]||w,clip:w==='smg'?'gun_hold_idle':w==='spear'?'spear_hold_idle':'melee_hold_idle',yaw:.35})),{z:9,w:160,h:230,cols:10,hh:.6,lab:false,one:1});
}
return p.errs.slice(0,3)
