begin;
select game_v23.lock_world();

create table game_v23.sl_routines (
 uid uuid not null references game_v23.players,
 game_day bigint not null,
 code text not null check(code in ('tidy','meal','movie')),
 completed_at timestamptz not null default now(),
 primary key(uid,game_day,code)
);
alter table game_v23.sl_routines enable row level security;
revoke all on game_v23.sl_routines from public,anon,authenticated;

create function game_v23.sl_run_routine(u uuid,k text) returns void
language plpgsql set search_path='' as $$
declare d bigint:=game_v23.day_now(); partner_present boolean;
begin
 if k is null or k not in ('tidy','meal','movie') then raise exception 'UNKNOWN_HOME_ROUTINE'; end if;
 select exists(select 1 from game_v23.sl_household where uid=u and partner is not null) into partner_present;
 if k='movie' then
  if not partner_present then raise exception 'FAMILY_REQUIRED'; end if;
  if not exists(select 1 from game_v23.sl_furniture where uid=u and code='tv') then raise exception 'TV_REQUIRED'; end if;
 end if;
 perform game_v23.refresh_life(u);
 if exists(select 1 from game_v23.life where uid=u and resting_until>now()) then raise exception 'ALREADY_RESTING'; end if;
 insert into game_v23.sl_routines(uid,game_day,code) values(u,d,k) on conflict do nothing;
 if not found then raise exception 'ROUTINE_DONE'; end if;
 if k='meal' then perform game_v23.stock_add(game_v23.player_wallet(u),'meal',-1); end if;
 update game_v23.life set
  hygiene=least(100,hygiene+case when k='tidy' then case when exists(
    select 1 from game_v23.sl_furniture where uid=u and code='washer') then 18 else 10 end else 0 end),
  hunger=least(100,hunger+case when k='meal' then 30 else 0 end),
  social=least(100,social+case when k='meal' and partner_present then 12 when k='movie' then 8 else 0 end),
  fun=least(100,fun+case when k='movie' then 16 else 0 end)
 where uid=u;
end$$;
revoke all on function game_v23.sl_run_routine(uuid,text) from public,anon,authenticated;

create or replace function public.ce34_home_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor();
begin
 return jsonb_build_object(
  'routines',coalesce((select jsonb_agg(code order by completed_at,code) from game_v23.sl_routines where uid=u and game_day=game_v23.day_now()),'[]'::jsonb),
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
 when 'sl_home_routine' then
  perform game_v23.sl_run_routine(u,k);
 when 'sl_home_position_reset' then
  delete from game_v23.sl_layout where uid=u and code=k;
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
