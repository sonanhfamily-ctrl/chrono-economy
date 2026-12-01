const generals={r:'車',n:'馬',b:'象',a:'士',k:'將',c:'炮',p:'卒'};
const redPieces={...generals,b:'相',a:'仕',k:'帥',c:'砲',p:'兵'};
const chineseNames={r:'Xe',n:'Mã',b:'Tượng',a:'Sĩ',k:'Tướng',c:'Pháo',p:'Tốt'};

function line(ctx,x1,y1,x2,y2){
  ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
}

function paintXiangqi(ctx){
  ctx.fillStyle='#eed9af';ctx.fillRect(0,0,9,10);
  ctx.fillStyle='#e5cca4';ctx.fillRect(.5,4.5,8,1);
  ctx.strokeStyle='#72543a';ctx.lineWidth=.035;
  ctx.beginPath();
  for(let row=0;row<10;row++)line(ctx,.5,row+.5,8.5,row+.5);
  line(ctx,.5,.5,.5,9.5);line(ctx,8.5,.5,8.5,9.5);
  for(let x=1.5;x<8.5;x++){
    line(ctx,x,.5,x,4.5);line(ctx,x,5.5,x,9.5);
  }
  for(const y of [.5,7.5]){
    line(ctx,3.5,y,5.5,y+2);line(ctx,5.5,y,3.5,y+2);
  }
  ctx.stroke();
  ctx.strokeStyle='#8b6846';ctx.lineWidth=.026;
  ctx.beginPath();
  for(const row of [2,3,6,7]){
    const files=row===2||row===7?[1,7]:[0,2,4,6,8];
    for(const col of files){
      const x=col+.5,y=row+.5;
      for(const dx of [-1,1])if(col+dx>=0&&col+dx<=8){
        for(const dy of [-1,1]){
          ctx.moveTo(x+dx*.11,y+dy*.24);ctx.lineTo(x+dx*.11,y+dy*.11);ctx.lineTo(x+dx*.24,y+dy*.11);
        }
      }
    }
  }
  ctx.stroke();
  ctx.fillStyle='#705033';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='700 .31px system-ui, sans-serif';ctx.fillText('SÔNG HÀ',4.5,5);
}

export function xiangqiBoard(ui,board,selected,legal,pick){
  const cells=board.map((piece,i)=>{
    const target=Boolean(pick&&legal(i));
    const name=piece?chineseNames[piece.type]+(piece.side===1?' Đỏ':' Đen'):target?'Đi được':'Trống';
    const className=piece?'ce-xq-piece '+(piece.side===1?'ce-xq-red':'ce-xq-black'):target?'ce-xq-target':'';
    return {
      text:piece?(piece.side===1?redPieces:generals)[piece.type]:'',
      className:className+(i===selected?' selected':''),
      label:'Hàng '+(Math.floor(i/9)+1)+', cột '+(i%9+1)+' · '+name
    };
  });
  ui.board(9,cells,pick,null,{name:'xiangqi',paint:paintXiangqi});
}

export const raceColors=['Xanh dương','Đỏ','Xanh lá','Vàng'];
const raceClasses=['ce-race-blue','ce-race-red','ce-race-green','ce-race-gold'];
const palette=[
  {ink:'#215f8e',field:'#dbeaf6',lane:'#a9d1ea'},
  {ink:'#922f2a',field:'#f7e1d9',lane:'#f2b9ab'},
  {ink:'#226344',field:'#dfefe0',lane:'#a8d7b2'},
  {ink:'#86530b',field:'#f8eac4',lane:'#f2d38e'}
];
const width=15, sides=[0,1,2,3];
const flat=([row,col])=>row*width+col;

function rotate([row,col],turns){
  for(let i=0;i<turns;i++)[row,col]=[col,width-1-row];
  return [row,col];
}

// From the blue start, walk clockwise. Rotate the sector for the other starts.
const sector=[[0,6],[0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13]];
const ring=sides.flatMap(side=>sector.map(point=>rotate(point,side)));
const lanes=sides.map(side=>Array.from({length:6},(_,i)=>rotate([i+1,7],side)));
const paddocks=sides.map(side=>[[2,2],[2,3],[3,2],[3,3]].map(point=>rotate(point,side)));
const paddockOrigins=[[0,0],[0,9],[9,9],[9,0]];

export function raceIndex(side,progress){
  if(progress<0||progress>57)return -1;
  return flat(progress<52?ring[(side*13+progress)%52]:lanes[side][progress-52]);
}

function circle(ctx,x,y,r){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)}

function paintRace(ctx){
  ctx.fillStyle='#f9f4e7';ctx.fillRect(0,0,width,width);
  for(const side of sides){
    const {ink,field,lane}=palette[side];
    const [y,x]=paddockOrigins[side];
    ctx.fillStyle=field;ctx.fillRect(x,y,6,6);
    ctx.strokeStyle=ink;ctx.lineWidth=.065;ctx.strokeRect(x+.035,y+.035,5.93,5.93);
    circle(ctx,x+3,y+3,2.02);ctx.stroke();
    for(const [r,c] of paddocks[side]){
      circle(ctx,c+.5,r+.5,.36);ctx.fillStyle='#fffcf4';ctx.fill();
      ctx.strokeStyle=ink;ctx.lineWidth=.035;ctx.stroke();
    }
    for(const [i,[r,c]] of lanes[side].entries()){
      ctx.fillStyle=i===5?ink:lane;ctx.fillRect(c+.055,r+.055,.89,.89);
      ctx.fillStyle=i===5?'#fff9ee':ink;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font='700 .48px system-ui, sans-serif';ctx.fillText(String(i+1),c+.5,r+.52);
    }
  }
  ctx.beginPath();ctx.lineWidth=.06;ctx.strokeStyle='#bcaf96';
  ring.forEach(([row,col],i)=>{if(i===0)ctx.moveTo(col+.5,row+.5);else ctx.lineTo(col+.5,row+.5);});
  ctx.closePath();ctx.stroke();
  for(const [i,[r,c]] of ring.entries()){
    const side=Math.floor((i+11)/13)%4;
    const start=i%13===0;
    circle(ctx,c+.5,r+.5,start ? .38 : .32);ctx.fillStyle='#fffcf5';ctx.fill();
    ctx.strokeStyle=palette[side].ink;ctx.lineWidth=start ? .085 : .045;ctx.stroke();
    if(start){circle(ctx,c+.5,r+.5,.105);ctx.fillStyle=palette[side].ink;ctx.fill();}
  }
}

const raceTiles=Array.from({length:width*width},()=>({}));
for(const [i,point] of ring.entries()){
  const label=i%13===0?'Xuất phát '+raceColors[i/13]:'Đường chạy';
  raceTiles[flat(point)]={label,kind:i%13===0?'start':'track'};
}
for(const side of sides){
  for(const [i,point] of lanes[side].entries()){
    raceTiles[flat(point)]={label:'Chuồng '+raceColors[side]+' · Ô '+(i+1),kind:'lane'};
  }
  for(const point of paddocks[side])raceTiles[flat(point)]={label:'Bãi ngựa '+raceColors[side],kind:'home'};
}

export function raceBoard(ui,teams,turn,legal,move){
  const cells=raceTiles.map(tile=>({...tile,interactive:false}));
  const piecesAt=new Map(),playableAt=new Map();
  teams.forEach((team,side)=>team.forEach((progress,piece)=>{
    const i=progress<0?flat(paddocks[side][piece]):raceIndex(side,progress);
    const existing=piecesAt.get(i);
    if(existing)existing.pieces.push(piece);
    else piecesAt.set(i,{side,pieces:[piece],progress});
    if(move&&side===turn&&legal.includes(piece))playableAt.set(i,piece);
  }));
  for(const [i,{side,pieces,progress}] of piecesAt){
    const tile=cells[i],interactive=playableAt.has(i);
    cells[i]={...tile,interactive,
      text:progress===57?'✓'+pieces.length:String(pieces[0]+1),
      label:progress===57?`${raceColors[side]} · ${pieces.length} quân đã về đích`:
        `${raceColors[side]} · Quân ${pieces[0]+1} · ${tile.label}`,
      className:'ce-race-piece '+raceClasses[side]+(interactive?' ce-race-playable':'')
    };
  }
  ui.board(width,cells,move?i=>move(playableAt.get(i)):null,null,{name:'race',paint:paintRace});
}
