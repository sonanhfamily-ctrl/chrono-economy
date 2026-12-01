import {chessState,raceChoices} from './match-rules.mjs';
import {chineseMove,flips} from './boards.mjs';
import {raceBoard,raceColors,xiangqiBoard} from './board-layout.mjs';
import {roomSession} from './room-session.mjs?v=3.18.0';
const names={
 chess:['Trắng','Đen'],xiangqi:['Đỏ','Đen'],go:['Đen','Trắng'],
 reversi:['Xanh','Đỏ'],race:raceColors
};
const western={w:{k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'},b:{k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}};
const promotion={q:'Hậu',r:'Xe',b:'Tượng',n:'Mã'};
const square=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
export function match(ui,api,game,resume){
 let previous=null,selected=null,promote=[];
 const color=i=>names[game][i];
 function draw(view,play,redraw){
  if(previous!==view){previous=view;selected=null;promote=[];}
  const {state,seat}=view;
  let detail=state.score?'Điểm '+state.score.join(' – '):'';
  const actions=[];
  if(game==='chess'){
   const engine=chessState(state.pgn);
   const possible=selected?engine.moves({square:selected,verbose:true}):[];
   ui.board(8,engine.board().flat().map((p,i)=>({
    text:p?western[p.color][p.type]:possible.some(m=>m.to===square(i))?'·':'',
    className:'chess '+((i+Math.floor(i/8))%2?'dark-square':'light-square')+(selected===square(i)?' selected':''),
    label:square(i)+(p?' '+western[p.color][p.type]:'')
   })),play?i=>{
    const to=square(i),moves=possible.filter(m=>m.to===to);
    if(moves.length===1){play({from:selected,to});return}
    if(moves.length>1){promote=moves;redraw();return}
    selected=engine.get(to)?.color===engine.turn()?to:null;promote=[];redraw();
   }:null);
   if(play)promote.forEach(m=>actions.push([promotion[m.promotion],()=>play({from:m.from,to:m.to,promotion:m.promotion})]));
  }else if(game==='xiangqi'){
   const side=seat===0?1:-1;
   const valid=i=>selected!==null&&chineseMove(state.board,selected,i,side);
   xiangqiBoard(ui,state.board,selected,valid,play?i=>{
    if(state.board[i]?.side===side){selected=selected===i?null:i;redraw()}
    else if(valid(i))play({from:selected,to:i});
   }:null);
  }else if(game==='go'||game==='reversi'){
   const size=game==='go'?9:8;
   ui.board(size,state.board.map((n,i)=>({
    text:n?'●':game==='go'||play&&flips(state.board,i,seat===0?1:-1).length?'·':'',
    className:game==='go'?(n===1?'black-stone':n===-1?'white-stone':''):(n===1?'blue':n===-1?'red':''),
    label:n?color(n===1?0:1):'Ô '+(i+1)
   })),play?i=>play({cell:i}):null);
   if(game==='go'&&play)actions.push(['Bỏ lượt',()=>play({kind:'pass'})]);
  }else{
   const choices=play?raceChoices(state):[];
   raceBoard(ui,state.teams,state.turn,choices,choices.length?piece=>play({piece}):null);
   detail=state.teams.map((team,i)=>color(i)+' '+team.filter(p=>p===57).length+'/4').join(' · ')+(state.last?' · Xúc xắc '+state.last:'');
   if(play){
    if(!state.die)actions.push(['Gieo xúc xắc',()=>play({kind:'roll'})]);
    else for(const piece of choices)actions.push(['Đi quân '+(piece+1),()=>play({piece})]);
   }
  }
  return {actions,detail};
 }
 return roomSession(ui,api,{game,key:'match.'+game,colors:names[game],draw,resume});
}
