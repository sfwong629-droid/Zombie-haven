// The combat menu on a phone held sideways, and presses that are never lost (the second audit of 25 Dec):
//   an order pressed while somebody is first hurt (Heal comes into the card) still counts; an order puts the bomb away;
//   844x390 and 568x320, a camp with 8 people: the menu keeps to the lower half, 44 px buttons, no cut word, nothing over another.
// Run: NODE_PATH=$(npm root -g) node tools/qa/combat_menu_side_check.js      Pictures: OUT (default /tmp)
const Q = require('./sh_lib'), OUT = process.env.OUT || '/tmp'; let bad = 0;
const ok=(c,m)=>console.log((c?'ok  ':(bad++,'FAIL '))+m);
(async()=>{const b=await Q.launch();const p=await Q.open(b,{w:390,h:844,look:'phone',expose:'shPanel,shBar'});await Q.newGame(p);await p.evaluate(()=>{ZH.S.shCoached=true});
const jobs=()=>p.evaluate(()=>{const H=ZH.S.sh;['Guard','Police Officer','Medic','Scavenger','Mechanic','Engineer','Guard','Medic'].forEach((j,i)=>{if(H.units[i])H.units[i].job=j});H.paused=false;H.units.forEach(u=>u.hp=u.max)});
await Q.practice(p,'clinic',12,4,true,{auto:false});await p.waitForTimeout(800);await Q.clearCards(p);await jobs();
for(const c of ['set:back','hold','set:attack']){await p.evaluate(c=>{window.__c=c},c);await p.evaluate(()=>{const H=ZH.S.sh;H.paused=true;const c=window.__c;H.units.forEach(u=>{u.hp=u.max;u.stance=c==='set:back'?'attack':'back'});ZH.shCall('clear');ZH.shCall('all')});
 const r=await p.evaluate(c=>{const r=document.querySelector(`#shPanel [data-c="${c}"]`).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]},c);
 await p.mouse.move(...r);await p.mouse.down();await p.evaluate(()=>{const H=ZH.S.sh;H.units[1].hp=9;ZH.shBar(H)});await p.waitForTimeout(80);await p.mouse.up();await p.waitForTimeout(120);
 const o=await p.evaluate(()=>{const H=ZH.S.sh;return{st:H.units.map(u=>u.stance).join(),hold:H.holdMode,heal:!!document.querySelector('#shPanel [data-c="med:sel"]')}});ok(c==='hold'?o.hold:o.st.startsWith(c.slice(4)),c+' '+JSON.stringify(o));}
await p.evaluate(()=>{const H=ZH.S.sh;ZH.shCall('clear');ZH.shCall('all');ZH.shCall('throw');ZH.shCall('set:back')});ok(!await p.evaluate(()=>ZH.S.sh.throwMode),'bomb off');
await p.evaluate(()=>{ZH.S.sh=null});await Q.clearCards(p);await Q.practice(p,'raid_toll',12,8,true,{auto:false});await p.waitForTimeout(800);await Q.clearCards(p);await jobs();
for(const [w,h] of [[844,390],[568,320]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(700);await p.evaluate(()=>{const H=ZH.S.sh;H.units[0].hp=20;H.units[1].crit=100;ZH.shCall('clear');ZH.shCall('all')});await p.waitForTimeout(300);
 const o=await p.evaluate(()=>{const e=document.getElementById('shPanel'),bad=[...e.querySelectorAll('button')].map(x=>[x,x.getBoundingClientRect()]).filter(([x,r])=>r.width&&(r.height<43.5||r.width<43.5||r.bottom>innerHeight+.5||(!x.closest('.cbAct')&&(r.left<0||r.right>innerWidth)))||[...x.querySelectorAll('.lb')].some(l=>l.scrollWidth>x.clientWidth+1)).map(([x,r])=>x.dataset.c+' '+[r.x,r.y,r.width,r.height].map(Math.round));const L=e.querySelector('[data-c=all]').getBoundingClientRect(),B=e.querySelector('.cbBar').getBoundingClientRect();if(L.right>B.left+1&&L.bottom>B.top+1)bad.push('overlap');if(document.body.innerText.includes('GAME ERROR'))bad.push('error');return{top:Math.round(e.getBoundingClientRect().top),h:innerHeight,bad}});ok(o.top>o.h*.5&&!o.bad.length,w+'x'+h+' '+JSON.stringify(o));await p.screenshot({path:OUT+`/land_${w}.png`});
 await p.evaluate(()=>{ZH.shCall('list')});await p.waitForTimeout(200);await p.screenshot({path:OUT+`/landl_${w}.png`});await p.evaluate(()=>{ZH.shCall('list')});}
await b.close();console.log(bad?bad+' FAILED':'all ok');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
