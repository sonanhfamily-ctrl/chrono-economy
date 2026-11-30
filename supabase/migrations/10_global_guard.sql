begin;
create or replace function game_v23.global_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare w text:=game_v23.player_wallet(u); code text:=p->>'code'; n int; px bigint; gross bigint; fee bigint; asset game_v23.global_assets%rowtype; holding game_v23.global_holdings%rowtype; l game_v23.listings%rowtype; orig text; dest text; sku text:=p->>'sku'; ref bigint; pol game_v23.global_policy%rowtype;
begin
 if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
 select * into pol from game_v23.global_policy where id=1;
 case a
 when 'global_buy' then
  n:=game_v23.num(p,'qty',1,100); px:=game_v23.num(p,'price',1,10000000);
  select * into asset from game_v23.global_assets ga where ga.code=global_action.code; if not found or asset.price<>px then raise exception 'PRICE_CHANGED'; end if;
  if asset.float_qty<n then raise exception 'MARKET_INVENTORY'; end if;
  gross:=px*n; fee:=greatest(1,(gross+99)/100);
  perform game_v23.money(w,'global_market',gross,'investment_buy',u); perform game_v23.money(w,'treasury',fee,'investment_fee',u);
  insert into game_v23.global_holdings(uid,code,qty,cost) values(u,code,n,gross) on conflict on constraint global_holdings_pkey do update set qty=game_v23.global_holdings.qty+excluded.qty,cost=game_v23.global_holdings.cost+excluded.cost;
  update game_v23.global_assets ga set float_qty=float_qty-n where ga.code=global_action.code;
  insert into game_v23.global_trades(uid,code,side,qty,price,fee) values(u,code,'buy',n,px,fee);
 when 'global_sell' then
  n:=game_v23.num(p,'qty',1,100); px:=game_v23.num(p,'price',1,10000000);
  select * into asset from game_v23.global_assets ga where ga.code=global_action.code; if not found or asset.price<>px then raise exception 'PRICE_CHANGED'; end if;
  select * into holding from game_v23.global_holdings h where h.uid=u and h.code=global_action.code;
  if not found or holding.qty<n then raise exception 'INSUFFICIENT_HOLDINGS'; end if;
  gross:=px*n; fee:=greatest(1,(gross+99)/100);
  if (select balance from game_v23.wallets where id='global_market')<gross then raise exception 'MARKET_LIQUIDITY'; end if;
  perform game_v23.money('global_market',w,gross-fee,'investment_sell',u); perform game_v23.money('global_market','treasury',fee,'investment_fee',u);
  update game_v23.global_holdings h set qty=h.qty-n,cost=case when h.qty=n then 0 else h.cost-(h.cost*n/h.qty) end where h.uid=u and h.code=global_action.code;
  update game_v23.global_assets ga set float_qty=float_qty+n where ga.code=global_action.code;
  insert into game_v23.global_trades(uid,code,side,qty,price,fee) values(u,code,'sell',n,px,fee);
 when 'global_ship' then
  n:=game_v23.num(p,'qty',1,100); px:=game_v23.num(p,'price',1,10000000);
  select li.* into l from game_v23.listings li where li.id=(p->>'listing')::uuid and li.status='open' and li.remaining>=n; if not found or l.price<>px then raise exception 'PRICE_CHANGED'; end if;
  select coalesce(m.city,'hanoi') into orig from game_v23.companies c left join game_v23.city_members m on m.uid=c.owner where c.id=l.company;
  select coalesce((select city from game_v23.city_members where uid=u),'hanoi') into dest;
  if orig=dest then raise exception 'SAME_CITY_USE_MARKET'; end if;
  gross:=px*n; fee:=greatest(1,(gross*pol.shipping_bps+9999)/10000);
  if game_v23.num(p,'shipping',1,10000000)<>fee then raise exception 'SHIPPING_CHANGED'; end if;
  perform game_v23.money(w,'city:'||dest,fee,'intercity_shipping',u); perform game_v23.buy_listing(w,l.id,n,u);
  insert into game_v23.global_routes(uid,listing,origin,destination,sku,qty,gross,shipping) values(u,l.id,orig,dest,l.sku,n,gross,fee);
 when 'global_store_buy' then
  n:=game_v23.num(p,'qty',1,10); px:=game_v23.num(p,'price',1,10000000);
  select ceil(reference*1.25)::bigint into ref from game_v23.products pr where pr.sku=global_action.sku and not raw;
  if ref is null or px<>ref then raise exception 'PRICE_CHANGED'; end if;
  update game_v23.global_store gs set qty=gs.qty-n where gs.sku=global_action.sku and gs.qty>=n; if not found then raise exception 'STORE_EMPTY'; end if;
  perform game_v23.money(w,'npc_factory',n*px,'npc_store_sale',u); perform game_v23.stock_add(w,sku,n);
 else raise exception 'UNKNOWN_GLOBAL_ACTION';
 end case; return jsonb_build_object('ok',true);
end$$;
create or replace function game_v23.global_tick() returns jsonb language plpgsql set search_path='' as $$
declare d bigint:=game_v23.day_now(); lastd bigint; dy bigint; phase text; unmet int; bps int; ev record; ar record; rr record; player record; gain bigint; source_funds bigint; units int; event_id bigint; sect text; effect int; r int;
begin
 perform game_v23.lock_world(); if (select paused from game_v23.world where id=1) then return '{"paused":true}'::jsonb; end if;
 select coalesce(max(day),d-1) into lastd from game_v23.global_ticks;
 for dy in select generate_series(lastd+1,least(d,lastd+3)) loop
  select coalesce((select ds.unmet from game_v23.daily_stats ds where ds.day<=dy order by ds.day desc limit 1),7) into unmet;
  phase:=case when unmet>=10 then 'shortage' when unmet<=3 then 'expansion' else 'stable' end;
  update game_v23.global_policy set phase=global_tick.phase,saving_bps=case global_tick.phase when 'shortage' then 20 when 'expansion' then 5 else 10 end,loan_fee_bps=case global_tick.phase when 'shortage' then 200 when 'expansion' then 75 else 100 end,shipping_bps=case global_tick.phase when 'shortage' then 300 else 200 end,updated_at=now() where id=1;
  -- Generate a delayed two-stage causal chain once every 3 game days.
  if dy%3=0 then
   r:=floor(random()*3)::int; sect:=(array['food','wood','tech'])[r+1]; effect:=case when random()<.5 then -400 else 400 end;
   insert into game_v23.global_events(reveal_day,signal,title,description,sector,impact_bps) values(dy+1,'Tín hiệu biến động chuỗi cung ứng','Biến động ngành '||sect,'Cú sốc mô phỏng làm thay đổi giá nhóm ngành.',sect,effect) returning id into event_id;
   insert into game_v23.global_events(parent_id,reveal_day,signal,title,description,sector,impact_bps) values(event_id,dy+2,'Tín hiệu lan truyền nhu cầu','Hiệu ứng lan truyền','Tác động tiếp theo lên chỉ số chung.','index',effect/2);
  end if;
  update game_v23.global_events set revealed=true where reveal_day<=dy and not revealed;
  for ar in select * from game_v23.global_assets loop
   select coalesce(sum(impact_bps),0)::int into bps from game_v23.global_events where revealed and reveal_day=dy and sector=ar.sector;
   bps:=greatest(-600,least(600,bps+case global_tick.phase when 'shortage' then -75 when 'expansion' then 75 else 0 end+floor(random()*201)::int-100));
   update game_v23.global_assets set previous=price,price=greatest(base_price/2,least(base_price*3,round(price*(10000+bps)::numeric/10000)::bigint)) where code=ar.code;
   insert into game_v23.global_history select dy,ga.code,ga.price from game_v23.global_assets ga where ga.code=ar.code;
  end loop;
  -- Pay capped daily savings yield from the bank, no balance creation.
  for player in select p.uid,w.balance from game_v23.players p join game_v23.wallets w on w.id='s:'||p.uid where w.balance>0 order by p.uid loop
   select least(2000,player.balance*saving_bps/10000) into gain from game_v23.global_policy where id=1;
   select balance into source_funds from game_v23.wallets where id='bank'; gain:=least(gain,source_funds);
   insert into game_v23.global_interest values(player.uid,dy,gain);
   if gain>0 then perform game_v23.money('bank','s:'||player.uid,gain,'savings_interest',player.uid); end if;
  end loop;
  -- Rule-based NPC factory: replenish only when stock is low; uses real raw stock and cash.
  for rr in select r.*,s.qty,s.max_qty from game_v23.recipes r join game_v23.global_store s on s.sku=r.output loop
   if rr.qty<rr.max_qty/2 then
    units:=least(5,(rr.max_qty-rr.qty)/rr.out_qty);
    select reference*rr.in_qty*units into gain from game_v23.products where sku=rr.input;
    if units>0 and coalesce((select qty from game_v23.stock where wallet='supplier' and sku=rr.input),0)>=rr.in_qty*units and (select balance from game_v23.wallets where id='npc_factory')>=gain+rr.cost*units then
     perform game_v23.stock_add('supplier',rr.input,-rr.in_qty*units); perform game_v23.money('npc_factory','supplier',gain,'npc_raw_purchase'); perform game_v23.money('npc_factory','utility',rr.cost*units,'npc_production');
     update game_v23.global_store set qty=qty+rr.out_qty*units where sku=rr.output;
    end if;
   end if;
  end loop;
  insert into game_v23.global_ticks values(dy,phase,now());
 end loop;
 return jsonb_build_object('day',d,'last_processed',(select max(day) from game_v23.global_ticks));
end$$;
commit;