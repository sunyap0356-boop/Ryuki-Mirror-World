// Optional developer regression test. Use a local Fit 13.3 file without
// adding it to the repository. No downloads or writes are needed.
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {Quaternion,Vector3} from 'three'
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
    assert(degrees<20,actor.bones[k].name+' rotation discontinuity at sample '+i)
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
