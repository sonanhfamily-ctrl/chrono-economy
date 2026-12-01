begin;

create table game_v23.arcade_daily_completion (
  uid uuid not null references game_v23.players(uid) on delete cascade,
  day bigint not null check(day>=0),
  game text not null check(game in ('sudoku','mines')),
  level text not null check(level in ('basic','advanced')),
  completed_at timestamptz not null default clock_timestamp(),
  primary key(uid,day,game,level)
);
create table game_v23.arcade_daily_mine_board (
  day bigint not null check(day>=0),
  level text not null check(level in ('basic','advanced')),
  cells smallint[] not null check(cardinality(cells)=81),
  primary key(day,level)
);
create table game_v23.arcade_daily_mine_attempt (
  uid uuid not null references game_v23.players(uid) on delete cascade,
  day bigint not null,
  level text not null,
  id uuid not null default gen_random_uuid(),
  opened smallint[] not null default '{}',
  hit smallint check(hit between 0 and 80),
  primary key(uid,day,level),
  foreign key(day,level) references game_v23.arcade_daily_mine_board(day,level)
);

alter table game_v23.arcade_daily_completion enable row level security;
alter table game_v23.arcade_daily_mine_board enable row level security;
alter table game_v23.arcade_daily_mine_attempt enable row level security;
revoke all on game_v23.arcade_daily_completion,game_v23.arcade_daily_mine_board,game_v23.arcade_daily_mine_attempt from public,anon,authenticated;

create function game_v23.daily_player() returns uuid language plpgsql stable set search_path='' as $$
declare u uuid:=game_v23.actor();
begin
  if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
  return u;
end$$;

create function game_v23.daily_code(d bigint,g text,l text) returns text
language sql immutable set search_path='' as $$
  select (case g when 'sudoku' then 'SDK-' else 'MIN-' end)||(d+1)||
         (case l when 'basic' then '-CB' else '-NC' end);
$$;

-- Reorder whole groups of three, then the three rows or columns within each group.
create function game_v23.daily_sudoku_lines(seed text) returns int[]
language sql immutable set search_path='' as $$
  select array_agg(n order by md5(seed||':group:'||(n/3)),n/3,md5(seed||':line:'||n),n)
    from generate_series(0,8) as line(n);
$$;

create function game_v23.daily_sudoku(d bigint,l text) returns table(givens text,solution text)
language sql immutable set search_path='' as $$
  with template(level,n,given,solved) as (values
    ('basic',0,'000602017002340000960000405005938074348007600297060030730400802500279103401000069','854692317172345986963781425615938274348527691297164538739416852586279143421853769'),
    ('basic',1,'050102003200090065001586940000010300000674501014300096107038059463050008905201007','659142873248793165731586942576819324392674581814325796127438659463957218985261437'),
    ('basic',2,'410800290920003080000009734752000003190000052346501870201094305500630000609058007','413875296927463581865219734752986143198347652346521879281794365574632918639158427'),
    ('advanced',0,'320008000000090020096730010005800400000000581002000030801000000040200307007640100','324168975718594623596732814975813462463927581182456739851379246649281357237645198'),
    ('advanced',1,'400500002105090000900600503000140207030000001007050834080200700500008100090000000','473581692165392478928674513859143267634827951217956834381269745546738129792415386'),
    ('advanced',2,'000400051200153000006000000100820000002004000090000000639700500000940006025006879','973468251248153967516297483164829735352674198897531642639782514781945326425316879')
  ), shuffle as (
    select game_v23.daily_sudoku_lines(d||':'||l||':rows') as rows,
           game_v23.daily_sudoku_lines(d||':'||l||':cols') as cols,
           (select string_agg(n::text,'' order by md5(d||':'||l||':digit:'||n),n) from generate_series(1,9) as digit(n)) as digits
  ), positions as (
    select p,rows[p/9+1]*9+cols[p%9+1]+1 as original,digits from shuffle,generate_series(0,80) as cell(p)
  )
  select translate(string_agg(substr(given,original,1),'' order by p),'123456789',digits),
         translate(string_agg(substr(solved,original,1),'' order by p),'123456789',digits)
    from positions,template where level=l and n=d%3 group by digits;
$$;

create function game_v23.daily_neighbors(cell int) returns setof int
language sql immutable set search_path='' as $$
  select (cell/9+dy)*9+cell%9+dx from generate_series(-1,1) as x(dx),generate_series(-1,1) as y(dy)
  where (dx<>0 or dy<>0) and cell%9+dx between 0 and 8 and cell/9+dy between 0 and 8;
$$;

create function game_v23.daily_mine_count(l text) returns int language sql immutable set search_path='' as $$
  select case l when 'basic' then 10 else 16 end;
$$;

create function game_v23.prepare_daily_mines(d bigint,l text) returns void
language plpgsql set search_path='' as $$
declare seed text; traps int[]; board smallint[];
begin
  if exists(select 1 from game_v23.arcade_daily_mine_board where day=d and level=l) then return; end if;
  seed:=gen_random_uuid()::text;
  traps:=array(select i from generate_series(0,80) as cell(i)
    where i<>40 and i not in (select game_v23.daily_neighbors(40))
    order by md5(seed||':'||i),i limit game_v23.daily_mine_count(l));
  board:=array(select case when i=any(traps) then -1::smallint else
    (select count(*)::smallint from game_v23.daily_neighbors(i) as n(pos) where pos=any(traps)) end
    from generate_series(0,80) as cell(i) order by i);
  insert into game_v23.arcade_daily_mine_board(day,level,cells) values(d,l,board) on conflict do nothing;
end$$;

create function game_v23.daily_snapshot(u uuid,d bigint,g text,l text) returns jsonb
language plpgsql stable set search_path='' as $$
declare result jsonb; attempt game_v23.arcade_daily_mine_attempt%rowtype; board smallint[]; reset_at timestamptz;
begin
  if coalesce(g,'') not in ('sudoku','mines') or coalesce(l,'') not in ('basic','advanced') then
    raise exception 'DAILY_BAD_REQUEST';
  end if;
  select epoch+(d+1)*interval '8 hours' into reset_at from game_v23.world where id=1;
  result:=jsonb_build_object('day',d,'game',g,'level',l,'code',game_v23.daily_code(d,g,l),
    'reset_at',reset_at,'reset_ms',greatest(0,floor(extract(epoch from (reset_at-now()))*1000))::bigint,
    'completed_at',(select completed_at from game_v23.arcade_daily_completion where uid=u and day=d and game=g and level=l));
  if g='sudoku' then
    return result||jsonb_build_object('givens',(select givens from game_v23.daily_sudoku(d,l)));
  end if;
  select * into attempt from game_v23.arcade_daily_mine_attempt where uid=u and day=d and level=l;
  if found then select cells into board from game_v23.arcade_daily_mine_board where day=d and level=l; end if;
  return result||jsonb_build_object('start',40,'mine_count',game_v23.daily_mine_count(l),'attempt',attempt.id,'hit',attempt.hit,
    'cells',(select jsonb_agg(case when i=any(attempt.opened) then board[i+1] end order by i)
             from generate_series(0,80) as cell(i)));
end$$;

create function public.ce44_daily_state(p_game text,p_level text) returns jsonb
language sql stable security definer set search_path='' as $$
  select game_v23.daily_snapshot(game_v23.daily_player(),game_v23.day_now(),p_game,p_level);
$$;

create function public.ce44_daily_sudoku(p_day bigint,p_level text,p_answer text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.daily_player(); solution text;
begin
  if p_day is null or p_day<0 or coalesce(p_level,'') not in ('basic','advanced') then raise exception 'DAILY_BAD_REQUEST'; end if;
  if exists(select 1 from game_v23.arcade_daily_completion where uid=u and day=p_day and game='sudoku' and level=p_level) then
    return game_v23.daily_snapshot(u,p_day,'sudoku',p_level);
  end if;
  if p_day<>game_v23.day_now() then raise exception 'DAILY_DAY_CHANGED'; end if;
  if p_answer is null or length(p_answer)<>81 or p_answer!~'^[1-9]{81}$' then raise exception 'DAILY_SUDOKU_FULL'; end if;
  select s.solution into solution from game_v23.daily_sudoku(p_day,p_level) s;
  if p_answer is distinct from solution then raise exception 'DAILY_SUDOKU_WRONG'; end if;
  insert into game_v23.arcade_daily_completion(uid,day,game,level)
    values(u,p_day,'sudoku',p_level) on conflict do nothing;
  return game_v23.daily_snapshot(u,p_day,'sudoku',p_level);
end$$;

create function public.ce44_daily_mines(p_day bigint,p_level text,p_action text,p_cell int,p_attempt uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.daily_player(); a game_v23.arcade_daily_mine_attempt%rowtype; board smallint[];
begin
  if p_day is null or p_day<0 or coalesce(p_level,'') not in ('basic','advanced')
     or coalesce(p_action,'') not in ('reveal','restart')
     or (p_action='reveal' and (p_cell is null or p_cell not between 0 and 80)) then
    raise exception 'DAILY_BAD_REQUEST';
  end if;
  if exists(select 1 from game_v23.arcade_daily_completion where uid=u and day=p_day and game='mines' and level=p_level) then
    return game_v23.daily_snapshot(u,p_day,'mines',p_level);
  end if;
  if p_day<>game_v23.day_now() then raise exception 'DAILY_DAY_CHANGED'; end if;

  select * into a from game_v23.arcade_daily_mine_attempt where uid=u and day=p_day and level=p_level for update;
  if not found then
    if p_action<>'reveal' or p_cell<>40 or p_attempt is not null then raise exception 'DAILY_MINE_START'; end if;
    perform game_v23.prepare_daily_mines(p_day,p_level);
    insert into game_v23.arcade_daily_mine_attempt(uid,day,level) values(u,p_day,p_level) on conflict do nothing;
    select * into a from game_v23.arcade_daily_mine_attempt where uid=u and day=p_day and level=p_level for update;
  end if;
  if p_action='restart' then
    if a.hit is null or a.id is distinct from p_attempt then return game_v23.daily_snapshot(u,p_day,'mines',p_level); end if;
    a.id:=gen_random_uuid(); a.opened:='{}'; a.hit:=null; p_cell:=40;
  elsif a.hit is not null or p_cell=any(a.opened) or
    (a.id is distinct from p_attempt and not (cardinality(a.opened)=0 and p_cell=40 and p_attempt is null)) then
    return game_v23.daily_snapshot(u,p_day,'mines',p_level);
  end if;

  select cells into board from game_v23.arcade_daily_mine_board where day=p_day and level=p_level;
  if board[p_cell+1]<0 then
    a.hit:=p_cell;
  else
    with recursive flood(cell) as (
      select p_cell
      union
      select n.cell from flood f cross join lateral game_v23.daily_neighbors(f.cell) as n(cell) where board[f.cell+1]=0
    )
    select array(select distinct id from unnest(a.opened||array(select cell::smallint from flood)) as ids(id) order by id)
      into a.opened;
  end if;
  update game_v23.arcade_daily_mine_attempt set id=a.id,opened=a.opened,hit=a.hit where uid=u and day=p_day and level=p_level;
  if cardinality(a.opened)=81-game_v23.daily_mine_count(p_level) then
    insert into game_v23.arcade_daily_completion(uid,day,game,level)
      values(u,p_day,'mines',p_level) on conflict do nothing;
  end if;
  return game_v23.daily_snapshot(u,p_day,'mines',p_level);
end$$;

create function public.ce44_daily_history(p_before bigint default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=game_v23.daily_player(); history jsonb;
begin
  with days as (
    select distinct day from game_v23.arcade_daily_completion where uid=u and (p_before is null or day<p_before) order by day desc limit 9
  ), page as (select day from days order by day desc limit 8)
  select jsonb_build_object('before',case when (select count(*) from days)>8 then (select min(day) from page) end,
    'items',coalesce((select jsonb_agg(jsonb_build_object('day',c.day,'game',c.game,'level',c.level,
      'code',game_v23.daily_code(c.day,c.game,c.level),'completed_at',c.completed_at) order by c.day desc,c.completed_at desc,c.game,c.level)
      from game_v23.arcade_daily_completion c join page p on p.day=c.day where c.uid=u),'[]'::jsonb)) into history;
  return history;
end$$;

revoke all on function game_v23.daily_player(),game_v23.daily_code(bigint,text,text),game_v23.daily_sudoku_lines(text),
  game_v23.daily_sudoku(bigint,text),game_v23.daily_neighbors(int),game_v23.daily_mine_count(text),
  game_v23.prepare_daily_mines(bigint,text),game_v23.daily_snapshot(uuid,bigint,text,text) from public,anon,authenticated;
revoke all on function public.ce44_daily_state(text,text),public.ce44_daily_sudoku(bigint,text,text),
  public.ce44_daily_mines(bigint,text,text,int,uuid),public.ce44_daily_history(bigint) from public,anon,authenticated;
grant execute on function public.ce44_daily_state(text,text),public.ce44_daily_sudoku(bigint,text,text),
  public.ce44_daily_mines(bigint,text,text,int,uuid),public.ce44_daily_history(bigint) to authenticated;
notify pgrst,'reload schema';
commit;
