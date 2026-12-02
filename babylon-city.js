'use strict';
// V3.21a · Bộ vẽ 3D mới: chi tiết tĩnh vẽ bằng thin instances, bầu trời và sương,
// tông màu ACES, bóng PCF, glow ban đêm, ba mức đồ họa và nhãn HTML trên cảnh.
window.CE3D=(()=>{
let quality='medium';try{quality=localStorage.getItem('ce32.quality')||'medium'}catch{}if(!['low','medium','high'].includes(quality))quality='medium';
let current=null, loading=null, generation=0, preferred=null, serverHour=(new Date().getUTCHours()+7)%24;
function setClock(value){const t=new Date(value);if(Number.isFinite(t.getTime()))serverHour=(t.getUTCHours()+7)%24}
try{const saved=localStorage.getItem('ce31.3d');if(saved==='on'||saved==='off')preferred=saved==='on'}catch{}
function use3D(code){return preferred??(Object.hasOwn(regional3D,code)&&!window.matchMedia('(max-width:700px)').matches);}
const names=[['city','Tòa thị chính'],['academy','Học viện'],['regional','Xưởng sản xuất'],['home','Nhà ở'],['citylife','Quảng trường'],['trade','Chợ & logistics'],['city','Công viên'],['library','Thư viện'],['life','Trạm y tế']];
// Nine lots in the same order as the docks; positions match CELife3D spots.
const lots=[[-16,-16],[0,-16],[16,-16],[-16,0],[0,0],[16,0],[-16,16],[0,16],[16,16]].map(([x,z],i)=>({x,z,key:names[i][0],name:names[i][1]}));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(){if(window.BABYLON)return Promise.resolve(window.BABYLON);if(loading)return loading;loading=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/babylonjs@9.38.0/babylon.js';s.async=true;let timer=setTimeout(()=>{s.remove();reject(Error('Tải engine quá thời gian'))},12000);s.onload=()=>{clearTimeout(timer);window.BABYLON?resolve(window.BABYLON):reject(Error('Engine unavailable'))};s.onerror=()=>{clearTimeout(timer);s.remove();reject(Error('Không tải được engine'))};document.head.append(s)}).catch(e=>{loading=null;throw e});return loading}
function setQuality(q){if(['low','medium','high'].includes(q)){quality=q;try{localStorage.setItem('ce32.quality',q)}catch{}}}
function markup(region,here,home,svg){
 const enabled=use3D(region.code),style=window.CERegions.style(region.code),id=window.CERegions.identity?.(region.code);
 const route=window.CERegions.sceneStops(region.code);
 const stops=route.map(p=>'<button type="button" data-city-preview="'+esc(region.code)+'" data-mission-stop="'+p.key+'">'+p.number+' · '+esc(p.name)+'</button>').join('');
 const tools=enabled?'<label class="ce32-quality">Đồ họa<select data-ce32-quality>'+
  [['low','Thấp'],['medium','Trung bình'],['high','Cao']].map(([k,v])=>'<option value="'+k+'" '+(quality===k?'selected':'')+'>'+v+'</option>').join('')+
  '</select></label><button type="button" data-ce32-focus>Chế độ game</button><button type="button" data-ce31-reset>Đặt lại camera</button>':'';
 return '<div class="ce31-stage" data-ce31-region="'+esc(region.code)+'" data-sector="'+esc(region.sector||'tech')+'" data-home="'+esc(home)+'" data-here="'+here+
  '" data-park="'+Number(region.buildings?.park||0)+'" data-library="'+Number(region.buildings?.library||0)+'" data-clinic="'+Number(region.buildings?.clinic||0)+'">'+
  '<div class="ce31-tools"><b>'+esc((id?.emoji?id.emoji+' ':'')+(id?.badge||style.name))+'</b><button type="button" data-ce31-toggle>'+(enabled?'Chuyển sang 2.5D':'Mở 3D')+'</button>'+tools+
  '<button type="button" data-ce31-full>Toàn màn hình</button></div><div class="ce31-view"><div class="ce31-fallback">'+svg+'</div><canvas class="ce31-canvas" aria-label="'+
  esc(region.name)+' 3D" tabindex="0" hidden></canvas><div class="ce31-labels" aria-hidden="true"></div><div class="ce31-caption" role="status">'+(enabled?'Đang tải 3D…':'Chế độ 2.5D')+'</div></div>'+
  '<div class="ce31-docks">'+names.map(([k,n])=>'<button type="button" data-world-tab="'+k+'">'+n+'</button>').join('')+'</div>'+
  (stops?'<nav class="ce31-docks ce-mission-route" aria-label="Điểm nhiệm vụ">'+stops+'</nav>':'')+
  (enabled?window.CELife3D.controls()+'<small>Kéo để xoay · cuộn hoặc chụm để thu phóng.</small>':'')+'</div>';
}
function dispose(){generation++;if(!current)return;const c=current;current=null;c.cleanup?.();c.labels?.replaceChildren();c.avatar?.dispose();c.observer?.disconnect();c.engine.stopRenderLoop();c.scene.dispose();c.engine.dispose()}

// Deterministic randomness per region, so a city looks the same on every visit.
function seeded(text){let h=2166136261;for(const ch of String(text))h=Math.imul(h^ch.charCodeAt(0),16777619);let s=h>>>0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Wall and roof colours of each terrain group (real building materials of the region).
const kits={
 metro:{walls:['#e6c46a','#efe1c4','#d9a86a','#f1d48a','#cfc6b0','#e8b7a0','#b9cbc4'],roofs:['#b5523b','#9c4632','#c8673f'],civic:'#e3b65b'},
 port:{walls:['#eef0ea','#d7e3e6','#c9d6d0','#f0e6cf','#b8cbd3','#e4ddd0'],roofs:['#4f6f86','#6c8797','#b8603f'],civic:'#e9e5da'},
 hills:{walls:['#d9c7a5','#c7b08a','#e3d6b8','#b99e7c','#cdbb96'],roofs:['#6b4a35','#7d5a40','#58616a'],civic:'#d8c8a6'},
 works:{walls:['#d7dad4','#c4ccd1','#e2dccb','#b9c2c8','#d3cbbb'],roofs:['#7d8f99','#5d6f7c','#a35f45'],civic:'#dad6cc'},
 plateau:{walls:['#efe2d0','#e6cfc2','#f2e9d8','#d9c2b0','#e9dcc8'],roofs:['#a4553e','#8b4a3a','#6d7a5a'],civic:'#ece0cc'},
 delta:{walls:['#e8dcc0','#d9cfa8','#c8d6b0','#efe6cf','#dccdb0'],roofs:['#7d8f99','#9aa7a0','#b5664a'],civic:'#e6dcc4'}
};
const sky={day:['#5f9bd0','#a8d2ea','#f3dfb8'],night:['#0b1430','#1b2f52','#2c3f5c']};

// Distinct per-province 3D landmark builders using the shared thin-instance batches.
const regional3D={
 hanoi:{
  metroRail:true,water:true,
  back({bx,lamps}){
   const bxg=28,steel='#4b4f55';bx(bxg,1,43.5,3,.3,15,'#5d5145');
   for(let z=37.5;z<=49.5;z+=4)bx(bxg,0,z,1.2,1,1.2,'#8d8273');
   for(const s of[-1.4,1.4]){
    bx(bxg+s,1.25,43.5,.16,.16,14,steel);bx(bxg+s,3.4,43.5,.16,.16,14,steel);
    for(let z=36.5;z<=50.5;z+=2)bx(bxg+s,1.3,z,.15,2.1,.15,steel);
    for(let z=36.5;z<50.5;z+=2){bx(bxg+s,1.3,z,.1,2.9,.1,steel,.76);bx(bxg+s,1.3,z+2,.1,2.9,.1,steel,-.76)}
   }
   for(let z=36.5;z<=50.5;z+=2)bx(bxg,3.4,z,2.8,.12,.12,steel);
   lamps.push([bxg,3.6,43.5,.6,.2,.6]);
  },
  park({water,bx,roof}){
   water(-16,.26,16,7,.08,6,'#3f8fa6');bx(-16,.26,16,1.6,.3,1.6,'#9a8c6a');
   bx(-16,.56,16,.9,.9,.9,'#d9cdb2');bx(-16,1.46,16,.7,.7,.7,'#d9cdb2');bx(-16,2.16,16,.5,.5,.5,'#d9cdb2');roof(-16,2.66,16,.7,.4,.7,'#8a6a4a');
  }
 },
 haiphong:{
  water:true,
  back({bx,roof,style}){
   for(let i=0;i<5;i++){
    const x=-29+i*13;bx(x,0,40,7,.4,6,'#a89068');
    bx(x+3,.02,45,6,.55,1.9,i%2?style.facade:'#f0cc93');roof(x+3,.57,45,1.6,.6,1.2,'#e9e4d8');
   }
   for(const x of[-21,-8]){
    for(const dx of[-2.6,2.6])bx(x+dx,0,38.5,.65,9,.8,'#d98c48');
    bx(x,9,38.5,6.6,1,1.2,'#f1ab56');bx(x,9.4,41.7,.7,.7,8,'#f1ab56');
    bx(x,6.4,45,.12,3,.12,'#414951');bx(x,6,45,2.4,.4,.5,'#d98c48');
   }
   bx(4,.15,46,15,1.15,3.6,'#354c64');
   for(let i=0;i<5;i++)bx(-1+i*2.5,1.3,46,2.2,1.3,2.6,i%2?'#cb6852':'#558f99');
  },
  park({water,bx,drum,crown}){
   water(-16,.26,16,6.8,.08,5.6,'#2f839c');
   bx(-16,.34,16,2.8,.4,2.8,'#dcd5c5');drum(-16,.74,16,1.1,2.2,'#e9e4d8');drum(-16,2.94,16,1.4,.55,'#d96248');
   for(const dx of[-2.5,2.5])crown(-16+dx,1.4,16,1.1,'#e85a4f');
  }
 },
 cantho:{
  water:true,
  back({bx,roof,crown}){
   for(let i=0;i<7;i++){
    const x=-24+i*7,z=42+(i%3)*2;
    bx(x,.14,z,4.5,.5,1.35,'#875735');roof(x-.6,.72,z,1.8,.6,1.55,'#d9b572');
    bx(x+1,.7,z,.12,3.1,.12,'#a58155');crown(x+1,3.45,z,.65,'#a5ad51');
   }
   bx(0,.65,39,26,.35,1.2,'#ab865d');
   for(const x of[-12,-6,0,6,12])bx(x,.1,39,.38,.65,.38,'#77553b');
  },
  park({water,bx,roof,crown}){
   water(-16,.26,16,7.2,.08,5.8,'#3a8a7e');
   bx(-16,.34,16,2.4,1.3,2.4,'#875735');roof(-16,1.64,16,3.2,1,3.2,'#d9b572');
   for(const [dx,dz] of[[-2.4,-1.8],[2.4,1.6],[-2.2,1.8]])crown(-16+dx,.6,16+dz,.7,'#f094b4');
  }
 },
 bacninh:{
  water:false,
  back({bx,roof,win,lamps,drum}){
   // High-tech electronics cleanroom campus with glass skybridge and rooftop solar rows.
   bx(-16,.2,44,18,5.2,7.5,'#dce6ec');bx(-16,5.4,44,18.4,.35,7.9,'#8ea4b5');
   bx(14,.2,44,16,4.8,7.2,'#d4dfe6');bx(14,5,44,16.4,.35,7.6,'#8ea4b5');
   for(let x=-23;x<=-9;x+=2.2)win(x,2.6,40.2,1.4,1.6,.08);
   for(let x=8;x<=20;x+=2.2)win(x,2.4,40.3,1.4,1.5,.08);
   // Skybridge connecting the two electronics halls.
   bx(-1,3.2,43.5,12,1.8,2.2,'#46738c');
   for(let x=-5.5;x<=3.5;x+=1.8){win(x,3.5,42.38,1.2,1,.08);lamps.push([x,4.9,43.5,.5,.12,.5])}
   // Rooftop solar panels and cleanroom exhaust drums.
   for(let i=0;i<5;i++)bx(-22+i*3,5.8,44,2.2,.18,4.6,'#244968',.28);
   for(let i=0;i<4;i++)bx(9+i*3.2,5.4,44,2.2,.18,4.4,'#244968',.28);
   for(const x of[-28,28]){drum(x,.2,44,2.4,4.4,'#b8c6cf');bx(x,4.6,44,2.8,.3,2.8,'#4e7a8c')}
   // Traditional Kinh Bac Quan Ho temple gate accent on the west edge.
   bx(-31,.2,45,5,2.2,4,'#d9c5a0');roof(-31,2.4,45,6.4,1.5,5.2,'#9b3b2c');roof(-31,3.7,45,4.2,1.1,3.4,'#b34836');
  },
  park({water,bx,roof}){
   water(-16,.26,16,6.5,.08,5.4,'#3e8b82');
   bx(-16,.3,16,2.8,1.5,2.4,'#6e3b2b');roof(-16,1.8,16,3.8,1.1,3.4,'#a83f2e');roof(-16,2.75,16,2.4,.75,2.2,'#c0503c');
  }
 },
 ninhbinh:{
  water:true,
  back({bx,peak,roof,crown,lamps}){
   // Trang An / Tam Coc karst peaks rising from emerald river + Bai Dinh terraced pagoda + sampans.
   const karsts=[[-30,11,11.5,'#4b6156'],[-19,10,14,'#5a7263'],[-8,9,10.5,'#485e53'],[4,11,13.5,'#556c5d'],[16,9.5,11,'#4d6458'],[29,12,15,'#5f7466']];
   for(const [x,w,h,c] of karsts){peak(x,0,46.5,w,h,c);peak(x-2.6,0,48.2,w*.65,h*.72,'#3e5449')}
   // Bai Dinh tiered temple pavilion perched on eastern karst ridge.
   bx(24,3.8,45,6.4,1.8,4.2,'#d9c9a8');roof(24,5.6,45,7.4,1.3,5,'#8e482f');
   bx(24,6.7,45,4.2,1.5,3,'#e3d3b4');roof(24,8.2,45,5.2,1.2,3.8,'#a15538');
   lamps.push([24,9.5,45,.6,.25,.6]);
   // Wooden sampan boats gliding along the riverfront.
   for(const [x,z] of[[-24,41],[-12,42.5],[2,41.2],[14,42.2]]){
    bx(x,.14,z,4.2,.38,1.15,'#7a5132');bx(x-.5,.52,z,1.3,.35,.8,'#d9c095');crown(x+1.4,.95,z,.55,'#d9c99e');
   }
  },
  park({water,bx}){
   water(-16,.26,16,7.4,.08,5.8,'#2e8a88');
   bx(-16,.34,16,4.2,.35,1.2,'#c7b899');bx(-16,.52,16,1.8,.35,1.2,'#d9cbb0');
  }
 },
 hue:{
  metroRail:false,water:true,
  back({bx,roof,drum,lamps,tree}){
   // Cau Trang Tien: six silver parabolic arch spans over the Perfume River.
   bx(-8,1.4,43.5,38,.32,2.6,'#8d969d');
   for(let i=0;i<=6;i++){
    const px=-27+i*6.3;bx(px,0,43.5,1,1.4,2.8,'#9ea6ad');
    if(i<6){
     const cx=px+3.15;
     for(const s of[-1.1,1.1]){
      bx(cx-1.9,1.7,43.5+s,.18,2,.18,'#dce6ee',0,0,-.45);
      bx(cx+1.9,1.7,43.5+s,.18,2,.18,'#dce6ee',0,0,.45);
      bx(cx,3.4,43.5+s,3.2,.22,.22,'#edf4f8');
     }
     lamps.push([cx,3.65,43.5,.5,.18,.5]);
    }
   }
   // Ngo Mon Imperial Gate with yellow glazed Ngu Phung roof on north bank.
   bx(-22,.3,49,14,2.8,3.6,'#8c6252');bx(-22,3.1,49,10.5,1.8,2.8,'#a33b32');
   roof(-22,4.9,49,12,1.6,3.8,'#dca53a');roof(-22,6.2,49,7.4,1.2,2.8,'#e8b84b');
   for(const dx of[-3.6,0,3.6])bx(-22+dx,.3,47.15,1.4,1.9,.25,'#2a1c19');
   // Thien Mu 7-tier octagonal pagoda overlooking the river on the east bank.
   for(let t=0;t<7;t++){
    const s=3.4-t*.32,y=.3+t*1.35;
    drum(25,y,48.5,s,1.15,'#9e4b3d');drum(25,y+1.1,48.5,s+.75,.25,'#4d5955');
   }
   drum(25,9.8,48.5,.35,1.6,'#e8be59');lamps.push([25,11.3,48.5,.55,.28,.55]);
   for(const x of[-6,4,14])tree(x,49.8,.95);
  },
  park({water,bx,roof}){
   water(-16,.26,16,7.2,.08,5.8,'#3a8494');
   bx(-16,.3,16,2.6,1.6,2.6,'#9e3b33');roof(-16,1.9,16,3.4,1.2,3.4,'#dca53a');
  }
 },
 danang:{
  water:true,
  back({bx,peak,drum,lamps}){
   // Cau Rong (Dragon Bridge): white deck with golden undulating arches and dragon head.
   bx(-2,1.7,43.5,42,.4,3,'#e2e8ed');
   for(let x=-20;x<=16;x+=9)bx(x,0,43.5,1.2,1.7,3,'#8e9da8');
   for(let i=0;i<5;i++){
    const x=-19+i*8.2,peakY=i%2===0?5.6:4.2;
    bx(x-2.1,2,43.5,.55,peakY-1.6,.65,'#e8b339',0,0,-.58);
    bx(x+2.1,2,43.5,.55,peakY-1.6,.65,'#e8b339',0,0,.58);
    bx(x,peakY+.2,43.5,2.6,.65,.75,'#f3c752');
    lamps.push([x,peakY+.9,43.5,.55,.24,.55]);
   }
   // Sculpted dragon head at east end of the bridge.
   bx(19.2,4.4,43.5,2.4,2.1,1.6,'#f0bf42',0,0,-.25);bx(20.6,5.5,43.5,1.5,.9,1.1,'#ffcf59');
   lamps.push([21.3,5.9,43.5,.65,.3,.65]);
   // Sun Wheel coastal observation wheel on the west bank.
   bx(-29,.3,48.5,.45,9,.45,'#d4dfe6',0,0,.22);bx(-26.5,.3,48.5,.45,9,.45,'#d4dfe6',0,0,-.22);
   for(let a=0;a<12;a++){
    const ang=a/12*Math.PI*2,wx=-27.75+Math.cos(ang)*3.8,wy=7.2+Math.sin(ang)*3.8;
    bx(wx,wy,48.5,.6,.6,.55,'#e86f52');if(a%2===0)lamps.push([wx,wy,48.2,.35,.35,.25]);
   }
   // Ngu Hanh Son (Marble Mountains) limestone cluster at east coast.
   peak(29,0,47.5,9,10.5,'#57736a');peak(24,0,48.5,6.5,7.2,'#6e8378');drum(29,9.2,47.5,1.4,1.2,'#d9c59b');
  },
  park({water,bx,drum,lamps}){
   water(-16,.26,16,7,.08,5.6,'#3390b0');
   drum(-16,.34,16,2.8,.4,'#e3e8ec');
   bx(-17.4,.74,16,.3,1.8,.3,'#f0be42',0,0,-.45);bx(-14.6,.74,16,.3,1.8,.3,'#f0be42',0,0,.45);
   bx(-16,2.3,16,2,.35,.35,'#ffcf59');lamps.push([-16,2.65,16,.4,.2,.4]);
  }
 },
 lamdong:{
  water:true,
  back({bx,roof,peak,crown,lamps}){
   // Ho Xuan Huong lakefront + Quang truong Lam Vien green artichoke glass bud + arched greenhouses + Dalat pines.
   // Artichoke & wild sunflower faceted pavilions on lakeside plaza.
   bx(-19,.2,47,12,.4,6.5,'#d9d2c0');
   peak(-22,.6,47,6.2,7.2,'#2f9b78');peak(-22,3.4,47,4.2,5.2,'#49ba8f');lamps.push([-22,8.4,47,.7,.35,.7]);
   bx(-14,.6,46.8,4.6,4.2,4.2,'#e3b53c',.18,.35,.25);lamps.push([-14,4.9,46.8,.7,.3,.7]);
   // High-tech arched greenhouses and blooming flower terraces.
   for(let i=0;i<3;i++){
    const gx=1+i*9.5;
    bx(gx,.2,46.5,7.4,2.4,4.2,'#deeff0');roof(gx,2.6,46.5,7.6,1.5,4.4,'#c2e3e8');
    bx(gx,.2,41.6,7.2,.35,2.2,i===0?'#7c9be3':i===1?'#f0c44d':'#e08ea6');
   }
   for(let x=-34;x<=34;x+=5.2)peak(x,0,49.8,2.4,7.2+(Math.abs(x)%3)*1.3,'#27523c');
   for(const x of[-31,-7,29])crown(x,2.6,40.5,1.7,'#ec9bb2');
  },
  park({bx,roof,peak}){
   bx(-16,.3,16,6,.25,6,'#678c56');
   bx(-16,.55,16,3.8,1.8,2.4,'#def0f0');roof(-16,2.35,16,4,1,2.6,'#c2e3e8');
   for(const [dx,dz] of[[-3.6,-3.2],[3.6,-3.2],[-3.6,3.2],[3.6,3.2]])peak(-16+dx,.2,16+dz,1.6,4.8,'#27523c');
  }
 },
 saigon:{
  metroRail:true,water:true,
  back({bx,roof,drum,win,lamps}){
   // Landmark stepped spire tower on Saigon riverside skyline.
   bx(-23,.3,48.5,6,11,5,'#3d688a');bx(-23,11.3,48.5,4.2,5.5,3.8,'#4f7fa3');bx(-23,16.8,48.5,2.2,3.4,2.2,'#70a2c7');
   drum(-23,20.2,48.5,.35,3.6,'#e8f6ff');lamps.push([-23,23.6,48.5,.55,.55,.55]);
   for(let y=2;y<15;y+=2.2)win(-23,y,45.95,4.2,.9,.08);
   // Bitexco-inspired glass tower with signature cantilevered helipad.
   bx(-9,.3,48.5,4.8,14.5,4.2,'#2f5b7c');bx(-9,14.8,48.5,3.2,2.8,3,'#487ca3');
   bx(-5.3,10.8,48.5,3.4,.35,1.4,'#a9becb');drum(-3.8,11.15,48.5,2.8,.28,'#cfdce4');lamps.push([-3.8,11.5,48.5,.45,.2,.45]);
   for(let y=2;y<14;y+=2)win(-9,y,46.35,3.4,.85,.08);
   // Ba Son white asymmetric cable-stayed bridge across Saigon River.
   bx(12,1.6,43.5,24,.38,2.8,'#dde5ea');
   bx(12,0,43.5,1.1,13.5,1.6,'#eef4f8',0,0,-.14);lamps.push([12.8,13.5,43.5,.55,.3,.55]);
   for(let i=1;i<=4;i++){
    bx(12+i*2.4,2+i*1.9,43.5,.12,6.8,.12,'#f2f7fa',0,0,.62);
    bx(12-i*2.1,2+i*1.9,43.5,.12,6.8,.12,'#f2f7fa',0,0,-.62);
   }
   // Ben Thanh market clock tower silhouette on east waterfront corner.
   bx(28,.3,48.5,7.4,3.4,4.2,'#ebe0c5');roof(28,3.7,48.5,7.8,1.5,4.6,'#b5523b');
   bx(28,3.7,46.5,2.4,3.6,1.6,'#f1e7d0');roof(28,7.3,46.5,2.7,1,1.9,'#b5523b');drum(28,5.6,45.65,1.1,.15,'#ffffff');
  },
  park({water,bx,roof,drum,lamps}){
   water(-16,.26,16,7.2,.08,5.8,'#3a8ea3');
   drum(-16,.34,16,3.4,.45,'#ebe2cf');bx(-16,.79,16,1.8,1.6,1.8,'#f0e6d2');
   roof(-16,2.39,16,2.6,1,2.6,'#b5523b');lamps.push([-16,3.5,16,.45,.25,.45]);
  }
 },
 quangninh:{
  water:true,
  back({bx,peak,roof,lamps}){
   // Ha Long Bay limestone islets including iconic Hon Trong Mai (Fighting Cocks).
   const isles=[[-30,9.5,11,'#4d665c'],[-18,7.5,9,'#587368'],[18,10,12.5,'#4c675c'],[30,8.5,9.5,'#5c786d']];
   for(const [x,w,h,c] of isles)peak(x,0,46.5,w,h,c);
   // Hon Trong Mai twin leaning rocks rising from the bay.
   bx(-3.8,0,45.5,2.6,6.8,2.6,'#62756a',0,0,-.22);bx(-1.2,0,45.5,2.6,6.2,2.6,'#53675d',0,0,.22);
   // Traditional brown-sail bay cruise junks.
   for(const [x,z] of[[-22,41.5],[6,41.2],[21,42]]){
    bx(x,.15,z,5.6,.65,1.8,'#784f32');roof(x-.5,.8,z,2.4,.9,1.5,'#e6d5b8');
    bx(x+1.3,.8,z,.14,4.4,.14,'#4d3623');bx(x+1.3,1.9,z,.1,2.6,2.1,'#a85d38',0,.4,0);
   }
   // Bai Chay high cable-stayed bridge span at east bay edge.
   bx(10,3.2,48.5,22,.35,2.2,'#d9e3e8');bx(10,0,48.5,1.1,12.5,1.3,'#eef4f8');lamps.push([10,12.8,48.5,.5,.3,.5]);
   for(const dx of[-6,-3,3,6])bx(10+dx,3.4,48.5,.12,6.4,.12,'#e6f0f5',0,0,dx<0?-.55:.55);
  },
  park({water,bx,peak}){
   water(-16,.26,16,7.2,.08,5.8,'#2c7c8e');
   peak(-17.4,.3,16,2.2,2.8,'#557064');peak(-14.6,.3,15.6,2.6,3.4,'#4a6459');bx(-16,.34,17.2,2,.35,.9,'#784f32');
  }
 },
 laichau:{
  water:false,
  back({bx,peak,roof,lamps}){
   // Hoang Lien / O Quy Ho misty high mountain pass + terraced rice fields + wooden stilt houses.
   for(const [x,w,h,c] of[[-28,15,15,'#465e53'],[-12,16,17.5,'#536d5e'],[6,14,14.5,'#445c50'],[24,15,16,'#597364']])peak(x,0,48,w,h,c);
   // Stepped golden-green highland terraces along the valley flank.
   for(let t=0;t<4;t++)bx(-10+t*4,.2+t*.55,41.5+t*1.4,28-t*3,.55,1.5,['#6b8f4d','#84a34f','#a5b554','#c4be5a'][t]);
   // Winding O Quy Ho mountain pass ribbon.
   bx(21,2.4,44.5,14,.28,1.5,'#9ea69c',.18,.32,-.14);lamps.push([21,3.2,44.5,.45,.2,.45]);
   // Highland timber stilt houses.
   for(const x of[-28,-19]){
    bx(x,.2,41.5,4.2,1.2,3,'#6b4f39');bx(x,1.4,41.5,4.4,1.6,3.2,'#9c7754');roof(x,3,41.5,4.8,1.3,3.6,'#614631');
   }
  },
  park({bx,roof}){
   for(let t=0;t<3;t++)bx(-16,.28+t*.28,16,6.4-t*1.2,.28,5.2-t*1,['#6b8f4d','#8ca84f','#b9ba56'][t]);
   bx(-16,1.12,16,2.2,1.1,1.8,'#9c7754');roof(-16,2.22,16,2.8,.95,2.4,'#614631');
  }
 },
 dienbien:{
  water:true,
  back({bx,peak,drum,crown,lamps}){
   // Muong Thanh green valley ring + D1 Victory Hill monument + Muong Thanh steel bridge + white Ban blossoms.
   for(const [x,w,h] of[[-30,13,10],[-18,12,8.5],[16,12,9],[29,14,11]])peak(x,0,48.5,w,h,'#4f6e54');
   // Hill D1 terraced mound and victory monument spire.
   peak(0,0,47.5,16,5.5,'#5a7d56');bx(0,5.2,47.5,5.2,.5,4.2,'#dcd4c2');
   bx(0,5.7,47.5,1.8,4.6,1.4,'#b59352');drum(0,10.3,47.5,.8,1.2,'#e6c36e');lamps.push([0,11.6,47.5,.6,.3,.6]);
   // Muong Thanh iron arch bridge across Nam Rom river.
   bx(-12,1.2,43.5,14,.3,2.4,'#7a848a');
   for(let dx=-5;dx<=5;dx+=2.5)bx(-12+dx,1.5,43.5,.16,1.7,2.4,'#59656c');
   bx(-12,3.1,43.5,12,.2,2.4,'#6d7a82');
   // White-pink Hoa Ban trees along the valley promenade.
   for(let x=-30;x<=30;x+=7.5){bx(x,.2,40,.24,1.6,.24,'#6b503e');crown(x,2.3,40,1.7,'#f3dce6')}
  },
  park({bx,drum,crown}){
   bx(-16,.28,16,6.4,.3,5.4,'#dad1bf');bx(-16,.58,16,1.4,2.4,1.2,'#b59352');drum(-16,2.98,16,.7,.7,'#e6c36e');
   for(const [dx,dz] of[[-2.4,-1.8],[2.4,-1.8],[-2.4,1.8],[2.4,1.8]])crown(-16+dx,1.4,16+dz,1.15,'#f3dce6');
  }
 },
 sonla:{
  water:false,
  back({bx,peak,water,crown,lamps}){
   // Moc Chau heart-shaped tea hills + blooming plum orchards + hydroelectric stepped dam.
   for(let i=0;i<5;i++)bx(-24+i*7,.2+(i%2)*.5,44,6.4,1.2+(i%3)*.6,7.2,i%2?'#4f8c47':'#639e50');
   for(let i=0;i<4;i++){bx(-20+i*6.5,.4,41,.24,1.4,.24,'#6e503d');crown(-20+i*6.5,2.2,41,1.65,'#f7eef2')}
   // Stepped hydropower dam wall with turquoise reservoir & spillway on the east flank.
   bx(18,.2,46,20,7.5,4.2,'#9fa9ad');bx(18,7.7,46,20.4,.4,4.5,'#c7d0d4');
   for(const dx of[-5,0,5])bx(18+dx,.2,43.6,2.8,6.5,.5,'#64b8d1',.28);
   water(18,.15,40.5,20,.1,4.6,'#3a8ba6');
   peak(29,0,49,11,11,'#4d6b57');lamps.push([18,8.3,46,.6,.25,.6]);
  },
  park({bx,crown}){
   bx(-17.4,.3,16,2.8,1,4.6,'#4f8c47');bx(-14.6,.3,16,2.8,1.3,4.6,'#639e50');
   for(const [dx,dz] of[[-2.2,-1.5],[2.2,1.5],[0,0]])crown(-16+dx,1.75,16+dz,1.15,'#f7eef2');
  }
 },
 laocai:{
  water:false,
  back({bx,peak,roof,lamps}){
   // Fansipan cloud-piercing summit + cable car towers & wire + golden Sa Pa terraces + highland market gate.
   peak(-22,0,48,16,17.5,'#4b5f5c');peak(-22,13.5,48,5,4.2,'#dde8ec');
   peak(-6,0,48.5,14,13,'#587066');peak(14,0,48,15,14.5,'#4e665e');
   // Cable car pylon towers and suspended cabin wire across the ridge.
   for(const [tx,ty] of[[-16,9.5],[4,7.5],[22,5.5]]){bx(tx,.2,45,.55,ty,.55,'#c9d4d9');bx(tx,ty,45,2.6,.3,.4,'#d96248')}
   bx(-6,8.5,45,20,.12,.12,'#2c3840',0,0,-.1);bx(13,6.5,45,18,.12,.12,'#2c3840',0,0,-.11);
   bx(-6,7.4,45,1.8,1.3,1.2,'#e05842');lamps.push([-6,7.8,44.3,.5,.3,.2]);
   // Golden terraced rice slopes + highland market pavilion.
   for(let t=0;t<3;t++)bx(4,.2+t*.45,40.5+t*1.1,24-t*3,.45,1.2,['#d9b44a','#c7a03d','#8ca34b'][t]);
   bx(26,.2,41.5,7,2.4,3.4,'#cbb792');roof(26,2.6,41.5,7.8,1.4,4,'#5c4e46');
  },
  park({bx,peak,crown}){
   bx(-16,.28,16,6.2,.25,5.2,'#d9b44a');peak(-16,.53,16,3.2,3.4,'#4f6360');peak(-16,3.1,16,1.1,1,'#e2ecef');
   for(const dx of[-2.5,2.5])crown(-16+dx,1.4,16,1.1,'#f2a7be');
  }
 },
 tuyenquang:{
  water:true,
  back({bx,peak,roof,crown,lamps}){
   // Lo River green valley + Tan Trao heritage banyan tree & thatched communal house + Thanh Tuyen warm festival lanterns.
   for(const [x,w,h] of[[-29,12,10.5],[-15,11,8.5],[14,12,9.5],[28,13,11.5]])peak(x,0,48.5,w,h,'#456952');
   // Giant ancient banyan tree & Tan Trao pavilion on riverbank.
   bx(-16,.3,47,1.4,3.6,1.4,'#5e4431');crown(-16,4.8,47,5.2,'#2e7548');crown(-13.5,4.2,47,3.4,'#3c8a55');
   bx(-6,.3,47.5,5.2,1.8,3.6,'#8c6b48');roof(-6,2.1,47.5,6.4,1.6,4.4,'#c2a46b');
   // Iconic Thanh Tuyen glowing festival lantern floats along the riverside promenade.
   const lanternColors=['#e65c4f','#f2b749','#47b89c','#de7c9c','#63a8e6'];
   for(let i=0;i<5;i++){
    const lx=-20+i*10;
    bx(lx,.2,41.2,2.4,.5,1.6,'#4d3c32');crown(lx,1.9,41.2,2.1,lanternColors[i]);
    lamps.push([lx,2.1,40.1,.7,.5,.3]);
   }
  },
  park({bx,crown,lamps}){
   bx(-16,.28,16,6,.25,5.2,'#d4c7ab');bx(-16,.53,16,.7,2.1,.7,'#5e4431');crown(-16,3.1,16,3.1,'#2e7548');
   for(const [dx,c] of[[-2.2,'#e65c4f'],[2.2,'#f2b749']]){crown(-16+dx,1.5,16,1.15,c);lamps.push([-16+dx,1.7,15.2,.35,.35,.2])}
  }
 },
 caobang:{
  water:true,
  back({bx,peak,water,lamps}){
   // Ban Gioc 3-tier foaming waterfall cascading between dramatic limestone cliffs + bamboo rafts on Quay Son river.
   for(const [x,w,h,c] of[[-28,13,14,'#476256'],[-18,10,11,'#547062'],[20,12,13.5,'#4a665a'],[30,11,12,'#587366']])peak(x,0,47.5,w,h,c);
   // Three-tiered limestone waterfall ledge and foaming white cascades.
   bx(0,.3,48,26,6.8,4.2,'#5f7568');bx(0,.3,45.8,22,4.2,2.8,'#6a8072');bx(0,.3,44,18,2,2,'#748a7c');
   for(const [wx,w,h,z] of[[-8,4.4,6.7,45.7],[-2,5.6,6.7,45.7],[5,4.8,6.7,45.7],[-5,4,4.1,44.2],[2,5.2,4.1,44.2],[8,3.5,2.2,42.8]]){
    bx(wx,.2,z,w,h,.4,'#e4f6fa',.16);
   }
   water(0,.14,41.5,28,.12,4.5,'#39a3a8');
   // Bamboo sightseeing rafts floating near the falls.
   for(const x of[-14,0,12])bx(x,.16,40.4,4.2,.24,1.2,'#b89e64');
   lamps.push([0,7.2,47.5,.8,.25,.6]);
  },
  park({water,bx}){
   water(-16,.26,16,7.2,.08,5.6,'#39a3a8');
   bx(-16,.34,17.2,4.4,2.1,1.6,'#5f7568');bx(-16,.34,16.2,3.4,1.9,.3,'#e4f6fa',.18);bx(-16,.36,14.5,3.2,.22,.9,'#b89e64');
  }
 },
 langson:{
  water:false,
  back({bx,peak,roof,lamps}){
   // International border gate monumental arch + cross-border container logistics yard + Mac Dynasty mountain wall.
   peak(-27,0,48,13,12,'#5c6f64');peak(27,0,48,13,13,'#52665c');
   bx(-27,5.2,46.5,8,1.5,1.2,'#9c9482'); // Mac Dynasty mountain rampart
   // Monumental border gate arch spanning the central corridor.
   bx(-8,.2,45,3.2,6.8,3.6,'#e3dfd3');bx(8,.2,45,3.2,6.8,3.6,'#e3dfd3');
   bx(0,6.2,45,21,2.2,4,'#d6d2c5');roof(0,8.4,45,22,1.6,4.5,'#2f6f78');
   lamps.push([0,8.7,42.8,2,.4,.3]);
   // Cross-border logistics containers neatly arrayed in waiting lanes.
   const colors=['#cb5a46','#2f7c8a','#d9a441','#4d7a58'];
   for(let i=0;i<6;i++)bx(-20+i*8,.2,40.5,4.2,1.6,2.1,colors[i%colors.length]);
  },
  park({bx,roof,crown}){
   bx(-16,.28,16,6.4,.25,5.2,'#d8d2c3');
   bx(-17.4,.53,16,.8,2,1,'#e3dfd3');bx(-14.6,.53,16,.8,2,1,'#e3dfd3');
   bx(-16,2.3,16,4,.65,1.2,'#d6d2c5');roof(-16,2.95,16,4.4,.75,1.5,'#2f6f78');
   for(const dz of[-1.8,1.8])crown(-16,1.3,16+dz,.95,'#f09db2');
  }
 },
 thainguyen:{
  water:true,
  back({bx,peak,win,lamps}){
   // Tan Cuong undulating tea hills + Nui Coc emerald lake + metallurgy/tech campus.
   for(const [x,w,h] of[[-28,12,7.5],[-17,11,6.2],[-7,10,5.5]]){
    peak(x,0,47.5,w,h,'#4b8546');bx(x,.2,43.5,8.5,.6,3,'#5d994f');
   }
   // Lakefront pavilion island on Ho Nui Coc.
   bx(5,.2,44.5,6,.5,4.5,'#6b8c58');bx(5,.7,44.5,3,2.2,2.4,'#e6ddc8');
   // Industrial tech & university complex on the eastern bank.
   bx(22,.2,46.5,16,4.5,5.5,'#cfd8de');for(let x=16;x<=28;x+=2.4)win(x,2.3,43.7,1.4,1.4,.08);
   bx(22,4.7,46.5,16.4,.35,5.9,'#54788c');lamps.push([22,5.3,46.5,1.2,.25,.5]);
  },
  park({bx,roof,peak}){
   for(const dx of[-2.1,2.1])peak(-16+dx,.28,16,2.6,1.8,'#4b8546');
   bx(-16,.3,16,2.4,1.4,2.2,'#e6ddc8');roof(-16,1.7,16,3,1,2.8,'#54788c');
  }
 },
 phutho:{
  water:false,
  back({bx,peak,roof,crown,lamps}){
   // Mid-land rounded Nghia Linh hills + Hung Temple Tam Quan red-tiled gate & stone steps + palm forest.
   for(const [x,w,h] of[[-26,15,9],[0,18,12.5],[26,15,9.5]])peak(x,0,48,w,h,'#51784e');
   // Stone ceremonial stairway ascending to Tam Quan gate.
   for(let s=0;s<5;s++)bx(0,.2+s*.55,40.5+s*1.1,5.5,.55,1.2,'#c9bfa8');
   bx(0,3.2,46,8.4,2.4,2.8,'#c99a6b');roof(0,5.6,46,9.4,1.6,3.6,'#9e3c2c');
   bx(0,6.8,46,4.8,1.5,2.2,'#d9af7e');roof(0,8.3,46,5.8,1.2,2.8,'#b34836');
   lamps.push([0,9.6,46,.6,.25,.6]);
   // Iconic Phu Tho fan-palm grove flanking the midland hills.
   for(const x of[-28,-22,-16,16,22,28]){
    bx(x,.2,41.5,.28,3.6,.28,'#785e46');crown(x,4.2,41.5,2.2,'#3c7d4b');
   }
  },
  park({bx,roof,crown}){
   bx(-16,.28,16,6.4,.3,5.2,'#c9bfa8');bx(-16,.58,16,2.6,1.5,2.2,'#c99a6b');roof(-16,2.08,16,3.4,1.1,3,'#9e3c2c');
   for(const dx of[-2.5,2.5]){bx(-16+dx,.3,16,.2,2,.2,'#785e46');crown(-16+dx,2.6,16,1.25,'#3c7d4b')}
  }
 },
 hungyen:{
  water:true,
  back({bx,roof,crown,win,lamps}){
   // Pho Hien Crescent Lake + Xich Dang Temple of Literature + Longan orchards + clean auxiliary industry halls.
   // Xich Dang Temple of Literature red-tile gate & courtyard on lakeside.
   bx(-19,.25,47,12,2.4,4.2,'#d9c59e');roof(-19,2.65,47,13,1.5,4.8,'#a34332');
   bx(-19,3.8,47,6,1.6,2.8,'#e5d3ae');roof(-19,5.4,47,7,1.2,3.4,'#b84e3b');
   lamps.push([-19,6.7,47,.6,.25,.6]);
   // Lush Longan (nhan long) fruit trees lining the crescent lake bank.
   for(const x of[-6,0,6]){bx(x,.2,47.5,.35,1.8,.35,'#6b4d38');crown(x,2.8,47.5,2.7,'#3d854b');crown(x+.8,2.5,46.6,.7,'#d9a54a')}
   // Modern auxiliary manufacturing hall on the east bank.
   bx(21,.2,46.5,14,4,5.4,'#d8e2e8');roof(21,4.2,46.5,14.4,1.3,5.8,'#4e7a8c');
   for(let x=16;x<=26;x+=2.5)win(x,2.1,43.75,1.4,1.3,.08);
  },
  park({water,bx,roof,crown}){
   water(-16,.26,16,7,.08,5.6,'#3c8c7f');
   bx(-16,.34,16,2.6,1.4,2.2,'#d9c59e');roof(-16,1.74,16,3.3,1,2.9,'#a34332');
   crown(-18.4,1.5,16,1.2,'#3d854b');crown(-13.6,1.5,16,1.2,'#d9a54a');
  }
 },
 thanhhoa:{
  water:true,
  back({bx,peak,drum,lamps}){
   // Ho Dynasty Citadel massive green-stone triple-arch gate on west bank.
   bx(-23,.3,48.5,15,4.2,3.4,'#788c82');bx(-23,4.5,48.5,15.4,.4,3.8,'#91a398');
   for(const dx of[-4.2,0,4.2])bx(-23+dx,.3,46.75,2.2,2.6,.25,'#2a3531');
   // Ham Rong steel truss bridge over the Ma River framed by twin hills.
   peak(-8,0,48.5,10,9,'#547058');peak(10,0,48.5,10,9.5,'#4e6a54');
   bx(1,1.6,43.5,24,.35,2.6,'#6f7b82');
   for(let dx=-9;dx<=9;dx+=4.5){bx(1+dx,1.9,43.5,.2,2.2,2.5,'#57636b');bx(1+dx,4,43.5,4.4,.18,2.5,'#57636b')}
   lamps.push([1,4.3,43.5,.7,.2,.7]);
   // Industrial cylindrical storage tanks and towers on the east flank.
   for(const [x,h] of[[21,4.6],[25,5.8],[29,4.2]]){drum(x,.3,47.5,3.4,h,'#dce4e8');drum(x,.3+h,47.5,3.5,.25,'#527d91')}
  },
  park({bx}){
   bx(-16,.28,16,6.6,.3,5.4,'#c9c4b4');
   bx(-16,.58,16,5.2,2.1,1.6,'#788c82');bx(-16,2.68,16,5.4,.28,1.8,'#91a398');
   for(const dx of[-1.5,0,1.5])bx(-16+dx,.58,15.15,.9,1.4,.2,'#2a3531');
  }
 },
 nghean:{
  water:true,
  back({bx,roof,crown,water,lamps}){
   // Vibrant golden Nghia Dan sunflower terraces + Lam River Ben Thuy bridge + Nam Dan thatched house & pink lotus pond.
   for(let i=0;i<5;i++){
    const sx=-30+i*4.6;
    bx(sx,.25,47.5,3.6,.9,4.2,'#4f8043');
    for(const dz of[-1.1,0,1.1])crown(sx,1.6,47.5+dz,1.1,'#f2c53d');
   }
   // Ben Thuy cable/truss bridge spanning Lam River.
   bx(-1,1.5,43.5,24,.35,2.4,'#a8b4bc');
   for(const x of[-8,6])bx(x,0,43.5,.9,5.6,2.4,'#d2dce2');
   lamps.push([-1,3.2,43.5,.8,.2,.6]);
   // Nam Dan traditional thatched cottage next to a pink lotus pond on east bank.
   bx(22,.3,48,6.6,1.9,3.8,'#c9b28d');roof(22,2.2,48,7.6,1.6,4.6,'#b39460');
   water(22,.16,42.2,11,.1,3.8,'#3a8a78');
   for(const dx of[-3,0,3])crown(22+dx,.6,42.2,.85,'#eb8da6');
  },
  park({water,bx,roof,crown}){
   water(-16,.26,16,7,.08,5.6,'#3a8a78');
   bx(-16,.34,16.5,2.8,1.2,2,'#c9b28d');roof(-16,1.54,16.5,3.4,1,2.6,'#b39460');
   for(const dx of[-2.2,0,2.2])crown(-16+dx,.65,14.5,.8,dx===0?'#eb8da6':'#f2c53d');
  }
 },
 hatinh:{
  water:true,
  back({bx,peak,drum,lamps}){
   // Hong Linh 99-peak misty mountain range backdrop + Vung Ang deep-water port pier, conveyor and silos.
   for(let i=0;i<6;i++)peak(-30+i*12,0,49,13,8.5+(i%3)*2.5,i%2?'#4f6c66':'#5e7b72');
   // Deep-water jetty extending across the bay with ship loader & conveyor belt.
   bx(-8,.3,42.5,32,.45,3.2,'#8d969c');
   bx(-16,.75,42.5,22,.4,1.2,'#4b6c80',0,0,-.12);
   for(const x of[-22,-14,-6])bx(x,.75,42.5,.7,4.2,.7,'#d99548');
   // Bulk port silos and docked bulk carrier vessel.
   for(const x of[16,21,26]){drum(x,.3,46.5,3.6,6.8,'#cfd9de');drum(x,7.1,46.5,3.8,.4,'#476e85')}
   bx(14,.18,41,14,1.2,3.4,'#33485c');bx(19,1.38,41,3.2,2.1,2.6,'#e8eef2');
   lamps.push([16,7.8,46.5,.7,.25,.7]);
  },
  park({bx,peak,drum}){
   peak(-17.8,.28,16.4,2.8,2.6,'#4f6c66');peak(-14.2,.28,16.4,2.6,2.2,'#5e7b72');
   bx(-16,.28,14.8,5,.28,2.2,'#d4dcd8');drum(-16,.56,14.8,1.8,1.5,'#eef2f4');drum(-16,2.06,14.8,2.1,.4,'#476e85');
  }
 },
 quangtri:{
  water:true,
  back({bx,peak,drum,lamps}){
   // Hien Luong historic two-tone bridge (blue & yellow) over Ben Hai River + Flag Tower + Huong Hoa wind turbines.
   bx(-13,1.5,43.5,14,.35,2.5,'#2f7db8');bx(1,1.5,43.5,14,.35,2.5,'#e8be42');
   for(let x=-18;x<=6;x+=4)bx(x,1.8,43.5,.18,1.9,2.4,x<-6?'#2f7db8':'#e8be42');
   bx(-13,3.6,43.5,14,.2,2.4,'#2f7db8');bx(1,3.6,43.5,14,.2,2.4,'#e8be42');
   // Monumental Flag Tower (Ky dai Hien Luong) on north bank.
   bx(-6,.3,48.5,5.6,1.6,4.2,'#ded8ca');bx(-6,1.9,48.5,2.4,4.2,2.2,'#ebe5d8');
   drum(-6,6.1,48.5,.32,6.8,'#d4dce0');bx(-4.3,11.1,48.5,3.2,2,.18,'#d43f35');bx(-4.3,11.8,48.4,.7,.7,.2,'#f5d24c');
   lamps.push([-6,13.1,48.5,.55,.25,.55]);
   // Huong Hoa rolling hills with sleek white wind turbines on the east side.
   peak(22,0,48.5,15,7.5,'#577858');peak(31,0,48.5,11,6,'#4d6e50');
   for(const [tx,ty] of[[17,5],[24,6.5],[30,4.8]]){
    drum(tx,ty,47.5,.42,6.5,'#edf2f5');
    for(const r of[0,2.1,4.2])bx(tx,ty+6.4,47.1,.22,3,.14,'#ffffff',0,0,r);
   }
  },
  park({bx,drum,lamps}){
   bx(-16,.28,16,6.4,.3,5.2,'#ded8ca');bx(-16,.58,16,2.2,1.6,2.2,'#ebe5d8');
   drum(-16,2.18,16,.22,2.6,'#d4dce0');bx(-15.1,3.9,16,1.6,1,.14,'#d43f35');lamps.push([-16,4.8,16,.35,.2,.35]);
  }
 },
 quangngai:{
  water:true,
  back({bx,peak,drum,lamps}){
   // Tra Khuc giant bamboo waterwheels + Ly Son To Vo volcanic stone arch & red-white lighthouse.
   for(const x of[-25,-16]){
    bx(x,.2,43.5,.5,5.2,.5,'#7a5738');
    for(let a=0;a<10;a++){
     const ang=a/10*Math.PI*2;bx(x+Math.cos(ang)*2.7,3.6+Math.sin(ang)*2.7,43.5,.35,.65,.45,'#c7a463',0,0,ang);
    }
   }
   // Ly Son volcanic To Vo coastal stone arch.
   bx(2,.2,45.5,2.4,4.4,2.8,'#4f4b48');bx(10,.2,45.5,2.4,4.4,2.8,'#4f4b48');
   bx(6,4.1,45.5,10.5,1.5,2.8,'#5b5550');peak(6,5.5,45.5,7.5,2.2,'#4f6e52');
   // Iconic striped island lighthouse on the eastern promontory.
   peak(25,0,48,11,4.8,'#5c665d');
   for(let t=0;t<5;t++)drum(25,4.2+t*1.4,48,2.2-t*.18,1.4,t%2===0?'#f0f2f0':'#cf4b3c');
   drum(25,11.2,48,1.6,1.1,'#fff2b8');lamps.push([25,12,48,1,.6,1]);
  },
  park({water,bx}){
   water(-16,.26,16,7,.08,5.6,'#31839c');
   bx(-16,.34,16,.4,2.6,.4,'#7a5738');
   for(let a=0;a<8;a++){const ang=a/8*Math.PI*2;bx(-16+Math.cos(ang)*1.3,1.8+Math.sin(ang)*1.3,16,.25,.45,.3,'#c7a463',0,0,ang)}
  }
 },
 gialai:{
  water:true,
  back({bx,peak,roof,lamps}){
   // Bien Ho T'Nung volcanic crater lake rim + towering Central Highlands Rong communal house + basalt coffee rows.
   for(const [x,w,h] of[[-30,13,9.5],[-18,11,7.5],[19,12,8.5],[30,13,10]])peak(x,0,48.5,w,h,'#4d6b4e');
   // Iconic Nha Rong with sky-high steep axe-blade thatched roof.
   bx(0,.3,47.5,7.6,2.2,4.4,'#6e4930');bx(0,2.5,47.5,8,1.8,4.6,'#8c5e3c');
   roof(0,4.3,47.5,9.2,9.2,5.6,'#a8854f');lamps.push([0,13.6,47.5,.55,.25,.55]);
   // Red-basalt coffee & pepper terrace beds flanking the crater shore.
   for(const x of[-22,-13,13,22]){bx(x,.25,41.2,6.8,.45,2.4,'#8f4d38');bx(x,.7,41.2,6.2,.75,1.6,'#3f7846')}
  },
  park({bx,roof}){
   bx(-16,.28,16,6.4,.28,5.2,'#8f4d38');
   bx(-16,.56,16,2.6,1.2,1.9,'#6e4930');roof(-16,1.76,16,3.4,3.4,2.5,'#a8854f');
  }
 },
 daklak:{
  water:true,
  back({bx,roof,water,lamps}){
   // World Coffee Museum / Ede curved multi-gable dark timber longhouses + Dray Nur foaming falls + coffee drying yard.
   for(let i=0;i<3;i++){
    const hx=-24+i*10.5;
    bx(hx,.3,47.5,8.6,2.4,4.6,'#523c2d');roof(hx,2.7,47.5,9.6,4.2,5.4,'#3e2d22');
    lamps.push([hx,3.5,45.1,.7,.25,.25]);
   }
   // Basalt coffee-bean drying terrace with rich roasted-brown & crimson cherry patches.
   bx(8,.25,41.5,11,.35,4.2,'#9c563a');bx(6,.6,41.5,4,.18,2.6,'#593425');bx(10.5,.6,41.5,3.8,.18,2.6,'#a83b32');
   // Dray Nur cascading basalt waterfall on the eastern end.
   bx(25,.3,47.5,14,5.8,4.4,'#4d4844');
   for(const dx of[-4,0,4])bx(25+dx,.2,45,3.1,5.7,.45,'#e3f6fa',.16);
   water(25,.15,41.8,15,.1,4,'#37969e');
  },
  park({bx,roof}){
   bx(-16,.28,16,6.6,.28,5.2,'#9c563a');
   bx(-16,.56,16,4.2,1.2,2.2,'#523c2d');roof(-16,1.76,16,4.8,1.9,2.8,'#3e2d22');
  }
 },
 khanhhoa:{
  water:true,
  back({bx,peak,drum,crown,lamps}){
   // Po Nagar ancient terracotta Cham towers on coastal hill + curved sandy Nha Trang beach with palms + sea cable car pylons.
   peak(-22,0,48,14,5,'#6b7a52');
   // Main Po Nagar terracotta Cham tower + side shrine.
   for(let t=0;t<4;t++){const s=4.4-t*.75;bx(-22,4.4+t*1.8,48,s,1.8,s,'#b85437')}
   bx(-16,4,48,2.6,3.6,2.6,'#c46243');lamps.push([-22,12,48,.55,.3,.55]);
   // Golden curved beach sand & coastal coconut palms.
   bx(2,.22,48.5,24,.35,4,'#ebd7a7');
   for(const x of[-6,0,6,12]){bx(x,.55,48.2,.24,3.4,.24,'#856547',.18);crown(x,4.1,48.5,1.9,'#438f54')}
   // Sea-crossing cable car Eiffel-style white pylons rising out of the bay.
   for(const x of[-2,12,26]){
    bx(x-.8,0,43,.32,8.5,.32,'#eef4f8',0,0,-.12);bx(x+.8,0,43,.32,8.5,.32,'#eef4f8',0,0,.12);
    bx(x,8.2,43,2.4,.35,.4,'#dce8f0');lamps.push([x,8.8,43,.5,.3,.5]);
   }
   bx(12,8.3,43,28,.12,.12,'#cbd8e0');
  },
  park({water,bx,crown}){
   water(-16,.26,16,7,.08,5.6,'#3194b0');bx(-16,.32,16,4.4,.24,3.6,'#ebd7a7');
   for(let t=0;t<3;t++){const s=2.2-t*.45;bx(-16,.56+t*.9,16,s,.9,s,'#b85437')}
   for(const dx of[-2.5,2.5])crown(-16+dx,1.7,16,1.1,'#438f54');
  }
 },
 dongnai:{
  water:true,
  back({bx,roof,drum,win,lamps,tree}){
   // Modern lotus-inspired airport terminal & air-traffic control tower + long industrial logistics halls + Dong Nai riverbank.
   bx(-16,.3,47.5,20,3.2,6,'#d8e2e8');roof(-16,3.5,47.5,21,1.6,6.4,'#8aa5b5');
   for(let x=-24;x<=-8;x+=3.2)win(x,1.7,44.45,1.8,1.2,.08);
   // Lotus-petal control tower rising beside the aviation & logistics hub.
   drum(2,.3,47.5,2.6,10.5,'#e6edf0');drum(2,10.8,47.5,5.2,1.8,'#4e8099');drum(2,12.6,47.5,6,.45,'#f2f7fa');
   lamps.push([2,13.2,47.5,.8,.3,.8]);
   // Logistics terminal bays and riverside green belt.
   bx(21,.3,46.5,16,3.6,5.2,'#cfd8dc');roof(21,3.9,46.5,16.4,1.3,5.6,'#54798c');
   for(const x of[-31,11,32])tree(x,49.5,1.05);
  },
  park({water,drum,lamps}){
   water(-16,.26,16,7,.08,5.6,'#3d8c99');
   drum(-16,.34,16,3,.4,'#dce5eb');drum(-16,.74,16,1.6,1.8,'#4e8099');drum(-16,2.54,16,2.4,.35,'#f2f7fa');
   lamps.push([-16,3,16,.45,.2,.45]);
  }
 },
 tayninh:{
  water:true,
  back({bx,peak,roof,drum,lamps}){
   // Ba Den solitary mountain towering above the plain & Dau Tieng Lake + cable car + ornate white Holy See twin-tower gate.
   peak(-16,0,47.5,22,17.5,'#4f7054');peak(-16,13.5,47.5,6.5,4,'#698769');
   bx(-28,.3,43,1.2,4.5,1.2,'#c7d4da');bx(-16,12.8,47.5,2.8,1.8,2.4,'#e8e0cc');
   bx(-22,8.4,45.2,14,.14,.14,'#38454d',0,0,.55);lamps.push([-16,15,47.5,.6,.3,.6]);
   // Twin white-and-gold ceremonial towers inspired by Tay Ninh Holy See on the east plain.
   bx(16,.3,47.5,14,3.8,5,'#f3ece0');roof(16,4.1,47.5,14.6,1.6,5.4,'#e6b655');
   for(const dx of[-4.5,4.5]){
    bx(16+dx,3.8,46,2.8,5.8,2.8,'#f7f1e6');roof(16+dx,9.6,46,3.2,1.8,3.2,'#d99c3f');
    lamps.push([16+dx,11.5,46,.5,.25,.5]);
   }
   drum(16,5.8,47.5,3.2,2.4,'#e8d9be');
  },
  park({bx,roof}){
   bx(-16,.28,16,6.4,.3,5.2,'#ece3d0');
   bx(-16,.58,16,3.6,1.2,2.4,'#f7f1e6');roof(-16,1.78,16,4,1,2.8,'#e6b655');
   for(const dx of[-1.4,1.4]){bx(-16+dx,1.78,16,.9,1.4,.9,'#f7f1e6');roof(-16+dx,3.18,16,1.1,.7,1.1,'#d99c3f')}
  }
 },
 dongthap:{
  water:true,
  back({bx,roof,crown,lamps}){
   // Vast pink lotus lagoon of Dong Thap Muoi + wooden canal footbridge + raised Sa Dec flower beds & crane watchtower.
   for(let i=0;i<9;i++){
    const lx=-28+i*7,lz=41.5+(i%2)*2.6;
    bx(lx,.14,lz,2.6,.12,2.4,'#3e8a52');crown(lx,.65,lz,.95,'#f28eb0');
   }
   // Timber canal footbridge spanning the lotus water.
   bx(-4,.7,43.5,20,.26,1.2,'#9c7149');
   for(const x of[-12,-4,4])bx(x,.1,43.5,.34,.7,1.2,'#704f32');
   // Sa Dec elevated flower trellis decks & crane observatory hut.
   for(const [x,c] of[[14,'#f0c44d'],[20,'#eb7a94'],[26,'#c78be0']]){
    bx(x,.2,46.5,4.6,1.2,3.4,'#8f6b47');bx(x,1.4,46.5,4.8,.45,3.6,c);
   }
   bx(-24,.3,48,3.8,4.6,3.8,'#7c5a3c');roof(-24,4.9,48,4.8,1.5,4.8,'#b5945c');lamps.push([-24,6.5,48,.5,.25,.5]);
  },
  park({water,bx,crown}){
   water(-16,.26,16,7.4,.08,5.8,'#3a8a6e');
   bx(-16,.44,16,5.8,.2,1,'#9c7149');
   for(const [dx,dz] of[[-2.2,-1.6],[0,-1.8],[2.2,-1.6],[-2,1.6],[2,1.6]])crown(-16+dx,.6,16+dz,.85,'#f28eb0');
  }
 },
 vinhlong:{
  water:true,
  back({bx,peak,drum,crown,lamps}){
   // Mang Thit iconic brick-red beehive pottery kilns along Co Chien River + My Thuan cable-stayed bridge + fruit boats.
   for(let i=0;i<5;i++){
    const kx=-28+i*6.5;
    drum(kx,.2,47.5,4.2,2.6,'#b85239');peak(kx,2.8,47.5,4.1,4.8,'#a3432c');
    lamps.push([kx,7.8,47.5,.45,.2,.45]);
   }
   // My Thuan twin-pylon cable-stayed bridge across the river on the east side.
   bx(16,1.8,43.5,28,.38,2.6,'#dce5eb');
   for(const px of[8,24]){
    bx(px,0,43.5,1,12.5,1.8,'#eef4f8');lamps.push([px,12.8,43.5,.5,.3,.5]);
    for(const dx of[-5,-2.5,2.5,5])bx(px+dx,2.2,43.5,.11,6.4,.11,'#edf4f8',0,0,dx<0?-.55:.55);
   }
   // Orchard boats loaded with tropical fruit along the quay.
   for(const x of[-18,-6]){bx(x,.16,41.5,4.8,.45,1.4,'#7c5132');crown(x,.9,41.5,1.1,'#e69b42')}
  },
  park({bx,peak,drum}){
   bx(-16,.28,16,6.4,.28,5.2,'#d9c5a2');
   for(const dx of[-1.6,1.6]){drum(-16+dx,.56,16,1.8,1.1,'#b85239');peak(-16+dx,1.66,16,1.7,1.9,'#a3432c')}
  }
 },
 angiang:{
  water:true,
  back({bx,peak,roof,crown,lamps}){
   // Seven Mountains (That Son) hills + tall round-crown sugar palm (thot not) trees + patchwork Ta Pa paddies + colorful floating raft houses.
   for(const [x,w,h] of[[-26,13,9.5],[-12,11,7.8],[2,12,8.5]])peak(x,0,48.5,w,h,'#517353');
   // Iconic tall slender sugar palms silhouetted above rice fields.
   for(const x of[-30,-21,-13,-4,5]){
    bx(x,.2,46.8,.28,5.6,.28,'#755c44');crown(x,6.2,46.8,2,'#367847');
   }
   // Colorful floating fish-farm raft houses along Hau River on the east side.
   const roofs=['#d95c48','#2f8d9c','#e3b344','#5e73b8'];
   for(let i=0;i<4;i++){
    const rx=12+i*5.8,rz=42+(i%2)*2.4;
    bx(rx,.16,rz,4.4,1.5,2.8,'#e8e0cf');roof(rx,1.66,rz,4.8,1,3.2,roofs[i]);
    lamps.push([rx,2.8,rz,.4,.2,.4]);
   }
  },
  park({water,bx,roof,crown}){
   water(-16,.26,16,7,.08,5.6,'#3c8c7f');
   bx(-16,.34,16,2.4,1.2,2,'#e8e0cf');roof(-16,1.54,16,2.8,.85,2.4,'#e3b344');
   for(const dx of[-2.6,2.6]){bx(-16+dx,.3,16,.2,2.8,.2,'#755c44');crown(-16+dx,3.3,16,1.15,'#367847')}
  }
 },
 camau:{
  water:true,
  back({bx,roof,drum,crown,lamps}){
   // Iconic Ca Mau Cape Ship-Prow monument with white sail + national GPS coordinate landmark + mangrove stilt forest + southern watchtower.
   // Mangrove stilt forest on west & east coastal mudflats.
   for(const x of[-30,-25,-20,-15,24,29]){
    bx(x,.1,46.5,.24,2.2,.24,'#5c4736',.25);bx(x+.5,.1,46.2,.22,2,.22,'#5c4736',-.25);
    crown(x,3.1,46.5,2.5,'#265e41');
   }
   // Cape Ca Mau Ship-Prow (Mui Tau) monument pointing seaward with towering white sail.
   bx(0,.3,44.5,14,1.8,4.6,'#d9d2c2');bx(6.8,.5,44.5,4.2,1.6,2.8,'#e6dfd0',0,0,.18);
   bx(-1,2.1,44.5,.45,9.5,.45,'#c7d0d6');bx(1.8,2.8,44.5,5.2,7.2,.35,'#f4f7f9',0,0,-.18);
   lamps.push([-1,11.8,44.5,.6,.3,.6]);
   // National Coordinate Marker GPS 0001 plinth & southern sea watchtower.
   bx(-10,.3,48,3.6,3.2,3.6,'#c4533e');drum(-10,3.5,48,1.8,.8,'#f2c95c');
   bx(16,.3,48,3.2,6.4,3.2,'#d4dce0');roof(16,6.7,48,4.2,1.4,4.2,'#2f7a85');lamps.push([16,8.2,48,.55,.25,.55]);
  },
  park({water,bx,crown}){
   water(-16,.26,16,7.2,.08,5.6,'#2d7a7d');
   bx(-16,.34,16,3.6,.7,1.6,'#d9d2c2');bx(-16.2,1.04,16,.2,2.6,.2,'#c7d0d6');bx(-15.3,1.3,16,1.6,2.1,.16,'#f4f7f9',0,0,-.15);
   for(const dx of[-2.5,2.5])crown(-16+dx,1.2,16,1.15,'#265e41');
  }
 }
};

function build(B,engine,canvas,data,choose){
const V=(x,y,z)=>new B.Vector3(x,y,z),color=h=>B.Color3.FromHexString(h);
const code=data.ce31Region||'hanoi',style=window.CERegions.style(code),terrain=window.CERegions.profile(code)?.terrain??'metro',kit=kits[terrain]||kits.metro;
const identity=window.CERegions.identity?window.CERegions.identity(code):null;
const cityStyle=identity?.cityStyle||'colonial',flora=identity?.flora||'orchard',climate=identity?.sky||sky,sector=data.sector||'tech';
const regionSpec=Object.hasOwn(regional3D,code)?regional3D[code]:null;
const low=quality==='low',high=quality==='high',R=seeded(code),pick=a=>a[Math.floor(R()*a.length)];
const scene=new B.Scene(engine);scene.skipPointerMovePicking=true;
const camera=new B.ArcRotateCamera('orbit',-Math.PI/4,Math.PI/3.2,94,V(0,1,0),scene);camera.lowerRadiusLimit=24;camera.upperRadiusLimit=155;camera.lowerBetaLimit=.25;camera.upperBetaLimit=1.43;camera.wheelPrecision=35;camera.pinchPrecision=65;camera.panningSensibility=95;camera.attachControl(canvas,true);
const ambient=new B.HemisphericLight('ambient',V(0,1,0),scene),sun=new B.DirectionalLight('sun',V(-.55,-1,.4),scene);sun.position=V(40,70,-40);
let shadows=null;
if(!low){shadows=new B.ShadowGenerator(high?2048:1024,sun);shadows.usePercentageCloserFiltering=true;shadows.filteringQuality=high?B.ShadowGenerator.QUALITY_HIGH:B.ShadowGenerator.QUALITY_MEDIUM;shadows.bias=.0008;shadows.normalBias=.015;sun.autoCalcShadowZBounds=true}
const mats=new Map();function mat(h){if(!mats.has(h)){const m=new B.StandardMaterial(h,scene);m.diffuseColor=color(h);m.specularColor=color('#1a1f24');mats.set(h,m)}return mats.get(h)}
// Real meshes, same signature as V3.20: used by the avatar and moving transit.
function box(n,x,y,z,w,h,d,c,key=null,cast=true){const m=B.MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);m.position=V(x,y+h/2,z);m.material=mat(c);m.metadata=key?{key}:null;m.isPickable=!!key;m.receiveShadows=!low;if(cast&&shadows)shadows.addShadowCaster(m);return m}
function cylinder(n,x,y,z,h,d,c,key=null,top=d){const m=B.MeshBuilder.CreateCylinder(n,{height:h,diameterBottom:d,diameterTop:top,tessellation:10},scene);m.position=V(x,y+h/2,z);m.material=mat(c);m.metadata=key?{key}:null;m.isPickable=!!key;if(shadows)shadows.addShadowCaster(m);return m}

// ---------- Static detail as plain lists, drawn later with thin instances ----------
const parts={};let group='main';
const list=k=>((parts[group]??={})[k]??=[]);
const add=(k,x,y,z,w,h,d,c,tilt=0,yaw=0,roll=0)=>list(k).push([x,y,z,w,h,d,c,tilt,yaw,roll]);
const bx=(x,y,z,w,h,d,c,tilt,yaw,roll)=>add('box',x,y,z,w,h,d,c,tilt,yaw,roll);
const roof=(x,y,z,w,h,d,c,yaw)=>add('prism',x,y,z,w,h,d,c,0,yaw||0,0);
const crown=(x,y,z,s,c)=>add('ball',x,y,z,s,s,s,c);
const drum=(x,y,z,w,h,c)=>add('cyl',x,y,z,w,h,w,c);
const peak=(x,y,z,w,h,c)=>add('cone',x,y,z,w,h,w,c);
const lamps=[],pads=[];
const water=(x,y,z,w,h,d,c)=>add('water',x,y,z,w,h,d,c);
const win=(x,y,z,w,h,d)=>add(R()<.42?'lit':'glass',x,y,z,w,h,d,'#ffffff');
function windows(x,z,w,d,h,y0=0,step=1.6){
 const across=low?1.7:1.15;
 for(let y=y0+1.1;y<y0+h-.6;y+=low?step*1.6:step){
  for(let i=-w/2+.7;i<w/2-.4;i+=across){win(x+i,y,z-d/2-.03,.6,.75,.06);win(x+i,y,z+d/2+.03,.6,.75,.06)}
  for(let i=-d/2+.7;i<d/2-.4;i+=across){win(x-w/2-.03,y,z+i,.06,.75,.6);win(x+w/2+.03,y,z+i,.06,.75,.6)}
 }
}
function house(x,z,w,d,h,c){
 if(cityStyle==='highland'){
  const baseH=1.15,bodyH=Math.max(2.3,Math.min(3.4,h*.55));
  for(const dx of[-w*.34,w*.34])for(const dz of[-d*.34,d*.34])bx(x+dx,0,z+dz,.24,baseH,.24,'#5e432e');
  bx(x,baseH,z,w,bodyH,d,pick(['#9c7754','#8a6646','#b5926b','#7b5a3f']));
  windows(x,z,w,d,bodyH,baseH,1.5);
  roof(x,baseH+bodyH,z,w+.45,1.55,d+.45,pick(['#523928','#664832','#495259']));
  return;
 }
 if(cityStyle==='plateau'){
  if(code==='lamdong'){
   const vh=Math.max(3,Math.min(5.2,h*.75));
   bx(x,0,z,w,vh,d,pick(['#f5ecd8','#f0dfd0','#e8dfc8','#efe6dc']));windows(x,z,w,d,vh);
   roof(x,vh,z,w+.35,1.7,d+.35,pick(['#b54c38','#9e4232','#3e6d56']));
  }else{
   const lh=Math.max(2.4,Math.min(3.8,h*.58));
   bx(x,0,z,w,.65,d,'#8c4c36');bx(x,.65,z,w,lh,d,pick(['#6e4d35','#5c3f2c','#7c583c']));
   windows(x,z,w,d,lh,.65,1.5);roof(x,.65+lh,z,w+.4,2.1,d+.4,pick(['#4a3425','#8c6e42']));
  }
  return;
 }
 if(cityStyle==='imperial'){
  const ih=Math.max(2.9,Math.min(4.8,h*.72));
  bx(x,0,z,w,ih,d,pick(['#ebdcb8','#e0cfab','#d8c29d','#f0e4c6']));windows(x,z,w,d,ih);
  roof(x,ih,z,w+.45,1.35,d+.45,pick(['#9e3c2f','#84352a','#b5553a']));
  if(R()<.45)roof(x,ih+1.15,z,w*.68,.8,d*.68,'#cfa042');
  return;
 }
 if(cityStyle==='modern'){
  const mh=Math.max(5.4,h*1.32);
  bx(x,0,z,w,mh,d,pick(['#d9e4ec','#c6d6e2','#e8edf0','#b4cad9','#7597b0']));
  bx(x,mh,z,w+.1,.25,d+.1,'#4d7894');windows(x,z,w,d,mh,0,1.4);
  if(R()<.55)bx(x,mh+.25,z,w*.62,1.1,d*.62,style.facade);
  return;
 }
 if(cityStyle==='coastal'){
  const ch=Math.max(3.6,h*.95);
  bx(x,0,z,w,ch,d,pick(['#f5f7f5','#e8f0f2','#eef2ec','#f2e9d8']));windows(x,z,w,d,ch);
  roof(x,ch,z,w+.25,1.15,d+.25,pick(['#2d7ea3','#3e92b5','#c96747']));
  bx(x,2.3,z-d/2-.28,w*.88,.14,.55,'#75a9bf');
  return;
 }
 if(cityStyle==='industrial'){
  const fh=Math.max(3.4,Math.min(5.6,h*.85));
  bx(x,0,z,w,fh,d,pick(['#dde4e8','#cfd9de','#e4e8ea','#c2cfd6']));
  bx(x,fh,z,w+.12,.22,d+.12,'#628294');windows(x,z,w,d,fh);
  bx(x,fh+.32,z,w*.76,.14,d*.68,'#234d70',.25);
  return;
 }
 if(cityStyle==='canal'){
  const rh=Math.max(3,Math.min(4.8,h*.75));
  bx(x,0,z,w,rh,d,pick(['#efe3c8','#e5d9b8','#d8e5c5','#f2e8d2']));windows(x,z,w,d,rh);
  roof(x,rh,z,w+.35,1.25,d+.35,pick(['#2f8d9c','#d96348','#d9a844','#528c6e']));
  bx(x,2.1,z-d/2-.32,w*.92,.14,.65,'#9c7149');
  return;
 }
 // Default colonial heritage tube house (Hà Nội).
 bx(x,0,z,w,h,d,c);bx(x,h,z,w+.15,.25,d+.15,'#e9e4d8');windows(x,z,w,d,h);
 if(R()<.5)drum(x+w*.2,h+.25,z+d*.25,.7,.9,'#c9d2d6');else roof(x,h+.25,z,w+.2,1.1,d*.55,pick(kit.roofs));
 bx(x,2.6,z-d/2-.35,w*.9,.15,.7,'#6b5f52');
}
function tree(x,z,s=1){
 if(flora==='pine'){
  bx(x,0,z,.22,1.4*s,.22,'#5e4430');
  peak(x,1.1*s,z,1.75*s,2.1*s,'#28573e');
  peak(x,2.15*s,z,1.35*s,1.9*s,'#31694b');
  return;
 }
 if(flora==='palm'){
  bx(x,0,z,.22,2.95*s,.22,'#7b5f46',.08);
  crown(x,3.25*s,z,1.65*s,pick(['#367d4a','#468e55','#2e6e42']));
  return;
 }
 if(flora==='ban'){
  bx(x,0,z,.24,1.35*s,.24,'#6d513e');
  crown(x,1.95*s,z,1.95*s,pick(['#f6e0ea','#fbf0f4','#e9c4d6','#679e61']));
  return;
 }
 if(flora==='flamboyant'){
  bx(x,0,z,.28,1.35*s,.28,'#634a39');
  crown(x,2.0*s,z,2.1*s,pick(['#df4a3a','#eb634c','#e85242','#4c8d55']));
  return;
 }
 if(flora==='mangrove'){
  bx(x-.14,0,z,.16,1.1*s,.16,'#5c4736',.22);bx(x+.14,0,z,.16,1.1*s,.16,'#5c4736',-.22);
  crown(x,1.65*s,z,2.05*s,pick(['#256244','#317552','#3e8a5c']));
  return;
 }
 if(flora==='peach'){
  bx(x,0,z,.26,1.3*s,.26,'#74553d');
  crown(x,1.9*s,z,1.9*s,R()<.34?pick(['#f2a7be','#f7c2d2']):pick(['#3b8753','#4d985a','#2f754c']));
  return;
 }
 bx(x,0,z,.28,1.3*s,.28,'#7a5a3f');
 crown(x,1.9*s,z,1.9*s,pick(['#3f8c54','#529c5b','#317c50','#d4a84c']));
}
function pad(x,z,w,d,key){pads.push([x,z,w,d,key])}

// Plinth, biome-tinted ground, and regional outer border trim.
const plinthWall=cityStyle==='plateau'?'#6e3b2b':cityStyle==='coastal'?'#426175':cityStyle==='modern'||cityStyle==='industrial'?'#2a3947':'#3b3029';
const groundCol=cityStyle==='plateau'&&code!=='lamdong'?'#876444':cityStyle==='coastal'?'#8ca88d':style.grass;
bx(0,-3.2,6,80,3.2,90,plinthWall);bx(0,-.4,6,78,.4,88,'#2e3c34');bx(0,0,0,75,.18,75,groundCol);
// Side waterway ribbons on Mekong/canal provinces, sand trim on coastal provinces, basalt border on highlands.
if(cityStyle==='canal'){
 water(-37.8,.04,0,1.8,.1,75,style.water);water(37.8,.04,0,1.8,.1,75,style.water);
}else if(cityStyle==='coastal'){
 bx(0,.12,36.6,75,.16,1.6,'#e8d5a7');
}else if(cityStyle==='highland'){
 for(const x of[-37.2,37.2])for(let z=-32;z<=32;z+=16)peak(x,0,z,2.6,2.4+((Math.abs(z)+x)%3),'#566b5c');
}
// Back strip: river, coast or terrain behind the city.
const waterfront=regionSpec?Boolean(regionSpec.water):['metro','port','delta'].includes(terrain);
const hasMetroRail=regionSpec?Boolean(regionSpec.metroRail):terrain==='metro';
bx(0,0,36.9,75,.32,.7,cityStyle==='imperial'?'#d9b468':style.accent);
if(waterfront){
 water(0,.02,43.5,77,.1,12,style.water);bx(0,0,49.7,75,.4,.8,'#a9a093');
 if(!regionSpec)for(let x=-34;x<=34;x+=4)tree(x,50.4,.8);
}else bx(0,0,43.5,76,.2,12,style.land);
if(hasMetroRail){
 bx(0,4.2,42,74,.38,2.1,'#537087');
 for(let x=-32;x<=32;x+=8){bx(x,-.45,42,.7,4.65,.8,'#637d90');lamps.push([x,.25,36.7,.45,.14,.36])}
}
const sceneCtx={bx,roof,crown,drum,peak,water,win,lamps,tree,style,kit,terrain,pick,R};
if(regionSpec?.back){
 regionSpec.back(sceneCtx);
}else if(terrain==='hills'){
 for(let i=0;i<7;i++)peak(-30+i*10,0,44,11+(i%3)*2,5+(i%3)*2.5,i%2===0?style.grass:'#536d68');
 for(let i=0;i<4;i++)peak(-25+i*16,0,47,9,8+i%2*3,'#6c7f74');
}else if(terrain==='plateau'){
 for(let i=0;i<7;i++){bx(-30+i*10,0,42,8,.3,5,i%2?style.grass:'#52683c');if(i%2===0){bx(-30+i*10,.3,46,7,2.2,3.4,'#dfeee9');roof(-30+i*10,2.5,46,7.2,1.2,3.6,'#cfe3e0')}}
 for(let i=0;i<9;i++)peak(-34+i*8.5,0,48.5,2.2,6+(i%3),'#2f5e45');
}else if(terrain==='works'){
 for(let i=0;i<7;i++){bx(-30+i*10,0,43,8,.45,5,'#425968');bx(-31+i*10,.45,42,4,1.6,2,i%2?style.facade:style.accent);bx(-28+i*10,.45,44.5,2.5,1.2,2,pick(['#c9553f','#2f7f8a','#d9a441']))}
}else if(!hasMetroRail){
 for(let i=0;i<5;i++){
  const x=-29+i*13;bx(x,0,40,terrain==='port'?7:4,.4,6,'#a89068');
  bx(x+3,.02,45,terrain==='port'?6:4,.55,1.9,i%2?style.facade:'#f0cc93');roof(x+3,.57,45,1.6,.6,1.2,'#e9e4d8');
 }
 if(terrain==='port')for(let i=0;i<3;i++){bx(24+i*4,0,44,.6,7,.6,'#d9a441');bx(24+i*4,7,42.5,.5,.5,5,'#d9a441')}
}
// Roads, lane marks and street lamps.
const roadCol=cityStyle==='imperial'?'#3f3d44':cityStyle==='coastal'?'#344654':'#2d3a45';
for(const k of[-24,-8,8,24]){
 bx(k,.18,0,3.5,.06,75,roadCol);bx(0,.19,k,75,.06,3.5,roadCol);
 for(let i=-35;i<36;i+=3){bx(k,.25,i,.12,.02,1.3,'#efe2b2');bx(i,.25,k,1.3,.02,.12,'#efe2b2')}
}
for(let i=-32;i<=32;i+=8){bx(i,0,9.8,.14,3,.14,'#3d4a50');lamps.push([i,3,9.8,.6,.2,.45]);bx(9.8,0,i,.14,3,.14,'#3d4a50');lamps.push([9.8,3,i,.45,.2,.6])}
const route=window.CERegions.sceneStops(code);
for(const p of route){
 drum(p.x,.26,p.z,1.65,.3,'#c98b4e');
 box('Điểm '+p.name,p.x,.56,p.z,.35,2.3,.35,'#f9d581','quest-'+p.key);
 box('Biển '+p.name,p.x,2.6,p.z,1.85,1.25,.5,'#23857c','quest-'+p.key);
 const hit=B.MeshBuilder.CreateBox('hit-'+p.key,{width:3.2,height:4.4,depth:3.2},scene);
 hit.position=V(p.x,2.2,p.z);hit.visibility=0;hit.isPickable=true;hit.metadata={key:'quest-'+p.key};
}
// Nine lots.
const lotSurface=cityStyle==='coastal'?'#d8d2be':cityStyle==='imperial'?'#cbbca0':cityStyle==='plateau'?'#b8a98a':'#b9c4a7';
for(const l of lots){bx(l.x,.2,l.z,11,.12,11,l.key==='citylife'?'#d6ccb4':lotSurface);pad(l.x,l.z,11,11,l.key)}
// City hall ([-16,-16]): 8 architectural styles reflecting provincial identity.
if(cityStyle==='imperial'){
 bx(-16,.3,-16,9.2,1.1,6.8,'#b5a892');bx(-16,1.4,-16,7.6,3.4,5.4,'#9e3b33');windows(-16,-16,7.6,5.4,3.4,1.4);
 roof(-16,4.8,-16,9,1.8,6.6,'#dca53a');bx(-16,6.3,-16,4.8,2.1,3.4,'#a84236');roof(-16,8.4,-16,6,1.5,4.4,'#e8b84b');
 lamps.push([-16,10,-16,.5,.2,.5]);
}else if(cityStyle==='modern'){
 bx(-16,0,-16,8.4,3.2,6.2,'#d6e2ea');windows(-16,-16,8.4,6.2,3.2);
 bx(-16,3.2,-16,5.4,7.6,4.6,style.facade);windows(-16,-16,5.4,4.6,7.6,3.2,1.3);
 bx(-16,10.8,-16,5.8,.45,5,'#e9f3f8');lamps.push([-16,11.35,-16,4,.2,.4]);
}else if(cityStyle==='coastal'){
 bx(-16,0,-16,8.4,4.8,5.8,'#f3f6f4');windows(-16,-16,8.4,5.8,4.8);
 roof(-16,4.8,-16,8.8,1.8,6.2,'#2c80a6');drum(-16,6.4,-16,2.2,2.6,'#eef4f6');peak(-16,9,-16,2.6,1.5,'#2c80a6');
}else if(cityStyle==='highland'){
 bx(-16,0,-16,8.8,1.4,6.4,'#877c6c');bx(-16,1.4,-16,7.6,3.6,5.2,'#a37d58');windows(-16,-16,7.6,5.2,3.6,1.4);
 roof(-16,5,-16,9,2.8,6.6,'#523928');bx(-16,7.2,-16,2.4,1.6,2.4,'#c9b592');roof(-16,8.8,-16,3,1.2,3,'#6b4a33');
}else if(cityStyle==='plateau'){
 bx(-16,0,-16,8.6,1,6.4,'#8c4c36');bx(-16,1,-16,7.6,3.8,5.4,code==='lamdong'?'#f2e7d2':'#6b4a32');
 windows(-16,-16,7.6,5.4,3.8,1);roof(-16,4.8,-16,8.6,code==='lamdong'?2.4:4.6,6.2,code==='lamdong'?'#b54c38':'#a8854f');
}else if(cityStyle==='industrial'){
 bx(-16,0,-16,8.8,4.4,6.2,'#dce4e9');windows(-16,-16,8.8,6.2,4.4);bx(-16,4.4,-16,9.2,.4,6.6,'#4d7894');
 for(let dx=-2.6;dx<=2.6;dx+=2.6)bx(-16+dx,4.95,-16,2,.16,4.8,'#234d70',.25);
 bx(-16,4.8,-17.5,3.2,3.4,2.4,'#5c859e');
}else if(cityStyle==='canal'){
 bx(-16,0,-16,8.6,4.2,6,'#f0e2c6');windows(-16,-16,8.6,6,4.2);
 for(let i=-3;i<=3;i+=1.5)bx(-16+i,0,-19.2,.32,3.6,.32,'#855a3b');bx(-16,3.6,-19.3,7.6,.35,1.2,'#9e6e48');
 roof(-16,4.2,-16,9.2,2.1,6.6,'#b8563c');bx(-16,6.1,-16,2.6,1.8,2.6,'#f0e2c6');roof(-16,7.9,-16,3.2,1.2,3.2,'#2f8d9c');
}else{
 bx(-16,0,-16,8,5.2,5.5,kit.civic);bx(-16,5.2,-16,8.3,.35,5.8,'#f3ead7');windows(-16,-16,8,5.5,5.2);
 for(let i=-3;i<=3;i+=1.5)bx(-16+i,0,-18.9,.4,4.2,.4,'#f3ead7');bx(-16,4.2,-19,7,.5,1.2,'#f3ead7');
 bx(-16,5.5,-16,2,4.5,2,kit.civic);roof(-16,10,-16,2.4,1.6,2.4,'#a84a36');bx(-16,7.8,-17.05,1,1,.1,'#f6f2e6');
}
// Academy: podium and glass tower in the region's facade colour.
bx(0,0,-16,7,3,6,'#cfd9de');windows(0,-16,7,6,3);bx(1.2,3,-16.5,3.6,13,3.6,style.facade);windows(1.2,-16.5,3.6,3.6,13,3,1.3);bx(1.2,16,-16.5,3.9,.35,3.9,'#e3e9ec');
// Workshop ([16,-16]): customized by the province's primary economic sector (food / wood / tech).
if(sector==='food'){
 bx(15.2,0,-16,7,3.2,6.6,'#ece0c6');windows(15.2,-16,7,6.6,3.2);roof(15.2,3.2,-16,7.4,1.8,7,'#b5543c');
 drum(19.9,0,-14.4,2.2,5.8,'#d9c496');peak(19.9,5.8,-14.4,2.4,1.2,'#b5543c');
 drum(19.9,0,-17.4,2,5.2,'#e3d1a8');peak(19.9,5.2,-17.4,2.2,1.1,'#b5543c');
}else if(sector==='wood'){
 bx(16,0,-16,8.8,3.2,6.8,'#b88d64');windows(16,-16,8.8,6.8,3.2);roof(16,3.2,-16,9.4,2.3,7.4,'#6e472f');
 for(let i=0;i<3;i++)bx(13.2+i*1.4,.2,-11.7,1,.9,1.2,'#8f623d');
 drum(20.4,0,-13.5,1.1,7.6,'#9e4b3a');
}else{
 bx(16,0,-16,9,3.6,7,'#dbe5ec');windows(16,-16,9,7,3.6);bx(16,3.6,-16,9.4,.35,7.4,'#537c94');
 for(let i=-2.8;i<=2.8;i+=2.8)bx(16+i,4.15,-16,2.1,.16,5.2,'#234d70',.25);
 drum(20.4,0,-13.8,1.3,6.6,'#b8c7d1');drum(20.4,0,-17.2,1.1,5.2,'#9eb2bf');
}
// Home lot: row of tube houses (replaced by townhouses.glb when loaded).
group='home';
const tall=data.home==='house'?1.8:0;
for(let i=0;i<5;i++)house(-20.4+i*2.2,-1,2.1,6.5,4.6+tall+((i*7)%4)+R()*1.4,kit.walls[i%kit.walls.length]);
// Plaza fountain (replaced by riverside-plaza.glb when loaded).
group='plaza';
drum(0,.32,0,5.3,.6,'#d2e5dc');water(0,.9,0,4.6,.1,4.6,'#67c6de');drum(0,1,0,.28,2,'#e5f6fa');
group='main';
for(const [a,b] of[[-3.9,-3.9],[3.9,-3.9],[-3.9,3.9],[3.9,3.9]])tree(a,b);
for(const [a,b,c] of[[-2.3,4.3,'#d9553f'],[2.3,4.3,'#2f8f86']]){bx(a,0,b,1.1,1,1,'#efe7d6');drum(a,1.2,b,2,.25,c)}
// Market hall with gable roof, awnings and a mid-rise.
bx(16,0,1,8.5,3.2,6,cityStyle==='coastal'?'#f0f4f5':'#e7d1a5');windows(16,1,8.5,6,3.2);roof(16,3.2,1,9,2.4,6.6,pick(kit.roofs));
for(let i=-3;i<=3;i+=2)bx(16+i,1.1,-2.6,1.6,.12,1.2,pick(['#2f8f86','#d9553f','#e1a338','#5b6fb5']));
bx(19.5,0,-3.2,3,8,3,style.facade);windows(19.5,-3.2,3,3,8);
// Park: region centerpiece when defined, or a shaded walkway elsewhere.
if(regionSpec?.park)regionSpec.park(sceneCtx);
else bx(-16,.3,16,8,.08,1.2,'#dbc8a0');
for(let a=0;a<10;a++){const t=a/10*Math.PI*2;tree(-16+Math.cos(t)*4.6,16+Math.sin(t)*4,.9)}
if(+data.park)bx(-16,.3,19.5,8,.08,1.2,'#dbc8a0');
// Library and clinic grow with their building level.
const libH=+data.library?6.5:3.2;bx(0,0,16,8,libH,5,'#d9cde5');windows(0,16,8,5,libH);roof(0,libH,16,8.4,2,5.4,cityStyle==='imperial'?'#b5553a':'#8f6f9e');
const clinicH=+data.clinic?6:3;bx(16,0,16,7,clinicH,5,'#f1f2ea');windows(16,16,7,5,clinicH);bx(16,clinicH,16,7.2,.3,5.2,'#cfd8d4');
bx(16,clinicH-1.6,13.4,.4,1.2,.12,'#2fa07c');bx(16,clinicH-1.2,13.4,1.2,.4,.12,'#2fa07c');
// Outer neighbourhoods: 24 lots styled by the province's architectural DNA.
const outer=[];for(const z of[-32,32])for(const x of[-32,-16,0,16,32])outer.push([x,z]);for(const x of[-32,32])for(const z of[-16,0,16])outer.push([x,z]);
const outerSurface=cityStyle==='plateau'?'#9a6a4d':cityStyle==='coastal'?'#dfd7be':cityStyle==='imperial'?'#cbbca0':'#c9c6b4';
for(const [i,[x,z]] of outer.entries()){
 const key=i%3===1?'home':'trade';bx(x,.16,z,10,.14,10,outerSurface);pad(x,z,10,10,key);
 const count=cityStyle==='highland'||cityStyle==='imperial'?3:4;
 const step=count===3?3.0:2.25,start=count===3?-3.0:-3.3,bw=count===3?2.5:2.1;
 for(let k=0;k<count;k++)house(x+start+k*step,z+1.2,bw,5.4,3.4+R()*6,pick(kit.walls));
 tree(x+4,z-3.8,.85);
 if(cityStyle==='highland'||cityStyle==='plateau'||cityStyle==='canal')tree(x-4,z-3.6,.72);
}

// ---------- Draw the lists ----------
function shape(kind){
 let m;
 if(kind==='prism'){m=B.MeshBuilder.CreateCylinder('prism',{height:1,diameter:1,tessellation:3},scene);m.rotation.z=Math.PI/2;m.rotation.y=Math.PI/2;m.bakeCurrentTransformIntoVertices();m.bakeTransformIntoVertices(B.Matrix.Scaling(1/.866,1/.75,1));m.bakeTransformIntoVertices(B.Matrix.Translation(0,1/3,0))}
 else if(kind==='ball')m=B.MeshBuilder.CreateIcoSphere('crown',{radius:.5,subdivisions:1,flat:true},scene);
 else if(kind==='cyl'){m=B.MeshBuilder.CreateCylinder('drum',{height:1,diameter:1,tessellation:12},scene);m.bakeTransformIntoVertices(B.Matrix.Translation(0,.5,0))}
 else if(kind==='cone'){m=B.MeshBuilder.CreateCylinder('peak',{height:1,diameterBottom:1,diameterTop:.18,tessellation:7},scene);m.bakeTransformIntoVertices(B.Matrix.Translation(0,.5,0))}
 else{m=B.MeshBuilder.CreateBox('block',{size:1},scene);m.bakeTransformIntoVertices(B.Matrix.Translation(0,.5,0))}
 return m;
}
const tmp=new B.Matrix();
const compose=(it,out,i)=>{B.Matrix.ComposeToRef(V(it[3],it[4],it[5]),B.Quaternion.FromEulerAngles(it[7]||0,it[8]||0,it[9]||0),V(it[0],it[1],it[2]),tmp);tmp.copyToArray(out,i*16)};
const flat=new B.StandardMaterial('flat',scene);flat.diffuseColor=color('#ffffff');flat.specularColor=color('#111111');
const glassMat=new B.StandardMaterial('glass',scene);glassMat.specularColor=color('#5a6a78');glassMat.specularPower=64;
const litMat=new B.StandardMaterial('lit windows',scene);litMat.specularColor=color('#000000');
const lampMat=new B.StandardMaterial('lamps',scene);lampMat.diffuseColor=color('#fff3d6');
const waterMat=new B.StandardMaterial('water',scene);waterMat.specularPower=180;waterMat.alpha=.92;
function instanced(name,kind,items,material,colored,cast=true){
 if(!items.length)return null;
 const m=shape(kind);m.name=name;m.material=material;m.isPickable=false;
 const buf=new Float32Array(items.length*16);items.forEach((it,i)=>compose(it,buf,i));m.thinInstanceSetBuffer('matrix',buf,16,true);
 if(colored){const cols=new Float32Array(items.length*4);items.forEach((it,i)=>{const c=color(it[6]);cols[i*4]=c.r;cols[i*4+1]=c.g;cols[i*4+2]=c.b;cols[i*4+3]=1});m.thinInstanceSetBuffer('color',cols,4,true)}
 m.thinInstanceRefreshBoundingInfo(false);
 m.receiveShadows=!low;if(shadows&&cast)shadows.addShadowCaster(m);
 return m;
}
const groupMeshes={},litMeshes=[];
for(const [g,p] of Object.entries(parts)){
 groupMeshes[g]=[];
 for(const kind of['box','prism','ball','cyl','cone']){const m=instanced(g+' '+kind,kind,p[kind]||[],flat,true);if(m)groupMeshes[g].push(m)}
 const glass=instanced(g+' glass','box',p.glass||[],glassMat,false,false),lit=instanced(g+' lit','box',p.lit||[],litMat,false,false),wet=instanced(g+' water','box',p.water||[],waterMat,true,false);
 if(glass)groupMeshes[g].push(glass);if(lit){groupMeshes[g].push(lit);litMeshes.push(lit)}if(wet)groupMeshes[g].push(wet);
}
const lampMesh=instanced('lamps','box',lamps.map(l=>[...l,'#ffffff',0]),lampMat,false,false);
for(const [x,z,w,d,key] of pads){const p=B.MeshBuilder.CreateBox('lot '+key,{width:w,height:.05,depth:d},scene);p.position=V(x,.36,z);p.visibility=0;p.isPickable=true;p.metadata={key}}
// Table under the plinth and sky dome with a vertical gradient.
const table=B.MeshBuilder.CreateGround('table',{width:3000,height:3000},scene);table.position.y=-3.2;table.material=new B.StandardMaterial('table',scene);table.material.specularColor=color('#000000');table.receiveShadows=!low;table.isPickable=false;
const dome=B.MeshBuilder.CreateSphere('sky',{diameter:900,segments:24,sideOrientation:B.Mesh.BACKSIDE},scene);
const domeY=dome.getVerticesData(B.VertexBuffer.PositionKind).filter((_,i)=>i%3===1);
const domeMat=new B.StandardMaterial('sky',scene);domeMat.disableLighting=true;domeMat.diffuseColor=B.Color3.White();domeMat.emissiveColor=B.Color3.Black();domeMat.fogEnabled=false;dome.material=domeMat;dome.isPickable=false;dome.infiniteDistance=true;
function paintSky(c){const top=color(c[0]),mid=color(c[1]),hor=color(c[2]),out=[];for(const y of domeY){const t=Math.max(0,y/450),k=t<.35?B.Color3.Lerp(hor,mid,t/.35):B.Color3.Lerp(mid,top,(t-.35)/.65);out.push(k.r,k.g,k.b,1)}dome.setVerticesData(B.VertexBuffer.ColorKind,out);dome.useVertexColors=true}
scene.fogMode=B.Scene.FOGMODE_EXP2;

// ---------- Moving things ----------
let transit=null,transitWindows=null;
if(hasMetroRail){
 transit=new B.TransformNode('metro',scene);
 box('metro body',0,0,0,4.5,1,1.22,'#d6e9ef',null,false).parent=transit;
 transitWindows=box('metro windows',0,.53,0,4.23,.33,1.24,'#2b536e',null,false);transitWindows.parent=transit;
 transitWindows.material=transitWindows.material.clone('metro windows');
 transit.position=V(-32,4.57,42);
}
const counts={bike:low?24:48,car:low?6:12,walker:low?8:16};
function mover(name,n,kind,palette){const m=shape(kind);m.name=name;m.material=flat;m.isPickable=false;const buf=new Float32Array(n*16),cols=new Float32Array(n*4);for(let i=0;i<n;i++){const c=color(palette[i%palette.length]);cols.set([c.r,c.g,c.b,1],i*4)}m.thinInstanceSetBuffer('matrix',buf,16,false);m.thinInstanceSetBuffer('color',cols,4,true);m.alwaysSelectAsActiveMesh=true;if(shadows)shadows.addShadowCaster(m);return {m,buf,n}}
const bikes=mover('motorbikes',counts.bike,'box',['#d9553f','#2f8f86','#e1a338','#f3f0e8','#5b6fb5','#2b2f36']);
const cars=mover('cars',counts.car,'box',['#e8edf0','#c94b44','#2c3e50','#f0c35a']);
const walkers=mover('pedestrians',counts.walker,'cyl',['#e4ad65','#5695bc','#df8294']);
const heads=mover('heads',counts.walker,'ball',['#d9b199']);
const lanes=[-8,8,-24,24];

// ---------- Light and post-processing ----------
let pipeline=null,ssao=null,glow=null,isNight=false;
if(high&&B.SSAO2RenderingPipeline.IsSupported){ssao=new B.SSAO2RenderingPipeline('ssao',scene,{ssaoRatio:.5,blurRatio:.5},[camera]);ssao.radius=2.2;ssao.totalStrength=1.1;ssao.samples=16;ssao.maxZ=260;ssao.base=.1}
pipeline=new B.DefaultRenderingPipeline('city',true,scene,[camera]);
pipeline.samples=high?4:1;pipeline.fxaaEnabled=!high;pipeline.imageProcessingEnabled=true;
const ip=pipeline.imageProcessing;ip.toneMappingEnabled=true;ip.toneMappingType=B.ImageProcessingConfiguration.TONEMAPPING_ACES;ip.contrast=1.18;ip.vignetteEnabled=!low;ip.vignetteWeight=1.6;ip.vignetteColor=new B.Color4(0,0,0,0);
pipeline.bloomThreshold=.9;pipeline.bloomWeight=.3;pipeline.bloomKernel=48;pipeline.bloomScale=.5;
pipeline.sharpenEnabled=high;if(high)pipeline.sharpen.edgeAmount=.25;
pipeline.depthOfFieldEnabled=high;if(high){pipeline.depthOfFieldBlurLevel=B.DepthOfFieldEffectBlurLevel.Low;pipeline.depthOfField.fStop=2.2;pipeline.depthOfField.focalLength=120}
const modelLights=[];
function light(night){
 isNight=night;const c=night?climate.night:climate.day;paintSky(c);
 scene.clearColor=B.Color4.FromHexString(c[2]+'ff');scene.fogColor=color(c[2]);scene.fogDensity=night?(climate.fogNight||.0042):(climate.fogDay||.0024);
 ambient.diffuse=color(night?'#7d93c9':'#fff7ea');ambient.groundColor=color(night?'#1b2236':'#6f6a55');ambient.intensity=night?.9:.75;
 sun.diffuse=color(night?'#9fb4ff':(climate.sun||'#ffd9a0'));sun.intensity=night?.55:2.1;
 glassMat.diffuseColor=color(night?'#1d2b3a':'#6f9fb8');
 litMat.diffuseColor=color(night?'#2a1e10':'#6f9fb8');litMat.emissiveColor=color(night?'#e0954a':'#000000');litMat.disableLighting=night;
 lampMat.emissiveColor=color(night?'#ffd79a':'#000000');
 waterMat.specularColor=color(night?'#6f86b8':'#ffffff');
 table.material.diffuseColor=color(night?'#2a3550':(cityStyle==='coastal'?'#8db7c8':cityStyle==='plateau'?'#b59882':'#cbbd9e'));
 if(transitWindows){transitWindows.material.emissiveColor=color(night?'#bfe9ff':'#000000')}
 for(const m of modelLights)m.emissiveIntensity=night?3:1;
 ip.exposure=night?1.1:1.05;pipeline.bloomEnabled=night&&!low;
 if(night&&!low&&!glow){glow=new B.GlowLayer('night glow',scene,{mainTextureRatio:.5,blurKernelSize:16});glow.intensity=.35;for(const m of[...litMeshes,lampMesh,transitWindows])if(m&&!m.isDisposed())glow.addIncludedOnlyMesh(m)}
 if(!night&&glow){glow.dispose();glow=null}
}

let pointer=null;const touches=new Set();
scene.onPointerObservable.add(info=>{
 const ev=info.event,id=ev?.pointerId??0;
 if(info.type===B.PointerEventTypes.POINTERDOWN){
  touches.add(id);
  pointer=touches.size===1?{id,x:scene.pointerX,y:scene.pointerY,type:ev?.pointerType||'mouse'}:null;
 }else if(info.type===B.PointerEventTypes.POINTERUP){
  touches.delete(id);
  if(pointer&&pointer.id===id&&touches.size===0){
   const limit=pointer.type==='touch'?16:8;
   const distance=Math.hypot(scene.pointerX-pointer.x,scene.pointerY-pointer.y);
   pointer=null;
   if(distance<limit){const pick=scene.pick(scene.pointerX,scene.pointerY,m=>!!m.metadata?.key);if(pick?.hit)choose(pick.pickedMesh.metadata.key)}
  }else if(touches.size===0)pointer=null;
 }
});
let elapsed=0;
function frame(dt,motion){
 if(motion)elapsed+=Math.min(dt,.05);const t=elapsed,q=B.Quaternion;
 if(transit)transit.position.x=(t*6+5)%68-34;
 for(let i=0;i<bikes.n;i++){const lane=lanes[i%4],dir=i%2?1:-1,along=((t*(5+(i%5))+i*13.7)%74)-37,off=(i%3-1)*.45+dir*.7,h=i%8<4;B.Matrix.ComposeToRef(V(.32,.45,.9),q.FromEulerAngles(0,h?Math.PI/2:0,0),V(h?along*dir:lane+off,.25,h?lane+off:along*dir),tmp);tmp.copyToArray(bikes.buf,i*16)}
 for(let i=0;i<cars.n;i++){const lane=lanes[(i+1)%4],dir=i%2?1:-1,along=((t*4+i*19)%74)-37,h=i%2===0;B.Matrix.ComposeToRef(V(.9,.6,1.8),q.FromEulerAngles(0,h?Math.PI/2:0,0),V(h?along*dir:lane+dir*.9,.25,h?lane+dir*.9:along*dir),tmp);tmp.copyToArray(cars.buf,i*16)}
 for(let i=0;i<walkers.n;i++){const a=(t*.13+i*.17)*2*Math.PI,x=Math.cos(a)*5.7,z=Math.sin(a)*5.7;B.Matrix.ComposeToRef(V(.35,.8,.35),q.FromEulerAngles(0,-a,0),V(x,.3,z),tmp);tmp.copyToArray(walkers.buf,i*16);B.Matrix.ComposeToRef(V(.34,.34,.34),q.Identity(),V(x,1.28,z),tmp);tmp.copyToArray(heads.buf,i*16)}
 for(const m of[bikes,cars,walkers,heads])m.m.thinInstanceBufferUpdated('matrix');
 if(pipeline.depthOfFieldEnabled)pipeline.depthOfField.focusDistance=camera.radius*1000;
}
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
  ...(hasMetroRail?[['riverfront/metro-station.glb',code==='saigon'?-15:-8,.02,42,null,[]]]:[]),
  ['riverfront/townhouses.glb',-16,.2,0,'home',groupMeshes.home||[]],
  ['riverfront/riverside-plaza.glb',0,.28,0,'citylife',groupMeshes.plaza||[]],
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
   const m=mesh.material;
   // No environment map in this scene: keep metals readable under direct light only.
   if(m&&'metallic' in m&&!scene.environmentTexture&&m.metallic>.2)m.metallic=.2;
   if(m&&/light|gold/.test(m.name||'')&&!modelLights.includes(m)){modelLights.push(m);m.emissiveIntensity=isNight?3:1}
   if(visible&&!low){mesh.receiveShadows=true;shadows?.addShadowCaster(mesh)}
   if(visible&&glow&&/light/.test(m?.name||''))glow.addIncludedOnlyMesh(mesh);
  }
  if(result.meshes.some(mesh=>mesh.getTotalVertices()>0)){
   for(const mesh of fallback){shadows?.removeShadowCaster(mesh);if(glow)glow.removeIncludedOnlyMesh(mesh);mesh.dispose()}
  }
 }));
}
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
 camera.radius=radius*.78;
 camera.inertialRadiusOffset=camera.inertialAlphaOffset=camera.inertialBetaOffset=0;
}
// HTML labels follow the nine lots; the docks below the canvas stay the keyboard route.
function labels(host){
 if(!host)return ()=>{};
 const markers=lots.concat(route.map(p=>({...p,mission:true})));
 host.replaceChildren(...markers.map(l=>{const b=document.createElement('button');b.type='button';b.className='ce31-label';b.tabIndex=-1;if(l.mission){b.dataset.cityPreview=code;b.dataset.missionStop=l.key;b.textContent=l.number+' · '+l.name}else{b.dataset.worldTab=l.key;b.textContent=l.name}return b}));
 const lift=[12.5,17.5,9.5,11,5,9.5,5,+data.library?9.5:6,+data.clinic?8.5:5.5];
 const nodes=[...host.children],at=markers.map((l,i)=>V(l.x,lift[i]??4.4,l.z));
 return ()=>{
  const w=engine.getRenderWidth(),h=engine.getRenderHeight(),vp=camera.viewport.toGlobal(w,h),tm=scene.getTransformMatrix(),scaleX=canvas.clientWidth/Math.max(1,w),scaleY=canvas.clientHeight/Math.max(1,h);
  for(let i=0;i<nodes.length;i++){const p=B.Vector3.Project(at[i],B.Matrix.IdentityReadOnly,tm,vp),show=p.z>0&&p.z<1&&p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h;nodes[i].hidden=!show;if(show){nodes[i].style.left=(p.x*scaleX)+'px';nodes[i].style.top=(p.y*scaleY)+'px'}}
 };
}
return {scene,light,frame,reset,assets,avatar,labels}
}
async function mount(root){const host=root.querySelector('.ce31-stage');if(!host||!use3D(host.dataset.ce31Region))return;const token=++generation;const canvas=host.querySelector('canvas'),caption=host.querySelector('.ce31-caption'),fallback=host.querySelector('.ce31-fallback'),labelHost=host.querySelector('.ce31-labels');let engine,scene,cityAvatar;
const onCreationError=ev=>{ev?.preventDefault?.();fallbackTo25D('2.5D dự phòng · WebGL không khả dụng')};
const cleanup=()=>canvas.removeEventListener('webglcontextcreationerror',onCreationError);
function fallbackTo25D(reason){
 cleanup();
 const active=token===generation&&host.isConnected;
 if(current&&current.engine===engine)dispose();
 else{labelHost?.replaceChildren();cityAvatar?.dispose();scene?.dispose();engine?.dispose()}
 if(active){canvas.hidden=true;fallback.hidden=false;caption.textContent=reason}
}
canvas.addEventListener('webglcontextcreationerror',onCreationError);
try{const B=await load();if(token!==generation||!host.isConnected){cleanup();return}if(!B.Engine.isSupported())throw Error('WebGL không được hỗ trợ');canvas.hidden=false;engine=new B.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,adaptToDeviceRatio:false});const dpr=window.devicePixelRatio||1;engine.setHardwareScalingLevel(quality==='low'?Math.max(1.5,dpr/1.2):quality==='high'?1/Math.min(dpr,1.5):Math.max(1,dpr/1.5));const city=build(B,engine,canvas,host.dataset,key=>{const selector=key.startsWith('quest-')?'[data-mission-stop="'+key.slice(6)+'"]':'[data-world-tab="'+key+'"]';host.querySelector('.ce31-docks '+selector)?.click()});scene=city.scene;cityAvatar=city.avatar;void city.assets();const mode=localStorage.getItem('ce3.scene.mode')||'auto';const hour=serverHour;city.light(mode==='night'||mode==='auto'&&(hour<6||hour>=18));const motion=localStorage.getItem('ce3.scene.motion')!=='off'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;const observer=new ResizeObserver(()=>engine.resize());observer.observe(host);current={engine,scene,observer,cleanup,reset:city.reset,avatar:city.avatar,labels:labelHost};fallback.hidden=true;caption.textContent='3D · Babylon.js';engine.resize();city.reset();const place=city.labels(labelHost);engine.runRenderLoop(()=>{if(!document.hidden){try{const dt=engine.getDeltaTime()/1000;city.frame(dt,motion);city.avatar.frame(dt);scene.render();place()}catch(err){fallbackTo25D('2.5D dự phòng · '+(err?.message||'Lỗi WebGL'))}}});engine.onContextLostObservable.add(()=>{if(current?.engine===engine)fallbackTo25D('WebGL gián đoạn · đã chuyển 2.5D')});
}catch(e){fallbackTo25D('2.5D dự phòng · '+(e?.message||'Lỗi WebGL'))}}
function toggle(code){preferred=!use3D(code);try{localStorage.setItem('ce31.3d',preferred?'on':'off')}catch{}}
function reset(){current?.reset()}
return {markup,mount,dispose,toggle,reset,build,load,setClock,setQuality,hasScene:code=>Object.hasOwn(regional3D,code),walk:()=>current?.avatar.toggle(),enter:()=>current?.avatar.enter()};
})();
