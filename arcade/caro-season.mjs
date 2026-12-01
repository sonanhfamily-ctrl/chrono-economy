import {withinDeadline} from './room-session.mjs?v=3.17.0';
import {onlineCaro} from './online.mjs?v=3.17.0';

const stamp=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const results={playing:'Đang thi đấu',win:'Thắng · +3 điểm',draw:'Hòa · +1 điểm',loss:'Thua · 0 điểm',expired:'Hết hạn · 0 điểm'};
const queueMessages={cancelled:'Đã hủy tìm đối thủ.',idle:'Bấm Ghép bàn khi bạn sẵn sàng.'};
const expiredSearch={offline:'Lượt tìm hết hiệu lực do mất kết nối.',season:'Lượt tìm đã hết hiệu lực khi mùa đổi.'};
const errors={
  AUTH_REQUIRED:'Hãy đăng nhập lại bằng tài khoản đã xác minh.',
  JOIN_FIRST:'Hãy tạo nhân vật trước khi ghép bàn.',
  CARO_QUEUE_BAD_REQUEST:'Lượt tìm này không hợp lệ. Hãy bấm Ghép bàn lại.',
  CARO_QUEUE_RATE_LIMIT:'Bạn vừa gửi nhiều lượt tìm. Hãy thử lại sau một phút.',
  PGRST202:'Máy chủ đang chờ cập nhật Caro theo mùa.'
};

function el(tag,text='',className=''){
  const node=document.createElement(tag);node.textContent=text;
  if(className)node.className=className;
  return node;
}
function button(label,click){const node=el('button',label);node.type='button';node.onclick=click;return node;}
function atTime(value){return stamp.format(new Date(value));}
function seasonStatus(season){
  if(!season)return 'Chưa mở mùa thí điểm.';
  if(season.status==='scheduled')return 'Mở ghép bàn lúc '+atTime(season.starts_at)+'.';
  return season.status==='ended'?'Mùa thí điểm đã kết thúc.':'Ghép bàn đang tạm dừng.';
}

export function caroSeason(ui,client,roomApi,panel){
  const pendingKey='caro.season.queue.pending';
  let pending=ui.readTab(pendingKey);
  if(!['start','cancel'].includes(pending?.action)||
     !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(pending?.ticket))pending=null;
  let view=null,activeRequest=null,tableRequest=null,roomDispose=null,timer=null,problem='',resuming=false;
  const recentLabel=el('p','','ce317-recent');recentLabel.setAttribute('role','status');
  const returnButton=button('Về màn ghép bàn',returnToQueue);returnButton.hidden=true;
  const standings=el('details','','ce317-standings');
  const tableStatus=el('p','','ce317-table-status');tableStatus.setAttribute('role','status');
  const tableWrap=el('div','','ce317-table');
  const refreshTable=button('Cập nhật bảng điểm',loadStandings);
  standings.append(el('summary','Bảng điểm mùa'),tableStatus,tableWrap,refreshTable);
  standings.ontoggle=()=>{if(standings.open)void loadStandings()};
  panel.append(recentLabel,returnButton,standings);

  async function rpc(name,params,task){
    const {data,error}=await withinDeadline(task,signal=>client.rpc('ce45_caro_'+name,params).abortSignal(signal));
    if(error)throw error;
    if(!data)throw Error('Thiếu phản hồi từ máy chủ.');
    return data;
  }

  function showRecent(recent){
    recentLabel.textContent=recent?`${recent.season} · Gặp ${recent.opponent} · ${results[recent.result]}`:'';
  }

  async function loadStandings(){
    if(!ui.active()||tableRequest)return;
    const task=new AbortController();tableRequest=task;
    refreshTable.disabled=true;tableStatus.textContent='Đang tải bảng điểm…';
    try{
      const data=await rpc('leaderboard',{},task);
      if(!ui.active()||tableRequest!==task)return;
      tableWrap.replaceChildren();
      if(!data.season){tableStatus.textContent='Bảng điểm sẽ mở khi có mùa thí điểm.';return;}
      const summary=`${data.season.name} · ${data.finished}/${data.matched} ván kết thúc · ${data.expired} ván hết hạn`;
      tableStatus.textContent=summary+(data.within_60s_pct===null?'':` · ${data.within_60s_pct}% ghép trong 60 giây`);
      if(!data.rows.length){tableWrap.append(el('p','Chưa có ván tính điểm đã kết thúc.'));return;}
      const table=el('table');table.setAttribute('aria-label','Bảng điểm mùa Caro');
      const head=el('thead'),headers=el('tr');
      for(const label of ['Hạng','Người chơi','Điểm','Thắng','Hòa','Thua']){
        const th=el('th',label);th.scope='col';headers.append(th);
      }
      head.append(headers);table.append(head);
      const body=el('tbody');
      const rows=data.mine&&!data.rows.some(row=>row.mine)?[...data.rows,{...data.mine,mine:true}]:data.rows;
      for(const row of rows){
        const tr=el('tr');
        if(row.mine)tr.className='ce317-mine';
        const name=row.mine?row.name+' · Bạn':row.name;
        for(const value of [row.rank,name,row.points,row.wins,row.draws,row.losses])tr.append(el('td',String(value)));
        body.append(tr);
      }
      table.append(body);tableWrap.append(table);
    }catch(error){
      if(ui.active()&&tableRequest===task)tableStatus.textContent=errors[error?.message]||errors[error?.code]||'Chưa tải được bảng điểm.';
    }finally{
      if(tableRequest===task){tableRequest=null;refreshTable.disabled=false;}
    }
  }

  function paint(){
    if(!ui.active()||roomDispose)return;
    const online=navigator.onLine, writing=activeRequest&&activeRequest.action!=='status';
    const state=view?.phase;
    ui.clearBoard();
    const synced=view&&!resuming;
    ui.connection(!online?'offline':problem?'retrying':synced?'ready':'connecting',
      !online?'Mất kết nối':problem?'Kết nối gián đoạn':synced?'Đã đồng bộ':'Đang đồng bộ…');
    ui.caption(view?.season?`${view.season.name} · Kết thúc ${atTime(view.season.ends_at)}`:'');
    ui.feedback(problem||(!online&&state==='waiting'?'Kết nối lại sớm để giữ lượt tìm.':
      pending&&!writing?'Chưa xác nhận thao tác. Hãy thử gửi lại.':''));
    showRecent(view?.recent);
    if(writing)ui.status(activeRequest.action==='cancel'?'Đang hủy tìm…':'Đang đăng ký tìm bàn…');
    else if(state==='waiting')ui.status(!online?'Đang chờ kết nối lại…':resuming||problem?'Đang xác nhận lượt tìm…':
      `Đang tìm đối thủ · Còn ${view.remaining} giây`);
    else if(state==='expired')ui.status(expiredSearch[view.reason]||'Đã hết thời gian tìm đối thủ.');
    else if(state==='closed')ui.status(seasonStatus(view.season));
    else ui.status(queueMessages[state]||(!online?'Đang chờ kết nối lại…':problem?'Chưa tải được trạng thái ghép bàn.':'Đang tải ghép bàn…'));

    const controls=[];
    if(state==='waiting')controls.push(['Hủy tìm',()=>requestQueue({action:'cancel',ticket:view.ticket}),!online||Boolean(writing)]);
    else if(view?.season?.open)controls.push(['Ghép bàn',()=>requestQueue({action:'start',ticket:crypto.randomUUID()}),!online||Boolean(writing)||Boolean(pending)]);
    else controls.push(['Kiểm tra lại trạng thái',()=>requestQueue({action:'status'}),!online||Boolean(activeRequest)]);
    if(pending&&!writing)controls.push(['Thử gửi lại',()=>requestQueue(pending),!online]);
    if(view?.recent&&state!=='waiting'&&!pending)controls.push(['Xem ván gần nhất',()=>enterRoom(view.recent),!online||Boolean(writing)]);
    ui.controls(controls);
  }

  function setPending(message){pending=message;ui.writeTab(pendingKey,message);}

  function schedule(){
    clearTimeout(timer);
    if(ui.active()&&!roomDispose&&!document.hidden&&navigator.onLine&&view?.phase==='waiting'){
      timer=setTimeout(()=>requestQueue({action:'status'}),problem?3000:2500);
    }
  }

  async function requestQueue(message){
    if(!ui.active()||roomDispose||!navigator.onLine||document.hidden)return;
    if(activeRequest&&(message.action==='status'||activeRequest.action!=='status'))return;
    clearTimeout(timer);
    activeRequest?.task.abort();
    const request={...message,task:new AbortController()};activeRequest=request;
    if(request.action!=='status')setPending(message);
    problem='';paint();
    let assignment;
    try{
      const next=await rpc('queue',{p_action:message.action,p_ticket:message.ticket??null},request.task);
      if(!ui.active()||request!==activeRequest)return;
      view=next;
      if(message.action!=='status'||next.phase==='matched'||
         (pending?.action==='start'&&next.ticket===pending.ticket)||
         (pending?.action==='cancel'&&['expired','cancelled','closed'].includes(next.phase)))setPending(null);
      if(next.phase==='matched')assignment=next.recent;
    }catch(error){
      if(!ui.active()||request!==activeRequest)return;
      const known=errors[error?.message]||errors[error?.code];
      problem=known||'Chưa nhận được phản hồi từ máy chủ.';
      if(known&&request.action!=='status'&&error?.code==='P0001')setPending(null);
    }finally{
      if(ui.active()&&request===activeRequest){
        activeRequest=null;resuming=false;
        if(assignment)enterRoom(assignment);
        else{paint();schedule();}
      }
    }
  }

  function enterRoom(recent){
    clearTimeout(timer);
    activeRequest?.task.abort();activeRequest=null;
    setPending(null);problem='';returnButton.hidden=true;
    showRecent(recent);
    let finished=false;
    roomDispose=onlineCaro(ui,roomApi,true,{code:recent.code,observe(board){
      const won=board.state.winner;
      if(!finished&&(board.expired||won!==null)){
        finished=true;returnButton.hidden=false;
        showRecent({...recent,result:won===null?'expired':won<0?'draw':won===board.seat?'win':'loss'});
        if(standings.open){tableRequest?.abort();tableRequest=null;void loadStandings();}
      }
      return finished?recent.season:`${recent.season} · Hạn ${atTime(recent.expires_at)}`;
    }});
  }

  function returnToQueue(){
    roomDispose?.();roomDispose=null;view=null;returnButton.hidden=true;
    paint();void requestQueue({action:'status'});
  }

  function wake(){
    if(roomDispose||!ui.active())return;
    clearTimeout(timer);
    resuming=true;
    if(document.hidden||!navigator.onLine){
      if(!navigator.onLine||activeRequest?.action==='status'){
        const request=activeRequest;activeRequest=null;request?.task.abort();
      }
      paint();return;
    }
    void requestQueue({action:'status'});
  }
  window.addEventListener('online',wake);window.addEventListener('offline',wake);document.addEventListener('visibilitychange',wake);
  paint();void requestQueue({action:'status'});
  return ()=>{
    clearTimeout(timer);activeRequest?.task.abort();tableRequest?.abort();roomDispose?.();
    window.removeEventListener('online',wake);window.removeEventListener('offline',wake);document.removeEventListener('visibilitychange',wake);
  };
}
