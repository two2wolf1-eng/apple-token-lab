'use strict'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
function elem(tag,attr={},...kids){const el=document.createElement(tag);for(const [k,v] of Object.entries(attr)){if(k==='class')el.className=v;else if(k.startsWith('on'))el.addEventListener(k.slice(2),v);else el.setAttribute(k,String(v))}el.append(...kids);return el}
function show(target,...nodes){(typeof target==='string'?$(target):target).replaceChildren(...nodes)}
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
const utf=t=>Array.from(encoder.encode(t))
const unutf=seq=>decoder.decode(Uint8Array.from(seq))
const hx=seq=>Array.from(seq,n=>n.toString(16).toUpperCase().padStart(2,'0')).join(' ')
const ts=s=>[Math.floor(s/3600),Math.floor(s/60)%60,Math.floor(s)%60].map(n=>String(n).padStart(2,'0')).join(':')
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
 if(document.body.dataset.qready==='1')freeQ()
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

const examples=['苹果','英果','苹','果','英','发布','发布了','苹果很甜。','苹果发布了新款手机。']
const order=[104167,106747,113031,58405,1773,90447,27773]
const qlab=id=>meta.tokens[String(id)]
let activeID=104167,dim=0,currentVec=null,peak=0,backing=null
const canvas=$('#heat'),ctx=canvas.getContext('2d',{alpha:false})
function getValues(i){
 const b=atob(meta.bf[String(i)]), view=new DataView(new ArrayBuffer(4))
 return Array.from({length:3584},(_,k)=>{
  view.setUint16(2,b.charCodeAt(k*2)|(b.charCodeAt(k*2+1)<<8),true);return view.getFloat32(0,true)
 })
}
function paintRow(){
 const f=document.createElement('canvas');f.width=1024;f.height=896
 const c=f.getContext('2d',{alpha:false});c.fillStyle='#102c36';c.fillRect(0,0,1024,896)
 const zero=[32,61,71],neg=[255,136,107],pos=[115,231,196]
 for(let j=0;j<currentVec.length;j++){
  const v=currentVec[j],end=v<0?neg:pos,t=Math.pow(Math.abs(v)/peak,.65)
  c.fillStyle='rgb('+zero.map((n,u)=>Math.round(n+(end[u]-n)*t)).join(',')+')'
  c.fillRect(j%64*16,Math.floor(j/64)*16,15,15)
 }
 backing=f
}
function setDim(n){
 dim=Math.min(3583,Math.max(0,n))
 const x=dim%64,y=Math.floor(dim/64)
 ctx.drawImage(backing,0,0)
 ctx.strokeStyle='#061d22';ctx.lineWidth=6;ctx.strokeRect(x*16+1,y*16+1,14,14)
 ctx.lineWidth=3.2;ctx.strokeStyle='#fff4b8';ctx.strokeRect(x*16+1,y*16+1,14,14)
 show('#wtxt','第 '+(dim+1)+' 维')
 show('#wposition','第 '+(y+1)+' 行　·　第 '+(x+1)+' 列')
 show('#wval',String(currentVec[dim]));$('#dimslider').value=dim+1
 show('#dimdesc','维度序号等于前面 '+y+' 行的格数加上当前列号。')
 show('#minis',elem('span',{},y+' × 64 + '+(x+1)+' = '+(dim+1)))
}
function chooseRow(id){
 if(!meta.bf[String(id)])return
 activeID=Number(id);$('#wtok').value=String(id);currentVec=getValues(id);peak=Math.max(...currentVec.map(Math.abs))
 show('#neg','负值  −'+peak.toFixed(5));show('#pos','正值  +'+peak.toFixed(5))
 all('#qoutput [data-lookup]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.lookup)===activeID)))
 paintRow();setDim(dim)
}
function showQ(txt,result){
 const rec=result||meta.records[txt]
 all('#qexamples button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===txt)))
 show('#qids','['+rec.ids.join(', ')+']')
 const tokens=rec.pieces.flatMap(z=>z[z.length-1].items)
 let first
 show('#qoutput',...tokens.map(t=>{
  if(qlab(t.id)){
   if(!first)first=t.id
   return elem('button',{class:'qlink','data-lookup':t.id,'aria-pressed':false,title:'查看这一行输入向量',onclick:()=>chooseRow(t.id)},t.lab,elem('small',{},String(t.id)))
  }
  return elem('span',{class:'qlink',title:t.hx||t.lab},t.lab,elem('small',{},String(t.id)))
 }))
 const lines=rec.pieces.flatMap(p=>p.slice(1))
 $('#trace').hidden=!lines.length
 show('#qtrace',...lines.map((m,j)=>elem('tr',{},elem('td',{},String(j+1)),elem('td',{},m.pair.map(z=>'['+z.lab+']').join(' + ')+' → '+m.new.lab),elem('td',{},String(m.rank)),elem('td',{},String(m.new.id)))))
 if(first)chooseRow(first)
}
show('#wtok',...order.map(i=>elem('option',{value:i},qlab(i)+'　 /　'+i)))
show('#qexamples',...examples.map(s=>elem('button',{onclick:()=>showQ(s)},s)))
$('#wtok').onchange=e=>chooseRow(e.target.value)
$('#dimslider').oninput=e=>setDim(Number(e.target.value)-1)
all('[data-dim]').forEach(b=>b.onclick=()=>setDim(Number(b.dataset.dim)-1))
function hover(e){
 const r=canvas.getBoundingClientRect(),x=Math.max(0,Math.min(63,Math.floor((e.clientX-r.left)/r.width*64))),y=Math.max(0,Math.min(55,Math.floor((e.clientY-r.top)/r.height*56)))
 if(dim!==y*64+x)setDim(y*64+x)
}
canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')hover(e)})
canvas.addEventListener('click',hover)
canvas.addEventListener('keydown',e=>{
 const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-64,ArrowDown:64}[e.key]
 if(delta){e.preventDefault();setDim(dim+delta)}
})
$('#savevec').onclick=()=>{
 const csv='\uFEFF维度,Token ID,输入向量值\r\n'+currentVec.map((v,j)=>[j+1,activeID,v].join(',')).join('\r\n')+'\r\n'
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const b=elem('a',{download:'Qwen2.5_输入向量_'+activeID+'.csv',href:url});b.click();setTimeout(()=>URL.revokeObjectURL(url),2500)
}
show('#lic',meta.license)
showQ('苹果')

const byPair=new Map(),extraBySpelling=new Map(),revBytes=Array(256)
const pairStride=200000,keys=meta.q.lookup
keys.forEach((i,b)=>{revBytes[i]=b})
const binaryRules=Uint8Array.from(atob(meta.q.pairs),c=>c.charCodeAt(0)),dv=new DataView(binaryRules.buffer)
for(let p=0;p<binaryRules.length;p+=8)byPair.set(dv.getUint32(p,true)*pairStride+dv.getUint32(p+4,true),p/8+256)
const escapeForRegex=s=>s.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')
const specialParts=new RegExp('('+meta.q.extra.map(([s,i])=>{extraBySpelling.set(s,i);return escapeForRegex(s)}).join('|')+')','gu')
const qsegments=/'(?:[sStTmMdD]|[rR][eE]|[vV][eE]|[lL][lL])|[^\r\n\p{L}\p{N}]?\p{L}+|\p{N}| ?[^\p{White_Space}\p{L}\p{N}]+[\r\n]*|\p{White_Space}*[\r\n]+|\p{White_Space}+(?![^\p{White_Space}])|\p{White_Space}+/gu
function qinfo(id,bytes){
 let lab
 try{lab=unutf(bytes).replaceAll(' ','␣').replaceAll('\t','⇥').replaceAll('\n','↵').replaceAll('\r','␍').replaceAll('\0','␀')}
 catch{lab=hx(bytes)}
 if(!lab)lab=hx(bytes)
 return {id,bytes,lab,hx:hx(bytes)}
}
function segmentTrace(chunk){
 const bytes=utf(chunk),arr=bytes.map(n=>qinfo(keys[n],[n]))
 const history=[{items:null}]
 while(arr.length>1){
  let id=Infinity,pos=-1
  for(let j=0;j+1<arr.length;j++){
   const candidate=byPair.get(arr[j].id*pairStride+arr[j+1].id)
   if(candidate!==undefined&&candidate<id){pos=j;id=candidate}
  }
  if(pos===-1)break
  const a=arr[pos],b=arr[pos+1],x=qinfo(id,a.bytes.concat(b.bytes))
  arr.splice(pos,2,x)
  history.push({rank:id-256,pair:[a,b],new:x})
 }
 history[history.length-1].items=arr
 return history
}
function qencode(t){
 let pieces=[]
 for(const part of t.split(specialParts)){
  if(!part)continue
  if(extraBySpelling.has(part)){pieces.push([{items:[qinfo(extraBySpelling.get(part),utf(part))]}]);continue}
  const nfc=part.normalize('NFC')
  for(const m of nfc.matchAll(qsegments))pieces.push(segmentTrace(m[0]))
 }
 const tokens=pieces.flatMap(trace=>trace[trace.length-1].items)
 return {pieces,ids:tokens.map(x=>x.id),tokens}
}
function freeQ(){
 const t=$('#qs').value,rec=qencode(t),tokens=rec.tokens
 showQ(t,rec)
 const result=unutf(tokens.flatMap(z=>z.bytes)),toy=utf(t)
 const teach=run.rules.slice(0,round).reduce((u,m)=>joinPair(u,m),toy)
 show('#qstats','输入 '+Array.from(t).length+' 个码点、'+toy.length+' 字节。千问用 '+tokens.length+' 个 Token，教学词表第 '+round+' 轮用 '+teach.length+' 个。'+(t!==result?' 千问对文字做了 NFC 规范化。':''))
 show('#qbytes',tokens.length?('拼回字节后得到 '+JSON.stringify(result)+'。　␣ 表示空格，↵ 表示换行，⇥ 表示制表符。'):'输入一段文字，或点选上方的例子。')
 show('#qhint',tokens.some(t=>qlab(t.id))?'点选绿色词条查看真实向量。仅提供下方列出的七行，其他词条可查看编号。':'这段文字不含七个已取样的词条。下方仍可独立查看这七行向量。')
}
$('#qs').oninput=freeQ
all('#qexamples button').forEach(b=>b.onclick=()=>{$('#qs').value=b.textContent;freeQ()})
freeQ()
document.body.dataset.qready='1'
const moreIDs=new Map(meta.q.extra.map(([s,id])=>[id,utf(s)]))
function qrowBytes(id){
 if(id<256)return [revBytes[id]]
 if(id>=151643)return moreIDs.get(id)
 const off=(id-256)*8
 return qrowBytes(dv.getUint32(off,true)).concat(qrowBytes(dv.getUint32(off+4,true)))
}
function reverseInput(){
 const txt=$('#revinput').value.trim().replace(/^\[/,'').replace(/\]$/,'').trim()
 show('#revhx','');show('#revdecoded','');show('#revnote','')
 if(!txt){show('#revnote','试填 104167，也可填入方括号中的一组编号。');return}
 const raw=txt.split(/[,，、\s]+/u)
 if(raw.some(n=>!/^\d+$/.test(n))){show('#revdecoded','请用十进制整数，彼此用逗号或空格隔开。');return}
 const ids=raw.map(Number)
 if(ids.some(id=>id<0||id>=151665)){show('#revdecoded','编号超出了 0 至 151664 的分词器范围。');return}
 if(ids.length>180){show('#revdecoded','一次最多查看 180 个编号。请分成几段再试。');return}
 const chunks=ids.map(qrowBytes)
 const first=ids[0];let showinfo=first>=151643?'第一个编号属于额外添加的条目。':first<256?'第一个编号是单字节词元。':'编号 '+first+' 的两个来源编号是 '+dv.getUint32((first-256)*8,true)+' 和 '+dv.getUint32((first-256)*8+4,true)+'。'
 const joint=chunks.flat();show('#revhx',chunks.map(a=>'['+hx(a)+']').join(' '))
 try{const s=unutf(joint);show('#revdecoded',s);show('#revnote',showinfo+' '+ids.length+' 个编号共取回 '+joint.length+' 字节。这里只查千问的词表。')}
 catch{show('#revdecoded','这串字节不完整或不合法，无法作为 UTF-8 解码。');show('#revnote',first===49943?'编号 49943 给出 E8 8B。它还差一个后续字节，试着在输入框末尾加一个空格，再加上 117。':showinfo+' 检查字节顺序，或补上属于同一字符的其他片段。')}
}
$('#revinput').addEventListener('input',reverseInput)
$('#revcopy').onclick=()=>{$('#revinput').value=$('#qids').textContent;reverseInput()}
$('#revsingle').onclick=()=>{$('#revinput').value='104167';reverseInput()}
$('#revbad').onclick=()=>{$('#revinput').value='49943';reverseInput()}
reverseInput()

const panels={bpe:['bpe',8],unicode:['unicode',6],weights:['weights',12],probe:['bpe',10],embeddings:['weights',15],reverseLookup:['weights',12]}
function navigate(key,update=true){
 if(!Object.hasOwn(panels,key))key='bpe'
 const [id,k]=panels[key]
 if(id!=='bpe')pause()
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
