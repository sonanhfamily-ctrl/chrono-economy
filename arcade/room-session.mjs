const codePattern=/^[0-9A-F]{10}$/;
const pollInterval=2500;
const requestDeadline=10000;
const connectionLabels={
  idle:'Chưa vào bàn', connecting:'Đang đồng bộ…', ready:'Đã đồng bộ',
  sending:'Đang gửi thao tác…', offline:'Mất kết nối', retrying:'Kết nối gián đoạn', auth:'Cần đăng nhập lại'
};

function sameView(a,b){
  return a?.code===b.code&&a.version===b.version&&a.joined===b.joined&&
    a.state.winner===b.state.winner&&a.expired===b.expired;
}

export async function withinDeadline(task,run){
  const {signal}=task;
  let cancel;
  const stopped=new Promise((_,reject)=>{
    cancel=()=>reject(signal.reason);
    signal.addEventListener('abort',cancel,{once:true});
  });
  const deadline=setTimeout(()=>task.abort(),requestDeadline);
  try{return await Promise.race([run(signal),stopped])}
  finally{clearTimeout(deadline);signal.removeEventListener('abort',cancel)}
}

export function roomSession(ui,api,{game,key,colors,draw,resume,assignedCode}){
  const invite=!assignedCode;
  const activeKey=key+'.active',pendingKey=key+'.pending';
  if(!resume)ui.writeTab(activeKey,null);
  let pending=ui.readTab(pendingKey);
  if(typeof pending?.id!=='string'||!['create','join','move','close'].includes(pending.action))pending=null;
  const previous=pending&&['move','close'].includes(pending.action)?pending.code:
    resume?(ui.readTab(activeKey)??ui.read(key)):null;
  if(assignedCode&&pending?.code!==assignedCode){pending=null;ui.writeTab(pendingKey,null);}
  let room=assignedCode||(codePattern.test(previous)?previous:null);
  let view=null, reading=null, sending=null, timer=null, failures=0, feedback='';
  let phase=navigator.onLine?(room?'connecting':'idle'):'offline';

  const terminal=()=>view&&(view.expired||view.state.winner!==null);
  const available=()=>!pending&&!sending&&navigator.onLine;

  function paint(){
    if(!ui.active())return;
    ui.connection(phase,connectionLabels[phase]);
    if(invite)ui.lockJoin(!available());
    ui.feedback(feedback||(!sending&&pending?'Chưa xác nhận thao tác. Hãy thử gửi lại.':''));
    const controls=[];
    if(view){
      const {state,seat,joined,seats,expired}=view;
      const canWrite=available()&&phase==='ready'&&!terminal();
      ui.status(expired&&(invite||state.winner===null)?'Bàn đã hết hạn.':state.winner!==null?
        (state.winner<0?(invite?'Hòa hoặc bàn đã đóng.':'Ván hòa.'):colors[state.winner]+' thắng!'):
        joined<seats?'Chờ người chơi · '+joined+'/'+seats:
        state.turn===seat?'Đến lượt bạn · '+colors[seat]:'Đến lượt '+colors[state.turn]);
      const play=canWrite&&joined===seats&&state.turn===seat?
        move=>start('move',{code:room,version:view.version,move}):null;
      const {actions=[],detail=''}=draw(view,play,paint);
      ui.caption('Mã bàn '+room+' · Bạn chơi '+colors[seat]+(detail?' · '+detail:''));
      const code=room;
      if(invite)controls.push(['Sao chép mã',async()=>{
        let message='Mã bàn '+code;
        try{await navigator.clipboard.writeText(code);message='Đã sao chép mã '+code}catch{}
        if(room===code&&!pending)ui.feedback(message);
      }]);
      if(!terminal())controls.push([joined<seats?'Rời và đóng bàn':seats===2?'Đầu hàng':'Đóng ván',()=>{
        if(available()&&phase==='ready'&&confirm(invite?'Kết thúc bàn hiện tại?':'Đầu hàng ván tính điểm này?'))start('close',{code:room,version:view.version});
      },!canWrite]);
      controls.push(...actions);
    }else{
      ui.clearBoard();
      ui.caption(room?'Mã bàn '+room:'');
      ui.status(room?'Đang mở lại bàn…':invite?'Tạo bàn riêng hoặc nhập mã bàn được mời.':'Chưa mở được bàn đã ghép.');
    }
    if(invite&&(!room||terminal())){
      for(const seats of game==='race'?[2,3,4]:[2]){
        controls.push([game==='race'?'Tạo bàn '+seats+' người':terminal()?'Tạo bàn mới':'Tạo bàn',
          ()=>start('create',{seats}),!available()]);
      }
    }
    const saved=ui.read(key);
    if(invite&&!room&&codePattern.test(saved))controls.push(['Vào lại bàn trước',()=>{
      if(available()){room=saved;reconnect()}
    },!available()]);
    if(room&&!sending&&phase==='retrying')controls.push(['Đồng bộ lại',reconnect]);
    if(pending&&!sending)controls.push(['Thử gửi lại thao tác',()=>perform(pending),!navigator.onLine]);
    ui.controls(controls);
  }

  function adopt(next){
    if(view?.code===next.code&&next.version<view.version)return false;
    const changed=!sameView(view,next);
    room=next.code;
    if(changed){view=next;saveRoom()}
    return changed;
  }

  function saveRoom(){ui.writeTab(activeKey,room);ui.write(key,room)}

  function cancelPoll(){
    clearTimeout(timer);
    const current=reading;
    reading=null;
    current?.abort();
  }

  function schedule(){
    clearTimeout(timer);
    if(ui.active()&&room&&!terminal()&&!sending&&!document.hidden&&navigator.onLine){
      timer=setTimeout(poll,Math.min(30000,pollInterval*2**Math.min(failures,4)));
    }
  }

  function failed(error){
    failures++;
    phase=!navigator.onLine?'offline':error?.auth?'auth':'retrying';
  }

  function forgetRoom(message){
    if(ui.read(key)===room)ui.write(key,'');
    if(ui.readTab(activeKey)===room)ui.writeTab(activeKey,null);
    room=null;view=null;phase='idle';feedback=message;
  }

  async function poll(){
    if(!ui.active()||!room||sending||reading||document.hidden||!navigator.onLine)return;
    const code=room;
    const task=new AbortController();
    reading=task;
    const before=phase;
    let changed=false;
    try{
      const next=await withinDeadline(task,signal=>api.state(game,code,signal));
      if(reading!==task||!ui.active())return;
      if(next){
        changed=adopt(next);
        failures=0;
        phase='ready';
      }else{
        forgetRoom('Không tìm thấy bàn đã lưu. Bạn có thể nhập mã hoặc tạo bàn mới.');
        changed=true;
      }
    }catch(error){
      if(reading===task&&ui.active()){
        if(error?.rejected){
          forgetRoom(error.message);
          changed=true;
        }else failed(error);
      }
    }finally{
      if(reading===task){
        reading=null;
        if(changed||phase!==before)paint();
        schedule();
      }
    }
  }

  function setPending(request){pending=request;ui.writeTab(pendingKey,request)}

  function start(action,payload){
    if(ui.active()&&available())void perform({id:crypto.randomUUID(),action,...payload});
  }

  async function perform(request){
    if(!request||!ui.active()||sending||!navigator.onLine)return;
    cancelPoll();
    const task=new AbortController();
    sending=task;
    setPending(request);
    feedback='';phase='sending';paint();
    let refresh=false;
    try{
      const next=await withinDeadline(task,async signal=>{
        const existing=request.action==='join'?await api.state(game,request.code,signal):null;
        return existing??api.command(game,request,signal);
      });
      if(sending!==task||!ui.active())return;
      if(!codePattern.test(next?.code))throw Error('Thiếu mã bàn trong phản hồi.');
      if(next.state)adopt(next);
      else{
        if(room!==next.code)view=null;
        room=next.code;
        saveRoom();
        refresh=true;
      }
      failures=0;
      phase=next.state?'ready':'connecting';
      setPending(null);
    }catch(error){
      if(sending!==task||!ui.active())return;
      if(error?.rejected){
        setPending(null);
        feedback=error.message;
        phase=room?'connecting':'idle';
        refresh=true;
      }else{
        failed(error);
        if(error?.auth)feedback=error.message;
      }
    }finally{
      if(sending===task){
        sending=null;
        paint();
        if(refresh)void poll();else schedule();
      }
    }
  }

  function reconnect(){
    if(!ui.active())return;
    cancelPoll();
    if(document.hidden)return;
    if(!navigator.onLine){sending?.abort();phase='offline';paint();return;}
    if(sending)return;
    phase=room?'connecting':'idle';
    paint();
    void poll();
  }

  if(invite)ui.join(value=>{
    const code=value.trim().toUpperCase();
    if(codePattern.test(code))start('join',{code});
    else{feedback='Mã bàn cần đủ 10 ký tự từ 0–9 hoặc A–F.';paint();}
  });
  window.addEventListener('online',reconnect);
  window.addEventListener('offline',reconnect);
  document.addEventListener('visibilitychange',reconnect);
  paint();
  void poll();
  return ()=>{
    cancelPoll();
    const current=sending;
    sending=null;
    current?.abort();
    window.removeEventListener('online',reconnect);
    window.removeEventListener('offline',reconnect);
    document.removeEventListener('visibilitychange',reconnect);
  };
}
