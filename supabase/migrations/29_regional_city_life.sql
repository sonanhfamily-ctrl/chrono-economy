begin;
select game_v23.lock_world();

-- Before this release every quest belonged to Hanoi, including saved partial runs.
alter table game_v23.city_life_quest
  add column city text not null default 'hanoi' references game_v23.vn_regions(code);
alter table game_v23.city_life_quest
  drop constraint city_life_quest_pkey,
  add primary key (uid,city),
  alter column city drop default;

create or replace function game_v23.city_life_action(u uuid,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare
  loc text; q game_v23.city_life_quest%rowtype;
  location text:=p->>'location'; choice text:=p->>'route'; next_step int;
begin
  if not exists(select 1 from game_v23.players where uid=u) then raise exception 'Hãy tạo nhân vật trước.'; end if;
  loc:=coalesce((select city from game_v23.city_members where uid=u),'hanoi');
  if (case when p?'city' then p->>'city' else 'hanoi' end) is distinct from loc then
    raise exception 'Bạn chỉ có thể làm nhiệm vụ tại nơi cư trú.';
  end if;
  if not exists(select 1 from game_v23.vn_regions where code=loc) then
    raise exception 'Địa phương này chưa mở nhiệm vụ.';
  end if;

  select * into q from game_v23.city_life_quest where uid=u and city=loc for update;
  if p?'step' and p->>'step' is distinct from coalesce(q.step,0)::text then
    raise exception 'Tiến độ đã thay đổi. Hãy làm mới trước khi tiếp tục.';
  end if;
  case coalesce(q.step,0)
    when 0 then
      if location is distinct from 'square' then raise exception 'Hãy đến điểm tiếp nhận nhiệm vụ.'; end if;
      insert into game_v23.city_life_quest(uid,city,step) values(u,loc,1);
      next_step:=1;
    when 1 then
      if location is distinct from 'market' or choice is null or choice not in ('quiet','fair') then
        raise exception 'Hãy đến điểm bàn phương án và chọn một phương án.';
      end if;
      update game_v23.city_life_quest set step=2,route=choice where uid=u and city=loc;
      next_step:=2;
    when 2 then
      if location is distinct from 'park' then raise exception 'Hãy đến điểm bàn giao để hoàn thành.'; end if;
      perform game_v23.master_apply_effect(u,case when q.route='quiet'
        then '{"fun":12,"reputation":3}'::jsonb else '{"social":12,"reputation":3}'::jsonb end);
      update game_v23.city_life_quest set step=3,completed_at=now() where uid=u and city=loc;
      next_step:=3;
    else raise exception 'Bạn đã hoàn thành nhiệm vụ ở địa phương này.';
  end case;
  return jsonb_build_object('city',loc,'step',next_step);
end$$;

create or replace function public.ce39_city_life_state() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  u uuid:=game_v23.actor(); loc text:=coalesce((select city from game_v23.city_members where uid=u),'hanoi');
  hours int; progress jsonb;
begin
  select (floor(greatest(0,extract(epoch from now()-epoch))/1200)::bigint%24)::int into hours from game_v23.world where id=1;
  select coalesce(jsonb_object_agg(q.city,jsonb_build_object('step',q.step,'route',q.route)),'{}'::jsonb)
    into progress from game_v23.city_life_quest q where q.uid=u;
  return jsonb_build_object('city',loc,'step',coalesce((progress->loc->>'step')::int,0),
    'route',progress->loc->'route','hour',hours,'progress',progress);
end$$;

revoke all on function game_v23.city_life_action(uuid,jsonb) from public,anon,authenticated;
revoke all on function public.ce39_city_life_state() from public,anon,authenticated;
grant execute on function public.ce39_city_life_state() to authenticated;
notify pgrst,'reload schema';
commit;
