begin;

-- Use the existing expiration column so older create and join routes honor the lease.
create function game_v23.arcade_waiting_lease() returns trigger language plpgsql set search_path='' as $$
declare waiting boolean; just_filled boolean:=false; full_duration interval;
begin
  if tg_table_name='caro_room' then
    waiting:=new.guest is null;
    full_duration:=interval '3 hours';
    if tg_op='UPDATE' then just_filled:=old.guest is null and not waiting and new.outcome is null; end if;
  else
    waiting:=cardinality(new.members)<new.seats;
    full_duration:=interval '6 hours';
    if tg_op='UPDATE' then
      just_filled:=cardinality(old.members)<old.seats and not waiting and new.state->>'winner' is null;
    end if;
  end if;
  if tg_op='INSERT' and waiting then
    new.expires:=least(new.expires,clock_timestamp()+interval '2 minutes');
  elsif just_filled then
    new.expires:=greatest(new.expires,clock_timestamp()+full_duration);
  end if;
  return new;
end$$;
create trigger caro_waiting_lease before insert or update of guest on game_v23.caro_room
  for each row execute function game_v23.arcade_waiting_lease();
create trigger match_waiting_lease before insert or update of members on game_v23.arcade_match
  for each row execute function game_v23.arcade_waiting_lease();

update game_v23.caro_room set expires=least(expires,now()+interval '2 minutes')
  where guest is null and outcome is null and expires>now();
update game_v23.arcade_match set expires=least(expires,now()+interval '2 minutes')
  where cardinality(members)<seats and state->>'winner' is null and expires>now();

create function public.ce46_arcade_rooms() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); result jsonb;
begin
  with visible as (
    select 'caro'::text as game,r.code,r.host=u as owned,r.guest is null as waiting,
           case when r.guest is null then 1 else 2 end as joined,2 as seats,r.expires as expires_at
      from game_v23.caro_room r where (r.host=u or r.guest=u) and r.expires>now() and r.outcome is null
        and not exists(select 1 from game_v23.caro_ranked_match m where m.room_id=r.id)
    union all
    select r.game,r.code,r.members[1]=u,cardinality(r.members)<r.seats,cardinality(r.members),r.seats,r.expires
      from game_v23.arcade_match r where u=any(r.members) and r.expires>now() and r.state->>'winner' is null
  )
  select coalesce(jsonb_agg(to_jsonb(v) order by v.owned desc,v.waiting desc,v.expires_at,v.code),'[]'::jsonb)
    into result from visible v;
  return result;
end$$;

create function public.ce46_arcade_state(p_game text,p_code text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); k text:=upper(btrim(p_code));
begin
  if k is null or k!~'^[0-9A-F]{10}$' or coalesce(p_game,'') not in ('caro','chess','xiangqi','go','reversi','race') then
    raise exception 'ROOM_BAD_REQUEST';
  end if;
  if p_game='caro' then
    update game_v23.caro_room set expires=clock_timestamp()+interval '2 minutes'
      where code=k and host=u and guest is null and outcome is null
        and expires>clock_timestamp() and expires<=clock_timestamp()+interval '1 minute';
    return public.ce37_caro_state(k);
  end if;
  update game_v23.arcade_match set expires=clock_timestamp()+interval '2 minutes'
    where code=k and game=p_game and members[1]=u and cardinality(members)<seats and state->>'winner' is null
      and expires>clock_timestamp() and expires<=clock_timestamp()+interval '1 minute';
  return public.ce38_match_state(k);
end$$;

create function public.ce46_arcade_exit(p_request uuid,p_game text,p_code text,p_waiting boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  u uuid:=game_v23.actor(); k text:=upper(btrim(p_code)); payload jsonb;
  old game_v23.requests%rowtype; caro game_v23.caro_room%rowtype; room game_v23.arcade_match%rowtype;
  waiting boolean; own_seat integer; result_kind text; result jsonb;
begin
  if p_request is null or p_waiting is null or k is null or k!~'^[0-9A-F]{10}$'
     or coalesce(p_game,'') not in ('caro','chess','xiangqi','go','reversi','race') then raise exception 'ROOM_BAD_REQUEST'; end if;
  payload:=jsonb_build_object('game',p_game,'code',k,'waiting',p_waiting);
  perform game_v23.lock_world();
  select * into old from game_v23.requests where uid=u and request_id=p_request;
  if found then
    if old.action<>'arcade_room_exit' or old.payload is distinct from payload then raise exception 'REQUEST_CONFLICT'; end if;
    return old.response;
  end if;

  if p_game='caro' then
    select * into caro from game_v23.caro_room r
      where r.code=k and (r.host=u or r.guest=u)
        and not exists(select 1 from game_v23.caro_ranked_match m where m.room_id=r.id)
      for update;
    if not found then raise exception 'ROOM_UNAVAILABLE'; end if;
    if caro.expires<=clock_timestamp() or caro.outcome is not null then return jsonb_build_object('code',k,'kind','ended'); end if;
    waiting:=caro.guest is null;
    if waiting is distinct from p_waiting then raise exception 'ROOM_CHANGED'; end if;
    perform game_v23.caro_action(u,'caro_leave',jsonb_build_object('code',k));
    result_kind:=case when waiting then 'closed' else 'resigned' end;
  else
    select * into room from game_v23.arcade_match r where r.code=k and r.game=p_game and u=any(r.members) for update;
    if not found then raise exception 'ROOM_UNAVAILABLE'; end if;
    if room.expires<=clock_timestamp() or room.state->>'winner' is not null then return jsonb_build_object('code',k,'kind','ended'); end if;
    waiting:=cardinality(room.members)<room.seats;
    if waiting is distinct from p_waiting then raise exception 'ROOM_CHANGED'; end if;
    own_seat:=array_position(room.members,u);
    if waiting and own_seat>1 then
      update game_v23.arcade_match set members=array_remove(members,u),version=version+1 where code=k;
      result_kind:='left';
    else
      perform public.ce38_match_write(u,'close',k,p_game,null,room.version,
        room.state||jsonb_build_object('winner',case when not waiting and room.seats=2 then 2-own_seat else -1 end));
      result_kind:=case when not waiting and room.seats=2 then 'resigned' else 'closed' end;
    end if;
  end if;

  result:=jsonb_build_object('code',k,'kind',result_kind);
  insert into game_v23.requests(uid,request_id,action,payload,response) values(u,p_request,'arcade_room_exit',payload,result);
  return result;
end$$;

revoke all on function game_v23.arcade_waiting_lease() from public,anon,authenticated;
revoke all on function public.ce46_arcade_rooms(),public.ce46_arcade_state(text,text),public.ce46_arcade_exit(uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.ce46_arcade_rooms(),public.ce46_arcade_state(text,text),public.ce46_arcade_exit(uuid,text,text,boolean) to authenticated;
notify pgrst,'reload schema';
commit;
