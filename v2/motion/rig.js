// Fit 13.3. Joint landmarks are measured in thousandths of standing height.
// Work on a newly loaded scene. No writes to the user's source file.
import * as T from 'three'
export const V=(...a)=>new T.Vector3(...a), Q=()=>new T.Quaternion()
const point=(x,y,z)=>V(x,y,z).multiplyScalar(.001)
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const rot=(x,y,z)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const up=V(0,1,0), forward=V(0,0,1)
const align=(a,b)=>Q().setFromUnitVectors(a.clone().normalize(),b.clone().normalize())
// Transport the arm through the forward direction. When an overhead
// strike is almost opposite to the bind direction, a single shortest
// arc has no stable rotation axis and can flip the bracer.
const armTurn=(bind,dir)=>align(forward,dir).multiply(align(bind,forward))
function frame(axis,normal){
 const x=axis.clone().normalize(), z=V().crossVectors(x,normal).normalize()
 return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,V().crossVectors(z,x),z))
}
export function rig(gltf,card=new T.Group()){
 const root=gltf.scene.getObjectByName('ROOT')
 const kit=gltf.scenes.find(s=>s.name==='Fit13_Equipment')
 const get=n=>root?.getObjectByName(n)||kit?.getObjectByName(n)
 const body=get('Body'), {DragSaber:sword,DragClaw:claw,DragShield_L:sl,DragShield_R:sr}=
   Object.fromEntries(['DragSaber','DragClaw','DragShield_L','DragShield_R'].map(n=>[n,get(n)]))
 if(!root||!kit||!body?.isMesh||body.isSkinnedMesh||!sword||!claw||!sl||!sr||!get('DragVisor')||
    body.geometry.attributes.position.count!==23117)throw Error('请选择未导出快照的 Fit 13.3 完整人物 GLB')
 const bones=[], limbs=[]
 function joint(name,parent,rest){
   const b=new T.Bone()
   b.name=name
   b.rest=rest
   b.indexInRig=bones.length
   b.position.copy(rest).sub(parent.rest||V())
   b.restOffset=b.position.clone()
   b.world=Q()
   parent.add(b); bones.push(b)
   return b
 }
 const hip=joint('Pelvis',root,point(5,516,-4))
 const chest=joint('Spine',hip,point(5,615,0))
 const head=joint('Neck',chest,point(5,838,-5))
 for(const s of [-1,1]){
   const tag=s<0?'R':'L'
   const upper=joint('UpperArm_'+tag,chest,point(5+s*132,780,-11))
   const fore=joint('Forearm_'+tag,upper,point(5+s*183,656,-5))
   const hand=joint('Hand_'+tag,fore,point(5+s*258,540,24))
   const thigh=joint('Thigh_'+tag,hip,point(4+s*53,514,-5))
   const shin=joint('Shin_'+tag,thigh,point(2+s*83,331,0))
   const foot=joint('Foot_'+tag,shin,point(s*126,54,-40))
   const pad=joint('Kneecap_'+tag,thigh,shin.rest.clone())
   limbs.push({s,tag,upper,fore,hand,thigh,shin,foot,pad})
 }
 const [right,left]=limbs
 root.updateMatrixWorld(true)
 const geo=body.geometry, pos=geo.attributes.position
 const indices=[],weights=[]
 for(let i=0;i<pos.count;i++){
   const v=V().fromBufferAttribute(pos,i).multiplyScalar(1000)
   const {x,y,z}=v, a=Math.abs(x-4)
   const {s,upper,fore,hand,thigh,shin,foot}=limbs[Number(x>4)]
   const w=[]
   const add=(b,k)=>{if(k>0)w.push([b.indexInRig,k])}
   const arm=y>432?smooth(0,1,(a-95-Math.max(0,737-y)*.46)/33):0
   if(arm>0){
     const elbow=smooth(-31,31,(656-y)*.87+(a-183)*.49)
     const wrist=smooth(528,552,y)
     add(upper,arm*(1-elbow));add(fore,arm*elbow*wrist);add(hand,arm*elbow*(1-wrist))
     // Fold the joined Tripo fingertips into a compact glove, retaining the cuff.
     const d=V(.522*s,-.847,.158).normalize(), from=v.clone().sub(hand.rest.clone().multiplyScalar(1000))
     const t=from.dot(d)
     if(t>42 && y<539 && a>220){
       const curl=Math.min((t-42)/65,1)
       v.addScaledVector(d,-(t-42)*(.22+.59*curl))
       v.addScaledVector(V(-s*.85,-.52,0),23*curl*curl)
       pos.setXYZ(i,v.x*.001,v.y*.001,v.z*.001)
     }
   }
   const leg=(1-arm)*smooth(0,1,(533-y+Math.min(12,(a-50)*.25))/76)
   const knee=1-smooth(300,363,y), ankle=1-smooth(38,80,y)
   add(thigh,leg*(1-knee));add(shin,leg*knee*(1-ankle));add(foot,leg*ankle)
   const core=1-arm-leg, neck=smooth(820,855,y)*(1-smooth(38,80,a))
   const torso=smooth(591,688,y)
   add(head,core*neck);add(chest,core*(torso-neck));add(hip,core*(1-torso))
   w.sort((a,b)=>b[1]-a[1]);w.length=Math.min(w.length,4)
   const sum=w.reduce((acc,p)=>acc+p[1],0)
   for(let j=0;j<4;j++){indices.push(w[j]?.[0]??0);weights.push((w[j]?.[1]??0)/sum)}
 }
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 pos.needsUpdate=true
 const mesh=new T.SkinnedMesh(geo,body.material)
 mesh.name='Body';mesh.frustumCulled=false
 root.remove(body);root.add(mesh)
 const skeleton=new T.Skeleton(bones)
 mesh.bind(skeleton)
 const attach=(parent,...items)=>items.filter(Boolean).forEach(item=>parent.attach(item))
 attach(hip,get('Belt'));attach(head,get('Helmet'),get('Neck_liner'));attach(chest,get('BackArmor'),sl,sr)
 attach(right.foot,...['tripo_part_3','tripo_part_4','tripo_part_5'].map(get))
 attach(right.pad,get('Knee_insert_R'));attach(left.pad,get('Knee_insert_L'))
 attach(left.fore,get('DragVisor'));attach(right.fore,claw)
 root.add(sword)
 root.add(card)
 const guide=get('Left_forearm_fit')
 const slide=['Dragon_hood','Fangs'].map(get)
 if(!guide||slide.some(n=>!n))throw Error('找不到 Fit 13.3 龙召机组件')
 const baseX=slide.map(o=>o.position.x)
 const readerRest=guide.getWorldQuaternion(Q()).invert()
 const pads=[sr,sl].map(obj=>({obj,pos:obj.position.clone(),rot:obj.quaternion.clone()}))
 const swordRest=sword.quaternion.clone()
 const gripAxis=V(.43,.25,.91).normalize()
 const clawRest=claw.quaternion.clone(),clawOrigin=claw.position.clone()
 const f0=V(1,0,0).applyQuaternion(clawRest)
 const h0=V(0,1,0).applyQuaternion(clawRest)
 const rotBone=(joint,world)=>{
   joint.world.copy(world)
   joint.quaternion.copy(joint.parent.world||Q()).invert().multiply(world)
   joint.updateWorldMatrix(false,false)
 }
 // Rotate a unit limb by a fraction of the actual angle. A linear
 // direction blend can snap midway through the front kick.
 function swingTo(v,d,k){
   v.normalize()
   if(!k)return
   v.applyQuaternion(Q().slerp(align(v,d),k))
 }
 // Fit 13.3's left shoe pivots at the low point of its forefoot.
 // Measure the point once in foot space, before the first pose.
 const leadBall=V().fromBufferAttribute(pos,174).sub(left.foot.rest)
 const pivotAtRest=leadBall.clone().applyQuaternion(rot(0,-.14,0))
 function legs(l,p){
   const {s,thigh,shin,foot,pad}=l
   const origin=thigh.getWorldPosition(V())
   const lenA=shin.restOffset.length(),lenB=foot.restOffset.length()
   const heel=s<0?point(-145+p.rightX,54+p.stepLift,-130-p.backStep):point(145+p.leftX,54+p.leftY,80)
   const swing=s<0?p.kick:0
   if(s>0&&p.pivot){
     // Solve the ankle around the loaded sole instead of pinning the
     // ankle and sweeping the shoe across the ground.
     const rotated=leadBall.clone().applyQuaternion(rot(0,-.14+p.pivot,0))
     heel.add(pivotAtRest).sub(rotated)
   }
   // Unload the rear heel around the ball of the foot. Solve the ankle
   // against this pivot, keeping the shoe on the floor through the drive.
   const push=s<0?p.push:0
   if(push>0){
     const toe=point(0,-54,96)
     heel.add(toe.clone().applyQuaternion(rot(0,.14,0)))
     heel.sub(toe.applyQuaternion(rot(push,.14,0)))
   }
   // In flight the virtual floor rises with the pelvis. This keeps
   // the IK target inside reach as the legs tuck, avoiding a knee snap.
   if(p.air>0){
     const lift=Math.max(0,p.y-425),u=Math.min(1,lift/88)
     // Integrate a smooth ramp from a fixed floor to free flight.
     heel.y+=.001*(lift>=88?lift-44:88*u*u*u*(1-.5*u))
   }
   const dst=heel.sub(origin)
   // A planted two-link IK chain. Keep a slight bend even at full extension.
   const dist=T.MathUtils.clamp(dst.length(),Math.abs(lenA-lenB)+.002,lenA+lenB-.0005)
   dst.normalize()
   const reach=(dist*dist+lenA*lenA-lenB*lenB)/(2*dist)
   const pole=V(s*.38,0,1).projectOnPlane(dst).normalize()
   const a=dst.clone().multiplyScalar(reach).addScaledVector(pole,Math.sqrt(Math.max(0,lenA*lenA-reach*reach)))
   const b=dst.clone().multiplyScalar(dist).sub(a)
   const sagittal=angle=>V(-.11,-Math.cos(angle),Math.sin(angle)).normalize()
   swingTo(a,sagittal(p.lift),swing)
   swingTo(b,sagittal(p.lift-p.bend-.58*Math.sin(Math.PI*swing)),swing)
   if(p.air>0&&!swing){
     a.lerp(V(s*.25,-.65,s<0?.71:.36),p.air).normalize()
     b.lerp(V(s*.08,-.63,s<0?-.46:-.92),p.air).normalize()
   }
   const side=rot(0,s<0?p.side:0,0)
   const qa=side.clone().multiply(align(shin.restOffset,a)),qb=side.clone().multiply(align(foot.restOffset,b))
   rotBone(thigh,qa);rotBone(shin,qb);rotBone(pad,qa.clone().slerp(qb,.47))
   rotBone(foot,rot(push+p.toe*swing+.55*p.air*(1-swing),-s*.14*(1-swing)+(s>0?p.pivot:p.side),0))
 }
 function pose(p,gear){
   sl.visible=sr.visible=gear.shields
   pads.forEach(({obj,pos,rot:base},i)=>{
     const side=i?1:-1, a=p.brace
     obj.position.copy(pos).add(V(-side*.021*a,.006*a,.087*a))
     obj.quaternion.copy(rot(-.59*a,-side*.74*a,-side*.23*a)).multiply(base)
   })
   sword.visible=gear.right==='saber'
   claw.visible=gear.right==='claw'
   claw.position.copy(clawOrigin);claw.quaternion.copy(clawRest)
   hip.position.copy(point(p.x+5,p.y,p.z))
   rotBone(hip,rot(.025,p.hips,p.bank*.5))
   rotBone(chest,rot(p.lean,p.yaw,p.bank))
   rotBone(head,rot(p.nod,p.gaze,p.headTilt-p.bank*.18))
   for(const l of limbs){
     legs(l,p)
     const {s,upper,fore,hand}=l
     const [u,f]=s<0?p.right:p.left
     const dir=V(...f).normalize()
     rotBone(upper,armTurn(fore.restOffset,V(...u)))
     let q=armTurn(hand.restOffset,dir)
     if(s<0 && claw.visible){
       const ref=frame(f0,h0)
       const top=V(-1,0,0).lerp(up,p.aim).projectOnPlane(dir)
       q.slerp(frame(dir,top).multiply(ref.invert()),p.drop?.roll??1)
     }
     rotBone(fore,q)
     // Pronate only the bare striking glove. Roll around the current
     // forearm axis, keeping the wrist and equipment sockets in place.
     if(s<0&&p.roll&&gear.right==='none'){
       rotBone(hand,Q().setFromAxisAngle(dir,p.roll).multiply(q))
     }else rotBone(hand,q)
   }
   card.visible=false
   slide.forEach((o,i)=>o.position.x=baseX[i]+.062*(p.scan?.open||0))
   if(p.scan){
     const {tap,pick,ready,show,insert,draw,sweep,open,shut,progress,t}=p.scan
     const axis=V(...p.left[1]).normalize()
     // Reader +X points to the fist, +Z out of the forearm.
     const roll=frame(axis,V().crossVectors(forward,axis)).multiply(readerRest)
     const q=left.fore.world.clone().slerp(roll,ready)
     rotBone(left.fore,q);rotBone(left.hand,q)
     const grip=right.hand.getWorldPosition(V()).addScaledVector(V(...p.right[1]).normalize(),.048)
     const slot=(x,z)=>guide.localToWorld(V(x,0,z))
     const mix=tap+pick+show+insert
     const path=slot(-.123+.062*progress,.083)
     path.lerp(slot(.026-shut*.066,.110),smooth(2.36,2.532,t))
     const target=grip.multiplyScalar(1-mix)
       .addScaledVector(slot(-.036+.062*open,.105),tap)
       .addScaledVector(V(-.033,.55,.132),pick)
       .addScaledVector(V(-.176,.818+.006*Math.sin(t*9),.145),show)
       .addScaledVector(path,insert)
       .add(V(-.056*draw,.038*sweep,.054*draw+.036*sweep))
     const start=right.upper.getWorldPosition(V())
     const delta=target.sub(start)
     const l1=right.fore.restOffset.length(),l2=right.hand.restOffset.length()+.048
     // Soften the last part of the reach so the elbow doesn't snap
     // straight when transitioning from inserting the card to closing.
     const max=l1+l2-.002, band=.016
     const raw=Math.max(l2-l1+.002,delta.length())
     const over=Math.max(0,raw-max+band)
     const d=raw>max+band?max:raw-over*over/(4*band)
     const reach=(l1*l1+d*d-l2*l2)/(2*d)
     delta.normalize()
     const elbow=delta.clone().multiplyScalar(reach).addScaledVector(
       V(-.9,-.85,.29).projectOnPlane(delta).normalize(),Math.sqrt(Math.max(0,l1*l1-reach*reach)))
     const fore=delta.multiplyScalar(d).sub(elbow).normalize()

     rotBone(right.upper,right.upper.world.clone().slerp(armTurn(right.fore.restOffset,elbow),mix))
     const rq=right.fore.world.clone().slerp(armTurn(right.hand.restOffset,fore),mix)
     rotBone(right.fore,rq);rotBone(right.hand,rq)
     card.visible=t>=.94&&t<2.69
     const orientation=guide.getWorldQuaternion(Q()).multiply(rot(0,0,Math.PI/2))
     card.quaternion.copy(rot(-.14+.19*draw,.12-.24*sweep,-.17+.33*draw-.28*sweep)).slerp(orientation,insert)
     const edge=V(0,.025,.023).applyQuaternion(card.quaternion)
     card.position.copy(right.hand.getWorldPosition(V())).addScaledVector(fore,.054).add(edge)
       .lerp(slot(-.094+.062*progress,.057),insert)
   }
   if(sword.visible){
     const dir=V(...p.blade).normalize()
     sword.quaternion.copy(align(gripAxis,dir)).multiply(swordRest)
     sword.position.copy(right.hand.getWorldPosition(V())).addScaledVector(V(...p.right[1]).normalize(),.054)
     sword.position.addScaledVector(dir,.006)
   }
   if(p.drop?.height>0){
     // Begin above the top of frame. Convert vertical displacement to the
     // socket parent's space; never accumulate a transform across frames.
     const {key,height}=p.drop
     function descend(o,side){
       const inv=o.parent.getWorldQuaternion(Q()).invert()
       o.position.add(V(side*height*.065,height,.028*height).applyQuaternion(inv))
       const axis=up.clone().applyQuaternion(inv)
       o.quaternion.premultiply(Q().setFromAxisAngle(axis,side*height*.56))
     }
     if(key==='shields'){descend(sl,1);descend(sr,-1)}
     else descend(key==='saber'?sword:claw,-1)
   }
   if(p.spin){
     // Transport the solved pose around the planted forefoot in root space.
     const axis=point(145,54,80).add(pivotAtRest)
     const q=rot(0,p.spin,0)
     hip.position.sub(axis).applyQuaternion(q).add(axis)
     hip.quaternion.premultiply(q)
   }
   root.updateMatrixWorld(true)
 }
 const mouth=()=>claw.localToWorld(V(.185,-.012,-.00394))
 const breath=()=>V(1,0,0).applyQuaternion(claw.getWorldQuaternion(Q()))
 return {root,pose,card,mesh,bones,limbs,sl,sr,sword,claw,mouth,breath}
}
