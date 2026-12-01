'use strict';
// Pure SVG renderer: decorative motion only; all economic actions remain server-authoritative.
window.CEVisual=(()=>{
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=x=>'CE$ '+(Number(x||0)/100).toLocaleString('vi-VN',{maximumFractionDigits:2});
let clock=12,mode='auto',motion=true;
try{mode=localStorage.getItem('ce3.scene.mode')||'auto';motion=localStorage.getItem('ce3.scene.motion')!=='off'&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches}catch{}
function setClock(value){const t=new Date(value);if(!isNaN(t))clock=(t.getUTCHours()+7)%24}
function setMode(v){if(['auto','day','night'].includes(v)){mode=v;try{localStorage.setItem('ce3.scene.mode',v)}catch{}}}
function toggleMotion(){motion=!motion;try{localStorage.setItem('ce3.scene.motion',motion?'on':'off')}catch{}}
function controls(){return '<div class="ce3-scene-controls"><span>Góc nhìn đô thị</span>'+[['auto','Tự động'],['day','Ngày'],['night','Đêm']].map(([k,v])=>'<button type="button" data-scene-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+v+'</button>').join('')+'<button type="button" data-scene-motion aria-pressed="'+motion+'">'+(motion?'Ⅱ Hiệu ứng':'▶ Hiệu ứng')+'</button></div>'}
function svgScene(r,here,home){
const night=mode==='night'||mode==='auto'&&(clock<6||clock>=18),id='ce3-'+String(r.code||'city').replace(/[^a-z0-9]/g,'');
const P=(x,y,z=0)=>[480+(x-y)*39,105+(x+y)*19-z];const pt=p=>p.map(n=>n.toFixed(1)).join(',');
const poly=(p,c,extra='')=>'<polygon points="'+p.map(pt).join(' ')+'" fill="'+c+'" '+extra+'/>';
const plane=(x,y,w,d,c)=>poly([P(x,y),P(x+w,y),P(x+w,y+d),P(x,y+d)],c);
const line=(a,b,c,w=1,extra='')=>'<path d="M'+pt(a)+' L'+pt(b)+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" '+extra+'/>';
const box=(x,y,w,d,h,roof,left,right,windows=true)=>{
let a=P(x,y,h),b=P(x+w,y,h),c=P(x+w,y+d,h),e=P(x,y+d,h);
let s=plane(x+.09,y+.09,w+.14,d+.14,'#112d3930')+poly([e,c,P(x+w,y+d),P(x,y+d)],left)+poly([b,c,P(x+w,y+d),P(x+w,y)],right)+poly([a,b,c,e],roof,'stroke="#ffffff35"');
if(windows)for(let k=12;k<h-5;k+=15){for(let i=.23;i<w-.1;i+=.43)s+=poly([P(x+i,y+d,k),P(x+i+.22,y+d,k),P(x+i+.22,y+d,k+7),P(x+i,y+d,k+7)],night?'#ffd68a':'#98dce8');for(let j=.22;j<d-.1;j+=.43)s+=poly([P(x+w,y+j,k),P(x+w,y+j+.22,k),P(x+w,y+j+.22,k+7),P(x+w,y+j,k+7)],night?'#ffc16d':'#72b9cf')}
return s};
const tree=(x,y)=>{let [a,b]=P(x,y);return '<ellipse cx="'+a+'" cy="'+b+'" rx="12" ry="5" fill="#153d3740"/><path d="M'+a+' '+b+'v-17" stroke="#8b6448" stroke-width="4"/><circle cx="'+a+'" cy="'+(b-22)+'" r="12" fill="'+(night?'#276858':'#48a36e')+'"/><circle cx="'+(a-4)+'" cy="'+(b-26)+'" r="7" fill="'+(night?'#40836a':'#8ed18a')+'"/>'};
const label=(x,y,title,sub)=>{let [a,b]=P(x,y);return '<g pointer-events="none"><rect x="'+(a-73)+'" y="'+(b+5)+'" width="146" height="35" rx="9" fill="#10263d" fill-opacity=".94" stroke="#b2e6d455"/><text x="'+a+'" y="'+(b+19)+'" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">'+esc(title)+'</text><text x="'+a+'" y="'+(b+32)+'" text-anchor="middle" fill="#b8d8e0" font-size="10">'+esc(sub)+'</text></g>'};
const lot=(key,x,y,w,d,title,sub,art)=>'<g class="vn-lot ce3-lot" role="button" tabindex="0" data-world-tab="'+key+'" aria-label="'+esc(title)+'"><title>'+esc(title)+'</title>'+plane(x,y,w,d,night?'#3c665c':'#91bd8c')+art+label(x+w/2,y+d+.1,title,sub)+'</g>';
let s='<svg class="vn-scene ce3-city '+(motion?'':'ce3-still')+'" viewBox="0 0 960 610" role="group" aria-label="Đô thị mô phỏng tương tác"><defs><linearGradient id="'+id+'-sky" x2="0" y2="1"><stop stop-color="'+(night?'#0a1635':'#b8e8f5')+'"/><stop offset="1" stop-color="'+(night?'#31485d':'#f0e7b9')+'"/></linearGradient><linearGradient id="'+id+'-water" x2="1" y2="1"><stop stop-color="'+(night?'#17394f':'#78c8dd')+'"/><stop offset="1" stop-color="'+(night?'#234c65':'#b8e6e4')+'"/></linearGradient><filter id="'+id+'-shadow"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-opacity=".18"/></filter></defs><rect width="960" height="610" rx="20" fill="url(#'+id+'-sky)"/><circle cx="810" cy="75" r="32" fill="'+(night?'#d6e4f4':'#fff1b0')+'"/>';
for(let i=0;i<7;i++){const x=45+i*140,h=50+(i*37)%80;s+='<path d="M'+(x-100)+' 180 Q'+x+' '+(180-h)+' '+(x+100)+' 180Z" fill="'+(night?'#253e55':'#9cc3ad')+'" opacity=".7"/>'}
if(night)for(let i=0;i<24;i++)s+='<circle cx="'+(30+(i*137)%900)+'" cy="'+(15+(i*31)%100)+'" r="1.6" fill="#fff" opacity=".7"/>';
else s+='<g class="ce3-cloud" fill="#ffffffba"><ellipse cx="175" cy="55" rx="49" ry="13"/><ellipse cx="160" cy="45" rx="23" ry="17"/><ellipse cx="195" cy="44" rx="30" ry="20"/></g>';
s+='<g filter="url(#'+id+'-shadow)">'+plane(-.4,-.4,10.8,10.8,night?'#36594e':'#b1d19c')+poly([P(-.4,10.4),P(10.4,10.4),P(10.4,10.4,-20),P(-.4,10.4,-20)],'#5d8271')+poly([P(10.4,-.4),P(10.4,10.4),P(10.4,10.4,-20),P(10.4,-.4,-20)],'#426b62')+'</g>';
// Roads and river are decorative, not real route distances.
s+=plane(3.15,0,.75,10,'#526576')+plane(6.35,0,.7,10,'#526576')+plane(0,3.15,10,.75,'#526576')+plane(0,6.35,10,.7,'#526576');
for(const k of [3.52,6.7])s+=line(P(k,0),P(k,10),'#f8eac3',1.4,'stroke-dasharray="7 8"')+line(P(0,k),P(10,k),'#f8eac3',1.4,'stroke-dasharray="7 8"');
s+=plane(0,9.15,10,.85,'url(#'+id+'-water)');for(let i=0;i<7;i++)s+=line(P(i*1.4,9.5),P(i*1.4+.7,9.5),'#e0f8fa',1,'opacity=".55"');
const theme=r.sector==='food'?'#d7b06d':r.sector==='wood'?'#b68c60':'#8ebfd8';
const buildings=r.buildings||{};
s+=lot('city',0,0,3,3,'Tòa thị chính','Ngân sách',box(.6,.5,1.9,1.8,78,'#e3e8e5','#b4c7cf','#7d98b0')+box(1.23,1.05,.55,.55,100,'#ffd28c','#b4c7cf','#7d98b0',false)+tree(.3,2.6)+tree(2.7,2.6));
s+=lot('academy',4,0,2.2,3,'Học viện','10 chuyên ngành',box(4.15,.5,1.7,1.6,62,'#dec5f0','#b6a5d1','#8c8dbb')+box(4.4,2.3,1.4,.45,23,'#f1d2a1','#d7b68d','#ab906e',false)+tree(5.95,2.8));
s+=lot('regional',7.2,0,2.8,3,'Xưởng sản xuất',String(r.workshop?.qty??0)+' hàng',box(7.35,.35,2.2,1.65,34,theme,'#b4a28a','#788b96')+box(9.25,.2,.24,.28,75,'#b8c6d0','#a2a9ac','#71818e',false)+box(8.1,2.15,1.1,.45,15,'#84c9d2','#71a0a8','#51747f',false));
s+=lot('home',0,4,3,2.2,'Khu dân cư',here?'Nhà của bạn':'Nhà ở',box(.25,4.15,1.1,.85,here&&home==='house'?48:30,'#e6a67d','#e0c4a6','#b48c77')+box(1.65,4.4,.8,1.15,51,'#e6c88c','#dccdb2','#b09a7c')+tree(.4,5.9)+tree(2.65,5.9));
let fountain=P(5.08,5.05);s+=lot('society',4,4,2.2,2.2,'Quảng trường',String(r.npcs||0)+' NPC','<ellipse cx="'+fountain[0]+'" cy="'+fountain[1]+'" rx="34" ry="17" fill="#81c5d9" stroke="#e1f6f3" stroke-width="4"/><path d="M'+fountain[0]+' '+fountain[1]+' q-16 -34 0 -28 q16 -6 0 28" stroke="#e6ffff" stroke-width="3" fill="none"/>'+tree(4.3,4.3)+tree(5.9,5.9));
s+=lot('trade',7.2,4,2.8,2.2,'Chợ & logistics','Giao thương',box(7.4,4.2,1.05,1.1,25,'#edb86f','#e6d1a2','#b3946e')+box(8.7,4.4,.95,1.25,38,'#e69a7d','#e4b5a1','#a87b70')+tree(7.4,5.9));
s+=lot('city',0,7.15,3,1.85,'Công viên','Cấp '+Number(buildings.park||0),tree(.35,7.5)+tree(1.1,8.5)+tree(2.5,7.5)+tree(2.7,8.6)+plane(.8,7.8,1.4,.5,'#d9d7ae'));
s+=lot('city',4,7.15,2.2,1.85,'Thư viện','Cấp '+Number(buildings.library||0),box(4.25,7.35,1.7,1.2,buildings.library?48:24,'#c4b6e8','#d1c6e1','#9289b3')+tree(4.15,8.8));
s+=lot('city',7.2,7.15,2.8,1.85,'Trạm y tế','Cấp '+Number(buildings.clinic||0),box(7.5,7.4,1.85,1.1,buildings.clinic?45:22,'#f2f1de','#d9e4df','#94b8b5')+tree(9.7,8.6));
const car=(x,y,dx,dy,color,delay)=>{let a=P(x,y),b=P(x+dx,y+dy);return '<g pointer-events="none"><g><rect x="-8" y="-4" width="16" height="8" rx="3" fill="'+color+'" stroke="#243d50" stroke-width="1"/><rect x="-3" y="-3" width="7" height="5" rx="1" fill="#d6eef4"/>'+ (motion?'<animateMotion path="M'+pt(a)+' L'+pt(b)+'" dur="9s" begin="'+delay+'s" repeatCount="indefinite"/>':'<animateMotion path="M'+pt(a)+' L'+pt(a)+'" dur="1s" fill="freeze"/>')+'</g></g>'};
s+=car(3.5,.15,0,9,'#f4bd55',0)+car(.2,6.7,9.4,0,'#e97870',-4)+car(6.7,9,0,-8.8,'#e6f0f4',-2);
return s+'<g pointer-events="none"><rect x="22" y="20" width="238" height="52" rx="12" fill="#10263de8"/><text x="36" y="40" fill="#a9e8dc" font-size="11" letter-spacing="2">VIRTUAL SOCIETY</text><text x="36" y="60" fill="white" font-weight="bold" font-size="17">'+esc(r.name)+'</text></g></svg>'}
function scene(r,here,home){const svg=svgScene(r,here,home);return window.CE3D?window.CE3D.markup(r,here,home,svg):svg}
function spark(hist){const v=(hist||[]).map(x=>Number(x.price)).filter(Number.isFinite);if(v.length<2)return '<span class="muted">—</span>';const lo=Math.min(...v),hi=Math.max(...v);return '<svg viewBox="0 0 110 32" class="ce3-spark" aria-label="Lịch sử giá"><polyline points="'+v.map((n,i)=>(i*108/(v.length-1)+1).toFixed(1)+','+(29-(n-lo)*26/Math.max(1,hi-lo)).toFixed(1)).join(' ')+'" stroke="'+(v.at(-1)>=v[0]?'#2fd9a3':'#fb8794')+'" stroke-width="2" fill="none"/></svg>'}
function dashboard({state,base,city,g,society,vietnam,btn,ranking}){
const r=vietnam.regions.find(x=>x.code===vietnam.city),assets=g.assets||[],total=assets.reduce((a,x)=>a+Number(x.price)*Number(x.owned||0),0),me=ranking?.rows?.find(x=>x.mine);
const k=(ico,label,value,sub)=>'<div class="ce3-kpi"><span class="ce3-kpi-icon">'+window.CEUI.icon(ico)+'</span><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong><span>'+esc(sub)+'</span></div>';
const jump=window.CEUI.jump;
const hero='<section class="ce40-hero"><div><span class="ce40-hero-location">'+window.CEUI.icon('city')+
esc(r?.name||vietnam.city)+'</span><h2>Chào, '+esc(state.player.name)+'</h2><p>Ngày '+(Number(state.game_day)+1)+' trong thành phố</p>'+
'<div class="ce40-hero-actions">'+jump('world','Mở bản đồ')+jump('arcade','Khu Giải Trí')+jump('ledger','Giao dịch')+'</div></div>'+
'<span class="status-chip"><i></i> Máy chủ</span></section>';
return hero+'<div class="ce3-kpis">'+k('economy','Tiền mặt',money(state.cash),'Ví cá nhân')+k('global','Đầu tư',money(total),'Giá trị hiện tại')+k('city','Ngân sách',money(r?.budget),'Địa phương')+k('ranking','Xếp hạng',me?'#'+me.wealth_rank:'—','Tài sản tài chính')+'</div><div class="ce3-main-grid"><article class="ce3-city-card"><div class="section-head"><h2>Thành phố đang sống</h2>'+jump('world','Toàn quốc')+'</div>'+controls()+(r?scene(r,true,state.home):'')+'<div class="ce3-city-meta"><span>👥 '+Number(r?.npcs||0)+' NPC</span><span>🏢 '+Number(r?.companies||0)+' doanh nghiệp</span><span>📦 '+Number(r?.workshop?.qty||0)+' hàng hóa</span></div></article><article class="ce3-player"><div class="ce3-profile"><span class="ce3-avatar">'+esc(state.player.name.slice(0,1).toUpperCase())+'</span><div><h2>'+esc(state.player.name)+'</h2><small>Uy tín '+Number(society.reputation||0)+'/100</small></div></div><div class="need-grid">'+window.CEUI.needs(base.life)+'</div><div class="quick-actions">'+btn('Ăn','eat')+btn('Ngủ','rest')+btn('Làm mới','life_refresh')+'</div>'+'<div class="ce43-personal-links">'+jump('life','Đời sống')+jump('home','Nhà ở 3D')+jump('citylife','Thành phố sống')+'</div>'+'</article></div><div class="ce3-bottom-grid"><article><div class="section-head"><h2>Thị trường</h2>'+jump('global','Đầu tư')+'</div>'+assets.map(x=>'<div class="ce3-ticker"><div><b>'+esc(x.code)+'</b><small>'+esc(x.name)+'</small></div>'+spark(x.history)+'<b>'+money(x.price)+'</b><span class="'+(x.price<x.previous?'down':'up')+'">'+(x.previous?((x.price/x.previous-1)*100).toFixed(2):'0.00')+'%</span></div>').join('')+'</article><article><h2>Khám phá thế giới</h2><div class="ce3-tiles">'+[['world','34 địa phương','Bản đồ Việt Nam'],['society',society.citizens.length+' NPC','Cư dân'],['academy',(state.skills||[]).length+'/10 ngành','Học viện'],['library',society.lessons.length+' bài','Thư viện'],['scenarios',society.scenarios.length+' kịch bản','Cánh bướm'],['ranking',String(ranking?.total||0)+' người chơi','Xếp hạng']].map(([key,n,t])=>'<button data-tab="'+key+'">'+window.CEUI.icon(key)+'<b>'+esc(n)+'</b><small>'+esc(t)+'</small></button>').join('')+'</div></article></div>'
}
return {scene,controls,setClock,setMode,toggleMotion,dashboard,spark};
})();