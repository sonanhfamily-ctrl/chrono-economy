begin;
select game_v23.lock_world();
create schema game_legacy_archive;
revoke all on schema game_legacy_archive from public,anon,authenticated;
-- Preserve exact rows before retiring legacy writes. No table is dropped.
do $$declare t record; begin for t in select tablename from pg_tables where schemaname='public' and tablename in ('players','bank_accounts','causal_events','employment_contracts','exam_attempts','ledger_transactions','macro_world_state','market_assets','market_prices','player_portfolios','player_skills','players_leaderboard','work_shifts','workplaces') loop
 execute format('create table game_legacy_archive.%I as table public.%I',t.tablename,t.tablename);
 execute format('alter table game_legacy_archive.%I enable row level security',t.tablename);
 execute format('revoke insert,update,delete,truncate on public.%I from public,anon,authenticated',t.tablename);
 end loop; end$$;
revoke all on all tables in schema game_legacy_archive from public,anon,authenticated;
create table game_v23.city_catalog(code text primary key,name text not null,description text not null);
insert into game_v23.city_catalog values ('hanoi','Hà Nội','Trung tâm giáo dục và dịch vụ'),('saigon','Sài Gòn','Thương mại và sản xuất'),('danang','Đà Nẵng','Du lịch và kinh tế xanh');
insert into game_v23.wallets(id) select 'city:'||code from game_v23.city_catalog;
select game_v23.money('treasury','city:'||code,1000000,'city_initial_budget') from game_v23.city_catalog;
create table game_v23.city_members(uid uuid primary key references game_v23.players,city text not null references game_v23.city_catalog,joined timestamptz not null default now());
insert into game_v23.city_members(uid,city) select uid,'hanoi' from game_v23.players;
create table game_v23.city_projects(code text primary key,name text not null,description text not null,cost bigint not null check(cost>0),benefit text not null check(benefit in ('fun','social','health')));
insert into game_v23.city_projects values ('park','Công viên xanh','Tăng giải trí +15 mỗi ngày game',20000,'fun'),('library','Thư viện đô thị','Tăng xã hội +15 mỗi ngày game',25000,'social'),('clinic','Trạm y tế mô phỏng','Tăng sức khỏe nhân vật +10 mỗi ngày game',30000,'health');
create table game_v23.city_ballots(city text references game_v23.city_catalog,cycle bigint,uid uuid references game_v23.players,project text references game_v23.city_projects,cast_at timestamptz not null default now(),primary key(city,cycle,uid),unique(cycle,uid));
create table game_v23.city_results(city text references game_v23.city_catalog,cycle bigint,project text references game_v23.city_projects,votes int not null default 0,status text not null check(status in ('built','no_vote','no_budget','tie')),created timestamptz not null default now(),primary key(city,cycle));
create table game_v23.city_buildings(city text references game_v23.city_catalog,project text references game_v23.city_projects,level int not null default 1 check(level between 1 and 5),primary key(city,project));
create table game_v23.city_visits(uid uuid references game_v23.players,day bigint,project text references game_v23.city_projects,primary key(uid,day,project));
create table game_v23.city_work(uid uuid references game_v23.players,day bigint,city text references game_v23.city_catalog,ready timestamptz not null,paid boolean not null default false,primary key(uid,day));
insert into game_v23.wallets(id) values('city_work_escrow');
create table game_v23.legacy_profiles(uid uuid primary key references game_v23.players,profile jsonb not null,source text not null check(source in ('browser','cloud_archive')),saved_at timestamptz not null default now());
create function game_v23.city_cycle() returns bigint language sql set search_path='' as $$select game_v23.day_now()/3$$;
create function game_v23.city_tick() returns void language plpgsql set search_path='' as $$
declare c record; cycle_now bigint:=game_v23.city_cycle(); cy bigint; winner text; v int; tied int; costn bigint; lev int;
begin
 perform game_v23.lock_world(); if (select paused from game_v23.world where id=1) then return; end if;
 for c in select code from game_v23.city_catalog loop
  for cy in select distinct cycle from game_v23.city_ballots b where b.city=c.code and cycle<cycle_now and not exists(select 1 from game_v23.city_results r where r.city=b.city and r.cycle=b.cycle) order by cycle limit 20 loop
   select project,count(*)::int into winner,v from game_v23.city_ballots where city=c.code and cycle=cy group by project order by count(*) desc,project limit 1;
   select count(*) into tied from (select project from game_v23.city_ballots where city=c.code and cycle=cy group by project having count(*)=v)x;
   if tied>1 then insert into game_v23.city_results(city,cycle,project,votes,status) values(c.code,cy,null,v,'tie'); continue; end if;
   select coalesce((select level from game_v23.city_buildings where city=c.code and project=winner),0) into lev;
   select cost*(lev+1) into costn from game_v23.city_projects where code=winner;
   if lev>=5 or (select balance from game_v23.wallets where id='city:'||c.code)<costn then insert into game_v23.city_results(city,cycle,project,votes,status) values(c.code,cy,winner,v,'no_budget'); continue; end if;
   perform game_v23.money('city:'||c.code,'utility',costn,'city_infrastructure');
   insert into game_v23.city_buildings(city,project) values(c.code,winner) on conflict(city,project) do update set level=game_v23.city_buildings.level+1;
   insert into game_v23.city_results(city,cycle,project,votes,status) values(c.code,cy,winner,v,'built');
  end loop;
 end loop;
end$$;
create function game_v23.city_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare citycode text; target text:=p->>'city'; proj text:=p->>'project'; d bigint:=game_v23.day_now(); cy bigint:=game_v23.city_cycle(); n bigint; w text:=game_v23.player_wallet(u); cw game_v23.city_work%rowtype; b text; snap jsonb:=p->'profile';
begin
 if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
 insert into game_v23.city_members(uid,city) values(u,'hanoi') on conflict do nothing;
 select city into citycode from game_v23.city_members where uid=u;
 case a
 when 'city_move' then
  if target is null or not exists(select 1 from game_v23.city_catalog where code=target) or target=citycode then raise exception 'INVALID_CITY'; end if;
  if exists(select 1 from game_v23.city_ballots where uid=u and cycle=cy) then raise exception 'VOTED_THIS_CYCLE'; end if;
  if exists(select 1 from game_v23.city_work where uid=u and not paid) then raise exception 'CITY_WORK_ACTIVE'; end if;
  if exists(select 1 from game_v23.city_members where uid=u and joined>now()-interval '8 hours') then raise exception 'MOVE_COOLDOWN'; end if;
  perform game_v23.money(w,'city:'||target,1000,'city_move_fee',u); update game_v23.city_members set city=target,joined=now() where uid=u;
 when 'city_vote' then
  if not exists(select 1 from game_v23.city_projects where code=proj) then raise exception 'INVALID_PROJECT'; end if;
  if exists(select 1 from game_v23.city_buildings where city=citycode and project=proj and level>=5) then raise exception 'PROJECT_MAX_LEVEL'; end if;
  insert into game_v23.city_ballots(city,cycle,uid,project) values(citycode,cy,u,proj);
 when 'city_donate' then n:=game_v23.num(p,'amount',100,100000); perform game_v23.money(w,'city:'||citycode,n,'city_donation',u);
 when 'city_visit' then
  select pr.benefit into b from game_v23.city_buildings bl join game_v23.city_projects pr on pr.code=bl.project where bl.city=citycode and bl.project=proj;
  if not found then raise exception 'BUILDING_UNAVAILABLE'; end if;
  insert into game_v23.city_visits values(u,d,proj); perform game_v23.refresh_life(u);
  update game_v23.life set fun=least(100,fun+case when b='fun' then 15 else 0 end),social=least(100,social+case when b='social' then 15 else 0 end),health=least(100,health+case when b='health' then 10 else 0 end) where uid=u;
 when 'city_work_start' then
  if exists(select 1 from game_v23.city_work where uid=u and not paid) or exists(select 1 from game_v23.shifts where worker=u and not done) or exists(select 1 from game_v23.life where uid=u and resting_until>now()) then raise exception 'ACTIVITY_ACTIVE'; end if;
  insert into game_v23.city_work(uid,day,city,ready) values(u,d,citycode,now()+interval '20 minutes');
  perform game_v23.money('city:'||citycode,'city_work_escrow',1000,'city_work_reserve',u);
 when 'city_work_claim' then
  select * into cw from game_v23.city_work where uid=u and not paid; if not found or cw.ready>now() then raise exception 'WORK_NOT_READY'; end if;
  perform game_v23.money('city_work_escrow',w,900,'city_work_wage',u);
  perform game_v23.money('city_work_escrow','city:'||cw.city,100,'city_work_tax',u);
  update game_v23.city_work set paid=true where uid=u and day=cw.day;
 when 'city_import_legacy' then
  if jsonb_typeof(snap) is distinct from 'object' or octet_length(snap::text)>8000 or jsonb_typeof(snap->'character') is distinct from 'object' then raise exception 'INVALID_LEGACY_PROFILE'; end if;
  insert into game_v23.legacy_profiles(uid,profile,source) values(u,snap,'browser') on conflict(uid) do nothing;
  if not found then raise exception 'LEGACY_ALREADY_ARCHIVED'; end if;
 else raise exception 'UNKNOWN_CITY_ACTION';
 end case;
 return jsonb_build_object('ok',true);
end$$;
create or replace function game_v23.extra_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$begin
 if a in ('city_move','city_vote','city_donate','city_visit','city_work_start','city_work_claim','city_import_legacy') then return game_v23.city_action(u,a,p); end if;
 if left(a,3)='sl_' then return game_v23.sl_action(u,a,p); end if;
 if a='rest' and exists(select 1 from game_v23.city_work where uid=u and not paid) then raise exception 'CITY_WORK_ACTIVE'; end if;
 return game_v23.life_action(u,a,p);
end$$;
create function game_v23.prevent_city_overlap() returns trigger language plpgsql set search_path='' as $$begin if exists(select 1 from game_v23.city_work where uid=new.worker and not paid) then raise exception 'CITY_WORK_ACTIVE'; end if; return new; end$$;
create trigger no_shift_during_city_work before insert on game_v23.shifts for each row execute function game_v23.prevent_city_overlap();
create function public.ce25_city_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); c text; cy bigint:=game_v23.city_cycle();
begin
 select city into c from game_v23.city_members where uid=u; c:=coalesce(c,'hanoi');
 return jsonb_build_object('version','2.5','city',c,'cycle',cy,'cycle_ends',(select epoch+(cy+1)*interval '24 hours' from game_v23.world where id=1),
 'cities',(select jsonb_agg(jsonb_build_object('code',ct.code,'name',ct.name,'description',ct.description,'budget',w.balance,'residents',(select count(*) from game_v23.city_members m where m.city=ct.code)) order by ct.code) from game_v23.city_catalog ct join game_v23.wallets w on w.id='city:'||ct.code),
 'projects',(select jsonb_agg(to_jsonb(p)||jsonb_build_object('level',coalesce(b.level,0),'votes',(select count(*) from game_v23.city_ballots v where v.city=c and v.cycle=cy and v.project=p.code),'visited',exists(select 1 from game_v23.city_visits v where v.uid=u and v.day=game_v23.day_now() and v.project=p.code))) from game_v23.city_projects p left join game_v23.city_buildings b on b.city=c and b.project=p.code),
 'voted',(select project from game_v23.city_ballots where uid=u and cycle=cy),
 'results',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from game_v23.city_results where city=c order by cycle desc limit 10)x),'[]'::jsonb),
 'work',(select to_jsonb(w) from game_v23.city_work w where uid=u and not paid),
 'worked_today',exists(select 1 from game_v23.city_work where uid=u and day=game_v23.day_now()),
 'legacy',(select jsonb_build_object('source',source,'saved_at',saved_at,'profile',profile) from game_v23.legacy_profiles where uid=u));
end$$;
revoke all on all tables in schema game_v23 from public,anon,authenticated;
revoke all on all functions in schema game_v23 from public,anon,authenticated;
do $$declare r record; begin for r in select tablename from pg_tables where schemaname='game_v23' loop execute format('alter table game_v23.%I enable row level security',r.tablename); end loop; end$$;
revoke all on function public.ce25_city_state() from public,anon,authenticated;
grant execute on function public.ce25_city_state() to authenticated;
notify pgrst,'reload schema';
commit;