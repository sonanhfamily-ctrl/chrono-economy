const directions=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
const axis=[[1,0],[0,1],[1,1],[-1,1]];
const blue='Xanh', red='Đỏ';
const camp=side=>side===1?blue:red;
function at(x,y,w,h=w){return x<0||y<0||x>=w||y>=h?-1:y*w+x}
export function lineWin(board,i,width,side){
  const x=i%width,y=Math.floor(i/width);
  return axis.some(([dx,dy])=>{
    let n=1;
    for(const sign of [-1,1]){
      for(let k=1;board[at(x+dx*k*sign,y+dy*k*sign,width)]===side;k++)n++;
    }
    return n>=5;
  });
}

export function caro(ui){
  const width=15,board=Array(width*width).fill(0);
  let side=1,end='';
  function play(i){
    if(board[i]||end)return;
    board[i]=side;
    if(lineWin(board,i,width,side))end=camp(side)+' thắng!';
    else if(board.every(Boolean))end='Hòa.';
    else side=-side;
    draw();
  }
  function draw(){
    ui.status(end||'Đến lượt '+camp(side));
    ui.board(width,board.map(n=>({text:n===1?'×':n===-1?'○':'',className:n===1?'blue':n===-1?'red':'',label:n?camp(n):'Ô trống'})),play);
  }
  draw();
}

export function flips(board,i,side){
  if(board[i])return [];
  return directions.flatMap(([dx,dy])=>{
    const caught=[], x=i%8,y=Math.floor(i/8);
    let j=at(x+dx,y+dy,8),k=2;
    while(j>=0&&board[j]===-side){caught.push(j);j=at(x+dx*k,y+dy*k,8);k++}
    return j>=0&&board[j]===side?caught:[];
  });
}
export function reversi(ui){
  const board=Array(64).fill(0);
  board[27]=board[36]=-1;board[28]=board[35]=1;
  let side=1,finished=false,skipped=false;
  const moves=s=>board.flatMap((_,i)=>flips(board,i,s).length?[i]:[]);
  function play(i){
    if(finished)return;
    const caught=flips(board,i,side);
    if(!caught.length)return;
    board[i]=side;
    caught.forEach(j=>{board[j]=side});
    const other=moves(-side);
    skipped=!other.length;
    if(!skipped)side=-side;
    else if(!moves(side).length)finished=true;
    draw();
  }
  function draw(){
    const count=s=>board.filter(n=>n===s).length;
    const a=count(1),b=count(-1),valid=new Set(finished?[]:moves(side));
    ui.status(blue+' '+a+' · '+red+' '+b+' · '+(finished?(a===b?'Hòa':camp(a>b?1:-1)+' thắng'):'Đến lượt '+camp(side)+(skipped?' (đối thủ bỏ lượt)':'')));
    ui.board(8,board.map((n,i)=>({text:n?'●':valid.has(i)?'·':'',className:n===1?'blue':n===-1?'red':'',label:n?camp(n):valid.has(i)?'Nước hợp lệ':'Ô trống'})),play);
  }
  draw();
}

const adj=(i,w)=>axis.slice(0,2).flatMap(([dx,dy])=>[-1,1].map(s=>at(i%w+dx*s,Math.floor(i/w)+dy*s,w))).filter(j=>j>=0);
function group(board,i,w){
  const stones=new Set([i]),liberties=new Set(),queue=[i];
  const side=board[i];
  while(queue.length){
    for(const j of adj(queue.pop(),w)){
      if(!board[j])liberties.add(j);
      else if(board[j]===side&&!stones.has(j)){stones.add(j);queue.push(j)}
    }
  }
  return {stones,liberties};
}
export function placeGo(board,i,side,w){
  if(board[i])return null;
  const next=board.slice();next[i]=side;
  for(const j of adj(i,w)){
    if(next[j]!==-side)continue;
    const g=group(next,j,w);
    if(!g.liberties.size)g.stones.forEach(k=>{next[k]=0});
  }
  return group(next,i,w).liberties.size?next:null;
}
export function areaGo(board,w){
  let positive=0,negative=6.5;
  const seen=new Set();
  board.forEach((n,i)=>{
    if(n===1){positive++;return}
    if(n===-1){negative++;return}
    if(seen.has(i))return;
    const g=group(board,i,w),border=new Set();
    g.stones.forEach(j=>{seen.add(j);adj(j,w).forEach(k=>{if(board[k])border.add(board[k])})});
    if(border.size===1){
      if(border.has(1))positive+=g.stones.size;
      else negative+=g.stones.size;
    }
  });
  return [positive,negative];
}
export function go(ui){
  const width=9;
  let board=Array(width*width).fill(0),side=1,passes=0,error='';
  const seen=new Set([board.join(',')]);
  function play(i){
    if(passes===2)return;
    const next=placeGo(board,i,side,width),hash=next?.join(',');
    if(!next||seen.has(hash)){error='Nước đi không hợp lệ hoặc lặp lại thế cờ.';draw();return}
    board=next;seen.add(hash);passes=0;side=-side;error='';draw();
  }
  function draw(){
    const color=s=>s===1?'Đen':'Trắng';
    const [a,b]=areaGo(board,width);
    ui.status(passes===2?'Đen '+a+' · Trắng '+b+' · '+color(a>b?1:-1)+' thắng!':error||'Đến lượt '+color(side)+(passes?' · Đối thủ đã bỏ lượt':''));
    ui.board(width,board.map(n=>({text:n?'●':'·',className:n===1?'black-stone':n===-1?'white-stone':'',label:n?color(n):'Ô trống'})),play);
    ui.controls(passes<2?[['Bỏ lượt',()=>{passes++;side=-side;error='';draw()}]]:[]);
  }
  draw();
}

export async function chess(ui){
  const {Chess}=await import('./vendor/chess.mjs');
  if(!ui.active())return;
  const game=new Chess();
  const glyphs={w:{k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'},b:{k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}};
  const names={k:'Vua',q:'Hậu',r:'Xe',b:'Tượng',n:'Mã',p:'Tốt'};
  const turnName=color=>color==='w'?'Trắng':'Đen';
  let chosen=null,promotions=[];
  const square=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
  function move(m){game.move({from:m.from,to:m.to,promotion:m.promotion});chosen=null;promotions=[];draw()}
  function pick(i){
    if(game.isGameOver()||promotions.length)return;
    const to=square(i);
    const options=chosen?game.moves({square:chosen,verbose:true}).filter(m=>m.to===to):[];
    if(options.length===1){move(options[0]);return}
    if(options.length>1)promotions=options;
    else chosen=game.get(to)?.color===game.turn()?to:null;
    draw();
  }
  function draw(){
    const moves=chosen?new Set(game.moves({square:chosen,verbose:true}).map(m=>m.to)):new Set();
    const status=game.isCheckmate()?turnName(game.turn()==='w'?'b':'w')+' thắng · chiếu hết':
      game.isDraw()?'Hòa.':promotions.length?'Chọn quân để phong cấp':
      'Đến lượt '+turnName(game.turn())+(game.isCheck()?' · Đang bị chiếu':'');
    ui.status(status);
    ui.board(8,game.board().flat().map((p,i)=>({
      text:p?glyphs[p.color][p.type]:moves.has(square(i))?'·':'',label:p?names[p.type]+' '+turnName(p.color):'Ô '+square(i),
      className:'chess '+((i+Math.floor(i/8))%2?'dark-square':'light-square')+(chosen===square(i)?' selected':'')
    })),pick);
    ui.controls(promotions.map(m=>[names[m.promotion],()=>move(m)]));
  }
  draw();
}

const back='rnbakabnr';
const han={r:'車',n:'馬',b:'象',a:'士',k:'將',c:'炮',p:'卒'};
const redHan={...han,b:'相',a:'仕',k:'帥',p:'兵'};
const cnNames={r:'Xe',n:'Mã',b:'Tượng',a:'Sĩ',k:'Tướng',c:'Pháo',p:'Tốt'};
export function setupChinese(){
  const board=Array(90).fill(null);
  for(const side of [1,-1]){
    const home=n=>side===1?9-n:n;
    [...back].forEach((type,x)=>{board[home(0)*9+x]={type,side}});
    for(const x of [1,7])board[home(2)*9+x]={type:'c',side};
    for(const x of [0,2,4,6,8])board[home(3)*9+x]={type:'p',side};
  }
  return board;
}
export function chineseShape(board,from,to){
  if(from===to||!board[from]||board[from].side===board[to]?.side)return false;
  const {type,side}=board[from],x=from%9,y=Math.floor(from/9),tx=to%9,ty=Math.floor(to/9);
  const dx=tx-x,dy=ty-y,ax=Math.abs(dx),ay=Math.abs(dy);
  const palace=tx>=3&&tx<=5&&(side===1?ty>=7:ty<=2);
  const crossed=side===1?y<=4:y>=5;
  if(type==='p')return (!dx&&dy===-side)||(crossed&&!dy&&ax===1);
  if(type==='a')return palace&&ax===1&&ay===1;
  if(type==='b')return ax===2&&ay===2&&(side===1?ty>=5:ty<=4)&&!board[(y+dy/2)*9+x+dx/2];
  if(type==='n'){
    if(ax===2&&ay===1)return !board[y*9+x+Math.sign(dx)];
    if(ax===1&&ay===2)return !board[(y+Math.sign(dy))*9+x];
    return false;
  }
  if(dx&&dy)return false;
  if(type==='k'&&palace&&ax+ay===1)return true;
  const step=Math.sign(dx)+9*Math.sign(dy);
  let blockers=0;for(let i=from+step;i!==to;i+=step)if(board[i])blockers++;
  if(type==='k')return !dx&&board[to]?.type==='k'&&!blockers;
  return type==='r'?!blockers:blockers===(board[to]?1:0);
}
function attacked(board,side){
  const king=board.findIndex(p=>p?.side===side&&p.type==='k');
  return king<0||board.some((p,i)=>p?.side===-side&&chineseShape(board,i,king));
}
export function chineseMove(board,from,to,side){
  if(board[from]?.side!==side||!chineseShape(board,from,to))return null;
  const next=board.slice();next[to]=next[from];next[from]=null;
  return attacked(next,side)?null:next;
}
export function xiangqi(ui){
  let board=setupChinese(),side=1,chosen=-1,end='',quiet=0;
  const name=s=>s===1?'Đỏ':'Đen', seen=new Map();
  const signature=()=>side+':'+board.map(p=>p?(p.side===1?p.type.toUpperCase():p.type):'.').join('');
  seen.set(signature(),1);
  function pick(i){
    if(end)return;
    if(board[i]?.side===side){chosen=i===chosen?-1:i;draw();return}
    const next=chosen>=0&&chineseMove(board,chosen,i,side);
    if(!next)return;
    quiet=board[i]?0:quiet+1;board=next;chosen=-1;side=-side;
    const key=signature(),occurrences=(seen.get(key)||0)+1;
    seen.set(key,occurrences);
    const canMove=board.some((p,from)=>p?.side===side&&board.some((_,to)=>chineseMove(board,from,to,side)));
    if(!canMove)end=name(-side)+' thắng · Đối thủ hết nước đi';
    else if(occurrences>=3||quiet>=120)end='Hòa theo luật giao hữu.';
    draw();
  }
  function draw(){
    ui.status(end||'Đến lượt '+name(side)+(attacked(board,side)?' · Đang bị chiếu':''));
    ui.board(9,board.map((p,i)=>({text:p?(p.side===1?redHan:han)[p.type]:chosen>=0&&chineseMove(board,chosen,i,side)?'·':'',
      className:'xiangqi '+(p?.side===1?'red':p?'black-stone':'')+(i===chosen?' selected':'')+(Math.floor(i/9)===4?' river':''),
      label:p?cnNames[p.type]+' '+name(p.side):'Ô trống'})),pick);
  }
  draw();
}

const raceColors=['Xanh','Đỏ','Vàng','Tím'], raceClasses=['blue','red','gold','purple'];
const ring=Array.from({length:52},(_,i)=>{
  if(i<13)return i;
  if(i<26)return (i-13)*14+13;
  if(i<39)return 13*14+39-i;
  return (52-i)*14;
});
export const raceIndex=(side,progress)=>{
  if(progress<0||progress>=57)return -1;
  if(progress<52)return ring[(side*13+progress)%52];
  const lane=progress-51;
  return [14*lane+1,14+13-lane,13*14+12-14*lane,12*14+lane][side];
};
export function race(ui){
  let count=0,side=0,die=0,last=0,finished=false,pieces=[];
  function init(n){count=n;side=0;die=0;last=0;finished=false;pieces=Array.from({length:n},()=>Array(4).fill(-1));draw()}
  function valid(){
    if(!die||finished)return [];
    return pieces[side].flatMap((p,i)=>{
      const next=p<0?0:p+die;
      if(p<0&&die!==6||next>57||pieces[side].includes(next)&&next!==57)return [];
      if(next<52&&(next+side*13)%13===0&&pieces.some((team,t)=>
        t!==side&&team.some(n=>n>=0&&n<52&&raceIndex(t,n)===raceIndex(side,next))))return [];
      return [i];
    });
  }
  function nextTurn(extra){die=0;if(!extra)side=(side+1)%count;draw()}
  function move(i){
    if(!valid().includes(i))return;
    const next=pieces[side][i]<0?0:pieces[side][i]+die;
    pieces[side][i]=next;
    if(next>0&&next<52&&(next+side*13)%13!==0){
      const target=raceIndex(side,next);
      for(let other=0;other<count;other++)if(other!==side){
        const k=pieces[other].findIndex(p=>p>=0&&p<52&&raceIndex(other,p)===target);
        if(k>=0)pieces[other][k]=-1;
      }
    }
    if(pieces[side].every(p=>p===57)){finished=true;draw()}
    else nextTurn(die===6);
  }
  function draw(){
    ui.status(!count?'Chọn số người chơi':finished?raceColors[side]+' đưa đủ 4 quân về đích!':
      'Đến lượt '+raceColors[side]+(die?' · '+die+(valid().length?' · Chọn quân':' · Hết nước đi'):last?' · Lần gieo trước: '+last:''));
    if(!count){ui.controls([2,3,4].map(n=>[n+' người',()=>init(n)]));return}
    const cells=Array.from({length:196},(_,i)=>({text:ring.includes(i)?'·':'',className:ring.includes(i)?'race-track':'race-blank',label:'Ô '+(i+1)}));
    for(let s=0;s<count;s++){
      cells[ring[s*13]]={text:'◆',className:'race-track '+raceClasses[s],label:'Cửa ra '+raceColors[s]};
      for(let progress=52;progress<57;progress++)cells[raceIndex(s,progress)]={text:'·',className:'race-track '+raceClasses[s],label:'Đường về '+raceColors[s]};
    }
    const placed=new Map();
    for(let s=0;s<count;s++)pieces[s].forEach((p,j)=>{
      const i=raceIndex(s,p);
      if(i<0)return;
      cells[i]={text:String(j+1),className:'race-piece '+raceClasses[s],label:raceColors[s]+' quân '+(j+1)};
      if(s===side)placed.set(i,j);
    });
    ui.board(14,cells,i=>{if(placed.has(i))move(placed.get(i))});
    const summary=pieces.map((items,s)=>raceColors[s]+': '+items.filter(p=>p===57).length+'/4 về đích').join(' · ');
    ui.caption(summary);
    ui.controls(finished?[]:!die?[['Gieo xúc xắc',()=>{last=die=ui.random(6)+1;draw()}]]:
      valid().length?valid().map(i=>['Đi quân '+(i+1)+(pieces[side][i]<0?' · Ra quân':''),()=>move(i)]):
      [['Bỏ lượt',()=>nextTurn(false)]]);
  }
  draw();
}
