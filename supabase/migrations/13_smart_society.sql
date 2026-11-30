begin;
select game_v23.lock_world();
create table game_v23.master_pack(id text primary key, payload jsonb not null, imported_at timestamptz not null default now());
create table game_v23.master_tracks(code text primary key,name text not null);
insert into game_v23.master_tracks values ('finance','Tài chính'),('tech','Công nghệ'),('green','Kinh tế xanh'),('leadership','Lãnh đạo'),('health','Sức khỏe'),('policy','Chính sách'),('marketing','Marketing'),('law','Pháp chế'),('manufacturing','Sản xuất'),('hospitality','Du lịch & khách sạn');
create table game_v23.master_lessons(id bigint generated always as identity primary key,track text references game_v23.master_tracks,tier text not null,title text not null,body text not null,unique(track,title));
create table game_v23.master_questions(id bigint generated always as identity primary key,track text references game_v23.master_tracks,q text not null,opts jsonb not null check(jsonb_typeof(opts)='array' and jsonb_array_length(opts)=3),ans int not null check(ans between 0 and 2),exp text not null,unique(track,q));
create table game_v23.master_quizzes(id uuid primary key default gen_random_uuid(),uid uuid not null references game_v23.players,track text not null references game_v23.master_tracks,ids bigint[] not null,perms jsonb not null,ends timestamptz not null,created timestamptz not null default now(),score int,feedback jsonb,check(score between 0 and 5));
create unique index master_quiz_one on game_v23.master_quizzes(uid) where score is null;
create table game_v23.master_progress(uid uuid references game_v23.players,track text references game_v23.master_tracks,best int not null check(best between 0 and 5),attempts int not null default 1,primary key(uid,track));
create table game_v23.society_profiles(npc int primary key references game_v23.npcs,source_id text unique,role text not null,avatar text not null,district text not null,city text not null references game_v23.city_catalog,story text not null,personality text not null,household text not null,base_rel int not null default 0,perk_rel int not null default 50,perk_text text not null default '',source_status text not null default '');
create table game_v23.society_daily(npc int references game_v23.npcs,day bigint,hunger int not null,energy int not null,mood int not null,activity text not null,purchases int not null,primary key(npc,day));
create table game_v23.society_mentors(uid uuid references game_v23.players,npc int references game_v23.npcs,day bigint,primary key(uid,npc,day));
create table game_v23.scenario_templates(id text primary key,title text not null,region text not null,description text not null,choices jsonb not null);
create table game_v23.scenario_runs(id uuid primary key default gen_random_uuid(),uid uuid not null references game_v23.players,scenario text not null references game_v23.scenario_templates,choice int not null,started timestamptz not null default now(),unique(uid,scenario));
create table game_v23.scenario_steps(run uuid references game_v23.scenario_runs,seq int,due timestamptz not null,stage int not null,signal text not null,title text not null,description text not null,effects jsonb not null,reward bigint not null check(reward>=0),applied boolean not null default false,primary key(run,seq));
create table game_v23.society_reputation(uid uuid primary key references game_v23.players,points int not null default 0 check(points between 0 and 100));
insert into game_v23.wallets(id) values('scenario_pool'),('scenario_escrow');
select game_v23.money('treasury','scenario_pool',1000000,'scenario_fund_seed');
insert into game_v23.society_profiles(npc,role,avatar,district,city,story,personality,household)
select id,case sector when 'food' then 'Nhân viên thực phẩm' when 'wood' then 'Thợ nội thất' when 'tech' then 'Nhân viên công nghệ' else 'Cư dân ngành '||sector end,'👤',case sector when 'tech' then 'tech' when 'wood' then 'industry' else 'residential' end,(array['hanoi','saigon','danang'])[(id-1)%3+1],'Cư dân của Chrono Economy.',(array['Tiết kiệm','Cởi mở','Thực tế'])[(id-1)%3+1],case when id%3=0 then 'Gia đình' else 'Độc thân' end from game_v23.npcs;
-- Extend supported professional service tracks; existing records unchanged.
alter table game_v23.sl_services drop constraint sl_services_track_check;
alter table game_v23.sl_services add constraint sl_services_track_check check(track in ('finance','tech','green','leadership','health','policy','marketing','law','manufacturing','hospitality'));
create function game_v23.master_apply_effect(u uuid,e jsonb) returns void language plpgsql set search_path='' as $$
begin
 perform game_v23.refresh_life(u);
 update game_v23.life set hunger=least(100,greatest(0,hunger+coalesce((e->>'hunger')::int,0))),energy=least(100,greatest(0,energy+coalesce((e->>'energy')::int,0))),fun=least(100,greatest(0,fun+coalesce((e->>'fun')::int,0))),social=least(100,greatest(0,social+coalesce((e->>'social')::int,0))),health=least(100,greatest(0,health+coalesce((e->>'health')::int,0))) where uid=u;
 insert into game_v23.society_reputation(uid,points) values(u,least(100,greatest(0,coalesce((e->>'reputation')::int,0)))) on conflict(uid) do update set points=least(100,greatest(0,game_v23.society_reputation.points+coalesce((e->>'reputation')::int,0)));
end$$;
create function game_v23.society_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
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
  npc_id:=game_v23.num(p,'npc',1,18);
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
create function game_v23.society_tick() returns void language plpgsql set search_path='' as $$
declare st record; dy bigint:=game_v23.day_now(); n record; cnt int; b bigint;
begin
 perform game_v23.lock_world(); if (select paused from game_v23.world where id=1) then return; end if;
 for st in select s.*,r.uid from game_v23.scenario_steps s join game_v23.scenario_runs r on r.id=s.run where not s.applied and s.due<=now() order by s.due,s.seq limit 100 loop
  if st.reward>0 then perform game_v23.money('scenario_escrow',game_v23.player_wallet(st.uid),st.reward,'scenario_reward',st.uid); end if;
  perform game_v23.master_apply_effect(st.uid,st.effects);
  update game_v23.scenario_steps set applied=true where run=st.run and seq=st.seq;
 end loop;
 for n in select p.npc,p.personality from game_v23.society_profiles p where not exists(select 1 from game_v23.society_daily d where d.npc=p.npc and d.day=dy) loop
  select coalesce(sum(qty),0)::int into cnt from game_v23.sales where buyer='n:'||n.npc and created_at>=now()-interval '8 hours';
  select balance into b from game_v23.wallets where id='n:'||n.npc;
  insert into game_v23.society_daily values(n.npc,dy,least(100,55+cnt*15),65+(n.npc+dy)%25,least(100,45+cnt*10+case when b>=5000 then 15 else 0 end),case when cnt>0 then 'Mua sắm & làm việc' when b<1000 then 'Tiết kiệm' else 'Làm việc & giao lưu' end,cnt);
 end loop;
end$$;
create or replace function game_v23.extra_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$begin
 if left(a,4)='soc_' then return game_v23.society_action(u,a,p); end if;
 if left(a,7)='global_' then return game_v23.global_action(u,a,p); end if;
 if a in ('city_move','city_vote','city_donate','city_visit','city_work_start','city_work_claim','city_import_legacy') then return game_v23.city_action(u,a,p); end if;
 if left(a,3)='sl_' then return game_v23.sl_action(u,a,p); end if;
 if a='rest' and exists(select 1 from game_v23.city_work where uid=u and not paid) then raise exception 'CITY_WORK_ACTIVE'; end if;
 return game_v23.life_action(u,a,p);
end$$;
create function public.ce27_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); qz game_v23.master_quizzes%rowtype; q game_v23.master_questions%rowtype; i int; j int; opts jsonb; qs jsonb:='[]'; quiz jsonb; dy bigint:=game_v23.day_now();
begin
 select * into qz from game_v23.master_quizzes where uid=u and score is null and ends>=now();
 if found then
  for i in 0..4 loop select * into q from game_v23.master_questions where id=qz.ids[i+1]; opts:='[]'; for j in 0..2 loop opts:=opts||jsonb_build_array(q.opts->((qz.perms->i->>j)::int)); end loop; qs:=qs||jsonb_build_array(jsonb_build_object('question',q.q,'options',opts)); end loop;
  quiz:=jsonb_build_object('id',qz.id,'track',qz.track,'ends',qz.ends,'questions',qs);
 end if;
 return jsonb_build_object('version','2.7','tracks',(select jsonb_agg(to_jsonb(t) order by code) from game_v23.master_tracks t),'lessons',coalesce((select jsonb_agg(to_jsonb(l) order by id) from game_v23.master_lessons l),'[]'::jsonb),'quiz',quiz,
 'progress',coalesce((select jsonb_agg(to_jsonb(p)) from game_v23.master_progress p where uid=u),'[]'::jsonb),'last_quiz',(select jsonb_build_object('track',track,'score',score,'feedback',feedback) from game_v23.master_quizzes where uid=u and score is not null order by created desc limit 1),
 'citizens',(select jsonb_agg(to_jsonb(p)||jsonb_build_object('name',n.name,'points',coalesce(r.points,p.base_rel),'wealth',w.balance,'daily',(select to_jsonb(d) from game_v23.society_daily d where npc=p.npc order by day desc limit 1),'mentored',exists(select 1 from game_v23.society_mentors m where m.uid=u and m.npc=p.npc and m.day=dy)) order by p.npc) from game_v23.society_profiles p join game_v23.npcs n on n.id=p.npc join game_v23.wallets w on w.id='n:'||p.npc left join game_v23.sl_rel r on r.uid=u and r.npc=p.npc),
 'reputation',coalesce((select points from game_v23.society_reputation where uid=u),0),
 'scenarios',(select jsonb_agg(jsonb_build_object('id',t.id,'title',t.title,'region',t.region,'description',t.description,'choices',(select jsonb_agg(jsonb_build_object('label',x->>'label','cost',x->'cost') order by ord) from jsonb_array_elements(t.choices) with ordinality a(x,ord)),'choice',r.choice,'steps',coalesce((select jsonb_agg(jsonb_build_object('seq',s.seq,'stage',s.stage,'due',s.due,'signal',s.signal,'applied',s.applied,'title',case when s.applied then s.title end,'description',case when s.applied then s.description end,'effects',case when s.applied then s.effects end) order by s.seq) from game_v23.scenario_steps s where s.run=r.id),'[]'::jsonb)) order by t.id) from game_v23.scenario_templates t left join game_v23.scenario_runs r on r.scenario=t.id and r.uid=u));
end$$;
revoke all on all tables in schema game_v23 from public,anon,authenticated;
revoke all on all functions in schema game_v23 from public,anon,authenticated;
revoke all on all sequences in schema game_v23 from public,anon,authenticated;
do $$declare r record; begin for r in select tablename from pg_tables where schemaname='game_v23' and not rowsecurity loop execute format('alter table game_v23.%I enable row level security',r.tablename); end loop; end$$;
revoke all on function public.ce27_state() from public,anon,authenticated;
grant execute on function public.ce27_state() to authenticated;
notify pgrst,'reload schema';
commit;