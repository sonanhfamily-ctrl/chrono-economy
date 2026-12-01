import assert from 'node:assert/strict';
import {raceBoard,raceIndex,xiangqiBoard} from '../arcade/board-layout.mjs';
import {chineseMove,setupChinese} from '../arcade/boards.mjs';
import {initial,raceChoices,transition} from '../arcade/match-rules.mjs';

const starts=[6,104,218,120];
const finishes=[97,113,127,111];
const slots=[0,1,2,3];
const col=i=>i%15,row=i=>Math.floor(i/15);
const distance=(a,b)=>Math.max(Math.abs(row(a)-row(b)),Math.abs(col(a)-col(b)));
const track=Array.from({length:52},(_,i)=>raceIndex(0,i));
assert.equal(new Set(track).size,52);
for(const side of slots){
  assert.equal(raceIndex(side,0),starts[side]);
  assert.equal(raceIndex(side,57),finishes[side]);
  const course=Array.from({length:58},(_,i)=>raceIndex(side,i));
  assert.equal(new Set(course).size,58);
  assert.equal(distance(course[51],course[0]),1);
  assert.ok(course.slice(1).every((tile,i)=>distance(tile,course[i])===1));
}

const paths=[];
function record(board){
  const ctx={beginPath(){},closePath(){},stroke(){},fill(){},fillRect(){},strokeRect(){},arc(){},fillText(){},
    moveTo(x,y){this.point=[x,y];},lineTo(x,y){paths.push([...this.point,x,y]);this.point=[x,y];}};
  board.paint(ctx);
}
const xiangqi=setupChinese();
let chosen=54;
const view={board(width,cells,pick,_flag,layout){Object.assign(this,{width,cells,pick,layout});}};
xiangqiBoard(view,xiangqi,chosen,i=>chineseMove(xiangqi,chosen,i,1),i=>{chosen=i;});
assert.equal(view.width,9);
assert.equal(view.cells.length,90);
assert.equal(view.cells.filter(cell=>cell.text).length,32);
assert.equal(view.cells[85].text,'帥');
assert.equal(view.cells[4].text,'將');
assert.match(view.cells[45].className,/ce-xq-target/);
record(view.layout);
for(const y of [.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5,8.5,9.5])assert.ok(paths.some(p=>String(p)===String([.5,y,8.5,y])));
for(const x of [1.5,2.5,3.5,4.5,5.5,6.5,7.5]){
  assert.ok(paths.some(p=>String(p)===String([x,.5,x,4.5])));
  assert.ok(paths.some(p=>String(p)===String([x,5.5,x,9.5])));
}
for(const y of [.5,7.5]){
  assert.ok(paths.some(p=>String(p)===String([3.5,y,5.5,y+2])));
  assert.ok(paths.some(p=>String(p)===String([5.5,y,3.5,y+2])));
}

let picked=null;
const race=initial('race',4);
raceBoard(view,race.teams,0,[1],piece=>{picked=piece;});
assert.equal(view.width,15);
assert.equal(view.cells.length,225);
assert.equal(view.cells.filter(c=>c.kind==='track').length,48);
assert.equal(view.cells.filter(c=>c.kind==='start').length,4);
assert.equal(view.cells.filter(c=>c.kind==='lane').length,24);
assert.equal(view.cells.filter(c=>c.kind==='home'&&c.text).length,16);
const valid=view.cells.findIndex(c=>c.interactive);
view.pick(valid);
assert.equal(picked,1);
race.teams[0]=[51,52,56,57];race.die=1;
assert.deepEqual(raceChoices(race),[1,2]);
const next=transition('race',race,{piece:2});
raceBoard(view,next.teams,0,[],null);
assert.equal(view.cells[finishes[0]].text,'✓2');
race.teams=[[12,-1,-1,-1],[1,-1,-1,-1],[0,-1,-1,-1],[0,-1,-1,-1]];
race.die=2;
assert.equal(transition('race',race,{piece:0}).teams[1][0],-1);
race.teams=[[11,-1,-1,-1],[0,-1,-1,-1],[0,-1,-1,-1],[0,-1,-1,-1]];
assert.deepEqual(raceChoices(race),[]);
console.log('Arcade board layouts and race position rules passed');
