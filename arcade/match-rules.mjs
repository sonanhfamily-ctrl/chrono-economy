import {Chess} from './vendor/chess.mjs';
import {flips,placeGo,areaGo,setupChinese,chineseMove,raceIndex} from './boards.mjs';

export const matchGames=['chess','xiangqi','reversi','go','race'];
const empty=n=>Array(n).fill(0);
const fail=()=>{throw Error('Nước đi không hợp lệ.')};
const opposite=seat=>1-seat;
const cell=(n,size)=>Number.isInteger(n)&&n>=0&&n<size;
const symbolic=seat=>seat===0?1:-1;

export function initial(game,count){
  const state={turn:0,winner:null};
  if(game==='chess')return {...state,pgn:''};
  if(game==='xiangqi')return {...state,board:setupChinese(),seen:{},quiet:0};
  if(game==='go')return {...state,board:empty(81),seen:[empty(81).join('')],passes:0};
  if(game==='race')return {...state,teams:Array.from({length:count},()=>Array(4).fill(-1)),die:0};
  if(game!=='reversi')return fail();
  const board=empty(64);board[27]=board[36]=-1;board[28]=board[35]=1;
  return {...state,board};
}

export function chessState(pgn){
  const game=new Chess();
  if(pgn)game.loadPgn(pgn);
  return game;
}
export function raceChoices(state){
  const {teams,turn,die}=state;
  if(!die)return [];
  return teams[turn].flatMap((p,i)=>{
    const n=p<0?0:p+die;
    if(p===57||(p<0&&die!==6)||n>57||(n!==57&&teams[turn].includes(n)))return [];
    if(n<52&&(n+turn*13)%13===0&&teams.some((team,t)=>
      t!==turn&&team.some(k=>k>=0&&k<52&&raceIndex(t,k)===raceIndex(turn,n))))return [];
    return [i];
  });
}
export function transition(game,previous,move,roll){
  const state=structuredClone(previous);
  const seat=state.turn,other=opposite(seat),side=symbolic(seat);
  if(state.winner!==null)return fail();
  if(game==='chess'){
    if(!/^[a-h][1-8]$/.test(move.from)||!/^[a-h][1-8]$/.test(move.to))return fail();
    const engine=chessState(state.pgn);
    try{engine.move({from:move.from,to:move.to,promotion:move.promotion})}catch{return fail()}
    state.pgn=engine.pgn();
    state.turn=other;
    state.winner=engine.isCheckmate()?seat:engine.isDraw()?-1:null;
  }else if(game==='xiangqi'){
    if(!cell(move.from,90)||!cell(move.to,90))return fail();
    const board=chineseMove(state.board,move.from,move.to,side);
    if(!board)return fail();
    state.quiet=state.board[move.to]?0:state.quiet+1;
    state.board=board;state.turn=other;
    const key=other+':'+board.map(p=>p?(p.side===1?p.type.toUpperCase():p.type):'.').join('');
    state.seen[key]=(state.seen[key]||0)+1;
    const canMove=board.some((p,from)=>p?.side===-side&&board.some((_,to)=>chineseMove(board,from,to,-side)));
    state.winner=!canMove?seat:state.seen[key]>=3||state.quiet>=120?-1:null;
  }else if(game==='reversi'){
    if(!cell(move.cell,64))return fail();
    const caught=flips(state.board,move.cell,side);
    if(!caught.length)return fail();
    state.board[move.cell]=side;
    for(const i of caught)state.board[i]=side;
    const possible=s=>state.board.some((_,i)=>flips(state.board,i,s).length);
    if(possible(-side))state.turn=other;
    else if(!possible(side)){
      const difference=state.board.reduce((a,b)=>a+b,0);
      state.winner=difference>0?0:difference<0?1:-1;
    }
  }else if(game==='go'){
    if(move.kind==='pass'){
      state.passes++;
      if(state.passes===2){
        state.score=areaGo(state.board,9);
        state.winner=state.score[0]>state.score[1]?0:1;
      }
    }else{
      if(!cell(move.cell,81))return fail();
      const board=placeGo(state.board,move.cell,side,9),key=board?.join('');
      if(!board||state.seen.includes(key))return fail();
      state.board=board;state.seen.push(key);state.passes=0;
    }
    state.turn=other;
  }else if(game==='race'){
    if(move.kind==='roll'){
      if(state.die||!Number.isInteger(roll)||roll<1||roll>6)return fail();
      state.die=roll;state.last=roll;
      if(!raceChoices(state).length){state.die=0;state.turn=(seat+1)%state.teams.length}
    }else{
      if(!raceChoices(state).includes(move.piece))return fail();
      const p=state.teams[seat][move.piece];
      const next=p<0?0:p+state.die;
      state.teams[seat][move.piece]=next;
      if(next<52&&(next+seat*13)%13!==0){
        state.teams.forEach((team,t)=>{
          if(t!==seat){
            const target=team.findIndex(n=>n>=0&&n<52&&raceIndex(t,n)===raceIndex(seat,next));
            if(target>=0)team[target]=-1;
          }
        });
      }
      if(state.teams[seat].every(n=>n===57))state.winner=seat;
      else if(state.die!==6)state.turn=(seat+1)%state.teams.length;
      state.die=0;
    }
  }else return fail();
  return state;
}
