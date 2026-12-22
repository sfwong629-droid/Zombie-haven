(()=>{ const H={fN:0,fOut:0,fAlone:0,why:{},crowd:[0,0,0,0],dcrowd:[0,0,0,0],react:{}}; const oh=AP.hour, ot=AP.tick; const FJ=new Set(['Guard','Police Officer','Scavenger']);
  const bucket=(n)=>n<=1?0:n<=3?1:n<=6?2:3; const last=new WeakMap(), wasDown=new WeakSet(); let k=0;
  AP.tick=function(){ const S=ZH.S;
    for(const s of S.sv){ if(s.hp<=0&&s.mode!=='down'){continue;} if(s.mode==='down'){ if(!wasDown.has(s)){wasDown.add(s); const c=last.get(s); if(c!=null) H.dcrowd[bucket(c)]++; } continue; } wasDown.delete(s);
      let n=0; for(const z of S.z){ if(z.hp>0&&!z.human&&Math.hypot(z.w.x-s.w.x,z.w.y-s.w.y)<4) n++; } last.set(s,n);
      if(FJ.has(s.job)&&['chase','attack','recover'].includes(s.mode)&&n>0&&(k++%4===0)) H.crowd[bucket(n)]++;
      if(s.react&&s.reactT>ZH.tick&&k%4===0) H.react[s.react]=(H.react[s.react]||0)+1; }
    return ot.apply(this,arguments); };
  AP.hour=function(){ const S=ZH.S, B=ZH.Wd.BUILD; const night=S.hour>=20||S.hour<6;
    for(const s of S.sv){ if(!FJ.has(s.job)||s.hp<=0) continue; const w=s.why||''; const m=w.match(/Holding the wall|Night reserve|Not alone|into the|zombies coming|back inside|Too many|Run!|On me|Badly hurt: back/); if(m) H.why[m[0]]=(H.why[m[0]]||0)+1;
      if(night&&['chase','attack','recover'].includes(s.mode)){ H.fN++; const out=!(s.w.x>=B.x0&&s.w.x<=B.x1+1&&s.w.y>=B.y0&&s.w.y<=B.y1+1); if(out)H.fOut++;
        if(!S.sv.some(q=>q!==s&&FJ.has(q.job)&&q.hp>0&&q.mode!=='down'&&Math.hypot(q.w.x-s.w.x,q.w.y-s.w.y)<3)) H.fAlone++; } }
    return oh.apply(this,arguments); };
  AP.extra=()=>{ const o=JSON.parse(JSON.stringify(H)); if(window.ZHcrowd){o.cn=window.ZHcrowd.n; window.ZHcrowd.n={};} H.fN=H.fOut=H.fAlone=0; H.why={}; H.crowd=[0,0,0,0]; H.dcrowd=[0,0,0,0]; H.react={}; return o; };
  return 'probe'; })()
