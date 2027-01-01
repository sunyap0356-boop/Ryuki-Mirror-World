// World-space direction keys. Frames are evaluated from absolute time for scrubbing.
export const moves={
 combo:{name:'直拳接前踢',time:1.72,requires:'空手',phase:['架势','直拳','收拳','提膝','前踢','落脚']},
 slash:{name:'斜斩',time:1.24,requires:'龙军刀',phase:['架势','引刀','斜斩','收势']},
 jump:{name:'跃起下劈',time:1.86,requires:'龙军刀',phase:['架势','下蹲','起跳','举刀','下劈','落地','收势']},
 block:{name:'格挡',time:1.36,requires:'双盾',phase:['架势','举盾','格挡','卸力','收势']},
 fire:{name:'火球',time:2.75,requires:'龙爪',phase:['下蹲','起身','前倾推掌','喷射','后坐','收势']}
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
const pull=[[-.40,-.77,-.4],[.33,.72,.69]]
const offGuard=[[.5,-.8,.04],[-.42,.89,.32]]
const counter=[[.50,-.87,-.19],[-.18,.14,.95]]
const sweeping=[[.63,-.51,-.57],[.34,-.72,.62]]
const track={
 combo:[
 [0,{}],
 [.125,{x:-31,y:449,z:-38,yaw:-.65,lean:.16,right:pull,left:[[.47,-.72,.5],[-.43,.73,.54]]}],
 [.245,{x:-7,y:460,z:3,yaw:-.08,lean:.22,bank:-.054,right:[[-.32,-.56,.73],[.43,.44,.83]],left:offGuard}],
 [.344,{x:33,y:468,z:44,yaw:.60,lean:.26,bank:-.095,right:thrust,left:offGuard}],
 [.437,{x:45,y:457,z:39,yaw:.45,lean:.23,bank:-.08,right:[[.13,-.35,.86],[.23,.32,.84]],left:offGuard}],
 [.603,{x:39,y:442,z:21,yaw:-.26,lean:.14,bank:-.03,right:[[-.39,-.84,.15],[.60,.67,.48]]}],
 [.776,{x:73,y:471,z:52,yaw:-.05,lean:.01,bank:-.06,kick:.68,lift:1.19,bend:1.45,toe:.23,right:[[-.61,-.75,.2],[.4,.62,.67]]}],
 [.942,{x:91,y:500,z:76,yaw:.28,lean:-.165,bank:-.14,kick:1,lift:2.0,bend:1.69,toe:.32,right:[[-.74,-.60,.24],[.16,.15,.88]],left:offGuard}],
 [1.078,{x:96,y:507,z:88,yaw:.45,lean:-.33,bank:-.16,kick:1,lift:2.06,bend:.26,toe:-.39,right:[[-.56,-.81,-.15],[-.25,-.58,.77]],left:[[.55,-.76,.24],[-.68,.65,.35]]}],
 [1.146,{x:98,y:506,z:92,yaw:.48,lean:-.35,bank:-.14,kick:1,lift:2.01,bend:.19,toe:-.44,right:[[-.52,-.84,-.21],[-.29,-.71,.63]],left:[[.60,-.74,.22],[-.75,.56,.27]]}],
 [1.305,{x:88,y:492,z:63,yaw:.145,lean:-.135,bank:-.08,kick:1,lift:1.79,bend:1.46,toe:.12,right:[[-.62,-.7,.08],[-.1,-.09,.96]]}],
 [1.443,{x:53,y:464,z:37,yaw:-.16,lean:.085,kick:.66,lift:1.19,bend:1.28,toe:.19,right:[[-.54,-.72,.22],[.32,.55,.78]]}],
 [1.558,{x:8,y:438,z:-5,yaw:-.395,lean:.182,bank:.022}],
 [1.72,{}]],
 slash:[
 [0,{}],
 [.25,{x:-36,y:453,z:-31,yaw:-.84,lean:.11,right:[[-.88,.15,-.38],[-.22,.94,.31]],blade:[-.7,.58,-.48]}],
 [.42,{x:-6,y:473,z:7,yaw:-.37,right:raised,left:counter,blade:[-.59,.82,.16]}],
 [.585,{x:25,y:457,z:43,yaw:.53,lean:.19,right:thrust,blade:[.24,.01,1],left:[[.55,-.77,-.35],[.13,-.53,.81]]}],
 [.77,{x:22,y:435,z:32,yaw:.82,lean:.33,bank:-.14,right:[[.37,-.72,.58],[.72,-.53,.42]],blade:[.78,-.57,.34],left:sweeping}],
 [.96,{x:9,y:446,z:21,yaw:.34,lean:.23,right:[[.1,-.83,.54],[.47,-.58,.66]],blade:[.62,-.23,.8],left:counter}],
 [1.24,{}]],
 jump:[
 [0,{}],
 [.28,{x:-15,y:382,z:-34,yaw:-.52,lean:.55,right:[[-.7,-.6,-.4],[-.33,-.54,.78]],blade:[-.68,-.4,.52]}],
 [.411,{x:-9,y:452,z:-18,yaw:-.6,lean:.23,air:.002,right:[[-.81,-.29,.46],[.08,.22,.84]],blade:[-.78,.32,.42]}],
 [.49,{x:0,y:528,z:2,yaw:-.55,lean:.02,air:.09,right:raised,blade:[-.35,.84,-.36]}],
 [.75,{x:0,y:669,z:33,yaw:-.44,lean:-.18,air:.91,right:[[-.42,.81,.41],[.5,.79,-.28]],blade:[.08,.3,-1],left:[[.64,-.74,.26],[-.46,.48,.78]]}],
 [.875,{x:0,y:683,z:33,yaw:-.32,lean:-.17,air:1,right:[[-.36,.88,.3],[.52,.84,-.17]],blade:[.02,.52,-.91]}],
 [1.055,{x:0,y:614,z:24,yaw:.27,lean:.18,air:.69,right:[[-.14,.48,.88],[.38,.1,.91]],blade:[.02,.77,.62]}],
 [1.176,{x:6,y:520,z:26,yaw:.38,lean:.32,air:.15,right:[[.02,-.22,.98],[.28,-.36,.86]],blade:[.14,-.11,.96]}],
 [1.235,{x:9,y:467,z:23,yaw:.39,lean:.39,air:0,right:[[.17,-.54,.83],[.15,-.61,.76]],blade:[.2,-.57,.85]}],
 [1.364,{x:13,y:383,z:23,yaw:.44,lean:.56,air:0,right:[[.15,-.6,.79],[.09,-.63,.75]],blade:[.19,-.69,.75]}],
 [1.565,{x:10,y:452,z:15,yaw:.29,lean:.35,right:[[.03,-.72,.68],[.17,-.46,.88]],blade:[.24,-.39,.95]}],
 [1.86,{}]],
 block:[[0,{}],[.23,{brace:.58,y:450,yaw:-.39}],[.39,{brace:1,y:428,yaw:-.22,lean:.16}],
 [.53,{x:7,brace:.98,y:434,z:8,yaw:-.17,lean:.18,bank:-.04}],
 [.74,{x:13,brace:1,y:428,z:17,yaw:-.145,lean:.20,bank:-.055}],
 [.84,{x:6,brace:.94,y:408,z:-21,yaw:-.28,lean:.08,bank:.01}],
 [1.02,{x:-6,brace:.97,y:424,z:-11,yaw:-.34,lean:.14,bank:.025}],[1.36,{}]],
}
// Seconds on the unscaled clip. Charge stays inside the jaw until release.
export const release=1.425
export const fireEnd=release+.80

// C2 ramps let the body segments overlap without stopping at a shared key.
function ease5(x){
 const u=Math.min(1,Math.max(0,x))
 return u*u*u*(10+u*(-15+6*u))
}
function firePose(t,rest){
 const ramp=(a,b)=>ease5((t-a)/(b-a))
 const hold=(a,b,c,d)=>ramp(a,b)-ramp(c,d)
 const sink=hold(.02,.58,.54,1.04)
 const rise=hold(.60,1.00,.94,1.34)
 const coil=hold(.06,.76,.88,1.32)
 const drive=hold(.84,1.32,1.52,2.44)
 const reach=hold(1.01,1.39,1.61,2.43)
 const recoil=hold(release,1.625,1.63,1.98)
 const settle=hold(1.92,2.34,2.34,2.75)

 // Shift over the back leg, rise through the hips, then hinge forward.
 const p={...rest}
 p.y+=-137*sink+14*rise-35*drive-12*recoil-10*settle
 p.z+=-68*hold(.02,.61,.49,1.16)+132*drive-32*recoil-9*settle
 p.x+=-48*hold(.02,.60,.57,1.13)+48*drive-14*recoil-6*settle
 // As weight crosses onto the left leg, unload the right foot for a
 // short step back. Plant it before the elbow finishes extending.
 const step=ramp(.93,1.25),recover=ramp(1.78,2.19)
 p.backStep=55*(step-recover)
 p.stepLift=4*(14*step*(1-step)+11*recover*(1-recover))
 p.push=.44*hold(.86,1.31,1.65,2.15)-.296*recoil
 p.hips+=-.22*hold(.025,.63,.82,1.24)+.446*hold(.83,1.24,1.52,2.38)-.05*recoil
 p.yaw+=-.405*coil+.84*hold(.954,1.34,1.56,2.52)-.11*recoil
 p.lean+=.28*hold(.04,.60,.56,1.01)-.053*rise+.51*reach-.118*recoil+.047*settle
 p.bank=.058*coil-.084*reach+.017*recoil
 p.nod+=.055*sink-.074*rise+.046*reach-.049*recoil
 p.gaze+=-.063*coil+.066*drive

 // Keep the heavy claw low through the rise. Swing the elbow forward
 // on an arc instead of interpolating through the shoulder.
 const draw=hold(.06,.68,1.12,1.50)
 const swing=hold(1.052,1.39,1.63,2.40)
 const raise=hold(.89,1.275,1.68,2.49)
 const upper=blend(rest.right[0],[-.57,-.69,-.47],draw)
 const fore=blend(rest.right[1],[.10,.135,.99],draw)
 const pitch=blend(Math.atan2(upper[2],-upper[1]),Math.PI*.5-.04,swing)-.135*recoil
 const outward=blend(upper[0]/Math.hypot(...upper),.025,swing)-.19*recoil-.21*swing*(1-swing)
 const radius=Math.sqrt(1-outward*outward)
 const arm=t<=0||t>=moves.fire.time?rest.right[0]:[outward,-Math.cos(pitch)*radius,Math.sin(pitch)*radius]
 const wrist=blend(fore,[.035,.051,1],raise)
 wrist[1]+=.275*hold(.985,1.193,1.197,1.385)+.075*recoil
 p.right=[arm,wrist]
 p.aim+=.19*draw+.45*raise-.19*draw*raise
 const guard=blend(rest.left,[[.37,-.62,.69],[-.56,.3,.78]],hold(.08,.69,.88,1.35))
 p.left=blend(guard,[[.55,-.58,-.61],[-.25,-.15,.95]],hold(.948,1.34,1.55,2.31))
 return p
}
function blend(a,b,t){return Array.isArray(a)?a.map((v,i)=>blend(v,b[i],t)):a+(b-a)*t}
// Shape-preserving Hermite tangents. Pass through intermediate keys without
// stopping. Zero the tangent only at a reversal, hold or end of the track.
function tangent(a,b){
 return a*b>0?2*a*b/(a+b):0
}
function curve(l,a,b,r,h,u){
 if(Array.isArray(a))return a.map((v,i)=>curve(l[i],v,b[i],r[i],h,u))
 const delta=b-a
 const m=tangent((a-l)*h[0],delta),n=tangent(delta,(r-b)*h[1])
 return a+u*(m+u*(3*delta-2*m-n+u*(m+n-2*delta)))
}
function channel(keys,key,rest,t){
 let i=1
 while(i<keys.length-1&&t>keys[i][0])i++
 const [a,from]=keys[i-1],[b,to]=keys[i]
 const [prev,l]=keys[i-2]||keys[i-1],[next,r]=keys[i+1]||keys[i]
 const u=clamp((t-a)/(b-a))
 const h=[(b-a)/(a-prev||1),(b-a)/(next-b||1)]
 return curve(l[key]??rest,from[key]??rest,to[key]??rest,r[key]??rest,h,u)
}
const clamp=x=>Math.max(0,Math.min(1,x))
function ramp(x){
 const k=clamp(x)
 return k*k*(3-2*k)
}
function arc(t,a,b){
 return Math.sin(Math.PI*clamp((t-a)/(b-a)))**2
}
export function sample(move,t,g){
 const rest={x:0,y:464,z:-9,yaw:-.33,lean:.095,bank:0,kick:0,lift:.52,bend:1.2,toe:0,air:0,
  right:g.right==='none'?guard:armed,left:cover,aim:g.right==='claw'?.55:0,blade:[-.25,.71,.68],brace:0,
  hips:-.33*.48,gaze:-.033,nod:.01265,pivot:0,push:0,backStep:0,stepLift:0}
 if(!move||!enabled(move,g))return rest
 if(move==='fire')return firePose(t,rest)
 const keys=track[move],p={...rest}
 const envelope=ramp(t/.115)*ramp((moves[move].time-t)/.135)
 const read=(key,offset=0)=>channel(keys,key,rest[key],t+offset*envelope)
 for(const k in rest)p[k]=read(k)
 // Start the turn at the hips and let wrist and blade follow the elbow.
 p.hips=.48*read('yaw',.044)
 p.gaze=.17*read('yaw',.053)-.07*rest.yaw
 p.nod=.01265+.15*(read('lean',.035)-rest.lean)
 p.left=[read('left',-.008)[0],read('left',-.027)[1]]
 const lag=.024
 p.right=[read('right',-.004)[0],read('right',-lag)[1]]
 p.blade=read('blade',-.032)
 if(move==='combo'){
   p.pivot=.36*arc(t,.68,1.53)
   p.bend=read('bend',-.022)
   p.toe=read('toe',-.033)
 }
 if(move==='jump'){
   // Match vertical velocities at take-off and contact, then absorb the fall.
   const a=.49,b=1.235,span=b-a
   if(t>=a&&t<=b){
     const s=(t-a)/span
     p.y=528-61*s+725*s*(1-s)
   }else if(t>=.28&&t<a){
     const k=(t-.28)/(a-.28)
     p.y=382+146*ramp(k)+(k-1)*k*k*(a-.28)*664/span
   }else if(t>b&&t<1.364){
     const k=(t-b)/(1.364-b)
     p.y=467-84*ramp(k)-k*(1-k)**2*(1.364-b)*786/span
   }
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
 const draw=arc(t,.94,1.53),sweep=arc(t,1.68,2.29)
 const glance=arc(t,.41,1.2),focus=arc(t,1.56,2.97)
 const reach=tap+insert
 const left=blend(cover,[[.04,-.91,.43],[-.37,-.89,.23]],ready)
 left[0][2]+=.11*show+.09*sweep
 left[1][0]+=.085*show-.045*glance
 return {...rest,
  x:13*reach-14*draw-7*show,y:464-12*reach-9*glance+10*show,
  z:-9+12*reach-5*show,yaw:blend(rest.yaw,.15,ready)-.39*show+.12*reach-.12*draw,
  hips:blend(rest.hips,.06,ready)-.14*show+.034*reach,bank:.038*show-.043*reach,
  nod:rest.nod+.22*glance+.26*focus-.065*show+.12*tap,
  gaze:rest.gaze+.23*focus-.19*arc(t,1.02,1.72)+.15*tap,
  lean:blend(.095,.035,ready)+.085*glance+.072*reach-.066*show,left,
  scan:{tap,pick,ready,show,insert,draw,sweep,open:open-shut,shut,progress:ease(2.19,2.43),t}}
}

// The visual drop is not an inventory change. The player can still cancel
// during flight or impact. Time is absolute, including when scrubbing back.
export const dropStart=3.12, contact=3.86, summonSeconds=4.32
export function summonFrame(t,gear,key){
 const free={...gear,right:'none'}
 if(!key||t<dropStart)return {pose:scanPose(t,free),shown:free}
 const shown=summon(gear,key)
 const hand=key!=='shields'
 const loaded=sample('',0,shown)
 const pose=scanPose(t,free)
 const ready=ramp((t-dropStart)/.38)
 const look=arc(t,dropStart,contact+.035)
 const reach=ready*(1-ramp((t-contact-.04)/.42))
 const hit=t<contact+.115?ramp((t-contact)/.115):1-ramp((t-contact-.115)/.305)
 const settle=arc(t,contact+.205,summonSeconds)
 const descent=clamp((t-dropStart)/(contact-dropStart))
 // Initial downward speed, then gravitational acceleration in body heights.
 pose.drop={key,height:1.55*(1-descent)*(.999+descent*.86),roll:ready}
 pose.right=blend(pose.right,loaded.right,ready)
 pose.aim=loaded.aim*ready
 pose.nod+=-.51*look-.13*reach+.23*hit
 pose.gaze-=(hand?.33:.05)*look
 pose.y+=17*look-48*hit+3*settle
 pose.lean+=-.095*look+.132*hit
 pose.x+=hand?(-26*reach-10*hit):0
 pose.bank+=hand?(.067*reach+.071*hit):0
 pose.yaw+=hand?(.22*reach+.09*hit):-.11*reach
 pose.hips+=hand?.11*reach:0
 if(hand){
   pose.right=blend(pose.right,[[-.62,-.6,.52],[-.19,.39,1]],reach)
   pose.right[1][1]-=.48*hit
   pose.right[0][1]-=.20*hit
   pose.blade=blend(pose.blade,[-.10,.96,.29],1-ramp((t-contact)/.40))
   pose.left=blend(pose.left,[[.69,-.61,.28],[-.31,.67,.66]],reach)
 }else{
   pose.brace=.16*hit
 }
 return {pose,shown}
}

// A single buffered attack can enter during recovery. The jump must land
// first, and the fire effect must expire before control changes tracks.
export const recovery={combo:1.49,slash:.90,jump:1.45,block:1.03,fire:fireEnd+.02}
export const fadeTime=.205
export function linkedPose(move,t,gear,previous){
 const current=sample(move,t,gear)
 if(!previous||t>=fadeTime||!enabled(move,gear)||!enabled(previous.move,gear))return current
 const outgoing=sample(previous.move,previous.t+t,gear)
 const weight=ramp(t/fadeTime)
 for(const k of Object.keys(current))current[k]=blend(outgoing[k],current[k],weight)
 return current
}
