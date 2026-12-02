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

const titles=new Set(),terrain=new Set(),landmarkArt=new Set();
const expectedScenes=new Set(regions.map(r=>r.code));
assert.equal(expectedScenes.size,34);
assert.equal(window.CERegions.sceneCodes().length,34);
const blocked=(x,z)=>{
  if(Math.abs(x)>24||Math.abs(z)>24)return true;
  const inner=[[-16,-16],[0,-16],[16,-16],[-16,0],[0,0],[16,0],[-16,16],[0,16],[16,16]].map(([a,b])=>[a,b,5.7,5.7]);
  const outer=[...[-32,32].flatMap(z=>[-32,-16,0,16,32].map(x=>[x,z,5.5,5.5])),...[-32,32].flatMap(x=>[-16,0,16].map(z=>[x,z,5.5,5.5]))];
  return [...inner,...outer,[-4,13,2.5,2.5],[12,4,2.5,2.5]].some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d);
};
const proj25=(x,z)=>{const u=5+x/5,v=5+z/5;return [480+(u-v)*39,105+(u+v)*19]};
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
  assert.ok(world.includes('Chuyển sang 2.5D'),`${code} must default to 3D on desktop like Hanoi`);
  assert.ok(world.includes('data-world-tab="library"'),`${code} 2.5D Library lot must route to library`);
  assert.ok(world.includes('data-world-tab="life"'),`${code} 2.5D Clinic lot must route to life`);
  const stops=window.CERegions.sceneStops(code);
  const hasDedicated=expectedScenes.has(code);
  const expected=hasDedicated?3:0;
  assert.equal(stops.length,expected,`${code} expected ${expected} stops`);
  assert.equal(window.CE3D.hasScene(code),hasDedicated,`${code} 3D scene parity`);
  assert.equal(new Set(stops.map(stop=>stop.x+','+stop.z)).size,expected);
  if(hasDedicated){
    const match=world.match(new RegExp(`<g data-region-landmark="${code}"[^>]*>([\\s\\S]*?)</g>`));
    assert.ok(match&&match[1].length>40,`${code} needs 2.5D landmark SVG`);
    landmarkArt.add(match[1]);
    for(let i=0;i<stops.length;i++){
      assert.equal(blocked(stops[i].x,stops[i].z),false,`${code} stop ${i+1} (${stops[i].x},${stops[i].z}) must be walkable`);
      for(let j=i+1;j<stops.length;j++){
        const d3=Math.hypot(stops[i].x-stops[j].x,stops[i].z-stops[j].z);
        assert.ok(d3>=10,`${code} stops ${i+1} & ${j+1} too close in 3D (${d3.toFixed(1)})`);
        const [ax,ay]=proj25(stops[i].x,stops[i].z),[bx,by]=proj25(stops[j].x,stops[j].z);
        const d2=Math.hypot(ax-bx,ay-by);
        assert.ok(d2>=60,`${code} stops ${i+1} & ${j+1} too close in 2.5D (${d2.toFixed(1)}px)`);
      }
    }
  }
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
assert.equal(landmarkArt.size,expectedScenes.size,'each dedicated scene must have unique 2.5D art');
assert.equal(titles.size,34);
assert.equal(terrain.size,6);
console.log(`34 regional profiles, ${expectedScenes.size}/34 dedicated scenes, and all mission screens passed`);
