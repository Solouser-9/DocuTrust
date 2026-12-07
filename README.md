# DocuTrust

A secure document vault with tamper-evident, seal-verified public proof links — files are encrypted on arrival (AES-256-GCM), shared through expiring / revocable / OTP-gated links, and verifiable by anyone with just a link and a token.

- **Mobile app (Expo / React Native):** vault client for documents, folders, shares, verification, orgs and admin
- **Public verify site (Next.js):** paste a proof link, see the verdict, optionally upload a copy for a byte-level digest comparison
- **Backend (pure Java 21, no Spring):** gateway + auth-service + core-service behind one address

| Live deployment | URL |
|---|---|
| Backend API (Render, free tier) | https://docutrust-backend-jafu.onrender.com |
| Public verification site (Vercel) | https://docutrust-verify.vercel.app |
| Database | PostgreSQL on Neon |
| Encrypted blob storage | Backblaze B2 (S3-compatible) via the `BlobStore` interface |

## Architecture

```
        ┌─────────────────────────────┐        ┌──────────────────────────────┐
        │  Mobile app (Expo / RN 0.88)│        │  Web verify site (Next.js 16)│
        │  EXPO_PUBLIC_API_URL        │        │  API_URL (server-side only)  │
        └──────────────┬──────────────┘        └──────────────┬───────────────┘
                       │                                      │ route handlers
                       │ HTTPS                                │ retry Render cold starts
                       ▼                                      ▼ (55 s budget, backoff)
        ┌─────────────────────────────────────────────────────────────────┐
        │                    GATEWAY  :8080  (pure Java 21)               │
        │   reverse proxy — forwards method/path/query/headers/body,      │
        │   recomputes X-Forwarded-For, rejects > 25 MB bodies (413),     │
        │   answers 502 BAD_GATEWAY itself when an upstream is down       │
        └──────────────┬──────────────────────────────────┬───────────────┘
          /api/auth/*  │                                  │  everything else
          (except the  │                                  │  + RC-1: POST
          RC-1 exact   │                                  │  /api/auth/accept-invite
          match)       ▼                                  ▼
   ┌────────────────────────┐              ┌────────────────────────────┐
   │  AUTH-SERVICE  :8081   │              │  CORE-SERVICE  :9000       │
   │  19 /api/auth/* routes │              │  59 routes: documents,     │
   │  + /api/health         │              │  folders, shares, public   │
   │  login · JWT · refresh │              │  links, verification,      │
   │  MFA · step-up · OTP   │              │  avatars, notifications,   │
   │  sessions              │              │  admin · org · health/meta │
   └───────────┬────────────┘              └──────────┬─────────────────┘
               │            shared JWT_SECRET         │ runs migrations (only)
               │            (cross-service validation)│ runs ExpiryScheduler (only)
               └──────────────────┬───────────────────┘
                 ┌────────────────▼─────────────────┐     ┌──────────────────────────┐
                 │  Neon PostgreSQL — 15 tables     │     │ BlobStore (STORAGE_MODE) │
                 │  migrations V01–V13 (idempotent) │     │ local VAULT_DIR  or  S3  │
                 │  constraints · triggers · views  │     │ (Backblaze B2 first)     │
                 └──────────────────────────────────┘     │ AES-256-GCM objects,     │
                                                          │ raw public avatars       │
                                                          └──────────────────────────┘
```

Both DB-touching services verify JWTs offline with the same `JWT_SECRET`, so a token issued by auth-service is trusted by core-service with no introspection call. The gateway adds no rate limits of its own — each service runs Bucket4j token buckets in front of its own routes.

## Feature list

- **Documents & vault** — upload (multipart, 25 MB max, MIME allow-list + magic-byte check), folders, soft delete / trash / restore, permanent delete (step-up gated), AES-256-GCM encryption at rest, per-version SHA-256 pinning, append-only history
- **Document versions** — upload new versions, download any version, digest recomputed on download (tamper detection)
- **Sharing** — user shares and public link shares with expiry, max views, optional passcode, instant revocation, view stats, and OTP-gated links pinned to one recipient inbox
- **Verification** — owner-minted proof links pinned to the document version at mint time; public verify recomputes the pinned version's digest from the stored bytes; `superseded` flag when a newer version exists; public upload-check endpoint compares an uploaded copy's SHA-256 against the pinned digest
- **Identity** — register with emailed OTP, login, TOTP MFA with email-MFA fallback, rotating refresh tokens with token-family revocation, active-sessions ledger with per-session revoke, step-up confirmation for destructive actions
- **Organisations** — roles `admin` > `org_manager` > `member`, emailed OTP invites (`accept-invite`), member management, org stats
- **Admin** — stats dashboard, review queue for sensitive documents (schema-enforced), user directory with suspend, platform audit log
- **Notifications** — inbox with unread count, read/read-all, per-user notification settings, 60-second expiry scheduler (document expiring/expired transitions, once-per-day reminders)
- **Avatars** — 2 MB JPEG/PNG/WebP uploads stored raw in the same BlobStore, served publicly with caching
- **Mobile app UX** — system-following dark mode, haptic feedback on interactions, shared element hero transitions for Documents, Folders, and Shares
- **Web verify site** — token lookup with status badge, sealed metadata, copyable SHA-256, upload-to-compare flow, dark mode
- **Platform** — one shared `.env`, cross-service JWT validation, per-scope rate limiting (auth 20/min, public-share 30/min, public-verify 20/min, default 10/min), `{ok,data}` / `{ok,error}` envelopes on every response

## Repository layout

| Path | What it is |
|---|---|
| `DocuTrust/server/` | Java 21 + Maven multi-module backend: `gateway`, `auth-service`, `core-service`, `shared` (plus `vault-service` and `admin-service` stubs, not yet wired) |
| `DocuTrust/server/Dockerfile` | Multi-stage build producing the three runnable service jars |
| `DocuTrust/mobile/` | Expo / React Native client (MVP pattern, 47 screens) |
| `DocuTrust/web/` | Next.js 16 App Router public verification site |
| `DocuTrust/database/migrations/` | PostgreSQL migrations `V01`–`V13`, applied by core-service on boot |
| `DocuTrust/docs/` | ARCHITECTURE, API, DEPLOYMENT, DATABASE, BRAND |
| `DocuTrust/scripts/gen-brand-assets.mjs` | Regenerates every brand PNG from the canonical seal mark |
| `docker-compose.yml` | Repo-root compose file: gateway + auth + core, one shared vault volume |

## Quickstart (local)

### Server (Maven)

Prerequisites: JDK 21, Maven 3.9+, a PostgreSQL 14+ database (local or a free Neon project).

```bash
cd DocuTrust/server
cp .env.example .env            # fill in DB_URL, DB_USER, DB_PASSWORD,
                                # JWT_SECRET (openssl rand -base64 48),
                                # VAULT_KEY  (openssl rand -base64 32)
mvn clean install               # builds all 6 modules

# Terminal 1 — core-service (vault room)
PORT=9000 MIGRATOR_ENABLED=true SEED_DEMO=false mvn -pl core-service exec:java

# Terminal 2 — auth-service (from server/, never from inside auth-service/)
PORT=8081 mvn -pl auth-service exec:java

# Terminal 3 — gateway
mvn -pl gateway exec:java       # PORT defaults to 8080
```

Then everything goes through the gateway only:

```bash
curl http://localhost:8080/api/health
```

`SEED_DEMO=true` is refused unless `DB_URL` points at localhost/127.0.0.1. Production jars (shade plugin): `docutrust-gateway.jar`, `docutrust-auth-service.jar`, `docutrust-core-service.jar`. Docker alternative: copy `DocuTrust/server/.env.example` to `.env` at the repo root, fill in the secrets, run `docker compose up --build`.

### Mobile (Expo)

```bash
cd DocuTrust/mobile
npm install
cp .env.example .env            # EXPO_PUBLIC_API_URL=http://<YOUR-PC-LAN-IP>:8080 (the gateway)
npx expo start                  # scan the QR with Expo Go, or press i / a
```

Bundled EAS build profiles (`eas.json`) bake `EXPO_PUBLIC_API_URL=https://docutrust-backend-jafu.onrender.com` into `preview` and `production` builds.

### Web (Next.js)

```bash
cd DocuTrust/web
npm install
cp .env.local.example .env.local   # set API_URL, e.g. http://localhost:8080
npm run dev                        # http://localhost:3000
```

`API_URL` is read server-side only (route handlers + server components) and is never shipped to the browser.

## Environment variables (exact names from code)

Backend (`DocuTrust/server/.env`, parsed by `shared/config/Config.java`; precedence system properties > environment > `.env`):

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `8080` | HTTP port (auth-service reads `PORT` from the environment only, default 8081) |
| `DB_URL` | — | PostgreSQL JDBC URL (required) |
| `DB_USER` / `DB_PASSWORD` | — | Database credentials |
| `JWT_SECRET` | ephemeral if unset | HS256 key, ≥ 32 chars; the example placeholder is refused at startup |
| `VAULT_KEY` | — | 44-char base64 encoding exactly 32 bytes (AES-256); required once the vault holds files |
| `ALLOW_EPHEMERAL_VAULT` | `false` | Escape hatch permitting a throwaway key on an empty vault |
| `VAULT_DIR` | `./data/vault` | Local blob directory (STORAGE_MODE=local) |
| `STORAGE_MODE` | `local` | `local` or `s3` |
| `S3_ENDPOINT` | — | S3-compatible endpoint (required in s3 mode) |
| `S3_REGION` | `auto` | SDK region |
| `S3_BUCKET` / `S3_ACCESS_KEY` / `S3_SECRET_KEY` | — | Required in s3 mode (fail fast if missing) |
| `S3_PATH_STYLE` | `true` | Path-style addressing (B2-friendly) |
| `SEED_DEMO` | `true` | Demo seeding; localhost databases only |
| `CORS_ORIGIN` | `*` | `Access-Control-Allow-Origin` value |
| `MIGRATIONS_DIR` | `../database/migrations` | Where `V*.sql` files live |
| `DB_SCHEMA` | unset | Optional throwaway schema for tests |
| `MAIL_MODE` | `dev` | `dev` logs codes + echoes `X-Dev-OTP`; `live` emails via Notix |
| `NOTIX_API_KEY` | — | Required when `MAIL_MODE=live` |
| `NOTIX_SENDER_EMAIL` | `noreply@docutrust.us.ci` | From address |
| `SPOTLIGHT_ENABLED` | `false` | Optional local Sentry → Spotlight tracing |
| `DB_POOL_MAX` | `10` | HikariCP max pool size (use ≤ 5 per service on Neon free tier) |
| `MIGRATOR_ENABLED` | `true` | Run migrations at boot (core-service only) |

Gateway (read directly from the environment): `PORT` (default 8080), `CORE_URL` (default `http://localhost:9000`), `AUTH_URL` (default `http://localhost:8081`).

Web (`DocuTrust/web/.env.local`): `API_URL` — base URL of the Java backend, server-side only.

Mobile (`DocuTrust/mobile/.env`): `EXPO_PUBLIC_API_URL` — base URL of the gateway (default `http://localhost:8080`).

## Deployment topology

- **Backend — Render free tier** (`docutrust-backend-jafu.onrender.com`): three services (gateway / auth / core) built from `DocuTrust/server/Dockerfile`. Free instances sleep on idle; a cron-job.org ping keeps the gateway warm. No persistent disk — local-disk storage would be wiped on redeploy, which is why `STORAGE_MODE=s3` with Backblaze B2 is the production mode.
- **Web — Vercel** (`docutrust-verify.vercel.app`): Root Directory set to `DocuTrust/web`, Node.js 22 runtime, `vercel.json` pins the Next.js framework preset, `API_URL` set as a server-side environment variable.
- **Database — Neon** PostgreSQL; both DB-touching services use small HikariCP pools (`DB_POOL_MAX ≤ 5`) and only core-service runs migrations.
- **Blobs — Backblaze B2** via `S3BlobStore` (streaming puts/gets, path-style addressing); documents encrypted with AES-256-GCM before they leave the JVM, avatars stored raw.

## Documentation

| Doc | Content |
|---|---|
| [`DocuTrust/docs/ARCHITECTURE.md`](DocuTrust/docs/ARCHITECTURE.md) | JVMs + ports, gateway routing rules, middleware chain, rate-limit scopes, BlobStore strategy, request lifecycle |
| [`DocuTrust/docs/API.md`](DocuTrust/docs/API.md) | Every endpoint with envelopes, required fields and error codes |
| [`DocuTrust/docs/DEPLOYMENT.md`](DocuTrust/docs/DEPLOYMENT.md) | Render / Vercel / Neon / B2 topology and the env vars each surface needs |
| [`DocuTrust/docs/DATABASE.md`](DocuTrust/docs/DATABASE.md) | Migration layout, table groups, schema-enforced invariants |
| [`DocuTrust/docs/BRAND.md`](DocuTrust/docs/BRAND.md) | Canonical seal mark, palette tokens, asset generator usage |
| [`CHANGELOG.md`](CHANGELOG.md) | Shipped arcs |

## Tag history

| Tag | Date | Marks |
|---|---|---|
| `baseline-monolith-working` | 2026-11-09 | Working modular monolith before the split |
| `pre-phase1` | 2026-11-10 | Tree just before the multi-module restructure |
| `phase1-complete` | 2026-11-10 | Monolith renamed to core-service + `shared` library |
| `phase2-complete` | 2026-11-10 | 19 auth routes extracted to auth-service |
| `phase3-complete` | 2026-11-10 | Gateway in front of both services |
| `phase6-complete` | 2026-11-11 | OTP security layer + session ledger |
| `v4.0-storage` | 2026-12-04 | BlobStore/S3 storage strategy + avatars |
| `v4.1-brand` | 2026-12-05 | Brand assets + public web verify site + cold-start-resilient proxy |
