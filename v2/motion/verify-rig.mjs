// Optional developer regression test. Use a local Fit 13.3 file without
// adding it to the repository. No downloads or writes are needed.
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {Quaternion,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {rig} from './rig.js'
import {moves,sample,linkedPose,enabled,recovery,fadeTime,summonFrame,contact,summonSeconds} from './moves.js'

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
 // Check the two support points throughout the claw wind-up and thrust.
 const clawGear={right:'claw',shields:false}
 const feet=()=>[actor.limbs[0].foot.localToWorld(new Vector3(0,-.054,.096)),
                actor.limbs[1].foot.getWorldPosition(new Vector3())]
 actor.pose(sample('fire',0,clawGear),clawGear)
 const support=feet()
 for(let i=0;i<=234;i++){
  actor.pose(sample('fire',i/120,clawGear),clawGear)
  feet().forEach((p,k)=>assert(p.distanceTo(support[k])<.0005,'Foot slipped during release'))
 }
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
