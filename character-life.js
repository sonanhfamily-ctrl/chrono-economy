'use strict';
window.CELife3D=(()=>{
const spots=[[-16,-16,'city','Tòa thị chính'],[0,-16,'academy','Học viện'],[16,-16,'regional','Xưởng'],[-16,0,'home','Nhà ở'],[0,0,'citylife','Quảng trường'],[16,0,'trade','Chợ'],[-16,16,'city','Công viên'],[0,16,'library','Thư viện'],[16,16,'life','Y tế']];
let outfit='teal';try{outfit=localStorage.getItem('ce33.outfit')||'teal'}catch{}
const palette={teal:'#138f85',blue:'#426ac5',red:'#c65c55',gold:'#c29c42'};if(!palette[outfit])outfit='teal';
function setOutfit(v){if(palette[v]){outfit=v;try{localStorage.setItem('ce33.outfit',v)}catch{}}}
function controls(){return '<div class="ce33-controls"><button type="button" data-ce33-walk>Đi bộ / Camera</button><button type="button" data-ce33-enter>Vào công trình gần nhất</button><label>Áo<select data-ce33-outfit>'+Object.keys(palette).map((k,i)=>'<option value="'+k+'" '+(k===outfit?'selected':'')+'>'+['Xanh ngọc','Xanh lam','Đỏ','Vàng'][i]+'</option>').join('')+'</select></label><div class="ce33-pad" aria-label="Điều khiển nhân vật"><button data-ce33-dir="up" aria-label="Tiến">↑</button><button data-ce33-dir="left" aria-label="Trái">←</button><button data-ce33-dir="down" aria-label="Lùi">↓</button><button data-ce33-dir="right" aria-label="Phải">→</button></div><span data-ce33-status>WASD / phím mũi tên để đi bộ</span></div>'}
function attach(B,scene,camera,canvas,choose,box,cylinder,V,mat,data){
const root=new B.TransformNode('player-avatar',scene);root.position=V(-8,.28,4);
const torso=box('avatar shirt',0,.78,0,.68,.85,.4,palette[outfit]);torso.parent=root;
const head=B.MeshBuilder.CreateSphere('avatar head',{diameter:.52,segments:12},scene);head.position=V(0,1.93,0);head.material=mat('#d7a77d');head.parent=root;head.isPickable=false;
const hair=B.MeshBuilder.CreateSphere('avatar hair',{diameter:.54,segments:10},scene);hair.scaling.y=.48;hair.position=V(0,2.1,-.035);hair.material=mat('#27313b');hair.parent=root;hair.isPickable=false;
const limbs=[];for(const x of [-.2,.2]){const leg=box('avatar leg',0,-.72,0,.24,.72,.26,'#283c58');const pivot=new B.TransformNode('hip',scene);pivot.position=V(x,.78,0);pivot.parent=root;leg.parent=pivot;limbs.push(pivot);const shoe=box('shoe',0,-.78,.09,.28,.16,.42,'#26313c');shoe.parent=pivot}
const arms=[];for(const x of [-.46,.46]){const pivot=new B.TransformNode('shoulder',scene);pivot.position=V(x,1.52,0);pivot.parent=root;const arm=box('avatar arm',0,-.63,0,.22,.65,.23,'#d7a77d');arm.parent=pivot;arms.push(pivot)}
const keys=new Set(),host=canvas.closest?.('.ce31-stage');let walking=false,phase=0,near=null;
const destinations=spots.concat(window.CERegions.sceneStops(data.ce31Region).map(p=>[p.x,p.z,'quest-'+p.key,p.name]));
const blocked=(x,z)=>{if(Math.abs(x)>34||Math.abs(z)>30)return true;return [...spots.map(([a,b])=>[a,b,5.7,5.7]),...[-32,32].flatMap(z=>[-32,-16,0,16,32].map(x=>[x,z,5.5,5.5])),...[-32,32].flatMap(x=>[-16,0,16].map(z=>[x,z,5.5,5.5])),[-4,13,2.5,2.5],[12,4,2.5,2.5]].some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)};
function status(){const el=host?.querySelector('[data-ce33-status]');if(el)el.textContent=(walking?'Đi bộ · ':'Camera · ')+(near?'Gần '+near[3]+' · E để vào':'WASD / mũi tên')}
function toggle(){walking=!walking;keys.clear();if(walking){camera.inputs?.removeByType('ArcRotateCameraKeyboardMoveInput');camera.radius=32;camera.setTarget(root.position.add(V(0,1,0)));canvas.focus?.()}status()}
function enter(){if(near)choose(near[2]);else status()}
const map={w:'up',arrowup:'up',s:'down',arrowdown:'down',a:'left',arrowleft:'left',d:'right',arrowright:'right'};
function down(e){if(!walking||!host?.isConnected||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(e.target?.tagName))return;const k=e.key.toLowerCase();if(map[k]){e.preventDefault();keys.add(map[k])}else if(k==='e'&&!e.repeat){e.preventDefault();enter()}}
function up(e){keys.delete(map[e.key.toLowerCase()])}
function clear(){keys.clear()}
window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear);document.addEventListener('visibilitychange',clear);
const pad=host?.querySelector('.ce33-pad');function press(e){const b=e.target.closest('[data-ce33-dir]');if(!b)return;e.preventDefault();if(!walking)toggle();keys.add(b.dataset.ce33Dir);b.setPointerCapture?.(e.pointerId)}function release(e){const b=e.target.closest('[data-ce33-dir]');if(b)keys.delete(b.dataset.ce33Dir)}
pad?.addEventListener('pointerdown',press);for(const e of ['pointerup','pointercancel','lostpointercapture'])pad?.addEventListener(e,release);
function frame(dt){dt=Math.min(.05,Math.max(0,dt));let x=Number(keys.has('right'))-Number(keys.has('left')),z=Number(keys.has('up'))-Number(keys.has('down'));let moving=walking&&(x||z);if(moving){let n=Math.hypot(x,z);x/=n;z/=n;let a=camera.alpha;let dx=(-Math.sin(a)*x-Math.cos(a)*z)*dt*7,dz=(Math.cos(a)*x-Math.sin(a)*z)*dt*7;let p=root.position;if(!blocked(p.x+dx,p.z))p.x+=dx;if(!blocked(p.x,p.z+dz))p.z+=dz;root.rotation.y=Math.atan2(dx,dz);phase+=dt*11;camera.setTarget(p.add(V(0,1,0)))}for(let i=0;i<2;i++){limbs[i].rotation.x=moving?Math.sin(phase+i*Math.PI)*.55:0;arms[i].rotation.x=-limbs[i].rotation.x}let next=destinations.reduce((best,s)=>Math.hypot(root.position.x-s[0],root.position.z-s[1])<Math.hypot(root.position.x-best[0],root.position.z-best[1])?s:best,spots[0]);if(Math.hypot(root.position.x-next[0],root.position.z-next[1])>10)next=null;if(next!==near){near=next;status()}}
function dispose(){keys.clear();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear);document.removeEventListener('visibilitychange',clear);pad?.removeEventListener('pointerdown',press);for(const e of ['pointerup','pointercancel','lostpointercapture'])pad?.removeEventListener(e,release)}
status();return {frame,toggle,enter,dispose,blocked}
}
return {controls,attach,setOutfit};
})();
