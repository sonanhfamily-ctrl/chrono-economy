begin;
select game_v23.lock_world();
alter table game_v23.questions drop constraint questions_track_check;
alter table game_v23.questions add constraint questions_track_check check(track in ('finance','tech','green','leadership','health','policy','marketing','law','manufacturing','hospitality'));
alter table game_v23.questions add column source_url text, add column explanation text;
drop trigger advanced_exam_questions on game_v23.exams;
CREATE OR REPLACE FUNCTION game_v23.life_action(u uuid, a text, p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$declare w text:=game_v23.player_wallet(u); d bigint:=game_v23.day_now(); e game_v23.event_templates%rowtype; ex game_v23.exams%rowtype; q record; t text; lev int; ids bigint[]; perms jsonb:='[]'; opts jsonb; ordered jsonb; result jsonb:='[]'; perm int[]; i int:=0; j int; ans int; v_score int:=0; v_choice text; begin
 if a not in ('eat','rest','free_activity','event_open','event_choose','city_order','exam_start','exam_submit','life_refresh') then return game_v23.production_action(u,a,p); end if;
 perform game_v23.refresh_life(u);
 case a
 when 'life_refresh' then null;
 when 'eat' then perform game_v23.stock_add(w,'meal',-1); update game_v23.life set hunger=least(100,hunger+30) where uid=u;
 when 'rest' then if exists(select 1 from game_v23.shifts where worker=u and not done) then raise exception 'SHIFT_ACTIVE'; end if; update game_v23.life set resting_until=now()+interval '160 minutes' where uid=u and resting_until is null; if not found then raise exception 'ALREADY_RESTING'; end if;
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
 end case; return jsonb_build_object('ok',true); end$function$;

create function public.ce29_state() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor();begin
return jsonb_build_object('version','2.9','has_password',exists(select 1 from auth.users where id=u and coalesce(encrypted_password,'')<>''),'bank',(select jsonb_agg(to_jsonb(t) order by track,level) from (select track,level,count(*) as questions,count(source_url) as sourced from game_v23.questions group by track,level)t),'sources',(select jsonb_agg(to_jsonb(t)) from (select distinct track,source_url from game_v23.questions where source_url is not null)t),
'ranking',(with scores as (select p.uid,p.name,coalesce(c.name,'Hà Nội') city,coalesce(w.balance,0)+coalesce(s.balance,0)-p.debt+coalesce((select sum(h.qty*a.price) from game_v23.global_holdings h join game_v23.global_assets a on a.code=h.code where h.uid=p.uid),0) wealth,coalesce((select sum(level) from game_v23.skills k where k.uid=p.uid),0) education,coalesce((select points from game_v23.society_reputation r where r.uid=p.uid),0) reputation,(select count(*) from game_v23.companies co where co.owner=p.uid) companies from game_v23.players p left join game_v23.wallets w on w.id=game_v23.player_wallet(p.uid) left join game_v23.wallets s on s.id='s:'||p.uid left join game_v23.city_members m on m.uid=p.uid left join game_v23.city_catalog c on c.code=m.city), ranked as (select *,rank() over(order by wealth desc) wealth_rank,rank() over(order by education desc) education_rank,rank() over(order by reputation desc) reputation_rank,rank() over(order by companies desc) companies_rank from scores) select jsonb_build_object('total',count(*),'rows',coalesce(jsonb_agg((to_jsonb(r)-'uid')||jsonb_build_object('mine',uid=u)) filter(where least(wealth_rank,education_rank,reputation_rank,companies_rank)<=50 or uid=u),'[]'::jsonb)) from ranked r));
end$$;
revoke all on function public.ce29_state() from public,anon,authenticated;
grant execute on function public.ce29_state() to authenticated;
notify pgrst,'reload schema';
commit;