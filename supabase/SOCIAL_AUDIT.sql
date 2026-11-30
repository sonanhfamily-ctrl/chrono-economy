-- Read-only: all four results should be zero (or true).
select count(*) as unbalanced_wallets from game_v23.wallets w left join
 (select wallet_id,sum(delta) as delta from game_v23.postings group by wallet_id)p on p.wallet_id=w.id
 where w.balance<>w.opening+coalesce(p.delta,0);
select (select balance from game_v23.wallets where id='social_escrow')=coalesce((select sum(price) from game_v23.sl_orders where status in ('pending','delivered')),0) as escrow_balanced;
select count(*) as invalid_homes from game_v23.sl_homes h join game_v23.sl_home_catalog c on c.code=h.code where (select count(*) from game_v23.sl_furniture f where f.uid=h.uid)>c.slots;
select count(*) as exposed_social_tables from pg_tables t where schemaname='game_v23' and tablename like 'sl_%' and (not rowsecurity or has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'INSERT,UPDATE,DELETE') or has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT'));
