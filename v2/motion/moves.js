// World-space direction keys. Frames are evaluated from absolute time for scrubbing.
export const moves={
 combo:{name:'直拳接前踢',time:1.98,requires:'空手',phase:['架势','直拳','收拳','提膝','前踢','落脚']},
 slash:{name:'斜斩',time:1.45,requires:'龙军刀',phase:['架势','引刀','斜斩','收势']},
 jump:{name:'跃起下劈',time:2.067,requires:'龙军刀',phase:['架势','下蹲','起跳','举刀','下劈','落地','收势']},
 block:{name:'格挡',time:1.55,requires:'双盾',phase:['架势','举盾','格挡','卸力','收势']},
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
// Seconds on the unscaled clip. Charge stays inside the jaw until release.
export const release=1.425
export const fireEnd=release+.80

// C2 ramps let the body segments overlap without stopping at a shared key.
function ease5(x){
 const u=clamp(x)
 return u*u*u*(10+u*(-15+6*u))
}
// Take the shorter arc between limb directions. Normalizing a linear chord
// would accelerate through its middle when a wind-up spans a large angle.
function turn(a,b,k){
 if(k<=0)return a
 if(k>=1)return b
 const u=Math.hypot(...a),v=Math.hypot(...b)
 const dot=(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(u*v)
 if(dot>.9995)return blend(a,b,k)
 const angle=Math.acos(Math.max(-1,dot)),sin=Math.sin(angle)
 const l=Math.sin((1-k)*angle)/(u*sin),r=Math.sin(k*angle)/(v*sin)
 return a.map((x,i)=>l*x+r*b[i])
}
function timing(t){
 const rise=(a,b)=>ease5((t-a)/(b-a))
 const hold=(a,b,c,d)=>rise(a,b)-rise(c,d)
 return {rise,hold}
}

function slashPose(t,rest){
 const {rise,hold}=timing(t)
 const p={...rest}
 const load=hold(0,.368,.257,.70)
 const cut=hold(.294,.792,.751,1.37)
 const follow=hold(.432,.87,.863,1.425)
 p.hips+=-.342*hold(0,.307,.239,.60)+.625*hold(.238,.667,.727,1.291)
 p.yaw+=-.564*load+1.245*cut
 p.z+=-42*hold(0,.312,.226,.596)+94*hold(.222,.662,.748,1.367)
 p.x+=-36*load+62*cut
 p.y+=-35*hold(0,.263,.24,.565)+12*hold(.216,.49,.417,.708)-51*follow
 p.push=.393*hold(.228,.646,.76,1.264)
 p.lean+=-.056*load+.271*follow
 p.bank=.073*load-.148*follow
 p.gaze+=-.13*hold(.01,.27,.24,.56)+.15*hold(.24,.64,.79,1.26)
 p.nod+=-.049*load+.064*follow

 // Draw, turn from the waist, then let the wrist trail the elbow.
 const lift=rise(0,.426),swing=rise(.321,.84),wrist=rise(.355,.878)
 const upper=turn(rest.right[0],[-.826,.45,.205],lift)
 const lower=turn(rest.right[1],[.14,.91,.4],rise(.045,.45))
 const arm=turn(upper,[.465,-.731,.49],swing)
 const fore=turn(lower,[.847,-.396,.354],wrist)
 // Bow both paths forward through the strike instead of cutting across
 // the chest. Keep the elbow slightly soft near the furthest reach.
 const arc=Math.sin(Math.PI*swing),lead=Math.sin(Math.PI*wrist)
 const drawBack=rise(.736,1.352)
 const leadOut=hold(.747,1.071,1.021,1.396)
 const recover=turn([arm[0]+.32*arc,arm[1]+.095*arc,arm[2]+.434*arc],rest.right[0],drawBack)
 p.right=[turn(recover,[-.61,-.777,-.115],.33*leadOut),
          turn([fore[0]-.43*lead,fore[1]-.14*lead,fore[2]+.48*lead],rest.right[1],rise(.836,1.405))]
 const back=hold(.222,.765,.762,1.338)
 p.left=[turn(rest.left[0],[.567,-.574,-.644],back),turn(rest.left[1],[.41,-.335,.843],hold(.259,.783,.763,1.354))]
 // Sweep the blade through a single diagonal plane. The tip travels
 // through the centre of the arc at speed, with no key there to stop it.
 const a=-1.918+3.273*rise(.347,.901)
 const edge=[.714*Math.sin(a),-.70*Math.sin(a),Math.cos(a)]
 const blade=turn(rest.blade,edge,rise(.048,.425))
 // Recover out to the side, leading with the elbow. The blade
 // trails below the cut instead of retracing the attacking line.
 const recoverBlade=turn(blade,rest.blade,rise(.84,1.45))
 const roll=hold(.811,1.194,1.041,1.45)
 p.blade=turn(recoverBlade,[-.62,-.138,.77],.341*roll)
 return p
}

function comboPose(t,rest){
 const {rise,hold}=timing(t)
 const p={...rest}
 // Rear foot drives the cross. Uncoil hips and shoulder before the fist
 // extends, then fold the elbow as the weight moves over the support leg.
 const load=hold(0,.209,.133,.374)
 const drive=hold(.095,.444,.424,.838)
 const cross=hold(.142,.468,.404,.797)
 const transfer=hold(.452,.988,1.318,1.82)
 const chamber=hold(.558,.978,1.32,1.822)
 const snap=hold(.873,1.218,1.237,1.574)
 const land=hold(1.385,1.746,1.735,1.98)
 p.hips+=-.166*hold(0,.155,.104,.326)+.505*hold(.115,.389,.407,.769)+.36*transfer-.053*land
 p.yaw+=-.223*load+.93*cross+.492*chamber+.296*snap-.097*land
 p.bank=-.082*drive-.11*chamber-.041*snap+.028*land
 p.gaze+=-.04*load+.14*drive+.124*transfer
 p.nod+=.045*load+.051*cross-.07*snap+.029*land
 p.lean+=.035*load+.19*cross-.185*chamber-.233*snap+.084*land
 p.x+=-14*load+24*drive+87*transfer-6*land
 p.z+=-14*load+81*drive+83*transfer+15*snap-6*land
 p.y+=-14*load+10*drive-23*hold(.414,.68,.66,.96)+33*chamber+11*snap-26*land
 p.roll=.78*hold(.215,.459,.431,.77)
 p.push=.34*hold(.091,.43,.406,.742)

 const draw=hold(.008,.19,.165,.425)
 const upper=turn(rest.right[0],[-.593,-.798,.061],draw)
 const fore=turn(rest.right[1],[.488,.609,.66],draw)
 const lead=hold(.172,.476,.428,.803)
 const reach=hold(.211,.495,.435,.765)
 const punch=turn(upper,[.245,.012,.97],lead)
 const wrist=turn(fore,[.104,.105,.989],reach)
 // A small outside arc on the way back clears the rising knee.
 const clear=hold(.493,.827,1.405,1.852)
 // Keep the knuckles level at full extension and fold the
 // forearm back as the shoulder starts to unwind.
 const retract=hold(.435,.6,.592,.805)
 const driveUp=hold(.351,.495,.46,.724)
 p.right=[turn([punch[0]-.092*retract,punch[1]+.126*driveUp,punch[2]],[-.69,-.69,-.18],clear),
          turn([wrist[0],wrist[1]+.074*retract,wrist[2]],[-.215,.25,.95],hold(.557,1.009,1.226,1.786))]
 const protect=hold(.043,.374,.461,.837)
 p.left=[turn(turn(rest.left[0],[.205,-.627,.743],protect),[.267,-.709,.591],chamber),
         turn(turn(rest.left[1],[-.685,.732,.073],protect),[-.59,.793,.23],hold(.624,.977,1.433,1.828))]

 // Raise the thigh before opening the knee. Retract the shin under the
 // thigh before setting the foot down, with an overlapping hip rebound.
 p.pivot=.435*hold(.532,1.049,1.298,1.821)
 p.kick=hold(.56,.998,1.418,1.824)
 p.stepLift=89*hold(.549,.913,1.438,1.824)
 p.backStep=-84*hold(.592,.961,1.41,1.797)
 // Lead with the knee. Let the knee dip slightly at extension so
 // the ball of the boot travels forward through the contact zone.
 const fold=hold(.42,.885,1.417,1.874)
 const open=hold(.948,1.222,1.206,1.571)
 p.lift=.52+1.573*hold(.372,.875,1.39,1.929)-.084*open
 p.bend=1.20+.706*fold-1.683*open
 p.toe=.177*fold-.741*hold(.87,1.19,1.242,1.568)
 return p
}

// Position, velocity and acceleration meet the ballistic arc at both
// ends. Play the same boundary conditions backwards for the landing.
function jumpHeight(t){
 const launch=.516,land=1.32,flight=land-launch,apex=191
 function drive(u,span){
  const v=4*apex*span/flight,a=-8*apex*(span/flight)**2
  const slope=u*u*u*(u-1)*(4-3*u)
  const curvature=.5*u*u*u*(u-1)**2
  return 379+110*ease5(u)+v*slope+a*curvature
 }
 if(t<.295)return 464-85*ease5(t/.295)
 if(t<launch)return drive((t-.295)/(launch-.295),launch-.295)
 if(t<land){
  const u=(t-launch)/flight
  return 489+4*apex*u*(1-u)
 }
 if(t<1.527)return drive((1.527-t)/(1.527-land),1.527-land)
 return 379+85*ease5((t-1.527)/(moves.jump.time-1.527))
}
function jumpPose(t,rest){
 const {rise,hold}=timing(t)
 const p={...rest}
 const squat=hold(0,.303,.273,.651)
 const riseUp=hold(.313,.831,.85,1.363)
 const drive=hold(.855,1.371,1.495,1.998)
 const tuck=hold(.396,.946,.911,1.462)
 const absorb=hold(1.227,1.49,1.46,2.056)
 p.y=jumpHeight(t)
 p.air=tuck
 p.x+=-18*squat+14*drive
 p.z+=-27*squat+31*hold(.29,.712,1.248,1.979)
 p.hips+=-.144*hold(0,.41,.778,1.163)+.354*hold(.765,1.207,1.431,1.89)
 p.yaw+=-.246*hold(0,.395,.816,1.195)+.738*drive
 p.lean+=.393*squat-.271*riseUp+.236*drive+.208*absorb
 p.bank=-.053*riseUp-.065*drive
 p.nod+=.126*squat-.072*riseUp+.18*drive
 p.gaze+=-.048*squat+.078*drive
 p.left=[turn(rest.left[0],[.64,-.63,-.42],drive),
         turn(rest.left[1],[.26,-.43,.89],hold(.851,1.316,1.368,1.963))]
 const wind=hold(0,.29,.227,.665)
 const u=turn(rest.right[0],[-.82,-.55,-.16],wind)
 const f=turn(rest.right[1],[-.4,-.43,.81],wind)
 const raise=rise(.241,.815),swing=rise(.81,1.477)
 const arm=turn(turn(u,[-.365,.919,.14],raise),[.084,-.48,.88],swing)
 const fore=turn(turn(f,[.34,.88,-.287],rise(.322,.87)),[.15,-.252,.956],rise(.885,1.478))
 p.right=[turn(arm,rest.right[0],rise(1.445,2.02)),turn(fore,rest.right[1],rise(1.486,2.046))]
 // The blade follows the hand overhead, then falls through a broad arc.
 const start=turn(rest.blade,[-.798,-.21,.567],hold(.015,.31,.301,.72))
 const angle=-1.186+3.58*rise(.903,1.538)
 const edge=[.21*drive,Math.cos(angle),Math.sin(angle)]
 const blade=turn(start,edge,rise(.316,.904))
 p.blade=turn(blade,rest.blade,rise(1.474,moves.jump.time))
 return p
}

function blockPose(t,rest,g){
 const {hold}=timing(t)
 const p={...rest}
 const set=hold(0,.443,.97,1.495)
 const square=hold(.024,.55,.915,1.436)
 const press=hold(.26,.70,.71,1.085)
 // Shoulder plates catch first. The elbows yield before the torso and
 // legs absorb the load. Keep the guard closed across the rebound.
 const impact=hold(.69,.874,.852,1.156)
 const give=hold(.72,.925,.90,1.255)
 const sink=hold(.749,.968,.935,1.314)
 const lift=hold(.014,.40,1.00,1.52)
 p.brace=.955*lift+.045*press-.058*impact
 p.hips+=.17*set-.063*give
 p.yaw+=.18*square+.057*press-.184*give
 p.lean+=.084*set+.064*press-.087*give
 p.bank=-.053*press+.045*give
 p.gaze+=.063*set-.03*impact
 p.nod+=.046*set+.067*impact
 p.y-=34*set+26*sink
 p.z+=12*square+21*press-29*give
 p.x+=9*square-14*give
 const claw=g.right==='claw'
 const right=claw?[[-.535,-.70,.53],[.26,.335,.91]]:[[-.29,-.71,.66],[.32,.43,.85]]
 p.right=[
  turn(rest.right[0],right[0],hold(0,.40,.97,1.43)).slice(),
  turn(rest.right[1],right[1],hold(.05,.462,1.032,1.54)).slice()]
 p.right[0][2]+=.14*press-.24*impact
 p.right[1][1]+=.12*impact+.045*press
 p.left=[turn(rest.left[0],[.48,-.57,.68],hold(.03,.438,1.025,1.48)).slice(),
         turn(rest.left[1],[-.67,.64,.37],hold(.066,.49,1.06,1.52)).slice()]
 p.left[0][2]+=.118*press-.205*impact
 p.left[1][1]+=.095*impact
 const catchBlade=hold(.67,.85,.827,1.13)
 const brace=hold(.05,.487,1.04,1.55)
 p.blade=turn(rest.blade,[.85,.50-.17*catchBlade,.245+.12*press-.12*impact],brace)
 return p
}

function firePose(t,rest){
 const {rise:progress,hold}=timing(t)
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
 const step=progress(.93,1.25),recover=progress(1.78,2.19)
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
  hips:-.33*.48,gaze:-.033,nod:.01265,pivot:0,roll:0,push:0,backStep:0,stepLift:0}
 if(!move||!enabled(move,g))return rest
 if(move==='combo')return comboPose(t,rest)
 if(move==='slash')return slashPose(t,rest)
 if(move==='block')return blockPose(t,rest,g)
 if(move==='fire')return firePose(t,rest)
 if(move==='jump')return jumpPose(t,rest)
 return rest
}

// Separate the reader operation from the equipment commit. Timings compressed
// across the reference cuts. Travel is estimated from the model's guide.
export const scanSeconds=3.18
export function scanPose(t,g){
 const rest=sample('',0,g)
 const ease=(start,end)=>ramp((t-start)/(end-start))
 const ready=ease(0,.424)*(1-ease(2.696,scanSeconds))
 const open=ease(.36,.6), shut=ease(2.46,2.74)
 const tap=ease(0,.34)*(1-ease(.6,.92))
 const pick=ease(.6,.92)*(1-ease(1.04,1.48))
 const show=ease(1.04,1.48)*(1-ease(1.79,2.19))
 const insert=ease(1.79,2.19)*(1-ease(2.74,scanSeconds))
 const draw=arc(t,.94,1.53),sweep=arc(t,1.68,2.29)
 const glance=arc(t,.41,1.2),focus=arc(t,1.56,2.97)
 const reach=tap+insert
 // Carry the reader on an arc and keep fingers on the cover until
 // the slide has closed. Independent forearm roll is solved by the rig.
 const left=[turn(cover[0],[.04,-.91,.43],ready).slice(),
             turn(cover[1],[-.37,-.89,.23],ready).slice()]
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
 // Hands give before the pelvis compresses. Both recover by the end.
 const catchWeight=ramp((t-contact+.024)/.178)-ramp((t-contact-.154)/.306)
 const hit=ramp((t-contact)/.191)-ramp((t-contact-.191)/.269)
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
   pose.right[1][1]-=.45*catchWeight
   pose.right[0][1]-=.18*catchWeight
   pose.blade=blend(pose.blade,[-.10,.96,.29],1-ramp((t-contact)/.40))
   pose.left=blend(pose.left,[[.69,-.61,.28],[-.31,.67,.66]],reach)
 }else{
   pose.brace=.16*catchWeight
 }
 return {pose,shown}
}

// A single buffered attack can enter during recovery. The jump must land
// first, and the fire effect must expire before control changes tracks.
export const recovery={combo:1.749,slash:1.105,jump:1.698,block:1.24,fire:fireEnd+.02}
export const fadeTime=.285
export function linkedPose(move,t,gear,previous){
 const current=sample(move,t,gear)
 if(!previous||t>=fadeTime||!enabled(move,gear)||!enabled(previous.move,gear))return current
 const outgoing=sample(previous.move,previous.t+t,gear)
 const weight=ease5(t/fadeTime)
 for(const k of Object.keys(current)){
  if(k==='blade')current[k]=turn(outgoing[k],current[k],weight)
  else if(k==='left'||k==='right')current[k]=current[k].map((v,i)=>turn(outgoing[k][i],v,weight))
  else current[k]=blend(outgoing[k],current[k],weight)
 }
 return current
}
