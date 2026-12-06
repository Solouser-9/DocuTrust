# DocuTrust — Database

One PostgreSQL database (Neon in production) shared by auth-service and core-service. Fifteen tables, built by thirteen idempotent migrations. core-service is the only migrator (`MIGRATOR_ENABLED=true`); auth-service's migrator is hardcoded off so migrations run exactly once no matter how many services boot.

## Migration layout

Files live in `database/migrations/`, named `V<NN>__<description>.sql`. `Migrator` picks every file starting with `V` and ending in `.sql`, sorts it, and applies each in order inside a transaction, tracking what has already run (default dir `../database/migrations` relative to `server/`, override with `MIGRATIONS_DIR`).

| File | What it adds |
|---|---|
| `V01__extensions_and_organisations.sql` | Extensions (`pg_trgm`), `organisations`, `users`, `settings`, `refresh_tokens`, `password_resets` |
| `V02__folders_documents.sql` | `folders`, `documents`, `document_versions`, `document_history` + the `documents_sensitive_needs_review` CHECK |
| `V03__versions_history_shares.sql` | version/history/shares wiring incl. the `shares_target_required` constraint (user share XOR link token) |
| `V04__verification_notifications.sql` | `verification_requests`, `notifications` |
| `V05__admin_reviews_audit.sql` | `admin_reviews` (polymorphic target), `audit_logs` (append-only via trigger in V07) |
| `V06__indexes.sql` | partial/GIN/composite indexes (see below) |
| `V07__triggers.sql` | `updated_at` stamping, append-only triggers, auto-history on documents, head-sync from versions |
| `V08__views.sql` | `v_expiring_documents`, `v_admin_stats` |
| `V09__verification_pinning.sql` | `verification_requests.version_id` (F-4 pin) + backfill of existing rows |
| `V10__email_otps.sql` | `email_otps` — the hashed single-use code store |
| `V11__shares_require_otp.sql` | `shares.require_otp`, `shares.otp_recipient_email` |
| `V12__expand_mfa_secret.sql` | widens `users.mfa_secret` to `VARCHAR(255)` for vault-encrypted TOTP secrets (`gcm:v1:…`) |
| `V13__user_avatars.sql` | `users.avatar_key VARCHAR(255)` — pointer into the BlobStore |

## Tables (15)

| Group | Tables | Who touches it |
|---|---|---|
| Identity & access | `organisations`, `users`, `settings`, `refresh_tokens`, `password_resets` | auth-service (login/token rotation) · core-service (profiles, admin, org) |
| Vault core | `folders`, `documents`, `document_versions`, `document_history` | core-service |
| Sharing & proofs | `shares`, `verification_requests` | core-service |
| Platform | `notifications`, `admin_reviews`, `audit_logs` | both services (each appends its own audit rows) |
| One-time codes | `email_otps` | auth-service mints/verifies; core-service uses the shared `OtpService` for share-access codes |

`users` carries the two pointer columns added by later migrations: `mfa_secret` (V12 — AES-GCM-encrypted TOTP secret, decrypted with the shared `VAULT_KEY`) and `avatar_key` (V13 — BlobStore key like `avatars/<userId>.png`).

## Key tables

### `documents` / `document_versions`
- A document row is metadata + `status` (`pending_review → active → expiring → expired → archived | deleted`); the bytes live only as encrypted versions in the BlobStore.
- `document_versions` rows carry `version_number` (UNIQUE per document), `sha256`, `file_size`, `mime_type`, `storage_key` (BlobStore key) and `uploaded_by`.
- A head-sync trigger keeps `documents.sha256 / file_size / mime_type / current_version` in step with the newest version; `UNIQUE (document_id, version_number)` turns a concurrent-upload race into one clean `409 CONFLICT`.
- `documents_sensitive_needs_review` (V02): a `medical`/`financial` document can never be `active` unless `review_status = 'submitted'` — the admin review gate is a schema rule, not just app code.

### `shares`
- Either a recipient user **XOR** a 43-char link token (`shares_target_required`, V03).
- Link guards: `expires_at`, `max_views`, `view_count`, `revoked_at`, `passcode_hash`.
- V11 additions: `require_otp BOOLEAN NOT NULL DEFAULT FALSE` and `otp_recipient_email VARCHAR(255)` — the single inbox the access code goes to, fixed at creation, never accepted from the requester at open time.

### `verification_requests`
- `{document_id, requester_id, verifier_name, verifier_org, purpose, token, status, result, decided_by, decided_at, expires_at}`.
- V09 added `version_id UUID REFERENCES document_versions(id) ON DELETE SET NULL` — the request is pinned to the exact version proven at verification time (backfilled to the then-current version on upgrade).
- `status`: `pending → approved | rejected | expired`; public verify reports `result` ∈ `valid | tampered | expired | revoked | invalid` and a `superseded` flag when a newer version exists.

### `email_otps` (V10)
| Column | Purpose |
|---|---|
| `user_id` (nullable FK) | the account the code protects — NULL for share-access codes |
| `share_id` (nullable FK) | binds a share-access code to exactly one link |
| `recipient_email` | the only inbox the code was sent to |
| `purpose` | `registration` · `password_reset` · `mfa_login` · `step_up` · `share_access` · `org_invite` |
| `otp_hash` | `sha256(purpose:email:code)` — the plaintext code is nowhere in the database; the purpose salt makes a leaked digest replayable in no other flow |
| `expires_at` / `used_at` / `attempts` | 10-minute TTL (24 h invites) · single use · burned after 5 wrong attempts |

### `refresh_tokens`
Rotation ledger: hashed tokens with `device` (from the login User-Agent) and `ip`, `revoked_at` + `replaced_by` on rotation, family revocation on reuse. It doubles as the Active Sessions data source (`GET /api/auth/sessions` lists non-revoked, unexpired rows newest first).

### `audit_logs` / `document_history`
Append-only by trigger — any `UPDATE` or `DELETE` raises `document_history is append-only (audit trail)` / `audit_logs is append-only (platform audit)`. The gateway recomputes `X-Forwarded-For`, so rows record the real client IP.

## Invariants enforced by the engine

- CHECK enumerations for roles, statuses, document types, share permissions.
- `documents_sensitive_needs_review`, `shares_target_required` (above).
- `UNIQUE (document_id, version_number)`; `UNIQUE (owner_id, parent_id, name)` on folders; `UNIQUE email` on users.
- Append-only triggers on `document_history` and `audit_logs`; auto-history trigger writes `created` / `version_added` / `status_changed` rows on `documents`; head-sync trigger on new versions.
- Views: `v_expiring_documents` (expiry radar with `days_left`), `v_admin_stats` (admin dashboard counters).
- Indexes (V06): partial `documents(owner_id) WHERE deleted_at IS NULL`; GIN trigram on `title`; partial `shares(link_token) WHERE revoked_at IS NULL`; composite `(entity, created_at DESC)` for history/audit/notifications; `(purpose, recipient_email)`, `(user_id, purpose)` and `(share_id, purpose)` on `email_otps`.

## Ownership model

There is no "access control table": every user-owned row carries `owner_id`, and service queries filter `WHERE owner_id = :me` in SQL. A foreign ID therefore yields `404 NOT_FOUND` — the caller cannot even prove the row exists.
