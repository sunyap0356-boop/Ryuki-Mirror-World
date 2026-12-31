import * as T from 'three'
import {V} from './rig.js'
import {release,sample} from './moves.js'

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
   vec3 spectrum(float x){
    vec3 c=mix(vec3(.62,.027,.003),vec3(1.,.22,.006),smoothstep(.02,.29,x));
    c=mix(c,vec3(1.,.65,.027),smoothstep(.29,.58,x));
    c=mix(c,vec3(1.,.94,.39),smoothstep(.54,.84,x));
    return mix(c,vec3(1.,1.,.90),smoothstep(.84,1.05,x));
   }
   void main(){
    vec3 ray=normalize(entry-localEye);
    vec3 farSide=mix(vec3(-1.9,-1.9,-1.8-wake),vec3(1.9,1.9,1.8),step(vec3(0.),ray));
    vec3 span=abs(farSide-entry)/max(vec3(.00001),abs(ray));
    float stepLen=min(span.x,min(span.y,span.z))/18.;
    float temp=0.,mass=0.;
    for(int i=0;i<18;i++){
     vec3 p=entry+ray*(float(i)+.5)*stepLen;
     float back=clamp(-p.z/(1.+wake),0.,1.);
     p.y-=back*back*.48;
     p.xy+=back*vec2(sin(clock*17.+p.z*2.4),cos(clock*21.+p.z))*.17;
     float nose=max(0.,p.z);
     float d=length(vec3(p.xy,nose))+.80*back;
     if(d>1.53)continue;
     vec3 q=p*vec3(2.05,2.05,1.08);
     q.z+=clock*13.;
     q.y-=clock*3.;
     float a=sampleField(q+4.);
     float b=sampleField(q*2.16+a*1.6+vec3(0.,clock,0.));
     float c=sampleField(q*4.41+b*1.3);
     float f=.56*a+.29*b+.15*c;
     float edge=(f-.5)*(.97+.59*back);
     float density=1.-d+edge-.24*smoothstep(.82,1.,back);
     float tongue=1.-length(vec3(p.xy,nose-.06))*1.44-back*1.27;
     float hot=max(density-.20*back,tongue+.21+.17*(c-.5));
     mass+=smoothstep(.01,.45,density)*stepLen;
     temp=max(temp,hot);
    }
    float alpha=opacity*(1.-exp(-3.95*mass));
    if(alpha<.004)discard;
    gl_FragColor=vec4(spectrum(temp),alpha);
   }`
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
export function projectile(scene){
 const group=new T.Group(),orb=flame(),glow=halo(),flash=glow.clone()
 flash.material=glow.material.clone()
 const light=new T.PointLight(0xff6b19,0,1.45),muzzle=new T.PointLight(0xff801b,0,.43)
 const geo=new T.BufferGeometry(),count=86
 const vertices=new T.BufferAttribute(new Float32Array(count*6),3)
 const colors=new T.BufferAttribute(new Float32Array(count*6),3)
 geo.setAttribute('position',vertices)
 geo.setAttribute('color',colors)
 const sparks=new T.LineSegments(geo,new T.LineBasicMaterial({
  vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
 }))
 sparks.frustumCulled=false
 sparks.renderOrder=4
 scene.add(group,muzzle,flash)
 group.add(orb,glow,light,sparks)
 function hide(){
  group.visible=sparks.visible=flash.visible=false
  light.intensity=muzzle.intensity=0
 }
 hide()
 const smooth=T.MathUtils.smoothstep
 function update(t,actor,gear){
  if(!actor?.claw.visible||gear.right!=='claw'||t<.33||t>=1.55){hide();return}
  const age=Math.max(0,t-release)
  if(age>0)actor.pose(sample('fire',release,gear),gear)
  const origin=actor.mouth(),dir=actor.breath().normalize()
  if(age>0)actor.pose(sample('fire',t,gear),gear)
  const charge=smooth(t,.33,release),spread=smooth(age,0,.11)
  const fade=1-smooth(age,.51,.74)
  const pulse=1+.034*Math.sin(41*t)+.023*Math.sin(67*t)
  const size=(.009+.046*charge+.068*spread)*pulse*(.72+.28*fade)
  const travel=.012+.039*charge+age*(1.44+.40*age)
  const tail=Math.min(.52,Math.max(0,travel-size)*.93)
  group.visible=sparks.visible=flash.visible=true
  group.position.copy(origin).addScaledVector(dir,travel)
  group.quaternion.setFromUnitVectors(V(0,0,1),dir)
  orb.scale.setScalar(size)
  const u=orb.material.uniforms
  u.clock.value=t;u.wake.value=tail/size;u.opacity.value=fade*smooth(charge,0,.18)
  glow.scale.setScalar(size*5.1);glow.material.opacity=charge*.94*fade
  light.intensity=.087*charge*fade*pulse*(1+spread*2.1)
  const bloom=charge*(1-smooth(age,0,.19))
  muzzle.position.copy(actor.mouth()).addScaledVector(actor.breath(),.024)
  muzzle.intensity=.044*bloom*pulse
  flash.position.copy(muzzle.position)
  flash.material.opacity=bloom*.62
  flash.scale.setScalar(.07+.14*bloom+.15*spread)
  for(let i=0;i<count;i++){
   const life=(i*.618034+t*(1.6+.32*Math.sin(i)))%1
   const angle=i*2.4+life*.48
   const hot=Math.sin(Math.PI*life)**2
   const rad=size*(age>0?.51+life*(.95+.55*Math.sin(33*i)):1.78-1.62*life)
   const z=age>0?-life*Math.min(.85,travel*1.08):size*Math.sin(i*41)
   const x=Math.cos(angle)*rad,y=Math.sin(angle)*rad+age*life*.15
   const j=i*2
   vertices.setXYZ(j,x,y,z)
   vertices.setXYZ(j+1,x*1.04,y*1.04,z-(.009+.055*spread)*hot)
   colors.setXYZ(j,hot,hot*(i%3?.32:.68),hot*.065)
   colors.setXYZ(j+1,0,0,0)
  }
  vertices.needsUpdate=colors.needsUpdate=true
  sparks.material.opacity=charge*fade*.91
 }
 return {group,sparks,update,hide}
}
