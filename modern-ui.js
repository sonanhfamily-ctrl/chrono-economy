'use strict';
window.CEUI=(()=>{
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'CE$ '+Number((Number(n)||0)/100).toLocaleString('vi-VN',{maximumFractionDigits:2});
const num=n=>Number(n||0).toLocaleString('vi-VN');
const icons={dashboard:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',world:'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15',city:'M3 21h18 M5 21V9h6v12 M11 21V3h8v18 M14 7h2 M14 11h2 M14 15h2',society:'M16 21v-3a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v3 M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 3a4 4 0 0 1 0 8 M18 15a4 4 0 0 1 3 4v2',economy:'M3 7h18v14H3z M7 7V3h10v4 M3 12h18 M10 12v3h4v-3',global:'M3 20V4 M3 20h18 M6 15l5-6 4 3 6-7',trade:'M3 7h12v10H3z M15 10h4l3 4v3h-7 M6 20h2 M17 20h2',services:'M3 7l9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4',life:'M12 21S3 15 3 8a5 5 0 0 1 9-2 5 5 0 0 1 9 2c0 7-9 13-9 13z',home:'M3 10l9-7 9 7 M5 9v12h14V9 M9 21v-7h6v7',family:'M12 21S2 15 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 7-10 13-10 13z',friends:'M4 21v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3 M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M19 8v6 M16 11h6',academy:'M2 9l10-5 10 5-10 5z M6 11v6l6 3 6-3v-6',library:'M4 3h6a2 2 0 0 1 2 2v16a3 3 0 0 0-3-3H4z M20 3h-6a2 2 0 0 0-2 2 M12 21a3 3 0 0 1 3-3h5V3',scenarios:'M12 2l-8 12h7l-1 8 10-13h-8z',archive:'M3 3h18v5H3z M5 8v13h14V8 M9 12h6',admin:'M12 2l9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z M8 12l3 3 5-6'};
Object.assign(icons,{
 citylife:'M8 5H5v16h14V5h-3 M9 3h6v4H9z M8 12l2 2 4-4 M8 17h8',
 passport:'M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M12 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M9 17h6',
 arcade:'M7 8h10c2 0 3 2 4 6l1 4c0 2-2 3-4 1l-3-3H9l-3 3c-2 2-4 1-4-1l1-4c1-4 2-6 4-6z M7 11v4 M5 13h4 M16 12h.1 M19 14h.1',
 ledger:'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6 M9 16h3',
 ranking:'M3 21h18 M5 21v-7h4v7 M10 21V4h4v17 M15 21V9h4v12',
 menu:'M4 6h16 M4 12h16 M4 18h16'
});
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round"><path d="'+(icons[k]||icons.dashboard)+'"/></svg>';
const spaces=[
 {id:'dashboard',label:'Trang chủ',icon:'dashboard',items:[['dashboard','Trang chủ']]},
 {id:'world',label:'Việt Nam & Đô thị',icon:'world',items:[['world','Bản đồ 34 tỉnh'],['passport','Hộ chiếu 34 tỉnh'],['citylife','Nhiệm vụ địa phương'],['city','Hội đồng & Công ích'],['society','Cư dân NPC']]},
 {id:'economy',label:'Kinh tế & Tài chính',icon:'economy',items:[['economy','Ngân hàng & Xưởng'],['trade','Giao thương'],['global','Đầu tư'],['services','Dịch vụ'],['ledger','Sổ giao dịch']]},
 {id:'home',label:'Nhà & Cuộc sống',icon:'home',items:[['home','Nhà ở 3D'],['life','Nhu cầu & Biến cố'],['family','Gia đình'],['friends','Bạn bè']]},
 {id:'academy',label:'Học viện & Sự nghiệp',icon:'academy',items:[['academy','Thi chứng chỉ & Việc'],['library','Thư viện & Luyện thi'],['scenarios','Cánh bướm']]},
 {id:'arcade',label:'Giải trí & Xếp hạng',icon:'arcade',items:[['arcade','Khu Giải Trí'],['ranking','Bảng xếp hạng'],['archive','Dữ liệu cũ']]},
 {id:'admin',label:'Quản trị',icon:'admin',adminOnly:true,items:[['admin','Giám sát quản trị']]}
];
const groups=spaces.map(s=>[s.label,s.items]);
const names=Object.fromEntries(spaces.flatMap(s=>s.items));
const title=(key,admin)=>Object.hasOwn(names,key)&&(key!=='admin'||admin)?names[key]:'';
const spaceOf=key=>spaces.find(s=>s.items.some(([k])=>k===key))||spaces[0];
const shortcuts=[['dashboard','Trang chủ'],['world','Việt Nam'],['economy','Kinh tế'],['arcade','Giải trí']];
function mobileNav(){
 return shortcuts.map(([key,label])=>'<button type="button" data-tab="'+key+'" data-space="'+key+'">'+icon(key)+'<span>'+label+'</span></button>').join('')+
  '<button type="button" id="menuToggle" aria-haspopup="dialog" aria-controls="mobileMenu" aria-expanded="false">'+icon('menu')+'<span>Menu</span></button>';
}
function nav(tab,admin){
 const active=spaceOf(tab).id;
 const primary=spaces.filter(s=>!s.adminOnly);
 const system=admin?spaces.filter(s=>s.adminOnly):[];
 const renderBtn=s=>'<button type="button" data-tab="'+s.id+'" data-space="'+s.id+'" '+(active===s.id?'aria-current="page"':'')+'>'+icon(s.icon)+'<span>'+esc(s.label)+'</span>'+(s.items.length>1?'<small class="ce-nav-subcount">'+s.items.length+'</small>':'')+'</button>';
 return '<section class="nav-group"><small>Không gian</small>'+primary.map(renderBtn).join('')+'</section>'+
  (system.length?'<section class="nav-group"><small>Hệ thống</small>'+system.map(renderBtn).join('')+'</section>':'');
}
function subnav(tab,admin){
 const space=spaceOf(tab);
 if(!space||(space.adminOnly&&!admin)||space.items.length<=1)return '';
 return space.items.filter(([k])=>k!=='admin'||admin).map(([k,label])=>
  '<button type="button" data-tab="'+k+'" '+(tab===k?'aria-current="page"':'')+'>'+icon(k)+'<span>'+esc(label)+'</span></button>'
 ).join('');
}
function mobileTabs(tab,admin){
 return spaces.filter(s=>!s.adminOnly||admin).map(s=>
  '<section class="nav-group"><small>'+esc(s.label)+'</small>'+
  s.items.filter(([k])=>k!=='admin'||admin).map(([k,v])=>'<button type="button" data-tab="'+k+'" '+(tab===k?'aria-current="page"':'')+'>'+icon(k)+'<span>'+esc(v)+'</span></button>').join('')+
  '</section>'
 ).join('');
}
const jump=(k,label,primary=false)=>'<button type="button" class="ce-jump'+(primary?' ce320-primary':'')+'" data-tab="'+k+'">'+icon(k)+'<span>'+esc(label)+'</span><span aria-hidden="true">›</span></button>';
const metric=(k,label,value,foot)=>'<div class="metric"><div class="metric-label">'+icon(k)+esc(label)+'</div><strong>'+esc(value)+'</strong><small>'+esc(foot)+'</small></div>';
const labels={hunger:'No bụng',energy:'Năng lượng',fun:'Giải trí',social:'Xã hội',health:'Sức khỏe',hygiene:'Vệ sinh'};
function needs(l){return l?Object.entries(labels).map(([k,v])=>{let n=Math.max(0,Math.min(100,Math.round(Number(l[k])||0)));return '<div class="need"><div><span>'+v+'</span><b>'+n+'%</b></div><progress max="100" value="'+n+'" class="'+(n<30?'low':n<60?'mid':'')+'"></progress></div>'}).join(''):'<p class="muted">Chưa khởi tạo chỉ số.</p>'}
function dashboard({state,base,city,g,society,vietnam,btn}){
const regions=vietnam.regions||[],local=regions.find(r=>r.code===vietnam.city),assets=g.assets||[],portfolio=assets.reduce((s,x)=>s+Number(x.owned||0)*Number(x.price||0),0);
return '<div class="page-heading"><div><small>VIETNAM LIVING WORLD</small><h2>Xin chào, '+esc(state.player.name)+'</h2><p>'+esc(local?.name||vietnam.city)+' · Ngày '+(Number(state.game_day)+1)+'</p></div><span class="status-chip"><i></i> Dữ liệu máy chủ</span></div><section class="metric-grid">'+metric('economy','Tiền mặt',money(state.cash),'Ví cá nhân')+metric('global','Danh mục đầu tư',money(portfolio),'Theo giá mô phỏng')+metric('city','Ngân sách địa phương',money(local?.budget),'Ngân sách công')+metric('academy','Chứng chỉ',num((state.skills||[]).length),'Chuyên ngành đã đạt')+'</section><div class="dash-layout"><article class="scene-card"><div class="section-head"><div><small>ĐÔ THỊ CỦA BẠN</small><h2>'+esc(local?.name||'Thành phố')+'</h2></div>'+jump('world','Khám phá')+'</div>'+(local?window.CEWorld.scene(local,true,state.home):'')+'<div class="scene-stats"><span>'+num(local?.npcs)+' NPC</span><span>'+num(local?.companies)+' doanh nghiệp</span><span>'+num(local?.workshop?.qty)+' hàng trong xưởng</span></div></article><article><div class="section-head"><h2>Trạng thái nhân vật</h2>'+jump('life','Chi tiết')+'</div><div class="need-grid">'+needs(base.life)+'</div><div class="quick-actions">'+btn('Ăn','eat')+btn('Ngủ','rest')+btn('Cập nhật','life_refresh')+'</div></article></div><section class="dash-layout lower"><article><div class="section-head"><h2>Thị trường hôm nay</h2>'+jump('global','Giao dịch')+'</div>'+assets.map(a=>{const pct=a.previous>0?(Number(a.price)/Number(a.previous)-1)*100:0;return '<div class="ticker"><span><b>'+esc(a.code)+'</b><small>'+esc(a.name)+'</small></span><b>'+money(a.price)+'</b><span class="'+(pct<0?'down':'up')+'">'+(pct>0?'+':'')+pct.toFixed(2)+'%</span></div>'}).join('')+'</article><article><h2>Khám phá & học tập</h2><div class="mini-grid">'+metric('world','Địa phương',num(regions.length),'Tỉnh, thành')+metric('society','Cư dân',num(society.citizens.length),'NPC mô phỏng')+metric('library','Bài học',num(society.lessons.length),'Trong thư viện')+metric('scenarios','Cánh bướm',num(society.scenarios.length),'Kịch bản')+'</div><div class="jump-list">'+jump('library','Học một bài mới')+jump('scenarios','Xem biến cố')+jump('economy','Quản lý kinh doanh')+'</div></article></section>';
}
function safeLink(url,label){try{const u=new URL(url);if(u.protocol!=='https:')return '';return '<a target="_blank" rel="noopener noreferrer" href="'+esc(u.href)+'">'+esc(label)+'</a>'}catch{return ''}}
function lesson(l,academic){const imported=(academic?.lesson_titles||[]).some(x=>x.track===l.track&&x.title===l.title);const body=String(l.body||'');const match=body.match(/https?:\/\/[^\s]+$/);const content=match?body.slice(0,match.index).replace(/(?:Nguồn|Học liệu tham khảo):\s*$/,'').trim():body;
return '<details class="lesson"><summary><span class="lesson-symbol">'+icon('library')+'</span><span><small>'+esc(l.tier)+(imported?' · Việt Nam 2026':'')+'</small><b>'+esc(l.title)+'</b></span><span class="expand-mark">+</span></summary><div class="lesson-body"><p>'+esc(content)+'</p>'+(match?safeLink(match[0],'Đọc nguồn tham khảo ↗'):'')+'</div></details>'}
return {nav,subnav,mobileTabs,mobileNav,spaceOf,spaces,title,dashboard,needs,lesson,safeLink,icon,jump,groups};
})();
