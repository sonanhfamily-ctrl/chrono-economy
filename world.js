'use strict';
// V3.25: Stylized S-shaped Vietnam topographic map (illustrative only, not legal boundaries),
// 3 map modes (Hành trình · Thương mại · Đặc sản), trade-route arc, regional identity card & 34-province Dong Son Passport.
window.CEWorld=(()=>{
const zones={north:'Miền Bắc',central:'Miền Trung & Tây Nguyên',south:'Miền Nam'};
const zoneColors={north:'#52b4e0',central:'#f5bd64',south:'#75d7a2'};
const kinds={food:'Chế biến thực phẩm',wood:'Sản xuất nội thất',tech:'Sản xuất công nghệ'};
const styleLabels={colonial:'Đô thị Di sản',imperial:'Kiến trúc Cố đô',modern:'Đô thị Hiện đại',coastal:'Duyên hải & Cảng',highland:'Miền núi & Nhà sàn',plateau:'Cao nguyên & Bazan',industrial:'Khu Công nghệ cao',canal:'Sông nước Miệt vườn'};
const floraLabels={pine:'Thông reo',ban:'Hoa Ban & Mận',flamboyant:'Hoa Phượng Đỏ',palm:'Dừa & Thốt Nốt',mangrove:'Đước & Sen hồng',peach:'Đào & Đa cổ thụ',orchard:'Vườn cây ăn trái'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'CE$ '+(Number(n||0)/100).toLocaleString('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2});

// Stylized S-shaped Vietnam mainland silhouette in [lon, lat] (decorative gameplay cartography, not legal boundaries).
const mainland=[
  [102.15,22.42],[102.78,22.88],[104.18,22.96],[105.35,23.38],[106.75,22.96],
  [107.28,21.95],[108.08,21.52],[107.60,20.92],[107.02,20.70],[106.35,20.18],
  [106.02,19.70],[105.96,18.72],[106.42,18.12],[107.02,17.45],[107.55,16.82],
  [108.48,16.16],[108.82,15.65],[109.16,15.10],[109.46,14.15],[109.54,13.40],
  [109.50,12.20],[109.14,11.38],[108.15,10.72],[107.20,10.35],[106.82,9.72],
  [106.28,9.32],[105.35,8.60],[104.68,8.82],[104.80,9.56],[104.68,10.32],
  [105.00,10.90],[105.82,11.55],[107.28,12.05],[107.48,13.85],[107.30,15.25],
  [106.45,16.65],[105.55,17.65],[104.92,18.72],[103.95,19.65],[104.35,20.42],
  [103.05,20.78],[102.30,21.45]
];
const phuQuoc=[[103.85,10.45],[104.06,10.42],[104.04,10.02],[103.90,10.05]];
const redRiver=[[103.9,22.5],[104.9,21.7],[105.4,21.3],[105.85,21.03],[106.4,20.45]];
const mekongRiver=[[105.1,10.8],[105.55,10.45],[105.85,10.12],[106.35,9.75]];

function completedSet(cityLife){
  const set=new Set(Object.entries(cityLife?.progress||{}).filter(([,p])=>Number(p?.step)===3).map(([code])=>code));
  if(Number(cityLife?.step)===3&&cityLife?.city)set.add(cityLife.city);
  return set;
}
function progressStep(cityLife,code){
  if(cityLife?.progress?.[code])return Number(cityLife.progress[code].step)||0;
  if(cityLife?.city===code)return Number(cityLife.step)||0;
  return 0;
}
function effectiveShipBps(origCode,destCode,baseBps=200){
  const a=window.CERegions?.tradeAdvantage?.(origCode)?.shipDiscountBps||0;
  const b=window.CERegions?.tradeAdvantage?.(destCode)?.shipDiscountBps||0;
  const disc=Math.max(a,b);
  return Math.max(50,Math.round(baseBps*(10000-disc)/10000));
}
function pinShape(terrain,cx,cy,r,fill,stroke,sw){
  if(terrain==='hills'){
    const h=r*1.25;
    return '<polygon points="'+cx+','+(cy-h)+' '+(cx+r*1.12)+','+(cy+r*.85)+' '+(cx-r*1.12)+','+(cy+r*.85)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round"/>';
  }
  if(terrain==='port'){
    const d=r*1.18;
    return '<polygon points="'+cx+','+(cy-d)+' '+(cx+d)+','+cy+' '+cx+','+(cy+d)+' '+(cx-d)+','+cy+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round"/>';
  }
  if(terrain==='works'){
    const s=r*1.75;
    return '<rect x="'+(cx-s/2)+'" y="'+(cy-s/2)+'" width="'+s+'" height="'+s+'" rx="'+(r*.35)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
  }
  if(terrain==='plateau'){
    const pts=Array.from({length:6},(_,i)=>{const a=i*Math.PI/3-Math.PI/6;return (cx+Math.cos(a)*r*1.15).toFixed(1)+','+(cy+Math.sin(a)*r*1.15).toFixed(1)}).join(' ');
    return '<polygon points="'+pts+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round"/>';
  }
  if(terrain==='metro'){
    const pts=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4-Math.PI/2,rad=i%2===0?r*1.32:r*.68;return (cx+Math.cos(a)*rad).toFixed(1)+','+(cy+Math.sin(a)*rad).toFixed(1)}).join(' ');
    return '<polygon points="'+pts+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'" stroke-linejoin="round"/>';
  }
  return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
}

function map(regions,selected,current,zone='all',opts={}){
  const mapMode=opts?.mapMode||'journey';
  const cityLife=opts?.cityLife||null;
  const shippingBps=Number(opts?.shippingBps)||200;
  const rs=regions.filter(r=>zone==='all'||r.zone===zone);
  // Equirectangular local plotting. Longitudes scaled by ~cos(16°).
  const bounds=zone==='north'?[101.9,108.3,19.9,23.55]:zone==='central'?[104.5,110.2,11.2,20.3]:zone==='south'?[103.7,107.7,8.45,11.65]:[101.8,110.6,8.35,23.65];
  const [minX,maxX,minY,maxY]=bounds,W=560,H=zone==='all'?700:490;
  const sx=(W-68)/(maxX-minX),sy=(H-68)/(maxY-minY),scale=Math.min(sx/0.96,sy);
  const x=v=>(W-(maxX-minX)*scale*.96)/2+(v-minX)*scale*.96;
  const y=v=>(H-(maxY-minY)*scale)/2+(maxY-v)*scale;
  const polyPts=arr=>arr.map(([lo,la])=>x(lo).toFixed(1)+','+y(la).toFixed(1)).join(' ');
  const pathPts=arr=>'M'+arr.map(([lo,la])=>x(lo).toFixed(1)+' '+y(la).toFixed(1)).join(' L');
  const clipId='vn-land-clip-'+zone;

  let grid='';
  for(let a=Math.ceil(minX);a<maxX;a++)grid+='<line x1="'+x(a).toFixed(1)+'" y1="18" x2="'+x(a).toFixed(1)+'" y2="'+(H-18)+'" stroke="#234861" stroke-width=".6" stroke-dasharray="2 4"/>';
  for(let a=Math.ceil(minY);a<maxY;a++)grid+='<line x1="18" y1="'+y(a).toFixed(1)+'" x2="'+(W-18)+'" y2="'+y(a).toFixed(1)+'" stroke="#234861" stroke-width=".6" stroke-dasharray="2 4"/>';

  // Topographic landmass + 3-region subtle relief + rivers + offshore islands.
  const landSvg='<defs>'+
    '<linearGradient id="vn-sea-'+zone+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0b2236"/><stop offset="55%" stop-color="#0f2d42"/><stop offset="100%" stop-color="#0a1e31"/></linearGradient>'+
    '<linearGradient id="vn-soil-'+zone+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#224c4a"/><stop offset="50%" stop-color="#29524c"/><stop offset="100%" stop-color="#1f5349"/></linearGradient>'+
    '<clipPath id="'+clipId+'"><polygon points="'+polyPts(mainland)+'"/></clipPath>'+
    '</defs>'+
    '<rect width="'+W+'" height="'+H+'" rx="18" fill="url(#vn-sea-'+zone+')"/>'+grid+
    // Soft coastal halo + stylized S-shaped mainland
    '<polygon class="vn-land-halo" points="'+polyPts(mainland)+'" fill="none" stroke="#5ee8c1" stroke-opacity=".18" stroke-width="11" stroke-linejoin="round"/>'+
    '<polygon class="vn-landmass" points="'+polyPts(mainland)+'" fill="url(#vn-soil-'+zone+')" stroke="#6cc9bc" stroke-width="1.6" stroke-linejoin="round"/>'+
    // Three subtle regional terrain tint bands clipped inside the S-shaped silhouette
    '<g clip-path="url(#'+clipId+')" opacity=".36">'+
      '<rect x="0" y="0" width="'+W+'" height="'+y(20.0).toFixed(1)+'" fill="#3c7d96"/>'+
      '<rect x="0" y="'+y(20.0).toFixed(1)+'" width="'+W+'" height="'+(y(11.3)-y(20.0)).toFixed(1)+'" fill="#9e7a43"/>'+
      '<rect x="0" y="'+y(11.3).toFixed(1)+'" width="'+W+'" height="'+(H-y(11.3)).toFixed(1)+'" fill="#398a63"/>'+
      '<path d="'+pathPts(redRiver)+'" stroke="#7ad7eb" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".75"/>'+
      '<path d="'+pathPts(mekongRiver)+'" stroke="#7ad7eb" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".75"/>'+
    '</g>'+
    '<polygon points="'+polyPts(phuQuoc)+'" fill="#295a50" stroke="#6cc9bc" stroke-width="1.2"/>'+
    '<circle cx="'+x(106.60).toFixed(1)+'" cy="'+y(8.68).toFixed(1)+'" r="2.6" fill="#295a50" stroke="#6cc9bc" stroke-width="1"/>';

  // Hoàng Sa & Trường Sa illustrative archipelago insets (East Sea side).
  let archipelagos='';
  if(zone==='all'||zone==='central'){
    const hx=W-116,hy=zone==='all'?300:182;
    archipelagos+='<g class="vn-archipelago" aria-label="Quần đảo Hoàng Sa">'+
      '<rect x="'+hx+'" y="'+hy+'" width="96" height="44" rx="8" fill="#0d293e" stroke="#447387" stroke-dasharray="3 2"/>'+
      '<circle cx="'+(hx+34)+'" cy="'+(hy+16)+'" r="2.3" fill="#7be0c4"/><circle cx="'+(hx+46)+'" cy="'+(hy+14)+'" r="1.8" fill="#7be0c4"/><circle cx="'+(hx+56)+'" cy="'+(hy+20)+'" r="2" fill="#7be0c4"/>'+
      '<text x="'+(hx+48)+'" y="'+(hy+35)+'" text-anchor="middle" fill="#a9d4df" font-size="9.5" font-weight="600">QĐ. Hoàng Sa</text></g>';
  }
  if(zone==='all'||zone==='south'){
    const tx=W-116,ty=zone==='all'?545:355;
    archipelagos+='<g class="vn-archipelago" aria-label="Quần đảo Trường Sa">'+
      '<rect x="'+tx+'" y="'+ty+'" width="96" height="44" rx="8" fill="#0d293e" stroke="#447387" stroke-dasharray="3 2"/>'+
      '<circle cx="'+(tx+28)+'" cy="'+(ty+17)+'" r="2" fill="#7be0c4"/><circle cx="'+(tx+44)+'" cy="'+(ty+13)+'" r="2.2" fill="#7be0c4"/><circle cx="'+(tx+60)+'" cy="'+(ty+19)+'" r="1.8" fill="#7be0c4"/><circle cx="'+(tx+50)+'" cy="'+(ty+22)+'" r="1.6" fill="#7be0c4"/>'+
      '<text x="'+(tx+48)+'" y="'+(ty+35)+'" text-anchor="middle" fill="#a9d4df" font-size="9.5" font-weight="600">QĐ. Trường Sa</text></g>';
  }

  // Trade-route arc between current residence and selected province.
  let routeSvg='';
  const curObj=regions.find(r=>r.code===current),selObj=regions.find(r=>r.code===selected);
  if(curObj&&selObj&&curObj.code!==selObj.code&&(zone==='all'||(curObj.zone===zone&&selObj.zone===zone))){
    const ax=x(Number(curObj.lon)),ay=y(Number(curObj.lat)),bx=x(Number(selObj.lon)),by=y(Number(selObj.lat));
    const mx=(ax+bx)/2+Math.min(48,Math.max(20,Math.hypot(bx-ax,by-ay)*0.18)),my=(ay+by)/2;
    const effBps=effectiveShipBps(curObj.code,selObj.code,shippingBps);
    const saved=effBps<shippingBps;
    routeSvg='<g class="vn-trade-arc" pointer-events="none">'+
      '<path d="M'+ax.toFixed(1)+','+ay.toFixed(1)+' Q'+mx.toFixed(1)+','+my.toFixed(1)+' '+bx.toFixed(1)+','+by.toFixed(1)+'" fill="none" stroke="'+(saved?'#5ee8c1':'#f5bd64')+'" stroke-width="2.5" stroke-dasharray="6 4"/>'+
      '<rect x="'+(mx-52).toFixed(1)+'" y="'+(my-12).toFixed(1)+'" width="104" height="22" rx="11" fill="#0b1f33f2" stroke="'+(saved?'#5ee8c1':'#f5bd64')+'" stroke-width="1.2"/>'+
      '<text x="'+mx.toFixed(1)+'" y="'+(my+3.5).toFixed(1)+'" text-anchor="middle" fill="'+(saved?'#9bf5db':'#ffe2a8')+'" font-size="10.5" font-weight="700">Ship '+(effBps/100).toFixed(2)+'%'+(saved?' ⚡':'')+'</text></g>';
  }

  // Dong Son compass rose top-left.
  const compass='<g class="vn-compass" transform="translate(46,46)" pointer-events="none" opacity=".88">'+
    '<circle r="21" fill="#0b2033cc" stroke="#4f7c8f" stroke-width="1"/>'+
    '<circle r="16" fill="none" stroke="#e8b860" stroke-opacity=".4" stroke-dasharray="2 2"/>'+
    '<path d="M0 -13 L3 -3 L13 0 L3 3 L0 13 L-3 3 L-13 0 L-3 -3 Z" fill="#e8b860" fill-opacity=".85"/>'+
    '<text y="-24" text-anchor="middle" fill="#a8d8e6" font-size="10" font-weight="700">BẮC</text></g>';

  const done=completedSet(cityLife);
  const points=rs.slice().sort((a,b)=>Number(a.code===selected)-Number(b.code===selected)).map(r=>{
    const px=x(Number(r.lon)),py=y(Number(r.lat)),on=r.code===selected,here=r.code===current;
    const prof=window.CERegions?.profile?.(r.code),id=window.CERegions?.identity?.(r.code);
    const terrain=prof?.terrain||'metro';
    const step=progressStep(cityLife,r.code),isDone=done.has(r.code);
    const fill=mapMode==='trade'?(id?.trade?.color||zoneColors[r.zone]):
      mapMode==='specialty'?(id?.souvenir?.color||zoneColors[r.zone]):zoneColors[r.zone];
    const radius=on?9.2:r.kind==='city'?6.8:5.3;
    const subTag=mapMode==='trade'?(id?.trade?.tag||''):mapMode==='specialty'?(id?.badge||''):(isDone?'★ Đã đóng dấu':step>0?'Chặng '+step+'/3':(id?.badge||''));
    const labelW=Math.max(132,Math.min(230,Math.max(r.name.length,subTag.length)*7.2+34));
    const lx=Math.max(labelW/2+10,Math.min(W-labelW/2-10,px));
    const ly=py<82?py+48:py-38;
    return '<g class="vn-pin'+(isDone?' vn-pin-done':'')+(here?' vn-pin-here':'')+'" role="button" tabindex="0" data-region="'+esc(r.code)+'" aria-label="'+esc(r.name+(here?', nơi cư trú':'')+(isDone?', đã hoàn thành':''))+'" aria-pressed="'+on+'">'+
      '<title>'+esc(r.name+(id?' · '+id.badge:''))+'</title>'+
      '<circle cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" r="15" fill="transparent"/>'+
      (isDone?'<circle cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" r="'+(radius+4.2).toFixed(1)+'" fill="none" stroke="#e8b860" stroke-width="2"/>':'')+
      (!isDone&&step>0?'<circle cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" r="'+(radius+3.6).toFixed(1)+'" fill="none" stroke="#f5bd64" stroke-width="1.5" stroke-dasharray="2 2"/>':'')+
      (here?'<circle cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" r="'+(radius+7.2).toFixed(1)+'" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-dasharray="3 2"/>':'')+
      pinShape(terrain,px,py,radius,fill,on?'#ffffff':'#081b2b',on?2.5:1.3)+
      (on?'<path d="M'+px.toFixed(1)+' '+(py<82?(py+radius+2).toFixed(1):(py-radius-2).toFixed(1))+' L'+lx.toFixed(1)+' '+(py<82?(ly-19).toFixed(1):(ly+19).toFixed(1))+'" stroke="#e8f8f5" stroke-width="1.5"/>'+
        '<g class="vn-pin-callout" pointer-events="none"><rect x="'+(lx-labelW/2).toFixed(1)+'" y="'+(ly-19).toFixed(1)+'" width="'+labelW.toFixed(1)+'" height="38" rx="9" fill="#091a2cf5" stroke="#5ee8c1" stroke-width="1.4"/>'+
        '<text x="'+lx.toFixed(1)+'" y="'+(ly-3).toFixed(1)+'" text-anchor="middle" font-size="13" font-weight="700" fill="#ffffff">'+esc((id?.emoji?id.emoji+' ':'')+r.name)+'</text>'+
        '<text x="'+lx.toFixed(1)+'" y="'+(ly+12).toFixed(1)+'" text-anchor="middle" font-size="10" fill="#9ee9dc">'+esc(subTag)+'</text></g>':'')+
      '</g>';
  }).join('');

  const seaLabel=zone==='all'?'<text x="'+(W-94)+'" y="210" fill="#5e93a8" font-size="11" letter-spacing="3" font-weight="600" opacity=".68">BIỂN ĐÔNG</text>':'';
  return '<svg viewBox="0 0 '+W+' '+H+'" class="vn-map" data-map-mode="'+esc(mapMode)+'" role="group" aria-label="Bản đồ tương tác 34 tỉnh thành Việt Nam">'+
    landSvg+seaLabel+archipelagos+routeSvg+compass+points+
    '<text x="16" y="'+(H-12)+'" fill="#9ec6d4" font-size="10">Bản đồ minh họa cách điệu · Không thể hiện địa giới pháp lý</text></svg>';
}

function scene(region,here,home){
  if(window.CEVisual)return window.CEVisual.scene(region,here,home);
  const W=720,H=420,project=region.buildings||{};
  const theme=region.sector==='food'?'#82bf71':region.sector==='wood'?'#d0a775':'#7fbbd8';
  const iso=(x,y,w,d,h,c,side='#4a6679')=>{
    const top=[[x,y-h],[x+w,y+w*.48-h],[x+w-d,y+(w+d)*.48-h],[x-d,y+d*.48-h]];
    const pts=a=>a.map(p=>p.join(',')).join(' ');
    return '<polygon points="'+pts([top[3],top[2],[top[2][0],top[2][1]+h],[top[3][0],top[3][1]+h]])+'" fill="'+side+'"/><polygon points="'+pts([top[1],top[2],[top[2][0],top[2][1]+h],[top[1][0],top[1][1]+h]])+'" fill="#263f53"/><polygon points="'+pts(top)+'" fill="'+c+'" stroke="#e6f0f4" stroke-opacity=".25"/>';
  };
  const tree=(x,y)=>'<path d="M'+x+' '+y+' v-15" stroke="#7e6144" stroke-width="4"/><circle cx="'+x+'" cy="'+(y-20)+'" r="10" fill="#479a66"/><circle cx="'+(x-5)+'" cy="'+(y-25)+'" r="6" fill="#73cb88"/>';
  const lot=(id,label,x,y,c,art,sub)=>'<g class="vn-lot" role="button" tabindex="0" data-world-tab="'+id+'" aria-label="'+esc(label)+'"><title>'+esc(label)+'</title><polygon points="'+x+','+(y-35)+' '+(x+110)+','+(y+16)+' '+x+','+(y+70)+' '+(x-110)+','+(y+16)+'" fill="'+c+'" stroke="#c5e2df" stroke-opacity=".3"/>'+art+'<rect x="'+(x-82)+'" y="'+(y+52)+'" width="164" height="30" rx="8" fill="#102b3e" stroke="#59818c"/><text x="'+x+'" y="'+(y+65)+'" text-anchor="middle" font-weight="700" fill="#fff" font-size="13">'+esc(label)+'</text><text x="'+x+'" y="'+(y+77)+'" text-anchor="middle" fill="#bad8dc" font-size="10">'+esc(sub)+'</text></g>';
  const homeHeight=here&&home==='house'?43:here&&home==='flat'?31:22;
  let svg='<svg class="vn-scene" viewBox="0 0 '+W+' '+H+'" role="group" aria-label="Mô hình đô thị 2.5D tương tác"><defs><linearGradient id="vn-sky" x2="0" y2="1"><stop stop-color="#183c58"/><stop offset="1" stop-color="#101d30"/></linearGradient></defs><rect width="720" height="420" rx="18" fill="url(#vn-sky)"/><circle cx="617" cy="54" r="25" fill="#e7bd72" opacity=".85"/><path d="M0 150 Q80 80 150 145 Q220 85 305 149 Q420 90 515 150 Q610 110 720 150 V240 H0Z" fill="#29485a"/><polygon points="360,45 694,205 360,366 26,205" fill="#426f67" stroke="#95b9a2" stroke-width="2"/><path d="M74 183 L570 422 M650 183 L154 422 M245 100 L515 230 M475 100 L205 230" stroke="#244554" stroke-width="20" opacity=".95"/><path d="M74 183 L570 422 M650 183 L154 422" stroke="#dce4b0" stroke-width="1" stroke-dasharray="7 8" opacity=".8"/>';
  svg+=lot('city','Tòa thị chính',360,88,'#668b9c',iso(360,88,55,52,42,'#bad0e5','#7997aa')+iso(360,58,14,14,17,'#efc77b'),'Ngân sách · bỏ phiếu');
  svg+=lot('academy','Học viện',186,155,'#617c9b',iso(178,155,52,38,34,'#accbe2')+iso(198,140,20,20,20,'#e1bc83'),'10 chuyên ngành');
  svg+=lot('regional','Xưởng địa phương',534,155,theme,iso(520,160,65,48,28,theme,'#58757b')+iso(550,130,10,10,34,'#9db4c4')+iso(572,147,10,10,26,'#9db4c4'),String(region.workshop?.qty??0)+' sản phẩm');
  svg+=lot('home','Khu dân cư',105,236,'#628b78',iso(75,236,40,36,homeHeight,'#f2bd82','#bc8b71')+iso(120,222,32,28,29,'#c7dceb')+tree(46,248)+tree(151,248),here?'Nhà của bạn':'Khu nhà mô phỏng');
  svg+=lot('citylife','Quảng trường',360,213,'#659571',tree(307,224)+tree(408,226)+'<ellipse cx="360" cy="239" rx="32" ry="14" fill="#8acfe3"/><ellipse cx="360" cy="236" rx="15" ry="7" fill="#c2edf2"/><path d="M360 235v-23" stroke="#d4f4fa" stroke-width="4"/>',String(region.npcs)+' NPC · '+String(region.residents)+' người chơi');
  svg+=lot('trade','Chợ & logistics',615,236,'#a58565',iso(586,230,44,37,22,'#e6ad72')+iso(630,215,35,35,18,'#d8cf83')+iso(620,260,18,18,12,'#8bc4dd'),'Giao thương liên vùng');
  svg+=lot('city','Công viên',244,303,'#6b9d70',tree(200,312)+tree(244,299)+tree(285,310)+(project.park?'<ellipse cx="244" cy="325" rx="23" ry="10" fill="#83c9e2"/>':''),'Cấp '+Number(project.park||0));
  svg+=lot('library','Thư viện',476,303,'#71849d',iso(465,309,55,42,project.library?39:16,project.library?'#c8b6e8':'#8c9aa9'),'Cấp '+Number(project.library||0));
  return svg+'</svg>';
}

const fold=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
const aliases={saigon:'sai gon tphcm tp hcm ho chi minh hcm'};
function directory(v,{selected,zone='all',regionSearch='',cityLife=null}){
  const query=fold(regionSearch);
  const done=completedSet(cityLife);
  const list=v.regions.filter(region=>(zone==='all'||region.zone===zone)&&
    fold(region.name+' '+region.code+' '+(aliases[region.code]||'')+' '+(window.CERegions?.identity?.(region.code)?.specialty||'')).includes(query));
  const items=list.map(region=>{
    const id=window.CERegions?.identity?.(region.code);
    const stamped=done.has(region.code);
    return '<button type="button" data-region="'+esc(region.code)+'" aria-pressed="'+(region.code===selected)+'">'+
      '<i aria-hidden="true" style="background:'+zoneColors[region.zone]+'"></i>'+
      '<span>'+esc((id?.emoji?id.emoji+' ':'')+region.name)+'</span>'+
      (stamped?'<b class="vn-stamp-dot" title="Đã hoàn thành">★</b>':'')+
      (region.code===v.city?'<small>Nơi cư trú</small>':'<small>'+esc(id?.trade?.tag||'')+'</small>')+'</button>';
  }).join('');
  return {items:items||'<p class="vn-empty">Thử tên khác, đặc sản khác hoặc chọn Toàn quốc.</p>',count:list.length+' địa phương'};
}
function filterDirectory(root,v,filters){
  const {items,count}=directory(v,filters);
  root.querySelector('[data-vn-directory]').innerHTML=items;
  root.querySelector('[data-vn-count]').textContent=count;
}

function render(v,{selected,zone='all',regionSearch='',mapMode='journey',home,btn,cityLife,shippingBps=200}){
  const regions=v.regions||[],resident=regions.find(r=>r.code===v.city);
  const r=regions.find(x=>x.code===selected)||resident||regions[0];
  if(!r)return '<p>Chưa có dữ liệu bản đồ.</p>';
  const current=r.code===v.city,ws=r.workshop||{},profile=window.CERegions.profile(r.code),style=window.CERegions.style(r.code);
  const id=window.CERegions.identity(r.code);
  const done=completedSet(cityLife),completedCount=done.size;
  const progress=cityLife?.progress?.[r.code]??(current?cityLife:null);
  const stamped=done.has(r.code);
  const {items,count}=directory(v,{selected:r.code,zone,regionSearch,cityLife});
  const preview=profile?'<button type="button" data-city-preview="'+esc(r.code)+'">'+(current?'Mở nhiệm vụ':'Xem nhiệm vụ')+'</button>':'';
  const summary=profile?'<div class="vn-quest-summary"><div><small class="vn-detail-label">Nhiệm vụ địa phương'+(stamped?' · ★ Đã đóng dấu Hộ chiếu':'')+'</small><h3>'+esc(profile.title)+'</h3><p>'+([null,'Đã hoàn thành 1/3 chặng','Đã hoàn thành 2/3 chặng','Đã hoàn thành · Mở khóa kỷ vật '+id.souvenir.name][progress?.step]||'Ba chặng · Hai phương án · Mở khóa kỷ vật 3D')+'</p></div>'+preview+'</div>':'';
  const buy='<form data-action="vn_buy" data-extra="'+esc(JSON.stringify({city:r.code,price:ws.price}))+'"><label>Số lượng<input type="number" name="qty" min="1" max="'+Math.min(10,Number(ws.qty))+'" value="1" required></label><button>Mua từ xưởng địa phương</button></form>';
  const facilities='<div class="vn-kpis"><div><small>Ngân sách</small><b>'+money(r.budget)+'</b></div><div><small>Người chơi</small><b>'+Number(r.residents)+'</b></div><div><small>NPC</small><b>'+Number(r.npcs)+'</b></div><div><small>Doanh nghiệp</small><b>'+Number(r.companies)+'</b></div></div>';
  const activity=(r.activity||[]).map(a=>'<p class="vn-log">'+esc({produce:'Sản xuất',npc_buy:'NPC mua hàng',player_buy:'Người chơi mua hàng'}[a.kind]||a.kind)+' × '+Number(a.qty)+' · '+money(a.amount)+'</p>').join('');

  // Regional distinctiveness & trade arbitrage card.
  const effShip=current?0:effectiveShipBps(v.city,r.code,shippingBps);
  const shipSaved=!current&&effShip<shippingBps;
  const wsSpread=resident&&!current&&ws.price&&resident.workshop?.price&&ws.sku===resident.workshop.sku?Number(ws.price)-Number(resident.workshop.price):null;
  const identityCard='<section class="vn-identity-card" aria-label="Bản sắc và lợi thế địa phương">'+
    '<div class="vn-identity-top"><span class="vn-identity-emoji" aria-hidden="true">'+esc(id.emoji)+'</span><div>'+
      '<small class="vn-detail-label">'+esc(id.badge)+' · '+esc(id.sky.name)+'</small>'+
      '<p class="vn-identity-spec"><b>Đặc sản & dấu ấn:</b> '+esc(id.specialty)+'</p>'+
    '</div><span class="vn-perk-pill" style="--perk-color:'+id.trade.color+'">'+esc(id.trade.tag)+'</span></div>'+
    '<div class="vn-identity-grid">'+
      '<div><small>Lợi thế kinh tế</small><p>'+esc(id.trade.perk)+'</p></div>'+
      '<div><small>Kiến trúc & Cảnh quan</small><p>'+esc(styleLabels[id.cityStyle]||style.name)+' · Cây '+esc(floraLabels[id.flora]||'bản địa')+'</p></div>'+
      '<div><small>Kỷ vật 3D Nhà ở</small><p><b>'+esc(id.souvenir.name)+'</b> · '+(stamped?'<span class="vn-unlocked">Đã trưng bày</span>':'Hoàn thành nhiệm vụ để mở')+'</p></div>'+
    '</div>'+
    (!current?'<div class="vn-route-compare"><span>Tuyến <b>'+esc(resident?.name||v.city)+' ↔ '+esc(r.name)+'</b>: Phí vận chuyển liên tỉnh <b>'+(effShip/100).toFixed(2)+'%</b>'+(shipSaved?' (ưu đãi cảng biển -45%)':'')+
      (wsSpread!==null&&wsSpread!==0?' · Chênh giá xưởng cùng mặt hàng: <b>'+(wsSpread<0?money(Math.abs(wsSpread))+' rẻ hơn tại '+esc(r.name):money(wsSpread)+' cao hơn')+'</b>':'')+'</span>'+
      '<button type="button" class="ce-ghost-btn" data-tab="trade">Mở Giao thương</button></div>':'')+
    '</section>';

  const modeButtons=[['journey','Hành trình'],['trade','Thương mại'],['specialty','Đặc sản']].map(([k,l])=>
    '<button type="button" data-map-mode="'+k+'" aria-pressed="'+(mapMode===k)+'">'+esc(l)+'</button>'
  ).join('');
  const legend=mapMode==='trade'
    ?'<div class="vn-map-legend"><span><i style="background:#58d68d"></i>Nông sản -15%</span><span><i style="background:#f4cc72"></i>Chế tạo -11%</span><span><i style="background:#5ec8f2"></i>Cảng ship -45%</span><span><i style="background:#b49cff"></i>Đô thị +15% nghề</span><span><i style="background:#9be084"></i>Miền núi +20% công ích</span></div>'
    :'<div class="vn-map-legend"><span>★ Đô thị</span><span>◆ Cảng biển</span><span>▲ Miền núi</span><span>⬡ Cao nguyên</span><span>■ Cụm xưởng</span><span>● Đồng bằng</span><span class="vn-legend-gold">◎ Đã đóng dấu</span></div>';

  return '<section class="vn-hero"><div><h2>Bản đồ 34 Tỉnh thành Việt Nam</h2><p>'+regions.length+' địa phương bản sắc riêng · '+regions.reduce((sum,x)=>sum+Number(x.npcs||0),0)+' NPC · Hộ chiếu <b>'+completedCount+'/'+regions.length+'</b></p></div>'+
    '<div class="vn-hero-actions"><button type="button" class="vn-current" data-tab="passport">Hộ chiếu Trống Đồng <b>'+completedCount+'/'+regions.length+' con dấu ›</b></button>'+
    '<button type="button" class="vn-current" data-view-region="'+esc(v.city)+'">Nơi cư trú <b>'+esc(resident?.name||v.city)+'</b></button></div></section>'+
    '<section class="vn-layout"><article class="vn-map-panel"><h2>Khám phá 34 địa phương</h2><label>Tìm tỉnh, thành hoặc đặc sản<input id="vn-search" type="search" maxlength="80" autocomplete="off" placeholder="Ví dụ Đà Nẵng, cà phê, gốm đỏ" value="'+esc(regionSearch)+'"></label>'+
    '<div class="vn-filters" aria-label="Lọc theo miền">'+[['all','Toàn quốc'],...Object.entries(zones)].map(([k,l])=>'<button type="button" data-zone="'+k+'" aria-pressed="'+(zone===k)+'">'+esc(l)+'</button>').join('')+'</div>'+
    '<div class="vn-map-modes" role="group" aria-label="Chế độ bản đồ">'+modeButtons+'</div>'+
    '<details class="vn-map-detail" open><summary>Bản đồ chữ S tương tác</summary>'+
    map(regions,r.code,v.city,zone,{mapMode,cityLife,shippingBps})+legend+
    '<p class="vn-note">Vòng trắng nét đứt: nơi cư trú · Vòng vàng Đông Sơn: đã hoàn thành nhiệm vụ.</p></details>'+
    '<p class="vn-directory-count" data-vn-count role="status">'+count+'</p><div data-vn-directory class="vn-directory">'+items+'</div></article>'+
    '<article class="vn-city-panel" style="--local-accent:'+style.accent+'"><header class="vn-local-header"><div><p class="vn-detail-label">'+esc(zones[r.zone])+' · '+(current?'Nơi cư trú · ':'')+esc(style.name)+'</p>'+
    '<h2 tabindex="-1" id="vn-region-heading">'+esc(id.emoji+' '+r.name)+'</h2><p>'+esc(r.theme)+'</p></div>'+(current?'':btn('Chuyển cư trú · CE$10','city_move',{city:r.code}))+'</header>'+
    identityCard+summary+(window.CEVisual?window.CEVisual.controls():'')+scene(r,current,home)+facilities+
    '<div class="vn-data-grid"><section id="vn-workshop"><h3>Xưởng '+esc(kinds[r.sector])+'</h3><p>'+esc(ws.name)+' · <b>'+money(ws.price)+'</b> / đơn vị · '+Number(ws.qty)+'/'+Number(ws.capacity)+' tồn kho</p><p><small>Hệ số vùng: '+(id.trade.workshopBps/10000).toFixed(2)+'× giá tham chiếu · Quỹ vận hành '+money(ws.capital)+'</small></p>'+(current&&ws.qty>0?buy:current?'<p>Chưa có hàng. Xưởng sản xuất mỗi ngày game.</p>':'<p>Cư dân địa phương có thể mua trực tiếp tại xưởng (hoặc mua liên tỉnh qua Chợ giao thương).</p>')+'</section>'+
    '<section><h3>Hoạt động gần đây</h3>'+(activity||'<p>Chưa có hoạt động.</p>')+'</section></div></article></section>';
}

function passport(v,{cityLife,phase3,btn}){
  const regions=v?.regions||[];
  const done=completedSet(cityLife);
  const count=done.size,total=regions.length||34;
  const milestones=window.CERegions.passportMilestones();
  const claimed=new Set(phase3?.passport?.claimed_milestones||[]);
  const currentTitle=milestones.slice().reverse().find(m=>count>=m.count)?.title||'Tân công dân Đại Việt';
  const nextMilestone=milestones.find(m=>count<m.count);
  const pct=Math.round((count/total)*100);
  const ring='<svg class="vn-passport-ring" viewBox="0 0 96 96" aria-hidden="true">'+
    '<circle cx="48" cy="48" r="42" fill="none" stroke="#243a59" stroke-width="6"/>'+
    '<circle cx="48" cy="48" r="42" fill="none" stroke="#e8b860" stroke-width="6" stroke-dasharray="'+(263.9*count/total).toFixed(1)+' 264" transform="rotate(-90 48 48)" stroke-linecap="round"/>'+
    '<text x="48" y="45" text-anchor="middle" fill="#fff" font-size="18" font-weight="700">'+count+'/'+total+'</text>'+
    '<text x="48" y="60" text-anchor="middle" fill="#e8b860" font-size="10">'+pct+'%</text></svg>';

  const milestoneCards=milestones.map(m=>{
    const reached=count>=m.count,isClaimed=claimed.has(m.count);
    const serverReady=Boolean(phase3?.passport);
    const actionHtml=isClaimed?'<span class="ce-chip">✓ Đã nhận thưởng</span>':
      reached&&serverReady?btn('Nhận '+money(m.reward),'passport_claim',{milestone:m.count}):
      reached?'<small>Đã đạt mốc · Bật migration 30 để nhận '+money(m.reward)+'</small>':
      '<small>Còn '+(m.count-count)+' tỉnh nữa</small>';
    return '<div class="vn-milestone'+(reached?' reached':'')+(isClaimed?' claimed':'')+'">'+
      '<div><small>Mốc '+m.count+' tỉnh</small><h3>'+esc(m.title)+'</h3><p>'+esc(m.summary)+'</p></div>'+
      '<div class="vn-milestone-cta">'+actionHtml+'</div></div>';
  }).join('');

  const chapters=['north','central','south'].map(z=>{
    const list=regions.filter(r=>r.zone===z);
    const zDone=list.filter(r=>done.has(r.code)).length;
    const stamps=list.map(r=>{
      const id=window.CERegions.identity(r.code);
      const step=progressStep(cityLife,r.code),stamped=done.has(r.code),here=r.code===v.city;
      return '<article class="vn-stamp'+(stamped?' stamped':step>0?' active':'')+(here?' here':'')+'">'+
        '<div class="vn-stamp-head"><span class="vn-stamp-emoji" aria-hidden="true">'+esc(id.emoji)+'</span>'+
        '<div><h3>'+esc(r.name)+'</h3><small>'+esc(id.badge)+'</small></div>'+
        '<span class="vn-stamp-seal">'+(stamped?'★ ĐÃ ĐÓNG DẤU':step>0?step+'/3 chặng':'Chưa mở')+'</span></div>'+
        '<p class="vn-stamp-souvenir"><b>Kỷ vật 3D:</b> '+esc(id.souvenir.name)+'</p>'+
        '<p class="vn-stamp-lore">'+esc(id.souvenir.lore)+'</p>'+
        '<div class="vn-stamp-actions"><button type="button" data-view-region="'+esc(r.code)+'">Xem bản đồ</button>'+
        '<button type="button" data-city-preview="'+esc(r.code)+'">'+(here?'Làm nhiệm vụ':'Xem nhiệm vụ')+'</button></div></article>';
    }).join('');
    return '<section class="vn-passport-chapter"><div class="section-head"><h2>'+esc(zones[z])+'</h2><span class="ce-chip">'+zDone+'/'+list.length+' con dấu</span></div><div class="vn-stamp-grid">'+stamps+'</div></section>';
  }).join('');

  return '<section class="vn-passport-hero">'+ring+'<div><small class="ce-eyebrow">HỘ CHIẾU TRỐNG ĐỒNG · 34 ĐỊA PHƯƠNG</small>'+
    '<h2>'+esc(currentTitle)+'</h2><p>Hoàn thành chuỗi nhiệm vụ tại từng tỉnh để đóng dấu Hộ chiếu Đông Sơn và mở khóa kỷ vật 3D trưng bày trong Nhà ở.</p>'+
    (nextMilestone?'<p><small>Mục tiêu tiếp theo: <b>'+esc(nextMilestone.title)+'</b> ('+count+'/'+nextMilestone.count+' tỉnh · thưởng '+money(nextMilestone.reward)+')</small></p>':'<p><small>Bạn đã chinh phục trọn vẹn 34/34 tỉnh thành Việt Nam!</small></p>')+
    '</div><div class="vn-hero-actions"><button type="button" class="ce-jump" data-tab="home">Xem Tủ Kỷ Vật 3D ›</button><button type="button" class="ce-jump" data-tab="world">Về Bản đồ ›</button></div></section>'+
    '<article><h2>Mốc danh hiệu & Thưởng hành trình</h2><div class="vn-milestone-grid">'+milestoneCards+'</div></article>'+
    chapters;
}

return {render,map,scene,filterDirectory,passport,mainland,effectiveShipBps};
})();
