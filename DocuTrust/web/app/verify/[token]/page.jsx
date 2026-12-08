"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import StatusBadge from "@/components/StatusBadge";
import CopyHash from "@/components/CopyHash";
import CheckUpload from "./check-upload";

// Mirrors mobile StampBadge tones: valid→sage, tampered/expired/revoked→coral,
// unknown token→slate "Not found".
const STATUS_META = {
  valid: { label: "Valid", tone: "sage", icon: "check" },
  tampered: { label: "Tampered", tone: "coral", icon: "alert" },
  expired: { label: "Expired", tone: "coral", icon: "clock" },
  revoked: { label: "Revoked", tone: "coral", icon: "ban" },
  invalid: { label: "Not found", tone: "slate", icon: "help" },
};

function VaultArt() {
  return (
      <svg
          viewBox="0 0 72 64"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-16 w-[72px] text-muted"
          aria-hidden="true"
      >
        <rect x="8" y="4" width="56" height="56" rx="12" />
        <circle cx="36" cy="32" r="11" />
        <circle cx="36" cy="32" r="4" />
        <path d="M36 21v-6M36 49v-6M25 32h-6M53 32h-6" strokeLinecap="round" />
      </svg>
  );
}

function SkeletonResult() {
  return (
      <div className="mt-8 rounded-card border border-line bg-paper p-6 shadow-warm sm:p-8" aria-hidden="true">
        <div className="skeleton h-7 w-2/3 rounded-md" />
        <div className="skeleton mt-2 h-4 w-1/2 rounded-md" />
        <div className="mt-6 space-y-3">
          <div className="skeleton h-16 w-full rounded-input" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="skeleton h-16 w-full rounded-input" />
            <div className="skeleton h-16 w-full rounded-input" />
          </div>
        </div>
        <div className="mt-8 border-t border-line pt-8">
          <div className="skeleton mx-auto h-24 w-full max-w-md rounded-card" />
        </div>
      </div>
  );
}

export default function VerifyPage() {
  const params = useParams();
  const token =
      typeof params?.token === "string"
          ? params.token
          : Array.isArray(params?.token)
              ? params.token[0] ?? ""
              : "";
  const [state, setState] = useState({ phase: "loading" });
  const [slowHint, setSlowHint] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    document.title = "DocuTrust — Verification result";
  }, []);

  useEffect(() => {
    if (!token) {
      setState({ phase: "unavailable", message: "This link is missing its verification token.", retryable: false });
      return undefined;
    }

    let alive = true;
    setState({ phase: "loading" });
    setSlowHint(null);

    // Progressive slow-loading hints for Render cold-start (up to ~55 s).
    const t10 = setTimeout(() => { if (alive) setSlowHint("waking"); }, 10000);
    const t30 = setTimeout(() => { if (alive) setSlowHint("very-slow"); }, 30000);

    fetch(`/api/verify/${encodeURIComponent(token)}`)
        .then(async (res) => {
          const json = await res.json().catch(() => null);
          if (!alive) return;
          if (res.ok && json && json.ok && json.data?.proof) {
            setState({ phase: "ready", status: json.data.status, proof: json.data.proof });
          } else if (res.status >= 500) {
            setState({
              phase: "unavailable",
              message: "The verification service is temporarily unavailable.",
              retryable: true,
            });
          } else {
            setState({
              phase: "unavailable",
              message: json?.error?.message ?? "The link may be wrong, expired, or no longer active.",
              retryable: false,
            });
          }
        })
        .catch(() => {
          if (alive) {
            setState({
              phase: "unavailable",
              message: "Verification service is unavailable.",
              retryable: true,
            });
          }
        })
        .finally(() => {
          clearTimeout(t10);
          clearTimeout(t30);
        });

    return () => {
      alive = false;
      clearTimeout(t10);
      clearTimeout(t30);
    };
  }, [token, attempt]);

  const meta =
      state.phase === "ready"
          ? STATUS_META[state.status] ?? { label: state.status, tone: "slate", icon: "help" }
          : null;

  return (
      <div className="mx-auto w-full max-w-2xl px-4 pb-20 pt-24 sm:px-6">
        <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-seal-text transition-colors hover:text-ink"
        >
          <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
              aria-hidden="true"
          >
            <path d="m12 19-7-7 7-7M19 12H5" />
          </svg>
          Back to DocuTrust
        </Link>

        {state.phase === "loading" ? (
            <>
              <div className="mt-8 flex flex-col items-center gap-4 text-center">
                <Logo size={44} />
                <div className="skeleton h-6 w-44 rounded-md" aria-hidden="true" />
              </div>
              {slowHint ? (
                  <p className="mt-4 text-center text-xs font-semibold text-seal-text" role="status">
                    {slowHint === "waking"
                        ? "Waking up the verification service…"
                        : "This is taking longer than usual. The backend may be starting up — one moment."}
                  </p>
              ) : null}
              <SkeletonResult />
            </>
        ) : null}

        {state.phase === "unavailable" ? (
            <div className="mt-8 rounded-card border border-line bg-paper p-8 text-center shadow-warm sm:p-10">
              <VaultArt />
              <h1 className="mt-4 font-display text-xl font-bold tracking-tight">
                This verification link is not available
              </h1>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">{state.message}</p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {state.retryable ? (
                    <button
                        type="button"
                        onClick={() => setAttempt((a) => a + 1)}
                        className="inline-flex items-center justify-center rounded-chip bg-seal px-5 py-2.5 text-sm font-bold text-ink shadow-warm transition hover:brightness-105 active:scale-95"
                    >
                      Try again
                    </button>
                ) : null}
                <Link
                    href="/"
                    className="inline-flex items-center justify-center rounded-chip border border-line bg-paper px-5 py-2.5 text-sm font-bold text-ink transition hover:border-seal hover:text-seal-text active:scale-95"
                >
                  Verify another document
                </Link>
              </div>
            </div>
        ) : null}

        {state.phase === "ready" && state.proof ? (
            <>
              <div className="mt-8 flex flex-col items-center gap-4 text-center">
                <Logo size={44} />
                <StatusBadge meta={meta} />
              </div>

              <div className="mt-6 rounded-card border border-line bg-paper p-6 shadow-warm sm:p-8">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h1 className="break-words font-display text-2xl font-bold tracking-tight">
                      {state.proof.documentTitle ?? "Sealed document"}
                    </h1>
                    <p className="mt-1 text-sm text-muted">
                      Issued by {state.proof.ownerName ?? "unknown issuer"}
                      {state.proof.docType ? ` · ${state.proof.docType}` : ""}
                    </p>
                  </div>
                  <Link href="/" className="text-sm font-semibold text-seal-text transition-colors hover:text-ink">
                    New check
                  </Link>
                </div>

                <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-input bg-cream/60 p-4">
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Issued at</dt>
                    <dd className="mt-1 text-sm">{state.proof.issuedAt ?? "—"}</dd>
                  </div>
                  <div className="rounded-input bg-cream/60 p-4">
                    <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Last verified</dt>
                    <dd className="mt-1 text-sm">{state.proof.verifiedAt ?? "—"}</dd>
                  </div>
                  {state.proof.docType ? (
                      <div className="rounded-input bg-cream/60 p-4">
                        <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Document type</dt>
                        <dd className="mt-1 text-sm">{state.proof.docType}</dd>
                      </div>
                  ) : null}
                  {state.proof.version ? (
                      <div className="rounded-input bg-cream/60 p-4">
                        <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Sealed version</dt>
                        <dd className="mt-1 text-sm">
                          v{state.proof.version}
                          {state.proof.currentVersion ? ` of v${state.proof.currentVersion}` : ""}
                        </dd>
                      </div>
                  ) : null}
                </dl>

                <div className="mt-4">
                  <CopyHash value={state.proof.sha256 ?? ""} />
                </div>

                {state.proof.superseded ? (
                    <p className="mt-4 rounded-input border border-seal/40 bg-cream/70 p-4 text-xs leading-relaxed text-seal-text">
                      A newer version (v{state.proof.currentVersion ?? "?"}) of this document exists. This
                      proof still covers version {state.proof.version ?? "?"} exactly as it was sealed.
                    </p>
                ) : null}
              </div>

              <CheckUpload token={token} />
            </>
        ) : null}
      </div>
  );
}