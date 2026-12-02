'use strict';
// Pure SVG renderer: decorative motion only; all economic actions remain server-authoritative.
window.CEVisual=(()=>{
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=x=>'CE$ '+(Number(x||0)/100).toLocaleString('vi-VN',{maximumFractionDigits:2});
let clock=12,mode='auto',motion=true;
try{mode=localStorage.getItem('ce3.scene.mode')||'auto';motion=localStorage.getItem('ce3.scene.motion')!=='off'&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches}catch{}
function setClock(value){const t=new Date(value);if(!isNaN(t))clock=(t.getUTCHours()+7)%24}
function setMode(v){if(['auto','day','night'].includes(v)){mode=v;try{localStorage.setItem('ce3.scene.mode',v)}catch{}}}
function toggleMotion(){motion=!motion;try{localStorage.setItem('ce3.scene.motion',motion?'on':'off')}catch{}}
function controls(){return '<div class="ce3-scene-controls"><span>Góc nhìn đô thị</span>'+[['auto','Tự động'],['day','Ngày'],['night','Đêm']].map(([k,v])=>'<button type="button" data-scene-mode="'+k+'" aria-pressed="'+(mode===k)+'">'+v+'</button>').join('')+'<button type="button" data-scene-motion aria-pressed="'+motion+'">'+(motion?'Ⅱ Hiệu ứng':'▶ Hiệu ứng')+'</button></div>'}
function svgScene(r,here,home){
const night=mode==='night'||mode==='auto'&&(clock<6||clock>=18),id='ce3-'+String(r.code||'city').replace(/[^a-z0-9]/g,'');
const scenery=window.CERegions.style(r.code),terrain=window.CERegions.profile(r.code)?.terrain??'metro';
const ident=window.CERegions.identity?window.CERegions.identity(r.code):null;
const flora=ident?.flora||'orchard',cityStyle=ident?.cityStyle||'colonial',skyPal=ident?.sky?.[night?'night':'day']||(night?['#0a1635','#1e3150','#31485d']:['#b8e8f5','#d5eef4','#f0e7b9']);
const P=(x,y,z=0)=>[480+(x-y)*39,105+(x+y)*19-z];const pt=p=>p.map(n=>n.toFixed(1)).join(',');
const poly=(p,c,extra='')=>'<polygon points="'+p.map(pt).join(' ')+'" fill="'+c+'" '+extra+'/>';
const plane=(x,y,w,d,c)=>poly([P(x,y),P(x+w,y),P(x+w,y+d),P(x,y+d)],c);
const line=(a,b,c,w=1,extra='')=>'<path d="M'+pt(a)+' L'+pt(b)+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" '+extra+'/>';
const box=(x,y,w,d,h,roof,left,right,windows=true)=>{
let a=P(x,y,h),b=P(x+w,y,h),c=P(x+w,y+d,h),e=P(x,y+d,h);
let s=plane(x+.09,y+.09,w+.14,d+.14,'#112d3930')+poly([e,c,P(x+w,y+d),P(x,y+d)],left)+poly([b,c,P(x+w,y+d),P(x+w,y)],right)+poly([a,b,c,e],roof,'stroke="#ffffff35"');
if(windows)for(let k=12;k<h-5;k+=15){for(let i=.23;i<w-.1;i+=.43)s+=poly([P(x+i,y+d,k),P(x+i+.22,y+d,k),P(x+i+.22,y+d,k+7),P(x+i,y+d,k+7)],night?'#ffd68a':'#98dce8');for(let j=.22;j<d-.1;j+=.43)s+=poly([P(x+w,y+j,k),P(x+w,y+j+.22,k),P(x+w,y+j+.22,k+7),P(x+w,y+j,k+7)],night?'#ffc16d':'#72b9cf')}
return s};
const tree=(x,y)=>{
 let [a,b]=P(x,y);
 if(flora==='pine')return '<ellipse cx="'+a+'" cy="'+b+'" rx="10" ry="4" fill="#153d3740"/><path d="M'+a+' '+b+'v-12" stroke="#664b35" stroke-width="3.5"/><polygon points="'+(a-11)+','+(b-9)+' '+a+','+(b-31)+' '+(a+11)+','+(b-9)+'" fill="'+(night?'#1d4a36':'#2c6b49')+'"/><polygon points="'+(a-8)+','+(b-19)+' '+a+','+(b-36)+' '+(a+8)+','+(b-19)+'" fill="'+(night?'#275d45':'#3b8259')+'"/>';
 if(flora==='palm')return '<ellipse cx="'+a+'" cy="'+b+'" rx="9" ry="4" fill="#153d3740"/><path d="M'+a+' '+b+' q3 -15 2 -28" stroke="#7d5f44" stroke-width="3.2" fill="none"/><circle cx="'+(a+2)+'" cy="'+(b-30)+'" r="10" fill="'+(night?'#245e48':'#398852')+'"/><circle cx="'+(a-2)+'" cy="'+(b-33)+'" r="6" fill="'+(night?'#34785b':'#66b56e')+'"/>';
 const c1=flora==='flamboyant'?(night?'#94362e':'#e34f3f'):flora==='ban'?(night?'#9e8896':'#f5dce6'):flora==='peach'?(night?'#9c6478':'#f0a6be'):flora==='mangrove'?(night?'#1d4d3e':'#2b6e4e'):(night?'#276858':'#48a36e');
 const c2=flora==='flamboyant'?(night?'#b5493c':'#f27757'):flora==='ban'?(night?'#bda8b6':'#fff2f7'):flora==='peach'?(night?'#40836a':'#68b878'):flora==='mangrove'?(night?'#2e6954':'#478f63'):(night?'#40836a':'#8ed18a');
 return '<ellipse cx="'+a+'" cy="'+b+'" rx="12" ry="5" fill="#153d3740"/><path d="M'+a+' '+b+'v-17" stroke="#8b6448" stroke-width="4"/><circle cx="'+a+'" cy="'+(b-22)+'" r="12" fill="'+c1+'"/><circle cx="'+(a-4)+'" cy="'+(b-26)+'" r="7" fill="'+c2+'"/>';
};
const label=(x,y,title,sub)=>{let [a,b]=P(x,y);return '<g pointer-events="none"><rect x="'+(a-73)+'" y="'+(b+5)+'" width="146" height="35" rx="9" fill="#10263d" fill-opacity=".94" stroke="#b2e6d455"/><text x="'+a+'" y="'+(b+19)+'" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">'+esc(title)+'</text><text x="'+a+'" y="'+(b+32)+'" text-anchor="middle" fill="#b8d8e0" font-size="10">'+esc(sub)+'</text></g>'};
const lot=(key,x,y,w,d,title,sub,art)=>'<g class="vn-lot ce3-lot" role="button" tabindex="0" data-world-tab="'+key+'" aria-label="'+esc(title)+'"><title>'+esc(title)+'</title>'+plane(x,y,w,d,night?'#3c665c':'#91bd8c')+art+label(x+w/2,y+d+.1,title,sub)+'</g>';
let s='<svg class="vn-scene ce3-city '+(motion?'':'ce3-still')+'" data-city-style="'+esc(cityStyle)+'" data-flora="'+esc(flora)+'" viewBox="0 0 960 610" role="group" aria-label="Đô thị mô phỏng tương tác"><defs><linearGradient id="'+id+'-sky" x2="0" y2="1"><stop stop-color="'+skyPal[0]+'"/><stop offset=".55" stop-color="'+skyPal[1]+'"/><stop offset="1" stop-color="'+skyPal[2]+'"/></linearGradient><linearGradient id="'+id+'-water" x2="1" y2="1"><stop stop-color="'+(night?'#17394f':'#78c8dd')+'"/><stop offset="1" stop-color="'+(night?'#234c65':'#b8e6e4')+'"/></linearGradient><filter id="'+id+'-shadow"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-opacity=".18"/></filter></defs><rect width="960" height="610" rx="20" fill="url(#'+id+'-sky)"/><circle cx="810" cy="75" r="32" fill="'+(night?'#d6e4f4':'#fff1b0')+'"/>';
for(let i=0;i<7;i++){const x=45+i*140,h=50+(i*37)%80;s+='<path d="M'+(x-100)+' 180 Q'+x+' '+(180-h)+' '+(x+100)+' 180Z" fill="'+(night?'#253e55':'#9cc3ad')+'" opacity=".7"/>'}
if(night)for(let i=0;i<24;i++)s+='<circle cx="'+(30+(i*137)%900)+'" cy="'+(15+(i*31)%100)+'" r="1.6" fill="#fff" opacity=".7"/>';
else s+='<g class="ce3-cloud" fill="#ffffffba"><ellipse cx="175" cy="55" rx="49" ry="13"/><ellipse cx="160" cy="45" rx="23" ry="17"/><ellipse cx="195" cy="44" rx="30" ry="20"/></g>';
if(terrain==='hills'||terrain==='plateau')s+='<path d="M0 235 L118 107 229 200 340 100 462 194 610 92 765 179 870 114 960 209 V280 H0Z" fill="'+scenery.grass+'" opacity=".45"/>';
s+='<g filter="url(#'+id+'-shadow)">'+plane(-.4,-.4,10.8,10.8,night?scenery.grass:scenery.land)+poly([P(-.4,10.4),P(10.4,10.4),P(10.4,10.4,-20),P(-.4,10.4,-20)],scenery.grass)+poly([P(10.4,-.4),P(10.4,10.4),P(10.4,10.4,-20),P(10.4,-.4,-20)],'#426b62')+'</g>';
// Roads and river are decorative, not real route distances.
s+=plane(3.15,0,.75,10,'#526576')+plane(6.35,0,.7,10,'#526576')+plane(0,3.15,10,.75,'#526576')+plane(0,6.35,10,.7,'#526576');
for(const k of [3.52,6.7])s+=line(P(k,0),P(k,10),'#f8eac3',1.4,'stroke-dasharray="7 8"')+line(P(0,k),P(10,k),'#f8eac3',1.4,'stroke-dasharray="7 8"');
const waterScenes=new Set(['ninhbinh','lamdong','dienbien','tuyenquang','caobang','thainguyen','hungyen','thanhhoa','quangtri','gialai','daklak','dongnai']);
const waterside=['metro','port','delta'].includes(terrain)||waterScenes.has(r.code);
s+=plane(0,9.15,10,.85,waterside?scenery.water:scenery.grass);
for(let i=0;i<7;i++){
 const left=i*1.4;
 s+=waterside?line(P(left,9.5),P(left+.7,9.5),'#e0f8fa',1,'opacity=".55"'):
  plane(left+.12,9.37,1.02,.4,i%2===0?scenery.accent:scenery.facade);
}
const theme=r.sector==='food'?'#d7b06d':r.sector==='wood'?'#b68c60':'#8ebfd8';
const hallColors={imperial:['#dca53a','#a64336','#782b24'],coastal:['#4ca4cc','#eef4f6','#c3d7de'],highland:['#6e4d35','#a37d58','#78593c'],plateau:['#b54c38','#eadcc4','#bda98b'],modern:['#73a8cc','#3f6d8f','#2a4c66'],industrial:['#537c94','#dbe5ec','#9db1bd'],canal:['#c76042','#efe2c6','#bfa984'],colonial:['#e3b65b','#efe1c4','#c2a87a']}[cityStyle]||['#e3e8e5','#b4c7cf','#7d98b0'];
const buildings=r.buildings||{};
s+=lot('city',0,0,3,3,'Tòa thị chính','Ngân sách',box(.6,.5,1.9,1.8,cityStyle==='modern'?94:74,hallColors[0],hallColors[1],hallColors[2])+box(1.23,1.05,.55,.55,cityStyle==='modern'?112:96,'#ffd28c',hallColors[1],hallColors[2],false)+tree(.3,2.6)+tree(2.7,2.6));
s+=lot('academy',4,0,2.2,3,'Học viện','10 chuyên ngành',box(4.15,.5,1.7,1.6,62,'#dec5f0','#b6a5d1','#8c8dbb')+box(4.4,2.3,1.4,.45,23,'#f1d2a1','#d7b68d','#ab906e',false)+tree(5.95,2.8));
s+=lot('regional',7.2,0,2.8,3,'Xưởng sản xuất',String(r.workshop?.qty??0)+' hàng',box(7.35,.35,2.2,1.65,34,theme,'#b4a28a','#788b96')+box(9.25,.2,.24,.28,75,'#b8c6d0','#a2a9ac','#71818e',false)+box(8.1,2.15,1.1,.45,15,'#84c9d2','#71a0a8','#51747f',false));
s+=lot('home',0,4,3,2.2,'Khu dân cư',here?'Nhà của bạn':'Nhà ở',box(.25,4.15,1.1,.85,here&&home==='house'?48:30,'#e6a67d','#e0c4a6','#b48c77')+box(1.65,4.4,.8,1.15,51,'#e6c88c','#dccdb2','#b09a7c')+tree(.4,5.9)+tree(2.65,5.9));
let fountain=P(5.08,5.05);s+=lot('citylife',4,4,2.2,2.2,'Quảng trường','Nhiệm vụ địa phương','<ellipse cx="'+fountain[0]+'" cy="'+fountain[1]+'" rx="34" ry="17" fill="#81c5d9" stroke="#e1f6f3" stroke-width="4"/><path d="M'+fountain[0]+' '+fountain[1]+' q-16 -34 0 -28 q16 -6 0 28" stroke="#e6ffff" stroke-width="3" fill="none"/>'+tree(4.3,4.3)+tree(5.9,5.9));
s+=lot('trade',7.2,4,2.8,2.2,'Chợ & logistics','Giao thương',box(7.4,4.2,1.05,1.1,25,'#edb86f','#e6d1a2','#b3946e')+box(8.7,4.4,.95,1.25,38,'#e69a7d','#e4b5a1','#a87b70')+tree(7.4,5.9));
s+=lot('city',0,7.15,3,1.85,'Công viên','Cấp '+Number(buildings.park||0),tree(.35,7.5)+tree(1.1,8.5)+tree(2.5,7.5)+tree(2.7,8.6)+plane(.8,7.8,1.4,.5,'#d9d7ae'));
s+=lot('library',4,7.15,2.2,1.85,'Thư viện','Cấp '+Number(buildings.library||0),box(4.25,7.35,1.7,1.2,buildings.library?48:24,'#c4b6e8','#d1c6e1','#9289b3')+tree(4.15,8.8));
s+=lot('life',7.2,7.15,2.8,1.85,'Trạm y tế','Cấp '+Number(buildings.clinic||0),box(7.5,7.4,1.85,1.1,buildings.clinic?45:22,'#f2f1de','#d9e4df','#94b8b5')+tree(9.7,8.6));
const car=(x,y,dx,dy,color,delay)=>{let a=P(x,y),b=P(x+dx,y+dy);return '<g pointer-events="none"><g><rect x="-8" y="-4" width="16" height="8" rx="3" fill="'+color+'" stroke="#243d50" stroke-width="1"/><rect x="-3" y="-3" width="7" height="5" rx="1" fill="#d6eef4"/>'+ (motion?'<animateMotion path="M'+pt(a)+' L'+pt(b)+'" dur="9s" begin="'+delay+'s" repeatCount="indefinite"/>':'<animateMotion path="M'+pt(a)+' L'+pt(a)+'" dur="1s" fill="freeze"/>')+'</g></g>'};
s+=car(3.5,.15,0,9,'#f4bd55',0)+car(.2,6.7,9.4,0,'#e97870',-4)+car(6.7,9,0,-8.8,'#e6f0f4',-2);
const peak=(x,y,w,h,c)=>{const [a,b]=P(x,y);return '<polygon points="'+(a-w)+','+b+' '+a+','+(b-h)+' '+(a+w)+','+b+'" fill="'+c+'" stroke="#ffffff22"/>'};
const regional25D={
 hanoi:()=>{
  let g=plane(.6,9.25,3.2,.45,'#657d85');
  for(let i=0;i<4;i++)g+=line(P(.6+i*.8,9.25),P(1+i*.8,9.25,12),'#54656c',3)+line(P(1+i*.8,9.25,12),P(1.4+i*.8,9.25),'#54656c',3);
  return g;
 },
 haiphong:()=>{
  let g='';
  for(const x of[1.6,4.2]){
   g+=box(x,9.25,.18,.22,57,'#edac66','#cb834e','#996646',false)+box(x+1,9.25,.18,.22,57,'#edac66','#cb834e','#996646',false);
   g+=line(P(x,9.25,55),P(x+1.35,9.25,55),'#e6a859',6)+line(P(x+.7,9.25,54),P(x+.7,9.9,47),'#e6a859',5);
  }
  return g;
 },
 cantho:()=>{
  let g='';
  for(let i=0;i<6;i++){
   const x=.4+i*1.4,y=9.25+(i%2)*.4;
   g+=plane(x,y,.95,.26,'#885331')+box(x+.18,y,.42,.25,8,'#edca89','#a37e4c','#785a38',false)+line(P(x+.7,y),P(x+.7,y,18),'#8f6945',2);
  }
  return g;
 },
 bacninh:()=>{
  let g=box(1.1,9.2,2.1,.55,26,'#e2edf2','#b8cad6','#869fae',false)+box(4.8,9.2,2.1,.55,24,'#dce7ee','#aebfcb','#7c94a3',false);
  g+=box(3.2,9.32,1.6,.3,10,'#5486a3','#3d6680','#2d4d61',false);
  for(let i=0;i<4;i++)g+=plane(1.25+i*.46,9.25,.35,.42,'#264c6b');
  g+=box(7.8,9.25,1.1,.5,14,'#b04230','#e0ccb0','#9c7d5e',false)+peak(8.35,9.5,24,18,'#9c3828');
  return g;
 },
 ninhbinh:()=>{
  let g='';
  for(const [x,w,h,c] of[[1.1,26,54,'#4d675b'],[2.6,32,68,'#5b7768'],[4.4,24,48,'#476054'],[6.2,30,64,'#577363'],[8.3,28,58,'#4b6458']])g+=peak(x,9.75,w,h,c);
  g+=box(7.8,9.3,.9,.4,18,'#a35538','#e0d2b6','#b59e7d',false);
  for(const x of[1.6,3.7,5.4])g+=plane(x,9.35,.8,.22,'#7c5234');
  return g;
 },
 hue:()=>{
  let g=plane(.8,9.35,5.6,.38,'#939da4');
  for(let i=0;i<6;i++){const [ax,ay]=P(.8+i*.93,9.54),[bx,by]=P(1.73+i*.93,9.54);g+='<path d="M'+ax.toFixed(1)+','+ay.toFixed(1)+' Q'+((ax+bx)/2).toFixed(1)+','+(Math.min(ay,by)-16).toFixed(1)+' '+bx.toFixed(1)+','+by.toFixed(1)+'" stroke="#e8f1f6" stroke-width="2.5" fill="none"/>'}
  g+=box(6.7,9.22,1.4,.5,18,'#dca53a','#9e3e34','#6e2b25',false);
  g+=box(8.6,9.25,.6,.45,38,'#a14e3d','#803b2e','#5c2a21',false)+peak(8.9,9.45,14,16,'#e8b84b');
  return g;
 },
 danang:()=>{
  let g=plane(.9,9.36,6.4,.4,'#dce5eb');
  let d='M'+pt(P(1,9.55));
  for(let i=0;i<4;i++){const [mx,my]=P(1.8+i*1.5,9.55,22),[ex,ey]=P(2.5+i*1.5,9.55,3);d+=' Q'+mx.toFixed(1)+','+my.toFixed(1)+' '+ex.toFixed(1)+','+ey.toFixed(1)}
  g+='<path d="'+d+'" stroke="#f0be42" stroke-width="4.5" fill="none"/>';
  const [hx,hy]=P(7.1,9.55,14);g+='<circle cx="'+hx.toFixed(1)+'" cy="'+hy.toFixed(1)+'" r="6" fill="#ffcf59"/>';
  const [wx,wy]=P(.6,9.55,26);g+='<circle cx="'+wx.toFixed(1)+'" cy="'+wy.toFixed(1)+'" r="17" fill="none" stroke="#e8795d" stroke-width="2.5"/>';
  g+=peak(8.8,9.65,26,48,'#57736a');
  return g;
 },
 lamdong:()=>{
  let g=peak(1.8,9.55,22,42,'#2f9b78')+peak(2.9,9.55,16,28,'#e3b53c');
  for(const x of[4.1,5.7,7.3])g+=box(x,9.22,1.25,.55,16,'#d8eef0','#bddbe0','#98bfc7',false);
  for(let i=0;i<6;i++)g+=peak(.7+i*1.75,9.85,10,24,'#27523c');
  return g;
 },
 saigon:()=>{
  let g=box(.9,9.2,.95,.55,76,'#73a8cc','#3f6d8f','#2a4c66',false)+line(P(1.35,9.45,76),P(1.35,9.45,96),'#e8f6ff',2.2);
  g+=box(2.5,9.2,.85,.5,58,'#4f83a8','#2f5c7d','#1f3f59',false)+plane(3.2,9.32,.65,.22,'#d4e0e8');
  g+=plane(4.5,9.38,3.2,.36,'#dde6ec')+line(P(6.1,9.55),P(6.3,9.55,48),'#eef5f9',4);
  for(const dx of[-1.3,-.7,.7,1.3])g+=line(P(6.3,9.55,44),P(6.1+dx,9.55,4),'#f2f7fa',1.3);
  g+=box(8.1,9.22,1.15,.5,24,'#c45b42','#efe4cc','#c7b89c',false);
  return g;
 },
 quangninh:()=>{
  let g=peak(1.1,9.65,26,46,'#4d665c')+peak(4.1,9.65,16,38,'#62756a')+peak(4.7,9.65,15,34,'#53675d')+peak(8.6,9.65,28,50,'#4c675c');
  for(const x of[2.2,6.4])g+=plane(x,9.38,.9,.28,'#784f32')+peak(x+.45,9.45,9,20,'#a85d38');
  g+=line(P(6.2,9.55),P(6.2,9.55,42),'#eef4f8',3)+line(P(6.2,9.55,39),P(5,9.55,6),'#e6f0f5',1.3)+line(P(6.2,9.55,39),P(7.4,9.55,6),'#e6f0f5',1.3);
  return g;
 },
 laichau:()=>{
  let g=peak(1.6,9.75,38,66,'#465e53')+peak(4.2,9.75,42,74,'#536d5e')+peak(7.5,9.75,36,62,'#597364');
  for(let t=0;t<4;t++)g+=plane(2.4+t*.3,9.22+t*.14,4.4-t*.5,.14,['#6b8f4d','#84a34f','#a5b554','#c4be5a'][t]);
  g+=box(.8,9.25,.9,.45,14,'#614631','#9c7754','#6b4f39',false);
  return g;
 },
 dienbien:()=>{
  let g=peak(1.2,9.75,30,44,'#4f6e54')+peak(4.8,9.75,38,34,'#5a7d56')+peak(8.4,9.75,30,46,'#4f6e54');
  g+=box(4.6,9.32,.42,.35,34,'#e6c36e','#b59352','#856a36',false)+plane(1.8,9.38,2.2,.32,'#7a848a');
  for(const x of[1.1,3.2,6.5,8.2]){const [ax,ay]=P(x,9.4,12);g+='<circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="8" fill="#f3dce6"/>'}
  return g;
 },
 sonla:()=>{
  let g='';
  for(let i=0;i<4;i++)g+=plane(.6+i*1.2,9.25,1.05,.55,i%2?'#4f8c47':'#639e50');
  for(const x of[1.2,2.8,4.3]){const [ax,ay]=P(x,9.45,12);g+='<circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="7" fill="#f7eef2"/>'}
  g+=box(6.2,9.2,2.6,.55,34,'#c7d0d4','#9fa9ad','#758085',false)+plane(6.7,9.45,.45,.4,'#64b8d1')+plane(7.6,9.45,.45,.4,'#64b8d1');
  return g;
 },
 laocai:()=>{
  let g=peak(1.8,9.75,40,74,'#4b5f5c')+peak(1.8,9.75,14,74,'#dde8ec')+peak(5.5,9.75,36,58,'#587066')+peak(8.4,9.75,34,62,'#4e665e');
  g+=line(P(2.2,9.55,52),P(7.8,9.55,24),'#2c3840',2)+box(4.6,9.48,.48,.34,12,'#e05842','#b84330','#8a3122',false);
  for(let t=0;t<3;t++)g+=plane(3.2+t*.4,9.24+t*.14,3.4,.14,['#d9b44a','#c7a03d','#8ca34b'][t]);
  return g;
 },
 tuyenquang:()=>{
  let g=peak(1.3,9.75,28,44,'#456952')+peak(8.4,9.75,30,48,'#456952');
  const [bx,by]=P(2.9,9.55,20);g+='<circle cx="'+bx.toFixed(1)+'" cy="'+by.toFixed(1)+'" r="18" fill="#2e7548"/>';
  g+=box(4.1,9.3,1.1,.45,12,'#c2a46b','#8c6b48','#634b32',false);
  for(const [x,c] of[[1.8,'#e65c4f'],[3.7,'#f2b749'],[5.8,'#47b89c'],[7.4,'#de7c9c']]){const [ax,ay]=P(x,9.4,10);g+='<circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="7" fill="'+c+'"/>'}
  return g;
 },
 caobang:()=>{
  let g=peak(1.2,9.75,30,56,'#476256')+peak(8.5,9.75,30,56,'#4a665a');
  g+=box(2.5,9.25,4.6,.5,28,'#6a8072','#5f7568','#4b5e52',false);
  for(const x of[3,4.2,5.6])g+=plane(x,9.42,.75,.42,'#e4f6fa');
  for(const x of[2.9,5.2])g+=plane(x,9.78,.85,.18,'#b89e64');
  return g;
 },
 langson:()=>{
  let g=peak(1.2,9.75,28,48,'#5c6f64')+peak(8.6,9.75,28,50,'#52665c');
  g+=box(3.3,9.22,.55,.5,30,'#e3dfd3','#c7c2b6','#9c978c',false)+box(5.8,9.22,.55,.5,30,'#e3dfd3','#c7c2b6','#9c978c',false);
  g+=box(3.1,9.22,3.4,.52,10,'#2f6f78','#d6d2c5','#a8a498',false);
  for(let i=0;i<4;i++)g+=box(1.6+i*1.9,9.52,.9,.32,9,['#cb5a46','#2f7c8a','#d9a441','#4d7a58'][i],'#354d59','#243640',false);
  return g;
 },
 thainguyen:()=>{
  let g=peak(1.4,9.7,30,34,'#4b8546')+peak(3.2,9.7,26,28,'#5d994f');
  g+=box(4.8,9.32,.8,.45,14,'#e6ddc8','#c4baa4','#9e9582',false);
  g+=box(6.5,9.2,2.4,.55,24,'#54788c','#cfd8de','#94a5b0',false);
  return g;
 },
 phutho:()=>{
  let g=peak(1.5,9.75,30,38,'#51784e')+peak(4.9,9.75,38,52,'#51784e')+peak(8.3,9.75,30,40,'#51784e');
  g+=box(4.2,9.25,1.4,.5,18,'#9e3c2c','#c99a6b','#9c724c',false)+peak(4.9,9.48,22,22,'#b34836');
  for(const x of[2.2,3.1,6.8,7.7]){const [ax,ay]=P(x,9.45,16);g+=line(P(x,9.45),[ax,ay],'#785e46',2.5)+'<circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="8" fill="#3c7d4b"/>'}
  return g;
 },
 hungyen:()=>{
  let g=box(1.1,9.22,2,.52,18,'#a34332','#d9c59e','#ad9a76',false)+peak(2.1,9.48,28,18,'#b84e3b');
  for(const x of[4.1,5.1]){const [ax,ay]=P(x,9.5,14);g+='<circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="11" fill="#3d854b"/><circle cx="'+(ax+4).toFixed(1)+'" cy="'+(ay+2).toFixed(1)+'" r="3" fill="#d9a54a"/>'}
  g+=box(6.6,9.2,2.3,.55,22,'#4e7a8c','#d8e2e8','#9eb0bd',false);
  return g;
 },
 thanhhoa:()=>{
  let g=box(.9,9.22,2.1,.52,24,'#91a398','#788c82','#576960',false)+plane(3.5,9.38,2.8,.35,'#6f7b82');
  for(let i=0;i<3;i++)g+=line(P(3.6+i*.9,9.55),P(4.05+i*.9,9.55,14),'#57636b',2.5)+line(P(4.05+i*.9,9.55,14),P(4.5+i*.9,9.55),'#57636b',2.5);
  for(const x of[7,7.9,8.8])g+=box(x,9.25,.65,.5,28,'#527d91','#dce4e8','#9eb0b8',false);
  return g;
 },
 nghean:()=>{
  let g='';
  for(let i=0;i<4;i++){const [ax,ay]=P(.9+i*.8,9.45,10);g+='<circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="7" fill="#f2c53d"/>'}
  g+=plane(4.1,9.38,2.6,.32,'#a8b4bc')+line(P(4.9,9.55),P(4.9,9.55,26),'#d2dce2',3)+line(P(6,9.55),P(6,9.55,26),'#d2dce2',3);
  g+=box(7.3,9.25,1.2,.48,14,'#b39460','#c9b28d','#96805f',false);
  for(const x of[7.6,8.4]){const [ax,ay]=P(x,9.75,4);g+='<circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="4.5" fill="#eb8da6"/>'}
  return g;
 },
 hatinh:()=>{
  let g=peak(1.3,9.75,30,42,'#4f6c66')+peak(3.3,9.75,30,48,'#5e7b72')+peak(5.5,9.75,26,38,'#4f6c66');
  g+=plane(1.6,9.4,4.2,.32,'#8d969c')+line(P(2,9.55,6),P(5.2,9.55,20),'#4b6c80',3.5);
  for(const x of[6.7,7.6,8.5])g+=box(x,9.22,.65,.48,30,'#476e85','#cfd9de','#8ca1ad',false);
  return g;
 },
 quangtri:()=>{
  let g=plane(1,9.38,2.4,.35,'#2f7db8')+plane(3.4,9.38,2.4,.35,'#e8be42');
  g+=box(3.1,9.22,.65,.45,22,'#ebe5d8','#ded8ca','#b0aa9c',false)+line(P(3.4,9.4,22),P(3.4,9.4,50),'#d4dce0',2.5);
  const [fx,fy]=P(3.4,9.4,46);g+='<rect x="'+fx.toFixed(1)+'" y="'+(fy-6).toFixed(1)+'" width="14" height="9" fill="#d43f35"/>';
  for(const x of[7.1,8.3]){const [tx,ty]=P(x,9.45,36);g+=line(P(x,9.45),[tx,ty],'#edf2f5',2.5)+'<path d="M'+tx.toFixed(1)+','+ty.toFixed(1)+' l-9,-6 M'+tx.toFixed(1)+','+ty.toFixed(1)+' l10,-3 M'+tx.toFixed(1)+','+ty.toFixed(1)+' l-1,11" stroke="#fff" stroke-width="2"/>'}
  return g;
 },
 quangngai:()=>{
  let g='';
  for(const x of[1.5,2.7]){const [wx,wy]=P(x,9.5,18);g+='<circle cx="'+wx.toFixed(1)+'" cy="'+wy.toFixed(1)+'" r="14" fill="none" stroke="#c7a463" stroke-width="3"/>'}
  g+=box(4.6,9.28,1.7,.45,16,'#5b5550','#4f4b48','#383533',false);
  g+=box(7.8,9.22,.65,.48,40,'#cf4b3c','#f0f2f0','#c4c9c4',false);
  const [lx,ly]=P(8.1,9.45,42);g+='<circle cx="'+lx.toFixed(1)+'" cy="'+ly.toFixed(1)+'" r="5" fill="#fff2b8"/>';
  return g;
 },
 gialai:()=>{
  let g=peak(1.4,9.75,30,44,'#4d6b4e')+peak(8.4,9.75,32,48,'#4d6b4e');
  g+=box(4.2,9.25,1.4,.5,14,'#8c5e3c','#6e4930','#4d321f',false)+peak(4.9,9.48,22,56,'#a8854f');
  for(const x of[2.2,6.8])g+=plane(x,9.52,1.1,.28,'#8f4d38');
  return g;
 },
 daklak:()=>{
  let g='';
  for(const x of[1.1,2.9,4.7])g+=box(x,9.25,1.35,.5,12,'#523c2d','#3e2d22','#2b1f17',false)+peak(x+.68,9.48,20,22,'#3e2d22');
  g+=plane(6.2,9.4,1,.38,'#9c563a')+box(7.5,9.25,1.8,.5,24,'#4d4844','#3b3734','#292624',false)+plane(7.9,9.45,.95,.38,'#e3f6fa');
  return g;
 },
 khanhhoa:()=>{
  let g=box(1.1,9.22,1,.5,36,'#b85437','#c46243','#8c3e27',false)+peak(1.6,9.45,14,18,'#b85437');
  g+=plane(2.6,9.45,3.2,.38,'#ebd7a7');
  for(const x of[3.1,4.2,5.3]){const [ax,ay]=P(x,9.55,14);g+=line(P(x,9.55),[ax,ay],'#856547',2)+'<circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="7" fill="#438f54"/>'}
  for(const x of[6.5,8.2])g+=line(P(x,9.5),P(x,9.5,38),'#eef4f8',3);
  g+=line(P(6.5,9.5,36),P(8.2,9.5,36),'#cbd8e0',1.6);
  return g;
 },
 dongnai:()=>{
  let g=box(.9,9.22,2.8,.52,18,'#8aa5b5','#d8e2e8','#9eb0bd',false)+box(4.7,9.22,.58,.48,52,'#f2f7fa','#e6edf0','#4e8099',false);
  g+=box(6.6,9.22,2.4,.52,20,'#54798c','#cfd8dc','#93a6b0',false);
  return g;
 },
 tayninh:()=>{
  let g=peak(2.5,9.75,44,72,'#4f7054')+line(P(1,9.55,12),P(2.5,9.65,64),'#38454d',1.8);
  g+=box(6,9.22,.65,.48,40,'#d99c3f','#f7f1e6','#c9bfa8',false)+box(7.8,9.22,.65,.48,40,'#d99c3f','#f7f1e6','#c9bfa8',false);
  g+=box(6.5,9.25,1.4,.45,18,'#e6b655','#f3ece0','#c7bea8',false);
  return g;
 },
 dongthap:()=>{
  let g='';
  for(const x of[1,2.2,3.4,4.6,5.8]){const [ax,ay]=P(x,9.5,4);g+='<ellipse cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" rx="12" ry="5" fill="#3e8a52"/><circle cx="'+ax.toFixed(1)+'" cy="'+(ay-4).toFixed(1)+'" r="5" fill="#f28eb0"/>'}
  g+=plane(2.4,9.32,2.6,.22,'#9c7149')+box(7,9.25,1.6,.48,14,'#eb7a94','#8f6b47','#694e33',false);
  return g;
 },
 vinhlong:()=>{
  let g='';
  for(const x of[1,2.2,3.4])g+=box(x,9.25,.75,.5,14,'#b85239','#a3432c','#752e1e',false)+peak(x+.38,9.48,12,24,'#a3432c');
  g+=plane(5.2,9.38,3.6,.34,'#dce5eb');
  for(const x of[6.1,7.9])g+=line(P(x,9.55),P(x,9.55,44),'#eef4f8',3.2)+line(P(x,9.55,40),P(x-.9,9.55,4),'#edf4f8',1.2)+line(P(x,9.55,40),P(x+.9,9.55,4),'#edf4f8',1.2);
  return g;
 },
 angiang:()=>{
  let g=peak(1.6,9.75,32,48,'#517353')+peak(3.4,9.75,26,38,'#517353');
  for(const x of[1.2,2.5,3.8,4.9]){const [ax,ay]=P(x,9.45,28);g+=line(P(x,9.45),[ax,ay],'#755c44',2.2)+'<circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="7" fill="#367847"/>'}
  for(const [x,c] of[[6.1,'#d95c48'],[7.2,'#2f8d9c'],[8.3,'#e3b344']])g+=box(x,9.35,.85,.45,11,c,'#e8e0cf','#bfb6a4',false);
  return g;
 },
 camau:()=>{
  let g='';
  for(const x of[.9,1.9,8.4]){const [ax,ay]=P(x,9.55,14);g+=line(P(x,9.55),[ax,ay],'#5c4736',2.5)+'<circle cx="'+ax.toFixed(1)+'" cy="'+ay.toFixed(1)+'" r="10" fill="#265e41"/>'}
  g+=plane(3.5,9.38,2.6,.42,'#d9d2c2')+line(P(4.6,9.55),P(4.6,9.55,44),'#c7d0d6',3);
  const [s1,s2]=P(4.6,9.55,42),[s3,s4]=P(5.9,9.55,10),[s5,s6]=P(4.6,9.55,10);
  g+='<polygon points="'+s1.toFixed(1)+','+s2.toFixed(1)+' '+s3.toFixed(1)+','+s4.toFixed(1)+' '+s5.toFixed(1)+','+s6.toFixed(1)+'" fill="#f4f7f9"/>';
  g+=box(6.7,9.25,.85,.48,26,'#2f7a85','#d4dce0','#9aa7ad',false);
  return g;
 }
};
if(Object.hasOwn(regional25D,r.code))s+='<g data-region-landmark="'+esc(r.code)+'" pointer-events="none">'+regional25D[r.code]()+'</g>';
for(const stop of window.CERegions.sceneStops(r.code)){
 const [x,y]=P(5+stop.x/5,5+stop.z/5);
 s+='<g class="vn-lot" role="button" tabindex="0" data-city-preview="'+esc(r.code)+'" data-mission-stop="'+stop.key+'" aria-label="'+esc(stop.name)+'"><title>'+esc(stop.name)+'</title><circle cx="'+x+'" cy="'+y+'" r="28" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="15" fill="#174f51" stroke="#ffcf84" stroke-width="3"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="white" font-weight="bold">'+stop.number+'</text></g>';
}
return s+'<g pointer-events="none"><rect x="22" y="68" width="276" height="58" rx="12" fill="#10263de8" stroke="'+(scenery.accent||'#5ee8c1')+'" stroke-opacity=".45"/><text x="36" y="87" fill="#a9e8dc" font-size="10.5" letter-spacing="1.4">'+esc((ident?.emoji?ident.emoji+' ':'')+(ident?.badge||'VIRTUAL SOCIETY'))+'</text><text x="36" y="109" fill="white" font-weight="bold" font-size="17">'+esc(r.name)+'</text></g></svg>'}
function scene(r,here,home){const svg=svgScene(r,here,home);return window.CE3D?window.CE3D.markup(r,here,home,svg):svg}
function spark(hist){const v=(hist||[]).map(x=>Number(x.price)).filter(Number.isFinite);if(v.length<2)return '<span class="muted">—</span>';const lo=Math.min(...v),hi=Math.max(...v);return '<svg viewBox="0 0 110 32" class="ce3-spark" aria-label="Lịch sử giá"><polyline points="'+v.map((n,i)=>(i*108/(v.length-1)+1).toFixed(1)+','+(29-(n-lo)*26/Math.max(1,hi-lo)).toFixed(1)).join(' ')+'" stroke="'+(v.at(-1)>=v[0]?'#2fd9a3':'#fb8794')+'" stroke-width="2" fill="none"/></svg>'}
function dashboard({state,base,city,g,society,vietnam,btn,ranking,cityLife,home34,career36,phase3,offsetMs=0}){
 const {icon,jump,needs}=window.CEUI;
 const region=vietnam.regions.find(entry=>entry.code===vietnam.city);
 const localId=region&&window.CERegions?.identity?window.CERegions.identity(region.code):null;
 const assets=g.assets||[];
 const total=assets.reduce((sum,entry)=>sum+Number(entry.price)*Number(entry.owned||0),0);
 const rank=ranking?.rows?.find(entry=>entry.mine);
 const mission=window.CECityLife.mission(cityLife,region);
 const completedSet=new Set(Object.entries(cityLife?.progress||{}).filter(([,p])=>Number(p?.step)===3).map(([code])=>code));
 if(Number(cityLife?.step)===3&&cityLife?.city)completedSet.add(cityLife.city);
 const completedCount=completedSet.size,totalRegions=vietnam.regions.length||34;
 const resting=base?.life?.resting_until&&Date.parse(base.life.resting_until)>(Date.now()+offsetMs);
 const hero=`<section class="ce320-hero" aria-labelledby="ce320-greeting"><div>
   <p class="ce320-residence">${icon('city')}${esc((localId?.emoji?localId.emoji+' ':'')+(region?.name||vietnam.city))} · ${completedCount}/${totalRegions} tỉnh</p>
   <h2 id="ce320-greeting">Chào, ${esc(state.player.name)}</h2>
   </div>${jump('world','Mở bản đồ')}</section>`;
 const strip=window.CEPlayerUX?.todayStrip({state,base,city,offsetMs})||'';
 const onboarding=window.CEPlayerUX?.onboardingCard({state,base,city,cityLife,home34,career36})||'';
 const kpi=(key,label,value)=>`<div class="ce320-kpi"><span class="ce320-kpi-icon">${icon(key)}</span>
   <div><small>${label}</small><strong>${esc(value)}</strong></div></div>`;
 const metrics=`<div class="ce320-wallet" aria-label="Chỉ số kinh tế">
   ${kpi('economy','Tiền mặt',money(state.cash))}${kpi('global','Danh mục đầu tư',money(total))}
   ${kpi('city','Ngân sách địa phương',money(region?.budget))}${kpi('ranking','Xếp hạng',rank?'#'+rank.wealth_rank:'—')}
   </div>`;
 const restBtns=resting?btn('Thức dậy sớm','wake'):btn('Nghỉ ngắn 15p','nap')+btn('Ngủ sâu','rest');
 const profile=`<article class="ce320-panel ce320-player"><div class="section-head"><div>
   <h2>Nhu cầu nhân vật</h2><small>Uy tín ${Number(society.reputation||0)}/100</small></div>${jump('life','Chi tiết')}</div>
   <div class="need-grid">${needs(base.life)}</div><div class="quick-actions">
   ${btn('Ăn','eat')}${restBtns}${btn('Cập nhật nhu cầu','life_refresh')}</div></article>`;
 const market=assets.map(entry=>{
   const change=entry.previous?((entry.price/entry.previous-1)*100).toFixed(2)+'%':'—';
   return `<div class="ce3-ticker"><div><b>${esc(entry.code)}</b><small>${esc(entry.name)}</small></div>
     ${spark(entry.history)}<b>${money(entry.price)}</b><span class="${entry.price<entry.previous?'down':'up'}">${change}</span></div>`;
 }).join('');
 const signals=g.signals||[];
 const seasonName=['Xuân','Hạ','Thu','Đông'][Number(base?.season)-1]||'—';
 const seasonTip={1:'Mùa Xuân · Chu kỳ bình ổn, phù hợp tích lũy sản xuất.',2:'Mùa Hạ · Nhu cầu Suất ăn giảm biên giá, ưu tiên giao thương Nội thất/Thiết bị.',3:'Mùa Thu · Nhu cầu cân bằng trên cả 3 ngành.',4:'Mùa Đông · Cư dân chi mạnh cho Nội thất (tới CE$60/đơn)!'}[Number(base?.season)]||'Theo dõi tín hiệu thị trường.';
 const forecastLine=`<p class="ce-forecast-note"><small><b>Dự báo Thời gian · Mùa ${esc(seasonName)}:</b> ${esc(seasonTip)}${signals.length?' · '+signals.length+' tín hiệu cánh bướm sắp mở!':''}</small></p>`;
 const links=[['passport','Hộ chiếu 34 tỉnh'],['home','Nhà ở 3D'],['economy','Ngân hàng & Xưởng'],['arcade','Khu Giải Trí']];
 return hero+strip+`<div class="ce320-overview">${missionCard(mission,jump,icon,completedCount,totalRegions)}${metrics}</div>`+
   onboarding+
   `<section class="ce320-link-grid" aria-label="Truy cập nhanh">${links.map(([key,label])=>jump(key,label)).join('')}</section>
   <div class="ce320-home-layout">${profile}<article class="ce320-panel ce320-market">
   <div class="section-head"><h2>Thị trường & Dự báo</h2>${jump('global','Đầu tư')}</div>${forecastLine}${market||'<p>Chưa có dữ liệu thị trường.</p>'}</article></div>`+
   (region?`<article class="ce320-panel ce320-local"><div><h2>${esc((localId?.emoji?localId.emoji+' ':'')+'Đô thị '+region.name)}</h2>
   <p>${esc(localId?.trade?.perk||region.theme)}</p>
   <p><small>${Number(region.npcs||0)} cư dân NPC · ${Number(region.companies||0)} doanh nghiệp · ${Number(region.workshop?.qty||0)} hàng trong xưởng · Hộ chiếu ${completedCount}/${totalRegions} tỉnh</small></p></div>
   <div class="vn-hero-actions"><button type="button" class="ce-jump" data-tab="passport">${icon('passport')}Hộ chiếu</button><button type="button" class="ce-jump" data-view-region="${esc(region.code)}">${icon('world')}Xem cảnh đô thị</button></div></article>`:'');
}
function missionCard(mission,jump,icon,completedCount=0,totalRegions=34){
 const label=`<div class="ce320-quest-label">${icon('citylife')}Nhiệm vụ địa phương · ${completedCount}/${totalRegions} tỉnh</div>`;
 if(!mission?.own){
   return `<article class="ce320-quest">${label}<p>Chưa tải được tiến độ địa phương.</p>
     <button type="button" class="ce320-primary" data-refresh-state>Thử tải lại</button></article>`;
 }
 const {step,profile,place}=mission;
 const finished=step===3;
 const cta=finished?'Xem kết quả':step===0?'Bắt đầu nhiệm vụ':'Tiếp tục nhiệm vụ';
 return `<article class="ce320-quest" aria-labelledby="ce320-quest-title">${window.CEChrono?.ring(step)??''}${label}
   <h2 id="ce320-quest-title">${esc(profile.title)}</h2>
   <p class="ce320-quest-stage">${finished?'Đã hoàn thành':'Chặng '+(step+1)+' · '+esc(place)}</p>
   <div class="ce320-quest-progress"><progress max="3" value="${step}" aria-label="Chặng đã hoàn thành"></progress><span>${step}/3 chặng</span></div>
   ${jump('citylife',cta,true)}</article>`;
}
return {scene,controls,setClock,setMode,toggleMotion,dashboard,spark};
})();
