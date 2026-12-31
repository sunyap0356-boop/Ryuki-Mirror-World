import * as T from 'three'

// Source images are never embedded. Build the three action thumbnails from
// the user's local geometry. A local photo may replace any face in the local browser.
export const deck={
 saber:['SWORD VENT','龙军刀','ATTACK 2000','#851084'],
 shields:['GUARD VENT','双肩盾','GUARD 2000','#17438e'],
 claw:['STRIKE VENT','龙爪','ATTACK 2000','#b3680a'],
 dragon:['DRAGREDER','无双龙','ATTACK 5000','#333632'],
 final:['FINAL VENT','最终降临','ATTACK 6000','#a00911'],
 survive:['SURVIVE','生存','', '#d1990b']
}
export function makeCard(){
 const edge=new T.MeshStandardMaterial({color:0x968573,metalness:.45,roughness:.52})
 const back=new T.MeshStandardMaterial({color:0x26161c,roughness:.42})
 const mesh=new T.Mesh(new T.BoxGeometry(.0355,.052,.00076),[edge,edge,edge,edge,new T.MeshBasicMaterial(),back])
 mesh.visible=false
 return mesh
}
function renderItem(renderer,scene,source,key){
 const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,6)
 stage.environment=scene.environment
 scene.children.filter(o=>o.isLight).forEach(o=>stage.add(o.clone()))
 const item=source.clone()
 item.visible=true
 item.rotation.set(...({saber:[.10,.03,.14],shields:[.15,.32,-.46],claw:[.18,-2.5,.24]})[key])
 item.position.set(0,0,0)
 stage.add(item)
 const bounds=new T.Box3().setFromObject(item,true)
 item.position.sub(bounds.getCenter(new T.Vector3()))
 const size=bounds.getSize(new T.Vector3())
 camera.zoom=1.89/Math.max(size.x,size.y)
 camera.position.z=2
 camera.updateProjectionMatrix()
 const w=renderer.domElement.width,h=renderer.domElement.height
 const side=Math.min(w,h,640)
 const saved=renderer.getViewport(new T.Vector4())
 const pixel=renderer.getPixelRatio()
 const tile=document.createElement('canvas');tile.width=tile.height=side
 try{
  renderer.setViewport(0,0,side/pixel,side/pixel)
  renderer.render(stage,camera)
  tile.getContext('2d').drawImage(renderer.domElement,0,h-side,side,side,0,0,side,side)
 }finally{renderer.setViewport(saved)}
 return tile
}
function face(key,art){
 const [title,,stat,color]=deck[key]
 const cv=document.createElement('canvas');cv.width=384;cv.height=560
 const c=cv.getContext('2d')
 function box(fill,x,y,w,h){c.fillStyle=fill;c.fillRect(x,y,w,h)}
 function metal(...colors){
  const m=c.createLinearGradient(0,0,0,560)
  for(let i=0;i<colors.length;i++)m.addColorStop(i/(colors.length-1),colors[i])
  return m
 }
 const gold=metal('#e59c23','#fff195','#a57111','#ffed85')
 const silver=metal('#787983','#eef0fd','#8d8c84','#e9eaed')
 box('#050606',0,0,384,560);box(gold,12,12,360,536);box('#050608',15,15,354,530)
 box(color,19,19,346,522)
 for(let i=0;i<7;i++){
  box('#fff39b',103+i*36,0,17,59);box(gold,105+i*36,0,13,57)
 }
 box('#101113',85,62,275,40);box(silver,87,64,271,36)
 c.fillStyle='#080909';c.font='900 27px Georgia,serif';c.textAlign='center';c.fillText(title,222,92,255)
 for(const side of [-1,1]){
  c.save();c.translate(52,67);c.scale(side,1)
  c.beginPath();c.moveTo(0,6)
  for(const [x,y] of [[10,-3],[13,-37],[17,-10],[23,-18],[21,1],[28,-4],[23,12],[4,36],[12,13],[1,20]])c.lineTo(x,y)
  c.closePath();c.fillStyle=gold;c.fill();c.restore()
 }
 const hot=c.createRadialGradient(202,283,6,190,280,227)
 hot.addColorStop(0,'#fff386');hot.addColorStop(.42,'#ee630a');hot.addColorStop(.75,'#762208');hot.addColorStop(1,'#160c08')
 box(hot,21,110,342,342)
 c.save();c.beginPath();c.rect(21,110,342,342);c.clip()
 for(let i=0;i<62;i++){
  c.translate(196,261);c.rotate(2.4*i)
  box('#ffdf671c',45+i%5*20,0,200,i%8+2)
  c.rotate(-2.4*i);c.translate(-196,-261)
 }
 c.shadowColor='#200800';c.shadowBlur=10;c.drawImage(art,21,110,342,342);c.restore()
 box('#090909',21,452,342,86)
 for(let i=0;i<2;i++)box(gold,23+i*40,456,35,13)
 box(silver,23,479,227,54);box(silver,255,479,105,54)
 c.fillStyle='#8e1614';c.font='bold 16px sans-serif';c.fillText(stat.split(' ')[0],308,498)
 c.fillStyle='black';c.font='bold 31px monospace';c.fillText('2000',308,525)
 for(let i=0;i<52;i++)box('#1d2125',33+i*4,488,i%3+1,35)
 return cv
}
export function localDeck(renderer,scene,actor){
 const images={}
 for(const [key,item] of Object.entries({saber:actor.sword,shields:actor.sl,claw:actor.claw})){
  images[key]=face(key,renderItem(renderer,scene,item,key))
 }
 // Only the front (+Z) receives the chosen image. Never paint labels,
 // borders or a second illustration over the source artwork.
 const front=actor.card.material[4]
 function select(key,custom){
  const source=custom||images[key]
  if(!source||source===front.map?.image)return
  front.map?.dispose()
  front.map=new T.Texture(source)
  front.map.colorSpace=T.SRGBColorSpace
  front.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  front.map.needsUpdate=true
  front.needsUpdate=true
 }
 select('saber')
 return {images,select}
}
