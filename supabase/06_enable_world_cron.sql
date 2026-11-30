-- Applied 2026-11-30 on chrono economy.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('chrono-v23-world-tick','*/5 * * * *','select game_v23.tick()');
select cron.schedule('chrono-v24-social-due','*/5 * * * *','select game_v23.sl_due()');
