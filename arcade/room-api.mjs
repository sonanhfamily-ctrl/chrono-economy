const actions={create:'caro_create',join:'caro_join',move:'caro_move',close:'caro_leave'};
const messages={
  ROOM_CHANGED:'Bàn đã đổi trạng thái. Hãy kiểm tra lại trước khi thoát.',
  ROOM_UNAVAILABLE:'Không còn bàn này trong danh sách của bạn.',
  ROOM_BAD_REQUEST:'Thông tin bàn không hợp lệ.',
  REQUEST_CONFLICT:'Mã thao tác đã được dùng cho yêu cầu khác.',
  PGRST202:'Máy chủ cần migration 28 để quản lý bàn.'
};

function requestError(message, {rejected=false, auth=false}={}){
  return Object.assign(new Error(message),{rejected,auth});
}

function rpcError(error,status){
  if(status===401||status===403||error.message==='AUTH_REQUIRED'){
    return requestError('Hãy đăng nhập lại bằng tài khoản đã xác minh.',{auth:true});
  }
  const rejected=/^(P0001|22|23)/.test(error.code||'');
  return requestError(messages[error.message]||messages[error.code]||
    (rejected?error.message:'Máy chủ bàn chơi chưa phản hồi.'),{rejected});
}

export function roomApi(client,{url,key},uid){
  return {
    async rooms(signal){
      const {data,error,status}=await client.rpc('ce46_arcade_rooms').abortSignal(signal);
      if(error)throw rpcError(error,status);
      return data;
    },
    async state(game,code,signal){
      const isCaro=game==='caro';
      const {data,error,status}=await client.rpc('ce46_arcade_state',{p_game:game,p_code:code}).abortSignal(signal);
      if(error)throw rpcError(error,status);
      if(!data)return null;
      if(!isCaro){
        if(data.game!==game)throw requestError('Mã bàn thuộc một môn cờ khác.',{rejected:true});
        return data;
      }
      return {
        code:data.code, seats:2, joined:data.ready?2:1, seat:data.side-1,
        version:data.moves, expired:data.expired,
        state:{board:data.board,turn:data.moves%2,winner:data.outcome===null?null:data.outcome-1}
      };
    },
    async command(game,{id,action,...payload},signal){
      const {data:{session},error:authError}=await client.auth.getSession();
      if(signal.aborted)throw signal.reason;
      if(authError?.status===0)throw requestError('Chưa kiểm tra được phiên đăng nhập.');
      if(session?.user.id!==uid)throw requestError('Hãy đăng nhập lại để gửi thao tác.',{auth:true});

      if(action==='exit'){
        const {data,error,status}=await client.rpc('ce46_arcade_exit',{
          p_request:id,p_game:game,p_code:payload.code,p_waiting:payload.waiting
        }).abortSignal(signal);
        if(error)throw rpcError(error,status);
        return data;
      }

      if(game==='caro'){
        const p=action==='create'?{}:action==='move'?
          {code:payload.code,cell:payload.move.cell,moves:payload.version}:{code:payload.code};
        const {data,error,status}=await client.rpc('ce23_action',{
          p_request:id,p_action:actions[action],p_payload:p
        }).abortSignal(signal);
        if(error)throw rpcError(error,status);
        return data;
      }

      // The bundled Functions SDK has no abort signal option.
      const response=await fetch(url+'/functions/v1/arcade-match',{
        method:'POST',signal,headers:{apikey:key,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
        body:JSON.stringify({action:'request',request:id,command:{action,game,...payload}})
      });
      const data=await response.json();
      if(!response.ok){
        const auth=response.status===401||response.status===403;
        const rejected=[400,405,409,413,422].includes(response.status);
        throw requestError(data.error||'Máy chủ bàn chơi chưa phản hồi.',{rejected,auth});
      }
      if(data===null&&action==='join'){
        throw requestError('Lượt vào bàn trước đã hết hiệu lực. Nhập mã để vào lại.',{rejected:true});
      }
      return data;
    }
  };
}
