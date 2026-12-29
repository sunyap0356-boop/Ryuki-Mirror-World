import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

const $ = id => document.getElementById(id)
const status = message => $('status').textContent = message
const view = $('view')
let renderer
try {
  renderer = new T.WebGLRenderer({ alpha:true, antialias:true })
} catch (error) {
  status('无法启动 WebGL 2，请检查浏览器硬件加速')
  throw error
}
const canvas = renderer.domElement
view.append(canvas)
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.shadowMap.enabled = true
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(36,1,.01,100)
camera.position.z = 5
const orbit = new OrbitControls(camera,canvas)
orbit.enableDamping = true
orbit.autoRotateSpeed = 2
const room = new RoomEnvironment()
const pmrem = new T.PMREMGenerator(renderer)
scene.environment = pmrem.fromScene(room).texture
room.dispose()
pmrem.dispose()
const key = new T.DirectionalLight(0xfff3df,3)
key.castShadow = true
key.shadow.mapSize.set(1024,1024)
key.shadow.bias = -.0003
scene.add(key,key.target)
let model, radius = 1, angle = .7, busy = false
let center = new T.Vector3()
function illuminate(){
  renderer.shadowMap.needsUpdate = true
  key.target.position.copy(center)
  key.position.set(Math.sin(angle),1,Math.cos(angle)).multiplyScalar(radius*3).add(center)
  const d = radius*1.25
  Object.assign(key.shadow.camera,{left:-d,right:d,top:d,bottom:-d,near:radius,far:radius*7})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = radius*.002
}

// Ignore hidden originals when framing replacements.
function bounds(root){
  root.updateWorldMatrix(true,true)
  const box = new T.Box3()
  root.traverseVisible(node=>{
    if(node.isMesh)  {
      const source = node.isSkinnedMesh || node.isInstancedMesh ? node : node.geometry
      if(!source.boundingBox) source.computeBoundingBox()
      box.union(source.boundingBox.clone().applyMatrix4(node.matrixWorld))
    }
  })
  return box.getBoundingSphere(new T.Sphere())
}
function focus(root,side=1){
  if(!root) return
  const sphere = bounds(root)
  if(!(sphere.radius>0)) return status('此挂点没有可观察的网格')
  const half = Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect))
  orbit.target.copy(sphere.center)
  camera.position.copy(orbit.target)
  camera.position.z += side*sphere.radius*1.06/Math.sin(half)
  orbit.update()
}
function fit(){
  const sphere = bounds(model)
  center = sphere.center
  radius = sphere.radius
  camera.near = radius*.0005
  camera.far = radius*100
  camera.updateProjectionMatrix()
  orbit.minDistance = radius*.005
  orbit.maxDistance = radius*40
  illuminate()
  focus(model)
}
let ratio = Math.min(devicePixelRatio,1.75)
function resize(){
  const w = view.clientWidth, h = view.clientHeight
  if(!w || !h) return
  camera.aspect = w/h
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(ratio)
  renderer.setSize(w,h,false)
}
new ResizeObserver(resize).observe(view)
$('all').onclick = ()=>focus(model)
$('back').onclick = ()=>focus(model,-1)
$('spin').onclick = ()=>{
  orbit.autoRotate = !orbit.autoRotate
  $('spin').textContent = orbit.autoRotate?'停止旋转':'自动旋转'
}
canvas.ondblclick = event=>{
  if(!model) return
  const rect = canvas.getBoundingClientRect()
  const ray = new T.Raycaster()
  ray.setFromCamera(new T.Vector2(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height),camera)
  const meshes = []
  model.traverseVisible(o=>{if(o.isMesh) meshes.push(o)})
  const hit = ray.intersectObjects(meshes,false)[0]
  if(hit){
    const direction = camera.position.clone().sub(orbit.target).normalize()
    orbit.target.copy(hit.point)
    camera.position.copy(hit.point).addScaledVector(direction,radius*.42)
    orbit.update()
  }
}

function slider(panel,label,value,max,apply){
  const row = document.createElement('label')
  const input = document.createElement('input')
  input.type = 'range'
  input.min = 0
  input.max = max
  input.step = .01
  input.value = value
  const number = document.createElement('output')
  number.value = Number(value).toFixed(2)
  input.oninput = ()=>{
    number.value = (+input.value).toFixed(2)
    apply(+input.value)
  }
  row.append(label,input,number)
  $(panel).append(row)
}
slider('lights','方位',angle,6.28,v=>{angle=v;illuminate()})
slider('lights','主光',3,8,v=>key.intensity=v)
slider('lights','环境',1,3,v=>scene.environmentIntensity=v)
slider('lights','曝光',1,3,v=>renderer.toneMappingExposure=v)

const materials = $('materials')
const list = node => [node.material].flat().filter(Boolean)
function refresh(){
  renderer.shadowMap.needsUpdate = true
  const unique = new Set()
  model.traverseVisible(o=>list(o).forEach(m=>{if(m.isMeshStandardMaterial) unique.add(m)}))
  const items = [...unique]
  materials.replaceChildren(...items.map((m,i)=>new Option(m.name||'材质 '+(i+1),i)))
  materials.onchange = ()=>{
    $('surface').replaceChildren()
    const m = items[materials.selectedIndex]
    if(!m) return
    slider('surface','金属度',m.metalness,1,v=>m.metalness=v)
    slider('surface','粗糙度',m.roughness,1,v=>m.roughness=v)
  }
  materials.onchange()
}
function release(root){
  if(!root) return
  root.removeFromParent()
  const assets = new Set()
  root.traverse(o=>{
    if(o.geometry) assets.add(o.geometry)
    if(o.skeleton) assets.add(o.skeleton)
    for(const mat of list(o)){
      assets.add(mat)
      for(const value of Object.values(mat)) if(value?.isTexture) assets.add(value)
    }
  })
  for(const item of assets){
    if(item.isTexture) item.image?.close?.()
    item.dispose()
  }
}

const slots = [
  ['Helmet','头盔'],['Belt','腰带'],['BackArmor','背甲'],['DragVisor','龙召机']
].map(([name,label])=>{
  const row = document.createElement('div')
  row.className = 'row'
  const slot = {name,label}
  for(const [id,title,fn] of [
    ['look',label,()=>focus(slot.part||slot.original, name==='BackArmor'?-1:1)],
    ['swap','替换',()=>choose(slot)],
    ['reset','还原',()=>replace(slot,null)]
  ]){
    const button = document.createElement('button')
    button.textContent = title
    button.disabled = true
    button.onclick = ()=>{part.selectedIndex=slots.indexOf(slot);edit();fn()}
    slot[id] = button
    row.append(button)
  }
  $('slots').append(row)
  return slot
})
const part = $('part'), nodes = $('node')
const active = ()=>slots[part.selectedIndex]
const current = s=>s.part || s.original
const initial = new WeakMap()
let candidates = []
slots.forEach(s=>part.add(new Option(s.label)))

function sync(){
  $('load').disabled = busy
  for(const s of slots){
    s.look.disabled = busy || !current(s)
    s.swap.disabled = busy || !model
    s.reset.disabled = busy || !s.part
  }
  $('bind').disabled = busy || !nodes.value || !!active().part
  $('clear').disabled = busy || !active().original || !!active().part
  $('zero').disabled = busy || !current(active())
}
function edit(){
  const s = active(), obj = current(s)
  nodes.value = String(candidates.indexOf(s.original))
  $('pose').replaceChildren()
  sync()
  if(!obj) return
  if(!initial.has(obj)) initial.set(obj,{
    position:obj.position.clone(),rotation:obj.rotation.clone(),scale:obj.scale.clone(),factor:1
  })
  const base = initial.get(obj)
  function field(label,value,min,max,step,apply){
    const row = document.createElement('label')
    const range = document.createElement('input'), number = document.createElement('input')
    range.type = 'range'
    number.type = 'number'
    number.inputMode = 'decimal'
    Object.assign(range,{min,max,step})
    number.step = 'any'
    range.value = number.value = +value.toFixed(5)
    function change(input){
      let v = input.valueAsNumber
      if(!Number.isFinite(v)) return
      if(label==='尺寸') v = Math.max(.0001,v)
      apply(v)
      renderer.shadowMap.needsUpdate = true
      range.value = v
      if(input===range || +number.value!==v) number.value = v
    }
    range.oninput = ()=>change(range)
    number.onchange = ()=>change(number)
    row.append(label,range,number)
    $('pose').append(row)
  }
  field('尺寸',base.factor,.01,4,.01,v=>{
    base.factor = v
    obj.scale.copy(base.scale).multiplyScalar(v)
  })
  const span = radius / Math.max(.00001,obj.parent.getWorldScale(new T.Vector3()).length()/Math.sqrt(3))
  for(const a of 'xyz'){
    field('移 '+a,obj.position[a]-base.position[a],-span,span,span/500,v=>obj.position[a]=base.position[a]+v)
  }
  for(const a of 'xyz'){
    field('转 '+a,T.MathUtils.radToDeg(obj.rotation[a]-base.rotation[a]),-180,180,1,
      v=>obj.rotation[a]=base.rotation[a]+T.MathUtils.degToRad(v))
  }
}
function restore(obj){
  const base = initial.get(obj)
  if(!base) return
  for(const key of ['position','rotation','scale']) obj[key].copy(base[key])
  base.factor = 1
  renderer.shadowMap.needsUpdate = true
}
$('zero').onclick = ()=>{restore(current(active()));edit()}
part.onchange = edit
nodes.onchange = ()=>{
  sync()
  const node = candidates[nodes.value]
  if(node?.visible) focus(node)
}
function contains(parent,child){
  for(let n=child;n;n=n.parent) if(n===parent) return true
  return false
}
function assign(obj){
  const s = active()
  if(obj && slots.some(other=>other!==s && other.original &&
      (contains(other.original,obj)||contains(obj,other.original))))
    return status('节点与其他部件重叠，请先解绑')
  if(s.original) restore(s.original)
  s.original = obj
  edit()
  status(s.label+(obj?'已绑定':'已解绑'))
}
$('bind').onclick = ()=>assign(candidates[nodes.value])
$('clear').onclick = ()=>assign(null)
function replace(s,partRoot){
  release(s.part)
  s.part = partRoot
  if(s.original) s.original.visible = !partRoot
  if(partRoot){
    if(s.anchor) s.anchor.add(partRoot)
    else if(s.original){
      s.original.parent.add(partRoot)
      partRoot.position.copy(s.original.position)
      partRoot.quaternion.copy(s.original.quaternion)
      partRoot.scale.copy(s.original.scale)
    } else model.add(partRoot)
  }
  part.selectedIndex = slots.indexOf(s)
  refresh()
  edit()
  if(current(s)) s.look.onclick()
  else focus(model)
  status(s.label+(partRoot?'已替换':'已还原'))
}
function install(root){
  release(model)
  model = root
  scene.add(model)
  candidates = []
  nodes.replaceChildren(new Option('选择 Tripo 节点…',''))
  root.traverseVisible(o=>{
    if(o===root || o.isBone || !(o.isMesh || o.getObjectByProperty('isMesh',true))) return
    const i = candidates.push(o)-1
    nodes.add(new Option((i+1)+' · '+(o.name||'未命名')+(o.isMesh?' · 网格':' · 组'),i))
  })
  for(const s of slots){
    s.part = null
    s.original = model.getObjectByName(s.name)
    s.anchor = model.getObjectByName(s.name+'_Socket')
  }
  $('empty').hidden = true
  fit()
  refresh()
  edit()
  status('加载完成 · '+candidates.length+' 个节点可选')
}
const manager = new T.LoadingManager()
manager.setURLModifier(url=>{
  if(/^(blob:|data:)/.test(url)) return url
  throw Error('请使用内嵌纹理与缓冲区的 GLB')
})
const loader = new GLTFLoader(manager)
function choose(slot){
  const input = $('file')
  input.value = ''
  input.onchange = async()=>{
    const file = input.files[0]
    if(!file || busy) return
    busy = true
    sync()
    let root
    try {
      status('读取 '+file.name)
      const data = await file.arrayBuffer()
      if(new DataView(data).getUint32(0,true)!==0x46546c67) throw Error('文件不是 GLB')
      status('解析模型和纹理…')
      root = (await loader.parseAsync(data,'')).scene
      root.traverse(o=>{
        if(slot && o.isSkinnedMesh) throw Error('替换件仅支持刚性网格')
        if(o.isMesh) o.castShadow = o.receiveShadow = true
      })
      const size = bounds(root).radius
      if(!(size>0 && Number.isFinite(size))) throw Error('未找到有效网格')
      if(slot) replace(slot,root)
      else install(root)
    } catch(error){
      if(root && !root.parent) release(root)
      status('加载失败 · '+error.message)
    } finally {
      busy = false
      sync()
    }
  }
  input.click()
}
$('load').onclick = ()=>choose(null)

renderer.info.autoReset = false
let start = performance.now(), frames = 0, previous = start
renderer.setAnimationLoop(now=>{
  orbit.update(Math.min((now-previous)/1000,.05))
  previous = now
  renderer.info.reset()
  const shadowFrame = renderer.shadowMap.needsUpdate
  renderer.render(scene,camera)
  frames++
  if(now-start<1000 || shadowFrame) return
  const fps = Math.round(frames*1000/(now-start))
  $('stats').value = fps+' FPS · '+renderer.info.render.triangles.toLocaleString()+' 三角面'
  if(model && !document.hidden && fps<50 && ratio>1){
    ratio = Math.max(1,ratio-.25)
    resize()
  }
  frames = 0
  start = now
})
status('就绪 · 等待 GLB')
