begin;
create function public.ce26_admin_status() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); admin_ok boolean;
begin
 select coalesce(raw_app_meta_data->>'chrono_admin','false')='true' into admin_ok from auth.users where id=u;
 if not coalesce(admin_ok,false) then return jsonb_build_object('authorized',false); end if;
 return jsonb_build_object('authorized',true,'players',(select count(*) from game_v23.players),'companies',(select count(*) from game_v23.companies),'total_cash',(select sum(balance) from game_v23.wallets),'unbalanced_wallets',(select count(*) from game_v23.wallets w left join(select wallet_id,sum(delta) delta from game_v23.postings group by wallet_id)p on w.id=p.wallet_id where w.balance<>w.opening+coalesce(p.delta,0)),'unbalanced_assets',(select count(*) from game_v23.global_assets a where total_qty<>float_qty+coalesce((select sum(qty) from game_v23.global_holdings h where h.code=a.code),0)),'pending_services',(select count(*) from game_v23.sl_orders where status in ('pending','delivered')),'global_day',(select max(day) from game_v23.global_ticks),'cron',(select jsonb_agg(jsonb_build_object('name',jobname,'active',active)) from cron.job where jobname like 'chrono-%'));
end$$;
revoke all on function public.ce26_admin_status() from public,anon,authenticated;
grant execute on function public.ce26_admin_status() to authenticated;
notify pgrst,'reload schema';
commit;