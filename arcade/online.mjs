import {roomSession} from './room-session.mjs?v=3.17.0';

export function onlineCaro(ui,api,resume,assignment){
  const colors=['Xanh','Đỏ'];
  function draw(view,play){
    const {state}=view;
    ui.board(15,state.board.map((n,i)=>({
      text:n===1?'×':n===2?'○':'',className:n===1?'blue':n===2?'red':'',
      label:'Ô '+(i+1)+(n?' · '+colors[n-1]:' · Trống')
    })),play?i=>{if(!state.board[i])play({cell:i})}:null);
    return {detail:assignment?.observe(view)};
  }
  return roomSession(ui,api,{game:'caro',key:assignment?'caro.season.room':'caro.room',colors,draw,resume,assignedCode:assignment?.code});
}
