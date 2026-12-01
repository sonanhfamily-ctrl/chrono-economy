-- Replace the UUIDs with two verified staging users who have characters and no daily attempts.
begin;
do $$
declare
  a uuid:='00000000-0000-0000-0000-000000000001';
  b uuid:='00000000-0000-0000-0000-000000000002';
  d bigint:=game_v23.day_now();
  sudoku_a jsonb; sudoku_b jsonb; mines_a jsonb; mines_b jsonb;
  answer text; first_result jsonb; repeated_result jsonb;
begin
  if (select count(*) from auth.users u join game_v23.players p on p.uid=u.id
      where u.id in (a,b) and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false))<>2 then
    raise exception 'Cần hai tài khoản thử đã xác minh và có nhân vật.';
  end if;
  if exists(select 1 from game_v23.arcade_daily_completion where uid in (a,b)) or
     exists(select 1 from game_v23.arcade_daily_mine_attempt where uid in (a,b)) then
    raise exception 'Dùng hai tài khoản thử chưa chơi thử thách.';
  end if;
  if has_function_privilege('anon','public.ce44_daily_history(bigint)','execute') or
     has_table_privilege('authenticated','game_v23.arcade_daily_mine_board','select') then
    raise exception 'Sai quyền đọc dữ liệu thử thách.';
  end if;

  perform set_config('request.jwt.claim.sub',a::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated')::text,true);
  sudoku_a:=public.ce44_daily_state('sudoku','basic');
  mines_a:=public.ce44_daily_mines(d,'basic','reveal',40,null);
  select solution into answer from game_v23.daily_sudoku(d,'basic');
  first_result:=public.ce44_daily_sudoku(d,'basic',answer);
  repeated_result:=public.ce44_daily_sudoku(d,'basic',answer);
  if first_result->>'completed_at' is null or first_result is distinct from repeated_result or
     jsonb_array_length(public.ce44_daily_history()->'items')<1 or
     (select count(*) from game_v23.arcade_daily_completion where uid=a and day=d and game='sudoku' and level='basic')<>1 then
    raise exception 'Nộp lại Sudoku phải giữ nguyên bản ghi hoàn thành.';
  end if;

  perform set_config('request.jwt.claim.sub',b::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'role','authenticated')::text,true);
  sudoku_b:=public.ce44_daily_state('sudoku','basic');
  if sudoku_a->>'code' is distinct from sudoku_b->>'code' or sudoku_a->>'givens' is distinct from sudoku_b->>'givens' or
     sudoku_b->>'completed_at' is not null or jsonb_array_length(public.ce44_daily_history()->'items')<>0 then
    raise exception 'Cần cùng đề Sudoku và lịch sử riêng theo tài khoản.';
  end if;
  mines_b:=public.ce44_daily_mines(d,'basic','reveal',40,null);
  if mines_a->>'code' is distinct from mines_b->>'code' or mines_a->'cells' is distinct from mines_b->'cells' or
     (mines_b->'cells'->40) is distinct from '0'::jsonb or mines_b->>'hit' is not null then
    raise exception 'Dò mìn cần cùng bàn và ô mở đầu an toàn.';
  end if;
end$$;
rollback;
