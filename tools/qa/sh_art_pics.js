// Pictures of the stronghold art: [OLD=folder] [SIZE=390x844] [WIDE=1] [NOUI=1] node tools/qa/sh_art_pics.js OUT map:room[+room][:zoom] ...
// Each is the squad standing in the first room, frozen; WIDE=1 adds the whole place, WIDE=2 with every room open; OLD = a checkout whose render3d.js is drawn instead (for before and after).
const Q=require('./sh_lib');
const L0=require('./lib'),op=L0.page;L0.page=(b,o)=>op(b,{...o,dsf:2});const LV={clinic:6,prison:9,lab7:17,records:18,mast:19,plant_gate:20,plant_line:20,plant_tanks:20};
(async()=>{const maps=process.argv.slice(2),out=maps.shift(),tag=process.env.OLD?'old':'new',[SW,SH]=(process.env.SIZE||'390x844').split('x').map(Number);require('fs').mkdirSync(out,{recursive:true});
const b=await Q.launch(),p=await Q.open(b,{w:SW,h:SH,look:'phone'});await p.addInitScript(()=>{window.ZH_SH_AUTO=false});if(process.env.OLD)await p.route(Q.HOST+'/js/render3d.js*',(r)=>r.fulfill({body:require('fs').readFileSync(process.env.OLD+'/js/render3d.js'),contentType:'application/javascript'}));await Q.newGame(p);await p.evaluate(()=>{ZH.S.shCoached=true});await p.addStyleTag({content:'#eventModal{display:none!important}'});
const hide=()=>p.evaluate(()=>{const cv=[...document.querySelectorAll('canvas')].sort((a,b)=>b.width*b.height-a.width*a.height)[0];window.__hid=[];for(const e of document.querySelectorAll('body *'))if(e!==cv&&!e.contains(cv)&&e.tagName!=="CANVAS"&&e.style.visibility!=='hidden'){e.style.visibility='hidden';__hid.push(e)}}).catch(()=>{});
const show=()=>p.evaluate(()=>{for(const e of window.__hid||[])e.style.visibility=''});
for(const ms of maps){const[m,room,z]=ms.split(':');try{const r=await Q.practice(p,m,LV[m]||10,5,true,{auto:false});if(!r||!r.ok){console.log(m,JSON.stringify(r));continue}
await p.waitForTimeout(500);await Q.clearCards(p);
await p.evaluate(([room,z])=>{const H=ZH.S.sh,rs=room.split('+');for(const k of rs)H.rev[k]=1;if(room!=='start'){const[x0,y0,w,h]=H.plan.rooms[rs[0]];H.units.forEach((u,i)=>{u.w=ZH.shWorld(x0+w*.5-.9+(i%3)*.8,y0+h*.5-.5+((i/3)|0)*.8);u.moveTo=null;u.path=null;u.hp=u.max})}
for(const q of H.zs)q.hid=!(H.rev[q.room]);const c=H.units[0];H.cx=c.w.x+1;H.cy=c.w.y+.6;H.cz=+z||1.25;H.free=true},[room,z]);
if(room!=='start')await p.evaluate(()=>{ZH.S.sh.doors.forEach(d=>{const H=ZH.S.sh;const[a,b]=ZH.SH_DOORS[H.doors.indexOf(d)];if(H.rev[a]&&H.rev[b])d.open=true})});
await p.waitForTimeout(300);await p.evaluate(()=>{ZH.S.sh.paused=true;ZH.S.sh.pause=true;ZH.S.paused=true});
if(process.env.NOUI)await hide();
await p.waitForTimeout(2000);await Q.shot(p,`${out}/${m}_${rs(room)}_${tag}.png`);
if(process.env.WIDE){await hide();await p.addStyleTag({content:'#app{max-width:none!important;width:100vw!important}'});await p.setViewportSize({width:1300,height:900});await p.evaluate(()=>{const H=ZH.S.sh;H.zs.forEach(z=>z.hid=true);},0).catch(()=>{});
await p.evaluate(all=>{const H=ZH.S.sh,W=H.plan.W,h=H.plan.H;if(all==='2')H.rev=Object.fromEntries(Object.keys(H.plan.rooms).map(k=>[k,1]));H.cx=ZH.SH_AX+W/2;H.cy=ZH.SH_AY+h/2;H.cz=Math.max(.42,Math.min(1.2,26/(W+h)));H.free=true;H.view=true},process.env.WIDE);
await p.waitForTimeout(3500);await Q.shot(p,`${out}/${m}_wide_${tag}.png`);await show();await p.setViewportSize({width:SW,height:SH})}
console.log(m,'done')}catch(e){console.log(m,e.message.slice(0,400))}}
console.log(p.errs.slice(0,4));await b.close()})();
function rs(s){return s.replace(/\+.*/,'')}
