// Optional developer regression test. Use a local Fit 13.3 file without
// adding it to the repository. No downloads or writes are needed.
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {Quaternion,Vector3,Box3,Triangle} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {rig} from './rig.js'
import {release,fireEnd,moves,sample,linkedPose,enabled,recovery,fadeTime,summonFrame,contact,summonSeconds} from './moves.js'

async function character(path){
 const buffer=fs.readFileSync(path)
 const end=20+buffer.readUInt32LE(12)
 const json=JSON.parse(buffer.subarray(20,end))
 assert(!json.buffers.some(b=>b.uri),'Embedded GLB only')
 // Skip material decoding in Node. All buffer changes are in memory.
 delete json.images
 delete json.textures
 delete json.materials
 for(const mesh of json.meshes)for(const p of mesh.primitives)delete p.material
 const chunk=Buffer.from(JSON.stringify(json))
 assert(chunk.length<=end-20)
 buffer.fill(32,20,end)
 chunk.copy(buffer,20)
 const bytes=buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.length)
 return rig(await new GLTFLoader().parseAsync(bytes,''))
}

async function run(){
 const actor=await character(process.argv[2])
 const empty={right:'none',shields:false}
 const loadouts=['none','saber','claw'].flatMap(right=>[false,true].map(shields=>({right,shields})))
 let peak=0
 function measure(duration,at){
  let last
  for(let i=0;i<=Math.ceil(duration*120);i++){
   at(Math.min(duration,i/120))
   const qs=actor.bones.map(b=>b.getWorldQuaternion(new Quaternion()))
   if(last)for(let k=0;k<qs.length;k++){
    const degrees=qs[k].angleTo(last[k])*180/Math.PI
    assert(degrees<9,actor.bones[k].name+' rotation discontinuity at sample '+i)
    peak=Math.max(peak,degrees)
   }
   last=qs
  }
 }
 for(const gear of loadouts){
  const active=Object.keys(moves).filter(k=>enabled(k,gear))
  for(const move of active){
   measure(moves[move].time,t=>actor.pose(sample(move,t,gear),gear))
   for(const next of active){
    const last={move,t:recovery[move]}
    measure(fadeTime,t=>actor.pose(linkedPose(next,t,gear,last),gear))
   }
  }
 }
 // The left leg supports the step. On the right, check that the toe
 // moves back only during the step and stays planted through recoil.
 const clawGear={right:'claw',shields:false}
 const position=node=>node.getWorldPosition(new Vector3())
 const [right,left]=actor.limbs
 const ball=()=>right.foot.localToWorld(new Vector3(0,-.054,.096))
 const knee=leg=>{
  const k=position(leg.shin)
  return position(leg.thigh).sub(k).angleTo(position(leg.foot).sub(k))*180/Math.PI
 }
 actor.pose(sample('fire',0,clawGear),clawGear)
 const front=position(left.foot),start=ball()
 let rear
 for(let i=0;i<=Math.ceil(moves.fire.time*120);i++){
  const t=i/120
  actor.pose(sample('fire',t,clawGear),clawGear)
  const toe=ball()
  assert(position(left.foot).distanceTo(front)<.0005,'Left foot drift at '+t)
  assert(toe.y>-.0005&&toe.y<.02,'Right toe clearance at '+t)
  if(t<=.93||t>=2.19)assert(toe.distanceTo(start)<.0005,'Right foot did not reset')
  if(t>=1.25&&t<=1.78){
   rear??=toe
   assert(rear.z<start.z-.05&&Math.abs(rear.y)<.0005)
   assert(toe.distanceTo(rear)<.0005,'Right toe slipped after landing at '+t)
  }
  if(t>=release-.10&&t<=release+.075){
   assert(knee(right)>169&&knee(right)<177,'Right leg extension at '+t)
   assert(knee(left)<115,'Front leg must stay flexed')
   assert(position(right.foot).z<position(right.shin).z&&position(right.shin).z<position(right.thigh).z)
  }
 }
 console.log('Right step, launch extension, planted support and recovery passed')
 // Release should follow a distinct rise and a shoulder-led thrust.
 // Compare forward velocity peaks on world positions, not local Euler angles.
 const track=[]
 const arm=actor.limbs[0]
 for(let i=0;i<=Math.round(120*release);i++){
  const pose=sample('fire',i/120,clawGear)
  actor.pose(pose,clawGear)
  const shoulder=position(arm.upper),elbow=position(arm.fore),hand=position(arm.hand)
  const angle=shoulder.clone().sub(elbow).angleTo(hand.clone().sub(elbow))*180/Math.PI
  assert(angle>40&&angle<178,'Collapsed or locked firing elbow at sample '+i)
  track.push({hip:position(actor.bones[0]),shoulder,hand,mouth:actor.mouth(),lean:pose.lean})
 }
 const peakFrame=key=>{
  let at=1
  const dz=i=>track[i+1][key].z-track[i-1][key].z
  for(let i=2;i<track.length-1;i++)if(dz(i)>dz(at))at=i
  return at
 }
 const low=track[68],standing=track[118],shot=track.at(-1)
 assert(low.hip.y<standing.hip.y-.12)
 assert(standing.lean<.1&&shot.lean>.49)
 assert(standing.hand.z<.08&&shot.hand.z>standing.hand.z+.44)
 assert(peakFrame('hip')<peakFrame('shoulder')&&peakFrame('shoulder')<peakFrame('hand'))
 assert(shot.mouth.z>=Math.max(...track.map(f=>f.mouth.z))-.002)
 assert(actor.breath().z>.99)
 assert(recovery.fire>fireEnd)
 console.log('Crouch, support, elbow range, forward drive and launch timing passed')
 // Inspect world positions on the fully assembled rig. Local keys alone
 // cannot detect a reversed swing or a wrist overtaking the shoulder.
 // Conservative clearance check in helmet space. Test whole triangles
 // against the measured helmet box, not only a wrist joint or fingertip.
 const neck=actor.bones[2]
 const toHead=neck.matrixWorld.clone().invert()
 const helmetBox=new Box3(),point=new Vector3(),tri=new Triangle()
 actor.root.getObjectByName('Helmet').traverse(o=>{
   if(!o.isMesh)return
   const m=toHead.clone().multiply(o.matrixWorld)
   const a=o.geometry.attributes.position
   for(let i=0;i<a.count;i++)helmetBox.expandByPoint(point.fromBufferAttribute(a,i).applyMatrix4(m))
 })
 assert(!helmetBox.isEmpty())
 const arms=new Set(actor.limbs.flatMap(l=>[l.upper,l.fore,l.hand]).map(b=>b.indexInRig))
 const skin=actor.mesh.geometry.attributes.skinIndex
 const idx=actor.mesh.geometry.index.array,faces=[]
 for(let i=0;i<idx.length;i+=3){
   const a=idx[i],b=idx[i+1],c=idx[i+2]
   if([a,b,c].some(j=>arms.has(skin.getX(j))))faces.push(a,b,c)
 }
 const ids=[...new Set(faces)],points=[]
 for(const i of ids)points[i]=new Vector3()
 assert(ids.length>0)
 function checkClearance(move,t){
   toHead.copy(neck.matrixWorld).invert().multiply(actor.mesh.matrixWorld)
   for(const i of ids)actor.mesh.getVertexPosition(i,points[i]).applyMatrix4(toHead)
   for(let i=0;i<faces.length;i+=3){
     tri.set(points[faces[i]],points[faces[i+1]],points[faces[i+2]])
     if(helmetBox.intersectsTriangle(tri))assert.fail(move+' arm entered helmet box at '+t)
   }
 }
 function motionFrames(move,gear){
  const frames=[]
  for(let i=0;i<=Math.floor(moves[move].time*120);i++){
   const t=i/120,pose=sample(move,t,gear)
   actor.pose(pose,gear)
   if(['combo','hook','sweep','fly'].includes(move))checkClearance(move,t)
   const shoulder=position(right.upper),elbow=position(right.fore),hand=position(right.hand)
   const angle=shoulder.clone().sub(elbow).angleTo(hand.clone().sub(elbow))*180/Math.PI
   const sole=actor.mesh.localToWorld(actor.mesh.getVertexPosition(174,new Vector3()))
   const knuckles=right.hand.localToWorld(new Vector3(-.032,-.054,.009))
   frames.push({look:new Vector3(0,0,1).applyQuaternion(actor.bones[2].getWorldQuaternion(new Quaternion())),jab:position(left.hand),t,sole,knuckles,hip:position(actor.bones[0]),shoulder,hand,angle,brace:pose.brace,
    foot:position(right.foot),support:position(left.foot),tip:actor.sword.localToWorld(tip.clone())})
  }
  return frames
 }
 // The outermost vertex in the assembled saber is its point.
 const tip=new Vector3()
 actor.sword.traverse(o=>{
  const attr=o.geometry?.attributes.position
  if(!attr)return
  for(let i=0;i<attr.count;i++){
   const v=actor.sword.worldToLocal(o.localToWorld(new Vector3().fromBufferAttribute(attr,i)))
   if(v.lengthSq()>tip.lengthSq())tip.copy(v)
  }
 })
 function fastest(frames,key){
  let best=-1,time=0
  for(let i=1;i<frames.length;i++){
   const d=frames[i][key].distanceToSquared(frames[i-1][key])
   if(d>best){best=d;time=frames[i].t}
  }
  return time
 }
 const hook=motionFrames('hook',empty),chain=motionFrames('combo',empty)
 assert(chain[33].jab.z>.42&&chain[90].hand.z>.45,'Missing lead punches')
 assert(chain[63].jab.z<.23&&chain[120].hand.z<.22,'Slow guard return')
 const crossDrive=chain.slice(56,94)
 assert(fastest(crossDrive,'hip')<fastest(crossDrive,'shoulder'))
 assert(fastest(crossDrive,'shoulder')<fastest(crossDrive,'hand'))
 assert(chain[126].foot.y>.11&&chain[135].hip.x>.11,'Rear foot dragged into turn')
 assert(chain[240].hip.y<chain[258].hip.y-.02,'No landing compression')
 for(const [frames,at] of [[hook,0],[chain,99]]){
   assert(frames.every(f=>f.sole.distanceTo(frames[0].sole)<.0005),'Spin pivot moved')
   assert(frames[at+96].foot.y>.75&&frames[at+96].foot.z>.58,'Low kick')
   assert(frames[at+91].foot.x>.32&&frames[at+109].foot.x<-.08,'No lateral sweep')
   assert(frames.at(-1).foot.distanceTo(frames[0].foot)<.0005,'Rear foot did not land')
 }
 const fly=motionFrames('fly',empty)
 assert(fly[117].foot.y>.76&&fly[117].support.y>.25&&fly[183].support.distanceTo(front)<.0005)
 const guard=motionFrames('parry',empty)
 assert(guard[48].jab.x<-.1&&guard[66].hip.z<guard[48].hip.z-.04)
 assert(motionFrames('evadeL',empty)[48].hip.x>.16&&motionFrames('evadeR',empty)[48].hip.x<-.16)
 const counter=motionFrames('counter',empty),dash=motionFrames('dash',empty)
 assert(counter[50].hip.z<-.13&&counter[119].hand.z>.43)
 assert(dash[32].hip.y<.39&&dash[76].hand.z>.43)
 console.log('Helmet clearance, high kicks, footwork and rush passed')
 const full=motionFrames('sweep',empty)
 assert(full[37].jab.z>.36&&full[84].jab.z<.26,'Jab must extend and retract')
 const combo=full.slice(48).map(f=>({...f,t:f.t-.4}))
 const punch=combo.filter(f=>f.t<.51)
 assert(punch.every(f=>f.angle>35&&f.angle<176),'Punch elbow folded or locked')
 assert(fastest(punch,'hip')<fastest(punch,'shoulder'))
 assert(fastest(punch,'shoulder')<fastest(punch,'hand'))
 assert(combo[54].hand.z>.39&&combo[84].hand.z<.16,'Cross did not return before kick')
 // Test the skinned forefoot. The ankle must turn around the shoe's
 // contact point during the kick, then return to its initial position.
 assert(full.every(f=>f.sole.distanceTo(combo[0].sole)<.0005),'Support shoe slid')
 assert(combo[145].support.distanceTo(front)>.02,'Heel did not turn')
 assert(combo.at(-1).support.distanceTo(front)<.0005,'Heel did not reset')
 const contactWindow=combo.slice(48,61).map(f=>f.knuckles.y)
 assert(Math.max(...contactWindow)-Math.min(...contactWindow)<.012,'Punch dropped at extension')
 // A full turn through the rear hemisphere followed by a high lateral sweep.
 assert(combo[145].look.z<-.7&&combo[187].look.z>.9,'Head must spot the target before contact')
 assert(combo[175].foot.x>.4&&combo[199].foot.x<-.18)
 assert(combo[187].foot.y>.58&&combo[187].foot.z>.61)
 assert(combo.at(-1).foot.distanceTo(full[0].foot)<.0005,'Kicking foot did not land')
 const saber={right:'saber',shields:false}
 const cut=motionFrames('slash',saber),jump=motionFrames('jump',saber)
 assert(fastest(cut.slice(0,97),'hand')<fastest(cut.slice(0,97),'tip'))
 assert(cut[54].tip.y>1&&cut[100].tip.y<.4)
 // Return sweep crosses the centre in the opposite direction at chest height.
 assert(cut[132].tip.x>.38&&cut[156].tip.x<-.48)
 for(let i=133;i<=156;i++){
   assert(cut[i].tip.x<cut[i-1].tip.x&&Math.abs(cut[i].tip.y-.73)<.09)
 }
 assert(cut[216].tip.y>1.3&&cut[276].tip.y<.4&&cut[276].tip.z>.88)
 for(let i=252;i<=276;i++)assert(cut[i].tip.y<cut[i-1].tip.y&&Math.abs(cut[i].tip.x)<.13)
 for(let i=62;i<=96;i++){
  assert(cut[i].tip.x>cut[i-1].tip.x&&cut[i].tip.y<cut[i-1].tip.y,'Blade reversed mid-cut')
 }
 assert(fastest(jump,'tip')>1.05&&fastest(jump,'tip')<1.4,'Sword speed must peak during descent')
 assert(jump[111].support.y>.25&&jump[180].support.distanceTo(front)<.0005)
 for(const g of loadouts.filter(g=>g.shields)){
  const block=motionFrames('block',g)
  assert(block.slice(53,122).every(f=>f.brace>.86),'Guard opened on impact')
  assert(block[110].hand.z<block[82].hand.z-.06&&block[116].hip.y<block[82].hip.y-.014)
  assert(block.every(f=>f.support.distanceTo(front)<.0005))
 }
 console.log('Jab, cross, spin kick, triple cut, jump and all three guards passed')
 const targets={saber:[actor.sword],shields:[actor.sl,actor.sr],claw:[actor.claw]}
 for(const [key,nodes] of Object.entries(targets)){
  const position=o=>o.getWorldPosition(new Vector3())
  let previous
  measure(summonSeconds,t=>{
   const {pose,shown}=summonFrame(t,empty,key)
   actor.pose(pose,shown)
   if(key==='saber')assert(!actor.sl.visible&&!actor.sr.visible)
   if(key==='shields')assert(!actor.sword.visible&&!actor.claw.visible)
   const locations=nodes.map(position)
   if(previous&&t<contact)for(const [i,v] of locations.entries())assert(v.y<previous[i].y)
   if(pose.drop)previous=locations
  })
  const landed=nodes.map(position)
  const {shown}=summonFrame(summonSeconds,empty,key)
  actor.pose(sample('',0,shown),shown)
  nodes.forEach((node,i)=>assert(landed[i].distanceTo(position(node))<1e-6))
 }
 console.log('Drop and joint continuity passed. Peak joint step at 120 Hz (degrees)',peak.toFixed(2))
}
run().catch(error=>{console.error(error);process.exitCode=1})
