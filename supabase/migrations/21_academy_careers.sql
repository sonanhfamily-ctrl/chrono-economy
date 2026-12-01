begin;
select game_v23.lock_world();

create table game_v23.career_tasks (
 code text primary key,
 track text not null check(track in ('finance','tech')),
 cert_level int not null check(cert_level between 1 and 10),
 title text not null,
 scenario text not null,
 options jsonb not null check(jsonb_array_length(options)=3),
 correct int not null check(correct between 0 and 2),
 feedback text not null,
 pay bigint not null check(pay between 1 and 3500),
 energy int not null check(energy between 1 and 30)
);
insert into game_v23.career_tasks values
 ('cash_plan','finance',1,'Lập kế hoạch dòng tiền','Tiền thu của cửa hàng về tuần sau, còn tiền thuê đến hạn hôm nay. Bạn nên xem bảng nào trước?',
  '["Lịch thu chi theo ngày","Số lượt khách ghé qua","Danh sách đồ trang trí"]',0,'Hãy đối chiếu ngày có tiền thực thu với ngày phải thanh toán.',1200,10),
 ('cost_review','finance',3,'Rà soát chi phí','Một mặt hàng bán rất chạy nhưng lợi nhuận thấp. Dữ liệu nào giúp kiểm tra nguyên nhân?',
  '["Chỉ số lượt xem","Giá bán và chi phí đầy đủ mỗi đơn vị","Số nhân viên của đối thủ"]',1,'Cần tính phần còn lại sau khi trừ chi phí trên mỗi đơn vị.',2200,16),
 ('quality_check','tech',1,'Kiểm tra dữ liệu','Danh sách kho có đơn hàng lặp cùng mã. Bạn nên làm gì trước khi sửa?',
  '["Xóa ngay toàn bộ dòng trùng","Đổi mã ngẫu nhiên","Đối chiếu dữ liệu nguồn và quy tắc mã duy nhất"]',2,'Hãy xác định dòng trùng là lỗi hay là hai giao dịch cần phân biệt.',1200,10),
 ('release_check','tech',3,'Kiểm tra bản phát hành','Tính năng mới chạy trên máy phát triển nhưng lỗi trên điện thoại. Bước nào hợp lý nhất?',
  '["Tái hiện trên thiết bị thử nghiệm và ghi kết quả","Phát hành cho mọi người ngay","Bỏ bước kiểm thử trên điện thoại"]',0,'Cần tái hiện lỗi trên môi trường gặp lỗi trước khi sửa và kiểm thử lại.',2200,16);

create table game_v23.career_rewards (
 uid uuid not null references game_v23.players,
 game_day bigint not null,
 track text not null check(track in ('finance','tech')),
 code text not null references game_v23.career_tasks,
 paid bigint not null check(paid>0),
 completed_at timestamptz not null default now(),
 primary key(uid,game_day,track)
);
alter table game_v23.career_tasks enable row level security;
alter table game_v23.career_rewards enable row level security;
revoke all on game_v23.career_tasks,game_v23.career_rewards from public,anon,authenticated;

create function game_v23.finish_career_task(u uuid,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare task game_v23.career_tasks%rowtype; d bigint:=game_v23.day_now(); l game_v23.life%rowtype;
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
 insert into game_v23.career_rewards(uid,game_day,track,code,paid) values(u,d,task.track,task.code,task.pay);
 perform game_v23.money('treasury',game_v23.player_wallet(u),task.pay,'career_task',u);
 update game_v23.life set energy=energy-task.energy where uid=u;
 return jsonb_build_object('ok',true,'paid',task.pay,'energy',task.energy);
end$$;
revoke all on function game_v23.finish_career_task(uuid,jsonb) from public,anon,authenticated;

create function public.ce36_career_state() returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=game_v23.actor(); d bigint:=game_v23.day_now();
begin
 return jsonb_build_object(
  'tasks',(select jsonb_agg(jsonb_build_object('code',code,'track',track,'level',cert_level,'title',title,
    'scenario',scenario,'options',options,'pay',pay,'energy',energy) order by track,cert_level)
    from game_v23.career_tasks),
  'completed',coalesce((select jsonb_agg(jsonb_build_object('track',track,'code',code,'pay',paid) order by track)
    from game_v23.career_rewards where uid=u and game_day=d),'[]'::jsonb)
 );
end$$;
revoke all on function public.ce36_career_state() from public,anon,authenticated;
grant execute on function public.ce36_career_state() to authenticated;

create or replace function game_v23.extra_action(u uuid,a text,p jsonb) returns jsonb
language plpgsql set search_path='' as $$begin
 if a='career_task' then return game_v23.finish_career_task(u,p); end if;
 if a='vn_buy' then return game_v23.vn_buy(u,p); end if;
 return game_v23.extra_action_v27(u,a,p);
end$$;

notify pgrst,'reload schema';
commit;
