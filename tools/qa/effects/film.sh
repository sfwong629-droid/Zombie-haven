#!/bin/bash
# film.sh scene hour frames step pre  -> out/f_<scene>_{0,1}_NNN.jpg  (before, after), same dice
cd /tmp/fx; rm -f out/f_$1_*; P=${PORT:-9100}; (cat lib_scenes.js; cat <<J
const [f]=SC['$1'];
for(const v of [0,1]){await p.evaluate(v=>{for(const k in ZFX.on)ZFX.on[k]=v;ZFX.clear();let x=4242;Math.random=()=>{x=(x*1103515245+12345)%2147483648;return x/2147483648};CLEAN()},v);
await p.evaluate(h=>{window.CAST||=[];window.LOCK||=null;window.STEP=null;window.N||=0;for(const c of window.CAST||[])if(c[0].job===undefined){c[1].x=4;c[1].y=44}RUN(10,false);ZH.trapMap().clear();ZH.Wd.bump(ZH.world);STAGE({hour:h,people:[],z:[],zoom:1.7});RUN(700,false)},$2);
await H.go('f_$1_'+v,f.replace('HR','$2'),${5:-22},$3,$4,{x:15,y:120,width:360,height:360})}
J
) | curl -s --noproxy '*' --max-time 110 --data-binary @- 127.0.0.1:$P/; ls out/f_$1_1_*.jpg | wc -l
