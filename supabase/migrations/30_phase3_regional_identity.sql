begin;
select game_v23.lock_world();

-- ============================================================================
-- Phase 3 (V3.25) · Regional Identity, 10/10 Careers, Certificate Buffs,
-- Flexible Rest (Nap / Early Wake), Dong Son Passport & 34-Province Ranking.
-- Strictly preserves double-entry ledger balance (no unbacked money creation).
-- ============================================================================

-- 1. Regional economic perks for all 34 provinces (matching terrain identities)
create table game_v23.vn_region_perks (
  code text primary key references game_v23.vn_regions(code),
  terrain text not null check(terrain in ('metro','port','hills','works','plateau','delta')),
  workshop_bps int not null check(workshop_bps between 8500 and 12500),
  ship_discount_bps int not null check(ship_discount_bps between 0 and 6000),
  civic_bonus_bps int not null check(civic_bonus_bps between 0 and 3000),
  career_bonus_bps int not null check(career_bonus_bps between 0 and 3000)
);

insert into game_v23.vn_region_perks(code,terrain,workshop_bps,ship_discount_bps,civic_bonus_bps,career_bonus_bps) values
  ('hanoi','metro',11500,0,0,1500),
  ('hue','metro',11500,0,0,1500),
  ('saigon','metro',11500,0,0,1500),
  ('haiphong','port',11200,4500,0,0),
  ('quangninh','port',11200,4500,0,0),
  ('hatinh','port',11200,4500,0,0),
  ('danang','port',11200,4500,0,0),
  ('quangngai','port',11200,4500,0,0),
  ('khanhhoa','port',11200,4500,0,0),
  ('bacninh','works',10200,0,0,500),
  ('thainguyen','works',10200,0,0,500),
  ('phutho','works',10200,0,0,500),
  ('hungyen','works',10200,0,0,500),
  ('thanhhoa','works',10200,0,0,500),
  ('dongnai','works',10200,0,0,500),
  ('laichau','hills',10800,0,2000,0),
  ('dienbien','hills',10800,0,2000,0),
  ('sonla','hills',10800,0,2000,0),
  ('laocai','hills',10800,0,2000,0),
  ('tuyenquang','hills',10800,0,2000,0),
  ('caobang','hills',10800,0,2000,0),
  ('langson','hills',10800,0,2000,0),
  ('ninhbinh','hills',10800,0,2000,0),
  ('quangtri','hills',10800,0,2000,0),
  ('gialai','plateau',10000,0,500,0),
  ('daklak','plateau',10000,0,500,0),
  ('lamdong','plateau',10000,0,500,0),
  ('nghean','delta',9800,0,0,0),
  ('tayninh','delta',9800,0,0,0),
  ('dongthap','delta',9800,0,0,0),
  ('vinhlong','delta',9800,0,0,0),
  ('angiang','delta',9800,0,0,0),
  ('cantho','delta',9800,0,0,0),
  ('camau','delta',9800,0,0,0);

create function game_v23.vn_workshop_price(p_city text, p_sku text) returns bigint
language sql stable set search_path='' as $$
  select ceil(p.reference * coalesce((select k.workshop_bps from game_v23.vn_region_perks k where k.code = p_city), 11500) / 10000.0)::bigint
    from game_v23.products p where p.sku = p_sku;
$$;

create function game_v23.intercity_shipping_bps(p_orig text, p_dest text) returns int
language sql stable set search_path='' as $$
  select greatest(50, round(
    (select shipping_bps from game_v23.global_policy where id = 1)
    * (10000 - greatest(
        coalesce((select ship_discount_bps from game_v23.vn_region_perks where code = p_orig), 0),
        coalesce((select ship_discount_bps from game_v23.vn_region_perks where code = p_dest), 0)
      )) / 10000.0
  )::int);
$$;

-- Apply regional workshop pricing to vn_tick, vn_buy, and ce28_state
create or replace function game_v23.vn_tick() returns jsonb language plpgsql set search_path='' as $$
declare dy bigint; r record; n record; qtyn bigint; costn bigint; rawcost bigint; px bigint; producedn int:=0; soldn int:=0; w text;
begin
  perform game_v23.lock_world(); if (select paused from game_v23.world where id=1) then return '{"paused":true}'::jsonb; end if;
  dy:=game_v23.day_now();
  if exists(select 1 from game_v23.vn_ticks where day=dy) then return jsonb_build_object('day',dy,'replay',true); end if;
  for r in select v.code,v.sector,s.sku,s.capacity,rr.input,rr.in_qty,rr.out_qty,rr.cost from game_v23.vn_regions v join game_v23.vn_workshops s on s.code=v.code join game_v23.recipes rr on rr.sector=v.sector order by v.code loop
    w:='vnw:'||r.code;
    select coalesce((select qty from game_v23.stock where wallet=w and sku=r.sku),0) into qtyn;
    select reference*r.in_qty into rawcost from game_v23.products where sku=r.input;
    costn:=rawcost+r.cost;
    if qtyn+r.out_qty<=r.capacity and (select balance from game_v23.wallets where id=w)>=costn and coalesce((select qty from game_v23.stock where wallet='supplier' and sku=r.input),0)>=r.in_qty then
      perform game_v23.stock_add('supplier',r.input,-r.in_qty);
      perform game_v23.money(w,'supplier',rawcost,'regional_raw_purchase');
      perform game_v23.money(w,'utility',r.cost,'regional_production');
      perform game_v23.stock_add(w,r.sku,r.out_qty);
      insert into game_v23.vn_activity(code,day,kind,qty,amount) values(r.code,dy,'produce',r.out_qty,costn);
      producedn:=producedn+r.out_qty;
    end if;
    px:=game_v23.vn_workshop_price(r.code,r.sku);
    for n in select p.npc from game_v23.society_profiles p join game_v23.npcs np on np.id=p.npc where p.city=r.code and np.preference=r.sku and not exists(select 1 from game_v23.sales s where s.buyer='n:'||p.npc and s.created_at>=now()-interval '8 hours') order by p.npc loop
      if coalesce((select qty from game_v23.stock where wallet=w and sku=r.sku),0)>0 and (select balance from game_v23.wallets where id='n:'||n.npc)>=px then
        perform game_v23.money('n:'||n.npc,w,px,'regional_npc_purchase');
        perform game_v23.stock_add(w,r.sku,-1);
        insert into game_v23.vn_activity(code,day,kind,qty,amount) values(r.code,dy,'npc_buy',1,px);
        soldn:=soldn+1;
      end if;
    end loop;
  end loop;
  insert into game_v23.vn_ticks values(dy,producedn,soldn);
  return jsonb_build_object('day',dy,'produced',producedn,'npc_sales',soldn);
end$$;

create or replace function game_v23.vn_buy(u uuid,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare loc text; r game_v23.vn_workshops%rowtype; px bigint; n bigint; w text;
begin
  if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
  select city into loc from game_v23.city_members where uid=u;
  if loc is null or loc is distinct from p->>'city' then raise exception 'REGION_NOT_RESIDENT'; end if;
  select * into r from game_v23.vn_workshops where code=loc; if not found then raise exception 'REGION_UNAVAILABLE'; end if;
  px:=game_v23.vn_workshop_price(loc,r.sku);
  if game_v23.num(p,'price',1,1000000)<>px then raise exception 'PRICE_CHANGED'; end if;
  n:=game_v23.num(p,'qty',1,10); w:='vnw:'||loc;
  perform game_v23.stock_add(w,r.sku,-n);
  perform game_v23.money(game_v23.player_wallet(u),w,px*n,'regional_player_purchase',u);
  perform game_v23.stock_add(game_v23.player_wallet(u),r.sku,n);
  insert into game_v23.vn_activity(code,day,kind,qty,amount) values(loc,game_v23.day_now(),'player_buy',n,px*n);
  return jsonb_build_object('ok',true);
end$$;

create or replace function public.ce28_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); loc text:=coalesce((select city from game_v23.city_members where uid=u),'hanoi');
begin
  return jsonb_build_object('version','3.25','city',loc,'regions',(
    select jsonb_agg(to_jsonb(v)||jsonb_build_object(
      'budget',w.balance,
      'residents',(select count(*) from game_v23.city_members m where m.city=v.code),
      'npcs',(select count(*) from game_v23.society_profiles p where p.city=v.code),
      'companies',(select count(*) from game_v23.companies c join game_v23.city_members m on m.uid=c.owner where m.city=v.code),
      'buildings',coalesce((select jsonb_object_agg(project,level) from game_v23.city_buildings b where b.city=v.code),'{}'::jsonb),
      'perk',coalesce((select to_jsonb(k)-'code' from game_v23.vn_region_perks k where k.code=v.code),'{}'::jsonb),
      'workshop',jsonb_build_object(
        'sku',s.sku,'name',p.name,
        'price',game_v23.vn_workshop_price(v.code,s.sku),
        'qty',coalesce((select qty from game_v23.stock st where st.wallet='vnw:'||v.code and st.sku=s.sku),0),
        'capital',ww.balance,'capacity',s.capacity
      ),
      'activity',coalesce((select jsonb_agg(to_jsonb(a) order by id desc) from (select id,day,kind,qty,amount from game_v23.vn_activity where code=v.code order by id desc limit 5)a),'[]'::jsonb)
    ) order by v.zone,v.lat desc)
    from game_v23.vn_regions v
    join game_v23.wallets w on w.id='city:'||v.code
    join game_v23.vn_workshops s on s.code=v.code
    join game_v23.products p on p.sku=s.sku
    join game_v23.wallets ww on ww.id='vnw:'||v.code
  ),'tick',(select to_jsonb(t) from game_v23.vn_ticks t order by day desc limit 1));
end$$;

-- Apply port intercity shipping discount (-45%) in global_action and expose per-listing shipping_bps in ce26_state
create or replace function game_v23.global_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare w text:=game_v23.player_wallet(u); code text:=p->>'code'; n int; px bigint; gross bigint; fee bigint; asset game_v23.global_assets%rowtype; holding game_v23.global_holdings%rowtype; l game_v23.listings%rowtype; orig text; dest text; sku text:=p->>'sku'; ref bigint; ship_bps int;
begin
  if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
  case a
  when 'global_buy' then
    n:=game_v23.num(p,'qty',1,100); px:=game_v23.num(p,'price',1,10000000);
    select * into asset from game_v23.global_assets ga where ga.code=global_action.code; if not found or asset.price<>px then raise exception 'PRICE_CHANGED'; end if;
    if asset.float_qty<n then raise exception 'MARKET_INVENTORY'; end if;
    gross:=px*n; fee:=greatest(1,(gross+99)/100);
    perform game_v23.money(w,'global_market',gross,'investment_buy',u); perform game_v23.money(w,'treasury',fee,'investment_fee',u);
    insert into game_v23.global_holdings(uid,code,qty,cost) values(u,code,n,gross) on conflict(uid,code) do update set qty=game_v23.global_holdings.qty+excluded.qty,cost=game_v23.global_holdings.cost+excluded.cost;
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
    ship_bps:=game_v23.intercity_shipping_bps(orig,dest);
    gross:=px*n; fee:=greatest(1,(gross*ship_bps+9999)/10000);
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

create or replace function public.ce26_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); c text:=coalesce((select city from game_v23.city_members where uid=u),'hanoi'); d bigint:=game_v23.day_now();
begin
  return jsonb_build_object('version','3.25','policy',(select to_jsonb(p) from game_v23.global_policy p where id=1),
  'assets',(select jsonb_agg(to_jsonb(a)||jsonb_build_object('owned',coalesce(h.qty,0),'cost',coalesce(h.cost,0),'history',coalesce((select jsonb_agg(to_jsonb(x) order by day) from (select day,price from game_v23.global_history where code=a.code order by day desc limit 30)x),'[]'::jsonb)) order by a.code) from game_v23.global_assets a left join game_v23.global_holdings h on h.code=a.code and h.uid=u),
  'market_reserve',(select balance from game_v23.wallets where id='global_market'),
  'trades',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from game_v23.global_trades where uid=u order by id desc limit 30)x),'[]'::jsonb),
  'routes',coalesce((select jsonb_agg(to_jsonb(x)) from (select * from game_v23.global_routes where uid=u order by id desc limit 30)x),'[]'::jsonb),
  'cross_listings',coalesce((select jsonb_agg(to_jsonb(x)) from (select l.id,l.sku,l.remaining,l.price,co.name company_name,coalesce(m.city,'hanoi') origin,game_v23.intercity_shipping_bps(coalesce(m.city,'hanoi'),c) shipping_bps from game_v23.listings l join game_v23.companies co on co.id=l.company left join game_v23.city_members m on m.uid=co.owner where l.status='open' and co.owner<>u and coalesce(m.city,'hanoi')<>c order by l.price,l.created_at limit 100)x),'[]'::jsonb),
  'store',(select jsonb_agg(jsonb_build_object('sku',s.sku,'name',p.name,'qty',s.qty,'price',ceil(p.reference*1.25)::bigint)) from game_v23.global_store s join game_v23.products p on p.sku=s.sku),
  'news',coalesce((select jsonb_agg(to_jsonb(x)) from (select id,parent_id,reveal_day,title,description,sector,impact_bps from game_v23.global_events where revealed order by reveal_day desc,id desc limit 20)x),'[]'::jsonb),
  'signals',coalesce((select jsonb_agg(jsonb_build_object('signal',signal,'days_until',reveal_day-d)) from game_v23.global_events where not revealed and reveal_day<=d+2),'[]'::jsonb),
  'interest',coalesce((select jsonb_agg(to_jsonb(x)) from (select day,amount from game_v23.global_interest where uid=u order by day desc limit 10)x),'[]'::jsonb));
end$$;

-- 2. Flexible Rest (15-min nap +25 energy, early wake-up proportional recovery)
alter table game_v23.life
  add column if not exists rest_started timestamptz,
  add column if not exists rest_kind text check(rest_kind in ('full','nap'));

create or replace function game_v23.refresh_life(u uuid) returns void language plpgsql set search_path='' as $$
declare h numeric; l game_v23.life%rowtype; done_rest boolean; rest_gain numeric;
begin
  insert into game_v23.life(uid) values(u) on conflict do nothing;
  select * into l from game_v23.life where uid=u;
  h:=least(24,greatest(0,extract(epoch from now()-l.updated)/1200));
  done_rest:=l.resting_until is not null and l.resting_until<=now();
  rest_gain:=case when not done_rest then 0 when l.rest_kind='nap' then 25 else 60 end;
  update game_v23.life set
    hunger=greatest(0,hunger-1.5*h),
    energy=least(100,greatest(0,energy-1.2*h)+rest_gain),
    fun=greatest(0,fun-.7*h),
    social=greatest(0,social-.5*h),
    hygiene=greatest(0,hygiene-.6*h),
    health=greatest(0,health-case when l.hunger<20 or l.energy<20 then .3*h else 0 end),
    updated=now(),
    resting_until=case when done_rest then null else resting_until end,
    rest_started=case when done_rest then null else rest_started end,
    rest_kind=case when done_rest then null else rest_kind end
  where uid=u;
end$$;

create or replace function game_v23.life_action(u uuid, a text, p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare w text:=game_v23.player_wallet(u); d bigint:=game_v23.day_now(); e game_v23.event_templates%rowtype; ex game_v23.exams%rowtype; l game_v23.life%rowtype; q record; t text; lev int; ids bigint[]; perms jsonb:='[]'; perm int[]; i int:=0; j int; ans int; v_score int:=0; v_choice text; total_sec numeric; elapsed_sec numeric; gain numeric;
begin
  if a not in ('eat','rest','nap','wake','free_activity','event_open','event_choose','city_order','exam_start','exam_submit','life_refresh') then
    return game_v23.production_action(u,a,p);
  end if;
  perform game_v23.refresh_life(u);
  case a
  when 'life_refresh' then null;
  when 'eat' then perform game_v23.stock_add(w,'meal',-1); update game_v23.life set hunger=least(100,hunger+30) where uid=u;
  when 'rest' then
    if exists(select 1 from game_v23.shifts where worker=u and not done) then raise exception 'SHIFT_ACTIVE'; end if;
    if exists(select 1 from game_v23.city_work where uid=u and not paid) then raise exception 'CITY_WORK_ACTIVE'; end if;
    update game_v23.life set resting_until=now()+interval '160 minutes',rest_started=now(),rest_kind='full' where uid=u and resting_until is null;
    if not found then raise exception 'ALREADY_RESTING'; end if;
  when 'nap' then
    if exists(select 1 from game_v23.shifts where worker=u and not done) then raise exception 'SHIFT_ACTIVE'; end if;
    if exists(select 1 from game_v23.city_work where uid=u and not paid) then raise exception 'CITY_WORK_ACTIVE'; end if;
    update game_v23.life set resting_until=now()+interval '15 minutes',rest_started=now(),rest_kind='nap' where uid=u and resting_until is null;
    if not found then raise exception 'ALREADY_RESTING'; end if;
  when 'wake' then
    select * into l from game_v23.life where uid=u;
    if l.resting_until is null or l.resting_until<=now() then raise exception 'NOT_RESTING'; end if;
    total_sec:=case when l.rest_kind='nap' then 900.0 else 9600.0 end;
    elapsed_sec:=greatest(0,extract(epoch from now()-coalesce(l.rest_started,l.resting_until-(case when l.rest_kind='nap' then interval '15 minutes' else interval '160 minutes' end))));
    gain:=round(least(1.0,elapsed_sec/total_sec)*(case when l.rest_kind='nap' then 25 else 60 end));
    update game_v23.life set energy=least(100,energy+gain),resting_until=null,rest_started=null,rest_kind=null where uid=u;
    return jsonb_build_object('ok',true,'woke_early',true,'energy_gain',gain);
  when 'free_activity' then t:=p->>'kind'; if t is null or t not in ('wash','walk','social','snack') then raise exception 'UNKNOWN_ACTIVITY'; end if; update game_v23.life set last_free=now(),hygiene=least(100,hygiene+case when t='wash' then 30 else 0 end),fun=least(100,fun+case when t='walk' then 15 else 0 end),social=least(100,social+case when t='social' then 15 else 0 end),hunger=least(100,hunger+case when t='snack' then 10 else 0 end) where uid=u and (last_free is null or last_free<=now()-interval '10 minutes'); if not found then raise exception 'ACTIVITY_COOLDOWN'; end if;
  when 'event_open' then insert into game_v23.events(uid,day,kind) values(u,d,1+floor(random()*12)::int) on conflict do nothing;
  when 'event_choose' then v_choice:=p->>'choice'; if v_choice is null or v_choice not in ('a','b') then raise exception 'INVALID_CHOICE'; end if; select et.* into e from game_v23.events ev join game_v23.event_templates et on et.id=ev.kind where ev.uid=u and ev.day=d and ev.choice is null; if not found then raise exception 'EVENT_UNAVAILABLE'; end if; if v_choice='a' then perform game_v23.money(w,'treasury',e.cost,'life_event',u); end if; update game_v23.life set fun=least(100,fun+case when v_choice='a' then e.gain else 5 end),social=least(100,social+5) where uid=u; update game_v23.events set choice=v_choice where uid=u and day=d;
  when 'city_order' then
    insert into game_v23.orders values(u,d); perform game_v23.stock_add(w,'meal',-1); perform game_v23.money('treasury',w,950,'city_procurement',u);
  when 'exam_start' then t:=p->>'track'; if t is null or t not in ('finance','tech','green','leadership','health','policy','marketing','law','manufacturing','hospitality') then raise exception 'INVALID_TRACK'; end if; select coalesce((select level from game_v23.skills where uid=u and track=t),0)+1 into lev; if lev>10 then raise exception 'MAX_LEVEL'; end if;
    update game_v23.exams set score=0,passed=false where uid=u and score is null and ends<now(); if exists(select 1 from game_v23.exams where uid=u and score is null) then raise exception 'EXAM_ACTIVE'; end if;
    if exists(select 1 from game_v23.exams where uid=u and created_at>now()-interval '5 minutes') then raise exception 'EXAM_COOLDOWN'; end if;
    select array_agg(id) into ids from (select id from game_v23.questions where track=t and level=lev order by random() limit 5)x; if coalesce(cardinality(ids),0)<5 then raise exception 'LEVEL_NOT_RELEASED'; end if;
    foreach j in array array[1,2,3,4,5] loop select array_agg(k order by random()) into perm from generate_series(0,3) k; perms:=perms||jsonb_build_array(to_jsonb(perm)); end loop;
    insert into game_v23.exams(uid,track,level,question_ids,permutations,ends) values(u,t,lev,ids,perms,now()+interval '175 seconds') returning * into ex;
    return jsonb_build_object('exam_id',ex.id,'ends',ex.ends);
  when 'exam_submit' then select * into ex from game_v23.exams where id=(p->>'exam')::uuid and uid=u and score is null; if not found or ex.ends<now() then raise exception 'EXAM_UNAVAILABLE'; end if; if jsonb_typeof(p->'answers') is distinct from 'array' or jsonb_array_length(p->'answers')<>5 then raise exception 'INVALID_ANSWERS'; end if;
    for i in 0..4 loop if jsonb_typeof(p->'answers'->i) is distinct from 'number' or (p->'answers'->>i) !~ '^[0-3]$' then raise exception 'INVALID_ANSWERS'; end if; ans:=(p->'answers'->>i)::int; select answer into j from game_v23.questions where id=ex.question_ids[i+1]; if (ex.permutations->i->>ans)::int=j then v_score:=v_score+1; end if; end loop;
    update game_v23.exams set score=v_score,passed=v_score>=4 where id=ex.id;
    if v_score>=4 then insert into game_v23.skills values(u,ex.track,ex.level) on conflict(uid,track) do update set level=greatest(game_v23.skills.level,excluded.level); end if; return jsonb_build_object('score',v_score,'passed',v_score>=4);
  end case; return jsonb_build_object('ok',true);
end$$;

-- 3. Real Certificate Buffs on Production (manufacturing speed + green utility discount),
--    Borrowing (finance loan fee discount), and Civic Work (hills + policy/leadership bonus)
create or replace function game_v23.production_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare orig text; dest text; c uuid; w text; n bigint; r game_v23.recipes%rowtype; b uuid; mfg_lvl int; grn_lvl int; mins int; util_cost bigint;
begin
  if a='buy_goods' then
    select coalesce(m.city,'hanoi') into orig from game_v23.listings l join game_v23.companies c2 on c2.id=l.company left join game_v23.city_members m on m.uid=c2.owner where l.id=(p->>'listing')::uuid;
    select coalesce((select city from game_v23.city_members where uid=u),'hanoi') into dest;
    if orig is not null and orig<>dest then raise exception 'USE_INTERCITY_TRADE'; end if;
  elsif a='produce' then
    c:=game_v23.owned_company(u,p); w:=game_v23.company_wallet(c); n:=game_v23.num(p,'batches',1,20);
    select rr.* into r from game_v23.recipes rr join game_v23.companies co on co.sector=rr.sector where co.id=c;
    if not found then raise exception 'NO_RECIPE'; end if;
    if (select count(*) from game_v23.batches where company=c and not done)>=3 then raise exception 'CAPACITY_LIMIT'; end if;
    select coalesce((select level from game_v23.skills where uid=u and track='manufacturing'),0) into mfg_lvl;
    select coalesce((select level from game_v23.skills where uid=u and track='green'),0) into grn_lvl;
    mins:=greatest(10,round(r.hours*20*(100-least(40,mfg_lvl*5))/100.0)::int);
    util_cost:=greatest(1,round(n*r.cost*(100-least(32,grn_lvl*4))/100.0)::bigint);
    perform game_v23.stock_add(w,r.input,-n*r.in_qty);
    perform game_v23.money(w,'utility',util_cost,a,u);
    insert into game_v23.batches(company,sku,qty,ends) values(c,r.output,n*r.out_qty,now()+mins*interval '1 minute') returning id into b;
    return jsonb_build_object('batch_id',b,'minutes',mins,'utility_cost',util_cost);
  end if;
  return game_v23.production_action_v23(u,a,p);
end$$;

create or replace function game_v23.core_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare n bigint; fee bigint; result jsonb; fin_lvl int; base_bps int; eff_bps int;
begin
  result:=game_v23.core_action_v25(u,a,p);
  if a='borrow' then
    n:=game_v23.num(p,'amount',1,150000);
    select loan_fee_bps into base_bps from game_v23.global_policy where id=1;
    select coalesce((select level from game_v23.skills where uid=u and track='finance'),0) into fin_lvl;
    eff_bps:=greatest(20,round(base_bps*(100-least(40,fin_lvl*5))/100.0)::int);
    fee:=greatest(1,(n*eff_bps+9999)/10000);
    perform game_v23.money(game_v23.player_wallet(u),'bank',fee,'loan_origination_fee',u);
    return result||jsonb_build_object('fee',fee,'loan_fee_bps',eff_bps);
  end if;
  return result;
end$$;

create or replace function game_v23.city_action(u uuid,a text,p jsonb) returns jsonb language plpgsql set search_path='' as $$
declare citycode text; target text:=p->>'city'; proj text:=p->>'project'; d bigint:=game_v23.day_now(); cy bigint:=game_v23.city_cycle(); n bigint; w text:=game_v23.player_wallet(u); cw game_v23.city_work%rowtype; b text; snap jsonb:=p->'profile'; reg_bps int; skill_bps int; bonus bigint;
begin
  if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
  insert into game_v23.city_members(uid,city) values(u,'hanoi') on conflict do nothing;
  select city into citycode from game_v23.city_members where uid=u;
  case a
  when 'city_move' then
    if target is null or not exists(select 1 from game_v23.city_catalog where code=target) or target=citycode then raise exception 'INVALID_CITY'; end if;
    if exists(select 1 from game_v23.city_ballots where uid=u and cycle=cy) then raise exception 'VOTED_THIS_CYCLE'; end if;
    if exists(select 1 from game_v23.city_work where uid=u and not paid) then raise exception 'CITY_WORK_ACTIVE'; end if;
    if exists(select 1 from game_v23.city_members where uid=u and joined>now()-interval '8 hours') then raise exception 'MOVE_COOLDOWN'; end if;
    perform game_v23.money(w,'city:'||target,1000,'city_move_fee',u); update game_v23.city_members set city=target,joined=now() where uid=u;
  when 'city_vote' then
    if not exists(select 1 from game_v23.city_projects where code=proj) then raise exception 'INVALID_PROJECT'; end if;
    if exists(select 1 from game_v23.city_buildings where city=citycode and project=proj and level>=5) then raise exception 'PROJECT_MAX_LEVEL'; end if;
    insert into game_v23.city_ballots(city,cycle,uid,project) values(citycode,cy,u,proj);
  when 'city_donate' then n:=game_v23.num(p,'amount',100,100000); perform game_v23.money(w,'city:'||citycode,n,'city_donation',u);
  when 'city_visit' then
    select pr.benefit into b from game_v23.city_buildings bl join game_v23.city_projects pr on pr.code=bl.project where bl.city=citycode and bl.project=proj;
    if not found then raise exception 'BUILDING_UNAVAILABLE'; end if;
    insert into game_v23.city_visits values(u,d,proj); perform game_v23.refresh_life(u);
    update game_v23.life set fun=least(100,fun+case when b='fun' then 15 else 0 end),social=least(100,social+case when b='social' then 15 else 0 end),health=least(100,health+case when b='health' then 10 else 0 end) where uid=u;
  when 'city_work_start' then
    if exists(select 1 from game_v23.city_work where uid=u and not paid) or exists(select 1 from game_v23.shifts where worker=u and not done) or exists(select 1 from game_v23.life where uid=u and resting_until>now()) then raise exception 'ACTIVITY_ACTIVE'; end if;
    insert into game_v23.city_work(uid,day,city,ready) values(u,d,citycode,now()+interval '20 minutes');
    perform game_v23.money('city:'||citycode,'city_work_escrow',1000,'city_work_reserve',u);
  when 'city_work_claim' then
    select * into cw from game_v23.city_work where uid=u and not paid; if not found or cw.ready>now() then raise exception 'WORK_NOT_READY'; end if;
    perform game_v23.money('city_work_escrow',w,900,'city_work_wage',u);
    perform game_v23.money('city_work_escrow','city:'||cw.city,100,'city_work_tax',u);
    select coalesce((select civic_bonus_bps from game_v23.vn_region_perks where code=cw.city),0) into reg_bps;
    select least(2000,coalesce(sum(level),0)*200) into skill_bps from game_v23.skills where uid=u and track in ('policy','leadership');
    bonus:=(900*(reg_bps+skill_bps))/10000;
    if bonus>0 and (select balance from game_v23.wallets where id='city:'||cw.city)>=bonus then
      perform game_v23.money('city:'||cw.city,w,bonus,'city_work_bonus',u);
    else
      bonus:=0;
    end if;
    update game_v23.city_work set paid=true where uid=u and day=cw.day;
    return jsonb_build_object('ok',true,'wage',900,'bonus',bonus);
  when 'city_import_legacy' then
    if jsonb_typeof(snap) is distinct from 'object' or octet_length(snap::text)>8000 or jsonb_typeof(snap->'character') is distinct from 'object' then raise exception 'INVALID_LEGACY_PROFILE'; end if;
    insert into game_v23.legacy_profiles(uid,profile,source) values(u,snap,'browser') on conflict(uid) do nothing;
    if not found then raise exception 'LEGACY_ALREADY_ARCHIVED'; end if;
  else raise exception 'UNKNOWN_CITY_ACTION';
  end case;
  return jsonb_build_object('ok',true);
end$$;

-- 4. Expand Career Tasks from 2/10 tracks to ALL 10/10 Academy tracks + regional & reputation bonuses
alter table game_v23.career_tasks drop constraint if exists career_tasks_track_check;
alter table game_v23.career_tasks add constraint career_tasks_track_check
  check(track in ('finance','tech','green','leadership','health','policy','marketing','law','manufacturing','hospitality'));

alter table game_v23.career_rewards drop constraint if exists career_rewards_track_check;
alter table game_v23.career_rewards add constraint career_rewards_track_check
  check(track in ('finance','tech','green','leadership','health','policy','marketing','law','manufacturing','hospitality'));

insert into game_v23.career_tasks(code,track,cert_level,title,scenario,options,correct,feedback,pay,energy) values
  ('green_audit','green',1,'Kiểm toán năng lượng xưởng','Hóa đơn điện của xưởng tăng 20% dù sản lượng không đổi. Bước đầu tiên hiệu quả nhất là gì?',
    '["Đo mức tiêu thụ theo từng ca và thiết bị","Tắt toàn bộ dây chuyền trong 1 tuần","Tăng giá bán bù chi phí ngay"]',0,'Cần xác định chính xác thiết bị hoặc ca vận hành gây thất thoát năng lượng.',1200,10),
  ('green_circular','green',3,'Thiết kế tuần hoàn vật liệu','Xưởng nội thất có lượng lớn vụn gỗ mỗi ngày. Giải pháp nào vừa giảm rác vừa tạo giá trị?',
    '["Đốt bỏ cuối tuần","Phân loại tái chế thành phụ kiện hoặc nguyên liệu ép","Chất đống ngoài sân kho"]',1,'Kinh tế tuần hoàn biến phụ phẩm thành đầu vào có ích và giảm chi phí xử lý.',2200,16),
  ('lead_delegate','leadership',1,'Phân công ca cao điểm','Nhóm 4 người có hai đơn gấp cùng lúc và dễ chồng chéo. Trưởng nhóm nên làm gì trước?',
    '["Làm hết một mình","Giao rõ đầu việc, mốc giờ và người phụ trách từng khâu","Chờ nhân viên tự chia nhau"]',1,'Mục tiêu rõ ràng và đầu mối chịu trách nhiệm giúp nhóm phối hợp nhịp nhàng.',1200,10),
  ('lead_conflict','leadership',3,'Hòa giải tranh chấp tổ sản xuất','Hai tổ kho và giao hàng đổ lỗi cho nhau khi trễ đơn. Cách xử lý bền vững nhất là gì?',
    '["Phạt cả hai tổ ngay lập tức","Nghe cả hai bên, rà lại quy trình bàn giao và thống nhất phiếu kiểm","Chuyển hết lỗi cho khách hàng"]',1,'Giải quyết từ nguyên nhân quy trình thay vì đổ lỗi giúp ngăn lỗi lặp lại.',2200,16),
  ('health_hygiene','health',1,'Kiểm tra an toàn bếp ăn','Khu chế biến suất ăn chuẩn bị đón đoàn kiểm tra vệ sinh. Quy tắc nào bắt buộc ưu tiên?',
    '["Tách riêng dụng cụ thực phẩm sống và chín, giữ nhiệt độ bảo quản chuẩn","Chỉ lau bàn trước khi khách tới","Dùng chung thớt cho nhanh"]',0,'Phòng tránh nhiễm chéo và kiểm soát nhiệt độ là nguyên tắc cốt lõi của an toàn thực phẩm.',1200,10),
  ('health_ergonomics','health',3,'Phòng ngừa kiệt sức ca dài','Nhiều lao động than mỏi lưng và giảm tập trung vào cuối ca. Phương án nào hợp lý nhất?',
    '["Cắt luôn giờ nghỉ để về sớm","Bố trí nghỉ giải lao ngắn theo chu kỳ và điều chỉnh chiều cao bàn thao tác","Yêu cầu uống nhiều cà phê"]',1,'Nghỉ ngắn hợp lý và công thái học giúp bảo vệ sức khỏe và giữ chất lượng ổn định.',2200,16),
  ('policy_consult','policy',1,'Lấy ý kiến công trình đô thị','Thành phố dự kiến nâng cấp công viên hoặc thư viện từ ngân sách công. Cách triển khai minh bạch nhất là gì?',
    '["Công bố dự toán, lợi ích và tổ chức bỏ phiếu công khai cho cư dân","Tự quyết định kín không thông báo","Chỉ hỏi ý kiến 1 doanh nghiệp"]',0,'Tham vấn công khai và minh bạch ngân sách giúp công trình sát nhu cầu cư dân.',1200,10),
  ('policy_impact','policy',3,'Đánh giá hiệu quả hỗ trợ địa phương','Sau 3 chu kỳ giảm phí vận chuyển cảng biển, Hội đồng cần đánh giá kết quả dựa trên đâu?',
    '["Số lượt giao thương liên tỉnh, ngân sách thu thực tế và phản hồi doanh nghiệp","Cảm tính cá nhân","Chỉ nhìn tên chính sách"]',0,'Đánh giá chính sách cần dựa trên số liệu thực tế và tác động đo lường được.',2200,16),
  ('mkt_segment','marketing',1,'Định vị đặc sản vùng miền','Một hợp tác xã muốn đưa đặc sản địa phương bán sang tỉnh khác. Bước chuẩn bị nào quan trọng nhất?',
    '["Xác định nhóm khách mục tiêu, câu chuyện xuất xứ và bao bì rõ thông tin","Sao chép y hệt nhãn hiệu đối thủ","Bán không cần ghi thành phần"]',0,'Giá trị bản địa rõ ràng và đúng tệp khách hàng giúp đặc sản giữ lợi thế bền vững.',1200,10),
  ('mkt_retention','marketing',3,'Giữ chân khách hàng quay lại','Cửa hàng có nhiều khách mua lần đầu nhưng ít quay lại. Dữ liệu nào cần phân tích trước tiên?',
    '["Lý do phản hồi sau mua, chất lượng giao hàng và tỷ lệ hài lòng","Màu sơn tường văn phòng","Số lượng bài đăng mạng xã hội của ngành khác"]',0,'Lắng nghe phản hồi sau bán giúp sửa điểm nghẽn trải nghiệm và tăng tỷ lệ quay lại.',2200,16),
  ('law_contract','law',1,'Rà soát hợp đồng giao hàng','Đối tác gửi hợp đồng vận chuyển liên tỉnh nhưng chưa ghi rõ trách nhiệm khi hàng hư hỏng. Bạn nên làm gì?',
    '["Ký ngay cho kịp chuyến","Bổ sung điều khoản kiểm đếm, thời hạn và trách nhiệm bồi thường trước khi ký","Bỏ qua vì quen biết"]',1,'Hợp đồng rõ quyền và nghĩa vụ giúp giảm thiểu tranh chấp khi có sự cố.',1200,10),
  ('law_privacy','law',3,'Bảo vệ dữ liệu khách hàng','Bộ phận kinh doanh đề xuất chia sẻ danh sách email khách cho bên thứ ba chưa được đồng ý. Phản hồi đúng pháp chế là gì?',
    '["Đồng ý nếu nhận được hoa hồng","Từ chối và yêu cầu tuân thủ nguyên tắc đồng thuận, mục đích thu thập dữ liệu","Gửi một nửa danh sách"]',1,'Dữ liệu cá nhân chỉ được xử lý đúng phạm vi đã thông báo và có sự đồng thuận hợp lệ.',2200,16),
  ('mfg_bottleneck','manufacturing',1,'Gỡ nút cổ chai dây chuyền','Khâu đóng gói chậm gấp đôi khâu nấu ăn khiến thành phẩm ùn ứ. Bạn nên ưu tiên điều gì?',
    '["Tăng tốc khâu nấu ăn lên gấp ba","Tập trung tối ưu bố trí và hỗ trợ ngay tại khâu đóng gói","Tắt đèn xưởng"]',1,'Năng suất toàn dây chuyền bị giới hạn bởi công đoạn chậm nhất (nút cổ chai).',1200,10),
  ('mfg_qc','manufacturing',3,'Kiểm soát chất lượng theo lô','Phát hiện 1 lô linh kiện có tỷ lệ lỗi cao bất thường. Quy trình chuẩn nên thực hiện thế nào?',
    '["Trộn lẫn vào lô đạt để bán dần","Cô lập lô lỗi, truy vết nguyên liệu đầu vào và hiệu chỉnh máy trước khi chạy tiếp","Bỏ qua không ghi biên bản"]',1,'Cô lập kịp thời và truy nguyên nhân gốc giúp bảo vệ uy tín và giảm tổn thất.',2200,16),
  ('hosp_welcome','hospitality',1,'Đón đoàn khách địa phương','Đoàn khách đến sớm hơn giờ nhận phòng 45 phút trong lúc trời nắng. Cách phục vụ chuyên nghiệp nhất là gì?',
    '["Đề nghị khách đứng ngoài đợi đúng giờ","Mời khách nghỉ tại sảnh mát, gửi nước uống và thông báo rõ tiến độ chuẩn bị phòng","Thu thêm phụ phí ngay lập tức"]',1,'Thái độ chủ động, chu đáo và thông tin minh bạch tạo ấn tượng tích cực ngay từ đầu.',1200,10),
  ('hosp_feedback','hospitality',3,'Xử lý góp ý dịch vụ du lịch','Du khách phản ánh hướng dẫn tuyến tham quan chưa rõ mốc dừng. Quản lý nên phản hồi ra sao?',
    '["Tranh cãi rằng khách tự không để ý","Ghi nhận cảm ơn, khắc phục biển chỉ dẫn ngay và kiểm tra lại trải nghiệm tuyến","Xóa bình luận góp ý"]',1,'Coi góp ý là cơ hội cải thiện dịch vụ giúp nâng chất lượng điểm đến bền vững.',2200,16)
on conflict (code) do nothing;

create or replace function game_v23.finish_career_task(u uuid,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare task game_v23.career_tasks%rowtype; d bigint:=game_v23.day_now(); l game_v23.life%rowtype; loc text; reg_bps int; rep int; rep_bps int; total_pay bigint;
begin
  if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
  select * into task from game_v23.career_tasks where code=p->>'code';
  if not found then raise exception 'Công việc không còn khả dụng.'; end if;
  if not exists(select 1 from game_v23.skills where uid=u and track=task.track and level>=task.cert_level)
  then raise exception 'Bạn chưa có chứng chỉ phù hợp.'; end if;
  if exists(select 1 from game_v23.career_rewards where uid=u and game_day=d and track=task.track)
  then raise exception 'Bạn đã nhận thu nhập ngành này trong ngày game.'; end if;
  perform game_v23.refresh_life(u);
  select * into l from game_v23.life where uid=u;
  if l.resting_until>now() then raise exception 'Nhân vật đang nghỉ ngơi.'; end if;
  if l.energy<task.energy then raise exception 'Chưa đủ năng lượng. Hãy nghỉ ngơi trước.'; end if;
  if game_v23.num(p,'choice',0,2)<>task.correct then raise exception '%',task.feedback; end if;
  loc:=coalesce((select city from game_v23.city_members where uid=u),'hanoi');
  select coalesce((select career_bonus_bps from game_v23.vn_region_perks where code=loc),0) into reg_bps;
  select coalesce((select points from game_v23.society_reputation where uid=u),0) into rep;
  rep_bps:=case when rep>=50 then 1000 when rep>=25 then 500 else 0 end;
  total_pay:=round(task.pay*(10000+reg_bps+rep_bps)/10000.0)::bigint;
  if (select balance from game_v23.wallets where id='treasury')<total_pay then total_pay:=task.pay; end if;
  insert into game_v23.career_rewards(uid,game_day,track,code,paid) values(u,d,task.track,task.code,total_pay);
  perform game_v23.money('treasury',game_v23.player_wallet(u),total_pay,'career_task',u);
  update game_v23.life set energy=energy-task.energy where uid=u;
  return jsonb_build_object('ok',true,'paid',total_pay,'base_pay',task.pay,'energy',task.energy);
end$$;

-- 5. Regional Mission Exploration Stipend (CE$15 from treasury) + Dong Son Passport Milestones
create or replace function game_v23.city_life_action(u uuid,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare
  loc text; q game_v23.city_life_quest%rowtype;
  location text:=p->>'location'; choice text:=p->>'route'; next_step int; stipend bigint:=0;
begin
  if not exists(select 1 from game_v23.players where uid=u) then raise exception 'Hãy tạo nhân vật trước.'; end if;
  loc:=coalesce((select city from game_v23.city_members where uid=u),'hanoi');
  if (case when p?'city' then p->>'city' else 'hanoi' end) is distinct from loc then
    raise exception 'Bạn chỉ có thể làm nhiệm vụ tại nơi cư trú.';
  end if;
  if not exists(select 1 from game_v23.vn_regions where code=loc) then
    raise exception 'Địa phương này chưa mở nhiệm vụ.';
  end if;

  select * into q from game_v23.city_life_quest where uid=u and city=loc for update;
  if p?'step' and p->>'step' is distinct from coalesce(q.step,0)::text then
    raise exception 'Tiến độ đã thay đổi. Hãy làm mới trước khi tiếp tục.';
  end if;
  case coalesce(q.step,0)
    when 0 then
      if location is distinct from 'square' then raise exception 'Hãy đến điểm tiếp nhận nhiệm vụ.'; end if;
      insert into game_v23.city_life_quest(uid,city,step) values(u,loc,1);
      next_step:=1;
    when 1 then
      if location is distinct from 'market' or choice is null or choice not in ('quiet','fair') then
        raise exception 'Hãy đến điểm bàn phương án và chọn một phương án.';
      end if;
      update game_v23.city_life_quest set step=2,route=choice where uid=u and city=loc;
      next_step:=2;
    when 2 then
      if location is distinct from 'park' then raise exception 'Hãy đến điểm bàn giao để hoàn thành.'; end if;
      perform game_v23.master_apply_effect(u,case when q.route='quiet'
        then '{"fun":12,"reputation":3}'::jsonb else '{"social":12,"reputation":3}'::jsonb end);
      if (select balance from game_v23.wallets where id='treasury')>=1500 then
        perform game_v23.money('treasury',game_v23.player_wallet(u),1500,'regional_quest_stipend',u);
        stipend:=1500;
      end if;
      update game_v23.city_life_quest set step=3,completed_at=now() where uid=u and city=loc;
      next_step:=3;
    else raise exception 'Bạn đã hoàn thành nhiệm vụ ở địa phương này.';
  end case;
  return jsonb_build_object('city',loc,'step',next_step,'stipend',stipend);
end$$;

create table game_v23.passport_claims (
  uid uuid not null references game_v23.players(uid),
  milestone int not null check(milestone in (5,12,24,34)),
  reward bigint not null check(reward>0),
  claimed_at timestamptz not null default now(),
  primary key(uid,milestone)
);

create function game_v23.passport_claim(u uuid, p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare m int; cnt int; reward bigint;
begin
  if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
  m:=game_v23.num(p,'milestone',5,34)::int;
  if m not in (5,12,24,34) then raise exception 'MILESTONE_UNAVAILABLE'; end if;
  select count(*)::int into cnt from game_v23.city_life_quest where uid=u and step=3;
  if cnt<m then raise exception 'MILESTONE_NOT_REACHED'; end if;
  if exists(select 1 from game_v23.passport_claims where uid=u and milestone=m) then raise exception 'MILESTONE_ALREADY_CLAIMED'; end if;
  reward:=case m when 5 then 2500 when 12 then 6000 when 24 then 12000 else 25000 end;
  insert into game_v23.passport_claims(uid,milestone,reward) values(u,m,reward);
  perform game_v23.money('treasury',game_v23.player_wallet(u),reward,'passport_milestone_'||m,u);
  return jsonb_build_object('ok',true,'milestone',m,'reward',reward);
end$$;

-- 6. Wire new Phase 3 actions cleanly into extra_action (preserving all existing dispatch routes)
create or replace function game_v23.extra_action(u uuid,a text,p jsonb) returns jsonb
language plpgsql set search_path='' as $$begin
  if a='passport_claim' then return game_v23.passport_claim(u,p); end if;
  if a in ('nap','wake') then return game_v23.life_action(u,a,p); end if;
  if a='city_life_quest' then return game_v23.city_life_action(u,p); end if;
  if a in ('caro_create','caro_join','caro_move','caro_leave') then return game_v23.caro_action(u,a,p); end if;
  if a='career_task' then return game_v23.finish_career_task(u,p); end if;
  if a='vn_buy' then return game_v23.vn_buy(u,p); end if;
  return game_v23.extra_action_v27(u,a,p);
end$$;

-- 7. Phase 3 optional state RPC: perks, player active buffs, Dong Son Passport & 34-Province Leaderboard
create function public.ce40_phase3_state() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  u uuid:=game_v23.actor();
  loc text:=coalesce((select city from game_v23.city_members where uid=u),'hanoi');
  mfg_lvl int; grn_lvl int; fin_lvl int; pol_lead int; rep int;
  rk game_v23.vn_region_perks%rowtype;
begin
  select * into rk from game_v23.vn_region_perks where code=loc;
  select coalesce((select level from game_v23.skills where uid=u and track='manufacturing'),0) into mfg_lvl;
  select coalesce((select level from game_v23.skills where uid=u and track='green'),0) into grn_lvl;
  select coalesce((select level from game_v23.skills where uid=u and track='finance'),0) into fin_lvl;
  select coalesce(sum(level),0)::int into pol_lead from game_v23.skills where uid=u and track in ('policy','leadership');
  select coalesce((select points from game_v23.society_reputation where uid=u),0) into rep;

  return jsonb_build_object(
    'version','3.25',
    'perks',coalesce((select jsonb_agg(to_jsonb(k) order by k.code) from game_v23.vn_region_perks k),'[]'::jsonb),
    'buffs',jsonb_build_object(
      'city',loc,
      'terrain',coalesce(rk.terrain,'metro'),
      'workshop_bps',coalesce(rk.workshop_bps,11500),
      'ship_discount_pct',round(coalesce(rk.ship_discount_bps,0)/100.0),
      'manufacturing_speed_pct',least(40,mfg_lvl*5),
      'green_cost_pct',least(32,grn_lvl*4),
      'finance_loan_pct',least(40,fin_lvl*5),
      'civic_bonus_pct',round((coalesce(rk.civic_bonus_bps,0)+least(2000,pol_lead*200))/100.0),
      'career_bonus_pct',round((coalesce(rk.career_bonus_bps,0)+case when rep>=50 then 1000 when rep>=25 then 500 else 0 end)/100.0),
      'reputation',rep
    ),
    'passport',jsonb_build_object(
      'completed_count',(select count(*)::int from game_v23.city_life_quest where uid=u and step=3),
      'completed_cities',coalesce((select jsonb_agg(city order by city) from game_v23.city_life_quest where uid=u and step=3),'[]'::jsonb),
      'claimed_milestones',coalesce((select jsonb_agg(milestone order by milestone) from game_v23.passport_claims where uid=u),'[]'::jsonb)
    ),
    'province_ranking',(
      with daily_pts as (
        select coalesce(m.city,'hanoi') as city, count(*)::int * 10 as pts
          from game_v23.arcade_daily_completion dc
          left join game_v23.city_members m on m.uid=dc.uid
         group by 1
      ),
      caro_wins as (
        select coalesce(m.city,'hanoi') as city, count(*)::int * 25 as pts
          from game_v23.caro_ranked_match rm
          join game_v23.caro_room r on r.id=rm.room_id
          left join game_v23.city_members m on m.uid=case when rm.outcome=1 then r.host when rm.outcome=2 then r.guest else null end
         where rm.outcome in (1,2)
         group by 1
      ),
      quests as (
        select city, count(*)::int as completed
          from game_v23.city_life_quest where step=3 group by 1
      ),
      board as (
        select
          v.code, v.name, v.zone, coalesce(k.terrain,'metro') as terrain,
          w.balance as budget,
          (select count(*)::int from game_v23.city_members cm where cm.city=v.code) as residents,
          (select count(*)::int from game_v23.companies co join game_v23.city_members cm on cm.uid=co.owner where cm.city=v.code) as companies,
          coalesce(q.completed,0) as quests_completed,
          coalesce(dp.pts,0)+coalesce(cw.pts,0) as arcade_points
        from game_v23.vn_regions v
        join game_v23.wallets w on w.id='city:'||v.code
        left join game_v23.vn_region_perks k on k.code=v.code
        left join quests q on q.city=v.code
        left join daily_pts dp on dp.city=v.code
        left join caro_wins cw on cw.city=v.code
      ),
      scored as (
        select *, ((budget/10000) + residents*15 + companies*25 + quests_completed*40 + arcade_points)::bigint as score
          from board
      )
      select coalesce(jsonb_agg(
        to_jsonb(s)||jsonb_build_object('rank',rank() over(order by s.score desc,s.budget desc,s.code),'mine',s.code=loc)
        order by s.score desc,s.budget desc,s.code
      ),'[]'::jsonb)
      from scored s
    )
  );
end$$;

update game_v23.world set stage='3.25';

revoke all on all tables in schema game_v23 from public,anon,authenticated;
revoke all on all functions in schema game_v23 from public,anon,authenticated;
revoke all on all sequences in schema game_v23 from public,anon,authenticated;
do $$declare r record; begin for r in select tablename from pg_tables where schemaname='game_v23' and not rowsecurity loop execute format('alter table game_v23.%I enable row level security',r.tablename); end loop; end$$;
revoke all on function public.ce26_state(),public.ce28_state(),public.ce40_phase3_state() from public,anon,authenticated;
grant execute on function public.ce26_state(),public.ce28_state(),public.ce40_phase3_state() to authenticated;
notify pgrst,'reload schema';
commit;
