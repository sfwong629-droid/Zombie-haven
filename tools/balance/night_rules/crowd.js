(()=>{ const H={mom:[],dn:[]}; const ot=AP.tick; const FJ=new Set(['Guard','Police Officer','Scavenger']); const last=new WeakMap(), wasDown=new WeakSet(); let k=0;
  const desc=(s,S)=>{ const W=ZH.world; const zs=S.z.filter(z=>z.hp>0&&!z.human&&Math.hypot(z.w.x-s.w.x,z.w.y-s.w.y)<4); if(zs.length<7) return null;
    let gate=1e9, brk=1e9; for(const w of [...W.walls.values(),...W.edges.values()]){ const d=Math.hypot(w.x-s.w.x,w.y-s.w.y); if(w.type==='gate')gate=Math.min(gate,d); if(w.broken)brk=Math.min(brk,d);}
    const ring=!!ZH_nr.ringOut(); const zin=zs.filter(z=>ZH_nr.inRing(z.w)).length;
    const src={}; for(const z of zs){ const t=z.horde?'horde':z.mob?'mob(boss/finale)':z.roam?'roam':z.siege?'siege':'plain'; src[t]=(src[t]||0)+1; }
    const md={}; for(const z of zs) md[z.mode]=(md[z.mode]||0)+1;
    return {h:S.hour,job:s.job,mode:s.mode,n:zs.length,ring,meIn:ZH_nr.inRing(s.w),zin,gate:+gate.toFixed(1),brk:brk<1e8?+brk.toFixed(1):null,boss:S.z.some(z=>z.type==='boss'&&z.hp>0),dh:!!(S.dh&&S.dh.day===S.day&&S.dh.came&&!S.dh.over),src,md,why:(s.why||'').slice(0,40)}; };
  AP.tick=function(){ const S=ZH.S; k++;
    for(const s of S.sv){ if(s.mode==='down'){ if(!wasDown.has(s)){wasDown.add(s); const c=last.get(s); if(c) H.dn.push(c);} continue;} wasDown.delete(s); if(!FJ.has(s.job)&&k%4) {last.set(s,null);continue;}
      const d=(k%4===0||true)?desc(s,S):null; last.set(s,d); if(d&&FJ.has(s.job)&&['chase','attack','recover'].includes(s.mode)&&k%4===0) H.mom.push(d); }
    return ot.apply(this,arguments); };
  AP.extra=()=>{ const o={mom:H.mom.splice(0),dn:H.dn.splice(0)}; return o; };
  return 'crowd'; })()
