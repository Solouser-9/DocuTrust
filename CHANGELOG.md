# Changelog

Notable shipped arcs. Details live in [`DocuTrust/docs/`](DocuTrust/docs/).

## Pass F UI unification, Phase 5 actualization & Avatar UX — December 2026

- **Pass F — Vault.io-modern palette:** the warm parchment/ink/gold theme is fully retired. `mobile/src/core/theme/palette.js` now ships the Vault.io-modern scheme — `ink` `#0F172A` (slate-900), `parchment` `#F8FAFC` (slate-50), `amber` `#2563EB` (blue-600, the one royal-blue accent) with red = destructive / green = success companions. Token key names are unchanged, so every screen kept working; the same values live in the web `@theme` tokens (`web/app/globals.css`) and the brand-asset generator constants, and `app.json` backgrounds + splash now sit on `#F8FAFC`.
- **Mobile dark mode:** `ThemeProvider` drives system-following dark mode (`userInterfaceStyle: "automatic"` in `app.json`) using the full dark scheme exported alongside the light one (deep-navy canvas, paper cards, blue-500 accent); every text pair is WCAG AA on canvas, cards and chips.
- **Phase 5:** `expo-haptics` feedback on all core interactions; shared element hero transitions via `sharedTransitionTags` for Documents, Folders and Shares.
- **Avatar UX upgrade:** the `Avatar` component handles absolute URLs, cache busting and error fallbacks; `ProfileScreen` uploads avatars through a native Action Sheet (Camera / Library).

## Microservices split — November 2026

- Extracted the modular monolith (`baseline-monolith-working` tag) into a Maven multi-module server: `shared`, `core-service`, `auth-service`, `gateway` (+ `vault-service` / `admin-service` stubs for later slices).
- Built the pure-JDK 21 gateway reverse proxy (port 8080): RC-1 exact-match for `POST /api/auth/accept-invite` → core, `/api/auth/*` prefix → auth, everything else → core; byte-for-byte forwarding, `X-Forwarded-For` recomputed, 25 MB body cap with `413`, self-owned `502 BAD_GATEWAY` envelope.
- Moved the 19 `/api/auth/*` routes into auth-service (port 8081, never runs migrations); core-service keeps 59 routes on port 9000 and owns migrations + the 60-second `ExpiryScheduler`.
- Cross-service JWT validation via one shared `JWT_SECRET`; one shared PostgreSQL database with per-service HikariCP pools (`DB_POOL_MAX ≤ 5`).

## UI redesign — seal mark & themed shell (superseded by the Vault.io-modern palette)

- Replaced the default Expo look with a themed shell driven by `palette.js` tokens across all mobile components, screens, `app.json` backgrounds and the splash. The token names minted here (`ink`, `parchment`, `amber`, plus coral/sage/line/cream companions) are still the contract today — only their values moved when the Vault.io-modern palette landed (see the newest entry above).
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
