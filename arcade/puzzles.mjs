export function slide(board,direction){
  const next=board.slice();
  let points=0;
  for(let lane=0;lane<4;lane++){
    const indices=Array.from({length:4},(_,i)=> {
      const k=direction==='right'||direction==='down'?3-i:i;
      return direction==='up'||direction==='down'?k*4+lane:lane*4+k;
    });
    const line=indices.map(i=>board[i]).filter(Boolean), out=[];
    for(let i=0;i<line.length;i++){
      let value=line[i];
      if(value===line[i+1]){value*=2;points+=value;i++}
      out.push(value);
    }
    indices.forEach((id,i)=>{next[id]=out[i]||0});
  }
  return {next,points,changed:next.some((n,i)=>n!==board[i])};
}

function neighbors(i,width,size){
  const row=Math.floor(i/width), col=i%width;
  const list=[];
  for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
    if((x||y)&&col+x>=0&&col+x<width&&row+y>=0&&row+y<size/width)list.push((row+y)*width+col+x);
  }
  return list;
}

export function numberMerge(ui){
  const board=Array(16).fill(0);
  let score=0,best=Number(ui.read('merge.best'))||0;
  const directions=['up','left','down','right'];
  function spawn(){
    const empty=board.map((n,i)=>n?-1:i).filter(i=>i>=0);
    if(empty.length)board[ui.random(empty.length)]=ui.random(10)?2:4;
  }
  function move(dir){
    const {next,points,changed}=slide(board,dir);
    if(!changed)return;
    board.splice(0,16,...next);
    score+=points;
    if(score>best){best=score;ui.write('merge.best',best)}
    spawn();draw();
  }
  function draw(){
    const ended=directions.every(key=>!slide(board,key).changed);
    ui.status(ended?'Hết nước đi · '+score+' điểm':(Math.max(...board)>=2048?'Đã đạt 2048 · ':'')+'Điểm '+score+' · Kỷ lục '+best);
    ui.board(4,board.map(n=>({text:n||'',className:n?'number tier'+Math.min(11,Math.log2(n)):'empty',label:String(n||'Ô trống')})));
    ui.controls(directions.map((name,i)=>[['↑','←','↓','→'][i],()=>move(name)]));
  }
  spawn();spawn();draw();
  ui.directions(move);
}

export function mines(ui){
  const size=81,count=10,revealed=new Set(),flags=new Set();
  let traps=null,ended=false,flagMode=false;
  const near=i=>neighbors(i,9,size);
  function play(i,flag=flagMode){
    if(ended||revealed.has(i))return;
    if(flag){
      if(flags.has(i))flags.delete(i);
      else if(flags.size<count)flags.add(i);
      draw();return;
    }
    if(flags.has(i))return;
    if(!traps){
      const safe=new Set([i,...near(i)]);
      const choices=Array.from({length:size},(_,k)=>k).filter(k=>!safe.has(k));
      traps=new Set(Array.from({length:count},()=>choices.splice(ui.random(choices.length),1)[0]));
    }
    if(traps.has(i)){ended=true;draw();return}
    const queue=[i];
    while(queue.length){
      const k=queue.pop();
      if(revealed.has(k)||flags.has(k)||traps.has(k))continue;
      revealed.add(k);
      if(!near(k).some(j=>traps.has(j)))queue.push(...near(k));
    }
    if(revealed.size===size-count)ended=true;
    draw();
  }
  function draw(){
    ui.status(ended?(revealed.size===size-count?'Đã mở toàn bộ ô an toàn!':'Bạn đã chạm mìn.'):'Cờ '+flags.size+'/'+count);
    ui.board(9,Array.from({length:size},(_,i)=>{
      const open=revealed.has(i),mine=ended&&traps?.has(i);
      const n=open?near(i).filter(k=>traps.has(k)).length:0;
      return {text:mine?'✹':open?(n||''):flags.has(i)?'⚑':'',className:open?'open':mine?'danger':'',
        label:mine?'Mìn':open?'Ô mở, '+n+' mìn kề':flags.has(i)?'Đã cắm cờ':'Ô chưa mở'};
    }),i=>play(i),i=>play(i,true));
    ui.controls([[flagMode?'Chế độ cắm cờ · Đang bật':'Chế độ cắm cờ',()=>{flagMode=!flagMode;draw()}]]);
  }
  draw();
}

const sudokuDigits=[1,2,3,4,5,6,7,8,9];

export function sudokuConflict(board,cell,n){
  const row=Math.floor(cell/9),col=cell%9;
  for(let k=0;k<9;k++){
    const across=row*9+k,down=k*9+col;
    const block=(Math.floor(row/3)*3+Math.floor(k/3))*9+Math.floor(col/3)*3+k%3;
    if((across!==cell&&board[across]===n)||(down!==cell&&board[down]===n)||(block!==cell&&board[block]===n))return true;
  }
  return false;
}

export function countSudoku(board,limit=2){
  const cell=board.indexOf(0);
  if(cell<0)return 1;
  const allowed=sudokuDigits.filter(n=>!sudokuConflict(board,cell,n));
  let total=0;
  for(const n of allowed){
    board[cell]=n;
    total+=countSudoku(board,limit-total);
    board[cell]=0;
    if(total>=limit)break;
  }
  return total;
}

export function sudoku(ui){
  const shuffle=list=>{
    for(let i=list.length-1;i>0;i--){const j=ui.random(i+1);[list[i],list[j]]=[list[j],list[i]]}
    return list;
  };
  const values=shuffle(sudokuDigits.slice());
  const perm=()=>shuffle([0,1,2]).flatMap(b=>shuffle([0,1,2]).map(i=>3*b+i));
  const rows=perm(),cols=perm();
  const solved=rows.flatMap(r=>cols.map(c=>values[(r*3+Math.floor(r/3)+c)%9]));
  const entries=solved.slice();
  let removed=0;
  for(const i of shuffle(Array.from({length:81},(_,j)=>j))){
    entries[i]=0;
    if(countSudoku(entries)!==1)entries[i]=solved[i];
    else if(++removed===38)break;
  }
  sudokuBoard(ui,{
    givens:entries,
    incorrect:(n,i)=>n!==solved[i],
    summary:board=>({message:board.every((n,i)=>n===solved[i])?'Bạn đã giải xong!':null})
  });
}

export function sudokuBoard(ui,{givens,entries=givens.slice(),incorrect,summary,onEdit=()=>{}}){
  const fixed=givens.map(Boolean),notes=entries.map(()=>new Set());
  let selected=-1,pencil=false;
  function enter(n){
    if(selected<0||fixed[selected]||summary(entries).locked)return;
    if(!n){entries[selected]=0;notes[selected].clear()}
    else if(pencil){if(entries[selected])return;if(notes[selected].has(n))notes[selected].delete(n);else notes[selected].add(n)}
    else{entries[selected]=n;notes[selected].clear()}
    onEdit(entries);draw();
  }
  function draw(){
    const {message,locked=false,actions=[]}=summary(entries);
    ui.status(message??entries.filter(Boolean).length+'/81 ô đã điền');
    ui.board(9,entries.map((n,i)=>({text:n||[...notes[i]].sort().join(' '),label:'Hàng '+(Math.floor(i/9)+1)+', cột '+(i%9+1)+(n?' · '+n:' · Trống'),
      className:['sudoku',fixed[i]?'fixed':n?'entered':'notes',n&&!fixed[i]&&incorrect(n,i,entries)?'wrong':'',selected===i?'selected':'',i%9===2||i%9===5?'cut-right':'',Math.floor(i/9)===2||Math.floor(i/9)===5?'cut-bottom':''].join(' ')})),locked?null:i=>{selected=i;draw()});
    ui.controls([...(locked?[]:[...sudokuDigits.map(n=>[String(n),()=>enter(n)]),['Xóa ô',()=>enter(0)],
      [pencil?'Ghi chú · Bật':'Ghi chú',()=>{pencil=!pencil;draw()}]]),...actions]);
  }
  ui.keys(key=>{if(/^[1-9]$/.test(key)){enter(Number(key));return true}if(['Backspace','Delete','0'].includes(key)){enter(0);return true}return false});
  draw();
  return draw;
}

const routes=[
  {width:5,paths:[[0,1,2,3,4,9],[8,7,6,5,10],[11,12,13,14,19,24],[23,22,21,20,15,16,17,18]]},
  {width:5,paths:[[0,5,10,15,20,21],[1,2,3,4,9],[8,7,6,11,16,17,12,13,18],[14,19,24,23,22]]},
  {width:6,paths:[[0,1,2,3,4,5,11,17],[16,10,9,8,7,6,12,18],[19,13,14,15,21,20,26,27],[31,32,33,34,35,29,28,22,23],[25,24,30]]}
];
export function pipes(ui){
  let level=0,paths,active=-1;
  function data(){return routes[level]}
  function reset(){paths=data().paths.map(()=>[]);active=-1;draw()}
  function select(i){
    const {width,paths:solutions}=data();
    const pair=solutions.findIndex(p=>p[0]===i||p.at(-1)===i);
    const owner=paths.findIndex(p=>p.includes(i));
    if(active>=0&&paths[active].length){
      const p=paths[active],last=p.at(-1);
      if(owner===active){paths[active]=p.slice(0,p.indexOf(i)+1);draw();return}
      const adjacent=Math.abs(last%width-i%width)+Math.abs(Math.floor(last/width)-Math.floor(i/width))===1;
      if(adjacent&&owner<0&&(pair<0||pair===active)){
        p.push(i);
        if(pair===active)active=-1;
        draw();return;
      }
    }
    if(pair>=0&&solutions[pair].length>1){paths[pair]=[i];active=pair;draw()}
  }
  function draw(){
    const {width,paths:solutions}=data();
    const complete=(p,j)=>solutions[j].length===1||p.length>1&&[solutions[j][0],solutions[j].at(-1)].includes(p.at(-1));
    const count=paths.filter(complete).length;
    ui.status('Màn '+(level+1)+' · '+count+'/'+paths.length+' cặp'+(count===paths.length?' · Hoàn thành!':''));
    const cells=Array.from({length:width*width},(_,i)=>{
      const endpoint=solutions.findIndex(p=>p[0]===i||p.at(-1)===i);
      const line=paths.findIndex(p=>p.includes(i));
      const j=endpoint>=0?endpoint:line;
      return {text:j<0?'':endpoint>=0?(solutions[j].length===1?'■':String(j+1)):'•',
        className:j<0?'':'pipe pipe'+j+(active===j?' selected':''),label:j<0?'Ô trống':'Màu '+(j+1)};
    });
    ui.board(width,cells,select);
    ui.controls([['Xóa đường nối',reset],['Màn tiếp theo',()=>{level=(level+1)%routes.length;reset()}]]);
  }
  reset();
}
