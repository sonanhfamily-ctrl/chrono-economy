'use strict';
window.CECityLife = (() => {
  const stops=[
    ['square','Quảng trường','Gặp điều phối viên · tiếp nhận đề nghị từ cư dân.',['Chuẩn bị khu sinh hoạt','Tiếp nhận ý kiến cư dân','Tổng hợp góp ý']],
    ['market','Chợ & logistics','Gặp đại diện tiểu thương · thống nhất cách tổ chức.',['Nhận hàng đầu ngày','Điều phối các quầy','Thu dọn và kiểm kê']],
    ['park','Công viên','Gặp tổ chăm sóc công viên · xem kết quả phương án đã chọn.',['Chăm sóc vườn','Hướng dẫn sinh hoạt','Kiểm tra lối đi và đèn']]
  ];
  const outcomes={
    quiet:'Một góc đọc sách với ghế nghỉ được bố trí xa khu đông người. Bạn nhận +12 Giải trí và +3 Uy tín.',
    fair:'Một khu trao đổi sách được bố trí cạnh lối chính để các nhóm dễ gặp nhau. Bạn nhận +12 Xã hội và +3 Uy tín.'
  };
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function render(state,stop,btn){
    if(!state)return '<article><h2>Thành phố sống</h2><p>Chưa tải được dữ liệu. Hãy làm mới trang.</p></article>';
    if(state.city!=='hanoi')return '<article><h2>Thành phố sống</h2><p>Chuỗi thử nghiệm dành cho cư dân Hà Nội.</p><button type="button" data-tab="world">Mở bản đồ Việt Nam</button></article>';
    const step=Number(state.step);
    const hour=Number(state.hour);
    const period=hour<10?0:hour<17?1:2;
    const current=stops.find(x=>x[0]===stop)||stops[Math.min(step,2)];
    const [key,title,description,schedule]=current;
    const ready=stops[step]?.[0]===key;
    let content='';
    if(step===3)content='<h3>Đã hoàn thành</h3><p>'+escape(outcomes[state.route]||'Bạn đã nhận kết quả.')+'</p>';
    else if(!ready)content='<p>Chặng hiện tại ở <strong>'+stops[step][1]+'</strong>.</p>';
    else if(key==='square')content='<p>Cư dân muốn có chỗ sinh hoạt chung ở công viên. Điều phối viên nhờ bạn sang Chợ hỏi ý kiến nhóm tiểu thương.</p>'+btn('Tiếp nhận nhiệm vụ','city_life_quest',{location:key});
    else if(key==='market')content='<p>Tiểu thương có thể hỗ trợ một trong hai phương án. Quyết định của bạn sẽ xuất hiện ở chặng Công viên.</p>'+
      btn('Chọn góc đọc sách','city_life_quest',{location:key,route:'quiet'})+
      btn('Chọn khu trao đổi sách','city_life_quest',{location:key,route:'fair'});
    else content='<p>Tổ chăm sóc đã chuẩn bị '+(state.route==='quiet'?'góc đọc sách':'khu trao đổi sách')+'. Hãy xác nhận kết quả.</p>'+btn('Xem kết quả và hoàn tất','city_life_quest',{location:key});
    return '<article class="ce39-city"><header><h2>Thành phố sống · Hà Nội</h2><p>Giờ trong game <b>'+String(hour).padStart(2,'0')+':00</b></p></header>'+
      '<h3>Góc sinh hoạt ở công viên</h3><progress max="3" value="'+step+'" aria-label="Chặng đã hoàn thành"></progress>'+
      '<p>Đã hoàn thành '+step+'/3 chặng</p><div class="ce39-stops">'+stops.map(([code,label])=>
        '<button type="button" data-city-stop="'+code+'" aria-pressed="'+(code===key)+'">'+label+'</button>').join('')+'</div>'+
      '<section><h3>'+title+'</h3><p>'+description+'</p><p><small>Lịch cư dân giờ này · '+schedule[period]+'</small></p>'+content+'</section></article>';
  }
  return {render};
})();
