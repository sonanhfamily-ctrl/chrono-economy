const games=[
 ['caro','Cờ caro','2 người · Cùng thiết bị','Nối ít nhất 5 quân theo hàng ngang, dọc hoặc chéo.'],
 ['reversi','Cờ lật','2 người · Cùng thiết bị','Kẹp quân đối thủ giữa hai quân của bạn để lật.'],
 ['chess','Cờ vua','2 người · Cùng thiết bị','Chọn quân và ô đích. Có nhập thành, bắt tốt qua đường và phong cấp.'],
 ['xiangqi','Cờ tướng','2 người · Cùng thiết bị','Chọn quân rồi chọn điểm đến. Bản giao hữu xử hòa khi lặp thế ba lần hoặc 120 nửa lượt không ăn quân.'],
 ['go','Cờ vây 9×9','2 người · Cùng thiết bị','Bắt quân bằng cách chặn hết khí. Hai lượt bỏ liên tiếp chốt điểm diện tích, Trắng cộng 6,5. Bắt quân cần loại khỏi bàn trước khi bỏ lượt.'],
 ['race','Cờ cá ngựa','2–4 người · Cùng thiết bị','Gieo 6 để xuất quân hoặc được lượt thêm. Qua một vòng, vào đường về và gieo vừa đủ để cán đích. Cửa ra là ô an toàn.'],
 ['numberMerge','Gộp số 2048','Một người','Vuốt, dùng phím mũi tên hoặc bấm nút để gộp các ô cùng số.'],
 ['mines','Dò mìn','Một người','Ô mở đầu an toàn. Bật chế độ cắm cờ hoặc nhấp chuột phải để đánh dấu.'],
 ['sudoku','Sudoku','Một người','Điền 1–9 sao cho mỗi hàng, cột và khối 3×3 có đủ chín số.'],
 ['pipes','Nối ống màu','Một người','Chạm đầu số rồi chạm các ô liền kề để vẽ. Nối các cặp cùng số và tránh cắt đường.']
];
const element=(tag,text,cls)=>{
  const node=document.createElement(tag);
  if(text)node.textContent=text;
  if(cls)node.className=cls;
  return node;
};
function button(text,action){
  const node=element('button',text);
  node.type='button';node.onclick=action;
  return node;
}
export function mount(root,{storageKey='guest',online}={}){
  let revision=0,timer=null;
  const stop=()=>{if(timer!==null){clearInterval(timer);timer=null}};
  const remote=['online','Cờ caro qua mã mời','2 tài khoản · Trực tuyến',
    'Tạo bàn rồi gửi mã cho bạn. Ván chơi hết theo luật bàn cờ tăng 8 Giải trí và 4 Xã hội, tối đa một lần mỗi ngày game.'];
  const network=games.slice(1,6).map(([key,title,,help])=>['match:'+key,title,'Bàn trực tuyến · Mã mời',help]);
  const sections=[
    ...(online?[['online','Bàn trực tuyến',[remote,...network]]]:[]),
    ['local','Cùng thiết bị',games.slice(0,6)],
    ['solo','Chơi một mình',games.slice(6)]
  ];
  function gameIcon(key){
    const icon=element('img','','arcade-game-icon');
    const name=key==='online'?'caro':key.replace('match:','');
    icon.src=new URL('../assets/ui/games/'+name+'.svg',import.meta.url).href;
    icon.alt='';
    icon.width=52;icon.height=52;
    return icon;
  }
  const fold=value=>value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d');
  let mode=sections[0][0],query='';
  function lobby(){
    revision++;stop();
    const hero=element('header','','ce43-arcade-hero');
    const intro=element('div');
    intro.append(element('h2','Khu Giải Trí'),element('p','Mời bạn vào bàn riêng hoặc chọn một trò chơi nhanh.'));
    hero.append(intro);
    const filters=element('div','','ce43-arcade-filters');
    filters.setAttribute('aria-label','Chế độ chơi');
    const searchLabel=element('label','Tìm trò chơi','ce43-arcade-search');
    const search=element('input');
    search.type='search';search.placeholder='Ví dụ: Cờ vua';search.value=query;
    searchLabel.append(search);
    const summary=element('p','','ce43-arcade-summary');
    summary.setAttribute('aria-live','polite');
    const grid=element('div','','ce37-games ce43-game-grid');
    const filtersByMode=sections.map(([key,label])=>{
      const control=button(label,()=>{mode=key;paint()});
      filters.append(control);
      return [key,control];
    });
    function paint(){
      for(const [key,control] of filtersByMode)control.setAttribute('aria-pressed',String(key===mode));
      const [,label,subset]=sections.find(([key])=>key===mode);
      const matches=subset.filter(game=>fold(game[1]).includes(fold(query.trim())));
      summary.textContent=label+' · '+matches.length+' trò';
      grid.replaceChildren(...matches.map(game=>{
        const node=button('',()=>open(game));
        const key=game[0].replace('match:','');
        node.dataset.game=key;
        const words=element('span','','ce38-card-copy');
        words.append(element('b',game[1]),element('small',game[2]));
        node.append(gameIcon(key),words,element('span','›','ce43-game-arrow'));
        return node;
      }));
      if(!matches.length)grid.append(element('p','Không tìm thấy trò trong chế độ này.'));
    }
    search.oninput=()=>{query=search.value;paint()};
    const bar=element('div','','ce43-arcade-bar');bar.append(filters,searchLabel);
    root.classList.remove('ce43-playing');
    root.replaceChildren(hero,bar,summary,grid);
    paint();
  }
  async function open(game){
    stop();
    const token=++revision,active=()=>token===revision&&root.isConnected;
    const [key,title,mode,help]=game;
    const hero=element('div','','ce37-toolbar');
    const heading=element('h2',title);
    heading.tabIndex=-1;
    hero.append(gameIcon(key),heading,button('Danh sách trò',lobby),...(key==='online'||key.startsWith('match:')?[]:[button('Chơi lại',()=>open(game))]));
    const status=element('p','Đang tải…','ce37-status');
    status.setAttribute('role','status');
    const area=element('div','','ce37-area');
    area.tabIndex=0;area.setAttribute('aria-label',title);
    const controls=element('div','','ce37-controls'),caption=element('p','','ce37-caption');
    const boardPanel=element('section','','ce43-board-panel');
    const sidePanel=element('aside','','ce43-game-panel');
    const layout=element('div','','ce43-game-layout');
    boardPanel.append(status,area);
    sidePanel.append(element('small',mode),element('p',help),controls,caption);
    layout.append(boardPanel,sidePanel);
    root.classList.add('ce43-playing');
    root.replaceChildren(hero,layout);
    heading.focus({preventScroll:true});
    let keyboard=null, start=null;
    const arrows={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
    area.onkeydown=e=>{if(keyboard?.(e.key)){e.preventDefault()}};
    const prefix='chrono.arcade.'+storageKey+'.';
    const ui={
      active,
      tick:(run,interval)=>{stop();timer=setInterval(()=>{if(active())run();else stop()},interval)},
      join:run=>{
        const form=element('form','','ce37-controls'),label=element('label','Mã bàn ');
        const input=element('input');input.required=true;input.maxLength=10;input.pattern='[0-9a-fA-F]{10}';
        label.append(input);form.append(label,element('button','Vào bàn'));
        form.onsubmit=e=>{e.preventDefault();e.stopPropagation();run(input.value.trim())};
        caption.before(form);
      },

      status:text=>{if(active())status.textContent=text},
      caption:text=>{if(active())caption.textContent=text},
      controls:items=>{if(active())controls.replaceChildren(...items.map(([label,run])=>button(label,run)))},
      random:n=>Math.floor(Math.random()*n),
      read:name=>{try{return localStorage.getItem(prefix+name)}catch{return null}},
      write:(name,value)=>{try{localStorage.setItem(prefix+name,String(value))}catch{}},
      keys:fn=>{keyboard=fn},
      directions:move=>{
        keyboard=key=>{if(!arrows[key])return false;move(arrows[key]);return true};
        area.classList.add('swipe');
        area.onpointerdown=e=>{if(e.isPrimary)start=[e.clientX,e.clientY]};
        area.onpointercancel=()=>{start=null};
        area.onpointerup=e=>{
          if(!start)return;
          const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
          if(Math.max(Math.abs(dx),Math.abs(dy))>20)move(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');
        };
      },
      board:(width,cells,pick,flag)=>{
        if(!active())return;
        const current=document.activeElement;
        const focused=area.contains(current)?current.dataset.cell:null;
        const grid=element('div','','ce37-board');
        grid.dataset.game=key;
        grid.style.setProperty('--columns',width);
        cells.forEach((cell,i)=>{
          const node=pick?button(String(cell.text??''),()=>pick(i)):element('div',String(cell.text??''));
          node.className='ce37-cell '+(cell.className||'');
          node.dataset.cell=i;
          node.setAttribute('aria-label',String(cell.label||'Ô '+(i+1)));
          if(flag)node.oncontextmenu=e=>{e.preventDefault();flag(i)};
          grid.append(node);
        });
        area.replaceChildren(grid);
        if(focused!=null)grid.children[Number(focused)]?.focus({preventScroll:true});
      }
    };
    try{
      if(key.startsWith('match:')){
        const remoteGame=await import('./match.mjs');
        if(active())remoteGame.match(ui,online.match,key.slice(6));
        return;
      }
      if(key==='online'){
        const remoteGame=await import('./online.mjs');
        if(active())remoteGame.onlineCaro(ui,online);
        return;
      }
      const library=await (games.indexOf(game)<6?import('./boards.mjs'):import('./puzzles.mjs'));
      if(active()){await library[key](ui);area.focus({preventScroll:true})}
    }catch{
      if(active())status.textContent='Không tải được trò chơi. Hãy thử Chơi lại.';
    }
  }
  lobby();
  return stop;
}
