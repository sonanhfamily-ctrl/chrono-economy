begin;
create table game_v23.arcade_match(
 code text primary key default upper(left(replace(gen_random_uuid()::text,'-',''),10)),
 game text not null check(game in ('chess','xiangqi','go','reversi','race')),
 seats int not null check(seats between 2 and 4 and (game='race' or seats=2)),
 members uuid[] not null,
 version int not null default 0,
 state jsonb not null,
 expires timestamptz not null default now()+interval '6 hours'
);
alter table game_v23.arcade_match enable row level security;
revoke all on game_v23.arcade_match from public,anon,authenticated;

create function game_v23.arcade_view(r game_v23.arcade_match,u uuid) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object('code',r.code,'game',r.game,'seats',r.seats,'joined',cardinality(r.members),
 'seat',array_position(r.members,u)-1,'version',r.version,'state',r.state,'expired',r.expires<=now());
$$;
revoke all on function game_v23.arcade_view(game_v23.arcade_match,uuid) from public,anon,authenticated;

create function public.ce38_match_state(p_code text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); r game_v23.arcade_match%rowtype;
begin
 select * into r from game_v23.arcade_match where code=p_code and u=any(members);
 if not found then return null; end if;
 return game_v23.arcade_view(r,u);
end$$;
revoke all on function public.ce38_match_state(text) from public,anon,authenticated;
grant execute on function public.ce38_match_state(text) to authenticated;

create function public.ce38_match_write(p_uid uuid,p_action text,p_code text,p_game text,p_seats int,p_version int,p_state jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r game_v23.arcade_match%rowtype; own_seat int;
begin
 if not exists(select 1 from game_v23.players where uid=p_uid) then raise exception 'Hãy tạo nhân vật trước.'; end if;
 if p_action='create' then
  perform pg_catalog.pg_advisory_xact_lock(hashtextextended(p_uid::text,38));
  if (select count(*) from game_v23.arcade_match where members[1]=p_uid and expires>now() and state->>'winner' is null)>=3
  then raise exception 'Bạn đã có 3 bàn mở.'; end if;
  insert into game_v23.arcade_match(game,seats,members,state)
  values(p_game,p_seats,array[p_uid],p_state) returning * into r;
  return game_v23.arcade_view(r,p_uid);
 end if;
 select * into r from game_v23.arcade_match where code=p_code for update;
 if not found or r.expires<=now() then raise exception 'Bàn không tồn tại hoặc đã hết hạn.'; end if;
 own_seat:=array_position(r.members,p_uid);
 if p_action='join' then
  if p_game is distinct from r.game then raise exception 'Mã bàn thuộc một môn cờ khác.'; end if;
  if own_seat is null then
   if cardinality(r.members)>=r.seats or r.state->>'winner' is not null then raise exception 'Bàn đã đầy hoặc đã đóng.'; end if;
   update game_v23.arcade_match set members=array_append(members,p_uid),version=version+1 where code=p_code returning * into r;
  end if;
 elsif p_action in ('move','close') then
  if own_seat is null or r.version is distinct from p_version or r.state->>'winner' is not null
  then raise exception 'Bàn đã đổi trạng thái. Hãy thử lại.'; end if;
  if p_action='move' and (cardinality(r.members)<>r.seats or own_seat-1<>(r.state->>'turn')::int)
  then raise exception 'Chưa đến lượt bạn.'; end if;
  update game_v23.arcade_match set state=p_state,version=version+1 where code=p_code returning * into r;
 else
  raise exception 'Thao tác không hợp lệ.';
 end if;
 return game_v23.arcade_view(r,p_uid);
end$$;
revoke all on function public.ce38_match_write(uuid,text,text,text,int,int,jsonb) from public,anon,authenticated;
grant execute on function public.ce38_match_write(uuid,text,text,text,int,int,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
