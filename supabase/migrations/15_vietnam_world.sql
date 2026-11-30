begin;
select game_v23.lock_world();
create table game_v23.vn_regions(code text primary key references game_v23.city_catalog,name text not null,kind text not null check(kind in ('city','province')),zone text not null check(zone in ('north','central','south')),lat numeric not null check(lat between 8 and 24),lon numeric not null check(lon between 102 and 110),sector text not null references game_v23.recipes,theme text not null);
create temporary table vn_seed(code text,name text,kind text,zone text,lat numeric,lon numeric,sector text,theme text) on commit drop;
insert into vn_seed values
('hanoi','Hà Nội','city','north',21.03,105.85,'tech','Giáo dục, công nghệ và dịch vụ'),
('haiphong','Hải Phòng','city','north',20.86,106.68,'tech','Logistics và công nghiệp cảng'),
('quangninh','Quảng Ninh','city','north',20.95,107.08,'tech','Cảng biển, năng lượng và du lịch'),
('bacninh','Bắc Ninh','city','north',21.28,106.19,'tech','Điện tử và chế tạo'),
('laichau','Lai Châu','province','north',22.4,103.46,'food','Nông nghiệp vùng cao'),
('dienbien','Điện Biên','province','north',21.39,103.02,'food','Nông nghiệp và du lịch'),
('sonla','Sơn La','province','north',21.33,103.91,'food','Nông sản và chế biến'),
('laocai','Lào Cai','province','north',21.72,104.87,'wood','Lâm sản và thương mại miền núi'),
('tuyenquang','Tuyên Quang','province','north',21.82,105.22,'wood','Lâm nghiệp và chế biến'),
('caobang','Cao Bằng','province','north',22.67,106.26,'food','Nông nghiệp và du lịch'),
('langson','Lạng Sơn','province','north',21.85,106.76,'tech','Thương mại và logistics'),
('thainguyen','Thái Nguyên','province','north',21.59,105.84,'tech','Công nghiệp và giáo dục'),
('phutho','Phú Thọ','province','north',21.31,105.4,'wood','Chế biến và sản xuất'),
('hungyen','Hưng Yên','province','north',20.65,106.06,'tech','Công nghiệp phụ trợ'),
('ninhbinh','Ninh Bình','province','north',20.25,105.98,'wood','Du lịch và chế biến'),
('thanhhoa','Thanh Hóa','province','central',19.81,105.78,'tech','Công nghiệp và dịch vụ'),
('nghean','Nghệ An','province','central',18.68,105.68,'food','Nông nghiệp và chế biến'),
('hatinh','Hà Tĩnh','province','central',18.34,105.9,'tech','Công nghiệp và cảng biển'),
('quangtri','Quảng Trị','province','central',17.47,106.6,'wood','Lâm nghiệp và logistics'),
('hue','Huế','city','central',16.47,107.59,'wood','Văn hóa và du lịch'),
('danang','Đà Nẵng','city','central',16.07,108.22,'tech','Du lịch, công nghệ và kinh tế xanh'),
('quangngai','Quảng Ngãi','province','central',15.12,108.8,'tech','Công nghiệp và chế biến'),
('gialai','Gia Lai','province','central',13.78,109.22,'food','Nông sản và logistics'),
('daklak','Đắk Lắk','province','central',12.67,108.04,'food','Cà phê và chế biến nông sản'),
('khanhhoa','Khánh Hòa','province','central',12.24,109.19,'food','Du lịch biển và thực phẩm'),
('lamdong','Lâm Đồng','province','central',11.94,108.44,'food','Nông nghiệp công nghệ cao'),
('dongnai','Đồng Nai','city','south',10.95,106.82,'tech','Công nghiệp chế tạo và logistics'),
('saigon','TP. Hồ Chí Minh','city','south',10.78,106.7,'tech','Tài chính, thương mại và sản xuất'),
('tayninh','Tây Ninh','province','south',10.54,106.41,'food','Nông nghiệp và công nghiệp'),
('dongthap','Đồng Tháp','province','south',10.36,106.36,'food','Nông nghiệp và chế biến'),
('vinhlong','Vĩnh Long','province','south',10.25,105.97,'food','Nông sản và dịch vụ'),
('angiang','An Giang','province','south',10.01,105.08,'food','Nông nghiệp, du lịch và thủy sản'),
('cantho','Cần Thơ','city','south',10.04,105.79,'food','Thương mại và chế biến'),
('camau','Cà Mau','province','south',9.18,105.15,'food','Thủy sản và chế biến');
insert into game_v23.city_catalog(code,name,description) select code,name,theme from vn_seed on conflict(code) do update set name=excluded.name,description=excluded.description;
insert into game_v23.vn_regions select * from vn_seed;
insert into game_v23.wallets(id) select 'city:'||code from vn_seed where code not in ('hanoi','saigon','danang');
select game_v23.money('treasury','city:'||code,100000,'vn_city_seed') from vn_seed where code not in ('hanoi','saigon','danang');
-- Keep the original 18 NPCs and all relationships; new region gets one seed citizen.
create temporary table vn_npc_seed on commit drop as select 18+row_number() over(order by code)::int id,code,name,sector,theme from vn_seed where code not in ('hanoi','saigon','danang');
insert into game_v23.npcs(id,name,sector,preference) select id,(array['Minh','An','Linh','Hải','Tú','Vy','Phúc'])[(id%7)+1]||' · '||name,sector,'meal' from vn_npc_seed;
insert into game_v23.wallets(id) select 'n:'||id from vn_npc_seed;
select game_v23.money('treasury','n:'||id,10000,'vn_npc_seed') from vn_npc_seed;
insert into game_v23.society_profiles(npc,role,avatar,district,city,story,personality,household)
select id,case sector when 'food' then 'Nhân viên chế biến' when 'wood' then 'Thợ sản xuất' else 'Kỹ thuật viên' end,case sector when 'food' then '🌾' when 'wood' then '🪵' else '⚙️' end,'industry',code,'Cư dân mô phỏng tại '||name||'. Định hướng nghề nghiệp: '||theme||'.',(array['Tiết kiệm','Cởi mở','Thực tế'])[(id%3)+1],'Chưa công bố' from vn_npc_seed;
create table game_v23.vn_workshops(code text primary key references game_v23.vn_regions,sku text not null references game_v23.products,capacity int not null check(capacity between 1 and 20));
insert into game_v23.vn_workshops select s.code,r.output,12 from vn_seed s join game_v23.recipes r on r.sector=s.sector;
insert into game_v23.wallets(id) select 'vnw:'||code from vn_seed;
select game_v23.money('treasury','vnw:'||code,25000,'vn_workshop_seed') from vn_seed;
create table game_v23.vn_ticks(day bigint primary key,produced int not null default 0,sold_npc int not null default 0);
create table game_v23.vn_activity(id bigint generated always as identity primary key,code text not null references game_v23.vn_regions,day bigint not null,kind text not null check(kind in ('produce','npc_buy','player_buy')),qty int not null check(qty>0),amount bigint not null check(amount>=0),created_at timestamptz not null default now());
create function game_v23.vn_tick() returns jsonb language plpgsql set search_path='' as $$
declare dy bigint; r record; n record; qtyn bigint; costn bigint; rawcost bigint; px bigint; producedn int:=0; soldn int:=0; w text;
begin
 perform game_v23.lock_world(); if (select paused from game_v23.world where id=1) then return '{"paused":true}'::jsonb; end if;
 dy:=game_v23.day_now();
 if exists(select 1 from game_v23.vn_ticks where day=dy) then return jsonb_build_object('day',dy,'replay',true); end if;
 for r in select v.code,v.sector,s.sku,s.capacity,rr.input,rr.in_qty,rr.out_qty,rr.cost from game_v23.vn_regions v join game_v23.vn_workshops s on s.code=v.code join game_v23.recipes rr on rr.sector=v.sector order by v.code loop
  w:='vnw:'||r.code;
  select coalesce((select qty from game_v23.stock where wallet=w and sku=r.sku),0) into qtyn;
  select reference*r.in_qty into rawcost from game_v23.products where sku=r.input;
  costn:=rawcost+r.cost;
  if qtyn+r.out_qty<=r.capacity and (select balance from game_v23.wallets where id=w)>=costn and coalesce((select qty from game_v23.stock where wallet='supplier' and sku=r.input),0)>=r.in_qty then
   perform game_v23.stock_add('supplier',r.input,-r.in_qty);
   perform game_v23.money(w,'supplier',rawcost,'regional_raw_purchase');
   perform game_v23.money(w,'utility',r.cost,'regional_production');
   perform game_v23.stock_add(w,r.sku,r.out_qty);
   insert into game_v23.vn_activity(code,day,kind,qty,amount) values(r.code,dy,'produce',r.out_qty,costn);
   producedn:=producedn+r.out_qty;
  end if;
  select ceil(reference*1.15)::bigint into px from game_v23.products where sku=r.sku;
  for n in select p.npc from game_v23.society_profiles p join game_v23.npcs np on np.id=p.npc where p.city=r.code and np.preference=r.sku and not exists(select 1 from game_v23.sales s where s.buyer='n:'||p.npc and s.created_at>=now()-interval '8 hours') order by p.npc loop
   if coalesce((select qty from game_v23.stock where wallet=w and sku=r.sku),0)>0 and (select balance from game_v23.wallets where id='n:'||n.npc)>=px then
    perform game_v23.money('n:'||n.npc,w,px,'regional_npc_purchase');
    perform game_v23.stock_add(w,r.sku,-1);
    insert into game_v23.vn_activity(code,day,kind,qty,amount) values(r.code,dy,'npc_buy',1,px);
    soldn:=soldn+1;
   end if;
  end loop;
 end loop;
 insert into game_v23.vn_ticks values(dy,producedn,soldn);
 return jsonb_build_object('day',dy,'produced',producedn,'npc_sales',soldn);
end$$;
create function game_v23.vn_buy(u uuid,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare loc text; r game_v23.vn_workshops%rowtype; px bigint; n bigint; w text;
begin
 if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
 select city into loc from game_v23.city_members where uid=u;
 if loc is null or loc is distinct from p->>'city' then raise exception 'REGION_NOT_RESIDENT'; end if;
 select * into r from game_v23.vn_workshops where code=loc; if not found then raise exception 'REGION_UNAVAILABLE'; end if;
 select ceil(reference*1.15)::bigint into px from game_v23.products where sku=r.sku;
 if game_v23.num(p,'price',1,1000000)<>px then raise exception 'PRICE_CHANGED'; end if;
 n:=game_v23.num(p,'qty',1,10); w:='vnw:'||loc;
 perform game_v23.stock_add(w,r.sku,-n);
 perform game_v23.money(game_v23.player_wallet(u),w,px*n,'regional_player_purchase',u);
 perform game_v23.stock_add(game_v23.player_wallet(u),r.sku,n);
 insert into game_v23.vn_activity(code,day,kind,qty,amount) values(loc,game_v23.day_now(),'player_buy',n,px*n);
 return jsonb_build_object('ok',true);
end$$;
-- The V2.7 dispatcher remains the compatibility layer for all prior features.
alter function game_v23.extra_action(uuid,text,jsonb) rename to extra_action_v27;
create function game_v23.extra_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$begin
 if a='vn_buy' then return game_v23.vn_buy(u,p); end if;
 return game_v23.extra_action_v27(u,a,p);
end$$;
create function public.ce28_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); loc text:=coalesce((select city from game_v23.city_members where uid=u),'hanoi');
begin
 return jsonb_build_object('version','2.8','city',loc,'regions',(select jsonb_agg(to_jsonb(v)||jsonb_build_object('budget',w.balance,'residents',(select count(*) from game_v23.city_members m where m.city=v.code),'npcs',(select count(*) from game_v23.society_profiles p where p.city=v.code),'companies',(select count(*) from game_v23.companies c join game_v23.city_members m on m.uid=c.owner where m.city=v.code),'buildings',coalesce((select jsonb_object_agg(project,level) from game_v23.city_buildings b where b.city=v.code),'{}'::jsonb),'workshop',jsonb_build_object('sku',s.sku,'name',p.name,'price',ceil(p.reference*1.15)::bigint,'qty',coalesce((select qty from game_v23.stock st where st.wallet='vnw:'||v.code and st.sku=s.sku),0),'capital',ww.balance,'capacity',s.capacity),'activity',coalesce((select jsonb_agg(to_jsonb(a) order by id desc) from (select id,day,kind,qty,amount from game_v23.vn_activity where code=v.code order by id desc limit 5)a),'[]'::jsonb)) order by v.zone,v.lat desc) from game_v23.vn_regions v join game_v23.wallets w on w.id='city:'||v.code join game_v23.vn_workshops s on s.code=v.code join game_v23.products p on p.sku=s.sku join game_v23.wallets ww on ww.id='vnw:'||v.code),'tick',(select to_jsonb(t) from game_v23.vn_ticks t order by day desc limit 1));
end$$;
revoke all on all tables in schema game_v23 from public,anon,authenticated;
revoke all on all functions in schema game_v23 from public,anon,authenticated;
revoke all on all sequences in schema game_v23 from public,anon,authenticated;
do $$declare r record;begin for r in select tablename from pg_tables where schemaname='game_v23' and not rowsecurity loop execute format('alter table game_v23.%I enable row level security',r.tablename);end loop;end$$;
revoke all on function public.ce28_state() from public,anon,authenticated;
grant execute on function public.ce28_state() to authenticated;
notify pgrst,'reload schema';
commit;