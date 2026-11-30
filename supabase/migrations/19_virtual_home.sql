begin;
select game_v23.lock_world();
alter table game_v23.sl_home_catalog drop constraint sl_home_catalog_slots_check;
alter table game_v23.sl_home_catalog add check (slots between 1 and 12);
alter table game_v23.sl_home_catalog add column capacity int not null default 1 check(capacity between 1 and 6);
update game_v23.sl_home_catalog set capacity=2, name='Căn hộ nhỏ', slots=3 where code='flat';
update game_v23.sl_home_catalog set capacity=4, tier=3, slots=8 where code='house';
insert into game_v23.sl_home_catalog(code,name,price,slots,tier,capacity) values
 ('condo','Căn hộ cao cấp',55000,6,2,3),('villa','Biệt thự',180000,10,4,6);
insert into game_v23.sl_items values
 ('fridge','Tủ lạnh','+18 no bụng · dùng 1 nông sản trong kho'),
 ('tv','Tivi','+12 giải trí'),
 ('computer','Máy tính','+8 giải trí · mở Học viện từ phòng'),
 ('dining','Bàn ăn','+10 xã hội khi đã lắp bàn nâng cấp'),
 ('ac','Điều hòa','+5 sức khỏe'),
 ('washer','Máy giặt','+14 vệ sinh'),
 ('shelf','Tủ sách','+6 giải trí · mở Học viện từ phòng');
alter table game_v23.sl_household drop constraint sl_household_children_check;
alter table game_v23.sl_household add check(children between 0 and 4);
create table game_v23.sl_layout(
 uid uuid not null references game_v23.players,
 code text not null references game_v23.sl_items,
 floor smallint not null check(floor between 0 and 1),
 x smallint not null check(x between 0 and 5),
 z smallint not null check(z between 0 and 4),
 turn smallint not null check(turn between 0 and 3),
 primary key(uid,code), unique(uid,floor,x,z)
);
create table game_v23.sl_item_cooldown(
 uid uuid not null references game_v23.players,
 code text not null references game_v23.sl_items,
 used_at timestamptz not null,
 primary key(uid,code)
);
alter table game_v23.sl_layout enable row level security;
alter table game_v23.sl_item_cooldown enable row level security;
revoke all on game_v23.sl_layout,game_v23.sl_item_cooldown from public,anon,authenticated;

create function game_v23.sl_place_item(u uuid,p jsonb) returns void language plpgsql set search_path='' as $$
declare k text:=p->>'code'; f int:=game_v23.num(p,'floor',0,1);
 px int:=game_v23.num(p,'x',0,5); pz int:=game_v23.num(p,'z',0,4);
 r int:=game_v23.num(p,'turn',0,3); h text;
begin
 select code into h from game_v23.sl_homes where uid=u;
 if f=1 and h is distinct from 'house' and h is distinct from 'villa' then raise exception 'FLOOR_UNAVAILABLE'; end if;
 if not exists(select 1 from game_v23.sl_items where code=k)
    or (k not in ('bed','dining') and not exists(select 1 from game_v23.sl_furniture where uid=u and code=k))
 then raise exception 'FURNITURE_NOT_OWNED'; end if;
 if pz=4 and px in (2,3) then raise exception 'ENTRY_BLOCKED'; end if;
 insert into game_v23.sl_layout values(u,k,f,px,pz,r)
 on conflict(uid,code) do update set floor=excluded.floor,x=excluded.x,z=excluded.z,turn=excluded.turn;
end$$;

create function game_v23.sl_use_item(u uuid,k text) returns void language plpgsql set search_path='' as $$
begin
 if not exists(select 1 from game_v23.sl_items where code=k)
    or (k not in ('bed','dining') and not exists(select 1 from game_v23.sl_furniture where uid=u and code=k))
 then raise exception 'FURNITURE_NOT_OWNED'; end if;
 if k='bed' then
   perform game_v23.life_action(u,'rest','{}'::jsonb);
   return;
 end if;
 perform game_v23.refresh_life(u);
 if exists(select 1 from game_v23.life where uid=u and resting_until>now()) then raise exception 'ALREADY_RESTING'; end if;
 insert into game_v23.sl_item_cooldown values(u,k,now())
 on conflict(uid,code) do update set used_at=excluded.used_at
 where sl_item_cooldown.used_at<=now()-interval '20 minutes';
 if not found then raise exception 'HOME_COOLDOWN'; end if;
 if k='fridge' then perform game_v23.stock_add(game_v23.player_wallet(u),'grain',-1); end if;
 update game_v23.life set
   hunger=least(100,hunger+case k when 'fridge' then 18 when 'kitchen' then 10 else 0 end),
   fun=least(100,fun+case k when 'tv' then 12 when 'computer' then 8 when 'shelf' then 6 when 'desk' then 10 else 0 end),
   social=least(100,social+case k when 'plant' then 8 when 'dining' then case when exists(select 1 from game_v23.sl_furniture where uid=u and code='dining') then 10 else 4 end else 0 end),
   health=least(100,health+case k when 'ac' then 5 else 0 end),
   hygiene=least(100,hygiene+case k when 'washer' then 14 else 0 end)
 where uid=u;
end$$;
revoke all on function game_v23.sl_place_item(uuid,jsonb),game_v23.sl_use_item(uuid,text) from public,anon,authenticated;

create function public.ce34_home_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor();
begin
 return jsonb_build_object(
  'layout',coalesce((select jsonb_agg(jsonb_build_object('code',code,'floor',floor,'x',x,'z',z,'turn',turn)) from game_v23.sl_layout where uid=u),'[]'::jsonb),
  'ready',coalesce((select jsonb_object_agg(code,used_at+interval '20 minutes') from game_v23.sl_item_cooldown where uid=u),'{}'::jsonb));
end$$;
revoke all on function public.ce34_home_state() from public,anon,authenticated;
grant execute on function public.ce34_home_state() to authenticated;

create or replace function game_v23.sl_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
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
 when 'sl_home_position' then
  perform game_v23.sl_place_item(u,p);
 when 'sl_home_use' then
  perform game_v23.sl_use_item(u,k);
 when 'sl_home_activity' then
  insert into game_v23.sl_home_activity values(u,now()) on conflict(uid) do update set last_at=excluded.last_at where game_v23.sl_home_activity.last_at<=now()-interval '20 minutes';
  if not found then raise exception 'HOME_COOLDOWN'; end if;
  perform game_v23.refresh_life(u);
  update game_v23.life set fun=least(100,fun+5+case when exists(select 1 from game_v23.sl_furniture where uid=u and code='desk') then 10 else 0 end),social=least(100,social+case when exists(select 1 from game_v23.sl_furniture where uid=u and code='plant') then 10 else 0 end),hunger=least(100,hunger+case when exists(select 1 from game_v23.sl_furniture where uid=u and code='kitchen') then 10 else 0 end) where uid=u;
 when 'sl_visit' then
  n:=game_v23.num(p,'npc',1,(select max(id) from game_v23.npcs));
  insert into game_v23.sl_rel(uid,npc,points,last_visit) values(u,n,least(100,coalesce((select base_rel from game_v23.society_profiles where npc=n),0)+10),d) on conflict(uid,npc) do update set points=least(100,game_v23.sl_rel.points+10),last_visit=d where game_v23.sl_rel.last_visit<d;
  if not found then raise exception 'VISIT_TOMORROW'; end if;
  perform game_v23.refresh_life(u); update game_v23.life set social=least(100,social+8) where uid=u;
 when 'sl_marry' then
  n:=game_v23.num(p,'npc',1,(select max(id) from game_v23.npcs));
  if not exists(select 1 from game_v23.sl_rel where uid=u and npc=n and points>=85) then raise exception 'RELATION_REQUIRED'; end if;
  if not exists(select 1 from game_v23.sl_homes where uid=u and code in ('flat','condo','house','villa')) then raise exception 'HOME_REQUIRED'; end if;
  update game_v23.sl_household set partner=n where uid=u and partner is null;
  if not found then raise exception 'ALREADY_PARTNERED'; end if;
  perform game_v23.money(w,'treasury',10000,'family_ceremony',u);
 when 'sl_child' then
  if not exists(select 1 from game_v23.sl_homes where uid=u and code in ('condo','house','villa')) then raise exception 'HOUSE_REQUIRED'; end if;
  select c.capacity-2 into n from game_v23.sl_homes x join game_v23.sl_home_catalog c on c.code=x.code where x.uid=u;
  update game_v23.sl_household set children=children+1 where uid=u and partner is not null and children<n;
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
notify pgrst,'reload schema';
commit;
