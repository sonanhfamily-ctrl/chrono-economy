-- Optional auto-settlement; run after 04_social.sql, on staging first.
begin;
create function game_v23.sl_due() returns void language plpgsql set search_path='' as $$
declare o game_v23.sl_orders%rowtype; fee bigint;
begin
 perform game_v23.lock_world();
 if (select paused from game_v23.world where id=1) then return; end if;
 for o in select * from game_v23.sl_orders where (status='pending' and deadline<=now()) or (status='delivered' and delivered<=now()-interval '20 minutes') order by created limit 100 loop
  if o.status='pending' then
   perform game_v23.money('social_escrow',game_v23.player_wallet(o.buyer),o.price,'service_auto_refund',null);
   update game_v23.sl_orders set status='refunded',settled=now() where id=o.id;
  else
   fee:=o.price/20;
   perform game_v23.money('social_escrow',game_v23.player_wallet(o.provider),o.price-fee,'service_auto_income',null);
   perform game_v23.money('social_escrow','treasury',fee,'service_auto_tax',null);
   update game_v23.sl_orders set status='paid',settled=now() where id=o.id;
   perform game_v23.refresh_life(o.buyer);
   update game_v23.life set fun=least(100,fun+10) where uid=o.buyer;
  end if;
 end loop;
end$$;
revoke all on function game_v23.sl_due() from public,anon,authenticated;
commit;
-- Enable pg_cron in Supabase Dashboard, then run the next statement separately:
-- select cron.schedule('chrono-v24-social-due','*/5 * * * *','select game_v23.sl_due()');
-- Disable: select cron.unschedule('chrono-v24-social-due');
