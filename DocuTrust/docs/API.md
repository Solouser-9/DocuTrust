# DocuTrust — API Reference

Base URL in production: `https://docutrust-backend-jafu.onrender.com` — the **gateway**; the app only ever uses this one address. Locally: `http://localhost:8080`. All bodies are JSON unless marked *multipart*; every response uses the envelopes below.

- **Success:** `{ "ok": true, "data": { … }, "meta": { … } }` — `meta` only on paginated lists (`page` starts at 1, `limit` max 100, `total`, `pages`).
- **Error:** `{ "ok": false, "error": { "code": "…", "message": "…", "field": "…" } }` — typed codes, never stack traces.

**Auth:** `Authorization: Bearer <accessToken>` (HS256, 15 min) + rotating refresh token (7 days, family revocation on reuse). Destructive routes additionally require the single-purpose `X-Step-Up-Token` header (5 min JWT from `verify-step-up`).

**Gateway routing:** paths starting `/api/auth/` go to auth-service (:8081) *except* `POST /api/auth/accept-invite`, which is matched exactly and served by core-service (:9000); everything else goes to core-service. An unreachable upstream makes the gateway answer `502 BAD_GATEWAY` itself.

**Rate limits** (Bucket4j, per scope|IP → `429 RATE_LIMITED`): `auth` 20/min (register, login, forgot-password, reset-password-otp, verify-otp, resend-otp, accept-invite), `public-share` 30/min, `public-verify` 20/min, others 10/min.

## Error codes

| HTTP | code | meaning |
|------|------|---------|
| 400 | VALIDATION_ERROR | field-level validation failed (`field` names it) |
| 400 | OTP_INVALID | emailed code wrong, expired, used, or attempt-capped |
| 401 | UNAUTHORIZED | missing/invalid access token |
| 401 | TOKEN_EXPIRED | access token expired — refresh and retry |
| 401 | SHARE_OTP_REQUIRED | OTP-gated link: pinned recipient must verify an emailed code first |
| 403 | FORBIDDEN | authenticated but role/ownership check failed |
| 403 | SHARE_PASSCODE_REQUIRED / SHARE_PASSCODE_INVALID | link passcode needed / wrong |
| 403 | STEP_UP_REQUIRED | destructive action needs a fresh `X-Step-Up-Token` |
| 403 | EMAIL_VERIFICATION_REQUIRED | login attempt on a `pending` account |
| 403 | ACCOUNT_SUSPENDED | suspended user |
| 404 | NOT_FOUND | missing — or not yours (ownership is enforced in SQL `WHERE`) |
| 409 | CONFLICT | duplicate email, concurrent version, token reuse (TOKEN_REUSE), share already revoked |
| 409 | SHARE_EXPIRED / SHARE_REVOKED / SHARE_MAX_VIEWS | link no longer usable |
| 410 | GONE | expired link (public verify/share) |
| 413 | PAYLOAD_TOO_LARGE | body > 25 MB (the gateway answers this itself) |
| 415 | UNSUPPORTED_MEDIA_TYPE | type not allowed (MIME allow-list + magic bytes) |
| 429 | RATE_LIMITED | token bucket exhausted |
| 440 | MFA_REQUIRED | TOTP code required for this account |
| 440 | MFA_EMAIL_CHALLENGE | email-MFA fallback: body carries `challenge`; POST it with the emailed code to `/api/auth/verify-otp` |
| 502 | MAIL_SEND_FAILED | Notix rejected/failed the OTP email (live mode) |
| 502 | BAD_GATEWAY | the gateway could not reach the target service |
| 500 | INTERNAL_ERROR | logged, generic message to client |

**Multipart spec:** `Content-Type: multipart/form-data`; the file field MUST be named `file`. Documents: max 25 MB, allowed `application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`, plus a magic-byte check so a renamed binary is rejected. Avatars: max 2 MB, `image/jpeg`, `image/png`, `image/webp`, same magic-byte check.

---

## 1. Auth — auth-service :8081 (via the gateway)

| Method | Path | Body / input | Returns |
|--------|------|--------------|---------|
| POST | /api/auth/register | `{email, password, fullName, phone?, orgName?}` | `201 {user, message}`; emails a 6-digit registration OTP (10 min, single use) |
| POST | /api/auth/login | `{email, password, mfaCode?, useEmailMfa?}` | `{user, accessToken, refreshToken}`; pending account → `403 EMAIL_VERIFICATION_REQUIRED`; TOTP account without code → `440 MFA_REQUIRED`; `useEmailMfa:true` → `440 MFA_EMAIL_CHALLENGE` with `challenge` + masked `email` |
| POST | /api/auth/verify-otp | `{email, otp}` (registration) or `{challenge, code}` (email-MFA login) | activation / login completion: `{user, accessToken, refreshToken}` |
| POST | /api/auth/resend-otp | `{email}` | always `200 {sent:true}` — never reveals whether the address exists |
| POST | /api/auth/refresh | `{refreshToken}` | `{accessToken, refreshToken}` (rotation; reuse → `409 TOKEN_REUSE` + family revocation + audit row) |
| POST | /api/auth/logout | `{refreshToken}` | `204` |
| GET | /api/auth/verify-email?token= | query `token` | `{verified:true}` |
| GET | /api/auth/me | — | `{user}` |
| PATCH | /api/auth/me | `{fullName?, phone?}` | `{user}` |
| GET | /api/auth/sessions | — | array of active sessions `[{id, device, ip, createdAt, expiresAt}]`, newest first |
| DELETE | /api/auth/sessions/:id | — | `{revoked, id}` (surgical revoke; no family cascade) |
| POST | /api/auth/change-password | `{currentPassword, newPassword}` + `X-Step-Up-Token` header | `204`; without the header → `403 STEP_UP_REQUIRED` |
| POST | /api/auth/request-step-up | — | `{message, ttlMinutes}`; emails a step-up OTP |
| POST | /api/auth/verify-step-up | `{code}` | `{stepUpToken, ttlMinutes:5}` |
| POST | /api/auth/forgot-password | `{email}` | always `200`; emails a 6-digit reset OTP |
| POST | /api/auth/reset-password-otp | `{email, code, newPassword}` | `204`; revokes every session |
| POST | /api/auth/mfa/setup | — | `{secret, otpauthUrl}` |
| POST | /api/auth/mfa/enable | `{secret, code}` | `{mfaEnabled:true}` |
| POST | /api/auth/mfa/disable | `{code}` | `{mfaEnabled:false}` |

`user` object: `{id, email, fullName, phone, role, orgId, status, mfaEnabled, emailVerified, lastLoginAt, createdAt, orgName?}`.

**OTP engine** (registration, password reset, MFA login, step-up, share access, org invite): 6-digit codes from `SecureRandom`, stored only as `sha256(purpose:email:code)`, single-use, 10-minute TTL (24 h for invites), burned after 5 wrong attempts, one live code per (purpose, target). `MAIL_MODE=dev` echoes the code in the `X-Dev-OTP` response header; `MAIL_MODE=live` emails via Notix. Bodies never contain codes.

## 2. Documents — core-service :9000 (ownership in SQL)

| Method | Path | Notes |
|--------|------|-------|
| GET | /api/documents | filters `search,status,type,folder,sort,order,page,limit` |
| POST | /api/documents | *multipart*: `file` + `title` (required, ≤200), `docType` (allowed set), `description?` (≤2000), `folderId?`, `expiresAt?`, `reminderDays?` (1–90, default 14) → creates document + version 1 |
| GET | /api/documents/expiring | documents approaching expiry (`v_expiring_documents`); `?days=` window |
| GET | /api/documents/:id | metadata + version head |
| PATCH | /api/documents/:id | `{title?, description?, folderId?, expiresAt?, reminderDays?, docType?}` |
| DELETE | /api/documents/:id | soft delete (status `deleted`) |
| POST | /api/documents/:id/restore | restore from trash |
| DELETE | /api/documents/:id/permanent | hard delete incl. encrypted bytes; step-up gated |
| POST | /api/documents/:id/versions | *multipart* new version → version N+1, SHA-256 pinned, history row; concurrent uploads → one `409 CONFLICT` |
| GET | /api/documents/:id/versions | version list |
| GET | /api/documents/:id/download | streams the current version decrypted |
| GET | /api/documents/:id/versions/:v/download | streams that version (digest recomputed → tamper detection) |
| GET | /api/documents/:id/history | append-only trail, newest first |

Document object: `{id, ownerId, folderId, title, docType, description, status, reviewStatus, currentVersion, fileSize, mimeType, sha256, expiresAt, reminderDays, createdAt, updatedAt}`.

## 3. Folders

| Method | Path | Notes |
|--------|------|-------|
| GET | /api/folders | own folders with document counts |
| POST | /api/folders | `{name, parentId?}` |
| PATCH | /api/folders/:id | `{name}` |
| DELETE | /api/folders/:id | documents inside get `folder_id = NULL` |
| GET | /api/folders/:id/documents | paginated documents in the folder |

## 4. Shares (owner) + public links

| Method | Path | Notes |
|--------|------|-------|
| GET | /api/shares | shares I created (view counts) |
| POST | /api/shares | `{documentId, permission:"view"\|"download", expiresInHours (required, 0 < h ≤ 8760), maxViews?, passcode?, sharedWithUserId?}` — user share XOR link share; link shares may add `{requireOtp:true, recipientEmail}` to gate the link behind an emailed OTP pinned to one inbox |
| GET | /api/shares/incoming | shares sent directly to me |
| POST | /api/shares/:id/revoke | instant (`revoked_at`); further use → `409 SHARE_REVOKED` |
| DELETE | /api/shares/:id | delete the record |
| GET | /api/shares/:id/stats | view count, last viewed, history |

Public (no auth, `public-share` scope):

| Method | Path | Notes |
|--------|------|-------|
| GET | /api/public/shares/:token | expiry/revocation/max-views checked → `{title, docType, ownerName, createdAt, permission, passcodeRequired, otpRequired}` or 410/409 |
| POST | /api/public/shares/:token/open | `{passcode?}` → atomic view increment; download permission returns a single-use 5-minute `downloadTicket` |
| POST | /api/public/shares/:token/request-otp | `{email}` → emails a 6-digit code, only to the owner-pinned recipient |
| POST | /api/public/shares/:token/open-with-otp | `{email, code, passcode?}` → verifies + opens (the code is single-use) |
| GET | /api/public/download/:ticket | streams the decrypted file; ticket single-use |

## 5. Verification (owner) + public verify

| Method | Path | Notes |
|--------|------|-------|
| POST | /api/verification-requests | `{documentId, verifierName (required ≤160), verifierOrg? (≤160), purpose (required ≤300), expiresInDays (1–365)}` → request with minted `token`, **pinned** to the document's current version (`versionId`) |
| GET | /api/verification-requests | mine, newest first |
| GET | /api/verification-requests/:id | detail |
| POST | /api/verification-requests/:id/approve | status → `approved` (link becomes verifiable) |
| POST | /api/verification-requests/:id/reject | status → `rejected` |

Public (no auth, `public-verify` scope):

| Method | Path | Notes |
|--------|------|-------|
| GET | /api/public/verify/:token | JSON `{status, proof}`; with `Accept: text/html`, an HTML page with SEO meta tags + LD-JSON. `status` ∈ `valid \| tampered \| expired \| revoked \| invalid`; `proof` = `{documentTitle, docType, ownerName, sha256 (pinned version's digest, recomputed from stored bytes), issuedAt, verifiedAt, verificationId, version, currentVersion, superseded}` — no bytes leave the vault |
| POST | /api/public/verify/:token/check | *multipart* `file` → `{match, expected, actual}` — the uploaded copy's SHA-256 vs the pinned digest |

## 6. Avatars

| Method | Path | Notes |
|--------|------|-------|
| POST | /api/profile/avatar | *multipart* `file` (≤ 2 MB, JPEG/PNG/WebP, magic-byte checked) → `{avatarUrl:"/api/public/avatars/<userId>"}`; stored raw in the shared BlobStore, previous blob deleted |
| GET | /api/public/avatars/:userId | public; raw image bytes with `Cache-Control: public,max-age=3600` |

## 7. Notifications & settings

| Method | Path | Notes |
|--------|------|-------|
| GET | /api/notifications?unread=&page=&limit= | inbox newest first + `meta.unreadCount` |
| POST | /api/notifications/:id/read | mark read |
| POST | /api/notifications/read-all | mark all read |
| GET | /api/settings/notifications | `{expiryAlerts, shareAlerts, verificationAlerts, adminAlerts, reminderOffsetDays}` |
| PUT | /api/settings/notifications | same shape; partial bodies are fine — omitted fields fall back to defaults (`true` / 14) on first save, keep saved values on updates |

## 8. Admin (role = admin)

| Method | Path | Notes |
|--------|------|-------|
| GET | /api/admin/stats | `v_admin_stats` counters |
| GET | /api/admin/review-queue?status= | review rows with target title/docType/sha256/submitter |
| GET | /api/admin/reviews/:id | review detail regardless of status |
| POST | /api/admin/reviews/:id/decision | `{status:"approved"\|"rejected"\|"escalated", note? (≤500)}` → updates target, notifies owner, audit row |
| GET | /api/admin/users?search=&role=&status=&page= | user directory |
| PATCH | /api/admin/users/:id/status | `{status:"active"\|"suspended"\|"pending"}` (admin cannot suspend self) |
| GET | /api/admin/documents?search=&status=&page= | all documents |
| GET | /api/admin/audit-logs?search=&action=&page= | platform audit trail |

## 9. Organisation (admin / org_manager)

| Method | Path | Notes |
|--------|------|-------|
| GET | /api/org/members | same-org members |
| POST | /api/org/invite | `{email, role:"member"\|"org_manager"}` → pending account + emailed invite OTP (24 h) |
| PATCH | /api/org/members/:id/role | `{role}` |
| DELETE | /api/org/members/:id | remove member (not self) |
| GET | /api/org/stats | member count, shared document count |

## 10. Health & meta (public)

| Method | Path | Notes |
|--------|------|-------|
| GET | /api/health | `{ok:true, db, uptimeSeconds, requestsTotal, meanResponseMs}` |
| GET | /api/meta | `{name, tagline, description, roles[], screens, features, infra{pool, rateLimiter, cache, metrics, mail}}` |
| POST | /api/auth/accept-invite | served by **core-service** (RC-1): `{email, code, password, fullName?}` → claims a pending invite with the emailed 24 h OTP → `{user, accessToken, refreshToken}` |

## Pagination, search, roles

- `?page=1&limit=20` (max 100), `?search=term` (pg_trgm ILIKE), `?status=&type=&folder=` filters, `?sort=created_at&order=desc` (sortable: `created_at, updated_at, title, expires_at, file_size`).
- Roles: `admin` > `org_manager` > `member` — enforced server-side; the UI only hides by role.
