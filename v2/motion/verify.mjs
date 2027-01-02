import {strict as assert} from 'node:assert'
import {moves,sample,enabled,scanPose,scanSeconds,summon} from './moves.js'

const empty={right:'none',shields:false}
const saber=summon(empty,'saber')
const both=summon(saber,'shields')
const claw=summon(both,'claw')
const shields=summon(claw,'claw')
assert.deepEqual(summon(shields,'shields'),empty)
assert.deepEqual(summon(claw,'saber'),both)
assert.deepEqual(summon(both,'saber'),shields)
const combinations=[
 [empty,['combo','hook','sweep','dash','fly','parry','evadeL','evadeR','counter']], [saber,['slash','jump']], [shields,['block']],
 [both,['slash','jump','block']], [claw,['block','fire']], [summon(claw,'shields'),['fire']]
]
function finite(values){
 for(const x of Object.values(values)){
  if(typeof x==='object')finite(x)
  else assert(Number.isFinite(x))
 }
}
for(const [gear,available] of combinations){
 const rest=sample('',0,gear)
 assert.deepEqual(Object.keys(moves).filter(k=>enabled(k,gear)),available)
 for(const [name,{time}] of Object.entries(moves)){
  if(!available.includes(name))assert.deepEqual(sample(name,.68,gear),rest)
  for(let i=0;i<=240;i++)finite(sample(name,i*time/240,gear))
  for(const k in rest){
   const actual=sample(name,time,gear)[k]
   const flat=x=>[x].flat(2)
   flat(actual).forEach((x,i)=>assert(Math.abs(x-flat(rest[k])[i])<1e-6))
  }
 }
}
for(let i=0;i<=480;i++){
 const pose=scanPose(scanSeconds*i/480,empty)
 finite(pose)
 const {tap,pick,show,insert,open,progress}=pose.scan
 assert(tap+pick+show+insert<=1.0001)
 assert(open>=0&&open<=1)
 if(progress>0&&progress<1)assert.equal(open,1)
}
assert.equal(scanPose(0,empty).scan.open,0)
assert.equal(scanPose(scanSeconds,empty).scan.open,0)
console.log('6 loadouts, 13 tracks and card timing passed')

import {summonFrame,summonSeconds,dropStart,contact} from './moves.js'
for(const [gear] of combinations){
 for(const key of ['shields','saber','claw']){
  if(key==='shields'?gear.shields:gear.right===key)continue
  let previous=Infinity
  const before=JSON.stringify(gear)
  for(let tick=0;tick<=520;tick++){
   const t=tick/120
   const {pose,shown}=summonFrame(t,gear,key)
   finite({...pose,drop:pose.drop?.height??0})
   if(t<dropStart){
    assert.deepEqual(shown,{...gear,right:'none'})
    assert(!pose.drop)
   }else{
    assert.deepEqual(shown,summon(gear,key))
    assert.equal(pose.drop.key,key)
    assert(pose.drop.height<=previous)
    assert(t<contact?pose.drop.height>0:pose.drop.height===0)
    previous=pose.drop.height
   }
  }
  assert.equal(before,JSON.stringify(gear))
  const end=summonFrame(summonSeconds,gear,key)
  const rest=sample('',0,end.shown)
  for(const k in rest){
   const target=[rest[k]].flat(2)
   ;[end.pose[k]].flat(2).forEach((x,i)=>assert(Math.abs(x-target[i])<1e-6,k))
  }
  // A reverse seek must not leave a landing transform in the next scan.
  assert(!summonFrame(.9,gear,key).pose.drop)
 }
}
console.log('All valid summon transitions and touchdown poses passed')

import {linkedPose,fadeTime,recovery} from './moves.js'
let pairs=0
for(const [gear,available] of combinations){
 for(const from of available)for(const to of available){
  const previous={move:from,t:recovery[from]}
  assert.deepEqual(linkedPose(to,0,gear,previous),sample(from,previous.t,gear))
  assert.deepEqual(linkedPose(to,fadeTime,gear,previous),sample(to,fadeTime,gear))
  for(let i=0;i<=60;i++)finite(linkedPose(to,fadeTime*i/60,gear,previous))
  pairs++
 }
}
console.log(pairs,'continuous crossfade combinations passed')
