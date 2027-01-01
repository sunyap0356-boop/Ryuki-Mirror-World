import * as T from 'three'
import {V} from './rig.js'
import {release,fireEnd,sample} from './moves.js'

// Periodic 3D density field. A fixed seed keeps a scrubbed flame reproducible.
function turbulence(){
 const n=48, bytes=new Uint8Array(n**3)
 let state=173
 for(let i=0;i<bytes.length;i++){
  state=(Math.imul(1664525,state)+1013904223)>>>0
  bytes[i]=state>>>24
 }
 const tex=new T.Data3DTexture(bytes,n,n,n)
 tex.format=T.RedFormat
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
 tex.needsUpdate=true
 return tex
}

// Trace through the small bounding volume in launch coordinates. The head
// travels along +Z. Local -Z is the wake, independent of the camera angle.
function flame(){
 const uniforms={field:{value:turbulence()},clock:{value:0},opacity:{value:0},wake:{value:0}}
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`
   uniform float wake;
   varying vec3 localEye,entry;
   void main(){
    localEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
    entry=position*vec3(3.8,3.8,3.6+wake)-vec3(0.,0.,.5*wake);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(entry,1.);
   }`,
  fragmentShader:`
   uniform highp sampler3D field;
   uniform float clock,opacity,wake;
   varying vec3 localEye,entry;
   float sampleField(vec3 q){return texture(field,q/48.).r;}
   vec3 spectrum(float k){
    // Linear light. Encode once, after emission and opacity are evaluated.
    vec3 c=mix(vec3(.13,.002,.0004),vec3(.94,.017,.0004),smoothstep(.03,.22,k));
    c=mix(c,vec3(1.,.185,.002),smoothstep(.23,.45,k));
    c=mix(c,vec3(1.,.75,.022),smoothstep(.44,.73,k));
    return mix(c,vec3(1.,.991,.79),smoothstep(.7,1.09,k));
   }
   void main(){
    vec3 ray=normalize(entry-localEye);
    vec3 farSide=mix(vec3(-1.9,-1.9,-1.8-wake),vec3(1.9,1.9,1.8),step(vec3(0.),ray));
    vec3 span=abs(farSide-entry)/max(vec3(.00001),abs(ray));
    float stepLen=min(span.x,min(span.y,span.z))/22.;
    float heat=0.,mass=0.,core=0.;
    for(int i=0;i<22;i++){
     vec3 p=entry+ray*(float(i)+.5)*stepLen;
     float tail=clamp(-p.z/(wake+1.),0.,1.);
     float flow=p.z*1.42+clock*9.;
     vec2 twist=vec2(sin(flow),cos(flow));
     p.xy-=tail*(.24*twist+vec2(.12,.50*tail));
     float front=max(0.,p.z);
     float d=length(vec3(p.xy,front));
     if(d>1.75)continue;
     // Two scales of curling advection pull hot patches off the leading
     // surface into narrower, broken streamers as the projectile travels.
     vec3 q=p*vec3(2.7,2.7,1.18);
     q.xy+=twist*(.26+.43*tail);
     q.z+=clock*10.;
     float a=sampleField(q*.68);
     float b=sampleField(q*1.73+vec3(1.5*a,-2.*a,.4*a));
     float c=sampleField(q*4.3+1.36*b);
     float eddy=(a-.5)*.60+(b-.5)*.35+(c-.5)*.20;
     float radius=length(p);
     float shell=1.035-radius+eddy*.81;
     float wakeShape=.91-d-tail*.90+eddy*(1.15+.43*tail);
     wakeShape-=.35*smoothstep(.78,1.,tail)+front*.42;
     float density=max(shell,wakeShape);
     float ridge=1.-smoothstep(0.,.12,abs(eddy+shell*.12));
     float strands=smoothstep(.04,.38,density)*ridge;
     float source=max(0.,1.-radius*.99+eddy*.49);
     core=max(core,source);
     heat+=(max(0.,density)*(1.15-.85*tail)+strands*.23)*stepLen;
     mass+=smoothstep(-.07,.34,density)*stepLen;
    }
    float alpha=opacity*(1.-exp(-mass*3.65));
    if(alpha<.004)discard;
    float energy=.79*(1.-exp(-1.47*heat))+.48*core;
    gl_FragColor=vec4(spectrum(energy),alpha);
    #include <colorspace_fragment>
   }
   `
 })
 const mesh=new T.Mesh(new T.BoxGeometry(),material)
 mesh.frustumCulled=false
 mesh.renderOrder=3
 return mesh
}
function halo(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const c=canvas.getContext('2d'),grad=c.createRadialGradient(64,64,0,64,64,64)
 for(const [t,color] of [[0,'#ffb951'],[.28,'#ff640088'],[.6,'#f3290027'],[1,'#ff240000']])grad.addColorStop(t,color)
 c.fillStyle=grad;c.fillRect(0,0,128,128)
 return new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),transparent:true,
  blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}))
}
// A single dynamic draw for all hot streaks. Each strip has a white tip
// and a tapering orange tail; the direction is in the launch frame.
function embers(){
 const n=76,geo=new T.BufferGeometry()
 const xyz=new T.BufferAttribute(new Float32Array(n*12),3)
 const rgb=new T.BufferAttribute(new Float32Array(n*12),3)
 const indices=[]
 for(let i=0;i<n;i++){
  const j=i*4
  indices.push(j,j+1,j+2,j,j+2,j+3)
 }
 geo.setAttribute('position',xyz);geo.setAttribute('color',rgb);geo.setIndex(indices)
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
   blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false}))
 mesh.material.forceSinglePass=true
 mesh.frustumCulled=false;mesh.renderOrder=4
 function write(age,radius,travel,fade){
  const ramp=T.MathUtils.smoothstep(age,0,.14)
  mesh.material.opacity=fade*ramp
  for(let i=0;i<n;i++){
   const f=(i*.618034+age*(1.42+.44*Math.sin(i)))%1
   const heat=Math.sin(Math.PI*f)**2
   const twist=i*2.39996+.77*f
   const d=radius*(.44+f*(1.5+.71*Math.cos(17*i)))
   const x=Math.cos(twist)*d,y=Math.sin(twist)*d+.08*f*f
   const z=-Math.min(.88,travel*.95)*f
   const len=(.026+.076*heat)*(.64+.34*Math.sin(i*11))*ramp
   const w=.0028*heat
   const dx=Math.sin(twist)*w,dy=Math.cos(twist)*w
   const j=i*4
   xyz.setXYZ(j,x,y,z)
   xyz.setXYZ(j+1,x+dx,y+dy,z-.12*len)
   xyz.setXYZ(j+2,x*1.14,y*1.14+.01*f,z-len)
   xyz.setXYZ(j+3,x-dx,y-dy,z-.12*len)
   rgb.setXYZ(j,1,.96,.38)
   rgb.setXYZ(j+1,1,.34,.024)
   rgb.setXYZ(j+2,.4,.006,0)
   rgb.setXYZ(j+3,1,.23,.01)
  }
  xyz.needsUpdate=rgb.needsUpdate=true
 }
 return {mesh,write}
}

export function projectile(scene){
 const group=new T.Group(),orb=flame(),glow=halo(),flash=glow.clone()
 flash.material=glow.material.clone()
 const light=new T.PointLight(0xff7117,0,1.62),muzzle=new T.PointLight(0xff7215,0,.55)
 const {mesh:sparks,write}=embers()
 const pool=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
  map:glow.material.map,depthWrite:false,transparent:true,toneMapped:false,
  blending:T.AdditiveBlending
 }))
 pool.rotation.x=-Math.PI/2
 scene.add(group,muzzle,flash,pool)
 group.add(orb,glow,light,sparks)
 function hide(){
  group.visible=sparks.visible=flash.visible=pool.visible=false
  light.intensity=muzzle.intensity=0
 }
 hide()
 const smooth=T.MathUtils.smoothstep
 const launches=new WeakMap()
 function update(t,actor,gear){
  if(!actor?.claw.visible||gear.right!=='claw'||t<release-.225||t>=fireEnd){hide();return}
  const age=Math.max(0,t-release)
  // Light inside the moving jaw, but no detached projectile on the wind-up.
  const heat=smooth(t,release-.225,release)*(1-smooth(age,.01,.205))
  const flashPeak=smooth(age,0,.034)*(1-smooth(age,.034,.135))
  const mouth=actor.mouth(),axis=actor.breath().normalize()
  flash.visible=true
  muzzle.position.copy(mouth).addScaledVector(axis,-.028+.048*flashPeak)
  muzzle.intensity=.018*heat+.18*flashPeak
  flash.position.copy(muzzle.position)
  flash.material.opacity=.76*heat+.21*flashPeak
  flash.scale.setScalar(.126*heat+.37*flashPeak)
  if(t<release){
   group.visible=sparks.visible=pool.visible=false
   light.intensity=0
   return
  }
  // The rig stays in stage coordinates and the clip is deterministic.
  // Solve the launch transform once, even if the first frame is mid-flight.
  if(!launches.has(actor)){
   actor.pose(sample('fire',release,gear),gear)
   launches.set(actor,{origin:actor.mouth(),dir:actor.breath().normalize()})
   actor.pose(sample('fire',t,gear),gear)
  }
  const {origin,dir}=launches.get(actor)
  const spread=smooth(age,0,.155)
  const fade=1-smooth(age,.53,fireEnd-release)
  const size=(.024+.116*spread)*(1+.018*Math.sin(58*age))*(.69+.31*fade)
  const travel=.009+age*(1.5+age*.82)
  const tail=Math.min(.77,Math.max(0,travel-size)*1.11)
  group.visible=sparks.visible=pool.visible=true
  group.position.copy(origin).addScaledVector(dir,travel)
  group.quaternion.setFromUnitVectors(V(0,0,1),dir)
  orb.scale.setScalar(size)
  const u=orb.material.uniforms
  u.clock.value=age;u.wake.value=tail/size;u.opacity.value=fade
  glow.scale.setScalar(size*4.7)
  glow.material.opacity=.68*fade
  light.intensity=(.045+.47*spread)*fade
  pool.position.copy(group.position).addScaledVector(dir,-tail*.39)
  pool.position.y=-.005
  pool.scale.set(.98,1.38+tail,1)
  pool.material.opacity=.24*fade*spread
  write(age,size,travel,fade)
 }
 return {group,sparks,flash,pool,update,hide}
}
