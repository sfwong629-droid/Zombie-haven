// installs window.ST in page: ST.set(list,{z,at}) list of {k:'sv'|'z', type/bk/mk, x,y, clip/act, yaw, eq, name, fem}
await p.evaluate(()=>{const S=ZH.S;window.ZART&&ZART.set({ink:1,ppl:1,gnd:1,tree:1,col:1,night:1,roof:1});
window.ST={};window.ST.S=S;});
return await p.evaluate(()=>({n:ZH.S.sv.length,ids:ZH.S.sv.map(s=>[s.name,s.job,ZH3D.isFem(s),s.headK,s.mode,s.eq&&Object.values(s.eq).join('/')]),z:ZH.S.z.length,cam:Object.keys(ZH.cam),items:Object.entries(ZH.ITEMS||{}).length,b:ZH.S.b&&ZH.S.b.length,cz:ZH.cam.z}));
