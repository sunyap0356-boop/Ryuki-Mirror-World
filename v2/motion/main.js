import {deck} from './cards.js'
import {stage} from './stage.js'
import {moves,summon,enabled,summonSeconds,dropStart,contact,recovery} from './moves.js'

const $=id=>document.getElementById(id)
const names={saber:'龙军刀',shields:'双肩盾',claw:'龙爪'}
const angles={scan:-12,fly:-63,parry:-16,evadeL:0,evadeR:0,counter:-61,dash:-69,combo:-57,hook:-57,sweep:-56,slash:-33,jump:-62,block:-29,fire:-68}
const steps=[[.35,'伸手开盖'],[.61,'打开龙召机'],[1.07,'腰带取卡'],[1.8,'亮卡'],[2.19,'对准卡槽'],[2.44,'插卡'],[2.75,'推盖'],[dropStart,'收势'],[contact,'装备降临'],[4.05,'接住装备'],[Infinity,'站稳']]
let view,gear=summon({},''),pending='',move='',t=0,running=false,busy=false
let queued='',previous=null
let dirty=false,last,frames=0,from=0
const ready=()=>view?.actor&&!busy
const length=()=>pending?summonSeconds:moves[move]?.time||0
const active=k=>k==='shields'?gear.shields:gear.right===k
function frame(){
 view.frame(angles[move]??-22,move)
 dirty=true
}
function size(){
 const {clientWidth:w,clientHeight:h}=$('canvas')
 if(!w||!h)return
 view.resize(w,h,Math.min(devicePixelRatio,1.8,Math.sqrt(1550000/(w*h))))
 frame()
}
function phaseName(){
 const m=moves[move]
 if(!m.beats)return m.name
 const i=m.beats.filter(end=>t>=end).length
 return i===3?m.phase[i]:((i+1)+'/3 · '+m.phase[i])
}
function timeline(){
 $("face").hidden=!pending||t<.94||t>=2.69
 $('seek').value=length()?1000*t/length():0
 $('duration').textContent=t.toFixed(2)+' s'
 $('time').textContent=length()?(t/length()*100).toFixed(0)+'%':''
 $('status').textContent=busy?'正在读取…':!ready()?'等待导入':pending?steps.find(([end])=>t<end)[1]:
    move?phaseName():gear.shields||gear.right!=='none'?'已装备':'空手架势'
}
function sync(){
 for(const k in names){
   $(k).disabled=!ready()||!!pending
   $(k).setAttribute('aria-pressed',String(active(k)))
   $(k).dataset.pending=String(pending===k)
 }
 for(const k in moves){
   const locked=!enabled(k,gear)
   $(k).hidden=Boolean(view?.actor)&&locked
   $(k).disabled=!ready()||!!pending||locked
 }
 $('track').textContent=pending?'召唤 · '+names[pending]:moves[move]?.name||'待机'
 if(queued)$('track').textContent+=' → '+moves[queued].name
 $('gear').textContent=pending?'召唤中 · '+names[pending]:Object.keys(names).filter(active).map(k=>names[k]).join(' + ')||'空手'
 $('play').disabled=$('seek').disabled=!ready()||!length()
 $('play').textContent=running?'暂停':t>=length()&&move?'重播':t?'继续':'播放'
 $('stop').disabled=!ready()
 $('stop').textContent=pending?'取消召唤':'收回全部'
 $('view').disabled=!ready()
 $('file').disabled=busy||!view
 timeline()
 dirty=true
}
function start(key='',outgoing=null){
 queued='';previous=outgoing
 move=key;t=0;running=!!key;last=undefined
 view.frame(angles[move]??-22,move,!!move);sync()
}
for(const k in names)$(k).onclick=()=>{
 if(!ready()||pending)return
 if(active(k)){gear=summon(gear,k);start();return}
 pending=k
 selectCard(k)
 start('scan')
}
for(const [k,m] of Object.entries(moves)){
 const el=document.createElement('button')
 el.id=k;el.textContent=m.name
 const label=document.createElement('span')
 const number={dash:1,fly:2,parry:3,evadeL:5,evadeR:5,counter:14}[k]
 label.textContent=number?'#'+number+' · '+m.requires:m.requires
 el.append(label)
 el.onclick=()=>{
  if(!ready()||pending||!enabled(k,gear))return
  if(running&&moves[move]){
   queued=k
   sync()
  }else start(k)
 }
 $('moves').append(el)
}
$('stop').onclick=()=>{
 if(!pending)gear=summon(gear,'')
 pending='';start()
}
$('play').onclick=()=>{
 if(!ready()||!move)return
 if(t>=length()){t=0;previous=null}
 running=!running;last=undefined;sync()
}
$('seek').oninput=()=>{
 if(!move)return
 running=false
 queued='';previous=null
 // Seeking is inspection only. Commit an equip only in the playback loop.
 t=length()*Math.min(pending?.999:1,Number($('seek').value)/1000)
 sync()
}
$('view').onclick=frame
$('file').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!view||busy||!file)return
 busy=true;running=false;$('msg').hidden=true;sync()
 const intro=$('intro')
 intro.textContent='正在读取模型…'
 try{
  await view.load(file)
  $('empty').hidden=true;document.querySelector('main').classList.add('loaded')
  $('import').textContent='更换人物'
  gear=summon(gear,'');pending=''
  start()
 }catch(err){
  const message=err.message.includes('Fit 13.3')?err.message:'无法读取，请选 Fit 13.3 完整人物 GLB'
  if(view.actor){$('msg').hidden=false;$('msg').textContent=message}
  else intro.textContent=message
 }finally{busy=false;sync()}
}
function loop(now){
 if(!dirty&&!running)return
 if(running){
  const dt=last===undefined?0:Math.min(.10,(now-last)/1000)
  last=now
  const next=t+dt*Number($('speed').value)
  if(queued&&next>=recovery[move]){
   const exit=Math.max(t,recovery[move])
   start(queued,{move,t:exit})
   t=next-exit
   last=now
  }else t=Math.min(length(),next)
  if(t>=length()){
    running=false
    if(pending){
      // Finish the dolly without replacing the user's view on the last frame.
      view.finishDrop()
      gear=summon(gear,pending)
      pending='';move='';t=0;last=undefined;sync()
    }else sync()
  }else timeline()
 }
 dirty=false
 const tris=view.draw(move,t,gear,pending,previous)
 if(!ready())return
 if(!running||!frames)from=now
 frames++
 if(now-from>600||!running){
  const fps=running?Math.round((frames-1)*1000/(now-from))+' FPS · ':''
  $('stats').textContent=fps+(tris/1000).toFixed(1)+'k △'
  frames=0
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&running){running=false;sync()}
})
try{
 view=stage($('canvas'))
 view.controls.addEventListener('change',()=>{dirty=true})
 new ResizeObserver(size).observe($('canvas'))
 size();view.renderer.setAnimationLoop(loop)
}catch(e){
 console.error(e)
 $('intro').textContent='无法启动 WebGL 2，请用新版 Safari 打开并检查设备内存。'
 $('file').hidden=true
}
sync()

const custom={},photos={}
const batchKeys=['shields','dragon','claw','final','saber','survive']
let revision=0
async function decodePhoto(file){
 const url=URL.createObjectURL(file)
 try{
  const image=new Image()
  image.src=url
  await image.decode()
  if(image.naturalWidth*image.naturalHeight>16000000)throw Error('图片过大')
  return image
 }finally{URL.revokeObjectURL(url)}
}
function setPhoto(key,photo,art){
 if(photo){custom[key]=art;photos[key]=photo}
 else{delete custom[key];delete photos[key]}
 displayCard(key,$('art-'+key))
 if(pending===key){selectCard(key);dirty=true}
}
async function applyPhotos(files){
 const id=++revision
 const batch=[]
 for(const k of batchKeys)if(files[k])batch.push([k,files[k],await decodePhoto(files[k])])
 if(id!==revision)return
 for(const parts of batch)setPhoto(...parts)
 $('photoError').textContent=''
}
function storage(action){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('motion-local-card-art',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('cards')
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result
   try{
    const tx=db.transaction('cards',action==='get'?'readonly':'readwrite')
    const store=tx.objectStore('cards')
    const op=action==='save'?store.put(photos,'set'):action==='reset'?store.delete('set'):store.get('set')
    tx.oncomplete=()=>resolve(op.result)
    tx.onabort=()=>reject(tx.error)
   }catch(e){reject(e)}
   finally{db.close()}
  }
 })
}

function displayCard(key,host){
 const art=custom[key]||view?.actor?.deck.images[key]
 const cv=document.createElement('canvas');cv.width=384;cv.height=560
 const c=cv.getContext('2d')
 if(art)c.drawImage(art,0,0,384,560)
 else{
  const [title,,stat,color]=deck[key]
  c.fillStyle='#10141b';c.fillRect(0,0,384,560)
  c.strokeStyle=color;c.lineWidth=16;c.strokeRect(12,12,360,536)
  c.textAlign='center';c.fillStyle='#eee';c.font='bold 39px serif'
  c.fillText(title,192,250,330);c.font='24px system-ui';c.fillText(stat,192,314)
 }
 host.replaceChildren(cv)
}
function selectCard(key){
 const cards=view.actor.deck
 cards.select(key,custom[key])
 displayCard(key,$('face'))
}
for(const [key,[title,label,stat]] of Object.entries(deck)){
 const article=document.createElement('article')
 const face=document.createElement('div');face.id='art-'+key
 article.append(face)
 for(const [tag,value] of [['b',label+(names[key]?'':' · 未开放')],['small',title],['small',stat||'—']]){
  const el=document.createElement(tag);el.textContent=value;article.append(el)
 }
 const input=document.createElement('input');input.type='file';input.accept='image/jpeg,image/png,image/webp';input.hidden=true;input.id='photo-'+key
 const pick=document.createElement('label');pick.htmlFor=input.id;pick.textContent='选择卡图'
 input.onchange=async()=>{
  const file=input.files[0];input.value=''
  if(!file)return
  try{
   await applyPhotos({[key]:file})
   $('notice').textContent=label+'卡图已替换，尚未保存。'
  }catch{$('photoError').textContent='卡图无法读取，请选择 JPG 或 PNG 图片。'}
 }
 article.append(input,pick)
 $('cards').append(article)
}
$('album').onclick=()=>{
 if(running){running=false;sync()}
 for(const key in deck)displayCard(key,$('art-'+key))
 $('book').hidden=false
 $('close').focus()
}
$('close').onclick=()=>{$('book').hidden=true;$('album').focus()}

$('batch').onchange=async e=>{
 const files=Array.from(e.target.files)
 e.target.value=''
 if(!files.length)return
 if(files.length!==6){$('notice').textContent='请一次选满六张，或在下面逐张选择。';return}
 try{
  await applyPhotos(Object.fromEntries(batchKeys.map((k,i)=>[k,files[i]])))
  $('notice').textContent='六张卡图已贴上，请核对顺序后保存。'
 }catch{$('notice').textContent='导入失败，原卡组已保留。请选择可读取的 JPG 或 PNG。'}
}
$('saveFaces').onclick=async()=>{
 if(!Object.keys(photos).length){$('notice').textContent='请先选择卡图。';return}
 try{await storage('save');$('notice').textContent='卡图已保存在此浏览器。'}
 catch{$('notice').textContent='浏览器无法保存，当前页面仍可使用。'}
}
$('resetFaces').onclick=async()=>{
 revision++
 for(const k of batchKeys)setPhoto(k)
 try{await storage('reset');$('notice').textContent='已清除本机卡图。'}
 catch{$('notice').textContent='已暂时恢复默认，未能清除浏览器存档。'}
}
storage('get').then(async files=>{
 if(files&&!revision){await applyPhotos(files);$('notice').textContent='已载入本机卡图。'}
}).catch(()=>{$('notice').textContent='暂时无法读取本机卡图，可手动选择。'})
