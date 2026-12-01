'use strict';
// V2.8: SVG overview uses approximate representative points, not legal boundaries.
// The city scene is a stylized 2.5D gameplay diagram, not a real street map.
window.CEWorld=(()=>{
const zones={north:'Miền Bắc',central:'Miền Trung & Tây Nguyên',south:'Miền Nam'};
const colors={north:'#52b4e0',central:'#f5bd64',south:'#75d7a2'};
const kinds={food:'Chế biến thực phẩm',wood:'Sản xuất nội thất',tech:'Sản xuất công nghệ'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'CE$ '+(Number(n||0)/100).toLocaleString('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2});
function map(regions,selected,current,zone){
 const rs=regions.filter(r=>zone==='all'||r.zone===zone);
 // Equirectangular local plotting. Longitudes are scaled approximately by cos(16°).
 const bounds=zone==='north'?[102,108,19.9,23.4]:zone==='central'?[104.8,110,11.5,20.3]:zone==='south'?[104.4,107.4,8.6,11.5]:[101.9,110,8.5,23.5];
 const [minX,maxX,minY,maxY]=bounds,W=560,H=zone==='all'?690:490;
 const sx=(W-80)/(maxX-minX),sy=(H-70)/(maxY-minY),scale=Math.min(sx/0.96,sy),x=v=>(W-(maxX-minX)*scale*.96)/2+(v-minX)*scale*.96,y=v=>(H-(maxY-minY)*scale)/2+(maxY-v)*scale;
 let lines='';for(let a=Math.ceil(minX);a<maxX;a++)lines+='<line x1="'+x(a)+'" y1="24" x2="'+x(a)+'" y2="'+(H-24)+'" stroke="#24465a" stroke-width=".7"/>';for(let a=Math.ceil(minY);a<maxY;a++)lines+='<line x1="24" y1="'+y(a)+'" x2="'+(W-24)+'" y2="'+y(a)+'" stroke="#24465a" stroke-width=".7"/>';
 const points=rs.slice().sort((a,b)=>Number(a.code===selected)-Number(b.code===selected)).map(r=>{
 const a=x(Number(r.lon)),b=y(Number(r.lat)),on=r.code===selected,here=r.code===current;
 return '<g class="vn-pin" role="button" tabindex="0" data-region="'+esc(r.code)+'" aria-label="'+esc(r.name+(here?', nơi cư trú':''))+'" aria-pressed="'+on+'"><title>'+esc(r.name)+'</title><circle cx="'+a+'" cy="'+b+'" r="15" fill="transparent"/>'+(here?'<circle cx="'+a+'" cy="'+b+'" r="12" fill="none" stroke="#fff" stroke-dasharray="3 2"/>':'')+'<circle cx="'+a+'" cy="'+b+'" r="'+(on?9:r.kind==='city'?6.5:4.5)+'" fill="'+colors[r.zone]+'" stroke="'+(on?'#fff':'#0b2638')+'" stroke-width="'+(on?3:1.5)+'"/>'+(on?'<path d="M'+a+' '+(b-12)+' l0 -14" stroke="#fff"/><text x="'+Math.max(70,Math.min(W-70,a))+'" y="'+Math.max(18,b-30)+'" text-anchor="middle" font-size="14" font-weight="700" fill="#fff" stroke="#0b2638" stroke-width="4" paint-order="stroke">'+esc(r.name)+'</text>':'')+'</g>'
 }).join('');
 return '<svg viewBox="0 0 '+W+' '+H+'" class="vn-map" role="group" aria-label="Sơ đồ điểm đại diện 34 tỉnh thành Việt Nam"><rect width="'+W+'" height="'+H+'" rx="18" fill="#0d2b3d"/>'+lines+'<text x="28" y="37" fill="#9ec6d4" font-size="13">↑ BẮC</text><text x="'+(W-22)+'" y="'+(H-24)+'" text-anchor="end" fill="#9ec6d4" font-size="11">Sơ đồ điểm · Không thể hiện địa giới</text>'+points+'</svg>'
}
function scene(region,here,home){
 if(window.CEVisual)return window.CEVisual.scene(region,here,home);
 const W=720,H=420,project=region.buildings||{},sku=region.workshop?.sku;
 const theme=region.sector==='food'?'#82bf71':region.sector==='wood'?'#d0a775':'#7fbbd8';
 const iso=(x,y,w,d,h,c,side='#4a6679')=>{
 const top=[ [x,y-h],[x+w,y+w*.48-h],[x+w-d,y+(w+d)*.48-h],[x-d,y+d*.48-h] ];
 const pts=a=>a.map(p=>p.join(',')).join(' ');
 return '<polygon points="'+pts([top[3],top[2],[top[2][0],top[2][1]+h],[top[3][0],top[3][1]+h]])+'" fill="'+side+'"/><polygon points="'+pts([top[1],top[2],[top[2][0],top[2][1]+h],[top[1][0],top[1][1]+h]])+'" fill="#263f53"/><polygon points="'+pts(top)+'" fill="'+c+'" stroke="#e6f0f4" stroke-opacity=".25"/>';
 };
 const tree=(x,y)=>'<path d="M'+x+' '+y+' v-15" stroke="#7e6144" stroke-width="4"/><circle cx="'+x+'" cy="'+(y-20)+'" r="10" fill="#479a66"/><circle cx="'+(x-5)+'" cy="'+(y-25)+'" r="6" fill="#73cb88"/>';
 const lot=(id,label,x,y,c,art,sub,enabled=true)=>'<g class="vn-lot" role="button" tabindex="0" data-world-tab="'+id+'" aria-label="'+esc(label)+'"><title>'+esc(label)+'</title><polygon points="'+x+','+(y-35)+' '+(x+110)+','+(y+16)+' '+x+','+(y+70)+' '+(x-110)+','+(y+16)+'" fill="'+c+'" stroke="#c5e2df" stroke-opacity=".3"/>'+art+'<rect x="'+(x-82)+'" y="'+(y+52)+'" width="164" height="30" rx="8" fill="#102b3e" stroke="#59818c"/><text x="'+x+'" y="'+(y+65)+'" text-anchor="middle" font-weight="700" fill="#fff" font-size="13">'+esc(label)+'</text><text x="'+x+'" y="'+(y+77)+'" text-anchor="middle" fill="#bad8dc" font-size="10">'+esc(sub)+'</text></g>';
 const homeHeight=here&&home==='house'?43:here&&home==='flat'?31:22;
 let svg='<svg class="vn-scene" viewBox="0 0 '+W+' '+H+'" role="group" aria-label="Mô hình đô thị 2.5D tương tác"><defs><linearGradient id="vn-sky" x2="0" y2="1"><stop stop-color="#183c58"/><stop offset="1" stop-color="#101d30"/></linearGradient></defs><rect width="720" height="420" rx="18" fill="url(#vn-sky)"/><circle cx="617" cy="54" r="25" fill="#e7bd72" opacity=".85"/><path d="M0 150 Q80 80 150 145 Q220 85 305 149 Q420 90 515 150 Q610 110 720 150 V240 H0Z" fill="#29485a"/><polygon points="360,45 694,205 360,366 26,205" fill="#426f67" stroke="#95b9a2" stroke-width="2"/><path d="M74 183 L570 422 M650 183 L154 422 M245 100 L515 230 M475 100 L205 230" stroke="#244554" stroke-width="20" opacity=".95"/><path d="M74 183 L570 422 M650 183 L154 422" stroke="#dce4b0" stroke-width="1" stroke-dasharray="7 8" opacity=".8"/>';
 svg+=lot('city','Tòa thị chính',360,88,'#668b9c',iso(360,88,55,52,42,'#bad0e5','#7997aa')+iso(360,58,14,14,17,'#efc77b'), 'Ngân sách · bỏ phiếu');
 svg+=lot('academy','Học viện',186,155,'#617c9b',iso(178,155,52,38,34,'#accbe2')+iso(198,140,20,20,20,'#e1bc83'), '10 chuyên ngành');
 svg+=lot('regional','Xưởng địa phương',534,155,theme,iso(520,160,65,48,28,theme,'#58757b')+iso(550,130,10,10,34,'#9db4c4')+iso(572,147,10,10,26,'#9db4c4'), String(region.workshop?.qty??0)+' sản phẩm');
 svg+=lot('home','Khu dân cư',105,236,'#628b78',iso(75,236,40,36,homeHeight,'#f2bd82','#bc8b71')+iso(120,222,32,28,29,'#c7dceb')+tree(46,248)+tree(151,248), here?'Nhà của bạn':'Khu nhà mô phỏng');
 svg+=lot('citylife','Quảng trường',360,213,'#659571',tree(307,224)+tree(408,226)+'<ellipse cx="360" cy="239" rx="32" ry="14" fill="#8acfe3"/><ellipse cx="360" cy="236" rx="15" ry="7" fill="#c2edf2"/><path d="M360 235v-23" stroke="#d4f4fa" stroke-width="4"/>',String(region.npcs)+' NPC · '+String(region.residents)+' người chơi');
 svg+=lot('trade','Chợ & logistics',615,236,'#a58565',iso(586,230,44,37,22,'#e6ad72')+iso(630,215,35,35,18,'#d8cf83')+iso(620,260,18,18,12,'#8bc4dd'), 'Giao thương liên vùng');
 svg+=lot('city','Công viên · Y tế',244,303,'#6b9d70',tree(200,312)+tree(244,299)+tree(285,310)+(project.clinic?iso(252,310,35,29,27,'#e8e5d7'):'')+(project.park?'<ellipse cx="244" cy="325" rx="23" ry="10" fill="#83c9e2"/>':''), 'Cấp '+Number(project.park||0)+' / '+Number(project.clinic||0));
 svg+=lot('city','Thư viện',476,303,'#71849d',iso(465,309,55,42,project.library?39:16,project.library?'#c8b6e8':'#8c9aa9'), 'Cấp '+Number(project.library||0));
 return svg+'</svg>';
}
const fold=s=>String(s??'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
const aliases={saigon:'sai gon tphcm tp hcm ho chi minh hcm'};
function directory(v,{selected,zone='all',regionSearch=''}){
 const query=fold(regionSearch);
 const list=v.regions.filter(region=>(zone==='all'||region.zone===zone)&&
   fold(region.name+' '+region.code+' '+(aliases[region.code]||'')).includes(query));
 const items=list.map(region=>'<button type="button" data-region="'+esc(region.code)+'" aria-pressed="'+(region.code===selected)+'">'+
   '<i aria-hidden="true" style="background:'+colors[region.zone]+'"></i><span>'+esc(region.name)+'</span>'+
   (region.code===v.city?'<small>Nơi cư trú</small>':'')+'</button>').join('');
 return {items:items||'<p class="vn-empty">Thử tên khác hoặc chọn Toàn quốc.</p>',count:list.length+' địa phương'};
}
function filterDirectory(root,v,filters){
 const {items,count}=directory(v,filters);
 root.querySelector('[data-vn-directory]').innerHTML=items;
 root.querySelector('[data-vn-count]').textContent=count;
}
function render(v,{selected,zone='all',regionSearch='',home,btn,cityLife}){
 const regions=v.regions||[],resident=regions.find(r=>r.code===v.city);
 const r=regions.find(x=>x.code===selected)||resident||regions[0];
 if(!r)return '<p>Chưa có dữ liệu bản đồ.</p>';
 const current=r.code===v.city,ws=r.workshop||{},profile=window.CERegions.profile(r.code),style=window.CERegions.style(r.code);
 const progress=cityLife?.progress?.[r.code]??(current?cityLife:null);
 const {items,count}=directory(v,{selected:r.code,zone,regionSearch});
 const preview=profile?'<button type="button" data-city-preview="'+esc(r.code)+'">'+(current?'Mở nhiệm vụ':'Xem nhiệm vụ')+'</button>':'';
 const summary=profile?'<div class="vn-quest-summary"><div><small class="vn-detail-label">Nhiệm vụ địa phương</small><h3>'+esc(profile.title)+'</h3><p>'+([null,'Đã hoàn thành 1/3 chặng','Đã hoàn thành 2/3 chặng','Đã hoàn thành'][progress?.step]||'Ba chặng · Hai phương án')+'</p></div>'+preview+'</div>':'';
 const buy='<form data-action="vn_buy" data-extra="'+esc(JSON.stringify({city:r.code,price:ws.price}))+'"><label>Số lượng<input type="number" name="qty" min="1" max="'+Math.min(10,Number(ws.qty))+'" value="1" required></label><button>Mua từ xưởng địa phương</button></form>';
 const facilities='<div class="vn-kpis"><div><small>Ngân sách</small><b>'+money(r.budget)+'</b></div><div><small>Người chơi</small><b>'+Number(r.residents)+'</b></div><div><small>NPC</small><b>'+Number(r.npcs)+'</b></div><div><small>Doanh nghiệp người chơi</small><b>'+Number(r.companies)+'</b></div></div>';
 const activity=(r.activity||[]).map(a=>'<p class="vn-log">'+esc({produce:'Sản xuất',npc_buy:'NPC mua hàng',player_buy:'Người chơi mua hàng'}[a.kind]||a.kind)+' × '+Number(a.qty)+' · '+money(a.amount)+'</p>').join('');
 return '<section class="vn-hero"><div><h2>Bản đồ Việt Nam</h2><p>'+regions.length+' địa phương · '+regions.reduce((sum,x)=>sum+Number(x.npcs||0),0)+' NPC</p></div>'+
   '<button type="button" class="vn-current" data-view-region="'+esc(v.city)+'">Nơi cư trú <b>'+esc(resident?.name||v.city)+'</b></button></section>'+
   '<section class="vn-layout"><article class="vn-map-panel"><h2>Chọn địa phương</h2><label>Tìm tỉnh, thành<input id="vn-search" type="search" maxlength="80" autocomplete="off" placeholder="Ví dụ Đà Nẵng" value="'+esc(regionSearch)+'"></label>'+
   '<div class="vn-filters" aria-label="Lọc theo miền">'+[['all','Toàn quốc'],...Object.entries(zones)].map(([k,l])=>'<button type="button" data-zone="'+k+'" aria-pressed="'+(zone===k)+'">'+esc(l)+'</button>').join('')+'</div>'+
   '<p class="vn-directory-count" data-vn-count role="status">'+count+'</p><div data-vn-directory class="vn-directory">'+items+'</div>'+
   '<details class="vn-map-detail"'+(window.matchMedia('(max-width:700px)').matches?'':' open')+'><summary>Sơ đồ vị trí</summary>'+map(regions,r.code,v.city,zone)+'<p class="vn-note">Điểm đại diện gần đúng. Vòng trắng nét đứt đánh dấu nơi cư trú.</p></details></article>'+
   '<article class="vn-city-panel" style="--local-accent:'+style.accent+'"><header class="vn-local-header"><div><p class="vn-detail-label">'+esc(zones[r.zone])+' · '+(current?'Nơi cư trú':esc(style.name))+'</p>'+
   '<h2 tabindex="-1" id="vn-region-heading">'+esc(r.name)+'</h2><p>'+esc(r.theme)+'</p></div>'+(current?'':btn('Chuyển cư trú · CE$10','city_move',{city:r.code}))+'</header>'+
   summary+(window.CEVisual?window.CEVisual.controls():'')+scene(r,current,home)+facilities+
   '<div class="vn-data-grid"><section id="vn-workshop"><h3>Xưởng '+esc(kinds[r.sector])+'</h3><p>'+esc(ws.name)+' · '+money(ws.price)+' / đơn vị · '+Number(ws.qty)+'/'+Number(ws.capacity)+' tồn kho</p><p>Quỹ vận hành '+money(ws.capital)+'</p>'+(current&&ws.qty>0?buy:current?'<p>Chưa có hàng. Xưởng sản xuất mỗi ngày game.</p>':'<p>Cư dân địa phương có thể mua hàng tại xưởng.</p>')+'</section>'+
   '<section><h3>Hoạt động gần đây</h3>'+(activity||'<p>Chưa có hoạt động.</p>')+'</section></div></article></section>';
}
return {render,map,scene,filterDirectory};
})();
