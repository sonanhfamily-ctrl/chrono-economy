import {sudokuBoard,sudokuConflict} from './puzzles.mjs?v=3.16.0';

const levels={basic:'Cơ bản',advanced:'Nâng cao'};
const titles={sudoku:'Sudoku',mines:'Dò mìn'};
const time=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const messages={
  DAILY_SUDOKU_FULL:'Hãy điền đủ 81 ô trước khi gửi.',
  DAILY_SUDOKU_WRONG:'Lời giải chưa đúng. Hãy kiểm tra các hàng, cột và khối 3×3.',
  DAILY_MINE_START:'Hãy mở ô giữa có dấu ◎ để bắt đầu.',
  AUTH_REQUIRED:'Hãy đăng nhập lại bằng tài khoản đã xác minh.',
  JOIN_FIRST:'Hãy tạo nhân vật để lưu thử thách.',
  PGRST202:'Máy chủ đang chờ cập nhật thử thách hằng ngày.'
};

function element(tag,text='',className=''){
  const node=document.createElement(tag);
  node.textContent=text;
  if(className)node.className=className;
  return node;
}
function button(text,click){
  const node=element('button',text);
  node.type='button';node.onclick=click;
  return node;
}
function readDraft(ui,key){try{return JSON.parse(ui.read(key))}catch{return null}}

export function dailyChallenge(ui,client,game,{settings,details}){
  const lifetime=new AbortController();
  const levelKey='daily.'+game+'.level';
  let level=ui.readTab(levelKey)==='advanced'?'advanced':'basic';
  let view=null,busy=false,retry=null,timer=null,notice='';
  let sudokuCode=null,drawSudoku=null,flagMode=false,flagAttempt=null,flags=new Set();

  settings.setAttribute('role','group');settings.setAttribute('aria-label','Độ khó');
  const buttons=Object.entries(levels).map(([value,label])=>{
    const control=button(label,()=>{
      if(busy||value===level)return;
      level=value;ui.writeTab(levelKey,level);view=null;retry=null;notice='';
      clearTimeout(timer);void load();
    });
    settings.append(control);
    return [value,control];
  });

  const history=element('details','','ce316-history');
  const historyStatus=element('p','','ce316-history-status');historyStatus.setAttribute('role','status');
  const historyList=element('ul');
  let before=null,historySequence=0;
  const more=button('Xem các ngày trước',()=>fetchHistory(false));more.hidden=true;
  const reloadHistory=button('Tải lại lịch sử',()=>fetchHistory(true));reloadHistory.hidden=true;
  history.append(element('summary','Lịch sử của tôi'),historyStatus,historyList,more,reloadHistory);
  history.ontoggle=()=>{if(history.open)void fetchHistory(true)};
  details.append(history);

  async function rpc(name,args){
    const signal=AbortSignal.any([lifetime.signal,AbortSignal.timeout(10000)]);
    let cancel;
    const stopped=new Promise((_,reject)=>{
      cancel=()=>reject(signal.reason);
      if(signal.aborted)cancel();else signal.addEventListener('abort',cancel,{once:true});
    });
    try{
      const {data,error}=await Promise.race([client.rpc('ce44_daily_'+name,args).abortSignal(signal),stopped]);
      if(error)throw error;
      return data;
    }finally{signal.removeEventListener('abort',cancel)}
  }

  async function fetchHistory(reset){
    const sequence=++historySequence;
    if(reset){before=null;historyList.replaceChildren()}
    more.disabled=true;reloadHistory.hidden=true;historyStatus.textContent='Đang tải lịch sử…';
    try{
      const page=await rpc('history',{p_before:before});
      if(!ui.active()||sequence!==historySequence)return;
      for(const item of page.items){
        const row=element('li');
        const stamp=element('time',time.format(new Date(item.completed_at)));stamp.dateTime=item.completed_at;
        row.append(element('b',titles[item.game]+' · '+levels[item.level]),element('span',item.code+' · '),stamp);
        historyList.append(row);
      }
      before=page.before;
      more.hidden=before===null;
      historyStatus.textContent=historyList.children.length?'':'Bạn chưa hoàn thành thử thách nào.';
    }catch{
      if(ui.active()&&sequence===historySequence){historyStatus.textContent='Chưa tải được lịch sử.';reloadHistory.hidden=false;}
    }finally{if(sequence===historySequence)more.disabled=false;}
  }

  function load(){return run('state',{p_game:game,p_level:level})}
  function schedule(){
    clearTimeout(timer);
    function nextDay(){if(ui.active()){if(busy)timer=setTimeout(nextDay,500);else void load();}}
    timer=setTimeout(nextDay,view.reset_ms+250);
  }

  async function run(operation,args){
    if(busy||!ui.active())return;
    busy=true;retry=null;ui.feedback(notice);notice='';paint();
    let rollover=false;
    try{
      const next=await rpc(operation,args);
      if(!ui.active())return;
      const newlyCompleted=next.completed_at&&(!view||next.completed_at!==view.completed_at);
      view=next;schedule();
      if(newlyCompleted&&history.open)void fetchHistory(true);
    }catch(error){
      if(!ui.active())return;
      if(error?.message==='DAILY_DAY_CHANGED'){
        view=null;notice='Đã sang ngày game mới.';rollover=true;
      }else{
        const message=messages[error?.message]||messages[error?.code];
        ui.feedback(message||'Chưa nhận được phản hồi. Bạn có thể thử lại thao tác.');
        if(!message||operation==='state')retry=()=>run(operation,args);
      }
    }finally{
      busy=false;
      if(ui.active()){paint();if(rollover)void load()}
    }
  }

  const retryActions=()=>retry?[['Thử lại thao tác',retry]]:[];
  function paint(){
    for(const [name,control] of buttons){control.setAttribute('aria-pressed',String(name===level));control.disabled=busy;}
    if(!view){
      ui.keys(null);drawSudoku=null;
      ui.clearBoard();ui.caption('');ui.status(busy?'Đang tải thử thách…':'Chưa mở được thử thách.');ui.controls(retryActions());
      return;
    }
    ui.caption('Ngày game '+(view.day+1)+' · '+view.code+' · Đổi đề '+time.format(new Date(view.reset_at)));
    if(game==='sudoku'){
      if(sudokuCode!==view.code||!drawSudoku){
        const key='daily.sudoku.'+level+'.draft';
        const givens=Array.from(view.givens,Number),draft=readDraft(ui,key);
        const saved=draft?.code===view.code&&/^\d{81}$/.test(draft.entries)?draft.entries:'';
        const entries=givens.map((n,i)=>n||Number(saved[i]||0));
        sudokuCode=view.code;
        drawSudoku=sudokuBoard(ui,{givens,entries,incorrect:(n,i,board)=>sudokuConflict(board,i,n),
          onEdit:board=>ui.write(key,JSON.stringify({code:view.code,entries:board.join('')})),
          summary:board=>({
            message:view.completed_at?'Đã hoàn thành thử thách!':busy?'Đang xác nhận…':null,
            locked:busy||Boolean(view.completed_at)||Boolean(retry),
            actions:view.completed_at?[]:retry?retryActions():[['Gửi lời giải',()=>run('sudoku',{
              p_day:view.day,p_level:view.level,p_answer:board.join('')
            }),busy||!board.every(Boolean)]]
          })
        });
      }else drawSudoku();
      return;
    }
    paintMines();
  }

  function playMine(action,cell=null){
    return run('mines',{p_day:view.day,p_level:view.level,p_action:action,p_cell:cell,p_attempt:view.attempt});
  }

  function paintMines(){
    const {attempt,cells,start,hit,mine_count:mineCount,completed_at:completed}=view;
    const key='daily.mines.'+level+'.flags';
    if(attempt!==flagAttempt){
      const draft=readDraft(ui,key);
      flags=new Set(attempt&&draft?.attempt===attempt&&Array.isArray(draft.cells)?draft.cells:[]);
      flagAttempt=attempt;flagMode=false;
    }
    flags=new Set([...flags].filter(i=>cells[i]===null));
    const locked=busy||Boolean(retry)||Boolean(completed)||hit!==null;
    function flag(i){
      if(locked||!attempt||cells[i]!==null)return;
      if(!flags.delete(i)&&flags.size<mineCount)flags.add(i);
      ui.write(key,JSON.stringify({attempt,cells:[...flags]}));paintMines();
    }
    function select(i){
      if(!attempt&&i!==start){ui.feedback(messages.DAILY_MINE_START);return;}
      if(flagMode){flag(i);return;}
      if(cells[i]===null&&!flags.has(i))void playMine('reveal',i);
    }
    ui.status(completed?'Đã hoàn thành thử thách!':busy?'Đang mở ô…':hit!==null?'Bạn đã chạm mìn.':
      attempt?'Cờ '+flags.size+'/'+mineCount+' · '+cells.filter(n=>n!==null).length+'/'+(81-mineCount)+' ô an toàn':'Mở ô giữa đánh dấu ◎ để bắt đầu.');
    ui.board(9,cells.map((n,i)=>{
      const first=!attempt&&i===start,isHit=i===hit,open=n!==null;
      const text=isHit?'✹':open?(n||''):first?'◎':flags.has(i)?'⚑':'';
      const label='Ô '+(i+1)+' · '+(isHit?'Mìn':open?n+' mìn kề':first?'Ô mở đầu an toàn':flags.has(i)?'Cắm cờ':'Chưa mở');
      return {text,label,className:isHit?'danger':open?'open':first?'ce316-first-cell':''};
    }),locked?null:select,locked?null:flag);
    ui.controls(retry?retryActions():completed?[]:hit!==null?
      [['Chơi lại cùng đề',()=>playMine('restart'),busy]]:attempt?
      [[flagMode?'Cắm cờ · Bật':'Chế độ cắm cờ',()=>{flagMode=!flagMode;paintMines()},busy]]:
      [['Mở ô giữa',()=>playMine('reveal',start),busy]]);
  }

  void load();
  return ()=>{clearTimeout(timer);lifetime.abort()};
}
