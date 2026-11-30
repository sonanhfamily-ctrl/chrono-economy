# V2.5 Smart Cities — production release

Applied to the existing chrono economy Supabase database on 2026-11-30. Preserve V2.3/V2.4 schema and all existing Auth accounts. The site root now serves the unified V2.5 client; social.html redirects with query/hash preserved. No legacy database table or Git history was deleted.

## Migration
- 07_smart_cities.sql: archives all 14 legacy public tables in a private schema, revokes old client writes, creates cities, local public budgets, votes, infrastructure, public work and legacy profile storage.
- 08_city_archive_and_cron.sql: assigns new residents to Hanoi, accepts private browser save archives, allows exporting one's own archive, enables five-minute city processing.
- Existing world and service jobs stay enabled.
- All cities share the V2.3 marketplace, banking system and social services. City-level voting, public funds and infrastructure are independent; this is not physical database sharding.
- CE$10,000 per city is transferred from the existing treasury, not minted. Projects are selected by one vote per resident per 3 game days; ties do not spend funds. Public work pays CE$9 net per game day after a 20-minute real-time wait.
- Legacy server tables contained no player profiles, financial transactions or investments; one macro-state record was archived. No financial balance was imported. Existing V2.3/V2.4 progress stays in place. Local browser saves are not accessible from server: select the archive tab to save the complete JSON under your own Auth account or import a previously exported JSON. Unverified money and skill levels never affect the online economy.
- Old deployment origins have independent browser storage. On the old origin, export the localStorage key chrono_economy_v2_cycle_fog_v8 as JSON before abandoning it. Never clear browser storage before saving.
- SQL integration test against real database passed (rolled back all test writes). Verified: two existing Auth users, 14 archive tables, zero unbalanced wallets, three active scheduled tasks, no anonymous RPC permission, no authenticated access to legacy archive schema.
- Browser JS syntax checked. Cloudflare deployment is managed by existing GitHub Pages integration; check actual production deployment and sign-in before announcing availability. No Cloudflare credentials or private keys were added.
