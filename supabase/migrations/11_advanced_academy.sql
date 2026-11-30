begin;
-- 10 distinct numerical case studies per advanced level and track.
-- Public repository contains the generation rules, so this is educational assessment, not a secure professional exam.
insert into game_v23.questions(track,level,question,options,answer)
select tr.track,lv,
 case tr.track
 when 'finance' then format('Cấp %s · Doanh thu %s CE$, tổng chi phí %s CE$. Lợi nhuận trước thuế là bao nhiêu?',lv,v.a+v.b,v.b)
 when 'tech' then format('Cấp %s · Máy chủ xử lý %s yêu cầu/phút trong %s phút. Tổng số yêu cầu?',lv,v.a,v.b)
 when 'green' then format('Cấp %s · %s hộ gia đình, mỗi hộ tiết kiệm %s kWh/tháng. Tổng điện tiết kiệm?',lv,v.a,v.b)
 when 'leadership' then format('Cấp %s · %s nhóm, mỗi nhóm xử lý %s nhiệm vụ. Tổng số nhiệm vụ?',lv,v.a,v.b)
 when 'health' then format('Cấp %s · Trạm y tế mô phỏng có %s nhân viên, mỗi người phục vụ %s lượt. Tổng lượt phục vụ?',lv,v.a,v.b)
 else format('Cấp %s · Thành phố thu %s CE$, chi %s CE$. Thặng dư ngân sách?',lv,v.a+v.b,v.b) end,
 jsonb_build_array(v.correct::text,(v.correct+v.b)::text,(v.correct+v.a+1)::text,(v.correct-1)::text),0
from unnest(array['finance','tech','green','leadership','health','policy']) tr(track)
cross join generate_series(2,10) lv cross join generate_series(1,10) k
cross join lateral (select (lv*7+k*3)::int a,(lv*5+k*2)::int b,
 case when tr.track in ('finance','policy') then lv*7+k*3 else (lv*7+k*3)*(lv*5+k*2) end correct)v;
-- Give each advanced exam a fresh set of five generated cases before the exam row is saved.
-- This avoids identical recurring questions, while keeping the existing server-side grader.
create function game_v23.generate_advanced_exam() returns trigger language plpgsql set search_path='' as $$
declare i int; a int; b int; z int; q text; qid bigint; ids bigint[]:='{}'; opts jsonb;
begin
 if new.level<2 then return new; end if;
 for i in 1..5 loop
  a:=new.level*11+floor(random()*80)::int+i*100; b:=new.level*3+floor(random()*30)::int+1;
  if new.track in ('finance','policy') then z:=a; else z:=a*b; end if;
  q:=case new.track
   when 'finance' then format('Tình huống %s: doanh thu %s CE$, chi phí %s CE$. Lợi nhuận trước thuế?',i,a+b,b)
   when 'tech' then format('Tình huống %s: %s máy, mỗi máy xử lý %s yêu cầu. Tổng yêu cầu?',i,a,b)
   when 'green' then format('Tình huống %s: %s hộ tiết kiệm %s kWh mỗi hộ. Tổng kWh?',i,a,b)
   when 'leadership' then format('Tình huống %s: %s nhóm xử lý %s nhiệm vụ mỗi nhóm. Tổng nhiệm vụ?',i,a,b)
   when 'health' then format('Tình huống %s: %s điểm phục vụ mô phỏng, mỗi điểm tiếp nhận %s lượt. Tổng lượt?',i,a,b)
   else format('Tình huống %s: thu ngân sách %s CE$, chi %s CE$. Thặng dư?',i,a+b,b) end;
  opts:=jsonb_build_array(z::text,(z+b)::text,(z+a+1)::text,(z-1)::text);
  insert into game_v23.questions(track,level,question,options,answer) values(new.track,new.level,q,opts,0) returning id into qid;
  ids:=array_append(ids,qid);
 end loop;
 new.question_ids:=ids; return new;
end$$;
create trigger advanced_exam_questions before insert on game_v23.exams for each row execute function game_v23.generate_advanced_exam();
revoke all on function game_v23.generate_advanced_exam() from public,anon,authenticated;
-- Schedule after successful tick and integration verification.
select cron.schedule('chrono-v26-global-tick','*/5 * * * *','select game_v23.global_tick()');
notify pgrst,'reload schema';
commit;