begin;
select game_v23.lock_world();

create table game_v23.caro_room(
 id uuid primary key default gen_random_uuid(),
 code text not null unique,
 host uuid not null references game_v23.players,
 guest uuid references game_v23.players,
 board smallint[] not null default array_fill(0::smallint,array[225]),
 moves int not null default 0 check(moves between 0 and 225),
 outcome int check(outcome between 0 and 2),
 expires timestamptz not null default now()+interval '3 hours',
 check(guest is null or guest<>host)
);
create index caro_host_open on game_v23.caro_room(host,expires) where outcome is null;
create table game_v23.caro_bonus(
 uid uuid not null references game_v23.players,
 game_day bigint not null,
 primary key(uid,game_day)
);
alter table game_v23.caro_room enable row level security;
alter table game_v23.caro_bonus enable row level security;
revoke all on game_v23.caro_room,game_v23.caro_bonus from public,anon,authenticated;

create function game_v23.caro_win(b smallint[], i int, side int) returns boolean
language plpgsql immutable set search_path='' as $$
declare dx int; dy int; step int; x int; y int; n int; axis int[];
begin
 foreach axis slice 1 in array array[[1,0],[0,1],[1,1],[-1,1]] loop
  dx:=axis[1]; dy:=axis[2]; n:=1;
  foreach step in array array[-1,1] loop
   x:=(i-1)%15+dx*step; y:=(i-1)/15+dy*step;
   while x between 0 and 14 and y between 0 and 14 and b[y*15+x+1]=side loop
    n:=n+1; x:=x+dx*step; y:=y+dy*step;
   end loop;
  end loop;
  if n>=5 then return true; end if;
 end loop;
 return false;
end$$;

create function game_v23.caro_action(u uuid,a text,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare r game_v23.caro_room%rowtype; k text:=upper(trim(p->>'code')); side int; i int; rev int; who uuid;
begin
 if not exists(select 1 from game_v23.players where uid=u) then raise exception 'Hãy tạo nhân vật trước.'; end if;
 if a='caro_create' then
  if (select count(*) from game_v23.caro_room where host=u and outcome is null and expires>now())>=3
  then raise exception 'Bạn đã có 3 bàn mở. Hãy hủy một bàn rồi thử lại.'; end if;
  insert into game_v23.caro_room(code,host) values(upper(left(replace(gen_random_uuid()::text,'-',''),10)),u) returning * into r;
  return jsonb_build_object('code',r.code);
 end if;
 if k is null or k!~'^[0-9A-F]{10}$' then raise exception 'Mã bàn cần đủ 10 ký tự.'; end if;
 select * into r from game_v23.caro_room where code=k for update;
 if not found or r.expires<=now() then raise exception 'Bàn không tồn tại hoặc đã hết hạn.'; end if;
 if a='caro_join' then
  if u=r.host or u=r.guest then return jsonb_build_object('code',k); end if;
  if r.guest is not null or r.outcome is not null then raise exception 'Bàn đã đủ người hoặc đã đóng.'; end if;
  update game_v23.caro_room set guest=u where id=r.id;
  return jsonb_build_object('code',k);
 end if;
 if u<>r.host and u is distinct from r.guest then raise exception 'Bạn chưa tham gia bàn này.'; end if;
 if r.outcome is not null then raise exception 'Ván đã kết thúc.'; end if;
 side:=case when u=r.host then 1 else 2 end;
 if a='caro_leave' then
  update game_v23.caro_room set outcome=case when r.guest is null then 0 else 3-side end where id=r.id;
  return jsonb_build_object('code',k);
 end if;
 if r.guest is null then raise exception 'Đang chờ người thứ hai.'; end if;
 i:=game_v23.num(p,'cell',0,224)+1;
 rev:=game_v23.num(p,'moves',0,224);
 if rev<>r.moves or side<>r.moves%2+1 then raise exception 'Bàn đã đổi lượt. Hãy chờ đồng bộ.'; end if;
 if r.board[i]<>0 then raise exception 'Ô này đã có quân.'; end if;
 r.board[i]:=side; r.moves:=r.moves+1;
 if game_v23.caro_win(r.board,i,side) then r.outcome:=side;
 elsif r.moves=225 then r.outcome:=0;
 end if;
 update game_v23.caro_room set board=r.board,moves=r.moves,outcome=r.outcome where id=r.id;
 if r.outcome is not null then
  foreach who in array array[r.host,r.guest] loop
   insert into game_v23.caro_bonus values(who,game_v23.day_now()) on conflict do nothing;
   if found then
    perform game_v23.refresh_life(who);
    update game_v23.life set fun=least(100,fun+8),social=least(100,social+4) where uid=who;
   end if;
  end loop;
 end if;
 return jsonb_build_object('code',k);
end$$;

create function public.ce37_caro_state(p_code text) returns jsonb
language plpgsql security definer set search_path='' stable as $$
declare u uuid:=game_v23.actor(); r game_v23.caro_room%rowtype;
begin
 select * into r from game_v23.caro_room where code=upper(trim(p_code)) and (host=u or guest=u);
 if not found then return null; end if;
 return jsonb_build_object('code',r.code,'board',r.board,'moves',r.moves,'outcome',r.outcome,
   'ready',r.guest is not null,'side',case when u=r.host then 1 else 2 end,
   'expired',r.expires<=now());
end$$;
revoke all on function game_v23.caro_win(smallint[],int,int),game_v23.caro_action(uuid,text,jsonb) from public,anon,authenticated;
revoke all on function public.ce37_caro_state(text) from public,anon,authenticated;
grant execute on function public.ce37_caro_state(text) to authenticated;

create or replace function game_v23.extra_action(u uuid,a text,p jsonb) returns jsonb
language plpgsql set search_path='' as $$begin
 if a in ('caro_create','caro_join','caro_move','caro_leave') then return game_v23.caro_action(u,a,p); end if;
 if a='career_task' then return game_v23.finish_career_task(u,p); end if;
 if a='vn_buy' then return game_v23.vn_buy(u,p); end if;
 return game_v23.extra_action_v27(u,a,p);
end$$;
notify pgrst,'reload schema';
commit;
