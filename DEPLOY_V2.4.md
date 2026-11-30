# Chrono Economy V2.4 — Social Life Beta

This branch preserves the current root index.html and adds social.html. Cloudflare Pages can deploy the branch as a preview using the existing output root. Do not merge before migrations and staging checks pass.

## Supabase deployment
1. Back up the current database; use a separate staging project or database branch first.
2. V2.4 depends on the previous V2.3 Cloud Release ZIP, which was delivered separately. In Supabase SQL Editor inspect `select to_regclass('game_v23.world');`. If missing, run the previous ZIP's migrations/01_core.sql, 02_production.sql and 03_living.sql in order. If it exists, check `select stage from game_v23.world where id=1;`; must be 2.3c. Do not rerun installed migrations. If partially installed, inspect and reconcile manually.
3. Run supabase/04_social.sql once. This additive migration creates 11 social tables, uses the existing wallets and journal, and replaces only the V2.3 extension dispatcher and life refresh. It does not replace the legacy public tables. Stage remains 2.3c for compatibility with the prior UI; the social API reports 2.4.
4. Optional: run supabase/05_social_jobs.sql, enable pg_cron, then run the commented cron.schedule statement separately. Keep prior V2.3 production Cron only if installed and verified.
5. In staging create two new confirmed email test accounts. Replace the UUID literals in SOCIAL_STAGING_SMOKE.sql and run. It rolls back all fixture changes. Then run SOCIAL_AUDIT.sql. Test as actual users in two browsers, including Auth, no direct writes, service refunds and repeat submissions.
6. Set staging public URL and publishable key in social-config.js on a staging-only branch, or enter staging configuration in the UI using a fresh browser profile. Current branch reuses the existing public project configuration; never put a service-role/secret key in GitHub. Add the preview social.html URL to Supabase Auth redirect allowlist. Do not test against production unintentionally.
7. Confirm preview works; apply reviewed migrations to production (after backup), then merge PR to main to trigger the existing Cloudflare Pages build. Confirm the actual build and smoke-test production. Rollback UI by reverting the merge; keep journal and tables rather than deleting money history. Pause economy with game_v23.world.paused if needed and unschedule optional social Cron.

## Features and balancing
- Housing: free studio, flat CE$250, house CE$900; 1/3/4 furniture slots. Upgrades only, no resales/rent yet.
- Furniture consumes an actual furniture item from V2.3 market inventory. Bed +15 on completed rest; desk +10 fun, plant +10 social, kitchen +10 hunger during cooldown-limited home activity.
- 14 NPCs; +10 points per NPC per game day; marriage with NPC at >=85 points and flat/house, CE$100; up to 2 simulated children in house, CE$150 each. Optional daily family activity CE$6 + CE$3/child. No real-player marriage or child aging yet.
- Friendship requires recipient acceptance; either participant can remove. Limit 50 relationships/invitations per account.
- Services require verified level 1 certificate (only level 1 currently released). Prices CE$5–50; buyer funds held in dedicated social_escrow; provider may deliver after 20 real minutes; pending order expires after 8 hours; buyer can accept, or provider can settle 20 minutes after delivery; optional Cron handles expiry/settlement. 5% fee goes to treasury (integer cents, rounded down). The deliverable is simulated, with +10 fun for buyer at settlement; no uploaded files, free chat, external advice or real money.
- Online tabs: housing, family, friends, services, economy (bank, jobs, companies, inventory, production, goods), academy. Prior legacy game remains available. New online wallet is not the legacy wallet; no unverified asset migration.
- Security: confirmed Auth, existing transactional request UUID idempotency, world lock, private schema, RLS/no client write grants, explicit role checks, bounded prices and cooldowns. No guarantee against multi-account collusion.

## Verification status
JavaScript compiled successfully and six tab rendering smoke cases passed with mocked data and DOM, including escaping malicious-looking user text. PostgreSQL migration and two-user smoke SQL are supplied but NOT executed against a real Supabase project yet. Cloudflare preview and production deployment are not verified. PR intentionally draft until staging validation.
