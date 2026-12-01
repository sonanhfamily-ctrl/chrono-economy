begin;
select game_v23.lock_world();

create table game_v23.city_life_quest(
 uid uuid primary key references game_v23.players,
 step smallint not null check(step between 1 and 3),
 route text check(route in ('quiet','fair')),
 completed_at timestamptz,
 check((step=1 and route is null and completed_at is null)
 or (step=2 and route is not null and completed_at is null)
 or (step=3 and route is not null and completed_at is not null))
);
alter table game_v23.city_life_quest enable row level security;
revoke all on game_v23.city_life_quest from public,anon,authenticated;

create function game_v23.city_life_action(u uuid,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare q game_v23.city_life_quest%rowtype; location text:=p->>'location'; choice text:=p->>'route';
begin
 if not exists(select 1 from game_v23.players where uid=u) then raise exception 'Hãy tạo nhân vật trước.'; end if;
 if coalesce((select city from game_v23.city_members where uid=u),'hanoi')<>'hanoi'
 then raise exception 'Chuỗi nhiệm vụ hiện dành cho cư dân Hà Nội.'; end if;
 select * into q from game_v23.city_life_quest where uid=u for update;
 if not found then
  if location is distinct from 'square' then raise exception 'Hãy bắt đầu ở Quảng trường.'; end if;
  insert into game_v23.city_life_quest(uid,step) values(u,1);
  return jsonb_build_object('step',1);
 end if;
 if q.step=1 then
  if location is distinct from 'market' or choice is null or choice not in ('quiet','fair')
  then raise exception 'Đến Chợ và chọn phương án.'; end if;
  update game_v23.city_life_quest set step=2,route=choice where uid=u;
  return jsonb_build_object('step',2);
 end if;
 if q.step=3 then raise exception 'Bạn đã hoàn thành chuỗi nhiệm vụ này.'; end if;
 if location is distinct from 'park' then raise exception 'Đến Công viên để hoàn tất.'; end if;
 perform game_v23.master_apply_effect(u,case when q.route='quiet'
  then '{"fun":12,"reputation":3}'::jsonb else '{"social":12,"reputation":3}'::jsonb end);
 update game_v23.city_life_quest set step=3,completed_at=now() where uid=u;
 return jsonb_build_object('step',3);
end$$;
revoke all on function game_v23.city_life_action(uuid,jsonb) from public,anon,authenticated;

create function public.ce39_city_life_state() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); q game_v23.city_life_quest%rowtype; hours int;
begin
 select * into q from game_v23.city_life_quest where uid=u;
 select (floor(greatest(0,extract(epoch from now()-epoch))/1200)::bigint%24)::int into hours from game_v23.world where id=1;
 return jsonb_build_object('city',coalesce((select city from game_v23.city_members where uid=u),'hanoi'),
  'step',coalesce(q.step,0),'route',q.route,'hour',hours);
end$$;
revoke all on function public.ce39_city_life_state() from public,anon,authenticated;
grant execute on function public.ce39_city_life_state() to authenticated;

create or replace function game_v23.extra_action(u uuid,a text,p jsonb) returns jsonb
language plpgsql set search_path='' as $$begin
 if a='city_life_quest' then return game_v23.city_life_action(u,p); end if;
 if a in ('caro_create','caro_join','caro_move','caro_leave') then return game_v23.caro_action(u,a,p); end if;
 if a='career_task' then return game_v23.finish_career_task(u,p); end if;
 if a='vn_buy' then return game_v23.vn_buy(u,p); end if;
 return game_v23.extra_action_v27(u,a,p);
end$$;
notify pgrst,'reload schema';
commit;
