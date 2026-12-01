'use strict';
const $=id=>document.getElementById(id), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), cash=n=>'CE$ '+(Number(n||0)/100).toLocaleString('vi-VN',{minimumFractionDigits:2}), show=(id,b)=>$(id).hidden=!b, fd=f=>Object.fromEntries(new FormData(f)), tracks={finance:'Tài chính',tech:'Công nghệ',green:'Kinh tế xanh',leadership:'Lãnh đạo',health:'Sức khỏe',policy:'Chính sách',marketing:'Marketing',law:'Pháp chế',manufacturing:'Sản xuất',hospitality:'Du lịch & khách sạn'};
let stopArcade;
let sb,config,session,state,base,city,globalEconomy,adminState,society,vietnam,academic,release29,home34,career36,city39,cityStop=null,cityPreview=null,rankMode='wealth',selectedRegion=null,selectedZone='all',regionSearch='',libraryTrack='finance',districtFilter='all',tab='dashboard',busy=null,pending=null;
let loadVersion=0,noticeTimer;
function notice(message='',error=false,transient=false){
 clearTimeout(noticeTimer);
 $('feedback').dataset.tone=error?'error':'success';
 $('notice').className=error?'error':'';
 show('feedback',Boolean(message));
 $('notice').textContent=message;
 if(transient&&message)noticeTimer=setTimeout(()=>notice(),5000);
}
function startup(message='',retry=false){
 show('startup',Boolean(message));
 $('startupMessage').textContent=message;
 show('retryStartup',retry);
}
function valid(c){try{let u=new URL(c.url);if(u.protocol!=='https:'||u.pathname!=='/'||u.search||u.hash||u.username||u.password)return false;if(c.key.startsWith('sb_publishable_'))return true;return JSON.parse(atob(c.key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'}catch{return false}}
const pk=()=> 'ce24.pending.'+config.url+'.'+session.user.id;
function save(v){pending=v;try{v?localStorage.setItem(pk(),JSON.stringify(v)):localStorage.removeItem(pk())}catch{}show('retry',!!v)}
function arcadeRoute(game){
 if(!session||!config)return null;
 const key='chrono.arcade.active.'+config.url+'.'+session.user.id;
 try{
  if(game===undefined)return sessionStorage.getItem(key);
  if(game)sessionStorage.setItem(key,game);else sessionStorage.removeItem(key);
 }catch{}
 return null;
}
async function connect(c){
 if(!valid(c))throw Error('URL/key không hợp lệ.');
 config={url:new URL(c.url).origin,key:c.key};
 localStorage.setItem('chrono_economy_supabase_cfg_v1',JSON.stringify(config));
 const callback=new URL(location.href);
 const fragment=new URLSearchParams(callback.hash.slice(1));
 const recoveryToken=fragment.get('type')==='recovery'?fragment.get('access_token'):null;
 const callbackError=fragment.get('error_code')||callback.searchParams.get('error_code');
 const resetRequested=callback.searchParams.get('reset')==='1'||fragment.get('type')==='recovery';
 sb=window.supabase.createClient(config.url,config.key);
 show('config',false);
 let initial=true,recovered=false;
 sb.auth.onAuthStateChange((event,s)=>{
  if(event==='PASSWORD_RECOVERY')recovered=true;
  if(initial)return;
  setTimeout(async()=>{
   try{
    if(s?.user?.id!==session?.user?.id)await authChanged(s,event==='PASSWORD_RECOVERY');
    else if(event==='PASSWORD_RECOVERY'&&s)showPassword('recovery');
   }catch(error){notice(error.message,true)}
  },0);
 });
 try{
  const {data,error}=await sb.auth.getSession();
  if(error)throw error;
  const current=data.session;
  const fromRecoveryLink=!!recoveryToken&&current?.access_token===recoveryToken;
  const recovery=!!current&&!callbackError&&(recovered||fromRecoveryLink);
  await authChanged(current,recovery);
  if(!recovery&&(callbackError||resetRequested)){
   notice(callbackError==='otp_expired'
    ? 'Link trong email đã hết hạn hoặc đã được mở. Hãy yêu cầu link đặt lại mới.'
    : 'Trang chưa nhận được phiên đặt lại mật khẩu. Hãy bấm Đặt lại qua email hoặc Quên mật khẩu để gửi link mới.',true);
   history.replaceState(null,'',callback.pathname);
  }
 }finally{
  initial=false;
  if(recovered&&session&&!callbackError&&passwordMode!=='recovery')showPassword('recovery');
 }
}
const mapZones=['all','north','central','south'];
const mapKey=()=> 'chrono.world.view.'+config.url+'.'+session.user.id;
function readMapView(){
 selectedRegion=null;selectedZone='all';regionSearch='';
 if(!session)return;
 try{
  const saved=JSON.parse(sessionStorage.getItem(mapKey()));
  if(typeof saved?.region==='string')selectedRegion=saved.region;
  if(mapZones.includes(saved?.zone))selectedZone=saved.zone;
  if(typeof saved?.search==='string')regionSearch=saved.search.slice(0,80);
 }catch{}
}
function saveMapView(){
 try{sessionStorage.setItem(mapKey(),JSON.stringify({region:selectedRegion,zone:selectedZone,search:regionSearch}));}catch{}
}
function setMapRegion(code){
 if(code===selectedRegion)return;
 selectedRegion=code;selectedZone='all';regionSearch='';
 saveMapView();
}

async function authChanged(s,recovering=false){
 window.CE3D?.dispose();window.CEHome.reset();stopArcade?.();stopArcade=null;
 loadVersion++;busy=null;notice();startup();
 closeMenu();
 $('account').open=false;
 document.body.classList.remove('ce320-in-app','ce32-focus');
 home34=null;career36=null;city39=null;cityStop=null;cityPreview=null;
 passwordMode=null;passwordStatus=null;session=s;
 state=null;base=null;city=null;globalEconomy=null;adminState=null;society=null;vietnam=null;academic=null;release29=null;
 tab=!recovering&&arcadeRoute()?'arcade':'dashboard';
 readMapView();pending=null;show('retry',false);
 show('auth',!s);show('account',Boolean(s));show('skipContent',false);
 for(const id of ['passwordPanel','game','mobileNav','join'])show(id,false);
 const account=$('accountActions');account.replaceChildren();
 if(!s)return;
 const email=document.createElement('p');email.textContent=s.user.email||'Đã đăng nhập';
 const signout=document.createElement('button');signout.type='button';signout.textContent='Đăng xuất';
 signout.onclick=async()=>{
  const {error}=await sb.auth.signOut();
  if(error){notice(error.message,true);return;}
  if(session?.user.id===s.user.id)await authChanged(null);
 };
 const pw=document.createElement('button');pw.type='button';pw.id='accountPassword';pw.textContent='Mật khẩu';
 pw.onclick=()=>{closeAccount();openPassword().catch(error=>notice(error.message,true));};
 const reset=document.createElement('button');reset.type='button';reset.textContent='Đặt lại qua email';
 reset.onclick=()=>{closeAccount();return requestPasswordReset(s.user.email);};
 account.append(email,pw,reset,signout);
 if(window.CEChrono)account.append(window.CEChrono.control());
 try{pending=JSON.parse(localStorage.getItem(pk()));}catch{}
 show('retry',Boolean(pending));
 if(recovering)showPassword('recovery');
 const gameRefresh=refresh();
 const setup=async()=>{
  if(recovering)return;
  await getPasswordStatus(s.user.id);
  if(!pw.isConnected||session?.user.id!==s.user.id)return;
  pw.textContent=passwordStatus?'Đổi mật khẩu':'Tạo mật khẩu';
  if(passwordStatus===false)showPassword('setup');
 };
 await Promise.all([gameRefresh,setup()]);
}

async function refresh(){
 if(!session)return;
 const load=++loadVersion;
 const refreshButton=$('refresh');
 refreshButton.disabled=true;
 refreshButton.textContent='Đang tải…';
 $('content').setAttribute('aria-busy','true');
 if(!state)startup('Đang tải dữ liệu nhân vật…');
 try{
  const required=['ce24_social_state','ce23_state','ce25_state','ce26_state','ce27_state','ce28_state','ce281_academic_state','ce29_state'];
  const optional=['ce26_admin_status','ce34_home_state','ce36_career_state','ce39_city_life_state'];
  const responses=await Promise.all([...required,...optional].map(name=>sb.rpc(name)));
  if(load!==loadVersion)return;
  for(let i=0;i<required.length;i++){
   if(responses[i].error)throw Error(responses[i].error.message);
  }
  const data=responses.map(reply=>reply.data);
  [state,base,city,globalEconomy,society,vietnam,academic,release29,adminState,home34,career36,city39]=data;
  society={...society,citizens:society?.citizens??[],scenarios:society?.scenarios??[]};
  const chosen=vietnam.regions.find(region=>region.code===selectedRegion);
  if(!chosen){selectedRegion=vietnam.city;selectedZone='all';}
  else if(selectedZone!=='all'&&chosen.zone!==selectedZone)selectedZone='all';
  startup();render();
 }catch(error){
  if(load!==loadVersion)return;
  if(!state)startup('Chưa tải được dữ liệu nhân vật.',true);
  throw error;
 }finally{
  if(load===loadVersion){
   refreshButton.disabled=false;
   refreshButton.textContent='Làm mới';
   $('content').removeAttribute('aria-busy');
  }
 }
}

function waitingOn(button,label='Đang gửi…'){
 if(!button)return ()=>{};
 const original=Array.from(button.childNodes),wasDisabled=button.disabled;
 button.disabled=true;button.setAttribute('aria-busy','true');button.textContent=label;
 return ()=>{
  if(!button.isConnected)return;
  button.replaceChildren(...original);button.disabled=wasDisabled;button.removeAttribute('aria-busy');
 };
}
async function action(a,p={},retry=false,button=null){
 if(!session||busy)return;
 if(pending&&!retry){notice('Hãy thử lại giao dịch chưa rõ kết quả trước.',true);return;}
 const req=retry?pending:{p_request:crypto.randomUUID(),p_action:a,p_payload:p};
 if(!req?.p_request||!req?.p_action){if(retry)save(null);return;}
 busy=req;save(req);
 if(!retry)show('retry',false);
 const restore=waitingOn(button);
 try{
  const {data:result,error}=await sb.rpc('ce23_action',req);
  if(busy!==req)return;
  if(error){
   if(/^(P0001|22|23|42)/.test(error.code||''))save(null);
   notice(error.message+(pending?' · Có thể thử lại cùng mã.':''),true);return;
  }
  save(null);
  if(['city_life_quest','city_move'].includes(req.p_action))cityStop=null;
  if(req.p_action==='city_move')cityPreview=null;
  if(req.p_action==='sl_home_position')window.CEHome.clearDraft();
  const message=req.p_action==='city_life_quest'?(result?.step===3?'Đã hoàn thành nhiệm vụ địa phương.':'Đã lưu tiến độ nhiệm vụ.'):
    req.p_action==='career_task'?'Hoàn thành công việc. Đã nhận '+cash(result?.paid)+'.':
    req.p_action==='join'?'Đã tạo nhân vật.':'Máy chủ đã xác nhận giao dịch.';
  notice(message,false,true);
  await refresh();
  if(req.p_action==='city_life_quest'&&tab==='citylife')$('city-life-heading')?.focus({preventScroll:true});
 }catch(error){
  if(busy===req)notice('Chưa xác nhận được kết quả. '+error.message+(pending?' · Có thể thử lại cùng mã.':''),true);
 }finally{
  if(busy===req){busy=null;show('retry',Boolean(pending));}
  restore();
 }
}
const btn=(label,a,p={},off=false)=>'<button type="button" data-act="'+esc(a)+'" data-p="'+esc(JSON.stringify(p))+'" '+(off?'disabled':'')+'>'+esc(label)+'</button>', card=(t,b)=>'<article><h2>'+esc(t)+'</h2>'+b+'</article>', row=(a,b)=>'<div class="row"><span>'+a+'</span><span>'+b+'</span></div>', list=(a,f)=>a?.length?a.map(f).join(''):'<p>Chưa có dữ liệu.</p>', passed=t=>Date.parse(t)<=Date.parse(state.server_time);
function careerPanel(){
 if(!Array.isArray(career36?.tasks))return '';
 const completed=new Map(career36.completed.map(entry=>[entry.track,entry]));
 const levels=new Map(state.skills.map(entry=>[entry.track,Number(entry.level)]));
 const resting=Date.parse(base.life?.resting_until)>Date.parse(state.server_time);
 const earnings=career36.completed.reduce((sum,entry)=>sum+Number(entry.pay),0);
 const cards=career36.tasks.map(task=>{
  const paid=completed.get(task.track);
  const done=paid?.code===task.code;
  const status=done?'Đã nhận '+cash(paid.pay):paid?'Đã nhận thu nhập ngành này hôm nay':
   (levels.get(task.track)||0)<task.level?'Chưa đủ cấp chứng chỉ':
   resting?'Nhân vật đang nghỉ ngơi':Number(base.life?.energy)<task.energy?'Chưa đủ năng lượng':'';
  const form=status?'<p><small>'+esc(status)+'</small></p>':
   '<form data-action="career_task" data-extra="'+esc(JSON.stringify({code:task.code}))+'"><fieldset><legend>'+esc(task.scenario)+'</legend>'+
   task.options.map((option,index)=>'<label><input type="radio" name="choice" value="'+index+'" required> '+esc(option)+'</label>').join('')+
   '</fieldset><button type="submit">Nộp phương án</button></form>';
  return '<section class="ce36-task"><p><small>'+esc(tracks[task.track])+' · Chứng chỉ cấp '+Number(task.level)+'</small></p>'+
   '<h3>'+esc(task.title)+'</h3><p>'+cash(task.pay)+' · Tốn '+Number(task.energy)+' năng lượng</p>'+form+'</section>';
 }).join('');
 return card('Việc làm chuyên môn','<p>Chứng chỉ Học viện mở nhiệm vụ theo ngành. Mỗi ngành trả thưởng một lần mỗi ngày game. Nếu chưa đạt, bạn có thể thử lại.</p>'+
  '<p>Thu nhập chuyên môn hôm nay <b>'+cash(earnings)+'</b></p><div class="grid">'+cards+'</div>');
}
function renderShell(){
 const player=Boolean(state.player);
 for(const id of ['game','mobileNav','skipContent'])show(id,player);
 show('join',!player);
 document.body.classList.toggle('ce320-in-app',player);
 if(!player)return;
 const admin=Boolean(adminState?.authorized);
 if($('tabs').dataset.admin!==String(admin)){
  const navigation=window.CEUI.nav(tab,admin);
  $('tabs').innerHTML=navigation;$('mobileTabs').innerHTML=navigation;
  $('tabs').dataset.admin=String(admin);
 }
 for(const container of [$('tabs'),$('mobileTabs'),$('mobileNav')]){
  for(const button of container.querySelectorAll('[data-tab]')){
   if(button.dataset.tab===tab)button.setAttribute('aria-current','page');
   else button.removeAttribute('aria-current');
  }
 }
 $('menuToggle').classList.toggle('ce320-menu-active',!$('mobileNav').querySelector('[aria-current="page"]'));
 $('game').dataset.view=tab;
 $('pageTitle').textContent=window.CEUI.title(tab,admin);
 $('balance').textContent=cash(state.cash);
 $('clock').textContent='Ngày '+(Number(state.game_day)+1)+' · Mùa '+(['Xuân','Hạ','Thu','Đông'][Number(base.season)-1]||'—');
}
function render(){
 stopArcade?.();stopArcade=null;
 if(tab!=='arcade')arcadeRoute(null);
 document.body.classList.remove('ce32-focus');
 window.CE3D?.dispose();window.CEHome.dispose();
 if(!window.CEUI.title(tab,adminState?.authorized))tab='dashboard';
 renderShell();
 if(!state.player)return;
 window.CEVisual.setClock(state.server_time);window.CE3D?.setClock(state.server_time);
 let h='',home=state.homes.find(x=>x.code===state.home),hh=state.household||{},installed=state.installed||[];
if(tab==='ranking'){
const modes={wealth:'Tài sản tài chính ròng',education:'Tổng cấp chứng chỉ',reputation:'Uy tín',companies:'Số doanh nghiệp'};
const rows=(release29.ranking.rows||[]).slice().sort((a,b)=>a[rankMode+'_rank']-b[rankMode+'_rank']);
const mine=rows.find(x=>x.mine);
h=card('Bảng xếp hạng người chơi','<div class="metric-grid"><div class="metric"><small>Người chơi</small><strong>'+Number(release29.ranking.total)+'</strong></div><div class="metric"><small>Hạng của bạn</small><strong>'+ (mine?'#'+Number(mine[rankMode+'_rank']):'—')+'</strong></div></div><label>Tiêu chí<select id="rankMode">'+Object.entries(modes).map(([k,v])=>'<option value="'+k+'" '+(rankMode===k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label><small>Tài sản tài chính ròng = tiền mặt + tiết kiệm + giá trị đầu tư − nợ. Không tính nhà, công ty hay dữ liệu tự khai. Đồng điểm đồng hạng.</small>')+card(modes[rankMode],list(rows.filter(x=>x[rankMode+'_rank']<=50||x.mine),x=>'<div class="ce3-rank-row '+(x.mine?'mine':'')+'"><span class="ce3-rank-medal">'+(['🥇','🥈','🥉'][Number(x[rankMode+'_rank'])-1]||'#'+Number(x[rankMode+'_rank']))+'</span><div class="rank-name"><b>'+esc(x.name)+(x.mine?' · Bạn':'')+'</b><small>'+esc(x.city)+'</small></div><strong>'+(rankMode==='wealth'?cash(x.wealth):Number(x[rankMode]))+'</strong></div>'));
}
if(tab==='dashboard')h=window.CEVisual.dashboard({state,base,g:globalEconomy,society,vietnam,btn,ranking:release29.ranking,cityLife:city39});
if(tab==='world')h=window.CEWorld.render(vietnam,{selected:selectedRegion,zone:selectedZone,regionSearch,home:state.home,btn,cityLife:city39});
if(tab==='admin'&&adminState?.authorized){const a=adminState;h=card('Giám sát quản trị (chỉ đọc)','<p>Người chơi: '+Number(a.players)+' · Doanh nghiệp: '+Number(a.companies)+'</p><p>Tổng tiền toàn hệ thống: '+cash(a.total_cash)+'</p><p>Ví lệch: '+Number(a.unbalanced_wallets)+' · Tài sản lệch: '+Number(a.unbalanced_assets)+' · Đơn dịch vụ đang chờ: '+Number(a.pending_services)+'</p><p>Ngày kinh tế đã xử lý: '+Number(a.global_day)+'</p>'+list(a.cron,x=>row(esc(x.name),x.active?'Đang bật':'Đã tắt')));}
if(tab==='citylife'){
 const region=vietnam.regions.find(r=>r.code===(cityPreview??vietnam.city));
 h=window.CECityLife.render(city39,cityStop,btn,region,vietnam.regions.length);
}
if(tab==='society'){
const districts={all:'Toàn thành phố',residential:'Khu dân cư',tech:'Công nghệ',industry:'Công nghiệp',cityhall:'Tòa thị chính',finance:'Tài chính',civic:'Công vụ'};
const cityName=c=>city.cities.find(x=>x.code===c)?.name||c;
const current=society.citizens.filter(n=>n.city===city.city);
h=card('Thành phố sống',window.CEUI.jump('citylife','Mở nhiệm vụ địa phương'))+card('Bản đồ đô thị · '+cityName(city.city),'<p>Uy tín cá nhân: '+Number(society.reputation)+'/100 · '+current.length+' NPC thuộc thành phố. Bản đồ sơ đồ tương tác theo khu vực, không phải tọa độ địa lý thực.</p><div class="grid district-map">'+Object.entries(districts).map(([k,v])=>'<button type="button" data-district="'+esc(k)+'" aria-pressed="'+(districtFilter===k)+'">'+esc(v)+' · '+current.filter(n=>k==='all'||n.district===k).length+'</button>').join('')+'</div>')+
'<div class="grid">'+list(current.filter(n=>districtFilter==='all'||n.district===districtFilter),n=>card(n.avatar+' '+n.name,'<p><b>'+esc(n.role)+'</b> · '+esc(n.personality)+' · '+esc(n.household)+'</p><p>'+esc(n.story)+'</p><p>Hoạt động: '+esc(n.daily?.activity||n.source_status||'Chưa cập nhật')+' · Tài sản tiền mặt '+cash(n.wealth)+'</p><p>No bụng '+Number(n.daily?.hunger||0)+' · Năng lượng '+Number(n.daily?.energy||0)+' · Tâm trạng '+Number(n.daily?.mood||0)+' · Đã mua '+Number(n.daily?.purchases||0)+' sản phẩm</p><progress max="100" value="'+Number(n.points)+'"></progress><p>Quan hệ '+Number(n.points)+'/100</p>'+btn('Thăm hỏi','sl_visit',{npc:n.npc},!!state.npcs.find(x=>x.id===n.npc)?.visited)+btn('Giao lưu chuyên môn (+10 vui, +10 xã hội)','soc_mentor',{npc:n.npc},n.points<n.perk_rel||n.mentored)+(n.perk_text?'<small>Ý tưởng đặc quyền từ hồ sơ: '+esc(n.perk_text)+' (chưa áp dụng trực tiếp vào doanh thu/chi phí).</small>':'')))+'</div>'+
card('Danh bạ liên đô thị',list(society.citizens.filter(n=>n.city!==city.city),n=>row(esc(n.avatar+' '+n.name)+' · '+esc(n.role),esc(cityName(n.city)))));
}
if(tab==='scenarios'){
const effectNames={cash:'Tiền thưởng',supply:'Chuỗi cung ứng',inflation:'Lạm phát',gdp:'GDP',sentiment:'Tâm lý thị trường',reputation:'Uy tín',energy:'Năng lượng',fun:'Giải trí',social:'Xã hội',health:'Sức khỏe'};
const effects=e=>Object.entries(e||{}).map(([k,v])=>k==='markets'?'<span>Diễn biến thị trường (kịch bản): '+Object.entries(v).map(([a,b])=>esc(a)+' '+(Number(b)*100).toFixed(1)+'%').join(' · ')+'</span>':esc(effectNames[k]||k)+': '+esc(v)).join(' · ');
h=card('Hiệu ứng Cánh bướm','<p>Các kịch bản mô phỏng từ hai gói học liệu. Mỗi nhân vật chọn một phương án cho mỗi kịch bản. Tiền thưởng được ký quỹ trên máy chủ; các biến động GDP, lạm phát và thị trường chỉ là diễn biến trong kịch bản riêng, không làm thay đổi giá tài sản chung.</p>')+
list(society.scenarios,c=>card(c.title,'<p>'+esc(c.region)+'</p><details class="npc-detail"><summary>Bối cảnh & nguồn</summary><p>'+esc(c.description)+'</p>'+(window.CEUI.safeLink(academic?.scenarios?.find(x=>x.id===c.id)?.url,'Nguồn do gói dữ liệu cung cấp')||'')+'</details>'+(c.choice==null?list(c.choices,(x)=>{let i=c.choices.indexOf(x);return row(esc(x.label)+' · '+cash(Number(x.cost)*100),btn('Chọn phương án','soc_scenario',{scenario:c.id,choice:i},Number(x.cost)*100>state.cash))}):'<p>Đã chọn: '+esc(c.choices[c.choice]?.label)+'</p>'+list(c.steps,x=>'<section class="scenario-step"><p><b>Giai đoạn '+Number(x.stage)+'</b> · '+(x.applied?'Đã công bố':'Đang chờ')+'</p><p>'+esc(x.signal)+'</p>'+(x.applied?'<h3>'+esc(x.title)+'</h3><p>'+esc(x.description)+'</p><small>'+effects(x.effects)+'</small>':'<small>Thời điểm dự kiến: '+esc(new Date(x.due).toLocaleString('vi-VN'))+'; máy chủ xử lý mỗi phút.</small>')+'</section>'))));
}
if(tab==='library'){
const progress=society.progress.find(x=>x.track===libraryTrack),quiz=society.quiz;
h=card('Học viện Master Data Pack','<p>'+society.lessons.length+' bài học · 91 câu hỏi thực hành · 10 chuyên ngành. Giữ nguyên bậc nội dung 1–100 theo tài liệu; đây không phải cấp chứng chỉ online 1–10. Cả 10 ngành đều có lộ trình chứng chỉ cấp 1–10 tại mục Học viện. Bốn ngành mới vẫn có thể đạt chứng chỉ nhập môn qua luyện tập.</p><label>Chuyên ngành<select id="libraryTrack">'+society.tracks.map(x=>'<option value="'+esc(x.code)+'" '+(x.code===libraryTrack?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><p>Kết quả tốt nhất: '+(progress?Number(progress.best)+'/5 · '+Number(progress.attempts)+' lượt':'Chưa làm bài')+'</p>')+
list(society.lessons.filter(x=>x.track===libraryTrack),x=>window.CEUI.lesson(x,academic))+
card('Luyện thi 5 câu',quiz?'<p>'+esc(tracks[quiz.track])+' · Hạn '+esc(new Date(quiz.ends).toLocaleString('vi-VN'))+'</p><form data-action="soc_quiz_submit" data-extra="'+esc(JSON.stringify({quiz:quiz.id}))+'">'+quiz.questions.map((q,i)=>'<fieldset><legend>'+esc(q.question)+'</legend>'+q.options.map((o,j)=>'<label><input style="width:auto" type="radio" required name="q'+i+'" value="'+j+'"> '+esc(o)+'</label>').join('')+'</fieldset>').join('')+'<button>Nộp bài</button></form>':btn('Bắt đầu luyện thi','soc_quiz_start',{track:libraryTrack}))+
(society.last_quiz?card('Giải thích bài gần nhất','<p>'+esc(tracks[society.last_quiz.track])+' · '+Number(society.last_quiz.score)+'/5</p>'+list(society.last_quiz.feedback,x=>'<details><summary>'+esc(x.ok?'✓ ':'✗ ')+esc(x.question)+'</summary><p>Đã chọn: '+esc(x.selected)+'</p><p>Đáp án: '+esc(x.correct)+'</p><p>'+esc(x.explanation)+'</p></details>')):'')+card('Nguồn tham khảo Việt Nam','<p class="muted">Nguồn do gói học liệu cung cấp · '+esc(academic?.date||'')+' · Chưa đối chiếu độc lập từng số liệu hoặc quy định. Nội dung học tập, không thay đổi chính sách tài chính của game.</p><details><summary>Mở danh sách '+(academic?.sources?.length||0)+' nguồn</summary><div class="source-list">'+(academic?.sources||[]).map(x=>'<p>'+window.CEUI.safeLink(x.url,x.name)+'</p>').join('')+'</div></details>');
}
if(tab==='global'){
const g=globalEconomy,pol=g.policy,phases={stable:'Ổn định',shortage:'Thiếu hụt cung',expansion:'Mở rộng'};
const form=(a,p,max,label)=>'<form data-action="'+esc(a)+'" data-extra="'+esc(JSON.stringify(p))+'"><label>Số lượng<input type="number" name="qty" min="1" max="'+Math.min(100,max)+'" value="1" required></label><button>'+esc(label)+'</button></form>';
const chart=hist=>{if(!hist||hist.length<2)return '<small>Đang tích lũy dữ liệu giá.</small>';let nums=hist.map(x=>Number(x.price)),lo=Math.min(...nums),hi=Math.max(...nums),pts=nums.map((v,i)=>(8+i*284/(nums.length-1)).toFixed(1)+','+(62-(v-lo)*54/Math.max(hi-lo,1)).toFixed(1)).join(' ');return '<svg viewBox="0 0 300 70" width="100%" role="img" aria-label="Lịch sử giá mô phỏng"><polyline points="'+pts+'" fill="none" stroke="#72e4c0" stroke-width="2.5"/></svg>'};
h=card('Kinh tế toàn cầu','<p><b>'+esc(phases[pol.phase]||pol.phase)+'</b> · Lãi tiết kiệm mỗi ngày game '+(pol.saving_bps/100).toFixed(2)+'% (tối đa CE$20/ngày) · Phí khoản vay mới '+(pol.loan_fee_bps/100).toFixed(2)+'% · Phí vận chuyển '+(pol.shipping_bps/100).toFixed(2)+'%.</p><p>Quỹ thanh khoản thị trường: '+cash(g.market_reserve)+'</p><p>Toàn bộ mã đầu tư, giá và tin tức dưới đây là mô phỏng trong trò chơi, không phải giá thực hoặc tiền thật.</p>')+
card('Danh mục của bạn','<p>Giá trị theo giá hiện tại: '+cash(g.assets.reduce((sum,x)=>sum+Number(x.price)*Number(x.owned),0))+'</p><p>Giá vốn: '+cash(g.assets.reduce((sum,x)=>sum+Number(x.cost),0))+'</p>')+
'<div class="grid">'+list(g.assets,x=>card(x.name,'<p>'+esc(x.code)+' · '+cash(x.price)+' · '+((Number(x.price)/Number(x.previous)-1)*100).toFixed(2)+'%</p>'+chart(x.history)+'<p>Sở hữu '+Number(x.owned)+' · Còn bán '+Number(x.float_qty)+'</p><small>Phí giao dịch 1%, làm tròn lên cent.</small>'+(x.float_qty>0?form('global_buy',{code:x.code,price:x.price},x.float_qty,'Mua'):'')+(x.owned>0?form('global_sell',{code:x.code,price:x.price},x.owned,'Bán'):'')))+'</div>'+
card('Tín hiệu cánh bướm',list(g.signals,x=>row(esc(x.signal),'Dự kiến sau '+Number(x.days_until)+' ngày game')))+
card('Bản tin đã công bố',list(g.news,x=>row(esc(x.title)+'<br><small>'+esc(x.description)+'</small>',(Number(x.impact_bps)/100).toFixed(2)+'% · '+esc(x.sector))))+
card('Giao dịch đầu tư của bạn',list(g.trades,x=>row(esc(x.code)+' · '+(x.side==='buy'?'Mua':'Bán')+' '+Number(x.qty),cash(x.price)+'/đv · phí '+cash(x.fee))))+
card('Lãi tiết kiệm',list(g.interest,x=>row('Ngày '+(Number(x.day)+1),cash(x.amount))));
}
if(tab==='trade'){
const g=globalEconomy,nm=k=>base.products.find(p=>p.sku===k)?.name||k,cn=k=>city.cities.find(c=>c.code===k)?.name||k;
const qform=(a,p,max,label,ship=false)=>'<form data-action="'+esc(a)+'" data-extra="'+esc(JSON.stringify(p))+'"><label>Số lượng<input type="number" min="1" max="'+max+'" name="qty" required value="1"></label>'+(ship?'<small>Phí '+(g.policy.shipping_bps/100).toFixed(2)+'% tính trên tổng tiền hàng.</small>':'')+'<button>'+esc(label)+'</button></form>';
h=card('Giao thương liên đô thị','<p>Hàng được chuyển vào kho cá nhân sau giao dịch. Phí vận chuyển chuyển vào ngân sách thành phố nhận hàng.</p>'+list(g.cross_listings,x=>row(esc(nm(x.sku))+' · '+esc(x.company_name)+' · '+esc(cn(x.origin))+' → '+esc(cn(city.city))+'<br><small>'+cash(x.price)+' / đơn vị · còn '+Number(x.remaining)+'</small>',qform('global_ship',{listing:x.id,price:x.price},Math.min(100,x.remaining),'Mua và vận chuyển',true))))+
card('Cửa hàng NPC','<p>Hàng dự phòng, giá cao hơn tham chiếu 25%. Nhà máy NPC sử dụng nguyên liệu và quỹ riêng để sản xuất khi tồn kho thấp.</p>'+list(g.store,x=>row(esc(x.name)+' · '+cash(x.price)+' · còn '+Number(x.qty),x.qty>0?qform('global_store_buy',{sku:x.sku,price:x.price},Math.min(10,x.qty),'Mua'):'Hết hàng')))+
card('Lịch sử giao thương',list(g.routes,x=>row(esc(nm(x.sku))+' × '+Number(x.qty)+' · '+esc(cn(x.origin))+' → '+esc(cn(x.destination)),cash(x.gross)+' + phí '+cash(x.shipping))));
}
if(tab==='city'){
let current=city.cities.find(c=>c.code===city.city),work=city.work,proj=code=>city.projects.find(x=>x.code===code)?.name||code;
h=card('Thành phố của bạn','<h3>'+esc(current?.name)+'</h3><p>'+esc(current?.description)+' · '+Number(current?.residents||0)+' cư dân online đã gia nhập.</p><p>Ngân sách công: <b>'+cash(current?.budget)+'</b></p><form data-action="city_donate"><label>Đóng góp ngân sách (cent; 100 = CE$1)<input name="amount" type="number" required min="100" max="100000" value="500"></label><button>Đóng góp</button></form>')+
'<div class="grid">'+list(city.cities,c=>card(c.name,'<p>'+esc(c.description)+'</p><p>Ngân sách '+cash(c.budget)+' · '+Number(c.residents)+' cư dân</p>'+btn(c.code===city.city?'Đang cư trú':'Chuyển đến · CE$10','city_move',{city:c.code},c.code===city.city||!!city.voted||!!work)))+'</div>'+
card('Hội đồng thành phố','<p>Mỗi cư dân một phiếu mỗi chu kỳ 3 ngày game. Hết chu kỳ: '+esc(new Date(city.cycle_ends).toLocaleString('vi-VN'))+'. Nếu đồng phiếu, không chi ngân sách.</p><p>'+ (city.voted?'Đã bình chọn: '+esc(proj(city.voted)):'Hãy chọn công trình ưu tiên.')+'</p>'+list(city.projects,p=>row(esc(p.name)+' · '+p.votes+' phiếu<br><small>'+esc(p.description)+' · Cấp '+p.level+'/5 · chi phí nâng cấp '+cash(p.cost*(p.level+1))+'</small>',btn('Bỏ phiếu','city_vote',{project:p.code},!!city.voted||p.level>=5)+btn('Sử dụng','city_visit',{project:p.code},p.level===0||p.visited))))+
card('Lịch sử quyết định',list(city.results,r=>row('Chu kỳ '+r.cycle+' · '+esc(proj(r.project)||'Không có công trình'),esc({built:'Đã xây dựng',tie:'Đồng phiếu',no_budget:'Không đủ ngân sách hoặc đã tối đa',no_vote:'Không có phiếu'}[r.status]))))+
card('Việc làm công ích','<p>Mỗi ngày game một ca: 20 phút thực, lương gộp CE$10, thực nhận CE$9, thuế CE$1 trả lại ngân sách thành phố.</p>'+(work?'<p>Hoàn thành sau '+esc(new Date(work.ready).toLocaleString('vi-VN'))+'</p>'+btn('Nhận lương','city_work_claim',{},!passed(work.ready)):btn(city.worked_today?'Đã làm hôm nay':'Bắt đầu ca','city_work_start',{},city.worked_today||!!base.shift)));
}
if(tab==='archive'){
let legacy=city.legacy;
h=card('Hồ sơ phiên bản cũ','<p>Dữ liệu cũ lưu trên trình duyệt có thể được sao lưu nguyên trạng vào tài khoản của bạn. Hồ sơ này không tự tăng ví, chứng chỉ hay tài sản online đã xác thực.</p>'+ (legacy?'<p>Đã lưu: '+esc(legacy.character?.name||'Nhân vật')+' · '+esc(new Date(legacy.saved_at).toLocaleString('vi-VN'))+'</p><p>Tiền mặt cũ (tự khai báo): '+esc(legacy.character?.cash??'—')+'</p><button type="button" id="archiveExport">Tải bản sao đã lưu</button>':'<p>Chưa lưu hồ sơ cũ. Kiểm tra dữ liệu trên trình duyệt hiện tại hoặc tải tệp JSON đã xuất từ bản cũ.</p><button type="button" id="archiveLocal">Lưu hồ sơ từ trình duyệt</button><button type="button" id="archiveDownload">Tải bản sao cục bộ</button><label>Hoặc chọn tệp JSON<input type="file" id="archiveFile" accept=".json,application/json"></label>')+'<small>Hãy đảm bảo bạn đang đăng nhập đúng tài khoản. Không xóa dữ liệu cục bộ sau khi nhập.</small>');
}
if(tab==='ledger')h=window.CEFuture.ledgerMarkup();
if(tab==='arcade')h='<article id="ce-arcade" class="ce43-arcade" aria-live="off"><p>Đang tải Khu Giải Trí…</p></article>';
if(tab==='life'){
const labels={hunger:'No bụng',energy:'Năng lượng',fun:'Giải trí',social:'Xã hội',health:'Sức khỏe',hygiene:'Vệ sinh'};
h=card('Khu Giải Trí',window.CEUI.jump('arcade','Mở danh sách trò'))+card('Nhịp sống thành phố','<p>Living Economy · Thời gian 3x · '+esc(['Xuân','Hạ','Thu','Đông'][Number(base.season)-1]||'—')+'</p>'+ (base.life?Object.entries(labels).map(([k,v])=>'<p>'+esc(v)+' · '+Math.round(Number(base.life[k]))+'/100 <progress max="100" value="'+Math.max(0,Math.min(100,Number(base.life[k])))+'"></progress></p>').join(''):'<p>Khởi tạo nhu cầu nhân vật bằng nút cập nhật.</p>')+btn('Cập nhật nhu cầu','life_refresh')+btn('Ngủ','rest')+btn('Ăn suất ăn','eat')+btn('Vệ sinh','free_activity',{kind:'wash'})+btn('Đi dạo','free_activity',{kind:'walk'})+btn('Giao lưu','free_activity',{kind:'social'})+btn('Ăn nhẹ','free_activity',{kind:'snack'}))+
card('Biến cố hôm nay',base.event?'<h3>'+esc(base.event.title)+'</h3><p>'+esc(base.event.description)+'</p>'+ (base.event.choice?'<p>Đã chọn phương án '+esc(base.event.choice)+'</p>':btn(base.event.option_a,'event_choose',{choice:'a'})+btn(base.event.option_b,'event_choose',{choice:'b'})):btn('Khám phá sự kiện','event_open'))+
card('Đơn hàng cộng đồng','<p>Giao 1 suất ăn cho thành phố, nhận CE$9,50 từ ngân sách.</p>'+btn(base.order_done?'Đã hoàn thành':'Giao suất ăn','city_order',{},!!base.order_done))+
card('Kinh tế đô thị','<p>Doanh số 8 giờ gần đây: '+cash(base.sales_today)+'</p>'+list(base.stats,x=>row('Ngày '+(Number(x.day)+1)+' · '+Number(x.units)+' sản phẩm','Doanh số '+cash(x.gross)+' · Nhu cầu chưa đáp ứng '+Number(x.unmet))))+
card('Xếp hạng tài sản thanh khoản',list(base.ranking,x=>row(esc(x.name),cash(x.liquid_net))))+
card('Giao dịch gần đây',window.CEUI.jump('ledger','Xem giao dịch và biên nhận'));
}
if(tab==='home'){
const stock=(base.inventory||[]).find(i=>i.wallet==='p:'+state.uid&&i.sku==='furniture')?.qty||0;
const listings=(base.listings||[]).filter(l=>l.sku==='furniture'&&!l.mine&&!globalEconomy.cross_listings?.some(x=>x.id===l.id));
h=window.CEHome.markup(state,home34)+window.CEHome.routines(state,base,home34,btn)+'<div class="grid">'+card('Nhà của bạn',(base.life?'<p>'+Object.entries({hunger:'No bụng',energy:'Năng lượng',fun:'Giải trí',social:'Xã hội',health:'Sức khỏe',hygiene:'Vệ sinh'}).map(([k,v])=>esc(v)+': '+Math.round(Number(base.life[k]))+'/100').join(' · ')+'</p>':'<p>Hãy bắt đầu cập nhật nhu cầu.</p>')+'<p>'+esc(home?.name)+' · '+installed.length+'/'+home?.slots+' vị trí</p>'+btn('Sinh hoạt tại nhà','sl_home_activity')+btn('Ngủ 8 giờ game','rest')+btn('Cập nhật nhu cầu','life_refresh'))+card('Nâng cấp nhà',list(state.homes,x=>row(esc(x.name)+' · '+cash(x.price)+'<br><small>'+esc((x.capacity||x.slots)+' người · '+x.slots+' món lắp thêm · '+(window.CEHome.plans[x.code]||[]).join(' / '))+'</small>',btn('Mua','sl_home_buy',{code:x.code},x.tier<=home?.tier||x.price>state.cash))))+card('Cửa hàng nội thất','<p>Vật liệu nội thất trong kho: <b>'+Number(stock)+'</b>. Mỗi món lắp đặt dùng 1 đơn vị. Giường và bàn ăn cơ bản có sẵn.</p>'+list(listings,l=>row(esc(l.company_name)+' · '+cash(l.price)+' · còn '+Number(l.remaining),btn('Mua 1 đơn vị','buy_goods',{listing:l.id,price:l.price,qty:1},l.price>state.cash||l.remaining<1)))+'<button type="button" data-tab="economy">Xem toàn bộ chợ hàng hóa</button>')+card('Lắp đặt nội thất',list(state.items,x=>row(esc(x.name)+'<br><small>'+esc(x.description)+'</small>',btn(installed.includes(x.code)?'Đã lắp':'Lắp đặt','sl_install',{code:x.code},installed.includes(x.code)||installed.length>=home?.slots||stock<1))))+'</div>';}
if(tab==='family'){const childLimit=Math.max(0,(home?.capacity||(state.home==='house'?4:2))-2);h=card('Gia đình hư cấu','<p>Bạn đời: '+esc(state.npcs.find(x=>x.id===hh.partner)?.name||'Chưa kết hôn')+' · Con: '+(hh.children||0)+'/'+childLimit+'</p><p>Cần có bạn đời và còn chỗ ở để thêm thành viên (CE$150). Hoạt động gia đình mỗi ngày tốn CE$6 + CE$3/con.</p>'+btn('Thêm thành viên','sl_child',{},!hh.partner||(hh.children||0)>=childLimit)+btn('Ngày gia đình','sl_family_day',{},!hh.partner||hh.last_day===state.game_day))+ '<div class="grid">'+list(state.npcs,n=>card(n.name,'<progress max="100" value="'+Number(n.points)+'"></progress><p>Thân thiết '+n.points+'/100</p>'+btn('Thăm hỏi','sl_visit',{npc:n.id},n.visited)+btn('Kết hôn · CE$100','sl_marry',{npc:n.id},n.points<85||!!hh.partner||state.home==='studio')) )+'</div>';}
if(tab==='friends'){let ids=new Set(state.friends.map(f=>f.target));h=card('Bạn bè và lời mời',list(state.friends,f=>row(esc(f.name)+' · '+(f.status==='accepted'?'Bạn bè':'Đang chờ'),(f.incoming&&f.status==='pending'?btn('Chấp nhận','sl_friend_accept',{target:f.target}):'')+btn('Hủy / Xóa','sl_friend_remove',{target:f.target}))))+card('Cư dân người chơi',list(state.directory.filter(x=>!ids.has(x.uid)),x=>row(esc(x.name),btn('Kết bạn','sl_friend_request',{target:x.uid}))));}
if(tab==='economy'){
const nm=k=>base.products?.find(p=>p.sku===k)?.name||k;
const num=(n,v,min,max)=>'<input required type="number" name="'+n+'" value="'+v+'" min="'+min+'" max="'+max+'" step="1">';
const f=(a,body,label,extra={})=>'<form data-action="'+esc(a)+'" data-extra="'+esc(JSON.stringify(extra))+'">'+body+'<button>'+esc(label)+'</button></form>';
const sel=(n,arr)=>'<select name="'+n+'">'+arr.map(([v,t])=>'<option value="'+esc(v)+'">'+esc(t)+'</option>').join('')+'</select>';
let mine=base.companies.filter(c=>c.owner===state.uid);
h=card('Ngân hàng','<p>Tiết kiệm: '+cash(base.savings)+' · Nợ: '+cash(base.player.debt)+'</p><p>Lãi tiết kiệm '+(globalEconomy.policy.saving_bps/100).toFixed(2)+'%/ngày game (tối đa CE$20), phí khoản vay mới '+(globalEconomy.policy.loan_fee_bps/100).toFixed(2)+'%.</p>'+[['deposit','Gửi'],['withdraw','Rút'],['borrow','Vay'],['repay','Trả nợ']].map(([a,t])=>f(a,'<label>Số tiền cent '+num('amount',1000,1,10000000)+'</label>',t)).join(''))+
card('Chợ hàng hóa',list(base.listings.filter(l=>!globalEconomy.cross_listings.some(x=>x.id===l.id)),l=>row(esc(nm(l.sku))+' · '+esc(l.company_name)+' · '+cash(l.price)+' · còn '+l.remaining,l.mine?btn('Hủy bán','cancel_listing',{listing:l.id}):f('buy_goods',num('qty',1,1,Math.min(l.remaining,100)),'Mua',{listing:l.id,price:l.price}))))+
card('Túi đồ',list(base.inventory?.filter(i=>i.wallet==='p:'+state.uid),i=>row(esc(nm(i.sku)),String(i.qty)))+btn('Ăn suất ăn','eat'))+
card('Công việc',base.contract?(base.shift?'<p>Ca làm kết thúc '+esc(new Date(base.shift.ends).toLocaleString('vi-VN'))+'</p>'+btn('Nhận lương','claim_shift',{shift:base.shift.id},!passed(base.shift.ends)):f('start_shift','<label>Giờ game '+num('hours',1,1,4)+'</label>','Bắt đầu ca')+btn('Nghỉ việc','resign')):list(base.companies.filter(c=>c.owner!==state.uid&&c.hiring),c=>row(esc(c.name)+' · '+cash(c.wage)+'/giờ',btn('Ứng tuyển','apply_job',{company:c.id}))))+
card('Thành lập doanh nghiệp',f('create_company','<label>Tên<input name="name" required minlength="2" maxlength="40"></label><label>Ngành '+sel('sector',[['food','Thực phẩm'],['wood','Nội thất'],['tech','Công nghệ']])+'</label><label>Vốn cent '+num('capital',10000,10000,10000000)+'</label><label>Lương/giờ cent '+num('wage',2000,1000,3500)+'</label>','Thành lập'))+
list(mine,c=>{const r=base.recipes.find(x=>x.sector===c.sector);return card(c.name,'<p>Quỹ '+cash(c.balance)+'</p>'+f('fund_company',num('amount',1000,1,10000000),'Nạp vốn',{company:c.id})+f('withdraw_company',num('amount',1000,1,10000000),'Rút vốn',{company:c.id})+(r?'<p>Nguyên liệu '+esc(nm(r.input))+' → '+esc(nm(r.output))+'</p>'+f('buy_raw',num('qty',2,1,100),'Mua nguyên liệu',{company:c.id,sku:r.input})+f('produce',num('batches',1,1,20),'Sản xuất',{company:c.id})+list(base.inventory.filter(i=>i.wallet==='c:'+c.id),i=>row(esc(nm(i.sku)),String(i.qty)))+list(base.batches.filter(b=>b.company===c.id&&!b.done),b=>row(esc(nm(b.sku))+' × '+b.qty,btn('Nhận thành phẩm','claim_batch',{batch:b.id},!passed(b.ends))))+f('list_goods',num('qty',1,1,1000)+num('price',base.products.find(p=>p.sku===r.output)?.reference||900,1,1000000),'Niêm yết',{company:c.id,sku:r.output}):''))});
}
if(tab==='academy'){
h=card('Học viện xác thực','<p>Chứng chỉ cấp 1–10: 5 câu, đạt 4/5, thời hạn 175 giây. Đề thi ngẫu nhiên từ ngân hàng chuyên ngành, có nguồn tham khảo. Đây là bài luyện tập mô phỏng.</p>'+ (base.exam?'<form data-action="exam_submit" data-extra="'+esc(JSON.stringify({exam:base.exam.id}))+'"><p>Hạn: '+esc(new Date(base.exam.ends).toLocaleString('vi-VN'))+'</p>'+base.exam.questions.map((q,i)=>'<fieldset><legend>'+esc(q.question)+'</legend>'+q.options.map((o,j)=>'<label><input style="width:auto" type="radio" required name="q'+i+'" value="'+j+'"> '+esc(o)+'</label>').join('')+'</fieldset>').join('')+'<button>Nộp bài</button></form>':'<form data-action="exam_start"><label>Ngành <select name="track">'+Object.entries(tracks).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('')+'</select></label><button>Bắt đầu thi</button></form>')+(base.last_exam?'<p>Kết quả gần nhất: '+Number(base.last_exam.score)+'/5 · '+(base.last_exam.passed?'Đạt':'Chưa đạt')+'</p>':''))+careerPanel()+card('Chứng chỉ',list(state.skills,x=>row(esc(tracks[x.track]),'Cấp '+x.level)))+card('Ngân hàng đề theo ngành',list(Object.entries(tracks),([k,v])=>row(esc(v),Number((release29.bank||[]).filter(x=>x.track===k).reduce((n,x)=>n+Number(x.questions),0))+' câu · 10 cấp')))+card('Tài liệu tham khảo',list(release29.sources,x=>row(esc(tracks[x.track]),window.CEUI.safeLink(x.source_url,'Đọc tài liệu ↗'))));
}
if(tab==='services'){let available=state.skills.filter(x=>x.level>=1);h=card('Mở dịch vụ chuyên môn','<p>Cần chứng chỉ cấp 1 đã xác thực. Giá CE$5–50. Dịch vụ là tác vụ mô phỏng, không phải tư vấn thật.</p>'+(available.length?'<form data-action="sl_service_list"><label>Chuyên ngành<select name="track">'+available.map(x=>'<option value="'+esc(x.track)+'">'+esc(tracks[x.track])+'</option>').join('')+'</select></label><label>Giá (cent, 100 cent = CE$1)<input name="price" type="number" min="500" max="5000" step="1" value="1000" required></label><button>Đăng / cập nhật</button></form>':'<p>Thi chứng chỉ tại Học viện.</p>'))+card('Chợ dịch vụ',list(state.services,s=>row(esc(tracks[s.track])+' · '+esc(s.name)+' · '+cash(s.price)+(s.active?'':' · Tạm dừng'),s.provider===state.uid?btn('Tạm dừng','sl_service_pause',{service:s.id},!s.active):btn('Đặt dịch vụ','sl_order',{service:s.id,price:s.price},!s.active))))+card('Đơn của bạn',list(state.orders,o=>{let buyer=o.buyer===state.uid,provider=o.provider===state.uid;let b='';if(o.status==='pending'){if(provider)b+=btn('Bàn giao','sl_deliver',{order:o.id},!passed(o.ready)||passed(o.deadline));if(provider||buyer&&passed(o.deadline))b+=btn('Hoàn tiền','sl_refund',{order:o.id})}if(o.status==='delivered')b+=btn('Thanh toán','sl_settle',{order:o.id},!buyer&&!(provider&&Date.parse(o.delivered)+1200000<=Date.parse(state.server_time)));return row(esc(tracks[o.track])+' · '+esc(buyer?o.provider_name:o.buyer_name)+' · '+cash(o.price)+'<br><small>'+esc({pending:'Đang thực hiện',delivered:'Đã bàn giao',paid:'Đã thanh toán',refunded:'Đã hoàn tiền'}[o.status])+' · hạn '+esc(new Date(o.deadline).toLocaleString('vi-VN'))+'</small>',b)}));}
$('content').innerHTML=h;
if(tab==='ledger')window.CEFuture.setupLedger($('content').querySelector('.ce40-ledger'),base.ledger||[],state.player.name,cash);
if(tab==='arcade'){
 const root=$('ce-arcade'),uid=session?.user.id,client=sb,project=config;
 Promise.all([import('./arcade/index.mjs?v=3.18.0'),import('./arcade/room-api.mjs?v=3.18.0')]).then(([module,{roomApi}])=>{
  if(root.isConnected&&uid===session?.user.id)stopArcade=module.mount(root,{
   storageKey:uid,scope:project.url,online:roomApi(client,project,uid),daily:client,season:client,initialGame:arcadeRoute(),onGame:arcadeRoute
  });
 }).catch(()=>{root.textContent='Không tải được Khu Giải Trí. Hãy tải lại trang.'});
}
window.CE3D?.mount($('content'));if(tab==='home')window.CEHome.mount($('content'),state,home34,btn,action,render);if(tab==='world'&&$('vn-search'))$('vn-search').oninput=e=>{
 regionSearch=e.target.value;saveMapView();window.CEWorld.filterDirectory($('content'),vietnam,{regionSearch,selected:selectedRegion,zone:selectedZone});
};if(tab==='ranking'&&$('rankMode'))$('rankMode').onchange=e=>{rankMode=e.target.value;render()};if(tab==='archive')bindArchive();if(tab==='library'&&$('libraryTrack'))$('libraryTrack').onchange=e=>{libraryTrack=e.target.value;render()}}
let passwordMode=null,passwordStatus=null;
async function getPasswordStatus(uid){
 const {data,error}=await sb.rpc('ce29_state');
 if(session?.user.id!==uid)return;
 if(error||typeof data?.has_password!=='boolean')throw Error('Chưa kiểm tra được trạng thái mật khẩu. Hãy thử lại hoặc yêu cầu link đặt lại.');
 passwordStatus=data.has_password;
}
function showPassword(mode){
 passwordMode=mode;
 const form=$('passwordForm');
 form.reset();
 const changing=mode==='change';
 form.elements.currentPassword.disabled=!changing;
 form.elements.currentPassword.required=changing;
 show('currentPasswordRow',changing);
 show('passwordNonceRow',false);
 form.elements.nonce.disabled=true;
 $('passwordTitle').textContent={setup:'Tạo mật khẩu lần đầu',change:'Đổi mật khẩu',recovery:'Đặt lại mật khẩu'}[mode];
 $('passwordHint').textContent=mode==='setup'?'Tạo mật khẩu riêng để lần sau có thể đăng nhập bằng email và mật khẩu. Bạn cũng có thể chọn Để sau.':'Mật khẩu mới cần ít nhất 12 ký tự.';
 $('passwordCancel').textContent=mode==='setup'?'Để sau':'Hủy';
 show('passwordPanel',true);
 $('passwordPanel').scrollIntoView({block:'start'});
 (changing?form.elements.currentPassword:form.elements.newPassword).focus({preventScroll:true});
}
async function openPassword(){
 if(!session)return;
 if(passwordMode==='recovery'){showPassword('recovery');return}
 const uid=session.user.id;
 await getPasswordStatus(uid);
 if(session?.user.id===uid)showPassword(passwordStatus?'change':'setup');
}
$('passwordCancel').onclick=async()=>{
 if(passwordMode==='recovery'){
  const {error}=await sb.auth.signOut({scope:'local'});
  if(error){notice(error.message,true);return}
  await authChanged(null);
  history.replaceState(null,'',location.pathname);
 }
 show('passwordPanel',false);
 passwordMode=null;
 if(session)closeAccount();
};
async function requestPasswordReset(email){
 try{
  if(!email)throw Error('Nhập email tài khoản.');
  const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/'});
  if(error)throw error;
  notice('Nếu tài khoản hợp lệ, hãy mở email và bấm link đặt lại mật khẩu.');
 }catch(error){notice(error.message,true)}
}
$('forgotPassword').onclick=()=>requestPasswordReset($('login').elements.email.value.trim());
$('passwordForm').onsubmit=async e=>{
 e.preventDefault();
 const form=e.target,{newPassword,confirmPassword,currentPassword,nonce}=form.elements;
 const password=newPassword.value, code=nonce.disabled?'':nonce.value.trim();
 const button=form.querySelector('button[type=submit]');
 const mode=passwordMode,uid=session?.user.id;
 const restore=waitingOn(button,'Đang lưu…');
 try{
  if(!uid||!mode)throw Error('Hãy đăng nhập lại.');
  if(password.length<12||new TextEncoder().encode(password).length>72||password!==confirmPassword.value)
   throw Error('Mật khẩu cần ít nhất 12 ký tự, tối đa 72 byte UTF-8 và khớp xác nhận.');
  if(mode==='change'){
   const {error}=await sb.auth.signInWithPassword({email:session.user.email,password:currentPassword.value});
   if(error)throw Error('Mật khẩu hiện tại chưa đúng. Bạn có thể yêu cầu link đặt lại qua email.');
  }else if(mode==='setup'){
   await getPasswordStatus(uid);
   if(passwordStatus)throw Error('Tài khoản đã có mật khẩu. Mở lại mục Mật khẩu để đổi hoặc yêu cầu link đặt lại.');
  }
  if(session?.user.id!==uid)return;
  const {error}=await sb.auth.updateUser({password,...(code?{nonce:code}:{})});
  if(error){
   if(error.code==='reauthentication_needed'){
    const result=await sb.auth.reauthenticate();
    if(result.error)throw result.error;
    nonce.disabled=false;
    show('passwordNonceRow',true);
    nonce.focus();
    throw Error('Đã yêu cầu mã xác thực. Kiểm tra email rồi nhập mã và thử lại.');
   }
   throw error;
  }
  form.reset();
  show('passwordPanel',false);
  history.replaceState(null,'',location.pathname);
  passwordMode=null;
  passwordStatus=true;
  if(mode==='setup'){
   $('accountPassword').textContent='Đổi mật khẩu';
   notice('Đã tạo mật khẩu. Lần sau bạn có thể đăng nhập bằng email và mật khẩu.');
  }else{
   const signedOut=await sb.auth.signOut({scope:'global'});
   if(signedOut.error)throw Error('Đã lưu mật khẩu. '+signedOut.error.message);
   await authChanged(null);
   notice('Đã lưu mật khẩu. Hãy đăng nhập lại.');
  }
 }catch(error){notice(error.message,true)}finally{restore()}
};
const LEGACY_KEY='chrono_economy_v2_cycle_fog_v8';
function localProfile(){let raw=localStorage.getItem(LEGACY_KEY);if(!raw)throw Error('Không có bản lưu cũ tại địa chỉ web này. Nếu dùng địa chỉ Cloudflare khác, hãy xuất JSON từ địa chỉ cũ.');return JSON.parse(raw)}
function downloadProfile(p){let blob=new Blob([JSON.stringify(p,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='chrono-economy-legacy.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function archiveProfile(p){if(!p||typeof p.character!=='object'||!p.character||Array.isArray(p.character))throw Error('Không đúng định dạng bản lưu cũ.');if(new TextEncoder().encode(JSON.stringify(p)).length>900000)throw Error('Tệp quá lớn (tối đa 900 KB). Hãy giữ bản sao cục bộ.');if(!confirm('Lưu hồ sơ cũ vào tài khoản '+(session.user.email||'hiện tại')+'? Dữ liệu không được cộng vào ví online.'))return;let {error}=await sb.rpc('ce25_archive_legacy',{p_profile:p});if(error)throw error;notice('Đã lưu hồ sơ cũ trên máy chủ.');await refresh()}
function bindArchive(){const wrap=f=>async()=>{try{await f()}catch(e){notice(e.message,true)}};if($('archiveLocal'))$('archiveLocal').onclick=wrap(()=>archiveProfile(localProfile()));if($('archiveDownload'))$('archiveDownload').onclick=wrap(()=>downloadProfile(localProfile()));if($('archiveFile'))$('archiveFile').onchange=wrap(async()=>{let f=$('archiveFile').files[0];if(f){if(f.size>900000)throw Error('Tệp quá lớn');await archiveProfile(JSON.parse(await f.text()))}});if($('archiveExport'))$('archiveExport').onclick=wrap(async()=>{let {data,error}=await sb.rpc('ce25_export_legacy');if(error)throw error;if(!data)throw Error('Không có dữ liệu');downloadProfile(data)})}
function focusRegion(){$('vn-region-heading')?.focus({preventScroll:!window.matchMedia('(max-width:920px)').matches});}
function navigate(k,region=null,then=null,missionStop=null){
 if(!state?.player||!window.CEUI.title(k,adminState?.authorized))return;
 closeMenu();
 $('account').open=false;
 tab=k;
 if(k==='world'&&region)setMapRegion(region);
 if(k==='citylife'){cityPreview=region;cityStop=missionStop;}
 const paint=()=>{
  render();
  window.scrollTo({top:0});
  if(k==='world'&&region)focusRegion();
  else if(k==='citylife'&&$('city-life-heading'))$('city-life-heading').focus();
  else $('pageTitle').focus({preventScroll:true});
  then?.();
 };
 if(window.CEChrono)window.CEChrono.transition(paint);else paint();
}
const activateTab=e=>{const button=e.target.closest('[data-tab]');if(button)navigate(button.dataset.tab);};
$('tabs').onclick=$('mobileTabs').onclick=$('mobileNav').onclick=activateTab;
$('mobileNav').innerHTML=window.CEUI.mobileNav();
const menu=$('mobileMenu'),menuToggle=$('menuToggle');
const mobileView=window.matchMedia('(max-width:900px)');
menuToggle.onclick=()=>{
 if(!mobileView.matches||menu.open)return;
 $('account').open=false;
 menu.showModal();menu.scrollTop=0;
 menuToggle.setAttribute('aria-expanded','true');
};
function closeMenu(){
 if(menu.open)menu.close();
 menuToggle.setAttribute('aria-expanded','false');
}
$('menuClose').onclick=closeMenu;
menu.addEventListener('cancel',event=>{event.preventDefault();closeMenu();});
menu.addEventListener('click',event=>{
 if(event.target!==menu)return;
 const rect=menu.getBoundingClientRect();
 if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)closeMenu();
});
mobileView.addEventListener('change',event=>{
 if(!event.matches&&menu.open){closeMenu();$('pageTitle').focus({preventScroll:true});}
});
const accountMenu=$('account');
function closeAccount(){accountMenu.open=false;accountMenu.querySelector('summary').focus({preventScroll:true});}
document.addEventListener('click',event=>{
 if(accountMenu.open&&!accountMenu.contains(event.target))accountMenu.open=false;
});
accountMenu.addEventListener('keydown',event=>{
 if(accountMenu.open&&event.key==='Escape')closeAccount();
});
$('content').onchange=e=>{if(e.target.matches('[data-ce33-outfit]')){window.CELife3D.setOutfit(e.target.value);render();return}if(e.target.matches('[data-ce32-quality]')){window.CE3D.setQuality(e.target.value);render()}};
$('content').onclick=e=>{
 const reload=e.target.closest('[data-refresh-state]');if(reload){requestRefresh(reload);return;}
 const preview=e.target.closest('[data-city-preview]');if(preview){navigate('citylife',preview.dataset.cityPreview,null,preview.dataset.missionStop);return;}
 const mapEntry=e.target.closest('[data-view-region]');if(mapEntry){navigate('world',mapEntry.dataset.viewRegion);return;}
 const stop=e.target.closest('[data-city-stop]');if(stop){cityStop=stop.dataset.cityStop;render();$('content').querySelector('.ce39-stops [data-city-stop="'+cityStop+'"]')?.focus({preventScroll:true});return}if(e.target.closest('[data-ce33-walk]')){window.CE3D.walk();return}if(e.target.closest('[data-ce33-enter]')){window.CE3D.enter();return}if(e.target.closest('[data-ce32-focus]')){document.body.classList.toggle('ce32-focus');e.target.closest('[data-ce32-focus]').textContent=document.body.classList.contains('ce32-focus')?'Thoát chế độ game':'Chế độ game';return}const sceneToggle=e.target.closest('[data-ce31-toggle]');if(sceneToggle){window.CE3D.toggle(sceneToggle.closest('.ce31-stage').dataset.ce31Region);render();return}if(e.target.closest('[data-ce31-reset]')){window.CE3D.reset();return}if(e.target.closest('[data-ce31-full]')){const stage=e.target.closest('.ce31-stage');if(document.fullscreenElement)document.exitFullscreen?.();else stage.requestFullscreen?.().catch(()=>notice('Thiết bị không hỗ trợ toàn màn hình.',true));return}let mode=e.target.closest('[data-scene-mode]');if(mode){window.CEVisual.setMode(mode.dataset.sceneMode);render();return}if(e.target.closest('[data-scene-motion]')){window.CEVisual.toggleMotion();render();return}let jump=e.target.closest('[data-tab]');if(jump){navigate(jump.dataset.tab);return}let p=e.target.closest('[data-region]');if(p){selectedRegion=p.dataset.region;saveMapView();render();focusRegion();return}let z=e.target.closest('[data-zone]');if(z){selectedZone=z.dataset.zone;let list=vietnam.regions.filter(x=>selectedZone==='all'||x.zone===selectedZone);if(!list.some(x=>x.code===selectedRegion))selectedRegion=list[0]?.code;saveMapView();render();return}let t=e.target.closest('[data-world-tab]');if(t){let chosen=t.dataset.worldTab;if(chosen==='regional'){const reveal=()=>$('vn-workshop')?.scrollIntoView({behavior:'smooth',block:'center'});if(tab==='dashboard')navigate('world',vietnam.city,reveal);else reveal();return}if(chosen==='citylife'){navigate('citylife',tab==='world'?selectedRegion:null);return}if(tab==='world'&&selectedRegion!==vietnam.city&&['city','home','society'].includes(chosen)){notice('Bạn đang xem địa phương khác. Hãy chuyển cư trú để sử dụng chức năng tại đây.',true);return}navigate(chosen);return}let d=e.target.closest('[data-district]');if(d){districtFilter=d.dataset.district;render();return}let b=e.target.closest('[data-act]');if(b)action(b.dataset.act,JSON.parse(b.dataset.p),false,b)};
$('content').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('g[data-region],g[data-world-tab],g[data-mission-stop]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}};
$('content').onsubmit=e=>{e.preventDefault();let f=e.target,p={...JSON.parse(f.dataset.extra||'{}'),...fd(f)};if(!f.dataset.action)return;for(const k of ['price','amount','qty','hours','capital','wage','batches'])if(k in p)p[k]=Number(p[k]);if(f.dataset.action==='career_task')p.choice=Number(p.choice);if(f.dataset.action==='global_ship')p.shipping=Math.max(1,Math.ceil(p.price*p.qty*globalEconomy.policy.shipping_bps/10000));if(['exam_submit','soc_quiz_submit'].includes(f.dataset.action)){p.answers=Array.from({length:5},(_,i)=>Number(p['q'+i]));for(let i=0;i<5;i++)delete p['q'+i]}action(f.dataset.action,p,false,e.submitter)};
$('connect').onsubmit=e=>{e.preventDefault();connect(fd(e.target)).catch(e=>notice(e.message,true))};
$('login').onsubmit=async e=>{e.preventDefault();let {error}=await sb.auth.signInWithOtp({email:fd(e.target).email,options:{emailRedirectTo:location.origin+'/'}});notice(error?error.message:'Kiểm tra email.',!!error)};
$('passwordLogin').onclick=async()=>{try{let email=$('login').elements.email.value,password=$('login').elements.password.value;if(!email||!password)throw Error('Nhập email và mật khẩu.');let {error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;notice('Đã đăng nhập.')}catch(e){notice(e.message,true)}};
$('google').onclick=async()=>{let {error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}});if(error)notice(error.message,true)};
$('joinForm').onsubmit=e=>{e.preventDefault();action('join',fd(e.target),false,e.submitter)};
async function requestRefresh(button){
 const restore=waitingOn(button,'Đang tải…');
 try{await refresh();}
 catch(error){notice('Chưa tải được dữ liệu. '+error.message,true);}
 finally{restore();}
}
$('refresh').onclick=()=>requestRefresh();
$('retryStartup').onclick=e=>requestRefresh(e.currentTarget);
$('retry').onclick=e=>action(null,null,true,e.currentTarget);
$('dismissNotice').onclick=()=>notice();
try{let c=window.CE_SOCIAL_CONFIG?.url?window.CE_SOCIAL_CONFIG:JSON.parse(localStorage.getItem('chrono_economy_supabase_cfg_v1'));if(c?.url&&c?.key){$('connect').elements.url.value=c.url;$('connect').elements.key.value=c.key;connect(c).catch(e=>notice(e.message,true))}}catch(e){notice(e.message,true)}
