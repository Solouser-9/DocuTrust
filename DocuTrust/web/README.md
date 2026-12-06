# DocuTrust web — public verification site

Next.js 16 (App Router) + Tailwind CSS v4 site for DocuTrust public verification. The browser never calls the Java backend directly — every backend call is proxied by route handlers, so the backend base URL is never exposed to the client and no CORS surface exists.

## Routes

| Route | What it does |
|---|---|
| `/` | Paste a full verification link (`.../verify/<token>` or `.../api/public/verify/<token>`) or a bare token; jumps to `/verify/<token>` |
| `/verify/[token]` | Server component: status badge (valid / tampered / expired / revoked), sealed metadata, copyable SHA-256, and the upload-to-compare client component |
| `/verify/[token]/check-upload` | Upload a copy of the document; compares its SHA-256 against the digest pinned on the verification request (match / no-match) |
| `GET /api/verify/[token]` | Route handler proxying backend `GET /api/public/verify/:token` |
| `POST /api/verify/[token]/check` | Route handler proxying backend `POST /api/public/verify/:token/check` (multipart `file` passthrough) |

Both `/verify/[token]` routes are `dynamic = "force-dynamic"` with `maxDuration = 60`; the verify page fetches through its own route handler server-side.

## Proxy retry behavior (Render cold starts)

`lib/backend.js` wraps every backend call in `backendFetch(path, init, budgetMs = 55000)`:

- Retries on HTTP 502 / 503 / 504 and on network errors, with exponential backoff (800 ms, doubling to an 8 s cap).
- Each attempt is capped by `min(9000, remaining budget)` milliseconds via `AbortController`; `cache: "no-store"` throughout.
- When the 55 s budget is exhausted, the route handler answers its own `503` with the backend error envelope shape: `{ ok: false, error: { code: "UNAVAILABLE", message: "Verification service is unavailable." } }`.

This keeps Render free-tier cold starts from ever surfacing as errors to a visitor — the handler keeps polling until the JVM is up or the budget runs out.

## Environment

`API_URL` — base URL of the Java backend (e.g. `http://localhost:8080` locally, `https://docutrust-backend-jafu.onrender.com` in production). Read only on the server (route handlers under `app/api` and server components); never shipped to the client bundle.

```bash
npm install
cp .env.local.example .env.local   # then set API_URL
npm run dev                        # http://localhost:3000
npm run build && npm start         # production build
```

Scripts from `package.json`: `dev`, `build`, `start`.

## Deploy (Vercel)

- The Vercel project uses **Root Directory `DocuTrust/web`** (the repo root is the parent monorepo).
- `vercel.json` pins the `nextjs` framework preset.
- Node.js 22 runtime; set `API_URL` in the project's **server-side** environment variables — it is never exposed to the browser.
- Live at https://docutrust-verify.vercel.app.

## Theme

Parchment/ink/seal palette tokens mirror the mobile app (`src/core/theme/palette.js`) and are defined in `app/globals.css` as Tailwind v4 `@theme` variables. Dark mode is class-based: the header toggle persists `docutrust-theme` in `localStorage`, defaults to `prefers-color-scheme`, and an inline pre-paint script in `app/layout.jsx` applies the saved class before first paint so dark mode never flashes.
