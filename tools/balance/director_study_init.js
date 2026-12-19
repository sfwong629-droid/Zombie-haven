()=>{ if(window.__DIRFLAG) window.ZH_DIR=1;
  const H={hrs:[]}; window.__H=H; const oh=AP.hour;
  AP.hour=function(){ const S=ZH.S; const zs=S.z.filter(z=>z.hp>0&&!z.human); 
    const coming=zs.filter(z=>!z.roam).length, roam=zs.filter(z=>z.roam).length;
    H.hrs.push({h:S.hour,c:coming,r:roam,p:S.dir?Math.round(S.dir.p):null,rush:S.rush?(S.rush.came?2:1):0,dh:S.dh&&S.dh.day===S.day&&S.dh.came&&!S.dh.over?1:0,boss:(S.bossOn!=null||!!S.vanguard)?1:0});
    return oh.apply(this,arguments); };
  AP.extra=()=>{const S=ZH.S;const o={hrs:H.hrs.splice(0),dir:S.dir?{p:Math.round(S.dir.p),rushes:S.dir.rushes,won:S.dir.rushWon,hordes:S.dir.hordes,drift:S.dir.drifters,log:S.dir.log.splice(0)}:null,kills:S.kills||0,nextBoss:S.nextBoss,nextDH:S.nextDH};return o;};
  return 'init dir='+!!window.ZH_DIR; }
