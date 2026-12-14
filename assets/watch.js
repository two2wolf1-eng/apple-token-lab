'use strict'

const {chapters:C,rows:R,focus:F}=pack,$=q=>document.querySelector(q),v=$('#movie'),nav=$('#nav'),query=$('#query')
const pad=n=>String(n).padStart(2,'0'),stamp=t=>[Math.floor(t/3600),Math.floor(t%3600/60),Math.floor(t%60)].map(pad).join(':')
const key='apple-class-1:', get=(s)=>{try{return localStorage.getItem(key+s)}catch(e){return null}},put=(s,z)=>{try{localStorage.setItem(key+s,z)}catch(e){}}
let ch=-1,ri=-1,tab='chapters',lastStore=-1,lastMark=null,recent=Number(get('seek'))||0,typing=false
const params=new URLSearchParams(location.search)
const listenOnly=params.get('listen')==='1'
const highDefinition=params.get('hd')==='1'&&!listenOnly
let playedHere=false,networkTimer
const targetTime=()=>pending?.t??(v.currentTime||0)
const tLink=/^#t=(\d+(?:\.\d+)?)$/.exec(location.hash)
const bounded=t=>Math.max(0,Math.min(Number(t)||0,pack.duration-.5))
const requested=bounded(tLink?tLink[1]:0)
let pending=tLink?{t:requested,play:false}:null
let engine=null,loadingTimer,noticeTimer
const tagLink=t=>'watch.html'+(listenOnly?'?listen=1':highDefinition?'?hd=1':'')+'#t='+Number(t).toFixed(2)
function notice(msg){
 $('#notice').textContent=msg;clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>{$('#notice').textContent=''},5000)
}
function checkpoint(){
 const active=get('done'+ch)==='1'
 $('#manualMark').textContent=active?'✓ 本章已学完':'标记本章学完'
 $('#manualMark').setAttribute('aria-pressed',String(active))
}
function updateLinks(){
 const point='read.html#c'+pad(ch)+'-talk-p'+ri
 $('#read').href=point;$('#readInstead').href=point;$('#bookTop').href=point
 $('#labTop').href=$('#labHere').href='lab.html#'+(ch<7?'unicode':ch<12?'bpe':'weights')
 $('#labHere').textContent=(ch<7?'拆解 UTF-8':ch<12?'动手合并字节':'在千问里查编号')+' ↗'
 $('#audioTitle').textContent=C[ch][1]
 $('#audioText').textContent=R[ri][3]
 checkpoint()
}
function showModeTime(t){
 const point='#t='+Math.max(0,t).toFixed(2)
 $('#lightVideo').href=$('#lighter').href='watch.html'+point
 $('#hdVideo').href='watch.html?hd=1'+point
 $('#listen').href='watch.html'+(listenOnly?'':'?listen=1')+'#t='+Math.max(0,t).toFixed(2)
}
function startPlaying(){
 if(pending)pending.play=true
 if(!v.getAttribute('src')&&!v.srcObject&&v.readyState<1){
  if(!pending)pending={t:requested,play:true}
  $('#loadingHint').textContent='准备好后将自动播放'
  return
 }
 if(v.ended){v.currentTime=0}
 v.play().catch(e=>{if(e.name!=='AbortError')notice('轻点播放按钮继续。')})
}
function ready(){
 clearTimeout(networkTimer);clearTimeout(loadingTimer);$('#loading').hidden=true;$('#fail').hidden=true;setPlay()
}
function onFailure(reason){
 clearTimeout(networkTimer);clearTimeout(loadingTimer);$('#loading').hidden=true;$('#startFilm').hidden=true
 $('#fail').hidden=false
 if(typeof reason==='string')$('#failText').textContent=reason
}

function before(arr,k){let a=0,b=arr.length-1;while(a<b){let m=(a+b+1)>>1;if(arr[m][0]<=k+.0005)a=m;else b=m-1}return a}
function ensure(current){if(!current||query.value.trim())return
 const diff=current.getBoundingClientRect().top-nav.getBoundingClientRect().top
 if(diff<0||diff+current.offsetHeight>nav.clientHeight) nav.scrollTop+=diff-nav.clientHeight*.34
}
function mark(need){
 const cur=nav.querySelector('[data-key="'+((tab==='chapters'&&!query.value.trim())?'c'+ch:'r'+ri)+'"]')
 if(lastMark&&lastMark!==cur){lastMark.removeAttribute('aria-current');lastMark.classList.remove('current')}
 if(cur){cur.classList.add('current');cur.setAttribute('aria-current','true');if(need)ensure(cur)}
 lastMark=cur
}
function sync(force=false){
 const t=targetTime(),idx=before(R,t),j=before(C,t),changed=ch!==j
 if(force||idx!==ri||changed){
  ri=idx;ch=j;$('#spoken').textContent=R[ri][2];$('#now').textContent=C[ch][1]
  $('#prev').disabled=ri===0;$('#next').disabled=ri===R.length-1
  $('#source').textContent='第 '+(ri+1)+' 段，共 '+R.length+' 段　·　'+R[ri][3]
  updateLinks()
  if(changed&&tab==='text'&&!query.value.trim())list()
  mark(force||(tab==='chapters'?changed:tab==='text'))
 }
 $('#time').textContent=stamp(t);setProgress(t);showModeTime(t)
 if(!v.paused&&!v.seeking&&t>0&&Math.floor(t/3)!==lastStore){lastStore=Math.floor(t/3);put('seek',String(t))}
}
function go(t,play=true){
 t=bounded(t);$('#resume').hidden=true
 if(v.readyState<1){
  pending={t,play};sync(true)
  if(engine&&Math.abs(t-engine.startPosition)>1){engine.stopLoad();engine.startLoad(t)}
  if(play)startPlaying()
  return
 }
 v.currentTime=t
 sync(true);if(play||v.readyState>1)put('seek',String(t))
 if(play)startPlaying()
}
function tiny(tag,cls,text){let e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function row(key,t){let el=tiny('button','navRow');el.dataset.key=key;el.dataset.time=t
 el.addEventListener('click',()=>{go(t);if(matchMedia('(max-width:885px)').matches){document.querySelector('.stage').scrollIntoView({block:'start'})}})
 return el}
function addclip(el,idx,q=''){
 let item=R[idx],text=item[2];el.classList.add('result')
 let head=tiny('span','resultHead');head.append(tiny('span',null,C[item[1]][1]),tiny('time',null,stamp(item[0])));el.append(head)
 let k=q?text.toLocaleLowerCase().indexOf(q.toLocaleLowerCase()):-1
 if(k<0)el.append(document.createTextNode(text))
 else{
  const start=Math.max(0,k-22),end=Math.min(text.length,k+q.length+48)
  el.append(document.createTextNode((start?'…':'')+text.slice(start,k)),tiny('mark',null,text.slice(k,k+q.length)),document.createTextNode(text.slice(k+q.length,end)+(end<text.length?'…':'')))
 }
}
function list(){
 let frag=document.createDocumentFragment(),q=query.value.trim(),count=0
 $('#clear').hidden=!q
 for(const btn of document.querySelectorAll('[data-tab]'))btn.setAttribute('aria-pressed',String(!q&&btn.dataset.tab===tab))
 if(q||tab==='text'){
  R.forEach((r,i)=>{
   if(q?!r[2].toLocaleLowerCase().includes(q.toLocaleLowerCase()):r[1]!==Math.max(ch,0))return
   let el=row('r'+i,r[0]);addclip(el,i,q);frag.append(el);count++
  })
 }else if(tab==='chapters'){
  C.forEach((c,i)=>{
   let el=row('c'+i,c[0]);el.append(tiny('span','idx',i===0?'引':pad(i)),tiny('span','nTitle',c[2]),tiny('time',null,stamp(c[0])));frag.append(el);count++
  })
 }else{
  F.forEach(([i,z])=>{let r=R[i],el=row('r'+i,r[0]);el.append(tiny('span','idx',pad(r[1])),tiny('span','nTitle',z),tiny('time',null,stamp(r[0])));frag.append(el);count++})
 }
 if(!count)frag.append(tiny('p','empty','讲稿里没有这个写法。可以试试短一点的词，或把阿拉伯数字换成汉字。'))
 nav.replaceChildren(frag);nav.scrollTop=0;$('#count').textContent=q?count+' 段':tab==='chapters'?'开场 + 16 章':tab==='text'?count+' 段':count+' 处'
 mark(true)
}
const toggle=()=>v.paused?startPlaying():v.pause()
$('#speed').onchange=()=>{v.playbackRate=Number($('#speed').value);put('speed',$('#speed').value)}
$('#back').onclick=()=>go(targetTime()-10,!v.paused);$('#forth').onclick=()=>go(targetTime()+10,!v.paused)
$('#repeat').onclick=()=>go(R[ri][0]);$('#prev').onclick=()=>go(R[Math.max(0,ri-1)][0]);$('#next').onclick=()=>go(R[Math.min(R.length-1,ri+1)][0])
function resume(){let r=$('#resume');if(recent>10&&recent<pack.duration-4){r.hidden=false;r.textContent='续看 '+stamp(recent);r.onclick=()=>go(recent)}}
const player=$('#viewer'),scrub=$('#scrub'),volume=$('#volume'),timeTip=$('#hoverTime')
function setProgress(t){
 scrub.value=t; scrub.style.setProperty('--fill',100*t/pack.duration+'%')
 scrub.setAttribute('aria-valuetext',stamp(t)+'，'+C[Math.max(ch,0)][1])
}
function setSound(){
 let silent=v.muted||v.volume<.001
 $('#soundIcon').style.display=silent?'none':''
 $('#muteIcon').style.display=silent?'':'none'
 $('#mute').setAttribute('aria-label',silent?'恢复声音':'静音')
 volume.value=silent?0:v.volume
 volume.style.setProperty('--fill',100*Number(volume.value)+'%')
 volume.setAttribute('aria-valuetext',Math.round(Number(volume.value)*100)+'%')
}
function setPlay(){
 const off=v.paused||v.ended
 $('#startFilm').hidden=(!off||(playedHere&&v.currentTime>.3)||listenOnly||!$('#fail').hidden)
 $('#playIcon').style.display=off?'':'none';$('#pauseIcon').style.display=off?'none':''
 $('#playPause').setAttribute('aria-label',off?'播放':'暂停')
}
function setFull(){
 const active=document.fullscreenElement===player
 $('#fullIcon').setAttribute('d',active?'M8 4v5H3M21 9h-5V4M16 20v-5h5M3 15h5v5':'M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5')
 $('#full').setAttribute('aria-label',active?'退出全屏':'全屏')
 $('#full').title=active?'退出全屏':'全屏'
}
async function expand(){
 if(document.fullscreenElement===player){await document.exitFullscreen().catch(()=>{});return}
 if(player.requestFullscreen&&document.fullscreenEnabled){
  try{await player.requestFullscreen();return}catch(e){}
 }
 if(v.webkitEnterFullscreen){v.webkitEnterFullscreen();return}
 if(v.requestFullscreen)try{v.controls=true;await v.requestFullscreen()}catch(e){v.controls=false}
}
function controls(){
 if(player.classList.contains('enhanced'))return
 scrub.max=pack.duration
 $('#totalPlay').textContent=stamp(pack.duration)
 C.slice(1).forEach(([t])=>{const n=tiny('i');n.style.left=(100*t/pack.duration)+'%';$('#ticks').append(n)})
 $('#playPause').onclick=toggle
 v.addEventListener('click',toggle)
 v.addEventListener('dblclick',expand)
 v.addEventListener('play',setPlay);v.addEventListener('pause',setPlay);v.addEventListener('ended',setPlay)
 $('#mute').onclick=()=>{if(v.volume===0){v.volume=.65;v.muted=false}else v.muted=!v.muted;setSound()}
 volume.oninput=()=>{v.muted=false;v.volume=+volume.value;setSound()}
 v.addEventListener('volumechange',setSound)
 scrub.oninput=()=>go(+scrub.value,!v.paused)
 scrub.onkeydown=e=>{
  if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End'].includes(e.key)){
   e.preventDefault()
   const at=e.key==='Home'?0:e.key==='End'?pack.duration-1:v.currentTime+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)*(e.shiftKey?60:10)
   go(at,!v.paused)
  }
 }
 scrub.onpointermove=e=>{
  if(e.pointerType!=='mouse'||matchMedia('(max-width:640px)').matches)return
  const r=scrub.getBoundingClientRect(),offset=Math.max(0,Math.min(r.width,e.clientX-r.left)),at=Math.max(0,Math.min(1,(offset-6)/(r.width-12)))*pack.duration
  timeTip.textContent=stamp(at)+'　'+C[before(C,at)][1];timeTip.hidden=false
  const p=player.getBoundingClientRect()
  timeTip.style.left=Math.round(Math.max(p.left+7-r.left,Math.min(offset-timeTip.offsetWidth/2,p.right-7-r.left-timeTip.offsetWidth)))+'px'
 }
 scrub.onpointerleave=()=>timeTip.hidden=true
 $('#full').onclick=expand
 if(!(player.requestFullscreen&&document.fullscreenEnabled)&&!v.webkitEnterFullscreen&&!v.requestFullscreen)$('#full').hidden=true
 document.addEventListener('fullscreenchange',()=>{setFull();if(document.fullscreenElement!==v)v.controls=false})
 setProgress(v.currentTime);setPlay();setSound();setFull()
 player.classList.add('enhanced');$('#transport').hidden=false;v.controls=false
}
function timeFromLink(){
 const match=/^#t=(\d+(?:\.\d+)?)$/.exec(location.hash)
 if(!match)return false
 go(Number(match[1]),false);return true
}
window.addEventListener('hashchange',timeFromLink)
function boot(){
 $('#fail').hidden=true
 controls()
 const action=pending;pending=null
 if(action){go(action.t,action.play)}else if(!timeFromLink())resume()
 let choice=get('speed');if(Array.from($('#speed').options).some(n=>n.value===choice)){$('#speed').value=choice;v.playbackRate=Number(choice)}
 sync(true)
}
v.addEventListener('error',onFailure);v.addEventListener('loadedmetadata',boot);v.addEventListener('timeupdate',()=>sync());v.addEventListener('seeked',()=>{sync(true);setPlay();if(v.readyState>=2)ready()})
v.addEventListener('play',()=>$('#resume').hidden=true);v.addEventListener('pause',()=>{if(v.currentTime>0)put('seek',String(v.currentTime))})
v.addEventListener('ended',()=>{put('seek','0');recent=0;notice('课程播放完毕，可回到目录选择其他章节。')});window.addEventListener('pagehide',()=>{if(v.currentTime>2&&!v.ended)put('seek',String(v.currentTime))})
query.oninput=()=>{if(!typing)list()};query.oncompositionstart=()=>typing=true;query.oncompositionend=()=>{typing=false;list()}
query.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){nav.querySelector('button')?.click();query.blur()}if(e.key==='Escape'){query.value='';query.blur();list()}}
$('#clear').onclick=()=>{query.value='';list();query.focus()}
document.querySelectorAll('[data-tab]').forEach(btn=>btn.onclick=()=>{tab=btn.dataset.tab;query.value='';list()})
document.querySelectorAll('[data-q]').forEach(btn=>btn.onclick=()=>{query.value=btn.dataset.q;list()})
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey||['INPUT','SELECT','VIDEO','TEXTAREA'].includes(e.target.tagName))return
 if(e.key==='/'){e.preventDefault();query.focus();query.select();return}
 if(['BUTTON','A'].includes(e.target.tagName)&&e.key===' ')return
 if(e.key===' '){e.preventDefault();toggle()}else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(targetTime()+(e.key==='ArrowRight'?10:-10),!v.paused)}
})
$('#share').onclick=async()=>{
 const link=new URL(tagLink(targetTime()),location.href).href
 try{await navigator.clipboard.writeText(link);notice('已复制 '+stamp(v.currentTime)+' 的课程链接。')}
 catch{window.prompt('复制这个时间点的链接',link)}
}
$('#manualMark').onclick=()=>{
 const was=get('done'+ch)==='1'
 put('done'+ch,was?'0':'1');checkpoint()
 if((get('done'+ch)==='1')===was)notice('本浏览器没有保存权限，无法记录进度。')
 else notice(was?'已取消这一章的标记。':'已在本浏览器记录。回到课程目录可查看进度。')
}
$('#startFilm').onclick=startPlaying
$('#listenCard').onclick=toggle
$('#retry').onclick=()=>{
 try{history.replaceState({},'',tagLink(targetTime()))}catch{}
 location.reload()
}
v.addEventListener('canplay',ready)
v.addEventListener('playing',()=>{playedHere=true;ready()})
v.addEventListener('waiting',()=>{
 if(v.paused||!$('#fail').hidden)return
 clearTimeout(loadingTimer)
 loadingTimer=setTimeout(()=>{if(v.readyState<3&&!v.paused&&$('#fail').hidden){$('#loadingHint').textContent='正在缓冲';$('#loading').hidden=false}},650)
})
function setupStream(){
 const src=listenOnly?'media/audio.m3u8':highDefinition?'media/stream.m3u8':'mobile/lesson.m3u8'
 $('#qualities').hidden=listenOnly
 $('#lighter').hidden=!highDefinition
 $(highDefinition?'#hdVideo':'#lightVideo').setAttribute('aria-current','true')
 networkTimer=setTimeout(()=>{
  if(v.readyState>=2||!$('#fail').hidden)return
  $('#loadingHint').textContent=highDefinition?'高清加载较慢，可切换流畅版':'网络较慢，可先阅读下方讲稿'
 },9000)
 if(listenOnly){
  document.body.classList.add('audioOnly')
  $('#listenCard').hidden=false;$('#listen').textContent='切回视频'
  $('#full').hidden=true
  document.title='随身听 · 从一盏灯到“苹果”'
 }
 $('#listen').title=listenOnly?'从当前位置继续看视频':'只加载声音，保留播放进度'
 const native=v.canPlayType('application/vnd.apple.mpegurl')
 if(native&&(/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.vendor==='Apple Computer, Inc.')){
  v.src=src;return
 }
 function attach(){
 if(window.Hls&&Hls.isSupported()){
  engine=new Hls({startPosition:targetTime(),capLevelToPlayerSize:true,backBufferLength:45,maxBufferLength:36,maxMaxBufferLength:60,maxBufferSize:5*1000*1000,enableWorker:true})
  let mediaRecovery=false
  engine.on(Hls.Events.ERROR,(ev,d)=>{
   if(!d.fatal)return
   if(d.type===Hls.ErrorTypes.MEDIA_ERROR&&!mediaRecovery){
    mediaRecovery=true;engine.recoverMediaError();return
   }
   onFailure()
  })
  engine.loadSource(src);engine.attachMedia(v)
 }else if(native)v.src=src
 else onFailure('当前浏览器无法播放分段视频。请换用新版 Chrome、Edge 或 Safari，也可以直接阅读讲稿。')
 }
 const script=document.createElement('script')
 script.src='assets/hls.min.js'
 script.onload=attach
 script.onerror=()=>{if(native)v.src=src;else onFailure('播放器暂时没有加载成功，可以重试或阅读这一段讲稿。')}
 document.head.append(script)
}
list();sync(true)
controls()
setupStream()

