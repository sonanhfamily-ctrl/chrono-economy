-- Chrono Economy 2.4 Social Life. Requires V2.3a/b/c (01,02,03).
begin;
select game_v23.lock_world();
do $$begin
 if (select stage from game_v23.world where id=1) is distinct from '2.3c' then raise exception 'INSTALL_V23ABC_FIRST'; end if;
end$$;
create table game_v23.sl_home_catalog(code text primary key, name text not null, price bigint not null check(price>=0), slots int not null check(slots between 1 and 4), tier int unique not null);
insert into game_v23.sl_home_catalog values ('studio','Căn phòng khởi đầu',0,1,0),('flat','Căn hộ tiện nghi',25000,3,1),('house','Nhà phố',90000,4,2);
create table game_v23.sl_homes(uid uuid primary key references game_v23.players, code text not null references game_v23.sl_home_catalog, changed timestamptz not null default now());
create table game_v23.sl_items(code text primary key, name text not null, description text not null);
insert into game_v23.sl_items values ('bed','Giường êm','+15 năng lượng khi hoàn thành giấc ngủ'),('desk','Bàn làm việc','+10 giải trí khi sinh hoạt tại nhà'),('plant','Cây xanh','+10 tinh thần/xã hội khi sinh hoạt tại nhà'),('kitchen','Bếp tiện nghi','+10 no bụng khi sinh hoạt tại nhà');
create table game_v23.sl_furniture(uid uuid references game_v23.players, code text references game_v23.sl_items, installed timestamptz not null default now(), primary key(uid,code));
create table game_v23.sl_rel(uid uuid references game_v23.players,npc int references game_v23.npcs, points int not null default 0 check(points between 0 and 100),last_visit bigint not null default -1,primary key(uid,npc));
create table game_v23.sl_household(uid uuid primary key references game_v23.players, partner int references game_v23.npcs, children int not null default 0 check(children between 0 and 2), last_day bigint not null default -1, check(partner is not null or children=0));
create table game_v23.sl_home_activity(uid uuid primary key references game_v23.players,last_at timestamptz not null);
create table game_v23.sl_friends(sender uuid references game_v23.players,recipient uuid references game_v23.players,status text not null check(status in ('pending','accepted')), created timestamptz not null default now(), primary key(sender,recipient),check(sender<>recipient));
create unique index sl_friends_pair on game_v23.sl_friends(least(sender,recipient),greatest(sender,recipient));
create table game_v23.sl_services(id uuid primary key default gen_random_uuid(), provider uuid not null references game_v23.players,track text not null check(track in ('finance','tech','green','leadership','health','policy')),price bigint not null check(price between 500 and 5000),active boolean not null default true, unique(provider,track));
create table game_v23.sl_orders(id uuid primary key default gen_random_uuid(), service uuid not null references game_v23.sl_services, buyer uuid not null references game_v23.players,provider uuid not null references game_v23.players,track text not null,price bigint not null check(price>0), status text not null default 'pending' check(status in ('pending','delivered','paid','refunded')),created timestamptz not null default now(),ready timestamptz not null,deadline timestamptz not null,delivered timestamptz,settled timestamptz,check(buyer<>provider));
create index sl_order_buyer on game_v23.sl_orders(buyer,status);
create index sl_order_provider on game_v23.sl_orders(provider,status);
insert into game_v23.wallets(id) values('social_escrow');
-- Override V2.3 life refresh to apply actual furniture bonus once per completed rest.
create or replace function game_v23.refresh_life(u uuid) returns void language plpgsql set search_path='' as $$
declare h numeric; l game_v23.life%rowtype; bonus int:=0;
begin
 insert into game_v23.life(uid) values(u) on conflict do nothing;
 select * into l from game_v23.life where uid=u;
 h:=least(24,greatest(0,extract(epoch from now()-l.updated)/1200));
 if l.resting_until<=now() and exists(select 1 from game_v23.sl_furniture f where f.uid=u and f.code='bed') then bonus:=15; end if;
 update game_v23.life set hunger=greatest(0,hunger-1.5*h),energy=least(100,greatest(0,energy-1.2*h)+case when resting_until<=now() then 60+bonus else 0 end),fun=greatest(0,fun-.7*h),social=greatest(0,social-.5*h),hygiene=greatest(0,hygiene-.6*h),health=greatest(0,health-case when l.hunger<20 or l.energy<20 then .3*h else 0 end),updated=now(),resting_until=case when resting_until<=now() then null else resting_until end where uid=u;
end$$;
create function game_v23.sl_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare w text:=game_v23.player_wallet(u); k text:=p->>'code'; t text:=p->>'track'; d bigint:=game_v23.day_now(); n int; target uuid; sid uuid; h game_v23.sl_home_catalog%rowtype; oldh game_v23.sl_home_catalog%rowtype; svc game_v23.sl_services%rowtype; o game_v23.sl_orders%rowtype; hh game_v23.sl_household%rowtype; fee bigint; amount bigint;
begin
 if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
 insert into game_v23.sl_homes(uid,code) values(u,'studio') on conflict do nothing;
 insert into game_v23.sl_household(uid) values(u) on conflict do nothing;
 case a
 when 'sl_home_buy' then
  select * into h from game_v23.sl_home_catalog where code=k;
  if not found then raise exception 'UNKNOWN_HOME'; end if;
  select c.* into oldh from game_v23.sl_homes x join game_v23.sl_home_catalog c on c.code=x.code where x.uid=u;
  if h.tier<=oldh.tier then raise exception 'UPGRADE_ONLY'; end if;
  perform game_v23.money(w,'treasury',h.price,'home_purchase',u);
  update game_v23.sl_homes set code=k,changed=now() where uid=u;
 when 'sl_install' then
  if not exists(select 1 from game_v23.sl_items where code=k) then raise exception 'UNKNOWN_ITEM'; end if;
  if exists(select 1 from game_v23.sl_furniture where uid=u and code=k) then raise exception 'ALREADY_INSTALLED'; end if;
  select c.slots into n from game_v23.sl_homes x join game_v23.sl_home_catalog c on c.code=x.code where x.uid=u;
  if (select count(*) from game_v23.sl_furniture where uid=u)>=n then raise exception 'NO_SPACE'; end if;
  perform game_v23.stock_add(w,'furniture',-1);
  insert into game_v23.sl_furniture(uid,code) values(u,k);
 when 'sl_home_activity' then
  insert into game_v23.sl_home_activity values(u,now()) on conflict(uid) do update set last_at=excluded.last_at where game_v23.sl_home_activity.last_at<=now()-interval '20 minutes';
  if not found then raise exception 'HOME_COOLDOWN'; end if;
  perform game_v23.refresh_life(u);
  update game_v23.life set fun=least(100,fun+5+case when exists(select 1 from game_v23.sl_furniture where uid=u and code='desk') then 10 else 0 end),social=least(100,social+case when exists(select 1 from game_v23.sl_furniture where uid=u and code='plant') then 10 else 0 end),hunger=least(100,hunger+case when exists(select 1 from game_v23.sl_furniture where uid=u and code='kitchen') then 10 else 0 end) where uid=u;
 when 'sl_visit' then
  n:=game_v23.num(p,'npc',1,14);
  insert into game_v23.sl_rel(uid,npc,points,last_visit) values(u,n,10,d) on conflict(uid,npc) do update set points=least(100,game_v23.sl_rel.points+10),last_visit=d where game_v23.sl_rel.last_visit<d;
  if not found then raise exception 'VISIT_TOMORROW'; end if;
  perform game_v23.refresh_life(u); update game_v23.life set social=least(100,social+8) where uid=u;
 when 'sl_marry' then
  n:=game_v23.num(p,'npc',1,14);
  if not exists(select 1 from game_v23.sl_rel where uid=u and npc=n and points>=85) then raise exception 'RELATION_REQUIRED'; end if;
  if not exists(select 1 from game_v23.sl_homes where uid=u and code in ('flat','house')) then raise exception 'HOME_REQUIRED'; end if;
  update game_v23.sl_household set partner=n where uid=u and partner is null;
  if not found then raise exception 'ALREADY_PARTNERED'; end if;
  perform game_v23.money(w,'treasury',10000,'family_ceremony',u);
 when 'sl_child' then
  if not exists(select 1 from game_v23.sl_homes where uid=u and code='house') then raise exception 'HOUSE_REQUIRED'; end if;
  update game_v23.sl_household set children=children+1 where uid=u and partner is not null and children<2;
  if not found then raise exception 'FAMILY_LIMIT'; end if;
  perform game_v23.money(w,'treasury',15000,'family_setup',u);
 when 'sl_family_day' then
  select * into hh from game_v23.sl_household where uid=u and partner is not null and last_day<d;
  if not found then raise exception 'FAMILY_DAY_UNAVAILABLE'; end if;
  perform game_v23.money(w,'treasury',600+hh.children*300,'family_activity',u);
  update game_v23.sl_household set last_day=d where uid=u;
  perform game_v23.refresh_life(u);
  update game_v23.life set social=least(100,social+25),fun=least(100,fun+15) where uid=u;
 when 'sl_friend_request' then
  target:=(p->>'target')::uuid;
  if target=u or target is null or not exists(select 1 from game_v23.players where uid=target) then raise exception 'INVALID_TARGET'; end if;
  if (select count(*) from game_v23.sl_friends where sender=u or recipient=u)>=50 then raise exception 'FRIEND_LIMIT'; end if;
  if (select count(*) from game_v23.sl_friends where sender=target or recipient=target)>=50 then raise exception 'FRIEND_LIMIT'; end if;
  insert into game_v23.sl_friends(sender,recipient,status) values(u,target,'pending');
 when 'sl_friend_accept' then
  target:=(p->>'target')::uuid;
  update game_v23.sl_friends set status='accepted' where sender=target and recipient=u and status='pending'; if not found then raise exception 'NO_REQUEST'; end if;
 when 'sl_friend_remove' then
  target:=(p->>'target')::uuid;
  delete from game_v23.sl_friends where (sender=u and recipient=target) or (recipient=u and sender=target); if not found then raise exception 'NO_RELATION'; end if;
 when 'sl_service_list' then
  if not exists(select 1 from game_v23.skills where uid=u and track=t and level>=1) then raise exception 'CERTIFICATE_REQUIRED'; end if;
  amount:=game_v23.num(p,'price',500,5000);
  insert into game_v23.sl_services(provider,track,price) values(u,t,amount) on conflict(provider,track) do update set price=excluded.price,active=true;
 when 'sl_service_pause' then
  sid:=(p->>'service')::uuid; update game_v23.sl_services set active=false where id=sid and provider=u; if not found then raise exception 'NOT_OWNER'; end if;
 when 'sl_order' then
  sid:=(p->>'service')::uuid;
  select * into svc from game_v23.sl_services where id=sid and active and provider<>u;
  if not found then raise exception 'SERVICE_UNAVAILABLE'; end if;
  amount:=game_v23.num(p,'price',500,5000); if amount<>svc.price then raise exception 'PRICE_CHANGED'; end if;
  if not exists(select 1 from game_v23.skills where uid=svc.provider and track=svc.track and level>=1) then raise exception 'CERTIFICATE_REQUIRED'; end if;
  if (select count(*) from game_v23.sl_orders where buyer=u and status in ('pending','delivered'))>=3 or (select count(*) from game_v23.sl_orders where provider=svc.provider and status in ('pending','delivered'))>=5 then raise exception 'ORDER_LIMIT'; end if;
  perform game_v23.money(w,'social_escrow',amount,'service_reserve',u);
  insert into game_v23.sl_orders(service,buyer,provider,track,price,ready,deadline) values(sid,u,svc.provider,svc.track,amount,now()+interval '20 minutes',now()+interval '8 hours');
 when 'sl_deliver' then
  sid:=(p->>'order')::uuid;
  update game_v23.sl_orders set status='delivered',delivered=now() where id=sid and provider=u and status='pending' and ready<=now() and deadline>now(); if not found then raise exception 'DELIVERY_UNAVAILABLE'; end if;
 when 'sl_settle' then
  sid:=(p->>'order')::uuid;
  select * into o from game_v23.sl_orders where id=sid and status='delivered' and (buyer=u or (provider=u and delivered<=now()-interval '20 minutes'));
  if not found then raise exception 'SETTLEMENT_UNAVAILABLE'; end if;
  fee:=o.price/20;
  perform game_v23.money('social_escrow',game_v23.player_wallet(o.provider),o.price-fee,'service_income',u);
  perform game_v23.money('social_escrow','treasury',fee,'service_tax',u);
  update game_v23.sl_orders set status='paid',settled=now() where id=sid;
  perform game_v23.refresh_life(o.buyer);
  update game_v23.life set fun=least(100,fun+10) where uid=o.buyer;
 when 'sl_refund' then
  sid:=(p->>'order')::uuid;
  select * into o from game_v23.sl_orders where id=sid and status='pending' and (provider=u or (buyer=u and deadline<=now()));
  if not found then raise exception 'REFUND_UNAVAILABLE'; end if;
  perform game_v23.money('social_escrow',game_v23.player_wallet(o.buyer),o.price,'service_refund',u);
  update game_v23.sl_orders set status='refunded',settled=now() where id=sid;
 else raise exception 'UNKNOWN_SOCIAL_ACTION';
 end case;
 return jsonb_build_object('ok',true);
end$$;
create or replace function game_v23.extra_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$begin
 if left(a,3)='sl_' then return game_v23.sl_action(u,a,p); end if;
 return game_v23.life_action(u,a,p);
end$$;
create function public.ce24_social_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); base jsonb;
begin
 base:=public.ce23_state();
 return jsonb_build_object('version','2.4','uid',u,'player',base->'player','cash',base->'cash','server_time',now(),'game_day',game_v23.day_now(),'skills',base->'skills',
 'home',coalesce((select code from game_v23.sl_homes where uid=u),'studio'),
 'homes',(select jsonb_agg(to_jsonb(c) order by tier) from game_v23.sl_home_catalog c),
 'items',(select jsonb_agg(to_jsonb(i) order by code) from game_v23.sl_items i),
 'installed',coalesce((select jsonb_agg(code) from game_v23.sl_furniture where uid=u),'[]'::jsonb),
 'npcs',(select jsonb_agg(jsonb_build_object('id',n.id,'name',n.name,'points',coalesce(r.points,0),'visited',coalesce(r.last_visit=game_v23.day_now(),false)) order by n.id) from game_v23.npcs n left join game_v23.sl_rel r on r.npc=n.id and r.uid=u),
 'household',(select to_jsonb(h) from game_v23.sl_household h where uid=u),
 'directory',coalesce((select jsonb_agg(to_jsonb(p)) from (select uid,name from game_v23.players where uid<>u order by name,uid limit 100)p),'[]'::jsonb),
 'friends',coalesce((select jsonb_agg(jsonb_build_object('target',p.uid,'name',p.name,'incoming',f.recipient=u,'status',f.status)) from game_v23.sl_friends f join game_v23.players p on p.uid=case when f.sender=u then f.recipient else f.sender end where f.sender=u or f.recipient=u),'[]'::jsonb),
 'services',coalesce((select jsonb_agg(to_jsonb(s)) from (select v.id,v.provider,v.track,v.price,v.active,p.name from game_v23.sl_services v join game_v23.players p on p.uid=v.provider where v.active or v.provider=u order by (v.provider=u) desc,v.id limit 100)s),'[]'::jsonb),
 'orders',coalesce((select jsonb_agg(to_jsonb(x)) from (select o.*,b.name buyer_name,p.name provider_name from game_v23.sl_orders o join game_v23.players b on b.uid=o.buyer join game_v23.players p on p.uid=o.provider where o.buyer=u or o.provider=u order by (o.status in ('pending','delivered')) desc,o.created desc limit 100)x),'[]'::jsonb));
end$$;
revoke all on all tables in schema game_v23 from public,anon,authenticated;
revoke all on all functions in schema game_v23 from public,anon,authenticated;
do $$declare r record; begin for r in select tablename from pg_tables where schemaname='game_v23' and tablename like 'sl_%' loop execute format('alter table game_v23.%I enable row level security',r.tablename); end loop; end$$;
revoke all on function public.ce24_social_state() from public,anon,authenticated;
grant execute on function public.ce24_social_state() to authenticated;
notify pgrst,'reload schema';
commit;
