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
const courseTracks={"lite":{"init":"AAAAHGZ0eXBpc281AAACAGlzbzVpc282bXA0MQAABUVtb292AAAAbG12aGQAAAAAAAAAAAAAAAAAAF3AAAAAAAABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAACOXRyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAADwAAAAhwAAAAAADBlZHRzAAAAKGVsc3QAAAAAAAAAAgAACWD/////AAEAAAAAAAAAAAQAAAEAAAAAAaVtZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAACgAAAAAAFXEAAAAAAAtaGRscgAAAAAAAAAAdmlkZQAAAAAAAAAAAAAAAFZpZGVvSGFuZGxlcgAAAAFQbWluZgAAABR2bWhkAAAAAQAAAAAAAAAAAAAAJGRpbmYAAAAcZHJlZgAAAAAAAAABAAAADHVybCAAAAABAAABEHN0YmwAAADEc3RzZAAAAAAAAAABAAAAtGF2YzEAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAADwAIcAEgAAABIAAAAAAAAAAEUTGF2YzYzLjEuMTAxIGxpYngyNjQAAAAAAAAAAAAAAAAY//8AAAA3YXZjQwFkAB//4QAbZ2QAH6zsDwEX7moCAgKAAAADAIAAAAoHjBicAQAFaOrlLIv9+PgAAAAAE2NvbHJuY2x4AAEAAQABAAAAABRidHJ0AABpeAACNmgAAAAAAAAAEHN0dHMAAAAAAAAAAAAAABBzdHNjAAAAAAAAAAAAAAAUc3RzegAAAAAAAAAAAAAAAAAAABBzdGNvAAAAAAAAAAAAAAHvdHJhawAAAFx0a2hkAAAAAwAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAABAQAAAAABAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAMGVkdHMAAAAoZWxzdAAAAAAAAAACAAAFYP////8AAQAAAAAAAAAAAAAAAQAAAAABW21kaWEAAAAgbWRoZAAAAAAAAAAAAAAAAAAAXcAAAAAAVcQAAAAAAC1oZGxyAAAAAAAAAABzb3VuAAAAAAAAAAAAAAAAU291bmRIYW5kbGVyAAAAAQZtaW5mAAAAEHNtaGQAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAMpzdGJsAAAAfnN0c2QAAAAAAAAAAQAAAG5tcDRhAAAAAAAAAAEAAAAAAAAAAAABABAAAAAAXcAAAAAAADZlc2RzAAAAAAOAgIAlAAIABICAgBdAFQAAAAAAq+AAAKvgBYCAgAUTCFblAAaAgIABAgAAABRidHJ0AAAAAAAAq+AAAKvgAAAAEHN0dHMAAAAAAAAAAAAAABBzdHNjAAAAAAAAAAAAAAAUc3RzegAAAAAAAAAAAAAAAAAAABBzdGNvAAAAAAAAAAAAAABIbXZleAAAACB0cmV4AAAAAAAAAAEAAAABAAAAAAAAAAAAAAAAAAAAIHRyZXgAAAAAAAAAAgAAAAEAAAAAAAAAAAAAAAAAAABhdWR0YQAAAFltZXRhAAAAAAAAACFoZGxyAAAAAAAAAABtZGlyYXBwbAAAAAAAAAAAAAAAACxpbHN0AAAAJKl0b28AAAAcZGF0YQAAAAEAAAAATGF2ZjYzLjEuMTAx","mime":"video/mp4; codecs=\"avc1.64001f, mp4a.40.2\"","base":"mobile/av-","shift":-0.1,"count":1537,"step":6},"hd":{"init":"AAAAHGZ0eXBpc281AAACAGlzbzVpc282bXA0MQAAAzhtb292AAAAbG12aGQAAAAAAAAAAAAAAAAAAGGoAAAAAAABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAACO3RyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAHgAAABDgAAAAAADBlZHRzAAAAKGVsc3QAAAAAAAAAAgAAB9D/////AAEAAAAAAAAAAAfQAAEAAAAAAadtZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAAGGoAAAAAFXEAAAAAAAtaGRscgAAAAAAAAAAdmlkZQAAAAAAAAAAAAAAAFZpZGVvSGFuZGxlcgAAAAFSbWluZgAAABR2bWhkAAAAAQAAAAAAAAAAAAAAJGRpbmYAAAAcZHJlZgAAAAAAAAABAAAADHVybCAAAAABAAABEnN0YmwAAADGc3RzZAAAAAAAAAABAAAAtmF2YzEAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAHgAQ4AEgAAABIAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAY//8AAAA5YXZjQwFkACj/4QAdZ2QAKKzZQHgCJ+WagICAoAAAAwAgAAAGQeMGMsABAAVo6+C/LP34+AAAAAATY29scm5jbHgAAQABAAEAAAAAFGJ0cnQAAAAAAAPCGgADwhoAAAAQc3R0cwAAAAAAAAAAAAAAEHN0c2MAAAAAAAAAAAAAABRzdHN6AAAAAAAAAAAAAAAAAAAAEHN0Y28AAAAAAAAAAAAAAChtdmV4AAAAIHRyZXgAAAAAAAAAAQAAAAEAAAAAAAAAAAAAAAAAAABhdWR0YQAAAFltZXRhAAAAAAAAACFoZGxyAAAAAAAAAABtZGlyYXBwbAAAAAAAAAAAAAAAACxpbHN0AAAAJKl0b28AAAAcZGF0YQAAAAEAAAAATGF2ZjYzLjEuMTAx","mime":"video/mp4; codecs=\"avc1.640028\"","base":"media/video-","shift":-0.08,"count":513,"starts":[0,18000,41600,59600,77600,95600,113600,131600,147040,165040,183040,199240,219600,237600,255600,273600,291600,309600,327600,345600,363600,380760,398760,419480,437480,455160,473160,491160,509160,527160,545160,563160,581160,599160,613520,631520,653720,669120,687120,705120,720280,738280,756280,778000,796000,814000,829600,847600,865600,883600,901600,919600,937600,957920,975920,993920,1009280,1031680,1049680,1067600,1082800,1100800,1118480,1136480,1154480,1173200,1191200,1209200,1227200,1243240,1260840,1278840,1296840,1314840,1332840,1350840,1368840,1386840,1404440,1423600,1441600,1459600,1476520,1494520,1512520,1531000,1549480,1567480,1589440,1607440,1625440,1643440,1661440,1679440,1695240,1713240,1730320,1748320,1768320,1782160,1800160,1822680,1840680,1858680,1874960,1892960,1910400,1928400,1944720,1962720,1980720,1998720,2016720,2034720,2054840,2072840,2092880,2108200,2125520,2143520,2161520,2179520,2197520,2215520,2233520,2251520,2272680,2290680,2308680,2326680,2344680,2359600,2377600,2395600,2413600,2431600,2449600,2467600,2485600,2503600,2521600,2540560,2558560,2576560,2596040,2614040,2632040,2650040,2668040,2686040,2704040,2718680,2736680,2754680,2776520,2792120,2810880,2828880,2846880,2864880,2881320,2899320,2917320,2934680,2957960,2975960,2991320,3009320,3027320,3045320,3063320,3079840,3097400,3115400,3137600,3155600,3173600,3191600,3205240,3223240,3241240,3259120,3276880,3294880,3312880,3334000,3348320,3368200,3385200,3403200,3420720,3438720,3456720,3474720,3495160,3510360,3528360,3546360,3564360,3582360,3604040,3620560,3638560,3656560,3677080,3695080,3712440,3729000,3747000,3762280,3780280,3799680,3817680,3835680,3853680,3871680,3889680,3907680,3925680,3947120,3965120,3983120,3998440,4016440,4034440,4052440,4068440,4086440,4106000,4122040,4140040,4158040,4176040,4197840,4215840,4233840,4251840,4269840,4287840,4302040,4320040,4338040,4357760,4374160,4392160,4410160,4433880,4451880,4468000,4486000,4503080,4521080,4539080,4557040,4575040,4593040,4610320,4628320,4646320,4664320,4682320,4700320,4718320,4736320,4757480,4775480,4793480,4811480,4829480,4843560,4860480,4880280,4898280,4919760,4937760,4954360,4970440,4988440,5006440,5024440,5042120,5060120,5078120,5099360,5117360,5135360,5153360,5171360,5189360,5207200,5225200,5241720,5258960,5276920,5294920,5312920,5330920,5346480,5364480,5382480,5400480,5422040,5439520,5457520,5475520,5493520,5511160,5529160,5547160,5565160,5585360,5601080,5619080,5637080,5655080,5673080,5691080,5709080,5726120,5744120,5762120,5780120,5797200,5815200,5833200,5851200,5869200,5887200,5905200,5927960,5945960,5963960,5978040,5996040,6014040,6032040,6049960,6067960,6086520,6104520,6122520,6140520,6158520,6175120,6194360,6212360,6230360,6248360,6266360,6284360,6302360,6322440,6340440,6357480,6375160,6392320,6410320,6428320,6446320,6464320,6482320,6500320,6518320,6536320,6554320,6572320,6590320,6610120,6628120,6646120,6664120,6682120,6700120,6718120,6736120,6754120,6772120,6790120,6808120,6826120,6842840,6860840,6878840,6899960,6917960,6935960,6953960,6971080,6989080,7007080,7025080,7039800,7057800,7077960,7095960,7113960,7129320,7147320,7165320,7183320,7201320,7219320,7237320,7255320,7273320,7291320,7309320,7327320,7345320,7363320,7381320,7402960,7420960,7438960,7456960,7474720,7492720,7510720,7528720,7546720,7564720,7579640,7597640,7619920,7637920,7653920,7671920,7689920,7707920,7726680,7744680,7762680,7780680,7798680,7814480,7832480,7850480,7868480,7886480,7904480,7923600,7941600,7959600,7977600,7995600,8013600,8033240,8051240,8067320,8085320,8103320,8121320,8141600,8158840,8176840,8194840,8212840,8230840,8248840,8266840,8284840,8300160,8318160,8336160,8357080,8375080,8393080,8411080,8429080,8447080,8465080,8483080,8501080,8519080,8537080,8555080,8573080,8591080,8607360,8625360,8643360,8659120,8677120,8694000,8712000,8730000,8748000,8768680,8786680,8804680,8822680,8840680,8858680,8877120,8895120,8911280,8932080,8950080,8968880,8986880,9004880,9022880,9039520,9057520,9075520,9095120,9113120,9131120,9149120,9167120,9181760,9199760,9221120],"sizes":[907719,681211,391788,525005,503937,652267,487439,518715,536585,469154,525250,1240832,633303,538369,535009,489072,437973,520337,465885,578513,562414,521337,442163,696122,459925,476396,412842,620557,474143,476229,393046,413615,572452,674098,495071,822559,361622,496091,461510,537245,366971,374652,493422,476200,399649,364188,364774,447330,386405,438696,415086,410091,560571,547583,426207,469165,675099,529060,582890,497795,534381,504354,578476,535469,856170,431457,559707,399488,433842,511544,453523,458050,460733,392089,358382,408610,451375,459653,441371,372529,570834,619990,472280,322645,647234,687841,512819,584338,526203,437145,457601,391783,499928,442556,485720,521739,516773,616532,445270,418508,493084,388302,398788,375978,378797,395873,456265,582917,525780,437355,397562,414683,427817,631996,556000,497065,757420,621061,600913,459342,461470,409737,520696,463531,466247,717172,412525,545619,379205,394391,372237,476280,510601,383893,498287,390797,488770,426918,430425,369666,600574,619468,526051,690588,502996,578964,431374,458119,422722,463197,429563,359903,518128,534338,512167,743822,390693,452247,559651,397562,963335,488978,523925,1233270,591040,792929,731598,556094,532112,492538,405466,439444,425342,692847,585933,467898,397412,369156,483234,460868,436917,471181,454316,377839,443287,330518,443108,396130,430781,523264,556154,397496,505183,562333,390324,376214,398992,437963,478960,453923,594703,654350,575448,566052,613029,678883,792803,560172,522461,681704,722539,670518,535505,542742,511431,458781,502083,396527,607341,680652,478817,1016323,1018449,648775,517338,593484,465026,887067,542651,574984,523806,584326,677944,455908,436803,619117,526770,527843,647250,766022,514769,720656,571842,524463,552293,714198,565505,572646,575528,583887,497866,477057,675757,423992,493626,408944,583818,568696,572963,649119,757005,618798,568498,934717,440894,473724,471085,405439,438781,451706,770354,521834,615559,529607,522279,468311,371432,420248,328306,777381,611120,492926,709106,508231,433639,504016,569889,459071,720956,586197,571763,365800,827774,539279,513753,583204,552096,552793,504759,511748,536058,466143,382311,346341,391515,413852,606860,442129,435713,546808,542063,609944,714002,617517,792263,508060,577670,436451,564765,542755,891854,685708,933911,693259,436851,510657,704370,677481,685329,535226,465411,512769,328566,409143,448386,427062,645468,786923,657767,877028,558879,955303,794317,765151,531890,390174,423316,537407,467251,588905,581077,622296,471691,809124,451692,513207,451682,579446,499358,502865,676381,408884,594733,463333,512764,599009,648247,638797,464847,465481,515620,434175,464725,511910,718759,449559,543448,569158,476788,411516,848796,410716,556569,500714,569249,498700,435836,762595,570080,502962,561448,604634,1268714,758705,662372,531336,727596,671167,676458,603616,514659,583047,650895,498580,554069,550151,542965,478507,590065,615545,833264,603320,438275,618041,452125,495784,775271,792757,743261,593262,482208,604788,623622,686164,530085,1246303,518852,634932,689624,782531,662875,607187,731400,536353,649212,411240,517186,533417,321333,609204,570780,480775,573629,558264,597074,718508,842173,1074980,432710,627831,949102,1182300,1006996,667146,413905,642917,687631,703346,516665,420437,634807,567667,460093,623378,493758,592590,641933,644335,439562,590273,706848,615944,497812,563373,709947,761571,819558,772670,546003,685060,1428134,617939,464506,442507,452983,489823,609384,454911,794883,628176,560175,520865,681072,626386,789562,777153,598974,695920,714140,557831,605387,661207,398286,872576,729803,529366,554454,482038,536087,463535,791606,1036265,41412]},"sound":{"init":"AAAAHGZ0eXBpc281AAACAGlzbzVpc282bXA0MQAAAuxtb292AAAAbG12aGQAAAAAAAAAAAAAAAAAALuAAAAAAAABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAB73RyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAQEAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAADBlZHRzAAAAKGVsc3QAAAAAAAAAAgAACwD/////AAEAAAAAAAAAAAAAAAEAAAAAAVttZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAALuAAAAAAFXEAAAAAAAtaGRscgAAAAAAAAAAc291bgAAAAAAAAAAAAAAAFNvdW5kSGFuZGxlcgAAAAEGbWluZgAAABBzbWhkAAAAAAAAAAAAAAAkZGluZgAAABxkcmVmAAAAAAAAAAEAAAAMdXJsIAAAAAEAAADKc3RibAAAAH5zdHNkAAAAAAAAAAEAAABubXA0YQAAAAAAAAABAAAAAAAAAAAAAQAQAAAAALuAAAAAAAA2ZXNkcwAAAAADgICAJQABAASAgIAXQBUAAAAAAf5GAAH+RgWAgIAFEYhW5QAGgICAAQIAAAAUYnRydAAAAAAAAf5GAAH+RgAAABBzdHRzAAAAAAAAAAAAAAAQc3RzYwAAAAAAAAAAAAAAFHN0c3oAAAAAAAAAAAAAAAAAAAAQc3RjbwAAAAAAAAAAAAAAKG12ZXgAAAAgdHJleAAAAAAAAAABAAAAAQAAAAAAAAAAAAAAAAAAAGF1ZHRhAAAAWW1ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAG1kaXJhcHBsAAAAAAAAAAAAAAAALGlsc3QAAAAkqXRvbwAAABxkYXRhAAAAAQAAAABMYXZmNjMuMS4xMDE=","mime":"audio/mp4; codecs=\"mp4a.40.2\"","base":"media/audio-","shift":-0.08,"count":513,"starts":[0,18005,36011,54016,72000,90005,108011,126016,144000,162005,180011,198016,216000,234005,252011,270016,288000,306005,324011,342016,360000,378005,396011,414016,432000,450005,468011,486016,504000,522005,540011,558016,576000,594005,612011,630016,648000,666005,684011,702016,720000,738005,756011,774016,792000,810005,828011,846016,864000,882005,900011,918016,936000,954005,972011,990016,1008000,1026005,1044011,1062016,1080000,1098005,1116011,1134016,1152000,1170005,1188011,1206016,1224000,1242005,1260011,1278016,1296000,1314005,1332011,1350016,1368000,1386005,1404011,1422016,1440000,1458005,1476011,1494016,1512000,1530005,1548011,1566016,1584000,1602005,1620011,1638016,1656000,1674005,1692011,1710016,1728000,1746005,1764011,1782016,1800000,1818005,1836011,1854016,1872000,1890005,1908011,1926016,1944000,1962005,1980011,1998016,2016000,2034005,2052011,2070016,2088000,2106005,2124011,2142016,2160000,2178005,2196011,2214016,2232000,2250005,2268011,2286016,2304000,2322005,2340011,2358016,2376000,2394005,2412011,2430016,2448000,2466005,2484011,2502016,2520000,2538005,2556011,2574016,2592000,2610005,2628011,2646016,2664000,2682005,2700011,2718016,2736000,2754005,2772011,2790016,2808000,2826005,2844011,2862016,2880000,2898005,2916011,2934016,2952000,2970005,2988011,3006016,3024000,3042005,3060011,3078016,3096000,3114005,3132011,3150016,3168000,3186005,3204011,3222016,3240000,3258005,3276011,3294016,3312000,3330005,3348011,3366016,3384000,3402005,3420011,3438016,3456000,3474005,3492011,3510016,3528000,3546005,3564011,3582016,3600000,3618005,3636011,3654016,3672000,3690005,3708011,3726016,3744000,3762005,3780011,3798016,3816000,3834005,3852011,3870016,3888000,3906005,3924011,3942016,3960000,3978005,3996011,4014016,4032000,4050005,4068011,4086016,4104000,4122005,4140011,4158016,4176000,4194005,4212011,4230016,4248000,4266005,4284011,4302016,4320000,4338005,4356011,4374016,4392000,4410005,4428011,4446016,4464000,4482005,4500011,4518016,4536000,4554005,4572011,4590016,4608000,4626005,4644011,4662016,4680000,4698005,4716011,4734016,4752000,4770005,4788011,4806016,4824000,4842005,4860011,4878016,4896000,4914005,4932011,4950016,4968000,4986005,5004011,5022016,5040000,5058005,5076011,5094016,5112000,5130005,5148011,5166016,5184000,5202005,5220011,5238016,5256000,5274005,5292011,5310016,5328000,5346005,5364011,5382016,5400000,5418005,5436011,5454016,5472000,5490005,5508011,5526016,5544000,5562005,5580011,5598016,5616000,5634005,5652011,5670016,5688000,5706005,5724011,5742016,5760000,5778005,5796011,5814016,5832000,5850005,5868011,5886016,5904000,5922005,5940011,5958016,5976000,5994005,6012011,6030016,6048000,6066005,6084011,6102016,6120000,6138005,6156011,6174016,6192000,6210005,6228011,6246016,6264000,6282005,6300011,6318016,6336000,6354005,6372011,6390016,6408000,6426005,6444011,6462016,6480000,6498005,6516011,6534016,6552000,6570005,6588011,6606016,6624000,6642005,6660011,6678016,6696000,6714005,6732011,6750016,6768000,6786005,6804011,6822016,6840000,6858005,6876011,6894016,6912000,6930005,6948011,6966016,6984000,7002005,7020011,7038016,7056000,7074005,7092011,7110016,7128000,7146005,7164011,7182016,7200000,7218005,7236011,7254016,7272000,7290005,7308011,7326016,7344000,7362005,7380011,7398016,7416000,7434005,7452011,7470016,7488000,7506005,7524011,7542016,7560000,7578005,7596011,7614016,7632000,7650005,7668011,7686016,7704000,7722005,7740011,7758016,7776000,7794005,7812011,7830016,7848000,7866005,7884011,7902016,7920000,7938005,7956011,7974016,7992000,8010005,8028011,8046016,8064000,8082005,8100011,8118016,8136000,8154005,8172011,8190016,8208000,8226005,8244011,8262016,8280000,8298005,8316011,8334016,8352000,8370005,8388011,8406016,8424000,8442005,8460011,8478016,8496000,8514005,8532011,8550016,8568000,8586005,8604011,8622016,8640000,8658005,8676011,8694016,8712000,8730005,8748011,8766016,8784000,8802005,8820011,8838016,8856000,8874005,8892011,8910016,8928000,8946005,8964011,8982016,9000000,9018005,9036011,9054016,9072000,9090005,9108011,9126016,9144000,9162005,9180011,9198016,9216000]}}
// The course's playlists never change during playback. Their segment times and
// initialization boxes travel with this small player so the first request can be media.
function directPlayback(fallback){
 const Source=window.MediaSource
 const layouts=listenOnly?[courseTracks.sound]:highDefinition?[courseTracks.hd,courseTracks.sound]:[courseTracks.lite]
 if(!Source||!Source.isTypeSupported||!window.AbortController||!layouts.every(x=>Source.isTypeSupported(x.mime)))return false
 const source=new Source(),url=URL.createObjectURL(source)
 const states=[],listeners=new AbortController()
 let disposed=false,finished=false,stalledTimer
 function release(){
  if(disposed)return
  disposed=true
  listeners.abort()
  clearTimeout(stalledTimer)
  states.forEach(track=>track.job?.abort())
  URL.revokeObjectURL(url)
 }
 function fail(){
  if(disposed)return
  pending={t:targetTime(),play:!v.paused||!!pending?.play}
  release()
  engine=null
  v.removeAttribute('src')
  v.load()
  fallback()
 }
 function index(track,seconds){
  const layout=track.layout
  if(layout.step)return Math.max(0,Math.min(layout.count-1,Math.floor(seconds/layout.step)))
  const markers=layout.starts
  let low=0,high=markers.length-1
  while(low<high){
   const middle=Math.ceil((low+high)/2)
   if(markers[middle]<=1000*seconds)low=middle
   else high=middle-1
  }
  return low
 }
 function edge(layout,i){
  if(i>=layout.count)return pack.duration
  return layout.step?i*layout.step:layout.starts[i]/1000
 }
 async function request(layout,i,signal){
  const path=layout.base+String(i).padStart(4,'0')+'.m4s'
  const fileSize=layout.sizes?.[i]
  const send=async (start,end)=>{
   const headers=start==null?{}:{Range:'bytes='+start+'-'+end}
   const response=await fetch(path,{headers,signal})
   if(!response.ok)throw Error('media '+response.status)
   const bytes=new Uint8Array(await response.arrayBuffer())
   if(response.status===206&&bytes.length!==end-start+1)throw Error('short response')
   return bytes
  }
  if(!fileSize||fileSize<=400000)return send()
  // Large HD segments are requested as bounded ranges. Plain HTTP servers may
  // ignore Range, in which case the first response already contains the file.
  const cut=Math.ceil(fileSize/3)
  const first=await send(0,cut-1)
  if(first.length===fileSize)return first
  if(first.length!==cut)throw Error('invalid first range')
  const [b,c]=await Promise.all([send(cut,2*cut-1),send(2*cut,fileSize-1)])
  if(b.length===fileSize)return b
  if(b.length!==cut||c.length!==fileSize-2*cut)throw Error('invalid range')
  const all=new Uint8Array(fileSize)
  all.set(first);all.set(b,cut);all.set(c,2*cut)
  return all
 }
 function fill(track){
  if(disposed||!track.initialized||track.buffer.updating||source.readyState==='closed')return
  const {layout,loaded,buffer}=track
  const t=targetTime()
  const first=index(track,t)
  const span=v.paused?0:(layout.step?24:32)*Math.max(1,v.playbackRate)
  const last=index(track,t+span+1.25)
  const floor=Math.max(0,first-(layout.step?6:2))
  const ceil=Math.min(layout.count-1,Math.max(last,first+(layout.step?11:5)))
  // Evict entire fragments, including after long forward or backward seeks.
  // Never remove a partial GOP or leave old segments filling the memory quota.
  for(const old of loaded){
   if(old>=floor&&old<=ceil)continue
   const left=old<floor?0:ceil+1,right=old<floor?floor:layout.count
   for(const k of loaded)if(k>=left&&k<right)loaded.delete(k)
   try{buffer.remove(edge(layout,left),edge(layout,right)-.0001)}catch{fail()}
   return
  }
  let i=first
  while(i<=last&&loaded.has(i))i++
  if(track.job){
   if(track.job.i===i)return
   if(track.job.i===last+1&&loaded.has(first))return
   track.job.abort();track.job=null
  }
  if(i>last){
   if(!finished&&states.length===layouts.length&&states.every(x=>x.loaded.has(x.layout.count-1)&&!x.buffer.updating)&&source.readyState==='open'){
    try{source.endOfStream();finished=true}catch{}
   }
   return
  }
  const job=new AbortController()
  job.i=i;track.job=job
  const attempt=async n=>{
   try{
    const bytes=await request(layout,i,job.signal)
    if(disposed||track.job!==job||job.signal.aborted)return
    track.job=null
    if(buffer.updating)return
    finished=false
    buffer.appendBuffer(bytes)
    track.adding=i
   }catch(err){
    if(disposed||job.signal.aborted||track.job!==job)return
    if(n<2)setTimeout(()=>{if(track.job===job&&!disposed)attempt(n+1)},450*(n+1))
    else fail()
   }
  }
  attempt(0)
 }
 function pump(){
  if(disposed)return
  for(const state of states)fill(state)
 }
 function resetWait(){
  clearTimeout(stalledTimer)
  if(v.readyState>=2||disposed)return
  stalledTimer=setTimeout(()=>{if(v.readyState<2&&!disposed&&!states.some(x=>x.job))fail()},8000)
 }
 function start(){
  if(disposed||states.length)return
  try{
   source.duration=pack.duration
   for(const layout of layouts){
    const buffer=source.addSourceBuffer(layout.mime)
    const track={layout,buffer,loaded:new Set(),initialized:false,adding:null,job:null}
    states.push(track)
    buffer.timestampOffset=layout.shift
    buffer.addEventListener('error',fail,{signal:listeners.signal})
    buffer.addEventListener('updateend',()=>{
     track.initialized=true
     if(track.adding!==null){track.loaded.add(track.adding);track.adding=null}
     pump();resetWait()
    },{signal:listeners.signal})
    buffer.appendBuffer(Uint8Array.from(atob(layout.init),c=>c.charCodeAt(0)))
   }
  }catch{fail()}
 }
 source.addEventListener('sourceopen',start,{signal:listeners.signal})
 for(const event of ['loadedmetadata','timeupdate','seeking','seeked','play','ratechange','waiting'])v.addEventListener(event,pump,{signal:listeners.signal})
 window.addEventListener('pagehide',event=>{if(!event.persisted)release()},{signal:listeners.signal})
 engine={stopLoad(){},startLoad:pump}
 v.src=url
 return true
}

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
 function universalPlayer(){
 const script=document.createElement('script')
 script.src='assets/hls.min.js'
 script.onload=attach
 script.onerror=()=>{if(native)v.src=src;else onFailure('播放器暂时没有加载成功，可以重试或阅读这一段讲稿。')}
 document.head.append(script)
 }
 try{if(directPlayback(universalPlayer))return}catch{}
 universalPlayer()
}
list();sync(true)
controls()
setupStream()

