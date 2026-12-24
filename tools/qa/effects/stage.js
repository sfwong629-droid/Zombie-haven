/* */
await p.evaluate(()=>{const S=ZH.S;
window.STAGE=(o)=>{if(window.ZFX&&ZFX.clear)ZFX.clear();if(ZH3D.bloodClear)ZH3D.bloodClear();const at=o.at||[25,13];S.z.length=0;ZH.hitFx.length=0;ZH.floats.length=0;ZH.spits.length=0;S.dead=[];ZH.bodies&&(ZH.bodies().length=0);S.weather=o.weather||null;S.hour=o.hour??11;window.CAST=[];
 window.ALLSV||=S.sv.slice();S.sv.splice(0,S.sv.length,...ALLSV.filter(s=>o.keepAll||1).slice(0,o.keepAll?99:(o.people||[]).length));for(const s of S.sv){s.pet=null}const F=S.sv;for(const s of F)s.max=s.max||100;
 (o.people||[]).forEach((q,i)=>{const s=F[i];s.bark=s.emo=null;s._lvT=0;s.hp=s.max=100;s.eq=s.eq||{};if(q.w!==undefined)s.eq.weapon=q.w;s.ammo=30;const w={x:at[0]+q.x,y:at[1]+q.y};CAST.push([s,w,q])});
 (o.z||[]).forEach(q=>{const z=ZH.mk?ZH.spawn(at[0]+q.x,at[1]+q.y,q.t||'walker'):0;const zz=S.z[S.z.length-1];zz.max=zz.hp=q.hp||100;CAST.push([zz,{x:at[0]+q.x,y:at[1]+q.y},q])});
 window.STEP=o.step||null;window.N=0;ZH.cam.z=o.zoom||2.4;ZH.centerOn(at[0]+(o.cx||0),at[1]+(o.cy||0));window.LOCK=[o.zoom||2.4,at[0]+(o.cx||0),at[1]+(o.cy||0)]};
if(!window.T0){window.T0=window.T1;window.T1=(d,ms)=>{const S=ZH.S;for(const [u,w,q] of CAST){if(!q.free){u.w.x=w.x;u.w.y=w.y;u.path=null;u.moving=false;if(q.face)u.faceW={x:w.x+q.face[0],y:w.y+q.face[1]};if(u.job!==undefined){u.mode='wait';u.stateTicks=99;u.target=null}else{u.mode='zidle';u.target=null;u.stateTicks=99}}}
 for(let i=S.z.length-1;i>=0;i--)if(!CAST.some(c=>c[0]===S.z[i]))S.z.splice(i,1);
 for(const s of S.sv){s.bark=null;s.emo=null}if(LOCK){ZH.cam.z=LOCK[0];ZH.centerOn(LOCK[1],LOCK[2])} if(window.STEP)STEP(N);N++;T0(d,ms)}}
});
