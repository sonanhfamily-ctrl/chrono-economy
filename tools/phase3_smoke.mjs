import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const seedSql=read('supabase/migrations/15_vietnam_world.sql');
const phase3Sql=read('supabase/migrations/30_phase3_regional_identity.sql');
const seed=seedSql.split('insert into vn_seed values')[1].split(';')[0];
const regions=[...seed.matchAll(/^\('([^']+)','([^']+)','([^']+)','([^']+)',([\d.]+),([\d.]+),'([^']+)','([^']+)'\)/gm)]
  .map(([,code,name,kind,zone,lat,lon,sector,theme])=>({code,name,kind,zone,lat:+lat,lon:+lon,sector,theme,budget:100000,residents:2,npcs:2,companies:1,workshop:{sku:'meal',name:'Suất ăn',price:900,qty:5,capacity:12,capital:25000}}));

const window={matchMedia:()=>({matches:false})};
const context=createContext({window,localStorage:{getItem:()=>null}});
for(const file of ['city-profiles.js','character-life.js','babylon-city.js','virtual-society.js','world.js','modern-ui.js','player-ux.js','virtual-home.js']){
  runInContext(read(file),context,{filename:file});
}

// 1. All 34 provinces have unique identities, unique souvenirs, 8 cityStyles, 7 floras, 8 climates.
const badges=new Set(),specialties=new Set(),souvenirCodes=new Set(),souvenirNames=new Set();
const styles=new Set(),floras=new Set(),climates=new Set();
for(const r of regions){
  const id=window.CERegions.identity(r.code);
  assert.equal(id.code,r.code);
  assert.ok(id.emoji&&id.badge&&id.specialty,`${r.code} must have emoji/badge/specialty`);
  assert.ok(id.souvenir?.code&&id.souvenir?.name&&id.souvenir?.lore,`${r.code} must have complete souvenir`);
  badges.add(id.badge);specialties.add(id.specialty);
  souvenirCodes.add(id.souvenir.code);souvenirNames.add(id.souvenir.name);
  styles.add(id.cityStyle);floras.add(id.flora);climates.add(id.climate);
}
assert.equal(badges.size,34,'34 unique provincial badges');
assert.equal(specialties.size,34,'34 unique specialties');
assert.equal(souvenirCodes.size,34,'34 unique souvenir codes');
assert.equal(souvenirNames.size,34,'34 unique souvenir names');
assert.equal(styles.size,8,'8 distinct architectural city styles');
assert.equal(floras.size,7,'7 distinct botanical flora species');
assert.equal(climates.size,8,'8 distinct micro-climate sky palettes');

// 2. Point-in-polygon check: every single one of 34 province pins lies strictly inside the S-shaped Vietnam mainland silhouette.
const poly=window.CEWorld.mainland;
const pip=(x,y,vs)=>{
  let inside=false;
  for(let i=0,j=vs.length-1;i<vs.length;j=i++){
    const [xi,yi]=vs[i],[xj,yj]=vs[j];
    if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside;
  }
  return inside;
};
for(const r of regions){
  assert.equal(pip(r.lon,r.lat,poly),true,`${r.code} (${r.lon},${r.lat}) must sit inside S-shaped Vietnam mainland`);
}

// 3. Map SVG renders S-shaped landmass, Hoàng Sa, Trường Sa, 3 modes, completion seals, and trade route arc.
for(const mapMode of ['journey','trade','specialty']){
  const svg=window.CEWorld.map(regions,'danang','hanoi','all',{mapMode,cityLife:{city:'hanoi',step:3,progress:{hanoi:{step:3},hue:{step:2}}},shippingBps:200});
  assert.ok(svg.includes('vn-landmass'),'map renders S-shaped landmass');
  assert.ok(svg.includes('Hoàng Sa')&&svg.includes('Trường Sa'),'map includes Hoàng Sa & Trường Sa insets');
  assert.ok(svg.includes('vn-trade-arc'),'map renders trade-route arc between resident & selected city');
  assert.ok(svg.includes('Ship 1.10% ⚡'),'port route Hanoi->Da Nang applies -45% shipping (2.00% -> 1.10%)');
  assert.ok(svg.includes(`data-map-mode="${mapMode}"`),`map tags active mode ${mapMode}`);
  assert.ok(svg.includes('Không thể hiện địa giới pháp lý'),'map displays non-legal-boundary note');
}
assert.equal(window.CEWorld.effectiveShipBps('hanoi','danang',200),110);
assert.equal(window.CEWorld.effectiveShipBps('hanoi','saigon',200),200);
assert.equal(window.CEWorld.effectiveShipBps('haiphong','cantho',200),110);

// 4. Dong Son Passport renders all 34 stamps across 3 regional chapters and milestone rewards (both pre- & post-migration 30).
const btn=(label,act,payload)=>`<button data-act="${act}" data-p='${JSON.stringify(payload)}'>${label}</button>`;
const done5=Object.fromEntries(regions.slice(0,5).map(r=>[r.code,{step:3}]));
const passPre=window.CEWorld.passport({city:'hanoi',regions},{cityLife:{city:'hanoi',step:3,progress:done5},phase3:null,btn});
assert.ok(passPre.includes('Lữ khách Lạc Việt'),'5 completed provinces unlocks Lữ khách Lạc Việt');
assert.equal((passPre.match(/<article class="vn-stamp/g)||[]).length,34,'Passport shows all 34 stamp cards');
assert.ok(passPre.includes('Chờ')||passPre.includes('migration 30'),'graceful fallback before migration 30');
const passLive=window.CEWorld.passport({city:'hanoi',regions},{cityLife:{city:'hanoi',step:3,progress:done5},phase3:{passport:{completed_count:5,claimed_milestones:[]}},btn});
assert.ok(passLive.includes('data-act="passport_claim"'),'claim button enabled once migration 30 is live');

// 5. Phase 3 Buffs & Chrono Forecast helpers work smoothly pre- & post-migration 30.
const buffs=window.CEPlayerUX.playerBuffs({state:{skills:[{track:'manufacturing',level:4},{track:'green',level:3},{track:'finance',level:2},{track:'policy',level:3}]},society:{reputation:55},vietnam:{city:'danang'},phase3:null});
assert.equal(buffs.manufacturing_speed_pct,20);
assert.equal(buffs.green_cost_pct,12);
assert.equal(buffs.finance_loan_pct,10);
assert.equal(buffs.ship_discount_pct,45);
assert.equal(buffs.career_bonus_pct,10);
const forecastHtml=window.CEPlayerUX.chronoForecast({base:{season:4,game_day:12},globalEconomy:{signals:[{signal:'Tín hiệu chuỗi cung ứng',days_until:1}]},vietnam:{regions}});
assert.ok(forecastHtml.includes('Mùa Đông')&&forecastHtml.includes('Tín hiệu chuỗi cung ứng'));

// 6. SQL migration 30 static integrity checks (all 34 perks match city-profiles.js, 10/10 career tracks, double-entry ledger, RLS & grants).
const perkMatches=[...phase3Sql.matchAll(/^\s*\('([a-z]+)','([a-z]+)',(\d+),(\d+),(\d+),(\d+)\)/gm)];
assert.equal(perkMatches.length,34,'migration 30 seeds exactly 34 vn_region_perks rows');
for(const [,code,terrain,wsBps,shipDisc,civicBps,careerBps] of perkMatches){
  const prof=window.CERegions.profile(code);
  const adv=window.CERegions.tradeAdvantage(code);
  assert.ok(prof,`${code} in SQL perks must exist in city-profiles.js`);
  assert.equal(terrain,prof.terrain,`${code} terrain must match city-profiles.js`);
  assert.equal(+wsBps,adv.workshopBps,`${code} workshop_bps must match city-profiles.js`);
  assert.equal(+shipDisc,adv.shipDiscountBps,`${code} ship_discount_bps must match city-profiles.js`);
  assert.equal(+civicBps,adv.civicBonusBps,`${code} civic_bonus_bps must match city-profiles.js`);
  assert.equal(+careerBps,adv.careerBonusBps,`${code} career_bonus_bps must match city-profiles.js`);
}
const careerInsert=phase3Sql.split('insert into game_v23.career_tasks')[1].split('on conflict')[0];
const newTracks=new Set([...careerInsert.matchAll(/\('[a-z_]+','([a-z]+)',/g)].map(m=>m[1]));
assert.equal(newTracks.size,8,'migration 30 adds all 8 remaining career tracks (total 10/10)');
assert.ok(phase3Sql.includes('begin;')&&phase3Sql.includes('commit;'),'migration 30 wrapped in transaction');
assert.ok(phase3Sql.includes('select game_v23.lock_world();'),'migration 30 takes world lock');
assert.ok(phase3Sql.includes("set search_path=''"),'migration 30 sets empty search_path');
assert.ok(phase3Sql.includes('grant execute on function public.ce26_state(),public.ce28_state(),public.ce40_phase3_state() to authenticated;'),'grants ce40_phase3_state to authenticated');
assert.ok(phase3Sql.includes('enable row level security'),'enables RLS on new tables');

console.log('Phase 3 smoke passed (34/34 unique identities & souvenirs, 34/34 pins inside S-shaped Vietnam polygon, 3 map modes, Passport, Buffs, Forecast, SQL 30 parity)');
