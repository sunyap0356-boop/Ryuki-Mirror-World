import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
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
    if(m.normalMap) {
      const sign=Math.sign(m.normalScale.y)||1
      slider('surface','法线强度',m.normalScale.x,2,v=>m.normalScale.set(v,v*sign))
    }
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
function replace(s,asset){
  // Mount transform belongs to the carrier. Keep the asset hierarchy intact.
  const partRoot = asset ? new T.Group() : null
  if(asset){
    partRoot.name = s.name
    partRoot.add(asset)
  }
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
  $('download').hidden=true
  if(download) URL.revokeObjectURL(download)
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
// Keep original binary assets for editable local saves. The downloadable GLB
// is a separate snapshot containing just the visible assembly.
// Three r170 normally re-encodes images through canvas. Use source slices
// for unchanged embedded textures, retaining JPEG quality and PNG channels.
const embedded = new WeakMap()
function indexImages(gltf,file,data){
  const {json,associations}=gltf.parser
  const header=new DataView(data)
  const chunk=20+header.getUint32(12,true)
  if(chunk+8>data.byteLength || header.getUint32(chunk+4,true)!==0x004e4942) return
  for(const [texture,ref] of associations){
    if(!texture.isTexture || !texture.image) continue
    const image=json.images?.[json.textures?.[ref.textures]?.source]
    const view=json.bufferViews?.[image?.bufferView]
    if(!view || view.buffer!==0 || !['image/jpeg','image/png'].includes(image.mimeType)) continue
    const start=chunk+8+(view.byteOffset||0)
    embedded.set(texture.image,file.slice(start,start+view.byteLength,image.mimeType))
  }
}
function preserveImages(writer){
  const indices=new Map()
  const fallback=writer.processImage.bind(writer)
  writer.processImage=(image,format,flipY,type)=>{
    const blob=embedded.get(image)
    if(!blob || flipY) return fallback(image,format,flipY,type)
    if(indices.has(image)) return indices.get(image)
    const def={mimeType:blob.type}
    const images=writer.json.images ||= []
    const index=images.push(def)-1
    indices.set(image,index)
    writer.pending.push(writer.processBufferViewImage(blob).then(id=>{
      writer.json.bufferViews[id].byteLength=blob.size
      def.bufferView=id
    }))
    return index
  }
  return {name:'PreserveEmbeddedImages'}
}
const sources = new WeakMap()
const surfaces = new WeakMap()
// Some static Tripo GLBs list optional extensions without using them.
// Only ignore the two known empty declarations. Inspect the full glTF tree
// so an actual payload (or required extension) never silently disappears.
function unsupportedExtensions(json){
  const supported = new Set(['KHR_texture_transform','KHR_materials_unlit'])
  const optional = new Set(['KHR_materials_volume','FB_ngon_encoding'])
  if(json.extensionsRequired?.some(name=>!supported.has(name))) return true
  if(json.extensionsUsed?.some(name=>!supported.has(name) && !optional.has(name))) return true
  const pending=[json]
  while(pending.length){
    const obj=pending.pop()
    if(obj.extensions && Object.keys(obj.extensions).some(name=>!supported.has(name))) return true
    for(const value of Object.values(obj)){
      if(value && typeof value==='object') pending.push(value)
    }
  }
  return false
}
function remember(root, file, gltf){
  const mats = new Set()
  root.traverse(node=>list(node).forEach(m=>mats.add(m)))
  surfaces.set(root,[...mats])
  const json = gltf.parser.json
  sources.set(root,{file,unsupported:!!(json.skins?.length || json.animations?.length ||
    unsupportedExtensions(json))})
}
function poseOf(o){
  return o && {p:o.position.toArray(),r:o.rotation.toArray(),s:o.scale.toArray(),factor:initial.get(o)?.factor??1}
}
function setPose(o,t){
  if(!o || !t) return
  if(!initial.has(o)) initial.set(o,{position:o.position.clone(),rotation:o.rotation.clone(),scale:o.scale.clone()})
  initial.get(o).factor=t.factor
  o.position.fromArray(t.p)
  o.rotation.fromArray(t.r)
  o.scale.fromArray(t.s)
}
function snapshot(){
  const assets = [model,...slots.map(s=>s.part?.children[0])]
  return {
    files:assets.map(o=>o && sources.get(o).file),
    mats:assets.map(o=>o && surfaces.get(o).map(m=>[m.metalness,m.roughness,m.normalScale?.toArray()])),
    bindings:slots.map(s=>({index:candidates.indexOf(s.original),original:poseOf(s.original),part:poseOf(s.part)})),
    selection:part.selectedIndex
  }
}
async function storage(value){
  const db = await new Promise((resolve,reject)=>{
    const request = indexedDB.open('mirror-assembly',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('projects')
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
  })
  try {
    return await new Promise((resolve,reject)=>{
      const tx = db.transaction('projects',value?'readwrite':'readonly')
      const store = tx.objectStore('projects')
      const req = value ? store.put(value,'local-v1') : store.get('local-v1')
      tx.oncomplete=()=>resolve(req.result)
      tx.onabort=()=>reject(tx.error)
    })
  } finally { db.close() }
}
async function parse(file,isPart){
  const data=await file.arrayBuffer()
  if(data.byteLength<20 || new DataView(data).getUint32(0,true)!==0x46546c67) throw Error('文件不是 GLB')
  const gltf=await loader.parseAsync(data,'')
  const root=gltf.scene
  try {
    root.traverse(o=>{
      if(isPart && o.isSkinnedMesh) throw Error('替换件仅支持刚性网格')
      if(o.isMesh) o.castShadow=o.receiveShadow=true
    })
    const size=bounds(root).radius
    if(!(size>0 && Number.isFinite(size))) throw Error('未找到有效网格')
    indexImages(gltf,file,data)
    remember(root,file,gltf)
    return root
  } catch(e){ release(root); throw e }
}
async function run(label,fn){
  if(busy) return
  busy=true
  $('panel').inert=true
  status(label)
  try { await fn() }
  catch(e){ status('操作失败 · '+e.message) }
  finally { busy=false; $('panel').inert=false; sync() }
}
$('save').onclick=()=>run('正在保存…',async()=>{
  if(!model) throw Error('请先导入 GLB')
  const data=snapshot()
  // Store bytes, not a transient reference to a file provider.
  data.files=await Promise.all(data.files.map(f=>f?.arrayBuffer()))
  await storage(data)
  status('已保存至本机浏览器 · 同站点可恢复')
})
$('resume').onclick=()=>run('正在读取本机装配…',async()=>{
  const data=await storage()
  if(!data) throw Error('此站点尚无本机存档')
  const roots=[]
  try {
    for(const [i,bytes] of data.files.entries()){
      const root=bytes && await parse(new Blob([bytes]),i>0)
      roots.push(root)
      if(root) surfaces.get(root).forEach((m,j)=>{
        const [metal,rough,normal]=data.mats[i][j]
        if(metal!=null) m.metalness=metal
        if(rough!=null) m.roughness=rough
        if(normal) m.normalScale.fromArray(normal)
      })
    }
  } catch(e){roots.forEach(release); throw e}
  install(roots[0])
  data.bindings.forEach((b,i)=>{
    const s=slots[i]
    s.original=candidates[b.index]
    setPose(s.original,b.original)
    if(roots[i+1]){
      replace(s,roots[i+1])
      setPose(s.part,b.part)
    }
  })
  part.selectedIndex=data.selection
  fit()
  edit()
  refresh()
  status('已恢复本机装配')
})
let download
$('export').onclick=()=>run('正在生成静态 GLB…',async()=>{
  if(!model) throw Error('请先导入 GLB')
  if([model,...slots.map(s=>s.part?.children[0])].some(o=>o && sources.get(o).unsupported))
    throw Error('含动画、骨骼或未验证扩展，请使用本机保存')
  model.updateMatrixWorld(true)
  const bytes=await new GLTFExporter().register(preserveImages).parseAsync(model,{binary:true,onlyVisible:true,trs:true})
  if(download) URL.revokeObjectURL(download)
  download=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))
  const link=$('download')
  link.href=download
  link.download='assembly-'+Date.now()+'.glb'
  link.hidden=false
  link.textContent='下载 GLB 快照 · '+(bytes.byteLength/1e6).toFixed(1)+' MB'
  status('已生成快照，编辑后请重新生成')
})
function choose(slot){
  const input=$('file')
  input.value=''
  input.onchange=()=>{
    const file=input.files[0]
    if(!file) return
    run('解析 '+file.name,async()=>{
      const root=await parse(file,!!slot)
      if(slot) replace(slot,root)
      else install(root)
    })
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
