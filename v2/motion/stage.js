import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {rig,V} from './rig.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {dashDistance,sample,linkedPose,enabled,summonFrame,summonSeconds,contact,release} from './moves.js'
import {makeCard,localDeck} from './cards.js'
import {projectile} from './effects.js'

export function stage(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.025,20)
 const controls=new OrbitControls(camera,canvas)
 controls.minDistance=.46;controls.maxDistance=6
 const room=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer)
 scene.environment=pm.fromScene(room,.04).texture
 scene.environmentIntensity=.73
 room.dispose();pm.dispose()
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15
 function sun(color,strength,position){
  const light=new T.DirectionalLight(color,strength);light.position.copy(position);scene.add(light)
 }
 sun(0xffefe4,2.4,V(-3,5,2));sun(0xbfdfff,2.9,V(1,2,-3));sun(0xffffff,.58,V(3,1,1))
 const floor=new T.Mesh(new T.CircleGeometry(3,112),new T.MeshStandardMaterial({color:0x242932,metalness:.32,roughness:.73}))
 floor.rotation.x=-Math.PI/2;floor.position.y=-.01;scene.add(floor)
 const grid=new T.GridHelper(5,32,0x505966,0x454c57)
 grid.position.y=-.009;grid.material.transparent=true;grid.material.opacity=.22;scene.add(grid)
 const rings=[]
 for(const r of [.48,.496,1.25]){
   const circle=new T.Mesh(new T.RingGeometry(r-.0018,r,128),new T.MeshBasicMaterial({color:0x77808a,transparent:true,opacity:.56}))
   circle.rotation.x=-Math.PI/2;circle.position.y=-.008;scene.add(circle);rings.push(circle)
 }
 const cv=document.createElement('canvas');cv.width=cv.height=128
 const ctx=cv.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#000000ed');g.addColorStop(.5,'#00000088');g.addColorStop(1,'#00000000')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(cv)
 const shadows=[0,1,2].map(()=>{
  const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}))
  m.rotation.x=-Math.PI/2;scene.add(m);m.visible=false;return m
 })
 const fx=projectile(scene)
 let actor=null
 // Freeze three real poses at different distances. Shared geometry,
 // independent skeletons. No frame history, so scrubbing is deterministic.
 const carrier=new T.Group()
 scene.add(carrier)
 let echoes=[]
 const wake=new T.Group()
 scene.add(wake)
 const wind=new T.MeshBasicMaterial({color:0xffbd86,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 for(let i=0;i<17;i++){
   const line=new T.Mesh(new T.ConeGeometry(.002+i%3*.0007,.32+(i%5)*.115,5),wind)
   line.rotation.x=-Math.PI/2
   line.position.set((i%2?1:-1)*(.135+.11*Math.cos(i*3.8)),.055+(i*7%17)*.046,-.27-(i%4)*.102)
   wake.add(line)
 }
 function clearEchoes(){
   for(const {ghost,mat} of echoes){
     scene.remove(ghost)
     ghost.traverse(o=>o.skeleton?.dispose())
     mat.dispose()
   }
   echoes=[]
 }
 function rush(t,gear){
   const smooth=T.MathUtils.smoothstep
   const distance=dashDistance(t)
   const follow=1.25*T.MathUtils.smootherstep(t,.366,.776)
   carrier.position.z=0
   carrier.updateMatrixWorld(true)
   grid.position.z=-(follow%(.15625))
   for(const r of rings){
     r.position.z=follow<.625?-follow:1.25-follow
     r.material.opacity=.56*Math.abs(1-1.6*follow)
   }
   wake.visible=t>.30&&t<.687
   wake.position.z=distance-follow
   wind.opacity=.72*smooth(t,.30,.446)*(1-smooth(t,.49,.687))
   if(!echoes.length&&t>.33&&t<.813){
     for(const [at,color] of [[.335,0xf63228],[.401,0xff5131],[.453,0xff9b62]]){
       actor.pose(sample('dash',at,gear),gear)
       const ghost=clone(actor.root)
       const mat=new T.MeshPhongMaterial({color,emissive:0x621010,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
       ghost.traverse(o=>{if(o.isMesh)o.material=mat})
       scene.add(ghost)
       echoes.push({at,mat,ghost})
     }
   }
   for(const {at,mat,ghost} of echoes){
     const age=t-at
     mat.opacity=.295*smooth(age,.005,.068)*(1-smooth(age,.073,.349))
     ghost.visible=mat.opacity>.004
     ghost.position.z=actor.root.position.z+dashDistance(at)-follow
   }
 }

 function resize(w,h,dpr=1){
  renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)
  camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 let framing=0,follow=null
 function trackShot(t){
  if(!follow)return
  const ease=T.MathUtils.smoothstep
  const reach=ease(t,.70,release+.06)*(1-ease(t,1.91,2.58))
  const pan=ease(t,1.19,release+.52)*(1-ease(t,2.03,2.68))
  const z=.20*reach+.53*pan
  const y=-.06*ease(t,.34,.60)*(1-ease(t,.6,.98))
  const ratio=1+(Math.max(1.35,2.28/camera.aspect)/Math.max(1.19,1.06/camera.aspect)-1)*(.24*reach+.76*pan)
  const offset=camera.position.clone().sub(controls.target).multiplyScalar(ratio/follow.ratio)
  controls.target.y+=y-follow.y
  controls.target.z+=z-follow.z
  camera.position.copy(controls.target).add(offset)
  follow={ratio,y,z}
  controls.update()
 }
 function zoomForDrop(t){
  const u=T.MathUtils.smoothstep(t,2.67,3.37)*(1-T.MathUtils.smoothstep(t,contact,summonSeconds))
  const finish=T.MathUtils.smoothstep(t,contact+.02,summonSeconds)
  // Dolly back to reveal the falling gear. Preserve manual orbit and zoom.
  const target=.671+.10*u-.171*finish
  const span=Math.max(.79,.72/camera.aspect)
  const factor=1+u*(Math.max(1.86,1.27/camera.aspect)/span-1)+finish*(Math.max(1.29,1.26/camera.aspect)/span-1)
  const offset=camera.position.clone().sub(controls.target).multiplyScalar(factor/framing.factor)
  controls.target.y+=target-framing.target
  camera.position.copy(controls.target).add(offset)
  framing={target,factor}
  controls.update()
 }
 // Move on a camera arc rather than a chord through the actor.
 let travel=null
 controls.addEventListener('start',()=>{travel=null})
 function easeView(t){
  if(!travel)return
  const {a,b,from,to}=travel
  const k=T.MathUtils.smootherstep(t,0,.415)
  controls.target.lerpVectors(from,to,k)
  const yaw=Math.atan2(Math.sin(b.theta-a.theta),Math.cos(b.theta-a.theta))
  camera.position.setFromSphericalCoords(
   T.MathUtils.lerp(a.radius,b.radius,k),T.MathUtils.lerp(a.phi,b.phi,k),a.theta+yaw*k
  ).add(controls.target)
  if(k===1)travel=null
  controls.update()
 }
 function frame(angle=-48,action='',animate=false){
  const from=controls.target.clone()
  const start=new T.Spherical().setFromVector3(camera.position.clone().sub(from))
  travel=null
  const scan=action==='scan',jump=action==='jump'||action==='fly',fire=action==='fire'
  const slash=action==='slash',width=scan?.72:fire?1.06:jump?1.38:slash?2.03:action==='dash'?2.1:action==='counter'?1.67:['combo','hook','sweep'].includes(action)?1.58:1.26
  const d=Math.max(scan?.79:fire?1.19:jump?1.98:slash?1.76:action==='dash'?1.54:1.34,width/camera.aspect)/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2)))
  controls.target.set(0,scan?.671:jump?.79:slash?.69:.50,fire?.145:slash?.20:action==='dash'?.34:(action==='combo'||action==='hook')?.21:.115)
  follow=fire?{ratio:1,y:0,z:0}:null
  framing=scan?{target:.671,factor:1}:null
  const a=angle*Math.PI/180
  const aim=V(Math.sin(a)*d,.105*d,Math.cos(a)*d)
  if(animate){
   travel={from,to:controls.target.clone(),a:start,b:new T.Spherical().setFromVector3(aim)}
   controls.target.copy(from)
   return
  }
  camera.position.copy(aim).add(controls.target)
  controls.update()
 }
 function disposeTree(root){
  const garbage=new Set()
  root.traverse(o=>{
   if(o.geometry)garbage.add(o.geometry)
   if(o.skeleton) garbage.add(o.skeleton)
   for(const m of [o.material].flat().filter(Boolean)){
    garbage.add(m)
    for(const t of Object.values(m))if(t?.isTexture)garbage.add(t)
   }
  })
  garbage.forEach(x=>{x.dispose();x.image?.close?.()})
 }
 async function load(file){
  if(file.size>90*1048576)throw Error('请选择 Fit 13.3 轻量版或移动版')
  const buf=await file.arrayBuffer(),v=new DataView(buf)
  if(v.getUint32(0,true)!==0x46546c67 || v.getUint32(8,true)!==buf.byteLength)throw Error('GLB 文件不完整')
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,v.getUint32(12,true))))
  if([...json.buffers,...json.images||[]].some(e=>e.uri))throw Error('仅支持贴图内嵌的 GLB')
  const data=await new GLTFLoader().parseAsync(buf,'')
  let next
  try{next=rig(data,makeCard());next.deck=localDeck(renderer,scene,next)}catch(e){data.scenes.forEach(disposeTree);throw e}
  if(actor){clearEchoes();carrier.remove(actor.root);disposeTree(actor.root)}
  actor=next;carrier.add(actor.root);fx.hide()
  frame()
  return actor
 }
 function draw(move,time,gear,pending,previous){
  easeView(time)
  if(move==='fire')trackShot(time)
  if(actor){
    rush(move==='dash'&&enabled(move,gear)?time:0,gear)
    if(move==='scan'){
     const {pose,shown}=summonFrame(time,gear,pending)
     if(framing)zoomForDrop(time)
     actor.pose(pose,shown)
    }else actor.pose(linkedPose(move,time,gear,previous),gear)
    if(move==='dash'&&enabled(move,gear))carrier.position.z=wake.position.z
    if(move==='fire'&&enabled(move,gear))fx.update(time,actor,gear)
    else fx.hide()
    shadows.forEach((m,i)=>{
     const p=(i===2?actor.bones[0]:actor.limbs[i].foot).getWorldPosition(V())
     m.visible=true;m.position.set(p.x,-.006,p.z+(i<2?.032:0))
     m.scale.set(i===2?.7:.205,i===2?.53:.295,1)
     m.material.opacity=i===2?.4:Math.max(0,1-4*Math.max(0,p.y-.055))
    })
  }
  renderer.render(scene,camera)
  return renderer.info.render.triangles
 }
 return {load,draw,finishDrop:()=>{if(framing)zoomForDrop(summonSeconds)},renderer,scene,camera,controls,frame,resize,fx,get actor(){return actor}}
}
