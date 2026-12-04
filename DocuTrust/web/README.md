# DocuTrust web — public verification (Pass C)

Next.js (App Router) + Tailwind CSS v4 front end for DocuTrust public verification.

## Pages

- `/` — paste a verification link or a bare token; jumps to `/verify/[token]`
- `/verify/[token]` — server component showing the status badge (valid / tampered /
  expired / revoked), the sealed metadata, and an optional **Upload a copy to check**
  digest comparison (match / no-match).

## Architecture

The browser never calls the Java backend directly (no CORS exposure, no leaked base URL):

- `GET /api/verify/:token` — route handler proxying backend `GET /api/public/verify/:token`
- `POST /api/verify/:token/check` — route handler proxying backend `POST /api/public/verify/:token/check`
- The `/verify/[token]` server component fetches its own route handler server-side.

All proxying uses the server-only `API_URL` environment variable.

## Setup

```bash
npm install
cp .env.local.example .env.local   # then set API_URL, e.g. http://localhost:8080
npm run dev
```

## Deploy (Vercel)

`vercel.json` pins the Next.js framework preset. Set `API_URL` in the project's
server-side environment variables; it is never shipped to the client bundle.
