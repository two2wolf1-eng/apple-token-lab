'use strict'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
function elem(tag,attr={},...kids){const el=document.createElement(tag);for(const [k,v] of Object.entries(attr)){if(k==='class')el.className=v;else if(k.startsWith('on'))el.addEventListener(k.slice(2),v);else el.setAttribute(k,String(v))}el.append(...kids);return el}
function show(target,...nodes){(typeof target==='string'?$(target):target).replaceChildren(...nodes)}
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
const utf=t=>Array.from(encoder.encode(t))
const unutf=seq=>decoder.decode(Uint8Array.from(seq))
const hx=seq=>Array.from(seq,n=>n.toString(16).toUpperCase().padStart(2,'0')).join(' ')
const ts=s=>[Math.floor(s/3600),Math.floor(s/60)%60,Math.floor(s)%60].map(n=>String(n).padStart(2,'0')).join(':')
let updateCounts=null
const classics=['苹果','苹果','苹果','果','果','英'];
function count(rows){
 const map=new Map()
 for(const row of rows)for(let i=1;i<row.length;i++){
  const left=row[i-1],right=row[i],key=left+','+right
  const v=map.get(key)||{left,right,freq:0,order:map.size}
  v.freq++;map.set(key,v)
 }
 return [...map.values()].sort((a,b)=>b.freq-a.freq||a.order-b.order)
}
function joinPair(row,m){
 const result=[]
 for(let i=0;i<row.length;i++){
  if(row[i]===m.left&&row[i+1]===m.right){result.push(m.id);i++}
  else result.push(row[i])
 }
 return result
}
function train(texts,limit=5){
 const states=[],voc=Array.from({length:256},(_,i)=>[i]),rules=[]
 let rows=texts.map(utf)
 for(let r=0;r<=limit;r++){
  const pairs=count(rows),all=rows.flat(),size=all.length
  states.push({rows,pairs,size,types:new Set(all).size,adj:pairs.reduce((n,z)=>n+z.freq,0)})
  if(!pairs.length||r===limit)break
  const m={...pairs[0],id:voc.length}
  voc.push(voc[m.left].concat(voc[m.right]))
  rows=rows.map(xs=>joinPair(xs,m));m.done=size-rows.flat().length
  rules.push(m)
 }
 return {states,voc,rules,texts}
}
let run=train(classics),round=0,fmt='label',timer=null,selected=-1,focusedPair=-1
function caption(v){
 const out=hx(v)
 try{
  const label=unutf(v)
  if(label===' ')return '空格'
  return label&&![...label].some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===127||/\s/u.test(c))?label:out
 }catch{return out}
}
const nameOf=i=>caption(run.voc[i])
const describePair=m=>'['+nameOf(m.left)+'] + ['+nameOf(m.right)+']'
const labTitle=i=>'ID '+i+'　·　'+hx(run.voc[i])
function choose(i){
 selected=i
 const v=run.voc[i],m=run.rules[i-256]
 const head=elem('strong',{},'ID '+i+'　')
 let info='基础字节'
 if(m)info='由编号 '+m.left+' 和 '+m.right+' 合并'
 let tail
 try{tail='单独解码得到 '+JSON.stringify(unutf(v))}
 catch{tail='这段字节不能单独解码成完整文字，需要和相邻片段拼起来。'}
 show('#details',head,elem('span',{class:'mono'},hx(v)),'　·　'+info+'。'+tail)
 all('.tk[data-token]').forEach(el=>{const checked=Number(el.dataset.token)===i;el.classList.toggle('chosen',checked);el.setAttribute('aria-pressed',String(checked))})
}
function token(i,mark=false,mode=fmt){
 const v=run.voc[i],disp=mode==='hex'?hx(v):mode==='id'?String(i):nameOf(i)
 return elem('button',{class:'tk'+(i>=256?' merged':'')+(mark?' marked':'')+(i===selected?' chosen':''),'aria-label':disp+'，编号 '+i,'aria-pressed':i===selected,title:labTitle(i),'data-token':i,onclick:()=>choose(i)},disp)
}
function pause(){if(timer!==null){clearInterval(timer);timer=null}$('#play').textContent='自动演示'}
function go(i,auto=false){
 if(!auto)pause()
 round=Math.max(0,Math.min(run.rules.length,i));selected=-1;focusedPair=-1
 if(round===run.rules.length)pause()
 render()
}
function displaySamples(){
 const v=run.states[round],m=focusedPair>=0?v.pairs[focusedPair]:(round<run.rules.length?v.pairs[0]:null)
 const rows=v.rows.map((row,j)=>{
  const cells=row.map((x,i)=>token(x,m&&((x===m.left&&row[i+1]===m.right)||(x===m.right&&row[i-1]===m.left))))
  return elem('div',{class:'sample'},elem('span',{class:'rno'},String(j+1).padStart(2,'0')),elem('span',{class:'name'},run.texts[j]||'空行'),elem('div',{class:'tokline'},...(cells.length?cells:['无字节'])))
 })
 show('#samples',...rows)
}
function render(){
 const v=run.states[round],prev=run.rules[round-1],next=run.rules[round]
 show('#current','第 '+round+' 轮');show('#length',String(v.size));show('#pairs',String(v.adj));show('#vcount',String(256+round));show('#types',String(v.types))
 $('#next').disabled=!next;$('#back').disabled=!round;$('#play').disabled=!run.rules.length
 show('#steps',...run.states.map((s,j)=>elem('button',{class:j===round?'selected':j<round?'done':'','aria-label':'跳到第 '+j+' 轮','aria-pressed':j===round,onclick:()=>go(j)},String(j))))
 const desc=prev?describePair(prev)+' → ['+nameOf(prev.id)+']，新编号 '+prev.id+'。替换 '+prev.done+' 处，内容位置从 '+run.states[round-1].size+' 变成 '+v.size+'。':'还没有合并。每个框表示一个字节，行与行之间不连接。'
 show('#sentence',desc);displaySamples()
 show('#details',next?'浅橙色标出下一对。点击任意一个框，查看它的编号和原始字节。':'点击任意一个框，查看它的来源编号和完整字节。')
 show('#howmany',v.pairs.length+' 种组合')
 show('#recommend',next?'下一轮选 '+describePair(next)+'，出现 '+next.freq+' 次。':v.pairs.length?'已到本次设定的轮数。表内还有候选，本次先停在这里。':'没有相邻对了，这组记录已经合并完。')
 show('#freq',...v.pairs.map((m,j)=>{
  const b=elem('button',{class:'pairlink',title:'标出这对在各行的位置',onclick:()=>{pause();focusedPair=j;displaySamples();all('#freq tr').forEach((el,k)=>el.classList.toggle('hi',j===k));show('#details','正在查看 '+describePair(m)+'，共出现 '+m.freq+' 次。标记只供观察，不会改变规则顺序。')}},describePair(m))
  return elem('tr',{class:!j&&next?'hi':''},elem('td',{},b),elem('td',{},elem('span',{class:'counter',style:'--size:'+(m.freq/v.pairs[0].freq*100)+'%'},String(m.freq))))
 }))
 if(!v.pairs.length)show('#freq',elem('tr',{},elem('td',{colspan:2,class:'empty'},'每条非空记录都只剩一个位置。')))
 show('#merges',...run.rules.slice(0,round).map(m=>elem('tr',{class:m.id===255+round?'hi':''},elem('td',{},String(m.id)),elem('td',{},m.left+' + '+m.right),elem('td',{},nameOf(m.id)),elem('td',{},String(m.done)))))
 if(!round)show('#merges',elem('tr',{},elem('td',{class:'empty',colspan:4},'已有基础编号 0 至 255。完成第一轮后，新词条会显示在这里。')))
 show('#note','第 '+round+' 轮，词表新增 '+round+' 项，六条记录的内容位置减少了 '.replace('六条记录',run.texts.length+' 条记录')+(run.states[0].size-v.size)+' 个。')
 if(typeof refreshProbe==='function')refreshProbe()
 if(updateCounts)updateCounts()
}
$('#back').onclick=()=>go(round-1);$('#next').onclick=()=>go(round+1)
$('#play').onclick=()=>{if(timer!==null){pause();return}if(round===run.rules.length)go(0);if(!run.rules.length)return;$('#play').textContent='暂停演示';timer=setInterval(()=>go(round+1,true),2400)}
all('[data-fmt]').forEach(b=>b.onclick=()=>{fmt=b.dataset.fmt;all('[data-fmt]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));displaySamples()})
function retrain(lines,announce){
 const n=lines.reduce((sum,s)=>sum+utf(s).length,0)
 if(!n||lines.length>16||n>256){
  show('#editing',elem('span',{class:'warn'},!n?'请写入至少一个字符。原训练数据保持不变。':'请把训练数据缩短到 16 行、256 个字节以内。原训练数据保持不变。'))
  return false
 }
 run=train(lines);$('#corpus').value=lines.join('\n')
 go(0)
 show('#editing',announce||('已重新统计。'+lines.length+' 行，共 '+n+' 字节。点击“下一轮”看看哪一对最常见。'))
 return true
}
$('#corpus').value=classics.join('\n')
$('#corpus').oninput=()=>show('#editing','编辑完成后，点“重新统计”应用修改。')
$('#retrain').onclick=()=>retrain($('#corpus').value.split('\n'))
$('#reset').onclick=()=>retrain(classics,'已恢复原文中的六条记录。')
$('#addEnglish').onclick=()=>retrain([...$('#corpus').value.split('\n'),'英','英'],'英和苹共享开头的两个字节。看看首轮候选有没有变化。')
$('#aaa').onclick=()=>retrain(['AAA'],'有两对相邻的 A。它们共享中间的 A，第一轮只能替换一次。')
render()

function refreshProbe(){
 const t=$('#probeinput').value
 const ids=run.rules.slice(0,round).reduce((xs,rule)=>joinPair(xs,rule),utf(t))
 const pieces=ids.map(i=>run.voc[i]),full=unutf(pieces.flat())
 show('#proberound','只用当前第 '+round+' 轮已经学到的规则。改变轮次，下方结果会一起变化。输入新词不会更新词表。')
 show('#testids','['+ids.join(', ')+']')
 show('#testparts',pieces.map(v=>'['+hx(v)+']').join(' '))
 show('#returned',full)
 show('#roundok',t===full?(t?'逐字一致。原文占 '+utf(t).length+' 字节，当前用 '+ids.length+' 个 Token。先拼好所有字节，再统一做 UTF-8 解码。':'输入一个新词，试试当前的词表。'):'输入含有不成对的代理码元，浏览器将它替换成了标记字符。')
}
$('#probeinput').oninput=refreshProbe
all('[data-word]').forEach(b=>b.onclick=()=>{$('#probeinput').value=b.dataset.word;refreshProbe()})

let uidx=0
function ucalc(){
 const symbols=Array.from($('#uinput').value)
 show('#utotal',symbols.length?'当前文本占 '+symbols.length+' 个码点、'+utf(symbols.join('')).length+' 个 UTF-8 字节。点选一个码点，单独查看它。':'输入任意一个字符，开始拆解。')
 $('#uresult').hidden=$('#math').hidden=!symbols.length
 show('#uchars',...symbols.map((s,i)=>elem('button',{class:'pickchar'+(i===uidx?' chosen':''),'aria-pressed':i===uidx,onclick:()=>{uidx=i;ucalc()}},s===' '?'空格':s)))
 $('#uchars').hidden=symbols.length<=1
 if(!symbols.length)return
 const s=symbols[uidx],cp=s.codePointAt(0),raw=utf(s),n=raw.length
 const pfx=['','0','110','1110','11110'],prefix=i=>i>0?'10':pfx[n]
 const pieces=raw.map((k,i)=>k&((1<<(8-prefix(i).length))-1))
 const bits=raw.map((v,i)=>v.toString(2).padStart(8,'0'))
 const dataBits=bits.map((b,i)=>b.slice(prefix(i).length))
 show('#uchar',s===' '?'空格':s)
 show('#ucp','U+'+cp.toString(16).toUpperCase().padStart(4,'0'));show('#udec','十进制 '+cp+'　·　'+n+' 字节')
 show('#uhex',hx(raw))
 show('#bitlines',...raw.map((v,i)=>{
  const cells=Array.from(bits[i],(c,j)=>elem('span',{class:j<prefix(i).length?'pre':'dat'},c))
  return elem('div',{class:'bitline'},elem('span',{class:'bitno'},'0'+(i+1)),elem('div',{class:'bitset'},...cells),elem('b',{class:'mono'},hx([v])),elem('span',{class:'bitno'},String(v)))
 }))
 const total=dataBits.join('').length
 show('#unote','从前到后，数据位数为 '+dataBits.map(d=>d.length).join(' + ')+(n===1?' 位':' = '+total+' 位')+'。'+(n===3?'两个字节的模板只有 11 个数据位，装不下这个码点。':n===4?'三个字节最多只有 16 个数据位。':n===2?'首字节用 110 标记两字节序列。':'首位为 0，剩下 7 位直接表示 ASCII 码点。'))
 const factor=pieces.map((x,i)=>x+(i<n-1?' × '+Math.pow(64,n-1-i):'')).join(' + ')
 const v=pieces.reduce((value,block)=>64*value+block,0)
 show('#rev',elem('div',{},elem('b',{},'有效数据位'),elem('span',{class:'mono'},dataBits.join('　'))),elem('div',{},elem('b',{},'各组十进制'),elem('span',{class:'mono'},pieces.join('　'))),elem('div',{},elem('b',{},'按位权求和'),elem('span',{class:'mono'},factor,' = ',elem('strong',{'aria-label':'反算结果'},String(v)))),elem('div',{},elem('b',{},'还原文字'),elem('strong',{},String.fromCodePoint(v))))
}
$('#uinput').addEventListener('input',()=>{uidx=0;ucalc()})
all('[data-u]').forEach(b=>b.onclick=()=>{$('#uinput').value=b.dataset.u;uidx=0;ucalc()})
ucalc()

let loadingExamples=false
function enterQ(){
 if(loadingExamples)return
 loadingExamples=true
 const script=document.createElement('script')
 script.src='assets/qwen-demo.js'
 script.onerror=()=>{
  loadingExamples=false
  show('#qstats','暂时没有加载到示例。',elem('button',{onclick:enterQ},'重新加载'))
  script.remove()
 }
 document.head.append(script)
}


const panels={bpe:['bpe',8],unicode:['unicode',6],weights:['weights',12],probe:['bpe',10],embeddings:['weights',15],reverseLookup:['weights',12]}
function navigate(key,update=true){
 if(!Object.hasOwn(panels,key))key='bpe'
 const [id,k]=panels[key]
 if(id!=='bpe')pause()
 if(id==='weights')enterQ()
 all('.pane').forEach(el=>el.hidden=el.id!==id)
 all('nav [data-go]').forEach(b=>{if(b.dataset.go===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')})
 $('#labRead').href='read.html#c'+String(k).padStart(2,'0')+'-talk'
 if(update)history.replaceState(null,'','#'+key)
 if(id===key)window.scrollTo(0,0)
 else document.getElementById(key).scrollIntoView({block:'start'})
}
all('[data-go]').forEach(b=>b.onclick=()=>navigate(b.dataset.go))
navigate(location.hash.slice(1)||'bpe',false)
window.addEventListener('hashchange',()=>navigate(location.hash.slice(1),false))
