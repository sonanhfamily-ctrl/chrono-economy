import {confirmRoomExit,roomExitMessage,withinDeadline} from './room-session.mjs?v=3.18.0';

const names={caro:'Cờ caro',chess:'Cờ vua',xiangqi:'Cờ tướng',go:'Cờ vây 9×9',reversi:'Cờ lật',race:'Cờ cá ngựa'};

function element(tag,text='',cls=''){
  const node=document.createElement(tag);node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
function button(text,run){const node=element('button',text);node.type='button';node.onclick=run;return node;}

export function mountRoomList(ui,api,host,select){
  const pendingKey='myrooms.exit.pending';
  let pending=ui.readTab(pendingKey);
  if(!Object.hasOwn(names,pending?.game)||!/^[0-9A-F]{10}$/.test(pending?.code)||
     typeof pending?.id!=='string'||typeof pending?.waiting!=='boolean')pending=null;
  let visible=false,blocked=false,task=null,rooms=null,notice='';
  const details=element('details','','ce318-rooms');
  const summary=element('summary','Bàn của tôi');
  const status=element('p','','ce318-room-status');status.setAttribute('role','status');
  const list=element('ul','','ce318-room-list');
  const refresh=button('Làm mới danh sách',()=>{notice='';void load();});
  const retry=button('Thử đóng lại',()=>release(pending));
  details.append(summary,status,list,refresh,retry);host.append(details);
  details.ontoggle=()=>{if(details.open)void load();};

  function paint(){
    if(!ui.active())return;
    const locked=Boolean(task)||blocked||!navigator.onLine;
    summary.textContent=rooms?`Bàn của tôi (${rooms.length})`:'Bàn của tôi';
    status.textContent=task?(task.exit?'Đang xử lý thoát bàn…':'Đang tải danh sách…'):
      notice||(pending?'Chưa xác nhận thao tác thoát bàn.':rooms?.length===0?'Bạn chưa có bàn mở.':'');
    refresh.disabled=locked;retry.hidden=!pending||Boolean(task?.exit);retry.disabled=locked;
    list.replaceChildren(...(rooms||[]).map(room=>{
      const row=element('li','','ce318-room');row.dataset.room=room.code;
      const info=element('p',room.code+' · '+(room.waiting?`Chờ ${room.joined}/${room.seats}`:'Đang chơi')+
        (room.owned?' · Chủ bàn':''));
      const actions=element('div','','ce37-controls');
      const enter=button('Vào lại',()=>select(room));
      enter.setAttribute('aria-label','Vào lại '+room.code);
      const exit=button(room.waiting?(room.owned?'Đóng bàn chờ':'Rời bàn chờ'):'Thoát bàn',()=>{
        if(confirmRoomExit(room))void release({id:crypto.randomUUID(),game:room.game,code:room.code,waiting:room.waiting});
      });
      enter.disabled=exit.disabled=locked||Boolean(pending);
      actions.append(enter,exit);
      row.append(element('strong',names[room.game]),info,actions);
      return row;
    }));
  }

  async function load(){
    if(!ui.active()||!visible||task||!navigator.onLine)return;
    const current={controller:new AbortController(),exit:false};task=current;paint();
    try{
      const next=await withinDeadline(current.controller,signal=>api.rooms(signal));
      if(ui.active()&&task===current)rooms=next;
    }catch(error){
      if(ui.active()&&task===current)notice=error.message||'Chưa tải được danh sách bàn.';
    }finally{if(task===current){task=null;paint();}}
  }

  async function release(request){
    if(!request||!ui.active()||task||blocked||!navigator.onLine)return;
    const current={controller:new AbortController(),exit:true};task=current;
    pending=request;ui.writeTab(pendingKey,request);notice='';paint();
    let reload=false;
    try{
      const result=await withinDeadline(current.controller,signal=>api.command(request.game,{...request,action:'exit'},signal));
      if(!ui.active()||task!==current)return;
      notice=roomExitMessage(result.kind);
      rooms=rooms?.filter(room=>room.game!==request.game||room.code!==request.code)??null;
      const key=request.game==='caro'?'caro.room':'match.'+request.game;
      if(ui.read(key)===request.code)ui.write(key,'');
      if(ui.readTab(key+'.active')===request.code)ui.writeTab(key+'.active',null);
      pending=null;ui.writeTab(pendingKey,null);reload=true;
    }catch(error){
      if(!ui.active()||task!==current)return;
      if(error?.rejected){pending=null;ui.writeTab(pendingKey,null);notice=error.message;reload=true;}
      else notice='Chưa xác nhận thao tác thoát bàn. Bạn có thể thử lại.';
    }finally{
      if(task===current){task=null;paint();if(reload)void load();}
    }
  }

  function open(){if(details.open)void load();else details.open=true;}
  function show(next,lock){
    if(visible===next&&blocked===lock)return;
    const entering=next&&!visible;
    visible=next;blocked=lock;host.hidden=!visible;paint();
    if(entering&&(pending||details.open))open();
  }
  function reconnect(){paint();if(visible&&details.open)void load();}
  window.addEventListener('online',reconnect);window.addEventListener('offline',reconnect);
  host.hidden=true;paint();
  return {show,open,hasPending:Boolean(pending),dispose(){
    const current=task;task=null;current?.controller.abort();
    window.removeEventListener('online',reconnect);window.removeEventListener('offline',reconnect);
  }};
}
