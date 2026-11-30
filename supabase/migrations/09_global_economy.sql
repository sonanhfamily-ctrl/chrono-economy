begin;
select game_v23.lock_world();
create table game_v23.global_policy(id int primary key check(id=1),saving_bps int not null check(saving_bps between 5 and 20),loan_fee_bps int not null check(loan_fee_bps between 50 and 300),shipping_bps int not null check(shipping_bps between 100 and 500),phase text not null,updated_at timestamptz not null default now());
insert into game_v23.global_policy values(1,10,100,200,'stable',now());
create table game_v23.global_assets(code text primary key,name text not null,sector text not null,base_price bigint not null check(base_price>0),price bigint not null check(price>0),previous bigint not null check(previous>0),float_qty int not null check(float_qty>=0),total_qty int not null check(total_qty>0),check(float_qty<=total_qty));
insert into game_v23.global_assets values ('CEFOOD','Chrono Food','food',1200,1200,1200,5000,5000),('CEWOOD','Chrono Homes','wood',2200,2200,2200,5000,5000),('CETECH','Chrono Tech','tech',3600,3600,3600,5000,5000),('CEGREEN','Green Grid','green',1800,1800,1800,5000,5000),('CEINDEX','Chrono Index','index',2500,2500,2500,5000,5000),('CEBOND','City Bond Fund','bond',1000,1000,1000,5000,5000);
insert into game_v23.wallets(id) values('global_market');
select game_v23.money('bank','global_market',20000000,'global_market_seed');
create table game_v23.global_holdings(uid uuid references game_v23.players,code text references game_v23.global_assets,qty int not null check(qty between 0 and 5000),cost bigint not null check(cost>=0),primary key(uid,code));
create table game_v23.global_trades(id bigint generated always as identity primary key,uid uuid not null references game_v23.players,code text not null references game_v23.global_assets,side text not null check(side in ('buy','sell')),qty int not null check(qty>0),price bigint not null,fee bigint not null,created_at timestamptz not null default now());
create table game_v23.global_routes(id bigint generated always as identity primary key,uid uuid not null references game_v23.players,listing uuid not null references game_v23.listings,origin text not null references game_v23.city_catalog,destination text not null references game_v23.city_catalog,sku text not null,qty int not null,gross bigint not null,shipping bigint not null,created_at timestamptz not null default now(),check(origin<>destination));
create table game_v23.global_ticks(day bigint primary key,phase text not null,created_at timestamptz not null default now());
create table game_v23.global_history(day bigint,code text references game_v23.global_assets,price bigint not null,primary key(day,code));
create table game_v23.global_events(id bigint generated always as identity primary key,parent_id bigint references game_v23.global_events,reveal_day bigint not null,signal text not null,title text not null,description text not null,sector text not null,impact_bps int not null check(impact_bps between -600 and 600),revealed boolean not null default false);
create table game_v23.global_interest(uid uuid references game_v23.players,day bigint,amount bigint not null check(amount>=0),primary key(uid,day));
create table game_v23.global_store(sku text primary key references game_v23.products,qty int not null check(qty between 0 and 200),max_qty int not null check(max_qty between 1 and 200));
insert into game_v23.global_store values('meal',12,50),('furniture',3,15),('device',2,10);
insert into game_v23.wallets(id) values('npc_factory');
select game_v23.money('treasury','npc_factory',1000000,'npc_factory_seed');
-- All new actions remain under the existing transactional idempotency and world lock.
create function game_v23.global_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare w text:=game_v23.player_wallet(u); code text:=p->>'code'; n int; px bigint; gross bigint; fee bigint; asset game_v23.global_assets%rowtype; holding game_v23.global_holdings%rowtype; l game_v23.listings%rowtype; orig text; dest text; sku text:=p->>'sku'; ref bigint; pol game_v23.global_policy%rowtype;
begin
 if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
 select * into pol from game_v23.global_policy where id=1;
 case a
 when 'global_buy' then
  n:=game_v23.num(p,'qty',1,100); px:=game_v23.num(p,'price',1,10000000);
  select * into asset from game_v23.global_assets ga where ga.code=global_action.code; if not found or asset.price<>px then raise exception 'PRICE_CHANGED'; end if;
  if asset.float_qty<n then raise exception 'MARKET_INVENTORY'; end if;
  gross:=px*n; fee:=greatest(1,(gross+99)/100);
  perform game_v23.money(w,'global_market',gross,'investment_buy',u); perform game_v23.money(w,'treasury',fee,'investment_fee',u);
  insert into game_v23.global_holdings(uid,code,qty,cost) values(u,code,n,gross) on conflict(uid,code) do update set qty=game_v23.global_holdings.qty+excluded.qty,cost=game_v23.global_holdings.cost+excluded.cost;
  update game_v23.global_assets ga set float_qty=float_qty-n where ga.code=global_action.code;
  insert into game_v23.global_trades(uid,code,side,qty,price,fee) values(u,code,'buy',n,px,fee);
 when 'global_sell' then
  n:=game_v23.num(p,'qty',1,100); px:=game_v23.num(p,'price',1,10000000);
  select * into asset from game_v23.global_assets ga where ga.code=global_action.code; if not found or asset.price<>px then raise exception 'PRICE_CHANGED'; end if;
  select * into holding from game_v23.global_holdings h where h.uid=u and h.code=global_action.code;
  if not found or holding.qty<n then raise exception 'INSUFFICIENT_HOLDINGS'; end if;
  gross:=px*n; fee:=greatest(1,(gross+99)/100);
  if (select balance from game_v23.wallets where id='global_market')<gross then raise exception 'MARKET_LIQUIDITY'; end if;
  perform game_v23.money('global_market',w,gross-fee,'investment_sell',u); perform game_v23.money('global_market','treasury',fee,'investment_fee',u);
  update game_v23.global_holdings h set qty=h.qty-n,cost=case when h.qty=n then 0 else h.cost-(h.cost*n/h.qty) end where h.uid=u and h.code=global_action.code;
  update game_v23.global_assets ga set float_qty=float_qty+n where ga.code=global_action.code;
  insert into game_v23.global_trades(uid,code,side,qty,price,fee) values(u,code,'sell',n,px,fee);
 when 'global_ship' then
  n:=game_v23.num(p,'qty',1,100); px:=game_v23.num(p,'price',1,10000000);
  select li.* into l from game_v23.listings li where li.id=(p->>'listing')::uuid and li.status='open' and li.remaining>=n; if not found or l.price<>px then raise exception 'PRICE_CHANGED'; end if;
  select coalesce(m.city,'hanoi') into orig from game_v23.companies c left join game_v23.city_members m on m.uid=c.owner where c.id=l.company;
  select coalesce((select city from game_v23.city_members where uid=u),'hanoi') into dest;
  if orig=dest then raise exception 'SAME_CITY_USE_MARKET'; end if;
  gross:=px*n; fee:=greatest(1,(gross*pol.shipping_bps+9999)/10000);
  if game_v23.num(p,'shipping',1,10000000)<>fee then raise exception 'SHIPPING_CHANGED'; end if;
  perform game_v23.money(w,'city:'||dest,fee,'intercity_shipping',u); perform game_v23.buy_listing(w,l.id,n,u);
  insert into game_v23.global_routes(uid,listing,origin,destination,sku,qty,gross,shipping) values(u,l.id,orig,dest,l.sku,n,gross,fee);
 when 'global_store_buy' then
  n:=game_v23.num(p,'qty',1,10); px:=game_v23.num(p,'price',1,10000000);
  select ceil(reference*1.25)::bigint into ref from game_v23.products pr where pr.sku=global_action.sku and not raw;
  if ref is null or px<>ref then raise exception 'PRICE_CHANGED'; end if;
  update game_v23.global_store gs set qty=gs.qty-n where gs.sku=global_action.sku and gs.qty>=n; if not found then raise exception 'STORE_EMPTY'; end if;
  perform game_v23.money(w,'npc_factory',n*px,'npc_store_sale',u); perform game_v23.stock_add(w,sku,n);
 else raise exception 'UNKNOWN_GLOBAL_ACTION';
 end case; return jsonb_build_object('ok',true);
end$$;
-- Make existing market path charge the same intercity freight, or require the dedicated UI.
alter function game_v23.production_action(uuid,text,jsonb) rename to production_action_v23;
create function game_v23.production_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare orig text; dest text; begin
 if a='buy_goods' then
 select coalesce(m.city,'hanoi') into orig from game_v23.listings l join game_v23.companies c on c.id=l.company left join game_v23.city_members m on m.uid=c.owner where l.id=(p->>'listing')::uuid;
 select coalesce((select city from game_v23.city_members where uid=u),'hanoi') into dest;
 if orig is not null and orig<>dest then raise exception 'USE_INTERCITY_TRADE'; end if;
 end if;
 return game_v23.production_action_v23(u,a,p);
end$$;
alter function game_v23.core_action(uuid,text,jsonb) rename to core_action_v25;
create function game_v23.core_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare n bigint; fee bigint; result jsonb; begin
 result:=game_v23.core_action_v25(u,a,p);
 if a='borrow' then n:=game_v23.num(p,'amount',1,150000); select greatest(1,(n*loan_fee_bps+9999)/10000) into fee from game_v23.global_policy where id=1;
 perform game_v23.money(game_v23.player_wallet(u),'bank',fee,'loan_origination_fee',u); return result||jsonb_build_object('fee',fee);
 end if; return result;
end$$;
create or replace function game_v23.extra_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$begin
 if left(a,7)='global_' then return game_v23.global_action(u,a,p); end if;
 if a in ('city_move','city_vote','city_donate','city_visit','city_work_start','city_work_claim','city_import_legacy') then return game_v23.city_action(u,a,p); end if;
 if left(a,3)='sl_' then return game_v23.sl_action(u,a,p); end if;
 if a='rest' and exists(select 1 from game_v23.city_work where uid=u and not paid) then raise exception 'CITY_WORK_ACTIVE'; end if;
 return game_v23.life_action(u,a,p);
end$$;
create function game_v23.global_tick() returns jsonb language plpgsql set search_path='' as $$
declare d bigint:=game_v23.day_now(); lastd bigint; dy bigint; phase text; unmet int; bps int; ev record; ar record; rr record; player record; gain bigint; source_funds bigint; units int; event_id bigint; sect text; effect int; r int;
begin
 perform game_v23.lock_world(); if (select paused from game_v23.world where id=1) then return '{"paused":true}'::jsonb; end if;
 select coalesce(max(day),d-1) into lastd from game_v23.global_ticks;
 for dy in select generate_series(lastd+1,least(d,lastd+3)) loop
  select coalesce((select ds.unmet from game_v23.daily_stats ds where ds.day<=dy order by ds.day desc limit 1),7) into unmet;
  phase:=case when unmet>=10 then 'shortage' when unmet<=3 then 'expansion' else 'stable' end;
  update game_v23.global_policy set phase=global_tick.phase,saving_bps=case phase when 'shortage' then 20 when 'expansion' then 5 else 10 end,loan_fee_bps=case phase when 'shortage' then 200 when 'expansion' then 75 else 100 end,shipping_bps=case phase when 'shortage' then 300 else 200 end,updated_at=now() where id=1;
  -- Generate a delayed two-stage causal chain once every 3 game days.
  if dy%3=0 then
   r:=floor(random()*3)::int; sect:=(array['food','wood','tech'])[r+1]; effect:=case when random()<.5 then -400 else 400 end;
   insert into game_v23.global_events(reveal_day,signal,title,description,sector,impact_bps) values(dy+1,'Tín hiệu biến động chuỗi cung ứng','Biến động ngành '||sect,'Cú sốc mô phỏng làm thay đổi giá nhóm ngành.',sect,effect) returning id into event_id;
   insert into game_v23.global_events(parent_id,reveal_day,signal,title,description,sector,impact_bps) values(event_id,dy+2,'Tín hiệu lan truyền nhu cầu','Hiệu ứng lan truyền','Tác động tiếp theo lên chỉ số chung.','index',effect/2);
  end if;
  update game_v23.global_events set revealed=true where reveal_day<=dy and not revealed;
  for ar in select * from game_v23.global_assets loop
   select coalesce(sum(impact_bps),0)::int into bps from game_v23.global_events where revealed and reveal_day=dy and sector=ar.sector;
   bps:=greatest(-600,least(600,bps+case phase when 'shortage' then -75 when 'expansion' then 75 else 0 end+floor(random()*201)::int-100));
   update game_v23.global_assets set previous=price,price=greatest(base_price/2,least(base_price*3,round(price*(10000+bps)::numeric/10000)::bigint)) where code=ar.code;
   insert into game_v23.global_history select dy,code,price from game_v23.global_assets where code=ar.code;
  end loop;
  -- Pay capped daily savings yield from the bank, no balance creation.
  for player in select p.uid,w.balance from game_v23.players p join game_v23.wallets w on w.id='s:'||p.uid where w.balance>0 order by p.uid loop
   select least(2000,player.balance*saving_bps/10000) into gain from game_v23.global_policy where id=1;
   select balance into source_funds from game_v23.wallets where id='bank'; gain:=least(gain,source_funds);
   insert into game_v23.global_interest values(player.uid,dy,gain);
   if gain>0 then perform game_v23.money('bank','s:'||player.uid,gain,'savings_interest',player.uid); end if;
  end loop;
  -- Rule-based NPC factory: replenish only when stock is low; uses real raw stock and cash.
  for rr in select r.*,s.qty,s.max_qty from game_v23.recipes r join game_v23.global_store s on s.sku=r.output loop
   if rr.qty<rr.max_qty/2 then
    units:=least(5,(rr.max_qty-rr.qty)/rr.out_qty);
    select reference*rr.in_qty*units into gain from game_v23.products where sku=rr.input;
    if units>0 and coalesce((select qty from game_v23.stock where wallet='supplier' and sku=rr.input),0)>=rr.in_qty*units and (select balance from game_v23.wallets where id='npc_factory')>=gain+rr.cost*units then
     perform game_v23.stock_add('supplier',rr.input,-rr.in_qty*units); perform game_v23.money('npc_factory','supplier',gain,'npc_raw_purchase'); perform game_v23.money('npc_factory','utility',rr.cost*units,'npc_production');
     update game_v23.global_store set qty=qty+rr.out_qty*units where sku=rr.output;
    end if;
   end if;
  end loop;
  insert into game_v23.global_ticks values(dy,phase,now());
 end loop;
 return jsonb_build_object('day',d,'last_processed',(select max(day) from game_v23.global_ticks));
end$$;
create function public.ce26_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); c text:=coalesce((select city from game_v23.city_members where uid=u),'hanoi'); d bigint:=game_v23.day_now(); begin
 return jsonb_build_object('version','2.6','policy',(select to_jsonb(p) from game_v23.global_policy p where id=1),
 'assets',(select jsonb_agg(to_jsonb(a)||jsonb_build_object('owned',coalesce(h.qty,0),'cost',coalesce(h.cost,0),'history',coalesce((select jsonb_agg(to_jsonb(x) order by day) from (select day,price from game_v23.global_history where code=a.code order by day desc limit 30)x),'[]'::jsonb)) order by a.code) from game_v23.global_assets a left join game_v23.global_holdings h on h.code=a.code and h.uid=u),
 'market_reserve',(select balance from game_v23.wallets where id='global_market'),
 'trades',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from game_v23.global_trades where uid=u order by id desc limit 30)x),'[]'::jsonb),
 'routes',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from game_v23.global_routes where uid=u order by id desc limit 30)x),'[]'::jsonb),
 'cross_listings',coalesce((select jsonb_agg(to_jsonb(x)) from (select l.id,l.sku,l.remaining,l.price,co.name company_name,coalesce(m.city,'hanoi') origin from game_v23.listings l join game_v23.companies co on co.id=l.company left join game_v23.city_members m on m.uid=co.owner where l.status='open' and co.owner<>u and coalesce(m.city,'hanoi')<>c order by l.price,l.created_at limit 100)x),'[]'::jsonb),
 'store',(select jsonb_agg(jsonb_build_object('sku',s.sku,'name',p.name,'qty',s.qty,'price',ceil(p.reference*1.25)::bigint)) from game_v23.global_store s join game_v23.products p on p.sku=s.sku),
 'news',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,parent_id,reveal_day,title,description,sector,impact_bps from game_v23.global_events where revealed order by reveal_day desc,id desc limit 20)x),'[]'::jsonb),
 'signals',coalesce((select jsonb_agg(jsonb_build_object('signal',signal,'days_until',reveal_day-d)) from game_v23.global_events where not revealed and reveal_day<=d+2),'[]'::jsonb),
 'interest',coalesce((select jsonb_agg(to_jsonb(x)) from (select day,amount from game_v23.global_interest where uid=u order by day desc limit 10)x),'[]'::jsonb));
end$$;
revoke all on all tables in schema game_v23 from public,anon,authenticated;
revoke all on all functions in schema game_v23 from public,anon,authenticated;
revoke all on all sequences in schema game_v23 from public,anon,authenticated;
do $$declare r record; begin for r in select tablename from pg_tables where schemaname='game_v23' and not rowsecurity loop execute format('alter table game_v23.%I enable row level security',r.tablename); end loop; end$$;
revoke all on function public.ce26_state() from public,anon,authenticated;
grant execute on function public.ce26_state() to authenticated;
notify pgrst,'reload schema';
commit;