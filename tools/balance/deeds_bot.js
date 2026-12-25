// tools/balance/deeds_bot.js: AP_INIT for tools/balance/long_study.py (24 Dec, levels from renown and deeds). Run ap.js first; this makes the bot do the level's deeds and pick its gifts,
// notes each level-up in window.__pace, and hands it a Banner after 12 game hours at a full bar (it cannot play a stronghold by hand).
// 24 Dec, step 1 of the longer story: needs AP.long; it also builds the kinds of building the level still asks for, trades, claims land and does research for the deeds.
()=>{const Z=ZH,S=Z.S,W=Z.world,R=window.__pace=[];const t0=Z.tick;let lv=S.lvl||1,gate=0,d0=0,k0=0,seg={};
 const h=AP.hour.bind(AP);const nd=()=>AP.downs.length,nk=()=>(S.fallen||[]).length;d0=nd();k0=nk();let mt=Z.tick,nights=0,clean=0,boss=0,bossDowns=0,nd0=0,bb=false;
 const FREE=window.__free!==0;
 const go=()=>{
  // gifts: a newcomer when there is a bed, else supplies (weapon when stores are fine)
  while((S.lvGifts||[]).length){const n0=S.lvGifts.length;for(let i=0;i<4&&document.querySelector('#eventModal button');i++){const x=document.querySelector('#eventModal .evX')||document.querySelector('#eventModal button');if(/Pick a gift/.test(document.getElementById('eventModal').textContent))break;x.click();}
   if(!/Pick a gift/.test(document.getElementById('eventModal').textContent))Z.showGift();const b=[...document.querySelectorAll('#eventModal button[data-i]')];if(b.length<3)break;(S.food<12||S.water<12||S.wood<10?b[0]:!b[2].disabled?b[2]:S.food<30||S.water<30?b[0]:b[1]).click();seg.g=(seg.g||0)+1;if(S.lvGifts.length>=n0)break;}
  if(FREE&&Z.needsBanner()&&!(S.banners||[]).some(b=>!b.used)&&Z.lqSum().tot>=Z.lqSum().bar){gate=gate||Z.tick;if(Z.tick-gate>12000){(S.banners=S.banners||[]).push({route:'stronghold',day:S.day,used:false});seg.freeBanner=1;gate=0;}}else gate=0;
  const q=Z.lqNow();if(!q)return;const T=Z.deedRows().filter(r=>!r.ok),done=Object.keys(q.done).length;if(done>=Z.lvPlan(q.to).need&&Z.lqSum().tot>=Z.lqSum().bar)return;const L=Z.deedsFor(q.to);
  for(const r of T){const t=r.t;let m;
   if((m=/Hold (?:a|the) (Bonfire|Harvest|Trade|Founders|Swap|Sports)/.exec(t))||/Hold \d events/.test(t)){const k=m?{Bonfire:'bonfire',Harvest:'feast',Trade:'caravan',Founders:'festival',Swap:'market',Sports:'sports'}[m[1]]:'bonfire';const e=Z.TOWN_EVENTS[k];if(S.hour>=9&&S.hour<19&&Object.entries(e.cost).every(([a,v])=>S[a]>=v+5))Z.holdEvent(k);}
   if(/trip|Search the/.test(t)&&!S.trip&&!S.sh&&S.hour>=6&&S.hour<18&&S.sv.length>=5&&S.food>6&&S.water>6){const dest=/Mall/.test(t)?'mall':/Checkpoint/.test(t)?'military':/Lumber/.test(t)?'lumberyard':/Pharmacy/.test(t)?'pharmacy':/Gas St/.test(t)?'gasstation':/Quarry/.test(t)?'quarrysite':/Warehouse/.test(t)?'warehouse':/high/.test(t)?'military':/medium|hard/.test(t)?'gasstation':'houses';const risk=/high/.test(t)||dest==='military'?'high':/medium|hard/.test(t)||['mall','gasstation','quarrysite','warehouse'].includes(dest)?'medium':'low';if(!Z.expLocked(dest)&&S.nextBoss!==S.day){const sq=Z.expAutoSquad(/high/.test(t)||dest==='military'?4:3).map(x=>x.id);if(sq.length>=2)Z.startExpedition(dest,risk,sq);}}
   if(/Spike/.test(t)&&S.mat>6&&S.wood>6){const B=Z.Wd.BUILD,cx=Math.round((B.x0+B.x1)/2);for(let dx=-4;dx<=4;dx++){if(Z.deedRows()[r.i].ok)break;Z.tryTrap(cx+dx,Z.Wd.BUILD.y0-2,'spikes');Z.lqTick();}}
   if(/trader/.test(t)&&S.trader&&S.trader.mode==='stay'){for(let i=0;i<5;i++)if(Z.traderTrade(i)){Z.lqTick();break;}}
   if(/Claim more land/.test(t))Z.expandTerritory();
   if(/Claim \d daily/.test(t)&&S.goals){Z.goalsTick();for(const g of S.goals.daily||[])if(g.done&&!g.claimed)Z.claimGoal(g,Z.GOALS_DAILY);}
   if(/research/.test(t)&&S.hour%3===0)for(const k in Z.RESEARCH)if(!Z.researched(k)&&Z.doResearch(k))break;
   if(/Make (an item|\d items)/.test(t)&&S.mat>20&&S.hour%4===0&&Z.craft)for(const id of ['machete','nailbat','spear','biker'])if(Z.craft(id))break;
   if(/Win a stronghold/.test(t)||/Prison|seasonal|2 strongholds/.test(t)){if(!S.sh&&!S.trip&&S.hour===10&&S.day%3===0&&S.nextBoss!==S.day){const sq=Z.expAutoSquad(5);for(const dest of /Prison/.test(t)?['prison']:/seasonal/.test(t)?['sh_spring','sh_summer','sh_autumn','sh_winter']:['clinic','prison'])if(sq.length>=3&&S.sv.length-sq.length>=2&&!Z.expLocked(dest)&&Z.shPower(sq)>=Z.SH_DEFS[dest].rec*.9){Z.startStronghold(dest,sq.map(x=>x.id),{auto:true});break;}}}
  }
  if(Z.lvReady()&&Z.upgradeTown)Z.upgradeTown();
 };
 const P0=['barrel','farm','tent','medic','bench','hq2','scrapyard','water','well','tent','lumber','crates','farm','quarry','pallet','armory','gym','cabin','library','storage','field','clinic','workshop','hq3'];
 const kinds=()=>{const c=(Z.rankConds()||[]).find(x=>x.k==='kinds');if(!c||c.ok)return [];const h=new Set(W.buildings.map(b=>Z.bldKind(b.type))),D=Z.DEFS;return Object.keys(D).filter(k=>!['pole','bonfire'].includes(k)&&(!D[k].hidden)&&!h.has(Z.bldKind(k))&&Z.bldKind(k)===k&&(D[k].tier||1)<=Z.hqTier()&&(D[k].lvl||1)<=(S.lvl||1)&&Z.researched(D[k].res)).sort((x,y)=>D[x].mat+(D[x].wood||0)-D[y].mat-(D[y].wood||0));};
 AP.hour=(...a)=>{try{AP.plan=[...P0.slice(0,9),...kinds().filter(k=>!P0.slice(0,9).includes(k)),...P0.slice(9)];if(S.water<S.sv.length*2&&S.trader&&S.trader.mode==='stay')Z.traderTrade(3);go();}catch(e){if(R.length<50)R.push({err:String(e&&e.stack||e).slice(0,300)});}const r=h(...a);
  if(S.hour===20){nd0=nd();bb=S.nextBoss===S.day||S.bossDay===S.day;}if(S.hour===6){nights++;const x=nd()-nd0;if(!x)clean++;if(S.bossDay===S.day-1){boss++;bossDowns+=x;}}
  const L=S.lvl||1;if(L!==lv){R.push({to:L,min:+((Z.tick-t0)/3600).toFixed(1),took:+((Z.tick-mt)/3600).toFixed(1),day:S.day,ppl:S.sv.length+(S.trip?S.trip.members.length:0),downs:nd()-d0,dead:nk()-k0,nights,clean,boss,bossDowns,...seg,need:Z.lvPlan(L).need,free:((window.__ld||{}).d||'').split('').filter(i=>{const d=Z.deedsFor(L)[+i];return d&&!d.fight}).length,deeds:(window.__ld||{}).d,wait:(window.__w||'')});lv=L;mt=Z.tick;d0=nd();k0=nk();nights=clean=boss=bossDowns=0;seg={};}
  const q=Z.lqNow();if(q)window.__ld={d:Object.keys(q.done).join('')};if(q&&S.hour%6===0){window.__w=(Z.rankConds()||[]).filter(c=>!c.ok).map(c=>c.k).join('+')+' ev'+Math.floor(Z.lqSum().ev);}return r;};return 'deeds on';}
