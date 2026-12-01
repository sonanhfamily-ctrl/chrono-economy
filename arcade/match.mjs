import {chessState,raceChoices} from './match-rules.mjs';
import {chineseMove,flips,raceIndex} from './boards.mjs';
const names={
 chess:['Trắng','Đen'],xiangqi:['Đỏ','Đen'],go:['Đen','Trắng'],
 reversi:['Xanh','Đỏ'],race:['Xanh','Đỏ','Vàng','Tím']
};
const cn={r:'車',n:'馬',b:'象',a:'士',k:'將',c:'炮',p:'卒'};
const western={w:{k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'},b:{k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}};
const promotion={q:'Hậu',r:'Xe',b:'Tượng',n:'Mã'};
const square=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
export function match(ui,api,game){
 let room=null,current=null,busy=false,selected=null,promote=[];
 const color=i=>names[game][i];
 const key='match.'+game;
 const send=move=>perform('move',{code:room,version:current.version,move});
 function observe(next){
  if(!next||next.game!==game||next.code!==room)return;
  if(current&&next.version<current.version)return;
  if(current&&next.version===current.version&&next.expired===current.expired)return;
  current=next;
  selected=null;promote=[];
  draw();
 }
 async function pull(){
  if(!room||busy||!ui.active()||current?.expired||current?.state.winner!=null)return;
  const code=room;
  try{const next=await api.state(code);if(ui.active()&&room===code&&!busy)observe(next)}
  catch{if(ui.active())ui.caption('Chưa đồng bộ được · đang thử lại')}
 }
 async function perform(action,p){
  if(busy||!ui.active())return;
  busy=true;
  try{
   const next=await api.command({action,game,...p});
   if(!ui.active())return;
   if(next.game!==game){ui.status('Mã này thuộc một trò khác. Hãy mở đúng môn cờ.');return}
   if(room!==next.code){room=next.code;current=null;ui.write(key,room);ui.tick(pull,2500)}
   observe(next);
  }catch(error){if(ui.active())ui.status(error.message)}
  finally{busy=false}
 }
 function draw(){
  const {state,joined,seats,seat,expired}=current;
  const ended=state.winner!==null,canPlay=!ended&&!expired&&joined===seats&&state.turn===seat;
  ui.status(expired?'Bàn đã hết hạn.':ended?(state.winner<0?'Hòa hoặc bàn đã đóng.':color(state.winner)+' thắng!'):
    joined<seats?'Chờ người chơi · '+joined+'/'+seats:
    canPlay?'Đến lượt bạn · '+color(seat):'Đến lượt '+color(state.turn));
  const extra=state.score?' · Điểm '+state.score.join(' – '):'';
  ui.caption('Mã bàn '+room+' · Bạn chơi '+color(seat)+extra);
  const actions=[['Sao chép mã',async()=>{
   try{await navigator.clipboard.writeText(room);ui.caption('Đã sao chép mã '+room)}
   catch{ui.caption('Mã bàn '+room)}
  }]];
  if(!ended&&!expired)actions.push([joined<seats?'Rời và đóng bàn':'Đầu hàng',()=>{
   if(confirm('Kết thúc bàn hiện tại?'))perform('close',{code:room,version:current.version});
  }]);
  if(game==='chess'){
   const engine=chessState(state.pgn);
   const possible=selected?engine.moves({square:selected,verbose:true}):[];
   ui.board(8,engine.board().flat().map((p,i)=>({
    text:p?western[p.color][p.type]:possible.some(m=>m.to===square(i))?'·':'',
    className:'chess '+((i+Math.floor(i/8))%2?'dark-square':'light-square')+(selected===square(i)?' selected':''),
    label:square(i)+(p?' '+western[p.color][p.type]:'')
   })),canPlay?i=>{
    const to=square(i),moves=possible.filter(m=>m.to===to);
    if(moves.length===1){send({from:selected,to});return}
    if(moves.length>1){promote=moves;draw();return}
    selected=engine.get(to)?.color===engine.turn()?to:null;promote=[];draw();
   }:null);
   promote.forEach(m=>actions.push([promotion[m.promotion],()=>send({from:m.from,to:m.to,promotion:m.promotion})]));
  }else if(game==='xiangqi'){
   const side=seat===0?1:-1;
   const valid=i=>selected!==null&&chineseMove(state.board,selected,i,side);
   ui.board(9,state.board.map((p,i)=>({
    text:p?cn[p.type]:valid(i)?'·':'',className:'xiangqi '+(p?.side===1?'red':p?'black-stone':'')+(i===selected?' selected':''),
    label:p?cn[p.type]+' '+color(p.side===1?0:1):'Ô '+(i+1)
   })),canPlay?i=>{
    if(state.board[i]?.side===side){selected=i;draw()}
    else if(valid(i))send({from:selected,to:i});
   }:null);
  }else if(game==='go'||game==='reversi'){
   const size=game==='go'?9:8;
   ui.board(size,state.board.map((n,i)=>({
    text:n?'●':game==='go'||canPlay&&flips(state.board,i,seat===0?1:-1).length?'·':'',
    className:game==='go'?(n===1?'black-stone':n===-1?'white-stone':''):(n===1?'blue':n===-1?'red':''),
    label:n?color(n===1?0:1):'Ô '+(i+1)
   })),canPlay?i=>send({cell:i}):null);
   if(game==='go'&&canPlay)actions.push(['Bỏ lượt',()=>send({kind:'pass'})]);
  }else{
   const classes=['blue','red','gold','purple'];
   const cells=Array.from({length:196},(_,i)=>({text:'',className:'race-blank',label:'Ô '+(i+1)}));
   for(let n=0;n<52;n++)cells[raceIndex(0,n)]={text:'·',className:'race-track'};
   state.teams.forEach((team,t)=>{
    for(let n=52;n<57;n++)cells[raceIndex(t,n)]={text:'·',className:'race-track '+classes[t]};
    cells[raceIndex(t,0)]={text:'◆',className:'race-track '+classes[t]};
    team.forEach((n,i)=>{
     const k=raceIndex(t,n);
     if(k>=0)cells[k]={text:String(i+1),className:'race-piece '+classes[t],label:color(t)+' quân '+(i+1)};
    });
   });
   ui.board(14,cells);
   ui.caption('Mã bàn '+room+' · '+state.teams.map((team,i)=>color(i)+' '+team.filter(p=>p===57).length+'/4').join(' · ')+(state.last?' · Xúc xắc '+state.last:''));
   if(canPlay){
    if(!state.die)actions.push(['Gieo xúc xắc',()=>send({kind:'roll'})]);
    else for(const piece of raceChoices(state))actions.push(['Đi quân '+(piece+1),()=>send({piece})]);
   }
  }
  ui.controls([...actions,...(ended||expired?createActions():[])]);
 }
 const createActions=()=> (game==='race'?[2,3,4]:[2]).map(seats=>[
  game==='race'?'Tạo bàn '+seats+' người':'Tạo bàn',()=>perform('create',{seats})
 ]);
 const recent=ui.read(key);
 ui.status('Tạo bàn riêng để mời bạn bè, hoặc nhập mã bàn.');
 ui.controls([...createActions(),...(recent?[['Vào lại bàn trước',()=>perform('join',{code:recent})]]:[])]);
 ui.join(code=>perform('join',{code:code.toUpperCase()}));
}
