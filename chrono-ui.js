'use strict';
// V3.21b · Giao diện Chrono Đông Sơn: chọn giao diện, vòng tiến độ mặt trống, hiệu ứng chuyển mục.
// Tệp nạp trong <head> (không defer) để gắn data-theme trước khi trang vẽ, tránh nháy giao diện cũ.
window.CEChrono=(()=>{
  const KEY='ce.theme';
  const themes=[['chrono','Chrono Đông Sơn'],['simple','Giao diện đơn giản'],['classic','Giao diện cũ']];
  const root=document.documentElement;
  const read=()=>{try{const value=localStorage.getItem(KEY);return themes.some(([key])=>key===value)?value:'chrono'}catch{return 'chrono'}};
  const lowQuality=()=>{try{return localStorage.getItem('ce32.quality')==='low'}catch{return false}};
  let current=read();

  function apply(theme=current){
    current=themes.some(([key])=>key===theme)?theme:'chrono';
    root.dataset.theme=current==='classic'?'classic':'chrono';
    root.dataset.fx=current==='simple'||lowQuality()?'low':'full';
    return current;
  }
  function set(theme){
    apply(theme);
    try{localStorage.setItem(KEY,current)}catch{}
  }
  function control(){
    const label=document.createElement('label');
    label.className='ce-theme-pick';
    label.append('Giao diện');
    const select=document.createElement('select');
    for(const [key,name] of themes){
      const option=document.createElement('option');
      option.value=key;option.textContent=name;option.selected=key===current;
      select.append(option);
    }
    select.onchange=()=>set(select.value);
    label.append(select);
    return label;
  }
  const reducedMotion=()=>typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Chạy fn (thường là render) trong một View Transition nếu trình duyệt hỗ trợ và người dùng không giảm chuyển động.
  function transition(fn){
    if(root.dataset.theme!=='chrono'||root.dataset.fx==='low'||reducedMotion()||typeof document.startViewTransition!=='function'){fn();return}
    const t=document.startViewTransition(fn);
    t.updateCallbackDone.catch(error=>setTimeout(()=>{throw error}));
    t.finished.catch(()=>{});
  }
  // Vòng tiến độ: ba cung cho ba chặng quanh ngôi sao 14 cánh của mặt trống Ngọc Lũ.
  const STAR='M60 34L62.2 50.3L71.3 36.6L66.2 52.2L80.3 43.8L69 55.7L85.3 54.2L70 60L85.3 65.8L69 64.3L80.3 76.2L66.2 67.8L71.3 83.4L62.2 69.7L60 86L57.8 69.7L48.7 83.4L53.8 67.8L39.7 76.2L51 64.3L34.7 65.8L50 60L34.7 54.2L51 55.7L39.7 43.8L53.8 52.2L48.7 36.6L57.8 50.3Z';
  const ARCS=['M63.6 8.1A52 52 0 0 1 106.7 82.8','M103.1 89.1A52 52 0 0 1 16.9 89.1','M13.3 82.8A52 52 0 0 1 56.4 8.1'];
  function ring(step){
    const done=Math.max(0,Math.min(3,Math.floor(Number(step)||0)));
    const finished=done===3;
    const arcs=ARCS.map((d,i)=>{
      const color=finished?'#e8b860':i<done?'#5ee8c1':i===done?'#5ee8c1':'#26345c';
      const dash=!finished&&i===done?' stroke-dasharray="3 4"':'';
      return '<path d="'+d+'" stroke="'+color+'" stroke-width="7"'+dash+'/>';
    }).join('');
    const label=finished?'Đã hoàn thành cả 3 chặng':'Đã xong '+done+' trên 3 chặng';
    return '<svg class="ce-ring" viewBox="0 0 120 120" role="img" aria-label="'+label+'" fill="none">'+arcs+
      (finished?'<circle cx="60" cy="60" r="40" stroke="#e8b860" stroke-dasharray="1 3"/>':'')+
      '<path d="'+STAR+'" fill="'+(done===0?'#7f8db3':'#e8b860')+'"/></svg>';
  }
  apply();
  return {themes,apply,set,current:()=>current,control,transition,ring};
})();
