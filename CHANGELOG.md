# Changelog

Notable shipped arcs, oldest first. Details live in [`DocuTrust/docs/`](DocuTrust/docs/).

## Microservices split — November 2026

- Extracted the modular monolith (`baseline-monolith-working` tag) into a Maven multi-module server: `shared`, `core-service`, `auth-service`, `gateway` (+ `vault-service` / `admin-service` stubs for later slices).
- Built the pure-JDK 21 gateway reverse proxy (port 8080): RC-1 exact-match for `POST /api/auth/accept-invite` → core, `/api/auth/*` prefix → auth, everything else → core; byte-for-byte forwarding, `X-Forwarded-For` recomputed, 25 MB body cap with `413`, self-owned `502 BAD_GATEWAY` envelope.
- Moved the 19 `/api/auth/*` routes into auth-service (port 8081, never runs migrations); core-service keeps 59 routes on port 9000 and owns migrations + the 60-second `ExpiryScheduler`.
- Cross-service JWT validation via one shared `JWT_SECRET`; one shared PostgreSQL database with per-service HikariCP pools (`DB_POOL_MAX ≤ 5`).

## UI redesign — parchment, ink & seal

- Replaced the default Expo look with the parchment/ink/seal theme: `palette.js` tokens (`#F7F3EA` parchment, `#0E1B2C` ink, `#D9A441` amber seal, coral/sage/line/cream companions) across all mobile components, screens, `app.json` backgrounds and the splash.
- Designed the canonical DocuTrust mark — a notary seal with an engraved check — and shipped it as the mobile `Logo` component and app icon set.
- Rebuilt the public verification web experience on the same tokens, including class-based dark mode (toggle persisted to `localStorage` under `docutrust-theme`, follows `prefers-color-scheme` by default, pre-paint swap so dark mode never flashes).

## v4.0-storage — 2026-12-04

- Introduced the `BlobStore` strategy interface (`put/get/delete/exists`, streaming-only contract) between `FileVault` and storage; selected per boot by `STORAGE_MODE`.
- Added `S3BlobStore` (AWS SDK 2.25.0, path-style addressing, endpoint override — Backblaze B2 first) alongside the existing `LocalBlobStore` disk backend; production moved to B2 because Render free instances have no persistent disk.
- Added profile avatars: `POST /api/profile/avatar` (2 MB JPEG/PNG/WebP, magic-byte checked) storing raw bytes under `avatars/<userId>.<ext>`, public `GET /api/public/avatars/:userId`, `users.avatar_key` column (migration V13).
- Added verification version pinning groundwork shipped earlier in V09 (`verification_requests.version_id`) — proof links stay bound to the exact version minted, `superseded` flag when a newer version exists.

## v4.1-brand — 2026-12-05

- Shipped `scripts/gen-brand-assets.mjs`: dependency-free PNG generator that rasterizes the canonical seal into all five brand assets (mobile icon / adaptive icon / splash icon, web favicon / Apple touch icon), sharing the exact geometry of `Logo.js` and `Logo.jsx`.
- Launched the public verification website (`web/`): Next.js 16 App Router + Tailwind v4 at https://docutrust-verify.vercel.app — paste a link or token, status badge, sealed metadata, copyable SHA-256, upload-to-compare digest check.
- Made the web proxy cold-start-resilient: `backendFetch` retries 502/503/504 and network errors with exponential backoff inside a 55 s budget (per-attempt timeout ≤ 9 s), answering its own `503 UNAVAILABLE` envelope only when the budget is exhausted — Render cold starts never surface as errors.
- Mobile `eas.json` release profiles now bake the Render gateway URL (`EXPO_PUBLIC_API_URL=https://docutrust-backend-jafu.onrender.com`) into preview/production builds.
