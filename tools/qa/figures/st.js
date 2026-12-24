await p.evaluate(()=>{const S=ZH.S;
 window.SV0=window.SV0||S.sv.slice(); window.ST={cx:10,cy:27,sv0:SV0,
 set(list,opt={}){ // stops the sim by swapping in a frozen list each call
  const o=ST; S.fallen=[];S.dead=[];S.bodies=[];S.carts=[];S.pets=[];
  o.sv0=o.sv0||S.sv.slice(); const sv=[],zz=[];
  for(const d of list){const x=(d.x||0)+o.cx,y=(d.y||0)+o.cy;
   if(d.z){ const q=Object.assign({id:90000+zz.length,type:d.z,hp:50,max:50,mode:'zchase',w:{x,y},path:null,stateTicks:0,show:{act:d.act||'stand',yaw:d.yaw??.6}},d.p||{}); zz.push(q); d.o=q;}
   else {const b=o.sv0.find(s=>s.name===d.n)||o.sv0[0];const q=Object.assign(Object.create(Object.getPrototypeOf(b)),b,{w:{x,y},mode:'free',hp:100,moving:false,path:null,show:{clip:d.clip||'idle',yaw:d.yaw??.6}},d.p||{}); q.eq=Object.assign({weapon:null,armor:null,head:null,acc:null},d.eq||{});sv.push(q);d.o=q;}}
  o.sv=sv;o.zz=zz;o.list=list; S.sv=sv;S.z=zz; if(opt.hour!=null)S.hour=opt.hour; },
 pose(){ for(const d of ST.list){const a=ZH3D.actorOf(d.o); if(!a) continue; if(d.wp!==undefined&&!a.swO){a.swO=a.setWeapon;a.setWeapon=()=>a.swO(d.wp);a.setWeapon();} if(d.clip&&a.acts&&a.acts[d.clip]){ if(d.z)a.pin={c:d.clip,t:d.t||0}; {if(!d.z||a.poseDone!==d.clip)a.play(d.clip,false,true);a.cur.setEffectiveWeight(1);a.mixer.stopAllAction();a.cur=a.acts[d.clip];a.cur.reset().play();a.cur.time=d.t||0;a.poseDone=d.clip;a.mixer.update(0);a.hands();} } if(d.post)d.post(a);} },
 shot(z,dx=0,dy=0){ZH.cam.z=z;ZH.centerOn(ST.cx+dx,ST.cy+dy); for(const d of ST.list){d.o.w.x=(d.x||0)+ST.cx;d.o.w.y=(d.y||0)+ST.cy;} ZH.S.sv=ST.sv;ZH.S.z=ST.zz; window.ZART_FREEZE=1; ZH3D.frame(.016);ST.pose();ZH3D.frame(.0001); return ZH3D.renderer.domElement.toDataURL('image/png');}
 }});
await p.evaluate(()=>{const set0=ST.set;ST.set=function(l,o){for(const q of ZH.S.z)q.escaped=true;ZH.S.z=[];ZH.S.sv=[];ST.sv=ST.zz=[];ST.list=[];ZH3D.frame();ZH.S.hour=11;set0(l,o)};
const cl=[];ST.gl=()=>ZH3D.renderer.domElement;
// one figure at a time, cropped and pasted: items like set(), returns sheet
ST.sheet=async(items,{z=9,w=190,h=250,cols=8,hh=.55,lab=true,wait=0}={})=>{const c=document.createElement('canvas');c.width=cols*w;c.height=Math.ceil(items.length/cols)*h;const g=c.getContext('2d');g.fillStyle='#222';g.fillRect(0,0,c.width,c.height);
 for(let i=0;i<items.length;i++){const it=items[i],L=Array.isArray(it.l)?it.l:[it];const zz=it.zm||z;ST.set(L);ZH3D.frame();await new Promise(r=>setTimeout(r,wait||30));ST.shot(zz);ZH3D.frame();ST.pose();ZH3D.frame();const s=ZH3D.screenOf(ST.cx,ST.cy,hh),d=ST.gl();
  g.drawImage(d,Math.round(s.x*d.width-w/2),Math.round(s.y*d.height-h/2),w,h,(i%cols)*w,Math.floor(i/cols)*h,w,h);if(lab){g.fillStyle='#000a';g.fillRect((i%cols)*w,Math.floor(i/cols)*h,w,16);g.fillStyle='#fff';g.font='12px sans-serif';g.fillText(it.lab||it.n||it.z||'',(i%cols)*w+4,Math.floor(i/cols)*h+12)}}
 return c.toDataURL('image/png')};
});
await p.evaluate(()=>{ST.cx=12.9;ST.cy=28.9;
ST.sheet=async(items,{z=9,w=186,h=240,cols=9,hh=.55,lab=true,load=0,one=0}={})=>{const c=document.createElement('canvas');c.width=cols*w;c.height=Math.ceil(items.length/cols)*h;const g=c.getContext('2d');g.fillStyle='#222';g.fillRect(0,0,c.width,c.height);const G=ST.gl(),px=40*z*2/2/ (720/ (120*3))*1;
 const u=120/3*z, v=60/3*z, nc=Math.floor(G.width/w), nr=one?1:Math.max(1,Math.floor(G.height/h)-1), per=nc*nr;
 for(let i=0;i<items.length;i+=per){const L=items.slice(i,i+per).map((d,j)=>{const a=((j%nc)-(nc-1)/2)*w/u,b=(Math.floor(j/nc)-(nr-1)/2)*h/v;return Object.assign({},d,{x:(b+a)/2,y:(b-a)/2})});
  ST.set(L);ZH.cam.z=z;ZH.centerOn(ST.cx-hh*.6,ST.cy-hh*.6);window.ZART_FREEZE=1;ZH3D.frame();if(load)await new Promise(r=>setTimeout(r,load));ST.fix();ZH3D.frame();ST.pose();ZH3D.frame();
  L.forEach((d,j)=>{const s=ZH3D.screenOf(ST.cx+d.x,ST.cy+d.y,hh),X=((i+j)%cols)*w,Y=Math.floor((i+j)/cols)*h;g.save();g.beginPath();g.rect(X,Y,w,h);g.clip();g.drawImage(G,X-Math.round(s.x*G.width-w/2),Y-Math.round(s.y*G.height-h/2));g.restore();
   if(lab){g.fillStyle='#000a';g.fillRect(X,Y,w,16);g.fillStyle='#fff';g.font='12px sans-serif';g.fillText(d.lab||d.n||d.z||'',X+4,Y+12)}})}
 return c.toDataURL('image/png')};
ST.fix=()=>{if(window.FG&&Object.keys(FG).length)ZFIG.set(FG);ZH.S.sv=ST.sv;ZH.S.z=ST.zz;for(const d of ST.list){d.o.w.x=(d.x||0)+ST.cx;d.o.w.y=(d.y||0)+ST.cy;}};
});
