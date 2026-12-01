'use strict';
window.CE3D=(()=>{
let quality='medium';try{quality=localStorage.getItem('ce32.quality')||'medium'}catch{}if(!['low','medium','high'].includes(quality))quality='medium';
let current=null, loading=null, generation=0, preferred=null, serverHour=(new Date().getUTCHours()+7)%24;
function setClock(value){const t=new Date(value);if(Number.isFinite(t.getTime()))serverHour=(t.getUTCHours()+7)%24}
try{const saved=localStorage.getItem('ce31.3d');if(saved==='on'||saved==='off')preferred=saved==='on'}catch{}
function use3D(code){return preferred??(code==='hanoi'&&!window.matchMedia('(max-width:700px)').matches);}
const names=[['city','Tòa thị chính'],['academy','Học viện'],['regional','Xưởng sản xuất'],['home','Nhà ở'],['citylife','Quảng trường'],['trade','Chợ & logistics'],['city','Công viên'],['library','Thư viện'],['life','Trạm y tế']];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(){if(window.BABYLON)return Promise.resolve(window.BABYLON);if(loading)return loading;loading=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/babylonjs@9.38.0/babylon.js';s.async=true;let timer=setTimeout(()=>{s.remove();reject(Error('Tải engine quá thời gian'))},12000);s.onload=()=>{clearTimeout(timer);window.BABYLON?resolve(window.BABYLON):reject(Error('Engine unavailable'))};s.onerror=()=>{clearTimeout(timer);s.remove();reject(Error('Không tải được engine'))};document.head.append(s)}).catch(e=>{loading=null;throw e});return loading}
function setQuality(q){if(['low','medium','high'].includes(q)){quality=q;try{localStorage.setItem('ce32.quality',q)}catch{}}}
function markup(region,here,home,svg){
 const enabled=use3D(region.code),style=window.CERegions.style(region.code);
 const tools=enabled?'<label class="ce32-quality">Đồ họa<select data-ce32-quality>'+
  [['low','Thấp'],['medium','Trung bình'],['high','Cao']].map(([k,v])=>'<option value="'+k+'" '+(quality===k?'selected':'')+'>'+v+'</option>').join('')+
  '</select></label><button type="button" data-ce32-focus>Chế độ game</button><button type="button" data-ce31-reset>Đặt lại camera</button>':'';
 return '<div class="ce31-stage" data-ce31-region="'+esc(region.code)+'" data-home="'+esc(home)+'" data-here="'+here+
  '" data-park="'+Number(region.buildings?.park||0)+'" data-library="'+Number(region.buildings?.library||0)+'" data-clinic="'+Number(region.buildings?.clinic||0)+'">'+
  '<div class="ce31-tools"><b>'+esc(style.name)+'</b><button type="button" data-ce31-toggle>'+(enabled?'Chuyển sang 2.5D':'Mở 3D')+'</button>'+tools+
  '<button type="button" data-ce31-full>Toàn màn hình</button></div><div class="ce31-view"><div class="ce31-fallback">'+svg+'</div><canvas class="ce31-canvas" aria-label="'+
  esc(region.name)+' 3D" tabindex="0" hidden></canvas><div class="ce31-caption" role="status">'+(enabled?'Đang tải 3D…':'Chế độ 2.5D')+'</div></div>'+
  '<div class="ce31-docks">'+names.map(([k,n])=>'<button type="button" data-world-tab="'+k+'">'+n+'</button>').join('')+'</div>'+
  (enabled?window.CELife3D.controls()+'<small>Kéo để xoay · cuộn hoặc chụm để thu phóng.</small>':'')+'</div>';
}
function dispose(){generation++;if(!current)return;const c=current;current=null;c.avatar?.dispose();c.observer?.disconnect();c.engine.stopRenderLoop();c.scene.dispose();c.engine.dispose()}
function build(B,engine,canvas,data,choose){
const V=(x,y,z)=>new B.Vector3(x,y,z),color=h=>B.Color3.FromHexString(h);
const scene=new B.Scene(engine);const camera=new B.ArcRotateCamera('orbit',-Math.PI/4,Math.PI/3.2,94,V(0,1,0),scene);camera.lowerRadiusLimit=24;camera.upperRadiusLimit=155;camera.lowerBetaLimit=.25;camera.upperBetaLimit=1.43;camera.wheelPrecision=35;camera.pinchPrecision=65;camera.panningSensibility=95;camera.attachControl(canvas,true);
const ambient=new B.HemisphericLight('ambient',V(0,1,0),scene),sun=new B.DirectionalLight('sun',V(-.6,-1,.45),scene);sun.position=V(30,45,-30);
const shadows=new B.ShadowGenerator(quality==='high'?2048:512*(quality==='medium'?2:1),sun);shadows.useBlurExponentialShadowMap=true;shadows.blurKernel=16;
const mats=new Map(),windows=[];function mat(h){if(!mats.has(h)){const m=new B.StandardMaterial(h,scene);m.diffuseColor=color(h);m.specularColor=color('#202b35');mats.set(h,m)}return mats.get(h)}
function box(n,x,y,z,w,h,d,c,key=null,cast=true){const m=B.MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);m.position=V(x,y+h/2,z);m.material=mat(c);m.metadata=key?{key}:null;m.isPickable=!!key;m.receiveShadows=quality!=='low';if(cast&&quality!=='low')shadows.addShadowCaster(m);return m}
function cylinder(n,x,y,z,h,d,c,key=null,top=d){const m=B.MeshBuilder.CreateCylinder(n,{height:h,diameterBottom:d,diameterTop:top,tessellation:10},scene);m.position=V(x,y+h/2,z);m.material=mat(c);m.metadata=key?{key}:null;m.isPickable=!!key;if(quality!=='low')shadows.addShadowCaster(m);return m}
const style=window.CERegions.style(data.ce31Region),terrain=window.CERegions.profile(data.ce31Region)?.terrain??'metro';
const road='#283c54',trim='#a5babc';
box('base',0,-1,0,75,1,75,'#24394c',null,false);box('grass',0,0,0,74,.15,74,style.grass,null,false);
for(const x of [-24,-8,8,24]){box('roadNS',x,.16,0,3.5,.08,74,road,null,false);box('roadEW',0,.17,x,74,.08,3.5,road,null,false);for(let i=-35;i<36;i+=3){box('mark',x,.25,i,.12,.02,1.35,'#f2e5b3',null,false);box('mark',i,.25,x,1.35,.02,.12,'#f2e5b3',null,false)}}
// Terrain props sit outside the pedestrian grid so they never block a walking route.
const waterfront=['metro','port','delta'].includes(terrain);
box(waterfront?'waterfront':'outer terrace',0,-.68,43,76,.2,12,waterfront?style.water:style.land,null,false);
box('terrain edge',0,.1,36.8,74,.25,.7,style.accent,null,false);
let transit=null;
if(terrain==='metro'){
 box('elevated rail',0,4.2,42,74,.38,2.1,'#537087',null,false);
 for(let x=-32;x<=32;x+=8){
  box('viaduct pillar',x,-.45,42,.7,4.7,.8,'#637d90',null,false);
  box('river light',x,.36,36.7,.45,.12,.36,'#70dfdf',null,false);
 }
 transit=new B.TransformNode('metro',scene);
 box('metro body',0,0,0,4.5,1,1.22,'#d6e9ef',null,false).parent=transit;
 box('metro windows',0,.53,0,4.23,.33,1.24,'#2b536e',null,false).parent=transit;
 transit.position=V(-32,4.57,42);
}else if(terrain==='hills'){
 for(let i=0;i<7;i++)cylinder('mountain ridge',-30+i*10,-.45,44,5+(i%3)*2,12,i%2===0?style.grass:'#536d68',null,2+i%3);
}else if(terrain==='plateau'){
 for(let i=0;i<7;i++){
  box('garden bed',-30+i*10,-.45,43,8,.3,6,i%2?style.grass:'#52683c',null,false);
  box('garden ridge',-30+i*10,-.12,43,7,.7,3,style.accent,null,false);
 }
}else if(terrain==='works'){
 for(let i=0;i<7;i++){
  box('freight bay',-30+i*10,-.45,43,8,.45,5,'#425968',null,false);
  box('freight crate',-31+i*10,0,42,4,1.6,2,i%2?style.facade:style.accent,null,false);
 }
}else{
 for(let i=0;i<5;i++){
  const x=-29+i*13;
  box('pier',x,-.4,40,terrain==='port'?7:4,.4,6,'#a89068',null,false);
  box('boat',x+3,-.45,45,terrain==='port'?6:4,.55,1.9,i%2?style.facade:'#f0cc93',null,false);
 }
}
function skyline(x,z,w,d,h,key){
 box('plaza',x,.17,z,w+1.3,.22,d+1.3,'#71969b',key,false);
 box('glass structure',x,.39,z,w,h,d,style.facade,key);
 box('roof cap',x,h+.39,z,w+.18,.3,d+.18,'#90b9c1',key,false);
 const bandStep=quality==='low'?4.2:2.1;
 for(let y=2;y<h;y+=bandStep){
  const band=box('light band',x,y,z,w+.08,.14,d+.08,'#93dce4',key,false);
  windows.push(band);
 }
 box('vertical facade',x-w*.25,.48,z+d/2+.05,.2,h-.1,.08,'#8ba4b7',key,false);
 box('roof volume',x,h+.7,z,w*.5,1.4,d*.52,'#54859a',key);
}

function tree(x,z){cylinder('trunk',x,.2,z,1.5,.26,'#806046');for(let i=0;i<3;i++){const m=B.MeshBuilder.CreateSphere('foliage',{diameter:1.65+i*.15,segments:6},scene);m.position=V(x+(i-1)*.48,2.1+i*.25,z+(i%2)*.45);m.material=mat(['#4d925a','#77ad63','#397b55'][i]);m.isPickable=false;if(quality!=='low')shadows.addShadowCaster(m)}}
function tower(x,z,w,d,h,roof,wall,key){box('foundation',x,.16,z,w+1,.25,d+1,trim,key,false);box('building',x,.4,z,w,h,d,wall,key);box('roof',x,h+.4,z,w+.4,.35,d+.4,roof,key);for(let y=1.3;y<h;y+=quality==='low'?3.2:1.6){for(let i=-w/2+.65;i<w/2-.3;i+=1.2){windows.push(box('window',x+i,y,z-d/2-.025,.63,.7,.06,'#8bd1e5',key,false));windows.push(box('window',x+i,y,z+d/2+.025,.63,.7,.06,'#8bd1e5',key,false))}for(let i=-d/2+.6;i<d/2-.3;i+=1.2){windows.push(box('window',x+w/2+.025,y,z+i,.06,.7,.63,'#8bd1e5',key,false));windows.push(box('window',x-w/2-.025,y,z+i,.06,.7,.63,'#8bd1e5',key,false))}}}
function lot(x,z,key){box('lot',x,.16,z,11,.12,11,'#a6c9a2',key,false);tree(x-4.5,z+4.5);tree(x+4.5,z-4.5)}
lot(-16,-16,'city');skyline(-16,-16,7,5,13,'city');
lot(0,-16,'academy');skyline(0,-16,7,6,15,'academy');
lot(16,-16,'regional');tower(15,-16,8,6,4.2,'#80adc0','#b7cbd2','regional');cylinder('chimney',20,.2,-18,9,1.1,'#bd8171','regional');
lot(-16,0,'home');
const houseMeshStart=scene.meshes.length;
tower(-18,0,3.4,4.6,data.home==='house'?6:3.6,'#dd946b','#ead2ad','home');tower(-13,1,3,4,5.8,'#80b7c5','#d3e2da','home');
const homeFallback=scene.meshes.slice(houseMeshStart);
lot(0,0,'citylife');
const plazaFallback=[
 cylinder('fountain',0,.3,0,.6,5.3,'#d2e5dc','citylife'),
 cylinder('water',0,.91,0,.12,4.8,'#67c6de','citylife'),
 cylinder('jet',0,1,0,2,.25,'#b8f5ff','citylife')
];
lot(16,0,'trade');skyline(14,0,4,6,10,'trade');tower(19,1,3,4,4.4,'#ce9264','#a9bac3','trade');
lot(-16,16,'city');for(let i=0;i<6;i++)tree(-20+i*1.6,16+(i%2?2:-2));if(+data.park)box('park path',-16,.3,16,8,.08,1.2,'#dbc8a0','city',false);
lot(0,16,'library');tower(0,16,6.5,5,+data.library?7:3.2,'#c2a6dd','#d9cde5','library');
lot(16,16,'life');tower(16,16,7,5,+data.clinic?6:3,'#ebf1df','#c2d9d6','life');box('sign',16,3,13.45,1.8,.4,.1,'#e3656f','life');
// Outer neighborhoods: 24 additional buildings.
const outer=[];for(const z of [-32,32])for(const x of [-32,-16,0,16,32])outer.push([x,z]);for(const x of [-32,32])for(const z of [-16,0,16])outer.push([x,z]);
for(const [i,[x,z]] of outer.entries()){let key=i%3===1?'home':'trade';box('sidewalk',x,.16,z,10,.14,10,'#c8c7b5',key,false);tower(x-2,z,3,4,3+(i%4)*1.4,['#c87656','#547f91','#b8a36f'][i%3],['#e4d5b8','#a8c5cd','#e9e3cc'][i%3],key);if(i%2===0)tower(x+2,z+1,3,3,3.2,'#b16f52','#d6c6a6',key);tree(x+3,z-3)}
for(let i=-32;i<=32;i+=8){box('lamp pole',i,.2,9.8,.13,3,.13,'#43545b',null,false);box('lamp',i,3.2,9.8,.55,.18,.4,'#ffdf94',null,false)}
async function assets(){
 if(!B.SceneLoader)return;
 try{
  await new Promise((resolve,reject)=>{
   if(B.SceneLoader.IsPluginForExtensionAvailable('.glb'))return resolve();
   const script=document.createElement('script');
   script.src='https://cdn.jsdelivr.net/npm/babylonjs-loaders@9.38.0/babylonjs.loaders.min.js';
   script.onload=resolve;script.onerror=reject;document.head.append(script);
  });
 }catch{return}
 if(scene.isDisposed)return;
 const props=[
  ['riverfront/metro-station.glb',-8,.02,42,null,[]],
  ['riverfront/townhouses.glb',-16,.2,0,'home',homeFallback],
  ['riverfront/riverside-plaza.glb',0,.28,0,'citylife',plazaFallback],
  ['townhouse.gltf',-4,.3,13,'home',[]],
  ['shop.gltf',12,.3,4,'trade',[]]
 ];
 await Promise.allSettled(props.map(async ([file,x,y,z,key,fallback])=>{
  const slash=file.lastIndexOf('/')+1;
  const result=await B.SceneLoader.ImportMeshAsync('', 'assets/models/'+file.slice(0,slash),file.slice(slash),scene);
  if(scene.isDisposed)return;
  const root=new B.TransformNode('asset-'+file,scene);
  root.position=V(x,y,z);
  for(const mesh of result.meshes){
   if(!mesh.parent)mesh.parent=root;
   const visible=mesh.getTotalVertices()>0;
   mesh.metadata=key&&visible?{key}:null;
   mesh.isPickable=!!mesh.metadata;
   if(visible&&quality!=='low'){
    mesh.receiveShadows=true;
    shadows.addShadowCaster(mesh);
   }
  }
  if(result.meshes.some(mesh=>mesh.getTotalVertices()>0)){
   for(const mesh of fallback){shadows.removeShadowCaster(mesh);mesh.dispose()}
  }
 }));
}
const movers=[];function vehicle(x,z,c,i){const root=new B.TransformNode('car',scene);const body=box('car',0,0,0,i%4===0?2.4:1.35,.5,.74,c);body.parent=root;const top=box('car roof',-.1,.5,0,i%4===0?1.8:.7,.3,.65,'#a6d6e3');top.parent=root;movers.push({root,kind:'car',x,z,i})}
for(let i=0;i<(quality==='low'?6:12);i++)vehicle(i%2?8:-8,0,['#f4bd55','#ed887e','#e5edf2'][i%3],i);
for(let i=0;i<(quality==='low'?8:16);i++){const root=new B.TransformNode('pedestrian',scene);const body=cylinder('person',0,.2,0,.8,.35,['#e4ad65','#5695bc','#df8294'][i%3]);body.parent=root;const head=B.MeshBuilder.CreateSphere('head',{diameter:.34,segments:8},scene);head.position.y=1.18;head.material=mat('#d9b199');head.isPickable=false;head.parent=root;movers.push({root,kind:'person',i})}
let elapsed=0;function light(night){scene.clearColor=night?new B.Color4(.035,.07,.13,1):new B.Color4(.16,.28,.38,1);ambient.intensity=night?.65:.88;sun.intensity=night?.32:1.15;sun.diffuse=color(night?'#9bb5ff':'#fff0c7');for(const m of windows){if(m.isDisposed())continue;m.material=mat(night?'#ffca78':'#8bd1e5')}mat('#ffca78').emissiveColor=color('#73502b');mat('#70dfdf').emissiveColor=color('#355c69')}
let pointer=null;scene.onPointerObservable.add(info=>{if(info.type===B.PointerEventTypes.POINTERDOWN)pointer=[scene.pointerX,scene.pointerY];if(info.type===B.PointerEventTypes.POINTERUP&&pointer){const distance=Math.hypot(scene.pointerX-pointer[0],scene.pointerY-pointer[1]);pointer=null;if(distance<7){const pick=scene.pick(scene.pointerX,scene.pointerY,m=>!!m.metadata?.key);if(pick?.hit)choose(pick.pickedMesh.metadata.key)}}});
function frame(dt,motion){if(motion)elapsed+=Math.min(dt,.05);if(transit)transit.position.x=(elapsed*6+5)%68-34;for(const m of movers){const t=elapsed*.13+m.i*.17;if(m.kind==='car'){m.root.position=V(m.x+(m.i%2?.6:-.6),.3,((t%1)*68-34)*(m.i%2?1:-1));m.root.rotation.y=Math.PI/2*(m.i%2?1:-1)}else{const a=t*2*Math.PI;m.root.position=V(Math.cos(a)*5.7,.25,Math.sin(a)*5.7);m.root.rotation.y=-a}}}
const avatar=window.CELife3D.attach(B,scene,camera,canvas,choose,box,cylinder,V,mat,data);
function reset(){
 const alpha=-Math.PI/4,beta=Math.PI/3.2,target=V(0,2,5);
 const sin=Math.sin,cos=Math.cos;
 const aspect=Math.max(.35,engine.getRenderWidth()/Math.max(1,engine.getRenderHeight()));
 const vertical=Math.tan(camera.fov/2)*.87;
 const horizontal=vertical*aspect;
 const points=[[-38,-1,-38],[38,-1,-38],[-38,-1,49],[38,-1,49],
  [-20,16,-19],[4,17,-13],[18,12,4],[-16,9,46],[38,5,44]];
 let radius=0;
 for(const [x,y,z] of points){
  const dx=x-target.x,dy=y-target.y,dz=z-target.z;
  const depth=dx*cos(alpha)*sin(beta)+dy*cos(beta)+dz*sin(alpha)*sin(beta);
  const across=dx*sin(alpha)-dz*cos(alpha);
  const up=-dx*cos(alpha)*cos(beta)+dy*sin(beta)-dz*sin(alpha)*cos(beta);
  radius=Math.max(radius,depth+Math.max(Math.abs(across)/horizontal,Math.abs(up)/vertical));
 }
 camera.alpha=alpha;camera.beta=beta;
 camera.setTarget(target);
 camera.upperRadiusLimit=Math.max(155,radius*1.2);
 camera.radius=radius;
 camera.inertialRadiusOffset=camera.inertialAlphaOffset=camera.inertialBetaOffset=0;
}
return {scene,light,frame,reset,assets,avatar}
}
async function mount(root){const host=root.querySelector('.ce31-stage');if(!host||!use3D(host.dataset.ce31Region))return;const token=++generation;const canvas=host.querySelector('canvas'),caption=host.querySelector('.ce31-caption'),fallback=host.querySelector('.ce31-fallback');let engine,scene,cityAvatar;
try{const B=await load();if(token!==generation||!host.isConnected)return;if(!B.Engine.isSupported())throw Error('WebGL không được hỗ trợ');canvas.hidden=false;engine=new B.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,adaptToDeviceRatio:false});engine.setHardwareScalingLevel(quality==='low'?2:quality==='high'?1:Math.max(1,(window.devicePixelRatio||1)/1.5));const city=build(B,engine,canvas,host.dataset,key=>{host.querySelector('[data-world-tab="'+key+'"]')?.click()});scene=city.scene;cityAvatar=city.avatar;if(host.dataset.ce31Region==='hanoi')void city.assets();const mode=localStorage.getItem('ce3.scene.mode')||'auto';const hour=serverHour;city.light(mode==='night'||mode==='auto'&&(hour<6||hour>=18));const motion=localStorage.getItem('ce3.scene.motion')!=='off'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;const observer=new ResizeObserver(()=>engine.resize());observer.observe(host);current={engine,scene,observer,reset:city.reset,avatar:city.avatar};fallback.hidden=true;caption.textContent='3D · Babylon.js';engine.resize();city.reset();engine.runRenderLoop(()=>{if(!document.hidden){city.frame(engine.getDeltaTime()/1000,motion);city.avatar.frame(engine.getDeltaTime()/1000);scene.render()}});engine.onContextLostObservable.add(()=>{if(current?.engine===engine){dispose();canvas.hidden=true;fallback.hidden=false;caption.textContent='WebGL gián đoạn · đã chuyển 2.5D'}});
}catch(e){const active=token===generation&&host.isConnected;if(current&&current.engine===engine)dispose();else{cityAvatar?.dispose();scene?.dispose();engine?.dispose()}if(active){canvas.hidden=true;fallback.hidden=false;caption.textContent='2.5D dự phòng · '+e.message}}}
function toggle(code){preferred=!use3D(code);try{localStorage.setItem('ce31.3d',preferred?'on':'off')}catch{}}
function reset(){current?.reset()}
return {markup,mount,dispose,toggle,reset,build,load,setClock,setQuality,walk:()=>current?.avatar.toggle(),enter:()=>current?.avatar.enter()};
})();
