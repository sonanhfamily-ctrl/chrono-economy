import assert from 'node:assert/strict';
import {readdirSync,readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const store=new Map();
const window={matchMedia:()=>({matches:false})};
const localStorage={
  getItem:k=>store.has(k)?store.get(k):null,
  setItem:(k,v)=>store.set(k,String(v)),
  removeItem:k=>store.delete(k)
};
const context=createContext({window,localStorage,URL});
for(const file of ['city-profiles.js','modern-ui.js','player-ux.js','virtual-home.js']){
  runInContext(read(file),context,{filename:file});
}

const UX=window.CEPlayerUX;
const UI=window.CEUI;

// 1. Verify 100% of uppercase SQL error codes across all migrations translate cleanly to Vietnamese.
const migrationDir=new URL('../supabase/migrations/',import.meta.url);
const sqlCodes=new Set();
for(const file of readdirSync(migrationDir).filter(f=>f.endsWith('.sql'))){
  const sql=readFileSync(new URL(file,migrationDir),'utf8');
  for(const m of sql.matchAll(/raise\s+exception\s+'([A-Z][A-Z0-9_]+)'/gi)){
    sqlCodes.add(m[1]);
  }
}
assert.ok(sqlCodes.size>=80,`expected >=80 SQL error codes, found ${sqlCodes.size}`);
for(const code of sqlCodes){
  const res=UX.translateError(code);
  assert.equal(res.code,code,`SQL error ${code} must be recognized in errorMap`);
  assert.notEqual(res.text,code,`SQL error ${code} must translate to Vietnamese`);
  assert.ok(res.text.length>=10,`SQL error ${code} translation should be descriptive`);
}
assert.equal(UX.translateError('INVALID_NUMBER: amount').text,'Số tiền cần là số hợp lệ.');
assert.equal(UX.translateError('OUT_OF_RANGE: price').text,'Giá vượt ngoài giới hạn cho phép.');
assert.equal(UX.translateError('INSUFFICIENT_STOCK').actionTab,'trade');
assert.equal(UX.translateError('INSUFFICIENT_FUNDS').actionTab,'economy');
assert.equal(UX.translateError('CERTIFICATE_REQUIRED').actionTab,'academy');
assert.equal(UX.translateError('HOME_REQUIRED').actionTab,'home');

// 2. CE$ <-> cent conversions
assert.equal(UX.toCents('10'),1000);
assert.equal(UX.toCents('25.5'),2550);
assert.equal(UX.toCents('12,75'),1275);
assert.equal(UX.toCents('0.01'),1);
assert.equal(UX.toCents('100000'),10000000);
assert.ok(Number.isNaN(UX.toCents('')));
assert.ok(Number.isNaN(UX.toCents('abc')));
assert.equal(UX.formatCeInput(1000),'10');
assert.equal(UX.formatCeInput(1250),'12.5');
assert.equal(UX.formatCeInput(1),'0.01');

// 3. Live countdown formatting & ticking
assert.equal(UX.formatRemaining(45000),'45s');
assert.equal(UX.formatRemaining(125000),'2p 05s');
assert.equal(UX.formatRemaining(3725000),'1g 02p 05s');
const futureIso=new Date(Date.now()+65000).toISOString();
const pastIso=new Date(Date.now()-5000).toISOString();
const tagFuture=UX.countdownTag(futureIso,'Sẵn sàng','Còn ',0);
assert.ok(tagFuture.includes('data-countdown-until="'+futureIso+'"'));
assert.ok(!tagFuture.includes('data-ready="true"'));
const tagPast=UX.countdownTag(pastIso,'Sẵn sàng','Còn ',0);
assert.ok(tagPast.includes('data-ready="true"'));
assert.ok(tagPast.includes('Sẵn sàng'));

// Single-fire onReady transition test
const fired=[];
const mockEl={
  dataset:{countdownUntil:pastIso,countdownDone:'Xong',countdownPrefix:'Còn '},
  textContent:'Còn 1s',
  removeAttribute(k){if(k==='data-ready')delete this.dataset.ready;}
};
const mockRoot={querySelectorAll:()=>[mockEl]};
UX.tickCountdowns(mockRoot,0,iso=>fired.push(iso));
UX.tickCountdowns(mockRoot,0,iso=>fired.push(iso));
assert.equal(fired.length,1,'onReady must fire exactly once when countdown reaches 0');
assert.equal(mockEl.textContent,'Xong');
assert.equal(mockEl.dataset.ready,'true');

// 4. Incremental RPC planner
for(const act of ['eat','rest','nap','wake','deposit','withdraw','borrow','repay','buy_raw','produce','start_shift','claim_shift']){
  const plan=UX.rpcPlanForAction(act);
  assert.ok(Array.isArray(plan)&&plan.length===1,`${act} should only refresh 1 RPC`);
}
for(const act of ['city_life_quest','passport_claim','sl_home_use','city_move','global_ship','city_donate','career_task','exam_submit']){
  const plan=UX.rpcPlanForAction(act);
  assert.ok(Array.isArray(plan)&&plan.length>=2&&plan.length<=7,`${act} should refresh 2-7 RPCs`);
}
assert.equal(UX.rpcPlanForAction('join'),null);

// 5. 6-Workspace navigation structure
const primarySpaces=UI.spaces.filter(s=>!s.adminOnly);
assert.equal(primarySpaces.length,6,'must have 6 primary player workspaces');
const allTabs=UI.spaces.flatMap(s=>s.items.map(([k])=>k));
assert.equal(allTabs.length,22,'21 player tabs + 1 admin tab');
assert.equal(new Set(allTabs).size,22,'unique tab keys');
assert.equal(UI.spaceOf('passport').id,'world');
assert.equal(UI.spaceOf('citylife').id,'world');
assert.equal(UI.spaceOf('trade').id,'economy');
assert.equal(UI.spaceOf('family').id,'home');
assert.equal(UI.spaceOf('library').id,'academy');
assert.equal(UI.spaceOf('ranking').id,'arcade');
assert.equal(UI.subnav('dashboard',false),'','dashboard has no subtabs');
assert.ok(UI.subnav('world',false).includes('data-tab="passport"'),'world subnav includes passport');
assert.ok(UI.subnav('world',false).includes('data-tab="citylife"'),'world subnav includes citylife');
assert.ok(UI.subnav('economy',false).includes('data-tab="ledger"'),'economy subnav includes ledger');
assert.equal((UI.nav('dashboard',false).match(/data-space="/g)||[]).length,6,'sidebar shows 6 primary spaces for players');
assert.equal((UI.nav('dashboard',true).match(/data-space="/g)||[]).length,7,'sidebar adds admin space for authorized admin');
assert.equal((UI.mobileTabs('dashboard',false).match(/data-tab="/g)||[]).length,21,'mobile drawer includes all 21 player sub-tabs');

// 6. Onboarding & Today strip
const baseCtx={state:{skills:[],installed:[],home:'studio'},base:{companies:[],life:{hunger:20,energy:25,hygiene:25},shift:{ends:futureIso},batches:[]},city:{},cityLife:{step:0,progress:{}},home34:{routines:[]},career36:{completed:[]}};
assert.equal(UX.onboardingSteps(baseCtx).filter(s=>s.done).length,0);
assert.ok(UX.onboardingCard(baseCtx).includes('0/5'));
const stripHtml=UX.todayStrip({state:baseCtx.state,base:baseCtx.base,city:baseCtx.city,offsetMs:0});
assert.ok(stripHtml.includes('Ca làm việc')&&stripHtml.includes('Sắp đói')&&stripHtml.includes('Năng lượng thấp')&&stripHtml.includes('Vệ sinh thấp'));
UX.setOnboardingHidden(true);
assert.equal(UX.onboardingCard(baseCtx),'','hidden onboarding stays dismissed');
UX.setOnboardingHidden(false);
const fullCtx={state:{skills:[{track:'finance',level:1}],installed:['tv'],home:'flat'},base:{companies:[{id:1}],life:{hunger:80,energy:80,hygiene:80},batches:[]},city:{worked_today:true},cityLife:{step:3,progress:{hanoi:{step:3}}},home34:{routines:['tidy']},career36:{completed:[{track:'finance'}]}};
assert.equal(UX.onboardingSteps(fullCtx).filter(s=>s.done).length,5);
assert.equal(UX.onboardingCard(fullCtx),'','completed 5/5 onboarding auto-hides');

// 7. Home 3D regional vista & souvenir trophy header
for(const [code,name,terrain] of [['hanoi','Hà Nội','metro'],['haiphong','Hải Phòng','port'],['ninhbinh','Ninh Bình','hills'],['lamdong','Lâm Đồng','plateau'],['bacninh','Bắc Ninh','works'],['cantho','Cần Thơ','delta']]){
  const html=window.CEHome.markup({home:'studio',items:[],installed:[]},null,{code,name},{city:code,step:3,progress:{[code]:{step:3}}});
  assert.ok(html.includes(name),`Home markup shows ${name}`);
  assert.ok(html.includes(`data-home-terrain="${terrain}"`),`Home markup tags terrain ${terrain}`);
  assert.ok(html.includes('data-home-trophies="1"'),`Home markup counts unlocked trophy for ${code}`);
}

console.log(`Player UX smoke passed (${sqlCodes.size} SQL error codes translated, 6 workspaces, CE$ conversion, countdowns, incremental RPC plans, Home regional vistas & trophies)`);
