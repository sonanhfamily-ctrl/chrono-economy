'use strict';
window.CECityLife=(()=>{
  const keys=['square','market','park'];
  const stages=['Tiếp nhận','Chọn phương án','Bàn giao'];
  const rewards=['+12 Giải trí · +3 Uy tín','+12 Xã hội · +3 Uy tín'];
  const periods=['Đang chuẩn bị công việc','Đang đón cư dân','Đang tổng kết trong ngày'];
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  function mission(state,region){
    const code=region?.code;
    const profile=window.CERegions.profile(code);
    if(!state||!profile)return null;
    const own=code===state.city;
    const progress=own?state:state.progress?.[code];
    const step=Math.max(0,Math.min(3,Number(progress?.step)||0));
    return {profile,own,progress,step,place:profile.stops[Math.min(step,2)]};
  }

  function render(state,stop,btn,region,regionCount){
    const task=mission(state,region);
    if(!task)return '<article><h2>Thành phố sống</h2><p>Chưa tải được nhiệm vụ địa phương.</p><button type="button" data-refresh-state>Thử tải lại</button></article>';
    const code=region.code,{profile,own,progress,step}=task;
    const visited=Object.values(state.progress??{}).filter(p=>p.step===3).length;
    const selected=keys.includes(stop)?keys.indexOf(stop):Math.min(step,2);
    const hour=Number(state.hour);
    const period=hour<10?0:hour<17?1:2;
    const route=progress?.route==='fair'?1:0;
    const action=(label,p={})=>btn(label,'city_life_quest',{city:code,step,location:keys[selected],...p});
    const seeMap='<button type="button" class="ce39-secondary" data-view-region="'+escape(code)+'">Xem trên bản đồ</button>';
    let content;
    if(step===3){
      content='<div class="ce39-result"><h3>Đã hoàn thành</h3><p>'+escape(profile.results[route])+'</p><strong>'+rewards[route]+'</strong></div>';
    }else if(!own){
      content='<div class="ce39-result"><h3>Xem trước nhiệm vụ</h3><p>Nhiệm vụ mở cho cư dân '+escape(region.name)+'.</p>'+
        profile.choices.map((choice,i)=>'<p><b>'+escape(choice)+'</b> <span>'+rewards[i]+'</span></p>').join('')+'</div>';
    }else if(selected!==step){
      content='<p>Chặng hiện tại ở <b>'+escape(profile.stops[step])+'</b>.</p>'+
        '<button type="button" data-city-stop="'+keys[step]+'">Về chặng hiện tại</button>';
    }else if(selected===0){
      content=action('Tiếp nhận nhiệm vụ');
    }else if(selected===1){
      content='<div class="ce39-choices">'+profile.choices.map((choice,i)=>
        '<div><p>'+rewards[i]+'</p>'+action(choice,{route:i===0?'quiet':'fair'})+'</div>').join('')+'</div>';
    }else{
      content='<p>'+escape(profile.results[route])+'</p>'+action('Hoàn tất nhiệm vụ');
    }

    return '<article class="ce39-city" style="--local-accent:'+window.CERegions.style(code).accent+'">'+
      '<header class="ce39-header"><div><p class="ce39-context">Thành phố sống · '+(own?'Nơi cư trú':'Xem trước')+'</p><h2 id="city-life-heading" tabindex="-1">'+escape(region.name)+'</h2><p>'+escape(profile.title)+'</p></div>'+seeMap+'</header>'+
      '<div class="ce39-progress"><div><progress max="3" value="'+step+'" aria-label="Chặng đã hoàn thành"></progress><b>'+step+'/3 chặng</b></div><span>'+visited+'/'+Number(regionCount)+' địa phương hoàn thành</span></div>'+
      '<div class="ce39-layout"><ol class="ce39-stops" aria-label="Các chặng nhiệm vụ">'+profile.stops.map((place,i)=>
        '<li><button type="button" data-city-stop="'+keys[i]+'" aria-pressed="'+(selected===i)+'"><small>'+stages[i]+'</small><b>'+escape(place)+'</b>'+
        '<span>'+(i<step?'Đã xong':i===step?'Chặng hiện tại':'Sắp tới')+'</span></button></li>').join('')+'</ol>'+
      '<section class="ce39-detail" aria-label="Chi tiết chặng"><div class="ce39-detail-heading"><h3>'+escape(profile.stops[selected])+'</h3><span>'+String(hour).padStart(2,'0')+':00 · Giờ game</span></div>'+
      '<p class="ce39-role">'+escape(profile.role)+' · '+periods[period]+'</p><p>'+escape(profile.brief)+'</p>'+content+'</section></div></article>';
  }
  return {render,mission};
})();
