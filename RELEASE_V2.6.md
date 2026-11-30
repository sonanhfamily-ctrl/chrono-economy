# Chrono Economy V2.6 — Global Economy Beta
Applied to existing Supabase Chrono Economy project. All V2.3–V2.5 tables, accounts and archive remain in place. Root website is unified V2.6.

## Migrations in order
09_global_economy.sql: finite inventory investment market, intercity delivery, policy, fallback NPC store, causal chain and state API.
10_global_guard.sql: corrected PL/pgSQL name ambiguity; required before running global_tick.
11_advanced_academy.sql: 540 advanced sample questions + five fresh numeric scenarios per level 2–10 exam; starts five-minute global job.
12_admin_monitor.sql: read-only aggregate admin monitor. Only a trusted Auth app_metadata chrono_admin=true enables it; no account is promoted automatically.

## Rules
Six fictitious assets CEFOOD, CEWOOD, CETECH, CEGREEN, CEINDEX, CEBOND. No real securities, blockchain, cash conversion or real-price feed. Market seed CE$200,000 transferred from bank. Holdings + available inventory = issued units. 1% rounded-up trade fee; no shorts or leverage; stale quote rejected; reserve limits buybacks. Prices change once per game day (8 real hours), capped daily movement ±6%, price floor 50% and ceiling 300% of base. Cost basis excludes fees. Economic conditions are heuristic, not actual macro indicators.
Intercity listings require freight 2–3% into destination city treasury, immediate delivery into personal inventory, no physical route time simulation. Ordinary local market cannot bypass freight. Market store supplies limited stock at 125% of reference price; rule-based NPC factory uses real raw stock and funds. Initial stock is simulation seed. No LLM service or advanced autonomous NPC businesses.
Savings 0.05–0.20% per game day, max CE$20/day, funded by bank (limited by reserve). New loans charge origination fee 0.75–2%; existing principal unchanged. Existing taxes remain unchanged. Delayed two-stage butterfly events reveal only a generic signal before publication. All data is simulated.
Academy: 570 seed questions (30 introductory + 540 numerical examples), generated numerical cases for advanced sessions. These are educational exercises, not comprehensive professional syllabi or secure external certifications. Public source contains generators; server grading and answer privacy do not prevent studying the algorithm or using AI.
Admin view is read-only; no account has been assigned admin by this release. Set app_metadata only via authorized Auth administration, never user_metadata or client writes.

## Verification
Live Supabase integration test passed and rolled back: investment buy/sell, replay, oversell, stale quote, loan fee, NPC store, freight bypass prevention, cross-city purchase, portfolio privacy, level-2 exam, interest, repeated daily tick, conserved money and issued units. Ordinary user cannot obtain admin aggregates; unrevealed signals omit titles and impact. Post-deploy audit: 2 Auth accounts, 0 players (same as before release), 6 assets, 570 seed questions, total 220000000 cents, 0 imbalanced wallets/asset counts, 4 active cron tasks, all private game tables RLS enabled and anonymous RPC disabled. JavaScript syntax and 12 mock-DOM tab render tests pass. Not load tested or tested on real phones. Cloudflare external deployment must still be checked.

Security advisor warnings: authenticated SECURITY DEFINER RPC endpoints are intentional with explicit actor checks, private no-policy tables are intentional deny-by-default; leaked-password protection was already disabled and not modified.
