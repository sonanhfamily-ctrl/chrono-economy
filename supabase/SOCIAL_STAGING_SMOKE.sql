-- Run only in staging. Two verified TEST Supabase users, not real users.
-- Replace the two UUID literals below. All writes roll back.
begin;
do $$
declare a uuid:='00000000-0000-0000-0000-000000000001'; b uuid:='00000000-0000-0000-0000-000000000002'; s uuid; o uuid; req uuid; total bigint; amt bigint; before_b bigint;
begin
 if a=b or (select count(*) from auth.users where id in(a,b) and email_confirmed_at is not null)<>2 then raise exception 'REPLACE_TEST_UUIDS'; end if;
 perform game_v23.lock_world();
 select sum(balance) into total from game_v23.wallets;
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 perform public.ce23_action(gen_random_uuid(),'join','{"name":"Social Test A"}');
 perform set_config('request.jwt.claim.sub',b::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 perform public.ce23_action(gen_random_uuid(),'join','{"name":"Social Test B"}');
 -- Use fresh accounts, seed certification only inside the rolled-back fixture.
 insert into game_v23.skills values(b,'tech',1) on conflict(uid,track) do update set level=greatest(game_v23.skills.level,1);
 perform public.ce23_action(gen_random_uuid(),'sl_service_list','{"track":"tech","price":1000}');
 select id into s from game_v23.sl_services where provider=b and track='tech';
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 req:=gen_random_uuid();
 perform public.ce23_action(req,'sl_order',jsonb_build_object('service',s,'price',1000));
 perform public.ce23_action(req,'sl_order',jsonb_build_object('service',s,'price',1000));
 if (select count(*) from game_v23.sl_orders where buyer=a and provider=b and status='pending')<>1 then raise exception 'FAIL_REPLAY'; end if;
 select id into o from game_v23.sl_orders where buyer=a and provider=b and status='pending';
 begin
  perform public.ce23_action(gen_random_uuid(),'sl_deliver',jsonb_build_object('order',o));
  raise exception 'FAIL_BUYER_DELIVERY';
 exception when others then if sqlerrm<>'DELIVERY_UNAVAILABLE' then raise; end if; end;
 perform public.ce23_action(gen_random_uuid(),'sl_friend_request',jsonb_build_object('target',b));
 begin
  perform public.ce23_action(gen_random_uuid(),'sl_friend_accept',jsonb_build_object('target',b));
  raise exception 'FAIL_SELF_ACCEPT';
 exception when others then if sqlerrm<>'NO_REQUEST' then raise; end if; end;
 perform public.ce23_action(gen_random_uuid(),'sl_home_buy','{"code":"flat"}');
 begin
  perform public.ce23_action(gen_random_uuid(),'sl_marry','{"npc":1}');
  raise exception 'FAIL_MARRY_WITHOUT_RELATION';
 exception when others then if sqlerrm<>'RELATION_REQUIRED' then raise; end if; end;
 perform game_v23.stock_add(game_v23.player_wallet(a),'furniture',1);
 perform public.ce23_action(gen_random_uuid(),'sl_install','{"code":"bed"}');
 begin
  perform public.ce23_action(gen_random_uuid(),'sl_install','{"code":"bed"}');
  raise exception 'FAIL_DUPLICATE_ITEM';
 exception when others then if sqlerrm<>'ALREADY_INSTALLED' then raise; end if; end;
 perform set_config('request.jwt.claim.sub',b::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
 perform public.ce23_action(gen_random_uuid(),'sl_friend_accept',jsonb_build_object('target',a));
 begin
  perform public.ce23_action(gen_random_uuid(),'sl_deliver',jsonb_build_object('order',o));
  raise exception 'FAIL_EARLY_DELIVERY';
 exception when others then if sqlerrm<>'DELIVERY_UNAVAILABLE' then raise; end if; end;
 -- Simulate elapsed server time inside the test fixture.
 update game_v23.sl_orders set ready=now()-interval '1 minute' where id=o;
 perform public.ce23_action(gen_random_uuid(),'sl_deliver',jsonb_build_object('order',o));
 select balance into before_b from game_v23.wallets where id=game_v23.player_wallet(b);
 perform set_config('request.jwt.claim.sub',a::text,true);
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
 perform public.ce23_action(gen_random_uuid(),'sl_settle',jsonb_build_object('order',o));
 if (select balance from game_v23.wallets where id=game_v23.player_wallet(b))<>before_b+950 then raise exception 'FAIL_PAYMENT'; end if;
 begin
  perform public.ce23_action(gen_random_uuid(),'sl_settle',jsonb_build_object('order',o));
  raise exception 'FAIL_DOUBLE_PAYMENT';
 exception when others then if sqlerrm<>'SETTLEMENT_UNAVAILABLE' then raise; end if; end;
 if (select sum(balance) from game_v23.wallets)<>total then raise exception 'FAIL_MONEY_CONSERVATION'; end if;
 if (select balance from game_v23.wallets where id='social_escrow')<>coalesce((select sum(price) from game_v23.sl_orders where status in ('pending','delivered')),0) then raise exception 'FAIL_ESCROW'; end if;
 raise notice 'PASS: replay, permission, friendship, home, furniture, timing, settlement, conservation, escrow';
end$$;
rollback;
