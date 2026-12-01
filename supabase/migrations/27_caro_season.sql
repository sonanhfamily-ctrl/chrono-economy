begin;

create table game_v23.caro_season (
  id bigint generated always as identity primary key,
  name text not null check(length(btrim(name)) between 1 and 80),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  check(starts_at<ends_at),
  exclude using gist (tstzrange(starts_at,ends_at,'[)') with &&)
);
create table game_v23.caro_ranked_match (
  room_id uuid primary key references game_v23.caro_room(id),
  season_id bigint not null references game_v23.caro_season(id),
  matched_at timestamptz not null,
  host_wait_ms integer not null check(host_wait_ms>=0),
  guest_wait_ms integer not null check(guest_wait_ms>=0),
  outcome integer check(outcome between 0 and 2),
  finished_at timestamptz,
  finish_kind text check(finish_kind in ('board','resign')),
  check((outcome is null and finished_at is null and finish_kind is null) or
        (outcome is not null and finished_at is not null and finish_kind is not null))
);
create index caro_ranked_match_season on game_v23.caro_ranked_match(season_id);

create table game_v23.caro_search (
  uid uuid not null references game_v23.players(uid) on delete cascade,
  ticket uuid not null,
  phase text not null check(phase in ('waiting','matched','cancelled','expired','ignored')),
  queued_at timestamptz not null,
  season_id bigint references game_v23.caro_season(id),
  deadline_at timestamptz,
  lease_until timestamptz,
  room_id uuid references game_v23.caro_ranked_match(room_id),
  stop_reason text check(stop_reason in ('timeout','offline','season')),
  primary key(uid,ticket),
  check(phase<>'waiting' or (season_id is not null and deadline_at is not null and lease_until is not null)),
  check((phase='matched')=(room_id is not null))
);
create unique index caro_search_one_wait on game_v23.caro_search(uid) where phase='waiting';
create index caro_search_fifo on game_v23.caro_search(season_id,queued_at,uid) where phase='waiting';
create index caro_search_recent on game_v23.caro_search(uid,queued_at desc);

alter table game_v23.caro_season enable row level security;
alter table game_v23.caro_ranked_match enable row level security;
alter table game_v23.caro_search enable row level security;
revoke all on game_v23.caro_season,game_v23.caro_ranked_match,game_v23.caro_search from public,anon,authenticated;

-- A result is recorded by the same transaction that ends a ranked Caro room.
create function game_v23.record_caro_ranked_result() returns trigger language plpgsql set search_path='' as $$
begin
  update game_v23.caro_ranked_match
     set outcome=new.outcome,finished_at=clock_timestamp(),
         finish_kind=case when new.moves>old.moves then 'board' else 'resign' end
   where room_id=new.id and outcome is null;
  return new;
end$$;
create trigger record_caro_ranked_result after update of outcome on game_v23.caro_room
  for each row when (old.outcome is null and new.outcome is not null)
  execute function game_v23.record_caro_ranked_result();

create function game_v23.caro_pilot_season(stamp timestamptz) returns game_v23.caro_season
language sql stable set search_path='' as $$
  select s.* from game_v23.caro_season s
   order by (s.starts_at<=stamp) desc,
     case when s.starts_at<=stamp then s.starts_at end desc nulls last,s.starts_at
   limit 1;
$$;

create function game_v23.caro_pilot_recent(u uuid,stamp timestamptz) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('code',r.code,'season',s.name,'expires_at',r.expires,'matched_at',m.matched_at,
    'opponent',p.name,'finished_at',m.finished_at,'finish_kind',m.finish_kind,
    'result',case when m.outcome=0 then 'draw'
      when m.outcome=case when r.host=u then 1 else 2 end then 'win'
      when m.outcome is not null then 'loss' when r.expires<=stamp then 'expired' else 'playing' end)
  from game_v23.caro_search q
  join game_v23.caro_ranked_match m on m.room_id=q.room_id
  join game_v23.caro_room r on r.id=m.room_id
  join game_v23.caro_season s on s.id=m.season_id
  join game_v23.players p on p.uid=case when r.host=u then r.guest else r.host end
  where q.uid=u order by q.queued_at desc,m.matched_at desc limit 1;
$$;

create function public.ce45_caro_queue(p_action text,p_ticket uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  u uuid:=game_v23.actor(); stamp timestamptz; season game_v23.caro_season%rowtype;
  waiting game_v23.caro_search%rowtype; other game_v23.caro_search%rowtype;
  room game_v23.caro_room%rowtype; recent jsonb; open_now boolean; playing boolean; remaining int; phase text;
begin
  if coalesce(p_action,'') not in ('status','start','cancel') or (p_action<>'status' and p_ticket is null) then
    raise exception 'CARO_QUEUE_BAD_REQUEST';
  end if;
  if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;

  -- Serialize opt-in, cancellation and pairing without taking the economy lock.
  perform pg_catalog.pg_advisory_xact_lock(317,45);
  stamp:=clock_timestamp();
  season:=game_v23.caro_pilot_season(stamp);
  open_now:=coalesce(season.starts_at<=stamp and stamp<season.ends_at and
    not (select paused from game_v23.world where id=1),false);
  recent:=game_v23.caro_pilot_recent(u,stamp);
  playing:=coalesce(recent->>'result'='playing',false);

  update game_v23.caro_search q set phase='expired',stop_reason=case
    when q.deadline_at<=stamp and q.deadline_at<coalesce((select ends_at from game_v23.caro_season where id=q.season_id),q.deadline_at) then 'timeout'
    when not open_now or q.season_id is distinct from season.id then 'season' else 'offline' end
  where q.uid=u and q.phase='waiting' and (not open_now or q.season_id is distinct from season.id or q.lease_until<=stamp);
  select * into waiting from game_v23.caro_search q where q.uid=u and q.phase='waiting';

  if p_action='cancel' and waiting.ticket=p_ticket then
    update game_v23.caro_search q set phase='cancelled' where q.uid=u and q.ticket=p_ticket;
    waiting:=null;
  elsif p_action<>'status' and not exists(select 1 from game_v23.caro_search q where q.uid=u and q.ticket=p_ticket) then
    if (select count(*) from game_v23.caro_search q where q.uid=u and q.queued_at>stamp-interval '1 minute')>=12 then
      raise exception 'CARO_QUEUE_RATE_LIMIT';
    end if;
    if p_action='start' and open_now and not playing and waiting.ticket is null then
      insert into game_v23.caro_search(uid,ticket,phase,queued_at,season_id,deadline_at,lease_until)
        values(u,p_ticket,'waiting',stamp,season.id,least(stamp+interval '90 seconds',season.ends_at),least(stamp+interval '20 seconds',season.ends_at))
        returning * into waiting;
    else
      -- Remember a superseded start or a cancellation that arrived before its start.
      insert into game_v23.caro_search(uid,ticket,phase,queued_at)
        values(u,p_ticket,case when p_action='cancel' then 'cancelled' else 'ignored' end,stamp);
    end if;
  end if;

  if waiting.ticket is not null and open_now and not playing and p_action in ('start','status') then
    update game_v23.caro_search q set lease_until=least(stamp+interval '20 seconds',q.deadline_at)
      where q.uid=u and q.ticket=waiting.ticket;
    select * into other from game_v23.caro_search q
      where q.phase='waiting' and q.season_id=season.id and q.uid<>u and q.lease_until>stamp
      order by q.queued_at,q.uid limit 1;
    if found then
      loop
        insert into game_v23.caro_room(code,host,guest,expires)
          values(upper(left(replace(gen_random_uuid()::text,'-',''),10)),other.uid,u,stamp+interval '20 minutes')
          on conflict(code) do nothing returning * into room;
        exit when found;
      end loop;
      insert into game_v23.caro_ranked_match(room_id,season_id,matched_at,host_wait_ms,guest_wait_ms)
        values(room.id,season.id,stamp,floor(extract(epoch from stamp-other.queued_at)*1000)::int,
          floor(extract(epoch from stamp-waiting.queued_at)*1000)::int);
      update game_v23.caro_search q set phase='matched',room_id=room.id
        where (q.uid,q.ticket) in ((u,waiting.ticket),(other.uid,other.ticket));
      recent:=game_v23.caro_pilot_recent(u,stamp);
      playing:=true;
      waiting:=null;
    end if;
  end if;

  if playing then phase:='matched';
  elsif not open_now then phase:='closed';
  elsif waiting.ticket is not null then
    phase:='waiting';remaining:=greatest(0,ceil(extract(epoch from waiting.deadline_at-stamp)))::int;
  else
    select * into waiting from game_v23.caro_search q where q.uid=u and q.phase<>'ignored'
      order by q.queued_at desc,q.ticket limit 1;
    phase:=case when waiting.phase in ('expired','cancelled') then waiting.phase else 'idle' end;
  end if;
  return jsonb_build_object('phase',phase,'ticket',case when phase='waiting' then waiting.ticket end,
    'remaining',remaining,'reason',case when phase='expired' then waiting.stop_reason end,
    'season',case when season.id is not null then to_jsonb(season)||jsonb_build_object('open',open_now,
      'status',case when open_now then 'open' when stamp<season.starts_at then 'scheduled'
        when stamp>=season.ends_at then 'ended' else 'paused' end) end,'recent',recent);
end$$;

create function public.ce45_caro_leaderboard() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); season game_v23.caro_season%rowtype; result jsonb;
begin
  season:=game_v23.caro_pilot_season(now());
  with games as (
    select m.*,r.host,r.guest,r.expires from game_v23.caro_ranked_match m
    join game_v23.caro_room r on r.id=m.room_id where m.season_id=season.id
  ), scored as (
    select entry.uid,g.outcome,entry.side from games g
    cross join lateral (values(g.host,1),(g.guest,2)) as entry(uid,side) where g.outcome is not null
  ), totals as (
    select uid,count(*)::int as played,count(*) filter(where outcome=side)::int as wins,
      count(*) filter(where outcome=0)::int as draws,count(*) filter(where outcome not in (0,side))::int as losses,
      sum(case when outcome=side then 3 when outcome=0 then 1 else 0 end)::int as points
    from scored group by uid
  ), ordered as (
    select t.*,p.name,rank() over(order by points desc,wins desc) as rank from totals t join game_v23.players p on p.uid=t.uid
  ), display as (
    select rank,name,played,wins,draws,losses,points,uid=u as mine from ordered order by rank,uid limit 20
  )
  select jsonb_build_object('season',case when season.id is not null then to_jsonb(season) end,
    'rows',coalesce((select jsonb_agg(to_jsonb(d) order by d.rank,d.name) from display d),'[]'::jsonb),
    'mine',(select to_jsonb(o)-'uid' from ordered o where o.uid=u),
    'matched',(select count(*) from games),'finished',(select count(*) from games where outcome is not null),
    'expired',(select count(*) from games where outcome is null and expires<=now()),
    'within_60s_pct',(select round(100.0*avg(case when w.ms<=60000 then 1 else 0 end),1) from games g
      cross join lateral (values(g.host_wait_ms),(g.guest_wait_ms)) as w(ms))) into result;
  return result;
end$$;

revoke all on function game_v23.record_caro_ranked_result(),game_v23.caro_pilot_season(timestamptz),
  game_v23.caro_pilot_recent(uuid,timestamptz) from public,anon,authenticated;
revoke all on function public.ce45_caro_queue(text,uuid),public.ce45_caro_leaderboard() from public,anon,authenticated;
grant execute on function public.ce45_caro_queue(text,uuid),public.ce45_caro_leaderboard() to authenticated;
notify pgrst,'reload schema';
commit;
