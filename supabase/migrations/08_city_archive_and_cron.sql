begin;
create function game_v23.assign_city() returns trigger language plpgsql set search_path='' as $$begin insert into game_v23.city_members(uid,city) values(new.uid,'hanoi') on conflict do nothing; return new; end$$;
create trigger assign_city_on_join after insert on game_v23.players for each row execute function game_v23.assign_city();
-- Use dedicated RPC for larger archives. Does not change verified balances, skills or assets.
create function public.ce25_archive_legacy(p_profile jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); existing jsonb;
begin
 perform game_v23.lock_world();
 if not exists(select 1 from game_v23.players where uid=u) then raise exception 'JOIN_FIRST'; end if;
 if jsonb_typeof(p_profile) is distinct from 'object' or jsonb_typeof(p_profile->'character') is distinct from 'object' or octet_length(p_profile::text)>1000000 then raise exception 'INVALID_LEGACY_PROFILE'; end if;
 select profile into existing from game_v23.legacy_profiles where uid=u;
 if found then if existing=p_profile then return '{"ok":true,"replayed":true}'::jsonb; end if; raise exception 'LEGACY_ALREADY_ARCHIVED'; end if;
 insert into game_v23.legacy_profiles(uid,profile,source) values(u,p_profile,'browser');
 return '{"ok":true}'::jsonb;
end$$;
create function public.ce25_export_legacy() returns jsonb language plpgsql security definer set search_path='' as $$declare u uuid:=game_v23.actor(); begin return (select profile from game_v23.legacy_profiles where uid=u); end$$;
-- Expose summary only; full archive retrieved separately.
alter function public.ce25_city_state() set search_path='';
create function public.ce25_state() returns jsonb language plpgsql security definer set search_path='' as $$declare u uuid:=game_v23.actor(); x jsonb; begin
 x:=public.ce25_city_state();
 return jsonb_set(x,'{legacy}',coalesce((select jsonb_build_object('source',source,'saved_at',saved_at,'character',jsonb_build_object('name',left(profile->'character'->>'name',40),'cash',profile->'character'->'cash','savings',profile->'character'->'savings','debt',profile->'character'->'debt','housingId',profile->'character'->'housingId')) from game_v23.legacy_profiles where uid=u),'null'::jsonb));
end$$;
revoke all on function public.ce25_city_state(),public.ce25_archive_legacy(jsonb),public.ce25_export_legacy(),public.ce25_state() from public,anon,authenticated;
grant execute on function public.ce25_archive_legacy(jsonb),public.ce25_export_legacy(),public.ce25_state() to authenticated;
revoke all on function game_v23.assign_city() from public,anon,authenticated;
select cron.schedule('chrono-v25-city-tick','*/5 * * * *','select game_v23.city_tick()');
notify pgrst,'reload schema';
commit;