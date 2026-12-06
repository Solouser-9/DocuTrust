# DocuTrust — Deployment

Production runs on four free/low-cost services. Nothing in this repository is tied to a specific vendor account except the URLs below, which are baked into `eas.json` (mobile release builds) and documented for the Vercel project.

| Piece | Provider | Address / id | Notes |
|---|---|---|---|
| Backend (gateway, auth-service, core-service) | Render, free tier | `https://docutrust-backend-jafu.onrender.com` | Three services built from `DocuTrust/server/Dockerfile`; free instances sleep when idle |
| Keep-warm pinger | cron-job.org | hits the Render URL periodically | Keeps the gateway from cold-starting; the web proxy additionally retries cold starts itself |
| Web verify site | Vercel | `https://docutrust-verify.vercel.app` | Root Directory `DocuTrust/web`, Node.js 22, Next.js preset |
| Database | Neon | PostgreSQL 16 | Both DB-touching services connect to the same database |
| Blob storage | Backblaze B2 | S3-compatible endpoint | `STORAGE_MODE=s3` in production |

## Render (backend)

- **Services:** gateway (:8080, the only public port the apps need), auth-service (:8081), core-service (:9000) — wired with `CORE_URL` / `AUTH_URL` pointing at each other's internal Render addresses.
- **Docker:** each service builds from `DocuTrust/server/Dockerfile` (multi-stage: Maven 3.9 + Temurin 21 build stage, JRE 21 runtime, shaded jars `docutrust-gateway.jar`, `docutrust-auth-service.jar`, `docutrust-core-service.jar`).
- **No persistent disk:** Render free instances have none, and redeploys would wipe it anyway. That is the decisive reason production must run `STORAGE_MODE=s3` — local-disk vault mode (`LocalBlobStore` + `VAULT_DIR`) is for local development only. Render's 512 MB free-tier RAM is also why every storage path streams and why the gateway buffers uploads with a hard 25 MB cap.
- **Migrations:** exactly one migrator — core-service boots with `MIGRATOR_ENABLED=true`; auth-service's migrator is hardcoded off.
- **Scheduler:** the 60-second `ExpiryScheduler` runs only in core-service (one JVM per environment).
- **Environment variables:** everything in the table below goes into each service's Render environment (same shared `JWT_SECRET` and `VAULT_KEY` on auth + core — required for cross-service JWT validation and MFA secret decryption).

### Required env vars (production values)

| Variable | Value in production |
|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | Neon connection details (pooled connection string) |
| `JWT_SECRET` | ≥ 32-char random string, identical on auth-service and core-service |
| `VAULT_KEY` | 44-char base64 (32 bytes), identical on auth-service and core-service |
| `STORAGE_MODE` | `s3` |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_PATH_STYLE` | Backblaze B2 endpoint, `auto` region, bucket + application key, path style `true` |
| `MAIL_MODE` | `live` (requires `NOTIX_API_KEY`, `NOTIX_SENDER_EMAIL`) — `dev` echoes codes in the `X-Dev-OTP` header instead of emailing |
| `CORS_ORIGIN` | web origin(s) as needed (default `*`) |
| `DB_POOL_MAX` | `5` per DB-touching service (2 services × 5 fits Neon's free-tier connection budget) |
| `MIGRATOR_ENABLED` | `true` on core-service only |
| `SEED_DEMO` | `false` (the server refuses to seed any non-localhost database anyway) |
| `PORT`, `CORE_URL`, `AUTH_URL` | gateway routing: public port + the two upstream URLs |

## Vercel (web)

- **Root Directory:** `DocuTrust/web` — the repo root is the monorepo, so the project must build only the web subtree.
- **Runtime:** Node.js 22; `vercel.json` pins `{"framework": "nextjs"}`.
- **Environment:** `API_URL=https://docutrust-backend-jafu.onrender.com`, set as a **server-side** variable. Route handlers under `app/api` read it via `lib/backend.js`; it is never exposed to the browser bundle.
- **Cold starts:** `backendFetch` retries 502/503/504 and network errors with exponential backoff inside a 55 s budget (per-attempt timeout ≤ 9 s), then answers its own `503 UNAVAILABLE` envelope. Render cold starts therefore never surface as errors to visitors. Both route handlers declare `dynamic = "force-dynamic"` and `maxDuration = 60`.

## Neon (PostgreSQL)

- One database, 15 tables, migrations `V01`–`V13` applied idempotently at boot by core-service (`Migrator` runs every `V*.sql` in sorted order).
- Connection budgeting: each DB-touching service runs a small HikariCP pool (`DB_POOL_MAX=5`); two pools fit the free tier.
- The schema itself enforces the invariants (CHECK constraints, append-only triggers on `document_history`/`audit_logs`, ownership columns) — see `DATABASE.md`.

## Backblaze B2 (blob storage)

One private bucket, addressed with path-style URLs through the S3-compatible endpoint. Key layout produced by the backend:

```
<2-hex>/<uuid>.bin        document versions — AES-256-GCM objects written by FileVault
                           (key = first 2 chars of the blob UUID + / + <uuid>.bin)
avatars/<userId>.<ext>    profile avatars — raw JPEG/PNG/WebP bytes, no encryption
                           (served publicly via GET /api/public/avatars/:userId)
```

Document objects are unreadable without `VAULT_KEY` (the IV+tag format is encrypted client-side of the store — inside the JVM before it reaches B2). Only avatar bytes are stored raw. `LocalBlobStore` mirrors exactly this key layout under `VAULT_DIR` for local development.

## Local alternatives

- `docker compose up --build` from the repo root starts gateway + auth + core against any PostgreSQL (Neon or a local container) with one shared vault volume; the app talks to `http://localhost:8080` only.
- Local development can keep `STORAGE_MODE=local` (`VAULT_DIR=./data/vault` resolved from `server/`) and `MAIL_MODE=dev` (codes logged + echoed in `X-Dev-OTP`, no network).
