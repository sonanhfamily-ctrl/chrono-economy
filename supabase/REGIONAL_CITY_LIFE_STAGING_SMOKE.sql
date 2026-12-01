-- Use a confirmed staging account with a character and no regional quest progress.
-- Every relocation, quest change and reward is rolled back.
begin;
do $$
declare
  u uuid:='00000000-0000-0000-0000-000000000001';
  req uuid:=gen_random_uuid(); p jsonb:='{"city":"danang","step":2,"location":"park"}';
  result jsonb; before_points int;
begin
  if not exists(select 1 from auth.users a join game_v23.city_members m on m.uid=a.id
      where a.id=u and a.email_confirmed_at is not null and not coalesce(a.is_anonymous,false)) or
     exists(select 1 from game_v23.city_life_quest where uid=u) then
    raise exception 'Dùng tài khoản staging đã xác minh, có nhân vật và chưa nhận nhiệm vụ địa phương.';
  end if;
  if has_function_privilege('anon','public.ce39_city_life_state()','execute') then
    raise exception 'Tiến độ nhiệm vụ phải giới hạn theo tài khoản.';
  end if;
  perform set_config('request.jwt.claim.sub',u::text,true);
  select coalesce((select points from game_v23.society_reputation where uid=u),0) into before_points;

  update game_v23.city_members set city='hanoi' where uid=u;
  perform public.ce23_action(gen_random_uuid(),'city_life_quest','{"location":"square"}');
  update game_v23.city_members set city='danang' where uid=u;
  result:=public.ce39_city_life_state();
  if result->>'step' is distinct from '0' or result->'progress'->'hanoi'->>'step' is distinct from '1' then
    raise exception 'Chuyển nơi cư trú phải giữ lại tiến độ ở Hà Nội.';
  end if;
  begin
    perform public.ce23_action(gen_random_uuid(),'city_life_quest','{"city":"hanoi","step":1,"location":"market","route":"fair"}');
    raise exception 'Tài khoản làm được nhiệm vụ ngoài nơi cư trú.';
  exception when raise_exception then
    if sqlerrm<>'Bạn chỉ có thể làm nhiệm vụ tại nơi cư trú.' then raise; end if;
  end;

  perform public.ce23_action(gen_random_uuid(),'city_life_quest','{"city":"danang","step":0,"location":"square"}');
  perform public.ce23_action(gen_random_uuid(),'city_life_quest','{"city":"danang","step":1,"location":"market","route":"fair"}');
  result:=public.ce23_action(req,'city_life_quest',p);
  if result->>'step' is distinct from '3' or public.ce23_action(req,'city_life_quest',p) is distinct from result or
     (select points from game_v23.society_reputation where uid=u) is distinct from least(100,before_points+3) then
    raise exception 'Hoàn thành và gửi lại phải chỉ ghi thưởng một lần.';
  end if;
end$$;
rollback;
