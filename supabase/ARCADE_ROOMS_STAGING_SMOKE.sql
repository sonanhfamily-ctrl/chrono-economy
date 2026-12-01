-- Use two confirmed staging accounts with characters and no existing open rooms.
-- Every test room and receipt is rolled back.
begin;
do $$
declare
  host uuid:='00000000-0000-0000-0000-000000000001';
  guest uuid:='00000000-0000-0000-0000-000000000002';
  request uuid:=gen_random_uuid(); waiting_code text; full_code text; result jsonb;
  opening jsonb:='{"turn":0,"winner":null,"pgn":""}';
begin
  if (select count(*) from auth.users u join game_v23.players p on p.uid=u.id
      where u.id in (host,guest) and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false))<>2 then
    raise exception 'Cần hai tài khoản staging đã xác minh và có nhân vật.';
  end if;
  if has_function_privilege('anon','public.ce46_arcade_rooms()','execute') or
     has_function_privilege('anon','public.ce46_arcade_exit(uuid,text,text,boolean)','execute') then
    raise exception 'Danh sách và thao tác thoát bàn cần tài khoản.';
  end if;
  perform set_config('request.jwt.claim.sub',host::text,true);
  if public.ce46_arcade_rooms()<>'[]'::jsonb then raise exception 'Tài khoản chủ bàn cần có danh sách bàn trống.'; end if;

  waiting_code:=public.ce38_match_write(host,'create',null,'chess',2,null,opening)->>'code';
  full_code:=public.ce38_match_write(host,'create',null,'chess',2,null,opening)->>'code';
  perform public.ce38_match_write(guest,'join',full_code,'chess',null,null,null);
  if not exists(select 1 from game_v23.arcade_match where code=waiting_code and expires<=clock_timestamp()+interval '2 minutes') or
     not exists(select 1 from game_v23.arcade_match where code=full_code and expires>clock_timestamp()+interval '5 hours') then
    raise exception 'Bàn chờ và bàn đủ người phải có hạn khác nhau.';
  end if;
  if jsonb_array_length(public.ce46_arcade_rooms())<>2 then raise exception 'Chủ bàn phải thấy cả hai bàn.'; end if;

  perform set_config('request.jwt.claim.sub',guest::text,true);
  if exists(select 1 from jsonb_array_elements(public.ce46_arcade_rooms()) as room where room->>'code'=waiting_code) then
    raise exception 'Tài khoản ngoài bàn không được xem mã.';
  end if;
  begin
    perform public.ce46_arcade_exit(request,'chess',waiting_code,true);
    raise exception 'Tài khoản ngoài bàn đã đóng được bàn.';
  exception when raise_exception then
    if sqlerrm<>'ROOM_UNAVAILABLE' then raise; end if;
  end;

  perform set_config('request.jwt.claim.sub',host::text,true);
  result:=public.ce46_arcade_exit(request,'chess',waiting_code,true);
  if result->>'kind' is distinct from 'closed' or
     public.ce46_arcade_exit(request,'chess',waiting_code,true) is distinct from result or
     jsonb_array_length(public.ce46_arcade_rooms())<>1 then
    raise exception 'Đóng bàn chờ phải giải phóng chỗ một lần.';
  end if;
  begin
    perform public.ce46_arcade_exit(gen_random_uuid(),'chess',full_code,true);
    raise exception 'Xác nhận đóng bàn chờ đã kết thúc bàn đang chơi.';
  exception when raise_exception then
    if sqlerrm<>'ROOM_CHANGED' then raise; end if;
  end;
  if public.ce46_arcade_state('chess',full_code)->'state'->>'winner' is not null then
    raise exception 'Ván đã đủ người phải tiếp tục sau xác nhận hết hiệu lực.';
  end if;
end$$;
rollback;
