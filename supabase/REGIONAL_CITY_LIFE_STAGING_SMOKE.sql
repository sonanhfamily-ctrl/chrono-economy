-- Use a confirmed staging account with a character and no regional quest progress.
-- Every relocation, quest change and reward is rolled back.
begin;
do $$
declare
  u uuid:='00000000-0000-0000-0000-000000000001';
  req_dn uuid:=gen_random_uuid(); p_dn jsonb:='{"city":"danang","step":2,"location":"park"}';
  req_hn uuid:=gen_random_uuid(); p_hn jsonb:='{"city":"hanoi","step":2,"location":"park"}';
  req_cm uuid:=gen_random_uuid(); p_cm jsonb:='{"city":"camau","step":2,"location":"park"}';
  result jsonb; before_points int; before_social int;
begin
  if (select count(*) from game_v23.vn_regions)<>34 then
    raise exception 'Danh mục địa phương phải đủ 34 tỉnh thành.';
  end if;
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

  -- Start Hanoi (step 0 -> step 2 with route 'quiet'), then move to Da Nang.
  update game_v23.city_members set city='hanoi' where uid=u;
  perform public.ce23_action(gen_random_uuid(),'city_life_quest','{"location":"square"}');
  perform public.ce23_action(gen_random_uuid(),'city_life_quest','{"city":"hanoi","step":1,"location":"market","route":"quiet"}');
  update game_v23.city_members set city='danang' where uid=u;
  result:=public.ce39_city_life_state();
  if result->>'step' is distinct from '0' or result->'progress'->'hanoi'->>'step' is distinct from '2' or
     result->'progress'->'hanoi'->>'route' is distinct from 'quiet' then
    raise exception 'Chuyển nơi cư trú phải giữ lại đúng chặng và phương án ở Hà Nội.';
  end if;
  begin
    perform public.ce23_action(gen_random_uuid(),'city_life_quest','{"city":"hanoi","step":2,"location":"park"}');
    raise exception 'Tài khoản làm được nhiệm vụ ngoài nơi cư trú.';
  exception when raise_exception then
    if sqlerrm<>'Bạn chỉ có thể làm nhiệm vụ tại nơi cư trú.' then raise; end if;
  end;

  -- Complete Da Nang and verify network-loss retry awards reputation only once.
  perform public.ce23_action(gen_random_uuid(),'city_life_quest','{"city":"danang","step":0,"location":"square"}');
  perform public.ce23_action(gen_random_uuid(),'city_life_quest','{"city":"danang","step":1,"location":"market","route":"fair"}');
  result:=public.ce23_action(req_dn,'city_life_quest',p_dn);
  if result->>'step' is distinct from '3' or public.ce23_action(req_dn,'city_life_quest',p_dn) is distinct from result or
     (select points from game_v23.society_reputation where uid=u) is distinct from least(100,before_points+3) then
    raise exception 'Hoàn thành và gửi lại tại Đà Nẵng phải chỉ ghi thưởng một lần.';
  end if;

  -- Complete a South province (Ca Mau) and verify idempotent replay on reward.
  update game_v23.city_members set city='camau' where uid=u;
  perform public.ce23_action(gen_random_uuid(),'city_life_quest','{"city":"camau","step":0,"location":"square"}');
  perform public.ce23_action(gen_random_uuid(),'city_life_quest','{"city":"camau","step":1,"location":"market","route":"fair"}');
  select coalesce((select social from game_v23.life where uid=u),0) into before_social;
  result:=public.ce23_action(req_cm,'city_life_quest',p_cm);
  if result->>'step' is distinct from '3' or public.ce23_action(req_cm,'city_life_quest',p_cm) is distinct from result or
     (select points from game_v23.society_reputation where uid=u) is distinct from least(100,before_points+6) or
     (select social from game_v23.life where uid=u) is distinct from least(100,before_social+12) then
    raise exception 'Hoàn thành và gửi lại tại Cà Mau phải chỉ ghi thưởng một lần.';
  end if;

  -- Return to previous residence (Hanoi): must preserve step 2 & route 'quiet', finish cleanly with single reward.
  update game_v23.city_members set city='hanoi' where uid=u;
  result:=public.ce39_city_life_state();
  if result->>'city' is distinct from 'hanoi' or result->>'step' is distinct from '2' or result->>'route' is distinct from 'quiet' then
    raise exception 'Quay lại nơi cư trú cũ (Hà Nội) phải giữ nguyên tiến độ chặng 2 và phương án quiet.';
  end if;
  result:=public.ce23_action(req_hn,'city_life_quest',p_hn);
  if result->>'step' is distinct from '3' or public.ce23_action(req_hn,'city_life_quest',p_hn) is distinct from result or
     (select points from game_v23.society_reputation where uid=u) is distinct from least(100,before_points+9) then
    raise exception 'Hoàn thành sau khi quay lại nơi cư trú cũ phải chỉ cộng thưởng một lần.';
  end if;
end$$;
rollback;
