'use strict'
const byId=id=>document.getElementById(id)
const lamp=byId('lamp')
lamp.onclick=()=>{
 const on=lamp.getAttribute('aria-checked')!=='true'
 lamp.setAttribute('aria-checked',String(on))
 byId('signal').textContent=on?'灯亮，记作 1':'灯灭，记作 0'
 lamp.querySelector('.switchHint').textContent=on?'再按一次就能关灯':'再按一次就能开灯'
}

const pad=n=>String(n).padStart(2,'0')
const formatTime=t=>[Math.floor(t/3600),Math.floor(t%3600/60),Math.floor(t%60)].map(pad).join(':')
function node(tag,txt){
 const el=document.createElement(tag)
 if(txt!=null)el.textContent=txt
 return el
}
const finder=byId('finder'),query=byId('query'),hits=byId('hits'),statusLine=byId('status')
let transcript,loading
function fetchText(){
 if(transcript||loading)return
 loading=true
 statusLine.textContent='正在打开讲稿…'
 const script=node('script')
 script.src='assets/lesson.js'
 script.onload=()=>{transcript=pack;loading=false;searchText()}
 script.onerror=()=>{
  loading=false;statusLine.textContent='讲稿暂时没有加载成功。请重新打开搜索，或直接读讲稿。'
  script.remove()
 }
 document.head.append(script)
}
function result(index,offset,len){
 const [t,ch,words]=transcript.rows[index]
 const entry=node('article'),video=node('a'),book=node('a','读这一段 →')
 video.href='watch.html#t='+t
 const heading=node('b',transcript.chapters[ch][1])
 heading.append(node('time',formatTime(t)))
 const left=Math.max(0,offset-26),right=offset+len+54
 video.append(heading,(left>0?'…':'')+words.slice(left,offset),node('mark',words.slice(offset,offset+len)),words.slice(offset+len,right)+(words.length>right?'…':''))
 book.href='read.html#c'+pad(ch)+'-talk-p'+index
 entry.append(video,book)
 return entry
}
function searchText(){
 if(!transcript)return
 const q=query.value.trim().toLocaleLowerCase()
 hits.replaceChildren()
 if(!q){statusLine.textContent='查找 625 段讲解。选择一条结果就能跳到对应视频。';return}
 const matches=[]
 for(const [index,row] of transcript.rows.entries()){
  const offset=row[2].toLocaleLowerCase().indexOf(q)
  if(offset>=0)matches.push([index,offset])
 }
 statusLine.textContent=matches.length?'找到 '+matches.length+' 段讲解。点正文看视频，也可以读这一段。':'没有搜到。试着缩短关键词，或把数字换成汉字。'
 let cursor=0
 const more=node('button','显示更多结果')
 more.id='more'
 function appendPage(){
  more.remove()
  const end=Math.min(cursor+20,matches.length)
  for(;cursor<end;cursor++)hits.append(result(...matches[cursor],q.length))
  if(cursor<matches.length)hits.append(more)
 }
 more.onclick=appendPage;appendPage()
}
function find(){
 if(!finder.open)finder.showModal()
 fetchText();query.focus();query.select()
}
if(typeof finder.showModal==='function'){
 byId('search').hidden=false
 byId('search').onclick=find
 byId('close').onclick=()=>finder.close()
 finder.onclick=e=>{
  if(e.target!==finder)return
  const pos=finder.getBoundingClientRect()
  if(e.clientX<pos.left||e.clientX>pos.right||e.clientY<pos.top||e.clientY>pos.bottom)finder.close()
 }
 query.oninput=searchText
 query.onkeydown=e=>{
  if(e.isComposing)return
  if(e.key==='Enter')hits.querySelector('a')?.click()
  if(e.key==='Escape'){e.preventDefault();finder.close()}
 }
 document.addEventListener('keydown',e=>{
  if(!finder.open&&e.key==='/'&&!e.isComposing&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();find()}
 })
 document.querySelectorAll('.keys button').forEach(btn=>{
  btn.onclick=()=>{query.value=btn.textContent;searchText();query.focus()}
 })
}

function updateProgress(){
 const read=name=>{try{return localStorage.getItem('apple-class-1:'+name)}catch{return null}}
 const chapters=Array.from(document.querySelectorAll('.chapter'))
 let done=0
 for(const item of chapters){
  const finished=read('done'+item.dataset.index)==='1'
  item.querySelector('.ticked').hidden=!finished
  if(finished)done++
 }
 byId('completed').textContent='已学完 '+done+' / '+chapters.length+' 节'
 document.querySelector('progress').value=done
 const seconds=Number(read('seek'))
 const resume=seconds>10&&seconds<9221.4-4
 const start=byId('start'),listen=byId('listen')
 start.href='watch.html#t='+(resume?seconds.toFixed(2):'0')
 start.querySelector('span').textContent=resume?'继续学习':'开始学习'
 listen.href='watch.html?listen=1'+(resume?'#t='+seconds.toFixed(2):'')
 document.querySelector('.listenLink').href=listen.href
 const description=byId('resumeInfo')
 if(resume){
  const prev=chapters.filter(c=>Number(c.dataset.start)<=seconds).pop()
  description.textContent='上次学到 '+formatTime(seconds)+'　'+prev.querySelector('b').textContent
 }
 description.hidden=!resume
}
updateProgress()
window.addEventListener('pageshow',updateProgress)
window.addEventListener('storage',updateProgress)

const phone=byId('phone')
if(typeof phone.showModal==='function'){
 byId('qrLink').onclick=e=>{e.preventDefault();phone.showModal()}
 byId('closePhone').onclick=()=>phone.close()
}
