export function onlineCaro(ui,api){
  let room=null,busy=false,started=false,revision=0,last='';
  const name=side=>side===1?'Xanh':'Đỏ';
  const hint='Mã bàn 10 ký tự. Chia sẻ cho một người bạn.';
  async function pull(){
    if(!room||!ui.active()||busy)return;
    const expected=revision;
    try{
      const next=await api.state(room);
      if(!ui.active()||expected!==revision)return;
      if(!next){ui.status('Không tìm thấy bàn. Bạn có thể nhập mã hoặc tạo bàn mới.');return}
      const key=[next.code,next.moves,next.outcome,next.ready,next.expired].join(':');
      if(key!==last){last=key;draw(next)}
    }catch{
      if(ui.active())ui.caption('Chưa đồng bộ được. Đang thử lại…');
    }
  }
  async function perform(action,payload){
    if(busy||!ui.active())return;
    busy=true;revision++;last='';
    try{
      const result=await api.action(action,payload);
      if(!ui.active())return;
      room=result.code;
      ui.write('caro.room',room);
    }catch(error){
      if(ui.active())ui.status(error.message);
      return;
    }finally{busy=false}
    await pull();
    if(!started&&ui.active()){
      started=true;
      ui.tick(pull,2500);
    }
  }
  function draw(state){
    const active=state.outcome===null&&!state.expired;
    const turn=state.moves%2+1;
    ui.status(state.expired?'Bàn đã hết hạn.':!active?
      (state.outcome===0?'Ván hòa hoặc bàn đã hủy.':name(state.outcome)+' thắng!'):
      !state.ready?'Đang chờ người thứ hai':turn===state.side?'Đến lượt bạn · '+name(turn):'Đến lượt đối thủ · '+name(turn));
    ui.caption('Mã bàn '+state.code+' · Bạn là '+name(state.side));
    ui.board(15,state.board.map(n=>({
      text:n===1?'×':n===2?'○':'',className:n===1?'blue':n===2?'red':'',label:n?name(n):'Ô trống'
    })),active&&state.ready&&turn===state.side?i=>{
      if(!state.board[i])perform('caro_move',{code:room,cell:i,moves:state.moves});
    }:null);
    ui.controls(active?[
      ['Sao chép mã bàn',async()=>{try{await navigator.clipboard.writeText(state.code);ui.caption('Đã sao chép mã '+state.code)}catch{ui.caption('Mã bàn '+state.code)}}],
      [state.ready?'Đầu hàng':'Hủy bàn',()=>{if(confirm('Đóng ván cờ hiện tại?'))perform('caro_leave',{code:room})}]
    ]:[['Tạo bàn mới',()=>perform('caro_create',{})]]);
  }
  ui.status(hint);
  const recent=ui.read('caro.room');
  ui.controls([['Tạo bàn',()=>perform('caro_create',{})],
    ...(recent?[['Vào lại bàn trước',()=>perform('caro_join',{code:recent})]]:[])]);
  ui.join(code=>perform('caro_join',{code}));
}
