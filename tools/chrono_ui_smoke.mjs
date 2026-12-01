import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const source=readFileSync(new URL('../chrono-ui.js',import.meta.url),'utf8');
function boot({stored={},reduced=false,viewTransition=false}={}){
  const store=new Map(Object.entries(stored));
  const calls=[];
  const document={documentElement:{dataset:{}},createElement:()=>({})};
  if(viewTransition)document.startViewTransition=fn=>{calls.push('vt');fn();return {updateCallbackDone:Promise.resolve(),finished:Promise.resolve()}};
  const window={matchMedia:()=>({matches:reduced})};
  const localStorage={getItem:key=>store.has(key)?store.get(key):null,setItem:(key,value)=>store.set(key,String(value))};
  const context=createContext({window,document,localStorage,setTimeout});
  runInContext(source,context,{filename:'chrono-ui.js'});
  return {api:window.CEChrono,root:document.documentElement,store,calls};
}

{
  const {api,root,store}=boot();
  assert.equal(root.dataset.theme,'chrono');
  assert.equal(root.dataset.fx,'full');
  api.set('simple');
  assert.equal(root.dataset.theme,'chrono');
  assert.equal(root.dataset.fx,'low');
  assert.equal(store.get('ce.theme'),'simple');
  api.set('classic');
  assert.equal(root.dataset.theme,'classic');
  api.set('nonsense');
  assert.equal(api.current(),'chrono');
}
{
  const {root}=boot({stored:{'ce.theme':'classic'}});
  assert.equal(root.dataset.theme,'classic');
}
{
  const {root}=boot({stored:{'ce32.quality':'low'}});
  assert.equal(root.dataset.theme,'chrono');
  assert.equal(root.dataset.fx,'low','low 3D quality also turns off decorative effects');
}
{
  const {api}=boot();
  for(const [step,label] of [[0,'Đã xong 0 trên 3 chặng'],[1,'Đã xong 1 trên 3 chặng'],[2,'Đã xong 2 trên 3 chặng'],[3,'Đã hoàn thành cả 3 chặng']]){
    const svg=api.ring(step);
    assert.ok(svg.includes(`aria-label="${label}"`),`step ${step} label`);
    assert.equal((svg.match(/<path d="M[\d.]+ [\d.]+A52/g)||[]).length,3,'three arcs');
    assert.equal((svg.match(/stroke-dasharray="3 4"/g)||[]).length,step<3?1:0,'one dashed arc for the current stage');
  }
  assert.ok(api.ring(99).includes('Đã hoàn thành'));
  assert.ok(api.ring('x').includes('Đã xong 0'));
}
{
  let ran=0;
  const plain=boot();
  plain.api.transition(()=>ran++);
  assert.equal(ran,1,'runs immediately without View Transitions');
  const vt=boot({viewTransition:true});
  vt.api.transition(()=>ran++);
  assert.deepEqual(vt.calls,['vt']);
  const reduced=boot({viewTransition:true,reduced:true});
  reduced.api.transition(()=>ran++);
  assert.deepEqual(reduced.calls,[],'reduced motion skips the transition');
  const simple=boot({viewTransition:true,stored:{'ce.theme':'simple'}});
  simple.api.transition(()=>ran++);
  assert.deepEqual(simple.calls,[],'simple mode skips the transition');
  assert.equal(ran,4);
}
console.log('Chrono theme switch, drum ring and view transition fallbacks passed');
