# DocuTrust — Architecture

DocuTrust's backend is three plain Java 21 JVMs (`com.sun.net.httpserver`, no Spring, no JUnit) behind a single address, two JS apps, one PostgreSQL database and one pluggable blob store. This document matches the code in `server/` exactly.

## JVMs and ports

| Process | Module | Default port | Route count | Responsibilities |
|---|---|---|---|---|
| Gateway | `server/gateway` | `PORT`, default **8080** | 1 catch-all context | Reverse proxy only: routing, 413 guard, 502 envelope. No business logic, no database |
| auth-service | `server/auth-service` | `PORT` env (read directly, not from `.env`), default **8081** | 20 (19 `/api/auth/*` + its own `GET /api/health`) | Identity: register/login, JWT issuance + refresh rotation, MFA, step-up, OTP mail, session ledger. Never runs migrations (`MIGRATOR_ENABLED` is ignored — the skip is hardcoded) |
| core-service | `server/core-service` | `PORT` via `Config`, default **8080** by convention run as 9000 | 59 (incl. the RC-1 exception `POST /api/auth/accept-invite`) | Everything else: documents, folders, shares, public links, verification, avatars, notifications, admin, org, `/api/meta`. Runs migrations (`MIGRATOR_ENABLED=true`) and the `ExpiryScheduler` |
| vault-service / admin-service | stubs | — | 0 | Strangler-Fig placeholders; not wired, never touch the database |

Each service prints its route count at boot (`router.routeCount()`), so the numbers above are checkable from the startup logs. Total logical routes behind the gateway: 79.

The 60-second `ExpiryScheduler` (document expiring/expired transitions, verification expiry, once-per-day-per-type notifications) is process-local state over shared data — it must run on exactly one JVM per environment, and it runs in core-service.

## Gateway routing rules (all of them)

```java
private static String targetFor(String method, String rawPath) {
    if ("POST".equalsIgnoreCase(method) && "/api/auth/accept-invite".equals(rawPath)) return CORE_URL;
    if (rawPath.startsWith("/api/auth/")) return AUTH_URL;
    return CORE_URL;
}
```

| # | Rule | Destination | Why |
|---|---|---|---|
| 1 | `POST` exactly `/api/auth/accept-invite` (raw path, query strings never influence routing) | core-service | **RC-1**: the handler is `OrgController.acceptInvite` — admin-domain org logic under an auth prefix; checked *before* rule 2 |
| 2 | Path starts with `/api/auth/` | auth-service | Everything identity-shaped |
| 3 | Everything else | core-service | Documents, folders, shares, verification, notifications, admin, org, health, meta |

Upstream targets come from `CORE_URL` (default `http://localhost:9000`) and `AUTH_URL` (default `http://localhost:8081`).

**What the gateway forwards:** method, raw path, raw query (`%XX` stays byte-identical), body read as bytes (25 MB uploads survive), and all headers except `connection`, `keep-alive`, `proxy-authenticate`, `proxy-authorization`, `te`, `trailer`, `transfer-encoding`, `upgrade`, `host`, `content-length`, `expect`, `date`, `server`, and `x-forwarded-for` (recomputed from the live peer, appended to any client chain, so audit rows keep the true client IP). Responses pass back with their exact status and headers; 204/304 stay body-less. Implementation: one shared `java.net.http.HttpClient` (HTTP/1.1, 5 s connect timeout, 60 s request timeout) on `com.sun.net.httpserver.HttpServer` with a 64-thread fixed executor.

**Gateway-owned checks:** a request body larger than 25 MB (`MAX_UPLOAD_SIZE`) is rejected with `413 PAYLOAD_TOO_LARGE` before any upstream sees it — checked both from `Content-Length` and by bounded reading of chunked bodies. An unreachable upstream produces the gateway's own `502` envelope `{"ok":false,"error":{"code":"BAD_GATEWAY","message":"upstream unavailable: …"}}`. The gateway adds no rate limiting, no auth and no CORS of its own.

## Middleware chain (identical in both services)

1. **CORS** — `Access-Control-Allow-Origin` from `CORS_ORIGIN`, methods `GET,POST,PUT,PATCH,DELETE,OPTIONS`, allowed headers `Authorization, Content-Type, X-Step-Up-Token`, `X-Dev-OTP` exposed, `Max-Age 86400`.
2. **Logging + metrics** — Dropwizard per-route timers and request meters, surfaced on `/api/health` as `requestsTotal` and `meanResponseMs`.
3. **JWT verify** — hand-rolled HS256 (`javax.crypto.Mac`), access tokens live 900 s; failures are `401 UNAUTHORIZED` / `401 TOKEN_EXPIRED`. auth-service and core-service share `JWT_SECRET`, so tokens are verified offline — cross-service validation with no introspection hop.
4. **Role guard** — `admin` > `org_manager` > `member`; refusals are `403 FORBIDDEN` plus an audit row.
5. **Rate limit** — Bucket4j token buckets (classic greedy refill), one bucket per `scope|IP` key held in a Caffeine cache (max 50 000 buckets, 10 min expire-after-access):

| Scope | Budget | Applied to |
|---|---|---|
| `auth` | 20/min | register, login, forgot-password, reset-password-otp, verify-otp, resend-otp, accept-invite |
| `public-share` | 30/min | the five `/api/public/shares/*` readers/openers and `/api/public/download/:ticket` |
| `public-verify` | 20/min | `GET /api/public/verify/:token`, `POST /api/public/verify/:token/check`, `GET /api/public/avatars/:userId` |
| default | 10/min | every other rate-limited route |

Exceeding a bucket is `429 RATE_LIMITED`.

## Storage: the BlobStore strategy

Documents (and avatars) never assume a filesystem. `shared/vault/BlobStore.java` is a four-method interface:

```java
public interface BlobStore {
    void put(String key, Path localFile) throws IOException;  // streams a finished temp file
    InputStream get(String key) throws IOException;            // live stream, caller closes
    void delete(String key);                                   // missing keys must not throw
    boolean exists(String key);
}
```

Implementations MUST stream — `put()` takes a local file (never a whole-blob `byte[]`) and `get()` returns a live stream, because production runs in 512 MB of RAM on Render. Two implementations exist and are selected once per boot by `STORAGE_MODE` (factory in both `Main`s):

| Implementation | Selected by | Notes |
|---|---|---|
| `LocalBlobStore` | `STORAGE_MODE=local` (default) | Files under `VAULT_DIR` (default `./data/vault`); dev/fallback mode — Render has no persistent disk |
| `S3BlobStore` | `STORAGE_MODE=s3` | AWS SDK `software.amazon.awssdk:s3:2.25.0`; endpoint override for any S3-compatible provider (Backblaze B2 first), `S3_PATH_STYLE=true` by default, `WHEN_REQUIRED` checksums, uploads via `RequestBody.fromFile`, reads via the SDK's streaming response input. Fails fast at construction if `S3_BUCKET`, `S3_ACCESS_KEY` or `S3_SECRET_KEY` is missing |

Both DB-touching services build their own store with the same factory (auth-service needs vault access to decrypt TOTP secrets, and ProfileService gets a separate instance of the same backend for raw avatar bytes).

### FileVault encryption

`FileVault` wraps any `BlobStore` with AES-256-GCM:

- Objects are `12-byte IV prefix + ciphertext + 128-bit GCM tag`, encrypted through a fixed 8 KB chunk loop into a temp file that is then handed to `store.put()`. SHA-256 is computed **while streaming** the plaintext — every stored version carries its digest.
- Decryption streams back through `CipherInputStream` with the same chunk loop; an `AEADBadTagException`/tag mismatch becomes `TamperedException` — "file tampered or wrong key".
- Storage keys come from `FileVault.newStorageKey()`: `<first-two-uuid-chars>/<uuid>.bin` (e.g. `ab/…bin`) — a two-level prefix so no directory gets every object.
- `encryptText`/`decryptText` (prefix `gcm:v1:`, base64 IV+ciphertext) encrypt small strings with the same key — TOTP MFA secrets are stored as `gcm:v1:…` in `users.mfa_secret` (widened for this in migration V12) and decrypted by whichever service needs them, which is why auth-service and core-service share `VAULT_DIR`/the same bucket.
- `VAULT_KEY` must be 44-char base64 encoding exactly 32 bytes. Startup is refused if the vault already contains files and no key is configured (tamper evidence is never fabricated); `ALLOW_EPHEMERAL_VAULT=true` permits a throwaway key only on an empty vault.

### Avatars

Avatars are the one asset class stored **raw** (no AES-GCM, no FileVault) because they are served publicly: `ProfileService` puts `avatars/<userId>.<ext>` into the same BlobStore, keeps `users.avatar_key` pointing at the current key, and deletes the replaced blob. Uploads are ≤ 2 MB, JPEG/PNG/WebP only, and the shared magic-byte validator runs on the actual bytes.

## Request lifecycle

1. The mobile presenter calls `ApiClient`; the request leaves with `Authorization: Bearer <JWT>` from AsyncStorage (`docutrust.session.v1`) addressed to the gateway (`EXPO_PUBLIC_API_URL`). The web site's route handlers do the equivalent server-side with `API_URL`, retrying Render cold starts inside a 55 s budget.
2. The gateway matches the routing rules, rebuilds the upstream URL (raw path + raw query), copies headers (minus the never-forwarded set), forwards body bytes, recomputes `X-Forwarded-For`, and rejects > 25 MB bodies with `413`.
3. The receiving service runs the middleware chain above (CORS → log/metrics → JWT → role → rate limit).
4. Controllers parse input and delegate to services; DAO calls run inside `Tx`/`with` on each service's HikariCP pool (min idle 2, max `DB_POOL_MAX`).
5. Success: `{ ok:true, data, meta? }`. Failure: typed `AppException` → global boundary → `{ ok:false, error:{ code, message, field? } }`. The gateway forwards envelopes byte-for-byte.
6. Destructive routes answer `403 STEP_UP_REQUIRED` without a fresh `X-Step-Up-Token` header; OTP flows mint hashed single-use codes and deliver them by email (dev mode also echoes `X-Dev-OTP`).
7. Unreachable upstream → the gateway's `502 BAD_GATEWAY` envelope — the client sees a typed code, never a hang.
8. Security-relevant branches append to `audit_logs` (append-only by trigger) with the true client IP.

## Version pinning and the verification flow

- Every verification request is **pinned at mint time** to the document version that is current (migration V09 added `verification_requests.version_id`; older rows are backfilled). A later upload can never silently re-point an approved proof link at different bytes.
- `GET /api/public/verify/:token` recomputes the **pinned version's** SHA-256 from the stored (decrypted) bytes and reports `valid` / `tampered` / `expired` / `revoked` / `invalid`, with a `proof` payload that includes `version` (pinned), `currentVersion` and `superseded` (true when a newer version exists — the pinned verdict stands). With `Accept: text/html` the same service renders an HTML page with SEO meta tags and LD-JSON instead of JSON.
- `POST /api/public/verify/:token/check` digests the multipart `file` bytes and answers `{match, expected, actual}` against the pinned digest.

## Key design decisions

| Decision | Rationale |
|---|---|
| Pure JDK HTTP stack, zero frameworks | Readable composition roots; nothing to defend beyond the JDK |
| Strangler Fig extraction | One branch at a time behind the proxy; the app's address never changed (vault-service / admin-service stubs await later slices) |
| One shared database (Neon) | Free-tier RAM/connection budgets; no distributed transactions |
| Shared `JWT_SECRET` | Stateless offline verification in any service |
| Gateway adds nothing | Routing/413/502 only — limits and auth stay in the services |
| Pluggable BlobStore | Local disk for dev, Backblaze B2 for production, new backends without touching services |
| Streaming everywhere | 512 MB RAM budget: encrypt, hash, upload and download all run in fixed-size chunks |
| Version pinning (V09) | Proof links prove the bytes they were minted for |
| OTPs only by email, hashed at rest | `sha256(purpose:email:code)` in `email_otps`; no credential ever appears in a response body |
| Append-only history via DB triggers | Even a DBA console cannot rewrite `document_history` / `audit_logs` |
