begin;
create schema if not exists game_v23;
revoke all on schema game_v23 from public, anon, authenticated;
create table game_v23.wallets(id text primary key, opening bigint not null default 0 check(opening>=0), balance bigint not null default 0 check(balance>=0));
insert into game_v23.wallets values ('onboarding',100000000,100000000),('bank',100000000,100000000),('treasury',20000000,20000000),('supplier',0,0),('utility',0,0),('escrow',0,0);
create table game_v23.players(uid uuid primary key, name text not null check(length(name) between 2 and 40), created_at timestamptz not null default now(), debt bigint not null default 0 check(debt between 0 and 150000));
create table game_v23.journal(id bigint generated always as identity primary key, sender text not null references game_v23.wallets, receiver text not null references game_v23.wallets, amount bigint not null check(amount>0), reason text not null, actor uuid, created_at timestamptz not null default now(), check(sender<>receiver));
create view game_v23.postings as select id journal_id,sender wallet_id,-amount delta from game_v23.journal union all select id,receiver,amount from game_v23.journal;
create table game_v23.requests(uid uuid not null, request_id uuid not null, action text not null, payload jsonb not null, response jsonb not null, created_at timestamptz not null default now(), primary key(uid,request_id));
create index requests_rate on game_v23.requests(uid,created_at);
create table game_v23.companies(id uuid primary key default gen_random_uuid(), owner uuid not null references game_v23.players, name text not null check(length(name) between 2 and 40), sector text not null check(sector in ('food','wood','tech')), wage bigint not null check(wage between 1000 and 3500), hiring boolean not null default true);
create table game_v23.contracts(id uuid primary key default gen_random_uuid(), worker uuid not null references game_v23.players, company uuid not null references game_v23.companies, active boolean not null default true);
create unique index one_contract on game_v23.contracts(worker) where active;
create table game_v23.shifts(id uuid primary key default gen_random_uuid(), contract uuid not null references game_v23.contracts, worker uuid not null references game_v23.players, company uuid not null references game_v23.companies, started timestamptz not null default now(), ends timestamptz not null, gross bigint not null check(gross>0), done boolean not null default false);
create unique index one_shift on game_v23.shifts(worker) where not done;
create table game_v23.world(id int primary key check(id=1), epoch timestamptz not null, paused boolean not null default false, stage text not null);
insert into game_v23.world values(1,now(),false,'2.3a');
create function game_v23.lock_world() returns void language sql set search_path='' as $$select pg_catalog.pg_advisory_xact_lock(230023)$$;
create function game_v23.actor() returns uuid language plpgsql set search_path='' as $$declare u uuid:=auth.uid(); begin
 if u is null or not exists(select 1 from auth.users where id=u and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then raise exception 'AUTH_REQUIRED'; end if; return u; end$$;
create function game_v23.money(a text,b text,n bigint,r text,u uuid default null) returns void language plpgsql set search_path='' as $$begin
 if a is null or b is null or a=b or n is null or n<=0 then raise exception 'INVALID_TRANSFER'; end if;
 update game_v23.wallets set balance=balance-n where id=a and balance>=n; if not found then raise exception 'INSUFFICIENT_FUNDS'; end if;
 update game_v23.wallets set balance=balance+n where id=b; if not found then raise exception 'WALLET_NOT_FOUND'; end if;
 insert into game_v23.journal(sender,receiver,amount,reason,actor) values(a,b,n,r,u);
end$$;
create function game_v23.num(p jsonb,k text,lo bigint,hi bigint) returns bigint language plpgsql immutable set search_path='' as $$declare v bigint; begin
 if jsonb_typeof(p->k) is distinct from 'number' or (p->>k) !~ '^[0-9]+$' then raise exception 'INVALID_NUMBER: %',k; end if;
 v:=(p->>k)::bigint; if v<lo or v>hi then raise exception 'OUT_OF_RANGE: %',k; end if; return v; end$$;
create function game_v23.label(p jsonb,k text) returns text language plpgsql immutable set search_path='' as $$declare s text:=btrim(p->>k); begin if s is null or length(s) not between 2 and 40 or jsonb_typeof(p->k) is distinct from 'string' then raise exception 'INVALID_NAME'; end if; return s; end$$;
create function game_v23.player_wallet(u uuid) returns text language sql immutable set search_path='' as $$select 'p:'||u::text$$;
create function game_v23.company_wallet(u uuid) returns text language sql immutable set search_path='' as $$select 'c:'||u::text$$;
create function game_v23.extra_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$begin raise exception 'FEATURE_UNAVAILABLE'; end$$;
create function game_v23.extra_state(u uuid) returns jsonb language sql set search_path='' as $$select '{}'::jsonb$$;
create function game_v23.core_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$declare w text:=game_v23.player_wallet(u); c uuid; s uuid; n bigint; fee bigint; co game_v23.companies%rowtype; ct game_v23.contracts%rowtype; sh game_v23.shifts%rowtype; begin
 if a='join' then
  if not exists(select 1 from game_v23.players where uid=u) then
   insert into game_v23.players(uid,name) values(u,game_v23.label(p,'name'));
   insert into game_v23.wallets(id) values(w),('s:'||u); perform game_v23.money('onboarding',w,50000,'welcome',u);
  end if; return jsonb_build_object('joined',true);
 end if;
 if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
 case a
 when 'deposit' then n:=game_v23.num(p,'amount',1,10000000); perform game_v23.money(w,'s:'||u,n,a,u);
 when 'withdraw' then n:=game_v23.num(p,'amount',1,10000000); perform game_v23.money('s:'||u,w,n,a,u);
 when 'borrow' then n:=game_v23.num(p,'amount',1,150000); update game_v23.players set debt=debt+n where uid=u and debt+n<=150000; if not found then raise exception 'CREDIT_LIMIT'; end if; perform game_v23.money('bank',w,n,a,u);
 when 'repay' then n:=game_v23.num(p,'amount',1,150000); update game_v23.players set debt=debt-n where uid=u and debt>=n; if not found then raise exception 'DEBT_LIMIT'; end if; perform game_v23.money(w,'bank',n,a,u);
 when 'create_company' then
  n:=game_v23.num(p,'capital',10000,10000000); if (select count(*) from game_v23.companies where owner=u)>=3 then raise exception 'COMPANY_LIMIT'; end if;
  insert into game_v23.companies(owner,name,sector,wage) values(u,game_v23.label(p,'name'),p->>'sector',game_v23.num(p,'wage',1000,3500)) returning id into c;
  insert into game_v23.wallets(id) values(game_v23.company_wallet(c)); perform game_v23.money(w,game_v23.company_wallet(c),n,a,u); return jsonb_build_object('company_id',c);
 when 'fund_company' then c:=(p->>'company')::uuid; if not exists(select 1 from game_v23.companies where id=c and owner=u) then raise exception 'NOT_OWNER'; end if; n:=game_v23.num(p,'amount',1,10000000); perform game_v23.money(w,game_v23.company_wallet(c),n,a,u);
 when 'withdraw_company' then c:=(p->>'company')::uuid; if not exists(select 1 from game_v23.companies where id=c and owner=u) then raise exception 'NOT_OWNER'; end if; n:=game_v23.num(p,'amount',1,10000000); perform game_v23.money(game_v23.company_wallet(c),w,n,'owner_draw',u);
 when 'apply_job' then c:=(p->>'company')::uuid; if not exists(select 1 from game_v23.companies where id=c and owner<>u and hiring) then raise exception 'JOB_UNAVAILABLE'; end if; insert into game_v23.contracts(worker,company) values(u,c);
 when 'resign' then if exists(select 1 from game_v23.shifts where worker=u and not done) then raise exception 'SHIFT_ACTIVE'; end if; update game_v23.contracts set active=false where worker=u and active;
 when 'start_shift' then select * into ct from game_v23.contracts where worker=u and active; if not found then raise exception 'NO_CONTRACT'; end if; select * into co from game_v23.companies where id=ct.company; n:=game_v23.num(p,'hours',1,4); insert into game_v23.shifts(contract,worker,company,ends,gross) values(ct.id,u,co.id,now()+n*interval '20 minutes',n*co.wage) returning id into s; perform game_v23.money(game_v23.company_wallet(co.id),'escrow',n*co.wage,'reserve_wage',u); return jsonb_build_object('shift_id',s);
 when 'claim_shift' then s:=(p->>'shift')::uuid; select * into sh from game_v23.shifts where id=s and worker=u and not done; if not found then raise exception 'SHIFT_UNAVAILABLE'; end if; if now()<sh.ends then raise exception 'TOO_EARLY'; end if; fee:=sh.gross/10; perform game_v23.money('escrow',w,sh.gross-fee,'salary',u); if fee>0 then perform game_v23.money('escrow','treasury',fee,'salary_tax',u); end if; update game_v23.shifts set done=true where id=s;
 else return game_v23.extra_action(u,a,p);
 end case; return jsonb_build_object('ok',true);
end$$;
create function public.ce23_action(p_request uuid,p_action text,p_payload jsonb default '{}'::jsonb) returns jsonb language plpgsql security definer set search_path='' as $$declare u uuid:=game_v23.actor(); old game_v23.requests%rowtype; result jsonb; begin
 if p_request is null or p_action is null or length(p_action)>60 or jsonb_typeof(p_payload) is distinct from 'object' or octet_length(p_payload::text)>10000 then raise exception 'INVALID_REQUEST'; end if;
 perform game_v23.lock_world(); select * into old from game_v23.requests where uid=u and request_id=p_request; if found then if old.action<>p_action or old.payload<>p_payload then raise exception 'REQUEST_CONFLICT'; end if; return old.response; end if;
 if (select paused from game_v23.world where id=1) then raise exception 'MAINTENANCE'; end if;
 if (select count(*) from game_v23.requests where uid=u and created_at>now()-interval '1 minute')>=30 then raise exception 'RATE_LIMIT'; end if;
 result:=game_v23.core_action(u,p_action,p_payload); insert into game_v23.requests(uid,request_id,action,payload,response) values(u,p_request,p_action,p_payload,result); return result;
end$$;
create function public.ce23_state() returns jsonb language plpgsql security definer set search_path='' as $$declare u uuid:=game_v23.actor(); w text:=game_v23.player_wallet(u); result jsonb; begin
 select jsonb_build_object('stage',stage,'paused',paused,'server_time',now(),'epoch',epoch,'game_day',floor(greatest(0,extract(epoch from now()-epoch))/28800)::bigint,'season',1+floor(greatest(0,extract(epoch from now()-epoch))/864000)::bigint%4) into result from game_v23.world where id=1;
 return result||jsonb_build_object('uid',u,'player',(select to_jsonb(p) from game_v23.players p where uid=u),'cash',(select balance from game_v23.wallets where id=w),'savings',(select balance from game_v23.wallets where id='s:'||u),'companies',coalesce((select jsonb_agg(to_jsonb(c)||jsonb_build_object('balance',case when c.owner=u then w2.balance else null end)) from (select * from game_v23.companies order by (owner=u) desc,id limit 200)c join game_v23.wallets w2 on w2.id=game_v23.company_wallet(c.id)),'[]'::jsonb),'contract',(select to_jsonb(c) from game_v23.contracts c where worker=u and active),'shift',(select to_jsonb(s) from game_v23.shifts s where worker=u and not done),'ledger',coalesce((select jsonb_agg(to_jsonb(j)) from (select id,amount,reason,created_at,case when receiver=w then amount else -amount end delta from game_v23.journal where sender=w or receiver=w order by id desc limit 20)j),'[]'::jsonb),'ranking',coalesce((select jsonb_agg(to_jsonb(r)) from (select p.name,w3.balance+w4.balance-p.debt liquid_net from game_v23.players p join game_v23.wallets w3 on w3.id=game_v23.player_wallet(p.uid) join game_v23.wallets w4 on w4.id='s:'||p.uid order by liquid_net desc limit 20)r),'[]'::jsonb))||game_v23.extra_state(u);
end$$;
revoke all on all tables in schema game_v23 from public,anon,authenticated;
revoke all on all sequences in schema game_v23 from public,anon,authenticated;
revoke all on all functions in schema game_v23 from public,anon,authenticated;
alter default privileges in schema game_v23 revoke execute on functions from public,anon,authenticated;
alter default privileges in schema game_v23 revoke all on tables from public,anon,authenticated;
do $$declare r record; begin for r in select tablename from pg_tables where schemaname='game_v23' loop execute format('alter table game_v23.%I enable row level security',r.tablename); end loop; end$$;
revoke all on function public.ce23_action(uuid,text,jsonb),public.ce23_state() from public,anon,authenticated;
grant execute on function public.ce23_action(uuid,text,jsonb),public.ce23_state() to authenticated;
notify pgrst,'reload schema';
commit;