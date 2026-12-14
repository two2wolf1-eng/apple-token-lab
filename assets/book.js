'use strict';
const el=id=>document.getElementById(id), all=s=>Array.from(document.querySelectorAll(s));
const safe=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=i=>String(i).padStart(2,'0'),cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const storeKey='apple-class-1:book';
let ch=0,mode='talk',demoRound=0,demoAdd=0,peekStage=0,unitDelta=0,t260='toy',autoFrame=0;
let viewText='',mark=null;
try{mark=JSON.parse(localStorage.getItem(storeKey)||'null');if(!Number.isInteger(mark.ch)||!chapters[mark.ch])mark=null}catch{mark=null}
function menu(show){
 document.body.classList.toggle('open',show);el('veil').hidden=!show;el('menu').setAttribute('aria-expanded',String(show));
 if(show)el('sidebar').scrollTop=0;
}
function reading(){
 let a=el('story'), end=a.offsetTop+a.offsetHeight;
 return cap((window.scrollY+innerHeight*.28-a.offsetTop)/Math.max(1,end-a.offsetTop),0,1);
}
function progress(){
 autoFrame=0;
 let sc=window.scrollY/(document.documentElement.scrollHeight-window.innerHeight||1);
 el('progress').style.width=(cap(sc,0,1)*100)+'%';
 const line=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top'))+90;
 let id=0;
 for(const x of all('#story h2,#story h3'))if(x.getBoundingClientRect().top<line)id=Number(x.id.slice(1));
 all('#localnav button').forEach(b=>b.classList.toggle('active',Number(b.dataset.sec)===id));
}
function logScroll(){if(!autoFrame)autoFrame=requestAnimationFrame(progress)}
function keepLocation(){
 const top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top'))+32;
 const elems=all('#story .speech, #story h1, #story h2, #story h3, #story .insert, #story .exp, #story .scrolltable,#story>p');
 let loc=null;for(let b of elems){
  if(b.getClientRects().length && b.getBoundingClientRect().top<=top)loc=b;
 }
 if(!loc)return {y:window.scrollY,rel:reading()};
 let kind='';if(loc.id)kind=loc.id;
 else if(loc.classList.contains('insert'))kind='a'+loc.dataset.node;
 else if(loc.querySelector('table'))kind='t'+loc.querySelector('table').dataset.number;
 else kind='x'+elems.indexOf(loc);
 return {id:kind,dy:loc.getBoundingClientRect().top,rel:reading(),y:window.scrollY};
}
function goBack(loc){
 if(!loc)return;
 let b;
 const key=loc.id||'';
 if(key.startsWith('a'))b=document.querySelector('[data-node="'+Number(key.slice(1))+'"]');
 else if(key.startsWith('t'))b=document.querySelector('[data-number="'+Number(key.slice(1))+'"]')?.parentElement;
 else if(key.startsWith('x'))b=all('#story .speech, #story h1, #story h2, #story h3, #story .insert, #story .exp, #story .scrolltable,#story>p')[Number(key.slice(1))];
 else b=el(key);
 if(b&&b.getClientRects().length)window.scrollBy(0,b.getBoundingClientRect().top-loc.dy);
 else if(!key)window.scrollTo(0,loc.y||0);
 else window.scrollTo(0,el('story').offsetTop+loc.rel*el('story').offsetHeight-innerHeight*.28);
}
function displayMark(){
 el('readmark').hidden=!mark;
 if(mark)el('readmark').textContent='回到书签　'+num(mark.ch)+' '+chapters[mark.ch].short;
}
function saveMark(){
 mark={ch,mode,loc:keepLocation(),extra:[demoRound,demoAdd,unitDelta,t260,peekStage]};
 let txt='已记下本章位置，可从目录返回。';
 try{localStorage.setItem(storeKey,JSON.stringify(mark))}catch{txt='本次打开期间可从目录返回。'}
 el('note').textContent=txt;el('markstatus').textContent=txt;el('mobileSaved').textContent=txt;displayMark();
}
function chapterJump(k){
 const a=el('s'+k);if(a){menu(false);a.scrollIntoView({block:'start'});logScroll()}
}
function render(n,newMode=mode,scroll=true){
 if(!chapters[n])return;
 const row=chapters[n];
 ch=n;mode=newMode;document.title=(n?row.short:'从一盏灯到“苹果”')+'　中学生扩讲版';
 el('story').className=mode;menu(false);
 el('overline').textContent=ch?'中学生扩讲版　/　'+num(ch)+'　共 16 章':'从零构建字节级 BPE 分词器';
 el('noteline').hidden=mode!=='both';el('noteline').textContent='绿线旁是新加的讲解，本章共 '+row.added+' 处。';
 const cover=n?'':'<h1 class="h1 hero" id="s0">从一盏灯到“苹果”</h1><div class="subtitle">中学生扩讲版</div>';
 el('story').innerHTML=cover+(mode==='talk'?row.main:row.src);
 el('thought').textContent=row.card[0];
 el('jumpVideo').href='watch.html#t='+starts[n];
 el('jumpLab').href='lab.html#'+(n<7?'unicode':n<12?'bpe':'weights');
 for(const p of all('#story p.speech')){
   const idx=Number(p.id.slice(1));
   const a=document.createElement('a');
   a.href='watch.html#t='+timeline[idx];a.className='point';
   a.title='播放这一段';a.setAttribute('aria-label','播放第 '+(idx+1)+' 段');
   p.append(a)
 }
 el('localnav').innerHTML=row.locs.map(v=>'<button data-sec="'+v[0]+'">'+safe(v[1])+'</button>').join('');
 el('note').textContent='';el('markstatus').textContent='';el('mobileSaved').textContent='';
 el('quiz').hidden=mode==='origin';
 el('quiz').innerHTML='<small>合上书，换个例子想一想</small><div class="qintro">第一性原理提醒我们，先找必要条件，再看约定能不能换。'+safe(row.card[0])+'</div><p>'+safe(row.card[1])+'</p><details><summary>对一对自己的解释</summary><p>'+safe(row.card[2])+'</p></details>';
 el('prev').disabled=ch===0;el('next').textContent=ch===16?'回到开场　↑':'下一章　→';
 all('#chapterlist button').forEach((b,i)=>{if(i===ch)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
 all('button[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 el('query').value='';search('');
 const nav=el('sidebar'),sel=el('chapterlist').children[ch];
 if(sel.offsetTop+sel.offsetHeight>nav.scrollTop+nav.clientHeight-18||sel.offsetTop<nav.scrollTop)nav.scrollTop=Math.max(0,sel.offsetTop-100);
 if(mode!=='origin')demo();
 if(scroll)window.scrollTo(0,0);
 logScroll();updateUrl();
}
function updateUrl(){
 try{history.replaceState(null,'','#c'+num(ch)+'-'+mode)}catch{}
}
function hash(){
 const m=location.hash.match(/^#c(\d{1,2})(?:-(talk|both|origin))?(?:-p(\d+))?$/)
 if(!m||Number(m[1])>=17){render(0,'talk');return}
 render(Number(m[1]),m[2]||'talk')
 const p=m[3]&&el('p'+m[3])
 if(p){
   p.classList.add('spot')
   p.scrollIntoView({block:'center'});logScroll()
   history.replaceState(null,'','#c'+num(ch)+'-talk-'+p.id)
 }
}
function switchMode(md){
 if(md===mode)return;
 const top=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top'))+65;
 let anchor=null,sec=null;
 for(let h of all('#story h1,#story h2,#story h3'))if(h.getBoundingClientRect().top<=top)sec=h.id;
 let q=reading(),oldY=window.scrollY;
 let around=all('#story p').filter(p=>p.getClientRects().length>0).sort((a,b)=>Math.abs(a.getBoundingClientRect().top-top)-Math.abs(b.getBoundingClientRect().top-top));
 let near=around.slice(0,9).map(p=>[p.textContent,p.getBoundingClientRect().top]);
 render(ch,md,false);
 if(oldY<18){window.scrollTo(0,0);return}
 for(let [text,y] of near){
  let node=all('#story p').find(p=>p.textContent===text&&p.getClientRects().length>0);
  if(node){anchor=node;window.scrollBy(0,node.getBoundingClientRect().top-y);break}
 }
 if(!anchor){
  if(sec&&sec!=='s'+chapters[ch].lead&&el(sec))el(sec).scrollIntoView({block:'start'});
  else window.scrollTo(0,el('story').offsetTop+q*el('story').offsetHeight-innerHeight*.28)
 }logScroll()
}
function search(v){
 let term=v.trim().toLowerCase();el('chapterlist').hidden=!!term;el('results').hidden=!term;if(!term)return;
 let hits=[];let total=0;
 for(let c of chapters){
  for(let [j,t] of c.find){
   let i=t.toLowerCase().indexOf(term);if(i===-1)continue;total++;
   let text=(i>15?'…':'')+safe(t.slice(Math.max(0,i-15),i))+'<mark>'+safe(t.slice(i,i+term.length))+'</mark>'+safe(t.slice(i+term.length,i+term.length+25))+(t.length-i-term.length>25?'…':'');
   hits.push('<button class="hit" data-ch="'+c.ch+'" data-id="'+j+'"><small>'+num(c.ch)+'　'+safe(c.short)+'</small>'+text+'</button>')
  }
 }
 const output=el('results');
 output.innerHTML='<div class="count">'+(total?'找到 '+total+' 段':'没有找到，试试换个词。')+'</div>';
 let cursor=0;
 const more=document.createElement('button');
 more.id='bookMore';more.className='bookmark';more.textContent='显示更多结果';
 const addResults=()=>{
  more.remove();
  output.insertAdjacentHTML('beforeend',hits.slice(cursor,cursor+40).join(''));
  cursor+=40;if(cursor<total)output.append(more)
 };
 more.onclick=addResults;addResults()
}
function searchHit(b){
 if(!b)return;
 let term=el('query').value.trim();let id='p'+b.dataset.id;
 render(+b.dataset.ch,'talk');let p=el(id);
 if(p){
   const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);let a;
   while(a=walker.nextNode()){
    let i=a.textContent.toLowerCase().indexOf(term.toLowerCase());if(i<0)continue;
    const range=document.createRange();range.setStart(a,i);range.setEnd(a,i+term.length);range.surroundContents(document.createElement('mark'));break;
   }p.scrollIntoView({block:'center'});logScroll()
 }
}
const cbutton=(attribute,value,text,selected)=>'<button data-'+attribute+'="'+value+'" aria-pressed="'+selected+'">'+text+'</button>';
const tok=(s,big=false)=>'<b class="token'+(big?' big':'')+'">'+safe(s)+'</b>';
function demo(){
 if(mode==='origin')return;
 if(el('bpe')){
  let a=levels[demoAdd][demoRound];
  let name=['苹果 × 3','果 × 2','英 × '+(demoAdd+1)];
  let rows=a.rows.map((row,i)=>'<div class="data"><span>'+name[i]+'</span>'+row.map(t=>tok(t[0],t[1]===255+demoRound&&demoRound>0)).join('')+'</div>').join('');
  let selected=demoRound===0?'每个字节先单独占一格。':a.win[0]+'　＋　'+a.win[1]+'　→　'+a.win[2]+'，编号 '+a.win[3]+'。本轮替换 '+a.win[4]+' 处。';
  let votes=a.freq.map((f,i)=>'<tr><td>'+safe(f[0])+'</td><td>'+safe(f[1])+'</td><td class="num">'+f[2]+'</td></tr>').join('');
  let end=demoRound<5?'先按票数排。票数相同时，先碰到的排前面。':'五轮已用完。此时 260 号是“'+a.win[2]+'”。';
  let old=el('bpe').querySelector('details')?.open;
  el('bpe').innerHTML='<small>换一组记录再算</small><div class="label">这次哪一对会先合在一起？</div><div class="row">'+[0,2,3].map(n=>cbutton('sample',n,n?'追加 '+n+' 条“英”':'原来六条',demoAdd===n)).join('')+'</div><div class="row"><button data-step="-1" '+(demoRound===0?'disabled':'')+'>← 上一轮</button><span class="counter">'+demoRound+' / 5</span><button class="primary" data-step="1" '+(demoRound===5?'disabled':'')+'>下一轮 →</button></div><div class="tbl" aria-live="polite">'+rows+'<div class="scoreboard"><span>词表 <b>'+a.v+'</b> 种</span><span>位置 <b>'+a.n+'</b> 个</span><span>相邻 <b>'+a.gaps+'</b> 对</span></div></div><p>'+safe(selected)+'</p><details '+(old?'open':'')+'><summary>展开当前相邻对和票数</summary><div class="scrolltable"><table><thead><tr><th>左边</th><th>右边</th><th class="num">票数</th></tr></thead><tbody>'+votes+'</tbody></table></div></details><p class="small">'+safe(end)+'</p>';
 }
 if(el('box')){
  el('box').innerHTML='<small>把余数放进最后一组</small><div class="label">从 33529 里取走几颗，会动到整袋？</div><div class="row">'+[0,8,57,58].map(n=>cbutton('delta',n,n?'取走 '+n+' 颗':'恢复',unitDelta===n)).join('')+'</div><label class="small" for="range">拖动试算，也可以用方向键逐颗调整</label><input id="range" type="range" min="0" max="70" value="'+unitDelta+'"><div id="boxout" aria-live="polite"></div>';boxout()
 }
 if(el('id260')){
  const tables=[['toy','原来六条','苹果','E8 8B B9 E6 9E 9C'],['more','追加三条“英”','苹','E8 8B B9'],['qwen','千问 2.5','□ □ □ □ □ □ □ □','20 20 20 20 20 20 20 20']];
  let item=tables.find(k=>k[0]===t260);
  el('id260').innerHTML='<small>固定编号，换掉词表</small><div class="label">260 号究竟是什么？</div><div class="row">'+tables.map(v=>cbutton('dict',v[0],v[1],v[0]===t260)).join('')+'</div><div aria-live="polite"><p>260　→　'+tok(item[2],true)+'</p><div class="small">原始字节　'+item[3]+'</div>'+(t260==='qwen'?'<p class="small">每个方框代替一个普通空格。十六进制的 20 就是一个空格。</p>':'')+'</div>'
 }
 if(el('peek')){
  let words=['苹果','发布了','新款','手机','。'];
  let line=words.map((w,i)=>i<=peekStage?tok(w,i===peekStage):'<span class="token wait">？</span>').join('');
  el('peek').innerHTML='<small>把答案先遮住</small><div class="label">这一次，能用哪些字去猜下一张？</div><div class="row" aria-live="polite">'+line+'</div><p class="small">'+(peekStage<4?'已看到“'+words.slice(0,peekStage+1).join('')+'”。请先猜一下，再揭开右边紧挨着的那张。':'句号也揭开了。五张卡之间一共四道缝，正好可以出四道题。')+'</p><div class="row"><button data-peek="0">从头再来</button><button class="primary" data-peek="1" '+(peekStage===4?'disabled':'')+'>揭开下一张</button></div>'
 }
}
function boxout(){
 let n=33529-unitDelta,q=Math.floor(n/64),r=n%64,a=Math.floor(q/64),b=q%64;
 let hex=[224+a,128+b,128+r].map(x=>x.toString(16).toUpperCase()).join(' ');
 el('boxout').innerHTML='<div class="row">'+tok(a+' 盒')+tok(b+' 袋')+tok(r+' 颗')+'</div><p>33529 − '+unitDelta+' ＝ '+n+'。'+(unitDelta>57?'散着的 57 颗不够了，得打开一袋。':unitDelta===57?'散珠子刚好拿光，还没有拆袋。':'不用拆开一袋。')+'</p><div class="small">UTF-8　'+hex+'　读作“'+safe(String.fromCodePoint(n))+'”</div>';
 all('[data-delta]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.delta===unitDelta)))
}
el('story').addEventListener('input',e=>{if(e.target.id==='range'){unitDelta=+e.target.value;boxout()}});
el('story').addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const d=b.dataset,active=document.activeElement===b;
 if('step'in d)demoRound=cap(demoRound+(+d.step),0,5);
 else if('sample'in d){demoAdd=+d.sample;demoRound=0}
 else if('delta'in d)unitDelta=+d.delta;
 else if('dict'in d)t260=d.dict;
 else if('peek'in d)peekStage=+d.peek?cap(peekStage+1,0,4):0;
 else return;
 const target=Object.entries(d)[0];demo();
 const n=el('story').querySelector('[data-'+target[0]+'="'+target[1]+'"]');
 if(active&&n&&!n.disabled)n.focus({preventScroll:true});
});
el('chapterlist').innerHTML=chapters.map(t=>'<button data-ch="'+t.ch+'"><span>'+num(t.ch)+'</span>'+safe(t.short)+'</button>').join('');
el('chapterlist').addEventListener('click',e=>{const b=e.target.closest('button');if(b)render(+b.dataset.ch)});
el('localnav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)chapterJump(+b.dataset.sec)});
all('[data-mode]').forEach(b=>b.onclick=()=>switchMode(b.dataset.mode));
el('query').addEventListener('input',e=>search(e.target.value));
el('query').addEventListener('keydown',e=>{if(!e.isComposing&&e.keyCode!==229&&e.key==='Enter'&&el('query').value.trim())searchHit(document.querySelector('.hit'))});
el('results').addEventListener('click',e=>searchHit(e.target.closest('.hit')));
el('prev').onclick=()=>render(ch-1);el('next').onclick=()=>render((ch+1)%17);
el('menu').onclick=()=>menu(!document.body.classList.contains('open'));
el('closemenu').onclick=el('veil').onclick=()=>menu(false);
el('saveMid').onclick=el('bookmark').onclick=el('here').onclick=saveMark;
el('readmark').onclick=()=>{if(mark){if(mark.extra)[demoRound,demoAdd,unitDelta,t260,peekStage]=mark.extra;render(mark.ch,mark.mode);goBack(mark.loc);logScroll()}};
function scale(delta){const a=keepLocation();let x=cap(parseInt(getComputedStyle(document.documentElement).getPropertyValue('--font'))+delta,15,26);document.documentElement.style.setProperty('--font',x+'px');el('grow').disabled=x===26;el('shrink').disabled=x===15;
 try{localStorage.setItem(storeKey+':size',String(x))}catch{}
 goBack(a);logScroll()}
el('grow').onclick=()=>scale(1);el('shrink').onclick=()=>scale(-1);
window.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
window.addEventListener('resize',()=>{if(innerWidth>950)menu(false);logScroll()});window.addEventListener('scroll',logScroll,{passive:true});window.addEventListener('hashchange',hash);
try{
 const size=Number(localStorage.getItem(storeKey+':size'));
 if(Number.isInteger(size)&&size>=15&&size<=26){
  document.documentElement.style.setProperty('--font',size+'px');
  el('grow').disabled=size===26;el('shrink').disabled=size===15
 }
}catch{}
displayMark();hash();
