# V3.1 — Babylon City Prototype

Frontend-only upgrade. Existing Supabase Auth, RPCs, economy, academy, leaderboard and all 34 regions remain unchanged. No SQL migration required.

Hanoi is the first actual Babylon.js WebGL city: orbit/zoom/pan camera, nine clickable lots (eight unique module destinations), procedural low-poly buildings, trees, fountain, roads, water, shadows, day/night and animated six vehicles and eight pedestrians. These are decorative, not simulated autonomous residents or transport. Existing public facility levels and home type influence geometry. All other regions retain V3.0 SVG. Building selection routes to existing functional modules; no new financial mutation.

Babylon.js 9.38.0 loaded lazily from pinned jsDelivr npm distribution for prototype. No additional server or build configuration. Production hardening should self-host the pinned package and optimize static mesh batching. SVG remains available when unsupported, load fails, context is lost or user chooses 2.5D. Engine disposed on render/navigation/logout; generation check avoids stale async mounts. Motion respects existing preference and reduced motion at mount. Day/night auto uses last server timestamp in Vietnam time. Fullscreen depends on browser support.

Verification: 12 JS/mock Babylon and integration assertions passed, 704 mesh objects constructed in mock test, module picking metadata, day/night material assignments, motion calls, fallback markup, script order and mount/dispose wiring checked. Not an actual GPU render test, performance benchmark, physical phone or authenticated browser E2E. Cloudflare publication separately requires confirmation.

## User test
Open production URL, log in existing account, visit Hanoi on map or dashboard if Hanoi resident. Drag to orbit, scroll/pinch zoom, right drag pan, choose building or dock button. Change day/night, toggle effects, reset camera, switch to 2.5D, try fullscreen. Visit another region and return. Check existing transactions. On low-performance devices use 2.5D. The underlying game state remains authoritative in Supabase.
