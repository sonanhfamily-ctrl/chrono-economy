-- Staging: replace both UUIDs with confirmed test accounts that have characters.
-- The final ROLLBACK removes every test room and receipt.
begin;
do $$
declare
  host uuid:='00000000-0000-0000-0000-000000000001';
  guest uuid:='00000000-0000-0000-0000-000000000002';
  create_id uuid:=gen_random_uuid();
  move_id uuid:=gen_random_uuid();
  opening jsonb:='{"turn":0,"winner":null,"pgn":""}';
  after_move jsonb:='{"turn":1,"winner":null,"pgn":"1. e4 *"}';
  creation jsonb:='{"action":"create","game":"chess","seats":2}';
  move jsonb;
  room jsonb;
  replay jsonb;
  code text;
begin
  if (select count(*) from auth.users u join game_v23.players p on p.uid=u.id
      where u.id in (host,guest) and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false))<>2 then
    raise exception 'Cần hai tài khoản thử đã xác minh và có nhân vật.';
  end if;
  if has_function_privilege('authenticated','public.ce38_match_request(uuid,uuid,jsonb,boolean,jsonb)','execute')
     or has_function_privilege('anon','public.ce38_match_request(uuid,uuid,jsonb,boolean,jsonb)','execute') then
    raise exception 'Sai quyền thực thi RPC ghi bàn.';
  end if;

  room:=public.ce38_match_request(host,create_id,creation,true,opening);
  code:=room->>'code';
  replay:=public.ce38_match_request(host,create_id,creation,true,opening);
  if code is null or replay is distinct from room then raise exception 'Gửi lại tạo bàn phải trả cùng mã.'; end if;

  room:=public.ce38_match_request(guest,gen_random_uuid(),jsonb_build_object('action','join','code',code,'game','chess'),true);
  move:=jsonb_build_object('action','move','code',code,'version',1,'move',jsonb_build_object('from','e2','to','e4'));
  room:=public.ce38_match_request(host,move_id,move,true,after_move);
  replay:=public.ce38_match_request(host,move_id,move,true,opening);
  if room->>'version' is distinct from '2' or room->'state' is distinct from after_move or replay is distinct from room then
    raise exception 'Gửi lại nước đi phải giữ nguyên lượt và thế cờ.';
  end if;
  if public.ce38_match_request(guest,move_id,move,false) is not null then
    raise exception 'Mã thao tác phải được giới hạn theo tài khoản.';
  end if;

  begin
    perform public.ce38_match_request(host,move_id,move||'{"version":2}',true,opening);
    raise exception 'Chấp nhận cùng mã thao tác với dữ liệu khác.';
  exception when raise_exception then
    if sqlerrm<>'Mã thao tác đã được dùng với dữ liệu khác.' then raise; end if;
  end;
end$$;
rollback;
