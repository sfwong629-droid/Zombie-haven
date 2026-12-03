#!/usr/bin/env python3
"""tools/story/review_build.py — Video chat, 2 Dec (W289). Builds runs/story/review/index.html, the one page with every review card
(published as https://claude.ai/artifact/A2WD7SJmbt3BuMUnM6p2Rw), from story_cards.html, cards.html and places.html.  Run from the repo root."""
import re, pathlib
T = pathlib.Path('tools/story')
def js(name, cut):
    b = re.search(r'<script>\n(.*)</script>', (T / name).read_text(), re.S).group(1)
    return b[:b.rindex(cut)] if cut else b
def css(name): return re.search(r'<style>\n(.*?)</style>', (T / name).read_text(), re.S).group(1).replace('body{margin:0;background:#f3f5f8;width:1080px;', '.pg{')
CUT = "document.getElementById('o').innerHTML"
story, choices, places, fresh = js('story_cards.html', CUT), js('cards.html', CUT), js('places.html', None), js('fresh.html', None)
html = '''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Zombie Haven: the story and its choices, review cards</title>
<style>
html,body{margin:0;background:#f3f5f8;overflow-x:hidden}
#wrap{width:640px;transform-origin:0 0;margin:0;font-family:Arial,Helvetica,sans-serif;color:#16202c}
#nav{position:sticky;top:0;z-index:5;background:#16202c;display:flex;gap:8px;padding:10px 12px;overflow-x:auto;font-family:Arial,Helvetica,sans-serif}
#nav button{flex:none;border:0;border-radius:18px;padding:9px 14px;font:700 14px Arial;background:#2b3a4f;color:#dbe4f0}
#nav button.on{background:#c8f04a;color:#16202c}
#cnt{font:700 13px Arial;color:#b8c4d4;padding:6px 14px;background:#16202c}
.hd i,.an i{cursor:pointer}.hd i.t,.an i.t{background:#c8f04a;border-color:#c8f04a;position:relative}
.nt{padding:0 14px 12px}.nt button{border:0;background:#eef1f5;color:#2459a0;font:700 19px Arial;border-radius:10px;padding:9px 14px}.nt button.has{background:#fff3c4;color:#7a5a00}
.nt textarea{display:block;width:100%;box-sizing:border-box;margin-top:8px;font:400 27px/1.3 Arial;padding:12px;border:2px solid #9aa7b8;border-radius:12px;min-height:150px;color:#16202c;background:#fffdf3}
.nt small{display:block;font:400 17px Arial;color:#5a6779;margin-top:5px}
#cp{margin-left:6px;background:#c8f04a!important;color:#16202c!important}
.hd i.t:after,.an i.t:after{content:'✓';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#16202c;font:900 19px Arial;font-style:normal}
''' + css('story_cards.html') + css('cards.html') + '''
.end .n{background:none;border:0}
table{width:592px!important}td:first-child{width:120px!important}
.hd{font-size:22px}.hd small{font-size:15px}.end{grid-template-columns:60px 1fr}.end .n{font-size:46px}.key{font-size:16px}h1{font-size:28px!important}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style></head><body>
<div id="nav"></div><div id="cnt"></div><div id="wrap"><div class="pg" id="o"></div></div>
<script>
const story=(function(){''' + story + '''return P;})();
const choices=(function(){''' + choices + '''return P;})();
const places=(function(){const WHY={"The town's food": "Tins are easy food and your people are hungry. This is the choice that decides whether your town can ever bury its dead. June, Hale and the four all react to what you pick.", "Voss's second visit": "Helix is looking for people like this one. Helping makes a friend inside the lab, and helps the lab.", "The tins in the shed": "This is the thing Lena hates her brother for. Whatever you pick, she and June remember it.", "Tell the town": "The truth is frightening and may cost you people now. A secret costs more if it comes out the wrong way.", "Sunnyside's buyer": "Sunnyside wants the evidence gone without a fight. Refuse, and you have an enemy who uses prices and other people against you. Sell, and you buy months of peace but lose your first proof.", "Marcus · Hollis": "These nine people trust Marcus. The truth may save them, or frighten them into shutting the door.", "Ben · the two plots": "Part of your garden grew from Sunnyside's seed. Lose the food, or pass the problem on to someone else.", "Rook at the gate": "Rook is Lena's brother and the gang's leader. Letting him go keeps a door open, and keeps Lena whole. Fighting ends the toll today and makes the roads dangerous.", "The leak": "One of your own people has been telling Helix about the barrel, out of fear. Punish them, or use them.", "Lena · the crown": "The Toll Kings want Lena. She can stay with you, or leave for a while and try to turn the gang into allies.", "How the valley hears": "This is the biggest choice in the game. It decides the last night, which stronghold you fight, and which endings are open to you.", "Sunnyside's offer": "Penhallow offers to pay for your silence. It is the only steady supply of medicine and fuel in the game, and the only choice that stops the story.", "Amy · her name": "Amy's signature is on the memo. Saying her name makes the broadcast more believable and puts her in danger. Hiding it protects her and gives Sunnyside something to use.", "Sunnyside's people": "You stopped the poison, and with it the only food four thousand people had. What you owe them is yours to decide.", "Penhallow at your gate": "The woman who did all this to you is now one more hungry person who will get up when she dies. Nothing forces your hand.", "A boss's trail": "Extra work to learn who a monster used to be. It pays in knowledge and sometimes in a friend.", "The nurse and her six patients": "A nurse kept six sick people alive for a year. They are a gift (a real nurse) and a risk (all of them are past the line).", "The ninety-six tapes": "Hal's tapes are the only true record of the first ninety-six days. They can go to Moth, for the valley, or the one that shames the army can go to Okafor, for her trust.", "The armory": "Fort Harlan's weapons were sealed away for a year. Taking them makes you strong. Who you tell decides whether the army thanks you or hunts you."};const wk=t=>t.replace(/<em.*?<\\/em>/g,'').replace(/ · the army.*$/,'').trim();const C=(t,lv,q,a,b)=>`<div class="card"><div class="hd">${t}<small>${lv}</small></div><div class="q">${q}</div>${WHY[wk(t)]?`<div class="why"><b>WHY IT MATTERS</b>${WHY[wk(t)]}</div>`:''}<div class="ab">${[a,b].map(x=>`<div><div class="an"><i></i>${x[0]}</div><div class="l g"><b>YOU GAIN</b>${x[1]}</div><div class="l r"><b>YOU LOSE</b>${x[2]}</div><div class="l b"><b>IT LEADS TO</b>${x[3]}</div></div>`).join('')}</div></div>`;''' + places + '''return P;})();
const fresh=(function(){''' + fresh + '''return P;})();
const TABS=[['Check 4','k4',fresh[1]],['Rules','r0',story[0]],['Story 1','a1',story[1]],['Story 2','a2',story[2]],['Story 3','a3',story[3]],['Story 4','a4',story[4]],['Story 5','a5',story[5]],['Choices 1','b1',choices[1]],['Choices 2','b2',choices[2]],['Choices 3','b3',places[2]],['Factions and endings','b4',choices[3]],['Places','q1',places[1]]];
const nav=document.getElementById('nav'),o=document.getElementById('o'),wrap=document.getElementById('wrap'),cnt=document.getElementById('cnt');
let ticks={},notes={},db=null,cur='k4'; try{ticks=JSON.parse(localStorage.getItem('zh-review-ticks')||'{}');notes=JSON.parse(localStorage.getItem('zh-review-notes')||'{}')}catch(e){}
const keep=()=>{try{localStorage.setItem('zh-review-ticks',JSON.stringify(ticks));localStorage.setItem('zh-review-notes',JSON.stringify(notes))}catch(e){}};
const busy={},again={};   // one write at a time per document
async function put(path,data){ if(!db)return; if(busy[path]){again[path]=data;return;} busy[path]=1; try{ if(data===null) await db.doc(path).delete(); else await db.doc(path).set(data); }catch(e){} busy[path]=0; if(path in again){const d=again[path];delete again[path];put(path,d);} }
function fit(){const k=Math.min(1.5,document.documentElement.clientWidth/640);wrap.style.transform='scale('+k+')';document.body.style.height=(wrap.offsetHeight*k+nav.offsetHeight+cnt.offsetHeight)+'px';}
function count(){const all=o.querySelectorAll('.hd i,.an i').length,on=o.querySelectorAll('.hd i.t,.an i.t').length,n=Object.keys(notes).filter(k=>notes[k]&&notes[k].note&&TABS.some(t=>k.startsWith(t[1]+'-'))).length;
  cnt.textContent='Ticked here: '+on+' of '+all+' · Notes: '+n+(db?' · saved for Claude to read':' · saved on this phone (use Copy notes)');}
const titleOf=(card)=>{const h=card.querySelector('.hd').cloneNode(true);h.querySelectorAll('small,i,em').forEach(x=>x.remove());return h.textContent.trim();};
function show(id){const t=TABS.find(x=>x[1]===id)||TABS[0];cur=t[1];o.innerHTML=t[2];[...nav.children].forEach(b=>b.dataset.id&&b.classList.toggle('on',b.dataset.id===t[1]));
  o.querySelectorAll('.hd i,.an i').forEach((el,n)=>{const key=t[1]+'-'+n;if(ticks[key])el.classList.add('t');el.addEventListener('click',()=>{el.classList.toggle('t');ticks[key]=el.classList.contains('t');keep();const mine={};Object.keys(ticks).forEach(k=>{if(k.startsWith(t[1]+'-')&&ticks[k])mine[k]=true});put('ticks/'+t[1],{tab:t[0],ticked:mine,at:new Date().toISOString()});count();});});
  o.querySelectorAll('.card').forEach((card,n)=>{ if(!card.querySelector('.hd'))return; const key=t[1]+'-n'+n, title=titleOf(card);
    const box=document.createElement('div');box.className='nt';const btn=document.createElement('button');const ta=document.createElement('textarea');const st=document.createElement('small');ta.style.display='none';ta.placeholder='What should change on this card?';
    const have=()=>notes[key]&&notes[key].note; const lab=()=>{btn.textContent=have()?'✎ Your note':'✎ Add a note';btn.classList.toggle('has',!!have());};
    if(have()){ta.value=notes[key].note;ta.style.display='block';} lab();
    btn.addEventListener('click',()=>{ta.style.display=ta.style.display==='none'?'block':'none';if(ta.style.display==='block')ta.focus();fit();});
    let tm=null; const save=()=>{const v=ta.value.trim(); if((have()||'')===v)return; if(v){notes[key]={tab:t[0],card:title,note:v,at:new Date().toISOString()};put('notes/'+key,notes[key]);}else{delete notes[key];put('notes/'+key,null);} keep();lab();count();st.textContent=v?'Saved.':'';};
    ta.addEventListener('input',()=>{st.textContent='';clearTimeout(tm);tm=setTimeout(save,1500);});ta.addEventListener('blur',()=>{clearTimeout(tm);save();});
    box.append(btn,ta,st);card.appendChild(box);});
  count();fit();window.scrollTo(0,0);}
function allNotes(){const ks=Object.keys(notes).filter(k=>notes[k]&&notes[k].note&&TABS.some(t=>k.startsWith(t[1]+'-'))).sort();return ks.length?ks.map(k=>notes[k].tab+' · '+notes[k].card+': '+notes[k].note).join('\\n'):'';}
TABS.forEach(t=>{const b=document.createElement('button');b.textContent=t[0];b.dataset.id=t[1];b.addEventListener('click',()=>{location.hash=t[1];show(t[1])});nav.appendChild(b);});
const cp=document.createElement('button');cp.id='cp';cp.textContent='Copy notes';cp.addEventListener('click',()=>{const txt=allNotes();if(!txt){cp.textContent='No notes yet';setTimeout(()=>cp.textContent='Copy notes',1500);return;}navigator.clipboard.writeText(txt).then(()=>{cp.textContent='Copied';},()=>{cp.textContent='Could not copy';}).finally(()=>setTimeout(()=>cp.textContent='Copy notes',1500));});nav.appendChild(cp);
addEventListener('resize',fit);addEventListener('hashchange',()=>show(location.hash.slice(1)));show(location.hash.slice(1)||'k4');
(async()=>{try{db=window.claude?await window.claude.use('db'):null}catch(e){db=null} if(!db){count();return;}
  try{const [ns,ts]=await Promise.all([db.collection('notes').get(),db.collection('ticks').get()]);ns.docs.forEach(d=>{const v=d.data();if(v&&typeof v.note==='string')notes[d.id]={tab:String(v.tab||''),card:String(v.card||''),note:v.note,at:String(v.at||'')}});ts.docs.forEach(d=>{const v=d.data();if(v&&v.ticked)Object.keys(v.ticked).forEach(k=>{ticks[k]=true})});keep();show(cur);}catch(e){count();}})();
</script></body></html>'''
pathlib.Path('runs/story/review/index.html').write_text(html); print(len(html))
