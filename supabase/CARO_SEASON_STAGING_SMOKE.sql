-- Run after opening a staging season. Replace both UUIDs with fresh, verified test players.
begin;
do $$
declare
  a uuid:='00000000-0000-0000-0000-000000000001';
  b uuid:='00000000-0000-0000-0000-000000000002';
  first_ticket uuid:=gen_random_uuid(); second_ticket uuid:=gen_random_uuid();
  operation uuid:=gen_random_uuid(); room_count int; t jsonb; k text; result jsonb;
begin
  if (select count(*) from auth.users u join game_v23.players p on p.uid=u.id
      where u.id in(a,b) and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false))<>2 or
     exists(select 1 from game_v23.caro_search where uid in(a,b)) then
    raise exception 'Dùng hai tài khoản đã xác minh, có nhân vật và chưa thử ghép bàn.';
  end if;
  if has_function_privilege('anon','public.ce45_caro_queue(text,uuid)','execute') or
     has_table_privilege('authenticated','game_v23.caro_ranked_match','update') then
    raise exception 'Sai quyền truy cập Caro theo mùa.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(317,45);
  if exists(select 1 from game_v23.caro_search where phase='waiting' and lease_until>clock_timestamp()) then
    raise exception 'Chạy kiểm thử khi hàng chờ staging đang trống.';
  end if;
  select count(*) into room_count from game_v23.caro_ranked_match;

  perform set_config('request.jwt.claim.sub',a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  t:=public.ce45_caro_queue('start',first_ticket);
  if t->>'phase' is distinct from 'waiting' then raise exception 'Mở mùa staging rồi chạy lại.'; end if;
  if public.ce45_caro_queue('start',first_ticket)->>'ticket' is distinct from first_ticket::text then
    raise exception 'Gửi lại Ghép bàn phải giữ nguyên lượt tìm.';
  end if;

  perform set_config('request.jwt.claim.sub',b::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
  t:=public.ce45_caro_queue('start',second_ticket);
  k:=t->'recent'->>'code';
  if t->>'phase' is distinct from 'matched' or k is null then raise exception 'Cần ghép đúng một bàn.'; end if;
  result:=public.ce23_action(operation,'caro_leave',jsonb_build_object('code',k));
  if public.ce23_action(operation,'caro_leave',jsonb_build_object('code',k)) is distinct from result then
    raise exception 'Gửi lại đầu hàng phải giữ cùng kết quả.';
  end if;

  perform set_config('request.jwt.claim.sub',a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  if (select count(*) from game_v23.caro_ranked_match)<>room_count+1 or
     public.ce45_caro_queue('status')->'recent'->>'result' is distinct from 'win' or
     public.ce45_caro_leaderboard()->'mine'->>'points' is distinct from '3' then
    raise exception 'Chỉ chấm một lần và ghi 3 điểm cho người thắng.';
  end if;
end$$;
rollback;
