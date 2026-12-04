import { headers } from "next/headers";
import CheckUpload from "./check-upload";

export const dynamic = "force-dynamic";

type Proof = {
  documentTitle?: string | null;
  docType?: string | null;
  ownerName?: string | null;
  sha256?: string | null;
  issuedAt?: string | null;
  verifiedAt?: string | null;
  verificationId?: string | null;
  version?: number | null;
  currentVersion?: number | null;
  superseded?: boolean | null;
};

type VerifyPayload =
  | { ok: true; data: { status: string; proof: Proof } }
  | { ok: false; error?: { code?: string; message?: string } };

const STATUS_META: Record<string, { label: string; badge: string }> = {
  valid: { label: "Valid", badge: "bg-success" },
  tampered: { label: "Tampered", badge: "bg-danger" },
  expired: { label: "Expired", badge: "bg-slate-400" },
  revoked: { label: "Revoked", badge: "bg-danger" },
  invalid: { label: "Invalid", badge: "bg-slate-400" },
};

// Absolute origin of this deployment, used so this server component can call its
// own route handler (the server-side proxy). The browser never reaches the backend.
async function origin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const proto = h.get("x-forwarded-proto") ?? (isLocal ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function VerifyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;

  let payload: VerifyPayload | null = null;
  try {
    // Server-side fetch of our own route handler, which proxies the Java backend with the
    // server-only API_URL env var. Unknown/expired tokens surface the backend 404/410 envelope.
    const res = await fetch(`${await origin()}/api/verify/${encodeURIComponent(token)}`, {
      cache: "no-store",
    });
    payload = (await res.json()) as VerifyPayload;
  } catch {
    payload = { ok: false, error: { code: "UNAVAILABLE", message: "Verification service is unavailable." } };
  }

  if (!payload || !payload.ok || !payload.data?.proof) {
    const message =
      payload && !payload.ok && payload.error?.message
        ? payload.error.message
        : "The link may be wrong, expired, or no longer active.";
    return (
      <main className="flex min-h-screen items-center justify-center bg-bg px-4 text-text">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-xl shadow-slate-200/60">
          <span className="inline-flex rounded-full bg-slate-200 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-slate-500">
            Unavailable
          </span>
          <h1 className="mt-5 text-lg font-semibold">This verification link is not available</h1>
          <p className="mt-2 text-sm text-slate-500">{message}</p>
          <a href="/" className="mt-6 inline-block text-sm font-semibold text-primary hover:underline">
            Verify another document
          </a>
        </div>
      </main>
    );
  }

  const { status, proof } = payload.data;
  const meta = STATUS_META[status] ?? { label: status, badge: "bg-slate-400" };

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center bg-bg px-4 py-10 text-text">
      <div className="rounded-2xl bg-white p-8 shadow-xl shadow-slate-200/60 sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <span
            className={`inline-flex rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white ${meta.badge}`}
          >
            {meta.label}
          </span>
          <a href="/" className="text-sm font-semibold text-primary hover:underline">
            New check
          </a>
        </div>

        <h1 className="mt-6 text-2xl font-bold tracking-tight">
          {proof.documentTitle ?? "Sealed document"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Issued by {proof.ownerName ?? "unknown issuer"}
          {proof.docType ? ` · ${proof.docType}` : ""}
        </p>

        <dl className="mt-6 space-y-3 text-sm">
          <div className="rounded-xl bg-slate-50 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">SHA-256 (sealed)</dt>
            <dd className="mt-1 break-all font-mono text-xs">{proof.sha256 ?? "—"}</dd>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Issued at</dt>
              <dd className="mt-1 text-slate-600">{proof.issuedAt ?? "—"}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Last verified</dt>
              <dd className="mt-1 text-slate-600">{proof.verifiedAt ?? "—"}</dd>
            </div>
          </div>
        </dl>

        {proof.superseded ? (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-700">
            A newer version (v{proof.currentVersion ?? "?"}) of this document exists. This proof
            still covers version {proof.version ?? "?"} exactly as it was sealed.
          </p>
        ) : null}

        <CheckUpload token={token} />
      </div>
    </main>
  );
}
