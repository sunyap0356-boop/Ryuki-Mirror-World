import {deck} from './cards.js'
import {stage} from './stage.js'
import {moves,summon,enabled,scanSeconds} from './moves.js'

const $=id=>document.getElementById(id)
const names={saber:'龙军刀',shields:'双肩盾',claw:'龙爪'}
const angles={scan:6,combo:-56,slash:-33,jump:-62,block:-29,fire:-68}
const steps=[[.35,'伸手开盖'],[.61,'打开龙召机'],[1.07,'腰带取卡'],[1.8,'亮卡'],[2.19,'对准卡槽'],[2.44,'插卡'],[2.75,'推盖'],[Infinity,'收势']]
let view,gear=summon({},''),pending='',move='',t=0,running=false,busy=false
let dirty=false,last,frames=0,from=0
const ready=()=>view?.actor&&!busy
const length=()=>pending?scanSeconds:moves[move]?.time||0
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
function timeline(){
 $("face").hidden=!pending||t<.94||t>=2.69
 $('seek').value=length()?1000*t/length():0
 $('duration').textContent=t.toFixed(2)+' s'
 $('time').textContent=length()?(t/length()*100).toFixed(0)+'%':''
 $('status').textContent=busy?'正在读取…':!ready()?'等待导入':pending?steps.find(([end])=>t<end)[1]:
    move?moves[move].name:gear.shields||gear.right!=='none'?'已装备':'空手架势'
}
function sync(){
 for(const k in names){
   $(k).disabled=!ready()||!!pending
   $(k).setAttribute('aria-pressed',String(active(k)))
   $(k).dataset.pending=String(pending===k)
 }
 for(const k in moves)$(k).disabled=!ready()||!!pending||!enabled(k,gear)
 $('track').textContent=pending?'召唤 · '+names[pending]:moves[move]?.name||'待机'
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
function start(key=''){
 move=key;t=0;running=!!key;last=undefined
 frame();sync()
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
 label.textContent=m.requires;el.append(label)
 el.onclick=()=>{if(ready()&&!pending&&enabled(k,gear))start(k)}
 $('moves').append(el)
}
$('stop').onclick=()=>{
 if(!pending)gear=summon(gear,'')
 pending='';start()
}
$('play').onclick=()=>{
 if(!ready()||!move)return
 if(t>=length())t=0
 running=!running;last=undefined;sync()
}
$('seek').oninput=()=>{
 if(!move)return
 running=false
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
  t=Math.min(length(),t+dt*Number($('speed').value))
  if(t>=length()){
    running=false
    if(pending){
      gear=summon(gear,pending)
      pending='';start()
    }else sync()
  }else timeline()
 }
 dirty=false
 // The right hand is free while it operates the reader. Cancel restores
 // the equipped inventory without committing the pending selection.
 const shown=pending?{...gear,right:'none'}:gear
 const tris=view.draw(move,t,shown)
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

const custom={}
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
 if(custom[key])cards.images[key]=custom[key]
 cards.select(key)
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
  const url=URL.createObjectURL(file)
  try{
   const img=new Image();img.src=url;await img.decode()
   const cv=document.createElement('canvas');cv.width=384;cv.height=560
   cv.getContext('2d').drawImage(img,0,0,384,560)
   custom[key]=cv;displayCard(key,face)
   if(pending===key){selectCard(key);dirty=true}
   $('photoError').textContent=''
  }catch{$('photoError').textContent='卡图无法读取，请选择 JPG 或 PNG 图片。'}
  finally{URL.revokeObjectURL(url)}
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
