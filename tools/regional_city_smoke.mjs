import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const migration=read('supabase/migrations/15_vietnam_world.sql');
const seed=migration.split('insert into vn_seed values')[1].split(';')[0];
const regions=[...seed.matchAll(/^\('([^']+)','([^']+)','([^']+)','([^']+)',([\d.]+),([\d.]+),'([^']+)','([^']+)'\)/gm)]
  .map(([,code,name,kind,zone,lat,lon,sector,theme])=>({code,name,kind,zone,lat,lon,sector,theme}));
assert.equal(regions.length,34);
assert.equal(new Set(regions.map(r=>r.code)).size,34);
const window={matchMedia:()=>({matches:false})};
const context=createContext({window,localStorage:{getItem:()=>null}});
for(const file of ['city-profiles.js','character-life.js','babylon-city.js','virtual-society.js','world.js','city-life.js']){
  runInContext(read(file),context,{filename:file});
}

const titles=new Set(),terrain=new Set();
const btn=(label,code,payload)=>`<button data-act="${code}" data-city="${payload.city}">${label}</button>`;
for(const region of regions){
  const {code,name}=region;
  const p=window.CERegions.profile(code);
  assert.ok(p,`${name} needs a mission profile`);
  assert.ok(p.title&&p.role&&p.brief);
  assert.equal(new Set(p.stops).size,3);
  assert.equal(new Set(p.choices).size,2);
  assert.equal(new Set(p.results).size,2);
  titles.add(p.title);terrain.add(p.terrain);
  const v={city:code,regions};
  const world=window.CEWorld.render(v,{selected:code,home:'studio',btn});
  assert.ok(world.includes(`data-ce31-region="${code}"`));
  assert.ok(world.includes(`data-city-preview="${code}"`));
  const stops=window.CERegions.sceneStops(code);
  const expected=['hanoi','haiphong','cantho'].includes(code)?3:0;
  assert.equal(stops.length,expected);
  assert.equal(new Set(stops.map(stop=>stop.x+','+stop.z)).size,expected);
  for(const stop of stops){
    const index=stop.number-1;
    assert.equal(stop.key,['square','market','park'][index]);
    assert.equal(stop.name,p.stops[index]);
    const destination='data-city-preview="'+code+'" data-mission-stop="'+stop.key+'"';
    assert.equal(world.split(destination).length-1,2,'map pin and accessible action');
    const payloads=[];
    window.CECityLife.render({city:code,step:index,hour:12},stop.key,(name,action,payload)=>{
      payloads.push(payload);return name;
    },region,regions.length);
    assert.ok(payloads.length>0);
    assert.ok(payloads.every(value=>value.city===code&&value.location===stop.key&&value.step===index));
  }
  for(let step=0;step<=3;step++){
    const content=window.CECityLife.render({city:code,step,hour:12,route:'fair',progress:{}},null,btn,region,regions.length);
    assert.ok(content.includes(name)&&content.includes(p.stops[Math.min(step,2)]));
    assert.equal((content.match(/data-act="city_life_quest"/g)||[]).length,[1,2,1,0][step]);
  }
  const preview=window.CECityLife.render({city:code==='hanoi'?'danang':'hanoi',step:0,hour:12},null,btn,region,regions.length);
  assert.ok(preview.includes('Xem trước nhiệm vụ'));
  assert.ok(!preview.includes('data-act="city_life_quest"'));
}
assert.equal(titles.size,34);
assert.equal(terrain.size,6);
console.log('34 regional profiles, 34 map/scene destinations, and all mission screens passed');
