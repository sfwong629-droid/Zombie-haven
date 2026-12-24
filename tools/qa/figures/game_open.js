// Character review (24 Dec), review only: up.sh opens the game once (serve the repo on 8765, mkdir -p /tmp/w/o first; paths assume /home/user/zh2), then "ev.sh < board.js" (or crowd, horde, bench) shoots into /tmp/w/o and comp.py joins before and after
// one game kept open; POST js to /eval (runs in node with p, Q), page stays loaded
const Q=require(process.env.REPO+'/tools/qa/lib');const http=require('http');process.on('unhandledRejection',e=>console.log(e));
(async()=>{const b=await Q.launch();const p=await Q.page(b,{w:+(process.env.W||1000),h:+(process.env.H||700),dsf:+(process.env.DSF||1),expose:'centerOn, cam, spawn'});
await p.goto(Q.BASE+'/index.html?3d=1');await p.waitForSelector('#tTT',{timeout:120000});await p.click('#tTT');await p.waitForTimeout(1200);await p.click(`[data-tt="${process.env.LVL||9}"]`,{noWaitAfter:true});
await p.waitForFunction(()=>window.ZH&&ZH.S&&ZH.S.testTown&&ZH.S.sv&&ZH.S.sv.length&&window.ZH3D&&ZH3D.ready!==undefined,null,{timeout:200000});await p.waitForTimeout(6000);await Q.clearCards(p);
await p.addStyleTag({content:'#app>:not(#world){display:none!important}#world>:not(canvas){display:none!important}'});
console.log('READY');const A=Object.getPrototypeOf(async()=>{}).constructor;
http.createServer((q,r)=>{let s='';q.on('data',d=>s+=d);q.on('end',async()=>{try{const v=await new A('p','Q','b','save',s)(p,Q,b,(n,u)=>require('fs').writeFileSync('/tmp/w/o/'+n,Buffer.from(u.split(',')[1],'base64')));r.end(JSON.stringify(v,null,1)||'ok')}catch(e){r.end('ERR '+e.stack)}})}).listen(+process.env.PORT||9100)})();
