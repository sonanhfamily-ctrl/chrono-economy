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
export function mount(root,{storageKey='guest',scope='',online,daily,season,initialGame,onGame}={}){
  let revision=0,disposeGame=null;
  const stop=()=>{revision++;disposeGame?.();disposeGame=null};
  const remote=['online','Cờ caro qua mã mời','2 tài khoản · Trực tuyến',
    'Tạo bàn rồi gửi mã cho bạn. Ván chơi hết theo luật bàn cờ tăng 8 Giải trí và 4 Xã hội, tối đa một lần mỗi ngày game.'];
  const network=games.slice(1,6).map(([key,title,,help])=>['match:'+key,title,'Bàn trực tuyến · Mã mời',help]);
  const ranked=['caro:season','Caro theo mùa','Hai người · Ghép bàn',
    'Chủ động ghép với người đang tìm. Thắng +3 điểm, hòa +1 điểm.'];
  const onlineGames=online?[remote,...(season?[ranked]:[]),...network]:[];
  const dailyGames=[
    ['daily:sudoku','Sudoku hằng ngày','Thử thách · Hai mức độ','Điền đủ 81 ô rồi gửi lời giải để ghi nhận hoàn thành.'],
    ['daily:mines','Dò mìn hằng ngày','Thử thách · Hai mức độ','Mở hết ô an toàn. Dùng chế độ cắm cờ hoặc nhấp chuột phải để đánh dấu.']
  ];
  const sections=[
    ...(online?[['online','Bàn trực tuyến',onlineGames]]:[]),
    ...(daily?[['daily','Thử thách hằng ngày',dailyGames]]:[]),
    ['local','Cùng thiết bị',games.slice(0,6)],
    ['solo','Chơi một mình',games.slice(6)]
  ];
  function gameIcon(key){
    const icon=element('img','','arcade-game-icon');
    const name=key==='online'||key==='caro:season'?'caro':key.split(':').at(-1);
    icon.src=new URL('../assets/ui/games/'+name+'.svg',import.meta.url).href;
    icon.alt='';
    icon.width=52;icon.height=52;
    return icon;
  }
  const fold=value=>value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d');
  let mode=daily&&initialGame?.startsWith('daily:')?'daily':sections[0][0],query='';
  function lobby(){
    stop();onGame?.(null);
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
      summary.textContent=label+' · '+matches.length+(mode==='online'&&season?' lựa chọn':' trò');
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
  async function open(game,resume=false,openCode=null){
    stop();
    const token=revision,active=()=>token===revision&&root.isConnected;
    const [key,title,mode,help]=game;
    const rankedGame=key==='caro:season';
    const inviteGame=key==='online'||key.startsWith('match:');
    const remoteGame=inviteGame||rankedGame;
    const dailyGame=key.startsWith('daily:');
    onGame?.(remoteGame||dailyGame?key:null);
    const hero=element('div','','ce37-toolbar');
    const heading=element('h2',title);
    heading.tabIndex=-1;
    hero.append(gameIcon(key),heading,button('Danh sách trò',lobby),...(remoteGame||dailyGame?[]:[button('Chơi lại',()=>open(game))]));
    const status=element('p','Đang tải…','ce37-status');
    status.setAttribute('role','status');
    const area=element('div','','ce37-area');
    area.tabIndex=0;area.setAttribute('aria-label',title);
    const controls=element('div','','ce37-controls'),caption=element('p','','ce37-caption');
    const connection=element('p','','ce315-connection'),feedback=element('p','','ce315-feedback');
    connection.setAttribute('role','status');feedback.setAttribute('role','status');
    const boardPanel=element('section','','ce43-board-panel');
    const sidePanel=element('aside','','ce43-game-panel');
    const layout=element('div','','ce43-game-layout');
    const settings=element('div','','ce316-settings');
    const details=element('div','','ce316-details');
    if(dailyGame){
      caption.classList.add('ce316-meta');
      boardPanel.append(settings,caption,status,feedback,area);
      sidePanel.append(element('p',help),controls,details);
    }else if(remoteGame){
      const boardHeader=element('div','','ce315-board-header');
      boardHeader.append(status,connection);
      boardPanel.append(boardHeader,feedback,area);
    }else boardPanel.append(status,area);
    if(!dailyGame)sidePanel.append(element('small',mode),element('p',help),controls,caption);
    if(remoteGame)sidePanel.append(details);
    layout.append(boardPanel,sidePanel);
    root.classList.add('ce43-playing');
    root.replaceChildren(hero,layout);
    heading.focus({preventScroll:true});
    let keyboard=null, start=null, backdrop=null;
    const arrows={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
    area.onkeydown=e=>{if(keyboard?.(e.key)){e.preventDefault()}};
    const legacyPrefix='chrono.arcade.'+storageKey+'.';
    const prefix='chrono.arcade.'+scope+'.'+storageKey+'.';
    let joinInput=null,joinButton=null;
    const ui={
      active,openCode,
      join:run=>{
        const form=element('form','','ce37-controls'),label=element('label','Mã bàn ');
        joinInput=element('input');joinInput.required=true;joinInput.maxLength=14;
        joinInput.autocomplete='off';joinInput.autocapitalize='characters';joinInput.spellcheck=false;
        joinButton=element('button','Vào bàn');
        label.append(joinInput);form.append(label,joinButton);
        form.onsubmit=e=>{e.preventDefault();e.stopPropagation();run(joinInput.value)};
        caption.before(form);
      },
      lockJoin:locked=>{joinInput.disabled=locked;joinButton.disabled=locked},
      status:text=>{if(active()&&status.textContent!==text)status.textContent=text},
      caption:text=>{if(active()&&caption.textContent!==text)caption.textContent=text},
      connection:(state,text)=>{
        if(connection.dataset.state!==state){connection.dataset.state=state;connection.textContent=text;}
      },
      feedback:text=>{if(active()&&feedback.textContent!==text)feedback.textContent=text},
      clearBoard:()=>{area.replaceChildren()},
      controls:items=>{
        if(active())controls.replaceChildren(...items.map(([label,run,disabled])=>{
          const control=button(label,run);
          control.disabled=Boolean(disabled);
          return control;
        }));
      },
      random:n=>Math.floor(Math.random()*n),
      read:name=>{try{return localStorage.getItem(prefix+name)??localStorage.getItem(legacyPrefix+name)}catch{return null}},
      write:(name,value)=>{try{localStorage.setItem(prefix+name,String(value))}catch{}},
      readTab:name=>{try{return JSON.parse(sessionStorage.getItem(prefix+name))}catch{return null}},
      writeTab:(name,value)=>{
        try{
          const key=prefix+name;
          if(value)sessionStorage.setItem(key,JSON.stringify(value));else sessionStorage.removeItem(key);
        }catch{}
      },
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
      board:(width,cells,pick,flag,layout)=>{
        if(!active())return;
        const current=document.activeElement;
        const focused=area.contains(current)?current.dataset.cell:null;
        const grid=element('div','','ce37-board');
        grid.dataset.game=key;
        grid.style.setProperty('--columns',width);
        cells.forEach((cell,i)=>{
          const selectable=pick&&cell.interactive!==false;
          const node=selectable?button(String(cell.text??''),()=>pick(i)):element('div',String(cell.text??''));
          node.className='ce37-cell '+(cell.className||'');
          node.dataset.cell=i;
          if(cell.kind)node.dataset.tile=cell.kind;
          node.setAttribute('aria-label',String(cell.label||'Ô '+(i+1)));
          if(flag)node.oncontextmenu=e=>{e.preventDefault();flag(i)};
          grid.append(node);
        });
        if(layout){
          grid.dataset.layout=layout.name;
          if(!backdrop){
            const unit=60;
            backdrop=element('canvas','','ce-board-backdrop');
            backdrop.width=width*unit;backdrop.height=cells.length/width*unit;
            backdrop.setAttribute('aria-hidden','true');
            const context=backdrop.getContext('2d');
            if(context){context.scale(unit,unit);layout.paint(context);}
          }
          grid.append(backdrop);
        }
        area.replaceChildren(grid);
        if(focused!=null){
          const next=grid.children[Number(focused)];
          (next?.tagName==='BUTTON'?next:area).focus({preventScroll:true});
        }
      }
    };
    try{
      if(rankedGame){
        const module=await import('./caro-season.mjs?v=3.18.0');
        if(active())disposeGame=module.caroSeason(ui,season,online,details);
        return;
      }
      if(dailyGame){
        const module=await import('./daily.mjs?v=3.16.0');
        if(active())disposeGame=module.dailyChallenge(ui,daily,key.slice(6),{settings,details});
        return;
      }
      if(inviteGame){
        const [module,{mountRoomList}]=await Promise.all([
          key==='online'?import('./online.mjs?v=3.18.0'):import('./match.mjs?v=3.18.0'),
          import('./room-list.mjs?v=3.18.0')
        ]);
        if(!active())return;
        const rooms=mountRoomList(ui,online,details,entry=>{
          const route=entry.game==='caro'?'online':'match:'+entry.game;
          const target=onlineGames.find(item=>item[0]===route);
          if(target&&active())void open(target,true,entry.code);
        });
        ui.showRooms=rooms.show;ui.openRooms=rooms.open;
        let disposeRoom;
        disposeGame=()=>{disposeRoom?.();rooms.dispose();};
        const resumeRoom=resume&&!rooms.hasPending;
        disposeRoom=key==='online'?module.onlineCaro(ui,online,resumeRoom):module.match(ui,online,key.slice(6),resumeRoom);
        return;
      }
      const library=await (games.indexOf(game)<6?import('./boards.mjs?v=3.16.1'):import('./puzzles.mjs?v=3.16.0'));
      if(active()){await library[key](ui);area.focus({preventScroll:true})}
    }catch{
      if(active())status.textContent=dailyGame?'Không tải được thử thách. Hãy tải lại trang.':remoteGame?'Không tải được bàn chơi. Hãy tải lại trang.':'Không tải được trò chơi. Hãy thử Chơi lại.';
    }
  }
  const saved=[...onlineGames,...(daily?dailyGames:[])].find(game=>game[0]===initialGame);
  if(saved)void open(saved,true);else lobby();
  return stop;
}
