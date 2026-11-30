begin;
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
create or replace function game_v23.society_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare t text:=p->>'track'; qz game_v23.master_quizzes%rowtype; ids bigint[]; perms jsonb:='[]'; pm int[]; i int; j int; n int; sc int:=0; q game_v23.master_questions%rowtype; fb jsonb:='[]'; sid text:=p->>'scenario'; ch int; c jsonb; step jsonb; runid uuid; reward bigint; total_reward bigint; costn bigint; npc_id int; rel int; prof game_v23.society_profiles%rowtype;
begin
 if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
 case a
 when 'soc_quiz_start' then
  if not exists(select 1 from game_v23.master_tracks where code=t) then raise exception 'INVALID_TRACK'; end if;
  update game_v23.master_quizzes set score=0,feedback='[]' where uid=u and score is null and ends<now();
  if exists(select 1 from game_v23.master_quizzes where uid=u and score is null) then raise exception 'QUIZ_ACTIVE'; end if;
  if exists(select 1 from game_v23.master_quizzes where uid=u and created>now()-interval '2 minutes') then raise exception 'QUIZ_COOLDOWN'; end if;
  select array_agg(id) into ids from (select id from game_v23.master_questions where track=t order by random() limit 5)x;
  if coalesce(cardinality(ids),0)<>5 then raise exception 'PACK_NOT_READY'; end if;
  for i in 1..5 loop select array_agg(k order by random()) into pm from generate_series(0,2) k; perms:=perms||jsonb_build_array(to_jsonb(pm)); end loop;
  insert into game_v23.master_quizzes(uid,track,ids,perms,ends) values(u,t,ids,perms,now()+interval '5 minutes') returning id into runid;
 when 'soc_quiz_submit' then
  select * into qz from game_v23.master_quizzes where id=(p->>'quiz')::uuid and uid=u and score is null and ends>=now();
  if not found then raise exception 'QUIZ_UNAVAILABLE'; end if;
  if jsonb_typeof(p->'answers') is distinct from 'array' or jsonb_array_length(p->'answers')<>5 then raise exception 'INVALID_ANSWERS'; end if;
  for i in 0..4 loop
   if jsonb_typeof(p->'answers'->i) is distinct from 'number' or (p->'answers'->>i)!~'^[0-2]$' then raise exception 'INVALID_ANSWERS'; end if;
   n:=(p->'answers'->>i)::int; j:=(qz.perms->i->>n)::int; select * into q from game_v23.master_questions where id=qz.ids[i+1];
   if j=q.ans then sc:=sc+1; end if;
   fb:=fb||jsonb_build_array(jsonb_build_object('question',q.q,'selected',q.opts->>j,'correct',q.opts->>q.ans,'ok',j=q.ans,'explanation',q.exp));
  end loop;
  update game_v23.master_quizzes set score=sc,feedback=fb where id=qz.id;
  insert into game_v23.master_progress(uid,track,best) values(u,qz.track,sc) on conflict(uid,track) do update set best=greatest(game_v23.master_progress.best,excluded.best),attempts=game_v23.master_progress.attempts+1;
  if sc>=4 and qz.track in ('marketing','law','manufacturing','hospitality') then insert into game_v23.skills(uid,track,level) values(u,qz.track,1) on conflict(uid,track) do nothing; end if;
  return jsonb_build_object('score',sc,'passed',sc>=4);
 when 'soc_scenario' then
  ch:=game_v23.num(p,'choice',0,2);
  select choices->ch into c from game_v23.scenario_templates where id=sid;
  if c is null then raise exception 'INVALID_SCENARIO'; end if;
  if exists(select 1 from game_v23.scenario_runs where uid=u and scenario=sid) then raise exception 'SCENARIO_ALREADY_PLAYED'; end if;
  costn:=(c->>'cost')::bigint*100;
  select coalesce(sum(coalesce((x->'effects'->>'cash')::bigint,0)*100),0) into total_reward from jsonb_array_elements(c->'ripples')x;
  if total_reward<0 then raise exception 'INVALID_REWARD'; end if;
  if costn>0 then perform game_v23.money(game_v23.player_wallet(u),'scenario_pool',costn,'scenario_cost',u); end if;
  if total_reward>0 then perform game_v23.money('scenario_pool','scenario_escrow',total_reward,'scenario_reserve',u); end if;
  insert into game_v23.scenario_runs(uid,scenario,choice) values(u,sid,ch) returning id into runid;
  perform game_v23.master_apply_effect(u,c->'immediate');
  i:=0;
  for step in select value from jsonb_array_elements(c->'ripples') loop
   i:=i+1; reward:=coalesce((step->'effects'->>'cash')::bigint,0)*100;
   insert into game_v23.scenario_steps values(runid,i,now()+((step->>'delaySec')::int)*interval '1 second',(step->>'stage')::int,step->>'weakSignal',step->>'title',step->>'desc',step->'effects',reward,false);
  end loop;
 when 'soc_mentor' then
  npc_id:=game_v23.num(p,'npc',1,(select max(id) from game_v23.npcs));
  select * into prof from game_v23.society_profiles where npc=npc_id; if not found then raise exception 'NPC_UNAVAILABLE'; end if;
  select coalesce((select points from game_v23.sl_rel where uid=u and npc=npc_id),prof.base_rel) into rel;
  if rel<prof.perk_rel then raise exception 'RELATION_REQUIRED'; end if;
  if prof.city<>coalesce((select city from game_v23.city_members where uid=u),'hanoi') then raise exception 'NPC_OTHER_CITY'; end if;
  insert into game_v23.society_mentors values(u,npc_id,game_v23.day_now());
  perform game_v23.master_apply_effect(u,'{"fun":10,"social":10}');
 else raise exception 'UNKNOWN_SOCIETY_ACTION';
 end case;
 return jsonb_build_object('ok',true);
end$$;
create function public.ce281_academic_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); p jsonb; begin
select payload into p from game_v23.master_pack where id='vn-academic-v1-1.0.0';
return jsonb_build_object('version','2.8.1','pack',p->>'pack_name','date',p->>'created_date','sources',coalesce(p->'sources','[]'::jsonb),'lesson_titles',coalesce((select jsonb_agg(jsonb_build_object('track',t.key,'title',l->>'title')) from jsonb_each(p->'academy_tracks')t cross join lateral jsonb_array_elements(t.value->'lessons')l),'[]'::jsonb),'scenarios',coalesce((select jsonb_agg(jsonb_build_object('id',e->>'id','url',e->>'source_url')) from jsonb_array_elements(p->'butterfly_events')e),'[]'::jsonb'));
end$$;
revoke all on function public.ce281_academic_state() from public,anon,authenticated;
grant execute on function public.ce281_academic_state() to authenticated;
notify pgrst,'reload schema';
commit;