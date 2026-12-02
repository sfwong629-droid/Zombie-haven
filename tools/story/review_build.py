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
story, choices, places = js('story_cards.html', CUT), js('cards.html', CUT), js('places.html', None)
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
const places=(function(){const C=(t,lv,q,a,b)=>`<div class="card"><div class="hd">${t}<small>${lv}</small></div><div class="q">${q}</div><div class="ab">${[a,b].map(x=>`<div><div class="an"><i></i>${x[0]}</div><div class="l g"><b>YOU GAIN</b>${x[1]}</div><div class="l r"><b>YOU LOSE</b>${x[2]}</div><div class="l b"><b>IT LEADS TO</b>${x[3]}</div></div>`).join('')}</div></div>`;''' + places + '''return P;})();
const TABS=[['Story 1','s1',story[1]],['Story 2','s2',story[2]],['Story 3','s3',story[3]],['Story 4','s4',story[4]],['Story 5','s5',story[5]],['Choices 1','c1',choices[1]],['Choices 2','c2',choices[2]],['Factions and endings','c3',choices[3]],['Places','p1',places[1]]];
const nav=document.getElementById('nav'),o=document.getElementById('o'),wrap=document.getElementById('wrap'),cnt=document.getElementById('cnt');
let ticks={}; try{ticks=JSON.parse(localStorage.getItem('zh-review-ticks')||'{}')}catch(e){}
function fit(){const k=Math.min(1.5,document.documentElement.clientWidth/640);wrap.style.transform='scale('+k+')';document.body.style.height=(wrap.offsetHeight*k+nav.offsetHeight+cnt.offsetHeight)+'px';}
function count(){const all=o.querySelectorAll('.hd i,.an i').length,on=o.querySelectorAll('.hd i.t,.an i.t').length;cnt.textContent=all?('Ticked on this page: '+on+' of '+all+' · tap a box to tick it'):'';}
function show(id){const t=TABS.find(x=>x[1]===id)||TABS[0];o.innerHTML=t[2];[...nav.children].forEach(b=>b.classList.toggle('on',b.dataset.id===t[1]));
  o.querySelectorAll('.hd i,.an i').forEach((el,n)=>{const key=t[1]+'-'+n;if(ticks[key])el.classList.add('t');el.addEventListener('click',()=>{el.classList.toggle('t');ticks[key]=el.classList.contains('t');try{localStorage.setItem('zh-review-ticks',JSON.stringify(ticks))}catch(e){}count();});});
  count();fit();window.scrollTo(0,0);}
TABS.forEach(t=>{const b=document.createElement('button');b.textContent=t[0];b.dataset.id=t[1];b.addEventListener('click',()=>{location.hash=t[1];show(t[1])});nav.appendChild(b);});
addEventListener('resize',fit);addEventListener('hashchange',()=>show(location.hash.slice(1)));show(location.hash.slice(1)||'s1');
</script></body></html>'''
pathlib.Path('runs/story/review/index.html').write_text(html); print(len(html))
