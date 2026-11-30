begin;
create table game_v23.products(sku text primary key, name text not null, base bigint not null check(base>0), reference bigint not null check(reference>0), raw boolean not null);
insert into game_v23.products values ('grain','Nông sản',500,500,true),('meal','Suất ăn',900,900,false),('material','Vật liệu',800,800,true),('furniture','Nội thất',3000,3000,false),('component','Linh kiện',1000,1000,true),('device','Thiết bị',5500,5500,false);
create table game_v23.recipes(sector text primary key, input text not null references game_v23.products, in_qty int not null, output text not null references game_v23.products, out_qty int not null, hours int not null, cost bigint not null);
insert into game_v23.recipes values ('food','grain',2,'meal',2,2,200),('wood','material',2,'furniture',1,4,400),('tech','component',3,'device',1,6,600);
create table game_v23.stock(wallet text references game_v23.wallets, sku text references game_v23.products, qty bigint not null check(qty between 0 and 1000000), primary key(wallet,sku));
insert into game_v23.stock values ('supplier','grain',500),('supplier','material',500),('supplier','component',500);
create table game_v23.batches(id uuid primary key default gen_random_uuid(), company uuid not null references game_v23.companies, sku text not null references game_v23.products, qty int not null check(qty>0), ends timestamptz not null, done boolean not null default false);
create index batches_due on game_v23.batches(ends) where not done;
create table game_v23.listings(id uuid primary key default gen_random_uuid(), company uuid not null references game_v23.companies, sku text not null references game_v23.products, remaining int not null check(remaining>=0), price bigint not null check(price>0), status text not null default 'open' check(status in ('open','sold','cancelled')), created_at timestamptz not null default now());
create index listings_open on game_v23.listings(sku,price,created_at) where status='open';
create table game_v23.sales(id bigint generated always as identity primary key, listing uuid not null references game_v23.listings, buyer text not null references game_v23.wallets, sku text not null, qty int not null, gross bigint not null, fee bigint not null, created_at timestamptz not null default now());
create table game_v23.npcs(id int primary key, name text not null, sector text not null, preference text not null references game_v23.products);
insert into game_v23.npcs values (1,'Lan Anh','food','meal'),(2,'Minh Tú','food','meal'),(3,'Thu Hà','wood','furniture'),(4,'Đức Tín','wood','furniture'),(5,'Quang Huy','tech','device'),(6,'Bảo Ngọc','tech','device'),(7,'Mai Linh','tech','device'),(8,'Thanh Sơn','finance','meal'),(9,'Khánh Vy','finance','meal'),(10,'Hoài An','education','furniture'),(11,'Hải Nam','education','meal'),(12,'Trúc Mai','health','meal'),(13,'Gia Bảo','service','meal'),(14,'Phương Thảo','service','device');
insert into game_v23.wallets(id) select 'n:'||id from game_v23.npcs;
select game_v23.money('treasury','n:'||id,10000,'npc_seed') from game_v23.npcs;
create table game_v23.daily_ticks(day bigint primary key, completed_at timestamptz not null default now());
create table game_v23.daily_stats(day bigint primary key, units bigint not null, gross bigint not null, fees bigint not null, unmet int not null);
create function game_v23.stock_add(w text,s text,n bigint) returns void language plpgsql set search_path='' as $$begin
 if n>0 then insert into game_v23.stock(wallet,sku,qty) values(w,s,n) on conflict(wallet,sku) do update set qty=game_v23.stock.qty+excluded.qty;
 elsif n<0 then update game_v23.stock set qty=qty+n where wallet=w and sku=s and qty>=-n; if not found then raise exception 'INSUFFICIENT_STOCK'; end if;
 else raise exception 'INVALID_QUANTITY'; end if; end$$;
create function game_v23.owned_company(u uuid,p jsonb) returns uuid language plpgsql set search_path='' as $$declare c uuid:=(p->>'company')::uuid; begin if not exists(select 1 from game_v23.companies where id=c and owner=u) then raise exception 'NOT_OWNER'; end if; return c; end$$;
create function game_v23.finish_batch(b uuid) returns void language plpgsql set search_path='' as $$declare rowb game_v23.batches%rowtype; begin select * into rowb from game_v23.batches where id=b and not done; if not found then raise exception 'BATCH_UNAVAILABLE'; end if; if rowb.ends>now() then raise exception 'TOO_EARLY'; end if; perform game_v23.stock_add(game_v23.company_wallet(rowb.company),rowb.sku,rowb.qty); update game_v23.batches set done=true where id=b; end$$;
create function game_v23.buy_listing(buyer_wallet text,lid uuid,n int,u uuid default null) returns void language plpgsql set search_path='' as $$declare l game_v23.listings%rowtype; gross bigint; fee bigint; seller text; begin
 select * into l from game_v23.listings where id=lid and status='open' and remaining>=n; if not found or n is null or n<=0 then raise exception 'LISTING_UNAVAILABLE'; end if;
 if u is not null and exists(select 1 from game_v23.companies where id=l.company and owner=u) then raise exception 'SELF_TRADE'; end if;
 gross:=l.price*n; fee:=gross*2/100; seller:=game_v23.company_wallet(l.company);
 perform game_v23.money(buyer_wallet,seller,gross-fee,'goods_sale',u); if fee>0 then perform game_v23.money(buyer_wallet,'treasury',fee,'market_fee',u); end if;
 if u is not null then perform game_v23.stock_add(buyer_wallet,l.sku,n); end if;
 update game_v23.listings set remaining=remaining-n,status=case when remaining=n then 'sold' else 'open' end where id=lid;
 insert into game_v23.sales(listing,buyer,sku,qty,gross,fee) values(lid,buyer_wallet,l.sku,n,gross,fee);
end$$;
create function game_v23.production_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$declare c uuid; w text; s text; n bigint; price bigint; ref bigint; r game_v23.recipes%rowtype; b uuid; l game_v23.listings%rowtype; begin
 case a
 when 'buy_raw' then c:=game_v23.owned_company(u,p); w:=game_v23.company_wallet(c); s:=p->>'sku'; n:=game_v23.num(p,'qty',1,100); select reference into price from game_v23.products where sku=s and raw; if not found then raise exception 'UNKNOWN_RAW'; end if; perform game_v23.stock_add('supplier',s,-n); perform game_v23.money(w,'supplier',n*price,a,u); perform game_v23.stock_add(w,s,n);
 when 'produce' then c:=game_v23.owned_company(u,p); w:=game_v23.company_wallet(c); n:=game_v23.num(p,'batches',1,20); select rr.* into r from game_v23.recipes rr join game_v23.companies co on co.sector=rr.sector where co.id=c; if not found then raise exception 'NO_RECIPE'; end if; if (select count(*) from game_v23.batches where company=c and not done)>=3 then raise exception 'CAPACITY_LIMIT'; end if; perform game_v23.stock_add(w,r.input,-n*r.in_qty); perform game_v23.money(w,'utility',n*r.cost,a,u); insert into game_v23.batches(company,sku,qty,ends) values(c,r.output,n*r.out_qty,now()+r.hours*interval '20 minutes') returning id into b; return jsonb_build_object('batch_id',b);
 when 'claim_batch' then b:=(p->>'batch')::uuid; if not exists(select 1 from game_v23.batches b2 join game_v23.companies c2 on c2.id=b2.company where b2.id=b and c2.owner=u) then raise exception 'NOT_OWNER'; end if; perform game_v23.finish_batch(b);
 when 'list_goods' then c:=game_v23.owned_company(u,p); s:=p->>'sku'; n:=game_v23.num(p,'qty',1,1000); price:=game_v23.num(p,'price',1,1000000); select reference into ref from game_v23.products where sku=s and not raw; if not found or price<ref/2 or price>ref*2 then raise exception 'PRICE_BAND'; end if; if (select count(*) from game_v23.listings where company=c and status='open')>=20 then raise exception 'LISTING_LIMIT'; end if; perform game_v23.stock_add(game_v23.company_wallet(c),s,-n); insert into game_v23.listings(company,sku,remaining,price) values(c,s,n,price) returning id into b; return jsonb_build_object('listing_id',b);
 when 'cancel_listing' then b:=(p->>'listing')::uuid; select l2.* into l from game_v23.listings l2 join game_v23.companies co on co.id=l2.company where l2.id=b and co.owner=u and l2.status='open'; if not found then raise exception 'LISTING_UNAVAILABLE'; end if; perform game_v23.stock_add(game_v23.company_wallet(l.company),l.sku,l.remaining); update game_v23.listings set remaining=0,status='cancelled' where id=b;
 when 'buy_goods' then n:=game_v23.num(p,'qty',1,100); b:=(p->>'listing')::uuid; price:=game_v23.num(p,'price',1,1000000); if not exists(select 1 from game_v23.listings where id=b and status='open' and listings.price=game_v23.num(p,'price',1,1000000)) then raise exception 'PRICE_CHANGED'; end if; perform game_v23.buy_listing(game_v23.player_wallet(u),b,n::int,u);
 else raise exception 'FEATURE_UNAVAILABLE'; end case; return jsonb_build_object('ok',true); end$$;
create function game_v23.production_state(u uuid) returns jsonb language sql set search_path='' as $$select jsonb_build_object(
 'products',coalesce((select jsonb_agg(to_jsonb(p)||jsonb_build_object('supplier_qty',coalesce(s.qty,0))) from game_v23.products p left join game_v23.stock s on s.wallet='supplier' and s.sku=p.sku),'[]'::jsonb),
 'recipes',(select jsonb_agg(to_jsonb(r)) from game_v23.recipes r),
 'inventory',coalesce((select jsonb_agg(to_jsonb(s)) from game_v23.stock s where wallet=game_v23.player_wallet(u) or wallet in (select game_v23.company_wallet(id) from game_v23.companies where owner=u)),'[]'::jsonb),
 'batches',coalesce((select jsonb_agg(to_jsonb(b)) from (select b2.* from game_v23.batches b2 join game_v23.companies c on c.id=b2.company where c.owner=u order by b2.ends desc limit 50)b),'[]'::jsonb),
 'listings',coalesce((select jsonb_agg(to_jsonb(l)) from (select l2.*,c.name company_name,c.owner=u mine from game_v23.listings l2 join game_v23.companies c on c.id=l2.company where l2.status='open' order by l2.price,l2.created_at limit 200)l),'[]'::jsonb),
 'npcs',(select jsonb_agg(to_jsonb(n)) from game_v23.npcs n),
 'stats',coalesce((select jsonb_agg(to_jsonb(s)) from (select * from game_v23.daily_stats order by day desc limit 30)s),'[]'::jsonb),
 'sales_today',coalesce((select sum(gross) from game_v23.sales where created_at>=now()-interval '8 hours'),0))$$;
create or replace function game_v23.extra_action(u uuid,a text,p jsonb) returns jsonb language sql set search_path='' as $$select game_v23.production_action(u,a,p)$$;
create or replace function game_v23.extra_state(u uuid) returns jsonb language sql set search_path='' as $$select game_v23.production_state(u)$$;
create function game_v23.tick() returns jsonb language plpgsql set search_path='' as $$declare d bigint; lastd bigint; dayn bigint; n record; l record; b record; unmet int; units bigint; turnover bigint; fees bigint; budget bigint; season int; product record; supply bigint; want bigint; begin
 perform game_v23.lock_world(); if (select paused from game_v23.world where id=1) then return '{"paused":true}'::jsonb; end if;
 for b in select id from game_v23.batches where not done and ends<=now() order by ends limit 100 loop perform game_v23.finish_batch(b.id); end loop;
 select floor(greatest(0,extract(epoch from now()-epoch))/28800)::bigint into d from game_v23.world where id=1;
 select coalesce(max(day),d-1) into lastd from game_v23.daily_ticks;
 if d-lastd>0 then for dayn in select generate_series(lastd+1,least(d,lastd+3)) loop
  insert into game_v23.daily_ticks(day) values(dayn); unmet:=0; units:=0; turnover:=0; fees:=0; season:=1+(dayn/30)%4;
  update game_v23.stock set qty=least(500,qty+50) where wallet='supplier';
  for n in select * from game_v23.npcs order by id loop
   budget:=case when season=2 and n.preference='meal' then 2000 when season=4 and n.preference='furniture' then 6000 else 3500 end;
   if (select balance from game_v23.wallets where id='treasury')>=1000 then perform game_v23.money('treasury','n:'||n.id,1000,'npc_civic_service'); end if;
   select li.* into l from game_v23.listings li where status='open' and sku=n.preference and price<=least(budget,(select balance from game_v23.wallets where id='n:'||n.id)) order by price,created_at,id limit 1;
   if found then perform game_v23.buy_listing('n:'||n.id,l.id,1); units:=units+1; turnover:=turnover+l.price; fees:=fees+l.price*2/100; else unmet:=unmet+1; end if;
  end loop;
  for product in select * from game_v23.products where not raw loop
   select coalesce(sum(remaining),0) into supply from game_v23.listings where sku=product.sku and status='open'; select count(*) into want from game_v23.npcs where preference=product.sku;
   update game_v23.products set reference=greatest(base/2,least(base*2,round(reference*(1+0.05*(want-supply)::numeric/greatest(want+supply,1)))::bigint)) where sku=product.sku;
  end loop;
  insert into game_v23.daily_stats values(dayn,units,turnover,fees,unmet);
 end loop; end if;
 return jsonb_build_object('day',d,'last_processed',(select max(day) from game_v23.daily_ticks)); end$$;
update game_v23.world set stage='2.3b';
revoke all on all tables in schema game_v23 from public,anon,authenticated;
revoke all on all functions in schema game_v23 from public,anon,authenticated;
revoke all on all sequences in schema game_v23 from public,anon,authenticated;
do $$declare r record; begin for r in select tablename from pg_tables where schemaname='game_v23' loop execute format('alter table game_v23.%I enable row level security',r.tablename); end loop; end$$;
commit;