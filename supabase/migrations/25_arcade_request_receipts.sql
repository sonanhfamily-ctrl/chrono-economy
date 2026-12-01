begin;

create table game_v23.arcade_match_receipt (
  uid uuid not null,
  request_id uuid not null,
  payload jsonb not null,
  code text not null references game_v23.arcade_match(code) on delete cascade,
  primary key (uid, request_id)
);
create index arcade_match_receipt_code on game_v23.arcade_match_receipt(code);
alter table game_v23.arcade_match_receipt enable row level security;
revoke all on game_v23.arcade_match_receipt from public, anon, authenticated;

create function public.ce38_match_request(
  p_uid uuid, p_request uuid, p_payload jsonb, p_apply boolean, p_state jsonb default null
) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  receipt game_v23.arcade_match_receipt%rowtype;
  room game_v23.arcade_match%rowtype;
  result jsonb;
begin
  if p_uid is null or p_request is null or p_apply is null
     or jsonb_typeof(p_payload) is distinct from 'object' then
    raise exception 'Yêu cầu bàn chơi không hợp lệ.';
  end if;

  if p_apply then
    -- Serialize retries of the same operation before locking or creating its room.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_uid::text || ':' || p_request::text, 3815));
  end if;

  select * into receipt from game_v23.arcade_match_receipt where uid=p_uid and request_id=p_request;
  if found then
    if receipt.payload is distinct from p_payload then
      raise exception 'Mã thao tác đã được dùng với dữ liệu khác.';
    end if;
    select * into room from game_v23.arcade_match where code=receipt.code and p_uid=any(members);
    if not found then return null; end if;
    return game_v23.arcade_view(room,p_uid);
  end if;
  if not p_apply then return null; end if;

  result:=public.ce38_match_write(
    p_uid, p_payload->>'action', p_payload->>'code', p_payload->>'game',
    (p_payload->>'seats')::int, (p_payload->>'version')::int, p_state
  );
  insert into game_v23.arcade_match_receipt(uid,request_id,payload,code)
  values(p_uid,p_request,p_payload,result->>'code');
  return result;
end$$;

revoke all on function public.ce38_match_request(uuid,uuid,jsonb,boolean,jsonb) from public,anon,authenticated;
grant execute on function public.ce38_match_request(uuid,uuid,jsonb,boolean,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
