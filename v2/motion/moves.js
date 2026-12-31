// World-space direction keys. Frames are evaluated from absolute time for scrubbing.
export const moves={
 combo:{name:'直拳接前踢',time:1.72,requires:'空手',phase:['架势','直拳','收拳','提膝','前踢','落脚']},
 slash:{name:'斜斩',time:1.24,requires:'龙军刀',phase:['架势','引刀','斜斩','收势']},
 jump:{name:'跃起下劈',time:1.86,requires:'龙军刀',phase:['架势','下蹲','起跳','举刀','下劈','落地','收势']},
 block:{name:'格挡',time:1.36,requires:'双盾',phase:['架势','举盾','格挡','卸力','收势']},
 fire:{name:'火球',time:1.95,requires:'龙爪',phase:['架势','蓄力','瞄准','喷射','后坐','收势']}
}
export function enabled(move,gear){
 switch(move){
  case 'combo':return gear.right==='none'&&!gear.shields
  case 'slash':case 'jump':return gear.right==='saber'
  case 'block':return gear.shields
  case 'fire':return gear.right==='claw'
  default:return false
 }
}
export function summon(gear,key){
 if(key==='shields')return {...gear,shields:!gear.shields}
 if(key==='claw'||key==='saber')return {...gear,right:gear.right===key?'none':key}
 return {right:'none',shields:false}
}
const guard=[[-.46,-.83,.3],[.59,.72,.47]]
const cover=[[.52,-.72,.46],[-.54,.76,.42]]
const armed=[[-.62,-.79,.12],[.05,-.16,1]]
const raised=[[-.76,.27,.63],[.44,.83,.37]]
const thrust=[[.38,-.09,.94],[.18,.03,.98]]
const cannon=[[.12,-.04,.99],[.03,.015,1]]
const track={
 combo:[
 [0,{}],
 [.14,{x:-32,y:455,z:-41,yaw:-.68,lean:.13,right:[[-.46,-.86,-.32],[.42,.64,.67]]}],
 [.355,{x:32,y:469,z:44,yaw:.59,lean:.26,bank:-.09,right:thrust,left:[[.42,-.84,-.1],[-.4,.9,.25]]}],
 [.405,{x:32,y:469,z:44,yaw:.59,lean:.26,bank:-.09,right:thrust}],
 [.64,{x:20,y:450,z:11,yaw:-.24,lean:.1}],
 [.83,{x:78,y:480,z:48,yaw:.07,lean:-.04,bank:-.08,kick:.75,lift:1.27,bend:1.52,toe:.43}],
 [1.01,{x:92,y:502,z:75,yaw:.35,lean:-.19,bank:-.14,kick:1,lift:2.12,bend:1.63,toe:.23}],
 [1.158,{x:94,y:511,z:91,yaw:.46,lean:-.36,bank:-.15,kick:1,lift:2.03,bend:.21,toe:-.42,right:[[-.56,-.81,-.27],[-.07,-.71,.7]],left:[[.58,-.78,.28],[-.75,.63,.28]]}],
 [1.235,{x:94,y:510,z:91,yaw:.46,lean:-.35,bank:-.15,kick:1,lift:2.03,bend:.21,toe:-.42,right:[[-.56,-.81,-.27],[-.07,-.71,.7]]}],
 [1.40,{x:79,y:486,z:64,yaw:.12,lean:-.13,kick:.97,lift:1.68,bend:1.46,toe:.12}],
 [1.58,{x:18,y:443,z:4,yaw:-.24,lean:.15,kick:0}],
 [1.72,{}]],
 slash:[
 [0,{}],
 [.25,{x:-36,y:453,z:-31,yaw:-.84,lean:.11,right:[[-.88,.15,-.38],[-.22,.94,.31]],blade:[-.7,.58,-.48]}],
 [.42,{x:-6,y:473,z:7,yaw:-.37,right:raised,blade:[-.59,.82,.16]}],
 [.585,{x:25,y:457,z:43,yaw:.53,lean:.19,right:thrust,blade:[.24,.01,1],left:[[.5,-.8,-.38],[.2,-.8,.57]]}],
 [.77,{x:22,y:435,z:32,yaw:.82,lean:.33,bank:-.14,right:[[.37,-.72,.58],[.72,-.53,.42]],blade:[.78,-.57,.34],left:[[.64,-.42,-.7],[.37,-.81,.37]]}],
 [.96,{x:9,y:446,z:21,yaw:.34,lean:.23,right:[[.1,-.83,.54],[.47,-.58,.66]],blade:[.62,-.23,.8]}],
 [1.24,{}]],
 jump:[
 [0,{}],
 [.28,{x:-15,y:382,z:-34,yaw:-.52,lean:.55,right:[[-.7,-.6,-.4],[-.33,-.54,.78]],blade:[-.68,-.4,.52]}],
 [.49,{x:0,y:528,z:2,yaw:-.55,lean:.02,air:.11,right:raised,blade:[-.35,.84,-.36]}],
 [.75,{x:0,y:669,z:33,yaw:-.44,lean:-.18,air:.96,right:[[-.42,.81,.41],[.5,.79,-.28]],blade:[.08,.3,-1],left:[[.64,-.74,.26],[-.46,.48,.78]]}],
 [.875,{x:0,y:683,z:33,yaw:-.32,lean:-.17,air:1,right:[[-.36,.88,.3],[.52,.84,-.17]],blade:[.02,.52,-.91]}],
 [1.055,{x:0,y:614,z:24,yaw:.27,lean:.18,air:.62,right:[[-.14,.48,.88],[.38,.1,.91]],blade:[.02,.77,.62]}],
 [1.235,{x:9,y:467,z:23,yaw:.39,lean:.39,air:0,right:[[.17,-.54,.83],[.15,-.61,.76]],blade:[.2,-.57,.85]}],
 [1.35,{x:13,y:374,z:23,yaw:.44,lean:.56,air:0,right:[[.15,-.6,.79],[.09,-.63,.75]],blade:[.19,-.69,.75]}],
 [1.56,{x:13,y:422,z:15,yaw:.29,lean:.35,right:[[.03,-.72,.68],[.17,-.46,.88]],blade:[.24,-.39,.95]}],
 [1.86,{}]],
 block:[[0,{}],[.23,{brace:.58,y:450,yaw:-.39}],[.39,{brace:1,y:428,yaw:-.22,lean:.16}],
 [.85,{brace:1,y:428,yaw:-.22,lean:.16}],[1.04,{brace:.93,y:422,z:-27,yaw:-.35,lean:.1}],[1.36,{}]],
 fire:[[0,{}],[.34,{x:-21,y:448,z:-30,yaw:-.73,lean:.12,right:[[-.65,-.7,-.34],[-.34,.67,.78]],aim:.63}],
 [.69,{x:22,y:462,z:30,yaw:.38,lean:.15,right:cannon,aim:1}],
 [.835,{x:22,y:462,z:30,yaw:.38,lean:.15,right:cannon,aim:1}],
 [.96,{x:-4,y:456,z:-3,yaw:.19,lean:.02,right:[[.04,-.19,1],[-.05,.28,.95]],aim:1}],
 [1.33,{x:5,y:467,z:11,yaw:.26,lean:.09,right:[[.14,-.24,1],[.05,.07,1]],aim:1}],
 [1.95,{}]]
}
export const release=.81
function blend(a,b,t){return Array.isArray(a)?a.map((v,i)=>blend(v,b[i],t)):a+(b-a)*t}
export function sample(move,t,g){
 const rest={x:0,y:464,z:-9,yaw:-.33,lean:.095,bank:0,kick:0,lift:.52,bend:1.2,toe:0,air:0,
  right:g.right==='none'?guard:armed,left:cover,aim:g.right==='claw'?.55:0,blade:[-.25,.71,.68],brace:0}
 if(!move||!enabled(move,g))return rest
 const keys=track[move]
 let i=1
 while(i<keys.length-1&&t>keys[i][0])i++
 const [a,from]=keys[i-1],[b,to]=keys[i]
 const k=Math.max(0,Math.min(1,(t-a)/(b-a)))
 const u=k*k*(3-2*k),p={}
 for(const key in rest)p[key]=blend(from[key]??rest[key],to[key]??rest[key],u)
 if(move==='jump'&&t>=.49&&t<=1.235){
   const s=(t-.49)/.745
   p.y=528-61*s+725*s*(1-s)
 }
 if(p.brace){
   p.right=blend(p.right,g.right==='claw'?[[-.47,-.69,.59],[.35,.78,.52]]:[[-.36,-.75,.57],[.24,.47,.85]],p.brace)
   p.left=blend(p.left,[[.52,-.58,.62],[-.7,.68,.2]],p.brace)
   p.blade=blend(p.blade,[.86,.48,.22],p.brace)
 }
 return p
}

// Separate the reader operation from the equipment commit. Timings compressed
// across the reference cuts. Travel is estimated from the model's guide.
export const scanSeconds=3.18
export function scanPose(t,g){
 const rest=sample('',0,g)
 const ease=(start,end)=>{
   const k=Math.max(0,Math.min(1,(t-start)/(end-start)))
   return k*k*(3-2*k)
 }
 const ready=ease(0,.38)*(1-ease(2.75,scanSeconds))
 const open=ease(.36,.6), shut=ease(2.46,2.74)
 const tap=ease(0,.34)*(1-ease(.6,.92))
 const pick=ease(.6,.92)*(1-ease(1.04,1.48))
 const show=ease(1.04,1.48)*(1-ease(1.79,2.19))
 const insert=ease(1.79,2.19)*(1-ease(2.74,scanSeconds))
 return {...rest,yaw:blend(rest.yaw,.17,ready),lean:blend(.095,.018,ready),
  left:blend(cover,[[.04,-.91,.43],[-.37,-.89,.23]],ready),
  scan:{tap,pick,ready,show,insert,open:open-shut,shut,progress:ease(2.19,2.43),t}}
}
