'use strict';
window.CEHome = (() => {
  const plans = {
    studio: ['Phòng đơn'],
    flat: ['Phòng ngủ và bếp'],
    condo: ['Phòng khách, phòng ngủ, bếp và phòng giặt'],
    house: ['Phòng khách và bếp', 'Phòng ngủ và làm việc'],
    villa: ['Phòng khách, bếp, sân vườn và gara', 'Phòng ngủ và thư viện']
  };
  const effects = {
    bed:'Ngủ 8 giờ game', dining:'Sinh hoạt tại bàn ăn', fridge:'Ăn nhẹ', tv:'Xem tivi',
    computer:'Dùng máy tính', ac:'Bật điều hòa', washer:'Giặt đồ', shelf:'Đọc sách',
    kitchen:'Dùng bếp', desk:'Làm việc tại bàn', plant:'Chăm sóc cây'
  };
  const starter = [
    {code:'bed', name:'Giường ngủ', description:'Phục hồi năng lượng sau giấc ngủ.'},
    {code:'dining', name:'Bàn ăn', description:'Tăng 4 xã hội với bàn cơ bản, 10 với bàn đã nâng cấp.'}
  ];
  const defaults = [
    [0,0], [2,0], [4,0], [5,0], [0,2], [5,2], [0,4], [5,4],
    [2,2], [3,2], [1,4], [4,4], [1,1], [4,1]
  ];
  const entry = (x,z) => z===4 && (x===2 || x===3);
  const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let active, generation = 0, floor = 0, selected = '', draft = null, lighting = 'auto';
  let homeCode;
  function reset() {
    dispose();
    floor = 0;
    selected = '';
    draft = null;
    lighting = 'auto';
    homeCode = null;
  }
  function dispose() {
    generation++;
    active?.();
    active = null;
  }
  function pieces(state, data) {
    const catalog = [...starter, ...state.items.filter(item=>!starter.some(s=>s.code===item.code))];
    const placed = (data?.layout||[]).map(item=>({...item}));
    return catalog.filter(item=>starter.some(s=>s.code===item.code)||state.installed.includes(item.code)).map(item=>{
      const saved = placed.find(p=>p.code===item.code);
      if(saved) return {...item,...saved};
      const level = plans[state.home]?.length===2 && ['bed','desk','computer','shelf','ac'].includes(item.code) ? 1 : 0;
      const [x,z] = defaults.find(([x,z])=>!placed.some(p=>p.floor===level&&p.x===x&&p.z===z));
      const position = {code:item.code,floor:level,x,z,turn:0};
      placed.push(position);
      return {...item,...position};
    });
  }
  function markup(state,data) {
    if(homeCode!==state.home) {
      homeCode=state.home;
      floor=0;
      selected='';
      draft=null;
    }
    const rooms = plans[state.home]||plans.studio;
    const piecesHere = pieces(state,data).filter(p=>p.floor===floor);
    return '<article class="ce34-home"><div class="section-head"><div><h2>Nhà ở 3D</h2><p>'+esc(rooms[floor])+'</p></div>'+
      '<label>Ánh sáng <select data-home-light><option value="auto">Theo giờ máy chủ</option><option value="day">Ban ngày</option><option value="night">Ban đêm</option></select></label></div>'+
      (rooms.length>1?'<div class="ce34-home-tools">'+rooms.map((_,i)=>'<button type="button" data-home-floor="'+i+'" aria-pressed="'+(i===floor)+'">Tầng '+(i+1)+'</button>').join('')+'</div>':'')+
      '<div class="ce34-stage"><canvas hidden tabindex="0" aria-label="Nội thất 3D. Dùng WASD hoặc phím mũi tên để đi bộ."></canvas><p data-home-load role="status">Đang tải nội thất 3D…</p></div>'+
      '<div class="ce34-pad" hidden aria-label="Đi bộ">'+[['w','↑'],['a','←'],['s','↓'],['d','→']].map(([key,label])=>'<button type="button" data-home-key="'+key+'" aria-label="'+key+'">'+label+'</button>').join('')+'</div>'+
      '<p><small>Kéo để xoay camera · cuộn hoặc chụm để thu phóng · WASD để đi · chạm vào nội thất để mở thao tác.</small></p>'+
      '<div class="ce34-home-tools" data-home-pieces>'+piecesHere.map(p=>'<button type="button" data-home-select="'+esc(p.code)+'">'+esc(p.name)+'</button>').join('')+'</div>'+
      '<div data-home-detail></div>'+(data?'':'<p><small>Máy chủ chưa bật lưu vị trí và hiệu ứng từng vật. Bạn vẫn có thể khám phá 3D và sử dụng các nút sinh hoạt bên dưới.</small></p>')+
      '</article>';
  }

  function mount(host,state,data,btn,action,render) {
    const root = host.querySelector('.ce34-home');
    if(!root) return;
    const canvas = root.querySelector('canvas');
    const status = root.querySelector('[data-home-load]');
    const panel = root.querySelector('[data-home-detail]');
    const mode = root.querySelector('[data-home-light]');
    const items = pieces(state,data);
    const here = items.filter(p=>p.floor===floor);
    const token = generation;
    let sync = ()=>{};
    let changeLight = ()=>{};
    mode.value=lighting;
    mode.onchange=()=>{lighting=mode.value;changeLight()};
    function detail() {
      const item=items.find(p=>p.code===selected);
      root.querySelectorAll('[data-home-select]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.homeSelect===selected)));
      if(!item){panel.innerHTML='';return}
      const ready=data?.ready?.[item.code];
      const waiting=ready&&Date.parse(ready)>Date.parse(state.server_time);
      const use=data?btn(effects[item.code],'sl_home_use',{code:item.code},waiting):
        item.code==='bed'?btn('Ngủ 8 giờ game','rest'):'';
      const invalid=draft&&(entry(draft.x,draft.z)||items.some(p=>p.code!==item.code&&p.floor===draft.floor&&p.x===draft.x&&p.z===draft.z));
      panel.innerHTML='<h3>'+esc(item.name)+'</h3><p>'+esc(item.description)+'</p>'+use+
        (waiting?'<small> Dùng lại sau '+esc(new Date(ready).toLocaleTimeString('vi-VN'))+'. Làm mới để cập nhật.</small>':'')+
        (['computer','shelf'].includes(item.code)?'<button type="button" data-tab="academy">Mở Học viện</button>':'')+
        (Array.isArray(data?.routines)&&!draft&&data.layout.some(p=>p.code===item.code)?btn('Về vị trí mặc định','sl_home_position_reset',{code:item.code}):'')+
        (data?(draft?'<div class="ce34-home-tools">'+[['left','←'],['right','→'],['up','↑'],['down','↓'],['turn','Xoay 90°'],['floor','Chuyển tầng'],['save','Lưu vị trí'],['cancel','Hủy']].filter(([key])=>key!=='floor'||plans[state.home]?.length>1).map(([key,label])=>'<button type="button" data-home-edit="'+key+'" '+(key==='save'&&invalid?'disabled':'')+'>'+label+'</button>').join('')+'</div><p role="status">'+(invalid?'Ô đã có đồ hoặc nằm ở lối vào.':'Ô '+(draft.x+1)+', '+(draft.z+1)+' · tầng '+(draft.floor+1)+' · '+draft.turn*90+'°')+'</p>':'<button type="button" data-home-edit="start">Sắp xếp đồ</button>'):'');
    }
    function select(code) {
      selected=code;
      draft=null;
      detail();
      sync();
    }
    root.addEventListener('click',e=>{
      const picked=e.target.closest('[data-home-select]');
      if(picked) select(picked.dataset.homeSelect);
      const level=e.target.closest('[data-home-floor]');
      if(level){floor=Number(level.dataset.homeFloor);selected='';draft=null;render();return}
      const edit=e.target.closest('[data-home-edit]')?.dataset.homeEdit;
      if(!edit) return;
      if(edit==='start'){
        const {code,x,z,turn,floor}=items.find(p=>p.code===selected);
        draft={code,x,z,turn,floor};
      } else if(edit==='cancel') {
        if(draft.floor!==items.find(p=>p.code===selected).floor){
          floor=items.find(p=>p.code===selected).floor;
          draft=null;
          render();
          return;
        }
        draft=null;
      } else if(edit==='save') {
        action('sl_home_position',draft);
        return;
      } else if(edit==='turn') draft.turn=(draft.turn+1)%4;
      else if(edit==='floor'){draft.floor=1-draft.floor;floor=draft.floor;render();return}
      else {
        draft.x=Math.max(0,Math.min(5,draft.x+Number(edit==='right')-Number(edit==='left')));
        draft.z=Math.max(0,Math.min(4,draft.z+Number(edit==='down')-Number(edit==='up')));
      }
      detail();
      sync();
      panel.querySelector('[data-home-edit="'+edit+'"]')?.focus();
    });
    detail();

    window.CE3D.load().then(B=>{
      if(token!==generation||!root.isConnected)return;
      if(!B.Engine.isSupported())throw Error('Thiết bị không hỗ trợ WebGL');
      canvas.hidden=false;
      let engine,scene,observer;
      const listeners=new AbortController();
      active=()=>{
        listeners.abort();
        observer?.disconnect();
        engine?.stopRenderLoop();
        scene?.dispose();
        engine?.dispose();
      };
      engine=new B.Engine(canvas,true);
      engine.setHardwareScalingLevel(Math.max(1, (window.devicePixelRatio||1)/1.5));
      scene=new B.Scene(engine);
      const V=(x,y,z)=>new B.Vector3(x,y,z);
      const color=h=>B.Color3.FromHexString(h);
      const camera=new B.ArcRotateCamera('home orbit',Math.PI/3,Math.PI/3,16,V(0,0.7,0),scene);
      camera.lowerRadiusLimit=6;
      camera.upperRadiusLimit=23;
      camera.lowerBetaLimit=.24;
      camera.upperBetaLimit=1.44;
      camera.attachControl(canvas,true);
      camera.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');
      camera.panningSensibility=0;
      const ambient=new B.HemisphericLight('room ambient',V(.2,1,.3),scene);
      const sun=new B.DirectionalLight('window light',V(.5,-1,.55),scene);
      const lamp=new B.PointLight('ceiling lamp',V(0,4,0),scene);
      lamp.diffuse=color('#ffcc84');
      lamp.range=13;
      const hour=(new Date(state.server_time).getUTCHours()+7)%24;
      changeLight=()=>{
        const night=lighting==='night'||lighting==='auto'&&(hour<6||hour>=18);
        scene.clearColor=B.Color4.FromHexString(night?'#19243dff':'#c6e0d9ff');
        ambient.intensity=night?.42:.88;
        sun.intensity=night?.12:1.1;
        lamp.intensity=night?1.4:.15;
      };
      changeLight();
      const materials=new Map();
      const walls=[];
      function box(name,x,y,z,w,h,d,tint,parent) {
        const node=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
        node.position=V(x,y,z);
        if(!materials.has(tint)){
          const m=new B.StandardMaterial(tint,scene);
          m.diffuseColor=color(tint);
          m.specularColor=color('#252525');
          materials.set(tint,m);
        }
        node.material=materials.get(tint);
        node.parent=parent||null;
        node.isPickable=false;
        return node;
      }
      const width=9.6, depth=8;
      box('foundation',0,-.25,0,width+.35,.35,depth+.35,'#815f4b');
      for(let z=0;z<10;z++)for(let x=0;x<8;x++){
        const plank=box('oak plank',-4.2+x*1.2,-.07,-3.6+z*.8,1.19,.12,.79,(x+z)%3===0?'#deb88e':'#d4a87e');
        plank.isPickable=true;
        plank.metadata={homeFloor:true};
      }
      const back=new B.TransformNode('back wall',scene);
      box('wall',0,1.48,-4,width,2.96,.18,'#ede4d4',back);
      box('skirting',0,.13,-3.88,width,.25,.08,'#ab826f',back);
      for(const x of [-2.9,2.9]){
        box('wood window frame',x,1.84,-3.88,2.1,1.28,.1,'#d2a574',back);
        box('glass',x,1.84,-3.8,1.92,1.1,.08,'#8ad1df',back);
        box('window divider',x,1.84,-3.74,.06,1.1,.05,'#fff2db',back);
      }
      walls.push([back,()=>camera.position.z>0]);
      const side=new B.TransformNode('side wall',scene);
      box('sage wall',-4.8,1.48,0,.18,2.96,depth,'#8caa9a',side);
      box('baseboard',-4.68,.13,0,.08,.25,depth,'#d8ba9b',side);
      walls.push([side,()=>camera.position.x>0]);
      box('woven rug',1,.008,.65,2.65,.018,2.2,floor===1?'#887a9e':'#6b9088');
      if(state.home==='flat'||state.home==='condo'||floor===0&&['house','villa'].includes(state.home)){
        box('kitchen tiles',3.22,.012,-2.85,2.8,.02,2.17,'#a1b8ac');
      }
      if(state.home==='condo')box('laundry tiles',-3.13,.014,-2.85,2.94,.02,2.17,'#b4a4aa');
      if(floor===1)box('reading rug',-3,.014,-2.5,2.3,.02,1.78,'#d3bb98');
      box('ceiling light',0,3.05,0,.66,.12,.66,'#f6dfab');
      if(state.home==='villa'&&floor===0){
        box('garden',5.9,-.1,1,2.35,.22,4.5,'#779d65');
        box('garage slab',6.1,-.12,-2.65,2.5,.24,2.3,'#a5aaae');
        box('garage wall',7.25,.85,-2.65,.18,1.7,2.3,'#d5b79d');
        box('garage roof',6.1,1.8,-2.65,2.5,.15,2.4,'#567180');
        for(const z of [-.3,1.2,2.6])box('hedge',6.75,.3,z,.42,.6,.72,'#507750');
      }
      if(['flat','condo','house','villa'].includes(state.home)){
        box('room divider',0,.58,-2.5,.13,1.16,2.95,'#b89274');
        if(state.home==='condo') {
          box('room divider',2.65,.58,-1.15,4.18,1.16,.13,'#b89274');
          box('room divider',-3.35,.58,-1.15,2.8,1.16,.13,'#b89274');
        }
      }

      function furnishing(item){
        const group=new B.TransformNode(item.code,scene);
        const b=(x,y,z,w,h,d,c)=>{
          const mesh=box(item.code,x,y,z,w,h,d,c,group);
          mesh.isPickable=true;
          mesh.metadata={homeItem:item.code};
        };
        const wood='#9f684e', ivory='#eadbc2', metal='#a6b7bd', screen='#27384e';
        const table=()=>{
          b(0,.62,0,1.24,.13,.82,wood);
          for(const x of [-.49,.49])for(const z of [-.29,.29])b(x,.29,z,.105,.58,.105,wood);
        };
        switch(item.code){
          case 'bed':
            b(0,.22,0,1.24,.38,1.35,wood);
            b(0,.44,0,1.19,.15,1.3,ivory);
            b(0,.52,.20,1.2,.12,.86,'#739c89');
            b(0,.57,-.49,.81,.13,.24,'#fff3db');
            b(0,.48,-.68,1.24,.85,.12,wood);
            break;
          case 'dining': case 'desk': case 'computer':
            table();
            if(item.code==='computer'){
              b(0,.94,-.18,.68,.46,.08,screen);
              b(0,.72,.17,.53,.06,.19,metal);
            }else{
              b(0,.28,.58,.45,.14,.37,ivory);
              b(0,.44,.73,.45,.48,.10,wood);
              b(.27,.73,0,.17,.14,.15,'#b16e59');
            }
            break;
          case 'fridge':
            b(0,.79,0,.8,1.58,.74,metal);
            b(0,.96,.38,.78,.04,.05,screen);
            b(.28,.76,.41,.06,.22,.06,ivory);
            break;
          case 'tv':
            b(0,.2,0,1.28,.4,.58,wood);
            b(0,.75,0,1.17,.66,.12,screen);
            b(0,.75,.07,1.07,.55,.03,'#597482');
            break;
          case 'ac':
            b(0,1.91,0,1.28,.31,.42,ivory);
            b(0,1.85,.22,1.02,.07,.025,metal);
            break;
          case 'washer':{
            b(0,.49,0,.92,.98,.85,ivory);
            const drum=B.MeshBuilder.CreateCylinder('washer drum',{diameter:.57,height:.12,tessellation:22},scene);
            drum.parent=group;
            drum.position=V(0,.46,.43);
            drum.rotation.x=Math.PI/2;
            drum.material=materials.get(screen)||box('washer dial',.3,.83,.43,.1,.1,.06,screen,group).material;
            drum.metadata={homeItem:item.code};
            break;
          }
          case 'shelf':
            b(0,.81,-.18,1.15,1.62,.15,wood);
            for(const y of [.28,.72,1.16]){
              b(0,y,0,1.15,.1,.48,wood);
              for(let j=0;j<4;j++)b(-.39+j*.23,y+.22,0,.15,.35,.27,['#835e80','#e1b470','#60978a','#ab6755'][j]);
            }
            break;
          case 'plant':
            b(0,.19,0,.39,.38,.39,'#b36d58');
            for(const [x,y,z] of [[-.16,.55,0],[.14,.65,.08],[0,.79,-.1]])b(x,y,z,.32,.35,.27,'#5e906a');
            break;
          default:
            b(0,.43,0,1.35,.86,.74,'#a1b3a8');
            b(0,.89,0,1.4,.09,.77,ivory);
            b(.4,.95,.01,.41,.04,.45,screen);
            b(-.32,.96,0,.36,.06,.4,metal);
        }
        return group;
      }
      const nodes=new Map(here.map(p=>[p.code,furnishing(p)]));
      const marker=box('layout marker',0,.025,0,1.44,.035,1.44,'#f7d78b');
      function syncFurniture(){
        if(draft&&draft.floor===floor&&!nodes.has(draft.code)){
          nodes.set(draft.code,furnishing(items.find(p=>p.code===draft.code)));
        }
        for(const [code,node] of nodes){
          const p=draft?.code===code?draft:items.find(p=>p.code===code);
          node.setEnabled(p.floor===floor);
          node.position=V((p.x-2.5)*1.6,0,(p.z-2)*1.6);
          node.rotation.y=p.turn*Math.PI/2;
        }
        const node=nodes.get(selected);
        marker.setEnabled(!!node?.isEnabled());
        if(node)marker.position=V(node.position.x,.025,node.position.z);
      }
      sync=syncFurniture;
      sync();
      function person(name,x,z,shirt,scale=1){
        const group=new B.TransformNode(name,scene);
        group.position=V(x,0,z);
        group.scaling.setAll(scale);
        box('shirt',0,.72,0,.47,.53,.31,shirt,group);
        box('head',0,1.17,0,.34,.36,.32,'#c88c67',group);
        box('hair',0,1.36,-.015,.36,.12,.34,'#3e3433',group);
        const legs=[-.12,.12].map(x=>box('leg',x,.22,0,.16,.43,.19,'#40556a',group));
        return {group,legs};
      }
      const avatar=person('Bạn',0,3.2,'#417b88');
      if(floor===0){
        if(state.household?.partner)person('Bạn đời',-.67,2.4,'#b26569');
        for(let i=0;i<(state.household?.children||0);i++)person('Con '+(i+1),-.48+i*.52,1.91,'#c59856',.68);
      }
      const pad=root.querySelector('.ce34-pad');
      pad.hidden=false;
      const keys=new Set();
      const aliases={arrowup:'w',arrowleft:'a',arrowdown:'s',arrowright:'d'};
      const key=e=>aliases[e.key.toLowerCase()]||e.key.toLowerCase();
      const on=(target,name,fn)=>target.addEventListener(name,fn,{signal:listeners.signal});
      on(canvas,'keydown',e=>{if('wasd'.includes(key(e))&&key(e).length===1){e.preventDefault();keys.add(key(e))}});
      on(window,'keyup',e=>keys.delete(key(e)));
      on(window,'blur',()=>keys.clear());
      on(document,'visibilitychange',()=>keys.clear());
      on(canvas,'pointerdown',()=>canvas.focus({preventScroll:true}));
      on(pad,'pointerdown',e=>{
        const button=e.target.closest('[data-home-key]');
        if(button){keys.add(button.dataset.homeKey);button.setPointerCapture(e.pointerId)}
      });
      for(const event of ['pointerup','pointercancel','lostpointercapture'])on(pad,event,e=>keys.delete(e.target.dataset.homeKey));
      scene.onPointerObservable.add(event=>{
        const code=event.pickInfo?.pickedMesh?.metadata?.homeItem;
        if(code)select(code);
        else if(draft&&event.pickInfo?.pickedMesh?.metadata?.homeFloor){
          const point=event.pickInfo.pickedPoint;
          draft.x=Math.max(0,Math.min(5,Math.floor((point.x+4.8)/1.6)));
          draft.z=Math.max(0,Math.min(4,Math.floor((point.z+4)/1.6)));
          detail();
          sync();
        }
      },B.PointerEventTypes.POINTERPICK);
      const blocked=(x,z)=>Math.abs(x)>4.52||Math.abs(z)>3.73||
        state.home!=='studio'&&Math.abs(x)<.28&&z<-.8||
        state.home==='condo'&&(x> .55||x< -1.95)&&Math.abs(z+1.15)<.23||
        [...nodes.values()].some(n=>n.isEnabled()&&Math.abs(n.position.x-x)<.79&&Math.abs(n.position.z-z)<.8);
      let phase=0;
      engine.runRenderLoop(()=>{
        const x=Number(keys.has('d'))-Number(keys.has('a')),z=Number(keys.has('w'))-Number(keys.has('s'));
        const size=Math.hypot(x,z);
        if(size){
          const step=Math.min(.05,engine.getDeltaTime()/1000)*2.6/size;
          const a=camera.alpha, dx=(-Math.sin(a)*x-Math.cos(a)*z)*step, dz=(Math.cos(a)*x-Math.sin(a)*z)*step;
          const p=avatar.group.position;
          if(!blocked(p.x+dx,p.z))p.x+=dx;
          if(!blocked(p.x,p.z+dz))p.z+=dz;
          avatar.group.rotation.y=Math.atan2(dx,dz);
          phase+=step*size*8;
        }
        avatar.legs.forEach((leg,i)=>leg.rotation.x=size?Math.sin(phase+i*Math.PI)*.33:0);
        walls.forEach(([wall,visible])=>wall.setEnabled(visible()));
        scene.render();
      });
      observer=new ResizeObserver(()=>engine.resize());
      observer.observe(canvas);
      status.hidden=true;
    }).catch(error=>{
      if(token!==generation||!root.isConnected)return;
      dispose();
      canvas.hidden=true;
      status.textContent='Không mở được 3D. Bạn có thể dùng danh sách thiết bị bên dưới. '+error.message;
    });
  }
  function routines(state, base, data, btn) {
    if (!Array.isArray(data?.routines)) return '';
    const completed = new Set(data.routines);
    const partner = state.npcs?.find(person => person.id === state.household?.partner);
    const household = !!state.household?.partner;
    const meal = (base.inventory || []).some(item =>
      item.wallet === 'p:' + state.uid && item.sku === 'meal' && item.qty > 0);
    const resting = Date.parse(base.life?.resting_until) > Date.parse(state.server_time);
    const activities = [
      ['tidy', 'Dọn dẹp nhà', state.installed.includes('washer') ? '+18 vệ sinh với máy giặt' : '+10 vệ sinh', ''],
      ['meal', household ? 'Ăn cùng gia đình' : 'Dùng bữa tại nhà',
        household ? '1 suất ăn · +30 no bụng · +12 xã hội' : '1 suất ăn · +30 no bụng',
        meal ? '' : 'Cần 1 suất ăn trong túi đồ'],
      ['movie', 'Xem phim cùng gia đình', '+16 giải trí · +8 xã hội',
        !household ? 'Cần có bạn đời' : !state.installed.includes('tv') ? 'Cần lắp tivi' : '']
    ];
    const cards = activities.map(([code, title, effect, requirement]) => {
      const done = completed.has(code);
      const status = done ? 'Đã hoàn thành hôm nay' :
        resting ? 'Đang nghỉ ngơi' : requirement;
      return '<section><h3>' + title + '</h3><p>' + effect + '</p>' +
        btn(done ? 'Đã xong' : 'Thực hiện', 'sl_home_routine', {code}, !!status) +
        (status ? '<small>' + status + '</small>' : '') + '</section>';
    }).join('');
    return '<article class="ce35-routines"><h2>Sinh hoạt hôm nay</h2><p>' +
      (partner ? 'Sống cùng ' + esc(partner.name) + ' · ' + Number(state.household.children || 0) + ' con · ' : '') +
      completed.size + '/3 hoạt động hoàn thành trong ngày game.</p><div class="grid">' + cards + '</div>' +
      (!meal && !completed.has('meal') ? '<button type="button" data-tab="economy">Tìm suất ăn ở chợ</button>' : '') +
      '</article>';
  }
  function clearDraft(){draft=null}
  return {markup,mount,dispose,reset,clearDraft,plans,routines};
})();
