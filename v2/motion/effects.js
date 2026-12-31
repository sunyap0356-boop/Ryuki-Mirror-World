import * as T from 'three'
import {V} from './rig.js'
import {release,sample} from './moves.js'

// Layered procedural plasma and sparks. All positions use an absolute shot clock.
export function projectile(scene){
 const group=new T.Group(), light=new T.PointLight(0xff7722,0,.86)
 const surface=new T.ShaderMaterial({
  uniforms:{time:{value:0},alpha:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 p;varying float incidence;
   void main(){p=position;vec4 mv=modelViewMatrix*vec4(position,1.);
   incidence=abs(dot(normalize(normalMatrix*normal),normalize(-mv.xyz)));gl_Position=projectionMatrix*mv;}`,
  fragmentShader:`varying float incidence;varying vec3 p;uniform float time;uniform float alpha;
  float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float noise(vec3 p){
   vec3 f=fract(p);f=f*f*(3.-2.*f);p=floor(p);
   return mix(mix(mix(hash(p),hash(p+vec3(1,0,0)),f.x),mix(hash(p+vec3(0,1,0)),hash(p+vec3(1,1,0)),f.x),f.y),
   mix(mix(hash(p+vec3(0,0,1)),hash(p+vec3(1,0,1)),f.x),mix(hash(p+vec3(0,1,1)),hash(p+1.),f.x),f.y),f.z); }
   void main(){vec3 q=p*3.+vec3(0.,-time*3.,time*5.);
    float fire=.55*noise(q)+.3*noise(q*2.6)+.15*noise(q*6.);
    float k=smoothstep(.48,1.31,fire+.78*incidence);
    vec3 col=mix(vec3(1.,.04,.002),vec3(1.,.53,.03),k);
    gl_FragColor=vec4(mix(col,vec3(1.,.98,.7),smoothstep(.65,.94,k)),alpha*smoothstep(.08,.55,incidence+fire*.4));}`
 })
 const orb=new T.Mesh(new T.SphereGeometry(1,40,28),surface)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128
 const c=canvas.getContext('2d'),grad=c.createRadialGradient(64,64,0,64,64,64)
 for(const [t,color] of [[0,'#ffffbc'],[.22,'#ff9900c0'],[.42,'#ff4b0060'],[1,'#ee1d0000']])grad.addColorStop(t,color)
 c.fillStyle=grad;c.fillRect(0,0,128,128)
 const texture=new T.CanvasTexture(canvas)
 const glow=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 glow.scale.setScalar(4.8)
 const geometry=new T.BufferGeometry(), points=new T.BufferAttribute(new Float32Array(96*3),3)
 geometry.setAttribute('position',points)
 const sparks=new T.Points(geometry,new T.PointsMaterial({size:.026,map:texture,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 sparks.frustumCulled=false
 scene.add(group,sparks);group.add(glow,orb,light);group.visible=sparks.visible=false
 function hide(){group.visible=sparks.visible=false;light.intensity=0}
 function update(t,actor,gear){
  if(!actor?.claw.visible||gear.right!=='claw'||t<.33||t>1.55){hide();return}
  const age=Math.max(0,t-release)
  // Rebuild the emission transform when seeking, including directly past launch.
  if(age>0)actor.pose(sample('fire',release,gear),gear)
  const origin=actor.mouth(),dir=actor.breath()
  if(age>0)actor.pose(sample('fire',t,gear),gear)
  const charge=T.MathUtils.smoothstep(t,.33,release)
  const fade=1-T.MathUtils.smoothstep(age,.54,.74)
  group.visible=sparks.visible=true
  const size=.008+.042*charge+.044*T.MathUtils.smoothstep(age,0,.12)
  group.position.copy(origin).addScaledVector(dir,age*1.51+.014)
  group.scale.setScalar(size)
  surface.uniforms.time.value=t;surface.uniforms.alpha.value=fade
  glow.material.opacity=fade;light.intensity=charge*fade*.15
  for(let i=0;i<points.count;i++){
   const u=(i*.618+t*2.2)%1,a=i*17.8+t*1.5
   const radius=(age>0?u+.25:1.8-u)*size
   const r=group.position.clone().addScaledVector(dir,-u*Math.min(.43,age*1.6))
   r.add(V(Math.cos(a)*radius,Math.sin(a)*radius+age*u*.12,.022*Math.sin(i)))
   points.setXYZ(i,r.x,r.y,r.z)
  }
  points.needsUpdate=true;sparks.material.opacity=fade
 }
 return {group,sparks,update,hide}
}
